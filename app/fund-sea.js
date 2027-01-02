// Chọn cảnh biển theo giờ địa phương và cập nhật khi người dùng quay lại Tổng quan.
const FundSea = (() => {
  let card;
  let scene;
  let target;
  let party;
  let world; // nơi và nhân vật đang vẽ: đổi chuyến thì dựng lại cả thẻ
  let visible = false;
  let sceneVisible = false;
  let targetVisible = false;
  let clock;
  const L = (vi, en) => typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi" ? en : vi;
  let last; // lần vẽ gần nhất, để viết lại chữ khi đổi ngôn ngữ
  document.addEventListener("song-lang", () => { if (last && card?.isConnected) render(card, last); });
  const SEA = `
    <i class="fund-sea-sun"></i>
    <div class="fund-sea-stars"><i></i><i></i><i></i><i></i><i></i><i></i></div>
    <i class="fund-sea-reflection"></i>
    <div class="fund-sea-work">
      <div class="fund-sea-desk">
        <img data-sprite="media/song-fund-office.webp" width="450" height="340" alt="" decoding="async">
        <i class="fund-sea-work-hand fund-sea-work-hand-near"></i>
        <i class="fund-sea-work-hand fund-sea-work-hand-far"></i>
        <span class="fund-sea-office-face">
          <span class="fund-sea-office-eye near"><i></i></span>
          <span class="fund-sea-office-eye far"><i></i></span>
          <i class="fund-sea-office-nose"></i>
          <span class="fund-sea-office-mouth"><i></i></span>
        </span>
        <i class="fund-sea-office-sleeve"></i>
        <i class="fund-sea-office-reach"></i>
        <i class="fund-sea-typing"></i>
      </div>
      <div class="fund-sea-dream"><span>🌊</span><span>🥥</span><span>👫</span></div>
      <div class="fund-sea-payday"><span>📅</span> Mong tới ngày lương để góp tiếp!</div>
    </div>
    <div class="fund-sea-party">
      <div class="fund-sea-sand-road"><i class="fund-sea-tracks"></i></div>
      <div class="fund-sea-confetti"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <div class="fund-sea-cheer"><img data-sprite="media/song-fund-cheer.webp" alt=""></div>
      <div class="fund-sea-car">
        <div class="fund-sea-racer">
          <div class="fund-sea-dust"><i></i><i></i><i></i></div>
          <img data-sprite="media/song-fund-convertible.webp" width="552" height="412" alt="">
          <i class="fund-sea-wheel rear"></i>
          <i class="fund-sea-wheel front"></i>
        </div>
      </div>
      <div class="fund-sea-party-caption"><span>Đủ quỹ rồi! 🎉</span><span>Ra biển thôi! 🌊</span></div>
    </div>`;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const observer = "IntersectionObserver" in window
    ? new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.target === card) visible = entry.isIntersecting;
          if (entry.target === scene.parentNode) sceneVisible = entry.intersectionRatio >= .55;
          if (entry.target === target) targetVisible = entry.isIntersecting;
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
    const point = animate && targetVisible;
    if (point) target.setAttribute("data-fund-point-start", "");
    target.toggleAttribute("data-fund-point-motion", point);
    const animateScene = animate && sceneVisible;
    card.toggleAttribute("data-office-motion", animateScene && !party.complete);
    GuideAct.direct(card, scene.querySelector(".gs")?.className.match(/gs-(\w+)/)?.[1] || "song", animateScene && !party.complete && current !== "night"); // đêm thì để nhân vật ngủ
    if (animateScene && party.complete && !party.requested) loadPartySprites(party);
    card.toggleAttribute("data-sea-party-paused", !animateScene);
    if (!party.complete || motion.matches) {
      card.removeAttribute("data-sea-party");
    } else if (animateScene && party.ready && !party.played) {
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
  // Chạm vào cảnh: nhân vật đáp lại bằng một cử chỉ. Vừa góp tiền xong: nhân vật ăn mừng
  document.addEventListener("click", (e) => { if (!motion.matches && card && !party.complete && e.target.closest?.(".fund-sea-scene") && card.contains(e.target)) GuideAct.poke(card); });
  motion.addEventListener?.("change", sync);

  let had = null; // số đã góp lần trước, để biết vừa góp thêm
  function render(host, data) {
    const grew = had !== null && data.contributed > had && host === card; had = data.contributed;
    last = data;
    const {total, contributed, percent, completion, status, hasNextPayment, calendarText, dated = true, personalTotal, tripTotal} = data;
    const place = typeof SongTrip === "undefined" ? null : SongTrip.place();
    const own = Boolean(place && typeof GuideScene !== "undefined" && GuideScene.has(place.guide)); // Mây, Phố, Đèn, Sen, Lá có cảnh riêng; Sóng dùng cảnh biển ở mọi nơi có biển
    const nextWorld = own ? place.id : "sea";
    if (host !== card || nextWorld !== world) {
      world = nextWorld;
      if (card) observer?.unobserve(card);
      if (scene?.parentNode) observer?.unobserve(scene.parentNode);
      if (target) observer?.unobserve(target);
      card = host;
      visible = sceneVisible = targetVisible = !observer;
      card.innerHTML = `
        <div class="ov-hero"><div class="fund-sea-scene" aria-hidden="true">
          ${own ? GuideScene.html(place) : SEA + GuideAct.sea()}
          <p class="ga-say" data-no-i18n data-keep></p>
        </div></div>
        <div class="fund-sea-content">
          <div class="ov-stats">
            <div class="ov-fund">
              <div class="fund-tank" aria-hidden="true"><i class="water"></i><b></b></div>
              <div class="fundcopy">
                <div class="fund-sea-title"><h2>Quỹ đi Đà Nẵng</h2><span class="pill"></span></div>
                <div class="fund-sea-balance" aria-label="Đã góp trên mục tiêu quỹ"><strong class="fund-sea-paid"></strong><span class="fund-sea-total"></span></div>
                <small class="fund-sea-estimate"></small>
                <progress aria-label="Tiến độ góp quỹ"></progress>
                <b class="fund-sea-completion"></b>
              </div>
            </div>
            <div class="ov-stat ov-days" data-no-i18n data-keep></div>
            <div class="ov-stat ov-prep" data-no-i18n data-keep></div>
          </div>
          <div class="ov-row">
            <div class="ov-next" data-no-i18n data-keep></div>
            <div class="ov-deep">
              <div class="ov-tip" data-no-i18n data-keep></div>
              <div class="fund-sea-target">
                <div class="fund-sea-target-label">
                  <span class="fund-sea-short">Còn thiếu</span>
                  <span class="fund-sea-enough" data-no-i18n data-keep></span>
                  <strong class="fund-sea-value"><span class="fund-sea-amount"></span></strong>
                </div>
              </div>
              <div class="fund-sea-actions">
                <button type="button" class="fund-sea-pay" data-go="pay">＋ Góp tiền</button>
                <button type="button" class="fund-sea-more" data-go="pay" data-no-i18n></button>
                <button type="button" class="calendarLink" data-dl="ics"></button>
              </div>
              <div class="ov-pal" data-no-i18n data-keep></div>
            </div>
          </div>
          <details class="fund-ledger"><summary></summary><div class="fund-ledger-body"></div></details>
        </div>`;
      scene = card.querySelector(".fund-sea-scene");
      target = card.querySelector(".fund-sea-target");
      scene.querySelector(".fund-sea-desk img")?.addEventListener("load", () => {
        scene.setAttribute("data-office-ready", "");
      }, { once:true });
      const stage = scene.querySelector(".fund-sea-party");
      party = { stage, complete:false, requested:false, ready:false, played:false };
      stage.querySelector(".fund-sea-car").addEventListener("animationend", event => {
        if (event.animationName !== "fund-drive" || card !== host) return;
        party.played = true;
        card.removeAttribute("data-sea-party");
      });
      observer?.observe(card);
      observer?.observe(scene.parentNode); // khung nhìn thấy, vì trên điện thoại cảnh rộng hơn khung
      observer?.observe(target);
    }
    const remaining = Math.max(0,total-contributed);
    const gauge = card.querySelector(".fund-tank");
    const progress = card.querySelector("progress");
    card.querySelector(".pill").textContent = status;
    card.querySelector(".fund-sea-paid").textContent = fmt(contributed);
    card.querySelector(".fund-sea-total").textContent = "/ " + fmt(total);
    card.querySelector(".fund-sea-estimate").textContent = personalTotal
      ? `Cả chuyến ${fmt(tripTotal)} · gồm tự chi ${fmt(personalTotal)}` : "";
    progress.max = total;
    progress.value = Math.min(contributed,total);
    card.querySelector(".fund-sea-completion").textContent = completion;
    if (typeof ledgerHtml === "function" && U()) {
      const l = ledgerHtml(U()), box = card.querySelector(".fund-ledger");
      box.querySelector("summary").textContent = l.summary;
      box.querySelector(".fund-ledger-body").innerHTML = l.body;
    }
    const stage = fundStage(contributed, total);
    const complete = stage === "complete";
    card.toggleAttribute("data-fund-complete", complete);
    card.toggleAttribute("data-fund-empty", contributed <= 0); // chưa góp: "còn thiếu" trùng với tổng nên ẩn
    card.toggleAttribute("data-fund-undated", !dated && !complete); // ảnh bìa đã nói "Chưa chọn ngày đi"
    card.toggleAttribute("data-fund-nearly", stage === "near");
    const office = scene.querySelector(".fund-sea-desk img");
    if (office && !complete && !office.hasAttribute("src")) office.src = office.dataset.sprite;
    // Đủ quỹ: không còn "Còn thiếu 0đ"; góp thêm thành việc phụ
    const amount = target.querySelector(".fund-sea-amount"), enough = target.querySelector(".fund-sea-enough"), more = card.querySelector(".fund-sea-more");
    amount.toggleAttribute("data-no-i18n", complete);
    amount.textContent = complete ? L("Đã đủ 🎉", "All set 🎉") : fmt(remaining);
    enough.textContent = L("Quỹ chuyến đi", "Trip fund");
    more.textContent = L("＋ Góp thêm", "＋ Add more");
    target.querySelector(".fund-sea-short").hidden = card.querySelector(".fund-sea-pay").hidden = complete;
    enough.hidden = more.hidden = !complete;
    const calendar = card.querySelector(".calendarLink");
    calendar.hidden = !hasNextPayment;
    calendar.textContent = calendarText;
    gauge.style.setProperty("--fill", percent + "%");
    gauge.querySelector("b").textContent = percent + "%";
    party.complete = complete;
    if (!party.complete) party.played = false;
    sync();
    if (grew && !complete && !motion.matches) setTimeout(() => card.isConnected && GuideAct.play(card, "dance"), 400);
  }

  return { render };
})();
