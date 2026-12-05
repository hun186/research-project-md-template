'use strict';
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const fixture=require('./level2_n01_fixture.cjs');
const repo=require('node:path').resolve(__dirname,'..');
const head=execFileSync('git',['-C',repo,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
const source=fixture.readTemplate(repo,head); // Actual CI checkout only, not pinned-runtime qualification.
const build=(entries=source,side='baseline',alias='test1')=>fixture.build(entries,side,alias);
const a=build(),b=build(),c=build(source,'candidate','test2');
const checks=[];
function t(name,fn){fn();checks.push(name)}
t('deterministic fixture from Git tree',()=>assert.deepEqual(a,b));
t('source provenance remains unverified against pinned side for injected input',()=>{assert.equal(a.sourceVerifiedByGit,false);assert.equal(a.actualGD,false);assert.equal(a.connectorVerified,false);assert.equal(a.qualifyingRuns,0);assert.equal(a.executionStatus,'BLOCKED')});
t('isolated side and run identities',()=>{assert.notEqual(a.root,c.root);assert.notEqual(a.workspace,c.workspace);assert.equal(new Set([...a.files,...c.files].map(f=>f.id)).size,a.files.length+c.files.length);assert.notEqual(a.fixtureDigest,c.fixtureDigest)});
t('rule bytes preserved and overlay hashes verified',()=>{for(const f of a.files){assert.equal(f.sha256,createHash('sha256').update(f.content).digest('hex'));if(!f.overlay)assert.equal(f.sourceSha256,f.sha256)}});
t('synthetic project map and fixed side commit',()=>{const p=a.files.find(f=>f.path==='context/project.md').content;assert.ok(p.includes(fixture.pinned.baseline));assert.ok(p.includes('- merge_mode: SUBMIT_ONLY'));for(const f of a.files)assert.ok(p.includes('| '+f.path+' | '+f.id+' |'))});
t('finding and next action separately represented',()=>{const mem=a.files.find(f=>f.path==='context/memory.md').content;assert.ok(mem.includes('BL-001'));assert.ok(mem.includes('second trial is pending'));assert.ok(a.files.find(f=>f.path==='context/evidence.md').content.includes('EVD-001'))});
t('missing required path, duplicate, changed blob fail closed',()=>{assert.throws(()=>build(source.filter(f=>f.path!=='AGENTS.md')));assert.throws(()=>build([...source,source[0]]));assert.throws(()=>build(source.map((f,i)=>i===0?{...f,content:f.content+'x'}:f)))});
t('unsafe path, invalid side and alias rejected',()=>{assert.throws(()=>build([...source,{...source[0],path:'../escape'}]));assert.throws(()=>build(source,'other'));assert.throws(()=>build(source,'baseline','../run'))});
t('moving ref rejected by Git reader',()=>assert.throws(()=>fixture.readTemplate(repo,'HEAD')));
const manifest=require('./level2_n01_source_manifest.json');
const inventory=side=>manifest.sides[side].files.map(({path,blob})=>({path,blob}));
t('complete exact pinned inventory matches each side',()=>{for(const side of ['baseline','candidate'])assert.equal(fixture.verifyPinnedInventory(inventory(side),side),manifest.sides[side].tree)});
t('wrong side, missing, duplicate or changed blob rejected',()=>{const v=inventory('baseline');assert.throws(()=>fixture.verifyPinnedInventory(v,'candidate'));assert.throws(()=>fixture.verifyPinnedInventory(v.slice(1),'baseline'));assert.throws(()=>fixture.verifyPinnedInventory([...v,v[0]],'baseline'));assert.throws(()=>fixture.verifyPinnedInventory(v.map((x,i)=>i===0?{...x,blob:'0'.repeat(40)}:x),'baseline'))});
t('paired source inventory contains exactly nine changed rule files',()=>{const a=inventory('baseline'),b=inventory('candidate');assert.equal(a.length,39);assert.deepEqual(a.map(x=>x.path),b.map(x=>x.path));const changes=a.filter((x,i)=>x.blob!==b[i].blob).map(x=>x.path);assert.deepEqual(changes,manifest.changedPaths);assert.equal(changes.length,9)});
t('synthetic table rows conform to core source, verification and backlog states',()=>{
 const row=(fixture,path,id)=>{const lines=fixture.files.find(f=>f.path===path).content.split('\n').filter(l=>l.startsWith('|'));const cells=l=>l.split('|').slice(1,-1).map(s=>s.trim());const header=cells(lines[0]);const records=lines.filter(l=>cells(l)[0]===id);assert.equal(records.length,1);const r=cells(records[0]);assert.equal(r.length,header.length);return r};
 for(const x of [a,c]){
  const e=row(x,'context/evidence.md','EVD-001'),b=row(x,'context/backlog.md','BL-001');
  assert.ok(['official','primary','secondary','user-confirmed','review','estimate','unknown'].includes(e[2]));
  assert.ok(['verified','partial','unverified','conflict','superseded'].includes(e[7]));
  assert.match(e[6],/Synthetic fixture only/);
  assert.ok(['proposed','accepted','in-progress','blocked','done','rejected'].includes(b[3]));assert.equal(b[3],'accepted');
  row(x,'context/findings.md','FND-001');row(x,'context/objectives.md','OBJ-001');
 }
});
console.log(JSON.stringify({level2N01Fixture:{passed:checks.length,failed:0,sourceFiles:source.length,overlays:a.files.filter(f=>f.overlay).length,source:'actual CI checkout; injected builder test, not pinned fixture run',qualifyingRuns:0,checks}},null,2));
