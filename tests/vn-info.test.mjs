/* Mô tả, giá, mẹo của mọi nơi đến: đủ, khớp thứ tự với vn-data.js, giá đọc được. */
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import vm from "node:vm";
const c = { console, document: {} }; vm.createContext(c);
vm.runInContext(["system.js", "vn-data.js", "vn-load.js", "vn-info.js", "vn-info-en.js"].map((f) => fs.readFileSync(new URL("../app/" + f, import.meta.url), "utf8")).join("\n") + ";globalThis.X={VN_PLACES,VNInfo,VN_INFO_ROWS,VN_INFO_EN_ROWS}", c);
const { VN_PLACES, VNInfo, VN_INFO_ROWS, VN_INFO_EN_ROWS } = c.X; VNInfo.parse(VN_INFO_ROWS);
const KINDS = ["bien", "nui", "thac", "ho", "hang", "rung", "ditich", "tamlinh", "baotang", "lang", "pho", "cho", "vuichoi", "checkin"];
const lines = VN_INFO_ROWS.trim().split("\n"), blocks = {};
for (const l of lines) { const a = l.split("|"); if (l[0] === "@") blocks.cur = blocks[a[0].slice(1)] = { s: 0, f: 0 }; else blocks.cur[a[0]]++; }
delete blocks.cur;

test("Đủ mọi nơi đến, đúng thứ tự, đúng số điểm chơi và món ăn", () => {
  assert.deepEqual(Object.keys(blocks), Array.from(VN_PLACES, (p) => p.id));
  assert.equal(lines.filter((l) => l[0] === "@").length, VN_PLACES.length);
  for (const p of VN_PLACES) assert.deepEqual(blocks[p.id], { s: p.sights.length, f: p.foods.length }, p.id);
});
test("Mỗi dòng đúng số cột, không có ô trống hay chữ hỏng", () => {
  for (const l of lines) {
    const a = l.split("|"), n = { s: 5, f: 3 }[a[0]] || (l[0] === "@" ? 5 : 0);
    assert.equal(a.length, n, l); assert.ok(a.every((x) => x.trim()), l); assert.doesNotMatch(l, /undefined|null|NaN|\$\{/, l);
  }
  for (const p of VN_PLACES) { const x = VNInfo.place(p.id); for (const k of ["intro", "around", "gifts", "note"]) assert.ok(x[k], p.id + " " + k); }
});
test("Loại hợp lệ, giá phân tích được, nguồn là https", () => {
  for (const l of lines.filter((l) => l[0] !== "@")) assert.match(l.split("|")[l[0] === "s" ? 2 : 1], /^(\?|(free|\d+(-\d+)?)( https:\/\/[^\s|]+)?)$/, l);
  for (const p of VN_PLACES) for (const [t, list] of [["s", p.sights], ["f", p.foods]]) list.forEach((name, i) => {
    const x = VNInfo.item(`vn-${p.id}-${t}${i}`), tag = `${p.id} ${name}`; assert.ok(x, tag);
    if (t === "s") { assert.ok(KINDS.includes(x.kind), tag); assert.ok(x.when, tag); } else { assert.equal(x.kind, "food", tag); assert.ok(x.price.lo > 0, tag); }
    if (x.price.lo !== null) assert.ok(x.price.lo <= x.price.hi, tag);
    if (x.price.url) assert.equal(new URL(x.price.url).protocol, "https:", tag);
  });
});
test("Không có mô tả nào trùng nhau", () => {
  const seen = new Map();
  for (const l of lines) { const a = l.split("|"), d = l[0] === "@" ? a[1] : a.at(-1); assert.ok(!seen.has(d), d); seen.set(d, l); }
});

/* Bản tiếng Anh: cùng nơi, cùng thứ tự, đủ từng dòng. */
const en = VN_INFO_EN_ROWS.trim().split("\n");
test("Tiếng Anh: khớp từng dòng với bản tiếng Việt", () => {
  const shape = (rows) => rows.map((l) => l[0] === "@" ? l.split("|")[0] : l[0]);
  assert.deepEqual(shape(en), shape(lines));
  for (const l of en) { const a = l.split("|"); assert.equal(a.length, { s: 3, f: 2 }[a[0]] || 5, l); assert.ok(a.every((x) => x.trim()), l); assert.doesNotMatch(l, /undefined|null|NaN|\$\{/, l); }
});
test("Tiếng Anh: không sót câu tiếng Việt, không trùng mô tả", () => {
  const seen = new Set();
  for (const l of en) {
    assert.doesNotMatch(l, /[ăắằẳẵặơớờởỡợưứừửữựạảấầẩẫậẹẻẽếềểễệỉĩịọỏốồổỗộụủũỳỵỷỹ]/i, l);
    const a = l.split("|"), d = l[0] === "@" ? a[1] : a.at(-1); assert.ok(!seen.has(d), d); seen.add(d);
  }
});
test("Xem tiếng Anh thì ra tiếng Anh, giá và loại giữ nguyên; xem tiếng Việt thì như cũ", () => {
  VNInfo.parseEn(VN_INFO_EN_ROWS); const vi = VNInfo.item("sapa-s0"), place = VNInfo.place("hue"); assert.equal(vi.lang, "vi");
  vm.runInContext('globalThis.SongI18n = { lang: () => "en" }', c);
  for (const p of VN_PLACES) { assert.equal(VNInfo.place(p.id).lang, "en", p.id); p.sights.forEach((_, i) => assert.equal(VNInfo.item(`${p.id}-s${i}`).lang, "en")); p.foods.forEach((_, i) => assert.equal(VNInfo.item(`${p.id}-f${i}`).lang, "en")); }
  const x = VNInfo.item("sapa-s0"); assert.notEqual(x.desc, vi.desc); assert.equal(x.price.lo, vi.price.lo); assert.equal(x.kind, vi.kind); assert.notEqual(VNInfo.place("hue").intro, place.intro);
  vm.runInContext("delete globalThis.SongI18n", c);
});
/* Dữ liệu không tự mâu thuẫn: tháng đẹp không rơi vào tháng mà lưu ý nói biển động, tàu nghỉ. */
test("Đảo: tháng đẹp không trùng tháng biển động trong lưu ý", () => {
  for (const [id, bad] of [["phuquy", [11, 12, 1, 2]], ["namdu", [6, 7, 8, 9, 10]], ["lyson", [9, 10, 11, 12, 1, 2]], ["condao", [11, 12, 1, 2]], ["phuquoc", [6, 7, 8, 9, 10]]]) { const p = VN_PLACES.find((p) => p.id === id); assert.ok(!p.months.some((m) => bad.includes(m)), id); }
});
