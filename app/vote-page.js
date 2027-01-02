/* Trang bình chọn cho người được mời (vote.html?c=MÃ): nhập tên là vào, không cần tài khoản. Bảng bình chọn ở vote.js. */
(() => {
  const V = SongVote, el = document.querySelector("#vote"), KEY = "song.vote.guest", code = V.cleanCode(new URLSearchParams(location.search).get("c"));
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const write = (o) => { try { localStorage.setItem(KEY, JSON.stringify({ ...read(), ...o })); } catch {} };
  const note = (title, text, more = "") => { el.innerHTML = `<div class="bc-empty"><h1>${title}</h1><p>${text}</p>${more}</div>`; };
  const api = V.api(Cloud.db, code), home = new URL("../", document.baseURI).href;

  // Cả máy dùng một phiên ẩn danh: mở lại link, hoặc link khác, vẫn là người đó
  async function session() {
    if (Cloud.active()) return;
    const old = read().session;
    if (old?.uid && old.refreshToken) { Cloud.resume(null, old); try { await Cloud.idToken(); return; } catch (e) { if (e.code === "NETWORK") { Cloud.signOut(); throw e; } } }
    Cloud.signOut(); await Cloud.guest();
  }
  Cloud.onSession((s) => { if (s) write({ session: s }); });

  const invite = (p) => p.group
    ? `<div class="bc-next"><h2>Tiếp theo: lên kế hoạch và góp quỹ</h2><p>Lúc này mới cần tạo tài khoản. Mã nhóm đã điền sẵn.</p><a class="bc-btn is-main" href="${home}?join=${p.group}&trip=${V.safe(p.place)}">Tạo tài khoản và vào nhóm</a></div>`
    : `<div class="bc-next"><p>${V.safe(p.ownerName)} sẽ mở nhóm góp quỹ cho chuyến này. Bạn mở lại link này sau nhé.</p></div>`;
  function open(name) {
    V.board(el, { a: api, uid: Cloud.uid(), name, after: invite, onGone: (why) => why === "missing" ? missing() : note("Bạn không còn trong bình chọn này", "Trưởng nhóm đã bỏ tên bạn khỏi danh sách. Nếu nhầm, bạn nhắn trưởng nhóm rồi vào lại.", '<button type="button" class="bc-btn" data-again>Vào lại</button>') });
  }
  const missing = () => note("Không tìm thấy bình chọn", "Link có thể bị thiếu chữ khi chép. Bạn xin lại link từ người mời nhé.");
  function askName(poll) {
    document.title = poll.name + " – chọn nơi và ngày đi";
    el.innerHTML = `<form class="bc-join"><h1>${V.safe(poll.name)}</h1><p>${V.safe(poll.ownerName)} mời bạn cùng chọn nơi đi và ngày đi.</p><label>Bạn tên gì?<input name="who" maxlength="30" autocomplete="nickname" required value="${V.safe(read().name || "")}"></label><button class="bc-btn is-main">Vào bình chọn</button><p class="bc-hint">Không cần tạo tài khoản. Mọi người trong nhóm thấy tên và lựa chọn của bạn.</p><p class="bc-msg" role="alert"></p></form>`;
    const f = el.querySelector("form");
    f.onsubmit = async (e) => {
      e.preventDefault(); const name = f.who.value.trim().replace(/\s+/g, " "), b = f.querySelector("button"), m = f.querySelector(".bc-msg"); if (!name) return;
      b.disabled = true; m.textContent = "";
      try { await api.join(Cloud.uid(), name); write({ name }); open(name); }
      catch (x) {
        b.disabled = false; if (/ALREADY_EXISTS|FAILED_PRECONDITION/.test(x.code || "")) return open(name);
        const now = await api.poll().catch(() => null); m.textContent = now?.locked ? "Trưởng nhóm đã khóa link, không nhận thêm người. Bạn nhắn trưởng nhóm mở lại nhé." : now?.status === "done" ? "Cả nhóm vừa chốt xong. Bạn tải lại trang để xem kết quả." : V.reason(x);
      }
    };
  }
  async function start() {
    if (!code) return missing();
    note("Đang mở bình chọn…", "");
    try {
      await session(); const poll = await api.poll(); if (!poll) return missing();
      document.title = poll.name + " – chọn nơi và ngày đi";
      let me = null; try { me = await api.me(Cloud.uid()); } catch (e) { if (!/PERMISSION_DENIED|HTTP_403/.test(e.code || "")) throw e; }
      if (me || poll.status === "done") return open(me?.name || "");
      askName(poll);
    } catch (e) { note("Chưa mở được", V.reason(e), '<button type="button" class="bc-btn" data-again>Thử lại</button>'); }
  }
  el.addEventListener("click", (e) => { if (e.target.closest("[data-again]")) start(); });
  start();
})();
