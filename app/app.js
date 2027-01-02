/* =========================================================
   Sóng – trợ lý AI cá nhân để dành tiền đi Đà Nẵng
   Phần cuối: đăng nhập, vào app, chuyển tab. Các phần khác nằm ở app-core.js … app-tabs.js (xem ARCHITECTURE.md).
   ========================================================= */
/* ---------------- Đăng nhập / đăng ký ---------------- */
$(".app").inert=true;
let authMode = "login";
setupVault();
const honor = () => ({ male: "Anh", female: "Chị" })[P().gender] || "Bạn";
function enterApp() {
  const u0 = U();
  u0.logins = (u0.logins || 0) + 1;
  $("#auth").hidden = true;
  unrenderedPanels.add("menu");
  $(".app").inert=false;
  msgs.innerHTML = "";
  HotelAdvice.reset();
  if (flow === "hotelAdvice") flow = null;
  if (typeof Talk !== "undefined") Talk.reset();
  switchTab("chat");
  const p = P();
  if (p.onboarded && (!p.occupation || !p.freq || !p.travel || !p.styles || !p.budget || !OCCUPATION[p.occupation])) { p.onboarded = false; saveDb(); } // tài khoản cũ: hỏi bổ sung
  refreshAll();
  if (typeof SongBilling !== "undefined") SongBilling.start();
  wave();
  if (typeof SongVN !== "undefined" && SongVN.start()) return; // chưa chọn nơi đi, hoặc đang mở chuyến khác Đà Nẵng
  startTrip();
}
// Làm quen rồi lập quỹ (người mới), hoặc mở Tổng quan (đã có kế hoạch)
function startTrip(tab = null, back = false) {
  const u0 = U(), p = P();
  if (!p.onboarded) {
    if (!p.name) {
      if (SongTrip.place()) bot(`${esc(SongTrip.hi())} Bạn chọn ngày đi và ngày về ở Tổng quan trước nhé. Sau đó mình hỏi vài câu để tính quỹ cho bạn.`);
      else bot("Chào mừng bạn đến với app <b>Việt Nam</b>! 👋 Mình là Sóng, người bạn đường về biển. Bạn chọn ngày đi và ngày về ở Tổng quan trước để mình tính thời gian ở Đà Nẵng. Sau đó mình hỏi vài câu để lập kế hoạch chi phí và lịch góp riêng nha!");
      if (!currentTrip(u0).confirmed) switchTab("overview");
    } else if (SongTrip.place()) bot(esc(SongTrip.hi()));
    else if (back) return switchTab("chat"); 
    if (!nextStep()) return finishSurvey();
    return ask(nextStep());
  }
  let nextTab = tab || "overview";
  try {
    const savedTab = sessionStorage.getItem("song.updateTab");
    sessionStorage.removeItem("song.updateTab");
    if (["overview", "chat", "menu", "explore", "profile", "admin", "settings"].includes(savedTab)) nextTab = savedTab;
  } catch {}
  switchTab(nextTab);
  if (back) return; // quay lại chuyến đã nói chuyện trong phiên này: giữ nguyên đoạn chat
  greet();
  maybeNotify();
}
