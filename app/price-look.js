/* SongPrice: tra giá một điểm chơi hoặc món ăn trên web khi app chỉ có giá ước tính hay chưa có giá.
   Máy chủ (worker/song-ai.js, findPrice) tìm web rồi tự kiểm con số có nằm nguyên văn trong trang nguồn. Người dùng không phải bấm hay mở link nào: giá đáng tin tự vào quỹ.
   Giá tra được giữ trên máy này 30 ngày; VNInfo.item() trả giá đó nên Khám phá, Kế hoạch, quỹ và AI cùng đổi theo. */
const SongPrice = (() => {
  const KEY = "song.prices", LIFE = 30 * 864e5, L = (vi, e) => typeof SongI18n !== "undefined" && SongI18n.lang() !== "vi" ? e : vi;
  let saved = {}, off = false; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const busy = new Map(); // đang tra
  const good = (x) => x && Number.isFinite(x.lo) && Number.isFinite(x.hi) && x.lo >= 1000 && x.hi >= x.lo && x.hi <= 2e7 && /^https:\/\/[^\s"'<>]+$/.test(x.url || "");
  const get = (key) => { const x = saved[key]; return good(x) && Date.now() - Date.parse(x.at) < LIFE ? x : null; };
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {} };
  const num = (n) => n.toLocaleString(L("vi-VN", "en-US")), text = (x) => x.lo === x.hi ? L(num(x.lo) + "đ", "₫" + num(x.lo)) : L(`${num(x.lo)}–${num(x.hi)}đ`, `₫${num(x.lo)}–${num(x.hi)}`);
  const sure = (key) => { const p = VNInfo.item(key)?.price; return Boolean(p && (p.url || p.free)); }; // đã có nguồn, hoặc miễn phí
  const can = (key) => !off && SongAI.enabled() && VNInfo.ready && !sure(key);
  const nameOf = (key) => { const m = /^([a-z]+)-([sf])(\d+)$/.exec(key), p = m && VNEngine.byId(m[1]); return p ? (m[2] === "s" ? p.sights : p.foods)[+m[3]] : ""; };
  function find(key) {
    if (busy.has(key)) return busy.get(key);
    const m = /^([a-z]+)-([sf])(\d+)$/.exec(key), p = m && VNEngine.byId(m[1]), name = nameOf(key); if (!name) return Promise.resolve({ error: "body" });
    const job = SongAI.price({ key, name, place: p.name, kind: m[2] === "f" ? "food" : "ticket" }).then((x) => { return good(x) ? x : { none: true, why: x?.why }; }, (e) => { if (e.message === "no-search") off = true; return { error: e.message }; }).finally(() => busy.delete(key));
    busy.set(key, job); return job;
  }
  // Gần ước tính trong app (không lệch quá hai lần) thì dùng. Lệch hơn thì phải từ ba trang trở lên cùng ghi, để giá khuyến mãi hay giá ghi sai không làm hỏng quỹ
  function trust(key, x) { const old = VNInfo.item(key)?.price; return good(x) && (x.agree > 2 || !old || old.lo == null || x.lo <= old.hi * 2 && x.hi >= old.lo / 2); }
  const put = (key, x) => { saved[key] = { lo: x.lo, hi: x.hi, url: x.url, at: x.at || new Date().toISOString().slice(0, 10), agree: x.agree || 1 }; keep(); };
  const tell = () => document.dispatchEvent(new Event("song-info")), fund = () => U() && SongTrip.place() && P().onboarded ? computePlan(U()).fund : 0;

  /* ---------- tự tra cả chuyến ----------
     Mở chuyến là tra lần lượt mọi điểm và món đang chọn mà app chưa có giá tra, xong thì quỹ tự tính lại. Mục đã thử mà không ra thì 3 ngày sau mới thử lại. */
  const TRIED = "song.pricetried2", AGAIN = 3 * 864e5; let tried = {}, queue = new Set(), running = false, rest = 0; try { tried = JSON.parse(localStorage.getItem(TRIED)) || {}; } catch {}
  const todo = () => { const p = U() && SongTrip.place(); if (!p || !P().onboarded || !VNInfo.ready) return []; return VNPlan.items(p).filter((x) => U().plan?.[x.id] > 0).map((x) => x.id.slice(3)).filter((k) => can(k) && !(Date.now() - tried[k] < AGAIN)); };
  async function sweep() {
    if (running || document.hidden) return; const list = todo(); if (!list.length) return;
    running = true; queue = new Set(list); const u = U(), trip = P().trip, before = fund(); let won = 0, stop = false; rest = 0; tell();
    const work = async () => { for (const k of list) { if (stop || !queue.has(k) || busy.has(k)) continue; if (U() !== u || P().trip !== trip) return; const r = await find(k); if (r.error) { stop = true; rest = Date.now() + 6e5; break; } queue.delete(k); if (r.why !== "ai") tried[k] = Date.now(); if (trust(k, r)) { put(k, r); won++; } } };
    await Promise.all([work(), work()]);
    queue.clear(); running = false; try { localStorage.setItem(TRIED, JSON.stringify(tried)); } catch {}
    if (U() !== u) return; tell(); if (!won || P().trip !== trip) return;
    const after = fund(), gone = list.length - won;
    bot(L(`🔎 Mình vừa tra giá thật cho <b>${won}</b> điểm và món trong chuyến${gone ? `, còn ${gone} mục chưa thấy giá đáng tin nên vẫn để ước tính` : ""}. ${before === after ? "Quỹ không đổi." : `Quỹ tính lại: <b>${fmt(before)}</b> → <b>${fmt(after)}</b>.`}`, `🔎 I checked real prices for <b>${won}</b> sights and dishes${gone ? `; ${gone} still use estimates` : ""}. ${before === after ? "Your fund is unchanged." : `Fund recalculated: <b>${fmt(before)}</b> → <b>${fmt(after)}</b>.`}`), menuChips());
  }
  const waiting = (key) => queue.has(key);
  setInterval(() => { if (!off && Date.now() > rest) sweep().catch(() => { running = false; queue.clear(); }); }, 4000);

  /* ---------- trong trò chuyện: bị hỏi giá mà chưa tra thì tra ngay ---------- */
  async function chat(place, asked) {
    const w = VNKnow.about(place, asked), key = w.want.has("price") && w.keys[0]; if (!key || !can(key)) return;
    const u = U(), trip = P().trip, name = nameOf(key), before = fund(), wait = addMsg(`<span data-keep>🔎 ${L(`Mình tra giá ${esc(name)} mới nhất…`, `Checking the latest price for ${esc(name)}…`)}</span>`, "bot");
    const r = await find(key); wait.remove(); if (U() !== u || P().trip !== trip || r.error === "no-search") return;
    const say = (t) => bot(`<div data-keep>${t}</div>`, menuChips());
    if (r.error) return say(L("Chưa tra được giá lúc này, mình vẫn dùng mức ước tính.", "I couldn't check the price just now, so the estimate stays."));
    if (!good(r)) return say(L(`Mình đã tra nhưng chưa thấy giá ${esc(name)} nào đáng tin, nên vẫn dùng mức ước tính.`, `I looked but found no reliable price for ${esc(name)}, so the estimate stays.`));
    if (!trust(key, r)) return say(L(`Mình chỉ thấy một trang ghi ${esc(name)} giá ${text(r)}, lệch nhiều so với ước tính, nên chưa đưa vào quỹ.`, `Only one site lists ${esc(name)} at ${text(r)}, far from the estimate, so I left the fund alone.`));
    put(key, r); tell(); const after = fund();
    say(L(`Mình vừa tra: <b>${esc(name)}</b> giá <b>${text(r)}</b>${r.agree > 1 ? ` (${r.agree} trang cùng ghi)` : " (mới thấy ở một trang)"}.${before !== after ? ` Quỹ tính lại: <b>${fmt(before)}</b> → <b>${fmt(after)}</b>.` : ""}`, `Just checked: <b>${esc(name)}</b> costs <b>${text(r)}</b>${r.agree > 1 ? ` (${r.agree} sites agree)` : " (one site only)"}.${before !== after ? ` Fund recalculated: <b>${fmt(before)}</b> → <b>${fmt(after)}</b>.` : ""}`));
  }
  return { get, find, can, waiting, sweep, chat };
})();
