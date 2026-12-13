const appleMobile = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const calendarLabel = () => U()?.calendarLink ? "📅 Cập nhật Lịch" : appleMobile() ? "📅 Liên kết Lịch iPhone" : "📅 Liên kết lịch điện thoại";
const APP_URL = "https://bao11223r.github.io/song-danang-2027/app/";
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
// Những kỳ đã đưa vào Lịch được nhớ lại, lần cập nhật sau chỉ thêm kỳ mới để không bị trùng sự kiện.
function calendarPending(u, time) {
  const link = u.calendarLink;
  const all = reminders(schedule(u), paid(u), time || link?.time || "20:00", new Date());
  const added = new Set(link?.keys || []);
  return { all, fresh: all.filter((e) => !added.has(dateKey(e.date))) };
}
function calendarCheck() {
  const u = U();
  if (!u?.calendarLink || !u.profile.onboarded || calendarCheck.shown) return;
  const { fresh } = calendarPending(u);
  if (!fresh.length) return;
  calendarCheck.shown = true;
  bot(`📅 Có <b>${fresh.length}</b> kỳ góp quỹ mới chưa có trong Lịch ${appleMobile() ? "iPhone" : "điện thoại"} của bạn. Bấm để Sóng điền thêm nhé.`,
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
  const now=new Date();
  const events=()=>time.value?calendarPending(u,time.value)[link?"fresh":"all"]:[];
  const preview=()=>{
    const ev=events();
    $("#calendarPreview").textContent=!time.value?"Chọn giờ bạn muốn được nhắc.":
      !ev.length?(link?"Lịch của bạn đã có đủ các kỳ góp quỹ, chưa cần thêm gì.":"Bạn đã góp đủ quỹ rồi! Không còn kỳ nào cần nhắc."):
      (link?"Sẽ thêm ":"Sẽ tạo ")+ev.length+" sự kiện · gần nhất "+ev[0].date.toLocaleDateString("vi-VN")+" lúc "+time.value;
    save.disabled=share.disabled=!ev.length||!consent.checked;
    early.disabled=!ev.some(e=>e.date-now>3*86400000);
    note.textContent="";
  };
  time.value=link?.time||"20:00";
  early.checked=link?link.early:freqOf(u)!=="day";
  money.checked=!!link?.money;
  consent.checked=!!link;
  $("#calendarTitle").textContent=link?(iphone?"Cập nhật Lịch iPhone":"Cập nhật lịch điện thoại"):(iphone?"Liên kết với Lịch iPhone":"Liên kết với lịch điện thoại");
  status.hidden=!link;
  if (link) status.textContent="✅ Đã liên kết từ "+new Date(link.at).toLocaleDateString("vi-VN")+" · nhắc lúc "+link.time+" · "+(link.keys?.length||0)+" sự kiện đã điền.";
  unlink.hidden=!link;
  save.textContent=link?"🔄 Thêm kỳ mới vào Lịch":"📅 Thêm vào Lịch";
  $("#calendarHelp").textContent=iphone
    ? "Nếu iPhone chỉ hiện nút tải xuống: bấm Tải, mở mục Tải về trong Safari, chạm vào tệp rồi chọn Thêm tất cả."
    : "Máy tính và Android: mở tệp .ics vừa tải bằng Lịch, Outlook hoặc nhập vào Google Calendar.";
  share.hidden=!iphone || !navigator.share || !navigator.canShare?.({files:[new File(["BEGIN:VCALENDAR"],filename,{type})]});
  time.oninput=preview; consent.onchange=preview;
  const make=()=>{
    const ev=events();
    if (!ev.length || !time.value || !consent.checked) {preview();return null;}
    return {ev, content:calendarFile(ev,new Date(),early.checked,money.checked,u.calendarId||"trip2027")};
  };
  const remember=(ev)=>{
    const keys=new Set(link?.keys||[]);
    ev.forEach(e=>keys.add(dateKey(e.date)));
    u.calendarLink={time:time.value,early:early.checked,money:money.checked,keys:[...keys],at:link?.at||new Date().toISOString()};
    saveDb(); refreshAll();
  };
  save.onclick=()=>{
    const made=make(); if (!made) return;
    openCalendarFile(made.content,filename);
    remember(made.ev);
    note.textContent=iphone
      ? "Đã mở app Lịch ✅ Chọn “Thêm tất cả” để hoàn tất. Khi lịch đóng quỹ thay đổi, Sóng sẽ nhắc bạn cập nhật."
      : "Đã tải tệp lịch ✅ Mở tệp để thêm sự kiện. Khi lịch đóng quỹ thay đổi, Sóng sẽ nhắc bạn cập nhật.";
    save.disabled=true;
  };
  share.onclick=async()=>{
    const made=make(); if (!made) return;
    try {
      await navigator.share({files:[new File([made.content],filename,{type})]});
      remember(made.ev);
      note.textContent="Chọn app Lịch rồi bấm “Thêm tất cả” để hoàn tất.";
    } catch (e) {
      if (e.name!=="AbortError") note.textContent="Máy chưa chia sẻ được tệp này. Bạn bấm “Thêm vào Lịch” nhé.";
    }
  };
  unlink.onclick=()=>{
    delete u.calendarLink; saveDb(); refreshAll(); dialog.close();
    bot("Đã huỷ liên kết lịch. Các sự kiện đã thêm vẫn còn trong app Lịch, bạn có thể xoá chúng ở đó (tên “Sóng · Góp quỹ Đà Nẵng”).",menuChips());
  };
  preview();
  dialog.showModal();
}
