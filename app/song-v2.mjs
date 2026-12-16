import {mount} from "../upgrade-v2/companion.mjs";
import {catalogRows} from "../upgrade-v2/catalog.mjs";
import {loadPrefs,savePrefs,clearPrefs} from "../upgrade-v2/private-store.mjs";
import {createMemory,readMemory,reviseMemory} from "../upgrade-v2/memory.mjs";
const button=document.createElement("button");button.id="song-v2-open";button.type="button";button.textContent="🌊 Sóng Beta";button.hidden=true;document.body.append(button);
const dialog=document.createElement("dialog");dialog.className="songv2";dialog.setAttribute("aria-label","Sóng Travel Companion Beta");
const close=document.createElement("button");close.type="button";close.textContent="Đóng Beta";const area=document.createElement("div");dialog.append(close,area);document.body.append(dialog);
const current=()=>{try{return U()&&vaultKey&&Cloud.active()&&Cloud.uid()&&Cloud.alias()===alias?{owner:Cloud.uid(),key:vaultKey,local:db.session}:null;}catch{return null;}};
let cleanup=null,session=null;
const refresh=()=>{const c=current();button.hidden=!c;if(dialog.open&&!session?.stillCurrent())dialog.close();};
setInterval(refresh,700);refresh();
close.addEventListener("click",()=>dialog.close());
dialog.addEventListener("close",()=>{cleanup?.();cleanup=null;session=null;});
button.addEventListener("click",()=>{
 const c=current();if(!c||dialog.open)return;
 const s={...c,stillCurrent:()=>{const x=current();return !!x&&x.owner===c.owner&&x.key===c.key&&x.local===c.local;}};
 session=s;
 cleanup=mount(area,{
  profile:()=>{if(!s.stillCurrent())throw Error();const u=U();if(!u.profile?.onboarded)throw Error();const goal=computePlan(u).fund;const saved=paid(u);const days=Math.max(0,Math.ceil((Date.parse(departureDate(u)+"T00:00:00+07:00")-Date.now())/86400000));return {goal:Math.round(goal),saved:Math.round(saved),months:Math.max(1,Math.ceil(days/30)),days};},
  hotels:()=>catalogRows(HOTEL_DATA),
  load:async()=>readMemory(await loadPrefs(s),s.owner),
  save:patch=>savePrefs(s,patch,true),
  clear:()=>clearPrefs(s,true),
  sync:async()=>{const memory=await loadPrefs(s);if(!s.stillCurrent())throw Error();U().songCompanionMemoryV2=reviseMemory(createMemory(s.owner),s.owner,readMemory(memory,s.owner),true);await saveDb();if(failed||!s.stillCurrent())throw Error();},
  restore:async()=>{if(!s.stillCurrent())throw Error();const saved=U().songCompanionMemoryV2;if(!saved)throw Error("no synced memory");const prefs=readMemory(saved,s.owner);const fields=["preferredArea","hotelBudget","roomSharing","foodPreferences","travelStyle"];await savePrefs(s,Object.fromEntries(fields.map(k=>[k,prefs[k]??null])),true);},
  clearSync:async()=>{if(!s.stillCurrent())throw Error();delete U().songCompanionMemoryV2;await saveDb();if(failed||!s.stillCurrent())throw Error();},
  ask:async(question,summary,sharePrefs=false)=>{
   if(!s.stillCurrent())throw Error();const token=await Cloud.idToken();if(!token||!s.stillCurrent())throw Error();
   const preferences=sharePrefs?readMemory(await loadPrefs(s),s.owner):null;if(!s.stillCurrent())throw Error();
   const context={};if(summary)context.verifiedLocalCalculation=summary.slice(0,550);if(preferences){const limited={...preferences,foodPreferences:(preferences.foodPreferences||[]).slice(0,4).map(x=>x.slice(0,40))};context.userPreferences=limited;}
   const response=await fetch(SONG_AI_URL,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},signal:AbortSignal.timeout(30000),body:JSON.stringify({question:question.slice(0,600),context,history:[],...SongAI.pref()})});
   if(!response.ok||!s.stillCurrent())throw Error();const data=await response.json();if(!s.stillCurrent()||typeof data.reply!=="string"||!data.reply.trim())throw Error();return data.reply.slice(0,3000);
  }
 });dialog.showModal();
});
