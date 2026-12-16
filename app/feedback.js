/* Góp ý cho Sóng và sửa nhanh một mục hồ sơ.
   1. Feedback: người dùng chê, báo lỗi, đề xuất → Sóng phản hồi, ghi lại câu hỏi và câu trả lời bị chê,
      lưu vào dữ liệu của người dùng và gửi ẩn danh cho nhà phát triển (Firestore "feedback", chỉ được tạo, không ai đọc được từ app).
   2. QuickEdit: "đổi tuổi thành 24", "mình tên Hùng chứ không phải Hưng", "đổi sang góp hàng tuần", "ở 3 sao thôi",
      "đoàn giờ 6 người", "đổi hãng sang Bamboo"… → Sóng chỉ sửa đúng mục đó, không bắt khảo sát lại. */
const Feedback = (() => {
  const N = (s) => " " + normalized(String(s || "")).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim() + " ";
  const plain = (html) => { const d = document.createElement("div"); d.innerHTML = html || ""; return (d.innerText || d.textContent || "").replace(/\s+/g, " ").trim(); };
  // Người nhận góp ý: hiện trong câu trả lời của Sóng. Thêm chức danh vào DEV_TITLE nếu muốn (vd. ", kỹ sư …").
  const DEV_NAME = "Hoàng Văn Bảo", DEV_TITLE = "";
  const DEV = `người phát triển hệ thống <b>${DEV_NAME}</b>${DEV_TITLE}`;
  let waiting = null; // đang chờ người dùng nói thêm về góp ý: { kind, q, a, text }

  // Câu hỏi trước đó và câu Sóng vừa trả lời (bỏ qua tin hiện tại của người dùng)
  function lastExchange() {
    const rows = [...msgs.querySelectorAll(".msg:not(.is-typing)")];
    rows.pop(); // tin người dùng vừa gửi
    let a = "", q = "";
    for (let i = rows.length - 1; i >= 0; i--) {
      const r = rows[i];
      if (!a && !r.classList.contains("user")) a = plain(r.innerHTML);
      else if (a && r.classList.contains("user")) {
        const x = plain(r.innerHTML);
        // "ok", "đúng", nút xác nhận… không phải câu hỏi: tìm tiếp câu trước đó
        if (/^(ok|oke|okie|đúng|ừ|uh|có|không|✅.*|✖️.*|đồng ý|thôi)$/i.test(x.trim())) continue;
        q = x; break;
      }
    }
    return { q: q.slice(0, 300), a: a.slice(0, 600) };
  }

  const KINDS = [
    ["wrong", / (tra loi sai|noi sai|sai roi|sai bet|sai het|khong dung|chua dung|tra loi linh tinh|noi linh tinh|vo van|tao lao|khong phai y (minh|toi|em|tao)|hieu sai|hieu nham|tra loi khong lien quan|lac de|khong hieu (minh|toi|y)) /],
    ["long", / (dai qua|dai dong|nhieu chu qua|nhieu chu|lan man|ngan gon (lai|hon)|noi ngan|viet ngan) /],
    ["bug", / (bi loi|loi roi|app loi|web loi|bao loi|bug|khong chay|khong bam duoc|bam khong duoc|treo|dung hinh|khong hien|khong load|trang trang|bi do|bi vo giao dien|vo giao dien) /],
    ["idea", / (gop y|feedback|phan hoi|de xuat|de nghi|y kien|mong (app|song|ung dung)|nen them|nen co|them tinh nang|uoc gi|gia ma|giá ma|co the them|muon them tinh nang) /],
    ["hard", / (kho dung|kho hieu|roi mat|kho nhin|chu nho qua|kho bam|phuc tap qua|lang nhang) /],
  ];
  const kindOf = (text) => { const t = N(text); const k = KINDS.find(([, re]) => re.test(t)); return k ? k[0] : null; };

  async function send(item) {
    try {
      if (typeof Cloud === "undefined" || !Cloud.active()) return false;
      await Cloud.db.add("feedback", { kind: item.kind, text: item.text, q: item.q || "", a: item.a || "", want: item.want || "", at: item.at, v: String(document.querySelector('script[src^="app.js"]')?.src.split("v=")[1] || ""), by: Cloud.uid() });
      return true;
    } catch { return false; }
  }
  function store(item) {
    const u = U();
    u.feedback = (u.feedback || []).slice(-49);
    u.feedback.push(item);
    saveDb();
    send(item).then((ok) => { if (ok) { item.sent = true; saveDb(); } });
  }
  // Gửi lại các góp ý chưa gửi được (mất mạng, chưa đăng nhập máy chủ)
  function flush() {
    const u = typeof U === "function" && U();
    (u?.feedback || []).filter((f) => !f.sent).forEach((f) => send(f).then((ok) => { if (ok) { f.sent = true; saveDb(); } }));
  }

  const chips = () => [{ label: "✏️ Sửa hồ sơ", value: "__edit" }, ...menuChips().slice(0, 3)];
  const REPLY = {
    wrong: (ex) => `Xin lỗi bạn 🙏 Câu vừa rồi Sóng trả lời chưa đúng ý.` +
      (ex.q ? `<br><span class="hint">Bạn hỏi: “${esc(ex.q.slice(0, 80))}”</span>` : "") +
      `<br>Đúng ra bạn muốn Sóng trả lời thế nào? Bạn nhắn một câu, Sóng ghi lại và gửi thông tin về cho ${DEV} để sửa.`,
    long: () => `Sóng ghi nhận rồi 🙏 Sóng sẽ cố nói ngắn hơn, và gửi góp ý này về cho ${DEV} để làm gọn câu trả lời.`,
    bug: (ex, text) => N(text).trim().split(" ").length <= 5
      ? `Ôi, xin lỗi bạn 😥 Bạn kể Sóng nghe thêm chút: lỗi ở mục nào, lúc bạn bấm gì thì bị? Sóng sẽ gửi thông tin về cho ${DEV} sửa ngay.`
      : `Cảm ơn bạn đã báo lỗi 🙏 Sóng sẽ gửi thông tin về cho ${DEV}. Trong lúc chờ, bạn thử tải lại trang xem đỡ chưa nha.`,
    idea: (ex, text) => N(text).trim().split(" ").length <= 4
      ? `Sóng rất muốn nghe 💙 Bạn muốn góp ý gì nè? Cứ nhắn thẳng, Sóng sẽ gửi về cho ${DEV}.`
      : `Ý hay đó! 💡 Sóng sẽ gửi thông tin về cho ${DEV}. Cảm ơn bạn đã giúp Sóng tốt hơn nha.`,
    hard: () => `Cảm ơn bạn đã nói thật 🙏 Bạn thấy khó ở chỗ nào nhất? Nhắn Sóng một câu, Sóng sẽ gửi về cho ${DEV} chỉnh lại.`,
  };
  const ASKS_MORE = (kind, text) => kind === "wrong" || kind === "hard" ||
    (kind === "bug" || kind === "idea") && N(text).trim().split(" ").length <= (kind === "bug" ? 5 : 4);

  function handle(text) {
    if (String(text).startsWith("__")) {
      if (text !== "__feedback") return false;
      waiting = { kind: "idea", q: "", a: "", text: "" };
      bot("Bạn muốn góp ý gì cho Sóng nè? Khen, chê, báo lỗi hay muốn thêm tính năng đều được 💙 Nhắn thẳng vào đây nha.",
        [{ label: "Thôi", value: "__feedback_cancel" }]);
      return true;
    }
    const kind = kindOf(text);
    if (!kind) return false;
    const ex = lastExchange();
    const item = { kind, text: String(text).slice(0, 1000), q: ex.q, a: ex.a, at: Date.now() };
    if (ASKS_MORE(kind, text)) { waiting = item; bot(REPLY[kind](ex, text), [{ label: "Thôi, bỏ qua", value: "__feedback_cancel" }]); return true; }
    store(item);
    bot(REPLY[kind](ex, text), chips());
    return true;
  }
  // Tin tiếp theo sau khi Sóng hỏi thêm: chính là nội dung góp ý
  function follow(text) {
    if (!waiting) return false;
    const item = waiting; waiting = null;
    if (text === "__feedback_cancel" || /^(thoi|bo qua|khong|ko|thoi bo qua|khong co gi)$/.test(N(text).trim())) {
      if (item.text) store(item);
      bot("Ok bạn 😊 Lúc nào muốn góp ý cứ nhắn Sóng nha.", menuChips());
      return true;
    }
    if (item.kind === "wrong") item.want = String(text).slice(0, 600);
    else item.text = (item.text ? item.text + " — " : "") + String(text).slice(0, 900);
    store(item);
    bot(item.kind === "wrong"
      ? `Sóng ghi lại rồi 📝 Cảm ơn bạn chỉ cho Sóng. Sóng sẽ gửi thông tin về cho ${DEV} để lần sau trả lời đúng hơn.`
      : `Sóng sẽ gửi góp ý của bạn về cho ${DEV} 💌 Cảm ơn bạn nhiều nha!`, chips());
    return true;
  }
  const active = () => !!waiting;
  return { handle, follow, active, flush, kindOf };
})();

const QuickEdit = (() => {
  const N = (s) => " " + normalized(String(s || "")).replace(/[^a-z0-9 /]+/g, " ").replace(/\s+/g, " ").trim() + " ";
  // Dấu hiệu người dùng đang muốn sửa thông tin (không phải hỏi)
  const EDIT = / (doi|sua|chinh|cap nhat|thay|nhap lai|khai lai|ghi lai|nham|sai|nhap sai|khai sai|giờ la|gio la|bay gio|thuc ra|chu khong phai|chu ko phai|khong phai|tang len|giam xuong|giam con|thanh|chuyen sang|doi sang|doi qua) /;
  // Lấy phần giá trị sau "thành / là / sang / qua"
  function after(text) {
    const m = /(?:thành|là|sang|qua|bằng|còn|xuống|lên)\s+(.+)$/i.exec(String(text).trim());
    return m ? m[1].replace(/\s+(nha|nhé|nhe|ạ|nhá|đi|giúp mình|giùm|hộ mình|nhé sóng)$/i, "").trim() : "";
  }
  // Chỉ bắt đầu sửa một mục, rồi điền luôn giá trị nếu câu đã có
  function point(key, value, lodgingKeep) {
    startEdit(key, lodgingKeep);
    const asked = msgs.lastElementChild;
    if (!value || !flow) return true;
    asked?.remove();
    answer(flow, value, value.toLowerCase());
    return true;
  }
  // Giữ các câu trả lời chỗ ở khác, chỉ hỏi lại mục được nhắc (và chọn lại phòng)
  function lodgingWithout(...keys) {
    const l = { ...(P().lodging || {}) };
    for (const k of [...keys, "selection"]) delete l[k];
    return l;
  }

  function handle(text) {
    if (!U() || !P().onboarded || String(text).startsWith("__") || leaveEdit.text) return false;
    const raw = String(text), t = N(raw), v = after(raw);
    const editing = EDIT.test(t);
    // Tên: "mình tên Hùng chứ không phải Hưng", "đổi tên thành Hùng", "gọi mình là Bin"
    let m = /(?:đổi|sửa|chỉnh)\s+tên(?:\s+(?:mình|tôi|em|của mình))?\s+(?:thành|là|sang)\s+(.+)$/i.exec(raw)
      || /(?:gọi|kêu)\s+(?:mình|tôi|tớ|em|anh|chị)\s+là\s+(.+)$/i.exec(raw)
      || /(?:mình|tôi|tớ|em)\s+tên(?:\s+là)?\s+(.+?)\s+(?:chứ|chớ)\s+(?:không|ko|k)\s+phải/i.exec(raw)
      || /tên\s+(?:mình|tôi|em)\s+là\s+(.+?)\s+(?:chứ|chớ)\s+(?:không|ko|k)\s+phải/i.exec(raw);
    if (m) {
      const name = cap(m[1].replace(/[.!?]+$/, "").replace(/\s+(nha|nhé|nhe|ạ|đi)$/i, "").trim().slice(0, 30));
      if (!name || name.split(/\s+/).length > 5) return false;
      return point("name", name);
    }
    if (/ ten /.test(t) && / (doi|sua|sai|nham|chinh) /.test(t)) return point("name", "");
    // Tuổi
    if (/ tuoi /.test(t) && (editing || / (roi|moi) /.test(t)) && !/ bao nhieu tuoi /.test(t)) {
      const n = raw.match(/(\d{1,2})\s*tuổi|tuổi\D{0,15}(\d{1,2})|(\d{1,2})\s*$/);
      return point("age", n ? (n[1] || n[2] || n[3]) : "");
    }
    // Công việc
    if (editing && / (sinh vien|di hoc|di lam|ra truong|nghi hoc|tot nghiep|da di lam) /.test(t) && / (gio|doi|sua|da|roi|khong con|thuc ra|nham|sai) /.test(t)) {
      const s = / (ra truong|tot nghiep|di lam|da di lam) /.test(t) && !/ (chua di lam|khong di lam) /.test(t) ? "đi làm" : "sinh viên";
      return point("work", s);
    }
    // Nhịp góp: "đổi sang góp hàng tuần", "góp theo tháng thôi"
    m = / gop (theo|moi|hang) (ngay|tuan|thang) /.exec(t) || / (doi|chuyen) (sang|qua|thanh) (gop )?(hang|moi|theo)? ?(ngay|tuan|thang) /.exec(t);
    if (m && (editing || / (thoi|di|nha|nhe) /.test(t)) && !/\d/.test(raw)) {
      const unit = m[2] && /ngay|tuan|thang/.test(m[2]) ? m[2] : m[5];
      return point("freq", { ngay: "mỗi ngày", tuan: "mỗi tuần", thang: "mỗi tháng" }[unit]);
    }
    // Ngày nhận lương
    m = / (nhan luong|luong ve|ngay luong|ngay nhan tien|nhan tien) .*?(ngay )?(\d{1,2}) /.exec(t);
    if (m && editing) {
      if (P().freq !== "month") return false;
      startEdit("freq");
      if (flow === "freq") { msgs.lastElementChild?.remove(); answer("freq", "mỗi tháng", "mỗi tháng"); }
      if (flow === "payday") { msgs.lastElementChild?.remove(); answer("payday", m[3], m[3]); }
      return true;
    }
    // Giới tính
    if (/ (gioi tinh|xung ho) /.test(t) && editing) return point("gender", / nu /.test(t) ? "nữ" : / nam /.test(t) ? "nam" : "");
    // Sở thích, kiểu chơi
    if (editing && / (so thich|kieu choi|phong cach|thich gi|muon choi) /.test(t)) return point("styles", "");
    // Hãng bay
    m = / (vietjet|bamboo|vietravel|vietnam airlines|vna) /.exec(t);
    if (m && editing && / (hang|bay|ve) /.test(t)) {
      if (P().travel !== "plane") return point("travel", "máy bay");
      startEdit("travel");
      const asked = msgs.lastElementChild;
      if (flow === "travel") { asked?.remove(); answer("travel", "máy bay", "máy bay"); }
      if (flow === "carrier") { msgs.lastElementChild?.remove(); answer("carrier", m[1], m[1]); }
      return true;
    }
    // Chỗ ở: sao, khu, số người, tiện ích, mấy người một phòng
    if (/ ([1-5]|mot|hai|ba|bon|nam) sao /.test(t) && (editing || / (o|thue|dat|chon|lay) /.test(t)) && !/ bao nhieu /.test(t)) {
      const s = raw.match(/([1-5])\s*sao/i);
      return point("lodging", s ? s[1] + " sao" : v || raw, lodgingWithout("stars"));
    }
    if (editing && / (o gan|o khu|o trung tam|o ven|khu o|cho o) /.test(t) && / (bien|song|trung tam|san bay|non nuoc|hai chau|my khe) /.test(t))
      return point("lodging", raw, lodgingWithout("area"));
    if ((editing || / gio /.test(t)) && / (doan|nhom|di cung|ca nhom|so nguoi) /.test(t) && / (\d+ nguoi|\d+ nam|\d+ nu|nguoi di|bao nhieu nguoi) /.test(t) && !/ (phong) /.test(t)) {
      const l = lodgingWithout("groups");
      if (/ \d+ nam .* \d+ nu | \d+ nu .* \d+ nam /.test(t)) { l.mix = "both"; l.sharing = "separate"; }
      else if (!l.sharing || l.sharing === "later") { l.sharing = "together"; }
      const n = raw.match(/(\d{1,3})\s*người/i);
      return point("lodging", l.sharing === "separate" ? raw : (n ? n[1] : ""), l);
    }
    if (editing && / (nguoi (mot|1|moi) phong|moi phong|1 phong|mot phong) /.test(t)) {
      const n = raw.match(/(\d{1,2})\s*người/i);
      return point("lodging", n ? n[1] : "", lodgingWithout("limit"));
    }
    if (editing && / (khach san|phong|tien ich|ho boi|an sang|bep) /.test(t) && / (tien ich|ho boi|an sang|bep|spa|view|giuong) /.test(t))
      return point("lodging", raw, lodgingWithout("services"));
    // Xe máy
    if (editing && / (xe may|thue xe|di xe) /.test(t) && / (rieng|chung|mot minh|cho nhau) /.test(t))
      return point("transport", / (rieng|mot minh) /.test(t) ? "riêng" : "chung");
    // Mức chi tiêu
    if (editing && / (muc chi|chi tieu|ngan sach) /.test(t) && / (tiet kiem|vua|thoai mai|sang|re) /.test(t))
      return point("budget", / (tiet kiem|re) /.test(t) ? "tiết kiệm" : / (thoai mai|sang) /.test(t) ? "thoải mái" : "vừa phải");
    // Tiền quà, đồ đi biển: "đổi tiền quà thành 500k"
    if (editing && / (qua|dac san|mua sam) /.test(t) && /\d/.test(raw)) return point("shop", v || raw.replace(/^\D+/, ""));
    if (editing && / (do di bien|quan ao|do boi) /.test(t) && /\d/.test(raw)) return point("gear", v || raw.replace(/^\D+/, ""));
    // Thu nhập có kèm số: "khai sai lương rồi, lương 15 triệu", "lương mình giờ 12tr"
    if (/ (luong|thu nhap) /.test(t) && /\d/.test(raw) && !/ (gop|dong|nop|bao nhieu) /.test(t)) {
      const num = raw.match(/(\d[\d.,]*\s*(?:triệu|trieu|tr|củ|k|nghìn|ngàn)?)(?!.*\d)/i);
      if (num) { proposeNumberEdit("income", num[1]); return true; }
    }
    // Chung chung: "mình khai sai rồi", "sửa hồ sơ"
    if (/ (khai sai|nhap sai|dien sai|nhap nham|khai nham|ho so|thong tin ca nhan|sua thong tin|sua lai thong tin) /.test(t)) { editMenu(); return true; }
    return false;
  }
  return { handle };
})();

// Góp ý gửi chưa được (mất mạng, máy chủ chưa mở) thì thử gửi lại sau khi mở app
addEventListener("load", () => setTimeout(() => { try { if (typeof U === "function" && U()) Feedback.flush(); } catch {} }, 15000));
