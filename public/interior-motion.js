// Ephemeral room presentation only. Never writes residents, schedules, geometry or saves.
// The allocator is injected so this browser module is also directly testable in Node.
import {createWalkKinematics,noteWalkingDistance,roundWalkCorner,walkingBudget,walkPoseFields} from './presentation.js';
export const INDOOR_WALK_PACE=1.38;
const EPS = 1e-6;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const point = p => ({x: p.x, z: p.z});
const finitePoint = p => p && Number.isFinite(p.x) && Number.isFinite(p.z);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const foodDuties=new Set(['collect','deliver','cook','wash','stock','stock-bowl','cargo-build','cargo-test','cart-return','locker','bake','flour','flour-receive','flour-order','moulin','soup','soil','soil-receive']);
const policeVisit=(n,room)=>room?.venueId==='police'&&n?.plan?.place==='police'&&n.plan.kind==='errand'&&n.plan.label==='Passe au bureau des objets retrouvés du quartier';
const stationKind=(n,room)=>policeVisit(n,room)?'police-guide':n.plan?.place===room?.venueId?
 n.plan?.kind==='social'&&n.plan?.outingId?'outing-chat':
 n.plan?.kind==='social'&&((n.plan.calendarVenue===room.venueId&&n.plan.meetingId)||['jade:nova','oscar:tao','ada:freya'].includes(n.plan.meetingId)||room.venueId==='observatoire'&&n.plan.meetingId==='lyra:selene')?'friend-chat':
 room?.venueId==='archives'&&n.plan?.kind==='leisure'&&n.plan.label==='Regarde des archives d’images'?'archive-viewing':
 n.plan?.waterDuty?'food-water':n.plan?.kind==='work'&&foodDuties.has(n.plan.foodDuty)?'food-'+n.plan.foodDuty:
 n.id==='oscar'&&n.plan?.kind==='work'&&room?.venueId==='cafe'?'cafe-counter':n.plan?.kind:n.plan?.kind;
const signature = n => JSON.stringify([n.plan?.key,n.plan?.kind,n.plan?.place,n.plan?.stage,n.plan?.homeTask,n.plan?.communityWorkstation,n.plan?.gardenWorkStation,n.plan?.foodDuty,n.plan?.waterDuty]);
const laundryVisit=(n,room)=>room?.venueId==='laverie'&&n?.plan?.place==='laverie'&&n.plan.kind==='errand';
const geometryKey = room => JSON.stringify([room.width, room.depth, room.exit, room.colliders]);
const ordered = residents => [...residents].sort((a, b) =>
  (a.profile?.index ?? 999) - (b.profile?.index ?? 999) || String(a.id).localeCompare(String(b.id)));

function segmentRect(a, b, c, radius) {
  let near = 0, far = 1;
  for (const [axis, size] of [['x', 'w'], ['z', 'd']]) {
    const min = c[axis] - c[size] / 2 - radius + EPS;
    const max = c[axis] + c[size] / 2 + radius - EPS;
    const delta = b[axis] - a[axis];
    if (Math.abs(delta) < EPS) { if (a[axis] <= min || a[axis] >= max) return false; }
    else {
      const t1 = (min - a[axis]) / delta, t2 = (max - a[axis]) / delta;
      near = Math.max(near, Math.min(t1, t2)); far = Math.min(far, Math.max(t1, t2));
      if (near > far) return false;
    }
  }
  return far >= 0 && near <= 1;
}

function segmentDistance(a, b, p) {
  const dx = b.x - a.x, dz = b.z - a.z, length2 = dx * dx + dz * dz;
  const t = length2 ? clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / length2, 0, 1) : 0;
  return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
}

class Heap {
  constructor() { this.items = []; }
  push(value) {
    const items = this.items; let i = items.length; items.push(value);
    while (i) { const parent = (i - 1) >> 1; if (items[parent].cost <= value.cost) break; items[i] = items[parent]; i = parent; }
    items[i] = value;
  }
  pop() {
    const items = this.items, first = items[0], last = items.pop();
    if (items.length) {
      let i = 0;
      while (i * 2 + 1 < items.length) {
        let child = i * 2 + 1;
        if (child + 1 < items.length && items[child + 1].cost < items[child].cost) child++;
        if (items[child].cost >= last.cost) break;
        items[i] = items[child]; i = child;
      }
      items[i] = last;
    }
    return first;
  }
}

function navigation(room, radius) {
  const halfW = clamp(Number(room.width) || 16, 2, 64) / 2 - radius;
  const halfD = clamp(Number(room.depth) || 20, 2, 64) / 2 - radius;
  const colliders = (room.colliders || []).filter(c => finitePoint(c) && Number.isFinite(c.w) && Number.isFinite(c.d) && c.w > 0 && c.d > 0);
  const inside = p => finitePoint(p) && Math.abs(p.x) <= halfW && Math.abs(p.z) <= halfD;
  const clear = (a, b = a, ignore = []) => inside(a) && inside(b) && !colliders.some((c, i) => !ignore.includes(i) && segmentRect(a, b, c, radius));
  // Uniform grid remains below 4096 vertices, including unusually large rooms.
  const step = Math.max(.35, Math.max(halfW * 2, halfD * 2) / 62);
  const cols = Math.floor(halfW * 2 / step) + 1, rows = Math.floor(halfD * 2 / step) + 1;
  const nodes = Array.from({length: cols * rows}, (_, i) => ({x: -halfW + (i % cols) * step, z: -halfD + Math.floor(i / cols) * step}));
  const open = nodes.map(p => clear(p));
  const edges = nodes.map((p, i) => {
    if (!open[i]) return [];
    const result = [], x = i % cols, z = Math.floor(i / cols);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if ((!dx && !dz) || x + dx < 0 || x + dx >= cols || z + dz < 0 || z + dz >= rows) continue;
      const j = i + dx + dz * cols;
      if (open[j] && clear(p, nodes[j])) result.push(j);
    }
    return result;
  });
  const bodyClear = (a, b, bodies) => bodies.every(p => segmentDistance(a, b, p) >= radius * 2 + .025 - EPS);
  function local(p, support, bodies) {
    const list = [], ignore = Number.isInteger(support) ? [support] : [];
    const reach = Number.isInteger(support) ? 1.9 : 1.05;
    const x = Math.round((p.x + halfW) / step), z = Math.round((p.z + halfD) / step), span = Math.ceil(reach / step);
    for (let dz = -span; dz <= span; dz++) for (let dx = -span; dx <= span; dx++) {
      if (x + dx < 0 || x + dx >= cols || z + dz < 0 || z + dz >= rows) continue;
      const i = x + dx + (z + dz) * cols;
      if (open[i] && distance(p, nodes[i]) <= reach && clear(p, nodes[i], ignore) && bodyClear(p, nodes[i], bodies)) list.push(i);
    }
    return list;
  }
  function route(start, goal, startSupport, goalSupport, bodies, stats) {
    stats.searches++; stats.lastSearches++;
    const ignore = [startSupport, goalSupport].filter(Number.isInteger);
    // A support exception applies only to a short docking/undocking segment.
    if ((!ignore.length || distance(start, goal) <= 1.9) && clear(start, goal, ignore) && bodyClear(start, goal, bodies)) return [point(goal)];
    const starts = local(start, startSupport, bodies), ends = new Set(local(goal, goalSupport, bodies));
    if (!starts.length || !ends.size) return null;
    const costs = new Float64Array(nodes.length); costs.fill(Infinity);
    const parent = new Int32Array(nodes.length); parent.fill(-1);
    const closed = new Uint8Array(nodes.length), queue = new Heap();
    for (const i of starts) { costs[i] = distance(start, nodes[i]); queue.push({i, cost: costs[i] + distance(nodes[i], goal)}); }
    let found = -1, expanded = 0;
    while (queue.items.length && expanded < 4096) {
      const {i} = queue.pop(); if (closed[i]) continue;
      closed[i] = 1; expanded++;
      if (ends.has(i)) { found = i; break; }
      for (const j of edges[i]) {
        if (closed[j] || !bodyClear(nodes[i], nodes[j], bodies)) continue;
        const value = costs[i] + distance(nodes[i], nodes[j]);
        if (value + EPS < costs[j]) { costs[j] = value; parent[j] = i; queue.push({i: j, cost: value + distance(nodes[j], goal)}); }
      }
    }
    stats.expanded += expanded; stats.lastExpanded += expanded;
    if (found < 0) return null;
    const path = [point(goal)];
    for (let i = found; i >= 0; i = parent[i]) path.push(point(nodes[i]));
    path.reverse();
    // Greedy smoothing tests full swept segments, never cuts furniture corners.
    const smooth = []; let from = start, cursor = 0;
    while (cursor < path.length) {
      let next = cursor;
      for (let j = Math.min(path.length - 1, cursor + 24); j > cursor; j--) {
        const exceptions = [];
        if (!smooth.length && distance(from, path[j]) <= 1.9 && Number.isInteger(startSupport)) exceptions.push(startSupport);
        if (j === path.length - 1 && distance(from, path[j]) <= 1.9 && Number.isInteger(goalSupport)) exceptions.push(goalSupport);
        if (clear(from, path[j], exceptions) && bodyClear(from, path[j], bodies)) { next = j; break; }
      }
      smooth.push(path[next]); from = path[next]; cursor = next + 1;
    }
    return smooth;
  }
  return {clear, route, bodyClear, nodeCount: nodes.length, radius};
}

/**
 * createInteriorMotion({layoutResidents: layoutInteriorResidents})
 * update({room, residents, allResidents=residents, dt=0, speed=1,
 *         paused=false, hidden=false, heldIds=[]}) -> new rendering copies.
 *
 * residents contains canonical room members; allResidents includes commuters so a
 * departing speaker remains visible. Call once per frame, reuse its result for UI
 * and both renderers. dt is real elapsed seconds, not a wall-clock timestamp.
 * reset() discards this presentation on room transitions. Nothing is persisted.
 */
export function createInteriorMotion({layoutResidents, radius = .31, maxActors = 64, maxSearches = 2} = {}) {
  if (typeof layoutResidents !== 'function') throw new TypeError('A pure layoutResidents allocator is required.');
  radius = clamp(Number(radius) || .31, .22, .36);
  maxActors = Math.floor(clamp(Number(maxActors) || 64, 1, 64));
  maxSearches = Math.floor(clamp(Number(maxSearches) || 2, 1, 4));
  let currentRoom = null, nav = null, entry = null, initialized = false, geometry = '';
  const actors = new Map();
  const stats = {searches: 0, expanded: 0, lastSearches: 0, lastExpanded: 0, gridNodes: 0, recoveredStations:0};
  const supportFor = target => currentRoom?.activityStations?.find(s => s.id === target?.activityStationId)?.supportCollider;
  const stationary = a => a.phase === 'active' || a.phase === 'settling' || (a.waitingExit && distance(a, a.target) < EPS);
  const frozenActor = (a, held) => !!a.source.held || held.has(a.id);
  function reset() { currentRoom = null; nav = null; entry = null; initialized = false; geometry = ''; actors.clear(); }
  function targetFor(source, exclude, avoid) {
    const reserved = [...actors.values()].filter(a => a.id !== exclude);
    const stationIds = new Set(reserved.map(a => a.target?.activityStationId).filter(Boolean));
    const reservations = reserved.flatMap(a => [a, a.target].filter(finitePoint));
    if(finitePoint(avoid))reservations.push(avoid);
    const advisor=source.id==='nova'&&source.plan?.consultationPeer?actors.get(source.plan.consultationPeer):null;
    const consultationReference=advisor&&stationary(advisor)&&!advisor.source.held&&!advisor.source.busy?
      {id:advisor.id,x:advisor.x,z:advisor.z,supportCollider:supportFor(advisor.target)}:null;
    const filteredRoom = {...currentRoom,
      activityStations: (currentRoom.activityStations || []).filter(s => !stationIds.has(s.id)&&(!avoid||distance(s,avoid)>.6)),
      colliders: [...(currentRoom.colliders || []), ...reservations.map(p => ({x: p.x, z: p.z, w: .94, d: .94,
       ...(consultationReference&&distance(p,consultationReference)<.08?{consultationBody:true}:{})}))],
      consultationReference,
    };
    const bench=laundryVisit(source,currentRoom)&&actors.get(exclude)?.laundryBenchVisit===true;
    const policeBench=policeVisit(source,currentRoom)&&actors.get(exclude)?.policeBenchVisit===true;
    return layoutResidents([bench?{...source,laundryBenchVisit:true}:policeBench?{...source,policeBenchVisit:true}:source], filteredRoom).find(n => n.id === source.id) || null;
  }
  function retarget(a,target){
    a.target={...target};a.phase='moving';a.route=null;a.retry=0;a.blocked=0;a.failedFor=0;
  }
  function makeActor(source, target, initial) {
    const at = initial ? target : entry;
    return {id: source.id, source: {...source}, target: {...target}, key: signature(source), x: at.x, z: at.z,
      heading: initial ? target.heading : Math.PI, phase: initial ? 'active' : 'arriving', support: initial ? supportFor(target) : undefined,
      route: null, retry: 0, blocked: 0, settle: 0, time: 0, walking: false, exitRetry:0, failedFor:0, gait:createWalkKinematics()};
  }
  function render(held, paused) {
    return [...actors.values()].map(a => {
      const atStation = stationary(a), target = a.target || {}, moving = a.walking && !paused && !frozenActor(a, held);
      // A fallback point is not an equipped workstation. A worker with a
      // compatible shared fixture, but no allocation, waits rather than miming work.
      const stationWait=atStation&&!target.activityStationId&&!a.escorting&&a.source.plan?.kind==='work'&&
        !a.source.plan.communityWorkstation&&!a.source.plan.gardenWorkStation&&
        currentRoom.activityStations?.some(s=>!s.communityWorkstation&&!s.greenhouseBay&&s.kinds?.includes(stationKind(a.source,currentRoom)));
      const result = {...a.source, x: a.x, z: a.z, heading: a.heading, interior: true,
        held: frozenActor(a, held), walking: moving,
        activityPose: atStation ? stationWait?'idle':target.activityPose || 'idle' : moving ? 'walk' : 'idle',
        activityStationId: target.activityStationId ?? null, activityApproach: [],
        motionPhase: a.phase, motionTime: a.time, ...walkPoseFields(a.gait), motionSettling: a.phase === 'settling' ? clamp(a.settle / .32, 0, 1) : atStation ? 1 : 0,
        labelHeight: atStation ? target.labelHeight : 2.2 * clamp(Number(a.source.height) || 1, .75, 1.25)};
      if (a.waitingExit) result.motionQueued = true;
      if (stationWait) result.waitingForWorkstation = true;
      if (atStation && target.seatHeight) result.seatHeight = target.seatHeight; else delete result.seatHeight;
      if (atStation && target.workHeight) result.workHeight = target.workHeight; else delete result.workHeight;
      return result;
    });
  }
  function update({room = null, residents = [], allResidents = residents, dt = 0, speed = 1, walkPaceScale = 1, paused = false, hidden = false, heldIds = [], arrivingIds = [], mobility, escortGoal = null} = {}) {
    const held = new Set(heldIds || []), arriving = new Set(arrivingIds || []), frozen = !!paused || !!hidden;
    stats.lastSearches = 0; stats.lastExpanded = 0;
    if (!room) { reset(); return []; }
    if (!currentRoom || currentRoom.id !== room.id) {
      reset(); currentRoom = room; geometry = geometryKey(room); nav = navigation(room, radius); stats.gridNodes = nav.nodeCount;
      entry = finitePoint(room.exit) ? point(room.exit) : finitePoint(room.spawn) ? point(room.spawn) : {x: 0, z: 8};
      if (!nav.clear(entry)) entry = finitePoint(room.spawn) && nav.clear(room.spawn) ? point(room.spawn) : null;
    } else if (currentRoom !== room) {
      const nextGeometry = geometryKey(room);
      currentRoom = room;
      if (nextGeometry !== geometry) {
        geometry = nextGeometry; nav = navigation(room, radius); stats.gridNodes = nav.nodeCount;
        entry = finitePoint(room.exit) && nav.clear(room.exit) ? point(room.exit) : finitePoint(room.spawn) && nav.clear(room.spawn) ? point(room.spawn) : null;
        for (const a of actors.values()) { a.route = null; a.retry = 0; }
      }
    }
    const wanted = new Map(ordered(residents.filter(n => n && typeof n.id === 'string')).map(n => [n.id, n]));
    const canonical = new Map(allResidents.filter(n => n && typeof n.id === 'string').map(n => [n.id, n]));
    if (!initialized) {
      for (const n of layoutResidents([...wanted.values()].filter(n => !arriving.has(n.id)).slice(0, maxActors), currentRoom)) {
        if (!finitePoint(n) || actors.has(n.id) || actors.size >= maxActors) continue;
        actors.set(n.id, makeActor(wanted.get(n.id) || n, n, true));
      }
      initialized = true;
    }
    // Metadata follows canonical life, but all spatial fields are owned here.
    for (const a of actors.values()) a.source = {...(canonical.get(a.id) || wanted.get(a.id) || a.source)};
    if (frozen) return render(held, true);
    const elapsed = Number.isFinite(dt) ? clamp(dt, 0, .25) * (speed === 4 ? 4 : 1) : 0;
    const stations = new Map((currentRoom.activityStations||[]).map(s=>[s.id,s]));
    let stationAttempts=0;
    for (const a of actors.values()) {
      if (frozenActor(a, held)) continue;
      const source = wanted.get(a.id);
      if (!source) {
        if (a.phase !== 'leaving') { a.phase = 'leaving'; a.route = null; a.retry = 0; a.blocked = 0; }
      } else if (a.id===escortGoal?.id&&finitePoint(escortGoal)&&a.phase!=='leaving'&&a.phase!=='arriving') {
        if(!a.escorting||distance(a.target,escortGoal)>.42){
          a.target={...point(escortGoal),heading:a.heading,activityPose:'idle',activityStationId:null};
          a.phase='moving';a.route=null;a.retry=0;a.blocked=0;a.failedFor=0;
        }
        a.escorting=true;
      } else {
        const stationId=a.target?.activityStationId,oldStation=stationId&&stations.get(stationId);
        const signatureChanged=a.key!==signature(source);
        if(signatureChanged){a.laundryBenchVisit=false;a.laundryCheckSeconds=0;a.policeBenchVisit=false;a.policeReadSeconds=0;}
        const invalid=!!stationId&&(!oldStation||distance(oldStation,a.target)>.02);
        if(a.escorting||a.phase==='leaving'||signatureChanged||invalid){
          const wasEscorting=a.escorting;a.escorting=false;
          const named=source.plan?.communityWorkstation,greenhouse=source.plan?.gardenWorkStation;
          if(!invalid&&!wasEscorting&&a.phase!=='leaving'&&oldStation?.kinds?.includes(stationKind(source,currentRoom))&&
            (!named||named===oldStation.communityWorkstation)&&(!greenhouse||greenhouse===oldStation.greenhouseBay)){
            a.target={...a.target,activityPose:oldStation.poses?.[stationKind(source,currentRoom)]||oldStation.pose};
          }else{
            const target=targetFor(source,a.id);
            if(target)retarget(a,target);
            else if(invalid)retarget(a,{...point(a),heading:a.heading,activityPose:'idle',activityStationId:null});
          }
          a.key=signature(source);
          if(invalid)stats.recoveredStations++;
        }else if(elapsed&&stationAttempts<2&&a.phase==='active'&&!stationId&&stations.size&&a.time>=(a.stationRetry||0)){
          // A resident parked at the fallback when the room was full must
          // get another chance after a seat or workstation is free. Keep
          // their position and plan; move only when there is an actual slot.
          const kind=a.laundryBenchVisit&&laundryVisit(source,currentRoom)?'laundry-bench':a.policeBenchVisit&&policeVisit(source,currentRoom)?'police-bench':stationKind(source,currentRoom),named=source.plan?.communityWorkstation,greenhouse=source.plan?.gardenWorkStation;
          if(![...stations.values()].some(s=>named?s.communityWorkstation===named&&s.actorId===source.id:
             greenhouse?s.greenhouseBay===greenhouse:!s.communityWorkstation&&s.kinds.includes(kind)))continue;
          stationAttempts++;a.stationRetry=a.time+2.5+(a.id.charCodeAt(0)%5)*.19;
          const target=targetFor(source,a.id);
          if(target?.activityStationId){retarget(a,target);stats.recoveredStations++;}
        }
        // Visit choreography, not a completed wash: only accrue time while
        // settled at real controls, then release the machine for the next person.
        if(elapsed&&laundryVisit(source,currentRoom)&&!a.laundryBenchVisit&&a.phase==='active'&&oldStation?.laundryVisit==='check'&&distance(a,oldStation)<.3){
          a.laundryCheckSeconds=(a.laundryCheckSeconds||0)+elapsed;
          if(a.laundryCheckSeconds>=4){
            a.laundryBenchVisit=true;
            const target=targetFor(source,a.id);
            if(target)retarget(a,target);
            else a.laundryBenchVisit=false;
          }
        }
        // Read the actual plaque; no lost item or exchange is invented.
        if(elapsed&&policeVisit(source,currentRoom)&&!a.policeBenchVisit&&a.phase==='active'&&
           !frozenActor(a,held)&&oldStation?.policeVisit==='guide'&&distance(a,oldStation)<.28){
          a.policeReadSeconds=(a.policeReadSeconds||0)+elapsed;
          if(a.policeReadSeconds>=5){
            a.policeBenchVisit=true;
            const target=targetFor(source,a.id);
            if(target)retarget(a,target);
            else a.policeBenchVisit=false;
          }
        }
      }
    }
    // A regular worker can cover a newly vacant Cantine till without
    // changing the shift. Walking to the till still precedes availability.
    const till=currentRoom.venueId==='cantine'?[...stations.values()].find(s=>s.bowlCashier):null;
    if(elapsed&&till&&![...actors.values()].some(a=>a.target?.activityStationId===till.id)){
      const relief=[...actors.values()].find(a=>['alba','tao'].includes(a.id)&&a.phase==='active'&&
        !a.escorting&&!a.source.busy&&!frozenActor(a,held)&&a.time>=(a.tillRetry||0)&&a.source.plan?.kind==='work'&&
        a.source.plan.place==='cantine'&&!a.source.plan.foodDuty&&!a.source.plan.waterDuty);
      if(relief){
        relief.tillRetry=relief.time+2;
        const target=targetFor(relief.source,relief.id);
        if(target?.activityStationId===till.id)retarget(relief,target);
      }
    }
    // A doorway serves one direction at a time. Departures wait at their activity
    // instead of all converging on a point and trapping one another in a ring.
    const departing = [...actors.values()].filter(a => a.phase === 'leaving');
    const exitLeader = entry ? departing.filter(a => !frozenActor(a, held)&&a.exitRetry<=a.time).sort((a, b) => distance(a, entry) - distance(b, entry) || a.id.localeCompare(b.id))[0] : null;
    for (const a of actors.values()) a.waitingExit = a.phase === 'leaving' && a !== exitLeader;
    // A pause at the threshold is not a parking spot. When a stationary
    // occupant would pin someone inside, free the doorway via a checked step.
    if(exitLeader&&elapsed){
      const blockers=[...actors.values()].filter(a=>a.phase==='active'&&!frozenActor(a,held)&&distance(a,entry)<radius*2+.06);
      for(const a of blockers){
        const bodies=[...actors.values()].filter(b=>b.id!==a.id);
        const support=Number.isInteger(a.support)?[a.support]:[];
        const candidates=[];
        for(const d of [.85,1.2])for(let i=0;i<16;i++){
          const p={x:a.x+Math.sin(i*Math.PI/8)*d,z:a.z+Math.cos(i*Math.PI/8)*d};
          if(distance(p,entry)>1&&nav.clear(p)&&nav.clear(a,p,support)&&nav.bodyClear(a,p,bodies))candidates.push(p);
        }
        if(!candidates.length)continue;
        candidates.sort((p,q)=>distance(p,a)-distance(q,a));
        a.target={...candidates[0],heading:a.heading,activityPose:'idle',activityStationId:null};a.phase='moving';a.failedFor=0;a.retry=0;a.route=null;
      }
    }
    // Arrivals queue at the threshold; never materialize several bodies together.
    if (!departing.length && entry && actors.size < maxActors && nav.bodyClear(entry, entry, [...actors.values()])) {
      const source = [...wanted.values()].find(n => !actors.has(n.id));
      if (source && !source.held && !held.has(source.id)) {
        const rendezvous=source.id===escortGoal?.id&&escortGoal.arrival===true&&finitePoint(escortGoal)&&nav.clear(escortGoal);
        const target=rendezvous?{...point(escortGoal),heading:source.heading||0,activityPose:'idle',activityStationId:null}:targetFor(source);
        if (target) actors.set(source.id, makeActor(source, target, false));
      }
    }
    for (const a of actors.values()) {
      if (frozenActor(a, held)) continue;
      a.time += elapsed; a.walking = false; a.retry = Math.max(0, a.retry - elapsed);
      if(a.waitingExit||a.phase==='active'){noteWalkingDistance(a.gait,0,elapsed,a.source.height);continue;}
      if (a.phase === 'settling') {
        noteWalkingDistance(a.gait,0,elapsed,a.source.height);a.settle += elapsed;
        if (a.settle >= .32) a.phase = 'active';
        continue;
      }
      const goal = a.phase === 'leaving' ? entry : a.target;
      if (!goal || !elapsed) continue;
      const bodies = [...actors.values()].filter(b => b.id !== a.id);
      if (!a.route && !a.retry && stats.lastSearches < maxSearches) {
        a.route = nav.route(a, goal, a.support, a.phase === 'leaving' ? undefined : supportFor(a.target), bodies, stats);
        a.retry = a.route ? 0 : .8;
      }
      if(!a.route){
        a.failedFor+=elapsed;
        if(a.phase==='leaving'&&a.failedFor>2.2&&departing.length>1){
          a.exitRetry=a.time+1.25;a.failedFor=0;a.exitStall=0;
        }
        if(!a.escorting&&a.phase!=='leaving'&&a.failedFor>2.2&&a.time>=(a.nextAlternate||0)){
          const target=targetFor(a.source,a.id,a.target);
          a.nextAlternate=a.time+2;
          // Only choose a physically different assigned station. A failed
          // search can never become an arrival or cross a wall.
          if(target&&distance(a.target,target)>.5){a.target={...target};a.failedFor=0;a.retry=0;}
        }
        noteWalkingDistance(a.gait,0,elapsed,a.source.height);continue;
      }
      a.failedFor=0;
      const index=a.source.profile?.index,variation=Number.isInteger(index)&&index>=0?(index*17%9)*.005:0;
      const multiplier=mobility?.(a.id),pilot=Number.isFinite(walkPaceScale)?clamp(walkPaceScale,1,1.15):1,
        pace=(a.escorting?(escortGoal?.pace||1.8):(INDOOR_WALK_PACE-variation)*pilot)*(Number.isFinite(multiplier)?clamp(multiplier,.5,1):1);
      let budget=walkingBudget(a.gait,a,a.route,elapsed,pace),moved=0;
      const previous = point(a);
      while (budget > EPS && a.route.length) {
        if(!Number.isInteger(a.support))roundWalkCorner(a,a.route,(from,to)=>nav.clear(from,to)&&nav.bodyClear(from,to,bodies),{radius:.35});
        const next = a.route[0], length = distance(a, next);
        if (length < EPS) { a.route.shift(); continue; }
        const amount = Math.min(length, budget, .09), ratio = amount / length;
        const candidate = {x: a.x + (next.x - a.x) * ratio, z: a.z + (next.z - a.z) * ratio};
        const exceptions = [];
        if (Number.isInteger(a.support)) exceptions.push(a.support);
        const targetSupport = a.phase === 'leaving' ? undefined : supportFor(a.target);
        if (a.route.length === 1 && distance(a, goal) <= 1.9 && Number.isInteger(targetSupport)) exceptions.push(targetSupport);
        if (!nav.clear(a, candidate, exceptions) || !nav.bodyClear(a, candidate, bodies)) break;
        a.heading = Math.atan2(candidate.x - a.x, candidate.z - a.z);
        a.x = candidate.x; a.z = candidate.z; budget -= amount; moved += amount;
        if (Number.isInteger(a.support) && nav.clear(a)) a.support = undefined;
        // A plan can change between two steps of docking. Remember the
        // support as soon as we enter its clearance, not only once seated.
        // Only the assigned seat may receive this short undocking exception.
        if (a.route.length === 1 && Number.isInteger(targetSupport) &&
            !nav.clear(a) && nav.clear(a, a, [targetSupport])) a.support = targetSupport;
        if (amount >= length - EPS) a.route.shift();
      }
      noteWalkingDistance(a.gait,moved,elapsed,a.source.height);a.walking=moved>EPS;
      if(a.phase==='leaving'&&departing.length>1){
        a.exitStall=moved>EPS?0:(a.exitStall||0)+elapsed;
        if(a.exitStall>2.2){a.exitRetry=a.time+1.25;a.exitStall=0;a.route=null;a.retry=0;continue;}
      }
      if (a.walking && distance(a, previous) > EPS) a.heading = Math.atan2(a.x - previous.x, a.z - previous.z);
      if (!a.route.length) {
        if (a.phase === 'leaving') { actors.delete(a.id); continue; }
        a.heading = Number.isFinite(a.target.heading) ? a.target.heading : a.heading;
        a.phase = 'settling'; a.settle = 0; a.gait.speed=0; a.walking = false; a.support = supportFor(a.target); a.route = null;
      } else {
        a.blocked = moved > EPS ? 0 : a.blocked + elapsed;
        if (a.blocked > .55) { a.route = null; a.retry = 0; a.blocked = 0; }
      }
    }
    return render(held, false);
  }
  return Object.freeze({update, reset, get stats() { return {...stats, actors: actors.size}; }});
}
