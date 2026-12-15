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
  let onSession = null;
  const keep = (alias, j) => { setS({ alias, uid: j.localId || j.user_id, idToken: j.idToken || j.id_token, refreshToken: j.refreshToken || j.refresh_token, exp: Date.now() + (+(j.expiresIn || j.expires_in || 3600) - 120) * 1000 }); return s; };
  function setS(v) { s = v; if (onSession) try { onSession(s && { uid: s.uid, refreshToken: s.refreshToken }); } catch {} }
  // Mở lại phiên đã ghi nhớ trên máy (không cần mật khẩu): lấy mã truy cập mới khi cần
  function resume(alias, c) { if (c && c.uid && c.refreshToken) s = { alias, uid: c.uid, refreshToken: c.refreshToken, idToken: "", exp: 0 }; }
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
      await new Promise((r) => setTimeout(r, 3000));
      while (queued) {
        const q = queued; queued = null;
        try { await push(q.blob, q.updatedAt); q.onDone && q.onDone(true); }
        catch (e) { q.onDone && q.onDone(false, e.code); }
      }
      running = null;
    })();
  }
  /* ---- Đọc/ghi dữ liệu nhóm (Firestore REST) ---- */
  const ROOT = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/`;
  const toV = (v) => v === null || v === undefined ? { nullValue: null } : typeof v === "boolean" ? { booleanValue: v }
    : typeof v === "number" ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : { stringValue: String(v) };
  const toFields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, toV(v)]));
  const fromV = (v) => "integerValue" in v ? +v.integerValue : "doubleValue" in v ? v.doubleValue : "booleanValue" in v ? v.booleanValue : "nullValue" in v ? null : v.stringValue;
  const fromDoc = (d) => ({ id: d.name.split("/").pop(), ...Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, fromV(v)])) });
  async function fs(path, { method = "GET", body, query = "" } = {}) {
    const t = await token();
    let r;
    try { r = await fetch(ROOT + path + (query ? "?" + query : ""), { method, headers: { Authorization: "Bearer " + t, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined }); }
    catch { throw new CloudError("NETWORK"); }
    if (r.status === 404) return null;
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new CloudError((j.error && (j.error.status || j.error.message)) || "HTTP_" + r.status);
    return j;
  }
  const db = {
    get: async (path) => { const j = await fs(path); return j ? fromDoc(j) : null; },
    set: (path, obj, opt = {}) => fs(path, { method: "PATCH", body: { fields: toFields(obj) },
      query: [opt.mustNotExist ? "currentDocument.exists=false" : "", ...(opt.mask || []).map((m) => "updateMask.fieldPaths=" + m)].filter(Boolean).join("&") }),
    add: (col, obj) => fs(col, { method: "POST", body: { fields: toFields(obj) } }),
    list: async (col, query = "pageSize=300") => { const j = await fs(col, { query }); return ((j && j.documents) || []).map(fromDoc); },
    del: (path) => fs(path, { method: "DELETE" }),
    // Chỉ lấy tin mới hơn mốc thời gian đã có (mỗi lần hỏi tốn rất ít lượt đọc)
    since: async (parent, col, field, after, limit = 50) => {
      const j = await fs(parent + ":runQuery", { method: "POST", body: { structuredQuery: { from: [{ collectionId: col }],
        where: { fieldFilter: { field: { fieldPath: field }, op: "GREATER_THAN", value: { integerValue: String(after) } } },
        orderBy: [{ field: { fieldPath: field }, direction: "ASCENDING" }], limit } } });
      return (Array.isArray(j) ? j : []).filter((x) => x.document).map((x) => fromDoc(x.document));
    },
  };
  /* Đổi mật khẩu trên máy chủ (đăng nhập bằng khoá tạo từ mật khẩu mới) */
  async function changeAuth(alias, newPass) {
    const t = await token();
    const j = await call(AUTH + "update?key=" + KEY, { idToken: t, password: await authKey(alias, newPass), returnSecureToken: true });
    return keep(alias, j);
  }
  /* Mã khôi phục: hộp chứa mật khẩu đã khoá bằng mã khôi phục, nằm ở đường dẫn chỉ tính được khi biết tên + mã */
  const sha = async (t) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));
  const recPath = async (alias, code) => "recovery/" + alias + "_" + (await sha(alias + "::" + code));
  async function recoveryGet(alias, code) {
    let r;
    try { r = await fetch(ROOT + (await recPath(alias, code))); } catch { throw new CloudError("NETWORK"); }
    if (r.status === 404 || r.status === 403) return null;
    if (!r.ok) throw new CloudError("HTTP_" + r.status);
    const d = fromDoc(await r.json());
    return d.alias === alias ? d : null;
  }
  async function recoverySet(alias, code, box) { await db.set(await recPath(alias, code), { uid: s.uid, alias, box, at: Date.now() }); }
  async function recoveryDel(alias, code) { await db.del(await recPath(alias, code)).catch(() => {}); }
  /* Tài khoản bản cũ: chỉ tìm được khi biết đúng tên + mật khẩu cũ (đường dẫn chứa mã băm của cả hai) */
  async function legacy(name, pass) {
    const h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(name.toLowerCase() + "::" + pass)))]
      .map((b) => b.toString(16).padStart(2, "0")).join("");
    let r;
    try { r = await fetch(ROOT + "legacy/" + encodeURIComponent(name + "_" + h)); } catch { throw new CloudError("NETWORK"); }
    if (!r.ok) return null;
    try {
      const d = fromDoc(await r.json()), rec = JSON.parse(d.rec);
      return rec && rec.pass === h && d.name === name ? rec : null;
    } catch { return null; }
  }
  return { idToken: token, signIn, signUp, pull, push, queue, db, legacy, changeAuth, recoveryGet, recoverySet, recoveryDel, resume, onSession: (f) => { onSession = f; }, session: () => s && { uid: s.uid, refreshToken: s.refreshToken }, uid: () => s && s.uid, alias: () => s && s.alias, active: () => !!s, signOut: () => { s = null; }, CloudError };
})();
