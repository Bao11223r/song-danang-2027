// node tests/session.cjs — browser and Firebase doubles, no network
const vm = require("node:vm");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const nodes = new Map();
function querySelector(key) {
  if (!nodes.has(key)) nodes.set(key, {
    querySelectorAll: () => [], innerHTML: "", value: "", classList: { add(){}, remove(){}, toggle(){} },
    addEventListener(type, fn) { this[type] = fn; }, reset(){}, style: {}
  });
  return nodes.get(key);
}
const document = { addEventListener(){}, querySelector, querySelectorAll: () => [] };
let record, path;
const user = { uid: "test-id", getIdTokenResult: async () => ({claims:{}}) };
const auth = { setPersistence: async () => {}, createUserWithEmailAndPassword: async () => ({user}),
  signInWithEmailAndPassword: async () => ({user}) };
const firebase = { apps: [], initializeApp(){}, auth: () => auth, firestore: () => ({
  doc(key) {
    path = key;
    return {
      get: async () => ({ exists: !!record, data: () => record }),
      async set(data) {
        if (data.revision !== (record?.revision || 0) + 1) throw Error("conflict");
        record = data;
      }
    };
  }
}) };
firebase.auth.Auth = { Persistence: { NONE: "none" } };
const context = vm.createContext({crypto,navigator:{userAgent:""},document, firebase, console, window:{addEventListener(){}}, setTimeout(){}});
firebase.app=()=>({functions:()=>({httpsCallable:()=>async data=>{await firebase.firestore().doc(path).set(data);return {data:{}}}})});
const run = code => vm.runInContext(code, context);
for (const file of ["data.js","calendar.js","functions/budget.js","assistant.js","app.js","dashboard.js"]) run(fs.readFileSync(file,"utf8"));
(async () => {
  run('authMode="signup"; enterApp = () => {}');
  querySelector("#authUser").value = "test@example.org";
  querySelector("#authPass").value = querySelector("#authPass2").value = "test-password";
  const submit = () => querySelector("#authForm").submit({preventDefault(){}});
  await submit();
  await run("writes");
  assert.equal(path,"members/test-id");
  assert.equal(record.revision,1);
  assert(!record.rec.includes("test-password"));
  await run("saveDb(); saveDb(); writes");
  assert.equal(record.revision,3);
  const data = JSON.parse(record.rec);
  data.member.role = "admin";
  record.rec = JSON.stringify(data);
  run('authMode="login"');
  await submit();
  assert.equal(run("U().role"),"member");
  const fixed=Date.parse("2026-12-13T10:00:00Z");
  context.Date=class extends Date {constructor(...args){super(...(args.length?args:[fixed]));} static now(){return fixed;}};
  run(`
    Object.assign(U(),{createdAt:"2026-12-13T05:00:00Z",profile:{onboarded:true,room:2,gear:"none",occupation:"worker",stay:"budget",freq:"month",payday:1},plan:{haisan:1}});
    bot=()=>{}; refreshAll=()=>{}; addMsg=()=>{}; setChips=()=>{};
    const initialFund=computePlan(U()).fund;
    const original=schedule(U());
  `);
  assert.equal(run("original[1].date.getMonth()"),0);
  run('handle("Tháng này tôi chỉ đóng được 300k, tháng sau bù được không?")');
  assert(run("!!proposal && !U().shifts"));
  run('handle("Đồng ý cập nhật")');
  assert.equal(run("schedule(U())[0].amount"),300000);
  assert(run("schedule(U())[1].cum===original[1].cum && sum(schedule(U()))===initialFund && !paid(U())"));
  run('handle("góp 300k");handle("ok không ghi")');
  assert.equal(run("paid(U())"),0);
  run('handle("góp 300k");handle("__yes");handle("hoàn tác");handle("hủy")');
  assert.equal(run("paid(U())"),300000);
  run('handle("Sửa lần cuối 200k");handle("__apply");handle("Chi 50k ăn trưa");handle("__apply")');
  assert(run("paid(U())===200000 && sum(U().expenses)===50000"));
  run('handle("Tôi không thích ăn hải sản");handle("__apply")');
  assert(run("P().noSeafood && !U().plan.haisan && U().plan.comga"));
  assert.equal(run('similarIntent("liệu mình có đạt được mục tiêu")'),"forecast");
  assert.equal(run('similarIntent("thời tiết")'),null);
  await run("writes");
  assert(!run("failed"));
  console.log("Schedule, intent and confirmation tests passed");
  record.revision++;
  await run("saveDb(); writes");
  assert(run("failed"));
  assert.equal(record.revision,run("revision")+1);
  console.log("Session tests passed");
})();
