import test from 'node:test';
import assert from 'node:assert/strict';
import {createInteriorRoom} from '../interiors.mjs';
import {PLACES,lifePlan} from '../simulation.mjs';
import {AIR_TERMINUS} from '../public/air-mobility.js';
test('repurposed saved venue retains real freight and separate repair and taxi access',()=>{
 const id='gare',room=createInteriorRoom({id:'supply-centre',venueIds:[id],h:10},{type:'venue',venueId:id},[],{foodStations:true});
 assert.equal(PLACES[id].name,'Centre d’approvisionnement');
 assert.equal(AIR_TERMINUS.venueId,id);
 const signs=room.signs.map(s=>s.text);
 assert.ok(signs.includes('CENTRE D’APPROVISIONNEMENT'));
 assert.ok(signs.includes('RETRAIT DES LIVRAISONS'));
 assert.ok(!signs.some(s=>/quai|métro/i.test(s)));
 const cargo=room.activityStations.find(s=>s.kinds.includes('food-collect'));
 const work=room.activityStations.filter(s=>s.kinds.includes('work'));
 assert.equal(work.length,2);
 assert.ok(cargo&&work.every(s=>Math.hypot(s.x-cargo.x,s.z-cargo.z)>5));
 assert.equal(lifePlan('axel',1800).place,id);
 assert.doesNotMatch(lifePlan('axel',1800).label,/rail|métro/i);
});

test('reusable crates have printed material names without pretending to be available inventory',async()=>{
 const {interiorSignDecals}=await import('../public/urban-art.js');
 const room=createInteriorRoom({id:'supply-centre',venueIds:['gare'],h:10},{type:'venue',venueId:'gare'},[],{foodStations:true});
 const crates=room.fixtures.filter(f=>f.kind==='depot-sample-crate');
 const labels=room.signs.filter(s=>s.kind==='crate-label');
 const names=['FARINE','SOUPES','TERRE','ENGRAIS','COMPOSANTS','CARTOUCHES'];
 assert.deepEqual(labels.map(s=>s.text).sort(),names.sort());
 assert.equal(crates.length,labels.length);
 const plates=[];
 const decals=interiorSignDecals({tri:(...a)=>plates.push(a)},labels);
 assert.equal(plates.length,labels.length*2);
 for(let i=0;i<labels.length;i++){
  const s=labels[i],d=decals[i],c=crates.find(c=>c.x===s.x&&Math.abs(Math.abs(c.z-s.z)-c.depth/2)<.02);
  assert.ok(c,'the label is stuck to the wall of its own crate');
  assert.ok(d.width<c.width&&d.height<c.height);
  assert.ok(!room.hotspots.some(h=>h.id==='crate-'+s.text));
 }
});
