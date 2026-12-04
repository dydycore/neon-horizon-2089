import test from 'node:test';
import assert from 'node:assert/strict';
import {createGodLocalIntake} from '../scripts/god-local-intake.mjs';

const base='0123456789abcdef';
const dossier=(generation=2,over={})=>({schema:1,baseRelease:base,generation,cycle:'2',capability:'avenue-art-trial',scene:'avenue',...over});
const complete=basis=>({basis,capability:basis.capability,build:'passed',bundle:'passed',tests:'passed',
 artifactDigest:'a'.repeat(64),workerDigest:'b'.repeat(64),candidateRelease:'abcdef0123456789',plan:'avenue-prism-art',
 rehearsedSwitch:'isolated-round-trip',softwareCheck:'wall-render-compared',activation:'not-requested',sceneProof:'not-run',artifactPath:'/private/file'});
test('local intake validates, deduplicates and keeps artifact paths out of the public receipt',async()=>{
 let builds=0;
 const q=createGodLocalIntake({baseRelease:base,build:basis=>{builds++;return complete(basis)}});
 assert.equal(q.submit(dossier(2,{baseRelease:'ffffffffffffffff'})).reason,'scope');
 assert.equal(q.submit(dossier(2,{code:'not accepted'})).reason,'scope');
 const {job}=q.submit(dossier());
 assert.equal(q.submit(dossier()).replayed,true);
 const verified=await q.runNext();
 assert.equal(verified.status,'ready');assert.equal(verified.report.sceneProof,'not-run');
 assert.equal(verified.report.artifactPath,undefined);assert.equal(q.read(job.id).report.activation,'not-requested');
 assert.equal(await q.runNext(),null);assert.equal(builds,1);
});
test('a newer mandate renders an in-flight receipt obsolete and starts only after the older job exits',async()=>{
 let completeOld;
 const q=createGodLocalIntake({baseRelease:base,build:basis=>basis.generation===2?new Promise(resolve=>{completeOld=()=>resolve(complete(basis))}):complete(basis)});
 const first=q.submit(dossier()).job, pending=q.runNext();
 const newer=q.submit(dossier(3)).job;
 assert.equal(await q.runNext(),null);
 completeOld();assert.equal((await pending).status,'superseded');assert.equal(q.read(first.id).report,null);
 assert.equal((await q.runNext()).id,newer.id);assert.equal(q.submit(dossier(1)).reason,'stale');
});
test('the local queue never treats an untested or activated candidate as ready',async()=>{
 for(const overrides of [{tests:'failed'},{softwareCheck:undefined},{softwareCheck:'screen-verified'},{activation:'active'},{artifactDigest:null},{candidateRelease:base},{plan:'external-player-retry'}]){
  const q=createGodLocalIntake({baseRelease:base,build:basis=>({...complete(basis),...overrides})});
  q.submit(dossier());assert.equal((await q.runNext()).status,'failed');
 }
});

test('a real bounded local mandate goes through the existing isolated build',async()=>{
 const {rehearseGodCandidate,dispatchGodCandidate}=await import('../scripts/god-candidate.mjs');
 const {dirname}=await import('node:path');
 const {rm}=await import('node:fs/promises');
 const baseline=await rehearseGodCandidate();
 assert.equal(baseline.build,'passed');
 let actual;
 const q=createGodLocalIntake({baseRelease:baseline.candidateRelease,build:async basis=>{
  actual=await dispatchGodCandidate(basis);return actual;
 }});
 try{
  q.submit(dossier(2,{baseRelease:baseline.candidateRelease}));
  const job=await q.runNext();
  assert.equal(job.status,'ready');
  assert.equal(job.report.artifactDigest,actual.artifactDigest);
  assert.notEqual(job.report.candidateRelease,baseline.candidateRelease);
 }finally{if(actual?.artifactPath)await rm(dirname(actual.artifactPath),{recursive:true,force:true});}
});

test('ARCH-T26: the local role needs an exact profile, installed tool and independently granted execution',async()=>{
 const {getGodCandidateRole}=await import('../scripts/god-candidate.mjs');
 const approved=getGodCandidateRole('avenue-art-trial');
 assert.equal(getGodCandidateRole('fictional-specialist'),null);
 let calls=0;
 const build=basis=>{calls++;return complete(basis);};
 for(const [over,reason] of [
  [{roleFor:()=>null},'role-schema'],
  [{roleFor:()=>({...approved,profileVersion:2})},'role-schema'],
  [{roleFor:()=>({...approved,model:'invented-model'})},'role-schema'],
  [{roleFor:()=>({...approved,tool:'imaginary-tool'})},'tool-unavailable'],
  [{build:null},'tool-unavailable'],
  [{buildAllowed:()=>false},'role-permission']
 ]){
  const q=createGodLocalIntake({baseRelease:base,build,...over});
  assert.deepEqual(q.submit(dossier()),{ok:false,reason});
  assert.equal(await q.runNext(),null);
 }
 assert.equal(calls,0);
 let permission=true;
 const q=createGodLocalIntake({baseRelease:base,build,buildAllowed:()=>permission});
 const row=q.submit(dossier()).job;
 assert.deepEqual(row.role,approved);
 row.role.tool='imaginary-tool';assert.deepEqual(q.read(row.id).role,approved);
 permission=false;
 assert.equal((await q.runNext()).reason,'role-permission');assert.equal(calls,0);
 let finish;
 permission=true;
 const late=createGodLocalIntake({baseRelease:base,build:b=>new Promise(resolve=>{finish=()=>resolve(complete(b));}),buildAllowed:()=>permission});
 const accepted=late.submit(dossier()).job,pending=late.runNext();
 permission=false;finish();
 const failed=await pending;
 assert.equal(failed.reason,'role-permission');assert.equal(failed.report,null);assert.equal(late.authorized(accepted.id),false);
});
