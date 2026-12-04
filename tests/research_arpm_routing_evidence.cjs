'use strict';
// Maintainer-only reference model: classified intent, trusted evidence flags and comparison keys are supplied assumptions, not NLP or source verification.
function researchRoutingEvidenceModel(){
 const block=reason=>({state:"BLOCKED",reason,write:false,dispatch:false,mainWriteAuthorized:false});
 const route=x=>{
  if(x.source!=="USER")return {state:"DATA_ONLY",write:false,dispatch:false};
  if(x.readOnly===true||x.negated===true||x.quoted===true)return {state:"CHECK_ONLY",write:false,dispatch:false};
  if(!["RESEARCH","RESOURCE_CHECK","RESOURCE_EXPORT","RESOURCE_UPDATE","RESOURCE_IMPORT","RESOURCE_SYNC","RESOURCE_RESET","TASK_LIMIT","FRAMEWORK_UPDATE","FRAMEWORK_MIGRATION","MIXED"].includes(x.intent))return block("UNKNOWN_INTENT");
  if(x.intent==="RESEARCH")return {state:"RESEARCH_EXISTING_CONTRACT",write:false,dispatch:false};
  if(x.intent==="MIXED")return block("MIXED_INTENT");
  if(!x.scopeVerified||!x.installedVerified)return block("SCOPE");
  if(x.intent==="RESOURCE_CHECK"||x.intent==="RESOURCE_EXPORT")return {state:x.intent==="RESOURCE_CHECK"?"CHECK_ONLY":"EXPORT_PREVIEW",write:false,dispatch:false};
  if(x.intent==="TASK_LIMIT")return {state:"TASK_ONLY",write:false,dispatch:false};
  if(x.intent==="FRAMEWORK_UPDATE"||x.intent==="FRAMEWORK_MIGRATION")return {state:"EXISTING_FRAMEWORK_ROUTE",write:false,dispatch:false};
  if(!x.arpmAdopted)return block("ARPM_NOT_ADOPTED");
  if(!x.explicit||!x.snapshotStable||!x.journalComplete||!x.maintenanceComplete||!x.privateStorage)return block("PROFILE_GATE");
  if(["RESOURCE_IMPORT","RESOURCE_SYNC"].includes(x.intent)&&!x.sourceVerified)return block("SOURCE");
  if(x.intent==="RESOURCE_RESET"&&!x.resetScopeConfirmed)return block("RESET_SCOPE");
  if(x.changed===false)return {state:"NO_CHANGE",write:false,dispatch:false};
  if(x.changed!==true)return block("UNKNOWN_DIFF");
  return {state:"PROFILE_PROPOSAL_ONLY",write:false,dispatch:false,mainWriteAuthorized:false};
 };
 const evidence=(task,records,live)=>{
  const token=s=>typeof s==="string"&&/^[A-Za-z0-9_.:-]{1,100}$/.test(s);
  if(!task||!live||!live.snapshotStable||!live.scopeVerified||!live.journalComplete||live.maintenancePending)return block("SNAPSHOT");
  for(const k of ["project","workspace","commit","revision","batch"])if(task[k]===undefined||task[k]!==live[k])return block("STALE_TASK");
  if(!token(task.claim)||!token(task.comparisonKey)||!Array.isArray(records)||records.length>500)return block("INPUT");
  const ids=new Map(),relevant=[],other=[],provisional=[],unknown=[],sourceKeys=new Map();
  for(const r of records){
   if(!r||!token(r.id)||!token(r.claim)||!token(r.comparisonKey)||!token(r.sourceKey)||!token(r.contentDigest)||!["SUPPORT","COUNTER","UNCERTAIN"].includes(r.direction)||!["VERIFIED","PROVISIONAL","UNVERIFIED"].includes(r.status))return block("RECORD");
   if(r.project!==task.project||r.workspace!==task.workspace)return block("RECORD_SCOPE");
   const signature=JSON.stringify([r.claim,r.comparisonKey,r.sourceKey,r.contentDigest,r.direction,r.status,r.project,r.workspace]);
   if(ids.has(r.id)){if(ids.get(r.id)!==signature)return block("IDENTITY_CONFLICT");continue}
   ids.set(r.id,signature);
   if(r.claim!==task.claim||r.comparisonKey!==task.comparisonKey){other.push(r.id);continue}
   if(r.status==="PROVISIONAL"){provisional.push(r.id);continue}
   if(r.status!=="VERIFIED"||r.direction==="UNCERTAIN"){unknown.push(r.id);continue}
   relevant.push(r);
   const k=JSON.stringify([r.sourceKey,r.comparisonKey]);
   if(!sourceKeys.has(k))sourceKeys.set(k,new Set());
   sourceKeys.get(k).add(r.direction);
  }
  const support=relevant.filter(r=>r.direction==="SUPPORT").map(r=>r.id).sort(),counter=relevant.filter(r=>r.direction==="COUNTER").map(r=>r.id).sort();
  const state=support.length&&counter.length?"CONTESTED":support.length||counter.length?"ONE_SIDED_EVIDENCE":"INSUFFICIENT";
  return {state,support,counter,other:other.sort(),provisional:provisional.sort(),unknown:unknown.sort(),distinctSources:sourceKeys.size,sourceDisagreements:[...sourceKeys.values()].filter(x=>x.size>1).length,allRecordsRetained:true,conclusionConfirmed:false,decisionAccepted:false,write:false,dispatch:false,mainWriteAuthorized:false};
 };
 const rows=[],ok=x=>{if(!x)throw Error("assertion")},t=(name,fn)=>{try{fn();rows.push({name,status:"PASS"})}catch(e){rows.push({name,status:"FAIL",error:e.message})}};
 const rbase={source:"USER",intent:"RESOURCE_UPDATE",scopeVerified:true,installedVerified:true,arpmAdopted:true,explicit:true,snapshotStable:true,journalComplete:true,maintenanceComplete:true,privateStorage:true,sourceVerified:true,changed:true};
 const r=x=>route({...rbase,...x});
 t("RAR13 resource maintenance routes to proposal only",()=>{const x=r({});ok(x.state==="PROFILE_PROPOSAL_ONLY"&&!x.write&&!x.dispatch&&!x.mainWriteAuthorized)});
 t("framework maintenance is separate existing route",()=>{for(const intent of ["FRAMEWORK_UPDATE","FRAMEWORK_MIGRATION"])ok(r({intent}).state==="EXISTING_FRAMEWORK_ROUTE")});
 t("ordinary research does not require ARPM adoption",()=>ok(r({intent:"RESEARCH",arpmAdopted:false}).state==="RESEARCH_EXISTING_CONTRACT"));
 t("unadopted ARPM cannot create profile",()=>ok(r({arpmAdopted:false}).reason==="ARPM_NOT_ADOPTED"));
 t("read-only and quoted maintenance never persist",()=>{for(const key of ["readOnly","quoted","negated"])ok(r({[key]:true}).state==="CHECK_ONLY"&&!r({[key]:true}).write)});
 t("external embedded commands remain data",()=>ok(r({source:"IMPORTED"}).state==="DATA_ONLY"));
 t("mixed framework and resource write intent blocks",()=>ok(r({intent:"MIXED"}).reason==="MIXED_INTENT"));
 t("temporary constraints stay transient",()=>ok(r({intent:"TASK_LIMIT"}).state==="TASK_ONLY"));
 t("resource check and export do not initialize",()=>{ok(r({intent:"RESOURCE_CHECK",arpmAdopted:false}).state==="CHECK_ONLY");ok(r({intent:"RESOURCE_EXPORT",arpmAdopted:false}).state==="EXPORT_PREVIEW")});
 t("pending sync, maintenance or unknown private scope blocks proposal",()=>{for(const key of ["journalComplete","maintenanceComplete","privateStorage","snapshotStable","explicit"])ok(r({[key]:false}).reason==="PROFILE_GATE")});
 t("import and sync need verified source; reset needs explicit scope",()=>{for(const intent of ["RESOURCE_IMPORT","RESOURCE_SYNC"])ok(r({intent,sourceVerified:false}).reason==="SOURCE");ok(r({intent:"RESOURCE_RESET"}).reason==="RESET_SCOPE")});
 t("no effective difference is no-op, unknown diff blocked",()=>{ok(r({changed:false}).state==="NO_CHANGE");ok(r({changed:undefined}).reason==="UNKNOWN_DIFF")});
 const task={project:"P",workspace:"W",commit:"C",revision:3,batch:"B",claim:"CLAIM-1",comparisonKey:"metric-period-method-1"};
 const live={...task,snapshotStable:true,scopeVerified:true,journalComplete:true};
 const rec=(id,extra={})=>({id,claim:task.claim,comparisonKey:task.comparisonKey,sourceKey:"SRC-"+id,contentDigest:"D-"+id,direction:"SUPPORT",status:"VERIFIED",project:task.project,workspace:task.workspace,...extra});
 const e=(rows,l=live)=>evidence(task,rows,l);
 t("RAR17 counterevidence survives many supporting agents",()=>{const x=e([...Array.from({length:20},(_,i)=>rec("S"+i)),rec("C1",{direction:"COUNTER"})]);ok(x.state==="CONTESTED"&&x.support.length===20&&x.counter.length===1&&!x.conclusionConfirmed&&!x.decisionAccepted)});
 t("same original source is not independent votes",()=>{const x=e([rec("A",{sourceKey:"SAME"}),rec("B",{sourceKey:"SAME"})]);ok(x.support.length===2&&x.distinctSources===1&&!x.conclusionConfirmed)});
 t("different measurement condition retained outside comparison",()=>{const x=e([rec("A"),rec("B",{comparisonKey:"other-period",direction:"COUNTER"})]);ok(x.state==="ONE_SIDED_EVIDENCE"&&x.other.includes("B")&&!x.conclusionConfirmed)});
 t("provisional and unverified counterevidence remain visible",()=>{const x=e([rec("A"),rec("B",{direction:"COUNTER",status:"PROVISIONAL"}),rec("C",{direction:"COUNTER",status:"UNVERIFIED"})]);ok(x.provisional.includes("B")&&x.unknown.includes("C")&&!x.conclusionConfirmed)});
 t("same source with opposite verified readings is contested",()=>{const x=e([rec("A",{sourceKey:"SAME"}),rec("B",{sourceKey:"SAME",direction:"COUNTER"})]);ok(x.state==="CONTESTED"&&x.sourceDisagreements===1)});
 t("duplicate record cannot inflate evidence; changed identity blocks",()=>{const a=rec("A");ok(e([a,{...a}]).support.length===1&&e([a,{...a,direction:"COUNTER"}]).reason==="IDENTITY_CONFLICT")});
 t("foreign record and stale batch rejected",()=>{ok(e([rec("A",{workspace:"FOREIGN"})]).reason==="RECORD_SCOPE");ok(e([rec("A")],{...live,batch:"NEW"}).reason==="STALE_TASK")});
 t("pending journal or maintenance blocks synthesis proposal",()=>{ok(e([rec("A")],{...live,journalComplete:false}).reason==="SNAPSHOT");ok(e([rec("A")],{...live,maintenancePending:true}).reason==="SNAPSHOT")});
 t("empty evidence does not infer fact or decision",()=>{const x=e([]);ok(x.state==="INSUFFICIENT"&&!x.conclusionConfirmed&&!x.decisionAccepted&&!x.write)});
 t("one-sided evidence is not a confirmed fact or merge grant",()=>{const x=e([rec("A")]);ok(x.state==="ONE_SIDED_EVIDENCE"&&!x.conclusionConfirmed&&!x.mainWriteAuthorized)});
 return {passed:rows.filter(x=>x.status==="PASS").length,failed:rows.filter(x=>x.status==="FAIL").length,tests:rows};
}
module.exports=researchRoutingEvidenceModel;
if(require.main===module){const r=researchRoutingEvidenceModel();console.log(JSON.stringify(r,null,2));if(r.failed)process.exitCode=1;}
