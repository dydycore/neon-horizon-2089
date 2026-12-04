import assert from 'node:assert/strict';
import test from 'node:test';
import {residentActivityPose,residentMesh} from '../public/visuals.js';
import {characters} from '../characters.mjs';
import {createLifeSimulation} from '../simulation.mjs';
import {createParkToiletDoor,createParkResidentWc,PARK_WC,createStreetSpaces,parkToiletOccupant} from '../public/street-spaces.js';

function fixture({blocked=false,wall=false,start={x:23.8,z:-32.2}}={}){
 const sim=createLifeSimulation(characters,null,1000,{autonomousLife:true,offlineCatchUp:false,startMinute:1010,minutesPerSecond:1/60});
 const n=sim.get('iris'),door=createParkToiletDoor(),street=createStreetSpaces({parkToilet:true});
 Object.assign(n,{...start,toilet:95,walking:false,route:[],plan:{...n.plan,key:'walk-test',place:'jardin',kind:'leisure',outdoor:true}});
 const visitor={id:'visitor',x:PARK_WC.inside.x,z:PARK_WC.inside.z};
 const others=blocked?[visitor]:[];
 const people=()=>[n,...others];
 const wc=createParkResidentWc({door,people,isClear:(x,z,r,ignore)=>(!wall||x<24.5||x>25.0)&&!street.colliders.some(c=>c.id!==ignore&&door.colliderLive(c)&&Math.abs(x-c.x)<c.w/2+r&&Math.abs(z-c.z)<c.d/2+r)});
 sim.installParkToilet(wc);return {sim,n,door,wc,street,others};
}

test('an outdoor visitor takes a real path, closes the park toilet, uses it and walks back out without a loaded room',()=>{
 const {sim,n,door,wc,street}=fixture();
 sim.replanResident(n.id);assert.equal(n.plan.parkToilet,true);
 assert.equal(sim.confirmPublicToilet(n.id),false);
 let occupied=false,used=false,walked=0,last={x:n.x,z:n.z};
 for(let i=0;i<340;i++){
  sim.advance(.10);
  const moved=Math.hypot(n.x-last.x,n.z-last.z);assert.ok(moved<=.18,'no hidden position jump');walked+=moved;last={x:n.x,z:n.z};
  assert.ok(street.colliders.every(c=>!door.colliderLive(c)||Math.abs(n.x-c.x)>=c.w/2+.30||Math.abs(n.z-c.z)>=c.d/2+.30),JSON.stringify(last));
  if(parkToiletOccupant(n))occupied=true;
  if(!occupied)assert.ok(n.toilet>=95);
  if(n.toilet<70){if(!used)assert.ok(door.inPrivateRoom(n));used=true;}
  if(used&&!wc.active(n.id))break;
 }
 assert.ok(walked>4&&occupied&&used&&!wc.active(n.id));
 assert.equal(parkToiletOccupant(n),false);
 assert.equal(sim.confirmPublicToilet(n.id),false);
});
test('a real occupant blocks reservations and keeps the scheduled home fallback available',()=>{
 const {sim,n,door,wc}=fixture({blocked:true});
 sim.replanResident(n.id);assert.equal(n.plan.place,'home');assert.equal(wc.active(n.id),false);
 assert.ok(n.toilet>=95);assert.equal(door.opaque,true);
});

test('recovering a saved position inside the park WC opens an exit but grants no unproved relief',()=>{
 const {sim,n,door,wc}=fixture();
 Object.assign(n,{x:26.8,z:-35.75,toilet:72,plan:{key:'restored',kind:'work',place:'ecole'}});
 sim.replanResident(n.id);
 assert.ok(wc.active(n.id));assert.equal(n.plan.parkToilet,true);
 assert.equal(sim.confirmPublicToilet(n.id),false);
 let steps=0;
 while(wc.active(n.id)&&steps++<210)sim.advance(.10);
 assert.ok(!wc.active(n.id)&&!parkToiletOccupant(n));
 assert.ok(n.toilet>=72);assert.equal(door.opaque,false);
});

test('a visitor behind the garden planter walks around it and the cabin, with no straight-line shortcut',()=>{
 const start={x:21,z:-38.5};
 const {sim,n,door,wc,street}=fixture({start});
 assert.ok(Math.hypot(start.x-PARK_WC.outside.x,start.z-PARK_WC.outside.z)>6.3);
 const clear=p=>street.colliders.every(c=>!door.colliderLive(c)||Math.abs(p.x-c.x)>=c.w/2+.30||Math.abs(p.z-c.z)>=c.d/2+.30);
 assert.ok(clear(start));
 assert.ok(Array.from({length:100},(_,i)=>(i+1)/100).some(f=>!clear({
  x:start.x+(PARK_WC.outside.x-start.x)*f,z:start.z+(PARK_WC.outside.z-start.z)*f})));
 sim.replanResident(n.id);assert.ok(wc.active(n.id));
 let d=0,last={...start},used=false,entered=false;
 for(let i=0;i<350&&wc.active(n.id);i++){
  sim.advance(.1);
  const delta=Math.hypot(n.x-last.x,n.z-last.z);
  assert.ok(delta<=.18);d+=delta;last={x:n.x,z:n.z};assert.ok(clear(last));
  if(parkToiletOccupant(n)&&!entered){entered=true;assert.ok(d>Math.hypot(start.x-PARK_WC.outside.x,start.z-PARK_WC.outside.z)+.55);}
  if(!used&&n.toilet<70){assert.ok(door.inPrivateRoom(n));used=true;}
 }
 assert.ok(entered&&used&&!wc.active(n.id)&&!parkToiletOccupant(n));
});
test('an impassable divider denies all detours without opening the cabin or reducing the need',()=>{
 const {sim,n,door,wc}=fixture({wall:true,start:{x:21,z:-38.5}});
 sim.replanResident(n.id);
 assert.equal(wc.active(n.id),false);assert.equal(n.plan.place,'home');
 assert.equal(n.toilet,95);assert.equal(door.phase,0);
});

test('a park visitor lowers onto the actual bowl, pauses under privacy, and rises before walking',()=>{
 const {sim,n,door,wc}=fixture();
 sim.replanResident(n.id);let mid=null,full=null,rising=false,used=false,last=0;
 for(let i=0;i<355&&wc.active(n.id);i++){
  sim.advance(.07);
  const p=wc.pose(n),b=p.wcSit||0;
  if(b>0&&b<1&&!mid)mid={...p};
  if(b===1&&!full)full={...p};
  if(b>0){assert.ok(door.opaque&&!n.walking);assert.equal(door.phase,0);}
  if(b>0&&b<last&&used)rising=true;
  if(n.toilet<70&&!used){assert.ok(b===1,'relief only after seating');used=true;}
  const reduced=wc.pose(n,true);assert.ok(!reduced.wcSit||reduced.wcSit===1);
  last=b;
 }
 assert.ok(mid&&full&&used&&rising&&!wc.active(n.id));
 assert.equal(full.x,PARK_WC.seat.x);assert.equal(full.z,PARK_WC.seat.z);
 const up=residentActivityPose({...full,wcSit:0,activityPose:'idle',reduceMotion:true},1);
 const between=residentActivityPose(mid,1),down=residentActivityPose(full,1);
 assert.ok(up.legs[0].hip[1]>between.legs[0].hip[1]&&between.legs[0].hip[1]>down.legs[0].hip[1]);
 assert.ok(up.bob>between.bob&&between.bob>down.bob);
 assert.ok(residentMesh(full,1).limbs.length>0);
 assert.equal(wc.pose(n).wcSit,undefined);
});

test('a second confirmed occupant during the lowering motion cancels any toilet relief',()=>{
 const {sim,n,door,wc,others}=fixture();
 sim.replanResident(n.id);
 for(let i=0;i<250&&!wc.pose(n).wcSit;i++)sim.advance(.07);
 assert.ok(wc.pose(n).wcSit>0&&wc.pose(n).wcSit<1);
 others.push({id:'intruder',x:25.02,z:-34.58});
 for(let i=0;i<12;i++)sim.advance(.07);
 assert.equal(wc.pose(n).wcSit,undefined);
 assert.equal(sim.confirmPublicToilet(n.id),false);
 assert.ok(n.toilet>=95);assert.equal(door.opaque,true);
});
