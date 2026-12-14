'use strict';
const { sha, build, inspect, saveLocal, readLocal } = require('./handoff_packet.cjs');
const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const fail=(ok,code)=>{if(!ok)throw Error(code)};
const kinds=['task','trace','before','after','result'];
const counters=['reads','mutations','uploadedBytes','paidCalls'];
const alias=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,95}$/.test(s);
const counts=o=>exact(o,counters)&&counters.every(k=>Number.isSafeInteger(o[k])&&o[k]>=0);
function utc(s){
  fail(typeof s==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(s),'INVALID_UTC');
  const t=Date.parse(s);fail(Number.isFinite(t)&&new Date(t).toISOString()===s,'INVALID_UTC');return t;
}
// Offline phase-close only, not a preflight authorization or a tool interceptor.
// Current external pins and prior raw scope must be independently established.
function closePhase(priorBytes,pins,phase,asOf){
  const now=utc(asOf);
  fail(exact(phase,['id','session','stage','role','startedAt','endedAt','delta','unknownEffects','captures'])&&alias(phase.id)&&alias(phase.session)&&alias(phase.stage)&&['executor','evaluator'].includes(phase.role)&&counts(phase.delta)&&typeof phase.unknownEffects==='boolean'&&Array.isArray(phase.captures)&&phase.captures.length<=5,'INVALID_PHASE');
  const start=utc(phase.startedAt),end=utc(phase.endedAt);
  fail(start<=end&&end<=now,'INVALID_PHASE_TIME');
  const prior=inspect(priorBytes,pins,asOf);
  const p=JSON.parse(priorBytes.toString('utf8'));
  fail(!p.receipts.some(r=>r.id===phase.id)&&phase.id!==p.scope.anchorId,'PHASE_ID_REUSED');
  const last=p.receipts.reduce((a,b)=>!a||b.sequence>a.sequence?b:a,null);
  fail(!last||start>=utc(last.observedAt),'PHASE_OVERLAP');
  // Preserve missing evidence, do not synthesize captures. Role is a declared label only.
  const objects=p.objects.map(o=>Buffer.from(o.base64,'base64'));
  const seen=new Set(),evidence=[];
  for(const c of phase.captures){
    fail(exact(c,['kind','bytes'])&&kinds.includes(c.kind)&&!seen.has(c.kind)&&Buffer.isBuffer(c.bytes),'INVALID_CAPTURE');
    seen.add(c.kind);objects.push(c.bytes);evidence.push({kind:c.kind,sha256:sha(c.bytes)});
  }
  const r={schema:'RARM-HANDOFF-RECEIPT-1',scopeId:p.scope.scopeId,candidate:p.scope.candidate,planSha256:p.scope.planSha256,id:phase.id,previous:prior.ledger.latestReceiptId,sequence:prior.ledger.uniqueReceipts+1,session:phase.session,stage:phase.stage,observedAt:phase.endedAt,delta:{...phase.delta},unknownEffects:phase.unknownEffects||start<utc(p.scope.startsAt),evidence};
  // Keep a full ordered chain; do not count identical replays twice.
  const unique=[...new Map(p.receipts.map(x=>[x.id,x])).values()].sort((a,b)=>a.sequence-b.sequence);
  const packet=build(p.scope,[...unique,r],[...new Map(objects.map(b=>[sha(b),b])).values()]);
  const nextPins={packetSha256:packet.packetSha256,scopeSha256:packet.scopeSha256,latestReceiptId:r.id};
  const checked=inspect(packet.bytes,nextPins,asOf);
  const gaps=[...checked.ledger.evidenceGaps];
  // Role and time are checkpoint metadata, not proof of independent identity.
  // Scope-start violation is conservatively recorded as unknown effects.
  return {bytes:packet.bytes,pins:nextPins,phase:{id:r.id,declaredRole:phase.role,startedAt:phase.startedAt,endedAt:phase.endedAt},status:checked.status,summary:{total:checked.ledger.total,remaining:checked.ledger.remaining,findings:checked.ledger.findings,evidenceGaps:gaps,missingRaw:checked.missingRaw},authorityGranted:false,actualEvidenceVerified:false,independenceVerified:false,releaseAuthorized:false};
}
// Caller must separately authorize private local persistence. Never publish pins before readback.
// A successful readback preserves evidence; it does not authorize the next phase.
function persistCheckpoint(root,checkpoint,asOf){
  const result=saveLocal(root,checkpoint.bytes,checkpoint.pins,asOf);
  const verified=readLocal(root,checkpoint.pins,asOf).verified;
  return {status:result.status,pins:checkpoint.pins,evidenceStatus:verified.status,total:verified.ledger.total,remaining:verified.ledger.remaining,authorityGranted:false,actualEvidenceVerified:false,independenceVerified:false,releaseAuthorized:false};
}
module.exports={closePhase,persistCheckpoint};
