/* Ảnh bìa Tổng quan: ảnh thật của nơi đến (kho ảnh đã duyệt ở vn-photos.js), đổi lần lượt từng thắng cảnh, mỗi ảnh phóng và trượt chậm.
   Chỉ lấy ảnh chụp đúng nơi: ảnh "nơi gần đó" hay "minh họa" bị bỏ qua. Luôn ghi tên nơi trong ảnh, tác giả và giấy phép.
   Máy yếu (khung hình chậm khi ảnh đang trượt): ảnh thôi trượt, chỉ còn đổi ảnh.
   Chưa có ảnh hoặc mất mạng: nền màu của nhân vật, không thay bằng ảnh vẽ. */
const OvPhotos = (() => {
  const STAY = 8500, MAX = 6, L = (vi, en) => typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi" ? en : vi;
  let box, shots = [], at = -1, timer, on = false, turn = 0;

  async function list(p, w) {
    await VNInfo.load(); const out = [], seen = new Set();
    for (const key of [p.id, ...p.sights.map((_, i) => `${p.id}-s${i}`)]) {
      const x = VNInfo.photo(key, w); if (!x || x.about) continue;
      const old = seen.has(x.page), name = p.sights[+key.split("-s")[1]];
      if (old) { const first = out.find((y) => y.page === x.page); if (first && !first.sight) first.sight = name; continue; } // ảnh bìa trùng ảnh một thắng cảnh: lấy tên thắng cảnh
      seen.add(x.page); out.push({ ...x, sight: name || "", small: VNInfo.photo(key, 500).src });
    }
    return out.slice(0, MAX);
  }
  const load = (src) => new Promise((ok) => { const im = new Image(); im.alt = ""; im.decoding = "async"; im.referrerPolicy = "no-referrer"; im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
  const next = () => { clearTimeout(timer); if (on && shots.length > 1) timer = setTimeout(() => show(at + 1), STAY); };

  // Đo nhịp khung hình trong lúc ảnh trượt: quá nửa số khung chậm hơn 34 ms thì coi là máy yếu
  let slow = false, probing = false;
  function probe() {
    if (slow || probing || !on) return; probing = true; let last = 0, gaps = [];
    const step = (t) => { if (last) gaps.push(t - last); last = t; if (on && gaps.length < 45) return requestAnimationFrame(step); probing = false; if (gaps.length < 45) return;
      slow = gaps.sort((a, b) => a - b)[22] > 34; box?.toggleAttribute("data-calm", slow); };
    setTimeout(() => requestAnimationFrame(step), 1500);
  }

  async function show(i) {
    clearTimeout(timer); const host = box, mine = ++turn; if (!shots.length) return;
    const n = (i + shots.length) % shots.length, x = shots[n], im = await load(x.src) || (x.small !== x.src ? await load(x.small) : null);
    if (host !== box || mine !== turn) return; // đã đổi chuyến hoặc bấm ảnh khác
    if (!im) { shots.splice(n, 1); return show(n); } // ảnh hỏng thì bỏ, thử ảnh kế
    const old = [...host.querySelectorAll(".ov-photo")], el = document.createElement("div"); el.className = `ov-photo kb${n % 4}`; el.append(im); host.querySelector(".ov-reel").append(el); at = n;
    for (const o of old) { o.classList.add("is-old"); setTimeout(() => o.remove(), 1300); }
    host.classList.add("has-pic"); label(); next(); probe();
  }
  function label() {
    const x = shots[at], cap = box?.querySelector(".ov-shot"); if (!x || !cap) return; cap.hidden = false;
    const a = cap.querySelector("a"), name = x.sight || box.dataset.name; cap.querySelector("b").textContent = "📍 " + name;
    a.href = x.page; a.textContent = L("Ảnh: ", "Photo: ") + [x.by, x.license].filter(Boolean).join(" · ");
    const b = cap.querySelector("button"); b.hidden = shots.length < 2; b.setAttribute("aria-label", L("Ảnh khác", "Next photo"));
  }
  function mount(el, id) {
    clearTimeout(timer); turn++; box = el; shots = []; at = -1; on = false; const p = VNEngine.byId(id); if (!p) return;
    el.dataset.name = p.name; el.toggleAttribute("data-calm", slow); el.innerHTML = '<div class="ov-reel"></div><div class="ov-shot" hidden><b></b><a target="_blank" rel="noopener noreferrer"></a><button type="button">›</button></div>';
    el.querySelector("button").onclick = () => show(at + 1);
    const w = Math.max(el.clientWidth || innerWidth, 400) * Math.min(2, devicePixelRatio || 1) > 1000 ? 1280 : 960;
    list(p, w).then((x) => { if (box !== el) return; shots = navigator.connection?.saveData ? x.slice(0, 1) : x; return show(0); }).catch(() => {});
  }
  // Khuất màn hình, ẩn tab hoặc giảm chuyển động: ảnh đứng yên, không đổi
  function run(card, go) { if (on === go) return; on = go; box?.toggleAttribute("data-live", go); if (go) { next(); probe(); } else clearTimeout(timer); }
  document.addEventListener("song-lang", label);
  return { mount, run };
})();
