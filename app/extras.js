/* Phần thêm cho Tổng quan và Khám phá:
   - Chế độ "đang đi": lịch hôm nay, điểm hẹn, việc của mình, thời tiết, số khẩn cấp, ai nợ ai
   - Thẻ quét QR góp kỳ này, thẻ nhắc tạo mã khôi phục
   - Nút thả tim ở từng địa điểm trong Khám phá */
const Trip = (() => {
  let weather = null, weatherAt = 0, weatherFail = false, weatherSpot = "";
  // Chỉ số ngày ở Đà Nẵng, -1 là ngày trước lúc xuất phát.
  function dayIndex(now = new Date()) {
    const trip = currentTrip(), today = tripTimestamp(vietnamDay.format(now));
    const d = (today - trip.firstDay) / TRIP_DAY;
    let preview = false;
    try { preview = sessionStorage.getItem("song.tripPreview") === "1"; } catch {}
    if (preview) return 0;
    if (today === tripDayStart(trip.start) - TRIP_DAY) return -1;
    return d >= 0 && d <= trip.nights ? d : null;
  }
  async function loadWeather() {
    const DN = SongTrip.spot(), here = DN.lat + "," + DN.lon;
    if (here !== weatherSpot) { weather = null; weatherFail = false; weatherSpot = here; }
    if (weather && Date.now() - weatherAt < 3 * 3600e3) return weather;
    try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${DN.lat}&longitude=${DN.lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max&timezone=Asia%2FBangkok&forecast_days=7`);
      if (!r.ok) { weatherFail = true; return null; }
      const daily = (await r.json()).daily; if (here !== weatherSpot) return null;
      weather = daily; weatherAt = Date.now();
      return weather;
    } catch { weatherFail = true; return null; }
  }
  const WMO = (c) => c === 0 ? "☀️ Nắng đẹp" : c <= 3 ? "⛅ Có mây" : c <= 48 ? "🌫️ Sương mù" : c <= 67 ? "🌧️ Có mưa" : c <= 77 ? "🌨️" : c <= 82 ? "🌦️ Mưa rào" : "⛈️ Dông";
  function weatherHtml(dateStr) {
    if (!weather) return weatherFail ? '<span class="hint">Chưa tải được thời tiết, kiểm tra mạng nhé.</span>' : '<span class="hint">Đang xem thời tiết…</span>';
    const i = weather.time.indexOf(dateStr);
    if (i < 0) return '<span class="hint">Chưa có dự báo cho ngày này (dự báo có trước khoảng 7 ngày).</span>';
    return `<b>${WMO(weather.weather_code[i])}</b> · ${Math.round(weather.temperature_2m_min[i])}–${Math.round(weather.temperature_2m_max[i])}°C · mưa ${weather.precipitation_probability_max[i] ?? "?"}% · UV ${Math.round(weather.uv_index_max[i] ?? 0)}${(weather.uv_index_max[i] || 0) >= 8 ? " (nhớ kem chống nắng!)" : ""}`;
  }
  function card() {
    const u = U(), di = dayIndex();
    if (di === null || !u || !P().onboarded) return "";
    const day = Math.max(0, di), trip = currentTrip(u), dateStr = tripDay(trip.firstDay + day * TRIP_DAY);
    const info = ((typeof Team!=="undefined"&&Team) && Team.tripInfo && Team.tripInfo()) || { meet: "", tasks: [], owe: [] };
    const slots = (buildItinerary(u).days[day] || []);
    if (!weather || weatherSpot !== SongTrip.spot().lat + "," + SongTrip.spot().lon) loadWeather().then((w) => { const el0 = document.querySelector("#tripWeather"); if (!w && el0) el0.innerHTML = weatherHtml(dateStr); if (w) { const el = document.querySelector("#tripWeather"); if (el) el.innerHTML = weatherHtml(dateStr); } });
    const title = di === -1 ? "Mai lên đường rồi! 🎒" : `Ngày ${day + 1} · ${day === 0 ? "Đến Đà Nẵng 🛬" : day === trip.nights ? "Về nhà 🧳" : "Khám phá 🌊"}`;
    return `<article class="trip-card wide">
      <small>CHẾ ĐỘ ĐANG ĐI${sessionStorage.getItem("song.tripPreview") === "1" ? ' · <button class="link-btn" data-trip="off">tắt xem trước</button>' : ""}</small>
      <h3>${title}</h3>
      <p id="tripWeather">${weatherHtml(dateStr)}</p>
      ${info.meet ? `<p class="meet">📍 Điểm hẹn: <b>${esc(info.meet)}</b></p>` : ""}
      ${slots.length ? `<div class="trip-slots">${slots.slice(0, 8).map((x) => `<div><span>${esc(x.label || x.time || "")}</span><b>${x.emoji} ${x.title}</b></div>`).join("")}</div>` : ""}
      ${info.tasks.length ? `<p>📋 Việc của bạn: ${info.tasks.map((t) => "<b>" + esc(t.title) + "</b>").join(", ")}</p>` : ""}
      ${info.owe.length ? `<p>💸 ${info.owe.map((t) => `${esc(t.fromName)} → ${esc(t.toName)}: <b>${fmt(t.amount)}</b>`).join(" · ")}</p>` : ""}
      <div class="sos"><a href="tel:113">🚓 113 Công an</a><a href="tel:114">🚒 114 Cứu hoả</a><a href="tel:115">🚑 115 Cấp cứu</a>${SongTrip.place() ? "" : `<a href="tel:02363550111">🧭 Hỗ trợ du khách ĐN 0236 3550 111</a>`}</div>
      <div><button data-go="explore">🗓️ Lịch cả chuyến</button><button data-go="group">💸 Thêm khoản chi</button></div>
    </article>`;
  }
  return { card, dayIndex };
})();

/* Thời tiết Đà Nẵng ở Tổng quan: hiện tại, 3 ngày tới và dự báo cho ngày đi (khi còn trong 16 ngày) */
const DNWeather = (() => {
  let data = null, at = 0, fail = false, busy = null, spotKey = "";
  const spot = () => { const s = SongTrip.spot(), k = s.lat + "," + s.lon; if (k !== spotKey) { spotKey = k; data = null; busy = null; fail = false; } return s; }; // đổi nơi đến thì bỏ dự báo cũ
  const icon = (c) => c === 0 ? "☀️" : c <= 2 ? "🌤️" : c === 3 ? "☁️" : c <= 48 ? "🌫️" : c <= 57 ? "🌦️" : c <= 67 ? "🌧️" : c <= 77 ? "🌨️" : c <= 82 ? "🌦️" : "⛈️";
  // Mã mưa nhẹ mà khả năng mưa dưới 20% thì coi là nhiều mây, để hình và số không trái nhau
  const sky = (d, i) => { const c = d.weather_code[i], r = d.precipitation_probability_max?.[i]; return c >= 51 && c <= 82 && Number.isFinite(r) && r < 20 ? 3 : c; };
  const text = (c) => !Number.isFinite(c) ? "Chưa rõ" : c === 0 ? "Nắng đẹp" : c <= 2 ? "Nắng nhẹ, ít mây" : c === 3 ? "Nhiều mây" : c <= 48 ? "Sương mù" : c <= 57 ? "Mưa phùn" : c <= 67 ? "Có mưa" : c <= 82 ? "Mưa rào" : "Dông";
  const dayLabel = new Intl.DateTimeFormat("vi-VN", {weekday:"short", timeZone:"UTC"});
  const dateShort = date => dateLabel(date).slice(0, 5);
  const temperature = (n, unit = "°") => Number.isFinite(n) ? Math.round(n) + unit : "—";
  const range = (d, i) => Number.isFinite(d.temperature_2m_min[i]) && Number.isFinite(d.temperature_2m_max[i])
    ? `${Math.round(d.temperature_2m_min[i])}–${temperature(d.temperature_2m_max[i])}` : "—";
  const rainChance = (d, i) => Number.isFinite(d.precipitation_probability_max[i]) ? d.precipitation_probability_max[i] + "%" : "—";
  let openRange = "", showMetrics = false;
  function load() {
    const s = spot(), key = spotKey;
    if (data && Date.now() - at < 30 * 60e3) return Promise.resolve(data);
    if (busy) return busy;
    busy = fetch(`https://api.open-meteo.com/v1/forecast?latitude=${s.lat}&longitude=${s.lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max&timezone=Asia%2FBangkok&forecast_days=16`)
      .then((r) => (r.ok ? r.json() : Promise.reject())).then((j) => { if (!j.current || !j.daily?.time?.length) throw Error("weather"); if (key !== spotKey) return null; data = j; at = Date.now(); fail = false; useForTrip(j); return j; })
      .catch(() => { if (key === spotKey) fail = true; return null; }).finally(() => { if (key === spotKey) busy = null; });
    return busy;
  }
  // Dự báo gợi ý theo các ngày thực sự ở Đà Nẵng.
  function tripForecastIndices(daily, trip) {
    if (!trip.confirmed) return [];
    const first = tripDay(trip.firstDay), last = tripDay(trip.lastDay);
    return daily.time.flatMap((day, i) => day >= first && day <= last ? [i] : []);
  }
  function useForTrip(j) {
    const d = j.daily, idx = tripForecastIndices(d, currentTrip());
    if (!idx.length) { Season.setForecast(null); return; }
    const rain = idx.map(i => d.precipitation_probability_max[i]);
    const hot = idx.some(i => d.temperature_2m_max[i] >= 33);
    Season.setForecast({rainy:rain.some(n => n >= 60), dry:rain.every(n => Number.isFinite(n) && n < 25), hot});
    unrenderedPanels.add("menu");
    unrenderedPanels.add("explore");
  }
  function tripForecast(d) {
    const trip = currentTrip();
    if (!trip.confirmed) return '<p class="wx-note">Chọn ngày đi để xem dự báo chuyến đi.</p>';
    const first = tripDay(trip.firstDay), last = tripDay(trip.lastDay);
    const indices = tripForecastIndices(d, trip);
    const dates = first === last ? dateShort(first) : `${dateShort(first)}–${dateShort(last)}`;
    if (!indices.length) return `<p class="wx-note">Chưa có dự báo cho chuyến đi ${dates}.</p>`;
    const tripDays = trip.nights + 1;
    const datesKey = first + "/" + last;
    return `<details class="wx-trip" data-weather-range="${datesKey}" ${openRange === datesKey ? "open" : ""}>
      <summary><span><b>Thời tiết trong chuyến đi</b><small>${dates} · Có dự báo ${indices.length}/${tripDays} ngày</small></span><span class="wx-chevron" aria-hidden="true">⌄</span></summary>
      <ul class="wx-trip-days">${indices.map(i => `<li>
        <span class="wx-trip-date"><span class="wx-trip-icon" aria-hidden="true">${icon(sky(d, i))}</span><span><b>${dateShort(d.time[i])}</b><small>${text(sky(d, i))}</small></span></span>
        <b>${range(d, i)}</b><small>Mưa ${rainChance(d, i)}</small>
      </li>`).join("")}</ul>
    </details>`;
  }
  function inner() {
    if (!data) return fail
      ? '<p class="wx-note">Chưa tải được thời tiết. <button class="link-btn" type="button" data-weather-retry>Thử lại</button></p>'
      : '<p class="wx-note">Đang tải thời tiết…</p>';
    const c = data.current, d = data.daily, today = vietnamDay.format();
    const next = d.time.flatMap((date, i) => date > today ? [i] : []).slice(0, 3);
    const todayIndex = d.time.indexOf(today);
    return `<div class="wx-now">
      <div class="wx-current"><span class="wx-ic" aria-hidden="true">${icon(c.weather_code)}</span><strong>${temperature(c.temperature_2m, "°C")}</strong></div>
      <div class="wx-condition"><span>Hiện tại</span><b>${text(c.weather_code)}</b><small>Cảm giác ${temperature(c.apparent_temperature, "°C")}</small></div>
    </div>
    ${next.length ? `<h4 class="wx-subtitle">${next.length} ngày tới</h4><ul class="wx-days">${next.map(i => `<li>
      <span>${dayLabel.format(new Date(d.time[i] + "T00:00:00Z"))} ${dateShort(d.time[i])}</span>
      <b class="wx-day-icon" role="img" aria-label="${text(sky(d, i))}">${icon(sky(d, i))}</b>
      <b>${range(d, i)}</b><small>Mưa ${rainChance(d, i)}</small>
    </li>`).join("")}</ul>` : ""}
    ${tripForecast(d)}
    <details class="wx-metrics" ${showMetrics ? "open" : ""}>
      <summary>Độ ẩm, gió và UV</summary>
      <dl><div><dt>Độ ẩm</dt><dd>${Number.isFinite(c.relative_humidity_2m) ? c.relative_humidity_2m + "%" : "—"}</dd></div>
        <div><dt>Gió</dt><dd>${Number.isFinite(c.wind_speed_10m) ? Math.round(c.wind_speed_10m) : "—"} km/h</dd></div>
        <div><dt>UV hôm nay</dt><dd>${Number.isFinite(d.uv_index_max?.[todayIndex]) ? Math.round(d.uv_index_max[todayIndex]) : "—"}</dd></div></dl>
    </details>`;
  }
  function loadCard() {
    load().then(() => {
      const content = document.querySelector("#dnWeather");
      if (content) content.innerHTML = inner();
    });
  }
  function card() {
    spot();
    if (data) useForTrip(data);
    if (!fail && (!data || Date.now() - at >= 30 * 60e3)) loadCard();
    return `<article class="wx-card"><h3>Thời tiết Đà Nẵng</h3><div id="dnWeather">${inner()}</div></article>`;
  }
  document.addEventListener("toggle", e => {
    if (!e.target.isConnected || !e.target.closest?.("#dnWeather")) return;
    if (e.target.dataset.weatherRange) openRange = e.target.open ? e.target.dataset.weatherRange : "";
    if (e.target.classList.contains("wx-metrics")) showMetrics = e.target.open;
  }, true);
  document.addEventListener("click", e => {
    if (e.target.closest("[data-weather-retry]")) loadCard();
  });
  return { card, load };
})();

{
  const qrCard = () => {
    if (!(typeof Team!=="undefined"&&Team) || !Team.mine() || Team.mine().pending || !Team.bank || !VietQR.valid(Team.bank()) || !P().onboarded) return "";
    const due = Team.summaryForOverview()?.mine?.due;
    if (!(due >= 1000)) return "";
    return `<article class="qr-card"><small>Góp kỳ này</small><h3>💳 Quét QR để góp ${fmt(due)}</h3>${Team.qrBlock(due, Team.myNote())}<div><button data-go="group">Đã chuyển? Ghi khoản góp</button></div></article>`;
  };
  const _rd = renderDashboard;
  renderDashboard = function () {
    _rd.apply(this, arguments);
    const box = document.querySelector("#overview .overview-details");
    if (!box || !U() || !P().onboarded) return;
    box.querySelectorAll(".x-extra").forEach((x) => x.remove());
    const tmp = document.createElement("div");
    tmp.innerHTML = Trip.card() + qrCard() + DNWeather.card();
    const items = [...tmp.children];
    items.forEach((x) => x.classList.add("x-extra"));
    // Chế độ đang đi lên đầu; QR và nhắc mã khôi phục ngay sau thẻ quỹ
    const fund = box.querySelector(".fund-sea");
    for (const x of items.reverse()) {
      if (x.classList.contains("trip-card") || !fund) box.prepend(x); else fund.after(x);
    }
  };
  document.querySelector("#overview").addEventListener("click", (e) => {
    if (e.target.dataset && e.target.dataset.trip === "off") { try { sessionStorage.removeItem("song.tripPreview"); } catch {} refreshPanels("overview"); }
  });

  // Thả tim địa điểm nay nằm trong tab Nhóm
}

/* Trả lời "ăn gì / đi đâu" trong Trò chuyện theo mùa và thời tiết ngày đi */
function seasonAdvice(t) {
  DNWeather.load();
  const food = /ăn|món|uống|đặc sản/.test(t), place = /đi đâu|chơi|địa điểm|nên đi/.test(t) || !food;
  const line = (r) => `• ${r.it.emoji} <b>${esc(r.it.name)}</b> ${r.why || hasDates() ? " – " + esc(r.why || "hợp mùa") : ""}`;
  let msg = `🌦️ Bạn đi Đà Nẵng <b>${Season.monthName()}</b>: ${esc(Season.summary())}`;
  if (place) {
    const pl = Season.rank(["place", "photo"]);
    msg += `<br><br>📍 <b>Nên đi:</b><br>${pl.slice(0, 5).map(line).join("<br>")}`;
    const bad = pl.filter((r) => r.v <= -2).slice(0, 3);
    if (bad.length) msg += `<br><br>⚠️ <b>Nên cân nhắc:</b><br>${bad.map((r) => `• ${r.it.emoji} ${esc(r.it.name)} – ${esc(r.why)}`).join("<br>")}`;
  }
  if (food) {
    const noSea = P().noSeafood, sea = ["haisan", "goica", "oc", "bunchaca", "bunmam"];
    const fd = Season.rank(["food"], { exclude: (x) => noSea && sea.includes(x.id) }), dr = Season.rank(["drink"]);
    msg += `<br><br>🍜 <b>Ăn gì:</b><br>${fd.filter((r) => r.v >= 0).slice(0, 4).map(line).join("<br>")}<br><br>🥤 <b>Uống gì:</b><br>${dr.filter((r) => r.v >= 0).slice(0, 3).map(line).join("<br>")}`;
  }
  bot(msg, [{ label: "📖 Mở Khám phá", value: "menu" }, { label: food ? "📍 Nên đi đâu?" : "🍜 Nên ăn gì?", value: food ? "đi đâu" : "ăn gì" }, ...menuChips().slice(0, 3)]);
}
// Hỏi "ăn gì" ở bất cứ đâu trong Trò chuyện cũng trả lời theo mùa
mealIdeas = function () { seasonAdvice("ăn gì"); };
{
  // Kế hoạch mới tạo theo mùa đi
  const _ap = autoPlan;
  autoPlan = function (p) { return Season.adjustPlan(_ap(p)); };

  // Khám phá: nhãn hợp mùa / nên cân nhắc trên từng thẻ
  const _rm2 = renderMenu;
  renderMenu = function () {
    _rm2.apply(this, arguments);
    const s = Season.now();
    document.querySelector("#menuBody .season-note")?.remove();
    document.querySelector("#menuBody .filters")?.insertAdjacentHTML("afterend", `<p class="season-note">🌦️ <b>${Season.monthName()}</b>: ${esc(Season.summary())}</p>`);
    for (const c of document.querySelectorAll("#menuBody .menu-card")) {
      const id = c.querySelector(".item-img") && c.querySelector(".item-img").dataset.img;
      if (!id || !CATALOG.find((i) => i.id === id)) continue;
      const r = Season.score(id, s), l = Season.label(r.v);
      if (l === "ok") continue;
      c.querySelector(".menu-info")?.insertAdjacentHTML("afterbegin", `<span class="season-tag ${l}">${l === "good" ? "✅ Hợp " + Season.monthName() : "⚠️ Cân nhắc"}: ${esc(r.why)}</span>`);
    }
  };

  // Kế hoạch: báo mục không hợp mùa và đổi nhanh
  const _re = renderExplore;
  renderExplore = function () {
    _re.apply(this, arguments);
    const box = $("#exploreBody"), u = U();
    const wasOpen = box.querySelector(".season-plan")?.open;
    box.querySelector(".season-plan")?.remove();
    if (!u || !P().onboarded) return;
    const issues = Season.planIssues(u), s = Season.now();
    box.insertAdjacentHTML("afterbegin", `<details class="card season-plan"><summary class="card-title">🌦️ Gợi ý theo mùa${P().departDate ? ` · ${Season.monthName()}` : ""}${issues.length ? ` <small class="season-warn">· ${issues.length} mục cần xem</small>` : ""}</summary>
      <p>${esc(Season.summary())}</p>
      ${issues.length ? `<p class="season-warn">⚠️ ${issues.length} mục không hợp mùa:</p>${issues.map((x) => `<div class="rowline lineitem"><span>${x.it.emoji} ${esc(x.it.name)}<small>${esc(x.why)}${x.alt ? ` → thay bằng ${x.alt.it.emoji} ${esc(x.alt.it.name)} (${esc(x.alt.why)})` : ""}</small></span></div>`).join("")}
        <button id="seasonFix">🔁 Dùng gợi ý</button>` : P().departDate ? `<p class="season-ok">✅ Kế hoạch hợp mùa.</p>` : ""}
      ${s.heat === 2 ? '<p class="hint">☀️ Đi ngoài trời sáng sớm hoặc sau 15h30. Chừa giờ nghỉ trưa.</p>' : ""}
      ${s.rain === 2 ? '<p class="hint">☔ Dự phòng lúc mưa với bảo tàng hoặc chợ trong nhà.</p>' : ""}</details>`);
    box.querySelector(".season-plan").open = Boolean(wasOpen);
    const btn = box.querySelector("#seasonFix");
    if (btn) btn.onclick = () => {
      const changed = [];
      for (const x of Season.planIssues(u)) {
        delete u.plan[x.it.id];
        if (x.alt) { u.plan[x.alt.it.id] = 1; changed.push(`${x.it.name} → ${x.alt.it.name}`); } else changed.push(`bỏ ${x.it.name}`);
      }
      saveDb(); refreshAll();
      bot(`🔁 Đã chỉnh kế hoạch cho hợp ${Season.monthName()}: ${changed.map(esc).join("; ")}. Quỹ mới: <b>${fmt(computePlan(u).fund)}</b>.`);
    };
  };
}
