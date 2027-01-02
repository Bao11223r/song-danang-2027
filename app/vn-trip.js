/* SongTrip: mỗi nơi đến dùng chung sáu mục của Sóng (Tổng quan, Trò chuyện, Khám phá, Kế hoạch, Hồ sơ, Nhóm).
   - Dữ liệu của chuyến đang mở nằm ở chỗ cũ (U().contributions, P().departDate…); chuyến khác cất trong U().tripBox. Đổi chuyến = cất chuyến này, lấy chuyến kia ra.
   - CATALOG được thay bằng danh mục của nơi đó, dự toán và lịch lấy từ VNPlan, nên các trang không cần bản riêng.
   - Chữ "Đà Nẵng", "Sóng" trong khung chung được đổi theo nơi đến và nhân vật ngay trên màn hình. */
const SongTrip = (() => {
  const E = VNEngine, L = (vi, e) => typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi" ? e : vi;
  const DN = [...CATALOG];
  const U_KEYS = SONG_SYSTEM.keys.tripData, P_KEYS = SONG_SYSTEM.keys.trip; // khai báo ở system.js
  const place = () => U() ? VNPlan.of(P()) : null;
  const guide = () => place()?.guide || "song";
  const name = () => place()?.name || "Đà Nẵng";
  const gname = () => VN_GUIDES[guide()].name;
  const home = () => E.origin(P().from)?.name || (place() ? L("nơi xuất phát", "your starting city") : "Hà Nội");
  const spot = () => { const p = place(); return p ? { lat: p.lat, lon: p.lon } : { lat: 16.0544, lon: 108.2022 }; };
  const goodMonths = (p) => { const s = new Set(p.months), runs = []; for (let m = 1; m <= 12; m++) if (s.has(m) && !s.has((m + 10) % 12 + 1)) { let e = m; while (s.has(e % 12 + 1) && e % 12 + 1 !== m) e = e % 12 + 1; runs.push(m === e ? `tháng ${m}` : `tháng ${m}–${e}`); } return runs.join(" và ") || "quanh năm"; };

  /* ---------- cất và lấy chuyến ---------- */
  const pack = () => { const u = U(), p = P(), o = { u: {}, p: {} }; for (const k of U_KEYS) if (u[k] !== undefined) o.u[k] = u[k]; for (const k of P_KEYS) if (p[k] !== undefined) o.p[k] = p[k]; return o; };
  const fresh = () => ({ u: { contributions: [], plan: {}, createdAt: new Date().toISOString() }, p: {} });
  const touched = () => P().onboarded || U().contributions?.length || U().group || P().departDate;
  const boxed = () => Object.keys(U()?.tripBox || {});
  const list = () => [...new Set([...(P().trip ? [P().trip] : []), ...boxed()])];
  // Chuyến tạo bằng bản đầu tiên của "Đi đâu" (P().trips) được đổi sang khuôn mới, giữ nguyên tiền đã ghi
  function migrate() {
    const u = U(), p = P(), old = p.trips; if (!old) return;
    u.tripBox ||= {};
    for (const [id, t] of Object.entries(old)) {
      if (!E.byId(id) || id === "danang" || u.tripBox[id]) continue;
      const end = t.start ? tripDay(Date.parse(t.start) + (Math.max(1, t.days) - 1) * TRIP_DAY) : undefined, edits = Object.fromEntries(["go", "stay", "food", "fun"].filter((k) => Number.isFinite(t.edits?.[k])).map((k) => [k, t.edits[k]]));
      u.tripBox[id] = { u: { contributions: (t.paid || []).map((x) => ({ amount: x.amount, date: new Date(x.at + "T12:00:00").toISOString() })), plan: VNPlan.all(E.byId(id)), createdAt: new Date().toISOString() },
        p: { departDate: t.start || undefined, returnDate: end, days: t.days, people: t.people, edits } };
      if (t.from && !p.from) p.from = t.from;
    }
    delete p.trips;
    if (p.trip && p.trip !== "danang") { const id = p.trip; p.trip = touched() ? "danang" : null; if (u.tripBox[id]) enter(id, null, true); }
  }
  function put(box) {
    const u = U(), p = P();
    for (const k of U_KEYS) if (box.u[k] === undefined) delete u[k]; else u[k] = box.u[k];
    for (const k of P_KEYS) if (box.p[k] === undefined) delete p[k]; else p[k] = box.p[k];
    u.contributions ||= []; u.plan ||= {};
  }
  // Đoạn trò chuyện của từng chuyến được giữ trong phiên này: quay lại chuyến cũ thì thấy tiếp, không lẫn sang nhân vật khác
  const talks = new Map(), talkKey = (id) => db.session + ":" + id;
  const stash = (id) => { if (id && msgs.childElementCount) talks.set(talkKey(id), { nodes: [...msgs.childNodes].filter((n) => !n.classList?.contains("is-typing")), hist: [...hist] }); };
  function enter(id, q = null, silent = false) {
    const u = U(), p = P(), to = E.byId(id); if (!u || !to) return false;
    if (!silent && p.trip !== id) { SongAI.newTurn(); stash(p.trip); msgs.replaceChildren(); }
    if (p.trip !== id) {
      u.tripBox ||= {};
      // Hồ sơ chưa gắn nơi nào (tài khoản mới): giữ chỗ hiện tại cho chuyến đầu tiên
      if (p.trip || touched()) { u.tripBox[p.trip || "danang"] = pack(); put(u.tripBox[id] || fresh()); }
      delete u.tripBox[id]; p.trip = id;
      if (p.onboarded && !(p.occupation && p.freq && p.styles && p.budget)) p.onboarded = false; // đang làm lại khảo sát dở mà sang chuyến khác: hỏi nốt, không coi là đã đủ
      u.role = u.group?.leader ? "admin" : p.trip === "danang" ? u.role : "member";
    }
    if (q) { if (q.from) p.from = q.from; if (q.days && !p.departDate) p.days = q.days; if (q.people) p.people = q.people; }
    if (id !== "danang") {
      if (!p.from && boxed().includes("danang") && u.tripBox.danang.p.onboarded) p.from = "hanoi"; // chuyến Đà Nẵng của app luôn đi từ Hà Nội
      if (!Object.keys(u.plan).length) u.plan = VNPlan.all(to);
    }
    apply();
    if (silent) return false;
    saveDb(); resetScreens();
    const old = talks.get(talkKey(id)); if (!old) return false;
    msgs.append(...old.nodes); hist.push(...old.hist); setChips(menuChips()); scrollChatToEnd(); return true;
  }
  function drop(id) { const u = U(); if (P().trip === id) { const next = boxed().find((x) => x !== id); if (next) { enter(next, null, true); } else { put(fresh()); P().trip = null; } } if (u.tripBox) delete u.tripBox[id]; talks.delete(talkKey(id)); apply(); saveDb(); msgs.replaceChildren(); resetScreens(); }
  function resetScreens() {
    flow = null; editing = null; proposal = null; pendingAmount = 0; pendingTail = null; hist.length = 0; bot.last = null;
    setChips([]); HotelAdvice.reset(); Talk.reset(); menuFilter = "all"; $("#discoveryQuery").value = "";
    for (const id of ["overview", "adminBody", "exploreBody", "profileBody", "menuBody"]) { const el = document.getElementById(id); if (el) el.replaceChildren(); }
    Team.reset(); for (const x of ["overview", "explore", "profile", "menu", "admin"]) unrenderedPanels.add(x); refreshHeader(); SongBus.emit("data"); // mỗi mục chỉ vẽ một lần, lúc được mở
  }

  /* ---------- đổi khung theo nơi đến ---------- */
  function apply() {
    const p = place(), app = $(".app"), want = p ? VNPlan.items(p) : DN;
    if (CATALOG[0]?.id !== want[0].id) CATALOG.splice(0, CATALOG.length, ...want);
    app.dataset.trip = P().trip === "danang" ? "danang" : p ? "vn" : "none"; app.dataset.g = guide();
    if (p && p.guide !== "song") app.style.setProperty("--guide-img", `url("data:image/svg+xml,${encodeURIComponent(vnGuideArt(p.guide).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '))}")`);
    const root = document.documentElement, own = p && p.guide !== "song"; // màu chủ đạo cả app theo nhân vật (guide.css)
    if (own) { root.style.setProperty("--gh", VN_GUIDES[p.guide].hue); root.dataset.guide = p.guide; SongPrefs.guideCss(); } else delete root.dataset.guide;
    app.toggleAttribute("data-own-guide", Boolean(p && p.guide !== "song"));
    words(); if (p) setTimeout(() => VNInfo.load(), 300);
    const q = $("#discoveryQuery"); q.placeholder = p ? `${p.sights[0]}, ${p.foods[0].toLowerCase()}…` : L("Sơn Trà, mì Quảng, khách sạn…", "Son Tra, Mi Quang, hotels…");
  }
  const swap = (s) => {
    const p = place(); if (!p) return s;
    s = s.replace(/Đà Nẵng|Da Nang/g, p.name); if (p.guide !== "song") s = s.replace(/Sóng/g, gname());
    return s.replace(/(hoàng hôn|bình minh) (ở )?Mỹ Khê/g, "$1").replace(/Mỹ Khê|Bà Nà( Hills)?/g, p.name);
  };
  const noSea = (s) => guide() === "song" ? s : s.replace(/ra biển|đi biển/gi, (x) => x[0] === "R" || x[0] === "Đ" ? "Lên đường" : "lên đường").replace(/ở biển/g, "ở " + name()).replace(/🌊|🏖️/g, VN_GUIDES[guide()].icon);
  const ROOTS = ".hero,#overview,#chat,#menu,#explore,#profile,#admin,#calendarDialog,#sizeDialog", KEEP = "[data-keep],.msg.user,.tmsg:not(.bot),.custom-place-card,textarea,script,style,select";
  const before = new Map(); // nút chữ đã đổi → chữ gốc, để trả lại khi về Đà Nẵng
  function fix(node) {
    if (node.nodeType === 3) {
      if (!node.data.trim() || node.parentElement?.closest(KEEP)) return;
      const next = noSea(swap(node.data)); if (next !== node.data) { before.set(node, [node.data, next]); node.data = next; }
    } else if (node.nodeType === 1 && !node.closest(KEEP)) {
      for (const a of ["placeholder", "aria-label", "title", "alt"]) { const v = node.getAttribute(a); if (v) { const next = swap(v); if (next !== v) { before.set(node.getAttributeNode(a), [v, next]); node.setAttribute(a, next); } } }
      for (const c of node.childNodes) fix(c);
    }
  }
  function words() {
    for (const [n, [old, now]] of before) { if (n.nodeType === 2 ? n.value === now : n.data === now) { if (n.nodeType === 2) n.value = old; else n.data = old; } }
    before.clear(); if (place()) document.querySelectorAll(ROOTS).forEach(fix);
  }
  new MutationObserver((recs) => {
    if (!place()) return;
    for (const r of recs) { const t = r.target.nodeType === 3 ? r.target.parentElement : r.target; if (!t?.isConnected || !t.closest(ROOTS)) continue; if (r.type === "childList") r.addedNodes.forEach(fix); else fix(r.target); }
    if (before.size > 1500) for (const n of before.keys()) if (!(n.nodeType === 2 ? n.ownerElement : n)?.isConnected) before.delete(n);
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "aria-label", "title", "alt"] });

  /* ---------- mùa, khảo sát ---------- */
  const season0 = { ...Season }, mon = () => Number(departureDate().slice(5, 7));
  const seasonText = () => { const p = place(), m = mon(); return !P().departDate ? `Mùa đẹp ở ${p.name}: ${goodMonths(p)}.` : p.months.includes(m) ? `Tháng ${m} là mùa đẹp ở ${p.name}.` : `Tháng ${m} không phải mùa đẹp nhất ở ${p.name}. Nên đi ${goodMonths(p)}.`; };
  Object.assign(Season, {
    rank: (cats, o) => place() ? CATALOG.filter((it) => cats.includes(it.cat)).map((it) => ({ it, v: 0, why: "" })) : season0.rank(cats, o),
    score: (id, s) => place() ? { v: 0, why: "" } : season0.score(id, s), label: (v) => place() ? "ok" : season0.label(v),
    summary: (...a) => place() ? seasonText() : season0.summary(...a), planIssues: (u) => place() ? [] : season0.planIssues(u), adjustPlan: (x) => place() ? x : season0.adjustPlan(x),
    now: (...a) => place() ? { heat: 0, rain: 0 } : season0.now(...a),
  });
  const auto0 = autoPlan; autoPlan = (p) => VNPlan.of(p) ? VNPlan.all(VNPlan.of(p)) : auto0(p);
  const sea0 = avoidSeafood; avoidSeafood = (plan) => { if (!place()) sea0(plan); };
  const say0 = Tone.say; Tone.say = (...a) => { const s = say0(...a); return typeof s === "string" ? noSea(swap(s)) : s; };
  const note0 = Talk.progressNote; Talk.progressNote = (...a) => place() ? "" : note0(...a);
  // Câu hỏi riêng của chuyến, sau các câu làm quen chung
  function nextStep(p, editing) {
    if (!p.from) return "vnfrom";
    if (!p.budget) return "budget";
    if (!p.travel) { if (VNPlan.options(VNPlan.of(p), p.from).length > 1) return "vntravel"; p.travel = "bus"; }
    if (editing === "gear" && !Number.isFinite(p.gearAmt)) return "gear";
    if (editing === "shop" && !Number.isFinite(p.shopAmt)) return "shopping";
    if (!Number.isFinite(p.months) && !p.monthsAnswer) return "months";
    return null;
  }
  const short = (n) => n >= 1e6 ? (Math.round(n / 1e5) / 10).toLocaleString("vi-VN") + "tr" : Math.round(n / 1000) + "k";
  function ask(step, p, q) {
    const to = VNPlan.target(p); // chuyến Đà Nẵng khởi hành ngoài Hà Nội cũng hỏi ở đây
    if (step === "vnfrom") return q(`Bạn đi ${name()} từ đâu?`, Object.entries(VN_ORIGINS).map(([k, o]) => ({ label: o[0], value: "__" + k })));
    return q(`Từ ${E.origin(p.from).name} đi ${to.name}, bạn muốn đi bằng gì?`, VNPlan.options(to, p.from).map((o) => ({ label: `${o.label} ~${short(o.amount)}`, value: "__" + o.key })));
  }
  function answer(step, text, p) {
    const n = E.norm(text);
    if (step === "vnfrom") { const k = Object.keys(VN_ORIGINS).find((k) => n === k || (" " + n + " ").includes(" " + E.norm(VN_ORIGINS[k][0]).replace(/^tp /, "") + " ")) || (/sai gon|saigon|hcm/.test(n) ? "hcm" : null); if (!k) return "Mình chưa có nơi này trong danh sách xuất phát. Bạn chọn thành phố gần nhất nha."; p.from = k; return ""; }
    const key = /may bay|\bbay\b|plane|fly|flight/.test(n) ? "plane" : /xe|tau|bus|train|car/.test(n) ? "bus" : null;
    if (!key || !VNPlan.options(VNPlan.target(p), p.from).some((o) => o.key === key)) return "Bạn chọn một phương tiện bên dưới nha.";
    if (p.returnDate && !tripWindow(budgetData, { ...p, travel: key }).confirmed) return "Ngày và giờ đã chọn chưa đủ cho cả hai chặng bằng phương tiện này. Bạn chọn cách đi khác, hoặc đổi ngày ở Tổng quan.";
    p.travel = key; return "";
  }
  // Người đã làm quen với Sóng: chỉ hỏi những gì chuyến mới còn thiếu, phần còn lại tự điền và cho sửa
  function prefill() {
    const p = P(), to = place(); if (!p.occupation || !p.freq || !p.styles || !p.budget || !p.from || p.onboarded) return false;
    p.travel ||= VNPlan.best(to, p.from); if (hasDates()) p.months ??= maxMonths(U()); p.onboarded = true; if (!Object.keys(U().plan || {}).length) U().plan = VNPlan.all(to); saveDb(); refreshHeader(); return true;
  }

  /* ---------- trò chuyện ---------- */
  const hist = [];
  const hi = () => { const g = VN_GUIDES[guide()]; return L(...g.hi); };
  // Bốn câu gợi ý đổi theo chuyện đang nói, ngày đi và dữ liệu đã có (vn-know.js)
  const quick = () => { const d = P().departDate, left = d ? (Date.parse(d) - Date.now()) / TRIP_DAY : 1e9; return VNKnow.suggest(place(), hist, { dated: Boolean(d), soon: left > -1 && left <= 14 }).map((x) => L(...x)); };
  const chips0 = menuChips;
  menuChips = function () { const c = chips0(), ask = place() && c.length ? quick() : []; if (c.length && list().length > 1) c.push({ label: L("🧭 Đổi chuyến", "🧭 Switch trip"), value: "__trips" }); return !place() || !c.length ? c : [...ask.slice(0, 2).map((x) => ({ label: x, value: x })), ...c.filter((x) => x.value !== "__trip" && x.value !== "__advice:start" && x.value !== "__talk"), ...ask.slice(2).map((x) => ({ label: x, value: x }))]; };
  // Chào theo giờ thật
  const helloNow = () => { const h = new Date().getHours(); return h < 5 ? L("Khuya rồi,", "Hello") : h < 11 ? L("Chào buổi sáng", "Good morning") : h < 14 ? L("Chào buổi trưa", "Good afternoon") : h < 18 ? L("Chào buổi chiều", "Good afternoon") : L("Chào buổi tối", "Good evening"); };
  const greet0 = greet;
  greet = function () {
    if (!place()) return greet0();
    if (!P().onboarded) return greet0();
    wave(); bot(`${helloNow()} <b data-keep>${esc(P().name)}</b>! 👋 ${esc(hi())}`, menuChips()); setTimeout(calendarCheck, 1800);
  };
  // Trả lời khi AI tắt hoặc mất mạng: chỉ từ dữ liệu có trong app. Câu về mùa, đồ mang, đường đi dựng từ hồ sơ chuyến; phần còn lại ở vn-know.js
  // Hỏi về nơi khác ("Sa Pa mùa nào đẹp" khi đang ở chuyến Huế) thì trả lời về đúng nơi đó
  const other = (text) => { const q = E.parse(text), here = P().trip || "danang"; return q.named.includes(here) ? null : E.byId(q.named[0]); };
  function local(text, p = other(text) || place()) {
    const here = p === place();
    return VNKnow.answer(p, text, here ? hist : [], { en: L(false, true), pack: () => L(...VN_GUIDES[p.guide].pack), season: (t) => seasonOf(p, t), there: (t) => route(p, t) });
  }
  // Tháng được hỏi có phải mùa đẹp không, kèm câu về thời tiết trong phần lưu ý. Không phải dự báo
  function seasonOf(p, text = "") {
    const m = E.parse(text).month, good = goodMonths(p), note = VNInfo.place(p.id), sky = String(note?.note || "").split(/(?<=[.!?])\s+/).filter((x) => /tháng|mùa|mưa|bão|nóng|lạnh|sương|biển động|month|season|rain|storm|hot|cold|fog|rough/i.test(x)).join(" ");
    const head = m ? p.months.includes(m) ? L(`Tháng ${m} nằm trong mùa đẹp của ${p.name}.`, `That month is in the good season for ${p.name}.`) : L(`Tháng ${m} không nằm trong mùa đẹp của ${p.name}, nên đi ${good}.`, `That month is outside the good season for ${p.name}. Better months: ${p.months.join(", ")}.`)
      : p === place() ? L(seasonText(), `Good months for ${p.name}: ${p.months.join(", ")}.`) : L(`Mùa đẹp ở ${p.name}: ${good}.`, `Good months for ${p.name}: ${p.months.join(", ")}.`);
    return [head, sky && (L(false, true) && note.lang !== "en" ? `Note in Vietnamese: “${sky}”` : sky), p === place() ? L("Dự báo mấy ngày tới có ở Tổng quan.", "The forecast is on the Overview tab.") : L("Đây là đặc điểm chung theo mùa, không phải dự báo.", "This is the usual pattern, not a forecast.")].filter(Boolean).join(" ");
  }
  function route(p, text = "") {
    const q = E.parse(text), a = q.fromPlace && E.byId(q.fromPlace);
    if (a && a !== p) { const d = Math.max(10, Math.round(E.km(a, p) * 1.35 / 10) * 10); return L(`Từ ${a.name} tới ${p.name} khoảng ${d} km đường bộ (ước tính từ tọa độ). ${d < 200 ? "Chặng này hợp đi xe khách, xe riêng hoặc taxi." : ""} Giờ và giá xe bạn xem ở hãng nhé.`, `${a.name} to ${p.name} is roughly ${d} km by road (estimated). ${d < 200 ? "A coach, private car or taxi suits this distance." : ""} Check times and fares with the operator.`).replace(/  +/g, " "); }
    const t = E.travel(p, P().from); return t ? L(`Từ ${t.from}: khoảng ${t.road} km (ước tính). ${VNPlan.options(p, P().from).map((o) => `${o.label} ~${fmt(o.amount)} khứ hồi`).join("; ")}. Đây là mức giả định, giờ và giá vé bạn xem ở hãng.`, `From ${t.from}: roughly ${t.road} km. Check times and fares with the operator.`) : "";
  }
  const speak = (text, note = "", doing = []) => bot(`<div data-keep>${esc(text).replace(/\n+/g, "<br>")}</div>${note ? `<span class="hint">${esc(note)}</span>` : ""}`, [...doing, ...menuChips()]);
  // Trạng thái hệ thống gửi cho AI: cùng một khuôn cho mọi nhân vật, luôn đọc dữ liệu mới nhất nên vừa sửa là AI biết
  function forAI(text = "") {
    const p = place(), q = P(), u = U(), trip = currentTrip(), pl = q.onboarded ? computePlan(u) : null, others = list().filter((x) => x !== q.trip).map((x) => E.byId(x)?.name).filter(Boolean).join(", ");
    const base = { place: name(), from: home(), depart: q.departDate || null, back: q.returnDate || null, days: trip.nights + 1, other_trips: others || null };
    return p ? { ...base, sights: p.sights.join(", "), foods: p.foods.join(", "), good_months: p.months.join(", "), people: q.people || null, travel: q.travel || null, plan: pl ? pl.days.map((d, i) => `${i + 1}: ${d.visits.filter((v) => v.item && !v.meal).map((v) => v.item.name).join(", ") || "trống"}`).join("; ") : null, fund: pl?.fund ?? null, paid: pl ? paid(u) : null, estimate: pl ? pl.lines.map((x) => `${x.key} ${x.amount}`).join(", ") : null, ...(text ? facts(p, text, u) : {}) } : base;
  }
  // Hỏi về nơi khác thì gửi dữ liệu của nơi đó, ghi rõ tên để AI không lẫn
  function facts(p, text, u) {
    const o = other(text), c = VNKnow.context(o || p, text, o ? [] : hist, (k) => u.plan?.["vn-" + k]);
    return o ? { ...c, about_place: `Dữ liệu dưới đây là của ${o.name}, không phải ${p.name}. ${c.about_place || ""}`, talking_about: [o.name, c.talking_about].filter(Boolean).join(": ") } : c;
  }
  const ready = () => VNInfo.ready ? null : Promise.race([VNInfo.load(), new Promise((r) => setTimeout(r, 1500))]);
  // Nhắc tới nơi khác chuyến đang mở. Nói muốn đi: hỏi lại bằng nút, không tự sửa chuyến. Hỏi thông tin: trả lời về đúng nơi đó. Trả về true nếu đã nhận
  const NEAR = ["hoian", "hue", "bachma"]; // đi trong ngày từ Đà Nẵng được
  let goal = null;
  function elsewhere(raw) {
    const m = /^__(near|open):([a-z]+)$/.exec(raw), to = m ? E.byId(m[2]) : raw.startsWith("__") || !P().onboarded ? null : other(raw); if (!to) return false;
    if (m?.[1] === "open") { SongVN.choose(to.id, goal?.id === to.id ? goal.q : null, { stay: true }); goal = null; return true; }
    if (m) { goal = null; bot(L(`Ừ, giữ nguyên chuyến ${name()}. Nếu muốn ghé ${to.name}, bạn mở Khám phá để thêm điểm, hoặc nhắn tên điểm kèm chữ “thêm”.`, `OK, your ${name()} trip stays as it is. To visit ${to.name}, add a place under Explore.`), menuChips()); return true; }
    const s = " " + E.norm(raw) + " ", q = E.parse(raw), dn = P().trip === "danang", near = dn && NEAR.includes(to.id), quiz = SongAI.looksLikeQuestion(raw) || / (khong|what|how|when|where|is|does|can) /.test(s);
    if (/ (gop|nop|rut|them|bo|xoa|khach san|cho o|phong|homestay|hotel|nhom) /.test(s)) return false;
    if (!quiz && / (di|ghe|tham|toi|den|choi|go|visit|travel) /.test(s) && (q.days || / (muon|thich|dinh|tinh|len ke hoach|want|like|plan) /.test(s))) {
      goal = { id: to.id, q };
      bot(near ? L(`Bạn muốn đi ${to.name} trong ngày từ Đà Nẵng, hay mở chuyến ${to.name} riêng${q.days ? ` ${q.days} ngày` : ""}? Chuyến Đà Nẵng vẫn giữ nguyên.`, `A day trip to ${to.name} from ${name()}, or a separate ${to.name} trip? Nothing has changed yet.`) : L(`Bạn muốn mở chuyến ${to.name} riêng${q.days ? ` ${q.days} ngày` : ""}? Chuyến đang mở vẫn giữ nguyên.`, `Open a separate ${to.name} trip? Your current trip stays as it is.`),
        [{ label: near ? L("🚌 Đi trong ngày", "🚌 Day trip") : L("Giữ chuyến này", "Stay on this trip"), value: "__near:" + to.id }, { label: L(`🧭 Mở chuyến ${to.name}`, `🧭 Open ${to.name} trip`), value: "__open:" + to.id }]);
      return true;
    }
    if (!dn) return false; // chuyến khác: consult() tự trả lời đúng nơi
    const w = VNKnow.about(to, raw), ours = (k) => { const n = E.norm(VNPlan.items(to).find((x) => x.id === "vn-" + k).name); return DN.some((x) => (" " + E.norm(x.name) + " ").includes(" " + n + " ")); };
    if (!w.want.size && !w.keys.length || near && !(w.want.has("season") || w.keys.length && !w.keys.some(ours))) return false; // Hội An, Huế có sẵn trong cẩm nang Đà Nẵng
    if (!local(raw, to)) return false;
    const u = U(), trip = P().trip; Promise.resolve(ready()).then(() => { if (U() === u && P().trip === trip) speak(local(raw, to)); }); return true;
  }
  async function consult(text) {
    const p = place(), u = U();
    const typing = addMsg('<span class="typing"><i></i><i></i><i></i></span>', "bot"); typing.classList.add("is-typing");
    let out, note = "", doing = [];
    await ready(); // câu hỏi đầu tiên: chờ dữ liệu một chút, không có thì vẫn trả lời
    if (U() !== u || place() !== p) return typing.remove();
    try {
      const ctx = forAI(text), r = await SongAI.askGuide(text, hist.slice(-10), p.guide, ctx);
      const act = SongActions.extract(r.reply); doing = act.chips;
      out = (act.text || L("Bạn xác nhận giúp mình nhé.", "Please confirm.")).slice(0, 2500); note = L("AI trả lời, có thể chưa chính xác", "AI answer, may be inaccurate");
      if (VNKnow.unverified(out, ctx, text).length) note += L(". Có số tiền AI tự nêu hoặc tự tính, không lấy từ dữ liệu trong app, bạn kiểm tra lại nhé", ". Some amounts are the AI's own, not from the app's data, so please check them");
    } catch { out = local(text) || L(`AI chưa trả lời được lúc này. ${gname()} vẫn trả lời được về mùa đi, món ăn, điểm chơi, giá, chỗ miễn phí, quà, đường đi, đồ cần mang và mọi việc về quỹ.`, `The AI isn't available right now. I can still answer about seasons, food, sights, prices, getting there, packing and your fund.`); }
    typing.remove(); if (U() !== u || place() !== p) return;
    hist.push({ role: "user", text: text.slice(0, 400) }, { role: "assistant", text: out.slice(0, 400) }); if (hist.length > 20) hist.splice(0, hist.length - 20);
    speak(out, note, doing);
    SongPrice.chat(other(text) || p, text); // giá chưa có nguồn thì tự tra trên web
  }
  // Việc về quỹ, lịch góp, hồ sơ, nhóm: dùng đúng các lệnh của Sóng. Còn lại nhân vật tư vấn.
  const FUND = / (lich (gop|dong|nhac)|gop|dong quy|nop|quy|con thieu|tien do|lich su|du bao|hoan tac|chi phi|du toan|ngan sach|het bao nhieu|ton bao nhieu|nhac|thong bao|lien ket lich|excel|sua thong tin|doi (phuong tien|ngay|so thich|nhip)|thu nhap|luong|nhom|lich trinh|khao sat|dang xuat|da chi|da tieu|bu duoc khong|deposit|fund) /;
  const ALLOW = new Set(["crisis", "survey-step", "feedback-follow", "fund-edit"]);
  const allows = (id) => !place() || ALLOW.has(id);
  // Bỏ tên nơi, điểm, món trước khi dò từ khóa quỹ: "Phú Quý", "Quy Nhơn" không phải là "quỹ"
  const bare = (text) => { let s = " " + E.norm(text) + " "; for (const n of [name(), ...VNKnow.names(place())].map(E.norm)) s = s.split(" " + n + " ").join(" # "); return s; };
  const isFund = (text) => String(text).startsWith("__") || FUND.test(bare(text)) || TypedIntent.contribution(text) || contributionQuestion(text) || isMonthlyContributionQuestion(text) || /^\s*[\d.,]+\s*(k|tr|triệu|nghìn|ngàn|củ|đ)?\s*\d*\s*$/i.test(text) || greetRe.test(String(text).toLowerCase());
  const reply0 = reply;
  reply = function (text) {
    const raw = String(text); if (!U() || raw.startsWith("__kit:") || Talk.isCrisis(raw) || LangBridge.crisisWords.test(raw)) return reply0(text);
    if (raw === "__trips") return SongVN.sheet();
    if (/^__tab:(overview|menu|explore|profile|admin|chat)$/.test(raw)) return switchTab(raw.slice(6));
    const busy = flow || editing || proposal, plan = busy ? SongActions.parse(raw) : null;
    if (!busy || raw.startsWith("__do:") || plan?.[0]?.[0] === "trip") { if (!raw.startsWith("__") && SongVN.fromChat(raw) || elsewhere(raw)) return; if (SongActions.handle(raw)) return; }
    const p = place(); if (!p) return reply0(text);
    if (raw === "__help") return bot(`<b>Nhắn ${gname()} để…</b><ul><li>Hỏi về ${p.name}: mùa đi, món ăn, điểm chơi, cách đi, đồ cần mang</li><li><b>Ghi tiền góp</b> · “Góp 200k”</li><li><b>Xem quỹ</b> · “Còn thiếu bao nhiêu?”, “Lịch góp”, “Lịch sử góp”</li><li><b>Sửa thông tin</b> · “Đổi phương tiện”, “Sửa thông tin”</li><li><b>Sửa chuyến đi</b> · “Đi 4 ngày”, “Đi từ Sài Gòn”, “Bỏ ${p.sights[1]}”, “Khách sạn 400k một đêm”</li><li><b>Đổi chuyến</b> · “Chuyển sang Huế”</li></ul>`, menuChips());
    const cmd = L("", "en") && !raw.startsWith("__") && !flow && !editing && !proposal && P().onboarded ? LangBridge.command(raw) : null;
    // Đang làm quen mà hỏi về nơi đi: trả lời rồi hỏi tiếp đúng câu đang dở
    if (!P().onboarded && !editing && !proposal && !raw.startsWith("__") && (SongAI.looksLikeQuestion(raw) || / khong$/.test(E.norm(raw)) || VNKnow.about(p, raw).want.has("price") && VNKnow.about(p, raw).keys.length) && local(raw)) { const step = flow || window.nextStep(), u = U(); consult(raw).then(() => { if (U() === u && place() === p && !P().onboarded) window.ask(step); }); return; }
    if (!P().onboarded || flow || editing || proposal || cmd || isFund(raw)) return reply0(text);
    return consult(raw);
  };

  /* ---------- Tổng quan, Kế hoạch ---------- */
  const dash0 = renderDashboard;
  renderDashboard = function () {
    dash0.apply(this, arguments);
    const box = $("#overview"), p = place(); if (!U()) return;
    const dates = box.querySelector(".trip-dates"); // phần ngày đi chỉ dựng một lần cho mỗi chuyến
    if (dates && (home() !== "Hà Nội" || dates.dataset.home)) { // chữ gốc viết sẵn cho Hà Nội; chỉ đổi khi đi từ nơi khác
      const h = home(), e = h.replace("Hà Nội", "Hanoi"), set = (el, n, text) => { if (el && n) { el.setAttribute("data-no-i18n", ""); if (n.textContent !== text) n.textContent = text; } };
      dates.dataset.home = h; const back = dates.querySelector(":scope > p"), t = dates.querySelectorAll(".trip-date-times label");
      set(back, back, L(`Ngày về là ngày về đến ${h}.`, `Return date is when you get back to ${e}.`));
      set(t[0], t[0]?.firstChild, L(`Giờ rời ${h}`, `Leave ${e}`)); set(t[1], t[1]?.firstChild, L(`Giờ về đến ${h}`, `Back in ${e}`));
    }
    if (!p) return;
    const hero = box.querySelector(".beach-hero");
    if (hero && hero.dataset.vn !== p.id) { hero.dataset.vn = p.id; hero.innerHTML = `<div class="vn-cover" data-vn-photo="${p.id}" data-g="${p.guide}"><a data-credit hidden target="_blank" rel="noopener"></a></div><div class="hero-copy"><b></b><span data-keep>${p.name}</span></div>`; hero.querySelector("b").textContent = countdownText(); SongVN.photo(p); }
    const sc = box.querySelector(".season-card");
    if (sc) sc.innerHTML = `<h3>${VN_GUIDES[p.guide].icon} Gợi ý ở ${p.name}</h3><p class="season-sum">${esc(seasonText())}</p><h4>📍 Nên đi</h4><div class="season-places">${CATALOG.filter((x) => x.cat === "place").slice(0, 3).map((x) => `<div class="rowline lineitem"><span>📍 ${esc(x.name)}</span><b>${U().plan[x.id] ? "✓ đã có" : ""}</b></div>`).join("")}</div><h4>🍜 Ăn gì</h4><p>${p.foods.map(esc).join(" · ")}</p><div><button data-go="menu">📍 Xem thêm ở Khám phá</button>${Team.mine() && !Team.mine().pending ? '<button data-go="group">❤️ Bình chọn cùng nhóm</button>' : ""}</div>`;
  };
  // Ô sửa chi phí ngay trong Kế hoạch: nơi khác Đà Nẵng chưa có bảng giá nên người dùng tự thay bằng giá thật
  const LINE = { go: ["Đi lại khứ hồi", "Return transport"], stay: ["Chỗ ở", "Stay"], food: ["Ăn uống", "Food"], fun: ["Vé, đi lại tại chỗ", "Tickets, local travel"] };
  function costHtml(pl) {
    const p = P();
    return `<section class="card cost-edit vn-lines" id="vnLines"><div class="card-title">🧾 ${L("Chi phí một người", "Cost per person")}</div>
      ${pl.lines.map((x) => `<label><span>${L(...LINE[x.key])}<small class="vt-why">${esc(pl.home && (x.key === "go" || x.key === "stay") ? x.label : x.note.replace(/, sửa được ở Kế hoạch|, editable under Plan/, ""))}</small></span><input name="${x.key}" inputmode="numeric" value="${currencyFormat.format(x.amount)}"></label>`).join("")}
      ${budgetTotalsHtml(pl)}${p.people > 1 ? `<p class="hint">${L(`Cả nhóm ${p.people} người: ${fmt(pl.tripTotal * p.people)}`, `All ${p.people} people: ${fmt(pl.tripTotal * p.people)}`)}</p>` : ""}
      <p class="hint">${L("Vé và món ăn tính theo giá từng mục, AI tự tra mục nào chưa có giá thật rồi cộng lại. Muốn đổi số nào thì bấm vào, số bạn nhập luôn được giữ.", "Tickets and meals use the price of each item; the AI checks any without a real price and adds them up. Tap a number to change it; what you enter is always kept.")}</p>
      ${Object.keys(p.edits || {}).length ? `<button type="button" data-vn-reset>${L("Dùng lại số ước tính", "Reset to estimates")}</button>` : ""}<button type="button" id="editCostsInChat">💬 ${L("Nhờ " + gname() + " chỉnh", "Edit in chat")}</button></section>`;
  }
  const costs0 = costSummaryHtml; costSummaryHtml = (u, pl) => pl.vn ? costHtml(pl) : costs0(u, pl);
  $("#explore").addEventListener("change", (e) => {
    if (!e.target.closest("#vnLines") || !place()) return;
    const v = e.target.value.trim(), x = v === "0" ? 0 : parseAmount(v) || +v.replace(/\D/g, ""), p = P(), y = $("#explore").scrollTop;
    p.edits = { ...p.edits }; if (v && Number.isFinite(x) && x <= 1e9) p.edits[e.target.name] = x; else delete p.edits[e.target.name];
    SongActions.commit(); $("#explore").scrollTop = y;
  });
  $("#explore").addEventListener("click", (e) => { if (e.target.closest("[data-vn-reset]")) { P().edits = {}; SongActions.commit(); } });
  const menu0 = renderMenu;
  renderMenu = function () {
    menu0.apply(this, arguments); const p = place(); if (!p) return;
    if (menuFilter === "stay") { const f = document.querySelector("#menuBody .filters")?.outerHTML || ""; $("#menuBody").innerHTML = f + stayHtml(p); }
  };
  const stayHtml = (p) => { const q = encodeURIComponent("khách sạn " + p.name); return `<h3>🏨 ${L("Khách sạn ở ", "Hotels in ")}${p.name}</h3><div class="card vn-stay"><p>${L("Mình chưa có danh sách phòng đã kiểm chứng ở đây. Bạn xem giá và đánh giá mới nhất ở:", "I don't have a verified room list here yet. See current prices and reviews on:")}</p><div class="actions"><a href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">Google Maps ↗</a><a href="https://www.booking.com/searchresults.vi.html?ss=${encodeURIComponent(p.name + ", Việt Nam")}" target="_blank" rel="noopener">Booking.com ↗</a></div></div>`; };
  const tips = () => VN_GUIDES[guide()].tips.map((x) => SongI18n.t(x)); // ô hiện mẹo không tự dịch, bản tiếng Anh nằm ở i18n-en.js
  const packList = () => L(...VN_GUIDES[guide()].pack).replace(/\.$/, "").split(/, |; /).map((x) => up1(x.replace(/^and /, "")));
  return { forAI, place, guide, name, gname, home, spot, enter, drop, list, migrate, apply, allows, nextStep, ask, answer, prefill, hi, tips, packList, touched, seasonText };
})();
