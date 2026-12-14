/* Phần thêm cho Tổng quan và Khám phá:
   - Chế độ "đang đi" (15–17/6/2027): lịch hôm nay, điểm hẹn, việc của mình, thời tiết, số khẩn cấp, ai nợ ai
   - Thẻ quét QR góp kỳ này, thẻ nhắc tạo mã khôi phục
   - Nút thả tim ở từng địa điểm trong Khám phá */
const Trip = (() => {
  const DN = { lat: 16.0544, lon: 108.2022 };
  const start = () => new Date(TRIP.departureDate + "T00:00:00");
  const ymd = (d) => d.toLocaleDateString("sv-SE");
  let weather = null, weatherAt = 0, weatherFail = false;
  // Ngày thứ mấy của chuyến (0, 1, 2), -1 là hôm trước ngày đi, null là ngoài chuyến
  function dayIndex(now = new Date()) {
    const s = start(), d = Math.floor((new Date(ymd(now) + "T00:00:00") - s) / 864e5);
    let preview = false;
    try { preview = sessionStorage.getItem("song.tripPreview") === "1"; } catch {}
    if (preview) return 0;
    return d >= -1 && d <= 2 ? d : null;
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
    const day = Math.max(0, di), date = new Date(start().getTime() + day * 864e5), dateStr = ymd(date);
    const info = ((typeof Team!=="undefined"&&Team) && Team.tripInfo && Team.tripInfo()) || { meet: "", tasks: [], owe: [] };
    const slots = (buildItinerary(u).days[day] || []);
    if (!weather) loadWeather().then((w) => { const el0 = document.querySelector("#tripWeather"); if (!w && el0) el0.innerHTML = weatherHtml(dateStr); if (w) { const el = document.querySelector("#tripWeather"); if (el) el.innerHTML = weatherHtml(dateStr); } });
    const title = di === -1 ? "Mai lên đường rồi! 🎒" : ["Ngày 1 · Đến Đà Nẵng 🛬", "Ngày 2 · Khám phá 🌊", "Ngày 3 · Về nhà 🧳"][day];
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
      .then((r) => (r.ok ? r.json() : Promise.reject())).then((j) => { data = j; at = Date.now(); fail = false; return j; })
      .catch(() => { fail = true; return null; }).finally(() => { busy = null; });
    return busy;
  }
  function inner() {
    if (!data) return fail ? '<p class="hint">Chưa tải được thời tiết, kiểm tra mạng rồi mở lại Tổng quan nhé.</p>' : '<p class="hint">Đang xem thời tiết Đà Nẵng…</p>';
    const c = data.current, d = data.daily;
    const trip = [0, 1, 2].map((k) => { const x = new Date(TRIP.departureDate + "T00:00:00"); x.setDate(x.getDate() + k); return x.toLocaleDateString("sv-SE"); });
    const tripIdx = trip.map((s) => d.time.indexOf(s)).filter((i) => i >= 0);
    return `<div class="wx-now"><span class="wx-ic">${icon(c.weather_code)}</span><div><strong>${Math.round(c.temperature_2m)}°C</strong><span>${text(c.weather_code)} · cảm giác ${Math.round(c.apparent_temperature)}°C</span><small>Độ ẩm ${c.relative_humidity_2m}% · gió ${Math.round(c.wind_speed_10m)} km/h · UV hôm nay ${Math.round(d.uv_index_max[0] || 0)}</small></div></div>
      <div class="wx-days">${[1, 2, 3].map((i) => `<div><span>${wd(d.time[i])}</span><b>${icon(d.weather_code[i])}</b><span>${Math.round(d.temperature_2m_min[i])}–${Math.round(d.temperature_2m_max[i])}°</span><small>💧${d.precipitation_probability_max[i] ?? 0}%</small></div>`).join("")}</div>
      ${tripIdx.length ? `<p class="wx-trip">🧳 Ngày đi của bạn: ${tripIdx.map((i) => `${wd(d.time[i])} ${icon(d.weather_code[i])} ${Math.round(d.temperature_2m_min[i])}–${Math.round(d.temperature_2m_max[i])}°`).join(" · ")}</p>`
        : `<p class="hint">Dự báo cho ngày đi (${TRIP.departureDate.split("-").reverse().join("/")}) sẽ có khi còn khoảng 2 tuần.</p>`}`;
  }
  function card() {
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

  // Thả tim địa điểm trong Khám phá (chỉ khi đã vào nhóm)
  const _rm = renderMenu;
  renderMenu = function () {
    _rm.apply(this, arguments);
    if (!(typeof Team!=="undefined"&&Team) || !Team.mine() || Team.mine().pending) return;
    const mine = (U() && U().votes) || [];
    for (const c of document.querySelectorAll("#menuBody .menu-card")) {
      const id = c.querySelector(".item-img") && c.querySelector(".item-img").dataset.img;
      if (!id || !CATALOG.find((i) => i.id === id)) continue;
      const on = mine.includes(id);
      c.insertAdjacentHTML("beforeend", `<button class="vote-btn ${on ? "on" : ""}" data-vote="${id}" aria-pressed="${on}">${on ? "❤️" : "🤍"} <span>${Team.votesFor(id)}</span></button>`);
    }
  };
  document.querySelector("#menuBody").addEventListener("click", (e) => {
    const b = e.target.closest("[data-vote]");
    if (!b) return;
    const on = Team.toggleVote(b.dataset.vote);
    b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
    b.innerHTML = `${on ? "❤️" : "🤍"} <span>${Team.votesFor(b.dataset.vote)}</span>`;
  });
}
