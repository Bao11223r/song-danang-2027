/* Nhịp hình cho cảnh động lớn (Tổng quan, đầu trang bản cài về máy). Cảnh vẽ bằng SVG nên mỗi khung hình phải tô lại cả ảnh bìa:
   để trình duyệt tự chạy thì tô 60 lần mỗi giây và máy yếu bị lag. Ở đây các chuyển động lặp đi chung một nhịp: nhân vật 20 hình/giây, phong cảnh (mây trôi, cây lay, nằm ở lớp riêng) 10 hình/giây,
   đang cuộn thì đứng yên để trang cuộn mượt, lâu không ai chạm thì giảm một nửa. Chuyển động một lần (ăn mừng, mặt trời mọc) giữ nguyên. */
const SongPace = (() => {
  const FPS = 20, IDLE = 10, REST = 20000, mine = new WeakSet(), app = document.querySelector(".app"), root = document.documentElement;
  const BACK = ".gs-l:not(.gs-work), .gs-fall, .gs-pass, #appScene", back = new WeakMap(); // phong cảnh đi cách nhịp
  let n = 0, last = 0, touched = performance.now(), scrolled = -1e4;
  const roots = () => app.inert || document.hidden ? [] : [...document.querySelectorAll("#overview.active .fund-sea[data-sea-motion]"), ...(root.dataset.rest === undefined ? document.querySelectorAll("#appScene") : [])];
  function tick() {
    const now = performance.now(), list = roots(), dt = Math.min(now - last, 200); last = now;
    if (!list.length) return setTimeout(tick, 400);
    if (now - scrolled < 160) return setTimeout(tick, 60);
    const odd = ++n % 2;
    for (const r of list) for (const a of r.getAnimations({ subtree: true })) {
      if (a.effect?.getTiming().iterations !== Infinity) continue;
      if (!mine.has(a)) { if (a.playState !== "running") continue; a.pause(); mine.add(a); if (a.effect.target.closest(BACK)) back.set(a, 0); continue; }
      if (!back.has(a)) a.currentTime += dt;
      else if (odd) back.set(a, back.get(a) + dt); else { a.currentTime += back.get(a) + dt; back.set(a, 0); }
    }
    setTimeout(() => requestAnimationFrame(tick), 1000 / (now - touched > REST ? IDLE : FPS) - 8);
  }
  const touch = () => { touched = performance.now(); };
  for (const e of ["pointermove", "pointerdown", "keydown"]) addEventListener(e, touch, { passive: true, capture: true });
  addEventListener("scroll", () => { touch(); scrolled = touched; }, { passive: true, capture: true });
  tick();
  return { FPS };
})();
