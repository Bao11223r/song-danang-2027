/* SongKit: những việc các app du lịch lớn có mà Sóng còn thiếu, gắn vào tab Kế hoạch.
   - Lịch: khu của từng điểm, chỉ đường cả ngày trên Google Maps, đêm Cầu Rồng phun lửa, chia sẻ lịch.
   - Chuẩn bị: danh sách mang theo và việc cần làm, suy ra từ kế hoạch thật của người dùng. Lưu trong hồ sơ (P().kit) nên được đồng bộ.
   - Sổ tay: số khẩn cấp, câu giao tiếp, đổi tiền, lưu ý. Dùng được khi mất mạng (tỷ giá dùng bản đã lưu).
   Chữ trong file này có sẵn hai thứ tiếng qua L(vi, en) nên các khung đều gắn data-no-i18n. */
const SongKit = (() => {
  const en = () => typeof SongI18n !== "undefined" && SongI18n.lang() === "en";
  const L = (vi, e) => en() ? e : vi;
  const AREA_NAME = { center: ["Trung tâm", "City centre"], beach: ["Biển Mỹ Khê", "My Khe beach"], sontra: ["Sơn Trà", "Son Tra"], south: ["Ngũ Hành Sơn", "Marble Mountains"], north: ["Nam Ô – Hải Vân", "Nam O – Hai Van"], west: ["Phía tây (núi)", "Western hills"] };
  const areaName = (k) => AREA_NAME[k] ? L(...AREA_NAME[k]) : "";
  const item = (id) => CATALOG.find((x) => x.id === id);
  const isPlace = (id) => ["place", "photo"].includes(item(id)?.cat);
  const spot = (id) => { const it = item(id); return it.name + (it.area ? " " + it.area : "") + (SongTrip.place() ? "" : ", Đà Nẵng"); };

  /* ---------- Lịch từng ngày ---------- */
  const placesOf = (rows) => rows.filter((x) => x.img && isPlace(x.img)).map((x) => x.img);
  // Google Maps trên điện thoại chỉ nhận ít điểm dừng; điểm đầu để trống = vị trí hiện tại
  function routeUrl(ids) {
    const stops = ids.map(spot), last = stops.pop();
    return "https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=" + encodeURIComponent(last) + (stops.length ? "&waypoints=" + encodeURIComponent(stops.slice(-3).join("|")) : "");
  }
  // Ban ngày còn trống từ 3 tiếng: gợi ý điểm hợp mùa chưa có trong kế hoạch
  function freeTime(rows, trip, day) {
    if (!trip.confirmed) return "";
    const { from, to } = tripDaySlots(trip, day), at = (h) => day + h * 60 * TRIP_MINUTE;
    const taken = rows.filter((x) => x.img && isPlace(x.img)).map((x) => x.ms);
    const free = [[8.5, 11.5, L("Buổi sáng", "Morning")], [14, 17.5, L("Buổi chiều", "Afternoon")]].filter(([a, b]) => from <= at(a) && to >= at(b) && !taken.some((t) => t >= at(a) - 30 * TRIP_MINUTE && t < at(b)) && !rows.some((x) => ["bana", "thantai", "hoaphuthanh", "haivan", "mikazuki"].includes(x.img)));
    if (!free.length) return "";
    const near = placesOf(rows).map((id) => TRIP_AREAS[id]), plan = U().plan;
    const skip = new Set([...VISIT_SLOTS.evening, ...VISIT_SLOTS.sunrise, "bana", "thantai", "hoaphuthanh", "haivan", "mikazuki"]);
    const picks = Season.rank(["place", "photo"]).map((x) => x.it || x).filter((it) => it?.id && !plan[it.id] && !skip.has(it.id));
    const list = [...picks.filter((it) => near.includes(TRIP_AREAS[it.id])), ...picks.filter((it) => !near.includes(TRIP_AREAS[it.id]))].slice(0, 3);
    if (!list.length) return "";
    return `<div class="day-free" data-no-i18n><p>🕑 ${free.map((x) => x[2]).join(L(" và ", " and ").toLowerCase())} ${L("còn trống. Thêm một điểm?", free.length > 1 ? "are free. Add a stop?" : "is free. Add a stop?")}</p><div>${list.map((it) => `<button type="button" data-kit-add="${it.id}">＋ ${it.emoji} ${esc(tr(it.name))}</button>`).join("")}</div></div>`;
  }
  function dayBar(rows, trip, day) {
    if (SongTrip.place()) { // nơi khác Đà Nẵng: chưa có khu vực từng điểm, chỉ mở chỉ đường theo tên
      const ids = rows.filter((x) => String(x.img).includes("-s")).map((x) => x.img);
      return ids.length ? `<div class="day-route" data-no-i18n><a href="${esc(routeUrl(ids))}" target="_blank" rel="noopener noreferrer">🧭 ${L("Chỉ đường cả ngày", "Directions for the day")}</a></div>` : "";
    }
    const ids = placesOf(rows), gap = freeTime(rows, trip, day);
    if (!ids.length) return gap;
    const areas = ids.map((id) => TRIP_AREAS[id]).filter((a, i, all) => a && a !== all[i - 1]);
    return `<div class="day-route" data-no-i18n>${areas.length ? `<span>📍 ${areas.map(areaName).join(" → ")}</span>` : ""}
      <a href="${esc(routeUrl(ids))}" target="_blank" rel="noopener noreferrer">🧭 ${ids.length > 1 ? L("Chỉ đường cả ngày", "Directions for the day") : L("Chỉ đường", "Directions")} ↗</a></div>${gap}`;
  }
  function slotExtra(row, trip) {
    if (!row.img || !isPlace(row.img)) return "";
    let note = "";
    if (row.img === "dragon" && trip.confirmed) note = fireNight(tripDayStart(row.ms))
      ? L("🔥 Đêm nay cầu phun lửa, nước lúc 21:00. Nên đến trước 20:30.", "🔥 The dragon breathes fire tonight at 21:00. Arrive before 20:30.")
      : L("Tối này cầu không phun lửa (chỉ thứ Sáu, thứ Bảy, Chủ nhật và lễ lớn).", "No fire show tonight (Friday, Saturday, Sunday and major holidays only).");
    return `${note ? `<p class="slot-note" data-no-i18n>${note}</p>` : ""}<a class="slot-map" data-no-i18n href="${esc("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(spot(row.img)))}" target="_blank" rel="noopener noreferrer">${L("Bản đồ", "Map")} ↗</a>`;
  }
  const tr = (s) => typeof SongI18n !== "undefined" ? SongI18n.t(s) : s;
  function shareText() {
    const { days, trip } = buildItinerary(U());
    return [`🌊 ${L("Lịch " + SongTrip.name(), SongTrip.name() + " itinerary")} · ${dateLabel(tripDay(trip.firstDay))}–${dateLabel(tripDay(trip.lastDay))}`,
      ...days.map((rows, i) => `\n${L("Ngày", "Day")} ${i + 1} (${dateLabel(tripDay(trip.firstDay + i * TRIP_DAY)).slice(0, 5)})\n` + rows.map((x) => `${tr(x.label || x.time)}  ${x.emoji} ${tr(x.title)}`).join("\n"))].join("\n");
  }
  async function share(button) {
    const text = shareText(), old = button.textContent;
    try {
      if (navigator.share && matchMedia("(pointer:coarse)").matches) return await navigator.share({ text });
      await navigator.clipboard.writeText(text);
      button.textContent = L("Đã chép ✓", "Copied ✓");
    } catch (e) { if (e?.name !== "AbortError") button.textContent = L("Chưa chia sẻ được", "Couldn't share"); }
    setTimeout(() => { button.textContent = old; }, 2000);
  }

  /* ---------- Chuẩn bị ---------- */
  function prepGroups(u = U()) {
    const p = u.profile, trip = currentTrip(u), month = new Date(trip.firstDay).getUTCMonth() + 1;
    const has = (...ids) => ids.some((id) => u.plan[id] > 0), days = trip.nights + 1;
    const own = SongTrip.place();
    if (own) return [
      ["todo", "📌", L("Việc cần làm", "To do"), [["book", L("Đặt vé đi lại khứ hồi", "Book return transport")], ["room", L("Đặt phòng và lưu xác nhận", "Book your stay and save the confirmation")], own.island && ["boat", L("Xem lịch tàu và tin biển động", "Check boat times and sea warnings")], en() && ["visa", "Check visa rules and passport validity for Vietnam"], ["offline", L(`Tải bản đồ ${own.name} ngoại tuyến trong Google Maps`, `Download an offline map of ${own.name} in Google Maps`)], ["weather", L("Xem lại dự báo thời tiết trước ngày đi 3 ngày", "Check the forecast 3 days before you leave")]]],
      ["docs", "🪪", L("Giấy tờ và tiền", "Documents and money"), [["id", L("Giấy tờ tùy thân", "Passport or ID")], ["licence", L("Giấy phép lái xe (thuê xe máy)", "Driving licence and permit valid in Vietnam (to rent a motorbike)")], ["cash", L("Thẻ ngân hàng và ít tiền mặt", "Bank card and some cash")]]],
      ["wear", "🎒", L(`Hợp với ${own.name}`, `For ${own.name}`), [["clothes", L(`Quần áo cho ${days} ngày`, `Clothes for ${days} day${days > 1 ? "s" : ""}`)], ...SongTrip.packList().map((x, i) => ["g" + i, x])]],
      ["care", "🧴", L("Sức khỏe và đồ dùng", "Health and gear"), [["meds", L("Thuốc đang dùng hằng ngày", "Your regular medicines")], ["charger", L("Sạc điện thoại", "Phone charger")]]],
    ].map(([id, icon, name, list]) => ({ id, icon, name, list: list.filter(Boolean).map(([k, t]) => ({ k: id + "." + k, t })) }));
    const plane = trip.mode === "plane", rain = month >= 9, cool = month >= 11 || month <= 3;
    return [
      ["todo", "📌", L("Việc cần làm", "To do"), [
        ["book", L(plane ? "Đặt vé máy bay khứ hồi" : trip.mode === "bus" ? "Đặt vé xe khách khứ hồi" : "Đặt vé tàu khứ hồi", plane ? "Book return flights" : trip.mode === "bus" ? "Book return bus tickets" : "Book return train tickets")],
        ["room", L("Đặt phòng và lưu xác nhận", "Book your stay and save the confirmation")],
        has("bana") && ["bana", L("Mua vé Bà Nà, kiểm tra giờ cáp treo", "Buy Ba Na Hills tickets and check cable car times")],
        en() && ["visa", "Check visa rules and passport validity for Vietnam"],
        en() && ["esim", "Get an eSIM or plan for data"],
        ["offline", L("Tải bản đồ Đà Nẵng ngoại tuyến trong Google Maps", "Download an offline map of Da Nang in Google Maps")],
        ["weather", L("Xem lại dự báo thời tiết trước ngày đi 3 ngày", "Check the forecast 3 days before you leave")],
      ]],
      ["docs", "🪪", L("Giấy tờ và tiền", "Documents and money"), [
        ["id", L("Giấy tờ tùy thân", "Passport or ID")],
        ["licence", L("Giấy phép lái xe (thuê xe máy)", "Driving licence and permit valid in Vietnam (to rent a motorbike)")],
        en() && ["insurance", "Travel insurance that covers motorbikes, if you ride"],
        ["cash", L("Thẻ ngân hàng và ít tiền mặt", "Bank card and some cash")],
      ]],
      ["wear", "👕", L("Quần áo", "Clothes"), [
        ["clothes", L(`Quần áo cho ${days} ngày`, `Clothes for ${days} day${days > 1 ? "s" : ""}`)],
        ["swim", L("Đồ bơi", "Swimwear")],
        ["sandals", L("Dép đi biển", "Sandals")],
        has("marble", "sontra", "banco", "bana", "namo", "muinghe", "obama", "ghenhbang", "haivan", "hoaphuthanh") && ["shoes", L("Giày đế bám để leo bậc đá, đi bộ nhiều", "Shoes with grip for stone steps and walking")],
        has("sontra", "baibut", "marble", "conga") && ["modest", L("Áo kín vai, quần hoặc váy qua gối khi vào chùa, nhà thờ", "Covered shoulders and knees for pagodas and churches")],
        (has("bana", "haivan") || cool) && ["jacket", L("Áo khoác mỏng (trên núi hoặc trời mát)", "Light jacket (mountains or cool weather)")],
        rain ? ["raincoat", L("Áo mưa, ô gấp (mùa mưa)", "Raincoat or umbrella (rainy season)")] : ["hat", L("Mũ, kính râm", "Hat and sunglasses")],
        has("mikazuki", "hoaphuthanh", "thantai") && ["spare", L("Bộ đồ khô để thay sau khi chơi nước", "Dry clothes to change into after water activities")],
      ]],
      ["care", "🧴", L("Sức khỏe và đồ dùng", "Health and gear"), [
        ["sun", L("Kem chống nắng", "Sunscreen")],
        ["meds", L("Thuốc đang dùng hằng ngày", "Your regular medicines")],
        !plane && ["motion", L("Gối cổ, đồ chống say xe", "Neck pillow and motion sickness remedy")],
        ["charger", L("Sạc và pin dự phòng" + (plane ? " (để trong hành lý xách tay)" : ""), "Charger and power bank" + (plane ? " (in carry-on)" : ""))],
        ["pouch", L("Túi chống nước cho điện thoại", "Waterproof phone pouch")],
      ]],
    ].map(([id, icon, name, list]) => ({ id, icon, name, list: list.filter(Boolean).map(([k, t]) => ({ k: id + "." + k, t })) }));
  }
  const kit = () => { const k = P().kit; return { done: k?.done || {}, own: k?.own || [] }; };
  function save(change) { const k = kit(); change(k); P().kit = { done: { ...k.done }, own: [...k.own] }; saveDb(); }
  function progress() {
    const k = kit(), all = [...prepGroups().flatMap((g) => g.list.map((x) => x.k)), ...k.own.map((x) => x.id)];
    return { done: all.filter((id) => k.done[id]).length, all: all.length };
  }
  const check = (id, text, own) => `<li><label><input type="checkbox" data-kit-check="${esc(id)}" ${kit().done[id] ? "checked" : ""}><span>${esc(text)}</span></label>${own ? `<button type="button" data-kit-del="${esc(id)}" aria-label="${L("Xóa", "Delete")} ${esc(text)}">×</button>` : ""}</li>`;
  const progressHtml = () => { const s = progress(); return `<span><b>${s.done}/${s.all}</b> ${L("mục đã xong", "done")}</span><progress max="${s.all}" value="${s.done}" aria-label="${L("Tiến độ chuẩn bị", "Packing progress")}"></progress>`; };
  function prepHtml() {
    const own = kit().own;
    return `<div class="card kit-head"><h3>🎒 ${L("Chuẩn bị chuyến đi", "Get ready")}</h3><p class="hint">${L("Sóng chọn theo ngày đi, phương tiện và các điểm trong kế hoạch của bạn.", "Based on your dates, transport and planned places.")}</p><div class="kit-progress">${progressHtml()}</div></div>
      <div class="kit-grid">${prepGroups().map((g) => `<section class="card"><h3>${g.icon} ${g.name}</h3><ul class="kit-list">${g.list.map((x) => check(x.k, x.t)).join("")}</ul></section>`).join("")}
      <section class="card"><h3>✏️ ${L("Của riêng bạn", "Your own")}</h3><ul class="kit-list">${own.map((x) => check(x.id, x.t, true)).join("")}</ul>
        <form class="kit-add"><input name="t" maxlength="80" autocomplete="off" aria-label="${L("Món hoặc việc cần thêm", "Item to add")}" placeholder="${L("Thêm món hoặc việc…", "Add an item…")}"><button>${L("Thêm", "Add")}</button></form></section></div>`;
  }

  /* ---------- Sổ tay ---------- */
  const PHRASES = [
    ["Basics", [["Hello", "Xin chào", "sin chow"], ["Thank you", "Cảm ơn", "kahm uhn"], ["Sorry / excuse me", "Xin lỗi", "sin loy"], ["Yes / no", "Có / không", "kaw / khohm"], ["I don't understand", "Tôi không hiểu", "toy khohm hyew"]]],
    ["Food and shopping", [["How much is it?", "Bao nhiêu tiền?", "bow nyew tyen"], ["Too expensive", "Đắt quá", "dat kwa"], ["The bill, please", "Tính tiền giúp tôi", "ting tyen yoop toy"], ["Not spicy, please", "Đừng cho cay", "dung chaw kai"], ["I'm vegetarian", "Tôi ăn chay", "toy an chai"], ["I'm allergic to peanuts", "Tôi bị dị ứng đậu phộng", "toy bee yee ung dow fohm"], ["I'm allergic to seafood", "Tôi bị dị ứng hải sản", "toy bee yee ung hai san"], ["No fish sauce", "Không cho nước mắm", "khohm chaw nuhk mam"]]],
    ["Getting around", [["Where is the toilet?", "Nhà vệ sinh ở đâu?", "nya vay sing uh dow"], ["Please take me to this address", "Cho tôi đến địa chỉ này", "chaw toy den dee-a chee nai"], ["Stop here, please", "Dừng ở đây", "yoong uh day"], ["I want to rent a motorbike", "Tôi muốn thuê xe máy", "toy moo-un tweh seh mai"]]],
    ["Emergency", [["Help!", "Cứu tôi với!", "kuh-oo toy voy"], ["Call an ambulance", "Gọi xe cấp cứu giúp tôi", "goy seh kup kuh-oo yoop toy"], ["I need a doctor", "Tôi cần bác sĩ", "toy kun bak see"], ["I've lost my passport", "Tôi bị mất hộ chiếu", "toy bee mut hoh chyew"]]],
  ];
  const DIALECT = [["mô", "đâu"], ["tê", "kia"], ["răng", "sao"], ["rứa", "vậy, thế"], ["chi", "gì"], ["ni", "này"], ["nớ", "đó, ấy"], ["mi", "mày"], ["hỉ", "nhỉ"], ["Đi mô rứa?", "Đi đâu thế?"], ["Răng rứa?", "Sao thế?"]];
  const canSpeak = () => "speechSynthesis" in window;
  function speak(text) {
    const say = new SpeechSynthesisUtterance(text), voice = speechSynthesis.getVoices().find((v) => /^vi/i.test(v.lang));
    say.lang = "vi-VN"; say.rate = .85; if (voice) say.voice = voice;
    speechSynthesis.cancel(); speechSynthesis.speak(say);
  }
  const CUR = ["USD", "EUR", "GBP", "AUD", "KRW", "JPY", "CNY", "TWD", "THB", "SGD", "MYR", "INR", "CAD"];
  const RATE = "song.fx";
  const rates = () => { try { const r = JSON.parse(localStorage.getItem(RATE)); return r?.v?.VND > 0 ? r : null; } catch { return null; } };
  let asked = 0;
  async function loadRates() {
    const now = Date.now(), old = rates();
    if ((old && now - old.got < 12 * 3600e3) || now - asked < 60e3) return;
    asked = now;
    try {
      const r = await fetch("https://open.er-api.com/v6/latest/USD"), d = await r.json();
      if (!r.ok || d.result !== "success" || !(d.rates?.VND > 0)) return;
      const v = { VND: d.rates.VND }; for (const c of CUR) if (d.rates[c] > 0) v[c] = d.rates[c];
      localStorage.setItem(RATE, JSON.stringify({ v, at: d.time_last_update_unix * 1000, got: now }));
      const box = document.querySelector("#kitMoney"); if (box) box.innerHTML = moneyHtml();
    } catch {}
  }
  let cur = "USD";
  const perUnit = (r, c) => r.v.VND / r.v[c]; // số đồng đổi được cho 1 đơn vị ngoại tệ
  function moneyHtml() {
    const r = rates();
    if (!r) return `<p class="hint">${L("Cần có mạng lần đầu để lấy tỷ giá.", "Go online once to get exchange rates. After that it works offline.")}</p>`;
    if (!r.v[cur]) cur = "USD";
    const one = perUnit(r, cur), f = (n, d = 0) => n.toLocaleString("en-US", { maximumFractionDigits: d });
    return `<div class="kit-money"><label>${L("Ngoại tệ", "Your money")}<span><input id="fxForeign" inputmode="decimal" value="${one < 100 ? 1000 : 10}"><select id="fxCur" aria-label="${L("Loại tiền", "Currency")}">${CUR.filter((c) => r.v[c]).map((c) => `<option ${c === cur ? "selected" : ""}>${c}</option>`).join("")}</select></span></label>
      <label>${L("Tiền Việt", "Vietnamese đồng")}<span><input id="fxVnd" inputmode="numeric" value="${f((one < 100 ? 1000 : 10) * one)}"><b>₫</b></span></label></div>
      <p class="hint">${[20, 50, 100, 200, 500].map((k) => `₫${k}k ≈ ${f(k * 1000 / one, one > 1000 ? 2 : 0)} ${cur}`).join(" · ")}</p>
      <p class="hint">${L("Tỷ giá tham khảo ngày", "Reference rate from")} ${new Date(r.at).toLocaleDateString(en() ? "en-GB" : "vi-VN")}. ${L("Ngân hàng và quầy đổi tiền có giá khác.", "Banks and exchange counters differ.")} <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer">Rates By Exchange Rate API</a></p>`;
  }
  function convert(from) {
    const r = rates(), a = document.querySelector("#fxForeign"), b = document.querySelector("#fxVnd");
    if (!r || !a || !b) return;
    const n = Number((from === "vnd" ? b : a).value.replace(/[,\s₫]/g, "")), one = perUnit(r, cur);
    if (!Number.isFinite(n)) return;
    if (from === "vnd") a.value = (n / one).toLocaleString("en-US", { maximumFractionDigits: one > 1000 ? 2 : 0 });
    else b.value = Math.round(n * one).toLocaleString("en-US");
  }
  function bookHtml() {
    const sos = [["113", L("Công an", "Police")], ["114", L("Cứu hỏa", "Fire")], ["115", L("Cấp cứu", "Ambulance")], ...(SongTrip.place() ? [] : [["02363550111", L("Hỗ trợ du khách Đà Nẵng", "Da Nang visitor support"), "0236 3550 111"]])];
    return `<section class="card"><h3>🆘 ${L("Khẩn cấp", "Emergency")}</h3><div class="kit-sos">${sos.map(([n, t, show]) => `<a href="tel:${n}"><b>${show || n}</b><span>${t}</span></a>`).join("")}</div></section>
      ${en() ? `<section class="card"><h3>💱 Currency</h3><div id="kitMoney">${moneyHtml()}</div></section>
      <section class="card"><h3>🗣️ Useful Vietnamese</h3><p class="hint">Show the Vietnamese text, or tap 🔊. The spelling is only a rough guide to the sound.</p>${PHRASES.map(([g, list], i) => `<details class="kit-phrases" ${i ? "" : "open"}><summary>${g}</summary><ul>${list.map(([e, v, s]) => `<li><span><small>${e}</small><b lang="vi">${v}</b><i>${s}</i></span>${canSpeak() ? `<button type="button" data-kit-say="${esc(v)}" aria-label="Play “${esc(e)}” in Vietnamese">🔊</button>` : ""}</li>`).join("")}</ul></details>`).join("")}</section>`
      : SongTrip.place() ? "" : `<section class="card"><h3>🗣️ Tiếng Đà Nẵng bỏ túi</h3><ul class="kit-dialect">${DIALECT.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join("")}</ul></section>`}
      <section class="card"><h3>💡 ${L("Lưu ý khi đi", "Good to know")}</h3><ul class="kit-tips">${(SongTrip.place() ? SongTrip.tips() : [
        L("Hỏi giá theo kg và phí chế biến trước khi gọi hải sản.", "Ask the price per kilo and the cooking fee before ordering seafood."),
        L("Đội mũ bảo hiểm khi đi xe máy. Một số đoạn dốc ở Sơn Trà cấm xe tay ga.", "Always wear a helmet. Some steep Son Tra roads ban automatic scooters."),
        L("Chỉ tắm ở khu có cứu hộ và theo cờ báo trên bãi.", "Swim only where there are lifeguards, and follow the beach flags."),
        L("Ăn mặc kín đáo khi vào chùa Linh Ứng và Ngũ Hành Sơn.", "Dress modestly at Linh Ung Pagoda and the Marble Mountains."),
        L("Cầu Rồng phun lửa 21:00 thứ Sáu, thứ Bảy, Chủ nhật; cầu cấm xe từ khoảng 20:45.", "The Dragon Bridge show is at 21:00 on Friday, Saturday and Sunday. The bridge closes to traffic from about 20:45."),
      ]).map((x) => `<li>${x}</li>`).join("")}</ul></section>`;
  }

  /* ---------- Khung trong tab Kế hoạch ---------- */
  let view = "days";
  function render() {
    const nav = document.querySelector("#kitNav"), box = document.querySelector("#kitBody"), plan = document.querySelector("#exploreBody");
    if (!nav) return;
    const ready = Boolean(U() && P().onboarded);
    nav.hidden = !ready;
    const now = ready ? view : "days";
    plan.hidden = now !== "days"; box.hidden = now === "days";
    if (!ready) return;
    nav.innerHTML = [["days", L("Lịch", "Days")], ["prep", L("Chuẩn bị", "Prepare")], ["book", L("Sổ tay", "Handbook")]].map(([k, t]) => `<button type="button" data-kit-view="${k}" aria-pressed="${k === now}">${t}</button>`).join("");
    if (now === "prep") box.innerHTML = prepHtml();
    if (now === "book") { box.innerHTML = bookHtml(); if (en()) loadRates(); }
  }
  function open(v) { view = v; switchTab("explore"); render(); document.querySelector("#explore").scrollTop = 0; }
  // Còn dưới 45 ngày và chưa xong: nhắc trên Tổng quan
  function overviewCard() {
    const u = U(); if (!u || !P().onboarded || !currentTrip(u).confirmed) return "";
    const left = (currentTrip(u).firstDay - tripTimestamp(vietnamDay.format())) / TRIP_DAY, s = progress();
    if (left < 0 || left > 45 || s.done >= s.all) return "";
    return `<article class="kit-card" data-no-i18n><h3>🎒 ${L("Chuẩn bị chuyến đi", "Get ready")}</h3><p>${L(`Đã xong ${s.done}/${s.all} mục.`, `${s.done} of ${s.all} done.`)}</p><button type="button" data-kit-open="prep">${L("Mở danh sách", "Open list")}</button></article>`;
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest?.("[data-kit-view],[data-kit-open],[data-kit-say],[data-kit-del],[data-kit-share],[data-kit-add]");
    if (!t) return;
    if (t.dataset.kitView) { view = t.dataset.kitView; render(); document.querySelector("#explore").scrollTop = 0; }
    else if (t.dataset.kitAdd) { U().plan[t.dataset.kitAdd] = 1; saveDb(); refreshAll(); }
    else if (t.dataset.kitOpen) open(t.dataset.kitOpen);
    else if (t.dataset.kitSay) speak(t.dataset.kitSay);
    else if (t.dataset.kitDel) { save((k) => { k.own = k.own.filter((x) => x.id !== t.dataset.kitDel); delete k.done[t.dataset.kitDel]; }); render(); }
    else share(t);
  });
  document.addEventListener("change", (e) => {
    const id = e.target.dataset?.kitCheck;
    if (id) { save((k) => { if (e.target.checked) k.done[id] = 1; else delete k.done[id]; }); document.querySelector(".kit-progress").innerHTML = progressHtml(); }
    if (e.target.id === "fxCur") { cur = e.target.value; document.querySelector("#kitMoney").innerHTML = moneyHtml(); }
  });
  document.addEventListener("input", (e) => { if (e.target.id === "fxForeign") convert("foreign"); if (e.target.id === "fxVnd") convert("vnd"); });
  document.addEventListener("submit", (e) => {
    if (!e.target.matches?.(".kit-add")) return;
    e.preventDefault();
    const text = e.target.t.value.trim(); if (!text) return;
    save((k) => { k.own.push({ id: "own." + Date.now().toString(36), t: text.slice(0, 80) }); k.own = k.own.slice(-40); });
    render(); document.querySelector(".kit-add input")?.focus();
  });
  document.addEventListener("song-lang", () => { if (U()) { render(); if (P().onboarded) refreshPanels("explore"); } });

  const explore0 = renderExplore;
  renderExplore = function () { explore0.apply(this, arguments); render(); };
  const dash0 = renderDashboard;
  renderDashboard = function () {
    dash0.apply(this, arguments);
    const card = overviewCard(), season = document.querySelector("#overview .season-card");
    document.querySelector("#overview .kit-card")?.remove();
    if (card && season) season.insertAdjacentHTML("beforebegin", card);
  };
  const reply1 = reply;
  reply = function (text) { const v = /^__kit:(prep|book|days)$/.exec(String(text)); return v ? open(v[1]) : reply1(text); };
  return { dayBar, slotExtra, open, prepGroups, progress, routeUrl, shareText };
})();
