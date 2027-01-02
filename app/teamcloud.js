/* Nhóm online: trưởng nhóm tạo nhóm có mã số, thành viên nhập mã để vào nhóm.
   Mỗi người tự gửi bản tóm tắt tiến độ của mình (tên, đã góp, mục tiêu, có đúng lịch không) lên nhóm.
   Khung trò chuyện chung có Sóng tự động: chào người mới, báo khi có người góp, điểm danh hằng ngày, trả lời câu hỏi. */
const Team = (() => {
  const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let st = null, timer = null, busy = false, lastPushed = "", sending = false;
  let memberWrites = Promise.resolve();
  const g = () => (U() && U().group) || null;
  const today = () => new Date().toLocaleDateString("sv-SE");
  const pct = (a, b) => fundPercent(a, b);
  const initials = (n) => (n || "?").trim().split(/\s+/).slice(-1)[0].slice(0, 1).toUpperCase();
  const isLeader = () => st && st.group && Cloud.uid() === st.group.ownerUid;
  // Tin nhắn trên máy chủ ai trong nhóm cũng ghi được, nên luôn coi là chữ thường:
  // tin của người dùng hiện y nguyên chữ, tin của Sóng chỉ giữ lại in đậm và xuống dòng.
  const safeBot = (s) => esc(String(s || "").replace(/\s*\[\[(kind|ms|calm):\w+\]\]/g, "")).replace(/&lt;(\/?)b&gt;/g, "<$1b>").replace(/&lt;br\s*\/?&gt;/g, "<br>");
  const safeText = (x) => x.kind === "user" ? Peace.mask(esc(String(x.text || ""))).replace(/\n/g, "<br>") : safeBot(String(x.text || "").replace(/<\/?small>/g, "")); // tin cũ còn thẻ small
  // Nhóm cặp đôi: Sóng nói chuyện ngọt ngào, lãng mạn hơn
  /* Bạn bè hay cặp đôi: nhóm tạo mới thì đã chọn sẵn; nhóm cũ thì Sóng đoán theo tên nhóm và số người,
     đoán không ra thì hỏi một trong hai người. Câu trả lời được gửi vào chat (kèm dấu [[kind:…]] ẩn) để máy người kia cũng biết. */
  const COUPLE_RE = /(nguoi yeu|\bny\b|vo chong|chong vo|honeymoon|trang mat|hai dua|2 dua|\bcouple\b|\blove\b|yeu nhau|anh va em|em va anh|cap doi|hen ho|valentine|ki niem|ky niem|💑|💕|❤|♥|😍)/;
  const FRIEND_RE = /(nhom|\bhoi\b|\bteam\b|\blop\b|cong ty|ban be|anh em|chi em|chien huu|gia dinh|squad|\bgang\b|crew|dong nghiep|\bk\d+|tap the|\bae\b|hoi ban)/;
  function kindOf(gp) {
    gp = gp || (st && st.group) || {};
    if (gp.kind === "couple" || gp.kind === "friends") return gp.kind;
    const fromMsg = st && st.msgs && [...st.msgs].reverse().map((m) => /\[\[kind:(couple|friends)\]\]/.exec(m.text || "")).find(Boolean);
    if (fromMsg) return fromMsg[1];
    const n = (st && st.members && st.members.length) || 0;
    if ((gp.size && gp.size > 2) || n > 2) return "friends";
    const name = " " + normalized(gp.name || "") + " ";
    if (COUPLE_RE.test(name) || /💑|💕|❤|♥|😍/.test(gp.name || "")) return "couple";
    if (FRIEND_RE.test(name)) return "friends";
    return null; // chưa biết
  }
  const couple = (gp) => kindOf(gp) === "couple";
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const partnerOf = (uid) => { const m = others().find((x) => x.id !== uid); return m ? m.name : "người ấy"; };
  const ROMANTIC = ["rooftop", "cruise", "loveb", "sontranight", "dragon", "muinghe", "marinacafe", "stmarina", "phamvandong", "banco", "chelien", "kembo"];
  const SWEET = ["Hôm nay mình lại bỏ ống thêm vì chuyến đi với cậu đó 💕", "Đếm từng ngày để được ngắm hoàng hôn Mỹ Khê cùng cậu 🌅", "Góp quỹ chăm vậy là để có cậu cạnh bên ở Đà Nẵng đó nha 💞", "Nhớ cậu một chút, thương cậu nhiều chút, góp quỹ thêm chút 🫶", "Mì Quảng hai tô, cà phê hai ly, chuyến đi này phải có hai đứa mình 🍜☕"];
  const cleanCode = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

  function mySummary() {
    const u = U(), p = P();
    const on = !!p.onboarded;
    const plan = on ? computePlan(u) : null, fund = plan?.fund || 0, pd = paid(u);
    const rows = on ? schedule(u, plan) : [];
    const due = amountDue(rows, pd), per = amountNext(rows, pd);
    const next = rows.find((r) => !r.done);
    return { name: p.name || Cloud.alias() || "Thành viên", alias: Cloud.alias() || "", paid: pd, fund, due, per,
      unit: on ? FREQ_OPTIONS[freqOf(u)].unit : "", next: next ? `${next.date.getFullYear()}-${String(next.date.getMonth() + 1).padStart(2, "0")}-${String(next.date.getDate()).padStart(2, "0")}` : "",
      onboarded: on, updatedAt: Date.now(), gender: p.gender || "",
      contribs: JSON.stringify((u.contributions || []).slice(-40).map((c) => ({ d: c.date, a: c.amount }))),
      votes: JSON.stringify((u.votes || []).slice(0, 40)) };
  }
  // Đồng hồ các máy lệch nhau: hỏi lùi lại một đoạn để không sót tin nhắn, khoản chi của máy chạy chậm
  const SKEW = 60e3;
  const addMsgs = (old, x) => [...new Map([...old, ...x].map((m) => [m.id, m])).values()].sort((a, b) => a.at - b.at).slice(-120);
  const J = (t, d) => { try { return JSON.parse(t); } catch { return d; } };
  /* ---------- dữ liệu chung của nhóm (xác nhận góp, chi tiêu, phân công, link) ---------- */
  // Mỗi mục có "up" = lúc sửa gần nhất; chỉ tải các mục mới sửa nên rất ít lượt đọc. Xoá = đánh dấu del.
  const items = (kind) => (st && st.items ? [...st.items.values()] : []).filter((x) => x.kind === kind && !x.del);
  const placesChanged = () => document.dispatchEvent(new Event("song:group-places"));
  function placeGroup() {
    const group = g(), uid = Cloud.uid();
    if (!group || group.pending || !uid || st?.code !== group.code || st.uid !== uid ||
        !st.itemsReadable || st.offline || !st.members.some((entry) => entry.id === uid)) return null;
    return { code: st.code, name: st.group.name, uid, owner: isLeader(), places: items("place") };
  }
  function savePlace(code, data, id, remove = false) {
    const group = placeGroup();
    if (!group || group.code !== code) throw Error("Chưa xác nhận được quyền vào nhóm. Hãy thử lại khi nhóm đã tải xong.");
    const original = id && group.places.find((entry) => entry.id === id);
    if ((id || remove) && (!original || (original.by !== group.uid && !group.owner))) throw Error("Bạn không thể chỉnh địa điểm này.");
    return putItem("place", remove ? {} : data, { id, del: remove });
  }
  async function putItem(kind, data, opt = {}) {
    const gr = g(), uid = Cloud.uid();
    const id = opt.id || kind.slice(0, 2) + "_" + Date.now().toString(36) + Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, "0")).join("");
    const old = st.items.get(id);
    const doc = { kind, by: old ? old.by : Cloud.uid(), byName: old ? old.byName : (P().name || Cloud.alias()), target: opt.target !== undefined ? opt.target : (old ? old.target : ""), data: JSON.stringify(data).slice(0, 3900), up: Date.now(), del: !!opt.del };
    await Cloud.db.set(`groups/${gr.code}/items/${id}`, doc);
    if (st?.code === gr.code && g()?.code === gr.code && Cloud.uid() === uid) {
      st.items.set(id, { id, ...doc, d: data });
      render(); refreshOverview();
      if (kind === "place") placesChanged();
    }
    return id;
  }
  const refreshOverview = () => { try { if (document.querySelector("#overview.active")) refreshPanels("overview"); else unrenderedPanels.add("overview"); } catch {} };
  const nameOf = (uid) => { const m = st && st.members && st.members.find((x) => x.id === uid); return m ? m.name : "?"; };
  // Xác nhận khoản góp: khoá "uid|ngày"
  function confirms() { const m = new Map(); for (const x of items("confirm")) m.set(x.target + "|" + x.d.d, x.d); return m; }
  function confirmationFor(cf, uid, entry) {
    const result = cf.get(uid + "|" + entry.d);
    return result && result.a === entry.a ? result.ok : undefined;
  }
  function confirmedOf(m, cf = confirms()) {
    const recent = J(m.contribs, []);
    const approved = recent.filter(c => confirmationFor(cf, m.id, c) === true).reduce((a, c) => a + c.a, 0);
    const earlierPaid = m.paid - recent.reduce((a, c) => a + c.a, 0);
    if (earlierPaid <= 0 || recent.length < 40) return approved;
    const first = recent.reduce((date, c) => c.d < date ? c.d : date, recent[0].d);
    let earlierApproved = 0;
    for (const [key, decision] of cf) {
      if (key.startsWith(m.id + "|") && decision.ok && decision.d < first &&
          Number.isSafeInteger(decision.a) && decision.a > 0) earlierApproved += decision.a;
    }
    return approved + Math.min(earlierPaid, earlierApproved);
  }
  function refreshMySummary() {
    if (!st?.members || st.code !== g()?.code || st.uid !== Cloud.uid()) return;
    const member = st.members.find(entry => entry.id === st.uid);
    if (member) {
      const {updatedAt, ...summary} = mySummary();
      Object.assign(member, summary);
    }
  }
  function voteCounts() {
    const c = {}, me = Cloud.uid();
    for (const m of others()) if (m.id !== me) for (const id of J(m.votes, [])) (c[id] = c[id] || []).push(m.name);
    for (const id of (U() && U().votes) || []) (c[id] = c[id] || []).push(P().name || "Bạn");
    return c;
  }
  let voteCat = "place";
  // Trưởng nhóm lưu lại kiểu nhóm khi đã biết (đoán theo tên hoặc thành viên trả lời)
  async function syncKind() {
    if (!isLeader() || st.group.kind) return;
    const k = kindOf();
    if (!k) return;
    try { await Cloud.db.set("groups/" + g().code, { kind: k }, { mask: ["kind"] }); st.group.kind = k; } catch {}
  }
  // Ai đang nóng nhất trong 15 phút gần đây? Nếu là mình thì Sóng nhắn riêng (một lần cho mỗi đợt)
  function checkCalm() {
    const since = Date.now() - 15 * 60e3, score = {};
    let last = 0;
    for (const m of st.msgs || []) if (m.kind === "user" && m.at > since) { const h = Peace.heat(m.text); if (h) { score[m.uid] = (score[m.uid] || 0) + h; last = Math.max(last, m.at); } }
    const top = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
    if (!top || top[1] < 3 || top[0] !== Cloud.uid()) return;
    const key = "song.calm." + g().code;
    let seen = 0; try { seen = +localStorage.getItem(key) || 0; } catch {}
    if (seen >= last - 1 && Date.now() - seen < 15 * 60e3) return;
    try { localStorage.setItem(key, String(Date.now())); } catch {}
    const msg = Peace.privateMessage(couple(), partnerOf(Cloud.uid()));
    bot(msg, [{ label: "💬 Kể ${SongTrip.gname()} nghe", value: "mình đang bực lắm" }, { label: "🫶 Mình ổn rồi", value: "mình ổn rồi, cảm ơn Sóng" }]);
    notifyPhone("Việt Nam · Có tin nhắn riêng 🤫", "Hít thở sâu một chút nha, bạn đường có lời muốn nói riêng với bạn.", "calm");
    if (document.querySelector("#admin.active") && !document.querySelector(".kind-ask")) {
      const d = document.createElement("dialog");
      d.className = "kind-ask calm-ask";
      d.innerHTML = `<div class="kind-song calm" aria-hidden="true">${vnGuideArt(SongTrip.guide(), 120)}<i class="q q1">💙</i><i class="q q2">🕊️</i><i class="q q3">🍵</i></div><div class="calm-text">${msg}</div><div class="kind-btns"><button data-x="talk">💬 Kể ${SongTrip.gname()} nghe</button><button data-x="ok">🫶 Mình ổn rồi</button></div>`;
      document.body.appendChild(d);
      d.addEventListener("close", () => d.remove());
      d.addEventListener("click", (e) => { const x = e.target.dataset && e.target.dataset.x; if (!x) return; d.close(); if (x === "talk") { switchTab("chat"); handle("mình đang bực lắm"); } });
      d.showModal();
    }
  }
  let askedNow = false;
  function maybeAskKind() {
    if (kindOf()) { const open = document.querySelector(".kind-ask"); if (open && open.open) open.close(); return; }
    if (askedNow || others().length !== 2 || document.querySelector(".kind-ask")) return;
    const key = "song.kindAsk." + g().code;
    try { const t = +localStorage.getItem(key) || 0; if (Date.now() - t < 864e5) return; } catch {}
    askedNow = true;
    const other = others().find((m) => m.id !== Cloud.uid()) || {};
    const pr = other.gender === "male" ? "anh ấy" : other.gender === "female" ? "cô ấy" : "người ấy";
    const d = document.createElement("dialog");
    d.className = "kind-ask";
    d.innerHTML = `<div class="kind-song" aria-hidden="true">${vnGuideArt(SongTrip.guide(), 120)}<i class="q q1">?</i><i class="q q2">?</i><i class="q q3">💕</i><i class="glass">🔍</i></div>
      <h2>${SongTrip.gname()} tò mò chút nha… 👀</h2>
      <p>Bạn với ${pr}${other.name ? ` (<b>${esc(other.name)}</b>)` : ""} có phải <b>người yêu của nhau</b> không? Hay chỉ là <b>bạn bè</b>?</p>
      <p class="hint">Biết rồi Sóng sẽ nói chuyện cho hợp với hai bạn hơn ${pr === "người ấy" ? "" : "(Sóng giữ bí mật cho)"} 🤫</p>
      <div class="kind-btns"><button data-k="couple">💑 Là người yêu</button><button data-k="friends">👫 Bạn bè thôi</button></div>
      <button class="later" data-k="">Để sau</button>`;
    document.body.appendChild(d);
    d.addEventListener("close", () => d.remove());
    d.addEventListener("click", async (e) => {
      const k = e.target.dataset && e.target.dataset.k;
      if (k === undefined) return;
      try { localStorage.setItem(key, String(Date.now())); } catch {}
      d.querySelector(".kind-song").classList.add(k === "couple" ? "love" : k === "friends" ? "happy" : "sleepy");
      setTimeout(() => d.close(), k ? 900 : 300);
      if (!k) return;
      const me = P().name || Cloud.alias();
      try {
        await post(k === "couple" ? `💞 ${me} vừa cho Sóng biết hai bạn là một cặp đôi! Từ giờ Sóng sẽ ngọt ngào hơn với hai người nha 🌊💕 [[kind:couple]]`
          : `👫 ${me} cho Sóng biết hai bạn là bạn bè. Sóng sẽ giữ quỹ thật vui cho cả hai nha! [[kind:friends]]`, "auto");
        if (isLeader()) { await Cloud.db.set("groups/" + g().code, { kind: k }, { mask: ["kind"] }); st.group.kind = k; }
      } catch {}
      await loadNew(); render(); refreshOverview();
    });
    d.showModal();
  }
  /* Tổng cả nhóm phải góp: cộng quỹ của từng người; ai chưa vào nhóm hoặc chưa lập kế hoạch thì tạm tính bằng mức trung bình */
  function totals() {
    const ms = others(), on = ms.filter((m) => m.onboarded), cf = confirms();
    const F = on.reduce((a, m) => a + m.fund, 0), avg = on.length ? Math.round(F / on.length / 1000) * 1000 : 0;
    const size = Math.max(st.group.size || 0, ms.length), missing = size - on.length;
    let confirmed = 0, covered = 0;
    for (const m of ms) {
      const amount = confirmedOf(m, cf);
      confirmed += amount;
      if (m.onboarded) covered += Math.min(amount, m.fund);
    }
    const pending = ms.reduce((a, m) => a + J(m.contribs, []).filter((c) => confirmationFor(cf, m.id, c) === undefined).reduce((x, c) => x + c.a, 0), 0);
    return { need: F + avg * missing, avg, size, missing, confirmed, covered, pending, joined: ms.length };
  }
  // Phần của mình: phải góp bao nhiêu, đã được duyệt bao nhiêu, đang chờ duyệt bao nhiêu
  function mine() {
    const u = U(), cf = confirms(), uid = Cloud.uid();
    const plan = P().onboarded ? computePlan(u) : null;
    const fund = plan?.fund || 0;
    let ok = 0, wait = 0, no = 0;
    for (const c of u.contributions || []) { const v = confirmationFor(cf, uid, {d:c.date, a:c.amount}); if (v === true) ok += c.amount; else if (v === false) no += c.amount; else wait += c.amount; }
    const recorded = ok + wait, rows = plan ? schedule(u, plan) : [];
    return { fund, ok, wait, no, left:Math.max(0, fund - recorded),
      due:amountDue(rows, recorded), nextAmount:amountNext(rows, recorded) };
  }
  /* Báo khi có khoản mới: trưởng nhóm thấy ai vừa chuyển tiền để duyệt, thành viên thấy khoản của mình đã được duyệt */
  async function notifyPhone(title, body, tag) {
    try {
      if (!("Notification" in window) || Notification.permission !== "granted") return false;
      const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 2000))]);
      const opt = { body, tag, icon: "../icons/vietnam-192.png", badge: "../icons/vietnam-badge-96.png", data: { url: new URL("../", document.baseURI).href } };
      if (reg && reg.showNotification) await reg.showNotification(title, opt); else new Notification(title, opt);
      return true;
    } catch { return false; }
  }
  function checkEvents() {
    if (!st || !st.members || !st.items) return;
    const key = "song.seen." + Cloud.uid() + "." + g().code;
    let seen = null; try { seen = JSON.parse(localStorage.getItem(key) || "null"); } catch {}
    const cf = confirms(), now = { pend: [], conf: [] };
    if (isLeader()) for (const m of others()) for (const c of J(m.contribs, [])) if (confirmationFor(cf, m.id, c) === undefined) now.pend.push(m.id + "|" + c.d + "|" + c.a);
    for (const x of items("confirm")) if (x.target === Cloud.uid()) now.conf.push(x.id + ":" + x.d.ok + ":" + x.d.a);
    try { localStorage.setItem(key, JSON.stringify(now)); } catch {}
    if (!seen) return; // lần đầu: chỉ ghi nhận, không báo lại chuyện cũ
    const newPend = now.pend.filter((k) => !seen.pend.includes(k));
    if (newPend.length) {
      const list = newPend.map((k) => { const [uid, d] = k.split("|"), m = others().find((x) => x.id === uid), c = J(m && m.contribs, []).find((x) => x.d === d); return { name: m ? m.name : "?", a: c ? c.a : 0 }; });
      const text = list.map((x) => `${x.name} ${fmt(x.a)}`).join(", ");
      bot(`🔔 <b>Có ${list.length} khoản góp mới chờ bạn duyệt:</b> ${esc(text)}. Mở tab <b>Nhóm</b>, đối chiếu sao kê rồi bấm <b>Đã nhận</b> nhé.`, [{ label: "✅ Mở Nhóm để duyệt", value: "__group" }]);
      notifyPhone("💸 Có khoản góp mới chờ duyệt", text + " · Mở app Việt Nam để duyệt", "pending");
    }
    for (const k of now.conf.filter((k) => !seen.conf.includes(k))) {
      const x = st.items.get(k.split(":")[0]);
      if (!x) continue;
      const msg = x.d.ok ? `✅ Trưởng nhóm đã duyệt khoản góp ${fmt(x.d.a)} của bạn.` : `❌ Trưởng nhóm chưa thấy khoản ${fmt(x.d.a)} của bạn, kiểm tra lại giao dịch hoặc nhắn trưởng nhóm nhé.`;
      bot(msg); notifyPhone(x.d.ok ? "✅ Khoản góp đã được duyệt" : "❌ Khoản góp chưa được duyệt", msg, "conf-" + x.id);
    }
  }
  // trạng thái một thành viên
  function status(m) {
    if (!m.onboarded) return { cls: "wait", text: "Chưa lập kế hoạch" };
    if (m.fund && m.paid >= m.fund) return { cls: "done", text: "✅ Đã góp đủ" };
    if (m.due > (m.per || 0)) return { cls: "late", text: `⏳ Chậm ${fmt(m.due)}` };
    if (m.due > 0) return { cls: "soon", text: `🗓️ Kỳ này cần ${fmt(m.due)}` };
    return { cls: "ok", text: "👍 Đúng lịch" };
  }

  /* ---------- máy chủ ---------- */
  // Tải đầy đủ (nhóm + thành viên + 50 tin gần nhất): khi mở nhóm và mỗi phút một lần
  async function load() {
    const gr = g();
    if (!gr || gr.pending || !Cloud.active() || busy) return;
    const uid = Cloud.uid();
    const sameGroup = () => g()?.code === gr.code && Cloud.uid() === uid;
    const previous = st?.code === gr.code && st.uid === uid ? st : null;
    busy = true;
    try {
      const [group, members, msgs] = await Promise.all([
        Cloud.db.get("groups/" + gr.code),
        Cloud.db.list(`groups/${gr.code}/members`),
        previous?.msgs?.length ? Cloud.db.since("groups/" + gr.code, "messages", "at", previous.msgs.at(-1).at - SKEW).then((x) => addMsgs(previous.msgs, x))
          : Cloud.db.list(`groups/${gr.code}/messages`, "orderBy=at%20desc&pageSize=50").then((x) => x.reverse()),
      ]);
      if (!sameGroup()) return;
      if (!group) { st = { error: "Nhóm không còn tồn tại." }; return; }
      if (!members.some((m) => m.id === uid)) { st = { error: "Bạn đã được mời ra khỏi nhóm này." }; return; }
      let up = previous?.itemsUp || 0;
      const newItems = await Cloud.db.since("groups/" + gr.code, "items", "up", Math.max(0, up - SKEW), 300).catch(() => null);
      if (!sameGroup()) return;
      const map = previous?.items || new Map();
      for (const x of newItems || []) {
        const cached = map.get(x.id);
        if (!cached || (x.up || 0) >= cached.up) map.set(x.id, { ...x, d: J(x.data, {}) });
        up = Math.max(up, x.up || 0);
      }
      const requests = group.ownerUid === Cloud.uid() && group.approval ? await Cloud.db.list(`groups/${gr.code}/requests`).catch(() => []) : [];
      if (!sameGroup()) return;
      st = { group, members, msgs, items: map, itemsUp: up, itemsReadable: newItems !== null, code: gr.code, uid, requests };
      try { checkEvents(); } catch {}
      try { syncKind(); maybeAskKind(); milestones(); } catch {}
      try { checkCalm(); } catch {}
      await dailyDigest();
    } catch (e) { if (sameGroup()) st = { ...(st || {}), offline: true }; }
    finally { busy = false; render(); placesChanged(); }
  }
  // Chỉ hỏi tin nhắn mới (không có tin mới thì chỉ tốn 1 lượt đọc)
  // Có tin nhắn mới của người khác mà mình không đang xem tab Nhóm: hiện thông báo trên máy (cùng tag với thông báo đẩy nên không bị trùng)
  function noteNewMessages() {
    const gr = g();
    if (!gr || !st || !st.msgs || !st.msgs.length) return;
    const key = "song.gnote." + Cloud.uid() + "." + gr.code;
    const last = +(localStorage.getItem(key) || 0);
    const newest = st.msgs[st.msgs.length - 1].at || 0;
    if (!last) { localStorage.setItem(key, String(newest)); return; }
    if (newest <= last) return;
    localStorage.setItem(key, String(newest));
    const watching = !document.hidden && !!document.querySelector("#admin.active");
    if (watching || P().groupNotify === false) return;
    const fresh = st.msgs.filter((m) => m.at > last && m.uid !== Cloud.uid() && m.kind !== "auto");
    if (!fresh.length) return;
    const m = fresh[fresh.length - 1], text = String(m.text || "").replace(/\[\[[^\]]*\]\]/g, "").trim();
    notifyPhone(`💬 ${gr.name || "Nhóm"}`, (fresh.length > 1 ? `(${fresh.length} tin mới) ` : "") + `${m.kind === "user" ? m.name : SongTrip.gname()}: ${text}`.slice(0, 160), "group-" + gr.code);
  }
  async function loadNew() {
    const gr = g();
    if (!gr || gr.pending || !Cloud.active() || busy || !st || !st.msgs) return load();
    busy = true;
    try {
      const now = st, after = now.msgs.length ? now.msgs[now.msgs.length - 1].at - SKEW : 0, seen = new Set(now.msgs.map((m) => m.id));
      const x = (await Cloud.db.since("groups/" + gr.code, "messages", "at", after)).filter((m) => !seen.has(m.id));
      if (!x.length || st !== now) return;
      st.msgs = addMsgs(st.msgs, x);
      try { checkCalm(); } catch {}
      // có người vừa góp hoặc vào nhóm thì cập nhật luôn danh sách
      if (x.some((m) => m.kind === "auto")) { busy = false; return load(); }
    } catch { st.offline = true; }
    finally { busy = false; render(); }
  }
  // Người đã bị mời ra không được tự ghi lại tên mình: chỉ lúc vào nhóm mới tạo mới (joining), còn lại chỉ cập nhật
  function pushMe(force, joining) {
    const gr = g(), uid = Cloud.uid();
    if (!gr || gr.pending || !Cloud.active()) return Promise.resolve(false);
    memberWrites = memberWrites.then(async () => {
      const here = () => g()?.code === gr.code && Cloud.uid() === uid;
      // Khoản góp ghi ở máy khác phải có mặt trước, nếu không nhóm sẽ thấy số cũ đè lên số mới
      if (!here() || !(await freshSync()) && !joining || !here()) return false;
      const me = mySummary(), path = `groups/${gr.code}/members/${uid}`;
      const sig = JSON.stringify([path, {...me,updatedAt:0}]);
      if (!force && sig === lastPushed) return true;
      try {
        const ok = await Cloud.db.set(path, {...me, role:gr.leader ? "leader" : "member"}, joining || gr.leader ? {} : { mustExist: true });
        if (!ok) return false;
        lastPushed = sig;
        return true;
      } catch { return false; }
    });
    return memberWrites;
  }
  // Báo máy chủ gửi thông báo đẩy cho các thành viên khác (máy chủ tự kiểm tra tin có thật và đúng người gửi)
  async function notifyOthers(code, doc) {
    try {
      const id = doc && doc.name && doc.name.split("/").pop();
      if (!id || typeof SONG_AI_URL === "undefined" || !SONG_AI_URL) return;
      await fetch(SONG_AI_URL, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + await Cloud.idToken() },
        body: JSON.stringify({ action: "notify-group", group: code, id }) });
    } catch {}
  }
  async function post(text, kind = "user") {
    const gr = g();
    if (!gr || !Cloud.active()) return;
    const doc = await Cloud.db.add(`groups/${gr.code}/messages`, { uid: Cloud.uid(), name: kind === "user" ? (P().name || Cloud.alias()) : "Sóng", text: String(text).slice(0, 800), kind, at: Date.now() });
    if (kind === "user") notifyOthers(gr.code, doc);
  }

  async function create(name, size, kind) {
    if (!Cloud.active()) throw Error("Cần kết nối máy chủ để tạo nhóm.");
    for (let i = 0; i < 6; i++) {
      const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
      try {
        await Cloud.db.set("groups/" + code, { name, size: kind === "couple" ? 2 : size || null, kind: kind === "couple" ? "couple" : "friends", ownerUid: Cloud.uid(), ownerName: P().name || Cloud.alias(), createdAt: Date.now(), lastDigest: "", trip: P().trip || "danang", start: P().departDate || null, end: P().returnDate || null }, { mustNotExist: true });
        U().group = { code, name, leader: true };
        U().role = "admin";
        saveDb();
        await pushMe(true, true);
        await post(Tone.say(kind, "create", { me: esc(P().name || "Bạn"), name: esc(name), code }), "auto");

        return code;
      } catch (e) { if (!/ALREADY_EXISTS|FAILED_PRECONDITION|HTTP_409/.test(e.code || "")) throw e; }
    }
    throw Error("Chưa tạo được mã nhóm, thử lại nhé.");
  }
  async function join(raw) {
    const code = cleanCode(raw);
    if (!/^[A-Z0-9]{6}$/.test(code)) throw Error("Mã nhóm gồm 6 ký tự, ví dụ DN7K2Q.");
    if (!Cloud.active()) throw Error("Chưa kết nối được máy chủ, thử lại sau nhé.");
    const group = await Cloud.db.get("groups/" + code);
    if (!group) throw Error("Không tìm thấy nhóm có mã " + code + ". Bạn kiểm tra lại với trưởng nhóm nhé.");
    await SongVN.forGroup(group.trip || "danang"); // mỗi chuyến một nhóm: mã của nơi nào thì vào đúng chuyến đó
    if (group.start && group.end && !P().departDate) { P().departDate = group.start; P().returnDate = group.end; } // ngày cả nhóm đã chốt
    if (group.approval && group.ownerUid !== Cloud.uid()) {
      const ok = await Cloud.db.get(`groups/${code}/approved/${Cloud.uid()}`).catch(() => null);
      if (!ok) {
        await Cloud.db.set(`groups/${code}/requests/${Cloud.uid()}`, { name: P().name || Cloud.alias(), alias: Cloud.alias() || "", at: Date.now() });
        U().group = { code, name: group.name, pending: true };
        saveDb(); render();
        return { name: group.name, pending: true };
      }
    }
    U().group = { code, name: group.name, leader: group.ownerUid === Cloud.uid() };
    saveDb();
    if (!(await pushMe(true, true))) { delete U().group; saveDb(); throw Error("Chưa kết nối được máy chủ, thử lại sau nhé."); }
    const members = await Cloud.db.list(`groups/${code}/members`).catch(() => []);
    await post(Tone.say(couple(group) ? "couple" : "friends", "join", { me: P().name || Cloud.alias(), n: members.length, size: group.size ? "/" + group.size : "" }), "auto");

    lastPaid = paid(U());
    await load();
    return { name: group.name };
  }
  const joinText = (r) => r.pending ? `Đã gửi yêu cầu vào nhóm <b>${esc(r.name)}</b>. Trưởng nhóm duyệt xong là bạn vào nhóm ngay, Sóng sẽ báo nhé ⏳`
    : `Bạn đã vào nhóm <b>${esc(r.name)}</b> 🎉 Mở tab <b>Nhóm</b> để xem mọi người nha.`;
  // Đang chờ duyệt: hỏi xem trưởng nhóm đã duyệt chưa
  async function checkApproved() {
    const gr = g();
    if (!gr || !gr.pending || !Cloud.active()) return;
    const ok = await Cloud.db.get(`groups/${gr.code}/approved/${Cloud.uid()}`).catch(() => null);
    if (!ok) return;
    delete U().group;
    const r = await join(gr.code).catch(() => null);
    if (!r && !g()) { U().group = gr; saveDb(); } // mạng chập chờn: giữ yêu cầu để lần sau hỏi lại
    if (r && !r.pending) { bot(`🎉 Trưởng nhóm đã duyệt, bạn đã vào nhóm <b>${esc(r.name)}</b>!`); Cloud.db.del(`groups/${gr.code}/requests/${Cloud.uid()}`).catch(() => {}); }
  }
  async function decide(uid, name, yes) {
    const gr = g();
    if (yes) await Cloud.db.set(`groups/${gr.code}/approved/${uid}`, { at: Date.now(), name: String(name).slice(0, 60) });
    await Cloud.db.del(`groups/${gr.code}/requests/${uid}`);
    if (yes) await post(`✅ Trưởng nhóm đã duyệt <b>${name}</b> vào nhóm.`, "auto");
    await load();
  }
  async function leave() {
    const gr = g();
    if (!gr) return;
    try { await post(`🚪 ${P().name || Cloud.alias()} đã rời nhóm.`, "auto"); await Cloud.db.del(`groups/${gr.code}/members/${Cloud.uid()}`); } catch {}
    delete U().group; st = null; saveDb(); render(); placesChanged();
  }
  async function kick(uid, name) {
    const gr = g();
    await Cloud.db.del(`groups/${gr.code}/members/${uid}`);
    await post(`Trưởng nhóm đã mời ${name} ra khỏi nhóm.`, "auto");
    await load();
  }

  /* ---------- Sóng trong nhóm ---------- */
  const others = () => (st && st.members) || [];
  function coupleSummary() {
    refreshMySummary();
    const ms = others(), {covered, need} = totals();
    return `💑 <b>Quỹ của hai bạn</b> đã duyệt <b>${fmt(covered)}</b> / ${fmt(need)} (${pct(covered, need)}%)<br>` + ms.map((m) => `• ${m.name}: ${m.onboarded ? `${fmt(m.paid)} / ${fmt(m.fund)}` : "chưa lập kế hoạch"}`).join("<br>") + (P().departDate ? `<br>Còn <b>${daysLeft()}</b> ngày nữa là hai bạn cùng lên đường 💕` : "");
  }
  function summaryText() {
    if (couple()) return coupleSummary();
    refreshMySummary();
    const ms = others(), on = ms.filter((m) => m.onboarded);
    const {covered, need, pending, missing} = totals();
    const done = on.filter((m) => confirmedOf(m) >= m.fund).length, late = on.filter((m) => status(m).cls === "late");
    const size = st.group.size;
    return `📊 <b>Tổng kết nhóm</b>: ${ms.length}${size ? "/" + size : ""} người trong nhóm. Đã duyệt <b>${fmt(covered)}</b> / ${fmt(need)} (${pct(covered, need)}%).${pending ? ` Chờ duyệt ${fmt(pending)}.` : ""}${missing ? ` Mục tiêu có dự trù cho ${missing} người chưa lập kế hoạch.` : ""}` +
      `<br>✅ Đã đủ: ${done} người · ⏳ Đang chậm: ${late.length} người` +
      (late.length ? `<br>Chậm: ${late.map((m) => `${m.name} (thiếu ${fmt(m.due)})`).join(", ")}` : "") +
      (ms.length - on.length ? `<br>Chưa lập kế hoạch: ${ms.filter((m) => !m.onboarded).map((m) => m.name).join(", ")}` : "");
  }
  function remindText() {
    if (couple()) { const late = others().filter((m) => ["late", "soon"].includes(status(m).cls)); return late.length ? `💌 Nhắc nhẹ thôi nha: ${late.map((m) => `${m.name} ơi, kỳ này còn <b>${fmt(m.due)}</b> nữa đó`).join(", ")}. Góp xong là được thưởng một cái ôm 🫶` : "💞 Hai bạn đều đúng lịch, đáng yêu quá trời! Cứ đều đều như vậy nha."; }
    const late = others().filter((m) => ["late", "soon"].includes(status(m).cls));
    if (!late.length) return "🙌 Cả nhóm đang đúng lịch góp, không ai cần nhắc. Giữ phong độ nhé!";
    return `📣 <b>Loa loa! Nhắc góp quỹ nè anh em</b> 🔥<br>` + late.map((m) => `• ${m.name}: cần góp <b>${fmt(m.due)}</b>${m.next ? " (hạn " + m.next.split("-").reverse().join("/") + ")" : ""}`).join("<br>") +
      `<br>Góp xong là cả team hú hét chào mừng liền! Nhắn Sóng “góp …” trong mục Trò chuyện để cập nhật nha 💪🔥`;
  }
  function praiseText() {
    if (couple()) return Tone.say("couple", "praise");
    const done = others().filter((m) => m.onboarded && m.paid >= m.fund);
    const good = others().filter((m) => status(m).cls === "ok");
    if (!done.length && !good.length) return "Chưa có ai đúng lịch để khen, cố lên cả nhóm ơi! 💪";
    return Tone.say("friends", "praise") + `<br>👏 <b>Bảng vàng</b>: ${done.length ? "đã góp đủ: " + done.map((m) => m.name).join(", ") + ". " : ""}${good.length ? "Đúng lịch: " + good.map((m) => m.name).join(", ") + "." : ""}`;
  }
  function membersText() {
    const ms = others();
    return `👥 Nhóm có <b>${ms.length}${st.group.size ? "/" + st.group.size : ""}</b> người: ` + ms.map((m) => m.name + (m.id === st.group.ownerUid ? " (trưởng nhóm)" : "")).join(", ") + ".";
  }
  // Gợi ý quẩy cùng nhóm bạn (theo mùa đi)
  function friendIdeas() {
    const GROUP = ["mikazuki", "hoaphuthanh", "helio", "chodemst", "cruise", "sontranight", "rooftop", "haisan", "bana", "mykhe", "chocon", "banco", "obama"];
    const list = Season.rank(["place", "photo", "food", "drink"]).filter((r) => GROUP.includes(r.it.id) && r.v >= 0).slice(0, 6);
    const top = Object.entries(voteCounts()).sort((a, b) => b[1].length - a[1].length).slice(0, 3).map(([id, n]) => { const i = CATALOG.find((x) => x.id === id); return i ? `${i.emoji} ${i.name} (${n.length}❤️)` : ""; }).filter(Boolean);
    return `🎉 <b>Kèo quẩy cho cả team ${Season.monthName()}</b> 🔥<br>` + list.map((r) => `• ${r.it.emoji} ${r.it.name} – ${r.why || "vui hết nấc"}`).join("<br>") +
      (top.length ? `<br>🏆 Đang được team thả tim nhiều nhất: ${top.join(", ")}` : "") +
      "<br>Mẹo của Sóng: chia team chơi trò “ai góp đủ quỹ trước được chọn món ăn tối đầu tiên” cho máu lửa nha 😎";
  }
  // Mốc quỹ chung 25/50/75/100%: trưởng nhóm báo một lần cho cả nhóm
  async function milestones() {
    if (!isLeader()) return;
    const t = totals(), p = pct(t.covered, t.need);
    const done = new Set((st.msgs || []).map((m) => (/\[\[ms:(\d+)\]\]/.exec(m.text || "") || [])[1]).filter(Boolean));
    const hit = [100, 75, 50, 25].find((x) => p >= x && !done.has(String(x)));
    if (!hit) return;
    await post(Tone.at(couple() ? "couple" : "friends", "milestone", hit) + ` [[ms:${hit}]]`, "bot").catch(() => {});
  }
  // Gợi ý hẹn hò hợp mùa cho cặp đôi
  function dateIdeas() {
    const list = Season.rank(["place", "photo", "drink"]).filter((r) => ROMANTIC.includes(r.it.id) && r.v >= 0).slice(0, 5);
    const both = Object.entries(voteCounts()).filter(([id, n]) => n.length >= 2 && CATALOG.find((i) => i.id === id)).map(([id]) => CATALOG.find((i) => i.id === id));
    return `🌅 <b>Gợi ý hẹn hò ở Đà Nẵng ${Season.monthName()}</b>:<br>` + list.map((r) => `• ${r.it.emoji} ${r.it.name} – ${r.why || "lãng mạn"}`).join("<br>") +
      (both.length ? `<br>💞 Cả hai cùng thả tim: ${both.map((i) => i.emoji + " " + i.name).join(", ")}. Nhớ xếp vào lịch nha!` : "") +
      "<br>Mẹo của Sóng: đi Cầu Tình Yêu lúc tối, chụp ảnh đôi ở Mũi Nghê lúc bình minh, kết thúc ngày bằng du thuyền sông Hàn 💕";
  }
  // Ai cũng hỏi Sóng được trong nhóm; Sóng trả lời bằng số liệu thật của nhóm
  function botReply(text) {
    const t = normalized(text);
    if (/(ai|nhung ai).*(chua gop|cham|tre|no)|danh sach cham/.test(t)) {
      const late = others().filter((m) => ["late", "soon"].includes(status(m).cls));
      return late.length ? "⏳ Đang cần góp: " + late.map((m) => `${m.name} (${fmt(m.due)})`).join(", ") + "." : "🙌 Không ai đang chậm góp cả!";
    }
    if (/tien do|tong quy|quy nhom|tong ket|bao nhieu tien/.test(t)) return summaryText();
    if (/bao nhieu nguoi|thanh vien|ai trong nhom|danh sach/.test(t)) return membersText();
    if (/nhac/.test(t) && isLeader()) return remindText();
    if (couple()) {
      if (/hen ho|lang man|di dau|choi gi|date/.test(t)) return dateIdeas();
      const rc = Tone.react("couple", t); if (rc) return rc;
    }
    if (!couple()) {
      if (/quay gi|choi gi|di dau|goi y|hoat dong|team building/.test(t)) return friendIdeas();
      const rf = Tone.react("friends", t); if (rf) return rf;
    }
    if (/^@?song\b|^soi\b/.test(t)) return "Mình nghe nè! Hỏi mình “tiến độ nhóm”, “ai chưa góp”, “bao nhiêu người”" + (isLeader() ? ", hoặc “nhắc mọi người”." : ".");
    return null;
  }
  async function send(text) {
    if (sending || !text.trim()) return;
    sending = true;
    try {
      await post(text.trim(), "user");
      // Lời lẽ gay gắt: Sóng đứng ra giảng hòa (mỗi 10 phút tối đa một lần)
      const h = Peace.heat(text), since = Date.now() - 10 * 60e3, msgs = (st && st.msgs) || [];
      const recentHeat = h + msgs.filter((m) => m.kind === "user" && m.at > since).reduce((a, m) => a + Peace.heat(m.text), 0);
      const calmed = msgs.some((m) => m.at > since && /\[\[calm:/.test(m.text || ""));
      if ((h >= 3 || (h >= 1 && recentHeat >= 4)) && !calmed) { await post(Peace.groupMessage(couple()) + " [[calm:1]]", "bot"); return; }
      let reply = botReply(text);
      // Gọi tên Sóng mà quy tắc không có câu trả lời riêng: hỏi AI (trả lời hiện cho cả nhóm)
      const toSong = /^\s*@?(sóng|song)\b[\s,:!ơi]*/i.test(text);
      const question = text.replace(/^\s*@?(sóng|song)\b[\s,:!]*(ơi|oi)?[\s,:!]*/i, "").trim();
      if (toSong && question.length >= 4 && (!reply || /^Mình nghe nè!/.test(reply)) && typeof SongAI !== "undefined" && SongAI.enabled()) {
        try {
          const hist = ((st && st.msgs) || []).slice(-6).map((m) => ({ role: m.kind === "user" ? "user" : "assistant", text: String(m.text || "").replace(/\[\[[^\]]*\]\]/g, "").slice(0, 300) }));
          reply = SongActions.extract(SongAI.tidy(SongTrip.place() ? (await SongAI.askGuide(question, hist, SongTrip.guide(), { place: SongTrip.name(), sights: SongTrip.place().sights.join(", "), foods: SongTrip.place().foods.join(", ") })).reply : await SongAI.askGroup(question, hist))).text.slice(0, 900) + "\n✨ (AI)";
        } catch { /* AI lỗi: giữ câu trả lời của quy tắc */ }
      }
      if (reply) await post(reply, "bot");
    } finally { sending = false; await loadNew(); }
  }
  async function action(kind) {
    if (kind === "sweet") { await post(Tone.say("couple", "sweet"), "user"); await loadNew(); return; }
    if (kind === "hype") { await post(Tone.say("friends", "hype"), "bot"); await loadNew(); return; }
    const text = { summary: summaryText, remind: remindText, praise: praiseText, members: membersText, date: dateIdeas, ideas: friendIdeas }[kind]();
    await post(text, "bot");
    await loadNew();
  }
  // Mỗi ngày trưởng nhóm mở app thì Sóng điểm danh một lần
  async function dailyDigest() {
    if (!isLeader() || st.group.lastDigest === today() || others().length < 2) return;
    st.group.lastDigest = today();
    try {
      await Cloud.db.set("groups/" + g().code, { lastDigest: today() }, { mask: ["lastDigest"] });
      const dl = P().departDate ? daysLeft() : 0, cd = [100, 30, 7, 1].includes(dl) ? Tone.at((couple() ? "couple" : "friends"), "count", dl) + "<br>" : "";
      await post(cd + Tone.say((couple() ? "couple" : "friends"), "morning") + "<br>" + (couple() ? coupleSummary() : summaryText().replace("📊 <b>Tổng kết nhóm</b>: ", "")), "bot");
      st.msgs = await Cloud.db.list(`groups/${g().code}/messages`, "orderBy=at%20desc&pageSize=80").then((x) => x.reverse());
    } catch {}
  }
  // Báo cho nhóm khi mình vừa góp tiền
  let lastPaid = null;
  // Khoản vừa nhận từ máy khác của chính mình: máy kia đã báo nhóm rồi, không báo lại
  function merged(delta) { if (lastPaid !== null) lastPaid += delta; pushMe(); }
  async function onSave() {
    if (!g() || !Cloud.active()) return;
    const u = U(), uid = Cloud.uid(), code = g().code;
    let now = paid(u);
    if (lastPaid === null) lastPaid = now;
    if (!(await pushMe()) || U() !== u || g()?.code !== code || Cloud.uid() !== uid) return; // mất mạng: lần gửi được sau sẽ báo
    now = paid(u);
    const added = now - lastPaid;
    lastPaid = now;
    if (added > 0 && P().onboarded) {
      const fund = computePlan(u).fund;
      await post(Tone.say((couple() ? "couple" : "friends"), now >= fund ? "paidFull" : "pay", { me: P().name, amt: fmt(added), pct: pct(now, fund), partner: partnerOf(Cloud.uid()) }) + (now >= fund ? "" : couple() ? " (chờ người giữ quỹ xác nhận)" : " (chờ trưởng nhóm duyệt)"), "auto").catch(() => {});



    }
  }


  /* ---------- các mục thêm trong tab Nhóm ---------- */
  const dmy = (iso) => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }); };
  const bank = () => (st && st.group && J(st.group.bank || "", null)) || null;
  function qrBlock(amount, note) {
    const b = bank();
    if (!VietQR.valid(b)) return "";
    return `<div class="qr-box">${VietQR.svg(VietQR.payload({ bin: b.bin, account: b.account, amount, note }))}
      <div class="qr-info"><b>${fmt(amount)}</b><span>${esc(VietQR.bankName(b.bin))} · ${esc(b.account)}</span><span>${esc(b.holder || "")}</span><small>Nội dung: ${esc(VietQR.plain(note))}</small></div></div>${typeof BankLink !== "undefined" ? BankLink.html(b, amount, note) : ""}`;
  }
  const myNote = () => `DN27 ${Cloud.alias() || ""} ${new Date().toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }).replace("/", "")}`;
  const qrAmount = value => parseAmount(/^\d+$/.test(value.trim()) ? value.trim() + "đ" : value);
  function payHtml(lead) {
    const b = bank(), me = mine(), amt = me.due || me.nextAmount;
    const form = lead ? `<details class="sub" ${VietQR.valid(b) ? "" : "open"}><summary>${VietQR.valid(b) ? "✏️ Sửa tài khoản nhận quỹ" : "➕ Nhập tài khoản nhận quỹ để mọi người quét QR"}</summary>
      <form id="bankForm" class="stack-form">
        <select id="bkBin">${BANKS.map(([k, n]) => `<option value="${k}" ${b && b.bin === k ? "selected" : ""}>${n}</option>`).join("")}</select>
        <input id="bkAcc" inputmode="numeric" maxlength="19" placeholder="Số tài khoản" value="${esc((b && b.account) || "")}">
        <input id="bkName" maxlength="50" placeholder="Tên chủ tài khoản (VD: HOANG VAN BAO)" value="${esc((b && b.holder) || "")}">
        <button>Lưu tài khoản</button><p class="team-err" id="bankErr"></p></form></details>` : "";
    if (!VietQR.valid(b)) return `<div class="card team-pay"><h3>💳 Chuyển khoản quỹ</h3><p class="hint">${lead ? "Nhập tài khoản nhận quỹ của nhóm, Sóng sẽ tạo mã QR có sẵn số tiền cho từng người." : "Trưởng nhóm chưa nhập tài khoản nhận quỹ."}</p>${form}</div>`;
    return `<div class="card team-pay"><h3>💳 Chuyển khoản quỹ</h3>
      <p class="hint">Quét QR, hoặc chọn app ngân hàng của bạn để mở thẳng màn chuyển tiền. Kiểm tra số tiền trước khi chuyển.</p>
      <div class="qr-amount"><label>Số tiền <input id="qrAmt" inputmode="numeric" value="${amt || ""}" placeholder="VD: 500000"></label></div>
      <div id="qrOut">${amt ? qrBlock(amt, myNote()) : '<p class="hint">Nhập số tiền để tạo mã.</p>'}</div>
      <button id="qrDone" class="primary">✅ Tôi đã chuyển xong, ghi khoản góp</button>
      <small class="hint">Thủ quỹ sẽ đối chiếu và bấm xác nhận khoản góp của bạn.</small>${form}</div>`;
  }
  function confirmHtml(lead) {
    const cf = confirms();
    if (lead) {
      const rows = [];
      for (const m of others()) for (const c of J(m.contribs, []).slice().reverse()) if (confirmationFor(cf, m.id, c) === undefined) rows.push({ m, c });
      return `<div class="card team-confirm"><h3>✅ Xác nhận khoản góp <small>${rows.length ? rows.length + " khoản chờ" : "đã đối chiếu hết"}</small></h3>
        <p class="hint">Đối chiếu sao kê trước khi xác nhận khoản góp.</p>
        ${rows.slice(0, 30).map(({ m, c }) => `<div class="cf-row"><span><b>${esc(m.name)}</b> · ${fmt(c.a)} · ${dmy(c.d)}</span>
          <span><button data-cf="1" data-u="${esc(m.id)}" data-d="${esc(c.d)}" data-a="${c.a}">Đã nhận</button><button class="ghost" data-cf="0" data-u="${esc(m.id)}" data-d="${esc(c.d)}" data-a="${c.a}">Không thấy</button></span></div>`).join("") || '<p class="hint">🙌 Không còn khoản nào chờ xác nhận.</p>'}
      </div>`;
    }
    const mine = (U().contributions || []).slice(-12).reverse();
    if (!mine.length) return "";
    return `<div class="card team-confirm"><h3>🧾 Khoản góp của bạn</h3>${mine.map((c) => { const v = confirmationFor(cf, Cloud.uid(), {d:c.date, a:c.amount});
      return `<div class="cf-row"><span>${fmt(c.amount)} · ${dmy(c.date)}</span><span class="st ${v === true ? "done" : v === false ? "late" : "wait"}">${v === true ? "✅ Thủ quỹ đã nhận" : v === false ? "❌ Thủ quỹ chưa thấy, hỏi lại nhé" : "⏳ Chờ xác nhận"}</span></div>`; }).join("")}</div>`;
  }
  function votesHtml() {
    const c = voteCounts(), ranked = Object.entries(c).filter(([id]) => CATALOG.find((i) => i.id === id)).sort((a, b) => b[1].length - a[1].length).slice(0, 10);
    const n = others().length, need = Math.max(2, Math.ceil(n / 2)), mine = (U().votes || []);
    const cats = [["place", "📍 Địa điểm"], ["photo", "📸 Check-in"], ["food", "🍜 Món ăn"], ["drink", "🥤 Đồ uống"]];
    const list = Season.rank([voteCat]);
    return `<div class="card team-votes"><h3>❤️ Cả nhóm muốn đi đâu</h3>
      ${ranked.map(([id, names]) => { const it = CATALOG.find((i) => i.id === id); return `<div class="vote-row"><span>${it.emoji} ${esc(it.name)}</span><span class="vote-n" title="${esc(names.join(", "))}">❤️ ${names.length}</span><div class="bar-wrap small"><i style="width:${pct(names.length, n)}%"></i></div></div>`; }).join("") || '<p class="hint">Chưa có bình chọn. Chạm tim để chọn điểm.</p>'}
      ${ranked.some(([, v]) => v.length >= need) ? `<button id="useVotes">➕ Thêm các điểm từ ${need} tim trở lên vào kế hoạch của tôi</button>` : ""}
      <details class="sub vote-pick" ${mine.length ? "" : "open"}><summary>❤️ Thả tim chỗ bạn muốn đi (${mine.length} đã chọn)</summary>
        <div class="vote-cats">${cats.map(([k, l]) => `<button type="button" data-vcat="${k}" class="${voteCat === k ? "on" : ""}">${l}</button>`).join("")}</div>
        <p class="hint">Xếp theo độ hợp ${Season.monthName()}. Bấm tim để chọn, bấm lại để bỏ.</p>
        ${list.map((r) => { const on = mine.includes(r.it.id), cnt = (c[r.it.id] || []).length;
          return `<div class="vote-item"><span>${r.it.emoji} ${esc(r.it.name)}<small class="${Season.label(r.v)}">${r.v >= 2 ? "✅ " : r.v <= -2 ? "⚠️ " : ""}${esc(r.why || "")}</small></span><button type="button" class="vote-btn2 ${on ? "on" : ""}" data-vote="${esc(r.it.id)}" aria-pressed="${on}">${on ? "❤️" : "🤍"} ${cnt}</button></div>`; }).join("")}
      </details></div>`;
  }
  function settle(list) {
    const bal = {};
    for (const x of list) {
      const among = (x.d.among || []).filter(Boolean); if (!among.length || !(x.d.amount > 0)) continue;
      bal[x.d.payer] = (bal[x.d.payer] || 0) + x.d.amount;
      const share = x.d.amount / among.length; for (const u of among) bal[u] = (bal[u] || 0) - share;
    }
    const pos = Object.entries(bal).filter(([, v]) => v > 500).map(([k, v]) => [k, v]).sort((a, b) => b[1] - a[1]);
    const neg = Object.entries(bal).filter(([, v]) => v < -500).map(([k, v]) => [k, -v]).sort((a, b) => b[1] - a[1]);
    const out = [];
    let i = 0, j = 0;
    while (i < pos.length && j < neg.length) {
      const t = Math.min(pos[i][1], neg[j][1]);
      out.push({ from: neg[j][0], to: pos[i][0], amount: Math.round(t / 1000) * 1000 });
      pos[i][1] -= t; neg[j][1] -= t;
      if (pos[i][1] < 500) i++; if (neg[j][1] < 500) j++;
    }
    return { bal, out: out.filter((x) => x.amount > 0) };
  }
  function expenseHtml(lead) {
    const ex = items("expense").sort((a, b) => b.up - a.up), ms = others(), total = ex.reduce((a, x) => a + (x.d.amount || 0), 0);
    const { out } = settle(ex);
    return `<div class="card team-exp"><h3>💸 Chia tiền trong chuyến <small>${ex.length ? fmt(total) : ""}</small></h3>
      <form id="expForm" class="stack-form">
        <input id="exDesc" maxlength="60" placeholder="Chi gì? VD: Hải sản tối 15/6">
        <input id="exAmt" inputmode="numeric" placeholder="Số tiền, VD: 1tr2 hoặc 1200000">
        <label>Ai trả <select id="exPayer">${ms.map((m) => `<option value="${esc(m.id)}" ${m.id === Cloud.uid() ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select></label>
        <details class="sub"><summary>Chia cho ai (mặc định cả nhóm)</summary><div class="chk">${ms.map((m) => `<label><input type="checkbox" name="exAmong" value="${esc(m.id)}" checked> ${esc(m.name)}</label>`).join("")}</div></details>
        <button>Thêm khoản chi</button><p class="team-err" id="expErr"></p></form>
      ${out.length ? `<div class="settle"><b>🔁 Cuối chuyến chuyển như sau:</b>${out.map((t) => `<div>${esc(nameOf(t.from))} → ${esc(nameOf(t.to))}: <b>${fmt(t.amount)}</b>${t.to === Cloud.uid() || t.from === Cloud.uid() ? " ⭐" : ""}</div>`).join("")}</div>` : ex.length ? '<p class="hint">🙌 Mọi người đang hoà, không ai nợ ai.</p>' : ""}
      ${ex.slice(0, 40).map((x) => `<div class="ex-row"><span><b>${esc(x.d.desc || "Khoản chi")}</b><small>${esc(nameOf(x.d.payer))} trả · chia ${(x.d.among || []).length} người · ${dmy(x.up)}</small></span><span>${fmt(x.d.amount)}${x.by === Cloud.uid() || lead ? ` <button class="kick" data-delitem="${esc(x.id)}" title="Xoá">✖</button>` : ""}</span></div>`).join("")}</div>`;
  }
  function tasksHtml(lead) {
    const ts = items("task").sort((a, b) => (!!a.d.done - !!b.d.done) || String(a.d.due || "9").localeCompare(String(b.d.due || "9")));
    const ms = others();
    return `<div class="card team-tasks"><h3>📋 Phân công <small>${ts.filter((t) => !t.d.done).length} việc chưa xong</small></h3>
      <form id="taskForm" class="stack-form">
        <input id="tkTitle" maxlength="80" placeholder="Việc gì? VD: Đặt 6 xe máy, mang loa">
        <label>Ai làm <select id="tkWho"><option value="">Chưa giao</option>${ms.map((m) => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join("")}</select></label>
        <label>Hạn <input id="tkDue" type="date"></label>
        <button>Thêm việc</button><p class="team-err" id="taskErr"></p></form>
      ${ts.map((t) => { const can = t.by === Cloud.uid() || lead || t.target === Cloud.uid();
        return `<div class="task-row ${t.d.done ? "done" : ""}"><label><input type="checkbox" data-done="${esc(t.id)}" ${t.d.done ? "checked" : ""} ${can ? "" : "disabled"}> <span>${esc(t.d.title)}</span></label>
          <small>${t.target ? "👤 " + esc(nameOf(t.target)) : "Chưa giao"}${t.d.due ? " · hạn " + t.d.due.split("-").reverse().join("/") : ""}${t.target === Cloud.uid() ? " · <b>việc của bạn</b>" : ""}</small>
          ${t.by === Cloud.uid() || lead ? `<button class="kick" data-delitem="${esc(t.id)}" title="Xoá">✖</button>` : ""}</div>`; }).join("") || '<p class="hint">Chưa có việc được giao.</p>'}</div>`;
  }
  function linksHtml(lead) {
    const ls = items("link").sort((a, b) => b.up - a.up);
    return `<div class="card team-links"><h3>📸 Album & link chung</h3>
      <p class="hint">Chia sẻ link album, vé hoặc đặt phòng cho nhóm.</p>
      <form id="linkForm" class="stack-form"><input id="lkTitle" maxlength="60" placeholder="Tên, VD: Album ảnh chuyến đi"><input id="lkUrl" type="url" maxlength="500" placeholder="https://…"><button>Thêm link</button><p class="team-err" id="linkErr"></p></form>
      ${ls.map((x) => `<div class="ex-row"><a href="${esc(x.d.url)}" target="_blank" rel="noopener noreferrer nofollow">🔗 ${esc(x.d.title || x.d.url)}</a><span><small>${esc(x.byName || "")}</small>${x.by === Cloud.uid() || lead ? ` <button class="kick" data-delitem="${esc(x.id)}" title="Xoá">✖</button>` : ""}</span></div>`).join("")}</div>`;
  }
  function settingsHtml() {
    const gp = st.group, req = st.requests || [];
    return `<details class="card team-settings" ${req.length ? "open" : ""}><summary>⚙️ Cài đặt nhóm (trưởng nhóm)${req.length ? ` <span class="pill">${req.length} người xin vào</span>` : ""}</summary>
      <label class="toggle"><span><b>Kiểu nhóm</b><small>Cặp đôi: Sóng nói chuyện lãng mạn, gợi ý hẹn hò</small></span><select id="setKind"><option value="friends" ${couple() ? "" : "selected"}>👥 Bạn bè</option><option value="couple" ${couple() ? "selected" : ""}>💑 Cặp đôi</option></select></label>
      <label class="toggle"><input type="checkbox" id="setApproval" ${gp.approval ? "checked" : ""}> <span><b>Duyệt thành viên mới</b><small>Người có mã nhóm phải chờ bạn duyệt mới vào được</small></span></label>
      ${req.map((r) => `<div class="cf-row"><span><b>${esc(r.name)}</b> <small>(${esc(r.alias || "")}) xin vào nhóm</small></span><span><button data-req="1" data-u="${esc(r.id)}" data-n="${esc(r.name)}">Duyệt</button><button class="ghost" data-req="0" data-u="${esc(r.id)}" data-n="${esc(r.name)}">Từ chối</button></span></div>`).join("")}
      <form id="meetForm" class="stack-form"><label>📍 Điểm hẹn trong chuyến <input id="meetIn" maxlength="120" value="${esc(gp.meet || "")}" placeholder="VD: 7h sáng ở sảnh khách sạn"></label><button>Lưu điểm hẹn</button></form>
      <button id="tripPreview" class="ghost">👀 Xem trước “chế độ đang đi” ở Tổng quan</button>
    </details>`;
  }
  function extraHtml(lead) {
    return `<div class="team-extra">${payHtml(lead)}${confirmHtml(lead)}${votesHtml()}${expenseHtml(lead)}${tasksHtml(lead)}${linksHtml(lead)}<div class="card"><h3>📍 Địa điểm nhóm</h3><button id="showGroupPlaces" class="ghost">Xem trong Khám phá</button></div>${lead ? settingsHtml() : ""}</div>`;
  }
  function bindExtra(el, lead) {
    const on = (sel, ev, fn) => { const x = el.querySelector(sel); if (x) x.addEventListener(ev, fn); };
    on("#bankForm", "submit", async (e) => { e.preventDefault(); const acc = $("#bkAcc").value.replace(/\D/g, ""), err = $("#bankErr");
      const b = { bin: $("#bkBin").value, account: acc, holder: VietQR.plain($("#bkName").value).toUpperCase() };
      if (!VietQR.valid(b)) { err.textContent = "Số tài khoản gồm 6–19 chữ số."; return; }
      err.textContent = "Đang lưu…";
      try { await Cloud.db.set("groups/" + g().code, { bank: JSON.stringify(b) }, { mask: ["bank"] }); st.group.bank = JSON.stringify(b); await post(`💳 Trưởng nhóm đã cập nhật tài khoản nhận quỹ: <b>${VietQR.bankName(b.bin)} · ${b.account}</b>. Vào tab Nhóm để quét QR góp quỹ nhé.`, "auto"); render(); refreshOverview(); }
      catch (x) { err.textContent = "Chưa lưu được (" + (x.code || x.message) + ")."; } });
    on("#qrAmt", "input", () => { const a = qrAmount($("#qrAmt").value); $("#qrOut").innerHTML = a > 0 && a <= 1e9 ? qrBlock(a, myNote()) : '<p class="hint">Nhập số tiền để tạo mã.</p>'; });
    on("#qrDone", "click", () => { const a = qrAmount($("#qrAmt").value);
      if (!Number.isSafeInteger(a) || a <= 0 || a > 1e9) return alert("Nhập số tiền đã chuyển nhé.");
      if (!confirm(`Ghi khoản góp ${fmt(a)}?`)) return;
      U().contributions.push({ amount: a, date: new Date().toISOString(), via: "qr" }); saveDb(); refreshAll();
      bot(`💸 Đã ghi <b>${fmt(a)}</b>. Thủ quỹ sẽ đối chiếu và xác nhận nhé.`); });
    el.querySelectorAll("[data-cf]").forEach((b) => (b.onclick = async () => {
      const ok = b.dataset.cf === "1", uid = b.dataset.u, d = b.dataset.d, a = +b.dataset.a;
      b.disabled = true;
      try { await putItem("confirm", { d, a, ok }, { id: "cf_" + uid + "_" + Date.parse(d), target: uid });
        if (ok) await post(Tone.say((couple() ? "couple" : "friends"), "confirm", { me: P().name || "Thủ quỹ", amt: fmt(a), who: nameOf(uid) }), "auto"); }
      catch (x) { b.disabled = false; alert("Chưa xác nhận được: " + (x.code || x.message)); } }));
    el.querySelectorAll("[data-vcat]").forEach((b) => (b.onclick = () => { voteCat = b.dataset.vcat; render(); const d = el.querySelector(".vote-pick"); if (d) d.open = true; }));
    el.querySelectorAll(".vote-btn2[data-vote]").forEach((b) => (b.onclick = () => { toggleVote(b.dataset.vote); render(); const d = el.querySelector(".vote-pick"); if (d) d.open = true; }));
    on("#useVotes", "click", () => {
      const c = voteCounts(), need = Math.max(2, Math.ceil(others().length / 2)), u = U(), added = [];
      for (const [id, names] of Object.entries(c)) { const it = CATALOG.find((i) => i.id === id); if (it && names.length >= need && !u.plan[id]) { u.plan[id] = 1; added.push(it.emoji + " " + it.name); } }
      if (!added.length) return alert("Các điểm nhiều tim đã có trong kế hoạch của bạn rồi.");
      saveDb(); refreshAll();
      bot(`➕ Đã thêm vào kế hoạch: ${added.map(esc).join(", ")}. Quỹ mới của bạn: <b>${fmt(computePlan(u).fund)}</b>.`);
      alert("Đã thêm " + added.length + " điểm vào kế hoạch của bạn.");
    });
    on("#expForm", "submit", async (e) => { e.preventDefault(); const err = $("#expErr");
      const amount = parseAmount($("#exAmt").value) || +$("#exAmt").value.replace(/\D/g, ""), desc = $("#exDesc").value.trim();
      const among = [...el.querySelectorAll('input[name="exAmong"]:checked')].map((x) => x.value);
      if (!(amount >= 1000)) { err.textContent = "Nhập số tiền, VD 350k."; return; }
      if (!among.length) { err.textContent = "Chọn ít nhất 1 người để chia."; return; }
      err.textContent = "Đang thêm…";
      try { await putItem("expense", { desc: desc || "Khoản chi", amount, payer: $("#exPayer").value, among }); }
      catch (x) { err.textContent = "Chưa thêm được (" + (x.code || x.message) + ")."; } });
    on("#taskForm", "submit", async (e) => { e.preventDefault(); const err = $("#taskErr"), title = $("#tkTitle").value.trim();
      if (!title) { err.textContent = "Ghi tên việc nhé."; return; }
      err.textContent = "Đang thêm…";
      try { const who = $("#tkWho").value; await putItem("task", { title, due: $("#tkDue").value || "", done: false }, { target: who });
        if (who) await post(Tone.say((couple() ? "couple" : "friends"), "task", { me: P().name || "Trưởng nhóm", who: nameOf(who), title: esc(title), due: $("#tkDue").value ? " (hạn " + $("#tkDue").value.split("-").reverse().join("/") + ")" : "" }), "auto"); }
      catch (x) { err.textContent = "Chưa thêm được (" + (x.code || x.message) + ")."; } });
    el.querySelectorAll("[data-done]").forEach((b) => (b.onchange = async () => { const t = st.items.get(b.dataset.done);
      try { await putItem("task", { ...t.d, done: b.checked }, { id: t.id }); if (b.checked) post(Tone.say((couple() ? "couple" : "friends"), "taskDone", { me: P().name || "Một bạn", title: t.d.title, partner: partnerOf(Cloud.uid()) }), "auto").catch(() => {}); }
      catch { b.checked = !b.checked; } }));
    el.querySelectorAll("[data-delitem]").forEach((b) => (b.onclick = async () => { const x = st.items.get(b.dataset.delitem);
      if (!x || !confirm("Xoá mục này?")) return;
      try { await putItem(x.kind, x.d, { id: x.id, del: true }); } catch (e) { alert("Chưa xoá được: " + (e.code || e.message)); } }));
    on("#linkForm", "submit", async (e) => { e.preventDefault(); const err = $("#linkErr"), url = $("#lkUrl").value.trim();
      let ok = false; try { ok = new URL(url).protocol === "https:"; } catch {}
      if (!ok) { err.textContent = "Link cần bắt đầu bằng https://"; return; }
      err.textContent = "Đang thêm…";
      try { await putItem("link", { title: $("#lkTitle").value.trim(), url }); } catch (x) { err.textContent = "Chưa thêm được (" + (x.code || x.message) + ")."; } });
    on("#setKind", "change", async (e) => { const k = e.target.value; try { await Cloud.db.set("groups/" + g().code, { kind: k }, { mask: ["kind"] }); st.group.kind = k;
      await post(k === "couple" ? "💑 Nhóm đã chuyển sang chế độ <b>cặp đôi</b>. Từ giờ Sóng sẽ ngọt ngào hơn với hai bạn nha 💕" : "👥 Nhóm đã chuyển sang chế độ <b>bạn bè</b>.", "auto"); render(); refreshOverview(); } catch (x) { alert("Chưa đổi được: " + (x.code || x.message)); } });
    on("#setApproval", "change", async (e) => { try { await Cloud.db.set("groups/" + g().code, { approval: e.target.checked }, { mask: ["approval"] }); st.group.approval = e.target.checked; } catch { e.target.checked = !e.target.checked; } });
    el.querySelectorAll("[data-req]").forEach((b) => (b.onclick = () => decide(b.dataset.u, b.dataset.n, b.dataset.req === "1").catch((x) => alert("Chưa làm được: " + (x.code || x.message)))));
    on("#meetForm", "submit", async (e) => { e.preventDefault(); const v = $("#meetIn").value.trim().slice(0, 120);
      try { await Cloud.db.set("groups/" + g().code, { meet: v }, { mask: ["meet"] }); st.group.meet = v; if (v) await post(Tone.say((couple() ? "couple" : "friends"), "meet", { v }), "auto"); render(); refreshOverview(); } catch (x) { alert("Chưa lưu được: " + (x.code || x.message)); } });
    on("#showGroupPlaces", "click", () => CustomPlaces.showGroup());
    on("#tripPreview", "click", () => { try { sessionStorage.setItem("song.tripPreview", "1"); } catch {} refreshPanels("overview"); switchTab("overview"); });
  }

  /* ---------- giao diện tab Nhóm ---------- */
  const box = () => $("#adminBody");
  function render() {
    try { noteNewMessages(); } catch {}
    const el = box();
    if (!el || !U()) return;
    // giữ chữ đang gõ, ô đang chọn và mục đang mở khi làm mới
    const keep = { t: $("#tinput") && $("#tinput").value, j: $("#joinCode") && $("#joinCode").value, focus: document.activeElement && document.activeElement.id, legacy: el.querySelector("details.legacy[open]") };
    const vals = [...el.querySelectorAll("input[id]:not([type=checkbox]), select[id]")].filter((x) => x.value).map((x) => [x.id, x.value]);
    const opened = [...el.querySelectorAll("details[open]")].map((d) => d.className);
    renderInner(el);
    for (const [id, v] of vals) { const x = document.getElementById(id); if (x && el.contains(x) && x.value !== v && id !== "qrAmt" || (x && id === "qrAmt" && x.value !== v)) { x.value = v; if (id === "qrAmt") x.dispatchEvent(new Event("input")); } }
    for (const c of opened) { const d = el.querySelector("details." + c.trim().split(/\s+/).join(".")); if (d) d.open = true; }
    if (keep.t && $("#tinput")) $("#tinput").value = keep.t;
    if (keep.j && $("#joinCode")) $("#joinCode").value = keep.j;
    if (keep.focus && document.getElementById(keep.focus) && ["tinput", "joinCode", "groupName", "groupSize", "qrAmt", "exDesc", "exAmt", "tkTitle", "lkTitle", "lkUrl", "meetIn", "bkAcc", "bkName"].includes(keep.focus)) document.getElementById(keep.focus).focus();
    if (keep.legacy && el.querySelector("details.legacy")) el.querySelector("details.legacy").open = true;
    if (el.querySelector("#legacyBody") && typeof renderAdmin === "function" && !rendering) { rendering = true; try { renderAdmin(); } finally { rendering = false; } }
  }
  let rendering = false;
  function renderInner(el) {
    const tab = document.querySelector('.tab[data-tab="admin"]');
    tab.hidden = false;
    const gr = g();
    if (!Cloud.active()) {
      el.innerHTML = `<div class="card team-empty"><h3>👥 Nhóm đi Đà Nẵng</h3><p>Kiểm tra mạng rồi đăng nhập để vào nhóm.</p></div>${legacy()}`;
      return;
    }
    if (!gr) {
      el.innerHTML = `
        <div class="team-start">
          <div class="card"><h3>🔑 Vào nhóm</h3><p>Dùng mã 6 ký tự từ trưởng nhóm.</p>
            <form id="joinForm" class="inline-form"><input id="joinCode" maxlength="8" placeholder="VD: DN7K2Q" autocapitalize="characters" autocomplete="off" /><button>Vào nhóm</button></form>
            <small class="hint">Thành viên sẽ thấy tên, số tiền đã góp và tiến độ của bạn.</small><p class="team-err" id="joinErr"></p></div>
          <div class="card"><h3>👑 Tạo nhóm</h3><p>Lấy mã mời và theo dõi tiến độ góp.</p>
            <form id="createForm" class="inline-form"><input id="groupName" maxlength="40" placeholder="Tên nhóm, VD: Đà Nẵng hè 2027" /><input id="groupSize" type="number" min="1" max="100" placeholder="Số người" /><select id="groupKind"><option value="friends">👥 Nhóm bạn bè</option><option value="couple">💑 Cặp đôi (2 người)</option></select><button>Tạo nhóm</button></form><p class="team-err" id="createErr"></p></div>
        </div>${typeof VoteApp !== "undefined" ? VoteApp.card() : ""}${legacy()}`;
      $("#joinForm").onsubmit = async (e) => { e.preventDefault(); const err = $("#joinErr"); err.textContent = "Đang vào nhóm…";
        try { const r = await join($("#joinCode").value); err.textContent = ""; bot(joinText(r)); } catch (x) { err.textContent = x.message; } };
      $("#createForm").onsubmit = async (e) => { e.preventDefault(); const err = $("#createErr"), name = $("#groupName").value.trim(), size = +$("#groupSize").value || null, kind = $("#groupKind").value;
        if (!name) { err.textContent = "Bạn đặt tên nhóm nhé."; return; }
        err.textContent = "Đang tạo nhóm…";
        try { await create(name, size, kind); err.textContent = ""; await load(); } catch (x) { err.textContent = x.message; } };
      return;
    }
    if (gr.pending) {
      el.innerHTML = `<div class="card team-empty"><h3>⏳ Đang chờ duyệt</h3><p>Trưởng nhóm <b>${esc(gr.name)}</b> đang duyệt yêu cầu của bạn.</p><button id="cancelReq" class="ghost">Huỷ yêu cầu</button></div>`;
      $("#cancelReq").onclick = async () => { await Cloud.db.del(`groups/${gr.code}/requests/${Cloud.uid()}`).catch(() => {}); delete U().group; saveDb(); render(); };
      return;
    }
    if (!st || (!st.group && !st.error)) { el.innerHTML = `<div class="card"><p>Đang tải nhóm…</p></div>`; return; }
    if (st.error) { el.innerHTML = `<div class="card"><p>${st.error}</p><button id="forgetGroup">Bỏ nhóm này</button></div>`; $("#forgetGroup").onclick = () => { delete U().group; st = null; saveDb(); render(); }; return; }
    refreshMySummary();
    const ms = [...st.members].sort((a, b) => (b.id === st.group.ownerUid) - (a.id === st.group.ownerUid) || pct(b.paid, b.fund) - pct(a.paid, a.fund));
    const lead = isLeader();
    const seen = U().groupSeen || 0;
    el.innerHTML = `
      <div class="card team-head">
        <div><small>${couple() ? "CẶP ĐÔI 💑" : "NHÓM"}</small><h3>${esc(st.group.name)}</h3><span class="members-count">${couple() ? `💕 ${ms.map((m) => esc(m.name)).join(" & ")}` : `👥 ${ms.length}${st.group.size ? "/" + st.group.size : ""} thành viên`}</span>${st.offline ? ' <span class="pill">⚠️ Mất kết nối</span>' : ""}</div>
        <div class="code-box"><small>Mã nhóm</small><b>${esc(g().code)}</b><button id="copyCode">${navigator.share ? "Gửi mã" : "Sao chép"}</button></div>
        ${(() => { const t = totals(), me = mine(); return `<div class="team-fund">
          <div class="rowline"><span>${couple() ? "Hai bạn cần góp" : `Cả nhóm cần góp${t.size ? ` (${t.size} người)` : ""}`}</span><b>${fmt(t.need)}</b></div>
          <div class="bar-wrap"><i style="width:${pct(t.covered, t.need)}%"></i></div>
          <small>✅ ${couple() ? "Đã nhận vào quỹ" : "Trưởng nhóm đã duyệt"} <b>${fmt(t.confirmed)}</b>${t.covered < t.confirmed ? ` · ${fmt(t.covered)} tính vào mục tiêu` : ""} (${pct(t.covered, t.need)}%)${t.pending ? ` · ⏳ chờ duyệt ${fmt(t.pending)}` : ""}${t.missing > 0 ? ` · ${t.missing} người chưa vào nhóm hoặc chưa lập kế hoạch, tạm tính ${fmt(t.avg)}/người` : ""}</small>
          <div class="my-share"><span>🙋 Phần của bạn</span><b>${fmt(me.fund)}</b><small>Đã duyệt ${fmt(me.ok)}${me.wait ? ` · chờ duyệt ${fmt(me.wait)}` : ""} · còn phải góp <b>${fmt(me.left)}</b>${me.due > 0 ? ` · kỳ này ${fmt(me.due)}` : ""}</small></div>
          ${isLeader() && t.pending ? `<button class="pending-go" id="goPending">🔔 Có khoản chờ duyệt (${fmt(t.pending)}) · Duyệt ngay</button>` : ""}
        </div>`; })()}
      </div>
      <div class="team-grid">
        <div class="card team-list"><h3>${couple() ? "💕 Hai bạn" : lead ? "Tiến độ từng thành viên" : "Thành viên"}</h3>
          ${ms.map((m) => { const s = status(m), pc = pct(m.paid, m.fund); return `<div class="member">
            <i class="avatar">${esc(initials(m.name))}</i>
            <div class="m-main"><b>${esc(m.name)}${m.id === st.group.ownerUid ? ' <span class="crown">👑</span>' : ""}${m.id === Cloud.uid() ? ' <small>(bạn)</small>' : ""}</b>
              <div class="bar-wrap small"><i style="width:${pc}%"></i></div>
              <small>${m.onboarded ? `Đã ghi ${fmt(m.paid)} / ${fmt(m.fund)} · ${pc}%` : "Chưa lập kế hoạch"} · <span class="st ${s.cls}">${s.text}</span></small>
              ${items("confirm").some((x) => x.target === m.id) ? `<small class="upd">✔ Thủ quỹ xác nhận ${fmt(confirmedOf(m))}</small>` : ""}
              <small class="upd">Cập nhật ${new Date(m.updatedAt).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}</small></div>
            ${lead && m.id !== Cloud.uid() ? `<button class="kick" data-kick="${esc(m.id)}" data-name="${esc(m.name)}" title="Mời ra khỏi nhóm">✖</button>` : ""}
          </div>`; }).join("")}
        </div>
        <div class="card team-chat"><h3>💬 Trò chuyện nhóm</h3>
          <div class="tmsgs" id="tmsgs">${st.msgs.map((x) => `<div class="tmsg ${x.kind !== "user" ? "bot" : x.uid === Cloud.uid() ? "me" : ""} ${x.at > seen && x.uid !== Cloud.uid() ? "new" : ""}">
            <span class="who">${x.kind !== "user" ? "🌊 Sóng" + (x.uid && x.uid !== Cloud.uid() && st.members.find((m) => m.id === x.uid) ? " · từ " + esc(st.members.find((m) => m.id === x.uid).name) : "") : esc(x.name)} · ${new Date(x.at).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}</span><div class="txt">${safeText(x)}</div></div>`).join("") || '<p class="hint">Chưa có tin nhắn.</p>'}</div>
          <div class="tchips">${(couple() ? [["sweet", "💌 Gửi lời ngọt ngào"], ["date", "🌅 Gợi ý hẹn hò"], ["summary", "💑 Quỹ của hai đứa"], ...(lead ? [["remind", "💗 Nhắc nhẹ người ấy"]] : [])] : lead ? [["hype", "🔥 Hô khẩu hiệu"], ["ideas", "🎉 Gợi ý quẩy"], ["summary", "📊 Tổng kết nhóm"], ["remind", "📣 Nhắc người chậm góp"], ["praise", "👏 Khen người đúng lịch"], ["members", "👥 Danh sách"]] : [["hype", "🔥 Hô khẩu hiệu"], ["ideas", "🎉 Gợi ý quẩy"], ["summary", "📊 Tiến độ nhóm"], ["members", "👥 Ai trong nhóm"]]).map(([k, l]) => `<button data-tact="${k}">${l}</button>`).join("")}</div>
          <form id="tform" class="inline-form"><input id="tinput" maxlength="500" placeholder="${couple() ? "Nhắn cho người ấy…" : "Nhắn cả nhóm…"}" autocomplete="off" /><button>Gửi</button></form>
        </div>
      </div>
      ${extraHtml(lead)}
      <p class="team-foot"><button class="link-btn" id="leaveGroup">Rời nhóm</button></p>${lead ? legacy() : ""}`;
    bindExtra(el, lead);
    const tm = $("#tmsgs"); tm.scrollTop = tm.scrollHeight;
    const newest = Math.max(0, ...st.msgs.map((x) => x.at));
    if (document.querySelector("#admin.active") && newest > seen) { U().groupSeen = newest; badge(0); }
    const gp = $("#goPending"); if (gp) gp.onclick = () => el.querySelector(".team-confirm")?.scrollIntoView({ behavior: "smooth", block: "start" });
    $("#copyCode").onclick = async () => { const text = `Vào nhóm "${st.group.name}" trên app Việt Nam để cùng góp quỹ đi ${SongTrip.name()}: mở ${APP_URL} → tạo tài khoản → nhập mã nhóm ${g().code}`;
      try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); $("#copyCode").textContent = "Đã chép ✓"; } } catch {} };
    $("#tform").onsubmit = (e) => { e.preventDefault(); const v = $("#tinput").value; $("#tinput").value = ""; send(v); };
    el.querySelectorAll("[data-tact]").forEach((b) => (b.onclick = () => action(b.dataset.tact)));
    el.querySelectorAll("[data-kick]").forEach((b) => (b.onclick = () => { if (confirm(`Mời ${b.dataset.name} ra khỏi nhóm?`)) kick(b.dataset.kick, b.dataset.name); }));
    $("#leaveGroup").onclick = () => { if (confirm("Rời khỏi nhóm này?")) leave(); };
    const unread = st.msgs.filter((x) => x.at > (U().groupSeen || 0) && x.uid !== Cloud.uid()).length;
    const cf = confirms();
    const pendN = isLeader() ? others().reduce((a, m) => a + J(m.contribs, []).filter(c => confirmationFor(cf, m.id, c) === undefined).length, 0) : 0;
    if (!document.querySelector("#admin.active")) badge(unread + pendN); else if (pendN) badge(pendN);
  }
  function badge(n) {
    const tab = document.querySelector('.tab[data-tab="admin"]');
    let b = tab.querySelector(".badge");
    if (!n) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("i"); b.className = "badge"; tab.appendChild(b); }
    b.textContent = n > 9 ? "9+" : n;
  }
  // cách cũ: nhập tệp tiến độ (không cần mạng), chỉ cho trưởng nhóm
  function legacy() {
    if (U().role !== "admin") return "";
    return `<details class="card legacy"><summary>Nhập tệp tiến độ ngoại tuyến</summary><div id="legacyBody"></div></details>`;
  }

  function start() {
    clearInterval(timer);
    lastPaid = U() ? paid(U()) : null;
    render();
    let pending = null;
    try { pending = sessionStorage.getItem("song.pendingGroup"); sessionStorage.removeItem("song.pendingGroup"); } catch {}
    if (pending && !g()) join(pending).then((r) => bot(joinText(r))).catch((e) => bot("Chưa vào được nhóm: " + esc(e.message) + " Bạn nhập lại mã ở tab <b>Nhóm</b> nhé."));
    if (g() && g().pending) checkApproved();
    else if (g()) { pushMe(true); load(); }
    // Đang mở tab Nhóm: hỏi tin mới mỗi 15 giây, cả nhóm mỗi phút. Không mở: 2 phút một lần cho số tin chưa đọc
    let tick = 0;
    timer = setInterval(() => {
      if (!g()) return;
      tick++;
      if (document.hidden) { if (tick % 8 === 0 && !g().pending) load(); return; }
      if (g().pending) { if (tick % 2 === 0) checkApproved(); return; }
      const open = !!document.querySelector("#admin.active");
      if (open && tick % 4 !== 0) loadNew();
      else if (open || tick % 8 === 0) { onSave().catch(() => {}); load(); }
    }, 15000);
  }
  function summaryForOverview() {
    if (!g()) return null;
    if (!st || !st.members) return { name: g().name, count: null };
    refreshMySummary();
    const on = st.members.filter((m) => m.onboarded);
    const t = totals(), me = mine();
    return { name: st.group.name, count: st.members.length, size: st.group.size, pct: pct(t.covered, t.need), late: on.filter((m) => status(m).cls === "late").length, need: t.need, confirmed: t.confirmed, covered:t.covered, pending: t.pending, mine: me, leader: isLeader() };
  }
  function tripInfo() {
    if (!st || !st.group) return null;
    return { meet: st.group.meet || "", tasks: items("task").filter((t) => t.target === Cloud.uid() && !t.d.done).map((t) => t.d),
      owe: settle(items("expense")).out.filter((t) => t.from === Cloud.uid() || t.to === Cloud.uid()).map((t) => ({ ...t, fromName: nameOf(t.from), toName: nameOf(t.to) })) };
  }
  function toggleVote(id) {
    if (couple() && !(U().votes || []).includes(id) && others().some((m) => m.id !== Cloud.uid() && J(m.votes, []).includes(id))) {
      const it = CATALOG.find((i) => i.id === id);
      if (it) post(`💞 Tâm đầu ý hợp! Cả hai đều muốn đến <b>${it.emoji} ${it.name}</b>. Sóng ghi vào danh sách hẹn hò nha 🌅`, "auto").catch(() => {});
    }
    const u = U(); u.votes = u.votes || [];
    const i = u.votes.indexOf(id);
    if (i >= 0) u.votes.splice(i, 1); else if (u.votes.length < 40) u.votes.push(id);
    saveDb();
    return i < 0;
  }
  function votesFor(id) {
    let n = 0;
    for (const m of others()) if (m.id !== Cloud.uid() && J(m.votes, []).includes(id)) n++;
    return n + ((U().votes || []).includes(id) ? 1 : 0);
  }
  function topVotes(n) { return Object.entries(voteCounts()).map(([k, v]) => [k, v.length]).sort((a, b) => b[1] - a[1]).slice(0, n); }
  const isCouple = () => couple();
  const reset = () => { st = null; busy = false; lastPushed = ""; badge(0); if (Cloud.active() && U()) start(); else render(); };
  return { reset, merged, placeGroup, savePlace, isCouple, topVotes, start, render, load, join, joinText, create, onSave, summaryForOverview, mine: g, botReply, bank, qrBlock, myNote, tripInfo, toggleVote, votesFor };
})();

// Mỗi lần lưu hồ sơ: cập nhật tiến độ của mình lên nhóm (và báo nhóm nếu vừa góp tiền)
{
  const _saveDb = saveDb;
  saveDb = function () {
    const user = U(), r = _saveDb.apply(this, arguments);
    Promise.resolve(r).then(() => { if (user && U() === user && !failed) return Team.onSave(); }).catch(() => {});
    return r;
  };
}
// Chờ đăng nhập xong và nối được máy chủ thì bật nhóm
{
  let started = false;
  setInterval(() => {
    if (!U()) return;
    if (!started && Cloud.active()) { started = true; Team.start(); }
    else if (!started) Team.render();
  }, 1500);
}
// Mở tab Nhóm thì tải ngay
document.querySelector('.tab[data-tab="admin"]').addEventListener("click", () => Team.load());
