// Proposals stay in memory. A separate, explicit answer is required to apply one.
let proposal = null;
const normalized = text => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").trim();
function remember(u,text) {
  u.dialog = [...(u.dialog || []),text.slice(0,240)].slice(-12);
}
function forecast(u, now = new Date()) {
  const left = remaining(u);
  if (!left) return "Bạn đã đủ quỹ. Hãy kiểm tra lại ngân sách trước ngày đi.";
  const end = new Date(TRIP.departureDate);
  const days = Math.ceil((end-now)/86400000);
  if (days <= 0) return "Đã đến ngày đi. Quỹ còn thiếu " + fmt(left) + ".";
  const age = Math.min(30, Math.floor((now-new Date(u.createdAt))/86400000));
  const needed = "Cần thêm trung bình " + fmt(Math.ceil(left/days)) + "/ngày để đủ quỹ trước chuyến đi.";
  if (age < 7) return needed + " Sóng cần ít nhất 7 ngày lịch sử để dự báo.";
  const recent = sum(u.contributions.filter(c => now-new Date(c.date) <= age*86400000 && new Date(c.date)<=now));
  if (!recent) return needed + " Chưa có khoản góp trong " + age + " ngày qua.";
  const rate = recent/age;
  const missing = Math.ceil(left-rate*days);
  return "Theo mức góp " + fmt(recent) + " trong " + age + " ngày qua, " +
    (missing>0 ? "bạn có thể thiếu " + fmt(missing) + ". " + needed :
      "bạn có thể đủ quỹ sau khoảng " + Math.ceil(left/rate) + " ngày.");
}
function shiftProposal(u, amount) {
  const rows = schedule(u);
  const i = rows.findIndex(r=>r.current);
  if (freqOf(u)!=="month" || i<0 || !rows[i+1] || daysLeft()===0)
    return {error:"Cần lịch tháng và ít nhất một kỳ sau để chuyển phần còn thiếu."};
  const row = rows[i], next = rows[i+1];
  const due = row.cum-paid(u);
  if (due>row.amount) return {error:"Bạn còn nợ kỳ trước. Hãy xử lý khoản đó trước khi đổi lịch."};
  if (amount<0 || !Number.isSafeInteger(amount) || amount>=due)
    return {error:"Kỳ này còn " + fmt(Math.max(0,due)) + ". Không cần chuyển phần thiếu sang kỳ sau."};
  return {i,delta:due-amount, amount, next:next.amount+due-amount, date:next.date.toLocaleDateString("vi-VN")};
}
function propose(text,apply) {
  const snapshot=JSON.stringify(U());
  proposal={snapshot,apply};
  bot(text,[{label:"Đồng ý cập nhật",value:"__apply"},{label:"Hủy",value:"__cancel"}]);
}
function confirmProposal(t) {
  if (!proposal) return false;
  const request=proposal;
  proposal=null;
  if (/^(__cancel|huy|thoi|khong|bo qua)$/.test(t)) { bot("Đã hủy. Dữ liệu giữ nguyên.",menuChips()); return true; }
  if (!/^(__apply|dong y( cap nhat)?|xac nhan|ok)$/.test(t)) return false;
  if (request.snapshot!==JSON.stringify(U()) || failed) {
    bot("Hồ sơ đã thay đổi hoặc chưa lưu. Hãy kiểm tra lại trước khi xác nhận.",menuChips()); return true;
  }
  request.apply();
  return true;
}
function commitAction(message) {
  saveDb();
  refreshAll();
  writes.then(()=>bot(failed ? "Chưa lưu được. Hãy sao lưu trong Hồ sơ và kiểm tra bộ nhớ trình duyệt." : message,menuChips()));
}
function avoidSeafood(plan) {
  const n=(plan.haisan||0)+(plan.bunchaca||0)+(plan.bunmam||0);
  for (const key of ["haisan","bunchaca","bunmam"]) delete plan[key];
  plan.comga=Math.min(9,(plan.comga||0)+n);
}
function understand(text) {
  const t=normalized(text), u=U();
  const money=parseAmount(text);
  if (/an gi|an mon gi|goi y mon|goi y bua/.test(t)) {mealIdeas();return true;}
  if (/khong (thich|an|muon an)|tranh|ghet/.test(t) && /hai san/.test(t)) {
    const plan={...u.plan};
    avoidSeafood(plan);
    propose("Mình sẽ nhớ bạn tránh hải sản, thay bữa hải sản, bún chả cá và bún mắm bằng cơm gà. Quỹ mới <b>"+fmt(computePlan({...u,plan}).fund)+"</b>. Bạn vẫn cần kiểm tra nguyên liệu tại quán. Đồng ý chứ?",()=>{
      u.plan=plan; u.profile.noSeafood=true; delete u.shifts;
      commitAction("Đã lưu sở thích và tính lại lịch đóng quỹ.");
    });
  } else if (/bo (ghi nho|so thich).*hai san|an lai hai san/.test(t)) {
    propose("Bỏ ghi nhớ tránh hải sản và giữ nguyên thực đơn hiện tại?",()=>{delete u.profile.noSeafood;commitAction("Đã bỏ ghi nhớ.");});
  } else if (/nho gi|so thich cua (toi|minh)|lich su tro chuyen/.test(t)) {
    bot((u.profile.noSeafood?"Bạn muốn tránh hải sản.":"Chưa ghi nhận yêu cầu tránh hải sản.")+"<br>"+(u.dialog||[]).slice(-5).map(esc).join("<br>"),menuChips());
  } else if (/du bao|kip (khong|ko)|co du tien|bao lau nua|toc do tiet kiem/.test(t)) {
    bot(forecast(u),menuChips());
  } else if (/thang sau.*bu|bu.*thang (sau|toi)|doi.*thang sau|thang nay.*(chi|toi da)|chi.*thang nay/.test(t) || flow==="shift") {
    flow=null;
    if (!/\d/.test(t)) {
      flow="shift"; bot("Bạn còn có thể góp thêm bao nhiêu trong tháng này? Nhập 0 nếu muốn dời toàn bộ."); return true;
    }
    if (/\d.*\s+.*\d/.test(t) || /-\s*\d/.test(t)) {bot("Hãy nhập một số tiền duy nhất cho tháng này.",menuChips());return true;}
    const change=shiftProposal(u,money);
    if (change.error) bot(change.error,menuChips());
    else propose("Tháng này còn phải đóng <b>"+fmt(money)+"</b>. Mình chuyển "+fmt(change.delta)+" sang kỳ "+change.date+", nâng kỳ đó lên <b>"+fmt(change.next)+"</b>. Tổng quỹ giữ nguyên. Thao tác này chỉ đổi lịch, chưa ghi tiền.",()=>{
      if (JSON.stringify(change)!==JSON.stringify(shiftProposal(u,money))) return bot("Kỳ đóng đã thay đổi. Hãy yêu cầu lại.");
      u.shifts ||= {};
      u.shifts[change.i]=(u.shifts[change.i]||0)+change.delta;
      commitAction("Đã cập nhật lịch. Bạn có thể tải lại lịch nhắc mới.");
    });
  } else if (/sua|dieu chinh/.test(t) && /gan nhat|lan cuoi|vua (gop|dong)/.test(t)) {
    const last=u.contributions.at(-1);
    if (!last || !money || money>1e9 || /-\s*\d/.test(t)) bot("Hãy kiểm tra lịch sử và nhập số tiền mới hợp lệ.",menuChips());
    else propose("Sửa khoản góp cuối từ "+fmt(last.amount)+" thành "+fmt(money)+"?",()=>{
      last.amount=money;commitAction("Đã sửa khoản góp cuối.");
    });
  } else if (/^(da |toi |minh )*(chi |tieu |tra tien )/.test(t) && money && !t.startsWith("chi phi")) {
    if (money>1e9 || /-\s*\d/.test(t)) {bot("Số tiền chưa hợp lệ.");return true;}
    propose("Ghi chi tiêu chuyến đi <b>"+fmt(money)+"</b>? Khoản này tách riêng với tiền đã góp.",()=>{
      (u.expenses ||= []).push({label:text.slice(0,80),amount:money,date:new Date().toISOString()});
      commitAction("Đã ghi chi tiêu. Tổng đã chi "+fmt(sum(u.expenses))+".");
    });
  } else if (/hoan tac chi|xoa khoan chi/.test(t)) {
    if (!u.expenses?.length) bot("Chưa có khoản chi.");
    else propose("Xóa khoản chi cuối "+fmt(u.expenses.at(-1).amount)+"?",()=>{u.expenses.pop();commitAction("Đã hoàn tác khoản chi.");});
  } else if (/da chi|chi tieu|con duoc tieu/.test(t)) {
    bot("Đã chi "+fmt(sum(u.expenses||[]))+". Quỹ đã góp trừ chi tiêu còn "+fmt(paid(u)-sum(u.expenses||[]))+".",menuChips());
  } else return false;
  return true;
}

// Local retrieval over short Vietnamese examples. Only read-only actions are eligible.
const examples = {
  progress: ["quy cua minh den dau roi","to da tich luy duoc may dong","tai khoan tiet kiem dang co bao nhieu","minh dang o moc nao","con phai de danh bao nhieu nua"],
  forecast: ["tien do nay lieu co kip ngay di","cu the nay thi co du khong","lieu minh co dat muc tieu","mat bao lau de du tien","lieu co bi hut tien truoc luc di"],
  history: ["cho xem nhung lan chuyen tien","minh gui tien lan cuoi khi nao","liet ke giao dich gan day","nhat ky giao dich"],
  schedule: ["ky toi phai nop may dong","khi nao den han tiep theo","han sap toi la ngay nao","ngay nao can bo ong"],
  food: ["hom nay an mon gi","quan nao ngon o da nang","goi y bua toi","goi y mon dia phuong"],
};
function similarIntent(text) {
  const grams=s=>{const a=" "+normalized(s).replace(/[^a-z0-9]+/g," ")+" ";
    return new Set(Array.from({length:Math.max(0,a.length-2)},(_,i)=>a.slice(i,i+3)));};
  const q=grams(text);
  const ranking=Object.entries(examples).map(([intent,phrases])=>{
    const score=Math.max(...phrases.map(s=>{
      const p=grams(s);
      return 2*[...p].filter(k=>q.has(k)).length/(q.size+p.size);
    }));
    return {intent,score};
  }).sort((a,b)=>b.score-a.score);
  return ranking[0].score>=0.44 && ranking[0].score-ranking[1].score>0.05 ? ranking[0].intent : null;
}
function classifyQuestion(text) {
  switch (similarIntent(text)) {
    case "progress": return progress();
    case "history": return history();
    case "schedule": return showSchedule();
    case "forecast": return bot(forecast(U()),menuChips());
    case "food": return mealIdeas();
    default: return bot("Mình chưa chắc bạn muốn làm gì. Bạn có thể hỏi “Liệu mình có đạt mục tiêu?” hoặc “Tháng này chỉ đóng được 300k, tháng sau bù được không?”",menuChips());
  }
}
function mealIdeas() {
  const choices=CATALOG.filter(x=>x.cat==="food" && U().plan[x.id] && (!P().noSeafood || !["bunchaca","haisan","bunmam"].includes(x.id)));
  choices.sort((a,b)=>a.price-b.price);
  bot("Gợi ý trong kế hoạch của bạn, từ giá thấp nhất<br>"+(choices.slice(0,4).map(x=>esc(x.name)+" · "+fmt(x.price)).join("<br>")||"Chưa chọn món.")+(P().noSeafood?"<br>Bạn muốn tránh hải sản. Hãy hỏi quán về nguyên liệu và nước dùng.":""),menuChips());
}
