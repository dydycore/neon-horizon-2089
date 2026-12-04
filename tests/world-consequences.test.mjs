import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCampaignState, advanceCampaign, getCampaignView} from '../campaign.mjs';
import {getWorldConsequences} from '../world-consequences.mjs';

const inspect = (state, pointId) => advanceCampaign(state, {type: 'inspect', pointId});
const choose = (state, choiceId) => advanceCampaign(state, {type: 'choose', choiceId});
const reload = state => createCampaignState(JSON.parse(JSON.stringify(state)));
const baseline = () => getWorldConsequences(createCampaignState());
const deepFreeze = value => {
  if (value && typeof value === 'object') {Object.values(value).forEach(deepFreeze); Object.freeze(value);}
  return value;
};
function atStage(target, route = 'route_collective', initial = createCampaignState()) {
  let state = initial;
  for (let guard = 0; state.stage < target && guard < 50; guard++) {
    const view = getCampaignView(state), goal = view.objectives.find(item => !item.done);
    const action = goal?.pointId
      ? {type: 'inspect', pointId: goal.pointId}
      : {type: 'choose', choiceId: view.actions.find(item => ['trace_local', route, 'validate_return', 'return_home'].includes(item.id))?.id};
    state = advanceCampaign(state, action);
    assert.equal(state.lastEvent.accepted, true, JSON.stringify({target, action, view}));
  }
  assert.equal(state.stage, target);
  return state;
}

const sides = [
  {group: 'garden_without_score', point: 'wild_plot', stage: 2, field: 'gardenPlot', venue: 'jardin', choices: {keep_wild: 'wild', make_mosaic: 'mosaic'}},
  {group: 'the_absent_fresco', point: 'blank_wall', stage: 2, field: 'galleryWall', venue: 'galerie', choices: {leave_blank: 'blank', show_versions: 'versions'}},
  {group: 'room_at_the_table', point: 'shared_table', stage: 1, field: 'tableMode', venue: 'cafe', choices: {quiet_seat: 'quiet', shared_story: 'optional_story'}}
];

test('new campaign has no consequences, notices, keepsake or early spoilers', () => {
  assert.deepEqual(baseline(), {
    gardenPlot: 'unchanged', galleryWall: 'unchanged', tableMode: 'unchanged',
    decorativePower: 1, keepsake: null, notices: []
  });
  assert.doesNotMatch(JSON.stringify(baseline()), /2089|Cindy|return_home|route_collective|réactivation|passage/);
});

for (const side of sides) for (const [choiceId, mode] of Object.entries(side.choices)) {
  test(`${choiceId} changes its one physical surface only after the canonical choice`, () => {
    const locked = choose(atStage(side.stage - 1), choiceId);
    assert.equal(locked.lastEvent.accepted, false);
    assert.deepEqual(getWorldConsequences(locked), baseline());
    let state = atStage(side.stage);
    assert.equal(choose(state, choiceId).lastEvent.accepted, false);
    state = inspect(state, side.point);
    assert.equal(state.lastEvent.accepted, true);
    assert.deepEqual(getWorldConsequences(state), baseline(), 'inspection does not apply an unchosen proposal');
    state = choose(state, choiceId);
    assert.equal(state.lastEvent.accepted, true);
    const view = getWorldConsequences(state);
    assert.equal(view[side.field], mode);
    assert.deepEqual({...view, [side.field]: 'unchanged', notices: []}, baseline());
    assert.equal(view.notices.length, 1);
    assert.deepEqual(Object.keys(view.notices[0]), ['id', 'venue', 'text']);
    assert.equal(view.notices[0].id, `${side.group}:${choiceId}`);
    assert.equal(view.notices[0].venue, side.venue);
    assert.ok(view.notices[0].text.length > 30 && view.notices[0].text.length < 220);
    assert.deepEqual(getWorldConsequences(reload(state)), view, 'legacy campaign save already contains everything needed');
    for (const other of Object.keys(side.choices)) {
      const repeated = choose(state, other);
      assert.equal(repeated.lastEvent.accepted, false);
      assert.deepEqual(getWorldConsequences(repeated), view, 'repeating or changing a committed choice cannot change its consequence');
    }
  });
}

test('all combinations of the three shared-space decisions coexist without overwriting each other', () => {
  for (const garden of Object.keys(sides[0].choices)) for (const gallery of Object.keys(sides[1].choices)) for (const table of Object.keys(sides[2].choices)) {
    let state = atStage(2);
    for (const [index, choiceId] of [garden, gallery, table].entries()) state = choose(inspect(state, sides[index].point), choiceId);
    const view = getWorldConsequences(state);
    assert.equal(view.gardenPlot, sides[0].choices[garden]);
    assert.equal(view.galleryWall, sides[1].choices[gallery]);
    assert.equal(view.tableMode, sides[2].choices[table]);
    assert.equal(view.notices.length, 3);
    assert.equal(new Set(view.notices.map(item => item.id)).size, 3);
    assert.deepEqual(getWorldConsequences(reload(state)), view);
  }
});

test('collective dimming requires both public grid records, not just choosing a route', () => {
  const state = choose(atStage(6), 'route_collective');
  assert.equal(state.lastEvent.accepted, true);
  assert.deepEqual(getWorldConsequences(state), baseline());
  for (const first of ['grid_council', 'grid_reroute']) {
    const oneRecord = inspect(state, first);
    assert.deepEqual(getWorldConsequences(oneRecord), baseline());
    const bothRecords = inspect(oneRecord, first === 'grid_council' ? 'grid_reroute' : 'grid_council');
    assert.equal(bothRecords.stage, 7);
    const view = getWorldConsequences(bothRecords);
    assert.equal(view.decorativePower, 0.45);
    assert.deepEqual({...view, decorativePower: 1, notices: []}, baseline());
    assert.equal(view.notices.length, 1);
    assert.equal(view.notices[0].venue, 'place');
    assert.match(view.notices[0].text, /décoratifs/);
    assert.match(view.notices[0].text, /services essentiels gardent leur fonctionnement habituel/);
    assert.deepEqual(getWorldConsequences(reload(bothRecords)), view);
    assert.deepEqual(getWorldConsequences(inspect(bothRecords, first)), view);
  }
});

test('collective lighting stays reduced through waiting, then restores after either genuine ending', () => {
  const ready = atStage(8), deferred = choose(ready, 'wait_before_choice');
  assert.equal(deferred.decisionDeferred, true);
  assert.equal(getWorldConsequences(deferred).decorativePower, 0.45);
  assert.deepEqual(getWorldConsequences(reload(deferred)), getWorldConsequences(deferred));
  for (const ending of ['return_home', 'stay_in_aurora']) {
    const finished = choose(deferred, ending), view = getWorldConsequences(finished);
    assert.equal(finished.stage, 9);
    assert.equal(view.decorativePower, 1);
    assert.equal(view.notices.length, 1);
    assert.equal(view.notices[0].id, 'main_route:route_collective:restored');
    assert.match(view.notices[0].text, /intensité habituelle/);
    assert.deepEqual(getWorldConsequences(reload(finished)), view);
    assert.deepEqual(getWorldConsequences(choose(finished, 'route_collective')), view);
  }
});

test('the gentle route never changes facade power, even if unrelated grid records were saved', () => {
  for (const stage of [6, 7, 8, 9]) {
    const state = atStage(stage, 'route_gentle');
    const withRecords = createCampaignState({...state, inspected: [...state.inspected, 'grid_council', 'grid_reroute']});
    assert.deepEqual(getWorldConsequences(state), baseline());
    assert.deepEqual(getWorldConsequences(withRecords), baseline());
  }
});

for (const [choiceId, id, label] of [
  ['carry_thread', 'souvenir_fil', 'Fil lumineux devenu mat'],
  ['carry_cup', 'souvenir_bol', 'Petit bol de réemploi'],
  ['carry_ticket', 'souvenir_billet', 'Billet sans destination']
]) {
  test(`${choiceId} exposes one fixed descriptor without awarding inventory`, () => {
    assert.equal(choose(atStage(4), choiceId).lastEvent.accepted, false);
    const inspected = inspect(atStage(5), 'travel_keepsake');
    assert.deepEqual(getWorldConsequences(inspected), baseline());
    const selected = choose(inspected, choiceId), before = structuredClone(selected);
    const view = getWorldConsequences(deepFreeze(selected));
    assert.deepEqual(Object.keys(view.keepsake), ['id', 'choiceId', 'label', 'description']);
    assert.deepEqual({...view.keepsake, description: null}, {id, choiceId, label, description: null});
    assert.ok(view.keepsake.description.length > 20 && view.keepsake.description.length < 150);
    assert.equal(view.notices.length, 1);
    assert.equal(view.notices[0].venue, 'marche');
    assert.deepEqual(selected, before);
    for (let replay = 0; replay < 5; replay++) assert.deepEqual(getWorldConsequences(reload(selected)), view);
    assert.deepEqual(getWorldConsequences(choose(selected, choiceId)), view);
    assert.deepEqual({...view, keepsake: null, notices: []}, baseline());
    for (const ending of ['return_home', 'stay_in_aurora']) {
      const finished = choose(atStage(8, 'route_gentle', reload(selected)), ending);
      assert.deepEqual(getWorldConsequences(finished).keepsake, view.keepsake, 'the object survives either ending');
    }
  });
}

test('backtracking or removing evidence removes its consequence without retaining cached state', () => {
  for (const side of [...sides, {group: 'something_to_carry', point: 'travel_keepsake', stage: 5, field: 'keepsake', choices: {carry_cup: null}}]) {
    const choiceId = Object.keys(side.choices)[0];
    const earned = choose(inspect(atStage(side.stage), side.point), choiceId);
    const missingPoint = createCampaignState({...earned, inspected: earned.inspected.filter(id => id !== side.point)});
    assert.deepEqual(getWorldConsequences(missingPoint), baseline());
    const earlier = createCampaignState({...earned, inspected: earned.inspected.filter(id => id !== 'arrival_map')});
    assert.equal(earlier.stage, 0);
    assert.deepEqual(getWorldConsequences(earlier), baseline());
    assert.notDeepEqual(getWorldConsequences(earned), baseline(), 'reading a backtracked state cannot mutate an earned state');
  }
  const active = atStage(7);
  for (const point of ['grid_council', 'grid_reroute', 'arrival_map']) {
    const missing = createCampaignState({...active, inspected: active.inspected.filter(id => id !== point)});
    assert.deepEqual(getWorldConsequences(missing), baseline());
  }
});

test('canonicalization discards premature choices, claimed progress and arbitrary saved prose', () => {
  const raw = {
    ...createCampaignState(), stage: 9, ending: 'return_home', completedMissions: ['everything'],
    inspected: ['wild_plot', 'blank_wall', 'shared_table', 'travel_keepsake', 'grid_council', 'grid_reroute'],
    choices: {garden_without_score: 'keep_wild', the_absent_fresco: 'show_versions', room_at_the_table: 'shared_story', something_to_carry: 'carry_ticket', main_route: 'route_collective', ending: 'return_home'},
    inventory: {souvenir_billet: 99}, notices: [{text: 'PRIVATE CONFIDENCE'}], lastEvent: {notice: 'PRIVATE CONFIDENCE'}
  };
  const canonical = createCampaignState(raw);
  assert.equal(canonical.stage, 0);
  assert.deepEqual(getWorldConsequences(canonical), baseline());
  let earned = atStage(5);
  earned = choose(inspect(earned, 'wild_plot'), 'keep_wild');
  const poisoned = {...earned, notices: raw.notices, description: 'PRIVATE CONFIDENCE', lastEvent: raw.lastEvent};
  assert.deepEqual(getWorldConsequences(poisoned), getWorldConsequences(earned));
  assert.doesNotMatch(JSON.stringify(getWorldConsequences(poisoned)), /PRIVATE|CONFIDENCE/);
});

test('malformed projections are inert, and only exact own choice IDs are recognized', () => {
  const fresh = createCampaignState();
  const malformed = [undefined, null, false, true, 1, 'campaign', [], {}, {version: 2},
    ...[-1, 10, 2.5, '2', null, NaN, Infinity].map(stage => ({...fresh, stage})),
    ...[null, false, 'wild_plot', {}].map(inspected => ({...fresh, inspected})),
    ...[null, false, [], 'keep_wild'].map(choices => ({...fresh, choices}))];
  for (const value of malformed) assert.deepEqual(getWorldConsequences(value), baseline());
  let available = atStage(5);
  for (const point of ['wild_plot', 'blank_wall', 'shared_table', 'travel_keepsake']) available = inspect(available, point);
  for (const bad of [null, [], ['keep_wild'], {}, true, 1, '__proto__', 'constructor', 'toString', 'keep_wild ']) {
    const choices = Object.fromEntries(['garden_without_score', 'the_absent_fresco', 'room_at_the_table', 'something_to_carry', 'main_route'].map(group => [group, bad]));
    assert.deepEqual(getWorldConsequences({...available, choices}), baseline());
  }
  assert.deepEqual(getWorldConsequences({...available, choices: Object.create({garden_without_score: 'keep_wild', something_to_carry: 'carry_cup'})}), baseline());
});

test('all output fields and notices remain bounded and cannot affect the next projection', () => {
  let state = atStage(7);
  for (const [point, choiceId] of [['wild_plot', 'make_mosaic'], ['blank_wall', 'show_versions'], ['shared_table', 'shared_story'], ['travel_keepsake', 'carry_ticket']]) state = choose(inspect(state, point), choiceId);
  const before = structuredClone(state), expected = getWorldConsequences(deepFreeze(state));
  assert.equal(expected.notices.length, 5);
  assert.ok(JSON.stringify(expected).length < 2000);
  assert.deepEqual(Object.keys(expected), ['gardenPlot', 'galleryWall', 'tableMode', 'decorativePower', 'keepsake', 'notices']);
  const changed = getWorldConsequences(state);
  changed.keepsake.id = 'invented'; changed.keepsake.description = 'PRIVATE'; changed.notices[0].text = 'PRIVATE'; changed.notices.push({}); changed.decorativePower = -100;
  assert.deepEqual(getWorldConsequences(state), expected);
  assert.deepEqual(state, before);
  assert.deepEqual(getWorldConsequences(reload(state)), expected);
  assert.deepEqual(getWorldConsequences(createCampaignState()), baseline());
});

test('the module cannot import prose, contact services, modify inventory or invent NPC knowledge', () => {
  const source = readFileSync(new URL('../world-consequences.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /^\s*import\s|\bimport\s*\(|\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|\blocalStorage\b|\bsessionStorage\b|\bsetTimeout\s*\(/m);
  assert.doesNotMatch(source, /state\.(inventory|npcs|memories|relationships)\b|canonicalState\s*\[/);
  assert.deepEqual(Object.keys(getWorldConsequences(atStage(8))).sort(), Object.keys(baseline()).sort());
});
