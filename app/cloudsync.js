/* Đồng bộ tài khoản lên máy chủ (Firebase của nhóm, project song-danang) để đăng nhập được trên mọi máy.
   Dữ liệu được mã hoá trên máy trước khi gửi: máy chủ chỉ giữ khối dữ liệu đã khoá, không đọc được nội dung.
   Mật khẩu thật không bao giờ rời khỏi máy: máy chủ chỉ nhận một "khoá đăng nhập" được tạo từ mật khẩu. */
const Cloud = (() => {
  const KEY = "AIzaSyCGJ6_W-nwAJLb8op96kqEwCkUKMzEBbjI", PROJECT = "song-danang";
  const AUTH = "https://identitytoolkit.googleapis.com/v1/accounts:", TOKEN = "https://securetoken.googleapis.com/v1/token?key=" + KEY;
  const DOCS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/vaults/`;
  let s = null; // { uid, idToken, refreshToken, exp, alias }
  const email = (alias) => `${alias}@users.song-danang.app`;
  const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  async function authKey(alias, pass) {
    const src = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode("song-danang-auth:" + alias), iterations: 200000 }, src, 256);
    return "k" + hex(bits);
  }
  class CloudError extends Error { constructor(code) { super(code); this.code = code; } }
  async function call(url, body, opt = {}) {
    let r;
    try { r = await fetch(url, { method: opt.method || "POST", headers: { "Content-Type": "application/json", ...(opt.headers || {}) }, body: body ? JSON.stringify(body) : undefined }); }
    catch { throw new CloudError("NETWORK"); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new CloudError((j.error && (j.error.message || j.error.status)) || "HTTP_" + r.status);
    return j;
  }
  const keep = (alias, j) => (s = { alias, uid: j.localId || j.user_id, idToken: j.idToken || j.id_token, refreshToken: j.refreshToken || j.refresh_token, exp: Date.now() + (+(j.expiresIn || j.expires_in || 3600) - 120) * 1000 });
  async function signIn(alias, pass) {
    const j = await call(AUTH + "signInWithPassword?key=" + KEY, { email: email(alias), password: await authKey(alias, pass), returnSecureToken: true });
    return keep(alias, j);
  }
  async function signUp(alias, pass) {
    const j = await call(AUTH + "signUp?key=" + KEY, { email: email(alias), password: await authKey(alias, pass), returnSecureToken: true });
    return keep(alias, j);
  }
  async function token() {
    if (!s) throw new CloudError("NO_SESSION");
    if (Date.now() > s.exp) {
      const r = await fetch(TOKEN, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(s.refreshToken) }).catch(() => null);
      if (!r || !r.ok) throw new CloudError("TOKEN");
      keep(s.alias, await r.json());
    }
    return s.idToken;
  }
  async function pull() {
    const t = await token();
    let r;
    try { r = await fetch(DOCS + s.uid, { headers: { Authorization: "Bearer " + t } }); } catch { throw new CloudError("NETWORK"); }
    if (r.status === 404) return null;
    if (!r.ok) throw new CloudError("HTTP_" + r.status);
    const f = (await r.json()).fields || {};
    return f.blob ? { blob: f.blob.stringValue, updatedAt: +(f.updatedAt && f.updatedAt.integerValue) || 0 } : null;
  }
  async function push(blob, updatedAt) {
    const t = await token();
    await call(DOCS + s.uid, { fields: { alias: { stringValue: s.alias }, blob: { stringValue: blob }, updatedAt: { integerValue: String(updatedAt) } } }, { method: "PATCH", headers: { Authorization: "Bearer " + t } });
  }
  // Gửi bản mới nhất, gom nhiều lần lưu liên tiếp thành một
  let queued = null, running = null;
  function queue(blob, updatedAt, onDone) {
    queued = { blob, updatedAt, onDone };
    if (running) return;
    running = (async () => {
      while (queued) {
        const q = queued; queued = null;
        try { await push(q.blob, q.updatedAt); q.onDone && q.onDone(true); }
        catch (e) { q.onDone && q.onDone(false, e.code); }
      }
      running = null;
    })();
  }
  return { signIn, signUp, pull, push, queue, active: () => !!s, signOut: () => { s = null; }, CloudError };
})();
