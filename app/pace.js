/* Nhịp hình cho nhân vật ở Tổng quan và cảnh đầu trang bản cài về máy. Hai thứ này vẽ bằng SVG nên mỗi khung hình trình duyệt phải tô lại:
   để tự chạy thì tô 60 lần mỗi giây và máy yếu bị lag. Ở đây chuyển động lặp đi chung một nhịp: nhân vật 24 hình/giây, cảnh đầu trang 12 hình/giây,
   đang cuộn thì đứng yên, lâu không ai chạm thì giảm một nửa. Ảnh bìa (ov-photos.js) chỉ phóng và trượt cả lớp, card đồ họa tự lo nên để chạy hết cỡ. */
const SongPace = (() => {
  const FPS = 24, IDLE = 12, REST = 20000, mine = new WeakSet(), app = document.querySelector(".app"), root = document.documentElement;
  const BACK = "#appScene", back = new WeakMap(); // đi cách nhịp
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
