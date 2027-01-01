/* Xếp lịch: gom theo khu, đúng giờ mở cửa, Cầu Rồng vào đêm phun lửa. */
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import vm from "node:vm";
const c = { window: {}, console }; vm.createContext(c);
vm.runInContext(["hotel-data.js", "data.js", "functions/budget.js"].map((f) => fs.readFileSync(new URL("../app/" + f, import.meta.url), "utf8")).join("\n") + ";globalThis.X={CATALOG,scheduleTripVisits,tripWindow,TRIP,TRAVEL_OPTIONS,TRIP_AREAS,TRIP_OPEN,fireNight}", c);
const X = c.X;
const run = (from, to, plan) => X.scheduleTripVisits(X.tripWindow(X, { travel: "plane", departDate: from, returnDate: to }), X.CATALOG, plan);
const where = (r, id) => r.days.filter((d) => d.visits.some((v) => v.item?.id === id)).map((d) => new Date(d.day).getUTCDay());

test("Mọi điểm chơi đều thuộc một khu", () => {
  const ids = new Set(X.CATALOG.map((x) => x.id));
  for (const id of Object.keys(X.TRIP_AREAS)) assert.ok(ids.has(id), id);
  for (const x of X.CATALOG) if (["place", "photo"].includes(x.cat)) assert.ok(X.TRIP_AREAS[x.id], x.id);
});
test("Cầu Rồng xếp vào đêm phun lửa nếu chuyến đi có, không thì vẫn được xếp", () => {
  for (let i = 0; i < 7; i++) {
    const day = (n) => new Date(Date.UTC(2027, 5, 14 + i + n)).toISOString().slice(0, 10);
    const r = run(day(0), day(3), { dragon: 1, loveb: 1, songhan: 1 });
    assert.equal(where(r, "dragon").length, 1);
    const nights = r.days.slice(0, -1).some((d) => X.fireNight(d.day));
    if (nights) assert.ok([0, 5, 6].includes(where(r, "dragon")[0]), day(0));
  }
});
test("Không xếp vào giờ đóng cửa, không mất hay nhân đôi mục nào", () => {
  const plan = Object.fromEntries(X.CATALOG.filter((x) => ["place", "photo", "food"].includes(x.cat)).map((x) => [x.id, 1]));
  for (const [a, b] of [["2027-06-18", "2027-06-21"], ["2027-07-01", "2027-07-15"]]) {
    const r = run(a, b, plan), seen = {};
    for (const d of r.days) for (const v of d.visits) if (v.item) {
      seen[v.item.id] = (seen[v.item.id] || 0) + 1;
      const h = X.TRIP_OPEN[v.item.id];
      if (h) assert.ok(v.minute >= h[0] && v.minute + v.length <= h[1], v.item.id + " " + v.minute);
    }
    for (const { it, n } of r.leftovers) seen[it.id] = (seen[it.id] || 0) + n;
    for (const id of Object.keys(plan)) assert.equal(seen[id], 1, id);
  }
});
test("Hai điểm cùng khu được xếp liền nhau", () => {
  const r = run("2027-06-18", "2027-06-21", { marble: 1, chohan: 1, conga: 1, nguhanhvillage: 1, cham: 1 });
  const day = r.days.find((d) => d.visits.some((v) => v.item?.id === "marble"));
  assert.ok(day.visits.some((v) => v.item?.id === "nguhanhvillage"));
});
