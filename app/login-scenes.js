/* Màn hình đăng nhập: con sóng quét ngang để tự chuyển cảnh, mỗi nhân vật làm một việc đúng vai của mình trên video thật của vùng đó.
   Hình vẽ và video nằm ở login-cast.js; tên, lời thoại lấy từ system.js (VN_GUIDES[..].login). Sóng dùng cảnh biển Đà Nẵng có sẵn.
   Máy nhớ đăng nhập và đã có chuyến thì chỉ hiện nhân vật của chuyến đó, không chuyển cảnh.
   Chỉ cảnh đang xem được dựng, chỉ video của cảnh đang xem và cảnh kế tiếp được tải. Video hỏng hay mạng yếu thì cảnh vẽ vẫn đứng nguyên. */
const LoginScenes = (() => {
  const auth = document.getElementById("auth"), card = auth.querySelector(".postcard"), agent = document.getElementById("authMascot"), speech = document.getElementById("loginAgentSpeech");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)"), mine = (() => { try { return Object.keys(VN_GUIDES).find((g) => g === localStorage.getItem("song.guide")); } catch {} })(), order = mine ? [mine] : Object.keys(VN_GUIDES), CDN = "https://cdn.pixabay.com/video/";
  const L = (pair) => pair[typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi" ? 1 : 0];
  const make = (tag, className) => Object.assign(document.createElement(tag), { className });
  const stage = make("div", "login-stage"), wave = make("div", "login-wave"), credit = make("a", "login-credit");
  stage.setAttribute("aria-hidden", "true"); wave.setAttribute("aria-hidden", "true"); credit.setAttribute("data-no-i18n", ""); credit.target = "_blank"; credit.rel = "noopener noreferrer"; credit.hidden = true;
  wave.innerHTML = `<svg viewBox="0 0 600 300" preserveAspectRatio="none"><path d="M70 0q-60 38-8 76t0 76-4 76 12 72h460q60-38 8-76t0-76 4-76-12-72z" fill="#bdeef0"/><path d="M96 0q-58 38-8 76t0 76-4 76 12 72h408q58-38 8-76t0-76 4-76-12-72z" fill="#35aab8"/><path d="M132 0q-54 38-8 76t0 76-4 76 12 72h336q54-38 8-76t0-76 4-76-12-72z" fill="#0b8496"/></svg>`;
  card.prepend(stage); card.append(wave, credit);
  agent.querySelector(".login-agent-art")?.insertAdjacentHTML("beforeend", LoginCast.beach());

  let now = "song", timer = 0, talk = 0, pose = 0, moving = false, seen = true;
  const live = () => !auth.hidden && !document.hidden && seen;
  const after = (id) => order[(order.indexOf(id) + 1) % order.length];

  /* ---- video thật ---- */
  const clips = new Map(), failed = new Set();
  const thrifty = () => { const c = navigator.connection; return reduced.matches || Boolean(c && (c.saveData || /2g/.test(c.effectiveType || ""))); };
  function clip(id) {
    const from = LoginCast[id]?.clip; if (!from || failed.has(id) || thrifty()) return null;
    if (clips.has(id)) return clips.get(id);
    const v = make("video", "login-clip"), sizes = /* tiny của các clip này đã là 1280×720 */ ["tiny", "small", "medium"];
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "auto", disablePictureInPicture: true }); v.setAttribute("muted", ""); v.tabIndex = -1;
    const load = () => { const size = sizes.shift(); if (size) v.src = `${CDN}${from.src}_${size}.mp4`; else { failed.add(id); clips.delete(id); v.remove(); } };
    v.addEventListener("error", () => { if (clips.get(id) === v) { load(); if (v.parentNode === stage) playing(); } }); // đổi địa chỉ làm video dừng, phải gọi phát lại
    v.addEventListener("playing", () => show(id, v)); clips.set(id, v); load(); return v;
  }
  function keep(ids) { for (const [id, v] of clips) if (!ids.includes(id)) { clips.delete(id); v.pause(); v.removeAttribute("src"); v.load(); v.remove(); } }
  function show(id, v) {
    if (now !== id || v.parentNode !== stage || "video" in card.dataset) return;
    card.dataset.video = ""; const from = LoginCast[id].clip;
    credit.textContent = L(from.at); credit.title = `Video: ${from.by}, Pixabay`; credit.href = `https://pixabay.com/videos/${from.page}/`; credit.hidden = false;
    setTimeout(() => { if (now === id && v.isConnected) stage.querySelector(".ls-back")?.remove(); }, 700); // video đã che kín: thôi vẽ cảnh sau
  }
  function playing() { const v = stage.querySelector("video"); if (v) live() ? v.play().catch(() => {}) : v.pause(); }

  function say(id) {
    clearTimeout(talk); speech.textContent = "";
    talk = setTimeout(() => { if (now === id && live()) { speech.textContent = L(VN_GUIDES[id].login); talk = setTimeout(() => { speech.textContent = ""; }, 4300); } }, 350);
  }
  function act(name, ms, then) { clearTimeout(pose); agent.dataset.agentPose = name; pose = setTimeout(() => { if (agent.dataset.agentPose === name) delete agent.dataset.agentPose; then?.(); }, ms); }
  const svg = (name, art) => `<svg class="${name}" viewBox="0 0 400 300" preserveAspectRatio="xMaxYMax slice">${art}</svg>`;
  function draw(id) {
    now = id; stage.replaceChildren(); delete card.dataset.video; credit.hidden = true; clearTimeout(pose); delete agent.dataset.agentPose;
    if (id === "song") { delete card.dataset.scene; if (!reduced.matches) act("sip", 1900, () => { if (now === "song" && live()) act("greet", 3600); }); }
    else {
      card.dataset.scene = id; stage.innerHTML = svg("ls-back", LoginCast[id].back()) + svg("ls-front", LoginCast[id].front());
      const v = clip(id); if (v) { stage.querySelector(".ls-front").before(v); playing(); }
    }
    keep([id, after(id)]); say(id);
  }
  function next() { clearTimeout(timer); if (order.length > 1 && !reduced.matches && live()) timer = setTimeout(() => go(after(now)), 7000); }
  // Con sóng che kín khung ở giữa đường, đúng lúc đó mới thay cảnh
  function go(id) {
    clearTimeout(timer); if (moving || !LoginCast[id] || !order.includes(id)) return;
    if (reduced.matches || !wave.animate) { draw(id); return next(); }
    moving = true; let swapped = false; const swap = () => { if (!swapped) { swapped = true; draw(id); } };
    const run = wave.animate([{ transform: "translateX(70%)" }, { transform: "translateX(-10%)", offset: .5 }, { transform: "translateX(-105%)" }], { duration: 1250, easing: "cubic-bezier(.45,.1,.5,.95)" });
    wave.classList.add("is-on"); setTimeout(swap, 600);
    const done = () => { swap(); wave.classList.remove("is-on"); moving = false; clip(after(id)); next(); }; // tải trước video cảnh kế tiếp
    run.onfinish = done; run.oncancel = done;
  }
  function wake() { playing(); live() ? next() : clearTimeout(timer); }
  stage.addEventListener("click", () => { draw(now); next(); }); // chạm nhân vật: làm lại việc của mình
  auth.querySelector("#authForm").addEventListener("input", () => clearTimeout(timer)); // đang gõ thì giữ yên cảnh
  auth.querySelector("#authForm").addEventListener("focusout", next);
  document.addEventListener("visibilitychange", wake);
  if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(card);
  new MutationObserver(() => {
    if (auth.hidden) { clearTimeout(timer); clearTimeout(talk); clearTimeout(pose); keep([]); stage.replaceChildren(); delete card.dataset.scene; delete card.dataset.video; credit.hidden = true; now = "song"; }
    else next();
  }).observe(auth, { attributes: true, attributeFilter: ["hidden"] });
  if (mine && mine !== "song") draw(mine);
  next(); setTimeout(() => { if (live()) clip(after(now)); }, 2500);
  return { go, draw: (id) => { draw(id); next(); }, order, get now() { return now; } };
})();
