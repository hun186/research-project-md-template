'use strict';
// Offline inventory and structural reconciliation only. No network, writes or evidence attestation.
const fs=require('node:fs'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const BASE='384ea8275e244c8d34bcb3657549d614d5ad0586';
const sha=(v)=>createHash('sha256').update(v).digest('hex');
const hex40=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v),hex64=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const need=(v,code)=>{if(!v)throw Error(code)};
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:4*1024*1024});
function inventory(candidate){
 need(hex40(candidate),'CANDIDATE_SHA');need(git('rev-parse',candidate+'^{commit}').trim()===candidate,'CANDIDATE_COMMIT');
 const templateTree=git('rev-parse',candidate+':template').trim();
 const validation=git('show',candidate+':template/VALIDATION.md'),matrix=git('show',candidate+':docs/RESEARCH_ACCEPTANCE.md');
 const ids=[...validation.matchAll(/^(?:\|\s*([A-Z]+(?:-INT)?\d{2})\s*\||-\s+(S\d{2}):)/gm)].map(m=>m[1]||m[2]);
 need(ids.length>0&&new Set(ids).size===ids.length,'CASE_INVENTORY_DUPLICATE');
 const groups={};const mapped=[];
 for(const m of matrix.matchAll(/^\|\s*(G[1-7])\s+[^|]+\|\s*([^|]+)\|/gm)){
  need(!groups[m[1]],'GROUP_DUPLICATE');const members=[];
  for(const part of m[2].trim().replace(/\s*\+ service release gate$/,'').split(',')){
   const r=part.trim().match(/^([A-Z]+(?:-INT)?)(\d{2})(?:–([A-Z]+(?:-INT)?)?(\d{2}))?$/);
   need(r&&(!r[3]||r[3]===r[1]),'GROUP_RANGE');
   const lo=Number(r[2]),hi=Number(r[4]??r[2]);need(hi>=lo&&hi<=99,'GROUP_RANGE');
   for(let n=lo;n<=hi;n++)members.push(r[1]+String(n).padStart(2,'0'));
  }
  groups[m[1]]=members;mapped.push(...members);
 }
 need(Object.keys(groups).length===7,'GROUP_COUNT');
 need(mapped.length===ids.length&&new Set(mapped).size===mapped.length&&ids.every(id=>mapped.includes(id)),'CASE_GROUP_COVERAGE');
 return {base:BASE,candidate,template_tree:templateTree,ordinary:ids.filter(x=>!x.startsWith('S')).length,optional:ids.filter(x=>x.startsWith('S')).length,ids,groups};
}
const alias=v=>typeof v==='string'&&/^[A-Za-z0-9_.-]{1,80}$/.test(v);
function key(r){need(r&&alias(r.case_id)&&alias(r.variant)&&alias(r.platform)&&Number.isSafeInteger(r.repetition)&&r.repetition>0,'ROW_KEY');return JSON.stringify([r.case_id,r.variant,r.platform,r.repetition])}
const reason=v=>typeof v==='string'&&v.trim().length>0&&v.length<=4000;
const utc=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
function check(inv,planBytes,approvedDigest,report){
 need(hex64(approvedDigest)&&sha(planBytes)===approvedDigest,'PLAN_PIN_MISMATCH');
 const p=JSON.parse(planBytes);
 need(p.schema==='RARM-ACCEPTANCE-PLAN-1'&&p.base===inv.base&&p.candidate===inv.candidate&&p.template_tree===inv.template_tree,'PLAN_VERSION');
 need(Array.isArray(p.rows)&&p.rows.length>0&&p.rows.length<=10000,'PLAN_ROWS');
 const by=new Map(),cases=new Set();
 const modes=Object.fromEntries(['live','offline','excluded'].map(mode=>[mode,{planned:0,reported:0,pass:0}]));
 for(const r of p.rows){
  const k=key(r);need(inv.ids.includes(r.case_id)&&!by.has(k),'PLAN_CASE_OR_DUPLICATE');
  need(['live','offline','excluded'].includes(r.mode)&&reason(r.reason),'PLAN_SCOPE');
  need(r.mode==='excluded'?r.oracle_digest===null:hex64(r.oracle_digest),'PLAN_ORACLE');
  by.set(k,r);cases.add(r.case_id);modes[r.mode].planned++;
 }
 need(inv.ids.every(x=>cases.has(x)),'PLAN_INVENTORY_MISSING');
 need(report?.schema==='RARM-ACCEPTANCE-REPORT-1'&&report.candidate===inv.candidate&&report.plan_sha256===approvedDigest&&Array.isArray(report.rows)&&report.rows.length<=p.rows.length,'REPORT_VERSION');
 const seen=new Set(),repeats=new Set(),counts={PASS:0,FAIL:0,BLOCKED:0,NOT_RUN:0,'N/A':0},classes={independent_actual:0,offline_engine:0,hosted_ci:0,tool_observed:0,agent_reported:0,none:0};
 for(const r of report.rows){
  const k=key(r),pr=by.get(k);need(pr&&!seen.has(k),'REPORT_UNPLANNED_OR_DUPLICATE');seen.add(k);
  need(Object.hasOwn(counts,r.status)&&Object.hasOwn(classes,r.evidence_class)&&reason(r.reason),'REPORT_STATUS');
  need(pr.mode==='excluded'?r.status==='N/A':r.status!=='N/A','REPORT_EXCLUSION');
  need(Array.isArray(r.evidence_digests)&&r.evidence_digests.every(hex64),'EVIDENCE_DIGESTS');
  if(r.status==='PASS'){
   need(pr.mode!=='excluded'&&r.oracle_digest===pr.oracle_digest&&hex64(r.pre_digest)&&hex64(r.post_digest)&&r.evidence_digests.length>0&&utc(r.observed_at),'PASS_EVIDENCE');
   need(alias(r.session_alias)&&alias(r.verifier_alias)&&r.session_alias!==r.verifier_alias,'PASS_INDEPENDENCE_STRUCTURE');
   need(pr.mode==='live'?r.evidence_class==='independent_actual':['offline_engine','hosted_ci'].includes(r.evidence_class),'PASS_EVIDENCE_CLASS');
   if(pr.mode==='live'){
    const rk=JSON.stringify([r.case_id,r.variant,r.platform,r.session_alias]);need(!repeats.has(rk),'REUSED_LIVE_SESSION');repeats.add(rk);
   }
  }
  counts[r.status]++;classes[r.evidence_class]++;modes[pr.mode].reported++;if(r.status==='PASS')modes[pr.mode].pass++;
 }
 const missing=by.size-seen.size,inScope=modes.live.planned+modes.offline.planned;
 return {status:'STRUCTURE_CHECKED_NOT_VERIFIED',planned:by.size,reported:seen.size,missing,counts,classes,modes,inScope,allRowsReported:missing===0,allInScopeRowsReportedPass:inScope>0&&missing===0&&counts.PASS===inScope,actualEvidenceVerified:false,independenceVerified:false,releaseAuthorized:false};
}
module.exports={inventory,check,sha};
if(require.main===module){
 try{
  const [cmd,candidate,plan,digest,report]=process.argv.slice(2);
  if(cmd==='inventory'&&process.argv.length===4)console.log(JSON.stringify(inventory(candidate),null,2));
  else if(cmd==='check'&&process.argv.length===7){
   const inv=inventory(candidate),read=p=>{need(fs.statSync(p).size<=16*1024*1024,'INPUT_SIZE');return fs.readFileSync(p)};
   const result=check(inv,read(plan),digest,JSON.parse(read(report)));console.log(JSON.stringify(result,null,2));
  }else throw Error('USAGE');
 }catch(e){const safe=/^[A-Z_]+$/.test(e.message)?e.message:'INVALID_INPUT';console.error(safe);process.exitCode=1;}
}
