/* SongKnow: Sóng biết hệ thống có gì và lấy ra đúng thứ người dùng cần.
   Gom mọi dữ liệu có sẵn trong app thành một chỉ mục:
     - cẩm nang CATALOG (địa điểm, điểm check-in, món ăn, đồ uống: giá, khu vực, mô tả, mẹo, giờ mở cửa HOURS)
     - khách sạn đã tra giá HOTEL_DATA và danh bạ khách sạn HOTEL_DIRECTORY
     - phương tiện TRAVEL_OPTIONS, các tính năng của app
   Dùng để: trả lời câu hỏi đích danh ("Bà Nà mấy giờ mở", "Chợ Cồn ở đâu"), lọc theo loại ("ăn gì ngon",
   "chỗ check-in miễn phí", "đi đâu buổi tối", "trời mưa chơi đâu"), giới thiệu "Sóng làm được gì",
   và gửi các mục liên quan nhất kèm câu hỏi cho AI để AI trả lời theo dữ liệu thật của app. */
const SongKnow = (() => {
  const N = (s) => " " + normalized(String(s || "")).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim() + " ";
  const STOP = new Set("la co khong gi nao o dau di an the nao bao nhieu cho toi minh ban song voi va cua mot nhung cac de thi ma nhe nha a oi vay sao hay duoc rat qua lam".split(" "));
  const words = (s) => N(s).trim().split(" ").filter((w) => w.length > 1 && !STOP.has(w));
  const CAT_WORD = { place: "địa điểm", photo: "điểm check-in", food: "món ăn", drink: "đồ uống" };
  let index = null;

  function keysFor(name) {
    const full = N(name).trim();
    const short = N(String(name).split(/\s[–(&:\-]|\s\(/)[0]).trim();
    const out = new Set([full, short]);
    const extra = new Set();
    // bỏ chữ chung chung đầu tên: "biển mỹ khê" → cũng nhận "mỹ khê"
    for (const k of [full, short]) extra.add(k.replace(/^(bien|cau|cho|bao tang|ban dao|cong vien|nha tho|dinh|bai|mui|lang|khu) /, ""));
    // hai chữ đầu: "bà nà hills" → "bà nà"
    const two = short.split(" ").slice(0, 2).join(" ");
    if (two.includes(" ")) extra.add(two);
    return [...[...out].filter((k) => k.length >= 4), ...[...extra].filter((k) => k.length >= 5 && k.includes(" ") || k.length >= 6)].filter((k) => !STOP.has(k));
  }

  function build() {
    const docs = [];
    for (const it of (typeof CATALOG !== "undefined" ? CATALOG : [])) {
      const hours = typeof HOURS !== "undefined" ? HOURS[it.id] : null;
      docs.push({ kind: "item", cat: it.cat, it, name: it.name, keys: keysFor(it.name).concat(it.id.length >= 4 ? [it.id] : []),
        tokens: new Set(words([it.name, it.area, it.desc, it.best, CAT_WORD[it.cat]].join(" "))), hours });
    }
    for (const h of (typeof HOTEL_DATA !== "undefined" ? HOTEL_DATA.hotels : [])) {
      const brand = N(h.name).trim().split(" ").filter((w) => w.length >= 5 && !/^(hotel|beach|plaza|suite|river|premier|points|regency|villas|resort|danang|nang|sheraton)$/.test(w));
      docs.push({ kind: "hotel", h, name: h.name, keys: [...keysFor(h.name.replace(/\b(hotel|resort|đà nẵng|danang|& spa|and)\b/gi, " ")), ...brand],
        tokens: new Set(words([h.name, h.address, HOTEL_DATA.areas[h.area], "khach san", h.stars ? h.stars + " sao" : ""].join(" "))) });
    }
    const priced = new Set(docs.filter((d) => d.kind === "hotel").map((d) => N(d.name)));
    for (const [stars, , source, rows] of (typeof HOTEL_DIRECTORY !== "undefined" ? HOTEL_DIRECTORY : [])) {
      for (const [name, address] of rows) {
        const clean = String(name).replace(/\(.*?\)/g, "").trim();
        if (priced.has(N(clean))) continue;
        const k = N(clean).trim();
        // tên quá ngắn hoặc chung chung (KING, LEGEND…) chỉ nhận khi câu hỏi có chữ khách sạn
        docs.push({ kind: "dir", name: clean, address, stars, source, keys: k.length >= 4 ? [k] : [], weak: k.split(" ").length < 2 || k.length < 7,
          tokens: new Set(words(clean + " " + address + " khach san")) });
      }
    }
    return docs;
  }
  const docs = () => (index ||= build());
  // Danh bạ khách sạn tải sau (file lớn): tải ngầm sau khi mở app, xong thì dựng lại chỉ mục
  document.addEventListener("song-hotel-directory", () => { index = null; });
  setTimeout(() => { if (typeof HOTEL_DIRECTORY === "undefined" && typeof HotelCatalog !== "undefined") HotelCatalog.load?.(); }, 2500);

  /* ---------- tìm ---------- */
  function named(t, hotelAsked) {
    const hits = [];
    for (const d of docs()) {
      if (d.weak && !hotelAsked) continue;
      const k = d.keys.find((key) => t.includes(" " + key + " "));
      if (k) hits.push({ d, len: k.length });
    }
    hits.sort((a, b) => b.len - a.len);
    // "mỹ khê" khớp cả Biển Mỹ Khê và My Khe Hotel: chưa nhắc khách sạn thì ưu tiên địa điểm
    if (!hotelAsked && hits.some((h) => h.d.kind === "item")) for (let i = hits.length - 1; i >= 0; i--) if (hits[i].d.kind !== "item") hits.splice(i, 1);
    if (hotelAsked && hits.some((h) => h.d.kind !== "item")) for (let i = hits.length - 1; i >= 0; i--) if (hits[i].d.kind === "item") hits.splice(i, 1);
    // bỏ mục bị chứa trong mục dài hơn đã khớp ("cầu rồng" trong "du thuyền sông hàn về đêm"… không trùng thì giữ)
    const out = [];
    for (const h of hits) if (!out.some((o) => o.d === h.d)) out.push(h);
    return out.slice(0, 3).map((h) => h.d);
  }
  function search(text, k = 5) {
    const q = words(text);
    if (!q.length) return [];
    return docs().filter((d) => d.kind !== "dir").map((d) => ({ d, s: q.reduce((a, w) => a + (d.tokens.has(w) ? (N(d.name).includes(" " + w + " ") ? 3 : 1) : 0), 0) }))
      .filter((x) => x.s >= 2).sort((a, b) => b.s - a.s).slice(0, k).map((x) => x.d);
  }

  /* ---------- trình bày ---------- */
  const link = (href, label) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`;
  const mapOf = (name, area) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(name + (area ? " " + area : "") + " Đà Nẵng");
  const priceText = (it) => it.price ? `<b>${catalogPrice(it)}</b>/${esc(it.unit)}` : "<b>Miễn phí</b>";
  function inPlan(it) {
    const q = U()?.plan?.[it.id] || 0;
    return q ? `✅ Đã có trong kế hoạch của bạn${q > 1 ? ` (× ${q})` : ""}.` : "Chưa có trong kế hoạch, thêm ở tab <b>Kế hoạch</b> nếu muốn.";
  }
  function card(d, full = true) {
    if (d.kind === "item") {
      const it = d.it;
      return `${it.emoji} <b>${esc(it.name)}</b> · ${priceText(it)}<br>📍 ${esc(it.area || "Đà Nẵng")} · ${link(mapOf(it.name, it.area), "Bản đồ")}` +
        (d.hours ? `<br>🕘 ${esc(d.hours.text)}` : "") +
        (full && it.desc ? `<br><span class="hint">${esc(it.desc)}</span>` : "") +
        (full && it.best ? `<br>💡 ${esc(it.best)}` : "") +
        (full ? `<br>${inPlan(it)}` : "");
    }
    if (d.kind === "hotel") {
      const h = d.h, rates = h.rooms.map((r) => r.rate).filter(Boolean);
      return `🏨 <b>${esc(h.name)}</b>${h.stars ? ` · ${h.stars} sao` : ""}${rates.length ? ` · từ <b>${fmt(Math.min(...rates))}</b>/phòng/đêm` : ""}<br>📍 ${esc(h.address || "")} · ${link(mapOf(h.name, h.address), "Bản đồ")} ${link(HotelCatalog.bookingLink(h), "Tra giá")}`;
    }
    return `🏨 <b>${esc(d.name)}</b>${d.stars ? ` · ${d.stars} sao (danh bạ cơ sở lưu trú)` : ""}<br>📍 ${esc(d.address)} · ${link(mapOf(d.name, d.address), "Bản đồ")}<br><span class="hint">Chỗ này có trong danh bạ chính thức nhưng Sóng chưa tra giá phòng.</span>`;
  }
  const exploreChip = (name) => ({ label: "🔎 Xem trong Khám phá", value: "__know:explore:" + name });

  /* ---------- lọc theo loại ---------- */
  const CATS = [
    ["photo", / (check ?in|song ao|chup anh|cho chup|diem chup|view dep) /],
    ["drink", / (uong gi|do uong|ca phe|cafe|cafe|quan nuoc|an vat|che|kem|tra sua|bar) /],
    ["food", / (dac san|mon (gi|nao|ngon|an)|an gi ngon|quan an|an uong|mon dia phuong|an o dau) /],
    ["place", / (di dau|choi (gi|o dau|dau)|dia diem|tham quan|diem den|cho choi|noi choi|di choi) /],
  ];
  const LIST = / (nao|gi|goi y|nhung|danh sach|o dau|top|vai|cac|list|nen|dau) /;
  function filters(t) {
    const f = [];
    if (/ (mien phi|free|khong mat tien|khong ton tien) /.test(t)) f.push(["miễn phí", (it) => !it.price]);
    if (/ (re|binh dan|tiet kiem|duoi 50k) /.test(t)) f.push(["giá rẻ", (it) => it.price <= 50000]);
    if (/ (buoi toi|ve dem|ban dem|toi nay|dem) /.test(t)) f.push(["buổi tối", (it) => /tối|đêm|night/i.test(it.name + it.desc + it.best)]);
    if (/ (mua|troi mua|trong nha) /.test(t)) f.push(["khi trời mưa", (it) => /mưa|trong nhà|bảo tàng/i.test(it.name + it.desc + it.best)]);
    if (/ (binh minh|sang som) /.test(t)) f.push(["bình minh", (it) => /bình minh|sáng sớm/i.test(it.name + it.desc + it.best)]);
    if (/ son tra /.test(t)) f.push(["Sơn Trà", (it) => /Sơn Trà/i.test(it.name + it.area)]);
    if (/ (gan bien|ven bien|bien) /.test(t)) f.push(["gần biển", (it) => /biển|Mỹ Khê|An Thượng/i.test(it.name + it.area + it.desc)]);
    return f;
  }
  function listAnswer(t) {
    const cat = CATS.find(([, re]) => re.test(t));
    const f = filters(t);
    if (!cat) return false;
    if (!LIST.test(t)) return false;
    let items = (typeof CATALOG !== "undefined" ? CATALOG : []).filter((it) => !cat || it.cat === cat[0] || (cat[0] === "place" && it.cat === "photo"));
    for (const [, fn] of f) items = items.filter(fn);
    if (!items.length) return false;
    const plan = U()?.plan || {};
    items.sort((a, b) => (plan[b.id] ? 1 : 0) - (plan[a.id] ? 1 : 0) || (a.price || 0) - (b.price || 0));
    const shown = items.slice(0, 6);
    const head = `${cat ? CAT_WORD[cat[0]][0].toUpperCase() + CAT_WORD[cat[0]].slice(1) : "Gợi ý"}${f.length ? " " + f.map((x) => x[0]).join(", ") : ""} trong cẩm nang của Sóng (${items.length} chỗ):`;
    bot(`${head}<ul class="know-list rows">${shown.map((it) => `<li><span class="kl-ico">${it.emoji}</span><span class="kl-main"><b>${esc(it.name)}</b><small>${esc(it.area || "")}${plan[it.id] ? `${it.area ? " · " : ""}✅ trong kế hoạch` : ""}</small></span><span class="kl-price">${it.price ? short(it.price) : "Miễn phí"}</span></li>`).join("")}</ul>` +
      (items.length > shown.length ? `<span class="hint">Còn ${items.length - shown.length} chỗ nữa trong tab Khám phá.</span>` : "") +
      `<span class="hint">Nhắn tên một chỗ (ví dụ “${esc(shown[0].name.split(/\s[–(&]/)[0])}”) để xem giá, giờ mở cửa và bản đồ.</span>`,
      [...shown.slice(0, 3).map((it) => ({ label: it.emoji + " " + it.name.split(/\s[–(&]/)[0], value: it.name.split(/\s[–(&]/)[0] })), ...menuChips().slice(0, 2)]);
    return true;
  }

  /* ---------- Sóng làm được gì ---------- */
  const ABOUT = / (lam duoc (nhung )?gi|biet (nhung )?gi|co (nhung )?(gi|tinh nang|chuc nang)|tinh nang|chuc nang|giup (duoc )?(gi|nhung gi)|cach dung|huong dan (su dung|dung)|dung (app|song) (the nao|nhu nao)) /;
  const ABOUT_WHO = / (song|ban|app|ung dung|he thong|web|trang nay|may) /;
  function about() {
    const c = (cat) => (typeof CATALOG !== "undefined" ? CATALOG.filter((x) => x.cat === cat).length : 0);
    const dir = docs().filter((d) => d.kind === "dir").length, priced = docs().filter((d) => d.kind === "hotel").length;
    bot(`🌊 <b>Trong Sóng có những thứ này, bạn cứ hỏi thẳng:</b><ul class="know-list">
      <li>💰 <b>Quỹ chuyến đi</b>: ghi tiền góp (“góp 200k”), lịch góp từng kỳ, còn thiếu bao nhiêu, dự báo kịp hay không.</li>
      <li>🧾 <b>Chi phí</b>: vé đi lại, chỗ ở, ăn uống, vé tham quan, dự phòng, cập nhật theo lựa chọn của bạn.</li>
      <li>📍 <b>Cẩm nang Đà Nẵng</b>: ${c("place")} địa điểm, ${c("photo")} điểm check-in, ${c("food")} món ăn, ${c("drink")} đồ uống, có giá, bản đồ, giờ mở cửa. Hỏi “Bà Nà mấy giờ mở”, “ăn gì ngon”, “chỗ chơi miễn phí”.</li>
      <li>🏨 <b>Chỗ ở</b>: ${priced} khách sạn đã tra giá và ${dir} cơ sở trong danh bạ. Hỏi “khách sạn 3 sao gần biển”, “6 nam 1 phòng, 6 nữ 1 phòng”.</li>
      <li>🗓️ <b>Kế hoạch</b>: lịch chơi từng ngày theo ngày đi, thời tiết tháng đi.</li>
      <li>👥 <b>Nhóm</b>: góp chung, mã QR, mở app ngân hàng để chuyển, bình chọn, trò chuyện nhóm (gọi “Sóng ơi …”).</li>
      <li>🔔 <b>Nhắc góp</b>: Lịch iPhone, Google Lịch, thông báo trên điện thoại.</li>
      <li>✏️ <b>Sửa hồ sơ bất kỳ chỗ nào</b>, góp ý cho người phát triển, và hỏi chuyện ngoài lề bằng AI (Bảo 1.1–1.4).</li>
    </ul>`, [{ label: "📍 Đi đâu chơi", value: "gợi ý địa điểm đi chơi" }, { label: "🍜 Ăn gì ngon", value: "có những món đặc sản nào" },
      { label: "🏨 Khách sạn hợp nhóm", value: "gợi ý khách sạn phù hợp cho nhóm tôi" }, { label: "🧾 Chi phí", value: "chi phí" }]);
    return true;
  }

  /* ---------- điểm vào ---------- */
  function handle(text) {
    const raw = String(text || "");
    if (raw === "__know:about") return about();
    if (raw.startsWith("__know:explore:")) {
      switchTab("menu");
      const q = document.getElementById("discoveryQuery");
      if (q) { q.value = raw.slice(15); q.dispatchEvent(new Event("input", { bubbles: true })); }
      return true;
    }
    if (raw.startsWith("__") || !U()) return false;
    const t = N(raw);
    if (/ \d{1,2} (lan|bua|suat|phan|ly) /.test(t) || / (rut|reset|khoi phuc) /.test(t)) return false;
    if (/ (gop|dong|nop|chuyen) (them )?\d/.test(t) || / (them|bo|xoa|doi|sua|huy|khong di|bot) /.test(t) && !/ (nao|gi|khong) $/.test(t)) return false;
    if (ABOUT.test(t) && ABOUT_WHO.test(t)) return about();
    const hotelAsked = / (khach san|ks|hotel|cho o|nha nghi|resort) /.test(t);
    const hits = named(t, hotelAsked);
    const asking = /\?/.test(raw) || / (o dau|dia chi|may gio|gio mo|mo cua|dong cua|bao nhieu|gia|ve|co gi|the nao|nhu nao|luc nao|khi nao|xa khong|di sao|di the nao|review|ra sao|thong tin|gioi thieu|biet) /.test(t);
    // Câu cần lời khuyên (mặc gì, chuẩn bị gì, so sánh…) để AI trả lời, có kèm dữ liệu của mục đó
    const advice = / (mac|mang theo|chuan bi|lanh khong|nong khong|mat bao lau|so sanh|hay hon|tre em|nguoi gia|an toan|say xe|di bo duoc) /.test(t);
    if (hits.length && advice && typeof SongAI !== "undefined" && SongAI.enabled())
      return SongAI.answer(raw, () => bot(hits.map((d) => card(d, hits.length === 1)).join('<hr class="know-sep">'), menuChips()));
    // Địa điểm, món trong cẩm nang: để Agent trả lời (nó nhớ đang nói chỗ nào cho câu hỏi tiếp theo). Ở đây chỉ trả thẻ khách sạn.
    if (hits.some((d) => d.kind === "item")) return listAnswer(t);
    if (hits.length && !advice && (asking || t.trim().split(" ").length <= 6)) {
      const many = hits.length > 1;
      bot(hits.map((d) => card(d, !many)).join("<hr class=\"know-sep\">"),
        [...(hits[0].kind === "item" ? [exploreChip(hits[0].it.name.split(/\s[–(&]/)[0])] : []), ...menuChips().slice(0, 3)]);
      return true;
    }
    return listAnswer(t);
  }

  // Các mục liên quan nhất, gửi kèm câu hỏi cho AI (ngắn gọn để vừa giới hạn bối cảnh)
  function forAI(text,{isolated=false}={}) {
    const t=N(text);
    const hotelAsked=/ (khach san|hotel|resort|cho o|phong nghi|villa|homestay) /.test(t);
    const found=[...named(t,hotelAsked),...search(text,5)];
    const seen=new Set(),out=[];
    for(const d of found){
      if(seen.has(d.name)||out.length>=4)continue;
      seen.add(d.name);
      if(d.kind==="item"){
        const it=d.it;
        const price=it.price ? (isolated?fmt(it.price):catalogPrice(it))+"/"+it.unit : "miễn phí theo danh mục";
        out.push(`${it.name}: ${price} (tham khảo), ${it.area||""}${d.hours?". Giờ tham khảo: "+d.hours.text:""}`.slice(0,170));
      }else if(d.kind==="hotel"){
        const rates=d.h.rooms.map(r=>r.rate).filter(r=>Number.isFinite(r)&&r>0);
        const price=rates.length?"từ "+fmt(Math.min(...rates))+"/phòng/đêm (tham khảo)":"chưa có giá xác minh";
        out.push(`KS ${d.h.name} ${d.h.stars||""} sao, ${d.h.address}, ${price}`.slice(0,170));
      }else out.push(`KS ${d.name}${d.stars?" "+d.stars+" sao":""}, ${d.address}; chưa có giá tra`.slice(0,170));
    }
    return out.length?{trong_app:out,data_note:"Danh mục tham khảo, không xác nhận giá thực tế, giờ mở cửa hoặc phòng trống."}:{};
  }
  // Hỏi đích danh một khách sạn ("khách sạn Valentine ở đâu", "Novotel giá bao nhiêu"): trả thẻ khách sạn đó
  function hotelByName(text) {
    const raw = String(text || "");
    if (raw.startsWith("__") || !U()) return false;
    const t = N(raw);
    if (/ (chon|lay|dat|book|doi|sua|bo) /.test(t)) return false;
    const hits = named(t, / (khach san|ks|hotel|cho o|nha nghi|resort) /.test(t)).filter((d) => d.kind !== "item");
    if (!hits.length) return false;
    bot(hits.map((d) => card(d)).join('<hr class="know-sep">'), [{ label: "🏨 Gợi ý khách sạn hợp nhóm", value: "gợi ý khách sạn phù hợp cho nhóm tôi" }, ...menuChips().slice(0, 2)]);
    return true;
  }
  return { handle, forAI, search, about, docs, hotelByName };
})();
