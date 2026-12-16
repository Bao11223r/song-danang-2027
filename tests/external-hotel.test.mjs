import {test} from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../app/"+p,import.meta.url),"utf8");

test("read-only external party uses explicit guest counts, chooses split, computes total, blocks account writes",()=>{
 const user={};
 let output="",chips=[];
 const c=vm.createContext({
   URL, U:()=>user,P:()=>{throw Error("personal profile read")},currentTrip:()=>({confirmed:true,nights:9,firstDay:new Date(),lastDay:new Date()}),
   estimateHotelNights:()=>{throw Error("personal dates used")},tripDay:()=>{throw Error("personal dates leaked")},
   switchTab:()=>{},bot:(s,choices=[])=>{output=s;chips=choices;},menuChips:()=>[],fmt:n=>n.toLocaleString("vi-VN")+"đ",
   short:n=>n.toLocaleString("vi-VN")+"đ",esc:s=>String(s),keepsNumberPrivate:()=>false,
   lodgingRooms:(gs,cap)=>gs.map(n=>({count:Math.ceil(n/cap)})),
   HotelChat:{groupCounts:t=>{const m=t.match(/(\d+) nam (\d+) nu/);return m?[+m[1],+m[2]]:null;},servicesFor:()=>[],matchesArea:()=>true},
   HOTEL_DATA:{areas:{beach:"Gần biển"},services:{},hotels:[{id:"hotel",name:"Hotel",area:"beach",stars:3,source:"https://example.com",rooms:[{id:"double",name:"Double",rate:400000,capacity:2,beds:1}]}]},
   DataAge:{note:()=>"",stale:()=>false},chooseLodging:()=>{throw Error("never modify lodging")}
 });
 vm.runInContext(read("assistant.js")+"\n"+read("numbers.js")+"\n"+read("typed-intent.js")+"\n"+read("hotel-advice.js")+"\nvar flow=null;globalThis.H=HotelAdvice;",c);
 // Verified against the actual booking link implementation.
 const booking=read("hotel-catalog.js").match(/function bookingLink\(h, \{isolated=false\}=\{\}\) \{[\s\S]*?\n  \}/)[0];
 vm.runInContext(booking+"\nconst HotelCatalog={bookingLink};",c);
 c.H.startExternal("tư vấn khách sạn cho người thân 6 người");
 assert.match(output,/nam và nữ/);
 c.H.route("__advice:separate");
 assert.match(output,/bao nhiêu nam/);
 c.H.route("4 nam 3 nữ");
 assert.match(output,/chưa bằng 6 người/);
 c.H.route("3 nam 3 nữ");
 assert.match(output,/bao nhiêu cho chỗ ở/);
 c.H.route("2 triệu cả đoàn mỗi đêm");
 assert.match(output,/gần biển/);
 c.H.route("__advice:area:beach");
 assert.match(output,/Tư vấn riêng cho 6 người/);
 assert.match(output,/cần 4 phòng/);
 assert.match(output,/Nam: 3 khách, 2 phòng/);
 assert.match(output,/Nữ: 3 khách, 2 phòng/);
 assert.match(output,/1\.600\.000/);
 assert.ok(!output.includes("checkin=")&&!output.includes("checkout="));
 assert.ok(!chips.some(x=>x.value.startsWith("__advice:pick:")));
 c.H.route("chọn phương án 1");
 assert.match(output,/không đưa vào kế hoạch/);
 c.H.route("__advice:pick:hotel/double");
 assert.match(output,/chưa thay đổi hồ sơ/);
});
