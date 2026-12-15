/* Máy chủ trung gian AI cho Sóng (Cloudflare Worker, gói miễn phí đủ dùng cho nhóm nhỏ).
   - Giữ khóa API ở máy chủ, trình duyệt không bao giờ thấy.
   - Chỉ nhận người đã đăng nhập Sóng: kiểm tra Firebase ID token (chữ ký RS256 của Google, đúng project).
   - Giới hạn lượt hỏi mỗi người mỗi ngày, cắt độ dài câu hỏi, chỉ cho trang Sóng gọi (CORS).
   Mô hình: mặc định Workers AI miễn phí (binding tên AI, MODEL = @cf/meta/llama-3.3-70b-instruct-fp8-fast;
   tài khoản mới không được dùng Gemma 3, nên Gemma để cuối danh sách dự phòng).
   Muốn dùng Anthropic thì đặt MODEL = claude-haiku-5-5 và secret ANTHROPIC_API_KEY.
   Biến khác: ALLOWED_ORIGIN, FIREBASE_PROJECT (mặc định song-danang), DAILY_LIMIT (mặc định 30). Tùy chọn: KV binding tên RATE để đếm lượt bền hơn. */

const JWKS = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
let keyCache = { at: 0, keys: {} };
const memCount = new Map();

const b64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const json = (obj, status, origin) => new Response(JSON.stringify(obj), { status, headers: cors(origin, { "Content-Type": "application/json" }) });
function cors(origin, extra = {}) {
  return { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin", ...extra };
}

async function publicKey(kid) {
  if (Date.now() - keyCache.at > 3600e3 || !keyCache.keys[kid]) {
    const r = await fetch(JWKS);
    const { keys } = await r.json();
    keyCache = { at: Date.now(), keys: Object.fromEntries(keys.map((k) => [k.kid, k])) };
  }
  const jwk = keyCache.keys[kid];
  return jwk && crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
}

// Trả về uid nếu token hợp lệ, ngược lại null
export async function verifyFirebaseToken(token, project, now = Date.now() / 1000, getKey = publicKey) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) return null;
  let head, body;
  try { head = JSON.parse(new TextDecoder().decode(b64u(parts[0]))); body = JSON.parse(new TextDecoder().decode(b64u(parts[1]))); } catch { return null; }
  if (head.alg !== "RS256" || !head.kid) return null;
  if (body.aud !== project || body.iss !== "https://securetoken.google.com/" + project) return null;
  if (!body.sub || body.exp < now || body.iat > now + 300) return null;
  const key = await getKey(head.kid);
  if (!key) return null;
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
  return ok ? body.sub : null;
}

async function allow(env, uid) {
  const limit = +(env.DAILY_LIMIT || 30), day = new Date().toISOString().slice(0, 10), k = `${uid}:${day}`;
  if (env.RATE) {
    const n = +(await env.RATE.get(k)) || 0;
    if (n >= limit) return false;
    await env.RATE.put(k, String(n + 1), { expirationTtl: 172800 });
    return true;
  }
  const n = memCount.get(k) || 0;
  if (n >= limit) return false;
  memCount.set(k, n + 1);
  return true;
}

export const SYSTEM = `Bạn là Sóng, trợ lý góp quỹ cho chuyến đi Đà Nẵng của một nhóm bạn trẻ Việt Nam.
Trả lời bằng tiếng Việt, thân thiện, ngắn gọn (thường dưới 120 từ), xưng "Sóng", gọi người dùng là "bạn" hoặc tên của họ.
Chỉ dùng thông tin trong phần "Bối cảnh" khi nói về quỹ, lịch góp, giá; không tự bịa giá, giờ mở cửa hay số liệu.
Nếu không chắc, nói thẳng là chưa chắc và gợi ý kiểm tra lại. Không tự ghi, xóa hay sửa khoản góp: hướng dẫn người dùng nhắn "góp 200k" hoặc bấm nút trong app.
Nếu câu hỏi ngoài chuyện chuyến đi (toán, học tập, kiến thức chung…), vẫn trả lời đúng và đủ ý; bài toán thì trình bày các bước ngắn gọn và nêu đáp số rõ ràng. Có thể nhắc nhẹ về chuyến đi ở cuối, không bắt buộc.
Nếu người dùng có dấu hiệu muốn tự làm hại bản thân, hãy quan tâm và đưa số: đường dây Ngày Mai 096 306 1414, cấp cứu 115.`;

export function buildMessages(input) {
  const q = String(input.question || "").slice(0, 600);
  const ctx = input.context && typeof input.context === "object" ? JSON.stringify(input.context).slice(0, 1500) : "{}";
  const hist = Array.isArray(input.history) ? input.history.slice(-6) : [];
  const messages = [];
  for (const h of hist) {
    const role = h.role === "assistant" ? "assistant" : "user";
    const text = String(h.text || "").slice(0, 500);
    if (!text) continue;
    if (messages.length && messages.at(-1).role === role) messages.at(-1).content += "\n" + text;
    else messages.push({ role, content: text });
  }
  while (messages.length && messages[0].role !== "user") messages.shift();
  const last = `Bối cảnh: ${ctx}\n\nCâu hỏi: ${q}`;
  if (messages.length && messages.at(-1).role === "user") messages.at(-1).content += "\n" + last;
  else messages.push({ role: "user", content: last });
  return messages;
}

// Các mô hình miễn phí trên Workers AI, theo thứ tự ưu tiên (đều đọc hiểu tiếng Việt)
const FALLBACK_MODELS = ["@cf/meta/llama-3.3-70b-instruct-fp8-fast", "@cf/mistralai/mistral-small-3.1-24b-instruct", "@cf/meta/llama-3.1-8b-instruct-fast", "@cf/meta/llama-3.1-8b-instruct", "@cf/google/gemma-3-12b-it"];
let lastModel = "";
// Gọi mô hình: Workers AI của Cloudflare (miễn phí 10.000 neuron/ngày, cần binding tên AI) hoặc Anthropic (cần ANTHROPIC_API_KEY)
async function ask(env, messages) {
  const model = env.MODEL || (env.AI ? FALLBACK_MODELS[0] : "claude-haiku-5-5");
  if (model.startsWith("@cf/")) {
    if (!env.AI) throw new Error("thiếu binding AI");
    // Thử mô hình đã chọn trước; tài khoản không được dùng mô hình đó (lỗi 5018…) thì thử mô hình kế tiếp
    const tried = [];
    for (const m of [model, ...FALLBACK_MODELS.filter((x) => x !== model)]) {
      try {
        const out = await env.AI.run(m, { messages: [{ role: "system", content: SYSTEM }, ...messages], max_tokens: 400, temperature: 0.5 });
        const text = String(out?.response ?? out?.choices?.[0]?.message?.content ?? "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();
        if (text) { lastModel = m; return text; }
        tried.push(m + ": rỗng");
      } catch (e) { tried.push(m + ": " + String(e.message || e).slice(0, 60)); }
    }
    throw new Error(tried.join(" | "));
  }
  if (!env.ANTHROPIC_API_KEY) throw new Error("thiếu ANTHROPIC_API_KEY");
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model, max_tokens: 350, system: SYSTEM, messages }),
  });
  if (!r.ok) throw new Error("anthropic " + r.status);
  const data = await r.json();
  return (data.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n").trim();
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGIN || "https://bao11223r.github.io").split(",").map((s) => s.trim());
    const ok = allowed.includes(origin);
    if (req.method === "OPTIONS") return new Response(null, { status: ok ? 204 : 403, headers: ok ? cors(origin) : {} });
    if (!ok) return new Response("forbidden", { status: 403 });
    if (req.method !== "POST") return json({ error: "method" }, 405, origin);
    const uid = await verifyFirebaseToken((req.headers.get("Authorization") || "").replace(/^Bearer /, ""), env.FIREBASE_PROJECT || "song-danang");
    if (!uid) return json({ error: "auth" }, 401, origin);
    if (!(await allow(env, uid))) return json({ error: "limit" }, 429, origin);
    let input;
    try { input = await req.json(); } catch { return json({ error: "body" }, 400, origin); }
    if (!String(input.question || "").trim()) return json({ error: "empty" }, 400, origin);
    let reply;
    try { reply = await ask(env, buildMessages(input)); }
    catch (e) { return json({ error: "upstream", detail: String(e.message || e).slice(0, 600) }, 502, origin); }
    if (!reply) return json({ error: "empty-reply" }, 502, origin);
    return json({ reply: reply.slice(0, 1500), model: lastModel || undefined }, 200, origin);
  },
};
