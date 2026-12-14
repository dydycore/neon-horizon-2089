// Street/door presentation. The arrival checkpoint does not change canonical routines or positions.
import {createWalkKinematics,noteWalkingDistance,roundWalkCorner,walkingBudget,walkPoseFields} from './presentation.js';
const EPS = 1e-6;
const finite = p => p && Number.isFinite(p.x) && Number.isFinite(p.z);
const point = p => ({x: p.x, z: p.z});
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const locationKey = p => p ? `${p.buildingId}:${p.type}:${p.venueId || p.residentId || ''}` : '';
// Detect a repeat around the same anchor, not ordinary obstacle detours:
// a body must walk away, return, and make no meaningful forward progress.
export function sampleStreetRepeat(prior,{position,goal,plan,time}={}){
 if(!finite(position)||!finite(goal)||!Number.isFinite(time))return null;
 const start=()=>({anchor:point(position),last:point(position),goal:point(goal),plan,since:time,travel:0,excursion:0,repeat:false});
 if(!prior||prior.plan!==plan||distance(goal,prior.goal)>.25||time<prior.since||time-prior.since>3.5)return start();
 const travel=prior.travel+distance(prior.last,position),offset=distance(prior.anchor,position),age=time-prior.since;
 const advance=distance(prior.anchor,goal)-distance(position,goal);
 if(advance>.45)return start();
 const excursion=Math.max(prior.excursion,offset);
 const repeat=age>=.65&&travel>=.75&&excursion>=.32&&offset<=.19&&Math.abs(advance)<.16;
 return {...prior,last:point(position),travel,excursion,repeat};
}
function segmentDistance(a, b, p) {
  const dx = b.x - a.x, dz = b.z - a.z, length = dx * dx + dz * dz;
  const t = length ? clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / length, 0, 1) : 0;
  return Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz);
}
function sweptDistance(a, b, c, d) {
  const cross = (p, q, r) => (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x);
  if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return 0;
  return Math.min(segmentDistance(a, b, c), segmentDistance(a, b, d), segmentDistance(c, d, a), segmentDistance(c, d, b));
}

// Swept discs against inflated rectangles: endpoints alone do not prevent wall cuts.
function intersects(a, b, c, radius) {
  const wx=c.w/2+radius,wz=c.d/2+radius;
  if(Math.min(a.x,b.x)>c.x+wx||Math.max(a.x,b.x)<c.x-wx||
     Math.min(a.z,b.z)>c.z+wz||Math.max(a.z,b.z)<c.z-wz)return false;
  let near = 0, far = 1;
  for (const [axis, size] of [['x', 'w'], ['z', 'd']]) {
    const lo = c[axis] - c[size] / 2 - radius + EPS;
    const hi = c[axis] + c[size] / 2 + radius - EPS, delta = b[axis] - a[axis];
    if (Math.abs(delta) < EPS) { if (a[axis] <= lo || a[axis] >= hi) return false; }
    else {
      const u = (lo - a[axis]) / delta, v = (hi - a[axis]) / delta;
      near = Math.max(near, Math.min(u, v)); far = Math.min(far, Math.max(u, v));
      if (near > far) return false;
    }
  }
  return far >= 0 && near <= 1;
}

function navigation(buildings, radius, isWalkable, stats, routeObstacles, exactObstacles) {
  const colliders = buildings.filter(b => finite(b) && b.w > 0 && b.d > 0);
  const inside = p => finite(p) && p.x >= -65 + radius && p.x <= 65 - radius && p.z >= -105 + radius && p.z <= 32 - radius;
  let fixtures=[];
  const fixtureClear=(a,b)=>!fixtures.some(c=>intersects(a,b,c,radius));
  const clearStatic = (a, b = a) => {
    if (!inside(a) || !inside(b) || colliders.some(c => intersects(a, b, c, radius))) return false;
    if (isWalkable) {
      // Optional caller obstacles must have at least .2 m thickness. Buildings
      // above always use exact swept tests, including arbitrarily thin walls.
      const count = Math.max(1, Math.ceil(distance(a, b) / .2));
      for (let i = 0; i <= count; i++) {
        const t = i / count;
        if (!isWalkable(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false;
      }
    }
    return true;
  };
  const clear=(a,b=a)=>clearStatic(a,b)&&fixtureClear(a,b);
  // A newly placed fixture may overlap an existing render body. Check its
  // bounded escape against all buildings and against every other fixture;
  // only the specific fixtures already covering the origin may be exited.
  const fixtureEscape=(a,b)=>clearStatic(a,b)&&fixtureClear(b,b)&&
    fixtures.every(c=>intersects(a,a,c,radius)||!intersects(a,b,c,radius));
  function refreshFixtures(){fixtures=exactObstacles?.()||[];return fixtures;}
  // Visibility graph follows the actual skyline, unlike the canonical avenue
  // routes. Four corners per building; never allocate a city-sized fine grid.
  const nodes = [];
  for (const c of colliders) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const p = {x: c.x + sx * (c.w / 2 + radius + .025), z: c.z + sz * (c.d / 2 + radius + .025)};
    if (nodes.length < 256 && clear(p)) nodes.push(p);
  }
  const links = new Int8Array(nodes.length * nodes.length);
  const edge = (i, j) => {
    const key = i * nodes.length + j;
    if (!links[key]) links[key] = links[j * nodes.length + i] = clearStatic(nodes[i], nodes[j]) ? 1 : -1;
    return links[key] === 1;
  };
  stats.graphNodes = nodes.length;
  function route(start, goal, bodies = [], swept = [], bodyGap = radius * 2 + .025) {
    stats.searches++; stats.lastSearches++;
    const bodyClear = (a, b = a) => bodies.every(p => segmentDistance(a, b, p) >= bodyGap - EPS) && swept.every(s => sweptDistance(a, b, s.a, s.b) >= bodyGap - EPS);
    const free = (a, b = a) => clear(a, b) && bodyClear(a, b);
    if (free(start, goal)) return [point(goal)];
    if (!free(start) || !free(goal)) return null;
    // Conservative corners of temporary body boxes permit real detours around
    // waiting pedestrians. These nodes/edges are local to this bounded search.
    const working = [...nodes], padding = bodyGap + .025;
    for (const body of bodies) for (const dx of [-padding, padding]) for (const dz of [-padding, padding]) {
      const p = {x: body.x + dx, z: body.z + dz};
      if (working.length < 512 && free(p)) working.push(p);
    }
    // A tablet, bench or planter can block a threshold even though it is
    // not part of the building geometry. Add its outside corners locally.
    for (const box of (exactObstacles?fixtures:(routeObstacles?.()||[])).filter(p=>p&&p.w>0&&p.d>0&&segmentDistance(start,goal,p)<=Math.hypot(p.w,p.d)/2+3).slice(0,8)) {
      for (const dx of [-1,1])for(const dz of [-1,1]){
        const p={x:box.x+dx*(box.w/2+radius+.09),z:box.z+dz*(box.d/2+radius+.09)};
        if(working.length<512&&free(p))working.push(p);
      }
    }
    stats.dynamicNodes = Math.max(stats.dynamicNodes, working.length);
    const costs = new Float64Array(working.length); costs.fill(Infinity);
    const parent = new Int16Array(working.length); parent.fill(-1);
    const closed = new Uint8Array(working.length), ends = new Uint8Array(working.length);
    for (let i = 0; i < working.length; i++) {
      if (free(start, working[i])) costs[i] = distance(start, working[i]);
      ends[i] = free(working[i], goal) ? 1 : 0;
    }
    let found = -1;
    for (let count = 0; count < working.length; count++) {
      let best = -1, cost = Infinity;
      for (let i = 0; i < working.length; i++) {
        const value = costs[i] + distance(working[i], goal);
        if (!closed[i] && value < cost) { best = i; cost = value; }
      }
      if (best < 0) break;
      closed[best] = 1; stats.expanded++; stats.lastExpanded++;
      if (ends[best]) { found = best; break; }
      for (let i = 0; i < working.length; i++) {
        if (closed[i]) continue;
        const next = costs[best] + distance(working[best], working[i]);
        if (next + EPS < costs[i] && bodyClear(working[best], working[i]) && (best < nodes.length && i < nodes.length ? edge(best, i)&&fixtureClear(working[best],working[i]) : clear(working[best], working[i]))) { costs[i] = next; parent[i] = best; }
      }
    }
    if (found < 0) return null;
    const path = [point(goal)];
    for (let i = found; i >= 0; i = parent[i]) path.push(point(working[i]));
    path.reverse(); return path;
  }
  return {clear, route, refreshFixtures, fixtureEscape, overlapsFixture:a=>!fixtureClear(a,a)};
}

/**
 * update({residents, locations, dt, speed, paused, hidden, heldIds, deferExitIds})
 * returns street rendering copies. locations is the complete canonical
 * residentInterior lookup (object or Map), NOT a lookup already transit-filtered.
 * Call once per presentation frame, also indoors, before filtering room/service
 * membership with isInTransit(id). No reset on scene changes; reset on load only.
 *
 * deferExitIds optionally retains an indoor departure until the observed room
 * renderer reaches its exit. Those IDs have phase "deferred", no street copy,
 * and isInTransit=true. Release on room exit/change. There is deliberately no
 * timeout that could duplicate an actor still owned by that interior renderer.
 * Use ownsStreet(id) to remove old room ghosts only after actual ownership moves.
 *
 * Initial/new residents start at their existing canonical location, without an
 * artificial entrance parade. Unreachable doors keep arrivals visible and report
 * the building ID in stats.blockedBuildings. The graph, actors and searches are
 * bounded. Door ownership is FIFO, except a body already at a threshold gets
 * clearance priority. "queued-exit" remains interior-owned until a free exit
 * corridor is reserved; never remove its room ghost before ownsStreet is true.
 * Waiting and detours only change rendering copies, never canonical movement.
 * Initial source overlaps are reported and resolved by short, monotonic outward
 * steps. That exception applies only to those original pairs, never new overlap.
 */
export function createStreetTransitions({catalog, isWalkable, routeObstacles, exactObstacles, radius = .31, maxActors = 64, maxSearches = 2, crowdRelief = false, parkSeats = [], publicRestAreas = [], pendingArrivals = [], pendingDepartures = []} = {}) {
  if (!Array.isArray(catalog?.buildings)) throw new TypeError('An interior catalog is required.');
  if (isWalkable !== undefined && typeof isWalkable !== 'function') throw new TypeError('isWalkable must be a function.');
  radius = clamp(Number(radius) || .31, .22, .36);
  maxActors = Math.floor(clamp(Number(maxActors) || 64, 1, 64));
  maxSearches = Math.floor(clamp(Number(maxSearches) || 2, 1, 4));
  // Geometry is immutable for an engine's lifetime. Recreate after city changes.
  const buildings = catalog.buildings.map(b => ({...b, door: b.door && {...b.door}}));
  const stats = {searches: 0, expanded: 0, lastSearches: 0, lastExpanded: 0, graphNodes: 0, dynamicNodes: 0, initialOverlaps: [], separationSteps: 0, reliefSteps: 0, fixtureRecoveries: 0, exitRetargets:0, repeatDetours:0};
  const nav = navigation(buildings, radius, isWalkable, stats,routeObstacles,exactObstacles), actors = new Map(), blocked = new Map(), doors = new Map(), gates = new Map();
  const clearance = radius * 2 + .025;
  const benches=Array.isArray(parkSeats)?parkSeats.filter(s=>typeof s?.id==='string'&&typeof s.spaceId==='string'&&finite(s)&&finite(s.approach)&&Number.isFinite(s.yaw)&&Number.isFinite(s.seatHeight)).slice(0,16):[];
  const publicRestBounds=new Map((Array.isArray(publicRestAreas)?publicRestAreas:[]).slice(0,12).filter(a=>
    typeof a?.id==='string'&&[a.bounds?.minX,a.bounds?.maxX,a.bounds?.minZ,a.bounds?.maxZ].every(Number.isFinite)).map(a=>[a.id,{...a.bounds}]));
  const withinRestArea=(p,b)=>b&&p.x>b.minX+.65&&p.x<b.maxX-.65&&p.z>b.minZ+.65&&p.z<b.maxZ-.65;
  let nextTicket = 1;
  const portalByVenue=new Map();
  const portals=buildings.flatMap(b=>[{id:b.id,door:b.door,buildingId:b.id},
    ...(b.storefronts||[]).map(f=>({id:b.id+':'+f.venueId,door:f.door,venueId:f.venueId,buildingId:b.id}))]);
  const portalFor=loc=>loc?.type==='venue'?portalByVenue.get(loc.buildingId+':'+loc.venueId)||loc.buildingId:loc?.buildingId;
  const doorLanes=door=>{
    const planar=(forward,lateral)=>({x:door.x-Math.sin(door.yaw)*forward+Math.cos(door.yaw)*lateral,
      z:door.z+Math.cos(door.yaw)*forward+Math.sin(door.yaw)*lateral});
    return [1.8,1.5,1.2,.9,.6,.35].flatMap(forward=>[0,.28,-.28,.60,-.60].map(lateral=>planar(forward,lateral)));
  };
  for (const b of portals) {
    if(b.venueId)portalByVenue.set(b.id,b.id);
    const door = b.door;
    if (!finite(door) || !Number.isFinite(door.yaw) || !nav.clear(door)) { blocked.set(b.id, 'unsafe threshold'); continue; }
    // The catalog's player standing point may be too close to a neighboring
    // tower for a body-sized actor, particularly building-14. Shorten outward
    // clearance, never move the authored threshold or cross a collider.
    const approach = doorLanes(door).find(p => nav.clear(door,p));
    if (!approach) { blocked.set(b.id, 'unsafe exterior approach'); continue; }
    doors.set(b.id, {door: {...door}, approach,buildingId:b.buildingId,sealed:false}); gates.set(b.id, {ownerId: null});
  }
  const inTransit = a => a && !['inside', 'street'].includes(a.phase);
  const onStreet = a => a && !['inside', 'deferred', 'queued-exit'].includes(a.phase);
  const readLocation = (locations, id) => {
    const loc = locations instanceof Map ? locations.get(id) : locations?.[id];
    return loc && typeof loc.buildingId === 'string' ? {...loc} : null;
  };
  const resumeArrivals=new Map((Array.isArray(pendingArrivals)?pendingArrivals:[]).slice(0,maxActors)
    .filter(a=>typeof a?.id==='string'&&typeof a.destination==='string'&&finite(a)&&
      a.x>=-65&&a.x<=65&&a.z>=-105&&a.z<=32).map(a=>[a.id,{...a}]));
  const resumeDepartures=new Map((Array.isArray(pendingDepartures)?pendingDepartures:[]).slice(0,maxActors)
    .filter(a=>typeof a?.id==='string'&&typeof a.planKey==='string'&&a.planKey.length>0&&a.planKey.length<=240&&finite(a)&&
      a.x>=-65&&a.x<=65&&a.z>=-105&&a.z<=32).map(a=>[a.id,{id:a.id,planKey:a.planKey,x:a.x,z:a.z}]));
  function pendingDepartureSnapshot(locations) {
    const rows=new Map();
    for(const a of resumeDepartures.values())if(!readLocation(locations,a.id))rows.set(a.id,{...a});
    for(const a of actors.values()){
      const planKey=a.source?.plan?.key;
      if(a.phase==='leaving'&&!readLocation(locations,a.id)&&typeof planKey==='string'&&planKey.length>0&&planKey.length<=240)
        rows.set(a.id,{id:a.id,planKey,x:a.x,z:a.z});
    }
    return [...rows.values()].slice(0,maxActors);
  }
  function pendingEntrySnapshot(locations) {
    // Safe to save before the first render; never run a presentation frame from save().
    const rows=new Map();
    for(const a of resumeArrivals.values())
      if(a.destination===locationKey(readLocation(locations,a.id)))rows.set(a.id,{...a});
    for(const a of actors.values()){
      if(!onStreet(a))continue;
      const loc=readLocation(locations,a.id);
      if(loc)rows.set(a.id,{id:a.id,destination:locationKey(loc),x:a.x,z:a.z});
    }
    return [...rows.values()].slice(0,maxActors);
  }
  function makeActor(n, loc) {
    const leaving=resumeDepartures.get(n.id);
    resumeDepartures.delete(n.id);
    const depart=!loc&&leaving?.planKey===n.plan?.key&&leaving&&distance(leaving,n)<=18&&nav.clear(leaving)?leaving:null;
    const candidate=resumeArrivals.get(n.id);
    resumeArrivals.delete(n.id);
    const retry=loc&&candidate?.destination===locationKey(loc)?candidate:null;
    // A fixture can move between saves. Keep the arrival unconfirmed, but
    // don't restore an old coordinate inside newly added collision geometry.
    const origin=retry&&nav.clear(retry)?retry:depart||n;
    return {id: n.id, source: n, phase: retry?'entering':loc?'inside':depart?'leaving':'street', location: loc,
      x: origin.x, z: origin.z, heading: Number.isFinite(n.heading) ? n.heading : 0,
      route: null, routeKey: '', retry: 0, time: 0, walking: false, gait:createWalkKinematics(), exitPoint: null, gateId: null, ticket: 0, queuePoint: null, gateWait:0, gateBackoff:0, jam:0, crowdedFor:0, bypass:null, travelSample:null, safeAnchor:null, stroll:null, bench:null, benchRetry:0, fixtureRetry:0, relief:0, tight:false, recovering:false, initialConflicts: new Set()};
  }
  function release(a) {
    const gate = gates.get(a.gateId);
    if (gate?.ownerId === a.id) gate.ownerId = null;
    a.gateId = null; a.ticket = 0; a.gateWait=0; a.gateBackoff=0; a.queuePoint = null; a.route = null; a.routeKey = ''; a.retry = 0;
  }
  function gateRequest(a, buildingId) {
    if (a.gateId === buildingId) return;
    release(a); a.gateId = buildingId; a.ticket = nextTicket++;
  }
  let currentFixtures;const fixtureRecovery=new Set();
  function candidates(entry, waiting) {
    const {door, approach} = entry, normal = {x: -Math.sin(door.yaw), z: Math.cos(door.yaw)}, tangent = {x: Math.cos(door.yaw), z: Math.sin(door.yaw)}, out = [];
    for (const depth of waiting ? [.85, 0, 1.7, 2.55, 3.4] : [.85, 0]) {
      const offsets = waiting ? Array.from({length: 32}, (_, i) => (i % 2 ? -1 : 1) * (1.05 + Math.floor(i / 2) * .78)) : depth ? [0, 1.05, -1.05] : [1.05, -1.05];
      for (const side of offsets) {
        const p = {x: approach.x + normal.x * depth + tangent.x * side, z: approach.z + normal.z * depth + tangent.z * side};
        if (nav.clear(p) && segmentDistance(door, approach, p) >= clearance + .1) out.push(p);
      }
    }
    return out;
  }
  function render(a, frozen) {
    const n = a.source, slow=a.travelSample&&a.time-a.travelSample.at>.85&&a.routeKey!=='street-bypass';
    const moving = a.walking && !frozen&&!slow;
    const bench=a.bench;
    return {...n, plan: n.plan && {...n.plan}, route: (n.route || []).map(point),
      destination: n.destination && {...n.destination}, x: a.x, z: a.z, heading: a.heading,
      interior: false, walking: moving, motionPhase: a.phase === 'entering' ? 'arriving' : a.phase,
      streetTransitionPhase: a.phase,
      streetAccessPortal: ['entering','access-blocked'].includes(a.phase)?portalFor(a.location)??null:null,
      ...(a.phase==='access-blocked'?{physicalAccessBlocked:true}:{}), motionTime: a.time, ...walkPoseFields(a.gait),
      ...(inTransit(a) ? {activityPose: moving ? 'walk' : 'idle', activityStationId: null} : {}),
      ...(a.stroll?.goal&&!a.stroll.arrived&&moving?{publicStroll:true}: {}),
      ...(a.stroll?.arrived&&!moving?{publicLookout:true}:{}),
      ...(moving&&a.routeKey==='street-bypass'?{streetDetour:true}:{}),
      ...(!frozen&&!n.held&&!moving&&(a.jam>=.45||slow)&&(n.walking||n.route?.length||inTransit(a))?{streetWaiting:true}:{}),
      ...(bench?{seatId:bench.seat.id,...(bench.seated?{x:bench.seat.x,z:bench.seat.z,heading:-bench.seat.yaw+Math.PI,
       walking:false,activityPose:'sit-social',seatHeight:bench.seat.seatHeight}: {})}: {})};
  }
  // A long-lived save may contain an outdoor coordinate that was valid
  // before a bench, planter, or storefront moved. Recover only the visible
  // body, without moving the authoritative resident or writing its save.
  function nearbyClear(origin, accepts, maxDistance=2.4) {
    for (const d of [.36,.65,1,1.45,1.95,2.4]) {
      if(d>maxDistance)break;
      for(let i=0;i<12;i++){
        const angle=Math.PI*2*i/12,p={x:origin.x+Math.cos(angle)*d,z:origin.z+Math.sin(angle)*d};
        if(accepts(p))return p;
      }
    }
    return null;
  }
  function update({residents = [], locations = {}, dt = 0, speed = 1, walkPaceScale = 1, paused = false, hidden = false, heldIds = [], deferExitIds = [], escortGoal = null, escortExitId = null, playerSeatId=null, playerPosition=null, thresholdLuggage=[], publicRestHoldIds=[]} = {}) {
    const fixtures=nav.refreshFixtures();
    if(exactObstacles&&fixtures!==currentFixtures){
      currentFixtures=fixtures;
      for(const [id,entry] of doors){
        entry.exitPoints=null;entry.waitPoints=null;
        const approach=nav.clear(entry.door)?doorLanes(entry.door).find(p=>nav.clear(entry.door,p)):null;
        entry.sealed=!approach;
        if(approach){entry.approach=approach;if(blocked.get(id)==='threshold obstructed by a street fixture')blocked.delete(id);}
        else {blocked.set(id,'threshold obstructed by a street fixture');gates.get(id).ownerId=null;}
      }
      fixtureRecovery.clear();
      if(crowdRelief)for(const a of actors.values())if(onStreet(a)&&nav.overlapsFixture(a)){a.fixtureRetry=0;fixtureRecovery.add(a.id);}
    }
    const canonical = new Map(residents.filter(n => n && typeof n.id === 'string' && finite(n)).map(n => [n.id, n]));
    const held = new Set(heldIds || []), restHeld=new Set(publicRestHoldIds||[]), deferred = new Set(deferExitIds || []);
    const frozen = !!paused || !!hidden, elapsed = !frozen && Number.isFinite(dt) ? clamp(dt, 0, .25) * (speed === 4 ? 4 : 1) : 0;
    const stopped = a => frozen || held.has(a.id) || a.source.held === true;
    stats.lastSearches = 0; stats.lastExpanded = 0;
    for (const [id, a] of actors) if (!canonical.has(id)) { release(a); actors.delete(id); }
    for (const [id, n] of canonical) if (!actors.has(id) && actors.size < maxActors) {
      const a = makeActor(n, readLocation(locations, id));
      if(crowdRelief&&onStreet(a)&&!nav.clear(a)){
        const safe=nearbyClear(a,p=>nav.clear(p)&&[...actors.values()].every(other=>!onStreet(other)||distance(p,other)>=clearance-EPS));
        if(safe){a.x=safe.x;a.z=safe.z;}
      }
      if (onStreet(a)) for (const other of actors.values()) if (onStreet(other) && distance(a, other) < clearance - EPS) {
        a.initialConflicts.add(other.id); other.initialConflicts.add(id);
        if (stats.initialOverlaps.length < 64) stats.initialOverlaps.push([id, other.id]);
      }
      actors.set(id, a);
    }
    // Reconcile every request before granting any door. Array order cannot make
    // a new departure materialize on top of an arrival already at its threshold.
    for (const [id, a] of actors) {
      const n = canonical.get(id), loc = readLocation(locations, id); a.source = n; a.walking = false; a.desired = loc;
      if (stopped(a)) continue;
      a.time += elapsed; a.benchRetry=Math.max(0,a.benchRetry-elapsed); a.retry = Math.max(0, a.retry - elapsed);a.fixtureRetry=Math.max(0,a.fixtureRetry-elapsed);a.gateBackoff=Math.max(0,a.gateBackoff-elapsed);
      if (['inside', 'deferred', 'queued-exit'].includes(a.phase)) {
        // Rooms behind the same hall can share the indoor link. Two
        // storefronts in the same building do not share an entrance.
        if (loc&&portalFor(loc)===portalFor(a.location)) { release(a); a.phase = 'inside'; a.location = loc; }
        else {
          a.phase = deferred.has(id) ? 'deferred' : 'queued-exit';
          const departurePortal=portalFor(a.location),exit=doors.get(departurePortal);
          if(a.phase==='deferred'||!exit||exit.sealed)release(a);else gateRequest(a,departurePortal);
        }
        continue;
      }
      if (a.exitPoint||a.bench?.seated) continue;
      if (loc) {
        const arrivalPortal=portalFor(loc),entrance=doors.get(arrivalPortal);
        if(!entrance||entrance.sealed){
          if(a.phase!=='access-blocked'||a.gateId)release(a);
          a.phase='access-blocked';a.location=loc;continue;
        }
        if (a.phase !== 'entering' || locationKey(loc) !== locationKey(a.location)) { release(a); a.phase = 'entering'; a.location = loc; }
        gateRequest(a,arrivalPortal);
      } else if (a.phase === 'entering'||a.phase==='access-blocked') { release(a); a.phase = 'leaving'; }
    }
    const eligibleAt = new Map();
    if(!frozen)for(const a of actors.values())if(a.gateId&&!stopped(a)&&!a.gateBackoff){
      if(!eligibleAt.has(a.gateId))eligibleAt.set(a.gateId,[]);
      eligibleAt.get(a.gateId).push(a);
    }
    for (const [buildingId, gate] of gates) {
      if (frozen||doors.get(buildingId).sealed) continue;
      const entry = doors.get(buildingId), owner = actors.get(gate.ownerId), requests=eligibleAt.get(buildingId)||[];
      const inThreshold=n=>onStreet(n)&&segmentDistance(entry.door,entry.approach,n)<clearance+.1;
      const atReadyPoint=n=>onStreet(n)&&distance(n,entry.approach)<2.15&&nav.clear(n,entry.approach);
      if (!owner || owner.gateId !== buildingId || (stopped(owner) && !owner.exitPoint && !inThreshold(owner))) gate.ownerId = null;
      // Don't reserve a doorway from the other side of the avenue if somebody
      // is already ready at it, or can leave through a clear passage now.
      const exitReady=crowdRelief&&requests.some(n=>n.phase==='queued-exit')&&
        ![...actors.values()].some(n=>inThreshold(n));
      const priority=n=>inThreshold(n)?0:crowdRelief&&exitReady&&n.phase==='queued-exit'?1:
        crowdRelief&&atReadyPoint(n)?2:3;
      const muchCloserArrival=(n,current)=>n.phase==='entering'&&current.phase==='entering'&&
        distance(n,entry.approach)+16<distance(current,entry.approach);
      if(crowdRelief&&gate.ownerId&&owner&&!owner.exitPoint&&!inThreshold(owner)&&requests.some(n=>n!==owner&&
        (priority(n)<priority(owner)||priority(n)===priority(owner)&&muchCloserArrival(n,owner)))){
        owner.gateWait=0;owner.gateBackoff=.9;owner.route=null;owner.routeKey='';owner.retry=0;
        gate.ownerId=null;
      }
      // A blocked owner away from the door must not reserve the only passage
      // forever. Keep ownership for a body already traversing the threshold.
      if(gate.ownerId&&owner&&!owner.exitPoint&&owner.gateWait>3.8&&
       (!onStreet(owner)||segmentDistance(entry.door,entry.approach,owner)>clearance+.1)&&
       requests.some(a=>a!==owner)){
        owner.ticket=nextTicket++;owner.gateWait=0;owner.gateBackoff=1.25;owner.route=null;owner.routeKey='';owner.retry=0;
        gate.ownerId=null;
      }
      if (!gate.ownerId && !frozen) {
        requests.sort((a,b)=>priority(a)-priority(b)||a.ticket-b.ticket||a.id.localeCompare(b.id));
        gate.ownerId = requests.find(a=>!a.gateBackoff)?.id || null;
      }
    }
    const thresholdOccupants=crowdRelief?[
      ...(finite(playerPosition)?[point(playerPosition)]:[]),
      ...(Array.isArray(thresholdLuggage)?thresholdLuggage.slice(0,24).filter(finite).map(point):[])
    ]:[];
    const thresholdClear=(entry,from=entry?.door,to=entry?.approach,escape=false)=>!entry||thresholdOccupants.every(p=>
      segmentDistance(entry.door,entry.approach,p)>=clearance-EPS||
      segmentDistance(from,to,p)>=clearance-EPS||
      (escape&&distance(from,p)<clearance&&(from.x-p.x)*(to.x-from.x)+(from.z-p.z)*(to.z-from.z)>EPS));
    const swept = [];
    const bodiesFor = a => [...actors.values()].filter(b => b.id !== a.id && onStreet(b));
    const nearSegment=(from,to,p,gap)=>p.x>Math.min(from.x,to.x)-gap&&p.x<Math.max(from.x,to.x)+gap&&
      p.z>Math.min(from.z,to.z)-gap&&p.z<Math.max(from.z,to.z)+gap;
    const bodyGap=a=>a.relief>0?(a.tight?.18:.39):clearance;
    const bodyClear = (a, from, to = from, bodies = bodiesFor(a)) => bodies.every(p=>{
      if(!nearSegment(from,to,p,clearance))return true;
      if(a.recovering){
        const d=distance(from,p);
        if(d<clearance-EPS)return (from.x-p.x)*(to.x-from.x)+(from.z-p.z)*(to.z-from.z)>=-EPS;
        return segmentDistance(from,to,p)>=clearance-EPS;
      }
      return segmentDistance(from,to,p)>=bodyGap(a)-EPS;
    }) && swept.every(s => s.id === a.id || sweptDistance(from, to, s.a, s.b) >= bodyGap(a) - EPS);
    function updateCrowdRelief(a,goal,bodies,entry){
      if(!crowdRelief)return;
      const tooNear=bodies.some(b=>distance(a,b)<clearance-EPS);
      if(a.relief>0){
        a.relief=Math.max(0,a.relief-elapsed);
        // While separating the pair, allow only recovery up to the usual gap.
        if(!a.relief&&tooNear){a.relief=.15;a.recovering=true;}
        if(!tooNear)a.recovering=false;
        return;
      }
      if(!goal||distance(a,goal)<.35||a.jam<2.5||!elapsed)return;
      const threshold=entry&&segmentDistance(entry.door,entry.approach,a)<.9;
      const nearby=bodies.filter(b=>distance(a,b)<2.6);
      // In a two-person standoff the same yielding rule applies, but only
      // the door owner can use it in the threshold (ownership never changes).
      const owner=gates.get(a.gateId)?.ownerId===a.id;
      if(threshold&&!owner||!nearby.length||bodies.some(b=>b.relief>0&&distance(a,b)<3.2))return;
      if(!nav.clear(a,goal)&&!nearby.some(b=>segmentDistance(a,goal,b)<clearance))return;
      a.tight=nearby.length===1||a.crowdedFor>=4.5;
      a.relief=a.tight?2.8:1.8;a.recovering=false;a.retry=0;a.route=null;
    }
    const free = (a, from, to = from, bodies) => nav.clear(from, to) && bodyClear(a, from, to, bodies);
    function separateInitial(a, bodies, conflicts) {
      if (!elapsed) return;
      const budget = elapsed * (a.phase === 'entering' ? 1.55 : 2.1);
      const step = Math.min(.12, budget, Math.max(...conflicts.map(b => clearance - distance(a, b))) + .01);
      let dx = 0, dz = 0;
      for (const b of conflicts) {
        const d = distance(a, b);
        if (d > EPS) { dx += (a.x - b.x) / d; dz += (a.z - b.z) / d; }
        else dx += a.id.localeCompare(b.id) < 0 ? -1 : 1;
      }
      const direction = Math.atan2(dz, dx); let best = null, gain = 0;
      for (const scale of [1, .5, .25]) for (let i = 0; i < 24; i++) {
        const angle = direction + i * Math.PI / 12;
        const p = {x: a.x + Math.cos(angle) * step * scale, z: a.z + Math.sin(angle) * step * scale};
        if (!nav.clear(a, p)) continue;
        const safe = bodies.every(b => {
          const d = distance(a, b);
          if (d >= clearance - EPS || !a.initialConflicts.has(b.id)) return segmentDistance(a, p, b) >= clearance - EPS;
          // A nonnegative derivative makes squared distance nondecreasing for
          // the entire segment, rather than merely checking its endpoints.
          return (a.x - b.x) * (p.x - a.x) + (a.z - b.z) * (p.z - a.z) >= -EPS && distance(p, b) >= d - EPS;
        }) && swept.every(s => {
          if (s.id === a.id) return true;
          const startGap = segmentDistance(s.a, s.b, a);
          const required = a.initialConflicts.has(s.id) && startGap < clearance ? startGap : clearance;
          return sweptDistance(a, p, s.a, s.b) >= required - EPS;
        });
        if (!safe) continue;
        const improvement = conflicts.reduce((sum,b)=>sum+distance(p,b)-distance(a,b),0);
        if (improvement > gain + EPS) { best = p; gain = improvement; }
      }
      if (!best) return;
      swept.push({id: a.id, a: point(a), b: point(best), initialSeparation: true});
      a.heading=Math.atan2(best.x-a.x,best.z-a.z);
      noteWalkingDistance(a.gait,distance(a,best),elapsed,a.source.height);a.x=best.x;a.z=best.z;
      a.walking = true; a.route = null; a.routeKey = ''; a.retry = 0; stats.separationSteps++;
    }
    // The shortest safe presentation recovery preserves the authoritative
    // route. A held, paused or hidden actor never moves. Bound retries to two
    // bodies per frame and rotate failed ones so they cannot starve the rest.
    if(elapsed&&fixtureRecovery.size)for(const id of [...fixtureRecovery].slice(0,2)){
      const a=actors.get(id);fixtureRecovery.delete(id);
      if(!onStreet(a)||!nav.overlapsFixture(a))continue;
      if(stopped(a)||a.fixtureRetry>0){fixtureRecovery.add(id);continue;}
      const bodies=bodiesFor(a);
      const safe=nearbyClear(a,p=>nav.fixtureEscape(a,p)&&bodies.every(b=>
        distance(p,b)>=clearance-EPS&&segmentDistance(a,p,b)>=Math.min(clearance,distance(a,b))-EPS));
      if(!safe){a.fixtureRetry=.65;fixtureRecovery.add(id);continue;}
      a.x=safe.x;a.z=safe.z;a.route=null;a.routeKey='';a.retry=0;a.jam=0;a.gait.speed=0;
      stats.fixtureRecoveries++;
    }
    // The canonical anchoring plan makes the walk to a known garden. The
    // presentation owns only a short final approach to a fixture-backed bench.
    // Seats are exclusive, including the one occupied by the player.
    if(benches.length){
      const nearPlayer=(p,gap=.8)=>finite(playerPosition)&&distance(playerPosition,p)<gap;
      const planFits=a=>a.phase==='street'&&!a.desired&&!a.exitPoint&&a.id!==escortGoal?.id&&
        a.source.plan?.kind==='leisure'&&a.source.plan?.parkPause===true&&a.source.plan.stage!=='closed-venue'&&typeof a.source.plan.pocketPark==='string';
      if(elapsed)for(const a of actors.values()){
        const b=a.bench;
        if(!b||stopped(a))continue;
        if(planFits(a)&&!a.source.walking&&!a.source.route?.length&&a.source.plan.key===b.key&&b.seat.id!==playerSeatId&&nav.clear(b.seat.approach)&&a.jam<5)continue;
        if(b.seated&&(nearPlayer(b.seat.approach,clearance)||bodiesFor(a).some(other=>distance(other,b.seat.approach)<clearance-EPS)))continue;
        a.bench=null;a.route=null;a.routeKey='';a.retry=0;a.gait.speed=0;a.benchRetry=2;
      }
      const taken=new Set([playerSeatId,...[...actors.values()].map(a=>a.bench?.seat.id)]);
      if(elapsed)for(const a of [...actors.values()].sort((a,b)=>a.id.localeCompare(b.id))){
        if(stopped(a)||restHeld.has(a.id)||a.source.busy||a.bench||a.benchRetry>0||!planFits(a)||a.source.walking||a.source.route?.length||
         !finite(a.source.destination)||distance(a,a.source.destination)>.4||distance(a.source,a.source.destination)>.15)continue;
        const seat=benches.filter(s=>s.spaceId===a.source.plan.pocketPark&&!taken.has(s.id)&&!nearPlayer(s.approach)&&nav.clear(s.approach))
         .sort((x,y)=>distance(a,x.approach)-distance(a,y.approach)||x.id.localeCompare(y.id))[0];
        if(seat){taken.add(seat.id);a.bench={seat,key:a.source.plan.key,seated:false};a.route=null;a.retry=0;}
      }
    }
    const ordered = [...actors.values()].sort((a, b) => (gates.get(a.gateId)?.ownerId === a.id ? 0 : 1) - (gates.get(b.gateId)?.ownerId === b.id ? 0 : 1) || (a.ticket || Infinity) - (b.ticket || Infinity) || a.id.localeCompare(b.id));
    for (const a of ordered) {
      if (stopped(a) || a.phase === 'inside' || a.phase === 'deferred' || a.bench?.seated) {a.repeatSample=null;continue;}
      const loc = a.desired, n = a.source, entry = doors.get(a.gateId), owner = gates.get(a.gateId)?.ownerId === a.id;
      const escort=a.id===escortGoal?.id&&finite(escortGoal)&&!loc&&!a.exitPoint&&a.phase==='street';
      // A presentation-only trip to a bench must not pull a speaker out
      // of their conversation. An actual new route or escort was already
      // allowed to release the seat above.
      if(a.bench&&(restHeld.has(n.id)||n.busy)){
        a.repeatSample=null;noteWalkingDistance(a.gait,0,elapsed,n.height);continue;
      }
      const realStreetTrip=!loc&&!a.gateId&&!a.exitPoint&&!escort&&!a.bench&&!restHeld.has(n.id)&&n.walking&&finite(n.route?.[0]);
      if(!realStreetTrip){a.travelSample=null;a.repeatSample=null;}
      else if(elapsed&&crowdRelief)a.repeatSample=sampleStreetRepeat(a.repeatSample,{position:a,goal:n.route[0],plan:n.plan?.key,time:a.time});
      if(realStreetTrip&&(a.travelSample?.plan!==n.plan?.key||!a.travelSample||distance(a,a.travelSample)>.16))
        a.travelSample={...point(a),at:a.time,plan:n.plan?.key};
      const slowTrip=a.travelSample&&a.time-a.travelSample.at>.85;
      if(a.bypass&&(a.bypass.plan!==n.plan?.key||!n.walking&&!n.route?.length||loc||a.gateId||escort||a.bench||restHeld.has(n.id)))a.bypass=null;
      const p=n.plan,bounds=publicRestBounds.get(p?.pocketPark||p?.place);
      const strollAllowed=!!(p?.key&&(p.outdoor||p.place==='place'&&p.outdoor!==false)&&['leisure','social'].includes(p.kind)&&!p.meetingId&&!p.companionId&&
        !p.leisureActivity&&!p.outreachStation&&!p.serviceInterior&&(!p.directorTag||p.directorTag==='visit')&&p.stage!=='closed-venue'&&
        !n.walking&&!n.route?.length&&!n.busy&&!restHeld.has(n.id)&&!loc&&!a.exitPoint&&!escort&&!a.bench&&a.phase==='street'&&
        !a.gateId&&!a.initialConflicts.size&&withinRestArea(a,bounds)&&withinRestArea(n,bounds));
      if(!strollAllowed){
        if(a.stroll?.goal&&a.routeKey==='public-stroll'){a.route=null;a.routeKey='';a.retry=0;}
        if(restHeld.has(n.id)&&a.stroll?.key===p?.key){
          a.stroll.goal=null;a.stroll.arrived=false;a.stroll.seconds=0;
        }else a.stroll=null;
      }else if(a.stroll?.key!==p.key){
        a.stroll={key:p.key,seconds:0,legs:0,goal:null,arrived:false};
      }
      const stroll=a.stroll;
      if(restHeld.has(n.id)&&stroll&&!n.walking&&!n.route?.length){
        noteWalkingDistance(a.gait,0,elapsed,n.height);continue;
      }
      // A long public break alternates observation and short walks. Each new
      // lookout stays near the original anchor, not relative to the last one.
      if(strollAllowed&&elapsed&&(!stroll.goal||stroll.arrived)){
        const offset=[...a.id].reduce((v,c)=>(v*33+c.charCodeAt(0))%16,0);
        stroll.seconds+=elapsed;
        const pause=stroll.legs?19+(offset%6):18;
        if(stroll.seconds>=pause){
          const bodies=bodiesFor(a);
          if(finite(playerPosition))bodies.push({...point(playerPosition),id:'player'});
          let next=null;
          for(let i=0;i<16;i++){
            const angle=(i+offset+stroll.legs*5)*Math.PI/8,step=1.7;
            const q={x:n.x+Math.cos(angle)*step,z:n.z+Math.sin(angle)*step};
            if(distance(a,q)<1.05||!withinRestArea(q,bounds)||benches.some(s=>distance(q,s.approach)<1.2)||
             [...doors.values()].some(d=>segmentDistance(a,q,d.approach)<1.35)||
             [...actors.values()].some(b=>b!==a&&((b.stroll?.goal&&distance(q,b.stroll.goal)<1.25)||
              (b.source.plan?.leisureActivity&&finite(b.source.destination)&&segmentDistance(a,q,b.source.destination)<2)))||
             !free(a,a,q,bodies))continue;
            next=q;break;
          }
          if(next){stroll.goal=next;stroll.arrived=false;stroll.seconds=0;stroll.legs=(stroll.legs+1)%64||16;}
          else stroll.seconds=pause-3;
        }
      }
      if(strollAllowed&&stroll?.arrived){a.jam=0;noteWalkingDistance(a.gait,0,elapsed,n.height);continue;}
      if(!escort&&!a.bench&&!stroll?.goal&&a.phase==='street'&&!loc&&!a.exitPoint&&a.relief===0&&a.initialConflicts.size===0&&
         Math.abs(a.x-n.x)<EPS&&Math.abs(a.z-n.z)<EPS){
        a.jam=0;a.crowdedFor=0;noteWalkingDistance(a.gait,0,elapsed,n.height);continue;
      }
      const bodies = bodiesFor(a);
      if((a.bench||stroll?.goal||a.bypass)&&finite(playerPosition))bodies.push({...point(playerPosition),id:'player'});
      if (a.phase === 'queued-exit') {
        if (!owner || !entry || !thresholdClear(entry,entry.door,entry.approach) || !free(a, entry.door, entry.approach, bodies)){if(owner)a.gateWait+=elapsed;continue;}
        const queueTargets = [...actors.values()].filter(b => b.id !== a.id && b.queuePoint).map(b => b.queuePoint);
        const clearPoint = (entry.exitPoints ||= candidates(entry, false)).find(p => queueTargets.every(q => distance(p, q) >= clearance + .05) && free(a, entry.approach, p, bodies));
        if (!clearPoint){a.gateWait+=elapsed;continue;}
        a.x=entry.door.x;a.z=entry.door.z;a.heading=entry.door.yaw+Math.PI;a.gait.speed=0;
        a.phase = 'leaving'; a.exitPoint = clearPoint; a.route = [point(entry.approach), point(clearPoint)]; a.routeKey = 'exit'; a.retry = 0;
      }
      if (!onStreet(a)) continue;
      const conflicts = bodies.filter(b => a.initialConflicts.has(b.id) && distance(a, b) < clearance - EPS);
      if (conflicts.length) { separateInitial(a, bodies, conflicts); continue; }
      let goal, key, finishDoor = false;
      if (a.exitPoint) {
        if(entry&&elapsed&&!nav.clear(a.exitPoint)&&a.time>=(a.exitRecheck||0)){
          // The threshold crossing has already started. If construction
          // covers its destination, keep that same crossing and find a
          // clear nearby exit instead of chasing the stale point forever.
          a.exitRecheck=a.time+.75;
          const replacement=(entry.exitPoints ||= candidates(entry,false)).find(p=>
            ![...actors.values()].some(b=>b!==a&&b.queuePoint&&distance(p,b.queuePoint)<clearance+.05)&&free(a,a,p,bodies));
          if(replacement){a.exitPoint=replacement;a.route=[point(replacement)];a.routeKey='exit';a.retry=0;stats.exitRetargets++;}
        }
        goal = a.exitPoint; key = 'exit';
      }
      else if (loc && owner && entry) { goal = entry.approach; key = 'entry:' + locationKey(loc); finishDoor = true; a.queuePoint = null; }
      else if (loc && entry) {
        if (!a.queuePoint || !nav.clear(a.queuePoint)) {
          const reservations = [...actors.values()].filter(b => b.id !== a.id).flatMap(b => [b.queuePoint, b.exitPoint].filter(Boolean));
          a.queuePoint = (entry.waitPoints ||= candidates(entry, true)).find(p => reservations.every(q => distance(p, q) >= clearance + .05) && bodyClear(a, p, p, bodies)) || null;
        }
        goal = a.queuePoint; key = 'queue:' + a.gateId;
      } else if(loc&&a.phase==='access-blocked'){
        // No waiting ticket at an aperture the world has physically closed.
        // Stand on the visible footway already reached; do not mark indoors.
        a.jam=0;noteWalkingDistance(a.gait,0,elapsed,n.height);continue;
      } else if (strollAllowed&&stroll?.goal&&!loc) {goal=stroll.goal;key='public-stroll';}
      else if (a.bench&&!loc) { goal=a.bench.seat.approach;key='park-seat:'+a.bench.seat.id; }
      else if (!loc) {
        goal = escort?escortGoal:n; key = escort?'escort:'+Math.round(goal.x*2)+':'+Math.round(goal.z*2):'catchup';
        // The authoritative walker can be slightly ahead and on the other
        // side of a body. Catch a nearby future waypoint when its exact
        // current position is temporarily occupied instead of clogging the
        // entrance. This never changes the resident's actual destination.
        if(!escort&&crowdRelief&&!nav.clear(n)){
          const c=a.safeAnchor;
          const reuse=c?.fixtures===fixtures&&distance(n,c.origin)<.32&&free(a,c.point,c.point,bodies)?c.point:null;
          const safe=reuse||nearbyClear(n,p=>free(a,a,p,bodies))||nearbyClear(n,p=>free(a,p,p,bodies));
          if(safe&&!reuse)a.safeAnchor={fixtures,origin:point(n),point:safe};
          if(safe){goal=safe;key='clear-anchor:'+safe.x.toFixed(2)+':'+safe.z.toFixed(2);}
        }
        // Replan the presentation walk when the leading point is blocked or
        // the canonical goal is moving faster than a stuck visual body.
        const ahead=n.route?.[0],travelling=n.walking&&finite(ahead);
        const repeatPeers=a.repeatSample?.repeat?bodies.filter(b=>b.repeatSample?.repeat&&b.source?.walking&&
         !b.gateId&&distance(a,b)<2.8):[];
        const repeatYield=repeatPeers.length===1&&a.id.localeCompare(repeatPeers[0].id)>0;
        if(!escort&&crowdRelief&&!a.gateId&&!a.bench&&!stroll?.goal&&travelling&&key==='catchup'&&
           !restHeld.has(n.id)&&!a.bypass&&(a.jam>=.8||slowTrip||repeatYield)){
          const headingGoal=repeatYield?ahead:distance(a,n)>.55?n:ahead,span=distance(a,headingGoal);
          if(span>.55){
            const dx=(headingGoal.x-a.x)/span,dz=(headingGoal.z-a.z)/span;
            const side=a.id.charCodeAt(0)%2?1:-1,nearby=finite(playerPosition)?[...bodies,playerPosition]:bodies;
            for(const offset of [.85*side,-.85*side,1.35*side,-1.35*side]){
              const q={x:a.x+dx*.56-dz*offset,z:a.z+dz*.56+dx*offset};
              if([...doors.values()].some(d=>segmentDistance(a,q,d.approach)<1.1)||!free(a,a,q,nearby))continue;
              const forward={x:q.x+dx*.85,z:q.z+dz*.85};
              if(!free(a,q,forward,nearby))continue;
              a.bypass={plan:n.plan?.key,goal:q,until:a.time+2.4};
              if(repeatYield){a.repeatSample=null;stats.repeatDetours++;}
              break;
            }
          }
        }
        if(a.bypass&&a.time<=a.bypass.until&&distance(a,a.bypass.goal)>.035&&free(a,a,a.bypass.goal,finite(playerPosition)?[...bodies,playerPosition]:bodies)){
          goal=a.bypass.goal;key='street-bypass';
        }else if(a.bypass)a.bypass=null;
        if (key==='catchup'&&!free(a,n,n,bodies)&&n.walking&&Array.isArray(n.route)) {
          const ahead=n.route[0],len=ahead?distance(n,ahead):0;
          for (const shift of [1.2,.7]) {
            if(len<shift)continue;
            const p={x:n.x+(ahead.x-n.x)*shift/len,z:n.z+(ahead.z-n.z)*shift/len};
            if(distance(a,p)<5&&free(a,p,p,bodies)){goal=p;key='passing';break;}
          }
        }
      }
      // A resident staying outdoors can pick an adjacent waiting spot if the
      // canonical stopping point is occupied. Do not alter private doors or goals.
      if(key==='catchup'&&!n.walking&&goal&&!free(a,goal,goal,bodies)&&a.crowdedFor>2){
        const side=a.id.charCodeAt(0)%2?1:-1;
        for(let i=0;i<8;i++){
          const angle=i*Math.PI/4*side;
          const p={x:n.x+.84*Math.cos(angle),z:n.z+.84*Math.sin(angle)};
          if(free(a,a,p,bodies)){goal=p;key='stand-aside';break;}
        }
      }
      if(!goal){a.jam+=elapsed;noteWalkingDistance(a.gait,0,elapsed,n.height);continue;}
      updateCrowdRelief(a,goal,bodies,entry);
      if (!finishDoor && !a.exitPoint && distance(a, goal) < EPS) {
        a.jam=0;if(key!=='stand-aside'&&!key.startsWith('clear-anchor:'))a.crowdedFor=0;
        if(a.bench&&key.startsWith('park-seat:'))a.bench.seated=true;
        if(stroll&&key==='public-stroll')stroll.arrived=true;
        if (!loc) { release(a); a.phase = 'street'; a.location = null; }
        noteWalkingDistance(a.gait,0,elapsed,n.height);continue;
      }
      if (a.routeKey !== key) { a.route = null; a.retry = 0; }
      if (a.route?.length && !free(a, a, a.route[0], bodies)) { a.route = null; a.retry = .10; }
      // Rejoin moving canonical positions without ever snapping across another
      // body. A blocked ordinary street copy waits or takes a rendering detour.
      if (!loc && !a.exitPoint && free(a, a, goal, bodies)) { a.route = [point(goal)]; a.routeKey = key; }
      if (!a.route && !a.retry && stats.lastSearches < maxSearches) {
        a.route = nav.route(a, goal, bodies, swept.filter(s => s.id !== a.id),bodyGap(a)); a.routeKey = key;
        if (a.route && finishDoor) {
          if (free(a, goal, entry.door, bodies)) a.route.push(point(entry.door)); else a.route = null;
        }
        if (!a.route) { a.retry = bodies.length ? .3 : 1; if (loc && !nav.clear(a, goal) && !bodies.length) blocked.set(a.gateId||loc.buildingId, 'no safe route from street position'); }
      }
      const pace=escort?(escortGoal.pace||2.3):(a.phase==='entering'?1.55:2.1)*(Number.isFinite(walkPaceScale)?Math.min(1.15,Math.max(1,walkPaceScale)):1);
      let remaining=walkingBudget(a.gait,a,a.route,elapsed,pace,{stopAtEnd:!!(loc||a.exitPoint||escort||a.bench||!n.walking)}),segments=0,moved=0;
      while (remaining > EPS && a.route?.length && segments < 8) {
        // Do not cut the exact indoor/outdoor ownership crossing. Other
        // corners inherit precisely the same swept wall and body checks.
        if(!a.exitPoint&&!(finishDoor&&a.route.length<=2))roundWalkCorner(a,a.route,(from,to)=>free(a,from,to,bodies),{radius:.48});
        const to = a.route[0], d = distance(a, to);
        if (d < EPS) { a.route.shift(); continue; }
        const step = Math.min(remaining, d), p = {x: a.x + (to.x - a.x) * step / d, z: a.z + (to.z - a.z) * step / d};
        if (!thresholdClear(entry,a,p,true)||!free(a, a, p, bodies)) { a.route = null; a.retry = .3; break; }
        swept.push({id: a.id, a: point(a), b: point(p)});
        segments++;
        a.heading = Math.atan2(to.x - a.x, to.z - a.z); a.x = p.x; a.z = p.z; remaining-=step;moved+=step;a.walking=true;
        if (d <= step + EPS) a.route.shift();
      }
      if(key==='public-stroll'&&stroll&&moved<EPS&&a.jam>1.4){stroll.goal=null;stroll.seconds=0;a.route=null;a.routeKey='';a.jam=0;}
      if(owner)a.gateWait=moved>EPS?0:a.gateWait+elapsed;
      a.jam=moved>EPS?0:a.jam+elapsed;
      a.crowdedFor=moved>.015&&distance(a,goal)<.45&&key!=='stand-aside'?0:
        Math.min(12,a.crowdedFor+(moved<.008?elapsed:-elapsed*.25));
      a.crowdedFor=Math.max(0,a.crowdedFor);
      if(a.relief>0&&moved>EPS)stats.reliefSteps++;
      noteWalkingDistance(a.gait,moved,elapsed,n.height);
      if (a.route?.length === 0 && elapsed > 0) {
        a.route = null;
        if (a.exitPoint) {
          a.exitPoint = null; release(a);
          if(!loc&&a.id===escortExitId){a.phase='street';a.location=null;}
        }
        else if(key==='street-bypass'){a.bypass=null;a.travelSample=null;}
        else if(stroll&&key==='public-stroll'&&distance(a,goal)<EPS){stroll.arrived=true;a.walking=false;a.gait.speed=0;}
        else if(a.bench&&key.startsWith('park-seat:')&&distance(a,goal)<EPS){a.bench.seated=true;a.walking=false;a.gait.speed=0;}
        else if (loc && owner && entry && distance(a, entry.door) < EPS) { blocked.delete(a.gateId||loc.buildingId); release(a); a.phase = 'inside'; a.location = loc; a.gait.speed=0; a.walking = false; }
        else if (!loc && distance(a, n) < EPS) { release(a); a.phase = 'street'; a.location = null; }
      }
    }
    // Once a pair is clear its exception is permanently retired, including if
    // either member leaves this scene. Subsequent motion uses full body radius.
    for (const a of actors.values()) for (const id of a.initialConflicts) {
      const other = actors.get(id);
      if (!onStreet(a) || !onStreet(other) || distance(a, other) >= clearance - EPS) a.initialConflicts.delete(id);
    }
    stats.lastSweeps = swept;
    return [...canonical.values()].flatMap(n => {
      const a = actors.get(n.id);
      if (!a) return readLocation(locations, n.id) ? [] : [{...n}];
      return onStreet(a) ? [{...render(a, stopped(a)), motionQueued: (!!a.gateId && gates.get(a.gateId)?.ownerId !== a.id)||crowdRelief&&(a.jam>.65||a.relief>0)}] : [];
    });
  }

  // Explicit player wayfinding uses the same wall/fixture geometry, but
  // never touches resident search counters, reservations or their frame budget.
  let playerGuide=null;
  function previewWalk(start,goal,walkable){
    if(!finite(start)||!finite(goal))return null;
    playerGuide??=navigation(buildings,.31,walkable||isWalkable,{searches:0,lastSearches:0,expanded:0,lastExpanded:0,dynamicNodes:0},routeObstacles,exactObstacles);
    playerGuide.refreshFixtures();
    return playerGuide.route(start,goal);
  }
  return {update,previewWalk,pendingEntrySnapshot,pendingDepartureSnapshot, resetResident(id){resumeArrivals.delete(id);resumeDepartures.delete(id);const a=actors.get(id);if(!a)return false;release(a);actors.delete(id);for(const other of actors.values())other.initialConflicts.delete(id);return true;}, reset() { actors.clear(); resumeArrivals.clear(); resumeDepartures.clear(); fixtureRecovery.clear(); for (const gate of gates.values()) gate.ownerId = null; nextTicket = 1; stats.initialOverlaps = []; stats.separationSteps = 0; stats.repeatDetours = 0; stats.lastSweeps = []; },
    isInTransit: id => !!inTransit(actors.get(id)), ownsStreet: id => !!onStreet(actors.get(id)), phase: id => actors.get(id)?.phase || null,
    get stats() { return {...stats, lastSweeps: (stats.lastSweeps || []).map(s => ({id: s.id, a: point(s.a), b: point(s.b), ...(s.initialSeparation ? {initialSeparation: true} : {})})), initialOverlaps: stats.initialOverlaps.map(pair => [...pair]), unresolvedInitialOverlaps: [...actors.values()].flatMap(a => [...a.initialConflicts].filter(id => a.id < id).map(id => [a.id, id])), actors: actors.size, reservations: [...gates].filter(([, gate]) => gate.ownerId).map(([portalId, gate]) => ({buildingId:doors.get(portalId).buildingId, ...(portalId.includes(':')?{portalId}:{}), ownerId: gate.ownerId, queuedIds: [...actors.values()].filter(a => a.gateId === portalId && a.id !== gate.ownerId).sort((a, b) => a.ticket - b.ticket).map(a => a.id)})), blockedBuildings: [...blocked].map(([buildingId, reason]) => ({buildingId, reason}))}; }};
}
