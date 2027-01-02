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
test("Chưa biết đi đâu: gợi ý theo tháng, ngân sách, nơi ở; nơi lạ thì vẫn nói chưa biết", () => {
  const now = new Date().getMonth() + 1;
  for (const t of ["chưa biết đi đâu", "mùa này đi đâu đẹp", "not sure where to go"]) { const r = find(t); assert.equal(r.type, "match", t); assert.equal(r.q.month, now); assert.ok(r.place.months.includes(now), t); assert.equal(r.alt.length, 3); }
  const a = find("tôi ở Hà Nội, 2 ngày, 2 triệu"); assert.equal(a.type, "match"); assert.notEqual(a.place.id, "hanoi");
  for (const p of [a.place, ...a.alt]) { assert.ok(E.cost(p, { days: 2, from: "hanoi" }).total <= 2e6, p.id); assert.ok(E.km(E.origin("hanoi"), p) < 260, p.id); }
  const d = find("ở Đà Nẵng đi đâu gần"); assert.equal(d.q.from, "danang"); assert.notEqual(d.place.id, "danang"); assert.ok(E.km(E.origin("danang"), d.place) < 260, d.place.id);
  assert.equal(find("ở Đà Nẵng có gì chơi").place.id, "danang");
  for (const t of ["đi Paris 3 ngày 5 triệu", "đi Paris từ Hà Nội 4 ngày"]) assert.equal(find(t).type, "none", t);
});
test("Đọc chữ Nên đi thành buổi trong ngày, cả hai thứ tiếng", () => {
  for (const [t, want] of [["Sáng sớm", "early"], ["Sáng sớm hoặc chiều", "early afternoon"], ["Hoàng hôn, buổi tối", "sunset evening"], ["Chiều tối", "sunset evening"], ["Bình minh hoặc sau 16 giờ, tháng 4–8", "dawn late"], ["Trưa tới chiều, ngày ráo", "afternoon noon"], ["Sáng hoặc chiều, tránh trưa nắng", "afternoon morning"], ["Sáng sớm, trước khi tàu đoàn tới", "early"], ["Ngày trời quang, tới sớm", "early"], ["Tháng 3–8", ""], ["Sau khi trời tối", "evening"], ["Early morning or late afternoon", "early late"], ["Evening", "evening"]])
    assert.deepEqual([...E.times(t)].sort(), want.split(" ").filter(Boolean).sort(), t);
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

// Dữ liệu thật của VNInfo, như khi app đã tải xong
const full = (() => {
  const load = (f) => fs.readFileSync(new URL("../app/" + f, import.meta.url), "utf8"), b = { console, document: { addEventListener() {}, dispatchEvent() {} } }; vm.createContext(b);
  vm.runInContext(["hotel-data.js", "data.js", "functions/budget.js", "system.js", "vn-data.js", "vn-info.js", "vn-load.js"].map(load).join("\n") + ";VNInfo.parse(VN_INFO_ROWS);" + load("vn-engine.js") + ";globalThis.Y={VN_PLACES,VNPlan,VNEngine,VNInfo,plan:(u)=>calculateBudget(budgetData,u)}", b); return b.Y;
})();
const LV = { save: "save", normal: "mid", comfy: "high" };
test("Một bộ tính: Đi đâu, So sánh và Kế hoạch ra cùng tổng; quỹ đủ trả vé và giảm khi bỏ điểm", () => {
  const { VN_PLACES, VNPlan, VNEngine: F, plan } = full;
  for (const p of VN_PLACES) if (p.id !== "danang") for (const from of [null, "hanoi", "hcm"]) for (const budget of Object.keys(LV)) for (const days of [1, 3, 5]) {
    const u = { profile: { trip: p.id, from, budget, days }, plan: VNPlan.all(p) }, x = plan(u), tag = [p.id, from, budget, days].join();
    assert.equal(x.fund, F.cost(p, { days, level: LV[budget], from }).total, tag); assert.equal(x.fund, VNPlan.quick(u, p, { days, level: LV[budget], from }).total, tag);
    assert.ok(x.activityTotal >= F.tickets(p).total, tag);
    for (const k of Object.keys(u.plan).filter((k) => /-s\d+$/.test(k) && F.visit(k.slice(3)).fee > 0)) { const rest = { ...u.plan, [k]: 0 }, same = F.tickets(p, rest).total === F.tickets(p, u.plan).total; if (same) { assert.ok(/^vn-(hoian|halong|bachma|cattien)-/.test(k), tag + k); continue; } assert.ok(plan({ ...u, plan: { ...u.plan, [k]: 0 } }).fund < x.fund, tag + k); }
  }
  const hue = F.byId("hue"), u = { profile: { trip: "hue", from: "hanoi", days: 4, edits: { fun: 123000 } }, plan: VNPlan.all(hue) };
  assert.equal(plan(u).activityTotal, 123000); // số tự nhập không bị giá vé ghi đè
  const s = F.tickets(hue); assert.equal(s.paid + s.free + s.unknown + s.waiting, hue.sights.length); assert.equal(s.waiting, 0);
});
test("Vé dùng chung chỉ tính một lần", () => {
  const { VNEngine: F } = full, h = F.byId("hoian"), only = (...i) => Object.fromEntries(i.map((n) => [`vn-hoian-s${n}`, 1]));
  assert.equal(F.tickets(h, only(0)).total, 80000); assert.equal(F.tickets(h, only(0, 1, 2)).total, 80000); assert.equal(F.tickets(h, only(0, 1, 2)).real, 80000);
});
test("Lịch theo Nên đi: không xếp trái buổi, không chồng giờ, ngày nào cũng có việc", () => {
  const { VN_PLACES, VNPlan, VNEngine: F, plan } = full, ok = { dawn: [0, 560], early: [0, 720], morning: [0, 720], noon: [600, 1080], afternoon: [600, 1080], late: [840, 1200], sunset: [840, 1200], evening: [960, 1320] };
  for (const p of VN_PLACES) if (p.id !== "danang") for (let days = 2; days <= 5; days++) {
    const x = plan({ profile: { trip: p.id, from: "hanoi", days }, plan: VNPlan.all(p) }), tag = p.id + days; let seen = x.leftovers.length;
    const pairs = p.sights.filter((_, i) => F.visit(`${p.id}-s${i}`).after).length; // "sau khi xuống đền" đi cùng ngày với điểm trước
    if (p.sights.length - pairs >= days) assert.ok(x.days.every((d) => d.visits.some((v) => !v.meal)), tag);
    for (const d of x.days) { let end = 0; for (const v of d.visits) { assert.ok(v.minute >= end, tag); end = v.minute + v.length; if (v.meal) continue; seen++; const at = F.visit(v.item.id.slice(3)).at; assert.ok(!at.length || at.some((k) => v.minute >= ok[k][0] && v.minute < ok[k][1]), `${tag} ${v.item.name} ${v.minute} ${at}`); } }
    assert.equal(seen, p.sights.length, tag);
  }
  const at = (id, name, days = 3) => plan({ profile: { trip: id, from: "hanoi", days }, plan: VNPlan.all(F.byId(id)) }).days.flatMap((d) => d.visits).find((v) => !v.meal && v.item.name.includes(name)).minute;
  assert.ok(at("cantho", "Cái Răng") < 480); assert.ok(at("hue", "Tam Giang", 4) >= 1000); assert.ok(at("phuquoc", "Grand World") >= 1100); assert.ok(at("sapa", "Nhà thờ đá") >= 1000);
});
test("Ở ngay nơi đến: không có tiền đi lại khứ hồi, tiền phòng, và có cả ngày để chơi", () => {
  const { VNPlan, VNEngine: F, plan } = full, x = plan({ profile: { trip: "hanoi", from: "hanoi", days: 2 }, plan: VNPlan.all(F.byId("hanoi")) });
  assert.ok(x.home); assert.equal(x.transitTotal + x.stayTotal, 0); assert.equal(x.trip.transit, 0); assert.ok(x.days[0].visits.some((v) => !v.meal && v.minute < 720));
});
