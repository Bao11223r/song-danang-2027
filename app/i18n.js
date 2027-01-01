/* SongI18n: giao diện đa ngôn ngữ, không cần sửa từng file giao diện.
   - Tiếng Việt là bản gốc trong mã nguồn. Ngôn ngữ khác được dịch ngay trên DOM: mỗi đoạn chữ được tra trong
     từ điển (i18n-<mã>.js), rồi tới các mẫu có số/tên, cuối cùng đổi cách viết tiền và ngày.
   - Đoạn chưa có bản dịch giữ nguyên tiếng Việt và được ghi vào SongI18n.missing() để bổ sung.
   - Không dịch tin người dùng gõ, tên người, ô nhập, hay vùng có [data-no-i18n].
   Thêm ngôn ngữ: tạo app/i18n-xx.js gọi SongI18n.add("xx", {...}) rồi thêm vào LANGS và sw.js. */
const SongI18n = (() => {
  const LANGS = { vi: "Tiếng Việt", en: "English" };
  const KEY = "song.lang";
  const packs = {}, miss = new Set();
  const done = new WeakMap();        // nút chữ → { src, out } để khôi phục bản gốc
  const attrs = new WeakMap();       // phần tử → { tên thuộc tính: { src, out } }
  const ATTR = ["placeholder", "aria-label", "title", "alt"];
  const SKIP = "script,style,textarea,[data-no-i18n],.msg.user .bubble,#aiReply,[contenteditable]";
  const VIET = /[àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]/i;
  let lang = detect(), observer = null;

  function detect() {
    try {
      const saved = localStorage.getItem(KEY);
      if (LANGS[saved]) return saved;
      // Người đã dùng Sóng từ trước, hoặc máy ở Việt Nam: giữ tiếng Việt
      if (Object.keys(localStorage).some((k) => k.startsWith("song.v1."))) return "vi";
      if ((navigator.languages || [navigator.language]).some((l) => /^vi\b/i.test(l))) return "vi";
      if (/Ho_Chi_Minh|Saigon/.test(Intl.DateTimeFormat().resolvedOptions().timeZone)) return "vi";
    } catch { return "vi"; }
    return "en";
  }

  /* ---------- dịch một đoạn chữ ---------- */
  function t(source) {
    const pack = packs[lang], raw = String(source ?? "");
    if (!pack || !raw.trim()) return raw;
    const lead = raw.match(/^\s*/)[0], tail = raw.match(/\s*$/)[0];
    const body = raw.trim().replace(/\s+/g, " ");
    const out = translate(pack, body);
    return (/^[.,!?;]/.test(out) ? "" : lead) + out + tail; // "Plan ." → "Plan."
  }
  function translate(pack, body) {
    const direct = pack.text[body];
    if (direct !== undefined) return direct;
    // Biểu tượng đứng đầu/cuối không cần nằm trong từ điển
    const head = /^[^\p{L}\p{N}“"(]*/u.exec(body)[0], rest = body.slice(head.length);
    const foot = /[^\p{L}\p{N})”"%?!.,:…]*$/u.exec(rest)[0], core = rest.slice(0, rest.length - foot.length);
    if (core && core !== body && pack.text[core] !== undefined) return head + pack.text[core] + foot;
    // Chữ không phải tiếng Việt (câu AI trả lời, tên riêng): để nguyên, trừ ô chỉ có số tiền hoặc ngày
    if (!VIET.test(body)) return /^[~\d.,k–→\-\/tr\s]+$/.test(body) ? pack.format(body) : pack.plain?.(body) ?? body;
    for (const [re, to] of pack.rules) {
      const hit = re.exec(body);
      if (hit) return pack.format(typeof to === "function" ? to(hit, (s) => translate(pack, s)) : body.replace(re, to));
    }
    const out = pack.format(body);
    if (VIET.test(out)) miss.add(body);
    return out;
  }

  /* ---------- áp lên trang ---------- */
  function textNode(node) {
    const old = done.get(node);
    if (!node.isConnected || old && node.data === old.out) return;
    if (node.parentElement?.closest(SKIP)) return;
    const src = node.data, out = packs[lang]?.context?.(node) ?? t(src);
    done.set(node, { src, out });
    if (out !== src) node.data = out;
  }
  function attributes(el) {
    if (el.closest("[data-no-i18n]")) return;
    for (const name of ATTR) {
      const src = el.getAttribute(name);
      if (!src) continue;
      const store = attrs.get(el) || {};
      if (store[name]?.out === src) continue;
      const out = t(src);
      store[name] = { src, out }; attrs.set(el, store);
      if (out !== src) el.setAttribute(name, out);
    }
  }
  function walk(root) {
    if (root.nodeType === 3) return textNode(root);
    if (root.nodeType !== 1) return;
    if (root.matches("script,style,[data-no-i18n]")) return;
    attributes(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    while (w.nextNode()) w.currentNode.nodeType === 3 ? textNode(w.currentNode) : attributes(w.currentNode);
  }
  function restore() {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const n = w.currentNode;
      if (n.nodeType === 3) { const o = done.get(n); if (o && n.data === o.out) n.data = o.src; done.delete(n); }
      else { const s = attrs.get(n); if (s) for (const k in s) if (n.getAttribute(k) === s[k].out) n.setAttribute(k, s[k].src); attrs.delete(n); }
    }
  }
  function apply() {
    document.documentElement.lang = lang;
    observer?.disconnect(); observer = null;
    restore();
    if (packs[lang]) {
      packs[lang].init?.();
      walk(document.body);
      observer = new MutationObserver((list) => {
        for (const r of list) {
          if (r.type === "characterData") textNode(r.target);
          else if (r.type === "attributes") attributes(r.target);
          else r.addedNodes.forEach(walk);
        }
      });
      observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
    }
    document.documentElement.classList.remove("i18n-wait");
    document.dispatchEvent(new CustomEvent("song-lang", { detail: lang }));
  }

  /* ---------- tải từ điển ---------- */
  const loading = {};
  function load(code) {
    if (code === "vi" || packs[code]) return Promise.resolve();
    return loading[code] ||= new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = `i18n-${code}.js?v=4`;
      s.onload = resolve;
      s.onerror = () => { delete loading[code]; s.remove(); reject(new Error("lang")); };
      document.head.appendChild(s);
    });
  }
  async function set(code) {
    if (!LANGS[code]) return lang;
    await load(code);
    lang = code;
    try { localStorage.setItem(KEY, code); } catch {}
    apply();
    return lang;
  }
  const add = (code, pack) => { packs[code] = { rules: [], format: (s) => s, ...pack }; };

  if (lang !== "vi") {
    // Che trang trong lúc tải từ điển để không nháy tiếng Việt; tối đa 1,5 giây
    document.documentElement.classList.add("i18n-wait");
    setTimeout(() => document.documentElement.classList.remove("i18n-wait"), 1500);
    load(lang).then(() => document.readyState === "loading" ? addEventListener("DOMContentLoaded", apply, { once: true }) : apply())
      .catch(() => { lang = "vi"; document.documentElement.classList.remove("i18n-wait"); });
  }
  const native = window.confirm.bind(window);
  window.confirm = (m) => native(t(m));
  return { LANGS, t, set, add, lang: () => lang, on: () => lang !== "vi" && !!packs[lang], missing: () => [...miss], pack: () => packs[lang] };
})();
