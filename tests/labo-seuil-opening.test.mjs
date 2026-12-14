import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SESSION_START_MINUTE} from '../public/real-game-clock.js';
import {createInteriorRoom} from '../interiors.mjs';
import {buildServiceCatalog,getVenueServiceStatus} from '../services.mjs';
import {LIFE_PROFILES,PLACES} from '../simulation.mjs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('the explicit Seuil test and the original default start are separate; ordinary saves resume normally',()=>{
 const g=read('public/game.js'),xp=read('public/exploration.js');
 assert.equal(SESSION_START_MINUTE,600);
 const state=getVenueServiceStatus('seuil',{minute:600,catalog:buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES})});
 assert.equal(state.deskOpen,false,'the specialized arrival does not fake a staffed shift');
 assert.match(g,/if\(openInSeuil\)\{void enterWorld\(false,true\);return;\}/);
 assert.match(g,/if\(!openInSeuil\|\|!explore.enterAtSeuilForOpening\(\)\)/);
 assert.match(g,/const restored=fromSeuil\|\|\(!artPreview&&explore.restoreLocation\(\)\)/);
 assert.match(xp,/restoreSeuil\?seuilArrivalDoor:p.type==='bridge'/);
 const room=createInteriorRoom({id:'test-seuil',venueIds:['seuil'],floorCount:3},{type:'venue',venueId:'seuil'});
 assert.ok(room.spawn&&room.exit);
});
test('only the opening or the already-saved lab location can bypass the reception hours',()=>{
 const xp=read('public/exploration.js');
 const a=xp.slice(xp.indexOf(' let seuilOpeningUsed='),xp.indexOf(' function enter(buildingId'));
 let taps=[],saved={},catalog={venueBuilding:{seuil:'building'}},current=null;
 const testFn=new Function('catalog','saved','enter','current','seuilArrivalDoor','room','canMove','host',a+'\nreturn enterAtSeuilForOpening;');
 const host={player:{},save(){}},room={openingBed:{stand:{x:-4.25,z:-8.43}}};
 const go=testFn(catalog,saved,(id,sel,token)=>(taps.push([id,sel,token]),true),null,Symbol('seuilArrivalDoor'),room,()=>true,host);
 assert.equal(go(),true);assert.equal(go(),false);assert.deepEqual(host.player,room.openingBed.stand);
 assert.equal(taps.length,1);assert.deepEqual(taps[0].slice(0,2),['building',{type:'venue',venueId:'seuil'}]);
 for(const v of [{campaign:{}},{location:{type:'street'}}])assert.equal(testFn(catalog,v,()=>{throw Error('normal resume cannot start a new run');})(),false);
 assert.match(xp,/state\?\.venueOpen===false&&\!\(seuilArrival&&selection.venueId==='seuil'&&building.id===catalog.venueBuilding.seuil\)/);
});


test('starter room contains a real pillow, clear standing point and two nearby clue controls',()=>{
 const room=createInteriorRoom({id:'test-seuil',venueIds:['seuil'],floorCount:3},{type:'venue',venueId:'seuil'});
 const {eye,stand}=room.openingBed;
 assert.ok(eye.y<1.2&&eye.z<-8);
 assert.ok(room.colliders.some(c=>Math.abs(c.x-eye.x)<c.w/2&&Math.abs(c.z-eye.z)<c.d/2));
 assert.ok(!room.colliders.some(c=>Math.abs(c.x-stand.x)<c.w/2+.22&&Math.abs(c.z-stand.z)<c.d/2+.22));
 const clues=room.hotspots.filter(p=>p.kind==='seuil-opening-clue');
 assert.deepEqual(clues.map(p=>p.id),['seuil_opening_trace','seuil_opening_recorder']);
 assert.ok(clues.every(c=>Math.hypot(c.x-stand.x,c.z-stand.z)<2));
});

test('an interrupted wake resumes only at the same bed, not for regular visitors or other rooms',async()=>{
 const {isSeuilWakePosition}=await import('../public/arrival-opening.js');
 const room=createInteriorRoom({id:'test-seuil',venueIds:['seuil'],floorCount:3},{type:'venue',venueId:'seuil'});
 const stand=room.openingBed.stand,position={type:'venue',venueId:'seuil',...stand};
 assert.equal(isSeuilWakePosition(position,stand),true);
 assert.equal(isSeuilWakePosition({...position,z:7},stand),false);
 assert.equal(isSeuilWakePosition({...position,venueId:'fabrique'},stand),false);
 assert.equal(isSeuilWakePosition(position,null),false);
 const g=read('public/game.js');
 assert.match(g,/restored&&\(fromSeuil\|\|stored\?\.exploration\?\.seuilWakePending===true\)/);
 assert.match(g,/if\(saveSwapInProgress\|\|restoringOpeningScene\|\|!worldSession.owned\)return false/);
 assert.match(g,/seuilWakeActive=false;seuilWake.hidden=true;saveLife\(\)/);
});

test('an interrupted wake survives the save export without teleporting a mismatched room',async()=>{
 const {prepareSaveExport,parseSaveImport}=await import('../public/save-transfer.js');
 const {createLifeSimulation}=await import('../simulation.mjs'),{characters}=await import('../characters.mjs');
 const now=Date.UTC(2026,11,5),base=createLifeSimulation(characters,null,now,{startMinute:600}).snapshot(now);
 const loc={type:'venue',buildingId:'building-1',floor:1,venueId:'seuil',x:-4.25,z:-8.43,yaw:-2.66,pitch:-.09};
 const current={...base,exploration:{version:1,location:loc,seuilWakePending:true}};
 const parse=v=>parseSaveImport(prepareSaveExport(v,{exportedAt:now}).text).save;
 assert.deepEqual(parse(current).exploration,current.exploration);
 assert.throws(()=>parse({...current,exploration:{...current.exploration,location:{...loc,venueId:'fabrique'}}}));
 const replayed={...current,exploration:{version:1,location:loc}};
 assert.equal(parse(replayed).exploration.seuilWakePending,undefined);
});


test('the real game and replay use the original prologue; only explicit QA opts into Seuil',()=>{
 const src=read('public/game.js');
 const selector=src.match(/const openInSeuil=(.*);/)[1];
 const lab=new Function('showArrival','qaMode','prologueReplay','query','return '+selector);
 for(const [qa,replay,value,expected] of [[false,false,null,false],[true,true,null,false],[true,true,'1',false],[true,false,'1',true],[true,false,null,false],[false,false,'1',false]])
  assert.equal(lab(true,qa,replay,new URLSearchParams(value?{laboTrial:value}:{})),expected);
 const auto=src.match(/if\(showArrival&&\(prologueReplay\|\|!qaMode&&stored\?\.exploration\?\.arrivalPending===true\)\)queueMicrotask\(openArrivalRoom\);/)[0];
 let opened=0;
 const act=new Function('showArrival','qaMode','stored','queueMicrotask','openArrivalRoom','prologueReplay',auto);
 for(const [show,qa,stored] of [[true,false,null],[false,false,{exploration:{arrivalPending:true}}],[true,true,{exploration:{arrivalPending:true}}],[true,false,{exploration:{location:{venueId:'seuil'}}}]])
  act(show,qa,stored,fn=>fn(),()=>opened++);
 assert.equal(opened,0);
 act(true,false,{exploration:{arrivalPending:true}},fn=>fn(),()=>opened++);
 assert.equal(opened,1);
 act(true,true,null,fn=>fn(),()=>opened++,true);
 assert.equal(opened,2,'a fresh isolated replay lands directly in the prologue');
});
