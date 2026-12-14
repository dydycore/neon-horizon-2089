import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityInventions,validateCityInventions} from '../public/city-inventions.js';
import {createInteriorRoom,layoutInteriorResidents,stationClear} from '../interiors.mjs';

const recipe='cereales-serre',flour='farine-jardin';
const grower={id:'nami',plan:{kind:'work',place:'jardin',foodDuty:'moulin'}};
const locate=()=>({type:'venue',venueId:'jardin'});
const ripe=(minute)=>({actor:'nami',recipe,minute,finishedAt:minute+1440});
test('the mill uses a distinct whole mature lot, never the one already reserved by the Cantine',()=>{
 let atMill=false,cantineSafe=false;
 const opts={residents:[grower],canMill:()=>cantineSafe,atMill:()=>atMill};
 let world=createCityInventions({...opts,saved:{version:1,dreams:[],projects:[ripe(600),ripe(2292)]}});
 assert.ok(world.reserveStapleLot('cereales-serre:600:0',3800,()=>true));
 assert.ok(!world.propose('nami',flour,{minute:3800,locate}));
 cantineSafe=true;
 assert.ok(!world.propose('nami',flour,{minute:3800,locate}));
 atMill=true;
 assert.ok(world.propose('nami',flour,{minute:3800,locate}));
 assert.equal(world.overview().stock[recipe],0);
 assert.equal(world.overview().stock[flour],0);
 assert.equal(world.snapshot().projects.find(p=>p.recipe===flour).source,'cereales-serre:2292:0');
 assert.ok(!world.reserveStapleLot('cereales-serre:2292:0',3801,()=>true));
 const saved=world.snapshot();
 assert.ok(validateCityInventions(saved,id=>id==='nami'));
 assert.ok(!validateCityInventions({...saved,uses:{[recipe]:0}},id=>id==='nami'));
 world=createCityInventions({...opts,saved});
 atMill=false;
 world.advance({minute:3812,locate});
 assert.equal(world.overview().stock[flour],0);
 atMill=true;
 world.advance({minute:3824,locate});
 assert.equal(world.overview().stock[flour],16);
 world.advance({minute:3836,locate});
 assert.equal(world.overview().stock[flour],16);
 assert.ok(validateCityInventions(world.snapshot(),id=>id==='nami'));
});

test('the mill anchors Nami at the work surface without moving the existing Cantine pickup',()=>{
 const b={id:'garden',venueIds:['jardin'],venueNames:{},storefronts:[{venueId:'jardin'}],floorCount:1,roomFloors:{venues:{jardin:0}}};
 const room=createInteriorRoom(b,{type:'venue',venueId:'jardin'},[grower],{foodStations:true});
 const station=room.activityStations.find(s=>s.kinds.includes('food-moulin'));
 assert.ok(stationClear(room,station));
 assert.deepEqual([station.x,station.z],[6.42,5.59]);
 assert.deepEqual(room.activityStations.filter(s=>s.kinds.includes('food-collect')).map(s=>[s.x,s.z]),[[-5.8,2.42]]);
 assert.equal(layoutInteriorResidents([grower],room)[0].activityStationId,station.id);
});

test('the first sellable flour bag keeps its milling provenance and cannot be collected twice',()=>{
 const saved={version:1,dreams:[],uses:{'cereales-serre':16},projects:[ripe(600),
  {actor:'nami',recipe:flour,minute:2100,finishedAt:2130,source:'cereales-serre:600:0'}]};
 const opts={residents:[grower]};const world=createCityInventions({...opts,saved});
 assert.equal(world.millBagOffer(2125),null);
 assert.deepEqual(world.millBagOffer(2130),{id:'farine-jardin:2100:0',quantity:2,source:'cereales-serre:600:0'});
 assert.equal(world.takeProduce(flour,2),false);
 assert.equal(world.takeMillBag('farine-jardin:2100:1',2,2131),false);
 assert.equal(world.takeMillBag('farine-jardin:2100:0',3,2131),false);
 assert.equal(world.takeMillBag('farine-jardin:2100:0',2,2131),true);
 assert.equal(world.overview().stock[flour],14);
 const restored=createCityInventions({...opts,saved:world.snapshot()});
 assert.equal(restored.millBagOffer(2132),null);
 assert.equal(restored.takeMillBag('farine-jardin:2100:0',2,2132),false);
 assert.equal(restored.overview().stock[flour],14);
});
