// Local synthetic workload only. No real users, no requests to production, no credentials.
import {performance} from "node:perf_hooks";
import {forecast,roomQuote,rankHotels} from "../upgrade-v2/tools.mjs";
import {planDay} from "../upgrade-v2/travel.mjs";
import assert from "node:assert/strict";
const count=Number(process.argv[2]||10000);
if(!Number.isInteger(count)||count<1||count>100000)throw Error("iterations must be 1..100000");
const hotels=Array.from({length:100},(_,i)=>({name:"Synthetic "+i,area:i%2?"beach":"center",capacity:2+i%4,pricePerRoom:200000+i*10000,source:"synthetic",checkedAt:"2026-12-16"}));
const stops=Array.from({length:8},(_,i)=>({name:"Synthetic "+i,cost:10000,duration:30,travel:15,opens:480,closes:1260,indoor:true}));
const samples=[];let completed=0;
const start=performance.now();
for(let i=0;i<count;i++){
 const t=performance.now(),guests=1+i%20;
 const f=forecast({goal:6000000,saved:2000000,monthly:400000,months:8});
 assert.equal(f.shortfall,800000);
 const q=roomQuote({guests,capacity:3,pricePerRoom:500000,nights:2});
 assert.equal(q.total,Math.ceil(guests/3)*1000000);
 const h=rankHotels({hotels,guests,nights:2,maxBudget:10000000,preferredArea:"beach"});
 assert.ok(h.every(x=>x.total<=10000000));
 const p=planDay({stops,budget:100000});
 assert.equal(p.spent,80000);assert.equal(p.scheduled.length,8);
 samples.push(performance.now()-t);completed++;
}
samples.sort((a,b)=>a-b);
const percentile=p=>samples[Math.max(0,Math.ceil(samples.length*p)-1)];
console.log(JSON.stringify({scope:"single-process local synthetic algorithms, not concurrent users or server capacity",iterations:count,completed,elapsedMs:performance.now()-start,p50Ms:percentile(.5),p95Ms:percentile(.95),p99Ms:percentile(.99)},null,2));
