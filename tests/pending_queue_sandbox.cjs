// Deterministic MR catalog reference model; not a Google Drive adapter or production scheduler.
function runQueueSandbox(){
 const copy=x=>JSON.parse(JSON.stringify(x)), eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b), ok=(x,m="assertion failed")=>{if(!x)throw Error(m)};
 const P="PROJECT";
 const mr=(id,bundle=id,extra={})=>({id,bundle,project:P,sealed:true,deps:[],priority:0,submitted:1,...extra});
 const receipt=(bundle,extra={})=>({id:"r-"+bundle,bundle,project:P,verified:true,result:16,map:{["TMP-"+bundle]:"FND-"+bundle},...extra});
 const db=(mrs=[],receipts=[],conflicts=[],extra={})=>({mrs,receipts,conflicts,complete:true,stable:true,...extra});
 function catalog(s){
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),P="PROJECT";
 const rows=new Map(),rr=new Map(),badBundles=new Set(),unverified=new Set(),issues=new Set(),mrOwners=new Map(),receiptOwners=new Map();
 const addOwner=(index,id,bundle)=>{if(index.has(id)&&index.get(id)!==bundle){badBundles.add(index.get(id));badBundles.add(bundle)}else index.set(id,bundle)};
 for(const m of s.mrs){if(m.project!==P||!m.sealed)continue;addOwner(mrOwners,m.id,m.bundle);if(!rows.has(m.bundle))rows.set(m.bundle,[]);const a=rows.get(m.bundle);if(a.some(x=>x.id===m.id&&!eq(x,m)))badBundles.add(m.bundle);else if(!a.some(x=>x.id===m.id))a.push(m)}
 const normalized=m=>JSON.stringify([m.project,m.bundle,m.deps,m.supersedes??null,m.digest??null]);
 for(const [id,a] of rows)if(a.some(m=>normalized(m)!==normalized(a[0])))badBundles.add(id);
 for(const r of s.receipts){if(r.project!==P)continue;addOwner(receiptOwners,r.id,r.bundle);if(!r.verified){unverified.add(r.bundle);continue}if(!rr.has(r.bundle))rr.set(r.bundle,[]);const a=rr.get(r.bundle);if(!a.some(x=>eq(x,r)))a.push(r)}
 for(const [id,a] of rr)if(a.length!==1)badBundles.add(id);
 const verified=id=>rr.get(id)?.length===1&&!badBundles.has(id)&&!unverified.has(id);
 const successors=new Map(),neighbors=new Map();
 const link=(a,b)=>{if(!neighbors.has(a))neighbors.set(a,new Set());neighbors.get(a).add(b)};
 for(const [id,a] of rows)for(const m of a){const old=m.supersedes;if(!old)continue;if(!successors.has(old))successors.set(old,new Set());successors.get(old).add(id);link(old,id);link(id,old)}
 // Inspect the entire connected supersession component, not just immediate siblings.
 const visited=new Set();
 for(const first of neighbors.keys()){
  if(visited.has(first))continue;
  const component=[first];visited.add(first);
  for(let i=0;i<component.length;i++)for(const next of neighbors.get(component[i])??[]){if(!visited.has(next)){visited.add(next);component.push(next)}}
  const indegree=new Map(component.map(id=>[id,0]));
  for(const id of component)for(const child of successors.get(id)??[])indegree.set(child,indegree.get(child)+1);
  const queue=component.filter(id=>indegree.get(id)===0);
  for(let i=0;i<queue.length;i++)for(const child of successors.get(queue[i])??[]){indegree.set(child,indegree.get(child)-1);if(indegree.get(child)===0)queue.push(child)}
  const ambiguous=component.some(id=>(successors.get(id)?.size??0)>1||badBundles.has(id)||unverified.has(id)||(!rows.has(id)&&!verified(id)))||queue.length!==component.length;
  if(ambiguous)for(const id of component)issues.add(id)
 }
 const hasMergedAncestor=id=>{
  const seen=new Set([id]);let parent=rows.get(id)?.[0]?.supersedes;
  while(parent&&!seen.has(parent)){if(verified(parent))return true;seen.add(parent);parent=rows.get(parent)?.[0]?.supersedes}
  return false
 };
 const hasMergedSuccessor=id=>{
  const seen=new Set([id]);let current=id;
  while(successors.get(current)?.size===1){const child=[...successors.get(current)][0];if(seen.has(child))return false;if(verified(child))return true;seen.add(child);current=child}
  return false
 };
 const state=new Map(),complete=s.complete&&s.stable;
 for(const [id,a] of rows){const m=a[0];let status;
  if(!complete)status="UNCONFIRMED";
  else if(badBundles.has(id))status="CONFLICT";
  else if(unverified.has(id))status="UNCONFIRMED";
  else if(verified(id))status="MERGED"; // verified history stays true; issues independently block new activity
  else if(issues.has(id))status="CONFLICT";
  else if(hasMergedSuccessor(id))status="SUPERSEDED";
  else if(s.conflicts.some(c=>c.project===P&&c.bundle===id&&c.verified))status="CONFLICT";
  else if(hasMergedAncestor(id))status="REBASE";
  else if(successors.has(id))status="SUPERSEDED";
  else if(m.deps.some(d=>issues.has(d)||!verified(d)))status="DEPENDENCY";
  else status="READY";
  state.set(id,status)
 }
 return {rows,rr,state,complete,issues}
}
 function select(c,limit=10,focus=[]){
   if(!c.complete)return [];
   return [...c.rows.entries()].filter(([id])=>c.state.get(id)==="READY").map(([id,a])=>a[0]).sort((a,b)=>Number(focus.includes(b.bundle))-Number(focus.includes(a.bundle))||b.priority-a.priority||a.submitted-b.submitted||a.bundle.localeCompare(b.bundle)).slice(0,limit).map(m=>m.bundle);
 }
 function overlay(c,focus,limit=10){
   return [...new Set(focus)].filter(id=>["READY","DEPENDENCY","UNCONFIRMED","CONFLICT","REBASE"].includes(c.state.get(id))).slice(0,limit).map(id=>({id,status:c.state.get(id),provisional:true}));
 }
 function archive(c,id,mainClean,journalClean,exclusive){
   return !!(exclusive&&mainClean&&journalClean&&c.complete&&c.state.get(id)==="MERGED"&&!c.issues.has(id)&&c.rr.get(id)?.length===1);
 }
 function scan(pages,cap=Infinity){const rows=[],seen=new Set();let complete=true;for(let i=0;i<pages.length;i++){if(i>=cap){complete=false;break;}const p=pages[i];if(p.error||seen.has(p.token)){complete=false;break;}seen.add(p.token);rows.push(...p.rows);if(!p.next){return {rows,complete};}if(i===pages.length-1||p.next!==pages[i+1].token){complete=false;break;}}return {rows,complete:false};}
 const tests=[];let count=0;
 function t(name,fn){try{fn();tests.push({name,status:"PASS"});}catch(e){tests.push({name,status:"FAIL",error:e.message});}}
 t("1000 MR backlog selects bounded deterministic batch",()=>{const a=Array.from({length:1000},(_,i)=>mr(String(i).padStart(4,"0"),undefined,{submitted:i}));const c=catalog(db(a));const out=select(c);ok(out.length===10&&out[0]==="0000"&&out[9]==="0009");count=a.length;});
 t("Priority and focus do not bypass readiness",()=>{const c=catalog(db([mr("A","A",{priority:2}),mr("B","B",{priority:1}),mr("C","C",{deps:["missing"],priority:9})]));ok(eq(select(c,10,["B","C"]),["B","A"]));});
 t("Pagination follows every page and terminal cursor",()=>{const x=scan([{token:"first",rows:[1],next:"second"},{token:"second",rows:[2],next:null}]);ok(x.complete&&eq(x.rows,[1,2]));});
 t("Pagination cap yields partial not empty or complete",()=>{const x=scan([{token:"first",rows:[1],next:"second"},{token:"second",rows:[2],next:null}],1);ok(!x.complete&&eq(x.rows,[1]));});
 t("Broken cursor and page error both fail closed",()=>{ok(!scan([{token:"a",rows:[1],next:"b"},{token:"a",rows:[2],next:null}]).complete);ok(!scan([{token:"a",rows:[],next:"b"},{token:"b",rows:[],error:true}]).complete);});
 t("Partial receipt listing cannot infer pending or merge eligibility",()=>{const c=catalog(db([mr("A")],[],[],{complete:false}));ok(c.state.get("A")==="UNCONFIRMED"&&!select(c).length&&!archive(c,"A",true,true,true));});
 t("Unstable census prevents selection despite complete pagination",()=>{const c=catalog(db([mr("A")],[],[],{stable:false}));ok(!select(c).length&&c.state.get("A")==="UNCONFIRMED");});
 t("Duplicate envelopes for same bundle collapse",()=>{const c=catalog(db([mr("a1","A"),mr("a2","A")]));ok(eq(select(c),["A"]));});
 t("Conflicting manifests for same bundle block",()=>{const c=catalog(db([mr("a1","A",{digest:"x"}),mr("a2","A",{digest:"y"})]));ok(c.state.get("A")==="CONFLICT"&&!select(c).length);});
 t("Identical receipt re-listing does not invent ambiguity",()=>{const r=receipt("A"),c=catalog(db([mr("A")],[r,copy(r)]));ok(c.state.get("A")==="MERGED"&&archive(c,"A",true,true,true));});
 t("Conflicting receipts block merge and archival",()=>{const c=catalog(db([mr("A")],[receipt("A"),receipt("A",{id:"other",result:17})]));ok(c.state.get("A")==="CONFLICT"&&!archive(c,"A",true,true,true));});
 t("Foreign project and unsealed MR are not eligible",()=>{const c=catalog(db([mr("A","A",{project:"OTHER"}),mr("B","B",{sealed:false}),mr("C")]));ok(eq(select(c),["C"]));});
 t("Unverified receipt is not accepted as dependency evidence",()=>{const c=catalog(db([mr("B","B",{deps:["A"]})],[receipt("A",{verified:false})]));ok(c.state.get("B")==="DEPENDENCY");});
 t("Dependency chain advances only after actual verified receipt",()=>{const a=[mr("A"),mr("B","B",{deps:["A"]}),mr("C","C",{deps:["B"]})];ok(eq(select(catalog(db(a))),["A"]));ok(eq(select(catalog(db(a,[receipt("A")]))),["B"]));ok(eq(select(catalog(db(a,[receipt("A"),receipt("B")]))),["C"]));});
 t("Missing and cyclic dependencies do not enter ready queue",()=>{const c=catalog(db([mr("A","A",{deps:["B"]}),mr("B","B",{deps:["A"]}),mr("C","C",{deps:["missing"]})]));ok(!select(c).length);});
 t("Receipt ambiguity blocks dependent MR",()=>{const c=catalog(db([mr("A"),mr("B","B",{deps:["A"]})],[receipt("A"),receipt("A",{id:"r2"})]));ok(c.state.get("B")==="DEPENDENCY");});
 t("Sibling replacements block the original and both children",()=>{const c=catalog(db([mr("A"),mr("B","B",{supersedes:"A"}),mr("C","C",{supersedes:"A"})]));ok([...c.state.values()].every(v=>v==="CONFLICT"));});
 t("Replacement after confirmed merge must rebase",()=>{const c=catalog(db([mr("A"),mr("B","B",{supersedes:"A"})],[receipt("A")]));ok(c.state.get("B")==="REBASE");});
 t("Conflict receipt excludes ready queue",()=>{const c=catalog(db([mr("A"),mr("B")],[],[{bundle:"A",project:P,verified:true}]));ok(eq(select(c),["B"]));});
 t("Overlay is always provisional and bounded",()=>{const c=catalog(db([mr("A"),mr("B","B",{deps:["A"]}),mr("C")],[receipt("C")]));ok(eq(overlay(c,["A","A","B","C"],1),[{id:"A",status:"READY",provisional:true}]));});
 t("Partial scan permits only explicit provisional overlay",()=>{const c=catalog(db([mr("A")],[],[],{complete:false}));ok(eq(overlay(c,["A"]),[{id:"A",status:"UNCONFIRMED",provisional:true}])&&!select(c).length);});
 t("Archive requires confirmed receipt, clean journal and grant",()=>{const c=catalog(db([mr("A"),mr("B")],[receipt("A")]));ok(archive(c,"A",true,true,true)&&!archive(c,"B",true,true,true)&&!archive(c,"A",false,true,true)&&!archive(c,"A",true,false,true)&&!archive(c,"A",true,true,false));});
 t("Logical archive retains dependency receipt and TMP map",()=>{const s=db([mr("A"),mr("B","B",{deps:["A"]})],[receipt("A")]);const c=catalog(s);ok(archive(c,"A",true,true,true));const marker={bundle:"A",receipt:c.rr.get("A")[0].id};ok(marker.receipt==="r-A"&&s.receipts[0].map["TMP-A"]==="FND-A"&&eq(select(catalog(s)),["B"]));});
 t("Old summary is not authorization after live conflict appears",()=>{const s=db([mr("A")]);const cached=select(catalog(s));s.conflicts.push({bundle:"A",project:P,verified:true});ok(cached.length===1&&!select(catalog(s)).length);});
 t("New replacement arriving during discovery invalidates census",()=>{const s=db([mr("A")]);ok(eq(select(catalog(s)),["A"]));s.mrs.push(mr("B","B",{supersedes:"A"}));s.stable=false;ok(!select(catalog(s)).length);});

 t("Historical merged receipt remains valid while new replacement ambiguity blocks work",()=>{const c=catalog(db([mr("A"),mr("B","B",{supersedes:"A"}),mr("C","C",{supersedes:"A"}),mr("D","D",{supersedes:"B"}),mr("E","E",{deps:["A"]}),mr("F")],[receipt("A")]));ok(c.state.get("A")==="MERGED"&&c.issues.has("A")&&["B","C","D"].every(x=>c.state.get(x)==="CONFLICT")&&c.state.get("E")==="DEPENDENCY"&&!archive(c,"A",true,true,true)&&eq(select(c),["F"]));});
 t("Supersession cycles and self references fail closed",()=>{const c=catalog(db([mr("A","A",{supersedes:"B"}),mr("B","B",{supersedes:"A"}),mr("C","C",{supersedes:"C"})]));ok([...c.state.values()].every(x=>x==="CONFLICT")&&!select(c).length);});
 t("Missing superseded predecessor blocks; verified history requires rebase",()=>{const a=[mr("B","B",{supersedes:"A"})];ok(catalog(db(a)).state.get("B")==="CONFLICT"&&catalog(db(a,[receipt("A")])).state.get("B")==="REBASE");});
 t("Deep descendant of merged ancestor cannot evade rebase",()=>{const c=catalog(db([mr("A"),mr("B","B",{supersedes:"A"}),mr("C","C",{supersedes:"B"})],[receipt("A")]));ok(c.state.get("C")==="REBASE"&&!select(c).length);});
 t("Merged revision supersedes original conflict without deleting record",()=>{const conflicts=[{bundle:"A",project:P,verified:true}],s=db([mr("A"),mr("B","B",{supersedes:"A"})],[receipt("B")],conflicts),c=catalog(s);ok(c.state.get("A")==="SUPERSEDED"&&c.state.get("B")==="MERGED"&&s.conflicts.length===1);});
 t("Unverified receipt prevents replay and dependent selection",()=>{const c=catalog(db([mr("A"),mr("B","B",{deps:["A"]})],[receipt("A",{verified:false})]));ok(c.state.get("A")==="UNCONFIRMED"&&c.state.get("B")==="DEPENDENCY"&&!select(c).length);});
 t("Additional unverified receipt prevents uniqueness assumption",()=>{const c=catalog(db([mr("A")],[receipt("A"),receipt("A",{id:"other",verified:false})]));ok(c.state.get("A")==="UNCONFIRMED"&&!archive(c,"A",true,true,true));});
 t("Reused receipt identity or MR identity across bundles blocks both",()=>{const a=catalog(db([mr("A"),mr("B")],[receipt("A"),receipt("B",{id:"r-A"})])),b=catalog(db([mr("same","A"),mr("same","B")]));ok([a,b].every(c=>c.state.get("A")==="CONFLICT"&&c.state.get("B")==="CONFLICT"));});
 return {passed:tests.filter(t=>t.status==="PASS").length,failed:tests.filter(t=>t.status==="FAIL").length,backlogSize:count,tests};
}
const result=runQueueSandbox();
console.log(JSON.stringify(result,null,2));
if(result.failed)process.exitCode=1;

// Cross-agent handoff reference model; verified inputs are assumptions, not connector evidence.
function checkpointModel(){
 const decide=x=>{
  const scopeOK=x.scopeVerified&&x.installedVerified;
  const clean=scopeOK&&x.snapshotStable&&x.mainClean&&x.journalComplete&&!x.maintenancePending;
  if(!scopeOK)return {state:"BLOCKED_SCOPE",write:false};
  if(!clean)return {state:"REVALIDATE",write:false};
  if(!x.readback)return {state:"READ_ONLY",write:false};
  if(!x.contractSame||!x.batchSame||!x.revisionSame||!x.filesSame)return {state:"REVALIDATE",write:false};
  if(x.ambiguous||!x.censusSufficient)return {state:"UNCONFIRMED",write:false};
  if(x.receiptVerified)return {state:"MERGED_RESUME",write:false};
  if(x.mrVerified&&x.bundleVerified)return {state:"PROVISIONAL_RESUME",write:false};
  if(x.mrVerified&&!x.bundleVerified)return {state:"UNCONFIRMED",write:false};
  if(x.bundleVerified){
    return x.absenceVerified&&x.submitAuthorized&&x.persistentChange?{state:"SUBMIT_EXISTING_BUNDLE",write:true}:{state:"SAVED_PENDING_CONFIRMATION",write:false};
  }
  if(x.unknownPriorWrite)return {state:"UNCONFIRMED",write:false};
  if(!x.persistentChange)return {state:"NO_CHANGE",write:false};
  if(!x.submitAuthorized)return {state:"READ_ONLY",write:false};
  return {state:"NEW_INDEPENDENT_BRANCH",write:true};
 };
 const base={scopeVerified:true,installedVerified:true,snapshotStable:true,mainClean:true,journalComplete:true,maintenancePending:false,readback:true,contractSame:true,batchSame:true,revisionSame:true,filesSame:true,ambiguous:false,censusSufficient:true,receiptVerified:false,mrVerified:false,bundleVerified:false,absenceVerified:false,submitAuthorized:true,persistentChange:true,unknownPriorWrite:false};
 const cases=[
 ["verified receipt prevents replay",{receiptVerified:true,mrVerified:true,bundleVerified:true},"MERGED_RESUME",false],
 ["verified pending branch is provisional",{mrVerified:true,bundleVerified:true},"PROVISIONAL_RESUME",false],
 ["MR without verified bundle",{mrVerified:true},"UNCONFIRMED",false],
 ["bundle exists but MR outcome uncertain",{bundleVerified:true,unknownPriorWrite:true},"SAVED_PENDING_CONFIRMATION",false],
 ["verified MR absence permits same bundle submission",{bundleVerified:true,absenceVerified:true},"SUBMIT_EXISTING_BUNDLE",true],
 ["lost creation response without identity",{unknownPriorWrite:true},"UNCONFIRMED",false],
 ["no-op changed batch",{batchSame:false},"REVALIDATE",false],
 ["stale revision",{revisionSame:false},"REVALIDATE",false],
 ["installed contract changed",{contractSame:false},"REVALIDATE",false],
 ["file digest changed",{filesSame:false},"REVALIDATE",false],
 ["pending journal even with CLEAN",{journalComplete:false},"REVALIDATE",false],
 ["incomplete maintenance",{maintenancePending:true},"REVALIDATE",false],
 ["mixed snapshot",{snapshotStable:false},"REVALIDATE",false],
 ["wrong workspace",{scopeVerified:false},"BLOCKED_SCOPE",false],
 ["unknown installed contract",{installedVerified:false},"BLOCKED_SCOPE",false],
 ["cannot read back",{readback:false},"READ_ONLY",false],
 ["ambiguous replacement",{ambiguous:true,receiptVerified:true},"UNCONFIRMED",false],
 ["partial relevant census",{censusSufficient:false},"UNCONFIRMED",false],
 ["no durable change",{persistentChange:false},"NO_CHANGE",false],
 ["no submission grant",{submitAuthorized:false},"READ_ONLY",false],
 ["new independent branch, never reuse old writer's branch",{},"NEW_INDEPENDENT_BRANCH",true]
 ];
 const tests=cases.map(([name,change,state,write])=>{const actual=decide({...base,...change});return {name,expected:{state,write},actual,status:actual.state===state&&actual.write===write?"PASS":"FAIL"}});
 return {passed:tests.filter(t=>t.status==="PASS").length,failed:tests.filter(t=>t.status==="FAIL").length,tests};
}
const checkpointResult=checkpointModel();
console.log(JSON.stringify({checkpointResume:checkpointResult},null,2));
if(checkpointResult.failed)process.exitCode=1;
