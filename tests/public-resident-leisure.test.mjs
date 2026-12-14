import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {characters} from '../characters.mjs';
import {createLifeSimulation,GARDEN_ACTIVITY_SPOTS} from '../simulation.mjs';
import {advanceSessionGame} from '../public/real-game-clock.js';
import {createStreetSpaces} from '../public/street-spaces.js';
import {publicResidentLeisure} from '../public/public-resident-leisure.js';
// Day zero’s real park break follows Oscar’s afternoon at the Café.
const OSCAR_PARK_BREAK=17*60;
const s='east-resonance',spots=GARDEN_ACTIVITY_SPOTS,P=spots[s];
const actor=(patch={})=>({id:'oscar',x:P.x,z:P.z,streetTransitionPhase:'street',
 plan:{leisureSpot:s,key:'0:leisure|garden-movement',leisureActivity:'dance'},
 gardenLeisure:{spot:s,key:'0:leisure',activity:'dance',seconds:2,done:false},...patch});
const src=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const cityWalls=[...new Function(src.slice(src.indexOf('let seed=7814'),src.indexOf('const vertexSrc'))+';return colliders;')(),...createStreetSpaces().colliders];

test('both movement circles are palpably inside the gardens, free of actual buildings, furniture and through-lanes',()=>{
 for(const [id,p] of Object.entries(spots)){
  const b=createStreetSpaces().spaces.find(x=>x.id===id).bounds;
  assert.ok(p.x-p.r>b.minX&&p.x+p.r<b.maxX&&p.z-p.r>b.minZ&&p.z+p.r<b.maxZ);
  assert.ok(p.z+p.r < -33.1);
  assert.ok(!cityWalls.some(o=>Math.hypot(Math.max(0,Math.abs(o.x-p.x)-o.w/2),Math.max(0,Math.abs(o.z-p.z)-o.d/2))<p.r));
 }
});
test('visible leisure requires actual arrival, elapsed activity and a clear exercise circle',()=>{
 assert.equal(publicResidentLeisure(actor(),{spots}).label,'Danse');
 const blocked={id:'pavel',x:P.x+.5,z:P.z};
 assert.equal(publicResidentLeisure(actor(),{spots,actors:[blocked]}),null);
 assert.equal(publicResidentLeisure(actor(),{spots,player:blocked}),null);
 assert.equal(publicResidentLeisure(actor(),{spots,obstacles:[{x:P.x,z:P.z,w:1,d:1}]}),null);
 for(const patch of [{x:P.x+1},{walking:true},{route:[P]},{conversationGesture:'talk'},{held:true},{streetTransitionPhase:'queued-entry'},
  {gardenLeisure:{...actor().gardenLeisure,seconds:0}},{gardenLeisure:{...actor().gardenLeisure,done:true}}])
  assert.equal(publicResidentLeisure(actor(patch),{spots}),null);
});
test('Oscar walks to a real activity, does it for limited real time, and resumes his leisure plan',()=>{
 const city=createLifeSimulation(characters,null,0,{openAvenue:true,pocketVisits:true,offlineCatchUp:false,startMinute:OSCAR_PARK_BREAK,minutesPerSecond:1/60});
 city.setStreetObstacles(()=>cityWalls);
 const n=city.get('oscar');
 let distance=0,seenRunning=false,seenChosen=false,old={...n};
 for(let i=0;i<430;i++){
  advanceSessionGame(city,.2);
  distance+=Math.hypot(n.x-old.x,n.z-old.z);
  old={...n};
  seenChosen||=!!n.plan.leisureSpot;
  seenRunning||=publicResidentLeisure({...n,streetTransitionPhase:'street'},{spots,obstacles:cityWalls})?.pose==='dance';
 }
 assert.ok(seenChosen&&seenRunning&&distance>2);
 assert.equal(n.plan.leisureSpot,undefined);
 assert.ok(n.gardenLeisure.done);
 assert.equal(city.snapshot(0).residents.find(x=>x.id===n.id).gardenLeisure,undefined);
});
test('a blocked or occupied station cannot report a performed activity',()=>{
 const city=createLifeSimulation(characters,null,0,{openAvenue:true,pocketVisits:true,offlineCatchUp:false,startMinute:OSCAR_PARK_BREAK,minutesPerSecond:1/60});
 let blocked=false;
 city.setStreetObstacles(()=>blocked?[...cityWalls,...Object.values(spots).map(p=>({x:p.x,z:p.z,w:.9,d:.9}))]:cityWalls);
 const n=city.get('oscar');
 for(let i=0;i<200&&!n.plan.leisureSpot;i++)advanceSessionGame(city,.2);
 assert.ok(n.plan.leisureSpot);
 blocked=true;
 advanceSessionGame(city,.2);
 assert.equal(n.plan.leisureSpot,undefined);
 assert.ok(n.gardenLeisure.done);
 assert.equal(n.gardenLeisure.seconds,0);
});
test('a player in the exercise circle pauses the actual activity clock, which resumes when clear',()=>{
 const city=createLifeSimulation(characters,null,0,{openAvenue:true,pocketVisits:true,offlineCatchUp:false,startMinute:OSCAR_PARK_BREAK,minutesPerSecond:1/60});
 let guest=null;
 city.setStreetObstacles(()=>cityWalls,{guest:()=>guest});
 const oscar=city.get('oscar');
 for(let i=0;i<360&&!(oscar.gardenLeisure?.seconds>1);i++)advanceSessionGame(city,.2);
 const active=oscar.gardenLeisure;
 assert.ok(active?.seconds>1&&!active.done);
 guest={x:spots[active.spot].x,z:spots[active.spot].z};
 const seconds=active.seconds;
 for(let i=0;i<12;i++)advanceSessionGame(city,.2);
 assert.equal(active.seconds,seconds);
 assert.equal(active.done,false);
 assert.equal(publicResidentLeisure({...oscar,streetTransitionPhase:'street'},{spots,player:guest}),null);
 guest=null;
 for(let i=0;i<5;i++)advanceSessionGame(city,.2);
 assert.ok(active.seconds>seconds);
 assert.equal(active.blockedAt,null);
});
test('Rio uses the board only after walking from a normal morning work plan to the exercise circle',()=>{
 const city=createLifeSimulation(characters,null,0,{openAvenue:true,pocketVisits:true,offlineCatchUp:false,startMinute:780,minutesPerSecond:1/60,hasSkate:id=>id==='rio'});
 city.setStreetObstacles(()=>cityWalls);
 const rio=city.get('rio');
 assert.equal(rio.plan.stage,'work-a');
 assert.equal(publicResidentLeisure({...rio,streetTransitionPhase:'street'},{spots,obstacles:cityWalls,ownsSkate:id=>id==='rio'}),null);
 let seen=false;
 for(let i=0;i<410&&!seen;i++){
  advanceSessionGame(city,.2);
  const pose=publicResidentLeisure({...rio,streetTransitionPhase:'street'},{spots,obstacles:cityWalls,ownsSkate:id=>id==='rio'});
  if(pose?.pose==='practice-skate')seen=true;
 }
 assert.equal(seen,true);
 assert.equal(rio.plan.kind,'work');
 assert.equal(rio.lastTaskKey,rio.plan.exerciseBaseKey);
});

test('no skateboard mesh without possession, and park positions survive an uncoupled save export',async()=>{
 const {prepareSaveExport,parseSaveImport}=await import('../public/save-transfer.js');
 const n=actor({id:'rio',plan:{...actor().plan,leisureActivity:'practice-skate',leisureGear:'rio:skate_planche'},
  gardenLeisure:{...actor().gardenLeisure,activity:'practice-skate',gearId:'rio:skate_planche'}});
 assert.equal(publicResidentLeisure(n,{spots}),null);
 assert.equal(publicResidentLeisure(n,{spots,ownsSkate:()=>false}),null);
 assert.equal(publicResidentLeisure(n,{spots,ownsSkate:id=>id==='rio'}).pose,'practice-skate');
 const save={version:1,minute:780,residents:[{id:'rio',x:P.x,z:P.z}]};
 const out=parseSaveImport(prepareSaveExport(save,{exportedAt:2000}).text).save;
 assert.deepEqual(out.residents[0],save.residents[0]);
});

test('contact adapts to disposition, consent, affinity and disagreement',async()=>{
 const {streetContactMotive,streetContactTraits}=await import('../public/public-resident-leisure.js');
 const a={id:'elio',name:'Elio',social:20,hunger:15,energy:80,toilet:12,plan:{kind:'social'},personality:'extrêmement sociable, franc'};
 const b={...a,id:'sora',name:'Sora',social:65,personality:'réservée, discrète'};
 const profiles={elio:streetContactTraits(a,{motive:{sociability:75},emotion:'joie'}),
  sora:streetContactTraits(b,{motive:{sociability:25},emotion:'tristesse'})};
 const options={minute:790,projectFor:()=> 'Tester un nouveau montage sonore',driveFor:id=>profiles[id]};
 assert.equal(profiles.elio.temperament,'sociable');assert.equal(profiles.sora.temperament,'réservé');
 assert.equal(streetContactMotive(a,b,options),null,'being nearby does not override a need for quiet');
 profiles.sora={...profiles.sora,quiet:false,emotion:'joie',want:53};
 const first=streetContactMotive(a,b,options);
 assert.equal(first.delta,1);assert.match(first.lines[0].text,/moi c’est Elio/);assert.match(first.lines[1].text,/Sora.*rencontrer/);
 assert.equal(streetContactMotive(a,b,{...options,recent:[first.topic]}),null);
 profiles.elio=streetContactTraits(a,{motive:{sociability:75},emotion:'colère'});
 const argument=streetContactMotive(a,b,{...options,known:true,relation:{rivalry:35}});
 assert.equal(argument.delta,-1);assert.match(argument.lines[1].text,/demanderais d’abord un autre avis/);
 assert.equal(streetContactMotive(a,{...b,walking:true},options),null);
});

test('a bounded approach cannot enter a blocked area or change the two current plans',async()=>{
 const {characters}=await import('../characters.mjs');
 const {createLifeSimulation}=await import('../simulation.mjs');
 const sim=createLifeSimulation(characters,null,0,{openAvenue:true,minutesPerSecond:1/60});
 const a=sim.get('elio'),b=sim.get('sora');
 Object.assign(a,{x:8,z:-23,held:false,busy:false,walking:false,sleeping:false,route:[],plan:{kind:'social',key:'a',outdoor:true}});
 Object.assign(b,{x:8,z:-19,held:false,busy:false,walking:false,sleeping:false,route:[],plan:{kind:'leisure',key:'b',outdoor:true}});
 const at={x:8,z:-20.8},before={...a};
 assert.equal(sim.beginPublicSocialWalk('elio','sora',at,p=>p.z<-22),false);
 assert.equal(sim.beginPublicSocialWalk('elio','sora',{x:5,z:-21},()=>true),false);
 assert.deepEqual(a.route,before.route);
 assert.equal(sim.beginPublicSocialWalk('elio','sora',at,()=>true),true);
 assert.deepEqual(a.route,[at]);assert.equal(a.walking,true);
 assert.equal(b.walking,false);assert.strictEqual(a.plan,before.plan);assert.equal(b.plan.key,'b');
 assert.equal(sim.beginPublicSocialWalk('elio','sora',at,()=>true),false);
});
