/* SongDiag: biết lỗi kỹ thuật và không để tin nhắn nào bị bỏ lửng.
   1. Báo lỗi TẮT SẴN, người dùng tự bật trong Cài đặt. Khi bật chỉ gửi: loại sự kiện, thông báo lỗi đã lược chữ trong ngoặc
      và số, vị trí trong mã, loại thiết bị, phiên bản. Không bao giờ gửi câu hỏi, câu trả lời, tên hay số tiền.
      Hàng đợi tách theo từng tài khoản; đổi tài khoản không gửi nhầm, tắt là xóa ngay. Tối đa 25 bản ghi mỗi ngày.
   2. Mọi tin người dùng gõ đều có câu trả lời: sau 2,5 giây mà Sóng không nói gì thì trả lời bằng đường dự phòng. */
const SongDiag = (() => {
  const DAY = "song.diag.day", LEGACY = "song.diag.queue";
  try { localStorage.removeItem(LEGACY); } catch {} // hàng đợi cũ dùng chung cho cả máy và có trích đoạn chat
  const uid = () => { try { return (Cloud.active?.() && Cloud.uid?.()) || null; } catch { return null; } };
  const on = () => { try { return U()?.profile?.diagOn === true; } catch { return false; } };
  const key = (id) => "song.diag.q." + id;
  const read = (id) => { try { return JSON.parse(localStorage.getItem(key(id)) || "[]"); } catch { return []; } };
  const scrub = (s) => String(s).replace(/(["'“‘`]).*?["'”’`]/g, "$1…$1").replace(/[?#]\S*/g, "").replace(/\d[\d.,]{3,}/g, "#").slice(0, 200);
  const seen = new Set();

  function budget() {
    const today = new Date().toISOString().slice(0, 10);
    let d; try { d = JSON.parse(localStorage.getItem(DAY) || "{}"); } catch { d = {}; }
    if (d.day !== today) d = { day: today, n: 0 };
    if (d.n >= 25) return false;
    d.n++; try { localStorage.setItem(DAY, JSON.stringify(d)); } catch {}
    return true;
  }
  function record(kind, text) {
    const id = uid();
    if (!id || !on()) return;
    const clean = scrub(text), sig = id + "|" + kind + "|" + clean;
    if (seen.has(sig) || !budget()) return;
    seen.add(sig);
    const item = { kind, text: clean, q: "", a: "", want: (navigator.userAgent.match(/iPhone|iPad|Android|Macintosh|Windows/)?.[0] || "?") + (matchMedia("(display-mode: standalone)").matches ? " · app" : " · web"),
      at: new Date().toISOString() };
    try { localStorage.setItem(key(id), JSON.stringify([...read(id), item].slice(-40))); } catch {}
    flush();
  }
  let sending = false;
  async function flush() {
    const id = uid();
    if (!id || !on() || sending) return;
    sending = true;
    try {
      for (let q = read(id); q.length; q = read(id)) {
        if (uid() !== id || !on()) return;
        await Cloud.db.add("feedback", { ...q[0], v: String(document.querySelector('script[src^="app.js"]')?.src.split("v=")[1] || ""), by: id });
        localStorage.setItem(key(id), JSON.stringify(read(id).slice(1)));
      }
    } catch {} finally { sending = false; }
  }
  // Tắt báo lỗi: xóa luôn những gì chưa gửi
  function changed() { const id = uid(); if (id && !on()) try { localStorage.removeItem(key(id)); } catch {} }

  window.addEventListener("error", (e) => {
    if (e.target && e.target !== window && e.target.tagName === "IMG") return record("auto-image", e.target.currentSrc || e.target.src || "");
    if (!e.message) return;
    record("auto-error", `${e.message} @ ${String(e.filename || "").split("/").pop()}:${e.lineno}:${e.colno}`);
  }, true);
  window.addEventListener("unhandledrejection", (e) => record("auto-error", "Promise: " + String(e.reason?.message || e.reason).slice(0, 300)));

  // Mọi tin gõ tay đều phải có hồi đáp
  function watchReply(text) {
    if (String(text).startsWith("__") || typeof msgs === "undefined") return;
    const before = msgs.querySelectorAll(".msg.bot:not(.is-typing)").length, tab = document.querySelector(".tab.active")?.dataset.tab, trip = typeof U === "function" && U() ? P().trip : null;
    setTimeout(() => {
      const now = msgs.querySelectorAll(".msg.bot:not(.is-typing)").length;
      const busy = msgs.querySelector(".is-typing") || document.querySelector("dialog[open]") || document.querySelector(".tab.active")?.dataset.tab !== tab;
      if (now > before || busy || !U() || P().trip !== trip) return; // đã sang chuyến khác: đoạn chat là của chuyến mới
      record("unanswered", "Sóng không trả lời");
      if (SongTrip.place()) return; // nhân vật khác Sóng không dùng bộ trả lời riêng của Đà Nẵng
      if (typeof Talk !== "undefined" && Talk.fallback) Talk.fallback(text);
    }, window.__songFast ? 900 : 2500);
  }
  return { record, flush, watchReply, changed };
})();

// Gắn vào luồng chat (sau khi app-chat.js, talk.js, ai.js đã nạp)
if (typeof handle === "function") {
  const handle0 = handle;
  handle = function (text, label) { const r = handle0.apply(this, arguments); SongDiag.watchReply(text); return r; };
}
if (typeof Talk !== "undefined" && Talk.fallback) {
  const fb = Talk.fallback;
  Talk.fallback = function (text) {
    const r = fb.call(this, text);
    // Không có AI (hết lượt, lỗi mạng): Sóng chỉ hỏi lại được, ghi lại câu này để dạy thêm luật
    if (!(typeof SongAI !== "undefined" && SongAI.enabled())) SongDiag.record("unclear", "Sóng chưa hiểu (không có AI)");
    return r;
  };
}
addEventListener("load", () => setTimeout(() => SongDiag.flush(), 8000));
