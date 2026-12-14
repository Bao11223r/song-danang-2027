// Chọn cảnh biển theo giờ địa phương và cập nhật khi người dùng quay lại Tổng quan.
const FundSea = (() => {
  let card;
  let visible = false;
  let clock;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const observer = "IntersectionObserver" in window
    ? new IntersectionObserver(entries => {
        const entry = entries.find(item => item.target === card);
        if (!entry) return;
        visible = entry.isIntersecting;
        sync();
      }, {threshold:.12})
    : null;

  function phase(date) {
    const hour = date.getHours();
    if (hour < 5 || hour >= 19) return "night";
    if (hour < 8) return "dawn";
    if (hour < 17) return "day";
    return "dusk";
  }

  function sync() {
    clearTimeout(clock);
    if (!card?.isConnected) return;
    const current = phase(new Date());
    if (card.dataset.seaPhase !== current) card.dataset.seaPhase = current;
    const active = visible && !document.hidden;
    card.toggleAttribute("data-sea-motion", active && !motion.matches);
    if (!active) return;
    const now = new Date();
    const hourBoundary = new Date(now);
    hourBoundary.setMinutes(60,0,0);
    clock = setTimeout(sync, Math.max(1000,hourBoundary - now));
  }
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener?.("change", sync);

  function render(host, {total, contributed, percent, completion, status}) {
    if (host !== card) {
      if (card) observer?.unobserve(card);
      card = host;
      visible = !observer;
      card.innerHTML = `
        <div class="fund-sea-scene" aria-hidden="true">
          <i class="fund-sea-sun"></i>
          <div class="fund-sea-stars"><i></i><i></i><i></i><i></i><i></i><i></i></div>
          <i class="fund-sea-reflection"></i>
        </div>
        <div class="fund-sea-content">
          <div class="fundcopy">
            <div class="fund-sea-title"><h2>Quỹ đi Đà Nẵng</h2><span class="pill"></span></div>
            <div class="fund-sea-balance"><strong class="fund-sea-paid"></strong><span class="fund-sea-total"></span></div>
            <progress aria-label="Tiến độ góp quỹ"></progress>
            <b class="fund-sea-completion"></b>
          </div>
          <div class="fund-tank" aria-hidden="true"><i class="water"></i><b></b></div>
          <div class="fund-sea-target">
            <div class="fund-sea-target-label"><span>Còn thiếu</span><strong></strong></div>
            <img class="fund-sea-mascot" src="media/song-fund-point.webp" width="248" height="212" alt="" decoding="async">
          </div>
        </div>`;
      observer?.observe(card);
    }
    const remaining = Math.max(0,total-contributed);
    const gauge = card.querySelector(".fund-tank");
    const progress = card.querySelector("progress");
    card.querySelector(".pill").textContent = status;
    card.querySelector(".fund-sea-paid").textContent = fmt(contributed);
    card.querySelector(".fund-sea-total").textContent = "/ " + fmt(total);
    progress.max = total;
    progress.value = Math.min(contributed,total);
    card.querySelector(".fund-sea-completion").textContent = completion;
    card.querySelector(".fund-sea-target-label strong").textContent = fmt(remaining);
    card.querySelector(".fund-sea-mascot").hidden = remaining === 0;
    gauge.style.setProperty("--fill", percent + "%");
    gauge.querySelector("b").textContent = percent + "%";
    sync();
  }

  return { render };
})();
