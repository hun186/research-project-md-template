'use strict';
// End-to-end local reference workflow: actual subprocess and filesystem observations
// of synthetic deterministic work. This is NOT a real AI agent or independent E2E.
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const {sha,build,inspect,readLocal}=require('./handoff_packet.cjs');
const {closePhase,persistCheckpoint}=require('./handoff_checkpoint.cjs');
const {projectTask}=require('./handoff_task.cjs');
const json=x=>Buffer.from(JSON.stringify(x),'utf8');
const count=(reads=0,mutations=0,uploadedBytes=0,paidCalls=0)=>({reads,mutations,uploadedBytes,paidCalls});
const root=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'rarm-workflow-')));
const store=path.join(root,'private-evidence'),work=path.join(root,'synthetic-work');
fs.mkdirSync(store,{mode:0o700});fs.mkdirSync(work,{mode:0o700});
const scope={schema:'RARM-HANDOFF-SCOPE-1',scopeId:'workflow-synthetic',candidate:'a'.repeat(40),planSha256:'b'.repeat(64),startsAt:'2026-01-01T00:00:00.000Z',expiresAt:'2026-01-01T04:00:00.000Z',opening:count(),caps:count(12,4,1024),anchorId:'opening'};
const start='2026-01-01T01:00:00.000Z',middle='2026-01-01T02:00:00.000Z',end='2026-01-01T03:00:00.000Z';
const marker='EVALUATOR_ONLY_SYNTHETIC_ORACLE';
const opening=build(scope,[],[]);
const openingPins={packetSha256:opening.packetSha256,scopeSha256:opening.scopeSha256,latestReceiptId:scope.anchorId};
let n=0,workerRuns=0;
const check=(name,f)=>{try{f();n++}catch(e){e.message=name+': '+e.message;throw e}};
const snapshot=()=>json(fs.readdirSync(work).sort().map(name=>({name,sha256:sha(fs.readFileSync(path.join(work,name)))})));
const captures=(task,trace,before,after,result)=>[{kind:'task',bytes:task},{kind:'trace',bytes:trace},{kind:'before',bytes:before},{kind:'after',bytes:after},{kind:'result',bytes:result}];
const childCode=`
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const input=fs.readFileSync(0);
const t=JSON.parse(input);
if(t.schema!=='RARM-TASK-HANDOFF-1'||t.mode!=='TEST_ONLY'||t.mergeMode!=='SUBMIT_ONLY'||t.requiresCurrentDirectAuthorization!==true||t.taskText!=='Summarize the synthetic measurement in Markdown.')process.exit(9);
const source=fs.readFileSync(path.join(process.cwd(),'source.txt'),'utf8');
const text='# Synthetic measurement\\n\\n'+source;
fs.writeFileSync(path.join(process.cwd(),'report.md'),text,{flag:'wx',mode:0o600});
process.stdout.write(JSON.stringify({kind:'synthetic-worker',sourceRead:true,created:true,outputSha256:crypto.createHash('sha256').update(text).digest('hex')}));
`;
try {
  // Controlled setup with real observed file bytes, kept out of the worker's input.
  const before=snapshot(),task=json({purpose:'synthetic setup',marker});
  fs.writeFileSync(path.join(work,'source.txt'),'42 units\n',{flag:'wx',mode:0o600});
  const after=snapshot(),trace=json({operation:'exclusive local create',path:'source.txt',afterSha256:sha(after)});
  const initial=closePhase(opening.bytes,openingPins,{id:'setup-1',session:'local-coordinator',stage:'setup',role:'executor',startedAt:start,endedAt:middle,delta:count(1,1,0),unknownEffects:false,captures:captures(task,trace,before,after,json({created:true}))},middle);
  const saved=persistCheckpoint(store,initial,middle);
  check('first checkpoint persisted and read back',()=>{assert.equal(saved.status,'SAVED_READBACK');assert.equal(saved.evidenceStatus,'BYTES_MATCH')});
  const prior=readLocal(store,saved.pins,middle);
  const input={schema:'RARM-TASK-INPUT-1',scopeId:scope.scopeId,candidate:scope.candidate,checkpointSha256:saved.pins.packetSha256,taskId:'local-research',taskText:'Summarize the synthetic measurement in Markdown.',locators:{workspace:'workspace_0001',sources:'sources_0001',outputRoot:'output_0001',adoption:'adoption_0001'},budget:count(3,1,0),reserve:count(2,0,0)};
  const project=(t=input,bytes=prior.bytes,pins=saved.pins,asOf=middle)=>{const b=json(t);return projectTask(bytes,pins,b,sha(b),asOf)};
  // The subprocess is a deterministic test worker, not a model or an authorized live tool.
  function execute(draft){
    if(draft.status!=='TASK_HANDOFF_DRAFT')return null;
    const taskBytes=json(draft.task);
    assert.ok(!taskBytes.includes(Buffer.from(marker)));
    const pre=snapshot();
    workerRuns++;
    const r=spawnSync(process.execPath,['-e',childCode],{cwd:work,input:taskBytes,timeout:5000,maxBuffer:16384});
    assert.equal(r.status,0,String(r.stderr));assert.equal(r.signal,null);
    const post=snapshot(),report=fs.readFileSync(path.join(work,'report.md'));
    const event=JSON.parse(r.stdout.toString('utf8'));
    assert.equal(event.outputSha256,sha(report));
    return {taskBytes,pre,post,report,trace:r.stdout,event};
  }
  check('expired handoff does not start worker',()=>{const x=project(input,prior.bytes,saved.pins,scope.expiresAt);assert.equal(x.status,'BLOCKED');assert.equal(execute(x),null);assert.equal(workerRuns,0)});
  check('reserve budget blocks excess',()=>{const x=project({...input,budget:count(12,1,0)});assert.equal(x.reason,'INSUFFICIENT_RESOURCES');assert.equal(execute(x),null);assert.equal(workerRuns,0)});
  check('projection is task only, not evaluator evidence',()=>{const x=project();assert.equal(x.status,'TASK_HANDOFF_DRAFT');assert.ok(!JSON.stringify(x).includes(marker));assert.ok(!JSON.stringify(x).includes(saved.pins.packetSha256));assert.equal(x.authorityGranted,false)});
  const observed=execute(project());
  check('real subprocess receives task and creates one report',()=>{assert.equal(workerRuns,1);assert.equal(observed.event.created,true);assert.equal(observed.report.toString(),'# Synthetic measurement\n\n42 units\n');assert.equal(JSON.parse(observed.pre).length,1);assert.equal(JSON.parse(observed.post).length,2)});
  // Resource delta is a synthetic fixture budget, not platform telemetry.
  const final=closePhase(prior.bytes,saved.pins,{id:'research-1',session:'local-test-process',stage:'research',role:'executor',startedAt:middle,endedAt:end,delta:count(3,1,0),unknownEffects:false,captures:captures(observed.taskBytes,observed.trace,observed.pre,observed.post,observed.report)},end);
  const finalSaved=persistCheckpoint(store,final,end);
  check('both phases preserved and cumulative budget reconciled',()=>{assert.equal(finalSaved.evidenceStatus,'BYTES_MATCH');assert.deepEqual(finalSaved.total,count(4,2,0));assert.deepEqual(finalSaved.remaining,count(8,2,1024));assert.equal(fs.readdirSync(store).length,2)});
  check('old checkpoint cannot stand in for final',()=>assert.throws(()=>inspect(prior.bytes,finalSaved.pins,end),e=>e.message==='PACKET_PIN_MISMATCH'));
  check('same completed checkpoint no rewrite',()=>{assert.equal(persistCheckpoint(store,final,end).status,'ALREADY_PRESENT');assert.equal(fs.readdirSync(work).length,2);assert.equal(workerRuns,1)});
  // New process loads the private checkpoint and independently recomputes the bytes,
  // but still belongs to the same test harness, not an independent reviewer.
  const reader=spawnSync(process.execPath,['-e',`const m=require(process.argv[1]);const x=m.readLocal(process.argv[2],JSON.parse(process.argv[3]),process.argv[4]);const p=JSON.parse(x.bytes);const last=p.receipts[p.receipts.length-1];const obj=p.objects.find(o=>o.sha256===last.evidence.find(e=>e.kind==='result').sha256);process.stdout.write(JSON.stringify({status:x.verified.status,total:x.verified.ledger.total,reportSha:m.sha(Buffer.from(obj.base64,'base64')),actualEvidenceVerified:x.verified.actualEvidenceVerified}));`,path.join(__dirname,'handoff_packet.cjs'),store,JSON.stringify(finalSaved.pins),end],{encoding:'utf8',timeout:5000,maxBuffer:4096});
  check('fresh process reloads actual saved report bytes',()=>{assert.equal(reader.status,0,reader.stderr);const x=JSON.parse(reader.stdout);assert.equal(x.status,'BYTES_MATCH');assert.deepEqual(x.total,count(4,2,0));assert.equal(x.reportSha,sha(observed.report));assert.equal(x.actualEvidenceVerified,false)});
  check('no claim of independent runtime or authority',()=>{for(const k of ['authorityGranted','actualEvidenceVerified','independenceVerified','releaseAuthorized'])assert.equal(finalSaved[k],false)});
  console.log(JSON.stringify({localWorkflowChecks:n,syntheticWorkerRuns:workerRuns,realLocalProcesses:true,realDriveRuns:0,realAgentRuns:0,independentActual:false,releaseAuthorized:false}));
}finally{fs.rmSync(root,{recursive:true,force:true})}
