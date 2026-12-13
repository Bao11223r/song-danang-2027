// Per-browser encrypted profiles. No credentials or user records go to a server.
const utf8=new TextEncoder();
const base64=bytes=>{
  let s="";
  for(let i=0;i<bytes.length;i+=8192) s+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(s);
};
const unpack=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0));
const random=n=>crypto.getRandomValues(new Uint8Array(n));
let vaultKey,salt,storageId,previous=null;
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
  }).catch(()=>{failed=true;}).finally(()=>{
    if(!--pending) cloudStatus(failed?"Chưa lưu. Kiểm tra dung lượng hoặc tab khác.":"Đã lưu trên trình duyệt này");
  });
  if(U().profile.onboarded && hasGroup) loadTeam();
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
    $("#repeatPass").disabled=mode!=="create";
    $("#backupFile").required=mode==="restore";
    $("#repeatPass").required=mode==="create";
    $("#password").autocomplete=mode==="create"?"new-password":"current-password";
    (submit.querySelector(".label")||submit).textContent={create:"Tạo tài khoản",open:"Đăng nhập",restore:"Khôi phục và đăng nhập"}[mode];
    msg.textContent="";
  }
  document.querySelectorAll(".auth-tab").forEach(b=>b.onclick=()=>choose(b.dataset.mode));
  try{choose(Object.keys(localStorage).some(k=>k.startsWith("song.v1."))?"open":"create");}
  catch {choose("create");}
  form.onsubmit=async e=>{
    e.preventDefault();
    if(submit.disabled)return;
    const name=$("#alias").value.trim().toLowerCase(),pass=$("#password").value;
    if(!/^[a-z0-9._-]{3,32}$/.test(name)) {msg.textContent="Tên đăng nhập cần 3–32 ký tự gồm chữ không dấu, số, dấu chấm, gạch ngang hoặc gạch dưới.";return;}
    if(pass.length<8){msg.textContent="Mật khẩu cần ít nhất 8 ký tự.";return;}
    if(mode==="create" && pass!==$("#repeatPass").value){msg.textContent="Hai mật khẩu chưa khớp.";return;}
    if(mode==="restore" && !$("#backupFile").files[0]){msg.textContent="Hãy chọn tệp sao lưu (.json).";return;}
    if(!crypto.subtle){msg.textContent="Hãy mở trang bằng HTTPS.";return;}
    for(const b of document.querySelectorAll(".auth-tab,#openProfile"))b.disabled=true;
    msg.textContent=mode==="create"?"Đang tạo tài khoản…":"Đang đăng nhập…";
    try{
      storageId="song.v1."+name;
      previous=localStorage.getItem(storageId);
      if(mode!=="open" && previous!==null){msg.textContent="Tên đăng nhập này đã có trên máy. Chọn tên khác hoặc chuyển sang Đăng nhập.";return;}
      if(mode==="open" && previous===null){msg.textContent="Chưa có tài khoản này trên máy. Hãy tạo tài khoản, hoặc khôi phục từ tệp sao lưu nếu bạn đổi máy.";return;}
      if(mode==="create"){
        salt=random(16);
        vaultKey=await derive(pass,salt);
        const id=crypto.randomUUID();
        const role=$("#createTeam").checked?"admin":"member";
        db={session:id,users:{[id]:{role,createdAt:new Date().toISOString(),profile:{},contributions:[],plan:{},calendarId:crypto.randomUUID()}}};
      }else{
        const file=$("#backupFile").files[0];
        if(mode==="restore" && file.size>5000000)throw Error();
        const record=JSON.parse(mode==="restore"?await file.text():previous);
        if(record.version!==1)throw Error();
        salt=unpack(record.salt);
        vaultKey=await derive(pass,salt);
        const bytes=await crypto.subtle.decrypt({name:"AES-GCM",iv:unpack(record.iv)},vaultKey,unpack(record.data));
        const restored=JSON.parse(new TextDecoder().decode(bytes));
        if(!/^[a-f0-9-]{36}$/.test(restored.session)||!restored.users?.[restored.session]?.profile)throw Error();
        db=restored;
      }
      failed=false;
      hasGroup=U().role==="admin";
      if(mode!=="open"){
        await saveDb();
        if(failed){failed=false;msg.textContent="Không lưu được trên máy. Hãy kiểm tra quyền lưu trữ.";return;}
      }
      form.reset();
      cloudStatus("Hồ sơ trên trình duyệt này");
      enterApp();
      if(hasGroup)loadTeam();
    }catch{
      $("#auth").hidden=false;$(".app").inert=true;
      msg.textContent="Sai mật khẩu, hoặc tệp sao lưu không đúng. Bạn kiểm tra lại nhé.";
    }finally{
      for(const b of document.querySelectorAll(".auth-tab,#openProfile"))b.disabled=false;
    }
  };
}
