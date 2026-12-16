import {test} from "node:test";
import assert from "node:assert/strict";
import {evaluateTrip,groupBudget} from "./agent.mjs";
test("agent combines verified calculations and emits advisory notices",()=>{
 const r=evaluateTrip({finance:{goal:6000000,saved:2000000,monthly:400000,months:8},lodging:{guests:7,capacity:3,pricePerRoom:500000,nights:2},maxBudget:2500000,daysUntilTrip:5});
 assert.equal(r.status,"calculated");assert.equal(r.results.finance.shortfall,800000);assert.equal(r.results.lodging.total,3000000);
 assert.deepEqual(r.notices.map(n=>n.kind),["fund-shortfall","lodging-over-budget","departure"]);assert.equal(r.readOnly,true);
});
test("missing data is explicit, no fabricated results",()=>{
 const r=evaluateTrip({finance:{goal:100,saved:0,monthly:0,months:0},hotels:[]});
 assert.equal(r.status,"needs-input");assert.deepEqual(r.missing,["finance","lodging","hotel constraints"]);assert.deepEqual(r.results,{});
});
test("group totals require consent and never disclose individual records",()=>{
 const m=[{budget:3500000,shareForGroup:true,shareMinimum:true},{budget:5000000,shareForGroup:true,shareMinimum:true}];
 assert.deepEqual(groupBudget(m),{status:"calculated",equalPerPerson:3500000,total:7000000,people:2});
 assert.equal(groupBudget([m[0],{...m[1],shareMinimum:false}]).status,"needs-minimum-consent");
 assert.equal(groupBudget([m[0],{...m[1],shareForGroup:false}]).status,"needs-consent-or-data");
});