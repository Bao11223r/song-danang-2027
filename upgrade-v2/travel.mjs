// Deterministic itinerary planner: no fabricated route times or prices.
const int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
export function planDay({stops,budget,start=480,end=1260,rain=false}={}) {
 if(!Array.isArray(stops)||stops.length>30||!int(budget,0,1e9)||!int(start,0,1439)||!int(end,start+1,1440)) throw Error("invalid plan");
 const scheduled=[],skipped=[];let at=start,spent=0;
 for(const s of stops) {
   if(!s||typeof s.name!=="string"||!s.name.trim()||s.name.length>120||!int(s.cost,0,1e9)||!int(s.duration,1,720)||!int(s.travel,0,360)||!int(s.opens,0,1439)||!int(s.closes,s.opens+1,1440)||typeof s.indoor!=="boolean") throw Error("invalid stop");
   const from=Math.max(at+s.travel,s.opens),to=from+s.duration;
   const reason=rain&&!s.indoor?"Mưa: cân nhắc hoạt động trong nhà":spent+s.cost>budget?"Vượt ngân sách":to>Math.min(end,s.closes)?"Không đủ thời gian":"";
   if(reason){skipped.push({name:s.name,reason});continue;}
   scheduled.push({name:s.name,from,to,cost:s.cost});at=to;spent+=s.cost;
 }
 return {scheduled,skipped,spent,remaining:budget-spent,assumption:"Thứ tự ưu tiên và thời gian di chuyển do người dùng nhập; chưa tối ưu tuyến đường."};
}
export function roomGroups({groups,capacity,price,nights}={}) {
 if(!Array.isArray(groups)||!groups.length||groups.length>30||!groups.every(n=>int(n,1,200))||groups.reduce((a,b)=>a+b,0)>200||!int(capacity,1,100)||!int(price,0,1e9)||!int(nights,1,365))throw Error("invalid rooms");
 const rooms=groups.reduce((a,b)=>a+Math.ceil(b/capacity),0),total=rooms*price*nights;
 if(!Number.isSafeInteger(total))throw Error("overflow");
 return {rooms,total,groups:groups.length,assumption:"Các nhóm do người dùng tự xác nhận; không trộn nhóm, giả định cùng một loại phòng."};
}
export const weatherURL="https://api.open-meteo.com/v1/forecast?latitude=16.0678&longitude=108.2208&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&timezone=Asia%2FHo_Chi_Minh&forecast_days=7";
export function parseWeather(data, fetchedAt=new Date().toISOString()){
 const d=data?.daily;if(!Array.isArray(d?.time)||!d.time.length||d.time.length>7)throw Error("weather missing");
 const days=d.time.map((date,i)=>{
  const max=d.temperature_2m_max?.[i],min=d.temperature_2m_min?.[i],rain=d.precipitation_probability_max?.[i],code=d.weather_code?.[i];
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(max)||!Number.isFinite(min)||min>max||!Number.isFinite(rain)||rain<0||rain>100||!int(code,0,99))throw Error("weather invalid");
  return {date,max,min,rain,code,indoorSuggested:rain>=60||code>=95};
 });
 return {days,fetchedAt,source:"Open-Meteo",area:"Đà Nẵng",note:"Dự báo 7 ngày, không phải dự báo cho chuyến đi xa hơn. Không dùng thay cảnh báo chính thức."};
}
export async function getWeather(fetcher=fetch) {
 const r=await fetcher(weatherURL,{signal:AbortSignal.timeout(10000),credentials:"omit",cache:"no-store"});
 if(!r.ok)throw Error("weather unavailable");
 return parseWeather(await r.json());
}
export function mood(result){return result?.missing?.length?"thinking":result?.notices?.some(n=>n.kind==="fund-shortfall"||n.kind==="lodging-over-budget")?"support":result?.results?.finance?.meetsGoal?"celebrate":"ready";}
