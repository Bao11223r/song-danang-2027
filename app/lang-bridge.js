/* LangBridge: để người không nói tiếng Việt trò chuyện được với Sóng.
   1. Lệnh ngắn quen thuộc ("add 200k", "how much is left") → câu lệnh tiếng Việt tương ứng, chạy qua đúng luật cũ
      nên việc ghi tiền vẫn phải xác nhận như thường.
   2. Đang trả lời khảo sát → đổi số tiền, đơn vị, có/không sang tiếng Việt.
   3. Câu còn lại → hỏi AI, kèm danh mục Đà Nẵng tìm bằng tên tiếng Anh. AI trả lời bằng ngôn ngữ của câu hỏi.
   Giao diện tiếng Việt thì file này không can thiệp gì. Phải tải sau router.js, ai.js, talk.js. */
const LangBridge = (() => {
  const VIET = /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i;
  const CURRENCY = /[$€£¥₩฿]\s*\d|\d\s*(?:usd|eur|gbp|aud|krw|jpy|cny|dollars?|bucks|euros?|pounds?|won|yen|yuan|baht)\b/i;
  const CRISIS = /\b(?:kill(?:ing)? my ?self|suicid\w*|end(?:ing)? (?:my life|it all)|want to die|wanna die|wish i (?:was|were) dead|better off dead|hurt(?:ing)? my ?self|harm(?:ing)? my ?self|self[- ]?harm|(?:don'?t|do not) want to (?:live|be alive|wake up)|no reason to live|can'?t go on (?:living|anymore))\b/i;

  // "500,000" → 500000 · "1.5 million" → 1,5 triệu · "200 thousand" → 200 nghìn
  function money(s) {
    return s.replace(/\d{1,3}(?:,\d{3})+/g, (x) => x.replace(/,/g, ""))
      .replace(/(\d+)\.(\d+)(?=\s*(?:m\b|mil|million))/gi, "$1,$2")
      .replace(/(\d)\s*(?:millions?|mil|m)\b/gi, "$1 triệu").replace(/(\d)\s*(?:thousands?|grand)\b/gi, "$1 nghìn")
      .replace(/(\d)\s*(?:vnd|dong)\b/gi, "$1đ");
  }
  const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12 };
  function survey(text, step) {
    let s = text.trim();
    if (step === "name") return s.replace(/^(?:hi,?\s*)?(?:my name is|my name's|i am|i'm|call me|it's)\s+/i, "").replace(/[.!]+$/, "");
    if (/^(?:skip|pass|not sure|no idea|don'?t know|i don'?t know|any|anything|whatever|you choose|prefer not to say)[.!]*$/i.test(s)) return step === "gender" ? "không muốn nói" : step === "carrier" ? "chưa biết" : "bỏ qua";
    if (/^(?:yes|yeah|yep|sure|ok|okay|of course|yes please)\b/i.test(s)) return "có";
    if (/^(?:no|nope|nah|no thanks)\b/i.test(s)) return "không";
    s = s.replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve)\b/gi, (w) => WORDS[w.toLowerCase()]);
    s = money(s).replace(/(\d+)(?:st|nd|rd|th)\b/gi, "$1");
    const swap = [[/\b(?:monthly|every month|each month|per month|a month)\b/gi, step === "freq" ? "mỗi tháng" : ""], [/\b(?:weekly|every week|each week|per week)\b/gi, "mỗi tuần"], [/\b(?:daily|every day|each day)\b/gi, "mỗi ngày"],
      [/\bmonths?\b/gi, "tháng"], [/\byears? old\b/gi, "tuổi"], [/\b(?:working|employed|i work|i have a job)\b/gi, "đi làm"], [/\b(?:studying|university|college)\b/gi, "sinh viên"],
      [/\b(?:use an? )?estimates?\b/gi, "dùng dự trù tạm"], [/\b(?:separate(?: rooms)?|split)\b/gi, "chia nam và nữ"], [/\b(?:wom[ae]n|girls?|females?)\b/gi, "nữ"], [/\b(?:m[ae]n|guys?|boys?|males?)\b/gi, "nam"], [/\b(?:fly|flight|flying|airplane|aeroplane)\b/gi, "máy bay"], [/\b(?:sleeper bus|bus|coach)\b/gi, "xe khách"], [/\btrain\b/gi, "tàu"], [/\b(?:sleeper|berth)\b/gi, "giường nằm"], [/\bseat\b/gi, "ghế mềm"],
      [/\b(?:shared?|together)\b/gi, step === "transport" ? "đi chung" : "ở chung"], [/\b(?:my own|own|alone)\b/gi, "riêng"], [/\bstars?\b/gi, "sao"], [/\b(?:people|persons?|travell?ers|of us)\b/gi, "người"],
      [/\b(?:beach|sea)\b/gi, "gần biển"], [/\b(?:city )?(?:centre|center|downtown)\b/gi, "trung tâm"], [/\brelax\w*\b/gi, "chill"], [/\b(?:explore|sightseeing)\b/gi, "khám phá"], [/\bphotos?\b/gi, "chụp ảnh"], [/\b(?:food|eat\w*)\b/gi, "ăn uống"], [/\b(?:nightlife|party\w*)\b/gi, "quẩy"],
      [/\b(?:mixed|both)\b/gi, "cả nam và nữ"], [/\bsame (?:gender|sex)\b/gi, "cùng giới"], [/\b(?:about|around|roughly|approximately)\b/gi, "khoảng"], [/^(?:nothing|none)\b/gi, "không cần"]];
    for (const [re, to] of swap) s = s.replace(re, to);
    return s.replace(/\s+/g, " ").trim();
  }

  const AMOUNT = "(\\d[\\d.,]*\\s*(?:k|m|mil|million|thousand|grand|vnd|dong)?)";
  const COMMANDS = [
    [new RegExp("^(?:please |i(?:'ve| have)? |just )*(?:add(?:ed)?|save[ds]?|deposit(?:ed)?|contribute[ds]?|put(?: in)?|paid|pay)(?: in)? " + AMOUNT + "(?: (?:more|to|into|in|for)\\b.*)?[.!]*$", "i"), (h) => "góp " + money(h[1]).trim()],
    [new RegExp("^(?:please )?(?:withdraw|take out|remove) " + AMOUNT + "(?: from .*)?[.!]*$", "i"), (h) => "rút " + money(h[1]).trim() + " khỏi quỹ"],
    [/^(?:show |see |check )?(?:my )?(?:payment|contribution|saving)s? history\b/i, "lịch sử góp"],
    [/\b(?:how much (?:is |do i |have i |we |is still )?(?:still )?(?:left|need|saved|remaining|to go)|how much have (?:i|we) saved)\b|^(?:show |check |my )*(?:progress|fund|balance)\W*$/i, "còn thiếu bao nhiêu"],
    [/^(?:show |see |my |the |payment |saving )*(?:schedule|payment plan)\W*$/i, "lịch đóng"],
    [/^(?:show |see |my |the |daily |our )*(?:itinerary|day plan|trip plan|plan)\W*$/i, "lịch trình"],
    [/^(?:show |see |my |the |trip |total )*(?:costs?|budget|expenses)\W*$|^how much (?:will|does|would) (?:the|my|this|our) (?:whole )?trip cost\b/i, "chi phí"],
    [/^(?:show |see |my )*forecast\W*$/i, "dự báo tiến độ"], [/^(?:undo|delete (?:my |the )?last (?:payment|one))\W*$/i, "hoàn tác"],
    [/^(?:help|what can you do|how (?:do i|to) use (?:this|song|sóng|the app))\W*$/i, "__help"], [/^(?:edit|change|update) (?:my )?(?:details|info|information|profile|answers)\W*$/i, "__edit"],
    [/^(?:change|switch) (?:my |the )?hotel\W*$/i, "đổi khách sạn"], [/^(?:find|show|suggest|recommend|search|look for)(?: me| us)? (?:a |some |the )?(?:good |cheap )?hotels?\W*$|^hotels?\W*$/i, "__advice:start"],
    [/^(?:change|switch) (?:my |the )?(?:transport|flight|airline)\W*$/i, "__edit:travel"], [/^(?:add (?:it |this )?to (?:my )?calendar|(?:set )?reminders?|remind me)\W*$/i, "liên kết lịch"],
    [/^(?:show |open |my |the |a )*(?:packing(?: list)?|checklist|what (?:should|do) i (?:pack|bring))\W*$/i, "__kit:prep"], [/^(?:show |open |my |the |a )*(?:phrase ?book|handbook|useful phrases|currency(?: converter)?|exchange rates?|emergency numbers?)\W*$/i, "__kit:book"],
    [/^(?:open )?settings\W*$/i, "__settings"], [/^(?:sign|log) ?out\W*$/i, "__settings"], [/^join (?:the |a )?group\s*:?\s*([a-z0-9]{6})\W*$/i, (h) => "vào nhóm " + h[1].toUpperCase()],
    [/^(?:hi|hello|hey|good (?:morning|afternoon|evening))(?: (?:there|song|sóng))?\W*$/i, "xin chào"], [/^(?:thanks?|thank you|thx|cheers)(?: (?:so|very) much| a lot)?\W*$/i, "cảm ơn"],
  ];
  function command(text) {
    const s = text.trim();
    if (s.split(/\s+/).length > 12) return null;
    for (const [re, to] of COMMANDS) { const h = re.exec(s); if (h) return typeof to === "function" ? to(h) : to; }
    return null;
  }
  const TRAVEL = /\b(?:da ?nang|hoi an|hanoi|hue|vietnam|beach|hotel|hostel|resort|stay|flight|fly|airport|bus|train|motorbike|scooter|taxi|grab|food|eat|restaurant|noodles?|seafood|coffee|market|museum|bridge|pagoda|temple|island|mountain|cave|night ?market|weather|rain|itinerary|trip|travel|visit|sightseeing|things to do|visa|sunrise|sunset|swim|ticket)\b/i;
  // Thêm tên tiếng Việt vào câu tra danh mục để tìm được "Dragon Bridge" → Cầu Rồng
  function catalogQuery(text) {
    const flat = (s) => " " + s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, " ").trim() + " ";
    const q = flat(text), extra = [];
    for (const { id, en } of SongI18n.pack()?.placeNames?.() || []) {
      const key = flat(en.split(/\s[–(&]/)[0]);
      if (key.trim().length >= 4 && q.includes(key)) extra.push(CATALOG.find((x) => x.id === id)?.name);
    }
    for (const [re, vi] of [[/hotel|resort|hostel|place to stay/, "khách sạn"], [/beach|swim/, "biển"], [/seafood/, "hải sản"], [/\b(?:food|eat|dish|restaurant)/, "món ăn đặc sản"], [/coffee|cafe/, "cà phê"], [/museum/, "bảo tàng"], [/night market/, "chợ đêm"]]) if (re.test(q)) extra.push(vi);
    return [text, ...extra.filter(Boolean)].join(" ");
  }

  function crisis() {
    bot(`Thank you for telling me. I'm really concerned about you, and you don't have to face this alone 💙<br><br>
      <b>If you might hurt yourself or you're in danger, call emergency services now: 115 in Vietnam</b>, or your local number elsewhere. If you can, ask someone nearby to stay with you.<br><br>
      To talk to someone:<br>
      • Find a free helpline in your country: <a href="https://findahelpline.com" target="_blank" rel="noopener">findahelpline.com</a><br>
      • Vietnam, Ngày Mai hotline (hours are limited): <a href="tel:0963061414">096 306 1414</a><br><br>
      Are you safe right now? Is there someone with you?`, [{ label: "📞 115", value: "__call115" }]);
  }
  function offline() {
    bot("The AI helper can't answer right now, so I'd rather not guess. The buttons below still work.", menuChips());
  }
  function toAI(text, fallback = offline, after) {
    if (!SongAI.answer(text, fallback, after)) fallback();
  }

  const active = () => typeof SongI18n !== "undefined" && SongI18n.on();
  const reply0 = reply;
  reply = function (text) {
    const raw = String(text);
    if (!active() || !U() || raw.startsWith("__")) return reply0(text);
    if (CRISIS.test(raw)) { flow = P().onboarded ? null : flow; return crisis(); }
    if (VIET.test(raw)) return reply0(text);
    const asking = flow || editing || proposal || !P().onboarded;
    if (asking) {
      const step = flow || (P().onboarded ? null : nextStep());
      if (step !== "name" && CURRENCY.test(raw)) return bot("I keep the fund in Vietnamese đồng. Please give the amount in đồng, for example “500k” or “12 million”.");
      if (step !== "name" && /\?\s*$/.test(raw) && raw.trim().split(/\s+/).length >= 3 && STEPS.includes(step)) return toAI(raw, () => { offline(); ask(step); }, () => ask(step));
      return reply0(survey(raw, step));
    }
    const cmd = command(raw);
    if (cmd) return reply0(cmd);
    if (/^(?:please |i(?:'ve| have)? |just )*(?:add|save|deposit|contribute|put|paid|pay|withdraw)/i.test(raw) && CURRENCY.test(raw)) return bot("I keep the fund in Vietnamese đồng. Please give the amount in đồng, for example “add 500k”. Nothing was recorded.", menuChips());
    toAI(raw);
  };

  // Câu hỏi không phải tiếng Việt: giữ mạch hội thoại, đính kèm danh mục khi nói về chuyến đi
  let topic = "general", topicOf = null;
  const plan0 = SongBrain.plan;
  SongBrain.plan = (text) => {
    if (!active() || VIET.test(text)) return plan0(text);
    const u = U(), same = topicOf === u;
    if (TRAVEL.test(text) || catalogQuery(text) !== text) topic = "travel";
    else if (!same || String(text).trim().split(/\s+/).length > 7) topic = "general";
    topicOf = u;
    return { domain: topic, intent: "question", route: true, followup: same, transform: false };
  };
  const forAI0 = SongKnow.forAI;
  SongKnow.forAI = (text, opt) => forAI0(active() && !VIET.test(text) ? catalogQuery(text) : text, opt);

  // Bấm nút gợi ý: bong bóng của người dùng hiện đúng chữ đã dịch trên nút
  const handle0 = handle;
  handle = (raw, label) => handle0(raw, label && active() ? SongI18n.t(label) : label);

  return { command, survey, money, crisisWords: CRISIS, catalogQuery };
})();
