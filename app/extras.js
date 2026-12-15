/* Phần thêm cho Tổng quan và Khám phá:
   - Chế độ "đang đi": lịch hôm nay, điểm hẹn, việc của mình, thời tiết, số khẩn cấp, ai nợ ai
   - Thẻ quét QR góp kỳ này, thẻ nhắc tạo mã khôi phục
   - Nút thả tim ở từng địa điểm trong Khám phá */
const Trip = (() => {
  const DN = { lat: 16.0544, lon: 108.2022 };
  let weather = null, weatherAt = 0, weatherFail = false;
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
    if (weather && Date.now() - weatherAt < 3 * 3600e3) return weather;
    try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${DN.lat}&longitude=${DN.lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max&timezone=Asia%2FBangkok&forecast_days=7`);
      if (!r.ok) { weatherFail = true; return null; }
      weather = (await r.json()).daily; weatherAt = Date.now();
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
    if (!weather) loadWeather().then((w) => { const el0 = document.querySelector("#tripWeather"); if (!w && el0) el0.innerHTML = weatherHtml(dateStr); if (w) { const el = document.querySelector("#tripWeather"); if (el) el.innerHTML = weatherHtml(dateStr); } });
    const title = di === -1 ? "Mai lên đường rồi! 🎒" : `Ngày ${day + 1} · ${day === 0 ? "Đến Đà Nẵng 🛬" : day === trip.nights ? "Về nhà 🧳" : "Khám phá 🌊"}`;
    return `<article class="trip-card wide">
      <small>CHẾ ĐỘ ĐANG ĐI${sessionStorage.getItem("song.tripPreview") === "1" ? ' · <button class="link-btn" data-trip="off">tắt xem trước</button>' : ""}</small>
      <h3>${title}</h3>
      <p id="tripWeather">${weatherHtml(dateStr)}</p>
      ${info.meet ? `<p class="meet">📍 Điểm hẹn: <b>${esc(info.meet)}</b></p>` : ""}
      ${slots.length ? `<div class="trip-slots">${slots.slice(0, 8).map((x) => `<div><span>${esc(x.label || x.time || "")}</span><b>${x.emoji} ${x.title}</b></div>`).join("")}</div>` : ""}
      ${info.tasks.length ? `<p>📋 Việc của bạn: ${info.tasks.map((t) => "<b>" + esc(t.title) + "</b>").join(", ")}</p>` : ""}
      ${info.owe.length ? `<p>💸 ${info.owe.map((t) => `${esc(t.fromName)} → ${esc(t.toName)}: <b>${fmt(t.amount)}</b>`).join(" · ")}</p>` : ""}
      <div class="sos"><a href="tel:113">🚓 113 Công an</a><a href="tel:114">🚒 114 Cứu hoả</a><a href="tel:115">🚑 115 Cấp cứu</a><a href="tel:02363550111">🧭 Hỗ trợ du khách ĐN 0236 3550 111</a></div>
      <div><button data-go="explore">🗓️ Lịch cả chuyến</button><button data-go="group">💸 Thêm khoản chi</button></div>
    </article>`;
  }
  return { card, dayIndex };
})();

/* Thời tiết Đà Nẵng ở Tổng quan: hiện tại, 3 ngày tới và dự báo cho ngày đi (khi còn trong 16 ngày) */
const DNWeather = (() => {
  let data = null, at = 0, fail = false, busy = null;
  const icon = (c) => c === 0 ? "☀️" : c <= 2 ? "🌤️" : c === 3 ? "☁️" : c <= 48 ? "🌫️" : c <= 57 ? "🌦️" : c <= 67 ? "🌧️" : c <= 77 ? "🌨️" : c <= 82 ? "🌦️" : "⛈️";
  const text = (c) => c === 0 ? "Nắng đẹp" : c <= 2 ? "Nắng nhẹ, ít mây" : c === 3 ? "Nhiều mây" : c <= 48 ? "Sương mù" : c <= 57 ? "Mưa phùn" : c <= 67 ? "Có mưa" : c <= 82 ? "Mưa rào" : "Dông";
  const wd = (s) => new Date(s + "T00:00:00").toLocaleDateString("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit" });
  function load() {
    if (data && Date.now() - at < 30 * 60e3) return Promise.resolve(data);
    if (busy) return busy;
    busy = fetch("https://api.open-meteo.com/v1/forecast?latitude=16.0544&longitude=108.2022&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max&timezone=Asia%2FBangkok&forecast_days=16")
      .then((r) => (r.ok ? r.json() : Promise.reject())).then((j) => { data = j; at = Date.now(); fail = false; useForTrip(j); return j; })
      .catch(() => { fail = true; return null; }).finally(() => { busy = null; });
    return busy;
  }
  // Ngày đi đã có trong dự báo: dùng mưa/nắng thật để gợi ý địa điểm, món ăn
  function tripForecastIndices(daily) {
    const trip = currentTrip(), first = tripDay(trip.firstDay), last = tripDay(trip.lastDay);
    return daily.time.flatMap((day, index) => day >= first && day <= last ? [index] : []);
  }
  function useForTrip(j) {
    const d = j.daily, idx = tripForecastIndices(d);
    if (!idx.length) { Season.setForecast(null); return; }
    const rain = idx.map((i) => d.precipitation_probability_max[i] || 0), hot = idx.some((i) => d.temperature_2m_max[i] >= 33);
    Season.setForecast({ rainy: rain.some((r) => r >= 60), dry: rain.every((r) => r < 25), hot });
    try { unrenderedPanels.add("menu"); unrenderedPanels.add("explore"); } catch {}
  }
  function inner() {
    if (!data) return fail ? '<p class="hint">Chưa tải được thời tiết, kiểm tra mạng rồi mở lại Tổng quan nhé.</p>' : '<p class="hint">Đang xem thời tiết Đà Nẵng…</p>';
    const c = data.current, d = data.daily;
    const tripIdx = tripForecastIndices(d);
    return `<div class="wx-now"><span class="wx-ic">${icon(c.weather_code)}</span><div><strong>${Math.round(c.temperature_2m)}°C</strong><span>${text(c.weather_code)} · cảm giác ${Math.round(c.apparent_temperature)}°C</span><small>Độ ẩm ${c.relative_humidity_2m}% · gió ${Math.round(c.wind_speed_10m)} km/h · UV hôm nay ${Math.round(d.uv_index_max[0] || 0)}</small></div></div>
      <div class="wx-days">${[1, 2, 3].map((i) => `<div><span>${wd(d.time[i])}</span><b>${icon(d.weather_code[i])}</b><span>${Math.round(d.temperature_2m_min[i])}–${Math.round(d.temperature_2m_max[i])}°</span><small>💧${d.precipitation_probability_max[i] ?? 0}%</small></div>`).join("")}</div>
      ${tripIdx.length ? `<p class="wx-trip">🧳 Ngày đi của bạn: ${tripIdx.map((i) => `${wd(d.time[i])} ${icon(d.weather_code[i])} ${Math.round(d.temperature_2m_min[i])}–${Math.round(d.temperature_2m_max[i])}°`).join(" · ")}</p>`
        : `<p class="hint">Dự báo cho ngày đến Đà Nẵng (${dateLabel(tripDay(currentTrip().firstDay))}) sẽ có khi còn khoảng 2 tuần.</p>`}`;
  }
  function card() {
    if (data) useForTrip(data);
    if (!data && !fail) load().then(() => { const el = document.querySelector("#dnWeather"); if (el) el.innerHTML = inner(); });
    return `<article class="wx-card"><small>Đà Nẵng hôm nay</small><h3>🌤️ Thời tiết Đà Nẵng</h3><div id="dnWeather">${inner()}</div></article>`;
  }
  return { card, load };
})();

{
  const qrCard = () => {
    if (!(typeof Team!=="undefined"&&Team) || !Team.mine() || Team.mine().pending || !Team.bank || !VietQR.valid(Team.bank()) || !P().onboarded) return "";
    const due = dueNow(U());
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
  const line = (r) => `• ${r.it.emoji} <b>${esc(r.it.name)}</b> – ${esc(r.why || "hợp mùa")}`;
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
    box.insertAdjacentHTML("afterbegin", `<details class="card season-plan"><summary class="card-title">🌦️ Kế hoạch theo mùa · ${Season.monthName()}${issues.length ? ` <small class="season-warn">· ${issues.length} mục cần xem</small>` : ""}</summary>
      <p>${esc(Season.summary())}</p>
      ${issues.length ? `<p class="season-warn">⚠️ ${issues.length} mục không hợp mùa:</p>${issues.map((x) => `<div class="rowline lineitem"><span>${x.it.emoji} ${esc(x.it.name)}<small>${esc(x.why)}${x.alt ? ` → thay bằng ${x.alt.it.emoji} ${esc(x.alt.it.name)} (${esc(x.alt.why)})` : ""}</small></span></div>`).join("")}
        <button id="seasonFix">🔁 Đổi theo gợi ý hợp mùa</button>` : `<p class="season-ok">✅ Các mục trong kế hoạch đều hợp mùa đi.</p>`}
      ${s.heat === 2 ? '<p class="hint">☀️ Lịch ngoài trời nên đặt sáng sớm hoặc sau 15h30, trưa vào quán, bảo tàng hoặc nghỉ ở khách sạn.</p>' : ""}
      ${s.rain === 2 ? '<p class="hint">☔ Mỗi ngày nên có một điểm trong nhà dự phòng (Bảo tàng Chăm, tranh 3D, chợ Hàn, chợ Cồn).</p>' : ""}</details>`);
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
