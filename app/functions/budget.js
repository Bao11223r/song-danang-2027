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
  if (typeof VNPlan !== "undefined" && VNPlan.target(profile)) return VNPlan.window(profile, TRIP); // nơi khác Đà Nẵng: vn-engine.js
  const mode = (TRAVEL_OPTIONS[profile.travel] || TRAVEL_OPTIONS.plane).mode;
  const transit = tripTimes[mode] * TRIP_MINUTE;
  const start = tripTimestamp(profile.departDate, profile.departTime || "07:00");
  const finish = tripTimestamp(profile.returnDate, profile.returnTime || "21:00");
  const confirmed = Number.isFinite(start) && Number.isFinite(finish)
    && finish - start > 2 * transit && finish - start < 366 * TRIP_DAY;
  const fallback = Number.isFinite(start) ? tripDayStart(start) : tripTimestamp(TRIP.departureDate);
  const arrival = confirmed ? start + transit : fallback + 10 * 60 * TRIP_MINUTE;
  const leave = confirmed ? finish - transit : fallback + (profile.days ? profile.days - 1 : TRIP.nights) * TRIP_DAY + 14 * 60 * TRIP_MINUTE;
  const firstDay = tripDayStart(arrival), lastDay = tripDayStart(leave);
  return {confirmed, mode, transit, arrival, leave, firstDay, lastDay,
    start: confirmed ? start : fallback,
    finish: confirmed ? finish : leave + transit,
    nights:(lastDay - firstDay) / TRIP_DAY,
    rentalDays:confirmed ? Math.ceil((leave - arrival) / TRIP_DAY) : (profile.days || TRIP.nights + 1)};
}

function tripDaySlots(window, day) {
  // Dành thời gian gửi đồ lúc đến và chuẩn bị rời nơi lưu trú trước lúc về.
  const from = Math.max(day + 5.5 * 60 * TRIP_MINUTE, window.arrival + (window.mode === "plane" ? 90 : 30) * TRIP_MINUTE); // đi máy bay: thêm giờ lấy hành lý và về trung tâm
  const to = Math.min(day + 22 * 60 * TRIP_MINUTE, window.leave - 30 * TRIP_MINUTE);
  const fits = (minute, length) => day + minute * TRIP_MINUTE >= from && day + (minute + length) * TRIP_MINUTE <= to;
  return {from, to, fits, meals: tripMeals.filter(([minute]) => fits(minute, 45))};
}

const VISIT_SLOTS = {
  sunrise: ["muinghe", "phamvandong", "namo"],
  sontra: ["sontra", "baibut", "banco", "obama", "tiensa", "stmarina", "dongdinh", "ghenhbang"],
  morning: ["marble", "nguhanhvillage", "cham", "conga", "chohan", "haivan"],
  afternoon: ["thantai", "mikazuki", "hoaphuthanh", "art3d", "chocon"],
  evening: ["dragon", "loveb", "cruise", "tranthily", "songhan", "thuanphuoc", "apec", "sontranight", "chodemst", "helio", "rooftop"],
};
const MEAL_CHOICES = {
  breakfast: ["banhmi", "miquang", "bunmam", "bunchaca", "banhcanh"],
  lunch: ["miquang", "bunchaca", "comga", "banhtrang", "bunmam", "banhmi", "banhcanh", "goica"],
  dinner: ["haisan", "bethui", "goica", "banhxeo", "banhtrang", "comga", "bunchaca", "oc"],
  snack: ["chelien", "xoaxoa", "kembo", "cafe", "marinacafe", "nuocdua", "banhbeo"],
};
// Khu của từng điểm, để xếp các điểm gần nhau vào cùng buổi, đỡ chạy qua lại.
const TRIP_AREAS = {};
for (const [area, ids] of Object.entries({
  center: ["danangmuseum","finearts","cham","chohan","chocon","conga","apec","helio","songhan","dragon","cruise","thuanphuoc"],
  beach: ["mykhe","phamvandong","loveb","chodemst","art3d","tranthily","rooftop","nuocdua"],
  sontra: ["sontra","baibut","banco","obama","tiensa","stmarina","dongdinh","ghenhbang","muinghe","sontranight","hoangsa","marinacafe"],
  south: ["marble","nguhanhvillage"],
  north: ["namo","haivan","suoiluong","mikazuki","goica"],
  west: ["bana","thantai","hoaphuthanh"],
})) for (const id of ids) TRIP_AREAS[id] = area;
// Giờ mở, đóng cửa (phút trong ngày) của nơi có giờ cố định, khớp với HOURS trong hours.js.
const TRIP_OPEN = {marble:[420,1050], cham:[420,1020], finearts:[480,1020], art3d:[540,1200], chohan:[360,1140], helio:[1020,1350], chodemst:[1080,1440]};
const fireNight = day => [0,5,6].includes(new Date(day).getUTCDay());

// Dùng giá tham khảo theo thứ nếu danh mục có đủ hai mức giá.
function tripVisitPrice(item, day) {
  const weekday = day === null ? 0 : new Date(day).getUTCDay();
  return weekday >= 1 && weekday <= 5 && item.weekdayPrice != null ? item.weekdayPrice : item.price;
}

function scheduleTripVisits(trip, catalog, plan) {
  const quantities = {...plan};
  const items = new Map(catalog.map(item => [item.id, item]));
  let area = "";
  // Ưu tiên điểm cùng khu với điểm vừa đi; không có thì theo thứ tự gợi ý.
  const take = (ids, open = () => true) => {
    const ready = ids.filter(id => quantities[id] > 0 && items.has(id) && open(id));
    const id = (area && ready.find(id => TRIP_AREAS[id] === area)) || ready[0];
    if (!id) return null;
    quantities[id]--;
    return items.get(id);
  };
  const mainFood = catalog.filter(item => item.cat === "food").map(item => item.id);
  const fullDay = ["bana","thantai","hoaphuthanh","haivan"];
  const long = new Set([...fullDay, "mikazuki"]);
  const general = catalog.filter(item => ["place","photo"].includes(item.cat) &&
    !long.has(item.id) && !VISIT_SLOTS.sunrise.includes(item.id) &&
    !VISIT_SLOTS.evening.includes(item.id) && item.id !== "mykhe").map(item => item.id);
  // Cầu Rồng chỉ phun lửa tối thứ Sáu, thứ Bảy, Chủ nhật: để dành cho đêm đó nếu chuyến đi có.
  const evenings = [];
  if (trip.confirmed) for (let day = trip.firstDay; day <= trip.lastDay; day += TRIP_DAY)
    if (fireNight(day) && tripDaySlots(trip, day).fits(20 * 60, 90)) evenings.push(day);
  const days = [];
  for (let day = trip.firstDay; day <= trip.lastDay; day += TRIP_DAY) {
    const {fits, meals} = tripDaySlots(trip, day);
    const visits = [];
    area = "";
    const put = (minute, length, item, label = "", meal = "") => {
      if (item || meal) visits.push({minute,length,item,label,meal,
        price:item ? tripVisitPrice(item, trip.confirmed ? day : null) : (trip.confirmed ? MEAL_ESTIMATES[meal] : 0)});
    };
    const activity = (minute, length, ids) => {
      if (!fits(minute, length)) return;
      const item = take(ids, id => {
        const hours = TRIP_OPEN[id];
        if (hours && (minute < hours[0] || minute + length > hours[1])) return false;
        return id !== "dragon" || !evenings.length || evenings.includes(day) || !trip.confirmed;
      });
      if (item && TRIP_AREAS[item.id]) area = TRIP_AREAS[item.id];
      put(minute, length, item);
    };
    const full = fits(8 * 60, 8 * 60 + 30) && take(fullDay);
    const waterPark = !full && fits(9 * 60, 7 * 60 + 30) && take(["mikazuki"]);
    if (full) put(8 * 60, 8 * 60 + 30, full);
    else if (waterPark) put(9 * 60, 7 * 60 + 30, waterPark);
    else {
      activity(6 * 60, 60, [...VISIT_SLOTS.sunrise, "mykhe"]);
      activity(8 * 60 + 30, 90, [...VISIT_SLOTS.sontra, ...VISIT_SLOTS.morning, ...general]);
      activity(10 * 60 + 15, 75, [...VISIT_SLOTS.morning, ...general]);
      const shortWaterPark = fits(14 * 60, 180) && take(["mikazuki"]);
      if (shortWaterPark) put(14 * 60, 180, shortWaterPark);
      else {
        activity(14 * 60, 95, [...VISIT_SLOTS.afternoon.filter(id => !long.has(id)), ...general]);
        activity(16 * 60, 90, ["mykhe", ...VISIT_SLOTS.sontra, ...general]);
      }
    }
    for (const [minute, kind, label] of meals) {
      const choice = take([...MEAL_CHOICES[kind], ...mainFood]);
      const lunchOnSite = (full || waterPark) && kind === "lunch";
      put(minute, 45, choice, lunchOnSite ? "Ăn trưa trong khu tham quan" : label, kind);
    }
    activity(20 * 60, 90, ["dragon", "loveb", "songhan", ...VISIT_SLOTS.evening]);
    activity(21 * 60 + 35, 20, MEAL_CHOICES.snack);
    days.push({day, visits});
  }
  const leftovers = [...items.values()].filter(item => quantities[item.id] > 0)
    .map(item => ({it:item, n:quantities[item.id]}));
  return {days, leftovers};
}

// Các mức này dùng để dự trù ngân sách, không phải bảng giá của khách sạn hoặc nhà hàng.
const MEAL_ESTIMATES = {breakfast:30000, lunch:45000, dinner:60000};
const STAY_SUMMER_MONTHS = [6, 7, 8];
const STAY_WEEKEND_NIGHTS = [5, 6];
const STAY_SUMMER_PERCENT = 15;
const STAY_WEEKEND_PERCENT = 15;

function estimateHotelNights(trip, nightlyBase, roomSize, roomCount = 1, fixedRate = false) {
  const occupants = Math.max(1, Number(roomSize) || 1);
  let roomTotal = 0;
  let lastShare = 0;
  const nights = [];
  for (let day = trip.firstDay; day < trip.lastDay; day += TRIP_DAY) {
    const date = new Date(day);
    const summer = !fixedRate && trip.confirmed && STAY_SUMMER_MONTHS.includes(date.getUTCMonth() + 1);
    const weekend = !fixedRate && trip.confirmed && STAY_WEEKEND_NIGHTS.includes(date.getUTCDay());
    const multiplier = 100 + (summer ? STAY_SUMMER_PERCENT : 0) + (weekend ? STAY_WEEKEND_PERCENT : 0);
    const room = Math.round(nightlyBase * multiplier / 100);
    roomTotal += room * roomCount;
    // Tách phần đã làm tròn của từng đêm để cộng đúng bằng tổng tiền phòng.
    const share = Math.ceil(roomTotal / occupants / 1000) * 1000;
    nights.push({day, room, cost:share - lastShare, groupCost:room * roomCount});
    lastShare = share;
  }
  return nights;
}

// Các nhóm được chia độc lập khi chọn tách phòng. Luôn tính tiền theo số phòng thực tế.
function lodgingRooms(groups, capacity) {
  return groups.map(size => {
    const count = Math.ceil(size / capacity);
    const lower = Math.floor(size / count), larger = size % count;
    return {size, count, lower, larger};
  });
}

function lodgingEstimate(profile, legacyTiers, hotelData) {
  const previous = legacyTiers[profile.stay] || legacyTiers.budget;
  const previousShare = Math.max(1, Number(profile.room) || 1);
  const prefs = profile.lodging;
  if (!prefs || !hotelData || !Object.hasOwn(prefs, "selection")) {
    return {name:previous.name, rate:previous.perNight, guests:previousShare, rooms:1,
      capacity:previousShare, allocations:[], legacy:true};
  }
  const hotel = hotelData.hotels.find(h => h.id === prefs.selection?.hotelId);
  const room = hotel?.rooms.find(r => r.id === prefs.selection?.roomId);
  const quote = prefs.selection?.quote;
  const roomQuote = quote && Number.isSafeInteger(quote.rate) && quote.rate > 0 && Number.isSafeInteger(quote.capacity) && quote.capacity > 0 ? quote : null;
  const tier = hotelData.tiers[prefs.stars || 3] || hotelData.tiers[3];
  const rate = roomQuote?.rate || room?.rate || tier.rate;
  const capacity = Math.max(1, Math.min(roomQuote?.capacity || room?.capacity || 2, prefs.limit || 2));
  const groups = (prefs.groups || []).filter(n => Number.isSafeInteger(n) && n > 0);
  const allocations = lodgingRooms(groups, capacity);
  return {
    name:roomQuote?.name || hotel?.name || ("Phòng dự trù " + (prefs.stars || 3) + " sao"),
    roomName:roomQuote?.roomName || room?.name || "Phòng tiêu chuẩn",
    rate, capacity, maxCapacity:roomQuote?.capacity || room?.capacity || 2,
    guests:groups.reduce((a,b) => a + b, 0) || 1,
    rooms:allocations.reduce((a,b) => a + b.count, 0) || 1,
    allocations, pending:groups.length === 0, separate:prefs.sharing === "separate",
    fixedRate:Boolean(roomQuote), benchmark:!room?.rate && !roomQuote, hotelId:hotel?.id,
  };
}

// The browser and Firebase use the same integer VND calculation.
function calculateBudget({ hotelData, TRIP, CARRIERS, PEAK_MONTHS, planeFare, TRAVEL_OPTIONS, FIXED_COSTS, TRANSPORT_OPTIONS, STAY_TIERS, CATALOG, CAT_LABEL, CONTINGENCY_RATE, GEAR, GEAR_LEVEL_LABEL, SHOPPING_BUDGET }, u) {
  if (typeof VNPlan !== "undefined" && VNPlan.of(u.profile)) return VNPlan.budget(u, { CONTINGENCY_RATE, CAT_LABEL, TRIP });
  const roundK = n => Math.ceil(n / 1000) * 1000;
  const fmt = n => Math.round(n).toLocaleString("vi-VN") + "đ";
  const sum = rows => rows.reduce((total, row) => total + row.amount, 0);
  const p = u.profile;
  const trip = tripWindow({TRIP, TRAVEL_OPTIONS}, p);
  const lines = [];
  const tv = TRAVEL_OPTIONS[p.travel] || TRAVEL_OPTIONS.plane;
  const away = typeof VNPlan !== "undefined" && VNPlan.away(p);
  if (away) {
    const go = VNPlan.chosen(away, p);
    lines.push({ group: "🚌 Đi lại", label: `${VNEngine.origin(p.from).name} ⇄ Đà Nẵng: ${go.label} (khứ hồi)`, amount: go.amount, note: "Mức ước tính theo quãng đường, xem giá thật khi đặt" });
  } else if (tv.mode === "plane" && planeFare) {
    const month = new Date(trip.start).getUTCMonth() + 1;
    const c = (CARRIERS.plane || []).find((x) => x.id === p.carrier);
    const peak = (PEAK_MONTHS || []).includes(month);
    lines.push({ group: "🚌 Đi lại", label: "Hà Nội ⇄ Đà Nẵng: ✈️ " + (c ? c.name : "máy bay, giá trung bình các hãng") + " (khứ hồi)",
      amount: planeFare(p.carrier, month), note: `${p.departDate ? `Ước tính tháng ${month} (${peak ? "cao điểm" : "mùa thường"})` : "Chưa chọn ngày đi, tạm tính giá cao điểm"}, đã gồm thuế phí. Giá thật xem trên trang hãng khi đặt` });
  } else lines.push({ group: "🚌 Đi lại", label: "Hà Nội ⇄ Đà Nẵng: " + tv.label, amount: tv.amount, note: tv.note });
  const fare = lines[0];
  FIXED_COSTS.forEach((c) => lines.push({ group: "🚌 Đi lại", label: c.label, amount: c.amount, note: c.note }));
  const transitTotal = sum(lines);
  const t = TRANSPORT_OPTIONS[p.transport] || TRANSPORT_OPTIONS.share;
  const rental = roundK(t.amount * trip.rentalDays / 3);
  lines.push({ group: "🚌 Đi lại", label: `Thuê xe máy ${trip.rentalDays} ngày: ` + t.label.replace(/^\S+\s/, ""), amount: rental });
  const lodging = lodgingEstimate(p, STAY_TIERS, hotelData);
  const hotelNights = estimateHotelNights(trip, lodging.rate, lodging.guests, lodging.rooms, lodging.fixedRate);
  const stayTotal = hotelNights.reduce((total, night) => total + night.cost, 0);
  const stayGroupTotal = hotelNights.reduce((total, night) => total + night.groupCost, 0);
  const roomRates = hotelNights.map(night => night.room);
  const lowRoom = roomRates.length ? Math.min(...roomRates) : 0;
  const highRoom = roomRates.length ? Math.max(...roomRates) : 0;
  const roomRange = lowRoom === highRoom ? fmt(lowRoom) : fmt(lowRoom) + "–" + fmt(highRoom);
  const stayShare = lodging.legacy ? lodging.guests + " người/phòng"
    : lodging.pending ? "Chờ số người để chia" : lodging.rooms + " phòng · " + lodging.guests + " khách";
  lines.push({
    group: "🏨 Chỗ ở",
    label: lodging.name + " · " + trip.nights + " đêm · " + stayShare,
    amount: stayTotal,
    note: trip.nights ? (lodging.fixedRate ? "Giá đã nhập " : "Ước tính ") + roomRange + "/phòng/đêm" : "Đi về trong ngày",
  });

  const {days, leftovers} = scheduleTripVisits(trip, CATALOG, u.plan);
  const budgetItems = new Map();
  function addItem(item, price, count) {
    const key = item.id + ":" + price;
    const entry = budgetItems.get(key) || {item, price, count:0};
    entry.count += count;
    budgetItems.set(key, entry);
  }
  let mealCount = 0;
  let unselectedMeals = 0;
  let mealReserve = 0;
  for (const {visits} of days) for (const visit of visits) {
    if (visit.item) addItem(visit.item, visit.price, 1);
    if (visit.meal) mealCount++;
    if (!visit.item && visit.price) {
      unselectedMeals++;
      mealReserve += visit.price;
    }
  }
  // Khi chưa có ngày, giữ dự toán cho toàn bộ lựa chọn cũ.
  if (!trip.confirmed) for (const {it, n} of leftovers) addItem(it, it.price, n);
  for (const {item,price,count} of budgetItems.values()) {
    lines.push({
      group: CAT_LABEL[item.cat],
      label: `${item.emoji} ${item.name}${count > 1 ? ` × ${count}` : ""}`,
      amount: price * count,
      note: price ? `${fmt(price)}/${item.unit}${trip.confirmed && item.weekdayPrice != null ? (price === item.weekdayPrice ? " · ngày thường" : " · cuối tuần") : ""}` : item.unit,
    });
  }
  if (mealReserve) lines.push({group:CAT_LABEL.food, label:"Bữa ăn chưa chọn món", amount:mealReserve,
    note:`${unselectedMeals} bữa dự trù theo sáng, trưa và tối`});
  const foodTotal = sum(lines.filter(row => row.group === CAT_LABEL.food || row.group === CAT_LABEL.drink));
  const activityTotal = sum(lines.filter(row => row.group === CAT_LABEL.place || row.group === CAT_LABEL.photo));
  const unscheduledTotal = leftovers.reduce((total, {it,n}) => total + it.price * n, 0);
  const subtotal = sum(lines);
  const contingency = Math.ceil(subtotal * Math.round(CONTINGENCY_RATE * 10000) / 10000000) * 1000;
  const fund = subtotal + contingency;
  const g = GEAR[p.gender] || GEAR.other;
  // Số tiền người dùng tự nhập; tài khoản cũ dùng mức đã chọn trước đây
  const gearAmt = Number.isFinite(p.gearAmt) ? p.gearAmt : (g.levels[p.gear] || 0);
  const shopAmt = Number.isFinite(p.shopAmt) ? p.shopAmt : (p.shopping ? SHOPPING_BUDGET : 0);
  const personal = [
    { id: "gear", label: "👕 Quần áo, đồ đi biển", amount: gearAmt },
    { id: "shop", label: "🎁 Quà, mua sắm", amount: shopAmt },
  ];
  const personalTotal = sum(personal);
  return {lines, subtotal, contingency, fund, personal, personalTotal, tripTotal:fund + personalTotal, fare, transitTotal, rental,
    trip, days, hotelNights, lodging, stayTotal, stayGroupTotal, foodTotal, activityTotal, mealCount, mealReserve, leftovers, unscheduledTotal};
}

if (typeof module !== "undefined") module.exports = calculateBudget;
