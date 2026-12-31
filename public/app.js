const { useState: state, useEffect, useRef } = React;
const external = { target: "_blank", rel: "noreferrer", onClick: openExternalInSafari };
function openExternalInSafari(event) {
  if (!appleMobile || !installed() || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.currentTarget;
  if (!link.href || !["https:", "http:"].includes(link.protocol)) return;
  // iOS opens _blank inside the PWA. Safari's handoff scheme requires HTTPS.
  window.location.href = link.href.replace(/^https?:/, "x-safari-https:");
  event.preventDefault();
}
function Icon({ i, s = 20, fill = false }) {
  return /* @__PURE__ */ React.createElement("svg", { width: s, height: s, stroke: "currentColor", strokeWidth: "1.9", strokeLinecap: "round", strokeLinejoin: "round", fill: fill ? "currentColor" : "none", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("use", { href: "#i-" + i }));
}
const BookPage = React.createContext(null);
function PageImage({ src, loading, ...props }) {
  const priority = React.useContext(BookPage);
  const [ready, show] = state(null);
  async function loaded(e) {
    const image = e.currentTarget;
    try {
      await image.decode?.();
    } catch {
    }
    if (image.isConnected && image.getAttribute("src") === src && image.naturalWidth) show(src);
  }
  return priority ? /* @__PURE__ */ React.createElement("img", { ...props, fetchpriority: priority, "data-print": ready === src ? "ready" : "pending", src, onLoad: loaded, loading: "eager", decoding: "async" }) : /* @__PURE__ */ React.createElement("img", { ...props, loading, src });
}
// The feed can attach a different account's image to a quoted byline.
const quoteAvatars = new Map();
function quoteAvatar(handle) {
  if (!quoteAvatars.has(handle)) {
    const request = fetch("https://api.fxtwitter.com/" + handle, {
      credentials: "omit", referrerPolicy: "no-referrer", redirect: "error"
    }).then(async (response) => {
      if (!response.ok) throw Error("Profile unavailable");
      const { user } = await response.json();
      if (user?.screen_name?.toLowerCase() !== handle ||
          !/^https:\/\/pbs\.twimg\.com\/profile_images\//.test(user.avatar_url)) return null;
      return user.avatar_url;
    }).catch(() => {
      quoteAvatars.delete(handle);
      return null;
    });
    quoteAvatars.set(handle, request);
  }
  return quoteAvatars.get(handle);
}
function QuoteAvatar({ user, name }) {
  const ref = useRef(null);
  const [url, setUrl] = state(null);
  useEffect(() => {
    if (!/^@[a-z0-9_]{1,15}$/i.test(user)) return;
    let active = true;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      quoteAvatar(user.slice(1).toLowerCase()).then((src) => {
        if (active) setUrl(src);
      });
    }, { rootMargin: "300px" });
    observer.observe(ref.current);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [user]);
  return React.createElement(Avatar, { avatarRef: ref, s: 24, url, name });
}
function Avatar({ url, name = "", s = 40, avatarRef }) {
  return /* @__PURE__ */ React.createElement("span", { ref: avatarRef, className: "avatar", style: { width: s, height: s } }, Array.from(name)[0], url && /* @__PURE__ */ React.createElement("img", { loading: "lazy", src: url, alt: "", onError: (e) => e.currentTarget.hidden = true }));
}
function Badge() {
  return /* @__PURE__ */ React.createElement("svg", { width: "18", height: "18", viewBox: "0 0 24 24" }, /* @__PURE__ */ React.createElement("path", { fill: "#1d9bf0", d: "M12 0l3 2 3.6.3 1.5 3.3L23 8l-.5 4L23 16l-3 2.4-1.4 3.2-3.6.4-3 2-3-2-3.6-.4L4 18.4 1 16l.5-4L1 8l3-2.4 1.4-3.3L9 2z" }), /* @__PURE__ */ React.createElement("path", { d: "m7 12 3.3 3.2 6.8-7", fill: "none", stroke: "#000", strokeWidth: "2.4" }));
}
function Byline({ n: [name, user, date, verified], quote = false, utc, post }) {
  return /* @__PURE__ */ React.createElement("div", { className: "byline" }, /* @__PURE__ */ React.createElement("a", { className: "profile", href: profileURL(user), ...external, title: user }, quote && /* @__PURE__ */ React.createElement(QuoteAvatar, { key: user, user, name }), /* @__PURE__ */ React.createElement("b", null, name), verified && /* @__PURE__ */ React.createElement(Badge, null), /* @__PURE__ */ React.createElement("span", null, user)), /* @__PURE__ */ React.createElement("span", null, "\xB7"), utc ? /* @__PURE__ */ React.createElement("a", { className: "postTime", href: post, ...external, title: utc }, /* @__PURE__ */ React.createElement(TimeStamp, { utc })) : /* @__PURE__ */ React.createElement("time", null, date));
}
const inlineToken = /(https?:\/\/[^\s<>"“”…]+|(?<![\w@./-])(?:www\.)?(?:[a-z\d-]+\.)+(?:com|org|ai|io|net|co|dev|app|edu|gov|xyz|tech|me|gg|tools|news|so|sh|ly|page|uk|de|in|us|eu|fr|tv)\b(?:[/?#][^\s<>"“”…]*)?|(?<![\w@])@[a-z\d_]+|#[\p{L}\d_]+)/giu;
function webURL(raw) {
  if (!raw || !/^https?:\/\//i.test(raw)) return "";
  try {
    const u = new URL(raw);
    if (u.username || u.password || !u.hostname.includes(".")) return "";
    return u.href;
  } catch {
    return "";
  }
}
function inlineURL(part) {
  if (!part || /^[@#]/.test(part)) return null;
  let label = part.replace(/[.,;:!?。，、’'\]}]+$/u, "");
  while (label.endsWith(")") && label.split(")").length > label.split("(").length) label = label.slice(0, -1);
  const href = webURL(/^https?:/i.test(label) ? label : "https://" + label);
  return href ? { href, label } : null;
}
function cardLink(p) {
  const explicit = webURL(p.cardUrl);
  if (explicit) return explicit;
  if (!p.source) return "";
  const host = p.source.toLowerCase().replace(/^www\./, "");
  const matches = (url) => url && new URL(url).hostname.replace(/^www\./, "") === host;
  const urls = p.texts.flatMap((text) => (text || "").match(inlineToken) || []).map((t) => inlineURL(t)?.href).filter(matches);
  const saved = (p.summaries || []).map((s) => webURL(s.url)).filter(matches);
  return urls[0] || saved[0] || "";
}
function profileURL(user) {
  return /^@[a-z0-9_]{1,15}$/i.test(user) ? "https://x.com/" + user.slice(1) : void 0;
}
function LinkedText({ value }) {
  return value.split(inlineToken).map((part, i) => {
    if (i % 2 === 0) return part;
    const profile = profileURL(part);
    if (profile) return /* @__PURE__ */ React.createElement("a", { className: "blue outbound", key: i, href: profile, ...external }, part);
    const link = inlineURL(part);
    if (!link) return /* @__PURE__ */ React.createElement("span", { className: "blue", key: i }, part);
    return /* @__PURE__ */ React.createElement(React.Fragment, { key: i }, /* @__PURE__ */ React.createElement("a", { className: "blue outbound", href: link.href, ...external }, link.label), part.slice(link.label.length));
  });
}
function Text({ value, lines }) {
  if (!value) return null;
  return /* @__PURE__ */ React.createElement("div", { className: "txt", dir: "auto", style: lines ? { "--lines": Math.ceil(lines / 20) } : void 0 }, /* @__PURE__ */ React.createElement(LinkedText, { value }));
}
const clipCache = /* @__PURE__ */ new Map();
function clipSource(tweet, poster) {
  const mediaId = poster.match(/_video_thumb\/(\d+)\//)?.[1];
  for (const entry of [tweet, tweet?.quote, tweet?.quote?.quote]) {
    const v = entry?.media?.all?.find((m) => mediaId && m.id === mediaId || m.thumbnail_url?.split("?")[0] === poster.split("?")[0]);
    if (!v) continue;
    const streams = (v.formats || []).filter((f) => f.container === "mp4" && (!f.codec || f.codec === "h264")).sort((a, b) => b.bitrate - a.bitrate);
    const urls = [...streams.filter((f) => f.bitrate <= 3e6).map((f) => f.url), v.url, ...streams.map((f) => f.url)];
    for (const url of urls) {
      const clean = url?.split("?")[0];
      if (/^https:\/\/video\.twimg\.com\/[\w./-]+\.mp4$/.test(clean)) return clean;
    }
  }
  throw Error("No matching MP4");
}
async function resolveClip(post, poster, signal) {
  if (clipCache.has(poster)) return clipCache.get(poster);
  const gif = poster.match(/^https:\/\/pbs\.twimg\.com\/tweet_video_thumb\/([\w-]+)\./);
  if (gif) return "https://video.twimg.com/tweet_video/" + gif[1] + ".mp4";
  const id = post.match(/^https:\/\/x\.com\/\w+\/status\/(\d+)$/)?.[1];
  if (!id) throw Error("No public status");
  const res = await fetch("https://api.fxtwitter.com/status/" + id, { credentials: "omit", referrerPolicy: "no-referrer", redirect: "error", signal });
  if (!res.ok) throw Error("Lookup failed");
  const url = clipSource((await res.json()).tweet, poster);
  clipCache.set(poster, url);
  return url;
}
function spaceVideo(e) {
  if (e.key !== " " || e.defaultPrevented || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (e.target.isContentEditable || e.target.closest('input,textarea,select,button,a,summary,[role="button"],[role="slider"],[role="scrollbar"],video[controls]')) return;
  if (document.querySelector(".contentsPanel,.menu,.scrubbing,.photoView[open],.issueOpening,.deck.inMotion")) return;
  const page = document.querySelector(".slide[aria-current=true] article");
  const bounds = page?.getBoundingClientRect();
  const top = bounds?.top ?? document.querySelector("main>header")?.getBoundingClientRect().bottom ?? 0;
  const bottom = bounds?.bottom ?? innerHeight;
  let chosen = document.querySelector(".movieFrame.expanded")?.closest(".clip"), best = -1;
  if (!chosen) {
    for (const clip of (page || document).querySelectorAll(".clip")) {
      if (clip.closest(".reverse,.fanning,[inert]") || clip.querySelector(".clipError")) continue;
      const box = clip.getBoundingClientRect();
      const visible = Math.min(bottom, box.bottom) - Math.max(top, box.top);
      if (!page && visible <= 0) continue;
      const rail = clip.parentElement.getBoundingClientRect();
      const width = Math.min(rail.right, box.right, innerWidth) - Math.max(rail.left, box.left, 0);
      if (width <= 0) continue;
      const score = Math.max(0, visible) * width;
      if (score > best) {
        chosen = clip;
        best = score;
      }
    }
  }
  if (!chosen) return;
  e.preventDefault();
  if (e.repeat) return;
  const video = chosen.querySelector("video");
  if (video && !video.paused) {
    video.pause();
    return;
  }
  if (page && !chosen.querySelector(".expanded") && best === 0) chosen.scrollIntoView({ block: "center", inline: "nearest" });
  if (video) video.play().catch(() => {
  });
  else chosen.querySelector("button.play")?.click();
}
function InlineClip({ post, poster, width }) {
  const [src, setSrc] = state(""), [busy, setBusy] = state(false), [failed, fail] = state(false);
  const player = useRef(null), slot = useRef(null), request = useRef(null);
  useEffect(() => () => request.current?.abort(), []);
  async function start() {
    if (request.current) return;
    const controller = request.current = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12e3);
    setBusy(true);
    fail(false);
    try {
      const url = await resolveClip(post, poster, controller.signal);
      if (slot.current && !slot.current.closest(".slide:not([aria-current=true])")) setSrc(url);
      else setBusy(false);
    } catch {
      setBusy(false);
      fail(true);
    } finally {
      clearTimeout(timeout);
      request.current = null;
    }
  }
  useEffect(() => {
    const el = player.current;
    if (!src || !el) return;
    if (!el.closest(".slide:not([aria-current=true])")) el.play().catch(() => setBusy(false));
    return () => el.pause();
  }, [src]);
  return /* @__PURE__ */ React.createElement("div", { className: "clip", ref: slot, style: { width: width || "100%" }, onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement(
    PageImage,
    {
      loading: "lazy",
      src: poster,
      alt: "",
      draggable: false,
      style: { cursor: busy ? "progress" : "pointer" },
      onClick: !src && !busy && !failed ? start : void 0
    }
  ), src ? /* @__PURE__ */ React.createElement(MovieFrame, { player }, /* @__PURE__ */ React.createElement(
    "video",
    {
      ref: player,
      playsInline: true,
      crossOrigin: "anonymous",
      poster,
      src,
      onCanPlay: () => setBusy(false),
      onPlaying: () => setBusy(false),
      onPause: () => setBusy(false),
      onWaiting: (e) => {
        if (!e.currentTarget.paused) setBusy(true);
      },
      onPlay: (e) => {
        for (const other of document.querySelectorAll(".clip video")) if (other !== e.currentTarget) other.pause();
      },
      onError: () => {
        clipCache.delete(poster);
        setBusy(false);
        setSrc("");
        fail(true);
      }
    }
  ), busy && /* @__PURE__ */ React.createElement(ClipLoading, null)) : failed ? /* @__PURE__ */ React.createElement("div", { className: "clipError" }, "Video unavailable", /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("button", { onClick: start }, "Retry"), " \xB7 ", /* @__PURE__ */ React.createElement("a", { href: post, ...external }, "Open on X \u2197"))) : !busy && /* @__PURE__ */ React.createElement("button", { type: "button", className: "play", "aria-label": "Play video", onClick: start }, /* @__PURE__ */ React.createElement(Icon, { i: "play", fill: true, s: 25 })), !src && busy && /* @__PURE__ */ React.createElement(ClipLoading, null));
}
function ClipLoading() {
  return /* @__PURE__ */ React.createElement("span", { className: "clipLoader", role: "status", "aria-label": "Loading video" }, /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 32 32", "aria-hidden": "true", fill: "none", stroke: "currentColor", strokeWidth: "2.8" }, /* @__PURE__ */ React.createElement("circle", { cx: "16", cy: "16", r: "12", opacity: ".23" }), /* @__PURE__ */ React.createElement("circle", { cx: "16", cy: "16", r: "12", strokeLinecap: "round", strokeDasharray: "25 51" })));
}
function MovieIcon({ path }) {
  return /* @__PURE__ */ React.createElement("svg", { "aria-hidden": "true", viewBox: "0 0 24 24", width: "21", height: "21", stroke: "currentColor", fill: "none", strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: "1.9" }, /* @__PURE__ */ React.createElement("path", { d: path }));
}
function movieClock(t) {
  return Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
}
function WideControls({ player, expanded, expand, flip, reveal }) {
  const [playing, play] = state(false), [muted, mute] = state(false), [duration, length] = state(0);
  const seek = useRef(null), clock = useRef(null);
  useEffect(() => {
    const el = player.current;
    function update() {
      const d = Number.isFinite(el.duration) ? el.duration : 0;
      length(d);
      play(!el.paused);
      mute(el.muted);
      seek.current.max = d;
      seek.current.value = el.currentTime;
      clock.current.textContent = movieClock(el.currentTime) + " / " + movieClock(d);
    }
    const events = ["durationchange", "timeupdate", "play", "pause", "volumechange", "ended"];
    events.forEach((e) => el.addEventListener(e, update));
    update();
    return () => events.forEach((e) => el.removeEventListener(e, update));
  }, [player]);
  return /* @__PURE__ */ React.createElement("div", { className: "wideBar", onPointerDown: reveal, onPointerUp: reveal }, /* @__PURE__ */ React.createElement("button", { "aria-label": playing ? "Pause" : "Play", onClick: () => {
    const v = player.current;
    if (v.paused) v.play().catch(() => {
    });
    else v.pause();
  } }, /* @__PURE__ */ React.createElement(MovieIcon, { path: playing ? "M8 5v14M16 5v14" : "M6 4v16l14-8z" })), /* @__PURE__ */ React.createElement("span", { ref: clock }), /* @__PURE__ */ React.createElement(
    "input",
    {
      ref: seek,
      type: "range",
      min: "0",
      step: "any",
      "aria-label": "Seek video",
      disabled: !duration,
      onInput: (e) => {
        reveal();
        player.current.currentTime = Number(e.target.value);
      }
    }
  ), /* @__PURE__ */ React.createElement("button", { "aria-label": muted ? "Unmute video" : "Mute video", onClick: () => player.current.muted = !player.current.muted }, /* @__PURE__ */ React.createElement(MovieIcon, { path: "M3 9h4l5-4v14l-5-4H3z " + (muted ? "m13 .5 5 5m0-5-5 5" : "M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14") })), expanded && /* @__PURE__ */ React.createElement("button", { className: "flipWide", "aria-label": "Flip landscape direction", onClick: flip }, /* @__PURE__ */ React.createElement(MovieIcon, { path: "M3 10a9 9 0 0 1 16-4l2 3m0-6v6h-6M21 14a9 9 0 0 1-16 4l-2-3m0 6v-6h6" })), /* @__PURE__ */ React.createElement("button", { "aria-label": expanded ? "Exit fullscreen" : "Landscape fullscreen", onClick: expand }, /* @__PURE__ */ React.createElement(MovieIcon, { path: expanded ? "M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4" : "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5" })));
}
function MovieFrame({ player, children }) {
  const shell = useRef(null), timer = useRef(null);
  const [wide, setWide] = state(false), [full, setFull] = state(false), [reverse, turn] = state(false), [hidden, hide] = state(false);
  const custom = wide || full;
  function reveal() {
    hide(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (player.current && !player.current.paused) hide(true);
    }, 3300);
  }
  React.useLayoutEffect(() => {
    const v = player.current, box = shell.current;
    const phone = matchMedia("(max-width: 600px), (max-height: 600px) and (max-width: 1100px), (pointer:coarse)");
    const measure = () => setWide(phone.matches && v.videoWidth > v.videoHeight);
    box.show();
    measure();
    phone.addEventListener("change", measure);
    v.addEventListener("loadedmetadata", measure);
    v.addEventListener("playing", reveal);
    v.addEventListener("pause", reveal);
    return () => {
      clearTimeout(timer.current);
      phone.removeEventListener("change", measure);
      v.removeEventListener("loadedmetadata", measure);
      v.removeEventListener("playing", reveal);
      v.removeEventListener("pause", reveal);
      box.close();
    };
  }, []);
  React.useLayoutEffect(() => {
    player.current.controls = !custom;
  }, [custom]);
  function expand() {
    const box = shell.current;
    box.close();
    if (full) box.show();
    else box.showModal();
    setFull(!full);
    turn(false);
    reveal();
  }
  return /* @__PURE__ */ React.createElement(
    "dialog",
    {
      ref: shell,
      "aria-label": "Video player",
      className: "movieFrame" + (full ? " expanded" : "") + (reverse ? " flipped" : "") + (hidden ? " quiet" : ""),
      onKeyDown: (e) => {
        if (full || custom) {
          reveal();
          e.stopPropagation();
        }
      },
      onCancel: (e) => {
        e.preventDefault();
        if (full) expand();
      },
      onPointerMove: (e) => {
        if (e.pointerType === "mouse" && custom && hidden) reveal();
      }
    },
    /* @__PURE__ */ React.createElement("div", { className: "movieScreen", onClick: (e) => {
      const video = player.current;
      if (!custom || e.target !== video) return;
      if (video.paused) {
        reveal();
        video.play().catch(reveal);
      } else if (hidden) reveal();
      else hide(true);
    } }, children, custom && /* @__PURE__ */ React.createElement(WideControls, { player, expanded: full, expand, flip: () => turn((r) => !r), reveal }))
  );
}
const Gallery = React.createContext(null);
function PhotoRoot({ children }) {
  const [gallery, open] = state(null);
  return /* @__PURE__ */ React.createElement(Gallery.Provider, { value: open }, children, gallery && /* @__PURE__ */ React.createElement(PhotoViewer, { ...gallery, dismiss: () => open(null) }));
}
function Photo({ src, photos = [src], width }) {
  const open = React.useContext(Gallery);
  const index = photos.indexOf(src);
  const show = (e) => {
    e.preventDefault();
    e.stopPropagation();
    open({ photos, index });
  };
  return /* @__PURE__ */ React.createElement(
    PageImage,
    {
      className: "openPhoto",
      loading: "lazy",
      src,
      style: width ? { width } : void 0,
      alt: photos.length > 1 ? "View photo " + (index + 1) + " of " + photos.length : "View photo",
      role: "button",
      tabIndex: 0,
      onClick: show,
      onKeyDown: (e) => {
        if (e.key === "Enter" || e.key === " ") show(e);
      },
      onError: (e) => e.currentTarget.classList.add("failed")
    }
  );
}
function largePhoto(src) {
  const url = new URL(src);
  if (url.origin === "https://pbs.twimg.com" && url.pathname.startsWith("/media/") && url.searchParams.has("name")) url.searchParams.set("name", "orig");
  return url.href;
}
function PhotoViewer({ photos, index, dismiss }) {
  const modal = useRef(null), surface = useRef(null), image = useRef(null);
  const [at, setAt] = state(index), [zoomed, zoom] = state(false), [broken, fail] = state(false);
  const points = useRef(/* @__PURE__ */ new Map()), gesture = useRef(null), tap = useRef(null);
  const pose = useRef({ scale: 1, x: 0, y: 0 });
  const src = photos[at], count = photos.length;
  function place(scale = 1, x = 0, y = 0) {
    const node = image.current;
    if (!node) return;
    const w = node.clientWidth, h = node.clientHeight;
    const fit = Math.min(w / (node.naturalWidth || w), h / (node.naturalHeight || h));
    const limit = (v, b) => Math.sign(v) * Math.min(Math.abs(v), Math.max(0, b / 2));
    x = limit(x, (node.naturalWidth || w) * fit * scale - w);
    y = limit(y, (node.naturalHeight || h) * fit * scale - h);
    if (pose.current.scale > 1 !== scale > 1) zoom(scale > 1);
    pose.current = { scale, x, y };
    node.style.transform = "translate3d(" + x + "px," + y + "px,0) scale(" + scale + ")";
  }
  function toggle(x = 0, y = 0) {
    if (pose.current.scale > 1) place();
    else place(2.5, -1.5 * x, -1.5 * y);
  }
  function go(delta) {
    const next = at + delta;
    if (next < 0 || next >= count) return;
    points.current.clear();
    tap.current = gesture.current = null;
    place();
    fail(false);
    setAt(next);
  }
  React.useLayoutEffect(() => {
    const dialog = modal.current, previous = document.activeElement;
    for (const clip of document.querySelectorAll(".clip video")) clip.pause();
    dialog.showModal();
    const reset = () => place();
    window.addEventListener("resize", reset);
    return () => {
      window.removeEventListener("resize", reset);
      dialog.close();
      previous?.focus({ preventScroll: true });
    };
  }, []);
  function point(e) {
    const box = surface.current.getBoundingClientRect();
    return { x: e.clientX - box.left - box.width / 2, y: e.clientY - box.top - box.height / 2 };
  }
  function pair() {
    const [a, b] = points.current.values();
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
  }
  function down(e) {
    if (e.button !== 0 || points.current.size >= 2) return;
    const p = point(e);
    surface.current.setPointerCapture(e.pointerId);
    points.current.set(e.pointerId, p);
    gesture.current = { start: points.current.size === 2 ? pair() : p, base: pose.current };
  }
  function move(e) {
    if (!points.current.has(e.pointerId)) return;
    const p = point(e);
    points.current.set(e.pointerId, p);
    const { start, base } = gesture.current;
    if (points.current.size === 2) {
      const c = pair(), s = Math.min(5, Math.max(1, base.scale * c.d / start.d));
      place(s, c.x + (base.x - start.x) * s / base.scale, c.y + (base.y - start.y) * s / base.scale);
    } else if (base.scale > 1) place(base.scale, base.x + p.x - start.x, base.y + p.y - start.y);
  }
  function up(e) {
    if (!points.current.delete(e.pointerId)) return;
    const { start, base, skip } = gesture.current;
    if (points.current.size) {
      gesture.current = { start: points.current.values().next().value, base: pose.current, skip: true };
      tap.current = null;
      return;
    }
    if (skip || e.type !== "pointerup") return;
    const p = point(e), dx = p.x - start.x, dy = p.y - start.y;
    if (Math.hypot(dx, dy) < 9) {
      const prev = tap.current;
      if (prev && e.timeStamp - prev.time < 310 && Math.hypot(p.x - prev.x, p.y - prev.y) < 36) {
        tap.current = null;
        toggle(p.x, p.y);
      } else tap.current = { ...p, time: e.timeStamp };
    } else if (base.scale === 1) {
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.15) go(dx < 0 ? 1 : -1);
      else if (dy > 95 && dy > Math.abs(dx) * 1.4) dismiss();
    }
  }
  function keys(e) {
    e.stopPropagation();
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      go(e.key === "ArrowLeft" ? -1 : 1);
    }
    if (e.key === "Escape") {
      e.preventDefault();
      dismiss();
    }
  }
  return /* @__PURE__ */ React.createElement("dialog", { className: "photoView", "aria-label": "Photo viewer", ref: modal, onKeyDown: keys, onCancel: (e) => {
    e.preventDefault();
    dismiss();
  } }, /* @__PURE__ */ React.createElement("div", { className: "photoStage", ref: surface, onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up, onLostPointerCapture: up }, /* @__PURE__ */ React.createElement(
    "img",
    {
      ref: image,
      key: src,
      alt: "Photo " + (at + 1) + " of " + count,
      src: largePhoto(src),
      draggable: false,
      onError: (e) => {
        if (e.currentTarget.src !== src) e.currentTarget.src = src;
        else fail(true);
      },
      hidden: broken
    }
  ), broken && /* @__PURE__ */ React.createElement("span", { role: "status" }, "Photo unavailable")), /* @__PURE__ */ React.createElement("button", { className: "photoClose", "aria-label": "Close photo viewer", onClick: dismiss }, /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 24 24" }, /* @__PURE__ */ React.createElement("path", { d: "m6 6 12 12M6 18 18 6" }))), !broken && /* @__PURE__ */ React.createElement("button", { className: "photoZoom", "aria-label": zoomed ? "Zoom out" : "Zoom in", onClick: () => toggle() }, /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 24 24" }, /* @__PURE__ */ React.createElement("circle", { cx: "10", cy: "10", r: "7" }), /* @__PURE__ */ React.createElement("path", { d: "m15 15 6 6M7 10h6" }), !zoomed && /* @__PURE__ */ React.createElement("path", { d: "M10 7v6" }))), count > 1 && /* @__PURE__ */ React.createElement("div", { className: "photoNav" }, /* @__PURE__ */ React.createElement("button", { disabled: !at, "aria-label": "Previous photo", onClick: () => go(-1) }, /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 24 24" }, /* @__PURE__ */ React.createElement("path", { d: "m15 5-7 7 7 7" }))), /* @__PURE__ */ React.createElement("span", { "aria-live": "polite" }, at + 1, " of ", count), /* @__PURE__ */ React.createElement("button", { disabled: at === count - 1, "aria-label": "Next photo", onClick: () => go(1) }, /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 24 24" }, /* @__PURE__ */ React.createElement("path", { d: "m9 5 7 7-7 7" })))));
}
function Media({ p, q = false, destination }) {
  const list = p.media.filter((m) => !!m[3] === q && !(m[1] === 62 && p.names.length > 2));
  if (!list.length) return null;
  const isClip = (m) => /\/(?:amplify|ext_tw|tweet)_video_thumb\//.test(m[0]) || p.video && m === p.media[0] && !p.media.some((x) => x[0].includes("_video_thumb/"));
  const [, width, height] = list[0], video = list.some(isClip), multi = list.length > 1;
  const linked = destination && p.card && !video && !multi;
  const photos = list.filter((m) => !isClip(m) && m[0].startsWith("https://pbs.twimg.com/media/")).map((m) => m[0]);
  const Tag = linked ? "a" : "div";
  return /* @__PURE__ */ React.createElement(Tag, { ...linked ? { href: destination, ...external } : {}, className: "media" + (!multi && height > width ? " portrait" : "") + (multi ? " multi" : "") + (video ? " video" : "") + (p.source && p.card && !destination && !video ? " unresolved" : ""), style: { "--ratio": (width || 516) / (height || 290), width: multi || width > 490 ? "100%" : width + 2, aspectRatio: multi ? "518 / " + Math.min(520, height || 390) : (width || 516) + 2 + " / " + ((height || 290) + 2) } }, list.map(([src, w, h], i) => isClip(list[i]) ? /* @__PURE__ */ React.createElement(InlineClip, { key: src, post: p.url, poster: src, width: multi ? w : void 0 }) : !linked && photos.includes(src) ? /* @__PURE__ */ React.createElement(Photo, { key: src, src, photos, width: multi ? w : void 0 }) : /* @__PURE__ */ React.createElement(PageImage, { key: i, loading: "lazy", src, style: multi ? { width: w } : void 0, alt: linked || p.card && p.source && !video ? "" : "View image on X", onError: (e) => e.currentTarget.classList.add("failed") })), p.card && !video && /* @__PURE__ */ React.createElement("span", { className: "caption" }, p.card));
}
function ArticlePreview({ value }) {
  const [kind, title, ...body] = value.split("\n");
  return /* @__PURE__ */ React.createElement("div", { className: "articlePreview" }, /* @__PURE__ */ React.createElement("small", null, kind), /* @__PURE__ */ React.createElement("b", null, title), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(LinkedText, { value: body.join(" ") })));
}
function Preview({ value, unresolved }) {
  const arr = value.split("\n"), idx = arr.findIndex((t) => /^[\d,.]+ votes?/.test(t));
  if (idx > 0) return /* @__PURE__ */ React.createElement("div", { className: "poll" }, arr.slice(0, idx).map((v, i) => v.endsWith("%") ? null : /* @__PURE__ */ React.createElement("div", { key: i }, v, " ", arr[i + 1]?.endsWith("%") ? arr[i + 1] : "")), /* @__PURE__ */ React.createElement("span", { className: "muted" }, arr.slice(idx).join(" ")));
  return /* @__PURE__ */ React.createElement("div", { className: unresolved ? "preview unresolved" : "preview" }, /* @__PURE__ */ React.createElement("span", { className: "muted" }, arr[0]), /* @__PURE__ */ React.createElement("div", null, arr[1]), /* @__PURE__ */ React.createElement("div", { className: "muted" }, arr.slice(2).join(" ")));
}
function Sources({ p }) {
  const items = p.summaries;
  if (!items) return null;
  function entry(s, i) {
    return /* @__PURE__ */ React.createElement("div", { className: "brief", key: i }, /* @__PURE__ */ React.createElement("div", { className: "briefHead" }, /* @__PURE__ */ React.createElement("strong", null, s.kind), /* @__PURE__ */ React.createElement("a", { href: webURL(s.url) || p.url, ...external }, s.domain.replace(/^www\./, "") || "Post on X", " \u2197")), s.title && /* @__PURE__ */ React.createElement("div", { className: "paperTitle" }, webURL(s.url) ? /* @__PURE__ */ React.createElement("a", { className: "outbound", href: s.url, ...external }, s.title) : s.title), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(LinkedText, { value: s.text })));
  }
  return /* @__PURE__ */ React.createElement("div", { className: "briefs" }, entry(items[0], 0), items.length > 1 && /* @__PURE__ */ React.createElement("details", null, /* @__PURE__ */ React.createElement("summary", null, items.length - 1, " more ", items.length === 2 ? "summary" : "summaries"), items.slice(1).map(entry)));
}
async function sharePost(url, copy) {
  try {
    if (typeof navigator.share === "function") {
      await navigator.share({ url });
      return;
    }
  } catch (error) {
    if (error?.name === "AbortError") return;
  }
  return copy(url);
}
function Card({ p, marked, bookmark, copy, book }) {
  const destination = cardLink(p);
  const nestedImage = p.media.find((m) => m[1] === 62)?.[0];
  let thumb = p.media.find((x) => x[3] && x[1] === 99), [open, set] = state(false), [main, quote] = p.names;
  return /* @__PURE__ */ React.createElement("article", { "data-id": p.url.split("/").pop(), style: { "--estimate": (p.height || 350) + "px" } }, book && /* @__PURE__ */ React.createElement("div", { className: "folio" }, /* @__PURE__ */ React.createElement("i", { "aria-hidden": "true" }, "\u2766"), /* @__PURE__ */ React.createElement("button", { title: marked ? "Remove bookmark" : "Bookmark this page", "aria-pressed": marked, className: "ribbon", onClick: () => bookmark(p.url) }, /* @__PURE__ */ React.createElement(Icon, { i: "bookmark", fill: marked, s: 15 }))), p.ctx && /* @__PURE__ */ React.createElement("div", { className: "ctx" }, /* @__PURE__ */ React.createElement(Icon, { i: "repeat-2", s: 16 }), p.ctx), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("a", { href: profileURL(main[1]), "aria-label": main[1] + " profile", ...external }, /* @__PURE__ */ React.createElement(Avatar, { name: main[0], url: main[4] })), /* @__PURE__ */ React.createElement("div", { className: "body" }, /* @__PURE__ */ React.createElement("div", { className: "heading", style: { marginBottom: p.height && [78, 94, 92, 108].includes(p.height - p.lines[0] - (p.more ? 20 : 0) - (p.media[0]?.[2] || 0)) ? 2 : 4 } }, /* @__PURE__ */ React.createElement(Byline, { n: main, utc: p.utc, post: p.url }), /* @__PURE__ */ React.createElement("button", { title: "More", onClick: () => set(!open) }, /* @__PURE__ */ React.createElement(Icon, { i: "ellipsis", s: 18 })), open && /* @__PURE__ */ React.createElement("div", { className: "menu", onClick: () => set(false) }, /* @__PURE__ */ React.createElement("a", { href: p.url, ...external }, "Open on X"), /* @__PURE__ */ React.createElement("button", { onClick: () => copy(p.url) }, "Copy link"), /* @__PURE__ */ React.createElement("button", { onClick: () => bookmark(p.url) }, marked ? "Remove bookmark" : "Bookmark locally"))), /* @__PURE__ */ React.createElement("div", { className: "content" }, p.topics.includes("Events") && /* @__PURE__ */ React.createElement("div", { className: "eventLabel" }, "Event"), p.tags.map((t) => /* @__PURE__ */ React.createElement("div", { className: "tag", key: t }, t)), p.reply && /* @__PURE__ */ React.createElement("div", { className: "muted" }, p.reply), /* @__PURE__ */ React.createElement(Text, { value: p.texts[0], lines: p.lines[0] }), p.grok && /* @__PURE__ */ React.createElement("div", { className: "grokcard" }, /* @__PURE__ */ React.createElement("div", null, p.grok)), p.more && !p.grok && /* @__PURE__ */ React.createElement("a", { className: "blue outbound", href: p.url, ...external }, "Read full post on X"), /* @__PURE__ */ React.createElement(Media, { p, destination }), p.article && !quote && /* @__PURE__ */ React.createElement(ArticlePreview, { value: p.article }), p.card && !p.media.length && (destination ? /* @__PURE__ */ React.createElement("a", { className: "cardTarget", href: destination, ...external }, /* @__PURE__ */ React.createElement(Preview, { value: p.card })) : /* @__PURE__ */ React.createElement(Preview, { value: p.card, unresolved: !!p.source })), quote && /* @__PURE__ */ React.createElement("div", { className: "quote" + (thumb ? " thumb" : "") }, thumb && (thumb[0].includes("/media/") ? /* @__PURE__ */ React.createElement(Photo, { src: thumb[0] }) : /* @__PURE__ */ React.createElement(PageImage, { src: thumb[0], loading: "lazy", alt: "" })), /* @__PURE__ */ React.createElement(Byline, { n: quote, quote: true }), /* @__PURE__ */ React.createElement(Text, { value: p.texts[1], lines: p.lines[1] }), !thumb && /* @__PURE__ */ React.createElement(Media, { p, q: true, destination }), p.article && /* @__PURE__ */ React.createElement(ArticlePreview, { value: p.article }), p.names.slice(2).map((n, j) => /* @__PURE__ */ React.createElement("div", { key: j, className: "quote nested" }, nestedImage && (nestedImage.includes("/media/") ? /* @__PURE__ */ React.createElement(Photo, { src: nestedImage }) : /* @__PURE__ */ React.createElement(PageImage, { src: nestedImage, loading: "lazy", alt: "" })), /* @__PURE__ */ React.createElement(Byline, { n, quote: true }), /* @__PURE__ */ React.createElement(Text, { value: p.texts[j + 2], lines: p.lines[j + 2] })))), p.note && /* @__PURE__ */ React.createElement("div", { className: "note" }, /* @__PURE__ */ React.createElement("b", null, "Readers added context"), /* @__PURE__ */ React.createElement(Text, { value: p.note })), p.source && !p.article && /* @__PURE__ */ React.createElement("div", { className: "muted" }, destination ? /* @__PURE__ */ React.createElement("a", { className: "outbound", href: destination, ...external }, "From ", p.source, " \u2197") : /* @__PURE__ */ React.createElement(React.Fragment, null, "From ", p.source, " \xB7 ", /* @__PURE__ */ React.createElement("a", { className: "outbound", href: p.url, ...external }, "View post on X"))), !quote && !p.article && !p.media.length && !p.texts[0] && /* @__PURE__ */ React.createElement("span", { className: "blue" }, "Open post on X")), /* @__PURE__ */ React.createElement(Sources, { p }), /* @__PURE__ */ React.createElement("div", { className: "actions" }, ["message-circle", "repeat-2", "heart"].map((i, k) => /* @__PURE__ */ React.createElement("span", { key: i, title: ["Replies", "Reposts", "Likes"][k] }, /* @__PURE__ */ React.createElement(Icon, { i, s: 17 }), p.counts[k] || "0")), /* @__PURE__ */ React.createElement("button", { className: marked ? "blue" : "", title: "Bookmark locally", "aria-pressed": marked, onClick: () => bookmark(p.url) }, /* @__PURE__ */ React.createElement(Icon, { i: "bookmark", fill: marked, s: 18 })), /* @__PURE__ */ React.createElement("button", { "aria-label": "Share post", title: "Share post", onClick: () => sharePost(p.url, copy) }, /* @__PURE__ */ React.createElement(Icon, { i: "upload", s: 17 }))))));
}
const topics = ["All topics", "Events", "AI & ML", "Development", "Hardware", "Robotics & space", "Security & cloud", "Apps & products"];
const fmt = (n) => n.toLocaleString("en-US");
const searchIndex = (data) => data.map((p) => [p.url, p.ctx, ...p.texts, ...p.names.flatMap((n) => n.slice(0, 2)), p.card, p.article, p.grok, p.utc, ...(p.summaries || []).flatMap((s) => [s.title, s.text, s.url])].join(" ").toLowerCase());
function localDay(d = /* @__PURE__ */ new Date()) {
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
}
const snapshot = JSON.parse(document.getElementById("posts").textContent);
const embedded = Array.isArray(snapshot);
const emptyRows = [];
function issueIndex(source) {
  const days = /* @__PURE__ */ new Map();
  function add(date, file, count, tech, recent) {
    const day = localDay(date);
    if (!days.has(day)) days.set(day, { day, count: 0, tech: 0, recent: 0, allFiles: /* @__PURE__ */ new Set(), techFiles: /* @__PURE__ */ new Set() });
    const entry = days.get(day);
    entry.count += count;
    entry.tech += tech;
    entry.recent += recent;
    if (file) {
      entry.allFiles.add(file);
      if (tech) entry.techFiles.add(file);
    }
  }
  if (Array.isArray(source)) {
    for (const p of source) add(new Date(p.utc), null, 1, +p.tech, +!p.older);
  } else {
    if (source?.version !== 1 || !source.days) throw Error("Invalid issue index");
    for (const [file, bins] of Object.entries(source.days)) {
      if (!/^\d{4}-\d\d-\d\d$/.test(file)) throw Error("Invalid issue date");
      for (const [slot, count, tech, recent] of bins) add(new Date(slot * 9e5), file, count, tech, recent);
    }
  }
  return days;
}
const initialIssues = issueIndex(snapshot);
function useIssue(source, issues, day, tech, stand) {
  const [result, setResult] = state(null);
  const [attempt, retry] = React.useReducer((n) => n + 1, 0);
  const selection = React.useMemo(() => {
    if (embedded || stand) return null;
    const entry = issues.get(day);
    const files = tech ? entry?.techFiles : entry?.allFiles;
    if (!files?.size) return null;
    return Array.from(files, (date) => "/issues/" + date + (tech ? ".tech" : "") + ".json");
  }, [issues, day, tech, stand, attempt]);
  useEffect(() => {
    if (!selection) {
      setResult(null);
      return;
    }
    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), 2e4);
    Promise.all(selection.map(async (url) => {
      const res = await fetch(url, { cache: "no-store", signal: controller.signal, redirect: "error" });
      if (!res.ok) throw Error("Issue unavailable");
      const rows = await res.json();
      if (!Array.isArray(rows) || !rows.every((p) => p.url && p.utc && p.names?.length && Array.isArray(p.texts) && Array.isArray(p.topics) && (!tech || p.tech))) throw Error("Invalid issue");
      return rows;
    })).then((parts) => {
      if (active) setResult({ selection, day, tech, rows: parts.flat().filter((p) => localDay(new Date(p.utc)) === day).sort((a, b) => b.utc.localeCompare(a.utc)) });
    }).catch(() => {
      if (active) setResult((old) => old?.rows && old.day === day && old.tech === tech ? old : { selection, error: true });
    }).finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [selection]);
  const current = selection && (result?.selection === selection || result?.rows && result.day === day && result.tech === tech) ? result : null;
  return { data: embedded ? source : current?.rows || emptyRows, loading: !!selection && !current, error: current?.error, retry };
}
function useToday() {
  const [today, setToday] = state(() => localDay());
  useEffect(() => {
    let timer;
    function update() {
      clearTimeout(timer);
      const now = /* @__PURE__ */ new Date();
      setToday(localDay(now));
      timer = setTimeout(update, new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now + 100);
    }
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return today;
}
const dateName = (d) => (/* @__PURE__ */ new Date(d + "T12:00:00")).toLocaleDateString("en-US", { month: "short", day: "numeric", year: d.slice(0, 4) === String((/* @__PURE__ */ new Date()).getFullYear()) ? void 0 : "numeric" });
const positionKey = "xfSaved:reading-v2";
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
function historyEntries() {
  try {
    const items = JSON.parse(localStorage.getItem(positionKey));
    if (Array.isArray(items)) return items.filter((p) => p && typeof p.day === "string" && ["Tech updates", "All posts", "Bookmarks"].includes(p.view) && topics.includes(p.topic) && ["", "papers", "summaries"].includes(p.type) && typeof p.query === "string" && typeof p.url === "string" && Number.isFinite(p.top));
  } catch {
  }
  return [];
}
const filterKey = ({ day, view, topic, type, query }) => JSON.stringify([day, view, topic, type, query]);
function readPosition() {
  const p = historyEntries()[0];
  if (!p || p.visited !== localDay()) return {};
  if (p.day !== localDay() && !initialIssues.has(p.day)) return {};
  return p;
}
function useReadingPosition(list, filters, limit, setLimit, cardsMode) {
  const key = filterKey(filters);
  const saveNow = useRef(() => {
  });
  const current = useRef(null);
  const pending = useRef(null);
  React.useLayoutEffect(() => {
    if (cardsMode) {
      current.current = null;
      saveNow.current = () => {
      };
      return;
    }
    const cards = document.getElementsByTagName("article");
    if (current.current !== key) {
      current.current = key;
      pending.current = historyEntries().find((p) => filterKey(p) === key) || { atStart: true };
    }
    let frame, saveFrame, observer, timer, dirty = false;
    const target = pending.current;
    const index = target && !target.atStart ? list.findIndex((p) => p.url === target.url) : -1;
    if (index >= 0 && limit < Math.min(index + 15, list.length)) {
      setLimit(Math.min(list.length, index + 15));
      return;
    }
    const stop = () => {
      pending.current = null;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      clearTimeout(timer);
    };
    const remember = (entry) => {
      try {
        localStorage.setItem(positionKey, JSON.stringify([entry, ...historyEntries().filter((p) => filterKey(p) !== key).slice(0, 23)]));
      } catch {
      }
    };
    const store = () => {
      if (pending.current || !cards.length || !list.length) return;
      let start = 0, end = cards.length - 1;
      const edge = document.querySelector("header").getBoundingClientRect().bottom;
      while (start < end) {
        const mid = start + end >> 1;
        if (cards[mid].getBoundingClientRect().bottom <= edge + 1) start = mid + 1;
        else end = mid;
      }
      if (!list[start]) return;
      const bounds = cards[start].getBoundingClientRect();
      const entry = { ...filters, visited: localDay(), url: list[start].url, top: bounds.top, atStart: scrollY < 2 };
      remember(entry);
      dirty = false;
    };
    saveNow.current = store;
    const queue = () => {
      if (pending.current) return;
      dirty = true;
      if (!saveFrame) saveFrame = requestAnimationFrame(() => {
        saveFrame = 0;
        store();
      });
    };
    if (index >= 0 && cards[index]) {
      remember({ ...target, visited: localDay() });
      const anchor = cards[index];
      const align = () => {
        if (!pending.current) return;
        const box = anchor.getBoundingClientRect();
        const delta = box.top - Math.max(target.top, 55 - box.height);
        if (Math.abs(delta) > 0.5) window.scrollBy(0, delta);
      };
      align();
      const schedule = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(align);
      };
      observer = new ResizeObserver(schedule);
      observer.observe(document.querySelector("main"));
      observer.observe(anchor);
      schedule();
      timer = setTimeout(() => {
        align();
        stop();
      }, 1800);
    } else if (target) {
      window.scrollTo(0, 0);
      stop();
      store();
    }
    const hide = () => {
      if (document.hidden && dirty) store();
    };
    const leave = () => {
      if (dirty) store();
    };
    const events = ["wheel", "pointerdown", "touchstart", "keydown"];
    for (const e of events) window.addEventListener(e, stop, { passive: true });
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("pagehide", leave);
    document.addEventListener("visibilitychange", hide);
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(saveFrame);
      clearTimeout(timer);
      observer?.disconnect();
      for (const e of events) window.removeEventListener(e, stop);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("pagehide", leave);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [key, limit, list, cardsMode]);
  return () => {
    saveNow.current();
    setLimit(35);
  };
}
function timeLabel(d, now) {
  if (d.toDateString() !== now.toDateString()) return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: d.getFullYear() === now.getFullYear() ? void 0 : "numeric" });
  const mins = Math.floor((now - d) / 6e4);
  return mins < 1 ? "now" : mins < 60 ? mins + "m" : Math.floor(mins / 60) + "h";
}
function TimeStamp({ utc }) {
  const d = new Date(utc);
  const [now, tick] = state(() => /* @__PURE__ */ new Date());
  useEffect(() => {
    if (d.toDateString() !== now.toDateString()) return;
    const refresh = () => tick(/* @__PURE__ */ new Date());
    const timer = setTimeout(refresh, 60020 - (now - d) % 6e4);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [utc, now]);
  return /* @__PURE__ */ React.createElement("time", { dateTime: utc, title: d.toLocaleString() }, timeLabel(d, now));
}
function bindPull(node, show, refresh) {
  const passive = !!node.classList?.contains("cardMode");
  let origin = null, dragging = false, distance = 0;
  const cancel = () => {
    origin = null;
    dragging = false;
    distance = 0;
    show(0);
  };
  function start(e) {
    cancel();
    if (e.target.closest("article")?.scrollTop > 0 || window.scrollY > 0 || e.touches.length !== 1 || e.target.closest("input,select,button,summary,video,textarea,.scrub,.seam,.movieFrame") || window.getSelection()?.toString()) return;
    origin = e.touches[0];
  }
  function move(e) {
    if (!origin) return;
    if (window.scrollY > 0 || e.touches.length !== 1 || !passive && !e.cancelable) return cancel();
    const dy = e.touches[0].clientY - origin.clientY;
    const dx = Math.abs(e.touches[0].clientX - origin.clientX);
    if (!dragging) {
      if (dy < 0 || dx > Math.max(4, dy)) return cancel();
      if (dy <= 0 || passive && dy < 8) return;
      dragging = true;
    }
    if (passive && dx > Math.max(6, dy)) return cancel();
    if (!passive) e.preventDefault();
    distance = Math.max(0, Math.min(140, dy));
    show(distance);
  }
  function end() {
    const trigger = dragging && distance >= 90 && window.scrollY <= 0;
    cancel();
    if (trigger) refresh();
  }
  const listeners = { touchstart: start, touchmove: move, touchend: end, touchcancel: cancel };
  for (const [event, fn] of Object.entries(listeners)) node.addEventListener(event, fn, { passive: passive || event !== "touchmove" });
  return () => {
    for (const [event, fn] of Object.entries(listeners)) node.removeEventListener(event, fn);
  };
}
async function getSnapshot() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15e3);
  try {
    const response = await fetch(location.href, { cache: "no-store", signal: controller.signal, redirect: "error" });
    if (!response.ok) throw Error("Fetch failed");
    const page = await response.text();
    const marker = 'id="posts">';
    const start = page.indexOf(marker), end = page.indexOf("<\/script>", start);
    if (start < 0 || end < 0) throw Error("Missing posts");
    const rows = JSON.parse(page.slice(start + marker.length, end));
    if (!embedded) {
      issueIndex(rows);
      return rows;
    }
    if (!Array.isArray(rows) || !rows.length || !rows.every((r) => r.url && r.utc && r.names?.length && Array.isArray(r.texts) && Array.isArray(r.topics))) throw Error("Invalid posts");
    return rows;
  } finally {
    clearTimeout(timeout);
  }
}
function PullRefresh({ onRefresh }) {
  const [distance, show] = state(0), [busy, setBusy] = state(false);
  const marker = useRef(null), handler = useRef(onRefresh), pending = useRef(false);
  handler.current = onRefresh;
  useEffect(() => bindPull(marker.current.closest("main"), (n) => {
    if (!pending.current) show(n);
  }, async () => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      await handler.current();
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }), []);
  const ready = distance >= 90;
  return /* @__PURE__ */ React.createElement("div", { ref: marker, className: "pull", role: "status", style: { height: busy ? 48 : distance * 0.52, transition: distance ? "none" : void 0 } }, (distance > 0 || busy) && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("span", { "aria-hidden": "true", className: busy ? "spinning" : "", style: { transform: ready ? "rotate(180deg)" : "none" } }, busy ? "\u21BB" : "\u2193"), busy ? "Refreshing\u2026" : ready ? "Release to refresh" : "Pull to refresh"));
}
/*! CC0 recordings, trimmed and levelled: Kodack, Book Page Turn (freesound.org/s/256475);
    lexjharold, Quick Page Flipping (freesound.org/s/732601). */
const paperSound = (() => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const clips = ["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"];
  const buffers = [], playing = /* @__PURE__ */ new Set();
  let enabled = false, ctx, master, last = -1, riffle, timer;
  function unlock() {
    if (!enabled || document.hidden) return;
    try {
      if (!ctx) {
        ctx = new Audio({ latencyHint: "interactive" });
        master = ctx.createGain();
        master.connect(ctx.destination);
        clips.forEach((clip, i) => {
          const bytes = Uint8Array.from(atob(clip), (c) => c.charCodeAt(0));
          ctx.decodeAudioData(bytes.buffer).then((buffer) => {
            buffers[i] = buffer;
          }).catch(() => {
          });
        });
      }
      if (ctx.state === "suspended" || ctx.state === "interrupted") ctx.resume().catch(() => {
      });
    } catch {
      enabled = false;
    }
  }
  function release() {
    clearTimeout(timer);
    if (!riffle) return;
    const { source, volume } = riffle;
    riffle = null;
    volume.gain.setTargetAtTime(0, ctx.currentTime, 0.028);
    source.stop(ctx.currentTime + 0.16);
  }
  function play(kind) {
    if (!enabled || !master || document.hidden || ctx.state !== "running") return;
    try {
      const rapid = kind === "flutter";
      if (rapid) {
        clearTimeout(timer);
        timer = setTimeout(release, 145);
        if (riffle) return;
      } else release();
      const choices = [0, 1, 2, 3].filter((i2) => buffers[i2] && i2 !== last);
      const i = rapid ? 4 : choices[Math.floor(Math.random() * choices.length)] ?? last;
      if (!buffers[i]) return;
      const source = ctx.createBufferSource(), volume = ctx.createGain();
      source.buffer = buffers[i];
      volume.gain.value = [0.36, 0.34, 0.45, 0.18, 0.26][i];
      if (rapid) {
        source.loop = true;
        riffle = { source, volume };
      } else last = i;
      source.connect(volume);
      volume.connect(master);
      playing.add(source);
      source.onended = () => {
        playing.delete(source);
        source.disconnect();
        volume.disconnect();
      };
      source.start();
    } catch {
    }
  }
  function mute() {
    enabled = false;
    clearTimeout(timer);
    riffle = null;
    if (!master) return;
    master.gain.setTargetAtTime(0, ctx.currentTime, 6e-3);
    for (const voice of playing) voice.stop(ctx.currentTime + 0.035);
  }
  function toggle() {
    if (enabled) mute();
    else {
      enabled = true;
      unlock();
      if (master) master.gain.setTargetAtTime(1, ctx.currentTime, 9e-3);
    }
    return enabled;
  }
  return { unlock, play, toggle, mute, get enabled() {
    return enabled;
  }, available: !!Audio };
})();
function PageSounds({ compact = false }) {
  const [on, setOn] = state(paperSound.enabled);
  return paperSound.available ? /* @__PURE__ */ React.createElement("button", { className: "soundSwitch", role: "switch", "aria-label": "Page sounds", title: on ? "Mute page sounds" : "Unmute page sounds", "aria-checked": on, onClick: () => setOn(paperSound.toggle()) }, compact ? /* @__PURE__ */ React.createElement("svg", { "aria-hidden": "true", width: "19", height: "19", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round" }, /* @__PURE__ */ React.createElement("path", { d: "M3 9h4l5-4v14l-5-4H3z" }), on ? /* @__PURE__ */ React.createElement("path", { d: "M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" }) : /* @__PURE__ */ React.createElement("path", { d: "m16 9.5 5 5m0-5-5 5" })) : /* @__PURE__ */ React.createElement(React.Fragment, null, "Page sounds", /* @__PURE__ */ React.createElement("span", null, on ? "On" : "Off"))) : null;
}
const LinenSeam = React.memo(function LinenSeam2() {
  return /* @__PURE__ */ React.createElement("div", { className: "seam", role: "scrollbar", "aria-label": "Reading position", "aria-controls": "reading-page", "aria-orientation": "vertical", "aria-valuemin": "0", "aria-valuemax": "100" }, /* @__PURE__ */ React.createElement("svg", { className: "hinge", width: "100%", height: "100%", viewBox: "0 0 28 720", preserveAspectRatio: "none" }, /* @__PURE__ */ React.createElement("defs", null, /* @__PURE__ */ React.createElement("linearGradient", { id: "foldShade" }, /* @__PURE__ */ React.createElement("stop", { stopColor: "#78502e", stopOpacity: ".23" }), /* @__PURE__ */ React.createElement("stop", { offset: ".23", stopColor: "#fff6d9", stopOpacity: ".25" }), /* @__PURE__ */ React.createElement("stop", { offset: ".43", stopColor: "#fffdf0", stopOpacity: ".42" }), /* @__PURE__ */ React.createElement("stop", { offset: ".54", stopColor: "#ac8759", stopOpacity: ".14" }), /* @__PURE__ */ React.createElement("stop", { offset: "1", stopColor: "#ab834e", stopOpacity: "0" })), /* @__PURE__ */ React.createElement("filter", { id: "foldFiber" }, /* @__PURE__ */ React.createElement("feTurbulence", { type: "fractalNoise", baseFrequency: ".7 .48", numOctaves: "3", seed: "7" }), /* @__PURE__ */ React.createElement("feColorMatrix", { type: "saturate", values: "0" })), /* @__PURE__ */ React.createElement("radialGradient", { id: "needle" }, /* @__PURE__ */ React.createElement("stop", { stopColor: "#432814" }), /* @__PURE__ */ React.createElement("stop", { offset: ".29", stopColor: "#72451e" }), /* @__PURE__ */ React.createElement("stop", { offset: ".52", stopColor: "#b79565", stopOpacity: ".8" }), /* @__PURE__ */ React.createElement("stop", { offset: "1", stopColor: "#d6be94", stopOpacity: "0" })), /* @__PURE__ */ React.createElement("linearGradient", { id: "flax", gradientUnits: "userSpaceOnUse", x1: "12.65", x2: "15.35", y1: "0", y2: "0" }, /* @__PURE__ */ React.createElement("stop", { stopColor: "#b08d61" }), /* @__PURE__ */ React.createElement("stop", { offset: ".27", stopColor: "#f2deaf" }), /* @__PURE__ */ React.createElement("stop", { offset: ".57", stopColor: "#fffef3" }), /* @__PURE__ */ React.createElement("stop", { offset: ".81", stopColor: "#f6e6c1" }), /* @__PURE__ */ React.createElement("stop", { offset: "1", stopColor: "#c4a377" })), /* @__PURE__ */ React.createElement("pattern", { id: "twist", patternUnits: "userSpaceOnUse", width: "5", height: "3.6" }, /* @__PURE__ */ React.createElement("path", { d: "M0 -2l5 4M0 1.6l5 4M0 5.2l5 4", stroke: "#966c3e", opacity: ".42", strokeWidth: ".65" }), /* @__PURE__ */ React.createElement("path", { d: "M0 -1l5 4M0 2.6l5 4", stroke: "#fffdf3", opacity: ".72", strokeWidth: ".65" })), /* @__PURE__ */ React.createElement("g", { id: "eye" }, /* @__PURE__ */ React.createElement("ellipse", { rx: "3.45", ry: "4.4", fill: "url(#needle)" }), /* @__PURE__ */ React.createElement("path", { d: "M-1.8 .65Q-1.6 -2.45 .3 -2.2T1.7 -.5", fill: "none", stroke: "#fffbed", strokeWidth: ".72", opacity: ".75" }), /* @__PURE__ */ React.createElement("path", { d: "M-1.4 .8Q-.3 -2.6 1.45 -.1", stroke: "#573722", opacity: ".82", strokeWidth: ".72", fill: "none" }))), /* @__PURE__ */ React.createElement("rect", { width: "28", height: "720", fill: "url(#foldShade)" }), /* @__PURE__ */ React.createElement("path", { d: "M14.3 0Q13.6 78 14.5 130T14 273T14.3 420T14 578T14.4 720", stroke: "#785537", strokeOpacity: ".14", strokeWidth: ".65", fill: "none" }), /* @__PURE__ */ React.createElement("rect", { width: "26", height: "720", filter: "url(#foldFiber)", opacity: ".14" })), /* @__PURE__ */ React.createElement("div", { className: "stitches" }, Array(11).fill(0.12).map((bow, n) => {
    const d = "M14 20 C" + (13.4 + bow) + " 23 " + (14 + bow * 3) + " 54 14 80";
    return /* @__PURE__ */ React.createElement("svg", { key: n, viewBox: "0 0 28 100", preserveAspectRatio: "none" }, /* @__PURE__ */ React.createElement("use", { href: "#eye", x: "14", y: "20" }), /* @__PURE__ */ React.createElement("use", { href: "#eye", transform: "translate(14 80) scale(1 -1)" }), /* @__PURE__ */ React.createElement("g", { fill: "none", strokeLinecap: "round" }, /* @__PURE__ */ React.createElement("path", { d, stroke: "#784b21", strokeOpacity: ".12", strokeWidth: "4.5", transform: "translate(-.65 .55)" }), /* @__PURE__ */ React.createElement("path", { d, stroke: "#603811", strokeOpacity: ".32", strokeWidth: "3", transform: "translate(-.44 .35)" }), /* @__PURE__ */ React.createElement("path", { d, stroke: "url(#flax)", strokeWidth: "2.3" }), /* @__PURE__ */ React.createElement("path", { d, stroke: "url(#twist)", strokeWidth: "2" })));
  })));
});
function readingStep(page) {
  return Math.min(64, Math.max(8, (page.scrollHeight - page.clientHeight) / 6));
}
function bindSeam(rail, page) {
  const seam = rail.parentElement.querySelector(".seam");
  const thread = seam.querySelector(".stitches");
  let range = 0, pitch = 0, drag = null;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  function draw() {
    const ratio = range ? clamp(page.scrollTop / range) : 0;
    const shift = (page.scrollTop % pitch + pitch) % pitch;
    thread.style.transform = "translate3d(0," + -shift + "px,0)";
    seam.setAttribute("aria-valuenow", Math.round(ratio * 100));
  }
  function measure() {
    range = Math.max(0, page.scrollHeight - page.clientHeight);
    pitch = thread.firstElementChild.getBoundingClientRect().height || 92;
    seam.classList.toggle("scrollable", range > 0);
    seam.tabIndex = range ? 0 : -1;
    seam.setAttribute("aria-hidden", String(!range));
    draw();
  }
  function start(e) {
    if (!range || !e.isPrimary || e.button !== 0 || rail.classList.contains("inMotion")) return;
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId, origin: page.scrollTop };
    seam.setPointerCapture(e.pointerId);
  }
  function move(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.active) {
      if (Math.hypot(dx, dy) < 7) return;
      if (Math.abs(dy) <= Math.abs(dx) * 0.88) {
        drag = null;
        return;
      }
      drag.active = true;
    }
    page.scrollTop = drag.origin + dy;
  }
  function end(e) {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
  }
  function wheel(e) {
    if (e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    page.scrollTop += e.deltaY * (e.deltaMode === 1 ? 20 : e.deltaMode === 2 ? page.clientHeight : 1);
  }
  function key(e) {
    const step = page.clientHeight * 0.85, line = readingStep(page);
    const delta = { Home: -range, End: range, PageUp: -step, PageDown: step, ArrowUp: -line, ArrowDown: line }[e.key];
    if (delta == null) return;
    e.preventDefault();
    page.scrollTop += delta;
  }
  page.id = "reading-page";
  const events = [[page, "scroll", draw], [seam, "pointerdown", start], [seam, "pointermove", move], [seam, "pointerup", end], [seam, "pointercancel", end], [seam, "lostpointercapture", end], [seam, "wheel", wheel, { passive: false }], [seam, "keydown", key]];
  for (const [node, ...args] of events) node.addEventListener(...args);
  const observer = new ResizeObserver(measure);
  observer.observe(page);
  for (const child of page.children) observer.observe(child);
  measure();
  return () => {
    observer.disconnect();
    page.removeAttribute("id");
    for (const [node, ...args] of events) node.removeEventListener(...args);
  };
}
function Grain() {
  return /* @__PURE__ */ React.createElement("svg", { "aria-hidden": "true", className: "grain", width: "100%", height: "100%" }, /* @__PURE__ */ React.createElement("filter", { id: "grain" }, /* @__PURE__ */ React.createElement("feTurbulence", { type: "fractalNoise", baseFrequency: ".79", numOctaves: "3", stitchTiles: "stitch" })), /* @__PURE__ */ React.createElement("rect", { width: "100%", height: "100%", filter: "url(#grain)" }));
}
function bindScrub(node, count, current, preview, commit) {
  let hold = null, timer = 0, frame = 0;
  const last = count - 1;
  function stop(accept) {
    if (!hold) return;
    const { id, active, index } = hold;
    hold = null;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    frame = 0;
    if (node.hasPointerCapture(id)) node.releasePointerCapture(id);
    if (active) {
      preview(null, accept ? index : null);
      if (accept && index !== current) commit(index);
    }
  }
  function activate() {
    if (!hold) return;
    const bounds = node.parentElement.getBoundingClientRect();
    hold.left = bounds.left + 16;
    hold.span = Math.max(1, bounds.width - 32);
    hold.active = true;
    preview(current);
  }
  function start(e) {
    if (!last || hold || !e.isPrimary || e.button !== 0 || node.closest("main")?.querySelector(".inMotion,.leaving,.contentsPanel")) return;
    node.setPointerCapture(e.pointerId);
    hold = { id: e.pointerId, x: e.clientX, y: e.clientY, index: current, active: false };
    timer = setTimeout(activate, 320);
  }
  function move(e) {
    const h = hold;
    if (!h || h.id !== e.pointerId) return;
    const dx = Math.abs(e.clientX - h.x);
    if (!h.active) {
      if (Math.abs(e.clientY - h.y) > 12 && dx < 8) return stop(false);
      if (dx < 7) return;
      clearTimeout(timer);
      activate();
    }
    if (!h.moved && dx < 3) return;
    h.moved = true;
    const n = Math.max(0, Math.min(last, Math.round((e.clientX - h.left) * last / h.span)));
    if (n === h.index) return;
    h.index = n;
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      if (hold === h) preview(h.index);
    });
  }
  function end(e) {
    if (hold?.id !== e.pointerId) return;
    if (e.type === "pointerup" && hold.active) move(e);
    stop(e.type === "pointerup");
  }
  const cancel = () => stop(false);
  const menu = (e) => e.preventDefault();
  function key(e) {
    if (e.key === "Escape") return cancel();
    if (e.target !== node || hold) return;
    const jump = { Home: 0, End: last, ArrowRight: current + 1, ArrowLeft: current - 1, ArrowUp: current + 1, ArrowDown: current - 1, PageUp: current + 10, PageDown: current - 10 }[e.key];
    if (jump !== void 0) {
      e.preventDefault();
      commit(Math.max(0, Math.min(last, jump)));
    }
  }
  const handlers = [[node, "pointerdown", start], [node, "pointermove", move], [node, "pointerup", end], [node, "pointercancel", end], [node, "lostpointercapture", end], [node, "contextmenu", menu], [window, "blur", cancel], [window, "resize", cancel], [window, "keydown", key, true]];
  for (const [target, ...args] of handlers) target.addEventListener(...args);
  return () => {
    for (const [target, ...args] of handlers) target.removeEventListener(...args);
    cancel();
  };
}
function PageScrubber({ list, current, commit, scrub, setScrub }) {
  const node = useRef(null);
  const active = !!scrub?.held, n = active ? scrub.to : current;
  React.useLayoutEffect(() => {
    function show(index, landing) {
      const to = index ?? landing;
      if (to == null) {
        setScrub(null);
        return;
      }
      if (landing != null && landing !== current && matchMedia("(prefers-reduced-motion: reduce)").matches) paperSound.play("turn");
      setScrub((old) => ({ from: old?.from ?? current, to, held: index != null }));
    }
    return bindScrub(node.current, list.length, current, show, commit);
  }, [list, current, commit, setScrub]);
  const label = "Page " + fmt(n + 1) + " of " + fmt(list.length);
  const percent = active ? n / Math.max(1, list.length - 1) : (n + 1) / list.length;
  return /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "scrub" + (active ? " scrubbing" : ""),
      ref: node,
      role: "slider",
      "aria-label": "Issue page",
      tabIndex: list.length > 1 ? 0 : -1,
      "aria-valuetext": label,
      "aria-valuenow": n + 1,
      "aria-valuemin": 1,
      "aria-valuemax": list.length,
      "aria-disabled": list.length === 1,
      title: list.length > 1 ? "Hold and slide to browse pages" : label
    },
    /* @__PURE__ */ React.createElement("span", { className: "pageNumber" }, label),
    /* @__PURE__ */ React.createElement("div", { className: "meter" }, /* @__PURE__ */ React.createElement("div", { style: { width: percent * 100 + "%" } }))
  );
}
function printThrough({ face, flap }, top) {
  const ink = face.cloneNode(true);
  ink.className = "leaf ink";
  ink.setAttribute("inert", "");
  ink.setAttribute("aria-hidden", "true");
  const paper = ink.querySelector("article");
  paper.removeAttribute("id");
  paper.removeAttribute("data-id");
  ink.querySelector(".menu")?.remove();
  for (const video of ink.querySelectorAll(".movieFrame")) video.remove();
  flap.replaceChildren(ink);
  paper.scrollTop = top;
}
function bendSheet({ grip, w, h, mask, face, flap, ridge }, p, fold = 1) {
  const lift = Math.sin(Math.PI * p), k = (0.5 - grip) * 0.76 * lift * w / h;
  const c = (1 - p) * w - k * h / 2, dx = c - w, r = 2 * k / (1 + k * k);
  mask.style.transform = "matrix(1,0," + k + ",1," + dx + ",0)";
  face.style.transform = "matrix(1,0," + -k + ",1," + -dx + ",0)";
  flap.style.transform = "matrix(" + -fold + "," + r + "," + k * fold + "," + (1 - r * k) + "," + (w + c * fold) + "," + -r * c + ")";
  ridge.style.transform = "scaleX(" + Math.min(1, lift * 1.6) * Math.sqrt(fold) + ")";
  flap.style.opacity = Math.min(1, lift * 10);
}
function advanceStack(stack, target, ms, sound) {
  if (ms > 12) {
    let moved = false;
    const steps = Math.ceil(ms / 12);
    for (let i = 0; i < steps; i++) moved = advanceStack(stack, target, ms / steps, sound) || moved;
    return moved;
  }
  const pages = stack.pages;
  const first = pages[0].n, last = pages[pages.length - 1].n;
  const gap = Math.max(target - last, first - target, 0);
  const interval = stack.interval = Math.min(stack.interval ?? 94, Math.max(21, 115 / Math.sqrt(gap || 1)));
  const step = ms / Math.min(380, Math.max(120, interval * 5.3));
  let changed = false;
  stack.elapsed = Math.min(interval, stack.elapsed) + ms;
  if (gap && stack.elapsed >= interval && pages.length < 8) {
    stack.stride = Math.max(stack.stride || 1, Math.ceil(gap / 48));
    const stride = Math.min(gap, stack.stride);
    if (target > last) pages.push({ n: last + stride, p: 0 });
    else pages.unshift({ n: first - stride, p: 1 });
    sound?.("flutter", Math.min(1, Math.sqrt(interval / 62)));
    stack.elapsed -= interval;
    changed = true;
  }
  for (let i = 0; i < pages.length - 1; i++) {
    const page = pages[i];
    page.p = Math.max(0, Math.min(1, page.p + (target > page.n ? step : -step)));
  }
  while (pages.length > 1 && pages[0].p === 1) {
    pages.shift();
    changed = true;
  }
  while (pages.length > 1 && pages[pages.length - 2].p === 0 && target <= pages[pages.length - 2].n) {
    pages.pop();
    changed = true;
  }
  return changed;
}
function ScrubFlip({ rail, list, current, render, offsets, scrub, finish }) {
  const stack = useRef(null), sheets = useRef(/* @__PURE__ */ new Map()), target = useRef(null);
  const [visible, setVisible] = state([]);
  const running = !!scrub;
  const reduced = running && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function clear(sheet) {
    const { slide, mask, face, flap, ridge } = sheet;
    flap.replaceChildren();
    for (const node of [mask, face, flap, ridge]) node.removeAttribute("style");
    slide.classList.remove("fanning", "turning", "passing");
    slide.style.zIndex = "";
  }
  function paint() {
    const s = stack.current;
    for (const { n, p } of s.pages) {
      const sheet = sheets.current.get(n);
      if (sheet) bendSheet(sheet, p * p * (3 - 2 * p), s.fold);
    }
  }
  React.useLayoutEffect(() => {
    target.current = scrub;
    if (!running) return;
    let s = stack.current;
    if (!s) {
      s = stack.current = { pages: [{ n: scrub.from, p: 0 }], elapsed: 100, fold: 1 };
      setVisible([scrub.from]);
    }
    if (reduced) {
      s.pages = [{ n: scrub.to, p: 0 }];
      setVisible([scrub.to]);
    }
    if (s.frame) return;
    let last = performance.now();
    function tick(now) {
      s.frame = 0;
      const next = target.current;
      if (!next) return;
      const ms = Math.max(0, Math.min(50, now - last));
      last = now;
      const changed = advanceStack(s, next.to, ms, paperSound.play);
      const depth = s.pages.length - 1;
      const fold = depth >= 4 ? 0.23 : depth === 3 ? 0.31 : depth === 2 ? 0.5 : 1;
      s.fold += (fold - s.fold) * (1 - Math.exp(-ms / 56));
      if (changed) setVisible(s.pages.map((page) => page.n));
      if (!depth && s.pages[0].n === next.to) {
        s.interval = s.stride = void 0;
        s.elapsed = 100;
        if (!next.held) finish(null);
        return;
      }
      if (!changed) paint();
      s.frame = requestAnimationFrame(tick);
    }
    s.frame = requestAnimationFrame(tick);
  }, [scrub, reduced]);
  React.useLayoutEffect(() => {
    if (!running) return;
    return () => {
      cancelAnimationFrame(stack.current?.frame);
      stack.current = null;
      for (const sheet of sheets.current.values()) clear(sheet);
      sheets.current.clear();
      setVisible([]);
    };
  }, [running]);
  React.useLayoutEffect(() => {
    if (!running || !visible.length || !stack.current) return;
    const el = rail.current;
    const { width: w, height: h } = el.getBoundingClientRect();
    const next = /* @__PURE__ */ new Map();
    for (const n of visible) {
      const slide = el.children[n], mask = slide?.firstElementChild;
      if (!mask) continue;
      let sheet = sheets.current.get(n);
      if (!sheet || sheet.mask !== mask) {
        sheet = { w, h, grip: 0.86 + 0.04 * (n % 3), slide, mask, face: mask.children[0], flap: mask.children[1], ridge: mask.children[2] };
        const article = sheet.face.querySelector("article");
        if (n !== scrub.from) article.scrollTop = offsets.current.get(list[n].url) || 0;
        slide.classList.add("fanning", "turning");
        slide.style.zIndex = String(list.length - n + 2);
        if (!reduced && visible.length <= 3) printThrough(sheet, article.scrollTop);
        if (n !== scrub.from && n !== scrub.to && visible.length > 2) slide.classList.add("passing");
      }
      if (visible.length === 1 || n === scrub.to) slide.classList.remove("passing");
      next.set(n, sheet);
    }
    for (const [n, sheet] of sheets.current) if (!next.has(n)) clear(sheet);
    sheets.current = next;
    paint();
  }, [visible, running]);
  const blanks = React.useMemo(() => list.map((p) => /* @__PURE__ */ React.createElement("div", { key: p.url, className: "slide", tabIndex: -1, inert: "" })), [list]);
  const slides = blanks.slice();
  const mounted = new Set(running ? visible : []);
  for (let n = current - 2; n <= current + 2; n++) mounted.add(n);
  if (scrub) mounted.add(scrub.from);
  for (const n of mounted) {
    const p = list[n];
    if (!p) continue;
    slides[n] = /* @__PURE__ */ React.createElement("div", { className: "slide", key: p.url, "aria-current": current === n ? "true" : void 0, tabIndex: current === n ? 0 : -1, inert: n !== current ? "" : void 0 }, /* @__PURE__ */ React.createElement("div", { className: "mask" }, /* @__PURE__ */ React.createElement("div", { className: "leaf" }, /* @__PURE__ */ React.createElement(PageContent, { post: p, render, priority: n === current || n === scrub?.to ? "high" : "low" })), /* @__PURE__ */ React.createElement("div", { className: "reverse" }), /* @__PURE__ */ React.createElement("div", { className: "ridge" })));
  }
  return /* @__PURE__ */ React.createElement("div", { className: "deck", ref: rail, "aria-label": "Book pages" }, slides);
}
const PageContent = React.memo(function PageContent2({ post, render, priority }) {
  return /* @__PURE__ */ React.createElement(BookPage.Provider, { value: priority }, render(post));
});
function bindTurn(el, index, commit, offset, exitIssue, sound) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let drag = null, turn = null, frame = 0, settling = false, block = false, lastWheel = -Infinity;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  function begin(dir, grip) {
    const dest = el.children[index + dir];
    if (!dest) {
      if (!drag || !exitIssue) return false;
      const book = el.closest(".cardMode"), shelf = document.querySelector(".shelfPreview");
      const box = book.getBoundingClientRect();
      if (!shelf || !box.width) return false;
      const distance = (dir > 0 ? box.right : window.innerWidth - box.left) + 48;
      turn = { book, shelf, dir, w: box.width, distance, progress: 0 };
      book.classList.add("leaving");
      shelf.classList.add("revealed");
      paint(0);
      return true;
    }
    const front = el.children[Math.min(index, index + dir)], under = dir > 0 ? dest : el.children[index];
    const face = front.querySelector(".leaf"), mask = front.firstElementChild;
    const { width: w, height: h, top } = el.getBoundingClientRect();
    if (!face || !w || !h) return false;
    dest.querySelector("article").scrollTop = offset(index + dir);
    turn = { dir, grip, w, h, top, front, under, face, mask, flap: mask.children[1], ridge: mask.children[2], progress: 0 };
    front.classList.add("turning");
    under.classList.add("under");
    el.classList.add("inMotion");
    if (!reduce.matches && face.cloneNode) printThrough(turn, face.querySelector("article").scrollTop);
    paint(0);
    return true;
  }
  function paint(progress) {
    const { dir, w, mask } = turn;
    turn.progress = progress;
    if (turn.book) {
      const { book, shelf, distance } = turn;
      const shown = clamp(progress * w / distance);
      shelf.style.opacity = String(1 - (1 - shown) ** 4);
      if (reduce.matches) book.style.opacity = String(1 - shown);
      else book.style.transform = "translate3d(" + -dir * progress * w + "px,0,0)";
      return;
    }
    if (progress > 0.07 && !turn.rustled) {
      turn.rustled = true;
      sound?.("turn");
    }
    const p = dir > 0 ? progress : 1 - progress;
    if (reduce.matches) {
      mask.style.opacity = 1 - p;
      return;
    }
    bendSheet(turn, p);
  }
  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!turn) return;
    if (turn.book) {
      const { book, shelf } = turn;
      book.classList.remove("leaving");
      shelf.classList.remove("revealed");
      book.style.transform = book.style.opacity = shelf.style.opacity = "";
      turn = null;
      settling = false;
      return;
    }
    const { mask, face, flap, ridge, front, under } = turn;
    flap.replaceChildren?.();
    for (const n of [mask, face, flap, ridge]) n.removeAttribute("style");
    front.classList.remove("turning");
    under.classList.remove("under");
    el.classList.remove("inMotion");
    turn = null;
    settling = false;
  }
  function release(complete) {
    cancelAnimationFrame(frame);
    settling = true;
    const start = turn.progress, end = complete ? turn.book ? turn.distance / turn.w : 1 : 0, dest = index + turn.dir;
    const duration = reduce.matches ? 0 : Math.min(410, 115 + 295 * Math.abs(end - start));
    const time = performance.now();
    const tick = (now) => {
      const t = duration ? clamp((now - time) / duration) : 1;
      const ease = start === 0 ? t * t * (3 - 2 * t) : 1 - (1 - t) ** 3;
      paint(start + (end - start) * ease);
      if (t < 1) {
        frame = requestAnimationFrame(tick);
        return;
      }
      if (complete) ReactDOM.flushSync(() => turn.book ? exitIssue() : commit(dest));
      else clear();
    };
    frame = requestAnimationFrame(tick);
  }
  function go(dir) {
    if (!turn && !drag && begin(dir, 0.86)) release(true);
  }
  function down(e) {
    if (!e.isPrimary || e.button !== 0 || turn || e.target.closest("button,summary,input,select,video,.movieFrame,.menu,.media.multi")) return;
    if (e.pointerType !== "touch" && e.target.closest(".body")) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX, time: e.timeStamp, v: 0 };
  }
  function move(e) {
    const d = drag;
    if (!d || d.id !== e.pointerId || settling) return;
    const x = d.x - e.clientX, y = d.y - e.clientY;
    if (!turn) {
      if (Math.hypot(x, y) < 7) return;
      if (Math.abs(y) > Math.abs(x) * 0.88) {
        drag = null;
        return;
      }
      block = true;
      if (!begin(Math.sign(x), 0.5)) {
        drag = null;
        return;
      }
      if (el.hasPointerCapture(e.pointerId) === false && e.buttons) el.setPointerCapture(e.pointerId);
    }
    const dt = e.timeStamp - d.time;
    if (dt > 0) d.v = 0.32 * d.v + 0.68 * (d.last - e.clientX) / dt;
    d.time = e.timeStamp;
    d.last = e.clientX;
    if (!turn.book) turn.grip = clamp((e.clientY - turn.top) / turn.h);
    d.progress = clamp(x * turn.dir / turn.w);
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      if (turn && drag) paint(d.progress);
    });
  }
  function up(e) {
    const d = drag;
    if (!d || d.id !== e.pointerId) return;
    drag = null;
    if (!turn || settling) return;
    const v = e.timeStamp - d.time < 95 ? d.v * turn.dir : 0;
    const done = d.progress > 0.06 && d.progress + Math.max(-0.28, Math.min(0.32, v * 170 / turn.w)) > 0.34;
    if (!reduce.matches || turn.book) paint(d.progress);
    const leave = d.progress > 0.14 && v > -0.22 && d.progress + Math.min(0.25, v * 145 / turn.w) > 0.39;
    release(e.type === "pointerup" && (turn.book ? leave : done));
  }
  const click = (e) => {
    if (block && e.detail !== 0) {
      e.preventDefault();
      e.stopPropagation();
      block = false;
    }
  };
  const reset = () => {
    block = false;
  };
  const prevent = (e) => {
    if (drag || turn) e.preventDefault();
  };
  const wheel = (e) => {
    if (Math.abs(e.deltaX) < Math.max(6, Math.abs(e.deltaY) * 1.35) || e.target.closest(".multi,.movieFrame")) return;
    if (e.cancelable) e.preventDefault();
    if (e.timeStamp - lastWheel > 185) go(Math.sign(e.deltaX));
    lastWheel = e.timeStamp;
  };
  const cancel = () => {
    drag = null;
    clear();
  };
  const resize = () => {
    if (turn && Math.abs((turn.book || el).getBoundingClientRect().width - turn.w) > 1) cancel();
  };
  const binding = el.parentElement || el;
  const events = [[binding, "pointerdown", reset, true], [binding, "pointerdown", down], [window, "pointermove", move], [window, "pointerup", up], [window, "pointercancel", up], [el, "dragstart", prevent], [el, "click", click, true], [el, "wheel", wheel, { passive: false }], [window, "resize", resize], [window, "blur", cancel], [window, "orientationchange", cancel]];
  for (const [target, ...args] of events) target.addEventListener(...args);
  return { go, dispose() {
    clear();
    for (const [target, ...args] of events) target.removeEventListener(...args);
  } };
}
function Deck({ list, filters, render, exitIssue }) {
  const rail = useRef(null), offsets = useRef(/* @__PURE__ */ new Map());
  const [active, setActive] = state(0);
  const [scrub, setScrub] = state(null);
  const key = filterKey(filters);
  const anchor = useRef(null);
  const kept = anchor.current?.list !== list ? list.findIndex((p) => p.url === anchor.current?.url) : -1;
  const i = kept >= 0 ? kept : Math.min(active, list.length - 1);
  React.useLayoutEffect(() => {
    anchor.current = { list, url: list[i]?.url };
  }, [i, list]);
  const motion = useRef(null);
  function save(index) {
    const page = rail.current?.children[index]?.querySelector("article"), post = list[index];
    if (!page || !post) return;
    offsets.current.set(post.url, page.scrollTop);
    const entry = { ...filters, url: post.url, visited: localDay(), top: 54 - page.scrollTop, atStart: index === 0 && page.scrollTop === 0 };
    try {
      localStorage.setItem(positionKey, JSON.stringify([entry, ...historyEntries().filter((p) => filterKey(p) !== key).slice(0, 23)]));
    } catch {
    }
  }
  React.useLayoutEffect(() => {
    setScrub(null);
    const last = historyEntries().find((p) => filterKey(p) === key);
    const index = kept >= 0 ? kept : Math.max(0, list.findIndex((p) => p.url === last?.url));
    if (last && !offsets.current.has(last.url)) offsets.current.set(last.url, Math.max(0, 54 - last.top));
    setActive(index);
    window.scrollTo(0, 0);
  }, [list]);
  React.useLayoutEffect(() => {
    const el = rail.current;
    if (scrub) {
      motion.current = null;
      const stop = () => setScrub(null);
      if (!scrub.held) el.addEventListener("pointerdown", stop, true);
      return () => el.removeEventListener("pointerdown", stop, true);
    }
    const controller = bindTurn(el, i, setActive, (n) => offsets.current.get(list[n].url) || 0, () => {
      save(i);
      exitIssue();
    }, paperSound.play);
    motion.current = controller;
    return () => controller.dispose();
  }, [i, list, !!scrub, scrub?.held]);
  React.useLayoutEffect(() => {
    const el = rail.current;
    if (!el.children[i]?.querySelector("article")) return;
    const page = el.children[i].querySelector("article");
    page.scrollTop = offsets.current.get(list[i].url) || 0;
    for (const video of el.querySelectorAll(".slide:not([aria-current=true]) video")) video.pause();
    const detachSeam = bindSeam(el, page);
    save(i);
    let frame;
    const store = () => {
      clearTimeout(frame);
      frame = setTimeout(() => save(i), 110);
    };
    page.addEventListener("scroll", store);
    const leave = () => save(i);
    window.addEventListener("pagehide", leave);
    return () => {
      detachSeam();
      clearTimeout(frame);
      if (page.isConnected) offsets.current.set(list[i].url, page.scrollTop);
      page.removeEventListener("scroll", store);
      window.removeEventListener("pagehide", leave);
    };
  }, [i, list]);
  function go(delta) {
    if (scrub) {
      setScrub(null);
      setActive(Math.max(0, Math.min(i + delta, list.length - 1)));
    } else motion.current?.go(delta);
  }
  useEffect(() => {
    const keydown = (e) => {
      if (document.querySelector(".contentsPanel,.scrubbing,.photoView[open]") || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.target.closest("input,select,textarea,video,[contenteditable=true],.menu")) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        const page = rail.current?.children[i]?.querySelector("article");
        if (!page) return;
        e.preventDefault();
        page.scrollBy({ top: (e.key === "ArrowDown" ? 1 : -1) * readingStep(page), behavior: e.repeat || matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
        return;
      }
      if (["ArrowLeft", "ArrowRight", "j", "k"].includes(e.key)) {
        e.preventDefault();
        go(["ArrowRight", "j"].includes(e.key) ? 1 : -1);
      }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [i, list, !!scrub]);
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "binding", style: { "--read": i / Math.max(1, list.length - 1), "--remaining": (list.length - 1 - i) / Math.max(1, list.length - 1) } }, [3, 2, 1].map((level) => /* @__PURE__ */ React.createElement("div", { key: level, className: level === 3 ? "paperLayer base" : "paperLayer", style: { "--level": level }, "aria-hidden": "true" })), /* @__PURE__ */ React.createElement(ScrubFlip, { rail, list, current: i, render, offsets, scrub, finish: setScrub }), /* @__PURE__ */ React.createElement(LinenSeam, null)), /* @__PURE__ */ React.createElement("div", { role: "navigation", className: "steps", "aria-label": "Post navigation" }, /* @__PURE__ */ React.createElement("button", { disabled: !i, "aria-label": "Previous post", onClick: (e) => {
    if (e.detail) e.currentTarget.blur();
    go(-1);
  } }, "\u2190"), /* @__PURE__ */ React.createElement(PageScrubber, { list, current: i, scrub, setScrub, commit: setActive }), /* @__PURE__ */ React.createElement("button", { disabled: i === list.length - 1, "aria-label": "Next post", onClick: (e) => {
    if (e.detail) e.currentTarget.blur();
    go(1);
  } }, "\u2192")));
}
function CoverArt({ variant, serial }) {
  const ink = "#202621", paper = "#f6eacb";
  const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  return /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 200 148", "aria-hidden": "true", className: "print" }, /* @__PURE__ */ React.createElement("g", { transform: Math.floor(serial / 4) % 2 ? "translate(200 0) scale(-1 1)" : void 0 }, /* @__PURE__ */ React.createElement("rect", { width: "200", height: "148", fill: "currentColor" }), variant === 0 ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("circle", { cx: 95 + serial % 40, cy: "65", r: "48", fill: paper }), repeat(13, (i) => /* @__PURE__ */ React.createElement("path", { key: i, d: "M0 " + (74 + i * 5) + " Q45 " + (23 + i * 9) + " 96 " + (83 + i * 4) + " T200 " + (80 + i * 6), fill: "none", stroke: ink, strokeWidth: 3 + i * 0.21 })), /* @__PURE__ */ React.createElement("path", { fill: ink, d: "M0 100L28 68 79 109 154 76 200 98V148H0Z", opacity: ".82" }), repeat(14, (i) => /* @__PURE__ */ React.createElement("path", { key: i, d: "M0 " + (109 + i * 4) + " Q66 " + (84 + i * 5) + " 118 " + (116 + i * 3) + " T200 " + (122 + i * 3), fill: "none", stroke: paper, strokeWidth: ".85" }))) : variant === 1 ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("circle", { cx: "100", cy: "74", r: "52", fill: ink }), repeat(12, (i) => /* @__PURE__ */ React.createElement("ellipse", { key: i, cx: "100", cy: "74", rx: 36 + i * 5, ry: 18 + i * 2, stroke: paper, strokeWidth: "1.4", fill: "none", transform: "rotate(" + (i * 12 - 83) + " 100 74)" })), /* @__PURE__ */ React.createElement("circle", { cx: "100", cy: "74", r: "12", fill: paper }), /* @__PURE__ */ React.createElement("circle", { cx: "31", cy: "24", r: "5", fill: ink }), /* @__PURE__ */ React.createElement("circle", { cx: "170", cy: "122", r: "8", fill: paper })) : variant === 2 ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("circle", { cx: "66", cy: "60", r: "46", fill: paper }), repeat(18, (i) => {
    const h = 24 + (i * 37 + serial) % 89;
    return /* @__PURE__ */ React.createElement("g", { key: i, transform: "translate(" + i * 12 + " " + (148 - h) + ")" }, /* @__PURE__ */ React.createElement("path", { d: "M0 0l9 -6 3 4V" + h + "H0Z", fill: ink }), /* @__PURE__ */ React.createElement("path", { d: "M9 -6v" + (h + 6), stroke: paper, strokeWidth: "1.3" }), repeat(Math.floor(h / 9), (j) => /* @__PURE__ */ React.createElement("rect", { key: j, x: "2", y: j * 9 + 3, width: "4", height: "2", fill: "currentColor" })));
  })) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("circle", { cx: "100", cy: "74", r: "61", fill: ink }), repeat(36, (i) => /* @__PURE__ */ React.createElement("ellipse", { key: i, cx: "100", cy: "74", rx: "92", ry: "28", transform: "rotate(" + i * (serial % 3 + 4) + " 100 74)", fill: "none", stroke: paper, strokeWidth: ".85" })), /* @__PURE__ */ React.createElement("circle", { cx: "100", cy: "74", r: "22", fill: "currentColor" }), /* @__PURE__ */ React.createElement("circle", { cx: "100", cy: "74", r: "13", fill: paper }))));
}
function liftIssue(button) {
  if (!Element.prototype.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  const cover = button.querySelector(".cover"), shelf = button.closest(".shelfOpen");
  if (!cover || !shelf) return null;
  const from = cover.getBoundingClientRect(), style = getComputedStyle(cover);
  const angle = style.transform === "none" ? 0 : Math.atan2(new DOMMatrix(style.transform).b, new DOMMatrix(style.transform).a);
  const pieces = [...cover.children].map((el) => {
    const box = el.getBoundingClientRect();
    const x = box.left + box.width / 2 - from.left - from.width / 2, y = box.top + box.height / 2 - from.top - from.height / 2;
    return {
      x: x * Math.cos(angle) + y * Math.sin(angle),
      y: y * Math.cos(angle) - x * Math.sin(angle),
      width: el.clientWidth,
      height: el.clientHeight
    };
  });
  const scene = document.createElement("div");
  scene.className = "issueOpening";
  scene.setAttribute("aria-hidden", "true");
  const backdrop = shelf.cloneNode(true);
  backdrop.className = "openingShelf";
  backdrop.inert = true;
  backdrop.querySelector(".grain")?.remove();
  backdrop.style.top = shelf.getBoundingClientRect().top + "px";
  const buttons = [...shelf.querySelectorAll(".issue")];
  backdrop.querySelectorAll(".cover")[buttons.indexOf(button)].style.visibility = "hidden";
  const frame = document.createElement("div");
  frame.className = "openingFrame";
  const lid = document.createElement("div");
  lid.className = "openingLid";
  const front = cover.cloneNode(true);
  front.style.setProperty("--ink", style.getPropertyValue("--ink"));
  const back = document.createElement("div");
  back.className = "openingInside";
  const shade = document.createElement("div");
  shade.className = "openingShadow";
  lid.append(front, back);
  frame.append(shade, lid);
  scene.append(backdrop, frame);
  return { scene, frame, lid, front, backdrop, shade, from, angle, pieces, width: cover.offsetWidth, height: cover.offsetHeight };
}
function animateIssue(book, main) {
  const { scene, frame, lid, front, backdrop, shade, from, angle, width, height, pieces } = book;
  const to = main.getBoundingClientRect();
  const animations = [];
  let done = false, timer;
  function finish() {
    if (done) return;
    done = true;
    clearTimeout(timer);
    window.removeEventListener("resize", finish);
    for (const animation of animations) animation.cancel();
    scene.remove();
    main.inert = false;
  }
  function play(node, frames, duration, easing, delay = 0) {
    const animation = node.animate(frames, { duration, easing, delay, fill: "both" });
    animations.push(animation);
    return animation;
  }
  try {
    Object.assign(frame.style, { left: to.x + "px", top: to.y + "px", width: to.width + "px", height: to.height + "px", perspective: Math.max(to.width * 3, 1100) + "px" });
    front.style.setProperty("--measure", Math.min(to.width, to.height * 0.74) + "px");
    document.body.append(scene);
    main.inert = true;
    const dx = from.x + from.width / 2 - to.x - to.width / 2, dy = from.y + from.height / 2 - to.y - to.height / 2;
    const start = "translate3d(" + dx + "px," + dy + "px,0) rotate(" + angle + "rad) scale(" + width / to.width + "," + height / to.height + ")";
    const liftFrom = (el, transform) => play(el, [{ transform }, { transform: "none" }], 420, "cubic-bezier(.24,.72,.23,1)");
    const moves = [...front.children].map((el, i) => {
      const box = el.getBoundingClientRect(), p = pieces[i];
      const x = p.x * to.width / width - (box.x + box.width / 2 - to.x - to.width / 2);
      const y = p.y * to.height / height - (box.y + box.height / 2 - to.y - to.height / 2);
      return "translate(" + x + "px," + y + "px) scale(" + p.width * to.width / (width * box.width) + "," + p.height * to.height / (height * box.height) + ")";
    });
    moves.forEach((move, i) => liftFrom(front.children[i], move));
    const lift = liftFrom(frame, start);
    play(backdrop, [{ opacity: 1 }, { opacity: 0 }], 350, "ease-in-out");
    play(main, [{ opacity: 0 }, { opacity: 1 }], 125, "ease-out", 295);
    window.addEventListener("resize", finish);
    timer = setTimeout(finish, 2200);
    Promise.all([lift.finished, new Promise((resolve) => book.ready = resolve)]).then(() => {
      if (done) return;
      clearTimeout(timer);
      timer = setTimeout(finish, 1e3);
      paperSound.play("turn");
      play(shade, [{ opacity: 0.72, transform: "scaleX(1)" }, { opacity: 0.56, transform: "scaleX(.65)", offset: 0.35 }, { opacity: 0, transform: "scaleX(.05)" }], 455, "ease-out");
      play(frame, [{ opacity: 1, offset: 0 }, { opacity: 1, offset: 0.65 }, { opacity: 0 }], 485, "linear");
      play(lid, [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-164deg)" }], 525, "cubic-bezier(.36,.04,.16,1)").onfinish = finish;
    }).catch(finish);
  } catch {
    finish();
  }
  return finish;
}
const canInstall = !embedded && window.isSecureContext && "serviceWorker" in navigator;
const registration = canInstall ? navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).then(() => navigator.serviceWorker.ready).catch(() => null) : null;
const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
const appWindow = matchMedia("(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)");
const installed = () => appWindow.matches || navigator.standalone === true;
let installPrompt = null, installComplete = false;
const installChanged = () => window.dispatchEvent(new Event("dispatch-install-change"));
function finishInstall() {
  installComplete = true;
  installPrompt = null;
  installChanged();
}
if (canInstall) {
  window.addEventListener("beforeinstallprompt", (event) => {
    if (installed() || installComplete) return;
    event.preventDefault();
    installPrompt = event;
    installChanged();
  });
  window.addEventListener("appinstalled", finishInstall);
}
function InstallGuide({ close }) {
  const dialog = useRef(null);
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  const macSafari = /Macintosh/.test(navigator.userAgent) && /Version\/.*Safari/.test(navigator.userAgent);
  const android = /Android/.test(navigator.userAgent);
  return ReactDOM.createPortal(/* @__PURE__ */ React.createElement(
    "dialog",
    {
      ref: dialog,
      className: "installGuide",
      "aria-label": "Install The Dispatch",
      onClose: close,
      onClick: (e) => {
        if (e.target === e.currentTarget) dialog.current.close();
      }
    },
    /* @__PURE__ */ React.createElement("div", { className: "installPaper" }, /* @__PURE__ */ React.createElement("div", { className: "installHeading" }, /* @__PURE__ */ React.createElement("img", { width: "46", height: "46", src: "/dispatch-192.png", alt: "" }), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("small", null, "Install"), /* @__PURE__ */ React.createElement("strong", null, "The Dispatch")), /* @__PURE__ */ React.createElement("button", { "aria-label": "Close install guide", onClick: () => dialog.current.close() }, "\xD7")), appleMobile ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("ol", null, /* @__PURE__ */ React.createElement("li", null, /* @__PURE__ */ React.createElement("svg", { "aria-hidden": "true", viewBox: "0 0 24 24" }, /* @__PURE__ */ React.createElement("path", { d: "M12 15V2m-4 4 4-4 4 4M7 9H4v13h16V9h-3" })), /* @__PURE__ */ React.createElement("span", null, "In Safari, tap ", /* @__PURE__ */ React.createElement("b", null, "Share"), ". If it\u2019s hidden, open the page menu first.")), /* @__PURE__ */ React.createElement("li", null, /* @__PURE__ */ React.createElement("svg", { "aria-hidden": "true", viewBox: "0 0 24 24" }, /* @__PURE__ */ React.createElement("rect", { x: "3", y: "3", width: "18", height: "18", rx: "4" }), /* @__PURE__ */ React.createElement("path", { d: "M12 7v10M7 12h10" })), /* @__PURE__ */ React.createElement("span", null, "Scroll down and tap ", /* @__PURE__ */ React.createElement("b", null, "Add to Home Screen"), ". If it\u2019s missing, tap ", /* @__PURE__ */ React.createElement("b", null, "Edit Actions"), ".")), /* @__PURE__ */ React.createElement("li", null, /* @__PURE__ */ React.createElement("svg", { "aria-hidden": "true", viewBox: "0 0 24 24" }, /* @__PURE__ */ React.createElement("path", { d: "m4 12 5 5L20 6" })), /* @__PURE__ */ React.createElement("span", null, "Keep ", /* @__PURE__ */ React.createElement("b", null, "Open as Web App"), " on if shown, then tap ", /* @__PURE__ */ React.createElement("b", null, "Add"), "."))), /* @__PURE__ */ React.createElement("p", null, "Open The Dispatch from your Home Screen to turn on alerts.")) : /* @__PURE__ */ React.createElement("p", null, macSafari ? "In Safari, choose File \u2192 Add to Dock, then click Add." : android ? "Open the browser menu and choose Add to Home screen or Install app." : "Look for Install in your browser\u2019s address bar or app menu. If it\u2019s missing, try Chrome or Edge."))
  ), document.body);
}
function InstallButton({ compact = false }) {
  const [guide, showGuide] = state(false), [busy, setBusy] = state(false);
  const [, redraw] = React.useReducer((n) => n + 1, 0);
  useEffect(() => {
    window.addEventListener("dispatch-install-change", redraw);
    appWindow.addEventListener("change", redraw);
    redraw();
    return () => {
      window.removeEventListener("dispatch-install-change", redraw);
      appWindow.removeEventListener("change", redraw);
    };
  }, []);
  const direct = typeof navigator.install === "function";
  const manual = appleMobile || /Android/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && /Version\/.*Safari/.test(navigator.userAgent);
  if (!canInstall || installed() || installComplete || !manual && !direct && !installPrompt && !busy && !guide) return null;
  async function install() {
    const offer = installPrompt;
    if (!offer && !direct) {
      showGuide(true);
      return;
    }
    setBusy(true);
    try {
      if (offer) {
        installPrompt = null;
        const choice = await offer.prompt() || await offer.userChoice;
        if (choice?.outcome === "accepted") finishInstall();
      } else {
        await navigator.install();
        finishInstall();
      }
    } catch (error) {
      if (error.name !== "AbortError") showGuide(true);
    } finally {
      setBusy(false);
      installChanged();
    }
  }
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { type: "button", className: "installButton", "aria-label": "Install The Dispatch", disabled: busy, onClick: install }, /* @__PURE__ */ React.createElement("svg", { width: "17", height: "17", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("path", { d: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5" })), compact ? "Install" : "Install The Dispatch"), guide && /* @__PURE__ */ React.createElement(InstallGuide, { close: () => showGuide(false) }));
}
function Alerts() {
  const [mode, set] = state("off"), [note, message] = state(""), [busy, wait] = state(false);
  const install = appleMobile && !installed();
  const supported = canInstall && "PushManager" in window && "Notification" in window;
  async function sync(sub, remove = false) {
    const res = await fetch("/api/alerts", { method: remove ? "DELETE" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }), redirect: "error", credentials: "omit", signal: AbortSignal.timeout(15e3) });
    if (!res.ok) throw Error("Registration unavailable");
  }
  useEffect(() => {
    if (!supported || install) return;
    let live = true;
    registration.then(async (reg) => {
      const sub = await reg?.pushManager.getSubscription();
      if (sub && live) {
        set("on");
        try {
          await sync(sub);
        } catch {
          if (live) {
            set("retry");
            message("Connection failed. Tap to reconnect.");
          }
        }
      }
    }).catch(() => {
    });
    return () => {
      live = false;
    };
  }, []);
  if (!supported || install) return null;
  async function toggle() {
    wait(true);
    message("");
    try {
      if (mode !== "on" && await Notification.requestPermission() !== "granted") {
        message("Allow notifications in your browser or device settings to receive updates.");
        return;
      }
      const reg = await registration;
      if (!reg) throw Error();
      let sub = await reg.pushManager.getSubscription();
      if (mode === "on") {
        if (sub) {
          await sync(sub, true);
          await sub.unsubscribe();
        }
        set("off");
        message("Alerts turned off.");
      } else {
        if (!sub) {
          const res = await fetch("/api/alerts", { cache: "no-store", redirect: "error" });
          if (!res.ok) throw Error();
          const { key } = await res.json();
          sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(key), (c) => c.charCodeAt(0)) });
        }
        await sync(sub);
        set("on");
        message("You\u2019ll receive one alert per new batch of tech updates.");
      }
    } catch {
      message("Couldn\u2019t update alerts. Check your connection and try again.");
    } finally {
      wait(false);
    }
  }
  return /* @__PURE__ */ React.createElement("div", { className: "alerts" }, /* @__PURE__ */ React.createElement("button", { disabled: busy, "aria-pressed": mode === "on", onClick: toggle }, /* @__PURE__ */ React.createElement("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: mode === "on" ? "currentColor" : "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinejoin: "round", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("path", { d: "M5 10a7 7 0 0 1 14 0c0 5 2 5 2 7H3c0-2 2-2 2-7ZM10 20q2 3 4 0" })), busy ? "Updating\u2026" : mode === "on" ? "Turn off alerts" : mode === "retry" ? "Reconnect alerts" : "Notify me of new tech updates"), note && /* @__PURE__ */ React.createElement("div", { role: "status" }, note));
}
function Stand({ issues, today, open, feed, preview, refresh }) {
  const [busy, setBusy] = state(false);
  async function update() {
    if (busy) return;
    setBusy(true);
    try {
      await refresh();
    } finally {
      setBusy(false);
    }
  }
  const [more, expand] = state(false);
  const all = [...issues.values()].sort((a, b) => b.day.localeCompare(a.day));
  return /* @__PURE__ */ React.createElement("div", { className: "stand" }, !preview && /* @__PURE__ */ React.createElement(Grain, null), /* @__PURE__ */ React.createElement("div", { className: "sign" }, /* @__PURE__ */ React.createElement("span", null, "Newsstand"), !preview && /* @__PURE__ */ React.createElement(PageSounds, { compact: true }), !preview && /* @__PURE__ */ React.createElement("button", { className: "refreshStand", title: "Refresh newsstand", "aria-label": "Refresh newsstand", "aria-busy": busy, disabled: busy, onClick: update }, /* @__PURE__ */ React.createElement("svg", { width: "17", height: "17", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("path", { d: "M20 10a8.3 8.3 0 1 0-.8 6M20 4v6h-6" }))), /* @__PURE__ */ React.createElement("button", { onClick: feed }, "Feed \u2197")), /* @__PURE__ */ React.createElement("h1", null, "The Dispatch"), /* @__PURE__ */ React.createElement("p", { className: "edition" }, "Daily archive"), !preview && /* @__PURE__ */ React.createElement("div", { className: "dispatchTools" }, /* @__PURE__ */ React.createElement(InstallButton, null), /* @__PURE__ */ React.createElement(Alerts, null)), /* @__PURE__ */ React.createElement("div", { className: "shelves" }, all.slice(0, more ? all.length : 8).map(({ day: d, count, tech }) => {
    const date = /* @__PURE__ */ new Date(d + "T12:00:00"), serial = Math.abs(Math.round(Date.parse(d) / 864e5)), v = serial % 4;
    return /* @__PURE__ */ React.createElement("button", { key: d, className: "issue", onClick: (event) => open(d, tech ? "Tech updates" : "All posts", event.currentTarget), style: { "--ink": ["#b65031", "#427c78", "#cb8737", "#57688b", "#967341", "#9a534c", "#476454", "#7c5870", "#29707c", "#af6c37", "#715746"][serial % 11] } }, /* @__PURE__ */ React.createElement("span", { className: "cover" }, /* @__PURE__ */ React.createElement("span", { className: "editionLine" }, d === today ? "Today" : date.toLocaleDateString("en-US", { weekday: "long" }), " \xB7 ", d.slice(0, 4)), /* @__PURE__ */ React.createElement("strong", null, "The Dispatch"), /* @__PURE__ */ React.createElement(CoverArt, { variant: v, serial }), /* @__PURE__ */ React.createElement("b", null, date.toLocaleDateString("en-US", { month: "long", day: "numeric" })), /* @__PURE__ */ React.createElement("span", { className: "countLine" }, tech ? "Tech updates" : "All posts", " \xB7 ", fmt(tech || count))));
  })), all.length > 8 && /* @__PURE__ */ React.createElement("button", { className: "archiveSwitch", onClick: () => expand(!more) }, more ? "Recent issues" : "Browse all " + all.length + " issues"));
}
function App() {
  useEffect(() => {
    window.addEventListener("keydown", spaceVideo, true);
    return () => window.removeEventListener("keydown", spaceVideo, true);
  }, []);
  const [stand, setStand] = state(() => {
    try {
      return localStorage.getItem("issueOpen") !== localDay();
    } catch {
      return true;
    }
  });
  const [contents, setContents] = state(false);
  const drawer = useRef(null);
  function showStand(flag) {
    if (flag) paperSound.mute();
    setStand(flag);
    setContents(false);
    window.scrollTo(0, 0);
    try {
      localStorage.setItem("issueOpen", flag ? "" : localDay());
    } catch {
    }
  }
  const opening = useRef(null);
  function openIssue(d, v, button) {
    opening.current = liftIssue(button);
    setView(v);
    setDay(d);
    setQuery("");
    setType("");
    setTopic("All topics");
    showStand(false);
  }
  useEffect(() => {
    if (!contents) return;
    const close = (e) => {
      if (e.key === "Escape") setContents(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [contents]);
  const [cards, mode] = state(() => {
    try {
      return localStorage.getItem("readingMode") !== "feed";
    } catch {
      return true;
    }
  });
  useEffect(() => {
    if (!cards) return;
    const events = ["pointerdown", "touchend", "keydown", "click"];
    for (const name of events) window.addEventListener(name, paperSound.unlock, true);
    return () => {
      for (const name of events) window.removeEventListener(name, paperSound.unlock, true);
    };
  }, [cards]);
  const switchMode = () => {
    showStand(!cards);
    mode(!cards);
    try {
      localStorage.setItem("readingMode", cards ? "feed" : "cards");
    } catch {
    }
  };
  const [source, setSource] = state(snapshot);
  const today = useToday();
  const issues = React.useMemo(() => source === snapshot ? initialIssues : issueIndex(source), [source]);
  const checking = useRef(false);
  async function refresh(quiet = false) {
    if (location.protocol === "file:") {
      if (!quiet) location.reload();
      return;
    }
    if (checking.current) return;
    checking.current = true;
    try {
      const next = await getSnapshot();
      if (!embedded && JSON.stringify(next) === JSON.stringify(source)) {
        if (!quiet) notify("Up to date");
        return;
      }
      const updated = issueIndex(next);
      const added = (updated.get(today)?.tech || 0) - (issues.get(today)?.tech || 0);
      setSource(next);
      if (added > 0) notify(fmt(added) + (added === 1 ? " new tech update" : " new tech updates"));
      else if (!quiet) notify("Dispatch refreshed");
    } catch {
      if (!quiet) notify("Couldn\u2019t refresh. Try again.");
    } finally {
      checking.current = false;
    }
  }
  const latest = useRef(null);
  latest.current = refresh;
  useEffect(() => {
    if (embedded) return;
    const check = () => {
      if (!document.hidden) latest.current(true);
    };
    const timer2 = setInterval(check, 6e4);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    window.addEventListener("pageshow", check);
    navigator.serviceWorker?.addEventListener("message", check);
    return () => {
      clearInterval(timer2);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
      window.removeEventListener("pageshow", check);
      navigator.serviceWorker?.removeEventListener("message", check);
    };
  }, []);
  const [position] = state(readPosition);
  const [type, setType] = state(position.type || ""), [query, setQuery] = state(position.query || ""), [view, setView] = state(position.view || "Tech updates"), [limit, setLimit] = state(35), [topic, setTopic] = state(position.topic || "All topics"), [day, setDay] = state(position.day || today), [toast, tell] = state(""), [saved, save] = state(() => {
    try {
      return JSON.parse(localStorage.getItem("xfSaved") || "[]");
    } catch {
      return [];
    }
  });
  const bottom = useRef(null), timer = useRef(null);
  const notify = (t) => {
    tell(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => tell(""), 2200);
  };
  const copy = async (u) => {
    try {
      await navigator.clipboard.writeText(u);
      notify("Link copied");
    } catch {
      window.prompt("Copy link", u);
    }
  };
  const bookmark = (u) => {
    const next = saved.includes(u) ? saved.filter((v) => v !== u) : saved.concat(u);
    save(next);
    try {
      localStorage.setItem("xfSaved", JSON.stringify(next));
    } catch {
    }
    notify(next.includes(u) ? "Bookmarked locally" : "Bookmark removed");
  };
  const priorDay = useRef(today);
  const select = (v) => {
    setView(v);
    setType("");
    setTopic("All topics");
    if (!cards) setDay(today);
    reset();
  };
  const clear = () => {
    setQuery("");
    select(view);
  };
  const tech = view === "Tech updates";
  const { data, loading, error, retry } = useIssue(source, issues, day, tech, cards && stand);
  React.useLayoutEffect(() => {
    const book = opening.current;
    if (!book || stand || !cards) return;
    const finish = animateIssue(book, document.querySelector("main.cardMode"));
    return () => {
      finish();
      opening.current = null;
    };
  }, [stand, cards]);
  React.useLayoutEffect(() => {
    if (!loading) opening.current?.ready?.();
  }, [loading, stand]);
  const searchable = React.useMemo(() => searchIndex(data), [data]);
  const postDays = React.useMemo(() => data.map((p) => localDay(new Date(p.utc))), [data]);
  const dates = React.useMemo(() => [today, ...[...issues.keys()].filter((d) => d < today && (!tech || issues.get(d).recent || d === day)).sort().reverse()], [today, issues, tech, day]);
  useEffect(() => {
    if (priorDay.current !== today) {
      priorDay.current = today;
      setDay(today);
      reset();
    }
  }, [today]);
  const base = React.useMemo(() => {
    let q = query.trim().toLowerCase();
    return data.filter((p, i) => (tech ? p.tech && (cards || !p.older) : view === "Bookmarks" ? saved.includes(p.url) : true) && (!type || (type === "papers" ? p.summaries?.some((s) => s.paper) : p.summaries)) && postDays[i] === day && (!q || searchable[i].includes(q)));
  }, [query, view, saved, day, type, data, cards]);
  const list = React.useMemo(() => {
    const filtered = topic === "All topics" ? base : base.filter((p) => p.topics.includes(topic));
    return tech ? [...filtered].sort((a, b) => a.utc.localeCompare(b.utc) || a.url.localeCompare(b.url)) : filtered;
  }, [base, topic, tech]);
  const filters = { type, query, view, topic, day };
  const reset = useReadingPosition(list, filters, limit, setLimit, cards || loading || error);
  const render = (p) => /* @__PURE__ */ React.createElement(Card, { book: cards, key: p.url, p, copy, bookmark, marked: saved.includes(p.url) });
  useEffect(() => {
    if (cards || !bottom.current) return;
    const observer = new IntersectionObserver((es) => {
      if (es[0].isIntersecting && limit < list.length) setLimit((n) => n + 35);
    }, { rootMargin: "1400px" });
    observer.observe(bottom.current);
    return () => observer.disconnect();
  }, [list.length, limit, cards, loading, error]);
  const pick = (t) => {
    setTopic(t);
    reset();
  };
  const searchField = (placeholder) => /* @__PURE__ */ React.createElement("label", null, /* @__PURE__ */ React.createElement(Icon, { i: "search", s: 17 }), /* @__PURE__ */ React.createElement("input", { type: "search", placeholder, "aria-label": "Search posts or people", value: query, onChange: (e) => {
    setQuery(e.target.value);
    reset();
  } }));
  const search = searchField("Search posts or people");
  const chooseDate = /* @__PURE__ */ React.createElement("select", { "aria-label": "Date", value: day, onChange: (e) => {
    setDay(e.target.value);
    reset();
  } }, dates.map((d) => /* @__PURE__ */ React.createElement("option", { value: d, key: d }, d === today ? "Today" : dateName(d))));
  const shelf = React.useMemo(() => cards ? /* @__PURE__ */ React.createElement("div", { className: stand ? "shelfOpen" : "shelfPreview", inert: stand ? void 0 : "", "aria-hidden": !stand }, /* @__PURE__ */ React.createElement(Stand, { key: String(stand), issues, today, open: openIssue, feed: switchMode, refresh, preview: !stand })) : null, [cards, stand, issues, today, day]);
  if (cards && stand) return /* @__PURE__ */ React.createElement(React.Fragment, null, shelf, /* @__PURE__ */ React.createElement("div", { role: "status", className: "standStatus" }, toast));
  return /* @__PURE__ */ React.createElement(React.Fragment, null, shelf, /* @__PURE__ */ React.createElement("div", { className: "shell" }, cards && /* @__PURE__ */ React.createElement(Grain, null), /* @__PURE__ */ React.createElement("main", { className: cards ? "cardMode" : "" }, cards ? /* @__PURE__ */ React.createElement("div", { className: "mast" }, /* @__PURE__ */ React.createElement("button", { onClick: () => showStand(true), "aria-label": "Newsstand", title: "Newsstand" }, /* @__PURE__ */ React.createElement("svg", { width: "21", height: "21", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.6" }, /* @__PURE__ */ React.createElement("path", { d: "M3 4h4v15H3zM10 4h3v15h-3zM15 5l3-1 4 14-3 1zM2 21h21" })), /* @__PURE__ */ React.createElement("span", null, "Newsstand")), /* @__PURE__ */ React.createElement("button", { onClick: () => setContents(!contents), "aria-expanded": contents, "aria-label": "Contents", title: "Contents" }, /* @__PURE__ */ React.createElement("span", null, "Contents"), /* @__PURE__ */ React.createElement("svg", { width: "21", height: "21", viewBox: "0 0 24 24", stroke: "currentColor", strokeWidth: "1.7" }, /* @__PURE__ */ React.createElement("path", { d: "M3 5h18M3 12h18M3 19h18" })))) : /* @__PURE__ */ React.createElement("header", null, ["Tech updates", "All posts", "Bookmarks"].map((t) => /* @__PURE__ */ React.createElement("button", { key: t, "aria-pressed": view === t, className: view === t ? "active" : "", onClick: () => select(t) }, t)), /* @__PURE__ */ React.createElement("button", { className: "mode", onClick: switchMode, title: cards ? "Switch to vertical feed" : "Switch to book view" }, /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: "1.6", "aria-hidden": "true" }, cards ? /* @__PURE__ */ React.createElement("path", { d: "M2 4h16M2 10h16M2 16h16" }) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("rect", { x: "2", y: "3", width: "11", height: "14", rx: "2" }), /* @__PURE__ */ React.createElement("path", { d: "M16 4h2v12h-2" }))), cards ? "Feed" : "Book")), contents && cards && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { className: "veil", "aria-label": "Dismiss contents", onClick: () => setContents(false) }), /* @__PURE__ */ React.createElement("div", { className: "contentsPanel", ref: drawer, role: "dialog", "aria-label": "Contents" }, /* @__PURE__ */ React.createElement("div", { className: "panelTitle" }, /* @__PURE__ */ React.createElement("strong", null, "Contents"), /* @__PURE__ */ React.createElement("button", { "aria-label": "Close contents", onClick: () => setContents(false) }, "\xD7")), /* @__PURE__ */ React.createElement("p", null, dateName(day), " \xB7 ", fmt(list.length), " ", list.length === 1 ? "post" : "posts"), search, /* @__PURE__ */ React.createElement("div", { className: "sections" }, ["Tech updates", "All posts", "Bookmarks"].map((t) => /* @__PURE__ */ React.createElement("button", { key: t, "aria-pressed": view === t, onClick: () => {
    setQuery("");
    select(t);
  } }, t))), /* @__PURE__ */ React.createElement("select", { "aria-label": "Content", value: type, onChange: (e) => {
    setType(e.target.value);
    reset();
  } }, /* @__PURE__ */ React.createElement("option", { value: "" }, "All types"), /* @__PURE__ */ React.createElement("option", { value: "papers" }, "Papers"), /* @__PURE__ */ React.createElement("option", { value: "summaries" }, "Summaries")), tech && /* @__PURE__ */ React.createElement("select", { "aria-label": "Topic", value: topic, onChange: (e) => pick(e.target.value) }, topics.map((t) => /* @__PURE__ */ React.createElement("option", { key: t }, t))), /* @__PURE__ */ React.createElement(PageSounds, null), /* @__PURE__ */ React.createElement("div", { className: "panelEnd" }, /* @__PURE__ */ React.createElement("button", { onClick: switchMode }, "Vertical feed"), /* @__PURE__ */ React.createElement("button", { onClick: () => setContents(false) }, "Read issue \u2192")))), !cards && /* @__PURE__ */ React.createElement(PullRefresh, { onRefresh: refresh }), !cards && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "compact installSearch" }, searchField("Search posts"), /* @__PURE__ */ React.createElement(InstallButton, { compact: true })), /* @__PURE__ */ React.createElement("div", { className: "summary" }, /* @__PURE__ */ React.createElement("span", { "aria-live": "polite" }, fmt(list.length), " ", list.length === 1 ? "post" : "posts"), /* @__PURE__ */ React.createElement("select", { "aria-label": "Content", value: type, onChange: (e) => {
    setType(e.target.value);
    reset();
  } }, /* @__PURE__ */ React.createElement("option", { value: "" }, "All types"), /* @__PURE__ */ React.createElement("option", { value: "papers" }, "Papers"), /* @__PURE__ */ React.createElement("option", { value: "summaries" }, "Summaries")), tech && /* @__PURE__ */ React.createElement("select", { className: "compact", "aria-label": "Topic", value: topic, onChange: (e) => pick(e.target.value) }, topics.map((t) => /* @__PURE__ */ React.createElement("option", { key: t }, t))), chooseDate)), loading || error ? /* @__PURE__ */ React.createElement("div", { className: "end", role: "status" }, error ? /* @__PURE__ */ React.createElement(React.Fragment, null, "Couldn\u2019t load this issue. ", /* @__PURE__ */ React.createElement("button", { className: "blue", onClick: retry }, "Try again")) : "Loading issue\u2026") : cards && list.length > 0 ? /* @__PURE__ */ React.createElement(Deck, { exitIssue: () => showStand(true), key: filterKey(filters), list, filters, render }) : /* @__PURE__ */ React.createElement(React.Fragment, null, list.slice(0, limit).map(render), /* @__PURE__ */ React.createElement("div", { ref: bottom, className: "end" }, !list.length ? view === "Bookmarks" && !saved.length ? "Bookmark a post to save it here." : "No matching posts for this date" : limit >= list.length ? "End of archive" : "Loading\u2026", !list.length && (query || type || !cards && day !== today || topic !== topics[0]) && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("button", { className: "blue", onClick: clear }, "Clear filters"))))), !cards && /* @__PURE__ */ React.createElement("aside", null, search, /* @__PURE__ */ React.createElement("section", { className: "topics" }, /* @__PURE__ */ React.createElement("h2", null, cards && /* @__PURE__ */ React.createElement("span", { className: "ornament" }, "\u2767"), tech ? cards ? "Contents" : "Topics" : "Archive"), tech ? topics.map((t) => /* @__PURE__ */ React.createElement("button", { key: t, "aria-pressed": topic === t, onClick: () => pick(t) }, t, /* @__PURE__ */ React.createElement("span", null, fmt(t === topics[0] ? base.length : base.filter((p) => p.topics.includes(t)).length)))) : /* @__PURE__ */ React.createElement("p", null, view === "Bookmarks" ? "Bookmarks are saved in this browser." : "All " + fmt(data.length) + " archived posts, including " + fmt(data.filter((p) => p.older).length) + " older posts.")), /* @__PURE__ */ React.createElement("div", { className: "dispatchTools" }, /* @__PURE__ */ React.createElement(InstallButton, null), /* @__PURE__ */ React.createElement(Alerts, null)), /* @__PURE__ */ React.createElement("footer", null, "Dates shown in your local time", /* @__PURE__ */ React.createElement("br", null), tech ? "Tech updates focuses on releases, research, events and engineering news. Promotions and testimonials stay in All posts. All posts keeps the original feed." : "Post links open on X.")), toast && /* @__PURE__ */ React.createElement("div", { className: "toast" }, toast)));
}
ReactDOM.createRoot(document.getElementById("root")).render(/* @__PURE__ */ React.createElement(PhotoRoot, null, /* @__PURE__ */ React.createElement(App, null)));
