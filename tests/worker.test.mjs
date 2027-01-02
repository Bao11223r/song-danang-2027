// Kiểm tra máy chủ trung gian AI: xác thực token, giới hạn lượt, chặn trang lạ, ghép hội thoại.
import { test } from "node:test";
import assert from "node:assert/strict";
import worker, { verifyFirebaseToken, buildMessages, lighten } from "../worker/song-ai.js";

const enc = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const kp = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const jwk = { ...(await crypto.subtle.exportKey("jwk", kp.publicKey)), kid: "k1", alg: "RS256" };
async function token(over = {}) {
  const now = Math.floor(Date.now() / 1000);
  const h = enc({ alg: "RS256", kid: "k1" });
  const b = enc({ aud: "song-danang", iss: "https://securetoken.google.com/song-danang", sub: "u1", iat: now, exp: now + 3600, ...over });
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", kp.privateKey, new TextEncoder().encode(h + "." + b));
  return `${h}.${b}.${Buffer.from(sig).toString("base64url")}`;
}
const getKey = async (kid) => kid === "k1" && crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);

test("Token hợp lệ thì nhận, sai project / hết hạn / sửa nội dung thì từ chối", async () => {
  assert.equal(await verifyFirebaseToken(await token(), "song-danang", undefined, getKey), "u1");
  assert.equal(await verifyFirebaseToken(await token({ aud: "khac" }), "song-danang", undefined, getKey), null);
  assert.equal(await verifyFirebaseToken(await token({ exp: 1 }), "song-danang", undefined, getKey), null);
  assert.equal(await verifyFirebaseToken(await token({ firebase: { sign_in_provider: "anonymous" } }), "song-danang", undefined, getKey), null);
  assert.equal(await verifyFirebaseToken(await token({ firebase: { sign_in_provider: "password" } }), "song-danang", undefined, getKey), "u1");
  const t = (await token()).split(".");
  t[1] = enc({ aud: "song-danang", iss: "https://securetoken.google.com/song-danang", sub: "hacker", iat: 0, exp: 9e9 });
  assert.equal(await verifyFirebaseToken(t.join("."), "song-danang", undefined, getKey), null);
  assert.equal(await verifyFirebaseToken("rac", "song-danang", undefined, getKey), null);
});

test("Ghép hội thoại đúng lượt user/assistant và cắt độ dài", () => {
  const m = buildMessages({ question: "x".repeat(5000), context: { name: "Lan" },
    history: [{ role: "assistant", text: "chào" }, { role: "user", text: "a" }, { role: "user", text: "b" }, { role: "assistant", text: "c" }] });
  assert.equal(m[0].role, "user");
  for (let i = 1; i < m.length; i++) assert.notEqual(m[i].role, m[i - 1].role);
  assert.ok(m.at(-1).content.length < 2400 && m.at(-1).content.includes("Lan"));
});

test("Máy chủ: chặn trang lạ, chặn chưa đăng nhập, trả lời khi hợp lệ, giới hạn lượt", async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, opt) => {
    if (String(url).includes("googleapis.com")) return new Response(JSON.stringify({ keys: [jwk] }));
    assert.match(opt.headers["x-api-key"], /^test-key$/);
    return new Response(JSON.stringify({ content: [{ type: "text", text: "Sóng đây!" }] }));
  };
  try {
    const env = { ANTHROPIC_API_KEY: "test-key", ALLOWED_ORIGIN: "https://bao11223r.github.io", DAILY_LIMIT: "2" };
    const call = async (origin, auth) => worker.fetch(new Request("https://w.dev/", { method: "POST", headers: { Origin: origin, Authorization: auth, "Content-Type": "application/json" }, body: JSON.stringify({ question: "mai đi đâu?" }) }), env);
    const good = "Bearer " + await token({ sub: "u9" });
    assert.equal((await call("https://evil.example", good)).status, 403);
    assert.equal((await call("https://bao11223r.github.io", "Bearer rac")).status, 401);
    const r = await call("https://bao11223r.github.io", good);
    assert.equal(r.status, 200); assert.equal((await r.json()).reply, "Sóng đây!");
    assert.equal((await call("https://bao11223r.github.io", good)).status, 200);
    assert.equal((await call("https://bao11223r.github.io", good)).status, 429);
  } finally { globalThis.fetch = realFetch; }
});

test("Workers AI miễn phí: dùng binding AI, không cần khóa", async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => new Response(JSON.stringify({ keys: [jwk] }));
  try {
    let seen;
    const env = { ALLOWED_ORIGIN: "https://bao11223r.github.io", MODEL: "@cf/google/gemma-3-12b-it",
      AI: { run: async (model, opt) => { seen = { model, opt }; return { response: "Chào bạn, Sóng đây!" }; } } };
    const r = await worker.fetch(new Request("https://w.dev/", { method: "POST", headers: { Origin: "https://bao11223r.github.io", Authorization: "Bearer " + await token({ sub: "free1" }) }, body: JSON.stringify({ question: "hi" }) }), env);
    assert.equal(r.status, 200); assert.equal((await r.json()).reply, "Chào bạn, Sóng đây!");
    assert.equal(seen.model, "@cf/google/gemma-3-12b-it"); assert.equal(seen.opt.messages[0].role, "system");
  } finally { globalThis.fetch = realFetch; }
});

test("Tài khoản không được dùng mô hình đầu: tự chuyển sang mô hình kế tiếp", async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ keys: [jwk] }));
  try {
    const calls = [];
    const env = { ALLOWED_ORIGIN: "https://bao11223r.github.io", MODEL: "@cf/google/gemma-3-12b-it",
      AI: { run: async (m) => { calls.push(m); if (calls.length < 3) throw new Error("5018: This account is not allowed"); return { response: "x = 2 hoặc x = 3" }; } } };
    const r = await worker.fetch(new Request("https://w.dev/", { method: "POST", headers: { Origin: "https://bao11223r.github.io", Authorization: "Bearer " + await token({ sub: "fb1" }) }, body: JSON.stringify({ question: "x^2-5x+6=0" }) }), env);
    const j = await r.json();
    assert.equal(r.status, 200); assert.equal(j.reply, "x = 2 hoặc x = 3"); assert.equal(calls.length, 3); assert.equal(j.model, calls[2]);
  } finally { globalThis.fetch = realFetch; }
});

import { encryptPayload, openBox } from "../worker/song-ai.js";
import nodeCrypto from "node:crypto";

test("Thông báo nhóm: mở được hộp đăng ký do app khoá (ECIES song-push-box)", async () => {
  const ecdh = nodeCrypto.createECDH("prime256v1"); ecdh.generateKeys();
  const pub = ecdh.getPublicKey().toString("base64url"), priv = ecdh.getPrivateKey().toString("base64url").padStart(43, "A");
  // khoá giống hệt app/push.js
  const eph = nodeCrypto.createECDH("prime256v1"); eph.generateKeys();
  const shared = eph.computeSecret(ecdh.getPublicKey());
  const key = Buffer.from(nodeCrypto.hkdfSync("sha256", shared, Buffer.alloc(0), Buffer.from("song-push-box"), 32));
  const iv = nodeCrypto.randomBytes(12), c = nodeCrypto.createCipheriv("aes-256-gcm", key, iv);
  const obj = { sub: { endpoint: "https://push.example/x" }, dates: [], groupOff: false };
  const ct = Buffer.concat([c.update(JSON.stringify(obj)), c.final(), c.getAuthTag()]);
  const box = JSON.stringify({ e: eph.getPublicKey().toString("base64"), iv: iv.toString("base64"), d: ct.toString("base64") });
  assert.deepEqual(await openBox(box, ecdh.getPrivateKey().toString("base64url"), pub), obj);
});

test("Thông báo nhóm: nội dung mã hoá aes128gcm giải được ở phía trình duyệt (RFC 8291)", async () => {
  const ua = nodeCrypto.createECDH("prime256v1"); ua.generateKeys();
  const auth = nodeCrypto.randomBytes(16);
  const sub = { keys: { p256dh: ua.getPublicKey().toString("base64url"), auth: auth.toString("base64url") } };
  const body = Buffer.from(await encryptPayload(sub, JSON.stringify({ title: "💬 Nhóm", body: "Lan: đi Bà Nà không?" })));
  // Giải mã độc lập theo RFC 8291 bằng node:crypto
  const salt = body.subarray(0, 16), idlen = body[20], asPub = body.subarray(21, 21 + idlen), ct = body.subarray(21 + idlen);
  const shared = ua.computeSecret(asPub);
  const ikm = Buffer.from(nodeCrypto.hkdfSync("sha256", shared, auth, Buffer.concat([Buffer.from("WebPush: info\0"), ua.getPublicKey(), asPub]), 32));
  const cek = Buffer.from(nodeCrypto.hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0"), 16));
  const nonce = Buffer.from(nodeCrypto.hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: nonce\0"), 12));
  const d = nodeCrypto.createDecipheriv("aes-128-gcm", cek, nonce); d.setAuthTag(ct.subarray(ct.length - 16));
  const plain = Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]);
  assert.equal(plain[plain.length - 1], 2);
  assert.equal(JSON.parse(plain.subarray(0, -1).toString()).body, "Lan: đi Bà Nà không?");
  assert.equal(body.readUInt32BE(16), 4096);
});

import { plan, TIERS, EFFORT } from "../worker/song-ai.js";

test("Chọn phiên bản Bảo và mức nỗ lực: đúng mô hình, đúng token, trừ lượt theo mức", async () => {
  assert.equal(plan({}).cost, 1);
  assert.equal(plan({ model: "bao-1.4", effort: "high" }).cost, 3);
  assert.equal(plan({ model: "bao-9", effort: "xx" }).effort, EFFORT.medium);
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ keys: [jwk] }));
  try {
    const seen = [];
    const env = { ALLOWED_ORIGIN: "https://bao11223r.github.io", MODEL: "@cf/meta/llama-3.3-70b-instruct-fp8-fast", DAILY_LIMIT: "4",
      AI: { run: async (m, opt) => { seen.push({ m, opt }); return { response: "ok" }; } } };
    const hist = Array.from({ length: 12 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", text: "t" + i }));
    const call = async (body, sub = "tier1") => worker.fetch(new Request("https://w.dev/", { method: "POST", headers: { Origin: "https://bao11223r.github.io", Authorization: "Bearer " + await token({ sub }) }, body: JSON.stringify({ question: "hi", history: hist, ...body }) }), env);
    let j = await (await call({ model: "bao-1.1", effort: "low" })).json();
    assert.equal(seen[0].m, TIERS["bao-1.1"].model); assert.equal(seen[0].opt.max_tokens, 200);
    assert.ok(seen[0].opt.messages[0].content.includes("1–3 câu"));
    assert.ok(seen[0].opt.messages.length <= 4, "nỗ lực thấp chỉ gửi ít tin cũ");
    assert.equal(j.tier, "Bảo 1.1"); assert.equal(j.effort, "Thấp");
    j = await (await call({ model: "bao-1.4", effort: "high" })).json();
    assert.equal(seen[1].m, "@cf/openai/gpt-oss-120b"); assert.equal(seen[1].opt.max_tokens, 2700); assert.equal(seen[1].opt.reasoning.effort, "high");
    assert.equal(j.tier, "Bảo 1.4");
    assert.equal((await call({ model: "bao-1.4", effort: "high" })).status, 429); // 1 + 3 = 4, thêm 3 nữa là quá 4 lượt
  } finally { globalThis.fetch = realFetch; }
});

test("Bảo 1.4 không nhận tham số suy luận: thử lại không có tham số đó", async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ keys: [jwk] }));
  try {
    const calls = [];
    const env = { ALLOWED_ORIGIN: "https://bao11223r.github.io",
      AI: { run: async (m, opt) => { calls.push(opt); if (opt.reasoning) throw new Error("bad param"); return { choices: [{ message: { content: "x = 2" } }] }; } } };
    const r = await worker.fetch(new Request("https://w.dev/", { method: "POST", headers: { Origin: "https://bao11223r.github.io", Authorization: "Bearer " + await token({ sub: "deep1" }) }, body: JSON.stringify({ question: "q", model: "bao-1.4" }) }), env);
    const j = await r.json();
    assert.equal(j.reply, "x = 2"); assert.equal(j.tier, "Bảo 1.4"); assert.equal(calls.length, 2);
  } finally { globalThis.fetch = realFetch; }
});


test("Từ chối token thiếu hoặc sai kiểu thời hạn", async () => {
  for (const over of [{exp:null},{exp:"9999999999"},{iat:null},{sub:123},{sub:"x".repeat(129)}]) {
    assert.equal(await verifyFirebaseToken(await token(over), "song-danang", undefined, getKey), null);
  }
});

test("Từ chối JSON sai kiểu, payload quá lớn; câu hỏi rỗng không trừ quota", async () => {
  const auth = "Bearer " + await token({sub:"validation-v2"});
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({keys:[jwk]}));
  try {
    const env = {DAILY_LIMIT:"1", AI:{run:async()=>({response:"OK"})}};
    const call = body => worker.fetch(new Request("https://w.dev/", {method:"POST",headers:{Origin:"https://bao11223r.github.io",Authorization:auth},body}),env);
    for (const body of ["null","[]","{}",JSON.stringify({question:42})]) assert.equal((await call(body)).status,400);
    assert.equal((await call(JSON.stringify({question:"x".repeat(70000)}))).status,413);
    assert.equal((await call(JSON.stringify({question:"hi",model:"constructor",effort:"__proto__"}))).status,200);
    assert.equal((await call(JSON.stringify({question:"hi"}))).status,429);
  } finally {globalThis.fetch=original;}
});

 test("Consultation strips account context and previous assistant mistakes",()=>{
 const m=buildMessages({question:"Tôi tìm hộ người thân",context:{task_scope:"consultation",beneficiary:"external",requested_capacity:6,nhom:{ten:"PRIVATE_GROUP"},can_xac_nhan:["PRIVATE_WARNING"],fund:1234567},history:[{role:"user",text:"phòng 6 người"},{role:"assistant",text:"CREATE_GROUP_WRONG"}]});
 const s=JSON.stringify(m); assert.ok(s.includes("requested_capacity")); assert.ok(!s.includes("PRIVATE_GROUP")&&!s.includes("PRIVATE_WARNING")&&!s.includes("CREATE_GROUP_WRONG")&&!s.includes("1234567"));
 });

test("Context budget keeps valid JSON even with long fields",()=>{
 const m=buildMessages({question:"A",context:{name:"x".repeat(2000),fund:300000,hotels:["y".repeat(2000),"z".repeat(2000)]}});
 const raw=m.at(-1).content.match(/Bối cảnh: (.*)\n\nCâu hỏi:/)[1];
 const data=JSON.parse(raw);assert.equal(data.fund,300000);assert.ok(raw.length<=1500);
});
test("Explicit external provider is not silently overridden by Bảo selector",async()=>{
 const original=globalThis.fetch;
 let calls=0;
 globalThis.fetch=async(url,opts)=>{
   if(String(url).includes("googleapis.com")) return new Response(JSON.stringify({keys:[jwk]}));
   assert.equal(opts.headers["x-api-key"],"mock-secret");
   assert.equal(JSON.parse(opts.body).model,"claude-test");
   calls++;return new Response(JSON.stringify({content:[{type:"text",text:"test"}]}));
 };
 try{
   const env={MODEL:"claude-test",ANTHROPIC_API_KEY:"mock-secret",AI:{run:()=>{throw Error("wrong provider")}}};
   const r=await worker.fetch(new Request("https://w.dev/",{method:"POST",headers:{Origin:"https://bao11223r.github.io",Authorization:"Bearer "+await token({sub:"provider-override"})},body:JSON.stringify({question:"hi",model:"bao-1.3"})}),env);
   assert.equal(r.status,200); assert.equal((await r.json()).model,"claude-test");assert.equal(calls,1);
 }finally{globalThis.fetch=original;}
});

test("Worker strips personal account data from educational, travel and shared contexts",()=>{
 for(const mode of ["general","travel","shared"]){
   const m=buildMessages({question:"test",context:{task_scope:mode,intent:"followup",fund:1234567,income:998877,nhom:{ten:"PRIVATE_GROUP"},name:"PRIVATE_NAME",trong_app:["Bà Nà"]}});
   const s=JSON.stringify(m);
   assert.ok(!s.includes("1234567")&&!s.includes("998877")&&!s.includes("PRIVATE_GROUP"));
   if(mode!=="travel")assert.ok(!s.includes("PRIVATE_NAME"));
   if(mode==="general")assert.ok(!s.includes("Bà Nà"));
 }
});

test("Giao diện khác tiếng Việt: AI trả lời theo ngôn ngữ câu hỏi, tiếng Việt giữ nguyên", async () => {
  const { systemFor, EFFORT, FOREIGN } = await import("../worker/song-ai.js");
  assert.ok(systemFor(EFFORT.medium, "en").endsWith(FOREIGN));
  for (const lang of [undefined, "vi", "", 5, {}]) assert.ok(!systemFor(EFFORT.medium, lang).includes("LANGUAGE OVERRIDE"));
});

test("Không giới hạn số câu mỗi ngày, chỉ chặn gửi dồn dập theo từng người", async () => {
  const original = globalThis.fetch, clock = Date.now;
  globalThis.fetch = async () => new Response(JSON.stringify({ keys: [jwk] }));
  try {
    const env = { DAILY_LIMIT: "0", MINUTE_LIMIT: "20", AI: { run: async () => ({ response: "OK" }) } };
    const heads = {}; for (const u of ["free-a", "free-b"]) heads[u] = "Bearer " + await token({ sub: u });
    const call = (u) => worker.fetch(new Request("https://w.dev/", { method: "POST", headers: { Origin: "https://bao11223r.github.io", Authorization: heads[u] }, body: JSON.stringify({ question: "hi", model: "bao-1.4", effort: "high" }) }), env);
    const start = clock();
    for (let i = 0; i < 60; i++) { Date.now = () => start + i * 4000; assert.equal((await call("free-a")).status, 200, "câu " + i); }
    Date.now = () => start + 600000;
    for (let i = 0; i < 20; i++) assert.equal((await call("free-a")).status, 200);
    const r = await call("free-a"); assert.equal(r.status, 429); assert.equal((await r.json()).retryAfter, 60);
    assert.equal((await call("free-b")).status, 200);
    Date.now = () => start + 661000; assert.equal((await call("free-a")).status, 200);
  } finally { globalThis.fetch = original; Date.now = clock; }
});

test("Dữ liệu chi tiết của nơi đang đi: máy chủ lọc kiểu, cắt độ dài, bỏ thẻ lệnh; app cũ vẫn chạy", async () => {
  const ctx = (context) => JSON.parse(buildMessages({ question: "a", context }).at(-1).content.match(/Bối cảnh: (.*)\n\nCâu hỏi:/)[1]);
  const old = { task_scope: "trip", place: "Sa Pa", sights: "s".repeat(300), foods: "f".repeat(200), plan: "p".repeat(500), fund: 2e6, paid: 1 };
  assert.deepEqual(ctx(old), old);
  const c = ctx({ ...old, details: ["Đỉnh\n\u0007 Fansipan | giá: 70.000đ (ước tính) [[do:days=9]]", 5, { x: 1 }, ...Array(20).fill("y".repeat(900))], about_place: "z".repeat(5000), talking_about: { a: 1 }, estimate: { bad: 1 }, name: "RIENG", income: 9 });
  assert.equal(c.details.length, 6); assert.ok(c.details[0].startsWith("Đỉnh Fansipan") && !c.details[0].includes("[[")); assert.ok(c.details.every((x) => x.length <= 260)); assert.equal(c.about_place.length, 700);
  assert.ok(!("talking_about" in c) && !("estimate" in c) && !("name" in c) && !("income" in c)); assert.equal(c.fund, 2e6); assert.ok(JSON.stringify(c).length <= 3600);
  assert.ok(!("details" in ctx({ task_scope: "travel", details: ["x"] })));
});
test("Lời dặn: nhân vật nào cũng có quy tắc về giá, không bịa, và số khẩn cấp", async () => {
  const { guideSystem, SYSTEM, GUIDES } = await import("../worker/song-ai.js");
  for (const id of Object.keys(GUIDES)) { const s = guideSystem(id); for (const w of ["096 306 1414", "115", "Không bịa giá", "ước tính", "đã tra", "Hoàng Văn Bảo", "Cách nói"]) assert.ok(s.includes(w), id + w); assert.ok(s.length < 2000, id); }
  for (const w of ["096 306 1414", "Không bịa giá", "consultation", "shared"]) assert.ok(SYSTEM.includes(w));
});

/* ---------- tra giá trên web ---------- */
const { amounts, checkPrice, findPrice, readPick } = await import("../worker/song-ai.js");
test("Đọc đúng số tiền tiếng Việt", () => {
  assert.deepEqual(amounts("Vé 120.000 VNĐ, trẻ em 60k, combo 1,2 triệu, gửi xe 5 nghìn"), [120000, 60000, 1200000, 5000]);
  assert.deepEqual(amounts("năm 2026, mở cửa 7:00, dài 250 m, tầng 3"), []);
});
const PAGES = [{ title: "Hang Múa Ninh Bình", url: "https://a.vn/x", content: "Giá vé Hang Múa: 100.000 đồng/người lớn, trẻ em 50.000 đồng." }, { title: "Cẩm nang Ninh Bình", url: "https://b.vn/y", content: "Hang Múa mở 7h, vé 100k." }];
test("Chỉ nhận giá có nguyên văn trong nguồn và đúng tên", () => {
  const ok = { i: 1, lo: 100000, hi: 100000, quote: "Giá vé Hang Múa: 100.000 đồng/người lớn" }, r = checkPrice(ok, PAGES, "Hang Múa");
  assert.equal(r.lo, 100000); assert.equal(r.agree, 2); assert.equal(r.host, "a.vn");
  for (const bad of [{ ...ok, lo: 90000 }, { ...ok, quote: "Giá vé Hang Múa chỉ 100.000 đồng thôi" }, { ...ok, i: 3 }, { ...ok, hi: 999000 }, {}, null]) assert.equal(checkPrice(bad, PAGES, "Hang Múa"), null);
  assert.equal(checkPrice(ok, PAGES, "Địa đạo Củ Chi"), null);
});
test("Tra giá: thiếu khóa, sai mã, AI bịa số, và trả lời đúng", async () => {
  const q = { key: "ninhbinh-s2", name: "Hang Múa", place: "Ninh Bình", kind: "ticket" }, real = globalThis.fetch; let sent, said = '{"i":1,"lo":100000,"hi":100000,"quote":"Giá vé Hang Múa: 100.000 đồng/người lớn"}';
  const env = { TAVILY_API_KEY: "k", PRICE_LIMIT: "3", AI: { run: async () => ({ response: said }) } };
  globalThis.fetch = async (u, o) => { sent = [u, o]; return new Response(JSON.stringify({ results: PAGES })); };
  try {
    assert.equal((await findPrice({}, "u", q))[1], 501); assert.equal((await findPrice(env, "u", { ...q, key: "../x" }))[1], 400); assert.equal(sent, undefined);
    const [x, code] = await findPrice(env, "u", q); assert.equal(code, 200); assert.equal(x.lo, 100000); assert.equal(sent[1].headers.Authorization, "Bearer k");
    said = '{"i":1,"lo":80000,"hi":80000,"quote":"Giá vé Hang Múa: 80.000 đồng"}'; assert.equal((await findPrice(env, "u", q))[0].none, true);
    assert.equal(checkPrice({ i: "1", lo: "100.000", hi: "100.000đ", quote: "Giá vé Hang Múa: 100.000 đồng/người lớn, trẻ em 50.000 đồng" }, PAGES, "Hang Múa").lo, 100000);
    for (const t of ["Giá vé Hang Múa chỉ còn 100.000 đồng", "Combo vé Hang Múa 100.000 đồng", "Ưu đãi vé Hang Múa 100.000 đồng"]) assert.equal(checkPrice({ i: 1, lo: 100000, hi: 100000, quote: t }, [{ ...PAGES[0], content: t }], "Hang Múa"), null, t);
    assert.equal(readPick({ response: { i: 1 } }).i, 1); assert.equal(readPick({ response: 'Đây: {"i":2}' }).i, 2); assert.equal(readPick({ response: "hỏng" }), null); // Workers AI hay trả sẵn đối tượng
    said = "không phải json"; assert.equal((await findPrice(env, "u", q))[0].none, true); assert.equal((await findPrice(env, "u", q))[1], 429);
  } finally { globalThis.fetch = real; }
});

test("Hỏi nhiều thì chuyển sang mô hình nhẹ chứ không từ chối, sang ngày mới thì trở lại", () => {
  const env = { LIGHT_AFTER: "3", LIGHT_AFTER_ALL: "5" }, day = new Date("2030-01-01T05:00:00Z"), next = new Date("2030-01-02T05:00:00Z");
  const ask = (uid, when = day) => lighten(env, uid, plan({ model: "bao-1.3" }), when).tier.label;
  assert.deepEqual([ask("a"), ask("a"), ask("a"), ask("a")], ["Bảo 1.3", "Bảo 1.3", "Bảo 1.3", "Bảo 1.1"]); // quá mức riêng
  assert.deepEqual([ask("b"), ask("b"), ask("b")], ["Bảo 1.3", "Bảo 1.3", "Bảo 1.1"]);                        // quá mức chung
  assert.equal(ask("a", next), "Bảo 1.3");
  assert.equal(lighten({}, "a", plan({ model: "bao-1.3" }), next).tier.label, "Bảo 1.3");                        // không cấu hình thì như cũ
});
