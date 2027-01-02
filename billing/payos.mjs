/**
 * PayOS collection adapter for Việt Nam. Staging only; no live routes or credentials.
 * The backend owns amount and order code. Never trust a return URL as proof of payment.
 */
const encoder = new TextEncoder();
const API = "https://api-merchant.payos.vn/v2/payment-requests";
export const PLANS = Object.freeze({
  personal: Object.freeze({ amount: 49000, description: "Song AI ca nhan" }),
  group: Object.freeze({ amount: 200000, description: "Song AI nhom", maxMembers: 4 }),
});
const RETURN = "https://bao11223r.github.io/song-danang-2027/pricing/";

function validOrder(code) {
  return Number.isSafeInteger(code) && code > 0;
}
function planFor(id) {
  if (typeof id !== "string" || !Object.hasOwn(PLANS, id)) throw Error("unknown-plan");
  return PLANS[id];
}
function requireKeys(config) {
  if (config?.enabled !== true) throw Error("billing-disabled");
  for (const key of ["clientId", "apiKey", "checksumKey"]) {
    if (typeof config[key] !== "string" || !config[key].trim()) throw Error("billing-unconfigured");
  }
}

// The payment-requests signature is deliberately NOT the payout signature.
// Accept flat webhook values; the documented response may include arrays of sorted records.
function sortRecord(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw Error("invalid-record");
  return Object.fromEntries(Object.keys(value).sort().map(k => [k, value[k]]));
}
export function canonical(data) {
  return Object.entries(sortRecord(data))
    .filter(([,value]) => value !== undefined)
    .map(([key,value]) => {
      if (Array.isArray(value)) value = JSON.stringify(value.map(sortRecord));
      if (value === null || value === "null" || value === "undefined") value = "";
      if (typeof value === "object") throw Error("unsupported-signature-data");
      return key+"="+String(value);
    }).join("&");
}
async function hmacKey(secret) {
  if (typeof secret !== "string" || !secret) throw Error("missing-checksum-key");
  return crypto.subtle.importKey("raw", encoder.encode(secret), {name:"HMAC",hash:"SHA-256"}, false, ["sign","verify"]);
}
export async function signData(data, secret) {
  const bytes = await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(canonical(data)));
  return [...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
export async function verifyData(data, signature, secret) {
  if (typeof signature !== "string" || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  try {
    const bytes = Uint8Array.from(signature.match(/../g), h=>parseInt(h,16));
    return await crypto.subtle.verify("HMAC", await hmacKey(secret), bytes, encoder.encode(canonical(data)));
  } catch { return false; }
}
export async function createPayload(planId, code, secret) {
  if (!validOrder(code)) throw Error("invalid-order-code");
  const { amount, description } = planFor(planId);
  const fields = { amount, orderCode:code, description, returnUrl:RETURN, cancelUrl:RETURN };
  return { ...fields, signature: await signData(fields,secret) };
}
function safeCheckout(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && parsed.hostname === "pay.payos.vn"
      && !parsed.port && !parsed.username && !parsed.password && parsed.pathname.startsWith("/web/");
  } catch { return false; }
}
async function apiRequest(config, method, path, body, request) {
  requireKeys(config);
  const headers = { "x-client-id":config.clientId, "x-api-key":config.apiKey, "Content-Type":"application/json" };
  const response = await request(API+path, {
    method, headers, redirect:"error", signal:AbortSignal.timeout(12000),
    ...(body ? {body:JSON.stringify(body)} : {}),
  });
  if (!response.ok) throw Error("payos-http-error");
  const reply = await response.json();
  if (!reply || reply.code !== "00" || !reply.data || typeof reply.data !== "object") throw Error("payos-rejected");
  return reply.data;
}

// Only call after an authenticated customer deliberately requests a checkout, and the
// application has durably reserved this unique code for that UID and plan.
export async function createCheckout(config, planId, code, request=fetch) {
  requireKeys(config);
  const payload = await createPayload(planId,code,config.checksumKey);
  const result = await apiRequest(config,"POST","",payload,request);
  if (result.orderCode !== code || result.amount !== payload.amount || result.currency !== "VND"
      || result.status !== "PENDING" || typeof result.paymentLinkId !== "string" || !result.paymentLinkId
      || !safeCheckout(result.checkoutUrl)) throw Error("unexpected-checkout-response");
  // Do not return any bank details or raw provider response.
  return { orderCode:code, amount:payload.amount, plan:planId, id:result.paymentLinkId, checkoutUrl:result.checkoutUrl };
}

// Use from the backend only, after finding the owner's stored order. A signed event
// is a notification, not an entitlement. Re-fetch paid status directly with merchant credentials.
export async function verifyWebhook(config, body) {
  requireKeys(config);
  if (!body || !body.data || !await verifyData(body.data,body.signature,config.checksumKey)) return null;
  const d=body.data;
  if (body.success !== true || body.code !== "00" || d.code !== "00" || d.currency !== "VND"
    || !validOrder(d.orderCode) || typeof d.paymentLinkId !== "string" || !d.paymentLinkId
    || !Number.isSafeInteger(d.amount) || d.amount <= 0) return null;
  return { orderCode:d.orderCode, paymentLinkId:d.paymentLinkId };
}

export async function reconcile(config, order, request=fetch) {
  requireKeys(config);
  if (!order || !validOrder(order.orderCode) || typeof order.paymentLinkId !== "string" || !order.paymentLinkId
    || order.amount !== planFor(order.plan).amount) throw Error("invalid-stored-order");
  const data=await apiRequest(config,"GET","/"+encodeURIComponent(order.paymentLinkId),undefined,request);
  // All values come from the authenticated merchant API and the durable order, not user input.
  if (data.id !== order.paymentLinkId || data.orderCode !== order.orderCode || data.amount !== order.amount) throw Error("order-mismatch");
  if (data.status === "PAID") {
    if (data.amountPaid !== order.amount || data.amountRemaining !== 0) throw Error("amount-mismatch");
    return { status:"PAID", orderCode:order.orderCode, plan:order.plan, amount:order.amount };
  }
  if (["PENDING","PROCESSING","CANCELLED","EXPIRED"].includes(data.status)) return {status:data.status,orderCode:order.orderCode};
  throw Error("unknown-payment-status");
}
