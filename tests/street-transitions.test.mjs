import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createStreetTransitions} from '../public/street-transitions.js';
import {buildInteriorCatalog, ensureSafeEntrances, residentInterior, streetDoorFor, venueWorkApproach} from '../interiors.mjs';
import {createLifeSimulation, LIFE_PROFILES, PLACES, supperPlan} from '../simulation.mjs';
import {createCityDirector,DIRECTOR_PLOTS} from '../public/city-director.js';
import {createCityOwnership} from '../public/city-ownership.js';
import {createStreetSpaces} from '../public/street-spaces.js';
import {buildServiceCatalog,cityVenueOpenAt} from '../services.mjs';
import {characters} from '../characters.mjs';
import {RELATIONSHIP_VENUES} from '../relationships.mjs';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const resident = (id = 'one', x = 0, z = 0) => ({id, x, z, heading: 0, walking: false, route: [], plan: {kind: 'work', place: 'cafe'}});
const location = buildingId => ({buildingId, type: 'venue', venueId: 'cafe'});
const catalog = {buildings: [{id: 'cafe', x: 10, z: 0, w: 6, d: 10, door: {x: 6.35, z: 0, yaw: Math.PI / 2}}]};
const room = location('cafe');
const deepFreeze = object => { Object.freeze(object); for (const value of Object.values(object)) if (value && typeof value === 'object' && !Object.isFrozen(value)) deepFreeze(value); return object; };
const collides = (p, b, r = .31) => Math.abs(p.x - b.x) < b.w / 2 + r - 1e-6 && Math.abs(p.z - b.z) < b.d / 2 + r - 1e-6;
function safe(scene, buildings) {
  assert.equal(new Set(scene.map(n => n.id)).size, scene.length);
  for (const n of scene) {
    assert.ok(Number.isFinite(n.x) && Number.isFinite(n.z) && Number.isFinite(n.heading));
    assert.ok(n.x >= -64.69 && n.x <= 64.69 && n.z >= -104.69 && n.z <= 31.69);
    assert.ok(!buildings.some(b => collides(n, b)), `${n.id} intersects a building at ${n.x},${n.z}`);
  }
}
function ownership(engine, scene, residents, locations) {
  for (const n of residents) {
    const street = scene.filter(p => p.id === n.id).length;
    const interior = (locations[n.id] && !engine.isInTransit(n.id)) || ['queued-exit', 'deferred'].includes(engine.phase(n.id)) ? 1 : 0;
    assert.equal(street + interior, 1, `${n.id} exists in exactly one scene`);
  }
}

test('initialization and reload preserve current indoor/street membership without global spawning or input mutation', () => {
  const people = deepFreeze([resident('inside'), resident('outside', -2, 3)]), locations = deepFreeze({inside: room, outside: null}), before = structuredClone({people, locations, catalog});
  const engine = createStreetTransitions({catalog}), scene = engine.update({residents: people, locations, dt: .1});
  assert.deepEqual(scene.map(n => n.id), ['outside']); assert.equal(scene[0].x, -2); assert.equal(engine.phase('inside'), 'inside');
  assert.equal(engine.stats.searches, 0); ownership(engine, scene, people, locations);
  engine.reset(); assert.equal(engine.stats.actors, 0);
  assert.deepEqual(engine.update({residents: people, locations}).map(n => n.id), ['outside']);
  assert.deepEqual({people, locations, catalog}, before);
});

test('arrival walks to the real threshold before releasing room ownership and service membership', () => {
  const n = resident(), engine = createStreetTransitions({catalog}); engine.update({residents: [n], locations: {one: null}});
  let scene = engine.update({residents: [n], locations: {one: room}}), previous = scene[0], walked = 0;
  assert.equal(scene.length, 1); assert.equal(engine.isInTransit('one'), true); assert.equal(scene[0].motionPhase, 'arriving');
  for (let tick = 0; tick < 250 && scene.length; tick++) {
    scene = engine.update({residents: [n], locations: {one: room}, dt: .05});
    ownership(engine, scene, [n], {one: room}); safe(scene, catalog.buildings);
    if (scene.length) { assert.ok(distance(scene[0], previous) <= 1.55 * .05 + 1e-6); previous = scene[0]; if (scene[0].walking) walked++; }
  }
  assert.ok(walked > 40); assert.equal(scene.length, 0); assert.equal(engine.phase('one'), 'inside');
  assert.ok(distance(previous, catalog.buildings[0].door) < .078); assert.equal(engine.isInTransit('one'), false);
});

test('departure begins at the previous actual door and continuously catches a moving canonical resident', () => {
  let n = resident(), engine = createStreetTransitions({catalog}); engine.update({residents: [n], locations: {one: room}});
  let scene = engine.update({residents: [n], locations: {one: null}}), previous = scene[0];
  assert.equal(distance(scene[0], catalog.buildings[0].door), 0); assert.equal(scene[0].motionPhase, 'leaving');
  for (let tick = 0; tick < 400 && engine.isInTransit('one'); tick++) {
    n = {...n, z: n.z - .05, walking: true, route: [{x: 0, z: -30}]};
    scene = engine.update({residents: [n], locations: {one: null}, dt: .05});
    assert.equal(scene.length, 1); safe(scene, catalog.buildings); ownership(engine, scene, [n], {one: null});
    assert.ok(distance(previous, scene[0]) <= 2.1 * .05 + 1e-6); previous = scene[0];
  }
  assert.equal(engine.phase('one'), 'street'); assert.equal(distance(scene[0], n), 0);
  const canonical = {...n, z: n.z - .1}; scene = engine.update({residents: [canonical], dt: .1}); assert.equal(distance(scene[0], canonical), 0);
});

test('deferExitIds holds street ownership until the interior renderer releases it, with no timeout duplicates', () => {
  const n = resident(), engine = createStreetTransitions({catalog}); engine.update({residents: [n], locations: {one: room}});
  for (let tick = 0; tick < 500; tick++) {
    const scene = engine.update({residents: [n], locations: {}, deferExitIds: ['one'], dt: .25});
    assert.deepEqual(scene, []); assert.equal(engine.phase('one'), 'deferred'); assert.equal(engine.ownsStreet('one'), false); assert.equal(engine.isInTransit('one'), true);
  }
  const scene = engine.update({residents: [n], locations: {}, dt: 0});
  assert.equal(scene.length, 1); assert.equal(engine.ownsStreet('one'), true); assert.equal(distance(scene[0], catalog.buildings[0].door), 0);
});

test('paused, hidden and held actors freeze coordinates, phase and presentation time, including exits', () => {
  const n = resident(), engine = createStreetTransitions({catalog}); engine.update({residents: [n]});
  let scene = engine.update({residents: [n], locations: {one: room}, dt: .1});
  for (const options of [{paused: true}, {hidden: true}, {heldIds: ['one']}, {residents: [{...n, held: true}]}]) {
    const before = scene[0];
    for (let tick = 0; tick < 30; tick++) scene = engine.update({residents: [n], locations: {one: room}, dt: .25, ...options});
    assert.equal(distance(before, scene[0]), 0); assert.equal(scene[0].motionTime, before.motionTime); assert.equal(scene[0].heading, before.heading); assert.equal(scene[0].walking, false);
  }
  const initial = createStreetTransitions({catalog}); initial.update({residents: [n], locations: {one: room}});
  for (const options of [{paused: true}, {hidden: true}, {heldIds: ['one']}]) {
    assert.deepEqual(initial.update({residents: [n], locations: {}, dt: .25, ...options}), []); assert.equal(initial.phase('one'), 'inside');
  }
});

test('speed 4, invalid deltas and long frames have bounded, finite movement', () => {
  const n = resident(), regular = createStreetTransitions({catalog}), fast = createStreetTransitions({catalog});
  for (const engine of [regular, fast]) { engine.update({residents: [n]}); engine.update({residents: [n], locations: {one: room}}); }
  const a = regular.update({residents: [n], locations: {one: room}, dt: .05})[0], b = fast.update({residents: [n], locations: {one: room}, dt: .05, speed: 4})[0];
  let four=a;
  for(let i=0;i<3;i++)four=regular.update({residents:[n],locations:{one:room},dt:.05})[0];
  // With acceleration, four simulated slices are no longer just one slice
  // multiplied by four; elapsed simulated time still remains equivalent.
  assert.ok(distance(b,a)>0);assert.ok(Math.abs(distance(b,n)-distance(four,n))<1e-6);
  let previous = b;
  for (const dt of [NaN, Infinity, -1, undefined]) {
    const next = fast.update({residents: [n], locations: {one: room}, dt})[0]; assert.equal(distance(next, previous), 0); previous = next;
  }
  const next = fast.update({residents: [n], locations: {one: room}, dt: 1e9})[0]; assert.ok(distance(next, previous) <= 1.55 * .25 + 1e-6);
});

test('a frontage wall requires a visible, swept-collision-safe detour, not a diagonal shortcut', () => {
  const buildings = [...catalog.buildings, {id: 'wall', x: 3, z: 0, w: 1, d: 8}], engine = createStreetTransitions({catalog: {buildings}}), n = resident();
  engine.update({residents: [n]}); let scene = engine.update({residents: [n], locations: {one: room}}), previous = scene[0], maxZ = 0;
  for (let tick = 0; tick < 600 && scene.length; tick++) {
    scene = engine.update({residents: [n], locations: {one: room}, dt: .05}); safe(scene, buildings);
    if (scene.length) { for (let i = 0; i <= 10; i++) safe([{...scene[0], x: previous.x + (scene[0].x - previous.x) * i / 10, z: previous.z + (scene[0].z - previous.z) * i / 10}], buildings); previous = scene[0]; maxZ = Math.max(maxZ, Math.abs(previous.z)); }
  }
  assert.equal(scene.length, 0); assert.ok(maxZ > 4.31); assert.ok(engine.stats.graphNodes <= 256); assert.deepEqual(engine.stats.blockedBuildings.filter(b => b.buildingId === 'cafe'), []);
});

test('unreachable or unsafe doors stop safely, report the exact building, and never materialize early indoors', () => {
  const n = resident(), buildings = [...catalog.buildings, {id: 'barrier', x: 3, z: -36, w: 1, d: 200}], engine = createStreetTransitions({catalog: {buildings}});
  engine.update({residents: [n]});
  for (let i = 0; i < 120; i++) {
    const scene = engine.update({residents: [n], locations: {one: room}, dt: .1});
    assert.equal(scene.length, 1); assert.equal(scene[0].x, 0); assert.equal(engine.isInTransit('one'), true); safe(scene, buildings);
  }
  assert.ok(engine.stats.searches <= 13); assert.ok(engine.stats.blockedBuildings.some(b => b.buildingId === 'cafe' && b.reason.includes('route')));
});

test('optional street safety callback is honored for thresholds and swept movement', () => {
  const n = resident(), isWalkable = (x, z) => !(x > 2 && x < 3 && Math.abs(z) < 20), engine = createStreetTransitions({catalog, isWalkable});
  engine.update({residents: [n]});
  for (let i = 0; i < 30; i++) {
    const scene = engine.update({residents: [n], locations: {one: room}, dt: .1}); assert.ok(scene.every(n => isWalkable(n.x, n.z)));
  }
  assert.equal(engine.isInTransit('one'), true); assert.ok(engine.stats.blockedBuildings.some(b => b.buildingId === 'cafe'));
});

let actual;
function actualCity() {
  if (actual) return actual;
  const source = fs.readFileSync(new URL('../public/game.js', import.meta.url), 'utf8');
  const geometry = source.slice(source.indexOf('let seed=7814'), source.indexOf('const vertexSrc'));
  const buildings = new Function(geometry + ';return [...colliders,{x:0,z:-115,w:16,d:13,h:64}];')();
  const sim = createLifeSimulation(characters, null, 1000), places = {...PLACES, ...Object.fromEntries(RELATIONSHIP_VENUES.map(v => [v.id, {name: v.label, ...v.position}]))};
  actual = {sim, catalog: ensureSafeEntrances(buildInteriorCatalog(buildings, sim.residents, places))}; return actual;
}

test('all 50 actual home addresses across 43 towers have safe arrival and departure paths, including rear rows', () => {
  const {sim, catalog} = actualCity(), engine = createStreetTransitions({catalog}), residents = sim.residents.map((n, i) => ({...n, x: (i % 2 ? 1 : -1) * 6.55, z: 23 - Math.floor(i / 2) * 4.95, walking: false, route: [], held: false, plan: {kind: 'rest', place: 'home'}}));
  const locations = Object.fromEntries(residents.map(n => [n.id, residentInterior(n, catalog)]));
  engine.update({residents}); let scene = residents, arrivals = 0, previous = new Map(residents.map(n => [n.id, n]));
  for (let frame = 0; frame < 1200 && scene.length; frame++) {
    scene = engine.update({residents, locations, dt: .25}); safe(scene, catalog.buildings); ownership(engine, scene, residents, locations);
    bodySafety(scene, [...previous.values()], engine);
    for (const n of scene) assert.ok(distance(n, previous.get(n.id)) <= 1.55 * .25 + 1e-6, `${n.id} continuous arrival`);
    arrivals += previous.size - scene.length; previous = new Map(scene.map(n => [n.id, n]));
    assert.ok(engine.stats.lastSearches <= 2); assert.ok(engine.stats.lastExpanded <= 512); assert.ok(engine.stats.actors <= 64); assert.ok(engine.stats.graphNodes <= 172);
  }
  assert.equal(scene.length, 0, JSON.stringify(engine.stats.blockedBuildings)); assert.equal(arrivals, 50); assert.deepEqual(engine.stats.blockedBuildings, []);
  scene = engine.update({residents}); assert.equal(scene.length, 43, 'one departure per real threshold'); safe(scene, catalog.buildings); ownership(engine, scene, residents, {});
  for (const n of scene) assert.equal(distance(n, catalog.buildings.find(b => b.id === locations[n.id].buildingId).door), 0);
  for (let frame = 0; frame < 1200 && residents.some(n => engine.isInTransit(n.id)); frame++) {
    const before = new Map(scene.map(n => [n.id, n])); scene = engine.update({residents, dt: .25});
    bodySafety(scene, [...before.values()], engine);
    safe(scene, catalog.buildings); ownership(engine, scene, residents, {});
    for (const n of scene) if (before.has(n.id)) assert.ok(distance(n, before.get(n.id)) <= 2.1 * .25 + 1e-6, `${n.id} continuous departure`);
    assert.ok(engine.stats.lastSearches <= 2); assert.ok(engine.stats.lastExpanded <= 1024);
  }
  assert.ok(residents.every(n => engine.phase(n.id) === 'street')); assert.ok(scene.every(n => distance(n, residents.find(r => r.id === n.id)) < 1e-6));
});

test('actual public venue visits respect canonical locations and room ownership', () => {
  const {sim, catalog} = actualCity(), engine = createStreetTransitions({catalog});
  const residents = Object.entries(catalog.venueBuilding).filter(([id]) => !['place', 'jardin', 'seuil'].includes(id)).map(([venue, buildingId], i) => ({...sim.residents[i], id: `visit-${venue}`, x: Math.sign(catalog.buildings.find(b => b.id === buildingId).x) * 6.2, z: 24 - i * 4.2, walking: false, route: [], held: false, plan: {kind: 'work', place: venue}}));
  const locations = Object.fromEntries(residents.map(n => [n.id, residentInterior(n, catalog)])); engine.update({residents});
  let scene = residents;
  for (let frame = 0; frame < 800 && scene.length; frame++) { scene = engine.update({residents, locations, dt: .25}); ownership(engine, scene, residents, locations); safe(scene, catalog.buildings); }
  assert.equal(scene.length, 0); assert.ok(residents.every(n => engine.phase(n.id) === 'inside'));
});

test('rerouting mid-approach, direct building changes, removals and newly observed residents retain one owner', () => {
  const buildings = [...catalog.buildings, {id: 'other', x: -10, z: 0, w: 6, d: 10, door: {x: -6.35, z: 0, yaw: -Math.PI / 2}}], engine = createStreetTransitions({catalog: {buildings}}), n = resident();
  engine.update({residents: [n]}); for (let i = 0; i < 20; i++) engine.update({residents: [n], locations: {one: room}, dt: .1});
  let scene = engine.update({residents: [n], locations: {}, dt: .1}); assert.equal(scene.length, 1);
  for (let i = 0; i < 150; i++) { scene = engine.update({residents: [n], locations: {one: location('other')}, dt: .1}); safe(scene, buildings); ownership(engine, scene, [n], {one: location('other')}); }
  assert.equal(engine.phase('one'), 'inside');
  for (let i = 0; i < 250; i++) { scene = engine.update({residents: [n], locations: {one: room}, dt: .1}); safe(scene, buildings); ownership(engine, scene, [n], {one: room}); }
  assert.equal(engine.phase('one'), 'inside'); assert.deepEqual(engine.update({residents: []}), []); assert.equal(engine.stats.actors, 0);
  assert.deepEqual(engine.update({residents: [n], locations: {one: room}}), []);
});

test('presentation never writes simulation snapshots, source routes, needs, history or returned coordinates', () => {
  const {sim, catalog} = actualCity(), engine = createStreetTransitions({catalog}), before = sim.snapshot(1000), residents = sim.residents.slice(0, 5);
  engine.update({residents}); const locations = Object.fromEntries(residents.map(n => [n.id, {type: 'apartment', residentId: n.id, buildingId: catalog.homeBuilding[n.id]}]));
  for (let i = 0; i < 30; i++) {
    const scene = engine.update({residents, locations, dt: .1});
    for (const n of scene) { n.x = 999; n.heading = NaN; n.route.push({x: 999, z: 999}); n.plan.kind = 'tampered'; }
  }
  assert.deepEqual(sim.snapshot(1000), before); assert.ok(engine.update({residents, locations}).every(n => n.x !== 999 && n.plan.kind !== 'tampered'));
});

function segmentPoint(a, b, p) {
  const dx = b.x - a.x, dz = b.z - a.z, len = dx * dx + dz * dz;
  const t = len ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / len)) : 0;
  return Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz);
}
function bodySafety(scene, previous, engine) {
  for (let i = 0; i < scene.length; i++) for (const other of scene.slice(i + 1)) assert.ok(distance(scene[i], other) >= .645 - 1e-6, `${scene[i].id}/${other.id}: bodies overlap`);
  for (const sweep of engine.stats.lastSweeps) for (const other of previous) if (other.id !== sweep.id) assert.ok(segmentPoint(sweep.a, sweep.b, other) >= .645 - 1e-6, `${sweep.id} swept through ${other.id}`);
}

test('dense simultaneous arrivals and exits share a reserved threshold without body crossings or abandoned queues', () => {
  const incoming = Array.from({length: 12}, (_, i) => resident(`in-${i}`, 0, -5.5 + i));
  const outgoing = Array.from({length: 12}, (_, i) => resident(`out-${i}`, -10, -5.5 + i));
  const residents = [...outgoing, ...incoming], engine = createStreetTransitions({catalog});
  let scene = engine.update({residents, locations: Object.fromEntries(outgoing.map(n => [n.id, room]))});
  const locations = Object.fromEntries(incoming.map(n => [n.id, room])); let queued = false, sawBoth = false;
  for (let i = 0; i < 2400 && (incoming.some(n => engine.phase(n.id) !== 'inside') || outgoing.some(n => engine.phase(n.id) !== 'street')); i++) {
    const previous = scene; scene = engine.update({residents, locations, dt: .1});
    safe(scene, catalog.buildings); bodySafety(scene, previous, engine); ownership(engine, scene, residents, locations);
    queued ||= outgoing.some(n => engine.phase(n.id) === 'queued-exit'); sawBoth ||= scene.some(n => n.id.startsWith('in-')) && scene.some(n => n.id.startsWith('out-'));
    assert.ok(engine.stats.reservations.length <= 1); assert.ok(engine.stats.lastSearches <= 2); assert.ok(engine.stats.dynamicNodes <= 512); assert.ok(engine.stats.lastExpanded <= 1024);
  }
  assert.ok(queued && sawBoth); assert.ok(incoming.every(n => engine.phase(n.id) === 'inside'), JSON.stringify(incoming.map(n => [n.id, engine.phase(n.id)])));
  assert.ok(outgoing.every(n => engine.phase(n.id) === 'street'), JSON.stringify(outgoing.map(n => [n.id, engine.phase(n.id)])));
  assert.equal(engine.stats.reservations.length, 0);
});

test('canonical street commuters cannot sweep through an offset transit copy and continue canonically while held visually', () => {
  const engine = createStreetTransitions({catalog}); let arrival = resident('arrival', 0, 0), commuter = resident('commuter', 3, -3);
  engine.update({residents: [arrival, commuter]}); let scene = engine.update({residents: [arrival, commuter], locations: {arrival: room}, dt: .1}), waited = false;
  for (let i = 0; i < 180; i++) {
    commuter = {...commuter, z: Math.min(4, commuter.z + .08), walking: true}; const previous = scene;
    scene = engine.update({residents: [arrival, commuter], locations: {arrival: room}, dt: .05});
    safe(scene, catalog.buildings); bodySafety(scene, previous, engine);
    waited ||= distance(scene.find(n => n.id === commuter.id), commuter) > .1;
  }
  assert.ok(waited, 'presentation yielded while canonical coordinates kept advancing');
  assert.equal(commuter.z, 4); assert.equal(engine.phase('arrival'), 'inside'); assert.ok(distance(scene[0], commuter) < 1e-6);
});

test('cancel, retarget, removal, held speakers and deferred exits release or preserve only their correct reservation', () => {
  const engine = createStreetTransitions({catalog}), a = resident('a'), b = resident('b', -2, 2);
  engine.update({residents: [a, b]}); engine.update({residents: [a, b], locations: {a: room, b: room}, dt: .1});
  assert.equal(engine.stats.reservations[0].ownerId, 'a');
  engine.update({residents: [a, b], locations: {b: room}, dt: .1}); assert.equal(engine.stats.reservations[0].ownerId, 'b');
  engine.update({residents: [a, b], locations: {b: room}, heldIds: ['b'], dt: .1}); assert.equal(engine.stats.reservations.length, 0);
  engine.update({residents: [a, b], locations: {b: room}, dt: .1}); assert.equal(engine.stats.reservations[0].ownerId, 'b');
  engine.update({residents: [a], locations: {}, dt: .1}); assert.equal(engine.stats.reservations.length, 0);
  engine.reset(); engine.update({residents: [a, b], locations: {a: room, b: room}});
  assert.deepEqual(engine.update({residents: [a, b], locations: {}, deferExitIds: ['a', 'b'], dt: .1}), []); assert.equal(engine.stats.reservations.length, 0);
  let scene = engine.update({residents: [a, b], locations: {}, deferExitIds: ['b'], dt: 0}); assert.deepEqual(scene.map(n => n.id), ['a']); assert.equal(engine.phase('b'), 'deferred');
  scene = engine.update({residents: [a, b], locations: {}, dt: 0}); assert.deepEqual(scene.map(n => n.id), ['a']); assert.equal(engine.phase('b'), 'queued-exit');
});

test('non-building furniture near an entrance has visible detour corners and does not stop an arriving pedestrian',()=>{
 const tablet={x:3,z:0,w:1,d:2};
 const engine=createStreetTransitions({catalog,isWalkable:(x,z)=>!collides({x,z},tablet),routeObstacles:()=>[tablet]});
 const n=resident();engine.update({residents:[n]});
 let moved=0,scene;
 for(let i=0;i<310;i++){
  scene=engine.update({residents:[n],locations:{one:room},dt:.05});
  for(const p of scene){assert.ok(!collides(p,tablet));moved=Math.max(moved,Math.abs(p.z));}
  if(!scene.length)break;
 }
 assert.ok(moved>1.3);
 assert.equal(scene.length,0);
 assert.equal(engine.phase(n.id),'inside');
});

test('a stuck first arrival does not reserve a reachable door forever or allow bodies to pass through',()=>{
 const inaccessible=resident('a-stuck',0,0),reachable=resident('z-ready',5.4,2.5);
 const people=[inaccessible,reachable];
 const buildings=[...catalog.buildings,{id:'wall',x:3,z:-36,w:1,d:200}];
 const engine=createStreetTransitions({catalog:{buildings}});
 engine.update({residents:people});
 const locations={[inaccessible.id]:room,[reachable.id]:room};
 let seenReady=false,seenStuck=false;
 for(let i=0;i<150;i++){
  const scene=engine.update({residents:people,locations,dt:.05});safe(scene,buildings);ownership(engine,scene,people,locations);
  if(scene.length>1)assert.ok(distance(scene[0],scene[1])>=.645-1e-6);
  const owner=engine.stats.reservations[0]?.ownerId;
  if(owner===inaccessible.id)seenStuck=true;
  if(owner===reachable.id)seenReady=true;
  if(engine.phase(reachable.id)==='inside')break;
 }
 assert.ok(seenStuck,'first in queue receives initial reservation');
 assert.ok(seenReady,'a genuinely stuck reservation is released to the next pedestrian');
 assert.equal(engine.phase(reachable.id),'inside');assert.equal(engine.isInTransit(inaccessible.id),true);
});

test('an inescapable shoulder-to-shoulder queue uses bounded crowd relief, never passes through a wall, and restores spacing',()=>{
 const buildings=[{id:'l',x:-1.05,z:-37,w:.65,d:160},{id:'r',x:1.05,z:-37,w:.65,d:160}];
 const make=relief=>createStreetTransitions({catalog:{buildings},crowdRelief:relief});
 const mover=resident('moving',.36,-1.4),a={...resident('a',-.20,0),held:true},b={...resident('b',-.20,.85),held:true};
 const target={...mover,z:3,walking:true},initial=[mover,a,b],desired=[target,a,b];
 const strict=make(false),gentle=make(true);strict.update({residents:initial});gentle.update({residents:initial});
 let least=Infinity,walk=null,old,movedWhileClose=false;
 for(let i=0;i<450;i++){
  old=strict.update({residents:desired,dt:.05}).find(x=>x.id==='moving');
  const s=gentle.update({residents:desired,dt:.05});safe(s,buildings);
  const next=s.find(x=>x.id==='moving'),gap=Math.min(distance(next,a),distance(next,b));
  if(walk&&distance(next,walk)>1e-6&&gap<.645)movedWhileClose=true;
  if(walk)assert.ok(distance(walk,next)<=.105+1e-6);
  least=Math.min(least,gap);walk=next;
 }
 assert.ok(old.z<0,'strict body radii cause a genuine impasse');
 assert.ok(movedWhileClose&&gentle.stats.reliefSteps>0);
 assert.ok(least>=.39-1e-6,'the temporary clearance never permits identical positions');
 assert.ok(Math.abs(walk.z-target.z)<.001,'the destination is reached without teleporting');
 assert.equal(walk.motionQueued,false);
});

test('a single stopped neighbour no longer traps someone in a narrow frontage gap',()=>{
 const buildings=[{id:'l',x:-.95,z:-37,w:.65,d:160},{id:'r',x:.95,z:-37,w:.65,d:160}];
 const start=resident('moving',.13,-1.55),stop={...resident('stop',-.13,0),held:true};
 const goal={...start,z:2.4,walking:true};
 const strict=createStreetTransitions({catalog:{buildings}}),loose=createStreetTransitions({catalog:{buildings},crowdRelief:true});
 for(const e of [strict,loose])e.update({residents:[start,stop]});
 let closest=Infinity,old,next,previous=start;
 for(let i=0;i<195;i++){
  old=strict.update({residents:[goal,stop],dt:.05}).find(n=>n.id===goal.id);
  const scene=loose.update({residents:[goal,stop],dt:.05});safe(scene,buildings);next=scene.find(n=>n.id===goal.id);
  assert.ok(distance(next,previous)<=.105+1e-6);
  closest=Math.min(closest,distance(next,stop));previous=next;
 }
 assert.ok(old.z<0);assert.ok(closest>=.18&&closest<.39);assert.equal(next.z,goal.z);
 assert.equal(next.motionQueued,false);assert.ok(loose.stats.reliefSteps>0);
});

test('exact fixture sweeps still respect very thin obstacles, including a fixture added after routes were cached',()=>{
 const n=resident('runner',0,0),target={...n,x:5,z:0,walking:true};
 const box={id:'thin',x:1.25,z:0,w:.035,d:1.2};
 let fixtures=[];
 const engine=createStreetTransitions({catalog:{buildings:[]},exactObstacles:()=>fixtures});
 engine.update({residents:[n]});engine.update({residents:[target],dt:.05});
 fixtures=[box];let row,detoured=false;
 for(let i=0;i<225;i++){
  [row]=engine.update({residents:[target],dt:.05});
  assert.ok(!collides(row,box));
  detoured ||= Math.abs(row.z)>.82;
 }
 assert.ok(detoured);assert.ok(distance(row,target)<1e-6);
});

test('the real address 107 uses separate street doors for the hall, sports hall and music studio',()=>{
 const {sim,catalog:base}=actualCity();
 const catalog=ensureSafeEntrances(buildInteriorCatalog(base.buildings,sim.residents,PLACES,{streetFrontages:true}));
 const building=catalog.buildings.find(b=>b.address?.number===107&&b.address.street==='avenue des Aurores');
 assert.ok(building?.storefronts.some(f=>f.venueId==='sport')&&building.storefronts.some(f=>f.venueId==='musique'));
 const locs=[{type:'apartment',residentId:'sora'},...['sport','musique'].map(venueId=>({type:'venue',venueId}))].map(x=>({buildingId:building.id,...x}));
 const portals=[building.door,...['sport','musique'].map(venueId=>building.storefronts.find(p=>p.venueId===venueId).door)];
 const cast=['sora','theo','zara','amir','emma','pavel'].map((id,i)=>{
  const d=portals[i%3];
  return resident(id,d.x-Math.sin(d.yaw)*(3+i*.43),d.z+Math.cos(d.yaw)*(3+i*.43)+(i>=3?.27:-.27));
 });
 const engine=createStreetTransitions({catalog,crowdRelief:true,exactObstacles:()=>fixtures});
 const fixtures=[{x:0,z:building.z+.8,w:.08,d:2.6}];
 engine.update({residents:cast});
 const locations=Object.fromEntries(cast.map((n,i)=>[n.id,locs[i%3]]));
 const last=new Map(),arrived=new Set();let parallel=false;
 for(let i=0;i<400&&arrived.size<cast.length;i++){
  const scene=engine.update({residents:cast,locations,dt:.05});safe(scene,catalog.buildings);
  parallel||=engine.stats.reservations.filter(r=>r.buildingId===building.id).length===3;
  for(const [k,n] of cast.entries()){
   if(engine.phase(n.id)==='inside'&&!arrived.has(n.id)){
    assert.ok(distance(last.get(n.id),portals[k%3])<=.105+1e-6);arrived.add(n.id);
   }
  }
  for(const n of scene){assert.ok(!collides(n,fixtures[0]));last.set(n.id,n);}
 }
 assert.ok(parallel,'one owner at each physical entrance, not one owner for the whole façade');
 assert.equal(arrived.size,6);
});

test('production queues do not reserve a doorway for a distant body when a nearer person can use it',()=>{
 const distant=resident('a-distant',-10,3);
 const ready=resident('z-ready',5.1,1.25);
 const engine=createStreetTransitions({catalog,crowdRelief:true});
 engine.update({residents:[distant,ready]});
 const step=(locations)=>engine.update({residents:[distant,ready],locations,dt:.05});
 step({'a-distant':room});
 assert.equal(engine.stats.reservations[0].ownerId,'a-distant');
 const both={'a-distant':room,'z-ready':room};
 const scene=step(both);
 assert.equal(engine.stats.reservations[0].ownerId,'z-ready');
 safe(scene,catalog.buildings);
 for(let i=0;i<80;i++){
  const rows=step(both);safe(rows,catalog.buildings);ownership(engine,rows,[distant,ready],both);
  if(engine.phase('z-ready')==='inside')break;
 }
 assert.equal(engine.phase('z-ready'),'inside');
 assert.equal(engine.phase('a-distant'),'entering');
});

test('loaded positions stranded in a new planter at the real 107 move to clear sidewalk without touching the save',()=>{
 const {sim,catalog:base}=actualCity();
 const catalog=ensureSafeEntrances(buildInteriorCatalog(base.buildings,sim.residents,PLACES,{streetFrontages:true}));
 const building=catalog.buildings.find(b=>b.address?.number===107&&b.address.street==='avenue des Aurores');
 assert.ok(building);
 const d=building.door,origin={x:d.x-Math.sin(d.yaw)*3.1,z:d.z+Math.cos(d.yaw)*3.1};
 const fixtures=[{...origin,w:.8,d:1.65}];
 const names=['theo','sora','emma','amir','pavel'];
 const old=names.map((id,i)=>resident(id,origin.x+.13*(i-2),origin.z+.12*(i-2)));
 const clear=createStreetTransitions({catalog,crowdRelief:true,exactObstacles:()=>fixtures});
 const strict=createStreetTransitions({catalog,crowdRelief:false,exactObstacles:()=>fixtures});
 const before=JSON.stringify(old);
 const stuck=strict.update({residents:old,dt:.05});
 assert.equal(stuck.filter(n=>collides(n,fixtures[0])).length,5,'reproduces legacy rendered bodies embedded in a fixture');
 let rows=clear.update({residents:old,dt:.05});
 assert.equal(JSON.stringify(old),before);
 assert.equal(rows.filter(n=>collides(n,fixtures[0])).length,0);
 for(const [i,n] of rows.entries())assert.ok(rows.slice(i+1).every(m=>distance(m,n)>=.645-1e-6),'safe placements never overlap');
 for(let i=0;i<124;i++){
  rows=clear.update({residents:old,dt:.05});safe(rows,catalog.buildings);
  assert.ok(rows.every(n=>!collides(n,fixtures[0])));
  for(const [j,n] of rows.entries())assert.ok(rows.slice(j+1).every(m=>distance(m,n)>=.645-1e-6));
 }
 assert.equal(JSON.stringify(old),before);
});

test('a real-clock fresh reset after closing does not assemble the 107 crowd again',t=>{
 const {catalog:base}=actualCity(),service=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const fixtures=[...createStreetSpaces().colliders,...DIRECTOR_PLOTS.map(p=>({x:p.x,z:p.z,w:2.6,d:3.65}))];
 for(const startMinute of [1208,1217,1224.9,1225]){
  const life=createLifeSimulation(characters,null,0,{startMinute,offlineCatchUp:false,openAvenue:true,minutesPerSecond:1/60,
   directorFactory:sim=>{
    const ownership=createCityOwnership({residents:sim.residents,serviceCatalog:service});
    return createCityDirector({residents:sim.residents,fresh:true,minute:sim.minute,enableExpansion:true,resolveVenue:ownership.venue,
     venueOpenAt:(id,m)=>cityVenueOpenAt(service,id,m),supperPlan:(n,b,m)=>supperPlan(n.id,b,m),housingFor:()=>null});
   }});
  assert.ok(life.residents.filter(n=>n.plan.stage==='closed-venue').length>=5);
  assert.ok(life.residents.filter(n=>n.plan.stage==='closed-venue'&&n.plan.outdoor).every(n=>n.destination.x>0),'closed venues no longer send their visitors to the west curb');
  const jobs=life.residents.filter(n=>n.plan.directorTag==='build');
  assert.equal(new Set(jobs.map(n=>n.plan.plotId)).size,jobs.length,'one planned builder per plot at reset');
  const obstacles=fixtures.filter(b=>Math.abs(b.x)-b.w/2<7.45);life.setStreetObstacles(()=>obstacles);
  const catalog=ensureSafeEntrances(buildInteriorCatalog(base.buildings,life.residents,PLACES,{streetFrontages:true}));
  const street=createStreetTransitions({catalog,crowdRelief:true,exactObstacles:()=>fixtures});
  const tick=()=>street.update({residents:life.residents,locations:Object.fromEntries(life.residents.map(n=>[n.id,residentInterior(n,catalog)])),dt:.1});
  tick();
  let stationary=0;
  for(let i=0;i<650;i++){
   life.advance(.1);const scene=tick();
   const atCrossing=scene.filter(n=>n.x<-.5&&n.x>-9&&Math.abs(n.z+46)<4&&!n.walking);
   if(i>=100)stationary=Math.max(stationary,atCrossing.length);
  }
  assert.ok(stationary<=3,JSON.stringify({startMinute,stationary}));
  t.diagnostic(JSON.stringify({startMinute,stationary,buildSites:jobs.map(n=>[n.id,n.plan.plotId])}));
 }
});

test('a fixture placed underneath existing street bodies does not freeze them at that point',()=>{
 let fixtures=[];
 const engine=createStreetTransitions({catalog,crowdRelief:true,exactObstacles:()=>fixtures});
 const actors=[deepFreeze({...resident('nami',0,0),walking:true,route:[{x:4,z:0}],destination:{x:4,z:0}}),
  deepFreeze(resident('yuna',0,1.1)),deepFreeze(resident('finn',0,-1.1))];
 engine.update({residents:actors,dt:.1});
 // Three presentational bodies are now inside the same newly placed object;
 // canonical positions still stand where they stood before the object.
 const box={x:0,z:0,w:.4,d:2.6};fixtures=[box];
 const frozen=engine.update({residents:actors,dt:.25,paused:true});
 assert.equal(frozen.filter(n=>collides(n,box)).length,3);
 assert.equal(engine.stats.fixtureRecoveries,0);
 const driven=[{...actors[0],x:4},...actors.slice(1)];
 let rows;
 for(let i=0;i<20;i++){
  rows=engine.update({residents:driven,dt:.2});
  safe(rows,catalog.buildings);
  for(const [j,n] of rows.entries())assert.ok(rows.slice(j+1).every(other=>distance(n,other)>=.645-1e-6));
 }
 assert.equal(rows.filter(n=>collides(n,box)).length,0);
 assert.equal(engine.stats.fixtureRecoveries,3);
 assert.ok(rows.find(n=>n.id==='nami').x>3.8,'live traveler eventually catches up toward the unchanged canonical destination');
 assert.equal(actors[0].x,0);assert.equal(actors[0].route[0].x,4);
});

test('a traveller blocked beside a façade shows real waiting, then walks when a safe route returns',async()=>{
 const {resolveVisibleResidentActivity}=await import('../public/visible-resident-activity.js');
 const wall={x:1,z:-36,w:.5,d:200};
 let fixtures=[wall];
 const engine=createStreetTransitions({catalog:{buildings:[]},crowdRelief:true,exactObstacles:()=>fixtures});
 const old=resident('hugo',0,-43);
 engine.update({residents:[old],dt:.1});
 const target={...old,x:2,walking:true,destination:{x:4,z:-43},route:[{x:4,z:-43}]};
 let n;
 for(let i=0;i<12;i++)[n]=engine.update({residents:[target],dt:.1});
 assert.equal(n.walking,false);
 assert.equal(n.streetWaiting,true);
 assert.match(resolveVisibleResidentActivity(n).label,/Attend/);
 const origin=n.x;
 fixtures=[];
 let moving=0;
 for(let i=0;i<25;i++){
  const previous=n;
  [n]=engine.update({residents:[target],dt:.1});
  if(n.walking){
   moving++;
   assert.ok(distance(previous,n)>.001);
   assert.equal(n.streetWaiting,undefined);
   assert.doesNotMatch(resolveVisibleResidentActivity(n).label,/Attend/);
  }
 }
 assert.ok(moving>=6&&n.x>origin+.8);
 assert.equal(target.destination.x,4);
});

test('an exit point made solid mid-departure is replaced without reloading or moving through the fixture',()=>{
 let fixtures=[];
 const e=createStreetTransitions({catalog,crowdRelief:true,exactObstacles:()=>fixtures});
 const n=resident('one',.8,1.6),people=[n];
 e.update({residents:people,locations:{one:room},dt:.1});
 let prev=e.update({residents:people,locations:{one:null},dt:.05})[0];
 assert.equal(prev.streetTransitionPhase,'leaving');
 const wall={x:3.7,z:0,w:.12,d:.32};fixtures=[wall];
 for(let i=0;i<270;i++){
  const next=e.update({residents:people,locations:{one:null},dt:.05})[0];
  assert.ok(next&&!collides(next,wall));assert.ok(distance(next,prev)<=2.1*.05+1e-6);
  prev=next;
 }
 assert.equal(e.phase('one'),'street');
 assert.ok(distance(prev,n)<.2);assert.equal(e.stats.reservations.length,0);
});

test('a blocked arrival stays outside on reload and only counts inside after physically crossing',()=>{
  const n=resident('tao'), residents=[n], locations={tao:room};
  const barrier={x:5,z:0,w:3,d:9}, obstructed=[barrier];
  const original=createStreetTransitions({catalog, exactObstacles:()=>obstructed});
  original.update({residents, locations:{}});
  // Save may happen after the canonical update but before the next frame.
  assert.equal(original.pendingEntrySnapshot(locations).length,1);
  for(let i=0;i<150;i++) original.update({residents,locations,dt:.1});
  assert.equal(original.ownsStreet('tao'),true);
  const pendingArrivals=JSON.parse(JSON.stringify(original.pendingEntrySnapshot(locations)));
  let fixtures=obstructed;
  const restored=createStreetTransitions({catalog,pendingArrivals,exactObstacles:()=>fixtures});
  assert.deepEqual(restored.pendingEntrySnapshot(locations),pendingArrivals);
  assert.equal(restored.update({residents,locations,paused:true})[0].id,'tao');
  assert.equal(restored.isInTransit('tao'),true);
  for(let i=0;i<150;i++) restored.update({residents,locations,dt:.1});
  assert.equal(restored.ownsStreet('tao'),true);
  fixtures=[];
  for(let i=0;i<200&&restored.ownsStreet('tao');i++)restored.update({residents,locations,dt:.05});
  assert.equal(restored.phase('tao'),'inside');
  assert.deepEqual(restored.pendingEntrySnapshot(locations),[]);
  assert.equal(createStreetTransitions({catalog}).update({residents,locations}).length,0,'old saves and real initial indoor residents remain supported');
  assert.equal(createStreetTransitions({catalog,pendingArrivals}).update({residents,locations:{tao:{...room,venueId:'other'}}}).length,0,'a stale checkpoint cannot attach to a different destination');
});

test('CAS-23: pausing during opposing queues neither expires the doorway reservation nor changes the replay',()=>{
 const n=[resident('entrant',0,1.6),resident('sortant',-5,-1.2)];
 const initial={sortant:room},locations={entrant:room};
 const play=freeze=>{
  const e=createStreetTransitions({catalog,crowdRelief:true});
  e.update({residents:n,locations:initial});
  let s=e.update({residents:n,locations,dt:.05}),paused=false;const trace=[];
  for(let i=0;i<320;i++){
   const prior=s;s=e.update({residents:n,locations,dt:.05});
   ownership(e,s,n,locations);safe(s,catalog.buildings);bodySafety(s,prior,e);
   if(e.stats.reservations.length===1&&s.some(p=>p.motionQueued)&&s.some(p=>p.walking)&&!paused){
    paused=true;
    if(freeze){
     const reservations=structuredClone(e.stats.reservations),positions=s.map(p=>[p.id,p.x,p.z,p.motionTime]);
     for(let j=0;j<100;j++){
      const held=e.update({residents:n,locations,paused:true,dt:.25});
      assert.deepEqual(held.map(p=>[p.id,p.x,p.z,p.motionTime]),positions);
      assert.deepEqual(e.stats.reservations,reservations);
     }
    }
   }
   trace.push([s.map(a=>[a.id,a.x,a.z,a.motionTime]),e.stats.reservations.map(g=>g.ownerId)]);
   if(e.phase('entrant')==='inside'&&e.phase('sortant')==='street')break;
  }
  assert.equal(paused,true,'a real queued and moving phase is exercised');
  assert.equal(e.phase('entrant'),'inside');assert.equal(e.phase('sortant'),'street');
  return trace;
 };
 assert.deepEqual(play(true),play(false));
});

test('CAS-20: a sideways loop returning to the same spot is not goal progress',async()=>{
 const {sampleStreetRepeat}=await import('../public/street-transitions.js');
 const run=(positions,goal={x:5,z:0})=>positions.reduce((s,p,i)=>sampleStreetRepeat(s,
  {position:{x:p[0],z:p[1]},goal,plan:'route-a',time:i*.25}),null);
 const oscillating=[[0,0],[0,.25],[0,.47],[0,.24],[0,.03]];
 const repeated=run(oscillating);assert.equal(repeated.repeat,true);
 assert.deepEqual(run(oscillating),repeated);
 assert.equal(run([[0,0],[.1,.2],[.2,.44],[.35,.3],[.5,.04]]).repeat,false);
 assert.equal(run([[0,0],[0,0],[0,0],[0,0],[0,0]]).repeat,false);
 assert.equal(sampleStreetRepeat(repeated,{position:{x:0,z:0},goal:{x:1,z:0},plan:'route-a',time:1.25}).repeat,false);
});

test('CAS-20: the same two-person loop selects one ceding walker, moves continuously, and lets both progress',()=>{
 const dt=.05;
 const snapshot=reverse=>{
  const e=createStreetTransitions({catalog:{buildings:[]},crowdRelief:true});
  const make=(id,x,z,g)=>({id,x,z,walking:true,route:[{x:g,z:0}],plan:{key:id}});
  const all=[];
  let prior=new Map();
  for(let i=0;i<155;i++){
   const z=.4*(1-Math.cos(i*dt*2*Math.PI/1.4))/2,travel=Math.max(0,(i-26)*.032);
   const people=i<=26?[make('alba',-1,z,5),make('zara',1,z,-5)]:
    [make('alba',-1+travel,.95,5),make('zara',1-travel,-.95,-5)];
   const out=e.update({residents:reverse?people.reverse():people,dt}).sort((a,b)=>a.id.localeCompare(b.id));
   for(const p of out)if(prior.has(p.id))assert.ok(distance(p,prior.get(p.id))<=2.1*dt+1e-6);
   assert.ok(distance(out[0],out[1])>=.61,'bodies do not cross on the same tile');
   all.push(out.map(p=>[p.id,p.x,p.z]));
   prior=new Map(out.map(n=>[n.id,n]));
  }
  assert.equal(e.stats.repeatDetours,1);
  assert.equal(all[26][0][1],-1,'the first walker does not take the detour');
  assert.ok(all[26][1][1]<.98&&all[26][1][2]>.09,'the ceding walker physically takes a lateral step before the routes are released');
  assert.ok(all.at(-1)[0][1]>2.5&&all.at(-1)[1][1]<-2.5);
  return all;
 };
 assert.deepEqual(snapshot(false),snapshot(false));
 assert.deepEqual(snapshot(true),snapshot(false));
});

test('CAS-22: Cindy and her grounded bag separately occupy the same doorway until both move aside',()=>{
 const n=resident(),e=createStreetTransitions({catalog,crowdRelief:true});
 const player={x:6.34,z:0},bag={x:6.55,z:0},position=structuredClone(player),bagPosition=structuredClone(bag);
 e.update({residents:[n],locations:{one:room}});
 const exit=(person,carry)=>e.update({residents:[n],locations:{one:null},dt:.05,playerPosition:person,thresholdLuggage:[carry]});
 for(let i=0;i<20;i++)assert.equal(exit(player,bag).length,0);
 assert.deepEqual(player,position);assert.deepEqual(bag,bagPosition);
 for(let i=0;i<20;i++)assert.equal(exit(player,{x:5,z:2.8}).length,0,'Cindy alone occupies the threshold');
 for(let i=0;i<20;i++)assert.equal(exit({x:5,z:2.4},bag).length,0,'bag alone still occupies the threshold');
 assert.equal(e.phase('one'),'queued-exit');
 let view=exit({x:5,z:2.4},{x:5,z:2.8});
 assert.equal(view.length,1);
 for(let i=0;i<28;i++){
  const old=view[0];view=exit({x:5,z:2.4},{x:5,z:2.8});
  assert.ok(distance(view[0],old)<=.106);
  safe(view,catalog.buildings);
 }
 assert.ok(distance(view[0],catalog.buildings[0].door)>1);
});

test('Cantine deliveries walk to the actual storefront rather than the abstract neighbourhood marker',()=>{
 const {catalog:base}=actualCity();
 const sim=createLifeSimulation(characters,null,1000,{openAvenue:true,offlineCatchUp:false,startMinute:610});
 const places={...PLACES,...Object.fromEntries(RELATIONSHIP_VENUES.map(v=>[v.id,{name:v.label,...v.position}]))};
 const catalog=ensureSafeEntrances(buildInteriorCatalog(base.buildings,sim.residents,places,{streetFrontages:true,avenueHousing:true}));
 const building=catalog.buildings.find(b=>b.id===catalog.venueBuilding.cantine);
 const door=streetDoorFor(building,'cantine');
 const clear=(x,z,r)=>!catalog.buildings.some(b=>collides({x,z},b,r));
 const target=venueWorkApproach(building,'cantine',clear);
 assert.ok(distance(target,PLACES.cantine)>15);
 assert.ok(Math.abs(distance(target,door)-1.8)<1e-6);
 assert.equal(venueWorkApproach(building,'cantine',()=>false),null);
 sim.installResidentDirections((n,b)=>n.id==='miko'?{...b,kind:'work',place:'cantine',key:'test-real-cantine',foodDuty:'deliver',serviceInterior:true,outdoor:false,foodApproach:target}:null);
 sim.replanResident('miko');
 const miko=sim.get('miko');assert.deepEqual(miko.destination,target);
 const local={...miko,x:target.x,z:target.z,walking:false,route:[]};
 const engine=createStreetTransitions({catalog,crowdRelief:true});
 engine.update({residents:[local],locations:{miko:null}});
 const locations={miko:residentInterior(local,catalog)};
 let after=engine.update({residents:[local],locations,dt:.05});
 assert.equal(engine.phase('miko'),'entering');
 assert.equal(after.length,1);
 for(let i=0;i<100&&after.length;i++){
  after=engine.update({residents:[local],locations,dt:.05});
  safe(after,catalog.buildings);
 }
 assert.equal(engine.phase('miko'),'inside');
 assert.equal(after.length,0);
});

test('food work uses real doors without rerouting breaks or outside gardening',()=>{
 const sim=createLifeSimulation(characters,null,1000,{openAvenue:true,startMinute:3528,offlineCatchUp:false});
 const approach={cantine:{x:7.63,z:-11.43},jardin:{x:7.65,z:-19.14},gare:{x:-8.38,z:-81.72},epicerie:{x:-8.12,z:2.3}};
 sim.installFoodWorkApproach(id=>approach[id]);
 const work=(place,more={})=>({kind:'work',place,serviceInterior:true,outdoor:false,...more});
 const routes={tao:work('cantine'),nami:work('jardin'),miko:work('gare',{foodDuty:'collect'}),
  yuna:work('jardin',{serviceInterior:false,outdoor:true,streetPoint:{x:6.42,z:-29}}),
  alba:{kind:'meal',place:'cantine'},iris:work('epicerie',{foodDuty:'collect'})};
 sim.installResidentDirections((n,b)=>routes[n.id]?{...b,...routes[n.id],key:'doors:'+n.id}:null);
 for(const id of Object.keys(routes))sim.replanResident(id);
 for(const id of ['tao','nami','miko','iris'])assert.deepEqual(sim.get(id).destination,approach[routes[id].place]);
 assert.deepEqual(sim.get('yuna').destination,routes.yuna.streetPoint);
 assert.notDeepEqual(sim.get('alba').destination,approach.cantine);
});

test('a new room assignment in the same building still crosses distinct shop doors',()=>{
 const b={id:'food-building',x:10,z:0,w:6,d:12,door:{x:6.35,z:0,yaw:Math.PI/2},storefronts:[
  {venueId:'jardin',door:{x:6.35,z:-3,yaw:Math.PI/2}},
  {venueId:'cantine',door:{x:6.35,z:3,yaw:Math.PI/2}}]};
 const locations={one:{buildingId:b.id,type:'venue',venueId:'jardin'}};
 const n=resident('one',4.55,-3),e=createStreetTransitions({catalog:{buildings:[b]}});
 assert.equal(e.update({residents:[n],locations}).length,0);
 const dest={one:{buildingId:b.id,type:'venue',venueId:'cantine'}};
 e.update({residents:[n],locations:dest,dt:.05,deferExitIds:['one']});
 assert.equal(e.phase('one'),'deferred');
 let first,last,streetMotion=0;
 for(let i=0;i<240&&e.phase('one')!=='inside';i++){
  const rows=e.update({residents:[n],locations:dest,dt:.05});
  safe(rows,[b]);const a=rows[0];if(a){first??=a;last=a;if(a.walking)streetMotion++;}
 }
 assert.ok(first&&distance(first,b.storefronts[0].door)<.08);
 assert.ok(last&&distance(last,b.storefronts[1].door)<.08);
 assert.ok(streetMotion>40);assert.equal(e.phase('one'),'inside');
});

test('une responsable déjà de quart prend la vraie porte de la Cantine au chargement',()=>{
 const sim=createLifeSimulation(characters,null,1000,{openAvenue:true,startMinute:5475,offlineCatchUp:false});
 const alba=sim.get('alba'),key=alba.plan.key;
 assert.equal(alba.plan.place,'cantine');assert.equal(alba.plan.kind,'work');
 const target={x:7.63,z:-11.43};
 assert.notDeepEqual(alba.destination,target);
 sim.installFoodWorkApproach(id=>id==='cantine'?target:null);
 assert.ok(sim.replanResident('alba'));
 assert.equal(alba.plan.key,key,'le quart reste inchangé');
 assert.deepEqual(alba.destination,target);
 assert.deepEqual(alba.plan.foodApproach,target);
 const generation=alba.routeGeneration;
 assert.ok(sim.replanResident('alba'));
 assert.equal(alba.routeGeneration,generation,'pas de nouvelle route à chaque image');
});
