// Explicit, opt-in preference memory. Caller must supply authenticated owner and encrypted storage.
// This module never persists automatically and does not send preferences to any model.
const fields = Object.freeze({
  preferredArea: v=>typeof v==="string"&&v.trim().length>0&&v.length<=100,
  hotelBudget: v=>Number.isSafeInteger(v)&&v>=0,
  roomSharing: v=>["separate","together","ask"].includes(v),
  foodPreferences: v=>Array.isArray(v)&&v.length<=20&&v.every(x=>typeof x==="string"&&x.length<=100),
  travelStyle: v=>["budget","balanced","comfort"].includes(v)
});
export function createMemory(owner) {
  if(typeof owner!=="string"||!owner.trim()||owner.length>128) throw new TypeError("invalid owner");
  return {version:1,owner,preferences:{}};
}
export function reviseMemory(memory, owner, patch, confirmed=false) {
  if(!memory||memory.version!==1||memory.owner!==owner) throw new Error("owner mismatch");
  if(confirmed!==true) throw new Error("confirmation required");
  if(!patch||typeof patch!=="object"||Array.isArray(patch)) throw new TypeError("invalid patch");
  const next={};
  for(const [k,validate] of Object.entries(fields)) {
    if(Object.hasOwn(memory.preferences||{},k)&&validate(memory.preferences[k])) next[k]=structuredClone(memory.preferences[k]);
  }
  for(const [k,v] of Object.entries(patch)) {
    if(!Object.hasOwn(fields,k)) throw new Error("unsupported preference");
    if(v===null) delete next[k];
    else if(fields[k](v)) next[k]=structuredClone(v);
    else throw new TypeError("invalid preference");
  }
  return {version:1,owner,preferences:next};
}
export function readMemory(memory,owner) {
  if(!memory||memory.version!==1||memory.owner!==owner) throw new Error("owner mismatch");
  return reviseMemory(memory,owner,{},true).preferences;
}
