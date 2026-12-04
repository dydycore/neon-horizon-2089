import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {characters} from '../characters.mjs';
import {createLifeSimulation,GARDEN_CARE_ROUNDS,PLACES,YUNA_RESONANCE_TEST_SECONDS} from '../simulation.mjs';
import {createStreetSpaces,resonanceInspectionFrame,drawResonanceInspection} from '../public/street-spaces.js';
import {createStreetTransitions} from '../public/street-transitions.js';
import {buildInteriorCatalog,ensureSafeEntrances,residentInterior} from '../interiors.mjs';
import {residentActivityPose,residentMesh} from '../public/visuals.js';
import {advanceSessionGame,REAL_GAME_MINUTES_PER_SECOND} from '../public/real-game-clock.js';
import {prepareSaveExport,parseSaveImport} from '../public/save-transfer.js';
const yuna=characters.find(n=>n.id==='yuna'),gardens=createStreetSpaces();
const source=fs.readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const layout=source.slice(source.indexOf('let seed=7814'),source.indexOf('const vertexSrc'));
const buildings=new Function(layout+';return colliders;')();
const obstacles=[...buildings,...gardens.colliders];
const simAt=(minute,saved=null)=>createLifeSimulation([yuna],saved,70000,{startMinute:minute,openAvenue:true,pocketVisits:true,offlineCatchUp:false,minutesPerSecond:REAL_GAME_MINUTES_PER_SECOND});
const position=n=>({x:n.x,z:n.z});
const delta=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// Position safe both in the canonical engine and the model actually handed to
// rendering. This uses the real seeded buildings and existing garden fixtures.
test('Yuna walks from her normal garden duty to the real resonance console, operates it and leaves for her next shift',t=>{
 const life=simAt(394.9),n=life.get('yuna'),catalog=ensureSafeEntrances(buildInteriorCatalog(buildings,[n],PLACES,{streetFrontages:true}));
 const street=createStreetTransitions({catalog,crowdRelief:true,exactObstacles:()=>obstacles});
 life.setStreetObstacles(()=>obstacles.filter(b=>Math.abs(b.x)-b.w/2<7.45));
 const pose=dt=>street.update({residents:[n],locations:{yuna:residentInterior(n,catalog)},dt})[0];
 let actor=pose(0),motionFrames=0,completeFrames=0,signals=0;const phases=new Set();
 const real=gardens.hotspots.find(h=>h.id==='resonant-membranes'),{point}=GARDEN_CARE_ROUNDS.yuna;
 assert.ok(real&&delta(real,point)<.12);assert.ok(gardens.isPositionSafe(point.x,point.z,.32));
 assert.equal(n.resonanceInspection,null);assert.equal(resonanceInspectionFrame(actor),null);
 for(let i=0;i<440;i++){
  advanceSessionGame(life,.25);const old=actor;actor=pose(.25);
  if(old&&actor){assert.ok(delta(old,actor)<.53);if(delta(old,actor)>.01)motionFrames++;}
  if(!actor)continue;
  assert.ok(gardens.isPositionSafe(actor.x,actor.z,.27));
  const frame=resonanceInspectionFrame(actor);
  if(!frame)continue;
  phases.add(frame.phase);if(frame.completedAt!==null)completeFrames++;
  assert.equal(actor.route.length,0);assert.equal(actor.motionPhase,'street');assert.ok(delta(actor,point)<.18);
  const draw=[];assert.ok(drawResonanceInspection({box:(...args)=>draw.push(args)},frame));
  assert.equal(draw.length,frame.pulse>.04?5:3);
  assert.ok(draw.every(row=>row.slice(0,6).every(Number.isFinite)));
  if(frame.pulse>.04){signals++;assert.equal(frame.activityPose,'yuna-test');}
 }
 assert.ok(motionFrames>20);assert.ok(completeFrames>5);assert.ok(signals>5);assert.deepEqual([...phases].sort(),['listen','read','test']);
 assert.equal(n.publicMotion,null,'a real console inspection does not pace into garden furniture');
 assert.equal(n.journal.filter(j=>j.text.includes('a testé le pupitre')).length,1);
 life.alignClock(441);assert.equal(n.resonanceInspection,null);assert.notEqual(n.plan.careFixture,'resonant-membranes');
 for(let i=0;i<100;i++){advanceSessionGame(life,.25);actor=pose(.25);assert.equal(resonanceInspectionFrame(actor),null);}
 assert.ok(delta(n,point)>5);t.diagnostic(JSON.stringify({motionFrames,completeFrames,signals,minuteRange:'06:35–07:20'}));
});

test('proof requires elapsed active work at the fixture; save keeps evidence, never an old active effect',()=>{
 const life=simAt(402),n=life.get('yuna');assert.deepEqual(position(n),GARDEN_CARE_ROUNDS.yuna.point);
 const fields=()=>n.resonanceInspection;
 life.paused=true;assert.equal(advanceSessionGame(life,1),0);life.paused=false;
 life.meet('yuna');assert.equal(resonanceInspectionFrame(n),null);advanceSessionGame(life,1);life.release('yuna');
 assert.equal(fields(),null);assert.equal(n.journal.filter(j=>j.text.includes('a testé le pupitre')).length,0);
 for(let i=0;i<YUNA_RESONANCE_TEST_SECONDS-1;i++)advanceSessionGame(life,1);
 assert.equal(fields().completedAt,null);
 const base=resonanceInspectionFrame(n);assert.ok(base);
 for(const unsafe of [{motionQueued:true},{held:true},{walking:true},{route:[{x:10,z:-32}]},{motionPhase:'leaving'},{interior:true},{x:n.x+.6}, {plan:{...n.plan,key:'wrong'}}]){
  assert.equal(resonanceInspectionFrame({...n,...unsafe}),null);
 }
 advanceSessionGame(life,1);assert.equal(fields().completedAt,402);
 const snapshot=life.snapshot(1000);assert.equal(snapshot.residents[0].resonanceInspection,undefined);
 const loaded=simAt(0,parseSaveImport(prepareSaveExport(snapshot,{exportedAt:2000}).text).save),again=loaded.get('yuna');
 assert.equal(resonanceInspectionFrame(again),null);assert.equal(again.journal.filter(j=>j.text.includes('a testé le pupitre')).length,1);
 for(let i=0;i<YUNA_RESONANCE_TEST_SECONDS+1;i++)advanceSessionGame(loaded,1);
 assert.ok(resonanceInspectionFrame(again)?.completedAt===402);assert.equal(again.journal.filter(j=>j.text.includes('a testé le pupitre')).length,1);
});

test('listen, handheld test and read poses are distinct and never override ordinary walks or dialogue',()=>{
 const life=simAt(402),n=life.get('yuna');
 const poses=['yuna-listen','yuna-test','yuna-read'].map(activityPose=>residentActivityPose({...n,activityPose},1.2));
 assert.notDeepEqual(poses[0].hands,poses[1].hands);assert.notDeepEqual(poses[1].hands,poses[2].hands);
 assert.deepEqual(poses.map(p=>p.prop),[null,'resonance-probe','resonance-probe']);
 const walking=residentActivityPose({...n,activityPose:'yuna-test',walking:true},1.2),talk=residentActivityPose({...n,activityPose:'yuna-test',conversationGesture:'talk'},1.2);
 assert.equal(walking.kind,'walk');assert.equal(talk.prop,null);
 for(const activityPose of ['yuna-listen','yuna-test','yuna-read'])assert.ok(residentMesh({...n,activityPose},1.2,1).limbs.every(Number.isFinite));
});

test('the real console collider, interaction and test lights are entirely in the Jardin des résonances',()=>{
 const garden=gardens.spaces.find(s=>s.id==='east-resonance'),{bounds}=garden;
 const inGarden=(x,z,w=0,d=0)=>x-w/2>=bounds.minX&&x+w/2<=bounds.maxX&&z-d/2>=bounds.minZ&&z+d/2<=bounds.maxZ;
 const all=gardens.colliders.filter(c=>c.id==='east-resonance-console');
 assert.equal(all.length,1);assert.ok(all.every(c=>inGarden(c.x,c.z,c.w,c.d)));
 const {x,z}=GARDEN_CARE_ROUNDS.yuna.point;assert.ok(inGarden(x,z,.64,.64));
 const hotspot=gardens.hotspots.find(s=>s.id==='resonant-membranes');
 assert.ok(inGarden(hotspot.x,hotspot.z));
 const testLights=[];drawResonanceInspection({box:(x,_y,z,w,_h,d)=>testLights.push(inGarden(x,z,w,d))},{fixture:'resonant-membranes',pulse:1});
 assert.deepEqual(testLights,[true,true,true,true,true]);
});
