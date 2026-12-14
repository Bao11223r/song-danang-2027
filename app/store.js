/* Kho nhỏ trên máy (IndexedDB) dùng chung với service worker:
   - "session": khoá mở hồ sơ để lần sau mở app không phải đăng nhập lại (khoá không xuất ra được, chỉ dùng trên máy này)
   - "reminder": lịch góp gọn để service worker nhắc khi đến kỳ */
const KV = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open("song", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => res(r.result); r.onerror = () => { dbp = null; rej(r.error); };
  }));
  const run = (mode, fn) => open().then((db) => new Promise((res, rej) => {
    const tx = db.transaction("kv", mode), req = fn(tx.objectStore("kv"));
    tx.oncomplete = () => res(req && req.result); tx.onerror = tx.onabort = () => rej(tx.error);
  }));
  return {
    get: (k) => run("readonly", (s) => s.get(k)).catch(() => undefined),
    set: (k, v) => run("readwrite", (s) => s.put(v, k)).catch(() => {}),
    del: (k) => run("readwrite", (s) => s.delete(k)).catch(() => {}),
  };
})();
