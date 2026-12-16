import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {accessStatus,handleBilling} from "./service.mjs";
import {signData} from "./payos.mjs";
const site="https://bao11223r.github.io", uid="owner", token="token";
function setup(){
  const sql=new DatabaseSync(":memory:");
  for(const file of ["ledger.sql","entitlements.sql"])sql.exec(readFileSync(new URL("./"+file,import.meta.url),"utf8"));
  const db={prepare(query){const p=sql.prepare(query);return {bind(...args){return {first:async()=>p.get(...args),run:async()=>({meta:{changes:Number(p.run(...args).changes)}}),all:async()=>({results:p.all(...args)})}}}}};
  const env={BILLING_MODE:"live",BILLING_DB:db,PAYOS_CLIENT_ID:"client",PAYOS_API_KEY:"key",PAYOS_CHECKSUM_KEY:"checksum"};
  return {sql,env};
}
const req=(path,data,auth=true,origin=site)=>new Request("https://worker.example/billing/"+path,{method:"POST",headers:{Origin:origin,...(auth?{Authorization:"Bearer "+token}:{})},body:JSON.stringify(data)});
const auth=async(t)=>t===token?uid:null;
const json=(data)=>new Response(JSON.stringify({code:"00",data}));
test("trial starts once and expires after seven days; disabled mode never gates",async()=>{
  const {env}=setup(),now=1000;
  assert.equal((await accessStatus({...env,BILLING_MODE:"off"},uid,token,null,now)).plan,"beta");
  assert.equal((await accessStatus(env,uid,token,null,now)).expiresAt,now+604800000);
  assert.equal((await accessStatus(env,uid,token,null,now+86400000)).trialEndsAt,now+604800000);
  assert.equal((await accessStatus(env,uid,token,null,now+604800000)).access,false);
});
test("checkout requires auth/terms, generates correct amount, settles once via verified webhook",async()=>{
  const {env,sql}=setup();let code;
  const provider=async(url,opts)=>{
    if(opts.method==="POST"){const p=JSON.parse(opts.body);code=p.orderCode;assert.equal(p.amount,49000);return json({orderCode:code,amount:49000,currency:"VND",status:"PENDING",paymentLinkId:"l1",checkoutUrl:"https://pay.payos.vn/web/l1"});}
    assert.equal(url,"https://api-merchant.payos.vn/v2/payment-requests/l1");
    return json({id:"l1",orderCode:code,amount:49000,amountPaid:49000,amountRemaining:0,status:"PAID"});
  };
  const checkout={plan:"personal",acceptTerms:true,idempotencyKey:"abcdefghijklmnop"};
  assert.equal((await handleBilling(req("checkout",checkout,false),env,auth,provider)).status,401);
  assert.equal((await handleBilling(req("checkout",{...checkout,acceptTerms:false}),env,auth,provider)).status,400);
  const created=await handleBilling(req("checkout",checkout),env,auth,provider);
  assert.equal(created.status,200);assert.equal((await created.json()).order.amount,49000);
  const replay=await handleBilling(req("checkout",checkout),env,auth,provider);assert.equal((await replay.json()).order.orderCode,code);
  const data={orderCode:code,paymentLinkId:"l1",amount:49000,currency:"VND",code:"00"};
  const body={data,code:"00",success:true,signature:await signData(data,env.PAYOS_CHECKSUM_KEY)};
  assert.equal((await handleBilling(req("webhook",{...body,signature:"0".repeat(64)},false,""),env,auth,provider)).status,400);
  assert.equal((await handleBilling(req("webhook",body,false,""),env,auth,provider)).status,200);
  let exp=sql.prepare("SELECT expires_at FROM subscriptions WHERE scope='uid:owner'").get().expires_at;
  assert.equal((await handleBilling(req("webhook",body,false,""),env,auth,provider)).status,200);
  assert.equal(sql.prepare("SELECT expires_at FROM subscriptions WHERE scope='uid:owner'").get().expires_at,exp);
  assert.equal(sql.prepare("SELECT count(*) c FROM settlements").get().c,1);
  assert.equal((await accessStatus(env,uid,token,null)).plan,"personal");
});
test("renewal extends remaining time with no duplicate grant",()=>{
 const {sql}=setup();
 let add=(code,paid,idem)=>{sql.prepare("INSERT INTO orders(order_code,uid,plan,amount,idempotency_key,payment_link_id,created_at,status) VALUES(?, 'owner','personal',49000,?,?,0,'PENDING')").run(code,idem,"l"+code);sql.prepare("UPDATE orders SET status='PAID',paid_at=? WHERE order_code=?").run(paid,code)};
 add(1,1000,"test_key_00000001");add(2,2000,"test_key_00000002");
 assert.equal(sql.prepare("SELECT expires_at FROM subscriptions").get().expires_at,1000+2*2592000000);
});
test("staging cannot create real checkout; foreign origins rejected",async()=>{
  const {env}=setup();let n=0;const gateway=async()=>{n++;throw Error("should not call");};
  assert.equal((await handleBilling(req("checkout",{}),{...env,BILLING_MODE:"off"},auth,gateway)).status,503);
  assert.equal((await handleBilling(req("checkout",{},true,"https://evil.example"),env,auth,gateway)).status,403);
  assert.equal(n,0);
});

test("setup only accepts signed verification and never creates or settles a payment",async()=>{
 const {env,sql}=setup();env.BILLING_MODE="setup";
 const gateway=async()=>{throw Error("must not contact provider");};
 const data={orderCode:123,paymentLinkId:"sample",amount:3000,currency:"VND",code:"00"};
 const signature=await signData(data,env.PAYOS_CHECKSUM_KEY);
 const body={data,code:"00",success:true,signature};
 assert.equal((await handleBilling(req("checkout",{},true),env,auth,gateway)).status,503);
 assert.equal((await handleBilling(req("webhook",body,false,""),env,auth,gateway)).status,200);
 assert.equal((await handleBilling(req("webhook",{...body,signature:"0".repeat(64)},false,""),env,auth,gateway)).status,400);
 assert.equal(sql.prepare("SELECT count(*) AS c FROM settlements").get().c,0);
 sql.exec("DROP TRIGGER grant_month_once");
 assert.equal((await handleBilling(req("webhook",body,false,""),env,auth,gateway)).status,503);
});
