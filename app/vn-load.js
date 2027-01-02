/* VNInfo: thông tin chi tiết của mọi nơi đến (mô tả, giá, lúc nên đi, ảnh). Dữ liệu nặng nên chỉ tải khi cần:
   vn-info.js (chữ, VN_INFO_ROWS) và vn-photos.js (ảnh, VN_PHOTOS). Mọi trang và AI đọc qua đây, không đọc thẳng hai tệp đó.
   Khóa của một mục: "<nơi>-s<thứ tự>" cho điểm chơi, "<nơi>-f<thứ tự>" cho món ăn, đúng thứ tự trong vn-data.js. Mã trong CATALOG là "vn-" + khóa. */
const VNInfo = (() => {
  const FILES = ["vn-info.js?v=3", "vn-photos.js?v=3"], places = new Map(), items = new Map();
  let wait = null, ok = false;
  const have = new Map(); // tệp đã tải xong thì không nạp lại khi thử lần hai
  const script = (src) => { if (!have.has(src)) have.set(src, new Promise((done, fail) => { const s = document.createElement("script"); s.src = src; s.onload = done; s.onerror = () => { s.remove(); have.delete(src); fail(Error(src)); }; document.head.append(s); })); return have.get(src); };
  // Giá: "free" miễn phí · "?" có phí nhưng chưa rõ · "20-40" nghìn đồng, ước tính · thêm " <url>" nếu đã tra ở nguồn đó
  function price(raw) {
    const [v, url = ""] = String(raw || "").trim().split(/\s+/), m = /^(\d+)(?:-(\d+))?$/.exec(v);
    if (v === "free") return { free: true, lo: 0, hi: 0, url };
    return m ? { free: false, lo: m[1] * 1000, hi: (m[2] || m[1]) * 1000, url } : { free: false, lo: null, hi: null, url: "" };
  }
  function parse(rows) {
    let id = "", s = 0, f = 0;
    for (const line of rows.trim().split("\n")) {
      const a = line.split("|").map((x) => x.trim());
      if (a[0][0] === "@") { id = a[0].slice(1); s = f = 0; places.set(id, { intro: a[1], around: a[2], gifts: a[3], note: a[4] }); }
      else if (a[0] === "s") items.set(`${id}-s${s++}`, { kind: a[1], price: price(a[2]), when: a[3], desc: a[4] });
      else if (a[0] === "f") items.set(`${id}-f${f++}`, { kind: "food", price: price(a[1]), when: "", desc: a[2] });
    }
  }
  // Bản tiếng Anh (vn-info-en.js, VN_INFO_EN_ROWS): chỉ có chữ, cùng thứ tự: @nơi|intro|around|gifts|note · s|when|desc · f|desc. Thiếu dòng nào thì dùng tiếng Việt dòng đó.
  const EN = "vn-info-en.js?v=3", enPlaces = new Map(), enItems = new Map(); let enWait = null;
  const english = () => typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi";
  function parseEn(rows) {
    let id = "", s = 0, f = 0;
    for (const line of rows.trim().split("\n")) {
      const a = line.split("|").map((x) => x.trim());
      if (a[0][0] === "@") { id = a[0].slice(1); s = f = 0; enPlaces.set(id, { intro: a[1], around: a[2], gifts: a[3], note: a[4] }); }
      else if (a[0] === "s") enItems.set(`${id}-s${s++}`, { when: a[1], desc: a[2] });
      else if (a[0] === "f") enItems.set(`${id}-f${f++}`, { desc: a[1] });
    }
  }
  const loadEn = () => english() ? enWait ||= script(EN).then(() => { parseEn(VN_INFO_EN_ROWS); document.dispatchEvent(new Event("song-info")); }).catch(() => { enWait = null; }) : null;
  if (typeof document !== "undefined") document.addEventListener?.("song-lang", () => { if (ok) loadEn(); });
  // lang: "en" khi chữ đã là tiếng Anh, để giao diện gắn đúng thuộc tính lang
  const localize = (base, en) => base && english() && en ? { ...base, ...Object.fromEntries(Object.entries(en).filter(([, v]) => v)), lang: "en" } : base ? { ...base, lang: "vi" } : null;
  const load = () => wait ||= Promise.all(FILES.map(script)).then(() => { parse(VN_INFO_ROWS); ok = true; loadEn(); document.dispatchEvent(new Event("song-info")); return true; }).catch(() => { wait = null; return false; });
  const key = (id) => String(id).replace(/^vn-/, "");
  // Ảnh Wikimedia Commons. about: ảnh không chụp đúng mục này mà chụp nơi gần đó hoặc món cùng loại; giao diện phải ghi rõ.
  const LICENSE = { s4: "CC BY-SA 4.0", s3: "CC BY-SA 3.0", s25: "CC BY-SA 2.5", s2: "CC BY-SA 2.0", b4: "CC BY 4.0", b3: "CC BY 3.0", b2: "CC BY 2.0", 0: "CC0", p: "Public domain", px: "Pexels" }, SIZES = [1280, 960, 500, 330, 250];
  function photo(id, width = 500) {
    const v = ok && VN_PHOTOS[key(id)]; if (v === undefined || v === false) return null;
    const [n, about = ""] = String(v).split("~"), [file, by, license, max] = VN_PHOTO_FILES[+n].split("|"), h = file.slice(0, 2), name = file.slice(2), e = encodeURIComponent(name);
    const w = SIZES.find((x) => x <= width && x < (+max || 1281)) || 250; // ảnh gốc nhỏ hơn cỡ cần thì lấy cỡ lớn nhất có thật
    if (license === "px") return { src: `${name}?auto=compress&cs=tinysrgb&w=${w}`, page: `https://www.pexels.com/photo/${/photos\/(\d+)/.exec(name)[1]}/`, by, license: LICENSE.px, about };
    const src = name.endsWith(".webp") ? `https://commons.wikimedia.org/wiki/Special:FilePath/${e}?width=${w}` : `https://upload.wikimedia.org/wikipedia/commons/thumb/${h[0]}/${h}/${e}/${w}px-${e}`;
    return { src, page: "https://commons.wikimedia.org/wiki/File:" + e, by, license: LICENSE[license], about };
  }
  // Giá người dùng vừa tra trên web và chọn dùng (price-look.js) thay cho giá ước tính
  const found = (id, it) => { const x = it && typeof SongPrice !== "undefined" && SongPrice.get(id); return x ? { ...it, price: { free: false, lo: x.lo, hi: x.hi, url: x.url, at: x.at } } : it; };
  // Trang có ảnh đúng nơi đó: chỉ dùng khi chưa có ảnh đúng
  const photoLink = (id) => { if (!ok || typeof VN_PHOTO_LINKS === "undefined") return ""; const x = photo(id, 250); return x && !x.about ? "" : VN_PHOTO_LINKS[key(id)] || ""; };
  return { load, get ready() { return ok; }, place: (id) => localize(places.get(id), enPlaces.get(id)), item: (id) => found(key(id), localize(items.get(key(id)), enItems.get(key(id)))), photo, photoLink, price, parse, parseEn };
})();
