const { useState: state, useEffect, useRef } = React, data = JSON.parse(document.getElementById("posts").textContent);
const external = { target: "_blank", rel: "noreferrer" };
function Icon({ i, s = 20, fill = false }) {
  return /* @__PURE__ */ React.createElement("svg", { width: s, height: s, stroke: "currentColor", strokeWidth: "1.9", strokeLinecap: "round", strokeLinejoin: "round", fill: fill ? "currentColor" : "none", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("use", { href: "#i-" + i }));
}
function Avatar({ url, name = "", s = 40 }) {
  return /* @__PURE__ */ React.createElement("span", { className: "avatar", style: { width: s, height: s } }, Array.from(name)[0], url && /* @__PURE__ */ React.createElement("img", { loading: "lazy", src: url, alt: "", onError: (e) => e.currentTarget.hidden = true }));
}
function Badge() {
  return /* @__PURE__ */ React.createElement("svg", { width: "18", height: "18", viewBox: "0 0 24 24" }, /* @__PURE__ */ React.createElement("path", { fill: "#1d9bf0", d: "M12 0l3 2 3.6.3 1.5 3.3L23 8l-.5 4L23 16l-3 2.4-1.4 3.2-3.6.4-3 2-3-2-3.6-.4L4 18.4 1 16l.5-4L1 8l3-2.4 1.4-3.3L9 2z" }), /* @__PURE__ */ React.createElement("path", { d: "m7 12 3.3 3.2 6.8-7", fill: "none", stroke: "#000", strokeWidth: "2.4" }));
}
function Byline({ n: [name, user, date, verified, img], quote = false, utc }) {
  return /* @__PURE__ */ React.createElement("div", { className: "byline" }, quote && /* @__PURE__ */ React.createElement(Avatar, { s: 24, url: img, name }), /* @__PURE__ */ React.createElement("b", null, name), verified && /* @__PURE__ */ React.createElement(Badge, null), /* @__PURE__ */ React.createElement("span", null, user), /* @__PURE__ */ React.createElement("span", null, "\xB7"), utc ? /* @__PURE__ */ React.createElement(TimeStamp, { utc }) : /* @__PURE__ */ React.createElement("time", null, date));
}
const inlineToken = /(https?:\/\/[^\s<>"“”…]+|(?<![\w@./-])(?:www\.)?(?:[a-z\d-]+\.)+(?:com|org|ai|io|net|co|dev|app|edu|gov|xyz|tech|me|gg|tools|news|so|sh|ly|page|uk|de|in|us|eu|fr|tv)\b(?:[/?#][^\s<>"“”…]*)?|@[a-z\d_]+|#[\p{L}\d_]+)/giu;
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
function LinkedText({ value }) {
  return value.split(inlineToken).map((part, i) => {
    if (i % 2 === 0) return part;
    const link = inlineURL(part);
    if (!link) return /* @__PURE__ */ React.createElement("span", { className: "blue", key: i }, part);
    return /* @__PURE__ */ React.createElement(React.Fragment, { key: i }, /* @__PURE__ */ React.createElement("a", { className: "blue outbound", href: link.href, ...external }, link.label), part.slice(link.label.length));
  });
}
function Text({ value, lines }) {
  if (!value) return null;
  return /* @__PURE__ */ React.createElement("div", { className: "txt", dir: "auto", style: lines ? { "--lines": Math.ceil(lines / 20) } : void 0 }, /* @__PURE__ */ React.createElement(LinkedText, { value }));
}
function Media({ p, q = false, destination }) {
  const list = p.media.filter((m) => !!m[3] === q && !(m[1] === 62 && p.names.length > 2));
  if (!list.length) return null;
  let [url, width, height] = list[0], video = p.video && p.media[0] === list[0], multi = list.length > 1;
  const linked = destination && p.card && !video && !multi;
  const Tag = linked ? "a" : "div";
  return /* @__PURE__ */ React.createElement(Tag, { ...linked ? { href: destination, ...external } : {}, className: "media" + (!multi && height > width ? " portrait" : "") + (multi ? " multi" : "") + (video ? " video" : "") + (p.source && p.card && !destination && !video ? " unresolved" : ""), style: { "--ratio": (width || 516) / (height || 290), width: multi || width > 490 ? "100%" : width + 2, aspectRatio: multi ? "518 / " + Math.min(520, height || 390) : (width || 516) + 2 + " / " + ((height || 290) + 2) } }, list.map(([src, w, h], i) => /* @__PURE__ */ React.createElement("img", { key: i, loading: "lazy", src, style: multi ? { width: w } : void 0, alt: linked || p.card && p.source && !video ? "" : video ? "Play video on X" : "View image on X", onError: (e) => e.currentTarget.classList.add("failed") })), video && /* @__PURE__ */ React.createElement("span", { className: "play" }, /* @__PURE__ */ React.createElement(Icon, { i: "play", fill: true, s: 25 })), p.card && /* @__PURE__ */ React.createElement("span", { className: "caption" }, p.card));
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
function Card({ p, marked, bookmark, copy, book }) {
  const destination = cardLink(p);
  let thumb = p.media.find((x) => x[3] && x[1] === 99), [open, set] = state(false), [main, quote] = p.names;
  return /* @__PURE__ */ React.createElement("article", { "data-id": p.url.split("/").pop(), style: { "--estimate": (p.height || 350) + "px" } }, book && /* @__PURE__ */ React.createElement("div", { className: "folio" }, /* @__PURE__ */ React.createElement("i", { "aria-hidden": "true" }, "\u2766"), /* @__PURE__ */ React.createElement("button", { title: marked ? "Remove bookmark" : "Bookmark this page", "aria-pressed": marked, className: "ribbon", onClick: () => bookmark(p.url) }, /* @__PURE__ */ React.createElement(Icon, { i: "bookmark", fill: marked, s: 15 }))), p.ctx && /* @__PURE__ */ React.createElement("div", { className: "ctx" }, /* @__PURE__ */ React.createElement(Icon, { i: "repeat-2", s: 16 }), p.ctx), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("a", { href: p.url, ...external }, /* @__PURE__ */ React.createElement(Avatar, { name: main[0], url: main[4] })), /* @__PURE__ */ React.createElement("div", { className: "body" }, /* @__PURE__ */ React.createElement("div", { className: "heading", style: { marginBottom: p.height && [78, 94, 92, 108].includes(p.height - p.lines[0] - (p.more ? 20 : 0) - (p.media[0]?.[2] || 0)) ? 2 : 4 } }, /* @__PURE__ */ React.createElement("a", { href: p.url, ...external, title: p.utc }, /* @__PURE__ */ React.createElement(Byline, { n: main, utc: p.utc })), /* @__PURE__ */ React.createElement("button", { title: "More", onClick: () => set(!open) }, /* @__PURE__ */ React.createElement(Icon, { i: "ellipsis", s: 18 })), open && /* @__PURE__ */ React.createElement("div", { className: "menu", onClick: () => set(false) }, /* @__PURE__ */ React.createElement("a", { href: p.url, ...external }, "Open on X"), /* @__PURE__ */ React.createElement("button", { onClick: () => copy(p.url) }, "Copy link"), /* @__PURE__ */ React.createElement("button", { onClick: () => bookmark(p.url) }, marked ? "Remove bookmark" : "Bookmark locally"))), /* @__PURE__ */ React.createElement("div", { className: "content", onClick: (e) => {
    if (e.defaultPrevented || e.target.closest("a,button,.unresolved") || window.getSelection()?.toString()) return;
    window.open(p.url, "_blank", "noopener,noreferrer");
  } }, p.tags.map((t) => /* @__PURE__ */ React.createElement("div", { className: "tag", key: t }, t)), p.reply && /* @__PURE__ */ React.createElement("div", { className: "muted" }, p.reply), /* @__PURE__ */ React.createElement(Text, { value: p.texts[0], lines: p.lines[0] }), p.grok && /* @__PURE__ */ React.createElement("div", { className: "grokcard" }, /* @__PURE__ */ React.createElement("div", null, p.grok)), p.more && !p.grok && /* @__PURE__ */ React.createElement("div", { className: "blue" }, "Read full post on X"), /* @__PURE__ */ React.createElement(Media, { p, destination }), p.article && !quote && /* @__PURE__ */ React.createElement(ArticlePreview, { value: p.article }), p.card && !p.media.length && (destination ? /* @__PURE__ */ React.createElement("a", { className: "cardTarget", href: destination, ...external }, /* @__PURE__ */ React.createElement(Preview, { value: p.card })) : /* @__PURE__ */ React.createElement(Preview, { value: p.card, unresolved: !!p.source })), quote && /* @__PURE__ */ React.createElement("div", { className: "quote" + (thumb ? " thumb" : "") }, thumb && /* @__PURE__ */ React.createElement("img", { src: thumb[0], loading: "lazy", alt: "" }), /* @__PURE__ */ React.createElement(Byline, { n: quote, quote: true }), /* @__PURE__ */ React.createElement(Text, { value: p.texts[1], lines: p.lines[1] }), !thumb && /* @__PURE__ */ React.createElement(Media, { p, q: true, destination }), p.article && /* @__PURE__ */ React.createElement(ArticlePreview, { value: p.article }), p.names.slice(2).map((n, j) => /* @__PURE__ */ React.createElement("div", { key: j, className: "quote nested" }, p.media.find((m) => m[1] === 62) && /* @__PURE__ */ React.createElement("img", { loading: "lazy", src: p.media.find((m) => m[1] === 62)[0], alt: "" }), /* @__PURE__ */ React.createElement(Byline, { n, quote: true }), /* @__PURE__ */ React.createElement(Text, { value: p.texts[j + 2], lines: p.lines[j + 2] })))), p.note && /* @__PURE__ */ React.createElement("div", { className: "note" }, /* @__PURE__ */ React.createElement("b", null, "Readers added context"), /* @__PURE__ */ React.createElement(Text, { value: p.note })), p.source && !p.article && /* @__PURE__ */ React.createElement("div", { className: "muted" }, destination ? /* @__PURE__ */ React.createElement("a", { className: "outbound", href: destination, ...external }, "From ", p.source, " \u2197") : /* @__PURE__ */ React.createElement(React.Fragment, null, "From ", p.source, " \xB7 ", /* @__PURE__ */ React.createElement("a", { className: "outbound", href: p.url, ...external }, "View post on X"))), !quote && !p.article && !p.media.length && !p.texts[0] && /* @__PURE__ */ React.createElement("span", { className: "blue" }, "Open post on X")), /* @__PURE__ */ React.createElement(Sources, { p }), /* @__PURE__ */ React.createElement("div", { className: "actions" }, ["message-circle", "repeat-2", "heart"].map((i, k) => /* @__PURE__ */ React.createElement("span", { key: i, title: ["Replies", "Reposts", "Likes"][k] }, /* @__PURE__ */ React.createElement(Icon, { i, s: 17 }), p.counts[k] || "0")), /* @__PURE__ */ React.createElement("button", { className: marked ? "blue" : "", title: "Bookmark locally", "aria-pressed": marked, onClick: () => bookmark(p.url) }, /* @__PURE__ */ React.createElement(Icon, { i: "bookmark", fill: marked, s: 18 })), /* @__PURE__ */ React.createElement("button", { "aria-label": "Copy link", title: "Copy link", onClick: () => copy(p.url) }, /* @__PURE__ */ React.createElement(Icon, { i: "upload", s: 17 }))))));
}
const topics = ["All topics", "AI & ML", "Development", "Hardware", "Robotics & space", "Security & cloud", "Apps & products"];
const fmt = (n) => n.toLocaleString("en-US");
const searchIndex = (data2) => data2.map((p) => [p.url, p.ctx, ...p.texts, ...p.names.flatMap((n) => n.slice(0, 2)), p.card, p.article, p.grok, p.utc, ...(p.summaries || []).flatMap((s) => [s.title, s.text, s.url])].join(" ").toLowerCase());
function localDay(d = /* @__PURE__ */ new Date()) {
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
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
const positionKey = "publicTechSaved:reading-v2";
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
  if (p.day !== localDay() && !data.some((r) => localDay(new Date(r.utc)) === p.day)) return {};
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
    if (e.target.closest("article")?.scrollTop > 0 || window.scrollY > 0 || e.touches.length !== 1 || e.target.closest("input,select,button,summary,video,textarea,.scrub") || window.getSelection()?.toString()) return;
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
const initialData = data;
function paperSamples(kind) {
  const rate = 24e3;
  const data2 = new Float32Array(Math.ceil(rate * { turn: 0.32, flutter: 0.115, land: 0.145, cover: 0.26 }[kind]));
  function layer(start, duration, low, high, gain, attack) {
    const a = 1 - Math.exp(-2 * Math.PI * low / rate), b = 1 - Math.exp(-2 * Math.PI * high / rate);
    let bass = 0, air = 0;
    const first = Math.floor(start * rate), size = Math.floor(duration * rate);
    for (let j = 0; j < size && first + j < data2.length; j++) {
      const x = Math.random() * 2 - 1;
      bass += a * (x - bass);
      air += b * (x - air);
      const p = j / size;
      const env = p < attack ? Math.sin(1.57 * p / attack) : ((1 - p) / (1 - attack)) ** 2;
      data2[first + j] += (air - bass) * env * gain;
    }
  }
  if (kind === "turn" || kind === "flutter") {
    const t = kind === "turn" ? 1 : 0.35;
    layer(0, 0.31 * t, 300, 1800, 0.42, 0.32);
    layer(0.055 * t, 0.19 * t, 950, 5200, 0.16, 0.45);
    layer(0.125 * t, 0.15 * t, 180, 870, 0.65, 0.12);
    for (let n = 0; n < 19; n++) layer((0.012 + Math.random() * 0.19) * t, (9e-3 + Math.random() * 0.026) * t, 650, 6200, 0.05 + Math.random() * 0.13, 0.16);
  } else {
    const heavy = kind === "cover";
    layer(0, heavy ? 0.245 : 0.135, 45, heavy ? 320 : 610, 1.25, 0.07);
    layer(8e-3, 0.087, 320, 2150, 0.23, 0.09);
    layer(0.02, 0.062, 1300, 4600, 0.08, 0.23);
  }
  return data2;
}
const paperSound = (() => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  let enabled = !!Audio, ctx, master;
  const buffers = /* @__PURE__ */ new Map();
  try {
    enabled = enabled && localStorage.getItem("issueSounds") !== "off";
  } catch {
  }
  function unlock() {
    if (!enabled || document.hidden) return;
    try {
      if (!ctx) {
        ctx = new Audio({ latencyHint: "interactive" });
        master = ctx.createGain();
        master.connect(ctx.destination);
      }
      if (ctx.state === "suspended" || ctx.state === "interrupted") ctx.resume().catch(() => {
      });
    } catch {
      enabled = false;
    }
  }
  function play(kind, level = 1) {
    if (!enabled || !master || document.hidden || ctx.state !== "running") return;
    try {
      const key = kind + Math.floor(Math.random() * 4);
      if (!buffers.has(key)) {
        const samples = paperSamples(kind);
        const buffer = ctx.createBuffer(1, samples.length, 24e3);
        buffer.getChannelData(0).set(samples);
        buffers.set(key, buffer);
      }
      const source = ctx.createBufferSource(), volume = ctx.createGain();
      source.buffer = buffers.get(key);
      source.playbackRate.value = 0.93 + Math.random() * 0.15;
      volume.gain.value = level * { turn: 0.44, flutter: 0.22, land: 0.27, cover: 0.42 }[kind] * (0.9 + Math.random() * 0.16);
      source.connect(volume);
      volume.connect(master);
      source.onended = () => {
        source.disconnect();
        volume.disconnect();
      };
      source.start();
    } catch {
    }
  }
  function toggle() {
    enabled = !enabled;
    if (enabled) unlock();
    if (master) master.gain.setTargetAtTime(enabled ? 1 : 0, ctx.currentTime, 9e-3);
    try {
      localStorage.setItem("issueSounds", enabled ? "on" : "off");
    } catch {
    }
    if (enabled) play("flutter");
    return enabled;
  }
  return { unlock, play, toggle, get enabled() {
    return enabled;
  }, available: !!Audio };
})();
function PageSounds() {
  const [on, setOn] = state(paperSound.enabled);
  return paperSound.available ? /* @__PURE__ */ React.createElement("button", { className: "soundSwitch", role: "switch", "aria-label": "Page sounds", "aria-checked": on, onClick: () => setOn(paperSound.toggle()) }, "Page sounds", /* @__PURE__ */ React.createElement("span", null, on ? "On" : "Off")) : null;
}
const LinenSeam = React.memo(function LinenSeam2() {
  return /* @__PURE__ */ React.createElement("div", { className: "seam", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("svg", { className: "hinge", width: "100%", height: "100%", viewBox: "0 0 28 720", preserveAspectRatio: "none" }, /* @__PURE__ */ React.createElement("defs", null, /* @__PURE__ */ React.createElement("linearGradient", { id: "foldShade" }, /* @__PURE__ */ React.createElement("stop", { stopColor: "#78502e", stopOpacity: ".23" }), /* @__PURE__ */ React.createElement("stop", { offset: ".23", stopColor: "#fff6d9", stopOpacity: ".25" }), /* @__PURE__ */ React.createElement("stop", { offset: ".43", stopColor: "#fffdf0", stopOpacity: ".42" }), /* @__PURE__ */ React.createElement("stop", { offset: ".54", stopColor: "#ac8759", stopOpacity: ".14" }), /* @__PURE__ */ React.createElement("stop", { offset: "1", stopColor: "#ab834e", stopOpacity: "0" })), /* @__PURE__ */ React.createElement("filter", { id: "foldFiber" }, /* @__PURE__ */ React.createElement("feTurbulence", { type: "fractalNoise", baseFrequency: ".7 .48", numOctaves: "3", seed: "7" }), /* @__PURE__ */ React.createElement("feColorMatrix", { type: "saturate", values: "0" })), /* @__PURE__ */ React.createElement("radialGradient", { id: "needle" }, /* @__PURE__ */ React.createElement("stop", { stopColor: "#432814" }), /* @__PURE__ */ React.createElement("stop", { offset: ".29", stopColor: "#72451e" }), /* @__PURE__ */ React.createElement("stop", { offset: ".52", stopColor: "#b79565", stopOpacity: ".8" }), /* @__PURE__ */ React.createElement("stop", { offset: "1", stopColor: "#d6be94", stopOpacity: "0" })), /* @__PURE__ */ React.createElement("linearGradient", { id: "flax", gradientUnits: "userSpaceOnUse", x1: "12.65", x2: "15.35", y1: "0", y2: "0" }, /* @__PURE__ */ React.createElement("stop", { stopColor: "#b08d61" }), /* @__PURE__ */ React.createElement("stop", { offset: ".27", stopColor: "#f2deaf" }), /* @__PURE__ */ React.createElement("stop", { offset: ".57", stopColor: "#fffef3" }), /* @__PURE__ */ React.createElement("stop", { offset: ".81", stopColor: "#f6e6c1" }), /* @__PURE__ */ React.createElement("stop", { offset: "1", stopColor: "#c4a377" })), /* @__PURE__ */ React.createElement("pattern", { id: "twist", patternUnits: "userSpaceOnUse", width: "5", height: "3.6" }, /* @__PURE__ */ React.createElement("path", { d: "M0 -2l5 4M0 1.6l5 4M0 5.2l5 4", stroke: "#966c3e", opacity: ".42", strokeWidth: ".65" }), /* @__PURE__ */ React.createElement("path", { d: "M0 -1l5 4M0 2.6l5 4", stroke: "#fffdf3", opacity: ".72", strokeWidth: ".65" })), /* @__PURE__ */ React.createElement("g", { id: "eye" }, /* @__PURE__ */ React.createElement("ellipse", { rx: "3.45", ry: "4.4", fill: "url(#needle)" }), /* @__PURE__ */ React.createElement("path", { d: "M-1.8 .65Q-1.6 -2.45 .3 -2.2T1.7 -.5", fill: "none", stroke: "#fffbed", strokeWidth: ".72", opacity: ".75" }), /* @__PURE__ */ React.createElement("path", { d: "M-1.4 .8Q-.3 -2.6 1.45 -.1", stroke: "#573722", opacity: ".82", strokeWidth: ".72", fill: "none" }))), /* @__PURE__ */ React.createElement("rect", { width: "28", height: "720", fill: "url(#foldShade)" }), /* @__PURE__ */ React.createElement("path", { d: "M14.3 0Q13.6 78 14.5 130T14 273T14.3 420T14 578T14.4 720", stroke: "#785537", strokeOpacity: ".14", strokeWidth: ".65", fill: "none" }), /* @__PURE__ */ React.createElement("rect", { width: "26", height: "720", filter: "url(#foldFiber)", opacity: ".14" })), /* @__PURE__ */ React.createElement("div", { className: "stitches" }, [0.28, -0.22, 0.13, -0.32, 0.18, -0.1, 0.24, -0.2, 0.1].map((bow, n) => {
    const d = "M14 20 C" + (13.4 + bow) + " 23 " + (14 + bow * 3) + " 54 14 80";
    return /* @__PURE__ */ React.createElement("svg", { key: n, viewBox: "0 0 28 100", preserveAspectRatio: "none" }, /* @__PURE__ */ React.createElement("use", { href: "#eye", x: "14", y: "20" }), /* @__PURE__ */ React.createElement("use", { href: "#eye", transform: "translate(14 80) scale(1 -1)" }), /* @__PURE__ */ React.createElement("g", { fill: "none", strokeLinecap: "round" }, /* @__PURE__ */ React.createElement("path", { d, stroke: "#784b21", strokeOpacity: ".12", strokeWidth: "4.5", transform: "translate(-.65 .55)" }), /* @__PURE__ */ React.createElement("path", { d, stroke: "#603811", strokeOpacity: ".32", strokeWidth: "3", transform: "translate(-.44 .35)" }), /* @__PURE__ */ React.createElement("path", { d, stroke: "url(#flax)", strokeWidth: "2.3" }), /* @__PURE__ */ React.createElement("path", { d, stroke: "url(#twist)", strokeWidth: "2" })));
  })));
});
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
function PageScrubber({ list, current, rail, render, commit, offsets }) {
  const node = useRef(null);
  const [preview, setPreview] = state(null);
  const n = preview ?? current, active = preview !== null;
  const [flip, setFlip] = state(null);
  React.useLayoutEffect(() => {
    if (!flip || active) return;
    const dismiss = () => setFlip(null);
    const el = rail.current;
    el.addEventListener("pointerdown", dismiss, true);
    return () => el.removeEventListener("pointerdown", dismiss, true);
  }, [flip, active]);
  const desired = useRef(current);
  function show(index, landing) {
    const from = desired.current ?? current;
    setPreview(index);
    const target = index ?? landing;
    desired.current = target;
    if (target == null || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (landing != null && landing !== current) paperSound.play("turn");
      setFlip(null);
      return;
    }
    setFlip((old) => old || (target !== from ? { from } : null));
  }
  const finish = React.useCallback((page) => {
    const to = desired.current;
    setFlip(to == null || page === to ? null : { from: page });
  }, []);
  React.useLayoutEffect(() => {
    if (current !== desired.current) setFlip(null);
    desired.current = current;
    return bindScrub(node.current, list.length, current, show, commit);
  }, [list, current, commit]);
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
    /* @__PURE__ */ React.createElement("div", { className: "meter" }, /* @__PURE__ */ React.createElement("div", { style: { width: percent * 100 + "%" } })),
    rail.current && ReactDOM.createPortal(
      flip && flip.from < list.length && (active || desired.current === current) ? /* @__PURE__ */ React.createElement(MemoScrubFlip, { key: flip.from, from: flip.from, desired, list, render, offsets, finish }) : active && n !== current ? /* @__PURE__ */ React.createElement("div", { className: "pageSample", inert: "", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("div", { className: "leaf" }, render(list[n]))) : null,
      rail.current.parentElement
    )
  );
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
function ScrubFlip({ from, desired, render, list, offsets, finish }) {
  const root = useRef(null), stack = useRef({ pages: [{ n: from, p: 0 }], elapsed: 100 });
  const [visible, setVisible] = state([from]);
  const sheets = useRef(/* @__PURE__ */ new Map());
  function paint() {
    const fold = stack.current.fold ?? 1;
    for (const { n, p } of stack.current.pages) {
      const sheet = sheets.current.get(n);
      if (sheet) bendSheet(sheet, p * p * (3 - 2 * p), fold);
    }
  }
  React.useLayoutEffect(() => {
    const el = root.current;
    const { width: w, height: h } = el.getBoundingClientRect();
    const next = /* @__PURE__ */ new Map();
    visible.forEach((n, i) => {
      const mask = el.children[i];
      let sheet = sheets.current.get(n);
      if (!sheet) {
        sheet = { w, h, grip: 0.86 + 0.04 * (n % 3), mask, face: mask.children[0], flap: mask.children[1], ridge: mask.children[2] };
        mask.querySelector("article").scrollTop = offsets.current.get(list[n].url) || 0;
      }
      next.set(n, sheet);
    });
    sheets.current = next;
    paint();
  }, [visible]);
  React.useLayoutEffect(() => {
    let last = performance.now(), frame;
    function tick(now) {
      const target = desired.current;
      if (target == null) return;
      const s = stack.current;
      const ms = Math.max(0, Math.min(50, now - last));
      const changed = advanceStack(s, target, ms, paperSound.play);
      const depth = s.pages.length - 1;
      const fold = depth >= 4 ? 0.23 : depth === 3 ? 0.31 : depth === 2 ? 0.5 : 1;
      s.fold = (s.fold ?? 1) + (fold - (s.fold ?? 1)) * (1 - Math.exp(-ms / 56));
      last = now;
      if (s.pages.length === 1 && s.pages[0].n === target) {
        paperSound.play("land");
        finish(target);
        return;
      }
      if (changed) setVisible(s.pages.map((page) => page.n));
      paint();
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  return /* @__PURE__ */ React.createElement("div", { ref: root, className: "pageSample turning", inert: "", "aria-hidden": "true" }, visible.map((n) => /* @__PURE__ */ React.createElement("div", { key: n, className: "mask", style: { zIndex: list.length - n } }, /* @__PURE__ */ React.createElement("div", { className: "leaf" }, render(list[n])), /* @__PURE__ */ React.createElement("div", { className: "reverse" }), /* @__PURE__ */ React.createElement("div", { className: "ridge" }))));
}
const MemoScrubFlip = React.memo(ScrubFlip);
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
      if (complete && !turn.book && !reduce.matches) sound?.("land");
      if (complete) ReactDOM.flushSync(() => turn.book ? exitIssue() : commit(dest));
      else clear();
    };
    frame = requestAnimationFrame(tick);
  }
  function go(dir) {
    if (!turn && !drag && begin(dir, 0.86)) release(true);
  }
  function down(e) {
    if (!e.isPrimary || e.button !== 0 || turn || e.target.closest("button,summary,input,select,.menu,.media.multi")) return;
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
    if (Math.abs(e.deltaX) < Math.max(6, Math.abs(e.deltaY) * 1.35) || e.target.closest(".multi")) return;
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
  const key = filterKey(filters);
  const i = Math.min(active, list.length - 1);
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
    const last = historyEntries().find((p) => filterKey(p) === key);
    const index = Math.max(0, list.findIndex((p) => p.url === last?.url));
    if (last) offsets.current.set(last.url, Math.max(0, 54 - last.top));
    setActive(index);
    window.scrollTo(0, 0);
  }, [list]);
  React.useLayoutEffect(() => {
    const el = rail.current;
    const controller = bindTurn(el, i, setActive, (n) => offsets.current.get(list[n].url) || 0, () => {
      save(i);
      exitIssue();
    }, paperSound.play);
    motion.current = controller;
    return () => controller.dispose();
  }, [i, list]);
  React.useLayoutEffect(() => {
    const el = rail.current;
    if (!el.children[i]?.querySelector("article")) return;
    const page = el.children[i].querySelector("article");
    page.scrollTop = offsets.current.get(list[i].url) || 0;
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
      clearTimeout(frame);
      if (page.isConnected) offsets.current.set(list[i].url, page.scrollTop);
      page.removeEventListener("scroll", store);
      window.removeEventListener("pagehide", leave);
    };
  }, [i, list]);
  function go(delta) {
    motion.current?.go(delta);
  }
  useEffect(() => {
    const keydown = (e) => {
      if (document.querySelector(".contentsPanel,.scrubbing") || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.target.closest("input,select,textarea,[contenteditable=true],.menu")) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        const page = rail.current?.children[i]?.querySelector("article");
        if (!page) return;
        e.preventDefault();
        page.scrollBy({ top: e.key === "ArrowDown" ? 64 : -64, behavior: e.repeat || matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
        return;
      }
      if (["ArrowLeft", "ArrowRight", "j", "k"].includes(e.key)) {
        e.preventDefault();
        go(["ArrowRight", "j"].includes(e.key) ? 1 : -1);
      }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [i, list]);
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "binding", style: { "--read": i / Math.max(1, list.length - 1), "--remaining": (list.length - 1 - i) / Math.max(1, list.length - 1) } }, [3, 2, 1].map((level) => /* @__PURE__ */ React.createElement("div", { key: level, className: level === 3 ? "paperLayer base" : "paperLayer", style: { "--level": level }, "aria-hidden": "true" })), /* @__PURE__ */ React.createElement("div", { className: "deck", ref: rail, "aria-label": "Book pages" }, list.map((p, n) => /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "slide",
      key: p.url,
      "aria-current": i === n ? "true" : void 0,
      tabIndex: i === n ? 0 : -1,
      inert: n !== i ? "" : void 0
    },
    Math.abs(n - i) <= 2 && /* @__PURE__ */ React.createElement("div", { className: "mask" }, /* @__PURE__ */ React.createElement("div", { className: "leaf" }, render(p)), /* @__PURE__ */ React.createElement("div", { className: "reverse" }), /* @__PURE__ */ React.createElement("div", { className: "ridge" }))
  ))), /* @__PURE__ */ React.createElement(LinenSeam, null)), /* @__PURE__ */ React.createElement("div", { role: "navigation", className: "steps", "aria-label": "Post navigation" }, /* @__PURE__ */ React.createElement("button", { disabled: !i, "aria-label": "Previous post", onClick: () => go(-1) }, "\u2190"), /* @__PURE__ */ React.createElement(PageScrubber, { list, current: i, rail, offsets, render, commit: setActive }), /* @__PURE__ */ React.createElement("button", { disabled: i === list.length - 1, "aria-label": "Next post", onClick: () => go(1) }, "\u2192")));
}
function CoverArt({ variant, serial }) {
  const ink = "#202621", paper = "#f6eacb";
  const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  return /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 200 148", "aria-hidden": "true", className: "print" }, /* @__PURE__ */ React.createElement("g", { transform: Math.floor(serial / 4) % 2 ? "translate(200 0) scale(-1 1)" : void 0 }, /* @__PURE__ */ React.createElement("rect", { width: "200", height: "148", fill: "currentColor" }), variant === 0 ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("circle", { cx: 95 + serial % 40, cy: "65", r: "48", fill: paper }), repeat(13, (i) => /* @__PURE__ */ React.createElement("path", { key: i, d: "M0 " + (74 + i * 5) + " Q45 " + (23 + i * 9) + " 96 " + (83 + i * 4) + " T200 " + (80 + i * 6), fill: "none", stroke: ink, strokeWidth: 3 + i * 0.21 })), /* @__PURE__ */ React.createElement("path", { fill: ink, d: "M0 100L28 68 79 109 154 76 200 98V148H0Z", opacity: ".82" }), repeat(14, (i) => /* @__PURE__ */ React.createElement("path", { key: i, d: "M0 " + (109 + i * 4) + " Q66 " + (84 + i * 5) + " 118 " + (116 + i * 3) + " T200 " + (122 + i * 3), fill: "none", stroke: paper, strokeWidth: ".85" }))) : variant === 1 ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("circle", { cx: "100", cy: "74", r: "52", fill: ink }), repeat(12, (i) => /* @__PURE__ */ React.createElement("ellipse", { key: i, cx: "100", cy: "74", rx: 36 + i * 5, ry: 18 + i * 2, stroke: paper, strokeWidth: "1.4", fill: "none", transform: "rotate(" + (i * 12 - 83) + " 100 74)" })), /* @__PURE__ */ React.createElement("circle", { cx: "100", cy: "74", r: "12", fill: paper }), /* @__PURE__ */ React.createElement("circle", { cx: "31", cy: "24", r: "5", fill: ink }), /* @__PURE__ */ React.createElement("circle", { cx: "170", cy: "122", r: "8", fill: paper })) : variant === 2 ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("circle", { cx: "66", cy: "60", r: "46", fill: paper }), repeat(18, (i) => {
    const h = 24 + (i * 37 + serial) % 89;
    return /* @__PURE__ */ React.createElement("g", { key: i, transform: "translate(" + i * 12 + " " + (148 - h) + ")" }, /* @__PURE__ */ React.createElement("path", { d: "M0 0l9 -6 3 4V" + h + "H0Z", fill: ink }), /* @__PURE__ */ React.createElement("path", { d: "M9 -6v" + (h + 6), stroke: paper, strokeWidth: "1.3" }), repeat(Math.floor(h / 9), (j) => /* @__PURE__ */ React.createElement("rect", { key: j, x: "2", y: j * 9 + 3, width: "4", height: "2", fill: "currentColor" })));
  })) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("circle", { cx: "100", cy: "74", r: "61", fill: ink }), repeat(36, (i) => /* @__PURE__ */ React.createElement("ellipse", { key: i, cx: "100", cy: "74", rx: "92", ry: "28", transform: "rotate(" + i * (serial % 3 + 4) + " 100 74)", fill: "none", stroke: paper, strokeWidth: ".85" })), /* @__PURE__ */ React.createElement("circle", { cx: "100", cy: "74", r: "22", fill: "currentColor" }), /* @__PURE__ */ React.createElement("circle", { cx: "100", cy: "74", r: "13", fill: paper }))));
}
function Stand({ data: data2, postDays, today, open, feed, preview }) {
  const [more, expand] = state(false);
  const issues = /* @__PURE__ */ new Map();
  data2.forEach((p, i) => {
    const d = postDays[i];
    if (!issues.has(d)) issues.set(d, { day: d, count: 0, tech: 0 });
    const entry = issues.get(d);
    entry.count++;
    if (p.tech) entry.tech++;
  });
  const all = [...issues.values()].sort((a, b) => b.day.localeCompare(a.day));
  return /* @__PURE__ */ React.createElement("div", { className: "stand" }, !preview && /* @__PURE__ */ React.createElement(Grain, null), /* @__PURE__ */ React.createElement("div", { className: "sign" }, /* @__PURE__ */ React.createElement("span", null, "Newsstand"), /* @__PURE__ */ React.createElement("button", { onClick: feed }, "Feed \u2197")), /* @__PURE__ */ React.createElement("h1", null, "The Dispatch"), /* @__PURE__ */ React.createElement("p", { className: "edition" }, "Daily archive"), /* @__PURE__ */ React.createElement("div", { className: "shelves" }, all.slice(0, more ? all.length : 8).map(({ day: d, count, tech }) => {
    const date = /* @__PURE__ */ new Date(d + "T12:00:00"), serial = Math.abs(Math.round(Date.parse(d) / 864e5)), v = serial % 4;
    return /* @__PURE__ */ React.createElement("button", { key: d, className: "issue", onClick: () => open(d, tech ? "Tech updates" : "All posts"), style: { "--ink": ["#b65031", "#427c78", "#cb8737", "#57688b", "#967341", "#9a534c", "#476454", "#7c5870", "#29707c", "#af6c37", "#715746"][serial % 11] } }, /* @__PURE__ */ React.createElement("span", { className: "cover" }, /* @__PURE__ */ React.createElement("span", { className: "editionLine" }, d === today ? "Today" : date.toLocaleDateString("en-US", { weekday: "long" }), " \xB7 ", d.slice(0, 4)), /* @__PURE__ */ React.createElement("strong", null, "The Dispatch"), /* @__PURE__ */ React.createElement(CoverArt, { variant: v, serial }), /* @__PURE__ */ React.createElement("b", null, date.toLocaleDateString("en-US", { month: "long", day: "numeric" })), /* @__PURE__ */ React.createElement("span", { className: "countLine" }, tech ? "Tech updates" : "All posts", " \xB7 ", fmt(tech || count))));
  })), all.length > 8 && /* @__PURE__ */ React.createElement("button", { className: "archiveSwitch", onClick: () => expand(!more) }, more ? "Recent issues" : "Browse all " + all.length + " issues"));
}
function App() {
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
    if (cards && stand !== flag) paperSound.play("cover");
    setStand(flag);
    setContents(false);
    window.scrollTo(0, 0);
    try {
      localStorage.setItem("issueOpen", flag ? "" : localDay());
    } catch {
    }
  }
  function openIssue(d, v) {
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
  const [data2, setData] = state(initialData);
  const searchable = React.useMemo(() => searchIndex(data2), [data2]);
  const today = useToday();
  const postDays = React.useMemo(() => data2.map((p) => localDay(new Date(p.utc))), [data2]);
  async function refresh() {
    if (location.protocol === "file:") {
      location.reload();
      return;
    }
    try {
      const next = await getSnapshot();
      const known = new Set(data2.map((p) => p.url));
      const added = next.filter((p) => !known.has(p.url)).length;
      setData(next);
      if (!next.some((p) => localDay(new Date(p.utc)) === day)) setDay(today);
      notify(added ? fmt(added) + (added === 1 ? " new post in archive" : " new posts in archive") : "No new posts");
    } catch {
      notify("Couldn\u2019t refresh. Pull down to retry.");
    }
  }
  const [position] = state(readPosition);
  const [type, setType] = state(position.type || ""), [query, setQuery] = state(position.query || ""), [view, setView] = state(position.view || "Tech updates"), [limit, setLimit] = state(35), [topic, setTopic] = state(position.topic || "All topics"), [day, setDay] = state(position.day || today), [toast, tell] = state(""), [saved, save] = state(() => {
    try {
      return JSON.parse(localStorage.getItem("publicTechSaved") || "[]");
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
      localStorage.setItem("publicTechSaved", JSON.stringify(next));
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
  const dates = React.useMemo(() => [today, ...[...new Set(postDays.filter((d, i) => d < today && (!tech || !data2[i].older || d === day)))].sort().reverse()], [today, postDays, tech, day]);
  useEffect(() => {
    if (priorDay.current !== today) {
      priorDay.current = today;
      setDay(today);
      reset();
    }
  }, [today]);
  const base = React.useMemo(() => {
    let q = query.trim().toLowerCase();
    return data2.filter((p, i) => (tech ? p.tech && (cards || !p.older) : view === "Bookmarks" ? saved.includes(p.url) : true) && (!type || (type === "papers" ? p.summaries?.some((s) => s.paper) : p.summaries)) && postDays[i] === day && (!q || searchable[i].includes(q)));
  }, [query, view, saved, day, type, data2, cards]);
  const list = React.useMemo(() => topic === "All topics" ? base : base.filter((p) => p.topics.includes(topic)), [base, topic]);
  const filters = { type, query, view, topic, day };
  const reset = useReadingPosition(list, filters, limit, setLimit, cards);
  const render = (p) => /* @__PURE__ */ React.createElement(Card, { book: cards, key: p.url, p, copy, bookmark, marked: saved.includes(p.url) });
  useEffect(() => {
    if (cards) return;
    const observer = new IntersectionObserver((es) => {
      if (es[0].isIntersecting && limit < list.length) setLimit((n) => n + 35);
    }, { rootMargin: "1400px" });
    observer.observe(bottom.current);
    return () => observer.disconnect();
  }, [list.length, limit, cards]);
  const pick = (t) => {
    setTopic(t);
    reset();
  };
  const search = /* @__PURE__ */ React.createElement("label", null, /* @__PURE__ */ React.createElement(Icon, { i: "search", s: 17 }), /* @__PURE__ */ React.createElement("input", { type: "search", placeholder: "Search posts or people", "aria-label": "Search posts or people", value: query, onChange: (e) => {
    setQuery(e.target.value);
    reset();
  } }));
  const chooseDate = /* @__PURE__ */ React.createElement("select", { "aria-label": "Date", value: day, onChange: (e) => {
    setDay(e.target.value);
    reset();
  } }, dates.map((d) => /* @__PURE__ */ React.createElement("option", { value: d, key: d }, d === today ? "Today" : dateName(d))));
  const shelf = React.useMemo(() => cards ? /* @__PURE__ */ React.createElement("div", { className: stand ? "shelfOpen" : "shelfPreview", inert: stand ? void 0 : "", "aria-hidden": !stand }, /* @__PURE__ */ React.createElement(Stand, { key: String(stand), data: data2, today, postDays, open: openIssue, feed: switchMode, preview: !stand })) : null, [cards, stand, data2, today, postDays]);
  if (cards && stand) return /* @__PURE__ */ React.createElement(React.Fragment, null, shelf);
  return /* @__PURE__ */ React.createElement(React.Fragment, null, shelf, /* @__PURE__ */ React.createElement("div", { className: "shell" }, cards && /* @__PURE__ */ React.createElement(Grain, null), /* @__PURE__ */ React.createElement("main", { className: cards ? "cardMode" : "" }, cards ? /* @__PURE__ */ React.createElement("div", { className: "mast" }, /* @__PURE__ */ React.createElement("button", { onClick: () => showStand(true), "aria-label": "Newsstand", title: "Newsstand" }, /* @__PURE__ */ React.createElement("svg", { width: "21", height: "21", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.6" }, /* @__PURE__ */ React.createElement("path", { d: "M3 4h4v15H3zM10 4h3v15h-3zM15 5l3-1 4 14-3 1zM2 21h21" })), /* @__PURE__ */ React.createElement("span", null, "Newsstand")), /* @__PURE__ */ React.createElement("button", { onClick: () => setContents(!contents), "aria-expanded": contents, "aria-label": "Contents", title: "Contents" }, /* @__PURE__ */ React.createElement("span", null, "Contents"), /* @__PURE__ */ React.createElement("svg", { width: "21", height: "21", viewBox: "0 0 24 24", stroke: "currentColor", strokeWidth: "1.7" }, /* @__PURE__ */ React.createElement("path", { d: "M3 5h18M3 12h18M3 19h18" })))) : /* @__PURE__ */ React.createElement("header", null, ["Tech updates", "All posts", "Bookmarks"].map((t) => /* @__PURE__ */ React.createElement("button", { key: t, "aria-pressed": view === t, className: view === t ? "active" : "", onClick: () => select(t) }, t)), /* @__PURE__ */ React.createElement("button", { className: "mode", onClick: switchMode, title: cards ? "Switch to vertical feed" : "Switch to book view" }, /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: "1.6", "aria-hidden": "true" }, cards ? /* @__PURE__ */ React.createElement("path", { d: "M2 4h16M2 10h16M2 16h16" }) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("rect", { x: "2", y: "3", width: "11", height: "14", rx: "2" }), /* @__PURE__ */ React.createElement("path", { d: "M16 4h2v12h-2" }))), cards ? "Feed" : "Book")), contents && cards && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { className: "veil", "aria-label": "Dismiss contents", onClick: () => setContents(false) }), /* @__PURE__ */ React.createElement("div", { className: "contentsPanel", ref: drawer, role: "dialog", "aria-label": "Contents" }, /* @__PURE__ */ React.createElement("div", { className: "panelTitle" }, /* @__PURE__ */ React.createElement("strong", null, "Contents"), /* @__PURE__ */ React.createElement("button", { "aria-label": "Close contents", onClick: () => setContents(false) }, "\xD7")), /* @__PURE__ */ React.createElement("p", null, dateName(day), " \xB7 ", fmt(list.length), " ", list.length === 1 ? "post" : "posts"), search, /* @__PURE__ */ React.createElement("div", { className: "sections" }, ["Tech updates", "All posts", "Bookmarks"].map((t) => /* @__PURE__ */ React.createElement("button", { key: t, "aria-pressed": view === t, onClick: () => {
    setQuery("");
    select(t);
  } }, t))), /* @__PURE__ */ React.createElement("select", { "aria-label": "Content", value: type, onChange: (e) => {
    setType(e.target.value);
    reset();
  } }, /* @__PURE__ */ React.createElement("option", { value: "" }, "All types"), /* @__PURE__ */ React.createElement("option", { value: "papers" }, "Papers"), /* @__PURE__ */ React.createElement("option", { value: "summaries" }, "Summaries")), tech && /* @__PURE__ */ React.createElement("select", { "aria-label": "Topic", value: topic, onChange: (e) => pick(e.target.value) }, topics.map((t) => /* @__PURE__ */ React.createElement("option", { key: t }, t))), /* @__PURE__ */ React.createElement(PageSounds, null), /* @__PURE__ */ React.createElement("div", { className: "panelEnd" }, /* @__PURE__ */ React.createElement("button", { onClick: switchMode }, "Vertical feed"), /* @__PURE__ */ React.createElement("button", { onClick: () => setContents(false) }, "Read issue \u2192")))), /* @__PURE__ */ React.createElement(PullRefresh, { key: String(cards), onRefresh: refresh }), !cards && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "compact" }, search), /* @__PURE__ */ React.createElement("div", { className: "summary" }, /* @__PURE__ */ React.createElement("span", { "aria-live": "polite" }, fmt(list.length), " ", list.length === 1 ? "post" : "posts"), /* @__PURE__ */ React.createElement("select", { "aria-label": "Content", value: type, onChange: (e) => {
    setType(e.target.value);
    reset();
  } }, /* @__PURE__ */ React.createElement("option", { value: "" }, "All types"), /* @__PURE__ */ React.createElement("option", { value: "papers" }, "Papers"), /* @__PURE__ */ React.createElement("option", { value: "summaries" }, "Summaries")), tech && /* @__PURE__ */ React.createElement("select", { className: "compact", "aria-label": "Topic", value: topic, onChange: (e) => pick(e.target.value) }, topics.map((t) => /* @__PURE__ */ React.createElement("option", { key: t }, t))), chooseDate)), cards && list.length > 0 ? /* @__PURE__ */ React.createElement(Deck, { exitIssue: () => showStand(true), key: filterKey(filters), list, filters, render }) : /* @__PURE__ */ React.createElement(React.Fragment, null, list.slice(0, limit).map(render), /* @__PURE__ */ React.createElement("div", { ref: bottom, className: "end" }, !list.length ? view === "Bookmarks" && !saved.length ? "Bookmark a post to save it here." : "No matching posts for this date" : limit >= list.length ? "End of archive" : "Loading\u2026", !list.length && (query || type || !cards && day !== today || topic !== topics[0]) && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("button", { className: "blue", onClick: clear }, "Clear filters"))))), !cards && /* @__PURE__ */ React.createElement("aside", null, search, /* @__PURE__ */ React.createElement("section", { className: "topics" }, /* @__PURE__ */ React.createElement("h2", null, cards && /* @__PURE__ */ React.createElement("span", { className: "ornament" }, "\u2767"), tech ? cards ? "Contents" : "Topics" : "Archive"), tech ? topics.map((t) => /* @__PURE__ */ React.createElement("button", { key: t, "aria-pressed": topic === t, onClick: () => pick(t) }, t, /* @__PURE__ */ React.createElement("span", null, fmt(t === topics[0] ? base.length : base.filter((p) => p.topics.includes(t)).length)))) : /* @__PURE__ */ React.createElement("p", null, view === "Bookmarks" ? "Bookmarks are saved in this browser." : "All " + fmt(data2.length) + " archived posts, including " + fmt(data2.filter((p) => p.older).length) + " older posts.")), /* @__PURE__ */ React.createElement("footer", null, "Dates shown in your local time", /* @__PURE__ */ React.createElement("br", null), tech ? "Tech updates focuses on releases, research and engineering news. Promotions and testimonials stay in All posts. " : "Post links open on X.")), toast && /* @__PURE__ */ React.createElement("div", { className: "toast" }, toast)));
}
ReactDOM.createRoot(document.getElementById("root")).render(/* @__PURE__ */ React.createElement(App, null));
