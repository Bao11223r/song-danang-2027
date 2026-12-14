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
function forget(){remembered=false;return KV.del("session");}
async function openWithKey(record,key){
  const bytes=await crypto.subtle.decrypt({name:"AES-GCM",iv:unpack(record.iv)},key,unpack(record.data));
  const restored=JSON.parse(new TextDecoder().decode(bytes));
  if(!/^[a-f0-9-]{36}$/.test(restored.session)||!restored.users?.[restored.session]?.profile)throw Error();
  return restored;
}
async function openRecord(record,pass){
  if(record.version!==1)throw Error();
  const s2=unpack(record.salt),k2=await derive(pass,s2);
  const bytes=await crypto.subtle.decrypt({name:"AES-GCM",iv:unpack(record.iv)},k2,unpack(record.data));
  const restored=JSON.parse(new TextDecoder().decode(bytes));
  if(!/^[a-f0-9-]{36}$/.test(restored.session)||!restored.users?.[restored.session]?.profile)throw Error();
  return {restored,s2,k2};
}
// Sau khi mở hồ sơ trên máy: nối với máy chủ, lấy bản mới hơn từ máy khác hoặc gửi bản trên máy này lên
async function syncAfterOpen(name,pass){
  try{
    try{await Cloud.signIn(name,pass);}
    catch(e){
      if(!credBad(e.code))throw e;
      try{await Cloud.signUp(name,pass);}
      catch(e2){ if(e2.code==="EMAIL_EXISTS"){cloudStatus("⚠️ Tên đăng nhập này đã có người khác dùng trên máy chủ, hồ sơ chỉ lưu trên máy này");return;} throw e2; }
    }
    await reconcile(record=>openRecord(record,pass));
  }catch(e){cloudStatus(CLOUD_FAIL);}
}
// So bản trên máy với bản trên máy chủ: lấy bản mới hơn từ máy khác, hoặc gửi bản trên máy này lên
async function reconcile(open){
  const remote=await Cloud.pull(), localAt=+(localStorage.getItem(syncKey())||0);
  if(remote && remote.updatedAt>localAt && remote.blob!==previous){
    const {restored,s2,k2}=await open(JSON.parse(remote.blob));
    await writes;
    db=restored;salt=s2;vaultKey=k2;
    localStorage.setItem(storageId,remote.blob);previous=remote.blob;
    localStorage.setItem(syncKey(),String(remote.updatedAt));
    hasGroup=U().role==="admin";
    remember();
    refreshAll();
    typeof Reminders!=="undefined"&&Reminders.update();
    cloudStatus("☁️ Đã cập nhật dữ liệu mới từ máy khác");
  }else if(previous){
    const at=localAt||Date.now();
    await Cloud.push(previous,at);
    localStorage.setItem(syncKey(),String(at));
    cloudStatus(CLOUD_OK);
  }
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
  storageId="song.v1."+ss.alias;alias=ss.alias;previous=blob;
  salt=unpack(ss.salt);vaultKey=ss.key;db=restored;remembered=true;failed=false;
  hasGroup=U().role==="admin";
  Cloud.resume(alias,ss.cloud);
  cloudStatus(Cloud.active()?"Đang đồng bộ…":"Đã lưu trên trình duyệt này");
  enterApp();
  if(Cloud.active())reconcile(async record=>{
    if(record.salt!==ss.salt)throw Error("rekey");
    return {restored:await openWithKey(record,vaultKey),s2:salt,k2:vaultKey};
  }).catch(e=>cloudStatus(e&&e.message==="rekey"?"⚠️ Có dữ liệu mới từ máy khác: hãy đăng xuất rồi đăng nhập lại":CLOUD_FAIL));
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
  const text=JSON.stringify(db);
  pending++;
  cloudStatus("Đang lưu…");
  writes=writes.then(async()=>{
    const encrypted=await seal(text);
    if(localStorage.getItem(storageId)!==previous) throw Error("conflict");
    localStorage.setItem(storageId,encrypted);
    previous=encrypted;
    failed=false;
    const at=Date.now();
    try{localStorage.setItem(syncKey(),String(at));}catch{}
    if(Cloud.active())Cloud.queue(encrypted,at,ok=>cloudStatus(ok?CLOUD_OK:CLOUD_FAIL));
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
  if(remove===true){
    if(localStorage.getItem(storageId)!==previous)return alert("Hồ sơ đã thay đổi ở tab khác.");
    localStorage.removeItem(storageId);
  } else if(failed && !confirm("Có thay đổi chưa lưu. Bạn vẫn muốn đóng hồ sơ?"))return;
  failed=false;
  await forget();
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
      let fromCloud=null,cloudErr=null;
      let legacyRec=null;
      if(m==="create"){
        // Giữ tên trên máy chủ trước để không ai tạo trùng ở máy khác
        try{await Cloud.signUp(name,pass);}
        catch(e){
          if(e.code==="EMAIL_EXISTS"){msg.textContent="Tên đăng nhập này đã có người dùng. Chọn tên khác, hoặc chuyển sang Đăng nhập nếu đó là bạn.";return;}
          cloudErr=e.code;
        }
      }
      if(m==="open" && previous===null){
        // Chưa có trên máy này: tải hồ sơ đã mã hoá từ máy chủ về
        msg.textContent="Đang tải tài khoản từ máy chủ…";
        let err=null;
        try{
          await Cloud.signIn(name,pass);fromCloud=await Cloud.pull();
        }catch(e){err=e;}
        // Tài khoản tạo ở phiên bản cũ của Sóng: đúng tên + mật khẩu cũ thì tự chuyển sang bản mới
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
        salt=s2;vaultKey=k2;
        db=restored;
        if(fromCloud){
          localStorage.setItem(storageId,fromCloud.blob);previous=fromCloud.blob;
          localStorage.setItem(syncKey(),String(fromCloud.updatedAt));
        }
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
