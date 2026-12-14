'use strict';
const {sha,inspect}=require('./handoff_packet.cjs');
const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const fail=(ok,code)=>{if(!ok)throw Error(code)};
const hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const alias=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,95}$/.test(s);
const driveId=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{10,160}$/.test(s);
const keys=['reads','mutations','uploadedBytes','paidCalls'];
const counts=o=>exact(o,keys)&&keys.every(k=>Number.isSafeInteger(o[k])&&o[k]>=0);
const roles=['workspace','sources','outputRoot','adoption'];
const limits=()=>({authorityGranted:false,actualEvidenceVerified:false,independenceVerified:false,releaseAuthorized:false});
// Deliberately not a dispatcher: private evaluator packet stays with the coordinator.
// Only independently reviewed task-only bytes may be supplied as the second input.
// No raw packet fields, oracle, receipt ids, prior findings or results are projected.
function projectTask(packet,pins,taskBytes,expectedTaskSha256,asOf){
  const checked=inspect(packet,pins,asOf);
  fail(Buffer.isBuffer(taskBytes)&&taskBytes.length>0&&taskBytes.length<=16384&&hex(expectedTaskSha256),'TASK_PIN_REQUIRED');
  fail(sha(taskBytes)===expectedTaskSha256,'TASK_PIN_MISMATCH');
  let t;
  try{t=JSON.parse(taskBytes.toString('utf8'))}catch{throw Error('INVALID_TASK_JSON')}
  fail(Buffer.from(JSON.stringify(t),'utf8').equals(taskBytes),'NONCANONICAL_TASK');
  fail(exact(t,['schema','scopeId','candidate','checkpointSha256','taskId','taskText','locators','budget','reserve'])&&t.schema==='RARM-TASK-INPUT-1'&&alias(t.taskId)&&typeof t.taskText==='string'&&Buffer.byteLength(t.taskText,'utf8')<=8192&&t.taskText.trim().length>0&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(t.taskText)&&exact(t.locators,roles)&&roles.every(k=>driveId(t.locators[k]))&&new Set(roles.map(k=>t.locators[k])).size===roles.length&&counts(t.budget)&&counts(t.reserve),'INVALID_TASK');
  const {scope}=JSON.parse(packet.toString('utf8'));
  fail(t.scopeId===scope.scopeId&&t.candidate===scope.candidate&&t.checkpointSha256===pins.packetSha256,'TASK_BINDING_MISMATCH');
  // This projection is limited to a follow-on isolated research task; no first-phase
  // issuance, external fee, evaluator access, policy change or scope extension.
  fail(t.budget.paidCalls===0&&t.reserve.paidCalls===0,'PAID_CALLS_NOT_ALLOWED');
  if(checked.status!=='BYTES_MATCH')return {status:'BLOCKED',reason:'CHECKPOINT_NOT_READY',task:null,...limits()};
  if(keys.some(k=>t.budget[k]>checked.ledger.remaining[k]||t.reserve[k]>checked.ledger.remaining[k]-t.budget[k]))return {status:'BLOCKED',reason:'INSUFFICIENT_RESOURCES',task:null,...limits()};
  // Build by allowlist, never spread a parsed packet/task or copy diagnostics.
  const task={schema:'RARM-TASK-HANDOFF-1',taskId:t.taskId,taskText:t.taskText,candidate:scope.candidate,expiresAt:scope.expiresAt,locators:Object.fromEntries(roles.map(k=>[k,t.locators[k]])),budget:Object.fromEntries(keys.map(k=>[k,t.budget[k]])),cumulativeUsed:Object.fromEntries(keys.map(k=>[k,checked.ledger.total[k]])),mode:'TEST_ONLY',mergeMode:'SUBMIT_ONLY',requiresCurrentDirectAuthorization:true};
  return {status:'TASK_HANDOFF_DRAFT',task,...limits()};
}
module.exports={projectTask};
