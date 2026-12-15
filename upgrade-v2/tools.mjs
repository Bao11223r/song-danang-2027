// Sóng AI 2.0 — pure read-only tools; no network, storage or ledger mutation.
const money = (n, name) => {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(name + " must be a nonnegative safe integer (VND)");
  return n;
};
const positive = (n, name, max=120) => {
  if (!Number.isInteger(n) || n < 1 || n > max) throw new RangeError(name + " out of range");
  return n;
};
export function forecast({goal, saved, monthly, months}) {
  money(goal,"goal"); money(saved,"saved"); money(monthly,"monthly"); positive(months,"months");
  const projected = money(saved + monthly * months,"projected");
  return { projected, remaining: Math.max(0,goal-saved), shortfall: Math.max(0,goal-projected),
    surplus: Math.max(0,projected-goal), requiredMonthly: Math.ceil(Math.max(0,goal-saved)/months), meetsGoal: projected>=goal };
}
export function roomQuote({guests, capacity, pricePerRoom, nights}) {
  positive(guests,"guests",200); positive(capacity,"capacity",100); positive(nights,"nights",365); money(pricePerRoom,"pricePerRoom");
  const rooms=Math.ceil(guests/capacity), total=money(rooms*pricePerRoom*nights,"total");
  return {rooms,total,perPersonRoundedUp:Math.ceil(total/guests),unusedBeds:rooms*capacity-guests,
    assumptions:"Equal room type; excludes taxes and extra charges unless included in price. No availability verification."};
}
export function rankHotels({hotels,guests,nights,maxBudget,preferredArea}) {
  if(!Array.isArray(hotels)||hotels.length>500) throw new RangeError("invalid hotels");
  positive(guests,"guests",200); positive(nights,"nights",365); money(maxBudget,"maxBudget");
  return hotels.flatMap(h=>{
    if(!h || typeof h.name!=="string" || !h.name.trim() || typeof h.source!=="string" || !h.source.trim() || typeof h.checkedAt!=="string" || !Number.isFinite(Date.parse(h.checkedAt))) return [];
    try {
      const quote=roomQuote({guests,nights,capacity:h.capacity,pricePerRoom:h.pricePerRoom});
      if(quote.total>maxBudget) return [];
      const areaMatch=typeof preferredArea==="string" && !!preferredArea.trim() && typeof h.area==="string" && h.area.trim().toLowerCase()===preferredArea.trim().toLowerCase();
      return [{name:h.name,area:h.area??null,source:h.source,checkedAt:h.checkedAt,areaMatch,...quote}];
    } catch {return [];}
  }).sort((a,b)=>Number(b.areaMatch)-Number(a.areaMatch)||a.total-b.total||a.name.localeCompare(b.name,"vi")).slice(0,10);
}
const tools=Object.freeze({forecast,roomQuote,rankHotels});
export function runTool(name,args) {
  if(typeof name!=="string"||!Object.hasOwn(tools,name)) return {ok:false,error:"unknown-tool"};
  if(!args||typeof args!=="object"||Array.isArray(args)) return {ok:false,error:"invalid-arguments"};
  try {return {ok:true,data:tools[name](args)};} catch {return {ok:false,error:"invalid-arguments"};}
}
