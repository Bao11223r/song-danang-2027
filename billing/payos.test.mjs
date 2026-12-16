import test from "node:test";
import assert from "node:assert/strict";
import {createHmac} from "node:crypto";
import {PLANS,canonical,signData,verifyData,createPayload,createCheckout,verifyWebhook,reconcile} from "./payos.mjs";
const cfg = {enabled:true,clientId:"fake-client",apiKey:"fake-api",checksumKey:"test-only-key"};
const order = {orderCode:12345678, paymentLinkId:"link_1", plan:"personal", amount:49000};
function mockResponse(data) {return new Response(JSON.stringify({code:"00",data}));}
function actualStatus(over={}) { return {id:order.paymentLinkId,orderCode:order.orderCode,amount:order.amount,amountPaid:order.amount,amountRemaining:0,status:"PAID",...over}; }

test("server controls both VND prices; invalid plan or code rejected",async()=>{
  const personal=await createPayload("personal",123,cfg.checksumKey);
  const group=await createPayload("group",124,cfg.checksumKey);
  assert.equal(personal.amount,49000);assert.equal(group.amount,200000);
  assert.equal(PLANS.personal.amount,49000);
  await assert.rejects(createPayload("__proto__",1,cfg.checksumKey),/unknown-plan/);
  await assert.rejects(createPayload("personal",0,cfg.checksumKey),/invalid-order/);
});
test("checkout signature matches independent SHA256 calculation and order",async()=>{
  const payload=await createPayload("personal",781,cfg.checksumKey);
  let {signature,...fields}=payload;
  const expected=createHmac("sha256",cfg.checksumKey).update("amount=49000&cancelUrl=https://bao11223r.github.io/song-danang-2027/pricing/&description=Song AI ca nhan&orderCode=781&returnUrl=https://bao11223r.github.io/song-danang-2027/pricing/").digest("hex");
  assert.equal(signature,expected);
  assert.equal(await verifyData(fields,signature,cfg.checksumKey),true);
  assert.equal(await verifyData({...fields,amount:1},signature,cfg.checksumKey),false);
});
test("disabled integration never calls gateway",async()=>{
  let called=0;
  await assert.rejects(createCheckout({...cfg,enabled:false},"personal",1,async()=>{called++;}),/billing-disabled/);
  assert.equal(called,0);
});
test("checkout only returns expected amount, code and trusted hosted payment link",async()=>{
  let calls=0;
  const create=(over={})=>async(url,options)=>{
    calls++;assert.equal(url,"https://api-merchant.payos.vn/v2/payment-requests");
    assert.equal(options.method,"POST");assert.equal(options.headers["x-api-key"],cfg.apiKey);
    const sent=JSON.parse(options.body);
    assert.equal(sent.amount,49000);
    return mockResponse({amount:49000,currency:"VND",orderCode:123,status:"PENDING",paymentLinkId:"abc",checkoutUrl:"https://pay.payos.vn/web/abc",accountNumber:"TEST-SENSITIVE",...over});
  };
  const result=await createCheckout(cfg,"personal",123,create());
  assert.equal(result.checkoutUrl,"https://pay.payos.vn/web/abc");
  assert.ok(!("accountNumber" in result));
  await assert.rejects(createCheckout(cfg,"personal",123,create({amount:1})),/unexpected/);
  await assert.rejects(createCheckout(cfg,"personal",123,create({checkoutUrl:"https://pay.payos.vn.evil.example/web/abc"})),/unexpected/);
  assert.equal(calls,3);
});
test("webhook rejects bad signatures and only returns lookup identifiers",async()=>{
  const data={orderCode:order.orderCode,paymentLinkId:order.paymentLinkId,amount:49000,currency:"VND",code:"00",reference:"t1",counterAccountName:null};
  assert.ok(canonical(data).includes("counterAccountName="));
  const body={code:"00",success:true,data,signature:await signData(data,cfg.checksumKey)};
  assert.deepEqual(await verifyWebhook(cfg,body),{orderCode:order.orderCode,paymentLinkId:order.paymentLinkId});
  assert.equal(await verifyWebhook(cfg,{...body,data:{...data,amount:1}}),null);
  assert.equal(await verifyWebhook(cfg,{...body,signature:"f".repeat(64)}),null);
});
test("reconciliation never grants partial payments, wrong amount, wrong link or wrong order",async()=>{
  const read=(over={})=>async(url,options)=> {
    assert.equal(url,"https://api-merchant.payos.vn/v2/payment-requests/link_1");
    assert.equal(options.method,"GET");
    return mockResponse(actualStatus(over));
  };
  assert.equal((await reconcile(cfg,order,read())).status,"PAID");
  assert.equal((await reconcile(cfg,order,read({status:"PENDING",amountPaid:1,amountRemaining:48999}))).status,"PENDING");
  await assert.rejects(reconcile(cfg,order,read({amountPaid:1,amountRemaining:48999})),/amount-mismatch/);
  await assert.rejects(reconcile(cfg,order,read({amountPaid:50000})),/amount-mismatch/);
  await assert.rejects(reconcile(cfg,order,read({orderCode:999})),/order-mismatch/);
  await assert.rejects(reconcile(cfg,order,read({id:"wrong"})),/order-mismatch/);
  await assert.rejects(reconcile(cfg,{...order,amount:1},read()),/invalid-stored-order/);
});
