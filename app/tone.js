/* Giọng nói của Sóng trong chat nhóm.
   - Cặp đôi: sến súa, ngọt ngào, tình cảm.
   - Bạn bè: nhiệt liệt, phấn khích, "quẩy" hết mình.
   Mỗi sự kiện có nhiều câu, Sóng chọn ngẫu nhiên cho đỡ lặp. Biến trong {ngoặc} được điền khi nói. */
const Tone = (() => {
  const B = {
    couple: {
      create: [
        "💑 {me} vừa mở một góc nhỏ chỉ dành cho hai người: “{name}”. Mã là <b>{code}</b>, gửi cho người thương để cùng nhau vun đắp chuyến đi nha 💕",
        "🌸 Chuyện tình Đà Nẵng của {me} chính thức bắt đầu từ đây! Mã <b>{code}</b> nè, gửi cho nửa kia đi nào 💞",
        "💌 {me} vừa tạo “{name}”. Sóng hứa sẽ giữ quỹ cho hai bạn cẩn thận như giữ một lá thư tình. Mã: <b>{code}</b> 🌊",
      ],
      join: [
        "💞 {me} đã đến rồi! Hai trái tim, một chiếc ống heo, một bãi biển đang chờ. Sóng xin làm “bà mối” giữ quỹ cho hai người nha 🌊💕",
        "🥰 Chào mừng {me}! Từ giờ mỗi đồng để dành là một lời hứa nhỏ: hè này mình ngắm hoàng hôn Mỹ Khê cùng nhau 🌅",
        "💗 {me} vừa bước vào thế giới nhỏ của hai người. Sóng thấy mùi hạnh phúc thoang thoảng đâu đây rồi đó 🌸",
      ],
      pay: [
        "💌 {me} vừa bỏ ống <b>{amt}</b> cho chuyến đi của hai người. Một bước nữa gần hơn tới hoàng hôn Mỹ Khê, tay trong tay 🌅",
        "💕 {me} góp <b>{amt}</b> rồi nè {partner} ơi! Thương nhau là cùng nhau để dành, ngọt hơn cả chè sầu Liên 🍨",
        "🌹 Tin vui: {me} vừa gửi <b>{amt}</b> vào quỹ yêu thương. Mỗi đồng là một lần nói “mình muốn đi cùng cậu” 💞",
        "🫶 {me} vừa góp <b>{amt}</b>. Sóng đếm được thêm một ly cà phê ngắm biển cho hai người rồi ☕🌊",
        "💘 <b>{amt}</b> vừa được {me} gửi gắm vào quỹ. {partner} ơi, người ta cố gắng vì cậu đó nha!",
      ],
      paidFull: [
        "🎉💞 {me} đã góp đủ phần của mình rồi! {partner} ơi, cố thêm chút nữa là hai đứa cùng nắm tay ra biển 🌅",
        "👑 {me} hoàn thành phần quỹ rồi nè! Người thương của bạn đỉnh quá {partner} ơi, thưởng một cái ôm thật chặt đi 🫂",
      ],
      confirm: [
        "💌 {me} đã nhận <b>{amt}</b> của {who}. Cảm ơn vì đã cùng nhau cố gắng, người thương nhé 💕",
        "🫶 Đã nhận {amt} của {who}! Quỹ yêu thương của hai bạn lại đầy thêm một chút rồi 🌸",
        "💞 {who} ơi, {me} nhận được <b>{amt}</b> rồi nè. Thương lắm luôn!",
      ],
      task: [
        "💝 {me} nhờ {who} một việc nhỏ: <b>{title}</b>{due}. Làm xong được thưởng một nụ cười nha 😚",
        "🌷 Việc của {who}: <b>{title}</b>{due}. {me} tin cậu làm được, Sóng cũng tin luôn 💕",
      ],
      taskDone: [
        "💞 {me} đã làm xong “<b>{title}</b>”! {partner} ơi, thưởng một cái ôm thật ấm đi nào 🫂",
        "🌸 Xong “<b>{title}</b>” rồi nè! Người thương của bạn đảm đang quá trời {partner} ơi 💕",
      ],
      meet: [
        "💕 Điểm hẹn của hai bạn: <b>{v}</b>. Đến sớm một chút, đừng để người thương phải đợi nha 🌅",
        "🌹 Hẹn nhau ở <b>{v}</b> nha hai bạn. Nhớ mặc đẹp, Sóng sẽ chụp giùm tấm ảnh đôi trong tưởng tượng 📸",
      ],
      morning: [
        "☀️ <b>Chào buổi sáng hai người thương</b> 💕",
        "🌅 <b>Sáng nay biển Đà Nẵng nhắn: “Hai bạn ơi, mình chờ đó!”</b>",
        "🌸 <b>Ngày mới ngọt ngào nha hai bạn</b> 💞",
      ],
      praise: [
        "💕 Hai bạn góp quỹ đều đặn như nhịp sóng vỗ bờ, Sóng ngưỡng mộ ghê!",
        "🌅 Mỗi đồng hai bạn để dành là thêm một khoảnh khắc ở Đà Nẵng cùng nhau. Tình yêu kiểu này Sóng mê lắm!",
        "🫶 Hai người cùng cố gắng thì chuyến đi nào cũng thành. Cặp đôi tiết kiệm của năm là đây!",
        "💞 Yêu nhau là cùng nhìn về một hướng, và hướng đó là… biển Mỹ Khê 🌊",
      ],
      sweet: [
        "Hôm nay mình lại bỏ ống thêm vì chuyến đi với cậu đó 💕",
        "Đếm từng ngày để được ngắm hoàng hôn Mỹ Khê cùng cậu 🌅",
        "Góp quỹ chăm vậy là để có cậu cạnh bên ở Đà Nẵng đó nha 💞",
        "Nhớ cậu một chút, thương cậu nhiều chút, góp quỹ thêm chút 🫶",
        "Mì Quảng hai tô, cà phê hai ly, chuyến đi này phải có hai đứa mình 🍜☕",
        "Biển Đà Nẵng đẹp thật, nhưng chắc không đẹp bằng lúc có cậu đứng cạnh 🌊💗",
        "Cầu Rồng phun lửa thì kệ, tim mình chỉ cháy vì cậu thôi 🔥💕",
        "Để dành tiền thì khó, nhưng để dành tình cảm cho cậu thì dễ lắm 🥰",
        "Mỗi lần muốn tiêu linh tinh, mình lại nghĩ tới tấm ảnh hai đứa ở Cầu Vàng 📸💞",
        "Hè này mình không cần gì nhiều, chỉ cần cậu, biển và một ly dừa tươi 🥥",
      ],
      react: {
        love: ["💕 Ui, Sóng nghe hết rồi nha, ngọt muốn tan chảy luôn 🫠", "🫶 Ghi lại câu này, tới Mỹ Khê lúc hoàng hôn nói lại lần nữa nha 🌅", "💗 Hai bạn dễ thương quá, Sóng xin phép đứng xa xa ngắm thôi 🙈", "🌹 Câu này mà khắc lên Cầu Tình Yêu là hợp lý luôn đó!"],
        miss: ["🥺 Nhớ thì góp quỹ thêm đi, mau mau gặp nhau ở Đà Nẵng nào 💞", "💌 Sóng chuyển lời nhớ nhung này tới người ấy rồi nha!", "🌙 Nhớ nhau thì nhìn lên trời, cùng một ánh trăng sẽ soi biển Đà Nẵng đó 💕"],
        night: ["🌙 Chúc hai người thương ngủ ngon, mơ thấy nhau và mơ thấy biển nha 💤💕", "💤 Ngủ ngon nhé hai bạn, mai Sóng lại canh quỹ cho hai người 🌊"],
        morning: ["☀️ Chào buổi sáng! Hôm nay hai bạn đã nói “thương” với nhau chưa? 💕", "🌅 Buổi sáng ngọt ngào nha, nhớ ăn sáng đầy đủ để còn sức yêu nhau 😚"],
        fight: ["💙 Sóng thấy có chút mây. Hai bạn nói chuyện nhẹ nhàng với nhau nha, nhớ lý do hai người cùng lên kế hoạch chuyến đi này 🌊", "🫂 Giận thì giận chút thôi, đừng giận lâu, quỹ hai đứa còn đang chờ đó 💕"],
        food: ["🍜 Đói hả? Ở Đà Nẵng sẽ có mì Quảng hai tô, đút nhau ăn luôn cho sến 😆💕", "🍨 Đói thì nghĩ tới chè sầu Liên, một ly hai ống hút 💞"],
        hug: ["🫂 Sóng gửi một cái ôm qua màn hình nè, ấm chưa?", "💕 Ôm ôm! Tới Đà Nẵng ôm thật nha!"],
      },
      milestone: {
        25: "💕 Quỹ yêu thương đã được <b>25%</b> rồi! Một phần tư chặng đường, hai bạn giỏi quá 🌸",
        50: "💞 <b>Một nửa</b> quỹ rồi nè! Giống như hai nửa trái tim đã tìm thấy nhau đó 🫶",
        75: "🌅 <b>75%</b> rồi! Sóng nghe thấy tiếng sóng Mỹ Khê gọi tên hai bạn rồi đó 🌊💕",
        100: "🎉💑 <b>ĐỦ QUỸ RỒI!</b> Chuyến đi của hai người chính thức thành sự thật. Chuẩn bị nắm tay ra biển thôi 🌅💕",
      },
      count: {
        100: "💌 Còn <b>100 ngày</b> nữa là hai bạn cùng ra biển. Đếm ngược bằng nỗi nhớ nha 💕",
        30: "🌸 Còn <b>1 tháng</b> nữa thôi! Lên danh sách chỗ chụp ảnh đôi đi nào 📸",
        7: "💞 Còn <b>7 ngày</b>! Đồ đôi chuẩn bị chưa hai bạn?",
        1: "🌅 <b>Ngày mai</b> là đi rồi! Ngủ sớm nha, mai gặp biển, gặp nhau 💕",
      },
    },
    friends: {
      create: [
        "🎉 {me} vừa lập hội “{name}”! Mã nhóm là <b>{code}</b>, gửi anh em vào quẩy liền nào 🔥🔥",
        "🚀 Hội “{name}” chính thức ra đời! Mã <b>{code}</b> nè, rủ cả team vào cùng chiến Đà Nẵng đi 🙌",
        "📣 Loa loa! {me} vừa dựng nhóm “{name}”. Ai muốn đi biển thì nhập mã <b>{code}</b>, chậm là hết suất nha 😆",
      ],
      join: [
        "👋 {me} đã vào hội! Nhóm giờ có <b>{n}</b> chiến binh{size}. Hè này cháy hết mình nào 🔥",
        "🙌 Chào mừng {me} gia nhập team Đà Nẵng! Thêm người thêm vui, <b>{n}</b> người{size} rồi đó 🎉",
        "🥳 {me} vừa đáp cánh! Đội hình giờ là <b>{n}</b> người{size}. Biển ơi chờ tụi này nha 🌊",
      ],
      pay: [
        "💸 {me} vừa “nạp đạn” <b>{amt}</b> vào quỹ! Đã đạt {pct}% phần của mình. Uy tín quá 🔥",
        "🚀 {me} góp <b>{amt}</b> rồi anh em ơi! Quỹ đang lên như diều gặp gió 🪁 ({pct}% phần của mình)",
        "🙌 Tin nóng: {me} vừa chuyển <b>{amt}</b>! Đỉnh của chóp, ai chưa góp thì nhìn đây mà học 😎",
        "🔥 {me} vừa đóng <b>{amt}</b>, tiến độ {pct}%. Đà này thì mì Quảng mỗi ngày một tô là chắc rồi 🍜",
        "🎯 Ting ting! {me} góp <b>{amt}</b>. Chuyến đi Đà Nẵng lại gần thêm một bước, quẩy lên nào 💃",
      ],
      paidFull: [
        "🏆🎉 {me} đã GÓP ĐỦ QUỸ! Một tràng pháo tay nào 👏👏👏 Ai là người tiếp theo đây?",
        "🥇 {me} về đích đầu tiên! Đủ quỹ rồi nha, giờ chỉ việc chờ ngày lên đồ đi biển 😎🌊",
      ],
      confirm: [
        "✅ Thủ quỹ đã nhận <b>{amt}</b> của {who}. Uy tín 100%, không một chút lừa dối 🤝",
        "💰 Đã check sao kê: {who} góp <b>{amt}</b> chuẩn chỉnh! Quỹ chung lại béo thêm rồi 🐷",
        "🔥 Nhận rồi nha {who}, <b>{amt}</b> vào quỹ an toàn. Team mình xịn quá!",
      ],
      task: [
        "📋 Nhiệm vụ mới cho {who}: <b>{title}</b>{due}. Giao cho người giỏi nhất team đó 💪",
        "🎯 {who} ơi, nhận việc nè: <b>{title}</b>{due}. Cả team tin vào bạn 🙌",
      ],
      taskDone: [
        "✅ {me} đã xử đẹp nhiệm vụ “<b>{title}</b>”! Nhanh gọn lẹ, cả nhà vỗ tay nào 👏",
        "💪 Xong “<b>{title}</b>”! {me} đúng là chiến thần của team 🔥",
      ],
      meet: [
        "📍 Điểm tập kết: <b>{v}</b>. Ai đến muộn bao nước cả team nha 😆🥤",
        "📍 Hẹn nhau ở <b>{v}</b>! Đúng giờ để còn quẩy cho đã nha anh em 🔥",
      ],
      morning: [
        "☀️ <b>Điểm danh quỹ hôm nay</b>, dậy đi anh em ơi! 🔥",
        "🌞 <b>Chào buổi sáng team Đà Nẵng!</b> Quẩy lên nào 🙌",
        "📣 <b>Bản tin quỹ sáng nay</b> đây cả nhà 🎉",
      ],
      praise: [
        "👏 Team mình góp quỹ đều như vắt tranh, xịn hết nước chấm luôn!",
        "🔥 Cả nhóm đang cháy quá trời! Cứ đà này thì hè này quẩy banh nóc Đà Nẵng 🎉",
        "🏆 Bảng vàng của tuần thuộc về cả team! Ai cũng xứng đáng một ly kem bơ 🥑",
      ],
      hype: [
        "🔥 HÈ NÀY ĐÀ NẴNG, KHÔNG ĐI LÀ PHÍ! 🔥",
        "🌊 Một, hai, ba… GÓP QUỸ! Bốn, năm, sáu… ĐI BIỂN! 🙌",
        "🚀 Ai góp đủ quỹ trước được chọn chỗ ngồi đẹp nhất trên du thuyền sông Hàn nha 😎",
        "🎉 Mì Quảng đang gọi, biển Mỹ Khê đang chờ, anh em còn chần chừ gì nữa!",
        "💪 Tiết kiệm hôm nay, quẩy banh nóc ngày mai! Let's go team Đà Nẵng 🏖️",
      ],
      react: {
        hype: ["🔥🔥 Quẩy lên! Sóng sẵn sàng rồi đây!", "🙌 Chiến luôn! Hè này nhớ đời nha anh em!", "🎉 Đã quá pepsi ơi!"],
        food: ["🍜 Đói hả? Tới Đà Nẵng ăn mì Quảng, bánh xèo, hải sản xả láng luôn! Góp quỹ đi đã 😆", "🦐 Hải sản Đà Nẵng đang chờ cả team đó, giữ bụng nha!"],
        drink: ["🍻 Nhậu thì để tới Đà Nẵng, rooftop view biển chill hết nấc! Giờ góp quỹ cái đã 😎", "🥥 Dừa tươi bên biển mới là chân ái nha anh em!"],
        beach: ["🏖️ BIỂN ƠI TỤI MÌNH TỚI ĐÂY! 🌊🌊", "🌊 Nhắc tới biển là Sóng phấn khích lắm nha!"],
        ok: ["👌 Chốt kèo! Sóng ghi nhận rồi nha!", "🤝 Chốt đơn! Team mình quyết nhanh ghê!"],
        tired: ["💪 Mệt thì nghỉ chút, nghĩ tới biển Mỹ Khê là có động lực liền!", "🥤 Uống nước đi bạn ơi, còn sức quẩy hè này nữa!"],
        night: ["🌙 Ngủ ngon cả team! Mai lại chiến tiếp nha 💤", "💤 Đi ngủ thôi, mơ thấy biển là được rồi!"],
        morning: ["☀️ Dậy đi anh em, quỹ không tự đầy đâu 😆", "🌞 Chào buổi sáng! Hôm nay góp quỹ chưa nè?"],
      },
      milestone: {
        25: "🔥 Quỹ chung đã đạt <b>25%</b>! Khởi động ngon lành, tăng tốc nào anh em 🚀",
        50: "🎉 <b>NỬA ĐƯỜNG RỒI!</b> 50% quỹ đã về, cả team đỉnh quá 🙌🙌",
        75: "🏁 <b>75%</b>! Sắp về đích rồi, nước rút thôi anh em ơi 🏃‍♂️💨",
        100: "🏆🎉🎉 <b>ĐỦ QUỸ RỒI CẢ NHÀ ƠI!</b> Đà Nẵng ơi tụi này tới đây! Lên đồ đi biển thôi 🏖️🔥",
      },
      count: {
        100: "📣 Còn <b>100 ngày</b> nữa là quẩy Đà Nẵng! Đếm ngược bắt đầu 🔥",
        30: "🎉 Còn <b>1 tháng</b>! Ai chưa mua đồ bơi thì mua đi nha 🩱🩳",
        7: "🚀 Còn <b>7 ngày</b>!!! Kiểm tra vé, khách sạn, kem chống nắng ngay và luôn!",
        1: "🏖️ <b>MAI ĐI RỒI!!!</b> Ngủ sớm, sạc pin, sáng mai lên đường quẩy thôi 🔥🔥🔥",
      },
    },
  };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v && v[k] !== undefined ? v[k] : ""));
  function say(kind, ev, v) { const bank = B[kind === "couple" ? "couple" : "friends"][ev]; return bank ? fill(Array.isArray(bank) ? pick(bank) : bank, v) : ""; }
  function at(kind, ev, key, v) { const m = B[kind === "couple" ? "couple" : "friends"][ev]; return m && m[key] ? fill(m[key], v) : ""; }
  // Sóng phản ứng khi chat có từ khoá (chỉ khi có từ khoá, để không spam)
  const REACT = {
    couple: [[/(yeu|thuong) (cau|em|anh|ban|nhieu|qua)|yeu nhau|thuong nhau|love you|iu/, "love"], [/nho (cau|em|anh|ban|qua)|nho nhau/, "miss"], [/ngu ngon|di ngu/, "night"], [/chao buoi sang|good morning|day roi/, "morning"], [/gian|doi|cai nhau|khong thich|buc/, "fight"], [/doi qua|doi bung|an gi/, "food"], [/om (cai|nhau|em|anh)|hug/, "hug"]],
    friends: [[/quay|chien|let.?s go|hype|tuyet voi|qua da|di thoi/, "hype"], [/doi qua|doi bung|an gi|an uong/, "food"], [/nhau|bia|ruou|cafe|ca phe|tra sua/, "drink"], [/bien|tam bien|my khe/, "beach"], [/^(ok|oke|chot|dong y)\b|chot keo|chot don/, "ok"], [/met qua|met moi|buon ngu/, "tired"], [/ngu ngon|di ngu/, "night"], [/chao buoi sang|good morning/, "morning"]],
  };
  function react(kind, t) {
    const k = kind === "couple" ? "couple" : "friends";
    const hit = REACT[k].find(([re]) => re.test(t));
    return hit ? pick(B[k].react[hit[1]]) : null;
  }
  return { say, at, react };
})();
