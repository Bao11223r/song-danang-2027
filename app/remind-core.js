/* Quyết định nội dung thông báo nhắc góp quỹ. Dùng chung cho trang (app/reminders.js) và service worker (sw.js).
   rec = { name, paid, rows:[{d:"YYYY-MM-DD", cum}] }, last = ngày đã nhắc gần nhất ("YYYY-MM-DD") */
const RemindCore = (() => {
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const money = (n) => new Intl.NumberFormat("vi-VN").format(Math.round(n)) + "đ";
  const days = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
  function pick(rec, last, now = new Date()) {
    if (!rec || !Array.isArray(rec.rows) || !rec.rows.length) return null;
    const today = ymd(now), tmr = new Date(now); tmr.setDate(tmr.getDate() + 1);
    const tomorrow = ymd(tmr);
    if (last === today) return null;
    const who = rec.name ? rec.name + " ơi, " : "";
    const upto = rec.rows.filter((r) => r.d <= today);
    const due = (upto.length ? upto[upto.length - 1].cum : 0) - (rec.paid || 0);
    if (due > 0) {
      if (upto[upto.length - 1].d === today)
        return { tag: "due-" + today, title: "Việt Nam · Hôm nay đến kỳ góp quỹ 💰", body: `${who}kỳ này cần góp ${money(due)} cho chuyến đi. Góp xong nhớ ghi vào app nhé!` };
      // đang chậm: nhắc lại mỗi 3 ngày cho đỡ phiền
      if (last && days(last, today) < 3) return null;
      return { tag: "late", title: "Việt Nam · Bạn đang chậm góp quỹ ⏳", body: `${who}bạn còn thiếu ${money(due)} so với lịch góp. Mở app Việt Nam để góp hoặc dời kỳ nhé.` };
    }
    const next = rec.rows.find((r) => r.d === tomorrow);
    if (next && next.cum > (rec.paid || 0))
      return { tag: "soon-" + tomorrow, title: "Việt Nam · Ngày mai đến kỳ góp quỹ 🗓️", body: `${who}ngày mai cần góp ${money(next.cum - (rec.paid || 0))}. Chuẩn bị trước cho chuyến đi nha!` };
    return null;
  }
  return { pick, ymd };
})();
