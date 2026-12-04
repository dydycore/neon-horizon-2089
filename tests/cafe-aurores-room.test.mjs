import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CAFE_AURORES_LAYOUT,createCafeAuroresRoom} from '../cafe-aurores-room.mjs';
import {createInteriorRoom,layoutInteriorResidents} from '../interiors.mjs';
import {roomPaths} from '../public/room-layout.js';
import {cafeWcDoorColliders} from '../public/cafe-aurores-details.js';
import {createPlayerSeating,interiorPlayerSeats,sweptSeatCollision} from '../public/player-seating.js';
import {isSceneActionAvailable} from '../public/scene-focus.js';
import {LOCATIONS} from '../campaign.mjs';
import {NARRATIVE_POINTS} from '../narrative-world.mjs';

const html=readFileSync(new URL('../public/visite-cafe.html',import.meta.url),'utf8');
const source=JSON.parse(html.match(/<script\s+id="scene"[^>]*>([\s\S]*?)<\/script>/)[1]).room;
const building={id:'building-cafe',label:'Aurores',floorCount:4,venueIds:['cafe'],storefronts:[{venueId:'cafe'}]};
const make=(options={})=>createInteriorRoom(building,{type:'venue',venueId:'cafe'},[],options);
const capture=(r,method='draw')=>{
 const calls=[],api=Object.fromEntries(['box','cylinder','sphere'].map(kind=>[kind,(...args)=>calls.push([kind,...args])]));
 r[method](api);return calls;
};
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

test('main café uses the exact authored collision room and preserves its persistent address',()=>{
 const r=make();
 assert.equal(r.id,'building-cafe:venue:cafe');assert.equal(r.venueId,'cafe');assert.equal(r.type,'venue');
 assert.equal(r.authoredScene,'cafe-aurores');assert.equal(r.cafeChairPolicy,'fixed-authored');
 assert.deepEqual(CAFE_AURORES_LAYOUT,source);assert.deepEqual(r.authoredRoom,source);
 assert.deepEqual([r.width,r.depth],[12,14]);assert.deepEqual(r.spawn,source.spawn);
 assert.deepEqual(r.exit,{x:0,z:5});assert.deepEqual(r.entrance,source.entrance);assert.deepEqual(r.wc,source.wc);
 assert.deepEqual(r.colliders,source.colliders.map(([x,z,w,d])=>({x,z,w,d})));
 assert.equal(r.colliders.length,29);assert.ok(Object.isFrozen(CAFE_AURORES_LAYOUT.wc.controls));
 r.colliders[0].x=100;assert.notEqual(make().colliders[0].x,100,'one room cannot mutate the shared authored layout');
 assert.equal(make().hotspots.find(h=>h.id==='exit').kind,'exit');
 const upstairs=createCafeAuroresRoom({...building,storefronts:[]},{floor:2});
 assert.deepEqual(upstairs.hotspots.find(h=>h.id==='exit').selection,{type:'landing',floor:2});
});

test('all ten genuine authored chairs support one seated body and face their own actual table',()=>{
 const r=make(),chairs=r.activityStations.filter(s=>s.seatHeight),seats=interiorPlayerSeats(r),reachable=roomPaths(r,[],.32);
 assert.equal(chairs.length,10);assert.equal(seats.length,10);
 assert.deepEqual(chairs.map(s=>[s.x,s.z]),source.benches);
 assert.equal(new Set(chairs.map(s=>s.supportCollider)).size,10);
 for(const station of chairs){
  const support=r.colliders[station.supportCollider];
  assert.deepEqual(support,{x:station.x,z:station.z,w:.82,d:.84});
  assert.equal(station.seatHeight,.565);assert.equal(station.movable,false);
  assert.equal(r.colliders.some((c,i)=>i!==station.supportCollider&&sweptSeatCollision(station,station,c)),false);
  assert.ok(station.approach.some(reachable));
  const dx=station.tableAnchor.x-station.x,dz=station.tableAnchor.z-station.z;
  assert.ok((dx*Math.sin(station.heading)+dz*Math.cos(station.heading))/Math.hypot(dx,dz)>.999);
 }
 for(const seat of seats){
  assert.ok(reachable(seat.approach));assert.notEqual(seat.movable,true);
  const player={...seat.approach},context={key:r.id,width:r.width,depth:r.depth,colliders:r.colliders,seats,actors:[],authorized:true};
  const controller=createPlayerSeating({player,getContext:()=>context});
  assert.equal(controller.sit(seat.id).ok,true);assert.deepEqual({x:player.x,z:player.z},{x:seat.x,z:seat.z});
  assert.equal(controller.standUp().ok,true);assert.deepEqual({x:player.x,z:player.z},seat.approach);
 }
 assert.deepEqual(make({cafeChairPose:'pulled'}).colliders,r.colliders,'a legacy furniture flag cannot move an invisible baked chair');
 assert.deepEqual(make({cafeChairPose:'pulled'}).activityStations,r.activityStations);
});

test('register, meal and work retain their normal hooks at the real U counter',()=>{
 const r=make(),reachable=roomPaths(r,[],.32),publicPoints=['cafe','food-register','cafe_meal'].map(id=>r.hotspots.find(h=>h.id===id));
 assert.deepEqual(publicPoints.map(h=>h.kind),['venue','activity','meal']);
 for(const h of publicPoints){
  assert.equal(h.z,-.4);assert.ok(reachable(h));assert.equal(h.interactionAnchor.y,1.15);
  assert.ok(sweptSeatCollision(h.interactionAnchor,h.interactionAnchor,r.colliders[20],0));
 }
 const workers=r.activityStations.filter(s=>s.kinds.includes('work'));
 assert.equal(workers.length,2);assert.ok(gap(...workers)>.78);
 for(const s of workers){
  assert.ok(s.x>-1.05&&s.x<1.05&&s.z<-2.32&&s.z>-4.08,'worker is inside the U');
  assert.ok(reachable(s));assert.equal(s.pose,'serve');assert.equal(s.workHeight,1.15);
 }
});

test('WC door is operable from both sides and an open door connects the real basin and toilet to the exit',()=>{
 const r=make(),byId=Object.fromEntries(r.hotspots.map(h=>[h.id,h]));
 const outer=byId['cafe-wc-door'],inner=byId['cafe-wc-door-inside'];
 assert.equal(outer.kind,'cafe-door');assert.equal(inner.kind,'cafe-door');
 for(const [h,p]of [[outer,source.wc.controls[0]],[inner,source.wc.controls[1]]]){
  assert.deepEqual({x:h.x,z:h.z},{x:p.x,z:p.z});assert.deepEqual(h.interactionAnchor,p.anchor);
 }
 const closed=cafeWcDoorColliders(r.wc,0),open=cafeWcDoorColliders(r.wc,1);
 const outsideClosed=roomPaths(r,closed,.32),outsideOpen=roomPaths(r,open,.32);
 assert.ok(outsideClosed(outer));assert.equal(outsideClosed(inner),false);
 for(const id of ['cafe-toilet','cafe-water']){
  assert.equal(outsideClosed(byId[id]),false,`${id}: a closed door is a physical barrier`);
  assert.ok(outsideOpen(byId[id]),`${id}: the actual service is reachable through the open door`);
 }
 const inside={...r,spawn:byId['cafe-toilet']};
 assert.ok(roomPaths(inside,closed,.32)(inner),'a person inside can reopen the closed door');
 assert.equal(roomPaths(inside,closed,.32)(r.exit),false);
 assert.ok(roomPaths(inside,open,.32)(r.exit),'the privacy wall leaves a continuous way out');
 for(const h of r.hotspots)assert.ok(outsideOpen(h),`${h.id}: open-door walkability`);
 assert.ok(r.fixtures.some(f=>f.kind==='hand-basin'&&f.x===3.8&&f.z===-6.55));
 assert.ok(r.fixtures.some(f=>f.kind==='sanitary-pod'&&f.x===4.9&&f.z===-6.35));
 assert.equal(r.fixtures.some(f=>f.kind==='drinking-fountain'),false,'there is no separate invented fountain');
});

test('interaction rays honor the moving WC leaf while both handles remain usable on their own side',()=>{
 const r=make(),water=r.hotspots.find(h=>h.id==='cafe-water');
 // A real clear point just outside the door, looking through its opening
 // toward the basin. Omitting the moving leaf incorrectly permits this ray.
 const outside={x:4.68,z:-3.2,yaw:Math.atan2(water.interactionAnchor.x-4.68,-3.2-water.interactionAnchor.z)};
 assert.equal(isSceneActionAvailable(water,{player:outside,colliders:r.colliders,maxDistance:3.1}),true);
 for(const phase of [0,1]){
  const colliders=[...r.colliders,...cafeWcDoorColliders(r.wc,phase)];
  for(const id of ['cafe-wc-door','cafe-wc-door-inside']){
   const h=r.hotspots.find(h=>h.id===id),player={x:h.x,z:h.z,
    yaw:Math.atan2(h.interactionAnchor.x-h.x,h.z-h.interactionAnchor.z)};
   assert.equal(isSceneActionAvailable(h,{player,colliders,maxDistance:3.1}),true,`${id}, phase ${phase}: reachable handle`);
  }
  assert.equal(isSceneActionAvailable(water,{player:outside,colliders,maxDistance:3.1}),phase===1,
   `phase ${phase}: the interaction has the same door barrier as movement`);
 }
});

test('campaign anchors and optional table refer to accessible authored furniture without replacing story state',()=>{
 const r=make({worldConsequences:{tableMode:'optional_story'}}),reachable=roomPaths(r,[],.32);
 const points=[...LOCATIONS,...NARRATIVE_POINTS].filter(p=>p.venue==='cafe');
 assert.ok(points.length>=3);
 for(const point of points){
  const anchor=r.narrativeAnchors[point.id];assert.ok(anchor,`${point.id}: preserved campaign ID`);
  assert.ok(reachable(anchor),`${point.id}: authored campaign point is reachable`);
 }
 const table=r.narrativeAnchors.shared_table,h=r.hotspots.find(h=>h.id==='consequence-table');
 assert.deepEqual(h.interactionAnchor,table.interactionAnchor);assert.ok(reachable(h));
 assert.deepEqual({x:table.interactionAnchor.x,z:table.interactionAnchor.z},{x:-4.2,z:3.72});
 assert.ok(sweptSeatCollision(table.interactionAnchor,table.interactionAnchor,r.colliders[5],0));
 assert.match(h.description,/aucune histoire n’est exigée/);
});

test('host can compose the consequence overlay exactly once in either render path',()=>{
 const base=make(),quiet=make({worldConsequences:{tableMode:'quiet'}}),story=make({worldConsequences:{tableMode:'optional_story'}});
 assert.deepEqual(capture(base),capture(quiet));assert.deepEqual(capture(base),capture(story),'base fallback never duplicates its independent overlay');
 assert.deepEqual(capture(base,'drawOverlay'),[]);
 assert.equal(capture(quiet,'drawOverlay').length,4);assert.equal(capture(story,'drawOverlay').length,3);
 assert.notDeepEqual(capture(quiet,'drawOverlay'),capture(story,'drawOverlay'));
 for(const r of [quiet,story]){
  assert.deepEqual(r.colliders,base.colliders);assert.deepEqual(r.activityStations,base.activityStations);
  for(const [kind,x,y,z] of capture(r,'drawOverlay')){
   assert.ok(x>-5&&x<-3.4&&z>3.1&&z<4.4&&y>.905,`${kind}: narrative object remains on the authored entry table`);
  }
 }
});

test('small fallback keeps exact furniture positions and finite geometry until the authored mesh is ready',()=>{
 const r=make(),calls=capture(r);assert.ok(calls.length>90&&calls.length<180);
 for(const [kind,...a]of calls){
  const size=kind==='box'?6:5;
  assert.ok(a.slice(0,size).every(Number.isFinite));assert.ok(a.slice(3,size).every(v=>v>0));
 }
 const tops=calls.filter(([kind,x,y,z,radius,height])=>kind==='cylinder'&&Math.abs(y+height/2-.905)<1e-8&&radius>.6);
 assert.equal(tops.length,5);
 for(const t of r.fixtures.filter(f=>f.kind==='cafe-table'))assert.ok(tops.some(([,x,,z,rad])=>x===t.x&&z===t.z&&rad*2===t.width));
 const cushions=calls.filter(([kind,x,y,z,w,h,d])=>kind==='box'&&y===.49&&w===.78&&h===.15&&d===.76);
 assert.deepEqual(cushions.map(([,x,,z])=>[x,z]),source.benches);
 assert.equal(calls.some(([kind,x,y,z,w,h,d])=>kind==='box'&&z===-1.46&&w===4.38&&d===1.08),true);
});

test('room options and resident state stay read-only while capacity remains deterministic',()=>{
 const options={cafeChairPose:'pulled',worldConsequences:{tableMode:'quiet'},objectStates:{repair_lamp:true}},snapshot=structuredClone(options);
 const r=make(options),people=Array.from({length:50},(_,i)=>({id:`resident-${i}`,profile:{index:i},plan:{kind:i%2?'work':'meal',place:'cafe'}})),before=structuredClone(people);
 const scene=layoutInteriorResidents(people,r);
 assert.deepEqual(options,snapshot);assert.deepEqual(people,before);assert.equal(scene.length,50);
 assert.deepEqual(scene,layoutInteriorResidents([...people].reverse(),r).reverse());
 for(let i=0;i<scene.length;i++)for(const other of scene.slice(i+1))assert.ok(gap(scene[i],other)>.78);
 assert.deepEqual(capture(make(options)),capture(r));
});
