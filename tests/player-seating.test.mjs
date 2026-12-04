import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlayerSeating,interiorPlayerSeats,seatingPathClear,sweptSeatCollision,PLAYER_RADIUS,STANDING_EYE_HEIGHT} from '../public/player-seating.js';
import {createStreetSpaces} from '../public/street-spaces.js';
import {buildInteriorCatalog,createInteriorRoom} from '../interiors.mjs';
import {characters} from '../characters.mjs';
import {PLACES} from '../simulation.mjs';
const clone=x=>JSON.parse(JSON.stringify(x));
function fixture(){
 const player={x:0,z:1.1,yaw:0,pitch:.12},seat={id:'bench',stationId:'station',label:'Banc',x:0,z:0,yaw:Math.PI,eyeHeight:.98,approach:{x:0,z:1.1},exit:{x:0,z:1.1},colliderId:'bench-solid'};
 const context={key:'park',seats:[seat],colliders:[{id:'bench-solid',x:0,z:0,w:1.6,d:.55}],actors:[],width:12,depth:12,authorized:true};
 return {player,seat,context,seating:createPlayerSeating({player,getContext:()=>context})};
}
test('voluntary bounded seating lowers eyes, preserves look control, and stands safely',()=>{
 const f=fixture(),before=clone(f.player),world=clone(f.context);assert.equal(f.seating.seated,false);assert.equal(f.seating.eyeHeight,STANDING_EYE_HEIGHT);
 assert.equal(f.seating.sit('bench').ok,true);assert.equal(f.seating.seated,true);assert.equal(f.seating.eyeHeight,.98);assert.deepEqual(f.seating.restorePoint,{x:before.x,z:before.z});assert.ok(Math.hypot(before.x-f.player.x,before.z-f.player.z)<=1.6);assert.equal(f.player.pitch,before.pitch);
 f.player.yaw=.75;assert.equal(f.seating.sit('bench').code,'seated');assert.equal(f.player.yaw,.75);assert.equal(f.seating.standUp().ok,true);assert.deepEqual({x:f.player.x,z:f.player.z},{x:before.x,z:before.z});assert.equal(f.player.yaw,.75);assert.equal(f.seating.eyeHeight,STANDING_EYE_HEIGHT);assert.deepEqual(f.context,world);
 assert.deepEqual(f.seating.standUp(),{ok:true,changed:false});
});
test('remote, rear-side, unsupported and unauthorized seat selections cannot teleport',()=>{
 for(const change of [f=>f.player.z=6,f=>f.player.z=-1.1,f=>f.context.colliders=[],f=>f.context.authorized=false]){const f=fixture();change(f);const before=clone(f.player);assert.equal(f.seating.sit('bench').ok,false);assert.deepEqual(f.player,before);assert.equal(f.seating.seated,false);}
 const f=fixture();assert.equal(f.seating.sit('forged-id').ok,false);f.player.x=NaN;assert.equal(f.seating.sit('bench').ok,false);
});
test('support collider exception cannot cross another furniture, a thin wall, or a body',()=>{
 for(const blocker of [{id:'wall',x:0,z:.7,w:2,d:.01},{id:'table',x:.33,z:.55,w:.05,d:.05}]){const f=fixture();f.context.colliders.push(blocker);assert.equal(f.seating.sit('bench').code,'blocked');assert.equal(f.player.z,1.1);}
 const f=fixture();f.context.actors=[{id:'passing',x:.1,z:.7}];assert.equal(f.seating.sit('bench').ok,false);
 assert.equal(PLAYER_RADIUS,.32);assert.equal(sweptSeatCollision({x:0,z:0},{x:2,z:0},{x:1,z:.31,w:.01,d:.01}),true);
});
test('active, arriving, settling and leaving station reservations all exclude player seating',()=>{
 for(const phase of ['active','arriving','moving','settling','leaving']){const f=fixture();f.context.actors=[{id:'npc',activityStationId:'station',motionPhase:phase,x:4,z:4}];const actor=clone(f.context.actors);assert.equal(f.seating.sit('bench').code,'occupied');assert.deepEqual(f.context.actors,actor);}
 const f=fixture();f.context.actors=[{id:'npc',x:0,z:0}];assert.equal(f.seating.sit('bench').code,'occupied');
});
test('blocked exit holds seated posture and never pushes people or crosses a wall',()=>{
 const f=fixture();assert.equal(f.seating.sit('bench').ok,true);f.context.actors=[{id:'npc',x:0,z:1.1}];const occupied=clone(f.context.actors),seated=clone(f.player);
 for(let i=0;i<5;i++){assert.equal(f.seating.standUp().code,'blocked-exit');assert.deepEqual(f.player,seated);}assert.deepEqual(f.context.actors,occupied);
 f.context.actors=[];f.context.colliders.push({id:'wall',x:0,z:.65,w:3,d:.05});assert.equal(f.seating.standUp().ok,false);f.context.colliders.pop();assert.equal(f.seating.standUp().ok,true);
});
test('scene reset and detached state cannot carry seating, mutate a seat, or restore old coordinates',()=>{
 const f=fixture();f.seating.sit('bench');const state=f.seating.state;state.seat.x=50;state.returnPoint.x=50;assert.equal(f.seating.state.seat.x,0);assert.equal(f.seating.restorePoint.x,0);
 f.context.key='room:other';Object.assign(f.player,{x:4,z:3});assert.equal(f.seating.standUp().ok,true);assert.equal(f.seating.seated,false);assert.deepEqual({x:f.player.x,z:f.player.z},{x:4,z:3});assert.equal(f.seating.eyeHeight,1.68);
 const newController=createPlayerSeating({player:f.player,getContext:()=>f.context,saved:state});assert.equal(newController.seated,false);
});
test('four real park seats have short clear approaches, solid supports and safe return points',()=>{
 const spaces=createStreetSpaces();assert.equal(spaces.seats.length,4);
 for(const seat of spaces.seats){const player={...seat.approach,yaw:0,pitch:0},context={key:'street',seats:spaces.seats,colliders:spaces.colliders,actors:[]},seating=createPlayerSeating({player,getContext:()=>context});
  assert.equal(seatingPathClear(context,seat),false,seat.id+' stays solid while walking');assert.equal(seating.sit(seat.id).ok,true,seat.id);assert.equal(seating.standUp().ok,true);assert.deepEqual({x:player.x,z:player.z},seat.approach);
 }
});
test('selected interior seats are geometrically safe at radius .32 and do not enable bedrooms',()=>{
 const buildings=[];for(const side of[-1,1])for(let z=22;z>-110;z-=18){if(z===-32)continue;for(const[x,w,d,h]of[[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});}buildings.push({x:0,z:-115,w:16,d:13,h:64});const catalog=buildInteriorCatalog(buildings,characters,PLACES);
 let total=0;for(const venueId of['cafe','cantine','bibliotheque','bar']){const room=createInteriorRoom(catalog.buildings.find(b=>b.id===catalog.venueBuilding[venueId]),{type:'venue',venueId},characters),seats=interiorPlayerSeats(room);assert.ok(seats.length>0);for(const seat of seats){const player={...seat.approach},ctx={key:room.id,seats,colliders:room.colliders,width:room.width,depth:room.depth,actors:[]},seating=createPlayerSeating({player,getContext:()=>ctx});assert.equal(seating.sit(seat.id).ok,true,venueId+' '+seat.id);assert.equal(seating.standUp().ok,true);total++;}}
 assert.equal(total,33);assert.deepEqual(interiorPlayerSeats({venueId:'apartment',activityStations:[{seatHeight:.5}]}),[]);
});
test('comfortable .75 m approach tolerance retains every swept collision and 1.6 m docking limit',()=>{
 const parks=createStreetSpaces();let accepted=0,rejected=0;
 for(const seat of parks.seats)for(let ix=-7;ix<=7;ix++)for(let iz=-7;iz<=7;iz++){
  const player={x:seat.approach.x+ix*.1,z:seat.approach.z+iz*.1,yaw:0},before={...player},context={key:'street',seats:parks.seats,colliders:parks.colliders,actors:[]},seating=createPlayerSeating({player,getContext:()=>context}),result=seating.sit(seat.id);
  if(result.ok){accepted++;assert.ok(Math.hypot(before.x-seat.x,before.z-seat.z)<=1.6);assert.ok(Math.hypot(before.x-seat.approach.x,before.z-seat.approach.z)<=.75);assert.equal(seatingPathClear(context,before),true);assert.equal(seatingPathClear(context,before,seat,seat.colliderId),true);assert.equal(seating.standUp().ok,true);assert.deepEqual({x:player.x,z:player.z},{x:before.x,z:before.z});}
  else{rejected++;assert.deepEqual(player,before);}
 }
 assert.ok(accepted>250);assert.ok(rejected>100);
 const f=fixture();f.player.x=.65;assert.equal(f.seating.sit('bench').ok,true,'does not require aiming at the exact approach center');
});
