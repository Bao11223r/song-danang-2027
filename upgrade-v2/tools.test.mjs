import {test} from "node:test";
import assert from "node:assert/strict";
import {forecast,roomQuote,rankHotels,runTool} from "./tools.mjs";
import {createMemory,reviseMemory,readMemory} from "./memory.mjs";
test("forecast uses integer VND and detects shortfall",()=>{
 assert.deepEqual(forecast({goal:6000000,saved:2000000,monthly:400000,months:8}),{projected:5200000,remaining:4000000,shortfall:800000,surplus:0,requiredMonthly:500000,meetsGoal:false});
 assert.throws(()=>forecast({goal:10,saved:0,monthly:1,months:0}));
 assert.throws(()=>forecast({goal:10,saved:0,monthly:Number.MAX_SAFE_INTEGER,months:2}));
});
test("room capacity and cost",()=>{
 const q=roomQuote({guests:7,capacity:3,nights:2,pricePerRoom:500000});
 assert.equal(q.rooms,3);assert.equal(q.total,3000000);assert.equal(q.unusedBeds,2);
 assert.equal(runTool("constructor",{}).ok,false);
 assert.equal(runTool("forecast",null).ok,false);
});
test("hotel ranking excludes missing provenance and over-budget options",()=>{
 const h={name:"Example",area:"Beach",source:"catalog",checkedAt:"2026-12-16",capacity:2,pricePerRoom:400000};
 const r=rankHotels({hotels:[h,{...h,name:"missing",source:""},{...h,name:"expensive",pricePerRoom:900000}],guests:4,nights:2,maxBudget:2000000,preferredArea:"Beach"});
 assert.equal(r.length,1);assert.equal(r[0].total,1600000);
});
test("memory requires owner and explicit confirmation; supports deletion",()=>{
 const m=createMemory("u1");
 assert.throws(()=>reviseMemory(m,"u2",{hotelBudget:100},true));
 assert.throws(()=>reviseMemory(m,"u1",{hotelBudget:100}));
 const n=reviseMemory(m,"u1",{hotelBudget:100},true);
 assert.equal(readMemory(n,"u1").hotelBudget,100);
 assert.deepEqual(readMemory(reviseMemory(n,"u1",{hotelBudget:null},true),"u1"),{});
 assert.deepEqual(readMemory(m,"u1"),{});
});
