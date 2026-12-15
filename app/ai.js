/* Lớp AI dự phòng: chỉ dùng khi các quy tắc của Sóng không hiểu câu hỏi.
   Tắt mặc định. Bật bằng cách điền SONG_AI_URL (địa chỉ worker/song-ai.js đã triển khai) ở dưới.
   Gửi đi: câu hỏi, 6 tin gần nhất và bối cảnh tối thiểu (tên, tháng đi, phương tiện, quỹ, đã góp, số người).
   Không gửi thu nhập, mật khẩu hay dữ liệu người khác. Mọi việc ghi tiền vẫn do quy tắc của Sóng làm. */
const SONG_AI_URL = window.__songAIUrl || "https://song-ai.hoangvanbao0811.workers.dev"; // điền địa chỉ worker vào chuỗi rỗng, ví dụ "https://song-ai.<tên-tài-khoản>.workers.dev" (__songAIUrl chỉ để bộ kiểm tra dùng)

const SongAI = (() => {
  let off = false; // tắt tạm nếu máy chủ báo hết lượt hoặc lỗi liên tục
  let fails = 0;
  const enabled = () => !!SONG_AI_URL && !off && typeof Cloud !== "undefined" && Cloud.active() && !!Cloud.idToken;
  const plain = (el) => (el.innerText || "").replace(/\s+/g, " ").trim();
  function history() {
    return [...msgs.querySelectorAll(".msg:not(.is-typing)")].slice(-7, -1)
      .map((m) => ({ role: m.classList.contains("user") ? "user" : "assistant", text: plain(m).slice(0, 400) }));
  }
  function context() {
    try {
      const u = U(), p = u.profile;
      const base = { app: "Sóng do Hoàng Văn Bảo (sinh viên Trường Đại học Công nghệ, ĐHQG Hà Nội) tự code ra", name: p.name || null, onboarded: !!p.onboarded, couple: typeof Team !== "undefined" && Team.isCouple ? Team.isCouple() : false };
      if (!p.onboarded) return base;
      const plan = computePlan(u);
      return { ...base, tripMonth: Season.tripMonth(), departure: P().departDate || null, travel: p.travel, carrier: p.carrier,
        fund: plan.fund, paid: paid(u), left: remaining(u), months: p.months, styles: p.styles, bana: p.bana,
        people: (p.lodging?.groups || []).reduce((a, b) => a + b, 0) || null };
    } catch { return {}; }
  }
  // Hỏi AI, trả về câu trả lời (chuỗi) hoặc ném lỗi. Dùng chung cho khung chat riêng và khung chat nhóm.
  async function ask(text, hist = history()) {
    if (!enabled()) throw new Error("off");
    const r = await fetch(SONG_AI_URL, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + await Cloud.idToken() },
      body: JSON.stringify({ question: String(text).slice(0, 600), history: hist, context: context() }) });
    if (r.status === 429) { off = true; throw new Error("limit"); }
    if (!r.ok) { if (++fails >= 3) off = true; throw new Error("http " + r.status); }
    const { reply } = await r.json();
    if (!reply) throw new Error("empty");
    fails = 0;
    return reply;
  }
  // Trả về true nếu đã nhận việc trả lời (kể cả khi đang chờ AI)
  function answer(text, fallback, after) {
    if (!enabled()) return false;
    const typing = addMsg('<span class="typing" aria-label="Sóng đang nghĩ"><i></i><i></i><i></i></span>', "bot");
    typing.classList.add("is-typing");
    ask(text).then((reply) => {
      typing.remove();
      bot(esc(reply).replace(/\n+/g, "<br>") + `<br><span class="hint">✨ Sóng trả lời bằng AI, có thể chưa chính xác. Thấy sai thì nhắn “sai rồi” nha.</span>`, after ? [] : menuChips());
      if (after) setTimeout(after, 600);
    }).catch(() => { typing.remove(); fallback(); });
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
  return { answer, ask, enabled, looksLikeQuestion, isSideQuestion };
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
