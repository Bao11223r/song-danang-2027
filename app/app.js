/* =========================================================
   Sóng – trợ lý AI cá nhân để dành tiền đi Đà Nẵng
   Hồ sơ mã hóa trên thiết bị.
   ========================================================= */

const $ = (s) => document.querySelector(s);

const currencyFormat = new Intl.NumberFormat("vi-VN");
const itineraryDate = new Intl.DateTimeFormat("vi-VN", {weekday:"long", day:"numeric", month:"numeric"});
const fmt = n => currencyFormat.format(Math.round(n)) + "đ";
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
function cloudStatus(text) { $("#cloudStatus").textContent = text; }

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
const paid = (u) => sum(u.contributions);
const remaining = (u) => Math.max(0, computePlan(u).fund - paid(u));
function fundStage(contributed, total) {
  if (contributed >= total) return "complete";
  if (contributed === 0) return "starting";
  return contributed * 3 >= total * 2 ? "near" : "building";
}
function monthsLeft() {
  const n = new Date(), d = new Date(TRIP.departureDate);
  return Math.max(1, (d.getFullYear() - n.getFullYear()) * 12 + d.getMonth() - n.getMonth());
}
const daysLeft = () => Math.max(0, Math.ceil((new Date(TRIP.departureDate) - new Date()) / 86400000));

/* Số tháng góp: mỗi người tự chọn góp xong trong bao nhiêu tháng (mặc định: đến trước ngày đi) */
function monthlyDates(u, cap) {
  const p = u.profile, start = new Date(u.createdAt), dep = new Date(TRIP.departureDate), pd = p.payday || TRIP.reminderDay;
  const dates = [new Date(start.getFullYear(), start.getMonth(), start.getDate())];
  for (let d = new Date(start.getFullYear(), start.getMonth() + 1, pd); d < dep && (!cap || dates.length < cap); d = new Date(d.getFullYear(), d.getMonth() + 1, pd)) dates.push(d);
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
  const end = new Date(TRIP.departureDate);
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
function schedule(u) {
  const fund = computePlan(u).fund;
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
  else if (!unit && num < 10000) num *= 1000;
  return Math.round(num);
}

/* ---------------- Ảnh riêng từng mục + video TikTok ---------------- */
const nameOf = (key) => {
  if (key.startsWith("stay_")) return STAY_TIERS[key.slice(5)].name;
  const it = CATALOG.find((x) => x.id === key);
  return it ? it.name : key;
};
const tiktokUrl = (key) => "https://www.tiktok.com/search?q=" + encodeURIComponent(TIKTOK_Q[key] || nameOf(key).replace(/\(.*?\)/g, "") + " Đà Nẵng");
const fileUrl = (f, w = 640) => /^media\//.test(f) ? f : `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}?width=${w}`;
const TT_RE = /^https:\/\/((www|m|vm|vt)\.)?tiktok\.com\/\S+$/i;
// Link TikTok review của một mục: link người dùng tự gán > video có sẵn > trang tìm kiếm
const userTiktok = (key) => {
  const link = U()?.tiktok?.[key];
  return typeof link === "string" && TT_RE.test(link) ? link : "";
};
const videoOf = (key) => userTiktok(key) || TIKTOK_VIDEO[key] || "";
const reviewUrl = (key) => videoOf(key) || tiktokUrl(key);
// Ảnh bìa video TikTok (oEmbed công khai của TikTok), nhớ trong phiên để khỏi tải lại
function validTikTokCover(cover) {
  try {
    const image = new URL(cover?.src);
    return image.protocol === "https:" && !image.username && !image.password
      && /(?:^|\.)(tiktokcdn(?:-us|-eu)?\.com|tiktokv\.com|byteoversea\.com|ibytedtos\.com)$/i.test(image.hostname);
  } catch { return false; }
}
async function fetchTikTokThumb(url) {
  const key = "tt.cover." + url;
  try {
    const cover = JSON.parse(sessionStorage.getItem(key));
    if (validTikTokCover(cover)) return cover;
  } catch {}
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch("https://www.tiktok.com/oembed?url=" + encodeURIComponent(url), {
      credentials: "omit", signal: controller.signal,
    });
    if (!response.ok) throw Error("Không lấy được ảnh bìa TikTok.");
    const video = await response.json();
    const cover = {src: video.thumbnail_url, author: String(video.author_name || "").slice(0, 60)};
    if (!validTikTokCover(cover)) throw Error("TikTok chưa có ảnh bìa hợp lệ.");
    try { sessionStorage.setItem(key, JSON.stringify(cover)); } catch {}
    return cover;
  } finally { clearTimeout(timeout); }
}
const photoLookups = new Map();
function sharedPhotoLookup(key, lookup) {
  if (!photoLookups.has(key)) {
    const result = lookup().finally(() => photoLookups.delete(key));
    photoLookups.set(key, result);
  }
  return photoLookups.get(key);
}
const tiktokThumb = url => sharedPhotoLookup("tiktok:" + url, () => fetchTikTokThumb(url));

const pendingPhotos = new WeakMap();
const photoObserver = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
  for (const entry of entries) {
    const box = entry.target;
    if (!entry.isIntersecting) continue;
    photoObserver.unobserve(box);
    const start = pendingPhotos.get(box);
    pendingPhotos.delete(box);
    if (box.isConnected) start?.();
  }
}, { rootMargin: "160px" }) : null;
function replaceImageMarkup(root, html, keepPhotos = false) {
  const oldPhotos = root.querySelectorAll("[data-img]");
  if (!keepPhotos) {
    for (const box of oldPhotos) {
      photoObserver?.unobserve(box);
      pendingPhotos.delete(box);
    }
    root.innerHTML = html;
    return;
  }
  const photosByKey = new Map();
  for (const box of oldPhotos) {
    const key = box.dataset.img;
    if (!photosByKey.has(key)) photosByKey.set(key, []);
    photosByKey.get(key).push(box);
  }
  const template = document.createElement("template");
  template.innerHTML = html;
  for (const placeholder of template.content.querySelectorAll("[data-img]")) {
    const previous = photosByKey.get(placeholder.dataset.img)?.shift();
    if (previous) placeholder.replaceWith(previous);
  }
  for (const unused of photosByKey.values()) for (const box of unused) {
    photoObserver?.unobserve(box);
    pendingPhotos.delete(box);
  }
  root.replaceChildren(template.content);
}
function hydrateImages(root) {
  for (const box of root.querySelectorAll("[data-img]")) {
    const key = box.dataset.img;
    const video = videoOf(key), media = MEDIA[key];
    const sig = (media ? "m" : "") + video;
    if (box.dataset.done === sig) continue;
    box.dataset.done = sig;
    const current = () => box.isConnected && box.dataset.done === sig;
    const small = box.classList.contains("thumb");
    const tt = small ? "" : `<a class="tt-btn" href="${esc(reviewUrl(key))}" target="_blank" rel="noopener">🎬 TikTok</a>`;
    box.innerHTML = `<i class="img-skel"></i>${tt}`;
    const show = (src, alt, next, credit) => {
      if (!current()) return;
      const img = new Image();
      img.alt = alt;
      img.decoding = "async";
      img.onload = () => {
        if (!current()) return;
        box.querySelector(".img-skel")?.replaceWith(img);
        if (!small && credit) {
          const note = document.createElement("a");
          note.className = "img-note photo-source";
          note.href = credit.url;
          note.target = "_blank";
          note.rel = "noopener noreferrer";
          note.textContent = credit.label;
          box.append(note);
        }
      };
      img.onerror = () => { if (current()) next(); };
      img.src = src;
    };
    const noPhoto = () => {
      if (current()) box.querySelector(".img-skel")?.replaceWith(
        Object.assign(document.createElement("div"), {
          className:"no-photo", textContent:small ? "📷" : video ? "Ảnh bìa video chưa khả dụng" : "Chưa có ảnh thật"
        })
      );
    };
    const fromVideo = (next) => {
      if (!current()) return;
      if (!video) return next();
      tiktokThumb(video).then(cover => show(cover.src, "Ảnh bìa video về " + nameOf(key), next, {
        url: video, label: cover.author ? "TikTok · " + cover.author : "Ảnh bìa TikTok",
      })).catch(next);
    };
    const fromMedia = next => media
      ? show(fileUrl(media[0], small ? 200 : 640), media[1] || nameOf(key), next, media[2])
      : next();
    const start = () => {
      if (userTiktok(key)) fromVideo(() => fromMedia(noPhoto));
      else fromMedia(() => fromVideo(noPhoto));
    };
    if (photoObserver) {
      pendingPhotos.set(box, start);
      photoObserver.observe(box);
    } else start();
  }
}
function reviewRow(key) {
  const own = userTiktok(key);
  return `<div class="review-row" data-review="${key}">
    <a class="review-link" href="${esc(reviewUrl(key))}" target="_blank" rel="noopener">🎬 ${own ? "Review bạn đã gán" : TIKTOK_VIDEO[key] ? "Xem review TikTok" : "Tìm review trên TikTok"}</a>
    <button type="button" class="review-set" data-act="edit">${own ? "✏️ Đổi link" : "🔗 Gán link review"}</button>
    ${own ? `<button type="button" class="review-set" data-act="clear">✖️ Bỏ</button>` : ""}
    <form class="review-form" hidden novalidate><input type="url" inputmode="url" placeholder="Dán link video TikTok, ví dụ https://www.tiktok.com/@ten/video/..." value="${esc(own)}" /><button type="submit">Lưu</button><small></small></form>
  </div>`;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest(".review-set");
  if (!b || !U()) return;
  const row = b.closest("[data-review]"), key = row.dataset.review;
  if (b.dataset.act === "clear") { delete U().tiktok[key]; saveDb(); refreshPanels("menu", "explore"); return; }
  const f = row.querySelector(".review-form");
  f.hidden = !f.hidden;
  if (!f.hidden) f.querySelector("input").focus();
});
document.addEventListener("submit", (e) => {
  const f = e.target.closest(".review-form");
  if (!f) return;
  e.preventDefault();
  const key = f.closest("[data-review]").dataset.review, v = f.querySelector("input").value.trim();
  if (!TT_RE.test(v)) { f.querySelector("small").textContent = "Link cần bắt đầu bằng https://www.tiktok.com/ hoặc https://vt.tiktok.com/"; return; }
  (U().tiktok ||= {})[key] = v.slice(0, 300);
  saveDb(); refreshPanels("menu", "explore");
});

/* ---------------- Chat UI ---------------- */
const msgs = $("#messages");
const chipsEl = $("#chips");
let chatScrollFrame = 0;
function scrollChatToEnd() {
  if (chatScrollFrame || !$("#chat").classList.contains("active")) return;
  chatScrollFrame = requestAnimationFrame(() => {
    chatScrollFrame = 0;
    if ($("#chat").classList.contains("active")) msgs.scrollTop = msgs.scrollHeight;
  });
}

function addMsg(html, who) {
  const row = document.createElement("div");
  row.className = "msg " + who;
  row.innerHTML = (who === "bot" ? '<img class="mini-avatar" src="media/song-mini.webp" width="36" height="36" alt="Sóng">' : "") + `<div class="bubble">${html}</div>`;
  msgs.appendChild(row);
  scrollChatToEnd();
  return row;
}
function bot(html, chips) {
  const row = addMsg(html, "bot");
  hydrateImages(row);
  if (chips !== undefined) setChips(chips);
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
  chipsEl.scrollLeft = 0;
}
const opts = (obj) => Object.entries(obj).map(([value, v]) => ({ label: typeof v === "string" ? v : v.label, value: "__" + value }));

function menuChips() {
  const u = U();
  if (!u || !P().onboarded) return [];
  const d = dueNow(u), left = remaining(u);
  return [
    ...(typeof Talk === "undefined" ? [] : [Talk.tripChip()]),
    ...(left === 0 ? [{ label: "📜 Lịch sử góp", value: "__contribution_history" }] : []),
    ...(d > 0 ? [{ label: `💸 Góp ${fmt(d)}`, value: `góp ${d}` }] : []),
    ...(left > 0 ? [{ label: "✍️ Ghi số tiền khác", value: "__other_amount" }] : []),
    { label: "📊 Tiến độ", value: "còn thiếu bao nhiêu" },
    { label: "💬 Đã góp tháng này?", value: "Tháng này mình đã góp bao nhiêu?" },
    { label: "🧾 Chi phí", value: "chi phí" },
    { label: "📅 Lịch góp", value: "lịch đóng" },
    ...(left > 0 ? [{ label: "📈 Dự báo", value: "dự báo tiến độ" }] : []),
    ...(left > 0 ? [{ label: "🔁 Điều chỉnh kỳ đóng", value: "Tháng này đóng ít, tháng sau bù được không?" }] : []),
    { label: "✏️ Sửa thông tin", value: "__edit" },
    { label: "💬 Tâm sự", value: "__talk" },
    { label: "❓ Sóng làm được gì", value: "__help" },
  ];
}

/* ---------------- Linh vật ---------------- */
function mascotDo(action) {
  $("#mascot").dispatchEvent(new CustomEvent("song-animate", {detail:action}));
}
const wave = () => mascotDo("wave");
const jump = () => mascotDo("jump");

/* ---------------- Hội thoại ---------------- */
function handle(raw, label) {
  const text = String(raw).trim();
  if (!text || !U()) return;
  addMsg(esc(label || text), "user");
  setChips([]);
  if (confirmProposal(normalized(text))) return;
  if (P().onboarded && !text.startsWith("__") && !flow && text.length>3) {
    remember(U(),text);
    saveDb();
    refreshPanels("overview");
  }
  route(text);
}

const STEPS = ["name", "age", "occupation", "sources", "income", "freq", "payday", "gender", "styles", "budget", "travel", "carrier", "room", "transport", "bana", "gear", "shopping", "months"];

function helpText() {
  return "Sóng giúp được mấy việc này nè:<br>• <b>Ghi tiền góp</b>: gõ “góp 200k”<br>• <b>Xem tiến độ</b>: “còn thiếu bao nhiêu?” hoặc “tháng này mình đã góp bao nhiêu?”<br>• <b>Có kịp đủ quỹ không</b>: “liệu mình có kịp không?”<br>• <b>Chi phí chuyến đi</b>: “chi phí”<br>• <b>Lịch góp</b>, <b>thời khóa biểu</b>, <b>điểm check-in</b><br>• <b>Hỏi giá</b>: “mì Quảng bao nhiêu?”, “Bà Nà bao nhiêu?”<br>• <b>Tháng này góp thiếu</b>: “tháng này chỉ góp được 300k”<br>• <b>Nhắc lịch</b>: “liên kết lịch”<br>• <b>Tâm sự, tán gẫu</b>: “mình buồn quá”, “kể chuyện cười”, “kể chuyện Đà Nẵng”, “làm thơ đi”<br>• <b>Sửa thông tin đã khai</b>: “sửa thông tin”, “đổi phương tiện”, “góp trong 3 tháng”, hoặc “làm lại từ đầu”";
}
const greetRe = /^(hi|hello|chào|chao|xin chào|alo|hế lô|hey|yo)(?=$|[\s!.,?])/;
// Hỏi giá một món, địa điểm có trong cẩm nang
function priceLookup(text) {
  const t = " " + normalized(text).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ") + " ";
  if (!/bao nhieu|\bgia\b|may tien|het bao|ton bao|\bve\b/.test(t)) return false;
  const short = (name) => normalized(name.split(/\s[–(&\-:]|\s\(/)[0]).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  const hit = CATALOG.find((it) => { const k = short(it.name); return k.length >= 4 && t.includes(" " + k + " "); })
    || CATALOG.find((it) => { const k = short(it.name).split(" ").slice(0, 2).join(" "); return k.length >= 5 && t.includes(" " + k + " "); });
  if (!hit) return false;
  const q = U().plan[hit.id] || 0;
  bot(`${hit.emoji} <b>${esc(hit.name)}</b>: ${hit.price ? `khoảng <b>${fmt(hit.price)}</b>/${esc(hit.unit)}` : "miễn phí"}.` +
    (hit.desc ? `<br><span class="hint">${esc(hit.desc)}</span>` : "") +
    `<br>${q ? `Đã có trong kế hoạch của bạn${q > 1 ? ` (× ${q})` : ""}.` : "Chưa có trong kế hoạch của bạn, thêm ở tab <b>Kế hoạch</b> nếu muốn."}`, menuChips());
  return true;
}
function route(text) {
  const t = text.toLowerCase();
  if (typeof Talk !== "undefined" && Talk.crisis(text)) return;
  if (flow && STEPS.includes(flow)) return answer(flow, text, t);
  if (P().onboarded) {
    const monthly = isMonthlyContributionQuestion(text);
    const intent = monthly ? null : contributionQuestion(text);
    if (monthly || intent) {
      flow = null;
      if (monthly) return showMonthlyContributions(U());
      if (intent === "history") return contributionHistory();
      if (intent === "schedule") return showSchedule();
      return progress();
    }
  }
  if (flow === "amount") {
    flow = null;
    if (/^(__no|huỷ|hủy|không|ko|thôi|bỏ qua|để sau)/.test(t)) return bot("Ok, lúc nào góp thì nhắn mình nha 😉", menuChips());
    const a = parseAmount(t);
    if (a > 0 && !/-\s*\d/.test(t)) return confirmPay(a);
    flow = "amount";
    return bot("Mình chưa đọc được số tiền 😅 Gõ kiểu <b>500k</b>, <b>1tr2</b> hoặc <b>800.000</b> nha.", [{ label: "Thôi, để sau", value: "__no" }]);
  }
  if (flow === "pickAmount") {
    flow = null;
    const a = parseAmount(t);
    if (/^\d+$/.test(t) && a > 0) return confirmPay(+t);
  }
  if (flow === "confirmPay") {
    flow = null;
    if (/^(__yes|đúng|đúng rồi|ok|có|yes|ừ|uh|chuẩn|đồng ý|xác nhận)$/.test(t)) return doPay();
    if (/^(__no|huỷ|hủy|không|ko|thôi|sai)/.test(t)) return bot("Ok, mình chưa ghi gì cả. Muốn ghi số khác thì gõ “góp 200k” nha.", menuChips());
  }
  if (!P().onboarded) return ask(nextStep());

  if (flow==="shift" && !/^\s*\d/.test(t)) flow=null;
  {
    const jm = text.match(/(?:vào|vao|tham gia|join)\s*nhóm\s*:?\s*([A-Za-z0-9]{6})\b/i);
    if (jm) { bot("Đang vào nhóm…"); Team.join(jm[1]).then((r) => bot(Team.joinText(r), menuChips())).catch((e) => bot(esc(e.message), menuChips())); return; }
  }
  if (t === "__edit" || /(sửa|cập nhật|thay đổi|chỉnh|đổi) (lại )?(thông tin|câu trả lời|hồ sơ)|khai lại|sửa lại|nhập lại/.test(t)) return editMenu();
  if (t.startsWith("__edit:")) return startEdit(t.slice(7));
  if (t === "__cancel_edit") return bot("Ok, giữ nguyên thông tin nha 👍", menuChips());
  {
    const direct = [["travel", /đổi (phương tiện|hãng bay|sang (máy bay|xe khách|tàu|limo))/], ["income", /đổi thu nhập|thu nhập (mới|thay đổi)|tăng lương|giảm lương/], ["freq", /đổi (nhịp|kiểu) góp|góp theo (ngày|tuần|tháng) (thay|đi)/], ["room", /đổi (số người|phòng)/], ["bana", /(không|bỏ|thêm|có) đi bà nà/], ["budget", /đổi (mức chi|khách sạn|mức chi tiêu)/], ["months", /(đổi|rút ngắn|kéo dài) thời gian góp|góp (xong )?sớm|đóng (xong )?sớm|số tháng góp|góp trong bao (lâu|nhiêu tháng)/]];
    const mm = t.match(/(góp|đóng)( xong| đủ)? trong (\d+) tháng/);
    if (mm) {
      const n = +mm[3], mx = maxMonths(U());
      if (n >= 1 && n <= mx) return propose(`Đổi thành góp xong trong <b>${n} tháng</b> nhé? Lịch góp sẽ được chia lại.`, () => {
        const u = U(), before = schedule(u)[0].amount;
        P().months = n; delete u.shifts; saveDb(); refreshAll();
        bot(`Đã chia lại lịch ✅ Góp ${schedule(u).length} kỳ, xong trước <b>${schedule(u).slice(-1)[0].date.toLocaleDateString("vi-VN")}</b>, mỗi ${FREQ_OPTIONS[freqOf(u)].unit} khoảng <b>${fmt(schedule(u)[0].amount)}</b> (trước là ${fmt(before)}).` + affordText(u), menuChips());
      });
      return bot(`Chuyến đi gần quá nên chỉ góp được tối đa ${mx} tháng thôi nha.`, menuChips());
    }
    const hit = direct.find(([, re]) => re.test(t));
    if (hit) return startEdit(hit[0] === "income" ? "work" : hit[0]);
  }
  if (typeof Talk !== "undefined" && Talk.early(text)) return;
  if (understand(text)) return;
  if (t === "__help" || /giúp gì|làm được gì|hướng dẫn|^help$|trợ giúp/.test(t)) return bot(helpText(), menuChips());
  if (t === "__other_amount") { flow = "amount"; return bot("Bạn vừa góp bao nhiêu? Gõ kiểu <b>500k</b>, <b>1tr2</b> hoặc <b>800.000</b> nha.", [{ label: "Thôi, để sau", value: "__no" }]); }
  if (t === "__ics" || /liên kết lịch|lịch iphone|app lịch|thêm vào lịch|đặt lịch|lịch điện thoại/.test(t)) return downloadIcs();
  if (t === "__csv" || /tải lịch|excel|tải về/.test(t)) return downloadCsv();
  if (t === "__notify" || t === "__settings") return switchTab("settings");
  if (t === "__group") { switchTab("admin"); return typeof Team !== "undefined" && Team.load(); }
  if (t === "__redo") return confirmRedo();
  if (/đăng xuất|logout/.test(t)) return bot("Bạn bấm <b>⚙️ Cài đặt</b> ở góc trên → <b>Đăng xuất</b> nhé.", [{ label: "⚙️ Mở Cài đặt", value: "__settings" }]);
  if (/hoàn tác|undo|nhập nhầm|góp nhầm|ghi nhầm/.test(t)) return undoLast();
  if (/(giá|vé|bao nhiêu|hãng|nhà xe).*(máy bay|bay|xe khách|nhà xe|limo|cabin|tàu)|(hãng bay|hãng nào|nhà xe nào|tàu hỏa)/.test(t)) return fareAnswer(text);
  {
    const m = t.match(/(quà|đặc sản|mua sắm|quần áo|đồ đi biển|đồ bơi)[^\d]*([\d.,]+\s*(k|tr|triệu|nghìn|ngàn|củ)?\s*\d*)/);
    if (m) {
      const a = /^0+$/.test(m[2].trim()) ? 0 : parseAmount(m[2]);
      const key = /quà|đặc sản|mua sắm/.test(m[1]) ? "shopAmt" : "gearAmt";
      const label = key === "shopAmt" ? "quà, mua sắm" : "quần áo, đồ đi biển";
      return propose(`Đổi khoản <b>${label}</b> thành <b>${fmt(a)}</b> nhé? Tổng chi phí cả chuyến sẽ được tính lại.`, () => {
        P()[key] = a; saveDb(); refreshAll();
        const pl = computePlan(U());
        bot(`Đã cập nhật ✅ Tự chi giờ là <b>${fmt(pl.personalTotal)}</b>, tổng cả chuyến <b>${fmt(pl.fund + pl.personalTotal)}</b>.`, menuChips());
      });
    }
  }
  if (priceLookup(text)) return;
  if (/check.?in|chụp ảnh|sống ảo/.test(t)) { menuFilter = "photo"; refreshPanels("menu"); switchTab("menu"); return bot("Mình mở mục <b>📸 Điểm check-in</b> rồi nè. Mỗi điểm có gợi ý góc chụp ảnh nhóm.", menuChips()); }
  if (/thời khóa biểu|lịch trình|lịch chơi|lịch đi chơi|chỉnh kế hoạch|sửa kế hoạch/.test(t)) { switchTab("explore"); return bot("Mình mở tab <b>Kế hoạch</b> rồi nè 🗓️ Ở đó có lịch từng ngày: mấy giờ, đi đâu, làm gì, tốn bao nhiêu. Bạn thêm bớt mục ngay trong tab đó.", menuChips()); }
  if (/ăn gì|món gì|đặc sản|món ăn|uống gì|chơi gì|đi đâu|địa điểm|nên đi|hợp mùa|thời tiết/.test(t) && typeof seasonAdvice === "function") return seasonAdvice(t);
  if (/menu|cẩm nang|món ăn|ăn gì|đặc sản|địa điểm|chơi gì|đi đâu|quán/.test(t)) { switchTab("menu"); return bot("Mình mở <b>Menu Đà Nẵng</b> rồi nè 📖 Có ảnh và giá từng món, từng địa điểm, từng khách sạn.", menuChips()); }
  if (/lịch đóng|lịch góp|chia lịch|kỳ tới|kỳ sau|hạn góp|hạn đóng|mỗi tuần góp|mỗi tháng góp|mỗi ngày góp/.test(t)) return showSchedule();
  if (/đổi sở thích|đổi phong cách|đổi kiểu chơi/.test(t)) return startEdit("styles");
  if (/khảo sát|làm lại|trả lời lại|bắt đầu lại|từ đầu/.test(t)) return confirmRedo();
  if (/lịch sử|các lần góp|đã góp những/.test(t)) return contributionHistory();
  if (/còn thiếu|còn lại|còn bao nhiêu|tiến độ|đã góp bao nhiêu|được bao nhiêu rồi/.test(t)) return progress();
  if (/chi phí|dự toán|ngân sách|tổng tiền|tổng chi|hết bao nhiêu|tốn bao nhiêu|cần bao nhiêu|bao nhiêu tiền/.test(t)) return showPlan();
  if (/nhắc|thông báo/.test(t)) return reminderInfo();
  if (/thời tiết|mưa|nắng|nhiệt độ|mặc gì|bão/.test(t)) return bot("Mình chưa xem được dự báo thời tiết thật. Thường thì mùa hè ở Đà Nẵng nắng nóng, ít mưa, hợp tắm biển. Mùa mưa bão rơi vào khoảng tháng 9 đến tháng 12. Gần ngày đi bạn xem dự báo trên điện thoại cho chắc nha ☀️", menuChips());

  if (/-\s*\d/.test(t)) return bot("Số tiền góp cần là số dương nha. Ghi nhầm khoản trước thì gõ “hoàn tác”.", menuChips());
  const amt = parseAmount(t);
  const looksLikeMoney = /^\s*[\d.,]+\s*(k|tr|triệu|nghìn|ngàn|củ|đ)?\s*\d*\s*$/.test(t);
  const payWord = /góp|đóng|nộp|chuyển|bỏ ống|bỏ heo|để dành|tiết kiệm được/.test(t);
  if (amt > 0 && (payWord || looksLikeMoney)) {
    const hasUnit = /\d\s*(k|tr|triệu|nghìn|ngàn|củ|đ|vnd|vnđ)|\d{4,}|\d{1,3}([.,]\d{3})+/.test(t);
    if (!hasUnit && amt < 50000) {
      const raw = amt / 1000;
      flow = "pickAmount";
      return bot(`Ý bạn là <b>${fmt(raw * 1000)}</b> hay <b>${fmt(raw * 1e6)}</b>?`, [{ label: fmt(raw * 1000), value: String(raw * 1000) }, { label: fmt(raw * 1e6), value: String(raw * 1e6) }]);
    }
    return confirmPay(amt);
  }
  if (payWord) { flow = "amount"; return bot("Bạn vừa góp bao nhiêu? Gõ kiểu <b>500k</b> hoặc <b>1tr2</b> nha 💸", [{ label: "Thôi, để sau", value: "__no" }]); }
  if (greetRe.test(t)) return greet();
  if (/cảm ơn|cám ơn|thanks|thank|tks/.test(t)) return bot("Không có gì nha! Cần gì cứ nhắn Sóng 💙", menuChips());
  if (/^(ok|oke|okay|ừ|uh|ờ|vâng|dạ|được|hihi|haha)\W*$/.test(t)) return bot("Okie! Cần gì thì nhắn mình nha 😊", menuChips());
  if (typeof Talk !== "undefined" && Talk.reply(text)) return;
  return classifyQuestion(text);
}

/* ---------------- Sửa thông tin đã khai ---------------- */
// Mỗi nhóm: các trường bị xoá để hỏi lại, và có cần lập lại danh sách hoạt động không
const EDIT_GROUPS = {
  name: { label: "👤 Tên gọi", fields: { name: null } },
  age: { label: "🎂 Tuổi", fields: { age: null } },
  work: { label: "💼 Công việc, thu nhập", fields: { occupation: null, sources: null, income: null, payday: null } },
  freq: { label: "📆 Nhịp góp quỹ", fields: { freq: null, payday: null } },
  months: { label: "⏳ Góp trong bao nhiêu tháng", fields: { months: undefined } },
  styles: { label: "🎒 Kiểu chơi", fields: { styles: null }, replan: true },
  budget: { label: "💰 Mức chi tiêu, khách sạn", fields: { budget: null }, replan: true },
  travel: { label: "✈️ Phương tiện, hãng", fields: { travel: null, carrier: undefined } },
  room: { label: "🛏️ Số người ở chung phòng", fields: { room: null } },
  transport: { label: "🛵 Thuê xe máy", fields: { transport: null } },
  bana: { label: "🚠 Đi Bà Nà hay không", fields: { bana: undefined }, replan: true },
  gear: { label: "👕 Tiền quần áo, đồ biển", fields: { gearAmt: undefined, gear: null, gender: null } },
  shop: { label: "🎁 Tiền mua quà", fields: { shopAmt: undefined, shopping: undefined } },
};
let editing = null; // { before: bản sao hồ sơ, fundBefore, perBefore, replan }
function profileSummary(p) {
  const tv = TRAVEL_OPTIONS[p.travel];
  const carrier = p.travel === "plane" ? ((CARRIERS.plane.find((c) => c.id === p.carrier) || {}).name || "chưa chọn hãng") : "";
  const pl = computePlan(U());
  const rows = [
    ["Tên", esc(p.name || "")], ["Tuổi", p.age || ""],
    ["Công việc", p.occupation === "student" ? "Sinh viên" : "Đã đi làm"], ["Thu nhập", p.income ? fmt(p.income) + "/tháng" : ""],
    ["Nhịp góp", FREQ_OPTIONS[p.freq] ? FREQ_OPTIONS[p.freq].label : ""],
    ["Góp xong", `trong ${planMonths(U())} tháng (trước ${planEnd(U()).toLocaleDateString("vi-VN")})`],
    ["Mức chi tiêu", BUDGET_OPTIONS[p.budget] ? BUDGET_OPTIONS[p.budget].label : ""],
    ["Đi lại", tv ? tv.label.replace(" (khứ hồi)", "") + (carrier ? " · " + carrier : "") : ""],
    ["Ở phòng", p.room ? p.room + " người" : ""], ["Bà Nà", p.bana ? "Có" : "Không"],
    ["Quần áo, đồ biển", fmt(pl.personal[0].amount)], ["Quà", fmt(pl.personal[1].amount)],
  ];
  return `<div class="fare"><table>${rows.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join("")}</table></div>`;
}
function editMenu() {
  const p = P();
  bot(`✏️ <b>Thông tin bạn đã khai</b>${profileSummary(p)}Bạn muốn sửa mục nào? Sóng chỉ hỏi lại mục đó rồi tính lại chi phí và lịch góp. Tiền đã góp vẫn giữ nguyên.`,
    [...Object.entries(EDIT_GROUPS).map(([k, g]) => ({ label: g.label, value: "__edit:" + k })),
      { label: "🔄 Làm lại từ đầu", value: "__redo" }, { label: "✖️ Thôi", value: "__cancel_edit" }]);
}
function startEdit(key) {
  const g = EDIT_GROUPS[key];
  if (!g) return editMenu();
  const u = U(), p = P();
  editing = { before: JSON.parse(JSON.stringify(p)), fundBefore: computePlan(u).fund, perBefore: schedule(u)[0].amount, replan: !!g.replan, key };
  for (const [f, v] of Object.entries(g.fields)) { if (v === undefined) delete p[f]; else p[f] = v; }
  saveDb();
  bot(`Okie, mình hỏi lại phần <b>${g.label.replace(/^\S+\s/, "")}</b> nha. Đổi ý thì gõ “thôi” để giữ như cũ.`);
  ask(nextStep());
}
function cancelEdit() {
  const u = U();
  u.profile = editing.before; editing = null; flow = null;
  saveDb(); refreshAll();
  bot("Ok, mình giữ nguyên thông tin cũ nha 👍", menuChips());
}
function finishEdit() {
  const u = U(), ed = editing;
  editing = null; flow = null;
  const p = u.profile;
  if (ed.replan) { u.plan = autoPlan(p); if (p.noSeafood) avoidSeafood(u.plan); }
  delete u.shifts;
  saveDb(); refreshAll();
  const fund = computePlan(u).fund, per = schedule(u)[0].amount, unit = FREQ_OPTIONS[freqOf(u)].unit;
  const diff = fund - ed.fundBefore;
  bot(`Đã cập nhật ✅` +
    `<br>Tổng đóng quỹ: ${fmt(ed.fundBefore)} → <b>${fmt(fund)}</b> ${diff ? `(${diff > 0 ? "tăng" : "giảm"} ${fmt(Math.abs(diff))})` : "(không đổi)"}` +
    `<br>Mỗi ${unit} góp: <b>${fmt(per)}</b>${ed.perBefore !== per ? ` (trước là ${fmt(ed.perBefore)})` : ""}` +
    (ed.replan ? `<br><span class="hint">Sóng đã chọn lại hoạt động theo thông tin mới. Thêm bớt ở tab Kế hoạch nếu muốn.</span>` : "") +
    affordText(u), [{ label: "✏️ Sửa mục khác", value: "__edit" }, { label: "🧾 Xem chi phí", value: "chi phí" }, ...menuChips().slice(0, 3)]);
}

function confirmRedo() {
  propose("Làm lại khảo sát sẽ lập lại kế hoạch chi phí và lịch góp theo câu trả lời mới. Tiền bạn đã góp vẫn giữ nguyên. Làm lại chứ?", () => redoSurvey());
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
  if (!p.travel || !TRAVEL_OPTIONS[p.travel]) return "travel";
  if (p.travel === "plane" && p.carrier === undefined) return "carrier";
  if (!p.room) return "room";
  if (!p.transport) return "transport";
  if (p.bana === undefined) return "bana";
  if (!Number.isFinite(p.gearAmt) && !p.gear) return "gear";
  if (!Number.isFinite(p.shopAmt) && p.shopping === undefined) return "shopping";
  if (p.months === undefined) return "months";
  return null;
}

const tripMonth = () => new Date(TRIP.departureDate).getMonth() + 1;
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

// Thứ tự câu hỏi thật sự áp dụng cho người này (bỏ câu không liên quan)
function surveySteps(p) {
  return STEPS.filter((x) => !(x === "sources" && p.occupation === "worker") && !(x === "payday" && p.freq && p.freq !== "month") && !(x === "carrier" && p.travel && p.travel !== "plane"));
}
function stepTag(step) {
  if (editing) return "";
  const list = surveySteps(P());
  const i = list.indexOf(step);
  return i < 0 ? "" : `<span class="hint">Câu ${i + 1}/${list.length}</span><br>`;
}
function ask(step, retry) {
  flow = step;
  const p = P();
  const n = p.name ? esc(p.name) : "";
  const q = (html, chips) => bot((retry ? `<span class="hint">${retry}</span><br>` : "") + stepTag(step) + html, chips);
  switch (step) {
    case "name":
      return q("Trước tiên, mình nên gọi bạn là gì? 😊<br><span class=\"hint\">Gõ tên hoặc biệt danh, ví dụ: Bảo.</span>");
    case "age":
      return q(`Rất vui được làm quen, <b>${n}</b>! Bạn bao nhiêu tuổi?<br><span class="hint">Một số vé tham quan có giá theo độ tuổi.</span>`,
        ["18", "20", "22", "25", "30"].map((x) => ({ label: x + " tuổi", value: x })));
    case "occupation":
      return q("Bạn đang đi học hay đã đi làm?<br><span class=\"hint\">Sóng dựa vào đây để chia lịch góp vừa sức.</span>", [
        { label: OCCUPATION.student.label, value: "__student" },
        { label: OCCUPATION.worker.label, value: "__worker" },
      ]);
    case "sources":
      pick = [];
      return q(
        "Tiền tiêu hằng tháng của bạn đến từ đâu? Chọn một hoặc nhiều, rồi bấm <b>Xong</b>." +
          `<div class="pick">${Object.entries(STUDENT_SOURCES).map(([k, v]) => `<button class="toggle" data-id="${k}">${v}</button>`).join("")}</div>`,
        [{ label: "Xong ✅", value: "__done" }]
      );
    case "income":
      return p.occupation === "student"
        ? q("Mỗi tháng bạn có khoảng bao nhiêu tiền để tiêu?<br><span class=\"hint\">Chỉ dùng để xem mức góp có vừa sức không. Gõ số khác cũng được, ví dụ 2tr5.</span>",
            ["1tr", "2tr", "3tr", "4tr", "5tr"].map((x) => ({ label: x, value: x })))
        : q("Thu nhập mỗi tháng của bạn khoảng bao nhiêu?<br><span class=\"hint\">Chỉ dùng để xem mức góp có vừa sức không. Gõ số khác cũng được, ví dụ 12tr.</span>",
            ["6tr", "8tr", "10tr", "15tr", "20tr"].map((x) => ({ label: x, value: x })));
    case "freq": {
      const rec = p.occupation === "student" ? "week" : "month";
      return q(
        "Bạn muốn góp quỹ theo nhịp nào?<br><span class=\"hint\">Chia nhỏ thì mỗi lần góp ít hơn.</span>",
        Object.entries(FREQ_OPTIONS).map(([k, v]) => ({ label: v.label + (k === rec ? " · gợi ý" : ""), value: "__" + k }))
      );
    }
    case "payday":
      return q((p.occupation === "student" ? "Bạn thường nhận tiền vào ngày mấy trong tháng?" : "Bạn nhận lương vào ngày mấy trong tháng?") +
        "<br><span class=\"hint\">Sóng sẽ đặt hạn góp ngay sau ngày đó.</span>",
        [1, 5, 10, 15, 25].map((x) => ({ label: `Ngày ${x}`, value: String(x) })));
    case "gender":
      return q("Để gợi ý đồ đi biển cần chuẩn bị, bạn chọn giúp mình:", [
        { label: "🙋‍♂️ Nam", value: "__male" },
        { label: "🙋‍♀️ Nữ", value: "__female" },
        { label: "🌈 Không muốn nói", value: "__other" },
      ]);
    case "styles":
      pick = [];
      return q(
        "Ở Đà Nẵng bạn thích chơi kiểu nào? Chọn một hoặc nhiều, rồi bấm <b>Xong</b>." +
          `<div class="pick">${Object.entries(STYLE_OPTIONS).map(([k, v]) => `<button class="toggle" data-id="${k}">${v}</button>`).join("")}</div>`,
        [{ label: "Xong ✅", value: "__done" }]
      );
    case "budget": {
      const rec = p.occupation === "student" ? "save" : p.income >= 15000000 ? "comfy" : "normal";
      const st = (k) => fmt(STAY_TIERS[BUDGET_OPTIONS[k].stay].perNight);
      return q(`Bạn muốn chi tiêu ở mức nào?<br><span class="hint">Mức này quyết định khách sạn: tiết kiệm ~${st("save")}, vừa phải ~${st("normal")}, thoải mái ~${st("comfy")} mỗi phòng/đêm.</span>`,
        Object.entries(BUDGET_OPTIONS).map(([k, v]) => ({ label: v.label + (k === rec ? " · gợi ý" : ""), value: "__" + k })));
    }
    case "travel": {
      const rec = p.occupation === "student" || p.budget === "save" ? "bus" : "plane";
      const m = tripMonth();
      return q(`Bạn muốn đi từ Hà Nội vào Đà Nẵng bằng gì?<br><span class="hint">Giá khứ hồi dự trù cho tháng ${m} (${PEAK_MONTHS.includes(m) ? "cao điểm" : "mùa thường"}), đã tra cứu 12/2026.</span>`,
        Object.entries(TRAVEL_OPTIONS).map(([k, v]) => ({ label: v.label.replace(" (khứ hồi)", "") + " ~" + short(k === "plane" ? planeFare(null, m) : v.amount) + (k === rec ? " · gợi ý" : ""), value: "__" + k })));
    }
    case "months": {
      const u = U(), mx = maxMonths(u), fund = fundPreview(u);
      const share = OCCUPATION[p.occupation] ? OCCUPATION[p.occupation].maxShare : 0.2;
      const opts = [...new Set([1, 2, 3, 4, 6, mx].filter((m) => m >= 1 && m <= mx))];
      const per = (m) => Math.ceil(fund / m / 1000) * 1000;
      const ok = opts.find((m) => p.income && per(m) <= p.income * share);
      const endOf = (m) => { const d = contributionDates(u, m).at(-1); return `${d.getMonth() + 1}/${d.getFullYear()}`; };
      const who = p.occupation === "student" ? "tiền bạn có" : "lương";
      return q(`${editing ? "Bạn" : "Câu cuối: bạn"} muốn góp đủ <b>${fmt(fund)}</b> trong bao nhiêu tháng?<br><span class="hint">Không cần góp đều tới tháng đi. Muốn xong sớm thì mỗi tháng góp nhiều hơn.` +
        (p.income ? ` Sóng gợi ý mức không quá ${Math.round(share * 100)}% ${who} mỗi tháng.` : "") + ` Gõ số tháng khác cũng được, tối đa ${mx}.</span>`,
        opts.map((m) => ({ label: `${m === mx ? `Đến ${endOf(m)} (${m} tháng)` : `${m} tháng`} · ~${short(per(m))}/tháng${p.income ? ` (${Math.round(per(m) / p.income * 100)}%)` : ""}${m === ok ? " · gợi ý" : ""}`, value: String(m) })));
    }
    case "carrier": {
      const m = tripMonth();
      return q(`Bạn muốn bay hãng nào?<br><span class="hint">Giá khứ hồi dự trù tháng ${m}, đã gồm thuế phí. Chưa chắc thì chọn “Chưa biết”, Sóng lấy giá trung bình.</span>`,
        [...CARRIERS.plane.map((c) => ({ label: `${c.name} ~${short(planeFare(c.id, m))}`, value: "__" + c.id })), { label: "🤷 Chưa biết", value: "__any" }]);
    }
    case "room":
      return q("Bạn muốn ở chung phòng mấy người?<br><span class=\"hint\">Ở càng đông, tiền phòng mỗi người càng rẻ.</span>", [
        { label: "👫 2 người", value: "__2" },
        { label: "👨‍👩‍👦 3 người", value: "__3" },
        { label: "👨‍👩‍👧‍👦 4 người", value: "__4" },
      ]);
    case "transport":
      return q("Ở Đà Nẵng cả nhóm sẽ thuê xe máy để đi lại 🛵 Bạn chọn cách nào?", opts(TRANSPORT_OPTIONS));
    case "bana":
      return q("Bạn có muốn đi Bà Nà Hills (Cầu Vàng) không?<br><span class=\"hint\">Vé cáp treo khoảng 1 triệu và mất gần trọn một ngày.</span>",
        [{ label: "🚠 Có, muốn đi", value: "__yes" }, { label: "🙅 Không, để tiết kiệm", value: "__no" }]);
    case "gear": {
      const g = GEAR[p.gender] || GEAR.other;
      return q(`Bạn định chi khoảng bao nhiêu cho quần áo, đồ đi biển?<br><span class="hint">Thường gồm: ${g.items}. Gõ số tiền bạn muốn, ví dụ 450k. Không mua thì chọn 0đ. Khoản này bạn tự chi, không góp vào quỹ chung.</span>`,
        [0, 200000, 500000, 1000000].map((x) => ({ label: x ? fmt(x) : "0đ, có đủ rồi", value: String(x) })));
    }
    case "shopping":
      return q(`Bạn định chi bao nhiêu để mua quà, đặc sản mang về? 🎁<br><span class="hint">Gõ số tiền bạn muốn, ví dụ 350k. Không mua thì chọn 0đ.</span>`,
        [0, 200000, 300000, 500000].map((x) => ({ label: x ? fmt(x) : "0đ, không mua", value: String(x) })));
    default:
      return finishSurvey();
  }
}

// Hiểu câu trả lời gõ tay cho các câu hỏi có lựa chọn
const CHOICE_WORDS = {
  occupation: [["worker", /di lam|lam viec|nhan vien|cong ty|worker/], ["student", /sinh vien|\bsv\b|hoc sinh|dang hoc|di hoc|student/]],
  freq: [["day", /ngay/], ["week", /tuan/], ["month", /thang/]],
  gender: [["other", /khong muon|bi mat|khac|other/], ["female", /\bnu\b|con gai|female/], ["male", /\bnam\b|con trai|male/]],
  budget: [["save", /tiet kiem|\bre\b|it tien|save/], ["comfy", /thoai mai|sang|xin|comfy/], ["normal", /vua|binh thuong|trung binh|normal/]],
  travel: [["limo", /limo|cabin/], ["plane", /may bay|\bbay\b|plane/], ["train_berth", /tau.*(giuong|nam|khoang)|giuong mem|khoang 4/], ["train_seat", /tau|ghe mem/], ["bus", /xe khach|giuong nam|\bxe\b|bus/]],
  carrier: [["vna", /vietnam airlines|vna|quoc gia/], ["vj", /vietjet|vj/], ["vu", /vietravel/], ["qh", /bamboo/], ["any", /chua biet|khong biet|sao cung duoc|any/]],
  transport: [["solo", /rieng|mot minh|1 minh|solo/], ["share", /chung|cho nhau|share|2 nguoi/]],
  gear: [["lots", /nhieu|lots/], ["some", /\bit\b|mot chut|vai mon|some/], ["none", /du|co roi|khong can|none/]],
  yesno: [["no", /^(__no|khong|ko|k|thoi|no|bo qua)\b|khong (di|can|mua)/], ["yes", /^(__yes|co|yes|ok|di|muon|dong y|phai)\b/]],
};
const MULTI_WORDS = {
  sources: { parttime: /lam them|part ?time/, parents: /bo me|gia dinh|tro cap|phu huynh/, scholarship: /hoc bong/, other: /khac/ },
  styles: { chill: /chill|nghi|thu gian/, explore: /kham pha|di nhieu/, photo: /chup|song ao|anh/, food: /\ban\b|am thuc|an uong/, party: /quay|dem|bar|party/ },
};
function chooseWord(kind, text) {
  const t = normalized(text).replace(/^__/, "__");
  if (t.startsWith("__") && kind !== "yesno") return t.slice(2);
  for (const [key, re] of CHOICE_WORDS[kind]) if (re.test(t)) return key;
  return null;
}
const RETRY = {
  name: "Mình chưa thấy tên của bạn.",
  age: "Bạn gõ số tuổi giúp mình nha, ví dụ: 21.",
  income: "Mình chưa đọc được số tiền. Gõ kiểu 3tr, 2tr5 hoặc 3.000.000 nha.",
  payday: "Bạn gõ một ngày từ 1 đến 28 nha, ví dụ: 10.",
  pick: "Bạn chạm vào các lựa chọn ở trên rồi bấm Xong nha.",
  choice: "Mình chưa hiểu lựa chọn này. Bạn bấm một nút bên dưới nha.",
};

function answer(step, text, t) {
  if (editing && /^(__cancel_edit|thôi|thoi|hủy|huỷ|huy|giữ như cũ|không sửa nữa)$/i.test(t.trim())) return cancelEdit();
  const p = P();
  let retry = null;
  const multi = (kind) => {
    const nt = normalized(text);
    const typed = Object.entries(MULTI_WORDS[kind]).filter(([, re]) => re.test(nt)).map(([k]) => k);
    if (t !== "__done" && !/^(xong|ok|roi|xong roi)$/.test(nt) && !typed.length) return null;
    msgs.querySelectorAll(".pick").forEach((x) => x.classList.add("done"));
    return [...new Set([...pick, ...typed])];
  };
  if (/\?\s*$/.test(text) && !t.startsWith("__")) {
    bot("Câu hỏi hay đó! Cho mình hỏi nốt vài câu để lập kế hoạch, xong rồi bạn hỏi lại nhé 😊");
    return ask(step);
  }
  switch (step) {
    case "name": {
      const name = cap(text.replace(/^(mình|tôi|tớ|em|anh|chị|tao)?\s*(tên là|tên|là|gọi là)\s*/i, "").replace(/[.!?]+$/, "").trim().slice(0, 30));
      if (!name || /\d{3,}/.test(name)) retry = RETRY.name; else p.name = name;
      break;
    }
    case "age": {
      const a = parseInt((t.match(/\d+/) || [])[0], 10);
      if (!(a >= 10 && a <= 80)) retry = RETRY.age; else p.age = a;
      break;
    }
    case "occupation": {
      const v = chooseWord("occupation", text);
      if (!OCCUPATION[v]) retry = RETRY.choice;
      else {
        p.occupation = v;
        bot(v === "student" ? "Okie, mình sẽ chia lịch góp kiểu sinh viên, mỗi lần một ít 🎓" : "Okie, mình sẽ bám theo ngày nhận lương của bạn 💼");
      }
      break;
    }
    case "sources": {
      const list = multi("sources");
      if (!list) retry = RETRY.pick; else p.sources = list.length ? list : ["other"];
      break;
    }
    case "income": {
      const a = parseAmount(t);
      if (a < 100000 || a > 1e9) retry = RETRY.income; else p.income = a;
      break;
    }
    case "freq": {
      const v = chooseWord("freq", text);
      if (!FREQ_OPTIONS[v]) retry = RETRY.choice; else p.freq = v;
      break;
    }
    case "payday": {
      const d = parseInt((t.match(/\d+/) || [])[0], 10);
      if (!(d >= 1 && d <= 28)) retry = d >= 29 && d <= 31 ? "Tháng 2 không có ngày đó, bạn chọn từ 1 đến 28 nha." : RETRY.payday; else p.payday = d;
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
      const v = chooseWord("travel", text);
      if (!TRAVEL_OPTIONS[v]) retry = RETRY.choice;
      else { p.travel = v; if (v !== "plane") delete p.carrier; else if (p.carrier === null) p.carrier = undefined; if (v !== "plane") bot(travelInfo(v)); }
      break;
    }
    case "carrier": {
      const v = chooseWord("carrier", text);
      if (!["vna", "vj", "vu", "qh", "any"].includes(v)) retry = RETRY.choice;
      else {
        p.carrier = v === "any" ? null : v;
        const c = CARRIERS.plane.find((x) => x.id === p.carrier), m = tripMonth();
        bot(c ? `Chốt ${c.name}, dự trù <b>~${fmt(planeFare(c.id, m))}</b> khứ hồi tháng ${m} ✈️<br><span class="hint">${esc(c.type)}. Đặt vé hoặc xem giá đúng ngày: <a href="${c.url}" target="_blank" rel="noopener">${c.name}</a></span>`
          : `Okie, Sóng tạm tính giá trung bình các hãng: <b>~${fmt(planeFare(null, m))}</b> khứ hồi tháng ${m}. Khi nào chọn được hãng thì đổi ở tab Kế hoạch nha.`);
      }
      break;
    }
    case "room": {
      const v = +(normalized(text).match(/[234]/) || [])[0];
      if (![2, 3, 4].includes(v)) retry = RETRY.choice; else p.room = v;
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
    case "months": {
      const mx = maxMonths(U()), nt = normalized(text);
      const n = /toi da|den thang (6|di)|het|lau nhat|cham/.test(nt) ? mx : parseInt((nt.match(/\d+/) || [])[0], 10);
      if (!(n >= 1 && n <= mx)) retry = `Bạn chọn từ 1 đến ${mx} tháng nha.`;
      else {
        p.months = n;
        const per = Math.ceil(fundPreview(U()) / n / 1000) * 1000, sh = OCCUPATION[p.occupation] ? OCCUPATION[p.occupation].maxShare : 0.2;
        if (p.income && per > p.income * sh) bot(`Okie, góp trong ${n} tháng thì mỗi tháng khoảng <b>${fmt(per)}</b>, bằng ${Math.round(per / p.income * 100)}% thu nhập, hơi nặng một chút. Bạn đổi lúc nào cũng được bằng cách gõ “đổi thời gian góp”.`);
      }
      break;
    }
    case "gear":
    case "shopping": {
      const nt = normalized(text);
      const a = /^(0|0d|khong|ko|k|khong mua|du roi|co du roi)\b/.test(nt) ? 0 : parseAmount(t);
      if (!(a === 0 || (a >= 10000 && a <= 100000000))) retry = "Bạn gõ số tiền giúp mình nha, ví dụ 300k hoặc 1tr. Không mua thì gõ 0.";
      else if (step === "gear") { p.gearAmt = a; p.gear = a ? "some" : "none"; }
      else { p.shopAmt = a; p.shopping = a > 0; }
      break;
    }
  }
  saveDb();
  refreshHeader();
  if (retry) return ask(step, retry);
  const nxt = nextStep();
  if (nxt) return ask(nxt);
  if (editing) return finishEdit();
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
  if (u.profile.noSeafood) avoidSeafood(u.plan);
  delete u.shifts;
  u.profile.onboarded = true;
  saveDb();
  refreshAll();
  const u2 = U();
  const f = FREQ_OPTIONS[freqOf(u2)];
  const rows = schedule(u2);
  bot(`Xong rồi ${esc(P().name)}! 🎉 Đây là chi phí dự kiến của bạn, tính theo các câu trả lời vừa rồi:`);
  bot(planSummaryHtml(u2));
  bot(`📅 Bạn góp khoảng <b>${fmt(rows[0].amount)}</b> mỗi ${f.unit} (${rows.length} kỳ), xong trước <b>${rows[rows.length - 1].date.toLocaleDateString("vi-VN")}</b>.${affordText(u2)}` +
    `<br>🗓️ Lịch chơi từng giờ nằm ở tab <b>Kế hoạch</b>, bạn thêm bớt mục ở đó thì chi phí tự tính lại.` +
    `<br>Mỗi lần góp xong, nhắn mình “góp 200k” để mình ghi lại nha.` +
    (Team.mine() ? "" : `<br>👥 Có mã nhóm thì gõ “vào nhóm ABC123” (thay bằng mã trưởng nhóm gửi) để cùng theo dõi với cả nhóm.`), menuChips());
  if (typeof Talk !== "undefined") greet();
}

function redoSurvey() {
  editing = null;
  const p = P();
  Object.assign(p, { occupation: null, sources: null, income: null, freq: null, payday: null, travel: null, carrier: undefined, months: undefined, gearAmt: undefined, shopAmt: undefined, styles: null, budget: null, room: null, transport: null, bana: undefined, gear: null, shopping: undefined, onboarded: false });
  saveDb();
  bot("Okie, mình hỏi lại từ đầu nha 📝 Tiền đã góp vẫn giữ nguyên.");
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
    <div class="card-title">🎒 Tự chi (không góp vào quỹ)</div>
    <ul>${pl.personal.map((x) => `<li>${x.label}: ${fmt(x.amount)}</li>`).join("")}</ul>
    ${pl.personalTotal ? `<p class="hint">Muốn để dành dần khoản này thì mỗi ${FREQ_OPTIONS[freqOf(u)].unit} cất thêm khoảng ${fmt(Math.ceil(pl.personalTotal / Math.max(1, schedule(u).length) / 1000) * 1000)}. Đổi số tiền: gõ “mua quà 500k” hoặc sửa ở tab Kế hoạch.</p>` : ""}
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
    ? `⚠️ Cao hơn mức nhóm đề ra (${fmt(TRIP.targetPerPerson)}/người) khoảng <b>${fmt(diff)}</b>. Muốn giảm thì bớt vài mục ở tab <b>Kế hoạch</b>, ở phòng đông người hơn hoặc đi xe khách.`
    : `👌 Nằm trong mức nhóm đề ra (${fmt(TRIP.targetPerPerson)}/người), còn dư <b>${fmt(-diff)}</b>.`;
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
    <div class="actions"><button data-dl="csv">⬇️ Tải lịch (Excel)</button><button data-dl="ics">${calendarLabel()}</button></div></div>`;
}
function affordText(u) {
  const p = u.profile;
  if (!p.income) return "";
  const a = affordability(u);
  const pct = Math.round(a.share * 100);
  const who = p.occupation === "student" ? "số tiền bạn có mỗi tháng" : "lương của bạn";
  return a.over
    ? `<br>⚠️ Mức góp này bằng khoảng <b>${pct}%</b> ${who}, hơi nặng. Có thể ở phòng 4 người, đi xe khách hoặc bỏ bớt Bà Nà để nhẹ hơn.`
    : `<br>👍 Mức góp này bằng khoảng <b>${pct}%</b> ${who}, vừa sức.`;
}
function showSchedule(first) {
  const u = U();
  if (!first && remaining(u) === 0) return contributionHistory();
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
  const hello = `Chào ${honor() === "Bạn" ? "" : honor().toLowerCase() + " "}<b>${esc(p.name)}</b>! 👋`;
  if (typeof Talk !== "undefined") {
    const {text, chips} = Talk.welcome(u);
    bot(`${hello} ${text}`, chips);
  } else bot(hello, menuChips());
  setTimeout(calendarCheck, 1800);
}

function progress() {
  const u = U();
  const fund = computePlan(u).fund, pd = paid(u), r = remaining(u);
  if (r === 0) return contributionHistory();
  const due = dueNow(u);
  const pct = Math.min(100, Math.round((pd / fund) * 100));
  const encouragement = typeof Talk === "undefined" ? "" : Talk.progressNote(fundStage(pd, fund));
  bot(
    `📊 Bạn đã góp <b>${fmt(pd)}</b> / ${fmt(fund)} (${pct}%).<br>` +
      `Còn thiếu <b>${fmt(r)}</b>. ` + (due > 0 ? `${up1(periodWord(u))} cần góp thêm <b>${fmt(due)}</b> để đúng lịch.` : `Bạn đang đúng lịch, ${periodWord(u)} chưa đến hạn góp thêm.`) +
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
    `<br><span class="hint">Sóng chỉ ghi sổ giúp bạn, không chuyển tiền thật.</span>`, [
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
  if (!u.contributions.length) return bot("Bạn chưa ghi khoản góp nào. Góp xong thì nhắn “góp 200k” để mình ghi lại nha.", menuChips());
  const done = remaining(u) === 0 ? "🏆 <b>Bạn đã hoàn thành chỉ tiêu góp quỹ rồi!</b> Đây là các khoản cá nhân Sóng đã ghi cho bạn.<br>" : "";
  const rows = u.contributions.map(c => `<li>${new Date(c.date).toLocaleDateString("vi-VN")} · <b>${fmt(c.amount)}</b></li>`).join("");
  bot(`${done}${detail ? detail + "<br>" : ""}📜 <b>Lịch sử góp quỹ</b><ul>${rows}</ul>Tổng đã góp <b>${fmt(paid(u))}</b>`, menuChips());
}

/* ---------------- Nhắc nhở ---------------- */
function reminderInfo() {
  const u = U();
  bot(
    `⏰ Mỗi lần bạn mở app, Sóng sẽ nhắc nếu ${periodWord(u)} chưa đóng đủ. Muốn chắc ăn hơn thì:<br>• <b>Liên kết Lịch ${appleMobile() ? "iPhone" : "điện thoại"}</b>: bạn cho phép một lần, Sóng tự điền mỗi kỳ góp quỹ thành sự kiện có chuông báo trong app Lịch.<br>• <b>Tải lịch (Excel)</b> để lưu danh sách các kỳ đóng.<br>• <b>Bật thông báo</b> trong ⚙️ Cài đặt (nút góc trên).`,
    [{ label: calendarLabel(), value: "__ics" }, { label: "⬇️ Tải lịch (Excel)", value: "__csv" }, { label: "⚙️ Bật thông báo trong Cài đặt", value: "__settings" }, ...menuChips().slice(0, 2)]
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
    : r === "needs-install" ? "Trên iPhone, thông báo chỉ chạy khi Sóng đã được cài lên màn hình chính. Bấm <b>Cài Sóng lên điện thoại</b>, mở app từ biểu tượng rồi bật lại nhé."
    : r === "denied" ? "Điện thoại đang chặn thông báo của Sóng. Vào Cài đặt → Thông báo (hoặc Cài đặt trang web) để cho phép lại nhé."
    : r === "unsupported" ? "Trình duyệt này chưa hỗ trợ thông báo 😢 Bạn dùng “Liên kết lịch” để điện thoại tự nhắc nhé."
    : "Bạn chưa cho phép thông báo. Không sao, dùng “Liên kết lịch” để điện thoại tự nhắc cũng được nha.", menuChips());
  refreshPanels("overview");
}
function maybeNotify() {
  if (U() && P().onboarded) Reminders.check();
}

/* ---------------- Thời khóa biểu 3 ngày ---------------- */
const SLOT = {
  sunrise: ["muinghe", "phamvandong", "namo"],
  sontra: ["sontra", "baibut", "banco", "obama", "tiensa", "stmarina", "dongdinh", "ghenhbang"],
  morning: ["marble", "nguhanhvillage", "cham", "conga", "chohan", "haivan"],
  afternoon: ["thantai", "mikazuki", "hoaphuthanh", "art3d", "chocon"],
  evening: ["dragon", "loveb", "cruise", "tranthily", "songhan", "thuanphuoc", "apec", "sontranight", "chodemst", "helio", "rooftop"],
  fullday: ["bana"],
};
const MEALS = {
  breakfast: ["banhmi", "miquang", "bunmam", "bunchaca", "banhcanh"],
  lunch: ["miquang", "bunchaca", "comga", "banhtrang", "bunmam", "banhmi", "banhcanh", "goica"],
  dinner: ["haisan", "bethui", "goica", "banhxeo", "banhtrang", "comga", "bunchaca", "oc"],
  snack: ["chelien", "xoaxoa", "kembo", "cafe", "marinacafe", "nuocdua", "banhbeo"],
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
  const travelLine = pl.lines.find((l) => l.label.startsWith("Hà Nội ⇄ Đà Nẵng"));
  const byBus = tv.mode !== "plane" && !!p.travel;
  const byTrain = tv.mode === "train";
  if (byBus) {
    add(0, "00:00", byTrain ? "🚆" : "🚌", byTrain ? "Lên tàu ở ga Hà Nội" : "Lên xe khách ở Hà Nội", `${tv.label}. ${byTrain ? "Tàu đêm 15–18 tiếng" : "Xe chạy đêm 12–16 tiếng"}, ngủ trên ${byTrain ? "tàu" : "xe"}. ${tv.note}.`, travelLine.amount, null, "bus", "18:00 hôm trước");
    add(0, "08:00", "🚕", byTrain ? "Đến ga Đà Nẵng, về khách sạn" : "Đến bến xe Đà Nẵng, về khách sạn", "Taxi/Grab về khách sạn gửi đồ, ăn sáng nhẹ.", fixed("transfer").amount, null, "bus");
  } else {
    add(0, "07:00", "✈️", "Bay Hà Nội → Đà Nẵng", `Có mặt sân bay trước 1,5 tiếng. ${travelLine.note}.`, travelLine.amount, null, "plane");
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
  add(2, "12:30", "🧳", "Trả phòng, mua quà ở chợ Hàn", pl.personal[1].amount ? `Mua đặc sản làm quà (tự chi, khoảng ${fmt(pl.personal[1].amount)}).` : "Ghé chợ Hàn nếu muốn mua đặc sản.", 0, null, "hanmarket");
  if (byBus) {
    add(2, "16:30", "🚕", byTrain ? "Ra ga Đà Nẵng" : "Ra bến xe", "Mua thêm đồ ăn nhẹ, nước cho chuyến đi đêm.", 0, null, "bus");
    add(2, "17:00", byTrain ? "🚆" : "🚌", byTrain ? "Tàu về Hà Nội" : "Xe khách về Hà Nội", "Về đến Hà Nội sáng hôm sau. Kết thúc chuyến đi 🎉", 0, null, "bus");
  } else {
    add(2, "14:00", "🚕", "Ra sân bay", "", 0, null, "airport");
    add(2, "15:30", "✈️", "Bay về Hà Nội", "Kết thúc chuyến đi 🎉", 0, null, "plane");
  }

  // lấp chỗ trống bằng đồ uống, ăn vặt và các điểm buổi tối còn lại
  const used = (d, t) => days[d].some((x) => x.time === t);
  const fillTimes = [...(byBus ? [[2, "14:00"], [2, "15:15"]] : []), [0, "15:45"], [1, "17:30"], [2, "09:30"], [2, "13:15"], [0, "22:00"], [1, "22:00"], [2, "10:30"], [1, "15:30"]];
  for (const id of [...MEALS.snack, "banhtrang", "banhxeo", "comga", "bunchaca", "bunmam", "miquang", "banhcanh", "oc", "goica", "bethui"]) {
    while (has(id)) {
      const slot = fillTimes.find(([d, t]) => !used(d, t));
      if (!slot) break;
      const it = take(id);
      put(slot[0], slot[1], it, (MEALS.snack.includes(id) ? "Giải nhiệt · " : "Ăn thêm · ") + it.desc);
    }
  }
  for (const [d, t] of [[1, "21:00"], [0, "21:00"], [2, "07:00"]]) {
    if (used(d, t)) continue;
    const it = firstOf(["helio", "cruise", "rooftop", ...SLOT.evening]);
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
      const date = itineraryDate.format(new Date(dep.getTime() + i * 86400000));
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
// Ô chỉnh phương tiện, hãng bay và số tiền tự chi ở tab Kế hoạch
function costEditorHtml(u, pl) {
  const p = u.profile, tv = TRAVEL_OPTIONS[p.travel] || TRAVEL_OPTIONS.plane;
  const tl = pl.lines.find((l) => l.label.startsWith("Hà Nội ⇄ Đà Nẵng"));
  const numVal = (n) => (n ? n.toLocaleString("vi-VN") : "0");
  return `<div class="card cost-edit">
    <div class="card-title">🚌 Đi lại và 🎒 tự chi</div>
    <div class="cost-grid">
      <label>📅 Ngày đi Đà Nẵng<input type="date" id="inDepart" min="${new Date().toLocaleDateString("sv-SE")}" value="${TRIP.departureDate}"></label>
      <label>Phương tiện<select id="selTravel">${Object.entries(TRAVEL_OPTIONS).map(([k, v]) => `<option value="${k}" ${p.travel === k ? "selected" : ""}>${v.label.replace(" (khứ hồi)", "")}</option>`).join("")}</select></label>
      ${tv.mode === "plane" ? `<label>Hãng bay<select id="selCarrier"><option value="">Chưa biết (giá trung bình)</option>${CARRIERS.plane.map((c) => `<option value="${c.id}" ${p.carrier === c.id ? "selected" : ""}>${c.name}</option>`).join("")}</select></label>` : ""}
      <label>⏳ Góp xong trong<select id="selMonths">${Array.from({ length: maxMonths(u) }, (_, i) => i + 1).map((m) => `<option value="${m}" ${planMonths(u) === m ? "selected" : ""}>${m} tháng · ~${fmt(Math.ceil(pl.fund / m / 1000) * 1000)}/tháng</option>`).join("")}</select></label>
      <label>👕 Quần áo, đồ đi biển (đ)<input id="inGear" inputmode="numeric" value="${numVal(pl.personal[0].amount)}"></label>
      <label>🎁 Quà, mua sắm (đ)<input id="inShop" inputmode="numeric" value="${numVal(pl.personal[1].amount)}"></label>
    </div>
    <p class="cost-now">Vé đi lại đang tính: <b>${fmt(tl.amount)}</b> khứ hồi · Tự chi: <b>${fmt(pl.personalTotal)}</b> · Tổng cả chuyến: <b>${fmt(pl.fund + pl.personalTotal)}</b></p>
    <button id="saveCosts">Lưu và tính lại</button>
    <details class="fare-more"><summary>Xem giá các hãng / nhà xe và nguồn</summary><div class="bubble-like">${travelInfo(p.travel, null, p.carrier)}</div></details>
  </div>`;
}
document.addEventListener("change", (e) => {
  if (e.target.id === "selTravel") { const p = P(); p.travel = e.target.value; if (TRAVEL_OPTIONS[p.travel].mode !== "plane") delete p.carrier; else if (p.carrier === undefined) p.carrier = null; saveDb(); refreshAll(); }
  if (e.target.id === "inDepart") {
    const v = e.target.value, today = new Date().toLocaleDateString("sv-SE");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || v < today || v > "2029-12-31") { e.target.value = TRIP.departureDate; return alert("Chọn ngày đi từ hôm nay trở đi nhé."); }
    const p = P(); if (v === DEFAULT_DEPARTURE) delete p.departDate; else p.departDate = v;
    applyDeparture(); delete U().shifts; unrenderedPanels.add("menu"); saveDb(); refreshAll(); refreshHeader();
    bot(`📅 Đã đổi ngày đi thành <b>${v.split("-").reverse().join("/")}</b>. Sóng đã tính lại vé, lịch góp và số ngày còn lại cho bạn.`);
    return;
  }
  if (e.target.id === "selMonths") { const u = U(); u.profile.months = +e.target.value; delete u.shifts; saveDb(); refreshAll(); }
  if (e.target.id === "selCarrier") { P().carrier = e.target.value || null; saveDb(); refreshAll(); }
});
document.addEventListener("click", (e) => {
  if (e.target.id !== "saveCosts") return;
  const read = (id) => { const v = $(id).value.trim(); return /^0*$/.test(v.replace(/\D/g, "")) ? 0 : parseAmount(v.replace(/\./g, "")); };
  const g = read("#inGear"), sh = read("#inShop");
  if (!(g >= 0 && g <= 1e8 && sh >= 0 && sh <= 1e8)) return;
  const p = P(); p.gearAmt = g; p.shopAmt = sh; saveDb(); refreshAll();
});

function renderExplore() {
  const u = U();
  const box = $("#exploreBody");
  if (!u || !P().onboarded) {
    replaceImageMarkup(box, '<p class="empty">Trò chuyện với Sóng vài câu để Sóng lập kế hoạch riêng cho bạn trước nha 💬</p>');
    return;
  }
  const p = P(), pl = computePlan(u);
  if (!box.querySelector(".plan-summary")) {
    replaceImageMarkup(box, `
      <div class="plan-summary"></div>
      <details class="plan-options"><summary>✏️ Thêm / bớt hoạt động, đổi chỗ ở</summary>
        <h3>🏨 Chỗ ở <small>(ở <span class="room-count"></span> người/phòng · <a href="#" id="changeRoom">đổi</a>)</small></h3>
        <div class="stays"></div>
        <div class="activity-options"></div>
      </details>
      <p class="note">Giá là mức tham khảo từ bài review và chia sẻ của người đi trước (tra cứu 12/2026). Ảnh địa điểm: Wikipedia, Wikimedia Commons (giấy phép CC BY-SA) và video review TikTok.</p>`);
    box.querySelector(".activity-options").innerHTML = activityOptions();
    box.querySelector(".stays").innerHTML = stayOptions();
  }
  box.querySelector(".room-count").textContent = p.room;
  for (const stay of box.querySelectorAll("[data-stay]")) {
    const key = stay.dataset.stay;
    const tier = STAY_TIERS[key];
    stay.classList.toggle("on", key === p.stay);
    stay.querySelector(".price").textContent = `~${fmt(tier.perNight)}/phòng/đêm → ${fmt(roundK(tier.perNight * TRIP.nights / p.room))}/người`;
  }
  for (const item of box.querySelectorAll(".activity-options .item")) {
    const stepper = item.querySelector(".stepper");
    const decrement = stepper.firstElementChild, increment = stepper.lastElementChild;
    const quantity = u.plan[increment.dataset.inc] || 0;
    item.classList.toggle("picked", quantity > 0);
    if (decrement.nextElementSibling.textContent !== String(quantity)) decrement.nextElementSibling.textContent = quantity;
    decrement.disabled = quantity <= 0;
    increment.disabled = quantity >= 9;
  }
  replaceImageMarkup(box.querySelector(".plan-summary"), `
    <div class="sticky-total">Tổng cần đóng quỹ: <b>${fmt(pl.fund)}</b> · khoảng <b>${fmt(schedule(u)[0].amount)}</b>/${FREQ_OPTIONS[freqOf(u)].unit}</div>
    <h3>🗓️ Thời khóa biểu ${TRIP.duration} của ${esc(p.name)}</h3>
    ${itineraryHtml(u)}
    ${costEditorHtml(u, pl)}`, true);
  hydrateImages(box);
}

function stayOptions() {
  return Object.entries(STAY_TIERS).map(([key, stay]) => `
    <button class="stay" data-stay="${key}">
      <div class="item-img stay-img" data-img="stay_${key}"><span>${stay.emoji}</span></div>
      <b>${stay.name}</b><span class="price"></span><small>${stay.desc}</small><small class="src">Nguồn: ${stay.src}</small>
    </button>`).join("");
}

function activityOptions() {
  return Object.keys(CAT_LABEL).map(category => {
    const cards = CATALOG.filter(item => item.cat === category).map(item => `
      <div class="item">
        <div class="item-img" data-img="${item.id}"><span>${item.emoji}</span></div>
        <div class="item-body">
          <b>${item.name}</b><p>${item.desc}</p>
          <div class="item-foot">
            <span class="price">${item.price ? fmt(item.price) + " / " + item.unit : "Miễn phí"}</span>
            <span class="stepper"><button data-dec="${item.id}" aria-label="Bớt ${esc(item.name)}">−</button><span>0</span><button data-inc="${item.id}" aria-label="Thêm ${esc(item.name)}">+</button></span>
          </div>
          <small class="src">Nguồn giá: ${item.src}</small>
        </div>
      </div>`).join("");
    return `<h3>${CAT_LABEL[category]}</h3><div class="grid">${cards}</div>`;
  }).join("");
}

$("#exploreBody").addEventListener("click", (e) => {
  const u = U();
  if (!u) return;
  const inc = e.target.closest("[data-inc]"), dec = e.target.closest("[data-dec]"), stay = e.target.closest("[data-stay]");
  if (stay?.dataset.stay === P().stay) return;
  if (inc && P().noSeafood && ["haisan","bunchaca","bunmam"].includes(inc.dataset.inc))
    return alert("Bạn đang tránh hải sản. Nhắn Sóng “ăn lại hải sản” nếu muốn đổi.");
  if ((inc || dec || stay || e.target.id==="changeRoom") && u.shifts) {
    if (!confirm("Đổi dự toán sẽ chia lại lịch và bỏ phần đã dời kỳ. Tiếp tục?")) return;
    delete u.shifts;
  }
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
      <h3>🙋 ${esc(p.name)}</h3>
      <div class="facts">
        ${fact("Tuổi", p.age)}${fact("Giới tính", GENDER_LABEL[p.gender])}
        ${fact("Hiện tại", OCCUPATION[p.occupation].label)}${fact(p.occupation === "student" ? "Tiền mỗi tháng" : "Lương mỗi tháng", fmt(p.income))}
        ${fact("Đóng quỹ", FREQ_OPTIONS[freqOf(u)].label + (p.payday ? ` (ngày ${p.payday})` : ""))}${fact("Vai trò", u.role === "admin" ? "👑 Trưởng nhóm" : "Thành viên")}
        ${fact("Phong cách", p.styles.map((s) => STYLE_OPTIONS[s]).join("<br>"))}${fact("Chi tiêu", BUDGET_OPTIONS[p.budget].label)}
        ${fact("Ở phòng", p.room + " người")}${fact("Đi Đà Nẵng bằng", (TRAVEL_OPTIONS[p.travel] || TRAVEL_OPTIONS.plane).label.replace(" (khứ hồi)", "") + (p.travel === "plane" ? " · " + ((CARRIERS.plane.find((c) => c.id === p.carrier) || {}).name || "chưa chọn hãng") : ""))}${fact("Xe máy", (TRANSPORT_OPTIONS[p.transport] || TRANSPORT_OPTIONS.share).label)}
      </div>
      <div class="actions"><button data-act="redo">📝 Làm lại khảo sát</button><button data-act="export">📤 Gửi tiến độ cho trưởng nhóm</button></div>
    </div>
    <div class="profile-card">${planHtml(u)}</div>
    <div class="profile-card">${scheduleHtml(u)}</div>`;
}
$("#profileBody").addEventListener("click", (e) => {
  const act = e.target.dataset && e.target.dataset.act;
  if (act === "redo") { switchTab("chat"); redoSurvey(); }
  if (act === "backup") backup();
  if (act === "export") exportForAdmin();
  if (act === "settings") switchTab("settings");
  if (act === "delete") {
    const b = e.target;
    if (!confirm("Xóa hồ sơ và toàn bộ dữ liệu của hồ sơ này khỏi trình duyệt?")) return;
    logout(true);
  }
});

/* ---------------- Menu Đà Nẵng (phụ lục ảnh + giá) ---------------- */
let menuFilter = "all";
function renderMenu() {
  const box = $("#menuBody");
  const {active, matches} = Discovery.current();
  const cats = {all:"Tất cả", place:"📍 Địa điểm", photo:"📸 Chụp ảnh", food:"🍜 Món ăn", drink:"🥥 Đồ uống", stay:"🏨 Khách sạn"};
  const filters = Object.entries(cats).map(([key, label]) =>
    `<button type="button" class="filter ${menuFilter === key ? "on" : ""}" aria-pressed="${menuFilter === key}" data-filter="${key}">${label}</button>`).join("");
  const card = (img, item, price) => `<article id="discovery-${img}" class="menu-card">
      <div class="item-img" data-img="${img}"><span>${item.emoji}</span></div>
      <div class="menu-info">
        <h4>${esc(item.name)}</h4>
        ${item.area ? `<p class="discovery-area">${esc(item.area)}</p>` : ""}
        <p>${esc(item.desc)}${item.tip ? `<br><span class="tip">📸 ${esc(item.tip)}</span>` : ""}</p>
      </div>
      <div class="menu-price">${price}</div>
      ${item.cat ? `<div class="discovery-card-actions">
        <button type="button" data-ask-place="${item.id}">Hỏi Sóng<span class="discovery-visually-hidden"> về ${esc(item.name)}</span></button>
        ${["place","photo"].includes(item.cat) ? `<a href="${esc(Discovery.mapUrl(item))}" target="_blank" rel="noopener noreferrer">Bản đồ ↗</a>` : ""}
      </div>` : ""}
      ${reviewRow(img)}
      <small class="src">${item.sourceUrl ? `<a href="${esc(item.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(item.src)} ↗</a>` : `Nguồn: ${esc(item.src || "")}`}</small>
    </article>`;
  let count = 0;
  const sections = [];
  for (const category of Object.keys(CAT_LABEL)) {
    if (menuFilter !== "all" && menuFilter !== category) continue;
    const items = CATALOG.filter(item => item.cat === category && matches(item));
    if (!items.length) continue;
    count += items.length;
    sections.push(`<h3>${CAT_LABEL[category]}</h3><div class="menu-grid">${items.map(item => card(item.id, item,
      item.price ? `${fmt(item.price)} <small>/ ${esc(item.unit)}</small>` : "Miễn phí")).join("")}</div>`);
  }
  if (menuFilter === "all" || menuFilter === "stay") {
    const stays = Object.entries(STAY_TIERS).filter(([key, item]) => matches({...item, id:"stay_" + key}));
    if (stays.length) {
      count += stays.length;
      sections.push(`<h3>🏨 Khách sạn</h3><div class="menu-grid">${stays.map(([k, item]) =>
        card("stay_" + k, item, `${fmt(item.perNight)} <small>/ phòng / đêm</small>`)).join("")}</div>`);
    }
  }
  replaceImageMarkup(box, `<div class="filters" aria-label="Loại trải nghiệm">${filters}</div>
    ${active ? `<p class="discovery-results" role="status">${count ? `${count} mục phù hợp` : "Chưa thấy mục phù hợp. Thử từ khóa khác hoặc bỏ bộ lọc."}</p>` : ""}
    ${sections.join("")}
    ${count ? '<p class="note">Giá trong cẩm nang là giá tham khảo. Bạn có thể xem nguồn trên từng thẻ trước khi đi.</p>' : ""}`, true);
  hydrateImages(box);
}
$("#menuBody").addEventListener("click", (e) => {
  const f = e.target.closest("[data-filter]");
  if (!f) return;
  if (menuFilter === f.dataset.filter) return;
  menuFilter = f.dataset.filter;
  refreshPanels("menu");
});

/* ---------------- Trưởng nhóm (admin) ---------------- */
function memberStatus(u) {
  const rows = schedule(u);
  const fund = computePlan(u).fund;
  const pd = paid(u);
  if (pd >= fund) return { cls: "ok", text: "🏆 Đã đủ quỹ" };
  if (rows.some((r) => r.past && !r.done)) return { cls: "bad", text: "⚠️ Trễ hạn góp" };
  if (rows.some((r) => r.current && !r.done)) return { cls: "warn", text: "⏳ Đến kỳ góp" };
  return { cls: "ok", text: "✅ Đúng lịch" };
}
function refreshHeader() {
  const u = U();
  $("#countdown").textContent = `Còn ${daysLeft()} ngày nữa là đi biển!`;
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
const unrenderedPanels = new Set(["overview", "explore", "profile", "menu", "admin"]);
function renderActivePanel() {
  const name = $(".tab.active")?.dataset.tab;
  if (name === "settings") return typeof renderSettings === "function" && renderSettings();
  if (name === "menu") CustomPlaces.render();
  if (!unrenderedPanels.delete(name)) return;
  if (name === "overview") renderDashboard();
  if (name === "explore") renderExplore();
  if (name === "profile") renderProfile();
  if (name === "menu") renderMenu();
  if (name === "admin") renderAdmin();
}
function refreshPanels(...names) {
  names.forEach(name => unrenderedPanels.add(name));
  renderActivePanel();
}
function refreshAll() {
  refreshHeader();
  document.querySelector('[data-tab="admin"]').hidden = !U();
  refreshPanels("overview", "explore", "profile", "admin");
}

function switchTab(name) {
  const current = $(".tab.active");
  const next = document.querySelector(`.tab[data-tab="${name}"]`);
  if (!next || next.hidden) return;
  if (current !== next) {
    current?.classList.remove("active");
    current?.removeAttribute("aria-current");
    $(".panel.active")?.classList.remove("active");
    next.classList.add("active");
    $("#" + name).classList.add("active");
  }
  next.setAttribute("aria-current", "page");
  renderActivePanel();
  if (name === "menu") CustomPlaces.loadGroup();
  if (name === "chat") scrollChatToEnd();
}
document.querySelectorAll(".tab").forEach((tab) => tab.addEventListener("click", () => switchTab(tab.dataset.tab)));

$("#composer").addEventListener("submit", (e) => {
  e.preventDefault();
  const v = $("#input").value;
  $("#input").value = "";
  handle(v);
});
$("#btnLogout").addEventListener("click", () => switchTab("settings"));

/* ---------------- Đăng nhập / đăng ký ---------------- */
$(".app").inert=true;
let authMode = "login";
setupVault();
const honor = () => ({ male: "Anh", female: "Chị" })[P().gender] || "Bạn";
// Ngày đi riêng của từng người (mặc định theo cả nhóm). Đổi ngày thì mọi phép tính dùng TRIP.departureDate tự tính lại.
const DEFAULT_DEPARTURE = TRIP.departureDate;
function applyDeparture() { TRIP.departureDate = (U() && P().departDate) || DEFAULT_DEPARTURE; }
function enterApp() {
  const u0 = U();
  applyDeparture();
  u0.logins = (u0.logins || 0) + 1;
  $("#auth").hidden = true;
  unrenderedPanels.add("menu");
  $(".app").inert=false;
  msgs.innerHTML = "";
  if (typeof Talk !== "undefined") Talk.reset();
  switchTab("chat");
  const p = P();
  if (p.onboarded && (!p.occupation || !p.freq || !p.travel || !OCCUPATION[p.occupation])) { p.onboarded = false; saveDb(); } // tài khoản cũ: hỏi bổ sung
  refreshAll();
  wave();
  if (!p.onboarded) {
    if (!p.name) {
      bot("Xin chào! 👋 Mình là <b>Sóng</b> 🌊, trợ lý góp quỹ cho chuyến đi Đà Nẵng hè 2027. Mình hỏi bạn khoảng 15 câu ngắn (chừng 2 phút), rồi lập kế hoạch chi phí và lịch góp riêng cho bạn nha!");
    }
    if (!nextStep()) return finishSurvey();
    return ask(nextStep());
  }
  let nextTab = "overview";
  try {
    const savedTab = sessionStorage.getItem("song.updateTab");
    sessionStorage.removeItem("song.updateTab");
    if (["overview", "chat", "menu", "explore", "profile", "admin", "settings"].includes(savedTab)) nextTab = savedTab;
  } catch {}
  switchTab(nextTab);
  greet();
  maybeNotify();
}
