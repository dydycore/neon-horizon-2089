import test from 'node:test';
import assert from 'node:assert/strict';
import {createInteriorRoom} from '../interiors.mjs';
import {drawCafeWcFixtures,drawStandardBasin,drawStandardToilet} from '../sanitary-fixtures.js';
import {drawIndoorSanitaryCabin} from '../public/street-spaces.js';
import {roomPaths} from '../public/room-layout.js';
import {getSurvivalServices} from '../public/survival.js';

const variants=['marche','musique','jeux','electronique','consigne','fabrique','observatoire','police','jardin','belvedere','vetements','pawnshop'];
const model=fn=>{const t=[];fn({box(){},cylinder(){},sphere(){},tri:(...x)=>t.push(x)});return t;};
const base=model(api=>drawCafeWcFixtures(api,{sinkX:0,sinkZ:0,sinkOnly:true}));
const f=model(api=>drawStandardToilet(api,{x:0,z:0}));
test('the local basins are rigid copies of the café mold, with orange glaze and the very same chrome spout',()=>{
 for(const id of variants){
  const room=createInteriorRoom({id:'finish-'+id,venueIds:[id],floorCount:4,address:{label:'Coin de test'}},{type:'venue',venueId:id},[],{managementTerminal:true,foodStations:true});
  const c=room.privacyCabin,w=room.width,d=room.depth;
  assert.ok(w/2-Math.abs(c.x)<(c.turn?1.7:1.9)&&d/2-Math.abs(c.z)<1.9,id);
  assert.ok(c.finish&&roomPaths(room)(room.hotspots.find(h=>h.privacyTap)));
  const house=model(room.draw),realBasin=house.slice(-base.length);
  const {x,z}=room.hotspots.find(h=>h.privacyTap).interactionAnchor;
  assert.deepEqual(realBasin,model(api=>drawStandardBasin(api,{x,z,turn:c.turn})));
  assert.deepEqual(house.slice(-base.length-f.length,-base.length),model(api=>drawStandardToilet(api,room.sanitaryFixtures[0])));
  const mold=model(api=>drawStandardBasin(api,{x:0,z:0}));
  assert.ok(mold.some(a=>a[4].join()==='0.995,0.245,0.026'&&a[5]===59));
  assert.deepEqual(mold.map(a=>a.slice(0,4)),base.map(a=>a.slice(0,4)));
  const chrome=mold.filter(a=>a[4].join()===.47+','+.55+','+.59);
  assert.ok(chrome.length>300&&chrome.every(a=>a[5]===42));
  assert.equal(getSurvivalServices({type:'venue',venueId:id,authorized:true,connectedTap:true}).wash,true);
  assert.equal(getSurvivalServices({type:'venue',venueId:id,authorized:true,connectedTap:false}).refill,false);
 }
});
test('each local finish keeps the empty cabin glass, and the occupied cabin fully metallic with the original orange LED',()=>{
 const finishIds=new Set(),colors=new Set();
 for(const id of variants){
  const r=createInteriorRoom({id:'finish-'+id,venueIds:[id],floorCount:4},{type:'venue',venueId:id});
  const c=r.privacyCabin;
  colors.add(c.finish.trim.join());
  for(const opaque of [false,true]){
   const materials=[];drawIndoorSanitaryCabin({box:(...a)=>{materials.push(a[7]);if(a[6]===c.finish.floor)finishIds.add(a[7]);},tri:(...a)=>materials.push(a[5])},c,{phase:0,opaque});
   assert.equal(materials.includes(43),!opaque);
   assert.equal(materials.includes(42),opaque);
   assert.equal(materials.includes(1.8),opaque);
  }
 }
 assert.equal(colors.size,12);assert.equal(finishIds.size,4);
});
