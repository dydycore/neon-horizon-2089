import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRenderDiagnostics} from '../public/render-diagnostics.js';

const sample = (overrides = {}) => ({
  elapsed: .02, cpuMs: 8, simulationMs: 1, meshMs: 2, drawMs: 4, uiMs: 1,
  moving: false, indoors: false, width: 1280, height: 720,
  staticTriangles: 12000, dynamicTriangles: 600, residents: 12, webgl: true,
  ...overrides,
});

test('empty diagnostics are explicit and contain no invented measurements', () => {
  const diagnostics = createRenderDiagnostics();
  const data = diagnostics.snapshot();
  assert.equal(data.capacity, 180);
  assert.equal(data.samples, 0);
  assert.equal(data.elapsedSeconds, 0);
  assert.equal(data.context, null);
  for (const group of ['overall', 'moving', 'stationary']) {
    assert.equal(data[group].samples, 0);
    assert.deepEqual(data[group].fps, {median: null, p95: null});
    assert.deepEqual(data[group].cpuMs, {median: null, p95: null});
  }
  assert.match(diagnostics.formatReport(), /aucune image active mesurée/);
  assert.doesNotMatch(diagnostics.formatReport(), /NaN|Infinity|undefined/);
});

test('elapsed uses seconds and CPU phases use milliseconds, independently', () => {
  const diagnostics = createRenderDiagnostics();
  assert.equal(diagnostics.record(sample()), true);
  const data = diagnostics.snapshot();
  assert.equal(data.samples, 1);
  assert.equal(data.elapsedSeconds, .02);
  assert.deepEqual(data.overall.fps, {median: 50, p95: 50});
  assert.deepEqual(data.overall.elapsedMs, {median: 20, p95: 20});
  for (const field of ['cpuMs', 'simulationMs', 'meshMs', 'drawMs', 'uiMs']) {
    assert.deepEqual(data.overall[field], {median: sample()[field], p95: sample()[field]});
  }
  assert.deepEqual(data.context, {
    webgl: true, indoors: false, width: 1280, height: 720, pixels: 921600,
    staticTriangles: 12000, dynamicTriangles: 600, residents: 12,
  });
});

test('median averages the middle pair; p95 is nearest-rank of observed values', () => {
  const diagnostics = createRenderDiagnostics();
  // Insert out of order so percentiles cannot accidentally depend on insertion order.
  for (let i = 20; i >= 1; i--) diagnostics.record(sample({elapsed: 1 / i, cpuMs: i}));
  const {overall} = diagnostics.snapshot();
  assert.deepEqual(overall.cpuMs, {median: 10.5, p95: 19});
  assert.deepEqual(overall.fps, {median: 10.5, p95: 19});
  assert.equal(overall.elapsedMs.p95, 500);
});

test('movement and stationary metrics remain separate within the same window', () => {
  const diagnostics = createRenderDiagnostics();
  for (let i = 0; i < 4; i++) diagnostics.record(sample({moving: true, elapsed: .1, cpuMs: 70}));
  for (let i = 0; i < 4; i++) diagnostics.record(sample({moving: false, elapsed: .01, cpuMs: 2}));
  const data = diagnostics.snapshot();
  assert.equal(data.overall.samples, 8);
  assert.equal(data.moving.samples, 4);
  assert.equal(data.stationary.samples, 4);
  assert.equal(data.moving.fps.median, 10);
  assert.equal(data.stationary.fps.median, 100);
  assert.equal(data.overall.fps.median, 55);
  assert.equal(data.moving.cpuMs.median, 70);
  assert.equal(data.stationary.cpuMs.median, 2);
});

test('all statistics and movement groups use only the latest 180 valid images', () => {
  const diagnostics = createRenderDiagnostics();
  for (let i = 1; i <= 200; i++) diagnostics.record(sample({cpuMs: i, elapsed: .02, moving: i <= 20}));
  const data = diagnostics.snapshot();
  assert.equal(data.samples, 180);
  assert.equal(data.overall.samples, 180);
  assert.equal(data.moving.samples, 0);
  assert.equal(data.stationary.samples, 180);
  assert.deepEqual(data.overall.cpuMs, {median: 110.5, p95: 191});
  assert.ok(Math.abs(data.elapsedSeconds - 3.6) < 1e-10);
  assert.deepEqual(data.moving.cpuMs, {median: null, p95: null});
});

test('bounded ring continues to replace samples over many complete rotations', () => {
  const diagnostics = createRenderDiagnostics();
  for (let i = 0; i < 10000; i++) diagnostics.record(sample({cpuMs: i}));
  const data = diagnostics.snapshot();
  assert.equal(data.samples, 180);
  assert.equal(data.overall.cpuMs.median, 9909.5);
  assert.equal(data.overall.cpuMs.p95, 9990);
});

test('inactive or malformed records never change or evict a valid window', () => {
  const diagnostics = createRenderDiagnostics();
  diagnostics.record(sample());
  const before = diagnostics.snapshot();
  for (const invalid of [undefined, null, [], 0, 'sample', {}]) assert.equal(diagnostics.record(invalid), false);
  for (const active of [false, 0, 1, null, 'true']) assert.equal(diagnostics.record(sample({active})), false);
  for (const field of ['elapsed', 'cpuMs', 'simulationMs', 'meshMs', 'drawMs', 'uiMs', 'width', 'height', 'staticTriangles', 'dynamicTriangles', 'residents']) {
    for (const value of [NaN, Infinity, -Infinity, -1, undefined, null, '1']) {
      assert.equal(diagnostics.record(sample({[field]: value})), false, `${field}: ${String(value)}`);
    }
  }
  for (const field of ['width', 'height', 'staticTriangles', 'dynamicTriangles', 'residents']) {
    for (const value of [.5, Number.MAX_SAFE_INTEGER + 1]) assert.equal(diagnostics.record(sample({[field]: value})), false);
  }
  for (const field of ['moving', 'indoors', 'webgl']) {
    for (const value of [undefined, null, 0, 1, 'false']) assert.equal(diagnostics.record(sample({[field]: value})), false);
  }
  for (let i = 0; i < 200; i++) assert.equal(diagnostics.record(sample({active: false})), false);
  assert.deepEqual(diagnostics.snapshot(), before);
});

test('zero intervals, unusable canvas sizes and overflow are rejected; zero work is valid', () => {
  const diagnostics = createRenderDiagnostics();
  for (const change of [{elapsed: 0}, {elapsed: Number.MIN_VALUE}, {elapsed: Number.MAX_VALUE}, {width: 0}, {height: 0}, {width: Number.MAX_SAFE_INTEGER}, {cpuMs: Number.MAX_VALUE}]) {
    assert.equal(diagnostics.record(sample(change)), false);
  }
  assert.equal(diagnostics.record(sample({cpuMs: 0, simulationMs: 0, meshMs: 0, drawMs: 0, uiMs: 0,
    staticTriangles: 0, dynamicTriangles: 0, residents: 0, webgl: false})), true);
  assert.equal(diagnostics.snapshot().overall.cpuMs.median, 0);
});

test('long active frames remain observations and are not confused with CPU or GPU time', () => {
  const diagnostics = createRenderDiagnostics();
  diagnostics.record(sample({elapsed: 2, cpuMs: 8, drawMs: .1}));
  const {overall} = diagnostics.snapshot();
  assert.equal(overall.fps.median, .5);
  assert.equal(overall.elapsedMs.median, 2000);
  assert.equal(overall.cpuMs.median, 8);
  assert.equal(overall.drawMs.median, .1);
});

test('caller mutation, snapshot mutation and extra private fields cannot affect retained data', () => {
  const diagnostics = createRenderDiagnostics();
  const input = sample({userAgent: 'DO-NOT-COPY-UA', gpu: 'DO-NOT-COPY-GPU', email: 'DO-NOT-COPY-EMAIL'});
  diagnostics.record(input);
  input.cpuMs = 999;
  input.width = 1;
  const data = diagnostics.snapshot();
  data.context.width = 7;
  data.overall.cpuMs.median = 888;
  assert.equal(diagnostics.snapshot().context.width, 1280);
  assert.equal(diagnostics.snapshot().overall.cpuMs.median, 8);
  assert.doesNotMatch(JSON.stringify(diagnostics.snapshot()) + diagnostics.formatReport(), /DO-NOT-COPY|userAgent|email/);
});

test('latest image metadata is labeled separately from whole-window timing', () => {
  const diagnostics = createRenderDiagnostics();
  diagnostics.record(sample());
  diagnostics.record(sample({indoors: true, webgl: false, width: 640, height: 360,
    staticTriangles: 500, dynamicTriangles: 50, residents: 3}));
  const data = diagnostics.snapshot();
  assert.equal(data.overall.samples, 2);
  assert.equal(data.context.pixels, 230400);
  assert.equal(data.context.webgl, false);
  const report = diagnostics.formatReport();
  assert.match(report, /2\/180 dernières images de promenade/);
  assert.match(report, /Dernière image : compatibilité ; intérieur/);
  assert.match(report, /500 triangles fixes \+ 50 mobiles ; 3 habitants/);
  assert.match(report, /En mouvement \(0 images\) : n\/d/);
  assert.match(report, /Immobile \(2 images\) : 50,0\/50,0 images\/s/);
  assert.match(report, /médiane\/p95/);
  assert.match(report, /soumission CPU uniquement, pas le temps d’exécution GPU/);
  assert.match(report, /habitants dans la scène avant filtrage visuel/);
  assert.match(report, /présentation\/maillage\/envoi/);
  assert.match(report, /reste \(UI\/entrées\/effets\)/);
  assert.ok(report.length < 1000);
});

test('independent collectors have no shared retained measurements', () => {
  const first = createRenderDiagnostics(), second = createRenderDiagnostics();
  first.record(sample());
  assert.equal(first.snapshot().samples, 1);
  assert.equal(second.snapshot().samples, 0);
});

test('pure diagnostic module has no imports, scheduling, storage, device queries or network calls', () => {
  const source = readFileSync(new URL('../public/render-diagnostics.js', import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  assert.doesNotMatch(source, /\b(?:import|fetch|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|navigator|document|window|process|performance|requestAnimationFrame|setInterval|setTimeout)\s*(?:[.(]|\{|['"])/);
  assert.doesNotMatch(source, /WEBGL_debug_renderer_info|getParameter|userAgent|clipboard|OPENAI_API_KEY/);
});
