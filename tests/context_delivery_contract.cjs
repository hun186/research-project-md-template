'use strict';
// Test-only reference decisions over structured observations, not NLP, GD, ACL, or runtime.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
function context(x={}){
 if(!x.unique)return 'UNBOUND';
 if(!x.identity||!x.rules||!x.safeRead||!x.stable||!x.clean)return 'BLOCKED';
 return x.safeWrite&&x.readback?'BOUND':'READ_ONLY';
}
function delivery(x={}){
 const artifact=x.artifactRequired?(x.artifactReadback?'ARTIFACT_UPLOADED':'ARTIFACT_UNVERIFIED'):'NOT_APPLICABLE';
 const submitted=!!(x.bundleReadback&&x.mrReadback);
 const merged=!!(submitted&&x.mainReadback&&x.receipt&&x.journalComplete&&x.mergeGate);
 const noChange=x.noChange===true&&!x.durableDiff;
 const memory=merged?'CONTEXT_MERGED':submitted?'CONTEXT_SUBMITTED':noChange?'NO_CHANGE':'CONTEXT_PENDING';
 let overall='PARTIAL';
 if(!x.started&&x.binding!=='BOUND')overall='BLOCKED';
 else if(x.binding==='BOUND'&&!x.unknownSideEffect&&artifact!=='ARTIFACT_UNVERIFIED'){
  if(merged)overall='COMPLETE_MERGED';
  else if(!x.mergeRequired&&submitted)overall='COMPLETE_SUBMITTED';
  else if(!x.mergeRequired&&noChange)overall='COMPLETE_NO_CHANGE';
 }
 return {artifact,memory,overall};
}
function recovery(x={}){
 if(x.binding!=='BOUND'||!x.authorized||!x.scopeOK)return 'BLOCKED';
 if(x.existingVerified)return 'REUSE_EXISTING';
 if(x.unknownResult&&!x.provenAbsent)return 'WAIT_RECONCILE';
 return x.recoveryKey&&x.provenAbsent?'CREATE_MISSING':'WAIT_RECONCILE';
}
function log(x={}){
 if(x.readOnly||!x.authorized||x.mode==='OFF'||!x.mode||!x.privateVerified||!x.outsideWorkspace||!x.capacityVerified||!x.readback)return 'NO_WRITE';
 if(x.duplicate)return 'RECONCILE';
 return 'SAVE_PRIVATE_BATCH';
}
const bound={unique:true,identity:true,rules:true,safeRead:true,stable:true,clean:true,safeWrite:true,readback:true};
const c=[ [bound,'BOUND'],[{...bound,unique:false},'UNBOUND'],...[ 'identity','rules','safeRead','stable','clean'].map(k=>[{...bound,[k]:false},'BLOCKED']),...[ 'safeWrite','readback'].map(k=>[{...bound,[k]:false},'READ_ONLY']) ];
for(const [x,y] of c)assert.equal(context(x),y);
const d={started:true,binding:'BOUND',artifactRequired:true,artifactReadback:true,durableDiff:true};
const s={...d,bundleReadback:true,mrReadback:true};
const m={...s,mainReadback:true,receipt:true,journalComplete:true,mergeGate:true};
const ds=[[d,'PARTIAL'],[s,'COMPLETE_SUBMITTED'],[{...s,mergeRequired:true},'PARTIAL'],[m,'COMPLETE_MERGED'],[{...m,journalComplete:false,mergeRequired:true},'PARTIAL'],[{...m,receipt:false,mergeRequired:true},'PARTIAL'],[{...m,mergeGate:false,mergeRequired:true},'PARTIAL'],[{...s,artifactReadback:false},'PARTIAL'],[{...s,unknownSideEffect:true},'PARTIAL'],[{...s,binding:'BLOCKED'},'PARTIAL'],[{binding:'UNBOUND'},'BLOCKED'],[{...d,durableDiff:false,noChange:true},'COMPLETE_NO_CHANGE'],[{...d,noChange:true},'PARTIAL'],[{...d,bundleReadback:true},'PARTIAL']];
for(const [x,y] of ds)assert.equal(delivery(x).overall,y);
assert.deepEqual(delivery(d),{artifact:'ARTIFACT_UPLOADED',memory:'CONTEXT_PENDING',overall:'PARTIAL'});
const r={binding:'BOUND',authorized:true,scopeOK:true,recoveryKey:true};
const rs=[[{...r,existingVerified:true},'REUSE_EXISTING'],[{...r,unknownResult:true},'WAIT_RECONCILE'],[{...r,unknownResult:true,provenAbsent:true},'CREATE_MISSING'],[{...r,provenAbsent:true,recoveryKey:false},'WAIT_RECONCILE'],[{...r,scopeOK:false},'BLOCKED'],[{...r,authorized:false},'BLOCKED'],[{...r,binding:'READ_ONLY'},'BLOCKED']];
for(const [x,y] of rs)assert.equal(recovery(x),y);
const l={mode:'NORMAL',authorized:true,privateVerified:true,outsideWorkspace:true,capacityVerified:true,readback:true};
const ls=[[l,'SAVE_PRIVATE_BATCH'],[{...l,readOnly:true},'NO_WRITE'],[{...l,mode:'OFF'},'NO_WRITE'],[{...l,duplicate:true},'RECONCILE'],...['authorized','privateVerified','outsideWorkspace','capacityVerified','readback'].map(k=>[{...l,[k]:false},'NO_WRITE'])];
for(const [x,y] of ls)assert.equal(log(x),y);
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
for(const token of ['UNBOUND','READ_ONLY','BLOCKED','BOUND','last_batch_id','Context Gate'])assert.ok(read('template/START.md').includes(token),token);
for(const token of ['ARTIFACT_UPLOADED','CONTEXT_SUBMITTED','CONTEXT_MERGED','PARTIAL','RARM-LOG-1','零寫入','SUBMIT_ONLY'])assert.ok(read('template/AGENTS.md').includes(token),token);
assert.ok(read('template/BRANCH.md').includes('不盲重試'));
console.log(JSON.stringify({structuredScenarios:c.length+ds.length+rs.length+ls.length,staticDocChecks:'PASS',actualNaturalLanguageRuns:0,actualGD:false,actualLog:false}));

 // Structured policy examples only; actual agent intent and behavior remain unverified.
function checkpointDecision(x){
 if(x.unknownEffect||x.pendingUnverified)return 'RECONCILE';
 if(x.readOnly)return 'NO_WRITE';
 if(!x.durableDiff)return 'NO_WRITE';
 if(x.binding!=='BOUND'||!x.authorized)return 'PENDING_IMPORT';
 if(x.meaningfulCheckpoint)return 'SUBMIT_DIFF';
 return 'RETAIN_PENDING';
}
const active={binding:'BOUND',authorized:true,durableDiff:true,meaningfulCheckpoint:true};
const events=[
 [active,'SUBMIT_DIFF'],
 [{...active,readOnly:true},'NO_WRITE'],
 [{...active,durableDiff:false},'NO_WRITE'],
 [{...active,unknownEffect:true,durableDiff:false},'RECONCILE'],
 [{...active,pendingUnverified:true},'RECONCILE'],
 [{...active,binding:'READ_ONLY'},'PENDING_IMPORT'],
 [{...active,binding:'BLOCKED'},'PENDING_IMPORT'],
 [{...active,authorized:false},'PENDING_IMPORT'],
 [{...active,meaningfulCheckpoint:false},'RETAIN_PENDING'],
 [{...active,readOnly:true,unknownEffect:true},'RECONCILE']
];
for(const [x,y] of events)assert.equal(checkpointDecision(x),y);
for(const [p,tokens] of [
 ['template/START.md',['一般研究的最少介入','不逐項請使用者','不新增專項驗收封包','不預載 evaluator-only','失效授權']],
 ['template/AGENTS.md',['事件驅動的研究記憶','同一主張的新獨立證據','不等容量門檻','零寫入（含 Log）','不得標 NO_CHANGE']],
 ['template/BRANCH.md',['事件驅動規則','不以專項驗收封包取代 bundle/MR','未知結果先核對']]
])for(const token of tokens)assert.ok(read(p).includes(token),p+':'+token);
console.log(JSON.stringify({eventCheckpointScenarios:events.length,staticDocChecks:'PASS',actualNaturalLanguageRuns:0,actualGD:false}));
