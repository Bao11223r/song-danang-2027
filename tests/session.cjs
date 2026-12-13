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
const context = vm.createContext({document, firebase, console, window:{addEventListener(){}}, setTimeout(){}});
const run = code => vm.runInContext(code, context);
for (const file of ["data.js", "app.js"]) run(fs.readFileSync(file,"utf8"));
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
  record.revision++;
  await run("saveDb(); writes");
  assert(run("failed"));
  assert.equal(record.revision,4);
  console.log("Session tests passed");
})();
