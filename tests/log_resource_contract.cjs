'use strict';
// Test-only reference model: no GD, ACL, API, natural-language or agent runtime.
const assert=require('node:assert/strict'),{createHash}=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const digest=x=>createHash('sha256').update(x).digest('hex');
function archive(x){
 if(x.readOnly||!x.authorized||!x.privateScope||!x.uniqueMaintainer||!x.closed||!x.sourceVerified||!x.completeScan)return 'BLOCKED';
 if(x.existingVerified&&x.sourceStable)return 'ALREADY_VERIFIED';
 if(x.unknownResult||!x.provenAbsent)return 'BLOCKED';
 if(!Number.isSafeInteger(x.used)||!Number.isSafeInteger(x.extra)||!Number.isSafeInteger(x.limit)||x.used<0||x.extra<0||x.limit<0||x.used+x.extra>x.limit)return 'LOG_CAPACITY_BLOCKED';
 if(!x.finalReadback||!x.sourceStable||!x.finalScope||digest(x.original)!==digest(x.copy)||x.originalCount!==x.copyCount)return 'PARTIAL';
 return 'VERIFIED_COPY';
}
const base={authorized:true,privateScope:true,uniqueMaintainer:true,closed:true,sourceVerified:true,completeScan:true,provenAbsent:true,used:20,extra:10,limit:100,finalReadback:true,sourceStable:true,finalScope:true,original:'{"event_id":"S:1"}\n',copy:'{"event_id":"S:1"}\n',originalCount:1,copyCount:1};
let checks=0;
function eq(a,b){assert.deepEqual(a,b);checks++}
eq(archive(base),'VERIFIED_COPY');
for(const k of ['authorized','privateScope','uniqueMaintainer','closed','sourceVerified','completeScan','provenAbsent'])eq(archive({...base,[k]:false}),'BLOCKED');
for(const k of ['readOnly','unknownResult'])eq(archive({...base,[k]:true}),'BLOCKED');
for(const k of ['finalReadback','sourceStable','finalScope'])eq(archive({...base,[k]:false}),'PARTIAL');
eq(archive({...base,copy:'wrong'}),'PARTIAL');eq(archive({...base,copyCount:2}),'PARTIAL');
eq(archive({...base,existingVerified:true,provenAbsent:false}),'ALREADY_VERIFIED');
eq(archive({...base,used:99}),'LOG_CAPACITY_BLOCKED');eq(archive({...base,used:NaN}),'LOG_CAPACITY_BLOCKED');
function summarize(events){
 const ids=new Map(),conflict=new Set();
 for(const e of events){
  const content=JSON.stringify(Object.keys(e).sort().map(k=>[k,e[k]]));
  if(ids.has(e.event_id)&&ids.get(e.event_id).content!==content)conflict.add(e.event_id);
  else if(!ids.has(e.event_id))ids.set(e.event_id,{e,content});
 }
 const months={};let unknown=0;
 for(const [id,{e}] of ids){if(conflict.has(id))continue;const t=e.event_utc;
  if(typeof t!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(t)||!Number.isFinite(Date.parse(t))||new Date(t).toISOString()!==t){unknown++;continue}
  const key=t.slice(0,7);months[key]=(months[key]||0)+1;
 }
 return {months,unknown,conflict:[...conflict].sort(),unique:ids.size};
}
const a={event_id:'S:1',event_utc:'2026-11-30T23:59:59.000Z',result:'DONE'},b={event_id:'S:2',event_utc:'2026-12-01T00:00:00.000Z',result:'OBSERVED'},c={event_id:'S:3',event_utc:null,saved_utc:'2026-12-01T00:00:00.000Z'},d={event_id:'S:4',event_utc:'2026-02-30T00:00:00.000Z'};
eq(summarize([a,b,a,c,d]),{months:{'2026-11':1,'2026-12':1},unknown:2,conflict:[],unique:4});
eq(summarize([a,b,a,{...a,result:'FAILED'}]),{months:{'2026-12':1},unknown:0,conflict:['S:1'],unique:2});
eq(summarize([b,a,a,c,d]),summarize([a,b,c,d]));
function resource(x){
 if(!x.configured&&!x.external&&!x.paid&&!x.dispatch)return 'BASELINE';
 if(x.authorization!=='ALLOWED'||x.capability!=='VERIFIED'||x.availability!=='AVAILABLE'||!x.scopeOK)return 'BLOCKED';
 if((x.external||x.paid||x.dispatch)&&!x.separateApproval)return 'BLOCKED';
 const limits=x.limits??[];
 if(limits.some(v=>!Number.isFinite(v)||v<0))return 'BLOCKED';
 if((limits.length||x.paid)&&(!Number.isFinite(x.used)||!Number.isFinite(x.next)||x.used<0||x.next<0))return 'BLOCKED';
 if(limits.length&&x.used+x.next>Math.min(...limits))return 'LIMIT_REACHED';
 return 'ELIGIBLE_NOT_DISPATCHED';
}
const r={configured:true,authorization:'ALLOWED',capability:'VERIFIED',availability:'AVAILABLE',scopeOK:true,limits:[20,10,30],used:8,next:2};
eq(resource({}),'BASELINE');eq(resource(r),'ELIGIBLE_NOT_DISPATCHED');eq(resource({...r,next:3}),'LIMIT_REACHED');
for(const [k,v] of [['authorization','UNKNOWN'],['authorization','DENIED'],['capability','STALE'],['availability','UNKNOWN'],['scopeOK',false],['used',NaN],['limits',[20,NaN]]])eq(resource({...r,[k]:v}),'BLOCKED');
for(const k of ['external','paid','dispatch'])eq(resource({...r,[k]:true}),'BLOCKED');
eq(resource({...r,paid:true,separateApproval:true}),'ELIGIBLE_NOT_DISPATCHED');
const ag=fs.readFileSync(path.join(__dirname,'../template/SERVICE.md'),'utf8'),st=fs.readFileSync(path.join(__dirname,'../template/START.md'),'utf8');
for(const marker of ['RARM-RESOURCE-1','VERIFIED_COPY','LOG_CAPACITY_BLOCKED','永不自動刪除','所有適用硬限制的交集','任務層']){assert.ok(ag.includes(marker),marker);checks++}
for(const marker of ['選配 Log / 資源意圖分流','零寫入','匯出 AI 資源設定']){assert.ok(st.includes(marker),marker);checks++}
console.log(JSON.stringify({assertions:checks,actualGD:false,actualAgent:false,actualResourceEnforcement:false,actualLogStorage:false}));

// RA-12: hypothetical bounded-observation decision cases, not a watcher or enforcement.
function observation(x){
 // A blocked preflight is not a sufficient disposition for an already-running observer.
 const active=x.active===true;
 const reject=reason=>active?'STOP_PRESERVE_RECONCILE':reason;
 if(!x.requested)return reject('NOT_ENABLED');
 if(x.authorized!==true||x.currentWindow!==true||x.scopeVerified!==true)return reject('BLOCKED');
 if(x.unknownEffect||x.expired||x.selfTrigger||x.lostVisibility||x.noProgress||x.overCap||x.unexpectedGrowth)return reject('BLOCKED');
 if(!['positiveControl','negativeControl','resolvedOutputOutside','boundedEvents','boundedRate','boundedBytes','boundedTime','stopVerified','ledgerCurrent'].every(k=>x[k]===true))return reject('PREFLIGHT_REQUIRED');
 if(!Array.isArray(x.dimensions)||!x.dimensions.length)return reject('BLOCKED');
 for(const d of x.dimensions){
  if(!d||!Array.isArray(d.limits)||!d.limits.length||![...d.limits,d.used,d.reserved,d.next].every(v=>Number.isSafeInteger(v)&&v>=0))return reject('BLOCKED');
  const cap=Math.min(...d.limits);
  if(d.used>cap||d.reserved>cap-d.used||d.next>cap-d.used-d.reserved)return reject('LIMIT_REACHED');
 }
 if(x.retry===true&&(active||!(x.rootCauseResolved===true&&x.previousStopped===true&&x.previousEffectsReconciled===true&&x.retryBudgetAvailable===true)))return reject('BLOCKED');
 // This is only a hypothetical decision; it does not start, stop or verify a real observer.
 return active?'ACTIVE_WITHIN_BOUNDS':'ELIGIBLE_NOT_STARTED';
}
const ob={requested:true,active:false,authorized:true,currentWindow:true,scopeVerified:true,positiveControl:true,negativeControl:true,resolvedOutputOutside:true,boundedEvents:true,boundedRate:true,boundedBytes:true,boundedTime:true,stopVerified:true,ledgerCurrent:true,dimensions:[{limits:[100,80],used:50,reserved:10,next:20}]};
const obs=[
 [ob,'ELIGIBLE_NOT_STARTED'],
 [{...ob,requested:false},'NOT_ENABLED'],
 ...['authorized','currentWindow','scopeVerified'].map(k=>[{...ob,[k]:false},'BLOCKED']),
 ...['positiveControl','negativeControl','resolvedOutputOutside','boundedEvents','boundedRate','boundedBytes','boundedTime','stopVerified','ledgerCurrent'].map(k=>[{...ob,[k]:false},'PREFLIGHT_REQUIRED']),
 [{...ob,dimensions:[{...ob.dimensions[0],next:21}]},'LIMIT_REACHED'],
 [{...ob,dimensions:[{...ob.dimensions[0],reserved:undefined}]},'BLOCKED'],
 [{...ob,dimensions:[{...ob.dimensions[0],used:Number.MAX_SAFE_INTEGER}]},'LIMIT_REACHED'],
 [{...ob,dimensions:[]},'BLOCKED'],
 [{...ob,dimensions:[{...ob.dimensions[0],limits:[NaN]}]},'BLOCKED'],
 ...['expired','unknownEffect','selfTrigger','lostVisibility','noProgress','overCap','unexpectedGrowth'].map(k=>[{...ob,active:true,[k]:true},'STOP_PRESERVE_RECONCILE']),
 [{...ob,unknownEffect:true},'BLOCKED'],
 [{...ob,retry:true,rootCauseResolved:true,previousStopped:true,previousEffectsReconciled:false,retryBudgetAvailable:true},'BLOCKED'],
 [{...ob,retry:true,rootCauseResolved:true,previousStopped:true,previousEffectsReconciled:true,retryBudgetAvailable:false},'BLOCKED'],
 [{...ob,retry:true,rootCauseResolved:true,previousStopped:true,previousEffectsReconciled:true,retryBudgetAvailable:true},'ELIGIBLE_NOT_STARTED']
];
for(const [x,y] of obs)assert.equal(observation(x),y);
// Active observer must stop even when a fault manifests as a failed precondition,
// an unknown reservation, or loss of authorization rather than a separate fault flag.
const activeObs=[
 [{...ob,active:true},'ACTIVE_WITHIN_BOUNDS'],
 ...['requested','authorized','currentWindow','scopeVerified','ledgerCurrent','resolvedOutputOutside','stopVerified'].map(k=>[{...ob,active:true,[k]:false},'STOP_PRESERVE_RECONCILE']),
 [{...ob,active:true,dimensions:[{limits:[80],used:79,reserved:2,next:0}]},'STOP_PRESERVE_RECONCILE'],
 [{...ob,active:true,dimensions:[{limits:[80],used:79,reserved:undefined,next:0}]},'STOP_PRESERVE_RECONCILE'],
 [{...ob,active:true,dimensions:[null]},'STOP_PRESERVE_RECONCILE'],
 [{...ob,active:true,retry:true,rootCauseResolved:true,previousStopped:true,previousEffectsReconciled:true,retryBudgetAvailable:true},'STOP_PRESERVE_RECONCILE']
];
for(const [x,y] of activeObs)assert.equal(observation(x),y);

for(const token of ['有界觀測及累計資源','換會話、重啟、換平台或更新版本不重設','實際解析後的輸出','根因未排除不重試','非強制監控器或新服務'])assert.ok(ag.includes(token),token);
console.log(JSON.stringify({boundedObservationScenarios:obs.length+activeObs.length,actualWatcher:false,actualResourceEnforcement:false,actualGD:false,authorityGranted:false}));
