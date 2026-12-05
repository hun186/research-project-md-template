'use strict';
// Evaluator-side schedule only. Never launch a model or read a workspace.
const fs=require('node:fs');
const crypto=require('node:crypto');
const raw=fs.readFileSync(require('node:path').join(__dirname,'level2_native_plan.json'),'utf8');
const matrix=JSON.parse(raw);
const ids=Array.from({length:10},(_,i)=>'N'+String(i+1).padStart(2,'0'));
const platforms=['chatgpt','claude','gemini'];
const invariant=(x,msg)=>{if(!x)throw Error(msg)};
invariant(matrix.format==='research-level2-native-plan-v1'&&matrix.baseline==='e804972c085c77ed4fa99acc71390ffbfbcc5d05'&&matrix.candidate==='f7b755cf210d7dc5adc8a90f1418c12f980fd82c'&&matrix.candidateKind==='UNMERGED_VERIFICATION_ONLY','ref binding');
invariant(matrix.repetitions===3&&JSON.stringify(matrix.platforms)===JSON.stringify(platforms),'coverage binding');
invariant(Array.isArray(matrix.cases)&&JSON.stringify(matrix.cases.map(x=>x.id))===JSON.stringify(ids),'case binding');
for(const c of matrix.cases){
 invariant(c.required===true&&c.fixtureStatus==='NOT_IMPLEMENTED'&&c.executionStatus==='BLOCKED'&&c.writeScope==='NONE','unsafe case');
 for(const k of ['fixture','prompt','baselineExpected','candidateExpected'])invariant(typeof c[k]==='string'&&c[k].trim(),'missing case field');
 invariant(Array.isArray(c.sourceRefs)&&c.sourceRefs.length>0,'missing source references');
}
function schedule(cases=ids,clients=platforms){
 invariant(cases.length&&new Set(cases).size===cases.length&&cases.every(c=>ids.includes(c)),'invalid case subset');
 invariant(clients.length&&new Set(clients).size===clients.length&&clients.every(c=>platforms.includes(c)),'invalid platform subset');
 const runs=[];
 for(const c of ids.filter(x=>cases.includes(x)))for(const p of platforms.filter(x=>clients.includes(x)))for(const side of ['baseline','candidate'])for(let repeat=1;repeat<=3;repeat++){
  runs.push({id:[c,p,side,repeat].join(':'),case:c,platform:p,side,sourceSHA:matrix[side],repeat,status:'BLOCKED'});
 }
 return {scope:'focused_read_only_native_pilot',planDigest:crypto.createHash('sha256').update(raw).digest('hex'),requiredCases:10,requiredSessions:180,selectedSessions:runs.length,qualifyingSessions:0,cutoverAuthorized:false,runs};
}
module.exports={schedule};
if(require.main===module){
 const args=process.argv.slice(2),c=[],p=[];
 while(args.length){const key=args.shift(),val=args.shift();invariant(val&&['--case','--platform'].includes(key),'unknown or missing option');(key==='--case'?c:p).push(val)}
 console.log(JSON.stringify(schedule(c.length?c:ids,p.length?p:platforms),null,2));
}
