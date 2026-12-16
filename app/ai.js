/* Lớp AI dự phòng: chỉ dùng khi các quy tắc của Sóng không hiểu câu hỏi.
   Tắt mặc định. Bật bằng cách điền SONG_AI_URL (địa chỉ worker/song-ai.js đã triển khai) ở dưới.
   Gửi đi: câu hỏi, 6 tin gần nhất và bối cảnh tối thiểu (tên, tháng đi, phương tiện, quỹ, đã góp, số người).
   Không gửi thu nhập, mật khẩu hay dữ liệu người khác. Mọi việc ghi tiền vẫn do quy tắc của Sóng làm. */
const SONG_AI_URL = window.__songAIUrl || "https://song-ai.hoangvanbao0811.workers.dev"; // điền địa chỉ worker vào chuỗi rỗng, ví dụ "https://song-ai.<tên-tài-khoản>.workers.dev" (__songAIUrl chỉ để bộ kiểm tra dùng)

const SongAI = (() => {
  // Phiên bản "Bảo" và mức nỗ lực người dùng chọn trên thanh chat (lưu trên máy này)
  const MODELS = [
    { id: "bao-1.1", label: "Bảo 1.1", desc: "Nhanh nhất, tốn ít lượt nhất. Hợp câu hỏi ngắn, tán gẫu." },
    { id: "bao-1.2", label: "Bảo 1.2", desc: "Nhẹ và cân bằng. Hợp hỏi nhanh về chuyến đi." },
    { id: "bao-1.3", label: "Bảo 1.3", desc: "Mặc định. Giỏi tiếng Việt, làm toán, giải thích rõ." },
    { id: "bao-1.4", label: "Bảo 1.4", desc: "Mạnh nhất, biết suy luận sâu. Chậm hơn, mỗi câu tính 2 lượt." },
  ];
  const EFFORTS = [
    { id: "low", label: "Thấp", desc: "Trả lời 1–3 câu, nhớ ít tin cũ. Tiết kiệm token nhất." },
    { id: "medium", label: "Vừa", desc: "Ngắn gọn, đủ ý. Mặc định." },
    { id: "high", label: "Cao", desc: "Chi tiết, giải từng bước. Tốn token gấp đôi, tính thêm 1 lượt." },
  ];
  const PREF_KEY = "song.ai.pref";
  function pref() {
    let v = {};
    try { v = JSON.parse(localStorage.getItem(PREF_KEY) || "{}") || {}; } catch {}
    return { model: MODELS.some((m) => m.id === v.model) ? v.model : "bao-1.3", effort: EFFORTS.some((e) => e.id === v.effort) ? v.effort : "medium" };
  }
  function setPref(change) {
    const v = { ...pref(), ...change };
    try { localStorage.setItem(PREF_KEY, JSON.stringify(v)); } catch {}
    document.dispatchEvent(new CustomEvent("song-ai-pref", { detail: v }));
    return v;
  }
  const labelOf = (v = pref()) => `${MODELS.find((m) => m.id === v.model).label} · ${EFFORTS.find((e) => e.id === v.effort).label}`;
  let lastMeta = null; // mô hình thật sự đã trả lời câu gần nhất
  let off = false; // tắt tạm nếu máy chủ báo hết lượt hoặc lỗi liên tục
  let fails = 0;
  const enabled = () => !!SONG_AI_URL && !off && typeof Cloud !== "undefined" && Cloud.active() && !!Cloud.idToken;
  const plain = (el) => (el.innerText || "").replace(/\s+/g, " ").trim();
  function history() {
    return [...msgs.querySelectorAll(".msg:not(.is-typing)")].slice(-11, -1)
      .map((m) => ({ role: m.classList.contains("user") ? "user" : "assistant", text: plain(m).slice(0, 400) }));
  }
  function context() {
    try {
      const u = U(), p = u.profile;
      const base = { app: "Sóng do Hoàng Văn Bảo (sinh viên Trường Đại học Công nghệ, ĐHQG Hà Nội) tự code ra", name: p.name || null, onboarded: !!p.onboarded, couple: typeof Team !== "undefined" && Team.isCouple ? Team.isCouple() : false };
      if (typeof HotelAsk !== "undefined") Object.assign(base, HotelAsk.forAI());
      if (!p.onboarded) return base;
      const plan = computePlan(u);
      return { ...base, tripMonth: Season.tripMonth(), departure: P().departDate || null, travel: p.travel, carrier: p.carrier,
        fund: plan.fund, paid: paid(u), left: remaining(u), months: p.months, styles: p.styles, bana: p.bana,
        so_nguoi_trong_ho_so_cho_o: (p.lodging?.groups || []).reduce((a, b) => a + b, 0) || null, ...(typeof SongWatch !== "undefined" ? SongWatch.forAI() : {}) };
    } catch { return {}; }
  }
  // Hỏi AI, trả về câu trả lời (chuỗi) hoặc ném lỗi. Dùng chung cho khung chat riêng và khung chat nhóm.
  async function ask(text, hist = history()) {
    if (!enabled()) throw new Error("off");
    const r = await fetch(SONG_AI_URL, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + await Cloud.idToken() },
      body: JSON.stringify({ question: String(text).slice(0, 600), history: hist, context: { ...context(), ...(typeof SongKnow !== "undefined" ? SongKnow.forAI(text) : {}) }, ...pref() }) });
    if (r.status === 429) { off = true; throw new Error("limit"); }
    if (!r.ok) { if (++fails >= 3) off = true; throw new Error("http " + r.status); }
    const { reply, tier, effort } = await r.json();
    if (!reply) throw new Error("empty");
    lastMeta = { tier, effort };
    fails = 0;
    return reply;
  }
  // Bỏ ký hiệu LaTeX/Markdown mà một số mô hình hay viết, đổi sang chữ dễ đọc trên điện thoại
  function tidy(t) {
    let s = String(t);
    for (let i = 0; i < 3; i++) s = s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "($1)/($2)").replace(/\\sqrt\{([^{}]*)\}/g, "√($1)").replace(/\\(?:text|mathrm|mathbf|boxed)\{([^{}]*)\}/g, "$1");
    s = s.replace(/\^\{([^{}]{1,6})\}/g, (m, e) => /^[0-9]$/.test(e) ? "⁰¹²³⁴⁵⁶⁷⁸⁹"[e] : "^" + e)
      .replace(/\^([0-9])(?![0-9])/g, (m, e) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[e])
      .replace(/\\(?:cdot)/g, "·").replace(/\\times/g, "×").replace(/\\pm/g, "±").replace(/\\(?:Rightarrow|implies)/g, "⇒").replace(/\\(?:le|leq)\b/g, "≤").replace(/\\(?:ge|geq)\b/g, "≥").replace(/\\neq\b/g, "≠").replace(/\\Delta/g, "Δ")
      .replace(/\\[\[\]()]/g, "").replace(/\\[,;!]|\\quad|\\qquad/g, " ").replace(/\$\$?/g, "")
      .replace(/^#{1,6}\s*/gm, "").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/^\s*[-*]\s+/gm, "• ")
      .replace(/[ \t]{2,}/g, " ");
    return s.trim();
  }
  // Trả về true nếu đã nhận việc trả lời (kể cả khi đang chờ AI)
  function answer(text, fallback, after) {
    if (!enabled()) return false;
    const typing = addMsg('<span class="typing" aria-label="Sóng đang nghĩ"><i></i><i></i><i></i></span>', "bot");
    typing.classList.add("is-typing");
    ask(text).then((reply) => {
      typing.remove();
      const who = lastMeta?.tier ? `${lastMeta.tier}${lastMeta.effort ? " · " + lastMeta.effort : ""}` : "AI";
      bot(esc(tidy(reply)).replace(/\n+/g, "<br>") + `<br><span class="hint">✨ Sóng trả lời bằng ${esc(who)}, có thể chưa chính xác. Thấy sai thì nhắn “sai rồi” nha.</span>`, after ? [] : menuChips());
      if (after) setTimeout(after, 600);
    }).catch((e) => { typing.remove(); if (typeof SongDiag !== "undefined") SongDiag.record("ai-fail", String(e?.message || e), { q: text }); fallback(); });
    return true;
  }
  // Câu này có giống một câu hỏi không (để biết lúc đang khảo sát người dùng hỏi chuyện khác)
  function looksLikeQuestion(text) {
    const t = " " + normalized(String(text)).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim() + " ";
    return /\?\s*$/.test(String(text)) || / (la gi|bao nhieu|the nao|nhu nao|tai sao|vi sao|sao lai|lam sao|o dau|khi nao|may gio|co phai|giai|tinh|giai thich|cho hoi|hoi chut|ai la|cai gi|nghia la) /.test(t);
  }
  // Chặt hơn looksLikeQuestion: dùng khi đang khảo sát, để câu trả lời bình thường ("20", "đi làm", "Lan?") không bị coi là câu hỏi
  function isSideQuestion(text) {
    const raw = String(text);
    if (raw.startsWith("__")) return false;
    const t = " " + normalized(raw).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim() + " ";
    if (t.trim().split(" ").length < 3) return false;
    return / (giai|phuong trinh|bat phuong trinh|dao ham|tich phan|chung minh|la gi|nghia la|tai sao|vi sao|lam sao|the nao|nhu nao|giai thich|cho hoi|hoi chut|cong thuc|dich sang|dich giup|viet giup|ke chuyen|bao nhieu phan tram) /.test(t)
      || /[=^√∫]|\bx\s*\^?2\b/.test(raw);
  }
  // Những câu rõ ràng cần AI (viết hộ, dịch, giải thích "tại sao", so sánh, lời khuyên dài): hỏi AI trước,
  // không để luật bắt từ khoá ("góp", "vé", "biển"…) chộp mất. Lệnh của app (góp 200k, đổi…, sửa…) không tính.
  let skipOnce = "";
  function aiFirst(text) {
    const raw = String(text);
    if (raw.startsWith("__") || raw === skipOnce) { if (raw === skipOnce) skipOnce = ""; return false; }
    const t = " " + normalized(raw).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim() + " ";
    const n = t.trim().split(" ").length;
    if (/^ (gop|dong|nop|rut|doi|sua|chinh|them|bo|xoa|reset|dat lai|khoi phuc) /.test(t) || / (gop|dong|nop) \d/.test(t)) return false;
    const write = / (viet|soan|thao) (giup|ho|cho|mot|1|loi|tin|bai|doan|email|thu|status|caption)|loi nhan|tin nhan (ru|nhac|moi)|caption|bai dang /.test(t);
    const translate = / (dich|translate) (sang|ra|giup|cau|doan|tieng)/.test(t);
    const explain = n >= 5 && / (tai sao|vi sao|giai thich|y nghia|lich su cua|nguon goc) /.test(t);
    const compare = n >= 6 && / (so sanh|khac nhau|hay hon|tot hon|cai nao (tot|thoai mai|hon|nen)|nen chon .+ hay) /.test(t);
    return write || translate || explain || compare;
  }
  function answerFirst(text, rest) {
    if (!enabled() || !aiFirst(text)) return false;
    return answer(text, () => { skipOnce = String(text); rest(text); });
  }
  return { answer, answerFirst, aiFirst, ask, tidy, enabled, looksLikeQuestion, isSideQuestion, MODELS, EFFORTS, pref, setPref, labelOf };
})();

// Khi quy tắc không hiểu: hỏi AI trước, AI lỗi thì quay về câu "chưa bắt được ý"
if (typeof Talk !== "undefined") {
  const fallback0 = Talk.fallback;
  Talk.fallback = function (text) {
    if (SongAI.enabled() && String(text).trim().length >= 4 && !String(text).startsWith("__")) {
      return SongAI.answer(text, () => fallback0(text));
    }
    return fallback0(text);
  };
}
