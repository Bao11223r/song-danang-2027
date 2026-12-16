import {test} from "node:test";
import assert from "node:assert/strict";
import {buildFeedback,summarize} from "./feedback.mjs";
test("feedback validates explicit confirmation and excludes extra fields",()=>{const f={feature:"fund",rating:5,outcome:"yes",note:"OK",consent:true,email:"private"};assert.deepEqual(buildFeedback(f),{schema:1,feature:"fund",rating:5,outcome:"yes",note:"OK"});assert.throws(()=>buildFeedback({...f,consent:false}));assert.throws(()=>buildFeedback({...f,rating:6}));});
test("summary distinguishes absence from zero",()=>{assert.deepEqual(summarize([]),{reports:0,avgRating:null,completionRate:null});assert.deepEqual(summarize([{feature:"ai",rating:4,outcome:"yes",note:""},{feature:"fund",rating:2,outcome:"no",note:""}]),{reports:2,avgRating:3,completionRate:.5});});