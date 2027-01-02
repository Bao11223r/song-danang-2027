/* Sóng – Tiện ích chung, lưu trữ hồ sơ, tính quỹ và ngày đi.
   Một phần của app.js đã tách theo thứ tự cũ: app-core → app-media → app-chat → app-survey → app-plan → app-tabs → app.js.
   Các file dùng chung biến toàn cục, nên giữ đúng thứ tự <script> trong index.html. Xem ARCHITECTURE.md. */
/* =========================================================
   Sóng – trợ lý AI cá nhân để dành tiền đi Đà Nẵng
   Hồ sơ mã hóa trên thiết bị.
   ========================================================= */

const $ = (s) => document.querySelector(s);

const currencyFormat = new Intl.NumberFormat("vi-VN");
const itineraryDate = new Intl.DateTimeFormat("vi-VN", {weekday:"long", day:"numeric", month:"numeric", timeZone:"UTC"});
const vietnamDay = new Intl.DateTimeFormat("sv-SE", {timeZone:"Asia/Ho_Chi_Minh"});
const fmt = n => currencyFormat.format(Math.round(n)) + "đ";
const catalogPrice = item => item.weekdayPrice != null ? fmt(item.weekdayPrice) + "–" + fmt(item.price) : fmt(item.price);
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const up1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const cap = (s) => s.split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
const sum = (arr, f = (x) => x.amount) => arr.reduce((s, x) => s + f(x), 0);
const roundK = (n) => Math.ceil(n / 1000) * 1000;
const monthLabel = (d) => `Tháng ${d.getMonth() + 1}/${d.getFullYear()}`;

let db = { users: {}, session: null };
let flow = null;
let pendingAmount = 0;
let pick = []; // lựa chọn tạm cho các câu hỏi chọn nhiều

/* ---------------- Lưu trữ & tài khoản ---------------- */
let pending = 0, failed = false;
let writes = Promise.resolve();
const U = () => db.users[db.session] || null;
const P = () => U().profile;
// Trạng thái đồng bộ chỉ hiện ở Tổng quan; báo lỗi (⚠️, chưa lưu) thì hiện ở mọi trang
function cloudStatus(text) { const el = $("#cloudStatus"); el.textContent = text; el.toggleAttribute("data-warn", /⚠️|Chưa lưu/.test(text)); }

function autoPlan(p) {
  const has = (s) => p.styles.includes(s);
  const q = { mykhe: 1, dragon: 1, sontra: 1, banhmi: 1, miquang: 2, bunmam: 1, bunchaca: 1, banhtrang: 1, banhxeo: 1, haisan: 1, kembo: 1, chelien: 1, cafe: 2 };
  if (has("explore")) Object.assign(q, { marble: 1, cham: 1 });
  if (has("photo")) Object.assign(q, { cafe: 3 });
  if (has("food")) Object.assign(q, { haisan: 2, miquang: 3, kembo: 2 });
  if (has("chill")) { q.cafe = Math.max(q.cafe, 3); if (p.budget === "comfy") q.thantai = 1; }
  if (has("party")) q.rooftop = 1;
  if (p.budget === "comfy") { q.haisan = Math.max(q.haisan, 2); q.rooftop = 1; }
  if (p.budget === "save") q.cafe = Math.min(q.cafe, 2);
  if (p.bana) q.bana = 1;
  // địa điểm miễn phí ai cũng nên ghé
  Object.assign(q, { chodemst: 1, loveb: 1, songhan: 1, conga: 1 });
  if (has("photo")) Object.assign(q, { muinghe: 1, obama: 1, tiensa: 1, apec: 1, stmarina: 1, tranthily: 1 });
  if (has("chill")) Object.assign(q, { stmarina: 1, marinacafe: 1 });
  if (has("explore")) Object.assign(q, { sontranight: 1, banco: 1, namo: 1 });
  if (has("explore")) Object.assign(q, { obama: 1, tiensa: 1 }, p.bana ? {} : { dongdinh: 1, ghenhbang: 1 });
  if (has("food")) Object.assign(q, { helio: 1, goica: 1, chocon: 1 });
  if (has("party")) Object.assign(q, { cruise: 1, helio: 1, sontranight: 1 });
  if (has("chill") && p.budget === "comfy") q.mikazuki = 1;
  if (has("explore") && !p.bana && p.budget !== "save") q.thantai = 1;
  if (p.occupation === "student") {
    q.mikazuki = 0;
    // kiểu sinh viên: bỏ khoản đắt, ăn quán bình dân
    q.rooftop = 0;
    q.thantai = 0;
    q.cham = 0;
    q.cafe = Math.min(q.cafe, 2);
    q.haisan = 1;
  }
  return q;
}

const isStudent = (u) => u.profile.occupation === "student";
const freqOf = (u) => u.profile.freq || (isStudent(u) ? "week" : "month");
const periodWord = (u) => FREQ_OPTIONS[freqOf(u)].word;

/* Mức đóng so với thu nhập */
function affordability(u) {
  const p = u.profile;
  const fund = computePlan(u).fund;
  const perMonth = Math.max(0,fund-paid(u)) / monthsToEnd(u);
  const share = p.income ? perMonth / p.income : 0;
  return { perMonth, share, over: share > OCCUPATION[p.occupation].maxShare };
}

const computePlan = u => calculateBudget(budgetData, u);
const currentTrip = (u = U()) => tripWindow(budgetData, u?.profile || {});
const dateLabel = date => date.split("-").reverse().join("/");
// Chưa chọn ngày đi thì không chia lịch góp, không đếm ngày, không kết luận về mùa.
// TRIP.departureDate chỉ còn là khung để xếp lịch nháp "Ngày 1, Ngày 2…", không bao giờ được coi là ngày đi của ai.
const hasDates = (u = U()) => Number.isFinite(tripTimestamp(u?.profile?.departDate || ""));
const MAX_UNDATED_MONTHS = 12; // chưa có ngày đi thì cho chọn góp tối đa chừng này tháng
const departureDate = (u = U()) => tripDay(currentTrip(u).start);
const durationLabel = ms => {
  const minutes = Math.round(ms / TRIP_MINUTE), hours = Math.floor(minutes / 60);
  return [hours ? hours + " giờ" : "", minutes % 60 ? minutes % 60 + " phút" : ""].filter(Boolean).join(" ") || "0 giờ";
};
const countdownText = () => {
  // Chỉ đếm khi người dùng đã chọn ngày.
  if (!U() || !P().departDate) return typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi" ? "No dates chosen yet" : "Chưa chọn ngày đi";
  const days = daysLeft(), to = VNEngine.byId(P().trip || "danang")?.name || "nơi bạn chọn";
  return days ? `Còn ${days} ngày nữa tới ${to}`
    : vietnamDay.format() === departureDate() ? "Hôm nay lên đường!" : `Xem lịch chuyến đi ${to}`;
};
// Chuyến gần nhất đã chọn ngày, để trang đăng nhập đếm ngược đúng nơi, đúng ngày. Chỉ giữ tên nơi và ngày, chỉ khi máy này nhớ đăng nhập. Đăng xuất thường vẫn giữ, bỏ ghi nhớ hoặc xoá hồ sơ thì xoá.
const nextTrip = (() => {
  const KEY = "song.nexttrip";
  const read = () => { try { const t = JSON.parse(localStorage.getItem(KEY)); return t && /^\d{4}-\d\d-\d\d$/.test(t.date) && VNEngine.byId(t.id) ? { name: VNEngine.byId(t.id).name, date: t.date } : null; } catch { return null; } };
  const clear = () => { try { localStorage.removeItem(KEY); } catch {} };
  // Nhân vật của chuyến đang mở, để màn hình mở app (launch.js, chạy trước dữ liệu) và trang đăng nhập chỉ hiện đúng bạn đường đó
  const pal = (g) => { try { g ? localStorage.setItem("song.guide", g) : localStorage.removeItem("song.guide"); } catch {} };
  function save() {
    const u = U(); if (!u) return; pal(remembered && VNEngine.byId(P().trip)?.guide); if (!remembered) return clear(); // chưa mở hồ sơ thì giữ nguyên
    const today = vietnamDay.format(), all = [[P().trip, P().departDate], ...Object.entries(u.tripBox || {}).map(([id, b]) => [id, b?.p?.departDate])].filter(([id, d]) => id && d && d >= today).sort((a, b) => a[1] < b[1] ? -1 : 1);
    if (!all.length) return clear(); try { localStorage.setItem(KEY, JSON.stringify({ id: all[0][0], date: all[0][1] })); } catch {}
  }
  return { read, save, clear: () => { clear(); pal(); } };
})();
const paid = u => sum(u.contributions || []);
const remaining = (u, plan = computePlan(u)) => Math.max(0, plan.fund - paid(u));
const fundPercent = (amount, target) => target > 0 ? Math.min(100, Math.floor(amount * 100 / target)) : 0;

function budgetTotalsHtml(plan) {
  return `<div class="trip-budget-totals">
    <div class="rowline"><span>Mục tiêu góp quỹ</span><b>${fmt(plan.fund)}</b></div>
    <div class="rowline"><span>Tự chi dự kiến</span><b>${fmt(plan.personalTotal)}</b></div>
    <div class="rowline trip-budget-total"><strong>Tổng dự kiến cả chuyến</strong><b>${fmt(plan.tripTotal)}</b></div>
  </div>`;
}
function fundStage(contributed, total) {
  if (contributed >= total) return "complete";
  if (contributed === 0) return "starting";
  return contributed * 3 >= total * 2 ? "near" : "building";
}
function monthsLeft() {
  const n = new Date(), d = new Date(departureDate() + "T00:00:00");
  return Math.max(1, (d.getFullYear() - n.getFullYear()) * 12 + d.getMonth() - n.getMonth());
}
const daysLeft = () => Math.max(0, (tripTimestamp(departureDate()) - tripTimestamp(vietnamDay.format())) / TRIP_DAY);

/* Số tháng góp: mỗi người tự chọn góp xong trong bao nhiêu tháng (mặc định: đến trước ngày đi) */
function monthlyDates(u, cap) {
  const p = u.profile, start = new Date(u.createdAt), dep = new Date(departureDate(u) + "T00:00:00"), pd = p.payday || TRIP.reminderDay;
  const dates = [new Date(start.getFullYear(), start.getMonth(), start.getDate())], dated = hasDates(u);
  const year = start.getFullYear();
  for (let month = start.getMonth() + 1; !cap || dates.length < cap; month++) {
    const lastDay = new Date(year, month + 1, 0).getDate();
    const date = new Date(year, month, Math.min(pd, lastDay));
    if (dated ? !(date < dep) : dates.length >= MAX_UNDATED_MONTHS) break;
    dates.push(date);
  }
  return dates;
}
const maxMonths = (u) => monthlyDates(u).length;
// Tổng quỹ dự kiến kể cả khi đang khảo sát (chưa lập danh sách hoạt động)
const fundPreview = (u) => computePlan(u.profile.onboarded ? u : { ...u, plan: autoPlan(u.profile) }).fund;
const planMonths = (u) => { const m = u.profile.months, mx = maxMonths(u); return Number.isInteger(m) && m >= 1 && m < mx ? m : mx; };
// Ngày góp xong theo số tháng đã chọn
function planEnd(u) {
  return contributionDates(u).at(-1);
}
// Còn bao nhiêu tháng góp tính từ hôm nay (ít nhất 1)
function monthsToEnd(u) {
  if (!hasDates(u)) return planMonths(u);
  const end = planEnd(u);
  return Math.max(1, Math.round((end - new Date()) / (30.44 * 86400000)) + 1);
}

/* Lịch đóng quỹ: chia đều tổng quỹ theo ngày / tuần / tháng đến 1 tuần trước ngày đi.
   Đóng theo tháng thì rơi vào ngay sau ngày nhận lương/trợ cấp. */
function contributionDates(u, months = planMonths(u)) {
  const freq = freqOf(u);
  if (freq === "month") return monthlyDates(u, months);
  const start = new Date(u.createdAt);
  const first = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const end = new Date(departureDate(u) + "T00:00:00");
  end.setDate(end.getDate() - 7);
  const length = freq === "day" ? 1 : 7;
  const dates = [];
  const cap = new Date(first.getFullYear(), first.getMonth() + months + 1, 0);
  if (months < maxMonths(u)) {
    cap.setDate(Math.min(first.getDate(), cap.getDate()));
    cap.setDate(cap.getDate() - 1);
    if (cap < end) end.setTime(cap.getTime());
  }
  for (let date = new Date(first); date <= end; date.setDate(date.getDate() + length))
    dates.push(new Date(date));
  return dates.length ? dates : [first];
}
function schedule(u, plan = computePlan(u), now = new Date()) {
  if (!hasDates(u)) return []; // chưa biết ngày đi thì chưa có kỳ góp nào
  const fund = plan.fund;
  const dates = contributionDates(u);
  const periodMs = ({day:1, week:7, month:31})[freqOf(u)] * 86400000;
  const n = dates.length;
  const per = roundK(fund / n);
  const rows = [];
  let cum = 0;
  dates.forEach((d, i) => {
    const amount = i === n - 1 ? Math.max(0, fund - cum) : Math.min(per, fund - cum);
    cum += amount;
    rows.push({ date: d, amount, cum });
  });
  for (let i=0; i+1<rows.length; i++) {
    const shift=u.shifts?.[i];
    if (!Number.isSafeInteger(shift) || shift<=0 || shift>rows[i].amount) continue;
    rows[i].amount-=shift;
    rows[i].cum-=shift;
    rows[i+1].amount+=shift;
  }
  const pd = paid(u);
  rows.forEach((r, i) => {
    const next = rows[i + 1] ? rows[i + 1].date : new Date(r.date.getTime() + periodMs);
    r.done = pd >= r.cum;
    r.current = r.date <= now && now < next;
    r.past = next <= now;
  });
  return rows;
}
function rowLabel(u, r) {
  const d = r.date.toLocaleDateString("vi-VN");
  const f = freqOf(u);
  return f === "day" ? d : f === "week" ? `Tuần từ ${d}` : `${d}${u.profile.payday ? " (sau ngày nhận tiền)" : ""}`;
}
function amountDue(rows, contributed, now = new Date()) {
  return Math.max(0, (rows.findLast(row => row.date <= now)?.cum || 0) - contributed);
}
function amountNext(rows, contributed) {
  const next = rows.find(row => row.cum > contributed);
  return next ? next.cum - contributed : 0;
}
function dueNow(u) {
  const now = new Date();
  return amountDue(schedule(u, computePlan(u), now), paid(u), now);
}

/* Hiểu số tiền kiểu: 500k, 1tr2, 1.5 triệu, 800.000, 300 (=300k) */
function parseAmount(text) {
  const t = text.toLowerCase();
  let m = t.match(/(\d+)\s*(?:tr|triệu|củ)\s*(\d{1,3})(?!\d)/);
  if (m) return parseInt(m[1], 10) * 1e6 + parseInt(m[2].padEnd(3, "0").slice(0, 3), 10) * 1000;
  m = t.match(/(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(?:(k|nghìn|ngàn|tr|triệu|củ|m|đ|vnd|vnđ)(?=$|[^a-zà-ỹđ]))?/);
  if (!m) return 0;
  const unit = m[2] || "";
  const big = /^(tr|triệu|củ|m)$/.test(unit);
  let num = /^\d{1,3}([.,]\d{3})+$/.test(m[1]) && !big
    ? parseInt(m[1].replace(/[.,]/g, ""), 10)
    : parseFloat(m[1].replace(",", "."));
  if (/^(k|nghìn|ngàn)$/.test(unit)) num *= 1000;
  else if (big) num *= 1e6;
  else if (!unit && num < 10000) num *= 1000;
  return Math.round(num);
}

