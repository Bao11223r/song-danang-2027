const {onCall, HttpsError} = require("firebase-functions/v2/https");
const {initializeApp} = require("firebase-admin/app");
const {getFirestore, FieldValue} = require("firebase-admin/firestore");
const {validate} = require("./ledger");
initializeApp();
const db = getFirestore();
const callable = handler => onCall({region:"asia-southeast1",maxInstances:3}, async req => {
  if (!req.auth) throw new HttpsError("unauthenticated","Sign in");
  const {uid,token} = req.auth;
  const group = typeof token.group === "string" && /^[a-zA-Z0-9_-]{1,60}$/.test(token.group) ? token.group : null;
  return handler(req.data,uid,group,token.admin === true);
});

exports.saveMember = callable(async (input,uid,group,admin) => {
  const ref = db.collection("members").doc(uid);
  const summary = db.collection("progress").doc(uid);
  return db.runTransaction(async tx => {
    const snap = await tx.get(ref);
    const rev = snap.exists ? snap.data().revision : 0;
    if (input.revision !== rev+1) throw new HttpsError("aborted","Reload");
    if (input.remove === true) {
      tx.delete(ref);
      tx.delete(summary);
      tx.create(ref.collection("audit").doc(),{action:"delete",at:FieldValue.serverTimestamp()});
      return {removed:true};
    }
    let member, stats;
    try {
      if (typeof input.rec !== "string" || Buffer.byteLength(input.rec)>700000) throw Error();
      const data = JSON.parse(input.rec);
      member = data.member;
      if (!admin && data.imported) throw Error();
      stats = validate(snap.exists ? JSON.parse(snap.data().rec).member : null, member);
    } catch { throw new HttpsError("invalid-argument","Invalid member update"); }
    const {change,paid,spent,fund,remaining} = stats;
    if (change) tx.create(ref.collection("audit").doc(),{...change,revision:rev+1,at:FieldValue.serverTimestamp()});
    tx.set(ref,{rec:input.rec,revision:rev+1,paid,spent,fund,remaining});
    if (group && fund && member.share) {
      tx.set(summary,{group,fund,paid:Math.min(paid,fund),vote:member.vote||null});
    } else tx.delete(summary);
    return {paid,spent,fund,remaining};
  });
});

exports.groupProgress = callable(async (_,uid,group) => {
  if (!group) throw new HttpsError("permission-denied","No group");
  const rows = await db.collection("progress").where("group","==",group).get();
  const settings = await db.collection("tripGroups").doc(group).get();
  const result = {size:settings.get("size") ?? null,count:rows.size,fund:0,paid:0,votes:{}};
  for (const doc of rows.docs) {
    const {fund,paid,vote} = doc.data();
    result.fund += fund;
    result.paid += paid;
    if (vote) result.votes[vote] = (result.votes[vote]||0)+1;
  }
  return result;
});

exports.setGroupSize = callable(async (input,uid,group,admin) => {
  if (!admin || !group) throw new HttpsError("permission-denied","Group leader required");
  const size=input?.size;
  if (!Number.isSafeInteger(size) || size<1)
    throw new HttpsError("invalid-argument","Expected a positive integer");
  const ref=db.collection("tripGroups").doc(group);
  await db.runTransaction(async tx=>{
    const current=await tx.get(ref);
    if ((current.get("size") ?? null)!==input.previous)
      throw new HttpsError("aborted","Group size has changed");
    tx.set(ref,{size,updatedBy:uid,updatedAt:FieldValue.serverTimestamp()},{merge:true});
  });
  return {size};
});
