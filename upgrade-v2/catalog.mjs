export function catalogRows(data,checkedAt="2026-12-15"){
 return (data?.hotels||[]).flatMap(h=>(h.rooms||[]).filter(r=>Number.isSafeInteger(r.rate)&&r.rate>=0&&Number.isSafeInteger(r.capacity)&&r.capacity>0).map(r=>({name:h.name+" · "+r.name,area:h.area,capacity:r.capacity,pricePerRoom:r.rate,source:h.priceSource||h.source,checkedAt}))).slice(0,500);
}