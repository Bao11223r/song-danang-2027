const appleMobile = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const calendarLabel = () => U()?.calendarLink ? "📅 Cập nhật Lịch" : appleMobile() ? "📅 Liên kết Lịch iPhone" : "📅 Liên kết lịch điện thoại";
const APP_URL = "https://bao11223r.github.io/song-danang-2027/";
const twoDigits = n => String(n).padStart(2,"0");
function dateKey(d) {
  return [d.getFullYear(),twoDigits(d.getMonth()+1),twoDigits(d.getDate())].join("");
}

// A floating local time keeps the selected hour in the phone's time zone.
function reminders(rows,paidAmount,time,now) {
  const unique=new Map();
  const [hour,minute]=time.split(":").map(Number);
  for (const row of rows) {
    const amount=Math.min(row.amount,row.cum-paidAmount);
    if (amount<=0) continue;
    const date=new Date(Math.max(row.date.getTime(),now.getTime()));
    date.setHours(hour,minute,0,0);
    if (date<=now) date.setDate(date.getDate()+1);
    const key=dateKey(date);
    const old=unique.get(key);
    unique.set(key,{date,amount:amount+(old?.amount||0)});
  }
  return [...unique.values()];
}

// RFC 5545 lines are limited by UTF-8 bytes, not character count.
function foldCalendarLine(line) {
  const encoder=new TextEncoder();
  let result="",size=0;
  for (const ch of line) {
    const bytes=encoder.encode(ch).length;
    if (size+bytes>75) {result+="\r\n ";size=1;}
    result+=ch;
    size+=bytes;
  }
  return result;
}
function calendarFile(items,now,early,showMoney,calendarId) {
  const stamp=now.toISOString().slice(0,19).replace(/[-:]/g,"")+"Z";
  const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Song//Da Nang 2027//VI","CALSCALE:GREGORIAN","METHOD:PUBLISH","X-WR-CALNAME:Sóng · Quỹ Đà Nẵng"];
  for (const {date,amount} of items) {
    const start=dateKey(date)+"T"+twoDigits(date.getHours())+twoDigits(date.getMinutes())+"00";
    const title="Sóng · Góp quỹ Đà Nẵng"+(showMoney?" · "+fmt(amount):"");
    lines.push("BEGIN:VEVENT","UID:"+calendarId+"-"+dateKey(date)+"@song-danang",
      "DTSTAMP:"+stamp,"DTSTART:"+start,"DURATION:PT15M","TRANSP:TRANSPARENT",
      "CLASS:PRIVATE","SUMMARY:"+title,
      "DESCRIPTION:Đến kỳ góp quỹ đi Đà Nẵng"+(showMoney?" ("+fmt(amount)+")":"")+". Nếu đã đóng đủ kỳ này thì bỏ qua nhé. Mở Sóng: "+APP_URL,
      "URL:"+APP_URL);
    const alarm=trigger=>lines.push("BEGIN:VALARM","TRIGGER:"+trigger,"ACTION:DISPLAY","DESCRIPTION:"+title,"END:VALARM");
    const before=new Date(date);
    before.setDate(before.getDate()-3);
    if (early && before>now) alarm("-P3D");
    alarm("PT0M");
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(foldCalendarLine).join("\r\n")+"\r\n";
}
// Mở tệp lịch: iPhone/iPad hiện ngay bảng "Thêm vào Lịch", máy khác tải tệp .ics.
function openCalendarFile(content, filename) {
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  if (appleMobile()) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.target = "_blank"; a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 120000);
    return;
  }
  downloadFile(filename, content, "text/calendar;charset=utf-8");
}
function calendarEntry(event, settings) {
  return {
    date: dateKey(event.date),
    time: settings.time,
    amount: event.amount,
    early: settings.early,
    money: settings.money
  };
}
function calendarPending(u, settings) {
  const link = u.calendarLink;
  settings ??= { time: link?.time || "20:00", early: !!link?.early, money: !!link?.money };
  const all = reminders(schedule(u), paid(u), settings.time, new Date());
  const confirmed = new Map((link?.confirmed || []).map(entry => [entry.date, entry]));
  const fresh = all.filter(event => {
    const old = confirmed.get(dateKey(event.date));
    return !old || old.time !== settings.time || old.amount !== event.amount ||
      old.early !== settings.early || old.money !== settings.money;
  });
  return { all, fresh };
}
function calendarCheck() {
  const u = U();
  if (!u?.calendarLink || !u.profile.onboarded) return;
  const { fresh } = calendarPending(u);
  const signature = JSON.stringify([db.session, fresh.map(event => [dateKey(event.date), event.amount])]);
  if (!fresh.length || calendarCheck.shown === signature) return;
  calendarCheck.shown = signature;
  bot(`📅 Có <b>${fresh.length}</b> kỳ góp quỹ cần thêm hoặc cập nhật trong Lịch ${appleMobile() ? "iPhone" : "điện thoại"} của bạn. Bấm để Sóng điền thêm nhé.`,
    [{ label: "🔄 Cập nhật Lịch", value: "__ics" }, ...menuChips().slice(0, 2)]);
}
function downloadIcs() {
  const u=U();
  if (!u?.profile.onboarded) return;
  const dialog=$("#calendarDialog"), time=$("#remindTime"), early=$("#earlyAlarm"), money=$("#includeAmount"), consent=$("#calendarConsent");
  const share=$("#shareCalendar"), save=$("#saveCalendar"), note=$("#calendarNote"), status=$("#calendarStatus"), unlink=$("#unlinkCalendar");
  const filename="Song-Da-Nang-2027.ics", type="text/calendar";
  const iphone=appleMobile();
  const link=u.calendarLink;
  const confirmImport = $("#confirmCalendarImport");
  let exported = null, shareAttempt = 0;
  const settings = () => ({time:time.value,early:early.checked,money:money.checked});
  const events = () => time.value ? calendarPending(u, settings()).fresh : [];
  const preview = () => {
    ++shareAttempt;
    exported = null;
    confirmImport.hidden = true;
    const ev = events();
    $("#calendarPreview").textContent = !time.value ? "Chọn giờ bạn muốn được nhắc." :
      !ev.length ? "Không có kỳ cần xuất với các lựa chọn này." :
      ev.length + " sự kiện cần thêm hoặc cập nhật · gần nhất " +
        ev[0].date.toLocaleDateString("vi-VN") + " lúc " + time.value;
    save.disabled = share.disabled = !ev.length || !consent.checked;
    note.textContent = "";
  };
  time.value = link?.time || "20:00";
  early.checked = link ? link.early : freqOf(u) !== "day";
  money.checked = !!link?.money;
  consent.checked = !!link?.confirmed?.length;
  $("#calendarTitle").textContent = iphone ? "Nhắc góp quỹ trên Lịch iPhone" : "Lịch nhắc góp quỹ";
  status.hidden = !link;
  status.textContent = link?.confirmed
    ? "Đã xác nhận nhập " + link.confirmed.length + " sự kiện."
    : "Lịch xuất từ bản cũ chưa có xác nhận nhập. Kiểm tra lịch cũ trước khi thêm lại.";
  unlink.hidden = !link;
  $("#calendarHelp").textContent = iphone
    ? "Mở tệp .ics, chọn Thêm tất cả trong Lịch rồi quay lại Sóng để xác nhận. Nếu iPhone chỉ tải tệp, hãy thử mở tệp từ Mail."
    : "Mở tệp .ics trong ứng dụng Lịch, rồi quay lại Sóng để xác nhận đã nhập.";
  share.hidden = !iphone || !navigator.share || !navigator.canShare?.({files:[new File(["BEGIN:VCALENDAR"],filename,{type})]});
  for (const field of [time,early,money,consent]) field.oninput = preview;
  const make = () => {
    const ev = events();
    if (!ev.length || !time.value || !consent.checked) return null;
    const selection = settings();
    return {selection, entries:ev.map(event => calendarEntry(event,selection)),
      content:calendarFile(ev,new Date(),selection.early,selection.money,u.calendarId||"trip2027")};
  };
  const showConfirmation = (made) => {
    exported = made;
    confirmImport.hidden = false;
    note.textContent = "Sau khi nhập xong trong Lịch, quay lại đây và bấm Tôi đã thêm vào Lịch.";
  };
  save.onclick = () => {
    const made = make();
    if (!made) return;
    openCalendarFile(made.content,filename);
    showConfirmation(made);
  };
  share.onclick = async () => {
    const made = make();
    if (!made) return;
    const attempt = ++shareAttempt;
    try {
      await navigator.share({files:[new File([made.content],filename,{type})]});
      if (attempt === shareAttempt && dialog.open) showConfirmation(made);
    } catch (e) {
      if (attempt === shareAttempt && dialog.open && e.name !== "AbortError")
        note.textContent = "Chưa chia sẻ được tệp. Bạn có thể mở hoặc tải tệp .ics.";
    }
  };
  confirmImport.onclick = async () => {
    if (!exported || confirmImport.disabled) return;
    const batch = exported;
    const previous = u.calendarLink;
    const confirmed = new Map((previous?.confirmed || []).map(entry => [entry.date,entry]));
    batch.entries.forEach(entry => confirmed.set(entry.date,entry));
    u.calendarLink = {...batch.selection, confirmed:[...confirmed.values()]};
    confirmImport.disabled = true;
    try {
      await saveDb();
      if (failed) {
        u.calendarLink = previous;
        note.textContent = "Chưa lưu được xác nhận. Hãy thử lại.";
        return;
      }
      refreshAll();
      preview();
      status.hidden = false;
      status.textContent = "Đã xác nhận nhập " + confirmed.size + " sự kiện.";
      unlink.hidden = false;
    } finally {
      confirmImport.disabled = false;
    }
  };
  unlink.onclick = async () => {
    const previous = u.calendarLink;
    delete u.calendarLink;
    await saveDb();
    if (failed) {
      u.calendarLink = previous;
      note.textContent = "Chưa xóa được trạng thái xác nhận trên Sóng.";
      return;
    }
    refreshAll();
    dialog.close();
    bot("Đã xóa trạng thái xác nhận trong Sóng. Bạn có thể xóa các sự kiện cũ trong ứng dụng Lịch.",menuChips());
  };
  dialog.onclose = () => { ++shareAttempt; exported = null; };
  preview();
  dialog.showModal();
}
