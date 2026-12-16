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
