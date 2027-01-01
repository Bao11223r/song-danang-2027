/* Màn hình đăng nhập: con sóng quét ngang để chuyển cảnh, mỗi nhân vật làm một việc đúng vai của mình.
   Sóng dùng cảnh biển có sẵn (login-agent.js). Năm cảnh còn lại vẽ bằng SVG, chỉ dựng cảnh đang xem và gỡ ngay khi rời cảnh.
   Tên, lời thoại lấy từ system.js (VN_GUIDES[..].login); thêm nhân vật thì thêm một hàm vẽ vào SCENES.
   Khung vẽ 400×300. Điện thoại thấy y 95–300, máy tính thấy x 110–400, nên việc chính nằm trong x 170–395, y 150–295. */
const LoginScenes = (() => {
  const auth = document.getElementById("auth"), card = auth.querySelector(".postcard"), agent = document.getElementById("authMascot"), speech = document.getElementById("loginAgentSpeech");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)"), order = Object.keys(VN_GUIDES);
  const L = (pair) => pair[typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi" ? 1 : 0];
  // Nhân vật dùng đúng hình trong app
  const actor = (id, x, y, size) => vnGuideArt(id).replace(/width="\d+" height="\d+"/, `x="${x}" y="${y}" width="${size}" height="${size}"`);
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");

  const SCENES = {
    // Mây thổi dạt biển mây, đỉnh núi và mặt trời hiện ra
    may: () => `<circle class="ls-sun" cx="236" cy="176" r="21" fill="#ffd56b"/>
      <path d="M0 262L70 196l44 36 62-62 50 52 34-30 60 62 80-30v76H0z" fill="#8ea4dc"/><path d="M130 300l76-116 36 44 20-22 64 94z" fill="#5a70bd"/><path d="M206 184l-19 29 13-5 9 9 9-10 12 6z" fill="#fff"/>
      <g class="ls-flag"><path d="M206 184v-20" stroke="#3b4a86" stroke-width="2"/><path d="M206 164l15 5-15 5z" fill="#ef5a3c"/></g>
      <g class="ls-mist" fill="#fff"><g opacity=".95"><ellipse cx="206" cy="214" rx="58" ry="17"/><ellipse cx="172" cy="203" rx="30" ry="17"/><ellipse cx="234" cy="200" rx="33" ry="20"/></g><g opacity=".85"><ellipse cx="248" cy="238" rx="66" ry="15"/><ellipse cx="212" cy="230" rx="30" ry="15"/></g></g>
      <path d="M0 284q60-22 128-8t132-4 140 6v40H0z" fill="#eef2ff"/>
      <g class="ls-blow" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M292 214q-26 7-48-2"/><path d="M290 224q-32 10-62 2"/><path d="M294 234q-24 7-42 3"/></g>
      <g class="ls-puff">${actor("may", 284, 160, 104)}</g>`,
    // Phố chạy xe máy giao món qua phố đông
    pho: () => `<g class="ls-far" fill="#f3b083">${many(2, (k) => `<path transform="translate(${k * 400})" d="M0 256v-62h36v-26h30v40h28v-58h34v36h26v-20h40v44h30v-70h28v52h34v-30h36v46h34v-34h44v82z"/>`)}</g>
      <g class="ls-near">${many(2, (k) => `<g transform="translate(${k * 400})">${[["#d9774f", 0, 74, 62], ["#e9a04f", 74, 56, 78], ["#c9603f", 130, 84, 58], ["#e58a55", 214, 62, 84], ["#d06a48", 276, 70, 64], ["#eaa75c", 346, 54, 76]].map(([c, x, w, h]) => `<rect x="${x}" y="${262 - h}" width="${w}" height="${h}" rx="4" fill="${c}"/>${many(Math.floor(w / 20), (i) => `<rect x="${x + 8 + i * 20}" y="${262 - h + 10}" width="10" height="13" rx="2" fill="#ffe9a8"/>`)}<path d="M${x + 3} ${262 - 24}h${w - 6}l5 11H${x - 2}z" fill="#2b8c86"/>`).join("")}</g>`)}</g>
      <rect y="260" width="400" height="40" fill="#5b4a52"/><g class="ls-road">${many(12, (i) => `<rect x="${i * 50}" y="281" width="26" height="4" rx="2" fill="#ffe2b0"/>`)}</g>
      <g transform="translate(20 0)"><g class="ls-ride"><g class="ls-smoke" fill="#fff"><circle cx="226" cy="264" r="6"/><circle cx="215" cy="260" r="8"/><circle cx="202" cy="262" r="5"/></g>
        <rect x="232" y="214" width="30" height="27" rx="4" fill="#2b8c86"/><path d="M236 222h22" stroke="#fff" stroke-width="3"/><g class="ls-steam" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M241 209q-5-6 0-11t0-11"/><path d="M252 209q-5-6 0-11t0-11"/></g>
        ${actor("pho", 246, 156, 88)}
        <path d="M238 264q3-24 26-24h56l16 20h-22l-7-10h-31q-5 14-22 14z" fill="#d8342c"/><path d="M330 250l-3-34h-9" fill="none" stroke="#3a2f36" stroke-width="5" stroke-linecap="round"/><circle cx="337" cy="238" r="6" fill="#fff3b8"/>
        ${[252, 332].map((x) => `<g class="ls-wheel"><circle cx="${x}" cy="270" r="14" fill="#2e262b"/><circle cx="${x}" cy="270" r="6" fill="#cfc4c0"/><path d="M${x} 258v24M${x - 12} 270h24" stroke="#cfc4c0" stroke-width="2"/></g>`).join("")}</g></g>`,
    // Đèn đung đưa, thắp sáng lần lượt từng ô cửa phố cổ và thả hoa đăng
    den: () => `<g fill="#ffe9b0">${many(14, (i) => `<circle class="ls-star" style="--i:${i}" cx="${(i * 67 + 20) % 395}" cy="${30 + (i * 43) % 120}" r="1.6"/>`)}</g>
      ${[[120, 66, 74], [186, 56, 60], [242, 62, 82], [304, 50, 62], [354, 60, 76]].map(([x, w, h], i) => `<g><rect x="${x}" y="${250 - h}" width="${w}" height="${h}" fill="${i % 2 ? "#b9782f" : "#cf8d38"}"/><path d="M${x - 6} ${252 - h}q${w / 2 + 6}-22 ${w + 12} 0z" fill="#5f2a22"/>${many(2, (k) => `<g class="ls-window" style="--i:${i}"><rect x="${x + 9 + k * (w / 2 - 4)}" y="${266 - h}" width="${w / 2 - 15}" height="21" rx="3" fill="#4b2a25"/><rect class="ls-glow" x="${x + 9 + k * (w / 2 - 4)}" y="${266 - h}" width="${w / 2 - 15}" height="21" rx="3" fill="#ffd970"/></g>`)}</g>`).join("")}
      <rect y="250" width="400" height="50" fill="#1d3352"/><path d="M0 250h400v5H0z" fill="#7d5a3c"/>
      ${many(4, (i) => `<g class="ls-float" style="--i:${i}"><ellipse cx="${150 + i * 62}" cy="283" rx="16" ry="4" fill="#ffb547" opacity=".35"/><path d="M${138 + i * 62} 275h24l-5 8h-14z" fill="${["#ee6a8a", "#ffc04d", "#f2784b", "#c96bd1"][i]}"/><path d="M${150 + i * 62} 263q5 6 0 11q-5-5 0-11z" fill="#fff1b0"/></g>`)}
      <g class="ls-swing"><path d="M318-300v456" stroke="#e0a021" stroke-width="2.500"/><circle cx="318" cy="200" r="62" fill="#ffcf6b" opacity=".2"/>${actor("den", 268, 152, 100)}</g>`,
    // Sen chèo xuồng trái cây qua rặng dừa
    sen: () => `<circle cx="232" cy="172" r="24" fill="#fff0b8"/><g class="ls-bank">${many(2, (k) => `<g transform="translate(${k * 400})"><path d="M0 238q100-22 200-6t200-6v24H0z" fill="#4f9f63"/>${[26, 120, 246, 344].map((x, i) => `<g transform="translate(${x} ${i % 2 ? 228 : 232})"><path d="M0 0q7-32 2-62" fill="none" stroke="#8a6039" stroke-width="5"/><path d="M2-62q-26-14-38 6 20-6 38-6zq26-14 38 6-20-6-38-6zq-10-26-32-20 20 4 32 20zq10-26 32-20-20 4-32 20zq-20 4-24 26 12-18 24-26zq20 4 24 26-12-18-24-26z" fill="#2f8050"/></g>`).join("")}</g>`)}</g>
      <rect y="244" width="400" height="56" fill="#5fb7b4"/><g class="ls-ripple" fill="none" stroke="#d9f5ef" stroke-width="3" stroke-linecap="round" opacity=".8">${many(10, (i) => `<path d="M${i * 56} ${262 + (i % 3) * 12}q9-5 18 0t18 0"/>`)}</g>
      <g transform="translate(14 0)"><g class="ls-boat">${actor("sen", 262, 160, 90)}<g><circle cx="222" cy="249" r="10" fill="#f6a623"/><circle cx="239" cy="246" r="11" fill="#e2483d"/><circle cx="230" cy="236" r="9" fill="#8bc34a"/><path d="M247 252q6-20 15-18-2 12-7 19z" fill="#ffd84d"/><circle cx="256" cy="251" r="8" fill="#9c5cc4"/></g>
        <path d="M186 250q16 30 46 30h98q34 0 52-34-20 10-44 10H226q-24 0-40-6z" fill="#8a5a33"/><path d="M196 260q12 6 30 6h112q18 0 32-6" fill="none" stroke="#b98250" stroke-width="3"/>
        <g class="ls-oar"><path d="M346 212l-28 74" stroke="#6b4526" stroke-width="5" stroke-linecap="round"/><path d="M320 276l-11 22 15-3 6-15z" fill="#b98250"/></g></g></g>
      <path d="M170 288q60-8 220 0v12H170z" fill="#4aa5a3" opacity=".55"/>`,
    // Lá đội đèn, rọi dọc hang cho nhũ đá và đom đóm sáng lên
    la: () => `<path d="M0 0h400v96q-16 44-26 6-12 74-28 4-12 40-24-4-12 92-28 2-14 52-28-2-14 30-26 2-16 84-32 0-12 40-26 0-16 62-32-2-14 30-30 2-18 50-34 0-60 20-86-4z" fill="#12332c"/>
      <g class="ls-cone"><path d="M318 190L96 118v128z" fill="#fff3b0" opacity=".34"/><path d="M318 190L110 146v76z" fill="#fff9d6" opacity=".4"/></g>
      ${[[150, 128, 44], [182, 146, 34], [214, 120, 60], [246, 140, 30]].map(([x, y, h], i) => `<path class="ls-stone" style="--i:${i}" d="M${x - 11} ${y}h22l-9 ${h}q-2 5-4 0z" fill="#e0f2c4"/>`).join("")}
      <path d="M0 272q50-20 90-10l16-38 16 36q40-10 62 2l14-30 16 32q80-12 186 2v36H0z" fill="#0d2621"/>
      ${many(8, (i) => `<circle class="ls-fly" style="--i:${i}" cx="${128 + (i * 53) % 190}" cy="${168 + (i * 37) % 84}" r="2.600" fill="#eaff8a"/>`)}
      <g class="ls-walk">${actor("la", 286, 160, 104)}<circle cx="333" cy="195" r="8" fill="#fffbe0"/></g>`,
  };

  const stage = Object.assign(document.createElement("div"), { className: "login-stage" }), wave = Object.assign(document.createElement("div"), { className: "login-wave" }), bar = Object.assign(document.createElement("div"), { className: "login-dots" });
  stage.setAttribute("aria-hidden", "true"); wave.setAttribute("aria-hidden", "true"); bar.setAttribute("role", "group"); bar.setAttribute("data-no-i18n", "");
  wave.innerHTML = `<svg viewBox="0 0 600 300" preserveAspectRatio="none"><path d="M70 0q-60 38-8 76t0 76-4 76 12 72h460q60-38 8-76t0-76 4-76-12-72z" fill="#bdeef0"/><path d="M96 0q-58 38-8 76t0 76-4 76 12 72h408q58-38 8-76t0-76 4-76-12-72z" fill="#35aab8"/><path d="M132 0q-54 38-8 76t0 76-4 76 12 72h336q54-38 8-76t0-76 4-76-12-72z" fill="#0b8496"/></svg>`;
  card.prepend(stage); card.append(wave, bar);

  let now = "song", timer = 0, talk = 0, moving = false, paused = reduced.matches, seen = true;
  const live = () => !auth.hidden && !document.hidden && seen;
  function buttons() {
    bar.setAttribute("aria-label", L(["Chọn nhân vật", "Choose a companion"]));
    bar.innerHTML = order.map((id) => `<button type="button" data-scene="${id}" aria-pressed="${id === now}" aria-label="${VN_GUIDES[id].name}: ${L(VN_GUIDES[id].kind)}" title="${VN_GUIDES[id].name}">${vnGuideArt(id, 22)}</button>`).join("") + `<button type="button" data-pause aria-label="${paused ? L(["Chạy chuyển cảnh", "Play scenes"]) : L(["Dừng chuyển cảnh", "Pause scenes"])}">${paused ? "▶" : "❚❚"}</button>`;
  }
  function say(id) {
    clearTimeout(talk); speech.textContent = "";
    talk = setTimeout(() => { if (now === id && live()) { speech.textContent = L(VN_GUIDES[id].login); talk = setTimeout(() => { speech.textContent = ""; }, 4300); } }, 350);
  }
  function draw(id) {
    now = id; stage.replaceChildren();
    if (id === "song") { delete card.dataset.scene; if (!reduced.matches) agent.dataset.agentPose = "sip"; setTimeout(() => { if (agent.dataset.agentPose === "sip") delete agent.dataset.agentPose; }, 1900); }
    else { card.dataset.scene = id; stage.innerHTML = `<svg viewBox="0 0 400 300" preserveAspectRatio="xMaxYMax slice">${SCENES[id]()}</svg>`; }
    card.toggleAttribute("data-still", paused); buttons(); say(id);
  }
  function next() { clearTimeout(timer); if (!paused && live()) timer = setTimeout(() => go(order[(order.indexOf(now) + 1) % order.length]), 6200); }
  // Con sóng che kín khung ở giữa đường, đúng lúc đó mới thay cảnh
  function go(id) {
    clearTimeout(timer); if (moving || !SCENES[id] && id !== "song") return;
    if (reduced.matches || !wave.animate) { draw(id); return next(); }
    moving = true; let swapped = false; const swap = () => { if (!swapped) { swapped = true; draw(id); } };
    const run = wave.animate([{ transform: "translateX(70%)" }, { transform: "translateX(-10%)", offset: .5 }, { transform: "translateX(-105%)" }], { duration: 1250, easing: "cubic-bezier(.45,.1,.5,.95)" });
    wave.classList.add("is-on"); setTimeout(swap, 600);
    const done = () => { swap(); wave.classList.remove("is-on"); moving = false; next(); };
    run.onfinish = done; run.oncancel = done;
  }
  bar.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if ("pause" in b.dataset) { paused = !paused; card.toggleAttribute("data-still", paused); buttons(); bar.querySelector("[data-pause]").focus(); return next(); }
    const id = b.dataset.scene; if (id === now) { draw(id); next(); } else go(id);
    setTimeout(() => { if (document.activeElement === document.body) bar.querySelector(`[data-scene="${id}"]`)?.focus({ preventScroll: true }); }, 700);
  });
  stage.addEventListener("click", () => { draw(now); next(); }); // chạm nhân vật: làm lại việc của mình
  auth.querySelector("#authForm").addEventListener("input", () => clearTimeout(timer)); // đang gõ thì giữ yên cảnh
  auth.querySelector("#authForm").addEventListener("focusout", next);
  document.addEventListener("visibilitychange", () => live() ? next() : clearTimeout(timer));
  document.addEventListener("song-lang", () => { buttons(); });
  if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { seen = e.isIntersecting; seen ? next() : clearTimeout(timer); }).observe(card);
  new MutationObserver(() => { if (auth.hidden) { clearTimeout(timer); clearTimeout(talk); stage.replaceChildren(); delete card.dataset.scene; now = "song"; } else { buttons(); next(); } }).observe(auth, { attributes: true, attributeFilter: ["hidden"] });
  buttons(); next();
  return { go, draw, order, get now() { return now; } };
})();
