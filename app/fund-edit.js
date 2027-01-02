/* FundEdit: sửa mọi thứ về tiền quỹ, ngày đi và kế hoạch chỉ bằng trò chuyện, luôn hỏi xác nhận trước khi đổi.
   - Rút tiền khỏi quỹ (có việc gấp): "rút 2 triệu ra khỏi quỹ để sửa xe"
   - Đặt lại quỹ về 0 (lưu bản cũ để khôi phục): "reset quỹ", "xoá hết tiền đã góp"; "khôi phục quỹ"
   - Chỉnh tổng đã góp: "thực ra mình mới góp 3 triệu", "sửa tổng đã góp thành 3tr"
   - Sửa / xoá một khoản: "xoá khoản góp ngày 10/1", "sửa khoản 500k thành 300k"
   - Ngày đi, ngày về: "đổi ngày đi sang 20/6", "về ngày 25/6/2027"
   - Kế hoạch: "bỏ Bà Nà khỏi kế hoạch", "thêm Chợ Cồn", "ăn mì Quảng 3 lần"
   Mọi thay đổi đi qua propose() (nút Đồng ý / Thôi) rồi commitAction() để lưu và tính lại lịch góp. */
const FundEdit = (() => {
  const N = (s) => " " + normalized(String(s || "")).replace(/[^a-z0-9 /]+/g, " ").replace(/\s+/g, " ").trim() + " ";
  const FUND = / (quy|tien da gop|tien gop|so tien da gop|khoan gop|tien quy|tong da gop|da gop) /;
  const money = (text) => { const r = readNumberReply(String(text), true); return r?.kind === "exact" && r.low > 0 && r.low <= 1e9 ? r.low : 0; };
  const dmy = (d) => new Date(d).toLocaleDateString("vi-VN");
  const reason = (raw) => (/(?:để|vì|do|cho việc|lo việc|xử lý)\s+(.{2,60})$/i.exec(raw)?.[1] || "").replace(/[.!?]+$/, "").trim();
  let awaiting = null; // đang chờ số tiền rút sau khi người dùng chọn "Rút tiền khỏi quỹ"

  function after(u, change) {
    delete u.shifts; // lịch góp tính lại từ tổng mới
    const left = remaining(u), per = left ? schedule(u)[0]?.amount : 0;
    return `${change}<br>Tổng trong quỹ: <b>${fmt(paid(u))}</b> / ${fmt(computePlan(u).fund)}.` +
      (left ? ` Còn thiếu <b>${fmt(left)}</b>${hasDates(u) ? `, kỳ tới góp khoảng <b>${fmt(per)}</b>/${FREQ_OPTIONS[freqOf(u)].unit}` : ""}.` : " Quỹ đã đủ 🎉");
  }

  function withdraw(u, amount, why) {
    const have = paid(u);
    if (have <= 0) return bot("Quỹ của bạn đang là <b>0đ</b> nên chưa có gì để rút. Khi đã góp, nhắn “rút … khỏi quỹ” là Sóng ghi lại.", menuChips()), true;
    if (amount > have) return bot(`Trong quỹ hiện có <b>${fmt(have)}</b>, chưa đủ để rút ${fmt(amount)}. Bạn muốn rút hết ${fmt(have)} hay đặt lại quỹ về 0?`,
      [{ label: `Rút hết ${short(have)}`, value: `rút ${have} khỏi quỹ` }, { label: "Đặt lại quỹ về 0", value: "reset quỹ" }, { label: "✖️ Thôi", value: "__cancel" }]), true;
    propose(`Ghi <b>rút ${fmt(amount)}</b> khỏi quỹ${why ? ` (${esc(why)})` : ""}? Quỹ còn <b>${fmt(have - amount)}</b>. Sóng chỉ ghi sổ, không chuyển tiền thật; lịch các kỳ sau sẽ tăng để bù lại.`, () => {
      u.contributions.push({ amount: -amount, date: new Date().toISOString(), kind: "withdraw", note: "Rút quỹ" + (why ? ": " + why : "") });
      commitAction(after(u, `✅ Đã ghi rút <b>${fmt(amount)}</b>. Mong mọi chuyện ổn nha 💙`));
    });
    return true;
  }

  function reset(u) {
    const have = paid(u), n = u.contributions.length;
    if (!n) return bot("Quỹ của bạn đang là 0đ, chưa có khoản nào để đặt lại.", menuChips()), true;
    propose(`Đặt lại quỹ về <b>0đ</b>? Sóng cất ${n} khoản (tổng ${fmt(have)}) vào bản lưu, cần thì nhắn “khôi phục quỹ” để lấy lại. Lịch góp sẽ tính lại từ đầu.`, () => {
      u.fundArchive = { at: new Date().toISOString(), contributions: u.contributions, shifts: u.shifts || null };
      u.contributions = [];
      commitAction(after(u, "✅ Đã đặt lại quỹ về 0đ. Khi nào sẵn sàng, cứ góp lại từ đầu nha 💪"));
    });
    return true;
  }

  function restore(u) {
    const a = u.fundArchive;
    if (!a) return bot("Sóng không có bản lưu quỹ cũ nào để khôi phục.", menuChips()), true;
    const total = sum(a.contributions);
    propose(`Khôi phục ${a.contributions.length} khoản (tổng ${fmt(total)}) đã cất lúc ${dmy(a.at)}? Các khoản ghi sau đó vẫn giữ.`, () => {
      u.contributions = [...a.contributions, ...u.contributions];
      if (a.shifts) u.shifts = a.shifts;
      delete u.fundArchive;
      commitAction(after(u, "✅ Đã khôi phục quỹ."));
    });
    return true;
  }

  function setTotal(u, target) {
    const have = paid(u), diff = target - have;
    if (!diff) return bot(`Tổng đã góp đang đúng là <b>${fmt(have)}</b> rồi nha.`, menuChips()), true;
    propose(`Chỉnh tổng đã góp từ ${fmt(have)} thành <b>${fmt(target)}</b>? Sóng ghi một khoản điều chỉnh ${diff > 0 ? "+" : "−"}${fmt(Math.abs(diff))}, các khoản cũ vẫn giữ trong lịch sử.`, () => {
      u.contributions.push({ amount: diff, date: new Date().toISOString(), kind: "adjust", note: "Điều chỉnh theo yêu cầu" });
      commitAction(after(u, `✅ Tổng đã góp giờ là <b>${fmt(target)}</b>.`));
    });
    return true;
  }

  // Tìm một khoản theo ngày (dd/mm) hoặc số tiền nêu trong câu
  function findEntry(u, raw) {
    const list = u.contributions.map((c, i) => ({ c, i }));
    const d = raw.match(/(\d{1,2})\s*[\/\-.]\s*(\d{1,2})/);
    if (d) {
      const hit = list.filter(({ c }) => { const x = new Date(c.date); return x.getDate() === +d[1] && x.getMonth() + 1 === +d[2]; });
      if (hit.length) return hit.at(-1);
    }
    const head = raw.split(/\s(?:thành|là|xuống|lên|còn)\s/i)[0];
    const a = money(head.replace(/(\d{1,2})\s*[\/\-.]\s*(\d{1,2})/, ""));
    if (a) return list.filter(({ c }) => c.amount === a).at(-1) || null;
    return null;
  }
  function editEntry(u, raw, remove) {
    if (!u.contributions.length) return bot("Bạn chưa có khoản góp nào để sửa.", menuChips()), true;
    const hit = findEntry(u, raw);
    if (!hit) {
      bot("Bạn muốn sửa khoản nào? Nhắn ngày hoặc số tiền của khoản đó, ví dụ “xoá khoản góp ngày 10/1” hoặc “sửa khoản 500k thành 300k”.<br>" +
        `<ul>${u.contributions.slice(-6).map((c) => `<li>${dmy(c.date)} · <b>${fmt(c.amount)}</b>${c.note ? " · " + esc(c.note) : ""}</li>`).join("")}</ul>`, menuChips());
      return true;
    }
    const { c, i } = hit;
    if (remove) {
      propose(`Xoá khoản <b>${fmt(c.amount)}</b> ngày ${dmy(c.date)} khỏi lịch sử góp?`, () => {
        u.contributions.splice(i, 1);
        commitAction(after(u, `✅ Đã xoá khoản ${fmt(c.amount)} ngày ${dmy(c.date)}.`));
      });
      return true;
    }
    const tail = raw.split(/\s(?:thành|là|xuống|lên|còn)\s/i)[1];
    const to = tail ? money(tail) : 0;
    if (!to) return bot(`Khoản ${fmt(c.amount)} ngày ${dmy(c.date)} bạn muốn sửa thành bao nhiêu? Ví dụ “sửa khoản ${short(c.amount)} thành 300k”.`, menuChips()), true;
    propose(`Sửa khoản ngày ${dmy(c.date)} từ ${fmt(c.amount)} thành <b>${fmt(to)}</b>?`, () => {
      c.amount = to;
      commitAction(after(u, "✅ Đã sửa khoản góp."));
    });
    return true;
  }

  // Ngày đi / ngày về: "đổi ngày đi sang 20/6", "về ngày 25/6/2027"
  function tripDates(u, raw, t) {
    const year = Number(String(u.profile.departDate || "").slice(0, 4)) || new Date().getFullYear() + (new Date().getMonth() > 5 ? 1 : 0);
    const iso = (m) => `${m[3] ? (m[3].length === 2 ? "20" + m[3] : m[3]) : year}-${String(m[2]).padStart(2, "0")}-${String(m[1]).padStart(2, "0")}`;
    const dates = [...raw.matchAll(/(\d{1,2})\s*[\/\-.]\s*(\d{1,2})(?:\s*[\/\-.]\s*(\d{2,4}))?/g)];
    if (!dates.length) return false;
    const draft = { ...u.profile };
    const isReturn = / (ngay ve|ve ngay|tro ve|quay ve) /.test(t) && !/ (ngay di|di ngay|xuat phat|khoi hanh) /.test(t);
    if (dates.length >= 2) { draft.departDate = iso(dates[0]); draft.returnDate = iso(dates[1]); }
    else if (isReturn) draft.returnDate = iso(dates[0]);
    else {
      draft.departDate = iso(dates[0]);
      // giữ nguyên số ngày đi nếu đã có
      if (u.profile.departDate && u.profile.returnDate) {
        const len = (Date.parse(u.profile.returnDate) - Date.parse(u.profile.departDate)) / 86400000;
        const back = new Date(Date.parse(draft.departDate) + len * 86400000);
        draft.returnDate = back.toISOString().slice(0, 10);
      }
    }
    if (!draft.returnDate) draft.returnDate = new Date(Date.parse(draft.departDate) + 2 * 86400000).toISOString().slice(0, 10);
    const trip = tripWindow(budgetData, draft);
    if (!trip.confirmed) return bot(`Ngày ${dateLabel(draft.departDate)} → ${dateLabel(draft.returnDate)} chưa hợp lệ (ngày về phải sau ngày đi và đủ thời gian di chuyển). Bạn kiểm tra lại giúp Sóng nhé.`, menuChips()), true;
    propose(`Đổi chuyến đi thành <b>${dateLabel(draft.departDate)} → ${dateLabel(draft.returnDate)}</b>? Sóng sẽ tính lại tiền ăn, chỗ ở, vé và lịch góp.`, () => {
      u.profile.departDate = draft.departDate; u.profile.returnDate = draft.returnDate;
      delete u.shifts;
      Season.setForecast(null);
      if (typeof calendarCheck !== "undefined") calendarCheck.shown = false;
      refreshPanels("menu");
      commitAction(`📅 Đã đổi chuyến đi: ${dateLabel(draft.departDate)} → ${dateLabel(draft.returnDate)}.${budgetTotalsHtml(computePlan(u))}`);
    });
    return true;
  }

  // Kế hoạch: thêm / bỏ / đổi số lần một mục trong cẩm nang
  function planItem(u, raw, t) {
    if (typeof SongKnow === "undefined") return false;
    const remove = / (bo|xoa|khong di|khong an|khong uong|bot|loai|huy) /.test(t);
    const add = / (them|cho them|muon di|muon an|muon uong|tang) /.test(t);
    const times = t.match(/ (\d{1,2}) (lan|bua|suat|ve|ly|phan) /);
    if (!remove && !add && !times) return false;
    if (!/ (ke hoach|lich trinh|lich choi|vao|khoi|ra khoi|lan|bua|suat|di|an|uong) /.test(t)) return false;
    const item = SongKnow.docs().filter((d) => d.kind === "item").find((d) => d.it.id !== "bana" && d.keys.some((k) => t.includes(" " + k + " ")))?.it;
    if (!item) return false;
    const now = u.plan[item.id] || 0;
    const next = remove ? 0 : times ? Math.min(20, +times[1]) : now + 1;
    if (next === now) return bot(remove ? `${item.emoji} ${esc(item.name)} vốn chưa có trong kế hoạch.` : `${item.emoji} ${esc(item.name)} đã có ${now} lần trong kế hoạch rồi.`, menuChips()), true;
    const plan = { ...u.plan }; if (next) plan[item.id] = next; else delete plan[item.id];
    const fund = computePlan({ ...u, plan }).fund, before = computePlan(u).fund;
    propose(`${next ? (now ? "Đổi" : "Thêm") : "Bỏ"} ${item.emoji} <b>${esc(item.name)}</b>${next ? ` (${next} lần)` : ""} ${next ? "vào" : "khỏi"} kế hoạch? Quỹ ${fund >= before ? "tăng" : "giảm"} ${fmt(Math.abs(fund - before))}, thành <b>${fmt(fund)}</b>.`, () => {
      if (next) u.plan[item.id] = next; else delete u.plan[item.id];
      commitAction(after(u, `✅ Đã cập nhật kế hoạch.`));
    });
    return true;
  }

  function menu() {
    bot("Bạn muốn sửa gì trong quỹ? Sóng luôn hỏi lại trước khi đổi, và giữ bản lưu để khôi phục.",
      [{ label: "💸 Rút tiền khỏi quỹ", value: "__fund:withdraw" }, { label: "🔄 Đặt lại quỹ về 0", value: "reset quỹ" },
        { label: "✏️ Sửa một khoản góp", value: "sửa khoản góp" }, { label: "📜 Lịch sử góp", value: "lịch sử góp" },
        ...(U().fundArchive ? [{ label: "↩️ Khôi phục quỹ", value: "khôi phục quỹ" }] : []), { label: "✖️ Thôi", value: "__cancel_edit" }]);
    return true;
  }

  function handle(text) {
    const u = U();
    if (!u || !u.profile.onboarded) return false;
    const raw = String(text || ""), t = N(raw);
    if (raw === "__fund:menu") return menu();
    if (raw === "__fund:withdraw") { awaiting = "withdraw"; bot("Bạn cần rút bao nhiêu khỏi quỹ? Ví dụ “2 triệu để sửa xe”.", [{ label: "✖️ Thôi", value: "__fund:cancel" }]); return true; }
    if (raw === "__fund:cancel") { awaiting = null; bot("Ok, quỹ giữ nguyên nha.", menuChips()); return true; }
    if (awaiting === "withdraw") {
      awaiting = null;
      const a = money(raw);
      if (a) return withdraw(u, a, reason(raw));
    }
    if (raw.startsWith("__")) return false;
    if (/ (khoi phuc|lay lai|phuc hoi) (quy|tien gop|tien da gop|lich su gop) /.test(t)) return restore(u);
    if (/ (reset|dat lai|lam lai|xoa het|xoa sach|xoa toan bo|lam moi|ve 0|ve khong|tu dau) /.test(t) && FUND.test(t) && !/ (ho so|khao sat|thong tin) /.test(t)) return reset(u);
    if (/ (rut|lay|trich|tam ung|muon) /.test(t) && / (quy|tien quy|tien da gop|tien gop) /.test(t) && / (ra|khoi|tu|trong|de|cho|xu ly|gap) /.test(t)) {
      const a = money(raw.replace(/(\d{1,2})\s*[\/\-.]\s*(\d{1,2})/g, ""));
      if (!a) { awaiting = "withdraw"; bot("Bạn cần rút bao nhiêu khỏi quỹ? Nhắn số tiền, ví dụ “2 triệu”.", [{ label: "✖️ Thôi", value: "__fund:cancel" }]); return true; }
      return withdraw(u, a, reason(raw));
    }
    if (/ (tong|so tien|quy) /.test(t) && / (da gop|gop duoc|trong quy|cua minh|cua toi) /.test(t) && / (thuc ra|chi|moi|con|dung la|sua|chinh|thanh|la) /.test(t)
        && !/ (bao nhieu|may|chua|khong) $/.test(t)) {
      const tail = raw.split(/\s(?:thành|là|còn|chỉ có|mới|chỉ)\s/i).slice(1).join(" ");
      const a = money(tail || raw);
      if (a) return setTotal(u, a);
    }
    if (/ (xoa|bo|huy) (khoan|lan) (gop|dong) /.test(t) && /\d/.test(raw)) return editEntry(u, raw, true);
    if (/ (sua|chinh|doi) (khoan|lan) (gop|dong) /.test(t) || / sua khoan /.test(t)) return editEntry(u, raw, false);
    if (/ (quy) /.test(t) && / (sua|chinh|doi|dieu chinh|thay doi) /.test(t) && !/\d/.test(raw)) return menu();
    if (/ (ngay di|ngay ve|xuat phat|khoi hanh|di ngay|ve ngay|lich di|doi ngay|doi lich di|doi chuyen di) /.test(t) && /\d{1,2}\s*[\/\-.]\s*\d{1,2}/.test(raw)) return tripDates(u, raw, t);
    return planItem(u, raw, t);
  }
  return { handle, menu };
})();
