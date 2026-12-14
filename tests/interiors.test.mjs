import {roomPaths} from '../public/room-layout.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {RELATIONSHIP_VENUES} from '../relationships.mjs';
import {characters} from '../characters.mjs';
import {SERVICE_PLACES} from '../services.mjs';
import {PLACES,createLifeSimulation,LIFE_VERSION} from '../simulation.mjs';
import {buildInteriorCatalog,ensureSafeEntrances,createInteriorRoom,residentInterior,interiorResidentPosition,getBuildingFloors} from '../interiors.mjs';
import {createCafeAuroresRenderer} from '../public/cafe-aurores-renderer.js';

function fixture(){
 const buildings=[];
 for(const side of [-1,1])for(let z=22;z>-110;z-=18){
  if(z===-32)continue;
  for(const [x,w,d,h] of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});
 }
 buildings.push({x:0,z:-115,w:16,d:13,h:64});
 const sim=createLifeSimulation(characters,null,1000);
 return {buildings,sim,catalog:buildInteriorCatalog(buildings,sim.residents,PLACES)};
}
function rooms(catalog,residents){return catalog.buildings.flatMap(b=>[
 createInteriorRoom(b,{type:'lobby'},residents),
 ...b.venueIds.map(venueId=>createInteriorRoom(b,{type:'venue',venueId},residents)),
 ...b.apartmentIds.map(residentId=>createInteriorRoom(b,{type:'apartment',residentId},residents))
]);}
function blocked(room,x,z,r=.32){return room.colliders.some(c=>Math.abs(x-c.x)<c.w/2+r&&Math.abs(z-c.z)<c.d/2+r);}
function primitives(room){const out=[];room.draw(Object.fromEntries(['box','cylinder','sphere'].map(name=>[name,(...args)=>out.push([name,...args])])));return out;}

test('all 43 buildings and all 50 homes are cataloged, without changing existing inputs',()=>{
 const {buildings,sim,catalog}=fixture(),before=structuredClone({buildings,residents:sim.residents,places:PLACES});
 assert.equal(catalog.buildings.length,43);
 assert.equal(Object.keys(catalog.homeBuilding).length,50);
 assert.equal(Object.keys(catalog.venueBuilding).length,Object.keys(PLACES).length+1);
 assert.deepEqual(buildInteriorCatalog(buildings,sim.residents,PLACES),catalog);
 assert.deepEqual(buildInteriorCatalog(buildings,[...sim.residents].reverse(),PLACES),catalog);
 for(const [i,b] of catalog.buildings.entries()){
  assert.equal(b.id,`building-${i}`);assert.ok(b.label);assert.ok(b.apartmentIds.length>=1);
  for(const residentId of b.apartmentIds)assert.equal(catalog.homeBuilding[residentId],b.id);
  for(const venueId of b.venueIds)assert.equal(catalog.venueBuilding[venueId],b.id);
  if(i<42){assert.equal(b.door.x,b.x-Math.sign(b.x)*(b.w/2+.65));assert.equal(b.door.z,b.z);assert.ok(Math.abs(b.door.x-b.x)>b.w/2);}
  else{assert.deepEqual(b.door,{x:0,z:-103.1,yaw:0});assert.ok(b.venueIds.includes('seuil'));}
  assert.ok(b.door.z>=-105&&b.door.z<=32&&Math.abs(b.door.x)<=65);
 }
 const assigned=catalog.buildings.flatMap(b=>b.apartmentIds);
 assert.equal(new Set(assigned).size,50);assert.deepEqual(assigned.slice().sort(),sim.residents.map(n=>n.id).sort());
 assert.equal(catalog.venueBuilding.seuil,'building-42');
 for(const [id,p] of Object.entries(PLACES)){
  const b=catalog.buildings.find(b=>b.id===catalog.venueBuilding[id]);
  assert.ok(Math.abs(b.x)<25);assert.equal(Math.sign(b.x),Math.sign(p.x));
 }
 assert.deepEqual({buildings,residents:sim.residents,places:PLACES},before);
});

test('resident locations follow their actual activity, leaving commuters and public spaces outside',()=>{
 const {sim,catalog}=fixture(),n=sim.get('nova');
 for(const kind of ['work','meal','errand','leisure','social']){
  const a={...n,walking:false,route:[],held:false,plan:{kind,place:'cafe'}};
  assert.deepEqual(residentInterior(a,catalog),{buildingId:catalog.venueBuilding.cafe,type:'venue',venueId:'cafe'});
  for(const transit of [{walking:true},{route:[{x:1,z:1}]},{held:true}])assert.equal(residentInterior({...a,...transit},catalog),null);
  for(const place of ['place','jardin','unknown'])assert.equal(residentInterior({...a,plan:{kind,place}},catalog),null);
  for(const place of ['place','jardin'])assert.deepEqual(residentInterior({...a,plan:{kind,place,serviceInterior:true}},catalog),{buildingId:catalog.venueBuilding[place],type:'venue',venueId:place});
 }
 const home={...n,walking:false,route:[],held:false,plan:{kind:'rest',place:'home'}};
 assert.deepEqual(residentInterior(home,catalog),{buildingId:catalog.homeBuilding.nova,type:'apartment',residentId:'nova'});
 const heldInterior={buildingId:catalog.venueBuilding.cafe,type:'venue',venueId:'cafe'};
 assert.deepEqual(residentInterior({...n,walking:false,route:[],held:true,heldInterior},catalog),heldInterior);
 assert.equal(residentInterior(null,catalog),null);assert.equal(residentInterior(n,null),null);
 assert.equal(residentInterior({...n,held:true,route:[],walking:false,heldInterior:{buildingId:'bogus'}},catalog),null);
});

test('visual interior resolution leaves old saves, progress and every daily routine untouched',()=>{
 const {buildings}=fixture();
 for(let minute=0;minute<1440;minute+=120){
  const sim=createLifeSimulation(characters,{version:LIFE_VERSION,minute,savedAt:1000,paused:true,residents:[]},1000),before=sim.snapshot(1000);
  const catalog=buildInteriorCatalog(buildings,sim.residents,{...PLACES,...SERVICE_PLACES});
  for(const n of sim.residents){
   const loc=residentInterior(n,catalog);
   if(n.walking||n.route.length||n.plan.outdoor===true||(['place','jardin'].includes(n.plan.place)&&n.plan.serviceInterior!==true))assert.equal(loc,null);
   else assert.ok(loc,`${n.id}: ${n.plan.kind} / ${n.plan.place} maps to a room`);
   if(loc)createInteriorRoom(catalog.buildings.find(b=>b.id===loc.buildingId),loc,sim.residents);
   interiorResidentPosition(n);
  }
  assert.deepEqual(sim.snapshot(1000),before);
 }
});

test('all complete rooms have open entrances, clear aisles, safe NPC positions and closed corners',()=>{
 const {sim,catalog}=fixture(),all=rooms(catalog,sim.residents);
 assert.equal(all.length,43+50+Object.keys(PLACES).length+1);assert.equal(new Set(all.map(r=>r.id)).size,all.length);
 for(const room of all){
  const changed=room.type==='venue'&&['cafe','atelier','bibliotheque','hopital'].includes(room.venueId);const dims=changed?({cafe:[12,14],atelier:[18,16],bibliotheque:[14,22],hopital:[18,22]})[room.venueId]:[16,20];assert.deepEqual([room.width,room.depth],dims);assert.deepEqual(room.spawn,{x:0,z:room.depth/2-3,yaw:0});assert.deepEqual(room.exit,{x:0,z:room.depth/2-2});
  assert.ok(room.title);assert.ok(room.colliders.length>=10,room.id);
  assert.equal(blocked(room,0,room.depth/2-.1),false,`${room.id}: return doorway is open`);
  for(let z=changed?room.spawn.z:-5;z<=room.exit.z;z+=.25)for(const x of [-1.3,0,1.3])assert.equal(blocked(room,x,z),false,`${room.id}: aisle at ${x},${z}`);
  for(const x of [-room.width/2+.1,room.width/2-.1])for(const z of [-room.depth/2+.1,room.depth/2-.1])assert.equal(blocked(room,x,z),true,`${room.id}: corner bounded`);
  for(const hotspot of room.hotspots)assert.equal(blocked(room,hotspot.x,hotspot.z),false,`${room.id}: ${hotspot.id} reachable`);
  for(const n of sim.residents){const pos=interiorResidentPosition(n,room);assert.equal(blocked(room,pos.x,pos.z),false,`${room.id}: safe spot for ${n.id}`);if(changed)assert.ok(Math.hypot(pos.x-room.exit.x,pos.z-room.exit.z)>1.2,'fallback keeps the entrance clear');else assert.ok(Math.abs(pos.x)>1.6);}
  for(const c of room.colliders)for(const key of ['x','z','w','d'])assert.ok(Number.isFinite(c[key]),`${room.id}: finite ${key}`);
 }
 const positions=sim.residents.map(n=>interiorResidentPosition(n,all[0]));
 assert.equal(new Set(positions.map(p=>`${p.x},${p.z}`)).size,50);
});

test('all room meshes have finite geometry, valid colors, practical budgets and reproducible furniture',()=>{
 const {sim,catalog}=fixture(),all=rooms(catalog,sim.residents),apartments=new Set(),venues=new Set();
 for(const room of all){
  const calls=primitives(room),authoredCafe=room.authoredScene==='cafe-aurores';
  assert.ok(calls.length>(authoredCafe?90:180),`${room.id}: furnished, not an empty shell`);assert.ok(calls.length<650,`${room.id}: bounded build budget`);
  if(authoredCafe){
   assert.equal(calls.filter(([kind,x,y,z,w,h,d])=>kind==='box'&&y===.49&&w===.78&&h===.15&&d===.76).length,10,'all ten authored seats are physically furnished in the fallback');
   assert.equal(calls.filter(([kind,x,y,z,r,h])=>kind==='cylinder'&&r>.6&&Math.abs(y+h/2-.905)<1e-8).length,5,'all five genuine tabletops remain in the fallback');
   assert.equal(room.fixtures.filter(f=>f.kind==='counter').length,3,'the fallback retains the full U counter');
  }
  for(const [primitive,...a] of calls){
   const colorIndex=primitive==='box'?6:primitive==='cylinder'?5:4;
   for(const v of a.slice(0,colorIndex))assert.ok(Number.isFinite(v),`${room.id}: finite ${primitive}`);
   for(const v of a.slice(3,colorIndex))assert.ok(v>0,`${room.id}: nonzero primitive dimensions`);
   assert.equal(a[colorIndex].length,3);for(const c of a[colorIndex])assert.ok(Number.isFinite(c)&&c>=0&&c<=1,`${room.id}: normalized color`);
   assert.ok(Number.isFinite(a[colorIndex+1]));
   if(primitive==='cylinder')assert.ok(Number.isInteger(a[colorIndex+2])&&a[colorIndex+2]>=3);
  }
  const request={type:room.type,venueId:room.venueId,residentId:room.residentId},b=catalog.buildings.find(b=>b.id===room.buildingId);
  assert.deepEqual(primitives(createInteriorRoom(b,request,sim.residents)),calls,`${room.id}: reproducible`);
  if(room.type==='apartment')apartments.add(JSON.stringify(calls));
  if(room.type==='venue')venues.add(JSON.stringify(calls));
 }
 assert.equal(apartments.size,50,'each home has its own identity and arrangement');assert.equal(venues.size,Object.keys(PLACES).length+1,'each venue has distinct modeled furniture');
});

test('empty catalogs and invalid room requests fail predictably',()=>{
 assert.deepEqual(buildInteriorCatalog([],characters,PLACES),{buildings:[],venueBuilding:{},homeBuilding:{}});
 assert.throws(()=>createInteriorRoom(null),TypeError);
 const {catalog}=fixture();assert.throws(()=>createInteriorRoom(catalog.buildings[0],{type:'void'}),RangeError);
 assert.throws(()=>createInteriorRoom(catalog.buildings[0]).draw({}),TypeError);
});


test('rear tower entrances choose a threshold with an unobstructed standing point',async()=>{const {ensureSafeEntrances}=await import('../interiors.mjs');const c=buildInteriorCatalog([{x:17,z:22,w:18,d:13,h:30},{x:36,z:17,w:22,d:14,h:50},{x:59,z:22,w:20,d:17,h:60},{x:0,z:-115,w:16,d:13,h:64}],[],{});ensureSafeEntrances(c);for(const b of c.buildings){const d=b.door,p={x:d.x-Math.sin(d.yaw)*1.8,z:d.z+Math.cos(d.yaw)*1.8};assert.ok(p.x>=-65&&p.x<=65&&p.z>=-105&&p.z<=32);assert.ok(c.buildings.every(o=>Math.abs(p.x-o.x)>=o.w/2||Math.abs(p.z-o.z)>=o.d/2));}});

test('floor directories are bounded, deterministic and retain existing ownership and room identifiers',()=>{
 const {buildings,sim,catalog}=fixture();
 const legacyIds=['atelier','jardin','gare','cafe','archives','place','observatoire','marche','fabrique','galerie'];
 const legacy=buildInteriorCatalog(buildings,sim.residents,Object.fromEntries(legacyIds.map(id=>[id,PLACES[id]])));
 assert.deepEqual(catalog.homeBuilding,legacy.homeBuilding);
 const seen=new Set();
 for(const b of catalog.buildings){
  assert.ok(Number.isInteger(b.floorCount)&&b.floorCount>=3&&b.floorCount<=24);
  const old=legacy.buildings.find(o=>o.id===b.id);
  assert.deepEqual(b.roomFloors.apartments,old.roomFloors.apartments);
  for(const id of old.venueIds)assert.equal(b.roomFloors.venues[id],old.roomFloors.venues[id]);
  const before=structuredClone(b),floors=getBuildingFloors(b,sim.residents);
  assert.deepEqual(floors.map(f=>f.floor),Array.from({length:b.floorCount+1},(_,i)=>i));
  assert.deepEqual(floors,getBuildingFloors(b,[...sim.residents].reverse()));
  assert.deepEqual(floors[0].rooms,[{type:'lobby',floor:0,label:'Hall et sortie vers la rue'}]);
  for(const f of floors)for(const selection of f.rooms){
   assert.equal(selection.floor,f.floor);assert.ok(selection.label);
   const room=createInteriorRoom(b,selection,sim.residents);
   assert.equal(room.floor,f.floor);
   assert.equal(room.id,`${b.id}:${selection.type}${selection.type==='lobby'?'':':'+(selection.venueId||selection.residentId)}`);
   if(selection.type==='venue')assert.ok(f.floor>=1&&f.floor<=3);
   if(selection.type==='apartment')assert.ok(f.floor>=Math.min(4,b.floorCount));
   assert.ok(!seen.has(room.id));seen.add(room.id);
  }
  assert.deepEqual(b,before,'directory and room generation leave the catalog unchanged');
 }
 assert.equal(seen.size,43+50+Object.keys(PLACES).length+1);
 const tall=buildInteriorCatalog([{h:10000,x:18,z:0,w:15,d:13}],[],{}).buildings[0];
 assert.equal(tall.floorCount,24);
 assert.deepEqual(getBuildingFloors(null),[]);
});

test('every floor has a reachable landing, real room doors, furnished common space and a bounded elevator cabin',()=>{
 const {sim,catalog}=fixture();let checked=0;
 for(const b of catalog.buildings)for(const info of getBuildingFloors(b,sim.residents)){
  const landing=createInteriorRoom(b,{type:'landing',floor:info.floor},sim.residents),cabin=createInteriorRoom(b,{type:'elevator',floor:info.floor},sim.residents);
  assert.equal(landing.id,`${b.id}:landing:${info.floor}`);assert.equal(cabin.id,`${b.id}:elevator:${info.floor}`);
  assert.equal(landing.floor,info.floor);assert.equal(cabin.floor,info.floor);
  assert.ok(landing.hotspots.some(h=>h.kind==='elevator'));
  assert.ok(landing.hotspots.some(h=>h.kind==='leisure'),'an unoccupied floor still offers a furnished common space');
  const doors=landing.hotspots.filter(h=>h.kind==='room');
  assert.deepEqual(doors.map(d=>d.selection),info.rooms);
  for(const room of [landing,cabin]){
   assert.equal(blocked(room,room.spawn.x,room.spawn.z),false);
   assert.equal(blocked(room,0,room.depth/2-.1),false,'open return threshold');
   for(const h of room.hotspots)assert.equal(blocked(room,h.x,h.z),false,`${room.id}: accessible ${h.id}`);
   assert.deepEqual(primitives(room),primitives(createInteriorRoom(b,{type:room.type,floor:room.floor},sim.residents)));
   for(const [kind,...a] of primitives(room)){
    const ci=kind==='box'?6:kind==='cylinder'?5:4;
    for(const value of a.slice(0,ci))assert.ok(Number.isFinite(value));
    for(const value of a.slice(3,ci))assert.ok(value>0);
    for(const color of a[ci])assert.ok(color>=0&&color<=1);
   }
  }
  for(let z=-8;z<=8;z+=.5)for(const x of [-1.3,0,1.3])assert.equal(blocked(landing,x,z),false,`${landing.id}: continuous circulation`);
  for(const x of [-4.1,4.1])for(const z of [1,5,9])assert.ok(blocked(cabin,x,z),'physical cabin side walls');
  assert.ok(blocked(cabin,0,.4),'physical cabin back wall');
  assert.ok(cabin.hotspots.some(h=>h.kind==='elevator'&&h.id==='elevator-controls'));
  const back=cabin.hotspots.find(h=>h.kind==='floor');
  assert.deepEqual(back.selection,{type:info.floor===0?'lobby':'landing',floor:info.floor});
  checked++;
 }
 assert.ok(checked>300,'all tower levels, not just occupied ones, are modeled');
});

test('homes offer six genuinely different functional layouts and halls offer four furniture plans',()=>{
 const {sim,catalog}=fixture(),plans=new Set(),halls=new Set();
 for(const b of catalog.buildings){
  halls.add(JSON.stringify(createInteriorRoom(b).colliders));
  for(const residentId of b.apartmentIds){
   const room=createInteriorRoom(b,{type:'apartment',residentId},sim.residents),kinds=['rest','meal','toilet','leisure'];
   for(const kind of kinds)assert.ok(room.hotspots.some(h=>h.kind===kind));
   plans.add(JSON.stringify(kinds.map(kind=>{const h=room.hotspots.find(h=>h.kind===kind);return [kind,h.x,h.z];})));
   const back=room.hotspots.find(h=>h.kind==='floor');assert.equal(back.floor,b.roomFloors.apartments[residentId]);
  }
 }
 assert.equal(plans.size,6);assert.equal(halls.size,4);
});

test('the new everyday venues contain their own modeled equipment rather than generic workshop clones',()=>{
 const {sim,catalog}=fixture();
 const geometry=id=>{const b=catalog.buildings.find(b=>b.venueIds.includes(id));return primitives(createInteriorRoom(b,{type:'venue',venueId:id},sim.residents));};
 const hasBox=(id,w,h,d)=>geometry(id).some(([kind,...a])=>kind==='box'&&a[3]===w&&a[4]===h&&a[5]===d);
 assert.ok(hasBox('cinema',13,3.4,.025),'wide projection screen');
 assert.ok(hasBox('ecole',10.3,1.86,.025),'classroom board');
 assert.ok(hasBox('hopital',1.18,.14,2.35),'care beds');
 assert.ok(hasBox('electronique',3.7,1.4,2),'computer displays');
 assert.ok(hasBox('vetements',.35,1.05,.8),'hanging garments');
 assert.ok(hasBox('boulangerie',3.6,2.6,2.2),'bakery ovens');
 const canteen=geometry('cantine');
 for(const x of [-5.3,5.3]){
  const slabs=canteen.filter(([kind,xx,y,z,,h])=>kind==='box'&&xx===x&&y===.72&&z===3.5&&h===.15);
  assert.ok(slabs.some(([, , , ,w, ,d])=>w===1.85&&d<5),'communal table keeps full width with rounded ends');
  assert.ok(slabs.some(([, , , ,w, ,d])=>w<1.85&&d===5),'communal table keeps full length with rounded ends');
 }

 assert.ok(hasBox('sport',2.8,.4,3.2),'exercise machines');
 assert.ok(hasBox('laverie',3.5,2,2.3),'washing machines');
 assert.ok(hasBox('jeux',2.6,1.6,1.6),'arcade cabinets');
 assert.ok(hasBox('musique',3.6,1.6,1.7),'piano');
 assert.ok(geometry('epicerie').length<650,'grocery shelves have a bounded geometry budget');
});

test('invalid elevator and landing floors are rejected without changing a building',()=>{
 const {catalog}=fixture(),b=catalog.buildings[0],before=structuredClone(b);
 for(const type of ['landing','elevator'])for(const floor of [-1,.5,NaN,Infinity,b.floorCount+1,'3'])assert.throws(()=>createInteriorRoom(b,{type,floor}),RangeError);
 assert.deepEqual(b,before);
});

test('modeled finishes and warm/cool fixtures are present without changing the geometry API',()=>{
 const {sim,catalog}=fixture();
 for(const room of rooms(catalog,sim.residents)){
  const calls=primitives(room),surfaces=calls.map(([kind,...a])=>{const ci=kind==='box'?6:kind==='cylinder'?5:4;return {color:a[ci],material:a[ci+1]};});
  if(room.authoredScene==='cafe-aurores'){
   // The runtime composes the authored café's moving leaves and luminous menu
   // separately, including when WebGL is unavailable. Inspect that complete
   // fallback, not only its static furniture, without weakening finish checks.
   const renderer=createCafeAuroresRenderer();renderer.step({room,player:room.spawn,dt:0});
   renderer.drawFallbackDetails({
    box:(x,y,z,w,h,d,color,material=0)=>surfaces.push({color,material}),
    tri:(a,b,c,n,color,material=0)=>surfaces.push({color,material}),
   },room,{eye:[room.spawn.x,1.68,room.spawn.z]});
  }
  assert.ok(surfaces.some(s=>s.material===5),`${room.id}: modeled wood`);
  assert.ok(surfaces.some(s=>s.material===7),`${room.id}: stone/ceramic surfaces`);
  assert.ok(surfaces.some(s=>s.material===4),`${room.id}: window highlights`);
  const lamps=surfaces.filter(s=>s.material>0&&s.material<3);
  assert.ok(lamps.some(({color:[r,,b]})=>r>b*1.3),`${room.id}: warm practical lights`);
  assert.ok(lamps.some(({color:[r,,b]})=>b>r*1.3),`${room.id}: cool architectural lights`);
  if(room.type==='apartment'){
   assert.ok(surfaces.some(s=>s.material===6),'fabric uses a distinct material');
   assert.ok(calls.some(([kind,...a])=>kind==='box'&&a[0]===0&&a[1]===.006&&a[3]===3.2&&a[7]===5),'the central walkway keeps a continuous domestic wood finish');
   assert.equal(calls.some(([kind,...a])=>kind==='box'&&Math.abs(a[0])===1.25&&a[1]===.03&&a[7]===.35),false,'homes do not have painted road-like lane markers');
   assert.equal(calls.some(([kind,...a])=>kind==='box'&&a[3]===3.6&&a[5]===17.6),false,'large false ceiling slabs do not hide the ceiling and fixtures');
   assert.ok(calls.filter(([kind,...a])=>kind==='cylinder'&&a[3]<=.2&&a[7]===8).length>=20,'rounded chair seats, cushions, pillows and tabletops use economical modeled corners');
  }
 }
});

test('all 50 homes have functional partitions with open approaches and clear resident columns',()=>{
 const {sim,catalog}=fixture();let homes=0;
 for(const b of catalog.buildings)for(const residentId of b.apartmentIds){
  const room=createInteriorRoom(b,{type:'apartment',residentId},sim.residents);
  for(const x of [-5.8,5.8])for(const z of [2.4,-3.4])assert.ok(room.colliders.some(c=>c.x===x&&c.z===z&&c.w===3.6&&c.d===.12),'modeled half-wall has real collision');
  const bath=room.hotspots.find(h=>h.kind==='toilet');
  const cabin=room.privacyCabin;
  assert.ok(cabin&&cabin.turn%2===1,'cabin has a side-facing privacy entry');
  assert.ok(room.colliders.some(c=>Math.sign(cabin.x)*(c.x-cabin.x)>.9&&c.d>2.8&&Math.abs(c.z-bath.z)<.01),'the cabin has a continuous rear privacy barrier');
  for(let z=-6.2;z<8;z+=.2)for(const x of [-3.2,-2.95,-2.05,0,2.05,2.95,3.2])assert.equal(blocked(room,x,z),false,`${room.id}: furnishing does not consume circulation`);
  homes++;
 }
 assert.equal(homes,50);
});

test('window geography stays fixed while nearby rooflines lower with the actual floor',()=>{
 const {sim,catalog}=fixture();
 for(const b of catalog.buildings){
  const skylines=floor=>primitives(createInteriorRoom(b,{type:'landing',floor},sim.residents)).filter(([kind,...a])=>kind==='box'&&JSON.stringify(a[6])===JSON.stringify([.105,.19,.26]));
  const lower=skylines(1),upper=skylines(b.floorCount);
  assert.equal(lower.length,16,'four layered windows each show four nearby towers');assert.equal(upper.length,16);
  for(let i=0;i<lower.length;i++){
   const [,lx,ly,lz,lw,lh,ld]=lower[i],[,ux,uy,uz,uw,uh,ud]=upper[i];
   assert.deepEqual([ux,uz,uw,ud],[lx,lz,lw,ld],'the city does not rearrange as the lift rises');
   assert.ok(uy+uh/2<ly+lh/2,'high floors look over nearby roofs');
   assert.ok(Math.abs((uy-uh/2)-(ly-lh/2))<1e-9,'the view keeps a stable lower sill');
  }
 }
});

test('elevator display uses real floor numbers and keeps every glyph inside its panel',()=>{
 const {sim,catalog}=fixture(),room=createInteriorRoom(catalog.buildings[0],{type:'elevator',floor:2},sim.residents),calls=primitives(room);
 assert.equal(calls.some(([kind,...a])=>kind==='box'&&a[4]===.025&&a[5]===.008&&a[7]===1.05),false,'there are no meaningless text bars under the real floor numbers');
 const glyphs=calls.filter(([kind,...a])=>kind==='box'&&a[5]===.008&&a[7]===.6&&[.76,.809].includes(a[2]));
 assert.ok(glyphs.length>20,'numbered cabin buttons are modeled');
 for(const [,x,y,z,w,h] of glyphs){
  const [cx,cy,pw,ph]=z===.76?[0,3.8,2.7,.7]:[2.65,2.15,2.05,2.05];
  assert.ok(x-w/2>=cx-pw/2&&x+w/2<=cx+pw/2);assert.ok(y-h/2>=cy-ph/2&&y+h/2<=cy+ph/2);
 }
});

test('enhanced furniture stays within the original primitive budget and bounded 12-room mesh memory',()=>{
 const {sim,catalog}=fixture(),all=rooms(catalog,sim.residents);
 for(const b of catalog.buildings)for(let floor=0;floor<=b.floorCount;floor++)for(const type of ['landing','elevator'])all.push(createInteriorRoom(b,{type,floor},sim.residents));
 let maximumTriangles=0;
 for(const room of all){
  const calls=primitives(room);
  assert.ok(calls.length<650,`${room.id}: original mobile primitive ceiling`);
  const triangles=calls.reduce((count,[kind,...a])=>count+(kind==='box'?12:kind==='cylinder'?a[7]*3:120),0);
  maximumTriangles=Math.max(maximumTriangles,triangles);
  assert.ok(triangles<=15000,`${room.id}: bounded low-poly mesh, including rounded pieces`);
 }
 // Renderer vertices have ten float components. This bounds the generated room
 // geometry alone; character/asset models and driver allocations are separate.
 assert.ok(maximumTriangles*3*10*Float32Array.BYTES_PER_ELEMENT*12<21*1024*1024,'twelve room buffers fit under 21 MiB');
});

function actualCityFixture(){
 const source=fs.readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const geometry=source.slice(source.indexOf('let seed=7814'),source.indexOf('const vertexSrc'));
 const buildings=new Function(geometry+';return [...colliders,{x:0,z:-115,w:16,d:13,h:64}];')();
 const sim=createLifeSimulation(characters,null,1000),places={...PLACES,...Object.fromEntries(RELATIONSHIP_VENUES.map(v=>[v.id,{name:v.label,...v.position}]))};
 return {sim,places,catalog:buildInteriorCatalog(buildings,sim.residents,places)};
}

test('the 43 actual towers retain their height-derived floors and saved room addresses',()=>{
 const {catalog}=actualCityFixture();
 assert.equal(catalog.buildings.length,43);
 assert.deepEqual([...new Set(catalog.buildings.map(b=>b.floorCount))].sort((a,b)=>a-b),[4,5,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,24]);
 for(const b of catalog.buildings)assert.equal(b.floorCount,Math.max(3,Math.min(24,Math.floor(b.h/3.8))),`${b.id}: levels follow the existing physical tower`);
 // New destinations may gain floors without weakening the saved-address lock
 // for any pre-existing venue, apartment or building.
 const addresses=catalog.buildings.map(b=>({id:b.id,floorCount:b.floorCount,roomFloors:{...b.roomFloors,venues:Object.fromEntries(Object.entries(b.roomFloors.venues).filter(([id])=>!['consigne','pawnshop','bar'].includes(id)))}}));
 assert.equal(createHash('sha256').update(JSON.stringify(addresses)).digest('hex'),'17d2765fee1bc1c0efd562364c5ab6ff86351017d120e0643e7f943b1800e78f','the fix must not relocate homes, venues or saved room IDs');
 const hospital=catalog.buildings.find(b=>b.venueIds.includes('hopital'));
 assert.equal(hospital.id,'building-24');assert.equal(hospital.floorCount,9);assert.equal(hospital.roomFloors.venues.hopital,3);assert.equal(hospital.roomFloors.venues.jeux,1);assert.equal(hospital.roomFloors.apartments.oscar,8);
});

test('every actual sign destination appears under its own local floor, never a generic substitute',()=>{
 const {sim,places,catalog}=actualCityFixture();let checked=0;
 for(const b of catalog.buildings){
  const floors=getBuildingFloors(b,sim.residents);
  assert.equal(floors.length,b.floorCount+1);assert.equal(floors[0].label,'RDC · Hall');
  assert.ok(floors.at(-1).label.startsWith(`Étage ${b.floorCount} (dernier)`),'the top floor is explicitly numbered');
  for(const row of floors.slice(1)){
   assert.ok(row.label.startsWith(`Étage ${row.floor}`));
   const venues=row.rooms.filter(r=>r.type==='venue'),homes=row.rooms.filter(r=>r.type==='apartment');
   for(const venue of venues){assert.ok(b.venueIds.includes(venue.venueId));assert.ok(row.label.includes(venue.label),`${venue.venueId}: real name is primary wayfinding`);}
   if(homes.length)assert.ok(row.label.includes(homes.length===1?'Logement privé':'Logements privés'));
   if(!row.rooms.length)assert.ok(row.label.includes('Palier commun'));
  }
  for(const venueId of b.venueIds){
   const row=floors[b.roomFloors.venues[venueId]],selection=row.rooms.find(r=>r.venueId===venueId),room=createInteriorRoom(b,selection,sim.residents);
   assert.equal(selection.label,b.venueNames[venueId]);assert.equal(room.title,selection.label);assert.ok(row.label.includes(selection.label));
   if(venueId==='place'){assert.equal(places.place.name,'Place des possibles');assert.equal(room.title,'Maison des possibles');}
   else if(places[venueId])assert.equal(room.title,places[venueId].name);
   assert.equal(room.buildingId,catalog.venueBuilding[venueId]);assert.equal(room.floor,row.floor);assert.equal(room.id,`${b.id}:venue:${venueId}`);checked++;
  }
 }
 assert.equal(checked,Object.keys(places).length+1,'all public and invitation-only names plus the central threshold were checked');
});

test('each real elevator models exactly its own stops and never wraps the active button after twelve',()=>{
 const {sim,catalog}=actualCityFixture();
 for(const b of catalog.buildings){
  const floor=b.floorCount,room=createInteriorRoom(b,{type:'elevator',floor},sim.residents),calls=primitives(room);
  assert.deepEqual(room.elevatorStops.map(s=>s.floor),Array.from({length:floor+1},(_,i)=>i));
  assert.equal(room.elevatorStops[0].label,'RDC');assert.deepEqual(room.elevatorStops.filter(s=>s.active).map(s=>s.floor),[floor]);
  const buttons=calls.filter(([kind,...a])=>kind==='box'&&a[3]===.31&&a[4]===.30&&a[5]===.06);
  assert.equal(buttons.length,floor+1,'no dummy floors and no missing top floors');
  const active=calls.filter(([kind,...a])=>kind==='box'&&a[3]===.27&&a[4]===.015&&a[5]===.008&&a[7]===1.2);
  assert.equal(active.length,1);assert.ok(Math.abs(active[0][1]-buttons[floor][1])<1e-9);assert.ok(Math.abs(active[0][2]-(buttons[floor][2]-.14))<1e-9);
  if(floor>=12){
   const display=level=>primitives(createInteriorRoom(b,{type:'elevator',floor:level},sim.residents)).filter(([kind,...a])=>kind==='box'&&a[2]===.76&&a[5]===.008&&a[7]===.6);
   assert.notDeepEqual(display(0),display(12),'floor 12 must not look like the ground floor');
  }
 }
});

test('the hospital has a reachable medical reception, two care beds and a real privacy screen',()=>{
 const {sim,catalog}=actualCityFixture(),b=catalog.buildings.find(b=>b.venueIds.includes('hopital')),room=createInteriorRoom(b,{type:'venue',venueId:'hopital'},sim.residents),calls=primitives(room);
 const reception=room.hotspots.find(h=>h.id==='hospital-reception');assert.equal(reception.kind,'venue');assert.ok(reception.label.includes('Hôpital'));assert.equal(blocked(room,reception.x,reception.z),false);
 assert.ok(calls.some(([kind,...a])=>kind==='box'&&a[0]===5.8&&a[2]===4.8&&a[3]===3.7&&a[4]===.12&&Math.abs(a[1]-.96)<1e-8),'a human-scale reception counter faces arrivals');
 assert.equal(calls.filter(([kind,...a])=>kind==='box'&&a[3]===1.18&&a[4]===.14&&a[5]===2.35).length,2,'two distinct care beds');
 assert.ok(room.colliders.some(c=>c.x<0&&Math.abs(c.z+1.9)<.01&&c.w>=3.65&&c.d>=.14),'bed privacy is modeled, not only described');
 assert.ok(calls.some(([kind,...a])=>kind==='box'&&a[0]===5.8&&a[2]===-8.85&&a[4]===2.2),'medical supplies cabinet');
 assert.ok(calls.some(([kind,...a])=>kind==='box'&&a[0]===5.8&&a[2]===-5.6&&a[3]===2.6),'examination trolley');
});

test('the free refuge services each have a physical fixture and reachable interaction',()=>{
 const {sim,catalog}=fixture(),b=catalog.buildings.find(b=>b.venueIds.includes('place')),room=createInteriorRoom(b,{type:'venue',venueId:'place'},sim.residents),calls=primitives(room);
 for(const kind of ['rest','meal','water','wash','toilet']){const hotspot=room.hotspots.find(h=>h.kind===kind);assert.ok(hotspot,kind);assert.equal(blocked(room,hotspot.x,hotspot.z),false,kind);}
 assert.ok(calls.some(([kind,...a])=>kind==='box'&&a[0]===-5.8&&a[1]===.33&&a[2]===4.9&&a[3]===3.7&&a[4]===.66&&a[5]===2.5-2*.17),'sleeping banquette');
 assert.ok(calls.some(([kind,...a])=>kind==='box'&&a[0]===-5.8&&a[1]===1.30&&a[2]===-6.4&&a[3]===3.85&&a[4]===.13),'meal counter');
 assert.ok(calls.some(([kind,...a])=>kind==='cylinder'&&a[0]===6.6&&a[1]===2.51&&a[3]===.38),'visible drinking-water tank');
 const toiletMesh=[];room.draw({box(){},cylinder(){},sphere(){},tri:(...t)=>toiletMesh.push(t)});
 assert.ok(toiletMesh.some(([a,_b,_c,_n,color,material])=>Math.abs(a[0]-6.51)<.47&&Math.abs(a[2]+.85)<.38&&color[0]>.98&&material===59),'actual molded orange toilet');
 const cabin=room.privacyCabin;
 assert.equal(cabin.turn,1,'sanitary entry continues to face the hall to the west');
 assert.ok(room.colliders.some(c=>c.x>cabin.x&&c.d>2.8),'solid side of the privacy enclosure stops passage through its rear');
});

test('consigne and pawnshop add real destinations without relocating any existing room',()=>{
 const {buildings,sim,catalog}=fixture();
 const legacyPlaces=Object.fromEntries(Object.entries(PLACES).filter(([id])=>!['consigne','pawnshop','bar'].includes(id)));
 const legacy=buildInteriorCatalog(buildings,sim.residents,legacyPlaces);
 assert.deepEqual(catalog.homeBuilding,legacy.homeBuilding);
 for(const [id,buildingId]of Object.entries(legacy.venueBuilding))assert.equal(catalog.venueBuilding[id],buildingId);
 for(const b of catalog.buildings){
  const previous=legacy.buildings.find(p=>p.id===b.id);
  assert.deepEqual(b.roomFloors.apartments,previous.roomFloors.apartments);
  for(const [id,floor]of Object.entries(previous.roomFloors.venues))assert.equal(b.roomFloors.venues[id],floor);
 }
 for(const [id,name,x,z]of [['consigne','Consigne circulaire',-5.8,-85],['pawnshop','Comptoir des trouvailles',5.8,-20]]){
  assert.deepEqual(PLACES[id],{name,x,z});
  const b=catalog.buildings.find(b=>b.id===catalog.venueBuilding[id]);
  const destination=getBuildingFloors(b,sim.residents).flatMap(f=>f.rooms).find(r=>r.venueId===id);
  assert.equal(destination.label,name);assert.equal(destination.floor,b.roomFloors.venues[id]);
  const room=createInteriorRoom(b,destination,sim.residents);
  assert.equal(room.title,name);assert.equal(room.id,`${b.id}:venue:${id}`);
 }
});

test('the return machine and secondhand counter are distinct, fully furnished and reachable',()=>{
 const {sim,catalog}=actualCityFixture(),modeled={};
 for(const [id,actionId]of [['consigne','consigne-return'],['pawnshop','pawnshop-trade']]){
  const b=catalog.buildings.find(b=>b.venueIds.includes(id)),room=createInteriorRoom(b,{type:'venue',venueId:id},sim.residents),calls=primitives(room);
  modeled[id]={room,calls};
  assert.equal(blocked(room,room.spawn.x,room.spawn.z),false);
  const action=room.hotspots.find(h=>h.id===actionId);assert.equal(action.kind,'activity');
  assert.ok(room.hotspots.some(h=>h.id===id&&h.kind==='activity'),'the back terminal opens the same local activity');
  for(const hotspot of room.hotspots){
   assert.equal(blocked(room,hotspot.x,hotspot.z),false);
   // Newly private fixtures require the route through the cabin doorway,
   // not an artificial straight ray through a wall; old aisles stay pinned.
   if(hotspot.privacyTap||hotspot.id===room.privacyCabin?.hotspotId){
    assert.ok(roomPaths(room,[],.32)(hotspot),id+'/'+hotspot.id);
    continue;
   }
   // Each retail interaction still has its continuous center-aisle route.
   for(let z=Math.min(room.spawn.z,hotspot.z);z<=Math.max(room.spawn.z,hotspot.z);z+=.1)assert.equal(blocked(room,0,z),false);
   for(let x=Math.min(0,hotspot.x);x<=Math.max(0,hotspot.x);x+=.1)assert.equal(blocked(room,x,hotspot.z),false);
  }
  for(const n of sim.residents){const p=interiorResidentPosition(n,room);assert.equal(blocked(room,p.x,p.z),false,`${id}: all 50 residents have a safe standing point`);}
  assert.ok(calls.length>180&&calls.length<650,'complete furniture remains within the existing mobile budget');
  assert.ok(calls.reduce((sum,[kind,...a])=>sum+(kind==='box'?12:kind==='cylinder'?a[7]*3:120),0)<=15000);
 }
 const hasBox=(id,w,h,d)=>modeled[id].calls.some(([kind,...a])=>kind==='box'&&a[3]===w&&a[4]===h&&a[5]===d);
 assert.notDeepEqual(modeled.consigne.calls,modeled.pawnshop.calls);
 assert.ok(hasBox('consigne',3.6,3.4,2.5),'large return machine');
 assert.ok(hasBox('consigne',2.4,1.14,4.9),'physical conveyor');
 assert.equal(modeled.consigne.room.colliders.filter(c=>c.x===5.8&&c.w===3.5&&c.d===2.4).length,3,'three separate sorting bins');
 assert.match(modeled.consigne.room.hotspots.find(h=>h.id==='consigne-return').description,/24 h sur 24/);
 assert.ok(hasBox('pawnshop',3.7,1.06,2.3),'jewelry display');
 assert.ok(hasBox('pawnshop',1.45,.055,.08),'working-scale balance beam');
 assert.ok(hasBox('pawnshop',3.7,1.3,1.9),'welcome and assessment counter');
 assert.ok(hasBox('pawnshop',1.45,.78,.6),'secondhand radio');
 assert.ok(hasBox('pawnshop',.95,.55,.62),'secondhand camera');
 assert.match(modeled.pawnshop.room.hotspots.find(h=>h.id==='pawnshop-trade').description,/crédits fictifs du jeu/);
});

test('avenue frontage gives every street-level shop a different door and preserves room ownership',()=>{
 const {catalog:legacy,sim,places}=actualCityFixture();
 const catalog=ensureSafeEntrances(buildInteriorCatalog(legacy.buildings,sim.residents,places,{streetFrontages:true}));
 assert.deepEqual(catalog.venueBuilding,legacy.venueBuilding);
 assert.deepEqual(catalog.homeBuilding,legacy.homeBuilding);
 assert.equal(new Set(catalog.buildings.map(b=>b.address.label)).size,catalog.buildings.length);
 const central=catalog.buildings.filter(b=>b.address.street==='avenue des Aurores'&&b.x>0).sort((a,b)=>b.z-a.z);
 assert.deepEqual(central.slice(0,3).map(b=>b.address.number),[100,102,104]);
 assert.ok(catalog.buildings.filter(b=>b.storefronts.length>1).length>=4,'actual city has multiple businesses in the same building');
 const has=(point,extra=.25)=>catalog.buildings.some(b=>Math.abs(point.x-b.x)<b.w/2+extra&&Math.abs(point.z-b.z)<b.d/2+extra);
 for(const b of catalog.buildings){
  const all=[b.door,...b.storefronts.map(f=>f.door)];
  for(const [i,d] of all.entries())for(const e of all.slice(i+1))assert.ok(Math.hypot(d.x-e.x,d.z-e.z)>1.5);
  for(const f of b.storefronts){
   assert.equal(b.roomFloors.venues[f.venueId],0);assert.equal(f.unit,b.doorNumbers.venues[f.venueId]);
   assert.ok(!has(f.door));assert.ok(!has({x:f.door.x-Math.sin(f.door.yaw)*1.8,z:f.door.z+Math.cos(f.door.yaw)*1.8}));
   const room=createInteriorRoom(b,{type:'venue',venueId:f.venueId},sim.residents);
   assert.equal(room.streetEntry,true);assert.equal(room.hotspots[0].kind,'exit');
  }
  for(const id of b.apartmentIds){
   assert.equal(b.roomFloors.apartments[id],legacy.buildings.find(l=>l.id===b.id).roomFloors.apartments[id]);
   assert.equal(Math.floor(b.doorNumbers.apartments[id]/100),b.roomFloors.apartments[id]);
  }
  for(const venue of ['observatoire','belvedere','seuil','archives','club_resonance','atelier_reversible','serre_semences'].filter(id=>b.venueIds.includes(id)))assert.ok(b.roomFloors.venues[venue]>0);
 }
});

test('restored Archive and Atelier furniture keeps working surfaces aligned with existing stations',()=>{
 const {sim,catalog}=fixture();
 for(const venueId of ['atelier','archives']){
  const b=catalog.buildings.find(a=>a.id===catalog.venueBuilding[venueId]);
  const r=createInteriorRoom(b,{type:'venue',venueId},sim.residents),calls=primitives(r);
  const seats=r.activityStations.filter(a=>a.pose==='sit-work');
  const restored=seats.filter(a=>!a.atelierSketch),added=seats.filter(a=>a.atelierSketch);
  assert.equal(restored.length,2);
  assert.equal(added.length,venueId==='atelier'?1:0);
  for(const p of added){
   assert.equal(p.seatHeight,.565);
   assert.ok(p.approach.length);
   const support=r.colliders[p.supportCollider];
   assert.equal(support.x,p.x);assert.equal(support.z,p.z);
   assert.ok(calls.some(([kind,x,y,z,w,h,d])=>kind==='box'&&x===p.x&&y===.488&&z===p.z&&w===.74&&h===.15&&d===.66),'the third seated worker has a drawn cushion');
  }
  for(const p of restored){
   assert.equal(p.seatHeight,.565);
   assert.ok(p.approach.length);
   assert.ok(calls.some(([kind,x,y,z,radius,height,c,m])=>kind==='cylinder'&&x===p.x&&Math.abs(z-p.z)<1e-9&&y===.068&&radius===.35&&m===9));
  }
  assert.equal(r.fixtures.filter(f=>f.kind==='counter').length,2);
  if(venueId==='atelier'){
   assert.equal(r.hotspots.filter(h=>h.objectId==='repair_lamp').length,1);
   assert.ok(r.modelProps.some(f=>f.name==='Collectible_Board'));
  }else{
   assert.equal(r.fixtures.filter(f=>f.kind==='photon-slate'&&f.height===1.268).length,2);
   assert.equal(r.fixtures.filter(f=>f.kind==='memory-bank').length,4);
  }
 }
});
