const FEATURES=["onboarding","fund","hotel","trip","ai","voice","other"];
export function buildFeedback({feature,rating,outcome,note,consent}){
 if(consent!==true||!FEATURES.includes(feature)||!Number.isInteger(rating)||rating<1||rating>5||!["yes","partial","no"].includes(outcome)||typeof note!=="string"||note.length>1000)throw Error("invalid feedback");
 return {schema:1,feature,rating,outcome,note:note.trim()};
}
export function summarize(reports){
 if(!Array.isArray(reports)||reports.length>10000)throw Error("invalid reports");
 const good=reports.map(r=>buildFeedback({...r,consent:true}));const total=good.length;
 return {reports:total,avgRating:total?good.reduce((s,r)=>s+r.rating,0)/total:null,completionRate:total?good.filter(r=>r.outcome==="yes").length/total:null};
}