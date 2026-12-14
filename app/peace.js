/* Sóng giảng hòa trong chat nhóm.
   - Nhận biết lời lẽ thô tục hoặc gay gắt (chửi thề, xúc phạm, quát tháo, viết hoa, nhiều dấu chấm than).
   - Khi có căng thẳng: Sóng nhắn vào nhóm một lời hòa giải (ghép từ nhiều câu mở đầu, ca dao tục ngữ, lời khuyên và câu kết
     nên có hàng nghìn cách nói khác nhau), và nhắn riêng cho người đang nóng nhất.
   - Từ ngữ thô tục được che bớt khi hiển thị. */
const Peace = (() => {
  // Từ nặng (đã bỏ dấu): chửi thề, xúc phạm. Ghép theo ranh giới từ để không bắt nhầm.
  const HARSH = ["dm", "dmm", "dcm", "dkm", "dit me", "djt", "deo me", "deo can", "dech", "vcl", "vkl", "vl", "vcc", "cc", "cl", "clm", "loz", "cut di", "cut xeo", "cut ngay",
    "do cho", "oc cho", "thang cho", "con cho", "chet di", "chet me", "me may", "bo may", "may tao", "tao may", "khon nan", "mat day", "vo hoc", "mat nao", "nao ca vang",
    "ngu nhu", "ngu vl", "do ngu", "thang ngu", "con ngu", "im mom", "cam mom", "cam mieng", "im di", "xeo di", "bien di", "ranh con", "do khung", "do dien", "thang dien", "con dien",
    "do te", "do hen", "hen ha", "rac ruoi", "do rac", "vo dung", "an hai", "lua dao", "do lua dao", "an cap", "do an cap", "ghet may", "fuck", "shit", "stupid", "idiot"];
  const MILD = ["buc minh", "buc qua", "tuc qua", "tuc dien", "phien qua", "vo ly", "kho chiu", "chan may", "chan ong", "chan ba", "thoi di", "dung co", "noi lam gi", "khong can", "ke may", "ke tao", "keo kiet", "ich ky", "an quyt", "khong tra", "lat long", "xao tra", "lao toet", "dien a", "dien ha", "bi dien", "ngu a", "ngu ha", "lam nhu"];
  const N = (s) => " " + normalized(String(s || "")).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ") + " ";
  const hasWord = (t, w) => t.includes(" " + w + " ");
  // Điểm "nóng" của một câu: 0 bình thường, 1–2 hơi gắt, 3+ gay gắt
  function heat(text) {
    const raw = String(text || ""), t = N(raw);
    let h = 0;
    for (const w of HARSH) if (hasWord(t, w)) h += 3;
    for (const w of MILD) if (hasWord(t, w)) h += 1;
    const letters = raw.replace(/[^A-Za-zÀ-ỹ]/g, "");
    if (letters.length >= 8 && letters === letters.toUpperCase() && /[A-ZÀ-Ỹ]/.test(letters)) h += 2; // VIẾT HOA HẾT
    if (/[!?]{3,}/.test(raw)) h += 1;
    if (/ (may|tao|mi|ong|ba) /.test(t) && h > 0) h += 1; // xưng hô mày tao khi đang gắt
    return h;
  }
  // Che từ nặng khi hiển thị (giữ chữ cái đầu)
  function mask(html) {
    let out = String(html);
    for (const w of HARSH.filter((w) => !w.includes(" ") && w.length >= 2)) {
      out = out.replace(new RegExp("(^|[^\\p{L}\\p{N}])(" + w.split("").map((c) => c + "[\\u0300-\\u036f]*").join("") + ")(?=$|[^\\p{L}\\p{N}])", "giu"), (m, a, b) => a + b[0] + "*".repeat(Math.max(2, b.length - 1)));
    }
    return out;
  }

  /* ---------- lời hòa giải: ghép nhiều phần nên rất hiếm khi lặp lại ---------- */
  const OPEN = {
    friends: ["🌊 Ê ê anh em, Sóng thổi còi tạm dừng chút nha!", "🕊️ Sóng xin phép chen vào một xíu nè.", "🌊 Nước biển đang dâng hơi cao rồi đó cả nhà.", "🤝 Khoan khoan, cùng hít một hơi thật sâu nào.", "🌴 Sóng thấy không khí hơi nóng hơn nắng Đà Nẵng rồi.", "🍵 Mời cả nhóm một ly trà xanh hạ hỏa nha.", "🌊 Sóng đứng giữa làm trọng tài một chút nhé.", "🕊️ Tạm ngưng 5 giây nào, cả team ơi.", "🌈 Mưa nào rồi cũng tạnh, cãi nào rồi cũng xong.", "🫧 Sóng thổi bong bóng xà phòng cho dịu không khí nè."],
    couple: ["🌊 Hai bạn ơi, Sóng xin đứng giữa một chút nha 💙", "🕊️ Sóng thấy có đám mây nhỏ bay qua hai trái tim rồi.", "🌙 Dừng lại một chút thôi, hai người thương ơi.", "🫶 Sóng biết hai bạn đang mệt, nhưng hai bạn thương nhau lắm mà.", "🌸 Hít thật sâu nào, mình nói chậm lại một chút nha.", "💙 Biển cũng có lúc động, rồi lại êm. Hai bạn cũng vậy nè."],
  };
  const PROVERB = [
    "“Một điều nhịn, chín điều lành.”", "“Lời nói chẳng mất tiền mua, lựa lời mà nói cho vừa lòng nhau.”", "“Dĩ hòa vi quý.”", "“Giận quá mất khôn.”",
    "“Chín bỏ làm mười.”", "“Ăn có nhai, nói có nghĩ.”", "“Uốn lưỡi bảy lần trước khi nói.”", "“Một con ngựa đau, cả tàu bỏ cỏ.”",
    "“Bầu ơi thương lấy bí cùng, tuy rằng khác giống nhưng chung một giàn.”", "“Anh em như thể tay chân.”", "“Đóng cửa bảo nhau.”", "“Một cây làm chẳng nên non, ba cây chụm lại nên hòn núi cao.”",
    "“Lùi một bước, biển rộng trời cao.”", "“Nói ngọt lọt đến xương.”", "“Tốt gỗ hơn tốt nước sơn.”", "“Thuận vợ thuận chồng, tát biển Đông cũng cạn.”",
    "“Đi một ngày đàng, học một sàng khôn.”", "“Có công mài sắt, có ngày nên kim.”", "“Một miếng khi đói bằng một gói khi no.”", "“Lá lành đùm lá rách.”",
    "“Nhường nhịn nhau thì nhà mới ấm.”", "“Cả giận mất khôn.”", "“Nước chảy đá mòn.”", "“Thương nhau củ ấu cũng tròn.”",
    "“Đoàn kết là sức mạnh.”", "“Muốn đi nhanh hãy đi một mình, muốn đi xa hãy đi cùng nhau.”", "“Hiểu nhau rồi mới thương nhau được.”", "“Nóng giận như cầm than đỏ ném người khác, người bỏng đầu tiên là mình.”",
    "“Lời đã nói ra như nước đổ đi, khó mà hốt lại.”", "“Im lặng đúng lúc là vàng.”", "“Chuyện lớn hóa nhỏ, chuyện nhỏ hóa không.”", "“Tình bạn đẹp là khi có thể cãi nhau mà vẫn ngồi chung bàn ăn.”",
  ];
  const ADVICE = {
    friends: ["Ai cũng có lý của mình, mình nghe nhau hết câu đã nha.", "Chuyện tiền nong dễ gây hiểu lầm, mình đưa số liệu ra nói chuyện cho rõ là xong.", "Nếu đang nóng, thử đợi 10 phút rồi nhắn tiếp nhé.", "Thay vì “mày sai”, thử nói “mình thấy…” xem, dễ nghe hơn nhiều.", "Mình là một team, đi Đà Nẵng là để vui chứ không phải để giận nhau.", "Ai lỡ lời thì một câu xin lỗi là đẹp trai, xinh gái liền 😄", "Nhắn riêng với nhau nói cho rõ cũng là cách hay đó.", "Mình nhớ lại lý do cả nhóm lập kế hoạch chuyến đi này nha."],
    couple: ["Thử nói điều mình cảm thấy, thay vì điều người kia làm sai nha.", "Hai bạn có thể tạm nghỉ 10 phút, rồi gọi cho nhau bằng giọng nhẹ nhàng hơn.", "Ôm nhau một cái nhiều khi giải quyết được nhiều hơn trăm câu nói.", "Người mình thương đâu phải đối thủ, hai bạn cùng một đội mà.", "Nhớ lại lần đầu hai bạn bàn về chuyến đi này, vui biết bao nhiêu.", "Một câu “mình xin lỗi” không làm ai nhỏ đi, chỉ làm tình yêu lớn thêm thôi."],
  };
  const CLOSE = {
    friends: ["Cả team vẫn là cả team nha! 🙌", "Hẹn nhau ở biển Mỹ Khê, không hẹn nhau ở chiến trường nha 😆🏖️", "Hòa thôi anh em, quỹ còn đang chờ mình góp đó 💸", "Sóng tin cả nhóm sẽ ổn mà 🌊", "Ai đồng ý hòa thì thả một ❤️ nha!", "Giận nhau hôm nay, mai lại đi ăn mì Quảng chung thôi 🍜"],
    couple: ["Sóng tin hai bạn mà 💙", "Hoàng hôn Mỹ Khê vẫn đang chờ hai người đó 🌅", "Nắm tay nhau lại nha 🫶", "Hai bạn đáng được hạnh phúc lắm 💕", "Làm hòa đi rồi Sóng gợi ý chỗ hẹn hò thật lãng mạn cho 😉"],
  };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const kindKey = (couple) => (couple ? "couple" : "friends");
  function groupMessage(couple) {
    const k = kindKey(couple);
    return `${pick(OPEN[k])}<br>${pick(PROVERB)}<br>${pick(ADVICE[k])} ${pick(CLOSE[k])}`;
  }
  // Nhắn riêng cho người đang nóng nhất
  const PRIVATE_OPEN = ["Sóng nhắn riêng với bạn chút nha 💙", "Bạn ơi, Sóng thấy bạn đang rất bực.", "Sóng biết bạn đang khó chịu lắm, và cảm xúc đó là thật.", "Riêng bạn thôi nè, Sóng hỏi thăm chút."];
  const PRIVATE_ADVICE = ["Thử đặt điện thoại xuống 5 phút, uống cốc nước rồi quay lại nhé.", "Hít vào 4 giây, giữ 4 giây, thở ra 6 giây, làm 3 lần thử xem.", "Lúc này mình viết gì cũng dễ làm người kia tổn thương hơn mình muốn.", "Nếu có điều chưa công bằng, mình nói lại khi bình tĩnh sẽ được lắng nghe hơn.", "Bạn có thể kể Sóng nghe trước, rồi mình cùng nghĩ cách nói cho dễ nghe."];
  function privateMessage(couple, name) {
    return `🤫 <b>Tin nhắn riêng từ Sóng</b><br>${pick(PRIVATE_OPEN)} ${pick(PROVERB)}<br>${pick(PRIVATE_ADVICE)}<br>${couple ? `${esc(name || "Người ấy")} là người bạn thương mà, đừng để một lúc nóng giận làm buồn cả hai nha 💙` : "Đi Đà Nẵng là để vui cùng nhau, đừng để một lúc nóng làm mất vui nha 🌊"}`;
  }
  return { heat, mask, groupMessage, privateMessage };
})();
