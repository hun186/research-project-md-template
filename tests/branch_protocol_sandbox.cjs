// In-memory reference model; not a Google Drive adapter or production merger.
function runSandbox(){
 const copy=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),ok=(v)=>{if(!v)throw Error("assertion failed")};
 const fresh=()=>({rev:15,state:"CLEAN",records:{"FND-001":{a:0,b:0}},bundles:{},mrs:{},receipts:{},journal:null,owner:null});
 const add=(id,topic,extra={})=>({type:"add",id:`TMP-${id}-1`,value:{topic,...extra}});
 const upd=(field,base,value)=>({type:"update",id:"FND-001",field,base,value});
 const b=(id,ops,extra={})=>({id,project:"P",base:15,ops,deps:[],...extra});
 function save(s,x){if(s.bundles[x.id]){ok(eq(s.bundles[x.id].data,x));return;}s.bundles[x.id]={data:copy(x),sealed:false};}
 function seal(s,id){ok(s.bundles[id]);s.bundles[id].sealed=true;}
 function submit(s,id,mr=id){ok(s.bundles[id]?.sealed);if(s.mrs[mr])ok(s.mrs[mr]===id);else s.mrs[mr]=id;}
 function pub(s,x,mr=x.id){save(s,x);seal(s,x.id);submit(s,x.id,mr);}
 // External exclusive grant is assumed, not a Drive locking implementation.
 function grant(s,id,exclusive){if(!exclusive||s.owner!==null)return false;s.owner=id;return true;}
 function ready(){const s=fresh();ok(grant(s,"M",true));return s;}
 function start(s,mr,owner="M"){
   if(!owner||s.owner!==owner)return "SUBMIT_ONLY";
   if(s.journal||s.state!=="CLEAN")return "RECOVER";
   const id=s.mrs[mr],w=s.bundles[id];if(!w?.sealed)return "UNSEALED";
   if(s.receipts[id])return "DUPLICATE";
   const x=w.data;if(x.project!=="P"||x.base>s.rev)return "INVALID";
   if(x.deps.some(d=>!s.receipts[d]))return "DEPENDENCY";
   if(x.supersedes&&s.receipts[x.supersedes])return "REBASE";
   if(Object.values(s.mrs).some(i=>s.bundles[i].data.supersedes===id))return "SUPERSEDED";
   const target=copy(s.records),map={};for(const d of x.deps)Object.assign(map,s.receipts[d].map);
   const reserved=new Set(Object.keys(target));
   for(const o of x.ops.filter(o=>o.type==="add")){
     if(!o.id.startsWith(`TMP-${id}-`)||map[o.id])return "CONFLICT";
     const dup=Object.keys(target).find(k=>eq(target[k],o.value));if(dup){map[o.id]=dup;continue;}
     let n=1;while(reserved.has("FND-"+String(n).padStart(3,"0")))n++;const k="FND-"+String(n).padStart(3,"0");reserved.add(k);map[o.id]=k;
   }
   function remap(v){if(typeof v==="string"&&v.startsWith("TMP-")){if(!map[v])throw Error("missing TMP");return map[v];}if(Array.isArray(v))return v.map(remap);if(v&&typeof v==="object")return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,remap(x)]));return v;}
   for(const o of x.ops){
     if(o.blocked)return "CONFLICT";
     let v;try{v=remap(o.value);}catch{return "CONFLICT";}
     if(o.type==="add"){const k=map[o.id];if(target[k]&&!eq(target[k],v))return "CONFLICT";target[k]=v;}
     else if(o.type==="update"){if(!target[o.id]||!Object.hasOwn(o,"base"))return "CONFLICT";const old=target[o.id][o.field];if(!eq(old,o.base)&&!eq(old,v))return "CONFLICT";target[o.id][o.field]=v;}
     else return "CONFLICT";
   }
   s.journal={id,base:s.rev,result:s.rev+Number(!eq(target,s.records)),before:copy(s.records),target,map,stage:0};return "START";
 }
 function step(s,owner="M"){
   ok(s.owner===owner&&s.journal);const j=s.journal;
   if(j.stage===0){s.state="IN_PROGRESS";s.last=j.id;}
   else if(j.stage===1){if(!eq(s.records,j.before)&&!eq(s.records,j.target))return "CONFLICT";s.records=copy(j.target);}
   else if(j.stage===2){if(!eq(s.records,j.target))return "CONFLICT";s.rev=j.result;s.state="CLEAN";s.last=j.id;}
   else if(j.stage===3){if(!eq(s.records,j.target)||s.rev!==j.result||s.last!==j.id)return "CONFLICT";const r={base:j.base,result:j.result,map:j.map};if(s.receipts[j.id]&&!eq(s.receipts[j.id],r))return "CONFLICT";s.receipts[j.id]=copy(r);}
   else{s.journal=null;return "DONE";}j.stage++;return "NEXT";
 }
 function finish(s,owner="M"){while(s.journal)if(step(s,owner)==="CONFLICT")return "CONFLICT";return "DONE";}
 function merge(s,id,owner="M"){const r=start(s,id,owner);return r==="START"?finish(s,owner):r;}
 const tests=[];let schedules=0;
 function t(name,f){try{f();tests.push({name,status:"PASS"});}catch(e){tests.push({name,status:"FAIL",error:e.message});}}
 t("Legacy lost update (negative control)",()=>{let main={rev:15,items:[]};const a=copy(main),c=copy(main);a.items.push("A");c.items.push("B");a.rev++;c.rev++;main=a;main=c;ok(main.items.length===1&&main.rev===16);});
 t("All 20 two-writer submission interleavings",()=>{function walk(a,c,seq){if(a===3&&c===3){const s=fresh(),xs={A:b("A",[add("A","A")]),B:b("B",[add("B","B")])},i={A:0,B:0};for(const id of seq){[()=>save(s,xs[id]),()=>seal(s,id),()=>submit(s,id)][i[id]++]();ok(s.rev===15&&Object.keys(s.records).length===1&&!s.journal);}ok(Object.keys(s.mrs).length===2);schedules++;return;}if(a<3)walk(a+1,c,[...seq,"A"]);if(c<3)walk(a,c+1,[...seq,"B"]);}walk(0,0,[]);ok(schedules===20);});
 t("No exclusivity, submit only",()=>{const s=fresh();pub(s,b("A",[add("A","A")]));ok(!grant(s,"M",false)&&merge(s,"A")==="SUBMIT_ONLY"&&s.rev===15);});
 t("Second merger denied by simulated external grant",()=>{const s=ready();pub(s,b("A",[add("A","A")]));ok(!grant(s,"N",true)&&merge(s,"A","N")==="SUBMIT_ONLY");});
 t("Distinct formal IDs in both merge orders",()=>{for(const order of [["A","B"],["B","A"]]){const s=ready();for(const id of order)pub(s,b(id,[add(id,id)]));for(const id of order)ok(merge(s,id)==="DONE");ok(s.rev===17&&Object.keys(s.records).length===3&&s.receipts.A.map["TMP-A-1"]!==s.receipts.B.map["TMP-B-1"]);}});
 t("Same bundle, different MR, idempotent",()=>{const s=ready(),x=b("A",[add("A","A")]);pub(s,x);pub(s,x,"retry");ok(merge(s,"A")==="DONE"&&merge(s,"retry")==="DUPLICATE"&&s.rev===16);});
 t("Exact duplicate is a no-op with receipt",()=>{const s=ready();for(const id of ["A","B"])pub(s,b(id,[add(id,"same")]));ok(merge(s,"A")==="DONE"&&merge(s,"B")==="DONE"&&s.rev===16&&s.receipts.A.map["TMP-A-1"]===s.receipts.B.map["TMP-B-1"]);});
 t("Distinct observation dates retained",()=>{const s=ready();for(const id of ["A","B"])pub(s,b(id,[add(id,"same",{date:id})]));merge(s,"A");merge(s,"B");ok(Object.keys(s.records).length===3);});
 t("Stale base, disjoint fields merge",()=>{const s=ready();pub(s,b("A",[upd("a",0,1)]));pub(s,b("B",[upd("b",0,2)]));ok(merge(s,"A")==="DONE"&&merge(s,"B")==="DONE"&&s.records["FND-001"].a===1&&s.records["FND-001"].b===2);});
 t("Same field conflict blocks entire batch",()=>{const s=ready();pub(s,b("A",[upd("a",0,1)]));pub(s,b("B",[add("B","new"),upd("a",0,2)]));merge(s,"A");const old=copy(s.records);ok(merge(s,"B")==="CONFLICT"&&eq(old,s.records)&&s.rev===16);});
 t("Same proposed value no-op",()=>{const s=ready();for(const id of ["A","B"])pub(s,b(id,[upd("a",0,1)]));merge(s,"A");ok(merge(s,"B")==="DONE"&&s.rev===16);});
 t("Unsealed bundle rejected",()=>{const s=ready();save(s,b("A",[add("A","A")]));let denied=false;try{submit(s,"A");}catch{denied=true;}ok(denied&&merge(s,"A")==="UNSEALED");});
 t("Sealed bundle cannot be overwritten",()=>{const s=fresh();pub(s,b("A",[add("A","A")]));let denied=false;try{save(s,b("A",[add("A","B")]));}catch{denied=true;}ok(denied);});
 t("Missing and cyclic dependencies blocked",()=>{const s=ready();pub(s,b("A",[add("A","A")],{deps:["B"]}));pub(s,b("B",[add("B","B")],{deps:["A"]}));ok(merge(s,"A")==="DEPENDENCY"&&merge(s,"B")==="DEPENDENCY");});
 t("Dependency resolves temporary reference",()=>{const s=ready();pub(s,b("A",[add("A","A")]));pub(s,b("B",[add("B","B",{ref:"TMP-A-1"})],{deps:["A"]}));ok(merge(s,"B")==="DEPENDENCY");merge(s,"A");ok(merge(s,"B")==="DONE"&&s.records[s.receipts.B.map["TMP-B-1"]].ref===s.receipts.A.map["TMP-A-1"]);});
 t("Unresolved temporary reference blocked",()=>{const s=ready();pub(s,b("A",[add("A","A",{ref:"TMP-X-1"})]));ok(merge(s,"A")==="CONFLICT");});
 t("Opposing evidence coexists",()=>{const s=ready();pub(s,b("A",[add("A","H",{stance:"support"})]));pub(s,b("B",[add("B","H",{stance:"oppose"})]));merge(s,"A");merge(s,"B");ok(Object.values(s.records).filter(x=>x.topic==="H").length===2);});
 t("Explicit semantic/authority gate blocks batch",()=>{const s=ready();pub(s,b("A",[add("A","A"),{...upd("b",0,1),blocked:true}]));ok(merge(s,"A")==="CONFLICT"&&Object.keys(s.records).length===1);});
 t("Unknown base and wrong project blocked",()=>{const s=ready();pub(s,b("A",[{type:"update",id:"FND-001",field:"a",value:1}]));pub(s,b("B",[add("B","B")],{project:"OTHER"}));ok(merge(s,"A")==="CONFLICT"&&merge(s,"B")==="INVALID");});
 t("Superseded pending bundle not replayed",()=>{const s=ready();pub(s,b("A",[add("A","old")]));pub(s,b("B",[add("B","new")],{supersedes:"A"}));ok(merge(s,"A")==="SUPERSEDED"&&merge(s,"B")==="DONE");});
 t("Replacement of merged bundle requires rebase",()=>{const s=ready();pub(s,b("A",[add("A","old")]));merge(s,"A");pub(s,b("B",[add("B","new")],{supersedes:"A"}));ok(merge(s,"B")==="REBASE");});
 t("Crash at each of five durable boundaries",()=>{for(let n=0;n<=4;n++){let s=ready();pub(s,b("A",[add("A","A")]));ok(start(s,"A")==="START");for(let k=0;k<n;k++)step(s);s=copy(s);s.owner=null;ok(grant(s,"R",true)&&finish(s,"R")==="DONE"&&s.rev===16&&s.receipts.A&&!s.journal&&merge(s,"A","R")==="DUPLICATE");}});
 t("IN_PROGRESS blocks next MR",()=>{const s=ready();for(const id of ["A","B"])pub(s,b(id,[add(id,id)]));start(s,"A");step(s);ok(s.state==="IN_PROGRESS"&&start(s,"B")==="RECOVER");finish(s);ok(merge(s,"B")==="DONE");});
 t("CLEAN before receipt, no double revision",()=>{const s=ready();pub(s,b("A",[add("A","A")]));start(s,"A");for(let i=0;i<3;i++)step(s);ok(s.state==="CLEAN"&&s.rev===16&&!s.receipts.A);s.owner=null;grant(s,"R",true);finish(s,"R");ok(s.rev===16&&s.receipts.A.result===16);});
 t("Unexpected external write during recovery preserved",()=>{const s=ready();pub(s,b("A",[add("A","A")]));start(s,"A");step(s);s.records["FND-001"].a=99;ok(step(s)==="CONFLICT"&&s.records["FND-001"].a===99);});
 t("Receipt pending journal blocks next merge",()=>{const s=ready();for(const id of ["A","B"])pub(s,b(id,[add(id,id)]));start(s,"A");for(let i=0;i<4;i++)step(s);ok(s.receipts.A&&s.journal&&start(s,"B")==="RECOVER");finish(s);ok(merge(s,"B")==="DONE");});
 t("Pure read and branch submit do not advance revision",()=>{const s=fresh();copy(s.records);pub(s,b("A",[add("A","A")]));ok(s.rev===15&&s.state==="CLEAN"&&!s.journal);});
 return {passed:tests.filter(x=>x.status==="PASS").length,failed:tests.filter(x=>x.status==="FAIL").length,schedules,tests};
}
const result=runSandbox();
console.log(JSON.stringify(result,null,2));
if(result.failed)process.exitCode=1;

// Reference model of scoped, verified inputs and byte budgets; not real retrieval or token measurement.
function compactionModel(){
 function plan(input){
  const rows=input.records,by=new Map();
  if(!Array.isArray(rows)||!Number.isSafeInteger(input.budget)||input.budget<0)return {state:"BLOCKED",reason:"INPUT"};
  for(const r of rows){
   if(!r||typeof r.id!=="string"||by.has(r.id)||!Number.isSafeInteger(r.bytes)||r.bytes<0||!Array.isArray(r.refs))return {state:"BLOCKED",reason:"IDENTITY"};
   by.set(r.id,r);
  }
  if(!input.stable||!input.journalComplete||!input.scopeVerified)return {state:"BLOCKED",reason:"SNAPSHOT"};
  const chosen=new Set(),required=new Set([...(input.required??[]),...rows.filter(r=>r.mandatory||r.protected).map(r=>r.id)]);
  function closure(seeds){
   const result=new Set(),todo=[...seeds];
   for(let i=0;i<todo.length;i++){
    const id=todo[i];if(result.has(id))continue;
    const r=by.get(id);
    if(!r||!r.verified||!r.readable||!r.inScope)return null;
    result.add(id);todo.push(...r.refs);
   }
   return result;
  }
  const core=closure(required);
  if(!core)return {state:"BLOCKED",reason:"REQUIRED_REFERENCE"};
  const bytes=set=>[...set].reduce((sum,id)=>sum+by.get(id).bytes,0);
  const sorted=set=>[...set].sort();
  if(bytes(core)>input.budget)return {state:"EXPAND_OR_NARROW",required:sorted(core),bytes:bytes(core),canPropose:false};
  for(const id of core)chosen.add(id);
  const skipped=[];
  for(const id of input.optional??[]){
   if(chosen.has(id))continue;
   const next=closure([id]);if(!next){skipped.push(id);continue}
   const union=new Set([...chosen,...next]);
   if(bytes(union)>input.budget){skipped.push(id);continue}
   for(const v of next)chosen.add(v);
  }
  const omitted=rows.filter(r=>!chosen.has(r.id));
  const canPropose=input.compactionRequested===true&&input.referenceCensusComplete===true&&omitted.every(r=>r.verified&&r.readable&&r.inScope&&r.originalPreserved&&r.locatorVerified);
  return {state:"READ_PLAN",required:sorted(core),selected:sorted(chosen),bytes:bytes(chosen),skipped,canPropose,mainWriteAuthorized:false};
 }
 const rows=[],ok=(x)=>{if(!x)throw Error("assertion")},test=(name,f)=>{try{f();rows.push({name,status:"PASS"})}catch(e){rows.push({name,status:"FAIL",error:e.message})}};
 const rec=(id,extra={})=>({id,bytes:10,refs:[],verified:true,readable:true,inScope:true,originalPreserved:true,locatorVerified:true,...extra});
 const base={records:[rec("rules",{mandatory:true}),rec("finding",{refs:["evidence","counter"]}),rec("evidence"),rec("counter"),rec("risk",{protected:true}),rec("old")],required:["finding"],optional:["old"],budget:50,stable:true,journalComplete:true,scopeVerified:true,referenceCensusComplete:true,compactionRequested:true};
 const run=x=>plan({...base,...x});
 test("mandatory reference closure preserves counterevidence and open risk",()=>{const r=run({});ok(r.state==="READ_PLAN"&&r.selected.length===5&&r.selected.includes("counter")&&r.selected.includes("risk")&&!r.selected.includes("old"))});
 test("budget cannot remove required evidence",()=>{const r=run({budget:40});ok(r.state==="EXPAND_OR_NARROW"&&r.required.length===5&&!r.canPropose)});
 test("missing required reference blocks",()=>ok(run({records:base.records.filter(r=>r.id!=="counter")}).reason==="REQUIRED_REFERENCE"));
 test("unverified required reference blocks",()=>ok(run({records:base.records.map(r=>r.id==="evidence"?{...r,verified:false}:r)}).reason==="REQUIRED_REFERENCE"));
 test("wrong scope or unreadable required source blocks",()=>{for(const change of [{inScope:false},{readable:false}])ok(run({records:base.records.map(r=>r.id==="counter"?{...r,...change}:r)}).reason==="REQUIRED_REFERENCE")});
 test("cyclic valid references terminate and are retained",()=>{const r=run({records:base.records.map(r=>r.id==="evidence"?{...r,refs:["finding"]}:r)});ok(r.state==="READ_PLAN"&&r.required.length===5)});
 test("optional reference closure is admitted only as a whole",()=>{const r=run({budget:60,records:[...base.records.map(r=>r.id==="old"?{...r,refs:["more"]}:r),rec("more")]});ok(r.selected.length===5&&r.skipped.includes("old"))});
 test("optional unreadable history does not become verified",()=>{const r=run({budget:100,records:base.records.map(r=>r.id==="old"?{...r,readable:false}:r)});ok(r.state==="READ_PLAN"&&!r.selected.includes("old")&&!r.canPropose)});
 test("partial reference census forbids compaction proposal",()=>ok(!run({referenceCensusComplete:false}).canPropose));
 test("unverified original locator or preservation blocks proposal",()=>{for(const change of [{locatorVerified:false},{originalPreserved:false}])ok(!run({records:base.records.map(r=>r.id==="old"?{...r,...change}:r)}).canPropose)});
 test("unstable or pending journal blocks planning",()=>{ok(run({stable:false}).reason==="SNAPSHOT");ok(run({journalComplete:false}).reason==="SNAPSHOT")});
 test("duplicate ID blocks rather than choosing newest",()=>ok(run({records:[...base.records,rec("old")]}).reason==="IDENTITY"));
 test("pure reading never proposes persistent compaction",()=>ok(!run({compactionRequested:false}).canPropose));
 test("eligible proposal is not Main write authorization",()=>{const r=run({});ok(r.canPropose&&!r.mainWriteAuthorized)});
 return {passed:rows.filter(x=>x.status==="PASS").length,failed:rows.filter(x=>x.status==="FAIL").length,tests:rows};
}
const compactionResult=compactionModel();
console.log(JSON.stringify({compactionEvidence:compactionResult},null,2));
if(compactionResult.failed)process.exitCode=1;

// Maintenance intent/state reference model; not natural-language or live GD verification.
function maintenanceRoutingModel(){
 const route=x=>{
   if(x.readOnly||x.quoted||x.negated)return "CHECK_ONLY";
   if(!x.maintenance)return "RESUME";
   if(!x.bound||!x.verified||!x.sourceMerged)return "BLOCKED";
   if(x.pending)return x.compatible&&x.authorized?"RESUME_CANDIDATE":"BLOCKED";
   if(x.state==="adopted"){
     if(x.migrationOnly)return "ALREADY_ADOPTED";
     if(!x.applicable)return "NO_UPDATE_REQUIRED";
     return "UPDATE_PREVIEW";
   }
   if(x.state==="legacy")return x.explicitMigration?"MIGRATION_PREVIEW":"CHECK_ONLY";
   if(x.state==="absent")return x.explicitInit?"INIT_CANDIDATE":"CHECK_ONLY";
   return "BLOCKED";
 };
 const base={maintenance:true,bound:true,verified:true,sourceMerged:true,state:"adopted",applicable:true};
 const cases=[
 ["check-only even with updates",{readOnly:true},"CHECK_ONLY"],
 ["quoted command",{quoted:true},"CHECK_ONLY"],
 ["negated maintenance",{negated:true},"CHECK_ONLY"],
 ["ordinary resume",{maintenance:false},"RESUME"],
 ["adopted generic maintenance",{},"UPDATE_PREVIEW"],
 ["no applicable change",{applicable:false},"NO_UPDATE_REQUIRED"],
 ["migration-only adopted",{migrationOnly:true},"ALREADY_ADOPTED"],
 ["legacy ambiguous",{state:"legacy"},"CHECK_ONLY"],
 ["legacy explicit migration",{state:"legacy",explicitMigration:true},"MIGRATION_PREVIEW"],
 ["no installation, ambiguous",{state:"absent"},"CHECK_ONLY"],
 ["explicit initialization",{state:"absent",explicitInit:true},"INIT_CANDIDATE"],
 ["unbound workspace",{bound:false},"BLOCKED"],
 ["unverified state",{verified:false},"BLOCKED"],
 ["unmerged source",{sourceMerged:false},"BLOCKED"],
 ["pending candidate compatible",{pending:true,compatible:true,authorized:true},"RESUME_CANDIDATE"],
 ["pending candidate expired grant",{pending:true,compatible:true,authorized:false},"BLOCKED"],
 ["pending candidate conflicting request",{pending:true,compatible:false,authorized:true},"BLOCKED"]
 ];
 const tests=cases.map(([name,input,expected])=>{const actual=route({...base,...input});return {name,expected,actual,status:actual===expected?"PASS":"FAIL"}});
 const maySwitch=x=>x.exclusive&&x.scopeBound&&x.baselineFresh&&x.approval&&x.compatible&&x.layers.length===5&&x.layers.every(s=>s==="PASS");
 const approved={exclusive:true,scopeBound:true,baselineFresh:true,approval:true,compatible:true,layers:Array(5).fill("PASS")};
 for(const [name,change,expected] of [["all gates",{},true],["cold start unverified",{layers:["PASS","PASS","PASS","PASS","UNVERIFIED"]},false],["missing approval",{approval:false},false],["stale baseline",{baselineFresh:false},false],["no exclusivity",{exclusive:false},false],["unknown compatibility",{compatible:false},false],["missing test denominator",{layers:["PASS"]},false]]){
   const actual=!!maySwitch({...approved,...change});tests.push({name,expected,actual,status:actual===expected?"PASS":"FAIL"});
 }
 return {passed:tests.filter(t=>t.status==="PASS").length,failed:tests.filter(t=>t.status==="FAIL").length,tests};
}
const maintenanceResult=maintenanceRoutingModel();
console.log(JSON.stringify({maintenanceRouting:maintenanceResult},null,2));
if(maintenanceResult.failed)process.exitCode=1;
