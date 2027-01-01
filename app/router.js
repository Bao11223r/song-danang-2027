/* SongRouter: một bảng duy nhất quyết định tin nhắn đi tới bộ xử lý nào.
   Trước đây route() là chuỗi "if (...) return;" thêm dần lên đầu, thứ tự ưu tiên nằm rải rác và khó dò lỗi.
   Giờ mỗi bộ xử lý tự khai báo: id, order (nhỏ chạy trước), when(ctx) (điều kiện), run(ctx) → true nếu đã trả lời.
   Bộ nào trả lời được ghi vào nhật ký (SongRouter.trace) và gửi kèm báo lỗi, để biết ngay lỗi nằm ở đâu.
   Phần cũ của route() (luồng góp tiền, các câu lệnh đặc biệt) vẫn chạy sau cùng, không đổi hành vi. */
const SongRouter = (() => {
  const handlers = [];
  const trace = []; // 30 lượt gần nhất: { at, text, by, ms }
  const norm = (s) => " " + normalized(String(s)).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim() + " ";

  function register(h) {
    if (!h || !h.id || typeof h.run !== "function") throw Error("handler cần id và run");
    if (handlers.some((x) => x.id === h.id)) throw Error("trùng id bộ xử lý: " + h.id);
    handlers.push({ order: 100, when: () => true, ...h });
    handlers.sort((a, b) => a.order - b.order);
  }
  function context(text) {
    return { raw: String(text), t: String(text).toLowerCase(), n: norm(text), flow, editing,
      onboarded: !!(typeof U === "function" && U() && P().onboarded), busy: ["confirmPay", "amount", "pickAmount"].includes(flow) };
  }
  function log(text, by, t0) {
    trace.push({ at: Date.now(), text: String(text).slice(0, 80), by, ms: Math.round(performance.now() - t0) });
    if (trace.length > 30) trace.shift();
    SongRouter.lastBy = by;
  }
  // Chạy các bộ xử lý theo thứ tự; trả true nếu một bộ đã nhận trả lời
  function dispatch(text) {
    const t0 = performance.now(), ctx = context(text);
    for (const h of handlers) {
      let ok = false;
      if (typeof SongTrip !== "undefined" && !SongTrip.allows(h.id)) continue; // nơi khác Đà Nẵng: bỏ các bộ chỉ biết Đà Nẵng
      try { if (h.when(ctx)) ok = !!h.run(ctx); }
      catch (e) {
        // Một bộ xử lý lỗi không được làm chết cả cuộc trò chuyện: ghi lại rồi thử bộ tiếp theo
        if (typeof SongDiag !== "undefined") SongDiag.record("auto-error", `router:${h.id}: ${e?.message || e}`, { q: text });
        else console.error(e);
      }
      if (ok) { log(text, h.id, t0); return true; }
    }
    log(text, "legacy", t0);
    return false;
  }
  const list = () => handlers.map((h) => `${h.order}:${h.id}`);
  return { register, dispatch, trace, list, lastBy: null };
})();

/* ---------- Bảng định tuyến (giữ đúng thứ tự route() cũ) ---------- */
SongRouter.register({ id: "crisis", order: 10, when: () => typeof Talk !== "undefined", run: (c) => Talk.crisis(c.raw) });
// Tư vấn chỉ đọc: không để sĩ số/hồ sơ hoặc luồng ghi tiền chen vào.
SongRouter.register({ id: "consultation", order: 15,
  when: (c) => c.onboarded && !c.editing && !proposal && !(typeof Feedback !== "undefined" && Feedback.active()) &&
    (typeof TaskScope !== "undefined" && !!TaskScope.current()),
  run: (c) => {
    if (["amount","pickAmount","confirmPay","shift"].includes(flow)) {
      flow = null; pendingAmount = 0; pendingTail = null;
      bot("Mình dừng yêu cầu tiền đang chờ. Chưa ghi khoản tiền nào.");
    }
    if (flow && flow !== "hotelAdvice") return false;
    try {
      return TaskScope.handle(c.raw);
    } catch {
      // Không chuyển một yêu cầu tư vấn đang lỗi sang bộ ghi quỹ.
      bot("Mình chưa lọc được chỗ ở theo yêu cầu này. Bạn thử nhắn rõ số người và ngân sách nhé. Chưa đổi hồ sơ hay ghi tiền.", menuChips());
      return true;
    }
  }
});
SongRouter.register({ id: "watch", order: 20, when: (c) => typeof SongWatch !== "undefined" && !(typeof SongBrain!=="undefined"&&SongBrain.isTransform(c.raw)), run: (c) => SongWatch.handle(c.raw) });
SongRouter.register({ id: "intent-guard", order: 30, when: (c) => typeof IntentGuard !== "undefined" && !(typeof SongBrain!=="undefined"&&SongBrain.isTransform(c.raw)), run: (c) => IntentGuard.handle(c.raw) });
// Câu hỏi tư duy và nối tiếp AI được ưu tiên hơn luật từ khóa, nhưng không
// chen vào lệnh đang chờ xác nhận hay các bước khảo sát.
SongRouter.register({id:"conversation",order:35,
  when:c=>c.onboarded&&!c.editing&&!proposal&&(!c.flow||c.flow==="hotelAdvice"&&SongBrain.isIndependent(c.raw))&&
    !(typeof Feedback!=="undefined"&&Feedback.active())&&!(typeof TaskScope!=="undefined"&&TaskScope.current())&&
    !(typeof HotelAdvice!=="undefined"&&HotelAdvice.isExternalFollowup(c.raw)&&!SongBrain.isIndependent(c.raw)),
  run:c=>SongBrain.route(c.raw)
});
SongRouter.register({ id: "ai-first", order: 40, when: (c) => !c.flow && typeof SongAI !== "undefined" && !(typeof HotelAdvice !== "undefined" && HotelAdvice.isExternalFollowup(c.raw)), run: (c) => SongAI.answerFirst(c.raw, route) });
SongRouter.register({ id: "hotel-by-name", order: 50, when: (c) => (!c.flow || c.flow === "hotelAdvice") && typeof SongKnow !== "undefined", run: (c) => SongKnow.hotelByName(c.raw) });
SongRouter.register({ id: "hotel-advice", order: 60, when: (c) => c.flow !== "confirmPay" && typeof HotelAdvice !== "undefined", run: (c) => HotelAdvice.route(c.raw) });
SongRouter.register({ id: "hotel-ask", order: 70, when: (c) => c.flow !== "confirmPay" && typeof HotelAsk !== "undefined", run: (c) => HotelAsk.handle(c.raw) });
SongRouter.register({ id: "know", order: 80, when: (c) => !c.flow && typeof SongKnow !== "undefined", run: (c) => SongKnow.handle(c.raw) });
SongRouter.register({ id: "survey-step", order: 90, when: (c) => !!c.flow && STEPS.includes(c.flow), run: (c) => (answer(c.flow, c.raw, c.t), true) });
SongRouter.register({ id: "feedback-follow", order: 100, when: (c) => c.onboarded && typeof Feedback !== "undefined" && Feedback.active(), run: (c) => (Feedback.follow(c.raw), true) });
SongRouter.register({ id: "fund-edit", order: 110, when: (c) => c.onboarded && !c.busy && typeof FundEdit !== "undefined", run: (c) => FundEdit.handle(c.raw) });
SongRouter.register({ id: "quick-edit", order: 120, when: (c) => c.onboarded && !c.busy && typeof QuickEdit !== "undefined", run: (c) => QuickEdit.handle(c.raw) });
SongRouter.register({ id: "feedback", order: 130, when: (c) => c.onboarded && !c.busy && typeof Feedback !== "undefined", run: (c) => Feedback.handle(c.raw) });

/* ---------- SongBus: dữ liệu đổi thì phát sự kiện, các phần khác tự cập nhật ---------- */
const SongBus = (() => {
  const subs = {};
  return {
    on(name, fn) { (subs[name] ||= []).push(fn); },
    emit(name, detail) { for (const fn of subs[name] || []) { try { fn(detail); } catch (e) { if (typeof SongDiag !== "undefined") SongDiag.record("auto-error", `bus:${name}: ${e?.message || e}`); } } },
  };
})();
// Mỗi lần vẽ lại sau khi dữ liệu đổi (đăng nhập, góp tiền, sửa hồ sơ, tải nhóm…) đều phát "data"
if (typeof refreshAll === "function") {
  const refreshAll0 = refreshAll;
  refreshAll = function (...args) { const r = refreshAll0.apply(this, args); SongBus.emit("data"); return r; };
}

/* ---------- Kiểm tra khi khởi động: thiếu module hay nạp sai thứ tự thì báo ngay ---------- */
addEventListener("load", () => {
  // Kiểm tra trực tiếp từng tên (CSP của app chặn eval)
  const have = { CATALOG: typeof CATALOG, HOTEL_DATA: typeof HOTEL_DATA, Cloud: typeof Cloud, Talk: typeof Talk, SongAI: typeof SongAI,
    SongKnow: typeof SongKnow, HotelAdvice: typeof HotelAdvice, HotelAsk: typeof HotelAsk, FundEdit: typeof FundEdit, QuickEdit: typeof QuickEdit,
    Feedback: typeof Feedback, TypedIntent: typeof TypedIntent, SongBrain: typeof SongBrain, TaskScope: typeof TaskScope, SongWatch: typeof SongWatch, Agent: typeof Agent, Team: typeof Team, SongDiag: typeof SongDiag };
  const missing = Object.keys(have).filter((k) => have[k] === "undefined");
  if (missing.length && typeof SongDiag !== "undefined") SongDiag.record("auto-error", "boot: thiếu module " + missing.join(", "));
  window.__songBoot = { missing, handlers: SongRouter.list() };
});
