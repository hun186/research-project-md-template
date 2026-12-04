'use strict';
// Offline maintainer utility. No network, GD adapter, authorization or execution of AI sessions.
function acceptanceMatrix(){
 const requireOK=(ok,code)=>{if(!ok)throw Error(code)};
 const label=v=>typeof v==="string"&&/^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$/.test(v);
 const sha=v=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
 const commit=v=>typeof v==="string"&&/^[a-f0-9]{40}$/.test(v);
 const layers=["L1","L2","L3","L4","L5"];
 const status=["PASS","FAIL","UNVERIFIED","BLOCKED","NOT_APPLICABLE"];
 const canonical=v=>JSON.stringify((function sort(x){return Array.isArray(x)?x.map(sort):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sort(x[k])])):x})(v));
 function build(input,digest){
  requireOK(input&&label(input.workspaceAlias)&&commit(input.baselineCommit)&&commit(input.candidateCommit)&&sha(input.baselineInventoryDigest)&&sha(input.candidateInventoryDigest)&&label(input.specVersion),"BINDING");
  requireOK(input.inventoryComplete===true&&Array.isArray(input.obligations)&&input.obligations.length>0&&input.obligations.length<=500,"INVENTORY");
  requireOK(Array.isArray(input.platforms)&&input.platforms.length>0&&input.platforms.length<=10&&input.platforms.every(label)&&new Set(input.platforms).size===input.platforms.length,"PLATFORMS");
  const ids=new Set(),cases=[];
  for(const o of input.obligations){
   requireOK(o&&label(o.id)&&!ids.has(o.id)&&Array.isArray(o.layers)&&o.layers.length&&o.layers.every(l=>layers.includes(l))&&new Set(o.layers).size===o.layers.length&&typeof o.required==="boolean","OBLIGATION");
   requireOK(o.required||typeof o.rationale==="string"&&o.rationale.trim().length>0,"OPTIONAL_REASON");
   ids.add(o.id);
   for(const layer of o.layers){
    const platforms=["L3","L4","L5"].includes(layer)?[...input.platforms].sort():["static"];
    for(const platform of platforms)cases.push({id:[o.id,layer,platform].join(":"),obligation:o.id,layer,platform,required:o.required,minimumRuns:layer==="L5"?3:1});
   }
  }
  requireOK(layers.every(l=>cases.some(c=>c.layer===l&&c.required)),"LAYER_COVERAGE");
  requireOK(cases.length<=10000,"CASE_LIMIT");
  cases.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  const binding={workspaceAlias:input.workspaceAlias,baselineCommit:input.baselineCommit,candidateCommit:input.candidateCommit,baselineInventoryDigest:input.baselineInventoryDigest,candidateInventoryDigest:input.candidateInventoryDigest,specVersion:input.specVersion,platforms:[...input.platforms].sort()};
  const matrix={format:"research-acceptance-matrix-v1",binding,cases};
  return {...matrix,digest:digest(canonical(matrix))};
 }
 function summarize(input,matrix,results,digest){
  const expected=build(input,digest);
  requireOK(canonical(matrix)===canonical(expected),"MATRIX_CHANGED");
  requireOK(Array.isArray(results)&&results.length<=matrix.cases.length,"RESULT_COUNT");
  const by=new Map(),known=new Map(matrix.cases.map(c=>[c.id,c]));
  for(const r of results){
   requireOK(r&&known.has(r.id)&&!by.has(r.id)&&r.matrixDigest===matrix.digest&&status.includes(r.status),"RESULT_BINDING");
   const c=known.get(r.id);
   requireOK(!(c.required&&r.status==="NOT_APPLICABLE"),"REQUIRED_NA");
   if(r.status==="NOT_APPLICABLE")requireOK(typeof r.reason==="string"&&r.reason.trim().length>0,"NA_REASON");
   if(r.status==="PASS"){
    requireOK(Array.isArray(r.baseline)&&Array.isArray(r.candidate)&&r.baseline.length>=c.minimumRuns&&r.candidate.length>=c.minimumRuns&&r.baseline.length<=30&&r.candidate.length<=30,"RUN_COUNT");
    const runs=[...r.baseline,...r.candidate];
    requireOK(runs.every(x=>x&&label(x.runAlias)&&sha(x.evidenceDigest)&&x.outcome==="PASS")&&new Set(runs.map(x=>x.runAlias)).size===runs.length,"RUN_EVIDENCE");
    if(["L3","L4","L5"].includes(c.layer))requireOK(runs.every(x=>x.runtime===true&&x.platform===c.platform&&x.independentSession===true),"RUNTIME_REQUIRED");
   }
   by.set(r.id,{status:r.status,reason:typeof r.reason==="string"?r.reason:null});
  }
  const coverage=layers.map(layer=>{
   const required=matrix.cases.filter(c=>c.layer===layer&&c.required);
   const counts={PASS:0,FAIL:0,UNVERIFIED:0,BLOCKED:0};
   for(const c of required)counts[by.get(c.id)?.status??"UNVERIFIED"]++;
   return {layer,required:required.length,...counts};
  });
  const optionalResults=matrix.cases.filter(c=>!c.required).map(c=>({id:c.id,layer:c.layer,platform:c.platform,reported:by.has(c.id),status:by.get(c.id)?.status??"UNVERIFIED",reason:by.get(c.id)?.reason??null}));
  const complete=coverage.every(x=>x.PASS===x.required);
  return {format:"research-acceptance-coverage-v1",matrixDigest:matrix.digest,coverage,optionalResults,status:complete?"EVIDENCE_REVIEW_REQUIRED":"BLOCKED_OR_UNVERIFIED",cutoverAuthorized:false,limitation:"Structural coverage only. Evidence authenticity, inventory completeness, semantics, independent execution, actual GD state and L6 approval must be verified separately."};
 }
 return {build,summarize};
}
module.exports=acceptanceMatrix();
