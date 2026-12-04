import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { buildInteriorCatalog, ensureSafeEntrances } from '../interiors.mjs';
import { STREET_SPACES, STREET_BINS, createStreetSpaces, drawStreetSpaces, gardenWalkway } from '../public/street-spaces.js';

import {RECOVERY_POINTS} from '../public/survival.js';

const source = fs.readFileSync(new URL('../public/game.js', import.meta.url), 'utf8');
// Extract the real seeded generation, not an approximation at x=18/38/60.
const context = {};
vm.createContext(context);
vm.runInContext(source.slice(source.indexOf('let seed=7814'), source.indexOf('// The skyline landmark')) + '\nglobalThis.layout=colliders;', context);
const buildings = [...JSON.parse(JSON.stringify(context.layout)), { x: 0, z: -115, w: 16, d: 13, h: 64 }];
const gardens = createStreetSpaces();
const overlap = (p, c, r = .32) => Math.abs(p.x - c.x) < c.w / 2 + r && Math.abs(p.z - c.z) < c.d / 2 + r;
const safe = (p, ignore = null) => !buildings.some(b => overlap(p, b)) && gardens.isPositionSafe(p.x, p.z, .32, ignore);
const segment = (from, to, step = .08) => {
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / step));
  return Array.from({ length: steps + 1 }, (_, i) => ({ x: from.x + (to.x - from.x) * i / steps, z: from.z + (to.z - from.z) * i / steps }));
};
const primitives = spaceId => {
  const calls = [];
  drawStreetSpaces(Object.fromEntries(['box', 'cylinder', 'sphere'].map(kind => [kind, (...a) => calls.push([kind, ...a])])), spaceId);
  return calls;
};
const primitiveBounds = ([kind, x, y, z, ...a]) => {
  const size = kind === 'box' ? a.slice(0, 3).map(v => v / 2) : kind === 'cylinder' ? [a[0], a[1] / 2, a[0]] : [a[0], a[0], a[0]];
  return { minX: x - size[0], maxX: x + size[0], minY: y - size[1], maxY: y + size[1], minZ: z - size[2], maxZ: z + size[2], x, y, z, w: size[0] * 2, h: size[1] * 2, d: size[2] * 2 };
};
const boundsOverlap = (a, b, radius = 0) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 + radius && Math.abs(a.z - b.z) < (a.d + b.d) / 2 + radius;
const near = (a, b) => Math.abs(a - b) < 1e-8;

test('two bounded original gardens leave the seeded city and all 43 building addresses unchanged', () => {
  assert.equal(buildings.length, 43);
  assert.equal(createHash('sha256').update(JSON.stringify(context.layout)).digest('hex'), 'db7153b85962fbf0e9c755f36dbf303ebf961423c4af32a2548a962edceed71a');
  assert.equal(STREET_SPACES.length, 2);
  assert.equal(gardens.seats.length, 4);
  assert.equal(gardens.hotspots.filter(h => h.kind === 'observation').length, 2);
  assert.ok(JSON.stringify(STREET_SPACES).length < 10000);
  assert.equal(new Set(gardens.colliders.map(c => c.id)).size, gardens.colliders.length);
  assert.equal(new Set(gardens.hotspots.map(h => h.id)).size, gardens.hotspots.length);
  for (const space of STREET_SPACES) {
    assert.ok(Object.isFrozen(space) && Object.isFrozen(space.bounds) && Object.isFrozen(space.seats));
    assert.ok(space.title && space.description && space.entrance && space.avenue && space.exit);
    const b = space.bounds, box = { x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2, w: b.maxX - b.minX, d: b.maxZ - b.minZ };
    for (const building of buildings) assert.equal(boundsOverlap(box, building, .32), false, `${space.id}: margin to real building ${building.x},${building.z}`);
  }
  assert.throws(() => { STREET_SPACES[0].seats[0].x = 1; }, TypeError);
  const module = fs.readFileSync(new URL('../public/street-spaces.js', import.meta.url), 'utf8');
  assert.doesNotMatch(module, /Math\.random|Date\.now|localStorage|sessionStorage|fetch\(|AudioContext|from\s+['"]\//);
});

test('geometry is finite, deterministic, detailed and below both mobile budgets', () => {
  let totalTriangles = 0;
  for (const space of STREET_SPACES) {
    const calls = primitives(space.id);
    assert.deepEqual(calls, primitives(space.id));
    assert.ok(calls.length > 100 && calls.length < 350, `${space.id}: ${calls.length} primitives`);
    let triangles = 0;
    for (const call of calls) {
      const [kind, ...a] = call, colorIndex = kind === 'box' ? 6 : kind === 'cylinder' ? 5 : 4;
      assert.ok(a.slice(0, colorIndex).every(Number.isFinite));
      assert.ok(a.slice(3, colorIndex).every(n => n > 0));
      assert.equal(a[colorIndex].length, 3);
      assert.ok(a[colorIndex].every(n => Number.isFinite(n) && n >= 0 && n <= 1));
      assert.ok(Number.isFinite(a[colorIndex + 1]));
      if (kind === 'cylinder') assert.ok(Number.isInteger(a[7]) && a[7] >= 5 && a[7] <= 12);
      triangles += kind === 'box' ? 12 : kind === 'cylinder' ? a[7] * 3 : 120;
      const p = primitiveBounds(call), bounds = space.bounds;
      // The only extension is the flat 3.1 m entrance tongue to the pavement.
      const minX = space.side < 0 ? bounds.minX : 9.4, maxX = space.side < 0 ? -9.4 : bounds.maxX;
      assert.ok(p.minX >= minX - 1e-8 && p.maxX <= maxX + 1e-8, `${space.id}/${kind}: x bounds`);
      assert.ok(p.minZ >= bounds.minZ - 1e-8 && p.maxZ <= bounds.maxZ + 1e-8, `${space.id}/${kind}: z bounds`);
      assert.ok(p.minY >= bounds.minY - 1e-8 && p.maxY <= bounds.maxY + 1e-8, `${space.id}/${kind}: y bounds`);
      for (const building of buildings) assert.equal(boundsOverlap(p, building), false, 'no new primitive intersects a real building');
    }
    totalTriangles += triangles;
    assert.ok(calls.some(c => c.at(-1) === 8), 'ceramic surfaces use the new procedural material');
    assert.ok(calls.some(c => c[0] === 'box' && c.at(-1) === 10), 'seats use the new biocomposite material');
    assert.ok(calls.some(c => c[0] === 'cylinder' && c.at(-2) === 9), 'hardware uses the new brushed metal material');
  }
  assert.ok(totalTriangles < 12000, `${totalTriangles} combined triangles`);
  assert.deepEqual(primitives(), [...primitives('west-mist'), ...primitives('east-resonance'), ...primitives('bins')]);
  assert.throws(() => drawStreetSpaces({}), TypeError);
});

test('flat walking surfaces connect the avenue and every hotspot with a .32 m body radius', () => {
  for (const space of STREET_SPACES) {
    const calls = primitives(space.id), floor = calls.find(([kind, x, y, z, w, h, d]) => kind === 'box' && x === space.x && z === -32 && w === 16 && h === .08 && d === 17);
    assert.ok(floor);
    assert.ok(near(floor[2] + floor[5] / 2, .045), 'garden and pavement are at the same level');
    assert.ok(calls.some(([kind, x, y, z, w, h, d]) => kind === 'box' && near(x, space.side * 10.95) && near(y + h / 2, .045) && near(w, 3.1) && near(d, 3.2)), 'flat entrance tongue');
    for (const dz of [-1.25, 0, 1.25]) for (const p of segment({ ...space.avenue, z: -32 + dz }, { x: space.side * 28.1, z: -32 + dz })) assert.ok(safe(p), `full-width main aisle stays open ${JSON.stringify(p)}`);
    for (const hotspot of gardens.hotspots.filter(h => h.spaceId === space.id)) {
      assert.ok(safe(hotspot), `${hotspot.id}: body radius fits`);
      assert.ok(Math.hypot(hotspot.x - hotspot.interactionAnchor.x, hotspot.z - hotspot.interactionAnchor.z) < 2.8);
      assert.ok(gardens.colliders.some(c => overlap(hotspot.interactionAnchor, c, 0)), `${hotspot.id}: visible support at action anchor`);
      const turn = { x: hotspot.x, z: -32 };
      for (const p of [...segment(space.avenue, turn), ...segment(turn, hotspot)]) assert.ok(safe(p), `${hotspot.id}: continuous route from avenue ${JSON.stringify(p)}`);
    }
    for (const p of [space.entrance, space.avenue, space.exit]) assert.ok(safe(p));
  }
  for (const x of [-7, -6, -3, 3, 6, 7]) for (let z = -104; z <= 31; z += .2) assert.ok(gardens.isPositionSafe(x, z), 'canonical street routes unchanged');
  for (const z of [24, -10, -45, -80, -101]) for (let x = -8; x <= 8; x += .2) assert.ok(gardens.isPositionSafe(x, z), 'all canonical crossings unchanged');
});

test('each seat has an aligned camera, real support, clear torso and a safe reversible approach', () => {
  for (const seat of gardens.seats) {
    const calls = primitives(seat.spaceId), own = gardens.colliders.find(c => c.id === seat.colliderId);
    assert.equal(own?.kind, 'seat');
    assert.equal(own.seatId, seat.id);
    assert.equal(gardens.isPositionSafe(seat.x, seat.z), false, 'normal walking cannot pass through a bench');
    assert.ok(safe(seat.approach) && safe(seat.exit));
    assert.deepEqual(seat.exit, seat.approach);
    assert.ok(near(seat.eyeHeight, .95) && near(seat.seatHeight, .48));
    const dx = seat.approach.x - seat.x, dz = seat.approach.z - seat.z;
    assert.ok(near(Math.hypot(dx, dz), 1.25));
    assert.ok(dx * Math.sin(seat.yaw) - dz * Math.cos(seat.yaw) > 1.24, 'approach is in front of seated view');
    for (const p of segment(seat.approach, seat)) assert.ok(safe(p, seat.colliderId), `${seat.id}: docking crosses only its own bench`);
    const support = calls.map(primitiveBounds).filter(p => p.minX <= seat.x && p.maxX >= seat.x && p.minZ <= seat.z && p.maxZ >= seat.z && p.maxY <= seat.seatHeight + 1e-8);
    assert.ok(support.some(p => near(p.maxY, seat.seatHeight)), 'the camera sits above a real 48 cm surface');
    for (const shape of calls.map(primitiveBounds)) {
      if (shape.maxY <= seat.seatHeight + .001 || shape.minY >= 1.75) continue;
      assert.equal(overlap(seat, shape, .32), false, `${seat.id}: no support, back or arm intersects the seated upper body`);
    }
  }
  assert.equal(gardens.isPositionSafe(-16.2, -29, .32, 'west-mist-console'), false, 'ignore only permits an actual seat collider');
  for (const args of [[NaN, -32], [20, Infinity], [20, -32, -.1], [20, -32, 2]]) assert.equal(gardens.isPositionSafe(...args), false);
});

test('each furniture collision is tied to visible solid ground furniture, never an invisible field', () => {
  for (const collider of gardens.colliders) {
    assert.ok([collider.x, collider.z, collider.w, collider.d, collider.h].every(Number.isFinite));
    assert.ok(collider.w > 0 && collider.d > 0 && collider.h > 0);
    assert.ok(primitives(collider.spaceId).map(primitiveBounds).some(shape =>
      shape.minY < .5 && shape.maxY > .2 && Math.abs(shape.x - collider.x) < .1 && Math.abs(shape.z - collider.z) < .1 && shape.w >= collider.w - .08 && shape.d >= collider.d - .3
    ), `${collider.id}: visible low base or seat footprint`);
    for (const b of buildings) assert.equal(boundsOverlap(collider, b, .32), false);
  }
});

test('all 43 original entrances remain connected after adding both gardens', () => {
  const catalog = ensureSafeEntrances(buildInteriorCatalog(buildings, [], {}));
  assert.equal(catalog.buildings.length, 43);
  // Full-city four-neighbour flood fill uses the real .32 m player footprint.
  const step = .4, minX = -65, minZ = -105, nx = 326, nz = 343, seen = new Uint8Array(nx * nz), queue = [];
  const ix = x => Math.round((x - minX) / step), iz = z => Math.round((z - minZ) / step);
  const valid = (i, j) => i >= 0 && i < nx && j >= 0 && j < nz && safe({ x: minX + i * step, z: minZ + j * step });
  const start = iz(27) * nx + ix(0); seen[start] = 1; queue.push(start);
  for (let q = 0; q < queue.length; q++) {
    const index = queue[q], i = index % nx, j = Math.floor(index / nx);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di, nj = j + dj, next = nj * nx + ni;
      if (valid(ni, nj) && !seen[next]) { seen[next] = 1; queue.push(next); }
    }
  }
  const visited = p => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([di, dj]) => seen[(iz(p.z) + dj) * nx + ix(p.x) + di]);
  for (const b of catalog.buildings) {
    const d = b.door, outside = { x: d.x - Math.sin(d.yaw) * 1.8, z: d.z + Math.cos(d.yaw) * 1.8 };
    assert.ok(gardens.isPositionSafe(outside.x, outside.z), `${b.id}: garden does not obstruct original entrance`);
    assert.ok(visited(outside), `${b.id}: still reachable from the avenue`);
    for (const p of segment(outside, { x: d.x - Math.sin(d.yaw) * .4, z: d.z + Math.cos(d.yaw) * .4 })) assert.ok(gardens.isPositionSafe(p.x, p.z), `${b.id}: normal door approach unchanged`);
  }
  for (const hotspot of gardens.hotspots) assert.ok(visited(hotspot), `${hotspot.id}: reachable in full-city flood fill`);
});

test('hydrology choices are deterministic, optional, bounded and never grant resources', () => {
  const h = gardens.hotspots.find(h => h.id === 'mist-regulator'), context = { player: { x: h.x, z: h.z }, isStreet: true };
  const before = JSON.stringify(gardens);
  assert.equal(gardens.interact(h.id, undefined, context).choices.length, 3);
  for (const choice of ['roots', 'air', 'store']) {
    const a = gardens.interact(h.id, choice, context), b = gardens.interact(h.id, choice, context);
    assert.deepEqual(a, b); assert.equal(a.ok, true); assert.equal(a.correct, choice === 'roots');
    assert.ok(a.text.length < 600 && a.title.length < 100);
    assert.deepEqual(Object.keys(a).sort(), ['choices', 'correct', 'ok', 'text', 'title']);
  }
  assert.match(gardens.interact(h.id, 'roots', context).text, /pas d’eau potable/);
  assert.equal(JSON.stringify(gardens), before, 'even correct answers do not alter persistence or world state');
  const first = gardens.interact(h.id, undefined, context); first.choices[0].label = 'mutated';
  assert.notEqual(gardens.interact(h.id, undefined, context).choices[0].label, 'mutated');
});

test('only an explicit nearby listen action calls the optional original sound cue', () => {
  const cues = [], instance = createStreetSpaces({ onCue: id => { cues.push(id); return true; } });
  const h = instance.hotspots.find(h => h.id === 'resonant-membranes'), context = { player: { x: h.x, z: h.z }, isStreet: true };
  assert.deepEqual(cues, []);
  instance.interact(h.id, undefined, context); instance.interact(h.id, 'explain', context);
  assert.deepEqual(cues, []);
  const played = instance.interact(h.id, 'listen', context);
  assert.equal(played.cuePlayed, true); assert.deepEqual(cues, ['garden']);
  assert.match(played.text, /ne change ni vos ressources ni votre progression/);
  const muted = createStreetSpaces().interact(h.id, 'listen', context);
  assert.equal(muted.cuePlayed, false); assert.match(muted.text, /activez le son/);
  const unavailable = createStreetSpaces({ onCue() { throw new Error('unavailable'); } }).interact(h.id, 'listen', context);
  assert.equal(unavailable.ok, true); assert.equal(unavailable.cuePlayed, false);
  for (const [id, choice, ctx] of [
    [h.id, 'listen', { ...context, isStreet: false }],
    [h.id, 'listen', { ...context, player: { x: h.x + 2.81, z: h.z } }],
    [h.id, 'listen', { ...context, player: { x: NaN, z: h.z } }],
    [h.id, 'listen', null], [h.id, 'unknown', context], ['unknown', 'listen', context]
  ]) assert.equal(instance.interact(id, choice, ctx).ok, false);
  assert.deepEqual(cues, ['garden'], 'invalid or stale interaction cannot play sound');
});


test('real seeded façades leave every bin and loose can on the walkable side',()=>{
 const bins=primitives('bins').map(primitiveBounds);
 assert.ok(bins.length<=STREET_BINS.length*6);
 for(const shape of bins)assert.ok(buildings.every(b=>!boundsOverlap(shape,b,.25)));
 for(const bin of STREET_BINS){
  assert.ok(Math.abs(bin.x)>9.2);
  assert.ok(safe(bin.approach),bin.id+' real approach');
  const near={x:Math.sign(bin.x)*7.5,z:bin.z};
  assert.ok(segment(near,bin.approach).every(p=>safe(p))||
   STREET_SPACES.some(s=>bin.x>s.bounds.minX&&bin.x<s.bounds.maxX&&bin.z>s.bounds.minZ&&bin.z<s.bounds.maxZ),'a street bin directly adjoins its gap');
 }
 for(const p of RECOVERY_POINTS.filter(p=>p.itemId==='canette'))assert.ok(safe(p),p.id+' within real layout');
});

test('the new garden paths actually bend, lead to benches, and sit flat inside the walking corridor',()=>{
 for(const space of STREET_SPACES){
  const paths=gardenWalkway(space),[main,...branches]=paths,triangles=[];
  const draw={box(){},cylinder(){},sphere(){},tri:(...args)=>triangles.push(args)};
  drawStreetSpaces(draw,space.id);
  assert.equal(paths.length,3);assert.ok(Math.abs(main[0].x)>=9.4);
  assert.ok(Math.max(...main.map(p=>p.z))-Math.min(...main.map(p=>p.z))>.60);
  for(const p of main)assert.ok(safe(p),'the curved guide stays inside the old clear corridor');
  for(const [i,trail] of branches.entries()){
   const end=trail.at(-1);assert.equal(end.x,space.seats[i].approach.x);assert.equal(end.z,space.seats[i].approach.z);
   for(const point of trail)assert.ok(safe(point));
  }
  const paving=triangles.filter(f=>f[5]===18);
  assert.ok(paving.length>190&&paving.length<300);
  assert.ok(paving.flatMap(f=>f.slice(0,3)).every(([x,y,z])=>Math.abs(x)>=9.38&&Math.abs(x)<28.5&&Math.abs(z+32)<4.8&&y>.045&&y<.06));
 }
});
