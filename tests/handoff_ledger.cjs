'use strict';
// Offline diagnostics only: no connector, authority, or actual-evidence attestation.
function reconcile(scope, receipts, asOf) {
  const keys = ['reads','mutations','uploadedBytes','paidCalls'];
  const kinds = ['task','trace','before','after','result'];
  const exact = (o, fields) => o !== null && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length === fields.length && fields.every(k => Object.hasOwn(o,k));
  const require = (ok, code) => { if (!ok) throw new Error(code); };
  const alias = s => typeof s === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]{0,95}$/.test(s);
  const hex = (s,n) => typeof s === 'string' && s.length === n && /^[0-9a-f]+$/.test(s);
  const instant = s => {
    require(typeof s === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(s), 'INVALID_UTC');
    const t = Date.parse(s);
    require(Number.isFinite(t) && new Date(t).toISOString() === s, 'INVALID_UTC');
    return t;
  };
  const counts = o => exact(o,keys) && keys.every(k => Number.isSafeInteger(o[k]) && o[k] >= 0);
  const canonical = o => o === null || typeof o !== 'object' ? JSON.stringify(o) : Array.isArray(o) ? '['+o.map(canonical).join(',')+']' : '{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+canonical(o[k])).join(',')+'}';
  require(exact(scope,['schema','scopeId','candidate','planSha256','startsAt','expiresAt','opening','caps','anchorId']) && scope.schema==='RARM-HANDOFF-SCOPE-1' && alias(scope.scopeId) && alias(scope.anchorId) && hex(scope.candidate,40) && hex(scope.planSha256,64) && counts(scope.opening) && counts(scope.caps),'INVALID_SCOPE');
  const start=instant(scope.startsAt), end=instant(scope.expiresAt), now=instant(asOf);
  require(start<end,'INVALID_WINDOW');
  require(Array.isArray(receipts),'INVALID_RECEIPTS');
  const byId=new Map(), sequence=new Map();
  let duplicates=0;
  for (const r of receipts) {
    require(exact(r,['schema','scopeId','candidate','planSha256','id','previous','sequence','session','stage','observedAt','delta','unknownEffects','evidence']) && r.schema==='RARM-HANDOFF-RECEIPT-1' && alias(r.id) && alias(r.previous) && alias(r.session) && alias(r.stage) && Number.isSafeInteger(r.sequence) && r.sequence>0 && counts(r.delta) && typeof r.unknownEffects==='boolean' && Array.isArray(r.evidence),'INVALID_RECEIPT');
    require(r.scopeId===scope.scopeId && r.candidate===scope.candidate && r.planSha256===scope.planSha256,'SCOPE_MISMATCH');
    require(r.id!==scope.anchorId,'ANCHOR_REUSE');
    instant(r.observedAt);
    const seen=new Set();
    for (const e of r.evidence) {
      require(exact(e,['kind','sha256']) && kinds.includes(e.kind) && hex(e.sha256,64) && !seen.has(e.kind),'INVALID_EVIDENCE');
      seen.add(e.kind);
    }
    if(byId.has(r.id)){
      require(canonical(byId.get(r.id))===canonical(r),'CONFLICTING_REPLAY');
      duplicates++; continue;
    }
    require(!sequence.has(r.sequence),'SEQUENCE_FORK');
    byId.set(r.id,r);sequence.set(r.sequence,r);
  }
  const total={...scope.opening}, findings=[], evidenceGaps=[];
  let previous=scope.anchorId, priorTime=-Infinity;
  const ordered=[...sequence.values()].sort((a,b)=>a.sequence-b.sequence);
  for (let i=0;i<ordered.length;i++) {
    const r=ordered[i], t=instant(r.observedAt);
    require(r.sequence===i+1 && r.previous===previous,'STALE_OR_MISSING_PREDECESSOR');
    require(t>=priorTime,'NON_MONOTONIC_TIME');
    priorTime=t;previous=r.id;
    for (const k of keys) {
      require(Number.isSafeInteger(total[k]+r.delta[k]),'COUNTER_OVERFLOW');
      total[k]+=r.delta[k];
    }
    if (t<start || t>=end) findings.push({code:'OUTSIDE_WINDOW',receipt:r.id});
    if (t>now) findings.push({code:'FUTURE_RECEIPT',receipt:r.id});
    if (r.unknownEffects) findings.push({code:'UNKNOWN_EFFECTS',receipt:r.id});
    const missing=kinds.filter(k=>!r.evidence.some(e=>e.kind===k));
    if(missing.length) evidenceGaps.push({receipt:r.id,missing});
  }
  const remaining=Object.fromEntries(keys.map(k=>[k,scope.caps[k]-total[k]]));
  for(const k of keys) if(remaining[k]<0) findings.push({code:'CAP_EXCEEDED',counter:k});
  if(now<start||now>=end) findings.push({code:'WINDOW_INACTIVE'});
  if(!ordered.length) findings.push({code:'NO_RECEIPTS'});
  return {status:findings.length?'BLOCKED':evidenceGaps.length?'EVIDENCE_INCOMPLETE':'RECONCILED',total,remaining,uniqueReceipts:ordered.length,duplicateReceipts:duplicates,latestReceiptId:previous,findings,evidenceGaps,authorityGranted:false,actualEvidenceVerified:false,independenceVerified:false,releaseAuthorized:false};
}
module.exports={reconcile};
