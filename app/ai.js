/* Lớp AI dự phòng: chỉ dùng khi các quy tắc của Sóng không hiểu câu hỏi.
   Tắt mặc định. Bật bằng cách điền SONG_AI_URL (địa chỉ worker/song-ai.js đã triển khai) ở dưới.
   Gửi đi: câu hỏi, 6 tin gần nhất và bối cảnh tối thiểu (tháng đi, phương tiện, quỹ, đã góp, số người; tên chỉ gửi khi hỏi về quỹ).
   Không gửi thu nhập, mật khẩu hay dữ liệu người khác. Mọi việc ghi tiền vẫn do quy tắc của Sóng làm. */
const SONG_AI_URL = window.__songAIUrl || "https://song-ai.hoangvanbao0811.workers.dev"; // điền địa chỉ worker vào chuỗi rỗng, ví dụ "https://song-ai.<tên-tài-khoản>.workers.dev" (__songAIUrl chỉ để bộ kiểm tra dùng)

const SongAI = (() => {
  // Phiên bản "Bảo" và mức nỗ lực người dùng chọn trên thanh chat (lưu trên máy này)
  const MODELS = [
    { id: "bao-1.1", label: "Bảo 1.1", desc: "Nhanh nhất. Hợp câu hỏi ngắn, tán gẫu." },
    { id: "bao-1.2", label: "Bảo 1.2", desc: "Nhẹ và cân bằng. Hợp hỏi nhanh về chuyến đi." },
    { id: "bao-1.3", label: "Bảo 1.3", desc: "Mặc định. Giỏi tiếng Việt, làm toán, giải thích rõ." },
    { id: "bao-1.4", label: "Bảo 1.4", desc: "Mạnh nhất, biết suy luận sâu. Trả lời chậm hơn." },
  ];
  const EFFORTS = [
    { id: "low", label: "Thấp", desc: "Trả lời 1–3 câu, nhớ ít tin cũ. Tiết kiệm token nhất." },
    { id: "medium", label: "Vừa", desc: "Ngắn gọn, đủ ý. Mặc định." },
    { id: "high", label: "Cao", desc: "Chi tiết, giải từng bước. Trả lời chậm hơn." },
  ];
  const PREF_KEY = "song.ai.pref";
  function pref() {
    let v = {};
    try { v = JSON.parse(localStorage.getItem(PREF_KEY) || "{}") || {}; } catch {}
    return { model: MODELS.some((m) => m.id === v.model) ? v.model : "bao-1.3", effort: EFFORTS.some((e) => e.id === v.effort) ? v.effort : "medium" };
  }
  function setPref(change) {
    const v = { ...pref(), ...change };
    try { localStorage.setItem(PREF_KEY, JSON.stringify(v)); } catch {}
    document.dispatchEvent(new CustomEvent("song-ai-pref", { detail: v }));
    return v;
  }
  const labelOf = (v = pref()) => `${MODELS.find((m) => m.id === v.model).label} · ${EFFORTS.find((e) => e.id === v.effort).label}`;
  let blockedUntil = 0, blockedUid = null, fails = 0, fallbackDepth=0;
  function enabled() {
    if (fallbackDepth || !SONG_AI_URL || typeof Cloud === "undefined" || !Cloud.active() || !Cloud.idToken) return false;
    const uid = Cloud.uid?.();
    if (uid !== blockedUid) { blockedUid = uid; blockedUntil = 0; fails = 0; }
    return Date.now() >= blockedUntil;
  }
  const plain = (el) => { const b=el.querySelector(".bubble")?.cloneNode(true)||el.cloneNode(true); b.querySelectorAll(".hint,.fine,.typing").forEach(x=>x.remove()); return (b.innerText||b.textContent||"").replace(/\s+/g," ").trim(); };
  function history() {
    return [...msgs.querySelectorAll(".msg:not(.is-typing)")].slice(-11, -1)
      .map((m) => ({ role: m.classList.contains("user") ? "user" : "assistant", text: plain(m).slice(0, 400) }));
  }
  const identity="App Việt Nam (Sóng là nhân vật AI biển trong app) do Hoàng Văn Bảo (sinh viên Trường Đại học Công nghệ, ĐHQG Hà Nội) tự code ra";
  function context(text, scope=null, plan=null, shared=false) {
    if (scope) return TaskScope.context(scope);
    const kind=plan?.domain||"general";
    // Chat nhóm không bao giờ dùng tên, quỹ cá nhân hoặc hồ sơ riêng của người gọi.
    if(shared) return {app:identity,task_scope:"shared",intent:plan?.intent||"question",instruction:"Đây là chat nhóm. Không suy luận dữ liệu cá nhân hoặc số tiền của từng người."};
    if(kind==="general")return {app:identity,task_scope:"general",intent:plan?.intent||"question",followup:!!plan?.followup,instruction:"Trả lời đúng yêu cầu hiện tại; không chuyển sang chuyến đi hoặc quỹ. Khi được sửa ý, tiếp nhận thông tin mới, không lặp kết luận cũ."};
    try {
      const u=U(), p=u.profile;
      const base={app:identity,...SongTrip.forAI(),...(kind==="travel"?{}:{name:p.name||null}),onboarded:!!p.onboarded,intent:plan?.intent||"question"};
      if(kind==="travel"){
        // Hỏi du lịch không cần số tiền đã góp, thu nhập hay sĩ số tài khoản.
        if(p.onboarded)Object.assign(base,{tripMonth:hasDates(u)?Season.tripMonth():null,travel:p.travel,carrier:p.carrier});
        return {...base,task_scope:"travel"};
      }
      if(!p.onboarded)return base;
      const budget=computePlan(u);
      return {...base,task_scope:"account",tripMonth:hasDates(u)?Season.tripMonth():null,departure:P().departDate||null,
        fund:budget.fund,paid:paid(u),left:remaining(u),months:p.months,
        ...(typeof SongWatch!=="undefined"?SongWatch.forAI():{})};
    } catch { return {app:identity}; }
  }
  // Một yêu cầu chỉ đi cùng ngữ cảnh của nhiệm vụ đó; không đọc lại cả DOM.
  async function request(text, hist=null, scope=null, plan=null, options={}) {
    const shared=!!options.shared;
    plan=plan||(typeof SongBrain!=="undefined"?SongBrain.plan(text):{domain:"general"});
    hist=hist??(typeof SongBrain!=="undefined"?SongBrain.historyFor(plan):history());
    if(!shared&&!plan.transform)scope=scope||(typeof TaskScope!=="undefined"?TaskScope.resolve(text,null,hist.filter(h=>h.role==="user").map(h=>h.text)):null);
    if(scope)hist=[];
    const owner=U(),uid=Cloud.uid?.();
    if(!enabled())throw new Error("off");
    const controller=options.controller||new AbortController();
    const timeout=setTimeout(()=>controller.abort(),22000);
    try{
      const token=await Cloud.idToken();
      if(controller.signal.aborted||U()!==owner||Cloud.uid?.()!==uid)throw new Error("stale session");
      const useCatalog=!!scope||plan.domain==="travel";
      const knowledge=useCatalog&&typeof SongKnow!=="undefined"?SongKnow.forAI(scope?.query||text,{isolated:shared||!!scope}):{};
      const r=await fetch(SONG_AI_URL,{method:"POST",signal:controller.signal,headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},
        body:JSON.stringify({groupCode:U()?.group?.pending?null:U()?.group?.code,question:String(text).slice(0,600),history:hist,context:{...context(text,scope,plan,shared),...knowledge},...pref(),lang:typeof SongI18n!=="undefined"&&SongI18n.on()?SongI18n.lang():undefined})});
      if(controller.signal.aborted||U()!==owner||Cloud.uid?.()!==uid)throw new Error("stale session");
      if(r.status===402){if(typeof SongBilling!=="undefined")SongBilling.refresh();throw new Error("subscription-required");}
      if(r.status===429){
        const next=await r.json().catch(()=>({}));
        if(!controller.signal.aborted&&U()===owner&&Cloud.uid?.()===uid)blockedUntil=Date.now()+Math.min(86400,Math.max(60,Number(next.retryAfter)||300))*1000;
        throw new Error("limit");
      }
      if(!r.ok){if(++fails>=3){blockedUntil=Date.now()+60000;fails=0;}throw new Error("http "+r.status);}
      const {reply,tier,effort,model}=await r.json();
      if(typeof reply!=="string"||!reply.trim())throw new Error("empty");
      if(controller.signal.aborted||U()!==owner||Cloud.uid?.()!==uid)throw new Error("stale session");
      fails=0;
      return {reply,tier,effort,model};
    }finally{clearTimeout(timeout);}
  }
  // Nhân vật của từng nơi đến (vn.js): gửi mã nhân vật, dữ liệu nơi đó và trạng thái chuyến (ngày, lịch, quỹ như Sóng vẫn gửi). Không gửi tên, tuổi, thu nhập.
  async function askGuide(text,hist,guide,context,controller=new AbortController()){
    if(!enabled())throw new Error("off");
    const owner=U(),uid=Cloud.uid?.(),timeout=setTimeout(()=>controller.abort(),22000);
    try{
      const token=await Cloud.idToken();
      if(U()!==owner||Cloud.uid?.()!==uid)throw new Error("stale session");
      const r=await fetch(SONG_AI_URL,{method:"POST",signal:controller.signal,headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},
        body:JSON.stringify({groupCode:U()?.group?.pending?null:U()?.group?.code,guide,question:String(text).slice(0,600),history:hist,context:{task_scope:"trip",...context},...pref(),lang:typeof SongI18n!=="undefined"&&SongI18n.on()?SongI18n.lang():undefined})});
      if(!r.ok)throw new Error(r.status===429?"limit":"http "+r.status);
      const {reply,tier}=await r.json();
      if(typeof reply!=="string"||!reply.trim())throw new Error("empty");
      if(U()!==owner||Cloud.uid?.()!==uid)throw new Error("stale session");
      return {reply:tidy(reply),tier};
    }finally{clearTimeout(timeout);}
  }
  // Tra giá một điểm hoặc món trên web. Chỉ gửi mã, tên và nơi, không gửi gì về người dùng
  async function price(item,controller=new AbortController()){
    if(!enabled())throw new Error("off");
    const timeout=setTimeout(()=>controller.abort(),25000);
    try{
      const token=await Cloud.idToken();
      const r=await fetch(SONG_AI_URL,{method:"POST",signal:controller.signal,headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({action:"price",groupCode:U()?.group?.pending?null:U()?.group?.code,...item})});
      const x=await r.json().catch(()=>({}));
      if(!r.ok)throw new Error(x.error||"http "+r.status);
      return x;
    }finally{clearTimeout(timeout);}
  }
  async function ask(text,hist=null){return (await request(text,hist)).reply;}
  async function askGroup(text,hist=[]){
    const plan=typeof SongBrain!=="undefined"?SongBrain.analyze(text):{domain:"general"};
    return (await request(text,hist,null,plan,{shared:true})).reply;
  }
  // Bỏ ký hiệu LaTeX/Markdown mà một số mô hình hay viết, đổi sang chữ dễ đọc trên điện thoại
  function tidy(t) {
    let s = String(t);
    for (let i = 0; i < 3; i++) s = s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "($1)/($2)").replace(/\\sqrt\{([^{}]*)\}/g, "√($1)").replace(/\\(?:text|mathrm|mathbf|boxed)\{([^{}]*)\}/g, "$1");
    s = s.replace(/\^\{([^{}]{1,6})\}/g, (m, e) => /^[0-9]$/.test(e) ? "⁰¹²³⁴⁵⁶⁷⁸⁹"[e] : "^" + e)
      .replace(/\^([0-9])(?![0-9])/g, (m, e) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[e])
      .replace(/\\(?:cdot)/g, "·").replace(/\\times/g, "×").replace(/\\pm/g, "±").replace(/\\(?:Rightarrow|implies)/g, "⇒").replace(/\\(?:le|leq)\b/g, "≤").replace(/\\(?:ge|geq)\b/g, "≥").replace(/\\neq\b/g, "≠").replace(/\\Delta/g, "Δ")
      .replace(/\\[\[\]()]/g, "").replace(/\\[,;!]|\\quad|\\qquad/g, " ").replace(/\$\$?/g, "")
      .replace(/^#{1,6}\s*/gm, "").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/^\s*[-*]\s+/gm, "• ")
      .replace(/[ \t]{2,}/g, " ");
    return s.trim();
  }
  // Trả về true nếu đã nhận việc trả lời (kể cả khi đang chờ AI)
  let turn=0, inFlight=null;
  function newTurn(){turn++;if(inFlight){inFlight.controller.abort();inFlight.typing.remove();inFlight=null;}}
  function answer(text, fallback, after) {
    if (!enabled()) return false;
    const owner=U(), uid=Cloud.uid?.(), id=turn;
    const plan=typeof SongBrain!=="undefined"?SongBrain.plan(text):{domain:"general"};
    const scope=!plan.transform&&typeof TaskScope!=="undefined"?TaskScope.current():null;
    if(inFlight?.id===id&&inFlight.owner===owner)return true;
    const controller=new AbortController();
    const current=()=>turn===id&&U()===owner&&Cloud.uid?.()===uid;
    const typing = addMsg('<span class="typing" aria-label="Sóng đang nghĩ"><i></i><i></i><i></i></span>', "bot");
    typing.classList.add("is-typing");
    const ticket={id,owner,controller,typing};inFlight=ticket;
    request(text,null,scope,plan,{controller}).then(({reply,tier,effort,model}) => {
      typing.remove();
      if(inFlight===ticket)inFlight=null;
      if(!current())return;
      if(scope && /\b(?:tao nhom moi|them nguoi vao nhom|them thanh vien vao nhom|xac nhan (?:lai )?(?:so nguoi|si so) trong nhom|kiem tra lai thong tin nhom)\b/.test(normalized(reply))){
        if(scope.request&&scope.query){HotelAdvice.capacityQuery(scope.query,{external:scope.beneficiary==="external"});return;}
        bot("Mình tư vấn riêng, không cần đổi nhóm. Bạn cho mình số người và loại chỗ ở cần tìm nhé.",menuChips());return;
      }
      if(!scope&&typeof SongBrain!=="undefined")SongBrain.record(text,reply,plan);
      const who = (tier || model || "AI") + (effort ? " · " + effort : "");
      const act=SongActions.extract(tidy(reply));
      bot(esc(act.text||"Bạn xác nhận giúp mình nhé.").replace(/\n+/g, "<br>") + `<br><span class="hint">✨ Sóng trả lời bằng ${esc(who)}, có thể chưa chính xác. Thấy sai thì nhắn “sai rồi” nha.</span>`, after ? [] : [...act.chips,...menuChips()]);
      if (after) setTimeout(()=>{if(current())after();}, 600);
    }).catch((e) => { typing.remove(); if(inFlight===ticket)inFlight=null; if(!current())return;
      if (typeof SongDiag !== "undefined") SongDiag.record("ai-fail", String(e?.message || e), {});
      // Fallback chỉ dùng luật một lần; không vòng lại Worker trong cùng lượt.
      fallbackDepth++;
      try{fallback();}catch{bot("AI chưa trả lời được, bạn thử lại sau nhé. Sóng chưa thực hiện thay đổi nào.",menuChips());}
      finally{fallbackDepth--;}
    });
    return true;
  }
  // Câu này có giống một câu hỏi không (để biết lúc đang khảo sát người dùng hỏi chuyện khác)
  function looksLikeQuestion(text) {
    const t = " " + normalized(String(text)).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim() + " ";
    return /\?\s*$/.test(String(text)) || / (la gi|bao nhieu|the nao|nhu nao|tai sao|vi sao|sao lai|lam sao|o dau|khi nao|may gio|co phai|giai|tinh|giai thich|cho hoi|hoi chut|ai la|cai gi|nghia la) /.test(t);
  }
  // Chặt hơn looksLikeQuestion: dùng khi đang khảo sát, để câu trả lời bình thường ("20", "đi làm", "Lan?") không bị coi là câu hỏi
  function isSideQuestion(text) {
    const raw = String(text);
    if (raw.startsWith("__")) return false;
    const t = " " + normalized(raw).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim() + " ";
    if (t.trim().split(" ").length < 3) return false;
    return / (giai|phuong trinh|bat phuong trinh|dao ham|tich phan|chung minh|la gi|nghia la|tai sao|vi sao|lam sao|the nao|nhu nao|giai thich|cho hoi|hoi chut|cong thuc|dich sang|dich giup|viet giup|ke chuyen|bao nhieu phan tram) /.test(t)
      || /[=^√∫]|\bx\s*\^?2\b/.test(raw);
  }
  // Những câu rõ ràng cần AI (viết hộ, dịch, giải thích "tại sao", so sánh, lời khuyên dài): hỏi AI trước,
  // không để luật bắt từ khoá ("góp", "vé", "biển"…) chộp mất. Lệnh của app (góp 200k, đổi…, sửa…) không tính.
  let skipOnce = "";
  function aiFirst(text) {
    const raw = String(text);
    if (raw.startsWith("__") || raw === skipOnce) { if (raw === skipOnce) skipOnce = ""; return false; }
    const t = " " + normalized(raw).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim() + " ";
    const n = t.trim().split(" ").length;
    if (/^ (gop|dong|nop|rut|doi|sua|chinh|them|bo|xoa|reset|dat lai|khoi phuc) /.test(t) || / (gop|dong|nop) \d/.test(t)) return false;
    const write = / (viet|soan|thao) (giup|ho|cho|mot|1|loi|tin|bai|doan|email|thu|status|caption)|loi nhan|tin nhan (ru|nhac|moi)|caption|bai dang /.test(t);
    const translate = / (dich|translate) (sang|ra|giup|cau|doan|tieng)/.test(t);
    const explain = n >= 5 && / (tai sao|vi sao|giai thich|y nghia|lich su cua|nguon goc) /.test(t);
    const compare = n >= 6 && / (so sanh|khac nhau|hay hon|tot hon|cai nao (tot|thoai mai|hon|nen)|nen chon .+ hay) /.test(t);
    return write || translate || explain || compare;
  }
  function answerFirst(text, rest) {
    if (!enabled() || !aiFirst(text)) return false;
    return answer(text, () => { skipOnce = String(text); rest(text); });
  }
  return { answer, answerFirst, aiFirst, ask, askGroup, askGuide, price, newTurn, tidy, enabled, looksLikeQuestion, isSideQuestion, MODELS, EFFORTS, pref, setPref, labelOf };
})();

// Khi quy tắc không hiểu: hỏi AI trước, AI lỗi thì quay về câu "chưa bắt được ý"
if (typeof Talk !== "undefined") {
  const fallback0 = Talk.fallback;
  Talk.fallback = function (text) {
    if (SongAI.enabled() && String(text).trim().length >= 4 && !String(text).startsWith("__")) {
      return SongAI.answer(text, () => fallback0(text));
    }
    return fallback0(text);
  };
}
