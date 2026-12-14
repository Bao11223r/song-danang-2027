let team = null, hasGroup = false, teamError = false;
async function groupAction(action,input) {
  if (U().role!=="admin") throw Error();
  if(action==="setGroupSize"){
    db.size=input.size;
    await saveDb();
    if(failed) throw Error();
  }
  return summary();
}
let teamRequest=0, askedSize=false;
const groupSize=()=>team?.size ?? null;
function teamCaption() {
  if (!hasGroup) return "Chưa được gán nhóm";
  if (teamError) return "Không tải được tiến độ";
  if (!team) return "Đang tải…";
  if (!groupSize()) return U().role==="admin"?"Chưa chốt số người đi":"Chờ trưởng nhóm xác nhận số người đi";
  return team.count>groupSize() ? team.count+" người chia sẻ, nhiều hơn "+groupSize()+" người dự kiến"
    : team.count+"/"+groupSize()+" người chia sẻ tiến độ";
}
function sizeButton() {
  return hasGroup && team && U()?.role==="admin"
    ? '<button type="button" data-size-edit>'+(groupSize()?"Đổi số người đi":"Nhập số người đi")+'</button>' : "";
}
function askSize() {
  if (!team || !hasGroup || U()?.role!=="admin") return;
  const dialog=$("#sizeDialog");
  dialog.dataset.previous=groupSize()??"";
  $("#sizeInput").value=dialog.dataset.previous;
  $("#sizeError").textContent="";
  dialog.showModal();
}
document.addEventListener("click",e=>{
  if (e.target.closest("[data-size-edit]")) askSize();
});
$("#sizeLater").addEventListener("click",()=>$("#sizeDialog").close());
$("#sizeForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const dialog=$("#sizeDialog"), field=$("#sizeInput"), error=$("#sizeError");
  if (!team || !hasGroup || U()?.role!=="admin") return;
  const size=Number(field.value);
  if (!/^\d+$/.test(field.value) || !Number.isSafeInteger(size) || size<1) {
    error.textContent="Bạn nhập số nguyên từ 1 trở lên nhé.";
    return;
  }
  const previous=Number(dialog.dataset.previous)||null;
  if (size===previous) return dialog.close();
  const submit=$("#sizeSave");
  if (submit.disabled) return;
  submit.disabled=$("#sizeLater").disabled=true;
  error.textContent="Đang lưu…";
  try {
    await groupAction("setGroupSize",{size,previous});
    ++teamRequest;
    if (team) team.size=size;
    dialog.close();
    db.groupDoneNotified=false;
    renderDashboard();
    renderAdmin();
    bot("Mình đã ghi nhận nhóm mình có <b>"+size+" người</b> đi Đà Nẵng.");
    await loadTeam();
  } catch (ex) {
    if (ex.code==="functions/aborted") {
      await loadTeam();
      dialog.dataset.previous=groupSize()??"";
      error.textContent="Số người vừa được cập nhật thành "+(groupSize()??"chưa rõ")+". Hãy kiểm tra trước khi lưu lại.";
    } else error.textContent="Chưa lưu được. Kiểm tra bộ nhớ và các tab đang mở.";
  } finally { submit.disabled=$("#sizeLater").disabled=false; }
});
async function loadTeam() {
  if (!hasGroup) return;
  const id=++teamRequest;
  try {
    const result=await groupAction("groupProgress",{});
    if (id!==teamRequest) return;
    team=result;
    teamError=false;
  } catch {
    if (id!==teamRequest) return;
    team=null;
    teamError=true;
  }
  renderDashboard();
  renderAdmin();
  if (team && U()?.role==="admin" && !groupSize() && !askedSize) {
    askedSize=true;
    askSize();
  }
}
function renderDashboard() {
  const panel=$("#overview"), u=U();
  if (!u?.profile.onboarded) {
    panel.innerHTML='<button data-go="chat">Tiếp tục trả lời Sóng để lập kế hoạch</button>';
    return;
  }
  const {lines,fund,contingency}=computePlan(u);
  const ratio=(a,b)=>(Math.min(a/b,1)*100).toLocaleString("vi-VN",{maximumFractionDigits:1})+"%";
  const paidNow=paid(u), spent=sum(u.expenses||[]);
  const groups=new Map();
  for (const {group,amount} of lines) groups.set(group,(groups.get(group)||0)+amount);
  groups.set("Quỹ dự phòng",contingency);
  const today=new Date();
  const monthly=sum(u.contributions.filter(c=>{
    const d=new Date(c.date);
    return d.getMonth()===today.getMonth() && d.getFullYear()===today.getFullYear();
  }));
  const next=schedule(u).find(r=>!r.done);
  const gap=next ? Math.ceil((next.date-today)/86400000) : null;
  const colors=["#007e83","#f5ae42","#5865ba","#e16b61","#72b593","#945487","#8999ae"];
  const options=CATALOG.filter(x=>["food","place","photo"].includes(x.cat));
  const leaders=options.filter(x=>team?.votes[x.id]).sort((a,b)=>team.votes[b.id]-team.votes[a.id]);
  const status=memberStatus(u);
  const slides=[["mykhe","Biển Mỹ Khê"],["dragon","Cầu Rồng về đêm"],["sontra","Bán đảo Sơn Trà"],["muinghe","Bình minh Sơn Trà"]];
  const daysLeft=Math.max(0,Math.ceil((new Date(TRIP.departureDate)-today)/86400000));
  const pct=Math.round(Math.min(paidNow/fund,1)*100);
  panel.innerHTML=`
    <div class="board">
      <article class="beach-hero wide">
        <div class="slide on loaded"><video autoplay muted loop playsinline preload="metadata" poster="media/da-nang-beach-poster.jpg"><source src="media/da-nang-beach.webm" type="video/webm" /><source src="media/da-nang-beach.mp4" type="video/mp4"></video></div>
        ${slides.map(([k])=>`<div class="slide"><img data-key="${k}" alt="" decoding="async"></div>`).join("")}
        <div class="hero-copy"><b>Còn ${daysLeft} ngày nữa là ra biển 🌊</b><span data-caps="Biển Đà Nẵng (video thật)|${slides.map(s=>s[1]).join("|")}">Biển Đà Nẵng (video thật)</span></div>
        <div class="dots"><i class="on"></i>${slides.map(()=>"<i></i>").join("")}</div>
        <span class="hero-credit">Video, ảnh thật Đà Nẵng</span><i class="hero-wave"></i>
      </article>
      <article class="fundbox wide"><div class="fund-tank" style="--fill:${pct}%"><i class="water"></i><b>${pct}%</b></div><div class="fundcopy">
        <div class="rowline"><span>Quỹ đi Đà Nẵng</span><span class="pill">${status.text}</span></div>
        <strong>${fmt(paidNow)}</strong> / ${fmt(fund)}
        <progress value="${Math.min(paidNow,fund)}" max="${fund}"></progress>
        <div class="rowline"><b>${ratio(paidNow,fund)} hoàn thành</b><span>Còn thiếu ${fmt(remaining(u))}</span></div>
      </div></article>
      <article><small>Đã đóng tháng này</small><strong>${fmt(monthly)}</strong>
        ${next ? "Kỳ "+next.date.toLocaleDateString("vi-VN")+" còn "+fmt(next.cum-paidNow) : "Đã hoàn thành"}
        <div><button data-go="pay">＋ Góp tiền</button> <button data-go="schedule">Xem lịch</button></div>
        ${next ? `<button class="calendarLink" data-dl="ics">${calendarLabel()} ↗</button>`:""}</article>
      ${hasGroup?`<article><small>Tiến độ các hồ sơ đã nhập</small><strong>${team?.fund?ratio(team.paid,team.fund):"—"}</strong>
        ${teamCaption()}<div><button data-go="group">Quản lý nhóm</button>${sizeButton()}</div></article>`:
        '<article><small>Đi cùng bạn bè</small><h3>Chia sẻ tiến độ</h3><p>Gửi tệp tổng hợp cho trưởng nhóm khi bạn muốn cập nhật.</p><button data-go="report">Tải tệp tiến độ</button><button data-go="newGroup">Tạo nhóm riêng</button></article>'}
      <article class="insight wide"><b>Sóng nhắn bạn</b>
        <p>${gap!==null && gap>=0 && gap<=3 ? (gap?"Còn "+gap+" ngày":"Hôm nay")+" đến kỳ góp "+fmt(next.cum-paidNow)+". " : ""}${forecast(u)}</p>
        ${u.profile.income?"Bạn chọn góp xong trong "+planMonths(u)+" tháng: mỗi tháng khoảng "+fmt(Math.ceil(remaining(u)/monthsToEnd(u)))+", tương đương "+Math.round(remaining(u)/monthsToEnd(u)/u.profile.income*100)+"% thu nhập.":""}
        <div><button data-go="shift">Điều chỉnh kỳ đóng</button></div></article>
      <article><h3>Phân bổ ngân sách</h3>
        <div class="parts">${[...groups].map(([,n],i)=>`<i style="flex:${n};background:${colors[i%colors.length]}"></i>`).join("")}</div>
        ${[...groups].map(([k,n],i)=>`<div class="rowline lineitem"><span><i style="background:${colors[i%colors.length]}"></i>${esc(k.replace(/^\S+ /u,k==="Quỹ dự phòng"?"Quỹ ":""))}</span><b>${fmt(n)}</b></div>`).join("")}
        <button data-go="explore">Chỉnh lịch trình</button></article>
      <article><h3>Chi tiêu chuyến đi</h3>
        <strong>${fmt(spent)}</strong>Đã góp trừ đã chi · ${fmt(paidNow-spent)}
        ${(u.expenses||[]).slice(-5).reverse().map(c=>`<div class="rowline lineitem"><span>${esc(c.label)}</span><b>${fmt(c.amount)}</b></div>`).join("")}
        <div><button data-go="expense">Thêm khoản chi</button>${spent?'<button data-go="undo">Hoàn tác chi</button>':""}</div></article>
      <article class="wide"><h3>Bình chọn địa điểm và món ăn</h3>
        <p>${leaders.map(x=>esc(x.name)+" · "+team.votes[x.id]+" phiếu").join(" &nbsp; ")||"Chưa có phiếu."}</p>
        <p>Phiếu được lưu trên máy và gửi kèm khi bạn xuất tệp tiến độ.</p>
        <div><select id="vote" aria-label="Lựa chọn"><option value="">Không bỏ phiếu</option>${options.map(x=>`<option value="${x.id}" ${u.vote===x.id?"selected":""}>${esc(x.name)}</option>`).join("")}</select>
        <button data-go="vote">Lưu lựa chọn</button></div></article>
      <article class="wide"><h3>Sóng ghi nhớ</h3>
        ${u.profile.noSeafood?"Ưu tiên món không có hải sản.":"Bạn có thể nhắn “Tôi không thích ăn hải sản”."}
        <details><summary>Tin nhắn gần đây (${u.dialog?.length||0}/12)</summary>
        ${(u.dialog||[]).map(x=>"<p>"+esc(x)+"</p>").join("")}
        <button data-go="forget">Xóa tin đã nhớ</button></details></article>
    </div>`;
}
$("#overview").addEventListener("click",e=>{
  const action=e.target.dataset.go, u=U();
  if (!action || !u) return;
  if (action==="newGroup") {
    if (!confirm("Tạo nhóm riêng trên trình duyệt này và quản lý các báo cáo bạn nhập?")) return;
    u.role="admin";
    hasGroup=true;
    saveDb();
    return;
  }
  if (action==="report") return exportForAdmin();
  if (action==="group" && hasGroup) return switchTab("admin");
  if (action==="vote") {
    u.vote=$("#vote").value||null;
    saveDb(); renderDashboard(); return;
  }
  if (action==="forget") {
    if (confirm("Xóa các tin nhắn đã nhớ?")) { u.dialog=[]; saveDb(); renderDashboard(); }
    return;
  }
  if (action==="explore") return switchTab("explore");
  switchTab("chat");
  if (action==="chat") return;
  flow=null; proposal=null;
  if (action==="expense") { $("#input").value="Chi "; $("#input").focus(); return; }
  handle({pay:"__other_amount",schedule:"lịch đóng",shift:"Tháng này đóng ít, tháng sau bù được không?",undo:"Hoàn tác chi"}[action],e.target.textContent);
});
refreshAll();
