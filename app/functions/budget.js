// Các mốc UTC dưới đây biểu diễn giờ trên đồng hồ Việt Nam, không đổi theo múi giờ máy.
const TRIP_DAY = 86400000;
const TRIP_MINUTE = 60000;
const tripDay = ms => new Date(ms).toISOString().slice(0, 10);
const tripClock = ms => new Date(ms).toISOString().slice(11, 16);
const tripDayStart = ms => Math.floor(ms / TRIP_DAY) * TRIP_DAY;
const tripTimes = {plane:210, bus:900, train:1080};
const tripMeals = [[7*60+30,"breakfast","Ăn sáng"], [12*60,"lunch","Ăn trưa"], [18*60+30,"dinner","Ăn tối"]];

function tripTimestamp(date, time = "00:00") {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN;
  const ms = Date.parse(date + "T" + time + ":00Z");
  return Number.isFinite(ms) && tripDay(ms) === date ? ms : NaN;
}

function tripWindow({TRIP, TRAVEL_OPTIONS}, profile) {
  const mode = (TRAVEL_OPTIONS[profile.travel] || TRAVEL_OPTIONS.plane).mode;
  const transit = tripTimes[mode] * TRIP_MINUTE;
  const start = tripTimestamp(profile.departDate, profile.departTime || "07:00");
  const finish = tripTimestamp(profile.returnDate, profile.returnTime || "21:00");
  const confirmed = Number.isFinite(start) && Number.isFinite(finish)
    && finish - start > 2 * transit && finish - start < 366 * TRIP_DAY;
  const fallback = Number.isFinite(start) ? tripDayStart(start) : tripTimestamp(TRIP.departureDate);
  const arrival = confirmed ? start + transit : fallback + 10 * 60 * TRIP_MINUTE;
  const leave = confirmed ? finish - transit : fallback + TRIP.nights * TRIP_DAY + 14 * 60 * TRIP_MINUTE;
  const firstDay = tripDayStart(arrival), lastDay = tripDayStart(leave);
  return {confirmed, mode, transit, arrival, leave, firstDay, lastDay,
    start: confirmed ? start : fallback,
    finish: confirmed ? finish : leave + transit,
    nights:(lastDay - firstDay) / TRIP_DAY,
    rentalDays:confirmed ? Math.ceil((leave - arrival) / TRIP_DAY) : TRIP.nights + 1};
}

function tripDaySlots(window, day) {
  // Dành thời gian gửi đồ lúc đến và chuẩn bị rời nơi lưu trú trước lúc về.
  const from = Math.max(day + 5.5 * 60 * TRIP_MINUTE, window.arrival + 30 * TRIP_MINUTE);
  const to = Math.min(day + 22 * 60 * TRIP_MINUTE, window.leave - 30 * TRIP_MINUTE);
  const fits = (minute, length) => day + minute * TRIP_MINUTE >= from && day + (minute + length) * TRIP_MINUTE <= to;
  return {from, to, fits, meals: tripMeals.filter(([minute]) => fits(minute, 45))};
}

// The browser and Firebase use the same integer VND calculation.
function calculateBudget({ TRIP, CARRIERS, PEAK_MONTHS, planeFare, TRAVEL_OPTIONS, FIXED_COSTS, TRANSPORT_OPTIONS, STAY_TIERS, CATALOG, CAT_LABEL, CONTINGENCY_RATE, GEAR, GEAR_LEVEL_LABEL, SHOPPING_BUDGET }, u) {
  const roundK = n => Math.ceil(n / 1000) * 1000;
  const fmt = n => Math.round(n).toLocaleString("vi-VN") + "đ";
  const sum = rows => rows.reduce((total, row) => total + row.amount, 0);
  const p = u.profile;
  const window = tripWindow({TRIP, TRAVEL_OPTIONS}, p);
  const lines = [];
  const tv = TRAVEL_OPTIONS[p.travel] || TRAVEL_OPTIONS.plane;
  if (tv.mode === "plane" && planeFare) {
    const month = new Date(window.start).getUTCMonth() + 1;
    const c = (CARRIERS.plane || []).find((x) => x.id === p.carrier);
    const peak = (PEAK_MONTHS || []).includes(month);
    lines.push({ group: "🚌 Đi lại", label: "Hà Nội ⇄ Đà Nẵng: ✈️ " + (c ? c.name : "máy bay, giá trung bình các hãng") + " (khứ hồi)",
      amount: planeFare(p.carrier, month), note: `Ước tính tháng ${month} (${peak ? "cao điểm" : "mùa thường"}), đã gồm thuế phí. Giá thật xem trên trang hãng khi đặt` });
  } else lines.push({ group: "🚌 Đi lại", label: "Hà Nội ⇄ Đà Nẵng: " + tv.label, amount: tv.amount, note: tv.note });
  FIXED_COSTS.forEach((c) => lines.push({ group: "🚌 Đi lại", label: c.label, amount: c.amount, note: c.note }));
  const t = TRANSPORT_OPTIONS[p.transport] || TRANSPORT_OPTIONS.share;
  const rental = roundK(t.amount * window.rentalDays / 3);
  lines.push({ group: "🚌 Đi lại", label: `Thuê xe máy ${window.rentalDays} ngày: ` + t.label.replace(/^\S+\s/, ""), amount: rental });
  const st = STAY_TIERS[p.stay];
  lines.push({
    group: "🏨 Chỗ ở",
    label: `${st.name} · ${window.nights} đêm · ${p.room} người/phòng`,
    amount: roundK((st.perNight * window.nights) / p.room),
    note: `~${fmt(st.perNight)}/phòng/đêm`,
  });
  for (const it of CATALOG) {
    const q = u.plan[it.id] || 0;
    if (!q) continue;
    lines.push({
      group: CAT_LABEL[it.cat],
      label: `${it.emoji} ${it.name}${q > 1 ? ` × ${q}` : ""}`,
      amount: it.price * q,
      note: it.price ? `${fmt(it.price)}/${it.unit}` : it.unit,
    });
  }
  const mealRate = 40000;
  let mealReserve = 0;
  if (window.confirmed) {
    let mealCount = 0;
    for (let day = window.firstDay; day <= window.lastDay; day += TRIP_DAY) mealCount += tripDaySlots(window, day).meals.length;
    const selectedMeals = CATALOG.reduce((total, it) => total + (it.cat === "food" ? (u.plan[it.id] || 0) : 0), 0);
    const unselectedMeals = Math.max(0, mealCount - selectedMeals);
    mealReserve = unselectedMeals * mealRate;
    if (mealReserve) lines.push({group:CAT_LABEL.food, label:"Bữa ăn chưa chọn món", amount:mealReserve,
      note:`${unselectedMeals} bữa × ${fmt(mealRate)} dự trù`});
  }
  const subtotal = sum(lines);
  const contingency = roundK(subtotal * CONTINGENCY_RATE);
  const fund = subtotal + contingency;
  const g = GEAR[p.gender] || GEAR.other;
  // Số tiền người dùng tự nhập; tài khoản cũ dùng mức đã chọn trước đây
  const gearAmt = Number.isFinite(p.gearAmt) ? p.gearAmt : (g.levels[p.gear] || 0);
  const shopAmt = Number.isFinite(p.shopAmt) ? p.shopAmt : (p.shopping ? SHOPPING_BUDGET : 0);
  const personal = [
    { id: "gear", label: "👕 Quần áo, đồ đi biển", amount: gearAmt },
    { id: "shop", label: "🎁 Quà, mua sắm", amount: shopAmt },
  ];
  return { lines, subtotal, contingency, fund, personal, personalTotal: sum(personal), rental, mealReserve, mealRate };
}

if (typeof module !== "undefined") module.exports = calculateBudget;
