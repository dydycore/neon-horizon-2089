import test from 'node:test';
import assert from 'node:assert/strict';
import {buildInteriorCatalog,ensureSafeEntrances,createInteriorRoom,selectStreetEntrance,streetDoorFor} from '../interiors.mjs';
import {PLACES} from '../simulation.mjs';
import {buildServiceCatalog,getVenueServiceStatus} from '../services.mjs';
import {createCityDirectory} from '../public/city-directory.js';
import {selectSceneAction} from '../public/scene-focus.js';
import {createStreetSpaces,STREET_BINS} from '../public/street-spaces.js';
import {createSurvival,createSurvivalState,getSurvivalServices,RECOVERY_POINTS} from '../public/survival.js';
const scene=ensureSafeEntrances(buildInteriorCatalog(
 [-1,1].flatMap(side=>Array.from({length:8},(_,i)=>({x:side*18,z:22-i*18,w:15,d:13.7,h:35}))),[],PLACES,{streetFrontages:true}));
const catalog=buildServiceCatalog({places:PLACES});

test('consigne map query, street-facing door and reachable physical intake use the same real room 24h/24',()=>{
 const directory=createCityDirectory({catalog:scene,residents:[],places:PLACES});
 const r=directory.search('canettes dépôt',{kind:'venue'}).find(row=>row.id==='venue:consigne');
 assert.ok(r);
 const building=scene.buildings.find(b=>b.id===r.buildingId),door=streetDoorFor(building,'consigne');
 assert.equal(r.selection.floor,0);
 assert.notEqual(door,building.door);
 const entries=[{b:building,door:building.door},...building.storefronts.map(shop=>({b:building,door:shop.door,shop}))];
 const outside={x:door.x-Math.sin(door.yaw)*3.15,z:door.z+Math.cos(door.yaw)*3.15,yaw:door.yaw};
 assert.equal(selectStreetEntrance(entries,outside)?.shop.venueId,'consigne');
 const room=createInteriorRoom(building,r.selection);
 const intake=room.hotspots.find(h=>h.id==='consigne-return');
 const player={x:intake.x,z:intake.z+.5,yaw:0};
 assert.equal(selectSceneAction([intake],{player,colliders:room.colliders,maxDistance:3.1})?.id,'consigne-return');
 for(const minute of [0,300,660,1190,1439]){
  const serviceState=getVenueServiceStatus('consigne',{minute,catalog});
  assert.equal(serviceState.venueOpen,true);assert.equal(serviceState.deskOpen,false);
  assert.equal(getSurvivalServices({type:room.type,venueId:room.venueId,authorized:true,serviceState}).deposit,true);
 }
});

test('distributed pickups are walkable and yield one payment per container across reload',()=>{
 const cans=RECOVERY_POINTS.filter(r=>r.itemId==='canette');
 assert.ok(cans.every(c=>Math.abs(c.x)>9.2));assert.ok(cans.filter(c=>c.containerId).length>=20);
 assert.ok(cans.length>=20);assert.ok(cans.filter(r=>r.x<0).length>=8);assert.ok(cans.filter(r=>r.x>0).length>=8);
 assert.equal(new Set(cans.map(r=>r.id)).size,cans.length);
 const colliders=createStreetSpaces().colliders;
 for(const c of cans){
  assert.ok(c.z>=-104.5&&c.z<=31.5);
  assert.ok(!colliders.some(b=>Math.abs(c.x-b.x)<b.w/2+.26&&Math.abs(c.z-b.z)<b.d/2+.26),c.id);
 }
 let s=createSurvival({...createSurvivalState(),credits:10,collectedRecovery:{canette_cafe:0}});
 const chosen=cans.find(r=>r.id==='canette_avenue_sud');
 const street={type:'street',authorized:true,x:chosen.x,z:chosen.z,binId:chosen.containerId};
 assert.equal(s.act({type:'collect',pointId:chosen.id},{...street,binId:null}).ok,false);
 for(const bin of STREET_BINS)assert.ok(!colliders.some(b=>b.id!==bin.id&&Math.abs(bin.x-b.x)<(b.w+bin.w)/2&&Math.abs(bin.z-b.z)<(b.d+bin.d)/2));

 assert.equal(s.act({type:'collect',pointId:chosen.id},street).ok,true);
 assert.equal(s.act({type:'collect',pointId:chosen.id},street).ok,false);
 assert.equal(s.snapshot().inventory.canette,2);assert.equal(s.snapshot().credits,10);
 const cash={type:'deposit',itemId:'canette',quantity:2};
 assert.equal(s.act(cash,street).ok,false);
 const consigne={type:'venue',venueId:'consigne',authorized:true,serviceState:getVenueServiceStatus('consigne',{minute:0,catalog})};
 assert.equal(s.act(cash,consigne).ok,true);assert.equal(s.snapshot().credits,12);
 s=createSurvival(JSON.parse(JSON.stringify(s.snapshot())));
 assert.equal(s.snapshot().inventory.canette,0);
 assert.equal(s.snapshot().collectedRecovery.canette_cafe,0);
 assert.equal(s.act(cash,consigne).ok,false);assert.equal(s.snapshot().credits,12);
});
