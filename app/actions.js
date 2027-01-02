/* SongActions: một đường duy nhất để sửa chuyến đi bằng lời, dùng chung cho mọi nhân vật và cho AI.
   Câu nhắn (parse) hoặc thẻ [[do:…]] của AI (extract) → run() kiểm tra, sửa dữ liệu → refreshAll() vẽ lại cả sáu mục → báo đã đổi gì, có Hoàn tác.
   Danh sách việc làm được khai báo ở system.js (SONG_SYSTEM.actions), máy chủ AI đọc cùng danh sách đó. */
const SongActions = (() => {
  const E = VNEngine, L = (vi, e) => typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi" ? e : vi, DEF = SONG_SYSTEM.actions;
  const ISO = /^\d{4}-\d\d-\d\d$/, shift = (d, n) => tripDay(Date.parse(d) + n * TRIP_DAY);
  const nDays = () => currentTrip().nights + 1;
  const item = (name) => { const n = E.norm(name); return n.length < 2 ? null : CATALOG.find((x) => E.norm(x.name) === n) || CATALOG.filter((x) => { const k = E.norm(x.name).replace(/ \(.*/, ""); return k.length > 2 && ((" " + n + " ").includes(" " + k + " ") || n.length > 4 && (" " + k + " ").includes(" " + n + " ")); }).sort((a, b) => b.name.length - a.name.length)[0] || null; };
  const originId = (v) => { const n = E.norm(v); return Object.keys(VN_ORIGINS).find((k) => k === n.replace(/ /g, "") || E.norm(VN_ORIGINS[k][0]).replace(/^tp /, "") === n.replace(/^(tp|thanh pho) /, "")) || (/^(sai gon|saigon|hcm|tphcm|ho chi minh city)$/.test(n) ? "hcm" : null); };
  const LEVEL = { save: "tiết kiệm", normal: "vừa phải", comfy: "thoải mái" }, LEVEL_EN = { save: "budget", normal: "mid-range", comfy: "comfort" };
  const COST = { stay: ["tiền chỗ ở", "stay"], food: ["tiền ăn", "food"], fun: ["vé và đi lại tại chỗ", "tickets and local travel"], go: ["vé khứ hồi", "return transport"] };

  // Kiểm tra một việc; trả về {say, do} hoặc {error}
  function check(k, v, p, u) {
    if (!Object.hasOwn(DEF, k) || DEF[k].vn && !SongTrip.place()) return null;
    v = String(v).trim().slice(0, 80); const n = Number(v), fail = (vi, e) => ({ error: L(vi, e) });
    if (k === "trip") { const r = E.byId(v) || (() => { const f = E.find(v); return f.type === "exact" ? f.place : null; })(); return r ? { trip: r.id, say: L(`Chuyển sang chuyến ${r.name}`, `Switch to the ${r.name} trip`) } : null; }
    if (k === "days") {
      if (!Number.isInteger(n) || n < 1 || n > 14) return fail("Số ngày cần từ 1 đến 14.", "Trips can be 1 to 14 days.");
      return { say: L(`đi ${n} ngày`, `${n} day${n > 1 ? "s" : ""}`), do: () => { p.days = n; if (p.departDate) p.returnDate = shift(p.departDate, n - 1 + (currentTrip().confirmed ? (tripDayStart(currentTrip().finish) - tripDayStart(currentTrip().start)) / TRIP_DAY - currentTrip().nights : 0)); } };
    }
    if (k === "depart" || k === "back") {
      if (!ISO.test(v) || !Number.isFinite(Date.parse(v)) || tripDay(Date.parse(v)) !== v || v < vietnamDay.format()) return fail("Ngày này chưa hợp lệ hoặc đã qua.", "That date isn't valid or has passed.");
      return { say: k === "depart" ? L(`ngày đi ${dateLabel(v)}`, `leaving ${dateLabel(v)}`) : L(`ngày về ${dateLabel(v)}`, `back on ${dateLabel(v)}`), do: () => { const want = nDays(), had = p.departDate && p.returnDate, len = had ? (Date.parse(p.returnDate) - Date.parse(p.departDate)) / TRIP_DAY : nDays() - 1; if (k === "depart") { p.departDate = v; p.returnDate = shift(v, len); for (let i = 0; i < 4 && !had && (!currentTrip().confirmed || nDays() < want); i++) p.returnDate = shift(p.returnDate, 1); /* đường xa: nới ngày về để vẫn đủ số ngày đã chọn */ } else { p.returnDate = v; if (!p.departDate || p.departDate > v) p.departDate = shift(v, -len); } } };
    }
    if (k === "from") { const o = originId(v); return o ? { say: L(`đi từ ${VN_ORIGINS[o][0]}`, `from ${VN_ORIGINS[o][0]}`), do: () => { p.from = o; const t = VNPlan.target(p); if (t) { p.travel = VNPlan.best(t, o); delete p.carrier; } /* xa quá thì đổi sang bay, gần thì đi xe */ else { p.travel = TRAVEL_OPTIONS[p.travel] ? p.travel : "bus"; if (p.carrier === undefined) p.carrier = null; } } } : fail("Mình chưa có nơi xuất phát này. Bạn chọn thành phố gần nhất nhé.", "I don't have that starting city. Try the nearest big one."); }
    if (k === "travel") { const o = VNPlan.options(SongTrip.place(), p.from).find((x) => x.key === v); return o ? { say: L(`đi bằng ${o.label.replace(/^\S+ /, "").toLowerCase()}`, v === "plane" ? "by plane" : "by road or rail"), do: () => { p.travel = v; } } : fail("Chặng này không có phương tiện đó.", "That option isn't available for this route."); }
    if (k === "people") return Number.isInteger(n) && n >= 1 && n <= 99 ? { say: L(`${n} người đi`, `${n} people`), do: () => { p.people = n; } } : fail("Số người cần từ 1 đến 99.", "Group size must be 1 to 99.");
    if (k === "level") return LEVEL[v] ? { say: L(`mức chi ${LEVEL[v]}`, `${LEVEL_EN[v]} spending`), do: () => { p.budget = v; p.stay = BUDGET_OPTIONS[v].stay; } } : null;
    if (k === "add" || k === "remove") { const x = item(v); if (!x) return fail(`${SongTrip.name()} chưa có “${v}” trong danh mục. Bạn thêm ở Khám phá → Thêm địa điểm nhé.`, `“${v}” isn't in the ${SongTrip.name()} list. Add it under Explore.`); return { say: k === "add" ? L(`thêm ${x.name}`, `add ${x.name}`) : L(`bỏ ${x.name}`, `remove ${x.name}`), do: () => { if (k === "add") u.plan[x.id] = 1; else delete u.plan[x.id]; } }; }
    if (COST[k]) return Number.isSafeInteger(n) && n >= 0 && n <= 1e8 ? { say: L(`${COST[k][0]} ${fmt(n)}`, `${COST[k][1]} ${fmt(n)}`), do: () => { p.edits = { ...p.edits, [k]: n }; } } : fail("Số tiền này chưa hợp lệ.", "That amount isn't valid.");
    return null;
  }

  const view = () => { const u = U(), pl = computePlan(u), t = pl.trip; return { days: t.nights + 1, dates: t.confirmed ? `${dateLabel(tripDay(t.start))}–${dateLabel(tripDay(t.finish))}` : "", fund: pl.fund, per: schedule(u, pl)[0]?.amount || 0, unit: FREQ_OPTIONS[freqOf(u)].unit, mode: VNPlan.target(P()) ? VNPlan.chosen(VNPlan.target(P()), P()).label.replace(/^\S+ /, "").toLowerCase() : "" }; };
  let last = null; // để hoàn tác: chỉ các trường của chuyến đi, không đụng tiền đã góp
  const PICK = ["departDate", "returnDate", "days", "from", "travel", "carrier", "people", "budget", "stay", "edits"];
  function run(list) {
    const u = U(), p = P(), jobs = list.map(([k, v]) => check(k, v, p, u)).filter(Boolean); if (!jobs.length) return false;
    const bad = jobs.find((j) => j.error); if (bad) { bot(esc(bad.error), menuChips()); return true; }
    const go = jobs.find((j) => j.trip); if (go) { SongVN.choose(go.trip, null, { stay: true }); return true; }
    const before = view(), snap = { trip: p.trip, p: JSON.stringify(Object.fromEntries(PICK.map((k) => [k, p[k]]))), plan: JSON.stringify(u.plan), shifts: u.shifts };
    jobs.forEach((j) => j.do());
    if (p.departDate && p.returnDate && !currentTrip().confirmed) { restore(snap); bot(L("Khoảng ngày này chưa đủ thời gian cho hai chặng đi và về. Mình giữ nguyên như cũ.", "Those dates don't leave enough time to travel both ways, so I kept the old ones."), menuChips()); return true; }
    last = snap; commit(); const now = view();
    const diff = [now.mode && before.mode !== now.mode && !jobs.some((j) => j.say.includes(now.mode)) && L(`đi ${now.mode}`, P().travel === "plane" ? "by plane" : "by road or rail"), before.days !== now.days && L(`lịch ${now.days} ngày`, `${now.days}-day plan`), before.dates !== now.dates && now.dates && L(`ngày ${now.dates}`, now.dates), before.fund !== now.fund && L(`quỹ ${fmt(before.fund)} → <b>${fmt(now.fund)}</b>`, `fund ${fmt(before.fund)} → <b>${fmt(now.fund)}</b>`), now.per > 0 && before.per !== now.per && L(`mỗi ${now.unit} góp ${fmt(now.per)}`, `${fmt(now.per)} each period`), u.group && before.fund !== now.fund && L("phần của bạn trong nhóm", "your share in the group")].filter(Boolean);
    bot(`✅ ${L("Đã sửa: ", "Changed: ")}<b data-keep>${jobs.map((j) => esc(j.say)).join(", ")}</b>.${diff.length ? `<br>${L("Cập nhật theo: ", "Also updated: ")}${diff.join(" · ")}.` : ""}`, [{ label: L("↩️ Hoàn tác", "↩️ Undo"), value: "__undo_do" }, { label: L("🗓️ Xem Kế hoạch", "🗓️ See the plan"), value: "__tab:explore" }, ...menuChips()]);
    return true;
  }
  function restore(s) { const u = U(), p = P(), old = JSON.parse(s.p); for (const k of PICK) if (old[k] === undefined) delete p[k]; else p[k] = old[k]; u.plan = JSON.parse(s.plan); if (s.shifts) u.shifts = s.shifts; }
  // Mọi thay đổi của chuyến đi kết thúc ở đây: lịch góp chia lại, lưu, vẽ lại đủ sáu mục, nhóm nhận số mới khi lưu
  function commit() { delete U().shifts; Season.setForecast(null); saveDb(); refreshPanels("menu"); refreshAll(); }
  function undo() { if (!last || last.trip !== P().trip) return bot(L("Không có gì để hoàn tác.", "Nothing to undo."), menuChips()); const s = last; last = null; restore(s); commit(); if (s.shifts) { U().shifts = s.shifts; saveDb(); } bot(L(`↩️ Đã trả lại như trước. Quỹ <b>${fmt(computePlan(U()).fund)}</b>.`, `↩️ Restored. Fund <b>${fmt(computePlan(U()).fund)}</b>.`), menuChips()); }

  /* ---------- hiểu câu nhắn ---------- */
  const ASK = /(?:^| )(?:bao nhieu|co nen|co duoc|thi sao|the nao|nhu nao|neu|tai sao|vi sao|lam gi|may gio|khi nao|mat bao lau|bao lau|what|how|should|why|when|if)(?: |$)/;
  const GO = /^(?:\w+ ){0,3}?(?:chuyen sang|chuyen qua|doi sang|doi qua|mo|xem|quay lai|quay ve|tro lai|tro ve|ve lai|sang|qua|switch to|open|go back to|back to)(?: lai)? (?:chuyen |trip |the )?(?:di )?/;
  // "đi ngày 10/3/2027", "ngày 10 tháng 3", "10/3 đến 13/3". Không ghi năm thì lấy lần tới gần nhất
  function dates(text) {
    const now = vietnamDay.format(), iso = (d, m, y) => { const two = (x) => String(x).padStart(2, "0"), make = (yy) => `${yy}-${two(m)}-${two(d)}`; if (y) return make(y.length === 2 ? "20" + y : y); const a = make(now.slice(0, 4)); return a >= now ? a : make(+now.slice(0, 4) + 1); };
    return [...text.matchAll(/(?<![\d\/])(\d{1,2})(?:\s*\/\s*(\d{1,2})(?:\s*\/\s*(\d{4}|\d{2}))?|-(\d{1,2})-(\d{4})|\s+(?:tháng|thang)\s+(\d{1,2})(?:\s*(?:năm|nam|\/)?\s*(\d{4}))?)(?![\d\/]|\s*(?:ngày|ngay|đêm|dem|người|nguoi))/gi)].slice(0, 2).map((m) => iso(m[1], m[2] || m[4] || m[6], m[3] || m[5] || m[7]));
  }
  // "khách sạn 600k một đêm" khi đi đông: chưa rõ giá phòng hay giá mỗi người thì hỏi lại, không tự nhân
  function stayAsk(list, text) {
    const p = P(), n = " " + E.norm(text) + " ", job = list?.find(([k]) => k === "stay"); if (!job || p.people === 1 || / (moi nguoi|mot nguoi|1 nguoi|per person|each|dau nguoi) |\/ ?(người|nguoi|person)/i.test(n + text)) return false;
    const many = p.people || 2, rooms = Math.ceil(many / 2), each = Math.round(job[1] * rooms / many / 1000) * 1000;
    if (/ (phong|room) /.test(n) && p.people) { job[1] = each; return false; }
    bot(L(`Số tiền này là giá <b>một phòng</b> hay giá <b>mỗi người</b>? Chưa sửa gì cả.`, `Is that <b>per room</b> or <b>per person</b>? Nothing has changed yet.`), [
      { label: L(`🛏️ Giá phòng (${rooms} phòng cho ${many} người)`, `🛏️ Per room (${rooms} room${rooms > 1 ? "s" : ""} for ${many})`), value: "__do:stay=" + each }, { label: L("👤 Giá mỗi người", "👤 Per person"), value: "__do:stay=" + job[1] }, ...menuChips()]);
    return true;
  }
  function parse(raw) {
    const text = String(raw), s = E.norm(text), n = " " + s + " "; if (!s || text.startsWith("__") || text.length > 160) return null;
    const q = E.parse(text), to = q.named[0] && E.byId(q.named[0]);
    // đổi chuyến: "chuyển sang Huế", "mở chuyến Đà Nẵng", "quay lại Sa Pa"
    if (to && GO.test(s)) { const rest = s.replace(GO, ""), names = [E.norm(to.name), E.norm(to.name).replace(/^tp /, ""), ...to.alias.map(E.norm)]; if (names.some((x) => rest === x || rest.startsWith(x + " ") || rest === x.replace(/ /g, ""))) return [["trip", to.id]]; }
    if (!P().onboarded || /\?\s*$/.test(text) || / khong$/.test(s) && !/^khong /.test(s) || ASK.test(s) || / (gop|da chi|da tieu|vua chi|nop|rut|dong quy) /.test(n)) return null;
    if (to && to.id !== P().trip && !/^(them|cho them|bo|xoa|add|remove|skip) /.test(s)) return null; // đang nói về nơi khác: không sửa chuyến đang mở
    const out = [], vn = Boolean(SongTrip.place()); let m;
    const day = (vn || P().days && !P().returnDate) && / (di|ve|ngay|khoi hanh|xuat phat|leave|leaving|depart|from|return|back) /.test(n) ? dates(text) : [];
    if (day.length) return day.length > 1 ? [["depart", day[0]], ["back", day[1]]] : [[/ (ngay ve|ve ngay|tro ve|quay ve|return|back) /.test(n) && !/ (ngay di|di ngay|xuat phat|khoi hanh) /.test(n) ? "back" : "depart", day[0]]];
    if ((m = / (?:doi|sua|chinh|tang|giam|rut|keo dai|thanh|len|con|xuong|di|o|choi|go for|make it|change)(?: \w+){0,3}? (\d{1,2}) ?(?:ngay|n\d?d?|days?) /.exec(n)) && !/ \d{1,2} ngay (nua|truoc|toi|qua|sau) /.test(n)) out.push(["days", m[1]]);
    else if ((m = / (them|bot|keo dai them|rut bot|giam) (\d) ngay /.exec(n))) out.push(["days", nDays() + (/them/.test(m[1]) ? +m[2] : -m[2])]);
    if (q.from && !q.near && (!to || to.id === P().trip) && / (tu|xuat phat|khoi hanh|o|from) /.test(n) && q.from !== P().from) out.push(["from", q.from]);
    if (!vn) return out.length ? out : null;
    if (/ (doi|chuyen|chon|di|bang|sang|by|take) /.test(n)) { if (/ (may bay|plane|fly|flight) /.test(n)) out.push(["travel", "plane"]); else if (/ (xe khach|xe rieng|tau hoa|di tau|di xe|bang xe|bus|train) /.test(n)) out.push(["travel", "bus"]); }
    if ((m = / (?:nhom|doan|tong|co|di|la|thanh|con|for)(?: \w+){0,2}? (\d{1,2}) (?:nguoi|people) /.exec(n))) out.push(["people", m[1]]);
    if (/ (tiet kiem hon|re hon|cheaper|(muc|kieu|di|o|sang) (tiet kiem|re)) /.test(n)) out.push(["level", "save"]); else if (/ (muc|kieu|di|o|sang) (vua phai|binh thuong) /.test(n)) out.push(["level", "normal"]); else if (/ (thoai mai hon|sang hon|xin hon|(muc|kieu|di|o) (thoai mai|sang)) /.test(n)) out.push(["level", "comfy"]);
    if ((m = /(?:^| )(them|cho them|bo|xoa|khong di|khong an|bot|add|remove|skip) (.+)$/.exec(s)) && !out.length) { const name = m[2].replace(/ (vao|khoi|ra khoi|trong|to|from) .*$/, "").replace(/^(diem|mon|cho) /, ""), x = item(name); if (x) out.push([/them|add/.test(m[1]) ? "add" : "remove", x.name]); }
    const money = !out.length && /\d/.test(text) ? parseAmount(text.replace(/\d+\s*(ngày|đêm|người|ngay|dem|nguoi)/gi, "")) : 0;
    if (money >= 10000) { const per = / (dem|toi|night) /.test(n) ? Math.max(1, nDays() - 1) : / (moi|mot|1|per) (ngay|day) | ngay$/.test(s) ? nDays() : 1; const k = / (khach san|cho o|phong|homestay|hotel|stay) /.test(n) ? "stay" : / (an uong|tien an|food) /.test(n) ? "food" : / (ve tham quan|ve vao|tham quan|thue xe may|tickets) /.test(n) ? "fun" : / (ve xe|ve may bay|ve tau|tien xe|di lai|ve khu hoi|flight|bus ticket) /.test(n) ? "go" : null; if (k) out.push([k, money * per]); }
    return out.length ? out : null;
  }
  // Thẻ của AI: bỏ khỏi câu trả lời, việc hợp lệ thành nút để người dùng xác nhận
  const TAG = /\[\[\s*do\s*:\s*([a-z]+)\s*=\s*([^\]]{1,80})\]\]/gi;
  function extract(reply) {
    const chips = [], seen = new Set();
    const text = String(reply).replace(TAG, (_, k, v) => { k = k.toLowerCase(); const c = check(k, v, P(), U()); if (c?.say && !seen.has(k + v) && chips.length < 3) { seen.add(k + v); chips.push({ label: "✅ " + up1(c.say), value: `__do:${k}=${v.trim()}` }); } return ""; }).replace(/\[\[[^\]]*\]?\]?/g, "").replace(/[ \t]+\n/g, "\n").trim();
    return { text, chips };
  }
  // Trả về true nếu đã nhận câu này
  function handle(raw) {
    const s = String(raw), m = /^__do:([a-z]+)=(.{1,80})$/.exec(s);
    if (m) return run([[m[1], m[2]]]) || (bot(L("Việc này không còn áp dụng được.", "That no longer applies."), menuChips()), true);
    if (s === "__undo_do") { undo(); return true; }
    const list = parse(s); return list ? stayAsk(list, s) || run(list) : false;
  }
  return { parse, run, extract, handle, commit, check };
})();
