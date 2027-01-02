/* SongVote: cả nhóm bình chọn nơi đi và ngày đi. Dùng chung cho trang khách vào bằng link (vote.html) và cho trưởng nhóm trong app (vote-app.js).
   Firestore: polls/{mã} là cuộc bình chọn · people/{uid} là tên và phiếu của một người · options/{id} là một lựa chọn.
   Mã lựa chọn tự nói nội dung ("p-halong", "d-2027-06-11_2027-06-13") nên hai người cùng thêm một nơi thì vẫn chỉ có một dòng.
   Thêm loại mới (ví dụ món ăn): thêm vào KINDS ở đây và luật "kind", "id" trong firestore.rules. */
const SongVote = (() => {
  const E = VNEngine, DAY = 864e5, MAX = 12;
  const KINDS = {
    place: { title: "Đi đâu?", add: "+ Thêm nơi khác", read: (k) => { const p = E.byId(k); return p && { place: p.id, label: p.name }; } },
    date: { title: "Đi ngày nào?", add: "+ Thêm ngày khác", read: (k) => { const [start, end] = k.split("_"); return rangeError(start, end, "") ? null : { start, end, label: rangeText(start, end) }; } },
  };
  const safe = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // bỏ I, O, 0, 1 cho khỏi nhầm; đúng 32 ký tự nên chia dư không lệch
  const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => ABC[b % 32]).join("");
  const cleanCode = (s) => { const c = String(s || "").toUpperCase(); return /^[A-Z0-9]{12}$/.test(c) ? c : ""; };
  const link = (code) => new URL("vote.html?c=" + code, document.baseURI).href;

  /* ---------- ngày và tiền ---------- */
  const at = (iso) => /^\d{4}-\d{2}-\d{2}$/.test(iso || "") && !Number.isNaN(Date.parse(iso + "T00:00:00Z")) && new Date(iso + "T00:00:00Z").toISOString().slice(0, 10) === iso ? Date.parse(iso + "T00:00:00Z") : NaN;
  const shift = (iso, n) => new Date(at(iso) + n * DAY).toISOString().slice(0, 10);
  const today = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10); // giờ Việt Nam
  const length = (start, end) => Math.round((at(end) - at(start)) / DAY) + 1;
  function rangeError(start, end, now = today()) {
    if (Number.isNaN(at(start)) || Number.isNaN(at(end))) return "Bạn chọn đủ ngày đi và ngày về nhé.";
    if (end < start) return "Ngày về phải từ ngày đi trở đi.";
    if (now && start < now) return "Ngày đi đã qua, bạn chọn ngày khác nhé.";
    return length(start, end) > 30 ? "Chuyến đi dài tối đa 30 ngày." : "";
  }
  const week = (iso) => ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][new Date(at(iso)).getUTCDay()];
  const rangeText = (a, b) => { const [y1, m1, d1] = a.split("-").map(Number), [y2, m2, d2] = b.split("-").map(Number); return a === b ? `${d1}/${m1}/${y1}` : y1 !== y2 ? `${d1}/${m1}/${y1} – ${d2}/${m2}/${y2}` : m1 !== m2 ? `${d1}/${m1} – ${d2}/${m2}/${y2}` : `${d1}–${d2}/${m2}/${y2}`; };
  const rangeNote = (a, b) => { const n = length(a, b); return n === 1 ? `1 ngày, ${week(a)}` : `${n} ngày, ${week(a)} đến ${week(b)}`; };
  const money = (n) => `~${(Math.round(n / 1e5) / 10).toLocaleString("vi-VN")} triệu/người`;
  // Mọi người thấy cùng một số: chi phí được tính một lần lúc thêm nơi rồi lưu kèm lựa chọn
  async function cost(placeId, { from, days }) {
    if (typeof VNInfo !== "undefined" && await VNInfo.load()) E.remember();
    return E.cost(E.byId(placeId), { from: from || null, days }).total;
  }

  /* ---------- đọc phiếu ---------- */
  const picksOf = (p) => { try { const a = JSON.parse(p.picks); return Array.isArray(a) ? a.filter((x) => typeof x === "string") : []; } catch { return []; } };
  function option(d) {
    const kind = { p: "place", d: "date" }[d.id[0]], v = d.id[1] === "-" && kind === d.kind && KINDS[kind].read(d.id.slice(2));
    return v ? { id: d.id, kind, by: d.by, byName: d.byName, cost: d.cost || 0, at: d.at || 0, ...v } : null;
  }
  function tally(options, people) {
    const list = options.map(option).filter(Boolean).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)), live = new Set(list.map((o) => o.id));
    const votes = people.map((p) => ({ id: p.id, name: p.name, up: p.up || 0, picks: new Set(picksOf(p).filter((x) => live.has(x))) })).sort((a, b) => a.name.localeCompare(b.name, "vi"));
    for (const o of list) o.who = votes.filter((v) => v.picks.has(o.id)).map(({ id, name }) => ({ id, name }));
    const out = { people: votes };
    for (const k of Object.keys(KINDS)) { const a = list.filter((o) => o.kind === k), top = Math.max(0, ...a.map((o) => o.who.length)); for (const o of a) o.top = top > 1 && o.who.length === top; out[k] = a; }
    // Chọn đủ cả nơi lẫn ngày mới tính là xong
    const did = (v, k) => out[k].some((o) => v.picks.has(o.id));
    out.waiting = votes.filter((v) => !Object.keys(KINDS).every((k) => !out[k].length || did(v, k)));
    return out;
  }
  const best = (list) => list.reduce((a, o) => !a || o.who.length > a.who.length ? o : a, null);

  /* ---------- máy chủ: db là Cloud.db ---------- */
  function api(db, code) {
    const root = "polls/" + code, person = (uid) => `${root}/people/${uid}`;
    return {
      code,
      poll: () => db.get(root),
      async all() { const [people, options] = await Promise.all([db.list(root + "/people", "pageSize=200"), db.list(root + "/options", "pageSize=100")]); return { people, options }; },
      me: (uid) => db.get(person(uid)),
      join: (uid, name) => db.set(person(uid), { name, picks: "[]", up: Date.now() }, { mustNotExist: true }),
      vote: async (uid, picks) => { if (!await db.set(person(uid), { picks: JSON.stringify(picks), up: Date.now() }, { mask: ["picks", "up"], mustExist: true })) throw Object.assign(Error(), { code: "PERMISSION_DENIED" }); },
      add: (id, o) => db.set(`${root}/options/${id}`, o, { mustNotExist: true }).catch((e) => { if (!/ALREADY_EXISTS|FAILED_PRECONDITION|HTTP_409/.test(e.code || "")) throw e; }), // người khác vừa thêm đúng nơi này
      dropOption: (id) => db.del(`${root}/options/${id}`),
      dropPerson: (uid) => db.del(person(uid)),
      set: (o) => db.set(root, o, { mask: Object.keys(o), mustExist: true }),
    };
  }
  async function create(db, { uid, name, title, from, days, places, dates }) {
    for (let i = 0; i < 4; i++) {
      const code = newCode(), a = api(db, code), now = Date.now();
      try { await db.set("polls/" + code, { ownerUid: uid, ownerName: name, name: title, from, days, status: "open", locked: false, place: "", start: "", end: "", group: "", createdAt: now }, { mustNotExist: true }); }
      catch (e) { if (/ALREADY_EXISTS|FAILED_PRECONDITION|HTTP_409/.test(e.code || "")) continue; throw e; }
      await a.join(uid, name);
      const all = [...await Promise.all(places.map(async (p) => [`p-${p}`, "place", await cost(p, { from, days })])), ...dates.map(([x, y]) => [`d-${x}_${y}`, "date", 0])];
      await Promise.all(all.map(([id, kind, c], n) => a.add(id, { kind, by: uid, byName: name, cost: c, at: now + n })));
      await a.vote(uid, all.map(([id]) => id)); // trưởng nhóm đưa ra thì coi như đồng ý, bỏ chọn được
      return code;
    }
    throw Error("NETWORK");
  }
  const reason = (e) => /NETWORK|HTTP_5|UNAVAILABLE/.test(e?.code || e?.message || "") ? "Mạng đang chập chờn, bạn thử lại nhé." : /ADMIN_ONLY|OPERATION_NOT_ALLOWED/.test(e?.code || "") ? "Link bình chọn chưa được bật trên máy chủ. Bạn báo trưởng nhóm giúp nhé." : /PERMISSION_DENIED|HTTP_403/.test(e?.code || "") ? "Bình chọn vừa thay đổi. Mình đang tải lại." : "Chưa làm được, bạn thử lại nhé.";

  /* ---------- hình ---------- */
  function thumb(p) { const x = typeof VNInfo !== "undefined" && VNInfo.photo(p.id, 250); return `<span class="bc-pic" data-g="${p.guide}">${vnKindArt(p.guide, 34)}${x ? `<img src="${safe(x.src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ""}</span>`; }
  const credits = (list) => { const a = typeof VNInfo === "undefined" ? [] : list.map((o) => [o.label, VNInfo.photo(o.place, 250)]).filter(([, x]) => x); return a.length ? `<details class="bc-credit"><summary>Nguồn ảnh</summary>${a.map(([n, x]) => `<a href="${safe(x.page)}" target="_blank" rel="noopener noreferrer">${safe(n)}: ${safe([x.about, x.by, x.license].filter(Boolean).join(" · "))}</a>`).join("")}</details>` : ""; };
  document.addEventListener("error", (e) => { if (e.target.matches?.(".bc-pic img")) e.target.remove(); }, true); // ảnh hỏng thì còn hình vẽ phía sau
  const placeList = (skip) => VN_PLACES.filter((p) => !skip.has(p.id)).sort((a, b) => a.name.localeCompare(b.name, "vi")).map((p) => `<option value="${p.id}">${safe(p.name)}</option>`).join("");

  /* ---------- bảng bình chọn ----------
     el: khung chứa · a: api(...) · uid, name: người đang xem · owner: trong app và là trưởng nhóm
     onGone: bị xóa khỏi bình chọn · onDone(poll): chữ và nút sau khi chốt · onTrip(poll): trưởng nhóm mở chuyến */
  function board(el, { a, uid, name, owner = false, onGone, after }) {
    let poll = null, t = null, mine = new Set(), saving = null, dirty = false, timer = 0, idle = Date.now(), dead = false, view = "", closing = false;
    const $ = (s) => el.querySelector(s);
    const say = (text, bad = false) => { const m = $(".bc-msg"); if (m) { m.textContent = text; m.classList.toggle("is-bad", bad); } };
    const fail = (e) => { say(reason(e), true); return load(); };
    // Chỉ vẽ lại phần có đổi, để ô đang nhập và vị trí cuộn không bị mất
    const put = (s, html) => { const box = $(s); if (!box || box.__html === html) return; const key = box.contains(document.activeElement) && document.activeElement.dataset.key; box.innerHTML = box.__html = html; if (key) box.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true }); };

    const names = (o) => o.who.length ? `<span class="bc-who">${o.who.map((w) => `<i${w.id === uid ? ' class="is-me"' : ""}>${safe(w.id === uid ? "Bạn" : w.name)}</i>`).join("")}</span>` : `<span class="bc-none">Chưa ai chọn</span>`;
    function row(o) {
      const on = mine.has(o.id), p = o.place && E.byId(o.place), sub = p ? `${o.cost ? money(o.cost) : "Chưa có chi phí"} · đẹp ${E.goodMonths(p)}` : rangeNote(o.start, o.end);
      const can = owner || o.by === uid;
      return `<li class="bc-row${on ? " is-on" : ""}"><button type="button" class="bc-pick" data-key="${o.id}" data-pick="${o.id}" aria-pressed="${on}">${p ? thumb(p) : ""}<span class="bc-main"><b>${safe(o.label)}${o.top ? ` <em>${o.who.length} phiếu, nhiều nhất</em>` : ""}</b><small>${safe(sub)}</small>${names(o)}</span><span class="bc-check" aria-hidden="true"></span></button>${can ? `<button type="button" class="bc-x" data-drop="${o.id}" aria-label="Bỏ lựa chọn ${safe(o.label)}">×</button>` : ""}</li>`;
    }
    // Phiếu của mình hiện ngay khi bấm, không đợi máy chủ
    function recount() { const me = t.raw.people.find((p) => p.id === uid); if (me) me.picks = JSON.stringify([...mine]); t = { ...tally(t.raw.options, t.raw.people), raw: t.raw }; }
    function status() {
      const n = t.people.length, w = t.waiting;
      if (n < 2) return owner ? "Chưa có ai vào. Bạn gửi link cho nhóm nhé." : "Bạn là người đầu tiên vào đây.";
      return w.length ? `${n - w.length}/${n} người đã chọn xong. Còn thiếu: ${w.map((x) => x.id === uid ? "bạn" : x.name).join(", ")}.` : `Cả ${n} người đã chọn xong.`;
    }
    const frame = () => `<header class="bc-head"><h1>${safe(poll.name)}</h1><p>${owner ? "Bạn là trưởng nhóm" : `${safe(poll.ownerName)} rủ bạn chọn cùng`}. Chọn được nhiều nơi, nhiều ngày.</p></header>
      ${owner ? `<div class="bc-share"><button type="button" class="bc-btn" data-act="share">Gửi link cho nhóm</button><label class="bc-lock"><input type="checkbox" data-act="lock"> Khóa link, không nhận thêm người</label></div>` : ""}
      <p class="bc-status" role="status"></p><p class="bc-msg" role="alert"></p>
      <section><h2>${KINDS.place.title}</h2><p class="bc-hint">Chi phí <b>ước tính</b> cho ${poll.days} ngày${E.origin(poll.from) ? `, đi từ ${safe(E.origin(poll.from).name)}` : ", chưa gồm đường đi"}.</p><ul class="bc-list" data-list="place"></ul>
        <details class="bc-add"><summary>${KINDS.place.add}</summary><form data-form="place"><label>Nơi muốn đi<select name="place" required></select></label><button class="bc-btn is-soft">Thêm nơi này</button></form></details></section>
      <section><h2>${KINDS.date.title}</h2><p class="bc-hint">Bấm mọi khoảng ngày bạn đi được.</p><ul class="bc-list" data-list="date"></ul>
        <details class="bc-add"><summary>${KINDS.date.add}</summary><form data-form="date"><label>Ngày đi<input type="date" name="start" min="${today()}" required></label><label>Ngày về<input type="date" name="end" min="${today()}" required></label><button class="bc-btn is-soft">Thêm ngày này</button></form></details></section>
      <section class="bc-people"><h2>Ai đang ở đây</h2><ul></ul></section>
      ${owner ? `<div class="bc-foot"><button type="button" class="bc-btn is-main" data-act="close">Chốt chuyến</button></div>` : ""}<div class="bc-src"></div>`;
    function draw() {
      const next = poll.status; el.dataset.view = next;
      if (next !== view) { view = next; closing = false; el.innerHTML = next === "done" ? `<div class="bc-done"></div><p class="bc-msg" role="alert"></p>` : frame(); el.scrollTop = 0; }
      if (next === "done") return put(".bc-done", doneHtml());
      put(".bc-status", safe(status()));
      for (const k of Object.keys(KINDS)) put(`[data-list="${k}"]`, t[k].map(row).join("") || `<li class="bc-none">Chưa có lựa chọn nào. Bạn thêm giúp nhé.</li>`);
      const sel = $('[data-form="place"] select'), keep = sel.value; put('[data-form="place"] select', `<option value="">Chọn một nơi</option>` + placeList(new Set(t.place.map((o) => o.place)))); sel.value = keep; if (sel.selectedIndex < 0) sel.value = "";
      put(".bc-people ul", t.people.map((p) => `<li><span>${safe(p.name)}${p.id === uid ? " (bạn)" : ""}${p.id === poll.ownerUid ? " · trưởng nhóm" : ""}</span><small>${t.waiting.some((w) => w.id === p.id) ? "chưa chọn xong" : "đã chọn"}</small>${owner && p.id !== uid ? `<button type="button" class="bc-x" data-kick="${safe(p.id)}" aria-label="Xóa ${safe(p.name)} khỏi bình chọn">×</button>` : ""}</li>`).join(""));
      put(".bc-src", credits(t.place));
      const lock = $('[data-act="lock"]'); if (lock) lock.checked = poll.locked;
    }
    function doneHtml() {
      const p = E.byId(poll.place), ok = !rangeError(poll.start, poll.end, ""), c = t?.place.find((o) => o.place === poll.place)?.cost;
      return `<p class="bc-kicker">Cả nhóm đã chốt</p><h1>${safe(p?.name || "")}</h1>${ok ? `<p class="bc-when">${rangeText(poll.start, poll.end)}</p><p class="bc-hint">${rangeNote(poll.start, poll.end)}${c ? ` · ước tính ${money(c)}` : ""}</p>` : ""}${after(poll)}`;
    }

    async function load() {
      if (dead) return;
      try {
        const p = await a.poll(); if (dead) return;
        if (!p) { stop(); return onGone("missing"); }
        let raw = null;
        try { raw = await a.all(); } catch (e) { if (!/PERMISSION_DENIED|HTTP_403/.test(e.code || "")) throw e; }
        if (dead) return;
        if (!raw && p.status !== "done") { stop(); return onGone("removed"); }
        if (raw) {
          const me = raw.people.find((x) => x.id === uid); if (!me && p.status !== "done") { stop(); return onGone("removed"); }
          if (me && !dirty && !saving) mine = new Set(picksOf(me));
          t = { ...tally(raw.options, raw.people), raw }; recount();
        }
        poll = p; draw();
      } catch (e) { if (dead) return; if (view) say(reason(e), true); else { el.innerHTML = `<div class="bc-empty"><p>${reason(e)}</p><button type="button" class="bc-btn" data-act="retry">Thử lại</button></div>`; } }
    }
    // Bấm liên tiếp thì chỉ gửi bản cuối
    async function save() {
      dirty = true; if (saving) return;
      saving = (async () => { while (dirty) { dirty = false; await a.vote(uid, [...mine]); } })();
      try { await saving; say(""); saving = null; } catch (e) { saving = null; dirty = false; await fail(e); }
    }
    async function add(kind, key) {
      if (t[kind].length >= MAX) return say(`Mỗi phần chỉ nên có tối đa ${MAX} lựa chọn.`, true);
      const id = `${kind[0]}-${key}`;
      if (!t[kind].some((o) => o.id === id)) await a.add(id, { kind, by: uid, byName: name, cost: kind === "place" ? await cost(key, poll) : 0, at: Date.now() });
      mine.add(id); await save(); await load();
    }
    function closeSheet() {
      const P = best(t.place), D = best(t.date); if (!P || !D) return say("Cần ít nhất một nơi và một khoảng ngày trước khi chốt.", true);
      const d = Object.assign(document.createElement("dialog"), { className: "bc-sheet" }); d.setAttribute("data-no-i18n", "");
      const pick = (name, list, now) => `<select name="${name}">${list.map((o) => `<option value="${o.id}"${o === now ? " selected" : ""}>${safe(o.label)} (${o.who.length}/${t.people.length} phiếu)</option>`).join("")}</select>`;
      d.innerHTML = `<form method="dialog"><h2>Chốt chuyến này?</h2><p class="bc-hint">Đã chọn sẵn mục nhiều phiếu nhất. Bạn đổi được trước khi chốt.</p><label>Nơi đi${pick("p", t.place, P)}</label><label>Ngày đi${pick("d", t.date, D)}</label><p class="bc-miss" role="status"></p><button class="bc-btn is-main" value="ok">Chốt cho cả nhóm</button><button class="bc-btn is-soft" value="no" formnovalidate>Để sau</button></form>`;
      const f = d.querySelector("form"), chosen = () => [t.place.find((o) => o.id === f.p.value), t.date.find((o) => o.id === f.d.value)];
      const miss = () => { const [, y] = chosen(), no = t.people.filter((x) => !y.who.some((w) => w.id === x.id)).map((x) => x.id === uid ? "bạn" : x.name); d.querySelector(".bc-miss").textContent = no.length ? `Chưa chọn ngày này: ${no.join(", ")}.` : "Ai cũng đi được ngày này."; };
      f.onchange = miss; miss();
      d.onclose = async () => { closing = false; const [x, y] = chosen(); d.remove(); if (d.returnValue !== "ok") return; try { await a.set({ status: "done", place: x.place, start: y.start, end: y.end }); await load(); } catch (e) { fail(e); } };
      (el.closest("dialog") || document.body).append(d); closing = true; d.showModal();
    }
    async function share() {
      const url = link(a.code), text = `Mọi người bấm link chọn nơi đi và ngày đi cho "${poll.name}" nhé, chỉ cần nhập tên:`;
      try { if (navigator.share && matchMedia("(pointer:coarse)").matches) return await navigator.share({ text, url }); await navigator.clipboard.writeText(`${text} ${url}`); say("Đã chép link. Bạn dán vào nhóm Zalo nhé."); }
      catch (e) { if (e?.name !== "AbortError") { say("Bạn chép link này gửi cho nhóm: " + url); } }
    }
    const onClick = async (e) => {
      idle = Date.now(); const b = e.target.closest("button,[data-act=lock]"); if (!b) return; const d = b.dataset;
      try {
        if (d.pick) { mine.has(d.pick) ? mine.delete(d.pick) : mine.add(d.pick); recount(); draw(); return await save(); }
        if (d.drop) { const o = [...t.place, ...t.date].find((x) => x.id === d.drop), n = o.who.filter((w) => w.id !== uid).length; if (n && !confirm(`${n} người khác đã chọn ${o.label}. Vẫn bỏ?`)) return; await a.dropOption(o.id); mine.delete(o.id); return await load(); }
        if (d.kick) { const p = t.people.find((x) => x.id === d.kick); if (!confirm(`Xóa ${p.name} và phiếu của người này? Nếu là người lạ, bạn nên khóa link luôn.`)) return; await a.dropPerson(d.kick); return await load(); }
        if (d.act === "share") return await share();
        if (d.act === "lock") { await a.set({ locked: b.checked }); poll.locked = b.checked; return say(b.checked ? "Đã khóa link. Người đang ở đây vẫn chọn được." : "Đã mở link lại."); }
        if (d.act === "close") { await load(); return closing || view !== "open" ? null : closeSheet(); }
        if (d.act === "retry") return await load();
        if (d.act === "reopen") { if (confirm("Mở lại để cả nhóm chọn tiếp?")) { await a.set({ status: "open" }); await load(); } }
      } catch (x) { fail(x); }
    };
    const onSubmit = async (e) => {
      const f = e.target, kind = f.dataset.form; if (!kind) return; e.preventDefault(); idle = Date.now();
      const b = f.querySelector("button"), err = kind === "date" ? rangeError(f.start.value, f.end.value) : ""; if (err) return say(err, true);
      b.disabled = true;
      try { await add(kind, kind === "date" ? `${f.start.value}_${f.end.value}` : f.place.value); f.reset(); f.closest("details").open = false; } catch (x) { await fail(x); } finally { b.disabled = false; }
    };
    const onInput = (e) => { idle = Date.now(); const f = e.target.form; if (e.target.name === "start" && f?.dataset.form === "date" && !Number.isNaN(at(f.start.value))) { f.end.min = f.start.value; if (!f.end.value || f.end.value < f.start.value) f.end.value = shift(f.start.value, poll.days - 1); } };
    // Hỏi máy chủ 20 giây một lần khi đang xem; để yên 5 phút hoặc đã chốt thì thôi, đỡ tốn lượt đọc miễn phí
    const tick = () => { if (!document.hidden && !saving && !closing && view !== "done" && Date.now() - idle < 3e5) load(); };
    const wake = () => { if (!document.hidden) { idle = Date.now(); if (!saving && !closing) load(); } };
    function stop() { dead = true; clearInterval(timer); document.removeEventListener("visibilitychange", wake); el.removeEventListener("click", onClick); el.removeEventListener("submit", onSubmit); el.removeEventListener("input", onInput); }
    el.innerHTML = `<div class="bc-empty"><p>Đang mở bình chọn…</p></div>`;
    el.addEventListener("click", onClick); el.addEventListener("submit", onSubmit); el.addEventListener("input", onInput); document.addEventListener("visibilitychange", wake); timer = setInterval(tick, 20000);
    if (typeof VNInfo !== "undefined") VNInfo.load().then(() => { if (!dead && view) draw(); });
    load(); return { stop, load };
  }
  return { KINDS, safe, cleanCode, link, api, create, board, tally, best, option, cost, money, rangeError, rangeText, rangeNote, shift, today, reason, thumb, placeList };
})();
