/* SongVN: màn hình "Đi đâu". Người dùng nói muốn đi đâu → VNEngine tính → nhân vật hợp nơi đó hiện ra → SongTrip mở chuyến,
   và chuyến nào cũng có đủ sáu mục như chuyến Đà Nẵng. Chữ có sẵn hai thứ tiếng qua L(vi, en) nên khung này gắn data-no-i18n. */
const SongVN = (() => {
  const E = VNEngine, L = (vi, e) => typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi" ? e : vi;
  const box = () => $("#journey"), G = (id) => VN_GUIDES[id];
  const gname = (id) => G(id).name, gkind = (id) => L(...G(id).kind), ghi = (id) => L(...G(id).hi);
  const REGION = { bac: ["miền Bắc", "the north"], trung: ["miền Trung", "central Vietnam"], tay: ["Tây Nguyên", "the Central Highlands"], nam: ["miền Nam", "the south"] };
  const TAG = { yentinh: ["yên tĩnh", "quiet"], dongvui: ["đông vui", "lively"], langman: ["lãng mạn", "romantic"], giadinh: ["hợp gia đình", "family-friendly"], anuong: ["ăn ngon", "great food"], songao: ["cảnh chụp ảnh đẹp", "photogenic"], lanh: ["mát lạnh", "cool weather"], sanmay: ["săn mây", "cloud hunting"], leonui: ["leo núi", "hiking"], phuot: ["đường đèo để phượt", "mountain roads"], lan: ["lặn ngắm san hô", "snorkelling"], ruongbacthang: ["ruộng bậc thang", "rice terraces"], lichsu: ["lịch sử", "history"], tamlinh: ["đền chùa", "temples"], tietkiem: ["tiết kiệm", "budget-friendly"], caocap: ["nghỉ dưỡng cao cấp", "upscale stays"], cuoituan: ["vừa một cuối tuần", "weekend trip"], hoangso: ["hoang sơ", "off the beaten path"], hangdong: ["hang động", "caves"], chonoi: ["chợ nổi", "floating market"], thac: ["thác nước", "waterfalls"], ho: ["hồ đẹp", "lakes"], hoa: ["ngắm hoa", "flowers"], caphe: ["cà phê", "coffee"], caonguyen: ["cao nguyên", "highlands"], banlang: ["bản làng", "ethnic villages"], phoco: ["phố cổ", "old town"], mietvuon: ["vườn trái cây", "orchards"], muanuocnoi: ["mùa nước nổi", "flood season"], nuilua: ["núi lửa cổ", "ancient volcano"], muasam: ["mua sắm", "shopping"], maohiem: ["mạo hiểm", "adventure"], thu: ["xem thú rừng", "wildlife"] };
  const MODE = { bus: ["Xe khách hoặc xe riêng", "Coach or private car"], night: ["Xe giường nằm hoặc tàu", "Sleeper bus or train"], fly: ["Máy bay", "Flight"], flybus: ["Máy bay rồi đi xe tiếp", "Flight, then road transfer"], local: ["Đi lại trong vùng", "Local travel"] };
  const LEVEL = { save: ["Tiết kiệm", "Budget"], mid: ["Vừa phải", "Mid-range"], high: ["Thoải mái", "Comfort"] };
  const LINE = { go: ["Đi lại khứ hồi", "Return transport"], stay: ["Chỗ ở", "Stay"], food: ["Ăn uống", "Food"], fun: ["Vé và đi lại tại chỗ", "Tickets and local travel"], spare: ["Dự phòng", "Reserve"] };
  const mName = (m) => L("tháng " + m, ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1]);
  const goodMonths = (p) => { const s = new Set(p.months), runs = []; for (let m = 1; m <= 12; m++) if (s.has(m) && !s.has((m + 10) % 12 + 1)) { let e = m; while (s.has(e % 12 + 1) && e % 12 + 1 !== m) e = e % 12 + 1; runs.push([m, e]); } return runs.length ? runs.map(([a, b]) => a === b ? mName(a) : L(`tháng ${a}–${b}`, `${mName(a)}–${mName(b)}`)).join(L(" và ", " and ")) : L("quanh năm", "all year"); };
  const maps = (p, s = "") => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent((s ? s + ", " : "") + p.name + ", Việt Nam");
  const today = () => vietnamDay.format(new Date());
  let result = null, busy = 0, guideOpen = null, region = "", backTo = ""; // guideOpen, region: đang lọc lưới theo kiểu nơi đến, vùng

  /* ---------- trạng thái (chuyến đang mở và các chuyến khác do SongTrip giữ) ---------- */
  function labels() {
    document.querySelector('[data-tab="journey"] span').textContent = L("Đi đâu", "Where to");
    $("#goAnywhere").textContent = "🧭 " + (SongTrip.list().length > 1 ? L("Đổi chuyến", "Switch trip") : L("Đi nơi khác", "Other places"));
  }
  // Gọi khi vừa đăng nhập. Trả về true nếu chưa chọn nơi nào: mở "Đi đâu" trước.
  function start() {
    result = null; guideOpen = null; region = ""; backTo = ""; busy++;
    const p = P(), u = U();
    SongTrip.migrate();
    if (!p.trip && (p.onboarded || p.name || u.group)) p.trip = "danang"; // tài khoản cũ và người đã có nhóm
    SongTrip.apply(); labels(); refreshAll();
    setTimeout(() => SongPrefs.guideCss(), 2500); // tải sẵn lúc rảnh để lần đổi chuyến đầu không bị nháy màu
    if (p.trip) return false;
    show(); return true;
  }
  function show() { switchTab("journey"); if (box().classList.contains("active")) { render(); box().scrollTop = 0; } }
  // Đổi cả giao diện trong một nhịp: màu, nhân vật, nội dung sáu mục. Trình duyệt hỗ trợ thì mờ dần cho mượt.
  function swapView(fn) {
    if (!document.startViewTransition || window.__songFast || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) return fn();
    document.startViewTransition(fn);
  }
  // stay: người dùng đang ở mục nào thì sang chuyến mới vẫn ở mục đó
  function choose(id, q = null, { stay = false } = {}) {
    const to = E.byId(id); if (!to) return;
    const now = $(".panel.active")?.id, keep = stay && ["overview", "chat", "menu", "explore", "profile", "admin"].includes(now) ? now : null; result = null;
    if (P().trip === id && msgs.childElementCount) { if (keep === "chat") bot(L(`Bạn đang ở chuyến ${to.name} rồi nè.`, `You're already on the ${to.name} trip.`), menuChips()); return switchTab(keep || (P().onboarded ? "overview" : "chat")); }
    swapView(() => {
      const back = SongTrip.enter(id, q); labels();
      const quick = id !== "danang" && SongTrip.prefill();
      startTrip(keep, back);
      if (quick) bot(L(`Mình dùng lại thông tin bạn đã cho để tính quỹ: <b>${fmt(computePlan(U()).fund)}</b> một người. Chọn ngày đi ở Tổng quan, hoặc nhắn mình kiểu “đi 4 ngày”, “đi từ Sài Gòn” nhé.`, `I reused your details to estimate the fund: <b>${fmt(computePlan(U()).fund)}</b> per person. Pick dates on Overview, or just tell me “4 days” or “from Hanoi”.`), menuChips());
      else if (back && keep === "chat") { msgs.querySelectorAll("[data-back-line]").forEach((x) => x.remove()); bot(L(`Mình đây! Tiếp tục chuyến ${to.name} nhé.`, `I'm back! Let's continue with ${to.name}.`), menuChips()); msgs.lastElementChild?.setAttribute("data-back-line", ""); } // chỉ giữ một dòng, quay lại nhiều lần không chồng lên nhau
    });
  }
  // Bảng đổi chuyến: một chạm là sang chuyến khác
  function sheet() {
    if (SongTrip.list().length < 2) return show();
    let d = $("#tripSheet");
    if (!d) { d = Object.assign(document.createElement("dialog"), { id: "tripSheet" }); d.setAttribute("data-no-i18n", ""); document.body.append(d); d.addEventListener("click", (e) => { const b = e.target.closest("button"); if (e.target === d || b) d.close(); if (b?.dataset.open) choose(b.dataset.open, null, { stay: true }); if (b && "more" in b.dataset) show(); }); }
    d.setAttribute("aria-label", L("Đổi chuyến", "Switch trip"));
    d.innerHTML = `<h2>${L("Đổi chuyến", "Switch trip")}</h2><div class="vn-mine">${SongTrip.list().map(E.byId).filter(Boolean).map((p) => `<div><button type="button" data-open="${p.id}"${P().trip === p.id ? ' aria-current="true"' : ""}>${art(p.guide, 44)}<span><b>${p.name}</b><small>${gname(p.guide)}${P().trip === p.id ? " · " + L("đang mở", "open now") : ""}</small></span></button></div>`).join("")}</div><div class="vn-sheet-foot"><button type="button" class="vn-go" data-more>${L("Đi nơi khác", "Somewhere new")}</button><button type="button">${L("Đóng", "Close")}</button></div>`;
    d.showModal();
  }
  // Mã nhóm thuộc chuyến nào thì mở chuyến đó; không đè lên nhóm của chuyến khác
  async function forGroup(trip) {
    if (!E.byId(trip) || P().trip === trip) return;
    if (P().trip && SongTrip.touched()) throw Error(L(`Nhóm này đi ${E.byId(trip).name}. Bạn mở chuyến ${E.byId(trip).name} ở “Đi nơi khác” rồi nhập lại mã nhé.`, `This group is going to ${E.byId(trip).name}. Open that trip first, then enter the code again.`));
    SongTrip.enter(trip); labels(); if (!P().onboarded) startTrip();
  }

  /* ---------- ảnh Wikipedia: có thì dùng, không có thì giữ nền màu của nhân vật ---------- */
  const TITLE = { halong: "Vịnh Hạ Long", catba: "Quần đảo Cát Bà", coto: "Cô Tô (quần đảo)", danang: "Đà Nẵng", lyson: "Lý Sơn", sapa: "Sa Pa", hagiang: "Mã Pí Lèng", taxua: "Tà Xùa", caobang: "Thác Bản Giốc", tamdao: "Tam Đảo", maichau: "Mai Châu", dienbien: "Điện Biên Phủ", phanthiet: "Mũi Né", phanrang: "Ninh Thuận", phuquy: "Phú Quý (huyện)", namdu: "Quần đảo Nam Du", mangden: "Măng Đen", hoian: "Hội An", hcm: "Thành phố Hồ Chí Minh", ninhbinh: "Quần thể danh thắng Tràng An", phongnha: "Vườn quốc gia Phong Nha – Kẻ Bàng", babe: "Hồ Ba Bể", cucphuong: "Vườn quốc gia Cúc Phương", cattien: "Vườn quốc gia Cát Tiên", bachma: "Vườn quốc gia Bạch Mã", tiengiang: "Mỹ Tho", hue: "Huế", tayninh: "Núi Bà Đen" };
  const IMG_KEY = "song.vnimg", imgs = (() => { try { return JSON.parse(localStorage.getItem(IMG_KEY)) || {}; } catch { return {}; } })();
  const keep = () => { try { localStorage.setItem(IMG_KEY, JSON.stringify(imgs)); } catch {} };
  // Chỉ nhận bài có tọa độ gần nơi đến, để tên trùng ("Chùa Hang", "Hồ Tây") không ra ảnh nơi khác
  async function wiki(key, title, p, far) {
    if (Object.hasOwn(imgs, key)) return imgs[key];
    const r = await fetch("https://vi.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(title.replace(/ /g, "_")));
    if (!r.ok && r.status !== 404) return null;
    const d = r.ok ? await r.json() : null, s = d?.type === "standard" && d.originalimage?.width > d.originalimage?.height ? d.thumbnail?.source : "", c = d?.coordinates;
    const good = s && /^https:\/\/upload\.wikimedia\.org\//.test(s) && c && E.km(p, c) < far && !/\.svg|map|locat|ban_?do|flag|seal|logo|emblem|coat/i.test(E.norm(decodeURIComponent(s.split("/").pop())).replace(/ /g, "_"));
    const url = String(d?.content_urls?.desktop?.page || "");
    imgs[key] = good ? { s, u: url.startsWith("https://") ? url : "https://vi.wikipedia.org" } : null; keep(); return imgs[key];
  }
  /* Một đường cho mọi ảnh nơi đến: ảnh Commons đã chọn (VNInfo) → cỡ nhỏ hơn → Wikipedia → hình kiểu nơi đến trên nền màu.
     Ảnh nào cũng kèm tác giả · giấy phép và đường dẫn trang gốc. */
  const width = (el) => { const need = (el.clientWidth || 360) * Math.min(2, devicePixelRatio || 1) * .8; return [250, 330, 500, 960].find((w) => w >= need) || 1280; };
  const credit = (x) => ({ label: [x.by, x.license].filter(Boolean).join(" · "), url: x.page, about: x.about || "" });
  // Ảnh không chụp đúng mục (nơi gần đó, món cùng loại) thì ghi rõ ngay trên ảnh
  const aboutText = (a) => a === "Ảnh minh họa" ? L(a, "Illustrative photo") : L("Trong ảnh: ", "Photo: ") + a;
  const aboutHtml = (a) => a ? `<span class="vx-about" data-about="${esc(a)}" data-no-i18n data-keep>${esc(aboutText(a))}</span>` : "";
  const fallback = (key, guide, size) => vnKindArt(guide, size) + (/-f\d+$/.test(key) ? '<i aria-hidden="true">🍜</i>' : "");
  const put = (el, src, alt, credit) => new Promise((ok) => {
    const im = new Image(); im.alt = alt; im.loading = "lazy"; im.decoding = "async"; im.referrerPolicy = "no-referrer";
    im.onload = () => { el.classList.add("has-pic"); const c = el.querySelector("[data-credit]"); if (c) { c.hidden = false; c.textContent = credit.label; c.href = credit.url; c.setAttribute("aria-label", L("Nguồn ảnh: ", "Photo credit: ") + credit.label); } el.insertAdjacentHTML("beforeend", aboutHtml(credit.about)); ok(true); };
    im.onerror = () => { im.remove(); ok(false); }; im.src = src; el.prepend(im);
  });
  async function fill(el, key, p, alt, guess) {
    if (el.dataset.filled) return; el.dataset.filled = "1"; await VNInfo.load();
    for (const w of [...new Set([width(el), 330])]) { const x = VNInfo.photo(key, w); if (!x) break; if (await put(el, x.src, x.about ? aboutText(x.about) : alt, credit(x))) return; }
    const i = await guess().catch(() => null);
    if (i && await put(el, i.s, alt, { label: L("Ảnh: Wikipedia", "Photo: Wikipedia"), url: i.u })) return;
    if (!el.closest("#overview") && !el.querySelector(".vx-noart")) el.insertAdjacentHTML("afterbegin", `<span class="vx-noart" aria-hidden="true">${fallback(key, p.guide, 84)}</span>`);
  }
  const coverWiki = (p) => () => wiki(p.id, TITLE[p.id] || p.name, p, 120);
  const sightWiki = (p, i) => () => wiki(`vn-${p.id}-s${i}`, p.sights[i].replace(/ \(.*\)/, ""), p, 90);
  // Ảnh bìa vẽ lúc mục đang ẩn thì chưa biết bề rộng: đợi hiện ra mới chọn cỡ ảnh, không thì máy tính nhận bản 330px bị mờ
  function photo(p) { document.querySelectorAll(`[data-vn-photo="${p.id}"]`).forEach((el) => el.clientWidth || !seen ? fill(el, p.id, p, p.name, coverWiki(p)) : seen.observe(el)); }
  // Ảnh trong lưới và dải: data-pic="<nơi>" hoặc "<nơi>-s0", "<nơi>-f0"; chỉ bắt đầu khi sắp cuộn tới
  function startPic(el) {
    if (el.dataset.vnPhoto) { const p = E.byId(el.dataset.vnPhoto); return p && fill(el, p.id, p, p.name, coverWiki(p)); }
    const m = /^([a-z0-9]+)(?:-([sf])(\d+))?$/.exec(el.dataset.pic), p = m && E.byId(m[1]); if (!p) return;
    fill(el, el.dataset.pic, p, el.dataset.alt || "", !m[2] ? coverWiki(p) : m[2] === "s" ? sightWiki(p, +m[3]) : async () => null);
  }
  const seen = "IntersectionObserver" in window ? new IntersectionObserver((list) => { for (const x of list) if (x.isIntersecting) { seen.unobserve(x.target); startPic(x.target); } }, { rootMargin: "300px" }) : null;
  const pics = (root) => root.querySelectorAll("[data-pic]:not([data-filled])").forEach((el) => seen ? seen.observe(el) : startPic(el));
  const pic = (key, p, alt = "") => `<div class="vx-pic" data-pic="${key}" data-g="${p.guide}" data-alt="${esc(alt)}"><a data-credit hidden target="_blank" rel="noopener noreferrer"></a></div>`;
  async function itemPhoto(id) {
    const p = SongTrip.place(), it = CATALOG.find((x) => x.id === id);
    return p && it?.cat === "place" ? wiki(id, it.name.replace(/ \(.*\)/, ""), p, 90) : null; // món ăn không có tọa độ để đối chiếu nên không lấy ảnh Wikipedia
  }
  const cover = (p, body = "") => `<div class="vn-cover" data-vn-photo="${p.id}" data-g="${p.guide}">${body}<a data-credit hidden target="_blank" rel="noopener noreferrer"></a></div>`;
  /* ---------- Đi đâu ---------- */
  const art = (id, size) => `<span class="vn-char" data-g="${id}">${vnGuideArt(id, size)}</span>`;
  const samples = () => L(["Tôi ở Hà Nội, muốn đi biển 3 ngày", "Săn mây, chỗ nào yên tĩnh", "Cho tôi đi miền Tây", "Cuối tuần gần Sài Gòn"], ["A quiet beach in March", "Mountains and rice terraces", "Mekong floating markets", "Hoi An for 3 days"]);
  function pickHtml() {
    const mine = SongTrip.list().map(E.byId).filter(Boolean);
    return `<header class="vn-top"><h1>${L("Bạn muốn đi đâu?", "Where do you want to go?")}</h1><button type="button" class="vn-gear" data-go="settings" aria-label="${L("Cài đặt", "Settings")}">⚙️</button></header>
      <form class="vn-ask" id="vnFind"><input id="vnQuery" type="text" maxlength="200" autocomplete="off" enterkeyhint="search" aria-label="${L("Nơi muốn đến hoặc sở thích", "A place or what you like")}" placeholder="${L("Tên nơi, hoặc kiểu đi bạn thích", "A place, or what you like")}" value="${esc(result?.q?.text || "")}"><button type="submit">${L("Tìm", "Find")}</button></form>
      <div id="vnResult" aria-live="polite">${result ? resultHtml() : `<div class="vn-samples">${samples().map((s) => `<button type="button" data-say="${esc(s)}">${esc(s)}</button>`).join("")}</div>`}</div>
      ${typeof VoteApp !== "undefined" ? VoteApp.card() : ""}
      ${mine.length ? `<h2>${L("Chuyến của bạn", "Your trips")}</h2><div class="vn-mine">${mine.map((p) => `<div><button type="button" data-open="${p.id}">${art(p.guide, 44)}<span><b>${p.name}</b><small>${P().trip === p.id ? L("Đang mở", "Open now") : L("Mở chuyến này", "Open trip")}</small></span></button>${p.id === "danang" ? "" : `<button type="button" class="vn-drop" data-drop="${p.id}" aria-label="${L("Xóa chuyến", "Delete trip")} ${p.name}">×</button>`}</div>`).join("")}</div>` : ""}
      <h2 id="vnAll">${L(`${VN_PLACES.length} nơi ở Việt Nam, chọn theo ảnh`, `${VN_PLACES.length} places in Vietnam, in pictures`)}</h2>
      <div class="vn-guides" role="group" aria-label="${L("Lọc theo kiểu nơi đến", "Filter by type of place")}">${Object.keys(VN_GUIDES).map((id) => `<button type="button" data-guide="${id}" data-g="${id}" aria-pressed="${guideOpen === id}">${vnKindArt(id, 44)}<b>${up1(gkind(id))}</b></button>`).join("")}</div>
      <div class="vx-regions" role="group" aria-label="${L("Lọc theo vùng miền", "Filter by region")}">${["", ...Object.keys(REGION)].map((r) => `<button type="button" data-region="${r}" aria-pressed="${region === r}">${r ? up1(L(REGION[r][0], REGION[r][1].replace("the ", ""))) : L("Cả nước", "All Vietnam")}</button>`).join("")}</div>
      <p class="vx-count" role="status"></p>
      <div class="vx-places">${VN_PLACES.map(placeCard).join("")}</div>`;
  }
  // Một dòng giới thiệu: của VNInfo khi đã tải, chưa có thì ghép từ đặc điểm trong danh mục
  const line = (p) => { const i = VNInfo.place(p.id); return i?.intro ? `<span lang="${i.lang}">${esc(i.intro)}</span>` : esc(up1(p.tags.filter((t) => TAG[t]).slice(0, 3).map((t) => L(...TAG[t])).join(", "))); };
  const placeCard = (p) => `<article class="vx-place" data-at="${p.id}" data-g="${p.guide}">${pic(p.id, p)}<div><button type="button" data-see="${p.id}" lang="vi">${p.name}</button><small class="vx-who">${up1(gkind(p.guide))}</small><p class="vx-line">${line(p)}</p><small class="vx-month">📅 <span class="vx-months">${goodMonths(p).replace(L(" và ", " and "), L(" và ", " and ") + '</span> <span class="vx-months">')}</span></small></div></article>`;
  // Lọc ngay trên lưới có sẵn, không vẽ lại nên ảnh không nháy
  function filter() {
    let n = 0; const el = box(); if (!el.querySelector(".vx-places")) return;
    for (const c of el.querySelectorAll(".vx-place")) { const p = E.byId(c.dataset.at), on = (!guideOpen || p.guide === guideOpen) && (!region || p.region === region); c.hidden = !on; n += on; }
    for (const b of el.querySelectorAll("[data-guide]")) b.setAttribute("aria-pressed", b.dataset.guide === guideOpen);
    for (const b of el.querySelectorAll("[data-region]")) b.setAttribute("aria-pressed", b.dataset.region === region);
    el.querySelector(".vx-count").textContent = guideOpen || region ? n ? L(`${n} nơi${guideOpen ? " · " + gkind(guideOpen) : ""}`, `${n} place${n > 1 ? "s" : ""}${guideOpen ? " · " + gkind(guideOpen) : ""}`) : L(`Vùng này chưa có nơi nào kiểu ${gkind(guideOpen)}. Bạn thử vùng khác nhé.`, `No ${gkind(guideOpen)} in this region yet. Try another one.`) : "";
  }
  // Phần xem trước một nơi: giới thiệu, điểm chơi, món ăn. Cập nhật tại chỗ khi dữ liệu tải xong.
  function moreHtml(p) {
    const i = VNInfo.place(p.id), strip = (title, names, t) => `<h3>${title}</h3><ul class="vx-strip" tabindex="0" aria-label="${title}">${names.map((n, k) => { const key = `${p.id}-${t}${k}`, x = SongExplore.price(key); return `<li>${pic(key, p, n)}<b lang="vi">${esc(n)}</b>${x.tone === "none" ? "" : `<small>${x.text}${x.note ? ` (${x.note})` : ""}</small>`}</li>`; }).join("")}</ul>`;
    return `${i?.intro ? `<p lang="${i.lang}">${esc(i.intro)}</p>` : ""}${strip("📍 " + L("Chơi gì", "Things to see"), p.sights, "s")}${strip("🍜 " + L("Ăn gì", "What to eat"), p.foods, "f")}`;
  }
  const dateVn = (s) => `${+s.slice(8)}/${+s.slice(5, 7)}/${s.slice(0, 4)}`;
  function reasons(r) {
    const p = r.place, q = r.q, out = [], o = q.from && E.travel(p, q.from);
    if (r.type === "exact") out.push(L(`Bạn đã chọn ${p.name}, chuyên môn của ${gname(p.guide)}.`, `You picked ${p.name}, which is ${gname(p.guide)}'s specialty.`));
    if (r.why.includes("kind") && r.type !== "exact") out.push(L(`Đúng kiểu ${gkind(p.guide)} bạn muốn.`, `Matches what you asked for: ${gkind(p.guide)}.`));
    if (r.hit.length) out.push(L("Có điều bạn thích: ", "Has what you like: ") + r.hit.map((t) => L(...TAG[t])).join(", ") + ".");
    if (r.why.includes("region") && r.type !== "exact") out.push(L(`Nằm ở ${REGION[p.region][0]}.`, `Located in ${REGION[p.region][1]}.`));
    if (q.month) out.push(p.months.includes(q.month) ? L(`${up1(mName(q.month))} là mùa đẹp.`, `${mName(q.month)} is a good time to go.`) : L(`Lưu ý: ${mName(q.month)} không phải mùa đẹp nhất. Nên đi ${goodMonths(p)}.`, `Note: ${mName(q.month)} isn't the best time. Better in ${goodMonths(p)}.`));
    else out.push(L(`Mùa đẹp: ${goodMonths(p)}.`, `Best time: ${goodMonths(p)}.`));
    if (o && !o.same) out.push(L(`Cách ${o.from} khoảng ${o.road} km (ước tính). ${MODE[o.mode][0]}${o.boat ? ", thêm tàu ra đảo" : ""}.`, `About ${o.road} km from ${o.from} (estimate). ${MODE[o.mode][1]}${o.boat ? ", plus a boat" : ""}.`));
    if (q.budget) { const c = E.cost(p, { days: q.days || 3, from: q.from }).total; out.push(c <= q.budget ? L(`Ước tính ${fmt(c)} một người, trong mức ${fmt(q.budget)}.`, `Estimated ${fmt(c)} per person, within ${fmt(q.budget)}.`) : L(`Ước tính ${fmt(c)} một người, cao hơn mức ${fmt(q.budget)}.`, `Estimated ${fmt(c)} per person, above ${fmt(q.budget)}.`)); }
    return out;
  }
  function resultHtml() {
    const r = result, p = r.place;
    if (r.type === "none") return `<div class="vn-none"><b>${L("Mình chưa nhận ra nơi này.", "I don't recognise that place yet.")}</b><p>${L(`Danh mục hiện có ${VN_PLACES.length} nơi ở Việt Nam. Bạn thử tên tỉnh, hoặc tả kiểu nơi muốn đến như biển, núi, yên tĩnh. Cũng có thể chọn kiểu nơi đến bên dưới.`, `I know ${VN_PLACES.length} places in Vietnam. Try a province name, describe what you like (beach, mountains, quiet), or pick a type of place below.`)}</p></div>`;
    return `<article class="vn-reveal" data-g="${p.guide}">
      ${backTo ? `<button type="button" class="vx-back" data-back>‹ ${L("Về danh sách", "Back to all places")}</button>` : ""}
      <div class="vn-stage">${vnGuideArt(p.guide, 132)}<p class="vn-say"><b>${gname(p.guide)}</b>${esc(ghi(p.guide))}</p></div>
      ${cover(p, `<h2>${p.name}</h2>`)}
      <ul>${reasons(r).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      <div class="vx-more" data-more="${p.id}">${moreHtml(p)}</div>
      <button type="button" class="vn-go" data-choose="${p.id}">${L(`Đi ${p.name} với ${gname(p.guide)}`, `Plan ${p.name} with ${gname(p.guide)}`)}</button>
      ${r.alt.length ? `<p class="vn-alt">${r.type === "exact" ? L("Nơi khác gần đó hoặc bạn có nhắc:", "Nearby, or also mentioned:") : L("Cũng hợp:", "Also a good fit:")}</p><div class="vn-alts">${r.alt.map((a) => `<button type="button" data-see="${a.id}">${vnKindArt(a.guide, 22)}${a.name}</button>`).join("")}</div>` : ""}</article>`;
  }
  // Tính xong mới gọi nhân vật ra. Phép tính chạy tức thì; đoạn chờ ngắn để người dùng kịp thấy sáu kiểu nơi đến, rồi chỉ nhân vật của nơi được chọn bước ra.
  async function find(text, known = null) {
    const r = known || E.find(text), id = ++busy, fast = window.__songFast || matchMedia("(prefers-reduced-motion: reduce)").matches;
    result = null; backTo = known ? backTo : ""; if (!box().classList.contains("active")) show(); else render();
    box().scrollTop = 0; const out = $("#vnResult"); $("#vnQuery").value = r.q.text || text;
    if (!fast && !known) { // bấm thẳng vào một nơi thì mở ngay
      out.innerHTML = `<div class="vn-calc"><div class="vn-orbit">${Object.keys(VN_GUIDES).map((g, i) => `<i style="--i:${i}">${vnKindArt(g, 42)}</i>`).join("")}</div><p>${L(`Đang so ${VN_PLACES.length} nơi…`, `Comparing ${VN_PLACES.length} places…`)}</p></div>`;
      await new Promise((ok) => setTimeout(ok, 750)); if (id !== busy || !out.isConnected) return;
      if (r.place) { out.querySelector("p").textContent = L(`Gọi ${gname(r.place.guide)}…`, `Calling ${gname(r.place.guide)}…`); { const el = out.querySelectorAll("i")[Object.keys(VN_GUIDES).indexOf(r.place.guide)]; el.innerHTML = vnGuideArt(r.place.guide, 46); el.classList.add("is-picked"); } await new Promise((ok) => setTimeout(ok, 550)); if (id !== busy || !out.isConnected) return; }
    }
    result = r; render(); if (r.place) photo(r.place);
  }
  const see = (id) => { const q = { ...(result?.q || E.parse("")), named: [id] }, r = E.find({ ...q, skip: [] }); r.q = { ...q, text: E.byId(id).name }; find(E.byId(id).name, r); };

  const WANT = / (muon|thich|dinh|du dinh|tinh|len ke hoach|lap ke hoach|tu van|doi sang|chuyen sang|want|would like|plan|planning) (?:\w+ ){0,4}?(di|du lich|den|toi|tham|ghe|choi|go|visit|travel|trip) /;
  function render() {
    const el = box(); if (!U() || !el) return;
    el.innerHTML = pickHtml(); if (result?.place) photo(result.place); filter(); pics(el); VNInfo.load();
  }

  /* ---------- sự kiện ---------- */
  const el = box();
  el.addEventListener("submit", (e) => { e.preventDefault(); const v = $("#vnQuery").value.trim(); if (v) { document.activeElement?.blur(); find(v); } });
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b || b.type === "submit") return; const d = b.dataset;
    if (d.go) return switchTab(d.go);
    if (d.say) return find(d.say);
    if (d.see) { if (b.closest(".vx-place")) backTo = d.see; return see(d.see); }
    if ("back" in d) { const c = `.vx-place [data-see="${backTo}"]`; backTo = ""; result = null; render(); const card = box().querySelector(c); card?.closest(".vx-place").scrollIntoView({ block: "center" }); return card?.focus({ preventScroll: true }); } // thẻ ngoài màn hình có chiều cao tạm nên tìm theo thẻ, không theo số điểm cuộn
    if ("region" in d) { region = d.region; return filter(); }
    if (d.open) return choose(d.open);
    if (d.choose) return choose(d.choose, result?.q);
    if (d.guide) { guideOpen = guideOpen === d.guide ? null : d.guide; return filter(); }
    if (d.drop) { const p = E.byId(d.drop); if (confirm(L(`Xóa chuyến ${p.name}, gồm cả quỹ đã ghi?`, `Delete the ${p.name} trip, including its fund?`))) { SongTrip.drop(d.drop); labels(); show(); } }
  });
  document.querySelector('[data-tab="journey"]').addEventListener("click", show);
  $("#goAnywhere").addEventListener("click", sheet);
  document.addEventListener("song-lang", () => { if (U()) { labels(); if (box().classList.contains("active")) render(); } });

  document.addEventListener("song-info", () => {
    const el = box(); if (!U() || !el.classList.contains("active")) return;
    for (const c of el.querySelectorAll(".vx-place")) c.querySelector(".vx-line").innerHTML = line(E.byId(c.dataset.at));
    const m = el.querySelector("[data-more]"); if (m) { m.innerHTML = moreHtml(E.byId(m.dataset.more)); pics(m); }
  });

  // Từ khung chat Đà Nẵng: "mình muốn đi Sa Pa" → gọi đúng nhân vật. Hội An, Huế, Bạch Mã vẫn là điểm đi trong ngày của chuyến Đà Nẵng.
  function fromChat(text) {
    if (!P().onboarded || String(text).startsWith("__") || !WANT.test(" " + E.norm(text) + " ")) return false;
    const r = E.find(text), here = P().trip, near = here === "danang" ? ["danang", "hoian", "hue", "bachma"] : [here]; if (r.type !== "exact" || r.q.named.some((id) => near.includes(id))) return false;
    choose(r.place.id, r.q, { stay: true }); return true; // nói muốn đi là chuyển luôn; chuyến cũ vẫn giữ, đổi lại bằng một chạm
  }
  return { sheet, start, show, find, choose, fromChat, forGroup, photo, itemPhoto, width, credit, aboutText, aboutHtml, fallback, goodMonths, get result() { return result; } };
})();
