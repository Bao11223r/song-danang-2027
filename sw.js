/* Sóng – service worker: mở được app khi mất mạng.
   Trang và code: lấy bản mới trên mạng trước, mất mạng thì dùng bản đã lưu.
   Ảnh, biểu tượng: dùng bản đã lưu cho nhanh. Không đụng tới dữ liệu máy chủ (Firebase) và trang ngoài. */
const CACHE = "song-v2";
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
