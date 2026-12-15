import {runTool} from "./tools.mjs";

// Read-only decision engine. Inputs come from the user or an authorized adapter,
// not from generated model text. No ledger mutations, network or scheduled jobs.
export function evaluateTrip({finance, lodging, hotels, maxBudget, preferredArea, daysUntilTrip}={}) {
  const results={}, notices=[], missing=[];
  const call=(key,tool,args)=>{
    if(!args){missing.push(key);return;}
    const r=runTool(tool,args);
    if(r.ok) results[key]=r.data;
    else missing.push(key);
  };
  call("finance","forecast",finance);
  call("lodging","roomQuote",lodging);
  if(hotels!==undefined) {
    if(!lodging) missing.push("hotel constraints");
    else call("hotels","rankHotels",{hotels,guests:lodging.guests,nights:lodging.nights,maxBudget,preferredArea});
  }
  if(results.finance?.shortfall>0) notices.push({kind:"fund-shortfall",message:"Dự kiến thiếu quỹ; cân nhắc điều chỉnh mức tiết kiệm hoặc ngân sách.",amount:results.finance.shortfall});
  if(results.lodging && Number.isSafeInteger(maxBudget) && maxBudget>=0 && results.lodging.total>maxBudget) notices.push({kind:"lodging-over-budget",amount:results.lodging.total-maxBudget,message:"Chi phí phòng vượt ngân sách dự kiến."});
  if(results.hotels && !results.hotels.length) notices.push({kind:"no-hotel",message:"Chưa có khách sạn phù hợp trong dữ liệu cung cấp; không suy ra rằng không còn phòng."});
  if(Number.isInteger(daysUntilTrip)&&daysUntilTrip>=0&&daysUntilTrip<=7) notices.push({kind:"departure",message:"Kiểm tra giấy tờ, phương tiện, đặt phòng, thời tiết và lịch trình."});
  return {results,notices,missing,status:missing.length?"needs-input":"calculated",readOnly:true,
    limitations:["Dự báo dựa trên mức đóng cố định.","Giá phòng chỉ là ước tính, chưa xác nhận phòng trống hoặc phụ phí.","Không tự sửa quỹ, đặt phòng hay gửi thông báo."]};
}
// Group budget: explicit permission to aggregate is mandatory. No per-person values returned.
export function groupBudget(members) {
  if(!Array.isArray(members)||members.length<2||members.length>200||members.some(m=>!m||m.shareForGroup!==true||!Number.isSafeInteger(m.budget)||m.budget<0)) return {status:"needs-consent-or-data"};
  const budgets=members.map(m=>m.budget);
  // Small groups can infer the lowest budget; require explicit group disclosure consent.
  if(members.some(m=>m.shareMinimum!==true)) return {status:"needs-minimum-consent"};
  const equalPerPerson=Math.min(...budgets), total=equalPerPerson*members.length;
  if(!Number.isSafeInteger(total)) return {status:"invalid-budget"};
  return {status:"calculated",equalPerPerson,total,people:members.length};
}
