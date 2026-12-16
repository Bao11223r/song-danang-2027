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

/* Đi lại trong Đà Nẵng: mức thuê xe tham khảo cho 3 ngày, chia theo số ngày cần thuê.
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
  { id: "danangmuseum", cat: "place", emoji: "🏛️", name: "Bảo tàng Đà Nẵng", price: 50000, unit: "vé phổ thông",
    desc: "Ghé tòa nhà bên sông Hàn để xem ảnh, hiện vật và những câu chuyện về đời sống thành phố qua các thời kỳ. Hợp để đi chậm cùng nhóm vào một buổi mưa.",
    area: "Bạch Đằng · Hải Châu", best: "Dành một buổi sáng hoặc chiều, rồi đi bộ ra bờ sông Hàn.", near: ["songhan", "conga"],
    src: "Cổng du lịch Đà Nẵng", sourceUrl: "https://danangfantasticity.com/en/discovery/the-da-nang-museum" },
  { id: "finearts", cat: "place", emoji: "🎨", name: "Bảo tàng Mỹ thuật Đà Nẵng", price: 20000, unit: "vé phổ thông",
    desc: "Xem tranh sơn mài, lụa, điêu khắc và các bộ sưu tập mỹ thuật dân gian miền Trung. Mỗi người trong nhóm có thể chọn một tác phẩm rồi kể vì sao mình thích.",
    area: "Lê Duẩn · trung tâm", best: "Ghé lúc trời mưa hoặc khi cả nhóm muốn nghỉ một nhịp trong nhà.", near: ["danangmuseum", "conga"],
    src: "Cổng du lịch Đà Nẵng", sourceUrl: "https://danangfantasticity.com/en/danang-fine-arts-museum" },
  { id: "hoangsa", cat: "place", emoji: "🗺️", name: "Nhà trưng bày Hoàng Sa", price: 0, unit: "miễn phí",
    desc: "Xem bản đồ, tư liệu và hiện vật về Hoàng Sa, sau đó dành thời gian đi dọc đường ven biển. Một điểm trong nhà dễ ghép với chuyến đi Sơn Trà.",
    area: "Hoàng Sa · Sơn Trà", best: "Xếp vào buổi sáng hoặc đầu buổi chiều và kiểm tra giờ mở cửa trước khi đi.", near: ["sontra", "stmarina"],
    src: "Cổng du lịch Đà Nẵng", sourceUrl: "https://danangfantasticity.com/en/history/the-museum-of-the-paracel-islands" },
  { id: "suoiluong", cat: "place", emoji: "🌳", name: "Khu sinh thái Suối Lương", price: 80000, unit: "vé tham khảo",
    desc: "Đổi tiếng xe thành tiếng nước chảy. Điểm dừng ở chân Hải Vân có suối và không gian rợp bóng, phù hợp cho một buổi ngồi chơi cùng bạn bè.",
    area: "Chân đèo Hải Vân", best: "Chọn ngày khô ráo, ghé ban ngày và hỏi khu sinh thái trước về dịch vụ đang mở.", near: ["haivan", "namo"],
    src: "Cổng du lịch Đà Nẵng", sourceUrl: "https://danangfantasticity.com/en/cung-kham-pha/khu-sinh-thai-suoi-luong-hai-van-park" },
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
  { id: "dongdinh", cat: "place", emoji: "🌿", name: "Bảo tàng Đồng Đình (Sơn Trà)", price: 35000, unit: "vé",
    desc: "Bảo tàng nhỏ giữa rừng Sơn Trà, kiến trúc nhà rường, nhiều góc chụp ảnh đẹp.",
    src: "danangfantasticity.com", wiki: ["vi:Bảo tàng Đồng Đình"] },
  { id: "mikazuki", cat: "place", emoji: "🌊", name: "Công viên nước Mikazuki 365", price: 456000, weekdayPrice: 428000, unit: "vé người lớn",
    desc: "Công viên nước trong nhà kiểu Nhật, có onsen. Vé người lớn 428k ngày thường, 456k thứ 7 và Chủ nhật.",
    src: "mia.vn (bảng giá 2026)", wiki: ["en:Mikazuki Water Park 365"] },

  { id: "sontranight", cat: "place", emoji: "🌃", name: "Chạy xe lên Sơn Trà ngắm thành phố về đêm", price: 0, unit: "miễn phí",
    desc: "Từ khoảng 18h giới trẻ chạy xe lên đường chùa Linh Ứng, lưng chừng Bàn Cờ ngắm Đà Nẵng lên đèn. Đường dốc, nhiều cua, có đoạn cấm xe tay ga: nên đi xe số, đi theo nhóm, chạy chậm và về trước khuya.",
    tip: "Dừng ở các khúc cua có bãi đỗ rộng, chụp cả nhóm với nền thành phố lấp lánh phía sau.",
    src: "tienphong.vn, vinwonders.com", wiki: ["en:Sơn Trà Mountain", "vi:Bán đảo Sơn Trà"], q: "Son Tra Peninsula night Da Nang" },
  { id: "banco", cat: "place", emoji: "♟️", name: "Đỉnh Bàn Cờ (Sơn Trà)", price: 0, unit: "miễn phí",
    desc: "Điểm cao nhất bán đảo, nhìn trọn Đà Nẵng, đèo Hải Vân, Ngũ Hành Sơn. Thường mở 7:30–19:00, đoạn cuối leo bậc đá. Dốc rất đứng nên đi xe số, kiểm tra phanh trước.",
    src: "vietnambooking.com, nomadotravel.app", wiki: ["en:Sơn Trà Mountain"], q: "Ban Co peak Son Tra" },
  { id: "haivan", cat: "place", emoji: "🏯", name: "Đèo Hải Vân & Hải Vân Quan", price: 70000, unit: "vé Hải Vân Quan",
    desc: "Cung đèo ven biển đẹp bậc nhất Việt Nam, cách trung tâm ~20km. Di tích Hải Vân Quan trên đỉnh thu phí 70k/người từ 2/6/2026. Đường đèo nhiều xe tải, sương mù: chỉ đi khi trời quang, chạy chậm.",
    src: "tuoitre.vn, baovanhoa.vn, danangfantasticity.com", wiki: ["en:Hải Vân Pass", "vi:Đèo Hải Vân"], q: "Hai Van Pass" },
  { id: "namo", cat: "place", emoji: "🪸", name: "Rạn Nam Ô & làng chài Nam Ô", price: 0, unit: "miễn phí",
    desc: "Bãi đá hoang sơ chân đèo Hải Vân, làng nghề nước mắm trăm năm. Rêu xanh phủ đá chỉ có khoảng tháng 2–4, tháng 6 vẫn đẹp lúc bình minh và ăn gỏi cá ngay tại làng. Có đoạn cắm biển cấm tắm biển: chỉ dạo, chụp ảnh, không xuống tắm.",
    tip: "Đứng trên các phiến đá phẳng, chụp ngược về phía đèo Hải Vân lúc sáng sớm.",
    src: "vinwonders.com, sunparadiseland.com", wiki: ["vi:Nam Ô"], q: "Nam O beach Da Nang" },
  { id: "hoaphuthanh", cat: "place", emoji: "🛶", name: "Trượt thác Hòa Phú Thành", price: 450000, unit: "khách (vé cổng + trượt thác)",
    desc: "Cách trung tâm ~30km. Vé vào cổng tham quan 150k/khách. Vé vào cổng tham quan + trượt thác 450k/khách, trượt khoảng 45–60 phút. Mùa khô tháng 3–9 là đẹp nhất, nhớ mang đồ thay.",
    src: "ảnh bảng giá @danangdidaudo (TikTok), hoiandaytrip.com", wiki: ["vi:Hòa Phú"], q: "Hoa Phu Thanh rafting" },
  { id: "art3d", cat: "place", emoji: "🖼️", name: "Bảo tàng tranh 3D Art in Paradise", price: 140000, unit: "vé người lớn",
    desc: "Lô C2-10 Trần Nhân Tông, Sơn Trà. 130 bức tranh 3D trên 2 tầng, được chạm và tạo dáng thoải mái. Mở 8:30–18:00 hằng ngày, vé người lớn 140k. Hợp buổi trưa nắng hoặc trời mưa.",
    src: "TikTok @3dart_in_paradise_danang (giờ mở cửa), vietnamairlines.com, vinpearl.com (giá vé)", wiki: ["en:Art in Paradise"], q: "Art in Paradise Da Nang 3D museum" },
  { id: "cruise", cat: "place", emoji: "🛳️", name: "Du thuyền sông Hàn về đêm", price: 150000, unit: "vé (không ăn tối)",
    desc: "Khoảng 45 phút qua 4 cây cầu (sông Hàn, Rồng, Trần Thị Lý, Thuận Phước), có múa Chăm. Chuyến 18h–21h. Đi tối thứ 6, 7, CN để xem Cầu Rồng phun lửa lúc 21h.",
    src: "vinwonders.com, marriott activities; ảnh: Quint Dg Media", wiki: ["en:Hàn River (Vietnam)"], q: "Han River cruise Da Nang night" },
  { id: "chohan", cat: "place", emoji: "🛍️", name: "Chợ Hàn", price: 0, unit: "miễn phí",
    desc: "Chợ lâu đời ngay trung tâm, 119 Trần Phú. Tầng trệt bán đặc sản khô, mắm, tầng 2 quần áo, đồ đi biển giá rẻ. Hỏi giá vài sạp trước khi mua.",
    src: "danangfantasticity.com", wiki: ["en:Hàn Market", "vi:Chợ Hàn"], q: "Han Market Da Nang" },
  { id: "chocon", cat: "place", emoji: "🍢", name: "Chợ Cồn – thiên đường ăn vặt", price: 50000, unit: "người",
    desc: "Chợ lớn nhất Đà Nẵng, khu ăn vặt trong chợ có bánh bèo, ốc, bánh tráng cuốn, chè. Mỗi món 10k–30k, ăn no khoảng 50k.",
    src: "vinwonders.com, momo.vn", wiki: ["vi:Chợ Cồn"], q: "Con Market Da Nang" },
  { id: "nguhanhvillage", cat: "place", emoji: "🗿", name: "Làng đá mỹ nghệ Non Nước", price: 0, unit: "miễn phí",
    desc: "Làng nghề điêu khắc đá dưới chân Ngũ Hành Sơn, ghé luôn sau khi leo núi. Xem thợ tạc tượng, mua đồ đá nhỏ làm quà.",
    src: "danangfantasticity.com", wiki: ["en:Marble Mountains (Vietnam)"], q: "Non Nuoc stone carving village" },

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

  { id: "stmarina", cat: "photo", emoji: "🏛️", name: "Sơn Trà Marina – \"Santorini\" Đà Nẵng", price: 0, unit: "miễn phí vào",
    desc: "Bến du thuyền kiến trúc trắng xanh kiểu Hy Lạp ở chân Sơn Trà, nhìn thẳng về thành phố. Vào chụp miễn phí, mở khoảng 7:00–22:00, đẹp nhất lúc hoàng hôn.",
    tip: "Đứng trên bậc thang trắng, cả nhóm mặc đồ trắng/xanh dương để hợp màu tường.",
    src: "hoiandaytrip.com, danangfantasticity.com", wiki: ["en:Sơn Trà Peninsula"], q: "Son Tra Marina" },
  { id: "tranthily", cat: "photo", emoji: "⛵", name: "Cầu Trần Thị Lý", price: 0, unit: "miễn phí",
    desc: "Cầu dây văng hình cánh buồm, cách Cầu Rồng ~1km, có lối đi bộ. Lên đèn đổi màu rất đẹp.",
    tip: "Chụp từ bờ sông phía Bạch Đằng lúc 19h để thấy cả Cầu Rồng và cầu Trần Thị Lý.",
    src: "baodanang.vn", wiki: ["en:Trần Thị Lý Bridge", "vi:Cầu Trần Thị Lý"], q: "Tran Thi Ly Bridge" },
  { id: "thuanphuoc", cat: "photo", emoji: "🌉", name: "Cầu Thuận Phước", price: 0, unit: "miễn phí",
    desc: "Cầu treo dài nhất Việt Nam nối ra cửa biển, chạy xe qua lúc hoàng hôn rất đã.",
    tip: "Dừng ở chân cầu phía Sơn Trà, chụp góc thấp lấy cả hai trụ tháp.",
    src: "danangfantasticity.com", wiki: ["en:Thuận Phước Bridge", "vi:Cầu Thuận Phước"], q: "Thuan Phuoc Bridge" },
  { id: "baibut", cat: "photo", emoji: "🙏", name: "Bãi Bụt & tượng Quan Âm Linh Ứng", price: 0, unit: "miễn phí",
    desc: "Tượng Quan Âm cao 67m nhìn ra biển, nhìn được cả vịnh Đà Nẵng. Ăn mặc lịch sự khi vào chùa.",
    tip: "Chụp từ sân dưới, để tượng và biển cùng trong khung hình.",
    src: "danangfantasticity.com", wiki: ["en:Linh Ứng Pagoda", "vi:Chùa Linh Ứng (Bãi Bụt)"], q: "Lady Buddha Da Nang" },
  { id: "phamvandong", cat: "photo", emoji: "🌄", name: "Biển Phạm Văn Đồng đón bình minh", price: 0, unit: "miễn phí",
    desc: "Đoạn biển đông dân địa phương tắm sáng, mặt trời mọc khoảng 5:15 mùa hè. Có thuyền thúng ngư dân để chụp.",
    tip: "Cả nhóm nhảy lên cùng lúc khi mặt trời vừa nhô, chụp chế độ liên tiếp.",
    src: "vietnamtourism.com", wiki: ["en:Phạm Văn Đồng Beach"], q: "Pham Van Dong beach Da Nang sunrise" },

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
  { id: "goica", cat: "food", emoji: "🐟", name: "Gỏi cá Nam Ô", price: 80000, unit: "suất",
    desc: "\"Sashimi\" kiểu Việt: cá trích tái chanh, áo thính, cuốn lá rừng. Quán Bà Mỳ, Bà Hiền khoảng 80k–150k/suất. Không quen ăn tái thì gọi gỏi khô.",
    src: "vinpearl.com, danangfantasticity.com", wiki: ["vi:Gỏi cá"], q: "goi ca Nam O" },
  { id: "bethui", cat: "food", emoji: "🥩", name: "Bê thui Cầu Mống", price: 100000, unit: "người (ăn nhóm)",
    desc: "Bê thui da giòn cuốn bánh tráng, chấm mắm cái. Một phần 150k–400k, đi nhóm chia ra khoảng 100k/người.",
    src: "vinpearl.com, vinwonders.com", wiki: ["vi:Bê thui Cầu Mống"], q: "be thui Cau Mong" },
  { id: "banhcanh", cat: "food", emoji: "🍲", name: "Bánh canh ruộng", price: 30000, unit: "tô",
    desc: "Sợi bánh canh dai, cá lóc, chả cá, nước sệt ngọt thanh. 20k–35k/tô, quán 20 Hà Thị Thân rất đông.",
    src: "vinpearl.com", wiki: ["en:Bánh canh", "vi:Bánh canh"], q: "banh canh Da Nang" },
  { id: "banhbeo", cat: "food", emoji: "🥟", name: "Bánh bèo, bánh nậm, bánh lọc", price: 35000, unit: "phần",
    desc: "Đồ ăn vặt xứ Quảng, 5k–7k một chén, gọi mỗi thứ vài chén ăn chung.",
    src: "vietnamairlines.com", wiki: ["en:Bánh bèo", "vi:Bánh bèo"], q: "banh beo Vietnam" },
  { id: "oc", cat: "food", emoji: "🐚", name: "Ốc hút & ốc các loại", price: 60000, unit: "người",
    desc: "Đĩa ốc từ khoảng 20k, ngồi vỉa hè buổi tối. Khu Hoàng Văn Thụ, đường 2/9 nhiều quán.",
    src: "momo.vn", wiki: ["en:Sea snail"], q: "oc Da Nang" },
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
  { id: "marinacafe", cat: "drink", emoji: "🧉", name: "Cà phê ở Sơn Trà Marina", price: 70000, unit: "ly (ước tính)",
    desc: "Ngồi quán trong khu Marina nhìn ra vịnh và thành phố. Đồ uống mức quán view (Sóng ước tính 50k–100k/ly, xem menu tại chỗ).",
    src: "trip.com, rexby.com (mức giá $$)", wiki: ["en:Sơn Trà Peninsula"], q: "Son Tra Marina cafe" },
  { id: "xoaxoa", cat: "drink", emoji: "🍮", name: "Chè xoa xoa hạt lựu", price: 15000, unit: "ly",
    desc: "Chè đặc trưng Đà Nẵng: rau câu, hạt lựu, nước cốt dừa, mát lạnh ngày hè. Bán nhiều ở chợ Cồn, chợ Hàn (giá Sóng ước tính).",
    src: "znews.vn", wiki: ["en:Chè", "vi:Chè"], q: "che xoa xoa hat luu" },
  { id: "nuocdua", cat: "drink", emoji: "🥥", name: "Dừa tươi bên biển", price: 25000, unit: "trái (ước tính)",
    desc: "Uống dừa ngồi ghế bãi biển Mỹ Khê buổi chiều. Hỏi giá trước khi gọi.",
    src: "tổng hợp review", wiki: ["en:Coconut water"], q: "coconut water Vietnam" },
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
const wikimediaCredit = (file, author, license) => ({
  url: "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(file.replaceAll(" ", "_")),
  label: `${author} · ${license} · ảnh thu nhỏ`,
});
const MEDIA = {
  dongdinh: ["media/places/song-wiki-dongdinh.webp", "Nhà rường ở Bảo tàng Đồng Đình",
    wikimediaCredit("Bảo tàng Đồng Đình, núi Sơn Trà, Đà Nẵng.jpeg", "Linhcandng", "CC BY-SA 3.0")],
  finearts: ["media/places/song-wiki-finearts.webp", "Bảo tàng Mỹ thuật Đà Nẵng",
    wikimediaCredit("Bảo tàng Mỹ thuật Đà Nẵng.jpeg", "Linhcandng", "CC BY-SA 3.0")],
  hoangsa: ["media/places/song-wiki-hoangsa.webp", "Nhà trưng bày Hoàng Sa",
    wikimediaCredit("Hoang Sa Exhibition House, Da Nang.jpeg", "Linhcandng", "CC BY-SA 3.0")],
  helio: ["Helio Center, Da Nang (49373528603).jpg", "Khu Helio, nơi họp chợ đêm"],
  haivan: ["Hai_Van_Pass_ocean_view.jpg"],
  sontranight: ["media/places/sontranight.jpg", "Đà Nẵng về đêm nhìn từ Sơn Trà"],
  banco: ["media/places/banco.jpg", "Tượng ông tiên và bàn cờ trên đỉnh Bàn Cờ"],
  namo: ["media/places/namo.jpg", "Bãi đá Nam Ô"],
  hoaphuthanh: ["media/places/hoaphuthanh.jpg", "Trượt thác Hòa Phú Thành"],
  art3d: ["media/places/art3d.jpg", "Tranh 3D voi rừng ở Art in Paradise"],
  cruise: ["media/places/cruise.jpg", "Du thuyền trên sông Hàn và Cầu Rồng về đêm"],
  chohan: ["Han_Market_Da_Nang.JPG", "Chợ Hàn"],
  baibut: ["Lady_Buddha_Da_Nang_5.jpg", "Tượng Quan Âm chùa Linh Ứng"],
  mykhe: ["My_Khe_Beach_2.jpg"],
  dragon: ["Dragon_Bridge_at_night_1.jpg"],
  sontra: ["Lady_Buddha_Da_Nang_5.jpg", "Tượng Quan Âm chùa Linh Ứng"],
  marble: ["Non_Nuoc_Pagoda_Da_Nang_1.jpg", "Chùa trên núi Thủy Sơn"],
  bana: ["Da_Nang_Golden_Bridge,_Sun_World_Ba_Na_Hills.jpg"],
  cham: ["Museum_of_Cham_Sculpture.jpg"],
  loveb: ["Love_Lock_Bridge_Da_Nang_05.19.jpg"],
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
  // Ảnh mục 7–21 do người phát triển gửi (12/2026)
  chocon: ["https://danangfantasticity.com/wp-content/uploads/2024/10/cho-con-thanh-pho-da-nang-1536x864.jpg", "Mặt tiền cổng chính Chợ Cồn Đà Nẵng"],
  nguhanhvillage: ["https://statics.vinpearl.com/lang-da-my-nghe-non-nuoc-01_1636966781.jpg", "Nghệ nhân điêu khắc tại Làng đá mỹ nghệ Non Nước"],
  apec: ["https://img.cnt.traveloka.com/tvlk/blog/2024/10/cong-vien-apec-1.jpg?tr=q-70,c-at_max,w-1000,h-600", "Công viên APEC bên bờ sông Hàn lúc hoàng hôn"],
  stmarina: ["https://danangaztravel.com/wp-content/uploads/2025/12/son-tra-marina.jpeg", "Kiến trúc trắng xanh Địa Trung Hải tại Sơn Trà Marina"],
  tranthily: ["https://upload.wikimedia.org/wikipedia/commons/b/b4/C%E1%BA%A7u_Tr%E1%BA%A7n_Th%E1%BB%8B_L%C3%BD.jpeg", "Cầu Trần Thị Lý nhìn từ mặt đường dẫn"],
  thuanphuoc: ["https://upload.wikimedia.org/wikipedia/commons/f/ff/Thuan_Phuoc_bridge%2CDN_city.jpg", "Cầu Thuận Phước lên đèn lúc chiều tà"],
  phamvandong: ["https://images2.thanhnien.vn/528068263637045248/2025/5/17/h7-17474988696981580383280.jpg", "Bình minh trên bãi biển Phạm Văn Đồng Đà Nẵng"],
  goica: ["https://dulichviet.com.vn/images/bandidau/am-thuc/goi-ca-nam-o-da-nang-du-lich-viet.jpg", "Mẹt gỏi cá Nam Ô kèm bánh tráng và rau rừng"],
  bethui: ["https://statics.vinpearl.com/be-thui-cau-mong-06_1634016495.jpg", "Bê thui Cầu Mống ăn kèm mắm nêm và rau sống"],
  banhcanh: ["https://statics.vinpearl.com/banh-canh-ruong-da-nang-0_1702108926.jpg", "Tô bánh canh ruộng cá nướng Đà Nẵng"],
  banhbeo: ["https://mms.img.susercontent.com/vn-11134259-820l4-mejqefo7864m49@resize_ss1242x600!@crop_w1242_h600_cT", "Mẹt bánh bèo, bánh nậm, bánh lọc Đà Nẵng"],
  oc: ["https://dacsanlamqua.com/wp-content/uploads/2016/04/oc-le-1.jpg", "Ốc hút, ốc gạo xào sả ớt Đà Nẵng"],
  marinacafe: ["https://datviettour.com.vn/uploads/images/tin-tuc-SEO/mien-trung/Da-Nang/danh-thang/quan-cafe-duoc-cac-tour-du-lich-da-nang-san-don.jpg", "Không gian cà phê hướng biển tại Sơn Trà Marina"],
  xoaxoa: ["https://statics.vinpearl.com/che-xoa-xoa-hat-luu-1_1669718123.png", "Ly chè xoa xoa hạt lựu phân tầng nước cốt dừa"],
  nuocdua: ["https://nongsandatviet.com/wp-content/uploads/2024/11/z6011235874876_782dcf630dbc9e857592cd77242cae4c.jpg", "Dừa xiêm tươi gọt vỏ giải khát tại Đà Nẵng"],
  danangmuseum: ["https://media.vov.vn/sites/default/files/styles/large_watermark/public/2025-03/cong_bao_bao_tang_o_duong_tran_phu.jpg", "Mặt tiền Bảo tàng Đà Nẵng với kiến trúc hiện đại và hàng cây xanh phía trước"],
  suoiluong: ["https://suoiluong.com.vn/wp-content/uploads/2022/12/kham-pha-khu-du-lich-sinh-thai-suoi-luong-hai-van-park-619-2.jpg", "Biểu tượng chim Lạc tại cổng vào Khu du lịch sinh thái Suối Lương dưới chân đèo Hải Vân"],
  thantai: ["https://res.klook.com/images/fl_lossy.progressive,q_65/c_fill,w_1295,h_863/w_80,x_15,y_15,g_south_west,l_Klook_water_br_trans_yhcmh3/activities/zywx19josyknpx0mhrzy/V%C3%A9C%C3%B4ngVi%C3%AAnSu%E1%BB%91iKho%C3%A1ngN%C3%B3ngN%C3%BAiTh%E1%BA%A7nT%C3%A0i%C4%90%C3%A0N%E1%BA%B5ng.jpg", "Toàn cảnh khu hồ bơi và công viên nước tại Công viên suối khoáng nóng Núi Thần Tài"],
  chodemst: ["https://images.vietnamtourism.gov.vn/vn//images/2025/thang_4/2304.cho-dem-son-tra-1.jpg", "Cổng chào rực rỡ ánh đèn và không khí nhộn nhịp tại Chợ đêm Sơn Trà Đà Nẵng"],
  mikazuki: ["https://danangfantasticity.com/wp-content/uploads/2023/09/cong-vien-nuoc-mikazuki-365-da-nang-01-1536x1024.jpg", "Không gian hồ tạo sóng và cầu trượt nước trong nhà tại Công viên nước Mikazuki 365"],
  ghenhbang: ["https://statics.vinpearl.com/ghenh-bang-2_1632561384.jpg", "Bãi biển nước xanh trong vắt bên vách đá tự nhiên tại Ghềnh Bàng bán đảo Sơn Trà"],
  kembo: ["https://danangairport.vn/files/media/202411/avocado-ice-cream-a-perfect-dessert-to-beat-the-summer-heat.jpg", "Ly kem bơ Đà Nẵng sánh mịn phủ kem dừa và dừa khô giòn rụm"],
  rooftop: ["https://vietnamnightlife.com/uploads/images/2022/12/1672041033-single_product2-sky36barcoverphoto.jpg", "Không gian rooftop bar trên cao ngắm toàn cảnh biển và bán đảo Sơn Trà lúc hoàng hôn"],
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
  sontranight: "Sơn Trà về đêm ngắm thành phố",
  stmarina: "Sơn Trà Marina",
  marinacafe: "cafe Sơn Trà Marina",
  haivan: "đèo Hải Vân Hải Vân Quan",
  namo: "rạn Nam Ô",
  goica: "gỏi cá Nam Ô",
  bethui: "bê thui Cầu Mống",
  cruise: "du thuyền sông Hàn",
  bike: "thuê xe máy Đà Nẵng kinh nghiệm",
  bus: "xe giường nằm Hà Nội Đà Nẵng review",
  stay_budget: "khách sạn giá rẻ gần biển Mỹ Khê",
  stay_mid: "khách sạn 3 sao Mỹ Khê Đà Nẵng",
  stay_high: "khách sạn view biển Đà Nẵng",
};

const budgetData = { hotelData: typeof HOTEL_DATA === "undefined" ? null : HOTEL_DATA, TRIP, CARRIERS, PEAK_MONTHS, planeFare, TRAVEL_OPTIONS, FIXED_COSTS, TRANSPORT_OPTIONS, STAY_TIERS, CATALOG, CAT_LABEL, CONTINGENCY_RATE, GEAR, GEAR_LEVEL_LABEL, SHOPPING_BUDGET };
if (typeof module !== "undefined") module.exports = budgetData;
