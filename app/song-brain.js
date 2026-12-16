/* SongBrain: bộ nhớ chủ đề trong phiên, không ghi vào Firestore/localStorage.
   AI chỉ nhận những lượt liên quan tới nhiệm vụ hiện tại. Quy tắc thực hiện
   nghiệp vụ (quỹ/hồ sơ) vẫn có quyền quyết định; AI không được ghi dữ liệu. */
const SongBrain=(()=>{
  const norm=s=>normalized(String(s||"")).replace(/[^a-z0-9 ]+/g," ").replace(/\s+/g," ").trim();
  const transform=t=>/\b(?:dich (?:sang|ra|giup|ho|cau|doan|tieng)|translate|viet (?:giup|ho|cho|mot|1|loi|tin|bai|doan|email|thu|code|chuong trinh|ham)|soan (?:giup|ho|thu|email|tin|loi)|loi nhan (?:ru|nhac|moi)|tom tat (?:lai|doan|bai|cau|van ban|noi dung|chuong)|viet lai (?:cau|doan|bai|email)|chinh sua (?:cau|doan|bai|email)|khoi tao code)\b/.test(t);
  const learning=t=>/\b(?:verilog|systemverilog|fpga|rtl|axi4|transistor|mosfet|cpu|ram may tinh|python|javascript|arduino|stm32|esp32|phuong trinh|dao ham|tich phan|ma tran|cong thuc hoa hoc|quy dao|lap trinh|khoa hoc|ielts|ngu phap|tu vung|lich su the gioi|thu do|quang hop|di truyen|he nhi phan|bit msb|signed|unsigned)\b/.test(t);
  const travel=t=>/\b(?:da nang|ba na|my khe|son tra|cau rong|hoi an|khach san|cho o|phong nghi|villa|resort|homestay|du lich|chuyen di|di bien|may bay|xe khach|tau hoa|tau lua|ve tau|ve may bay|ve tham quan|chuyen bay|san bay|mon an|dac san|mi quang|bun cha ca|cho con|cho han|check in|lich trinh|di choi|thoi tiet|an gi|di dau)\b/.test(t);
  const account=t=>/\b(?:quy|lich gop|tien do|khoan gop|da gop|dong tien|nop tien|ho so|thu nhap|chi tieu|nhom (?:toi|minh|cua toi|cua minh)|truong nhom|thanh vien|gop \d|rut tien|ngan sach|con thieu)\b/.test(t)&&!/\bquy dao\b/.test(t);
  const action=t=>/^(?:(?:song oi|a ma|ban oi|minh|toi|em|anh|da|vua|giup minh) )*(?:gop|dong|nop|rut|reset|khoi phuc|xoa|doi|sua|chinh|cap nhat|them|bo|dat lai|vao nhom|tao nhom|tham gia nhom)\b/.test(t);
  const correction=t=>/^(?:y (?:toi|minh|em|anh) (?:la|muon noi)|khong phai .+ (?:ma|y toi la|y minh la)|ban hieu nham|song hieu nham|sua lai cau tra loi|tra loi sai y)\b/.test(t);
  const follow=t=>/^(?:cho (?:minh |toi )?(?:mot )?vi du|them vi du|vi du(?: cu the)?|giai thich (?:ky|ki|ro|them|lai|chi tiet|hon)|noi (?:ro|ky|ki|them|ngan gon|de hieu)|phan tich (?:them|sau hon)|trinh bay (?:lai|chi tiet)|tom tat (?:lai|cau tren|phia tren)|tai sao (?:vay|the|lai nhu vay)|vi sao (?:vay|the)|the nghia la gi|cau (?:tren|vua roi)|doan (?:tren|vua roi)|tiep tuc(?: giai thich| nua)?|cu the hon|lam ro hon|cho minh hieu hon)\b/.test(t);
  const refer=t=>/^(?:vay|the thi|neu vay|con neu|con (?:no|cai do))\b/.test(t);
  const open=t=>/\b(?:la gi|nghia la gi|giai thich|hay giai|huong dan|tai sao|vi sao|lam sao|cach lam|cach dung|so sanh|phan tich|chung minh|cho vi du|vi du cu the|what is|how to)\b/.test(t);
  function analyze(raw,previous=null) {
    const t=norm(raw);
    if(!t||String(raw).startsWith("__"))return {domain:"app",intent:"command",route:false,followup:false,transform:false};
    const tr=transform(t), isLearning=learning(t), isTravel=travel(t), isAccount=account(t), mutation=action(t);
    const isCorrection=correction(t),isFollow=follow(t);
    const corrected=isCorrection?t.match(/\b(?:y (?:toi|minh|em|anh) la|ma la|ma) (.+)$/)?.[1]:null;
    if(corrected&&(learning(corrected)||open(corrected))&&!account(corrected)&&!travel(corrected)&&!action(corrected))
      return {domain:"general",intent:"correction",route:true,followup:!!previous&&previous.domain==="general",transform:false};
    // Viết/dịch một câu về tiền không phải lệnh tài chính. Nếu user nhắc
    // một chủ đề mới độc lập thì không khôi phục hội thoại cũ.
    const novel=tr&&!isFollow||isTravel||isAccount||mutation&&!isCorrection&&!isFollow;
    const continuation=!!previous&&!novel&&(isFollow||isCorrection||refer(t)&&previous.domain==="general");
    if(continuation)return {domain:previous.domain,intent:isCorrection?"correction":"followup",route:true,followup:true,transform:tr};
    if(tr)return {domain:"general",intent:"transform",route:true,followup:false,transform:true};
    if(/\b(?:cach dung song|huong dan (?:dung|su dung) song|cach su dung (?:song|app)|song lam duoc|song co the lam|ai (?:lam|tao|code) ra song)\b/.test(t))
      return {domain:"app",intent:"help",route:false,followup:false,transform:false};
    if(isLearning && !isAccount && !isTravel && !mutation)return {domain:"general",intent:"learn",route:open(t)||isCorrection,followup:false,transform:false};
    if(isFollow&&!previous&&!isTravel&&!isAccount)return {domain:"general",intent:"missing_topic",route:true,followup:false,transform:false};
    if(isCorrection&&!previous&&!isTravel&&!isAccount)return {domain:"general",intent:"missing_topic",route:true,followup:false,transform:false};
    const actualFinance=/\b(?:quy|lich gop|khoan gop|da gop|dong tien|nop tien|thu nhap|chi tieu|ngan sach|con thieu|gop \d|rut tien)\b/.test(t);
    if(isTravel&&!mutation&&!actualFinance)return {domain:"travel",intent:"travel_question",route:false,followup:false,transform:false};
    if(isAccount||mutation)return {domain:"account",intent:mutation?"action":"account_question",route:false,followup:false,transform:false};
    if(isTravel)return {domain:"travel",intent:"travel_question",route:false,followup:false,transform:false};
    return {domain:"general",intent:isCorrection?"correction":"question",route:open(t)||isCorrection,followup:false,transform:false};
  }
  let owner=null,thread=null;
  function current(){
    const u=typeof U==="function"?U():null;
    if(!u||u!==owner||!thread||Date.now()-thread.at>15*60e3){ owner=u;thread=null; }
    return thread;
  }
  function observe(text){
    const p=analyze(text,current());
    if(!p.followup)thread=null;
    return p;
  }
  function plan(text){return analyze(text,current());}
  function historyFor(p){
    const t=current();
    return p?.followup&&t?t.entries.map(h=>({...h})):[];
  }
  function record(question,reply,p){
    if(!p||!["general","travel"].includes(p.domain))return;
    const last=current();
    // Giữ tối đa 3 cặp hỏi/đáp trong RAM. Không đọc DOM chứa các lời
    // nhắc hệ thống, tiền, câu khảo sát hay dữ liệu nhóm ở chủ đề khác.
    const entries=p.followup&&last?last.entries.slice(-4):[];
    entries.push({role:"user",text:String(question).slice(0,600)},{role:"assistant",text:String(reply).slice(0,900)});
    thread={domain:p.domain,entries,at:Date.now()};
  }
  function route(text){
    const p=plan(text);
    if(!p.route)return false;
    if(p.intent==="missing_topic"){
      bot("Bạn muốn Sóng giải thích hoặc lấy ví dụ về chủ đề nào? Nhắn lại tên chủ đề giúp mình nhé.",menuChips());
      return true;
    }
    const fallback=()=>bot("Mình hiểu bạn muốn "+(p.followup?"tiếp tục câu hỏi trước":"được giải thích hoặc hỗ trợ bằng AI")+", nhưng kết nối AI hiện chưa trả lời được. Mình chưa có đáp án đáng tin để trả lời thay. Bạn thử lại sau nhé.",menuChips());
    if(typeof SongAI!=="undefined"&&SongAI.answer(text,fallback))return true;
    fallback();return true;
  }
  return {analyze,observe,plan,historyFor,record,route,isTransform:s=>transform(norm(s)),isIndependent:s=>{const p=plan(s);return p.domain==="general"&&p.route&&!p.followup&&p.intent!=="missing_topic";}};
})();
