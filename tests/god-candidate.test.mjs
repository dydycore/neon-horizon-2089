import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {rehearseGodCandidate} from '../scripts/god-candidate.mjs';

test('GOD-T09 rehearsal rejects a broken build and a failed test without modifying the live checkout',async()=>{
 const current = new URL('../server.mjs',import.meta.url), before=await readFile(current);
 const intact=await rehearseGodCandidate();
 assert.equal(intact.build,'passed');
 assert.equal(intact.tests,'passed');
 assert.equal(intact.bundle,'passed');
 assert.match(intact.workerDigest,/^[a-f0-9]{64}$/);
 const broken=await rehearseGodCandidate({exercise:'build-failure'});
 assert.equal(broken.build,'failed');
 assert.equal(broken.tests,'not-run');
 assert.equal(broken.bundle,'not-run');
 assert.equal(broken.workerDigest,null);
 const failed=await rehearseGodCandidate({exercise:'test-failure'});
 assert.equal(failed.build,'passed');
 assert.equal(failed.tests,'failed');
 const missingRoute=await rehearseGodCandidate({exercise:'bundle-failure'});
 assert.equal(missingRoute.build,'passed');assert.equal(missingRoute.bundle,'failed');assert.equal(missingRoute.tests,'not-run');
 const saveGate=await rehearseGodCandidate({exercise:'save-gate-failure'});
 assert.equal(saveGate.build,'passed');assert.equal(saveGate.bundle,'failed');assert.equal(saveGate.tests,'not-run');
 const receipts=[intact,broken,missingRoute,failed,saveGate];
 assert.ok(receipts.every(r=>r.activation==='not-requested'&&r.sceneProof==='not-run'));
 assert.equal(new Set(receipts.map(r=>r.inputDigest)).size,5);
 await assert.rejects(()=>rehearseGodCandidate({exercise:'arbitrary-command'}),/Exercice inconnu/);
 assert.deepEqual(await readFile(current),before);
});

test('a real missing-capability row exports data only; development receipts retain the base without asserting activation',async()=>{
 const {createGodWorkshop,queueExternalScreenVerification,exportGodCapabilityTask,inspectGodCandidateReport}=await import('../public/god-workshop.js');
 const {readGodCapabilityHandoff}=await import('../scripts/god-candidate.mjs');
 const desk=createGodWorkshop();
 let release=(await rehearseGodCandidate()).candidateRelease;
 const supervisor=desk.capabilitySupervisor({authority:()=>true,active:()=>true,
  scope:()=>({cycle:'1',version:release}),minute:()=>725,builderAvailable:()=>false});
 const row=queueExternalScreenVerification(supervisor,{scene:'cinema',readerActive:true});
 const handoff=exportGodCapabilityTask(supervisor,row.target);
 assert.deepEqual(handoff,{schema:1,capability:'external-screen-proof',scene:'cinema',cycle:'1',baseRelease:release,generation:2});
 assert.deepEqual(readGodCapabilityHandoff(JSON.parse(JSON.stringify(handoff))),handoff);
 for(const wrong of [{...handoff,path:'/tmp/data'},{...handoff,capability:'unregistered'},{...handoff,scene:'bar'},{...handoff,baseRelease:'not-a-release'}]){
  assert.equal(readGodCapabilityHandoff(wrong),null);
  await assert.rejects(()=>rehearseGodCandidate({handoff:wrong}),/invalide/);
 }
 await assert.rejects(()=>rehearseGodCandidate({handoff:{...handoff,baseRelease:release==='1111111111111111'?'0000000000000000':'1111111111111111'}}),
  {code:'STALE_GOD_BASE'});
 await assert.rejects(()=>rehearseGodCandidate({handoff,exercise:'test-failure'}),/invalide/);
 const result=await rehearseGodCandidate({handoff});
 assert.equal(result.tests,'passed');
 assert.deepEqual(result.basis,handoff);
 assert.equal(result.activation,'not-requested');
 const inspect=r=>inspectGodCandidateReport(supervisor,row.target,JSON.stringify(r));
 const report=inspect(result);
 const {bundle,...legacy}=result;
 assert.equal(inspect(legacy).bundle,null);
 assert.equal(inspect({...result,bundle:'failed',tests:'not-run'}).status,'bundle_failed');
 assert.equal(inspect({...result,bundle:'failed',tests:'passed'}),null);
 assert.equal(report.status,'checks_reported');assert.equal(report.bundle,'passed');assert.match(report.candidateRelease,/^[0-9a-f]{16}$/);
 assert.equal(inspect({...result,tests:'failed'}).status,'tests_failed');
 assert.equal(inspect({...result,build:'failed',bundle:'not-run',candidateRelease:null,workerDigest:null,tests:'not-run'}).status,'build_failed');
 for(const invalid of [{...result,sceneProof:'confirmed'}, {...result,activation:'active'}, {...result,exercise:'test-failure'},
  {...result,basis:{...handoff,generation:99}}, {...result,command:'not authorized'}, {...result,workerDigest:null}]){
  assert.equal(inspect(invalid),null);
 }
 assert.equal(desk.list()[0].proof,null);
 assert.equal(desk.list()[0].reason,'cap_no_builder');
 release='9e191a8f9e17ca02';
 assert.equal(exportGodCapabilityTask(supervisor,row.target),null);
 assert.equal(inspect(result),null);
});

test('the isolated workshop keeps only the actual tested deployment files and never activates them',async()=>{
 const {createHash,webcrypto}=await import('node:crypto');
 const {gunzipSync,gzipSync}=await import('node:zlib');
 const {dirname}=await import('node:path');
 const {rm}=await import('node:fs/promises');
 const {createGodWorkshop,queueExternalScreenVerification,exportGodCapabilityTask,inspectGodCandidateReport,matchesGodArtifact,inspectGodArtifactContents,GOD_UNPACKED_MAX}=await import('../public/god-workshop.js');
 const sha=b=>createHash('sha256').update(b).digest('hex');
 const release=(await rehearseGodCandidate()).candidateRelease;
 const workshop=createGodWorkshop();
 const supervisor=workshop.capabilitySupervisor({authority:()=>true,active:()=>true,
  scope:()=>({cycle:'1',version:release}),minute:()=>725,builderAvailable:()=>false});
 const row=queueExternalScreenVerification(supervisor,{scene:'cinema',readerActive:true});
 const handoff=exportGodCapabilityTask(supervisor,row.target);
 await assert.rejects(()=>rehearseGodCandidate({exportArtifact:true}),/invalide/);
 const {artifactPath,...receipt}=await rehearseGodCandidate({handoff,exportArtifact:true});
 try{
  const bytes=await readFile(artifactPath);
  assert.equal(sha(bytes),receipt.artifactDigest);
  const file=b=>({size:b.length,arrayBuffer:async()=>b});
  assert.equal(await matchesGodArtifact(receipt.artifactDigest,file(bytes),webcrypto.subtle),true);
  assert.equal(await inspectGodArtifactContents(receipt,file(bytes),webcrypto.subtle),true);
  assert.equal(await inspectGodArtifactContents({...receipt,workerDigest:'0'.repeat(64)},file(bytes),webcrypto.subtle),false);
  for(const malformed of [Buffer.from('not a deployment archive'),Buffer.alloc(GOD_UNPACKED_MAX+1)]){
   const packed=gzipSync(malformed);
   assert.equal(await inspectGodArtifactContents({...receipt,artifactDigest:sha(packed)},file(packed),webcrypto.subtle),false);
  }
  const different=Buffer.from(bytes);different[different.length-1]^=1;
  assert.equal(await matchesGodArtifact(receipt.artifactDigest,file(different),webcrypto.subtle),false);
  assert.equal(await matchesGodArtifact(receipt.artifactDigest,{size:17000000,arrayBuffer:()=>{throw 'must not read';}},webcrypto.subtle),false);
  const tar=gunzipSync(bytes),files={};
  for(let offset=0;tar[offset];){
   const header=tar.subarray(offset,offset+512),name=header.toString('ascii',0,100).split('\0')[0];
   const size=Number.parseInt(header.toString('ascii',124,136),8);offset+=512;
   files[name]=tar.subarray(offset,offset+size);offset+=Math.ceil(size/512)*512;
  }
  assert.deepEqual(Object.keys(files),['.openai/hosting.json','server/index.js']);
  const appended=gzipSync(Buffer.concat([tar,Buffer.alloc(512)]));
  assert.equal(await inspectGodArtifactContents({...receipt,artifactDigest:sha(appended)},file(appended),webcrypto.subtle),false);
  const changedWorker=Buffer.from(tar);
  changedWorker[files['server/index.js'].byteOffset-tar.byteOffset]^=1;
  const rebuilt=gzipSync(changedWorker);
  assert.equal(await matchesGodArtifact(sha(rebuilt),file(rebuilt),webcrypto.subtle),true);
  assert.equal(await inspectGodArtifactContents({...receipt,artifactDigest:sha(rebuilt)},file(rebuilt),webcrypto.subtle),false);
  assert.equal(sha(files['server/index.js']),receipt.workerDigest);
  assert.match(files['server/index.js'].toString(),new RegExp(release));
  assert.equal(receipt.activation,'not-requested');
  assert.equal(receipt.sceneProof,'not-run');
  const inspect=r=>inspectGodCandidateReport(supervisor,row.target,JSON.stringify(r));
  assert.equal(inspect(receipt).artifactDigest,receipt.artifactDigest);
  assert.equal(inspect({...receipt,tests:'failed'}),null);
  assert.equal(inspect({...receipt,artifactPath}),null);
  assert.equal(workshop.list()[0].proof,null);
 }finally{await rm(dirname(artifactPath),{recursive:true,force:true});}
});

test('the game report panel discards stale comparisons and makes no activation claim',async()=>{
 const {runInNewContext}=await import('node:vm');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const source=game.slice(game.indexOf('function attachCandidateReport('),game.indexOf('function refreshGodJournal('));
 const el=()=>({click(){},setAttribute(){},append(...children){this.children=children;}});
 const card=el();let current=true,done;
 const inspect=(_s,_target,raw)=>current&&raw==='atelier'?{status:'checks_reported',bundle:'passed',artifactDigest:'a'.repeat(64),candidateRelease:'b'.repeat(16),baseRelease:'b'.repeat(16)}:null;
 runInNewContext(source+';attachCandidateReport(card,"target");',{
  card,document:{createElement:el},textEl:el,actionButton:(label,onclick)=>({label,onclick}),godCapabilityWork:{},
  inspectGodCandidateReport:inspect,inspectGodArtifactContents:()=>new Promise(r=>{done=r;}),
 });
 const [,input,button,archive,feedback]=card.children;
 assert.equal(button.hidden,true);
 input.files=[{size:7,text:async()=>'atelier'}];await input.onchange();
 assert.equal(button.hidden,false);assert.match(feedback.textContent,/non attesté/);assert.match(feedback.textContent,/sans nouvelle capacité/);
 archive.files=[{}];const stale=archive.onchange();current=false;done(true);await stale;
 assert.match(feedback.textContent,/ne correspond plus au chantier/);assert.equal(button.hidden,true);
 current=true;await input.onchange();const next=archive.onchange();done(true);await next;
 assert.match(feedback.textContent,/correspond au rapport local/);assert.match(feedback.textContent,/Rien n’a été publié ni activé/);
});

test('a scoped workshop trial really builds a different player option, without changing the base or claiming image proof',async()=>{
 const {createGodWorkshop,queueExternalScreenVerification,exportGodCapabilityTask,inspectGodCandidateReport,inspectGodArtifactContents}=await import('../public/god-workshop.js');
 const {dirname}=await import('node:path'),{rm}=await import('node:fs/promises');
 const {gunzipSync}=await import('node:zlib');
 const base=await rehearseGodCandidate(),desk=createGodWorkshop();
 const supervisor=desk.capabilitySupervisor({authority:()=>true,active:()=>true,scope:()=>({cycle:'2',version:base.candidateRelease}),minute:()=>780,builderAvailable:()=>false});
 const task=queueExternalScreenVerification(supervisor,{scene:'cinema',readerActive:true}),handoff=exportGodCapabilityTask(supervisor,task.target);
 const plan='external-player-retry';
 await assert.rejects(()=>rehearseGodCandidate({handoff,plan:'autre'}),/invalide/);
 await assert.rejects(()=>rehearseGodCandidate({handoff:{...handoff,baseRelease:'local'},plan}),/invalide/);
 const {artifactPath,...report}=await rehearseGodCandidate({handoff,plan,exportArtifact:true});
 try{
  assert.equal(report.build,'passed');assert.equal(report.bundle,'passed');assert.equal(report.tests,'passed');
  assert.equal(report.plan,plan);assert.notEqual(report.candidateRelease,base.candidateRelease);
  assert.notEqual(report.workerDigest,base.workerDigest);assert.notEqual(report.inputDigest,base.inputDigest);
  assert.match((await readFile(new URL('../public/cinema-surface.js',import.meta.url),'utf8')),/EXTERNAL_PLAYER_RETRY_TRIAL = false/);
  const archive=await readFile(artifactPath);assert.equal(await inspectGodArtifactContents(report,{size:archive.byteLength,arrayBuffer:async()=>archive}),true);
  assert.ok(gunzipSync(archive).includes(Buffer.from('EXTERNAL_PLAYER_RETRY_TRIAL = true')));
  assert.ok(gunzipSync(archive).includes(Buffer.from('CINEMA_RETRY_GESTURE_TRIAL = true')));
  const inspect=r=>inspectGodCandidateReport(supervisor,task.target,JSON.stringify(r));
  assert.equal(inspect(report).plan,plan);
  assert.equal(inspect(report).rehearsedSwitch,'isolated-round-trip');
  assert.equal(inspect({...report,rehearsedSwitch:'published'}),null);
  const {plan:_removed,...unlabeled}=report;assert.equal(inspect(unlabeled),null);
  assert.equal(inspect({...report,candidateRelease:base.candidateRelease}),null);
  assert.equal(report.activation,'not-requested');assert.equal(report.sceneProof,'not-run');
  assert.equal(desk.list()[0].proof,null);
 }finally{await rm(dirname(artifactPath),{recursive:true,force:true});}
});

test('God can export a scoped art mandate and the isolated builder changes the actual packaged source',async()=>{
 const {createGodWorkshop,queueAvenueArtTrial,exportGodCapabilityTask,inspectGodCandidateReport,inspectGodArtifactContents}=await import('../public/god-workshop.js');
 const {dirname}=await import('node:path'),{rm}=await import('node:fs/promises');
 const {gunzipSync}=await import('node:zlib');
 const {dispatchGodCandidate}=await import('../scripts/god-candidate.mjs');
 const base=await rehearseGodCandidate(),desk=createGodWorkshop();
 assert.equal(base.build,'passed');assert.equal(base.bundle,'passed');
 const supervisor=desk.capabilitySupervisor({authority:()=>true,active:()=>true,scope:()=>({cycle:'2',version:base.candidateRelease}),minute:()=>780,builderAvailable:()=>false});
 assert.equal(queueAvenueArtTrial(supervisor,{active:false}),null);
 const task=queueAvenueArtTrial(supervisor,{active:true}),handoff=exportGodCapabilityTask(supervisor,task.target);
 assert.deepEqual(handoff,{schema:1,capability:'avenue-art-trial',scene:'avenue',cycle:'2',baseRelease:base.candidateRelease,generation:task.count});
 await assert.rejects(()=>rehearseGodCandidate({handoff,plan:'external-player-retry'}),/invalide/);
 await assert.rejects(()=>rehearseGodCandidate({handoff:{...handoff,code:'not a field'},plan:'avenue-prism-art'}),/invalide/);
 await assert.rejects(()=>dispatchGodCandidate({...handoff,plan:'external-player-retry'}),/invalide/);
 await assert.rejects(()=>dispatchGodCandidate({...handoff,baseRelease:'local'}),/invalide/);
 const {artifactPath,...report}=await dispatchGodCandidate(handoff);
 try{
  assert.equal(report.build,'passed');assert.equal(report.bundle,'passed');assert.equal(report.tests,'passed');
  assert.notEqual(report.candidateRelease,base.candidateRelease);
  assert.notEqual(report.workerDigest,base.workerDigest);
  assert.match(await readFile(new URL('../public/urban-art.js',import.meta.url),'utf8'),/AVENUE_ART_TRIAL = false/);
  const archive=await readFile(artifactPath);
  assert.ok(gunzipSync(archive).includes(Buffer.from('AVENUE_ART_TRIAL = true')));
  assert.equal(await inspectGodArtifactContents(report,{size:archive.byteLength,arrayBuffer:async()=>archive}),true);
  const check=inspectGodCandidateReport(supervisor,task.target,JSON.stringify(report));
  assert.equal(check?.plan,'avenue-prism-art');
  assert.equal(check?.softwareCheck,'wall-render-compared');
  assert.equal(inspectGodCandidateReport(supervisor,task.target,JSON.stringify({...report,softwareCheck:'screen-verified'})),null);
  assert.equal(check?.rehearsedSwitch,'isolated-round-trip');
  assert.equal(inspectGodCandidateReport(supervisor,task.target,JSON.stringify({...report,rehearsedSwitch:'published'})),null);
  assert.equal(inspectGodCandidateReport(supervisor,task.target,JSON.stringify({...report,plan:'external-player-retry'})),null);
  assert.equal(report.activation,'not-requested');assert.equal(desk.list()[0].proof,null);
 }finally{if(artifactPath)await rm(dirname(artifactPath),{recursive:true,force:true});}
});

test('ARCH-T30: compatibility gate composes both role contributions or no package',async()=>{
 const {composeGodRecipe}=await import('../scripts/god-candidate.mjs');
 const plan='external-player-retry',screen='public/cinema-surface.js',gesture='public/game.js';
 const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
 const files=new Map([[screen,await read(screen)],[gesture,await read(gesture)]]);
 assert.throws(()=>composeGodRecipe(plan,new Map([[screen,files.get(screen)]])),/Contribution/);
 assert.throws(()=>composeGodRecipe(plan,new Map([[gesture,files.get(gesture)]])),/Contribution/);
 const conflict=new Map(files);
 conflict.set(gesture,conflict.get(gesture).replace('CINEMA_RETRY_EXPECTED_CONTRACT = 1','CINEMA_RETRY_EXPECTED_CONTRACT = 2'));
 assert.throws(()=>composeGodRecipe(plan,conflict),/Contrat/);
 const duplicate=new Map(files);
 duplicate.set(screen,duplicate.get(screen)+'\nexport const EXTERNAL_PLAYER_RETRY_TRIAL = false;');
 assert.throws(()=>composeGodRecipe(plan,duplicate),/Contribution/);
 const duplicateContract=new Map(files);
 duplicateContract.set(screen,duplicateContract.get(screen)+'\nexport const EXTERNAL_PLAYER_RETRY_CONTRACT = 2;');
 assert.throws(()=>composeGodRecipe(plan,duplicateContract),/Contrat/);
 const joined=composeGodRecipe(plan,files);
 assert.equal(joined.size,2);
 assert.match(joined.get(screen),/EXTERNAL_PLAYER_RETRY_TRIAL = true/);
 assert.match(joined.get(gesture),/CINEMA_RETRY_GESTURE_TRIAL = true/);
 assert.match(files.get(screen),/EXTERNAL_PLAYER_RETRY_TRIAL = false/);
 assert.match(files.get(gesture),/CINEMA_RETRY_GESTURE_TRIAL = false/);
});
