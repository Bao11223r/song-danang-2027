/* Câu hỏi tự do về khách sạn trong khung chat:
   - "khách sạn nào hợp nhóm tôi", "cho tôi vài tên khách sạn 3 sao" → tư vấn ngay bằng dữ liệu khách sạn có sẵn (HotelAdvice),
     dùng những gì hồ sơ đã có, không hỏi lại từ đầu;
   - "thông tin liên hệ / địa chỉ khách sạn" → địa chỉ, bản đồ, trang thông tin, trang tra giá (không bịa số điện thoại);
   - "6 nam 1 phòng và 6 nữ 1 phòng" → ghi cách chia phòng vào hồ sơ rồi tính lại chi phí.
   Chạy trước Talk và AI để các câu này không rơi vào trả lời chung chung. */
const HotelAsk = (() => {
  const T = (text) => " " + normalized(String(text)).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim() + " ";
  const HOTEL = / (khach san|ks|cho o|cho nghi|noi o|resort|homestay|villa|can ho|nha nghi|hotel) /;
  const ASK = / (nao|ten|goi y|gioi thieu|de xuat|biet|phu hop|hop voi|tu van|danh sach|vai|may cai|nen o|nen chon|recommend|tot|re|dep|chon giup|co nhung|liet ke|list) /;
  const CONTACT = / (lien he|lien lac|so dien thoai|sdt|hotline|dien thoai|dia chi|email|website|trang web|ban do|map|o duong|dat phong o dau) /;
  const EDIT = / (doi|sua|chinh|cap nhat|bo chon) /;
  const keyOf = (name) => T(name).replace(/ (hotel|hotels|da nang|danang|resort|spa|and|va) /g, " ").replace(/\s+/g, " ").trim();
  const mapLink = (h) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(h.name + ", " + (h.address || "Đà Nẵng"));
  const link = (href, label) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`;
  const inHotelStep = () => typeof flow === "string" && HotelChat.steps.includes(flow);

  function named(t) {
    return HOTEL_DATA.hotels.filter((h) => { const k = keyOf(h.name); return k.length >= 4 && t.includes(" " + k + " "); });
  }

  function contacts(t) {
    const p = P(), sel = p.lodging?.selection;
    const chosen = sel && HOTEL_DATA.hotels.find((h) => h.id === sel.hotelId);
    let list = named(t);
    let lead = "";
    if (!list.length && chosen && !/ (cac|nhung|vai|danh sach) /.test(t)) { list = [chosen]; lead = "Khách sạn đang dùng để tính dự toán của bạn:"; }
    if (!list.length && HotelAdvice.shown().length) { list = HotelAdvice.shown(); lead = "Thông tin của các khách sạn Sóng vừa gợi ý:"; }
    if (!list.length) {
      const top = HotelAdvice.top(HotelAdvice.fromProfile().prefs, 3).map((x) => HOTEL_DATA.hotels.find((h) => h.id === x.id.split("/")[0]));
      list = top.filter(Boolean); lead = "Sóng chưa biết bạn hỏi khách sạn nào, đây là 3 chỗ hợp hồ sơ của bạn nhất:";
    }
    const items = list.slice(0, 4).map((h) => `<li><b>${esc(h.name)}</b>${h.stars ? ` · ${h.stars} sao` : ""}<br>📍 ${esc(h.address || "Đà Nẵng")}<br>${link(mapLink(h), "Bản đồ")} ${link(h.source, "Thông tin")} ${link(HotelCatalog.bookingLink(h), "Tra giá, đặt phòng")}</li>`).join("");
    bot(`${lead || "Thông tin khách sạn bạn hỏi:"}<ol class="hotel-advice-results">${items}</ol><span class="hint">Sóng chỉ lưu địa chỉ và trang chính thức, không lưu số điện thoại để tránh sai. Số hotline có trên trang Thông tin hoặc Google Maps.</span>`,
      [{ label: "🏨 Gợi ý khách sạn hợp nhóm", value: "gợi ý khách sạn phù hợp cho nhóm tôi" }, { label: "📒 Xem danh bạ", value: "__advice:browse" }, ...menuChips().slice(0, 2)]);
    return true;
  }

  // "6 nam và 6 nữ 1 phòng", "6 nam 1 phòng, 6 nữ 1 phòng", "12 người ở chung 2 phòng"…
  function arrangement(text, t) {
    const split = HotelChat.groupCounts(t.trim());
    if (!split || !/ phong /.test(t)) return false;
    const together = / (o chung|chung (?:1 |mot )?phong|ca doan (?:1|mot) phong|khong tach|khong chia) /.test(t);
    const perRoom = [...t.matchAll(/(\d{1,2}) (?:nguoi |nam |nu |ban )?(?:o )?(?:chung )?(?:1|mot) phong/g), ...t.matchAll(/moi phong (\d{1,2})/g)].map((m) => +m[1]);
    const groups = together ? [split[0] + split[1]] : split;
    const limit = Math.min(16, perRoom.length ? Math.max(...perRoom) : together ? groups[0] : Math.max(...groups));
    const had = P().lodging || {};
    startEdit("lodging", { ...had, mix: "both", sharing: together ? "together" : "separate", groups, limit, selection: had.selection ?? null });
    if (!editing) {
      const rooms = together ? Math.ceil(groups[0] / limit) : groups.reduce((a, g) => a + Math.ceil(g / limit), 0);
      bot(`Sóng xếp: ${together ? `cả đoàn ${groups[0]} người ở chung` : `<b>${split[0]} nam</b> và <b>${split[1]} nữ</b> ở riêng`}, tối đa <b>${limit} người/phòng</b> → cần khoảng <b>${rooms} phòng hoặc căn</b>.` +
        (limit > 4 ? `<br><span class="hint">Phòng khách sạn thường chỉ 2–4 người. ${limit} người một chỗ thì hợp căn hộ, villa hoặc phòng gia đình lớn.</span>` : ""),
        [{ label: "🏨 Gợi ý chỗ ở hợp đoàn", value: "gợi ý khách sạn phù hợp cho nhóm tôi" }, ...menuChips().slice(0, 3)]);
    }
    return true;
  }

  // "nhóm tôi là cặp đôi chỉ 2 người", "chúng tôi có 4 người", "đoàn 12 người": cập nhật số người, hỏi xác nhận trước
  function people(raw, t) {
    if (/ (nam|nu) /.test(t) && HotelChat.groupCounts(t.trim())) return false;
    if (/ (bao nhieu|may nguoi|phong|gop|tien|k |trieu) /.test(t)) return false;
    const who = / (nhom|doan|chung toi|chung minh|bon toi|bon minh|tui toi|ca nhom|di cung|cap doi|hai dua|2 dua|minh voi|toi voi) /.test(t);
    let n = +(t.match(/ (\d{1,3}) (nguoi|thanh vien|dua|ban) /)?.[1] || 0);
    if (!n && / (cap doi|hai dua|2 dua|hai nguoi|chi hai) /.test(t)) n = 2;
    if (!who || !n || n > 300) return false;
    const had = P().lodging || {}, now = (had.groups || []).reduce((a, b) => a + b, 0);
    if (now === n) { bot(`Hồ sơ của bạn đang tính đúng <b>${n} người</b> rồi nha 👍`, menuChips()); return true; }
    const together = n <= 2 || had.sharing !== "separate";
    propose(`Cập nhật đoàn thành <b>${n} người</b>${now ? ` (đang ghi ${now} người)` : ""}${n <= 2 ? ", ở chung một phòng" : ""}? Sóng sẽ tính lại phòng và chi phí.`, () => {
      startEdit("lodging", { ...had, mix: had.mix || (n === 2 ? "both" : "private"), sharing: together ? "together" : "later", groups: together ? [n] : [], limit: Math.min(had.limit || 16, Math.max(n, 2)), selection: had.selection ?? null });
    });
    return true;
  }

  function handle(text) {
    const raw = String(text || "");
    if (raw.startsWith("__") || typeof HOTEL_DATA === "undefined" || !U()) return false;
    const t = T(raw);
    if (P().onboarded && !inHotelStep() && !editing && !leaveEdit.text && people(raw, t)) return true;
    if (P().onboarded && !inHotelStep() && !editing && !leaveEdit.text && arrangement(raw, t)) return true;
    const hotel = HOTEL.test(t) || named(t).length > 0;
    if (!hotel) return false;
    if (CONTACT.test(t)) return contacts(t);
    if (ASK.test(t) && (!EDIT.test(t) || / (nao|goi y|de xuat) /.test(t))) {
      if (editing) { editing = null; flow = null; }
      HotelAdvice.start(raw);
      return true;
    }
    return false;
  }

  // Tóm tắt ngắn cho AI: để khi người dùng hỏi chuyện ngoài lề có nhắc tới chỗ ở, AI vẫn biết app có gì
  function forAI() {
    try {
      const top = HotelAdvice.top(HotelAdvice.fromProfile().prefs, 4).map((x) => x.label);
      return { hotels: top, hotelCount: HOTEL_DATA.hotels.length };
    } catch { return {}; }
  }
  return { handle, forAI, contacts };
})();
