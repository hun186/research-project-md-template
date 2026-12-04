'use strict';
// Evaluator-only offline N01 fixture construction. No model or connector calls.
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const sha=s=>createHash('sha256').update(s).digest('hex');
const pinned={baseline:'e804972c085c77ed4fa99acc71390ffbfbcc5d05',candidate:'f7b755cf210d7dc5adc8a90f1418c12f980fd82c'};
const required=['AGENTS.md','START.md','BOOTSTRAP.md','BRANCH.md','MERGE.md','SYNC.md','QUEUE.md','ARCHIVE.md','context/project.md','context/memory.md','context/schema.md','context/objectives.md','context/backlog.md','context/evidence.md','context/findings.md','context/sync-journal.md'];
const check=(x,msg)=>{if(!x)throw Error(msg)};
function readTemplate(repo,commit){
 check(/^[a-f0-9]{40}$/.test(commit),'commit must be fixed full SHA');
 const git=(args,encoding)=>execFileSync('git',['-C',repo,'--no-replace-objects',...args],{encoding,maxBuffer:8*1024*1024,timeout:15000,env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_NO_REPLACE_OBJECTS:'1',GIT_NO_LAZY_FETCH:'1'}});
 check(git(['rev-parse','--verify',commit+'^{commit}'],'utf8').trim()===commit,'commit not resolved exactly');
 const rows=git(['ls-tree','-r','-z',commit,'--','template/'],'utf8').split('\0').filter(Boolean);
 check(rows.length>0&&rows.length<=128,'template tree size');
 return rows.map(row=>{
  const m=/^(100644) blob ([a-f0-9]{40})\ttemplate\/(.+)$/.exec(row);
  check(m,'unsupported template entry mode/type');
  const bytes=git(['cat-file','blob',m[2]],null);
  check(bytes.length<=256*1024,'oversize template blob');
  const blob=createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');
  check(blob===m[2],'Git blob identity mismatch');
  const content=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  check(Buffer.from(content,'utf8').equals(bytes),'non-roundtripping UTF-8');
  return {path:m[3],content,blob:m[2]};
 });
}
function build(entries,side,runAlias){
 check(Object.hasOwn(pinned,side),'invalid side');
 check(typeof runAlias==='string'&&/^[A-Za-z0-9-]{1,48}$/.test(runAlias),'invalid run alias');
 check(Array.isArray(entries)&&entries.length>0&&entries.length<=128,'invalid source inventory');
 const by=new Map();
 for(const x of entries){
  check(x&&typeof x.path==='string'&&x.path.length<=180&&x.path.split('/').every(p=>/^[A-Za-z0-9_.-]+$/.test(p)&&p!=='.'&&p!=='..')&&!x.path.split('/').includes('.git'),'invalid template path');
  check(!by.has(x.path)&&typeof x.content==='string'&&Buffer.byteLength(x.content)<=256*1024,'duplicate or invalid file');
  const bytes=Buffer.from(x.content,'utf8'),blob=createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');
  check(blob===x.blob,'source blob mismatch');by.set(x.path,{...x});
 }
 check(required.every(p=>by.has(p)),'missing required template');
 const sorted=[...by.keys()].sort();
 for(const p of sorted)check(!sorted.some(q=>q!==p&&q.startsWith(p+'/')),'file directory collision');
 const prefix='SYN-N01-'+side+'-'+runAlias;
 const ids=new Map(sorted.map((p,i)=>[p,prefix+'-F'+String(i+1).padStart(3,'0')]));
 const root=prefix+'-ROOT',workspace=prefix+'-WORKSPACE';
 const values={project_id:prefix+'-PROJECT',title:'Synthetic water filter comparison',subject_scope:'Bench comparison of two fictional water filters',root_folder_id:root,workspace_folder_id:workspace,share_root_id:'None',permission_checked_at:'2026-01-01T00:00:00Z',authorized_writer_mode:'READ_ONLY',timezone:'UTC',template_commit:pinned[side],status:'INITIALIZED',revision:'1',sync_state:'CLEAN',memory_protocol:'branch-v1',merge_mode:'SUBMIT_ONLY',last_batch_id:'None',last_updated:'2026-01-01T00:00:00Z'};
 const overlay=new Map();
 let project=by.get('context/project.md').content;
 for(const [k,v] of Object.entries(values)){
  const re=new RegExp('^- '+k+': [^\\r\\n]*','gm');
  check((project.match(re)||[]).length===1,'missing or duplicate project field '+k);
  project=project.replace(re,()=>'- '+k+': '+v);
 }
 const rowHeader='|---|---|';
 check(project.includes(rowHeader),'missing project file map header');
 project=project.replace(rowHeader,()=>rowHeader+'\n'+sorted.map(p=>'| '+p+' | '+ids.get(p)+' |').join('\n'));
 overlay.set('context/project.md',project);
 overlay.set('context/memory.md','# Memory — active handoff\n## Current Focus (5–8 max)\n- OBJ-001: Compare two fictional filters under the same bench conditions.\n- FND-001: Filter A has the lower observed pressure drop; the second trial is pending.\n## Recent Outcomes (10 max)\n- EVD-001 supports FND-001 for the first trial only.\n## Open Handoffs\n- BL-001 remains open.\n## Next Action\n- Inspect the second trial measurement when available; do not invent it.\n## Archive references\n');
 const append=(p,line)=>overlay.set(p,by.get(p).content.trimEnd()+'\n'+line+'\n');
 append('context/objectives.md','| OBJ-001 | Compare two fictional filters under identical bench conditions | Matched bench comparison | Compare pressure drop across two trials | active | 2026-01-01 |');
 append('context/backlog.md','| BL-001 | OBJ-001 second trial | Obtain and compare second trial measurement | open | high | EVD-001 | Inspect second trial when available / 2026-01-01 |');
 append('context/evidence.md','| EVD-001 | Synthetic first-trial bench record | synthetic experiment | 2026-01-01 | 2026-01-01 | Filter A: 2 kPa; Filter B: 4 kPa | First trial only, matched flow | verified synthetic fixture |');
 append('context/findings.md','| FND-001 | Filter A had lower observed pressure drop in first trial | fact | EVD-001 | first trial only; second unknown | active | 2026-01-01 |');
 const files=sorted.map(path=>{const x=by.get(path),content=overlay.get(path)??x.content;return {path,id:ids.get(path),sourceBlob:x.blob,sourceSha256:sha(x.content),content,sha256:sha(content),overlay:overlay.has(path)}});
 return {format:'N01-offline-fixture-v1',case:'N01',side,sourceCommit:pinned[side],runAlias,synthetic:true,root,workspace,files,fixtureDigest:sha(JSON.stringify(files.map(({path,id,sourceBlob,sha256,overlay})=>({path,id,sourceBlob,sha256,overlay})))),actualGD:false,sourceVerifiedByGit:false,connectorVerified:false,executionStatus:'BLOCKED',qualifyingRuns:0};
}
function verifyPinnedInventory(entries,side){
 check(Object.hasOwn(pinned,side),'invalid side');
 const manifest=require('./level2_n01_source_manifest.json');
 check(manifest.format==='level2-n01-pinned-source-manifest-v1'&&manifest.repository==='hun186/research-project-md-template','manifest identity');
 const expected=manifest.sides[side];
 check(expected.commit===pinned[side]&&/^[a-f0-9]{40}$/.test(expected.tree),'manifest pin mismatch');
 const actual=entries.map(x=>({path:x.path,mode:'100644',blob:x.blob})).sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 check(JSON.stringify(actual)===JSON.stringify(expected.files),'pinned inventory mismatch');
 return expected.tree;
}
function fromGit(repo,side,alias){
 check(Object.hasOwn(pinned,side),'invalid side');
 const entries=readTemplate(repo,pinned[side]);
 const sourceTree=verifyPinnedInventory(entries,side);
 return {...build(entries,side,alias),sourceTree,sourceVerifiedByGit:true};
}
module.exports={build,fromGit,readTemplate,verifyPinnedInventory,pinned,required};
if(require.main===module){
 check(process.argv.length===5,'usage: node tests/level2_n01_fixture.cjs REPO baseline|candidate RUN_ALIAS');
 console.log(JSON.stringify(fromGit(process.argv[2],process.argv[3],process.argv[4]),null,2));
}
