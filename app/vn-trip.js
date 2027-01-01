/* SongTrip: mỗi nơi đến dùng chung sáu mục của Sóng (Tổng quan, Trò chuyện, Khám phá, Kế hoạch, Hồ sơ, Nhóm).
   - Dữ liệu của chuyến đang mở nằm ở chỗ cũ (U().contributions, P().departDate…); chuyến khác cất trong U().tripBox. Đổi chuyến = cất chuyến này, lấy chuyến kia ra.
   - CATALOG được thay bằng danh mục của nơi đó, dự toán và lịch lấy từ VNPlan, nên các trang không cần bản riêng.
   - Chữ "Đà Nẵng", "Sóng" trong khung chung được đổi theo nơi đến và nhân vật ngay trên màn hình. */
const SongTrip = (() => {
  const E = VNEngine, L = (vi, e) => typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi" ? e : vi;
  const DN = [...CATALOG];
  const U_KEYS = ["contributions", "plan", "shifts", "expenses", "group", "groupSeen", "votes", "vote", "fundArchive", "customPlaces", "createdAt", "calendarLink"];
  const P_KEYS = ["departDate", "returnDate", "departTime", "returnTime", "travel", "carrier", "lodging", "room", "roomAnswer", "transport", "bana", "gear", "gearAmt", "gearAmtAnswer", "shopping", "shopAmt", "shopAmtAnswer", "months", "monthsAnswer", "kit", "onboarded", "edits", "days", "people", "watchAck", "hotelNudgeAt"];
  const place = () => U() ? VNPlan.of(P()) : null;
  const guide = () => place()?.guide || "song";
  const name = () => place()?.name || "Đà Nẵng";
  const gname = () => VN_GUIDES[guide()].name;
  const home = () => E.origin(P().from)?.name || (place() ? "nơi xuất phát" : "Hà Nội");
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
  function enter(id, q = null, silent = false) {
    const u = U(), p = P(), to = E.byId(id); if (!u || !to) return;
    if (p.trip !== id) {
      u.tripBox ||= {};
      // Hồ sơ chưa gắn nơi nào (tài khoản mới): giữ chỗ hiện tại cho chuyến đầu tiên
      if (p.trip || touched()) { u.tripBox[p.trip || "danang"] = pack(); put(u.tripBox[id] || fresh()); }
      delete u.tripBox[id]; p.trip = id;
      u.role = u.group?.leader ? "admin" : p.trip === "danang" ? u.role : "member";
    }
    if (id !== "danang") {
      if (q) { if (q.from) p.from = q.from; if (q.days) p.days = q.days; if (q.people) p.people = q.people; }
      if (!p.from && boxed().includes("danang") && u.tripBox.danang.p.onboarded) p.from = "hanoi"; // chuyến Đà Nẵng của app luôn đi từ Hà Nội
      if (!Object.keys(u.plan).length) u.plan = VNPlan.all(to);
    }
    apply();
    if (!silent) { saveDb(); resetScreens(); }
  }
  function drop(id) { const u = U(); if (P().trip === id) { const next = boxed().find((x) => x !== id); if (next) { enter(next, null, true); } else { put(fresh()); P().trip = null; } } if (u.tripBox) delete u.tripBox[id]; apply(); saveDb(); resetScreens(); }
  function resetScreens() {
    flow = null; editing = null; proposal = null; pendingAmount = 0; pendingTail = null; hist.length = 0; bot.last = null;
    msgs.innerHTML = ""; setChips([]); HotelAdvice.reset(); Talk.reset(); menuFilter = "all"; $("#discoveryQuery").value = "";
    for (const id of ["overview", "adminBody", "exploreBody", "profileBody", "menuBody"]) { const el = document.getElementById(id); if (el) el.replaceChildren(); }
    Team.reset(); refreshPanels("overview", "explore", "profile", "menu", "admin"); refreshAll();
  }

  /* ---------- đổi khung theo nơi đến ---------- */
  function apply() {
    const p = place(), app = $(".app"), want = p ? VNPlan.items(p) : DN;
    if (CATALOG[0]?.id !== want[0].id) CATALOG.splice(0, CATALOG.length, ...want);
    app.dataset.trip = P().trip === "danang" ? "danang" : p ? "vn" : "none"; app.dataset.g = guide();
    if (p && p.guide !== "song") app.style.setProperty("--guide-img", `url("data:image/svg+xml,${encodeURIComponent(vnGuideArt(p.guide).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '))}")`);
    app.toggleAttribute("data-own-guide", Boolean(p && p.guide !== "song"));
    words();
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
    const to = VNPlan.of(p);
    if (step === "vnfrom") return q(`Bạn đi ${to.name} từ đâu?`, Object.entries(VN_ORIGINS).map(([k, o]) => ({ label: o[0], value: "__" + k })));
    return q(`Từ ${E.origin(p.from).name} đi ${to.name}, bạn muốn đi bằng gì?`, VNPlan.options(to, p.from).map((o) => ({ label: `${o.label} ~${short(o.amount)}`, value: "__" + o.key })));
  }
  function answer(step, text, p) {
    const n = E.norm(text);
    if (step === "vnfrom") { const k = Object.keys(VN_ORIGINS).find((k) => n === k || (" " + n + " ").includes(" " + E.norm(VN_ORIGINS[k][0]).replace(/^tp /, "") + " ")) || (/sai gon|saigon|hcm/.test(n) ? "hcm" : null); if (!k) return "Mình chưa có nơi này trong danh sách xuất phát. Bạn chọn thành phố gần nhất nha."; p.from = k; return ""; }
    const key = /may bay|\bbay\b|plane|fly|flight/.test(n) ? "plane" : /xe|tau|bus|train|car/.test(n) ? "bus" : null;
    if (!key || !VNPlan.options(VNPlan.of(p), p.from).some((o) => o.key === key)) return "Bạn chọn một phương tiện bên dưới nha.";
    if (p.returnDate && !tripWindow(budgetData, { ...p, travel: key }).confirmed) return "Ngày và giờ đã chọn chưa đủ cho cả hai chặng bằng phương tiện này. Bạn chọn cách đi khác, hoặc đổi ngày ở Tổng quan.";
    p.travel = key; return "";
  }
  // Người đã làm quen với Sóng: chỉ hỏi những gì chuyến mới còn thiếu, phần còn lại tự điền và cho sửa
  function prefill() {
    const p = P(), to = place(); if (!p.occupation || !p.freq || !p.styles || !p.budget || !p.from || p.onboarded) return false;
    p.travel ||= VNPlan.best(to, p.from); p.months ??= maxMonths(U()); p.onboarded = true; U().plan = VNPlan.all(to); saveDb(); refreshAll(); return true;
  }

  /* ---------- trò chuyện ---------- */
  const hist = [];
  const hi = () => { const g = VN_GUIDES[guide()]; return L(...g.hi); };
  const quick = () => ["Nên đi mùa nào?", "Ăn gì ngon?", "Chơi ở đâu?", "Cần mang gì?"];
  const chips0 = menuChips;
  menuChips = function () { const c = chips0(); return !place() || !c.length ? c : [...quick().slice(0, 2).map((x) => ({ label: x, value: x })), ...c.filter((x) => x.value !== "__trip" && x.value !== "__advice:start" && x.value !== "__talk"), ...quick().slice(2).map((x) => ({ label: x, value: x }))]; };
  const greet0 = greet;
  greet = function () {
    if (!place()) return greet0();
    if (!P().onboarded) return greet0();
    wave(); bot(`Chào <b data-keep>${esc(P().name)}</b>! 👋 ${esc(hi())}`, menuChips()); setTimeout(calendarCheck, 1800);
  };
  const PACK = { song: "Kem chống nắng, mũ, đồ bơi, dép đi cát, túi chống nước, thuốc say sóng nếu đi tàu.", may: "Áo ấm, áo gió hoặc áo mưa, giày bám tốt, khăn, thuốc say xe, sạc dự phòng.", pho: "Giày đi bộ êm, ô gấp, túi đeo chéo có khóa, sạc dự phòng.", den: "Quần áo kín vai và gối để vào chùa, lăng; giày dễ cởi; nón, nước uống.", sen: "Đồ mỏng nhẹ, nón, dép quai hậu, thuốc chống muỗi, túi chống nước khi đi xuồng.", la: "Giày kín mũi bám tốt, quần dài, tất dày, thuốc chống côn trùng, đèn pin, áo mưa mỏng." };
  const PACK_EN = { song: "Sunscreen, hat, swimwear, sandals, a dry bag, and motion-sickness tablets if you take a boat.", may: "Warm layers, a raincoat, grippy shoes, a scarf, motion-sickness tablets, a power bank.", pho: "Comfortable walking shoes, a folding umbrella, a zipped bag, a power bank.", den: "Clothes that cover shoulders and knees for temples, slip-on shoes, a hat, water.", sen: "Light clothes, a hat, strapped sandals, insect repellent, a dry bag for the boat.", la: "Closed grippy shoes, long trousers, thick socks, insect repellent, a torch, a light raincoat." };
  // Trả lời khi AI tắt hoặc mất mạng: chỉ từ dữ liệu có trong app
  function local(text) {
    const p = place(), s = " " + E.norm(text) + " ", is = (...w) => w.some((x) => s.includes(" " + x + " "));
    if (is("mang gi", "chuan bi", "mang theo", "do dac", "pack", "bring")) return L(PACK[p.guide], PACK_EN[p.guide]);
    if (is("mua nao", "thang may", "khi nao", "thang nao", "thoi tiet", "when", "weather", "season")) return L(`${seasonText()} Dự báo mấy ngày tới có ở Tổng quan.`, `Good months for ${p.name}: ${p.months.join(", ")}. The forecast is on the Overview tab.`);
    if (is("an", "mon", "dac san", "am thuc", "quan", "eat", "food", "dish")) return L(`Nên thử: ${p.foods.join(", ")}. ${gname()} chưa có danh sách quán đã kiểm chứng ở đây.`, `Try: ${p.foods.join(", ")}. I don't have a verified list of restaurants here.`);
    if (is("di chuyen", "di bang gi", "may bay", "xe", "tau", "duong", "bao xa", "get there", "flight", "bus", "train", "far")) { const t = E.travel(p, P().from); return t ? L(`Từ ${t.from}: khoảng ${t.road} km (ước tính). ${VNPlan.options(p, P().from).map((o) => `${o.label} ~${fmt(o.amount)} khứ hồi`).join("; ")}. Đây là mức giả định, giờ và giá vé bạn xem ở hãng.`, `From ${t.from}: roughly ${t.road} km. Check times and fares with the operator.`) : ""; }
    if (is("choi", "di dau", "diem", "tham quan", "xem", "see", "do", "visit")) return L(`${p.name} có: ${p.sights.join(", ")}. Lịch từng ngày nằm ở mục Kế hoạch.`, `In ${p.name}: ${p.sights.join(", ")}. The day-by-day plan is under Plan.`);
    return "";
  }
  const speak = (text, note = "") => bot(`<div data-keep>${esc(text).replace(/\n+/g, "<br>")}</div>${note ? `<span class="hint">${esc(note)}</span>` : ""}`, menuChips());
  async function consult(text) {
    const p = place(), u = U(), trip = currentTrip();
    const typing = addMsg('<span class="typing"><i></i><i></i><i></i></span>', "bot"); typing.classList.add("is-typing");
    let out, note = "";
    try {
      const r = await SongAI.askGuide(text, hist.slice(-10), p.guide, { place: p.name, sights: p.sights.join(", "), foods: p.foods.join(", "), good_months: p.months.join(", "), days: trip.nights + 1, people: P().people || null, month: P().departDate ? +P().departDate.slice(5, 7) : null, from: E.origin(P().from)?.name || null, estimate: P().onboarded ? `${computePlan(u).fund} đồng/người` : null });
      out = r.reply.slice(0, 2500); note = L("AI trả lời, có thể chưa chính xác", "AI answer, may be inaccurate");
    } catch { out = local(text) || L(`AI chưa trả lời được lúc này. ${gname()} vẫn trả lời được về mùa đi, món ăn, điểm chơi, đường đi, đồ cần mang và mọi việc về quỹ.`, `The AI isn't available right now. I can still answer about seasons, food, sights, getting there, packing and your fund.`); }
    typing.remove(); if (U() !== u || place() !== p) return;
    hist.push({ role: "user", text: text.slice(0, 400) }, { role: "assistant", text: out.slice(0, 400) }); if (hist.length > 20) hist.splice(0, hist.length - 20);
    speak(out, note);
  }
  // Việc về quỹ, lịch góp, hồ sơ, nhóm: dùng đúng các lệnh của Sóng. Còn lại nhân vật tư vấn.
  const FUND = / (lich (gop|dong|nhac)|gop|dong quy|nop|quy|con thieu|tien do|lich su|du bao|hoan tac|chi phi|du toan|ngan sach|het bao nhieu|ton bao nhieu|nhac|thong bao|lien ket lich|excel|sua thong tin|doi (phuong tien|ngay|so thich|nhip)|thu nhap|luong|nhom|lich trinh|khao sat|dang xuat|da chi|da tieu|bu duoc khong|deposit|fund) /;
  const ALLOW = new Set(["crisis", "survey-step", "feedback-follow", "fund-edit"]);
  const allows = (id) => !place() || ALLOW.has(id);
  const isFund = (text) => String(text).startsWith("__") || FUND.test(" " + E.norm(text) + " ") || TypedIntent.contribution(text) || contributionQuestion(text) || isMonthlyContributionQuestion(text) || /^\s*[\d.,]+\s*(k|tr|triệu|nghìn|ngàn|củ|đ)?\s*\d*\s*$/i.test(text) || greetRe.test(String(text).toLowerCase());
  const reply0 = reply;
  reply = function (text) {
    const p = place(), raw = String(text); if (!p || !U()) return reply0(text);
    if (raw.startsWith("__kit:")) return reply0(text);
    if (Talk.isCrisis(raw) || LangBridge.crisisWords.test(raw)) return reply0(text);
    if (raw === "__help") return bot(`<b>Nhắn ${gname()} để…</b><ul><li>Hỏi về ${p.name}: mùa đi, món ăn, điểm chơi, cách đi, đồ cần mang</li><li><b>Ghi tiền góp</b> · “Góp 200k”</li><li><b>Xem quỹ</b> · “Còn thiếu bao nhiêu?”, “Lịch góp”, “Lịch sử góp”</li><li><b>Sửa thông tin</b> · “Đổi phương tiện”, “Sửa thông tin”</li><li><b>Đi nơi khác</b> · “Mình muốn đi Huế”</li></ul>`, menuChips());
    const cmd = L("", "en") && !raw.startsWith("__") && !flow && !editing && !proposal && P().onboarded ? LangBridge.command(raw) : null;
    if (!flow && !editing && !proposal && !raw.startsWith("__") && SongVN.fromChat(raw)) return;
    if (!P().onboarded || flow || editing || proposal || cmd || isFund(raw)) return reply0(text);
    return consult(raw);
  };

  /* ---------- Tổng quan, Kế hoạch ---------- */
  const dash0 = renderDashboard;
  renderDashboard = function () {
    dash0.apply(this, arguments);
    const p = place(), box = $("#overview"); if (!p || !U()) return;
    const dates = box.querySelector(".trip-dates"); // phần ngày đi chỉ dựng một lần cho mỗi chuyến
    const back = dates?.querySelector(":scope > p"), backText = L(`Ngày về là ngày về đến ${home()}.`, `Return date is when you get back to ${home()}.`);
    if (back && back.textContent !== backText) back.textContent = backText;
    const t = dates?.querySelectorAll(".trip-date-times label"); if (t) [[`Giờ rời ${home()}`, `Leave ${home()}`], [`Giờ về đến ${home()}`, `Back in ${home()}`]].forEach((x, i) => { const n = t[i]?.firstChild; if (n && n.data !== L(...x)) n.data = L(...x); });
    const hero = box.querySelector(".beach-hero");
    if (hero && hero.dataset.vn !== p.id) { hero.dataset.vn = p.id; hero.innerHTML = `<div class="vn-cover" data-vn-photo="${p.id}" data-g="${p.guide}"><a data-credit hidden target="_blank" rel="noopener"></a></div><div class="hero-copy"><b></b><span data-keep>${p.sights[0]}</span></div>`; hero.querySelector("b").textContent = countdownText(); SongVN.photo(p); }
    const scene = box.querySelector(".fund-sea-scene");
    if (scene && !scene.querySelector(".vn-scene")) scene.insertAdjacentHTML("beforeend", `<div class="vn-scene" data-g="${p.guide}">${vnGuideArt(p.guide, 128)}</div>`);
    const sc = box.querySelector(".season-card");
    if (sc) sc.innerHTML = `<h3>${VN_GUIDES[p.guide].icon} Gợi ý ở ${p.name}</h3><p class="season-sum">${esc(seasonText())}</p><h4>📍 Nên đi</h4><div class="season-places">${CATALOG.filter((x) => x.cat === "place").slice(0, 3).map((x) => `<div class="rowline lineitem"><span>📍 ${esc(x.name)}</span><b>${U().plan[x.id] ? "✓ đã có" : ""}</b></div>`).join("")}</div><h4>🍜 Ăn gì</h4><p>${p.foods.map(esc).join(" · ")}</p><div><button data-go="menu">📍 Xem thêm ở Khám phá</button>${Team.mine() && !Team.mine().pending ? '<button data-go="group">❤️ Bình chọn cùng nhóm</button>' : ""}</div>`;
  };
  // Ô sửa chi phí ngay trong Kế hoạch: nơi khác Đà Nẵng chưa có bảng giá nên người dùng tự thay bằng giá thật
  const LINE = { go: ["Đi lại khứ hồi", "Return transport"], stay: ["Chỗ ở", "Stay"], food: ["Ăn uống", "Food"], fun: ["Vé, đi lại tại chỗ", "Tickets, local travel"] };
  function costHtml(pl) {
    const p = P();
    return `<section class="card cost-edit vn-lines" id="vnLines"><div class="card-title">🧾 ${L("Chi phí một người", "Cost per person")}</div>
      ${pl.lines.map((x) => `<label><span>${L(...LINE[x.key])}</span><input name="${x.key}" inputmode="numeric" value="${currencyFormat.format(x.amount)}"></label>`).join("")}
      ${budgetTotalsHtml(pl)}${p.people > 1 ? `<p class="hint">${L(`Cả nhóm ${p.people} người: ${fmt(pl.tripTotal * p.people)}`, `All ${p.people} people: ${fmt(pl.tripTotal * p.people)}`)}</p>` : ""}
      <p class="hint">${L("Số ban đầu là mức giả định, không phải giá thật. Bấm vào để thay bằng giá bạn tìm được.", "The starting numbers are assumptions, not real prices. Tap to replace them with prices you find.")}</p>
      ${Object.keys(p.edits || {}).length ? `<button type="button" data-vn-reset>${L("Dùng lại số ước tính", "Reset to estimates")}</button>` : ""}<button type="button" id="editCostsInChat">💬 ${L("Nhờ " + gname() + " chỉnh", "Edit in chat")}</button></section>`;
  }
  const costs0 = costSummaryHtml; costSummaryHtml = (u, pl) => pl.vn ? costHtml(pl) : costs0(u, pl);
  $("#explore").addEventListener("change", (e) => {
    if (!e.target.closest("#vnLines") || !place()) return;
    const v = e.target.value.trim(), x = v === "0" ? 0 : parseAmount(v) || +v.replace(/\D/g, ""), p = P(), y = $("#explore").scrollTop;
    p.edits = { ...p.edits }; if (v && Number.isFinite(x) && x <= 1e9) p.edits[e.target.name] = x; else delete p.edits[e.target.name];
    delete U().shifts; saveDb(); refreshAll(); $("#explore").scrollTop = y;
  });
  $("#explore").addEventListener("click", (e) => { if (e.target.closest("[data-vn-reset]")) { P().edits = {}; saveDb(); refreshAll(); } });
  const menu0 = renderMenu;
  renderMenu = function () {
    menu0.apply(this, arguments); const p = place(); if (!p) return;
    if (menuFilter === "stay") { const f = document.querySelector("#menuBody .filters")?.outerHTML || ""; $("#menuBody").innerHTML = f + stayHtml(p); }
  };
  const stayHtml = (p) => { const q = encodeURIComponent("khách sạn " + p.name); return `<h3>🏨 ${L("Khách sạn ở ", "Hotels in ")}${p.name}</h3><div class="card vn-stay"><p>${L("Mình chưa có danh sách phòng đã kiểm chứng ở đây. Bạn xem giá và đánh giá mới nhất ở:", "I don't have a verified room list here yet. See current prices and reviews on:")}</p><div class="actions"><a href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">Google Maps ↗</a><a href="https://www.booking.com/searchresults.vi.html?ss=${encodeURIComponent(p.name + ", Việt Nam")}" target="_blank" rel="noopener">Booking.com ↗</a></div></div>`; };
  const SPEAK = { may: ["Kiểm tra dự báo trước khi đi đèo, tránh chạy xe khi sương mù dày.", "Hỏi người dân trước khi chụp ảnh họ và vào nhà.", "Leo núi dài nên đi cùng người dẫn đường địa phương."], pho: ["Giữ điện thoại và túi ở phía trong khi đi bộ sát lòng đường.", "Gọi xe qua ứng dụng hoặc chốt giá trước khi đi.", "Hỏi giá trước ở chợ và quán không có bảng giá."], den: ["Mặc kín vai và gối khi vào chùa, lăng, đền.", "Không chạm hoặc trèo lên hiện vật, tượng, tường cổ.", "Hỏi trước khi quay phim hoặc dùng đèn chụp."], sen: ["Mặc áo phao khi đi xuồng, kể cả khi biết bơi.", "Chợ nổi họp sớm, nên hỏi giờ từ hôm trước.", "Chốt giá thuê ghe và lộ trình trước khi lên."], la: ["Đi hang và rừng sâu cùng người dẫn đường được phép.", "Không vào hang, suối khi có mưa lớn.", "Mang rác về, không cho thú ăn."], song: ["Chỉ tắm ở khu có cứu hộ và theo cờ báo trên bãi.", "Xem tin biển động và lịch tàu trước khi ra đảo.", "Hỏi giá theo kg và phí chế biến trước khi gọi hải sản."] };
  const tips = () => SPEAK[guide()];
  const packList = () => L(PACK, PACK_EN)[guide()].replace(/\.$/, "").split(/, |; /).map((x) => up1(x.replace(/^and /, "")));
  return { place, guide, name, gname, home, spot, enter, drop, list, migrate, apply, allows, nextStep, ask, answer, prefill, hi, tips, packList, touched, seasonText };
})();
