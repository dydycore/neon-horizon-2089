import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { buildInteriorCatalog, ensureSafeEntrances } from '../interiors.mjs';
import { PLACES, LIFE_PROFILES } from '../simulation.mjs';
import { buildServiceCatalog } from '../services.mjs';
import { RELATIONSHIP_VENUES } from '../relationships.mjs';
import { getNarrativeState } from '../lore.mjs';
import { STREET_SPACES, createStreetSpaces } from '../public/street-spaces.js';
import { TABLETS, TABLET_CULTURE, TABLET_INTERACTION_DISTANCE, createPublicTablets, drawPublicTablets } from '../public/public-tablets.js';

const source = fs.readFileSync(new URL('../public/game.js', import.meta.url), 'utf8');
const context = {};
vm.createContext(context);
vm.runInContext(source.slice(source.indexOf('let seed=7814'), source.indexOf('// The skyline landmark')) + '\nglobalThis.layout=colliders;', context);
const buildings = [...JSON.parse(JSON.stringify(context.layout)), { x: 0, z: -115, w: 16, d: 13, h: 64 }];
const places = { ...PLACES, ...Object.fromEntries(RELATIONSHIP_VENUES.map(v => [v.id, { name: v.label, ...v.position }])) };
const catalog = ensureSafeEntrances(buildInteriorCatalog(buildings, [{ id: 'private-resident' }], places));
const serviceCatalog = buildServiceCatalog({ profiles: LIFE_PROFILES, places: PLACES });
const options = { catalog, places: PLACES, relationshipVenues: RELATIONSHIP_VENUES, serviceCatalog, streetSpaces: STREET_SPACES };
const tablets = createPublicTablets(options), gardens = createStreetSpaces();
const granted = RELATIONSHIP_VENUES.map(v => v.id);
const overlap = (p, c, r = .32) => Math.abs(p.x - c.x) < c.w / 2 + r && Math.abs(p.z - c.z) < c.d / 2 + r;
const primitives = id => {
  const calls = [];
  drawPublicTablets(Object.fromEntries(['box', 'cylinder', 'sphere'].map(kind => [kind, (...a) => calls.push([kind, ...a])])), id);
  return calls;
};
const boundsFor = ([kind, x, y, z, ...args]) => {
  const dimensions = kind === 'box' ? args.slice(0, 3) : kind === 'cylinder' ? [args[0] * 2, args[1], args[0] * 2] : Array(3).fill(args[0] * 2);
  return { x, y, z, w: dimensions[0], h: dimensions[1], d: dimensions[2] };
};
const segment = (a, b) => {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .08));
  return Array.from({ length: n + 1 }, (_, i) => ({ x: a.x + (b.x - a.x) * i / n, z: a.z + (b.z - a.z) * i / n }));
};

test('two compact public tablets preserve all 43 seeded buildings and clear foot traffic', () => {
  assert.equal(buildings.length, 43);
  assert.equal(createHash('sha256').update(JSON.stringify(context.layout)).digest('hex'), 'db7153b85962fbf0e9c755f36dbf303ebf961423c4af32a2548a962edceed71a');
  assert.deepEqual(TABLETS.map(t => [t.x, t.z]), [[-3, 13], [3, -58]]);
  assert.equal(TABLETS.length, 2);
  assert.equal(tablets.colliders.length, 2);
  assert.equal(tablets.hotspots.length, 2);
  for (const tablet of TABLETS) {
    assert.ok(Object.isFrozen(tablet) && Object.isFrozen(tablet.approach));
    for (const b of buildings) assert.equal(Math.abs(tablet.x - b.x) < (tablet.w + b.w) / 2 + .32 && Math.abs(tablet.z - b.z) < (tablet.d + b.d) / 2 + .32, false);
    assert.ok(Math.abs(tablet.x) + tablet.w / 2 + .32 < 5.8, 'main NPC lanes stay clear');
    for (const p of segment({ x: 0, z: tablet.approach.z }, tablet.approach)) {
      assert.ok(tablets.isPositionSafe(p.x, p.z, .32));
      assert.ok(gardens.isPositionSafe(p.x, p.z, .32));
      assert.ok(!buildings.some(b => overlap(p, b)));
    }
    const h = tablets.hotspots.find(h => h.id === tablet.id);
    assert.ok(tablets.colliders.some(c => overlap(h.interactionAnchor, c, 0)), 'action anchor is on the real solid');
    assert.ok(Math.hypot(h.x - h.interactionAnchor.x, h.z - h.interactionAnchor.z) < 2.8);
  }
  for (const b of catalog.buildings) {
    const d = b.door, approach = { x: d.x - Math.sin(d.yaw) * 1.8, z: d.z + Math.cos(d.yaw) * 1.8 };
    for (const p of segment(d, approach)) assert.ok(tablets.isPositionSafe(p.x, p.z, .32), `${b.id} entrance remains clear`);
  }
  for (const x of [-6, 6]) for (let z = -105; z <= 32; z += .25) assert.ok(tablets.isPositionSafe(x, z, .32));
});

test('original curved tablet geometry is deterministic and fits 1,200 total triangles', () => {
  let total = 0;
  for (const t of TABLETS) {
    const calls = primitives(t.id);
    assert.deepEqual(calls, primitives(t.id));
    assert.ok(calls.length >= 30 && calls.length <= 50);
    for (const call of calls) {
      const [kind, ...a] = call, colorIndex = kind === 'box' ? 6 : 5;
      assert.ok(a.slice(0, colorIndex).every(Number.isFinite));
      assert.ok(a.slice(3, colorIndex).every(n => n > 0));
      assert.equal(a[colorIndex].length, 3);
      assert.ok(a[colorIndex].every(n => Number.isFinite(n) && n >= 0 && n <= 1));
      assert.ok(Number.isFinite(a[colorIndex + 1]));
      total += kind === 'box' ? 12 : a[7] * 3;
      const p = boundsFor(call);
      assert.ok(p.x - p.w / 2 >= t.x - t.w / 2 - 1e-9 && p.x + p.w / 2 <= t.x + t.w / 2 + 1e-9);
      assert.ok(p.z - p.d / 2 >= t.z - t.d / 2 - 1e-9 && p.z + p.d / 2 <= t.z + t.d / 2 + 1e-9);
      assert.ok(p.y - p.h / 2 >= 0 && p.y + p.h / 2 <= t.h);
    }
    assert.equal(calls.filter(c => c[0] === 'cylinder' && c.at(-2) === 8).length, 5, 'five connected ceramic segments form a curved support');
    assert.ok(new Set(calls.filter(c => c[0] === 'cylinder').map(c => c[3])).size >= 3, 'support is curved, not a straight neon rectangle');
    assert.ok(calls.some(c => c[0] === 'box' && c[2] > 1.8), 'real hood above recessed screen');
  }
  assert.equal(total, 1188);
  assert.ok(total <= 1200);
  assert.deepEqual(primitives(), [...primitives(TABLETS[0].id), ...primitives(TABLETS[1].id)]);
  assert.deepEqual(primitives('missing'), []);
  assert.throws(() => drawPublicTablets({}), TypeError);
});

test('interaction is strictly local, on foot and in the street, with a 2.8 m maximum', () => {
  assert.equal(TABLET_INTERACTION_DISTANCE, 2.8);
  const t = TABLETS[0], context = { player: t.approach, isStreet: true, minute: 600 };
  assert.equal(tablets.interact(t.id, context).ok, true);
  assert.equal(tablets.nearby(t.approach, context).id, t.id);
  assert.equal(tablets.interact(t.id, { ...context, isStreet: false }).ok, false);
  assert.equal(tablets.interact(t.id, { ...context, seated: true }).ok, false);
  assert.equal(tablets.interact(t.id, { player: t.approach }).ok, false);
  assert.equal(tablets.interact(t.id, { ...context, player: { x: NaN, z: 13 } }).ok, false);
  assert.equal(tablets.interact(t.id, { ...context, player: { x: t.x + 2.8, z: t.interactionAnchor.z } }).ok, true);
  assert.equal(tablets.interact(t.id, { ...context, player: { x: t.x + 2.8001, z: t.interactionAnchor.z } }).ok, false);
  assert.equal(tablets.interact(TABLETS[1].id, context).ok, false);
  assert.equal(tablets.interact('not-a-tablet', context).ok, false);
  assert.equal(tablets.isPositionSafe(t.x, t.z), false);
  assert.equal(tablets.isPositionSafe(NaN, t.z), false);
  assert.equal(tablets.isPositionSafe(t.x, t.z, -.1), false);
});

test('the public directory uses actual catalog names, floors and exact corrected doors', () => {
  const view = tablets.view({ tabletId: TABLETS[0].id, minute: 600, player: TABLETS[0].approach });
  assert.equal(view.venues.length, Object.keys(PLACES).length + 1, 'includes public threshold declared by the service catalog');
  for (const v of view.venues) {
    const b = catalog.buildings.find(b => b.id === v.buildingId);
    assert.equal(v.name, b.venueNames[v.id]);
    assert.equal(v.floor, b.roomFloors.venues[v.id]);
    assert.deepEqual(v.door, b.door);
    assert.equal(v.buildingId, catalog.venueBuilding[v.id]);
    assert.match(v.address, new RegExp(`Étage ${v.floor}`));
    assert.equal(v.access, 'public');
    assert.match(v.distanceLabel, /à vol d’oiseau/);
    assert.deepEqual(tablets.route(v.id), { buildingId: b.id, type: 'venue', venueId: v.id, floor: v.floor, door: b.door, name: v.name, access: 'public' });
  }
  assert.equal(tablets.route('not-a-venue'), null);
  assert.ok(view.venues.some(v => Math.hypot(v.door.x - (PLACES[v.id]?.x || 0), v.door.z - (PLACES[v.id]?.z || 0)) > 5), 'catalog entrance, not a nearby outdoor plan marker');
});

test('private venues and routes require fresh grants and disappear after withdrawal', () => {
  const hidden = tablets.view(), shown = tablets.view({ authorizedVenueIds: new Set(granted) });
  for (const privateVenue of RELATIONSHIP_VENUES) {
    assert.ok(!JSON.stringify(hidden).includes(privateVenue.id));
    assert.ok(!JSON.stringify(hidden).includes(privateVenue.label));
    assert.equal(tablets.route(privateVenue.id), null);
    const entry = shown.venues.find(v => v.id === privateVenue.id);
    assert.equal(entry.name, privateVenue.label);
    assert.equal(entry.access, 'invitation');
    assert.ok(tablets.route(privateVenue.id, { authorizedVenueIds: [privateVenue.id] }));
    assert.equal(tablets.route(privateVenue.id, { authorizedVenueIds: [] }), null);
  }
  assert.deepEqual(tablets.view(), hidden, 'views carry no remembered permission');
  const omittedRestrictions = createPublicTablets({ catalog, places });
  for (const id of granted) assert.equal(omittedRestrictions.route(id), null, 'known restricted venues stay closed when optional metadata is omitted');
});

test('new unknown venues fail closed and do not silently become public', () => {
  const b = { id: 'one', label: 'One', x: 10, z: 0, w: 4, d: 4, door: { x: 7, z: 0, yaw: Math.PI / 2 }, venueIds: ['unknown', 'private', 'public'], venueNames: { unknown: 'Unknown secret', private: 'Private lab', public: 'Public lab' }, roomFloors: { venues: { unknown: 1, private: 1, public: 2 } } };
  const t = createPublicTablets({ catalog: { buildings: [b] }, serviceCatalog: { private: { access: 'private' }, public: { access: 'public' } } });
  assert.deepEqual(t.view().venues.map(v => v.id), ['public']);
  assert.equal(t.route('unknown', { authorizedVenueIds: ['unknown'] }), null);
  assert.ok(t.route('private', { authorizedVenueIds: ['private'] }));
  b.roomFloors.venues.public = null;
  assert.equal(t.view().venues[0].floor, null);
  assert.equal(t.route('public'), null, 'no fabricated floor');
});

test('public views never read biographies, homes, host identities or staff roster details', () => {
  const explode = { get() { throw new Error('Private field read'); } }, b = { ...catalog.buildings[0] };
  for (const key of ['apartmentIds', 'residents', 'profile', 'biography']) Object.defineProperty(b, key, explode);
  const c = { buildings: [b] };
  Object.defineProperty(c, 'homeBuilding', explode);
  const privateVenue = { id: granted[0] };
  Object.defineProperty(privateVenue, 'hostIds', explode);
  const entries = Object.fromEntries(Object.entries(serviceCatalog).map(([id, value]) => {
    const copy = { ...value };
    Object.defineProperty(copy, 'roster', explode);
    return [id, copy];
  }));
  const result = createPublicTablets({ catalog: c, places: PLACES, serviceCatalog: entries, relationshipVenues: [privateVenue] }).view({ authorizedVenueIds: granted });
  const serialized = JSON.stringify(result);
  for (const field of ['apartmentIds', 'homeBuilding', 'staffPresentIds', 'staffBusyIds', 'roster', 'biography', 'hostIds', 'private-resident']) assert.ok(!serialized.includes(field));
});

test('map contains only public entries, gardens and normalized physical positions', () => {
  const player = { x: 2, z: -20 }, view = tablets.view({ player }), { map } = view;
  assert.deepEqual({ x: map.youAreHere.x, z: map.youAreHere.z }, player);
  assert.equal(map.youAreHere.label, 'Vous êtes ici');
  assert.equal(map.buildings.length, 43);
  assert.equal(map.gardens.length, 2);
  assert.equal(map.tablets.length, 2);
  assert.deepEqual(map.northVector, { x: 0, z: -1 });
  for (const p of [map.youAreHere, ...map.venues, ...map.buildings, ...map.tablets, ...map.gardens]) {
    assert.ok(p.u >= 0 && p.u <= 1 && p.v >= 0 && p.v <= 1);
    assert.ok(Math.abs((map.bounds.maxX - map.bounds.minX) * p.u + map.bounds.minX - p.x) < 1e-8);
    assert.ok(Math.abs((map.bounds.maxZ - map.bounds.minZ) * p.v + map.bounds.minZ - p.z) < 1e-8);
  }
  for (const p of map.venues) assert.equal(p.x, catalog.buildings.find(b => b.id === p.buildingId).door.x);
  for (const p of map.gardens) assert.equal(p.x, STREET_SPACES.find(s => s.id === p.id).entrance.x);
  assert.ok(!Object.hasOwn(map, 'npcs') && !Object.hasOwn(map, 'residents'));
});

test('unknown world remains physical, with an explicit public-header action and no year reveal', () => {
  const fresh = tablets.view({ knownWorld: getNarrativeState([]) });
  assert.equal(fresh.world.place, null);
  assert.equal(fresh.world.year, null);
  assert.ok(!/Aurora|2089/.test(JSON.stringify(fresh.world)));
  assert.deepEqual(fresh.publicRecord, { placeLabel: 'Aurora, quartier des Passerelles', clueId: 'place_aurora' });
  assert.deepEqual(fresh.actions, [{ id: 'read-header', label: 'Lire l’en-tête du plan' }]);
  assert.ok(!JSON.stringify(fresh).includes('2089'));
  const known = tablets.view({ knownWorld: getNarrativeState(['place_aurora', 'year_2089']) });
  assert.equal(known.world.place, 'Aurora, quartier des Passerelles');
  assert.equal(known.world.year, 2089);
  assert.equal(tablets.view({ knownWorld: { place: 'Aurora', year: 2089 } }).world.year, null, 'raw canon is not discovery state');
  assert.equal(TABLET_CULTURE.length, 3);
  assert.ok(!/Cindy|Orion|2089|réactivation|perturbation|solution|hypothèse/.test(JSON.stringify(TABLET_CULTURE)));
});

const smallService = (entry, live) => {
  const cafeBuilding = catalog.buildings.find(b => b.venueIds.includes('cafe'));
  return createPublicTablets({ catalog: { buildings: [{ ...cafeBuilding, venueIds: ['cafe'] }] }, places: { cafe: PLACES.cafe }, serviceCatalog: { cafe: entry }, getServiceState: live });
};
const cafeService = (t, context = {}) => t.view(context).venues[0].service;

test('scheduled hours never imply live reception, and midnight/end boundaries stay exact', () => {
  const t = smallService({ windows: [{ start: 540, end: 720 }, { start: 1320, end: 1440 }, { start: 0, end: 60 }], hours: '00:00–01:00 / 09:00–12:00 / 22:00–24:00', alwaysAvailable: ['refill', 'toilet', 'not-public'] });
  for (const [minute, expected] of [[539, false], [540, true], [719.9, true], [720, false], [1320, true], [1439, true], [1440, true], [1500, false], [-1, true]]) {
    const service = cafeService(t, { minute });
    assert.equal(service.plannedNow, expected, String(minute));
    assert.equal(service.mode, 'schedule');
    assert.equal(service.deskOpen, null);
    assert.match(service.label, /présence à vérifier/);
    assert.ok(!/personnel présent|Accueil ouvert/.test(service.label));
    assert.ok(service.nextOpeningMinute > minute);
  }
  assert.deepEqual(cafeService(t).alwaysAvailable.map(s => s.id), ['refill', 'toilet']);
  assert.equal(cafeService(t).plannedNow, null);
  const overnight = smallService({ windows: [{ start: 1380, end: 60 }] });
  assert.equal(cafeService(overnight, { minute: 30 }).plannedNow, true);
  assert.equal(cafeService(overnight, { minute: 100 }).plannedNow, false);
  assert.equal(cafeService(smallService({}), { minute: 600 }).hours, null);
});

test('only a matching live service source may confirm personnel, without leaking identities', () => {
  const entry = { windows: [{ start: 540, end: 720 }] };
  let called = 0;
  const t = smallService(entry, id => { called++; return { venueId: id, deskOpen: true, staffPresentIds: ['secret-staff-id'], label: 'Secret medical detail', status: 'open' }; });
  assert.equal(called, 0, 'constructor does not resolve services');
  tablets.nearby(TABLETS[0].approach, { isStreet: true });
  assert.equal(called, 0, 'proximity never resolves views/services');
  const service = cafeService(t, { minute: 600 });
  assert.equal(called, 1);
  assert.equal(service.deskOpen, true);
  assert.equal(service.mode, 'live');
  assert.equal(service.status, 'open');
  assert.ok(!JSON.stringify(service).includes('secret') && !JSON.stringify(service).includes('Secret'));
  const noBody = cafeService(smallService(entry, id => ({ venueId: id, deskOpen: true, status: 'open', staffPresentIds: [] })), { minute: 600 });
  assert.equal(noBody.deskOpen, false);
  assert.equal(noBody.status, 'unknown');
  assert.equal(cafeService(smallService(entry, () => ({ venueId: 'other', deskOpen: true }))).mode, 'schedule');
  assert.equal(cafeService(smallService(entry, () => { throw new Error('Unavailable'); })).mode, 'schedule');
  const automated = cafeService(smallService({ automated: true }));
  assert.equal(automated.mode, 'automated');
  assert.equal(automated.deskOpen, false);
  assert.equal(automated.hours, '24 h/24');
});

test('module creates no clock, storage, network, DOM or frame work and changes no inputs', () => {
  const source = fs.readFileSync(new URL('../public/public-tablets.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /Math\.random|Date\.now|localStorage|sessionStorage|fetch\s*\(|setInterval|setTimeout|requestAnimationFrame|document\.|window\.|from\s+['"]\//);
  const before = JSON.stringify(options), context = { tabletId: TABLETS[0].id, player: { ...TABLETS[0].approach }, isStreet: true, authorizedVenueIds: [...granted], minute: 600, knownWorld: getNarrativeState([]) }, saved = JSON.stringify(context);
  const first = tablets.interact(TABLETS[0].id, context), second = tablets.interact(TABLETS[0].id, context);
  assert.deepEqual(first, second);
  first.view.venues[0].door.x += 1000;
  first.view.culture[0].text = 'Changed';
  assert.equal(JSON.stringify(options), before);
  assert.equal(JSON.stringify(context), saved);
  assert.deepEqual(tablets.interact(TABLETS[0].id, context), second);
  assert.deepEqual(createPublicTablets().view().venues, []);
});


test('a public screen cannot be read through the back of its solid housing',()=>{
 for(const tablet of TABLETS){assert.equal(tablets.interact(tablet.id,{player:{x:tablet.x,z:tablet.z-1},isStreet:true}).ok,false);assert.equal(tablets.interact(tablet.id,{player:tablet.approach,isStreet:true}).ok,true);}
});
