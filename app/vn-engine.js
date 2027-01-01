/* Bộ tính của SongVN: hiểu câu "muốn đi đâu", chấm điểm nơi đến, ước chi phí, chia lịch. Không dùng DOM hay mạng (tests/vn.test.mjs chạy thẳng). */
const VNEngine = (() => {
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, " ").trim();
  // "biển", "núi"… nói thẳng loại nơi muốn đến
  const KINDS = {
    song: ["bien", "dao", "tam bien", "lan bien", "lan ngam san ho", "hai san", "beach", "beaches", "sea", "island", "islands", "snorkeling", "diving"],
    may: ["nui", "cao nguyen", "san may", "ruong bac thang", "vung cao", "tay bac", "dong bac", "tay nguyen", "leo nui", "trekking", "mountain", "mountains", "highlands", "rice terraces", "hiking"],
    pho: ["thanh pho", "do thi", "city", "cities", "nightlife", "mua sam", "shopping"],
    den: ["di san", "co do", "lich su", "pho co", "co kinh", "heritage", "history", "ancient", "old town"],
    sen: ["mien tay", "song nuoc", "cho noi", "miet vuon", "vuon trai cay", "mekong", "floating market", "delta"],
    la: ["rung", "hang dong", "vuon quoc gia", "thien nhien hoang da", "forest", "jungle", "cave", "caves", "national park", "wildlife"],
  };
  const TAGS = {
    yentinh: ["yen tinh", "yen binh", "vang", "it nguoi", "chill", "nghi ngoi", "thu gian", "chua lanh", "quiet", "relax", "relaxing", "peaceful"],
    dongvui: ["dong vui", "soi dong", "vui choi", "an choi", "tiec tung", "lively", "party", "fun"],
    langman: ["lang man", "nguoi yeu", "cap doi", "trang mat", "hen ho", "romantic", "honeymoon", "couple"],
    giadinh: ["gia dinh", "tre em", "con nho", "em be", "bo me", "ong ba", "family", "kids", "children"],
    anuong: ["an uong", "am thuc", "do an", "an ngon", "food", "foodie", "street food"],
    songao: ["song ao", "chup anh", "chup hinh", "check in", "photo", "photos", "photography"],
    lanh: ["lanh", "mat me", "se lanh", "tranh nong", "cool", "cold"],
    sanmay: ["san may", "bien may", "cloud", "clouds"],
    leonui: ["leo nui", "trekking", "trek", "hiking", "chinh phuc", "climb"],
    phuot: ["phuot", "xe may", "deo", "motorbike", "loop", "road trip"],
    lan: ["lan", "lan ngam", "san ho", "diving", "snorkeling", "coral"],
    ruongbacthang: ["ruong bac thang", "lua chin", "mua lua", "rice terraces"],
    lichsu: ["lich su", "chien tranh", "history", "war"],
    tamlinh: ["tam linh", "di chua", "den chua", "hanh huong", "le chua", "temple", "pagoda", "spiritual"],
    tietkiem: ["re", "tiet kiem", "sinh vien", "gia re", "cheap", "budget"],
    caocap: ["sang", "cao cap", "resort", "luxury"],
    cuoituan: ["cuoi tuan", "weekend"],
    hoangso: ["hoang so", "nguyen so", "it khach", "off the beaten path", "remote"],
    hangdong: ["hang dong", "cave", "caves"], chonoi: ["cho noi", "floating market"], thac: ["thac", "waterfall"], ho: ["ho nuoc"], hoa: ["ngam hoa", "vuon hoa", "flowers"],
    caphe: ["ca phe", "cafe", "coffee"], caonguyen: ["cao nguyen", "highlands"], banlang: ["ban lang", "nguoi dan toc", "homestay", "ethnic"], phoco: ["pho co", "old town"], mietvuon: ["miet vuon", "vuon trai cay", "trai cay", "orchard"],
    muanuocnoi: ["mua nuoc noi"], nuilua: ["nui lua", "volcano"], muasam: ["mua sam", "shopping"], maohiem: ["mao hiem", "adventure"], thu: ["xem thu", "dong vat", "wildlife", "animals"],
  };
  const REGIONS = { bac: ["mien bac", "phia bac", "ngoai bac", "tay bac", "dong bac", "north", "northern"], trung: ["mien trung", "central"], tay: ["tay nguyen", "central highlands"], nam: ["mien nam", "phia nam", "trong nam", "mien tay", "south", "southern"] };
  const FAMOUS = new Set("halong sapa dalat phuquoc hoian hue hanoi hcm ninhbinh danang nhatrang hagiang phongnha cantho quynhon vungtau".split(" "));
  const has = (t, w) => t.includes(" " + w + " ");
  const km = (a, b) => { const r = Math.PI / 180, h = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
  const origin = (id) => { const o = Object.hasOwn(VN_ORIGINS, id || "") ? VN_ORIGINS[id] : null; return o && { id, name: o[0], lat: o[1], lon: o[2] }; };
  const byId = (id) => VN_PLACES.find((p) => p.id === id) || null;
  const names = VN_PLACES.flatMap((p) => [...new Set([norm(p.name), norm(p.name).replace(/^tp /, ""), ...p.alias.map(norm), ...[norm(p.name), ...p.alias].map((x) => x.replace(/ /g, "")).filter((x) => x.length > 4), ...p.sights.map(norm).filter((s) => s.length > 9)])].map((n, i) => ({ n, p, sight: p.sights.some((s) => norm(s) === n) && !p.alias.includes(n) }))).sort((a, b) => a.sight - b.sight || b.n.length - a.n.length);
  const FROM = /(?:^| )(?:tu|xuat phat|xuat phat tu|khoi hanh tu|di tu|gan|toi o|minh o|nha o|dang o|song o|em o|nhom o|bon minh o|sinh vien o|from|near|i m in|i am in|live in|based in|leaving)(?: tp| thanh pho)? $/;
  const NOT = /(?:^| )(?:khong|ko|k|chang|dung|ngoai|tru|chan|not|except|no)(?: (?!muon|nhung|ma |thi |nen|but|want)\w+){0,3} $/;

  function parse(raw) {
    const text = String(raw || "").slice(0, 400), low = text.toLowerCase();
    let t = " " + norm(text) + " ";
    const out = { text, days: 0, people: 0, month: 0, budget: 0, from: null, near: false, named: [], skip: [], kinds: [], tags: [], region: null };
    for (const { n, p } of names) {
      let at;
      while ((at = t.indexOf(" " + n + " ")) >= 0) {
        const before = t.slice(0, at + 1), isFrom = FROM.test(before);
        if (isFrom) { const o = Object.keys(VN_ORIGINS).find((k) => k === p.id || norm(VN_ORIGINS[k][0]).endsWith(n)); out.from = o || null; out.fromPlace = p.id; out.near = out.near || / (gan|near) $/.test(before); }
        else if (NOT.test(before)) out.skip.push(p.id);
        else if (!out.named.includes(p.id)) { out.named.push(p.id); (out.order ||= {})[p.id] = at; }
        t = t.slice(0, at + 1) + "#".repeat(n.length) + t.slice(at + 1 + n.length);
      }
    }
    out.named.sort((a, b) => out.order[a] - out.order[b]);
    for (const k of Object.keys(VN_ORIGINS)) if (!out.from && new RegExp(FROM.source.replace(/ \$$/, " ") + norm(VN_ORIGINS[k][0]).replace(/^tp /, "") + " ").test(t)) out.from = k;
    let m;
    if ((m = / (\d{1,2}) ?(?:ngay|n|days?)(?: |\d)/.exec(t))) out.days = Math.min(21, +m[1]);
    else if (/ (cuoi tuan|weekend) /.test(t)) out.days = 2;
    else if (/ (mot|1|a|one) (tuan|week) /.test(t)) out.days = 7;
    if ((m = / (\d{1,3}) ?(?:nguoi|ng|ban|dua|people|persons|of us|friends|pax) /.exec(t))) out.people = Math.min(99, +m[1]);
    else if (/ (cap doi|nguoi yeu|vo chong|hai vo chong|trang mat|couple|honeymoon) /.test(t)) out.people = 2;
    else if (/ (mot minh|solo|alone) /.test(t)) out.people = 1;
    if ((m = / (?:thang|t) ?(1[0-2]|[1-9]) /.exec(t))) out.month = +m[1];
    else { const en = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"].findIndex((x) => new RegExp("\\b(?:in |on )?" + x + "\\b").test(low) && (x !== "may" || /\bin may\b/.test(low))); if (en >= 0) out.month = en + 1; else if (/ (mua he|he nay|nghi he|summer) /.test(t)) out.month = 7; else if (/ (tet|nghi tet) /.test(t)) out.month = 2; else if (/ (mua dong|winter|noel|giang sinh|christmas) /.test(t)) out.month = 12; else if (/ (mua thu|autumn) /.test(t)) out.month = 10; else if (/ (mua xuan|spring) /.test(t)) out.month = 3; }
    if ((m = /(\d+(?:[.,]\d+)?)\s*(?:triệu|trieu|tr|củ|million)(?![a-zà-ỹ])/i.exec(text))) out.budget = Math.round(parseFloat(m[1].replace(",", ".")) * 1e6);
    // "không thích biển": gạt loại đó ra thay vì cộng điểm
    const neg = (w) => NOT.test(t.slice(0, t.indexOf(" " + w + " ") + 1));
    for (const [k, ws] of Object.entries(KINDS)) { const w = ws.find((w) => has(t, w)); if (w) (neg(w) ? (out.noKinds ||= []) : out.kinds).push(k); }
    for (const [k, ws] of Object.entries(TAGS)) { const w = ws.find((w) => has(t, w)); if (w && !neg(w)) out.tags.push(k); }
    for (const [k, ws] of Object.entries(REGIONS)) if (ws.some((w) => has(t, w))) out.region = k;
    // Tây Bắc và miền Tây là hai nơi khác nhau
    if (has(t, "tay nguyen") || has(t, "central highlands")) out.region = "tay";
    if (/ (gan day|gan nha|di gan|nearby|close by) /.test(t)) out.near = true;
    return out;
  }

  function score(p, q) {
    if (q.skip.includes(p.id) || q.fromPlace === p.id || q.noKinds?.includes(p.guide)) return null;
    const why = []; let s = FAMOUS.has(p.id) ? 4 : 0;
    if (q.kinds.length) { if (q.kinds.includes(p.guide)) { s += 40; why.push("kind"); } else if (q.kinds.includes("song") && p.tags.includes("bien") || q.kinds.includes("la") && p.tags.some((t) => ["rung", "hangdong"].includes(t)) || q.kinds.includes("may") && p.tags.includes("nui") || q.kinds.includes("den") && p.tags.some((t) => ["disan", "lichsu", "phoco"].includes(t)) || q.kinds.includes("pho") && p.tags.includes("thanhpho")) s += 24; }
    const hit = q.tags.filter((t) => p.tags.includes(t)); s += hit.length * 14; if (hit.length) why.push("tags");
    if (q.region) { if (p.region === q.region) { s += 22; why.push("region"); } else s -= 22; }
    if (q.month) { if (p.months.includes(q.month)) { s += 12; why.push("month"); } else s -= 14; }
    const o = origin(q.from) || (q.fromPlace && byId(q.fromPlace));
    if (o) {
      const d = km(o, p) * 1.3;
      if (q.near || q.days && q.days <= 2) { s += d < 130 ? 20 : d < 330 ? 12 : -Math.min(40, d / 20); if (d < 330) why.push("near"); }
      else s -= Math.min(10, d / 200);
    }
    if (q.days && q.days <= 2 && p.island) s -= 8;
    return { p, s, why, hit };
  }
  // Kết quả: exact (nói đúng tên), match (chấm theo sở thích), none (không đủ thông tin; không đoán bừa)
  function find(raw) {
    const q = typeof raw === "string" ? parse(raw) : raw;
    const signal = q.kinds.length + q.tags.length + (q.region ? 1 : 0) + (q.near ? 1 : 0) + (q.month ? 1 : 0);
    const ranked = VN_PLACES.map((p) => score(p, q)).filter(Boolean).sort((a, b) => b.s - a.s || a.p.id.localeCompare(b.p.id));
    if (q.named.length) {
      const place = byId(q.named[0]), alt = q.named.slice(1).map(byId);
      // Nói rõ nơi rồi thì gợi ý nơi gần đó để ghép chuyến
      const near = VN_PLACES.filter((p) => p !== place && !q.skip.includes(p.id) && p.id !== q.fromPlace).sort((a, b) => km(place, a) - km(place, b));
      for (const p of near) if (alt.length < 3 && !alt.includes(p)) alt.push(p);
      return { type: "exact", q, place, why: score(place, { ...q, skip: [] })?.why || [], hit: [], alt: alt.slice(0, 3) };
    }
    if (!signal) return { type: "none", q, place: null, why: [], hit: [], alt: [] };
    const top = ranked[0];
    return { type: "match", q, place: top.p, why: top.why, hit: top.hit, alt: ranked.slice(1, 4).map((r) => r.p) };
  }

  // Đơn giá giả định cho một người, chỉ để hình dung; người dùng sửa được từng dòng.
  const LEVELS = { save: { stay: 200e3, food: 200e3, fun: 150e3 }, mid: { stay: 400e3, food: 350e3, fun: 300e3 }, high: { stay: 900e3, food: 600e3, fun: 600e3 } };
  const r10 = (n) => Math.round(n / 1e4) * 1e4;
  function travel(place, fromId) {
    const o = origin(fromId); if (!o) return null;
    const line = km(o, place), road = Math.round(line * 1.35 / 10) * 10, same = line < 15, fly = road > 700 || place.island && road > 500;
    return { from: o.name, line, road, same, mode: same ? "local" : fly ? (place.air ? "fly" : "flybus") : road > 350 ? "night" : "bus", boat: place.island && !(fly && place.air && ["phuquoc", "condao"].includes(place.id)) };
  }
  function cost(place, { days = 3, level = "mid", from = null, edits = {} } = {}) {
    const v = LEVELS[level] || LEVELS.mid, t = travel(place, from);
    const go = !t ? 0 : t.same ? 0 : t.mode.startsWith("fly") ? 1.2e6 + t.line * 1500 + (t.mode === "flybus" ? 250e3 : 0) : t.road * 2 * 1000;
    const lines = { go: r10(go + (t?.boat ? 500e3 : 0)), stay: r10(v.stay * Math.max(0, days - 1)), food: r10(v.food * days), fun: r10(v.fun * days) };
    for (const k of Object.keys(lines)) if (Number.isFinite(edits[k]) && edits[k] >= 0) lines[k] = edits[k];
    lines.spare = Number.isFinite(edits.spare) && edits.spare >= 0 ? edits.spare : r10((lines.go + lines.stay + lines.food + lines.fun) * .1);
    return { lines, total: Object.values(lines).reduce((a, b) => a + b, 0), travel: t };
  }
  // Chia điểm chơi: ngày đến và ngày về nhẹ hơn
  function schedule(place, days) {
    const n = Math.max(1, Math.min(14, days | 0)), all = [...place.sights], foods = place.foods, out = [];
    const room = Array.from({ length: n }, (_, i) => n === 1 ? 4 : i === 0 ? 2 : i === n - 1 ? 1 : 3);
    // mỗi ngày một điểm trước, rồi mới thêm vào những ngày còn trống
    const count = room.map(() => 0);
    for (let left = Math.min(all.length, room.reduce((a, b) => a + b, 0)), i = 0; left > 0; i++) if (count[i % n] < room[i % n]) { count[i % n]++; left--; }
    for (let i = 0; i < n; i++) out.push({ sights: all.splice(0, count[i]), food: foods[i % foods.length], first: i === 0, last: i === n - 1 && n > 1 });
    return { days: out, extra: all };
  }
  const monthly = (total, paid, start, today = new Date()) => { const left = Math.max(0, total - paid), d = start ? Math.ceil((new Date(start + "T00:00:00") - today) / 864e5) : 0, months = Math.max(1, Math.floor(d / 30)); return { left, days: d, months, each: Math.ceil(left / months / 1e4) * 1e4 }; };
  return { norm, parse, find, cost, travel, schedule, monthly, byId, origin, km, LEVELS };
})();

/* VNPlan: ngày đi, dự toán và lịch của chuyến ngoài Đà Nẵng, trả về đúng khuôn của tripWindow và calculateBudget (functions/budget.js),
   nhờ vậy Tổng quan, Kế hoạch, Hồ sơ, Nhóm, lịch góp dùng chung một mã cho mọi nơi đến. */
const VNPlan = (() => {
  const E = VNEngine, MIN = 60000, DAY = 86400000, LV = { save: "save", normal: "mid", comfy: "high" };
  const of = (profile) => profile?.trip && profile.trip !== "danang" ? E.byId(profile.trip) : null;
  // Chuyến Đà Nẵng có bảng giá thật từ Hà Nội; đi từ nơi khác thì ước tính như mọi nơi
  const away = (profile) => (!profile?.trip || profile.trip === "danang") && profile?.from && profile.from !== "hanoi" ? E.byId("danang") : null;
  const target = (profile) => of(profile) || away(profile);
  const items = (p) => [
    ...p.sights.map((name, i) => ({ id: `vn-${p.id}-s${i}`, cat: "place", emoji: "📍", name, area: p.name, desc: "", price: 0, unit: "lượt", priceNote: "Chưa có giá", src: "danh mục của Sóng" })),
    ...p.foods.map((name, i) => ({ id: `vn-${p.id}-f${i}`, cat: "food", emoji: "🍜", name, area: p.name, desc: "", price: 0, unit: "phần", priceNote: "Chưa có giá", src: "danh mục của Sóng" })),
  ];
  const all = (p) => Object.fromEntries(items(p).map((x) => [x.id, 1]));
  // Phương tiện hợp lý từ nơi xuất phát: xe (mọi nơi có đường), máy bay khi xa
  function options(p, from) {
    const t = E.travel(p, from), r = (n) => Math.round(n / 1e4) * 1e4, out = [];
    const boat = t?.boat ? 500e3 : 0, fly = t && t.line > 280;
    out.push({ key: "bus", label: t?.same ? "🛵 Đi lại trong vùng" : "🚌 Xe khách, xe riêng hoặc tàu hỏa", amount: !t || t.same ? 0 : r(t.road * 2 * 1000 + boat), minutes: !t || t.same ? 30 : Math.max(60, Math.round(t.road / 50 * 60)) + (p.island ? 120 : 0) });
    if (fly) out.push({ key: "plane", label: p.air ? "✈️ Máy bay" : "✈️ Máy bay rồi đi xe tiếp", amount: r(1.2e6 + t.line * 1500 + (p.air ? 0 : 250e3) + boat), minutes: p.air ? 210 : 330 });
    return out;
  }
  const best = (p, from) => { const o = options(p, from), t = E.travel(p, from); return o.length > 1 && (t.road > 700 || p.island && t.road > 500) ? "plane" : "bus"; };
  const chosen = (p, profile) => { const o = options(p, profile.from), want = profile.travel === "plane" ? "plane" : profile.travel ? "bus" : ""; return o.find((x) => x.key === want) || o.find((x) => x.key === best(p, profile.from)); };
  function window(profile, TRIP) {
    const p = target(profile), go = chosen(p, profile), transit = go.minutes * MIN;
    const start = tripTimestamp(profile.departDate, profile.departTime || "07:00"), finish = tripTimestamp(profile.returnDate, profile.returnTime || "21:00");
    const confirmed = Number.isFinite(start) && Number.isFinite(finish) && finish - start > 2 * transit && finish - start < 366 * DAY;
    const fallback = Number.isFinite(start) ? tripDayStart(start) : tripTimestamp(TRIP.departureDate), nights = Math.max(0, Math.min(20, (profile.days || 3) - 1));
    const arrival = confirmed ? start + transit : fallback + 10 * 60 * MIN, leave = confirmed ? finish - transit : fallback + nights * DAY + 16 * 60 * MIN;
    const firstDay = tripDayStart(arrival), lastDay = tripDayStart(leave);
    return { confirmed, mode: go.key, transit, arrival, leave, firstDay, lastDay, start: confirmed ? start : fallback, finish: confirmed ? finish : leave + transit, nights: (lastDay - firstDay) / DAY, rentalDays: of(profile) ? 0 : confirmed ? Math.ceil((leave - arrival) / DAY) : nights + 1 };
  }
  function days(p, trip, plan) {
    const list = items(p), sights = list.filter((x) => x.cat === "place" && plan?.[x.id] > 0), foods = list.filter((x) => x.cat === "food" && plan?.[x.id] > 0), out = [], room = [];
    for (let day = trip.firstDay; day <= trip.lastDay; day += DAY) {
      const s = tripDaySlots(trip, day); out.push({ day, visits: [], meals: s.meals }); room.push([510, 870, 630, 975, 1180].filter((m) => s.fits(m, 75)).slice(0, 4));
    }
    const count = room.map(() => 0);
    for (let left = Math.min(sights.length, room.reduce((a, b) => a + b.length, 0)), i = 0; left > 0; i++) { const k = i % room.length; if (count[k] < room[k].length) { count[k]++; left--; } }
    let at = 0, meal = 0;
    out.forEach((d, i) => {
      for (const minute of room[i].slice(0, count[i]).sort((a, b) => a - b)) d.visits.push({ minute, length: 75, item: sights[at++], price: 0 });
      for (const [minute, , label] of d.meals) d.visits.push({ minute, length: 45, meal: true, label, item: foods.length ? foods[meal++ % foods.length] : null, price: 0 });
      d.visits.sort((a, b) => a.minute - b.minute); delete d.meals;
    });
    return { days: out, leftovers: sights.slice(at).map((it) => ({ it, n: 1 })) };
  }
  function budget(u, { CONTINGENCY_RATE, CAT_LABEL, TRIP }) {
    const profile = u.profile, p = of(profile), trip = window(profile, TRIP), go = chosen(p, profile), v = E.LEVELS[LV[profile.budget] || "mid"], n = trip.nights + 1, edits = profile.edits || {};
    const own = (k, auto) => Number.isFinite(edits[k]) && edits[k] >= 0 ? edits[k] : Math.round(auto / 1000) * 1000;
    const made = days(p, trip, u.plan), meals = made.days.flatMap((d) => d.visits.filter((x) => x.meal));
    const from = E.origin(profile.from), stayTotal = own("stay", v.stay * trip.nights), foodTotal = own("food", v.food * Math.max(1, meals.length / 3)), activityTotal = own("fun", v.fun * n), transitTotal = own("go", go.amount);
    const note = (k) => Number.isFinite(edits[k]) ? "Bạn đã nhập" : "Mức giả định, sửa được ở Kế hoạch";
    const lines = [
      { key: "go", group: "🚌 Đi lại", label: `${from ? from.name + " ⇄ " : ""}${p.name}: ${go.label} (khứ hồi)`, amount: transitTotal, note: from ? note("go") : "Chưa chọn nơi xuất phát" },
      { key: "stay", group: "🏨 Chỗ ở", label: `Phòng dự trù · ${trip.nights} đêm`, amount: stayTotal, note: note("stay") },
      { key: "food", group: CAT_LABEL.food, label: `${meals.length || 3} bữa ăn`, amount: foodTotal, note: note("food") },
      { key: "fun", group: CAT_LABEL.place, label: `Vé và đi lại tại chỗ · ${n} ngày`, amount: activityTotal, note: note("fun") },
    ];
    const subtotal = lines.reduce((a, x) => a + x.amount, 0), contingency = Math.ceil(subtotal * CONTINGENCY_RATE / 1000) * 1000, fund = subtotal + contingency;
    const personal = [["gear", "👕 Quần áo, đồ đi chơi", profile.gearAmt], ["shop", "🎁 Quà, mua sắm", profile.shopAmt]].map(([id, label, a]) => ({ id, label, amount: Number.isFinite(a) ? a : 0 })), personalTotal = personal.reduce((a, x) => a + x.amount, 0);
    return { vn: true, lines, subtotal, contingency, fund, personal, personalTotal, tripTotal: fund + personalTotal, fare: lines[0], transitTotal, rental: 0, trip, days: made.days, hotelNights: [], lodging: { name: "Phòng dự trù", rate: v.stay, guests: 2, rooms: 1, allocations: [], capacity: 2 }, stayTotal, stayGroupTotal: stayTotal, foodTotal, activityTotal, mealCount: meals.length, mealReserve: 0, leftovers: made.leftovers, unscheduledTotal: 0 };
  }
  return { of, away, target, items, all, options, best, chosen, window, budget };
})();
