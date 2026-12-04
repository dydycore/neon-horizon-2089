import test from 'node:test';
import assert from 'node:assert/strict';
import {createInteriorRoom,layoutInteriorResidents} from '../interiors.mjs';
import {modelMesh} from '../public/models.js';

const ids=['hopital','epicerie','ecole','cafe','cantine','bibliotheque','atelier'];
const otherIds=['jardin','gare','archives','place','observatoire','marche','fabrique','galerie','seuil','boulangerie','sport','cinema','musique','jeux','laverie','belvedere','police','electronique','vetements','consigne','pawnshop'];
const building={id:'building-0',label:'Test',h:36,floorCount:9,venueIds:[...ids,...otherIds],apartmentIds:[]};
const room=(id,options={},b=building)=>createInteriorRoom(b,{type:'venue',venueId:id},[],options);
const draw=r=>{const calls=[];r.draw(Object.fromEntries(['box','cylinder','sphere'].map(kind=>[kind,(...a)=>calls.push([kind,...a])])));return calls;};
const overlaps=(point,c,r=.32)=>Math.abs(point.x-c.x)<c.w/2+r&&Math.abs(point.z-c.z)<c.d/2+r;
const blocked=(r,p,skip=-1)=>r.colliders.some((c,i)=>i!==skip&&overlaps(p,c));
const near=(a,b)=>Math.abs(a-b)<1e-8;
const geometryOnly=r=>new Set(draw(r).map(([kind,...a])=>JSON.stringify([kind,...a.slice(0,kind==='box'?6:kind==='cylinder'?5:4)])));

// Flood the actual collision map with a player-radius disc, then connect the exact
// interaction coordinate to a nearby visited cell with a fully sampled segment.
function walkableMap(r){
 const step=.25,points=[],visited=new Set(),key=(x,z)=>`${x},${z}`;
 const queue=[r.spawn];visited.add(key(r.spawn.x,r.spawn.z));
 for(let i=0;i<queue.length;i++){
  const p=queue[i];points.push(p);
  for(const [dx,dz] of [[step,0],[-step,0],[0,step],[0,-step]]){
   const q={x:p.x+dx,z:p.z+dz},k=key(q.x,q.z);
   if(Math.abs(q.x)>r.width/2-.25||Math.abs(q.z)>r.depth/2-.25||visited.has(k)||blocked(r,q))continue;
   visited.add(k);queue.push(q);
  }
 }
 return p=>points.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<.4&&Array.from({length:9},(_,i)=>({x:q.x+(p.x-q.x)*i/8,z:q.z+(p.z-q.z)*i/8})).every(t=>!blocked(r,t)));
}

test('seven everyday spaces have distinct architectural silhouettes, honest areas and bounded signs',()=>{
 const rooms=ids.map(id=>room(id));
 assert.equal(new Set(rooms.map(r=>r.identity.kind)).size,7);
 assert.ok(new Set(rooms.map(r=>r.identity.ceilingHeight)).size>=5);
 for(const r of rooms){
  assert.equal(r.identity.label,r.title);assert.ok(r.identity.areas.length>=3);
  assert.ok(r.signs.length>=(r.authoredScene==='cafe-aurores'?1:2)&&r.signs.length<=8);
  for(const s of r.signs){
   assert.ok(s.text.trim().length>3);for(const value of [s.x,s.y,s.z,s.yaw,s.width])assert.ok(Number.isFinite(value));
   assert.ok(Math.abs(s.x)<r.width/2&&Math.abs(s.z)<r.depth/2&&s.y>1&&s.y<r.identity.ceilingHeight);
   assert.doesNotMatch(s.text,/cliquez|acheter|guérir|soigner|service disponible/i,'descriptive signage must not promise a new interaction');
  }
  for(const area of r.identity.areas){assert.ok(area.id&&area.label);assert.ok(area.width>0&&area.depth>0);assert.ok(Number.isFinite(area.x)&&Number.isFinite(area.z));}
  assert.equal(draw(r).some(([kind,...a])=>kind==='box'&&a[0]===0&&a[2]===-6.7&&a[3]===1.6),false,'no generic center kiosk');
  assert.equal(draw(r).some(([kind,...a])=>kind==='box'&&Math.abs(a[0])===1.64&&a[5]===20),false,'no shared painted center corridor');
 }
 for(let i=0;i<rooms.length;i++)for(const b of rooms.slice(i+1)){
  const a=geometryOnly(rooms[i]),bb=geometryOnly(b),shared=[...a].filter(x=>bb.has(x)).length;
  assert.ok(shared/Math.min(a.size,bb.size)<.55,`${rooms[i].venueId}/${b.venueId}: differences are geometry, not just color`);
 }
});

test('human-scale care, study and repair furniture has open modeled supports',()=>{
 const hospital=room('hopital'),beds=hospital.fixtures.filter(f=>f.kind==='care-bed');
 assert.equal(beds.length,2);
 for(const bed of beds){assert.ok(bed.width>=1&&bed.width<=1.3);assert.ok(bed.depth>=2&&bed.depth<=2.5);assert.ok(bed.height>=.6&&bed.height<=.85);}
 assert.equal(hospital.identity.ceilingHeight,3.45);
 assert.equal(draw(hospital).some(([kind,...a])=>kind==='box'&&a[3]===3.2&&a[4]===1.2&&a[5]===4.5),false,'oversized solid hospital beds removed');
 const workshop=room('atelier');
 assert.equal(workshop.fixtures.filter(f=>f.kind==='counter').length,2);
 assert.ok(workshop.fixtures.filter(f=>f.kind==='counter').every(f=>f.height>=.85&&f.height<=1));
 assert.ok(workshop.activityStations.filter(s=>s.pose==='repair').every(s=>s.workHeight>=.85&&s.workHeight<=1));
 const lamp=draw(workshop).find(([kind,x,y,z,r])=>kind==='sphere'&&near(x,-5)&&near(z,-2.1)&&r===.085);
 assert.ok(lamp&&near(lamp[2],1.8),'task lamp lights the bench at a credible height');
 const classroom=room('ecole');assert.equal(classroom.fixtures.filter(f=>f.kind==='student-table').length,6);
 assert.ok(classroom.fixtures.filter(f=>f.kind==='student-table').every(f=>f.height===.74));
 assert.equal(draw(classroom).some(([kind,...a])=>kind==='box'&&a[3]===1.3&&a[4]===.75&&a[5]===.025),false,'pupil tables are not cloned office computer desks');
 for(const r of [hospital,workshop,classroom])for(const f of r.fixtures.filter(f=>f.kind==='counter')){
  const legs=draw(r).filter(([kind,x,y,z,w,h,d])=>kind==='box'&&near(w,.085)&&near(d,.085)&&y>0&&y<f.height&&Math.abs(x-f.x)<f.width/2&&Math.abs(z-f.z)<f.depth/2);
  assert.ok(legs.length>=4,`${r.venueId}: counter has real leg space`);
 }
});

test('spawn, every hotspot and exit share a continuous collision-safe walkable component',()=>{
 for(const id of [...ids,...otherIds]){
  const r=room(id),reachable=walkableMap(r);
  const dimensions=({cafe:[12,14],atelier:[18,16],hopital:[18,22],bibliotheque:[14,22]})[id]||[16,20];assert.deepEqual([r.width,r.depth],dimensions);assert.deepEqual(r.spawn,{x:0,z:r.depth/2-3,yaw:0});assert.deepEqual(r.exit,{x:0,z:r.depth/2-2});
  assert.ok(reachable(r.exit),`${id}: return path`);assert.ok(reachable({x:0,z:r.depth/2-.25}),`${id}: open doorway`);
  for(const h of r.hotspots){assert.equal(blocked(r,h),false,`${id}/${h.id}: standing point`);assert.ok(reachable(h),`${id}/${h.id}: connected navigation`);}
  for(const s of r.activityStations){
   assert.equal(blocked(r,s,s.supportCollider),false,`${id}/${s.id}: body is outside every other collider`);
   assert.ok(s.kinds.length&&Number.isFinite(s.heading));
  }
 }
});

test('new stations preserve deterministic capacity, separated bodies and read-only simulation state',()=>{
 for(const id of ids){
  const r=room(id),residents=Array.from({length:50},(_,i)=>({id:`person-${i}`,profile:{index:i},height:1,plan:{kind:i%2?'work':'leisure',place:id}})),before=structuredClone(residents);
  const scene=layoutInteriorResidents(residents,r),again=layoutInteriorResidents([...residents].reverse(),r).reverse();
  assert.deepEqual(scene,again);assert.deepEqual(residents,before);if(['cafe','atelier','hopital','bibliotheque'].includes(id)){assert.ok(scene.length>=12&&scene.length<=50,'redesigned room has bounded physical capacity');}else assert.equal(scene.length,50);
  for(let i=0;i<scene.length;i++){
   const n=scene[i],s=r.activityStations.find(s=>s.id===n.activityStationId);
   assert.equal(blocked(r,n,s?.supportCollider),false,`${id}/${n.id}: no furniture/body overlap`);
   for(const q of scene.slice(i+1))assert.ok(Math.hypot(n.x-q.x,n.z-q.z)>.78);
  }
 }
});

test('all distinct envelopes stay finite, deterministic and under mobile geometry budgets',()=>{
 for(let seed=0;seed<3;seed++)for(const id of [...ids,...otherIds,'club_resonance','atelier_reversible','serre_semences']){
  const b={...building,id:`building-${seed}`},r=room(id,{},b),calls=draw(r);
  assert.deepEqual(draw(room(id,{},b)),calls);assert.ok(calls.length>(r.authoredScene==='cafe-aurores'?90:180)&&calls.length<650);
  const triangles=calls.reduce((sum,[kind,...a])=>sum+(kind==='box'?12:kind==='cylinder'?a[7]*3:120),0);
  assert.ok(triangles<15000,`${id}: ${triangles} triangles`);
  for(const [kind,...a] of calls){
   const ci=kind==='box'?6:kind==='cylinder'?5:4;
   assert.ok(a.slice(0,ci).every(Number.isFinite));assert.ok(a.slice(3,ci).every(v=>v>0));assert.ok(a[ci].every(v=>Number.isFinite(v)&&v>=0&&v<=1));
   const ext=kind==='box'?a.slice(3,6).map(v=>v/2):kind==='cylinder'?[a[3],a[4]/2,a[3]]:[a[3],a[3],a[3]];
   for(const [axis,min,max] of [[0,-r.width/2-.31,r.width/2+.31],[1,-.27,r.identity.ceilingHeight+.19],[2,-r.depth/2-.31,r.depth/2+.31]])assert.ok(a[axis]-ext[axis]>=min-1e-8&&a[axis]+ext[axis]<=max+1e-8,`${id}/${kind}: geometry bounds, axis ${axis}`);
  }
 }
});

test('the three existing object identifiers, interaction coordinates and state effects remain intact',()=>{
 for(const [id,objectId,x,z] of [['atelier','repair_lamp',-3.2,-2.1],['jardin','harvest_planter',-3.2,4],['bibliotheque','read_archive',3.2,-2.2]]){
  const before=room(id),after=room(id,{objectStates:{[objectId]:true}}),h=before.hotspots.find(h=>h.kind==='object');
  assert.equal(h.objectId,objectId);assert.equal(h.id,`object-${objectId}`);assert.equal(h.x,x);assert.equal(h.z,z);
  assert.deepEqual(before.colliders,after.colliders);assert.deepEqual(before.activityStations,after.activityStations);assert.notDeepEqual(draw(before),draw(after));
  assert.ok(before.colliders.some(c=>overlaps(h.interactionAnchor,c,0)),'the actual object rests on a reachable physical support');
 }
});


test('service actions remain beside a real counter and authored licensed props rest on furniture',()=>{
 for(const id of ids){
  const r=room(id),service=r.hotspots.find(h=>h.id===id);
  assert.ok(service);assert.ok(service.interactionAnchor);assert.ok(Math.hypot(service.x-service.interactionAnchor.x,service.z-service.interactionAnchor.z)<1.8);
  assert.ok(r.colliders.some(c=>overlaps(service.interactionAnchor,c,0)),`${id}: service refers to a physical counter or study surface`);
  assert.equal(blocked(r,service),false);
 }
 for(const id of [...ids,...otherIds]){
  const r=room(id);
  assert.ok(r.modelProps.length<=1);
  if(!['atelier','electronique'].includes(id))assert.equal(r.modelProps.length,0,'no arbitrary repeated licensed decoration');
  for(const prop of r.modelProps){
   assert.ok(['Collectible_Board','TV_2'].includes(prop.name));assert.ok(r.colliders.some(c=>overlaps(prop,c,0)));
   const mesh=modelMesh(prop.name),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
   for(let i=0;i<mesh.length;i+=10)for(let axis=0;axis<3;axis++){const position=mesh[i+axis]*prop.scale+[prop.x,prop.y,prop.z][axis];min[axis]=Math.min(min[axis],position);max[axis]=Math.max(max[axis],position);}
   assert.ok(min[0]>-r.width/2&&max[0]<r.width/2&&min[2]>-r.depth/2&&max[2]<r.depth/2&&max[1]<r.identity.ceilingHeight);
   assert.ok(draw(r).some(([kind,x,y,z,w,h,d])=>kind==='box'&&near(y+h/2,prop.y)&&x-w/2<=min[0]&&x+w/2>=max[0]&&z-d/2<=min[2]&&z+d/2>=max[2]),`${id}: model base actually rests on its authored support`);
   const baseTriangles=draw(r).reduce((sum,[kind,...a])=>sum+(kind==='box'?12:kind==='cylinder'?a[7]*3:120),0);assert.ok(baseTriangles+mesh.length/30<15000);
  }
 }
});
