// Proposals stay in memory. A separate, explicit answer is required to apply one.
let proposal = null;
const normalized = text => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").trim();
function remember(u,text) {
  u.dialog = [...(u.dialog || []),text.slice(0,240)].slice(-12);
}
function forecast(u, now = new Date()) {
  const left = remaining(u);
  if (!left) return "Bạn đã góp đủ quỹ rồi 🏆 Chắc chắn kịp!";
  if (!hasDates(u)) return "Bạn còn thiếu <b>" + fmt(left) + "</b>. " + NO_DATES;
  const end = new Date(departureDate(u) + "T00:00:00");
  const days = Math.ceil((end-now)/86400000);
  if (days <= 0) return "Đã tới ngày đi rồi, quỹ của bạn còn thiếu " + fmt(left) + ".";
  const deadline = planEnd(u);
  const daysToPlan = Math.ceil((deadline-now)/86400000);
  if (new Date(now).setHours(0,0,0,0) > deadline)
    return "Bạn đã qua hạn góp dự kiến và còn thiếu " + fmt(left) + ". Hãy xem lại lịch trước ngày đi.";
  const rows = schedule(u), f = FREQ_OPTIONS[freqOf(u)];
  const per = rows.find(r => !r.done)?.amount || rows[0].amount;
  const due = dueNow(u);
  const plan = due > per
    ? "Hiện bạn đang chậm <b>" + fmt(due) + "</b> so với lịch. Góp bù khoản này rồi giữ mức khoảng " + fmt(per) + " mỗi " + f.unit + " là vẫn kịp."
    : due > 0
    ? "Kịp nha 👍 " + up1(periodWord(u)) + " bạn góp <b>" + fmt(due) + "</b>, sau đó giữ mức khoảng " + fmt(per) + " mỗi " + f.unit + " là đủ quỹ vào " + rows[rows.length - 1].date.toLocaleDateString("vi-VN") + " như bạn đã chọn."
    : "Bạn đang đúng lịch 👍 Cứ góp khoảng <b>" + fmt(per) + "</b> mỗi " + f.unit + " là đủ quỹ vào " + rows[rows.length - 1].date.toLocaleDateString("vi-VN") + " như bạn đã chọn.";
  const age = Math.min(30, Math.floor((now-new Date(u.createdAt))/86400000));
  if (age < 14) return plan;
  const recent = sum(u.contributions.filter(c => now-new Date(c.date) <= age*86400000 && new Date(c.date)<=now));
  if (!recent) return plan + "<br>" + age + " ngày qua bạn chưa ghi khoản góp nào, nhớ góp đều nha.";
  const rate = recent/age;
  const missing = Math.ceil(left-rate*Math.max(0,daysToPlan));
  return plan + "<br>Theo tốc độ " + age + " ngày qua (" + fmt(recent) + "), " +
    (missing>0 ? "nếu giữ nguyên bạn sẽ thiếu trước hạn góp khoảng <b>" + fmt(Math.ceil(missing/1000)*1000) + "</b>." : "bạn sẽ đủ quỹ sau khoảng " + Math.ceil(left/rate) + " ngày nữa 🎉");
}
function shiftProposal(u, amount) {
  if (!hasDates(u)) return {error:"Chuyến này chưa có kỳ góp nào để dời. " + NO_DATES};
  const rows = schedule(u);
  const i = rows.findIndex(r=>r.current);
  if (freqOf(u)!=="month")
    return {error:"Bạn đang góp theo "+FREQ_OPTIONS[freqOf(u)].unit+" nên không cần dời kỳ: "+periodWord(u)+" góp được bao nhiêu thì ghi bấy nhiêu, phần thiếu Sóng sẽ cộng dồn vào các kỳ sau."};
  if (i<0 || !rows[i+1] || daysLeft()===0)
    return {error:"Đây là kỳ góp cuối rồi nên không dời sang kỳ sau được. Bạn cố góp đủ trước ngày đi nha."};
  const row = rows[i], next = rows[i+1];
  const due = row.cum-paid(u);
  if (due>row.amount) return {error:"Bạn còn thiếu tiền từ kỳ trước. Góp bù kỳ đó trước rồi mới dời kỳ này được nha."};
  if (amount<0 || !Number.isSafeInteger(amount) || amount>=due)
    return {error:"Kỳ này bạn chỉ còn thiếu " + fmt(Math.max(0,due)) + ", số bạn góp được đã đủ nên không cần dời."};
  return {i,delta:due-amount, amount, next:next.amount+due-amount, date:next.date.toLocaleDateString("vi-VN")};
}
function propose(text,apply) {
  const snapshot=JSON.stringify(U());
  proposal={snapshot,apply};
  bot(text,[{label:"✅ Đồng ý",value:"__apply"},{label:"✖️ Thôi",value:"__cancel"}]);
}
function confirmProposal(t) {
  if (!proposal) return false;
  const request=proposal;
  proposal=null;
  if (/^(__cancel|huy|thoi|khong|ko|bo qua)$/.test(t)) { bot("Ok, mình giữ nguyên như cũ nha.",menuChips()); return true; }
  if (!/^(__apply|dong y( cap nhat)?|xac nhan|ok|co|u|uh)$/.test(t)) return false;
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
  const amount = readNumberReply(text, true);
  const money = amount?.kind === "exact" ? amount.low : null;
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
  } else if (/du bao|kip (khong|ko)|co kip|kip du|du quy (khong|ko|chua)|co du tien|bao lau nua|toc do tiet kiem/.test(t)) {
    if (remaining(u) === 0) contributionHistory();
    else bot(forecast(u),menuChips());
  } else if (/thang sau.*bu|bu.*thang (sau|toi)|doi.*thang sau|thang nay.*(?:chi|toi da).*(?:gop|dong|de danh)|(?:chi|toi da).*(?:gop|dong).*thang nay/.test(t) || flow==="shift") {
    flow = null;
    if (!hasDates(u)) { bot(shiftProposal(u,0).error,menuChips()); return true; }
    if (money === null) {
      flow = "shift";
      bot(amount ? "Bạn chốt được góp bao nhiêu trong kỳ này chưa?" : "Kỳ này bạn có thể góp thêm bao nhiêu?",
        [{label:"Giữ lịch",value:"__cancel_shift"}]);
      return true;
    }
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
  } else if (typeof TypedIntent !== "undefined" && TypedIntent.expense(text)) {
    const money=TypedIntent.expenseAmount(text);
    if (!money) {bot("Bạn muốn ghi khoản chi nào? Hãy nhắn số tiền chính xác kèm đơn vị, ví dụ “đã chi 200k tiền ăn”. Mình chưa ghi gì cả.",menuChips());return true;}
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
    case "history": return contributionHistory();
    case "schedule": return showSchedule();
    case "forecast": return remaining(U()) === 0 ? contributionHistory() : bot(forecast(U()),menuChips());
    case "food": return mealIdeas();
    default: if (typeof Talk!=="undefined") return Talk.fallback(text); return bot("Mình chưa hiểu ý bạn lắm 😅 Bạn thử hỏi kiểu “còn thiếu bao nhiêu?”, “góp 200k” hoặc “mì Quảng bao nhiêu?”, hay bấm <b>❓ Sóng làm được gì</b> để xem hết nha.",menuChips());
  }
}
function mealIdeas() {
  const choices=CATALOG.filter(x=>x.cat==="food" && U().plan[x.id] && (!P().noSeafood || !["bunchaca","haisan","bunmam"].includes(x.id)));
  choices.sort((a,b)=>a.price-b.price);
  bot("Gợi ý trong kế hoạch của bạn, từ giá thấp nhất<br>"+(choices.slice(0,4).map(x=>esc(x.name)+" · "+fmt(x.price)).join("<br>")||"Chưa chọn món.")+(P().noSeafood?"<br>Bạn muốn tránh hải sản. Hãy hỏi quán về nguyên liệu và nước dùng.":""),menuChips());
}
