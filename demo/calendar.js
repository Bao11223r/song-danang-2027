const appleMobile = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const calendarLabel = () => appleMobile() ? "Thêm vào Lịch iPhone" : "Tạo lịch nhắc";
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
  const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Song//Da Nang 2027//VI","CALSCALE:GREGORIAN","X-WR-CALNAME:Sóng · Quỹ Đà Nẵng"];
  for (const {date,amount} of items) {
    const start=dateKey(date)+"T"+twoDigits(date.getHours())+twoDigits(date.getMinutes())+"00";
    const title="Sóng · Góp quỹ Đà Nẵng"+(showMoney?" · "+fmt(amount):"");
    lines.push("BEGIN:VEVENT","UID:"+calendarId+"-"+dateKey(date)+"@song-danang",
      "DTSTAMP:"+stamp,"DTSTART:"+start,"DURATION:PT15M","TRANSP:TRANSPARENT",
      "CLASS:PRIVATE","SUMMARY:"+title);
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
function downloadIcs() {
  const u=U();
  if (!u?.profile.onboarded) return;
  const dialog=$("#calendarDialog"), time=$("#remindTime"), early=$("#earlyAlarm");
  const share=$("#shareCalendar"), save=$("#saveCalendar"), note=$("#calendarNote");
  const filename="Song-Da-Nang-2027.ics", type="text/calendar";
  const now=new Date();
  const items=()=>reminders(schedule(u),paid(u),time.value, new Date());
  const preview=()=>{
    const events=time.value?items():[];
    $("#calendarPreview").textContent=!time.value?"Chọn giờ bạn muốn được nhắc.":
      !events.length?"Bạn đã góp đủ quỹ rồi! Không còn kỳ nào cần nhắc.":
      events.length+" sự kiện · Lần đầu "+events[0].date.toLocaleDateString("vi-VN")+" lúc "+time.value;
    save.disabled=share.disabled=!events.length;
    early.disabled=!events.some(e=>e.date-now>3*86400000);
    note.textContent="";
  };
  time.value="20:00";
  early.checked=freqOf(u)!=="day";
  $("#includeAmount").checked=false;
  $("#calendarTitle").textContent=calendarLabel();
  $("#calendarHelp").textContent=appleMobile()
    ? "Mở tệp .ics và chọn Thêm tất cả nếu máy hiển thị tùy chọn này. Nếu Safari chỉ tải tệp, hãy gửi tệp cho chính bạn qua Mail rồi mở tệp đính kèm trong Mail để nhập vào Lịch."
    : "Mở tệp .ics trong ứng dụng lịch hoặc nhập tệp vào Google Calendar. Trên iPhone, bạn có thể mở tệp đính kèm trong Mail.";
  share.hidden=!appleMobile() || !navigator.share || !navigator.canShare?.({files:[new File(["BEGIN:VCALENDAR"],filename,{type})]});
  time.oninput=preview;
  const make=()=>{
    const events=items();
    if (!events.length || !time.value) {preview();return;}
    return calendarFile(events,new Date(),early.checked,$("#includeAmount").checked,u.calendarId||"trip2027");
  };
  save.onclick=()=>{
    const content=make();
    if (!content) return;
    downloadFile(filename,content,type+";charset=utf-8");
    note.textContent="Hãy mở tệp vừa tải và xác nhận thêm sự kiện trong ứng dụng lịch.";
  };
  share.onclick=async()=>{
    const content=make();
    if (!content) return;
    try {
      await navigator.share({files:[new File([content],filename,{type})]});
      note.textContent="Kiểm tra và xác nhận sự kiện trong Lịch để hoàn tất.";
    } catch (e) {
      if (e.name!=="AbortError") note.textContent="Máy chưa chia sẻ được tệp này. Bạn hãy chọn Tải tệp .ics.";
    }
  };
  preview();
  dialog.showModal();
}
