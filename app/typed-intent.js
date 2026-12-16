/* Typed input for sensitive operations. Preserve accents before folding for search.
 * Numbers are not money simply because a message contains a financial homonym.
 * No writes or AI guesses in this module. */
const TypedIntent = (() => {
  const plain = s => normalized(String(s || "").normalize("NFC")).replace(/\s+/g," ");
  const unit = /(?:\d+(?:[.,]\d+)*)\s*(?:trieu|tr|nghin|ngan|k|cu|vnd|dong|d)(?![a-z])/;
  const quantity = /\b(?:\d+(?:[.,]\d+)*|mot|hai|ba|bon|tu|nam|sau|bay|tam|chin|muoi)\s+(?:nguoi|khach|thanh vien|dua|phong|can ho|giuong|dem|ngay|tuan|tuoi|sao|lan|gio|phut|km|kg|met|cai|chiec|ve)\b/;
  const date = /\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b/;
  function nonMoney(raw) {
    const t=plain(raw);
    // A mixed quantity-and-money utterance needs separate extraction, not a guess.
    return quantity.test(t)||date.test(t);
  }
  function explicitCurrency(raw){return unit.test(plain(String(raw).replace(/₫/g,"đ")));}
  function expense(raw){
    const s=String(raw).normalize("NFC").toLowerCase().trim(), t=plain(s);
    // "chỉ" (only) is not "chi" (spend), even when accent folding is useful elsewhere.
    if(/^(?:(?:da|toi|minh|em|anh|chi|chung toi) )*chi (?:can|muon|co|hoi|xem|tim|chon|yeu cau|la|con|biet|dinh)\b/.test(t)||
       /^(?:(?:tôi|mình|em|anh|đã|chúng tôi)\s+)*chỉ\b/u.test(s))return false;
    return /^(?:(?:da|toi|minh|em|anh|chung toi) )*(?:chi|tieu|tra tien)\s+/.test(t)&&!/^chi phi\b/.test(t)&&
      !/\b(?:bao nhieu|may tien|neu|gia su|se chi|chua chi|khong chi)\b/.test(t)&&!/\?/.test(s);
  }
  function expenseAmount(raw){
    if(!expense(raw)||nonMoney(raw)||!explicitCurrency(raw))return null;
    const r=readNumberReply(raw,true);
    return r?.kind==="exact"&&Number.isSafeInteger(r.low)&&r.low>0&&r.low<=1e9?r.low:null;
  }
  const counts={mot:1,hai:2,ba:3,bon:4,tu:4,nam:5,sau:6,bay:7,tam:8,chin:9,muoi:10};
  const count="(\\d{1,3}|mot|hai|ba|bon|tu|nam|sau|bay|tam|chin|muoi)";
  function roomCapacity(raw){
    const t=plain(raw).replace(/[,.!?;:]/g," ").replace(/\s+/g," ").trim();
    if(/^(?:__|doi |sua |chinh |cap nhat |chia phong )/.test(t)||/\b(?:tach phong|nam rieng|nu rieng|nam va|nu va|khong o chung|nhieu phong|[2-9]\d* phong|gop|da chi|tra tien)\b/.test(t))return null;
    const patterns=[
      new RegExp("\\b(?:phong(?: khach san| nghi| o)?|can ho|villa) (?:cho |chua |toi da )?"+count+" (?:nguoi|khach)\\b"),
      new RegExp("\\b"+count+" (?:nguoi|khach) (?:o |chung |o chung )?(?:mot|1) (?:phong|can ho|villa)\\b"),
      new RegExp("\\b"+count+" (?:nguoi|khach)\\s*/\\s*phong\\b"),
      new RegExp("\\bmoi phong "+count+" (?:nguoi|khach)\\b")
    ];
    for(const re of patterns){
      const m=t.match(re);if(!m)continue;
      const guests=Number(m[1])||counts[m[1]];
      if(guests>=1&&guests<=300)return {guests,phrase:m[0],clear:/\b(?:khong yeu cau gi(?: them)?|khong can gi them|chi can|chi muon|khong can tien ich)\b/.test(t),kind:/\bcan ho\b/.test(m[0])?"apartment":/\bvilla\b/.test(m[0])?"villa":"room"};
    }
    return null;
  }
  return {nonMoney,explicitCurrency,expense,expenseAmount,roomCapacity};
})();
