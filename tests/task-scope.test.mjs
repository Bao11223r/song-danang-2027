import {test} from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../app/"+p,import.meta.url),"utf8");
const ctx=vm.createContext({});
vm.runInContext('const normalized=s=>String(s).normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").replace(/đ/g,"d").toLowerCase().trim();'+read("typed-intent.js")+"\n"+read("task-scope.js")+"\n;globalThis.S=TaskScope;",ctx);
test("external consultation is not the account group across successive turns",()=>{
 let s=ctx.S.resolve("phòng 6 người giá bao nhiêu");
 assert.equal(s.request.guests,6);
 s=ctx.S.resolve("Tôi tìm hộ người thân",s);
 assert.equal(s.beneficiary,"external");assert.equal(s.request.guests,6);
 s=ctx.S.resolve("Người thân tôi đang muốn tìm phòng nên tôi tìm giúp",s);
 assert.equal(s.beneficiary,"external");assert.equal(s.request.guests,6);
 s=ctx.S.resolve("không yêu cầu gì thêm",s);
 assert.equal(s.request.guests,6);
 assert.equal(ctx.S.resolve("nhóm tôi bao nhiêu người",s),null);
 assert.equal(ctx.S.resolve("góp 200k",s),null);
 assert.equal(ctx.S.resolve("giá vé máy bay bao nhiêu",s),null);
});
test("recover from user turns only; do not use saved account size",()=>{
 let s=ctx.S.resolve("Tôi tìm hộ người thân",null,["Phòng 6 người giá bao nhiêu"]);
 assert.equal(s.request.guests,6);
 s=ctx.S.resolve("tìm phòng cho người thân");
 assert.equal(s.request,null);
 s=ctx.S.resolve("6 người",s);
 assert.equal(s.request.guests,6);assert.equal(s.beneficiary,"external");
 assert.equal(ctx.S.resolve("tìm giúp công thức hóa học"),null);
 assert.equal(ctx.S.resolve("tạo nhóm mới 6 người",s),null);
 const c=ctx.S.context(s);assert.equal(c.task_scope,"consultation");assert.equal(c.requested_capacity,6);assert.ok(!("nhom" in c)&&!("fund" in c));
});
test("new guest count and current preferences replace stale capacity; unrelated requests leave scope",()=>{
 let s=ctx.S.resolve("phòng 6 người gần biển");
 s=ctx.S.resolve("Tôi tìm hộ người thân",s);
 s=ctx.S.resolve("8 người",s);
 assert.equal(s.request.guests,8);
 assert.ok(s.query.includes("gan bien"));
 s=ctx.S.resolve("dưới 800k mỗi đêm",s);
 assert.ok(s.details.some(x=>x.includes("800k")));
 s=ctx.S.resolve("3 sao",s);
 assert.ok(s.details.some(x=>x.includes("3 sao")));
 s=ctx.S.resolve("không cần hồ bơi",s);
 assert.ok(s.details.some(x=>x.includes("khong can ho boi")));
 assert.equal(ctx.S.resolve("khách sạn Novotel ở đâu",s),null);
 assert.equal(ctx.S.resolve("tư vấn chia phòng cho 8 người",s)?.mode,"party_consultation");
 assert.equal(ctx.S.resolve("200",s),null);
});

test("external hotel party is isolated, not forced into a single room",()=>{
 const s=ctx.S.resolve("tìm khách sạn cho người thân 8 người");
 assert.equal(s.mode,"party_consultation");
 assert.equal(s.beneficiary,"external");
 assert.equal(s.request,null);
 const clarified=ctx.S.resolve("tôi tìm hộ người thân",null,["gợi ý khách sạn cho nhóm 8 người"]);
 assert.equal(clarified.mode,"party_consultation");
 assert.ok(clarified.details[0].includes("8 nguoi"));
 assert.equal(ctx.S.resolve("tư vấn chia phòng cho nhóm tôi",ctx.S.resolve("phòng 6 người cho người thân")),null);
});
