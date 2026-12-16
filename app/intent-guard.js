/* Narrow, read-only intent guard. Unknown queries fall through to existing router.
   Do not intercept confirmation, editing, onboarding, crisis or compound actions. */
const IntentGuard = (() => {
  const n = s => " " + normalized(String(s)).replace(/[^a-z0-9]+/g," ").trim() + " ";
  const query = / (gia|bao nhieu|may tien|ton bao|het bao|o dau|dia chi|may gio|gio mo|mo cua|dong cua|luc nao|khi nao|so sanh|nao re|re hon|cai nao) /;
  const finance = / (quy|gop|dong tien|nop tien|tiet kiem|tien do|lich gop|chi tieu|chi phi chuyen di|ngan sach) /;
  const edit = / (them|xoa|doi|sua|huy|hoan tac|bo|dat|book|chon|cap nhat|chuyen|nop|dong|gop) /;
  const namedItems = raw => {
    const t=n(raw);
    const full=CATALOG.filter(it=>t.includes(n(it.name)));
    return full.length?full:Agent.findItems(raw);
  };
  function arithmetic(raw){
    // Only an entire, simple arithmetic question. No eval, no financial expressions.
    const t=normalized(raw).replace(/^\s*(?:(?:song oi|song a|cho minh hoi|ban oi|e song|nhan tien|giup minh|ne|a ma)\s*[,!:]?\s*)+/,"")
      .replace(/\s+(?:nha|nhe|vay|voi|a|di|ne|khong nhi)\s*[?!.,]*$/,"").trim();
    const m=/^(?:tinh\s+)?(-?\d{1,8})\s*(\+|-|\*|×|\/|÷|cong|tru|nhan|chia)\s*(-?\d{1,8})(?:\s*(?:bang|la)\s*(?:bao nhieu|may|gi|bn))?\s*[?!.]*$/.exec(t);
    if(!m)return null;
    const a=Number(m[1]),b=Number(m[3]),op=m[2];
    const result=op==="+"||op==="cong"?a+b:op==="-"||op==="tru"?a-b:op==="*"||op==="×"||op==="nhan"?a*b:b===0?null:a/b;
    if(result===null)return "Không thể chia cho 0.";
    if(!Number.isFinite(result)||Math.abs(result)>Number.MAX_SAFE_INTEGER)return null;
    const sign=op==="cong"?"+":op==="tru"?"−":op==="nhan"?"×":op==="chia"?"÷":op;
    return a+" "+sign+" "+b+" = "+String(result);
  }
  function generic(raw,t){
    if(finance.test(t)||/ (da nang|du lich|chuyen di|khach san|phong|ve may bay|xe khach|tau hoa|mon an) /.test(t))return false;
    return / (giai phuong trinh|phuong trinh|dao ham|tich phan|cong thuc hoa hoc|thu do|truyen kieu|trai dat|quang hop|transistor|ram may tinh|ngon ngu lap trinh|dich|kilogram|gram|chau luc) /.test(t)
      || / (la gi|nghia la gi|giai thich) /.test(t)&&/ (python|javascript|verilog|fpga|cpu|ram|toan|vat ly|hoa hoc|sinh hoc|lich su|dia ly) /.test(t)
      || / (mot tuan|mot nam) co (may|bao nhieu) ngay /.test(t);
  }
  function lookupHotel(raw,t){
    if(!/ (khach san|hotel|resort|ks|gia phong|cho o) /.test(t)||!query.test(t)||edit.test(t))return false;
    // Prefer full catalog names, including names whose English spelling differs from Vietnamese.
    const variants = s=>[n(s),n(s).replace(/\bda nang\b/g,"danang"),n(s).replace(/\bdanang\b/g,"da nang")];
    const ts=variants(raw);
    const hit=HOTEL_DATA.hotels.filter(h=>variants(h.name).some(k=>ts.some(x=>x.includes(k)))).sort((a,b)=>b.name.length-a.name.length)[0];
    if(!hit)return false;
    const rates=hit.rooms.map(r=>r.rate).filter(x=>Number.isFinite(x)&&x>0);
    const price=rates.length?"Giá tham khảo từ <b>"+fmt(Math.min(...rates))+"</b>/phòng/đêm. Chưa xác nhận phòng trống hoặc giá theo ngày.":"Sóng chưa có giá phòng đã tra.";
    const addr=hit.address?"📍 "+esc(hit.address):"Sóng chưa có địa chỉ chi tiết.";
    bot("🏨 <b>"+esc(hit.name)+"</b>"+(hit.stars?" · "+hit.stars+" sao":"")+"<br>"+addr+"<br>"+price+"<br><span class=\"hint\">"+esc(DataAge.note())+"</span>",menuChips());
    return true;
  }
  function handle(raw){
    if(!U()||!P().onboarded||flow||editing||proposal||String(raw).startsWith("__")||(typeof Feedback!=="undefined"&&Feedback.active()))return false;
    const t=n(raw);
    // Safety routing runs in original route first, including crisis recognition.
    const a=arithmetic(raw);
    if(a!==null){bot(esc(a),menuChips());return true;}
    // Preserve hypothetical calculations and requests that explicitly change the plan.
    if(/ (neu|gia su|lo nhu|tinh thu|thu tinh) /.test(t))return false;
    if(lookupHotel(raw,t))return true;
    if(query.test(t)){
      const items=namedItems(raw);
      if(items.length){
        // Explicit comparison is handled by existing Agent. Do not override mutation requests.
        if(items.length===2&&/ (hay|voi|so sanh|nao re|re hon|cai nao) /.test(t)&&!/ (them|xoa|doi|sua|huy|dat|book|cap nhat|gop|dong|nop|chuyen) /.test(t)){
          const names=items.map(it=>it.name.split(/\s[–(&\-:]|\s\(/)[0]);
          // Canonical pair avoids incidental "bơ" / "bỏ" and small-talk keywords.
          if(!/ (bo khoi|bo bot|bo di|khong di|khong an) /.test(t)&&!/^(?:\s*(?:song oi|song a|ban oi|nhe|nhan tien|a ma)\s+)*\s*bo /.test(t))return Agent.handle(names.join(" với ")+( / (nao re|re hon) /.test(t)?" cái nào rẻ hơn?":" so sánh"));
        }
        if(items.length===1){
          const it=items[0];
          const rest=t.replace(n(it.name)," ").replace(n(it.name.split(/\s[–(&\-:]|\s\(/)[0])," ").replace(/ +/g," ");
          // Explicit read-only intents outrank incidental words in item names.
          const time=/ (may gio|gio mo|mo cua|dong cua|luc nao|khi nao) /.test(rest);
          const price=/ (gia|bao nhieu|may tien|ton bao|het bao) /.test(rest);
          const where=/ (o dau|dia chi) /.test(rest);
          if(!/ (them|xoa|doi|sua|huy|bo|dat|book|chon|cap nhat|gop|dong|nop|chuyen) /.test(rest)&&(time||price||where)){
            const canonical=it.name.split(/\s[–(&\-:]|\s\(/)[0];
            // Use canonical short name; original Agent retains its follow-up memory.
            return Agent.handle(canonical+(time?" mấy giờ mở cửa":where?" ở đâu":" giá bao nhiêu"));
          }
        }
      }
    }
    if(generic(raw,t)){
      const fallback=()=>bot("Câu này ngoài phạm vi dữ liệu offline của Sóng. Khi có kết nối AI, mình có thể giúp bạn giải thích; hiện mình chưa có đáp án đáng tin cậy.",menuChips());
      if(typeof SongAI!=="undefined"&&SongAI.enabled()&&SongAI.answer(raw,fallback))return true;
      fallback();return true;
    }
    // Only unambiguous completed contribution statements without accents. Never auto-confirm.
    if(!/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(raw)&&
      / (?:da )?(?:gop|dong|nop) \d/.test(t)&&!/[?]/.test(raw)&&!/(?:^| )(?:neu|gia su|chua|khong|ko|bao nhieu|may|se|du kien|roi khong|nhi)(?: |$)/.test(t)){
      const m=/\b(?:gop|dong|nop)\s+(\d+(?:[.,]\d+)?\s*(?:k|tr|trieu|nghin|ngan|vnd|d)(?:\d{1,2})?)\s+(?:roi|xong)\b/.exec(normalized(raw));
      if(m){const r=readNumberReply(m[1],true);if(r?.kind==="exact"&&r.low>0&&r.low<=1e9){confirmPay(r.low);return true;}}
    }
    return false;
  }
  return {handle,arithmetic};
})();
