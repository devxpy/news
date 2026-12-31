self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))
async function readers(){
  return self.clients.matchAll({type:'window',includeUncontrolled:true})
}
self.addEventListener('push', event => {
  event.waitUntil(Promise.all([
    self.registration.showNotification('The Dispatch', {
      body:'New tech updates are ready to read.',
      icon:'/dispatch-192.png'
    }),
    readers().then(all => all.forEach(client => client.postMessage('refresh')))
  ]))
})
self.addEventListener('notificationclick', event => {
  event.notification.close()
  event.waitUntil(readers().then(all => {
    const reader=all.find(c=>new URL(c.url).pathname==='/')
    if(!reader)return self.clients.openWindow('/')
    reader.postMessage('refresh')
    return reader.focus()
  }))
})
