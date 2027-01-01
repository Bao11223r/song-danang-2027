/* VNInfo: thông tin chi tiết của mọi nơi đến (mô tả, giá, lúc nên đi, ảnh). Dữ liệu nặng nên chỉ tải khi cần:
   vn-info.js (chữ, VN_INFO_ROWS) và vn-photos.js (ảnh, VN_PHOTOS). Mọi trang và AI đọc qua đây, không đọc thẳng hai tệp đó.
   Khóa của một mục: "<nơi>-s<thứ tự>" cho điểm chơi, "<nơi>-f<thứ tự>" cho món ăn, đúng thứ tự trong vn-data.js. Mã trong CATALOG là "vn-" + khóa. */
const VNInfo = (() => {
  const FILES = ["vn-info.js?v=1", "vn-photos.js?v=1"], places = new Map(), items = new Map();
  let wait = null, ok = false;
  const script = (src) => new Promise((done, fail) => { const s = document.createElement("script"); s.src = src; s.onload = done; s.onerror = () => { s.remove(); fail(Error(src)); }; document.head.append(s); });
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
  const load = () => wait ||= Promise.all(FILES.map(script)).then(() => { parse(VN_INFO_ROWS); ok = true; document.dispatchEvent(new Event("song-info")); return true; }).catch(() => { wait = null; return false; });
  const key = (id) => String(id).replace(/^vn-/, "");
  // Ảnh Wikimedia Commons: VN_PHOTOS[khóa] = [đường dẫn "a/ab/Ten.jpg", tác giả, giấy phép]; khóa "<nơi>" là ảnh bìa
  function photo(id, width = 500) {
    const x = ok && VN_PHOTOS[key(id)]; if (!x) return null;
    const file = x[0].split("/").pop(), e = encodeURIComponent(file), dir = x[0].slice(0, x[0].lastIndexOf("/"));
    return { src: `https://upload.wikimedia.org/wikipedia/commons/thumb/${dir}/${e}/${width}px-${e}`, page: "https://commons.wikimedia.org/wiki/File:" + e, by: x[1], license: x[2] };
  }
  return { load, get ready() { return ok; }, place: (id) => places.get(id) || null, item: (id) => items.get(key(id)) || null, photo, price, parse };
})();
