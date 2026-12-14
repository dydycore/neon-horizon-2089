import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {characters} from '../characters.mjs';
import {PLACES} from '../simulation.mjs';
import {buildInteriorCatalog,ensureSafeEntrances} from '../interiors.mjs';
import {airResidentialBalconies,airDoorStop,residenceForecourt,inResidenceForecourt,airBalconyStop,balconyGateProgress,drawBalconyGate,drawFlightPod,pearlRoofRise,PEARL_CABIN_SEAT,onAirBalcony,createAirMobility,validateAirMobility} from '../public/air-mobility.js';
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
 assert.equal(cold.length,hot.length);assert.ok(hot.length<=1400);assert.notDeepEqual(cold,hot);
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

test('all three taxis use the turquoise model and stay in the same landing envelope',()=>{
 const mesh=(id,open=0,pose={x:0,y:0,z:0,yaw:0})=>{
  const out=[];assert.equal(drawFlightPod({tri:(...a)=>out.push(a)},{id,...pose,dock:{open}}),true);return out;
 };
 const designs=['aero-1','aero-2','aero-3'].map(id=>mesh(id));
 const points=faces=>faces.flatMap(t=>t.slice(0,3));
 assert.equal(new Set(designs.map(f=>JSON.stringify(points(f)))).size,1,'same silhouette, only the coat changes');
 for(const closed of designs){
  assert.ok(closed.length<=1400);
  assert.ok(points(closed).every(([x,y,z])=>Math.abs(x)<=1.06&&y>=-.31&&y<=.99+pearlRoofRise(.99)&&z>=-1.65&&z<=1.60));
  for(const face of closed){
   const [a,b,c,ns]=face,u=b.map((v,i)=>v-a[i]),v=c.map((x,i)=>x-a[i]);
   assert.ok(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-8);
   assert.ok(ns.every(n=>Math.abs(Math.hypot(...n)-1)<1e-10));
  }
 }
 const [closed]=designs,closedPoints=points(closed),opened=mesh('aero-1',1),fixed=closed.filter((f,i)=>JSON.stringify(f)===JSON.stringify(opened[i]));
 assert.ok(fixed.length>closed.length*.68&&fixed.length<closed.length);
 for(const id of ['aero-2','aero-3']){
  assert.deepEqual(points(mesh(id,1)),points(opened));
  assert.ok(points(mesh(id,1)).some((p,i)=>p[0]-closedPoints[i][0]>.19&&Math.abs(p[2]-closedPoints[i][2])>.68));
 }
 assert.deepEqual(mesh('aero-1',NaN),closed);
 const rotated=points(mesh('aero-1',0,{x:5,y:3,z:-2,yaw:Math.PI*.5}));
 assert.ok(points(closed).every(([x,y,z],i)=>Math.hypot(rotated[i][0]-(5-z),rotated[i][1]-(3+y),rotated[i][2]-(-2+x))<1e-9));
});

test('a real passenger becomes visible only after boarding, and the cab renders genuine sliding glass',()=>{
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
  drawFlightPod({tri:(...f)=>([48,56].includes(f[5])?glass:metal).push(f)}, {...taxi(),dock:{open}});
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

test('the pearl taxi keeps distinct paint, graphite, and glass and its indicators reflect actual charge',()=>{
 const mesh=(phase,charge)=>{
  const f=[];drawFlightPod({tri:(...x)=>f.push(x)},{id:'aero-1',x:0,y:0,z:0,yaw:0,phase,charge});return f;
 };
 const parked=mesh('idle',100),flying=mesh('flight',100),low=mesh('flight',10);
 for(const m of [53,47,48])assert.ok(flying.some(x=>x[5]===m),'missing surface '+m);
 const changed=parked.map((f,i)=>i).filter(i=>parked[i][5]===.85&&flying[i][5]===1.76);
 assert.equal(changed.length,16);
 assert.ok(changed.every(i=>parked[i][5]===.85&&flying[i][5]===1.76&&low[i][4][0]===1));
 assert.ok(parked.every((f,i)=>JSON.stringify(f.slice(0,4))===JSON.stringify(flying[i].slice(0,4))));
});

test('the pearl taxi side profile narrows into a low nose and raised tapered tail',()=>{
 const p=[];drawFlightPod({tri:(a,b,c)=>p.push(a,b,c)},{id:'aero-1',x:0,y:0,z:0,yaw:0});
 const floor=(z)=>Math.min(...p.filter(v=>Math.abs(v[2]-z)<.012).map(v=>v[1]));
 assert.ok(floor(-1.645)>.02&&floor(.037)<-.28);
 assert.ok(floor(1.28)>.15&&floor(1.593)>.49);
 assert.ok(p.some(v=>v[2]<-1.64&&v[1]<.1));
});

test('the glass-gloss turquoise lacquer is reserved for the Echo taxi, with its glazing and blue lamps unchanged',()=>{
 const mesh=id=>{const out=[];drawFlightPod({tri:(...f)=>out.push(f)},{id,x:0,y:1.34,z:0,yaw:0,phase:'flight'});return out;};
 const a=mesh('aero-1'),teal=a.filter(f=>f[5]===53&&f[4][0]<.025&&f[4][1]>.35&&f[4][2]>.35);
 assert.ok(teal.length>155);
 assert.ok(a.some(f=>f[5]===48));
 assert.ok(a.some(f=>f[5]>1&&f[5]<2&&f[4][2]>.9&&f[4][0]<.40));
 assert.ok(mesh('aero-2').every(f=>f[5]!==53));
 assert.ok(mesh('cargo-1').every(f=>f[5]!==53));
});

test('the roof runners bridge the open gap and nose lenses follow the flight presentation',()=>{
 const faces=(phase,open)=>{
  const out=[];drawFlightPod({tri:(...t)=>out.push(t)},{id:'aero-1',x:0,y:0,z:0,yaw:0,phase,dock:{open},charge:100});return out;
 };
 const shut=faces('idle',0),open=faces('pickup',1);
 assert.equal(shut.length,open.length);
 assert.equal(shut.filter(x=>x[5]===1.81).length,0);
 assert.equal(open.filter(x=>x[5]===1.81).length,12);
 const bridges=open.filter(f=>f[5]===47&&f.slice(0,3).every(p=>p[1]>.84+pearlRoofRise(.84)&&p[1]<.95+pearlRoofRise(.95))&&
  f.slice(0,3).some(p=>Math.abs(p[0])>.98)&&f.slice(0,3).some(p=>Math.abs(p[0])<.79));
 assert.ok(bridges.some(f=>f[0][0]<0)&&bridges.some(f=>f[0][0]>0));
});

test('the near pearl taxi adds curved trim and stable, vehicle-local materials while the distant mesh stays within budget',()=>{
 const mesh=(detail,open=0,yaw=0,x=0)=>{
  const data=[];drawFlightPod({tri:(...f)=>data.push(f)},{id:'aero-1',x,y:0,z:0,yaw,detail,dock:{open}});return data;
 };
 const near=mesh(true),open=mesh(true,1,1.2,18),far=mesh(false);
 assert.ok(far.length<=1400&&near.length>far.length*2&&near.length<6450);
 for(const m of [49,50,51])assert.ok(near.some(f=>f[5]===m));
 for(const m of [49,51]){
  const args=near.filter(f=>f[5]===m), moved=open.filter(f=>f[5]===m);
  assert.deepEqual(args.map(f=>f[6]),moved.map(f=>f[6]));
  assert.ok(args.some(f=>new Set(f[6]).size===3));
  assert.ok(args.every(f=>f[6].every(p=>23+Math.floor((p-64)/262144)===m)));
 }
 const grip=near.flatMap((f,i)=>f[5]===50&&Math.abs(f[0][0])>.94&&Math.abs(f[0][1]-.334)<.027&&f[0][2]<0?[i]:[]);
 assert.ok(grip.length>25);
 assert.ok(grip.every(i=>Math.hypot(open[i][0][0]-near[i][0][0],open[i][0][2]-near[i][0][2])>10));
 const straight=mesh(true,1);
 assert.ok(grip.every(i=>Math.abs(straight[i][0][0]-near[i][0][0])>.19&&straight[i][0][2]-near[i][0][2]<-.68));
});

test('the hood inlay uses both colours of Echo without covering the transparent windscreen',()=>{
 const out=[];drawFlightPod({tri:(...f)=>out.push(f)},{id:'aero-1',x:0,y:0,z:0,yaw:0,detail:true});
 const mark=out.filter(f=>f[5]===1.63&&f.slice(0,3).every(([x,y,z])=>Math.abs(x)<.14&&z>-1.49&&z<-1.27&&y>.25));
 assert.equal(mark.length,24);
 assert.ok(mark.some(f=>f[4][0]>.9)&&mark.some(f=>f[4][1]>.8));
 assert.ok(out.some(f=>f[5]===48));
});

test('pearl taxi seat supports five different rendered passenger heights without swallowing legs or shoes',async()=>{
 const {pearlPassengerMount,PEARL_CABIN_SEAT}=await import('../public/air-mobility.js');
 const {residentMesh,residentActivityPose}=await import('../public/visuals.js');
 for(const height of [.75,.9,1,1.1,1.25])for(const index of [0,7,19,35,44]){
  const fit=pearlPassengerMount(height),n={height,profile:{index},activityPose:'sit-passenger',seatHeight:fit.seatHeight,passengerFootY:fit.footY};
  const m=residentMesh(n,0,2),pose=residentActivityPose(n,0),p=[];
  for(const [a,b] of [[m.body,m.bob],[m.limbs,0]])for(let i=0;i<a.length;i+=10)p.push([a[i]*fit.xScale,(a[i+1]+b)*fit.scale+fit.offset,fit.z-a[i+2]*fit.zScale]);
  const bottom=Math.min(...p.map(v=>v[1])),head=Math.max(...p.map(v=>v[1]));
  const contact=Math.min(...p.filter(([x,y,z])=>Math.abs(x)<.23&&z>.00&&z<.255).map(v=>v[1]));
  assert.ok(bottom>=PEARL_CABIN_SEAT.floor+.004&&bottom<PEARL_CABIN_SEAT.floor+.025,[height,index,bottom]);
  assert.ok(contact>=PEARL_CABIN_SEAT.cushion-.004&&contact<PEARL_CABIN_SEAT.cushion+.026,[height,index,contact]);
  assert.ok(head<.945,[height,index,head]);
  assert.ok(pose.legs.every(leg=>fit.z-leg.knee[2]*fit.zScale<-.138),'knees ahead of cushion nose');
 }
});

test('polished metal UVs stay bolted to the cabin through a door slide and rotation, and polished edge trim stays separate',()=>{
 const mesh=(open,yaw)=>{
  const a=[];drawFlightPod({tri:(...f)=>a.push(f)},{id:'aero-1',x:yaw,y:2,z:7-yaw,yaw,detail:true,dock:{open}});return a;
 };
 const a=mesh(0,0),b=mesh(1,1.35),alloy=a.flatMap((f,i)=>f[5]===50?[i]:[]);
 assert.ok(alloy.length>100);
 assert.ok(alloy.some(i=>JSON.stringify(a[i].slice(0,3))!==JSON.stringify(b[i].slice(0,3))));
 for(const i of alloy)assert.deepEqual(a[i][6],b[i][6]);
 assert.ok(a.some(f=>f[5]===52&&f[4][0]>.5));
});

test('the rear stays glazed and the low status console does not obstruct the sightline above the dash',()=>{
 const mesh=(id,open,detail=true)=>{
  const a=[];drawFlightPod({tri:(...f)=>a.push(f)},{id,x:0,y:0,z:0,yaw:0,detail,phase:'flight',charge:100,dock:{open}});return a;
 };
 for(const id of ['aero-1','aero-2','aero-3']){
  const closed=mesh(id,0),opened=mesh(id,1),far=mesh(id,0,false);
  const rear=f=>[47,49,50,51,52].includes(f[5])&&f.slice(0,3).every(([x,y,z])=>Math.abs(x)<.49&&z>.61&&z<1.07&&y>.03&&y<.24);
  const glass=f=>f[5]===56&&f.slice(0,3).every(([,y,z])=>z>.81&&y>.38);
  const screen=f=>![48,56].includes(f[5])&&f.slice(0,3).every(([x,y,z])=>Math.abs(x)<.33&&y>.454&&y<.60&&z<-.66&&z>-.99);
  assert.ok(!closed.some(rear), "the raised centre bench is gone");
  assert.deepEqual(closed.filter(rear),opened.filter(rear));
  assert.ok(!far.some(rear));
  assert.ok(opened.filter(glass).length>35);
  assert.ok(far.some(glass));
  assert.ok(!closed.some(screen));
 }
});

test('the three passenger taxis keep separate clearcoat colors while the utility pod is unchanged',()=>{
 const mesh=id=>{const a=[];drawFlightPod({tri:(...f)=>a.push(f)},{id,x:0,y:0,z:0,yaw:0});return a;};
 for(const [id,paint,swatch] of [['aero-1',53,[.023,.386,.378]],['aero-2',54,[.96,.68,.19]],['aero-3',55,[.95,.32,.071]]]){
  const a=mesh(id);
  assert.ok(a.filter(f=>f[5]===paint).length>75);
  assert.ok(a.some(f=>f[5]===paint&&f[4].every((c,i)=>c===swatch[i])));
  assert.ok(!a.some(f=>f[5]>=53&&f[5]<=55&&f[5]!==paint));
  assert.ok(a.some(f=>f[5]===43||f[5]===48));
 }
 assert.ok(!mesh('cargo-1').some(f=>f[5]>=53&&f[5]<=55));
});

test('the rotating Echo roof mark is anchored on each passenger taxi and absent on cargo',()=>{
 const mesh=(id,echoPhase)=>{const a=[];drawFlightPod({tri:(...f)=>a.push(f)},{id,x:2,y:1.4,z:-6,yaw:.6,echoPhase});return a;};
 for(const id of ['aero-1','aero-2','aero-3']){
  const legacy=mesh(id,undefined),a=mesh(id,0),b=mesh(id,Math.PI*.46);
  assert.deepEqual(a.slice(0,legacy.length),legacy);
  const projection=f=>f.slice(legacy.length).filter(x=>x[5]===1.63);
  assert.equal(projection(a).length,96);
  assert.deepEqual(a.slice(legacy.length,legacy.length+48),b.slice(legacy.length,legacy.length+48));
  assert.notDeepEqual(projection(a),projection(b));
  assert.ok(projection(a).every(f=>f.slice(0,3).every(([,y])=>y>2.30+pearlRoofRise(.983)&&y<2.82+pearlRoofRise(.983))));
 }
 assert.deepEqual(mesh('cargo-1',0),mesh('cargo-1',1));
});

test('both sides offer the same sliding access and carry the appropriate boarding cue at any yaw',async()=>{
 const {taxiApproachSide}=await import('../public/air-mobility.js');
 for(const yaw of [0, Math.PI*.43,Math.PI,-Math.PI*.71]){
  const v={id:'aero-2',x:3,y:1.5,z:-22,yaw},side=q=>({x:v.x+q*1.4*Math.cos(yaw),z:v.z+q*1.4*Math.sin(yaw)});
  assert.equal(taxiApproachSide(side(-1),v),'left');
  assert.equal(taxiApproachSide(side(1),v),'right');
  const a=[],b=[];
  drawFlightPod({tri:(...f)=>a.push(f)},{...v,dock:{open:0}});
  drawFlightPod({tri:(...f)=>b.push(f)},{...v,dock:{open:1}});
  for(const q of [-1,1]){
   const moved=a.flatMap((f,i)=>{const dx=b[i][0][0]-f[0][0],dz=b[i][0][2]-f[0][2];return q*(dx*Math.cos(yaw)+dz*Math.sin(yaw))>.19?[-dx*Math.sin(yaw)+dz*Math.cos(yaw)]:[];});
   assert.ok(moved.some(k=>k>.68)&&moved.some(k=>k<-.68),'each side has two sliding leaves');
  }
 }
});

test('the inclined front panel is true translucent glass on all colors; the paint, lamps and Echo badge remain',()=>{
 for(const [id,paint] of [['aero-1',53],['aero-2',54],['aero-3',55]]){
  const a=[];drawFlightPod({tri:(...f)=>a.push(f)},{id,x:0,y:0,z:0,yaw:0,detail:true,phase:'pickup',charge:82});
  const hood=f=>f.slice(0,3).every(([x,y,z])=>Math.abs(x)<.54&&z< -1.05&&z> -1.65&&y>.15);
  assert.ok(a.filter(f=>f[5]===56&&hood(f)).length>25);
  assert.ok(!a.some(f=>f[5]===paint&&hood(f)));
  assert.ok(a.some(f=>f[5]===paint&&f[0][2]>-.9));
  assert.equal(a.filter(f=>f[5]===1.81).length,12);
  assert.ok(a.some(f=>f[5]===1.63&&f[0][0]<.133&&f[0][2]<-1.29));
 }
});

test('all three cabins have distinct LEDs under the roof, at the feet and along the rear lip',()=>{
 const mesh=id=>{const a=[];drawFlightPod({tri:(...f)=>a.push(f)},{id,x:0,y:0,z:0,yaw:0,detail:true,dock:{open:1}});return a;};
 for(const id of ['aero-1','aero-2','aero-3']){
  const a=mesh(id);
  assert.equal(a.filter(f=>f[5]===1.77&&f.slice(0,3).every(([,y])=>y>.80)).length,24);
  assert.equal(a.filter(f=>f[5]===1.75&&f.slice(0,3).every(([,y])=>y<0)).length,16);
  assert.ok(a.filter(f=>f[5]===1.72&&f.slice(0,3).every(([x,,z])=>Math.abs(x)>.47&&z>.45)).length>=20);
 }
});

test('the integrated cabin terminal uses real flight phase and battery, with no stand in the sightline',()=>{
 const mesh=(phase,open,charge)=>{
  const a=[];drawFlightPod({tri:(...f)=>a.push(f)},{id:'aero-1',x:0,y:0,z:0,yaw:0,detail:true,phase,dock:{open},charge});return a;
 };
 const screen=f=>f.slice(0,3).every(([x,y,z])=>Math.abs(x)<.29&&y>.24&&y<.445&&z<-.77&&z>-.99);
 const rel=(m,a)=>a.filter(f=>f[5]===m&&screen(f));
 const dock=mesh('pickup',1,17),full=mesh('flight',0,100),empty=mesh('idle',0,0);
 assert.ok(rel(1.69,dock).length>20&&rel(1.69,full).length>14);
 assert.notDeepEqual(rel(1.69,dock),rel(1.69,full));
 assert.notDeepEqual(rel(1.69,empty),rel(1.69,full));
 assert.equal(rel(1.61,full).length,8);
 assert.equal(rel(1.61,dock).length,2);
 assert.equal(rel(1.61,empty).length,0);
});

test('both seats have their own chrome pedestal and rest on the floor',()=>{
 const a=[];drawFlightPod({tri:(...f)=>a.push(f)},{id:'aero-1',x:0,y:0,z:0,yaw:0,detail:true});
 for(const side of [-1,1]){
  const chrome=a.filter(f=>f[5]===52&&f.slice(0,3).every(([x,y,z])=>Math.abs(x-side*PEARL_CABIN_SEAT.spacing)<.176&&z>-.19&&z<.35&&y>=-.061&&y<.025));
  assert.ok(chrome.length>=110);
  assert.ok(chrome.some(f=>f[0][1]<-.059));
  assert.ok(chrome.some(f=>new Set(f[3].map(n=>n.join(','))).size===3));
 }
});

test('solid door returns move on all leaves, while the filled nose and curved sills remain fixed',()=>{
 const mesh=open=>{const a=[];drawFlightPod({tri:(...f)=>a.push(f)},{id:'aero-1',x:0,y:0,z:0,yaw:0,detail:true,dock:{open},phase:'pickup'});return a;};
 const a=mesh(0),b=mesh(1);
 const nose=a.flatMap((f,i)=>f[5]===50&&f.slice(0,3).every(([x,y,z])=>Math.abs(x)<.58&&y>.07&&y<.25&&z<-1.10)?[i]:[]);
 assert.ok(nose.length>38);
 for(const i of nose)assert.deepEqual(b[i],a[i]);
 const sill=a.flatMap((f,i)=>f[5]===52&&f.slice(0,3).every(([x,y,z])=>Math.abs(x)>.65&&y<-.039&&y>-.075&&z>-.75&&z<.93)?[i]:[]);
 assert.ok(sill.length>=12);
 for(const i of sill)assert.deepEqual(b[i],a[i]);
 for(const side of [-1,1]){
  const lips=a.flatMap((f,i)=>[47,50].includes(f[5])&&f.slice(0,3).every(([x])=>x*side>.68)&&
    (Math.max(...f.slice(0,3).map(p=>p[0]))-Math.min(...f.slice(0,3).map(p=>p[0])))>.040&&
    (b[i][0][0]-f[0][0])*side>.19?[i]:[]);
  assert.ok(lips.length>14);
  assert.ok(lips.some(i=>b[i][0][2]-a[i][0][2]>.68)&&lips.some(i=>b[i][0][2]-a[i][0][2]<-.68));
 }
});

test('the passenger display is surrounded by a connected dash below the windscreen',()=>{
 const a=[];drawFlightPod({tri:(...f)=>a.push(f)},{id:'aero-1',x:0,y:0,z:0,yaw:0,detail:true,phase:'flight',charge:71});
 const dash=f=>[47,50,52].includes(f[5])&&f.slice(0,3).every(([x,y,z])=>Math.abs(x)<=.591&&y>=.017&&y<.451&&z<-.749&&z>-1.092);
 const m=a.filter(dash);
 for(const q of [-1,1])assert.ok(m.some(f=>f.slice(0,3).some(([x,y])=>x*q>.55&&y<.34)));
 assert.ok(m.some(f=>f.slice(0,3).some(([x,y])=>Math.abs(x)<.015&&y>.44)));
 const screen=a.filter(f=>f[5]===1.69);
 assert.ok(screen.length>12&&screen.every(f=>f.slice(0,3).every(([,y])=>y<.445)));
});

test('the dash skin stays behind the readable Echo display',()=>{
 const a=[];drawFlightPod({tri:(...f)=>a.push(f)},{id:'aero-1',x:0,y:0,z:0,yaw:0,detail:true,phase:'flight',charge:71});
 // In the central panel band, housing must stay behind the display plane.
 const plane=y=>-.827-((y-.234)/.63-.015)*.52;
 const bad=a.filter(f=>[47,50,52].includes(f[5])).flatMap(f=>f.slice(0,3)).filter(([x,y,z])=>
   Math.abs(x)<=.29&&y>=.242&&y<.416&&z>-.99&&z<-.76&&z>plane(y)+.010);
 assert.equal(bad.length,0);
});

test('the passenger dash lights are recessed within the cabin and stay fixed with either side open',()=>{
 const mesh=(id,open,detail=true)=>{
  const faces=[];drawFlightPod({tri:(...f)=>faces.push(f)},{id,x:0,y:0,z:0,yaw:0,detail,dock:{open},phase:'pickup',charge:82});return faces;
 };
 const shell=f=>f[5]===47&&f.slice(0,3).every(([x,y,z])=>Math.abs(x)<=.6&&y<.09&&z<-.86&&z> -1.03);
 const leds=f=>[1.74,1.59,1.58].includes(f[5])&&f.slice(0,3).every(([x,y,z])=>Math.abs(x)<.68&&y<.24&&z<-.66&&z>-.96);
 for(const id of ['aero-1','aero-2','aero-3']){
  const closed=mesh(id,0),open=mesh(id,1);
  const panel=closed.filter(leds);
  for(const mat of [1.74,1.59,1.58])assert.ok(panel.some(f=>f[5]===mat));
  assert.ok(closed.filter(shell).some(f=>f.slice(0,3).some(([,y])=>y<-.064)));
  assert.deepEqual(panel,open.filter(leds));
  assert.equal(mesh(id,1,false).filter(leds).length,0);
 }
});

test('each sculpted armrest returns into the seat shell and the backrest',()=>{
 const faces=[];drawFlightPod({tri:(...f)=>faces.push(f)},{id:'aero-1',x:0,y:0,z:0,yaw:0,detail:true});
 for(const seat of [-1,1])for(const side of [-1,1]){
  const rel=([x,y,z])=>[(x-seat*PEARL_CABIN_SEAT.spacing)/PEARL_CABIN_SEAT.seatWidth,y,z];
  const arm=faces.filter(f=>[50,51,52].includes(f[5])&&f.slice(0,3).map(rel).every(([x,y,z])=>x*side>.175&&x*side<.39&&y>.142&&y<.43&&z>-.22&&z<.329));
  const verts=arm.flatMap(f=>f.slice(0,3).map(rel));
  const start=verts.filter(([x,y,z])=>x*side<.216&&y<.182&&Math.abs(z-.069)<.005);
  const end=verts.filter(([x,y,z])=>x*side<.230&&z>.319&&y>.326&&y<.37);
  assert.ok(start.length&&end.length);
  // Follow shared vertices through the curved piece, not merely its endpoints.
  const found=new Set(start.map(v=>v.join(',')));
  for(let n=0;n<15;n++)for(const f of arm){const keys=f.slice(0,3).map(rel).map(v=>v.join(','));if(keys.some(p=>found.has(p)))for(const p of keys)found.add(p);}
  assert.ok(end.some(p=>found.has(p.join(','))));
  assert.ok(verts.some(([x,y,z])=>x*side>.355&&y>.376&&z>.060&&z<.075));
 }
});

test('the door liner returns and curved pull feet travel together on all four panels',()=>{
 const mesh=open=>{const a=[];drawFlightPod({tri:(...f)=>a.push(f)},{id:'aero-2',x:0,y:0,z:0,yaw:0,detail:true,dock:{open}});return a;};
 const a=mesh(0),b=mesh(1);
 for(const side of [-1,1])for(const [z,end] of [[-.51,-1],[.19,1]]){
  const liner=a.flatMap((f,i)=>f[5]===49&&f.slice(0,3).every(([x,y,Z])=>x*side>.75&&Math.abs(z-Z)<.00001&&y<.36)?[i]:[]);
  const feet=a.flatMap((f,i)=>f[5]===52&&f.slice(0,3).every(([x,y,Z])=>x*side>.84&&y>.300&&y<.325&&Z>z+.05&&Z<z+.35)?[i]:[]);
  assert.ok(liner.length>=2&&feet.length>=4);
  for(const i of [...liner,...feet]){
   const [x,y,Z]=a[i][0],[r,s,t]=b[i][0];
   assert.ok(Math.abs((r-x)*side-.202)<1e-9&&Math.abs(s-y)<1e-9&&Math.abs(t-Z-end*.69)<1e-9);
  }
 }
});

test('boarding and alighting use the same two supported paths and finish on the correct seat',async()=>{
 const {pearlEntryPose,pearlPassengerMount,PEARL_ENTRY_SECONDS}=await import('../public/air-mobility.js');
 for(const yaw of [0,.9,Math.PI])for(const side of [-1,1]){
  const cab={x:4,z:7,y:1.5,yaw},fit=pearlPassengerMount(1,side);
  for(const t of [0,.78,1,1.5,1.76,2.25,2.76,3.2,PEARL_ENTRY_SECONDS]){
   const entering=pearlEntryPose(cab,side,t),leaving=pearlEntryPose(cab,side,PEARL_ENTRY_SECONDS-t,{exiting:true});
   for(const k of ['x','z','floor','deck','seat','offset'])assert.ok(Math.abs(entering[k]-leaving[k])<1e-9,k);
   if(t>=.78&&t<=1.76){
    assert.ok(Math.abs(entering.floor-(cab.y+entering.deck))<=.041);
    assert.equal(entering.moving,false);
   }
  }
  const seated=pearlEntryPose(cab,side,PEARL_ENTRY_SECONDS);
  const relX=(seated.x-cab.x)*Math.cos(yaw)+(seated.z-cab.z)*Math.sin(yaw);
  assert.ok(Math.abs(relX-fit.x)<1e-9);
  assert.ok(Math.abs(seated.offset-cab.y-fit.offset)<1e-9);
  assert.equal(seated.seat,1);assert.ok(seated.done);
  const street=pearlEntryPose(cab,side,PEARL_ENTRY_SECONDS,{exiting:true});
  assert.equal(street.floor,0);assert.equal(street.seat,0);
 }
});

test('street NPC boarding starts at the real sill, holds the passenger, and charges only after the animation',async()=>{
 const {pearlEntryPose,PEARL_ENTRY_SECONDS,taxiApproachSide}=await import('../public/air-mobility.js');
 const ride={id:'trip1',owner:'oscar',phase:'waiting',from:'south'};
 const v={id:'aero-1',rideId:ride.id,x:0,y:1.5,z:0,yaw:0,dock:{ready:false,balcony:false}};
 const npc={id:'oscar',x:-1.4,z:-.1,held:false,route:[],walking:false};
 const follow=new Map(),transfers=new Map(),seats=new Map();
 let charged=0,aboard=false;
 const hooks={life:{get:()=>npc},airStop:()=>({x:0,z:0}),airNpcFollow:follow,airFleet:[v],
  airMobility:{riderVehicle:()=>aboard?v:null,boardingFundsAvailable:()=>true,board:()=>{
   assert.equal(transfers.get(npc.id)?.time,PEARL_ENTRY_SECONDS);charged++;aboard=true;return{ok:true};
  }},reducedMotion:false,taxiApproachSide,pearlEntryPose,PEARL_ENTRY_SECONDS,
  streetPositionSafe:()=>true,airNpcTransfers:transfers,airSeatSides:seats,makeRoute:(_,target)=>[target]};
 const fn=new Function(...Object.keys(hooks),source.slice(source.indexOf('function airResidentTripIssue('),source.indexOf('function workFlightEligible('))+';return holdOrGuideNpc;')(...Object.values(hooks));
 fn(ride);assert.equal(charged,0);assert.equal(transfers.size,0);
 v.dock.ready=true;fn(ride);
 assert.ok(npc.walking&&!npc.held);assert.ok(npc.route.length>0);
 Object.assign(npc,npc.route[0],{route:[],walking:false});fn(ride);
 assert.equal(npc.held,true);assert.equal(transfers.get(npc.id).time,0);assert.equal(charged,0);
 transfers.get(npc.id).time=PEARL_ENTRY_SECONDS-.01;fn(ride);assert.equal(charged,0);
 transfers.get(npc.id).time=PEARL_ENTRY_SECONDS;fn(ride);assert.equal(charged,1);
 assert.equal(seats.get(npc.id),-1);assert.equal(transfers.size,0);
 fn(ride);assert.equal(charged,1);
});

test('street alighting holds the ride until the animated feet reach the exact vehicle-side exit',async()=>{
 const {pearlEntryPose,PEARL_ENTRY_SECONDS}=await import('../public/air-mobility.js');
 const v={id:'aero-1',rideId:'drop1',x:3,y:1.5,z:5,yaw:1.19};
 const pad={kind:'street',x:3,z:5,height:0,yaw:0},ride={id:'drop1',owner:'oscar'};
 const transfers=new Map(),seats=new Map([['oscar',1]]),released=[];
 const hooks={airFleet:[v],life:{get:()=>({id:'oscar'})},reducedMotion:false,airSeatSides:seats,pearlEntryPose,
  streetPositionSafe:()=>true,airNpcTransfers:transfers,PEARL_ENTRY_SECONDS,releaseNpcRide:(...a)=>released.push(a)};
 const fn=new Function(...Object.keys(hooks),source.slice(source.indexOf('function completeStreetTaxiNpcDrop('),source.indexOf('function tickAirMobility('))+';return completeStreetTaxiNpcDrop;')(...Object.values(hooks));
 assert.equal(fn(ride,pad),false);assert.equal(transfers.get('oscar').exiting,true);
 transfers.get('oscar').time=PEARL_ENTRY_SECONDS-.01;assert.equal(fn(ride,pad),false);
 assert.deepEqual(released,[]);
 transfers.get('oscar').time=PEARL_ENTRY_SECONDS;assert.equal(fn(ride,pad),true);
 const off=pearlEntryPose(v,1,PEARL_ENTRY_SECONDS,{exiting:true});
 assert.deepEqual(released,[['oscar',{...pad,x:off.x,z:off.z}]]);
});

test('an NPC whose taxi fare is refused at the end of the animation goes back to walking without looping',async()=>{
 const {createAirMobility,pearlEntryPose,PEARL_ENTRY_SECONDS,taxiApproachSide,NPC_AIR_WALLET_RESERVE}=await import('../public/air-mobility.js');
 for(const scenario of ['paid','short-before','short-during']){
  const admitted=scenario==='paid', shortBefore=scenario==='short-before';
  let credits=40,debits=0,attempts=0,animations=0,releases=0;
  const events=[];
  const air=createAirMobility({residents:['aisha'],balance:()=>credits,rideFareBalance:()=>Math.max(0,credits-NPC_AIR_WALLET_RESERVE),
   charge:(_,fare)=>{if(credits-fare<NPC_AIR_WALLET_RESERVE)return false;credits-=fare;debits++;return true;},
   onEvent:e=>events.push(e)});
  const {ride}=air.reserve({owner:'aisha',from:'south',to:'cafe',requestId:'board-loop-test',planKey:'meal'});
  for(let t=0;t<160&&!air.displayFleet().some(v=>v.rideId===ride.id&&v.dock?.ready);t++)air.advance({seconds:.25});
  const vehicle=air.displayFleet().find(v=>v.rideId===ride.id);assert.ok(vehicle?.dock?.ready);
  if(shortBefore)credits=ride.price+NPC_AIR_WALLET_RESERVE-1;
  const start=pearlEntryPose(vehicle,-1,0),npc={id:'aisha',plan:{key:'meal',place:'cafe'},x:start.x,z:start.z,held:false,walking:false,route:[]};
  const follow=new Map([[npc.id,{side:-1}]]),transfers=new Map(),seats=new Map();
  const hooks={life:{get:()=>npc,minute:720},serviceCatalog:{},cityVenueOpenAt:()=>true,airStop:air.stop,airFleet:[vehicle],airNpcFollow:follow,airNpcTransfers:transfers,airSeatSides:seats,
   airMobility:{riderVehicle:air.riderVehicle,boardingFundsAvailable:air.boardingFundsAvailable,board(...args){attempts++;return air.board(...args);},cancel:air.cancel},
   releaseNpcRide:()=>{releases++;transfers.delete(npc.id);follow.delete(npc.id);npc.held=false;npc.walking=true;},reducedMotion:false,
   taxiApproachSide,pearlEntryPose,PEARL_ENTRY_SECONDS,streetPositionSafe:()=>true,makeRoute:(_,p)=>[p]};
  const fn=new Function(...Object.keys(hooks),source.slice(source.indexOf('function airResidentTripIssue('),source.indexOf('function workFlightEligible('))+';return holdOrGuideNpc;')(...Object.values(hooks));
  for(let i=0;i<140&&air.active(npc.id)?.phase==='waiting';i++){
   const was=transfers.has(npc.id);
   for(const t of transfers.values())t.time=Math.min(PEARL_ENTRY_SECONDS,t.time+.25);
   fn(air.active(npc.id));
   if(!was&&transfers.has(npc.id)){
    animations++;
    if(scenario==='short-during')credits=ride.price+NPC_AIR_WALLET_RESERVE-1;
   }
   air.advance({seconds:.25});
  }
  assert.equal(animations,shortBefore?0:1);assert.equal(attempts,shortBefore?0:1);
  assert.equal(debits,admitted?1:0);assert.equal(releases,admitted?0:1);
  assert.equal(air.list(npc.id).at(-1).phase,admitted?'aboard':'cancelled');
  assert.equal(events.filter(x=>x.type==='board').length,admitted?1:0);
  if(!admitted){assert.equal(npc.held,false);assert.equal(npc.walking,true);}
 }
});

test('a dispatched delivery does not take another taxi for the same plan and destination after an emergency drop',async()=>{
 const {createAirMobility}=await import('../public/air-mobility.js');
 const air=createAirMobility({residents:['miko'],authorizeWork:()=>true,cargoReady:()=>true});
 air.registerCargo();
 const to={id:'venue:cantine',label:'Cantine',x:2,z:-55,yaw:0,height:0,kind:'street',venueId:'cantine'};
 assert.equal(air.registerStop(to),to.id);
 const plan={key:'1:cantine-delivery',kind:'work',place:'cantine',foodDuty:'deliver'};
 const n={id:'miko',held:false,walking:true,destination:to,plan,credits:40,energy:80,x:0,z:0,profile:{index:1}};
 let dispatches=0;
 const hooks={airMobility:air,npcs:[n],gardenTrolley:{owns:()=>false},equipment:{view:()=>({phase:'granted',grant:{at:600}})},cantineLoadOf:()=>({kind:'staples'}),cargoPrototype:{ready:()=>true},airNpcRetryDelay:4.5,airStandForNpc:()=>air.stop('south'),npcAirDestination:()=>to,airRoofGuests:new Map(),life:{minute:600,paused:false},serviceCatalog:{},cityVenueOpenAt:()=>true,cityDirector:{report:()=>null},chooseAirTravel:()=>({mode:'walk',reason:'work_delivery'}),CARGO_ID:'cargo-1',workFlightEligible:()=>true,holdOrGuideNpc:()=>{dispatches++;}};
 const dispatch=new Function(...Object.keys(hooks),'let airNextNpc=0,airNpcCursor=0;'+source.slice(source.indexOf('function considerNpcAir('),source.indexOf('function completeStreetTaxiNpcDrop('))+';return considerNpcAir;')(...Object.values(hooks));
 dispatch();const first=air.active('miko');assert.ok(first?.work);
 for(let i=0;i<160&&air.active('miko')?.phase!=='waiting';i++)air.advance({seconds:.5});
 assert.equal(air.board('miko',first.id,{near:true}).ok,true);
 assert.equal(air.fault(first.id,{padClear:(pad)=>pad.id==='south'}),true);
 for(let i=0;i<160&&air.active('miko');i++)air.advance({seconds:.5});
 assert.equal(air.list('miko').at(-1).phase,'completed');
 assert.equal(air.list('miko').at(-1).emergency,true);
 n.walking=true;
 for(let i=0;i<30;i++){air.advance({seconds:1});dispatch();}
 assert.equal(dispatches,1);
 assert.equal(air.list('miko').length,1);
 assert.equal(n.walking,true);
 n.plan={...plan,key:'1:fresh-delivery'};
 dispatch();air.advance({seconds:1});dispatch();air.advance({seconds:1});dispatch();
 assert.equal(dispatches,2,'a new delivery plan can still use the fleet');
});

test('blocked taxi doors do not let a resident skip the threshold, with or without entry animation',async()=>{
 const {createAirMobility,pearlEntryPose,PEARL_ENTRY_SECONDS,taxiApproachSide}=await import('../public/air-mobility.js');
 for(const scenario of ['both-blocked','blocked-mid-entry','blocked-reduced','alternate']){
  let debits=0, releases=0;
  const air=createAirMobility({residents:['oscar'],balance:()=>80,charge:()=>{debits++;return true;}});
  const {ride}=air.reserve({owner:'oscar',from:'south',to:'cafe',requestId:'threshold-test',planKey:'shift'});
  for(let i=0;i<160&&!air.displayFleet().some(v=>v.rideId===ride.id&&v.dock?.ready);i++)air.advance({seconds:.25});
  const v=air.displayFleet().find(v=>v.rideId===ride.id);
  assert.ok(v.dock.ready);
  const a=pearlEntryPose(v,-1,0),b=pearlEntryPose(v,1,0);
  const npc={id:'oscar',plan:{key:'shift',place:'cafe'},x:v.x,z:v.z,held:false,walking:false,route:[]};
  const follow=new Map([[npc.id,{side:-1}]]),transfers=new Map(),seats=new Map();
  let safe=scenario==='alternate'?new Set([1]):new Set();
  const hooks={life:{get:()=>npc,minute:720},serviceCatalog:{},cityVenueOpenAt:()=>true,airStop:air.stop,airFleet:[v],airNpcFollow:follow,airNpcTransfers:transfers,airSeatSides:seats,
   airMobility:air,releaseNpcRide:()=>{releases++;transfers.delete(npc.id);follow.delete(npc.id);npc.held=false;npc.walking=true;},
   reducedMotion:scenario==='blocked-reduced',taxiApproachSide,pearlEntryPose,PEARL_ENTRY_SECONDS,
   streetPositionSafe:(x,z)=>safe.has(Math.hypot(x-a.x,z-a.z)<.001?-1:Math.hypot(x-b.x,z-b.z)<.001?1:0),makeRoute:(_,p)=>[p]};
  const run=new Function(...Object.keys(hooks),source.slice(source.indexOf('function airResidentTripIssue('),source.indexOf('function workFlightEligible('))+';return holdOrGuideNpc;')(...Object.values(hooks));
  if(scenario==='blocked-mid-entry'){
   safe=new Set([-1,1]);
   Object.assign(npc,{x:a.x,z:a.z});
   run(air.active(npc.id));assert.equal(transfers.get(npc.id).side,-1);
   transfers.get(npc.id).time=PEARL_ENTRY_SECONDS;
   safe=new Set([1]); // The animation began on the now-blocked side.
  }
  run(air.active(npc.id));
  if(scenario==='alternate'){
   assert.equal(npc.route[0].side,1);
   Object.assign(npc,{x:b.x,z:b.z,route:[],walking:false});
   run(air.active(npc.id));assert.equal(transfers.get(npc.id).side,1);
   transfers.get(npc.id).time=PEARL_ENTRY_SECONDS;run(air.active(npc.id));
   assert.equal(air.active(npc.id).phase,'aboard');assert.equal(debits,1);assert.equal(seats.get(npc.id),1);
  }else{
   assert.equal(air.active(npc.id),null);assert.equal(air.list(npc.id).at(-1).reason,'blocked');
   assert.equal(debits,0);assert.equal(releases,1);assert.equal(npc.held,false);assert.equal(npc.walking,true);
   assert.equal(transfers.size,0);
   assert.deepEqual(air.choice(npc.id),{mode:'walk',reason:'blocked',key:'shift',time:air.time});
   npc.plan={key:'shift',kind:'work',foodDuty:'deliver'};npc.destination=air.stop('cafe');
   const env={airMobility:air,npcs:[npc],gardenTrolley:{owns:()=>false},equipment:{view:()=>({phase:'granted'})},
    airStandForNpc:()=>assert.fail('same shift must not request another taxi after a blocked entrance')};
   const dispatch=new Function(...Object.keys(env),'let airNextNpc=0,airNpcCursor=0;'+source.slice(source.indexOf('function considerNpcAir('),source.indexOf('function completeStreetTaxiNpcDrop('))+';return considerNpcAir;')(...Object.values(env));
   for(let i=0;i<7;i++){air.advance({seconds:2});dispatch();}
   assert.equal(air.list(npc.id).length,1);
  }
 }
});

test('a courier denied boarding resumes on foot for the same plan even after a reload and a delivery vehicle grant',()=>{
 let credits=80,charges=0;
 const config={residents:['miko'],balance:()=>credits,rideFareBalance:()=>credits,authorizeWork:()=>true,cargoReady:()=>true,charge:()=>{charges++;return true;}};
 const attempted=createAirMobility(config);
 const to={id:'venue:cantine',label:'Cantine',x:2,z:-55,yaw:0,height:0,kind:'street',venueId:'cantine'};
 attempted.registerStop(to);
 const plan={key:'same-delivery',kind:'work',place:'cantine',foodDuty:'deliver'};
 const first=attempted.reserve({owner:'miko',from:'south',to:to.id,requestId:'personal-try',planKey:plan.key});
 assert.equal(first.ok,true);
 for(let i=0;i<180&&attempted.active('miko')?.phase!=='waiting';i++)attempted.advance({seconds:.25});
 assert.equal(attempted.active('miko')?.phase,'waiting');
 credits=0;
 assert.equal(attempted.board('miko',first.ride.id,{near:true}).reason,'funds');
 assert.equal(charges,0);
 assert.equal(attempted.cancel('miko',first.ride.id,'funds').ok,true);
 credits=80;
 const air=createAirMobility({...config,saved:attempted.snapshot()});
 air.registerCargo();
 const n={id:'miko',held:false,walking:true,destination:to,plan,credits:80,energy:80,x:0,z:0,profile:{index:1}};
 let dispatches=0;
 const hooks={airMobility:air,npcs:[n],gardenTrolley:{owns:()=>false},equipment:{view:()=>({phase:'granted',grant:{at:600}})},cantineLoadOf:()=>({kind:'staples'}),cargoPrototype:{ready:()=>true},airNpcRetryDelay:4.5,airStandForNpc:()=>air.stop('south'),npcAirDestination:()=>to,airRoofGuests:new Map(),life:{minute:600,paused:false},serviceCatalog:{},cityVenueOpenAt:()=>true,cityDirector:{report:()=>null},chooseAirTravel:()=>({mode:'walk',reason:'save'}),CARGO_ID:'cargo-1',workFlightEligible:()=>true,holdOrGuideNpc:()=>{dispatches++;}};
 const dispatch=new Function(...Object.keys(hooks),'let airNextNpc=0,airNpcCursor=0;'+source.slice(source.indexOf('function considerNpcAir('),source.indexOf('function completeStreetTaxiNpcDrop('))+';return considerNpcAir;')(...Object.values(hooks));
 for(let i=0;i<12;i++){air.advance({seconds:1});dispatch();}
 assert.equal(dispatches,0);
 assert.equal(air.list('miko').length,1);
 assert.equal(air.choice('miko')?.reason,'save');
 n.plan={...plan,key:'next-delivery'};
 air.advance({seconds:1});dispatch();air.advance({seconds:1});dispatch();
 assert.equal(dispatches,1);
 assert.equal(air.active('miko')?.work,true);
});
