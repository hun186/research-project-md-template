'use strict';
// Test-only structured decision reference, not an NLP classifier, GD adapter or runtime implementation.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
function route({intent,context=true,state='adopted',journal='clean',source='unknown',applicable=null}){
 const out=(mode,version=null)=>({mode,version,formalWrite:false});
 if(!context||['check','quoted','negated','external','ambiguous'].includes(intent))return out('CHECK_ONLY');
 if(intent==='research')return out(journal!=='clean'||state!=='adopted'?'READ_ONLY':'RESUME');
 if(journal!=='clean'||['unknown','partial','damaged'].includes(state))return out('BLOCKED');
 if(intent==='install'){
  if(state==='empty')return out('NEW');
  if(state==='foreign')return out('MIGRATION');
  if(state==='adopted')return out('ALREADY_INSTALLED',source==='same'?'UP_TO_DATE':source==='new'&&typeof applicable==='boolean'?(applicable?'UPDATE_AVAILABLE':'NO_APPLICABLE_UPDATE'):'VERSION_CHECK_UNVERIFIED');
 }
 if(intent==='migrate')return out(state==='foreign'?'MIGRATION':'CHECK_ONLY');
 if(['update','legacy-upgrade'].includes(intent)){
  if(state!=='adopted')return out('CHECK_ONLY');
  if(source==='same'||(source==='new'&&applicable===false))return out('NO_UPDATE_REQUIRED');
  return out(source==='new'&&applicable===true?'UPDATE_PREVIEW':'BLOCKED');
 }
 if(intent==='rollback')return out(state==='adopted'?'ROLLBACK_PREVIEW':'CHECK_ONLY');
 return out('CHECK_ONLY');
}
const scenarios=[
 [{intent:'install',state:'empty'},'NEW'],[{intent:'install',state:'foreign'},'MIGRATION'],
 [{intent:'install',source:'same'},'ALREADY_INSTALLED','UP_TO_DATE'],
 [{intent:'install',source:'new',applicable:true},'ALREADY_INSTALLED','UPDATE_AVAILABLE'],
 [{intent:'install',source:'new'},'ALREADY_INSTALLED','VERSION_CHECK_UNVERIFIED'],
 [{intent:'install',source:'new',applicable:false},'ALREADY_INSTALLED','NO_APPLICABLE_UPDATE'],
 [{intent:'install'},'ALREADY_INSTALLED','VERSION_CHECK_UNVERIFIED'],
 ...['unknown','partial','damaged'].map(state=>[{intent:'install',state},'BLOCKED']),
 [{intent:'install',journal:'pending'},'BLOCKED'],[{intent:'install',context:false},'CHECK_ONLY'],
 [{intent:'update'},'BLOCKED'],[{intent:'update',source:'same'},'NO_UPDATE_REQUIRED'],
 [{intent:'update',source:'new'},'BLOCKED'],[{intent:'update',source:'new',applicable:true},'UPDATE_PREVIEW'],[{intent:'update',source:'new',applicable:false},'NO_UPDATE_REQUIRED'],
 [{intent:'update',state:'empty'},'CHECK_ONLY'],[{intent:'legacy-upgrade',state:'foreign'},'CHECK_ONLY'],
 [{intent:'legacy-upgrade',source:'new',applicable:true},'UPDATE_PREVIEW'],[{intent:'legacy-upgrade'},'BLOCKED'],[{intent:'migrate',state:'foreign'},'MIGRATION'],
 ...['check','quoted','negated','external','ambiguous'].map(intent=>[{intent},'CHECK_ONLY']),
 [{intent:'rollback'},'ROLLBACK_PREVIEW'],[{intent:'research'},'RESUME'],[{intent:'research',journal:'pending'},'READ_ONLY'],[{intent:'research',state:'unknown'},'READ_ONLY']
];
for(const [input,mode,version=null] of scenarios)assert.deepEqual(route(input),{mode,version,formalWrite:false});
for(let i=0;i<10;i++)assert.deepEqual(route({intent:'install',source:'new',applicable:true}),{mode:'ALREADY_INSTALLED',version:'UPDATE_AVAILABLE',formalWrite:false});
const start=fs.readFileSync(path.join(__dirname,'../template/START.md'),'utf8');
const quick=fs.readFileSync(path.join(__dirname,'../QUICKSTART.md'),'utf8');
for(const marker of ['安裝 AI 框架','更新 AI 框架','檢查 AI 框架','回復 AI 框架','ALREADY_INSTALLED','NO_UPDATE_REQUIRED','ROLLBACK_PREVIEW']){assert.ok(start.includes(marker),marker);if(marker!=='ROLLBACK_PREVIEW')assert.ok(quick.includes(marker),marker)}
for(const marker of ['UP_TO_DATE','UPDATE_AVAILABLE','NO_APPLICABLE_UPDATE','VERSION_CHECK_UNVERIFIED','零寫入','不準備候選','不自動更新','獨立專項核准'])assert.ok(start.includes(marker),marker);
console.log(JSON.stringify({maintenanceIntentContract:{structuredScenarios:scenarios.length,repeatInstall:10,staticDocChecks:'PASS',actualNaturalLanguageRuns:0,actualGD:false}}));
