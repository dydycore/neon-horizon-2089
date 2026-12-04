import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {buildInteriorCatalog} from '../interiors.mjs';
import {PLACES} from '../simulation.mjs';
import {createCityHousing,apartmentFormat,HOUSING_OBJECTS,validateCityHousing} from '../public/city-housing.js';
const buildings=[
 {x:-18,z:22,w:15,d:13,h:32},{x:18,z:20,w:15,d:13,h:32},
 {x:18,z:-32,w:15,d:13,h:32},{x:0,z:-115,w:16,d:13,h:64}
];
const catalog=buildInteriorCatalog(buildings,characters,PLACES);
const fixture=other=>createCityHousing({residents:characters,catalog,...other});
const compact=characters.find(n=>apartmentFormat(n.id).size==='compact').id;
const wide=characters.find(n=>apartmentFormat(n.id).size==='grand').id;
const who=characters.find(n=>n.id!==wide&&n.id!==compact).id;

test('all fifty profiles have a genuine catalog door, a stable format and three storage budgets',()=>{
 const model=fixture();
 for(const n of characters){
  const a=model.apartment(n.id),site=catalog.buildings.find(b=>b.id===a.buildingId);
  assert.ok(site.apartmentIds.includes(n.id));
  assert.equal(site.roomFloors.apartments[n.id],a.floor);
  assert.ok(a.label.includes(n.name));
  assert.equal(model.capacity(n.id).fridge,apartmentFormat(n.id).fridge);
 }
 assert.equal(new Set(characters.map(n=>model.apartment(n.id).size)).size,3);
 assert.notEqual(model.capacity(compact).fridge,model.capacity(wide).fridge);
 assert.equal(model.apartment('nobody'),null);
});

test('fridge limits affect further purchases without discarding existing food; cargo is not home stock',()=>{
 const model=fixture();
 assert.equal(model.canStore(compact,{food:4,addFood:2}),false);
 assert.equal(model.canStore(wide,{food:4,addFood:2}),true);
 assert.equal(model.canStore(compact,{food:8,addFood:0}),true,'migrate a full fridge without deleting old stock');
 const r=model.report(compact,{food:5,material:3,carriedFood:2,carriedMaterial:1,credits:37});
 assert.deepEqual(r.fridge,{used:3,capacity:5});
 assert.deepEqual(r.cargo,{food:2,material:1,objects:[]});
 assert.equal(r.storage.materials,2);
 assert.equal(model.report(wide,{food:2,carriedFood:100}).fridge.used,0);
});

test('bought objects reserve space until installed and storage purchases can increase shelf space',()=>{
 const model=fixture();
 assert.equal(model.canAcquire(compact,'marmite',[],{material:3}),false);
 assert.equal(model.canAcquire(compact,'lampe',['marmite'],{material:2}),false);
 assert.equal(model.canAcquire(compact,'rangement',[],{material:4}),true,'a new shelf can hold some of this inventory');
 assert.equal(model.deliver(compact,'rangement',1204,{material:4}),true);
 assert.equal(model.deliver(compact,'rangement',1206,{material:4}),false);
 assert.equal(model.capacity(compact).storage,7);
 assert.equal(model.canStore(compact,{material:4,addMaterial:3}),false);
 assert.equal(model.deliver(compact,'marmite',1210,{material:4}),true);
 const r=model.report(compact,{food:4,material:4,credits:25});
 assert.equal(r.storage.used,7);
 assert.deepEqual(r.objects.map(x=>x.id),['rangement','marmite']);
 assert.equal(r.goal,null);
 assert.equal(r.events.length,2);
 assert.equal(model.goal(wide,{food:0,credits:50}).kind,'provisions');
 assert.equal(model.goal(wide,{food:4,credits:4}).kind,'save-furniture');
 assert.ok([7,9,10].includes(model.goal(wide,{food:4,credits:55}).price));
 assert.equal(HOUSING_OBJECTS.rangement.extraStorage,3);
});

test('only real finished houses count as secondary property and paid sales require the authoritative transfer',()=>{
 let houses=[{id:'lot_a',npc:wide,stage:2,x:-8.6,z:-46.8,name:'Maison des Rives'},{id:'lot_b',npc:who,stage:1,x:1,z:2,name:'En construction'}];
 let money={[wide]:0,[compact]:90},transfers=0;
 const model=fixture({housesFor:id=>houses.filter(r=>r.npc===id),
  propertyMarket:()=>[{id:'lot_b',sellerId:who,price:15,forSale:true,until:1800},{id:'lot_a',sellerId:wide,price:38,forSale:true,until:1800}],
  transferProperty(o){
   if(o.id!=='lot_a'||o.price!==38||money[o.buyerId]-o.price<o.reserve)return false;
   const found=houses.find(h=>h.id===o.id&&h.npc===o.sellerId);if(!found)return false;
   money[o.buyerId]-=o.price;money[o.sellerId]+=o.price;found.npc=o.buyerId;transfers++;return true;
  }
 });
 assert.equal(model.report(wide).residences.length,2);
 assert.equal(model.report(wide).residences[1].interiorAccessible,false);
 assert.equal(model.report(who).residences.length,1);
 assert.equal(model.buyProperty(compact,{propertyId:'lot_b',credits:90,food:3,minute:1400}),false);
 assert.equal(model.offer(compact,{credits:38,food:3,minute:1400}).kind,'save-home');
 assert.equal(model.offer(compact,{credits:90,food:3,minute:1801}),null);
 assert.equal(model.buyProperty(compact,{propertyId:'lot_a',credits:90,food:3,minute:1410}),true);
 assert.equal(model.buyProperty(compact,{propertyId:'lot_a',credits:90,food:3,minute:1415}),false);
 assert.equal(transfers,1);assert.equal(money[wide]+money[compact],90);
 assert.equal(model.report(compact).residences.length,2);
 assert.equal(model.report(wide).residences.length,1);
 const unavailable=fixture({housesFor:()=>[]});
 assert.equal(unavailable.report(compact).propertyGoal,null);
});

test('old saves default to no invented objects, new objects survive, and invalid records are rejected',()=>{
 const initial=fixture({saved:undefined});
 assert.deepEqual(initial.report(compact).objects,[]);
 initial.deliver(compact,'lampe',1500);
 const snapshot=initial.snapshot(),valid=id=>characters.some(c=>c.id===id);
 assert.equal(validateCityHousing(snapshot,valid),true);
 assert.deepEqual(fixture({saved:snapshot}).snapshot(),snapshot);
 assert.equal(validateCityHousing({...snapshot,objects:{[compact]:['lampe','lampe']}},valid),false);
 assert.equal(validateCityHousing({...snapshot,objects:{ghost:['lampe']}},valid),false);
 assert.equal(validateCityHousing({...snapshot,events:[{actor:compact,minute:1,item:'garbage',type:'install',amount:0}]},valid),false);
});

test('different apartment sizes change the real room dimensions and interaction coordinates',async()=>{
 const {createInteriorRoom}=await import('../interiors.mjs');
 const actors=[{id:'nova',name:'Nova'},{id:'jade',name:'Jade'}];
 const building={id:'tower',label:'Tour',h:36,floorCount:8,venueIds:[],apartmentIds:actors.map(a=>a.id),roomFloors:{venues:{},apartments:{nova:4,jade:4}}};
 const plan=choices=>createInteriorRoom(building,{type:'apartment',residentId:'nova'},actors,{apartmentFormat:choices});
 const compact=plan({label:'Compact',layoutScale:.88}),large=plan({label:'Spacieux',layoutScale:1});
 assert.ok(large.width>compact.width&&large.depth>compact.depth);
 assert.equal(compact.floor,large.floor);
 assert.ok(Math.abs(large.homeAnchors.fridge.x)>Math.abs(compact.homeAnchors.fridge.x));
 assert.ok(large.colliders[0].w>compact.colliders[0].w);
 assert.ok(large.hotspots.some(x=>x.kind==='meal'));
 assert.equal(large.exit.z,large.hotspots.find(x=>x.id==='exit').z);
});
