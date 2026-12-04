import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {characters} from '../characters.mjs';
import {PLACES} from '../simulation.mjs';
import {buildInteriorCatalog,ensureSafeEntrances} from '../interiors.mjs';
import {airResidentialBalconies,airDoorStop,residenceForecourt,inResidenceForecourt,airBalconyStop,balconyGateProgress,drawBalconyGate,drawFlightPod,onAirBalcony,createAirMobility,validateAirMobility} from '../public/air-mobility.js';
import {auroraPublicGround,auroraRainLevel,STREET_SPACES} from '../public/street-spaces.js';
import {PLAYER_HOME_UNITS} from '../public/player-housing.js';
const source=fs.readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const towers=new Function(source.slice(source.indexOf('let seed=7814'),source.indexOf('const vertexSrc'))+';return colliders;')();
const catalog=ensureSafeEntrances(buildInteriorCatalog([...towers,{x:0,z:-115,w:16,d:13,h:64}],characters,PLACES,{streetFrontages:true}));
for(const u of PLAYER_HOME_UNITS){
 const b=catalog.buildings.find(b=>b.id===u.buildingId);if(!b||b.floorCount<u.floor)continue;
 b.apartmentIds.push(u.id);b.roomFloors.apartments[u.id]=u.floor;b.doorNumbers.apartments[u.id]=u.floor*100+90;
}
const rear=catalog.buildings.filter(b=>Math.abs(b.x)>=25),docks=airResidentialBalconies(catalog.buildings);
const overlap=(a,b,pad=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+pad&&Math.abs(a.z-b.z)<(a.d+b.d)/2+pad;
test('the entire rear housing catalog has aerial access; most units have their own connected door',()=>{
 assert.equal(docks.length,24);
 const canStand=(x,z,r)=>x>=-65+r&&x<=65-r&&z>=-105+r&&z<=32-r&&!towers.some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);
 for(const b of rear){
  const pad=airDoorStop('block:'+b.id,b.door,b.address.label,{canStand,buildingId:b.id});
  const court=residenceForecourt(b,pad);
  assert.ok(court,b.id);assert.equal(inResidenceForecourt(court,pad.x,pad.z),true);
  assert.equal(inResidenceForecourt(court,b.door.x,b.door.z),true);
  assert.equal(inResidenceForecourt(court,pad.x+court.tx*2,pad.z+court.tz*2),false);
  assert.equal(inResidenceForecourt(court,pad.x+court.nx*2,pad.z+court.nz*2),false);
 }
 for(const dock of docks){
  const b=rear.find(r=>r.id===dock.buildingId),p=dock.door;
  assert.ok(dock.height+2.7<=b.h);
  assert.equal(dock.doorNumber,b.doorNumbers.apartments[dock.residentId]);
  assert.ok(onAirBalcony(dock.deck,dock.x,dock.z));
  assert.ok(onAirBalcony(dock.deck,p.x+p.nx*1.14,p.z+p.nz*1.14));
  assert.equal(onAirBalcony(dock.deck,p.x,p.z),false,'the facade remains the boundary');
  for(const other of catalog.buildings.filter(row=>row.id!==b.id))assert.equal(overlap(dock.deck,other,.20),false);
  for(const other of docks.filter(r=>r.id!==dock.id))assert.equal(overlap({x:dock.x,z:dock.z,w:1.9,d:2.96},other.deck,.14),false,'no balcony over its landing column');
 }
 assert.ok(docks.every(d=>!catalog.buildings.filter(b=>Math.abs(b.x)<25).some(b=>b.id===d.buildingId)));
});
test('a paid taxi flight reaches the exact elevated door and its ride snapshot restores',()=>{
 const dock=docks[0],balance={credits:30};
 const start=()=>createAirMobility({saved:null,balance:()=>balance.credits,charge:(_id,amount)=>{balance.credits-=amount;return true;}});
 const e=start();const dest=airBalconyStop(dock);assert.equal(e.registerStop(dest),dock.id);
 assert.equal(e.registerStop({...dest,residentId:'unrelated'}),null);
 const ride=e.reserve({from:'south',to:dock.id,requestId:'res-test'}).ride;
 for(let i=0;i<110&&e.active()?.phase!=='waiting';i++)e.advance({seconds:1});
 assert.equal(e.active().phase,'waiting');assert.equal(e.board('player',ride.id,{near:true}).ok,true);
 const saved=e.snapshot();assert.ok(validateAirMobility(saved,[]));
 const resumed=createAirMobility({saved});let drop,calls=0;
 for(let i=0;i<110&&resumed.active();i++)resumed.advance({seconds:1,hooks:{padClear:p=>p.id==='south'||p.id===dock.id,onDrop:(row,p)=>{calls++;drop=p;assert.equal(row.owner,'player');return true;}}});
 assert.deepEqual(drop,dest);assert.equal(calls,1);assert.equal(resumed.active(),null);assert.equal(balance.credits,30-ride.price);
});
test('the player footprint encloses the avenue and gardens, but does not close real storefronts',()=>{
 for(const p of [{x:0,z:27},{x:-9,z:-104},{x:11,z:-72},...STREET_SPACES.map(s=>s.entrance),...STREET_SPACES.flatMap(s=>s.seats.map(r=>r.approach))])assert.equal(auroraPublicGround(p.x,p.z),true);
 for(const p of [{x:13,z:3},{x:-22,z:-78},{x:29,z:-32},{x:14,z:-40.6},{x:0,z:-106},{x:0,z:33}])assert.equal(auroraPublicGround(p.x,p.z),false);
 assert.ok(catalog.buildings.flatMap(b=>b.storefronts||[]).every(s=>auroraPublicGround(s.door.x,s.door.z,0)));
 assert.ok(new Set(Array.from({length:8},(_,i)=>auroraRainLevel(i*70))).size>4);
});

test('balcony and taxi doors share a verified stationary stop, and handoff occurs once after the opening',()=>{
 const bal=docks[0],engine=createAirMobility({balance:()=>100,charge:()=>true});engine.registerStop(airBalconyStop(bal));
 const ride=engine.reserve({from:'south',to:bal.id,requestId:'dock-animation'}).ride;
 for(let i=0;i<110&&engine.active()?.phase!=='waiting';i++)engine.advance({seconds:1});
 assert.equal(engine.board('player',ride.id,{near:true}).ok,true);
 let dropped=0;
 const step=(seconds)=>engine.advance({seconds,hooks:{onDrop(){dropped++;return true;}}});
 for(let i=0;i<100&&engine.active()?.phase!=='landed';i++){
  const pod=engine.displayFleet().find(v=>v.rideId===ride.id);
  assert.equal(balconyGateProgress(bal,pod.dock),0);
  step(.5);
 }
 assert.equal(engine.active()?.phase,'landed');assert.equal(dropped,0);
 const dock0=engine.displayFleet().find(v=>v.rideId===ride.id);
 assert.equal(balconyGateProgress(bal,dock0.dock),0);
 step(.36);const middle=engine.displayFleet().find(v=>v.rideId===ride.id);
 assert.ok(middle.dock.open>.2&&middle.dock.open<.8);
 assert.equal(balconyGateProgress(bal,middle.dock),middle.dock.open);
 assert.equal(balconyGateProgress(docks[1],middle.dock),0);
 assert.equal(balconyGateProgress(bal,{...middle.dock,y:middle.y+.15}),0);
 step(.42);const open=engine.displayFleet().find(v=>v.rideId===ride.id);
 assert.equal(open.dock.ready,true);assert.equal(balconyGateProgress(bal,open.dock),1);assert.equal(dropped,0);
 assert.ok(validateAirMobility(engine.snapshot(),[]));
 const parts=q=>{const calls=[];drawBalconyGate({box:(...a)=>calls.push(a)},bal,q);return calls;};
 assert.notDeepEqual(parts(0),parts(1));assert.equal(parts(0).length,4);assert.equal(parts(1).length,5);
 const mesh=v=>{const calls=[];assert.ok(drawFlightPod({tri:(...a)=>calls.push(a)},v));return calls;};
 const cold=mesh(dock0),hot=mesh(open);
 assert.equal(cold.length,hot.length);assert.ok(hot.length<=1040);assert.notDeepEqual(cold,hot);
 assert.ok(hot.every(([a,b,c,n])=>[...a,...b,...c,...n.flat()].every(Number.isFinite)));
 step(1);step(1);assert.equal(engine.active(),null);assert.equal(dropped,1);
 step(1);assert.equal(dropped,1);
});
test('a taxi picking up at a balcony may not board before both doors have opened',()=>{
 const bal=docks[0],e=createAirMobility({balance:()=>100,charge:()=>true});e.registerStop(airBalconyStop(bal));
 const r=e.reserve({from:bal.id,to:'south',requestId:'dock-pickup'}).ride;
 for(let i=0;i<120&&e.active()?.phase!=='waiting';i++)e.advance({seconds:.5});
 assert.equal(e.active()?.phase,'waiting');
 assert.equal(e.board('player',r.id,{near:true}).ok,false);
 e.advance({seconds:.8});
 assert.ok(e.displayFleet().find(v=>v.rideId===r.id)?.dock?.ready);
 assert.equal(e.board('player',r.id,{near:true}).ok,true);
 assert.equal(e.displayFleet().find(v=>v.rideId===r.id)?.dock,undefined);
});

test('live layout keeps fifty homes above the avenue, never behind the playable street',async()=>{
 const {createInteriorRoom,getBuildingFloors}=await import('../interiors.mjs');
 const next=ensureSafeEntrances(buildInteriorCatalog([...towers,{x:0,z:-115,w:16,d:13,h:64}],characters,PLACES,{streetFrontages:true,avenueHousing:true}));
 assert.equal(Object.keys(next.homeBuilding).length,50);
 assert.equal(Object.keys(next.homeRelocations).length,32);
 assert.ok(next.buildings.filter(b=>Math.abs(b.x)>=25).every(b=>b.decorOnly&&!b.apartmentIds.length));
 assert.deepEqual(next.venueBuilding,catalog.venueBuilding);
 assert.ok(next.buildings.filter(b=>b.apartmentIds.length).every(b=>b.address.street==='avenue des Aurores'&&auroraPublicGround(b.door.x,b.door.z,0)));
 for(const [id,bid] of Object.entries(next.homeBuilding)){
  const b=next.buildings.find(x=>x.id===bid),floor=b.roomFloors.apartments[id];
  assert.ok(floor>=2&&floor<=b.floorCount);
  assert.equal(new Set(Object.values(b.doorNumbers.apartments)).size,b.apartmentIds.length);
  const home=getBuildingFloors(b,characters)[floor].rooms.find(r=>r.residentId===id);
  assert.equal(home.doorNumber,b.doorNumbers.apartments[id]);
  const old=catalog.buildings.find(b=>b.id===catalog.homeBuilding[id]);
  assert.equal(createInteriorRoom(b,home,characters).id,createInteriorRoom(old,home,characters).id);
  assert.ok(airDoorStop('block:'+b.id,b.door,b.address.label,{buildingId:b.id,canStand:(x,z,r)=>auroraPublicGround(x,z,r)&&!towers.some(q=>Math.abs(q.x-x)<q.w/2+r&&Math.abs(q.z-z)<q.d/2+r)}));
 }
 const landing=airResidentialBalconies(next.buildings);
 assert.ok(landing.length>0&&landing.length<50);
 assert.ok(landing.every(d=>next.homeBuilding[d.residentId]===d.buildingId));
});

test('passenger taxis keep three distinct geometries in the same landing envelope',()=>{
 const mesh=(id,open=0,pose={x:0,y:0,z:0,yaw:0})=>{
  const out=[];assert.equal(drawFlightPod({tri:(...a)=>out.push(a)},{id,...pose,dock:{open}}),true);return out;
 };
 const designs=['aero-1','aero-2','aero-3'].map(id=>mesh(id));
 const points=faces=>faces.flatMap(t=>t.slice(0,3));
 assert.equal(new Set(designs.map(f=>JSON.stringify(points(f)))).size,3,'not three recolors');
 for(const closed of designs){
  assert.ok(closed.length<=1040);
  assert.ok(points(closed).every(([x,y,z])=>Math.abs(x)<=1.06&&y>=-.31&&y<=.99&&z>=-1.65&&z<=1.60));
  for(const face of closed){
   const [a,b,c,ns]=face,u=b.map((v,i)=>v-a[i]),v=c.map((x,i)=>x-a[i]);
   assert.ok(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-8);
   assert.ok(ns.every(n=>Math.abs(Math.hypot(...n)-1)<1e-10));
  }
 }
 const [closed]=designs,opened=mesh('aero-1',1),fixed=closed.filter((f,i)=>JSON.stringify(f)===JSON.stringify(opened[i]));
 assert.ok(fixed.length>closed.length*.68&&fixed.length<closed.length);
 const wingAtRest=points(mesh('aero-2')),wingRaised=points(mesh('aero-2',1));
 assert.ok(wingRaised.some((p,i)=>p[1]>wingAtRest[i][1]+.24));
 assert.deepEqual(mesh('aero-1',NaN),closed);
 const rotated=points(mesh('aero-1',0,{x:5,y:3,z:-2,yaw:Math.PI*.5}));
 assert.ok(points(closed).every(([x,y,z],i)=>Math.hypot(rotated[i][0]-(5-z),rotated[i][1]-(3+y),rotated[i][2]-(-2+x))<1e-9));
});

test('a real passenger becomes visible only after boarding, and the cab renders genuine hinged glass',()=>{
 const airport=createAirMobility({balance:()=>100,charge:()=>true});
 const ride=airport.reserve({from:'south',to:'terminus',requestId:'glass-test'}).ride;
 const taxi=()=>airport.displayFleet().find(v=>v.id===ride.vehicleId);
 assert.equal(taxi().riderId,undefined);
 for(let n=0;n<120&&airport.active()?.phase!=='waiting';n++)airport.advance({seconds:.5});
 assert.equal(taxi().riderId,undefined);assert.equal(taxi().dock.open,0);
 airport.advance({seconds:.8});
 assert.ok(taxi().dock.ready);
 const parts=(open)=>{
  const glass=[],metal=[];
  drawFlightPod({tri:(...f)=>(f[5]===43?glass:metal).push(f)}, {...taxi(),dock:{open}});
  return {glass,metal};
 };
 const shut=parts(0),open=parts(1);
 assert.ok(shut.glass.length>=24);
 assert.equal(shut.glass.length,open.glass.length);
 const movable=shut.glass.filter((f,i)=>JSON.stringify(f)!==JSON.stringify(open.glass[i]));
 assert.ok(movable.length>0&&movable.length<shut.glass.length);
 assert.ok(open.metal.some((f,i)=>JSON.stringify(f)!==JSON.stringify(shut.metal[i])));
 assert.equal(airport.board('player',ride.id,{near:true}).ok,true);
 assert.equal(taxi().riderId,'player');assert.equal(taxi().dock,undefined);
 for(let n=0;n<120&&airport.active();n++)airport.advance({seconds:.5});
 assert.equal(taxi().riderId,undefined);
});

test('the cabin is recessed and passengers rest both hands individually on their thighs',async()=>{
 const {residentActivityPose}=await import('../public/visuals.js');
 const pose=residentActivityPose({profile:{index:1},height:1,activityPose:'sit-passenger',seatHeight:.59},0);
 assert.equal(pose.seated,true);assert.equal(pose.prop,null);
 assert.ok(pose.hands.every(([x,y,z])=>Math.abs(x)<.17&&y<.72&&z>.25));
 assert.notEqual(pose.hands[0][2],pose.hands[1][2]);
 const mesh=[];
 drawFlightPod({tri:(...face)=>mesh.push(face)},{id:'aero-1',x:0,y:0,z:0,yaw:0});
 assert.ok(!mesh.some(f=>f[5]===21&&f.slice(0,3).some(([x,y,z])=>Math.abs(x)<.1&&y>.19&&y<.3&&Math.abs(z)<.28)));
});

test('the pearl taxi opens front and rear leaves in opposite directions along the side',()=>{
 const f=(open)=>{
  const out=[];drawFlightPod({tri:(...t)=>out.push(t)},{id:'aero-1',x:0,y:0,z:0,yaw:0,dock:{open}});return out;
 };
 const closed=f(0),open=f(1),half=f(.2);
 const delta=closed.map((t,i)=>open[i][0].map((v,k)=>v-t[0][k]));
 assert.equal(closed.length,open.length);
 assert.ok(delta.filter(d=>Math.abs(d[2])>.68).length>100);
 assert.ok(delta.some(d=>d[0]>.19&&d[2]>.68));
 assert.ok(delta.some(d=>d[0]>.19&&d[2]<-.68));
 assert.ok(delta.every(d=>d[1]===0));
 assert.ok(closed.some((t,i)=>Math.abs(t[0][0]-half[i][0][0])>.05&&t[0][2]===half[i][0][2]));
 assert.ok(closed.filter((t,i)=>JSON.stringify(t)===JSON.stringify(open[i])).length>700);
});
