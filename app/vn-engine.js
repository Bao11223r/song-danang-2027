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
  // "ở Đà Nẵng đi đâu gần": đang ở đó và hỏi nơi khác
  const HERE = /(?:^| )(?:o|in)(?: tp| thanh pho)? $/, ASK = / (di dau|di choi dau|nen di|dau gan|cho nao gan|noi nao gan|where (?:to|should|can)) /;
  // Chưa biết đi đâu, nhờ gợi ý
  const OPEN = / (di dau|di choi dau|noi nao|cho nao|dau dep|dau vui|goi y|chua biet|khong biet|chua nghi ra|di dau cung duoc|where (?:to|should|can)|anywhere|suggest|recommend|not sure|no idea) /;
  // Chữ không nói gì về nơi muốn đến. Còn chữ lạ ("đi Paris 3 ngày") thì không được đoán bừa.
  const FILLER = new Set("toi minh em anh chi ban tui bon nhom nguoi la o tu di den choi du lich muon thich can co khoang tam chi duoi tren moi mot hai ngay dem n d tuan cuoi thang nay sau toi trieu tr cu k trieu dong ngan sach budget nam ta va voi cho thi nha nhe a for from with and i we m am in on days day nights night people million to a the trip go want live have per person under around about".split(" "));
  const NOT = /(?:^| )(?:khong|ko|k|chang|dung|ngoai|tru|chan|not|except|no)(?: (?!muon|nhung|ma |thi |nen|but|want)\w+){0,3} $/;

  function parse(raw) {
    const text = String(raw || "").slice(0, 400), low = text.toLowerCase();
    let t = " " + norm(text) + " ";
    const out = { text, days: 0, people: 0, month: 0, budget: 0, from: null, near: false, named: [], skip: [], kinds: [], tags: [], region: null };
    for (const { n, p } of names) {
      let at;
      while ((at = t.indexOf(" " + n + " ")) >= 0) {
        const before = t.slice(0, at + 1), isFrom = FROM.test(before) || HERE.test(before) && ASK.test(t.slice(at + n.length + 1));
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
    if (/ (gan day|gan nha|di gan|dau gan|cho nao gan|noi nao gan|nearby|close by|near here) /.test(t)) out.near = true;
    out.open = OPEN.test(t);
    if (!out.month) { const now = new Date().getMonth(); if (/ (mua nay|thang nay|dip nay|bay gio|this month|right now|this season) /.test(t)) out.month = now + 1; else if (/ (thang sau|thang toi|next month) /.test(t)) out.month = (now + 1) % 12 + 1; }
    if (!out.open && !out.named.length && (out.days || out.budget) && (out.from || out.fromPlace || out.budget)) { // chỉ nói số ngày, số tiền, nơi ở: cũng là đang nhờ gợi ý
      const o = out.from ? norm(VN_ORIGINS[out.from][0]).split(" ") : []; out.open = !t.split(" ").some((w) => w && !/[\d#]/.test(w) && !FILLER.has(w) && !o.includes(w));
    }
    return out;
  }

  function score(p, q) {
    if (q.skip.includes(p.id) || q.fromPlace === p.id || q.from === p.id || q.noKinds?.includes(p.guide)) return null;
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
    if (q.budget) { const c = cost(p, { days: q.days || 3, from: o && q.from }).total; if (c <= q.budget) { s += 15; why.push("budget"); } else s -= Math.min(45, 12 + (c / q.budget - 1) * 60); } // cùng phép tính với dòng chi phí người dùng thấy
    return { p, s, why, hit };
  }
  // Kết quả: exact (nói đúng tên), match (chấm theo sở thích), none (không đủ thông tin; không đoán bừa)
  function find(raw) {
    const q = typeof raw === "string" ? parse(raw) : raw;
    const signal = q.kinds.length + q.tags.length + (q.region ? 1 : 0) + (q.near ? 1 : 0) + (q.month ? 1 : 0) + (q.open ? 1 : 0);
    if (q.open && !q.named.length && !q.month) q.month = new Date().getMonth() + 1; // chưa nói tháng thì gợi ý nơi đang vào mùa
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

  // Đơn giá giả định cho một người, chỉ để hình dung; người dùng sửa được từng dòng. local: đi lại tại chỗ một ngày, chưa gồm vé.
  const LEVELS = { save: { stay: 200e3, food: 200e3, local: 80e3 }, mid: { stay: 400e3, food: 350e3, local: 150e3 }, high: { stay: 900e3, food: 600e3, local: 300e3 } };
  const r10 = (n) => Math.round(n / 1e4) * 1e4, r1 = (n) => Math.round(n / 1e3) * 1e3;
  function travel(place, fromId) {
    const o = origin(fromId); if (!o) return null;
    const line = km(o, place), road = Math.round(line * 1.35 / 10) * 10, same = line < 15, fly = road > 700 || place.island && road > 500;
    return { from: o.name, line, road, same, mode: same ? "local" : fly ? (place.air ? "fly" : "flybus") : road > 350 ? "night" : "bus", boat: place.island && !(fly && place.air && ["phuquoc", "condao"].includes(place.id)) };
  }
  // Phương tiện hợp lý từ nơi xuất phát: xe (mọi nơi có đường), máy bay khi xa. minutes: một chiều
  function options(p, from) {
    const t = travel(p, from), out = [], boat = t?.boat ? 500e3 : 0;
    out.push({ key: "bus", label: t?.same ? "🛵 Đi lại trong vùng" : "🚌 Xe khách, xe riêng hoặc tàu hỏa", amount: !t || t.same ? 0 : r10(t.road * 2 * 1000 + boat), minutes: !t ? 30 : t.same ? 0 : Math.max(60, Math.round(t.road / 50 * 60)) + (p.island ? 120 : 0) });
    if (t && t.line > 280) out.push({ key: "plane", label: p.air ? "✈️ Máy bay" : "✈️ Máy bay rồi đi xe tiếp", amount: r10(1.2e6 + t.line * 1500 + (p.air ? 0 : 250e3) + boat), minutes: p.air ? 210 : 330 });
    return out;
  }
  const best = (p, from) => { const o = options(p, from), t = travel(p, from); return o.length > 1 && (t.road > 700 || p.island && t.road > 500) ? "plane" : "bus"; };
  const ride = (p, from, want) => { const o = options(p, from), k = want === "plane" ? "plane" : want ? "bus" : ""; return o.find((x) => x.key === k) || o.find((x) => x.key === best(p, from)); };

  /* ---------- giá vé và giờ nên đi (VNInfo) ----------
     VNInfo chỉ tải khi cần, nên giá và giờ của lần tải trước được giữ trên máy: mở lại app là quỹ đúng ngay, không nhảy số khi dữ liệu về. */
  const KEEP = "song.vnfee";
  let kept = {}; try { kept = JSON.parse(localStorage.getItem(KEEP)) || {}; } catch {}
  // Chữ "Nên đi" → các buổi trong ngày. Chỉ nói mùa hay tháng thì không có buổi nào.
  const TIMES = [[/tránh trưa( nắng)?/g, ""], [/bình minh|sunrise|\bdawn/g, "dawn"], [/sáng sớm|tới sớm|khởi hành sớm|early morning|\bearly\b(?! afternoon)/g, "early"], [/hoàng hôn|sunset/g, "sunset"], [/chiều tối|\bdusk/g, "sunset evening"],
    [/chiều muộn|chiều mát|cuối chiều|sau 1[567] giờ|late afternoon|after [345] ?p\.?m/g, "late"], [/chiều|afternoon/g, "afternoon"], [/trưa|ngày mưa|midday|\bnoon|rainy/g, "noon"], [/sáng|morning/g, "morning"], [/(^|[^\p{L}])(tối|đêm)(?!\p{L})|evening|\bnight|after dark/gu, "evening"]];
  function times(text) { let t = String(text || "").normalize("NFC").toLowerCase(); const out = new Set(); for (const [re, k] of TIMES) t = t.replace(re, () => { k.split(" ").forEach((x) => x && out.add(x)); return " # "; }); return [...out]; }
  const GATED = new Set(["ditich", "baotang", "vuichoi"]); // nơi có cổng, có vé: thường chưa mở lúc 6 giờ, kể cả khi nên đi sáng sớm (chợ thì khác)
  // Một vé dùng cho nhiều điểm: chỉ tính một lần, lấy mức cao nhất trong nhóm
  const SHARED = [["hoian-s0", "hoian-s1", "hoian-s2"], ["halong-s0", "halong-s1", "halong-s2"], ["bachma-s0", "bachma-s1", "bachma-s2"], ["cattien-s2", "cattien-s4", "cattien-s5"]];
  const live = (key) => typeof VNInfo === "undefined" ? null : VNInfo.item(key);
  // fee: tiền một người (giá khoảng thì lấy trung bình) · null: có vé, chưa rõ giá · undefined: chưa có dữ liệu
  function visit(key) {
    const it = live(key), old = kept[key], x = it?.price; if (!it) return old ? { fee: old[0], at: old[1], after: old[2], gate: old[3], real: old[4] || 0, lo: old[5] ?? old[0], hi: old[6] ?? old[0] } : { fee: undefined, at: [], after: 0, gate: 0, real: 0 };
    const fee = !x ? undefined : x.free ? 0 : x.lo === null ? null : r1((x.lo + x.hi) / 2);
    return { fee, lo: x?.lo, hi: x?.hi, real: x?.url ? 1 : 0, gate: GATED.has(it.kind) || fee !== 0 && it.kind !== "cho" ? 1 : 0, ...(it.lang === "en" && old ? { at: old[1], after: old[2] } : { at: times(it.when), after: /trước hoặc sau khi|^sau khi xuống/i.test(it.when) ? 1 : 0 }) };
  }
  // Gọi khi VNInfo tải xong. Trả về true nếu giá hoặc giờ khác lần trước, tức là cần tính lại.
  function remember() {
    const now = {}; for (const p of VN_PLACES) for (const [t, list] of [["s", p.sights], ["f", p.foods]]) list.forEach((_, i) => { const k = `${p.id}-${t}${i}`, v = visit(k); if (v.fee !== undefined) now[k] = [v.fee, v.at, v.after, v.gate, v.real, v.lo, v.hi]; });
    const text = JSON.stringify(now), changed = text !== JSON.stringify(kept); kept = now; if (changed) try { localStorage.setItem(KEEP, text); } catch {} return changed;
  }
  // Vé của các điểm đang chọn. plan: {"vn-sapa-s0": 1…}; không có thì tính mọi điểm
  // Tiền vé thực trả của từng điểm: nhóm dùng chung vé thì điểm đầu chịu cả vé, các điểm sau là 0
  function charges(keys) {
    const out = new Map(keys.map((k) => [k, visit(k).fee || 0]));
    for (const g of SHARED) { const mine = g.filter((k) => out.has(k)); if (mine.length < 2) continue; const top = Math.max(...mine.map((k) => out.get(k))); mine.forEach((k, i) => out.set(k, i ? 0 : top)); }
    return out;
  }
  // real: phần đã tra · phần còn lại của total là ước tính
  function tickets(p, plan) {
    const out = { total: 0, real: 0, paid: 0, free: 0, unknown: 0, waiting: 0 }, count = new Map();
    p.sights.forEach((_, i) => { const k = `${p.id}-s${i}`, n = plan ? plan["vn-" + k] || 0 : 1; if (n > 0) count.set(k, n); });
    const pay = charges([...count.keys()]);
    for (const [k, n] of count) { const { fee, real } = visit(k), x = pay.get(k) * n; out.total += x; if (real) out.real += x; if (fee > 0) out.paid++; else out[fee === 0 ? "free" : fee === null ? "unknown" : "waiting"]++; }
    return out;
  }
  /* Tiền ăn: mỗi ngày một bữa sáng kèm nước uống (giả định) và hai bữa chính, lần lượt theo các món đang chọn, đúng thứ tự trong lịch.
     Tiết kiệm lấy giá thấp của món, vừa phải lấy giữa, thoải mái lấy cao. Món vặt rẻ hơn mức tối thiểu một bữa thì tính mức tối thiểu. Chưa có giá món nào thì trả null. */
  const MEAL = { save: [60e3, 50e3], mid: [110e3, 80e3], high: [200e3, 150e3] };
  function meals(p, plan, days, level) {
    const [extra, least] = MEAL[level] || MEAL.mid, list = p.foods.map((name, i) => ({ id: `vn-${p.id}-f${i}`, key: `${p.id}-f${i}` })).filter((x) => plan ? plan[x.id] > 0 : true).map((x) => ({ ...x, v: visit(x.key) }));
    if (!list.some((x) => x.v.fee > 0)) return null;
    const one = list.map(({ v }) => ({ amount: v.fee > 0 ? Math.max(least, r1(level === "save" ? v.lo || v.fee : level === "high" ? v.hi || v.fee : v.fee)) : least, real: v.fee > 0 && v.real }));
    const all = Array.from({ length: days * 2 }, (_, i) => one[i % one.length]), main = all.reduce((a, x) => a + x.amount, 0);
    return { all, main, extra: extra * days, real: all.reduce((a, x) => a + (x.real ? x.amount : 0), 0), total: main + extra * days };
  }
  /* BỘ TÍNH DUY NHẤT: Đi đâu, Muốn đi, Theo tháng, So sánh và Kế hoạch đều gọi hàm này, nên cùng đầu vào thì cùng tổng.
     days: số ngày ở nơi đến · travel: "plane"/"bus" nếu đã chọn · plan: điểm đang chọn · edits: số người dùng tự nhập, luôn được giữ. */
  function cost(place, { days = 3, level = "mid", from = null, travel: want = null, plan = null, edits = {} } = {}) {
    const v = LEVELS[level] || LEVELS.mid, t = travel(place, from), go = ride(place, from, want), fee = tickets(place, plan), local = v.local * days, eat = meals(place, plan, days, level);
    const lines = { go: go.amount, stay: t?.same ? 0 : v.stay * Math.max(0, days - 1), food: eat ? eat.total : v.food * days, fun: local + fee.total };
    for (const k of Object.keys(lines)) if (Number.isFinite(edits?.[k]) && edits[k] >= 0) lines[k] = edits[k];
    const rate = typeof CONTINGENCY_RATE === "undefined" ? .05 : CONTINGENCY_RATE, sub = lines.go + lines.stay + lines.food + lines.fun;
    lines.spare = Math.ceil(sub * Math.round(rate * 1e4) / 1e7) * 1e3;
    return { lines, total: sub + lines.spare, travel: t, go, tickets: fee, local, eat };
  }

  /* ---------- xếp lịch theo "Nên đi" ----------
     Mỗi ngày có sáu khung: 6:00, 8:30, 10:30, 14:30, chiều muộn (16:15, hoặc 17:00 để ngắm hoàng hôn), 19:40. Số dưới đây là độ lệch giữa khung và buổi nên đi;
     lệch quá MAX_OFF thì để "chưa xếp được" chứ không xếp sai giờ. Khung 6:00 và 19:40 chỉ dùng cho điểm hợp giờ đó.
     App chưa có tọa độ từng điểm nên chưa gom theo quãng đường. */
  const SLOTS = [360, 510, 630, 870, 975, 1180], DUSK = 1020, MAX_OFF = 2;
  const OFF = { dawn: [0, 2, 5, 7, 7, 9], early: [0, 1, 3, 5, 6, 9], morning: [1, 0, 0, 3, 4, 9], noon: [6, 3, 1, 0, 2, 7], afternoon: [9, 4, 3, 0, 0, 6], late: [9, 6, 5, 1, 0, 4], sunset: [9, 7, 6, 2, 0, 3], evening: [9, 9, 9, 6, 2, 0], any: [6, 0, 0, 0, 0, 6] };
  // list: [{key}] · fits(ngày, phút, dài) · trả về [{i, day, minute}] và các chỉ số chưa xếp được
  function arrange(list, count, fits, length = 75) {
    const used = new Set(), load = Array(count).fill(0), where = new Map(), out = [];
    const jobs = list.map(({ key }, i) => { const { at, after, gate } = visit(key), kinds = at.length ? at : ["any"], off = SLOTS.map((_, s) => s === 0 && gate ? 9 : Math.min(...kinds.map((k) => OFF[k][s]))); return { i, off, after, dusk: kinds.includes("sunset"), room: off.filter((x) => x <= 1).length }; });
    jobs.sort((a, b) => a.after - b.after || a.room - b.room || a.i - b.i); // điểm kén giờ được chọn trước
    for (const j of jobs) {
      let pick = null;
      for (let d = 0; d < count; d++) SLOTS.forEach((m, s) => {
        const minute = s === 4 && j.dusk ? DUSK : m; if (j.off[s] > MAX_OFF || used.has(d + ":" + s) || !fits(d, minute, length)) return;
        const v = j.off[s] + load[d] * .6 + d * .01 + s * .001 - (j.after && where.get(j.i - 1) === d ? 5 : 0); if (!pick || v < pick.v) pick = { v, d, s, minute };
      });
      if (!pick) continue;
      used.add(pick.d + ":" + pick.s); load[pick.d]++; where.set(j.i, pick.d); out.push({ i: j.i, day: pick.d, minute: pick.minute });
    }
    return { visits: out, left: list.map((_, i) => i).filter((i) => !where.has(i)) };
  }
  const monthly = (total, paid, start, today = new Date()) => { const left = Math.max(0, total - paid), d = start ? Math.ceil((new Date(start + "T00:00:00") - today) / 864e5) : 0, months = Math.max(1, Math.floor(d / 30)); return { left, days: d, months, each: Math.ceil(left / months / 1e4) * 1e4 }; };
  const goodMonths = (p) => { const s = new Set(p.months), runs = []; for (let m = 1; m <= 12; m++) if (s.has(m) && !s.has((m + 10) % 12 + 1)) { let e = m; while (s.has(e % 12 + 1) && e % 12 + 1 !== m) e = e % 12 + 1; runs.push(m === e ? `tháng ${m}` : `tháng ${m}–${e}`); } return runs.join(" và ") || "quanh năm"; };
  return { norm, parse, find, goodMonths, cost, travel, options, best, ride, tickets, charges, visit, times, remember, arrange, monthly, byId, origin, km, LEVELS };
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
  const { options, best } = E, chosen = (p, profile) => E.ride(p, profile.from, profile.travel);
  const L = (vi, e) => typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi" ? e : vi;
  const home = (p, profile) => Boolean(E.travel(p, profile.from)?.same); // ở ngay nơi đến: không có chặng đi, chặng về, tiền phòng
  // Ước tính nhanh cho một nơi. Nơi đó đã có chuyến thì tính theo các điểm và phương tiện đang chọn trong chuyến đó, để khớp với Kế hoạch.
  function quick(u, p, { days, level, from }) {
    const q = u?.profile, mine = q?.trip === p.id ? { plan: u.plan, p: q } : u?.tripBox?.[p.id] ? { plan: u.tripBox[p.id].u?.plan, p: u.tripBox[p.id].p } : null;
    return E.cost(p, { days, level, from, plan: mine?.plan && Object.keys(mine.plan).length && p.id !== "danang" ? mine.plan : null, travel: from && from === q?.from ? mine?.p?.travel : null });
  }
  function window(profile, TRIP) {
    const p = target(profile), go = chosen(p, profile), transit = go.minutes * MIN, near = home(p, profile);
    const start = tripTimestamp(profile.departDate, profile.departTime || "07:00"), finish = tripTimestamp(profile.returnDate, profile.returnTime || "21:00");
    const confirmed = Number.isFinite(start) && Number.isFinite(finish) && finish - start > 2 * transit && finish - start < 366 * DAY;
    const fallback = Number.isFinite(start) ? tripDayStart(start) : tripTimestamp(TRIP.departureDate), nights = Math.max(0, Math.min(20, (profile.days || 3) - 1));
    const arrival = confirmed ? start + transit : fallback + (near ? 8 : 10) * 60 * MIN, leave = confirmed ? finish - transit : fallback + nights * DAY + (near ? 21.5 : 16) * 60 * MIN;
    const firstDay = tripDayStart(arrival), lastDay = tripDayStart(leave);
    return { confirmed, mode: go.key, transit, arrival, leave, firstDay, lastDay, start: confirmed ? start : fallback, finish: confirmed ? finish : leave + transit, nights: (lastDay - firstDay) / DAY, rentalDays: of(profile) ? 0 : confirmed ? Math.ceil((leave - arrival) / DAY) : nights + 1 };
  }
  function days(p, trip, plan, eat) {
    const list = items(p), sights = list.filter((x) => x.cat === "place" && plan?.[x.id] > 0), foods = list.filter((x) => x.cat === "food" && plan?.[x.id] > 0), out = [], slots = [];
    for (let day = trip.firstDay; day <= trip.lastDay; day += DAY) { const s = tripDaySlots(trip, day); slots.push(s); out.push({ day, visits: [] }); }
    const pay = E.charges(sights.map((x) => x.id.slice(3))), fee = (x) => pay.get(x.id.slice(3)) || 0, made = E.arrange(sights.map((x) => ({ key: x.id.slice(3) })), out.length, (d, m, n) => slots[d].fits(m, n));
    for (const v of made.visits) out[v.day].visits.push({ minute: v.minute, length: 75, item: sights[v.i], price: fee(sights[v.i]) });
    let meal = 0;
    out.forEach((d, i) => {
      for (const [minute, , label] of slots[i].meals) d.visits.push({ minute, length: 45, meal: true, label, item: foods.length ? foods[meal % foods.length] : null, price: eat?.all[meal++]?.amount || 0 });
      d.visits.sort((a, b) => a.minute - b.minute);
    });
    return { days: out, leftovers: made.left.map((i) => ({ it: { ...sights[i], price: fee(sights[i]) }, n: 1 })) };
  }
  function budget(u, { CAT_LABEL, TRIP }) {
    const profile = u.profile, p = of(profile), trip = window(profile, TRIP), level = LV[profile.budget] || "mid", v = E.LEVELS[level], n = trip.nights + 1, edits = profile.edits || {}, near = home(p, profile);
    const c = E.cost(p, { days: n, level, from: profile.from, travel: profile.travel, plan: u.plan || {}, edits }), { lines: x, go, tickets: t, eat } = c, made = days(p, trip, u.plan, Number.isFinite(edits.food) ? null : eat);
    const from = E.origin(profile.from), meals = made.days.flatMap((d) => d.visits.filter((y) => y.meal)).length;
    const own = (k) => Number.isFinite(edits[k]) && edits[k] >= 0, note = (k, text) => own(k) ? L("Bạn đã nhập", "You entered this") : text;
    const assumed = L("Mức giả định, sửa được ở Kế hoạch", "Assumed amount, editable under Plan"), money = (a) => L(Math.round(a).toLocaleString("vi-VN") + "đ", "₫" + Math.round(a).toLocaleString("en-US"));
    const fee = [L(`Đi lại tại chỗ ${money(c.local)} (giả định)`, `Local travel ${money(c.local)} (assumed)`), t.paid && L(`vé ${t.paid} điểm ${money(t.total)} (${t.real >= t.total ? "đã tra" : t.real ? `đã tra ${money(t.real)}, còn lại ước tính` : "ước tính"})`, `tickets for ${t.paid} sights ${money(t.total)} (${t.real >= t.total ? "checked" : t.real ? `${money(t.real)} checked, the rest estimated` : "estimated"})`), t.unknown && L(`${t.unknown} điểm có vé nhưng chưa rõ giá, chưa cộng`, `${t.unknown} ticketed sights with unknown prices, not included`), t.waiting && L(`chưa tải được giá ${t.waiting} điểm, chưa cộng`, `prices for ${t.waiting} sights not loaded, not included`)].filter(Boolean).join(" · ");
    const lines = [
      { key: "go", group: "🚌 Đi lại", label: near ? L("Bạn ở ngay đây, không tính vé khứ hồi", "You live here, no return fare") : `${from ? from.name + " ⇄ " : ""}${p.name}: ${go.label} (khứ hồi)`, amount: x.go, note: note("go", from ? assumed : L("Chưa chọn nơi xuất phát", "No starting city yet")) },
      { key: "stay", group: "🏨 Chỗ ở", label: near ? L("Ở nhà, không tính tiền phòng", "Staying at home, no room cost") : L(`Phòng dự trù · ${trip.nights} đêm`, `Room estimate · ${trip.nights} night${trip.nights === 1 ? "" : "s"}`), amount: x.stay, note: note("stay", assumed) },
      { key: "food", group: CAT_LABEL.food, label: L(`Ăn uống · ${n} ngày`, `Food · ${n} day${n === 1 ? "" : "s"}`), amount: x.food, note: note("food", eat ? L(`${eat.all.length} bữa chính theo giá món ${money(eat.main)} (${eat.real >= eat.main ? "đã tra" : eat.real ? `đã tra ${money(eat.real)}, còn lại ước tính` : "ước tính"}) · ăn sáng, nước uống ${money(eat.extra)} (giả định)`, `${eat.all.length} main meals at dish prices ${money(eat.main)} (${eat.real >= eat.main ? "checked" : eat.real ? `${money(eat.real)} checked, the rest estimated` : "estimated"}) · breakfast and drinks ${money(eat.extra)} (assumed)`) : assumed) },
      { key: "fun", group: L("🎟️ Vé, đi lại tại chỗ", "🎟️ Tickets, local travel"), label: L(`Vé và đi lại tại chỗ · ${n} ngày`, `Tickets and local travel · ${n} day${n === 1 ? "" : "s"}`), amount: x.fun, note: note("fun", fee) },
    ];
    const subtotal = lines.reduce((a, y) => a + y.amount, 0), contingency = x.spare, fund = c.total;
    const personal = [["gear", "👕 Quần áo, đồ đi chơi", profile.gearAmt], ["shop", "🎁 Quà, mua sắm", profile.shopAmt]].map(([id, label, a]) => ({ id, label, amount: Number.isFinite(a) ? a : 0 })), personalTotal = personal.reduce((a, y) => a + y.amount, 0);
    return { vn: true, home: near, lines, subtotal, contingency, fund, personal, personalTotal, tripTotal: fund + personalTotal, fare: lines[0], transitTotal: x.go, rental: 0, trip, days: made.days, hotelNights: [], lodging: { name: near ? L("Ở nhà", "At home") : "Phòng dự trù", rate: near ? 0 : v.stay, guests: 2, rooms: 1, allocations: [], capacity: 2 }, stayTotal: x.stay, stayGroupTotal: x.stay, foodTotal: x.food, activityTotal: x.fun, mealCount: meals, mealReserve: 0, leftovers: made.leftovers, unscheduledTotal: 0 };
  }
  return { of, away, target, items, all, options, best, chosen, window, budget, quick };
})();
