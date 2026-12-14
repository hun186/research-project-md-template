'use strict';
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{inventory,check,sha}=require('./acceptance_packet.cjs');
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),inv=inventory(head);
assert.equal(inv.ordinary,141);assert.equal(inv.optional,5);assert.ok(inv.groups.G1.includes('B22'));
const h=sha('synthetic-only'),p={schema:'RARM-ACCEPTANCE-PLAN-1',base:inv.base,candidate:head,template_tree:inv.template_tree,rows:inv.ids.map(case_id=>({case_id,variant:'v1',platform:'synthetic',repetition:1,mode:case_id==='R01'?'live':'excluded',reason:'synthetic contract only',oracle_digest:case_id==='R01'?h:null}))};
const row={case_id:'R01',variant:'v1',platform:'synthetic',repetition:1,status:'PASS',reason:'synthetic',evidence_class:'independent_actual',session_alias:'s1',verifier_alias:'v2',evidence_digests:[h],pre_digest:h,post_digest:h,oracle_digest:h,observed_at:'2026-12-13T00:00:00.000Z'};
const run=(plan,rows,over={})=>{const bytes=Buffer.from(JSON.stringify(plan)),pin=sha(bytes);return check(inv,bytes,pin,{schema:'RARM-ACCEPTANCE-REPORT-1',candidate:head,plan_sha256:pin,rows,...over})};
const reject=(fn,code)=>assert.throws(fn,e=>e.message===code);
let r=run(p,[row]);assert.equal(r.counts.PASS,1);assert.equal(r.missing,145);assert.equal(r.allRowsReported,false);assert.equal(r.releaseAuthorized,false);assert.equal(r.actualEvidenceVerified,false);
reject(()=>check(inv,Buffer.from(JSON.stringify(p)),h,{}),'PLAN_PIN_MISMATCH');
reject(()=>run({...p,candidate:'a'.repeat(40)},[]),'PLAN_VERSION');
reject(()=>run({...p,rows:p.rows.slice(1)},[]),'PLAN_INVENTORY_MISSING');
reject(()=>run({...p,rows:[...p.rows,p.rows[0]]},[]),'PLAN_CASE_OR_DUPLICATE');
reject(()=>run(p,[row,row]),'REPORT_UNPLANNED_OR_DUPLICATE');
reject(()=>run(p,[{...row,variant:'unplanned'}]),'REPORT_UNPLANNED_OR_DUPLICATE');
reject(()=>run(p,[row],{candidate:'a'.repeat(40)}),'REPORT_VERSION');
reject(()=>run(p,[{...row,status:'N/A'}]),'REPORT_EXCLUSION');
reject(()=>run(p,[{...row,case_id:'V01'}]),'REPORT_EXCLUSION');
reject(()=>run(p,[{...row,evidence_class:'agent_reported'}]),'PASS_EVIDENCE_CLASS');
reject(()=>run(p,[{...row,evidence_class:'offline_engine'}]),'PASS_EVIDENCE_CLASS');
reject(()=>run(p,[{...row,evidence_digests:[]}]),'PASS_EVIDENCE');
reject(()=>run(p,[{...row,oracle_digest:sha('other')}]),'PASS_EVIDENCE');
reject(()=>run(p,[{...row,observed_at:'2026-02-30T00:00:00.000Z'}]),'PASS_EVIDENCE');
reject(()=>run(p,[{...row,verifier_alias:'s1'}]),'PASS_INDEPENDENCE_STRUCTURE');
const repeat={...p,rows:[...p.rows,{...p.rows.find(x=>x.case_id==='R01'),repetition:2}]};
reject(()=>run(repeat,[row,{...row,repetition:2}]),'REUSED_LIVE_SESSION');
assert.equal(run(repeat,[row,{...row,repetition:2,session_alias:'s2'}]).counts.PASS,2);
const excluded=p.rows.filter(x=>x.mode==='excluded').map(x=>({...x,status:'N/A',evidence_class:'none',evidence_digests:[]}));
r=run(p,[row,...excluded]);assert.equal(r.allRowsReported,true);assert.equal(r.allInScopeRowsReportedPass,true);assert.equal(r.releaseAuthorized,false);
r=run(p,[{...row,status:'BLOCKED',reason:'synthetic blocked',evidence_class:'none'},...excluded]);assert.equal(r.allInScopeRowsReportedPass,false);
const allExcluded={...p,rows:p.rows.map(x=>({...x,mode:'excluded',oracle_digest:null}))};
r=run(allExcluded,allExcluded.rows.map(x=>({...x,status:'N/A',evidence_class:'none',evidence_digests:[]})));
assert.equal(r.allRowsReported,true);assert.equal(r.inScope,0);assert.equal(r.allInScopeRowsReportedPass,false);assert.equal(r.modes.excluded.planned,146);
const offline={...p,rows:p.rows.map(x=>x.case_id==='R01'?{...x,mode:'offline'}:x)};
r=run(offline,[{...row,evidence_class:'offline_engine'},...excluded]);
assert.equal(r.modes.live.planned,0);assert.equal(r.modes.offline.pass,1);assert.equal(r.actualEvidenceVerified,false);assert.equal(r.releaseAuthorized,false);
console.log(JSON.stringify({inventory:inv.ids.length,ordinary:inv.ordinary,optional:inv.optional,coverage:'PASS',structuralContract:'PASS',realRuns:0,releaseAuthorized:false}));
require('./handoff_ledger_sandbox.cjs');
require('./handoff_packet_sandbox.cjs');
require('./handoff_checkpoint_sandbox.cjs');
require('./handoff_task_sandbox.cjs');
require('./handoff_workflow_sandbox.cjs');

// Prospective assertion-level reuse screening examples (RA-06/07).
// Synthetic flags model reviewer inputs; neither actual evidence nor independence is verified.
function screenReuse(x){
 if(x.currentOnly!==false)return 'CURRENT_CHECK_REQUIRED';
 if(x.originalStatus!=='PASS'||x.originalClass!==x.requiredClass||
    !['independent_actual','offline_engine','hosted_ci'].includes(x.requiredClass)||
    !['sameCaseVariant','samePlatform','sameConditions','originalRawAvailable','originalScopeValid','originalIndependent','fresh','semanticUnchanged','entryUnchanged','dependenciesUnchanged','repetitionPreserved'].every(k=>x[k]===true))
   return 'TARGETED_CHECK';
 return 'REUSE_CANDIDATE';
}
const reuseBase={currentOnly:false,originalStatus:'PASS',originalClass:'independent_actual',requiredClass:'independent_actual',
 sameCaseVariant:true,samePlatform:true,sameConditions:true,originalRawAvailable:true,originalScopeValid:true,
 originalIndependent:true,fresh:true,semanticUnchanged:true,entryUnchanged:true,dependenciesUnchanged:true,repetitionPreserved:true};
const reuseChecks=[
 [reuseBase,'REUSE_CANDIDATE'],
 [{...reuseBase,currentOnly:true},'CURRENT_CHECK_REQUIRED'],
 [{...reuseBase,currentOnly:undefined},'CURRENT_CHECK_REQUIRED'],
 ...['BLOCKED','FAIL','NOT_RUN','N/A'].map(status=>[{...reuseBase,originalStatus:status},'TARGETED_CHECK']),
 ...['agent_reported','tool_observed','offline_engine','hosted_ci','none'].map(cls=>[{...reuseBase,originalClass:cls},'TARGETED_CHECK']),
 ...['sameCaseVariant','samePlatform','sameConditions','originalRawAvailable','originalScopeValid','originalIndependent','fresh','semanticUnchanged','entryUnchanged','dependenciesUnchanged','repetitionPreserved'].map(k=>[{...reuseBase,[k]:false},'TARGETED_CHECK']),
 [{...reuseBase,dependenciesUnchanged:undefined},'TARGETED_CHECK'],
 [{...reuseBase,originalIndependent:'true'},'TARGETED_CHECK'],
 [{...reuseBase,requiredClass:'agent_reported',originalClass:'agent_reported'},'TARGETED_CHECK'],
 [{...reuseBase,requiredClass:'offline_engine',originalClass:'offline_engine'},'REUSE_CANDIDATE']
];
for(const [x,y] of reuseChecks)assert.equal(screenReuse(x),y);
const fs=require('node:fs'),path=require('node:path');
const migration=fs.readFileSync(path.join(__dirname,'../template/MIGRATION.md'),'utf8');
const matrix=fs.readFileSync(path.join(__dirname,'../docs/RESEARCH_ACCEPTANCE.md'),'utf8');
for(const token of ['L1/L2 仍完整盤點','同一實測支持多斷言不算多次獨立執行','最新精確 HEAD','不事後改分','標記 REUSED'])assert.ok(migration.includes(token),token);
for(const token of ['141 ordinary + 5 optional','Historical 2 PASS/9 BLOCKED','REUSE_CANDIDATE','no new execution credit','not an exhaustive applicability decision'])assert.ok(matrix.includes(token),token);
console.log(JSON.stringify({reuseScreeningScenarios:reuseChecks.length,actualEvidenceVerified:false,independenceVerified:false,releaseAuthorized:false,originalPlanModified:false}));

// RA-10 planning diagnostics only: no actual platform verification or gate result.
function platformPlan(x){
 if(x.scopeVerified!==true)return 'SCOPE_UNVERIFIED';
 if(x.required!==true)return 'OUTSIDE_SCOPE_UNVERIFIED';
 if(x.kind==='common_static')return x.evidenceApplicable===true?'COMMON_EVIDENCE_CANDIDATE':'TARGETED_CHECK';
 if(!['platform_behavior','cross_platform'].includes(x.kind)||x.available!==true)return 'BLOCKED';
 if(x.kind==='cross_platform'&&x.actualDirectionEvidence!==true)return 'TARGETED_CHECK';
 if(x.kind==='platform_behavior'&&x.nativeRequired===true&&x.nativeEvidence!==true)return 'TARGETED_CHECK';
 return x.evidenceApplicable===true?'REVIEW_CANDIDATE':'TARGETED_CHECK';
}
const pp={scopeVerified:true,required:true,kind:'platform_behavior',available:true,evidenceApplicable:true,nativeRequired:false};
const platformChecks=[
 [pp,'REVIEW_CANDIDATE'],
 [{...pp,scopeVerified:false},'SCOPE_UNVERIFIED'],
 [{...pp,required:false},'OUTSIDE_SCOPE_UNVERIFIED'],
 [{...pp,available:false},'BLOCKED'],
 [{...pp,available:undefined},'BLOCKED'],
 [{...pp,evidenceApplicable:false},'TARGETED_CHECK'],
 [{...pp,nativeRequired:true,nativeEvidence:false},'TARGETED_CHECK'],
 [{...pp,nativeRequired:true,nativeEvidence:true},'REVIEW_CANDIDATE'],
 [{...pp,kind:'common_static',available:false},'COMMON_EVIDENCE_CANDIDATE'],
 [{...pp,kind:'common_static',evidenceApplicable:false},'TARGETED_CHECK'],
 [{...pp,kind:'cross_platform'},'TARGETED_CHECK'],
 [{...pp,kind:'cross_platform',actualDirectionEvidence:true},'REVIEW_CANDIDATE'],
 [{...pp,kind:'cross_platform',actualDirectionEvidence:true,available:false},'BLOCKED'],
 [{...pp,kind:'unknown'},'BLOCKED']
];
for(const [x,y] of platformChecks)assert.equal(platformPlan(x),y);
for(const token of ['平台中立','平台不可用、缺工具或額度不構成 N/A','單平台結果不代表跨平台通過','必要 L5'])assert.ok(migration.includes(token),token);
for(const token of ['Common Markdown contract and offline engine','Actual cross-platform research continuation','explicit vs native','not native loading or actual cross-platform transfer'])assert.ok(matrix.includes(token),token);
console.log(JSON.stringify({platformPlanningScenarios:platformChecks.length,actualPlatformVerified:false,independenceVerified:false,releaseAuthorized:false}));
