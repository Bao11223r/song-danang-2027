import {evaluateTrip} from "./agent.mjs";
const form=document.getElementById("planner"), output=document.getElementById("output");
const fmt=n=>n.toLocaleString("vi-VN")+" đ";
form.addEventListener("submit",event=>{
 event.preventDefault();
 const n=k=>form.elements.namedItem(k).valueAsNumber;
 const r=evaluateTrip({finance:{goal:n("goal"),saved:n("saved"),monthly:n("monthly"),months:n("months")},lodging:{guests:n("guests"),capacity:n("capacity"),pricePerRoom:n("price"),nights:n("nights")},maxBudget:n("budget"),daysUntilTrip:n("days")});
 const lines=[],f=r.results.finance,h=r.results.lodging;
 if(f)lines.push("Quỹ cuối kỳ: "+fmt(f.projected),"Cần tiết kiệm mỗi tháng: "+fmt(f.requiredMonthly),"Thiếu dự kiến: "+fmt(f.shortfall));
 if(h)lines.push("Số phòng: "+h.rooms,"Tổng tiền phòng của nhóm: "+fmt(h.total),"Chi phí mỗi người (làm tròn lên): "+fmt(h.perPersonRoundedUp));
 if(r.missing.length)lines.push("Dữ liệu chưa hợp lệ: "+r.missing.join(", "));
 if(r.notices.length)lines.push("",...r.notices.map(x=>"• "+x.message+(x.amount!==undefined?" "+fmt(x.amount):"")));
 lines.push("",...r.limitations);output.textContent=lines.join("\n");
});