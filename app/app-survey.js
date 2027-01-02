/* Sóng – Khảo sát làm quen và sửa từng mục hồ sơ.
   Một phần của app.js đã tách theo thứ tự cũ: app-core → app-media → app-chat → app-survey → app-plan → app-tabs → app.js.
   Các file dùng chung biến toàn cục, nên giữ đúng thứ tự <script> trong index.html. Xem ARCHITECTURE.md. */
/* ---------------- Sửa thông tin đã khai ---------------- */
// Mỗi nhóm: các trường bị xoá để hỏi lại, và có cần lập lại danh sách hoạt động không
const EDIT_GROUPS = {
  name: { label: "👤 Tên gọi", fields: { name: null } },
  gender: { label: "🙋 Xưng hô", fields: { gender: null } },
  age: { label: "🎂 Tuổi", fields: { age: null } },
  work: { label: "💼 Công việc", fields: { occupation: null, sources: null, income: null, payday: null } },
  income: { label: "💰 Thu nhập mỗi tháng", fields: { income: null } },
  freq: { label: "📆 Nhịp góp quỹ", fields: { freq: null, payday: null } },
  months: { label: "⏳ Góp trong bao nhiêu tháng", fields: { months: undefined } },
  styles: { label: "🎒 Kiểu chơi", fields: { styles: null }, replan: true },
  budget: { label: "💰 Mức chi tiêu", fields: { budget: null }, replan: true },
  travel: { label: "✈️ Phương tiện, hãng", fields: { travel: null, carrier: undefined } },
  from: { label: "🧭 Nơi xuất phát", fields: { from: null, travel: null } },
  lodging: { label: "🏨 Chỗ ở và chia phòng", fields: {} },
  transport: { label: "🛵 Thuê xe máy", fields: { transport: null } },
  bana: { label: "🚠 Đi Bà Nà hay không", fields: { bana: undefined }, replan: true },
  gear: { label: "👕 Tiền quần áo, đồ biển", fields: { gearAmt: undefined, gear: null } },
  shop: { label: "🎁 Tiền mua quà", fields: { shopAmt: undefined, shopping: undefined } },
};
let editing = null;
const surveyUser = () => editing ? {...U(),profile:editing.draft} : U();
const numberAnswered = (p, f) => Number.isFinite(p[f]) || Boolean(p[f + "Answer"]);

function proposeNumberEdit(step, input) {
  const u = U();
  const result = surveyNumber(step, input, u);
  if (result.error) return bot(result.error, menuChips());
  const names = {income:"thu nhập",months:"thời gian góp",gear:"tiền đồ đi biển",shopping:"tiền mua quà"};
  const name = names[step];
  const summary = result.reply.kind === "private" ? "Bỏ qua " + name + " trong dự toán nha?"
    : `Dùng ${numberDescription({[result.field]:result.applied,[result.field + "Answer"]:result.reply.kind === "exact" ? null : result.reply},result.field, NUMBER_FIELDS[step].money ? fmt : n => n + " tháng")} cho ${name} nha?`;
  const explanation = numericDecisionText(step, result, u);
  return propose(step === "income" && result.reply.kind === "exact"
    ? "Mình cập nhật thu nhập thành " + spokenMoney(result.applied) + " mỗi tháng nhé?"
    : summary + (explanation ? " " + explanation : ""), () => {
    applySurveyNumber(u.profile, result);
    if (step === "months") delete u.shifts;
    if (step === "income") return commitAction("Mình cập nhật thu nhập rồi." + affordText(u));
    commitAction(`Đã cập nhật.${budgetTotalsHtml(computePlan(u))}`);
  });
}

function profileSummary(p, asRows) {
  const tv = TRAVEL_OPTIONS[p.travel];
  const carrier = p.travel === "plane" ? ((CARRIERS.plane.find((c) => c.id === p.carrier) || {}).name || "chưa chọn hãng") : "";
  const pl = computePlan(U());
  const rows = [
    ["Tên", esc(p.name || "")], ["Tuổi", numberDescription(p, "age")],
    ["Công việc", p.occupation === "student" ? "Sinh viên" : "Đã đi làm"], ["Thu nhập", numberDescription(p, "income", fmt)],
    ["Nhịp góp", FREQ_OPTIONS[p.freq] ? FREQ_OPTIONS[p.freq].label : ""],
    ...(p.freq === "month" && Number.isFinite(p.payday) ? [["Ngày nhận lương", "ngày " + p.payday]] : []),
    ["Góp xong", hasDates() ? `trong ${planMonths(U())} tháng (trước ${planEnd(U()).toLocaleDateString("vi-VN")})` : Number.isInteger(p.months) ? `trong ${planMonths(U())} tháng` : "Chưa chọn ngày đi"],
    ["Mức chi tiêu", BUDGET_OPTIONS[p.budget] ? BUDGET_OPTIONS[p.budget].label : ""],
    ["Đi lại", tv ? tv.label.replace(" (khứ hồi)", "") + (carrier ? " · " + carrier : "") : ""],
    ["Khách sạn", p.lodging ? `${p.lodging.stars ? p.lodging.stars + " sao" : "Linh hoạt"} · ${esc((HOTEL_DATA.areas[p.lodging.area] || "ở đâu cũng được"))}` : ""],
    ["Phòng đã chọn", (() => { const sel = p.lodging?.selection, h = sel && HOTEL_DATA.hotels.find((x) => x.id === sel.hotelId), r = h && h.rooms.find((x) => x.id === sel.roomId);
      return h && r ? `${esc(h.name)} · ${esc(r.name)}` : "Giá dự trù"; })()],
    ["Ở phòng", HotelCatalog.description(pl.lodging)],
    ["Xe máy", TRANSPORT_OPTIONS[p.transport] ? (p.transport === "solo" ? "🏍️ Thuê riêng" : "🛵 Đi chung") : ""],
    ["Xưng hô", p.gender === "male" ? "Nam" : p.gender === "female" ? "Nữ" : "Không nói"],
    ["Bà Nà", p.bana ? "Có" : "Không"],
    ["Quần áo, đồ biển", fmt(pl.personal[0].amount)], ["Quà", fmt(pl.personal[1].amount)],
  ];
  const own = VNPlan.of(p);
  if (own) { const skip = ["Khách sạn", "Phòng đã chọn", "Ở phòng", "Xe máy", "Bà Nà"]; for (let i = rows.length - 1; i >= 0; i--) if (skip.includes(rows[i][0])) rows.splice(i, 1); }
  { const t = VNPlan.target(p); if (t) rows.find((r) => r[0] === "Đi lại")[1] = `${esc(SongTrip.home())} → ${esc(t.name)} · ${VNPlan.chosen(t, p).label}`; }
  if (asRows) return rows;
  return `<div class="fare"><table>${rows.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join("")}</table></div>`;
}
// Liệt kê đúng các mục vừa thay đổi: "Tuổi: 23 → 24"
function changedRows(beforeRows, afterRows) {
  const plainText = (h) => String(h).replace(/<[^>]+>/g, "");
  const list = afterRows.filter(([k, v], i) => plainText(v) !== plainText(beforeRows[i]?.[1] ?? ""))
    .map(([k, v], i) => `<li><b>${k}</b>: ${plainText(beforeRows.find((r) => r[0] === k)?.[1] || "chưa có")} → <b>${plainText(v)}</b></li>`);
  return list.length ? `<ul class="changed">${list.join("")}</ul>` : "";
}
function editMenu() {
  const p = P();
  bot(`✏️ <b>Thông tin bạn đã khai</b>${profileSummary(p)}Bạn muốn sửa mục nào? Sóng chỉ hỏi lại mục đó rồi tính lại chi phí và lịch góp. Tiền đã góp vẫn giữ nguyên.<br><span class="hint">Mẹo: nhắn thẳng cũng được, ví dụ “đổi tuổi thành 24”, “góp hàng tuần thôi”, “ở 3 sao”, “đổi hãng sang Bamboo”, “rút 2 triệu khỏi quỹ”, “đổi ngày đi sang 20/6”, “bỏ Bà Nà khỏi kế hoạch”.</span>`,
    [...Object.entries(EDIT_GROUPS).filter(([k]) => !VNPlan.of(p) || !["lodging", "transport", "bana"].includes(k)).map(([k, g]) => ({ label: g.label, value: "__edit:" + k })),
      { label: "💵 Tiền trong quỹ", value: "__fund:menu" },
      { label: "🔄 Làm lại từ đầu", value: "__redo" }, { label: "✖️ Thôi", value: "__cancel_edit" }]);
}
function startEdit(key, lodging) {
  if (leaveEdit.text) return Talk.fallback(leaveEdit.text); // không mở lại bước sửa trong lúc đang thoát vì chính câu đó
  const g = EDIT_GROUPS[key];
  if (!g) return editMenu();
  const p = P();
  editing = {before:{...p}, draft:{...p}, replan:!!g.replan, key};
  if (key === "travel") return VNPlan.target(p) ? (editing.draft.travel = null, ask(nextStep() || "vntravel")) : ask("travel");
  if (VNPlan.of(p) && ["lodging", "transport", "bana"].includes(key)) { editing = null; return editMenu(); }
  if (key === "lodging") {
    editing.draft.lodging = lodging || {};
    // Đã đủ thông tin (vd. vừa chọn phòng từ gợi ý): cập nhật luôn, không hỏi thêm
    const nx = HotelChat.next(editing.draft);
    return nx ? ask(nx) : finishEdit();
  }
  for (const [f, v] of Object.entries(g.fields)) {
    if (v === undefined) delete editing.draft[f]; else editing.draft[f] = v;
    delete editing.draft[f + "Answer"];
  }
  ask(nextStep());
}
// Đang sửa thông tin mà người dùng nói sang chuyện khác: giữ nguyên thông tin cũ rồi trả lời câu mới
function leaveEdit(text) {
  editing = null;
  flow = null;
  refreshAll();
  // Đang bỏ dở bước sửa vì câu này: không được mở lại bước sửa cho chính câu này nữa (tránh lặp vô hạn)
  if (leaveEdit.text === text) return Talk.fallback(text);
  bot("Mình giữ nguyên thông tin cũ nha, lúc nào muốn sửa thì nhắn lại.");
  leaveEdit.text = text;
  try { route(Agent.clean(text)); } finally { leaveEdit.text = null; }
}
function cancelEdit() {
  editing = null;
  flow = null;
  refreshAll();
  bot("Ok, mình giữ nguyên thông tin cũ nha 👍", menuChips());
}
function finishEdit(intro = "") {
  const u = U(), ed = editing;
  if (ed.key === "travel" && currentTrip(u).confirmed && !tripWindow(budgetData, ed.draft).confirmed)
    return ask("travel", "Ngày và giờ hiện tại chưa đủ cho phương tiện đã chọn.");
  const before = computePlan(u);
  const rowsBefore = profileSummary(u.profile, true);
  if (ed.key === "lodging") ed.draft.room = lodgingEstimate(ed.draft, STAY_TIERS, HOTEL_DATA).capacity;
  editing = null; flow = null;
  const p = u.profile;
  for (const key of new Set([...Object.keys(ed.before), ...Object.keys(ed.draft)])) {
    if (ed.draft[key] !== ed.before[key]) {
      if (ed.draft[key] === undefined) delete p[key]; else p[key] = ed.draft[key];
    }
  }
  if (ed.replan) { u.plan = autoPlan(p); if (p.noSeafood) avoidSeafood(u.plan); }
  const plan = computePlan(u);
  if (plan.fund !== before.fund || ["work","freq","months"].includes(ed.key)) delete u.shifts;
  if (ed.key === "travel") Season.setForecast(null);
  saveDb(); refreshAll();
  const diff = changedRows(rowsBefore, profileSummary(p, true));
  if (!diff && JSON.stringify(ed.before) === JSON.stringify(p)) return bot("Thông tin này vẫn như cũ nên Sóng không đổi gì nha 👍", [{ label: "✏️ Sửa mục khác", value: "__edit" }, ...menuChips().slice(0, 3)]);
  intro = diff ? `${intro ? intro + "<br>" : ""}✏️ Sóng đã sửa:${diff}` : intro;
  if (ed.key === "income") return bot((intro || "Mình cập nhật thu nhập rồi.") + affordText(u), menuChips());
  const per = schedule(u, plan)[0]?.amount, unit = FREQ_OPTIONS[freqOf(u)].unit;
  bot(`${intro ? intro + "<br>" : ""}Đã cập nhật ✅${budgetTotalsHtml(plan)}` +
    (per === undefined ? `<br>${NO_DATES}` : `<br>Mức góp theo lịch khoảng <b>${fmt(per)}</b>/${unit}.`) +
    (ed.replan ? `<br><span class="hint">Sóng đã chọn lại hoạt động theo thông tin mới. Thêm bớt ở tab Kế hoạch nếu muốn.</span>` : "") +
    affordText(u), [{ label: "✏️ Sửa mục khác", value: "__edit" }, { label: "🧾 Xem chi phí", value: "chi phí" }, ...menuChips().slice(0, 3)]);
}

function confirmRedo() {
  propose("Làm lại khảo sát sẽ lập lại kế hoạch chi phí và lịch góp theo câu trả lời mới. Tiền bạn đã góp vẫn giữ nguyên. Làm lại chứ?", () => redoSurvey());
}

function nextStep() {
  const p = surveyUser().profile;
  if (editing?.key === "lodging") return HotelChat.next(p);
  if (!p.name) return "name";
  if (!numberAnswered(p, "age")) return "age";
  if (!p.occupation) return "occupation";
  if (p.occupation === "student" && !p.sources) return "sources";
  if (!numberAnswered(p, "income")) return "income";
  if (!p.freq) return "freq";
  if (p.freq === "month" && !numberAnswered(p, "payday")) return "payday";
  if (!p.gender) return "gender";
  if (!p.styles) return "styles";
  if (VNPlan.of(p)) return SongTrip.nextStep(p, editing?.key); // nơi khác Đà Nẵng: không hỏi khách sạn, xe máy, Bà Nà
  if (!p.onboarded) {
    const stayStep = HotelChat.next(p);
    if (stayStep) return stayStep;
  }
  if (!p.budget) return "budget";
  if (editing?.key === "from" && !p.from) return "vnfrom";
  if (VNPlan.away(p)) { if (!p.travel) { if (VNPlan.options(VNPlan.away(p), p.from).length > 1) return "vntravel"; p.travel = "bus"; } }
  else if (!p.travel || !TRAVEL_OPTIONS[p.travel]) return "travel";
  if (!VNPlan.away(p) && p.travel === "plane" && p.carrier === undefined) return "carrier";
  if (!p.lodging && !numberAnswered(p, "room")) return "room";
  if (!p.transport) return "transport";
  if (p.bana === undefined) return "bana";
  if (!Number.isFinite(p.gearAmt) && !p.gear) return "gear";
  if (!Number.isFinite(p.shopAmt) && p.shopping === undefined) return "shopping";
  if (!numberAnswered(p, "months")) return "months";
  return null;
}

const tripMonth = () => Number(departureDate().slice(5, 7));
const short = (n) => (n >= 1e6 ? (Math.round(n / 1e5) / 10).toLocaleString("vi-VN") + "tr" : Math.round(n / 1000) + "k");
const linkList = (arr) => arr.map((l) => `<a href="${l.url}" target="_blank" rel="noopener">${esc(l.name)}</a>`).join(" · ");
// Gợi ý hãng/nhà xe và giá cho một loại phương tiện vào một tháng
function travelInfo(kind, month, carrierId) {
  const m = month || tripMonth(), peak = PEAK_MONTHS.includes(m), season = peak ? "cao điểm" : "mùa thường";
  const tv = TRAVEL_OPTIONS[kind] || TRAVEL_OPTIONS.plane;
  if (tv.mode === "plane") {
    const rows = CARRIERS.plane.map((c) => `<tr${c.id === carrierId ? ' class="me"' : ""}><td><a href="${c.url}" target="_blank" rel="noopener">${c.name}</a><br><small>${esc(c.type)}</small></td><td>từ ${fmt(c.oneWayFrom)}/chiều<br><b>~${fmt(planeFare(c.id, m))}</b> khứ hồi</td></tr>`).join("");
    return `✈️ <b>Giá vé máy bay Hà Nội ⇄ Đà Nẵng, tháng ${m} (${season})</b>` +
      `<div class="fare"><table>${rows}</table></div>` +
      `<span class="hint">Giá “từ” là giá thấp nhất đã gặp, gồm thuế phí. Khứ hồi là mức dự trù. Giá trần nhà nước: ${fmt(FARE_CAP.oneWay)}/chiều (${FARE_CAP.note}, ${FARE_CAP.rule}). Đặt sớm 1–2 tháng, chọn chuyến sáng sớm hoặc tối thường rẻ hơn.</span>`;
  }
  const list = tv.mode === "train" ? CARRIERS.train : CARRIERS.bus;
  return `<b>${esc(tv.label)}</b>: dự trù <b>${fmt(tv.amount)}</b> khứ hồi.<br>${esc(tv.note)}.` +
    `<br>${tv.mode === "train" ? "Đơn vị chạy tàu" : "Nhà xe đang bán vé tuyến này"}: ${list.map((x) => esc(x.name)).join(", ")}.` +
    `<br><span class="hint">Nguồn: ${esc(tv.src)}. Dịp lễ, cuối tuần giá có thể cao hơn. Giá thật xem khi đặt: ${linkList(BOOKING_LINKS[tv.mode])}</span>`;
}
// Trả lời câu hỏi giá vé theo thời điểm
function fareAnswer(text) {
  const n = normalized(text);
  const mm = n.match(/thang\s*(\d{1,2})/); const m = mm ? Math.min(12, Math.max(1, +mm[1])) : null;
  const kind = /may bay|\bbay\b|hang bay/.test(n) ? "plane" : /tau/.test(n) ? (/giuong|nam|khoang/.test(n) ? "train_berth" : "train_seat") : /limo|cabin/.test(n) ? "limo" : /xe/.test(n) ? "bus" : (P().travel || "plane");
  bot(travelInfo(kind, m, P().carrier) + `<br><span class="hint">⚠️ Sóng không tự lên mạng tra giá theo thời gian thực được. Số trên lấy từ trang hãng, trang bán vé và báo chí (tra cứu 12/2026); bấm vào tên hãng để xem giá chính xác ngày bạn đi.</span>`, menuChips());
}

let retryStep = null, retryCount = 0;
function ask(step, retry, intro = "") {
  flow = step;
  // Hỏi lại nhiều lần mà vẫn chưa hiểu: nói rõ cách trả lời thay vì lặp y một câu
  if (retry) {
    retryCount = retryStep === step ? retryCount + 1 : 1;
    retryStep = step;
    if (retryCount >= 2) retry += "<br><span class=\"hint\">Bạn bấm một nút gợi ý bên dưới cho nhanh nha. Chưa chắc thì gõ <b>“tùy”</b> hoặc <b>“bỏ qua”</b>, Sóng chọn tạm và bạn sửa lại sau trong <b>Sửa thông tin</b>.</span>";
  } else { retryStep = null; retryCount = 0; }
  const p = surveyUser().profile;
  const q = (html, chips) => bot(retry || (intro ? `${intro}<br>${html}` : html), chips);
  const number = html => q(html, [{label:"Bỏ qua",value:"__skip_number"}]);
  if (HotelChat.steps.includes(step)) return HotelChat.ask(step,q);
  switch (step) {
    case "name":
      return q("Mình gọi bạn là gì cho thân nhỉ?");
    case "age":
      return number("Bạn bao nhiêu tuổi rồi?");
    case "occupation":
      return q("Bạn còn đi học hay đang đi làm?", [
        { label: OCCUPATION.student.label, value: "__student" },
        { label: OCCUPATION.worker.label, value: "__worker" },
      ]);
    case "vnfrom": case "vntravel":
      return SongTrip.ask(step, p, q);
    case "sources":
      if (!retry) pick = [];
      return q(
        "Tiền tiêu mỗi tháng của bạn thường đến từ đâu?" +
          `<div class="pick">${Object.entries(STUDENT_SOURCES).map(([k, v]) => `<button class="toggle" data-id="${k}">${v}</button>`).join("")}</div>`,
        [{ label: "Xong ✅", value: "__done" }]
      );
    case "income":
      return number(p.occupation === "student"
        ? "Mỗi tháng bạn thường có bao nhiêu tiền để chi tiêu?"
        : "Bạn kiếm được khoảng bao nhiêu một tháng?");
    case "freq": {
      const rec = p.occupation === "student" ? "week" : "month";
      return q(
        "Bạn muốn góp mỗi ngày, mỗi tuần hay mỗi tháng?",
        Object.entries(FREQ_OPTIONS).map(([k, v]) => ({ label: v.label + (k === rec ? " · gợi ý" : ""), value: "__" + k }))
      );
    }
    case "payday":
      return number(p.occupation === "worker" ? "Bạn thường nhận lương khi nào trong tháng?" : "Bạn thường nhận tiền khi nào trong tháng?");
    case "gender":
      return q("Bạn muốn chia sẻ giới tính để mình xưng hô cho hợp không?", [
        { label: "🙋‍♂️ Nam", value: "__male" },
        { label: "🙋‍♀️ Nữ", value: "__female" },
        { label: "🌈 Không muốn nói", value: "__other" },
      ]);
    case "styles":
      if (!retry) pick = [];
      return q(
        "Đến Đà Nẵng bạn thích làm gì nhất?" +
          `<div class="pick">${Object.entries(STYLE_OPTIONS).map(([k, v]) => `<button class="toggle" data-id="${k}">${v}</button>`).join("")}</div>`,
        [{ label: "Xong ✅", value: "__done" }]
      );
    case "budget": {
      const rec = p.occupation === "student" ? "save" : p.income >= 15000000 ? "comfy" : "normal";
      return q("Bạn muốn ở chỗ đơn giản cho tiết kiệm, vừa phải hay thoải mái một chút?",
        Object.entries(BUDGET_OPTIONS).map(([k, v]) => ({ label: v.label + (k === rec ? " · gợi ý" : ""), value: "__" + k })));
    }
    case "travel": {
      const rec = p.occupation === "student" || p.budget === "save" ? "bus" : "plane";
      const m = tripMonth();
      return q("Từ Hà Nội vào Đà Nẵng, bạn muốn đi bằng gì?",
        Object.entries(TRAVEL_OPTIONS).map(([k, v]) => ({ label: v.label.replace(" (khứ hồi)", "") + " ~" + short(k === "plane" ? planeFare(null, m) : v.amount) + (k === rec ? " · gợi ý" : ""), value: "__" + k })));
    }
    case "months": {
      const target = fmt(fundPreview(surveyUser()));
      return number(`Quỹ dự kiến là ${target}. Bạn muốn góp đủ trong bao lâu?`);
    }
    case "carrier": {
      const m = tripMonth();
      return q("Bạn đã nhắm hãng bay nào chưa?",
        [...CARRIERS.plane.map((c) => ({ label: `${c.name} ~${short(planeFare(c.id, m))}`, value: "__" + c.id })), { label: "🤷 Chưa biết", value: "__any" }]);
    }
    case "room":
      return number("Bạn tính ở mấy người một phòng, kể cả bạn?");
    case "transport":
      return q("Ở Đà Nẵng, bạn muốn thuê xe máy riêng hay đi chung xe?", opts(TRANSPORT_OPTIONS));
    case "bana":
      return q("Bạn có muốn dành một ngày đi Bà Nà Hills không?",
        [{ label: "🚠 Có, muốn đi", value: "__yes" }, { label: "🙅 Không, để tiết kiệm", value: "__no" }]);
    case "gear":
      return number("Bạn định dành bao nhiêu cho đồ đi biển?");
    case "shopping":
      return number("Bạn tính dành bao nhiêu tiền mua quà mang về?");
    default:
      return finishSurvey();
  }
}

// Hiểu câu trả lời gõ tay cho các câu hỏi có lựa chọn
const CHOICE_WORDS = {
  occupation: [["student", /sinh vien|\bsv\b|hoc sinh|dang hoc|di hoc|con (?:di )?hoc|chua di lam|student/], ["worker", /di lam|lam viec|lam (?:full.?time|hanh chinh)|nhan vien|cong ty|ky su|worker/]],
  freq: [["month", /(?:moi|hang|theo|cuoi|dau) thang|^thang\b/], ["week", /(?:moi|hang|theo|cuoi|dau) tuan|^tuan\b/], ["day", /(?:moi|hang|theo) ngay|^ngay\b/]],
  gender: [["other", /^khong[.!?]*$|khong muon|khong tien|bi mat|khac|other|bo qua/], ["female", /\bnu\b|con gai|female/], ["male", /\bnam\b|con trai|male/]],
  budget: [["save", /tiet kiem|\bre\b|it tien|save/], ["comfy", /thoai mai|sang|xin|comfy/], ["normal", /vua|binh thuong|trung binh|normal/]],
  travel: [["limo", /limo|cabin/], ["plane", /may bay|\bbay\b|plane/], ["train_berth", /tau.*(giuong|nam|khoang)|giuong mem|khoang 4/], ["train_seat", /tau|ghe mem/], ["bus", /xe khach|giuong nam|\bxe\b|bus/]],
  carrier: [["vna", /vietnam airlines|\bvna\b|quoc gia/], ["vj", /vietjet|\bvj\b/], ["vu", /vietravel|\bvu\b/], ["qh", /bamboo|\bqh\b/], ["any", /chua (?:biet|chon|chot)|khong biet|sao cung duoc|any|hang nao cung duoc/]],
  transport: [["solo", /rieng|mot minh|1 minh|solo/], ["share", /chung|cho nhau|share|2 nguoi/]],
  gear: [["lots", /nhieu|lots/], ["some", /\bit\b|mot chut|vai mon|some/], ["none", /du|co roi|khong can|none/]],
  yesno: [["no", /^(__no|khong|ko|k|thoi|no|bo qua)\b|khong (di|can|mua)/], ["yes", /^(__yes|co|yes|ok|di|muon|dong y|phai)\b/]],
};
const MULTI_WORDS = {
  sources: { parttime: /lam them|part ?time/, parents: /bo me|gia dinh|tro cap|phu huynh/, scholarship: /hoc bong/, other: /khac/ },
  styles: { chill: /chill|nghi|thu gian/, explore: /kham pha|di nhieu/, photo: /chup|song ao|anh/, food: /\ban\b|am thuc|an uong/, party: /quay|dem|bar|party/ },
};
function chooseWord(kind, text) {
  const t = normalized(text);
  if (t.startsWith("__") && kind !== "yesno") return t.slice(2);
  for (const [key, re] of CHOICE_WORDS[kind]) if (re.test(t)) return key;
  return null;
}
const RETRY = {
  name: "Mình chưa thấy tên của bạn.",
  pick: "Bạn chạm vào các lựa chọn ở trên rồi bấm Xong nha.",
  choice: "Mình chưa rõ ý bạn. Bạn nói thêm một chút nha.",
};

// Đang làm quen mà Sóng không hiểu câu trả lời: nhờ AI gỡ thắc mắc của người dùng trước,
// rồi hỏi họ sẵn sàng làm tiếp chưa (không bắt khảo sát xong mới được hỏi)
function aiDetour(step, text, retry) {
  if (editing || String(text).startsWith("__") || text.trim().split(/\s+/).length < 3) return false;
  if (typeof SongAI === "undefined" || !SongAI.enabled()) return false;
  return SongAI.answer(text, () => ask(step, retry), () =>
    bot("Mình làm tiếp phần làm quen nha 🌊 Bạn sẵn sàng trả lời tiếp chưa?",
      [{ label: "✅ Sẵn sàng, hỏi tiếp", value: "__resume" }, { label: "💬 Mình hỏi thêm chút", value: "__askmore" }]));
}
function answer(step, text, t) {
  if (text === "__resume") return ask(step);
  if (text === "__askmore") return bot("Bạn cứ hỏi nha, Sóng trả lời xong mình quay lại phần làm quen 💙");
  if (editing && /^(__cancel_edit|thôi|thoi|hủy|huỷ|huy|giữ như cũ|không sửa nữa)$/i.test(t.trim())) return cancelEdit();
  // Đang làm quen mà người dùng hỏi chuyện khác (vd. "giải phương trình bậc 2…"): Sóng trả lời trước rồi hỏi lại đúng câu đang dở,
  // để con số trong câu hỏi không bị hiểu nhầm thành tuổi hay thu nhập
  if (!editing && typeof SongAI !== "undefined" && SongAI.enabled() && SongAI.isSideQuestion(text)
    && SongAI.answer(text, () => ask(step, null, "Sóng chưa trả lời được câu đó lúc này, mình làm tiếp phần làm quen nha 👇"), () => ask(step, null, "Quay lại câu lúc nãy nha 👇"))) return;
  const u = surveyUser(), p = u.profile;
  let retry = null, intro = "";
  const multi = (kind) => {
    const nt = normalized(text);
    const typed = Object.entries(MULTI_WORDS[kind]).filter(([, re]) => re.test(nt)).map(([k]) => k);
    if (t !== "__done" && !/^(xong|ok|roi|xong roi)$/.test(nt) && !typed.length) return null;
    msgs.querySelectorAll(".pick").forEach((x) => x.classList.add("done"));
    return [...new Set([...pick, ...typed])];
  };
  if (HotelChat.steps.includes(step)) {
    const result = HotelChat.answer(step,text,p);
    if (result.browse) return HotelCatalog.open(p.lodging);
    if (result.error) return editing && !String(text).startsWith("__") && text.trim().split(/\s+/).length >= 3 ? leaveEdit(text) : aiDetour(step, text, result.error) || ask(step,result.error);
    intro = result.intro || "";
  } else if (NUMBER_FIELDS[step]) {
    if (step === "income" && !keepsNumberPrivate(normalized(text)) && /\b(?:de lam gi|sao (?:lai )?hoi|co can (?:noi|khai))\b/.test(normalized(text))) {
      return ask(step, "Mình dùng thu nhập để xem mức góp có vừa sức bạn không. Nếu muốn giữ riêng, mình chuyển sang phần chọn lịch góp nhé.");
    }
    const result = surveyNumber(step, text, u);
    if (result.error) return aiDetour(step, text, result.error) || ask(step, result.error);
    applySurveyNumber(p, result);
    intro = numericDecisionText(step, result, u);
  } else switch (step) {
    case "name": {
      // Chào hỏi chứ chưa nói tên: chào lại rồi hỏi tên
      const bare = text.replace(/[!.,?~]+/g, " ").trim();
      if (greetRe.test(bare.toLowerCase()) && /^(hi|hello|chào|chao|xin chào|alo|hế lô|hey|yo)(\s+(sóng|song|bạn|ban|bot|em|anh|chị|cậu|cau|mọi người|nha|nhé|ạ|a))*$/i.test(bare)) {
        retry = "Chào mừng bạn đến với app Việt Nam 👋 Mình là Sóng. Bạn tên gì để mình gọi cho thân?";
        break;
      }
      const m = /(?:tên (?:mình|tôi|tớ|em|anh|chị|của mình|của tôi|của em) là|(?:mình|tôi|tớ|em|anh|chị|tao)\s*(?:tên là|tên|là)|gọi (?:mình|tôi|tớ|em|anh|chị) là|cứ gọi là|tên là|tên)\s+(.+)/i.exec(bare);
      const raw = (m ? m[1] : bare).replace(/\s+(nha|nhé|nhe|ạ|á|đó|nè|thôi)$/i, "").trim();
      const name = cap(raw.split(/\s*(?:,|và|còn|nhưng)\s+/)[0].slice(0, 30));
      if (!name || /\d{3,}/.test(name) || /\?\s*$/.test(text) || name.split(/\s+/).length > 5) retry = RETRY.name; else p.name = name;
      break;
    }
    case "occupation": {
      const v = chooseWord("occupation", text);
      if (!OCCUPATION[v]) retry = RETRY.choice;
      else {
        p.occupation = v;
        const income = /\b(?:thu nhap|luong)\b.*$/.exec(normalized(text));
        if (v === "worker" && income && incomeReply(income[0], v)) {
          const result = surveyNumber("income", income[0], u);
          if (!result.error) {
            applySurveyNumber(p, result);
            intro = numericDecisionText("income", result, u);
          }
        }
      }
      break;
    }
    case "sources": {
      const list = multi("sources");
      if (!list) retry = RETRY.pick; else p.sources = list.length ? list : ["other"];
      break;
    }
    case "vnfrom": case "vntravel":
      retry = SongTrip.answer(step, text, p) || null;
      break;
    case "freq": {
      const v = chooseWord("freq", text);
      if (!FREQ_OPTIONS[v]) retry = RETRY.choice; else p.freq = v;
      break;
    }
    case "gender": {
      const v = chooseWord("gender", text);
      if (!["male", "female", "other"].includes(v)) retry = RETRY.choice; else p.gender = v;
      break;
    }
    case "styles": {
      const list = multi("styles");
      if (!list) retry = RETRY.pick; else p.styles = list.length ? list : ["chill"];
      break;
    }
    case "budget": {
      const v = chooseWord("budget", text);
      if (!BUDGET_OPTIONS[v]) retry = RETRY.choice; else { p.budget = v; p.stay = BUDGET_OPTIONS[v].stay; }
      break;
    }
    case "travel": {
      let v = chooseWord("travel", text);
      // Vừa nói "đổi sang tàu": "giường nằm" là tàu giường, "ghế" là tàu ghế mềm
      if (trainHint && !/xe|bus|limo|cabin|bay/.test(normalized(text))) {
        if (/giuong|nam|khoang/.test(normalized(text))) v = "train_berth";
        else if (/ghe|ngoi/.test(normalized(text))) v = "train_seat";
      }
      trainHint = false;
      if (!TRAVEL_OPTIONS[v]) retry = RETRY.choice;
      else if (p.returnDate && !tripWindow(budgetData, {...p, travel:v}).confirmed) {
        return ask(step, "Ngày và giờ đã chọn chưa đủ cho cả hai chặng bằng phương tiện này. Bạn có thể đổi ngày hoặc giờ ở Tổng quan, rồi quay lại đây chọn phương tiện.");
      }
      else {
        p.travel = v;
        delete p.carrier;
        if (v !== "plane") intro = "Mình tính khoảng " + fmt(TRAVEL_OPTIONS[v].amount) + " tiền vé khứ hồi nhé.";
      }
      break;
    }
    case "carrier": {
      const v = chooseWord("carrier", text);
      if (!["vna", "vj", "vu", "qh", "any"].includes(v)) retry = RETRY.choice;
      else {
        p.carrier = v === "any" ? null : v;
        const c = CARRIERS.plane.find((x) => x.id === p.carrier), m = tripMonth();
        intro = c ? `Mình dự trù vé khứ hồi ${c.name} khoảng <b>${fmt(planeFare(c.id, m))}</b>.`
          : `Chưa chọn hãng cũng được. Mình tạm dự trù <b>${fmt(planeFare(null, m))}</b> cho vé khứ hồi.`;
      }
      break;
    }
    case "transport": {
      const v = chooseWord("transport", text);
      if (!TRANSPORT_OPTIONS[v]) retry = RETRY.choice; else p.transport = v;
      break;
    }
    case "bana": {
      const v = chooseWord("yesno", text);
      if (!v) retry = RETRY.choice; else p.bana = v === "yes";
      break;
    }

  }
  if (retry && editing && !String(text).startsWith("__") && text.trim().split(/\s+/).length >= 3) return leaveEdit(text);
  if (retry) return aiDetour(step, text, retry) || ask(step, retry);
  const nxt = nextStep();
  if (nxt) {
    if (!editing) { saveDb(); refreshHeader(); }
    return ask(nxt, "", intro);
  }
  if (editing) return finishEdit(intro);
  finishSurvey(intro);
}

msgs.addEventListener("click", (e) => {
  const btn = e.target.closest(".toggle");
  if (!btn || btn.closest(".pick.done")) return;
  if (btn.closest(".hotel-chat-services")) {
    if (flow === "hotelServices") btn.setAttribute("aria-pressed",String(btn.classList.toggle("on")));
    return;
  }
  if (!["styles", "sources"].includes(flow)) return;
  btn.classList.toggle("on");
  const id = btn.dataset.id;
  pick = btn.classList.contains("on") ? [...pick, id] : pick.filter((x) => x !== id);
});

function chooseLodging(hotel,selection,limit) {
  const u = U();
  if (!u) return;
  switchTab("chat");
  const chosen = {stars:hotel.stars || 0, area:hotel.area, services:[], selection, ...(limit ? {limit} : {})};
  if (u.profile.onboarded && editing?.key !== "lodging") {
    // Giữ các câu trả lời về đoàn đã có (nam nữ, số người), chỉ đổi khách sạn
    const had = u.profile.lodging || {};
    return startEdit("lodging",{...had, ...chosen, services: had.services || []});
  }
  const p = surveyUser().profile;
  p.lodging = {...(p.lodging || chosen), stars:chosen.stars, area:hotel.area, selection, ...(limit ? {limit} : {})};
  p.budget ||= hotel.stars >= 4 ? "comfy" : hotel.stars === 3 ? "normal" : "save";
  const next = nextStep();
  const intro = `Mình lấy phòng ở <b>${esc(hotel.name)}</b> để tính dự toán nha.`;
  if (next) {
    if (!editing) saveDb();
    return ask(next,"",intro);
  }
  if (editing) return finishEdit(intro);
  finishSurvey(intro);
}

function finishSurvey(intro = "") {
  const u = U();
  if (u.profile.lodging) u.profile.room = lodgingEstimate(u.profile, STAY_TIERS, HOTEL_DATA).capacity;
  flow = null;
  u.plan = autoPlan(u.profile);
  if (u.profile.noSeafood) avoidSeafood(u.plan);
  delete u.shifts;
  u.profile.onboarded = true;
  saveDb();
  refreshAll();
  const u2 = U();
  const f = FREQ_OPTIONS[freqOf(u2)];
  const rows = schedule(u2);
  bot(`${intro ? intro + "<br>" : ""}Mình lên dự toán cho chuyến đi rồi, ${esc(P().name)}! 🌊`);
  bot(planSummaryHtml(u2));
  bot((rows.length ? `Mỗi ${f.unit} bạn để dành khoảng <b>${fmt(rows[0].amount)}</b>. Kỳ cuối vào <b>${rows.at(-1).date.toLocaleDateString("vi-VN")}</b>.${affordText(u2)}` : NO_DATES) +
    `<br>Muốn xem mình đi đâu từng ngày thì mở <b>Kế hoạch</b> nhé.`, menuChips());
  setTimeout(calendarCheck, 1800);
}

function redoSurvey() {
  editing = null;
  const p = P();
  for (const {field} of Object.values(NUMBER_FIELDS)) delete p[field + "Answer"];
  delete p.lodging;
  Object.assign(p, { occupation: null, sources: null, income: null, freq: null, payday: null, travel: null, carrier: undefined, months: undefined, gearAmt: undefined, shopAmt: undefined, styles: null, budget: null, room: null, transport: null, bana: undefined, gear: null, shopping: undefined, onboarded: false });
  saveDb();
  bot("Okie, mình hỏi lại từ đầu nha 📝 Tiền đã góp vẫn giữ nguyên.");
  ask(nextStep());
}

