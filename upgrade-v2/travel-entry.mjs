import {mount} from "./companion.mjs";
import {catalogRows} from "./catalog.mjs";
mount(document.getElementById("companion"),{hotels:()=>catalogRows(typeof HOTEL_DATA==="undefined"?null:HOTEL_DATA)});
if("serviceWorker" in navigator&&window.isSecureContext){
 navigator.serviceWorker.register("./travel-sw.js",{scope:"./"}).then(()=>navigator.serviceWorker.ready).then(reg=>{
 if(reg.scope===new URL("./",location.href).href)document.getElementById("offline-status").textContent="Đã chuẩn bị bộ nhớ đệm. Có thể mở lại trang khi mất mạng sau khi tải thành công.";
 }).catch(()=>{document.getElementById("offline-status").textContent="Chưa chuẩn bị được offline; vẫn dùng được khi trang đang mở.";});
}