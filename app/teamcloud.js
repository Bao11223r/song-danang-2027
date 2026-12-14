/* Nhóm online: trưởng nhóm tạo nhóm có mã số, thành viên nhập mã để vào nhóm.
   Mỗi người tự gửi bản tóm tắt tiến độ của mình (tên, đã góp, mục tiêu, có đúng lịch không) lên nhóm.
   Khung trò chuyện chung có Sóng tự động: chào người mới, báo khi có người góp, điểm danh hằng ngày, trả lời câu hỏi. */
const Team = (() => {
  const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let st = null, timer = null, busy = false, lastPushed = "", sending = false;
  const g = () => (U() && U().group) || null;
  const today = () => new Date().toLocaleDateString("sv-SE");
  const pct = (a, b) => (b ? Math.min(100, Math.round((a / b) * 100)) : 0);
  const initials = (n) => (n || "?").trim().split(/\s+/).slice(-1)[0].slice(0, 1).toUpperCase();
  const isLeader = () => st && st.group && Cloud.uid() === st.group.ownerUid;
  // Tin nhắn trên máy chủ ai trong nhóm cũng ghi được, nên luôn coi là chữ thường:
  // tin của người dùng hiện y nguyên chữ, tin của Sóng chỉ giữ lại in đậm và xuống dòng.
  const safeBot = (s) => esc(String(s || "")).replace(/&lt;(\/?)b&gt;/g, "<$1b>").replace(/&lt;br\s*\/?&gt;/g, "<br>");
  const safeText = (x) => x.kind === "user" ? esc(String(x.text || "")).replace(/\n/g, "<br>") : safeBot(x.text);
  const cleanCode = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

  function mySummary() {
    const u = U(), p = P();
    const on = !!p.onboarded;
    const fund = on ? computePlan(u).fund : 0, pd = paid(u);
    const rows = on ? schedule(u) : [];
    const due = on ? dueNow(u) : 0, per = rows.length ? rows[0].amount : 0;
    const next = rows.find((r) => !r.done);
    return { name: p.name || Cloud.alias() || "Thành viên", alias: Cloud.alias() || "", paid: pd, fund, due, per,
      unit: on ? FREQ_OPTIONS[freqOf(u)].unit : "", next: next ? `${next.date.getFullYear()}-${String(next.date.getMonth() + 1).padStart(2, "0")}-${String(next.date.getDate()).padStart(2, "0")}` : "",
      onboarded: on, updatedAt: Date.now() };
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
    if (!gr || !Cloud.active() || busy) return;
    busy = true;
    try {
      const [group, members, msgs] = await Promise.all([
        Cloud.db.get("groups/" + gr.code),
        Cloud.db.list(`groups/${gr.code}/members`),
        st && st.msgs && st.msgs.length ? Cloud.db.since("groups/" + gr.code, "messages", "at", st.msgs[st.msgs.length - 1].at).then((x) => st.msgs.concat(x).slice(-120))
          : Cloud.db.list(`groups/${gr.code}/messages`, "orderBy=at%20desc&pageSize=50").then((x) => x.reverse()),
      ]);
      if (!group) { st = { error: "Nhóm không còn tồn tại." }; return; }
      if (!members.some((m) => m.id === Cloud.uid())) { st = { error: "Bạn đã được mời ra khỏi nhóm này." }; return; }
      st = { group, members, msgs };
      await dailyDigest();
    } catch (e) { st = { ...(st || {}), offline: true }; }
    finally { busy = false; render(); }
  }
  // Chỉ hỏi tin nhắn mới (không có tin mới thì chỉ tốn 1 lượt đọc)
  async function loadNew() {
    const gr = g();
    if (!gr || !Cloud.active() || busy || !st || !st.msgs) return load();
    busy = true;
    try {
      const after = st.msgs.length ? st.msgs[st.msgs.length - 1].at : 0;
      const x = await Cloud.db.since("groups/" + gr.code, "messages", "at", after);
      if (!x.length) return;
      st.msgs = st.msgs.concat(x).slice(-120);
      // có người vừa góp hoặc vào nhóm thì cập nhật luôn danh sách
      if (x.some((m) => m.kind === "auto")) { busy = false; return load(); }
    } catch { st.offline = true; }
    finally { busy = false; render(); }
  }
  async function pushMe(force) {
    const gr = g();
    if (!gr || !Cloud.active()) return;
    const me = mySummary();
    const sig = JSON.stringify({ ...me, updatedAt: 0 });
    if (!force && sig === lastPushed) return;
    lastPushed = sig;
    try { await Cloud.db.set(`groups/${gr.code}/members/${Cloud.uid()}`, { ...me, role: gr.leader ? "leader" : "member" }); }
    catch { lastPushed = ""; }
  }
  async function post(text, kind = "user") {
    const gr = g();
    if (!gr || !Cloud.active()) return;
    await Cloud.db.add(`groups/${gr.code}/messages`, { uid: Cloud.uid(), name: kind === "user" ? (P().name || Cloud.alias()) : "Sóng", text: String(text).slice(0, 800), kind, at: Date.now() });
  }

  async function create(name, size) {
    if (!Cloud.active()) throw Error("Cần kết nối máy chủ để tạo nhóm.");
    for (let i = 0; i < 6; i++) {
      const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
      try {
        await Cloud.db.set("groups/" + code, { name, size: size || null, ownerUid: Cloud.uid(), ownerName: P().name || Cloud.alias(), createdAt: Date.now(), lastDigest: "" }, { mustNotExist: true });
        U().group = { code, name, leader: true };
        U().role = "admin";
        saveDb();
        await pushMe(true);
        await post(`🎉 ${P().name || "Trưởng nhóm"} đã tạo nhóm “${name}”. Mã nhóm là <b>${code}</b>, gửi mã này cho mọi người để vào nhóm nhé.`, "auto");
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
    U().group = { code, name: group.name, leader: group.ownerUid === Cloud.uid() };
    saveDb();
    await pushMe(true);
    const members = await Cloud.db.list(`groups/${code}/members`).catch(() => []);
    await post(`👋 ${P().name || Cloud.alias()} vừa vào nhóm. Nhóm hiện có ${members.length}${group.size ? "/" + group.size : ""} người.`, "auto");
    lastPaid = paid(U());
    await load();
    return group.name;
  }
  async function leave() {
    const gr = g();
    if (!gr) return;
    try { await post(`🚪 ${P().name || Cloud.alias()} đã rời nhóm.`, "auto"); await Cloud.db.del(`groups/${gr.code}/members/${Cloud.uid()}`); } catch {}
    delete U().group; st = null; saveDb(); render();
  }
  async function kick(uid, name) {
    const gr = g();
    await Cloud.db.del(`groups/${gr.code}/members/${uid}`);
    await post(`Trưởng nhóm đã mời ${name} ra khỏi nhóm.`, "auto");
    await load();
  }

  /* ---------- Sóng trong nhóm ---------- */
  const others = () => (st && st.members) || [];
  function summaryText() {
    const ms = others(), on = ms.filter((m) => m.onboarded);
    const p = on.reduce((a, m) => a + Math.min(m.paid, m.fund), 0), f = on.reduce((a, m) => a + m.fund, 0);
    const done = on.filter((m) => m.paid >= m.fund).length, late = on.filter((m) => status(m).cls === "late");
    const size = st.group.size;
    return `📊 <b>Tổng kết nhóm</b>: ${ms.length}${size ? "/" + size : ""} người trong nhóm. Quỹ chung đã góp <b>${fmt(p)}</b> / ${fmt(f)} (${pct(p, f)}%).` +
      `<br>✅ Đã đủ: ${done} người · ⏳ Đang chậm: ${late.length} người` +
      (late.length ? `<br>Chậm: ${late.map((m) => `${m.name} (thiếu ${fmt(m.due)})`).join(", ")}` : "") +
      (ms.length - on.length ? `<br>Chưa lập kế hoạch: ${ms.filter((m) => !m.onboarded).map((m) => m.name).join(", ")}` : "");
  }
  function remindText() {
    const late = others().filter((m) => ["late", "soon"].includes(status(m).cls));
    if (!late.length) return "🙌 Cả nhóm đang đúng lịch góp, không ai cần nhắc. Giữ phong độ nhé!";
    return `📣 <b>Nhắc góp quỹ</b> từ trưởng nhóm:<br>` + late.map((m) => `• ${m.name}: cần góp <b>${fmt(m.due)}</b>${m.next ? " (hạn " + m.next.split("-").reverse().join("/") + ")" : ""}`).join("<br>") +
      `<br>Góp xong nhắn Sóng “góp …” trong mục Trò chuyện để cập nhật nhé 💪`;
  }
  function praiseText() {
    const done = others().filter((m) => m.onboarded && m.paid >= m.fund);
    const good = others().filter((m) => status(m).cls === "ok");
    if (!done.length && !good.length) return "Chưa có ai đúng lịch để khen, cố lên cả nhóm ơi! 💪";
    return `👏 <b>Bảng vàng</b>: ${done.length ? "đã góp đủ: " + done.map((m) => m.name).join(", ") + ". " : ""}${good.length ? "Đúng lịch: " + good.map((m) => m.name).join(", ") + "." : ""}`;
  }
  function membersText() {
    const ms = others();
    return `👥 Nhóm có <b>${ms.length}${st.group.size ? "/" + st.group.size : ""}</b> người: ` + ms.map((m) => m.name + (m.id === st.group.ownerUid ? " (trưởng nhóm)" : "")).join(", ") + ".";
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
    if (/^@?song\b|^soi\b/.test(t)) return "Mình nghe nè! Hỏi mình “tiến độ nhóm”, “ai chưa góp”, “bao nhiêu người”" + (isLeader() ? ", hoặc “nhắc mọi người”." : ".");
    return null;
  }
  async function send(text) {
    if (sending || !text.trim()) return;
    sending = true;
    try {
      await post(text.trim(), "user");
      const reply = botReply(text);
      if (reply) await post(reply, "bot");
    } finally { sending = false; await loadNew(); }
  }
  async function action(kind) {
    const text = { summary: summaryText, remind: remindText, praise: praiseText, members: membersText }[kind]();
    await post(text, "bot");
    await loadNew();
  }
  // Mỗi ngày trưởng nhóm mở app thì Sóng điểm danh một lần
  async function dailyDigest() {
    if (!isLeader() || st.group.lastDigest === today() || others().length < 2) return;
    st.group.lastDigest = today();
    try {
      await Cloud.db.set("groups/" + g().code, { lastDigest: today() }, { mask: ["lastDigest"] });
      await post("☀️ <b>Điểm danh quỹ hôm nay</b><br>" + summaryText().replace("📊 <b>Tổng kết nhóm</b>: ", ""), "bot");
      st.msgs = await Cloud.db.list(`groups/${g().code}/messages`, "orderBy=at%20desc&pageSize=80").then((x) => x.reverse());
    } catch {}
  }
  // Báo cho nhóm khi mình vừa góp tiền
  let lastPaid = null;
  async function onSave() {
    if (!g() || !Cloud.active()) return;
    const u = U(), now = paid(u);
    if (lastPaid === null) lastPaid = now;
    const added = now - lastPaid;
    await pushMe();
    if (added > 0 && P().onboarded) {
      const fund = computePlan(u).fund;
      await post(now >= fund ? `🎉 ${P().name} vừa góp ${fmt(added)} và đã <b>góp đủ quỹ</b>! Tuyệt vời!`
        : `💸 ${P().name} vừa góp <b>${fmt(added)}</b>, đạt ${pct(now, fund)}% (${fmt(now)} / ${fmt(fund)}).`, "auto").catch(() => {});
    }
    lastPaid = now;
  }

  /* ---------- giao diện tab Nhóm ---------- */
  const box = () => $("#adminBody");
  function render() {
    const el = box();
    if (!el || !U()) return;
    // giữ chữ đang gõ, ô đang chọn và mục đang mở khi làm mới
    const keep = { t: $("#tinput") && $("#tinput").value, j: $("#joinCode") && $("#joinCode").value, focus: document.activeElement && document.activeElement.id, legacy: el.querySelector("details.legacy[open]") };
    renderInner(el);
    if (keep.t && $("#tinput")) $("#tinput").value = keep.t;
    if (keep.j && $("#joinCode")) $("#joinCode").value = keep.j;
    if (keep.focus && document.getElementById(keep.focus) && ["tinput", "joinCode", "groupName", "groupSize"].includes(keep.focus)) document.getElementById(keep.focus).focus();
    if (keep.legacy && el.querySelector("details.legacy")) el.querySelector("details.legacy").open = true;
    if (el.querySelector("#legacyBody") && typeof renderAdmin === "function" && !rendering) { rendering = true; try { renderAdmin(); } finally { rendering = false; } }
  }
  let rendering = false;
  function renderInner(el) {
    const tab = document.querySelector('.tab[data-tab="admin"]');
    tab.hidden = false;
    const gr = g();
    if (!Cloud.active()) {
      el.innerHTML = `<div class="card team-empty"><h3>👥 Nhóm đi Đà Nẵng</h3><p>Nhóm cần kết nối máy chủ. Hãy kiểm tra mạng rồi đăng nhập lại nhé.</p></div>${legacy()}`;
      return;
    }
    if (!gr) {
      el.innerHTML = `
        <div class="team-start">
          <div class="card"><h3>🔑 Vào nhóm bằng mã</h3><p>Nhập mã 6 ký tự trưởng nhóm gửi cho bạn.</p>
            <form id="joinForm" class="inline-form"><input id="joinCode" maxlength="8" placeholder="VD: DN7K2Q" autocapitalize="characters" autocomplete="off" /><button>Vào nhóm</button></form>
            <small class="hint">Khi vào nhóm, tên, số đã góp và tiến độ của bạn sẽ hiện cho trưởng nhóm và các thành viên.</small><p class="team-err" id="joinErr"></p></div>
          <div class="card"><h3>👑 Bạn là trưởng nhóm?</h3><p>Tạo nhóm để có mã mời mọi người, theo dõi ai đã góp và nhắc nhở tự động.</p>
            <form id="createForm" class="inline-form"><input id="groupName" maxlength="40" placeholder="Tên nhóm, VD: Đà Nẵng hè 2027" /><input id="groupSize" type="number" min="1" max="100" placeholder="Số người" /><button>Tạo nhóm</button></form><p class="team-err" id="createErr"></p></div>
        </div>${legacy()}`;
      $("#joinForm").onsubmit = async (e) => { e.preventDefault(); const err = $("#joinErr"); err.textContent = "Đang vào nhóm…";
        try { const n = await join($("#joinCode").value); err.textContent = ""; bot(`Bạn đã vào nhóm <b>${esc(n)}</b> 🎉 Mở tab <b>Nhóm</b> để xem mọi người nha.`); } catch (x) { err.textContent = x.message; } };
      $("#createForm").onsubmit = async (e) => { e.preventDefault(); const err = $("#createErr"), name = $("#groupName").value.trim(), size = +$("#groupSize").value || null;
        if (!name) { err.textContent = "Bạn đặt tên nhóm nhé."; return; }
        err.textContent = "Đang tạo nhóm…";
        try { await create(name, size); err.textContent = ""; await load(); } catch (x) { err.textContent = x.message; } };
      return;
    }
    if (!st || (!st.group && !st.error)) { el.innerHTML = `<div class="card"><p>Đang tải nhóm…</p></div>`; return; }
    if (st.error) { el.innerHTML = `<div class="card"><p>${st.error}</p><button id="forgetGroup">Bỏ nhóm này</button></div>`; $("#forgetGroup").onclick = () => { delete U().group; st = null; saveDb(); render(); }; return; }
    const ms = [...st.members].sort((a, b) => (b.id === st.group.ownerUid) - (a.id === st.group.ownerUid) || pct(b.paid, b.fund) - pct(a.paid, a.fund));
    const on = ms.filter((m) => m.onboarded), P1 = on.reduce((a, m) => a + Math.min(m.paid, m.fund), 0), F1 = on.reduce((a, m) => a + m.fund, 0);
    const lead = isLeader();
    const seen = U().groupSeen || 0;
    el.innerHTML = `
      <div class="card team-head">
        <div><small>NHÓM</small><h3>${esc(st.group.name)}</h3><span class="members-count">👥 ${ms.length}${st.group.size ? "/" + st.group.size : ""} thành viên</span>${st.offline ? ' <span class="pill">⚠️ Mất kết nối</span>' : ""}</div>
        <div class="code-box"><small>Mã nhóm</small><b>${esc(g().code)}</b><button id="copyCode">${navigator.share ? "Gửi mã" : "Sao chép"}</button></div>
        <div class="team-fund"><div class="rowline"><span>Quỹ chung đã góp</span><b>${fmt(P1)} / ${fmt(F1)}</b></div><div class="bar-wrap"><i style="width:${pct(P1, F1)}%"></i></div><small>${pct(P1, F1)}% · ${on.filter((m) => m.paid >= m.fund).length} người đã đủ</small></div>
      </div>
      <div class="team-grid">
        <div class="card team-list"><h3>${lead ? "Tiến độ từng thành viên" : "Thành viên"}</h3>
          ${ms.map((m) => { const s = status(m), pc = pct(m.paid, m.fund); return `<div class="member">
            <i class="avatar">${esc(initials(m.name))}</i>
            <div class="m-main"><b>${esc(m.name)}${m.id === st.group.ownerUid ? ' <span class="crown">👑</span>' : ""}${m.id === Cloud.uid() ? ' <small>(bạn)</small>' : ""}</b>
              <div class="bar-wrap small"><i style="width:${pc}%"></i></div>
              <small>${m.onboarded ? `${fmt(m.paid)} / ${fmt(m.fund)} · ${pc}%` : "Chưa lập kế hoạch"} · <span class="st ${s.cls}">${s.text}</span></small>
              <small class="upd">Cập nhật ${new Date(m.updatedAt).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}</small></div>
            ${lead && m.id !== Cloud.uid() ? `<button class="kick" data-kick="${esc(m.id)}" data-name="${esc(m.name)}" title="Mời ra khỏi nhóm">✖</button>` : ""}
          </div>`; }).join("")}
        </div>
        <div class="card team-chat"><h3>💬 Trò chuyện nhóm</h3>
          <div class="tmsgs" id="tmsgs">${st.msgs.map((x) => `<div class="tmsg ${x.kind !== "user" ? "bot" : x.uid === Cloud.uid() ? "me" : ""} ${x.at > seen && x.uid !== Cloud.uid() ? "new" : ""}">
            <span class="who">${x.kind !== "user" ? "🌊 Sóng" + (x.uid && x.uid !== Cloud.uid() && st.members.find((m) => m.id === x.uid) ? " · từ " + esc(st.members.find((m) => m.id === x.uid).name) : "") : esc(x.name)} · ${new Date(x.at).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}</span><div class="txt">${safeText(x)}</div></div>`).join("") || '<p class="hint">Chưa có tin nhắn.</p>'}</div>
          <div class="tchips">${(lead ? [["summary", "📊 Tổng kết nhóm"], ["remind", "📣 Nhắc người chậm góp"], ["praise", "👏 Khen người đúng lịch"], ["members", "👥 Danh sách"]] : [["summary", "📊 Tiến độ nhóm"], ["members", "👥 Ai trong nhóm"]]).map(([k, l]) => `<button data-tact="${k}">${l}</button>`).join("")}</div>
          <form id="tform" class="inline-form"><input id="tinput" maxlength="500" placeholder="Nhắn cả nhóm… (hỏi Sóng: “ai chưa góp?”)" autocomplete="off" /><button>Gửi</button></form>
        </div>
      </div>
      <p class="team-foot"><button class="link-btn" id="leaveGroup">Rời nhóm</button></p>${lead ? legacy() : ""}`;
    const tm = $("#tmsgs"); tm.scrollTop = tm.scrollHeight;
    const newest = Math.max(0, ...st.msgs.map((x) => x.at));
    if (document.querySelector("#admin.active") && newest > seen) { U().groupSeen = newest; badge(0); }
    $("#copyCode").onclick = async () => { const text = `Vào nhóm "${st.group.name}" trên Sóng để cùng góp quỹ đi Đà Nẵng: mở ${APP_URL} → tạo tài khoản → nhập mã nhóm ${g().code}`;
      try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); $("#copyCode").textContent = "Đã chép ✓"; } } catch {} };
    $("#tform").onsubmit = (e) => { e.preventDefault(); const v = $("#tinput").value; $("#tinput").value = ""; send(v); };
    el.querySelectorAll("[data-tact]").forEach((b) => (b.onclick = () => action(b.dataset.tact)));
    el.querySelectorAll("[data-kick]").forEach((b) => (b.onclick = () => { if (confirm(`Mời ${b.dataset.name} ra khỏi nhóm?`)) kick(b.dataset.kick, b.dataset.name); }));
    $("#leaveGroup").onclick = () => { if (confirm("Rời khỏi nhóm này?")) leave(); };
    const unread = st.msgs.filter((x) => x.at > (U().groupSeen || 0) && x.uid !== Cloud.uid()).length;
    if (!document.querySelector("#admin.active")) badge(unread);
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
    return `<details class="card legacy"><summary>Cách cũ: nhập tệp tiến độ (không cần mạng)</summary><div id="legacyBody"></div></details>`;
  }

  function start() {
    clearInterval(timer);
    lastPaid = U() ? paid(U()) : null;
    render();
    let pending = null;
    try { pending = sessionStorage.getItem("song.pendingGroup"); sessionStorage.removeItem("song.pendingGroup"); } catch {}
    if (pending && !g()) join(pending).then((n) => bot(`Bạn đã vào nhóm <b>${esc(n)}</b> 🎉 Mở tab <b>Nhóm</b> để xem mọi người nha.`)).catch((e) => bot("Chưa vào được nhóm: " + esc(e.message) + " Bạn nhập lại mã ở tab <b>Nhóm</b> nhé."));
    if (g()) { pushMe(true); load(); }
    // Đang mở tab Nhóm: hỏi tin mới mỗi 15 giây, cả nhóm mỗi phút. Không mở: 2 phút một lần cho số tin chưa đọc
    let tick = 0;
    timer = setInterval(() => {
      if (document.hidden || !g()) return;
      tick++;
      const open = !!document.querySelector("#admin.active");
      if (open) { if (tick % 4 === 0) load(); else loadNew(); }
      else if (tick % 8 === 0) loadNew();
    }, 15000);
  }
  function summaryForOverview() {
    if (!g()) return null;
    if (!st || !st.members) return { name: g().name, count: null };
    const on = st.members.filter((m) => m.onboarded);
    const p = on.reduce((a, m) => a + Math.min(m.paid, m.fund), 0), f = on.reduce((a, m) => a + m.fund, 0);
    return { name: st.group.name, count: st.members.length, size: st.group.size, pct: pct(p, f), late: on.filter((m) => status(m).cls === "late").length };
  }
  return { start, render, load, join, create, onSave, summaryForOverview, mine: g, botReply };
})();

// Mỗi lần lưu hồ sơ: cập nhật tiến độ của mình lên nhóm (và báo nhóm nếu vừa góp tiền)
{
  const _saveDb = saveDb;
  saveDb = function () { const r = _saveDb.apply(this, arguments); Promise.resolve(r).then(() => Team.onSave()).catch(() => {}); return r; };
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
