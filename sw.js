/* Giữ đủ giao diện để mở app Việt Nam khi mất mạng, kể cả ngay sau lần truy cập đầu. */
const CACHE = "song-v119";
importScripts("./app/remind-core.js");

const scope = new URL(self.registration.scope);
const app = new URL("app/", scope);
const core = ["manifest.webmanifest", "icons/vietnam-192.png", "icons/vietnam-apple-180.png", "icons/vietnam-64.png", "icons/vietnam-badge-96.png",
  "app/hotel-directory.js?v=1", "app/i18n-en.js?v=10", "app/dark.css?v=12", "app/guide.css?v=10", "app/guide-dark.css?v=9", "app/vn-info.js?v=3", "app/vn-photos.js?v=4", "app/media/da-nang-beach-poster.jpg", "app/media/login-coconut-palm.webp",
  "app/media/login-golden-sand.webp", "app/media/song-lounge-wink.webp",
  "app/media/song-lounge.webp", "app/media/song-mini.webp", "app/media/cast/may.svg", "app/media/cast/pho.svg", "app/media/cast/den.svg", "app/media/cast/sen.svg", "app/media/cast/la.svg",
  "app/media/fund-sea-dawn.webp?v=2", "app/media/fund-sea-day.webp",
  "app/media/fund-sea-dusk.webp", "app/media/fund-sea-night.webp?v=2", "app/media/song-fund-perch.webp",
  "app/media/song-fund-cheer.webp", "app/media/song-fund-convertible.webp",
  "app/media/song-fund-office.webp", "app/media/places/cruise.jpg"].map(path => new URL(path, scope).href);

async function prepareOfflineShell() {
  const pages = await Promise.all([scope, app].map(async url => {
    const response = await fetch(url, { cache: "reload" });
    if (!response.ok) throw new Error("Không tải được " + url.pathname);
    return {url, response, html: await response.clone().text()};
  }));
  // Cả hai trang dùng app/ làm thư mục gốc cho CSS và JS. Lưu đúng URL có phiên bản.
  const assets = new Set(core);
  for (const {html} of pages) {
    for (const match of html.matchAll(/\b(?:src|href)=["']([^"']+\.(?:js|css)(?:\?[^"']*)?)["']/g)) {
      const asset = new URL(match[1], app);
      if (asset.href.startsWith(app.href)) assets.add(asset.href);
    }
  }
  const cache = await caches.open(CACHE);
  // no-cache: hỏi lại máy chủ nhưng tệp trang vừa tải thì chỉ nhận 304, không tải toàn bộ giao diện lần thứ hai
  await cache.addAll([...assets].map(url => new Request(url, { cache: "no-cache" })));
  await Promise.all(pages.map(({url, response}) => cache.put(url.href, response)));
}

self.addEventListener("install", event => {
  event.waitUntil(prepareOfflineShell().then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => /^song-v\d+$/.test(name) && name !== CACHE)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

const image = /\.(png|jpe?g|webp|gif|svg|ico|woff2?)$/i;
const asset = /\.(js|css|webmanifest|png|jpe?g|webp|gif|svg|ico|woff2?)$/i;
const entries = new Map([
  [scope.pathname, scope.href],
  [new URL("index.html", scope).pathname, scope.href],
  [app.pathname, app.href],
  [new URL("index.html", app).pathname, app.href]
]);
async function loadFromNetwork(request, cache, key, revalidate) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(request, {signal:controller.signal, cache:revalidate ? "no-cache" : "default"});
    if (response.ok) await cache.put(key, response.clone()).catch(() => {});
    return response;
  } catch {
    return (await cache.match(key)) ?? Response.error();
  } finally {
    clearTimeout(timeout);
  }
}

/* Ảnh nơi đến (Wikimedia) đã xem: giữ lại để xem khi mất mạng, không quá PHOTO_LIMIT ảnh, cũ nhất bỏ trước.
   Tách khỏi CACHE nên lên bản mới không mất. Tải kiểu cors vì ảnh không đọc được (opaque) bị trình duyệt tính dung lượng rất lớn. */
const PHOTOS = "song-photos-1", PHOTO_LIMIT = 200;
const isPhoto = url => url.origin === "https://upload.wikimedia.org" && url.pathname.startsWith("/wikipedia/");
const photoFile = url => url.replace(/\/\d+px-[^/]*$/, "/"); // cùng một ảnh, khác cỡ
let trimming = Promise.resolve();
const trimPhotos = cache => trimming = trimming.then(async () => {
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - PHOTO_LIMIT)).map(key => cache.delete(key)));
}).catch(() => {});
async function loadPhoto(event) {
  const {request} = event, cache = await caches.open(PHOTOS).catch(() => null);
  const hit = await cache?.match(request.url);
  if (hit) return hit;
  try {
    const response = await fetch(request.url, { mode:"cors", credentials:"omit", referrerPolicy:"no-referrer" });
    if (response.ok && cache) {
      const copy = response.clone();
      event.waitUntil(cache.put(request.url, copy).then(() => trimPhotos(cache)).catch(() => {}));
    }
    return response;
  } catch {
    // Mất mạng: cỡ khác của đúng ảnh này vẫn hơn là ô trống
    const file = photoFile(request.url), other = /\/\d+px-/.test(request.url) && (await cache?.keys())?.find(key => photoFile(key.url) === file);
    return (other && await cache.match(other)) || fetch(request).catch(() => Response.error());
  }
}

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method === "GET" && request.destination === "image" && isPhoto(url)) return event.respondWith(loadPhoto(event));
  if (request.method !== "GET" || url.origin !== scope.origin || request.headers.has("range")) return;
  const entry = request.mode === "navigate" ? entries.get(url.pathname) : null;
  const appAsset = asset.test(url.pathname) && (
    url.pathname.startsWith(app.pathname) ||
    url.pathname.startsWith(new URL("icons/", scope).pathname) ||
    url.pathname === new URL("manifest.webmanifest", scope).pathname
  );
  if (!entry && !appAsset) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Ảnh, và JS/CSS có ?v= : nội dung cố định theo địa chỉ nên lấy ngay từ máy, mở app không phải chờ mạng.
    // Đổi nội dung thì phải tăng ?v= và CACHE (xem ARCHITECTURE.md).
    if (!entry && (image.test(url.pathname) || /^\?v=\d+$/.test(url.search))) {
      const hit = await cache.match(request);
      if (hit) return hit;
    }
    return loadFromNetwork(request, cache, entry || request, Boolean(entry));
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
  await self.registration.showNotification(n.title, { body: n.body, tag: n.tag, icon: "./icons/vietnam-192.png", badge: "./icons/vietnam-badge-96.png", data: { url: self.registration.scope } });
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

/* Thông báo đẩy từ tác vụ hẹn giờ (khi app đóng hẳn, kể cả iPhone) */
self.addEventListener("push", (e) => {
  let n = {};
  try { n = e.data ? e.data.json() : {}; } catch {}
  const title = n.title || "Việt Nam · Nhắc góp quỹ 💰";
  const group = n.kind === "group";
  e.waitUntil(Promise.all([
    self.registration.showNotification(title, { body: n.body || "Mở app Việt Nam để xem kỳ góp quỹ của bạn nhé.", tag: n.tag || "song", renotify: group, icon: "./icons/vietnam-192.png", badge: "./icons/vietnam-badge-96.png", data: { url: self.registration.scope } }),
    // Chỉ nhắc góp quỹ mới đánh dấu "đã nhắc hôm nay"; tin nhắn nhóm thì không
    group ? null : kv("readwrite", (s) => s.put(RemindCore.ymd(new Date()), "notified")).catch(() => {}),
  ]));
});
