import test from "node:test";
import assert from "node:assert/strict";
import {checkGroup} from "./group-policy.mjs";
import {PLANS} from "./payos.mjs";
const code="ABC123";
const prefix="projects/song-danang/databases/(default)/documents/groups/"+code+"/members/";
const params=(uid="owner",ownerRequired=true)=>({uid,groupCode:code,token:"test-token",ownerRequired});
const response=(data,status=200)=>new Response(JSON.stringify(data),{status});
function mock(ids,over={}) {
  return async(url,opts)=>{
    const parsed=new URL(url);
    assert.equal(parsed.hostname,"firestore.googleapis.com");
    assert.equal(opts.headers.Authorization,"Bearer test-token");
    if(!parsed.pathname.endsWith("/members")) return response({fields:{ownerUid:{stringValue:"owner"}}});
    assert.equal(parsed.searchParams.get("pageSize"),"5");
    return response({documents:ids.map(id=>({name:prefix+id})),...over});
  };
}
test("four people total, including owner, allowed; five rejected",async()=>{
  assert.equal(PLANS.group.maxMembers,4);
  assert.deepEqual(await checkGroup(params(),mock(["owner","a","b","c"])),{groupCode:code,memberCount:4,maxMembers:4});
  await assert.rejects(checkGroup(params(),mock(["owner","a","b","c","d"])),/group-size-limit/);
  await assert.rejects(checkGroup(params(),mock(["owner","a"],{nextPageToken:"continuation"})),/group-size-limit/);
});
test("only current group owner can create checkout; group access requires current membership",async()=>{
  await assert.rejects(checkGroup(params("a"),mock(["owner","a"])),/group-owner-required/);
  assert.equal((await checkGroup(params("a",false),mock(["owner","a"]))).memberCount,2);
  await assert.rejects(checkGroup(params("outsider",false),mock(["owner","a"])),/group-membership-required/);
  await assert.rejects(checkGroup(params(),mock(["a","b"])),/group-membership-required/);
  await assert.rejects(checkGroup(params(),mock(["owner","a","a"])),/group-membership-required/);
});
test("invalid group path, incomplete results and failed authoritative lookup do not authorize",async()=>{
  let called=0;
  await assert.rejects(checkGroup({...params(),groupCode:"../evil"},async()=>{called++;}),/invalid-group/);
  assert.equal(called,0);
  await assert.rejects(checkGroup(params(),async()=>response({},403)),/group-lookup-failed/);
  await assert.rejects(checkGroup(params(),mock([],{documents:undefined})),/group-size-limit/);
});
