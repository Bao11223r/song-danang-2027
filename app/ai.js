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
    const u = U(), p = u.profile, plan = computePlan(u);
    return { name: p.name, tripMonth: Season.tripMonth(), departure: P().departDate || null, travel: p.travel, carrier: p.carrier,
      fund: plan.fund, paid: paid(u), left: remaining(u), months: p.months, styles: p.styles, bana: p.bana,
      people: (p.lodging?.groups || []).reduce((a, b) => a + b, 0) || null, couple: typeof Team !== "undefined" && Team.isCouple ? Team.isCouple() : false };
  }
  // Trả về true nếu đã nhận việc trả lời (kể cả khi đang chờ AI)
  function answer(text, fallback) {
    if (!enabled()) return false;
    const typing = addMsg('<span class="typing" aria-label="Sóng đang nghĩ"><i></i><i></i><i></i></span>', "bot");
    typing.classList.add("is-typing");
    (async () => {
      try {
        const r = await fetch(SONG_AI_URL, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + await Cloud.idToken() },
          body: JSON.stringify({ question: String(text).slice(0, 600), history: history(), context: context() }) });
        if (r.status === 429) { off = true; throw new Error("limit"); }
        if (!r.ok) throw new Error("http " + r.status);
        const { reply } = await r.json();
        if (!reply) throw new Error("empty");
        fails = 0;
        typing.remove();
        bot(esc(reply).replace(/\n+/g, "<br>") + `<br><span class="hint">✨ Sóng trả lời bằng AI, có thể chưa chính xác. Thấy sai thì nhắn “sai rồi” nha.</span>`, menuChips());
      } catch {
        if (++fails >= 3) off = true;
        typing.remove();
        fallback();
      }
    })();
    return true;
  }
  return { answer, enabled };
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
