/* Bảo mật tài khoản: mã khôi phục (lấy lại tài khoản khi quên mật khẩu) và đổi mật khẩu.
   Mã khôi phục khoá một bản sao mật khẩu; bản đã khoá nằm trên máy chủ ở đường dẫn chỉ tính được khi biết tên + mã,
   nên máy chủ và người khác không đọc được. Mã được lưu trong hồ sơ mã hoá để xem lại khi cần. */
const Account = (() => {
  const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const norm = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const newCode = () => [...random(20)].map((x) => ALPH[x % 32]).join("").match(/.{4}/g).join("-");
  const localBox = () => "song.rec." + alias;
  async function boxKey(code, s) {
    const src = await crypto.subtle.importKey("raw", utf8.encode(norm(code)), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: s, iterations: 200000 }, src, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function lock(code, pass) {
    const s = random(16), iv = random(12);
    const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await boxKey(code, s), utf8.encode(pass));
    return JSON.stringify({ s: base64(s), iv: base64(iv), d: base64(new Uint8Array(data)) });
  }
  async function unlock(code, box) {
    const b = JSON.parse(box);
    const out = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unpack(b.iv) }, await boxKey(code, unpack(b.s)), unpack(b.d));
    return new TextDecoder().decode(out);
  }
  async function checkPass(pass) { await writes; await openRecord(JSON.parse(previous), pass); }

  // Tạo (hoặc thay) mã khôi phục cho mật khẩu hiện tại
  async function setup(pass) {
    const old = db.recovery, code = newCode(), box = await lock(code, pass);
    try { localStorage.setItem(localBox(), box); } catch {}
    db.recovery = code; db.recoveryCloud = false;
    if (Cloud.active()) {
      try { await Cloud.recoverySet(alias, norm(code), box); db.recoveryCloud = true; if (old) await Cloud.recoveryDel(alias, norm(old)); } catch {}
    }
    await saveDb();
    return code;
  }
  // Mã tạo lúc chưa có mạng: gửi hộp đã khoá lên máy chủ khi kết nối được (không cần mật khẩu)
  async function syncPending() {
    if (!db || !db.recovery || db.recoveryCloud || !Cloud.active()) return;
    const box = localStorage.getItem(localBox());
    if (!box) return;
    try { await Cloud.recoverySet(alias, norm(db.recovery), box); db.recoveryCloud = true; saveDb(); } catch {}
  }
  // Lấy lại mật khẩu cũ từ mã khôi phục (dùng ở trang đăng nhập)
  async function passFromCode(name, code) {
    let box = null;
    try { const d = await Cloud.recoveryGet(name, norm(code)); box = d && d.box; } catch (e) { if (e.code !== "NETWORK") throw e; }
    const boxes = [box, localStorage.getItem("song.rec." + name)].filter(Boolean);
    for (const b of boxes) { try { return await unlock(code, b); } catch {} }
    return null;
  }
  async function changePassword(oldPass, newPass) {
    await writes;
    if (Cloud.active()) await Cloud.changeAuth(alias, newPass);
    salt = random(16);
    vaultKey = await derive(newPass, salt);
    if (db.recovery) {
      const box = await lock(db.recovery, newPass);
      try { localStorage.setItem(localBox(), box); } catch {}
      db.recoveryCloud = false;
      if (Cloud.active()) try { await Cloud.recoverySet(alias, norm(db.recovery), box); db.recoveryCloud = true; } catch {}
    }
    await saveDb();
    remember();
  }

  /* ---------- giao diện ---------- */
  function dialog(html, setup) {
    const d = document.createElement("dialog");
    d.className = "acct-dialog";
    d.innerHTML = `<form method="dialog" class="x"><button aria-label="Đóng">×</button></form>${html}`;
    document.body.appendChild(d);
    d.addEventListener("close", () => d.remove());
    setup && setup(d);
    d.showModal();
    return d;
  }
  function showCode(code, fresh) {
    dialog(`<small>MÃ KHÔI PHỤC</small><h2>🔑 Cất mã này ở nơi an toàn</h2>
      <p>Quên mật khẩu thì dùng mã này để đặt mật khẩu mới mà không mất dữ liệu. Ai có mã và tên đăng nhập của bạn đều vào được tài khoản, đừng gửi cho người khác.</p>
      <div class="rec-code" id="recCode">${esc(code)}</div>
      <div class="actions"><button type="button" data-a="copy">📋 Sao chép</button><button type="button" data-a="dl">⬇️ Tải tệp</button></div>
      ${fresh ? '<label class="consent"><input type="checkbox" id="recOk"> Tôi đã cất mã (chụp màn hình, ghi ra giấy hoặc lưu tệp)</label>' : ""}
      <button type="button" class="primary" data-a="done" ${fresh ? "disabled" : ""}>Xong</button>`, (d) => {
      d.querySelector("#recOk") && d.querySelector("#recOk").addEventListener("change", (e) => (d.querySelector('[data-a="done"]').disabled = !e.target.checked));
      d.addEventListener("click", async (e) => {
        const a = e.target.dataset && e.target.dataset.a;
        if (a === "copy") { try { await navigator.clipboard.writeText(code); e.target.textContent = "Đã chép ✓"; } catch { e.target.textContent = "Hãy chọn và chép tay"; } }
        if (a === "dl") downloadFile(`Song-ma-khoi-phuc-${alias}.txt`, `Sóng · Quỹ Đà Nẵng 2027\nTên đăng nhập: ${alias}\nMã khôi phục: ${code}\n\nQuên mật khẩu: ở trang đăng nhập chọn “Quên mật khẩu?”, nhập tên đăng nhập và mã này để đặt mật khẩu mới.\n`, "text/plain");
        if (a === "done") d.close();
      });
    });
  }
  // Hỏi mật khẩu hiện tại rồi làm tiếp
  function askPass(title, lead, then) {
    dialog(`<small>BẢO MẬT</small><h2>${title}</h2><p>${lead}</p>
      <form class="acct-form"><input type="password" id="acPass" placeholder="Mật khẩu hiện tại" autocomplete="current-password" required>
      <p class="acct-err" role="alert"></p><button class="primary">Tiếp tục</button></form>`, (d) => {
      const f = d.querySelector(".acct-form"), err = d.querySelector(".acct-err");
      f.onsubmit = async (e) => {
        e.preventDefault(); err.textContent = "Đang kiểm tra…";
        const p = d.querySelector("#acPass").value;
        try { await checkPass(p); } catch { err.textContent = "Mật khẩu chưa đúng."; return; }
        try { d.close(); await then(p); } catch (x) { alert(x.message || "Chưa làm được, thử lại nhé."); }
      };
    });
  }
  function changeDialog() {
    dialog(`<small>BẢO MẬT</small><h2>🔒 Đổi mật khẩu</h2>
      <form class="acct-form">
        <input type="password" id="acOld" placeholder="Mật khẩu hiện tại" autocomplete="current-password" required>
        <input type="password" id="acNew" placeholder="Mật khẩu mới (từ 8 ký tự)" autocomplete="new-password" required>
        <input type="password" id="acNew2" placeholder="Nhập lại mật khẩu mới" autocomplete="new-password" required>
        <p class="hint">Các máy khác đang ghi nhớ đăng nhập sẽ cần đăng nhập lại bằng mật khẩu mới.</p>
        <p class="acct-err" role="alert"></p><button class="primary">Đổi mật khẩu</button></form>`, (d) => {
      const f = d.querySelector(".acct-form"), err = d.querySelector(".acct-err");
      f.onsubmit = async (e) => {
        e.preventDefault();
        const o = d.querySelector("#acOld").value, n = d.querySelector("#acNew").value;
        if (n.length < 8) { err.textContent = "Mật khẩu mới cần ít nhất 8 ký tự."; return; }
        if (n !== d.querySelector("#acNew2").value) { err.textContent = "Hai mật khẩu mới chưa khớp."; return; }
        if (n === o) { err.textContent = "Mật khẩu mới phải khác mật khẩu cũ."; return; }
        err.textContent = "Đang kiểm tra…";
        try { await checkPass(o); } catch { err.textContent = "Mật khẩu hiện tại chưa đúng."; return; }
        err.textContent = "Đang đổi mật khẩu…";
        try { await changePassword(o, n); } catch (x) { err.textContent = x.code === "NETWORK" || x.code === "TOKEN" ? "Cần kết nối mạng để đổi mật khẩu, thử lại nhé." : "Chưa đổi được (" + (x.code || x.message) + ")."; return; }
        d.close();
        bot("🔒 Đã đổi mật khẩu. Lần sau đăng nhập trên máy khác hãy dùng mật khẩu mới nhé.");
        refreshPanels("profile");
      };
    });
  }
  function card() {
    if (!db) return "";
    const has = !!db.recovery;
    return `<div class="profile-card acct-card"><h3>🔐 Bảo mật tài khoản</h3>
      <p>${has ? "✅ Đã có <b>mã khôi phục</b>. Quên mật khẩu vẫn lấy lại được tài khoản." : "⚠️ Chưa có <b>mã khôi phục</b>. Quên mật khẩu là mất hồ sơ, hãy tạo ngay."}</p>
      <div class="actions">${has ? '<button data-acct="view">👁️ Xem mã khôi phục</button><button data-acct="new">🔄 Tạo mã mới</button>' : '<button data-acct="new" class="primary">🔑 Tạo mã khôi phục</button>'}<button data-acct="pw">🔒 Đổi mật khẩu</button></div></div>`;
  }
  function overviewCard() {
    if (!db || db.recovery) return "";
    return `<article class="notify-card"><small>Bảo mật</small><h3>🔑 Tạo mã khôi phục</h3><p>Phòng khi quên mật khẩu: có mã này thì đặt lại được mật khẩu mà không mất dữ liệu góp quỹ.</p><button data-acct="new">Tạo mã khôi phục</button></article>`;
  }
  function act(kind) {
    if (kind === "pw") return changeDialog();
    if (kind === "view") return askPass("👁️ Xem mã khôi phục", "Nhập mật khẩu để xem lại mã.", () => showCode(db.recovery, false));
    if (kind === "new") return askPass("🔑 " + (db.recovery ? "Tạo mã khôi phục mới" : "Tạo mã khôi phục"), db.recovery ? "Mã cũ sẽ hết dùng được." : "Nhập mật khẩu hiện tại để tạo mã.", async (p) => { const c = await setup(p); showCode(c, true); refreshPanels("profile", "overview"); });
  }
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-acct]"); if (b && U()) act(b.dataset.acct); });
  // Tài khoản mới tạo: tạo mã ngay và bắt cất mã
  async function afterCreate(pass) { try { const c = await setup(pass); showCode(c, true); } catch {} }
  return { card, overviewCard, afterCreate, passFromCode, changePassword, syncPending, norm };
})();
/* ---------- Trang Cài đặt: tài khoản, bảo mật, đăng nhập, thông báo, dữ liệu ---------- */
function renderSettings() {
  const box = $("#settingsBody");
  if (!box || !U()) return;
  const updateCard = $("#updateCard");
  const has = !!db.recovery, cloud = Cloud.active();
  const st = typeof Reminders !== "undefined" ? Reminders.state() : "unsupported";
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const notify = st === "granted" ? "✅ Đã bật. Sóng báo khi đến kỳ góp, trước kỳ 1 ngày và khi bạn đang chậm góp."
    : st === "denied" ? "⛔ Điện thoại đang chặn thông báo của Sóng. Vào Cài đặt của điện thoại → Thông báo để cho phép lại."
    : st === "needs-install" ? "Trên iPhone, cài Sóng lên màn hình chính rồi mở từ biểu tượng để nhận thông báo."
    : st === "unsupported" ? "Trình duyệt này chưa hỗ trợ thông báo. Dùng “Liên kết lịch” ở Tổng quan để điện thoại tự nhắc."
    : "Chưa bật. Bật để không quên kỳ góp quỹ.";
  box.innerHTML = `<div class="settings">
    <h2>⚙️ Cài đặt</h2>
    <section class="set-card"><h3>👤 Tài khoản</h3>
      <div class="set-row"><span>Tên đăng nhập</span><b>${esc(alias || "")}</b></div>
      <div class="set-row"><span>Đồng bộ</span><b>${cloud ? "☁️ Đăng nhập máy nào cũng được" : "⚠️ Chỉ lưu trên máy này"}</b></div>
    </section>
    <section class="set-card"><h3>🔐 Bảo mật</h3>
      <div class="set-row"><span>Mã khôi phục<small>${has ? "Dùng khi quên mật khẩu" : "Chưa có: quên mật khẩu là mất hồ sơ"}</small></span><b class="${has ? "ok" : "warn"}">${has ? "✅ Đã có" : "⚠️ Chưa có"}</b></div>
      <div class="set-actions">${has ? '<button data-acct="view">👁️ Xem mã</button><button data-acct="new">🔄 Tạo mã mới</button>' : '<button data-acct="new" class="primary">🔑 Tạo mã khôi phục</button>'}</div>
      <div class="set-row"><span>Mật khẩu<small>Các máy khác đang ghi nhớ sẽ phải đăng nhập lại</small></span></div>
      <div class="set-actions"><button data-acct="pw">🔒 Đổi mật khẩu</button></div>
    </section>
    <section class="set-card"><h3>📱 Đăng nhập trên máy này</h3>
      <label class="set-toggle"><span>Ghi nhớ đăng nhập<small>Thoát app hay tải lại trang vẫn vào thẳng. Máy dùng chung thì tắt đi.</small></span><input type="checkbox" id="setRemember" ${remembered ? "checked" : ""}></label>
      <div class="set-actions"><button id="setLogout">🚪 Đăng xuất</button></div>
    </section>
    <section class="set-card"><h3>🔔 Thông báo nhắc góp quỹ</h3>
      <p>${notify}</p>
      <div class="set-actions">${st === "default" ? '<button id="setNotify" class="primary">🔔 Bật thông báo</button>' : ""}${st === "needs-install" && window.SongInstall ? '<button id="setInstall">📲 Cài Sóng lên điện thoại</button>' : ""}</div>
    </section>
    ${!standalone && window.SongInstall && st !== "needs-install" ? `<section class="set-card"><h3>📲 Ứng dụng</h3><p>Cài Sóng lên màn hình chính để mở nhanh như một app.</p><div class="set-actions"><button id="setInstall">Cài Sóng lên điện thoại</button></div></section>` : ""}
    <section class="set-card"><h3>💾 Dữ liệu</h3>
      <div class="set-actions"><button id="setBackup">⬇️ Tải bản sao lưu mã hoá</button><button id="setDelete" class="danger">🗑️ Xoá hồ sơ khỏi máy này</button></div>
      <small class="hint">Xoá khỏi máy này không xoá tài khoản trên máy chủ: đăng nhập lại là có dữ liệu.</small>
    </section>
  </div>`;
  if (updateCard) box.querySelector(".settings h2").after(updateCard);
  const on = (id, f) => { const x = document.getElementById(id); if (x) x.onclick = f; };
  $("#setRemember").onchange = (e) => { remembered = e.target.checked; if (remembered) remember(); else forget(); };
  on("setLogout", () => { if (confirm("Đăng xuất khỏi máy này?")) logout(); });
  on("setNotify", async () => { await Reminders.enable(); renderSettings(); refreshPanels("overview"); });
  box.querySelectorAll("#setInstall").forEach((b) => (b.onclick = () => window.SongInstall && SongInstall()));
  on("setBackup", () => backup());
  on("setDelete", () => { if (confirm("Xoá hồ sơ và dữ liệu của tài khoản này khỏi trình duyệt này?")) logout(true); });
}
