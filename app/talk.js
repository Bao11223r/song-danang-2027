/* Sóng trò chuyện, tâm sự: hỏi han, lắng nghe, động viên, kể chuyện vui, chuyện Đà Nẵng.
   Không dùng máy chủ AI: mọi câu trả lời soạn sẵn, chọn theo cảm xúc và ngữ cảnh vài câu gần nhất.
   Khi có dấu hiệu khủng hoảng, Sóng ưu tiên an toàn và đưa số hỗ trợ (nguồn: therapyroute.com, 12/2026). */
const Talk = (() => {
  let ctx = null; // { topic, n, at }
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const nm = () => esc((U() && P().name) || "bạn");
  const N = (s) => " " + normalized(s).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ") + " ";
  const setCtx = (topic) => { ctx = { topic, n: 0, at: Date.now() }; };
  const live = () => ctx && Date.now() - ctx.at < 20 * 60e3 && ctx.n < 8;
  const stageOf = u => fundStage(paid(u), computePlan(u).fund);
  const talkChips = (extra = []) => [...extra, tripChip(), { label: "😂 Kể chuyện cười", value: "kể chuyện cười" }, { label: "📊 Xem quỹ", value: "tiến độ quỹ" }];
  function remember(mood) { const u = U(); if (!u) return; u.talk = { mood, at: Date.now(), asked: false }; saveDb(); }

  /* ---------- chuyện chuyến đi ---------- */
  const MOMENTS = [
    {
      id: "sunrise", style: "photo", title: "Bình minh Mỹ Khê", icon: "🌅",
      tease: "Thử tưởng tượng Mỹ Khê lúc mặt trời vừa lên, cả mặt nước sáng thành một dải vàng.",
      story: "Mỹ Khê lúc vừa hửng sáng có gió mát, cát còn ẩm và tiếng sóng nghe rõ hơn tiếng xe. Sóng tưởng tượng bạn vừa xuống biển, trong nhóm có người đã giơ điện thoại lên quay mà tóc vẫn còn rối vì gió.",
      match: / (binh minh|mat troi moc|don nang|day som) /,
      options: [
        { label: "Rủ cả nhóm dậy sớm", match: / (ru (ca )?(nhom|ban)|day som|chup anh|ngam binh minh|ngam mat troi) /, reply: "Nhắn cả nhóm từ tối hôm trước, rồi hẹn một điểm dễ thấy sát lối xuống biển. Ai đến sớm nhất có quyền chọn kiểu ảnh tập thể, Sóng bỏ phiếu cho kiểu để gió thổi tóc bay hết 😄" },
        { label: "Ngủ thêm rồi ra biển", match: / (ngu them|ngu nuong|day muon|ra bien muon) /, reply: "Cho mình thêm một giấc cũng đáng lắm. Mình dành buổi sáng để ăn thong thả, rồi hẹn nhau đi dạo khi trời dịu hơn. Một chuyến nghỉ vẫn có chỗ cho người mê ngủ nướng nha." },
      ],
    },
    {
      id: "river", style: "party", title: "Sông Hàn lên đèn", icon: "🐉",
      tease: "Tối ven sông Hàn, ánh đèn từ hai bờ đổ xuống nước, nhìn như cả thành phố đang trôi.",
      story: "Thử đi bộ ven sông lúc trời vừa tối. Cầu Rồng sáng ở phía xa, gió thổi mát và ai cũng tranh thủ tìm một góc chụp. Có khi cả nhóm đứng sửa đội hình lâu hơn thời gian đi bộ đó 😄",
      match: / (cau rong|song han|di dem|song len den|pho dem) /,
      options: [
        { label: "Chụp ảnh nhóm trước", match: / (chup anh|tao dang|anh nhom|chup hinh) /, reply: "Chọn một đoạn bờ sông nhìn được cả cầu, để đèn ở phía sau vai và đứng sát nhau một chút. Làm một tấm nghiêm túc trước rồi mới tới lượt cả nhóm tạo dáng tự do nhé 📸" },
        { label: "Đi dạo và trò chuyện", match: / (di dao|tro chuyen|di bo|dao song) /, reply: "Đi chậm một vòng rồi tìm chỗ ngồi nhìn ánh đèn trên nước. Sóng có một câu để mở chuyện cho cả nhóm. Ai đoán được khoảnh khắc nào của chuyến này mình sẽ nhớ lâu nhất?" },
      ],
    },
    {
      id: "food", style: "food", title: "Hẹn nhau ăn mì Quảng", icon: "🍜",
      tease: "Một tô mì Quảng với rau và miếng bánh tráng giòn có thể mở đầu buổi đi chơi rất vui.",
      story: "Tưởng tượng miếng bánh tráng bẻ rắc vào tô mì, khô giòn một lúc rồi mềm dần. Cả bàn đang im vì đói, đúng lúc có đứa hỏi “ăn xong mình làm thêm ly nước dừa không?” là tự nhiên ai cũng cười.",
      match: / (mi quang|an mi|hen nhau an|hen nhau di an|thu mon dia phuong) /,
      options: [
        { label: "Mỗi người gọi một món", match: / (moi nguoi|goi mot mon|thu nhieu mon|an tung mon) /, reply: "Mỗi người chọn một món muốn thử rồi chia nhau nếm một chút. Bữa đó mình còn có thể bình chọn món đáng gọi lại nhất. Sóng tò mò ai sẽ bênh món của mình tới cùng 😄" },
        { label: "Kết bữa bằng dừa tươi", match: / (dua tuoi|nuoc dua|ngoi uong|chill) /, reply: "Ăn xong thì đem ly dừa ra chỗ có gió, ngồi kể lại đoạn vui nhất lúc mới tới. Sóng nghĩ bữa ăn đó đáng nhớ cả vì câu chuyện của mấy đứa nữa 🥥" },
      ],
    },
    {
      id: "coast", style: "chill", title: "Dừa tươi bên biển", icon: "🥥",
      tease: "Sóng đang hình dung một buổi ngồi bên biển, tay cầm trái dừa mát lạnh và bạn bè ngồi ngay cạnh.",
      story: "Để dép cạnh bậc xuống biển, nghe sóng một lúc, rồi ghé chỗ có bóng mát uống nước dừa. Mình để dành một khoảng trống trong ngày cho những lúc ngồi lâu hơn dự tính như thế nha.",
      match: / (nuoc dua|dua tuoi|uong dua|nghi ben bien|chill ben bien) /,
      options: [
        { label: "Ngồi với bạn bè", match: / (ban be|ngoi cung|ca nhom|ru ban|ngoi voi ban) /, reply: "Cả nhóm thử kể một chuyện vui mà lâu rồi chưa nhắc lại. Biết đâu lâu nhất lại là lúc mấy đứa ngồi cười vì chuyện xảy ra trước cả chuyến đi đó." },
        { label: "Đi chân trần sát mép nước", match: / (chan tran|mep nuoc|di dao|di bo|di sat bien) /, reply: "Bắt đầu bằng đoạn bãi cát phẳng dễ đi, vừa đi vừa nghe tiếng nước. Nếu gặp một góc mình thích thì dừng lại một chút, chụp ảnh sau cũng được." },
      ],
    },
  ];
  const byId = id => MOMENTS.find(moment => moment.id === id);
  const moreTrip = {label:"🌊 Thử cảnh khác", value:"__trip"};
  const storyChip = moment => ({label:`${moment.icon} ${moment.title}`, value:`__trip:${moment.id}`});
  function tripChip(stage = stageOf(U())) {
    const label = {
      starting:"🌊 Nghe chuyện Đà Nẵng", building:"🌊 Mơ về chuyến đi",
      near:"🌅 Bàn ngày đầu ở Đà Nẵng", complete:"🧳 Chuẩn bị ra biển",
    }[stage];
    return {label, value:"__trip"};
  }
  function featuredMoment(u, now) {
    const recommended = MOMENTS.filter(moment => u.profile.styles?.includes(moment.style)
      || (moment.id === "river" && u.profile.styles?.includes("explore")));
    const choices = [...recommended, ...MOMENTS.filter(moment => !recommended.includes(moment))];
    const created = new Date(u.createdAt);
    const calendarDay = date => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5;
    const days = Math.max(0, calendarDay(now) - calendarDay(created)) || 0;
    return choices[days % choices.length];
  }
  function progressNote(stage) {
    if (stage === "starting") return "💙 Mình bắt đầu từ một khoản vừa sức thôi. Hôm nào muốn đổi gió, Sóng kể bạn nghe một chuyện ở biển nhé?";
    if (stage === "near") return "🌅 Qua 2/3 rồi! Nếu đến Đà Nẵng từ sáng, bạn muốn cả nhóm ra biển trước hay làm một tô mì Quảng trước?";
    return "";
  }
  let greeted = "";
  function firstGreeting(stage, now) {
    const key = "song.chat.checkin." + db.session;
    const today = `${now.toLocaleDateString("sv-SE")}:${stage}`;
    if (greeted === today) return false;
    greeted = today;
    try {
      if (localStorage.getItem(key) === today) return false;
      localStorage.setItem(key, today);
    } catch {}
    return true;
  }
  function welcome(u, now = new Date()) {
    const stage = stageOf(u);
    const today = firstGreeting(stage, now);
    const moment = featuredMoment(u, now);
    const saved = byId(u.tripMoment);
    const mood = checkIn();
    if (today && !mood && !live()) {
      setCtx("trip");
      ctx.suggestion = saved || moment;
    }
    const text = {
      starting: today ? `Hôm nay bạn thế nào? Nếu chưa tiện góp thì mình cứ bắt đầu lúc thấy vừa sức. <br>${moment.tease} Muốn Sóng kể tiếp hay nghe bạn kể chuyện hôm nay?` : "Hôm nay của bạn thế nào? Sóng có chuyện ở Đà Nẵng để kể, hoặc mình ngồi tâm sự một chút cũng được 💙",
      building: today ? `Mình đã đi được một đoạn rồi đó 🌊 ${moment.tease} Bạn còn muốn dành thời gian cho việc gì trong chuyến này?` : "Sóng đây 🌊 Mình tiếp tục bàn về chuyến đi nhé?",
      near: today ? `Bạn đã qua 2/3 chặng đường rồi! ${saved ? `Bạn từng chọn “${saved.title}”. Mình tưởng tượng ngày đầu bắt đầu từ đó nhé?` : `${moment.tease} Ngày đầu tới nơi, bạn muốn làm gì trước?`}` : "Đã qua 2/3 rồi 🌅 Sóng nóng lòng bàn với bạn xem ngày đầu mình hẹn cả nhóm ở đâu.",
      complete: today ? `🏆 Bạn đã hoàn thành chỉ tiêu góp quỹ! ${saved ? `Sóng nhớ bạn chọn “${saved.title}”. Mình bàn cách rủ bạn bè cùng đi nhé?` : "Giờ tới phần vui rồi. Bạn muốn chốt chỗ gặp cả nhóm hay nghĩ xem nên mang gì ra biển?"}` : "🏆 Quỹ của bạn đã đủ. Mình bàn chuyện chuẩn bị đi biển nhé?",
    }[stage];
    const first = mood || stage === "starting" ? {label:"💬 Sóng nghe bạn",value:"__talk"} : storyChip(saved || moment);
    const chips = [first, stage === "starting" || mood ? storyChip(saved || moment) : tripChip(stage),
      stage === "complete" ? {label:"📜 Lịch sử góp",value:"__contribution_history"} : {label:"📊 Xem tiến độ",value:"tiến độ quỹ"},
      stage === "complete" ? {label:"🗓️ Mở Kế hoạch",value:"__trip_plan"} : {label:"📅 Lịch góp",value:"lịch đóng"},
      {label:"❓ Sóng làm được gì",value:"__help"}];
    return {text:text + mood, chips};
  }
  function tripChoices() {
    const intro = {
      starting:"Sóng kể bạn nghe một lát cho nhẹ đầu nha. Chọn một cảnh ở Đà Nẵng mà bạn muốn tưởng tượng cùng Sóng.",
      building:"Mình dành một góc trong chuyến đi cho điều bạn mong chờ nhất. Chọn một cảnh để Sóng kể nha.",
      near:"Sắp tới biển rồi! Tưởng tượng cả nhóm vừa tới Đà Nẵng. Bạn muốn hẹn nhau ở đâu trước?",
      complete:"Đủ quỹ rồi, giờ mình nghĩ cách biến cảnh yêu thích thành cuộc hẹn thật. Bạn chọn một khoảnh khắc muốn lên lịch nhé?",
    }[stageOf(U())];
    setCtx("trip");
    bot(intro, MOMENTS.map(storyChip));
    return true;
  }
  function startMoment(moment) {
    setCtx("trip");
    ctx.moment = moment;
    if (U().tripMoment !== moment.id) {
      U().tripMoment = moment.id;
      saveDb();
    }
    bot(`${moment.icon} <b>${moment.title}</b><br>${moment.story}<br>Bạn sẽ chọn làm gì?`, [
      ...moment.options.map((option, index) => ({label:option.label, value:`__trip_choice:${moment.id}:${index}`})),
      moreTrip,
    ]);
    return true;
  }
  function finishMoment(moment, option) {
    setCtx("trip");
    ctx.moment = moment;
    ctx.answered = true;
    const next = {
      starting:"Mình cứ giữ cảnh này để nhớ vì sao muốn đi nhé. Hôm nay bạn đang mong điều gì nhất ở chuyến này?",
      building:"Nếu rủ một người làm điều đó cùng mình, bạn nghĩ tới ai đầu tiên?",
      near:"Sóng nghe là thấy chuyến đi gần hơn rồi. Bạn muốn nghĩ thêm một điểm hẹn cùng nhóm hay mở kế hoạch luôn?",
      complete:"Bạn có thể đưa cuộc hẹn này vào Kế hoạch. Sóng muốn biết bạn sẽ rủ ai đi cùng đầu tiên 😊",
    }[stageOf(U())];
    bot(`${option.reply}<br>${next}`, [moreTrip, {label:"🗓️ Mở Kế hoạch",value:"__trip_plan"}, {label:"💬 Tâm sự cùng Sóng",value:"__talk"}]);
    return true;
  }
  function trip(text, t) {
    if (text === "__trip_plan") { switchTab("explore"); return true; }
    const button = text.match(/^__trip_choice:([a-z]+):([01])$/);
    if (button) {
      const moment = byId(button[1]);
      return moment ? finishMoment(moment, moment.options[+button[2]]) : false;
    }
    const named = text.startsWith("__trip:") && byId(text.slice(7));
    if (named) return startMoment(named);
    if (text === "__trip" || / (ke (minh )?(nghe )?(chuyen )?(ve )?canh dep|hinh dung chuyen di|len keo di bien|mong chuyen di|ban ngay dau|chuan bi ra bien) /.test(t)) return tripChoices();
    if (!live() || ctx.topic !== "trip" || / (gia|bao nhieu|chi phi|quy|dong tien|gop tien|lich su|thoi tiet|mua ve|ke hoach) /.test(t)) return false;
    const moment = ctx.moment;
    if (/ (de hom khac|hom khac nha|chua muon ban|khong muon noi chuyen di) /.test(t)) {
      ctx = null;
      bot("Ừ, mình để tới lúc bạn muốn nhé. Hôm nay bạn muốn nghỉ một chút hay kể Sóng nghe chuyện khác?", menuChips());
      return true;
    }
    if (!moment && ctx.suggestion && / (ke tiep|ke di|nghe tiep|ke luon) /.test(t)) return startMoment(ctx.suggestion);
    if (moment && !ctx.answered) {
      if (moment.id === "sunrise" && / (khong (muon )?day som|khong thich day som) /.test(t)) {
        return finishMoment(moment, moment.options[1]);
      }
      const option = moment.options.find(candidate => candidate.match.test(t));
      if (option) return finishMoment(moment, option);
    }
    if (moment && ctx.keepsake && / (tam anh|chup anh|quay clip|ghi lai|viet|nhat ky) /.test(t)) {
      ctx.n++;
      ctx.keepsake = false;
      const note = / (ghi lai|viet|nhat ky) /.test(t);
      bot(note
        ? "Viết một câu về thứ khiến bạn muốn dừng lại lúc đó. Lúc xem lại, chi tiết nhỏ như tiếng gió hay câu đùa của một người có khi còn gợi nhớ hơn tên địa điểm đó."
        : "Chụp một tấm có cả mọi người và một tấm thật tự nhiên lúc ai cũng đang bận vui. Sau chuyến đi đem hai tấm ra so, biết đâu tấm thứ hai lại là tấm cả nhóm thích hơn 😄",
      [moreTrip, {label:"🗓️ Mở Kế hoạch",value:"__trip_plan"}]);
      return true;
    }
    const related = MOMENTS.find(candidate => candidate.match.test(t));
    if (related) return startMoment(related);
    if (moment && ctx.answered && / (ban than|ban be|nguoi yeu|ca nhom|em gai|anh trai|me|minh se ru|minh muon ru|toi muon ru) /.test(t)) {
      ctx.n++;
      ctx.keepsake = true;
      bot(`Rủ người bạn vừa nhắc tới rồi hẹn trước một giờ dễ nhớ nha. Đến lúc làm điều đó ở Đà Nẵng, bạn muốn giữ một tấm ảnh hay viết một dòng để nhớ buổi đó?`, [moreTrip, {label:"🗓️ Mở Kế hoạch",value:"__trip_plan"}]);
      return true;
    }
    return false;
  }

  /* ---------- an toàn trước hết ---------- */
  const CRISIS = / (muon chet|khong muon song|chang muon song|tu tu|tu sat|ket thuc cuoc doi|ket lieu|chet di cho xong|chet quach|tu lam hai|tu hai|cat tay|rach tay|khong thiet song|song lam gi nua|song de lam gi|bien mat mai mai|khong con ly do de song|nhay cau|uong thuoc ngu) /;
  const isCrisis = (text) => CRISIS.test(N(text));
  const crisisHtml = () => `${nm()} ơi, cảm ơn bạn đã nói với Sóng. Nghe bạn nói vậy, Sóng thật sự lo cho bạn 💙 Bạn không phải một mình chịu đựng chuyện này.<br><br>
      <b>Nếu bạn đang có ý định làm hại bản thân hoặc đang gặp nguy hiểm, hãy gọi ngay 115 (cấp cứu)</b> hoặc nhờ một người ở gần ở bên bạn lúc này.<br><br>
      Bạn có thể gọi để được lắng nghe:<br>
      • <b>Đường dây nóng Ngày Mai</b>: <a href="tel:0963061414">096 306 1414</a> (13:00–20:30, thứ Tư đến Chủ nhật)<br>
      • <b>Hy Vọng Sống (HOPE)</b>: <a href="tel:0865044400">086 50 444 00</a> (16:30–20:30 hằng ngày)<br>
      • Dưới 18 tuổi: <b>Tổng đài 111</b> (miễn phí, 24/7)<br><br>
      Bây giờ bạn đang ở đâu, có ai ở cạnh bạn không? Sóng vẫn ở đây nghe bạn kể.`;
  function crisis(text) {
    if (!isCrisis(text)) return false;
    setCtx("crisis"); remember("crisis");
    bot(crisisHtml(),
      [{ label: "📞 Gọi 115", value: "__call115" }, { label: "Mình muốn kể thêm", value: "mình muốn kể thêm" }]);
    return true;
  }

  /* ---------- cảm xúc ---------- */
  const FEEL = [
    { k: "heart", re: / (chia tay|that tinh|bi da|bi bo roi|nguoi yeu cu|bi phan boi|ghen qua|crush khong thich) /,
      say: ["Chuyện tình cảm làm mình mệt lòng nhất 💔 Sóng nghe đây.", "Thương bạn ghê. Chuyện tim gan đâu dễ nói ra, cảm ơn bạn đã kể với Sóng 💙"],
      ask: ["Chuyện xảy ra lâu chưa, bạn đang thấy thế nào nhất lúc này?", "Bạn muốn kể Sóng nghe từ đầu không?"],
      tip: "Buồn thì cứ cho phép mình buồn, đừng ép bản thân phải ổn ngay. Một chuyến biển với bạn bè cũng là liều thuốc tốt đó 🌊" },
    { k: "lonely", re: / (co don|thay mot minh|khong ai hieu|khong ai quan tam|lac long|khong co ban|bi ra roi) /,
      say: ["Cảm giác một mình đó khó chịu thật. Nhưng lúc này có Sóng đang nghe bạn nè 🌊", "Sóng ở đây với bạn. Bạn không làm phiền ai khi nói ra đâu 💙"],
      ask: ["Dạo này chuyện gì khiến bạn thấy lạc lõng vậy?", "Bạn có muốn kể Sóng nghe hôm nay của bạn không?"],
      tip: "Thử nhắn một câu hỏi thăm cho một người bạn cũ hay người trong nhóm đi Đà Nẵng xem, nhiều khi họ cũng đang chờ bạn nhắn đó." },
    { k: "angry", re: / (tuc qua|tuc dien|buc minh|buc qua|cay qua|cau qua|dien qua|ghet qua|phat dien|ức|uc che) /,
      say: ["Nghe là thấy bực rồi 😤 Cứ xả ra đây, Sóng hứng hết.", "Ai làm bạn bực vậy? Kể Sóng nghe, Sóng đứng về phía bạn 🌊"],
      ask: ["Chuyện gì xảy ra vậy?", "Bạn bực nhất ở điểm nào?"],
      tip: "Lúc đang nóng thì thử hít sâu 4 giây, giữ 4 giây, thở ra 6 giây, làm 3 lần rồi hẵng trả lời ai nhé." },
    { k: "anxious", re: / (lo lang|lo qua|so qua|hoi hop|bat an|cang thang|stress|ap luc|hoang loan|hoang so|hoang qua|bi hoang|hoang hot|run qua|overthinking|nghi nhieu) /,
      say: ["Nghe bạn đang căng quá. Mình cùng thả lỏng một chút nhé 🌊", "Lo lắng nhiều thì đầu óc nặng lắm. Sóng nghe bạn đây 💙"],
      ask: ["Điều gì đang làm bạn lo nhất?", "Chuyện đó sắp diễn ra hay đang kéo dài rồi?"],
      tip: "Thử viết ra 3 điều đang lo, rồi đánh dấu điều nào mình làm được gì ngay hôm nay. Phần còn lại để mai tính, không sao cả." },
    { k: "tired", re: / (met qua|met moi|met lam|met vai|kiet suc|duoi suc|uể oải|ue oai|buon ngu|khong con suc|qua tai|ban qua|met) /,
      say: ["Hôm nay vất vả rồi ha 😮‍💨 Nghỉ một chút với Sóng nè.", "Mệt thì mình chậm lại chút xíu, không ai chấm điểm đâu 🌊"],
      ask: ["Mệt vì công việc, học hành hay chuyện gì khác vậy?", "Hôm nay bạn đã ăn uống đàng hoàng chưa đó?"],
      tip: "Uống một cốc nước, rời màn hình 5 phút, duỗi vai cổ. Tối nay ngủ sớm hơn 30 phút thử xem." },
    { k: "work", re: / (bi sep|sep mang|sep la|dong nghiep|tang ca|deadline|bi mang|bi la|nghi viec|bi duoi|luong thap|ap luc cong viec|kpi) /,
      say: ["Chuyện đi làm nhiều khi còn mệt hơn cả việc 😅 Sóng nghe nè.", "Đi làm đâu chỉ có việc, còn bao nhiêu chuyện người nữa. Kể Sóng nghe đi 💼"],
      ask: ["Chuyện gì ở chỗ làm khiến bạn thấy vậy?", "Bạn thấy mình cần được nghe hay cần cách giải quyết?"],
      tip: "Chia việc lớn thành mấy việc nhỏ, làm xong cái nào gạch cái đó. Cuối tuần nhớ tự thưởng một ly cà phê, tiết kiệm thì vẫn được thưởng nha ☕" },
    { k: "study", re: / (thi cu|di thi|truot|rot mon|diem kem|bai tap|do an|luan van|hoc hanh|on thi|qua mon|bi diem|thay co|giang vien|ky thi) /,
      say: ["Học hành áp lực ghê 📚 Bạn đã cố gắng nhiều rồi đó.", "Điểm số không nói hết về bạn đâu. Sóng nghe nè 💙"],
      ask: ["Môn nào hay chuyện gì đang làm bạn lo nhất?", "Bạn còn bao lâu nữa thì tới hạn?"],
      tip: "Học 25 phút, nghỉ 5 phút, lặp lại 4 lần rồi nghỉ dài. Đặt mục tiêu nhỏ cho từng buổi sẽ đỡ ngợp hơn." },
    { k: "money", re: / (het tien|chay tui|vo hau bao|kho khan|thieu tien|no nan|dang no|tra no|khong du tien|ngheo qua|tieu het|lo tien) /,
      say: ["Chuyện tiền nong làm mình căng thật. Không sao, mình tính từ từ 💙", "Ai cũng có lúc túng, bạn không một mình đâu 🌊"],
      ask: ["Tháng này bạn đang hụt nhiều không?", "Bạn muốn Sóng giãn lịch góp quỹ cho nhẹ bớt không?"],
      tip: "Tháng nào khó thì góp ít, tháng sau bù. Gõ <b>“tháng này chỉ góp được 300k”</b> là Sóng dời phần thiếu sang kỳ sau cho bạn.",
      chips: [{ label: "🔁 Giãn kỳ góp tháng này", value: "Tháng này đóng ít, tháng sau bù được không?" }] },
    { k: "sleep", re: / (mat ngu|khong ngu duoc|kho ngu|thuc khuya|thuc trang|ngu khong ngon|ac mong) /,
      say: ["Khuya rồi mà chưa ngủ được ha 🌙 Sóng thức cùng bạn chút.", "Mất ngủ mệt lắm. Mình nói chuyện nhẹ nhàng thôi nha 🌊"],
      ask: ["Có chuyện gì cứ quanh quẩn trong đầu bạn không?", "Bạn nằm lâu chưa?"],
      tip: "Thử để điện thoại xa ra, thở chậm và tưởng tượng mình đang nằm nghe sóng ở biển Mỹ Khê… từng đợt sóng vào, rồi ra 🌊" },
    { k: "home", re: / (nho nha|nho me|nho bo|nho gia dinh|xa nha|que nha) /,
      say: ["Nhớ nhà là cảm giác dễ thương mà cũng hơi buồn ha 🏡", "Xa nhà thì ai cũng có lúc chạnh lòng 💙"],
      ask: ["Lâu rồi bạn chưa về à?", "Bạn nhớ nhất món gì của nhà?"],
      tip: "Gọi điện cho nhà một cuộc ngắn thôi cũng đỡ nhiều. Biết đâu chuyến Đà Nẵng xong mua quà về cho nhà luôn 🎁" },
    { k: "sad", re: / (buon qua|buon lam|buon ghe|buon that|that vong|tui than|chan doi|khoc|muon khoc|dau long|te nhat|khong vui|nan long|nan qua|buon) /,
      say: ["Sóng thấy bạn đang buồn. Cứ từ từ, Sóng ở đây 💙", "Ôm bạn một cái nè 🫂 Buồn thì cứ kể, không cần phải mạnh mẽ với Sóng đâu."],
      ask: ["Có chuyện gì làm bạn buồn vậy?", "Bạn muốn kể Sóng nghe không?"],
      tip: "Đi bộ một vòng, nghe bài nhạc mình thích, hoặc nhắn cho một người bạn thân. Những việc nhỏ đó giúp nhiều hơn mình nghĩ." },
    { k: "happy", re: / (vui qua|vui lam|hanh phuc|tuyet voi|duoc thuong|tang luong|thang chuc|do roi|qua mon roi|duoc nghi|phan khoi|yeah|hihi vui) /,
      say: ["Yeah! Nghe là Sóng cũng vui lây 🎉", "Tuyệt quá đi! Kể Sóng nghe với 🥳"],
      ask: ["Chuyện vui gì vậy?", "Ăn mừng kiểu gì đây?"],
      tip: "Có tiền thưởng thì nhớ để dành một ít cho quỹ Đà Nẵng nha, gõ “góp …” là Sóng ghi ngay 😉" },
    { k: "excited", re: / (hao huc|mong qua|mong den ngay|nong long|muon di bien|muon di choi|sap duoc di|thich qua) /,
      say: () => [P().departDate ? `Sóng cũng háo hức! Còn <b>${daysLeft()}</b> ngày nữa là ra biển rồi 🌊` : "Sóng cũng háo hức! Bạn chọn ngày đi ở Tổng quan để mình đếm ngược cùng nhé 🌊"],
      ask: ["Bạn mong nhất được làm gì ở Đà Nẵng?", "Bạn định mặc gì đi biển chưa?"],
      tip: "Muốn biết đi tháng đó nên chơi gì, ăn gì thì hỏi Sóng “đi đâu”, “ăn gì” nha." },
  ];
  // Câu soạn sẵn chỉ dùng khi tin nhắn ngắn, đúng ý. Câu dài có yêu cầu hay câu hỏi thật thì nhường AI
  // (AI có lịch sử trò chuyện nên vẫn hiểu cảm xúc của người dùng).
  function wantsAI(text) {
    if (typeof SongAI === "undefined" || !SongAI.enabled()) return false;
    const t = N(text), n = t.trim().split(" ").length;
    const ask = /\?/.test(text) || / (ke|giai thich|tai sao|vi sao|lam sao|lam the nao|cach|cho (toi|minh|em)|giup|hay|nen|co the|bao nhieu|o dau|la gi|nghia la|viet|dich|tinh|so sanh|goi y|tu van) /.test(t);
    return n >= 8 && ask;
  }
  function feel(text) {
    if (wantsAI(text)) return false;
    const t = N(text);
    const f = FEEL.find((x) => x.re.test(t));
    if (!f) return false;
    if (f.k === "excited") return tripChoices();
    setCtx(f.k);
    if (!["happy", "excited"].includes(f.k)) remember(f.k);
    const say = typeof f.say === "function" ? f.say() : f.say;
    const {ask, tip, chips} = feelingPrompt(f);
    bot(`${pick(say)} ${pick(ask)}<br><small>💡 ${tip}</small>`, talkChips(chips));
    return true;
  }
  function feelingPrompt(feeling) {
    const stage = stageOf(U());
    if (feeling.k === "money" && stage === "complete") return {
      ask:["Chuyện tiền nào đang làm bạn lo nhất?"],
      tip:"Riêng quỹ Đà Nẵng thì bạn đã hoàn thành chỉ tiêu. Muốn xem từng khoản thì nhắn “lịch sử góp” nha.",
      chips:[{label:"📜 Lịch sử góp",value:"__contribution_history"}],
    };
    if (feeling.k === "money" && stage === "starting") return {
      ask:["Bạn muốn kể Sóng nghe phần đang làm bạn khó xoay nhất không?"],
      tip:"Bạn có thể bắt đầu khi thấy vừa sức. Nếu hôm nay muốn tạm gác chuyện quỹ, mình kể chuyện ở biển cùng nhau nha.",
      chips:[],
    };
    if (feeling.k === "happy" && stage === "complete") return {
      ask:feeling.ask,
      tip:"Quỹ đã đủ rồi. Mình có thêm lý do để háo hức hẹn bạn bè ra biển nha 🥥",
      chips:[],
    };
    return {ask:feeling.ask, tip:feeling.tip, chips:feeling.chips || []};
  }
  // Đang tâm sự: lắng nghe tiếp, hỏi thêm, rồi nhẹ nhàng khép lại
  const FOLLOW = {
    any: ["Sóng hiểu. Chuyện đó chắc làm bạn nghĩ nhiều lắm.", "Ừa, nghe vậy thì đúng là không dễ chịu chút nào.", "Bạn kể tiếp đi, Sóng đang nghe nè.", "Cảm ơn bạn đã tin Sóng mà kể ra 💙", "Bạn đã xử lý được tới giờ là giỏi lắm rồi đó."],
    ask: ["Lúc đó bạn cảm thấy thế nào?", "Bạn mong chuyện đó sẽ ra sao?", "Có ai ở gần mà bạn tin để kể cùng không?", "Giờ điều gì sẽ giúp bạn thấy nhẹ hơn một chút?", "Bạn muốn Sóng chỉ lắng nghe, hay gợi ý cách làm?"],
    idea: ["Nếu là Sóng, Sóng sẽ cho mình nghỉ một buổi tối, ăn món mình thích rồi tính tiếp vào ngày mai.", "Viết hết ra giấy rồi để đó một đêm, sáng mai đọc lại thường thấy nhẹ hơn nhiều.", "Mình không cần giải quyết hết trong hôm nay. Chọn một việc nhỏ nhất làm trước thôi."],
  };
  function follow(text) {
    if (!live() || ctx.topic === "trip") return false;
    const t = N(text);
    ctx.n++; ctx.at = Date.now();
    if (/ (do hon|on roi|on hon|nhe hon|cam on|thanks|tot hon roi|thoi khong sao|khong sao dau) /.test(t)) {
      const was = ctx.topic; ctx = null;
      bot(was === "crisis" ? `Sóng mừng vì bạn thấy nhẹ hơn 💙 Nếu lúc nào thấy nặng lòng trở lại, nhớ gọi <b>096 306 1414</b> hoặc nói với người bạn tin, và Sóng vẫn ở đây.`
        : pick([`Sóng mừng vì bạn thấy đỡ hơn 💙 Lúc nào cần cứ nhắn Sóng nha ${nm()}.`, "Vậy là tốt rồi 🌊 Nhớ đối xử nhẹ nhàng với bản thân nha.", "Có gì cứ nhắn Sóng, Sóng không đi đâu hết 😊"]), menuChips());
      return true;
    }
    if (ctx.topic === "crisis") {
      bot(`Sóng vẫn đang nghe bạn đây 💙 ${pick(FOLLOW.any)} Nếu thấy mình không an toàn, hãy gọi <b>115</b> hoặc <b>096 306 1414</b> ngay, hoặc nhờ người ở gần ở cạnh bạn. ${pick(["Bạn đang ở một mình à?", "Có ai bạn tin để gọi ngay bây giờ không?"])}`, [{ label: "📞 Gọi 115", value: "__call115" }]);
      return true;
    }
    const canned = () => {
      if (/\?|sao|lam sao|the nao|nen lam gi|phai lam gi|giup/.test(t)) {
        const f = FEEL.find((x) => x.k === ctx.topic);
        const prompt = f && feelingPrompt(f);
        bot(`${pick(FOLLOW.idea)}${prompt ? "<br>💡 " + prompt.tip : ""}<br>${pick(FOLLOW.ask)}`, talkChips(prompt?.chips || []));
        return true;
      }
      bot(`${pick(FOLLOW.any)} ${pick(FOLLOW.ask)}`, talkChips());
      return true;
    };
    // Câu soạn sẵn chỉ hợp khi người dùng đang kể cảm xúc ngắn. Nhờ kể chuyện, an ủi, hỏi chuyện khác…
    // thì để AI trả lời thật (có lịch sử trò chuyện), AI lỗi mới dùng câu soạn sẵn.
    const feeling = FEEL.some((x) => x.re.test(t));
    if ((!feeling || wantsAI(text)) && t.trim().split(" ").length >= 2 && typeof SongAI !== "undefined" && SongAI.enabled()) return SongAI.answer(text, canned);
    return canned();
  }

  /* ---------- tán gẫu ---------- */
  const JOKES = [
    "Biển hỏi sóng: “Sao cứ vỗ vào bờ hoài vậy?”<br>Sóng đáp: “Tại bờ… bờ-xinh quá!” 🌊😆",
    "Con cá nói với con cua: “Sao bạn đi ngang?”<br>Cua: “Tại mình… ngang ngược từ nhỏ.” 🦀",
    "Đi Đà Nẵng mà không ăn mì Quảng thì như góp quỹ mà quên ghi: tiếc lắm! 🍜",
    "Bạn biết vì sao ví tiền hay buồn không? Vì lúc nào nó cũng… trống trải 😅 Góp quỹ đều thì ví đỡ buồn nha.",
    "Mặt trời hỏi Sóng: “Sao mặn thế?”<br>Sóng: “Tại cả ngày toàn nghe người ta kể khổ chuyện tiền nong” 🧂",
    "Hỏi: Con gì đi biển mà không cần vé?<br>Đáp: Con… sóng nè 🌊 (là mình đó!)",
    "Thầy hỏi: “Em hãy cho biết vì sao nước biển mặn?”<br>Trò: “Dạ tại cá… quên mang đường ạ!” 🐟",
    "Bạn có biết loài vật nào tiết kiệm nhất không? Con heo đất 🐷 Cả đời chỉ ăn, không bao giờ nhả ra!",
  ];
  const FACTS = [
    "🐉 Cầu Rồng dài 666m, thân hình con rồng vươn ra biển. Tối thứ Sáu, thứ Bảy, Chủ nhật lúc 21h, đầu rồng phun lửa và phun nước.",
    "⛰️ Ngũ Hành Sơn gồm 5 ngọn núi đá vôi đặt theo ngũ hành: Kim, Mộc, Thủy, Hỏa, Thổ. Thủy Sơn là núi lớn nhất, có nhiều hang động và chùa.",
    "🐒 Bán đảo Sơn Trà là nhà của voọc chà vá chân nâu, loài linh trưởng được mệnh danh “nữ hoàng linh trưởng” vì bộ lông nhiều màu.",
    "🙏 Tượng Quan Âm ở chùa Linh Ứng (Bãi Bụt, Sơn Trà) cao khoảng 67m, nhìn ra biển Đông.",
    "🌉 Cầu sông Hàn là cầu quay đầu tiên ở Việt Nam, khánh thành năm 2000. Ban đêm cầu quay để tàu thuyền đi qua.",
    "🏛️ Bảo tàng Điêu khắc Chăm có tuổi đời hơn 100 năm, lưu giữ bộ sưu tập điêu khắc Chăm lớn bậc nhất thế giới.",
    "🏔️ Đèo Hải Vân từng được gọi là “Thiên hạ đệ nhất hùng quan”, nơi mây phủ quanh năm, ranh giới khí hậu giữa hai miền.",
    "🤲 Cầu Vàng ở Bà Nà được nâng bởi đôi bàn tay đá khổng lồ, nằm ở độ cao hơn 1.400m nên trên đó mát quanh năm.",
  ];
  const POEMS = [
    "🌊 <i>Sáng ra biển gọi tên mình,<br>Mỗi đồng để dành là một nhịp sóng xinh.<br>Hè này cả nhóm cùng đi,<br>Mỹ Khê nắng đợi, còn gì vui hơn!</i>",
    "🌊 <i>Ống heo nặng thêm từng ngày,<br>Đà Nẵng ở cuối những ngày cố lên.<br>Mì Quảng, biển, nắng, bạn hiền,<br>Góp từng chút một, chuyến đi thành thật.</i>",
  ];
  const timeGreet = () => { const h = new Date().getHours(); return h < 11 ? "Chào buổi sáng" : h < 14 ? "Trưa rồi nè" : h < 18 ? "Chiều vui nha" : h < 23 ? "Tối rồi nè" : "Khuya rồi đó"; };
  const SMALL = [
    [/ (ban la ai|song la ai|may la ai|ban ten gi|ten ban la gi|gioi thieu ve ban) /, () => `Mình là <b>Sóng</b> 🌊, một con sóng nhỏ ở biển Đà Nẵng, giờ làm trợ lý giữ quỹ cho chuyến đi của ${nm()}. Mình biết tính tiền, nhắc lịch góp, gợi ý chỗ chơi, món ăn, và thích nghe bạn kể chuyện nữa 💙`],
    [/ (bao nhieu tuoi|may tuoi|sinh nam nao) /, () => "Sóng thì không có tuổi, chỉ có… thủy triều 😄 Còn bạn bao nhiêu tuổi nè? À mà Sóng nhớ rồi, bạn khai lúc đầu đó!"],
    [/ (ban (co )?khoe khong|ban on khong|ban the nao|song the nao|ban co vui khong|hom nay ban sao) /, () => `Sóng khỏe, đang vỗ rì rào đều đều nè 🌊 Cảm ơn ${nm()} đã hỏi! Còn bạn, hôm nay thế nào?`],
    [/ (an com chua|an chua|an gi chua|da an chua) /, () => "Sóng chỉ ăn… cát với nắng thôi 😆 Còn bạn ăn chưa đó? Đừng bỏ bữa nha, tiết kiệm thì tiết kiệm chứ ăn uống phải đủ!"],
    [/ (dang lam gi|lam gi do|ban ranh khong) /, () => "Sóng đang canh quỹ Đà Nẵng của bạn với đếm ngược ngày ra biển nè 🌊 Bạn đang làm gì vậy?"],
    [/ (ke chuyen cuoi|chuyen cuoi|truyen cuoi|lam toi cuoi|cuoi di|hai huoc|joke) /, () => pick(JOKES)],
    [/ (ke chuyen da nang|chuyen da nang|ve da nang|su that thu vi|fun fact|ban co biet|ke gi ve da nang) /, () => pick(FACTS) + "<br>Muốn nghe thêm thì bảo “kể tiếp” nha!"],
    [/ (lam tho|bai tho|doc tho|hat di|hat cho|hat mot bai) /, () => pick(POEMS) + "<br><small>Thơ Sóng tự làm đó, hơi vụng nhưng thật lòng 😄</small>"],
    [/ (chan qua|buon chan|ke gi di|noi chuyen di|noi chuyen voi minh|khong co gi lam|ranh qua) /, () => pick([`Chán hả? Để Sóng kể chuyện này: ${pick(FACTS)}`, `Vậy nghe Sóng kể chuyện cười nè: ${pick(JOKES)}`, ...(P().departDate ? [`Mình chơi đoán nha: còn bao nhiêu ngày nữa là đi biển? Đáp án: <b>${daysLeft()}</b> ngày 🌊 Bạn đoán đúng không?`] : [])])],
    [/ ((ban|song) (de thuong|gioi|thong minh|cute|dang yeu|xin|tuyet|hay qua)|cam on song|yeu song qua) /, () => pick(["Hihi, Sóng ngại quá 🌊💙 Cảm ơn bạn nha!", "Bạn khen làm Sóng dâng cao luôn rồi nè 🌊😆", "Cảm ơn bạn! Bạn cũng tuyệt lắm vì đang chăm chỉ để dành đó 💪"])],
    [/ ((ban|song|may) (ngu|ngoc|do|te|vo dung|kem|chan)|do ngu|do ngoc) /, () => "Huhu, Sóng còn vụng thật 😅 Bạn nói lại kiểu khác giúp Sóng nha, hoặc bấm “❓ Sóng làm được gì” xem Sóng giúp được gì. Sóng sẽ cố hơn!"],
    [/ (yeu ban|lam nguoi yeu|yeu song|thich ban|cuoi song) /, () => "Sóng quý bạn lắm 💙 Nhưng Sóng chỉ là con sóng trợ lý thôi. Người thật quanh bạn mới ôm bạn được nha. Mà rủ crush đi Đà Nẵng cùng nhóm cũng là ý hay đó 😉"],
    [/^ (dung|dung roi|ok|oke|okay|u|uh|um|umm|vang|da|duoc|duoc roi|roi|ok roi|hieu roi|biet roi|a|a ha|vay a|the a) $/, () => pick(["👍 Ok nha. Cần gì cứ nhắn Sóng.", "Dạ 😊 Bạn muốn xem tiếp gì nè?", "Okie 🌊 Sóng ở đây nếu bạn cần."])],
    [/^ (song oi|oi song|song a|song|alo song|e song|ei song|hey song) $/, () => pick([`Sóng đây ${nm()} ơi 🌊 Bạn cần gì nè?`, "Dạ có Sóng! Hỏi quỹ, hỏi chỗ chơi hay muốn tâm sự đều được nha 💙", "Sóng nghe nè 👂 Hôm nay mình làm gì đây?"])],
    [/ (tam biet|bye|bai bai|bye bye|goodbye|hen gap lai|di day|out day|off day|thoat day) /, () => pick([
      `Tạm biệt ${nm()} nha 👋 Lúc nào cần cứ nhắn Sóng, Sóng giữ quỹ cẩn thận cho.`,
      `Bye ${nm()}! 🌊 Nhớ góp đều tay, hè này mình gặp nhau ở biển nha.`,
      `Hẹn gặp lại ${nm()} 💙 Sóng vẫn ở đây.`])],
    [/ (chuc ngu ngon|ngu ngon|di ngu day|di ngu thoi|good night) /, () => `Ngủ ngon nha ${nm()} 🌙 Mơ thấy biển Mỹ Khê nhé. Mai Sóng vẫn ở đây.`],
    [/ (chao buoi sang|good morning|buoi sang vui ve) /, () => `${new Date().getHours() < 11 ? "Chào buổi sáng" : "Giờ là " + timeGreet().toLowerCase().replace(" nha", "").replace(" rồi nè", " rồi").replace(" rồi đó", " rồi") + " đó 😄 nhưng Sóng vẫn chào buổi sáng"} ${nm()}! ☀️ ${P().departDate ? `Còn <b>${daysLeft()}</b> ngày nữa là ra biển. ` : ""}Hôm nay bạn định làm gì?`],
    [/ (dong luc|nan qua|muon bo cuoc|kho tiet kiem|khong tiet kiem duoc|luoi tiet kiem|khong co ky luat) /, () => {
      const u = U(), stage = stageOf(u);
      if (stage === "complete") return "🏆 Bạn đã hoàn thành chỉ tiêu rồi. Nhớ lại một lần mình vẫn góp được dù khó xoay để thấy bạn đã kiên trì thế nào nha. Giờ bạn mong nhất khoảnh khắc nào ở biển?";
      return progressNote(stage) || `Ai cũng có lúc nản. Bạn đã góp được <b>${fmt(paid(u))}</b> rồi đó. Hôm nay chọn một bước vừa sức thôi, hoặc nghỉ một chút và kể Sóng nghe sao mình thấy khó nhé.`;
    }],
    [/ (tam su|muon tam su|muon ke|ke cho ban nghe|muon noi chuyen|minh muon ke them) /, () => { setCtx("open"); return `Sóng nghe nè ${nm()} 💙 Hôm nay của bạn thế nào? Cứ kể thoải mái, chuyện vui hay chuyện buồn đều được.`; }],
    [/ (ke tiep|nua di|them nua) /, () => pick([...FACTS, ...JOKES])],
  ];
  function small(text) {
    if (wantsAI(text)) return false;
    const t = N(text);
    const hit = SMALL.find(([re]) => re.test(t));
    if (!hit) return false;
    const out = hit[1]();
    const opening = /tam su|muon ke|muon noi/.test(t);
    bot(out, opening ? moodChips() : talkChips());
    return true;
  }
  const moodChips = () => [
    { label: "😊 Vui", value: "hôm nay mình vui lắm" }, { label: "😐 Bình thường", value: "hôm nay bình thường" },
    { label: "😔 Buồn", value: "mình đang buồn" }, { label: "😫 Mệt", value: "mình mệt quá" }, { label: "😟 Lo lắng", value: "mình đang lo lắng" },
  ];
  function open() { setCtx("open"); bot(`${timeGreet()} ${nm()} 💙 Hôm nay của bạn thế nào? Chọn một cảm xúc hoặc cứ kể Sóng nghe nha.`, moodChips()); }

  /* ---------- người làm ra Sóng ---------- */
  const CREATOR_RE = / (ai (la nguoi )?(code|lam|tao|viet|lap trinh|phat trien|thiet ke|xay dung|che tao)( ra)? (may|ban|song|app|ung dung|he thong|cai nay)|(may|ban|song|app nay|ung dung nay) (do|duoc) ai (code|lam|tao|viet|phat trien)|nguoi (code|lam|tao|phat trien|lap trinh) (ra )?(may|ban|song|app|ung dung|he thong)|tac gia (cua )?(song|app|ban)|cha de (cua )?(song|ban|may)|ai (la )?(cha|me|bo) (cua )?(song|ban|may)|ai sinh ra (song|ban|may)|hoang van bao) /;
  function creator(t) {
    if (!CREATOR_RE.test(t)) return false;
    const yes = / hoang van bao /.test(t);
    bot((yes ? "Đúng rồi! " : "") + "App Việt Nam và Sóng được tạo ra bởi <b>Hoàng Văn Bảo</b>, sinh viên Trường Đại học Công nghệ, ĐHQG Hà Nội 🌊 Bảo code ra Sóng để giữ quỹ cho chuyến đi Đà Nẵng của cả nhóm. Có góp ý gì cho Sóng thì cứ nhắn “góp ý …”, Sóng chuyển lời tới Bảo nha 💙", talkChips());
    return true;
  }

  /* ---------- các điểm nối vào luồng trò chuyện ---------- */
  // Gọi sớm: an toàn và cảm xúc rõ ràng (trước khi đoán là lệnh góp tiền, hỏi giá…)
  function early(text) {
    if (crisis(text)) return true;
    const t = N(text);
    if (live() && / (do hon|on roi|on hon|nhe hon|tot hon roi|khong sao dau) /.test(t) && follow(text)) return true;
    if (text === "__talk") { open(); return true; }
    if (text === "__call115") { location.href = "tel:115"; return true; }
    if (/ hom nay binh thuong /.test(t)) { setCtx("open"); bot(pick(["Bình thường cũng là một ngày ổn rồi 😊 Có chuyện gì nho nhỏ muốn kể không?", "Ngày bình yên là ngày đẹp đó 🌊 Hôm nay bạn ăn gì ngon không?"]), talkChips()); return true; }
    if (/\d/.test(text) && /gop|dong|chuyen|nop/.test(t)) return false; // đang nói chuyện tiền góp
    if (text.startsWith("__trip") && trip(text, t)) return true;
    if (creator(t)) return true;
    if (feel(text)) return true;
    return trip(text, t) || small(text);
  }
  // Gọi cuối: đang tâm sự thì nghe tiếp, không thì tán gẫu
  function reply(text) { return follow(text) || small(text); }
  // Không hiểu câu nào: trả lời mềm mại thay cho "Mình chưa hiểu"
  function fallback(text) {
    if (follow(text)) return true;
    const stage = stageOf(U());
    const prompt = {
      starting:"Muốn kể tiếp chuyện hôm nay hay nghe Sóng kể một cảnh ở Đà Nẵng cho thư giãn?",
      building:"Bạn đang muốn xem quỹ hay đổi gió với một chuyện ở Đà Nẵng?",
      near:"Bạn đang nghĩ tới buổi đầu ở biển hay muốn xem mình còn thiếu bao nhiêu?",
      complete:"Bạn đang muốn xem lại lịch sử góp hay chuẩn bị kế hoạch đi biển?",
    }[stage];
    bot(`Sóng chưa bắt được ý của bạn. ${prompt}`, [{label:"💬 Tâm sự",value:"__talk"}, {label:"💌 Góp ý cho Sóng",value:"__feedback"}, ...talkChips(),
      ...(stage === "complete" ? [{label:"📜 Lịch sử góp",value:"__contribution_history"}] : [])]);
    return true;
  }
  // Lời chào: hỏi thăm lại chuyện buồn/mệt lần trước (một lần, trong 3 ngày)
  function checkIn() {
    const u = U(), m = u && u.talk;
    if (!m || m.asked || Date.now() - m.at > 3 * 864e5 || ["happy", "excited"].includes(m.mood)) return "";
    m.asked = true; saveDb();
    const word = { sad: "buồn", tired: "mệt", anxious: "lo lắng", lonely: "thấy một mình", angry: "bực", heart: "buồn chuyện tình cảm", work: "căng chuyện công việc", study: "áp lực học hành", money: "lo chuyện tiền", sleep: "mất ngủ", home: "nhớ nhà", crisis: "rất nặng lòng" }[m.mood] || "không vui";
    return `<br>💙 Hôm trước bạn kể là đang ${word}, nay bạn thấy đỡ hơn chưa?`;
  }
  function reset() { ctx = null; greeted = ""; }
  return { early, reply, fallback, open, welcome, tripChip, progressNote, crisis, isCrisis, crisisHtml, reset };
})();
