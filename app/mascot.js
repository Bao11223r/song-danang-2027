(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const mascots = document.querySelectorAll(".song-mascot");
  const visible = new Set();
  function syncVisibility() {
    for (const mascot of mascots)
      mascot.toggleAttribute("data-visible", !document.hidden && visible.has(mascot) && !reduced.matches);
  }
  const observer = "IntersectionObserver" in window
    ? new IntersectionObserver(entries => {
        for (const {target, isIntersecting} of entries) {
          if (isIntersecting) visible.add(target);
          else visible.delete(target);
        }
        syncVisibility();
      })
    : null;
  document.addEventListener("visibilitychange", syncVisibility);
  reduced.addEventListener?.("change", syncVisibility);

  for (const mascot of mascots) {
    observer?.observe(mascot);
    let start = null, pushed = false, frame = 0, reactionTimer = 0;
    function react(action) {
      const attr = action === "jump" ? "data-jump" : "data-poked";
      if (mascot.hasAttribute(attr)) return;
      clearTimeout(reactionTimer);
      mascot.removeAttribute("data-jump");
      mascot.removeAttribute("data-poked");
      mascot.setAttribute(attr, "");
      reactionTimer = setTimeout(() => mascot.removeAttribute(attr), 650);
    }
    function tilt(x, y) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        mascot.style.setProperty("--song-x", y + "deg");
        mascot.style.setProperty("--song-y", x + "deg");
      });
    }
    const limit = (n, max) => Math.max(-max, Math.min(max, n));
    mascot.addEventListener("song-animate", event => react(event.detail));
    mascot.addEventListener("click", () => {
      if (!pushed) react("wave");
      pushed = false;
    });
    mascot.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0 || reduced.matches) return;
      pushed = false;
      start = {id:event.pointerId,x:event.clientX,y:event.clientY};
      mascot.setPointerCapture?.(start.id);
    });
    mascot.addEventListener("pointermove", event => {
      if (reduced.matches) return;
      if (start?.id === event.pointerId) {
        const dx = event.clientX - start.x, dy = event.clientY - start.y;
        pushed ||= Math.abs(dx) + Math.abs(dy) > 8;
        if (pushed) tilt(limit(dx*.45, 30),limit(-dy*.35, 20));
      } else if (event.pointerType === "mouse") {
        const rect = mascot.getBoundingClientRect();
        tilt(limit((event.clientX - rect.x - rect.width/2)*.18,12),
          limit((rect.y + rect.height/2 - event.clientY)*.18,9));
      }
    });
    function reset(event) {
      if (!start || event.pointerId !== start.id) return;
      start = null;
      tilt(0,0);
    }
    mascot.addEventListener("pointerup", reset);
    mascot.addEventListener("pointercancel", event => { reset(event); pushed = false; });
    mascot.addEventListener("pointerleave", () => { if (!start) tilt(0,0); });
    mascot.addEventListener("keydown", () => { pushed = false; });
  }
})();
