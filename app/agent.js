/* Sóng hiểu câu hỏi tốt hơn:
   1. Hiểu teencode, viết tắt: "k/ko" → không, "dc" → được, "bn" → bao nhiêu, "j" → gì, "ntn" → như thế nào…
   2. Hỏi về một địa điểm, món ăn cụ thể: giá, ở đâu, mấy giờ, có gì hay, có hợp mùa không, thêm/bỏ khỏi kế hoạch.
      Nhớ chỗ vừa nói tới, nên hỏi tiếp "chỗ đó mấy giờ mở?", "còn Cầu Rồng thì sao?" vẫn hiểu.
   3. So sánh hai chỗ: "Bà Nà hay Hội An…", "kem bơ với chè sầu cái nào rẻ hơn".
   4. Tính thử: "nếu mỗi tháng góp 1tr thì bao lâu đủ?", "nếu đi xe khách thì tiết kiệm bao nhiêu?",
      "nếu bỏ Bà Nà thì quỹ còn bao nhiêu?", "góp trong 3 tháng thì mỗi tháng bao nhiêu?". */
const Agent = (() => {
  /* ---------- 1. teencode ---------- */
  const SLANG = {
    k: "không", ko: "không", kh: "không", hok: "không", hong: "không", khum: "không", hem: "không", kg: "không", khg: "không",
    dc: "được", "đc": "được", dk: "được", "đk": "được", j: "gì", ji: "gì", bn: "bao nhiêu", bnh: "bao nhiêu", bnhiu: "bao nhiêu",
    ntn: "như thế nào", z: "vậy", dzay: "vậy", zay: "vậy", mk: "mình", mik: "mình", mjk: "mình", mjnh: "mình", r: "rồi", "rùi": "rồi", "ròi": "rồi",
    bh: "bao giờ", bjo: "bao giờ", bgio: "bao giờ", dg: "đang", "đg": "đang", hnay: "hôm nay", thik: "thích", thjk: "thích", iu: "yêu",
    "nhìu": "nhiều", nhiu: "nhiều", wa: "quá", qa: "quá", "qá": "quá", "wá": "quá", lm: "làm", nma: "nhưng mà", nhma: "nhưng mà", cx: "cũng", cg: "cũng",
    vs: "với", ms: "mới", mn: "mọi người", mng: "mọi người", trc: "trước", ns: "nói", ny: "người yêu", ck: "chồng", vk: "vợ",
    oke: "ok", okela: "ok", okie: "ok", oki: "ok", dn: "Đà Nẵng", "đn": "Đà Nẵng", danang: "Đà Nẵng", mq: "mì Quảng", tks: "cảm ơn", "bít": "biết", bik: "biết", bjk: "biết", bjt: "biết", "đj": "đi", nka: "nha", "mún": "muốn", "thui": "thôi", "hôg": "không", thx: "cảm ơn", pls: "giúp mình", plz: "giúp mình",
  };
  // Tách theo từ (không dùng lookbehind để chạy được cả trên iPhone đời cũ)
  function clean(text) {
    const s = String(text);
    if (s.startsWith("__")) return s;
    const parts = s.split(/([\p{L}\p{N}]+)/u);
    for (let i = 1; i < parts.length; i += 2) {
      const w = parts[i], to = SLANG[w.toLowerCase()];
      if (!to) continue;
      // "500 k", "2 tr": là số tiền, giữ nguyên
      if (w.toLowerCase() === "k" && i >= 2 && /\d\s*$/.test(parts[i - 1] + (parts[i - 2] || "")) ) continue;
      if (w.toLowerCase() === "k" && /^\d+$/.test(parts[i - 2] || "") && /^\s*$/.test(parts[i - 1])) continue;
      parts[i] = to;
    }
    return parts.join("").replace(/\bhum nay\b/gi, "hôm nay");
  }

  /* ---------- 2. nhận ra địa điểm, món ăn ---------- */
  const N = (s) => " " + normalized(String(s || "")).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim() + " ";
  const ALIAS = {
    bana: ["ba na", "cau vang", "ba na hills", "golden bridge"], dragon: ["cau rong", "rong phun lua"], mykhe: ["my khe", "bien my khe"],
    sontra: ["son tra", "linh ung", "chua linh ung"], marble: ["ngu hanh son", "thuy son", "dong am phu", "non nuoc"], loveb: ["cau tinh yeu", "ca chep hoa rong"],
    helio: ["helio", "cho dem helio"], chodemst: ["cho dem son tra"], mikazuki: ["mikazuki", "cong vien nuoc"], thantai: ["than tai", "suoi khoang", "nui than tai"],
    cham: ["bao tang cham", "dieu khac cham"], art3d: ["tranh 3d", "3d art", "art in paradise"], cruise: ["du thuyen"], chohan: ["cho han"], chocon: ["cho con"],
    haivan: ["hai van", "deo hai van"], banco: ["ban co", "dinh ban co"], namo: ["nam o", "ran nam o"], hoaphuthanh: ["hoa phu thanh", "truot thac"],
    conga: ["nha tho con ga", "nha tho mau hong"], muinghe: ["mui nghe"], obama: ["bai da obama"], tiensa: ["tien sa", "hai dang"], ghenhbang: ["ghenh bang"],
    apec: ["apec", "canh dieu"], songhan: ["cau song han", "cau quay"], stmarina: ["son tra marina", "santorini"], tranthily: ["tran thi ly"], thuanphuoc: ["thuan phuoc"],
    baibut: ["bai but", "tuong quan am", "quan am"], phamvandong: ["pham van dong"], sontranight: ["son tra ve dem", "son tra dem"], nguhanhvillage: ["lang da", "lang da non nuoc"],
    danangmuseum: ["bao tang da nang"], finearts: ["bao tang my thuat"], hoangsa: ["hoang sa", "nha trung bay hoang sa"], suoiluong: ["suoi luong"], dongdinh: ["dong dinh"],
    miquang: ["mi quang"], bunmam: ["bun mam"], banhtrang: ["banh trang cuon", "banh trang thit heo"], banhxeo: ["banh xeo", "nem lui"], comga: ["com ga"],
    haisan: ["hai san"], bunchaca: ["bun cha ca"], banhmi: ["banh mi"], goica: ["goi ca"], bethui: ["be thui"], banhcanh: ["banh canh"], banhbeo: ["banh beo", "banh nam", "banh loc"],
    oc: ["oc hut", "an oc", "quan oc"], kembo: ["kem bo"], chelien: ["che sau", "che lien", "sau rieng"], cafe: ["ca phe", "cafe", "coffee", "cf"], marinacafe: ["ca phe marina"],
    xoaxoa: ["xoa xoa", "che xoa xoa"], nuocdua: ["dua tuoi", "nuoc dua", "trai dua"], rooftop: ["rooftop", "sky bar", "quay bar"],
  };
  const KEYS = [];
  for (const it of CATALOG) {
    const short = N(it.name.split(/\s[–(&\-:]|\s\(/)[0]).trim();
    const list = new Set([short, ...(ALIAS[it.id] || [])].filter((k) => k && k.length >= 3));
    for (const k of list) KEYS.push([k, it]);
  }
  KEYS.sort((a, b) => b[0].length - a[0].length);
  function findItems(text) {
    let t = N(text);
    const out = [];
    for (const [k, it] of KEYS) {
      if (t.includes(" " + k + " ") && !out.includes(it)) { out.push(it); t = t.replace(" " + k + " ", " # "); }
    }
    return out;
  }

  /* ---------- câu hỏi về một mục ---------- */
  const Q = [
    ["add", / (them|cho vao|bo vao|muon di|muon an|chon|dat|lay) /],
    ["remove", / (bo|xoa|khong di|khong an|loai|bo qua|huy) (?!vao)/],
    ["season", / (co nen|nen di khong|nen an khong|hop mua|hop thang|mua nay|thang \d+ co|troi mua|nang qua|co dep khong) /],
    ["when", / (may gio|gio mo|mo cua|dong cua|luc nao|khi nao|gio nao|buoi nao|sang hay chieu|toi hay sang) /],
    ["where", / (o dau|cho nao|dia chi|duong nao|bao xa|gan dau|cach bao xa|di the nao|di nhu the nao|di sao) /],
    ["price", / (bao nhieu|gia|may tien|het bao|ton bao|ve |re khong|dat khong|mac khong) /],
    ["tip", / (meo|luu y|kinh nghiem|chup anh|goc chup|can mang|mac gi) /],
    ["what", / (la gi|co gi|co gi hay|the nao|ra sao|review|gioi thieu|ke ve|hay khong|ngon khong|dep khong) /],
  ];
  // Bỏ tên địa điểm/món khỏi câu trước khi đoán loại câu hỏi ("kem bơ" không phải "bỏ")
  function strip(text) { let t = N(text); for (const [k] of KEYS) t = t.split(" " + k + " ").join(" # "); return t; }
  const qOf = (text) => { const t = strip(text); const hit = Q.find(([, re]) => re.test(t)); return hit ? hit[0] : null; };
  let last = { items: [], q: null, at: 0 };
  const fresh = () => Date.now() - last.at < 15 * 60e3;
  const priceText = (it) => (it.price ? `khoảng <b>${typeof catalogPrice === "function" ? catalogPrice(it) : fmt(it.price)}</b>/${esc(it.unit)}` : "<b>miễn phí</b>");
  function seasonLine(it) {
    if (typeof Season === "undefined") return "";
    const r = Season.score(it.id), l = Season.label(r.v);
    const verb = it.cat === "food" ? "ăn" : it.cat === "drink" ? "uống" : "đi";
    if (!hasDates()) return esc(Season.summary());
    return `${l === "good" ? "✅ Hợp" : l === "bad" ? "⚠️ Nên cân nhắc khi" : "🙂 Vẫn " + verb + " tốt"} ${l === "bad" ? verb + " " : ""}${Season.monthName()}${r.why ? ": " + esc(r.why) : ""}.`;
  }
  function chipsFor(it) {
    const inPlan = (U().plan[it.id] || 0) > 0;
    return [
      inPlan ? { label: "➖ Bỏ khỏi kế hoạch", value: `bỏ ${it.name.split(/\s[–(&]/)[0]}` } : { label: "➕ Thêm vào kế hoạch", value: `thêm ${it.name.split(/\s[–(&]/)[0]}` },
      { label: "📍 Ở đâu?", value: "chỗ đó ở đâu" }, { label: "🕐 Đi lúc nào?", value: "chỗ đó đi lúc nào đẹp" }, { label: "🌦️ Hợp mùa không?", value: "chỗ đó có nên đi không" },
    ];
  }
  const age = () => typeof DataAge !== "undefined" ? `<br><span class="hint">${esc(DataAge.note())}</span>` : "";
  function answerItem(it, q) {
    const u = U(), qty = u.plan[it.id] || 0, kind = ["food", "drink"].includes(it.cat) ? "món" : "chỗ";
    const head = `${it.emoji} <b>${esc(it.name)}</b>`;
    const desc = it.desc ? esc(it.desc) : "";
    const extra = [it.area && "📍 Khu vực: " + esc(it.area), it.best && "🕐 Đẹp nhất: " + esc(it.best), it.near && "🧭 Gần: " + esc(it.near), it.tip && "💡 " + esc(it.tip)].filter(Boolean);
    const planLine = qty ? `✔️ Đã có trong kế hoạch của bạn${qty > 1 ? ` (× ${qty})` : ""}.` : "Chưa có trong kế hoạch của bạn.";
    switch (q) {
      case "price": return `${head}: ${priceText(it)}.${desc ? `<br><span class="hint">${desc}</span>` : ""}<br>${planLine}${age()}`;
      case "where": return `${head}${it.area ? `<br>📍 ${esc(it.area)}` : ""}${it.near ? `<br>🧭 Gần ${esc(it.near)}` : ""}<br>${desc || "Sóng chưa có địa chỉ chi tiết cho " + kind + " này."}<br><span class="hint">Mở Khám phá, bấm vào ${kind} này để xem ảnh và chỉ đường.</span>`;
      case "when": {
        const h = typeof HOURS !== "undefined" && HOURS[it.id];
        if (h) return `${head}<br>🕐 ${esc(h.text)}${it.best ? `<br>✨ Đẹp nhất: <b>${esc(it.best)}</b>` : ""}<br><span class="hint">Nguồn: ${esc(h.src)}. ${esc(DataAge.note())}</span>`;
        return `${head}${it.best ? `<br>🕐 Đẹp nhất: <b>${esc(it.best)}</b>` : ""}<br>${desc}${!it.best && !/\d+[:h]\d*/.test(desc) ? "<br><span class=\"hint\">Sóng chưa có giờ mở cửa chính thức của chỗ này, bạn kiểm tra trên Google Maps trước khi đi nha.</span>" : ""}`;
      }
      case "season": return `${head}<br>${seasonLine(it)}${typeof Season !== "undefined" && hasDates() && !["food", "drink"].includes(it.cat) ? "<br>" + esc(Season.summary()) : ""}`;
      case "tip": return `${head}<br>${it.tip ? "💡 " + esc(it.tip) : desc}${it.best ? `<br>🕐 Đẹp nhất: ${esc(it.best)}` : ""}`;
      default: return `${head}: ${priceText(it)}.<br>${desc}${extra.length ? "<br>" + extra.join("<br>") : ""}<br>${seasonLine(it)}<br>${planLine}`;
    }
  }
  function changePlan(it, add) {
    const u = U(), before = computePlan(u).fund;
    if (add && (u.plan[it.id] || 0) > 0) return bot(`${it.emoji} <b>${esc(it.name)}</b> đã có trong kế hoạch rồi nha.`, chipsFor(it));
    if (!add && !(u.plan[it.id] || 0)) return bot(`${it.emoji} <b>${esc(it.name)}</b> chưa có trong kế hoạch nên không cần bỏ.`, chipsFor(it));
    const plan = { ...u.plan };
    if (add) plan[it.id] = 1; else delete plan[it.id];
    const after = computePlan({ ...u, plan }).fund, diff = after - before;
    propose(`${add ? "Thêm" : "Bỏ"} ${it.emoji} <b>${esc(it.name)}</b> ${add ? "vào" : "khỏi"} kế hoạch? Quỹ ${diff >= 0 ? "tăng" : "giảm"} <b>${fmt(Math.abs(diff))}</b>, thành <b>${fmt(after)}</b>.${add && typeof Season !== "undefined" ? "<br>" + seasonLine(it) : ""}`, () => {
      u.plan = plan; delete u.shifts;
      commitAction(`Đã ${add ? "thêm" : "bỏ"} ${esc(it.name)}. Quỹ mới ${fmt(after)}.`);
    });
  }
  function compare(a, b) {
    const s = typeof Season !== "undefined" ? [Season.score(a.id), Season.score(b.id)] : [{ v: 0 }, { v: 0 }];
    const cheaper = a.price === b.price ? null : a.price < b.price ? a : b;
    const better = s[0].v === s[1].v ? null : s[0].v > s[1].v ? a : b;
    return `⚖️ <b>${esc(a.name)}</b> hay <b>${esc(b.name)}</b>?<br>` +
      `• ${a.emoji} ${esc(a.name)}: ${priceText(a)}${s[0].why ? " · " + esc(s[0].why) : ""}<br>` +
      `• ${b.emoji} ${esc(b.name)}: ${priceText(b)}${s[1].why ? " · " + esc(s[1].why) : ""}<br>` +
      (cheaper ? `💰 Tiết kiệm hơn: <b>${esc(cheaper.name)}</b> (rẻ hơn ${fmt(Math.abs(a.price - b.price))}). ` : "💰 Hai lựa chọn giá như nhau. ") +
      (better ? `🌦️ Hợp ${Season.monthName()} hơn: <b>${esc(better.name)}</b>.` : "");
  }

  /* ---------- 4. tính thử ---------- */
  function whatIf(text) {
    const t = N(text), u = U();
    if (!/ (neu|gia su|lo nhu|thu tinh|tinh thu|gia dinh) /.test(t) && !/ (bao lau (thi )?du|bao lau moi du|may thang (thi )?du) /.test(t)) return false;
    const fund = computePlan(u).fund, left = remaining(u);
    // đổi phương tiện
    const tv = [["bus", / xe khach | giuong nam | bus /], ["limo", / limo | cabin /], ["train_berth", / tau .*(giuong|nam|khoang) /], ["train_seat", / tau | tau hoa /], ["plane", / may bay | bay /]].find(([, re]) => re.test(t));
    if (tv && TRAVEL_OPTIONS[tv[0]] && tv[0] !== P().travel) {
      const alt = computePlan({ ...u, profile: { ...u.profile, travel: tv[0], carrier: undefined } }).fund, d = alt - fund;
      bot(`🧮 Nếu đi <b>${esc(TRAVEL_OPTIONS[tv[0]].label)}</b> thay cho ${esc((TRAVEL_OPTIONS[P().travel] || {}).label || "phương tiện hiện tại")}: quỹ thành <b>${fmt(alt)}</b>, ${d < 0 ? `<b>tiết kiệm ${fmt(-d)}</b>` : `tốn thêm <b>${fmt(d)}</b>`}.<br><span class="hint">${esc(TRAVEL_OPTIONS[tv[0]].note || "")}</span>`,
        [{ label: "✈️ Đổi phương tiện", value: "__edit:travel" }, ...menuChips().slice(0, 3)]);
      return true;
    }
    // bỏ / thêm một mục
    const items = findItems(text);
    if (items.length && / (bo|khong di|khong an|them|di them|an them) /.test(strip(text))) {
      const plan = { ...u.plan }, add = / (them|di them|an them) /.test(strip(text));
      for (const it of items) { if (add) plan[it.id] = Math.max(1, plan[it.id] || 0); else delete plan[it.id]; }
      const alt = computePlan({ ...u, plan }).fund, d = alt - fund;
      bot(`🧮 Nếu ${add ? "thêm" : "bỏ"} ${items.map((i) => i.emoji + " " + esc(i.name)).join(", ")}: quỹ thành <b>${fmt(alt)}</b> (${d <= 0 ? "giảm" : "tăng"} ${fmt(Math.abs(d))}).`,
        [{ label: add ? "➕ Thêm thật" : "➖ Bỏ thật", value: `${add ? "thêm" : "bỏ"} ${items[0].name.split(/\s[–(&]/)[0]}` }, ...menuChips().slice(0, 3)]);
      return true;
    }
    // góp mỗi kỳ X thì bao lâu đủ
    const r = readNumberReply(text, true), amt = r && r.kind === "exact" ? r.low : 0;
    const per = / (moi tuan|1 tuan|tuan) / .test(t) ? 7 : / (moi ngay|1 ngay|ngay) /.test(t) ? 1 : 30;
    if (amt >= 1000 && / (moi|1) (thang|tuan|ngay) | (thang|tuan|ngay) (gop|dong|de danh) /.test(t)) {
      if (left <= 0) { bot("Bạn đã góp đủ quỹ rồi 🎉 Không cần tính nữa nha!", menuChips()); return true; }
      const n = Math.ceil(left / amt), done = new Date(Date.now() + n * per * 864e5), dep = P().departDate ? new Date(P().departDate + "T00:00:00") : null;
      const unit = per === 30 ? "tháng" : per === 7 ? "tuần" : "ngày", ok = dep && done <= dep;
      bot(`🧮 Còn thiếu <b>${fmt(left)}</b>. Nếu mỗi ${unit} góp <b>${fmt(amt)}</b> thì cần khoảng <b>${n} ${unit}</b>, đủ vào khoảng <b>${done.toLocaleDateString("vi-VN")}</b>.<br>` +
        (!dep ? "Bạn chọn ngày đi ở Tổng quan để mình biết có kịp không nhé." : ok ? `✅ Kịp trước ngày đi (${dep.toLocaleDateString("vi-VN")}).` : `⚠️ Chưa kịp ngày đi ${dep.toLocaleDateString("vi-VN")}. Để kịp, mỗi ${unit} cần khoảng <b>${fmt(Math.ceil(left / Math.max(1, Math.floor((dep - Date.now()) / (per * 864e5))) / 1000) * 1000)}</b>.`),
        menuChips());
      return true;
    }
    // góp trong N tháng thì mỗi tháng bao nhiêu
    const m = / (\d+) thang /.exec(t);
    if (m && / (trong|gop|xong|du) /.test(t)) {
      const n = +m[1];
      if (n >= 1 && n <= 24) { bot(`🧮 Còn thiếu <b>${fmt(left)}</b>. Góp xong trong <b>${n} tháng</b> thì mỗi tháng khoảng <b>${fmt(Math.ceil(left / n / 1000) * 1000)}</b>${P().income ? `, tương đương ${Math.round((left / n / P().income) * 100)}% thu nhập` : ""}.`, [{ label: `⏳ Đặt góp trong ${n} tháng`, value: `góp trong ${n} tháng` }, ...menuChips().slice(0, 3)]); return true; }
    }
    return false;
  }

  /* ---------- điểm vào ---------- */
  /* ---------- câu hỏi chung về chuyến đi ---------- */
  function packing() {
    const m = Season.tripMonth(), x = Season.MONTHS[m];
    const dated = hasDates(), sea = !dated || x.beach >= 1, hot = !dated || x.heat >= 2, rain = !dated || x.rain >= 1;
    const list = [
      "🪪 CCCD (bắt buộc khi đi máy bay, nhận phòng), ít tiền mặt + thẻ/ví điện tử",
      "🔌 Sạc, sạc dự phòng (dưới 20.000mAh mới được mang lên máy bay, để ở hành lý xách tay)",
      "💊 Thuốc cá nhân, thuốc say xe, băng dán",
      sea && "🩱 Đồ bơi, dép lê, khăn mỏng, túi chống nước cho điện thoại",
      hot && "🧴 Kem chống nắng, mũ rộng vành, kính râm, bình nước",
      rain && "☔ Áo mưa mỏng hoặc ô gấp",
      (!dated || !hot) && "🧥 Một áo khoác mỏng cho buổi tối",
      "🏍️ Bằng lái xe máy nếu thuê xe tự lái",
    ].filter(Boolean);
    return `🎒 <b>Đi Đà Nẵng${dated ? ` tháng ${m}` : ""} nên mang:</b><ul>${list.map((x) => `<li>${x}</li>`).join("")}</ul>` +
      `<span class="hint">${dated ? esc(x.text) : "Bạn chưa chọn ngày đi nên mình liệt kê đủ cho cả nắng lẫn mưa"}. Bay giá rẻ thường chỉ có 7kg xách tay, gói đồ gọn cho đỡ tốn phí hành lý nha.</span>`;
  }
  function bestTime() {
    const m = Season.tripMonth(), x = Season.MONTHS[m];
    const good = m >= 2 && m <= 8;
    return `📅 Đà Nẵng đẹp nhất từ <b>tháng 3 đến tháng 8</b>: khô ráo, biển xanh, tắm biển được. ` +
      `Tháng 3–4 nắng dịu, ít đông; tháng 6–7 biển đẹp nhất nhưng nóng và đông, giá phòng cao. ` +
      `Nên tránh tháng 10–11 vì mưa nhiều, có thể có bão.<br>` +
      (!hasDates() ? "Bạn chưa chọn ngày đi, chọn ở Tổng quan nha." : `Chuyến của bạn đang là <b>tháng ${m}</b>: ${esc(x.text.charAt(0).toLowerCase() + x.text.slice(1))}. ` +
      (good ? "Thời điểm này ổn nha 👍" : "Nếu dời được, bạn chọn tháng 3–8 sẽ đẹp hơn. Đổi ngày đi ở mục <b>Tổng quan</b>."));
  }
  function handle(text) {
    if (!U() || !P().onboarded || String(text).startsWith("__")) return false;
    const t = N(text);
    if (!findItems(text).length && / (mang gi|mang theo gi|mang theo nhung gi|chuan bi gi|chuan bi nhung gi|soan do|hanh ly|can mang|nen mang|do dac) /.test(t)) {
      bot(packing(), menuChips()); return true;
    }
    if (/ (thang may|thang nao|mua nao|thoi diem nao|luc nao dep|khi nao dep|di luc nao|di khi nao|mua dep) /.test(t) && !findItems(text).length) {
      bot(bestTime(), [{ label: "🌦️ Thời tiết lúc đi", value: "thời tiết lúc đi" }, ...menuChips().slice(0, 3)]); return true;
    }
    if (/\d/.test(text) && / (gop|dong|nop|chuyen|da chi|da tieu) /.test(t) && !/ (neu|gia su) /.test(t)) return false; // ghi tiền: để luồng góp xử lý
    if (whatIf(text)) return true;
    let items = findItems(text), q = qOf(text);
    // "chỗ đó" và "cho đỡ" giống nhau khi bỏ dấu: có gõ dấu thì xét theo dấu
    const raw = " " + String(text).toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, " ").replace(/\s+/g, " ") + " ";
    const accented = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/.test(raw);
    const pron = accented
      ? / (chỗ đó|chỗ ấy|chỗ này|ở đó|món đó|món này|món ấy|cái đó|cái này|nơi đó|nơi đây|địa điểm đó|điểm đó|ở đây) /.test(raw)
      : / (cho do|cho ay|cho nay|o do|mon do|mon nay|mon ay|cai do|cai nay|noi do|noi day|dia diem do|diem do|o day) /.test(t);
    const other = /^ (con|the con|vay con) .+ (thi sao|the nao|sao|nhi|thi) $/.test(t) || /^ con [a-z ]+ $/.test(t);
    // "thế giá vé bao nhiêu" nối tiếp chỗ vừa nói; "chi phí chuyến đi bao nhiêu", "vé máy bay bao nhiêu" là chủ đề khác
    const otherTopic = / (chi phi|chuyen di|ca chuyen|tong|quy|gop|may bay|xe khach|tau hoa|tau|limo|khach san|phong|lich|hang bay|di lai|an uong|du toan) /.test(t);
    const shortFollow = q && !otherTopic && ["when", "where", "price", "season", "tip"].includes(q) && !/\d/.test(text) &&
      t.trim().split(" ").length <= 7 && / (the|vay|con|the con|thi|ve|gia ve|may gio|o dau|bao nhieu|the nao) /.test(t);
    if (!items.length && (pron || other || shortFollow) && fresh() && last.items.length) items = last.items;
    if (!items.length) return false;
    if (!q && other && fresh()) q = last.q;
    if (items.length >= 2 && / (hay|hoac|voi|so voi|vs|nao re|nao hop|nao ngon|nao dep|cai nao|cho nao) /.test(t)) {
      last = { items, q: "compare", at: Date.now() };
      const named = (it) => { const c = chipsFor(it)[0], nm = it.name.split(/\s[–(&]/)[0]; return { ...c, label: c.label.replace(/ (khỏi|vào) kế hoạch/, "") + " " + nm }; };
    bot(compare(items[0], items[1]), [named(items[0]), named(items[1]), ...menuChips().slice(0, 2)]);
      return true;
    }
    const it = items[0];
    // chỉ nhắc tên mà không hỏi gì: chỉ trả lời khi câu ngắn (tránh bắt nhầm câu dài nói chuyện khác)
    if (!q && t.trim().split(" ").length > 6 && !pron) return false;
    last = { items: [it], q: q || "what", at: Date.now() };
    if (q === "add" || q === "remove") { changePlan(it, q === "add"); return true; }
    bot(answerItem(it, q), chipsFor(it));
    return true;
  }
  // Câu "nếu…, giả sử…" cần được tính thử trước khi bị hiểu nhầm là hỏi tiến độ
  const isWhatIf = (text) => / (neu|gia su|lo nhu|thu tinh|tinh thu) /.test(N(text));
  return { clean, handle, findItems, isWhatIf };
})();
