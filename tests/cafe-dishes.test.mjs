import test from 'node:test';
import assert from 'node:assert/strict';
import {createCafeDishes,cafeDishWait} from '../public/cafe-dishes.js';
import {createCityWater} from '../public/city-water.js';
import {createLifeSimulation} from '../simulation.mjs';
import {characters} from '../characters.mjs';
import {createCafeAuroresRoom} from '../cafe-aurores-room.mjs';
import {createInteriorMotion} from '../public/interior-motion.js';
import {layoutInteriorResidents} from '../interiors.mjs';
import {prepareSaveExport,parseSaveImport,projectCindyResetSave} from '../public/save-transfer.js';
test('Oscar marche de la machine au rinçage et lave une tasse réellement rendue',()=>{
 const d=createCafeDishes(),w=createCityWater({version:1,raw:0,potable:1,drinks:[]});
 const sim=createLifeSimulation(characters,null,0,{startMinute:600,offlineCatchUp:false,openAvenue:true}),oscar=sim.get('oscar');
 const base=oscar.plan,room=createCafeAuroresRoom({id:'proof'}),motion=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 const frame=()=>motion.update({room,residents:[oscar],dt:.08})[0];
 assert.match(frame().activityStationId,/^cafe:1[01]$/);
 d.used(false);assert.equal(d.view().dirty,0);assert.equal(d.giveBack(false),false);assert.equal(d.giveBack(true),true);
 assert.equal(d.shouldWash({actor:oscar,base,busy:true,water:1}),false);
 assert.equal(d.shouldWash({actor:oscar,base,water:1}),true);
 oscar.plan={...base,key:base.key+':laver',foodDuty:'wash'};
 let moved=false;
 for(let i=0;i<580&&d.view().dirty;i++){
  const a=frame();moved||=a.walking;
  const at=a.motionPhase==='active'&&a.activityStationId==='cafe:10'&&a.activityPose==='cafe-wash';
  d.advance({active:true,seconds:.08,atSink:at?{id:a.id,stationId:a.activityStationId}:null,draw:c=>w.draw('lavabo',c)});
 }
 assert.ok(moved);assert.equal(d.view().washed,1);assert.equal(w.view().potable,0);
});
test('un manque d’eau conserve les tasses sales et la reprise garde la file',()=>{
 const d=createCafeDishes();d.used(true);d.used(false);
 for(let i=0;i<12;i++)assert.equal(d.advance({active:true,seconds:.5,atSink:{id:'oscar',stationId:'cafe:10'},draw:()=>false}),false);
 const sim=createLifeSimulation(characters,null,0,{startMinute:600,offlineCatchUp:false,openAvenue:true});
 const e=prepareSaveExport({...sim.snapshot(0),cafeDishes:d.snapshot()});
 const r=parseSaveImport(e.text).save;assert.deepEqual(r.cafeDishes,d.snapshot());
 assert.deepEqual(projectCindyResetSave(r,{scope:'cindy',restartClock:true}).cafeDishes,{version:1,carried:0,dirty:1,washed:0});
});
test('après deux tasses réelles, Oscar quitte le lavabo pour la machine même si le bac reste plein',()=>{
 const d=createCafeDishes(),w=createCityWater({version:1,raw:0,potable:6,drinks:[]});
 for(let j=0;j<4;j++)d.used(true);
 const sim=createLifeSimulation(characters,null,0,{startMinute:600,offlineCatchUp:false,openAvenue:true}),oscar=sim.get('oscar'),base=oscar.plan;
 const room=createCafeAuroresRoom({id:'pause-plonge'}),motion=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 const step=()=>motion.update({room,residents:[oscar],dt:.08})[0];
 step();
 const washPlan={...base,key:base.key+':laver',foodDuty:'wash'};
 let minute=600,sawMachine=false;
 for(let i=0;i<500;i++){
  const wash=d.shouldWash({actor:oscar,base,busy:false,water:w.view().potable,minute});
  oscar.plan=wash?washPlan:base;
  const a=step(),active=a.motionPhase==='active'&&!a.walking;
  if(active&&a.activityStationId==='cafe:11'&&d.counterTurn(minute))sawMachine=true;
  const at=active&&a.activityStationId==='cafe:10';
  d.advance({active:true,seconds:.08,minute,atSink:at?{id:a.id,stationId:a.activityStationId}:null,draw:c=>w.draw('lavabo',c)});
  minute+=.003;
 }
 assert.ok(sawMachine,'Oscar atteint réellement son poste de service');
 assert.equal(d.view().washed,2);assert.equal(d.view().dirty,2);assert.equal(w.view().potable,4);
 assert.equal(d.shouldWash({actor:oscar,base,busy:true,water:4,minute:606}),false);
 assert.equal(d.shouldWash({actor:oscar,base,water:4,minute:606}),true);
 assert.equal(d.resumeAfterSale(minute),true);
 assert.equal(d.shouldWash({actor:oscar,base,water:4,minute}),true);
});
test('une pause, un mauvais poste et un manque d’eau ne déclenchent pas une tournée terminée',()=>{
 const d=createCafeDishes();
 for(let i=0;i<4;i++)d.used(true);
 for(let i=0;i<12;i++){
  assert.equal(d.advance({active:i>2,seconds:.5,minute:600,atSink:{id:'oscar',stationId:i>8?'cafe:11':'cafe:10'},draw:()=>false}),false);
 }
 assert.equal(d.counterTurn(601),false);
 assert.equal(d.view().dirty,4);
});

test('le comptoir distingue la vaisselle gardée après fermeture, le manque d’eau et le lavage',()=>{
 const d=createCafeDishes();d.used(true);
 const view=()=>d.view(),on={open:true,staffOnShift:true,potable:1,paused:false};
 assert.match(cafeDishWait(view(),{...on,open:false,potable:0}),/prochain quart/);
 assert.match(cafeDishWait(view(),{...on,staffOnShift:false}),/prochain quart/);
 assert.match(cafeDishWait(view(),{...on,potable:0}),/attente d’eau/);
 assert.match(cafeDishWait(view(),{...on,paused:true}),/pause/);
 const next=createCafeDishes(d.snapshot());
 next.advance({seconds:.5,active:true,atSink:{id:'oscar',stationId:'cafe:10'}});
 assert.match(cafeDishWait(next.view(),on),/lave une tasse/);
 assert.equal(next.view().dirty,1);
 for(let j=0;j<5;j++)next.advance({seconds:.5,active:true,atSink:{id:'oscar',stationId:'cafe:10'},draw:f=>f()});
 assert.equal(next.view().washed,1);
 assert.equal(cafeDishWait(next.view(),on),'');
});

test('a recent wash context survives reload and is not invented from talk, a queue, or a different venue',async()=>{
 const {readFileSync}=await import('node:fs'),{runInNewContext}=await import('node:vm');
 const {createCityDaybook}=await import('../public/city-daybook.js');
 const {observeWorldScene}=await import('../world-observation.mjs');
 const g=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const span=(from,to)=>g.slice(g.indexOf(from),g.indexOf(to,g.indexOf(from)));
 const cabinet={id:'oscar',x:0,z:0},life={minute:600};
 const daybook=createCityDaybook({residents:['oscar']});
 const dishes=createCafeDishes();dishes.used(true);
 const env={life,daybook,cafeDishes:dishes,performance:{now:()=>0},explore:{socialWitness:()=>({
  actor:cabinet,view:{kind:'room',label:'Café des Aurores',loc:{type:'venue',venueId:'cafe',buildingId:'cafe-one'}},layout:{hotspots:[],colliders:[]}
 })},cityProps:{visible:()=>[]},cityDirector:{journal:()=>[]},observeWorldScene,lastPhysicalAction:new Map(),
  cityWater:{view:()=>({potable:2}),draw:(_,commit)=>commit()},started:true,worldSession:{owned:true},document:{hidden:false},
  cafeWashPosition:()=>({id:'oscar',stationId:'cafe:10'}),saveLife(){}};
 const {read,step}=runInNewContext(span('function socialWorldEvidence','const sceneClock=')+
  span('function advanceCafeDishes','function returnCafeCup')+'({read:()=>socialWorldEvidence(["oscar"],"cafe")[0]?.recent,step:advanceCafeDishes})',env);
 step(.5);assert.equal(read(),undefined);
 for(let i=0;i<5;i++)step(.5);
 assert.equal(read()?.minute,600);
 env.daybook=createCityDaybook({residents:['oscar'],saved:daybook.snapshot()});
 env.lastPhysicalAction=new Map([['oscar',{action:'other',minute:601}]]);
 life.minute=601;
 assert.equal(read()?.minute,600);
 life.minute=611;assert.equal(read(),undefined);
 life.minute=599;assert.equal(read(),undefined);
 life.minute=601;env.daybook=createCityDaybook({residents:['oscar']});
 env.daybook.record({npcId:'oscar',minute:600,kind:'action',place:'cafe',
  eventId:'conversation:pretend',detail:'A lavé une tasse sale à l’évier du Café.'});
 assert.equal(read(),undefined);
 env.daybook.record({npcId:'oscar',minute:600,kind:'action',place:'atelier',
  eventId:'cafe-wash:1:600',detail:'A lavé une tasse sale à l’évier du Café.'});
 assert.equal(read(),undefined);
 env.daybook.record({npcId:'oscar',minute:600,kind:'action',place:'cafe',
  eventId:'cafe-wash:1',detail:'A lavé une tasse sale à l’évier du Café.'});
 assert.equal(read()?.minute,600,'existing save receipts remain recognized');
});

test('reloading preserves Oscar’s half-batch and the counter turn earned after two real washes',()=>{
 const w=createCityWater({version:1,raw:0,potable:5,drinks:[]});
 const atSink={id:'oscar',stationId:'cafe:10'},actor={id:'oscar',energy:80,toilet:10},
  base={kind:'work',place:'cafe'};
 let d=createCafeDishes();
 for(let i=0;i<4;i++)d.used(true);
 const wash=minute=>{let result;for(let i=0;i<6;i++)result=d.advance({active:true,seconds:.5,atSink,minute,draw:commit=>w.draw('lavabo',commit)});return result;};
 const roundTrip=minute=>{const save=parseSaveImport(prepareSaveExport({version:1,minute,residents:[{id:'oscar',credits:20}],cafeDishes:d.snapshot()}).text).save;d=createCafeDishes(save.cafeDishes);};
 assert.equal(wash(600),true);
 roundTrip(600);
 assert.equal(wash(601),true);
 assert.equal(d.counterTurn(601),true,'two washes across a reload still end the batch');
 roundTrip(601);
 assert.equal(d.counterTurn(605.75),true);
 assert.equal(d.shouldWash({actor,base,water:3,minute:605}),false);
 assert.equal(wash(605),false,'even a late arrival at the sink cannot debit during the counter turn');
 assert.equal(w.view().potable,3);assert.equal(d.view().dirty,2);
 assert.equal(d.counterTurn(606),false);
 assert.equal(d.shouldWash({actor,base,water:3,minute:606}),true);
 assert.equal(wash(606),true);
 assert.equal(w.view().potable,2);assert.equal(d.view().washed,3);
});
