/* Cả nước: dữ liệu nơi đến, hiểu câu "muốn đi đâu", chọn đúng nhân vật, chi phí, chia lịch. */
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import vm from "node:vm";
const c = { console }; vm.createContext(c);
vm.runInContext(["system.js", "vn-data.js", "vn-engine.js"].map((f) => fs.readFileSync(new URL("../app/" + f, import.meta.url), "utf8")).join("\n") + ";globalThis.X={VN_PLACES,VN_GUIDES,VN_ORIGINS,VNEngine,vnGuideArt}", c);
const { VN_PLACES, VN_GUIDES, VNEngine: E, vnGuideArt } = c.X;
const find = (t) => E.find(t);

test("Dữ liệu: mã không trùng, tọa độ trong Việt Nam, đủ điểm chơi và món", () => {
  assert.ok(VN_PLACES.length >= 50);
  assert.equal(new Set(VN_PLACES.map((p) => p.id)).size, VN_PLACES.length);
  for (const p of VN_PLACES) {
    assert.ok(VN_GUIDES[p.guide], p.id); assert.ok(["bac", "trung", "tay", "nam"].includes(p.region), p.id);
    assert.ok(p.lat > 8 && p.lat < 23.5 && p.lon > 102 && p.lon < 110, p.id);
    assert.ok(p.sights.length >= 4 && p.foods.length >= 4, p.id);
    assert.ok(p.months.length && p.months.every((m) => m >= 1 && m <= 12), p.id);
    assert.ok(p.alias.every((a) => a === E.norm(a)), p.id + " " + p.alias);
  }
  for (const g of Object.keys(VN_GUIDES)) { assert.ok(VN_PLACES.filter((p) => p.guide === g).length >= 3, g); assert.match(vnGuideArt(g), /<(svg|img)/); }
});
test("Gọi đúng tên nơi nào thì ra đúng nơi đó", () => {
  for (const p of VN_PLACES) assert.equal(find(`mình muốn đi ${p.name}`).place?.id, p.id, p.name);
  for (const [t, id, g] of [["cho tôi đi sapa với", "sapa", "may"], ["đi sài gòn chơi", "hcm", "pho"], ["muon di phu quoc 4 ngay", "phuquoc", "song"], ["leo Fansipan", "sapa", "may"], ["thăm Đại Nội", "hue", "den"], ["I want to visit Hoi An", "hoian", "den"], ["vịnh Hạ Long 2 ngày", "halong", "song"], ["xem thác bản giốc", "caobang", "may"], ["đi chợ nổi cái răng", "cantho", "sen"], ["động Thiên Đường", "phongnha", "la"], ["trip to Danang", "danang", "song"], ["going to Dalat from Hanoi", "dalat", "may"]]) {
    const r = find(t); assert.equal(r.type, "exact", t); assert.equal(r.place.id, id, t); assert.equal(r.place.guide, g, t);
  }
});
test("Chỉ tả sở thích: ra đúng loại nhân vật", () => {
  for (const [t, g] of [["muốn đi biển", "song"], ["thích săn mây", "may"], ["đi miền Tây sông nước", "sen"], ["khám phá hang động", "la"], ["tìm hiểu lịch sử, cố đô", "den"], ["I love beaches", "song"], ["mountains and rice terraces", "may"], ["đi thành phố ăn uống mua sắm", "pho"]]) {
    const r = find(t); assert.equal(r.type, "match", t); assert.equal(r.place.guide, g, t + " -> " + r.place.id); assert.equal(r.alt.length, 3);
  }
});
test("Nơi xuất phát không bị nhầm là nơi đến, nơi không thích bị loại", () => {
  const a = find("tôi ở Hà Nội muốn đi biển 3 ngày 4 người");
  assert.equal(a.q.from, "hanoi"); assert.equal(a.place.guide, "song"); assert.equal(a.q.days, 3); assert.equal(a.q.people, 4);
  assert.equal(find("từ Sài Gòn đi Đà Lạt").place.id, "dalat"); assert.equal(find("từ Sài Gòn đi Đà Lạt").q.from, "hcm");
  const w = find("cuối tuần đi chơi gần Hà Nội"); assert.ok(E.km(E.origin("hanoi"), w.place) < 250, w.place.id); assert.notEqual(w.place.id, "hanoi");
  const n = find("đi biển nhưng không đi Đà Nẵng"); assert.notEqual(n.place.id, "danang"); assert.equal(n.place.guide, "song");
  assert.notEqual(find("không thích biển, muốn yên tĩnh").place.guide, "song");
});
test("Tháng đi làm đổi kết quả; đọc được ngân sách", () => {
  assert.ok(find("đi biển tháng 12").place.months.includes(12)); assert.ok(find("đi biển tháng 6").place.months.includes(6));
  assert.equal(E.parse("đi 3n2đ tầm 5 triệu").budget, 5e6); assert.equal(E.parse("đi 3n2đ tầm 5 triệu").days, 3);
  assert.equal(E.parse("beach in May").month, 5); assert.equal(E.parse("may I ask").month, 0);
});
test("Không đủ thông tin hoặc nơi chưa có thì nói là chưa biết", () => {
  for (const t of ["", "xin chào", "đi Paris", "abc xyz"]) assert.equal(find(t).type, "none", t);
});
test("Chi phí: cộng đúng, xa hơn tốn hơn, sửa được từng dòng", () => {
  const p = E.byId("sapa"), a = E.cost(p, { days: 3, level: "mid", from: "hanoi" }), b = E.cost(p, { days: 3, level: "mid", from: "hcm" });
  assert.equal(a.total, Object.values(a.lines).reduce((x, y) => x + y, 0)); assert.ok(b.lines.go > a.lines.go); assert.equal(b.travel.mode, "flybus");
  assert.ok(a.travel.road > 250 && a.travel.road < 400, a.travel.road);
  assert.equal(E.cost(p, { days: 3, from: "hanoi", edits: { stay: 0 } }).lines.stay, 0);
  assert.equal(E.cost(E.byId("hanoi"), { days: 2, from: "hanoi" }).lines.go, 0); assert.equal(E.travel(p, null), null);
  assert.ok(E.travel(E.byId("lyson"), "danang").boat);
});
test("Lịch: mỗi điểm một lần, không mất điểm nào, ngày nào cũng có việc khi đủ điểm", () => {
  for (const p of VN_PLACES) for (let n = 1; n <= 7; n++) {
    const s = E.schedule(p, n), all = [...s.days.flatMap((d) => d.sights), ...s.extra];
    assert.equal(s.days.length, n); assert.deepEqual([...all].sort(), [...p.sights].sort());
    if (p.sights.length >= n) assert.ok(s.days.every((d) => d.sights.length), p.id + n);
  }
});
test("Mức góp hằng tháng đủ tiền trước ngày đi", () => {
  const m = E.monthly(6e6, 1e6, "2027-06-10", new Date("2027-01-01T00:00:00")); assert.equal(m.left, 5e6); assert.equal(m.months, 5); assert.ok(m.each * m.months >= m.left);
});
test("Dự toán ngoài Đà Nẵng: cùng khuôn với Đà Nẵng, cộng đúng, lịch nằm trong giờ ở đó", () => {
  const load = (f) => fs.readFileSync(new URL("../app/" + f, import.meta.url), "utf8"), b = { console }; vm.createContext(b);
  vm.runInContext(["hotel-data.js", "data.js", "functions/budget.js", "system.js", "vn-data.js", "vn-engine.js"].map(load).join("\n") + ";globalThis.Y={VN_PLACES,VNPlan,calculateBudget,tripWindow,budgetData,tripDaySlots,TRIP_MINUTE}", b);
  const { VN_PLACES, VNPlan, calculateBudget, tripWindow, budgetData, tripDaySlots, TRIP_MINUTE } = b.Y, dn = calculateBudget(budgetData, { profile: { styles: [], travel: "plane" }, plan: {} });
  for (const place of VN_PLACES) {
    if (place.id === "danang") { assert.equal(VNPlan.of({ trip: "danang" }), null); continue; }
    for (const from of [null, "hanoi", "hcm"]) for (const profile of [{}, { departDate: "2027-06-10", returnDate: "2027-06-13" }]) {
      const u = { profile: { trip: place.id, from, budget: "save", ...profile }, plan: VNPlan.all(place) }, x = calculateBudget(budgetData, u), tag = place.id + from;
      for (const k of Object.keys(dn)) assert.ok(k in x, tag + " thiếu " + k);
      assert.equal(x.fund, x.lines.reduce((a, l) => a + l.amount, 0) + x.contingency, tag); assert.ok(x.fund > 0 && Number.isSafeInteger(x.fund), tag);
      assert.equal(tripWindow(budgetData, u.profile).confirmed, Boolean(profile.departDate), tag);
      const seen = [];
      for (const d of x.days) { const s = tripDaySlots(x.trip, d.day); let end = 0; for (const v of d.visits) { assert.ok(s.fits(v.minute, v.length) && v.minute >= end, tag); end = v.minute + v.length; if (v.item?.cat === "place") seen.push(v.item.id); } }
      assert.equal(new Set(seen).size, seen.length, tag); assert.equal(seen.length + x.leftovers.length, place.sights.length, tag);
    }
  }
});
