// Chọn cảnh biển theo giờ địa phương và cập nhật khi người dùng quay lại Tổng quan.
const FundSea = (() => {
  let card;
  let scene;
  let party;
  let visible = false;
  let sceneVisible = false;
  let clock;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const observer = "IntersectionObserver" in window
    ? new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.target === card) visible = entry.isIntersecting;
          if (entry.target === scene) sceneVisible = entry.intersectionRatio >= .55;
        }
        sync();
      }, {threshold:[.12,.55]})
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
    const animate = active && !motion.matches;
    card.toggleAttribute("data-sea-motion", animate);
    const showParty = animate && sceneVisible;
    if (showParty && party.complete && !party.requested) loadPartySprites(party);
    card.toggleAttribute("data-sea-party-paused", !showParty);
    if (!party.complete || motion.matches) {
      card.removeAttribute("data-sea-party");
    } else if (showParty && party.ready && !party.played) {
      card.setAttribute("data-sea-party", "");
    }
    if (!active) return;
    const now = new Date();
    const hourBoundary = new Date(now);
    hourBoundary.setMinutes(60,0,0);
    clock = setTimeout(sync, Math.max(1000,hourBoundary - now));
  }
  function loadPartySprites(currentParty) {
    currentParty.requested = true;
    Promise.all([...currentParty.stage.querySelectorAll("img")].map(image => {
      image.src = image.dataset.sprite;
      return image.decode();
    })).then(() => {
      currentParty.ready = true;
      if (party === currentParty) sync();
    }).catch(() => {
      currentParty.requested = false;
    });
  }

  document.addEventListener("visibilitychange", sync);
  motion.addEventListener?.("change", sync);

  function render(host, {total, contributed, percent, completion, status}) {
    if (host !== card) {
      if (card) observer?.unobserve(card);
      if (scene) observer?.unobserve(scene);
      card = host;
      visible = sceneVisible = !observer;
      card.innerHTML = `
        <div class="fund-sea-scene" aria-hidden="true">
          <i class="fund-sea-sun"></i>
          <div class="fund-sea-stars"><i></i><i></i><i></i><i></i><i></i><i></i></div>
          <i class="fund-sea-reflection"></i>
          <div class="fund-sea-party">
            <div class="fund-sea-sand-road"></div>
            <div class="fund-sea-confetti"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
            <div class="fund-sea-cheer"><img data-sprite="media/song-fund-cheer.webp" alt=""></div>
            <div class="fund-sea-car"><img data-sprite="media/song-fund-drive.webp" alt=""></div>
            <div class="fund-sea-party-caption"><span>Đủ quỹ rồi! 🎉</span><span>Ra biển thôi! 🌊</span></div>
          </div>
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
            <div class="fund-sea-target-label">
              <span>Còn thiếu</span>
              <strong><span class="fund-sea-amount"></span><span class="fund-sea-zero" hidden><span class="fund-sea-zero-digit">0</span>đ</span></strong>
            </div>
            <span class="fund-sea-mascot" aria-hidden="true">
              <img src="media/song-fund-point.webp" width="248" height="212" alt="" decoding="async">
              <i class="fund-sea-eyelid fund-sea-eyelid-left"></i>
              <i class="fund-sea-eyelid fund-sea-eyelid-right"></i>
              <i class="fund-sea-grin"></i>
            </span>
          </div>
        </div>`;
      scene = card.querySelector(".fund-sea-scene");
      const stage = scene.querySelector(".fund-sea-party");
      party = { stage, complete:false, requested:false, ready:false, played:false };
      stage.querySelector(".fund-sea-car").addEventListener("animationend", event => {
        if (event.animationName !== "fund-drive" || card !== host) return;
        party.played = true;
        card.removeAttribute("data-sea-party");
      });
      observer?.observe(card);
      observer?.observe(scene);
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
    const target = card.querySelector(".fund-sea-target");
    const complete = remaining === 0;
    target.toggleAttribute("data-fund-complete", complete);
    const amount = target.querySelector(".fund-sea-amount");
    amount.hidden = complete;
    amount.textContent = fmt(remaining);
    target.querySelector(".fund-sea-zero").hidden = !complete;
    gauge.style.setProperty("--fill", percent + "%");
    gauge.querySelector("b").textContent = percent + "%";
    party.complete = complete;
    if (!party.complete) party.played = false;
    sync();
  }

  return { render };
})();
