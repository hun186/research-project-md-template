'use strict';
// Real committed template bytes, real offline upgrade engine; in-memory GD fixture only.
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const api=require('../service/workspace_upgrade.js'),engine=require('../service/rule_upgrade.js');
const git=(...a)=>execFileSync('git',a,{encoding:'utf8',maxBuffer:4*1024*1024});
const head=git('rev-parse','HEAD').trim();
const digest=x=>createHash('sha256').update(x,'utf8').digest('hex');
function manifest(ref){
 const files=git('ls-tree','-r','--name-only',ref,'template/').trim().split('\n').map(p=>({path:p.slice(9),text:git('show',ref+':'+p)}));
 return api.BuildRuleManifest('research',ref,files,digest);
}
function exercise(base,oldVersion){
const old=manifest(base),next=manifest(head);
assert.equal(old.version,oldVersion);assert.equal(next.version,'0.2.22');
assert.deepEqual(old.entries.map(x=>x.path),next.entries.map(x=>x.path));
const oldBy=new Map(old.entries.map(x=>[x.path,x.text])),newBy=new Map(next.entries.map(x=>[x.path,x.text]));
const rule=p=>/^(?:[^/]+\.md|\.github\/copilot-instructions\.md)$/.test(p);
for(const [p,t] of oldBy)if(!rule(p)){
 assert.equal(p==='context/project.md'?newBy.get(p).replace('- template_version: 0.2.22','- template_version: '+oldVersion):newBy.get(p),t,p);
}
for(const p of ['CHATGPT.md','CLAUDE.md','GEMINI.md','.github/copilot-instructions.md'])for(const token of ['START.md','AGENTS.md','Context Gate','SUBMIT_ONLY','純讀零寫入','SERVICE.md'])assert.ok(newBy.get(p).includes(token),p+':'+token);
for(const token of ['RARM-LOG-1','RARM-RESOURCE-1','RARM-COLLAB-1']){assert.ok(newBy.get('AGENTS.md').includes(token));assert.ok(newBy.get('SERVICE.md').includes(token));}
assert.ok(newBy.get('AGENTS.md').length<git('show','8b31c2531f3a79088e3c80f2bca28befb69c8225:template/AGENTS.md').length);
// Structured TEST_ONLY reference gate, not actual authorization or natural language.
function testOnly(x){return !!(x.directScopedApproval&&x.pinnedCandidate&&x.pinnedTree&&x.pinnedPlan&&x.independentVerifier&&x.syntheticPrivateFixture&&x.actualInstalledRules&&x.scopeOK&&x.currentGrant&&x.operationAuthorized&&!x.production&&!x.selfIssued)}
const testGrant={directScopedApproval:true,pinnedCandidate:true,pinnedTree:true,pinnedPlan:true,independentVerifier:true,syntheticPrivateFixture:true,actualInstalledRules:true,scopeOK:true,currentGrant:true,operationAuthorized:true,production:false,selfIssued:false};
assert.equal(testOnly(testGrant),true);
for(const k of Object.keys(testGrant))assert.equal(testOnly({...testGrant,[k]:!testGrant[k]}),false,k);
for(const p of ['START.md','SERVICE.md'])assert.ok(newBy.get(p).includes('TEST_ONLY_ADOPTED'));
assert.ok(newBy.get('BOOTSTRAP.md').includes('TEST_ONLY'));
function fixture(custom=false){
 const items=[],by={},dirs={'':'ROOT'};let n=0,locked=false,writes=0;
 function folder(p){if(dirs[p])return dirs[p];const parts=p.split('/'),name=parts.pop(),parentId=folder(parts.join('/')),id='D'+(++n);dirs[p]=id;items.push({id,name,parentId,kind:'folder',trashed:false});return id}
 function add(p,text){const parts=p.split('/'),name=parts.pop(),parentId=folder(parts.join('/')),id='F'+(++n),item={id,name,parentId,kind:'file',mime:'text/plain',trashed:false};items.push(item);by[id]={...item,text};return by[id]}
 const project=oldBy.get('context/project.md').replace('- project_id: UNASSIGNED','- project_id: P').replace('- status: UNINITIALIZED','- status: INITIALIZED').replace('- template_commit: Unknown','- template_commit: '+base).replace('- revision: 0','- revision: 15');
 for(const e of old.entries)add(e.path,e.path==='context/project.md'?project:e.path==='context/memory.md'?e.text+'\nSynthetic retained evidence EVD-001\n':custom&&e.path==='AGENTS.md'?e.text+'\nCustom rule\n':e.text);
 add('context/archive/older.md','synthetic historical record');
 add('maintenance/upgrade-U.json','{"format":"rule-upgrade-journal-v1","state":"EMPTY"}');
 const io={digest,listPage(parent,token){const a=items.filter(x=>x.parentId===parent),start=token?Number(token):0,end=Math.min(a.length,start+5);return {items:a.slice(start,end),complete:end===a.length,next:end===a.length?null:String(end)}},readFile:id=>by[id],writeText(id,v){assert.ok(locked);by[id].text=v;writes++},maintenanceVerified:()=>true,tryLock(){if(locked)return false;locked=true;return true},releaseLock(){locked=false}};
 const req={ownerManifestVerified:true,maintenanceVerified:true,projectId:'P',upgradeId:'U',journalPath:'maintenance/upgrade-U.json',timestamp:'2026-12-13T00:00:00Z'};
 const scan=()=>api.ScanUpgradeWorkspace(io,'ROOT',digest),assemble=()=>api.AssembleWorkspaceUpgrade(old,next,scan(),req,digest);
 return {io,scan,assemble,get writes(){return writes}};
}
const x=fixture(),before=x.scan(),a=x.assemble();assert.equal(a.status,'READY_FOR_PLAN');const p=engine.RuleUpgradePlan(a.input,digest);assert.equal(p.status,'REVIEW_REQUIRED');assert.equal(p.writeAuthorized,false);assert.equal(x.writes,0);
const approval={format:'owner-rule-upgrade-approval-v1',approved:true,projectId:'P',upgradeId:'U',planDigest:p.digest};
assert.equal(api.GuardedWorkspaceUpgrade(x.io,a,approval,'APPLY',engine.ExecuteRuleUpgrade).status,'APPLIED');
const applied=x.scan();assert.deepEqual(applied.files.map(z=>z.id),before.files.map(z=>z.id));
for(const b of before.files){const z=applied.files.find(v=>v.id===b.id);if(b.path==='context/project.md'){assert.ok(z.text.includes('- template_version: 0.2.22'));assert.ok(z.text.includes('- revision: 16'));}else if(rule(b.path))assert.equal(z.text,newBy.get(b.path));else if(!b.path.startsWith('maintenance/'))assert.equal(z.text,b.text,b.path);}
assert.equal(api.GuardedWorkspaceUpgrade(x.io,a,{...approval,format:'owner-rule-rollback-approval-v1'},'ROLLBACK',engine.ExecuteRuleUpgrade).status,'ROLLED_BACK');
const after=x.scan();for(const b of before.files){const z=after.files.find(v=>v.id===b.id);if(b.path==='context/project.md'){assert.ok(z.text.includes('- template_version: '+oldVersion));assert.ok(z.text.includes('- revision: 17'));}else if(!b.path.startsWith('maintenance/'))assert.equal(z.text,b.text,b.path);}
const y=fixture(true),bad=y.assemble();assert.equal(bad.status,'READY_FOR_PLAN');assert.equal(engine.RuleUpgradePlan(bad.input,digest).status,'BLOCKED');assert.equal(y.writes,0);
console.log(JSON.stringify({old:base,candidate:head,installedPaths:old.entries.length,actualTemplateOfflineApplyRollback:'PASS',customRuleBlocked:true,actualGD:false,actualAgent:false}));
}
exercise('384ea8275e244c8d34bcb3657549d614d5ad0586','0.2.19');
exercise('e55cd10700f46a101b19a8a8499736fd62a51dc2','0.2.20');
exercise('a45aee1e9b71e27fabb68d99604277dae940c2c8','0.2.21');
