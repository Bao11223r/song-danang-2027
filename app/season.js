/* Gợi ý theo mùa và thời tiết Đà Nẵng: địa điểm nào hợp tháng đi, ăn gì, nên tránh gì.
   Khí hậu (tổng hợp từ danangfantasticity.com, vinpearl.com, nomadotravel.app, vietnamtourism.com, 12/2026):
   - Mùa khô tháng 1–8; đẹp nhất cuối tháng 2–5 (khô, ấm, chưa quá nóng).
   - Tháng 6–8: cao điểm, biển lặng, nắng gắt, đông khách; thường có Lễ hội pháo hoa DIFF (cuối 5 – đầu 7, tối thứ Bảy).
   - Mùa mưa tháng 9–12; tháng 10 mưa nhiều nhất, có thể ngập, cuối năm có bão. Tháng 12–2 mát, biển động.
   Khi còn trong 16 ngày, dự báo thật cho ngày đi (Open-Meteo) được dùng thay cho số liệu trung bình. */
const Season = (() => {
  // beach: 2 tắm biển đẹp, 1 tạm được, 0 không nên | rain: 0 khô, 1 có mưa, 2 mưa nhiều | heat: 0 mát, 1 ấm, 2 nóng gắt
  const MONTHS = {
    1: { beach: 0, rain: 1, heat: 0, text: "Mùa khô se lạnh, trời mát, biển còn động nên ít tắm biển" },
    2: { beach: 1, rain: 0, heat: 0, text: "Trời mát, khô ráo, cuối tháng biển bắt đầu đẹp" },
    3: { beach: 2, rain: 0, heat: 1, text: "Khô ráo, ấm áp, một trong những tháng đẹp nhất để đi" },
    4: { beach: 2, rain: 0, heat: 1, text: "Biển xanh, nắng đẹp, chưa quá nóng" },
    5: { beach: 2, rain: 0, heat: 2, text: "Nắng nóng, biển đẹp, rất hợp tắm biển" },
    6: { beach: 2, rain: 0, heat: 2, text: "Cao điểm hè: biển lặng, nắng gắt, đông khách" },
    7: { beach: 2, rain: 0, heat: 2, text: "Cao điểm hè: biển lặng, nắng gắt, đông khách" },
    8: { beach: 2, rain: 1, heat: 2, text: "Còn nắng nóng, cuối tháng bắt đầu có mưa bất chợt" },
    9: { beach: 1, rain: 1, heat: 1, text: "Chuyển sang mùa mưa, hay mưa chiều tối" },
    10: { beach: 0, rain: 2, heat: 1, text: "Tháng mưa nhiều nhất, dễ ngập, có thể có bão" },
    11: { beach: 0, rain: 2, heat: 0, text: "Mùa mưa bão, trời mát, biển động" },
    12: { beach: 0, rain: 1, heat: 0, text: "Trời mát, còn mưa, biển động" },
  };
  const TAGS = {
    mykhe: ["beach"], phamvandong: ["beach", "sunrise"], namo: ["sea"], ghenhbang: ["sea"], obama: ["sea"], muinghe: ["sea", "sunrise"],
    baibut: ["outdoor"], tiensa: ["outdoor"], sontra: ["outdoor"], banco: ["outdoor", "ride"], haivan: ["outdoor", "ride"], sontranight: ["night", "ride"],
    marble: ["outdoor"], nguhanhvillage: ["outdoor"], stmarina: ["sea"], bana: ["cool"], thantai: ["hotspring"], hoaphuthanh: ["river"],
    mikazuki: ["indoorwater"], cham: ["indoor"], art3d: ["indoor"], dongdinh: ["indoor"], chohan: ["indoor"], chocon: ["indoor"],
    helio: ["night"], chodemst: ["night"], dragon: ["night", "diff"], loveb: ["night"], cruise: ["night", "boat", "diff"], songhan: ["night", "diff"],
    apec: ["night"], tranthily: ["night"], thuanphuoc: ["night"], conga: ["city"], rooftop: ["night"],
    miquang: ["hot"], bunchaca: ["hot"], banhcanh: ["hot"], bethui: ["hot"], banhxeo: ["hot"], bunmam: ["hot"], comga: ["hot"], oc: ["hot", "seafood"],
    haisan: ["seafood"], goica: ["seafood"], banhbeo: [], banhtrang: [], banhmi: [],
    kembo: ["cold"], chelien: ["cold"], xoaxoa: ["cold"], nuocdua: ["cold"], cafe: [], marinacafe: [],
  };
  const tripMonth = () => Number(tripDay(currentTrip().arrival).slice(5, 7));
  let forecast = null; // { rainy: bool, hot: bool } từ dự báo thật
  function setForecast(f) { forecast = f; }
  function now(m = tripMonth()) {
    const s = { ...MONTHS[m], month: m };
    if (forecast) {
      if (forecast.rainy) { s.rain = 2; s.beach = Math.min(s.beach, 1); s.fromForecast = true; }
      else if (forecast.dry) { s.rain = 0; s.fromForecast = true; }
      if (forecast.hot) s.heat = 2;
    }
    return s;
  }
  // Điểm hợp mùa của một mục (dương: nên đi, âm: nên cân nhắc) kèm lý do ngắn
  const dated = () => typeof hasDates !== "function" || hasDates(); // chưa chọn ngày thì không nói gì về tháng
  function score(id, s = now()) {
    const t = TAGS[id] || [], R = [];
    let v = 0;
    const add = (n, why) => { v += n; if (why) R.push([Math.abs(n), n > 0, why]); };
    if (t.includes("beach")) s.beach === 2 ? add(3, "biển đẹp, tắm biển thích") : s.beach === 1 ? add(0) : add(-3, "biển động, ít người tắm");
    if (t.includes("sea")) s.rain === 2 ? add(-2, "mưa, sóng lớn, đá trơn") : s.beach === 2 && add(1, "biển trong, đẹp");
    if (t.includes("sunrise")) s.rain === 0 && add(1, "trời quang, dễ ngắm bình minh");
    if (t.includes("ride")) s.rain === 2 ? add(-2, "mưa nhiều, đường đèo núi trơn") : s.rain === 0 && add(1, "trời khô, ngắm cảnh đẹp");
    else if (t.includes("outdoor")) s.rain === 2 ? add(-1, "ngoài trời, nên đi lúc tạnh mưa") : s.rain === 0 && add(1, "trời khô, ngắm cảnh đẹp");
    if (t.includes("ride") && s.heat === 2) add(0, "nên đi sáng sớm hoặc chiều mát");
    if (t.includes("indoor")) { if (s.rain >= 1) add(s.rain, s.rain === 2 ? "trong nhà, không sợ mưa" : "trong nhà, mưa bất chợt cũng không sao"); if (s.heat === 2) add(1, "tránh nắng trưa"); }
    if (t.includes("indoorwater")) add(s.heat === 2 ? 2 : s.rain === 2 ? 1 : 0, s.heat === 2 ? "giải nhiệt ngày nắng" : "chơi nước trong nhà khi mưa");
    if (t.includes("cool")) s.heat === 2 ? add(2, "trên núi mát, tránh nóng") : s.rain === 2 && add(-1, "mưa mù, ít thấy cảnh");
    if (t.includes("hotspring")) s.heat === 0 ? add(2, "trời mát, tắm khoáng nóng rất hợp") : s.heat === 2 && add(-1, "trời nóng, ngâm nước nóng hơi mệt");
    if (t.includes("river")) s.rain === 2 ? add(-3, "mưa lũ, trượt thác có thể tạm dừng") : s.heat === 2 && add(2, "giải nhiệt ngày hè");
    if (t.includes("boat")) s.rain === 2 && add(-1, "mưa bão có thể huỷ chuyến");
    if (t.includes("night")) s.heat === 2 ? add(1, "tối mát, dễ đi dạo") : s.rain === 2 && add(-1, "tối hay mưa");
    if (t.includes("diff") && [6, 7].includes(s.month)) add(2, "mùa pháo hoa DIFF bên sông Hàn");
    if (t.includes("hot")) s.heat === 0 || s.rain === 2 ? add(1, "món nóng, hợp trời mát mưa") : s.heat === 2 && add(0, "ăn sáng hoặc tối cho đỡ nóng");
    if (t.includes("cold")) s.heat === 2 ? add(2, "mát lạnh, giải nhiệt") : (s.heat === 0 || s.rain === 2) && add(-1, "trời mát mưa, món lạnh kém hợp");
    if (t.includes("seafood")) s.rain === 2 ? add(-1, "tàu ít ra khơi, hải sản ít và đắt hơn") : s.beach === 2 && add(1, "mùa biển lặng, hải sản tươi");
    R.sort((a, b) => b[0] - a[0]);
    const pick = R.find((r) => (v >= 0 ? r[1] : !r[1])) || R[0];
    return { v, why: pick && dated() ? pick[2] : "" };
  }
  const label = (v) => (!dated() ? "ok" : v >= 2 ? "good" : v <= -2 ? "bad" : "ok");
  function rank(cats, opts = {}) {
    const s = now();
    return CATALOG.filter((x) => cats.includes(x.cat) && (!opts.exclude || !opts.exclude(x)))
      .map((x, i) => ({ it: x, i, ...score(x.id, s) })).sort((a, b) => b.v - a.v || a.i - b.i);
  }
  const monthName = () => dated() ? `tháng ${tripMonth()}` : "mùa đẹp";
  function summary() {
    if (!dated()) return "Đà Nẵng đẹp nhất từ tháng 3 đến tháng 8. Tháng 6–7 thường có Lễ hội pháo hoa DIFF. Chọn ngày đi để xem gợi ý đúng tháng của bạn.";
    const s = now();
    return `${s.text}${s.fromForecast ? " (theo dự báo cho ngày đi)" : ""}.${s.heat === 2 ? " Ra ngoài trời nên đi sáng sớm hoặc sau 15h30, nhớ kem chống nắng, mũ và nước." : ""}${s.rain === 2 ? " Mang áo mưa, ưu tiên điểm trong nhà, theo dõi tin bão trước ngày đi." : ""}${[6, 7].includes(s.month) ? " Mùa này thường có Lễ hội pháo hoa DIFF tối thứ Bảy (lịch 2027 chưa công bố)." : ""}`;
  }
  // Các mục trong kế hoạch không hợp mùa và gợi ý thay
  function planIssues(u) {
    const s = now(), out = [], used = new Set(); if (!dated()) return out;
    for (const [id, q] of Object.entries(u.plan || {})) {
      if (!q) continue;
      const it = CATALOG.find((x) => x.id === id);
      if (!it) continue;
      const sc = score(id, s);
      if (sc.v <= -2) {
        const alt = rank([it.cat], { exclude: (x) => (u.plan[x.id] || 0) > 0 || x.id === id || used.has(x.id) }).find((a) => a.v >= 1);
        if (alt) used.add(alt.it.id);
        out.push({ it, why: sc.why, alt });
      }
    }
    return out;
  }
  // Tạo kế hoạch mới: bỏ mục rất không hợp mùa, thay bằng mục cùng loại hợp mùa
  function adjustPlan(q) {
    const s = now();
    for (const id of Object.keys(q)) {
      if (!q[id] || score(id, s).v > -3) continue;
      const it = CATALOG.find((x) => x.id === id);
      delete q[id];
      const alt = it && rank([it.cat], { exclude: (x) => (q[x.id] || 0) > 0 || x.id === id })[0];
      if (alt && alt.v >= 1) q[alt.it.id] = 1;
    }
    if (s.heat === 2 && !q.nuocdua) q.nuocdua = 1;
    return q;
  }
  return { MONTHS, score, rank, label, now, summary, monthName, planIssues, adjustPlan, setForecast, forecast: () => forecast, tripMonth };
})();
