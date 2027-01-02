/* SongPrice: tra giá một điểm chơi hoặc món ăn trên web khi app chỉ có giá ước tính hay chưa có giá.
   Máy chủ (worker/song-ai.js, findPrice) tìm web rồi tự kiểm con số có nằm nguyên văn trong trang nguồn. Ở đây chỉ hỏi, hiện nguồn và lưu khi người dùng bấm "Dùng giá này".
   Giá đã chọn giữ trên máy này 30 ngày; VNInfo.item() trả giá đó nên Khám phá, Kế hoạch, quỹ và AI cùng đổi theo. */
const SongPrice = (() => {
  const KEY = "song.prices", LIFE = 30 * 864e5, L = (vi, e) => typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi" ? e : vi;
  let saved = {}, off = false; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const busy = new Map(), last = new Map(); // đang tra · kết quả vừa tra, chưa dùng
  const good = (x) => x && Number.isFinite(x.lo) && Number.isFinite(x.hi) && x.lo >= 1000 && x.hi >= x.lo && x.hi <= 2e7 && /^https:\/\/[^\s"'<>]+$/.test(x.url || "");
  const get = (key) => { const x = saved[key]; return good(x) && Date.now() - Date.parse(x.at) < LIFE ? x : null; };
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {} };
  const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
  const num = (n) => n.toLocaleString(L("vi-VN", "en-US")), text = (x) => x.lo === x.hi ? L(num(x.lo) + "đ", "₫" + num(x.lo)) : L(`${num(x.lo)}–${num(x.hi)}đ`, `₫${num(x.lo)}–${num(x.hi)}`);
  const sure = (key) => { const p = VNInfo.item(key)?.price; return Boolean(p && (p.url || p.free)); }; // đã có nguồn, hoặc miễn phí
  const can = (key) => !off && SongAI.enabled() && VNInfo.ready && !sure(key);
  const nameOf = (key) => { const m = /^([a-z]+)-([sf])(\d+)$/.exec(key), p = m && VNEngine.byId(m[1]); return p ? (m[2] === "s" ? p.sights : p.foods)[+m[3]] : ""; };
  function find(key) {
    if (busy.has(key)) return busy.get(key);
    const m = /^([a-z]+)-([sf])(\d+)$/.exec(key), p = m && VNEngine.byId(m[1]), name = nameOf(key); if (!name) return Promise.resolve({ error: "body" });
    const job = SongAI.price({ key, name, place: p.name, kind: m[2] === "f" ? "food" : "ticket" }).then((x) => { const r = good(x) ? x : { none: true }; last.set(key, r); return r; }, (e) => { if (e.message === "no-search") off = true; return { error: e.message }; }).finally(() => busy.delete(key));
    busy.set(key, job); return job;
  }
  // Lưu và tính lại mọi nơi. Trả về quỹ trước và sau
  function use(key) {
    const x = last.get(key); if (!good(x)) return null;
    const vn = U() && SongTrip.place() && P().onboarded, before = vn ? computePlan(U()).fund : 0;
    saved[key] = { lo: x.lo, hi: x.hi, url: x.url, at: x.at || new Date().toISOString().slice(0, 10) }; keep();
    document.dispatchEvent(new Event("song-info")); return { before, after: vn ? computePlan(U()).fund : 0 };
  }
  const why = (r) => r.error === "no-search" ? L("Tính năng tra giá trên web chưa được bật.", "Web price lookup isn't switched on yet.") : r.error === "limit" ? L("Hôm nay đã tra nhiều, mai thử lại nhé.", "Lookup limit reached for today.") : r.error ? L("Chưa tra được, thử lại sau nhé.", "Lookup failed, please try again later.") : L("Chưa tìm thấy giá nào có nguồn rõ ràng. Giá cũ giữ nguyên.", "No clearly sourced price found. Nothing has changed.");
  const proof = (x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(host(x.url))} ↗</a>` + (x.agree > 1 ? L(` · ${x.agree} trang cùng ghi số này`, ` · ${x.agree} sites agree`) : L(" · mới thấy ở một trang, nên hỏi lại trước khi đi", " · found on one site only, please double-check")) + (x.quote ? `<br><q>${esc(x.quote.slice(0, 160))}</q>` : "");

  /* ---------- thẻ ở Khám phá ---------- */
  function cardHtml(id) { const key = id.replace(/^vn-/, ""); return can(key) ? `<div class="vx-look" data-look-box="${key}"><button type="button" data-look="${key}">🔎 ${L("Tra giá trên web", "Look up price online")}</button></div>` : ""; }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest?.("[data-look],[data-look-use]"); if (!b) return;
    if (b.dataset.lookUse) { use(b.dataset.lookUse); return; }
    const key = b.dataset.look, box = b.closest("[data-look-box]"); b.disabled = true; b.textContent = L("Đang tra…", "Looking…");
    const r = await find(key); if (!box.isConnected) return;
    box.innerHTML = good(r) ? `<p role="status" data-keep data-no-i18n><b>${text(r)}</b> ${L("theo", "from")} ${proof(r)}</p><button type="button" data-look-use="${key}">✓ ${L("Dùng giá này", "Use this price")}</button>` : `<p role="status">${why(r)}</p>`;
  });

  /* ---------- trong trò chuyện: AI tự tra khi bị hỏi giá mà chưa có nguồn ---------- */
  async function chat(place, asked) {
    const w = VNKnow.about(place, asked), key = w.want.has("price") && w.keys[0]; if (!key || !can(key)) return;
    const u = U(), trip = P().trip, name = nameOf(key), wait = addMsg(`<span data-keep>🔎 ${L(`Giá ${esc(name)} trong app chưa có nguồn, mình tra thử trên web nhé…`, `The app's price for ${esc(name)} has no source, so I'm checking the web…`)}</span>`, "bot");
    const r = await find(key); wait.remove(); if (U() !== u || P().trip !== trip) return;
    if (good(r)) bot(`<div data-keep>🔎 <b>${esc(name)}</b>: ${text(r)} ${L("theo", "from")} ${proof(r)}</div>`, [{ label: L("✓ Dùng giá này", "✓ Use this price"), value: "__price:" + key }, ...menuChips()]);
    else if (r.error !== "no-search") bot(why(r), menuChips());
  }
  function command(raw) {
    const m = /^__price:([a-z]+-[sf]\d+)$/.exec(raw); if (!m) return false;
    const f = use(m[1]); if (!f) { bot(L("Giá này không còn nữa, bạn hỏi lại giá nhé.", "That price has expired, please ask again."), menuChips()); return true; }
    bot(f.before && f.before !== f.after ? L(`Đã dùng giá vừa tra. Quỹ đổi từ <b>${fmt(f.before)}</b> thành <b>${fmt(f.after)}</b>.`, `Price saved. Your fund changed from <b>${fmt(f.before)}</b> to <b>${fmt(f.after)}</b>.`) : L("Đã lưu giá vừa tra. Quỹ không đổi.", "Price saved. Your fund is unchanged."), menuChips()); return true;
  }
  return { get, find, use, can, cardHtml, chat, command };
})();
