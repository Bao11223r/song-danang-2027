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
 const shortFollow=t=>/^(?:con |the |vay |a ma )?(?:gia|bao nhieu|re hon|duoi |gan bien|khong yeu cau|khong can|o dau|sao nao|co ho boi|co bua sang|tim them|cho nao|[1-5] sao)\b/.test(t);
 function resolve(raw, previous=null, history=[]){
  const t=norm(raw);
  if(!t||t.startsWith("__")||change(t)||newTopic(t)||own(t)&&!external(t)&&!lodging(t))return null;
  const req=TypedIntent.roomCapacity(raw);
  const other=external(t);
  // Explicit group edits stay in the original workflow; asking for a room is read-only.
  if(!req&&!other&&(!previous||!shortFollow(t)&&!lodging(t)&&!/^\d{1,3}\s*(?:nguoi|khach)?[.!?]*$/.test(t)))return null;
  if(!req&&!previous&&!other)return null;
  if(!req&&!lodging(t)&&!other&&!shortFollow(t)&&!/^\d{1,3}\s*(?:nguoi|khach)?[.!?]*$/.test(t))return null;
  let prior=previous;
  if(other&&!prior){
    // Only recent USER utterances, never the model's assumptions.
    for(const entry of history.slice(-4).reverse()){
      const p=norm(entry);
      if(change(p)||newTopic(p))break;
      const found=TypedIntent.roomCapacity(entry);
      if(found){prior={request:found,query:String(entry)};break;}
      if(!external(p)&&!shortFollow(p)&&!lodging(p))break;
    }
  }
  if(other&&!lodging(t)&&!prior&&!req)return null;
  let request=req||prior?.request||null;
  const number=t.match(/^(\d{1,3})\s*(?:nguoi|khach)?[.!?]*$/);
  if(!request&&previous?.beneficiary==="external"&&number&&+number[1]>=1&&+number[1]<=300)request={guests:+number[1],kind:"room"};
  const beneficiary=other||prior?.beneficiary==="external"&&!own(t)?"external":"consultation";
  // New explicit capacity wins; third-party clarification preserves the last user request.
  let query=req?String(raw):prior?.query||"";
  if(number&&request&&!req)query="phong "+request.guests+" nguoi";
  if(!req&&request&&shortFollow(t)){
    if(/khong yeu cau|khong can gi them|khong can tien ich/.test(t)){
      const label={room:"phong",villa:"villa",apartment:"can ho"}[request.kind];
      query=label+" "+request.guests+" nguoi khong yeu cau gi them";
    } else if(!/^(?:gia|bao nhieu|o dau|tim them|cho nao)\b/.test(t)) query=(query+" "+raw).slice(-600);
  }
  return {mode:"consultation",beneficiary,request,query:query.slice(0,600)};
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
  if(s.request&&s.query)return HotelAdvice.capacityQuery(s.query,{external:s.beneficiary==="external"});
  // No confirmed party size. Do not borrow the account's group size.
  if(s.beneficiary==="external"){
    bot("Được nhé, mình tư vấn riêng cho người bạn đang tìm hộ, không cần thay đổi nhóm hay hồ sơ của bạn. Họ cần một phòng chứa bao nhiêu người? Nếu có ngân sách, bạn nói thêm giúp mình.",menuChips());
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
