import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {selectSceneAction, isSceneActionAvailable} from '../public/scene-focus.js';
import {createInteriorRoom} from '../interiors.mjs';
import {createStreetSpaces} from '../public/street-spaces.js';

const context = (player = {}, colliders = [], maxDistance = 3.3) => ({
  player: {x: 0, z: 0, yaw: 0, ...player}, colliders, maxDistance
});
const action = (x, z, extra = {}) => ({x, z, label: 'Objet', ...extra});
const face = (from, to) => ({...from, yaw: Math.atan2(to.x - from.x, -(to.z - from.z))});
const freeze = value => {
  if (value && typeof value === 'object') {
    for (const item of Object.values(value)) freeze(item);
    Object.freeze(value);
  }
  return value;
};

test('focus prefers the looked-at object over closer lateral and rear actions', () => {
  const front = action(0, -2.6), side = action(.8, 0), behind = action(0, .25);
  assert.equal(selectSceneAction([side, behind, front], context()), front);
  assert.equal(selectSceneAction([behind], context()), null);
  assert.equal(selectSceneAction([action(2, 0)], context()), null);
  assert.equal(selectSceneAction([side], context()), side, 'near lateral props need no pixel aim');
});

test('forward follows the existing yaw convention in all four directions', () => {
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const front = action(2 * Math.sin(yaw), -2 * Math.cos(yaw));
    const rear = action(-front.x, -front.z);
    assert.equal(selectSceneAction([rear, front], context({yaw})), front);
  }
});

test('near doors remain available off-center without selecting doors behind the player', () => {
  const door = action(.7, -.12, {kind: 'door'});
  assert.equal(selectSceneAction([door], context()), door);
  assert.equal(isSceneActionAvailable(action(.7, .1, {kind: 'door'}), context()), true);
  assert.equal(isSceneActionAvailable(action(.1, .7, {kind: 'door'}), context()), false);
  assert.equal(isSceneActionAvailable(action(1.4, -.6), context()), true);
  assert.equal(isSceneActionAvailable(action(2.5, -.6), context()), false);
});

test('distance breaks angular ties and exact ties preserve original author order', () => {
  const first = action(0, -2), nearer = action(0, -1), equal = action(0, -1);
  assert.equal(selectSceneAction([first, nearer, equal], context()), nearer);
  assert.equal(selectSceneAction([equal, nearer], context()), equal);
  assert.equal(selectSceneAction([action(0, 0)], context()).z, 0);
});

test('available objects and repeatable actions take precedence over a generic menu at the same approach', () => {
  for (const genericKind of ['venue', 'activity', 'apartment']) for (const kind of ['object', 'repeatable']) {
    const menu = action(0, -1.5, {kind: genericKind, maxDistance: 3.1});
    const prop = action(0, -1.5, {kind, maxDistance: 2.8});
    for (const actions of [[menu, prop], [prop, menu]]) assert.equal(selectSceneAction(actions, context()), prop);
    assert.equal(isSceneActionAvailable(prop, context()), true);
  }
});

test('colocated priority does not promote unavailable, blocked, rear-facing or malformed objects', () => {
  const menu = action(0, -1, {kind: 'venue', maxDistance: 3.1});
  for (const prop of [
    {...menu, kind: 'object', maxDistance: .8},
    {...menu, kind: 'object', maxDistance: 2.8, interactionAnchor: {x: 0, z: .6}},
    {...menu, kind: 'repeatable', interactionAnchor: {x: 0, z: NaN}}
  ]) {
    assert.equal(isSceneActionAvailable(prop, context()), false);
    assert.equal(selectSceneAction([menu, prop], context()), menu);
    assert.equal(selectSceneAction([prop, menu], context()), menu);
  }
  const hidden = {...menu, kind: 'object', interactionAnchor: {x: .8, z: -2}};
  const ctx = context({}, [{x: .4, z: -1, w: .1, d: .1}]);
  assert.equal(isSceneActionAvailable(hidden, ctx), false);
  assert.equal(isSceneActionAvailable(menu, ctx), true);
  assert.equal(selectSceneAction([hidden, menu], ctx), menu);
});

test('local priority preserves other kinds, other approaches, aim winners and author ties', () => {
  const prop = action(0, -1.5, {kind: 'object', maxDistance: 2.8});
  for (const kind of [undefined, 'seat', 'exit', 'room', 'elevator', 'directory', 'water', 'meal', 'consequence']) {
    const other = action(0, -1.5, {kind, maxDistance: 3.1});
    assert.equal(selectSceneAction([prop, other], context()), other, `${kind} keeps its geometric priority`);
  }
  const neighboringMenu = action(0, -1.49, {kind: 'venue', maxDistance: 3.1});
  assert.equal(selectSceneAction([prop, neighboringMenu], context()), neighboringMenu,
    'nearby but distinct approaches are not merged');
  const menu = action(0, -1.5, {kind: 'venue', maxDistance: 3.1});
  const nearer = action(0, -.5, {kind: 'seat'});
  assert.equal(selectSceneAction([menu, prop, nearer], context()), nearer,
    'an independently winning scene target is unchanged');
  const second = {...prop, kind: 'repeatable'};
  assert.equal(selectSceneAction([menu, prop, second], context()), prop);
  assert.equal(selectSceneAction([menu, second, prop], context()), second);
});

test('hard range applies to the approach and a per-action limit can only narrow it', () => {
  const within = action(0, -2.8, {maxDistance: 2.8});
  assert.equal(isSceneActionAvailable(within, context()), true);
  assert.equal(isSceneActionAvailable({...within, z: -2.80001}, context()), false);
  assert.equal(isSceneActionAvailable(action(0, -3.3), context()), true);
  assert.equal(isSceneActionAvailable(action(0, -3.30001), context()), false);
  assert.equal(isSceneActionAvailable(action(0, -4, {maxDistance: 10}), context()), false);
  assert.equal(isSceneActionAvailable(action(0, -2), context({}, [], 1)), false);
});

test('visual anchors determine aim but cannot authorize a distant approach or distant prop', () => {
  const prop = action(.5, 0, {interactionAnchor: {x: 0, y: 1.2, z: -1.2}});
  assert.equal(selectSceneAction([prop], context()), prop);
  assert.equal(selectSceneAction([prop], context({yaw: Math.PI})), null);
  assert.equal(isSceneActionAvailable(action(0, -20, {interactionAnchor: {x: 0, z: -1}}), context()), false);
  assert.equal(isSceneActionAvailable(action(0, -1, {interactionAnchor: {x: 0, z: -20}}), context()), false);
  assert.equal(isSceneActionAvailable(action(0, -3, {interactionAnchor: {x: 0, z: -5}}), context()), false);
});

test('solid, thin and diagonal walls occlude interaction without ray sampling gaps', () => {
  for (const wall of [
    {x: 0, z: -1, w: 2, d: .2},
    {x: 0, z: -1.123456, w: 2, d: .000001},
    {x: 0, z: -1, w: .01, d: .01}
  ]) assert.equal(selectSceneAction([action(0, -2)], context({}, [wall])), null);
  const diagonal = action(2, -2), wall = {x: 1, z: -1, w: .05, d: .05};
  assert.equal(selectSceneAction([diagonal], context({}, [wall])), null);
  assert.equal(isSceneActionAvailable(action(0, -2), context({}, [{x: 2, z: -1, w: 1, d: 1}])), true);
});

test('objects on a compact support remain usable from a clear approach', () => {
  const prop = action(0, -1, {interactionAnchor: {x: 0, z: -2}});
  const support = {x: 0, z: -2, w: 2.4, d: 1.5};
  assert.equal(selectSceneAction([prop], context({}, [support])), prop);
  assert.equal(isSceneActionAvailable(prop, context({z: -.5}, [support])), true);
});

test('support exception never skips another wall, furniture, overlapping wall or a remote blocker', () => {
  const prop = action(0, -.5, {interactionAnchor: {x: 0, z: -2}});
  const support = {x: 0, z: -2, w: 2.4, d: 1.5};
  for (const blocker of [
    {x: 0, z: -1, w: 2, d: .01},
    {x: 0, z: -1, w: .3, d: .3},
    {x: 0, z: -2, w: 5, d: .1},
    {x: 0, z: -2, w: 1, d: 1}
  ]) {
    assert.equal(isSceneActionAvailable(prop, context({}, [support, blocker])), false);
    assert.equal(isSceneActionAvailable(prop, context({}, [blocker, support])), false);
  }
  assert.equal(isSceneActionAvailable(prop, context({}, [{x: 0, z: -1, w: .4, d: .4}])), false,
    'a compact blocker not containing the endpoint is not a support');
});

test('support exemption is bounded and cannot pass through facades or embedded approach points', () => {
  const prop = action(0, -.4, {interactionAnchor: {x: 0, z: -2}});
  for (const collider of [
    {x: 0, z: -2, w: 16, d: 1},
    {x: 0, z: -2, w: 3, d: .1},
    {x: 0, z: -2, w: 3, d: 2.8},
    {x: 0, z: -1, w: 3, d: 1.5}
  ]) assert.equal(isSceneActionAvailable(prop, context({}, [collider])), false);
  assert.equal(isSceneActionAvailable(action(0, -2), context({}, [{x: 0, z: -2, w: 2, d: 1}])), false,
    'a solid approach is not granted the visual-anchor exception');
  assert.equal(isSceneActionAvailable(action(0, -2), context({}, [{x: 0, z: 0, w: 1, d: 1}])), false,
    'a discontinuous move into an obstacle fails closed');
});

test('a visible anchor never bypasses a wall hiding the authored approach', () => {
  const prop = action(1.5, -1, {interactionAnchor: {x: 0, z: -1}});
  assert.equal(isSceneActionAvailable(prop, context({}, [{x: .75, z: -.5, w: .2, d: .2}])), false);
});

test('press-time validation rejects stale targets after movement, turns and obstacle changes', () => {
  const target = action(0, -2), ctx = context();
  const selected = selectSceneAction([target], ctx);
  assert.equal(selected, target);
  assert.equal(isSceneActionAvailable(selected, ctx), true);
  ctx.player.z = 1.4;
  assert.equal(isSceneActionAvailable(selected, ctx), false, 'backing away invalidates HUD target');
  ctx.player.z = 0; ctx.player.x = 50;
  assert.equal(isSceneActionAvailable(selected, ctx), false, 'teleport invalidates HUD target');
  ctx.player.x = 0; ctx.player.yaw = Math.PI;
  assert.equal(isSceneActionAvailable(selected, ctx), false, 'turning away invalidates HUD target');
  ctx.player.yaw = 0; ctx.colliders.push({x: 0, z: -1, w: 1, d: .1});
  assert.equal(isSceneActionAvailable(selected, ctx), false, 'new obstacle is checked immediately');
});

test('malformed inputs fail closed without throwing or trusting string coordinates', () => {
  for (const actions of [null, undefined, {}, 'objects', 12]) assert.equal(selectSceneAction(actions, context()), null);
  const target = action(0, -1);
  for (const ctx of [null, undefined, {}, {player: {}}, context({x: NaN}), context({z: Infinity}),
    context({yaw: NaN}), context({yaw: '0'}), context({}, [], NaN), context({}, [], Infinity),
    context({}, [], 0), context({}, [], -1), {...context(), colliders: null}, {...context(), colliders: {}}]) {
    assert.equal(selectSceneAction([target], ctx), null);
    assert.equal(isSceneActionAvailable(target, ctx), false);
  }
  for (const bad of [null, undefined, {}, {x: 0, z: NaN}, {x: Infinity, z: -1}, {x: '0', z: -1},
    {...target, maxDistance: NaN}, {...target, maxDistance: -1}, {...target, maxDistance: null},
    {...target, interactionAnchor: null}, {...target, interactionAnchor: {}},
    {...target, interactionAnchor: {x: 0, z: NaN}}]) {
    assert.equal(selectSceneAction([bad], context()), null);
    assert.equal(isSceneActionAvailable(bad, context()), false);
    assert.equal(selectSceneAction([bad, target], context()), target);
  }
  for (const bad of [null, {}, {x: 0, z: -1, w: NaN, d: 1}, {x: 0, z: -1, w: 1, d: 0},
    {x: 0, z: -1, w: 1, d: -1}, {x: Infinity, z: -1, w: 1, d: 1}]) {
    assert.equal(isSceneActionAvailable(target, context({}, [bad])), false);
  }
  assert.equal(selectSceneAction([target], {player: {x: 0, z: 0, yaw: 0}}), target);
});

test('original closures, kind and object identity survive and frozen inputs are never mutated', () => {
  let runs = 0;
  const run = () => runs++;
  const target = freeze(action(0, -1, {kind: 'object', run, interactionAnchor: {x: 0, y: 2, z: -1.5}}));
  const actions = freeze([target]), ctx = freeze(context({}, [{x: 4, z: 4, w: 1, d: 1}]));
  const before = JSON.stringify({actions, ctx});
  for (let i = 0; i < 100; i++) {
    assert.equal(selectSceneAction(actions, ctx), target);
    assert.equal(isSceneActionAvailable(target, ctx), true);
  }
  assert.equal(target.run, run); assert.equal(target.kind, 'object'); assert.equal(runs, 0);
  assert.equal(JSON.stringify({actions, ctx}), before);
});

test('real workshop lamp, garden bed, archive reader and seven service counters stay reachable', () => {
  const building = {id: 'focus-room', h: 32, floorCount: 8, label: 'Test', apartmentIds: []};
  let checked = 0;
  for (const venueId of ['atelier', 'jardin', 'bibliotheque', 'hopital', 'epicerie', 'ecole', 'cafe', 'cantine']) {
    const room = createInteriorRoom(building, {type: 'venue', venueId}, []);
    for (const target of room.hotspots.filter(h => h.interactionAnchor)) {
      const ctx = {player: face(target, target.interactionAnchor), colliders: room.colliders};
      assert.equal(selectSceneAction([target], ctx), target, `${venueId}/${target.id}`);
      assert.equal(isSceneActionAvailable(target, ctx), true, `${venueId}/${target.id}`);
      checked++;
    }
  }
  assert.ok(checked >= 10, 'all three objects and seven counters are covered, plus any new anchors');
});

test('real park seats and observation consoles can be aimed at from their clear approaches', () => {
  const spaces = createStreetSpaces();
  for (const target of spaces.hotspots) {
    const ctx = {player: face(target, target.interactionAnchor), colliders: spaces.colliders};
    assert.equal(selectSceneAction([target], ctx), target, target.id);
  }
});

test('real archive reader wins its shared service target while retaining its shorter range', () => {
  const building = {id: 'focus-room', h: 32, floorCount: 8, label: 'Test', apartmentIds: []};
  const room = createInteriorRoom(building, {type: 'venue', venueId: 'bibliotheque'}, []);
  const menu = {...room.hotspots.find(h => h.id === 'bibliotheque'), maxDistance: 3.1};
  const reader = {...room.hotspots.find(h => h.objectId === 'read_archive'), maxDistance: 2.8};
  assert.equal(menu.kind, 'venue'); assert.equal(reader.kind, 'object');
  assert.equal(menu.x, reader.x); assert.equal(menu.z, reader.z);
  for (const x of [2.4, 2.8, 3.2]) {
    const ctx = {player: face({x, z: reader.z}, reader.interactionAnchor), colliders: room.colliders, maxDistance: 3.1};
    assert.equal(isSceneActionAvailable(reader, ctx), true);
    assert.equal(selectSceneAction([menu, reader], ctx), reader);
    assert.equal(selectSceneAction([reader, menu], ctx), reader);
  }
  const ctx = {player: face({x: reader.x - 2.9, z: reader.z}, reader.interactionAnchor), colliders: room.colliders, maxDistance: 3.1};
  assert.equal(isSceneActionAvailable(reader, ctx), false);
  assert.equal(isSceneActionAvailable(menu, ctx), true);
  assert.equal(selectSceneAction([reader, menu], ctx), menu);
});

test('targeting performs bounded passes without sorting, copied candidates or frame-sized arrays', () => {
  const source = readFileSync(new URL('../public/scene-focus.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\.(?:map|filter|sort|flatMap|slice|push)\s*\(|Array\.from|JSON\./);
  assert.doesNotMatch(source, /\b(?:document|window|fetch|localStorage|sessionStorage|setTimeout|setInterval)\s*[.(]/);
  const targets = Object.freeze(Array.from({length: 2000}, (_, i) => Object.freeze(action(i + 10, -1))));
  const front = action(0, -1), actions = Object.freeze([...targets, front]);
  for (let i = 0; i < 100; i++) assert.equal(selectSceneAction(actions, context()), front);
});
