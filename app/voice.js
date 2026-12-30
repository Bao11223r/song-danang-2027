/* Nói chuyện với Sóng bằng giọng (lấy ý tưởng từ bản thử Sóng 2.1):
   - Nút 🎤 trên thanh chat: nói tiếng Việt, Sóng nhận chữ rồi gửi luôn.
   - Câu hỏi bằng giọng thì câu trả lời kế tiếp của Sóng được đọc thành tiếng (vi-VN). Bấm 🎤 lần nữa hoặc gõ phím là dừng đọc.
   Dùng Web Speech có sẵn trong trình duyệt, không gửi âm thanh đi đâu khác. Máy không hỗ trợ thì không hiện nút. */
(() => {
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const form = document.getElementById("composer"), input = document.getElementById("input");
  if (!form || !input || !Rec) return;
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "voice-btn"; btn.id = "voiceBtn";
  btn.setAttribute("aria-label", "Nói với Sóng"); btn.textContent = "🎤";
  form.insertBefore(btn, input);
  let rec = null, speakNext = false;
  // Giao diện tiếng Anh: nghe và đọc theo giọng tiếng Anh của máy
  const locale = () => typeof SongI18n !== "undefined" && SongI18n.on() ? ((navigator.language || "").startsWith(SongI18n.lang()) ? navigator.language : "en-US") : "vi-VN";

  const plain = (html) => { const d = document.createElement("div"); d.innerHTML = html; d.querySelectorAll(".hint, .chips, a").forEach((x) => x.remove()); return d.textContent.replace(/\s+/g, " ").trim(); };
  function speak(text) {
    if (!window.speechSynthesis || !text) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.slice(0, 1200));
      const code = locale();
      u.lang = code;
      const vi = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(code.slice(0, 2)));
      if (vi) u.voice = vi;
      speechSynthesis.speak(u);
    } catch {} // máy không đọc được thì thôi, không làm hỏng trò chuyện
  }
  const stop = () => { try { speechSynthesis?.cancel(); } catch {} };

  // Câu trả lời đầu tiên sau một câu hỏi bằng giọng thì đọc lên
  const bot0 = bot;
  bot = function (html, chips) {
    const r = bot0.call(this, html, chips);
    if (speakNext && typeof html === "string" && !/class="typing"/.test(html)) { speakNext = false; speak(plain(html)); }
    return r;
  };

  btn.addEventListener("click", () => {
    stop();
    if (rec) { rec.abort(); return; }
    rec = new Rec();
    rec.lang = locale(); rec.interimResults = true; rec.maxAlternatives = 1;
    btn.classList.add("on"); btn.setAttribute("aria-label", "Đang nghe… bấm để dừng");
    let finalText = "";
    rec.onresult = (e) => {
      const r = [...e.results];
      finalText = r.map((x) => x[0].transcript).join(" ").trim();
      input.value = finalText;
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") bot("Sóng chưa được phép dùng micro. Bạn cho phép micro trong cài đặt trình duyệt rồi thử lại nha 🎤");
    };
    rec.onend = () => {
      rec = null; btn.classList.remove("on"); btn.setAttribute("aria-label", "Nói với Sóng");
      if (finalText) { speakNext = true; form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event("submit", { cancelable: true })); }
    };
    try { rec.start(); } catch { rec = null; btn.classList.remove("on"); }
  });
  input.addEventListener("keydown", stop);
  document.addEventListener("visibilitychange", () => document.hidden && stop());
})();
