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
  // Khách vào bình chọn bằng link: phiên ẩn danh, không có tên đăng nhập hay hồ sơ (firestore.rules chỉ cho dùng polls)
  async function guest() { return keep(null, await call(AUTH + "signUp?key=" + KEY, { returnSecureToken: true })); }
  async function token() {
    if (!s) throw new CloudError("NO_SESSION");
    if (Date.now() > s.exp) {
      const r = await fetch(TOKEN, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(s.refreshToken) }).catch(() => null);
      if (!r || r.status >= 500 || r.status === 429) throw new CloudError("NETWORK");
      if (!r.ok) throw new CloudError("TOKEN"); // mật khẩu đã đổi ở máy khác nên phiên cũ hết hiệu lực
      keep(s.alias, await r.json());
    }
    return s.idToken;
  }
  // known: dấu thời gian máy chủ của bản đã có. Chưa đổi thì trả "same" mà không tải lại cả khối dữ liệu
  async function pull(known) {
    const t = await token();
    const read = async (query) => {
      let r;
      try { r = await fetch(DOCS + s.uid + query, { headers: { Authorization: "Bearer " + t }, cache: "no-store" }); } catch { throw new CloudError("NETWORK"); }
      if (r.status === 404) return null;
      if (!r.ok) throw new CloudError("HTTP_" + r.status);
      return r.json();
    };
    if (known) { const j = await read("?mask.fieldPaths=updatedAt"); if (j && j.updateTime === known) return "same"; }
    const j = await read(""), f = (j && j.fields) || {};
    return f.blob ? { blob: f.blob.stringValue, updatedAt: +(f.updatedAt && f.updatedAt.integerValue) || 0, time: j.updateTime || "" } : null;
  }
  // Chỉ ghi khi máy chủ vẫn giữ đúng bản mình đã thấy (time), hoặc chưa có bản nào (time = null).
  // Máy khác vừa ghi trước thì báo CONFLICT để gộp rồi gửi lại, không đè lên nhau.
  async function push(blob, updatedAt, time) {
    const t = await token(), q = ["mask.fieldPaths=updatedAt"];
    if (time) q.push("currentDocument.updateTime=" + encodeURIComponent(time)); else if (time === null) q.push("currentDocument.exists=false");
    let r;
    try { r = await fetch(DOCS + s.uid + "?" + q.join("&"), { method: "PATCH", headers: { Authorization: "Bearer " + t, "Content-Type": "application/json" },
      body: JSON.stringify({ fields: { alias: { stringValue: s.alias }, blob: { stringValue: blob }, updatedAt: { integerValue: String(updatedAt) } } }) }); }
    catch { throw new CloudError("NETWORK"); }
    const j = await r.json().catch(() => ({}));
    if (r.ok) return j.updateTime || "";
    const code = (j.error && j.error.status) || "HTTP_" + r.status;
    throw new CloudError(/FAILED_PRECONDITION|ALREADY_EXISTS|NOT_FOUND|ABORTED/.test(code) || r.status === 409 ? "CONFLICT" : code);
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
      query: [opt.mustNotExist ? "currentDocument.exists=false" : opt.mustExist ? "currentDocument.exists=true" : "", ...(opt.mask || []).map((m) => "updateMask.fieldPaths=" + m)].filter(Boolean).join("&") }),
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
  return { idToken: token, signIn, signUp, guest, pull, push, db, legacy, changeAuth, recoveryGet, recoverySet, recoveryDel, resume, onSession: (f) => { onSession = f; }, session: () => s && { uid: s.uid, refreshToken: s.refreshToken }, uid: () => s && s.uid, alias: () => s && s.alias, active: () => !!s, signOut: () => { s = null; }, CloudError };
})();

/* SongMerge: gộp hai bản hồ sơ cùng sửa từ một bản gốc (base = bản cả hai máy từng thấy), dùng khi hai máy hoặc hai tab cùng sửa.
   - Mục chỉ một bên sửa thì lấy bên đó. Hai bên cùng sửa một mục thì lấy bản lưu sau (theirsNewer).
   - Tiền (góp, chi) gộp theo từng khoản, nhận ra nhau bằng thời điểm ghi: khoản nào đã ghi ở một máy thì luôn còn.
     Một bên xóa, bên kia vừa sửa chính khoản đó thì giữ khoản đã sửa.
   - Chuyến đang mở và các chuyến cất trong tripBox được gộp theo tên nơi, nên hai máy mở hai chuyến khác nhau vẫn khớp.
     Chuyến đang mở là việc riêng của từng máy, không kéo máy kia theo.
   Chưa có bản gốc (máy dùng bản cũ của app): giữ mọi khoản tiền của cả hai bên, mục khác lấy bản lưu sau. */
const SongMerge = (() => {
  const NONE = "_"; // NONE: hồ sơ mới, chưa chọn nơi nào
  const copy = (v) => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  const isMap = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  const stable = (v) => Array.isArray(v) ? "[" + v.map(stable).join() + "]" : isMap(v) ? "{" + Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => JSON.stringify(k) + ":" + stable(v[k])).join() + "}" : JSON.stringify(v) ?? "null";
  const eq = (a, b) => a === b || a !== undefined && b !== undefined && stable(a) === stable(b);

  /* ---------- hồ sơ ↔ dạng dễ gộp: {root, me, person, trips, active} ---------- */
  function split(db) {
    const TRIP_U = new Set(SONG_SYSTEM.keys.tripData), TRIP_P = new Set(SONG_SYSTEM.keys.trip); // khai báo ở system.js (nạp sau tệp này)
    const { users = {}, session, ...root } = copy(db), user = users[session] || { profile: {} }, { profile = {}, tripBox = {}, ...rest } = user;
    const me = {}, person = {}, now = { u: {}, p: {} };
    for (const [k, v] of Object.entries(rest)) (TRIP_U.has(k) ? now.u : me)[k] = v;
    for (const [k, v] of Object.entries(profile)) if (k !== "trip") (TRIP_P.has(k) ? now.p : person)[k] = v;
    const clean = (t) => {
      const x = { u: { ...t.u }, p: { ...t.p } };
      for (const k of ["contributions", "plan"]) if (!x.u[k] || !Object.keys(x.u[k]).length) delete x.u[k];
      if (x.u.role !== "admin") delete x.u.role;
      return x;
    };
    const trips = Object.fromEntries(Object.entries(tripBox || {}).filter(([, t]) => t).map(([id, t]) => [id, clean(t)])), t = clean(now);
    const used = Object.keys(t.p).length || Object.keys(t.u).some((k) => !["createdAt", "role"].includes(k));
    const active = profile.trip || (used ? "danang" : NONE);
    trips[active] = t;
    delete users[session];
    return { session, root, others: users, me, person, trips, active };
  }
  function join(m) {
    const { [m.active]: now = { u: {}, p: {} }, ...box } = m.trips;
    delete box[NONE];
    const user = { ...m.me, ...now.u, profile: { ...m.person, ...now.p } };
    user.role ||= "member"; user.contributions ||= []; user.plan ||= {}; user.createdAt ||= new Date().toISOString();
    if (m.active !== NONE) user.profile.trip = m.active;
    if (Object.keys(box).length || m.active !== NONE) user.tripBox = box;
    return { ...m.root, session: m.session, users: { ...m.others, [m.session]: user } };
  }
  // Nội dung để biết hai bản có khác nhau không: bỏ chuyến đang mở và các mốc chỉ để nhớ đã xem, đã nhắc
  function signature(db) {
    const { active, session, trips, me, ...rest } = split(db), { logins, ...mine } = me;
    const t = Object.fromEntries(Object.entries(trips).map(([id, { u: { groupSeen, ...u }, p: { hotelNudgeAt, ...p } }]) => [id, { u, p }])); if (Object.keys(t).length > 1) delete t[NONE];
    return stable({ ...rest, me: mine, trips: t });
  }

  /* ---------- gộp từng loại ---------- */
  // c: {base, tn}. tn = bản kia lưu sau; base = có bản gốc hay không
  const one = (b, m, t, c) => eq(m, t) || eq(t, b) && c.base ? m : eq(m, b) && c.base ? t : m === undefined ? t : t === undefined ? m : c.tn ? t : m;
  const map = (b, m, t, c, each = one) => {
    if (!isMap(m) || !isMap(t)) return one(b, m, t, c);
    const out = {}; b = isMap(b) ? b : {};
    for (const k of new Set([...Object.keys(m), ...Object.keys(t)])) { const v = each(b[k], m[k], t[k], c, k); if (v !== undefined) out[k] = v; }
    return out;
  };
  // Danh sách có khóa: khoản tiền, địa điểm, góp ý, món cần mang
  function list(b, m, t, c, key, sort) {
    if (c.base && eq(t, b)) return m; if (c.base && eq(m, b)) return t;
    const keys = key([b, m, t].map((x) => Array.isArray(x) ? x : [])), [B, M, T] = keys, out = [];
    for (const k of new Set([...M.keys(), ...T.keys()])) { const v = one(B.get(k), M.get(k), T.get(k), c); if (v !== undefined) out.push(v); }
    return m === undefined && t === undefined ? undefined : sort ? out.sort((x, y) => (Date.parse(x.date) || 0) - (Date.parse(y.date) || 0)) : out;
  }
  const byId = (field) => (lists) => lists.map((l) => new Map(l.map((x, i) => [String(x?.[field] ?? "#" + i), x])));
  // Khoản tiền nhận ra nhau bằng thời điểm ghi. Nhiều khoản trùng thời điểm (chuyển từ bản cũ) thì xét thêm số tiền và thứ tự.
  function byTime(lists) {
    const dup = new Set();
    for (const l of lists) { const seen = new Set(); for (const x of l) { if (seen.has(x.date)) dup.add(x.date); seen.add(x.date); } }
    return lists.map((l) => { const out = new Map(), n = {}; for (const x of l) { let k = String(x.date); if (dup.has(x.date)) { k += "|" + x.amount; n[k] = (n[k] || 0) + 1; k += "|" + n[k]; } out.set(k, x); } return out; });
  }
  const money = (b, m, t, c) => list(b, m, t, c, byTime, true);
  const bag = (b, m, t, c) => {
    if (c.base && eq(t, b) || !Array.isArray(t)) return m; if (c.base && eq(m, b) || !Array.isArray(m)) return t;
    const B = new Set(c.base && b || []), M = new Set(m), T = new Set(t);
    return [...m.filter((x) => T.has(x) || !B.has(x)), ...t.filter((x) => !M.has(x) && !B.has(x))];
  };
  const biggest = (b, m, t) => m === undefined ? t : t === undefined ? m : Math.max(m, t);
  const first = (b, m, t, c) => c.base && b !== undefined || m === undefined || t === undefined ? one(b, m, t, c) : m < t ? m : t;
  // Nhóm: hai máy cùng vào một nhóm mà một máy đã được duyệt thì coi như đã duyệt
  const group = (b, m, t, c) => m && t && m.code === t.code && !m.pending !== !t.pending ? (m.pending ? t : m) : one(b, m, t, c);
  // Các trường phải đi cùng nhau: lấy trọn cụm của một bên, không ghép ngày đi của máy này với ngày về của máy kia
  const WHEN = ["departDate", "returnDate", "departTime", "returnTime", "days"];
  const CLUSTERS = [WHEN, ["travel", "carrier"], ["lodging", "room", "roomAnswer"], ["gear", "gearAmt", "gearAmtAnswer"], ["shopping", "shopAmt", "shopAmtAnswer"], ["months", "monthsAnswer"],
    ["budget", "stay"], ["income", "incomeAnswer"], ["occupation", "sources"], ["age", "ageAnswer"], ["freq", "payday", "paydayAnswer"]];
  const part = (o = {}, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
  const SPECIAL = {
    contributions: money, expenses: money, plan: map, tiktok: map, edits: map, customPlaces: (b, m, t, c) => list(b, m, t, c, byId("id")),
    feedback: (b, m, t, c) => list(b, m, t, c, byId("at"))?.slice(-50), votes: (b, m, t, c) => bag(b, m, t, c)?.slice(0, 40), wish: bag, watchAck: (b, m, t, c) => bag(b, m, t, c)?.slice(-30),
    polls: (b, m, t, c) => list(b, m, t, c, byId("code")), groupSeen: biggest, logins: biggest, hotelNudgeAt: biggest, createdAt: first, group,
    kit: (b, m, t, c) => !isMap(m) || !isMap(t) ? one(b, m, t, c) : { done: map(b?.done, m.done || {}, t.done || {}, c), own: list(b?.own || [], m.own || [], t.own || [], c, byId("id")) },
  };
  function fields(b, m, t, c) {
    const out = {}; b ||= {}; m ||= {}; t ||= {};
    const taken = new Set();
    for (const ks of CLUSTERS) { const B = part(b, ks), M = part(m, ks), T = part(t, ks); ks.forEach((k) => taken.add(k)); if (Object.keys(M).length || Object.keys(T).length) Object.assign(out, !c.base && !Object.keys(M).length ? T : !c.base && !Object.keys(T).length ? M : one(B, M, T, c)); }
    for (const k of new Set([...Object.keys(m), ...Object.keys(t)])) if (!taken.has(k)) { const v = (SPECIAL[k] || one)(b[k], m[k], t[k], c); if (v !== undefined) out[k] = v; }
    return out;
  }
  const windowOk = (person, p) => { try { return tripWindow(budgetData, { ...person, ...p }).confirmed; } catch { return true; } };
  const scheduleInput = (person, t) => stable([t.u.plan, { ...t.p, kit: 0, watchAck: 0, hotelNudgeAt: 0, onboarded: 0 }, part(person, ["freq", "payday", "budget", "stay", "from"])]);
  function trip(b, m, t, c, who) {
    if (!m || !t) return c.base && b && eq(m || t, b) ? undefined : m || t; // một bên xóa chuyến: chỉ xóa khi bên kia không sửa gì
    if (c.base && eq(t, b)) return m; if (c.base && eq(m, b)) return t;
    c = { ...c, base: c.base && !!b }; b ||= { u: {}, p: {} };
    const { fundArchive: bA, shifts: bS, ...bu } = b.u, { fundArchive: mA, shifts: mS, ...mu } = m.u, { fundArchive: tA, shifts: tS, ...tu } = t.u;
    const out = { u: fields(bu, mu, tu, c), p: fields(b.p, m.p, t.p, c) };
    // Ngày của máy này với phương tiện của máy kia không đủ giờ đi: lấy trọn cụm của bản lưu sau
    if (!windowOk(who.out, out.p) && windowOk(who.m, m.p) && windowOk(who.t, t.p)) { const ks = [...WHEN, "travel", "carrier"], s = c.tn ? t : m; for (const k of ks) delete out.p[k]; Object.assign(out.p, part(s.p, ks)); }
    // Quỹ đã đặt lại về 0: một khoản nằm trong bản lưu thì không nằm trong quỹ, kể cả khi máy kia vừa sửa khoản đó
    let arc = one(bA, mA, tA, c);
    if (mA && tA && !eq(mA, tA)) arc = { ...arc, contributions: money([], mA.contributions, tA.contributions, { ...c, base: false }) };
    if (arc) {
      const restored = (x, xA) => c.base && bA && !xA ? new Set((x.contributions || []).map((e) => e.date)) : new Set(), back = new Set([...restored(mu, mA), ...restored(tu, tA)]);
      const live = new Map((out.u.contributions || []).map((e) => [e.date, e]));
      const kept = (arc.contributions || []).filter((e) => !(back.has(e.date) && live.has(e.date))).map((e) => live.get(e.date) || e), gone = new Set(kept.map((e) => e.date));
      if (out.u.contributions) out.u.contributions = out.u.contributions.filter((e) => !gone.has(e.date));
      if (kept.length) out.u.fundArchive = { ...arc, contributions: kept };
    }
    // Lịch dời kỳ góp chỉ đúng với kế hoạch lúc dời; kế hoạch sau khi gộp đã khác thì chia lại từ đầu
    const sh = one(bS, mS, tS, c);
    if (sh) { const src = eq(sh, mS) ? [who.m, m] : [who.t, t]; if (scheduleInput(...src) === scheduleInput(who.out, out)) out.u.shifts = sh; }
    return out;
  }
  function merge(base, mine, theirs, theirsNewer) {
    const b = base ? split(base) : null, m = split(mine), t = split(theirs), c = { base: !!b, tn: !!theirsNewer };
    const person = fields(b?.person, m.person, t.person, c), who = { m: m.person, t: t.person, out: person };
    const { recovery: r1, recoveryCloud: r2, reports, ...mr } = m.root, { recovery: q1, recoveryCloud: q2, reports: tReports, ...tr } = t.root;
    const code = one(b && part(b.root, ["recovery", "recoveryCloud"]), part(m.root, ["recovery", "recoveryCloud"]), part(t.root, ["recovery", "recoveryCloud"]), c);
    const root = { ...fields(b?.root, mr, tr, c), ...code }; // recovery và recoveryCloud luôn đi cùng nhau
    const rep = map(b?.root.reports, reports || {}, tReports || {}, c, (x, y, z, k) => y && z && !eq(y, z) ? (Date.parse(z.updated) > Date.parse(y.updated) ? z : y) : one(x, y, z, k));
    if (Object.keys(rep).length) root.reports = rep;
    const trips = {};
    for (const id of new Set([...Object.keys(m.trips), ...Object.keys(t.trips)])) { const v = trip(b?.trips[id], m.trips[id], t.trips[id], c, who); if (v) trips[id] = v; }
    const has = (id) => id !== NONE && trips[id], active = has(m.active) ? m.active : has(t.active) ? t.active : Object.keys(trips).find(has) || NONE;
    return join({ session: m.session, root, others: { ...t.others, ...m.others }, me: fields(b?.me, m.me, t.me, c), person, trips, active });
  }
  return { merge, signature };
})();
