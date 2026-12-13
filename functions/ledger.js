const calculateBudget = require("./budget");
const catalog = require("./data");
const {isDeepStrictEqual: same} = require("node:util");

function check(ok) {
  if (!ok) throw new Error("invalid");
}
function money(value) {
  return Number.isSafeInteger(value) && value > 0 && value <= 1e9;
}
function validate(previous, member) {
  const changes = [];
  check(member && member.profile && member.plan && !member.role && !member.pass);
  check(Number.isFinite(Date.parse(member.createdAt)) && (!previous || member.createdAt === previous.createdAt));
  for (const key of ["contributions", "expenses"]) {
    const before = previous?.[key] ?? [];
    const after = member[key] ?? [];
    check(Array.isArray(after) && after.length <= 2000);
    if (same(before, after)) continue;
    const i = Math.min(before.length, after.length);
    const add = after.length > before.length;
    if (after.length === before.length) {
      check(i > 0 && same(before.slice(0,-1), after.slice(0,-1)));
      check(same({...before[i-1], amount:after[i-1].amount}, after[i-1]));
    } else {
      check(Math.abs(after.length-before.length) === 1 && same(before.slice(0,i),after.slice(0,i)));
    }
    const entry = after.at(-1);
    if (after.length >= before.length) {
      check(money(entry.amount) && Number.isFinite(Date.parse(entry.date)));
      if (key === "expenses") check(typeof entry.label === "string" && entry.label.length <= 80);
    }
    changes.push({key, action:add ? "add" : after.length < before.length ? "undo" : "edit",
      before:add ? null : before.at(-1), after:after.length < before.length ? null : entry});
  }
  check(changes.length <= 1 && Array.isArray(member.contributions));
  const total = rows => rows.reduce((a,b)=>a+b.amount,0);
  const paid = total(member.contributions);
  const spent = total(member.expenses || []);
  let fund = 0;
  if (member.profile.onboarded) {
    check(Object.values(member.plan).every(n=>Number.isInteger(n) && n>=0 && n<=9));
    check([2,3,4].includes(member.profile.room));
    fund = calculateBudget(catalog,member).fund;
    check(money(fund));
  }
  if (member.vote) check(catalog.CATALOG.some(x=>x.id===member.vote));
  return {change:changes[0], paid, spent, fund, remaining:Math.max(0,fund-paid)};
}
module.exports = {validate};
