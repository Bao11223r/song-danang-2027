/* Bình chọn nơi và ngày đi: đếm phiếu, mã lựa chọn, ngày, và lời hứa "khách không dùng được phần khác" trong luật. */
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import vm from "node:vm";
const c = { console, crypto, URL, document: { addEventListener() {}, baseURI: "https://x.test/app/" } }; vm.createContext(c);
vm.runInContext(["system.js", "vn-data.js", "vn-engine.js", "vote.js"].map((f) => fs.readFileSync(new URL("../app/" + f, import.meta.url), "utf8")).join("\n") + ";globalThis.X={SongVote,VN_PLACES}", c);
const V = c.X.SongVote, plain = (x) => JSON.parse(JSON.stringify(x));
const opt = (id, at = 1) => ({ id, kind: id[0] === "p" ? "place" : "date", by: "a", byName: "A", cost: 0, at }), man = (id, name, ...picks) => ({ id, name, picks: JSON.stringify(picks), up: 1 });
const D1 = "d-2027-06-11_2027-06-13", D2 = "d-2027-06-18_2027-06-20";

test("Đếm phiếu: nhiều lựa chọn một người, đồng hạng, người chưa chọn xong", () => {
  const t = V.tally([opt("p-halong"), opt("p-danang", 2), opt(D1), opt(D2, 2)], [man("a", "Nam", "p-halong", "p-danang", D1, D2), man("b", "Linh", "p-danang", D2), man("c", "Huy", "p-halong"), man("d", "Mai")]);
  assert.deepEqual(plain(t.place.map((o) => [o.label, o.who.length, o.top])), [["Hạ Long", 2, true], ["Đà Nẵng", 2, true]]);
  assert.deepEqual(plain(t.date.map((o) => [o.who.length, o.top])), [[1, false], [2, true]]);
  assert.deepEqual(plain(t.waiting.map((x) => x.name)), ["Huy", "Mai"]);
  assert.equal(V.best(t.date).id, D2); assert.equal(V.best(t.place).id, "p-halong"); assert.equal(V.best([]), null);
});
test("Dữ liệu lạ không làm hỏng bảng: lựa chọn sai, phiếu hỏng, phiếu cho mục đã xóa", () => {
  const t = V.tally([opt("p-khongco"), opt("d-2027-13-40_2027-06-13"), opt("d-2027-06-13_2027-06-11"), { ...opt("p-halong"), kind: "date" }, opt("p-sapa")], [{ id: "a", name: "A", picks: "{hỏng", up: 1 }, { id: "b", name: "B", picks: '[1,null,"p-sapa","p-halong"]', up: 1 }]);
  assert.deepEqual(plain(t.place.map((o) => o.id)), ["p-sapa"]); assert.equal(t.date.length, 0); assert.equal(t.place[0].who.length, 1);
});
test("Mọi nơi trong danh mục đều có mã hợp với luật", () => { for (const p of c.X.VN_PLACES) assert.match(p.id, /^[a-z0-9]{2,20}$/); });
test("Ngày: báo lỗi đúng, viết gọn", () => {
  assert.ok(V.rangeError("2027-06-11", "", "2027-01-01")); assert.ok(V.rangeError("2027-06-11", "2027-06-10", "2027-01-01")); assert.ok(V.rangeError("2026-12-31", "2027-01-02", "2027-01-01")); assert.ok(V.rangeError("2027-02-30", "2027-03-02", "2027-01-01")); assert.ok(V.rangeError("2027-06-01", "2027-08-01", "2027-01-01"));
  assert.equal(V.rangeError("2027-06-11", "2027-06-13", "2027-01-01"), "");
  assert.equal(V.rangeText("2027-06-11", "2027-06-13"), "11–13/6/2027"); assert.equal(V.rangeText("2027-06-30", "2027-07-02"), "30/6 – 2/7/2027"); assert.equal(V.rangeText("2026-12-31", "2027-01-02"), "31/12/2026 – 2/1/2027"); assert.equal(V.rangeText("2027-06-11", "2027-06-11"), "11/6/2027");
  assert.equal(V.rangeNote("2027-06-11", "2027-06-13"), "3 ngày, T6 đến CN"); assert.equal(V.shift("2027-02-27", 2), "2027-03-01");
});
test("Mã trong link: 12 ký tự, nhận chữ thường, bỏ mã sai", () => {
  assert.equal(V.cleanCode("abcdefgh2345"), "ABCDEFGH2345"); for (const x of ["", null, "abc", "ABCDEFGH234<"]) assert.equal(V.cleanCode(x), "");
  assert.equal(V.link("ABCDEFGH2345"), "https://x.test/app/vote.html?c=ABCDEFGH2345");
});
test("Trang khách nạp đúng phiên bản tệp như app (quên tăng thì khách chạy bản cũ)", () => {
  const read = (f) => fs.readFileSync(new URL("../app/" + f, import.meta.url), "utf8"), app = read("index.html");
  for (const [, f, v] of read("vote.html").matchAll(/(?:src|href)="([\w-]+\.(?:js|css))\?v=(\d+)"/g)) if (f !== "vote-page.js") assert.ok(app.includes(`${f}?v=${v}"`), f);
});
