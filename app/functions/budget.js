// The browser and Firebase use the same integer VND calculation.
function calculateBudget({ TRIP, CARRIERS, PEAK_MONTHS, planeFare, TRAVEL_OPTIONS, FIXED_COSTS, TRANSPORT_OPTIONS, STAY_TIERS, CATALOG, CAT_LABEL, CONTINGENCY_RATE, GEAR, GEAR_LEVEL_LABEL, SHOPPING_BUDGET }, u) {
  const roundK = n => Math.ceil(n / 1000) * 1000;
  const fmt = n => Math.round(n).toLocaleString("vi-VN") + "đ";
  const sum = rows => rows.reduce((total, row) => total + row.amount, 0);
  const p = u.profile;
  const lines = [];
  const tv = TRAVEL_OPTIONS[p.travel] || TRAVEL_OPTIONS.plane;
  if (tv.mode === "plane" && planeFare) {
    const month = new Date(TRIP.departureDate).getMonth() + 1;
    const c = (CARRIERS.plane || []).find((x) => x.id === p.carrier);
    const peak = (PEAK_MONTHS || []).includes(month);
    lines.push({ group: "🚌 Đi lại", label: "Hà Nội ⇄ Đà Nẵng: ✈️ " + (c ? c.name : "máy bay, giá trung bình các hãng") + " (khứ hồi)",
      amount: planeFare(p.carrier, month), note: `Ước tính tháng ${month} (${peak ? "cao điểm" : "mùa thường"}), đã gồm thuế phí. Giá thật xem trên trang hãng khi đặt` });
  } else lines.push({ group: "🚌 Đi lại", label: "Hà Nội ⇄ Đà Nẵng: " + tv.label, amount: tv.amount, note: tv.note });
  FIXED_COSTS.forEach((c) => lines.push({ group: "🚌 Đi lại", label: c.label, amount: c.amount, note: c.note }));
  const t = TRANSPORT_OPTIONS[p.transport] || TRANSPORT_OPTIONS.share;
  lines.push({ group: "🚌 Đi lại", label: "Thuê xe máy 3 ngày: " + t.label.replace(/^\S+\s/, ""), amount: t.amount });
  const st = STAY_TIERS[p.stay];
  lines.push({
    group: "🏨 Chỗ ở",
    label: `${st.name} · ${TRIP.nights} đêm · ${p.room} người/phòng`,
    amount: roundK((st.perNight * TRIP.nights) / p.room),
    note: `~${fmt(st.perNight)}/phòng/đêm`,
  });
  for (const it of CATALOG) {
    const q = u.plan[it.id] || 0;
    if (!q) continue;
    lines.push({
      group: CAT_LABEL[it.cat],
      label: `${it.emoji} ${it.name}${q > 1 ? ` × ${q}` : ""}`,
      amount: it.price * q,
      note: it.price ? `${fmt(it.price)}/${it.unit}` : it.unit,
    });
  }
  const subtotal = sum(lines);
  const contingency = roundK(subtotal * CONTINGENCY_RATE);
  const fund = subtotal + contingency;
  const g = GEAR[p.gender] || GEAR.other;
  // Số tiền người dùng tự nhập; tài khoản cũ dùng mức đã chọn trước đây
  const gearAmt = Number.isFinite(p.gearAmt) ? p.gearAmt : (g.levels[p.gear] || 0);
  const shopAmt = Number.isFinite(p.shopAmt) ? p.shopAmt : (p.shopping ? SHOPPING_BUDGET : 0);
  const personal = [
    { id: "gear", label: "👕 Quần áo, đồ đi biển", amount: gearAmt },
    { id: "shop", label: "🎁 Quà, mua sắm", amount: shopAmt },
  ];
  return { lines, subtotal, contingency, fund, personal, personalTotal: sum(personal) };
}

if (typeof module !== "undefined") module.exports = calculateBudget;
