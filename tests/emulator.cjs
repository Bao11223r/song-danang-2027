// Local demo project only. Run after starting the Firebase emulators.
const assert=require("node:assert/strict");
const auth="http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:";
assert.equal(process.env.FIRESTORE_EMULATOR_HOST,"127.0.0.1:8080");
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST,"127.0.0.1:9099");
assert.equal(process.env.GCLOUD_PROJECT,"demo-song");
const {saveMember,groupProgress,setGroupSize}=require("../functions");
const docs="http://127.0.0.1:8080/v1/projects/demo-song/databases/(default)/documents/";
const headers=user=>({"Content-Type":"application/json",...(user?{Authorization:"Bearer "+user.idToken}:{})});
const post=(url,body,user)=>fetch(url,{method:"POST",headers:headers(user),body:JSON.stringify(body)});
const signup=async()=> {
  const response=await post(auth+"signUp?key=demo",{email:crypto.randomUUID()+"@example.test",password:crypto.randomUUID(),returnSecureToken:true});
  assert.equal(response.status,200);
  return response.json();
};
(async()=>{
  const a=await signup(),b=await signup();
  const url=docs+"members/"+a.localId;
  const member={createdAt:new Date().toISOString(),profile:{room:2,stay:"budget",gear:"none",onboarded:true},plan:{},contributions:[]};
  // Run handlers directly, with an injected callable context, against the emulator.
  const context={uid:a.localId,token:{}};
  const save=revision=>saveMember.run({auth:context,data:{revision,rec:JSON.stringify({member})}});
  await assert.rejects(saveMember.run({data:{}}),{code:"unauthenticated"});
  await save(1);
  await assert.rejects(save(1),{code:"aborted"});
  member.contributions.push({date:member.createdAt,amount:300000});
  assert.equal((await save(2)).paid,300000);
  member.role="admin";
  await assert.rejects(save(3),{code:"invalid-argument"});
  delete member.role;
  await assert.rejects(groupProgress.run({auth:context}),{code:"permission-denied"});
  context.token.group=a.localId;
  const setSize=(size,previous=null)=>setGroupSize.run({auth:context,data:{size,previous,group:b.localId}});
  assert.equal((await groupProgress.run({auth:context})).size,null);
  await assert.rejects(setSize(7),{code:"permission-denied"});
  context.token.admin=true;
  for (const n of [0,-1,1.5,"7",null]) await assert.rejects(setSize(n),{code:"invalid-argument"});
  await setSize(7);
  await assert.rejects(setSize(8),{code:"aborted"});
  await setSize(9,7);
  delete context.token.admin;
  assert.equal((await groupProgress.run({auth:context})).size,9);
  assert.equal((await groupProgress.run({auth:{uid:b.localId,token:{group:b.localId}}})).size,null);
  member.vote="mykhe";
  member.share=true;
  await save(3);
  const summary=await groupProgress.run({auth:context});
  assert.equal(summary.paid,300000);
  assert.equal(summary.votes.mykhe,1);
  assert.equal((await groupProgress.run({auth:{uid:b.localId,token:{group:b.localId}}})).count,0);
  member.share=false;
  await save(4);
  assert.equal((await groupProgress.run({auth:context})).count,0);
  for (const [user,status] of [[a,200],[b,403],[null,403]]) {
    assert.equal((await fetch(url,{headers:headers(user)})).status,status);
    assert.equal((await fetch(docs+"members",{headers:headers(user)})).status,403);
    assert.equal((await fetch(url,{method:"DELETE",headers:headers(user)})).status,403);
    assert.equal((await fetch(url+"/audit",{headers:headers(user)})).status,403);
  }
  console.log("Auth, callable functions and Firestore rules passed");
})();
