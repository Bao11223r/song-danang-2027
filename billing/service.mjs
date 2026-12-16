import { PLANS, createCheckout, verifyWebhook, reconcile } from "./payos.mjs";
import { checkGroup } from "./group-policy.mjs";
const SITE="https://bao11223r.github.io";
const TRIAL=7*86400000;
const PERIOD=30*86400000;
const MAX_BODY=32768;
const reply=(data,status=200,origin=SITE)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store","Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"Authorization, Content-Type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"}});
const config=env=>({enabled:["live","setup"].includes(env.BILLING_MODE),clientId:env.PAYOS_CLIENT_ID,apiKey:env.PAYOS_API_KEY,checksumKey:env.PAYOS_CHECKSUM_KEY});
export const billingLive=env=>env.BILLING_MODE==="live";
const ready=env=>!!(env.BILLING_DB && env.PAYOS_CLIENT_ID && env.PAYOS_API_KEY && env.PAYOS_CHECKSUM_KEY);
function first(db,sql,...args){return db.prepare(sql).bind(...args).first();}
function run(db,sql,...args){return db.prepare(sql).bind(...args).run();}
const validCode=code=>typeof code==="string" && /^[A-Z0-9]{6}$/.test(code);
const orderCode=()=>Date.now()*100+crypto.getRandomValues(new Uint32Array(1))[0]%100;

export async function accessStatus(env,uid,token,groupCode,now=Date.now(),request=fetch) {
  if (!billingLive(env)) return { enabled:false, access:true, plan:"beta" };
  if (!ready(env)) throw Error("billing-unavailable");
  const db=env.BILLING_DB;
  let trial=await first(db,"SELECT started_at, expires_at FROM trials WHERE uid=?",uid);
  if(!trial){
    await run(db,"INSERT OR IGNORE INTO trials(uid,started_at,expires_at) VALUES(?,?,?)",uid,now,now+TRIAL);
    trial=await first(db,"SELECT started_at, expires_at FROM trials WHERE uid=?",uid);
  }
  const personal=await first(db,"SELECT expires_at FROM subscriptions WHERE scope=? AND expires_at>?", "uid:"+uid,now);
  let group=null, groupEligibility=null;
  if(validCode(groupCode)){
    const sub=await first(db,"SELECT expires_at FROM subscriptions WHERE scope=? AND expires_at>?", "group:"+groupCode,now);
    if(sub){
      try{
        groupEligibility=await checkGroup({uid,token,groupCode,ownerRequired:false},request);
        group=sub;
      }catch{/* fail closed for group benefit, but personal or trial may still be valid */}
    }
  }
  const candidates=[
    {plan:"trial",expiresAt:trial?.expires_at||0},
    ...(personal?[{plan:"personal",expiresAt:personal.expires_at}]:[]),
    ...(group?[{plan:"group",expiresAt:group.expires_at}]:[]),
  ].filter(p=>p.expiresAt>now);
  const paid=candidates.filter(p=>p.plan!=="trial").sort((a,b)=>b.expiresAt-a.expiresAt)[0];
  const chosen=paid||candidates[0];
  return {enabled:true,access:!!chosen,plan:chosen?.plan||"expired",expiresAt:chosen?.expiresAt||trial?.expires_at||0,
    trialEndsAt:trial?.expires_at||0,personalExpiresAt:personal?.expires_at||0,groupExpiresAt:group?.expires_at||0,groupEligibility,
    periodDays:30,trialDays:7,plans:{personal:{amount:PLANS.personal.amount},group:{amount:PLANS.group.amount,maxMembers:PLANS.group.maxMembers}}};
}
async function readJson(req){
  const reader=req.body?.getReader();if(!reader)throw Error("body");let size=0,raw="",decoder=new TextDecoder();
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX_BODY){await reader.cancel();throw Error("too-large");}raw+=decoder.decode(value,{stream:true});}
  const b=JSON.parse(raw+decoder.decode());if(!b||typeof b!=="object"||Array.isArray(b))throw Error("body");return b;
}
function publicOrder(o){
  return {orderCode:o.order_code,plan:o.plan,amount:o.amount,status:o.status,checkoutUrl:o.status==="PENDING"?o.checkout_url:null,paidAt:o.paid_at||null};
}
async function checkAndSettle(env,order,request=fetch) {
  if(order.status==="PAID") return order;
  if(!order.payment_link_id) throw Error("link-not-yet-recorded");
  const verified=await reconcile(config(env),{orderCode:order.order_code,paymentLinkId:order.payment_link_id,amount:order.amount,plan:order.plan},request);
  if(verified.status==="PAID"){
    // The DB trigger creates one unique settlement and extends one subscription atomically.
    await run(env.BILLING_DB,"UPDATE orders SET status='PAID',paid_at=? WHERE order_code=? AND status!='PAID'",Date.now(),order.order_code);
  } else {
    await run(env.BILLING_DB,"UPDATE orders SET status=? WHERE order_code=? AND status!='PAID'",verified.status,order.order_code);
  }
  return first(env.BILLING_DB,"SELECT * FROM orders WHERE order_code=?",order.order_code);
}

export async function handleBilling(req,env,authenticate,request=fetch) {
  const path=new URL(req.url).pathname, origin=req.headers.get("Origin")||"";
  if(!path.startsWith("/billing/")) return null;
  const allowed=(env.ALLOWED_ORIGIN||SITE).split(",").map(s=>s.trim()).includes(origin);
  const webhook=path==="/billing/webhook";
  if(req.method==="OPTIONS")return new Response(null,{status:allowed&&!webhook?204:403,headers:allowed?{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"Authorization, Content-Type","Access-Control-Allow-Methods":"POST, OPTIONS"}:{}});
  if(req.method!=="POST")return reply({error:"method"},405,origin);
  if(!webhook&&!allowed)return new Response("forbidden",{status:403});
  const setup=env.BILLING_MODE==="setup";
  if(!billingLive(env)&&!(setup&&webhook))return reply({enabled:false,access:true,error:"billing-not-live"},path==="/billing/status"?200:503,origin);
  if(!ready(env))return reply({error:"billing-unavailable"},503,origin);
  const db=env.BILLING_DB;
  let body;try{body=await readJson(req);}catch{return reply({error:"invalid-body"},400,origin);}
  if(webhook){
    try{
      const event=await verifyWebhook(config(env),body);
      if(!event)return reply({error:"invalid-webhook"},400);
      if(setup){
        // Setup accepts only signed verification events, never creates or settles a payment.
        const schema=await first(db,"SELECT count(*) AS matches FROM sqlite_master WHERE name IN ('orders','settlements','trials','subscriptions','reject_direct_paid_insert','immutable_order_identity','paid_order_immutable','settle_once','grant_month_once')");
        return schema?.matches===9?reply({ok:true,mode:"setup"}):reply({error:"schema-incomplete"},503);
      }
      const order=await first(db,"SELECT * FROM orders WHERE order_code=?",event.orderCode);
      // PayOS sends a signed sample for webhook verification; no unknown order can grant access.
      if(!order)return reply({ok:true});
      if(!order.payment_link_id)return reply({error:"link-not-yet-recorded"},503);
      if(order.payment_link_id!==event.paymentLinkId)return reply({error:"order-mismatch"},400);
      await checkAndSettle(env,order,request);
      return reply({ok:true});
    }catch{return reply({error:"reconciliation-failed"},503);}
  }
  const token=(req.headers.get("Authorization")||"").replace(/^Bearer /,"");
  const uid=await authenticate(token,env.FIREBASE_PROJECT||"song-danang");
  if(!uid)return reply({error:"auth"},401,origin);
  const status=()=>accessStatus(env,uid,token,body.groupCode,Date.now(),request);
  try{
    if(path==="/billing/status"){
      // Resume order by authenticated owner, never by untrusted redirect status/amount.
      let order=null;
      if(Number.isSafeInteger(body.orderCode)&&body.orderCode>0){
        const existing=await first(db,"SELECT * FROM orders WHERE order_code=? AND uid=?",body.orderCode,uid);
        if(existing)order=publicOrder(await checkAndSettle(env,existing,request));
      }
      const recent=await db.prepare("SELECT order_code,plan,amount,status,paid_at,payment_link_id,checkout_url FROM orders WHERE uid=? ORDER BY created_at DESC LIMIT 5").bind(uid).all();
      return reply({...await status(),order,orders:(recent.results||[]).map(publicOrder)},200,origin);
    }
    if(path!=="/billing/checkout")return reply({error:"not-found"},404,origin);
    if(typeof body.plan!=="string"||!Object.hasOwn(PLANS,body.plan)||body.acceptTerms!==true||typeof body.idempotencyKey!=="string"||!/^[a-zA-Z0-9_-]{16,128}$/.test(body.idempotencyKey))
      return reply({error:"invalid-checkout"},400,origin);
    let groupCode=null;
    if(body.plan==="group"){
      groupCode=body.groupCode;
      try{await checkGroup({uid,token,groupCode,ownerRequired:true},request);}
      catch(e){return reply({error:["invalid-group","group-owner-required","group-size-limit","group-membership-required"].includes(e.message)?e.message:"group-lookup-failed"},409,origin);}
    }
    const amount=PLANS[body.plan].amount;
    let existing=await first(db,"SELECT * FROM orders WHERE uid=? AND idempotency_key=?",uid,body.idempotencyKey);
    if(existing){
      if(existing.plan!==body.plan||existing.group_code!==groupCode)return reply({error:"idempotency-conflict"},409,origin);
      return reply({order:publicOrder(existing)},existing.payment_link_id?200:409,origin);
    }
    // Do not create unlimited payment links. This also limits accidental repeated clicks.
    const now=Date.now(), code=orderCode();
    const inserted=await run(db,`INSERT OR IGNORE INTO orders(order_code,uid,plan,group_code,amount,idempotency_key,created_at)
      SELECT ?,?,?,?,?,?,? WHERE (SELECT count(*) FROM orders WHERE uid=? AND created_at>?)<3`,
      code,uid,body.plan,groupCode,amount,body.idempotencyKey,now,uid,now-3600000);
    if(!inserted.meta?.changes)return reply({error:"checkout-rate-limit-or-duplicate"},429,origin);
    // If this response fails after provider creation, retain reservation and do not blindly retry.
    const created=await createCheckout(config(env),body.plan,code,request);
    await run(db,"UPDATE orders SET payment_link_id=?,checkout_url=?,status='PENDING' WHERE order_code=? AND status='RESERVED'",created.id,created.checkoutUrl,code);
    const saved=await first(db,"SELECT * FROM orders WHERE order_code=? AND uid=?",code,uid);
    if(!saved||saved.payment_link_id!==created.id)throw Error("order-save-failed");
    return reply({order:publicOrder(saved)},200,origin);
  }catch{return reply({error:"billing-request-failed"},503,origin);}
}
