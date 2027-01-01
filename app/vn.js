/* SongVN: đi đâu cũng được ở Việt Nam. Người dùng nói muốn đi đâu → VNEngine tính → nhân vật hợp nơi đó hiện ra tư vấn.
   Đà Nẵng vẫn là app đầy đủ cũ (quỹ nhóm, thực đơn, khách sạn). Nơi khác có: chuyến đi, chi phí và quỹ riêng, hỏi nhân vật.
   Lưu trong hồ sơ: P().trip = nơi đang mở ("danang" hoặc mã nơi đến), P().trips = { mã: {start, days, people, level, from, edits, paid, chat} }.
   Chữ có sẵn hai thứ tiếng qua L(vi, en) nên khung này gắn data-no-i18n. */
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
  let view = "pick", result = null, busy = 0, guideOpen = null, started = false, asking = null;

  /* ---------- trạng thái ---------- */
  const trips = () => (P().trips ||= {});
  const current = () => { const p = E.byId(P().trip); return p && p.id !== "danang" && trips()[p.id] ? p : null; };
  const isDaNang = () => P().trip === "danang";
  const T = () => trips()[P().trip];
  function mode() {
    const app = $(".app"), p = current();
    app.dataset.trip = isDaNang() ? "danang" : p ? "vn" : "none";
    document.querySelectorAll("[data-vn]").forEach((b) => { b.hidden = !p; });
    const ask = document.querySelector('[data-vn="ask"] span'); if (p && ask) ask.textContent = L("Hỏi ", "Ask ") + gname(p.guide);
    for (const [k, t] of [["home", L("Chuyến đi", "Trip")], ["cost", L("Chi phí", "Costs")]]) { const el = document.querySelector(`[data-vn="${k}"] span`); if (el) el.textContent = t; }
    document.querySelector('[data-tab="journey"] span').textContent = L("Đi đâu", "Where to");
    $("#goAnywhere").textContent = "🧭 " + L("Đi nơi khác", "Other places");
  }
  // Gọi khi vừa đăng nhập. Trả về true nếu SongVN nhận màn hình đầu tiên.
  function start() {
    started = false; result = null; guideOpen = null; asking = null; busy++;
    const p = P(), u = U();
    if (!p.trip && (p.onboarded || p.name || u.group)) p.trip = "danang"; // tài khoản cũ và người vào bằng mã nhóm
    if (p.trip && !isDaNang() && !current()) p.trip = null;
    mode();
    if (isDaNang()) { started = true; return false; }
    show(current() ? "home" : "pick"); return true;
  }
  function show(v) {
    view = v === "pick" || current() ? v : "pick";
    switchTab("journey");
    if (!box().classList.contains("active")) return; // hết hạn dùng thử: bị đưa về Cài đặt
    const key = view === "pick" ? '[data-tab="journey"]' : `[data-vn="${view}"]`, tab = document.querySelector(".tabs " + key);
    document.querySelectorAll(".tab.active").forEach((t) => { t.classList.remove("active"); t.removeAttribute("aria-current"); });
    tab.classList.add("active"); tab.setAttribute("aria-current", "page");
    render(); box().scrollTop = 0;
  }
  function choose(id, q = null) {
    const p = E.byId(id); if (!p) return;
    if (id === "danang") {
      P().trip = "danang"; saveDb(); mode(); result = null;
      if (started) return switchTab(P().onboarded ? "overview" : "chat");
      started = true; return startDaNang();
    }
    const old = trips()[id], t = old || (trips()[id] = { start: "", days: 3, people: 1, level: "mid", from: null, edits: {}, paid: [], chat: [] });
    if (q) { if (q.days) t.days = q.days; if (q.people) t.people = q.people; if (q.from) t.from = q.from; if (q.month && !t.start) t.month = q.month; }
    if (!t.from) t.from = Object.values(trips()).find((x) => x.from)?.from || null;
    P().trip = id; result = null; saveDb(); mode(); show("home");
  }

  /* ---------- ảnh Wikipedia: có thì dùng, không có thì giữ nền màu của nhân vật ---------- */
  const TITLE = { halong: "Vịnh Hạ Long", catba: "Quần đảo Cát Bà", coto: "Cô Tô (quần đảo)", danang: "Đà Nẵng", lyson: "Lý Sơn", sapa: "Sa Pa", hagiang: "Mã Pí Lèng", taxua: "Tà Xùa", caobang: "Thác Bản Giốc", tamdao: "Tam Đảo", maichau: "Mai Châu", dienbien: "Điện Biên Phủ", phanthiet: "Mũi Né", phanrang: "Ninh Thuận", phuquy: "Phú Quý (huyện)", namdu: "Quần đảo Nam Du", mangden: "Măng Đen", hoian: "Hội An", hcm: "Thành phố Hồ Chí Minh", ninhbinh: "Quần thể danh thắng Tràng An", phongnha: "Vườn quốc gia Phong Nha – Kẻ Bàng", babe: "Hồ Ba Bể", cucphuong: "Vườn quốc gia Cúc Phương", cattien: "Vườn quốc gia Cát Tiên", bachma: "Vườn quốc gia Bạch Mã", tiengiang: "Mỹ Tho", hue: "Huế", tayninh: "Núi Bà Đen" };
  const IMG_KEY = "song.vnimg", imgs = (() => { try { return JSON.parse(localStorage.getItem(IMG_KEY)) || {}; } catch { return {}; } })();
  async function photo(p) {
    const put = () => { const i = imgs[p.id]; document.querySelectorAll(`[data-vn-photo="${p.id}"]`).forEach((el) => { if (!i || el.querySelector("img")) return; const im = new Image(); im.alt = p.name; im.decoding = "async"; im.onerror = () => im.remove(); im.src = i.s; el.prepend(im); const c = el.querySelector("[data-credit]"); if (c) { c.hidden = false; c.href = i.u; } }); };
    if (imgs[p.id]) return put();
    try {
      const r = await fetch("https://vi.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent((TITLE[p.id] || p.name).replace(/ /g, "_")));
      const d = r.ok ? await r.json() : null, s = d?.originalimage?.width > d?.originalimage?.height * 1.1 && d.type === "standard" ? d.thumbnail?.source : "";
      if (!s || !/^https:\/\/upload\.wikimedia\.org\//.test(s) || /\.svg|map|locat|ban_?do|flag|seal|logo|emblem|coat/i.test(E.norm(decodeURIComponent(s.split("/").pop())).replace(/ /g, "_"))) return; // bỏ bản đồ, cờ, huy hiệu
      imgs[p.id] = { s, u: String(d.content_urls?.desktop?.page || "").startsWith("https://") ? d.content_urls.desktop.page : "https://vi.wikipedia.org" };
      try { localStorage.setItem(IMG_KEY, JSON.stringify(imgs)); } catch {}
      put();
    } catch {}
  }
  const cover = (p, body = "") => `<div class="vn-cover" data-vn-photo="${p.id}" data-g="${p.guide}">${body}<a data-credit hidden target="_blank" rel="noopener">${L("Ảnh: Wikipedia", "Photo: Wikipedia")}</a></div>`;
  async function weather(p, t) {
    const el = box().querySelector("[data-vn-weather]"); if (!el) return;
    try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FBangkok&forecast_days=5`);
      const d = (await r.json()).daily; if (!r.ok || !el.isConnected || !d?.time?.length) return;
      el.innerHTML = `<h3>${L("Thời tiết 5 ngày tới", "Next 5 days")}</h3><div class="vn-wx">${d.time.map((x, i) => `<div><span>${+x.slice(8)}/${+x.slice(5, 7)}</span><b>${Math.round(d.temperature_2m_max[i])}°</b><span>${Math.round(d.temperature_2m_min[i])}°</span><small>${L("mưa", "rain")} ${Math.round(d.precipitation_probability_max[i] ?? 0)}%</small></div>`).join("")}</div><p class="hint">${L("Nguồn: Open-Meteo", "Source: Open-Meteo")}</p>`;
      el.hidden = false;
    } catch {}
  }

  /* ---------- Đi đâu ---------- */
  const art = (id, size) => `<span class="vn-char" data-g="${id}">${vnGuideArt(id, size)}</span>`;
  const samples = () => L(["Tôi ở Hà Nội, muốn đi biển 3 ngày", "Săn mây, chỗ nào yên tĩnh", "Cho tôi đi miền Tây", "Cuối tuần gần Sài Gòn"], ["A quiet beach in March", "Mountains and rice terraces", "Mekong floating markets", "Hoi An for 3 days"]);
  function pickHtml() {
    const mine = Object.keys(trips()).map(E.byId).filter((p) => p && p.id !== "danang");
    return `<header class="vn-top"><h1>${L("Bạn muốn đi đâu?", "Where do you want to go?")}</h1><button type="button" class="vn-gear" data-go="settings" aria-label="${L("Cài đặt", "Settings")}">⚙️</button></header>
      <form class="vn-ask" id="vnFind"><input id="vnQuery" type="text" maxlength="200" autocomplete="off" enterkeyhint="search" aria-label="${L("Nơi muốn đến hoặc sở thích", "A place or what you like")}" placeholder="${L("Tên nơi, hoặc kiểu đi bạn thích", "A place, or what you like")}" value="${esc(result?.q?.text || "")}"><button type="submit">${L("Tìm", "Find")}</button></form>
      <div id="vnResult" aria-live="polite">${result ? resultHtml() : `<div class="vn-samples">${samples().map((s) => `<button type="button" data-say="${esc(s)}">${esc(s)}</button>`).join("")}</div>`}</div>
      ${mine.length || P().onboarded ? `<h2>${L("Chuyến của bạn", "Your trips")}</h2><div class="vn-mine">${P().onboarded ? `<button type="button" data-open="danang">${art("song", 44)}<span><b>Đà Nẵng</b><small>${L("Quỹ, lịch và nhóm", "Fund, plan and group")}</small></span></button>` : ""}${mine.map((p) => { const t = trips()[p.id]; return `<button type="button" data-open="${p.id}">${art(p.guide, 44)}<span><b>${p.name}</b><small>${t.start ? dateVn(t.start) + " · " : ""}${t.days} ${L("ngày", t.days > 1 ? "days" : "day")}</small></span></button>`; }).join("")}</div>` : ""}
      <h2>${L("Mỗi kiểu nơi đến, một người bạn đường", "A companion for every kind of place")}</h2>
      <div class="vn-guides">${Object.keys(VN_GUIDES).map((id) => `<button type="button" data-guide="${id}" aria-expanded="${guideOpen === id}" data-g="${id}">${vnGuideArt(id, 76)}<b>${gname(id)}</b><small>${gkind(id)}</small></button>`).join("")}</div>
      ${guideOpen ? `<div class="vn-list" data-g="${guideOpen}"><p>${esc(ghi(guideOpen))}</p><div>${VN_PLACES.filter((p) => p.guide === guideOpen).map((p) => `<button type="button" data-see="${p.id}">${p.name}</button>`).join("")}</div></div>` : ""}`;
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
    if (r.type === "none") return `<div class="vn-none"><b>${L("Mình chưa nhận ra nơi này.", "I don't recognise that place yet.")}</b><p>${L(`Danh mục hiện có ${VN_PLACES.length} nơi ở Việt Nam. Bạn thử tên tỉnh, hoặc tả kiểu nơi muốn đến như biển, núi, yên tĩnh. Cũng có thể chọn một người bạn đường bên dưới.`, `I know ${VN_PLACES.length} places in Vietnam. Try a province name, describe what you like (beach, mountains, quiet), or pick a companion below.`)}</p></div>`;
    return `<article class="vn-reveal" data-g="${p.guide}">
      <div class="vn-stage">${vnGuideArt(p.guide, 132)}<p class="vn-say"><b>${gname(p.guide)}</b>${esc(ghi(p.guide))}</p></div>
      ${cover(p, `<h2>${p.name}</h2>`)}
      <ul>${reasons(r).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      <button type="button" class="vn-go" data-choose="${p.id}">${L(`Đi ${p.name} với ${gname(p.guide)}`, `Plan ${p.name} with ${gname(p.guide)}`)}</button>
      ${r.alt.length ? `<p class="vn-alt">${r.type === "exact" ? L("Nơi khác gần đó hoặc bạn có nhắc:", "Nearby, or also mentioned:") : L("Cũng hợp:", "Also a good fit:")}</p><div class="vn-alts">${r.alt.map((a) => `<button type="button" data-see="${a.id}">${vnGuideArt(a.guide, 30)}${a.name}</button>`).join("")}</div>` : ""}</article>`;
  }
  // Tính xong mới gọi nhân vật ra. Phép tính chạy tức thì; đoạn chờ ngắn để người dùng kịp thấy sáu nhân vật và người được chọn.
  async function find(text, known = null) {
    const r = known || E.find(text), id = ++busy, fast = window.__songFast || matchMedia("(prefers-reduced-motion: reduce)").matches;
    result = null; guideOpen = null; if (view !== "pick" || !box().classList.contains("active")) show("pick"); else render();
    box().scrollTop = 0; const out = $("#vnResult"); $("#vnQuery").value = r.q.text || text;
    if (!fast) {
      out.innerHTML = `<div class="vn-calc"><div class="vn-orbit">${Object.keys(VN_GUIDES).map((g, i) => `<i style="--i:${i}">${vnGuideArt(g, 46)}</i>`).join("")}</div><p>${L(`Đang so ${VN_PLACES.length} nơi…`, `Comparing ${VN_PLACES.length} places…`)}</p></div>`;
      await new Promise((ok) => setTimeout(ok, 750)); if (id !== busy || !out.isConnected) return;
      if (r.place) { out.querySelector("p").textContent = L(`Gọi ${gname(r.place.guide)}…`, `Calling ${gname(r.place.guide)}…`); [...out.querySelectorAll("i")].forEach((el, i) => el.classList.toggle("is-picked", Object.keys(VN_GUIDES)[i] === r.place.guide)); await new Promise((ok) => setTimeout(ok, 550)); if (id !== busy || !out.isConnected) return; }
    }
    result = r; render(); if (r.place) photo(r.place);
  }
  const see = (id) => { const q = { ...(result?.q || E.parse("")), named: [id] }, r = E.find({ ...q, skip: [] }); r.q = { ...q, text: E.byId(id).name }; find(E.byId(id).name, r); };

  /* ---------- Chuyến đi ---------- */
  const calc = (p, t) => E.cost(p, t);
  function season(p, t) {
    const m = t.start ? +t.start.slice(5, 7) : t.month; if (!m) return L(`Mùa đẹp: ${goodMonths(p)}.`, `Best time: ${goodMonths(p)}.`);
    return p.months.includes(m) ? L(`${up1(mName(m))} là mùa đẹp ở ${p.name}.`, `${mName(m)} is a good time for ${p.name}.`) : L(`${up1(mName(m))} không phải mùa đẹp nhất. Nên đi ${goodMonths(p)}.`, `${mName(m)} isn't the best time. Better in ${goodMonths(p)}.`);
  }
  function homeHtml(p, t) {
    const s = E.schedule(p, t.days), c = calc(p, t), day = (i) => t.start ? itineraryDate.format(new Date(Date.parse(t.start) + i * 864e5)) : "";
    const go = c.travel, paidSum = sum(t.paid), m = E.monthly(c.total, paidSum, t.start);
    return `${cover(p, `<div><h1>${p.name}</h1><p>${L(...REGION[p.region])}</p></div>`)}
      <div class="vn-stage is-small" data-g="${p.guide}">${vnGuideArt(p.guide, 84)}<p class="vn-say"><b>${gname(p.guide)}</b>${esc(season(p, t))}</p></div>
      <form class="card vn-form" id="vnForm">
        <label>${L("Đi từ", "From")}<select name="from"><option value="">${L("Chọn nơi xuất phát", "Choose a city")}</option>${Object.entries(VN_ORIGINS).map(([k, o]) => `<option value="${k}"${t.from === k ? " selected" : ""}>${o[0]}</option>`).join("")}</select></label>
        <label>${L("Ngày đi", "Start date")}<input name="start" type="date" min="${today()}" value="${t.start}"></label>
        <label>${L("Số ngày", "Days")}<input name="days" type="number" inputmode="numeric" min="1" max="14" value="${t.days}"></label>
        <label>${L("Số người", "People")}<input name="people" type="number" inputmode="numeric" min="1" max="99" value="${t.people}"></label>
      </form>
      <button type="button" class="card vn-money" data-view="cost"><span>${L("Ước tính một người", "Estimate per person")}</span><b>${fmt(c.total)}</b><small>${t.start && m.left ? L(`Để dành ${fmt(m.each)} mỗi tháng là kịp`, `Save ${fmt(m.each)} a month to make it`) : go ? "" : L("Chọn nơi xuất phát để tính tiền đi lại", "Choose a start city to include transport")}</small></button>
      ${go && !go.same ? `<p class="card vn-road">${L(...MODE[go.mode])}${go.boat ? L(", thêm tàu ra đảo", ", plus a boat") : ""}. ${L(`Khoảng ${go.road} km từ ${go.from}, số ước tính.`, `Roughly ${go.road} km from ${go.from}, estimated.`)}</p>` : ""}
      <section class="card" data-vn-weather hidden></section>
      <section class="card"><h3>${L("Lịch gợi ý", "Suggested plan")}</h3><ol class="vn-days">${s.days.map((d, i) => `<li><b>${L("Ngày", "Day")} ${i + 1}${day(i) ? ` <small>${day(i)}</small>` : ""}</b>${d.first && s.days.length > 1 ? `<p>${L("Đến nơi, nhận phòng", "Arrive and check in")}</p>` : ""}<div>${d.sights.map((x) => `<a href="${maps(p, x)}" target="_blank" rel="noopener">${esc(x)}</a>`).join("") || `<p>${L("Ngày thong thả, hỏi " + gname(p.guide) + " để thêm điểm", "A free day. Ask " + gname(p.guide) + " for ideas")}</p>`}</div><p>${L("Ăn thử: ", "Try: ")}${esc(d.food)}</p>${d.last ? `<p>${L("Trả phòng, về", "Check out and head home")}</p>` : ""}</li>`).join("")}</ol>
        ${s.extra.length ? `<p class="hint">${L("Còn thời gian: ", "If you have time: ")}${s.extra.map(esc).join(", ")}.</p>` : ""}<p class="hint">${L("Lịch chưa tính giờ mở cửa và quãng đường giữa các điểm. Bấm vào tên để xem trên Google Maps.", "Opening hours and distances between stops are not included. Tap a name to open Google Maps.")}</p></section>
      <section class="card"><h3>${L("Món nên thử", "What to eat")}</h3><div class="vn-tags">${p.foods.map((f) => `<span>${esc(f)}</span>`).join("")}</div></section>
      <div class="vn-foot"><button type="button" data-view="ask">${L("Hỏi ", "Ask ")}${gname(p.guide)}</button><button type="button" data-share>${L("Chia sẻ", "Share")}</button><button type="button" data-drop>${L("Xóa chuyến này", "Delete trip")}</button></div>`;
  }
  function costHtml(p, t) {
    const c = calc(p, t), pd = sum(t.paid), m = E.monthly(c.total, pd, t.start), pct = c.total ? Math.min(100, Math.round(pd / c.total * 100)) : 0;
    return `<h1 class="vn-h1">${L("Chi phí đi ", "Costs for ")}${p.name}</h1>
      <div class="seg vn-seg" role="group" aria-label="${L("Mức chi", "Spending level")}">${Object.keys(LEVEL).map((k) => `<button type="button" data-level="${k}" aria-pressed="${t.level === k}"${t.level === k ? ' class="active"' : ""}>${L(...LEVEL[k])}</button>`).join("")}</div>
      <form class="card vn-lines" id="vnLines"><h3>${L(`Một người, ${t.days} ngày`, `Per person, ${t.days} ${t.days > 1 ? "days" : "day"}`)}</h3>${Object.keys(LINE).map((k) => `<label><span>${L(...LINE[k])}</span><input name="${k}" inputmode="numeric" value="${currencyFormat.format(c.lines[k])}" aria-label="${L(...LINE[k])}"></label>`).join("")}
        <p class="vn-total"><span>${L("Tổng một người", "Total per person")}</span><b>${fmt(c.total)}</b></p>${t.people > 1 ? `<p class="vn-total is-group"><span>${L(`Cả nhóm ${t.people} người`, `All ${t.people} people`)}</span><b>${fmt(c.total * t.people)}</b></p>` : ""}
        <p class="hint">${L("Đây là mức giả định để bạn hình dung, không phải giá thật. Bấm vào số để sửa theo giá bạn tìm được.", "These are assumptions, not real prices. Tap a number to change it once you find actual prices.")}${c.travel ? "" : " " + L("Chưa có tiền đi lại vì bạn chưa chọn nơi xuất phát.", "Transport is 0 until you choose a start city.")}</p>${Object.keys(t.edits).length ? `<button type="button" class="vn-link" data-reset>${L("Dùng lại số ước tính", "Reset to estimates")}</button>` : ""}</form>
      <section class="card vn-fund"><h3>${L("Quỹ của bạn", "Your fund")}</h3><p class="vn-total"><span>${L("Đã để dành", "Saved")}</span><b>${fmt(pd)}</b></p><progress max="100" value="${pct}" aria-label="${L("Tiến độ quỹ", "Fund progress")}"></progress>
        <p>${!m.left ? L("Đủ tiền rồi, chỉ chờ ngày đi.", "All saved up. Just wait for the day.") : t.start ? L(`Còn ${fmt(m.left)}. Để dành ${fmt(m.each)} mỗi tháng trong ${m.months} tháng là kịp.`, `${fmt(m.left)} to go. Save ${fmt(m.each)} a month for ${m.months} month${m.months > 1 ? "s" : ""}.`) : L(`Còn ${fmt(m.left)}. Chọn ngày đi để tính mức mỗi tháng.`, `${fmt(m.left)} to go. Set a start date to get a monthly amount.`)}</p>
        <form id="vnPay"><input name="amount" inputmode="text" placeholder="${L("Ví dụ 200k", "e.g. 200k")}" aria-label="${L("Số tiền vừa để dành", "Amount saved")}"><button type="submit">${L("Ghi vào quỹ", "Add to fund")}</button></form><p class="vn-err" role="alert"></p>
        ${t.paid.length ? `<ul class="vn-paid">${t.paid.map((x, i) => `<li><span>${dateVn(x.at)}</span><b>${fmt(x.amount)}</b><button type="button" data-unpay="${i}" aria-label="${L("Xóa khoản", "Delete")} ${fmt(x.amount)}">×</button></li>`).reverse().join("")}</ul>` : ""}</section>`;
  }

  /* ---------- Hỏi nhân vật ---------- */
  const quick = (p) => [[L("Nên đi mùa nào?", "When should I go?")], [L("Ăn gì ngon?", "What should I eat?")], [L("Chơi ở đâu?", "What should I see?")], [L("Hết bao nhiêu tiền?", "How much will it cost?")], [L("Cần mang gì?", "What should I pack?")]].flat();
  const PACK = { song: ["Kem chống nắng, mũ, đồ bơi, dép đi cát, túi chống nước, thuốc say sóng nếu đi tàu.", "Sunscreen, hat, swimwear, sandals, a dry bag, and motion-sickness tablets if you take a boat."], may: ["Áo ấm, áo gió hoặc áo mưa, giày bám tốt, khăn, thuốc say xe, sạc dự phòng.", "Warm layers, a windbreaker or raincoat, grippy shoes, a scarf, motion-sickness tablets, a power bank."], pho: ["Giày đi bộ êm, ô gấp, túi đeo chéo có khóa, sạc dự phòng.", "Comfortable walking shoes, a folding umbrella, a zipped cross-body bag, a power bank."], den: ["Quần áo kín vai và gối để vào chùa, lăng; giày dễ cởi; nón, nước uống.", "Clothes that cover shoulders and knees for temples, slip-on shoes, a hat, water."], sen: ["Đồ mỏng nhẹ, nón, dép quai hậu, thuốc chống muỗi, túi chống nước khi đi xuồng.", "Light clothes, a hat, strapped sandals, insect repellent, a dry bag for the boat."], la: ["Giày kín mũi bám tốt, quần dài, tất dày, thuốc chống côn trùng, đèn pin, áo mưa mỏng.", "Closed grippy shoes, long trousers, thick socks, insect repellent, a torch, a light raincoat."] };
  // Trả lời khi AI tắt hoặc mất mạng: chỉ từ dữ liệu có trong app
  function local(text, p, t) {
    const s = " " + E.norm(text) + " ", is = (...w) => w.some((x) => s.includes(" " + x + " "));
    if (is("mang gi", "chuan bi", "mang theo", "do dac", "pack", "bring")) return L(...PACK[p.guide]);
    if (is("bao nhieu", "chi phi", "het bao", "gia", "tien", "cost", "much", "budget", "price")) { const c = calc(p, t); return L(`Ước tính ${fmt(c.total)} một người cho ${t.days} ngày: ${Object.keys(LINE).map((k) => `${LINE[k][0].toLowerCase()} ${fmt(c.lines[k])}`).join(", ")}. Đây là mức giả định, bạn sửa được ở mục Chi phí.`, `About ${fmt(c.total)} per person for ${t.days} days. These are assumptions you can edit under Costs.`); }
    if (is("mua nao", "thang may", "khi nao", "thang nao", "thoi tiet", "mua", "when", "weather", "season", "month")) return L(`Mùa đẹp ở ${p.name}: ${goodMonths(p)}. Trước ngày đi bạn nhớ xem dự báo thời tiết.`, `Best time for ${p.name}: ${goodMonths(p)}. Check the forecast before you leave.`);
    if (is("an", "mon", "dac san", "am thuc", "quan", "eat", "food", "dish")) return L(`Nên thử: ${p.foods.join(", ")}. ${gname(p.guide)} chưa có danh sách quán đã kiểm chứng ở đây.`, `Try: ${p.foods.join(", ")}. I don't have a verified list of restaurants here.`);
    if (is("di chuyen", "di bang gi", "may bay", "xe", "tau", "duong", "bao xa", "get there", "flight", "bus", "train", "far")) { const g = E.travel(p, t.from); return g ? L(`Từ ${g.from}: ${MODE[g.mode][0].toLowerCase()}${g.boat ? ", thêm tàu ra đảo" : ""}, khoảng ${g.road} km (ước tính). Giờ và giá vé bạn kiểm tra ở hãng.`, `From ${g.from}: ${MODE[g.mode][1].toLowerCase()}${g.boat ? ", plus a boat" : ""}, roughly ${g.road} km. Check times and fares with the operator.`) : L("Bạn chọn nơi xuất phát ở mục Chuyến đi, mình sẽ tính đường đi.", "Set your start city under Trip and I'll work out the route."); }
    if (is("choi", "di dau", "diem", "tham quan", "lich", "xem", "see", "do", "visit", "plan", "itinerary")) return L(`${p.name} có: ${p.sights.join(", ")}. Lịch từng ngày nằm ở mục Chuyến đi.`, `In ${p.name}: ${p.sights.join(", ")}. The day-by-day plan is under Trip.`);
    return "";
  }
  const bubble = (m, p) => `<div class="vn-msg is-${m.r === "u" ? "user" : "guide"}">${m.r === "u" ? "" : vnGuideArt(p.guide, 34)}<div>${m.h ? m.h : esc(m.t).replace(/\n+/g, "<br>")}${m.by ? `<small>${esc(m.by)}</small>` : ""}</div></div>`;
  function askHtml(p, t) {
    const hi = { r: "g", t: `${ghi(p.guide)} ${L(`Bạn muốn biết gì về ${p.name}?`, `What would you like to know about ${p.name}?`)}` };
    return `<div class="vn-chat" id="vnChat" role="log">${[hi, ...t.chat].map((m) => bubble(m, p)).join("")}${asking === p.id ? `<div class="vn-msg is-guide is-typing">${vnGuideArt(p.guide, 34)}<div><span class="typing" aria-label="${L("Đang trả lời", "Typing")}"><i></i><i></i><i></i></span></div></div>` : ""}</div>
      <div class="vn-quick">${quick(p).map((x) => `<button type="button" data-ask="${esc(x)}">${esc(x)}</button>`).join("")}</div>
      <form class="vn-send" id="vnSend"><input id="vnInput" maxlength="600" autocomplete="off" aria-label="${L("Câu hỏi", "Question")}" placeholder="${L("Hỏi ", "Ask ")}${gname(p.guide)}…"><button type="submit">${L("Gửi", "Send")}</button></form>`;
  }
  const WANT = / (muon|thich|dinh|du dinh|tinh|len ke hoach|lap ke hoach|tu van|doi sang|chuyen sang|want|would like|plan|planning) (?:\w+ ){0,4}?(di|du lich|den|toi|tham|ghe|choi|go|visit|travel|trip) /;
  async function ask(text) {
    const p = current(), t = T(); text = String(text || "").trim(); if (!p || !text || asking) return;
    // Nói muốn đi nơi khác: tính lại và gọi nhân vật của nơi đó
    const other = E.find(text);
    if (other.type === "exact" && other.place !== p && !other.q.named.includes(p.id) && WANT.test(" " + E.norm(text) + " ")) return find(text, other);
    const owner = U(), add = (m) => { t.chat.push(m); t.chat = t.chat.slice(-24); saveDb(); };
    const hist = t.chat.slice(-10).filter((m) => m.t).map((m) => ({ role: m.r === "u" ? "user" : "assistant", text: m.t.slice(0, 400) }));
    add({ r: "u", t: text.slice(0, 600) });
    if (typeof Talk !== "undefined" && Talk.isCrisis(text)) { t.chat.pop(); saveDb(); render(); $("#vnChat").insertAdjacentHTML("beforeend", bubble({ r: "u", t: text }, p) + bubble({ r: "g", h: Talk.crisisHtml() }, p)); return end(); } // không lưu câu này
    asking = p.id; render(); end();
    let m;
    try {
      const c = calc(p, t), r = await SongAI.askGuide(text, hist, p.guide, { place: p.name, sights: p.sights.join(", "), foods: p.foods.join(", "), good_months: p.months.join(", "), days: t.days, people: t.people, month: t.start ? +t.start.slice(5, 7) : t.month || null, from: E.origin(t.from)?.name || null, estimate: `${c.total} đồng/người` });
      m = { r: "g", t: r.reply.slice(0, 2000), by: L("AI trả lời, có thể chưa chính xác", "AI answer, may be inaccurate") };
    } catch (e) {
      const own = local(text, p, t);
      m = own ? { r: "g", t: own } : { r: "g", t: L(`AI chưa trả lời được lúc này. ${gname(p.guide)} vẫn trả lời được về mùa đi, món ăn, điểm chơi, đường đi, chi phí và đồ cần mang.`, `The AI isn't available right now. I can still answer about seasons, food, sights, getting there, costs and packing.`) };
    }
    if (U() !== owner) return;
    asking = null; add(m);
    if (view === "ask" && current() === p && box().classList.contains("active")) { const v = $("#vnInput")?.value; render(); if (v) $("#vnInput").value = v; end(); }
  }
  const end = () => { const c = $("#vnChat"); if (c) c.scrollTop = c.scrollHeight; };

  function shareText(p, t) {
    const s = E.schedule(p, t.days), c = calc(p, t);
    return [`${p.name}, ${t.days} ${L("ngày", "days")}${t.start ? ", " + dateVn(t.start) : ""}`, ...s.days.map((d, i) => `${L("Ngày", "Day")} ${i + 1}: ${[...d.sights, L("ăn ", "eat ") + d.food].join(", ")}`), `${L("Ước tính", "Estimate")}: ${fmt(c.total)}/${L("người", "person")}`, APP_URL].join("\n");
  }
  function render() {
    const p = current(), el = box(); if (!U() || !el) return;
    if (view !== "pick" && !p) view = "pick";
    el.dataset.view = view; el.dataset.g = p ? p.guide : "song";
    el.innerHTML = view === "pick" ? pickHtml() : view === "cost" ? costHtml(p, T()) : view === "ask" ? askHtml(p, T()) : homeHtml(p, T());
    if (view === "home") { photo(p); weather(p, T()); } else if (view === "ask") end(); else if (view === "pick" && result?.place) photo(result.place);
  }

  /* ---------- sự kiện ---------- */
  const el = box();
  el.addEventListener("submit", (e) => {
    e.preventDefault(); const f = e.target;
    if (f.id === "vnFind") { const v = $("#vnQuery").value.trim(); if (v) { document.activeElement?.blur(); find(v); } }
    if (f.id === "vnSend") { const i = $("#vnInput"), v = i.value; if (v.trim() && !asking) { i.value = ""; ask(v); } }
    if (f.id === "vnPay") { const a = parseAmount(f.amount.value) || +f.amount.value.replace(/\D/g, ""); if (!(a >= 1000 && a <= 1e9)) { box().querySelector(".vn-err").textContent = L("Nhập số tiền, ví dụ 200k hoặc 1,5 triệu.", "Enter an amount, like 200k or 1,500,000."); return; } T().paid.push({ amount: a, at: today() }); saveDb(); render(); }
  });
  el.addEventListener("change", (e) => {
    const t = T(), n = e.target.name, v = e.target.value, f = e.target.form?.id;
    if (f === "vnForm") {
      const top = box().scrollTop;
      if (n === "from") t.from = Object.hasOwn(VN_ORIGINS, v) ? v : null;
      if (n === "start") t.start = /^\d{4}-\d\d-\d\d$/.test(v) && v >= today() ? v : "";
      if (n === "days") t.days = Math.min(14, Math.max(1, Math.round(+v) || 1));
      if (n === "people") t.people = Math.min(99, Math.max(1, Math.round(+v) || 1));
      saveDb(); render(); box().scrollTop = top; box().querySelector(`#vnForm [name="${n}"]`)?.focus({ preventScroll: true });
    }
    if (f === "vnLines") { const top = box().scrollTop, x = v.trim() === "0" ? 0 : parseAmount(v) || +v.replace(/\D/g, ""); if (v.trim() && Number.isFinite(x) && x <= 1e9) t.edits[n] = x; else delete t.edits[n]; saveDb(); render(); box().scrollTop = top; }
  });
  el.addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b || b.type === "submit") return; const d = b.dataset;
    if (d.go) return switchTab(d.go);
    if (d.say) return find(d.say);
    if (d.see) return see(d.see);
    if (d.open) { if (d.open === "danang") return choose("danang"); P().trip = d.open; saveDb(); mode(); return show("home"); }
    if (d.guide) { guideOpen = guideOpen === d.guide ? null : d.guide; const top = box().scrollTop; render(); box().scrollTop = top; if (guideOpen) box().querySelector(".vn-list").scrollIntoView({ block: "nearest" }); return; }
    if (d.choose) return choose(d.choose, result?.q);
    if (d.view) return show(d.view);
    if (d.ask) return ask(d.ask);
    if (d.level) { T().level = d.level; saveDb(); return render(); }
    if ("reset" in d) { T().edits = {}; saveDb(); return render(); }
    if (d.unpay) { const x = T().paid[+d.unpay]; if (x && confirm(L(`Xóa khoản ${fmt(x.amount)}?`, `Delete ${fmt(x.amount)}?`))) { T().paid.splice(+d.unpay, 1); saveDb(); render(); } return; }
    if ("drop" in d) { const p = current(); if (confirm(L(`Xóa chuyến ${p.name}, gồm cả quỹ và đoạn trò chuyện?`, `Delete the ${p.name} trip, including its fund and chat?`))) { delete trips()[p.id]; P().trip = P().onboarded ? "danang" : null; saveDb(); mode(); show("pick"); } return; }
    if ("share" in d) { const text = shareText(current(), T()); try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); b.textContent = L("Đã chép", "Copied"); } } catch {} }
  });
  document.querySelectorAll("[data-vn]").forEach((b) => b.addEventListener("click", () => show(b.dataset.vn)));
  document.querySelector('[data-tab="journey"]').addEventListener("click", () => show("pick"));
  $("#goAnywhere").addEventListener("click", () => show("pick"));
  document.addEventListener("song-lang", () => { if (U()) { mode(); if (box().classList.contains("active")) render(); } });

  // Từ khung chat Đà Nẵng: "mình muốn đi Sa Pa" → gọi đúng nhân vật. Hội An, Huế, Bạch Mã vẫn là điểm đi trong ngày của chuyến Đà Nẵng.
  function fromChat(text) {
    if (!P().onboarded || String(text).startsWith("__") || !WANT.test(" " + E.norm(text) + " ")) return false;
    const r = E.find(text); if (r.type !== "exact" || r.q.named.some((id) => ["danang", "hoian", "hue", "bachma"].includes(id))) return false;
    bot(L(`${r.place.name} là chuyên môn của <b>${gname(r.place.guide)}</b>. Để mình gọi ${gname(r.place.guide)} ra nhé! Quỹ Đà Nẵng của bạn vẫn giữ nguyên.`, `${r.place.name} is <b>${gname(r.place.guide)}</b>'s specialty, so I'm calling them over. Your Da Nang fund stays as it is.`));
    setTimeout(() => { if (U()) find(text, r); }, window.__songFast ? 50 : 1100); return true;
  }
  return { start, show, find, choose, fromChat, ask, mode, get view() { return view; }, get result() { return result; } };
})();
