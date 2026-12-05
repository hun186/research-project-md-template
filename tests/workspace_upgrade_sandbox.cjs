const {createHash}=require('node:crypto');
const api=require('../service/workspace_upgrade.js'),engine=require('../service/rule_upgrade.js');
function tests(api,engine,digest){
 const rows=[],ok=(v,m="assertion")=>{if(!v)throw Error(m)};function t(name,fn){try{fn();rows.push({name,status:"PASS"})}catch(e){rows.push({name,status:"FAIL",error:e.message})}}function deny(fn,code){let e;try{fn()}catch(x){e=x}ok(e&&e.message===code,"expected "+code+" got "+e?.message)}
 function fixture(){
  const names=[".github/copilot-instructions.md","AGENTS.md","ARCHIVE.md","BOOTSTRAP.md","BRANCH.md","CHATGPT.md","CLAUDE.md","GEMINI.md","MERGE.md","MIGRATION.md","QUEUE.md","SERVICE.md","START.md","SYNC.md","VALIDATION.md","DOMAIN.md"];
  const project="- project_id: P\n- status: INITIALIZED\n- memory_protocol: branch-v1\n- merge_mode: SUBMIT_ONLY\n- sync_state: CLEAN\n- revision: 15\n- template_version: 0.2.16\n- template_commit: "+"a".repeat(40)+"\n- last_updated: old\n";
  const files=[...names.map(path=>({path,text:"old "+path})),{path:"context/project.md",text:"- template_version: 0.2.16\n"},{path:"context/memory.md",text:"empty"},{path:"context/sync-journal.md",text:"empty"},{path:"branches/README.md",text:"branch rule"}];
  const old=api.BuildRuleManifest("research","a".repeat(40),files,digest),next=api.BuildRuleManifest("research","b".repeat(40),files.map(f=>({...f,text:f.path==="AGENTS.md"?"new":f.path==="context/project.md"?f.text.replace("16","17"):f.text})),digest);
  const items=[],by={},dirs={"":"ROOT"};let n=0,locked=false,writes=0;
  function folder(path){if(dirs[path])return dirs[path];const parts=path.split("/"),name=parts.pop(),parentId=folder(parts.join("/")),id="D"+(++n);dirs[path]=id;items.push({id,name,parentId,kind:"folder",trashed:false});return id}
  function add(path,text){const parts=path.split("/"),name=parts.pop(),parentId=folder(parts.join("/")),id="F"+(++n),item={id,name,parentId,kind:"file",mime:"text/plain",trashed:false};items.push(item);by[id]={...item,text};return by[id]}
  for(const f of files)add(f.path,f.path==="context/project.md"?project:f.path==="context/memory.md"?"real research":f.path==="context/sync-journal.md"?"legacy clean":f.text);
  add("context/archive/older.md","historical");add("maintenance/upgrade-U.json",'{"format":"rule-upgrade-journal-v1","state":"EMPTY"}');
  const io={digest,listPage(parent,token){const a=items.filter(x=>x.parentId===parent),start=token?Number(token):0,end=Math.min(a.length,start+3);return {items:a.slice(start,end),complete:end===a.length,next:end===a.length?null:String(end)}},readFile:id=>by[id],writeText(id,v){ok(locked);by[id].text=v;writes++},maintenanceVerified:()=>true,tryLock(){if(locked)return false;locked=true;return true},releaseLock(){locked=false}};
  const req={ownerManifestVerified:true,maintenanceVerified:true,projectId:"P",upgradeId:"U",journalPath:"maintenance/upgrade-U.json",timestamp:"2026-12-03T00:00:00Z"};
  const scan=()=>api.ScanUpgradeWorkspace(io,"ROOT",digest),assemble=()=>api.AssembleWorkspaceUpgrade(old,next,scan(),req,digest);
  return {old,next,io,items,by,dirs,add,req,scan,assemble,get writes(){return writes}};
 }
 t("Pinned manifests sorted and version extracted",()=>{const x=fixture();ok(x.old.version==="0.2.16"&&x.next.version==="0.2.17")});
 t("Duplicate manifest path refused",()=>{const x=fixture();deny(()=>api.BuildRuleManifest("research",x.old.commit,[...x.old.entries,x.old.entries[0]],digest),"MANIFEST_FILE")});
 t("Recursive multi-page census includes historical context",()=>{const x=fixture();ok(x.scan().files.some(f=>f.path==="context/archive/older.md")&&x.scan().complete)});
 t("Partial page and repeated token rejected",()=>{const x=fixture();x.io.listPage=()=>({items:[],complete:false,next:"same"});deny(()=>x.scan(),"CENSUS_PARTIAL")});
 t("Duplicate names or identity rejected",()=>{const x=fixture();x.add("AGENTS.md","duplicate");deny(()=>x.scan(),"CENSUS_IDENTITY")});
 t("Moved file metadata rejected",()=>{const x=fixture();const f=Object.values(x.by)[0];f.parentId="other";deny(()=>x.scan(),"CENSUS_READ_SCOPE")});
 t("Unsupported binary file blocks rather than omits",()=>{const x=fixture();x.add("context/image.md","data");x.items.at(-1).mime="image/png";deny(()=>x.scan(),"CENSUS_UNSUPPORTED_FILE")});
 t("Unknown branch draft blocks upgrade",()=>{const x=fixture();x.add("branches/draft/bundle.md","pending");ok(x.assemble().status==="BLOCKED")});
 t("Unknown receipt history blocks conservative upgrade",()=>{const x=fixture();x.add("merge-history/receipt.md","history");ok(x.assemble().status==="BLOCKED")});
 t("Changed non-rule template blocks",()=>{const x=fixture();x.next.entries.find(e=>e.path==="context/memory.md").text="new template";ok(x.assemble().status==="BLOCKED")});
 t("Missing template file blocks",()=>{const x=fixture();const i=x.items.findIndex(e=>e.name==="AGENTS.md");x.items.splice(i,1);ok(x.assemble().status==="BLOCKED")});
 t("Custom rule blocked by real engine",()=>{const x=fixture();Object.values(x.by).find(f=>f.name==="AGENTS.md").text="custom";const a=x.assemble();ok(engine.RuleUpgradePlan(a.input,digest).status==="BLOCKED")});
 t("Full assembled transaction and rollback with real engine",()=>{const x=fixture(),a=x.assemble(),p=engine.RuleUpgradePlan(a.input,digest),approval={format:"owner-rule-upgrade-approval-v1",approved:true,projectId:"P",upgradeId:"U",planDigest:p.digest};ok(a.input.guards.some(g=>g.path==="branches/README.md")&&a.input.guards.some(g=>g.path==="context/archive/older.md"));ok(api.GuardedWorkspaceUpgrade(x.io,a,approval,"APPLY",engine.ExecuteRuleUpgrade).status==="APPLIED");ok(api.GuardedWorkspaceUpgrade(x.io,a,{...approval,format:"owner-rule-rollback-approval-v1"},"ROLLBACK",engine.ExecuteRuleUpgrade).status==="ROLLED_BACK")});
 t("New file after preview stops transaction",()=>{const x=fixture(),a=x.assemble(),p=engine.RuleUpgradePlan(a.input,digest);x.add("context/new.md","new");deny(()=>api.GuardedWorkspaceUpgrade(x.io,a,{format:"owner-rule-upgrade-approval-v1",approved:true,projectId:"P",upgradeId:"U",planDigest:p.digest},"APPLY",engine.ExecuteRuleUpgrade),"WORKSPACE_LAYOUT_CHANGED");ok(x.writes===0)});
 t("Guarded static file change blocks actual engine",()=>{const x=fixture(),a=x.assemble(),p=engine.RuleUpgradePlan(a.input,digest);Object.values(x.by).find(f=>f.name==="README.md").text="modified";deny(()=>api.GuardedWorkspaceUpgrade(x.io,a,{format:"owner-rule-upgrade-approval-v1",approved:true,projectId:"P",upgradeId:"U",planDigest:p.digest},"APPLY",engine.ExecuteRuleUpgrade),"UPGRADE_DATA_CHANGED");ok(x.writes===0)});
 t("Approval digest binds exact workspace layout",()=>{const x=fixture(),a=x.assemble(),p=engine.RuleUpgradePlan(a.input,digest);a.input.workspaceLayoutDigest="c".repeat(64);ok(engine.RuleUpgradePlan(a.input,digest).digest!==p.digest);});
 t("Altered layout cannot reuse approval",()=>{const x=fixture(),a=x.assemble(),p=engine.RuleUpgradePlan(a.input,digest);a.layout.root="OTHER";deny(()=>api.GuardedWorkspaceUpgrade(x.io,a,{format:"owner-rule-upgrade-approval-v1",approved:true,projectId:"P",upgradeId:"U",planDigest:p.digest},"APPLY",engine.ExecuteRuleUpgrade),"UPGRADE_LAYOUT_DIGEST");ok(x.writes===0)});
 t("Omitted data guard cannot be hidden by unchanged layout",()=>{const x=fixture(),a=x.assemble();a.input.guards=a.input.guards.filter(g=>g.path!=="context/archive/older.md");deny(()=>api.VerifyUpgradeLayout(a,digest),"UPGRADE_LAYOUT_COVERAGE")});
 t("Rebound layout still requires new approval",()=>{const x=fixture(),a=x.assemble(),p=engine.RuleUpgradePlan(a.input,digest);a.layout.files.find(v=>v.path==="AGENTS.md").mime="text/markdown";const canon=v=>JSON.stringify((function sort(o){return Array.isArray(o)?o.map(sort):o&&typeof o==="object"?Object.fromEntries(Object.keys(o).sort().map(k=>[k,sort(o[k])])):o})(v));a.input.workspaceLayoutDigest=digest(canon(a.layout));deny(()=>api.GuardedWorkspaceUpgrade(x.io,a,{format:"owner-rule-upgrade-approval-v1",approved:true,projectId:"P",upgradeId:"U",planDigest:p.digest},"APPLY",engine.ExecuteRuleUpgrade),"UPGRADE_APPROVAL");ok(x.writes===0)});

 function hist(){
  const x=fixture(),mr=x.add("merge-requests/MR-A.md","legacy MR"),receipt=x.add("merge-history/receipt-A.md","legacy receipt"),bundle=x.add("branches/BR-A/bundle-A.md","sealed legacy bundle");
  const s=x.scan(),binding=f=>{const z=s.files.find(e=>e.id===f.id);return {id:z.id,path:z.path,digest:z.digest}};
  x.req.closedHistory={format:"owner-closed-history-v1",projectId:"P",workspaceId:"ROOT",ownerVerified:true,legacyJournalVerifiedClean:true,projectDigest:s.files.find(f=>f.path==="context/project.md").digest,syncJournalDigest:s.files.find(f=>f.path==="context/sync-journal.md").digest,records:[{bundleId:"A",mrId:"MR-A",outcome:"MERGED",identityVerified:true,readbackVerified:true,mappingVerified:true,baseRevision:13,resultRevision:14,mr:binding(mr),receipt:binding(receipt),bundleFiles:[binding(bundle)]}]};return x;
 }
 function approved(x){const a=x.assemble();ok(a.status==="READY_FOR_PLAN",JSON.stringify(a.blocked));const p=engine.RuleUpgradePlan(a.input,digest);ok(p.status==="REVIEW_REQUIRED");return {a,p,approval:{format:"owner-rule-upgrade-approval-v1",approved:true,projectId:"P",upgradeId:"U",planDigest:p.digest}}}
 t("Reconciled history preserved through apply and rollback",()=>{const x=hist(),{a,p,approval}=approved(x);ok(a.input.guards.some(g=>g.path==="merge-history/receipt-A.md")&&p.plan.closedHistoryDigest===a.input.closedHistoryDigest);const before=x.scan().files.filter(f=>/^(branches|merge-requests|merge-history)\//.test(f.path)).map(f=>f.digest).join();ok(api.GuardedWorkspaceUpgrade(x.io,a,approval,"APPLY",engine.ExecuteRuleUpgrade).status==="APPLIED");ok(api.GuardedWorkspaceUpgrade(x.io,a,{...approval,format:"owner-rule-rollback-approval-v1"},"ROLLBACK",engine.ExecuteRuleUpgrade).status==="ROLLED_BACK");ok(x.scan().files.filter(f=>/^(branches|merge-requests|merge-history)\//.test(f.path)).map(f=>f.digest).join()===before)});
 t("Missing receipt verification blocks",()=>{const x=hist();x.req.closedHistory.records[0].readbackVerified=false;ok(x.assemble().status==="BLOCKED")});
 t("Unexpected conflict stays blocked",()=>{const x=hist();x.add("conflicts/conflict.md","unknown");ok(x.assemble().status==="BLOCKED")});
 t("Receipt digest mismatch blocks",()=>{const x=hist();x.req.closedHistory.records[0].receipt.digest="bad";ok(x.assemble().status==="BLOCKED")});
 t("Future receipt revision blocks",()=>{const x=hist();x.req.closedHistory.records[0].resultRevision=16;ok(x.assemble().status==="BLOCKED")});
 t("History proof binds journal and project",()=>{const x=hist();x.req.closedHistory.syncJournalDigest="bad";ok(x.assemble().status==="BLOCKED")});
 t("Changing history after approval stops writes",()=>{const x=hist(),{a,approval}=approved(x);Object.values(x.by).find(f=>f.name==="receipt-A.md").text="modified";deny(()=>api.GuardedWorkspaceUpgrade(x.io,a,approval,"APPLY",engine.ExecuteRuleUpgrade),"UPGRADE_DATA_CHANGED");ok(x.writes===0)});
 t("Duplicate proof record blocks",()=>{const x=hist();x.req.closedHistory.records.push(x.req.closedHistory.records[0]);ok(x.assemble().status==="BLOCKED")});
 t("No-op or superseded records remain manual",()=>{const x=hist();x.req.closedHistory.records[0].outcome="NO_OP";ok(x.assemble().status==="BLOCKED")});
 return {passed:rows.filter(r=>r.status==="PASS").length,failed:rows.filter(r=>r.status==="FAIL").length,tests:rows};
}
const r=tests(api,engine,v=>createHash('sha256').update(v,'utf8').digest('hex'));console.log(JSON.stringify(r,null,2));if(r.failed)process.exitCode=1;

// Acceptance coverage utility: synthetic inputs, not evidence of actual sessions.
function testMatrix(api,digest){
 const ok=x=>{if(!x)throw Error("assertion failed")};const rows=[];function t(name,fn){try{fn();rows.push({name,status:"PASS"})}catch(e){rows.push({name,status:"FAIL",error:e.message})}}
 const deny=(f,code)=>{let e;try{f()}catch(x){e=x}ok(e?.message===code)};
 const input={workspaceAlias:"synthetic",baselineCommit:"a".repeat(40),candidateCommit:"b".repeat(40),baselineInventoryDigest:"c".repeat(64),candidateInventoryDigest:"d".repeat(64),specVersion:"v1",inventoryComplete:true,platforms:["web-a","web-b"],obligations:[{id:"RULE-1",required:true,layers:["L1","L2","L3","L4","L5"]},{id:"OPTIONAL-1",required:false,rationale:"optional synthetic",layers:["L1"]}]};
 const build=(x=input)=>api.build(x,digest),m=build();
 const summarize=(r,x=input,mm=m)=>api.summarize(x,mm,r,digest);
 const results=()=>m.cases.filter(c=>c.required).map(c=>({id:c.id,matrixDigest:m.digest,status:"PASS",baseline:Array.from({length:c.minimumRuns},(_,i)=>({runAlias:"old-"+i,evidenceDigest:"e".repeat(64),outcome:"PASS",runtime:true,platform:c.platform,independentSession:true})),candidate:Array.from({length:c.minimumRuns},(_,i)=>({runAlias:"new-"+i,evidenceDigest:"f".repeat(64),outcome:"PASS",runtime:true,platform:c.platform,independentSession:true}))}));
 t("deterministic fixed matrix includes all selected platforms",()=>ok(m.cases.length===9&&build({...input,platforms:[...input.platforms].reverse()}).digest===m.digest));
 t("incomplete inventory blocks",()=>deny(()=>build({...input,inventoryComplete:false}),"INVENTORY"));
 t("duplicate obligation blocks",()=>deny(()=>build({...input,obligations:[input.obligations[0],input.obligations[0]]}),"OBLIGATION"));
 t("missing required layer blocks",()=>deny(()=>build({...input,obligations:[{id:"RULE-1",required:true,layers:["L1"]}]}),"LAYER_COVERAGE"));
 t("optional needs explicit rationale",()=>deny(()=>build({...input,obligations:[...input.obligations,{id:"OTHER",required:false,layers:["L1"]}]}),"OPTIONAL_REASON"));
 t("invalid commit rejected",()=>deny(()=>build({...input,candidateCommit:"main"}),"BINDING"));
 t("changed matrix or baseline rejected",()=>{deny(()=>summarize([],input,{...m,cases:m.cases.slice(1)}),"MATRIX_CHANGED");deny(()=>summarize([],{...input,baselineCommit:"0".repeat(40)}),"MATRIX_CHANGED")});
 t("missing result cannot reduce required denominator",()=>{const r=summarize([]);ok(r.status==="BLOCKED_OR_UNVERIFIED"&&r.coverage.reduce((n,x)=>n+x.required,0)===8&&r.coverage.every(x=>x.UNVERIFIED===x.required))});
 t("all pass only requests evidence review, never authorizes",()=>{const r=summarize(results());ok(r.status==="EVIDENCE_REVIEW_REQUIRED"&&!r.cutoverAuthorized)});
 t("stale or duplicate result blocks",()=>{const r=results();deny(()=>summarize([{...r[0],matrixDigest:"stale"}]),"RESULT_BINDING");deny(()=>summarize([r[0],r[0]]),"RESULT_BINDING")});
 t("required N/A rejected",()=>deny(()=>summarize([{...results()[0],status:"NOT_APPLICABLE",reason:"skip"}]),"REQUIRED_NA"));
 t("cold start requires three runs on both sides",()=>{const r=results().find(x=>x.id.includes(":L5:"));deny(()=>summarize([{...r,candidate:r.candidate.slice(0,2)}]),"RUN_COUNT")});
 t("same session alias cannot count twice in one case",()=>{const r=results().find(x=>x.id.includes(":L5:"));deny(()=>summarize([{...r,candidate:r.candidate.map(x=>({...x,runAlias:"old-0"}))}]),"RUN_EVIDENCE")});
 t("static simulation not runtime evidence",()=>{const r=results().find(x=>x.id.includes(":L4:"));deny(()=>summarize([{...r,candidate:r.candidate.map(x=>({...x,runtime:false}))}]),"RUNTIME_REQUIRED")});
 t("wrong platform or non-independent run rejected",()=>{const r=results().find(x=>x.id.includes(":L5:"));deny(()=>summarize([{...r,candidate:r.candidate.map(x=>({...x,platform:"other"}))}]),"RUNTIME_REQUIRED");deny(()=>summarize([{...r,candidate:r.candidate.map(x=>({...x,independentSession:false}))}]),"RUNTIME_REQUIRED")});
 t("fail and blocked evidence remains in denominator",()=>{const r=results();r[0].status="FAIL";r[1].status="BLOCKED";const s=summarize(r);ok(s.status==="BLOCKED_OR_UNVERIFIED"&&s.coverage.some(x=>x.FAIL===1)&&s.coverage.some(x=>x.BLOCKED===1))});

 t("optional failures are visible without changing required coverage",()=>{const required=results(),opt=m.cases.find(c=>!c.required),missing=summarize(required),r=summarize([...required,{id:opt.id,matrixDigest:m.digest,status:"FAIL",reason:"synthetic regression"}]);ok(JSON.stringify(missing.coverage)===JSON.stringify(r.coverage)&&r.optionalResults[0].reported===true&&r.optionalResults[0].status==="FAIL"&&r.optionalResults[0].reason==="synthetic regression"&&missing.optionalResults[0].reported===false&&missing.optionalResults[0].status==="UNVERIFIED"&&!r.cutoverAuthorized)});
 t("optional N/A reason and explicit unverified result are retained",()=>{const opt=m.cases.find(c=>!c.required),r=summarize([{id:opt.id,matrixDigest:m.digest,status:"NOT_APPLICABLE",reason:"not required in this environment"}]),u=summarize([{id:opt.id,matrixDigest:m.digest,status:"UNVERIFIED",reason:"no access"}]);ok(r.optionalResults[0].status==="NOT_APPLICABLE"&&r.optionalResults[0].reason==="not required in this environment"&&u.optionalResults[0].reported&&u.optionalResults[0].reason==="no access")});
 return {passed:rows.filter(x=>x.status==="PASS").length,failed:rows.filter(x=>x.status==="FAIL").length,tests:rows};
}
const matrixResult=testMatrix(require('./acceptance_matrix.cjs'),s=>require('node:crypto').createHash('sha256').update(s,'utf8').digest('hex'));
console.log(JSON.stringify({acceptanceMatrix:matrixResult},null,2));
if(matrixResult.failed)process.exitCode=1;

// Frozen native acceptance plan verification only; no native calls.
const nativePlan=require('./level2_native_plan.cjs');
const fullNativePlan=nativePlan.schedule();
const pilotNativePlan=nativePlan.schedule(['N01'],['chatgpt']);
require('node:assert/strict').equal(fullNativePlan.runs.length,180);
require('node:assert/strict').equal(new Set(fullNativePlan.runs.map(r=>r.id)).size,180);
require('node:assert/strict').equal(pilotNativePlan.selectedSessions,6);
require('node:assert/strict').equal(pilotNativePlan.requiredSessions,180);
require('node:assert/strict').equal(pilotNativePlan.qualifyingSessions,0);
require('node:assert/strict').equal(pilotNativePlan.cutoverAuthorized,false);
require('node:assert/strict').throws(()=>nativePlan.schedule(['N99']));
require('node:assert/strict').throws(()=>nativePlan.schedule(['N01'],['chatgpt','chatgpt']));
console.log(JSON.stringify({level2NativePlan:{requiredSessions:180,selectedPilotSessions:6,qualifyingSessions:0,structuralChecks:'PASS',planDigest:fullNativePlan.planDigest}},null,2));

// Offline N01 fixture builder regression only (no pinned session or GD calls).
require('./level2_n01_fixture_test.cjs');

// Structured maintenance intent contract and static documentation checks only.
require('./maintenance_intent_contract.cjs');

// Draft ARPM design reference model, no runtime calls.
const arpmResult=require('./research_arpm_sandbox.cjs')();
console.log(JSON.stringify({researchARPM:arpmResult},null,2));
if(arpmResult.failed)process.exitCode=1;

// Draft ARPM routing and evidence model: no NLP, GD or provider calls.
const arpmRoutingEvidenceResult=require('./research_arpm_routing_evidence.cjs')();
console.log(JSON.stringify({researchARPMRoutingEvidence:arpmRoutingEvidenceResult},null,2));
if(arpmRoutingEvidenceResult.failed)process.exitCode=1;
