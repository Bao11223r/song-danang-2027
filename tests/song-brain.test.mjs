import {test} from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../app/"+p,import.meta.url),"utf8");
const normal='const normalized=s=>String(s).normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").replace(/đ/g,"d").toLowerCase().trim();';
function setup(extra={}){
 let user={profile:{name:"PRIVATE_PERSON",income:99999999,lodging:{groups:[99]},onboarded:true}};
 const c=vm.createContext({U:()=>user,...extra});
 vm.runInContext(normal+"\n"+read("song-brain.js")+"\n;globalThis.B=SongBrain;",c);
 return {c,change:()=>{user={profile:{name:"OTHER"}};}};
}

test("intent routing separates open questions, transforms, finance and deterministic travel",()=>{
 const {c}=setup(),b=c.B;
 for(const q of ["góp 200k","rút 1 triệu khỏi quỹ","đổi tuổi thành 25","nhóm tôi bao nhiêu người","lịch góp","tóm tắt quỹ","góp ý Sóng","gợi ý khách sạn 3 sao gần biển","Chợ Cồn ở đâu","vé máy bay bao nhiêu","Sóng làm được gì","hướng dẫn dùng Sóng","mình mệt quá"])
   assert.equal(b.analyze(q).route,false,q);
 for(const q of ["dịch sang tiếng Anh: nhóm tôi có bao nhiêu người","viết giúp mình tin nhắn góp 500k","viết code Verilog","giải thích transistor là gì","thuật toán sắp xếp là gì"])
   assert.equal(b.analyze(q).route,true,q);
 assert.equal(b.analyze("trên xe khách đêm nhóm mình nên chơi trò gì cho đỡ chán").domain,"travel");
 assert.equal(b.analyze("không phải hỏi quỹ, ý tôi là giải thích Verilog").domain,"general");
 assert.equal(b.analyze("ví dụ cụ thể").intent,"missing_topic");
});

test("follow ups use only relevant AI thread, reset on new domain and account switch",()=>{
 const {c,change}=setup(),b=c.B;
 let p=b.observe("Verilog là gì?");b.record("Verilog là gì?","Giải thích Verilog",p);
 p=b.observe("cho ví dụ cụ thể");assert.equal(p.followup,true);
 assert.equal(b.historyFor(p)[0].text,"Verilog là gì?");
 b.record("cho ví dụ cụ thể","Ví dụ code",p);
 p=b.observe("ý tôi là signed và unsigned khác nhau");assert.equal(p.intent,"correction");
 assert.equal(b.historyFor(p).length,4);
 b.observe("góp 200k");assert.equal(b.plan("ví dụ cụ thể").intent,"missing_topic");
 p=b.observe("FPGA là gì");b.record("FPGA là gì","Câu trả lời",p);
 change();assert.equal(b.plan("giải thích kỹ hơn").intent,"missing_topic");
});

test("private and shared AI requests never leak personal profile into unrelated topics",async()=>{
 const bodies=[];
 const {c}=setup({window:{},Cloud:{active:()=>true,idToken:async()=>"token",uid:()=>"test"},localStorage:{getItem:()=>null},
   AbortController,setTimeout,clearTimeout,fetch:async(_,opt)=>{bodies.push(JSON.parse(opt.body));return {ok:true,json:async()=>({reply:"Đã trả lời",tier:"Bảo 1.3"})};},
   computePlan:()=>{throw Error("account read for non-account task")},
   SongKnow:{forAI:()=>{throw Error("unrelated catalog retrieval")}}});
 vm.runInContext(read("ai.js")+"\n;globalThis.A=SongAI;",c);
 c.B.observe("Python là gì");
 await c.A.ask("Python là gì");
 assert.equal(bodies[0].context.task_scope,"general");
 assert.ok(!JSON.stringify(bodies[0]).includes("PRIVATE_PERSON")&&!JSON.stringify(bodies[0]).includes("99999999"));
 assert.equal(bodies[0].history.length,0);
 await c.A.askGroup("Python là gì",[{role:"user",text:"shared question"}]);
 assert.equal(bodies[1].context.task_scope,"shared");
 assert.equal(bodies[1].history[0].text,"shared question");
 assert.ok(!JSON.stringify(bodies[1]).includes("PRIVATE_PERSON"));
});

test("one failed request invokes safe fallback with AI disabled for that stack",async()=>{
 let calls=0, resolve;
 const done=new Promise(r=>resolve=r);
 const {c}=setup({window:{},Cloud:{active:()=>true,idToken:async()=>"token",uid:()=>"test"},localStorage:{getItem:()=>null},
   AbortController,setTimeout,clearTimeout,fetch:async()=>{calls++;return {status:502,ok:false};},
   addMsg:()=>({classList:{add(){}},remove(){}}),bot:()=>{},menuChips:()=>[]});
 vm.runInContext(read("ai.js")+"\n;globalThis.A=SongAI;",c);
 c.B.observe("Python là gì");
 assert.equal(c.A.answer("Python là gì",()=>{assert.equal(c.A.enabled(),false);resolve();}),true);
 await done;
 assert.equal(calls,1);
});
