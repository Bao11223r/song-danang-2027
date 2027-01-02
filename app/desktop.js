/* Màn hình máy tính: tình hình chuyến đi ở thanh bên, cột thông tin cạnh trò chuyện, phím tắt. Kiểu dáng ở desktop.css.
   Chỉ vẽ khi màn hình đủ rộng; mọi số lấy từ computePlan nên luôn khớp các mục khác. */
(() => {
  const wide = matchMedia("(min-width:1000px)"), app = document.querySelector(".app");
  const L = (vi, en) => typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi" ? en : vi;
  const make = (tag, id, into, where = "append") => { const e = Object.assign(document.createElement(tag), { id }); e.setAttribute("data-no-i18n", ""); e.setAttribute("data-keep", ""); into[where](e); return e; };
  const foot = make("div", "deskFoot", app.querySelector(".tabs")), rail = make("aside", "deskRail", app); rail.setAttribute("aria-label", "Thông tin chuyến đi");
  let sig = "";

  function draw() {
    if (!wide.matches || !U()) return;
    const g = app.dataset.trip === "none" ? "all" : app.dataset.g || "song";
    const ready = P().trip && P().onboarded, pl = ready ? computePlan(U()) : null, got = ready ? paid(U()) : 0, pct = ready ? fundPercent(got, pl.fund) : 0, vn = SongTrip.place();
    const name = esc(SongTrip.name()), who = esc(SongTrip.gname()), when = P().departDate ? `${dateLabel(P().departDate)}${P().returnDate ? " → " + dateLabel(P().returnDate) : ""}` : "", left = when ? daysLeft() : 0;
    const cloud = document.getElementById("cloudStatus").textContent, now = [g, P().name, cloud, ready, pl?.fund, got, when, L("vi", "en"), P().trip, VNInfo.ready, app.querySelector(".tab.active")?.dataset.tab === "chat"].join(); if (now === sig) return; sig = now;
    const days = !when ? L("Chưa chọn ngày đi", "No dates chosen yet") : left > 0 ? L(`Còn ${left} ngày nữa`, `${left} day${left === 1 ? "" : "s"} to go`) : vietnamDay.format() === P().departDate ? L("Hôm nay lên đường!", "You leave today!") : L("Chuyến đã bắt đầu", "The trip has started");
    const bar = `<div class="dk-bar" role="img" aria-label="${pct}%"><i style="width:${pct}%"></i></div>`, money = ready ? `${fmt(got)} / ${fmt(pl.fund)} (${pct}%)` : "";
    foot.innerHTML = (ready ? `<div class="dk-trip"><p>${days}</p>${bar}<p>${money}</p></div>` : `<p>${L("Chọn một nơi để mình tính quỹ và lịch cho bạn.", "Pick a place and I'll plan your budget and days.")}</p>`)
      + `<button type="button" class="dk-me" data-dk="me"><i>${esc((P().name || "B").trim()[0].toUpperCase())}</i><span><b>${esc(P().name || L("Bạn", "You"))}</b><small>${esc(cloud.replace(/^[^\p{L}]+/u, "").split(",")[0] || L("Cài đặt", "Settings"))}</small></span><em>⚙️</em></button>`
      + `<p class="dk-keys"><kbd>Alt</kbd> + <kbd>1</kbd>–<kbd>7</kbd> ${L("đổi mục", "switch tabs")}<br><kbd>/</kbd> ${L("hỏi AI hoặc tìm", "ask or search")}</p>`;
    if (!ready) { rail.innerHTML = ""; return; }
    const top = vn ? vn.sights.map((n, i) => [`${vn.id}-s${i}`, n]).concat(vn.foods.map((n, i) => [`${vn.id}-f${i}`, n])).filter(([k]) => U().plan?.["vn-" + k] > 0).slice(0, 7) : [];
    const cost = (k) => { const p = VNInfo.item(k)?.price; return !p || p.lo === null ? L("chưa rõ", "unknown") : p.free ? L("miễn phí", "free") : (p.url ? "" : "~") + (p.lo === p.hi ? fmt(p.lo) : `${currencyFormat.format(p.lo)}–${fmt(p.hi)}`); };
    const asks = vn ? [L(`Mùa nào nên đi ${vn.name}?`, `When should I visit ${vn.name}?`), L("Gợi ý lịch hợp với mình", "Suggest an itinerary for me"), L("Món nào nên thử đầu tiên?", "What should I eat first?"), L("Có chỗ nào miễn phí không?", "Any free places?")]
      : [L("Đi đâu chơi?", "Where should we go?"), L("Ăn gì ngon?", "What should we eat?"), L("Chi phí", "Costs"), L("Tiến độ", "Progress")];
    rail.innerHTML = `<section class="dk-card" id="railFace"></section><section class="dk-card"><h3>🧭 ${name}</h3><p>${when ? `${when}<br>` : ""}${days}</p>${when ? "" : `<button type="button" data-dk="dates">📅 ${L("Chọn ngày đi", "Choose dates")}</button>`}</section>
      <section class="dk-card"><h3>💰 ${L("Quỹ một người", "Fund per person")}</h3>${bar}<p style="margin-top:8px">${money}</p><ul>${pl.lines.filter((x) => x.amount && x.key).map((x) => `<li><span>${{ go: L("Đi lại", "Transport"), stay: L("Chỗ ở", "Stay"), food: L("Ăn uống", "Food"), fun: L("Vé, tại chỗ", "Tickets, local") }[x.key] || ""}</span><span>${fmt(x.amount)}</span></li>`).join("")}</ul></section>
      ${top.length ? `<section class="dk-card"><h3>🎟️ ${L("Giá trong chuyến", "Prices on this trip")}</h3><ul>${top.map(([k, n]) => `<li><span>${esc(n)}</span><span>${cost(k)}</span></li>`).join("")}</ul></section>` : ""}
      <section class="dk-card"><h3>💬 ${L(`Hỏi ${who}`, `Ask ${who}`)}</h3><div class="dk-asks">${asks.map((t) => `<button type="button" data-dk-ask="${esc(t)}">${esc(t)}</button>`).join("")}</div></section>`;
    document.dispatchEvent(new Event("song-rail"));
  }
  foot.addEventListener("click", (e) => { if (e.target.closest("[data-dk=me]")) document.getElementById("btnLogout").click(); });
  new MutationObserver(() => soon()).observe(document.getElementById("cloudStatus"), { childList: true, characterData: true, subtree: true });
  rail.addEventListener("click", (e) => {
    const ask = e.target.closest("[data-dk-ask]")?.dataset.dkAsk;
    if (ask) { const i = document.getElementById("input"); i.value = ask; i.form.requestSubmit(); i.focus(); }
    else if (e.target.closest("[data-dk=dates]")) { switchTab("overview"); document.querySelector("#overview [name=departDate]")?.focus(); }
  });

  /* ---------- phím tắt ---------- */
  document.addEventListener("keydown", (e) => {
    if (!wide.matches || app.inert || !U() || document.querySelector("dialog[open]")) return;
    if (e.altKey && !e.ctrlKey && !e.metaKey && /^Digit[1-7]$/.test(e.code)) { const t = [...app.querySelectorAll(".tab:not([hidden])")].filter((x) => x.offsetParent)[+e.code.slice(5) - 1]; if (t) { e.preventDefault(); t.click(); t.focus(); } return; }
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input,textarea,select,[contenteditable]")) return;
    e.preventDefault(); const tab = app.querySelector(".tab.active")?.dataset.tab, box = tab === "menu" ? "#discoveryQuery" : tab === "journey" ? "#journey input" : "#input"; if (box === "#input" && tab !== "chat") switchTab("chat"); document.querySelector(box)?.focus();
  });

  const soon = (() => { let t = 0; return () => { clearTimeout(t); t = setTimeout(draw, 40); }; })();
  new MutationObserver(soon).observe(app, { attributes: true, attributeFilter: ["data-g", "data-trip", "inert"] });
  SongBus.on("data", soon); for (const x of ["song-info", "song-lang", "visibilitychange"]) document.addEventListener(x, soon); wide.addEventListener("change", soon);
  const tab0 = switchTab; switchTab = function (...a) { const r = tab0.apply(this, a); soon(); return r; };
  soon();
})();
