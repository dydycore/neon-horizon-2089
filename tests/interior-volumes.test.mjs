import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createInteriorRoom,layoutInteriorResidents,interiorResidentPosition} from '../interiors.mjs';
import {createInteriorMotion,INDOOR_WALK_PACE} from '../public/interior-motion.js';
import {interiorPlayerSeats,createPlayerSeating,sweptSeatCollision} from '../public/player-seating.js';
import {getSurvivalServices,INTERACTIVE_OBJECTS,REPEATABLE_ACTIVITIES} from '../public/survival.js';
import {LOCATIONS} from '../campaign.mjs';
import {NARRATIVE_POINTS} from '../narrative-world.mjs';

const dimensions={cafe:[12,14,3.65],hopital:[18,22,3.45],atelier:[18,16,6],bibliotheque:[14,22,4.3]};
const venues=['atelier','jardin','gare','cafe','archives','place','observatoire','marche','fabrique','galerie','seuil','cantine','boulangerie','sport','cinema','musique','jeux','bibliotheque','laverie','hopital','belvedere','epicerie','ecole','police','electronique','vetements','consigne','pawnshop','club_resonance','atelier_reversible','serre_semences'];
const residents=Array.from({length:50},(_,i)=>({id:`person-${i}`,name:`Person ${i}`,profile:{index:i}}));
const building=seed=>({id:`building-${seed}`,label:'Test',h:36,floorCount:9,venueIds:venues,apartmentIds:residents.map(n=>n.id)});
const make=(venueId,options={},seed=0)=>createInteriorRoom(building(seed),{type:'venue',venueId},residents,options);
const draw=room=>{const calls=[];room.draw(Object.fromEntries(['box','cylinder','sphere'].map(kind=>[kind,(...a)=>calls.push([kind,...a])])));return calls;};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clear=(r,a,b=a,skip=-1)=>[a,b].every(p=>Math.abs(p.x)<=r.width/2-.32+1e-7&&Math.abs(p.z)<=r.depth/2-.32+1e-7)&&!r.colliders.some((c,i)=>i!==skip&&sweptSeatCollision(a,b,c));
function reachableMap(r){
 const step=.2,cols=Math.floor((r.width-.8)/step)+1,rows=Math.floor((r.depth-.8)/step)+1;
 const nodes=Array.from({length:cols*rows},(_,i)=>({x:-r.width/2+.4+i%cols*step,z:-r.depth/2+.4+Math.floor(i/cols)*step}));
 const open=nodes.map(p=>clear(r,p)),seen=new Set(),queue=[];
 for(let i=0;i<nodes.length;i++)if(open[i]&&distance(r.exit,nodes[i])<.3&&clear(r,r.exit,nodes[i])){seen.add(i);queue.push(i);}
 for(let cursor=0;cursor<queue.length;cursor++){
  const i=queue[cursor],x=i%cols,z=Math.floor(i/cols);
  for(const [dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){
   if(x+dx<0||x+dx>=cols||z+dz<0||z+dz>=rows)continue;
   const j=i+dx+dz*cols;if(open[j]&&!seen.has(j)&&clear(r,nodes[i],nodes[j])){seen.add(j);queue.push(j);}
  }
 }
 return p=>clear(r,p)&&queue.some(i=>distance(p,nodes[i])<.32&&clear(r,p,nodes[i]));
}

test('63 untouched non-residential rooms preserve stable geometry and their position contract',()=>{
 const requests=[{type:'lobby'},...venues.map(venueId=>({type:'venue',venueId})),...residents.map(n=>({type:'apartment',residentId:n.id})),...Array.from({length:10},(_,floor)=>({type:'landing',floor})),...Array.from({length:10},(_,floor)=>({type:'elevator',floor}))],records=[];
 for(let seed=0;seed<3;seed++)for(const request of requests){
  if(request.type==='venue'&&(dimensions[request.venueId]||['place','consigne','gare','seuil','cinema','archives','observatoire','fabrique','galerie','sport','marche','boulangerie','musique','club_resonance','jeux','laverie','belvedere','police','electronique','vetements','pawnshop','jardin','serre_semences','atelier_reversible','epicerie','cantine','ecole'].includes(request.venueId)))continue;
  if(request.type==='apartment')continue;
  const room=createInteriorRoom(building(seed),request,residents);records.push({room,ops:draw(room)});
  assert.equal(room.circulationPositions,undefined);
  for(let i=0;i<52;i++)assert.deepEqual(interiorResidentPosition({profile:{index:i}},room),{x:[-2.05,2.05,-2.95,2.95][Math.floor(i/13)],z:5.8-i%13*.95,heading:i<13||i>=26&&i<39?Math.PI/2:-Math.PI/2});
 }
 assert.equal(records.length,63);
 // Unchanged subset, identical across 4c778b1 and c8bd22d. Grocery and canteen
 // variants now have authored finishes; interiors/interior-identity and
 // player-seating test their actual furniture, routes, supports and seats.
 assert.equal(createHash('sha256').update(JSON.stringify(records)).digest('hex'),'438c76b4be41a743ce1d671c061a9044d95c696515384b44875c511fec899956');
});

test('four genuinely different envelopes retain human-sized furniture and modest mobile meshes',()=>{
 // Preserve the original 8% budgets for untouched envelopes. The library's
 // rounded seating, memory spines and counters from 4c778b1 use 9,756 triangles;
 // keep a specific 10,000-triangle cap rather than the obsolete pre-finish size.
 // The prior furnished Atelier is already 8,118 triangles. Allow at most
 // 242 more for the occupant-backed seat and drafting table; all other caps stay.
 const maxTriangles={cafe:7566*1.08,hopital:5430*1.08,atelier:8360,bibliotheque:10000};
 for(const [id,[width,depth,height]]of Object.entries(dimensions)){
  const r=make(id),calls=draw(r);assert.deepEqual([r.width,r.depth,r.identity.ceilingHeight],[width,depth,height]);
  assert.deepEqual(r.spawn,{x:0,z:depth/2-3,yaw:0});assert.deepEqual(r.exit,{x:0,z:depth/2-2});
  assert.deepEqual(draw(make(id)),calls);assert.ok(calls.length<650);
  const triangles=calls.reduce((sum,[kind,...a])=>sum+(kind==='box'?12:kind==='cylinder'?a[7]*3:120),0);
  assert.ok(triangles<=maxTriangles[id],`${id}: bounded authored mesh (${maxTriangles[id]} triangles maximum)`);assert.ok(triangles<15000);
  for(const [kind,...a]of calls){
   const ci=kind==='box'?6:kind==='cylinder'?5:4,ext=kind==='box'?a.slice(3,6).map(v=>v/2):kind==='cylinder'?[a[3],a[4]/2,a[3]]:[a[3],a[3],a[3]];
   assert.ok(a.slice(0,ci).every(Number.isFinite));assert.ok(a.slice(3,ci).every(v=>v>0));
   for(const [axis,min,max]of[[0,-width/2-.31,width/2+.31],[1,-.27,height+.2],[2,-depth/2-.31,depth/2+.31]])assert.ok(a[axis]-ext[axis]>=min-1e-7&&a[axis]+ext[axis]<=max+1e-7,`${id}/${kind}: follows real envelope on axis ${axis}`);
  }
  for(const s of r.signs){assert.ok(Math.abs(s.x)+s.width/2<width/2+.1);assert.ok(Math.abs(s.z)<depth/2);assert.ok(s.y<height);}
  for(const s of r.activityStations.filter(s=>s.seatHeight))assert.ok(s.seatHeight>=.5&&s.seatHeight<=.8,'no globally scaled seat');
 }
 assert.ok(make('cafe').fixtures.some(f=>f.kind==='u-shaped-counter'));
 assert.equal(make('hopital').fixtures.filter(f=>f.kind==='care-room-door').length,2);
 assert.equal(make('bibliotheque').fixtures.filter(f=>f.kind==='memory-alcove-divider').length,3);
 assert.ok(make('atelier').fixtures.some(f=>f.kind==='high-workshop-gantry'&&f.height>5));
});

test('exit, services, activity approaches, narrative clues and fallback residents share real walkable routes',()=>{
 for(const id of Object.keys(dimensions))for(const variant of[{}, {objectStates:{repair_lamp:true,read_archive:true},worldConsequences:{tableMode:'quiet'}},{worldConsequences:{tableMode:'optional_story'}}]){
  const r=make(id,variant),reachable=reachableMap(r);assert.ok(reachable(r.spawn));assert.ok(reachable({x:0,z:r.depth/2-.4}),'the physical doorway is connected');
  for(const p of r.hotspots)assert.ok(reachable(p),`${id}/${p.id}: hotspot can be approached on foot`);
  for(const s of r.activityStations){
   assert.ok(clear(r,s,s,s.supportCollider),`${id}/${s.id}: no foreign furniture overlaps the body`);assert.ok(s.approach.length>0);
   assert.ok(s.approach.some(p=>reachable(p)&&clear(r,p,s,s.supportCollider)),`${id}/${s.id}: docking segment after a real route`);
  }
  for(const p of [...LOCATIONS,...NARRATIVE_POINTS].filter(p=>p.venue===id))assert.ok(reachable(r.narrativeAnchors?.[p.id]||p.interiorAnchor),`${id}/${p.id}: external campaign and narrative anchor`);
  for(const p of [...INTERACTIVE_OBJECTS,...REPEATABLE_ACTIVITIES].filter(p=>p.venueId===id))assert.ok(reachable(p),`${id}/${p.id}: canonical survival coordinate`);
  for(const p of r.circulationPositions)assert.ok(reachable(p),`${id}: fallback position connects to exit`);
 }
});

test('fountains and toilets match actual survival permissions and their visible supports are unobstructed',()=>{
 for(const id of Object.keys(dimensions)){
  const r=make(id),permissions=getSurvivalServices({type:'venue',venueId:id,authorized:true});
  for(const [kind,key,fixture]of[['water','refill','drinking-fountain'],['toilet','toilet','sanitary-pod'],['wash','wash','hand-basin']]){
   const points=r.hotspots.filter(h=>h.kind===kind);assert.equal(points.length,permissions[key]?1:0,`${id}/${kind}: no invented service`);
   for(const h of points){
    assert.ok(r.fixtures.some(f=>f.kind===(id==='cafe'&&kind==='water'?'water-point':fixture)));assert.ok(distance(h,h.interactionAnchor)<1.7);
    const blockers=r.colliders.filter(c=>sweptSeatCollision(h,h.interactionAnchor,c,.03));
    assert.ok(blockers.length>0,'visible device has a solid support');
    assert.ok(blockers.every(c=>sweptSeatCollision(h.interactionAnchor,h.interactionAnchor,c,0)),`${id}/${kind}: no intervening privacy wall`);
   }
  }
 }
});

test('every authored NPC station can be reached and left continuously, with no skipped invalid stations',()=>{
 for(const id of Object.keys(dimensions)){
  const original=make(id);
  for(const station of original.activityStations){
   const r={...original,activityStations:[station]},n={id:'walker',profile:{index:0},plan:{key:'task',kind:station.kinds[0],place:id}},motion=createInteriorMotion({layoutResidents:layoutInteriorResidents,radius:.32});
   assert.equal(layoutInteriorResidents([n],r)[0]?.activityStationId,station.id);
   motion.update({room:r,residents:[]});let scene=motion.update({room:r,residents:[n],dt:0}),previous=scene[0];
   for(let frame=0;frame<1200&&scene[0]?.motionPhase!=='active';frame++){
    scene=motion.update({room:r,residents:[n],dt:.05});const next=scene[0];assert.ok(next);assert.ok(distance(next,previous)<=INDOOR_WALK_PACE*.05+1e-6);assert.ok(clear(r,previous,next,station.supportCollider));previous=next;
   }
   assert.equal(scene[0]?.motionPhase,'active',`${id}/${station.id}: arrival`);assert.equal(distance(scene[0],station),0);
   for(let frame=0;frame<1200&&scene.length;frame++){
    scene=motion.update({room:r,residents:[],allResidents:[n],dt:.05});if(scene[0]){assert.ok(distance(scene[0],previous)<=INDOOR_WALK_PACE*.05+1e-6);assert.ok(clear(r,previous,scene[0],station.supportCollider));previous=scene[0];}
   }
   assert.equal(scene.length,0,`${id}/${station.id}: departure`);
  }
 }
});

test('all fourteen café and Mnémothèque player seats have reachable approaches and safe stand-up paths',()=>{
 let count=0;
 for(const id of ['cafe','bibliotheque']){
  const r=make(id),reachable=reachableMap(r),seats=interiorPlayerSeats(r);count+=seats.length;
  for(const seat of seats){
   assert.ok(reachable(seat.approach));const player={...seat.approach},context={key:r.id,width:r.width,depth:r.depth,colliders:r.colliders,seats,actors:[],authorized:true};
   const seating=createPlayerSeating({player,getContext:()=>context});assert.equal(seating.sit(seat.id).ok,true);assert.equal(seating.standUp().ok,true);assert.deepEqual(player,seat.yaw===undefined?seat.approach:{...seat.approach,yaw:seat.yaw});
  }
 }
 assert.equal(count,14);
});

test('fifty assigned residents remain deterministic, separated and bounded without changing their canonical state',()=>{
 for(const id of Object.keys(dimensions)){
  const r=make(id),people=residents.map((n,i)=>({...n,plan:{kind:i%2?'work':'leisure',place:id}})),before=structuredClone(people),scene=layoutInteriorResidents(people,r);
  assert.equal(scene.length,50);assert.deepEqual(people,before);assert.deepEqual(scene,layoutInteriorResidents([...people].reverse(),r).reverse());
  for(let i=0;i<scene.length;i++){
   const n=scene[i],s=r.activityStations.find(s=>s.id===n.activityStationId);assert.ok(clear(r,n,n,s?.supportCollider));
   for(const other of scene.slice(i+1))assert.ok(distance(n,other)>.78);
  }
 }
});
