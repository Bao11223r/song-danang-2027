/* Tùy chọn hiển thị của riêng máy này: ngôn ngữ và giao diện sáng/tối. Tải ngay sau i18n.js để không nháy màu. */
const SongPrefs = (() => {
  const KEY = "song.theme", media = matchMedia("(prefers-color-scheme: dark)");
  const THEMES = { auto: "Theo thiết bị", light: "Sáng", dark: "Tối" };
  let theme = "auto";
  try { const v = localStorage.getItem(KEY); if (THEMES[v]) theme = v; } catch {}
  function paint() {
    const dark = theme === "dark" || (theme === "auto" && media.matches);
    // Chỉ tải dark.css khi cần, để người dùng giao diện sáng không phải tải thêm
    if (dark && !document.getElementById("darkCss")) {
      const l = document.createElement("link");
      l.id = "darkCss"; l.rel = "stylesheet"; l.href = "dark.css?v=12";
      document.head.appendChild(l);
    }
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    if (document.documentElement.dataset.guide) guideCss();
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0b1d26" : "#07687a");
  }
  // Màu theo nhân vật: chỉ tải phần sáng hoặc tối đang dùng
  function guideCss() {
    const dark = document.documentElement.dataset.theme === "dark", id = dark ? "guideDarkCss" : "guideCss";
    if (!document.getElementById(id)) document.head.append(Object.assign(document.createElement("link"), { id, rel: "stylesheet", href: dark ? "guide-dark.css?v=9" : "guide.css?v=10" }));
  }
  paint();
  media.addEventListener("change", paint);
  function setTheme(v) {
    if (!THEMES[v]) return;
    theme = v; try { localStorage.setItem(KEY, v); } catch {}
    paint();
  }
  const seg = (name, list, now) => `<div class="seg" role="group" aria-label="${name}">${Object.entries(list).map(([k, v]) =>
    `<button type="button" data-${name === "Ngôn ngữ" ? "lang-to" : "theme-to"}="${k}" aria-pressed="${k === now}"${name === "Ngôn ngữ" ? " data-no-i18n lang=\"" + k + "\"" : ""}>${v}</button>`).join("")}</div>`;
  const card = () => `<section class="set-card" id="displayCard"><h3>🌐 Ngôn ngữ</h3>${seg("Ngôn ngữ", SongI18n.LANGS, SongI18n.lang())}<h3>🌗 Giao diện</h3>${seg("Giao diện", THEMES, theme)}</section>`;
  function refresh() {
    document.querySelectorAll("[data-lang-to]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.langTo === SongI18n.lang()));
    document.querySelectorAll("[data-theme-to]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.themeTo === theme));
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-lang-to],[data-theme-to]");
    if (!b) return;
    if (b.dataset.themeTo) { setTheme(b.dataset.themeTo); return refresh(); }
    b.disabled = true;
    SongI18n.set(b.dataset.langTo).catch(() => {}).finally(() => { b.disabled = false; refresh(); });
  });
  document.addEventListener("song-lang", refresh);
  document.addEventListener("DOMContentLoaded", () => {
    const slot = document.getElementById("authLang");
    if (slot) slot.innerHTML = seg("Ngôn ngữ", SongI18n.LANGS, SongI18n.lang());
  });
  return { guideCss, card, setTheme, theme: () => theme };
})();
