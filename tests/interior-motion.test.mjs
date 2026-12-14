import test from 'node:test';
import assert from 'node:assert/strict';
import {createInteriorMotion,INDOOR_WALK_PACE} from '../public/interior-motion.js';
import {createInteriorRoom, layoutInteriorResidents} from '../interiors.mjs';
import {characters} from '../characters.mjs';
import {createLifeSimulation} from '../simulation.mjs';

const venues = ['cafe', 'cantine', 'bibliotheque', 'atelier', 'hopital', 'epicerie', 'ecole'];
const building = {id: 'motion-building', label: 'Test', floorCount: 8, venueIds: venues, apartmentIds: [], venueNames: {}};
const roomFor = id => createInteriorRoom(building, {type: 'venue', venueId: id});
const resident = (id = 'one', kind = 'work', index = 0) => ({id, profile: {index}, height: 1, heading: 0, walking: false, held: false, route: [], plan: {key: kind, kind, place: 'test'}});
const engine = options => createInteriorMotion({layoutResidents: layoutInteriorResidents, ...options});
const d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const blocked = (p, c, radius = .31) => Math.abs(p.x - c.x) < c.w / 2 + radius - 1e-6 && Math.abs(p.z - c.z) < c.d / 2 + radius - 1e-6;
const frozen = obj => { Object.freeze(obj); for (const value of Object.values(obj)) if (value && typeof value === 'object' && !Object.isFrozen(value)) frozen(value); return obj; };

function assertGeometry(scene, room) {
  const stations = new Map(room.activityStations.map(s => [s.id, s]));
  for (let i = 0; i < scene.length; i++) {
    const n = scene[i], support = stations.get(n.activityStationId)?.supportCollider;
    assert.ok(Number.isFinite(n.x) && Number.isFinite(n.z) && Number.isFinite(n.heading));
    assert.ok(Math.abs(n.x) <= room.width / 2 - .31 + 1e-6 && Math.abs(n.z) <= room.depth / 2 - .31 + 1e-6);
    for (const [j, collider] of room.colliders.entries()) {
      // The only permitted overlap is docking on, or rising from, one's own seat.
      if (j !== support) assert.equal(blocked(n, collider), false, `${room.venueId}/${n.id} intersects collider ${j} at ${n.x},${n.z}`);
    }
    for (const other of scene.slice(i + 1)) assert.ok(d(n, other) >= .645 - 1e-5, `${room.venueId}: bodies ${n.id}/${other.id} overlap`);
  }
  const seats = scene.map(n => n.activityStationId).filter(Boolean);
  assert.equal(seats.length, new Set(seats).size, 'each station has a single reservation');
}

test('entering an occupied room puts residents at existing activities without mutating inputs', () => {
  for (const venue of venues) {
    const room = roomFor(venue), residents = Array.from({length: 12}, (_, i) => resident(`person-${i}`, venue === 'cafe' || venue === 'cantine' ? 'meal' : 'work', i));
    const before = structuredClone({residents, colliders: room.colliders, stations: room.activityStations});
    frozen(residents); frozen(room.colliders); frozen(room.activityStations);
    const motion = engine(), scene = motion.update({room, residents, dt: 0});
    const layout = layoutInteriorResidents(residents, room);
    assert.equal(scene.length, layout.length);
    for (const n of scene) {
      const target = layout.find(p => p.id === n.id);
      assert.equal(n.motionPhase, 'active'); assert.equal(n.walking, false);
      assert.equal(d(n, target), 0);
      const waiting=target.plan.kind==='work'&&!target.activityStationId&&room.activityStations.some(s=>!s.communityWorkstation&&!s.greenhouseBay&&s.kinds.includes('work'));
      assert.equal(n.activityPose,waiting?'idle':target.activityPose);
      assert.equal(n.waitingForWorkstation??false,waiting);
      assert.notEqual(n, residents.find(p => p.id === n.id));
    }
    assertGeometry(scene, room);
    assert.deepEqual({residents, colliders: room.colliders, stations: room.activityStations}, before);
    assert.equal(motion.stats.lastSearches, 0);
  }
});

test('all authored activity stations in seven venues have continuous, collision-free arrival and departure paths', () => {
  let checked = 0, detours = 0;
  for (const venue of venues) {
    const original = roomFor(venue);
    for (const station of original.activityStations) {
      const room = {...original, activityStations: [station]}, n = resident(`${venue}-${station.id}`, station.kinds[0]);
      if (!layoutInteriorResidents([n], room)[0]?.activityStationId) continue;
      const motion = engine(); motion.update({room, residents: []});
      let scene = motion.update({room, residents: [n], dt: 0}), previous = scene[0], length = 0, walked = 0;
      assert.ok(previous); assert.equal(d(previous, room.exit), 0); assert.equal(previous.motionPhase, 'arriving');
      for (let tick = 0; tick < 1200 && scene[0]?.motionPhase !== 'active'; tick++) {
        scene = motion.update({room, residents: [n], dt: 1 / 30});
        assert.equal(scene.length, 1); const next = scene[0], delta = d(next, previous);
        assert.ok(delta <= INDOOR_WALK_PACE / 30 + 1e-6, `${venue}: bounded continuous displacement`);
        if (next.walking) {
          walked++; assert.equal(next.activityPose, 'walk'); assert.equal(next.seatHeight, undefined);
          const expected = Math.atan2(next.x - previous.x, next.z - previous.z);
          // A frame may cross a waypoint; heading follows its final segment.
          assert.ok(Math.cos(next.heading - expected) > .4);
        }
        length += delta; assertGeometry(scene, room); previous = next;
      }
      assert.equal(scene[0]?.motionPhase, 'active', `${venue}/${station.id}: reached station`);
      assert.ok(walked > 15); assert.equal(d(scene[0], station), 0); assert.equal(scene[0].heading, station.heading);
      assert.equal(scene[0].activityPose, station.poses?.[n.plan.kind] || station.pose);
      if (length > d(room.exit, station) + .2) detours++;
      const newLife = {...n, walking: true, route: [{x: 10, z: 10}], plan: {kind: 'rest', key: 'home', place: 'home'}};
      let exitPrevious = scene[0], seenLeaving = false;
      for (let tick = 0; tick < 1200 && scene.length; tick++) {
        scene = motion.update({room, residents: [], allResidents: [newLife], dt: 1 / 30});
        if (scene.length) { assert.equal(scene[0].motionPhase, 'leaving'); seenLeaving = true; assertGeometry(scene, room); assert.ok(d(scene[0], exitPrevious) <= INDOOR_WALK_PACE / 30 + 1e-6); exitPrevious = scene[0]; }
      }
      assert.ok(seenLeaving); assert.equal(scene.length, 0, `${venue}/${station.id}: left through entrance`);
      assert.ok(d(exitPrevious, room.exit) < .05, 'not removed before reaching doorway'); checked++;
    }
  }
  assert.ok(checked >= 50, `checked ${checked} actual stations`); assert.ok(detours >= 5, `${detours} furniture detours`);
});

test('a synthetic wall requires a real detour and cannot be crossed even after a large frame delay', () => {
  const room = {id: 'detour', width: 16, depth: 20, exit: {x: 0, z: 8}, colliders: [{x: 0, z: 2, w: 8, d: 1}], activityStations: []};
  const layout = residents => residents.map(n => ({...n, x: 0, z: -5, heading: 0, activityPose: 'read', activityStationId: null, labelHeight: 2.2}));
  const motion = createInteriorMotion({layoutResidents: layout}), n = resident(); motion.update({room, residents: []});
  let scene = motion.update({room, residents: [n]}), maxX = 0, previous = scene[0];
  for (let i = 0; i < 1000 && scene[0].motionPhase !== 'active'; i++) {
    scene = motion.update({room, residents: [n], dt: i === 3 ? 1e9 : .05});
    assert.ok(d(scene[0], previous) <= .305 + 1e-6); assertGeometry(scene, room); previous = scene[0]; maxX = Math.max(maxX, Math.abs(scene[0].x));
  }
  assert.equal(scene[0].motionPhase, 'active'); assert.ok(maxX >= 4.31);
});

test('pause, hidden tab and held conversations freeze position and presentation time, including departures', () => {
  const room = roomFor('cafe'), n = resident('speaker', 'meal'), motion = engine(); motion.update({room, residents: []});
  let scene = motion.update({room, residents: [n], dt: .1});
  for (let i = 0; i < 12; i++) scene = motion.update({room, residents: [n], dt: .1});
  for (const freeze of [{paused: true}, {hidden: true}, {heldIds: [n.id]}, {allResidents: [{...n, held: true}]}]) {
    const before = scene[0];
    for (let i = 0; i < 40; i++) scene = motion.update({room, residents: [n], dt: .2, ...freeze});
    assert.equal(d(before, scene[0]), 0); assert.equal(before.heading, scene[0].heading); assert.equal(before.motionTime, scene[0].motionTime); assert.equal(scene[0].walking, false);
  }
  scene = motion.update({room, residents: [], allResidents: [{...n, held: false}], dt: .1});
  assert.equal(scene[0].motionPhase, 'leaving'); const departing = scene[0];
  for (let i = 0; i < 80; i++) scene = motion.update({room, residents: [], allResidents: [{...n, held: true}], dt: .2});
  assert.equal(scene.length, 1); assert.equal(d(scene[0], departing), 0); assert.equal(scene[0].motionTime, departing.motionTime);
  for (let i = 0; i < 300 && scene.length; i++) scene = motion.update({room, residents: [], allResidents: [n], dt: .1});
  assert.equal(scene.length, 0);
});

test('seat assignments remain stable when residents arrive or leave, and room changes reset presentation', () => {
  const room = roomFor('cantine'), a = resident('a', 'meal', 20), b = resident('b', 'meal', 0), motion = engine();
  let scene = motion.update({room, residents: [a]}); const original = scene[0];
  for (let i = 0; i < 450; i++) { scene = motion.update({room, residents: [b, a], dt: .1}); assertGeometry(scene, room); assert.equal(d(scene.find(n => n.id === 'a'), original), 0); }
  assert.equal(scene.find(n => n.id === 'b')?.motionPhase, 'active');
  const other = roomFor('ecole'); scene = motion.update({room: other, residents: [b], dt: .1});
  assert.equal(scene.length, 1); assert.equal(scene[0].motionPhase, 'active');
  scene = motion.update({room, residents: [a, b], dt: .1}); assert.ok(scene.every(n => n.motionPhase === 'active'));
  assert.deepEqual(motion.update({room: null, residents: [a]}), []); assert.equal(motion.stats.actors, 0);
});

test('refreshing visuals in the same room preserves a trip and repeated canonical plans do not reseat residents', () => {
  const room = roomFor('cafe'), n = resident('continuity', 'meal'), motion = engine();
  motion.update({room, residents: []}); let scene;
  for (let i = 0; i < 25; i++) scene = motion.update({room, residents: [n], dt: .1});
  const before = scene[0], refreshed = {...room, title: 'Fresh visual object state', colliders: room.colliders.map(c => ({...c}))};
  scene = motion.update({room: refreshed, residents: [n], dt: 0});
  assert.equal(d(scene[0], before), 0); assert.equal(scene[0].motionTime, before.motionTime); assert.equal(scene[0].motionPhase, before.motionPhase);
  for (let i = 0; i < 300; i++) scene = motion.update({room: refreshed, residents: [{...n, plan: {...n.plan}}], dt: .1});
  assert.equal(scene[0].motionPhase, 'active'); const seat = scene[0];
  scene = motion.update({room: refreshed, residents: [{...n, plan: {key: 'next-leisure', kind: 'leisure', place: 'cafe'}}], dt: .1});
  assert.equal(d(scene[0], seat), 0); assert.equal(scene[0].activityStationId, seat.activityStationId); assert.equal(scene[0].activityPose, 'sit-drink');
});

test('crowds queue through the doorway, reserve one seat each, and have bounded navigation work', () => {
  const room = roomFor('cantine'), residents = Array.from({length: 30}, (_, i) => resident(`crowd-${i}`, 'meal', i)), motion = engine();
  motion.update({room, residents: []}); let scene = [];
  for (let frame = 0; frame < 1600; frame++) {
    scene = motion.update({room, residents, dt: .1}); assertGeometry(scene, room);
    assert.ok(motion.stats.gridNodes <= 4096); assert.ok(motion.stats.lastSearches <= 2); assert.ok(motion.stats.lastExpanded <= 8192); assert.ok(scene.length <= 64);
  }
  assert.equal(scene.length, residents.length, 'all thirty arrivals entered without stacking at the door');
  assert.ok(scene.filter(n => n.motionPhase === 'active').length >= 24, 'most crowded room occupants reached their activity');
});

test('simultaneous departures leave through an orderly doorway instead of forming a deadlocked ring', () => {
  const room = roomFor('cafe'), residents = Array.from({length: 30}, (_, i) => resident(`depart-${i}`, 'meal', i)), motion = engine();
  let scene = motion.update({room, residents});
  for (let frame = 0; frame < 3000 && scene.length; frame++) {
    scene = motion.update({room, residents: [], allResidents: residents, dt: .1});
    assertGeometry(scene, room); assert.ok(scene.filter(n => n.walking).length <= 1);
    assert.ok(motion.stats.lastSearches <= 2);
  }
  assert.equal(scene.length, 0, 'all thirty residents leave without collisions or forced disappearance');
});

test('unreachable targets stop safely rather than teleport, invalid deltas cannot advance or produce NaN', () => {
  const room = {id: 'blocked', width: 16, depth: 20, exit: {x: 0, z: 8}, colliders: [{x: 0, z: 2, w: 16, d: 1}], activityStations: []};
  const motion = createInteriorMotion({layoutResidents: residents => residents.map(n => ({...n, x: 0, z: -5, heading: 0, activityPose: 'work'}))}), n = resident();
  motion.update({room, residents: []});
  for (const dt of [NaN, Infinity, -1, undefined, .1]) {
    const scene = motion.update({room, residents: [n], dt}); assertGeometry(scene, room); assert.equal(d(scene[0], room.exit), 0);
  }
  for (let i = 0; i < 100; i++) motion.update({room, residents: [n], dt: .1});
  assert.ok(motion.stats.searches < 20, 'failed searches use a retry interval');
});

test('render-only movement preserves complete canonical simulation snapshots and returned copies are disposable', () => {
  const sim = createLifeSimulation(characters, null, 1000), room = roomFor('atelier'), motion = engine(), before = sim.snapshot(1000);
  motion.update({room, residents: []});
  for (let i = 0; i < 100; i++) {
    const scene = motion.update({room, residents: sim.residents.slice(0, 6), allResidents: sim.residents, dt: .1});
    for (const copy of scene) { copy.x = 999; copy.heading = NaN; copy.motionPhase = 'tampered'; }
  }
  assert.deepEqual(sim.snapshot(1000), before);
  assert.ok(motion.update({room, residents: sim.residents.slice(0, 6), dt: 0}).every(n => n.x !== 999 && Number.isFinite(n.heading)));
});

test('a neighbour stopping in a doorway steps aside so a departure can finish without overlapping',()=>{
 const room={id:'occupied-threshold',width:12,depth:20,exit:{x:0,z:8},colliders:[],activityStations:[]};
 const keep=resident('standing'),leave=resident('leaving','leisure',1);
 const motion=createInteriorMotion({layoutResidents:rows=>rows.map(n=>({...n,x:0,z:n.id===keep.id?8:4,heading:0,activityPose:'idle'}))});
 const start=motion.update({room,residents:[keep,leave]});
 let prev=start,done=false,cleared=false;
 for(let i=0;i<210;i++){
  const current=motion.update({room,residents:[keep],allResidents:[keep,leave],dt:.05});
  assertGeometry(current,room);
  assert.ok(current.every(n=>d(n,prev.find(p=>p.id===n.id))<=INDOOR_WALK_PACE*.05+1e-6));
  if(d(current.find(n=>n.id===keep.id),room.exit)>1)cleared=true;
  if(current.length===1){done=true;break;}
  prev=current;
 }
 assert.equal(cleared,true);assert.equal(done,true);
});

test('a temporarily reserved workstation is reclaimed by walking, without a page reload or a new plan',()=>{
 const real=roomFor('cafe'),n=resident('one','work'),station=real.activityStations.find(s=>s.kinds.includes('work'));
 assert.ok(station);
 const base={...real,activityStations:[station]},busy={...base,activityStations:[]},m=engine();
 const update=(room,dt=.05)=>m.update({room,residents:[n],dt})[0];
 const initial=update(busy,0);assert.equal(initial.activityStationId,null);
 for(let i=0;i<44;i++)assert.equal(update(busy).activityStationId,null);
 let sawWalk=false,prev=initial,row=initial;
 for(let i=0;i<330;i++){
  row=update(base);sawWalk||=row.walking;
  assert.ok(d(row,prev)<=INDOOR_WALK_PACE*.05+1e-6,'no position snap');
  prev=row;
  if(row.motionPhase==='active'&&row.activityStationId===station.id)break;
 }
 assert.ok(sawWalk);assert.equal(row.activityStationId,station.id);assert.equal(row.motionPhase,'active');assert.equal(row.plan.key,'work');
});

test('an invalidated station loses its work pose immediately while the resident replans from the same position',()=>{
 const real=roomFor('cafe'),n=resident('one','work'),m=engine();
 const before=m.update({room:real,residents:[n],dt:0})[0];
 assert.ok(before.activityStationId);
 const closed={...real,activityStations:real.activityStations.filter(s=>s.id!==before.activityStationId)};
 const next=m.update({room:closed,residents:[n],dt:0})[0];
 assert.notEqual(next.activityStationId,before.activityStationId);
 assert.notEqual(next.motionPhase,'active');
 assert.ok(d(before,next)<1e-6);assert.equal(next.plan.key,before.plan.key);
});

test('CAS-03: simultaneous arrivals keep a single café chair assigned to the same winner',()=>{
 const real=roomFor('cafe'),station=real.activityStations.find(s=>s.kinds.includes('meal')&&s.pose.startsWith('sit'));
 assert.ok(station);
 const room={...real,activityStations:[station]},m=engine(),actors=[resident('one','meal',1),resident('two','meal',2)];
 m.update({room,residents:[]});
 let winner=null,active=false,loser=false;
 for(let frame=0;frame<700;frame++){
  const rows=m.update({room,residents:frame%2?actors:actors.slice().reverse(),dt:.05});
  const owners=rows.filter(n=>n.activityStationId===station.id);
  assert.ok(owners.length<=1);
  if(owners.length){winner??=owners[0].id;assert.equal(owners[0].id,winner);active||=owners[0].motionPhase==='active';}
  if(winner&&rows.length===2)loser||=rows.some(n=>n.id!==winner&&n.activityStationId===null&&!n.activityPose.startsWith('sit'));
 }
 assert.ok(winner&&active&&loser);
});

test('CAS-17: shop staff, diners and visitors finish at distinct stations instead of blocking the threshold',()=>{
 const room=roomFor('cantine'),m=engine(),rows=[
  ...Array.from({length:3},(_,i)=>resident('staff-'+i,'work',i)),
  ...Array.from({length:8},(_,i)=>resident('client-'+i,'meal',i+3)),
  ...Array.from({length:3},(_,i)=>resident('visite-'+i,'leisure',i+11))];
 m.update({room,residents:[]});
 let scene=[];
 for(let i=0;i<1250;i++){
  scene=m.update({room,residents:rows,dt:.1});
  if(i%5===0)assertGeometry(scene,room);
 }
 assert.equal(scene.length,rows.length);
 for(const [prefix,kind] of [['staff-','work'],['client-','meal'],['visite-','leisure']]){
  const group=scene.filter(n=>n.id.startsWith(prefix));
  assert.ok(group.some(n=>n.motionPhase==='active'&&room.activityStations.find(s=>s.id===n.activityStationId)?.kinds.includes(kind)),kind);
 }
 assert.ok(!scene.some(n=>n.motionPhase==='arriving'||d(n,room.spawn)<.38));
});

test('ARCH-T04 / EXT-106: two workers share one real workbench, wait honestly, and one double cancellation releases it once',async()=>{
 const original=roomFor('atelier'),station=original.activityStations.find(s=>s.pose==='repair'&&s.kinds.includes('work'));
 assert.ok(station);
 const room={...original,activityStations:[station]};
 const incumbent=resident('leon','work',0),waiter=resident('axel','work',1);
 const motions=engine();
 const step=residents=>motions.update({room,residents,allResidents:[incumbent,waiter],dt:.1});
 const isReserved=rows=>rows.filter(n=>n.activityStationId===station.id);
 let rows=step([waiter,incumbent]);
 assert.deepEqual(isReserved(rows).map(n=>n.id),['leon']);
 const waiting=rows.find(n=>n.id===waiter.id);
 assert.equal(waiting.motionPhase,'active');assert.equal(waiting.waitingForWorkstation,true);
 assert.equal(waiting.activityPose,'idle');assert.equal(waiting.activityStationId,null);
 const {readFile}=await import('node:fs/promises'),{runInNewContext}=await import('node:vm');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const body=game.slice(game.indexOf('function visibleResidentWork('),game.indexOf('let residentActivityBeforeTalk='));
 const deps={renderNpcs:[waiting],life:{get:()=>waiter},explore:{indoors:true},
  airRoofGuests:new Map(),neighbourLife:{speakingWith:()=>[]}};
 const observed=runInNewContext(body+';visibleResidentWork',deps);
 assert.match(observed(waiter.id).spoken,/J’attends qu’un poste se libère/);
 rows=step([waiter]);rows=step([waiter]); // Duplicate cancellation.
 assert.ok(rows.some(n=>n.id===incumbent.id&&n.motionPhase==='leaving'));
 let reacquired=0,previousOwner='leon',last;
 for(let i=0;i<320;i++){
  rows=step([waiter]);
  const reservations=isReserved(rows);assert.ok(reservations.length<=1);
  const owner=reservations[0]?.id;
  if(owner==='axel'&&previousOwner!==owner)reacquired++;
  previousOwner=owner;
  last=rows.find(n=>n.id===waiter.id);
  if(rows.some(n=>n.id===incumbent.id))assert.notEqual(owner,'axel','never overlap the departing worker');
  if(owner==='axel'&&last.motionPhase==='active')break;
 }
 assert.equal(reacquired,1);assert.equal(last.activityPose,'repair');assert.equal(last.waitingForWorkstation,undefined);
 assert.deepEqual(isReserved(rows).map(n=>n.id),['axel']);
 assert.ok(!rows.some(n=>n.id===incumbent.id));
 assertGeometry(rows,room);
});

test('a Cantine cook leaves the generic serving position and reaches the actual cooking plate',()=>{
 const kitchen=createInteriorRoom(building,{type:'venue',venueId:'cantine'},[],{foodStations:true});
 const engine=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 const tao={id:'tao',profile:{index:0},plan:{place:'cantine',kind:'work',key:'fixed-key'}};
 const origin=engine.update({room:kitchen,residents:[tao]})[0];
 const chef={...tao,plan:{...tao.plan,foodDuty:'cook'}};
 assert.ok(kitchen.activityStations.find(s=>s.id===origin.activityStationId)?.kinds.includes('work'));
 let at;let walked=false;
 for(let i=0;i<400;i++){
  [at]=engine.update({room:kitchen,residents:[chef],dt:.05});
  walked||=at.walking;
  if(walked&&at.motionPhase==='active')break;
 }
 assert.ok(walked);assert.equal(at.motionPhase,'active');
 const station=kitchen.activityStations.find(s=>s.id===at.activityStationId);
 assert.ok(station?.kinds.includes('food-cook'));
 assert.ok(Math.hypot(at.x-station.x,at.z-station.z)<.28);
});

test('Cantine courier keeps the priority of the main lane, uses the side lane if blocked and cannot deliver if both are blocked',()=>{
 const base=createInteriorRoom(building,{type:'venue',venueId:'cantine'},[],{foodStations:true});
 const [main,side]=base.activityStations.filter(s=>s.kinds.includes('food-deliver'));
 assert.ok(main&&!main.fallbackTask&&side.fallbackTask);
 const box=s=>({x:s.x,z:s.z,w:.40,d:.40});
 const courier={...resident('miko'),plan:{kind:'work',place:'cantine',foodDuty:'deliver',key:'real-cargo'}};
 for(const [blockers,expected] of [[[],main],[[box(main)],side],[[box(main),box(side)],null]]){
  const room={...base,colliders:[...base.colliders,...blockers]};
  const inside=engine();inside.update({room,residents:[]});
  let a,walked=false;
  for(let i=0;i<450;i++){
   [a]=inside.update({room,residents:[courier],arrivingIds:[courier.id],dt:.10});
   assert.ok(a);assert.ok(blockers.every(c=>!blocked(a,c)));
   walked||=a.walking;
   if(walked&&a.motionPhase==='active'&&a.activityStationId===(expected?.id??null))break;
  }
  assert.ok(walked);
  assert.equal(a.motionPhase,'active');
  assert.equal(a.activityStationId,expected?.id??null);
  if(expected)assert.ok(d(a,expected)<.28);
 }
});

test('the second regular Cantine worker walks to cover the till when the first starts cooking',()=>{
 const room=createInteriorRoom(building,{type:'venue',venueId:'cantine'},[],{foodStations:true});
 const counter=room.activityStations.find(s=>s.bowlCashier);
 assert.ok(counter);
 const residents=['alba','tao'].map((id,i)=>({...resident(id,'work',i),plan:{kind:'work',key:'d1-'+id,place:'cantine'}}));
 const motion=engine();
 let rows=motion.update({room,residents,dt:0});
 const cashier=rows.find(n=>n.activityStationId===counter.id),relief=rows.find(n=>n.id!==cashier?.id);
 assert.ok(cashier&&relief?.activityStationId);
 const cooks=residents.map(n=>n.id===cashier.id?{...n,plan:{...n.plan,foodDuty:'cook',key:'cook-this-bowl'}}:n);
 let walked=false;
 for(let i=0;i<800;i++){
  rows=motion.update({room,residents:cooks,dt:.05});
  const n=rows.find(a=>a.id===relief.id);
  if(n?.activityStationId===counter.id&&n.walking)walked=true;
  if(n?.activityStationId===counter.id&&n.motionPhase==='active')break;
 }
 const holder=rows.find(a=>a.id===relief.id);
 assert.ok(walked);
 assert.equal(holder.activityStationId,counter.id);
 assert.equal(holder.motionPhase,'active');
 assert.ok(d(holder,counter)<.02);
 assert.equal(holder.plan.key,relief.plan.key);
});

test('a busy Cantine worker does not walk away to cover the till until free',()=>{
 const room=createInteriorRoom(building,{type:'venue',venueId:'cantine'},[],{foodStations:true});
 const counter=room.activityStations.find(s=>s.bowlCashier);
 const residents=['alba','tao'].map((id,i)=>({...resident(id,'work',i),plan:{kind:'work',key:'d1-'+id,place:'cantine'}}));
 const motion=engine(),tick=()=>motion.update({room,residents,dt:.05});
 let rows=tick();
 const cashier=rows.find(n=>n.activityStationId===counter.id),relief=rows.find(n=>n.id!==cashier?.id);
 assert.ok(cashier&&relief?.activityStationId);
 const a=residents.find(n=>n.id===cashier.id),b=residents.find(n=>n.id===relief.id);
 a.plan={...a.plan,foodDuty:'cook',key:'cook-this-bowl'};b.busy=true;
 for(let i=0;i<320;i++){
  rows=tick();const current=rows.find(n=>n.id===b.id);
  assert.equal(current.activityStationId,relief.activityStationId);
  assert.equal(current.walking,false);assert.ok(d(current,relief)<.02);
 }
 b.busy=false;let approach=false;
 for(let i=0;i<640;i++){
  rows=tick();const current=rows.find(n=>n.id===b.id);
  if(current.walking&&current.activityStationId===counter.id)approach=true;
  if(approach&&current.motionPhase==='active'&&d(current,counter)<.02)break;
 }
 assert.equal(approach,true);assert.ok(d(rows.find(n=>n.id===b.id),counter)<.02);
});

test('Marché diners reach separate physical counters before their meal is displayed', async () => {
 const {resolveVisibleResidentActivity: activity}=await import('../public/visible-resident-activity.js');
 const room=createInteriorRoom({...building,venueIds:[...venues,'marche']},{type:'venue',venueId:'marche'},[],{foodStations:true});
 const counters=room.activityStations.filter(s=>s.marketMealCounter===true);
 assert.equal(counters.length,2);
 const diners=['nami','guest'].map((id,i)=>({...resident(id,'meal',i),plan:{kind:'meal',place:'marche',key:'lunch'}}));
 const motion=engine(),walked=new Set();
 motion.update({room,residents:[],dt:0});
 let actors;
 for(let i=0;i<400;i++){
  actors=motion.update({room,residents:diners,dt:.05});
  for(const actor of actors)if(actor.walking)walked.add(actor.id);
 }
 assert.deepEqual([...walked].sort(),['guest','nami']);
 assertGeometry(actors,room);
 assert.equal(actors.length,2);
 assert.notEqual(actors[0].activityStationId,actors[1].activityStationId);
 const context={indoors:true,venueId:'marche',stations:room.activityStations};
 for(const actor of actors){
  assert.ok(counters.some(c=>c.id===actor.activityStationId&&d(actor,c)<.30));
  assert.equal(activity(actor,context).label,'Attend sa portion au comptoir du Marché');
  assert.equal(activity({...actor,lastMealKey:'lunch'},context).pose,'eat');
  assert.equal(activity({...actor,lastMealKey:'yesterday'},context).pose,'idle');
  assert.notEqual(activity({...actor,x:actor.x+.5,lastMealKey:'lunch'},context).pose,'eat');
 }
});
