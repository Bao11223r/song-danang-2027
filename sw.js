/* Sóng – service worker: mở được app khi mất mạng.
   Trang và code: lấy bản mới trên mạng trước, mất mạng thì dùng bản đã lưu.
   Ảnh, biểu tượng: dùng bản đã lưu cho nhanh. Không đụng tới dữ liệu máy chủ (Firebase) và trang ngoài. */
const CACHE = "song-v4";
importScripts("./app/remind-core.js");
const CORE = ["./", "./app/", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/apple-touch-icon.png", "./app/media/da-nang-beach-poster.jpg", "./app/media/login-coconut-palm.webp", "./app/media/login-golden-sand.webp", "./app/media/song-lounge-wink.webp", "./app/media/song-lounge.webp", "./app/media/song-mini.webp"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
const isStatic = (u) => /\.(png|jpe?g|webp|gif|svg|ico|woff2?)$/i.test(u.pathname);
self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || req.headers.has("range") || /\.(mp4|webm)$/i.test(url.pathname)) return;
  if (isStatic(url)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone())); return res; })));
    return;
  }
  // trang, code, dữ liệu: ưu tiên bản mới, mạng chậm quá 5 giây hoặc mất mạng thì dùng bản đã lưu
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await Promise.race([fetch(req), new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 5000))]);
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch {
      return (await cache.match(req)) || (await cache.match(req, { ignoreSearch: true })) || (req.mode === "navigate" ? (await cache.match("./")) : Response.error());
    }
  })());
});

/* Nhắc góp quỹ khi không mở app (Chrome Android đã cài app): đọc lịch góp gọn trên máy rồi báo nếu đến kỳ */
const kv = (mode, fn) => new Promise((res, rej) => {
  const o = indexedDB.open("song", 1);
  o.onupgradeneeded = () => o.result.createObjectStore("kv");
  o.onerror = () => rej(o.error);
  o.onsuccess = () => { const tx = o.result.transaction("kv", mode), r = fn(tx.objectStore("kv")); tx.oncomplete = () => res(r && r.result); tx.onerror = () => rej(tx.error); };
});
async function remind() {
  const rec = await kv("readonly", (s) => s.get("reminder")).catch(() => null);
  const last = await kv("readonly", (s) => s.get("notified")).catch(() => null);
  const n = RemindCore.pick(rec, last);
  if (!n) return;
  await self.registration.showNotification(n.title, { body: n.body, tag: n.tag, icon: "./icons/icon-192.png", badge: "./icons/icon-192.png", data: { url: self.registration.scope } });
  await kv("readwrite", (s) => s.put(RemindCore.ymd(new Date()), "notified")).catch(() => {});
}
self.addEventListener("periodicsync", (e) => { if (e.tag === "song-reminder") e.waitUntil(remind()); });
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    const w = list.find((c) => c.url.startsWith(self.registration.scope));
    return w ? w.focus() : self.clients.openWindow(url);
  }));
});
