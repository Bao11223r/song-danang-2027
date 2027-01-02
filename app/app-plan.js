/* Sóng – Dự toán, lịch góp, tiến độ, nhắc nhở.
   Một phần của app.js đã tách theo thứ tự cũ: app-core → app-media → app-chat → app-survey → app-plan → app-tabs → app.js.
   Các file dùng chung biến toàn cục, nên giữ đúng thứ tự <script> trong index.html. Xem ARCHITECTURE.md. */
/* ---------------- Kế hoạch, lịch, tiến độ ---------------- */
function planHtml(u) {
  const pl = computePlan(u);
  const groups = {};
  pl.lines.forEach((l) => (groups[l.group] = groups[l.group] || []).push(l));
  const row = (label, amount, note) => `<div class="fb-row"><span class="fb-name">${esc(label)}${note ? `<small>${esc(note)}</small>` : ""}</span><b>${fmt(amount)}</b></div>`;
  // Mỗi nhóm gập lại chỉ còn tổng tiền; bấm để xem chi tiết. Các mục miễn phí gom thành một dòng.
  const grp = (title, paid, free, total) => `<details class="fb-grp"><summary><span>${title}</span><b>${fmt(total)}</b></summary>
      ${paid.join("")}${free.length ? `<div class="fb-free"><span>Miễn phí</span>${free.map((x) => `<i>${esc(x)}</i>`).join("")}</div>` : ""}</details>`;
  const body = Object.entries(groups).map(([g, ls]) => grp(g,
    ls.filter((l) => l.amount).map((l) => row(l.label, l.amount, l.note)),
    ls.filter((l) => !l.amount).map((l) => l.label),
    ls.reduce((a, l) => a + l.amount, 0))).join("");
  const personal = pl.personal.length ? grp("🎒 Tự chi (không góp quỹ)", pl.personal.map((x) => row(x.label, x.amount)), [], pl.personalTotal) : "";
  return `<div class="card fund-break">
    <div class="card-title">💰 Tiền đóng vào quỹ <small>Bấm từng mục để xem chi tiết</small></div>
    ${body}
    <div class="fb-row fb-plain"><span class="fb-name">🛟 Dự phòng phát sinh (${Math.round(CONTINGENCY_RATE * 100)}%)</span><b>${fmt(pl.contingency)}</b></div>
    ${personal}
    ${pl.personalTotal && hasDates(u) ? `<p class="hint">Muốn để dành dần khoản tự chi thì mỗi ${FREQ_OPTIONS[freqOf(u)].unit} cất thêm khoảng ${fmt(Math.ceil(pl.personalTotal / Math.max(1, schedule(u).length) / 1000) * 1000)}. Đổi số tiền: gõ “mua quà 500k” hoặc sửa ở tab Kế hoạch.</p>` : ""}
    ${budgetTotalsHtml(pl)}
  </div>`;
}

// Câu dùng chung ở mọi chỗ cần lịch góp mà chuyến chưa có ngày đi
const NO_DATES = "Chọn ngày đi ở Tổng quan để chia lịch góp.";
function planSummaryHtml(u, pl = computePlan(u)) {
  const groups = {};
  pl.lines.forEach((l) => (groups[l.group] = (groups[l.group] || 0) + l.amount));
  const dates = pl.trip.confirmed
    ? `${pl.days.length} ngày, ${pl.trip.nights} đêm ở Đà Nẵng · ${dateLabel(tripDay(pl.trip.firstDay))}–${dateLabel(tripDay(pl.trip.lastDay))}`
    : "Dự toán tạm. Chọn ngày trong Tổng quan để tính lại.";
  return `<div class="card"><p class="hint">${dates}</p><table>${Object.entries(groups).map(([g, a]) => `<tr><td>${g}</td><td>${fmt(a)}</td></tr>`).join("")}
    <tr><td>🛟 Dự phòng</td><td>${fmt(pl.contingency)}</td></tr>
    </table>${budgetTotalsHtml(pl)}</div>`;
}
function showPlan() {
  const u = U();
  const pl = computePlan(u);
  bot(planSummaryHtml(u, pl), flow ? undefined : menuChips());
}

// Một nguồn duy nhất cho trạng thái từng kỳ: suy ra từ tổng đã góp thật (paid), nên Tổng quan, Hồ sơ, chat luôn khớp nhau
function scheduleState(u, rows = schedule(u)) {
  const pd = paid(u);
  const firstOpen = rows.findIndex((r) => !r.done);
  return rows.map((r, i) => {
    const covered = Math.max(0, Math.min(r.amount, pd - (r.cum - r.amount)));
    const left = r.amount - covered;
    const state = left <= 0 ? "done" : covered > 0 ? "part" : r.past ? "late" : r.current || i === firstOpen && r.date <= new Date() ? "due" : "soon";
    return { r, i, covered, left, state, open: i === firstOpen };
  });
}
const STATE_TAG = { done: ["ok", "✅ Đã góp đủ"], part: ["part", "Đã góp một phần"], late: ["warn", "⚠️ Trễ hạn"], due: ["due", "⏳ Đến hạn"], soon: ["", "Sắp tới"] };
function scheduleRowsHtml(u, compact) {
  let list = scheduleState(u);
  if (compact) {
    const from = Math.max(0, list.findIndex((x) => x.state !== "done"));
    list = list.slice(from < 0 ? Math.max(0, list.length - 3) : from, (from < 0 ? list.length : from) + 4);
  }
  return `<ul class="sched">${list.map(({ r, i, covered, left, state, open }) => {
    const [cls, label] = STATE_TAG[state];
    return `<li class="sched-row ${state}${r.current ? " now" : ""}">
      <div class="sched-main"><b>${rowLabel(u, r)}</b>${r.current ? ` <span class="now-tag">${periodWord(u)}</span>` : ""}
        <small>${state === "part" ? `Đã góp ${fmt(covered)}, còn ${fmt(left)}` : `Luỹ kế ${fmt(r.cum)}`}</small></div>
      <div class="sched-side"><b>${fmt(r.amount)}</b><span class="tag ${cls}">${label}</span>
        ${open && state !== "done" ? `<button class="mark" data-mark="${i}">＋ Góp ${fmt(left)}</button>` : ""}</div></li>`;
  }).join("")}</ul>`;
}
function historyHtml(u) {
  const list = (u.contributions || []).slice().sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  if (!list.length) return `<p class="hint">Chưa có khoản góp nào. Bấm “＋ Góp tiền” hoặc nhắn Sóng “góp 200k”.</p>`;
  const when = (d) => { const x = new Date(d); return x.toLocaleDateString("vi-VN") + " · " + x.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }); };
  return `<ul class="hist">${list.map((c) => `<li class="${c.amount < 0 ? "neg" : ""}"><span><b>${when(c.date)}</b>${c.note ? `<small>${esc(c.note)}</small>` : c.via === "qr" ? "<small>Chuyển khoản QR</small>" : ""}</span><b>${c.amount > 0 ? "+" : ""}${fmt(c.amount)}</b></li>`).join("")}</ul>
    <div class="hist-total"><span>Tổng đã góp</span><b>${fmt(paid(u))}</b></div>`;
}
// Mục mở rộng trong thẻ Quỹ ở Tổng quan: lịch góp từng kỳ + lịch sử góp (ngày, giờ)
function ledgerHtml(u) {
  const rows = schedule(u), f = FREQ_OPTIONS[freqOf(u)], n = (u.contributions || []).length;
  if (!rows.length) return { summary: `📅 Chưa có lịch góp · ${n} khoản đã ghi`, body: `<p class="hint">${NO_DATES}</p><h4>Lịch sử góp</h4>${historyHtml(u)}` };
  return { summary: `📅 Lịch góp ${rows.length} kỳ · ${n} khoản đã ghi`,
    body: `<h4>Lịch góp · ~${fmt(rows[0]?.amount || 0)}/${f.unit}</h4>${scheduleRowsHtml(u)}
      <h4>Lịch sử góp</h4>${historyHtml(u)}
      <div class="actions"><button data-dl="csv">⬇️ Tải lịch Excel</button><button data-dl="ics">${calendarLabel()}</button></div>` };
}
function scheduleHtml(u, compact) {
  const rows = schedule(u), f = FREQ_OPTIONS[freqOf(u)];
  if (!rows.length) return `<div class="card"><div class="card-title">📅 Chưa có lịch góp</div><p class="hint">${NO_DATES}</p></div>`;
  return `<div class="card"><div class="card-title">📅 Lịch góp quỹ · ${rows.length} kỳ · ~${fmt(rows[0].amount)}/${f.unit}</div>
    ${scheduleRowsHtml(u, compact)}
    ${compact ? `<small class="hint">Xem đủ lịch và lịch sử góp ở thẻ Quỹ trong Tổng quan.</small>` : ""}
    <div class="actions"><button data-dl="csv">⬇️ Tải lịch Excel</button><button data-dl="ics">${calendarLabel()}</button></div></div>`;
}
function affordText(u) {
  if (!hasDates(u)) return ""; // chưa có ngày đi thì chưa biết mỗi tháng góp bao nhiêu
  const p = u.profile;
  if (!p.income) {
    const ceiling = p.incomeAnswer?.kind === "max" ? p.incomeAnswer.high : 0;
    return ceiling && affordability(u).perMonth > ceiling ? "<br>Khoản góp mỗi tháng cao hơn mức tối đa bạn nêu. Có thể giảm chi phí hoặc chọn thời gian góp dài hơn." : "";
  }
  const a = affordability(u);
  const pct = Math.round(a.share * 100);
  const who = p.incomeAnswer?.kind === "range" || p.incomeAnswer?.kind === "min" ? "mức thu nhập thấp nhất bạn nêu"
    : p.incomeAnswer?.kind === "approx" ? "thu nhập ước tính"
    : p.occupation === "student" ? "số tiền bạn có mỗi tháng" : "lương của bạn";
  return a.over
    ? `<br>⚠️ Mức góp này bằng khoảng <b>${pct}%</b> ${who}, hơi nặng. ${VNPlan.of(p) ? "Có thể chọn mức chi tiết kiệm hơn, đi ít ngày hơn hoặc góp lâu hơn" : "Có thể ở phòng 4 người, đi xe khách hoặc bỏ bớt Bà Nà"} để nhẹ hơn.`
    : `<br>👍 Mức góp này bằng khoảng <b>${pct}%</b> ${who}, vừa sức.`;
}
function showSchedule(first) {
  const u = U();
  if (!first && remaining(u) === 0) return contributionHistory();
  if (!hasDates(u)) return bot(scheduleHtml(u, true), menuChips());
  bot(scheduleHtml(u, true));
  const f = FREQ_OPTIONS[freqOf(u)];
  bot(
    (first
      ? `Mỗi ${f.unit} góp <b>${fmt(schedule(u)[0].amount)}</b> là đủ 💪`
      : dueNow(u) > 0 ? `${up1(periodWord(u))} bạn cần góp thêm <b>${fmt(dueNow(u))}</b> để đúng lịch.`
      : `Bạn đang đúng lịch, ${periodWord(u)} không cần góp thêm ✅`) + affordText(u),
    menuChips()
  );
}

function greet() {
  const u = U();
  const p = P();
  wave();
  if (!p.onboarded) return ask(nextStep());
  const hello = `${{0:"Khuya rồi,",1:"Chào buổi sáng",2:"Chào buổi trưa",3:"Chào buổi chiều",4:"Chào buổi tối"}[((h) => h < 5 ? 0 : h < 11 ? 1 : h < 14 ? 2 : h < 18 ? 3 : 4)(new Date().getHours())]} ${honor() === "Bạn" ? "" : honor().toLowerCase() + " "}<b>${esc(p.name)}</b>! 👋`;
  if (typeof Talk !== "undefined") {
    const {text, chips} = Talk.welcome(u);
    bot(`${hello} ${text}`, chips);
  } else bot(hello, menuChips());
  setTimeout(calendarCheck, 1800);
}

function progress() {
  const u = U();
  const plan = computePlan(u), fund = plan.fund, pd = paid(u), r = remaining(u, plan);
  if (r === 0) return contributionHistory();
  const due = dueNow(u);
  const pct = fundPercent(pd, fund);
  const encouragement = typeof Talk === "undefined" ? "" : Talk.progressNote(fundStage(pd, fund));
  bot(
    `📊 Bạn đã góp <b>${fmt(pd)}</b> / ${fmt(fund)} (${pct}%).<br>` +
      `Còn thiếu <b>${fmt(r)}</b>. ` + (!hasDates(u) ? NO_DATES : due > 0 ? `${up1(periodWord(u))} cần góp thêm <b>${fmt(due)}</b> để đúng lịch.` : `Bạn đang đúng lịch, ${periodWord(u)} chưa đến hạn góp thêm.`) +
      (encouragement ? `<br>${encouragement}` : ""),
    menuChips()
  );
}

function contributionQuestion(text) {
  if (text === "__contribution_history") return "history";
  const question = " " + normalized(text).replace(/[^a-z0-9]+/g, " ").trim() + " ";
  const fundWords = / (gop|dong|nop|quy) /.test(question);
  if (/ (nhom|doi|ca team|sua|xoa|cap nhat|hoan tac|gop nham|ghi nham|gian|bu|huy|du bao|nhac|thong bao) /.test(question)) return null;
  if ((fundWords && / (lich su|cac lan|nhung lan|lan (gop|dong|nop) (cuoi|gan nhat)) /.test(question))
    || /^( lich su | sao ke )$/.test(question)) return "history";
  if (/ (lich (dong|gop)|han (dong|gop)|ky (toi|sau)) /.test(question)) return "schedule";
  if (/ (chi phi|tieu|gia|ve xe|mua|kip|hai san) /.test(question) || /\d/.test(question)) return null;
  if (/ (con thieu (bao nhieu|may tien)|tien do quy|quy (den dau|du chua|xong chua)|da du quy) /.test(question)) return "progress";
  if (fundWords && / (bao nhieu|nhieu tien|may tien|may dong|bao dong|phai (gop|dong)|gop them|du (chua|khong)|het chua|them khong|the nao roi|tinh hinh|tong (tien )?(da )?(gop|dong)) /.test(question)) return "progress";
  return null;
}

function isMonthlyContributionQuestion(text) {
  const question = " " + normalized(text).replace(/[^a-z0-9]+/g, " ").trim() + " ";
  return / thang (nay|hien tai) /.test(question)
    && / (gop|dong|nop|chuyen) /.test(question)
    && / (bao nhieu|may (dong|tien)|tong|chua) /.test(question)
    && !/ (can|phai|nen|con thieu|con lai|it nhat|toi thieu|du kien|chi co the|nhom|ca team) /.test(question)
    && !/tối\s+đa/i.test(text);
}

function showMonthlyContributions(u, today = new Date()) {
  const start = new Date(today.getFullYear(), today.getMonth(), 1);
  const end = new Date(today.getFullYear(), today.getMonth() + 1, 1);
  const entries = u.contributions.filter(entry => {
    const date = new Date(entry.date);
    return date >= start && date < end;
  });
  const total = fmt(sum(entries));
  const detail = entries.length ? ` qua <b>${entries.length} lần góp</b>` : ". Sóng chưa thấy khoản góp nào được ghi trong tháng này";
  const message = `📅 ${monthLabel(today)}, bạn đã góp <b>${total}</b>${detail}.`;
  if (remaining(u) === 0) return contributionHistory(message);
  bot(message, menuChips());
}

function confirmPay(a) {
  if (!Number.isSafeInteger(a) || a<=0 || a>1e9) return bot("Số tiền này có vẻ chưa đúng, bạn gõ lại giúp mình nha (ví dụ 500k).",menuChips());
  if (a < 1000) return bot("Số tiền nhỏ quá, bạn gõ kèm đơn vị giúp mình nha, ví dụ <b>500k</b>.",menuChips());
  flow = "confirmPay";
  pendingAmount = a;
  const over = remaining(U()) > 0 && a > remaining(U());
  bot(`Mình ghi là bạn vừa góp <b>${fmt(a)}</b> vào quỹ nhé?` +
    (over ? `<br><span class="hint">Số này nhiều hơn phần còn thiếu (${fmt(remaining(U()))}).</span>` : "") +
    `<br><span class="hint">Sóng chỉ ghi sổ giúp bạn, không chuyển tiền thật.</span>` +
    (pendingTail ? `<br><span class="hint">Câu “${esc(pendingTail.slice(0, 60))}” Sóng trả lời ngay sau khi bạn chọn nha.</span>` : ""), [
    { label: "✅ Đúng, ghi lại", value: "__yes" },
    { label: "✖️ Không", value: "__no" },
  ]);
}
function doPay() {
  const u = U();
  const fund = computePlan(u).fund, previous = paid(u);
  u.contributions.push({ amount: pendingAmount, date: new Date().toISOString() });
  jump();
  const current = paid(u), stage = fundStage(current, fund);
  let message = `✅ Sóng đã ghi <b>${fmt(pendingAmount)}</b>. Tổng bạn đã góp <b>${fmt(current)}</b> / ${fmt(fund)}.`;
  if (stage === "complete") message += previous < fund
    ? "<br>🏆 Đủ quỹ rồi! Bạn đã hoàn thành chỉ tiêu. Giờ mình chọn chuyện đầu tiên sẽ làm ở Đà Nẵng nhé?"
    : "<br>Quỹ của bạn đã hoàn thành chỉ tiêu. Bạn có thể mở lịch sử góp để xem lại khoản vừa ghi.";
  else {
    message += ` Còn thiếu <b>${fmt(fund - current)}</b>.`;
    if (stage === "near" && fundStage(previous, fund) !== "near") message += "<br>🌊 Qua 2/3 rồi đó! Sóng đang tưởng tượng cả nhóm hẹn nhau ở biển ngay ngày đầu nè.";
    else if (previous === 0) message += "<br>💙 Đây là khoản góp đầu tiên của bạn. Một bước nhỏ có thật rồi! Hôm nay mình ăn mừng bằng một câu chuyện ở Mỹ Khê nha?";
  }
  commitAction(message);
  calendarCheck.shown = false; setTimeout(calendarCheck, 1500);
}
function undoLast() {
  const u=U(), last=u.contributions.at(-1);
  if (!last) return bot("Bạn chưa ghi khoản góp nào nên không có gì để hoàn tác.",menuChips());
  propose("Xóa khoản góp gần nhất <b>"+fmt(last.amount)+"</b> (ngày "+new Date(last.date).toLocaleDateString("vi-VN")+")?",()=>{
    u.contributions.pop();
    commitAction("Đã hoàn tác. Tổng đã góp "+fmt(paid(u))+".");
  });
}
function contributionHistory(detail = "") {
  const u = U();
  if (!u.contributions.length) return bot((u.fundArchive ? "Quỹ đang ở 0đ (bạn đã đặt lại, nhắn “khôi phục quỹ” nếu cần lấy lại). " : "") + "Bạn chưa ghi khoản góp nào. Góp xong thì nhắn “góp 200k” để mình ghi lại nha.", menuChips());
  const done = remaining(u) === 0 ? "🏆 <b>Bạn đã hoàn thành chỉ tiêu góp quỹ rồi!</b><br>" : "";
  bot(`${done}${detail ? detail + "<br>" : ""}📜 <b>Lịch sử góp quỹ</b>${historyHtml(u)}`, menuChips());
}

/* ---------------- Nhắc nhở ---------------- */
function reminderInfo() {
  const u = U();
  bot(
    `⏰ Mỗi lần bạn mở app, Sóng sẽ nhắc nếu ${periodWord(u)} chưa đóng đủ. Muốn chắc ăn hơn thì:<br>• <b>Liên kết Lịch ${appleMobile() ? "iPhone" : "điện thoại"}</b>: bạn cho phép một lần, Sóng tự điền mỗi kỳ góp quỹ thành sự kiện có chuông báo trong app Lịch.<br>• <b>Tải lịch (Excel)</b> để lưu danh sách các kỳ đóng.<br>• <b>Bật thông báo</b> trong ⚙️ Cài đặt (nút góc trên).`,
    [{ label: calendarLabel(), value: "__ics" }, { label: "⬇️ Tải lịch Excel", value: "__csv" }, { label: "⚙️ Bật thông báo trong Cài đặt", value: "__settings" }, ...menuChips().slice(0, 2)]
  );
}
async function downloadFile(name, content, type) {
  try {
    if (window.claude && claude.use) {
      const dl = await claude.use("downloads");
      if (dl) { await dl.save({ filename: name, data: new Blob([content], { type }) }); return; }
    }
  } catch (e) { return; }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
function downloadCsv(silent) {
  const u = U();
  if (!hasDates(u)) return bot(NO_DATES, menuChips());
  const rows = schedule(u);
  const q = (x) => `"${String(x).replace(/"/g, '""')}"`;
  const lines = [["STT", "Kỳ đóng", "Số tiền (đ)", "Luỹ kế (đ)", "Trạng thái"].map(q).join(",")];
  rows.forEach((r, i) =>
    lines.push([i + 1, rowLabel(u, r), r.amount, r.cum, r.done ? "Đã đóng" : r.past ? "Trễ hạn" : "Chưa đóng"].map(q).join(","))
  );
  lines.push("", [q("Tổng cần đóng"), "", computePlan(u).fund].join(","));
  downloadFile(`lich-dong-quy-${db.session}.csv`, "﻿" + lines.join("\r\n"), "text/csv;charset=utf-8");
  if (!silent) bot("Đã tải file lịch đóng quỹ ⬇️ Mở bằng Excel hoặc Google Sheets là thấy đủ từng kỳ nha!", menuChips());
}
function markRow(i) {
  const u = U();
  const r = schedule(u)[i];
  const need = r ? r.cum - paid(u) : 0;
  if (need <= 0) return;
  switchTab("chat");
  proposal=null;
  confirmPay(need);
}
document.addEventListener("click", (e) => {
  const m = e.target.closest("[data-mark]");
  const dl = e.target.closest("[data-dl]");
  if (m && U()) markRow(+m.dataset.mark);
  if (dl && U()) (dl.dataset.dl === "csv" ? downloadCsv : downloadIcs)(true);
});

async function enableNotify() {
  const r = await Reminders.enable();
  bot(r === "granted" ? "Đã bật thông báo 🔔 Đến kỳ góp quỹ (và trước kỳ 1 ngày), Sóng sẽ báo lên điện thoại của bạn."
    : r === "needs-install" ? "Trên iPhone, thông báo chỉ chạy khi app đã được cài lên màn hình chính. Bấm <b>Cài app Việt Nam lên điện thoại</b>, mở app từ biểu tượng rồi bật lại nhé."
    : r === "denied" ? "Điện thoại đang chặn thông báo của app. Vào Cài đặt → Thông báo (hoặc Cài đặt trang web) để cho phép lại nhé."
    : r === "unsupported" ? "Trình duyệt này chưa hỗ trợ thông báo 😢 Bạn dùng “Liên kết lịch” để điện thoại tự nhắc nhé."
    : "Bạn chưa cho phép thông báo. Không sao, dùng “Liên kết lịch” để điện thoại tự nhắc cũng được nha.", menuChips());
  refreshPanels("overview");
}
function maybeNotify() {
  if (U() && P().onboarded) Reminders.check();
}

