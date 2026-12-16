import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const read=p=>readFileSync(new URL("../app/"+p,import.meta.url),"utf8");
const c=vm.createContext({});
vm.runInContext(read("assistant.js")+"\n"+read("numbers.js")+"\n"+read("typed-intent.js")+"\n;globalThis.T=TypedIntent;globalThis.readMoney=(s)=>readNumberReply(s,true);",c);
test("Vietnamese homonyms, quantities, dates and hypothetical spending never become an expense",()=>{
 for(const q of ["Tôi chỉ cần phòng 6 người và không yêu cầu gì thêm","toi chi can phong 6 nguoi","chỉ 500k","tôi chỉ 500k","tôi chi phí 500k","đã chi 6 người","đã chi 6 vé 300k","đã chi 6người","đã chi 3 đêm","chi 10%","đã chi 12/6","đã chi 500","chi 200k được không","chi 200k?","chưa chi 200k","nếu chi 200k"]) assert.equal(c.T.expenseAmount(q),null,q);
 for(const q of ["6 người","6người","2 phòng","3 đêm","4 vé","12/6","10%","23 tuổi","5 sao","6 kg","4 tháng"]) assert.equal(c.readMoney(q),null,q);
 assert.equal(c.T.expenseAmount("đã chi 200k tiền ăn"),200000);
 assert.equal(c.T.expenseAmount("tôi chi 6.000đ"),6000);
 assert.equal(c.T.expenseAmount("đã chi 1tr5"),1500000);
 assert.equal(c.T.contribution("a ma gop 630k roi a"),true);
 assert.equal(c.T.contribution("góp 1tr5 rồi nha"),true);
 for(const q of ["góp 6 người","góp ý 6","đóng cửa 7 giờ","chuyển sang 2 phòng","nếu góp 200k","góp 500k được không"]) assert.equal(c.T.contribution(q),false,q);
});
test("capacity is distinct from party size, multiple rooms and financial amounts",()=>{
 for(const q of ["phòng 6 người giá bao nhiêu","Tôi chỉ cần phòng 6 người và không yêu cầu gì thêm","toi chi can phong 6 nguoi","6 người một phòng","phòng sáu người","6 người/phòng","mỗi phòng 6 người"]) assert.equal(c.T.roomCapacity(q)?.guests,6,q);
 for(const q of ["nhóm 6 người","6 nam 1 phòng và 6 nữ 1 phòng","2 phòng 6 người","đổi phòng 6 người","đã chi 200k"]) assert.equal(c.T.roomCapacity(q),null,q);
 assert.equal(c.T.roomCapacity("căn hộ 6 người").kind,"apartment");
});
test("10,000 generated non-money inputs cannot be accepted as a financial amount",()=>{
 const units=["người","khách","phòng","đêm","vé","tuổi","sao","giường","km","kg"];
 const lead=["Tôi chỉ cần","toi chi can","mình chỉ muốn","đã chi","góp","đóng","nộp","chuyển","tôi cần","cho mình"];
 let count=0;
 for(let i=1;i<=100;i++)for(const u of units)for(const l of lead){
  const q=l+" "+i+" "+u;
  assert.equal(c.T.expenseAmount(q),null,q);assert.equal(c.readMoney(q),null,q);assert.equal(c.T.contribution(q),false,q);count++;
 }
 assert.equal(count,10000);
});