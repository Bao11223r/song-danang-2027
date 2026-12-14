/* Hiệu ứng 3D: ảnh thật biển Đà Nẵng, nghiêng theo con trỏ, slide ảnh ở trang tổng quan */
(() => {
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Ảnh thật: thử file Wikimedia đã chọn trước, hỏng thì lấy ảnh chính bài Wikipedia của địa điểm đó
  function realPhoto(img, key, width, done) {
    const m = MEDIA[key];
    // Ảnh dự phòng chỉ lấy từ đúng bài Wikipedia của địa điểm đó
    const fallback = () => wikiImage(key).then((x) => { img.onerror = null; img.src = x.src.replace(/\/\d+px-/, `/${width}px-`); }).catch(() => {});
    img.onload = () => done && done();
    img.onerror = fallback;
    if (m) img.src = fileUrl(m[0], width); else fallback();
  }

  /* ---- Trang đăng nhập ---- */
  const card = document.querySelector(".postcard");
  const photo = document.querySelector(".beach-photo");
  const video = document.querySelector(".beach-video");
  if (card && photo) {
    // Ưu tiên video thật biển Đà Nẵng; không phát được thì dùng ảnh thật Mỹ Khê
    let usedPhoto = false;
    const usePhoto = () => { if (usedPhoto) return; usedPhoto = true; realPhoto(photo, "mykhe", 1280, () => card.classList.add("has-photo")); };
    if (video && !calm) {
      // iPhone chỉ tự phát video đang hiện trên màn hình, nên cho hiện ngay (ảnh bìa là 1 khung của chính video)
      video.muted = true; video.defaultMuted = true; video.playsInline = true;
      card.classList.add("has-photo", "has-video");
      const fail = () => { card.classList.remove("has-video", "has-photo"); usePhoto(); };
      const srcs = [...video.querySelectorAll("source")];
      srcs[srcs.length - 1].addEventListener("error", fail, { once: true });
      video.addEventListener("error", fail, { once: true });
      const play = () => { const p = video.play(); return p && p.catch ? p : Promise.resolve(); };
      // Bị chặn tự phát (ví dụ chế độ nguồn điện thấp) thì phát ở lần chạm đầu tiên; trong lúc đó vẫn thấy ảnh bìa
      play().catch(() => {
        const kick = () => { play().catch(() => {}); };
        ["touchstart", "pointerdown", "keydown"].forEach((ev) => document.addEventListener(ev, kick, { once: true, passive: true }));
      });
      new MutationObserver(() => { const a = document.getElementById("auth"); if (a && a.hidden) video.pause(); else play().catch(() => {}); })
        .observe(document.getElementById("auth"), { attributes: true, attributeFilter: ["hidden"] });
    } else usePhoto();
    if (finePointer && !calm) {
      let raf = 0;
      card.closest(".auth-card").addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const px = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
        const py = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => { card.style.setProperty("--px", px.toFixed(3)); card.style.setProperty("--py", py.toFixed(3)); card.classList.add("tilting"); });
      });
      card.closest(".auth-card").addEventListener("pointerleave", () => { card.style.setProperty("--px", 0); card.style.setProperty("--py", 0); });
    }
  }

  /* ---- Tổng quan: thẻ nghiêng 3D theo con trỏ ---- */
  const ov = document.getElementById("overview");
  if (ov && finePointer && !calm) {
    let raf = 0;
    ov.addEventListener("pointermove", (e) => {
      const a = e.target.closest(".board article");
      if (!a) return;
      const r = a.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const k = a.classList.contains("wide") ? 3 : 6;
        a.style.setProperty("--ry", ((x - 0.5) * k).toFixed(2) + "deg");
        a.style.setProperty("--rx", ((0.5 - y) * k).toFixed(2) + "deg");
        a.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        a.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        if (!a.classList.contains("lift")) {
          ov.querySelectorAll(".board article.lift").forEach((o) => { if (o !== a) reset(o); });
          a.classList.add("lift");
        }
      });
    });
    const reset = (a) => { a.classList.remove("lift"); a.style.setProperty("--rx", "0deg"); a.style.setProperty("--ry", "0deg"); };
    ov.addEventListener("pointerleave", () => ov.querySelectorAll(".board article.lift").forEach(reset));
    ov.addEventListener("pointerout", (e) => { const a = e.target.closest(".board article"); if (a && !a.contains(e.relatedTarget)) reset(a); });
  }

  /* ---- Tổng quan: slide ảnh thật biển Đà Nẵng ---- */
  function hydrateHero() {
    const hero = document.querySelector(".beach-hero:not([data-ready])");
    if (!hero) return;
    hero.dataset.ready = "1";
    const v = hero.querySelector(".slide video");
    if (v) { v.muted = true; v.play().catch(() => {}); }
    hero.querySelectorAll(".slide img").forEach((img) => {
      realPhoto(img, img.dataset.key, 1280, () => img.closest(".slide").classList.add("loaded"));
    });
  }
  setInterval(() => {
    const hero = document.querySelector(".beach-hero");
    if (!hero || calm || document.hidden) return;
    const slides = [...hero.querySelectorAll(".slide")], dots = [...hero.querySelectorAll(".dots i")];
    const i = slides.findIndex((s) => s.classList.contains("on"));
    let n = (i + 1) % slides.length;
    for (let t = 0; t < slides.length && !slides[n].classList.contains("loaded"); t++) n = (n + 1) % slides.length;
    if (n === i || !slides[n].classList.contains("loaded")) return;
    slides.forEach((s, k) => s.classList.toggle("on", k === n));
    dots.forEach((d, k) => d.classList.toggle("on", k === n));
    const cap = hero.querySelector(".hero-copy span[data-caps]");
    if (cap) cap.textContent = cap.dataset.caps.split("|")[n] || "";
  }, 5200);
  if (ov) new MutationObserver(hydrateHero).observe(ov, { childList: true, subtree: false });
  hydrateHero();
})();
