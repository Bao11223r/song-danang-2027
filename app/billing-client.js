/* Sóng AI: trial / checkout card. Only backend-confirmed payments unlock access. */
const SongBilling=(()=>{
  const URL_BASE="https://song-ai.hoangvanbao0811.workers.dev/billing/";
  let state=null,session=null,busy=false,last=0,requesting=false;
  const current=()=>typeof U==="function"&&U()&&typeof Cloud!=="undefined"&&Cloud.uid?.();
  const group=()=>U()?.group?.pending?null:U()?.group?.code||null;
  const money=n=>new Intl.NumberFormat("vi-VN",{style:"currency",currency:"VND"}).format(n);
  const when=n=>new Date(n).toLocaleString("vi-VN",{dateStyle:"medium",timeStyle:"short"});
  function expired(){return state?.enabled===true&&state.access===false&&session===current();}
  async function send(path,data={}){
    const uid=current();if(!uid)throw Error("login");
    const token=await Cloud.idToken();if(current()!==uid)throw Error("session");
    const res=await fetch(URL_BASE+path,{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
      body:JSON.stringify({groupCode:group(),...data}),signal:AbortSignal.timeout(15000)});
    const result=await res.json();if(current()!==uid)throw Error("session");
    if(!res.ok)throw Error(result.error||"payment");
    return result;
  }
  function element(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
  function render(){
    const box=document.querySelector("#songBillingCard");if(!box)return;box.replaceChildren();
    box.append(element("h3","🌊 Gói thuê bao"));
    if(!state||session!==current()){box.append(element("p","Đang kiểm tra thuê bao…"));return;}
    if(!state.enabled){box.append(element("p","Bản Beta đang hoạt động. Thuê bao chưa mở thanh toán."));const a=element("a","Xem bảng giá");a.href="https://bao11223r.github.io/song-danang-2027/pricing/";box.append(a);return;}
    const labels={trial:"Dùng thử miễn phí",personal:"Cá nhân",group:"Nhóm",expired:"Đã hết hạn"};
    box.append(element("p",labels[state.plan]||"Thuê bao"));
    if(state.expiresAt)box.append(element("small",(state.access?"Có hiệu lực đến ":"Hết hạn lúc ")+when(state.expiresAt)));
    if(!state.access)box.append(element("p","Hãy mua gói để dùng tiếp Sóng. Bạn vẫn có thể xem Cài đặt, sao lưu dữ liệu và đăng xuất."));
    const row=element("div",undefined,"set-actions");
    for(const [plan,label] of [["personal","Cá nhân · 49.000đ/30 ngày"],["group","Nhóm · 200.000đ/30 ngày · tối đa 4 người"]]){
      const button=element("button",label,"primary");button.disabled=busy;button.type="button";button.onclick=()=>checkout(plan);row.append(button);
    }
    box.append(row);
    box.append(element("small","Mỗi kỳ 30 ngày; chuyển khoản QR thủ công, không tự trừ tiền. Gói nhóm do trưởng nhóm mua. AI giới hạn 30 lượt quy đổi/người/ngày."));
    const terms=element("a","Điều kiện sử dụng");terms.href="https://bao11223r.github.io/song-danang-2027/pricing/";terms.target="_blank";terms.rel="noopener";box.append(terms);
    for(const o of state.orders||[]){
      const line=element("div",undefined,"set-row");line.append(element("span",money(o.amount)+" · "+(o.status==="PAID"?"Đã thanh toán":o.status)));
      if(o.checkoutUrl&&o.status==="PENDING"){
        try{const u=new URL(o.checkoutUrl);if(u.protocol==="https:"&&u.hostname==="pay.payos.vn"){const a=element("a","Mở mã QR");a.href=u.href;a.target="_blank";a.rel="noopener";line.append(a);}}catch{}
      }
      if(o.status!=="PAID"&&o.orderCode){
        const button=element("button","Kiểm tra giao dịch");button.type="button";button.disabled=busy;button.onclick=()=>refresh(o.orderCode,true);line.append(button);
      }
      box.append(line);
    }
  }
  function errorMessage(e){
    return ({"checkout-rate-limit-or-duplicate":"Bạn đã tạo nhiều đơn. Hãy kiểm tra đơn đang chờ hoặc thử lại sau.","group-owner-required":"Chỉ trưởng nhóm được mua gói Nhóm.","group-size-limit":"Gói Nhóm hỗ trợ tối đa 4 người.","group-membership-required":"Cần tham gia nhóm trước khi mua.","invalid-group":"Hãy tạo hoặc tham gia nhóm trước khi mua.","billing-unavailable":"Cổng thanh toán đang bảo trì.","login":"Hãy đăng nhập tài khoản đã đồng bộ."})[e.message]||"Chưa kết nối được hệ thống thuê bao. Không chuyển tiền ngoài link QR.";
  }
  async function checkout(plan){
    if(busy||!state?.enabled)return;
    const price=plan==="group"?200000:49000;
    if(!confirm("Tạo đơn "+money(price)+" cho 30 ngày sử dụng? QR thanh toán từng kỳ, không tự trừ tiền. Gói Nhóm tối đa 4 người. Bạn đồng ý điều kiện trên trang bảng giá?"))return;
    busy=true;render();
    try{
      const r=await send("checkout",{plan,acceptTerms:true,idempotencyKey:crypto.randomUUID()});
      if(r.order)state.orders=[r.order,...(state.orders||[]).filter(o=>o.orderCode!==r.order.orderCode)];
    }catch(e){alert(errorMessage(e));}
    finally{busy=false;render();}
  }
  async function refresh(orderCode=null,interactive=false){
    const uid=current();if(!uid||requesting)return;
    if(session!==uid){session=uid;state=null;}
    requesting=true;last=Date.now();
    try{
      const data=await send("status",orderCode?{orderCode}:{});
      if(uid!==current())return;
      state=data;render();
      if(expired()&&document.querySelector(".panel.active")?.id!=="settings")switchTab("settings");
    }catch(e){if(interactive)alert(errorMessage(e));}
    finally{requesting=false;}
  }
  function start(){
    const uid=current();if(session!==uid){session=uid;state=null;last=0;}
    if(uid)refresh();
  }
  function allowTab(name){return name==="settings"||!expired();}
  if(!window.__songBillingTest){
    document.addEventListener("visibilitychange",()=>{if(!document.hidden&&current())refresh();});
    setInterval(()=>{if(current()&&(session!==current()||Date.now()-last>60000))refresh();},10000);
  }
  return {start,refresh,render,allowTab,expired};
})();
