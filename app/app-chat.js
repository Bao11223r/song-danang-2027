/* Sóng – Khung chat, linh vật, điều hướng câu nhắn (route).
   Một phần của app.js đã tách theo thứ tự cũ: app-core → app-media → app-chat → app-survey → app-plan → app-tabs → app.js.
   Các file dùng chung biến toàn cục, nên giữ đúng thứ tự <script> trong index.html. Xem ARCHITECTURE.md. */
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
  if (who === "user" && typeof bot === "function") bot.last = null; // người dùng vừa nhắn: câu trả lời giống trước vẫn được gửi
  const row = document.createElement("div");
  row.className = "msg " + who;
  row.innerHTML = (who === "bot" ? '<img class="mini-avatar" src="media/song-mini.webp" width="36" height="36" alt="Sóng">' : "") + `<div class="bubble">${html}</div>`;
  msgs.appendChild(row);
  scrollChatToEnd();
  return row;
}
function bot(html, chips) {
  // Chặn tin lặp: cùng một câu vừa gửi trong 4 giây thì không gửi lại
  const now = Date.now();
  if (bot.last && bot.last.html === html && now - bot.last.at < 4000) { if (chips !== undefined) setChips(chips); return bot.last.row; }
  const row = addMsg(html, "bot");
  bot.last = { html, at: now, row };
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
    // Phần lẻ vài nghìn còn thiếu trong kỳ thì không gợi ý thành nút cho đỡ kỳ
    ...(d > 0 && (d >= 20000 || d === left) ? [{ label: `💸 Góp ${fmt(d)}`, value: `góp ${d}` }] : []),
    ...(left > 0 ? [{ label: "✍️ Ghi khoản góp", value: "__other_amount" }] : []),
    { label: "📊 Tiến độ", value: "còn thiếu bao nhiêu" },
    P().freq === "week" ? { label: "💬 Đã góp tuần này", value: "Tuần này mình đã góp bao nhiêu?" }
      : P().freq === "day" ? { label: "💬 Đã góp hôm nay", value: "Hôm nay mình đã góp bao nhiêu?" }
      : { label: "💬 Đã góp tháng này", value: "Tháng này mình đã góp bao nhiêu?" },
    { label: "🧾 Chi phí", value: "chi phí" },
    { label: "📅 Lịch góp", value: "lịch đóng" },
    ...(left > 0 ? [{ label: "📈 Dự báo", value: "dự báo tiến độ" }] : []),
    ...(left > 0 ? [{ label: "🔁 Dời kỳ góp", value: "Tháng này đóng ít, tháng sau bù được không?" }] : []),
    { label: "✏️ Sửa thông tin", value: "__edit" },
    { label: "🏨 Tư vấn khách sạn", value: "__advice:start" },
    { label: "💬 Tâm sự", value: "__talk" },
    { label: "❓ Cách dùng Sóng", value: "__help" },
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
  const owner = U();
  if (typeof SongAI !== "undefined") SongAI.newTurn();
  addMsg(esc(label || text), "user");
  setChips([]);
  // Sóng "đang gõ…" một chút cho tự nhiên rồi mới trả lời
  const typing = addMsg('<span class="typing" aria-label="Sóng đang trả lời"><i></i><i></i><i></i></span>', "bot");
  typing.classList.add("is-typing");
  setTimeout(() => { typing.remove(); if (U() === owner) reply(text); }, window.__songFast ? 0 : Math.min(900, 320 + text.length * 12)); // bộ kiểm tra tắt độ trễ
}
let pendingTail = null, trainHint = false;
// Câu gộp hai ý: "góp 200k rồi, mà Bà Nà mấy giờ mở" → ghi khoản góp trước, trả lời phần còn lại ngay sau
function splitMixed(text) {
  if (String(text).startsWith("__") || flow) return null;
  const m = /^(.*?\b(?:góp|đóng|nộp|chuyển|gop|dong|nop|chuyen)\b[^,;.?!]*\d[^,;.?!]*?)\s*(?:[,;.!]+\s*|\s+)(?:mà|còn|với lại|nhân tiện|à mà|ma|con|tiện thể)\s+(.{6,})$/i.exec(String(text).trim());
  return m ? [m[1], m[2]] : null;
}
function reply(text) {
  if (!U()) return;
  const parts = P().onboarded && splitMixed(text);
  if (parts) { pendingTail = parts[1]; text = parts[0]; }
  const scope = P().onboarded && !editing && !(typeof Feedback !== "undefined" && Feedback.active()) && typeof TaskScope !== "undefined" ? TaskScope.observe(text) : null;
  if (scope && proposal) { proposal = null; }
  if (confirmProposal(normalized(text))) return;
  if (P().onboarded && !scope && !text.startsWith("__") && !flow && text.length>3 && !keepsNumberPrivate(normalized(text))) {
    remember(U(),text);
    saveDb();
    refreshPanels("overview");
  }
  route(typeof Agent !== "undefined" ? Agent.clean(text) : text);
}

const STEPS = ["name", "age", "occupation", "sources", "income", "freq", "payday", "gender", "styles", "budget", "travel", "carrier", "room", "transport", "bana", "gear", "shopping", "months", ...HotelChat.steps];

function helpText() {
  return `<b>Nhắn Sóng để…</b><ul>
    <li><b>Ghi tiền góp</b> · “Góp 200k”</li>
    <li><b>Xem quỹ</b> · “Còn thiếu bao nhiêu?” hoặc “Lịch sử góp”</li>
    <li><b>Chia kỳ góp</b> · “Lịch góp”, “Tháng sau bù được không?” hoặc “Dự báo tiến độ”</li>
    <li><b>Đặt nhắc lịch</b> · “Liên kết lịch”</li>
    <li><b>Lên lịch chơi</b> · “Hình dung chuyến đi” hoặc “Lịch trình”</li>
    <li><b>Tìm chỗ ở</b> · “Tư vấn khách sạn cho nhóm bạn” hoặc “Đổi khách sạn”</li>
    <li><b>Xem chi phí</b> · “Chi phí” hoặc “Mì Quảng bao nhiêu?”</li>
    <li><b>Sửa thông tin</b> · “Đổi phương tiện” hoặc “Góp trong 3 tháng”</li>
  </ul>Muốn tán gẫu? Thử “tâm sự” hoặc “kể chuyện cười” nha.`;
}
const greetRe = /^(hi|hello|chào|chao|xin chào|alo|hế lô|hey|yo)(?=$|[\s!.,?])/;
// Hỏi giá một món, địa điểm có trong cẩm nang
function priceLookup(text) {
  const t = " " + normalized(text).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ") + " ";
  if (!/bao nhieu|\bgia\b|may tien|het bao|ton bao|\bve\b/.test(t)) return false;
  const short = (name) => normalized(name.split(/\s[–(&\-:]|\s\(/)[0]).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  const hit = CATALOG.find((it) => { const k = short(it.name); return k.length >= 4 && t.includes(" " + k + " "); })
    || CATALOG.find((it) => it.weekdayPrice != null && t.includes(" " + it.id + " "))
    || CATALOG.find((it) => { const k = short(it.name).split(" ").slice(0, 2).join(" "); return k.length >= 5 && t.includes(" " + k + " "); });
  if (!hit) return false;
  const q = U().plan[hit.id] || 0;
  bot(`${hit.emoji} <b>${esc(hit.name)}</b>: ${hit.price ? `khoảng <b>${catalogPrice(hit)}</b>/${esc(hit.unit)}` : "miễn phí"}.` +
    (hit.desc ? `<br><span class="hint">${esc(hit.desc)}</span>` : "") +
    `<br>${q ? `Đã có trong kế hoạch của bạn${q > 1 ? ` (× ${q})` : ""}.` : "Chưa có trong kế hoạch của bạn, thêm ở tab <b>Kế hoạch</b> nếu muốn."}`, menuChips());
  return true;
}
function route(text) {
  const t = text.toLowerCase();
  if (typeof Talk !== "undefined" && Talk.crisis(text)) return;
  if (P().onboarded && !editing && !proposal && !(typeof Feedback !== "undefined" && Feedback.active())) {
    if (["amount","pickAmount","confirmPay","shift"].includes(flow) && (TypedIntent.roomCapacity(text)||typeof TaskScope !== "undefined"&&TaskScope.current())) {
      flow=null; pendingAmount=0; pendingTail=null;
      bot("Mình dừng yêu cầu tiền đang chờ. Chưa ghi khoản tiền nào.");
    }
    if ((!flow || flow === "hotelAdvice") && typeof TaskScope !== "undefined" && TaskScope.handle(text)) return;
    if ((!flow || flow === "hotelAdvice") && HotelAdvice.capacityQuery(text)) return;
  }
  if (typeof SongWatch !== "undefined" && SongWatch.handle(text)) return;
  if (typeof IntentGuard !== "undefined" && IntentGuard.handle(text)) return;
  if (!flow && typeof SongAI !== "undefined" && SongAI.answerFirst(text, route)) return;
  if ((!flow || flow === "hotelAdvice") && typeof SongKnow !== "undefined" && SongKnow.hotelByName(text)) return;
  if (flow !== "confirmPay" && HotelAdvice.route(text)) return;
  if (flow !== "confirmPay" && typeof HotelAsk !== "undefined" && HotelAsk.handle(text)) return;
  if (!flow && typeof SongKnow !== "undefined" && SongKnow.handle(text)) return;
  if (flow && STEPS.includes(flow)) return answer(flow, text, t);
  if (typeof Feedback !== "undefined" && P().onboarded) {
    if (Feedback.active()) return Feedback.follow(text);
    const busy = ["confirmPay", "amount", "pickAmount"].includes(flow);
    if (!busy && typeof FundEdit !== "undefined" && FundEdit.handle(text)) return;
    if (!busy && typeof QuickEdit !== "undefined" && QuickEdit.handle(text)) return;
    if (!busy && Feedback.handle(text)) return;
  }
  // Đang chờ xác nhận khoản góp mà người dùng hỏi sang chuyện khác: trả lời trước, rồi nhắc lại khoản đang chờ
  if (flow === "confirmPay" && !/^(__yes|__no|đúng|đúng rồi|ok|oke|có|yes|ừ|uh|ừm|chuẩn|đồng ý|xác nhận|ghi đi|ghi lại|huỷ|hủy|không|ko|thôi|sai)/.test(t) && !/\d/.test(t)) {
    flow = null;
    const a = pendingAmount;
    setTimeout(() => {
      if (flow) return;
      flow = "confirmPay"; pendingAmount = a;
      bot(`À, khoản <b>${fmt(a)}</b> lúc nãy Sóng <b>chưa ghi</b> đâu nha. Ghi vào quỹ luôn không?`,
        [{ label: "✅ Đúng, ghi lại", value: "__yes" }, { label: "✖️ Không", value: "__no" }]);
    }, 700);
  }
  if (P().onboarded && !flow && typeof Agent !== "undefined" && Agent.isWhatIf(text) && Agent.handle(text)) return;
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
  if (flow === "amount" && TypedIntent.nonMoney(text)) { flow = null; pendingAmount = 0; pendingTail = null; }
  if (flow === "amount") {
    flow = null;
    if (/^(__no|huỷ|hủy|không|ko|thôi|bỏ qua|để sau)/.test(t)) return bot("Ok, lúc nào góp thì nhắn mình nha 😉", menuChips());
    const reply = readNumberReply(text, true);
    if (reply?.kind === "private") return bot("Mình để bạn tự theo dõi khoản này nha. Khi muốn ghi, chỉ cần nhắn Sóng.", menuChips());
    if (reply?.kind === "exact" && reply.low > 0) return confirmPay(reply.low);
    // Không có con số nào: người dùng đã nói sang chuyện khác, thả luồng hỏi số tiền ra.
    // Chỉ coi là số khi mọi từ đều là chữ số đếm ("tám trăm nghìn"), tránh "tạm biệt" thành 8.
    const numberWords = /^(khong|mot|hai|ba|bon|tu|nam|lam|sau|bay|tam|chin|muoi|muoi|tram|nghin|ngan|trieu|cu|k|tr|le|linh|ruoi|roi|da|gop|dong|minh)$/;
    if (/\d/.test(text) || (reply && normalized(text).split(/\s+/).every((w) => numberWords.test(w)))) {
      flow = "amount";
      return bot("Bạn đã góp chính xác bao nhiêu? Mình cần số đó để ghi vào quỹ.", [{ label: "Thôi, để sau", value: "__no" }]);
    }
  }
  if (flow === "pickAmount") {
    flow = null;
    const a = parseAmount(t);
    if (/^\d+$/.test(t) && a > 0) return confirmPay(+t);
  }
  if (flow === "confirmPay") {
    flow = null;
    const tail = pendingTail; pendingTail = null;
    const after = () => tail && setTimeout(() => route(Agent.clean(tail)), 500);
    if (/^(__yes|đúng|đúng rồi|ok|oke|có|yes|ừ|uh|ừm|chuẩn|đồng ý|xác nhận|ghi đi|ghi lại)[.!]*$/.test(t)) { doPay(); return after(); }
    if (/^(__no|huỷ|hủy|không|ko|thôi|sai)/.test(t)) { bot("Ok, mình chưa ghi gì cả. Muốn ghi số khác thì gõ “góp 200k” nha.", menuChips()); return after(); }
  }
  if (HotelAdvice.route(text)) return;
  if (!P().onboarded) return ask(nextStep());
  if (/(hủy|huỷ|xóa|xoá|bỏ) (khoản |lần )?(góp|đóng)( vừa rồi| lúc nãy| mới ghi| gần nhất| vừa ghi)?|góp sai|ghi sai/.test(t)) { flow = null; return undoLast(); }

  if (flow === "shift" && (t === "__cancel_shift" || keepsNumberPrivate(normalized(text)))) {
    flow = null;
    return bot("Mình giữ lịch góp hiện tại nha.", menuChips());
  }
  if (flow === "shift" && !readNumberReply(text, true)) flow = null;
  {
    const jm = text.match(/(?:vào|vao|tham gia|join)\s*nhóm\s*:?\s*([A-Za-z0-9]{6})\b/i);
    if (jm) { bot("Đang vào nhóm…"); Team.join(jm[1]).then((r) => bot(Team.joinText(r), menuChips())).catch((e) => bot(esc(e.message), menuChips())); return; }
  }
  if (t === "__edit" || /(sửa|cập nhật|thay đổi|chỉnh|đổi) (lại )?(thông tin|câu trả lời|hồ sơ)|khai lại|sửa lại|nhập lại/.test(t)) return editMenu();
  if (t.startsWith("__edit:")) return startEdit(t.slice(7));
  if (t === "__cancel_edit") return bot("Ok, giữ nguyên thông tin nha 👍", menuChips());
  if (/^(sua|doi|chinh) (tien |chi phi )?(quan ao|do di bien)\s*$/.test(normalized(text))) return startEdit("gear");
  if (/^(sua|doi|chinh) (tien |chi phi )?(mua )?(qua|mua sam)\s*$/.test(normalized(text))) return startEdit("shop");
  const phrasing = normalized(text);
  if (/\b(?:doi|sua|chinh|cap nhat) (?:lai )?(?:khach san|cho o|cach chia phong|phong|so nguoi (?:o |moi )?phong)\b|^chia phong/.test(phrasing))
    return startEdit("lodging");
  if (/\bkhach san\b/.test(phrasing) && /\b(?:tim|xem|gia|gan|chon|goi y|danh sach|sao)\b/.test(phrasing))
    return HotelCatalog.open({area:/bien|my khe|an thuong/.test(phrasing) ? "beach" : "any",
      stars:Number(phrasing.match(/\b([1-5]) sao\b/)?.[1]) || 0});
  const incomeTopic = /\b(?:thu nhap|luong|tien (?:tieu|tro cap) moi thang)\b/.test(phrasing)
    && !/\b(?:so|chat|khoi|trong|dung|dinh) luong\b/.test(phrasing);
  const paymentTopic = /\b(?:gop|dong|nop|chuyen|da chi|da tieu)\b/.test(phrasing);
  if (incomeTopic && !paymentTopic && !/\b(?:bao nhieu|may tien)\b/.test(phrasing)) {
    const updatedIncome = /\b(?:tang len|giam con|giam xuong)\s+(.+)/.exec(phrasing);
    if (updatedIncome) return proposeNumberEdit("income", updatedIncome[1]);
    if (!/\b(?:tang|giam)\b/.test(phrasing)
        && (/\d/.test(phrasing) || keepsNumberPrivate(phrasing) || incomeReply(text, P().occupation)))
      return proposeNumberEdit("income", text);
  }
  {
    const direct = [["travel", /(?:đổi|sửa|chỉnh) (phương tiện|hãng bay|sang (máy bay|xe khách|tàu|limo))/], ["income", /(?:đổi|sửa|chỉnh|cập nhật) (?:mức )?(?:thu nhập|lương)|thu nhập (mới|thay đổi)|tăng lương|giảm lương/], ["freq", /đổi (nhịp|kiểu) góp|góp theo (ngày|tuần|tháng) (thay|đi)/], ["bana", /(không|bỏ|thêm|có) đi bà nà/], ["budget", /đổi (mức chi|mức chi tiêu)/], ["months", /(?:đổi|sửa|chỉnh|rút ngắn|kéo dài) (thời gian góp|hạn góp)|góp (xong )?sớm|đóng (xong )?sớm|số tháng góp|góp trong bao (lâu|nhiêu tháng)/]];
    const mm = t.match(/(?:góp|đóng)(?: xong| đủ)? trong (.+tháng(?:[.!? ]|$).*)/);
    if (mm && readNumberReply(mm[1])) return proposeNumberEdit("months", mm[1]);
    const hit = direct.find(([, re]) => re.test(t));
    if (hit) {
      startEdit(hit[0]);
      const asked = msgs.lastElementChild;
      // Câu đã nói luôn lựa chọn ("đổi sang xe khách", "không đi Bà Nà nữa"): điền luôn, khỏi hỏi lại
      const kind = { travel: "travel", freq: "freq", bana: "yesno" }[hit[0]];
      const tail = kind && t.replace(/^.*?(?:đổi|sửa|chỉnh)\s*(?:phương tiện\s*)?(?:sang|thành|qua)?\s*/, "");
      const vague = kind === "travel" && /tàu/.test(tail) && !/ghế|giường|nằm|khoang/.test(tail);
      if (vague && flow === "travel") {
        asked?.remove();
        trainHint = true;
        return bot("Đi tàu thì bạn chọn <b>ghế mềm</b> hay <b>giường nằm khoang 4</b>?", [
          { label: `🚆 Ghế mềm ~${short(TRAVEL_OPTIONS.train_seat.amount)}`, value: "__train_seat" },
          { label: `🛏️ Giường khoang 4 ~${short(TRAVEL_OPTIONS.train_berth.amount)}`, value: "__train_berth" },
          { label: "Giữ như cũ", value: "__cancel_edit" }]);
      }
      if (kind && !vague && flow === hit[0] && (kind === "yesno" ? /không|bỏ|thôi/.test(t) || /thêm|có đi/.test(t) : chooseWord(kind, tail))) {
        asked?.remove();
        return answer(flow, kind === "yesno" ? (/không|bỏ|thôi/.test(t) ? "không" : "có") : tail, kind === "yesno" ? "" : tail);
      }
      return;
    }
  }
  if (typeof Talk !== "undefined" && Talk.early(text)) return;
  if (understand(text)) return;
  if (typeof Agent !== "undefined" && Agent.handle(text)) return;
  if (t === "__help" || /giúp gì|làm được gì|hướng dẫn|^help$|trợ giúp/.test(t)) return bot(helpText(), menuChips());
  if (t === "__other_amount") { flow = "amount"; return bot("Bạn vừa góp bao nhiêu?", [{ label: "Thôi, để sau", value: "__no" }]); }
  if (t === "__ics" || /liên kết lịch|lịch iphone|app lịch|thêm vào lịch|đặt lịch|lịch điện thoại/.test(t)) return downloadIcs();
  if (t === "__csv" || /tải lịch|excel|tải về/.test(t)) return downloadCsv();
  if (t === "__notify" || t === "__settings") return switchTab("settings");
  if (t === "__group") { switchTab("admin"); return typeof Team !== "undefined" && Team.load(); }
  if (t === "__redo") return confirmRedo();
  if (/đăng xuất|logout/.test(t)) return bot("Bạn bấm <b>⚙️ Cài đặt</b> ở góc trên → <b>Đăng xuất</b> nhé.", [{ label: "⚙️ Mở Cài đặt", value: "__settings" }]);
  if (/hoàn tác|undo|nhập nhầm|góp nhầm|ghi nhầm/.test(t)) return undoLast();
  if (/(giá|vé|bao nhiêu|hãng|nhà xe).*(máy bay|bay|xe khách|nhà xe|limo|cabin|tàu)|(hãng bay|hãng nào|nhà xe nào|tàu hỏa)/.test(t)
      && !/(so sánh|hay hơn|thoải mái|say xe|nên chọn|cái nào|khác nhau|tốt hơn)/.test(t)) return fareAnswer(text);
  {
    const m = t.match(/(quà|đặc sản|mua sắm|quần áo|đồ đi biển|đồ bơi)(.*)/);
    const action = /đổi|sửa|chỉnh|cập nhật/.test(t);
    if (m && (/\d/.test(m[2]) || keepsNumberPrivate(phrasing))
        && (action || !/chi phí|dự toán|ngân sách|hết bao nhiêu|tốn bao nhiêu|ở đâu|bao nhiêu tiền/.test(t))) {
      const step = /quà|đặc sản|mua sắm/.test(m[1]) ? "shopping" : "gear";
      return proposeNumberEdit(step, keepsNumberPrivate(phrasing) ? text : m[2]);
    }
  }
  if (priceLookup(text)) return;
  if (/check.?in|chụp ảnh|sống ảo/.test(t)) { menuFilter = "photo"; refreshPanels("menu"); switchTab("menu"); return bot("Mình mở mục <b>📸 Điểm check-in</b> rồi nè. Mỗi điểm có gợi ý góc chụp ảnh nhóm.", menuChips()); }
  if (/thời khóa biểu|lịch trình|lịch chơi|lịch đi chơi|chỉnh kế hoạch|sửa kế hoạch/.test(t)) { switchTab("explore"); return bot("Mình đã mở <b>Kế hoạch</b>. Bạn xem lịch từng ngày hoặc chỉnh hoạt động ở đó nha.", menuChips()); }
  if (/ăn gì|món gì|đặc sản|món ăn|uống gì|chơi gì|đi đâu|địa điểm|nên đi|hợp mùa|thời tiết/.test(t) && typeof seasonAdvice === "function") return seasonAdvice(t);
  if (/menu|cẩm nang|món ăn|ăn gì|đặc sản|địa điểm|chơi gì|đi đâu|quán/.test(t)) { switchTab("menu"); return bot("Mình mở <b>Khám phá</b> rồi nè. Bạn xem ảnh và giá tham khảo ở đó nha.", menuChips()); }
  if (/lịch đóng|lịch góp|chia lịch|kỳ tới|kỳ sau|hạn góp|hạn đóng|mỗi tuần góp|mỗi tháng góp|mỗi ngày góp/.test(t)) return showSchedule();
  if (/đổi sở thích|đổi phong cách|đổi kiểu chơi/.test(t)) return startEdit("styles");
  if (/khảo sát|làm lại|trả lời lại|bắt đầu lại|từ đầu/.test(t)) return confirmRedo();
  if (/lịch sử|các lần góp|đã góp những/.test(t)) return contributionHistory();
  if (/chi phí|dự toán|ngân sách|tổng tiền|tổng chi|hết bao nhiêu|tốn bao nhiêu/.test(t)) return showPlan();
  if (/còn thiếu|còn lại|còn bao nhiêu|tiến độ|đã góp bao nhiêu|được bao nhiêu rồi/.test(t)) return progress();
  if (/cần bao nhiêu|bao nhiêu tiền/.test(t)) return showPlan();
  if (/nhắc|thông báo/.test(t)) return reminderInfo();
  if (/thời tiết|mưa|nắng|nhiệt độ|mặc gì|bão/.test(t) && typeof seasonAdvice === "function") return seasonAdvice(t); // có dự báo thật + mùa
  if (/thời tiết|mưa|nắng|nhiệt độ|mặc gì|bão/.test(t)) return bot("Mình chưa xem được dự báo thời tiết thật. Thường thì mùa hè ở Đà Nẵng nắng nóng, ít mưa, hợp tắm biển. Mùa mưa bão rơi vào khoảng tháng 9 đến tháng 12. Gần ngày đi bạn xem dự báo trên điện thoại cho chắc nha ☀️", menuChips());

  const looksLikeMoney = /^\s*[\d.,]+\s*(k|tr|triệu|nghìn|ngàn|củ|đ)?\s*\d*\s*$/.test(t);
  const payWord = TypedIntent.contribution(text);
  const nonMoney = typeof TypedIntent !== "undefined" && TypedIntent.nonMoney(text);
  if (looksLikeMoney && !payWord) { flow = "amount"; return bot("Bạn muốn ghi khoản góp quỹ phải không? Hãy nhắn lại số tiền chính xác kèm đơn vị, ví dụ 500k. Mình chưa ghi gì.", [{label:"Thôi, để sau",value:"__no"}]); }
  const amountReply = !nonMoney && payWord ? readNumberReply(text, true) : null;
  if (amountReply?.kind === "private") return bot("Bạn có thể giữ riêng số tiền đó nha.", menuChips());
  if (amountReply && amountReply.kind !== "exact") {
    flow = "amount";
    return bot("Mình hiểu đây là số ước lượng. Khi biết số tiền đã góp chính xác, bạn nhắn mình để ghi nha.",
      [{label:"Để sau",value:"__no"}]);
  }
  if (/(?:^|góp |đóng |nộp |chuyển )-\s*\d/.test(t)) return bot("Số tiền góp cần là số dương nha. Ghi nhầm khoản trước thì gõ “hoàn tác”.", menuChips());
  const amt = amountReply?.low || 0;
  if (amt > 0 && (payWord || looksLikeMoney)) {
    const hasUnit = /\d\s*(k|tr|triệu|nghìn|ngàn|củ|đ|₫|vnd|vnđ)|\d{4,}|\d{1,3}([.,]\d{3})+/.test(t);
    if (!hasUnit && amt < 50000) {
      const raw = amt / 1000;
      flow = "pickAmount";
      return bot(`Ý bạn là <b>${fmt(raw * 1000)}</b> hay <b>${fmt(raw * 1e6)}</b>?`, [{ label: fmt(raw * 1000), value: String(raw * 1000) }, { label: fmt(raw * 1e6), value: String(raw * 1e6) }]);
    }
    return confirmPay(amt);
  }
  if (payWord && !nonMoney) { flow = "amount"; return bot("Bạn đã góp bao nhiêu?", [{ label: "Thôi, để sau", value: "__no" }]); }
  if (greetRe.test(t)) return greet();
  if (/cảm ơn|cám ơn|thanks|thank|tks/.test(t)) return bot("Không có gì nha! Cần gì cứ nhắn Sóng 💙", menuChips());
  if (/^(ok|oke|okay|ừ|uh|ờ|vâng|dạ|được|hihi|haha)\W*$/.test(t)) return bot("Okie! Cần gì thì nhắn mình nha 😊", menuChips());
  if (typeof Talk !== "undefined" && Talk.reply(text)) return;
  return classifyQuestion(text);
}

