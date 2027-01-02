/* SongTools: ba công cụ chọn nơi đến ở "Đi đâu", chạy hoàn toàn trên máy nên mất mạng vẫn dùng được.
   1. Muốn đi: trái tim trên mỗi nơi, lưu trong hồ sơ (trường "wish", dùng chung mọi chuyến, đồng bộ như các trường khác).
   2. Theo tháng: các nơi đang vào mùa đẹp, gần nơi xuất phát xếp trước, vượt ngân sách xếp sau.
   3. So sánh 2–3 nơi cạnh nhau.
   Mùa, món, điểm chơi lấy từ VN_PLACES; quãng đường và chi phí từ VNEngine, VNPlan (ước tính, luôn ghi rõ); ảnh và lưu ý từ VNInfo nếu đã tải.
   vn.js vẽ lại cả #journey mỗi lần đổi, nên tệp này theo dõi khung đó và gắn thêm nút, không sửa vn.js. */
const SongTools = (() => {
  const E = VNEngine, L = (vi, e) => typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi" ? e : vi;
  const LIMITS = [1.5e6, 2e6, 3e6, 4e6, 5e6, 7e6, 10e6], MAX = 3, KEY = "wish", box = () => $("#journey");
  if (!SONG_SYSTEM.keys.person.includes(KEY)) SONG_SYSTEM.keys.person.push(KEY); // tạm khai báo tại đây, chờ đưa vào system.js
  const EN_MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const REGION = { bac: ["Miền Bắc", "North"], trung: ["Miền Trung", "Central"], tay: ["Tây Nguyên", "Central Highlands"], nam: ["Miền Nam", "South"] };
  const MODE = { bus: ["Xe khách, xe riêng", "Coach or car"], night: ["Xe giường nằm, tàu", "Sleeper bus or train"], fly: ["Máy bay", "Flight"], flybus: ["Máy bay rồi xe", "Flight, then road"] };
  const LEVEL = { save: ["Tiết kiệm", "Budget"], mid: ["Vừa phải", "Mid-range"], high: ["Thoải mái", "Comfort"] };
  // Hợp với ai: suy từ đặc điểm trong danh mục, xếp theo thứ tự này
  const FIT = { giadinh: ["Gia đình", "Families"], langman: ["Cặp đôi", "Couples"], dongvui: ["Nhóm thích đông vui", "Lively groups"], caocap: ["Nghỉ dưỡng cao cấp", "Upscale stays"], tietkiem: ["Đi tiết kiệm", "Tight budgets"], maohiem: ["Thích mạo hiểm", "Adventure seekers"], phuot: ["Dân phượt", "Motorbike trips"], leonui: ["Thích leo núi", "Hikers"], lan: ["Thích lặn biển", "Snorkellers"], lichsu: ["Mê lịch sử", "History lovers"], tamlinh: ["Đi lễ chùa", "Temple visits"], anuong: ["Mê ăn uống", "Food lovers"], yentinh: ["Cần yên tĩnh", "Peace and quiet"], hoangso: ["Thích hoang sơ", "Off-the-path trips"], cuoituan: ["Đi cuối tuần", "Weekend trips"], songao: ["Thích chụp ảnh", "Photographers"] };
  const svg = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">${d}</svg>`;
  const ICON = { wish: svg('<path d="M12 20.3S3.6 15.2 3.6 9.2A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8.4 2.6c0 6-8.4 11.1-8.4 11.1Z"/>'), month: svg('<path d="M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 4v4M15.5 4v4"/>'), cmp: svg('<path d="M4 5.5h6.5v13H4zM13.5 5.5H20v13h-6.5z"/>') };
  const VIEWS = { wish: ["Muốn đi", "Saved"], month: ["Theo tháng", "By month"], cmp: ["So sánh", "Compare"] };

  /* ---------- trạng thái: chỉ danh sách muốn đi được lưu, phần còn lại sống trong phiên ---------- */
  let who = "", view = "wish", from = "", days = 3, level = "mid", month = 1, limit = 0, cmp = [], undo = "", origin = null; // origin: nơi đang xem được mở từ công cụ nào
  // Người dùng chưa tự chọn gì ở đây thì luôn theo hồ sơ mới nhất; tự chọn rồi thì giữ tới khi đổi tài khoản. Không ghi ngược vào hồ sơ.
  let own = new Set();
  function sync() {
    if (who !== db.session) { who = db.session; cmp = []; undo = ""; limit = 0; origin = null; own = new Set(); }
    const p = P();
    if (!own.has("from")) from = E.origin(p.from) ? p.from : p.onboarded && p.trip === "danang" ? "hanoi" : ""; // chuyến Đà Nẵng của app đi từ Hà Nội
    if (!own.has("days")) { const t = p.trip && p.departDate ? currentTrip() : null; days = Math.min(10, Math.max(1, t?.confirmed ? t.nights + 1 : p.days || 3)); }
    if (!own.has("level")) level = { save: "save", comfy: "high" }[p.budget] || "mid";
    if (!own.has("month")) month = Number((p.departDate || vietnamDay.format(new Date())).slice(5, 7));
  }
  const wishes = () => { const a = P()?.[KEY]; return Array.isArray(a) ? a.filter((id) => E.byId(id)) : []; };
  function toggleWish(id) { const a = wishes(), on = !a.includes(id); P()[KEY] = on ? [id, ...a] : a.filter((x) => x !== id); saveDb(); return on; }
  function toggleCmp(id) { if (cmp.includes(id)) cmp = cmp.filter((x) => x !== id); else if (cmp.length < MAX) cmp.push(id); else { say(L(`So sánh tối đa ${MAX} nơi. Bỏ bớt một nơi trước nhé.`, `You can compare up to ${MAX} places. Remove one first.`)); return false; } return true; }

  /* ---------- con số ---------- */
  const dec = (n) => (Math.round(n * 10) / 10).toLocaleString(L("vi-VN", "en-US"));
  const money = (n) => n >= 1e6 ? L(dec(n / 1e6) + " triệu", "₫" + dec(n / 1e6) + "M") : n ? L(Math.round(n / 1e3) + "k", "₫" + Math.round(n / 1e3) + "k") : L("0đ", "₫0");
  function facts(p) {
    const c = VNPlan.quick(U(), p, { days, level, from }), t = c.travel;
    return { t, c, home: Boolean(t?.same), hours: t && !t.same ? Math.max(1, Math.round(c.go.minutes / 30) / 2) : 0, mode: !t ? "" : c.go.key === "plane" ? p.air ? "fly" : "flybus" : t.road > 350 ? "night" : "bus", sea: Boolean(t?.boat && c.go.key === "plane") };
  }
  const short = (n) => n >= 1e6 ? L(dec(n / 1e6) + "tr", money(n)) : money(n); // cột hẹp của bảng so sánh
  const hoursText = (f) => L(`khoảng ${dec(f.hours)} giờ`, `about ${dec(f.hours)} h`);

  /* ---------- mảnh giao diện ---------- */
  const heart = (p) => `<button type="button" class="vt-heart" data-wish="${p.id}" aria-pressed="${wishes().includes(p.id)}" aria-label="${L("Muốn đi", "Save")} ${p.name}">${ICON.wish}</button>`;
  const pic = (p) => `<div class="vx-pic" data-vt-pic="${p.id}" data-g="${p.guide}"><a data-credit hidden target="_blank" rel="noopener noreferrer"></a></div>`;
  const opts = (list, now) => list.map(([v, t]) => `<option value="${v}"${String(v) === String(now) ? " selected" : ""}>${t}</option>`).join("");
  const field = (key, label, list, now) => `<label><span>${label}</span><select data-set="${key}">${opts(list, now)}</select></label>`;
  const controls = () => `<div class="vt-set">${field("from", L("Đi từ", "From"), [["", L("Chọn nơi", "Choose")], ...Object.entries(VN_ORIGINS).map(([k, o]) => [k, o[0]])], from)}${field("days", L("Số ngày", "Length"), Array.from({ length: 10 }, (_, i) => [i + 1, L(`${i + 1} ngày`, `${i + 1} day${i ? "s" : ""}`)]), days)}${field("level", L("Mức chi", "Style"), Object.entries(LEVEL).map(([k, v]) => [k, L(...v)]), level)}${view === "month" ? field("limit", L("Tối đa mỗi người", "Max per person"), [[0, L("Không giới hạn", "No limit")], ...LIMITS.map((n) => [n, money(n)])], limit) : ""}</div>`;
  const basis = () => L("Đã gồm vé các điểm trong app có giá; điểm chưa rõ giá thì chưa cộng. ", "Includes tickets for sights with known prices; unknown prices are left out. ") + (from ? L("Chi phí, quãng đường, thời gian đều là ước tính cho một người, không phải giá đặt chỗ.", "Costs, distances and times are estimates per person, not booking prices.") : L("Chưa chọn nơi xuất phát nên chi phí chưa gồm tiền đi lại. Mọi số đều là ước tính cho một người.", "No starting city yet, so costs leave out transport. All figures are estimates per person."));
  function card(p) {
    const f = facts(p), on = cmp.includes(p.id);
    return `<article class="vt-card" data-g="${p.guide}">${pic(p)}${heart(p)}<div><button type="button" class="vt-name" data-look="${p.id}" lang="vi">${p.name}</button>
      <p>${L("Mùa đẹp", "Best")}: ${SongVN.goodMonths(p)}</p>${!f.t ? "" : f.home ? `<p>${L("Ngay nơi bạn xuất phát", "Right where you start")}</p>` : `<p>${L(...MODE[f.mode])}, ${hoursText(f)}</p>`}
      <p class="vt-cost"><b>${L("khoảng", "about")} ${money(f.c.total)}</b>${from ? "" : ` <small>${L("chưa gồm đi lại", "without transport")}</small>`}</p></div>
      <button type="button" class="vt-pick" data-pick="${p.id}" aria-pressed="${on}" aria-label="${L("So sánh", "Compare")} ${p.name}"><i aria-hidden="true"></i>${L("So sánh", "Compare")}</button></article>`;
  }
  const grid = (list) => `<div class="vt-grid">${list.map(card).join("")}</div>`;

  /* ---------- ba mục ---------- */
  function wishHtml() {
    const list = wishes().map(E.byId), back = undo && E.byId(undo);
    return `${back ? `<p class="vt-undo">${L(`Đã bỏ ${back.name}.`, `Removed ${back.name}.`)} <button type="button" data-undo>${L("Hoàn tác", "Undo")}</button></p>` : ""}${list.length ? grid(list) + `<p class="vt-basis">${basis()}</p>` : `<div class="vt-empty">${ICON.wish}<b>${L("Chưa lưu nơi nào", "Nothing saved yet")}</b><p>${L("Chạm trái tim trên ảnh một nơi để giữ lại ở đây. Danh sách đi theo tài khoản của bạn.", "Tap the heart on any place to keep it here. The list stays with your account.")}</p><button type="button" data-view="month">${L("Tìm theo tháng đi", "Find places by month")}</button></div>`}`;
  }
  function monthList() {
    const all = VN_PLACES.filter((p) => p.months.includes(month)).map((p) => ({ p, f: facts(p) }));
    all.sort((a, b) => a.f.home - b.f.home || (a.f.t?.road || 0) - (b.f.t?.road || 0) || a.f.c.total - b.f.c.total);
    return { ok: all.filter((x) => !limit || x.f.c.total <= limit), over: limit ? all.filter((x) => x.f.c.total > limit) : [] };
  }
  const mLong = (m) => L("tháng " + m, ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1]);
  function monthHtml() {
    const { ok, over } = monthList(), o = E.origin(from), n = ok.length;
    return `<h3 role="status">${L(`${n} nơi đẹp vào ${mLong(month)}`, `${n} place${n === 1 ? "" : "s"} at their best in ${mLong(month)}`)}${limit ? L(`, trong ${money(limit)}`, ` within ${money(limit)}`) : ""}</h3>
      <p class="vt-basis">${o ? L(`Xếp từ gần ${o.name} nhất. `, `Nearest to ${o.name} first. `) : L("Chọn “Đi từ” để xếp nơi gần trước. ", "Choose “From” to sort by distance. ")}${basis()}</p>
      ${n ? grid(ok.map((x) => x.p)) : `<p class="vt-none">${L("Chưa có nơi nào vừa mức này. Bạn thử bớt ngày hoặc nâng mức tối đa.", "Nothing fits this limit. Try fewer days or a higher maximum.")}</p>`}
      ${over.length ? `<details class="vt-over"><summary>${L(`${over.length} nơi khác đúng mùa nhưng vượt mức`, `${over.length} more in season but over your limit`)}</summary>${grid(over.map((x) => x.p))}</details>` : ""}`;
  }
  const picker = () => { const saved = wishes().filter((id) => !cmp.includes(id)), opt = (p) => `<option value="${p.id}">${p.name}</option>`, left = VN_PLACES.filter((p) => !cmp.includes(p.id) && !saved.includes(p.id));
    return `<label class="vt-add"><span>${cmp.length ? L("Thêm nơi để so sánh", "Add a place to compare") : L("Chọn nơi đầu tiên", "Choose the first place")}</span><select data-add><option value="">${L("Chọn nơi", "Choose a place")}</option>${saved.length ? `<optgroup label="${L("Muốn đi", "Saved")}">${saved.map((id) => opt(E.byId(id))).join("")}</optgroup>` : ""}${Object.entries(REGION).map(([r, n]) => `<optgroup label="${L(...n)}">${left.filter((p) => p.region === r).map(opt).join("")}</optgroup>`).join("")}</select></label>`; };
  function cmpHtml() {
    const list = cmp.map(E.byId), fs = list.map(facts), n = list.length, add = n < MAX ? picker() : "";
    if (!n) return `${add}<div class="vt-empty">${ICON.cmp}<b>${L("Đặt 2 đến 3 nơi cạnh nhau", "Put 2 or 3 places side by side")}</b><p>${L("So mùa đẹp, chi phí, thời gian đi, điểm nổi bật và món nên thử.", "Compare seasons, costs, travel time, highlights and food.")}</p></div>`;
    const best = (v) => { const a = fs.map(v), m = Math.min(...a); return n > 1 && from && a.every((x) => x > 0) && a.filter((x) => x === m).length === 1 ? a.indexOf(m) : -1; };
    const cheap = best((f) => f.c.total), near = best((f) => f.hours);
    const row = (title, cell) => `<tbody><tr class="vt-lab"><th colspan="${n}" scope="colgroup">${title}</th></tr><tr>${list.map((p, i) => `<td>${cell(p, fs[i], i)}</td>`).join("")}</tr></tbody>`;
    const ul = (a) => `<ul lang="vi">${a.slice(0, 3).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
    const LINE = { go: ["Đi lại", "Transport"], stay: ["Chỗ ở", "Stay"], food: ["Ăn uống", "Food"], fun: ["Vé, tại chỗ", "Tickets, local"], spare: ["Dự phòng", "Reserve"] };
    const strip = (p) => `<span class="vt-year" aria-hidden="true">${EN_MONTH.map((_, i) => `<i${p.months.includes(i + 1) ? " class=\"on\"" : ""}></i>`).join("")}</span>`;
    return `${add}<table class="vt-table" data-n="${n}"><caption>${L("So sánh", "Comparing")} ${list.map((p) => p.name).join(", ")}</caption>
      <thead><tr>${list.map((p) => `<td><div class="vt-top">${pic(p)}<button type="button" class="vt-drop" data-drop-cmp="${p.id}" aria-label="${L("Bỏ khỏi so sánh:", "Remove from comparison:")} ${p.name}">×</button></div></td>`).join("")}</tr><tr class="vt-heads">${list.map((p) => `<th scope="col"><span lang="vi">${p.name}</span></th>`).join("")}</tr></thead>
      ${row(L(`Chi phí ${days} ngày, một người (ước tính)`, `Cost for ${days} day${days > 1 ? "s" : ""}, per person (estimate)`), (p, f, i) => `<b class="vt-big">${money(f.c.total)}</b><dl>${Object.entries(LINE).filter(([k]) => k !== "go" || from).map(([k, v]) => `<div><dt>${L(...v)}</dt><dd>${short(f.c.lines[k])}</dd></div>`).join("")}</dl>${i === cheap ? `<em>${L("Thấp nhất", "Lowest")}</em>` : ""}`)}
      ${row(from ? L(`Đi từ ${E.origin(from).name}, một chiều (ước tính)`, `From ${E.origin(from).name}, one way (estimate)`) : L("Thời gian đi", "Travel time"), (p, f, i) => !f.t ? `<span class="vt-dim">${L("Chọn “Đi từ” ở trên", "Choose “From” above")}</span>` : f.home ? L("Ngay nơi xuất phát", "Right where you start") : `<b class="vt-big">${dec(f.hours)} ${L("giờ", "h")}</b><p>${L(...MODE[f.mode])}, ${L("khoảng", "about")} ${f.t.road.toLocaleString(L("vi-VN", "en-US"))} km${f.sea ? L(". Chưa tính giờ tàu ra đảo", ". Boat time not included") : ""}</p>${i === near ? `<em>${L("Nhanh nhất", "Fastest")}</em>` : ""}`)}
      ${row(L("Mùa đẹp", "Best time"), (p) => `${strip(p)}${up1(SongVN.goodMonths(p))}`)}
      ${row(L("Hợp với", "Good for"), (p) => `<ul>${Object.keys(FIT).filter((t) => p.tags.includes(t)).slice(0, 3).map((t) => `<li>${L(...FIT[t])}</li>`).join("")}</ul>`)}
      ${row(L("Điểm nổi bật", "Highlights"), (p) => ul(p.sights))}${row(L("Món nên thử", "Food to try"), (p) => ul(p.foods))}
      ${list.some((p) => VNInfo.place(p.id)?.note) ? row(L("Lưu ý", "Good to know"), (p) => `<p lang="vi">${esc(VNInfo.place(p.id)?.note || L("Chưa có", "None yet"))}</p>`) : ""}
      <tbody><tr class="vt-end">${list.map((p) => `<td><button type="button" class="vt-look" data-look="${p.id}" aria-label="${L("Xem", "View")} ${p.name}">${L("Xem nơi này", "View")}</button></td>`).join("")}</tr></tbody></table>
      <p class="vt-basis">${basis()}</p>`;
  }

  /* ---------- hộp thoại ---------- */
  function sheet() {
    let d = $("#vnTools"); if (d) return d;
    d = Object.assign(document.createElement("dialog"), { id: "vnTools" }); d.setAttribute("data-no-i18n", ""); document.body.append(d);
    d.addEventListener("click", onClick); d.addEventListener("change", onChange); d.addEventListener("close", () => { undo = ""; paint(); });
    return d;
  }
  const say = (text) => { const s = $("#vnTools .vt-say"); if (s) { s.textContent = text; clearTimeout(say.t); say.t = setTimeout(() => { s.textContent = ""; }, 4000); } };
  function shell() {
    const d = sheet(); d.dataset.view = view; d.setAttribute("aria-label", L("Chọn nơi đến", "Choose a destination"));
    d.innerHTML = `<header><nav class="vt-nav" aria-label="${L("Công cụ", "Tools")}">${Object.keys(VIEWS).map((v) => `<button type="button" data-view="${v}"${v === view ? ' aria-current="true"' : ""}>${ICON[v]}<span>${L(...VIEWS[v])}</span></button>`).join("")}</nav><button type="button" class="vt-x" data-close aria-label="${L("Đóng", "Close")}">×</button></header>
      <div class="vt-scroll">${view === "month" ? `<div class="vt-months" role="group" aria-label="${L("Tháng đi", "Month")}">${EN_MONTH.map((e, i) => `<button type="button" data-month="${i + 1}" aria-pressed="${month === i + 1}" aria-label="${mLong(i + 1)}">${L("Th " + (i + 1), e)}</button>`).join("")}</div>` : ""}${view !== "wish" || wishes().length ? controls() : ""}<div class="vt-body"></div></div>
      <p class="vt-say" role="status"></p><footer hidden></footer>`;
    fill();
  }
  function fill() { const b = $("#vnTools .vt-body"); b.innerHTML = { wish: wishHtml, month: monthHtml, cmp: cmpHtml }[view](); pics(b); foot(); }
  function foot() {
    const f = $("#vnTools footer"), n = cmp.length; f.hidden = view === "cmp" || !n; if (f.hidden) return f.replaceChildren();
    f.innerHTML = `<span>${cmp.map((id) => E.byId(id).name).join(", ")}</span><button type="button" data-view="cmp"${n < 2 ? " disabled" : ""}>${n < 2 ? L("Chọn thêm 1 nơi", "Pick 1 more") : L(`So sánh ${n} nơi`, `Compare ${n}`)}</button>`;
  }
  function open(v = "wish") {
    if (!U()) return; sync(); view = v; if (v === "cmp" && !cmp.length) cmp = wishes().slice(0, MAX); // mở thẳng So sánh thì lấy sẵn các nơi đã lưu
    shell(); const d = sheet(); if (!d.open) d.showModal(); d.querySelector(".vt-scroll").scrollTop = 0; d.querySelector(`[data-view="${v}"]`).focus({ preventScroll: true }); VNInfo.load();
  }
  // Ảnh bìa của VNInfo kèm tác giả, giấy phép; không có hoặc lỗi thì giữ hình kiểu nơi đến
  function pics(root) {
    for (const el of root.querySelectorAll("[data-vt-pic]:not([data-filled])")) {
      const p = E.byId(el.dataset.vtPic), x = VNInfo.photo(p.id, 500), art = () => { if (!el.querySelector(".vx-noart")) el.insertAdjacentHTML("afterbegin", `<span class="vx-noart" aria-hidden="true">${vnKindArt(p.guide, 60)}</span>`); };
      if (!x) { art(); continue; }
      el.dataset.filled = "1"; const im = new Image(); im.alt = ""; im.loading = "lazy"; im.decoding = "async"; im.referrerPolicy = "no-referrer";
      im.onload = () => { const c = el.querySelector("[data-credit]"), by = [x.by, x.license].filter(Boolean).join(" · "); el.classList.add("has-pic"); el.querySelector(".vx-noart")?.remove(); c.hidden = false; c.textContent = by; c.href = x.page; c.setAttribute("aria-label", L("Nguồn ảnh: ", "Photo credit: ") + by); };
      im.onerror = () => { im.remove(); art(); }; im.src = x.src; el.querySelector("[data-credit]").before(im);
    }
  }
  // Xem một nơi: dùng đúng phần xem trước của "Đi đâu", mang theo nơi xuất phát, số ngày, tháng đã chọn
  function look(id) {
    const p = E.byId(id), q = { ...E.parse(""), named: [id], from: from || null, days, month: view === "month" ? month : 0 }, r = E.find(q); r.q = { ...q, text: p.name };
    origin = { id, view }; sheet().close(); SongVN.find(p.name, r);
  }
  function onClick(e) {
    if (e.target === e.currentTarget) return e.currentTarget.close();
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if ("close" in d) return sheet().close();
    if (d.view) return open(d.view);
    if (d.look) return look(d.look);
    if (d.month) { month = +d.month; own.add("month"); for (const x of b.parentElement.children) x.setAttribute("aria-pressed", x === b); return fill(); }
    if (d.pick) { if (toggleCmp(d.pick)) { b.setAttribute("aria-pressed", cmp.includes(d.pick)); foot(); } return; }
    if (d.dropCmp) { toggleCmp(d.dropCmp); fill(); return ($("#vnTools [data-add]") || b).focus(); }
    if (d.wish) {
      const on = toggleWish(d.wish); if (view !== "wish") return b.setAttribute("aria-pressed", on);
      undo = d.wish; shell(); return $("#vnTools [data-undo]").focus();
    }
    if ("undo" in d) { const id = undo; undo = ""; if (!wishes().includes(id)) toggleWish(id); shell(); $(`#vnTools [data-wish="${id}"]`)?.focus(); }
  }
  function onChange(e) {
    const s = e.target, k = s.dataset.set;
    if ("add" in s.dataset) { if (s.value) { toggleCmp(s.value); fill(); ($("#vnTools [data-add]") || $("#vnTools .vt-drop")).focus({ preventScroll: true }); } return; }
    if (k === "from") from = s.value; else if (k === "days") days = +s.value; else if (k === "level") level = s.value; else if (k === "limit") limit = +s.value; else return;
    own.add(k); fill();
  }

  /* ---------- gắn vào "Đi đâu" ---------- */
  function paint() { // cập nhật tim và số đếm tại chỗ
    const el = box(), w = U() ? wishes() : []; for (const b of el.querySelectorAll("[data-wish]")) b.setAttribute("aria-pressed", w.includes(b.dataset.wish));
    const n = el.querySelector(".vt-count"); if (n) { n.textContent = w.length || ""; n.hidden = !w.length; }
  }
  function attach() {
    const el = box(), all = el.querySelector("#vnAll"); if (!U() || !all) return; sync();
    if (!el.querySelector(".vt-bar")) {
      const top = el.scrollTop;
      all.insertAdjacentHTML("beforebegin", `<div class="vt-bar" role="group" aria-label="${L("Công cụ chọn nơi", "Planning tools")}">${Object.keys(VIEWS).map((v) => `<button type="button" data-tool="${v}" aria-haspopup="dialog">${ICON[v]}<span>${L(...VIEWS[v])}</span>${v === "wish" ? '<b class="vt-count" hidden></b>' : ""}</button>`).join("")}</div>`);
      for (const c of el.querySelectorAll(".vx-place")) c.firstElementChild.insertAdjacentHTML("afterend", heart(E.byId(c.dataset.at)));
      if (el.scrollTop !== top) el.scrollTop = top; // vn.js vừa trả lại chỗ đang cuộn, đừng để thanh này đẩy lệch
    }
    const id = SongVN.result?.place?.id, r = el.querySelector(".vn-reveal"); if (origin && origin.id !== id) origin = null;
    if (r && id && !r.querySelector(".vt-row")) {
      r.querySelector(".vn-go").insertAdjacentHTML("afterend", `<div class="vt-row"><button type="button" data-wish="${id}" aria-pressed="false">${ICON.wish}${L("Muốn đi", "Save")}</button><button type="button" data-tool-cmp="${id}">${ICON.cmp}${L("So sánh", "Compare")}</button></div>`);
      if (origin && !r.querySelector("[data-back]")) r.insertAdjacentHTML("afterbegin", `<button type="button" class="vx-back" data-tool="${origin.view}">‹ ${L("Về", "Back to")} ${L(...VIEWS[origin.view]).replace(/^./, (x) => x.toLowerCase())}</button>`);
    }
    const q = SongVN.result?.q; if (r && q?.open && !q.named.length && !r.querySelector("[data-tool-open]")) r.querySelector(".vt-row").insertAdjacentHTML("afterend", `<button type="button" class="vt-more" data-tool-open>${ICON.month}${L("Xem thêm nơi theo tháng, ngân sách, nơi xuất phát", "More places by month, budget and starting city")}</button>`);
    paint();
  }
  box().addEventListener("click", (e) => {
    const b = e.target.closest("button"), d = b?.dataset; if (!d) return;
    if (d.tool) open(d.tool); else if ("toolOpen" in d) openFor(SongVN.result.q);
    else if (d.toolCmp) { sync(); if (!cmp.includes(d.toolCmp)) { if (cmp.length >= MAX) cmp.pop(); cmp.push(d.toolCmp); } open("cmp"); }
    else if (d.wish) { toggleWish(d.wish); paint(); }
  });
  new MutationObserver(attach).observe(box(), { childList: true });
  document.addEventListener("song-info", () => { const d = $("#vnTools"); if (d?.open && U()) fill(); });
  // Giá vé vừa tải xong: tính lại các mục đang mở. Số người dùng tự nhập nằm trong edits nên không đổi; đang gõ dở thì chờ gõ xong.
  document.addEventListener("song-info", () => {
    if (!E.remember() || !U() || !VNPlan.of(P()) || !P().onboarded) return;
    const redo = () => { if (U() && VNPlan.of(P())) refreshAll(); }, a = document.activeElement;
    if (a?.closest?.(".panel") && a.matches("input,select,textarea")) a.addEventListener("blur", () => setTimeout(redo, 50), { once: true }); else redo();
  });

  /* ---------- chưa biết đi đâu ---------- */
  // Hỏi chung chung mà không nói mình ở đâu thì dùng nơi xuất phát trong hồ sơ
  const find0 = E.find;
  E.find = (raw) => { const q = typeof raw === "string" ? E.parse(raw) : raw; if (q.open && !q.named.length && !q.from && !q.fromPlace && U()) { sync(); q.from = from || null; } return find0(q); };
  // Từ câu hỏi chung mở Theo tháng với đúng tháng, số ngày, nơi ở, ngân sách vừa nói
  function openFor(q) {
    sync(); if (q.from) { from = q.from; own.add("from"); } if (q.days) { days = Math.min(10, q.days); own.add("days"); } if (q.month) { month = q.month; own.add("month"); }
    if (q.budget) limit = LIMITS.findLast((n) => n <= q.budget) || LIMITS[0];
    open("month");
  }

  /* ---------- Kế hoạch của nơi ngoài Đà Nẵng: bỏ chặng đi, về khi ở ngay đó; không bịa ngày khi chưa chọn ---------- */
  const build0 = buildItinerary;
  buildItinerary = function (u, plan = computePlan(u)) { const out = build0(u, plan); if (plan.home) out.days = out.days.map((d) => d.filter((x) => !/^(Đến Đà Nẵng|Bắt đầu chặng về)/.test(x.title))); return Object.assign(out, { vn: plan.vn, home: plan.home }); };
  const html0 = itineraryHtml;
  itineraryHtml = function (it) {
    let s = html0(it); if (!it.vn) return s;
    if (it.home) s = s.replace(/(<div class="day-head"><b>Ngày \d+) · [^<]+/g, "$1");
    if (!P().departDate) s = s.replace(/(<div class="day-head"><b>[^<]*<\/b>)<span>[^<]*<\/span>/g, "$1<span></span>");
    return s.replace(/<div class="day leftovers">[\s\S]*?<\/ul><\/div>/, () => `<div class="day leftovers" data-no-i18n><div class="day-head"><b>🗂️ ${L("Chưa xếp được giờ hợp", "No suitable time slot yet")}</b><span>${L("Tiền vé vẫn tính vào quỹ", "Tickets still count in the fund")}</span></div><ul class="leftover-list">${it.leftovers.map(({ it: x }) => { const { fee } = E.visit(x.id.slice(3)); return `<li><span>${x.emoji} ${esc(x.name)}</span><b${fee === 0 ? ' class="free"' : ""}>${fee ? fmt(fee) : fee === 0 ? L("Miễn phí", "Free") : L("Chưa rõ giá", "Price unknown")}</b></li>`; }).join("")}</ul></div>`);
  };
  const plan0 = renderExplore;
  renderExplore = function () { plan0.apply(this, arguments); if (U() && VNPlan.of(P()) && !P().departDate) for (const o of document.querySelectorAll("#planTripDay option")) o.textContent = o.textContent.replace(/ · .*/, ""); };
  document.addEventListener("song-lang", () => { if ($("#vnTools")?.open) shell(); });
  return { open, wishes, toggleWish, monthList, get compare() { return [...cmp]; } };
})();
