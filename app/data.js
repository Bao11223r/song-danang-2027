/* =========================================================
   CẤU HÌNH CHUYẾN ĐI – sửa số liệu ở file này là app tự tính lại
   Giá tham khảo tra cứu tháng 12/2026 từ các bài chia sẻ, review
   (nguồn ghi ở từng mục, xem thêm README)
   ========================================================= */

const TRIP = {
  name: "Đà Nẵng Hè 2027",
  origin: "Hà Nội",
  departureDate: "2027-06-15", // ngày đi dự kiến (YYYY-MM-DD)
  nights: 2,
  duration: "3 ngày 2 đêm",
  targetPerPerson: 5000000, // mức team dự kiến mỗi người
  reminderDay: 1, // ngày nhắc góp quỹ hằng tháng
};

/* Tần suất đóng quỹ */
const FREQ_OPTIONS = {
  day: { label: "📆 Hằng ngày", word: "hôm nay", unit: "ngày" },
  week: { label: "🗓️ Hằng tuần", word: "tuần này", unit: "tuần" },
  month: { label: "📅 Hằng tháng", word: "tháng này", unit: "tháng" },
};

/* Phương tiện Hà Nội ⇄ Đà Nẵng – mỗi người tự chọn */
/* =========================================================
   BẢNG GIÁ ĐI LẠI HÀ NỘI ⇄ ĐÀ NẴNG (tra cứu 12/2026)
   - Máy bay: giá trần hạng phổ thông cơ bản cho đường bay 500–850 km là
     2.250.000đ/chiều, CHƯA gồm VAT và phí phục vụ hành khách, an ninh
     (Thông tư 34/2023/TT-BGTVT, hiệu lực 01/03/2024; Bộ Xây dựng cho biết chưa điều chỉnh).
     Chặng Hà Nội – Đà Nẵng dài khoảng 628 km nên thuộc nhóm này.
   - Giá vé thực tế thay đổi theo ngày, giờ bay và hạng vé; số ở đây là giá đã gặp
     trên trang chính thức / báo chí, dùng để dự trù. Đặt vé thật phải xem trang hãng.
   ========================================================= */
const FARE_CAP = { oneWay: 2250000, distanceKm: 628, rule: "Thông tư 34/2023/TT-BGTVT (nhóm 500–850 km)", note: "chưa gồm VAT, phí phục vụ hành khách và phí an ninh" };

// Mùa giá: cao điểm hè (6–8), Tết (1–2), dịp 30/4 (4–5); còn lại là thường
const PEAK_MONTHS = [1, 2, 4, 5, 6, 7, 8];

const CARRIERS = {
  plane: [
    { id: "vna", name: "Vietnam Airlines", type: "Truyền thống, đã gồm 23kg hành lý ký gửi ở nhiều hạng vé",
      oneWayFrom: 1216000, rtPeak: 3400000, rtNormal: 2600000, url: "https://www.vietnamairlines.com/vi-vn/",
      src: "vietnamairlines.com: vé phổ thông HN–ĐN từ 1.216.000đ/chiều đã gồm thuế phí; VnExpress: khách mua khứ hồi giữa tháng 7/2026 giá 3,4 triệu" },
    { id: "vj", name: "Vietjet Air", type: "Giá rẻ, hành lý ký gửi mua thêm",
      oneWayFrom: 1200000, rtPeak: 2800000, rtNormal: 2000000, url: "https://www.vietjetair.com/vi",
      src: "VnExpress 5/2026: vé bay đêm đầu tuần dịp hè từ 1,2 triệu/chiều đã gồm thuế phí; vé khuyến mãi chưa thuế phí từ 109.000đ" },
    { id: "vu", name: "Vietravel Airlines", type: "Giá rẻ, hành lý ký gửi mua thêm",
      oneWayFrom: 1200000, rtPeak: 2800000, rtNormal: 2000000, url: "https://www.vietravelairlines.com/vn/vi",
      src: "VnExpress 5/2026: vé bay đêm đầu tuần dịp hè từ 1,2 triệu/chiều đã gồm thuế phí" },
    { id: "qh", name: "Bamboo Airways", type: "Có bay thẳng HN–ĐN; hành lý ký gửi tăng giá từ cuối 5/2026",
      oneWayFrom: 1200000, rtPeak: 3000000, rtNormal: 2200000, url: "https://www.bambooairways.com/vn/vi",
      src: "KAYAK: có chuyến bay thẳng HAN–DAD; Lao Động: Bamboo, Vietjet tăng giá hành lý ký gửi nội địa từ cuối 5/2026" },
  ],
  bus: [
    { name: "Futa Hà Sơn" }, { name: "Tân Kim Chi" }, { name: "Kim Chi" }, { name: "Hoàng Long" },
    { name: "Queen Cafe" }, { name: "Vạn Lục Tùng" }, { name: "Camel Travel" }, { name: "Duy Khánh Limousine" },
  ],
  train: [{ name: "Đường sắt Việt Nam (tàu SE)", url: "https://dsvn.vn" }],
};
const BOOKING_LINKS = {
  plane: CARRIERS.plane.map((c) => ({ name: c.name, url: c.url })),
  bus: [{ name: "MoMo – vé xe Hà Nội đi Đà Nẵng", url: "https://www.momo.vn/ve-xe/ve-xe-khach-tu-ha-noi-di-da-nang" }, { name: "Vexere", url: "https://vexere.com" }],
  train: [{ name: "Đường sắt Việt Nam (dsvn.vn)", url: "https://dsvn.vn" }],
};

const TRAVEL_OPTIONS = {
  plane: {
    mode: "plane", label: "✈️ Máy bay (khứ hồi)", amount: 3400000,
    note: "Bay khoảng 1 giờ 20 phút. Giá theo hãng và mùa, chọn hãng để Sóng tính đúng hơn",
    src: "vietnamairlines.com, VnExpress (2026)",
  },
  bus: {
    mode: "bus", label: "🚌 Xe khách giường nằm (khứ hồi)", amount: 1240000,
    note: "Từ 620.000đ/chiều, 12–16 tiếng, đi đêm. Trên MoMo vé tuyến này 451.200đ–951.200đ/chiều tùy nhà xe",
    src: "12Go qua vietnamtourism.com (24/10/2026), MoMo (12/2026)",
  },
  limo: {
    mode: "bus", label: "🛏️ Xe cabin / limousine (khứ hồi)", amount: 1900000,
    note: "Cabin riêng có rèm. Tính theo mức cao trên MoMo ~951.200đ/chiều; có chuyến cabin từ 590.000đ nếu đặt sớm",
    src: "MoMo (12/2026), 12Go (24/10/2026)",
  },
  train_seat: {
    mode: "train", label: "🚆 Tàu hỏa ghế mềm điều hòa (khứ hồi)", amount: 1480000,
    note: "580.000đ–740.000đ/chiều, 15–18 tiếng. Tính theo mức cao vì đi mùa hè",
    src: "Giá dsvn.vn do seat61 tổng hợp 10/6/2026 (qua vietnamtourism.com)",
  },
  train_berth: {
    mode: "train", label: "🚆 Tàu hỏa giường mềm khoang 4 (khứ hồi)", amount: 2840000,
    note: "1.140.000đ–1.420.000đ/chiều, 15–18 tiếng, nằm ngủ được. Tính theo mức cao vì đi mùa hè",
    src: "Giá dsvn.vn do seat61 tổng hợp 10/6/2026 (qua vietnamtourism.com)",
  },
};

// Giá máy bay khứ hồi ước tính cho một hãng vào một tháng (dựa trên giá đã tra cứu)
function planeFare(carrierId, month) {
  const c = CARRIERS.plane.find((x) => x.id === carrierId);
  const peak = PEAK_MONTHS.includes(month);
  if (!c) { const all = CARRIERS.plane.map((x) => (peak ? x.rtPeak : x.rtNormal)); return Math.round(all.reduce((a, b) => a + b, 0) / all.length / 1000) * 1000; }
  return peak ? c.rtPeak : c.rtNormal;
}

/* Khoản cố định, ai cũng như nhau */
const FIXED_COSTS = [
  { id: "transfer", label: "Taxi/Grab sân bay hoặc bến xe ↔ khách sạn (2 chiều)", amount: 100000 },
];

/* Chỗ ở – giá mỗi phòng mỗi đêm, chia theo số người ở chung */
const STAY_TIERS = {
  budget: {
    emoji: "🛏️",
    name: "Nhà nghỉ / khách sạn bình dân gần biển",
    perNight: 400000,
    desc: "Phòng sạch, đi bộ ra biển Mỹ Khê. Trên KAYAK có phòng 3 sao gần Mỹ Khê từ khoảng 140k/đêm lúc rẻ, mùa hè nên tính dư.",
    src: "kayak.com",
  },
  mid: {
    emoji: "🏨",
    name: "Khách sạn 3 sao gần Mỹ Khê",
    perNight: 800000,
    desc: "Lựa chọn phổ biến của nhóm bạn: gần biển, tiện nghi đầy đủ, khoảng 800k/đêm.",
    src: "sunparadiseland.com",
  },
  high: {
    emoji: "🏝️",
    name: "Khách sạn cao cấp view biển",
    perNight: 1200000,
    desc: "Phòng view biển, có hồ bơi. Ví dụ Hans Hotel từ khoảng 1,2 triệu/đêm.",
    src: "vietnambooking.com",
  },
};

/* Đi lại trong Đà Nẵng: bắt buộc thuê xe máy 3 ngày.
   Giá thuê xe số ~80k–120k/ngày, xăng ~50k (sunparadiseland.com, vinpearl.com) */
const TRANSPORT_OPTIONS = {
  share: { label: "🛵 Thuê chung 1 xe, 2 người chở nhau (chia đôi tiền xe + xăng)", amount: 230000 },
  solo: { label: "🏍️ Thuê 1 xe đi riêng (~100k/ngày + xăng)", amount: 450000 },
};

const BUDGET_OPTIONS = {
  save: { label: "💰 Tiết kiệm", stay: "budget" },
  normal: { label: "👌 Vừa phải", stay: "mid" },
  comfy: { label: "✨ Thoải mái", stay: "high" },
};

const STYLE_OPTIONS = {
  chill: "😌 Chill, nghỉ dưỡng",
  explore: "🧭 Khám phá, đi nhiều nơi",
  photo: "📸 Sống ảo, chụp ảnh",
  food: "🍜 Ăn uống là chính",
  party: "🎉 Quẩy, đi chơi đêm",
};

const CONTINGENCY_RATE = 0.05; // quỹ dự phòng

/* =========================================================
   DANH MỤC KHÁM PHÁ: địa điểm, món ăn, đồ uống
   price = giá tham khảo cho 1 lần / 1 phần / 1 vé
   wiki = tên bài Wikipedia để lấy ảnh (thử lần lượt)
   ========================================================= */
const CAT_LABEL = { place: "📍 Địa điểm nổi tiếng", photo: "📸 Điểm check-in chụp ảnh nhóm", food: "🍜 Món ăn đặc sản", drink: "🥤 Đồ uống & ăn vặt" };

const CATALOG = [
  // ---- Địa điểm ----
  { id: "mykhe", cat: "place", emoji: "🏖️", name: "Biển Mỹ Khê", price: 0, unit: "miễn phí",
    desc: "Bãi biển biểu tượng của Đà Nẵng, cát trắng mịn, nước trong xanh. Tắm biển sáng sớm hoặc chiều mát.",
    src: "sunparadiseland.com", wiki: ["en:My Khe Beach", "vi:Bãi biển Mỹ Khê"] },
  { id: "dragon", cat: "place", emoji: "🐉", name: "Cầu Rồng & sông Hàn về đêm", price: 0, unit: "miễn phí",
    desc: "Rồng phun lửa, phun nước vào tối thứ Sáu, thứ Bảy, Chủ nhật. Tới sớm để có chỗ đứng đẹp.",
    src: "nomadotravel.app", wiki: ["en:Dragon Bridge (Da Nang)", "vi:Cầu Rồng"] },
  { id: "sontra", cat: "place", emoji: "⛰️", name: "Bán đảo Sơn Trà & chùa Linh Ứng", price: 0, unit: "miễn phí",
    desc: "Rừng ba mặt giáp biển, cung đường ven biển rất đẹp để chạy xe máy và chụp ảnh.",
    src: "vinwonders.com", wiki: ["en:Sơn Trà Peninsula", "en:Son Tra Peninsula", "vi:Bán đảo Sơn Trà"] },
  { id: "marble", cat: "place", emoji: "🗿", name: "Ngũ Hành Sơn (núi Thủy Sơn + động Âm Phủ)", price: 60000, unit: "vé",
    desc: "Quần thể núi đá vôi bên biển. Vé núi Thủy Sơn 40k, động Âm Phủ 20k.",
    src: "danangfantasticity.com", wiki: ["en:Marble Mountains (Vietnam)", "vi:Ngũ Hành Sơn"] },
  { id: "bana", cat: "place", emoji: "🚠", name: "Bà Nà Hills – Cầu Vàng", price: 1000000, unit: "vé cáp treo",
    desc: "Cầu Vàng, Làng Pháp trên đỉnh núi. Vé cáp treo người lớn ngoại tỉnh khoảng 1 triệu, dùng được 3 ngày liên tiếp.",
    src: "sunparadiseland.com", wiki: ["en:Golden Bridge (Vietnam)", "en:Bà Nà Hills", "en:Ba Na Hills"] },
  { id: "thantai", cat: "place", emoji: "♨️", name: "Công viên suối khoáng nóng Núi Thần Tài", price: 490000, unit: "vé",
    desc: "Tắm khoáng nóng, tắm bùn, onsen kiểu Nhật. Hợp với ai thích thư giãn.",
    src: "danangfantasticity.com", wiki: ["en:Than Tai Hot Spring Park"] },
  { id: "cham", cat: "place", emoji: "🏛️", name: "Bảo tàng Điêu khắc Chăm", price: 60000, unit: "vé",
    desc: "Bộ sưu tập điêu khắc Chăm lớn nhất, ngay trung tâm, tránh nắng buổi trưa rất hợp.",
    src: "danangfantasticity.com", wiki: ["en:Museum of Cham Sculpture"] },

  { id: "loveb", cat: "place", emoji: "💞", name: "Cầu Tình Yêu & tượng Cá chép hóa rồng", price: 0, unit: "miễn phí",
    desc: "Cầu khóa tình yêu bên sông Hàn, lên đèn rất đẹp, ngay cạnh Cầu Rồng.",
    src: "vinwonders.com", wiki: ["vi:Cầu Tình Yêu (Đà Nẵng)", "en:Love Lock Bridge, Da Nang"] },
  { id: "chodemst", cat: "place", emoji: "🏮", name: "Chợ đêm Sơn Trà", price: 0, unit: "miễn phí vào cổng",
    desc: "Mở 18:00–24:00, gần Cầu Rồng. Xiên nướng, bánh tráng nướng, kem, nước dừa, đồ lưu niệm. Gửi xe ~5k. Lưu ý: chợ từng có thông báo dừng ở vị trí cũ từ 7/2024 rồi được gia hạn, thành phố đang tìm vị trí mới, nên kiểm tra lại trước khi đi.",
    src: "vinwonders.com, vietnamairlines.com", wiki: ["vi:Chợ đêm Sơn Trà"] },
  { id: "helio", cat: "place", emoji: "🎡", name: "Chợ đêm Helio", price: 0, unit: "miễn phí vào cổng",
    desc: "Chợ đêm lớn nhất Đà Nẵng, mở 17:00–22:30. Trăm món ăn vặt, BBQ, nhạc sống; món khoảng 10k–50k.",
    src: "vinpearl.com, vietnambooking.com", wiki: ["vi:Chợ đêm Helio"] },
  { id: "asiapark", cat: "place", emoji: "🎢", name: "Công viên châu Á (Da Nang Downtown)", price: 0, unit: "vào cổng (trò chơi trả riêng)",
    desc: "Vòng quay Sun Wheel, khu vui chơi bên sông Hàn, mở từ 15h đến 22h. Kiểm tra giá trò chơi lúc đi.",
    src: "vnexpress.net, thrillophilia.com", wiki: ["en:Asia Park", "en:Sun Wheel (Da Nang)"] },
  { id: "dongdinh", cat: "place", emoji: "🌿", name: "Bảo tàng Đồng Đình (Sơn Trà)", price: 35000, unit: "vé",
    desc: "Bảo tàng nhỏ giữa rừng Sơn Trà, kiến trúc nhà rường, nhiều góc chụp ảnh đẹp.",
    src: "danangfantasticity.com", wiki: ["vi:Bảo tàng Đồng Đình"] },
  { id: "mikazuki", cat: "place", emoji: "🌊", name: "Công viên nước Mikazuki 365", price: 400000, unit: "vé cuối tuần",
    desc: "Công viên nước trong nhà kiểu Nhật. Vé 350k ngày thường, 400k cuối tuần.",
    src: "danangfantasticity.com", wiki: ["en:Mikazuki Water Park 365"] },

  // ---- Điểm check-in chụp ảnh (miễn phí) ----
  { id: "conga", cat: "photo", emoji: "⛪", name: "Nhà thờ Con Gà (nhà thờ màu hồng)", price: 0, unit: "miễn phí",
    desc: "156 Trần Phú. Kiến trúc châu Âu màu hồng, tượng con gà trên nóc. Đi buổi sáng ít người.",
    tip: "Cả nhóm đứng thành hàng ngang trước mặt tiền hồng, chụp góc thấp lấy hết tháp chuông.",
    src: "vinwonders.com", wiki: ["vi:Nhà thờ Chính tòa Đà Nẵng", "en:Da Nang Cathedral"] },
  { id: "muinghe", cat: "photo", emoji: "🌅", name: "Mũi Nghê – đón bình minh", price: 0, unit: "miễn phí",
    desc: "Mỏm đá phía đông Sơn Trà, gửi xe gần chùa Linh Ứng rồi đi bộ đường mòn. Đẹp nhất lúc bình minh.",
    tip: "Chụp ngược sáng lúc mặt trời lên, cả nhóm giơ tay tạo dáng thành hình bóng đen.",
    src: "mia.vn", wiki: ["vi:Bán đảo Sơn Trà"] },
  { id: "obama", cat: "photo", emoji: "🪨", name: "Bãi đá Obama (Sơn Trà)", price: 0, unit: "miễn phí",
    desc: "Mỏm đá lớn, nước trong vắt, hợp ảnh năng động, cá tính.",
    tip: "Mỗi người đứng một mỏm đá, chụp từ xa để thấy cả biển phía sau.",
    src: "vietnamairlines.com, mia.vn", wiki: ["vi:Bán đảo Sơn Trà"] },
  { id: "tiensa", cat: "photo", emoji: "🗼", name: "Hải đăng Tiên Sa", price: 0, unit: "miễn phí",
    desc: "Ngọn hải đăng trắng trên Sơn Trà nhìn ra biển, ghép chung chuyến Sơn Trà.",
    tip: "Chụp từ dưới lên, cả nhóm đứng trên bậc thang dẫn vào hải đăng.",
    src: "mia.vn", wiki: ["vi:Bán đảo Sơn Trà"] },
  { id: "ghenhbang", cat: "photo", emoji: "🏝️", name: "Ghềnh Bàng", price: 0, unit: "miễn phí",
    desc: "Bờ biển hoang sơ cách trung tâm ~20km, đẹp nhất mùa khô tháng 2–8. Hợp cắm trại cùng nhóm.",
    tip: "Ngồi thành vòng tròn trên đá, chụp flycam/góc cao nếu có.",
    src: "mia.vn, momo.vn", wiki: ["vi:Bán đảo Sơn Trà"] },
  { id: "apec", cat: "photo", emoji: "🪁", name: "Công viên APEC – mái \"cánh diều\"", price: 0, unit: "miễn phí",
    desc: "Mái vòm hình cánh diều bên sông Hàn, lên đèn buổi tối rất đẹp.",
    tip: "Đứng dưới vòm, chụp góc rộng từ xa để thấy mái cong phía trên.",
    src: "vietnambooking.com", wiki: ["en:APEC Park"] },
  { id: "songhan", cat: "photo", emoji: "🌉", name: "Cầu sông Hàn (cầu quay)", price: 0, unit: "miễn phí",
    desc: "Cây cầu quay duy nhất Việt Nam, biểu tượng Đà Nẵng, đẹp nhất khi lên đèn.",
    tip: "Chụp từ bờ đông lúc 19h, lấy cả cầu và đèn thành phố làm nền.",
    src: "vietnambooking.com", wiki: ["en:Han River Bridge", "vi:Cầu sông Hàn"] },

  // ---- Món ăn ----
  { id: "miquang", cat: "food", emoji: "🍜", name: "Mì Quảng", price: 40000, unit: "tô",
    desc: "Linh hồn ẩm thực xứ Quảng. Một tô khoảng 25k–55k (Mì Quảng Bà Mua, Mì Quảng 1A).",
    src: "vietnambooking.com", wiki: ["en:Mì Quảng", "vi:Mì Quảng"] },
  { id: "bunmam", cat: "food", emoji: "🥢", name: "Bún mắm nêm", price: 35000, unit: "tô",
    desc: "Bún, thịt heo, rau sống, mắm nêm đậm đà. Món sáng/trưa của dân địa phương.",
    src: "vnexpress.net", wiki: ["vi:Bún mắm nêm", "vi:Mắm nêm"] },
  { id: "banhtrang", cat: "food", emoji: "🥬", name: "Bánh tráng cuốn thịt heo", price: 45000, unit: "phần",
    desc: "Thịt heo hai đầu da cuốn rau sống, chấm mắm nêm. Khu chợ Cồn khoảng 35k–50k/phần.",
    src: "vnexpress.net", wiki: ["vi:Bánh tráng cuốn thịt heo", "vi:Bánh tráng"] },
  { id: "banhxeo", cat: "food", emoji: "🥞", name: "Bánh xèo – nem lụi", price: 50000, unit: "phần",
    desc: "Bánh xèo giòn, nem lụi nướng sả, cuốn bánh tráng chấm nước sốt gan đậu phộng.",
    src: "vnexpress.net", wiki: ["en:Bánh xèo", "vi:Bánh xèo"] },
  { id: "comga", cat: "food", emoji: "🍗", name: "Cơm gà", price: 40000, unit: "đĩa",
    desc: "Đĩa cơm gà đầy đủ đồ ăn kèm, ví dụ Cơm Gà A Hải khoảng 40k.",
    src: "vietnamtourism.com", wiki: ["vi:Cơm gà Hội An", "en:Hainanese chicken rice"] },
  { id: "haisan", cat: "food", emoji: "🦐", name: "Bữa hải sản (đi nhóm)", price: 150000, unit: "người/bữa",
    desc: "Review: nhóm 6 người ăn khoảng 900k, tức ~150k/người. Hỏi giá theo kg và tiền chế biến trước khi gọi.",
    src: "foody.vn", wiki: ["en:Seafood", "vi:Hải sản"] },
  { id: "bunchaca", cat: "food", emoji: "🐟", name: "Bún chả cá", price: 35000, unit: "tô",
    desc: "Nước dùng ngọt thanh, chả cá chiên/hấp. Quán Hờn, Hoàng Anh khoảng 25k–50k/tô.",
    src: "vinpearl.com", wiki: ["vi:Bún chả cá", "en:Bún chả cá"] },
  { id: "banhmi", cat: "food", emoji: "🥖", name: "Bánh mì Bà Lan", price: 35000, unit: "ổ",
    desc: "Tiệm lâu đời từ 1990, nhân đầy đặn. Khoảng 25k–55k/ổ.",
    src: "vietnamairlines.com", wiki: ["en:Bánh mì", "vi:Bánh mì Việt Nam"] },
  { id: "kembo", cat: "drink", emoji: "🥑", name: "Kem bơ", price: 20000, unit: "ly",
    desc: "Món tráng miệng mát lạnh, béo ngậy, khoảng 20k một ly.",
    src: "vnexpress.net", wiki: ["vi:Kem bơ", "en:Avocado"] },

  // ---- Đồ uống & ăn vặt ----
  { id: "chelien", cat: "drink", emoji: "🍧", name: "Chè sầu Liên", price: 25000, unit: "ly",
    desc: "Quán chè nổi tiếng nhất Đà Nẵng với chè thái sầu riêng, giá bình dân 12k–30k.",
    src: "vinwonders.com", wiki: ["vi:Chè", "en:Chè"] },
  { id: "cafe", cat: "drink", emoji: "☕", name: "Cà phê view phố/biển", price: 40000, unit: "ly",
    desc: "Cà phê sữa, cà phê muối… Quán sân thượng như The 59 Coffee khoảng 27k–49k/ly.",
    src: "vinwonders.com", wiki: ["en:Vietnamese iced coffee", "en:Cà phê sữa đá"] },
  { id: "rooftop", cat: "drink", emoji: "🍹", name: "Rooftop bar view biển", price: 250000, unit: "người",
    desc: "Ngắm biển Mỹ Khê từ trên cao về đêm, ví dụ The Top Bar khoảng 200k–500k.",
    src: "tổng hợp review", wiki: ["en:Cocktail"] },
];

/* Đồ đi biển – gợi ý theo giới tính, người dùng tự chọn mức (tự chi, ngoài quỹ) */
const GEAR = {
  female: {
    items: "đồ bơi, váy/đầm đi biển, kính râm, mũ rộng vành, kem chống nắng, dép đi biển",
    levels: { none: 0, some: 400000, lots: 900000 },
  },
  male: {
    items: "quần bơi, áo phông/sơ mi đi biển, kính râm, kem chống nắng, dép",
    levels: { none: 0, some: 200000, lots: 500000 },
  },
  other: {
    items: "đồ bơi, quần áo đi biển, kính râm, mũ, kem chống nắng, dép",
    levels: { none: 0, some: 300000, lots: 700000 },
  },
};
/* Nghề nghiệp → cách lập kế hoạch đóng tiền */
const OCCUPATION = {
  student: { label: "🎓 Sinh viên", plan: "theo tuần", maxShare: 0.25 },
  worker: { label: "💼 Đã đi làm", plan: "theo tháng, ngay sau ngày nhận lương", maxShare: 0.15 },
};
const STUDENT_SOURCES = { parttime: "💪 Làm thêm", parents: "👨‍👩‍👧 Bố mẹ trợ cấp", scholarship: "🏅 Học bổng", other: "💡 Nguồn khác" };

const SHOPPING_BUDGET = 300000; // quà lưu niệm (tự chi)

const GENDER_LABEL = { male: "Nam", female: "Nữ", other: "Khác" };
const GEAR_LEVEL_LABEL = { none: "đã có đủ", some: "mua ít", lots: "mua nhiều" };

/* =========================================================
   ẢNH RIÊNG TỪNG MỤC – file trên Wikimedia Commons (giấy phép mở)
   [tên file, ghi chú nếu ảnh chụp khu vực gần đó]
   Mục nào không có ở đây sẽ hiện nút xem video TikTok thay ảnh.
   ========================================================= */
const MEDIA = {
  helio: ["Helio Center, Da Nang (49373528603).jpg", "Khu Helio, nơi họp chợ đêm"],
  mykhe: ["My_Khe_Beach_2.jpg"],
  dragon: ["Dragon_Bridge_at_night_1.jpg"],
  sontra: ["Lady_Buddha_Da_Nang_5.jpg", "Tượng Quan Âm chùa Linh Ứng"],
  marble: ["Non_Nuoc_Pagoda_Da_Nang_1.jpg", "Chùa trên núi Thủy Sơn"],
  bana: ["Da_Nang_Golden_Bridge,_Sun_World_Ba_Na_Hills.jpg"],
  cham: ["Museum_of_Cham_Sculpture.jpg"],
  loveb: ["Love_Lock_Bridge_Da_Nang_05.19.jpg"],
  asiapark: ["Sun_World_Asia_Park,_Da_Nang_(49373484238).jpg"],
  conga: ["Da_Nang_Cathedral.jpg"],
  muinghe: ["Sunrise_in_Da_Nang.jpg", "Bình minh ở Sơn Trà"],
  obama: ["Son_Tra.jpg", "Mũi Bắc Sơn Trà, gần bãi đá Obama"],
  tiensa: ["Ban_dao_Son_Tra.jpg", "Khu Tiên Sa, Sơn Trà"],
  songhan: ["Han_River_Bridge_-_Danang,_Vietnam_-_DSC02125.JPG"],
  miquang: ["Mi_Quang_1A_Danang.jpg", "Mì Quảng 1A, Đà Nẵng"],
  bunmam: ["Bún_mắm_thịt_heo_luộc_ở_Đà_Nẵng.jpg"],
  banhtrang: ["Bánh_tráng_cuốn_thịt_heo.jpg"],
  banhxeo: ["Bánh_xèo.jpg"],
  comga: ["Cơm_gà_Tam_Kỳ,_Quảng_Nam.JPG", "Cơm gà xứ Quảng"],
  haisan: ["Live_seafood_tanks_in_Danang.jpg", "Bể hải sản tươi ở nhà hàng Đà Nẵng"],
  bunchaca: ["Bún_chả_cá,_tháng_8_năm_2018.JPG"],
  banhmi: ["Bánh_mì.jpg"],
  chelien: ["Chè_bà_ba.jpg", "Ảnh minh họa món chè"],
  cafe: ["Vietnamese_iced_coffee_-_Jan_31,_2018.jpg"],
  stay_budget: ["Day_khach_san_son_tra_da_nang.jpg", "Dãy khách sạn ở Sơn Trà"],
  stay_mid: ["Day_khach_san_quan_son_tra.jpg", "Khách sạn quận Sơn Trà"],
  stay_high: ["My_Khe_Beach_Danang_Coastline.jpg", "Khách sạn view biển Mỹ Khê"],
  airport: ["Da_Nang_International_Airport_(domestic_terminal).jpg"],
  plane: ["Vietnam_Airlines_Airbus_A321neo_VN-A512_Da_Nang_2023_(02).jpg"],
  hanmarket: ["Han_Market_Da_Nang.JPG", "Chợ Hàn"],
  // bike: chưa có ảnh riêng → hiện video TikTok
};

/* Từ khoá tìm video TikTok cho từng mục (mặc định: tên + Đà Nẵng) */
/* Video TikTok review cụ thể của người đã đi (tra cứu 12/2026). Mục không có ở đây sẽ mở trang tìm kiếm TikTok. */
const TIKTOK_VIDEO = {
  thantai: "https://www.tiktok.com/@hanigotravel/video/7516914311973948690",
  miquang: "https://www.tiktok.com/@tuandidau/video/7258615654461328646",
  chodemst: "https://www.tiktok.com/@rbedz/video/7332325201671097606",
  helio: "https://www.tiktok.com/@visit_danang_viet/video/7416153666849164587",
  ghenhbang: "https://www.tiktok.com/@tadicungnguoi/video/7493776447358700818",
  mikazuki: "https://www.tiktok.com/@tuandidau/video/7395162692782263559",
  kembo: "https://www.tiktok.com/@reviewdanang4343/video/7502101736778124551",
  rooftop: "https://www.tiktok.com/@nicherryy/video/7367302542092471559",
  dongdinh: "https://www.tiktok.com/@nanhor_/video/7455142329653988616",
  asiapark: "https://www.tiktok.com/@checkin_danang/video/7480568575778901255",
  bike: "https://www.tiktok.com/@thuexemaydanang43hovy/video/7515807185083862290",
  bus: "https://www.tiktok.com/@tandanadi/video/7506454980040117511",
};

const TIKTOK_Q = {
  muinghe: "Mũi Nghê Sơn Trà bình minh",
  obama: "bãi đá Obama Sơn Trà",
  tiensa: "hải đăng Tiên Sa Đà Nẵng",
  chelien: "chè Liên Đà Nẵng",
  banhmi: "bánh mì Bà Lan Đà Nẵng",
  haisan: "ăn hải sản Đà Nẵng giá rẻ",
  cafe: "cafe view biển Đà Nẵng",
  rooftop: "rooftop bar Đà Nẵng",
  bike: "thuê xe máy Đà Nẵng kinh nghiệm",
  bus: "xe giường nằm Hà Nội Đà Nẵng review",
  stay_budget: "khách sạn giá rẻ gần biển Mỹ Khê",
  stay_mid: "khách sạn 3 sao Mỹ Khê Đà Nẵng",
  stay_high: "khách sạn view biển Đà Nẵng",
};

const budgetData = { TRIP, CARRIERS, PEAK_MONTHS, planeFare, TRAVEL_OPTIONS, FIXED_COSTS, TRANSPORT_OPTIONS, STAY_TIERS, CATALOG, CAT_LABEL, CONTINGENCY_RATE, GEAR, GEAR_LEVEL_LABEL, SHOPPING_BUDGET };
if (typeof module !== "undefined") module.exports = budgetData;
