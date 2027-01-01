/* Một nguồn khai báo: nhân vật, sáu mục, trường dữ liệu và việc AI làm được phải khớp giữa app, máy chủ AI và giao diện. */
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import { createRequire } from "node:module";
const S = createRequire(import.meta.url)("../app/system.js"), app = new URL("../app/", import.meta.url), read = (f) => fs.readFileSync(new URL(f, app), "utf8");
const { GUIDES, systemFor, EFFORT, buildMessages } = await import("../worker/song-ai.js");

test("Máy chủ AI dùng đúng danh sách nhân vật của app; nhân vật nào cũng đủ thông tin và màu", () => {
  assert.equal(GUIDES, S.guides); const css = read("vn.css");
  for (const [id, g] of Object.entries(S.guides)) {
    for (const k of ["name", "icon", "kind", "hi", "persona", "pack", "tips", "login"]) assert.ok(g[k]?.length, id + " thiếu " + k);
    assert.ok(Number.isFinite(g.hue), id); assert.ok(g.persona.includes("Bạn là " + g.name)); assert.ok(css.includes(`[data-g="${id}"]`), id);
  }
});
test("AI nào cũng được mô tả đủ hệ thống: sáu mục, nhân vật khác, việc làm được", () => {
  for (const id of [null, ...Object.keys(S.guides)]) {
    const text = systemFor(EFFORT.medium, "vi", id);
    for (const [n] of Object.values(S.sections)) assert.ok(text.includes(n), id + n);
    for (const [k, g] of Object.entries(S.guides)) if (k !== (id || "song")) assert.ok(text.includes(`${g.name} (${g.kind[0]})`));
    for (const [k, a] of Object.entries(S.actions)) assert.equal(text.includes(`${k}=<${a.arg}>`), Boolean(id) || !a.vn, `${id} ${k}`);
  }
  assert.ok(!systemFor(EFFORT.medium, "vi", null, false).includes("[[do:")); // chat nhóm không được sửa chuyến đi
});
test("Sáu mục khai báo khớp với thanh điều hướng", () => {
  const html = read("index.html"); for (const [id, [name]] of Object.entries(S.sections)) assert.match(html, new RegExp(`data-tab="${id}"[\\s\\S]{0,700}?<span>${name}</span>`));
});
test("Mọi trường của hồ sơ đều khai báo là dùng chung hay riêng từng chuyến", () => {
  const p = [...S.keys.person, ...S.keys.trip], u = [...S.keys.personData, ...S.keys.tripData];
  assert.equal(new Set(p).size, p.length); assert.equal(new Set(u).size, u.length);
  const bad = new Set(), skip = new Set(["push", "length", "at"]);
  for (const f of fs.readdirSync(app).filter((x) => x.endsWith(".js") && x !== "i18n-en.js")) {
    const src = read(f).replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
    for (const m of src.matchAll(/\bP\(\)\??\.(\w+)|\b(?:u2?|U\(\))\??\.profile\??\.(\w+)/g)) { const k = m[1] || m[2]; if (!p.includes(k)) bad.add(`${f}: hồ sơ .${k}`); }
    for (const m of src.matchAll(/\bU\(\)\??\.(\w+)/g)) if (!u.includes(m[1]) && !skip.has(m[1])) bad.add(`${f}: U().${m[1]}`);
  }
  assert.deepEqual([...bad], []);
});
test("Ngữ cảnh chuyến đi tới được AI, thông tin riêng tư thì không", () => {
  const m = buildMessages({ question: "x", context: { task_scope: "trip", place: "Sa Pa", plan: "1: Đỉnh Fansipan", fund: 2e6, other_trips: "Huế", name: "RIENG", income: 9 } })[0].content;
  assert.ok(m.includes("Fansipan") && m.includes("other_trips")); assert.ok(!/RIENG|income/.test(m));
});
