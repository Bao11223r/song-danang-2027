/* Nhắc góp quỹ bằng thông báo trên điện thoại.
   - Mỗi lần mở app hoặc quay lại app: nếu hôm nay đến kỳ (hoặc ngày mai đến kỳ, hoặc đang chậm) thì hiện thông báo, mỗi ngày tối đa 1 lần.
   - Android (Chrome, đã cài app): tự kiểm tra nền khoảng 2 lần/ngày dù không mở app (Periodic Background Sync).
   Lịch góp gọn (ngày + số tiền cộng dồn) được lưu trên máy để service worker đọc được. */
const Reminders = (() => {
  const ok = () => "Notification" in window && "serviceWorker" in navigator;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  let timer = null;
  function state() {
    if (!ok()) return ios && !standalone() ? "needs-install" : "unsupported";
    return Notification.permission; // granted | denied | default
  }
  function record() {
    const u = U();
    if (!u || !u.profile.onboarded) return null;
    return { name: u.profile.name || "", paid: paid(u), rows: schedule(u).map((r) => ({ d: RemindCore.ymd(r.date), cum: r.cum })), at: Date.now() };
  }
  function update() {
    clearTimeout(timer);
    timer = setTimeout(() => { const r = record(); r ? KV.set("reminder", r) : KV.del("reminder"); if (r && typeof Push !== "undefined") Push.sync(r); }, 1500);
  }
  const clear = () => Promise.all([KV.del("reminder"), KV.del("notified"), typeof Push !== "undefined" ? Push.off() : null]);
  const ready = () => Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 3000))]);
  async function show(n) {
    const opt = { body: n.body, tag: n.tag, icon: "../icons/vietnam-192.png", badge: "../icons/vietnam-badge-96.png", data: { url: new URL("../", document.baseURI).href } };
    const reg = await ready().catch(() => null);
    if (reg && reg.showNotification) return reg.showNotification(n.title, opt);
    new Notification(n.title, opt);
  }
  async function check() {
    if (state() !== "granted") return;
    const r = record();
    if (!r) return;
    await KV.set("reminder", r);
    if (typeof Push !== "undefined") Push.sync(r, true);
    const n = RemindCore.pick(r, await KV.get("notified"));
    if (!n) return;
    try { await show(n); await KV.set("notified", RemindCore.ymd(new Date())); } catch {}
  }
  async function periodic() {
    try {
      const reg = await ready();
      if (!reg || !("periodicSync" in reg)) return;
      const st = await navigator.permissions.query({ name: "periodic-background-sync" }).catch(() => null);
      if (st && st.state === "granted") await reg.periodicSync.register("song-reminder", { minInterval: 12 * 3600 * 1000 });
    } catch {}
  }
  async function enable() {
    const s = state();
    if (s !== "default" && s !== "granted") return s;
    const p = s === "granted" ? s : await Notification.requestPermission();
    if (p === "granted") { update(); periodic(); if (typeof Push !== "undefined" && record()) Push.sync(record(), true); await check(); }
    return p;
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && U()) check(); });
  if (ok() && Notification.permission === "granted") periodic();
  return { state, update, clear, check, enable };
})();
