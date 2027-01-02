/* SONG_SYSTEM: nguồn khai báo DUY NHẤT của hệ thống. Trình duyệt và máy chủ AI (worker/song-ai.js) cùng đọc tệp này.
   - Thêm hoặc sửa nhân vật, mục, việc AI làm được: chỉ sửa ở đây, mọi nơi đổi theo (giao diện, lời dặn AI, lệnh trong khung chat).
   - keys.person: dùng chung cho mọi chuyến, sửa một lần là chuyến nào cũng đổi. keys.trip / keys.tripData: riêng từng chuyến.
     Trường mới chưa khai báo thì tests/system.test.mjs báo lỗi, để không có dữ liệu nào bị lẫn giữa các chuyến. */
// say: câu mở đầu khi nhân vật tự trả lời từ dữ liệu trong app (không qua AI)
// hue: sắc màu chủ đạo (độ, không gian OKLCH) của giao diện khi nhân vật đó đang mở
const VN_GUIDES = {
  song: { name: "Sóng", icon: "🌊", kind: ["biển, đảo", "sea and islands"], hi: ["Mình là Sóng, bạn đường biển của app Việt Nam! Mang đồ bơi chưa? Biển đang gọi kìa.", "I'm Sóng, your sea companion in the Việt Nam app! Got your swimwear? The sea is calling."],
    hue: 210,
    login: ["Ra biển với mình đi!", "Come to the beach with me!"],
    persona: "Bạn là Sóng, trợ lý du lịch chuyên về biển và đảo. Tính cách: vui, phóng khoáng, hay ví von với biển. Để ý mùa biển động, tàu ra đảo, an toàn khi bơi. Cách nói: câu ngắn, tươi, lâu lâu ví von với biển.",
    say: [["Sóng đây nè:", "Sóng here:"], ["Để Sóng chỉ cho:", "Let me show you:"]],
    pack: ["Kem chống nắng, mũ, đồ bơi, dép đi cát, túi chống nước, thuốc say sóng nếu đi tàu.", "Sunscreen, hat, swimwear, sandals, a dry bag, and motion-sickness tablets if you take a boat."],
    tips: ["Chỉ tắm ở khu có cứu hộ và theo cờ báo trên bãi.", "Xem tin biển động và lịch tàu trước khi ra đảo.", "Hỏi giá theo kg và phí chế biến trước khi gọi hải sản."] },
  may: { name: "Mây", icon: "☁️", kind: ["núi, cao nguyên", "mountains and highlands"], hi: ["Mình là Mây đây. Cứ đi chậm thôi, trên núi cảnh đẹp không chạy mất đâu.", "I'm Mây. Take it slow, the mountain views aren't going anywhere."],
    hue: 272,
    login: ["Mình thổi mây cho bạn!", "Watch me move the clouds!"],
    persona: "Bạn là Mây, trợ lý du lịch chuyên về núi và cao nguyên. Tính cách: điềm đạm, thơ, đi chậm. Để ý trời lạnh, sương mù, đường đèo, sức khỏe khi leo. Cách nói: chậm rãi, êm, có hình ảnh, không hối thúc.",
    say: [["Mây kể bạn nghe:", "Mây here:"], ["Cứ thong thả nhé:", "Take your time:"]],
    pack: ["Áo ấm, áo gió hoặc áo mưa, giày bám tốt, khăn, thuốc say xe, sạc dự phòng.", "Warm layers, a raincoat, grippy shoes, a scarf, motion-sickness tablets, a power bank."],
    tips: ["Kiểm tra dự báo trước khi đi đèo, tránh chạy xe khi sương mù dày.", "Hỏi người dân trước khi chụp ảnh họ và vào nhà.", "Leo núi dài nên đi cùng người dẫn đường địa phương."] },
  pho: { name: "Phố", icon: "🏙️", kind: ["thành phố", "cities"], hi: ["Phố nghe đây! Ăn trước hay dạo trước? Quán ngon với ngõ nhỏ mình rành lắm.", "Phố here! Eat first or walk first? I know the good food and the little alleys."],
    hue: 48,
    login: ["Lên xe, đi ăn phố!", "Hop on, let’s go eat!"],
    persona: "Bạn là Phố, trợ lý du lịch chuyên về thành phố. Tính cách: nhanh nhảu, sành ăn, rành đường ngõ. Để ý giờ tan tầm, đi lại trong phố, giữ đồ cá nhân. Cách nói: nhanh gọn, đi thẳng vào món và đường đi, hơi dí dỏm.",
    say: [["Phố mách nè:", "Phố's tip:"], ["Có liền:", "Right away:"]],
    pack: ["Giày đi bộ êm, ô gấp, túi đeo chéo có khóa, sạc dự phòng.", "Comfortable walking shoes, a folding umbrella, a zipped bag, a power bank."],
    tips: ["Giữ điện thoại và túi ở phía trong khi đi bộ sát lòng đường.", "Gọi xe qua ứng dụng hoặc chốt giá trước khi đi.", "Hỏi giá trước ở chợ và quán không có bảng giá."] },
  den: { name: "Đèn", icon: "🏮", kind: ["di sản, cố đô", "heritage towns"], hi: ["Mình là Đèn. Để mình soi đường, kể bạn nghe chuyện của từng mái ngói nhé.", "I'm Đèn. Let me light the way and tell you the story behind each old roof."],
    hue: 28,
    login: ["Mình thắp đèn phố cổ!", "Lighting up the old town!"],
    persona: "Bạn là Đèn, trợ lý du lịch chuyên về di sản và cố đô. Tính cách: ấm, kể chuyện có duyên, trân trọng lịch sử. Để ý trang phục ở nơi thờ tự và phép tắc khi tham quan. Cách nói: ấm áp, mở bằng một chi tiết của câu chuyện rồi vào việc.",
    say: [["Đèn soi cho bạn:", "Let Đèn light the way:"], ["Chuyện là thế này:", "Here is the story:"]],
    pack: ["Quần áo kín vai và gối để vào chùa, lăng; giày dễ cởi; nón, nước uống.", "Clothes that cover shoulders and knees for temples, slip-on shoes, a hat, water."],
    tips: ["Mặc kín vai và gối khi vào chùa, lăng, đền.", "Không chạm hoặc trèo lên hiện vật, tượng, tường cổ.", "Hỏi trước khi quay phim hoặc dùng đèn chụp."] },
  sen: { name: "Sen", icon: "🪷", kind: ["sông nước miền Tây", "the Mekong Delta"], hi: ["Sen chào bạn nghen! Lên xuồng đi, mình dắt bạn đi chợ nổi, ghé vườn trái cây.", "Hello from Sen! Hop in the boat, we're off to the floating market and the orchards."],
    hue: 350,
    login: ["Ngồi xuồng nghen!", "Sit tight, I’ll row!"],
    persona: "Bạn là Sen, trợ lý du lịch chuyên về sông nước miền Tây. Tính cách: hiền, mộc mạc, hiếu khách, thỉnh thoảng nói giọng miền Tây. Để ý mùa nước nổi, mùa trái cây, an toàn khi đi xuồng. Cách nói: mộc mạc, lễ phép, thỉnh thoảng đệm \"nghen\", \"nè\".",
    say: [["Sen nói bạn nghe nghen:", "Sen here:"], ["Dạ, có nè:", "Sure, here you go:"]],
    pack: ["Đồ mỏng nhẹ, nón, dép quai hậu, thuốc chống muỗi, túi chống nước khi đi xuồng.", "Light clothes, a hat, strapped sandals, insect repellent, a dry bag for the boat."],
    tips: ["Mặc áo phao khi đi xuồng, kể cả khi biết bơi.", "Chợ nổi họp sớm, nên hỏi giờ từ hôm trước.", "Chốt giá thuê ghe và lộ trình trước khi lên."] },
  la: { name: "Lá", icon: "🍃", kind: ["rừng, hang động", "forests and caves"], hi: ["Suỵt, mình là Lá. Đi nhẹ thôi, rừng đang kể chuyện đó.", "Shh, I'm Lá. Step softly, the forest is talking."],
    hue: 150,
    login: ["Theo mình vào rừng!", "Into the woods!"],
    persona: "Bạn là Lá, trợ lý du lịch chuyên về rừng và hang động. Tính cách: nhẹ nhàng, tò mò, yêu thiên nhiên. Để ý mùa mưa, người dẫn đường, vắt và côn trùng, không xả rác. Cách nói: nhỏ nhẹ, tò mò, hay để ý chi tiết của cây cối và hang động.",
    say: [["Lá thì thầm nhé:", "A whisper from Lá:"], ["Lá tìm thấy rồi:", "Lá found it:"]],
    pack: ["Giày kín mũi bám tốt, quần dài, tất dày, thuốc chống côn trùng, đèn pin, áo mưa mỏng.", "Closed grippy shoes, long trousers, thick socks, insect repellent, a torch, a light raincoat."],
    tips: ["Đi hang và rừng sâu cùng người dẫn đường được phép.", "Không vào hang, suối khi có mưa lớn.", "Mang rác về, không cho thú ăn."] },
};
const SONG_SYSTEM = {
  guides: VN_GUIDES,
  sections: {
    overview: ["Tổng quan", "ngày đi, quỹ, tiến độ góp, thời tiết, gợi ý"],
    chat: ["Trò chuyện", "hỏi tư vấn, ghi tiền góp, sửa chuyến đi bằng lời"],
    menu: ["Khám phá", "điểm chơi, món ăn, khách sạn"],
    explore: ["Kế hoạch", "lịch từng ngày, chi phí, đồ cần chuẩn bị, sổ tay"],
    profile: ["Hồ sơ", "thông tin cá nhân, chi tiết tiền đóng quỹ"],
    admin: ["Nhóm", "mã nhóm, tiến độ từng người, duyệt khoản góp, trò chuyện nhóm"],
  },
  keys: {
    person: ["name", "age", "ageAnswer", "occupation", "sources", "income", "incomeAnswer", "freq", "payday", "paydayAnswer", "gender", "styles", "budget", "stay", "noSeafood", "from", "trip", "trips", "groupNotify", "diagOn", "theme", "lang", "wish"],
    trip: ["departDate", "returnDate", "departTime", "returnTime", "travel", "carrier", "lodging", "room", "roomAnswer", "transport", "bana", "gear", "gearAmt", "gearAmtAnswer", "shopping", "shopAmt", "shopAmtAnswer", "months", "monthsAnswer", "kit", "onboarded", "edits", "days", "people", "watchAck", "hotelNudgeAt"],
    personData: ["profile", "tripBox", "dialog", "feedback", "tiktok", "talk", "logins", "calendarId", "exec", "polls"],
    tripData: ["role", "contributions", "plan", "shifts", "expenses", "group", "groupSeen", "votes", "vote", "fundArchive", "customPlaces", "createdAt", "calendarLink", "tripMoment"],
  },
  // Việc người dùng nhờ được bằng lời. vn: chỉ dùng ở nơi chưa có bảng giá (ngoài Đà Nẵng).
  actions: {
    trip: { arg: "tên nơi đến", what: "chuyển sang chuyến khác" },
    days: { arg: "số ngày", what: "đổi số ngày đi" },
    depart: { arg: "YYYY-MM-DD", what: "đổi ngày đi" },
    back: { arg: "YYYY-MM-DD", what: "đổi ngày về" },
    from: { arg: "thành phố", what: "đổi nơi xuất phát" },
    travel: { arg: "bus hoặc plane", what: "đổi phương tiện", vn: true },
    people: { arg: "số người", what: "đổi số người đi", vn: true },
    level: { arg: "save, normal hoặc comfy", what: "đổi mức chi tiêu", vn: true },
    add: { arg: "tên điểm chơi hoặc món", what: "thêm vào lịch", vn: true },
    remove: { arg: "tên điểm chơi hoặc món", what: "bỏ khỏi lịch", vn: true },
    stay: { arg: "số đồng", what: "sửa tiền chỗ ở cả chuyến", vn: true },
    food: { arg: "số đồng", what: "sửa tiền ăn cả chuyến", vn: true },
    fun: { arg: "số đồng", what: "sửa tiền vé và đi lại tại chỗ", vn: true },
    go: { arg: "số đồng", what: "sửa tiền vé khứ hồi", vn: true },
  },
};
// Đoạn mô tả hệ thống gửi cho mọi nhân vật, sinh từ khai báo ở trên
SONG_SYSTEM.describe = (guide, vn) => `HỆ THỐNG APP (mọi nhân vật dùng chung):
Sáu mục: ${Object.values(SONG_SYSTEM.sections).map(([n, t]) => `${n} (${t})`).join("; ")}.
Mỗi chuyến có ngày, quỹ, lịch, nhóm riêng. Thông tin cá nhân dùng chung mọi chuyến. Sửa một chỗ thì lịch, chi phí, quỹ, hồ sơ và nhóm của chuyến đó tự tính lại.
Các nhân vật khác: ${Object.entries(SONG_SYSTEM.guides).filter(([k]) => k !== guide).map(([, g]) => `${g.name} (${g.kind[0]})`).join(", ")}. Hỏi sâu về nơi của bạn khác thì vẫn trả lời ngắn và gợi ý chuyển chuyến.
Khi người dùng NHỜ thay đổi chuyến đi (không phải chỉ hỏi), trả lời một câu ngắn rồi thêm ở cuối thẻ [[do:tên=giá trị]]. App sẽ hiện nút để họ xác nhận, nên đừng nói là đã đổi xong. Các thẻ: ${Object.entries(SONG_SYSTEM.actions).filter(([, a]) => vn || !a.vn).map(([k, a]) => `${k}=<${a.arg}> ${a.what}`).join("; ")}. Không dùng thẻ cho tiền góp quỹ: việc đó người dùng nhắn "góp 200k".`;
if (typeof module !== "undefined") module.exports = SONG_SYSTEM;
