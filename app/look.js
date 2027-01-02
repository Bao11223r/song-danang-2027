/* Giao diện chung mọi cỡ màn hình: tiêu đề lớn từng mục, chuyến đang mở ở thanh bên, số liệu và việc tiếp theo ở Tổng quan, đội AI, mục lục của Nhóm.
   Nhân vật ở mỗi mục làm đúng việc của mục đó (ACTS). Kiểu dáng ở look.css, cử chỉ ở guide-act.js. Mọi số lấy từ computePlan, schedule và SongKit. */
const SongLook = (() => {
  const app = document.querySelector(".app"), hero = app.querySelector(".hero");
  const L = (vi, en) => typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi" ? en : vi;
  const put = (el, html) => { if (el && el.__h !== html) { el.__h = html; el.innerHTML = html; } }; // chỉ vẽ lại khi đổi, để cử chỉ không bị ngắt
  const make = (tag, id, into, where) => { const e = Object.assign(document.createElement(tag), { id }); e.setAttribute("data-no-i18n", ""); e.setAttribute("data-keep", ""); into[where](e); return e; };
  const head = make("div", "pageHead", hero, "append"), pick = make("button", "tripPick", app.querySelector(".nav-brand"), "after"); pick.type = "button";
  const guide = () => app.dataset.trip === "none" ? "song" : app.dataset.g || "song", act = (g, a, more) => GuideScene.actor(g, a, more);
  const ACTS = { chat: "talk", menu: "binoc", explore: "list", profile: "hi", admin: "flag", settings: "think" };
  const date = (d) => d.slice(8) + "/" + d.slice(5, 7), two = (n) => String(n).padStart(2, "0");

  function headers() {
    const g = guide(), tab = app.querySelector(".panel.active")?.id || "", name = SongTrip.name(), who = SongTrip.gname(), ready = P().trip && P().onboarded, days = ready ? computePlan(U()).days?.length : 0, team = typeof Team !== "undefined" && Team.mine?.();
    put(pick, `<span class="tp-pal">${act(g, "idle")}</span><span><small>${L("Chuyến đang mở", "Current trip")}</small><b>${esc(name)}</b></span><i aria-hidden="true">⌄</i>`);
    const T = {
      chat: [L(`Trợ lý ${who}`, `${who}, your guide`), L("Trò chuyện", "Chat"), L(`Hỏi về ${name}: chỗ ở, món ăn, lịch trình, chi phí.`, `Ask about ${name}: stays, food, plans, costs.`)],
      menu: [`${name} · ${L("điểm chơi và món ăn", "sights and food")}`, L("Khám phá", "Explore"), L(`Chọn nơi bạn thích, ${who} tự đưa vào lịch và tính tiền.`, `Pick what you like; ${who} plans and prices it.`)],
      explore: [P().departDate ? `${name} · ${date(P().departDate)}${P().returnDate ? " → " + date(P().returnDate) : ""}` : name, days ? L(`Kế hoạch ${days} ngày`, `${days}-day plan`) : L("Kế hoạch", "Plan"), ""],
      admin: [team ? L("Nhóm bạn", "Your group") + " · " + name : name, team ? L("Cả nhóm cùng đi", "Going together") : L("Đi cùng nhau", "Travel together"), ""],
      profile: [L("Tài khoản", "Account"), L("Hồ sơ", "Profile"), L("Thông tin của bạn và tiền đóng vào quỹ.", "Your details and fund breakdown.")],
      settings: [L("Tài khoản", "Account"), L("Cài đặt", "Settings"), ""],
    }[tab];
    if (app.dataset.tab !== tab) app.dataset.tab = tab; if (!T) return;
    put(head, `<div><small>${esc(T[0])}</small><strong>${esc(T[1])}</strong>${T[2] ? `<p>${esc(T[2])}</p>` : ""}</div><span class="ph-pal" data-pal="${tab}">${act(g, ACTS[tab], tab === "chat" ? ["talk", "think", "idle"] : undefined)}</span>`);
  }

  /* ---------- Tổng quan ---------- */
  function overview() {
    const box = document.getElementById("overview"), u = U(), card = box.querySelector(".fund-sea"); if (!card || !P().onboarded) return;
    const g = guide(), who = esc(SongTrip.gname()), name = esc(SongTrip.name()), pl = computePlan(u), dated = hasDates(u), left = dated ? daysLeft() : 0, kit = SongKit.progress(), done = P().kit?.done || {}, n = pl.days?.length;
    const copy = box.querySelector(".beach-hero .hero-copy"); let big = copy?.querySelector(".ov-name");
    if (copy && !big) { big = document.createElement("div"); big.className = "ov-name"; big.setAttribute("data-no-i18n", ""); big.setAttribute("data-keep", ""); copy.append(big); }
    put(big, `<strong>${name}</strong><p>${n ? L(`${who} đã xếp lịch ${n} ngày và tính giá từng mục cho bạn.`, `${who} planned ${n} day${n > 1 ? "s" : ""} and priced every item for you.`) : L(`${who} sẵn sàng lên lịch cùng bạn.`, `${who} is ready to plan with you.`)}</p>`);
    put(card.querySelector(".ov-days"), dated ? `<small>${L("Còn lại", "Time left")}</small><strong>${left} <i>${L("ngày", left === 1 ? "day" : "days")}</i></strong><p>${date(P().departDate)}${P().returnDate ? " → " + date(P().returnDate) : ""}</p>`
      : `<small>${L("Ngày đi", "Dates")}</small><strong class="is-text">${L("Chưa chọn", "Not set")}</strong><button type="button" data-look="dates">📅 ${L("Chọn ngày", "Choose")}</button>`);
    const on = Math.round(kit.done / Math.max(1, kit.all) * 5);
    put(card.querySelector(".ov-prep"), `<small>${L("Chuẩn bị", "Packing")}</small><strong>${kit.done}<i> / ${kit.all} ${L("việc", "items")}</i></strong><div class="ov-seg">${[0, 1, 2, 3, 4].map((i) => `<b${i < on ? ' class="on"' : ""}></b>`).join("")}</div>`);
    const jobs = SongKit.prepGroups().flatMap((x) => x.list).concat((P().kit?.own || []).map((x) => ({ k: x.id, t: x.t }))).filter((x) => !done[x.k]);
    if (!dated) jobs.unshift({ k: "", t: L("Chọn ngày đi và ngày về", "Choose your travel dates") });
    put(card.querySelector(".ov-next"), `<small>${L("Việc tiếp theo", "Up next")}</small><h3>${jobs.length ? L(`Còn ${jobs.length} việc nữa`, `${jobs.length} thing${jobs.length === 1 ? "" : "s"} to do`) : L("Xong hết rồi!", "All done!")}</h3>${jobs.slice(0, 3).map((x) => `<button type="button" ${x.k ? 'data-kit-open="prep"' : 'data-look="dates"'}><i></i>${esc(x.t)}<span>›</span></button>`).join("") || `<p>${L("Chỉ cần xách ba lô lên và đi thôi.", "Just grab your bag and go.")}</p>`}`);
    const row = schedule(u, pl).find((r) => !r.done), full = paid(u) >= pl.fund;
    put(card.querySelector(".ov-tip"), `<small>${full ? L(`${who} vui lắm`, `${who} is thrilled`) : L(`${who} nhắc bạn`, `${who}'s reminder`)}</small><h3>${full ? L("Đủ quỹ rồi! 🎉", "Fully funded! 🎉") : row ? L(`Kỳ góp ${two(row.date.getDate())}/${two(row.date.getMonth() + 1)}`, `Next saving ${row.date.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`) : L("Góp dần từ hôm nay", "Start saving today")}</h3><p>${full ? L("Giờ chỉ chờ ngày lên đường.", "Now just wait for the day.") : row ? L(`Góp ${fmt(row.amount)} kỳ này là kịp trước ngày đi.`, `Save ${fmt(row.amount)} this time to stay on track.`) : L("Chọn ngày đi để mình chia kỳ góp cho vừa sức.", "Pick your dates and I'll split the savings.")}</p>`);
    put(card.querySelector(".ov-pal"), act(g, full ? "dance" : "coin"));
    let squad = box.querySelector("#squad");
    if (!squad) { squad = make("div", "squad", box.querySelector(".board"), "append"); squad.setAttribute("role", "group"); }
    squad.setAttribute("aria-label", L("Đội AI", "AI guides"));
    put(squad, [["song", "Sóng", L("Biển, đảo", "Sea, islands")], ["may", "Mây", L("Núi", "Mountains")], ["pho", "Phố", L("Thành phố", "Cities")], ["den", "Đèn", L("Di sản", "Heritage")], ["sen", "Sen", L("Miền Tây", "Delta")], ["la", "Lá", L("Rừng, hang", "Jungle, caves")]]
      .map(([k, t, d]) => `<button type="button" data-squad="${k}"${k === g ? ' class="on"' : ""}>${act(k, k === g ? "hi" : "idle")}<span><b>${t}</b><small>${d}</small></span></button>`).join(""));
  }

  /* ---------- Trò chuyện: nghĩ khi đang chờ, nói khi trả lời ---------- */
  const face = () => put(document.getElementById("railFace"), `${act(guide(), "idle", ["idle", "talk", "think"])}<b>${esc(SongTrip.gname())}</b>`);
  let calm = 0;
  const mood = (a, ms) => { clearTimeout(calm); for (const e of document.querySelectorAll('#railFace .actor,[data-pal="chat"] .actor')) e.dataset.act = a; if (ms) calm = setTimeout(() => mood("idle"), ms); };
  new MutationObserver((list) => {
    if (document.querySelector("#chat .is-typing")) return mood("think");
    const last = list.flatMap((m) => [...m.addedNodes]).filter((n) => n.classList?.contains("msg")).pop(); last?.classList.contains("user") ? mood("think", 4000) : mood("talk", 3000);
  }).observe(msgs, { childList: true });

  /* ---------- Nhóm: mục lục cuộn tới từng phần ---------- */
  function teamNav() {
    const body = document.getElementById("adminBody"); let nav = document.getElementById("teamNav");
    const parts = [[".team-head", L("Quỹ", "Fund")], [".team-votes", L("Bình chọn", "Votes")], [".team-chat", L("Trò chuyện", "Chat")], [".team-tasks,.team-exp", L("Việc và chi", "Tasks & costs")], [".team-links", L("Album, link", "Album, links")]].filter(([s]) => body.querySelector(s));
    if (parts.length < 3) return nav?.remove();
    if (!nav) nav = make("nav", "teamNav", body, "before"); nav.setAttribute("aria-label", L("Các phần của nhóm", "Group sections"));
    put(nav, parts.map(([s, t], i) => `<button type="button" data-to="${s}"${i ? "" : ' aria-current="true"'}>${t}</button>`).join(""));
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest?.("#tripPick,[data-look=dates],[data-squad],#teamNav [data-to],.ph-pal,.ov-pal,#railFace"); if (!t) return;
    if (t.id === "tripPick") return document.getElementById("goAnywhere").click();
    if (t.dataset.look) { const f = document.querySelector("#overview [name=departDate]"); if (!f?.offsetParent) document.querySelector("#overview [data-toggle-trip-dates]")?.click(); f?.scrollIntoView({ block: "center", behavior: "smooth" }); return f?.focus({ preventScroll: true }); }
    if (t.dataset.squad) { switchTab("journey"); return setTimeout(() => document.querySelector(`.vn-guides [data-guide="${t.dataset.squad}"]`)?.click(), 60); }
    if (t.dataset.to) { for (const b of t.parentNode.children) b === t ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"); return document.getElementById("adminBody").querySelector(t.dataset.to)?.scrollIntoView({ behavior: "smooth", block: "start" }); }
    const a = t.querySelector(".actor"); if (!a || a.classList.contains("is-poked")) return; // chạm nhân vật: nhún một cái rồi làm tiếp
    a.classList.add("is-poked"); setTimeout(() => a.classList.remove("is-poked"), 1300);
  });
  document.getElementById("overview").addEventListener("scroll", (e) => app.toggleAttribute("data-scrolled", e.target.scrollTop > 90), { passive: true });

  const all = () => { if (!U()) return; headers(); ({ overview, admin: teamNav, chat: face })[app.dataset.tab]?.(); };
  let t = 0; const soon = () => { clearTimeout(t); t = setTimeout(all, 30); };
  const dash0 = renderDashboard; renderDashboard = function () { dash0.apply(this, arguments); if (U() && app.querySelector(".panel.active")?.id === "overview") overview(); else soon(); };
  const tab0 = switchTab; switchTab = function () { const r = tab0.apply(this, arguments); all(); return r; };
  let at = ""; // đổi chuyến: các mục trở về đầu trang
  new MutationObserver(() => { const now = U() ? P().trip : ""; if (now !== at) { at = now; for (const x of app.querySelectorAll(".panel:not(#chat)")) x.scrollTop = 0; } soon(); }).observe(app, { attributes: true, attributeFilter: ["data-g", "data-trip", "inert"] });
  new MutationObserver(soon).observe(document.getElementById("adminBody"), { childList: true });
  SongBus.on("data", soon); for (const x of ["song-info", "song-lang", "song-rail"]) document.addEventListener(x, soon);
  soon();
  return { refresh: all, mood };
})();
