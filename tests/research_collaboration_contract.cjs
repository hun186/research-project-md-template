'use strict';
// Test-only structured decisions. No live agent, GD, dispatcher, lock or quota enforcement.
const assert=require('node:assert/strict'),{createHash}=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const sha=s=>createHash('sha256').update(s,'utf8').digest('hex');
let checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++};
function plan(x){
 if(x.intent==='inspect'||x.intent==='plan'||x.intent==='quoted'||x.intent==='negated')return 'PLAN_ONLY';
 if(!x.needed)return 'SINGLE';
 if(x.intent!=='execute'||!x.authorization||!x.channel)return 'HANDOFF_DRAFT';
 if(!x.bound||!x.scope||!x.resource||!x.receiver||!x.snapshot||!x.trustedPin||!x.completeRelevantScan||!x.dependenciesVerified)return 'BLOCKED';
 if(typeof x.spec!=='string'||!(/^[0-9a-f]{64}$/).test(x.expectedDigest??'')||sha(x.spec)!==x.expectedDigest)return 'BLOCKED';
 if(!x.budget||!x.attempt||!x.maxAttempts||!Number.isSafeInteger(x.attempt)||!Number.isSafeInteger(x.maxAttempts)||x.attempt<1||x.maxAttempts<1||x.attempt>x.maxAttempts)return 'BLOCKED';
 if(x.knownResult==='matching')return 'REUSE_EXISTING';
 if(x.knownResult!=='absent'||(x.attempt>1&&!x.priorStopped))return 'WAIT_RECONCILE';
 return 'ELIGIBLE_NOT_DISPATCHED';
}
const spec='synthetic task: verify public source';
const base={intent:'execute',needed:true,authorization:true,channel:true,bound:true,scope:true,resource:true,receiver:true,snapshot:true,trustedPin:true,completeRelevantScan:true,dependenciesVerified:true,spec,expectedDigest:sha(spec),budget:true,attempt:1,maxAttempts:2,knownResult:'absent'};
eq(plan(base),'ELIGIBLE_NOT_DISPATCHED');
eq(plan({...base,needed:false}),'SINGLE');
for(const intent of ['inspect','plan','quoted','negated'])eq(plan({...base,intent}),'PLAN_ONLY');
for(const k of ['authorization','channel'])eq(plan({...base,[k]:false}),'HANDOFF_DRAFT');
eq(plan({...base,intent:'resume'}),'HANDOFF_DRAFT');
for(const k of ['bound','scope','resource','receiver','snapshot','trustedPin','completeRelevantScan','dependenciesVerified','budget'])eq(plan({...base,[k]:false}),'BLOCKED');
eq(plan({...base,spec:spec+' '}),'BLOCKED');
eq(plan({...base,expectedDigest:sha('other')}),'BLOCKED');
eq(plan({...base,knownResult:'matching'}),'REUSE_EXISTING');
for(const knownResult of ['unknown','conflict',undefined])eq(plan({...base,knownResult}),'WAIT_RECONCILE');
eq(plan({...base,attempt:2}),'WAIT_RECONCILE');
eq(plan({...base,attempt:2,priorStopped:true}),'ELIGIBLE_NOT_DISPATCHED');
eq(plan({...base,attempt:3,priorStopped:true}),'BLOCKED');
eq(plan({...base,attempt:-1}),'BLOCKED');
function budget(limits,used,reservations,extra){
 const dims=Object.keys(limits);
 if(!dims.length||!Array.isArray(reservations)||!used||!extra)return 'UNKNOWN';
 for(const d of dims){
  const vals=[limits[d],used[d],extra[d],...reservations.map(x=>x?.[d])];
  if(vals.some(v=>!Number.isFinite(v)||v<0))return 'UNKNOWN';
  if(vals.slice(1).reduce((a,b)=>a+b,0)>vals[0])return 'LIMIT_REACHED';
 }
 return 'WITHIN_LIMIT';
}
const lim={sources:10,calls:4,cost:20},used={sources:3,calls:1,cost:2},reserve=[{sources:4,calls:1,cost:8}],extra={sources:3,calls:2,cost:10};
eq(budget(lim,used,reserve,extra),'WITHIN_LIMIT');
for(const [d,v] of [['sources',4],['calls',3],['cost',11]])eq(budget(lim,used,reserve,{...extra,[d]:v}),'LIMIT_REACHED');
eq(budget(lim,used,[{...reserve[0],cost:undefined}],extra),'UNKNOWN');
eq(budget(lim,used,reserve,{...extra,cost:-1}),'UNKNOWN');
eq(budget({},used,reserve,extra),'UNKNOWN');
function key(fields){
 if(fields.length!==9||fields.some(v=>typeof v!=='string'||!v))return null;
 return sha(JSON.stringify(fields));
}
const k=['project/workspace','task',sha(spec),'r1/b1','review','1','1','result','private'];
eq(key(k),key([...k]));assert.notEqual(key(k),key(k.map((v,i)=>i===6?'2':v)));checks++;
assert.notEqual(key(k.map((v,i)=>i===0?'a:b':i===1?'c':v)),key(k.map((v,i)=>i===0?'a':i===1?'b:c':v)));checks++;
eq(key(k.slice(1)),null);
function observed(x){
 if(!x.snapshot)return 'STALE';
 if(x.reviewed&&x.result&&x.specMatches&&x.evidenceReadback)return 'REVIEWED';
 if(x.result&&x.specMatches)return 'RESULT_RECEIVED';
 if(x.ack&&x.specMatches)return 'ACKNOWLEDGED';
 if(x.deliveryReceipt&&x.specMatches)return 'DISPATCHED';
 return 'PLANNED';
}
eq(observed({snapshot:true,packetCreated:true}),'PLANNED');
eq(observed({snapshot:true,deliveryReceipt:true,specMatches:true}),'DISPATCHED');
eq(observed({snapshot:true,ack:true,specMatches:true}),'ACKNOWLEDGED');
eq(observed({snapshot:true,result:true,specMatches:true,reviewed:true}),'RESULT_RECEIVED');
eq(observed({snapshot:true,result:true,specMatches:true,reviewed:true,evidenceReadback:true}),'REVIEWED');
eq(observed({snapshot:false,result:true,specMatches:true}),'STALE');
function review(x){
 return {independent:!!(x.separateSession&&x.contextBlind&&x.identityVerified),distinctSources:new Set(x.originIds??[]).size,conflict:x.contradiction?'PRESERVE_BOTH':'NONE_OBSERVED',main:x.mergeAuthorized&&x.receiptVerified&&x.journalComplete&&x.mergeGate?'MERGED':'SUBMIT_ONLY'};
}
const rr={separateSession:true,contextBlind:true,identityVerified:true,originIds:['same','same'],contradiction:true};
eq(review(rr),{independent:true,distinctSources:1,conflict:'PRESERVE_BOTH',main:'SUBMIT_ONLY'});
eq(review({...rr,contextBlind:false}).independent,false);
eq(review({...rr,identityVerified:false}).independent,false);
eq(review({...rr,mergeAuthorized:true,receiptVerified:true,journalComplete:false,mergeGate:true}).main,'SUBMIT_ONLY');
eq(review({...rr,mergeAuthorized:true,receiptVerified:true,journalComplete:true,mergeGate:true}).main,'MERGED');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
for(const token of ['RARM-COLLAB-1','HANDOFF_DRAFT','REVIEWED','SUBMIT_ONLY','尚未結清的最大保留量','不可變任務封包','不得因資源不足降級']){assert.ok(read('template/SERVICE.md').includes(token),token);checks++}
for(const token of ['規劃多 AI 研究','執行本專案研究協作','接續指定研究協作任務']){assert.ok(read('template/START.md').includes(token),token);checks++}
console.log(JSON.stringify({assertions:checks,actualGD:false,actualAgent:false,actualDispatch:false,actualBudgetEnforcement:false}));
