/* Read-only consultation context is NOT the user's group/profile.
 * Keep the current task in memory, per account, and derive facts from user text only.
 * Never make a change to group membership from a consultation. */
const TaskScope=(()=>{
 const norm=s=>normalized(String(s||"")).replace(/\s+/g," ").trim();
 const external=t=>/\b(?:tim ho|hoi ho|tu van ho|cho nguoi than|cho ban toi|cho ban minh|cho nguoi khac|cho khach|nguoi than (?:toi|minh|em|anh)|ban (?:toi|minh) (?:muon|can|dang)|khong phai nhom (?:toi|minh)|khong lien quan den nhom|chi tham khao)\b/.test(t);
 const lodging=t=>/\b(?:phong|khach san|cho o|can ho|villa|resort|homestay|luu tru)\b/.test(t);
 const own=t=>/\b(?:nhom|doan|ho so|quy) (?:cua )?(?:toi|minh|em|anh)\b/.test(t);
 const change=t=>/\b(?:tao nhom|them thanh vien|them nguoi vao nhom|roi nhom|xoa nhom|doi si so|cap nhat (?:nhom|doan|ho so)|sua ho so|doi cach chia phong)\b/.test(t);
 const newTopic=t=>/\b(?:gop|rut|nop|da chi|tien do quy|lich gop|lich su gop|con thieu|thu nhap|luong|giai phuong trinh|dich sang|viet giup|ke chuyen|tam su|thoi tiet|ve may bay|xe khach|tau hoa|mon an|an gi|di dau|ba na|cau rong)\b/.test(t);
 const shortFollow=t=>/^(?:con |the |vay |a ma |uu tien |toi muon |minh muon )?(?:gia|bao nhieu|re hon|duoi |gan bien|sat bien|view bien|gan song|ven song|trung tam|khong yeu cau|khong can|o dau|sao nao|co ho boi|co bua sang|tim them|cho nao|[1-5] sao|ngan sach|moi phong|moi dem|ca chuyen|ca ky|[0-9]+\s*(?:dem|trieu|tr|k|nghin|ngan|dong))\b/.test(t);
 const countFollow=t=>t.match(/^(?:(?:doi (?:thanh|sang)|sua lai|thuc ra|a ma|khong phai|nham|la)\s+)?(\d{1,3})\s*(?:nguoi|khach)[.!?]*$/);
 const label=k=>({room:"phong",villa:"villa",apartment:"can ho"})[k]||"phong";
 function resolve(raw, previous=null, history=[]){
  const t=norm(raw);
  if(!t||t.startsWith("__")||change(t)||newTopic(t)||own(t)&&!external(t)&&!lodging(t)||
    /\b(?:dung tu van|tu van lai|dat phong|huy phong)\b/.test(t))return null;
  const req=TypedIntent.roomCapacity(raw);
  const other=external(t);
  const split=/\b(?:chia phong|tach phong|nam rieng|nu rieng|nhieu phong)\b/.test(t);
  const pair=/\b(?:cap doi|hai dua|vo chong|ban trai|ban gai|nguoi yeu|trang mat)\b/.test(t);
  // A party isn't necessarily one room. Explicit external party advice starts
  // its own read-only questionnaire, never HotelAdvice.fromProfile().
  if((!req||split)&&(other&&lodging(t)&&(split||pair||/\b(?:khach san|cho o|luu tru)\b/.test(t))||previous?.beneficiary==="external"&&split&&!own(t))){
    return {mode:"party_consultation",beneficiary:"external",request:null,guests:previous?.request?.guests??null,details:previous?.details||[],query:String(raw).slice(0,600)};
  }
  if(split)return null;
  const corrected=countFollow(t);
  const bare=t.match(/^(\d{1,3})[.!?]*$/);
  if(!req&&!other&&(!previous||!shortFollow(t)&&!corrected&&!(bare&&!previous.request)))return null;
  let prior=previous;
  if(other&&!prior){
    // Chỉ khôi phục yêu cầu từ tin người dùng, không từ câu trả lời sai của AI.
    for(const entry of history.slice(-4).reverse()){
      const p=norm(entry);
      if(change(p)||newTopic(p))break;
      const found=TypedIntent.roomCapacity(entry);
      if(found){prior={request:found,details:[p.replace(found.phrase," ")]};break;}
      if(lodging(p)&&/\b(?:tu van|goi y|tim|chon|can|de xuat)\b/.test(p)){
        prior={mode:"party_consultation",request:null,details:[p]};break;
      }
      if(!external(p)&&!shortFollow(p)&&!lodging(p))break;
    }
  }
  if(other&&!lodging(t)&&!prior&&!req)return null;
  if(other&&!req&&prior?.mode==="party_consultation")
    return {mode:"party_consultation",beneficiary:"external",request:null,details:prior.details||[],query:String(raw).slice(0,600)};
  const beneficiary=other||prior?.beneficiary==="external"&&!own(t)?"external":"consultation";
  let request=req||prior?.request||null;
  const n=+(corrected?.[1]||(!request&&bare?.[1])||0);
  if(!req&&prior&&n>=1&&n<=300)request={guests:n,kind:request?.kind||"room"};
  // Chi tiết theo từng lượt để giá, khu vực, tiện ích mới thay thế giá trị cũ.
  let details=prior?.details?.slice()||[];
  if(req&&(!prior?.request||prior.request.kind!==req.kind))details=[];
  if(/\b(?:khong yeu cau gi(?: them)?|khong can gi them)\b/.test(t))details=[];
  else {
    const detail=req?t.replace(req.phrase," ").trim():shortFollow(t)&&!corrected?t:other&&!prior?t:"";
    if(detail&&!/^(?:gia bao nhieu|bao nhieu|o dau|tim them|cho nao)[.!?]*$/.test(detail))details.push(detail.slice(0,200));
  }
  details=details.slice(-6);
  const query=(request?label(request.kind)+" "+request.guests+" nguoi ":"")+details.join("; ");
  return {mode:"consultation",beneficiary,request,details,query:query.slice(0,1000)};
 }
 let active=null, owner=null, stamp=0;
 function observe(raw){
  const u=U();if(owner!==u||Date.now()-stamp>10*60e3){active=null;owner=u;}
  const history=[...msgs.querySelectorAll(".msg.user .bubble")].map(x=>x.innerText||x.textContent||"").slice(-5,-1);
  active=resolve(raw,active,history);stamp=Date.now();return active;
 }
 function current(){return owner===U()&&Date.now()-stamp<=10*60e3?active:null;}
 function handle(raw){
  const s=current();if(!s)return false;
  if(s.mode==="party_consultation"){
    active=null; // The dedicated questionnaire owns subsequent turns.
    HotelAdvice.startExternal(s.query,{guests:s.guests,details:s.details});
    return true;
  }
  if(s.request&&s.query)return HotelAdvice.capacityQuery(s.query,{external:s.beneficiary==="external",request:s.request,details:s.details});
  // No confirmed party size. Do not borrow the account's group size.
  if(s.beneficiary==="external"){
    bot("Được nhé, mình tư vấn riêng cho người bạn đang tìm hộ, không cần thay đổi nhóm hay hồ sơ của bạn. Họ cần một phòng chứa bao nhiêu người? Nếu muốn chia nhiều phòng, hãy nhắn “tư vấn chia phòng” và số người.",menuChips());
    return true;
  }
  return false;
 }
 function context(s){
  return {task_scope:"consultation",beneficiary:s?.beneficiary==="external"?"external":"unspecified",requested_capacity:s?.request?.guests??null,
    requested_unit:s?.request?.kind??null,request_details:s?.query||"",
    instruction:"Đây là tư vấn riêng, không phải yêu cầu sửa nhóm/hồ sơ. Không hỏi xác nhận số người nhóm tài khoản. Chỉ dùng yêu cầu hiện tại; thiếu dữ liệu thì hỏi về người cần tư vấn."};
 }
 return {resolve,observe,current,handle,context};
})();
