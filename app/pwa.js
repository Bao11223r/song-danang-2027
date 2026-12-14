/* Cài Sóng thành app trên điện thoại (PWA): nút "Cài app" + hướng dẫn cho iPhone */
(() => {
  const swUrl = new URL("../sw.js", document.baseURI);
  if ("serviceWorker" in navigator && window.isSecureContext) navigator.serviceWorker.register(swUrl, { scope: new URL("../", document.baseURI).pathname }).catch(() => {});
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
