/* Cài Sóng thành app trên điện thoại (PWA): nút "Cài app" + hướng dẫn cho iPhone */
(() => {
  const swUrl = new URL("../sw.js", document.baseURI);
  const service = window.isSecureContext && navigator.serviceWorker;
  const registration = service
    ? service.register(swUrl, { scope: new URL("../", document.baseURI).pathname, updateViaCache:"none" }).catch(() => null)
    : Promise.resolve(null);
  setupUpdates(service, registration);
  function setupUpdates(service, registration) {
    const button = document.getElementById("reloadApp");
    const status = document.getElementById("updateStatus");
    const marker = "_song_reload";
    const currentUrl = new URL(location.href);
    if (currentUrl.searchParams.has(marker)) {
      currentUrl.searchParams.delete(marker);
      window.history.replaceState(window.history.state, "", currentUrl);
    }

    let worker = service?.controller;
    let available = false;
    let checking, timer;
    let lastCheck = -Infinity, lastActivity = performance.now();
    let reloading = false;

    function report(message) {
      status.textContent = message;
      status.hidden = !message;
    }

    function hasDraft() {
      return flow || editing || proposal || document.getElementById("input").value.trim() || document.querySelector("dialog[open]");
    }

    function scheduleApply() {
      clearTimeout(timer);
      if (!available || document.hidden || reloading) return;
      timer = setTimeout(applyAutomatically, Math.max(1500, lastActivity + 5000 - performance.now()));
    }

    function canApply() {
      return available && !document.hidden && navigator.onLine && U()?.profile.onboarded &&
        remembered && !hasDraft() && !pending && !failed && performance.now() - lastActivity >= 5000 &&
        !document.activeElement?.matches("input,textarea,select,[contenteditable=true]");
    }

    function applyAutomatically() {
      if (!available || document.hidden || reloading || !navigator.onLine) return;
      if (canApply()) return reload(false);
      if (U() && !remembered) return report("Có bản mới. Bạn có thể tải lại khi sẵn sàng.");
      scheduleApply();
    }

    function activated(nextWorker) {
      if (!nextWorker || nextWorker.state === "activated") return Promise.resolve();
      return new Promise((resolve, reject) => {
        const finish = error => {
          clearTimeout(timeout);
          nextWorker.removeEventListener("statechange", checkState);
          if (error) reject(error); else resolve();
        };
        const checkState = () => {
          if (nextWorker.state === "activated") finish();
          if (nextWorker.state === "redundant") finish(new Error("update failed"));
        };
        const timeout = setTimeout(() => finish(new Error("update timed out")), 12000);
        nextWorker.addEventListener("statechange", checkState);
        checkState();
      });
    }

    function checkForUpdate(force = false) {
      if (checking) return checking;
      if (!navigator.onLine || (!force && performance.now() - lastCheck < 60000)) return Promise.resolve();
      lastCheck = performance.now();
      checking = registration.then(async reg => {
        if (!reg) return;
        if (!reg.installing && !reg.waiting) await reg.update();
        await activated(reg.installing || reg.waiting);
      }).finally(() => { checking = null; });
      return checking;
    }

    async function reload(manual) {
      if (reloading) return;
      if (!navigator.onLine) return report("Kết nối mạng để kiểm tra bản mới.");
      if (hasDraft()) return report("Hoàn tất nội dung đang nhập rồi hãy tải lại.");
      if (manual && U() && !remembered &&
          !confirm("Bạn đã tắt ghi nhớ đăng nhập. Sau khi tải lại, bạn sẽ cần nhập lại mật khẩu. Tải lại ngay?")) return;

      reloading = button.disabled = true;
      report(manual ? "Đang kiểm tra bản mới…" : "Đang áp dụng bản mới…");
      let navigating = false;
      try {
        if (manual) await checkForUpdate(true);
        await writes;
        if (failed) return report("Có thay đổi chưa lưu được. Hãy lưu xong trước khi tải lại.");
        if (remembered) await remember();
        if (pending || failed || hasDraft() || (!manual && !canApply())) {
          return report("Có thay đổi đang xử lý. Hãy thử lại sau khi hoàn tất.");
        }
        try {
          sessionStorage.setItem("song.updateTab", document.querySelector(".tab.active").dataset.tab);
        } catch {}
        const url = new URL(location.href);
        url.searchParams.set(marker, String(Date.now()));
        location.replace(url.href);
        navigating = true;
      } catch {
        report("Chưa kiểm tra được bản mới. Hãy thử lại khi mạng ổn định.");
      } finally {
        if (!navigating) {
          reloading = button.disabled = false;
          scheduleApply();
        }
      }
    }

    service?.addEventListener?.("controllerchange", () => {
      const next = service.controller;
      if (worker && next && worker !== next) {
        available = true;
        if (!reloading) report("Có bản mới. Sóng sẽ cập nhật khi bạn tạm dừng thao tác.");
        scheduleApply();
      }
      worker = next;
    });
    const checkOnOpen = () => {
      if (document.hidden) { clearTimeout(timer); return; }
      checkForUpdate().catch(() => {});
      scheduleApply();
    };
    for (const type of ["pointerdown", "keydown", "input"]) {
      document.addEventListener(type, () => { lastActivity = performance.now(); }, { passive:true });
    }
    document.addEventListener("visibilitychange", checkOnOpen);
    window.addEventListener("pageshow", checkOnOpen);
    window.addEventListener("online", () => {
      lastCheck = -Infinity;
      checkOnOpen();
    });
    button.addEventListener("click", () => reload(true));
  }

  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  if (standalone) { document.documentElement.classList.add("is-app"); return; }
  const ua = navigator.userAgent;
  const iOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const inApp = /FBAN|FBAV|Instagram|Zalo|Line\//i.test(ua); // mở trong Zalo/Facebook thì không cài được
  let deferred = null, bar = null, installed = false;
  const buttons = [];
  function mkButton(where, cls) {
    if (!where || installed) return;
    const b = document.createElement("button");
    b.type = "button"; b.className = "install-btn " + (cls || "");
    b.innerHTML = cls === "small" ? "Cài app" : '<img src="../icons/icon-192.png" alt="" width="22" height="22"> Cài Sóng lên điện thoại';
    b.onclick = install; where.appendChild(b); buttons.push(b);
  }
  function sheet(html) {
    let d = document.getElementById("installSheet");
    if (!d) {
      d = document.createElement("dialog"); d.id = "installSheet"; document.body.appendChild(d);
      d.addEventListener("click", e => { if (e.target === d) d.close(); });
    }
    d.innerHTML = `<div class="sheet"><img src="../icons/icon-192.png" alt="" width="64" height="64"><h3>Cài Sóng lên màn hình chính</h3>${html}<button type="button" class="sheet-close">Đã hiểu</button></div>`;
    d.querySelector(".sheet-close").onclick = () => d.close();
    if (!d.open) d.showModal();
  }
  function finishInstall() {
    installed = true;
    deferred = null;
    buttons.forEach(button => button.remove());
    bar?.remove();
    const d = document.getElementById("installSheet");
    if (d?.open) d.close();
  }
  async function install() {
    if (installed) return;
    if (deferred) {
      const prompt = deferred;
      deferred = null;
      try {
        await prompt.prompt();
        const result = await prompt.userChoice;
        if (result?.outcome === "accepted") finishInstall();
        return;
      } catch {
        // Fall through to the device's manual installation guidance.
      }
    }
    if (inApp) return sheet(`<p>Bạn đang mở trong Zalo/Facebook nên chưa cài được.</p><ol><li>Bấm nút <b>⋯</b> ở góc trên.</li><li>Chọn <b>Mở bằng trình duyệt</b> (Safari hoặc Chrome).</li><li>Bấm lại nút <b>Cài Sóng lên điện thoại</b>.</li></ol>`);
    if (iOS) return sheet(`<ol><li>Bấm nút <b>Chia sẻ</b> <span class="ios-share">⬆︎</span> ở thanh dưới Safari (trên iPad: góc trên).</li><li>Kéo xuống, chọn <b>Thêm vào MH chính</b> (Add to Home Screen).</li><li>Bật <b>Mở dưới dạng ứng dụng web</b> nếu có, rồi bấm <b>Thêm</b>.</li></ol><p class="hint">Lần đầu mở app, đăng nhập lại bằng tên và mật khẩu của bạn.</p>`);
    sheet(`<ol><li>Bấm nút <b>⋮</b> ở góc trên của Chrome.</li><li>Chọn <b>Thêm vào màn hình chính</b> hoặc <b>Cài đặt ứng dụng</b>.</li><li>Bấm <b>Cài đặt</b>.</li></ol>`);
  }
  window.SongInstall = install;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; });
  window.addEventListener("appinstalled", finishInstall);
  // Nút ở trang đăng nhập và thanh nhắc nhỏ trong app (tắt được, chỉ hiện trên điện thoại)
  mkButton(document.querySelector(".auth-links"), "on-login");
  const mobile = matchMedia("(max-width: 900px)").matches || iOS;
  let dismissed = false; try { dismissed = localStorage.getItem("song.installDismissed") === "1"; } catch {}
  if (mobile && !dismissed) {
    bar = document.createElement("div"); bar.className = "install-bar";
    bar.innerHTML = '<img src="../icons/icon-192.png" alt="" width="36" height="36"><div><b>Cài Sóng như một app</b><small>Mở nhanh từ màn hình chính, toàn màn hình</small></div>';
    const close = document.createElement("button"); close.type = "button"; close.className = "bar-x"; close.textContent = "✕"; close.setAttribute("aria-label", "Ẩn");
    close.onclick = () => { bar.remove(); try { localStorage.setItem("song.installDismissed", "1"); } catch {} };
    mkButton(bar, "small"); bar.appendChild(close);
    const app = document.querySelector(".app"); if (app) app.prepend(bar);
  }
})();
