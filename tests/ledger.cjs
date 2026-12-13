const assert = require("node:assert/strict");
const {validate}=require("../functions/ledger");
const date="2026-12-13T05:00:00Z";
const initial={profile:{room:2,stay:"budget",gear:"none",onboarded:true},
  createdAt:date,plan:{miquang:1},contributions:[]};
const entry={date,amount:300000};
const added={...initial,contributions:[entry]};
const changed={...added,contributions:[{...entry,amount:400000}]};
const spent={...changed,expenses:[{date,label:"Cơm gà",amount:50000}]};
assert.equal(validate(null,initial).paid,0);
const stats=validate(initial,added);
assert.equal(stats.change.action,"add");
assert.equal(stats.remaining,stats.fund-300000);
assert.equal(validate(added,changed).change.action,"edit");
assert.equal(validate(changed,initial).change.action,"undo");
assert.equal(validate(changed,spent).paid,400000);
assert.equal(validate(changed,spent).spent,50000);
for (const patch of [{role:"admin"},{vote:"unknown"},{contributions:[entry,entry]},
    {contributions:[{date,amount:-1}]},{contributions:[{date,amount:0.3}]},
    {contributions:[entry],expenses:spent.expenses},{createdAt:"invalid"}])
  assert.throws(()=>validate(initial,{...initial,...patch}));
console.log("Ledger tests passed");
