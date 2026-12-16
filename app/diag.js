/* SongDiag: chạy thật thì phải biết lỗi trước khi người dùng chụp màn hình.
   1. Ghi lỗi JavaScript, câu Sóng không trả lời được, lần AI lỗi, ảnh không tải được.
      Gửi ẩn danh vào Firestore "feedback" (chỉ tạo, app không đọc lại được), mỗi máy tối đa 25 bản ghi/ngày, bỏ trùng.
      Người dùng tắt được trong Cài đặt ("Gửi báo lỗi ẩn danh"). Không gửi thu nhập, mật khẩu; câu hỏi cắt còn 200 ký tự.
   2. Bảo đảm mọi tin người dùng gõ đều có câu trả lời: sau 2,5 giây mà Sóng không nói gì (không gõ, không hỏi xác nhận,
      không chuyển tab) thì Sóng trả lời bằng đường dự phòng (AI hoặc câu hỏi lại), và ghi lại để sửa. */
const SongDiag = (() => {
  const KEY = "song.diag.queue", DAY = "song.diag.day";
  const off = () => { try { return U()?.profile?.diagOff === true; } catch { return false; } };
  let lastUser = "";
  const seen = new Set();

  function budget() {
    const today = new Date().toISOString().slice(0, 10);
    let d; try { d = JSON.parse(localStorage.getItem(DAY) || "{}"); } catch { d = {}; }
    if (d.day !== today) d = { day: today, n: 0 };
    if (d.n >= 25) return false;
    d.n++; try { localStorage.setItem(DAY, JSON.stringify(d)); } catch {}
    return true;
  }
  function record(kind, text, extra = {}) {
    if (off()) return;
    const sig = kind + "|" + String(text).slice(0, 120);
    if (seen.has(sig) || !budget()) return;
    seen.add(sig);
    const item = { kind, text: String(text).slice(0, 900), q: String(extra.q ?? lastUser).replace(/\d{6,}/g, "###").slice(0, 200),
      a: String(extra.a || "").slice(0, 500), want: (navigator.userAgent.match(/iPhone|iPad|Android|Macintosh|Windows/)?.[0] || "?") + (matchMedia("(display-mode: standalone)").matches ? " · app" : " · web"),
      at: new Date().toISOString() };
    let q; try { q = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { q = []; }
    q.push(item); try { localStorage.setItem(KEY, JSON.stringify(q.slice(-40))); } catch {}
    flush();
  }
  async function flush() {
    if (off() || typeof Cloud === "undefined" || !Cloud.active?.()) return;
    let q; try { q = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return; }
    if (!q.length) return;
    const keep = [];
    for (const it of q) {
      try { await Cloud.db.add("feedback", { ...it, v: String(document.querySelector('script[src^="app.js"]')?.src.split("v=")[1] || ""), by: Cloud.uid() }); }
      catch { keep.push(it); }
    }
    try { localStorage.setItem(KEY, JSON.stringify(keep)); } catch {}
  }

  window.addEventListener("error", (e) => {
    if (e.target && e.target !== window && e.target.tagName === "IMG") return record("auto-image", e.target.currentSrc || e.target.src || "");
    if (!e.message) return;
    record("auto-error", `${e.message} @ ${String(e.filename || "").split("/").pop()}:${e.lineno}:${e.colno}`);
  }, true);
  window.addEventListener("unhandledrejection", (e) => record("auto-error", "Promise: " + String(e.reason?.message || e.reason).slice(0, 300)));

  // Mọi tin gõ tay đều phải có hồi đáp
  function watchReply(text) {
    lastUser = String(text);
    if (lastUser.startsWith("__") || typeof msgs === "undefined") return;
    const before = msgs.querySelectorAll(".msg.bot:not(.is-typing)").length, tab = document.querySelector(".tab.active")?.dataset.tab;
    setTimeout(() => {
      const now = msgs.querySelectorAll(".msg.bot:not(.is-typing)").length;
      const busy = msgs.querySelector(".is-typing") || document.querySelector("dialog[open]") || document.querySelector(".tab.active")?.dataset.tab !== tab;
      if (now > before || busy) return;
      record("unanswered", "Sóng không trả lời", { q: text });
      if (typeof Talk !== "undefined" && Talk.fallback) Talk.fallback(text);
    }, window.__songFast ? 900 : 2500);
  }
  return { record, flush, watchReply };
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
    if (!(typeof SongAI !== "undefined" && SongAI.enabled())) SongDiag.record("unclear", "Sóng chưa hiểu (không có AI)", { q: text });
    return r;
  };
}
addEventListener("load", () => setTimeout(() => SongDiag.flush(), 8000));
