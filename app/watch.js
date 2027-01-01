/* SongWatch: Sóng tự để ý những thông tin không khớp nhau giữa hồ sơ, nhóm đang tham gia và quỹ,
   rồi chủ động hỏi lại người dùng (không tự đổi khi chưa được xác nhận).
   Ví dụ: hồ sơ tính 12 người mà đang ở nhóm cặp đôi 2 người; khai 200 người mà nhóm chỉ có 12;
   ngày đi đã qua mà chưa ghi là đang đi; đã góp nhiều hơn mục tiêu.
   Mỗi điều lệch chỉ hỏi một lần mỗi phiên; người dùng chọn "giữ nguyên" thì không hỏi lại nữa. */
const SongWatch = (() => {
  const asked = new Set();
  let timer = 0;

  function groupInfo() {
    if (typeof Team === "undefined" || !Team.mine?.()) return null;
    const s = Team.summaryForOverview?.();
    if (!s || s.count == null) return null;
    const couple = !!Team.isCouple?.();
    return { name: s.name, couple, members: s.count, planned: s.size || null, expect: couple ? 2 : (s.size || s.count) };
  }

  // Danh sách điều đang lệch, mỗi điều có chữ ký để nhớ đã hỏi hay đã được người dùng chấp nhận
  function conflicts() {
    const u = U();
    if (!u?.profile?.onboarded) return [];
    const p = u.profile, out = [];
    const prof = (p.lodging?.groups || []).reduce((a, b) => a + b, 0);
    const g = groupInfo();
    if (g && prof && g.expect && prof !== g.expect && !(!g.couple && !g.planned && prof > g.members)) {
      out.push({ sig: `people:${prof}:${g.expect}:${g.name}`, kind: "people", n: g.expect,
        text: `Hồ sơ chỗ ở của bạn đang tính <b>${prof} người</b>, nhưng bạn đang ở nhóm <b>“${esc(g.name)}”</b>${g.couple ? " (cặp đôi, <b>2 người</b>)" : ` (<b>${g.expect} người</b>)`}. Sóng nên tính phòng và chi phí theo số nào?`,
        chips: [{ label: `Theo nhóm: ${g.expect} người`, value: `__watch:people:${g.expect}` }, { label: `Giữ ${prof} người`, value: `__watch:keep` }, { label: "Số khác", value: "__watch:other" }] });
    }
    if (g && !g.couple && g.planned && g.members > g.planned) {
      out.push({ sig: `grow:${g.name}:${g.members}:${g.planned}`, kind: "info",
        text: `Nhóm <b>“${esc(g.name)}”</b> dự kiến ${g.planned} người nhưng đã có <b>${g.members} người</b> tham gia. Trưởng nhóm có thể cần cập nhật sĩ số để chia tiền cho đúng.`,
        chips: [{ label: "👥 Xem nhóm", value: "__tab:admin" }, { label: "Đã biết", value: "__watch:keep" }] });
    }
    const today = new Date().toISOString().slice(0, 10);
    if (p.returnDate && p.returnDate < today) {
      out.push({ sig: `past:${p.returnDate}`, kind: "info",
        text: `Ngày về trong hồ sơ (<b>${dateLabel(p.returnDate)}</b>) đã qua rồi. Chuyến đi đã xong, hay bạn muốn đổi sang ngày mới?`,
        chips: [{ label: "📅 Đổi ngày đi", value: "__go:dates" }, { label: "Chuyến đã xong", value: "__watch:keep" }] });
    }
    const fund = computePlan(u).fund, have = paid(u);
    if (fund > 0 && have > fund * 1.3 && have - fund > 500000) {
      out.push({ sig: `over:${Math.round(have / 1e5)}:${Math.round(fund / 1e5)}`, kind: "info",
        text: `Bạn đã ghi góp <b>${fmt(have)}</b>, nhiều hơn mục tiêu ${fmt(fund)} khoảng ${fmt(have - fund)}. Có khoản nào ghi nhầm không?`,
        chips: [{ label: "📜 Lịch sử góp", value: "lịch sử góp" }, { label: "✏️ Sửa một khoản", value: "sửa khoản góp" }, { label: "Đúng rồi", value: "__watch:keep" }] });
    }
    // Kỳ góp đã trễ mà chưa góp đủ
    if (typeof scheduleState === "function") {
      const late = scheduleState(u).find((x) => x.state === "late");
      if (late) out.push({ sig: `late:${dateKey(late.r.date)}:${late.left}`, kind: "info",
        text: `Kỳ góp <b>${late.r.date.toLocaleDateString("vi-VN")}</b> đã qua mà còn thiếu <b>${fmt(late.left)}</b>. Bạn góp bù luôn, hay dời sang kỳ sau?`,
        chips: [{ label: `＋ Góp ${short(late.left)}`, value: `__watch:pay:${late.i}` }, { label: "Dời sang kỳ sau", value: "Tháng này đóng ít, tháng sau bù được không?" }, { label: "Để sau", value: "__watch:keep" }] });
    }
    // Còn 7 ngày nữa là đi: nhắc chuẩn bị (kèm gợi ý chỗ trong nhà nếu dự báo mưa)
    const trip = currentTrip(u), days = trip.confirmed ? Math.ceil((trip.start - Date.now()) / 86400000) : null;
    if (days != null && days >= 0 && days <= 7) {
      const rainy = typeof Season !== "undefined" && Season.forecast?.()?.rainy;
      out.push({ sig: `depart:${tripDay(trip.firstDay)}`, kind: "info",
        text: `Còn <b>${days === 0 ? "hôm nay" : days + " ngày"}</b> là đi Đà Nẵng rồi 🌊 Kiểm tra giúp Sóng: giấy tờ tuỳ thân, vé đi và về, xác nhận đặt phòng, thuốc cá nhân, sạc dự phòng.` +
          (remaining(u) > 0 ? `<br>Quỹ còn thiếu <b>${fmt(remaining(u))}</b>, nhớ góp nốt trước ngày đi nha.` : "") +
          (rainy ? "<br>🌧️ Dự báo có mưa trong mấy ngày đi, Sóng gợi ý thêm vài chỗ chơi trong nhà." : ""),
        chips: [...(rainy ? [{ label: "🌧️ Chỗ chơi khi mưa", value: "trời mưa thì đi đâu" }] : []), { label: "🗓️ Xem lịch trình", value: "__tab:explore" }, { label: "Đã chuẩn bị", value: "__watch:keep" }] });
    }
    const ack = new Set(p.watchAck || []);
    return out.filter((c) => !ack.has(c.sig));
  }

  function check(force) {
    if (typeof SongTrip !== "undefined" && SongTrip.place()) return false;
    const quiet = typeof flow !== "undefined" && flow || typeof editing !== "undefined" && editing || typeof proposal !== "undefined" && proposal;
    if (!force && (quiet || typeof TaskScope !== "undefined" && TaskScope.current() || typeof HotelAdvice !== "undefined" && HotelAdvice.externalActive())) return false;
    const c = conflicts().find((x) => force || !asked.has(x.sig));
    if (!c) return false;
    asked.add(c.sig);
    check.current = c;
    bot(`🔎 ${c.text}`, c.chips);
    return true;
  }
  function later() { clearTimeout(timer); timer = setTimeout(() => check(), 1500); }

  function handle(text) {
    const raw = String(text || "");
    // Hỏi nhóm / đoàn bao nhiêu người: trả lời từ dữ liệu thật (nhóm đang tham gia + hồ sơ), lệch thì hỏi lại
    const t = " " + normalized(raw).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ") + " ";
    if (U()?.profile?.onboarded && / (nhom|doan|chung toi|bon minh) /.test(t) && / (bao nhieu nguoi|may nguoi|bao nhieu thanh vien|co ai|nhung ai|si so) /.test(t)) {
      const g = groupInfo(), prof = (P().lodging?.groups || []).reduce((a, b) => a + b, 0);
      const lines = [];
      if (g) lines.push(`👥 Nhóm <b>“${esc(g.name)}”</b>${g.couple ? " là nhóm cặp đôi" : ""}: <b>${g.members} người</b> đã tham gia${g.planned && !g.couple ? `, dự kiến ${g.planned} người` : ""}.`);
      else lines.push("Bạn chưa vào nhóm nào trong Sóng.");
      lines.push(prof ? `🏨 Hồ sơ chỗ ở đang tính <b>${prof} người</b>.` : "🏨 Hồ sơ chỗ ở chưa có số người.");
      bot(lines.join("<br>"), menuChips());
      if (conflicts().some((c) => c.kind === "people")) setTimeout(() => check(true), 500);
      return true;
    }
    if (!raw.startsWith("__watch:") && !raw.startsWith("__go:") && !raw.startsWith("__tab:")) return false;
    if (raw.startsWith("__tab:")) { switchTab(raw.slice(6)); return true; }
    if (raw === "__go:dates") { switchTab("overview"); $("[data-toggle-trip-dates]")?.click(); return true; }
    const c = check.current, p = P();
    if (raw === "__watch:keep") {
      if (c) { p.watchAck = [...new Set([...(p.watchAck || []), c.sig])].slice(-30); saveDb(); }
      bot("Ok, Sóng giữ nguyên như bạn chọn và không hỏi lại chuyện này nữa 👍", menuChips());
      return true;
    }
    if (raw === "__watch:other") { bot("Đoàn đi thật sự bao nhiêu người? Nhắn kiểu “nhóm mình 4 người” là Sóng cập nhật.", menuChips()); return true; }
    const pay = raw.match(/^__watch:pay:(\d{1,3})$/);
    if (pay) { markRow(+pay[1]); return true; }
    const m = raw.match(/^__watch:people:(\d{1,3})$/);
    if (m) {
      const n = +m[1], had = p.lodging || {};
      startEdit("lodging", { ...had, mix: had.mix || (n === 2 ? "both" : "private"), sharing: "together", groups: [n], limit: Math.min(had.limit || 16, Math.max(n, 2)), selection: had.selection ?? null });
      return true;
    }
    return false;
  }

  // Cho AI biết: thông tin nhóm thật và những điều đang lệch, để AI không khẳng định sai
  function forAI() {
    const g = groupInfo(), c = conflicts();
    const out = {};
    if (g) out.nhom = { ten: g.name, kieu: g.couple ? "cặp đôi" : "bạn bè", da_tham_gia: g.members, du_kien: g.planned || undefined };
    if (c.length) out.can_xac_nhan = c.map((x) => x.text.replace(/<[^>]+>/g, "")).slice(0, 2);
    return out;
  }
  return { check, later, handle, conflicts, forAI };
})();
// Sau mỗi lần dữ liệu đổi (đăng nhập, vào nhóm, tải nhóm, sửa hồ sơ…) thì soát lại: nghe sự kiện "data" của SongBus (router.js)
if (typeof SongBus !== "undefined") SongBus.on("data", () => SongWatch.later());
