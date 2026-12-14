// Trang đăng nhập: hiệu ứng và trợ giúp nhập liệu. Logic mở/tạo hồ sơ vẫn nằm trong vault.js.
(() => {
  const $ = (s) => document.querySelector(s);
  const auth = $("#auth"), card = $(".auth-card"), form = $("#authForm");
  const alias = $("#alias"), pass = $("#password"), pass2 = $("#repeatPass");
  const btn = $("#openProfile"), err = $("#authError");
  const TEXT = {
    create: ["Tạo tài khoản 👋", "Chỉ cần tên đăng nhập và mật khẩu là bắt đầu cùng Sóng được rồi."],
    open: ["Chào mừng quay lại! 🌊", "Đăng nhập để xem quỹ đi Đà Nẵng của bạn."],
    restore: ["Đăng nhập trên máy mới 📦", "Chọn tệp sao lưu và nhập mật khẩu cũ để mang tài khoản sang máy này."],
    reset: ["Quên mật khẩu? 🔑", "Nhập tên đăng nhập và mã khôi phục (20 ký tự) để đặt mật khẩu mới. Dữ liệu góp quỹ vẫn còn nguyên."],
  };
  const mode = () => ["reset", "restore", "create", "open"].find((m) => document.querySelector(`.auth-tab[data-mode="${m}"]`).classList.contains("active")) || "open";

  // Đếm ngược tới ngày đi
  try {
    const days = Math.ceil((new Date(TRIP.departureDate + "T00:00:00") - new Date()) / 864e5);
    if (days > 0) $("#authCountdown").textContent = `⏳ Còn ${days} ngày nữa là đi biển`;
  } catch {}

  // Hồ sơ đã có trên máy
  let saved = [];
  try { saved = Object.keys(localStorage).filter((k) => k.startsWith("song.v1.")).map((k) => k.slice(8)).sort(); } catch {}
  const savedBox = $("#savedProfiles");
  if (saved.length) {
    savedBox.innerHTML = "<span>Tài khoản trên máy này:</span>";
    for (const name of saved.slice(0, 6)) {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = "🙋 " + name;
      b.onclick = () => { alias.value = name; alias.dispatchEvent(new Event("input")); pass.focus(); };
      savedBox.appendChild(b);
    }
  }

  // Đổi chế độ: chữ chào, thanh trượt, ô hiện/ẩn
  function sync() {
    const m = mode(), i = m === "create" ? 1 : 0;
    $(".tab-pill").style.transform = `translateX(${i * 100}%)`;
    document.querySelector('.auth-tab[data-mode="open"]').classList.toggle("active", m !== "create");
    $("#swapLine").innerHTML = m === "create"
      ? 'Đã có tài khoản? <button type="button" data-go="open">Đăng nhập</button>'
      : m === "open"
        ? 'Chưa có tài khoản? <button type="button" data-go="create">Tạo tài khoản</button><br>Quên mật khẩu? <button type="button" data-go="reset">Dùng mã khôi phục</button><br>Đổi máy mới? <button type="button" data-go="restore">Khôi phục từ tệp sao lưu</button>'
        : '<button type="button" data-go="open">← Quay lại đăng nhập</button>';
    const [t, l] = TEXT[m];
    $("#authTitle").textContent = t; $("#authLead").textContent = l;
    savedBox.hidden = m === "create" || !saved.length;
    document.querySelectorAll("[data-only-create]").forEach((el) => (el.hidden = m !== "create" && m !== "reset"));
    $("#password").nextElementSibling.textContent = m === "create" ? "Đặt mật khẩu (từ 8 ký tự)" : m === "reset" ? "Mật khẩu mới (từ 8 ký tự)" : "Mật khẩu";
    if (m === "reset") document.querySelectorAll('[data-only="create"]').forEach((el) => { if (el.querySelector("#repeatPass")) el.hidden = false; });
    if (m !== "create" && saved.length === 1 && !alias.value) { alias.value = saved[0]; alias.dispatchEvent(new Event("input")); }
    err.className = "auth-error";
    meter(); match();
  }
  document.querySelectorAll(".auth-tab").forEach((b) => b.addEventListener("click", () => { sync(); setTimeout(() => (mode() !== "create" && alias.value ? pass : alias).focus(), 50); }));
  $("#swapLine").addEventListener("click", (e) => { const go = e.target.dataset?.go; if (go) document.querySelector(`.auth-tab[data-mode="${go}"]`).click(); });

  // Tên hồ sơ: tự bỏ dấu, viết thường, bỏ khoảng trắng
  const clean = (v) => v.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/\s+/g, "").replace(/[^a-z0-9._-]/g, "").slice(0, 32);
  alias.addEventListener("input", () => {
    const c = clean(alias.value);
    if (c !== alias.value) { alias.value = c; }
    const hint = $("#aliasHint");
    if (!c) { hint.textContent = "Ví dụ: bao2027. Gõ có dấu cũng được, Sóng tự sửa."; hint.className = "hint"; }
    else if (c.length < 3) { hint.textContent = "Thêm vài ký tự nữa nha (ít nhất 3)."; hint.className = "hint"; }
    else if (mode() === "create" && saved.includes(c)) { hint.textContent = "Tên này đã có trên máy, bạn bấm Đăng nhập nhé."; hint.className = "hint"; }
    else { hint.textContent = "✓ Tên đăng nhập: " + c; hint.className = "hint ok"; }
  });

  // Hiện/ẩn mật khẩu
  document.querySelectorAll(".eye").forEach((b) => b.addEventListener("click", () => {
    const show = pass.type === "password";
    pass.type = pass2.type = show ? "text" : "password";
    b.textContent = show ? "🙈" : "👁️"; b.setAttribute("aria-label", show ? "Ẩn mật khẩu" : "Hiện mật khẩu");
  }));

  // Độ mạnh mật khẩu + khớp mật khẩu
  function meter() {
    const v = pass.value, bar = $("#pwMeter");
    let s = 0; if (v.length >= 8) s++; if (v.length >= 12) s++; if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++; if (/\d/.test(v)) s++; if (/[^A-Za-z0-9]/.test(v)) s++;
    bar.style.width = v ? Math.max(12, s * 20) + "%" : "0";
    bar.style.background = s <= 1 ? "#e5484d" : s <= 3 ? "#f0a92c" : "#12a46b";
  }
  function match() {
    const el = $("#pwMatch");
    if ((mode() !== "create" && mode() !== "reset") || !pass2.value) { el.textContent = ""; el.className = "match"; return; }
    const ok = pass2.value === pass.value;
    el.textContent = ok ? "✓ Khớp" : "Chưa khớp"; el.className = "match " + (ok ? "ok" : "bad");
  }
  pass.addEventListener("input", () => { meter(); match(); });
  pass2.addEventListener("input", match);
  [alias, pass, pass2].forEach((el) => el.addEventListener("input", () => { if (!err.textContent.startsWith("Đang")) err.textContent = ""; }));

  // Chọn tệp sao lưu (bấm hoặc kéo thả)
  const drop = $(".drop"), file = $("#backupFile");
  file.addEventListener("change", () => {
    const f = file.files[0];
    drop.classList.toggle("has", !!f);
    $("#backupName").textContent = f ? "✓ " + f.name : "Tệp .json bạn đã tải ở ⚙️ Cài đặt → Sao lưu";
  });
  ["dragenter", "dragover"].forEach((e) => drop.addEventListener(e, (ev) => { ev.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach((e) => drop.addEventListener(e, () => drop.classList.remove("over")));
  drop.addEventListener("drop", (ev) => {
    ev.preventDefault();
    if (ev.dataTransfer.files[0]) { file.files = ev.dataTransfer.files; file.dispatchEvent(new Event("change")); }
  });

  // Trạng thái nút + rung khi lỗi
  new MutationObserver(() => {
    const t = err.textContent.trim();
    const busy = t.startsWith("Đang");
    btn.classList.toggle("loading", busy);
    err.className = "auth-error" + (busy ? " busy" : "");
    if (t && !busy) { card.classList.remove("shake"); void card.offsetWidth; card.classList.add("shake"); }
  }).observe(err, { childList: true, characterData: true, subtree: true });

  // Hiệu ứng rời màn hình khi vào app
  new MutationObserver(() => {
    if (auth.hidden) { btn.classList.remove("loading"); err.textContent = ""; }
  }).observe(auth, { attributes: true, attributeFilter: ["hidden"] });

  sync();
})();
