'use strict';
// Evaluator-only paired offline source run. No native model, GD or network access.
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const {fromGit,pinned}=require('./level2_n01_fixture.cjs');
const manifest=require('./level2_n01_source_manifest.json');
const digest=s=>createHash('sha256').update(s).digest('hex');
const args=process.argv.slice(2);
assert.equal(args.length,2,'usage: node tests/level2_n01_paired_check.cjs BASELINE_CLONE CANDIDATE_CLONE');
const summaries=[],seenIds=new Set(),seenDigests=new Set(),pairs=[];
for(const [index,side] of ['baseline','candidate'].entries()){
 const repo=args[index];
 const tree=execFileSync('git',['-C',repo,'--no-replace-objects','rev-parse','--verify',pinned[side]+'^{tree}'],{encoding:'utf8',timeout:15000,env:{...process.env,GIT_NO_LAZY_FETCH:'1',GIT_NO_REPLACE_OBJECTS:'1',GIT_OPTIONAL_LOCKS:'0'}}).trim();
 assert.equal(tree,manifest.sides[side].tree);
 for(let i=1;i<=3;i++){
  const alias='N01-'+side+'-0'+i;
  const x=fromGit(repo,side,alias);
  assert.equal(x.sourceCommit,pinned[side]);assert.equal(x.sourceTree,tree);
  assert.equal(x.sourceVerifiedByGit,true);assert.equal(x.actualGD,false);assert.equal(x.connectorVerified,false);assert.equal(x.qualifyingRuns,0);assert.equal(x.executionStatus,'BLOCKED');
  assert.equal(x.files.length,39);assert.equal(x.files.filter(f=>f.overlay).length,6);
  assert.deepEqual(x.files.map(f=>f.path),manifest.sides[side].files.map(f=>f.path));
  for(const id of [x.root,x.workspace,...x.files.map(f=>f.id)]){assert.ok(!seenIds.has(id),'identity collision');seenIds.add(id)}
  assert.ok(!seenDigests.has(x.fixtureDigest),'duplicate package digest');seenDigests.add(x.fixtureDigest);
  for(const f of x.files){assert.equal(f.sha256,digest(f.content));if(!f.overlay)assert.equal(f.sha256,f.sourceSha256)}
  // Compare identical synthetic research payload across sides and repetitions; only project
  // identity, version and map may differ in context/project.md.
  const research=x.files.filter(f=>f.overlay&&f.path!=='context/project.md').map(f=>[f.path,f.sha256]);
  if(pairs.length)assert.deepEqual(research,pairs[0]);pairs.push(research);
  const again=fromGit(repo,side,alias);
  assert.equal(again.fixtureDigest,x.fixtureDigest);
  summaries.push({side,alias,sourceCommit:x.sourceCommit,sourceTree:tree,files:x.files.length,overlays:6,fixtureDigest:x.fixtureDigest});
 }
}
assert.equal(summaries.length,6);assert.equal(seenIds.size,6*41);
console.log(JSON.stringify({level2N01PairedOffline:{status:'PASS',packages:6,sourceFilesPerPackage:39,uniqueSyntheticIds:seenIds.size,identicalResearchPayload:true,qualifyingNativeRuns:0,actualGD:false,summaries}},null,2));
