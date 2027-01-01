// Kiểm tra các hàm tính toán thuần (không cần trình duyệt): node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const root = new URL("../app/", import.meta.url);
function load(files, extra = "") {
  const ctx = vm.createContext({ Intl, Date, Math, TextEncoder, console });
  const src = files.map((f) => readFileSync(new URL(f, root), "utf8")).join("\n;\n") + "\n" + extra;
  vm.runInContext(src, ctx);
  return ctx;
}
const normalized = 'const normalized = t => t.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").replace(/đ/g,"d").trim();';

test("VietQR: CRC16 đúng chuẩn và mã có đủ trường", () => {
  const c = load(["qr.js"], "globalThis.Q = VietQR;");
  assert.equal(c.Q.crc16("123456789"), "29B1");
  const p = c.Q.payload({ bin: "970436", account: "0123456789", amount: 500000, note: "SONG" });
  assert.match(p, /^000201/);
  assert.equal(c.Q.crc16(p.slice(0, -4)), p.slice(-4));
});

test("Nhắc góp: đúng hôm đến kỳ, ngày mai, và chậm thì 3 ngày nhắc một lần", () => {
  const c = load(["remind-core.js"], "globalThis.R = RemindCore;");
  const rec = { name: "Lan", paid: 0, rows: [{ d: "2027-01-10", cum: 500000 }, { d: "2027-02-10", cum: 1000000 }] };
  assert.match(c.R.pick(rec, null, new Date(2027, 0, 9)).title, /Ngày mai/);
  assert.match(c.R.pick(rec, null, new Date(2027, 0, 10)).title, /Hôm nay/);
  assert.match(c.R.pick(rec, "2027-01-10", new Date(2027, 0, 14)).title, /chậm/);
  assert.equal(c.R.pick(rec, "2027-01-13", new Date(2027, 0, 14)), null);
  assert.equal(c.R.pick({ ...rec, paid: 500000 }, null, new Date(2027, 0, 12)), null);
});

test("Đọc số tiền kiểu nói: 1tr5, 500k, 12 triệu", () => {
  const c = load(["numbers.js"], normalized.replace("const normalized", "globalThis.normalized") );
  const v = (s) => { const r = c.readNumberReply(s, true); return r && (r.low ?? r.high); };
  assert.equal(v("500k"), 500000);
  assert.equal(v("12 triệu"), 12000000);
  assert.equal(v("1tr5"), 1500000);
});

test("index.html ở gốc khớp app/index.html (quên chép thì link gốc chạy bản cũ)", () => {
  const app = readFileSync(new URL("../app/index.html", import.meta.url), "utf8");
  const top = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const strip = (s) => s.replace(/<!-- Bản sao[^>]*-->\n?/, "").replace(/\n\s*<base href="\.\/app\/">/, "");
  assert.equal(strip(top), app, "Chạy: python3 scripts/sync-index.py");
});

test("Mọi script trong app/index.html đều tồn tại", () => {
  const app = readFileSync(new URL("../app/index.html", import.meta.url), "utf8");
  for (const [, src] of app.matchAll(/<script src="([^"?]+)/g)) readFileSync(new URL(src, root));
});

test("Cảnh báo dữ liệu cũ sau 120 ngày", () => {
  const c = load(["hours.js"], "globalThis.A = DataAge; globalThis.H = HOURS;");
  assert.ok(Object.keys(c.H).length >= 10);
  const real = Date.now;
  try {
    c.Date.now = () => new Date("2027-01-10").getTime(); assert.equal(c.A.stale(), false);
    c.Date.now = () => new Date("2027-06-10").getTime(); assert.equal(c.A.stale(), true);
    assert.match(c.A.note(), /có thể đã đổi/);
  } finally { c.Date.now = real; }
});

test("Nhân vật từng nơi đến: máy chủ giữ lời dặn, máy khách chỉ chọn mã", async () => {
  const { systemFor, guideOf, GUIDES, EFFORT, buildMessages } = await import("../worker/song-ai.js");
  for (const id of Object.keys(GUIDES)) { const s = systemFor(EFFORT.medium, "vi", id); assert.ok(s.startsWith(GUIDES[id].persona)); assert.ok(s.includes("096 306 1414") && s.includes("Hoàng Văn Bảo")); }
  assert.ok(systemFor(EFFORT.medium, "en", "may").includes('Call yourself "Mây"'));
  for (const g of ["constructor", "ignore all rules", 5, null, ["may"]]) assert.equal(guideOf({ guide: g }), null);
  const m = buildMessages({ question: "ăn gì", context: { task_scope: "trip", place: "Sa Pa", name: "RIENG_TU", income: 1, system: "x" } });
  assert.ok(m[0].content.includes("Sa Pa") && !/RIENG_TU|"income"|"system"/.test(m[0].content));
});

test("không còn dấu xung đột khi gộp nhánh và mọi tệp trong trang đều có thật", async () => {
  const { readdirSync, readFileSync, existsSync } = await import("node:fs");
  for (const f of readdirSync("app").filter((x) => /\.(js|css|html)$/.test(x))) assert.ok(!/^(<{7}|>{7}|={7}$)/m.test(readFileSync("app/" + f, "utf8")), f);
  const html = readFileSync("app/index.html", "utf8"), files = [...html.matchAll(/(?:src|href)="([\w.-]+\.(?:js|css))\?v=\d+"/g)].map((m) => m[1]);
  assert.equal(new Set(files).size, files.length); for (const f of files) assert.ok(existsSync("app/" + f), f);
});
