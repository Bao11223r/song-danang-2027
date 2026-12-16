import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const code=readFileSync(new URL("../app/intent-guard.js",import.meta.url),"utf8");
const ctx=vm.createContext({});
vm.runInContext('const normalized=s=>String(s).toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").replace(/đ/g,"d");'+code+";globalThis.G=IntentGuard;",ctx);
test("simple arithmetic is bounded, deterministic, never eval",()=>{
 assert.equal(ctx.G.arithmetic("nhân tiện 559 + 7 bằng bao nhiêu? đi"),"559 + 7 = 566");
 assert.equal(ctx.G.arithmetic("Tính 13 nhân 5"),"13 × 5 = 65");
 assert.equal(ctx.G.arithmetic("202 + 13 bang bao nhieu?"),"202 + 13 = 215");
 assert.equal(ctx.G.arithmetic("1 / 0"),"Không thể chia cho 0.");
 assert.equal(ctx.G.arithmetic("góp 200k + 100k"),null);
 assert.equal(ctx.G.arithmetic("1 + 2; alert(1)"),null);
});

test("1000 shuffled-style arithmetic inputs",()=>{
 const prefixes=["nhân tiện ","SÓNG ƠI, ","cho mình hỏi ",""],tails=[""," nha"," đi","???"];
 for(let i=0;i<1000;i++){
 const a=13+i*7,b=5+i%19,op=i%3;
 const q=prefixes[i%4]+(op===0?a+" + "+b+" bằng bn?":op===1?"Tính "+a+" nhân "+b:a+" trừ "+b+" bằng mấy?")+tails[i%4];
 const result=op===0?a+b:op===1?a*b:a-b;
 assert.ok(ctx.G.arithmetic(q)?.endsWith("= "+result),q);
 }
});
