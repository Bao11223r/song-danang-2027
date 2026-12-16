// Isolated encrypted preferences; never writes the original vault or Firebase.
import {createMemory,reviseMemory,readMemory} from "./memory.mjs";
const enc=new TextEncoder(),dec=new TextDecoder();
const storageKey=owner=>"song.v2.preferences."+encodeURIComponent(owner);
export async function loadPrefs(session,storage=localStorage){
 const {owner,key,stillCurrent}=session;
 if(!stillCurrent())throw Error("session ended");
 const raw=storage.getItem(storageKey(owner)); if(!raw)return createMemory(owner);
 const box=JSON.parse(raw);
 const bytes=await crypto.subtle.decrypt({name:"AES-GCM",iv:new Uint8Array(box.iv),additionalData:enc.encode("song-v2:"+owner)},key,new Uint8Array(box.data));
 if(!stillCurrent())throw Error("session ended");
 const memory=JSON.parse(dec.decode(bytes));readMemory(memory,owner);return memory;
}
export async function savePrefs(session,patch,confirmed,storage=localStorage){
 const m=await loadPrefs(session,storage),next=reviseMemory(m,session.owner,patch,confirmed);
 const iv=crypto.getRandomValues(new Uint8Array(12)),data=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:enc.encode("song-v2:"+session.owner)},session.key,enc.encode(JSON.stringify(next)));
 if(!session.stillCurrent())throw Error("session ended");
 storage.setItem(storageKey(session.owner),JSON.stringify({iv:[...iv],data:[...new Uint8Array(data)]}));return next;
}
export function clearPrefs(session,confirmed,storage=localStorage){
 if(confirmed!==true||!session.stillCurrent())throw Error("confirmation/session required");
 storage.removeItem(storageKey(session.owner));
}
