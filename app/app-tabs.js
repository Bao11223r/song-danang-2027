/* Sóng – Các tab: lịch trình, Khám phá, Hồ sơ, Menu, Trưởng nhóm.
   Một phần của app.js đã tách theo thứ tự cũ: app-core → app-media → app-chat → app-survey → app-plan → app-tabs → app.js.
   Các file dùng chung biến toàn cục, nên giữ đúng thứ tự <script> trong index.html. Xem ARCHITECTURE.md. */
/* ---------------- Lịch trình theo ngày ---------------- */
function buildItinerary(u, plan = computePlan(u)) {
  const {trip, hotelNights, lodging, leftovers, unscheduledTotal, contingency, fund} = plan;
  const profile = u.profile;
  const travelIcon = {plane:"✈️",bus:"🚌",train:"🚆"}[trip.mode];
  const travelImage = plan.vn ? null : trip.mode === "plane" ? "airport" : trip.mode === "bus" ? "bus" : null;
  const returnDetail = trip.confirmed
    ? `Dự kiến về đến ${SongTrip.home()} ${tripClock(trip.finish)} ngày ${dateLabel(tripDay(trip.finish))}.`
    : "Chừa thời gian ra điểm đón và làm thủ tục trước chặng về.";

  const days = plan.days.map(({day, visits}, index) => {
    const first = day === trip.firstDay, last = day === trip.lastDay;
    const rows = [];
    const add = (ms, emoji, title, detail, cost = 0, img, tip, length) => {
      const time = tripClock(ms);
      const label = length ? time + "–" + tripClock(ms + length * TRIP_MINUTE) : time;
      rows.push({ms,time,label,emoji,title,detail,cost,img,tip});
    };
    if (first) {
      add(trip.arrival, travelIcon, "Đến Đà Nẵng", "Đã tính vé khứ hồi và trung chuyển.", plan.transitTotal, travelImage);
      if (!plan.vn) add(trip.arrival, "🛵", "Nhận xe di chuyển trong thành phố", `Dự kiến thuê ${trip.rentalDays} ngày.`, plan.rental, "bike");
    }
    const night = hotelNights[index];
    if (night) {
      const ms = first ? trip.arrival : day + 22 * 60 * TRIP_MINUTE;
      add(ms, "🏨", first ? "Gửi đồ / nhận phòng" : "Đêm lưu trú",
        `${lodging.name} · ${lodging.roomName ? lodging.roomName + " · " : ""}${fmt(night.room)}/phòng · ${HotelCatalog.description(lodging)}`,
        night.cost, lodging.legacy ? "stay_" + (profile.stay || "budget") : null);
      if (!first) rows.at(-1).label = "Đêm";
    }
    for (const {minute, length, item, label, price} of visits) {
      const ms = day + minute * TRIP_MINUTE;
      if (item) add(ms, item.emoji, label ? `${label} · ${item.name}` : item.name, item.desc, price, item.id, item.tip, length);
      else add(ms, "🍽️", label, plan.vn ? "Tự chọn quanh nơi đang chơi." : price ? "Đã tính suất dự trù." : "Tự chọn quanh khu đang chơi.", price, null, null, length);
    }
    if (last) add(trip.leave, travelIcon, "Bắt đầu chặng về từ Đà Nẵng", returnDetail, 0, travelImage);
    return rows.sort((a,b) => a.ms - b.ms);
  });
  return {days,leftovers,unscheduledTotal,contingency,fund,trip};
}

function itineraryHtml({days,leftovers,unscheduledTotal,contingency,fund,trip}) {
  const html = days
    .map((d, i) => {
      const date = itineraryDate.format(new Date(trip.firstDay + i * TRIP_DAY));
      const phase = days.length === 1 ? "Đến và về" : i === 0 ? "Đến nơi" : i === days.length - 1 ? "Về nhà" : "Khám phá";
      const total = sum(d, (x) => x.cost);
      return `<div class="day" id="itinerary-day-${i + 1}">
        <div class="day-head"><b>Ngày ${i + 1} · ${phase}</b><span>${date}</span><span class="day-total">${fmt(total)}</span></div>
        ${SongKit.dayBar(d, trip, trip.firstDay + i * TRIP_DAY)}
        ${d.map((x) => `<div class="slot"><div class="slot-time">${x.label || x.time}</div><div class="item-img thumb" ${x.img ? `data-img="${x.img}"` : ""}><span>${x.emoji}</span></div>
          <div class="slot-body"><b>${x.title}</b>${x.detail ? `<p>${esc(x.detail)}</p>` : ""}${x.tip ? `<p class="tip">📸 Gợi ý chụp nhóm: ${x.tip}</p>` : ""}${SongKit.slotExtra(x, trip)}</div>
          <div class="slot-cost${x.cost ? "" : " free"}">${x.cost ? fmt(x.cost) : x.kind === "move" || x.kind === "stay" ? "" : ""}</div></div>`).join("")}
      </div>`;
    })
    .join("");
  const left = leftovers.length
    ? `<div class="day leftovers"><div class="day-head"><b>🗂️ Chưa xếp vào lịch</b><span>${trip.confirmed ? unscheduledTotal ? "Dự trù ngoài quỹ " + fmt(unscheduledTotal) : "Chưa tính vào quỹ" : "Đã tính dự trù vào quỹ."}</span></div>
       <ul class="leftover-list">${leftovers.map(({ it, n }) => `<li><span>${it.emoji} ${esc(it.name)}${n > 1 ? ` <small>× ${n}</small>` : ""}</span><b class="${it.price ? "" : "free"}">${it.price ? fmt(it.price * n) : "Miễn phí"}</b></li>`).join("")}</ul></div>`
    : "";
  return `${html}${left}<p class="note">Cộng thêm dự phòng ${Math.round(CONTINGENCY_RATE * 100)}% (${fmt(contingency)}) → tổng quỹ <b>${fmt(fund)}</b>. ${SongTrip.place() ? "Lịch chưa tính giờ mở cửa và quãng đường giữa các điểm." : `Cầu Rồng chỉ phun lửa tối thứ Sáu, thứ Bảy, Chủ nhật.`}</p>`;
}

/* ---------------- Tab Khám phá ---------------- */
function costSummaryHtml(u, pl) {
  const p = u.profile;
  const mode = TRAVEL_OPTIONS[p.travel] || TRAVEL_OPTIONS.plane;
  return `<section class="card cost-edit">
    <div class="card-title">🚌 Đi lại và 🎒 tự chi</div>
    <p class="cost-now">${esc(VNPlan.away(p) ? pl.fare.label : mode.label)} <b>${fmt(pl.fare.amount)}</b></p>
    ${budgetTotalsHtml(pl)}
    ${pl.trip.confirmed ? `<p class="hint">Ăn uống <b>${fmt(pl.foodTotal)}</b> · Chỗ ở <b>${fmt(pl.stayTotal)}</b> · Vui chơi <b>${fmt(pl.activityTotal)}</b></p>
    <p class="hint">${pl.mealCount} bữa theo giờ ở Đà Nẵng. ${pl.trip.nights && !pl.lodging.fixedRate ? `Giá phòng dự trù thêm ${STAY_SUMMER_PERCENT}% tháng 6–8 và ${STAY_WEEKEND_PERCENT}% đêm thứ Sáu, thứ Bảy. ` : ""}Giá có thể đổi khi đặt.</p>` : ""}
    <button type="button" id="editCostsInChat">💬 Nhờ Sóng chỉnh</button>
    ${VNPlan.away(p) ? "" : `<details class="fare-more"><summary>Giá vé và nguồn</summary><div class="bubble-like">${travelInfo(p.travel, null, p.carrier)}</div></details>`}
  </section>`;
}
// Chưa làm quen xong: nói rõ còn thiếu gì, có nút đi tiếp, và cho xem những điểm đã có sẵn trong lịch
function emptyPanel(title, text) {
  const picked = U() && SongTrip.place() ? CATALOG.filter((x) => x.cat === "place" && U().plan?.[x.id] > 0) : [];
  return `<section class="card empty-panel"><h3>${title}</h3><p>${text}</p>
    ${picked.length ? `<p><b>Đang có trong lịch</b></p><ul data-keep data-no-i18n lang="vi">${picked.map((x) => `<li>${esc(x.name)}</li>`).join("")}</ul>` : ""}
    <div class="empty-actions"><button type="button" data-empty-go="chat">Trả lời vài câu với Sóng</button><button type="button" data-empty-go="menu">Xem Khám phá</button></div></section>`;
}
document.addEventListener("click", (e) => { const go = e.target.closest?.("[data-empty-go]")?.dataset.emptyGo; if (go) switchTab(go); });
function renderExplore() {
  const u = U();
  const box = $("#exploreBody");
  if (!u || !P().onboarded) {
    replaceImageMarkup(box, u ? emptyPanel("Kế hoạch sắp xong rồi", "Sóng cần biết bạn đi từ đâu, mấy ngày và mức chi để xếp lịch từng ngày và tính chi phí.") : "");
    return;
  }
  const p = P(), pl = computePlan(u);
  const itinerary = buildItinerary(u, pl), {trip, days} = itinerary;
  if (!box.querySelector(".plan-summary")) {
    replaceImageMarkup(box, `
      <div class="plan-layout">
        <div class="plan-summary"></div>
        <aside class="plan-side" aria-label="Chi phí và chỉnh kế hoạch">
          <div class="plan-costs"></div>
          <details class="plan-options"><summary>✏️ Sửa hoạt động và chỗ ở</summary>
            <h3>🏨 Chỗ ở</h3>
            <div class="plan-stay"></div>
            <div class="activity-options"></div>
          </details>
        </aside>
      </div>
      <p class="note">${pl.vn ? "Chi phí là mức giả định. Nguồn ảnh xem trên từng thẻ nếu có." : "Giá tham khảo tháng 12/2026. Nguồn ảnh xem trên từng thẻ nếu có."}</p>`);
    box.querySelector(".activity-options").innerHTML = activityOptions();
  }
  box.querySelector(".plan-stay").innerHTML = pl.vn ? `<p>${esc(pl.lodging.name)} · ${fmt(pl.lodging.rate)}/đêm một người, mức giả định.</p>` : HotelCatalog.summary(pl);
  for (const item of box.querySelectorAll(".activity-options .item")) {
    const stepper = item.querySelector(".stepper");
    const decrement = stepper.firstElementChild, increment = stepper.lastElementChild;
    const quantity = u.plan[increment.dataset.inc] || 0;
    item.classList.toggle("picked", quantity > 0);
    if (decrement.nextElementSibling.textContent !== String(quantity)) decrement.nextElementSibling.textContent = quantity;
    decrement.disabled = quantity <= 0;
    increment.disabled = quantity >= 9;
  }
  const activeDay = Number(box.querySelector("#planTripDay")?.value) || 1;
  const chosenDay = Math.min(activeDay, days.length);
  replaceImageMarkup(box.querySelector(".plan-summary"), `
    <div class="plan-toolbar">
      <div class="sticky-total">Quỹ <b>${fmt(pl.fund)}</b>${hasDates(u) ? ` · khoảng <b>${fmt(schedule(u)[0].amount)}</b>/${FREQ_OPTIONS[freqOf(u)].unit}` : ""}</div>
      ${days.length > 1 ? `<label>Chọn ngày
        <select id="planTripDay">${days.map((_, i) => `<option value="${i + 1}" ${chosenDay === i + 1 ? "selected" : ""}>Ngày ${i + 1} · ${dateLabel(tripDay(trip.firstDay + i * TRIP_DAY)).slice(0, 5)}</option>`).join("")}</select>
      </label>` : ""}
      <button class="plan-cost-jump" type="button" data-plan-costs>Chi phí</button>
    </div>
    <div class="plan-title"><h3>🗓️ Lịch ở Đà Nẵng của ${esc(p.name)}</h3><button type="button" data-kit-share>Chia sẻ lịch</button></div>
    ${trip.confirmed ? "" : '<p class="hint">Lịch dự kiến. <button type="button" class="link-btn" id="tripDatesInOverview">Chọn ngày trong Tổng quan</button></p>'}
    ${itineraryHtml(itinerary)}`, true);
  const costs = box.querySelector(".plan-costs");
  const fareOpen = costs.querySelector(".fare-more")?.open;
  costs.innerHTML = costSummaryHtml(u, pl);
  const fare = costs.querySelector(".fare-more"); if (fare) fare.open = Boolean(fareOpen);
  hydrateImages(box);
}

function activityOptions() {
  return Object.keys(CAT_LABEL).map(category => {
    const cards = CATALOG.filter(item => item.cat === category).map(item => `
      <div class="item">
        <div class="item-img" data-img="${item.id}"><span>${item.emoji}</span></div>
        <div class="item-body">
          <b>${item.name}</b><p>${item.desc}</p>
          <div class="item-foot">
            <span class="price">${item.priceNote || (item.price ? catalogPrice(item) + " / " + item.unit : "Miễn phí")}</span>
            <span class="stepper"><button data-dec="${item.id}" aria-label="Bớt ${esc(item.name)}">−</button><span>0</span><button data-inc="${item.id}" aria-label="Thêm ${esc(item.name)}">+</button></span>
          </div>
          <small class="src">${item.priceNote ? "Nguồn: " : "Nguồn giá: "}${item.src}</small>
        </div>
      </div>`).join("");
    return `<h3>${CAT_LABEL[category]}</h3><div class="grid">${cards}</div>`;
  }).join("");
}

$("#exploreBody").addEventListener("change", (e) => {
  if (e.target.id !== "planTripDay") return;
  const day = document.getElementById("itinerary-day-" + e.target.value);
  if (!day) return;
  const panel = $("#explore");
  const toolbar = e.target.closest(".plan-toolbar");
  const offset = day.getBoundingClientRect().top - panel.getBoundingClientRect().top;
  panel.scrollTop += offset - toolbar.offsetHeight - 8;
});
$("#exploreBody").addEventListener("click", (e) => {
  const u = U();
  if (!u) return;
  if (e.target.closest("[data-plan-costs]")) return $(".plan-side")?.scrollIntoView({block:"start"});
  if (e.target.closest("#editCostsInChat")) {
    switchTab("chat");
    if (editing) return ask(flow || nextStep());
    flow = null;
    proposal = null;
    return editMenu();
  }
  if (e.target.closest("#tripDatesInOverview")) {
    switchTab("overview");
    const toggle = $("#overview [data-toggle-trip-dates]");
    if (toggle?.offsetWidth && toggle.getAttribute("aria-expanded") === "false") toggle.click();
    return $("#tripDatesForm [name=departDate]")?.focus();
  }
  if (e.target.closest("[data-edit-lodging]")) {
    switchTab("chat");
    return startEdit("lodging");
  }
  if (e.target.closest("[data-browse-lodging]")) return HotelCatalog.open(P().lodging);
  const inc = e.target.closest("[data-inc]"), dec = e.target.closest("[data-dec]");
  if (inc && P().noSeafood && ["haisan","bunchaca","bunmam"].includes(inc.dataset.inc))
    return alert("Bạn đang tránh hải sản. Nhắn Sóng “ăn lại hải sản” nếu muốn đổi.");
  if ((inc || dec) && u.shifts) {
    if (!confirm("Đổi dự toán sẽ chia lại lịch và bỏ phần đã dời kỳ. Tiếp tục?")) return;
    delete u.shifts;
  }
  if (inc) u.plan[inc.dataset.inc] = Math.min(9, (u.plan[inc.dataset.inc] || 0) + 1);
  else if (dec) u.plan[dec.dataset.dec] = Math.max(0, (u.plan[dec.dataset.dec] || 0) - 1);
  else return;
  saveDb();
  const y = $("#explore").scrollTop;
  refreshAll();
  $("#explore").scrollTop = y;
});

/* ---------------- Tab Hồ sơ ---------------- */
function renderProfile() {
  const u = U();
  const box = $("#profileBody");
  if (!u || !P().onboarded) {
    box.innerHTML = u ? emptyPanel("Hồ sơ của bạn còn trống", "Trả lời vài câu để Sóng tính quỹ và lịch góp hợp với bạn. Lúc nào cũng sửa lại được.") : "";
    return;
  }
  const p = P();
  const fact = (k, v) => `<div class="fact">${k}<b>${v}</b></div>`;
  box.innerHTML = `
    <div class="profile-card">
      <h3>🙋 ${esc(p.name)}</h3>
      <div class="facts">
        ${fact("Tuổi", numberDescription(p,"age"))}${fact("Giới tính", GENDER_LABEL[p.gender])}
        ${fact("Hiện tại", OCCUPATION[p.occupation].label)}${fact(p.occupation === "student" ? "Tiền mỗi tháng" : "Lương mỗi tháng", numberDescription(p,"income",fmt))}
        ${fact("Đóng quỹ", FREQ_OPTIONS[freqOf(u)].label + (p.payday ? ` (ngày ${p.payday})` : ""))}${fact("Vai trò", u.role === "admin" ? "👑 Trưởng nhóm" : "Thành viên")}
        ${fact("Phong cách", p.styles.map((s) => STYLE_OPTIONS[s]).join("<br>"))}${fact("Chi tiêu", BUDGET_OPTIONS[p.budget].label)}
        ${VNPlan.target(p) ? (VNPlan.of(p) ? "" : fact("Ở phòng", HotelCatalog.description(computePlan(u).lodging))) + fact("Đi từ", esc(SongTrip.home())) + fact(`Đi ${SongTrip.name()} bằng`, VNPlan.chosen(VNPlan.target(p), p).label) : `${fact("Ở phòng", HotelCatalog.description(computePlan(u).lodging))}${fact("Đi Đà Nẵng bằng", (TRAVEL_OPTIONS[p.travel] || TRAVEL_OPTIONS.plane).label.replace(" (khứ hồi)", "") + (p.travel === "plane" ? " · " + ((CARRIERS.plane.find((c) => c.id === p.carrier) || {}).name || "chưa chọn hãng") : ""))}${fact("Xe máy", (TRANSPORT_OPTIONS[p.transport] || TRANSPORT_OPTIONS.share).label)}`}
      </div>
      <div class="actions"><button data-act="redo">📝 Làm lại khảo sát</button><button data-act="export">📤 Xuất tiến độ</button></div>
    </div>
    <div class="profile-card">${planHtml(u)}</div>
`;
}
$("#profileBody").addEventListener("click", (e) => {
  const act = e.target.dataset && e.target.dataset.act;
  if (act === "redo") { switchTab("chat"); redoSurvey(); }
  if (act === "backup") backup();
  if (act === "export") exportForAdmin();
  if (act === "settings") switchTab("settings");
  if (act === "delete") {
    const b = e.target;
    if (!confirm("Xóa hồ sơ và toàn bộ dữ liệu của hồ sơ này khỏi trình duyệt?")) return;
    logout(true);
  }
});

/* ---------------- Menu Đà Nẵng (phụ lục ảnh + giá) ---------------- */
let menuFilter = "all";
function renderMenu() {
  const box = $("#menuBody");
  const {active, matches} = Discovery.current();
  const cats = {all:"Tất cả", place:"📍 Địa điểm", photo:"📸 Chụp ảnh", food:"🍜 Món ăn", drink:"🥥 Đồ uống", stay:"🏨 Khách sạn"};
  const filters = Object.entries(cats).map(([key, label]) =>
    `<button type="button" class="filter ${menuFilter === key ? "on" : ""}" aria-pressed="${menuFilter === key}" data-filter="${key}">${label}</button>`).join("");
  if (menuFilter === "stay") return HotelCatalog.render(filters);
  const card = (img, item, price) => `<article id="discovery-${img}" class="menu-card">
      <div class="item-img" data-img="${img}"><span>${item.emoji}</span></div>
      <div class="menu-info">
        <h4>${esc(item.name)}</h4>
        ${item.area ? `<p class="discovery-area">${esc(item.area)}</p>` : ""}
        <p>${esc(item.desc)}${item.tip ? `<br><span class="tip">📸 ${esc(item.tip)}</span>` : ""}</p>
      </div>
      <div class="menu-price">${price}</div>
      ${item.cat ? `<div class="discovery-card-actions">
        <button type="button" data-ask-place="${item.id}">Hỏi Sóng<span class="discovery-visually-hidden"> về ${esc(item.name)}</span></button>
        ${["place","photo"].includes(item.cat) ? `<a href="${esc(Discovery.mapUrl(item))}" target="_blank" rel="noopener noreferrer">Bản đồ ↗</a>` : ""}
      </div>` : ""}
      ${reviewRow(img)}
      <small class="src">${item.sourceUrl ? `<a href="${esc(item.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(item.src)} ↗</a>` : `Nguồn: ${esc(item.src || "")}`}</small>
    </article>`;
  let count = 0;
  const sections = [];
  for (const category of Object.keys(CAT_LABEL)) {
    if (menuFilter !== "all" && menuFilter !== category) continue;
    const items = CATALOG.filter(item => item.cat === category && matches(item));
    if (!items.length) continue;
    count += items.length;
    sections.push(`<h3>${CAT_LABEL[category]}</h3><div class="menu-grid">${items.map(item => card(item.id, item,
      item.priceNote || (item.price ? `${catalogPrice(item)} <small>/ ${esc(item.unit)}</small>` : "Miễn phí"))).join("")}</div>`);
  }
  if (menuFilter === "all" && !active)
    sections.push('<section class="hotel-entry"><h3>Khách sạn</h3><button type="button" class="filter" data-filter="stay">Tìm khách sạn từ 1 đến 5 sao</button></section>');
  replaceImageMarkup(box, `<div class="filters" aria-label="Loại trải nghiệm">${filters}</div>
    ${active ? `<p class="discovery-results" role="status">${count ? `${count} mục phù hợp` : "Chưa tìm thấy. Thử từ khác hoặc bỏ lọc."}</p>` : ""}
    ${sections.join("")}
    ${count ? '<p class="note">Giá tham khảo. Xem nguồn trên từng thẻ.</p>' : ""}`, true);
  hydrateImages(box);
}
$("#menuBody").addEventListener("click", (e) => {
  const f = e.target.closest("[data-filter]");
  if (!f) return;
  if (menuFilter === f.dataset.filter) return;
  menuFilter = f.dataset.filter;
  HotelCatalog.resetPage();
  refreshPanels("menu");
});

/* ---------------- Trưởng nhóm (admin) ---------------- */
function memberStatus(u) {
  const rows = schedule(u);
  const fund = computePlan(u).fund;
  const pd = paid(u);
  if (pd >= fund) return { cls: "ok", text: "🏆 Đã đủ quỹ" };
  if (!rows.length) return { cls: "", text: "📅 Chưa chọn ngày đi" };
  if (rows.some((r) => r.past && !r.done)) return { cls: "bad", text: "⚠️ Trễ hạn góp" };
  if (rows.some((r) => r.current && !r.done)) return { cls: "warn", text: "⏳ Đến kỳ góp" };
  return { cls: "ok", text: "✅ Đúng lịch" };
}
function refreshHeader() {
  const u = U();
  $("#countdown").textContent = countdownText(); nextTrip.save();
  $(".trip-tag").textContent = "Đà Nẵng · " + (currentTrip(u).confirmed ? `${currentTrip(u).nights + 1}N${currentTrip(u).nights}Đ ở Đà Nẵng` : "Lịch chuyến đi");
  $("#btnLogout").hidden = !u;
  if (!u || !P().onboarded) {
    $("#heroTitle").textContent = u && P().name ? `Chào ${P().name}! 👋` : "Xin chào bạn! 👋";
    $("#bar").style.width = "0%";
    $("#progressLabel").textContent = "Trò chuyện với Sóng để lập kế hoạch riêng cho bạn";
    return;
  }
  const fund = computePlan(u).fund, pd = paid(u);
  const pct = fundPercent(pd, fund);
  $("#heroTitle").textContent = `Chào ${P().name}! 👋`;
  $("#bar").style.width = pct + "%";
  $("#progressLabel").textContent = `Đã góp ${fmt(pd)} / ${fmt(fund)} (${pct}%)`;
}
const unrenderedPanels = new Set(["overview", "explore", "profile", "menu", "admin"]);
function renderActivePanel() {
  const name = $(".tab.active")?.dataset.tab;
  if (name === "settings") return typeof renderSettings === "function" && renderSettings();
  if (name === "menu") CustomPlaces.render();
  if (!unrenderedPanels.delete(name)) return;
  if (name === "overview") renderDashboard();
  if (name === "explore") renderExplore();
  if (name === "profile") renderProfile();
  if (name === "menu") renderMenu();
  if (name === "admin") renderAdmin();
}
function refreshPanels(...names) {
  names.forEach(name => unrenderedPanels.add(name));
  renderActivePanel();
}
function refreshAll() {
  refreshHeader();
  document.querySelector('[data-tab="admin"]').hidden = !U();
  refreshPanels("overview", "explore", "profile", "admin");
}

function switchTab(name) {
  if (typeof SongBilling !== "undefined" && !SongBilling.allowTab(name)) name="settings";
  const current = $(".tab.active");
  const next = document.querySelector(`.tab[data-tab="${name}"]`);
  if (!next || next.hidden) return;
  if (current !== next) {
    current?.classList.remove("active");
    current?.removeAttribute("aria-current");
    $(".panel.active")?.classList.remove("active");
    next.classList.add("active");
    $("#" + name).classList.add("active");
  }
  next.setAttribute("aria-current", "page");
  renderActivePanel();
  if (name === "menu") CustomPlaces.loadGroup();
  if (name === "chat") { scrollChatToEnd(); setTimeout(calendarCheck, 200); }
}
document.querySelectorAll(".tab").forEach((tab) => tab.addEventListener("click", () => switchTab(tab.dataset.tab)));

$("#composer").addEventListener("submit", (e) => {
  e.preventDefault();
  const v = $("#input").value;
  $("#input").value = "";
  handle(v);
});
$("#btnLogout").addEventListener("click", () => switchTab("settings"));

