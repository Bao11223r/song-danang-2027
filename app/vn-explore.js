/* SongExplore: mục Khám phá của mọi nơi ngoài Đà Nẵng. Bọc renderMenu (sau vn-trip.js); trang Đà Nẵng giữ nguyên.
   - Chữ, giá, loại điểm chơi lấy từ VNInfo; chưa tải, tải lỗi hoặc thiếu mục thì chỉ ẩn phần đó đi.
   - Khối đầu trang nằm trước ô tìm kiếm và chỉ vẽ lại khi nội dung đổi, nên bấm lọc không làm ảnh bìa nháy.
   - Mô tả có thể vẫn là tiếng Việt khi xem tiếng Anh: gắn lang theo trường lang của VNInfo. Chữ khung có hai thứ tiếng qua L(). data-keep để tên nơi khác trong mô tả không bị đổi. */
const SongExplore = (() => {
  const L = (vi, e) => typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi" ? e : vi;
  const KINDS = { bien: ["🏖️", "Biển", "Beaches"], nui: ["⛰️", "Núi", "Mountains"], thac: ["💦", "Thác", "Waterfalls"], ho: ["🛶", "Sông hồ", "Lakes & rivers"], hang: ["🦇", "Hang động", "Caves"], rung: ["🌳", "Rừng", "Forests"], ditich: ["🏯", "Di tích", "Historic sites"], tamlinh: ["🛕", "Đền chùa", "Temples"], baotang: ["🏛️", "Bảo tàng", "Museums"], lang: ["🏡", "Làng bản", "Villages"], pho: ["🏙️", "Phố xá", "City streets"], cho: ["🧺", "Chợ", "Markets"], vuichoi: ["🎡", "Vui chơi", "Fun"], checkin: ["📸", "Chụp ảnh", "Photo spots"] };
  const NOTE = 'data-no-i18n data-keep', VI = 'lang="vi"';
  const url = (u) => /^https?:\/\//.test(u || "") ? u : "";
  const num = (n) => L(currencyFormat.format(n), n.toLocaleString("en-US"));
  const money = (n) => L(num(n) + "đ", "₫" + num(n));
  const range = (a, b) => a === b ? money(a) : L(`${num(a)}–${num(b)}đ`, `₫${num(a)}–${num(b)}`);

  // Bốn kiểu giá: miễn phí · đã tra nguồn · ước tính · chưa rõ. Không bao giờ để số ước tính trông như giá thật.
  function price(key) {
    const it = VNInfo.item(key), x = it?.price, food = it ? it.kind === "food" : /-f\d+$/.test(key);
    if (!x) return { tone: "none", text: L("Chưa có giá", "No price yet"), note: "", url: "" };
    if (x.free) return { tone: "free", text: L("Miễn phí", "Free"), note: "", url: url(x.url) };
    if (x.lo === null) return { tone: "ask", text: food ? L("Chưa rõ giá", "Price unknown") : L("Có vé, chưa rõ giá", "Ticketed, price unknown"), note: "", url: "" };
    if (url(x.url)) return { tone: "real", text: range(x.lo, x.hi), note: "", url: url(x.url) };
    return { tone: "guess", text: L("khoảng ", "about ") + range(x.lo, x.hi), note: L("ước tính", "estimate"), url: "" };
  }
  const priceHtml = (key) => { const x = price(key); return `<b>${x.text}</b>${x.note ? ` <small>(${x.note})</small>` : ""}${x.url ? ` <a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${L("đã tra nguồn", "source checked")} ↗</a>` : ""}`; };
  const kind = (key) => KINDS[VNInfo.item(key)?.kind];
  const gifts = (p) => (VNInfo.place(p.id)?.gifts || "").split(/[,;]\s*/).map((x) => x.trim().replace(/\.$/, "")).filter(Boolean);
  const mapOf = (text) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(text);

  /* ---------- trạng thái ---------- */
  let free = false, sort = "", trip = "", failed = false, asking = false;
  function load() {
    if (VNInfo.ready || asking || failed) return; // hỏng thì chờ bấm Thử lại hoặc có mạng lại, không tự lặp
    asking = true; VNInfo.load().then((ok) => { asking = false; failed = !ok; if (!ok && U() && SongTrip.place()) refreshPanels("menu"); });
  }
  // menuFilter dùng chung với trang Đà Nẵng: "photo", "drink" do phần khác đặt được đổi sang nhóm có thật ở đây
  function current(list) {
    const has = (k) => list.some((x) => VNInfo.item(x.id)?.kind === k);
    if (["all", "place", "food", "stay"].includes(menuFilter)) return menuFilter;
    if (menuFilter === "photo") return has("checkin") ? "k-checkin" : "place";
    return menuFilter === "gift" || menuFilter.startsWith("k-") && has(menuFilter.slice(2)) ? menuFilter : "all";
  }

  /* ---------- đầu trang ---------- */
  function headNode() {
    let el = $("#vxHead");
    if (!el) { el = Object.assign(document.createElement("div"), { id: "vxHead", hidden: true }); el.setAttribute("data-no-i18n", ""); el.setAttribute("data-keep", ""); $("#menu .discovery-hero").before(el); }
    return el;
  }
  function head() {
    const el = headNode(), p = U() && SongTrip.place(); el.hidden = !p; if (!p) { el.replaceChildren(); el.dataset.sig = ""; return; }
    const i = VNInfo.place(p.id), pl = computePlan(U()), n = pl.trip.nights, day = Math.round((pl.foodTotal + pl.activityTotal) / (n + 1) / 1e4) * 1e4, room = n ? Math.round(pl.stayTotal / n / 1e4) * 1e4 : 0;
    const sig = [p.id, VNInfo.ready, i?.lang, day, room, L("vi", "en")].join(); if (el.dataset.sig === sig) return; el.dataset.sig = sig;
    const fact = (icon, label, text, lang = i?.lang) => text ? `<li><b><i aria-hidden="true">${icon}</i>${label}</b><span${lang ? ` lang="${lang}"` : ""}>${esc(text)}</span></li>` : "";
    const facts = [
      fact("📅", L("Mùa đẹp", "Best time"), up1(SongVN.goodMonths(p)), ""),
      fact("💰", L("Chi một ngày", "Cost per day"), L(`Ăn, vé, đi lại: khoảng ${money(day)}${room ? `. Chỗ ở: khoảng ${money(room)} một đêm` : ""} (ước tính cho một người)`, `Food, tickets, getting around: about ${money(day)}${room ? `. Stay: about ${money(room)} a night` : ""} (estimate per person)`), ""),
      fact("🛵", L("Đi lại tại chỗ", "Getting around"), i?.around), fact("⚠️", L("Lưu ý", "Good to know"), i?.note), fact("🎁", L("Quà mang về", "What to bring home"), i?.gifts),
    ].join("");
    const old = el.querySelector(`.vn-cover[data-vn-photo="${p.id}"]`); // giữ ảnh bìa đã tải
    el.innerHTML = `<div class="vn-cover" data-vn-photo="${p.id}" data-g="${p.guide}"><h2>${L("Khám phá", "Explore")} <span ${VI}>${p.name}</span></h2><a data-credit hidden target="_blank" rel="noopener noreferrer"></a></div>
      ${i?.intro ? `<p class="vx-intro" lang="${i.lang}">${esc(i.intro)}</p>` : ""}<ul class="vx-facts" tabindex="0" aria-label="${L("Thông tin nhanh", "Quick facts")}">${facts}</ul>`;
    if (old) { old.querySelector("h2").replaceWith(el.querySelector("h2")); el.querySelector(".vn-cover").replaceWith(old); } else SongVN.photo(p);
  }

  /* ---------- thẻ ---------- */
  const planned = (id) => U().plan?.[id] > 0;
  const planBtn = (id) => { const on = planned(id); return `<button type="button" class="vx-plan" data-vx-plan="${id}" aria-pressed="${on}">${on ? L("✓ Trong lịch", "✓ In plan") : L("+ Thêm vào lịch", "+ Add to plan")}</button>`; };
  function card(x) {
    const i = VNInfo.item(x.id), k = kind(x.id), food = x.cat === "food", pr = price(x.id), name = esc(x.name);
    return `<article id="discovery-${x.id}" class="menu-card vx-card${food ? " vx-food" : ""}">
      <div class="item-img" data-img="${x.id}"><span>${x.emoji}</span></div>
      <div class="menu-info" ${NOTE}>
        ${k ? `<p class="vx-kind">${k[0]} ${L(k[1], k[2])}</p>` : ""}<h4 ${VI}>${name}</h4>
        ${i?.desc ? `<p class="vx-desc" lang="${i.lang}">${esc(i.desc)}</p>` : ""}
        ${i?.when ? `<p class="vx-when"><b>🕒 ${L("Nên đi", "Go")}:</b> <span lang="${i.lang}">${esc(i.when)}</span></p>` : ""}
        ${VNInfo.ready || !asking ? `<p class="vx-price" data-tone="${pr.tone}">${priceHtml(x.id)}</p>` : `<p class="vx-price" data-tone="wait">${L("Đang tải giá…", "Loading price…")}</p>`}
        ${SongPrice.cardHtml(x.id)}
        ${VNInfo.photoLink(x.id) ? `<a class="vx-src" href="${esc(VNInfo.photoLink(x.id))}" target="_blank" rel="noopener noreferrer">📷 ${L("Xem ảnh tại nguồn", "See photos at source")}<span class="discovery-visually-hidden">: ${name}</span></a>` : ""}
      </div>
      <div class="vx-actions" ${NOTE}>${planBtn(x.id)}
        <button type="button" data-ask-place="${x.id}">${L("Hỏi", "Ask")} ${SongTrip.gname()}<span class="discovery-visually-hidden"> ${L("về", "about")} ${name}</span></button>
        ${food ? "" : `<a href="${esc(Discovery.mapUrl(x))}" target="_blank" rel="noopener noreferrer">${L("Bản đồ", "Map")} ↗<span class="discovery-visually-hidden"> ${name}</span></a>`}</div>
      <details class="vx-video"><summary>🎬 Video review</summary>${reviewRow(x.id)}</details>
    </article>`;
  }
  function giftHtml(p) {
    const list = gifts(p); if (!list.length) return "";
    return `<section class="vx-sec" ${NOTE}><h3>🎁 ${L("Quà mang về", "What to bring home")}</h3><div class="vx-gifts">${list.map((g) => `<a href="${esc(mapOf(`mua ${g} ở ${p.name}`))}" target="_blank" rel="noopener noreferrer"><span lang="${VNInfo.place(p.id).lang}">${esc(up1(g))}</span><small>${L("Tìm chỗ mua", "Find shops")} ↗</small></a>`).join("")}</div></section>`;
  }
  function filterHtml(list, now) {
    const count = {}; for (const x of list) { const k = VNInfo.item(x.id)?.kind; if (x.cat === "place" && KINDS[k]) count[k] = (count[k] || 0) + 1; }
    const sights = list.filter((x) => x.cat === "place").length, b = (id, text, n) => `<button type="button" class="filter${now === id ? " on" : ""}" aria-pressed="${now === id}" data-filter="${id}">${text}${n ? ` <small>${n}</small>` : ""}</button>`;
    return `<div class="filters vx-filters" role="group" aria-label="${L("Lọc theo loại", "Filter by type")}" ${NOTE}>${[b("all", L("Tất cả", "All")), b("place", "📍 " + L("Điểm chơi", "Sights"), sights), ...Object.keys(KINDS).filter((k) => count[k]).map((k) => b("k-" + k, `${KINDS[k][0]} ${L(KINDS[k][1], KINDS[k][2])}`, count[k])), b("food", "🍜 " + L("Đặc sản", "Local food"), list.length - sights), gifts(SongTrip.place()).length ? b("gift", "🎁 " + L("Quà", "Gifts")) : "", b("stay", "🏨 " + L("Khách sạn", "Hotels"))].join("")}</div>`;
  }
  const byPrice = (list) => {
    if (!sort) return list;
    const v = (x) => { const c = VNInfo.item(x.id)?.price; return c && c.lo !== null ? (c.lo + c.hi) / 2 : null; };
    return [...list].sort((a, b) => { const x = v(a), y = v(b); return x === null || y === null ? (x === null) - (y === null) : sort === "up" ? x - y : y - x; });
  };

  function render(p) {
    const box = $("#menuBody"), list = CATALOG, now = current(list), { active, matches } = Discovery.current(), isFree = (x) => VNInfo.item(x.id)?.price.free;
    const ok = (x) => matches(x) && (!free || isFree(x)) && (now === "all" || now === x.cat || now === "k-" + VNInfo.item(x.id)?.kind);
    const show = now === "gift" ? [] : byPrice(list.filter(ok)), sights = show.filter((x) => x.cat === "place"), foods = show.filter((x) => x.cat === "food"), nFree = list.filter(isFree).length, narrowed = active || free;
    const sec = (title, items, cls = "") => items.length ? `<section class="vx-sec"><h3 ${NOTE}>${title}</h3><div class="menu-grid ${cls}">${items.map(card).join("")}</div></section>` : "";
    const html = `${filterHtml(list, now)}
      ${VNInfo.ready && now !== "gift" ? `<div class="vx-tools" ${NOTE}>${nFree ? `<button type="button" data-vx-free aria-pressed="${free}"><i aria-hidden="true"></i>${L("Miễn phí", "Free")} <small>${nFree}</small></button>` : ""}<label><span>${L("Sắp theo", "Sort")}</span><select data-vx-sort>${[["", L("Gợi ý", "Suggested")], ["up", L("Giá thấp trước", "Lowest price")], ["down", L("Giá cao trước", "Highest price")]].map(([v, t]) => `<option value="${v}"${sort === v ? " selected" : ""}>${t}</option>`).join("")}</select></label></div>` : ""}
      ${failed && !VNInfo.ready ? `<div class="vx-note" role="status" ${NOTE}><p>${L("Chưa tải được mô tả và giá. Bạn kiểm tra mạng rồi thử lại nhé.", "Couldn't load descriptions and prices. Check your connection and try again.")}</p><button type="button" data-vx-retry>${L("Thử lại", "Try again")}</button></div>` : ""}
      ${narrowed && now !== "gift" ? `<div class="vx-note" role="status" ${NOTE}><p>${show.length ? L(`${show.length} mục phù hợp`, `${show.length} match${show.length > 1 ? "es" : ""}`) : L("Chưa có mục nào khớp.", "Nothing matches yet.")}</p><button type="button" data-vx-clear>${L("Bỏ lọc", "Clear")}</button></div>` : ""}
      ${sec("📍 " + L("Điểm chơi", "Sights"), sights)}${sec("🍜 " + L("Đặc sản nên thử", "Local food to try"), foods, "vx-foods")}
      ${!narrowed && ["all", "food", "gift"].includes(now) ? giftHtml(p) : ""}
      ${now === "all" && !narrowed ? `<section class="vx-sec hotel-entry" ${NOTE}><h3>🏨 ${L("Khách sạn", "Hotels")}</h3><button type="button" class="filter" data-filter="stay">${L(`Tìm khách sạn ở ${p.name}`, `Find hotels in ${p.name}`)}</button></section>` : ""}
      ${show.length && VNInfo.ready ? `<p class="note" ${NOTE}>${L("“Ước tính” là khoảng giá thường gặp, không phải giá niêm yết. Hãy xem lại giá trước khi đi.", "“Estimate” is a typical range, not a listed price. Check again before you go.")}</p>` : ""}`;
    replaceImageMarkup(box, html, true); hydrateImages(box);
  }

  const menu0 = renderMenu;
  renderMenu = function () {
    const p = U() && SongTrip.place(); head();
    if (!p) return menu0.apply(this, arguments);
    if (trip !== p.id) { trip = p.id; free = false; sort = ""; }
    load();
    const bar = $("#menuBody .filters"), x = bar?.scrollLeft || 0;
    if (menuFilter === "stay") { menu0.apply(this, arguments); const f = $("#menuBody .filters"); if (f) f.outerHTML = filterHtml(CATALOG, "stay"); } else render(p);
    const next = $("#menuBody .filters"); if (!next) return;
    next.scrollLeft = x; const on = next.querySelector(".on"); // giữ vị trí dải lọc, kéo nút đang chọn vào tầm nhìn
    if (on && (on.offsetLeft < next.scrollLeft || on.offsetLeft + on.offsetWidth > next.scrollLeft + next.clientWidth)) next.scrollLeft = on.offsetLeft - 16;
  };

  /* ---------- sự kiện ---------- */
  const again = (focus) => { refreshPanels("menu"); if (focus) $("#menuBody " + focus)?.focus({ preventScroll: true }); };
  const menu = $("#menu");
  menu.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b || !U() || !SongTrip.place()) return;
    if (b.dataset.filter) { const id = b.dataset.filter; queueMicrotask(() => $(`#menuBody .filters [data-filter="${id}"]`)?.focus({ preventScroll: true })); return; } // app-tabs.js đã vẽ lại, chỉ trả tiêu điểm
    if (b.dataset.vxPlan) { const id = b.dataset.vxPlan; (U().plan ||= {})[id] = planned(id) ? 0 : 1; saveDb(); b.outerHTML = planBtn(id); $(`[data-vx-plan="${id}"]`).focus({ preventScroll: true }); return refreshAll(); }
    if ("vxFree" in b.dataset) { free = !free; return again("[data-vx-free]"); }
    if ("vxClear" in b.dataset) { free = false; $("#discoveryQuery").value = ""; return again(".filters .on"); }
    if ("vxRetry" in b.dataset) { failed = false; load(); again(".filters .on"); }
  });
  menu.addEventListener("change", (e) => { if (e.target.matches("[data-vx-sort]")) { sort = e.target.value; again("[data-vx-sort]"); } });
  document.addEventListener("song-info", () => { failed = asking = false; if (U() && SongTrip.place()) refreshPanels("menu"); });
  document.addEventListener("song-lang", () => { for (const x of document.querySelectorAll("#menu [data-about]")) x.textContent = SongVN.aboutText(x.dataset.about); if (U() && SongTrip.place()) refreshPanels("menu"); });
  // Sửa chi phí, lịch ở mục khác: chỉ cập nhật con số đầu trang và nút lịch, không vẽ lại thẻ
  SongBus.on("data", () => { if (!U() || !SongTrip.place() || $("#vxHead")?.dataset.sig === undefined || $("#vxHead").hidden) return; head(); document.querySelectorAll("[data-vx-plan]").forEach((b) => { if ((b.getAttribute("aria-pressed") === "true") !== planned(b.dataset.vxPlan)) b.outerHTML = planBtn(b.dataset.vxPlan); }); });
  addEventListener("online", () => { if (failed) { failed = false; if (U() && SongTrip.place()) refreshPanels("menu"); } });
  headNode();
  return { KINDS, kind, price, priceHtml };
})();
