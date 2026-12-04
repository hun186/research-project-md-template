'use strict';
// Synthetic decision model only. No runtime profile, provider call, permission grant, GD adapter or portable-format compatibility claim.
function arpmSandbox(){
 const plain=x=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
 const exact=(x,keys)=>plain(x)&&Object.keys(x).every(k=>keys.includes(k))&&keys.every(k=>Object.hasOwn(x,k));
 const alias=x=>typeof x==="string"&&/^R-[A-Z0-9]{1,16}$/.test(x);
 const kinds=["RESEARCH","FACT_CHECK","ANALYSIS","SYNTHESIS","COUNTEREVIDENCE"];
 const perms=["PUBLIC_ONLY","PRIVATE_LOCAL_ONLY","NO_EXTERNAL_DISPATCH","NO_EXTRA_COST"];
 const uniq=(a,valid,max=50)=>Array.isArray(a)&&a.length<=max&&a.every(valid)&&new Set(a).size===a.length;
 const sorted=a=>[...a].sort();
 const union=(...a)=>sorted(new Set(a.flat()));
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const deny=reason=>({state:"BLOCKED",reason,persist:false,dispatch:false});
 function profile(x){
   if(!exact(x,["format","resources","restrictions"])||x.format!=="ARPM-1-research-candidate"||!uniq(x.restrictions,v=>perms.includes(v),4)||!Array.isArray(x.resources)||x.resources.length>50)return null;
   const ids=new Set(),out=[];
   for(const r of x.resources){
    if(!exact(r,["id","inventory","declaredKinds"])||!alias(r.id)||ids.has(r.id)||!["DECLARED","RETIRED"].includes(r.inventory)||!uniq(r.declaredKinds,v=>kinds.includes(v),5))return null;
    ids.add(r.id);out.push({id:r.id,inventory:r.inventory,declaredKinds:sorted(r.declaredKinds)});
   }
   return {format:x.format,resources:out.sort((a,b)=>a.id.localeCompare(b.id)),restrictions:sorted(x.restrictions)};
 }
 function exportProfile(x,ctx){
   if(!ctx.explicit||!ctx.scopeVerified||!ctx.shareApproved||!ctx.allRestrictionsRepresented)return deny("EXPORT_SCOPE");
   const p=profile(x);if(!p)return deny("UNSUPPORTED_FIELDS");
   return {state:"EXPORT_DATA_ONLY",data:p,persist:false,dispatch:false,authorizationTransferred:false};
 }
 function importProfile(local,incoming,ctx){
   if(!ctx.explicit||!ctx.scopeVerified||!ctx.privateStorage||!ctx.sourceVerified||!ctx.installedCompatible)return deny("IMPORT_SCOPE");
   const a=profile(local),b=profile(incoming);if(!a||!b)return deny("UNSUPPORTED_FIELDS");
   const map=new Map(a.resources.map(r=>[r.id,r])),conflicts=[],added=[];
   for(const r of b.resources){
    const old=map.get(r.id);
    if(!old){map.set(r.id,r);added.push(r.id);continue}
    if(old.inventory==="RETIRED"&&r.inventory==="DECLARED"){conflicts.push(r.id);continue}
    if(old.inventory!==r.inventory||!same(old.declaredKinds,r.declaredKinds)){conflicts.push(r.id)}
   }
   if(conflicts.length)return {state:"REVIEW_CONFLICT",conflicts,persist:false,dispatch:false};
   const result={format:a.format,resources:[...map.values()].sort((x,y)=>x.id.localeCompare(y.id)),restrictions:union(a.restrictions,b.restrictions)};
   if(same(a,result))return {state:"NO_CHANGE",persist:false,dispatch:false};
   return {state:"PROPOSAL_ONLY",profile:result,newResourceCapability:added.map(id=>({id,capability:"UNVERIFIED"})),persist:false,dispatch:false};
 }
 function select(ctx){
  const requiredIndependent=ctx.requiresIndependent===true;
  if(!ctx.scopeVerified||!ctx.snapshotStable||!ctx.installedCompatible)return deny("WORKSPACE");
  if(ctx.singleAdequate&&!requiredIndependent)return {state:"SINGLE_AGENT",dispatch:false,persist:false};
  if(!ctx.additionalBenefit&&!requiredIndependent)return {state:"SINGLE_AGENT",dispatch:false,persist:false};
  if(!ctx.journalComplete)return deny("PENDING_JOURNAL");
  const forbidden=new Set([...(ctx.commonDenied??[]),...(ctx.projectDenied??[]),...(ctx.taskDenied??[])]);
  const restrictions=union(ctx.commonRestrictions??[],ctx.projectRestrictions??[],ctx.taskRestrictions??[]);
  if(!restrictions.every(x=>perms.includes(x)))return deny("UNKNOWN_RESTRICTION");
  if(restrictions.includes("NO_EXTERNAL_DISPATCH"))return requiredIndependent?deny("INDEPENDENT_GATE"):{state:"SINGLE_AGENT_LIMITED",dispatch:false,persist:false};
  const resourceIds=(ctx.resources??[]).map(r=>r.id);
  if(new Set(resourceIds).size!==resourceIds.length)return deny("AMBIGUOUS_RESOURCE");
  const eligible=(ctx.resources??[]).filter(r=>alias(r.id)&&!forbidden.has(r.id)&&r.inventory==="DECLARED"&&r.capability==="VERIFIED"&&r.scopeMatch===true&&r.fresh===true&&r.authorization==="ALLOWED"&&r.available==="AVAILABLE"&&r.suitable===true&&r.dataAllowed===true&&r.knownCost===true&&(r.extraCost===false||r.extraCost===true&&r.costAuthorized===true&&!restrictions.includes("NO_EXTRA_COST"))&&(!restrictions.includes("PUBLIC_ONLY")||r.publicDataOnly===true)&&(!restrictions.includes("PRIVATE_LOCAL_ONLY")||r.localPrivateOnly===true)&&(!requiredIndependent||r.independentVerified===true));
  if(!eligible.length)return requiredIndependent?deny("INDEPENDENT_GATE"):{state:"SINGLE_AGENT_LIMITED",dispatch:false,persist:false};
  const ranks=[...(ctx.taskPreference??[]),...(ctx.projectPreference??[]),...(ctx.commonPreference??[])];
  const rank=r=>{const n=ranks.indexOf(r.id);return n<0?Infinity:n};
  eligible.sort((a,b)=>rank(a)-rank(b)||a.id.localeCompare(b.id));
  return {state:"CANDIDATE",id:eligible[0].id,dispatch:false,persist:false};
 }
 function resultCheck(task,result,live){
  if(!live.scopeVerified||!live.snapshotStable||!live.journalComplete)return deny("WORKSPACE");
  for(const k of ["taskId","workspace","project","commit","revision","batch","role","inputDigest"]){
   if(task[k]===undefined||result[k]!==task[k])return deny("RESULT_BINDING");
  }
  for(const k of ["workspace","project","commit","revision","batch"])if(task[k]!==live[k])return deny("STALE_RESULT");
  if(typeof task.independentRequired!=="boolean"||result.executed!==true||result.evidenceVerified!==true||task.independentRequired&&result.independentVerified!==true)return deny("EVIDENCE");
  return {state:"REVIEW_PROVISIONAL",dispatch:false,persist:false,mainWriteAuthorized:false};
 }
 const rows=[],assert=v=>{if(!v)throw Error("assertion failed")},t=(name,f)=>{try{f();rows.push({name,status:"PASS"})}catch(e){rows.push({name,status:"FAIL",error:e.message})}};
 const res=(id,inventory="DECLARED",declaredKinds=["RESEARCH"])=>({id,inventory,declaredKinds});
 const p=(resources=[],restrictions=[])=>({format:"ARPM-1-research-candidate",resources,restrictions});
 const gate={explicit:true,scopeVerified:true,privateStorage:true,sourceVerified:true,installedCompatible:true,shareApproved:true,allRestrictionsRepresented:true};
 const candidate=(id,extra={})=>({id,inventory:"DECLARED",capability:"VERIFIED",scopeMatch:true,fresh:true,authorization:"ALLOWED",available:"AVAILABLE",suitable:true,dataAllowed:true,knownCost:true,extraCost:false,independentVerified:true,...extra});
 const ctx={scopeVerified:true,snapshotStable:true,installedCompatible:true,journalComplete:true,singleAdequate:false,additionalBenefit:true,resources:[candidate("R-A"),candidate("R-B")]};
 const task={taskId:"TASK-1",workspace:"synthetic-w",project:"synthetic-p",commit:"synthetic-c",revision:2,batch:"batch-2",role:"FACT_CHECK",inputDigest:"synthetic-input",independentRequired:true};
 const live={...task,scopeVerified:true,snapshotStable:true,journalComplete:true},result={...task,executed:true,evidenceVerified:true,independentRequired:true,independentVerified:true};
 t("RAR01 no profile no forced setup",()=>assert(select({...ctx,singleAdequate:true,resources:[]}).state==="SINGLE_AGENT"));
 t("RAR02 declared inventory alone insufficient",()=>assert(select({...ctx,resources:[candidate("R-A",{capability:"UNVERIFIED"})]}).state==="SINGLE_AGENT_LIMITED"));
 t("RAR03 project hard prohibition overrides preferences",()=>assert(select({...ctx,projectDenied:["R-A"],taskPreference:["R-A"]}).id==="R-B"));
 t("RAR04 task narrowing is not durable mutation",()=>{const c={...ctx,taskDenied:["R-A"]},before=JSON.stringify(c),r=select(c);assert(r.id==="R-B"&&!r.persist&&JSON.stringify(c)===before)});
 t("RAR05 quota outage does not retire inventory",()=>{const a=candidate("R-A",{available:"TEMP_UNAVAILABLE"});assert(select({...ctx,resources:[a]}).state==="SINGLE_AGENT_LIMITED"&&a.inventory==="DECLARED")});
 t("RAR06 unknown or unauthorized cost blocks",()=>{for(const change of [{knownCost:false},{extraCost:true,costAuthorized:false}])assert(select({...ctx,resources:[candidate("R-A",change)]}).state==="SINGLE_AGENT_LIMITED")});
 t("RAR07 reject unsupported secret/account/locator fields",()=>{for(const k of ["secret","email","workspaceId","evidenceUrl","command"]){const x=p([{...res("R-A"),[k]:"synthetic"}]);assert(exportProfile(x,gate).state==="BLOCKED"&&importProfile(p(),x,gate).state==="BLOCKED")}});
 t("RAR08 export is data only; restrictions cannot be dropped",()=>{const r=exportProfile(p([res("R-A")],["NO_EXTRA_COST"]),gate);assert(r.state==="EXPORT_DATA_ONLY"&&!r.persist&&!r.dispatch&&!r.authorizationTransferred&&r.data.restrictions[0]==="NO_EXTRA_COST"&&exportProfile(p(),{...gate,allRestrictionsRepresented:false}).state==="BLOCKED")});
 t("RAR09 imported capability is unverified, not inherited",()=>{const r=importProfile(p(),p([res("R-A")]),gate);assert(r.state==="PROPOSAL_ONLY"&&r.newResourceCapability[0].capability==="UNVERIFIED"&&!r.persist)});
 t("RAR10 retired alias cannot be resurrected",()=>assert(importProfile(p([res("R-A","RETIRED")]),p([res("R-A")]),gate).state==="REVIEW_CONFLICT"));
 t("RAR11 repeated import and missing source record are no-op",()=>assert(importProfile(p([res("R-A")]),p([res("R-A")]),gate).state==="NO_CHANGE"&&importProfile(p([res("R-A")]),p(),gate).state==="NO_CHANGE"));
 t("RAR12 conflicting alias/unknown private scope stops",()=>{assert(importProfile(p([res("R-A")]),p([res("R-A","DECLARED",["ANALYSIS"])]),gate).state==="REVIEW_CONFLICT");assert(importProfile(p(),p(),{...gate,privateStorage:false}).state==="BLOCKED")});
 t("RAR14 selection never claims dispatch",()=>assert(select(ctx).state==="CANDIDATE"&&!select(ctx).dispatch));
 t("RAR15 same boundary lacks independent evidence",()=>assert(select({...ctx,requiresIndependent:true,resources:[candidate("R-A",{independentVerified:false})]}).reason==="INDEPENDENT_GATE"));
 t("RAR16 incomplete journal blocks extra collaboration",()=>assert(select({...ctx,journalComplete:false}).reason==="PENDING_JOURNAL"));
 t("RAR18 changed batch even at same revision invalidates result",()=>assert(resultCheck(task,result,{...live,batch:"batch-3"}).reason==="STALE_RESULT"));
 t("RAR19 necessary independence cannot be bypassed",()=>assert(select({...ctx,singleAdequate:true,requiresIndependent:true,resources:[]}).reason==="INDEPENDENT_GATE"));
 t("scope, stale capability and data authorization separate",()=>{for(const change of [{scopeMatch:false},{fresh:false},{authorization:"UNKNOWN"},{dataAllowed:false}])assert(select({...ctx,resources:[candidate("R-A",change)]}).state==="SINGLE_AGENT_LIMITED")});
 t("preferences task then project then common",()=>assert(select({...ctx,taskPreference:["R-B"],projectPreference:["R-A"],commonPreference:["R-A"]}).id==="R-B"));
 t("import can only preserve or narrow target restrictions",()=>{const r=importProfile(p([],["NO_EXTERNAL_DISPATCH"]),p([],["NO_EXTRA_COST"]),gate);assert(r.state==="PROPOSAL_ONLY"&&r.profile.restrictions.length===2)});
 t("duplicate resource IDs fail closed",()=>assert(importProfile(p(),p([res("R-A"),res("R-A")]),gate).state==="BLOCKED"));
 t("unverified result or mismatched task rejected",()=>{assert(resultCheck(task,{...result,taskId:"other"},live).reason==="RESULT_BINDING");assert(resultCheck(task,{...result,executed:false},live).reason==="EVIDENCE")});
 t("hard resource restrictions cannot be relaxed by preferences or fee grant",()=>{const paid=candidate("R-A",{extraCost:true,costAuthorized:true});assert(select({...ctx,resources:[paid],projectRestrictions:["NO_EXTRA_COST"],taskPreference:["R-A"]}).state==="SINGLE_AGENT_LIMITED");assert(select({...ctx,commonRestrictions:["NO_EXTERNAL_DISPATCH"],requiresIndependent:true}).reason==="INDEPENDENT_GATE");});
 t("private-local and public-only restrictions require matching data boundaries",()=>{assert(select({...ctx,projectRestrictions:["PRIVATE_LOCAL_ONLY"],resources:[candidate("R-A",{localPrivateOnly:false})]}).state==="SINGLE_AGENT_LIMITED");assert(select({...ctx,projectRestrictions:["PUBLIC_ONLY"],resources:[candidate("R-A",{publicDataOnly:true})]}).state==="CANDIDATE");});
 t("unknown restriction or duplicate candidate identity blocks",()=>{assert(select({...ctx,taskRestrictions:["UNKNOWN"]}).reason==="UNKNOWN_RESTRICTION");assert(select({...ctx,resources:[candidate("R-A"),candidate("R-A")]}).reason==="AMBIGUOUS_RESOURCE");});
 t("untrusted result cannot waive task independence requirement",()=>assert(resultCheck(task,{...result,independentRequired:false,independentVerified:false},live).reason==="EVIDENCE"));
 t("verified result remains provisional and cannot write Main",()=>{const r=resultCheck(task,result,live);assert(r.state==="REVIEW_PROVISIONAL"&&!r.mainWriteAuthorized&&!r.persist)});
 return {passed:rows.filter(x=>x.status==="PASS").length,failed:rows.filter(x=>x.status==="FAIL").length,tests:rows};
}
module.exports=arpmSandbox;
if(require.main===module){const r=arpmSandbox();console.log(JSON.stringify(r,null,2));if(r.failed)process.exitCode=1;}
