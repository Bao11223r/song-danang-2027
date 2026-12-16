// Public endpoints only, bounded requests. Never calls authenticated AI or writes data.
const base="https://bao11223r.github.io/song-danang-2027/";
const worker="https://song-ai.hoangvanbao0811.workers.dev";
const targets=[["original",base,"Sóng"],["companion",base+"app/song-v2.html","song-v2.mjs"],["travel",base+"upgrade-v2/travel.html","companion"],["pilot",base+"pilot/","SÓNG AI"],["travel module",base+"upgrade-v2/companion.mjs","export function mount"],["pilot module",base+"pilot/pilot.mjs","buildFeedback"]];
let failed=0;
for(const [name,url,marker] of targets){
 try{
 const r=await fetch(url,{signal:AbortSignal.timeout(15000),cache:"no-store"});
 const ok=r.ok&&(await r.text()).includes(marker);
 console.log(name+": "+r.status+" "+(ok?"PASS":"FAIL"));if(!ok)failed++;
 }catch{failed++;console.log(name+": unreachable");}
}
try{
 const origin="https://bao11223r.github.io",headers={Origin:origin};
 const pre=await fetch(worker,{method:"OPTIONS",headers,signal:AbortSignal.timeout(15000)});
 const noauth=await fetch(worker,{method:"POST",headers,signal:AbortSignal.timeout(15000)});
 const ok=pre.status===204&&pre.headers.get("access-control-allow-origin")===origin&&noauth.status===401;
 console.log("Worker public auth/CORS: "+pre.status+"/"+noauth.status+" "+(ok?"PASS":"FAIL"));if(!ok)failed++;
}catch{failed++;console.log("Worker unreachable");}
if(failed)process.exitCode=1;
