const HotelCatalog = (() => {
  const box = document.getElementById("menuBody");
  const query = document.getElementById("discoveryQuery");
  const perPage = 12;
  const money = rate => fmt(rate) + "/đêm";
  const links = (url,label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`;
  let directory, loading, loadFailed, filters = {}, limit = perPage, session;
  let visible = [];

  function areaOf(address) {
    const a = normalized(address);
    if (/non nuoc|truong sa|hoa hai|tan tra/.test(a)) return "resort";
    if (/vo nguyen giap|my khe|an thuong|ha bong|pham van dong|le binh|ho nghinh|duong dinh nghe|my an/.test(a)) return "beach";
    if (/bach dang|tran hung dao|song han/.test(a)) return "river";
    if (/nguyen huu tho|duy tan|hai huy tap/.test(a)) return "airport";
    if (/hai chau|hoa cuong/.test(a)) return "center";
    return "other";
  }

  function load() {
    if (directory || loading || loadFailed) return;
    const script = document.createElement("script");
    script.src = "hotel-directory.js?v=1";
    script.onload = () => {
      document.dispatchEvent(new Event("song-hotel-directory"));
      loading = null;
      directory = HOTEL_DIRECTORY.flatMap(([stars,status,source,rows],group) =>
        rows.map(([name,address], index) => ({
          id: `directory-${group}-${index}`, name, address, area:areaOf(address), stars,status,source, rooms:[],services:[],
        })))
        .filter(h => !HOTEL_DATA.hotels.some(item =>
          normalized(item.directoryName || item.name).replace(/ da nang$/, "") === normalized(h.name).replace(/ da nang$/, "") ||
          normalized(h.name).includes(normalized(item.name.split(" ").slice(0,2).join(" "))) &&
          normalized(h.address).includes(normalized(item.address.split(",")[0]))));
      if (menuFilter === "stay") refreshPanels("menu");
    };
    script.onerror = () => {
      loading = null;
      loadFailed = true;
      script.remove();
      if (menuFilter === "stay") refreshPanels("menu");
    };
    loading = script;
    document.head.append(script);
  }

  function open(prefs) {
    session = U();
    filters = {stars:prefs?.stars || "",area:prefs?.area === "any" ? "" : prefs?.area || "",
      services:prefs?.services || [],capacity:""};
    limit = perPage;
    query.value = "";
    menuFilter = "stay";
    refreshPanels("menu");
    switchTab("menu");
    document.getElementById("menu").scrollTop = 0;
  }

  function matchingRooms(hotel) {
    return hotel.rooms.filter(room => room.capacity >= (filters.capacity || 1) &&
      (filters.services || []).every(service => HotelChat.servicesFor(hotel,room).includes(service)));
  }

  function search() {
    const terms = normalized(query.value).trim().split(/\s+/).filter(Boolean);
    return [...HOTEL_DATA.hotels, ...(directory || [])].flatMap(h => {
      const words = normalized(h.name + " " + h.address + " " + HOTEL_DATA.areas[h.area]);
      if (filters.stars && Number(filters.stars) !== h.stars || !HotelChat.matchesArea(filters.area,h.area) ||
          !terms.every(term => words.includes(term))) return [];
      const rooms = matchingRooms(h);
      if (!rooms.length && (filters.capacity || filters.services?.length)) return [];
      return [{...h, shownRooms:rooms, from:Math.min(...rooms.filter(r => r.rate).map(r => r.rate))}];
    }).sort((a,b) => a.from - b.from || a.name.localeCompare(b.name,"vi"));
  }

  function field(key,label,entries,empty) {
    return `<label>${label}<select data-hotel-filter="${key}"><option value="">${empty}</option>${
      entries.map(([value,name])=>`<option value="${value}" ${String(filters[key]) === String(value) ? "selected" : ""}>${name}</option>`).join("")}</select></label>`;
  }

  function bookingLink(h, {isolated=false}={}) {
    const booking = new URL("https://www.booking.com/searchresults.vi.html");
    booking.searchParams.set("ss",h.name + ", Đà Nẵng");
    const trip = isolated ? null : currentTrip();
    if (trip?.confirmed && trip.nights > 0) {
      booking.searchParams.set("checkin",tripDay(trip.firstDay));
      booking.searchParams.set("checkout",tripDay(trip.lastDay));
    }
    return booking.href;
  }

  function card(h) {
    const classification = h.equivalent || h.status === "equivalent" ? `Tương đương ${h.stars} sao`
      : h.status === "archive" ? `${h.stars} sao · danh bạ cũ` : h.stars ? `${h.stars} sao` : "Chưa xác minh hạng";
    const max = Math.max(0,...h.rooms.map(r=>r.capacity));
    const serviceList = [...new Set(h.shownRooms.flatMap(r=>HotelChat.servicesFor(h,r)))];
    const rooms = h.shownRooms.map(r => `<li><div><strong>${esc(r.name)}</strong><small>Tối đa ${r.capacity} người${r.capacityNote ? " · " + esc(r.capacityNote) : ""}</small></div>
      <span>${r.rate ? `<strong>${money(r.rate)}</strong><small>${r.estimated ? "Ước tính" : "Tham khảo"}</small>` : "Hỏi giá"}</span>
      <button type="button" ${r.rate ? `data-hotel-room="${h.id}/${r.id}"` : `data-hotel-quote="${h.id}" data-room="${r.id}"`} aria-label="${r.rate ? "Chọn" : "Nhập báo giá"} ${esc(r.name)} tại ${esc(h.name)}">${r.rate ? "Chọn phòng" : "Nhập giá"}</button></li>`).join("");
    const map = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(h.name + " " + h.address + " Đà Nẵng");
    return `<article class="hotel-card">
      <header><span>${classification}</span><p>${Number.isFinite(h.from) ? "Từ " + money(h.from) : "Chưa có giá"}</p></header>
      <h4>${esc(h.name)}</h4><p class="hotel-address">${esc(h.address)}</p>
      ${max ? `<p class="hotel-capacity">Tối đa ${max} người ${max > 4 ? "mỗi căn đã tra cứu" : "mỗi phòng/căn đã tra cứu"}</p>`
        : '<p class="hotel-capacity">Sức chứa và giá cần xác nhận với chỗ ở.</p>'}
      ${serviceList.length ? `<p class="hotel-service-list">${serviceList.map(id=>`<span>${HOTEL_DATA.services[id]}</span>`).join("")}</p>` : ""}
      ${rooms ? `<ul class="hotel-rooms">${rooms}</ul>` : ""}
      ${h.rateNote ? `<p class="hotel-source-note">${esc(h.rateNote)}</p>` : ""}
      <footer><button type="button" data-hotel-quote="${h.id}">Nhập báo giá</button>
        ${links(bookingLink(h),"Tra giá theo ngày")}${links(map,"Bản đồ")}${links(h.source,h.rooms.length ? "Thông tin phòng" : "Danh bạ")}
        ${h.amenitiesSource ? links(h.amenitiesSource,"Tiện ích") : ""}
        ${h.priceSource && h.priceSource !== h.source ? links(h.priceSource,"Nguồn giá") : ""}</footer>
    </article>`;
  }

  function render(nav) {
    if (session !== U()) {session = U(); filters = {}; limit = perPage;}
    load();
    visible = search();
    const tiers = Object.entries(HOTEL_DATA.tiers).map(([star,r]) =>
      `<button type="button" data-hotel-tier="${star}" aria-pressed="${Number(filters.stars) === +star}"><strong>${star} sao</strong><span>${fmt(r.low)} – ${fmt(r.high)}</span></button>`).join("");
    const services = Object.entries(HOTEL_DATA.services).map(([key,label]) =>
      `<label><input type="checkbox" data-hotel-service="${key}" ${filters.services?.includes(key) ? "checked" : ""}>${label}</label>`).join("");
    replaceImageMarkup(box,`<div class="filters" aria-label="Loại trải nghiệm">${nav}</div>
      <section class="hotel-catalog" aria-label="Khách sạn Đà Nẵng">
        <header class="hotel-catalog-head"><h3>Khách sạn Đà Nẵng</h3>
          <button type="button" data-hotel-advice>Hỏi Sóng chọn phòng</button></header>
        <p class="hotel-source-note">Khoảng giá dự trù cho một phòng hoặc căn mỗi đêm.</p>
        <div class="hotel-tiers">${tiers}</div>
        <div class="hotel-filters">
          ${field("stars","Hạng",Object.keys(HOTEL_DATA.tiers).map(k=>[k,k+" sao"]),"Mọi hạng")}
          ${field("area","Khu vực",Object.entries(HOTEL_DATA.areas),"Mọi khu vực")}
          ${field("capacity","Sức chứa",[1,2,3,4,5,6,7,8,9,10,12,16].map(n=>[n,n+"+ người"]),"Mọi sức chứa")}
        </div>
        <fieldset class="hotel-services"><legend>Tiện ích</legend>${services}</fieldset>
        <p class="hotel-results" role="status">${visible.length.toLocaleString("vi-VN")} kết quả · Giá tham khảo từ thấp đến cao</p>
        <p class="hotel-source-note">Giá phụ thuộc ngày đi và loại phòng. Các chỗ cần hỏi giá nằm cuối danh sách.</p>
        ${loading ? '<p class="hotel-source-note">Đang tải danh bạ…</p>' : ""}
        ${loadFailed ? '<p class="hotel-source-note">Chưa tải được danh bạ. <button type="button" data-hotel-retry>Thử lại</button></p>' : ""}
        <div class="hotel-grid">${visible.slice(0,limit).map(card).join("")}</div>
        ${!visible.length && !loading ? '<p class="empty">Chưa có chỗ ở phù hợp. Bạn thử bớt điều kiện lọc nhé.</p>' : ""}
        ${visible.length > limit ? `<button class="hotel-more" type="button" data-hotel-more>Xem thêm ${Math.min(perPage,visible.length-limit)} chỗ ở</button>` : ""}
      </section>`,true);
  }

  function rerender(control) {
    limit = perPage;
    refreshPanels("menu");
    if (control) box.querySelector(control)?.focus({preventScroll:true});
  }

  function quote(h,room) {
    const dialog = document.createElement("dialog");
    dialog.className = "hotel-quote";
    dialog.innerHTML = `<form>
      <h3>Nhập báo giá</h3><p>${esc(h.name)}</p>
      <label>Tên phòng hoặc căn<input name="room" maxlength="80" value="${esc(room?.name || "")}" placeholder="Phòng gia đình"></label>
      <label>Sức chứa tối đa<input name="capacity" type="number" inputmode="numeric" min="1" max="16" step="1" value="${room?.capacity || ""}" required></label>
      <label>Giá mỗi phòng hoặc căn một đêm (đ)<input name="rate" type="number" inputmode="numeric" min="1" max="1000000000" step="1" required></label>
      <div><button type="button" data-hotel-close>Đóng</button><button type="submit">Dùng báo giá</button></div>
    </form>`;
    dialog.addEventListener("close",()=>dialog.remove());
    dialog.querySelector("[data-hotel-close]").onclick = () => dialog.close();
    dialog.querySelector("form").onsubmit = event => {
      event.preventDefault();
      const data = new FormData(event.target);
      const selection = {quote:{name:h.name,roomName:data.get("room").trim() || "Phòng theo báo giá",capacity:+data.get("capacity"),rate:+data.get("rate")}};
      dialog.close();
      chooseLodging(h,selection);
    };
    document.body.append(dialog);
    dialog.showModal();
  }

  box.addEventListener("change", event => {
    if (!event.target.matches("[data-hotel-filter],[data-hotel-service]")) return;
    const {hotelFilter,hotelService} = event.target.dataset;
    if (hotelFilter) filters[hotelFilter] = event.target.value;
    else filters.services = [...box.querySelectorAll("[data-hotel-service]:checked")].map(el=>el.dataset.hotelService);
    rerender(hotelFilter ? `[data-hotel-filter="${hotelFilter}"]` : `[data-hotel-service="${hotelService}"]`);
  });

  box.addEventListener("click", event => {
    const button = event.target.closest("[data-hotel-tier],[data-hotel-more],[data-hotel-room],[data-hotel-quote],[data-hotel-retry],[data-hotel-advice]");
    if (!button) return;
    if (button.hasAttribute("data-hotel-advice")) return HotelAdvice.start();
    const {hotelTier,hotelRoom,hotelQuote} = button.dataset;
    if (hotelTier) {
      filters.stars = String(filters.stars) === hotelTier ? "" : hotelTier;
      return rerender(`[data-hotel-tier="${hotelTier}"]`);
    }
    if (button.hasAttribute("data-hotel-more")) {
      const end = limit;
      const grid = box.querySelector(".hotel-grid");
      limit += perPage;
      grid.insertAdjacentHTML("beforeend",visible.slice(end,limit).map(card).join(""));
      grid.children[end]?.querySelector("button")?.focus({preventScroll:true});
      if (visible.length <= limit) button.remove();
      else button.textContent = `Xem thêm ${Math.min(perPage,visible.length-limit)} chỗ ở`;
      return;
    }
    if (button.hasAttribute("data-hotel-retry")) {
      loadFailed = false;
      return refreshPanels("menu");
    }
    const selection = hotelRoom && HotelChat.findSelection(hotelRoom);
    if (selection) return chooseLodging(HOTEL_DATA.hotels.find(h=>h.id===selection.hotelId),selection);
    const hotel = visible.find(h=>h.id===hotelQuote);
    if (hotel) quote(hotel,hotel.rooms.find(r=>r.id===button.dataset.room));
  });

  function description(stay) {
    if (stay.legacy) return stay.capacity + " người/phòng";
    if (stay.pending) return "Chờ chốt số người";
    return `${stay.rooms} phòng/căn · ${stay.guests} người`;
  }

  function summary(plan) {
    const stay = plan.lodging;
    const allocation = stay.allocations.map((group,i) => {
      const parts = [];
      if (group.count > group.larger) parts.push(`${group.count-group.larger} phòng × ${group.lower} người`);
      if (group.larger) parts.push(`${group.larger} phòng × ${group.lower+1} người`);
      return `<li>${stay.separate ? ["Nam · ","Nữ · "][i] : ""}${parts.join(" + ")}</li>`;
    }).join("");
    return `<div class="hotel-plan-summary"><strong>${esc(stay.name)}</strong>
      ${stay.roomName ? `<p>${esc(stay.roomName)}</p>` : ""}
      <p>${description(stay)} · ${plan.trip.nights} đêm</p>
      ${allocation ? `<ul>${allocation}</ul>` : ""}
      <p><strong>${fmt(plan.stayTotal)}</strong> mỗi người${!stay.legacy && !stay.pending ? ` · ${fmt(plan.stayGroupTotal)} cả đoàn` : ""}</p>
      <div><button type="button" data-edit-lodging>Sửa với Sóng</button><button type="button" data-browse-lodging>Tìm khách sạn</button></div></div>`;
  }

  return {render,open,summary,description,bookingLink,load,resetPage:()=>{limit=perPage;}};
})();
