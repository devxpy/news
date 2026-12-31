// Send a payload-free Web Push signal. The service worker supplies the
// visible text. No account, reading history or push encryption keys needed.
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
const base64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes)))
const url64=bytes=>base64(bytes).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const encode=value=>url64(new TextEncoder().encode(JSON.stringify(value)))
const interval=120000

function validEndpoint(endpoint){
  if(typeof endpoint!=='string'||endpoint.length>2048)return false
  try{
    const u=new URL(endpoint)
    if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash||u.href!==endpoint)return false
    return (u.hostname==='fcm.googleapis.com'&&/^\/(fcm|wp)\/send\//.test(u.pathname))||
      (u.hostname==='updates.push.services.mozilla.com'&&u.pathname.startsWith('/wpush/'))||
      (u.hostname==='web.push.apple.com'&&u.pathname.length>10)||
      (/^([a-z0-9-]+\.)*notify\.windows\.com$/.test(u.hostname)&&u.pathname.startsWith('/w/'))
  }catch{return false}
}

export default {
  async fetch(request,env){
    const url=new URL(request.url)
    if(url.pathname!=='/api/alerts')return env.ASSETS.fetch(request)
    if(request.method!=='GET'){
      if(!['POST','DELETE'].includes(request.method)||request.headers.get('Origin')!==url.origin||
         request.headers.get('Content-Type')!=='application/json')return reply(null,403)
      const bytes=Number(request.headers.get('Content-Length'))
      if(!bytes||bytes>2500)return reply(null,413)
    }
    try{
      return await env.ALERTS.getByName('dispatch').fetch(request)
    }catch{return reply(null,503)}
  }
}

export class DispatchAlerts {
  constructor(ctx,env){
    this.storage=ctx.storage
    this.env=env
    this.sql=ctx.storage.sql
    this.sql.exec('CREATE TABLE IF NOT EXISTS readers (endpoint TEXT PRIMARY KEY, pending INTEGER DEFAULT 0, failures INTEGER DEFAULT 0)')
    ctx.blockConcurrencyWhile(async()=>{
      let pair=await this.storage.get('vapid')
      if(!pair){
        const keys=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify'])
        pair={public:base64(await crypto.subtle.exportKey('raw',keys.publicKey)),signing:await crypto.subtle.exportKey('jwk',keys.privateKey)}
        await this.storage.put('vapid',pair)
      }
      this.key=pair.public
      this.signer=await crypto.subtle.importKey('jwk',pair.signing,{name:'ECDSA',namedCurve:'P-256'},false,['sign'])
    })
  }
  async snapshot(){
    const result=await this.env.ASSETS.fetch('https://dispatch.invalid/updates.json')
    if(!result.ok)throw Error('Updates unavailable')
    const ids=await result.json()
    if(!Array.isArray(ids)||!ids.every(id=>/^[a-f0-9]{32}$/.test(id)))throw Error('Invalid release')
    return ids
  }
  size(){return this.sql.exec('SELECT count(*) AS n FROM readers').one().n}
  async fetch(request){
    if(request.method==='GET')return reply({key:this.key})
    const {endpoint}=await request.json().catch(()=>null)||{}
    if(!validEndpoint(endpoint))return reply(null,400)
    if(request.method==='DELETE'){
      this.sql.exec('DELETE FROM readers WHERE endpoint=?',endpoint)
      return reply({ok:true})
    }
    if(!this.size()){
      const ids=await this.snapshot()
      if(!this.size())await this.storage.put({seen:ids,contact:new URL(request.url).origin+'/'})
    }
    if(this.size()>=5000&&!this.sql.exec('SELECT 1 FROM readers WHERE endpoint=?',endpoint).toArray().length)return reply(null,429)
    this.sql.exec('INSERT OR IGNORE INTO readers(endpoint) VALUES(?)',endpoint)
    if(await this.storage.getAlarm()===null)await this.storage.setAlarm(Date.now()+interval)
    return reply({ok:true})
  }
  async authorization(aud,sub){
    const token=encode({typ:'JWT',alg:'ES256'})+'.'+encode({aud,exp:Math.floor(Date.now()/1000)+3600,sub})
    const signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},this.signer,new TextEncoder().encode(token))
    return 'vapid t='+token+'.'+url64(signature)+', k='+url64(Uint8Array.from(atob(this.key),c=>c.charCodeAt(0)))
  }
  async alarm(){
    if(!this.size())return
    await this.storage.setAlarm(Date.now()+interval)
    const ids=await this.snapshot()
    const previous=new Set(await this.storage.get('seen'))
    if(ids.some(id=>!previous.has(id)))this.sql.exec('UPDATE readers SET pending=1')
    await this.storage.put('seen',ids)
    const contact=await this.storage.get('contact'),auth=new Map()
    const queue=this.sql.exec('SELECT endpoint FROM readers WHERE pending=1 ORDER BY failures LIMIT 36').toArray()
    const send=async({endpoint})=>{
      const audience=new URL(endpoint).origin
      if(!auth.has(audience))auth.set(audience,this.authorization(audience,contact))
      let status=0
      try{
        const result=await fetch(endpoint,{method:'POST',redirect:'error',headers:{Authorization:await auth.get(audience),TTL:'3600'},body:new Uint8Array(),signal:AbortSignal.timeout(8000)})
        status=result.status
        await result.body?.cancel()
      }catch{}
      if([404,410].includes(status))this.sql.exec('DELETE FROM readers WHERE endpoint=?',endpoint)
      else if(status>=200&&status<300)this.sql.exec('UPDATE readers SET pending=0, failures=0 WHERE endpoint=?',endpoint)
      else this.sql.exec('UPDATE readers SET failures=failures+1, pending=CASE WHEN failures>=4 THEN 0 ELSE 1 END WHERE endpoint=?',endpoint)
    }
    for(let i=0;i<queue.length;i+=5)await Promise.all(queue.slice(i,i+5).map(send))
    if(queue.length===36)await this.storage.setAlarm(Date.now()+10000)
  }
}
