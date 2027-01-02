/* Trả lời về nơi đang đi khi không có AI, hiểu câu nối tiếp, chọn dữ liệu gửi cho AI. Dữ liệu ở đây là dữ liệu giả, không phải giá thật. */
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import vm from "node:vm";
const load = (info) => {
  const c = { console, URL, document: { addEventListener() {}, dispatchEvent() {} } }; vm.createContext(c);
  vm.runInContext(["system.js", "vn-data.js", "vn-load.js", "vn-engine.js", "vn-know.js"].map((f) => fs.readFileSync(new URL("../app/" + f, import.meta.url), "utf8")).join("\n") + ";globalThis.X={VN_PLACES,VN_GUIDES,VNEngine,VNInfo,VNKnow}", c);
  if (info) c.X.VNInfo.parse(info); return c.X;
};
const ROWS = `@sapa|Thị xã vùng cao.|Trung tâm đi bộ được.|Thổ cẩm, trà|Hay có sương mù.
s|nui|700-850 https://www.example.vn/gia|Sáng sớm|Đỉnh cao nhất Việt Nam, 3.143 m.
s|lang|100-150|Chiều|Bản người H'Mông.
s|nui|free|Hoàng hôn|Con đèo dài.
s|checkin|?|Mùa lúa|Thung lũng ruộng bậc thang.
s|nui|70||Núi sát thị xã.
s|tamlinh|free https://ex.vn/a|Tối|Nhà thờ đá cổ.
s|lang|?||Bản người Giáy.
f|50-80|Món thịt ngựa.
f|200-400|Lẩu cá nước lạnh.
f|?|Lợn thả đồi.
f|20-60|Đồ nướng than.`;
const X = load(ROWS), { VNKnow: K, VNEngine: E, VN_PLACES } = X, sapa = E.byId("sapa");
const O = { season: () => "MUA", pack: () => "DO", there: () => "DUONG" }, one = (t, hist = [], o = O) => K.answer(sapa, t, hist, o);
const chat = (...qs) => { const h = []; let a = ""; for (const q of qs) { a = one(q, h); h.push({ role: "user", text: q }, { role: "assistant", text: a.slice(0, 400) }); } return a; };

test("Nhận ra mọi điểm và món ở mọi nơi, gõ có dấu hay không dấu", () => {
  for (const p of VN_PLACES) [...p.sights, ...p.foods].forEach((n, i) => { const k = `${p.id}-${i < p.sights.length ? "s" + i : "f" + (i - p.sights.length)}`; assert.equal(K.mentions(p, n.toLowerCase()).join(), k, n); assert.equal(K.mentions(p, E.norm(n)).join(), k, n); });
  assert.equal(K.mentions(sapa, "leo fansipan có mệt không").join(), "sapa-s0");
  assert.equal(K.mentions(sapa, "bạn ơi cho mình hỏi").join(), ""); // "bạn" không phải "bản"
  assert.equal(K.mentions(E.byId("hanoi"), "phố cổ có gì").join(), "hanoi-s1"); // không lẫn với món phở
});
test("Giá: nói rõ đã tra hay ước tính, chưa rõ thì nói chưa rõ", () => {
  assert.match(one("giá vé Fansipan bao nhiêu"), /700\.000–850\.000đ \(giá đã tra ở example\.vn\)/);
  assert.match(one("ban Cat Cat gia ve bao nhieu"), /khoảng 100\.000–150\.000đ \(ước tính\)/);
  assert.match(one("thung lũng Mường Hoa bao nhiêu tiền"), /chưa rõ mức/);
  assert.match(one("taxi giá bao nhiêu"), /chưa có giá đúng thứ bạn hỏi/);
  assert.match(one("mấy giờ Fansipan mở cửa"), /chưa có giờ mở cửa/);
});
test("Hỏi chung: miễn phí, giờ, quà, lưu ý, loại điểm, món ăn", () => {
  const free = one("ở đâu miễn phí"); assert.ok(free.includes("Đèo Ô Quy Hồ") && free.includes("Nhà thờ đá Sa Pa") && !free.includes("Fansipan"));
  assert.match(one("nên đi mấy giờ"), /Fansipan: sáng sớm/); assert.match(one("mua gì về"), /thổ cẩm/); assert.match(one("lưu ý gì không"), /sương mù/);
  assert.match(one("có nhà thờ nào không"), /Nhà thờ đá Sa Pa/); assert.match(one("có bảo tàng không"), /chưa có mục nào/); assert.match(one("chỗ nào ngắm hoàng hôn"), /Ô Quy Hồ/);
  const food = one("ăn gì rẻ"); assert.ok(food.indexOf("Đồ nướng") < food.indexOf("Lẩu cá hồi"));
  assert.match(one("nên đi mùa nào"), /MUA/); assert.match(one("cần mang gì"), /DO/); assert.match(one("đi bằng gì"), /DUONG/); assert.equal(one("kể chuyện cười đi"), "");
});
test("So sánh hai điểm chỉ dựa trên dữ liệu đang có", () => {
  const t = one("Fansipan hay bản Cát Cát"); assert.ok(t.includes("3.143") && t.includes("H'Mông") && t.includes("Bản Cát Cát đỡ tốn hơn"));
  assert.doesNotMatch(one("so sánh Cát Cát với Tả Van"), /đỡ tốn/); // một bên chưa rõ giá
});
test("Câu nối tiếp hiểu theo điều vừa nói", () => {
  assert.match(chat("Fansipan có gì hay?", "giá bao nhiêu"), /Fansipan: 700/);
  assert.match(chat("giá Fansipan", "còn bản Cát Cát thì sao"), /Cát Cát: khoảng 100/);
  assert.match(chat("giá Fansipan", "giá Cát Cát", "còn cái kia thì mấy giờ nên đi"), /Fansipan: sáng sớm/);
  assert.match(chat("Fansipan thế nào", "Cát Cát thế nào", "so sánh hai chỗ đó"), /Tóm lại/);
  assert.match(chat("ở đâu miễn phí", "cái thứ hai mấy giờ đi"), /Nhà thờ đá Sa Pa: tối/);
  assert.match(chat("còn cái kia thì sao"), /chỗ nào nhỉ/);
  assert.doesNotMatch(chat("Fansipan thế nào", "khách sạn giá bao nhiêu"), /700\.000/);
  // AI vừa nhắc đúng một điểm thì câu sau nói về điểm đó
  assert.match(one("giá bao nhiêu", [{ role: "user", text: "gợi ý một chỗ" }, { role: "assistant", text: "Bạn thử Núi Hàm Rồng nhé" }]), /Hàm Rồng: khoảng 70/);
});
test("Tiếng Anh, và khi chưa tải được dữ liệu", () => {
  const en = { ...O, en: true }; assert.match(one("how much is Fansipan", [], en), /checked at example\.vn/); assert.match(one("what is free?", [], en), /free to enter/);
  const Y = load(), p = Y.VNEngine.byId("phongnha");
  assert.match(Y.VNKnow.answer(p, "ăn gì ngon?", [], O), /Cháo canh/); assert.match(Y.VNKnow.answer(p, "ở đâu miễn phí", [], O), /chưa có dữ liệu giá/);
  assert.deepEqual(Object.keys(Y.VNKnow.context(p, "ăn gì", [])), []); assert.equal(Y.VNKnow.suggest(p, []).length, 4);
});
test("Nhân vật nào cũng trả lời được, mỗi nhân vật một giọng", () => {
  const seen = new Set(); for (const g of Object.keys(X.VN_GUIDES)) { const p = VN_PLACES.find((x) => x.guide === g && x.id !== "danang"), a = K.answer(p, "chơi ở đâu", [], O); assert.ok(a.includes(p.sights[0])); seen.add(a.slice(0, 8)); } assert.equal(seen.size, 6);
});
test("Dữ liệu gửi AI: đúng mục liên quan, có giới hạn", () => {
  const c = K.context(sapa, "giá bao nhiêu", [{ role: "user", text: "Fansipan thế nào" }, { role: "assistant", text: "đẹp" }]);
  assert.equal(c.details.length, 1); assert.match(c.details[0], /Fansipan.*đã tra/); assert.equal(c.talking_about, "Đỉnh Fansipan");
  for (const q of ["ăn gì", "chơi đâu miễn phí", "giá cả thế nào", "đi núi"]) { const x = K.context(sapa, q, []); assert.ok(x.details.length && x.details.length <= 6 && JSON.stringify(x).length < 2600, q); }
  assert.equal(K.context(sapa, "kể chuyện cười đi", []).details, undefined);
});
test("Gợi ý câu tiếp theo đổi theo câu chuyện và ngày đi, không hỏi lại điều vừa hỏi", () => {
  const vi = (h, o) => Array.from(K.suggest(sapa, h, o), (x) => x[0]), h = [{ role: "user", text: "giá Fansipan" }, { role: "assistant", text: "Đỉnh Fansipan: 700k" }], s = vi(h);
  assert.equal(s.length, 4); assert.ok(s.some((x) => x.includes("Fansipan")) && !s.some((x) => /giá bao nhiêu/.test(x)));
  assert.ok(vi([], { dated: true, soon: true })[0].includes("mang")); assert.ok(!vi([{ role: "user", text: "Ăn gì ngon?" }, { role: "assistant", text: "" }]).includes("Ăn gì ngon?"));
  for (const x of K.suggest(sapa, h)) assert.ok(one(x[0], h) && one(x[1], h, { ...O, en: true }), x[0]); // gợi ý nào cũng trả lời được
});
test("Dữ liệu thật: mọi nơi trả lời được, ngữ cảnh gọn, giá ghi đúng nguồn", () => {
  const Z = load(fs.readFileSync(new URL("../app/vn-info.js", import.meta.url), "utf8").match(/`\n([\s\S]*)`/)[1]), k = Z.VNKnow;
  for (const p of Z.VN_PLACES) {
    for (const q of ["ăn gì", "chơi đâu", "giá cả thế nào", "ở đâu miễn phí", "mua gì về", "lưu ý gì", "nên đi mấy giờ", "có chùa không"]) { assert.ok(k.answer(p, q, [], O), p.id + q); assert.ok(JSON.stringify(k.context(p, q, [])).length < 2600, p.id + q); }
    p.sights.forEach((n, i) => { const d = Z.VNInfo.item(`${p.id}-s${i}`)?.price, a = k.answer(p, n + " giá vé bao nhiêu", [], O); assert.ok(d && a.includes(n), n); if (!d.free && d.lo != null) assert.ok(a.includes(d.url ? "đã tra ở" : "ước tính"), n); });
  }
  const hue = Z.VNEngine.byId("hue"), sp = Z.VNEngine.byId("sapa");
  assert.match(k.answer(hue, "Đại Nội giá vé bao nhiêu", [], O), /^[^\n]*Đại Nội Huế: /);
  assert.doesNotMatch(k.answer(sp, "chỗ nào ngắm hoàng hôn", [], O), /Fansipan/); // "Hoàng Liên Sơn" không phải hoàng hôn
  assert.match(k.answer(sp, "đồ nướng giá bao nhiêu", [], O), /mỗi xiên/);
});
test("Chủ trì thử, tắt AI: không lẫn tên nơi, không lạc đề", () => {
  const Z = load(fs.readFileSync(new URL("../app/vn-info.js", import.meta.url), "utf8").match(/`\n([\s\S]*)`/)[1]), k = Z.VNKnow, hoian = Z.VNEngine.byId("hoian"), hue = Z.VNEngine.byId("hue"), en = { ...O, en: true };
  for (const t of ["how do I get from Da Nang airport to Hoi An", "đi từ Huế ra Hội An bao xa", "di tu Hue ra Hoi An bao xa"]) assert.match(k.answer(hoian, t, [], t[0] === "h" ? en : O), /DUONG$/, t);
  assert.doesNotMatch(k.answer(hoian, "go back to Hoi An", [], en), /Cao lầu/);
  for (const [t, o, w] of [["ăn chay ở đâu", O, /chưa có dữ liệu về “chay”/], ["any vegetarian food?", en, /don't have data about “vegetarian”/]]) { const a = k.answer(hue, t, [], o); assert.match(a, w, t); assert.doesNotMatch(a, /Sông Hương|Bún bò/); }
  const pn = Z.VNEngine.byId("phongnha"), h = [{ role: "user", text: "động Thiên Đường thế nào" }, { role: "assistant", text: "Động Thiên Đường" }];
  assert.match(k.answer(pn, "Sơn Đoòng giá bao nhiêu", h, O), /chưa có giá đúng thứ bạn hỏi/); // không lấy giá của điểm vừa nói
  assert.equal(k.answer(hue, "do I need a visa", [], en), "");
  for (const t of ["tháng 11 có mưa không", "thang 11 co mua khong", "Huế có lạnh không?"]) assert.match(k.answer(hue, t, [], O), /MUA$/, t);
  for (const t of ["ăn gì ngon?", "tối nay ăn gì", "có món gì ngon ở Huế", "chơi ở đâu", "ở đây có gì chơi", "what should I eat?", "what is there to see?"]) assert.match(k.answer(hue, t, [], /^what/.test(t) ? en : O), /Bún bò|Đại Nội/, t);
  assert.match(k.answer(hue, "how much is Đại Nội", [], en), /₫200,000 \(checked/); assert.match(k.answer(Z.VNEngine.byId("sapa"), "how much is Cát Cát", [], en), /about ₫100,000–₫200,000/);
});
test("Phát hiện số tiền AI tự nêu", () => {
  const ctx = { details: ["giá: 700.000–850.000đ"], fund: 2000000 };
  assert.deepEqual(Array.from(K.unverified("Vé 700.000–850.000đ, quỹ 2 triệu, đỉnh cao 3.143 m, dậy 5 giờ", ctx)), []);
  assert.deepEqual(Array.from(K.unverified("Thuê xe 150k, ăn 1,5 triệu", ctx)), [150000, 1500000]);
});
