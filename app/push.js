/* Thông báo đẩy từ máy chủ (để iPhone, Android vẫn nhận nhắc góp quỹ khi app đã đóng hẳn).
   Mỗi sáng, một tác vụ hẹn giờ trên GitHub đọc danh sách đăng ký và gửi thông báo cho ai đến kỳ.
   Dữ liệu gửi lên máy chủ (địa chỉ nhận thông báo + các ngày đến kỳ, không có tên hay số tiền)
   được khoá bằng khoá công khai của tác vụ gửi, nên người khác đọc được cũng không mở ra được. */
const Push = (() => {
  const VAPID = "BBvK05Qf8PnIpjiH4klQQGqdxpktW7kT2qfZwrDAWnzwXJ_-fdl_iLhiuVHNoNZhV9fRrvmchg-LZ1-ZJdt9O5Q";
  const b64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
  const b64 = (u8) => btoa(String.fromCharCode(...u8));
  const ok = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  let lastSig = "";
  // ECIES: khoá tạm thời của máy + khoá công khai của tác vụ gửi → khoá AES chung
  async function seal(obj) {
    const eph = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
    const pub = await crypto.subtle.importKey("raw", b64u(VAPID), { name: "ECDH", namedCurve: "P-256" }, false, []);
    const bits = await crypto.subtle.deriveBits({ name: "ECDH", public: pub }, eph.privateKey, 256);
    const hk = await crypto.subtle.importKey("raw", bits, "HKDF", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: new Uint8Array(0), info: new TextEncoder().encode("song-push-box") }, hk, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(obj))));
    const epub = new Uint8Array(await crypto.subtle.exportKey("raw", eph.publicKey));
    return JSON.stringify({ e: b64(epub), iv: b64(iv), d: b64(ct) });
  }
  async function subscription(create) {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub && create) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(VAPID) });
    return sub;
  }
  // Các ngày cần nhắc: ngày đến kỳ còn thiếu tiền (và hôm trước đó)
  function dates(rec) {
    const out = [];
    for (const r of (rec && rec.rows) || []) if (r.cum > (rec.paid || 0)) out.push(r.d);
    return out.slice(0, 60);
  }
  async function sync(rec, create = false) {
    if (!ok() || Notification.permission !== "granted" || !Cloud.active()) return false;
    try {
      const sub = await subscription(create);
      if (!sub) return false;
      const groupOff = typeof P === "function" && P() && P().groupNotify === false;
      const ds = dates(rec), sig = JSON.stringify([sub.endpoint, ds, groupOff]);
      if (sig === lastSig) return true;
      await Cloud.db.set("push/" + Cloud.uid(), { box: await seal({ sub: sub.toJSON(), dates: ds, groupOff }), at: Date.now() });
      lastSig = sig;
      return true;
    } catch { return false; }
  }
  async function off() {
    try { const sub = ok() && (await subscription(false)); if (sub) await sub.unsubscribe(); } catch {}
    try { if (Cloud.active()) await Cloud.db.del("push/" + Cloud.uid()); } catch {}
    lastSig = "";
  }
  return { sync, off, ok };
})();
