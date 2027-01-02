/* VNKnow: hiểu câu hỏi về nơi đang đi và lấy đúng dữ liệu (vn-data.js, VNInfo) để trả lời.
   Một bộ hiểu câu dùng cho bốn việc: answer (trả lời khi AI tắt), context (dữ liệu gửi kèm cho AI), suggest (gợi ý câu hỏi tiếp), unverified (soi số tiền AI tự nêu).
   Chủ đề đang nói được suy ra từ lịch sử chat của chuyến (hist), nên đổi chuyến là tự đổi chủ đề. Không dùng DOM hay mạng (tests/vn-know.test.mjs chạy thẳng). */
const VNKnow = (() => {
  /* ---------- so khớp chữ: người dùng gõ có dấu thì phải đúng dấu ("bạn" khác "bản"), gõ không dấu thì bỏ qua dấu ---------- */
  const MARK = /[\u0300-\u036fđ]/;
  // loose: cả câu gõ không dấu, nên chữ không dấu được khớp với chữ có dấu ("chay" trong câu có dấu thì không phải "chảy")
  const words = (s) => { const typed = MARK.test(String(s || "").toLowerCase().normalize("NFD")); return (String(s || "").toLowerCase().normalize("NFC").match(/[\p{L}\p{M}\p{N}]+/gu) || []).map((w) => {
    const d = w.normalize("NFD"); return { n: d.replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d"), a: [...d].sort().join(""), plain: !MARK.test(d), loose: !typed, raw: w };
  }); };
  const cache = new Map(), phrase = (p) => cache.get(p) || (cache.set(p, { strict: p[0] === "!", w: words(p) }), cache.get(p));
  // Vị trí của cụm từ trong câu, -1 nếu không có. "!" ở đầu: chỉ nhận khi gõ đủ dấu (chữ không dấu dễ nhầm, như "cho", "den")
  const at = (q, p) => { const { strict, w } = phrase(p); for (let i = 0; i + w.length <= q.length; i++) if (w.every((x, j) => q[i + j].a === x.a || !strict && q[i + j].plain && q[i + j].n === x.n)) return i; return -1; };
  const has = (q, list) => list.some((p) => at(q, p) >= 0);

  /* ---------- điểm chơi và món ăn của một nơi ---------- */
  const PREFIX = ["bảo tàng", "vườn quốc gia", "làng chài", "làng gốm", "làng rau", "làng đá", "nhà thờ", "thung lũng", "hải đăng", "bán đảo", "đồi chè", "đồi cát", "chợ nổi", "chợ đêm", "hội quán", "thánh địa", "thiền viện", "cáp treo", "địa đạo", "tượng đài", "cố đô", "cột cờ", "đỉnh", "đèo", "bản", "buôn", "đảo", "hòn", "núi", "bãi", "biển", "hồ", "thác", "chùa", "đền", "tháp", "hang", "động", "lăng", "cầu", "vịnh", "đầm", "phá", "suối", "dinh", "phố", "chợ", "làng", "rừng", "ga", "tượng", "mũi", "sông", "gành", "ghềnh"];
  const KINDS = {
    bien: [["biển, đảo", "sea"], ["biển", "!bãi", "bãi biển", "bãi tắm", "tắm biển", "bơi", "beach", "beaches", "swim"], ["biển", "bãi", "vịnh", "đảo", "hòn", "gành", "ghềnh", "bán đảo"]],
    nui: [["núi, đèo", "mountain"], ["núi", "leo núi", "đèo", "trekking", "mountain", "mountains", "hiking"], ["núi", "đỉnh", "đèo", "đồi", "cổng trời", "thung lũng"]],
    thac: [["thác nước", "waterfall"], ["thác", "waterfall", "waterfalls"], ["thác"]],
    ho: [["hồ", "lake"], ["!hồ", "lake", "lakes"], ["hồ", "đầm", "biển hồ"]],
    hang: [["hang động", "cave"], ["hang", "hang động", "!động", "cave", "caves"], ["hang", "động"]],
    rung: [["rừng, thiên nhiên", "forest"], ["rừng", "vườn quốc gia", "thiên nhiên", "forest", "national park", "nature"], ["rừng", "vườn quốc gia"]],
    ditich: [["di tích", "historic site"], ["di tích", "lịch sử", "di sản", "history", "historic", "historical"], ["lăng", "tháp", "nhà tù", "cố đô", "dinh", "thành", "địa đạo"]],
    tamlinh: [["nơi thờ tự", "place of worship"], ["!chùa", "chùa nào", "đi chùa", "ngôi chùa", "đền chùa", "!đền", "nhà thờ", "tâm linh", "pagoda", "pagodas", "temple", "temples", "church"], ["chùa", "đền", "nhà thờ", "thiền viện", "tòa thánh"]],
    baotang: [["bảo tàng", "museum"], ["bảo tàng", "museum", "museums"], ["bảo tàng"]],
    lang: [["bản làng", "village"], ["bản làng", "làng nghề", "!làng", "!bản", "làng nào", "bản nào", "village", "villages"], ["bản", "làng", "buôn"]],
    pho: [["phố", "street area"], ["phố cổ", "phố đi bộ", "dạo phố", "!phố", "old town", "walking street"], ["phố"]],
    cho: [["chợ", "market"], ["!chợ", "đi chợ", "chợ nào", "chợ đêm", "chợ nổi", "market", "markets"], ["chợ"]],
    vuichoi: [["khu vui chơi", "amusement area"], ["vui chơi", "trẻ em", "trẻ con", "công viên", "kids", "children", "theme park"], []],
    checkin: [["điểm chụp ảnh", "photo spot"], ["check in", "checkin", "chụp ảnh", "chụp hình", "sống ảo", "photo", "photos"], []],
  };
  const starts = (q, p) => at(q.slice(0, words(p).length), p) === 0;
  const kindOf = (name) => { const q = words(name); return starts(q, "biển hồ") ? "ho" : Object.keys(KINDS).find((k) => KINDS[k][2].some((p) => starts(q, p))) || ""; };
  const listOf = new Map();
  // Mỗi mục có vài cách gọi: tên đầy đủ, từng vế của tên ghép, bỏ chữ chung ở đầu ("Đỉnh Fansipan" → "Fansipan"), bỏ tên nơi ở cuối ("Bánh mì Hội An" → "bánh mì")
  function items(place) {
    if (listOf.has(place.id)) return listOf.get(place.id);
    const plainOf = (s) => words(s).map((w) => w.n).join(" "), self = plainOf(place.name), own = [self, self.replace(/^tp /, ""), ...place.alias.map(plainOf)], alias = new Set();
    const list = [["s", place.sights], ["f", place.foods]].flatMap(([t, a]) => a.map((name, i) => {
      const names = new Set();
      for (const part of [name, ...name.split(/\s+–\s+|[()]/)].map((x) => x.trim()).filter(Boolean)) {
        const q = words(part), low = part.toLowerCase().split(/\s+/), pre = PREFIX.find((p) => starts(q, p));
        names.add(part.toLowerCase());
        if (pre) { const core = low.slice(words(pre).length).join(" "); names.add(core); if (["đỉnh", "vịnh", "hang", "biển", "bản"].includes(pre) && plainOf(core) !== self) alias.add(core); } // "Fansipan" vừa là tên gọi khác của Sa Pa vừa là đỉnh núi
        const n = plainOf(part), tail = own.find((x) => n.endsWith(" " + x)); if (tail) { const core = low.slice(0, -tail.split(" ").length).join(" "); names.add(core); if (plainOf(core) !== self) alias.add(core); } // "Đại Nội Huế" → "Đại Nội"
      }
      const ok = [...names].filter((x) => { const n = plainOf(x); return x === name.toLowerCase() || alias.has(x) && n.length >= 5 || n && !own.includes(n) && !PREFIX.some((p) => plainOf(p) === n && !p.includes(" ")) && (n.includes(" ") || n.length >= 5); });
      return { key: `${place.id}-${t}${i}`, food: t === "f", name, short: name.split(/\s+[–(]/)[0].trim(), names: ok };
    }));
    listOf.set(place.id, list); return list;
  }
  const info = (x) => typeof VNInfo !== "undefined" && VNInfo.item(x.key) || null;
  const typeOf = (x) => x.food ? "food" : info(x)?.kind || kindOf(x.name);
  // Các mục được nhắc tên, theo thứ tự trong câu. Tên dài xét trước và chiếm chỗ, để "phố cổ" không bị hiểu thành "phở"
  function mentions(place, text) {
    const q = typeof text === "string" ? words(text) : text, hit = [], all = items(place).flatMap((x) => x.names.map((n) => ({ x, n, len: words(n).length, size: n.length }))).sort((a, b) => b.len - a.len || b.size - a.size);
    for (const { x, n, len } of all) for (let i; (i = at(q, n)) >= 0;) { if (!hit.some((h) => h.x === x)) hit.push({ x, i }); for (let j = i; j < i + len; j++) q[j] = gone; }
    return hit.sort((a, b) => a.i - b.i).map((h) => h.x);
  }

  // Che tên các nơi trước khi dò ý: "An" trong "Hoi An" không phải "ăn"
  const gone = { n: "#", a: "#", plain: false, loose: false, raw: "" };
  let spots = null;
  function hidePlaces(q) {
    spots ||= VN_PLACES.flatMap((p) => [p.name, ...p.alias]).map((n) => ({ n, k: words(n).map((w) => w.n) })).map((x) => ({ ...x, mark: VN_PLACES.some((p) => VNEngine.norm(p.name) === x.k.join(" ")) ? gone : { ...gone, n: "@" } })).sort((a, b) => b.k.length - a.k.length);
    for (const { n, k, mark } of spots) for (let i; (i = k.length > 1 ? q.findIndex((_, i) => k.every((x, j) => q[i + j]?.n === x)) : at(q, n)) >= 0;) for (let j = 0; j < k.length; j++) q[i + j] = mark; // "@": tên gọi khác hoặc điểm chưa có dữ liệu riêng, như Sơn Đoòng
    return q;
  }

  /* ---------- người dùng hỏi gì ---------- */
  const ASK = {
    free: ["miễn phí", "không mất tiền", "không tốn tiền", "không mất phí", "không tốn phí", "free"],
    gifts: ["mua gì", "mua quà", "làm quà", "!quà", "quà gì", "mang gì về", "mang về", "souvenir", "souvenirs", "gift", "gifts", "buy"],
    pack: ["mang gì", "chuẩn bị", "mang theo", "đồ đạc", "pack", "bring"],
    note: ["lưu ý", "chú ý", "cẩn thận", "cần biết", "kinh nghiệm", "an toàn", "mẹo", "tips", "careful", "safe", "safety", "watch out"],
    season: ["mùa nào", "mùa", "tháng mấy", "tháng nào", "thời tiết", "!mưa", "có mưa", "hay mưa", "mưa không", "mưa nhiều", "nắng", "lạnh", "nóng", "!bão", "ngập", "weather", "season", "month", "rain", "rainy", "cold", "hot", "storm"],
    compare: ["so sánh", "so với", "hay", "hơn", "khác nhau", "khác gì", "chọn", "or", "vs", "versus", "compare", "better", "difference"],
    price: ["!giá", "giá vé", "giá bao nhiêu", "giá cả", "giá sao", "mấy tiền", "bao nhiêu tiền", "!vé", "vé vào", "vé tham quan", "tốn", "đắt", "rẻ", "how much", "price", "prices", "cost", "costs", "ticket", "tickets", "fee", "cheap", "expensive"],
    when: ["mấy giờ", "giờ nào", "lúc nào", "khi nào", "buổi nào", "sáng hay chiều", "thời điểm", "what time", "when", "best time"],
    hours: ["mở cửa", "đóng cửa", "opening hours", "open", "close"],
    far: ["bao xa", "cách nhau", "cách bao nhiêu", "bao nhiêu km", "how far", "distance"],
    around: ["đi lại", "thuê xe", "di chuyển trong", "di chuyển ở", "đi quanh", "get around", "getting around", "rent"],
    there: ["di chuyển", "đi bằng gì", "máy bay", "xe", "tàu", "đường", "bao xa", "get there", "how do i get", "how to get", "how far", "flight", "bus", "train", "far"],
    food: ["ăn", "món", "đặc sản", "ẩm thực", "quán", "eat", "food", "foods", "dish", "dishes"],
    sights: ["chơi", "đi đâu", "điểm", "tham quan", "xem", "to see", "can i see", "to do", "things to do", "visit", "sights"],
    intro: ["giới thiệu", "có gì hay", "có gì đặc biệt", "nổi tiếng", "kể về", "tell me about", "famous", "special"],
    where: ["ở đâu", "chỗ nào", "đường đến", "where"],
    what: ["là gì", "thế nào", "ra sao", "có gì", "có đẹp", "có ngon", "đáng", "nên đi", "nên thử", "what is", "like", "worth"],
  };
  const COUNT = ["cao bao nhiêu", "dài bao nhiêu", "sâu bao nhiêu", "rộng bao nhiêu", "xa bao nhiêu", "bao nhiêu km", "bao nhiêu mét", "bao nhiêu ngày", "bao nhiêu người", "bao nhiêu tuổi", "bao nhiêu độ", "bao nhiêu phút", "bao nhiêu điểm", "bao nhiêu món"];
  const ONE = ["cái đó", "cái này", "cái ấy", "chỗ đó", "chỗ này", "chỗ ấy", "chỗ đấy", "điểm đó", "điểm này", "nơi đó", "món đó", "món này", "món ấy", "!nó", "that one", "that place", "this one"], OTHER = ["cái kia", "chỗ kia", "điểm kia", "món kia", "cái còn lại", "chỗ còn lại", "the other", "the other one"], ON = ["còn", "thì sao", "what about", "how about"];
  const NTH = [["đầu tiên", "thứ nhất", "số 1", "first one", "the first"], ["thứ hai", "thứ 2", "số 2", "second one", "the second"], ["thứ ba", "thứ 3", "số 3", "third one", "the third"]], UNIT = ["cái", "chỗ", "điểm", "món", "nơi", "one", "the first", "the second", "the third"];
  function asks(q) {
    const s = new Set(Object.keys(ASK).filter((k) => has(q, ASK[k])));
    if (!s.has("price") && has(q, ["bao nhiêu"]) && !has(q, COUNT)) s.add("price");
    if (s.has("gifts")) { s.delete("pack"); s.delete("food"); }
    if (s.has("food") && !has(q, ["mùa", "tháng mấy", "tháng nào", "thời tiết", "weather", "season"])) s.delete("season"); // "món nóng" không phải hỏi thời tiết
    return s;
  }
  // Chữ đệm, không nói lên điều đang tìm
  const STOP = "mua tháng cho mình tôi bạn nhé với của này không được muốn thế nào như nên chơi bao nhiêu giá mấy giờ lúc các những một hai đâu vào đóng cổng mất tiền phí tốn đẹp ngon khác vậy sao rồi thì còn nhỉ bây hiện hỏi hết đắt khoảng tầm hợp nhất kia đây đấy xem ngắm nơi điểm thích chưa gần biết cần hay hơn loại kiểu chỗ mùa người quán gọi thử ừm chút vậy nữa luôn cùng bữa sáng trưa chiều tối đêm ngày buổi đầu đi gì có là ở trong tới đến từ ra về cả tất thứ vài hãy giúp chỉ cứ sẽ đang đã nếu mà bè gia đình nhóm nổi tiếng rẻ and for what how with you can should much does cost price ticket tickets entrance time best there worth open are get where when which good nice place places that this some any the near free see visit need any there here must try local eat food have has had does about want would could tell show give please people who then than your our mine they them was were will shall may might just also very really most more".split(" ").flatMap(words);
  const gist = (q) => q.filter((w) => w.n.length > 2 && !STOP.some((y) => y.a === w.a || w.plain && y.n === w.n)), same = (w, y) => y.a === w.a || w.loose && y.n === w.n;
  // Những chữ còn lại sau khi bỏ chữ đệm và mọi cụm từ app hiểu được: còn chữ nào thì app chưa chắc hiểu đúng câu hỏi
  const KNOWN = () => [...Object.values(ASK), ...Object.values(KINDS).map((k) => k[1]), COUNT, ONE, OTHER, ON, ...NTH].flat();
  function unknown(q) { const rest = [...q]; for (const p of KNOWN()) { const i = at(q, p); if (i >= 0) for (let j = 0; j < phrase(p).w.length; j++) rest[i + j] = gone; } return gist(rest); }
  const OWN = ["food", "sights", "gifts", "note", "pack", "season", "around", "there", "intro"]; // hỏi chung cả nơi, không phải về một mục
  const LEAD = ["price", "when", "where", "what", "free", "hours"];
  // Gộp câu đang hỏi với chủ đề gần nhất: trả về các mục đang nói tới và ý hỏi
  function resolve(place, text, st) {
    const q = words(text), named = mentions(place, q), want = asks(hidePlaces(q)), kinds = Object.keys(KINDS).filter((k) => has(q, KINDS[k][1])); let keys = named, lost = false;
    const nth = has(q, UNIT) ? NTH.findIndex((p) => has(q, p)) : -1, on = has(q, ON), other = has(q, OTHER), one = has(q, ONE);
    if (!named.length) {
      if (nth >= 0) { keys = st.listed.slice(nth, nth + 1); lost = !keys.length; }
      else if (other) { keys = st.focus[1] ? [st.focus[1]] : []; lost = !keys.length; }
      else if (want.has("compare") && has(q, ["so sánh", "compare", "nên chọn", "better"])) keys = st.focus.slice(0, 2);
      else if (one) { keys = st.focus.slice(0, 1); lost = !keys.length && !st.listed.length; }
      else if (!kinds.length && !OWN.some((k) => want.has(k)) && LEAD.some((k) => want.has(k)) && !gist(q).length && !q.some((w) => w === gone || w.n === "@") && !has(q, ["chỗ nào", "nơi nào", "điểm nào"])) keys = st.focus.filter((x) => !x.food || !want.has("when") && !want.has("hours")).slice(0, 1);
    } else if (named.length === 1 && want.has("compare") && has(q, ["so với", "so sánh", "hơn", "compare", "better", "vs"])) { const o = st.focus.find((x) => x !== named[0]); if (o) keys = [named[0], o]; }
    const clear = [...want].some((k) => LEAD.includes(k) || k === "compare" || k === "far");
    if (keys.length && !clear && on && st.want) for (const k of st.want) want.add(k); // "còn Bản Cát Cát thì sao" sau khi hỏi giá: vẫn là hỏi giá
    return { q, want, keys, kinds, lost, about: one || other || nth >= 0 };
  }
  const fresh = () => ({ focus: [], listed: [], want: null, done: new Map(), asked: new Set() });
  function step(place, st, text, answer = "") {
    const r = resolve(place, text, st), said = mentions(place, answer);
    const lead = [...r.want].filter((k) => LEAD.includes(k)); if (lead.length) st.want = lead;
    for (const k of r.want) st.asked.add(k);
    if (r.want.has("when") && !r.keys.length) st.asked.add("season");
    if (r.keys.length) { st.focus = [...new Set([...r.keys, ...st.focus])].slice(0, 4); st.listed = said.length > 1 ? said : r.keys; for (const x of r.keys) st.done.set(x.key, new Set([...(st.done.get(x.key) || []), ...(r.keys.length > 1 || [...r.want].some((k) => ["price", "free", "when", "hours", "far"].includes(k)) ? [...r.want].filter((k) => k !== "compare" || r.keys.length > 1) : ["price", "when", "what"]), ...(r.keys.length > 1 && r.want.has("compare") ? ["price", "when"] : [])])); }
    else if (said.length === 1) { st.focus = [said[0], ...st.focus.filter((x) => x !== said[0])].slice(0, 4); st.listed = said; }
    else if (said.length > 1) { st.focus = []; st.listed = said; }
    return st;
  }
  function topic(place, hist = []) {
    const st = fresh();
    for (let i = 0; i < hist.length; i++) if (hist[i].role === "user") step(place, st, hist[i].text, hist[i + 1]?.role === "assistant" ? hist[i + 1].text : "");
    return st;
  }

  /* ---------- diễn đạt ---------- */
  const money = (n, en) => en ? "₫" + n.toLocaleString("en-US") : n.toLocaleString("vi-VN") + "đ", hostOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };
  // Luôn nói rõ giá từ đâu: đã tra ở nguồn nào, hay chỉ là ước tính
  function priceText(x, en) {
    const p = info(x)?.price, L = (vi, e) => en ? e : vi, host = p && hostOf(p.url); if (!p) return L("chưa có giá", "no price yet");
    if (p.free) return host ? L(`miễn phí (đã tra ở ${host})`, `free (checked at ${host})`) : L("miễn phí (chưa tra nguồn)", "free (not checked at a source)");
    if (p.lo == null) return L("có phí, chưa rõ mức", "there is a fee, amount unknown");
    const v = p.lo === 0 ? L(`miễn phí đến ${money(p.hi)}`, `free to ${money(p.hi, 1)}`) : p.lo === p.hi ? money(p.lo, en) : en ? `${money(p.lo, 1)}–${money(p.hi, 1)}` : `${money(p.lo).slice(0, -1)}–${money(p.hi)}`;
    return host ? L(`${v} (giá đã tra ở ${host})`, `${v} (checked at ${host})`) : L(`khoảng ${v} (ước tính)`, `about ${v} (estimate)`);
  }
  // Câu trong mô tả nói giá tính theo gì ("Giá mỗi xiên", "giá cho cáp treo khứ hồi"): thiếu câu này thì con số dễ bị hiểu sai
  const basis = (x) => String(info(x)?.desc || "").split(/(?<=[.!?])\s+/).find((t) => /(^|[\s,])(giá|vé|phí|tính riêng|thuê cả|prices?|tickets?|fees?|per)(?=[\s,.])/i.test(t)) || "";
  const first = (s, n = 110) => { const t = String(s || "").split(/(?<=[.!?])\s+/)[0]; return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t; };
  const dot = (s) => s && !/[.!?…]$/.test(s) ? s + "." : s, low1 = (s) => s && s[0].toLowerCase() + s.slice(1);
  const kindName = (x, en) => x.food ? en ? "food" : "món ăn" : KINDS[typeOf(x)]?.[0][en ? 1 : 0] || "";
  const viNote = (s, en, d) => en && d?.lang !== "en" ? `Note in Vietnamese: “${s.replace(/\.$/, "")}”` : s;
  const q2 = (d) => d.lang === "en" ? low1(d.when.replace(/\.$/, "")) : `“${d.when}”`; // ghi chú chưa dịch thì để trong ngoặc kép
  function tell(x, en) {
    const d = info(x), L = (vi, e) => en ? e : vi, kind = kindName(x, en);
    if (!d) return L(`${x.name} có trong danh sách ${x.food ? "món nên thử" : "điểm chơi"} nhưng mình chưa có mô tả và giá.`, `${x.name} is on the list, but I don't have a description or price yet.`);
    return [en ? `${x.name}${kind ? ` (${kind})` : ""}.` : "", d.desc ? en ? dot(viNote(d.desc, en, d)) : `${x.name}: ${dot(d.desc)}` : en ? "" : `${x.name}${kind ? ` (${kind})` : ""}.`, `${L("Giá", "Price")}: ${priceText(x, en)}.`, d.when ? L(`Nên đi: ${low1(dot(d.when))}`, `Best time: ${q2(d)}.`) : ""].filter(Boolean).join(" ");
  }
  function rows(list, en, max = 5) {
    const line = (x) => { const d = info(x), b = basis(x), more = (!en || d.lang === "en") && b && d.price.lo != null && !d.price.free && !dot(first(d.desc)).includes(b) ? " " + dot(b) : ""; return `• ${x.name}${d?.desc && (!en || d.lang === "en") ? `: ${dot(first(d.desc))}` : en && kindName(x, en) ? ` (${kindName(x, en)}).` : d ? "." : ""}${d ? ` ${en ? "Price" : "Giá"}: ${priceText(x, en)}.${more}` : ""}`; };
    return list.slice(0, max).map(line).join("\n") + (list.length > max ? "\n" + (en ? `${list.length - max} more under Explore: ` : `Còn ${list.length - max} mục nữa: `) + list.slice(max).map((x) => x.name).join(", ") + "." : "");
  }
  function versus([a, b], en) {
    const L = (vi, e) => en ? e : vi, A = info(a), B = info(b), out = [tell(a, en), tell(b, en)], pa = A?.price, pb = B?.price, tips = [];
    if (pa?.lo != null && pb?.lo != null) { if (pa.hi < pb.lo) tips.push(L(`${a.short} đỡ tốn hơn`, `${a.short} costs less`)); else if (pb.hi < pa.lo) tips.push(L(`${b.short} đỡ tốn hơn`, `${b.short} costs less`)); else tips.push(L("giá hai bên ngang tầm nhau", "prices are similar")); }
    const ka = kindName(a, en), kb = kindName(b, en); if (ka && kb && ka !== kb) tips.push(L(`thích ${ka} thì chọn ${a.short}, thích ${kb} thì chọn ${b.short}`, `choose ${a.short} for ${ka}, ${b.short} for ${kb}`));
    if (tips.length) out.push(L("Tóm lại: ", "In short: ") + tips.join("; ") + ".");
    return out.join("\n");
  }
  const TRY_MAP = ["Bạn bấm vào mục này ở Khám phá để mở bản đồ nhé.", "Open it under Explore to see the map."];

  /* ---------- trả lời không cần AI. Trả về "" khi không chắc hiểu đúng ---------- */
  // o: { en, season(), pack(), there() } là các câu do SongTrip dựng từ ngày đi, nơi xuất phát và nhân vật
  function answer(place, text, hist = [], o = {}) {
    const en = Boolean(o.en), L = (vi, e) => en ? e : vi, st = topic(place, hist), { q, want, keys, kinds, lost } = resolve(place, text, st), all = items(place), P = typeof VNInfo !== "undefined" && VNInfo.place(place.id) || {};
    const say = VN_GUIDES[place.guide].say, lead = (s) => s && `${L(...say[(hist.length >> 1) % say.length])} ${s}`; // luân phiên câu mở đầu
    if (lost) return L(`Bạn đang nhắc tới chỗ nào nhỉ? Nói tên giúp mình nhé, ví dụ ${all[0].name} hoặc ${all[1].name}.`, `Which one do you mean? Tell me the name, for example ${all[0].name} or ${all[1].name}.`);
    if (keys.length) {
      if (want.has("far")) return lead(L(`Mình chưa có quãng đường chính xác tới ${keys.map((x) => x.name).join(" và ")}. ${TRY_MAP[0]}`, `I don't have an exact distance for ${keys.map((x) => x.name).join(" and ")}. ${TRY_MAP[1]}`));
      if (keys.length > 1) return lead(want.has("compare") ? versus(keys, en) : want.has("price") || want.has("free") ? "\n" + keys.map((x) => `• ${x.name}: ${priceText(x, en)}.`).join("\n") : "\n" + keys.slice(0, 4).map((x) => "• " + tell(x, en)).join("\n"));
      const x = keys[0], d = info(x), out = [];
      if (want.has("hours")) out.push(L(`Mình chưa có giờ mở cửa đã kiểm tra của ${x.name}, bạn xem lại ở trang chính thức trước khi đi.`, `I don't have checked opening hours for ${x.name}. Please look at its official page before you go.`));
      if (want.has("price") || want.has("free")) out.push(`${x.name}: ${priceText(x, en)}.` + (basis(x) && d.price.lo != null && !d.price.free ? " " + dot(viNote(basis(x), en, d)) : "") + (d?.price?.url ? " " + L("Giá có thể đổi, bạn xem lại trước khi đi.", "Prices change, so check before you go.") : ""));
      if (want.has("when") || want.has("hours") || want.has("season")) { if (d?.when) out.push(L(`Nên đi ${x.short}: ${low1(dot(d.when))}`, `Best time for ${x.short}: ${q2(d)}.`)); else if (want.has("when") && !want.has("hours")) out.push(L(`Mình chưa có ghi chú về giờ đẹp của ${x.name}.`, `I don't have a note on the best time for ${x.name}.`)); if (want.has("season") && o.season) out.push(o.season(text)); }
      if (!out.length) { out.push(tell(x, en)); if (want.has("where")) out.push(L(...TRY_MAP)); }
      return lead(out.join(" "));
    }
    if (want.has("gifts")) { if (P.gifts) return lead(L(`Mang về làm quà: ${low1(dot(P.gifts))} Nhớ hỏi giá trước khi mua.`, `Souvenirs from ${place.name}: ${P.lang === "en" ? P.gifts.replace(/\.$/, "") : `“${P.gifts}”`}. Ask the price before you buy.`)); return lead(L(`Mình chưa có gợi ý quà riêng ở ${place.name}. Món ở đây có ${place.foods.join(", ")}.`, `I don't have souvenir notes for ${place.name} yet. Local food: ${place.foods.join(", ")}.`)); }
    if (want.has("pack")) return o.pack ? lead(o.pack()) : "";
    if (want.has("note")) return lead([P.note && (en ? dot(viNote(P.note, en, P)) : dot(P.note)), ...(en ? [] : VN_GUIDES[place.guide].tips.slice(0, P.note ? 1 : 3))].filter(Boolean).join(" ") || (o.pack ? o.pack() : ""));
    if (has(q, ["khách sạn", "homestay", "chỗ ở", "nhà nghỉ", "resort", "hotel", "hotels", "hostel"])) return lead(L(`mình chưa có danh sách phòng đã kiểm chứng ở ${place.name}. Mở Khám phá → Khách sạn để xem giá mới nhất; mức dự trù nằm ở Kế hoạch.`, `I don't have a verified room list for ${place.name}. Open Explore → Hotels for current prices; the estimate is under Plan.`));
    // Tìm theo điều được nhắc trong mô tả: "chỗ nào ngắm hoàng hôn"
    const ask = unknown(q), vague = !LEAD.concat(OWN).some((k) => want.has(k)), near = ask.length ? all.filter((x) => { const d = info(x), own = d && words([x.name, d.desc, d.when].join(" ")), n = d ? ask.filter((w) => own.some((y) => same(w, y))).length : 0; return n === ask.length && (n > 1 ? ask.some((w, i) => i && own.some((y, j) => j && same(w, y) && same(ask[i - 1], own[j - 1]))) : !vague); }) : [];
    if (near.length && !kinds.length && (vague || ["sights", "food", "where", "when", "what", "free"].some((k) => want.has(k)) && !want.has("there") && !want.has("around"))) return lead(L("theo ghi chú của mình thì có:\n", "from my notes:\n") + near.slice(0, 5).map((x) => "• " + tell(x, en)).join("\n"));
    // Hỏi về một nhóm mục: món ăn, loại điểm (biển, chùa…), miễn phí, giá, giờ
    const food = want.has("food"), season = want.has("season") || want.has("when") && !food && !kinds.length && !has(q, ["mấy giờ", "giờ nào", "lúc nào", "buổi nào", "what time"]);
    if (season) return o.season ? lead(o.season(text)) : "";
    // Còn chữ chưa hiểu ("ăn chay", "xe lăn"): nói chưa có dữ liệu, không đưa danh sách chung chung
    const none = () => { const what = ask.slice(0, 4).map((w) => w.raw).join(" "); return lead(L(`mình chưa có dữ liệu về “${what}” ở ${place.name} nên không dám đoán. Bạn tìm trên bản đồ hoặc hỏi chỗ ở giúp nhé.`, `I don't have data about “${what}” in ${place.name}, so I won't guess. Try a map search or ask where you're staying.`)); };
    if (ask.length && (food || want.has("sights") )) return none();
    const byPrice = (a, b) => (info(a)?.price?.lo ?? 1e12) - (info(b)?.price?.lo ?? 1e12);
    let list = food ? all.filter((x) => x.food) : all.filter((x) => !x.food);
    if (want.has("free") && !food) {
      const pool = kinds.length ? list.filter((x) => kinds.includes(typeOf(x))) : list, free = pool.filter((x) => info(x)?.price?.free);
      if (free.length) return lead(L("theo ghi chú trong app, mấy chỗ này không mất vé:\n", "the app notes say these are free to enter:\n") + rows(free, en));
      return lead(pool.some((x) => info(x)) ? L(`trong danh sách ở ${place.name}, mình chưa thấy chỗ nào được ghi là miễn phí.`, `nothing on my ${place.name} list is marked as free.`) : L(`mình chưa có dữ liệu giá của các điểm ở ${place.name} nên không dám nói chỗ nào miễn phí.`, `I don't have price data for ${place.name} yet, so I can't say what is free.`));
    }
    if (kinds.length && !food && !want.has("around") && !(want.has("there") && !want.has("sights"))) {
      const pick = list.filter((x) => kinds.includes(typeOf(x))), what = kinds.map((k) => KINDS[k][0][en ? 1 : 0]).join(", ");
      if (pick.length) return lead(L(`về ${what} ở ${place.name} có:\n`, `for ${what} in ${place.name}:\n`) + rows(want.has("price") ? [...pick].sort(byPrice) : pick, en));
      if (kinds.some((k) => !["vuichoi", "checkin"].includes(k))) return lead(L(`danh sách ở ${place.name} chưa có mục nào thuộc loại ${what}. Ở đây có ${place.sights.slice(0, 4).join(", ")}.`, `my ${place.name} list has nothing under ${what}. It does have ${place.sights.slice(0, 4).join(", ")}.`));
    }
    if (food) { if (want.has("price")) list = [...list].sort(byPrice); return lead(L("nên thử:\n", "try these:\n") + rows(list, en) + "\n" + L("Mình chưa có danh sách quán đã kiểm chứng ở đây.", "I don't have a verified list of restaurants here.")); }
    if (o.there && (want.has("far") || want.has("there") && VNEngine.parse(text).fromPlace)) { const s = o.there(text); if (s) return lead(s); }
    if (want.has("around") && P.around) return lead(L(dot(P.around), dot(viNote(P.around, en, P))));
    if ((want.has("there") || want.has("around")) && o.there) { const s = o.there(text); if (s) return lead(s); }
    if (want.has("price")) { const some = st.listed.length && !ask.length ? st.listed : list.filter((x) => info(x)).sort(byPrice); return lead(some.some((x) => info(x)) ? (ask.length || q.some((w) => w.n === "@") ? L("mình chưa có giá đúng thứ bạn hỏi. Giá đang có:\n", "I don't have that exact price. Prices I have:\n") : L("giá mình đang có:\n", "prices I have:\n")) + some.slice(0, 7).map((x) => `• ${x.name}: ${priceText(x, en)}.`).join("\n") : L(`mình chưa có giá từng điểm ở ${place.name}. Phần ước tính cả chuyến nằm ở mục Kế hoạch.`, `I don't have item prices for ${place.name} yet. The trip estimate is under Plan.`)); }
    if (want.has("when")) { const t = list.filter((x) => info(x)?.when); if (t.length) return lead(L("giờ hợp để ghé:\n", "good times to go:\n") + t.slice(0, 6).map((x) => `• ${x.name}: ${en ? q2(info(x)) + "." : low1(dot(info(x).when))}`).join("\n")); return o.season ? lead(o.season(text)) : ""; }
    if (want.has("intro") && P.intro) return lead(en ? `${place.name}: ${dot(viNote(P.intro, en, P))} Sights: ${place.sights.slice(0, 4).join(", ")}.` : `${dot(P.intro)} Nổi bật có ${place.sights.slice(0, 4).join(", ")}.`);
    if (want.has("sights") || want.has("intro")) return lead(L(`${place.name} có:\n`, `in ${place.name}:\n`) + rows(list, en) + "\n" + L("Lịch từng ngày nằm ở mục Kế hoạch.", "The day-by-day plan is under Plan."));
    return "";
  }

  /* ---------- dữ liệu gửi kèm cho AI: chỉ mục liên quan, có giới hạn; máy chủ kiểm tra và cắt lại lần nữa ---------- */
  const cut = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; };
  function context(place, text, hist = [], inPlan = () => false) {
    if (typeof VNInfo === "undefined") return {};
    const st = topic(place, hist), r = resolve(place, text, st), out = {}, P = VNInfo.place(place.id);
    if (P) out.about_place = [["Giới thiệu", P.intro], ["Đi lại tại chỗ", P.around], ["Quà", P.gifts], ["Lưu ý", P.note]].filter(([, v]) => v).map(([k, v]) => `${k}: ${cut(v, 150)}`).join(" | ");
    const key = gist(r.q), broad = OWN.some((k) => r.want.has(k)) || r.kinds.length;
    const score = (x) => {
      const d = info(x); if (!d || r.want.has("food") && !x.food && !r.keys.includes(x)) return 0; let s = r.keys.includes(x) ? 20 : !broad && st.focus[0] === x ? 4 : 0;
      if (r.kinds.includes(d.kind)) s += 5; if (!x.food && r.want.has("free") && d.price.free) s += 5;
      if (r.want.has("food") ? x.food : r.want.has("sights") && !x.food) s += 3;
      if (!r.keys.length && (r.want.has("price") && d.price.lo != null || r.want.has("when") && d.when)) s += st.listed.includes(x) ? 4 : 1;
      const own = words([x.name, d.desc, d.when].join(" ")); s += key.filter((w) => own.some((y) => same(w, y))).length;
      return s && s + (inPlan(x.key) ? .5 : 0);
    };
    const pick = items(place).map((x) => ({ x, s: score(x) })).filter((y) => y.s > 0).sort((a, b) => b.s - a.s).slice(0, 6);
    if (pick.length) out.details = pick.map(({ x }) => { const d = info(x); return cut([`${x.name}${d.desc ? ": " + cut(d.desc, 130) : ""}`, "giá: " + priceText(x) + (basis(x) && !cut(d.desc, 130).includes(basis(x)) ? `; ${cut(basis(x), 60)}` : ""), d.when && "nên đi: " + cut(d.when, 50)].filter(Boolean).join(" | "), 260); });
    const about = r.keys.length ? r.keys : st.focus.slice(0, 1); if (about.length) out.talking_about = about.map((x) => x.name).join(", ");
    return out;
  }

  /* ---------- gợi ý câu hỏi tiếp theo ---------- */
  // o: { dated: đã chọn ngày đi, soon: sắp đi }. Trả về bốn cặp [tiếng Việt, tiếng Anh]
  function suggest(place, hist = [], o = {}) {
    const st = topic(place, hist), x = st.focus[0], d = x && info(x), P = typeof VNInfo !== "undefined" && VNInfo.place(place.id), all = items(place), out = [];
    if (x && hist.length) {
      const done = st.done.get(x.key) || new Set(), mate = all.find((y) => y.food === x.food && y !== x && (y === st.focus[1] || typeOf(y) === typeOf(x))) || all.find((y) => y.food === x.food && y !== x);
      if (d && !done.has("price") && !done.has("free")) out.push([`${x.short} giá bao nhiêu?`, `How much is ${x.short}?`]);
      if (d?.when && !done.has("when")) out.push([`Mấy giờ nên đi ${x.short}?`, `What time is best for ${x.short}?`]);
      if (d && mate && !done.has("compare")) out.push([`So sánh ${x.short} với ${mate.short}`, `Compare ${x.short} with ${mate.short}`]);
      if (!d && !done.has("what")) out.push([`${x.short} có gì?`, `What is ${x.short} like?`]);
      out.splice(2);
    }
    const Q = { season: ["Nên đi mùa nào?", "When should I go?"], food: ["Ăn gì ngon?", "What should I eat?"], sights: ["Chơi ở đâu?", "What is there to see?"], pack: ["Cần mang gì?", "What should I pack?"], free: ["Ở đâu miễn phí?", "What is free?"], note: ["Cần lưu ý gì?", "Any safety tips?"], gifts: ["Mua gì về làm quà?", "What souvenirs should I buy?"], around: ["Đi lại ở đó thế nào?", "How do I get around?"] };
    const can = { free: all.some((y) => !y.food && info(y)?.price.free), gifts: P?.gifts, around: P?.around };
    const order = [...(o.soon ? ["pack", "note"] : o.dated ? [] : ["season"]), "food", "sights", "pack", "free", "note", "gifts", "around", "season"].filter((k, i, a) => a.indexOf(k) === i && (!(k in can) || can[k]));
    for (const k of [...order.filter((k) => !st.asked.has(k)), ...order.filter((k) => st.asked.has(k))]) if (out.length < 4) out.push(Q[k]);
    return out;
  }

  /* ---------- AI nêu số tiền không có trong dữ liệu đã gửi thì app phải nói rõ ---------- */
  const UNIT_VND = { k: 1e3, "nghìn": 1e3, "ngàn": 1e3, tr: 1e6, "triệu": 1e6, thousand: 1e3, million: 1e6 };
  function amounts(text) {
    const out = [], s = String(text || "").normalize("NFC").toLowerCase();
    for (const m of s.matchAll(/(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d{1,2})?)(?:\s*(?:-|–|đến|to)\s*(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d{1,2})?))?\s*(nghìn|ngàn|triệu|thousand|million|đồng|vnd|tr|k|đ)(?![\p{L}])/gu)) for (const v of [m[1], m[2]]) if (v) {
      const big = /[.,]\d{3}/.test(v), n = big ? Number(v.replace(/[.,]/g, "")) : Number(v.replace(",", ".")) * (UNIT_VND[m[3]] || 1); if (n >= 1000) out.push(Math.round(n));
    }
    return out;
  }
  function unverified(reply, ...known) {
    const raw = known.map((x) => typeof x === "string" ? x : JSON.stringify(x)).join(" "), ok = new Set([...amounts(raw), ...(raw.match(/\d{4,}/g) || []).map(Number)]);
    return amounts(reply).filter((n) => !ok.has(n));
  }
  const names = (place) => items(place).map((x) => x.name);
  // Câu này hỏi gì: dùng để quyết định ai trả lời khi nhắc tới nơi khác
  const about = (place, text) => { const r = resolve(place, text, fresh()); return { want: r.want, keys: r.keys.map((x) => x.key) }; };
  return { answer, about, context, suggest, unverified, mentions: (p, t) => mentions(p, t).map((x) => x.key), topic, names, priceText: (key, en) => priceText({ key }, en) };
})();
