// Kiểm tra máy chủ trung gian AI: xác thực token, giới hạn lượt, chặn trang lạ, ghép hội thoại.
import { test } from "node:test";
import assert from "node:assert/strict";
import worker, { verifyFirebaseToken, buildMessages } from "../worker/song-ai.js";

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
