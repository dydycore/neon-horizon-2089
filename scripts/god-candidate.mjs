// Development-only rehearsal for the first bounded God capability.
// It accepts no game dialogue, generated source, paths or commands from the game.
// This is a permission-restricted build copy of reviewed source, not a sandbox
// for untrusted arbitrary code, and has no route to the hosted game or a save.
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {mkdtemp, readdir, readFile, writeFile, mkdir, rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {readGodCapabilityHandoff,GOD_ARTIFACT_MAX,GOD_UNPACKED_MAX} from '../public/god-workshop.js';
export {readGodCapabilityHandoff};

const source=dirname(dirname(fileURLToPath(import.meta.url)));
const tests=['god-capability-supervisor','god-workshop','god-team','cinema-surface','projection-promise'].map(n=>'tests/'+n+'.test.mjs');
const fixed=['.openai/hosting.json','package.json','scripts/build.mjs','scripts/costume-assets.mjs','scripts/god-bundle-probe.mjs','scripts/god-activation-probe.mjs','tests/rendering.test.mjs','server.mjs','characters.mjs','services.mjs','lore.mjs','simulation.mjs','campaign.mjs','relationships.mjs','experiences.mjs','narrative-world.mjs','world-observation.mjs','world-consequences.mjs','interiors.mjs','cafe-aurores-room.mjs','sanitary-fixtures.js',...tests];
function hash(bytes){return createHash('sha256').update(bytes).digest('hex');}
// Retain exactly the two already-built deployment files, never source,
// transcripts, credentials, or paths taken from a dossier. Fixed ustar.
function deploymentArchive(entries){
 const chunks=[];
 for(const [name,bytes] of entries){
  const h=Buffer.alloc(512);
  h.write(name,0,'ascii');
  const octal=(value,offset,width)=>h.write(value.toString(8).padStart(width-1,'0')+'\0',offset,'ascii');
  octal(0o644,100,8);octal(0,108,8);octal(0,116,8);
  octal(bytes.length,124,12);octal(0,136,12);
  h.fill(32,148,156);h.write('0',156,'ascii');h.write('ustar\0'+'00',257,'ascii');
  h.write([...h].reduce((a,b)=>a+b,0).toString(8).padStart(6,'0')+'\0 ',148,'ascii');
  chunks.push(h,bytes,Buffer.alloc((512-bytes.length%512)%512));
 }
 chunks.push(Buffer.alloc(1024));
 if(chunks.reduce((size,chunk)=>size+chunk.length,0)>GOD_UNPACKED_MAX)throw new Error('Paquet décompressé trop volumineux.');
 const packed=gzipSync(Buffer.concat(chunks),{level:9});
 if(packed.length>GOD_ARTIFACT_MAX)throw new Error('Paquet compressé trop volumineux.');
 return packed;
}
async function retainPackage(root,receipt){
 const worker=await readFile(join(root,'dist/server/index.js'));
 if(hash(worker)!==receipt.workerDigest)throw new Error('Paquet modifié après les tests.');
 const hosting=await readFile(join(root,'dist/.openai/hosting.json'));
 const archive=deploymentArchive([['.openai/hosting.json',hosting],['server/index.js',worker]]);
 const artifactDigest=hash(archive);
 const dir=await mkdtemp(join(tmpdir(),'neon-god-tested-'));
 try{
  const artifactPath=join(dir,'candidate.tar.gz');
  await writeFile(artifactPath,archive,{flag:'wx',mode:0o600});
  await writeFile(join(dir,'rapport.json'),JSON.stringify({...receipt,artifactDigest},null,2)+'\n',{flag:'wx',mode:0o600});
  return {...receipt,artifactDigest,artifactPath};
 }catch(e){await rm(dir,{recursive:true,force:true});throw e;}
}
async function publicInputs(dir){
 const entries=await readdir(join(source,dir),{withFileTypes:true});
 const paths=[];
 for(const entry of entries){
  if(!/^[a-z0-9_-]+(?:\.[a-z0-9]+)?$/i.test(entry.name))continue;
  const path=dir+'/'+entry.name;
  if(entry.isDirectory()&&['public/audio','public/portraits','public/galerie-designs'].includes(path))paths.push(...await publicInputs(path));
  else if(entry.isFile()&&(dir==='public/galerie-designs'?/^[0-9]{2}\.jpg$/.test(entry.name):/\.(?:js|mjs|css|html|mp3|json|svg|webp)$/i.test(entry.name)))paths.push(path);
 }
 return paths;
}
function run(root,command,{expectedTests=false,compiledPrism=false,minTests=27}={}){
 const r=spawnSync(process.execPath,['--permission','--allow-fs-read='+root,'--allow-fs-write='+root,...command],{
  cwd:root,env:{LANG:'C.UTF-8',TZ:'UTC',TMPDIR:root,...(compiledPrism?{NEON_COMPILED_PRISM:'1'}:{})},encoding:'utf8',timeout:45000,maxBuffer:2*1024*1024,
 });
 if(r.error?.code==='ETIMEDOUT')return 'timed-out';
 if(r.status!==0)return 'failed';
 if(expectedTests){
  const read=name=>Number(r.stdout?.match(new RegExp('^# '+name+' (\\d+)$','m'))?.[1]);
  if(read('tests')<minTests||!Number.isSafeInteger(read('tests'))||read('pass')!==read('tests')||read('fail')!==0||read('skipped')!==0)return 'failed';
 }
 return 'passed';
}
async function readCompiledRelease(root){
 const all=await readFile(join(root,'assets.mjs'),'utf8');
 return JSON.parse(JSON.parse(all.trim().slice('export const assets = '.length,-1))['/game-release.json'].body).release;
}
const retryPlan='external-player-retry',artPlan='avenue-prism-art';
const recipes=Object.freeze({
 [retryPlan]:{capability:'external-screen-proof',parts:[
  {role:'screen-engine',path:'public/cinema-surface.js',marker:'export const EXTERNAL_PLAYER_RETRY_TRIAL = false;',contract:/^export const EXTERNAL_PLAYER_RETRY_CONTRACT = (\d+);$/m},
  {role:'launch-gesture',path:'public/game.js',marker:'const CINEMA_RETRY_GESTURE_TRIAL = false;',contract:/^const CINEMA_RETRY_EXPECTED_CONTRACT = (\d+);$/m}
 ]},
 [artPlan]:{capability:'avenue-art-trial',parts:[
  {role:'scene-art',path:'public/urban-art.js',marker:'export const AVENUE_ART_TRIAL = false;'}
 ]}
});
// Local source only. Check all reviewed contributions first so a missing
// resource or a conflicting interface cannot produce a half-integrated candidate.
export function composeGodRecipe(plan,files){
 const recipe=Object.hasOwn(recipes,plan)?recipes[plan]:null;
 if(!recipe||!(files instanceof Map))throw Error('Recette locale inconnue.');
 const output=new Map(),versions=new Set(),roles=new Set();
 for(const part of recipe.parts){
  const input=files.get(part.path);
  if(typeof input!=='string'||input.split(part.marker).length!==2||output.has(part.path)||roles.has(part.role))
   throw Error('Contribution locale absente ou incompatible.');
  roles.add(part.role);
  if(part.contract){
   const declarations=[...input.matchAll(new RegExp(part.contract.source,part.contract.flags+'g'))];
   const version=declarations[0]?.[1];
   if(declarations.length!==1||version!=='1')throw Error('Contrat local incompatible.');
   versions.add(version);
  }
  output.set(part.path,input.replace(part.marker,part.marker.replace(' = false;', ' = true;')));
 }
 if(versions.size>1)throw Error('Contrats locaux incompatibles.');
 return output;
}
// This factory describes the registered local tool; it cannot claim a
// model, a permission or a procedure taken from player-controlled text.
export function getGodCandidateRole(capability){
 const plan=Object.keys(recipes).find(k=>recipes[k].capability===capability);
 return plan?Object.freeze({schema:1,profileVersion:1,id:'angel-'+capability,capability,plan,tool:'bounded-local-rehearsal'}):null;
}
export async function rehearseGodCandidate({exercise='none',handoff,exportArtifact=false,plan=null}={}){
 if(!['none','build-failure','bundle-failure','save-gate-failure','test-failure'].includes(exercise))throw new Error('Exercice inconnu.');
 const basis=handoff===undefined?null:readGodCapabilityHandoff(handoff);
 const recipe=plan!==null&&Object.hasOwn(recipes,plan)?recipes[plan]:null;
 if((exportArtifact&&!basis)||handoff!==undefined&&(!basis||exercise!=='none')||plan!==null&&(!recipe||!basis||basis.baseRelease==='local'||basis.capability!==recipe.capability))throw new Error('Dossier de chantier invalide.');
 const root=await mkdtemp(join(tmpdir(),'neon-god-candidate-'));
 try{
  const paths=[...fixed,...await publicInputs('public')].sort(), inputs=[];
  for(const path of paths){
   let bytes=await readFile(join(source,path));
   if(path==='server.mjs'&&exercise==='build-failure')
    bytes=Buffer.concat([Buffer.from("import {missingFixtureBinding} from './lore.mjs';\n"),bytes]);
   if(path==='server.mjs'&&exercise==='bundle-failure')
    bytes=Buffer.from(bytes.toString('utf8').replace("path === '/api/status'","path === '/api/wrong-fixture-status'"));
   if(path==='public/release-checkpoint.js'&&exercise==='save-gate-failure')
    bytes=Buffer.from(bytes.toString('utf8').replace("typeof validate!=='function'||validate(save,prepared)!==true","false"));
   if(path===tests.at(-1)&&exercise==='test-failure')
    bytes=Buffer.concat([bytes, Buffer.from("\ntest('Échec volontaire',()=>{throw new Error('Simulation de test raté');});\n")]);
   const dest=join(root,path);
   await mkdir(dirname(dest),{recursive:true});
   await writeFile(dest,bytes);
   inputs.push([path,hash(bytes)]);
  }
  const receipt={version:1,capability:basis?.capability||'external-screen-proof',scope:'development-rehearsal',
   inputDigest:hash(JSON.stringify(inputs)),basis,exercise,build:run(root,['scripts/build.mjs']),
   bundle:'not-run',tests:'not-run',workerDigest:null,candidateRelease:null,activation:'not-requested',sceneProof:'not-run'};
  if(receipt.build!=='passed')return receipt;
  receipt.build=run(root,['--check','dist/server/index.js']);
  if(receipt.build!=='passed')return receipt;
  let release=await readCompiledRelease(root);
  if(!/^[a-f0-9]{16}$/.test(release)){receipt.build='failed';return receipt;}
  if(basis&&basis.baseRelease!=='local'&&basis.baseRelease!==release){
   const error=new Error('Le dossier ne correspond pas aux sources de départ compilées.');
   error.code='STALE_GOD_BASE';
   throw error;
  }
  if(recipe){
   // This option cannot accept code, file names, or a plan from the game.
   // Confirm the unmodified base first; compile a separate reviewed variant.
   await writeFile(join(root,'dist/server/baseline.js'),await readFile(join(root,'dist/server/index.js')));
   let changes;
   try{
    const sources=new Map(await Promise.all(recipe.parts.map(async ({path})=>[path,await readFile(join(root,path),'utf8')])));
    changes=composeGodRecipe(plan,sources);
   }catch{
    receipt.build='failed';return receipt;
   }
   for(const [path,source] of changes)await writeFile(join(root,path),source);
   receipt.plan=plan;
   receipt.inputDigest=hash(JSON.stringify(inputs.map(([p,h])=>[p,changes.has(p)?hash(changes.get(p)):h])));
   receipt.build=run(root,['scripts/build.mjs']);
   if(receipt.build==='passed')receipt.build=run(root,['--check','dist/server/index.js']);
   if(receipt.build!=='passed')return receipt;
   const variant=await readCompiledRelease(root);
   if(variant===release||!/^[a-f0-9]{16}$/.test(variant)){receipt.build='failed';return receipt;}
   release=variant;
  }
  receipt.candidateRelease=release;
  receipt.workerDigest=hash(await readFile(join(root,'dist/server/index.js')));
  receipt.bundle=run(root,['scripts/god-bundle-probe.mjs']);
  if(receipt.bundle==='passed'&&recipe){
   receipt.bundle=run(root,['scripts/god-activation-probe.mjs',plan]);
   if(receipt.bundle==='passed'&&plan===artPlan)receipt.bundle=run(root,
    ['--test','--test-isolation=none','--test-reporter=tap','--test-name-pattern=balise Prismatique','tests/rendering.test.mjs'],{compiledPrism:true,expectedTests:true,minTests:1});
   if(receipt.bundle==='passed'){
    receipt.rehearsedSwitch='isolated-round-trip';
    if(plan===artPlan)receipt.softwareCheck='wall-render-compared';
   }
  }
  if(receipt.bundle!=='passed')return receipt;
  receipt.tests=run(root,['--test','--test-isolation=none','--test-reporter=tap',...tests],{expectedTests:true});
  return exportArtifact&&receipt.tests==='passed'?await retainPackage(root,receipt):receipt;
 }finally{await rm(root,{recursive:true,force:true});}
}
// Local dispatcher: only the validated capability selects a reviewed recipe.
export async function dispatchGodCandidate(handoff){
 const basis=readGodCapabilityHandoff(handoff);
 if(!basis||basis.baseRelease==='local')throw new Error('Dossier de chantier invalide.');
 const role=getGodCandidateRole(basis.capability);
 if(!role)throw new Error('Aucun plan d’atelier approuvé.');
 return rehearseGodCandidate({handoff:basis,plan:role.plan,exportArtifact:true});
}
async function readBoundedHandoff(){
 const chunks=[];let total=0;
 for await(const bytes of process.stdin){
  total+=bytes.length;if(total>1024)throw new Error('Dossier de chantier trop volumineux.');
  chunks.push(bytes);
 }
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
async function main(args){
 if(args.length>1||args[0]&&!['--exercise-build-failure','--exercise-bundle-failure','--exercise-save-gate-failure','--exercise-test-failure','--dossier-stdin','--export-tested-package','--rehearse-external-retry','--rehearse-avenue-art','--dispatch-dossier','--dispatch-bridge'].includes(args[0])){
  process.stderr.write('Option inconnue.\n');process.exitCode=2;return;
 }
 const exercise=args[0]==='--exercise-build-failure'?'build-failure':args[0]==='--exercise-bundle-failure'?'bundle-failure':args[0]==='--exercise-save-gate-failure'?'save-gate-failure':args[0]==='--exercise-test-failure'?'test-failure':'none';
 let r;
 try{r=['--dispatch-dossier','--dispatch-bridge'].includes(args[0])?await dispatchGodCandidate(await readBoundedHandoff()):await rehearseGodCandidate({exercise,...(['--dossier-stdin','--export-tested-package','--rehearse-external-retry','--rehearse-avenue-art'].includes(args[0])?{handoff:await readBoundedHandoff(),exportArtifact:args[0]!=='--dossier-stdin',plan:args[0]==='--rehearse-external-retry'?retryPlan:args[0]==='--rehearse-avenue-art'?artPlan:null}:{})});}
 catch(error){
  process.stderr.write(error?.code==='STALE_GOD_BASE'?'La version de départ du dossier ne correspond pas à la copie compilée. Reprendre le dossier de la version active.\n':'Contrôle interrompu ou dossier de chantier invalide.\n');
  process.exitCode=2;return;
 }
 const {artifactPath,...report}=r;
 if(artifactPath)process.stderr.write('Paquet vérifié (non publié) : '+artifactPath+'\n');
 process.stdout.write(JSON.stringify(args[0]==='--dispatch-bridge'?r:report,null,2)+'\n');
 if(r.build!=='passed'||r.bundle!=='passed'||r.tests!=='passed')process.exitCode=1;
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])await main(process.argv.slice(2));
