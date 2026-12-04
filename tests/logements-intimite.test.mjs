import assert from 'node:assert/strict';
import test from 'node:test';
import {characters} from '../characters.mjs';
import {buildInteriorCatalog,createInteriorRoom} from '../interiors.mjs';
import {PLACES} from '../simulation.mjs';
import {SERVICE_PLACES} from '../services.mjs';
import {createIndoorSanitaryDoor,drawIndoorSanitaryCabin} from '../public/street-spaces.js';
import {roomPaths} from '../public/room-layout.js';

const world=[];for(const side of [-1,1])for(let z=22;z>-110;z-=18)
 for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])world.push({x:side*x,z,w,d,h});
const catalog=buildInteriorCatalog(world,characters,{...PLACES,...SERVICE_PLACES});
const interpolate=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
function run(r){
 const c=r.privacyCabin,door=createIndoorSanitaryDoor(c),reachable=roomPaths(r,[],.22);
 const clear=(p,extra=[])=>Math.abs(p.x)<r.width/2-.35&&Math.abs(p.z)<r.depth/2-.35&&
  ![...r.colliders,...extra].some(o=>Math.abs(p.x-o.x)<o.w/2+.22&&Math.abs(p.z-o.z)<o.d/2+.22);
 const tick=(p,k=9)=>{door.publishPresence([p]);for(let i=0;i<k;i++)door.step(.08);};
 assert.ok(reachable(c.outside)&&reachable(r.exit),r.id+' bathroom & exit');
 for(const h of r.hotspots.filter(h=>['meal','rest'].includes(h.kind)))assert.ok(reachable(h),r.id+' '+h.kind);
 assert.ok(clear(c.use,[c.closed]),r.id+' can stand inside when closed');
 tick(c.outside);assert.equal(door.opaque,false);assert.ok(door.toggle(c.outside));tick(c.outside);
 for(let i=0;i<=32;i++){const p=interpolate(c.outside,c.use,i/32);assert.ok(clear(p,door.collider?[door.collider]:[]),r.id+' '+JSON.stringify(p));tick(p,1);}
 tick(c.use);assert.ok(door.privateUse(c.use),r.id+' can use');
 tick(c.inside);assert.ok(door.toggle(c.inside),r.id+' can open inside');
 tick(c.inside);assert.equal(door.collider,null);
 tick(c.outside);assert.equal(door.opaque,false);
 assert.deepEqual([r.sanitaryFixtures[0].w,r.sanitaryFixtures[0].d],[.932,.736],r.id+' dimensions unchanged');
 return c.turn;
}
test('all fifty apartments and six owned-home sizes retain the real passage and toilet footprint',()=>{
 const turns=new Set();
 for(const n of characters){
  const building=catalog.buildings.find(b=>b.id===catalog.homeBuilding[n.id]);
  for(const layoutScale of [.83,.90,.97,1.04,1.07,1.10]){
   const owned={...building,playerHomes:{[n.id]:{layoutScale}}};
   const r=createInteriorRoom(owned,{type:'apartment',residentId:n.id},characters);
   turns.add(run(r));
  }
 }
 assert.deepEqual([...turns].sort(),[1,3]);
});
test('mirror-handed cabins draw their adjustable leaf in the right position in both privacy states',()=>{
 const q={x:5.2,z:-4.9};
 for(const turn of [1,3]){
  const c={...q,turn,sx:.82,sz:.84};
  const sample=opaque=>{const m=[];drawIndoorSanitaryCabin({box:(...t)=>m.push(t[7]),tri:(...t)=>m.push(t[5])},c,{opaque,phase:0});return m;};
  assert.ok(sample(false).includes(43));
  const occupied=sample(true);assert.ok(occupied.includes(42)&&!occupied.includes(43)&&occupied.includes(1.8));
 }
});
