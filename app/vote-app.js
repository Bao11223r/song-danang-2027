/* VoteApp: phần bình chọn nơi và ngày đi trong app, dành cho trưởng nhóm: tạo, gửi link, chốt, rồi mở chuyến và nhóm góp quỹ.
   Danh sách bình chọn đã tạo lưu ở U().polls ({code, name, at}). Bảng bình chọn ở vote.js, trang của khách ở vote.html. */
const VoteApp = (() => {
  const V = SongVote, E = VNEngine, L = (vi, e) => typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi" ? e : vi;
  const mine = () => U()?.polls || [], myName = () => String(P().name || Cloud.alias() || "Trưởng nhóm").slice(0, 30);
  let box = null, live = null;
  function card() {
    return `<section class="bc-card" data-no-i18n><div><b>${L("Nhóm chưa biết đi đâu, ngày nào?", "Group can't agree on where and when?")}</b><p>${L("Gửi một link, mọi người bấm chọn, bạn chốt. Bạn bè không cần tài khoản.", "Send one link, everyone votes, you decide. Friends don't need an account. (Vietnamese only for now)")}</p></div><button type="button" class="bc-btn" data-vote="new">${L("Tạo bình chọn", "Start a vote")}</button>${mine().slice(-3).reverse().map((p) => `<button type="button" class="bc-btn is-soft" data-vote="${V.safe(p.code)}">${L("Mở", "Open")} “${V.safe(p.name)}”</button>`).join("")}</section>`;
  }
  function shell() {
    if (!box) {
      box = Object.assign(document.createElement("dialog"), { id: "voteBox", className: "bc-box" }); box.setAttribute("data-no-i18n", ""); box.setAttribute("aria-label", "Bình chọn nơi và ngày đi");
      box.innerHTML = `<button type="button" class="bc-close" aria-label="Đóng">×</button><div class="bc"></div>`; document.body.append(box);
      box.querySelector(".bc-close").onclick = () => box.close();
      box.addEventListener("close", (e) => { if (e.target === box) { live?.stop(); live = null; box.querySelector(".bc").replaceWith(Object.assign(document.createElement("div"), { className: "bc" })); } });
    }
    live?.stop(); live = null; const el = Object.assign(document.createElement("div"), { className: "bc" }); box.querySelector(".bc").replaceWith(el);
    if (!box.open) box.showModal(); return el;
  }
  const empty = (el, text) => { el.innerHTML = `<div class="bc-empty"><p>${text}</p></div>`; };

  function open(code) {
    const el = shell(); if (!Cloud.active()) return empty(el, "Cần kết nối máy chủ để mở bình chọn. Bạn kiểm tra mạng rồi đăng nhập lại nhé.");
    live = V.board(el, { a: V.api(Cloud.db, code), uid: Cloud.uid(), name: myName(), owner: true, after: (p) => doneHtml(p), onGone: () => empty(el, "Không mở được bình chọn này. Có thể nó thuộc tài khoản khác.") });
    el.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-opentrip],[data-invite]"); if (!b) return;
      const api = V.api(Cloud.db, code), m = el.querySelector(".bc-msg"); b.disabled = true;
      try {
        const p = await api.poll();
        if ("invite" in b.dataset) { const url = joinUrl(p), text = `Nhóm đã chốt đi ${E.byId(p.place).name}, ${V.rangeText(p.start, p.end)}. Vào nhóm để lên kế hoạch và góp quỹ:`; try { if (navigator.share && matchMedia("(pointer:coarse)").matches) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); m.textContent = "Đã chép lời mời."; } } catch (x) { if (x?.name !== "AbortError") m.textContent = "Bạn chép link này gửi cho nhóm: " + url; } return; }
        const { code: group, warn } = await openTrip(p); await api.set({ group }); box.close(); switchTab("admin"); if (warn) bot(warn);
      } catch (x) { m.textContent = x.say || V.reason(x); } finally { b.disabled = false; }
    });
  }
  const joinUrl = (p) => new URL(`../?join=${p.group}&trip=${p.place}`, document.baseURI).href;
  const doneHtml = (p) => `<div class="bc-next">${p.group ? `<h2>Nhóm góp quỹ đã mở</h2><p>Ai mở lại link bình chọn cũng thấy nút vào nhóm.</p><button type="button" class="bc-btn is-main" data-invite>Gửi lời mời vào nhóm</button>` : `<h2>Tiếp theo: mở chuyến và góp quỹ</h2><p>App mở chuyến ${V.safe(E.byId(p.place)?.name || "")} đúng ngày đã chốt và tạo nhóm góp quỹ. Người trong link sẽ thấy nút vào nhóm.</p><button type="button" class="bc-btn is-main" data-opentrip>Mở chuyến và tạo nhóm</button>`}</div>${p.group ? "" : `<button type="button" class="bc-btn is-soft" data-act="reopen">Mở lại bình chọn</button>`}`;
  // Chốt xong: mở đúng chuyến, đặt đúng ngày, tạo nhóm. Chuyến này đã có nhóm của mình thì dùng luôn nhóm đó.
  async function openTrip(p) {
    const say = (text) => Object.assign(Error(text), { say: text });
    if (!E.byId(p.place)) throw say("Không nhận ra nơi đã chốt.");
    SongTrip.enter(p.place); const me = P(), was = [me.departDate, me.returnDate]; let warn = "";
    if (me.departDate !== p.start || me.returnDate !== p.end) {
      me.departDate = p.start; me.returnDate = p.end;
      if (!currentTrip().confirmed) { [me.departDate, me.returnDate] = was; for (const k of ["departDate", "returnDate"]) if (me[k] === undefined) delete me[k]; warn = `⚠️ Ngày ${V.rangeText(p.start, p.end)} chưa đủ giờ cho cả chặng đi và về, nên mình chưa đặt vào chuyến. Bạn chỉnh giờ hoặc phương tiện ở Tổng quan nhé.`; }
    }
    await saveDb(); SongVN.choose(p.place);
    const g = U().group; if (g && !g.leader) throw say(`Chuyến này bạn đang ở nhóm “${g.name}” do người khác tạo. Bạn rời nhóm đó ở mục Nhóm rồi thử lại.`);
    if (g) return { code: g.code, warn };
    try { return { code: await Team.create(p.name, null, "friends"), warn }; } catch { throw say("Đã mở chuyến nhưng chưa tạo được nhóm. Bạn kiểm tra mạng rồi bấm lại nhé."); }
  }

  /* ---------- tạo bình chọn ---------- */
  function start() {
    const el = shell(); if (!Cloud.active()) return empty(el, "Cần kết nối máy chủ để tạo bình chọn. Bạn kiểm tra mạng rồi đăng nhập lại nhé.");
    const places = new Map(), dates = []; // places: mã nơi → đang chọn hay chỉ mới gợi ý
    el.innerHTML = `<form class="bc-new"><header class="bc-head"><h1>Rủ nhóm chọn chuyến</h1><p>Bạn đưa ra vài nơi và vài khoảng ngày, cả nhóm bấm chọn.</p></header>
      <label>Tên chuyến<input name="title" maxlength="40" required placeholder="VD: Hè 2027 đi biển" autocomplete="off"></label>
      <div class="bc-two"><label>Đi từ<select name="from">${Object.keys(VN_ORIGINS).map((id) => `<option value="${id}">${V.safe(E.origin(id).name)}</option>`).join("")}</select></label><label>Mấy ngày<select name="days">${Array.from({ length: 10 }, (_, i) => `<option${i === 2 ? " selected" : ""}>${i + 1}</option>`).join("")}</select></label></div>
      <section><h2>Nơi muốn hỏi nhóm</h2><p class="bc-hint">Chọn 2–3 nơi là vừa. Gợi ý lấy từ ${VN_PLACES.length} nơi có sẵn, không tốn lượt AI.</p>
        <div class="bc-ask"><input name="ask" maxlength="120" aria-label="Thích đi kiểu gì" placeholder="VD: đi biển, yên tĩnh" autocomplete="off"><button type="button" class="bc-btn is-soft" data-do="ask">Gợi ý</button></div>
        <ul class="bc-list" data-places></ul><label>Hoặc tự chọn<select name="more"></select></label></section>
      <section><h2>Khoảng ngày có thể đi</h2><ul class="bc-list" data-dates></ul><div class="bc-two"><label>Ngày đi<input type="date" name="start" min="${V.today()}"></label><label>Ngày về<input type="date" name="end" min="${V.today()}"></label></div><button type="button" class="bc-btn is-soft" data-do="date">Thêm khoảng ngày</button></section>
      <p class="bc-msg" role="alert"></p><div class="bc-foot"><button class="bc-btn is-main">Tạo link bình chọn</button></div></form>`;
    const f = el.querySelector("form"), msg = (t) => { f.querySelector(".bc-msg").textContent = t; };
    if (E.origin(P().from)) f.from.value = P().from; const costs = new Map();
    async function draw() {
      const opt = { from: f.from.value, days: +f.days.value }, key = (id) => `${id}|${opt.from}|${opt.days}`;
      const paint = () => { f.querySelector("[data-places]").innerHTML = [...places].map(([id, on]) => { const p = E.byId(id), c = costs.get(key(id)); return `<li class="bc-row${on ? " is-on" : ""}"><button type="button" class="bc-pick" data-place="${id}" aria-pressed="${on}">${V.thumb(p)}<span class="bc-main"><b>${V.safe(p.name)}</b><small>${c ? "ước tính " + V.money(c) : "đang tính…"} · đẹp ${E.goodMonths(p)}</small></span><span class="bc-check" aria-hidden="true"></span></button></li>`; }).join(""); };
      f.more.innerHTML = `<option value="">Chọn trong ${VN_PLACES.length} nơi</option>` + V.placeList(new Set(places.keys()));
      f.querySelector("[data-dates]").innerHTML = dates.map(([a, b], i) => `<li class="bc-row is-on"><span class="bc-pick"><span class="bc-main"><b>${V.rangeText(a, b)}</b><small>${V.rangeNote(a, b)}</small></span></span><button type="button" class="bc-x" data-undate="${i}" aria-label="Bỏ ${V.rangeText(a, b)}">×</button></li>`).join("");
      paint(); await Promise.all([...places.keys()].filter((id) => !costs.has(key(id))).map(async (id) => costs.set(key(id), await V.cost(id, opt)))); if (f.isConnected) paint();
    }
    function ask() {
      const text = f.ask.value.trim(); if (!text) return msg("Bạn gõ kiểu đi mình thích trước nhé, ví dụ “đi biển”.");
      const q = E.parse(text); if (q.from) f.from.value = q.from; else q.from = f.from.value; if (q.days) f.days.value = Math.min(10, q.days); else q.days = +f.days.value;
      const r = E.find(q); if (r.type === "none") return msg("Mình chưa hiểu kiểu này. Bạn thử “biển”, “núi”, “yên tĩnh”, hoặc tự chọn bên dưới.");
      msg(""); for (const [id, on] of [...places]) if (!on) places.delete(id); for (const p of [r.place, ...r.alt]) if (!places.has(p.id)) places.set(p.id, false); draw();
    }
    f.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
      if (d.do === "ask") ask(); else if (d.place) { places.set(d.place, !places.get(d.place)); draw().then(() => f.querySelector(`[data-place="${d.place}"]`)?.focus({ preventScroll: true })); } else if (d.undate) { dates.splice(+d.undate, 1); draw(); }
      else if (d.do === "date") { const a = f.start.value, z = f.end.value, bad = V.rangeError(a, z) || (dates.some(([x, y]) => x === a && y === z) ? "Khoảng ngày này đã có rồi." : dates.length >= 6 ? "Tối đa 6 khoảng ngày để dễ chọn." : ""); if (bad) return msg(bad); msg(""); dates.push([a, z]); f.start.value = f.end.value = ""; draw(); }
    });
    f.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target === f.ask) { e.preventDefault(); ask(); } });
    f.addEventListener("change", (e) => {
      if (e.target === f.more && f.more.value) { places.set(f.more.value, true); draw(); } else if ([f.from, f.days].includes(e.target)) draw();
      if (e.target === f.start && f.start.value) { f.end.min = f.start.value; f.end.value = V.shift(f.start.value, +f.days.value - 1); }
    });
    f.addEventListener("submit", async (e) => {
      e.preventDefault(); const title = f.title.value.trim().replace(/\s+/g, " "), pick = [...places].filter(([, on]) => on).map(([id]) => id);
      if (f.start.value && f.end.value && !V.rangeError(f.start.value, f.end.value) && !dates.some(([x]) => x === f.start.value)) dates.push([f.start.value, f.end.value]); // chọn ngày rồi mà quên bấm Thêm
      if (!title) return msg("Bạn đặt tên chuyến nhé."); if (!pick.length) return msg("Bạn chọn ít nhất một nơi nhé."); if (pick.length > 6) return msg("Tối đa 6 nơi để nhóm dễ chọn."); if (!dates.length) return msg("Bạn thêm ít nhất một khoảng ngày nhé.");
      const b = f.querySelector(".is-main"); b.disabled = true; b.textContent = "Đang tạo link…"; msg("");
      try { const code = await V.create(Cloud.db, { uid: Cloud.uid(), name: myName(), title, from: f.from.value, days: +f.days.value, places: pick, dates }); U().polls = [...mine(), { code, name: title, at: Date.now() }].slice(-20); await saveDb(); open(code); refreshCards(); }
      catch (x) { b.disabled = false; b.textContent = "Tạo link bình chọn"; msg(V.reason(x)); draw(); }
    });
    draw(); f.title.focus();
  }
  const refreshCards = () => document.querySelectorAll(".bc-card").forEach((c) => { c.outerHTML = card(); });
  document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-vote]"); if (b && U()) b.dataset.vote === "new" ? start() : open(b.dataset.vote); });

  /* ---------- mở app từ nút "vào nhóm" của trang bình chọn: ?join=MÃ&trip=nơi ---------- */
  const q = new URLSearchParams(location.search); let want = /^[A-Z0-9]{6}$/.test(q.get("join") || "") ? { code: q.get("join"), trip: q.get("trip") } : null;
  if (want) {
    history.replaceState(null, "", location.pathname + location.hash);
    const field = $("#groupCodeIn"); field.value = want.code; document.querySelector('.auth-tab[data-mode="create"]').click();
    const enter0 = enterApp;
    enterApp = function () {
      enter0.apply(this, arguments); if (!want) return; const w = want; want = null;
      let fresh = false; try { fresh = sessionStorage.getItem("song.pendingGroup") === w.code; } catch {} if (fresh || U().group?.code === w.code) return; // tài khoản mới: teamcloud.js tự vào nhóm
      if (E.byId(w.trip) && P().trip !== w.trip) SongVN.choose(w.trip);
      switchTab("admin"); setTimeout(() => { const c = $("#joinCode"); if (c) c.value = w.code; }, 300);
    };
  }
  return { card, open, start };
})();
