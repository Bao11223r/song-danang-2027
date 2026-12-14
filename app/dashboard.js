let team = null, hasGroup = false, teamError = false, budgetOpen = false;
// Đã đến ngày đi của mình chưa (ngày đi có thể đổi trong tab Kế hoạch)
const tripStarted = () => new Date().toLocaleDateString("sv-SE") >= TRIP.departureDate;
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
    refreshPanels("overview", "admin");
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
  refreshPanels("overview", "admin");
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
  const daysLeft=Math.max(0,Math.ceil((new Date(TRIP.departureDate)-today)/86400000));
  const pct=Math.round(Math.min(paidNow/fund,1)*100);
  let board = panel.querySelector(".board");
  if (!board) {
    panel.innerHTML = `<div class="board">

      <article class="beach-hero wide">
        <img class="beach-gallery-photo" src="${fileUrl(MEDIA.cruise[0], 640)}" alt="" decoding="async">
        <div class="hero-copy"><b>Còn ${daysLeft} ngày nữa là ra biển 🌊</b><span>Du thuyền sông Hàn về đêm</span></div>
      </article>
      <div class="overview-details"><article class="fundbox fund-sea wide"></article></div>
    </div>`;
    board = panel.querySelector(".board");
  }
  board.querySelector(".hero-copy b").textContent = `Còn ${daysLeft} ngày nữa là ra biển 🌊`;
  const details = board.querySelector(".overview-details");
  const fundCard = details.querySelector(".fund-sea");
  FundSea.render(fundCard, {
    total:fund,
    contributed:paidNow,
    percent:pct,
    completion:ratio(paidNow,fund)+" hoàn thành",
    status:status.text
  });
  const otherCards = document.createRange();
  otherCards.selectNodeContents(details);
  otherCards.setStartAfter(fundCard);
  otherCards.deleteContents();
  details.insertAdjacentHTML("beforeend", `
      <article><small>Đã đóng tháng này</small><strong>${fmt(monthly)}</strong>
        ${next ? "Kỳ "+next.date.toLocaleDateString("vi-VN")+" còn "+fmt(next.cum-paidNow) : "Đã hoàn thành"}
        <div><button data-go="pay">＋ Góp tiền</button> <button data-go="schedule">Xem lịch</button></div>
        ${next ? `<button class="calendarLink" data-dl="ics">${calendarLabel()} ↗</button>`:""}</article>
      ${(()=>{const t=(typeof Team!=="undefined"&&Team)&&Team.summaryForOverview();
        return t?`<article><small>Nhóm của bạn</small><h3>👥 ${esc(t.name)}</h3>${t.count===null?"<p>Đang tải nhóm…</p>":`<div class="rowline lineitem"><span>${Team.isCouple&&Team.isCouple()?"💑 Hai bạn cần góp":`Cả nhóm cần góp (${Math.max(t.size||0,t.count)} người)`}</span><b>${fmt(t.need)}</b></div>
          <div class="rowline lineitem"><span>Trưởng nhóm đã duyệt</span><b>${fmt(t.confirmed)} · ${t.pct}%</b></div>
          <div class="rowline lineitem"><span>🙋 Phần của bạn</span><b>${fmt(t.mine.fund)}</b></div>
          <div class="rowline lineitem"><span>Bạn còn phải góp</span><b>${fmt(t.mine.left)}</b></div>
          ${t.mine.wait?`<p class="hint">⏳ ${fmt(t.mine.wait)} của bạn đang chờ trưởng nhóm duyệt.</p>`:""}
          ${t.leader&&t.pending?`<p class="season-warn">🔔 ${fmt(t.pending)} đang chờ bạn duyệt.</p>`:""}`}<div><button data-go="group">${t.leader&&t.pending?"Duyệt khoản góp":"Mở nhóm"}</button></div></article>`
        :'<article><small>Đi cùng bạn bè</small><h3>Vào nhóm của bạn</h3><p>Nhập mã nhóm trưởng nhóm gửi để cùng theo dõi tiến độ, hoặc tạo nhóm nếu bạn là trưởng nhóm.</p><button data-go="group">Vào hoặc tạo nhóm</button></article>';})()}
      ${budgetOpen?`<article class="wide budget-detail"><h3>💡 Vì sao quỹ là ${fmt(fund)}?</h3>
        <div class="parts">${[...groups].map(([,n],i)=>`<i style="flex:${n};background:${colors[i%colors.length]}"></i>`).join("")}</div>
        ${[...groups].map(([k,n],i)=>`<details class="budget-group"><summary><span><i style="background:${colors[i%colors.length]}"></i>${esc(k)}</span><b>${fmt(n)}</b></summary>
          ${k==="Quỹ dự phòng"?`<div class="rowline lineitem"><span>${Math.round(CONTINGENCY_RATE*100)}% phòng khi giá tăng, phát sinh</span><b>${fmt(n)}</b></div>`
            :lines.filter(l=>l.group===k).map(l=>`<div class="rowline lineitem"><span>${esc(l.label)}${l.note?`<small>${esc(l.note)}</small>`:""}</span><b>${fmt(l.amount)}</b></div>`).join("")}</details>`).join("")}
        <div class="rowline budget-total"><span>Tổng quỹ</span><b>${fmt(fund)}</b></div>
        <div><button data-go="explore">✏️ Chỉnh kế hoạch</button><button data-go="budget">Thu gọn</button></div></article>`:""}
      ${tripStarted()?`<article><h3>Chi tiêu chuyến đi</h3>
        <strong>${fmt(spent)}</strong>Đã góp trừ đã chi · ${fmt(paidNow-spent)}
        ${(u.expenses||[]).slice(-5).reverse().map(c=>`<div class="rowline lineitem"><span>${esc(c.label)}</span><b>${fmt(c.amount)}</b></div>`).join("")}
        <div><button data-go="expense">Thêm khoản chi</button>${spent?'<button data-go="undo">Hoàn tác chi</button>':""}</div></article>`:""}
      ${`<article class="wide season-card"><h3>🌦️ Gợi ý hợp ${Season.monthName()}</h3>
        <p class="season-sum">${esc(Season.summary())}</p>
        <h4>📍 Nên đi</h4>
        ${Season.rank(["place","photo"]).slice(0,5).map(r=>`<div class="rowline lineitem"><span>${r.it.emoji} ${esc(r.it.name)}<small>${esc(r.why)}</small></span><b>${u.plan[r.it.id]?"✓ đã có":r.it.price?fmt(r.it.price):"Miễn phí"}</b></div>`).join("")}
        <h4>🍜 Ăn gì</h4>
        <p>${Season.rank(["food","drink"]).slice(0,5).map(r=>`${r.it.emoji} ${esc(r.it.name)}`).join(" · ")}</p>
        ${(()=>{const bad=Season.rank(["place","photo","food","drink"]).filter(r=>r.v<=-2&&u.plan[r.it.id]);return bad.length?`<p class="season-warn">⚠️ Trong kế hoạch có ${bad.length} mục không hợp mùa: ${bad.map(r=>esc(r.it.name)).join(", ")}.</p><div><button data-go="explore">Xem gợi ý thay</button></div>`:""})()}
        <div><button data-go="menu">📍 Xem thêm ở Khám phá</button>${(typeof Team!=="undefined"&&Team)&&Team.mine()&&!Team.mine().pending?'<button data-go="group">❤️ Bình chọn cùng nhóm</button>':""}</div></article>`}
    `);
}
$("#overview").addEventListener("click",e=>{
  // Bấm vào số tiền quỹ: mở/đóng chi tiết vì sao ra con số đó
  if (e.target.closest(".fund-sea-balance")) { budgetOpen=!budgetOpen; refreshPanels("overview"); if (budgetOpen) setTimeout(()=>$("#overview .budget-detail")?.scrollIntoView({behavior:"smooth",block:"nearest"}),60); return; }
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
  if (action==="group") { switchTab("admin"); return (typeof Team!=="undefined"&&Team) && Team.load(); }
  if (action==="vote") {
    u.vote=$("#vote").value||null;
    saveDb(); refreshPanels("overview"); return;
  }
  if (action==="forget") {
    if (confirm("Xóa các tin nhắn đã nhớ?")) { u.dialog=[]; saveDb(); refreshPanels("overview"); }
    return;
  }
  if (action==="explore") return switchTab("explore");
  if (action==="budget") { budgetOpen=!budgetOpen; refreshPanels("overview"); return; }
  if (action==="menu") return switchTab("menu");
  if (action==="notify") return Reminders.enable().then(()=>refreshPanels("overview"));
  if (action==="install") return window.SongInstall && SongInstall();
  switchTab("chat");
  if (action==="chat") return;
  flow=null; proposal=null;
  if (action==="expense") { $("#input").value="Chi "; $("#input").focus(); return; }
  handle({pay:"__other_amount",schedule:"lịch đóng",shift:"Tháng này đóng ít, tháng sau bù được không?",undo:"Hoàn tác chi"}[action],e.target.textContent);
});
refreshAll();
