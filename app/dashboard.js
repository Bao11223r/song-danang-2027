let team = null, hasGroup = false, teamError = false, budgetOpen = false;
const tripStarted = () => hasDates() && vietnamDay.format() >= departureDate();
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
function renderTripDates(panel, u) {
  let card = panel.querySelector(".trip-dates");
  const account = db.session + ":" + (u.profile.trip || "");
  if (!card || card.dataset.account !== account) {
    card?.remove();
    panel.querySelector(".board")?.remove();
    panel.insertAdjacentHTML("afterbegin", `<section class="trip-dates" aria-labelledby="tripDatesTitle">
      <div class="trip-date-heading">
        <h2 id="tripDatesTitle">📅 Ngày đi và ngày về</h2>
        <button type="button" data-toggle-trip-dates aria-controls="tripDatesForm" aria-expanded="false">Chỉnh ngày</button>
      </div>
      <p>Ngày về là ngày về đến Hà Nội.</p>
      <form id="tripDatesForm" novalidate>
        <div class="cost-grid">
          <label>Ngày đi<input type="date" name="departDate" required></label>
          <label>Ngày về<input type="date" name="returnDate" required></label>
        </div>
        <details class="trip-date-times"><summary>Giờ đi và về dự kiến</summary>
          <div class="cost-grid">
            <label>Giờ rời Hà Nội<input type="time" name="departTime" required></label>
            <label>Giờ về đến Hà Nội<input type="time" name="returnTime" required></label>
          </div>
        </details>
        <p class="trip-date-error" role="alert" hidden></p>
        <button type="submit">Lưu và tính lịch</button>
      </form>
      <div class="trip-date-summary" aria-live="polite"></div>
    </section>`);
    card = panel.querySelector(".trip-dates");
    card.dataset.account = account;
  }
  const form = card.querySelector("form");
  if (!form.dataset.dirty) {
    const fields = form.elements;
    fields.departDate.value = u.profile.departDate || "";
    fields.returnDate.value = u.profile.returnDate || "";
    fields.departTime.value = u.profile.departTime || "07:00";
    fields.returnTime.value = u.profile.returnTime || "21:00";
  }
  const trip = currentTrip(u);
  card.toggleAttribute("data-trip-dates-ready", trip.confirmed);
  const own = VNPlan.target(u.profile);
  const mode = own ? VNPlan.chosen(own, u.profile).label : (TRAVEL_OPTIONS[u.profile.travel] || TRAVEL_OPTIONS.plane).label.replace(" (khứ hồi)", "");
  const summary = card.querySelector(".trip-date-summary");
  if (!trip.confirmed) {
    summary.innerHTML = "<p>Chọn cả hai ngày để tính lịch và chi phí.</p>";
    return;
  }
  const days = (tripDayStart(trip.finish) - tripDayStart(trip.start)) / TRIP_DAY + 1;
  let available = 0;
  for (let day = trip.firstDay; day <= trip.lastDay; day += TRIP_DAY) {
    const slots = tripDaySlots(trip, day);
    available += Math.max(0, slots.to - slots.from);
  }
  // Số tiền nằm ở thẻ Quỹ, không lặp lại ở đây
  const open = summary.querySelector(".trip-more")?.open;
  summary.innerHTML = `<p class="trip-date-range"><b>${dateLabel(tripDay(trip.start))} → ${dateLabel(tripDay(trip.finish))}</b><span>${days} ngày · ${trip.nights} đêm</span></p>
    <details class="trip-more"${open ? " open" : ""}><summary>Giờ giấc và di chuyển</summary>
      <p>${mode} · ~${durationLabel(trip.transit * 2)} khứ hồi, gồm trung chuyển.</p>
      <p>Ở Đà Nẵng ${trip.nights + 1} ngày, từ <b>${tripClock(trip.arrival)} ${dateLabel(tripDay(trip.arrival)).slice(0,5)}</b> đến <b>${tripClock(trip.leave)} ${dateLabel(tripDay(trip.leave)).slice(0,5)}</b>.</p>
      <p>Thời gian có thể xếp lịch <b>~${durationLabel(available)}</b>.</p>
      ${u.profile.onboarded ? '<button type="button" data-go="explore">Xem kế hoạch từng ngày</button>' : ""}
    </details>${u.profile.onboarded ? "" : "<p>Chọn phương tiện với Sóng để tính chi phí.</p>"}`;
}

$("#overview").addEventListener("input", e => {
  const form = e.target.closest("#tripDatesForm");
  if (form) form.dataset.dirty = "true";
});

$("#overview").addEventListener("submit", e => {
  if (e.target.id !== "tripDatesForm") return;
  e.preventDefault();
  const u = U();
  if (!u) return;
  const form = e.target, data = new FormData(form), error = form.querySelector(".trip-date-error");
  const draft = Object.fromEntries(data);
  const previous = currentTrip(u);
  const trip = tripWindow(budgetData, {...u.profile, ...draft});
  if (!trip.confirmed) {
    const start = tripTimestamp(draft.departDate, draft.departTime), finish = tripTimestamp(draft.returnDate, draft.returnTime);
    error.textContent = !Number.isFinite(start) || !Number.isFinite(finish) || finish <= start
      ? "Chọn ngày và giờ về sau lúc xuất phát."
      : finish - start >= 366 * TRIP_DAY ? "Chọn khoảng ngày dưới một năm để Sóng xếp lịch."
      : `Chưa đủ thời gian cho hai chặng, dự kiến mất ${durationLabel(trip.transit * 2)}. Thử về muộn hơn hoặc xuất phát sớm hơn.`;
    error.hidden = false;
    return;
  }
  error.hidden = true;
  delete form.dataset.dirty;
  const card = form.closest(".trip-dates");
  card.removeAttribute("data-trip-dates-editing");
  const toggle = card.querySelector("[data-toggle-trip-dates]");
  toggle.setAttribute("aria-expanded", "false");
  toggle.textContent = "Chỉnh ngày";
  Object.assign(u.profile, draft);
  if (editing) {
    Object.assign(editing.before, draft);
    Object.assign(editing.draft, draft);
  }
  if (tripDay(trip.start) !== tripDay(previous.start)) delete u.shifts;
  Season.setForecast(null);
  refreshPanels("menu");
  saveDb();
  refreshAll();
  if (toggle.offsetWidth) toggle.focus({preventScroll:true});
  if (u.profile.onboarded) {
    calendarCheck.shown = false;
    const plan = computePlan(u);
    bot(`📅 Sóng đã tính lại chuyến đi từ ${dateLabel(draft.departDate)} đến ${dateLabel(draft.returnDate)}. Xem tiền ăn, chỗ ở và vé vui chơi ở tab Kế hoạch nha.${budgetTotalsHtml(plan)}`, menuChips());
  }
});

function renderDashboard() {
  const panel=$("#overview"), u=U();
  if (!u) return;
  renderTripDates(panel, u);
  if (!u?.profile.onboarded) {
    panel.querySelector(".board")?.remove();
    if (!panel.querySelector(".trip-continue")) panel.insertAdjacentHTML("beforeend", '<button class="trip-continue" data-go="chat">Lập kế hoạch với Sóng</button>');
    return;
  }
  panel.querySelector(".trip-continue")?.remove();
  const plan=computePlan(u), {lines,fund,contingency}=plan;
  const paidNow=paid(u), spent=sum(u.expenses||[]);
  const groups=new Map();
  for (const {group,amount} of lines) groups.set(group,(groups.get(group)||0)+amount);
  groups.set("Quỹ dự phòng",contingency);
  const today=new Date();
  const next=schedule(u, plan).find(r=>!r.done);
  const colors=["#007e83","#f5ae42","#5865ba","#e16b61","#72b593","#945487","#8999ae"];
  const options=CATALOG.filter(x=>["food","place","photo"].includes(x.cat));
  const leaders=options.filter(x=>team?.votes[x.id]).sort((a,b)=>team.votes[b.id]-team.votes[a.id]);
  const status=memberStatus(u);
  const pct=fundPercent(paidNow,fund);
  let board = panel.querySelector(".board");
  if (!board) {
    panel.insertAdjacentHTML("beforeend", `<div class="board">

      <article class="beach-hero wide">
        <img class="beach-gallery-photo" src="${fileUrl(MEDIA.cruise[0], 640)}" alt="" decoding="async">
        <div class="hero-copy"><b></b><span>Du thuyền sông Hàn về đêm</span></div>
      </article>
      <div class="overview-details"><article class="fundbox fund-sea wide"></article></div>
    </div>`);
    board = panel.querySelector(".board");
  }
  board.querySelector(".hero-copy b").textContent = countdownText();
  const details = board.querySelector(".overview-details");
  const fundCard = details.querySelector(".fund-sea");
  FundSea.render(fundCard, {
    total:fund,
    contributed:paidNow,
    percent:pct,
    completion:pct+"% hoàn thành",
    status:status.text,
    hasNextPayment:Boolean(next),
    calendarText:calendarLabel(),
    dated:hasDates(u),
    personalTotal:plan.personalTotal,
    tripTotal:plan.tripTotal
  });
  const otherCards = document.createRange();
  otherCards.selectNodeContents(details);
  otherCards.setStartAfter(fundCard);
  otherCards.deleteContents();
  details.insertAdjacentHTML("beforeend", `
      ${(()=>{const t=(typeof Team!=="undefined"&&Team)&&Team.summaryForOverview();
        return t?`<article><small>Nhóm của bạn</small><h3>👥 ${esc(t.name)}</h3>${t.count===null?"<p>Đang tải nhóm…</p>":`<div class="rowline lineitem"><span>${Team.isCouple&&Team.isCouple()?"💑 Hai bạn cần góp":`Cả nhóm cần góp (${Math.max(t.size||0,t.count)} người)`}</span><b>${fmt(t.need)}</b></div>
          <div class="rowline lineitem"><span>Trưởng nhóm đã duyệt</span><b>${fmt(t.confirmed)}${t.covered < t.confirmed ? ` · ${fmt(t.covered)} tính vào mục tiêu` : ""} · ${t.pct}%</b></div>
          <div class="rowline lineitem"><span>🙋 Phần của bạn</span><b>${fmt(t.mine.fund)}</b></div>
          <div class="rowline lineitem"><span>Bạn còn phải góp</span><b>${fmt(t.mine.left)}</b></div>
          ${t.mine.wait?`<p class="hint">⏳ ${fmt(t.mine.wait)} của bạn đang chờ trưởng nhóm duyệt.</p>`:""}
          ${t.leader&&t.pending?`<p class="season-warn">🔔 ${fmt(t.pending)} đang chờ bạn duyệt.</p>`:""}`}<div><button data-go="group">${t.leader&&t.pending?"Duyệt khoản góp":"Mở nhóm"}</button></div></article>`
        :'<article class="friends-card"><h3>Đi cùng bạn bè</h3><p>Nhập mã để theo dõi quỹ cùng nhóm.</p><button data-go="group">Vào hoặc tạo nhóm</button></article>';})()}
      ${budgetOpen?`<article class="wide budget-detail"><h3>💡 Chi tiết quỹ ${fmt(fund)}</h3>
        <div class="parts">${[...groups].map(([,n],i)=>`<i style="flex:${n};background:${colors[i%colors.length]}"></i>`).join("")}</div>
        ${[...groups].map(([k,n],i)=>`<details class="budget-group"><summary><span><i style="background:${colors[i%colors.length]}"></i>${esc(k)}</span><b>${fmt(n)}</b></summary>
          ${k==="Quỹ dự phòng"?`<div class="rowline lineitem"><span>${Math.round(CONTINGENCY_RATE*100)}% phòng khi giá tăng, phát sinh</span><b>${fmt(n)}</b></div>`
            :lines.filter(l=>l.group===k).map(l=>`<div class="rowline lineitem"><span>${esc(l.label)}${l.note?`<small>${esc(l.note)}</small>`:""}</span><b>${fmt(l.amount)}</b></div>`).join("")}</details>`).join("")}
        ${budgetTotalsHtml(plan)}
        <div><button data-go="explore">✏️ Chỉnh kế hoạch</button><button data-go="budget">Thu gọn</button></div></article>`:""}
      ${tripStarted()?`<article><h3>Chi tiêu chuyến đi</h3>
        <strong>${fmt(spent)}</strong>Đã góp trừ đã chi · ${fmt(paidNow-spent)}
        ${(u.expenses||[]).slice(-5).reverse().map(c=>`<div class="rowline lineitem"><span>${esc(c.label)}</span><b>${fmt(c.amount)}</b></div>`).join("")}
        <div><button data-go="expense">Thêm khoản chi</button>${spent?'<button data-go="undo">Hoàn tác chi</button>':""}</div></article>`:""}
      ${`<article class="wide season-card"><h3>🌦️ ${hasDates(u) ? `Gợi ý hợp ${Season.monthName()}` : "Gợi ý ở Đà Nẵng"}</h3>
        <p class="season-sum">${esc(Season.summary())}</p>
        <h4>📍 Nên đi</h4>
        <div class="season-places">${Season.rank(["place","photo"]).slice(0,3).map(r=>`<div class="rowline lineitem"><span>${r.it.emoji} ${esc(r.it.name)}<small>${esc(r.why)}</small></span><b>${u.plan[r.it.id]?"✓ đã có":r.it.price?fmt(r.it.price):"Miễn phí"}</b></div>`).join("")}</div>
        <h4>🍜 Ăn gì</h4>
        <p>${Season.rank(["food","drink"]).slice(0,5).map(r=>`${r.it.emoji} ${esc(r.it.name)}`).join(" · ")}</p>
        ${(()=>{const bad=Season.rank(["place","photo","food","drink"]).filter(r=>r.v<=-2&&u.plan[r.it.id]);return bad.length?`<p class="season-warn">⚠️ Trong kế hoạch có ${bad.length} mục không hợp mùa: ${bad.map(r=>esc(r.it.name)).join(", ")}.</p><div><button data-go="explore">Xem gợi ý thay</button></div>`:""})()}
        <div><button data-go="menu">📍 Xem thêm ở Khám phá</button>${(typeof Team!=="undefined"&&Team)&&Team.mine()&&!Team.mine().pending?'<button data-go="group">❤️ Bình chọn cùng nhóm</button>':""}</div></article>`}
    `);
}
$("#overview").addEventListener("click",e=>{
  const toggle = e.target.closest("[data-toggle-trip-dates]");
  if (toggle) {
    const card = toggle.closest(".trip-dates");
    const open = card.toggleAttribute("data-trip-dates-editing");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "Thu gọn" : "Chỉnh ngày";
    return;
  }
  // Bấm vào số tiền quỹ: mở/đóng chi tiết vì sao ra con số đó
  if (e.target.closest(".fund-sea-balance")) { budgetOpen=!budgetOpen; refreshPanels("overview"); if (budgetOpen) setTimeout(()=>$("#overview .budget-detail")?.scrollIntoView({behavior:"smooth",block:"nearest"}),60); return; }
  const action=e.target.dataset.go, u=U();
  if (action==="schedule") { const d=$(".fund-ledger"); if (d) { d.open=true; d.scrollIntoView({behavior:"smooth",block:"start"}); return; } }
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
