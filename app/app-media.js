/* Sóng – Ảnh riêng từng mục, video TikTok.
   Một phần của app.js đã tách theo thứ tự cũ: app-core → app-media → app-chat → app-survey → app-plan → app-tabs → app.js.
   Các file dùng chung biến toàn cục, nên giữ đúng thứ tự <script> trong index.html. Xem ARCHITECTURE.md. */
/* ---------------- Ảnh riêng từng mục + video TikTok ---------------- */
const nameOf = (key) => {
  if (key.startsWith("stay_")) return STAY_TIERS[key.slice(5)].name;
  const it = CATALOG.find((x) => x.id === key);
  return it ? it.name : key;
};
const tiktokUrl = (key) => "https://www.tiktok.com/search?q=" + encodeURIComponent(TIKTOK_Q[key] || nameOf(key).replace(/\(.*?\)/g, "") + " " + SongTrip.name());
const fileUrl = (f, w = 640) => /^media\//.test(f) || /^https:\/\//.test(f) ? f : `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}?width=${w}`;
const TT_RE = /^https:\/\/((www|m|vm|vt)\.)?tiktok\.com\/\S+$/i;
// Link TikTok review của một mục: link người dùng tự gán > video có sẵn > trang tìm kiếm
const userTiktok = (key) => {
  const link = U()?.tiktok?.[key];
  return typeof link === "string" && TT_RE.test(link) ? link : "";
};
const videoOf = (key) => userTiktok(key) || TIKTOK_VIDEO[key] || "";
const reviewUrl = (key) => videoOf(key) || tiktokUrl(key);
// Ảnh bìa video TikTok (oEmbed công khai của TikTok), nhớ trong phiên để khỏi tải lại
function validTikTokCover(cover) {
  try {
    const image = new URL(cover?.src);
    return image.protocol === "https:" && !image.username && !image.password
      && /(?:^|\.)(tiktokcdn(?:-us|-eu)?\.com|tiktokv\.com|byteoversea\.com|ibytedtos\.com)$/i.test(image.hostname);
  } catch { return false; }
}
async function fetchTikTokThumb(url) {
  const key = "tt.cover." + url;
  try {
    const cover = JSON.parse(sessionStorage.getItem(key));
    if (validTikTokCover(cover)) return cover;
  } catch {}
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch("https://www.tiktok.com/oembed?url=" + encodeURIComponent(url), {
      credentials: "omit", signal: controller.signal,
    });
    if (!response.ok) throw Error("Không lấy được ảnh bìa TikTok.");
    const video = await response.json();
    const cover = {src: video.thumbnail_url, author: String(video.author_name || "").slice(0, 60)};
    if (!validTikTokCover(cover)) throw Error("TikTok chưa có ảnh bìa hợp lệ.");
    try { sessionStorage.setItem(key, JSON.stringify(cover)); } catch {}
    return cover;
  } finally { clearTimeout(timeout); }
}
const photoLookups = new Map();
function sharedPhotoLookup(key, lookup) {
  if (!photoLookups.has(key)) {
    const result = lookup().finally(() => photoLookups.delete(key));
    photoLookups.set(key, result);
  }
  return photoLookups.get(key);
}
const tiktokThumb = url => sharedPhotoLookup("tiktok:" + url, () => fetchTikTokThumb(url));

const pendingPhotos = new WeakMap();
const photoObserver = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
  for (const entry of entries) {
    const box = entry.target;
    if (!entry.isIntersecting) continue;
    photoObserver.unobserve(box);
    const start = pendingPhotos.get(box);
    pendingPhotos.delete(box);
    if (box.isConnected) start?.();
  }
}, { rootMargin: "160px" }) : null;
function replaceImageMarkup(root, html, keepPhotos = false) {
  const oldPhotos = root.querySelectorAll("[data-img]");
  if (!keepPhotos) {
    for (const box of oldPhotos) {
      photoObserver?.unobserve(box);
      pendingPhotos.delete(box);
    }
    root.innerHTML = html;
    return;
  }
  const photosByKey = new Map();
  for (const box of oldPhotos) {
    const key = box.dataset.img;
    if (!photosByKey.has(key)) photosByKey.set(key, []);
    photosByKey.get(key).push(box);
  }
  const template = document.createElement("template");
  template.innerHTML = html;
  for (const placeholder of template.content.querySelectorAll("[data-img]")) {
    const previous = photosByKey.get(placeholder.dataset.img)?.shift();
    if (previous) placeholder.replaceWith(previous);
  }
  for (const unused of photosByKey.values()) for (const box of unused) {
    photoObserver?.unobserve(box);
    pendingPhotos.delete(box);
  }
  root.replaceChildren(template.content);
}
function hydrateImages(root) {
  for (const box of root.querySelectorAll("[data-img]")) {
    const key = box.dataset.img;
    const video = videoOf(key), media = MEDIA[key];
    const sig = (media ? "m" : "") + video;
    if (box.dataset.done === sig) continue;
    box.dataset.done = sig;
    const current = () => box.isConnected && box.dataset.done === sig;
    const small = box.classList.contains("thumb");
    const tt = small ? "" : `<a class="tt-btn" href="${esc(reviewUrl(key))}" target="_blank" rel="noopener">🎬 TikTok</a>`;
    box.innerHTML = `<i class="img-skel"></i>${tt}`;
    const show = (src, alt, next, credit) => {
      if (!current()) return;
      const img = new Image();
      img.alt = alt;
      img.decoding = "async";
      img.referrerPolicy = "no-referrer"; // một số trang chặn ảnh khi có trang khác dẫn link
      img.onload = () => {
        if (!current()) return;
        box.querySelector(".img-skel")?.replaceWith(img);
        if (!small && credit) {
          const note = document.createElement("a");
          note.className = "img-note photo-source";
          note.href = credit.url;
          note.target = "_blank";
          note.rel = "noopener noreferrer";
          note.textContent = credit.label;
          box.append(note);
          if (credit.about) box.insertAdjacentHTML("beforeend", SongVN.aboutHtml(credit.about));
        }
      };
      img.onerror = () => { if (current()) next(); };
      img.src = src;
    };
    const wiki = () => SongVN.itemPhoto(key).then((x) => x ? show(x.s, nameOf(key), noPhoto, { url: x.u, label: "Wikipedia" }) : noPhoto()).catch(noPhoto);
    const noPhoto = () => {
      if (current() && key.startsWith("vn-")) { box.querySelector(".img-skel")?.replaceWith(Object.assign(document.createElement("div"), { className: "no-photo vn-nophoto", innerHTML: small ? vnGuideArt(SongTrip.guide(), 34) : SongVN.fallback(key, SongTrip.guide(), 96) })); return; }
      if (current()) box.querySelector(".img-skel")?.replaceWith(
        Object.assign(document.createElement("div"), {
          className:"no-photo", textContent:small ? "📷" : video ? "Ảnh bìa video chưa khả dụng" : "Chưa có ảnh thật"
        })
      );
    };
    const fromVideo = (next) => {
      if (!current()) return;
      if (!video) return next();
      tiktokThumb(video).then(cover => show(cover.src, "Ảnh bìa video về " + nameOf(key), next, {
        url: video, label: cover.author ? "TikTok · " + cover.author : "Ảnh bìa TikTok",
      })).catch(next);
    };
    const fromMedia = next => media
      ? show(fileUrl(media[0], small ? 200 : 640), media[1] || nameOf(key), next, media[2])
      : next();
    // Nơi ngoài Đà Nẵng: ảnh Wikimedia Commons đã chọn (VNInfo), lỗi thì thử cỡ nhỏ, rồi Wikipedia, rồi hình nhân vật
    const vnPhoto = () => VNInfo.load().then(() => {
      const sizes = [...new Set([small ? 250 : SongVN.width(box), 330])];
      const next = (i) => {
        const x = i < sizes.length && VNInfo.photo(key, sizes[i]); if (!x) return wiki();
        const c = SongVN.credit(x), about = c.about && SongVN.aboutText(c.about); if (small) box.title = [about, c.label].filter(Boolean).join(" · ");
        show(x.src, about || nameOf(key), () => next(i + 1), c);
      };
      next(0);
    });
    const start = () => {
      if (key.startsWith("vn-")) return userTiktok(key) ? fromVideo(vnPhoto) : vnPhoto();
      if (userTiktok(key)) fromVideo(() => fromMedia(noPhoto));
      else fromMedia(() => fromVideo(noPhoto));
    };
    if (photoObserver) {
      pendingPhotos.set(box, start);
      photoObserver.observe(box);
    } else start();
  }
}
function reviewRow(key) {
  const own = userTiktok(key);
  return `<div class="review-row" data-review="${key}">
    <a class="review-link" href="${esc(reviewUrl(key))}" target="_blank" rel="noopener">🎬 ${own ? "Review bạn đã gán" : TIKTOK_VIDEO[key] ? "Xem review TikTok" : "Tìm review trên TikTok"}</a>
    <button type="button" class="review-set" data-act="edit">${own ? "✏️ Đổi link" : "🔗 Gán link review"}</button>
    ${own ? `<button type="button" class="review-set" data-act="clear">✖️ Bỏ</button>` : ""}
    <form class="review-form" hidden novalidate><input type="url" inputmode="url" placeholder="Dán link video TikTok, ví dụ https://www.tiktok.com/@ten/video/..." value="${esc(own)}" /><button type="submit">Lưu</button><small></small></form>
  </div>`;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest(".review-set");
  if (!b || !U()) return;
  const row = b.closest("[data-review]"), key = row.dataset.review;
  if (b.dataset.act === "clear") { delete U().tiktok[key]; saveDb(); refreshPanels("menu", "explore"); return; }
  const f = row.querySelector(".review-form");
  f.hidden = !f.hidden;
  if (!f.hidden) f.querySelector("input").focus();
});
document.addEventListener("submit", (e) => {
  const f = e.target.closest(".review-form");
  if (!f) return;
  e.preventDefault();
  const key = f.closest("[data-review]").dataset.review, v = f.querySelector("input").value.trim();
  if (!TT_RE.test(v)) { f.querySelector("small").textContent = "Link cần bắt đầu bằng https://www.tiktok.com/ hoặc https://vt.tiktok.com/"; return; }
  (U().tiktok ||= {})[key] = v.slice(0, 300);
  saveDb(); refreshPanels("menu", "explore");
});

