import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import {characters} from '../characters.mjs';
import {SOCIAL_GRAPH, getLoreProfile} from '../lore.mjs';
import {createLifeSimulation, PLACES, MINUTES_PER_SECOND} from '../simulation.mjs';
import {buildInteriorCatalog, residentInterior, interiorResidentPosition} from '../interiors.mjs';
import {AMBIENT_EXCHANGES, AMBIENT_DIALOGUE_LABEL, AMBIENT_DIALOGUE_LIMITS as LIMITS, createAmbientDialogue} from '../public/ambient-dialogue.js';

const resident = (id, x = 0, z = 0, other = {}) => ({id, x, z, held: false, walking: false, route: [], plan: {kind: 'social'}, ...other});
const pair = () => [resident('nova'), resident('jade', 1)];
function fixture(visibleResidents = pair(), relationships = SOCIAL_GRAPH) {
  const controller = createAmbientDialogue({residents: visibleResidents, relationships});
  const update = (time, extra = {}) => controller.update({time, visibleResidents, roomKey: 'street', ...extra});
  return {controller, visibleResidents, update};
}
function begin(update) {
  assert.deepEqual(update(0), []);
  assert.deepEqual(update(2), []);
  const lines = update(3);
  assert.equal(lines.length, 1);
  return lines[0];
}

test('every authored exchange is canonical, concise, alternating and explicitly simulated', () => {
  assert.equal(AMBIENT_EXCHANGES.length, SOCIAL_GRAPH.length);
  assert.equal(new Set(AMBIENT_EXCHANGES.map(e => e.edgeId)).size, AMBIENT_EXCHANGES.length);
  const covered = new Set();
  for (const exchange of AMBIENT_EXCHANGES) {
    const edge = SOCIAL_GRAPH.find(e => e.id === exchange.edgeId);
    assert.ok(edge, exchange.edgeId);
    assert.deepEqual(exchange.members, edge.members);
    assert.ok(exchange.lines.length >= 2 && exchange.lines.length <= 3);
    for (const [index, line] of exchange.lines.entries()) {
      assert.ok(exchange.members.includes(line.speakerId));
      if (index) assert.notEqual(line.speakerId, exchange.lines[index - 1].speakerId);
      assert.ok(line.text.length <= LIMITS.maxTextLength, line.text);
      assert.ok(line.text.split(/\s+/).length <= 17, line.text);
      assert.doesNotMatch(line.text, /Cindy|voyageuse|joueur|2026|2089|mot de passe|confidenc|secret|métier|biographie/i);
      covered.add(line.speakerId);
    }
    const people = exchange.members.map((id, index) => resident(id, index));
    const {update} = fixture(people);
    const first = begin(update);
    assert.equal(first.simulated, true);
    assert.equal(first.mode, 'scripted');
    assert.equal(first.sourceLabel, AMBIENT_DIALOGUE_LABEL);
    assert.equal(first.turn, 1);
    assert.equal(first.turnCount, exchange.lines.length);
    assert.equal(first.edgeId, edge.id);
    assert.equal(Object.isFrozen(first), true);
  }
  assert.deepEqual([...covered].sort(), characters.map(n => n.id).sort());
});

test('only one line is visible at once; a complete exchange alternates with readable dwell', () => {
  const {update} = fixture();
  let line = begin(update);
  const exchangeId = line.exchangeId;
  const speakers = [line.speakerId];
  for (let turn = 1; turn <= line.turnCount; turn++) {
    assert.equal(line.turn, turn);
    assert.ok(line.expiresAt - line.startedAt >= 3.6 - 1e-9);
    assert.ok(line.expiresAt - line.startedAt <= 6);
    const same = update(line.startedAt + .2);
    assert.equal(same.length, 1);
    assert.strictEqual(same[0], line, 'do not allocate a new DOM payload every frame');
    const next = update(line.expiresAt + .001);
    if (turn < line.turnCount) {
      assert.equal(next.length, 1);
      assert.equal(next[0].exchangeId, exchangeId);
      line = next[0];
      speakers.push(line.speakerId);
    } else assert.deepEqual(next, []);
  }
  assert.deepEqual(speakers, ['nova', 'jade', 'nova']);
});

test('unrelated pairs, player relationship state, missing positions and foreign IDs fail closed', () => {
  for (const people of [[resident('nova'), resident('iris', 1)], [resident('cindy'), resident('nova', 1)], [resident('nova'), {...resident('jade'), x: NaN}]]) {
    const {update} = fixture(people);
    for (const time of [0, 2, 3, 30, 300]) assert.deepEqual(update(time), []);
  }
  for (const relationships of [[], null, {npcs: {nova: {trust: 100}}}, [{members: ['nova', 'iris']}], [{members: ['nova', 'jade', 'iris']}]]) {
    const {update} = fixture(pair(), relationships);
    for (const time of [0, 2, 3, 100]) assert.deepEqual(update(time), []);
  }
  const controller = createAmbientDialogue({residents: pair()});
  controller.update({time: 0, visibleResidents: pair()});
  controller.update({time: 2, visibleResidents: pair()});
  assert.equal(controller.update({time: 3, visibleResidents: pair()}).length, 1, 'safe authored defaults work without importing lore');
});

test('distance uses actual room-local x/z, not plan destinations or relationship strength', () => {
  const {update, visibleResidents} = fixture();
  visibleResidents[1].x = LIMITS.maxDistance + .01;
  visibleResidents[0].destination = visibleResidents[1].destination = {x: 0, z: 0};
  for (const time of [0, 2, 3, 10]) assert.deepEqual(update(time), []);
  visibleResidents[1].x = LIMITS.maxDistance;
  assert.deepEqual(update(11), []);
  assert.equal(update(12).length, 1);
  visibleResidents[1].z = .01;
  assert.deepEqual(update(12.01), [], 'separation cancels immediately, before the scan interval');
  const indoor = fixture([resident('nova', -2, 3), resident('jade', -2, 5)]);
  assert.equal(begin(indoor.update).roomKey, 'street');
});

test('work, sleep, hygiene, held, busy and unavailable residents never participate', () => {
  for (const status of [{plan: {kind: 'work'}}, {plan: {kind: 'rest'}}, {plan: {kind: 'hygiene'}}, {plan: {kind: 'sleep'}}, {held: true}, {busy: true}, {sleeping: true}, {canTalk: false}]) {
    for (const member of [0, 1]) {
      const people = pair();
      Object.assign(people[member], status);
      const {update} = fixture(people);
      for (const time of [0, 2, 3, 100]) assert.deepEqual(update(time), []);
    }
  }
  const people = pair();
  for (const n of people) { n.walking = true; n.route = [{x: 2, z: 2}]; }
  const before = structuredClone(people);
  begin(fixture(people).update);
  assert.deepEqual(people, before, 'walking chatter never holds residents or changes their routes');
});

test('departure, room changes, chat, pause and new busy states clear immediately and do not resume stale lines', () => {
  const interruptions = [
    {visibleResidents: [resident('nova')]},
    {roomKey: 'building-1:venue:cafe:2'},
    {roomKey: 'building-1:venue:cafe:3'},
    {chatNpcId: 'iris'}, {paused: true},
    {visibleResidents: [resident('nova', 0, 0, {held: true}), resident('jade', 1)]},
    {visibleResidents: [resident('nova'), resident('jade', 1, 0, {plan: {kind: 'work'}})]},
    {observer: {x: 99, z: 99}}, {observer: {x: NaN, z: 0}},
  ];
  for (const interruption of interruptions) {
    const {update} = fixture();
    const first = begin(update);
    assert.deepEqual(update(3.01, interruption), []);
    assert.deepEqual(update(3.02), []);
    assert.deepEqual(update(33), []);
    let later;
    for (let time = 34; time <= 68; time++) {
      const lines = update(time);
      if (lines.length) { later = lines[0]; break; }
    }
    assert.ok(later);
    assert.notEqual(later.exchangeId, first.exchangeId);
    assert.equal(later.turn, 1);
  }
});

test('fresh chat and paused views cannot start ambient dialogue, including for a different NPC', () => {
  for (const gate of [{paused: true}, {chatNpcId: 'iris'}, {roomKey: {}}, {roomKey: 'x'.repeat(161)}]) {
    const {update} = fixture();
    for (const time of [0, 2, 3, 30, 600]) assert.deepEqual(update(time, gate), []);
  }
});

test('all pairs share a 30–60 second cooldown after completion and never queue missed exchanges', () => {
  const {update} = fixture();
  let first = begin(update), time = first.startedAt, last = first;
  while (time < 30) {
    const lines = update(time += .25);
    if (!lines.length) break;
    last = lines[0];
  }
  const ended = time;
  for (time = ended + .25; time < ended + LIMITS.minCooldown; time += .25) assert.deepEqual(update(time), []);
  let next;
  for (; time <= ended + LIMITS.maxCooldown + LIMITS.settleSeconds + 1; time += .25) {
    const lines = update(time);
    if (lines.length) { next = lines[0]; break; }
  }
  assert.ok(next);
  assert.notEqual(next.exchangeId, first.exchangeId);
  assert.equal(next.turn, 1);
  assert.ok(next.startedAt - ended >= LIMITS.minCooldown);
  assert.deepEqual(update(10000), [], 'stale scene cannot play the next queued line');
  assert.deepEqual(update(10001), []);
  assert.ok(last.expiresAt <= ended + .01);
});

test('malformed and backwards clocks cannot leave old bubbles stuck onscreen', () => {
  for (const time of [NaN, Infinity, -1, undefined]) {
    const {update} = fixture();
    begin(update);
    assert.deepEqual(update(time), []);
    assert.deepEqual(update(4), []);
  }
  const {update} = fixture();
  begin(update);
  assert.deepEqual(update(1), []);
  assert.deepEqual(update(2), []);
  assert.deepEqual(update(3), []);
  assert.equal(update(4)[0].turn, 1);
});

test('observer range prevents distant chatter from consuming the visible exchange', () => {
  const people = [...pair(), resident('finn', 100), resident('iris', 101)];
  const {update} = fixture(people);
  update(0, {observer: {x: 100, z: 0}});
  update(2, {observer: {x: 100, z: 0}});
  assert.equal(update(3, {observer: {x: 100, z: 0}})[0].edgeId, 'finn:iris');
  assert.deepEqual(update(3.01, {observer: {x: 50, z: 0}}), []);
});

test('private player and resident data are never read or copied into output', () => {
  const privateRead = () => { throw new Error('private field was read'); };
  const people = pair();
  for (const n of people) for (const key of ['history','histories','memory','knowledge','npcMemory','profile','personal','role','intro','name','biography','playerConfidences']) {
    Object.defineProperty(n, key, {get: privateRead});
  }
  const edge = {members: ['nova', 'jade']};
  for (const key of ['sharedHistory','privateContext','memory']) Object.defineProperty(edge, key, {get: privateRead});
  const options = {residents: people, relationships: [edge]};
  for (const key of ['history','histories','playerMemory','knowledge']) Object.defineProperty(options, key, {get: privateRead});
  const controller = createAmbientDialogue(options);
  const input = {visibleResidents: people};
  for (const key of ['history','histories','playerMemory','knowledge']) Object.defineProperty(input, key, {get: privateRead});
  const run = time => { input.time = time; return controller.update(input); };
  const first = begin(run);
  assert.ok(AMBIENT_EXCHANGES.find(e => e.edgeId === first.edgeId).lines.some(l => l.text === first.text));
  const source = readFileSync(new URL('../public/ambient-dialogue.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /^import\s|\bfetch\s*\(|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB|sendBeacon|setInterval\s*\(/m);
  assert.doesNotMatch(JSON.stringify(first), /history|memory|knowledge|profile|private|role/i);
});

test('50 residents have bounded frame cost, immutable inputs and at most one visible line', () => {
  const people = characters.map((n, i) => resident(n.id, i % 5 * .3, Math.floor(i / 5) * .3));
  for (const n of people) { Object.freeze(n.plan); Object.freeze(n.route); Object.freeze(n); }
  Object.freeze(people);
  const {update} = fixture(people);
  const ids = new Set(), starts = [];
  const before = performance.now();
  for (let frame = 0; frame < 36000; frame++) {
    const time = frame / 60, lines = update(time);
    assert.ok(lines.length <= LIMITS.maxVisibleLines);
    if (lines.length && !ids.has(lines[0].exchangeId)) {
      ids.add(lines[0].exchangeId); starts.push(time);
    }
  }
  assert.ok(starts.length > 3 && starts.length <= 20, String(starts.length));
  for (let i = 1; i < starts.length; i++) assert.ok(starts[i] - starts[i - 1] > 30);
  assert.ok(performance.now() - before < 5000, '36,000 frame updates should stay inexpensive even on CI');
});

function cityFixture() {
  const buildings = [];
  for (const side of [-1, 1]) for (let z = 22; z > -110; z -= 18) {
    if (z === -32) continue;
    for (const [x, w, d, h] of [[18,15,13,32], [38,18,14,60], [60,20,17,80]]) buildings.push({x: side * x, z, w, d, h});
  }
  buildings.push({x: 0, z: -115, w: 16, d: 13, h: 64});
  const life = createLifeSimulation(characters.map(n => ({...n, friendId: getLoreProfile(n.id).friendId})), null, 1000);
  return {life, catalog: buildInteriorCatalog(buildings, life.residents, PLACES)};
}

test('a real simulated day produces street and indoor exchanges using actual rendered positions', () => {
  const {life, catalog} = cityFixture();
  const controllers = new Map(), seen = new Set(), starts = [], visitedEdges = new Set();
  // Observe each real room independently to measure opportunities, without moving
  // residents or using artificial pairs. In the game one controller is global.
  for (let time = 0; time <= 1440 / MINUTES_PER_SECOND; time += .5) {
    if (time) life.advance(.5);
    const views = new Map([['street', []]]);
    for (const n of life.residents) {
      const loc = residentInterior(n, catalog);
      const roomKey = loc ? `${loc.buildingId}:${loc.type}:${loc.venueId || loc.residentId}` : 'street';
      if (!views.has(roomKey)) views.set(roomKey, []);
      views.get(roomKey).push(loc ? {...n, ...interiorResidentPosition(n), walking: false} : n);
    }
    // Every known room is also updated when empty, so departures are not hidden.
    for (const roomKey of views.keys()) if (!controllers.has(roomKey)) controllers.set(roomKey, createAmbientDialogue({residents: life.residents, relationships: SOCIAL_GRAPH}));
    for (const [roomKey, controller] of controllers) {
      const visibleResidents = views.get(roomKey) || [];
      const lines = controller.update({time, visibleResidents, roomKey, observer: roomKey === 'street' ? PLACES.place : {x: 0, z: 0}});
      assert.ok(lines.length <= 1);
      if (!lines.length) continue;
      const line = lines[0], a = visibleResidents.find(n => n.id === line.speakerId), b = visibleResidents.find(n => n.id === line.listenerId);
      assert.ok(a && b, 'both speakers are in the current room, not just at its outdoor door');
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) <= LIMITS.maxDistance);
      assert.ok(!['work','rest','hygiene'].includes(a.plan.kind));
      assert.ok(!['work','rest','hygiene'].includes(b.plan.kind));
      if (!seen.has(roomKey + line.exchangeId)) {
        seen.add(roomKey + line.exchangeId); starts.push({roomKey, time, edgeId: line.edgeId}); visitedEdges.add(line.edgeId);
      }
    }
  }
  const street = starts.filter(x => x.roomKey === 'street'), indoors = starts.filter(x => x.roomKey !== 'street');
  assert.ok(street.length >= 3 && street.length <= 20, JSON.stringify(street));
  assert.ok(indoors.length >= 2, JSON.stringify(indoors));
  assert.ok(visitedEdges.size >= 4);
  assert.ok(indoors.some(x => x.roomKey.endsWith(':cafe')));
  assert.ok(indoors.some(x => x.roomKey.endsWith(':cantine') || x.roomKey.endsWith(':marche')));
});
