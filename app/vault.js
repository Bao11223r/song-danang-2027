// Hồ sơ được mã hoá trên máy (PBKDF2 + AES-GCM). Bản đã mã hoá được đồng bộ lên máy chủ qua cloudsync.js
// để đăng nhập được trên mọi thiết bị; máy chủ không có mật khẩu và không đọc được nội dung.
const utf8=new TextEncoder();
const base64=bytes=>{
  let s="";
  for(let i=0;i<bytes.length;i+=8192) s+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(s);
};
const unpack=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0));
const random=n=>crypto.getRandomValues(new Uint8Array(n));
let vaultKey,salt,storageId,previous=null,alias=null;
const syncKey=()=>"song.sync."+alias;
const CLOUD_OK="☁️ Đã đồng bộ, đăng nhập máy nào cũng được";
const CLOUD_FAIL="⚠️ Chưa đồng bộ lên máy chủ, dữ liệu vẫn an toàn trên máy này";
const credBad=c=>/INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND/.test(c||"");
/* Ghi nhớ đăng nhập trên máy này: lưu khoá mở hồ sơ (không xuất ra được) trong IndexedDB */
let remembered=false;
function remember(){
  if(!remembered||!vaultKey||!alias)return;
  return KV.set("session",{alias,key:vaultKey,salt:base64(salt),cloud:Cloud.session()});
}
Cloud.onSession(()=>{ if(remembered) remember(); });
function forget(keepTrip=false){remembered=false;if(!keepTrip)nextTrip.clear();return KV.del("session");}
async function openWithKey(record,key){
  const bytes=await crypto.subtle.decrypt({name:"AES-GCM",iv:unpack(record.iv)},key,unpack(record.data));
  const restored=JSON.parse(new TextDecoder().decode(bytes));
  if(!/^[a-f0-9-]{36}$/.test(restored.session)||!restored.users?.[restored.session]?.profile)throw Error();
  return restored;
}
// Khoá đã mở được trong phiên này, theo salt: đọc lại bản gốc, bản của tab khác mà không hỏi mật khẩu
const keyring=new Map();
async function openRecord(record,pass){
  if(record.version!==1)throw Error();
  const s2=unpack(record.salt),k2=await derive(pass,s2);
  const restored=await openWithKey(record,k2);
  return {restored,s2,k2};
}
async function openBlob(blob,pass){
  const record=JSON.parse(blob),key=record.salt===base64(salt)?vaultKey:keyring.get(record.salt);
  if(key)try{return {restored:await openWithKey(record,key),s2:unpack(record.salt),k2:key};}catch{}
  if(pass)try{return await openRecord(record,pass);}catch{}
  throw Error("rekey");
}

/* ---------- Đồng bộ nhiều máy ----------
   Mỗi máy giữ "bản gốc" (song.base.*): bản máy chủ gần nhất máy này đã thấy, vẫn ở dạng mã hoá.
   Một lượt đồng bộ: máy chủ có bản khác thì gộp ba bên (SongMerge), lưu trên máy, rồi gửi lên kèm điều kiện "máy chủ chưa đổi".
   Bị máy khác ghi trước thì làm lại từ đầu, nên không bản nào đè mất bản nào. Mất mạng thì giữ nguyên, có mạng lại thì làm tiếp. */
const baseKey=()=>"song.base."+alias,oldKey=()=>"song.old."+alias;
let savedText=null,baseBlob=null,baseDb=null,baseTime=null,syncing=null,syncAgain=false,syncTimer=null,syncedAt=0,asked=false;
const dirty=()=>!baseDb||SongMerge.signature(db)!==SongMerge.signature(baseDb);
async function loadBase(){
  let blob=null;try{blob=localStorage.getItem(baseKey());}catch{}
  if(blob===baseBlob)return;
  baseBlob=blob;baseDb=null;baseTime=null;
  if(blob)try{baseDb=(await openBlob(blob)).restored;}catch{}
}
function setBase(blob,data,time){
  baseBlob=blob;baseDb=data;baseTime=time||null;syncedAt=Date.now();
  // Hết bộ nhớ thì bỏ bản gốc cũ: lần sau gộp kiểu giữ mọi khoản tiền của cả hai bên
  try{localStorage.setItem(baseKey(),blob);}catch{try{localStorage.removeItem(baseKey());}catch{}}
}
// Thay nội dung ngay trên đối tượng đang dùng, để phần app đang giữ U(), P() không ghi vào bản cũ
function adopt(next){
  const u=U(),p=P(),trips=()=>[P().trip||"",...Object.keys(U().tripBox||{}).sort()].join(),fill=(o,v,keep)=>{for(const k of Object.keys(o))if(!(k in v)&&k!==keep)delete o[k];for(const k in v)if(k!==keep)o[k]=v[k];};
  const was={trip:p.trip,trips:trips(),date:p.departDate,group:JSON.stringify(u.group||null),paid:paid(u)},nu=next.users[next.session];
  fill(p,nu.profile);fill(u,nu,"profile");
  fill(db.users,next.users,db.session);fill(db,next,"users");
  hasGroup=u.role==="admin";
  if($("#auth").hidden)showMerged(was,trips());
}
function showMerged(was,trips){
  if(P().trip!==was.trip){ // chuyến đang mở đã bị xóa ở máy khác, hoặc máy này chưa mở chuyến nào
    flow=null;editing=null;proposal=null;msgs.replaceChildren();
    for(const id of ["overview","adminBody","exploreBody","profileBody","menuBody"])document.getElementById(id)?.replaceChildren();
    typeof Team!=="undefined"&&Team.reset();
    if(!SongVN.start())startTrip();
    return;
  }
  if(trips!==was.trips)SongVN.start();
  if(P().departDate!==was.date)Season.setForecast(null);
  if(typeof Team!=="undefined"){Team.merged(paid(U())-was.paid);if(JSON.stringify(U().group||null)!==was.group)Team.reset();}
  refreshPanels("menu");refreshAll();
  typeof Reminders!=="undefined"&&Reminders.update();
}
// Tab khác trên cùng máy vừa lưu: gộp bản đó vào trước khi ghi
async function takeOtherTab(){
  for(let blob;(blob=localStorage.getItem(storageId))!==previous;){
    if(!blob)throw Error("conflict");
    const {restored}=await openBlob(blob);
    const next=SongMerge.merge(savedText?JSON.parse(savedText):null,db,restored,false);
    if(SongMerge.signature(next)!==SongMerge.signature(db))adopt(next);
    previous=blob;savedText=JSON.stringify(restored);
  }
}
async function persist(){
  for(;;){
    await takeOtherTab();
    const text=JSON.stringify(db),encrypted=await seal(text);
    if(localStorage.getItem(storageId)!==previous)continue;
    localStorage.setItem(storageId,encrypted);
    previous=encrypted;savedText=text;keyring.set(base64(salt),vaultKey);
    return;
  }
}
const inWrites=fn=>{const r=writes.then(fn);writes=r.catch(()=>{});return r;};
async function syncRound(pass){
  await writes;
  await loadBase();
  let remote=await Cloud.pull(baseDb&&baseTime);
  if(!remote&&baseDb)baseDb=null; // máy chủ không còn bản nào: gửi lại bản trên máy
  let news=false;
  if(remote&&remote!=="same"){
    if(remote.blob===baseBlob&&baseDb)baseTime=remote.time;
    else{
      const own=keyring.has(JSON.parse(remote.blob).salt); // đã dùng khoá này trước đó: nếu giờ khác khoá là do máy này vừa đổi mật khẩu
      const {restored,s2,k2}=await openBlob(remote.blob,pass);
      await inWrites(async()=>{
        await takeOtherTab();
        const next=SongMerge.merge(baseDb,db,restored,remote.updatedAt>(+localStorage.getItem(syncKey())||0));
        news=SongMerge.signature(next)!==SongMerge.signature(db);
        const rekey=!own&&base64(s2)!==base64(salt);
        if(rekey){salt=s2;vaultKey=k2;keyring.set(base64(s2),k2);remember();}
        if(news)adopt(next);
        if(news||rekey)await persist(); // lưu bản đã gộp trước, đổi bản gốc sau
        setBase(remote.blob,restored,remote.time);
      });
    }
  }
  if(dirty()){
    await inWrites(async()=>{if(JSON.stringify(db)!==savedText)await persist();});
    const blob=previous,text=savedText,at=Date.now();
    let time;
    try{time=await Cloud.push(blob,at,remote?baseTime||undefined:null);}
    catch(e){if(e.code!=="CONFLICT")throw e;baseTime=null;return {again:true,news};}
    setBase(blob,JSON.parse(text),time);
    if(dirty())return {again:true,news}; // vừa có thay đổi mới trong lúc gửi
  }
  syncedAt=Date.now();
  return {again:false,news};
}
// Mỗi lúc chỉ một lượt; gọi thêm trong lúc đang chạy thì chạy tiếp một lượt nữa. Trả về true nếu máy này và máy chủ đã khớp.
function syncNow(pass){
  if(!U()||!Cloud.active())return Promise.resolve(false);
  if(syncing){syncAgain=true;return syncing;}
  clearTimeout(syncTimer);
  return syncing=(async()=>{
    let news=false;
    try{
      for(let i=0;i<8;i++){
        syncAgain=false;
        const r=await syncRound(pass);
        news||=r.news;
        if(!r.again&&!syncAgain)break;
        if(r.again&&i)await new Promise(ok=>setTimeout(ok,200*i*Math.random())); // hai máy tranh nhau ghi: lùi ngẫu nhiên
      }
      if(!pending)cloudStatus(news?"☁️ Đã cập nhật dữ liệu mới từ máy khác":CLOUD_OK);
      return !dirty();
    }catch(e){
      if(e&&(e.message==="rekey"||e.code==="TOKEN"))askNewPassword();
      else if(!pending)cloudStatus(CLOUD_FAIL);
      return false;
    }finally{syncing=null;}
  })();
}
const syncSoon=(ms=3000)=>{clearTimeout(syncTimer);syncTimer=setTimeout(()=>syncNow(),ms);};
// Nhóm dùng trước khi gửi số của mình: bảo đảm đã thấy khoản góp ghi ở máy khác. false = đang mất mạng
async function freshSync(){return Date.now()-syncedAt<60000||syncNow();}
addEventListener("online",()=>syncNow());
document.addEventListener("visibilitychange",()=>{if(U()&&(!document.hidden||dirty()))syncNow();});
setInterval(()=>{if(U()&&!document.hidden)syncNow();},60000);
addEventListener("storage",e=>{
  if(!U()||e.key!==storageId||!e.newValue)return;
  inWrites(takeOtherTab).catch(()=>{});
});

// Hộp hỏi mật khẩu; run trả về câu báo lỗi, hoặc "" khi xong
const bi=(vi,en)=>typeof SongI18n!=="undefined"&&SongI18n.lang()!=="vi"?en:vi;
function passDialog(title,text,run){
  const d=document.createElement("dialog");
  d.className="acct-dialog";d.id="syncPass";d.setAttribute("data-no-i18n","");
  d.innerHTML=`<form method="dialog" class="x"><button aria-label="${bi("Đóng","Close")}">×</button></form><h2>${title}</h2><p>${text}</p>
    <form class="acct-form"><input type="password" name="pass" aria-label="${bi("Mật khẩu","Password")}" autocomplete="current-password" required><p class="acct-err" role="alert"></p><button class="primary">${bi("Tiếp tục","Continue")}</button></form>`;
  document.body.append(d);
  d.addEventListener("close",()=>d.remove());
  const f=d.querySelector(".acct-form"),err=d.querySelector(".acct-err"),go=f.querySelector("button");
  f.onsubmit=async e=>{
    e.preventDefault();go.disabled=true;err.textContent=bi("Đang kiểm tra…","Checking…");
    const bad=await run(f.pass.value).catch(x=>x.code==="NETWORK"?bi("Cần kết nối mạng, thử lại nhé.","You need a connection. Try again."):bi("Mật khẩu chưa đúng.","That password isn't right."));
    go.disabled=false;
    if(bad)err.textContent=bad;else d.close();
  };
  d.showModal();
}
// Mật khẩu đã đổi ở máy khác: hỏi mật khẩu mới rồi gộp, để khoản ghi trên máy này không bị bỏ lại
function askNewPassword(){
  cloudStatus("⚠️ Có dữ liệu mới từ máy khác: hãy đăng xuất rồi đăng nhập lại");
  if(asked||document.getElementById("syncPass"))return;
  asked=true;
  passDialog(bi("🔒 Nhập mật khẩu mới","🔒 Enter your new password"),bi("Máy chủ không nhận mật khẩu đang dùng trên máy này, có thể bạn đã đổi ở máy khác. Nhập mật khẩu mới để gộp dữ liệu. Các khoản đã ghi trên máy này vẫn giữ nguyên.","The server no longer accepts this device's password. You may have changed it on another device. Enter the new one to merge your data. Everything recorded here is kept."),async pass=>{
    await Cloud.signIn(alias,pass);
    return await syncNow(pass)?"":bi("Chưa gộp được, thử lại nhé.","Couldn't merge yet. Try again.");
  });
}
// Đăng nhập bằng mật khẩu mới trong khi máy còn bản khoá bằng mật khẩu cũ: bản đó được cất lại, hỏi mật khẩu cũ để gộp
function askOldPassword(){
  let old=null;try{old=JSON.parse(localStorage.getItem(oldKey()));}catch{}
  if(!old||document.getElementById("syncPass"))return;
  passDialog(bi("🔑 Gộp dữ liệu cũ trên máy này","🔑 Merge older data on this device"),bi("Máy này còn thay đổi chưa gửi, khoá bằng mật khẩu cũ. Nhập mật khẩu cũ để gộp vào hồ sơ. Để sau thì bản này vẫn được giữ.","This device has unsent changes locked with your old password. Enter it to merge them. If you skip this, they stay saved."),async pass=>{
    const {restored}=await openRecord(JSON.parse(old.blob),pass);
    let b=null;try{b=(await openBlob(old.base,pass)).restored;}catch{}
    await inWrites(async()=>{adopt(SongMerge.merge(b,db,restored,false));await persist();});
    localStorage.removeItem(oldKey());
    syncNow();
    return "";
  });
}
// Sau khi mở hồ sơ trên máy: nối với máy chủ rồi đồng bộ
async function syncAfterOpen(name,pass){
  try{
    try{await Cloud.signIn(name,pass);}
    catch(e){
      if(!credBad(e.code))throw e;
      try{await Cloud.signUp(name,pass);}
      catch(e2){ if(e2.code==="EMAIL_EXISTS"){askNewPassword();cloudStatus("⚠️ Tên đăng nhập này đã có người khác dùng trên máy chủ, hồ sơ chỉ lưu trên máy này");return;} throw e2; }
    }
    await syncNow(pass);
  }catch(e){cloudStatus(CLOUD_FAIL);}
}
// Mở lại app trên máy đã ghi nhớ: không cần nhập mật khẩu
async function resumeSession(){
  const ss=await KV.get("session");
  if(!ss||!/^[a-z0-9._-]{3,32}$/.test(ss.alias||""))return false;
  const blob=localStorage.getItem("song.v1."+ss.alias);
  if(!blob){await KV.del("session");return false;}
  let restored;
  try{
    const record=JSON.parse(blob);
    if(record.salt!==ss.salt)throw Error();
    restored=await openWithKey(record,ss.key);
  }catch{await KV.del("session");return false;}
  storageId="song.v1."+ss.alias;alias=ss.alias;previous=blob;savedText=JSON.stringify(restored);
  salt=unpack(ss.salt);vaultKey=ss.key;keyring.set(ss.salt,ss.key);db=restored;remembered=true;failed=false;
  hasGroup=U().role==="admin";
  Cloud.resume(alias,ss.cloud);
  cloudStatus(Cloud.active()?"Đang đồng bộ…":"Đã lưu trên trình duyệt này");
  enterApp();
  if(Cloud.active())syncNow();
  askOldPassword();
  if(hasGroup)loadTeam();
  setTimeout(()=>Account.syncPending(),4000);
  return true;
}
async function derive(password,salt) {
  const source=await crypto.subtle.importKey("raw",utf8.encode(password),"PBKDF2",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations:600000},source,
    {name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
async function seal(text) {
  const iv=random(12);
  const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv},vaultKey,utf8.encode(text));
  return JSON.stringify({version:1,salt:base64(salt),iv:base64(iv),data:base64(new Uint8Array(cipher))});
}
function saveDb(){
  if(!U())return;
  pending++;
  cloudStatus("Đang lưu…");
  writes=writes.then(async()=>{
    await persist();
    failed=false;
    try{localStorage.setItem(syncKey(),String(Date.now()));}catch{}
    if(Cloud.active())syncSoon();
  }).catch(()=>{failed=true;}).finally(()=>{
    if(!--pending) cloudStatus(failed?"Chưa lưu. Kiểm tra dung lượng hoặc tab khác.":"Đã lưu trên trình duyệt này");
  });
  if(U().profile.onboarded && hasGroup) loadTeam();
  typeof Reminders!=="undefined"&&Reminders.update();
  return writes;
}
window.addEventListener("beforeunload",e=>{
  if(pending||failed){e.preventDefault();e.returnValue="";}
});
async function backup(){
  await writes;
  downloadFile("Song-sao-luu.json",await seal(JSON.stringify(db)),"application/json");
}
async function logout(remove=false){
  await writes;
  // Gửi nốt thay đổi chưa đồng bộ trước khi đóng hồ sơ
  if(Cloud.active()&&dirty())await Promise.race([syncNow(),new Promise(ok=>setTimeout(ok,6000))]);
  if(remove===true){
    if(Cloud.active()&&dirty()&&!confirm(bi("Còn thay đổi chưa gửi được lên máy chủ. Xóa bây giờ là mất các thay đổi đó. Vẫn xóa?","Some changes haven't reached the server. Deleting now loses them. Delete anyway?")))return;
    if(localStorage.getItem(storageId)!==previous)return alert("Hồ sơ đã thay đổi ở tab khác.");
    for(const k of [storageId,baseKey(),syncKey()])localStorage.removeItem(k);
  } else if(failed && !confirm("Có thay đổi chưa lưu. Bạn vẫn muốn đóng hồ sơ?"))return;
  failed=false;
  await forget(remove!==true);
  typeof Reminders!=="undefined"&&await Reminders.clear();
  Cloud.signOut();
  location.reload();
}
function setupVault(){
  let mode="create";
  const form=$("#authForm"),submit=$("#openProfile"),msg=$("#authError");
  function choose(value){
    mode=value;
    for(const tab of document.querySelectorAll(".auth-tab"))tab.classList.toggle("active",tab.dataset.mode===mode);
    for(const el of form.querySelectorAll("[data-only]"))el.hidden=el.dataset.only!==mode;
    $("#backupFile").disabled=mode!=="restore";
    $("#repeatPass").disabled=mode!=="create"&&mode!=="reset";
    $("#backupFile").required=mode==="restore";
    $("#repeatPass").required=mode==="create"||mode==="reset";
    $("#password").autocomplete=mode==="create"||mode==="reset"?"new-password":"current-password";
    (submit.querySelector(".label")||submit).textContent={create:"Tạo tài khoản",open:"Đăng nhập",restore:"Khôi phục và đăng nhập",reset:"Đặt mật khẩu mới"}[mode];
    msg.textContent="";
  }
  document.querySelectorAll(".auth-tab").forEach(b=>b.onclick=()=>choose(b.dataset.mode));
  try{choose(Object.keys(localStorage).some(k=>k.startsWith("song.v1."))?"open":"create");}
  catch {choose("create");}
  // Đã ghi nhớ trên máy này thì mở thẳng app, không hỏi mật khẩu
  const go=()=>resumeSession().catch(()=>false).then(ok=>{document.documentElement.classList.remove("resuming");});
  try{ if(Object.keys(localStorage).some(k=>k.startsWith("song.v1.")))document.documentElement.classList.add("resuming"); }catch{}
  document.readyState==="loading"?document.addEventListener("DOMContentLoaded",go):setTimeout(go);
  form.onsubmit=async e=>{
    e.preventDefault();
    if(submit.disabled)return;
    const name=$("#alias").value.trim().toLowerCase(),keepMe=!$("#rememberMe")||$("#rememberMe").checked;
    let pass=$("#password").value,m=mode,resetTo=null;
    if(!/^[a-z0-9._-]{3,32}$/.test(name)) {msg.textContent="Tên đăng nhập cần 3–32 ký tự gồm chữ không dấu, số, dấu chấm, gạch ngang hoặc gạch dưới.";return;}
    if(pass.length<(mode==="open"?4:8)){msg.textContent="Mật khẩu cần ít nhất 8 ký tự.";return;}
    if((mode==="create"||mode==="reset") && pass!==$("#repeatPass").value){msg.textContent="Hai mật khẩu chưa khớp.";return;}
    if(mode==="reset" && Account.norm($("#recoveryCode").value).length!==20){msg.textContent="Mã khôi phục gồm 20 ký tự, dạng ABCD-EFGH-…";return;}
    if(mode==="restore" && !$("#backupFile").files[0]){msg.textContent="Hãy chọn tệp sao lưu (.json).";return;}
    if(!crypto.subtle){msg.textContent="Hãy mở trang bằng HTTPS.";return;}
    for(const b of document.querySelectorAll(".auth-tab,#openProfile"))b.disabled=true;
    msg.textContent=mode==="create"?"Đang tạo tài khoản…":mode==="reset"?"Đang kiểm tra mã khôi phục…":"Đang đăng nhập…";
    try{
      if(m==="reset"){
        // Quên mật khẩu: mở hộp bằng mã khôi phục để lấy mật khẩu cũ, đăng nhập, rồi đổi sang mật khẩu mới
        let old=null;
        try{old=await Account.passFromCode(name,$("#recoveryCode").value);}catch{}
        if(!old){msg.textContent="Tên đăng nhập hoặc mã khôi phục chưa đúng.";return;}
        resetTo=pass;pass=old;m="open";
      }
      storageId="song.v1."+name;alias=name;
      previous=localStorage.getItem(storageId);
      if(m!=="open" && previous!==null){msg.textContent="Tên đăng nhập này đã có trên máy. Chọn tên khác hoặc chuyển sang Đăng nhập.";return;}
      let fromCloud=null,cloudErr=null,stash=null;
      let legacyRec=null;
      if(m==="create"){
        // Giữ tên trên máy chủ trước để không ai tạo trùng ở máy khác
        try{await Cloud.signUp(name,pass);}
        catch(e){
          if(e.code==="EMAIL_EXISTS"){msg.textContent="Tên đăng nhập này đã có người dùng. Chọn tên khác, hoặc chuyển sang Đăng nhập nếu đó là bạn.";return;}
          cloudErr=e.code;
        }
      }
      // Mật khẩu không mở được bản trên máy nhưng đúng trên máy chủ: mật khẩu đã đổi ở máy khác. Cất bản cũ lại rồi dùng bản máy chủ.
      if(m==="open" && previous!==null && !await openRecord(JSON.parse(previous),pass).catch(()=>null)){
        const remote=await Cloud.signIn(name,pass).then(()=>Cloud.pull()).catch(()=>null);
        if(remote&&await openRecord(JSON.parse(remote.blob),pass).catch(()=>null)){
          const base=localStorage.getItem(baseKey());
          if(previous!==base)stash=JSON.stringify({blob:previous,base});
          previous=null;
        }else Cloud.signOut();
      }
      if(m==="open" && previous===null){
        // Chưa có trên máy này: tải hồ sơ đã mã hoá từ máy chủ về
        msg.textContent="Đang tải tài khoản từ máy chủ…";
        let err=null;
        try{
          await Cloud.signIn(name,pass);fromCloud=await Cloud.pull();
        }catch(e){err=e;}
        // Tài khoản tạo ở phiên bản cũ của app: đúng tên + mật khẩu cũ thì tự chuyển sang bản mới
        if(err && credBad(err.code)){
          try{legacyRec=await Cloud.legacy(name,pass);}catch{}
          if(legacyRec){
            msg.textContent="Đang chuyển tài khoản từ bản cũ…";
            try{await Cloud.signUp(name,pass);err=null;}
            catch(e2){
              if(e2.code==="EMAIL_EXISTS"){msg.textContent="Tên này đã được dùng ở bản mới với mật khẩu khác. Hãy đăng nhập bằng mật khẩu mới.";return;}
              err=null;cloudErr=e2.code;
            }
          }
        }
        if(err){
          const e=err;
          msg.textContent=credBad(e.code)?"Sai tên đăng nhập hoặc mật khẩu. Chưa có tài khoản thì chọn Tạo tài khoản."
            :e.code==="NETWORK"?"Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại, hoặc khôi phục từ tệp sao lưu."
            :/CONFIGURATION_NOT_FOUND|OPERATION_NOT_ALLOWED|PERMISSION_DENIED/.test(e.code||"")
              ?(matchMedia("(display-m: standalone)").matches||navigator.standalone
                ?"Máy chủ đồng bộ của nhóm chưa được bật, nên app chưa lấy được tài khoản từ Safari. Tạm thời: mở link bằng Safari để đăng nhập, hoặc vào Cài đặt trong Safari tải bản sao lưu rồi chọn “Khôi phục từ tệp sao lưu” ở đây."
                :"Máy chủ đồng bộ của nhóm chưa được bật, nên chưa đăng nhập được tài khoản tạo ở máy khác. Tạm thời hãy khôi phục từ tệp sao lưu, hoặc đăng nhập trên máy đã tạo tài khoản.")
            :"Máy chủ chưa sẵn sàng ("+e.code+"). Bạn có thể khôi phục từ tệp sao lưu.";
          return;
        }
        if(!fromCloud && !legacyRec){msg.textContent="Tài khoản chưa có dữ liệu trên máy chủ. Hãy đăng nhập trên máy cũ một lần để đồng bộ, hoặc khôi phục từ tệp sao lưu.";return;}
      }
      if(legacyRec){
        salt=random(16);
        vaultKey=await derive(pass,salt);
        const id=crypto.randomUUID(),{pass:_p,...rest}=legacyRec;
        db={session:id,users:{[id]:{role:"member",createdAt:new Date().toISOString(),profile:{},contributions:[],plan:{},...rest,calendarId:crypto.randomUUID()}}};
      }else if(m==="create"){
        salt=random(16);
        vaultKey=await derive(pass,salt);
        const id=crypto.randomUUID();
        const role=$("#createTeam").checked?"admin":"member";
        db={session:id,users:{[id]:{role,createdAt:new Date().toISOString(),profile:{},contributions:[],plan:{},calendarId:crypto.randomUUID()}}};
      }else{
        const file=$("#backupFile").files[0];
        if(m==="restore" && file.size>5000000)throw Error();
        const record=JSON.parse(m==="restore"?await file.text():fromCloud?fromCloud.blob:previous);
        const {restored,s2,k2}=await openRecord(record,pass);
        salt=s2;vaultKey=k2;keyring.set(base64(s2),k2);
        db=restored;
        if(fromCloud){
          if(stash)localStorage.setItem(oldKey(),stash);
          localStorage.setItem(storageId,fromCloud.blob);previous=fromCloud.blob;
          localStorage.setItem(syncKey(),String(fromCloud.updatedAt));
          setBase(fromCloud.blob,JSON.parse(JSON.stringify(restored)),fromCloud.time);
        }
        if(m==="open")savedText=JSON.stringify(restored);
      }
      failed=false;
      hasGroup=U().role==="admin";
      if(m!=="open"||legacyRec){
        await saveDb();
        if(failed){failed=false;msg.textContent="Không lưu được trên máy. Hãy kiểm tra quyền lưu trữ.";return;}
      }
      const gcode=($("#groupCodeIn")&&$("#groupCodeIn").value||"").trim();
      if(m==="create"&&gcode)try{sessionStorage.setItem("song.pendingGroup",gcode);}catch{}
      form.reset();
      if(legacyRec)cloudStatus(Cloud.active()?"☁️ Đã chuyển tài khoản từ bản cũ sang bản mới":CLOUD_FAIL);
      else cloudStatus(fromCloud||(m==="create"&&Cloud.active())?CLOUD_OK:m==="create"&&cloudErr?CLOUD_FAIL:"Đang đồng bộ…");
      remembered=keepMe;
      if(remembered)remember();else forget();
      enterApp();
      if(m!=="create" && !fromCloud){const sync=syncAfterOpen(name,pass);if(resetTo)await sync;}
      if(fromCloud)askOldPassword();
      if(resetTo){
        try{await Account.changePassword(pass,resetTo);bot("🔑 Đã đặt <b>mật khẩu mới</b> bằng mã khôi phục. Mã khôi phục cũ vẫn dùng được, xem lại trong <b>⚙️ Cài đặt</b>.");}
        catch{bot("⚠️ Đã vào được tài khoản nhưng chưa đổi được mật khẩu (cần mạng). Vào <b>⚙️ Cài đặt → Đổi mật khẩu</b> để thử lại nhé.");}
      }else if(m==="create"||legacyRec)Account.afterCreate(pass);
      else Account.syncPending();
      if(hasGroup)loadTeam();
    }catch{
      $("#auth").hidden=false;$(".app").inert=true;
      msg.textContent="Sai mật khẩu, hoặc tệp sao lưu không đúng. Bạn kiểm tra lại nhé.";
    }finally{
      for(const b of document.querySelectorAll(".auth-tab,#openProfile"))b.disabled=false;
    }
  };
}
