/* =========================================================
   Sóng – trợ lý AI cá nhân để dành tiền đi Đà Nẵng
   Mỗi người một tài khoản; dữ liệu lưu ở localStorage của trình duyệt.
   ========================================================= */

const $ = (s) => document.querySelector(s);
const STORE = "dnTrip.v2";
const fmt = (n) => Math.round(n).toLocaleString("vi-VN") + "đ";
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const cap = (s) => s.split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
const sum = (arr, f = (x) => x.amount) => arr.reduce((s, x) => s + f(x), 0);
const roundK = (n) => Math.ceil(n / 1000) * 1000;
const monthLabel = (d) => `Tháng ${d.getMonth() + 1}/${d.getFullYear()}`;

let db = loadDb();
let flow = null;
let pendingAmount = 0;
let pick = []; // lựa chọn tạm cho các câu hỏi chọn nhiều

/* ---------------- Lưu trữ & tài khoản ---------------- */
function loadDb() {
  try {
    const d = JSON.parse(localStorage.getItem(STORE));
    if (d && d.users) return d;
  } catch (e) {}
  return { users: {}, session: null };
}
function saveDb() {
  if (db.session && db.users[db.session]) db.users[db.session].updatedAt = Date.now();
  try { localStorage.setItem(STORE, JSON.stringify(db)); } catch (e) {}
  pushCloud();
}

/* ---------------- Đồng bộ nhóm qua link chia sẻ ----------------
   Khi app chạy trong link Claude, tài khoản của mọi người được lưu chung
   (collection "accounts") để đăng nhập ở máy nào cũng được và trưởng nhóm thấy cả nhóm.
   Mở bằng file trên máy thì vẫn chạy như cũ, chỉ lưu trên máy này. */
let cloud = null, cloudReady = false;
const pushed = {};
function cloudStatus(text) { const el = $("#cloudStatus"); if (el) el.textContent = text; }
function pushCloud() {
  if (!cloud) return;
  for (const [name, u] of Object.entries(db.users)) {
    const json = JSON.stringify(u);
    if (pushed[name] === json) continue;
    pushed[name] = json;
    cloud.doc("accounts/" + name).set({ name, rec: json, at: Date.now() })
      .then(() => cloudStatus("☁️ Đã đồng bộ với cả nhóm"))
      .catch(() => { delete pushed[name]; cloudStatus("⚠️ Chưa lưu lên nhóm được, dữ liệu vẫn nằm trên máy này"); });
  }
}
(async () => {
  try {
    let d = null;
    if (window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.projectId && window.firebase) {
      firebase.initializeApp(window.FIREBASE_CONFIG);   // bản đăng trên GitHub Pages: lưu chung qua Firebase
      d = firebase.firestore();
    } else if (window.claude && claude.use) {
      d = await claude.use("db");                       // bản đăng trong Claude
    } else return;                                      // mở file trên máy: chỉ lưu trên máy
    if (!d) { cloudStatus("📱 Chỉ lưu trên máy này"); return; }
    cloud = d;
    cloud.collection("accounts").onSnapshot((snap) => {
      let changed = false;
      for (const doc of snap.docs) {
        const v = doc.data();
        if (!v || !v.name || !v.rec) continue;
        let rec; try { rec = JSON.parse(v.rec); } catch (e) { continue; }
        if (pushed[v.name] === v.rec) continue;
        const local = db.users[v.name];
        if (!local || (rec.updatedAt || 0) > (local.updatedAt || 0)) {
          db.users[v.name] = rec; pushed[v.name] = v.rec; changed = true;
        } else if ((local.updatedAt || 0) === (rec.updatedAt || 0)) pushed[v.name] = v.rec;
      }
      if (!snap.metadata || !snap.metadata.fromCache) cloudReady = true;
      try { localStorage.setItem(STORE, JSON.stringify(db)); } catch (e) {}
      cloudStatus("☁️ Đã đồng bộ với cả nhóm");
      if (changed) { if (U()) { refreshHeader(); renderProfile(); renderAdmin(); } }
      pushCloud();
    }, () => cloudStatus("⚠️ Không tải được dữ liệu nhóm"));
  } catch (e) { cloudStatus("📱 Chỉ lưu trên máy này"); }
})();
const U = () => db.users[db.session] || null;
const P = () => U().profile;

async function hashPass(user, pass) {
  const text = user.toLowerCase() + "::" + pass;
  try {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch (e) {
    let h = 0;
    for (const c of text) h = (h * 31 + c.charCodeAt(0)) | 0;
    return "x" + h;
  }
}

/* ---------------- Tính chi phí cá nhân ---------------- */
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
  if (has("photo")) Object.assign(q, { muinghe: 1, obama: 1, tiensa: 1, apec: 1 });
  if (has("explore")) Object.assign(q, { obama: 1, tiensa: 1 }, p.bana ? {} : { dongdinh: 1, ghenhbang: 1 });
  if (has("food")) q.helio = 1;
  if (has("party")) Object.assign(q, { asiapark: 1, helio: 1 });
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
  const perMonth = fund / monthsLeft();
  const share = p.income ? perMonth / p.income : 0;
  return { perMonth, share, over: share > OCCUPATION[p.occupation].maxShare };
}

function computePlan(u) {
  const p = u.profile;
  const lines = [];
  const tv = TRAVEL_OPTIONS[p.travel] || TRAVEL_OPTIONS.plane;
  lines.push({ group: "🚌 Đi lại", label: "Hà Nội ⇄ Đà Nẵng: " + tv.label, amount: tv.amount, note: tv.note });
  FIXED_COSTS.forEach((c) => lines.push({ group: "🚌 Đi lại", label: c.label, amount: c.amount, note: c.note }));
  const t = TRANSPORT_OPTIONS[p.transport] || TRANSPORT_OPTIONS.share;
  lines.push({ group: "🚌 Đi lại", label: "Thuê xe máy 3 ngày: " + t.label.replace(/^\S+\s/, ""), amount: t.amount });
  const st = STAY_TIERS[p.stay];
  lines.push({
    group: "🏨 Chỗ ở",
    label: `${st.name} · ${TRIP.nights} đêm · ${p.room} người/phòng`,
    amount: roundK((st.perNight * TRIP.nights) / p.room),
    note: `~${fmt(st.perNight)}/phòng/đêm`,
  });
  for (const it of CATALOG) {
    const q = u.plan[it.id] || 0;
    if (!q) continue;
    lines.push({
      group: CAT_LABEL[it.cat],
      label: `${it.emoji} ${it.name}${q > 1 ? ` × ${q}` : ""}`,
      amount: it.price * q,
      note: it.price ? `${fmt(it.price)}/${it.unit}` : it.unit,
    });
  }
  const subtotal = sum(lines);
  const contingency = roundK(subtotal * CONTINGENCY_RATE);
  const fund = subtotal + contingency;
  const g = GEAR[p.gender] || GEAR.other;
  const personal = [{ label: `👙 Đồ đi biển (${GEAR_LEVEL_LABEL[p.gear]}): ${g.items}`, amount: g.levels[p.gear] || 0 }];
  if (p.shopping) personal.push({ label: "🛍️ Quà lưu niệm, mua sắm", amount: SHOPPING_BUDGET });
  return { lines, subtotal, contingency, fund, personal, personalTotal: sum(personal) };
}

const paid = (u) => sum(u.contributions);
const remaining = (u) => Math.max(0, computePlan(u).fund - paid(u));
function monthsLeft() {
  const n = new Date(), d = new Date(TRIP.departureDate);
  return Math.max(1, (d.getFullYear() - n.getFullYear()) * 12 + d.getMonth() - n.getMonth());
}
const daysLeft = () => Math.max(0, Math.ceil((new Date(TRIP.departureDate) - new Date()) / 86400000));

/* Lịch đóng quỹ: chia đều tổng quỹ theo ngày / tuần / tháng đến 1 tuần trước ngày đi.
   Đóng theo tháng thì rơi vào ngay sau ngày nhận lương/trợ cấp. */
function schedule(u) {
  const fund = computePlan(u).fund;
  const p = u.profile;
  const start = new Date(u.createdAt);
  const dep = new Date(TRIP.departureDate);
  const DAY = 86400000;
  const dates = [];
  let periodMs;
  const freq = freqOf(u);
  if (freq === "day" || freq === "week") {
    periodMs = (freq === "day" ? 1 : 7) * DAY;
    const end = new Date(dep.getTime() - 7 * DAY);
    for (let d = new Date(start.getFullYear(), start.getMonth(), start.getDate()); d <= end; d = new Date(d.getTime() + periodMs)) dates.push(d);
  } else {
    periodMs = 31 * DAY;
    const pd = p.payday || TRIP.reminderDay;
    let d = new Date(start.getFullYear(), start.getMonth(), pd);
    if (d < new Date(start.getFullYear(), start.getMonth(), start.getDate())) d = new Date(start.getFullYear(), start.getMonth() + 1, pd);
    for (; d < dep; d = new Date(d.getFullYear(), d.getMonth() + 1, pd)) dates.push(d);
    if (!dates.length) dates.push(new Date(start));
    // ngày lương đầu tiên còn xa thì cho đóng ngay từ bây giờ
    if (dates[0] > start) dates[0] = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  }
  if (!dates.length) dates.push(new Date(start));
  const n = dates.length;
  const per = roundK(fund / n);
  const rows = [];
  let cum = 0;
  dates.forEach((d, i) => {
    const amount = i === n - 1 ? Math.max(0, fund - cum) : Math.min(per, fund - cum);
    cum += amount;
    rows.push({ date: d, amount, cum });
  });
  const pd = paid(u);
  const now = new Date();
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
function dueNow(u) {
  const rows = schedule(u);
  const now = new Date();
  const upto = rows.filter((r) => r.date <= now);
  const target = upto.length ? upto[upto.length - 1].cum : 0;
  return Math.max(0, target - paid(u));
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
  else if (num < 10000) num *= 1000;
  return Math.round(num);
}

/* ---------------- Ảnh riêng từng mục + video TikTok ---------------- */
const nameOf = (key) => {
  if (key.startsWith("stay_")) return STAY_TIERS[key.slice(5)].name;
  const it = CATALOG.find((x) => x.id === key);
  return it ? it.name : key;
};
const tiktokUrl = (key) => "https://www.tiktok.com/search?q=" + encodeURIComponent(TIKTOK_Q[key] || nameOf(key).replace(/\(.*?\)/g, "") + " Đà Nẵng");
const fileUrl = (f, w = 640) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}?width=${w}`;
function hydrateImages(root) {
  root.querySelectorAll("[data-img]").forEach((box) => {
    if (box.dataset.done) return;
    box.dataset.done = "1";
    const key = box.dataset.img;
    const m = MEDIA[key];
    const tt = `<a class="tt-btn" href="${tiktokUrl(key)}" target="_blank" rel="noopener">🎬 TikTok</a>`;
    const fallback = `<a class="tt-cover" href="${tiktokUrl(key)}" target="_blank" rel="noopener"><span>${box.textContent.trim() || "🎬"}</span><b>🎬 Xem video thật trên TikTok</b></a>`;
    if (!m) { box.innerHTML = fallback; return; }
    const [file, note] = m;
    box.innerHTML = `<img src="${fileUrl(file, box.classList.contains("thumb") ? 200 : 640)}" alt="${esc(note || nameOf(key))}" loading="lazy" />
      ${note ? `<span class="img-note">${esc(note)}</span>` : ""}
      <a class="credit" href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}" target="_blank" rel="noopener">Wikimedia</a>${tt}`;
    box.querySelector("img").onerror = () => { box.innerHTML = fallback; };
  });
}

/* ---------------- Chat UI ---------------- */
const msgs = $("#messages");
const chipsEl = $("#chips");
let botQueue = Promise.resolve();

function addMsg(html, who) {
  const row = document.createElement("div");
  row.className = "msg " + who;
  row.innerHTML = (who === "bot" ? '<div class="mini-avatar">🌊</div>' : "") + `<div class="bubble">${html}</div>`;
  msgs.appendChild(row);
  msgs.scrollTop = msgs.scrollHeight;
  return row;
}
function bot(html, chips) {
  botQueue = botQueue.then(
    () =>
      new Promise((res) => {
        const typing = addMsg('<span class="typing"><i></i><i></i><i></i></span>', "bot");
        setTimeout(() => {
          typing.querySelector(".bubble").innerHTML = html;
          hydrateImages(typing);
          msgs.scrollTop = msgs.scrollHeight;
          if (chips !== undefined) setChips(chips);
          res();
        }, 350 + Math.min(650, html.length * 2));
      })
  );
  return botQueue;
}
function setChips(list) {
  chipsEl.innerHTML = "";
  (list || []).forEach((c) => {
    const o = typeof c === "string" ? { label: c, value: c } : c;
    const b = document.createElement("button");
    b.className = "chip";
    b.textContent = o.label;
    b.onclick = () => handle(o.value, o.label);
    chipsEl.appendChild(b);
  });
}
const opts = (obj) => Object.entries(obj).map(([value, v]) => ({ label: typeof v === "string" ? v : v.label, value: "__" + value }));

function menuChips() {
  const u = U();
  if (!u || !P().onboarded) return [];
  const d = dueNow(u);
  return [
    ...(d > 0 ? [{ label: `💸 Góp ${fmt(d)}`, value: `góp ${d}` }] : []),
    { label: "✍️ Góp số khác", value: "__other_amount" },
    { label: "🧾 Kế hoạch chi phí", value: "chi phí" },
    { label: "📅 Lịch đóng quỹ", value: "lịch đóng" },
    { label: "📖 Menu Đà Nẵng", value: "menu" },
    { label: "🗓️ Thời khóa biểu", value: "thời khóa biểu" },
    { label: "📸 Điểm check-in", value: "check-in" },
    { label: "⬇️ Tải lịch về máy", value: "__csv" },
    { label: "📊 Còn thiếu?", value: "còn thiếu bao nhiêu" },
    { label: "⏰ Nhắc", value: "nhắc" },
  ];
}

/* ---------------- Linh vật ---------------- */
function mascotDo(cls, ms) {
  const el = $("#mascot");
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), ms);
}
const wave = () => mascotDo("waving", 2600);
const jump = () => mascotDo("jumping", 1300);

/* ---------------- Hội thoại ---------------- */
function handle(raw, label) {
  const text = String(raw).trim();
  if (!text || !U()) return;
  addMsg(esc(label || text), "user");
  setChips([]);
  route(text);
}

const STEPS = ["name", "age", "occupation", "sources", "income", "freq", "payday", "gender", "styles", "budget", "travel", "room", "transport", "bana", "gear", "shopping"];

function route(text) {
  const t = text.toLowerCase();
  if (flow && STEPS.includes(flow)) return answer(flow, text, t);
  if (flow === "amount") {
    const a = parseAmount(t);
    flow = null;
    if (a > 0) return confirmPay(a);
  }
  if (flow === "confirmPay") {
    flow = null;
    if (/^(__yes|đúng|ok|có|yes|ừ|uh|chuẩn)/.test(t)) return doPay();
    if (/^(__no|huỷ|hủy|không|ko|thôi)/.test(t)) return bot("Ok, mình huỷ rồi nha. Lúc nào sẵn sàng thì góp sau cũng được 😉", menuChips());
  }
  if (!P().onboarded) return ask(nextStep());

  if (t === "__other_amount") { flow = "amount"; return bot("Bạn muốn góp bao nhiêu nè? Gõ kiểu <b>500k</b>, <b>1tr2</b>... 💬"); }
  if (t === "__ics") return downloadIcs();
  if (t === "__csv" || /tải lịch|excel|tải về/.test(t)) return downloadCsv();
  if (t === "__notify") return enableNotify();
  if (t === "__redo") return redoSurvey();
  if (/đăng xuất|logout/.test(t)) return logout();
  if (/hoàn tác|undo|nhập nhầm|góp nhầm/.test(t)) return undoLast();
  if (/menu|cẩm nang|món ăn|ăn gì|đặc sản|địa điểm|chơi gì|đi đâu/.test(t)) { switchTab("menu"); return bot("Mình mở <b>Menu Đà Nẵng</b> rồi nè 📖 Có ảnh và giá từng món, từng địa điểm, từng khách sạn.", menuChips()); }
  if (/check.?in|chụp ảnh|sống ảo/.test(t)) { menuFilter = "photo"; renderMenu(); switchTab("menu"); return bot("Mình mở mục <b>📸 Điểm check-in</b> rồi nè, mỗi điểm có gợi ý cách chụp ảnh cả nhóm!", menuChips()); }
  if (/thời khóa biểu|lịch trình|lịch chơi|khám phá|chỉnh kế hoạch|sửa kế hoạch/.test(t)) { switchTab("explore"); return bot("Mình mở tab <b>Kế hoạch</b> rồi nè 🗓️ Có thời khóa biểu từng ngày: mấy giờ, đi đâu, làm gì, tốn bao nhiêu.", menuChips()); }
  if (/lịch đóng|lịch góp|chia lịch|mỗi tháng/.test(t)) return showSchedule();
  if (/khảo sát|làm lại|sở thích|phong cách/.test(t)) return redoSurvey();
  if (/lịch sử|các lần góp/.test(t)) return history();
  if (/còn thiếu|còn lại|còn bao nhiêu|tiến độ|đã góp bao nhiêu/.test(t)) return progress();
  if (/chi phí|kế hoạch|dự toán|ngân sách|bao nhiêu tiền|hết bao nhiêu|tổng/.test(t)) return showPlan();
  if (/nhắc|thông báo/.test(t)) return reminderInfo();

  const amt = parseAmount(t);
  const looksLikeMoney = /^\s*[\d.,]+\s*(k|tr|triệu|nghìn|ngàn|củ|đ)?\s*\d*\s*$/.test(t);
  if (amt > 0 && (/góp|đóng|nộp|chuyển|gửi|bỏ|thêm/.test(t) || looksLikeMoney)) return confirmPay(amt);
  if (/góp|đóng|nộp/.test(t)) { flow = "amount"; return bot("Bạn muốn góp bao nhiêu nè? 💸"); }
  if (/^(hi|hello|chào|xin chào|alo|hế lô|hey)/.test(t)) return greet();
  if (/cảm ơn|cám ơn|thanks|thank/.test(t)) return bot("Không có gì nha! Sóng luôn ở đây 💙", menuChips());
  return bot("Hmm, Sóng chưa hiểu lắm 😅 Bạn thử mấy cái này nha:", menuChips());
}

function nextStep() {
  const p = P();
  if (!p.name) return "name";
  if (!p.age) return "age";
  if (!p.occupation) return "occupation";
  if (p.occupation === "student" && !p.sources) return "sources";
  if (!p.income) return "income";
  if (!p.freq) return "freq";
  if (p.freq === "month" && !p.payday) return "payday";
  if (!p.gender) return "gender";
  if (!p.styles) return "styles";
  if (!p.budget) return "budget";
  if (!p.travel) return "travel";
  if (!p.room) return "room";
  if (!p.transport) return "transport";
  if (p.bana === undefined) return "bana";
  if (!p.gear) return "gear";
  if (p.shopping === undefined) return "shopping";
  return null;
}

function ask(step) {
  flow = step;
  const p = P();
  const n = p.name ? esc(p.name) : "";
  switch (step) {
    case "name":
      return bot("Mình gọi bạn là gì nè? 😊");
    case "age":
      return bot(`Hi <b>${n}</b>! Bạn bao nhiêu tuổi?`, ["18", "20", "22", "25", "30"].map((x) => ({ label: x + " tuổi", value: x })));
    case "occupation":
      return bot("Bạn là sinh viên hay đã đi làm? 🤔", [
        { label: OCCUPATION.student.label, value: "__student" },
        { label: OCCUPATION.worker.label, value: "__worker" },
      ]);
    case "sources":
      pick = [];
      return bot(
        "Tiền tiêu của bạn đến từ đâu? (chọn nhiều)" +
          `<div class="pick">${Object.entries(STUDENT_SOURCES).map(([k, v]) => `<button class="toggle" data-id="${k}">${v}</button>`).join("")}</div>`,
        [{ label: "Xong rồi ✅", value: "__done" }]
      );
    case "income":
      return p.occupation === "student"
        ? bot("Mỗi tháng bạn có khoảng bao nhiêu?",
            ["1tr", "2tr", "3tr", "4tr", "5tr"].map((x) => ({ label: x, value: x })))
        : bot("Lương mỗi tháng khoảng bao nhiêu?",
            ["6tr", "8tr", "10tr", "15tr", "20tr"].map((x) => ({ label: x, value: x })));
    case "freq": {
      const rec = p.occupation === "student" ? "week" : "month";
      return bot(
        "Bạn muốn đóng quỹ theo ngày, tuần hay tháng?",
        Object.entries(FREQ_OPTIONS).map(([k, v]) => ({ label: v.label + (k === rec ? " (gợi ý)" : ""), value: "__" + k }))
      );
    }
    case "payday":
      return bot(p.occupation === "student" ? "Bạn nhận tiền ngày mấy?" : "Bạn nhận lương ngày mấy?",
        [1, 5, 10, 15, 25].map((x) => ({ label: `Ngày ${x}`, value: String(x) })));
    case "gender":
      return bot("Bạn là...", [
        { label: "🙋‍♂️ Nam", value: "__male" },
        { label: "🙋‍♀️ Nữ", value: "__female" },
        { label: "🌈 Khác / không muốn nói", value: "__other" },
      ]);
    case "styles":
      pick = [];
      return bot(
        "Bạn thích đi chơi kiểu nào? (chọn nhiều)" +
          `<div class="pick">${Object.entries(STYLE_OPTIONS).map(([k, v]) => `<button class="toggle" data-id="${k}">${v}</button>`).join("")}</div>`,
        [{ label: "Xong rồi ✅", value: "__done" }]
      );
    case "budget": {
      const rec = p.occupation === "student" ? "save" : p.income >= 15000000 ? "comfy" : "normal";
      return bot("Chi tiêu kiểu nào?", Object.entries(BUDGET_OPTIONS).map(([k, v]) => ({ label: v.label + (k === rec ? " (gợi ý)" : ""), value: "__" + k })));
    }
    case "travel": {
      const rec = p.occupation === "student" || p.budget === "save" ? "bus" : "plane";
      return bot("Bạn đi Hà Nội ⇄ Đà Nẵng bằng gì?<br><span class=\"hint\">Máy bay ~2,1 triệu khứ hồi, nhanh. Xe khách giường nằm ~800k khứ hồi, đi đêm 15–17 tiếng.</span>",
        Object.entries(TRAVEL_OPTIONS).map(([k, v]) => ({ label: v.label + (k === rec ? " (gợi ý)" : ""), value: "__" + k })));
    }
    case "room":
      return bot("Ở phòng mấy người? (đông thì rẻ)", [
        { label: "👫 2 người", value: "__2" },
        { label: "👨‍👩‍👦 3 người", value: "__3" },
        { label: "👨‍👩‍👧‍👦 4 người", value: "__4" },
      ]);
    case "transport":
      return bot("Đi Đà Nẵng thì thuê xe máy nha 🛵 Bạn đi kiểu nào?", opts(TRANSPORT_OPTIONS));
    case "bana": {
      const young = p.age >= 18 && p.age <= 25;
      return bot(
        "Đi Bà Nà Hills không? (vé ~<b>1 triệu</b>)" +
          (young ? `<br><span class="hint">💡 Bà Nà từng có giá riêng cho tuổi 18–25.</span>` : ""),
        [{ label: "🚠 Có, phải đi!", value: "__yes" }, { label: "🙅 Thôi, để tiết kiệm", value: "__no" }]
      );
    }
    case "gear": {
      const g = GEAR[p.gender] || GEAR.other;
      const intro = p.gender === "female" ? "Đi biển thì con gái thường cần" : p.gender === "male" ? "Đi biển thì con trai thường cần" : "Đi biển thường cần";
      return bot(`${intro}: <i>${g.items}</i>. Bạn có đủ chưa?`, [
        { label: "👌 Đã có đủ", value: "__none" },
        { label: `🛍️ Cần mua ít (~${fmt(g.levels.some)})`, value: "__some" },
        { label: `🛍️🛍️ Cần mua nhiều (~${fmt(g.levels.lots)})`, value: "__lots" },
      ]);
    }
    case "shopping":
      return bot("Câu cuối: có mua quà không? 🎁", [
        { label: "🎁 Có", value: "__yes" },
        { label: "🙅 Không cần", value: "__no" },
      ]);
    default:
      return finishSurvey();
  }
}

function answer(step, text, t) {
  const p = P();
  const v = t.startsWith("__") ? t.slice(2) : t;
  let ok = true;
  switch (step) {
    case "name": {
      const name = cap(text.replace(/^(mình|tôi|tớ|em|anh|chị)?\s*(tên là|tên|là)\s*/i, "").replace(/[.!?]+$/, "").trim().slice(0, 30));
      if (!name) ok = false; else p.name = name;
      break;
    }
    case "age": {
      const a = parseInt((t.match(/\d+/) || [])[0], 10);
      if (!(a >= 10 && a <= 80)) ok = false; else p.age = a;
      break;
    }
    case "occupation":
      if (!OCCUPATION[v]) ok = false;
      else {
        p.occupation = v;
        bot(v === "student" ? "Okie, kế hoạch kiểu sinh viên nha 🎓" : "Okie, kế hoạch kiểu đi làm nha 💼");
      }
      break;
    case "sources":
      if (v !== "done" && !/xong|ok|rồi/.test(v)) return bot("Bạn bấm chọn ở trên rồi nhấn <b>Xong rồi ✅</b> nha 😊", [{ label: "Xong rồi ✅", value: "__done" }]);
      msgs.querySelectorAll(".pick").forEach((x) => x.classList.add("done"));
      p.sources = pick.length ? [...pick] : ["other"];
      break;
    case "income": {
      const a = parseAmount(t);
      if (a < 100000) ok = false; else p.income = a;
      break;
    }
    case "freq":
      if (!FREQ_OPTIONS[v]) ok = false; else p.freq = v;
      break;
    case "payday": {
      const d = parseInt((t.match(/\d+/) || [])[0], 10);
      if (!(d >= 1 && d <= 28)) ok = false; else p.payday = d;
      break;
    }
    case "gender": {
      const g = /female|nữ|gái/.test(v) ? "female" : /male|nam|trai/.test(v) ? "male" : /other|khác|không/.test(v) ? "other" : null;
      if (!g) ok = false; else p.gender = g;

      break;
    }
    case "styles":
      if (v !== "done" && !/xong|ok|rồi/.test(v)) return bot("Bạn bấm chọn ở trên rồi nhấn <b>Xong rồi ✅</b> nha 😊", [{ label: "Xong rồi ✅", value: "__done" }]);
      msgs.querySelectorAll(".pick").forEach((x) => x.classList.add("done"));
      p.styles = pick.length ? [...pick] : ["chill"];

      break;
    case "budget":
      if (!BUDGET_OPTIONS[v]) ok = false; else { p.budget = v; p.stay = BUDGET_OPTIONS[v].stay; }
      break;
    case "travel":
      if (!TRAVEL_OPTIONS[v]) ok = false; else p.travel = v;
      break;
    case "room":
      if (![2, 3, 4].includes(+v)) ok = false; else p.room = +v;
      break;
    case "transport":
      if (!TRANSPORT_OPTIONS[v]) ok = false; else p.transport = v;
      break;
    case "bana":
      p.bana = /yes|có|đi/.test(v);
      break;
    case "gear":
      if (!["none", "some", "lots"].includes(v)) ok = false; else p.gear = v;
      break;
    case "shopping":
      p.shopping = /yes|có/.test(v);
      break;
  }
  saveDb();
  refreshHeader();
  if (!ok) return ask(step);
  const nxt = nextStep();
  if (nxt) return ask(nxt);
  finishSurvey();
}

msgs.addEventListener("click", (e) => {
  const btn = e.target.closest(".toggle");
  if (!btn || !["styles", "sources"].includes(flow) || btn.closest(".pick.done")) return;
  btn.classList.toggle("on");
  const id = btn.dataset.id;
  pick = btn.classList.contains("on") ? [...pick, id] : pick.filter((x) => x !== id);
});

function finishSurvey() {
  const u = U();
  flow = null;
  u.plan = autoPlan(u.profile);
  u.profile.onboarded = true;
  saveDb();
  refreshAll();
  const u2 = U();
  const f = FREQ_OPTIONS[freqOf(u2)];
  bot(`Xong rồi ${esc(P().name)}! 🎉 Kế hoạch của bạn:`);
  bot(planSummaryHtml(u2));
  bot(`📅 Mỗi ${f.unit} đóng <b>${fmt(schedule(u2)[0].amount)}</b>.${affordText(u2)}<br>🗓️ Lịch chơi từng giờ ở tab <b>Kế hoạch</b>.`, menuChips());
}

function redoSurvey() {
  const p = P();
  Object.assign(p, { occupation: null, sources: null, income: null, freq: null, payday: null, travel: null, styles: null, budget: null, room: null, transport: null, bana: undefined, gear: null, shopping: undefined, onboarded: false });
  saveDb();
  bot("Okie, mình làm lại khảo sát nha 📝");
  ask(nextStep());
}

/* ---------------- Kế hoạch, lịch, tiến độ ---------------- */
function planHtml(u) {
  const pl = computePlan(u);
  const groups = {};
  pl.lines.forEach((l) => (groups[l.group] = groups[l.group] || []).push(l));
  const rows = Object.entries(groups)
    .map(([g, ls]) =>
      `<tr class="grp"><td colspan="2">${g}</td></tr>` +
      ls.map((l) => `<tr><td>${l.label}${l.note ? `<br><small>${l.note}</small>` : ""}</td><td>${l.amount ? fmt(l.amount) : "0đ"}</td></tr>`).join("")
    )
    .join("");
  return `<div class="card">
    <div class="card-title">💰 Tiền đóng vào quỹ</div>
    <table>${rows}
      <tr><td>Dự phòng phát sinh (${Math.round(CONTINGENCY_RATE * 100)}%)</td><td>${fmt(pl.contingency)}</td></tr>
      <tr class="total"><td>Tổng cần đóng quỹ</td><td>${fmt(pl.fund)}</td></tr></table>
    <div class="card-title">🎒 Tự chuẩn bị (ngoài quỹ)</div>
    <ul>${pl.personal.map((x) => `<li>${x.label}: ~${fmt(x.amount)}</li>`).join("")}</ul>
    <div class="grand">Tổng dự kiến cả chuyến: <b>${fmt(pl.fund + pl.personalTotal)}</b></div>
  </div>`;
}

function planSummaryHtml(u) {
  const pl = computePlan(u);
  const groups = {};
  pl.lines.forEach((l) => (groups[l.group] = (groups[l.group] || 0) + l.amount));
  return `<div class="card"><table>${Object.entries(groups).map(([g, a]) => `<tr><td>${g}</td><td>${fmt(a)}</td></tr>`).join("")}
    <tr><td>🛟 Dự phòng</td><td>${fmt(pl.contingency)}</td></tr>
    <tr class="total"><td>Tổng đóng quỹ</td><td>${fmt(pl.fund)}</td></tr></table></div>`;
}
function showPlan() {
  const u = U();
  const pl = computePlan(u);
  bot(planSummaryHtml(u));
  const diff = pl.fund - TRIP.targetPerPerson;
  const tip = diff > 0
    ? `⚠️ Vượt mức ${fmt(TRIP.targetPerPerson)} khoảng <b>${fmt(diff)}</b>. Bớt vài mục ở tab <b>Kế hoạch</b> nha.`
    : `👌 Trong mức ${fmt(TRIP.targetPerPerson)}, còn dư ${fmt(-diff)}.`;
  bot(tip, flow ? undefined : menuChips());
}

function scheduleHtml(u, compact) {
  const rows = schedule(u);
  let list = rows.map((r, i) => ({ r, i }));
  if (compact) {
    const first = rows.findIndex((r) => !r.done);
    const from = Math.max(0, first < 0 ? rows.length - 3 : first);
    list = list.slice(from, from + 4);
  }
  const firstOpen = rows.findIndex((r) => !r.done);
  const body = list
    .map(({ r, i }) => {
      const status = r.done
        ? '<span class="tag ok">✅ Đã đóng</span>'
        : i === firstOpen
          ? `<button class="mark" data-mark="${i}">Đánh dấu đã đóng</button>`
          : r.past ? '<span class="tag warn">Trễ hạn</span>' : '<span class="tag">Chưa tới</span>';
      return `<tr class="${r.current ? "now" : ""}"><td>${rowLabel(u, r)}${r.current ? ` · <b>${periodWord(u)}</b>` : ""}<br><small>Luỹ kế ${fmt(r.cum)}</small></td><td>${fmt(r.amount)}<br>${status}</td></tr>`;
    })
    .join("");
  const f = FREQ_OPTIONS[freqOf(u)];
  return `<div class="card"><div class="card-title">📅 Lịch đóng quỹ ${f.label.toLowerCase().replace(/^\S+\s/, "")} · ${rows.length} kỳ, khoảng ${fmt(rows[0].amount)}/${f.unit}</div>
    <table>${body}</table>
    ${compact && rows.length > list.length ? `<small class="hint">…và ${rows.length - list.length} kỳ nữa. Xem đủ ở tab Hồ sơ.</small>` : ""}
    <div class="actions"><button data-dl="csv">⬇️ Tải lịch (Excel)</button><button data-dl="ics">📅 Thêm vào lịch điện thoại</button></div></div>`;
}
function affordText(u) {
  const p = u.profile;
  if (!p.income) return "";
  const a = affordability(u);
  const pct = Math.round(a.share * 100);
  const who = p.occupation === "student" ? "số tiền bạn có mỗi tháng" : "lương của bạn";
  return a.over
    ? `<br>⚠️ Khoảng <b>${pct}%</b> ${who}, hơi nặng. Thử ở phòng 4 người hoặc bớt Bà Nà nha.`
    : `<br>👍 Khoảng <b>${pct}%</b> ${who}, vừa sức.`;
}
function showSchedule(first) {
  const u = U();
  bot(scheduleHtml(u, true));
  const f = FREQ_OPTIONS[freqOf(u)];
  bot(
    (first
      ? `Mỗi ${f.unit} đóng <b>${fmt(schedule(u)[0].amount)}</b> là đủ 💪`
      : `${cap(periodWord(u))} cần góp thêm <b>${fmt(dueNow(u))}</b>.`) + affordText(u),
    menuChips()
  );
}

function greet() {
  const u = U();
  const p = P();
  wave();
  if (!p.onboarded) return ask(nextStep());
  const d = dueNow(u);
  let msg = `Chào <b>${esc(p.name)}</b>! 👋 Hôm nay góp quỹ bao nhiêu nè?`;
  if (remaining(u) === 0) msg = `Chào <b>${esc(p.name)}</b>! 🏆 Bạn đã góp đủ quỹ rồi!`;
  else if (d > 0) msg += `<br>⏰ ${cap(periodWord(u))} còn <b>${fmt(d)}</b>.`;
  else msg += `<br>✅ Bạn đang đúng lịch.`;
  bot(msg, menuChips());
}

function progress() {
  const u = U();
  const fund = computePlan(u).fund, pd = paid(u), r = remaining(u);
  const pct = Math.min(100, Math.round((pd / fund) * 100));
  bot(
    `📊 Bạn đã góp <b>${fmt(pd)}</b> / ${fmt(fund)} (${pct}%).<br>` +
      (r > 0 ? `Còn thiếu <b>${fmt(r)}</b>. ${cap(periodWord(u))} cần thêm <b>${fmt(dueNow(u))}</b>.<br>` : "Bạn đã góp đủ rồi 🏆<br>") +
      `⏳ Còn ${daysLeft()} ngày nữa là đi biển!`,
    menuChips()
  );
}

function confirmPay(a) {
  flow = "confirmPay";
  pendingAmount = a;
  bot(`Xác nhận ghi nhận góp <b>${fmt(a)}</b> vào quỹ nhé?`, [
    { label: "✅ Đúng rồi", value: "__yes" },
    { label: "✖️ Huỷ", value: "__no" },
  ]);
}
function doPay() {
  const u = U();
  u.contributions.push({ amount: pendingAmount, date: new Date().toISOString() });
  saveDb();
  refreshAll();
  jump();
  const r = remaining(u);
  bot(
    `🎉 Đã ghi ${fmt(pendingAmount)}. Tổng: <b>${fmt(paid(u))}</b> / ${fmt(computePlan(u).fund)}. ` +
      (r > 0 ? `Còn ${fmt(r)} 💪` : "Đủ rồi 🏆"),
    menuChips()
  );
}
function undoLast() {
  const u = U();
  const last = u.contributions.pop();
  if (!last) return bot("Bạn chưa có lần góp nào để hoàn tác cả 😊", menuChips());
  saveDb();
  refreshAll();
  bot(`Đã xoá lần góp ${fmt(last.amount)} ngày ${new Date(last.date).toLocaleDateString("vi-VN")} ↩️`, menuChips());
}
function history() {
  const u = U();
  if (!u.contributions.length) return bot("Bạn chưa góp lần nào. Góp lần đầu luôn không? 😄", menuChips());
  bot(`📜 Lịch sử góp:<ul>${u.contributions.map((c) => `<li>${new Date(c.date).toLocaleDateString("vi-VN")}: <b>${fmt(c.amount)}</b></li>`).join("")}</ul>Tổng: <b>${fmt(paid(u))}</b>`, menuChips());
}

/* ---------------- Nhắc nhở ---------------- */
function reminderInfo() {
  const u = U();
  bot(
    `⏰ Mỗi lần bạn mở app, Sóng sẽ nhắc nếu ${periodWord(u)} chưa đóng đủ. Muốn chắc ăn hơn thì:<br>• <b>Thêm vào lịch điện thoại</b>: mỗi kỳ đóng là một lời nhắc trên điện thoại/Google Calendar.<br>• <b>Tải lịch (Excel)</b> để lưu danh sách các kỳ đóng.<br>• <b>Bật thông báo</b> trên trình duyệt.`,
    [{ label: "📅 Thêm vào lịch điện thoại", value: "__ics" }, { label: "⬇️ Tải lịch (Excel)", value: "__csv" }, { label: "🔔 Bật thông báo", value: "__notify" }, ...menuChips().slice(0, 2)]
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
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function downloadCsv(silent) {
  const u = U();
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
function downloadIcs(silent) {
  const u = U();
  const pad = (x) => String(x).padStart(2, "0");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const ev = schedule(u)
    .filter((r) => !r.done)
    .map((r, i) => {
      const d = r.date < new Date() ? new Date() : r.date;
      return [
        "BEGIN:VEVENT", `UID:${db.session}-${i}-${Date.now()}@danang-trip`, `DTSTAMP:${stamp}`,
        `DTSTART:${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T200000`, "DURATION:PT15M",
        `SUMMARY:Đóng quỹ Đà Nẵng: ${fmt(r.amount)}`,
        `DESCRIPTION:Sóng nhắc ${u.profile.name} đóng ${fmt(r.amount)} (luỹ kế ${fmt(r.cum)}).`,
        "BEGIN:VALARM", "TRIGGER:PT0M", "ACTION:DISPLAY", "DESCRIPTION:Đóng quỹ Đà Nẵng", "END:VALARM", "END:VEVENT",
      ].join("\r\n");
    });
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//DaNangTrip//Song//VI", ...ev, "END:VCALENDAR"].join("\r\n");
  downloadFile(`nhac-dong-quy-${db.session}.ics`, ics, "text/calendar");
  if (!silent) bot("Đã tải file lịch 📅 Mở file đó để thêm từng kỳ nhắc vào điện thoại hoặc Google Calendar nha!", menuChips());
}
function markRow(i) {
  const u = U();
  const r = schedule(u)[i];
  const need = r ? r.cum - paid(u) : 0;
  if (need <= 0) return;
  u.contributions.push({ amount: need, date: new Date().toISOString(), installment: i + 1 });
  saveDb();
  refreshAll();
  jump();
  addMsg(esc(`Đã đóng kỳ ${i + 1}`), "user");
  bot(`✅ Kỳ ${i + 1} (${fmt(need)}) đã đóng!${remaining(u) === 0 ? " 🏆 Bạn đã đủ quỹ!" : ""}`, menuChips());
}
document.addEventListener("click", (e) => {
  const m = e.target.closest("[data-mark]");
  const dl = e.target.closest("[data-dl]");
  if (m && U()) markRow(+m.dataset.mark);
  if (dl && U()) (dl.dataset.dl === "csv" ? downloadCsv : downloadIcs)(true);
});

async function enableNotify() {
  if (!("Notification" in window)) return bot("Trình duyệt này không hỗ trợ thông báo 😢 Dùng nút thêm lịch nhé.", menuChips());
  const p = await Notification.requestPermission();
  bot(p === "granted" ? "Đã bật! Mở app mà tháng đó chưa góp đủ là Sóng nhắc liền 🔔" : "Bạn chưa cho phép thông báo. Dùng “Thêm nhắc vào lịch” thay thế nha.", menuChips());
}
function maybeNotify() {
  const u = U();
  if (!u || !P().onboarded) return;
  const d = dueNow(u);
  if (d > 0 && "Notification" in window && Notification.permission === "granted") {
    try { new Notification("Sóng nhắc góp quỹ 🌊", { body: `${P().name} ơi, ${periodWord(u)} còn ${fmt(d)} nữa nha!` }); } catch (e) {}
  }
}

/* ---------------- Thời khóa biểu 3 ngày ---------------- */
const SLOT = {
  sunrise: ["muinghe"],
  sontra: ["sontra", "obama", "tiensa", "dongdinh", "ghenhbang"],
  morning: ["marble", "cham", "conga"],
  afternoon: ["thantai", "mikazuki"],
  evening: ["dragon", "loveb", "songhan", "apec", "chodemst", "helio", "asiapark", "rooftop"],
  fullday: ["bana"],
};
const MEALS = {
  breakfast: ["banhmi", "miquang", "bunmam", "bunchaca"],
  lunch: ["miquang", "bunchaca", "comga", "banhtrang", "bunmam", "banhmi"],
  dinner: ["haisan", "banhxeo", "banhtrang", "comga", "bunchaca"],
  snack: ["chelien", "kembo", "cafe"],
};
const FULLDAY_INFO = {
  bana: ["07:30", "Đi Bà Nà Hills cả ngày", "Lên cáp treo sớm để tránh đông, check-in Cầu Vàng, Làng Pháp. Về lại khoảng 16:30."],
};

function buildItinerary(u) {
  const p = u.profile;
  const q = { ...u.plan };
  const has = (id) => (q[id] || 0) > 0;
  const take = (id) => (has(id) ? (q[id]--, CATALOG.find((x) => x.id === id)) : null);
  const days = [[], [], []];
  const add = (d, time, emoji, title, detail, cost, tip, img, label) => days[d].push({ time, emoji, title, detail, cost: cost || 0, tip, img, label });
  const put = (d, time, it, detail) => it && add(d, time, it.emoji, it.name, detail || it.desc, it.price, it.tip, it.id);
  const meal = (d, time, kind, label) => {
    for (const id of MEALS[kind]) { const f = take(id); if (f) return put(d, time, f, `${label} · ${f.desc}`); }
    add(d, time, "🍽️", label, "Ăn tự chọn quanh khu đang chơi.", 0);
  };
  const snack = (d, time) => { for (const id of MEALS.snack) { const f = take(id); if (f) return put(d, time, f); } };
  const firstOf = (list) => { for (const id of list) if (has(id)) return take(id); return null; };
  const allOf = (list) => list.filter(has).map(take);
  const timeAdd = (t, mins) => { const [h, m] = t.split(":").map(Number); const x = h * 60 + m + mins; return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };
  // khối Sơn Trà (buổi sáng): bán đảo + các điểm check-in đi kèm
  const sontraBlock = (d, t, max = 3) => {
    const items = SLOT.sontra.filter(has).slice(0, max).map(take);
    items.forEach((it, i) => put(d, timeAdd(t, i * 45), it));
    return items.length;
  };
  // dạo một vòng bờ sông Hàn: các điểm gần nhau nên gom chung một buổi tối
  const RIVER = ["dragon", "loveb", "songhan", "apec", "chodemst"];
  const eveningBlock = (d, t, max = 3) => {
    let i = 0;
    for (const id of RIVER) { if (i >= max) break; const it = take(id); if (it) put(d, timeAdd(t, 30 * i++), it); }
    if (i) return;
    const it = firstOf(SLOT.evening);
    if (it) put(d, t, it);
  };
  const pl = computePlan(u);
  const fixed = (id) => FIXED_COSTS.find((c) => c.id === id);
  const st = STAY_TIERS[p.stay];
  const hotel = roundK((st.perNight * TRIP.nights) / p.room);
  const tr = TRANSPORT_OPTIONS[p.transport] || TRANSPORT_OPTIONS.share;
  const full = firstOf(SLOT.fullday);

  // ---- Ngày 1: đến nơi ----
  const tv = TRAVEL_OPTIONS[p.travel] || TRAVEL_OPTIONS.plane;
  const byBus = p.travel !== "plane" && !!p.travel;
  if (byBus) {
    add(0, "00:00", "🚌", "Lên xe khách ở Hà Nội", `${tv.label}. Xe chạy đêm ~15–17 tiếng, ngủ trên xe. ${tv.note}.`, tv.amount, null, "bus", "18:00 hôm trước");
    add(0, "08:00", "🚕", "Đến bến xe Đà Nẵng, về khách sạn", "Taxi/Grab về khách sạn gửi đồ, ăn sáng nhẹ.", fixed("transfer").amount, null, "bus");
  } else {
    add(0, "07:00", "✈️", "Bay Hà Nội → Đà Nẵng", `Có mặt sân bay trước 1,5 tiếng. ${tv.note}.`, tv.amount, null, "plane");
    add(0, "09:30", "🚕", "Đến sân bay Đà Nẵng, về khách sạn", "Taxi/Grab từ sân bay (khứ hồi).", fixed("transfer").amount, null, "airport");
  }
  add(0, "10:00", "🏨", st.name, `${TRIP.nights} đêm, ở ${p.room} người/phòng. Nhận phòng chính thức ~14:00.`, hotel, null, "stay_" + p.stay);
  add(0, "10:15", "🛵", "Nhận xe máy thuê", tr.label.replace(/^\S+\s/, "") + " cho cả 3 ngày. Nhớ mang CCCD, bằng lái, kiểm tra xe và chụp ảnh xe trước khi nhận.", tr.amount, null, "bike");
  meal(0, "11:30", "lunch", "Ăn trưa");
  add(0, "13:00", "😴", "Nhận phòng, nghỉ trưa", "Tránh nắng gắt buổi trưa mùa hè.", 0, null, "stay_" + p.stay);
  {
    const af = firstOf(SLOT.afternoon) || take("conga");
    if (af) put(0, "15:00", af);
    const beach = take("mykhe");
    if (beach) put(0, "16:30", beach, "Tắm biển lúc chiều mát, chụp ảnh hoàng hôn cả nhóm.");
    meal(0, "18:30", "dinner", "Ăn tối");
    eveningBlock(0, "20:00");
    snack(0, "21:45");
  }

  // ---- Ngày 2 ----
  const sunrise = take("muinghe");
  if (sunrise) put(1, "05:00", sunrise);
  meal(1, "06:30", "breakfast", "Ăn sáng");
  if (full) {
    const [t, title, detail] = FULLDAY_INFO[full.id];
    add(1, t, full.emoji, title, `${detail} ${full.desc}`, full.price, full.tip, full.id);
    meal(1, "12:00", "lunch", "Ăn trưa (trong khu/đảo)");
    add(1, "17:00", "😴", "Về khách sạn nghỉ ngơi, tắm rửa", "", 0);
    meal(1, "19:00", "dinner", "Ăn tối");
    eveningBlock(1, "20:00");
  } else {
    const n = sontraBlock(1, "07:30");
    const m = firstOf(SLOT.morning);
    if (m) put(1, n ? timeAdd("07:30", n * 45) : "08:00", m);
    meal(1, "11:30", "lunch", "Ăn trưa");
    add(1, "13:00", "😴", "Nghỉ trưa", "", 0);
    const af = firstOf(SLOT.afternoon);
    if (af) put(1, "15:00", af);
    else { const m2 = firstOf(SLOT.morning); if (m2) put(1, "15:00", m2); }
    meal(1, "18:30", "dinner", "Ăn tối");
    eveningBlock(1, "20:00");
  }
  snack(1, "21:30");

  // ---- Ngày 3: về ----
  meal(2, "06:30", "breakfast", "Ăn sáng");
  let t3 = "07:30";
  const n3 = full ? sontraBlock(2, t3) : 0;
  t3 = timeAdd(t3, n3 * 45);
  const m3 = firstOf(SLOT.morning);
  if (m3) put(2, t3, m3);
  const beach3 = take("mykhe");
  if (beach3) put(2, "06:00", beach3, "Tắm biển sáng sớm lần cuối trước khi về.");
  snack(2, "10:30");
  meal(2, "11:30", "lunch", "Ăn trưa");
  add(2, "12:30", "🧳", "Trả phòng, mua quà ở chợ Hàn", p.shopping ? `Mua đặc sản làm quà (ngoài quỹ, khoảng ${fmt(SHOPPING_BUDGET)}).` : "Ghé chợ Hàn nếu muốn mua đặc sản.", 0, null, "hanmarket");
  if (byBus) {
    add(2, "16:30", "🚕", "Ra bến xe", "Mua thêm đồ ăn nhẹ, nước cho chuyến xe đêm.", 0, null, "bus");
    add(2, "17:00", "🚌", "Xe khách về Hà Nội", "Về đến Hà Nội sáng hôm sau. Kết thúc chuyến đi 🎉", 0, null, "bus");
  } else {
    add(2, "14:00", "🚕", "Ra sân bay", "", 0, null, "airport");
    add(2, "15:30", "✈️", "Bay về Hà Nội", "Kết thúc chuyến đi 🎉", 0, null, "plane");
  }

  // lấp chỗ trống bằng đồ uống, ăn vặt và các điểm buổi tối còn lại
  const used = (d, t) => days[d].some((x) => x.time === t);
  const fillTimes = [...(byBus ? [[2, "14:00"], [2, "15:15"]] : []), [0, "15:45"], [1, "17:30"], [2, "09:30"], [2, "13:15"], [0, "22:00"], [1, "22:00"], [2, "10:30"], [1, "15:30"]];
  for (const id of [...MEALS.snack, "banhtrang", "banhxeo", "comga", "bunchaca", "bunmam", "miquang"]) {
    while (has(id)) {
      const slot = fillTimes.find(([d, t]) => !used(d, t));
      if (!slot) break;
      const it = take(id);
      put(slot[0], slot[1], it, (MEALS.snack.includes(id) ? "Giải nhiệt · " : "Ăn thêm · ") + it.desc);
    }
  }
  for (const [d, t] of [[1, "21:00"], [0, "21:00"], [2, "07:00"]]) {
    if (used(d, t)) continue;
    const it = firstOf(["helio", "asiapark", "rooftop", ...SLOT.evening]);
    if (it) put(d, t, it);
  }
  // những gì còn lại chưa xếp
  const leftovers = [];
  for (const [id, n] of Object.entries(q)) if (n > 0) { const it = CATALOG.find((x) => x.id === id); if (it) leftovers.push({ it, n }); }
  days.forEach((d) => d.sort((a, b) => a.time.localeCompare(b.time)));
  return { days, leftovers, contingency: pl.contingency, fund: pl.fund };
}

function itineraryHtml(u) {
  const { days, leftovers, contingency, fund } = buildItinerary(u);
  const dep = new Date(TRIP.departureDate);
  const names = ["Ngày 1 · Đến nơi", "Ngày 2 · Khám phá", "Ngày 3 · Về nhà"];
  const html = days
    .map((d, i) => {
      const date = new Date(dep.getTime() + i * 86400000).toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "numeric" });
      const total = sum(d, (x) => x.cost);
      return `<div class="day">
        <div class="day-head"><b>${names[i]}</b><span>${date}</span><span class="day-total">${fmt(total)}</span></div>
        ${d.map((x) => `<div class="slot"><div class="slot-time">${x.label || x.time}</div><div class="item-img thumb" ${x.img ? `data-img="${x.img}"` : ""}><span>${x.emoji}</span></div>
          <div class="slot-body"><b>${x.title}</b>${x.detail ? `<p>${x.detail}</p>` : ""}${x.tip ? `<p class="tip">📸 Gợi ý chụp nhóm: ${x.tip}</p>` : ""}</div>
          <div class="slot-cost">${x.cost ? fmt(x.cost) : "—"}</div></div>`).join("")}
      </div>`;
    })
    .join("");
  const left = leftovers.length
    ? `<div class="day leftovers"><div class="day-head"><b>🗂️ Chưa xếp vào lịch</b><span>3 ngày hơi chật, bạn có thể bỏ bớt hoặc đổi chỗ</span></div>
       ${leftovers.map(({ it, n }) => `<div class="slot"><div class="slot-time">–</div><div class="item-img thumb" data-img="${it.id}"><span>${it.emoji}</span></div><div class="slot-body"><b>${it.name}${n > 1 ? " × " + n : ""}</b></div><div class="slot-cost">${it.price ? fmt(it.price * n) : "—"}</div></div>`).join("")}</div>`
    : "";
  return `${html}${left}<p class="note">Cộng thêm dự phòng ${Math.round(CONTINGENCY_RATE * 100)}% (${fmt(contingency)}) → tổng quỹ <b>${fmt(fund)}</b>. Cầu Rồng chỉ phun lửa tối thứ Sáu, thứ Bảy, Chủ nhật.</p>`;
}

/* ---------------- Tab Khám phá ---------------- */
function renderExplore() {
  const u = U();
  const box = $("#exploreBody");
  if (!u || !P().onboarded) {
    box.innerHTML = '<p class="empty">Trò chuyện với Sóng vài câu để Sóng lập kế hoạch riêng cho bạn trước nha 💬</p>';
    return;
  }
  const p = P();
  const pl = computePlan(u);
  const stay = Object.entries(STAY_TIERS)
    .map(([k, s]) => `<button class="stay ${p.stay === k ? "on" : ""}" data-stay="${k}"><div class="item-img stay-img" data-img="stay_${k}"><span>${s.emoji}</span></div><b>${s.name}</b><span class="price">~${fmt(s.perNight)}/phòng/đêm → ${fmt(roundK((s.perNight * TRIP.nights) / p.room))}/người</span><small>${s.desc}</small><small class="src">Nguồn: ${s.src}</small></button>`)
    .join("");
  const groups = Object.keys(CAT_LABEL)
    .map((cat) => {
      const cards = CATALOG.filter((i) => i.cat === cat)
        .map((i) => {
          const q = u.plan[i.id] || 0;
          return `<div class="item ${q ? "picked" : ""}">
            <div class="item-img" data-img="${i.id}"><span>${i.emoji}</span></div>
            <div class="item-body">
              <b>${i.name}</b>
              <p>${i.desc}</p>
              <div class="item-foot">
                <span class="price">${i.price ? fmt(i.price) + " / " + i.unit : "Miễn phí"}</span>
                <span class="stepper"><button data-dec="${i.id}">−</button><span>${q}</span><button data-inc="${i.id}">+</button></span>
              </div>
              <small class="src">Nguồn giá: ${i.src}</small>
            </div>
          </div>`;
        })
        .join("");
      return `<h3>${CAT_LABEL[cat]}</h3><div class="grid">${cards}</div>`;
    })
    .join("");
  const open = box.querySelector("details") && box.querySelector("details").open;
  box.innerHTML = `
    <div class="sticky-total">Tổng cần đóng quỹ: <b>${fmt(pl.fund)}</b> · khoảng <b>${fmt(schedule(u)[0].amount)}</b>/${FREQ_OPTIONS[freqOf(u)].unit}</div>
    <h3>🗓️ Thời khóa biểu ${TRIP.duration} của ${esc(p.name)}</h3>
    ${itineraryHtml(u)}
    <details ${open ? "open" : ""}><summary>✏️ Thêm / bớt hoạt động, đổi chỗ ở</summary>
    <h3>🏨 Chỗ ở <small>(ở ${p.room} người/phòng · <a href="#" id="changeRoom">đổi</a>)</small></h3>
    <div class="stays">${stay}</div>
    ${groups}
    </details>
    <p class="note">Giá là mức tham khảo từ bài review và chia sẻ của người đi trước (tra cứu 12/2026). Ảnh lấy từ Wikipedia khi có mạng.</p>`;
  hydrateImages(box);
}

$("#exploreBody").addEventListener("click", (e) => {
  const u = U();
  if (!u) return;
  const inc = e.target.closest("[data-inc]"), dec = e.target.closest("[data-dec]"), stay = e.target.closest("[data-stay]");
  if (inc) u.plan[inc.dataset.inc] = Math.min(9, (u.plan[inc.dataset.inc] || 0) + 1);
  else if (dec) u.plan[dec.dataset.dec] = Math.max(0, (u.plan[dec.dataset.dec] || 0) - 1);
  else if (stay) P().stay = stay.dataset.stay;
  else if (e.target.id === "changeRoom") { e.preventDefault(); P().room = P().room >= 4 ? 2 : P().room + 1; }
  else return;
  saveDb();
  const y = $("#explore").scrollTop;
  refreshAll();
  $("#explore").scrollTop = y;
});

/* ---------------- Tab Hồ sơ ---------------- */
function renderProfile() {
  const u = U();
  const box = $("#profileBody");
  if (!u || !P().onboarded) {
    box.innerHTML = '<p class="empty">Hồ sơ sẽ hiện ở đây sau khi bạn trò chuyện với Sóng 💬</p>';
    return;
  }
  const p = P();
  const fact = (k, v) => `<div class="fact">${k}<b>${v}</b></div>`;
  box.innerHTML = `
    <div class="profile-card">
      <h3>🙋 ${esc(p.name)} <small>@${esc(db.session)}</small></h3>
      <div class="facts">
        ${fact("Tuổi", p.age)}${fact("Giới tính", GENDER_LABEL[p.gender])}
        ${fact("Hiện tại", OCCUPATION[p.occupation].label)}${fact(p.occupation === "student" ? "Tiền mỗi tháng" : "Lương mỗi tháng", fmt(p.income))}
        ${fact("Đóng quỹ", FREQ_OPTIONS[freqOf(u)].label + (p.payday ? ` (ngày ${p.payday})` : ""))}${fact("Vai trò", u.role === "admin" ? "👑 Trưởng nhóm" : "Thành viên")}
        ${fact("Phong cách", p.styles.map((s) => STYLE_OPTIONS[s]).join("<br>"))}${fact("Chi tiêu", BUDGET_OPTIONS[p.budget].label)}
        ${fact("Ở phòng", p.room + " người")}${fact("Đi Đà Nẵng bằng", (TRAVEL_OPTIONS[p.travel] || TRAVEL_OPTIONS.plane).label)}${fact("Xe máy", (TRANSPORT_OPTIONS[p.transport] || TRANSPORT_OPTIONS.share).label)}
      </div>
      <div class="actions"><button data-act="redo">📝 Làm lại khảo sát</button><button data-act="export">📤 Gửi tiến độ cho trưởng nhóm</button><button data-act="delete" class="danger">🗑️ Xoá tài khoản</button></div>
    </div>
    <div class="profile-card">${planHtml(u)}</div>
    <div class="profile-card">${scheduleHtml(u)}</div>`;
}
$("#profileBody").addEventListener("click", (e) => {
  const act = e.target.dataset && e.target.dataset.act;
  if (act === "redo") { switchTab("chat"); redoSurvey(); }
  if (act === "export") exportForAdmin();
  if (act === "delete") {
    const b = e.target;
    if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "Bấm lần nữa để xoá hẳn"; return; }
    const name = db.session;
    delete db.users[name];
    if (cloud) { delete pushed[name]; cloud.doc("accounts/" + name).delete().catch(() => {}); }
    logout();
  }
});

/* ---------------- Menu Đà Nẵng (phụ lục ảnh + giá) ---------------- */
let menuFilter = "all";
function renderMenu() {
  const box = $("#menuBody");
  const cats = { all: "Tất cả", ...CAT_LABEL, stay: "🏨 Khách sạn" };
  const filters = Object.entries(cats).map(([k, v]) => `<button class="filter ${menuFilter === k ? "on" : ""}" data-filter="${k}">${v}</button>`).join("");
  const card = (img, emoji, name, desc, price, src) => `<div class="menu-card">
      <div class="item-img" data-img="${img}"><span>${emoji}</span></div>
      <div class="menu-info"><b>${name}</b><p>${desc}</p></div>
      <div class="menu-price">${price}</div>
      <small class="src">Nguồn: ${src}</small>
    </div>`;
  const sections = Object.keys(CAT_LABEL)
    .filter((c) => menuFilter === "all" || menuFilter === c)
    .map((c) => `<h3>${CAT_LABEL[c]}</h3><div class="menu-grid">${CATALOG.filter((i) => i.cat === c)
      .map((i) => card(i.id, i.emoji, i.name, i.desc + (i.tip ? `<br><span class="tip">📸 ${i.tip}</span>` : ""), i.price ? `${fmt(i.price)} <small>/ ${i.unit}</small>` : "Miễn phí", i.src)).join("")}</div>`);
  if (menuFilter === "all" || menuFilter === "stay") {
    sections.push(`<h3>🏨 Khách sạn</h3><div class="menu-grid">${Object.entries(STAY_TIERS)
      .map(([k, s]) => card("stay_" + k, s.emoji, s.name, s.desc, `${fmt(s.perNight)} <small>/ phòng / đêm</small>`, s.src)).join("")}</div>`);
  }
  box.innerHTML = `<div class="filters">${filters}</div>${sections.join("")}
    <p class="note">Giá tham khảo từ bài viết, review của người đi trước (tra cứu 12/2026); giá thực tế có thể đổi theo mùa. Ảnh: Wikipedia.</p>`;
  hydrateImages(box);
}
$("#menuBody").addEventListener("click", (e) => {
  const f = e.target.closest("[data-filter]");
  if (!f) return;
  menuFilter = f.dataset.filter;
  renderMenu();
});

/* ---------------- Trưởng nhóm (admin) ---------------- */
function exportForAdmin() {
  const u = U();
  const data = { type: "song-member", username: db.session, exportedAt: new Date().toISOString(), member: { ...u, pass: undefined } };
  downloadFile(`tien-do-${db.session}.json`, JSON.stringify(data, null, 2), "application/json");
  if (P().onboarded) bot("Đã tải file tiến độ 📤 Gửi file này cho trưởng nhóm (Zalo/Messenger) để trưởng nhóm cập nhật nha.", menuChips());
}
function groupMembers() {
  const list = [];
  const ready = (u) => u.profile && u.profile.onboarded && OCCUPATION[u.profile.occupation];
  for (const [name, u] of Object.entries(db.users)) if (ready(u)) list.push({ name, u, local: true });
  for (const [name, u] of Object.entries(db.imported || {})) if (!db.users[name] && ready(u)) list.push({ name, u, local: false });
  return list;
}
function memberStatus(u) {
  const rows = schedule(u);
  const fund = computePlan(u).fund;
  const pd = paid(u);
  const cur = rows.find((r) => r.current) || rows.find((r) => !r.done);
  if (pd >= fund) return { cls: "ok", text: "🏆 Đã đủ quỹ" };
  if (rows.some((r) => r.past && !r.done)) return { cls: "bad", text: `⚠️ Trễ hạn, thiếu ${fmt(dueNow(u))}` };
  if (cur && cur.current && cur.done) return { cls: "ok", text: `✅ Đã đóng ${periodWord(u)}` };
  if (cur && cur.current) return { cls: "warn", text: `⏳ Chưa đóng ${periodWord(u)} (${fmt(dueNow(u))})` };
  return { cls: "ok", text: "✅ Đúng lịch" };
}
function groupDone(members) {
  return members.length >= TRIP.groupSize && members.every(({ u }) => remaining(u) === 0);
}
function renderAdmin() {
  const u = U();
  const tab = document.querySelector('.tab[data-tab="admin"]');
  const isAdmin = !!u && u.role === "admin";
  tab.hidden = !isAdmin;
  if (!isAdmin) return;
  const members = groupMembers();
  const total = sum(members, ({ u }) => computePlan(u).fund);
  const got = sum(members, ({ u }) => Math.min(paid(u), computePlan(u).fund));
  const pct = total ? Math.round((got / total) * 100) : 0;
  const done = groupDone(members);
  const rows = members
    .map(({ name, u: m, local }) => {
      const st = memberStatus(m);
      const f = computePlan(m).fund, pd = paid(m);
      const last = m.contributions[m.contributions.length - 1];
      return `<tr><td><b>${esc(m.profile.name)}</b> <small>@${esc(name)}${local ? "" : " · từ file"}</small><br><small>${OCCUPATION[m.profile.occupation].label} · đóng ${FREQ_OPTIONS[freqOf(m)].unit}</small></td>
        <td>${fmt(pd)} / ${fmt(f)}<div class="mini-bar"><i style="width:${Math.min(100, Math.round((pd / f) * 100))}%"></i></div></td>
        <td><span class="tag ${st.cls}">${st.text}</span><br><small>${last ? "Lần cuối: " + new Date(last.date).toLocaleDateString("vi-VN") : "Chưa đóng lần nào"}</small></td></tr>`;
    })
    .join("");
  $("#adminBody").innerHTML = `
    ${done
      ? `<div class="done-banner">🎉 Nhóm đã đủ tiền để đi Đà Nẵng rồi! Triển thôi! 🏖️</div>`
      : `<div class="sticky-total">Cần đủ ${TRIP.groupSize} người đóng xong. Hiện có ${members.length}/${TRIP.groupSize} người, đã gom <b>${fmt(got)}</b> / ${fmt(total)} (${pct}%).</div>`}
    <div class="stats">
      <div class="stat"><span>${members.length}/${TRIP.groupSize}</span>thành viên</div>
      <div class="stat"><span>${members.filter(({ u }) => remaining(u) === 0).length}</span>người đã đủ quỹ</div>
      <div class="stat"><span>${members.filter(({ u }) => memberStatus(u).cls === "bad").length}</span>người trễ hạn</div>
    </div>
    ${members.length ? `<table class="team-table"><thead><tr><th>Thành viên</th><th>Đã đóng</th><th>Trạng thái hôm nay</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="empty">Chưa có thành viên nào.</p>'}
    <div class="actions">
      <label class="btn-like">📥 Nhập file tiến độ của thành viên<input type="file" id="adminImport" accept=".json" multiple hidden /></label>
    </div>
    <p class="note">Thành viên dùng chung máy này sẽ tự hiện ở đây. Thành viên dùng máy khác bấm <b>📤 Gửi tiến độ cho trưởng nhóm</b> ở tab Hồ sơ rồi gửi file cho bạn; bạn nhập file là cập nhật.</p>`;
  $("#adminImport").onchange = async (e) => {
    db.imported = db.imported || {};
    for (const f of e.target.files) {
      try {
        const d = JSON.parse(await f.text());
        if (d.type === "song-member" && d.member) db.imported[d.username] = d.member;
      } catch (err) {}
    }
    saveDb();
    renderAdmin();
  };
  if (done && !db.groupDoneNotified) {
    db.groupDoneNotified = true;
    saveDb();
    try { if (Notification.permission === "granted") new Notification("🎉 Nhóm đã đủ tiền!", { body: "Cả nhóm đã đóng đủ quỹ đi Đà Nẵng. Triển thôi!" }); } catch (e) {}
    bot("🎉 Báo trưởng nhóm: <b>cả nhóm đã đóng đủ tiền</b> để đi Đà Nẵng rồi! Triển thôi! 🏖️", menuChips());
  }
}

/* ---------------- Header & tabs ---------------- */
function refreshHeader() {
  const u = U();
  $("#countdown").textContent = `⏳ Còn ${daysLeft()} ngày · ${monthsLeft()} tháng nữa là đi biển!`;
  $("#btnLogout").hidden = !u;
  if (!u || !P().onboarded) {
    $("#heroTitle").textContent = u && P().name ? `Chào ${P().name}! 👋` : "Xin chào bạn! 👋";
    $("#bar").style.width = "0%";
    $("#progressLabel").textContent = "Trò chuyện với Sóng để lập kế hoạch riêng cho bạn";
    return;
  }
  const fund = computePlan(u).fund, pd = paid(u);
  const pct = Math.min(100, Math.round((pd / fund) * 100));
  $("#heroTitle").textContent = `Chào ${P().name}! 👋`;
  $("#bar").style.width = pct + "%";
  $("#progressLabel").textContent = `Đã góp ${fmt(pd)} / ${fmt(fund)} (${pct}%)`;
}
function refreshAll() { refreshHeader(); renderExplore(); renderProfile(); renderMenu(); renderAdmin(); }

function switchTab(name) {
  document.querySelectorAll(".tab, .panel").forEach((el) => el.classList.remove("active"));
  document.querySelector(`.tab[data-tab="${name}"]`).classList.add("active");
  $("#" + name).classList.add("active");
}
document.querySelectorAll(".tab").forEach((tab) => tab.addEventListener("click", () => switchTab(tab.dataset.tab)));

$("#composer").addEventListener("submit", (e) => {
  e.preventDefault();
  const v = $("#input").value;
  $("#input").value = "";
  handle(v);
});
$("#mascot").addEventListener("click", wave);
$("#btnLogout").addEventListener("click", logout);

/* ---------------- Đăng nhập / đăng ký ---------------- */
let authMode = "login";
$("#authMascot").innerHTML = $("#mascot").innerHTML.replace(/bodyGrad/g, "bodyGrad2");
document.querySelectorAll(".auth-tab").forEach((b) =>
  b.addEventListener("click", () => {
    authMode = b.dataset.mode;
    document.querySelectorAll(".auth-tab").forEach((x) => x.classList.toggle("active", x === b));
    $("#authPass2").hidden = authMode !== "signup";
    $("#authAdminRow").hidden = authMode !== "signup";
    $("#authSubmit").textContent = authMode === "signup" ? "Tạo tài khoản" : "Đăng nhập";
    $("#authError").textContent = "";
  })
);
$("#authForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const user = $("#authUser").value.trim().toLowerCase();
  const pass = $("#authPass").value;
  const err = (m) => ($("#authError").textContent = m);
  if (!/^[a-z0-9._-]{3,20}$/.test(user)) return err("Tên đăng nhập 3–20 ký tự, chỉ chữ không dấu, số, . _ -");
  if (pass.length < 4) return err("Mật khẩu ít nhất 4 ký tự");
  const h = await hashPass(user, pass);
  if (cloud && !cloudReady && !db.users[user]) return err("Đang tải dữ liệu nhóm, chờ vài giây rồi bấm lại nhé");
  if (authMode === "signup") {
    if (db.users[user]) return err("Tên đăng nhập đã có người dùng");
    if (pass !== $("#authPass2").value) return err("Hai mật khẩu chưa khớp");
    db.users[user] = { pass: h, role: $("#authAdmin").checked ? "admin" : "member", createdAt: new Date().toISOString(), profile: {}, plan: {}, contributions: [] };
  } else {
    if (!db.users[user] || db.users[user].pass !== h) return err("Sai tên đăng nhập hoặc mật khẩu");
  }
  db.session = user;
  saveDb();
  $("#authForm").reset();
  enterApp();
});

function logout() {
  db.session = null;
  saveDb();
  flow = null;
  msgs.innerHTML = "";
  setChips([]);
  $("#auth").hidden = false;
  document.querySelector('.auth-tab[data-mode="login"]').click();
  refreshAll();
}

function enterApp() {
  $("#auth").hidden = true;
  msgs.innerHTML = "";
  switchTab("chat");
  const p = P();
  if (p.onboarded && (!p.occupation || !p.freq || !p.travel || !OCCUPATION[p.occupation])) { p.onboarded = false; saveDb(); } // tài khoản cũ: hỏi bổ sung
  refreshAll();
  wave();
  if (!p.onboarded) {
    if (!p.name) {
      bot("Xin chào! 👋 Mình là <b>Sóng</b> 🌊. Hỏi bạn vài câu rồi mình lập kế hoạch riêng nha!");
    }
    return ask(nextStep());
  }
  greet();
  maybeNotify();
}

/* ---------------- Khởi động ---------------- */
for (const u of Object.values(db.users)) {
  const p = u.profile || {};
  if (p.onboarded && (!OCCUPATION[p.occupation] || !p.freq || !p.travel)) p.onboarded = false;
}
saveDb();
if (U()) enterApp();
else { $("#auth").hidden = false; refreshAll(); }
// mở thẳng một tab bằng đường dẫn, ví dụ index.html#menu
if (U() && location.hash && document.querySelector(`.tab[data-tab="${location.hash.slice(1)}"]`)) switchTab(location.hash.slice(1));
