import test from 'node:test';
import assert from 'node:assert/strict';
import {createCafeDishes} from '../public/cafe-dishes.js';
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
