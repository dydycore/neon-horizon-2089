import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createTabletInterface } from '../public/tablet-interface.js';

class NodeStub {
  constructor(tag, doc, ns = null) { this.tagName = tag.toUpperCase(); this.ownerDocument = doc; this.namespaceURI = ns; this.children = []; this.parentNode = null; this.attrs = {}; this.dataset = {}; this.style = {}; this.events = new Map(); this._text = ''; this.open = false; this.disabled = false; this.value = ''; }
  set textContent(value) { this._text = String(value); for (const child of this.children) child.parentNode = null; this.children = []; }
  get textContent() { return this._text + this.children.map(child => child.textContent).join(''); }
  set innerHTML(_) { throw new Error('Unsafe HTML assignment'); }
  set outerHTML(_) { throw new Error('Unsafe HTML assignment'); }
  get isConnected() { return this === this.ownerDocument.body || this === this.ownerDocument.head || !!this.parentNode?.isConnected; }
  append(...nodes) { for (const node of nodes) { node.remove(); node.parentNode = this; this.children.push(node); } }
  replaceChildren(...nodes) { this.textContent = ''; this.append(...nodes); }
  remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(n => n !== this); this.parentNode = null; }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  getAttribute(name) { return this.attrs[name] ?? null; }
  addEventListener(name, listener) { if (!this.events.has(name)) this.events.set(name, new Set()); this.events.get(name).add(listener); }
  removeEventListener(name, listener) { this.events.get(name)?.delete(listener); }
  dispatch(name, event = {}) { for (const listener of [...this.events.get(name) || []]) listener(event); }
  focus() { this.ownerDocument.activeElement = this; }
  showModal() { assert.ok(!this.open); this.open = true; this.ownerDocument.modalOpens++; }
  close() { this.open = false; this.dispatch('close'); }
}
const walk = node => [node, ...node.children.flatMap(walk)];
function documentStub() {
  const doc = { activeElement: null, svgCreates: 0, modalOpens: 0, createElement(tag) { return new NodeStub(tag, this); }, createElementNS(ns, tag) { this.svgCreates++; return new NodeStub(tag, this, ns); }, querySelector(selector) { const nodes = [...walk(this.body), ...walk(this.head)]; return selector === 'dialog[open]' ? nodes.find(n => n.tagName === 'DIALOG' && n.open) || null : selector.startsWith('#') ? nodes.find(n => n.id === selector.slice(1)) || null : null; } };
  doc.body = new NodeStub('body', doc); doc.head = new NodeStub('head', doc);
  return doc;
}
const clone = value => JSON.parse(JSON.stringify(value));
const publicVenue = {
  id: 'cafe', venueId: 'cafe', name: 'Café des aurores', access: 'public', accessLabel: 'Lieu public', buildingId: 'building-1', buildingLabel: 'Résidence 02', floor: 2, floorLabel: 'Étage 2', address: 'Résidence 02 · Étage 2', door: { x: 10, z: 20, yaw: -Math.PI / 2 }, distanceLabel: '13 m à vol d’oiseau jusqu’à l’entrée',
  service: { hoursLabel: 'Permanences prévues : 09:00–12:00', label: 'Permanence prévue maintenant · présence à vérifier sur place.', alwaysAvailable: [{ id: 'refill', label: 'Eau potable' }, { id: 'toilet', label: 'Toilettes' }] }
};
const invitedVenue = { ...publicVenue, id: 'invited', venueId: 'invited', name: 'Atelier des invités', access: 'invitation', accessLabel: 'Invitation active · à revérifier à l’entrée', floor: 3, floorLabel: 'Étage 3', address: 'Résidence 02 · Étage 3' };
function sampleView(id = 'tablet-south', invited = false) {
  const venues = [clone(publicVenue), ...(invited ? [clone(invitedVenue)] : [])];
  return {
    id, title: id === 'tablet-south' ? 'Tablette de l’avenue sud' : 'Tablette de l’avenue nord',
    world: { place: null, year: null, title: 'Une avenue entre les tours', description: 'Une avenue dessert les entrées des tours.' }, time: { label: '10:00' },
    venues, actions: [{ id: 'read-header', label: 'Lire l’en-tête du plan' }], publicRecord: { placeLabel: 'Aurora, quartier des Passerelles', clueId: 'place_aurora' },
    map: { bounds: { minX: -65, maxX: 65, minZ: -105, maxZ: 32 }, buildings: [{ id: 'building-1', x: 18, z: 20, w: 14, d: 12 }], venues: venues.map(v => ({ id: v.id, name: v.name, buildingId: v.buildingId, ...v.door })), gardens: [{ id: 'garden', name: 'Jardin public', access: 'public', x: -10, z: -32 }], youAreHere: { x: -3, z: 14.25 } },
    culture: [{ id: 'reading', title: 'Lire autrement', text: 'Les cadres prismatiques donnent accès à des récits.' }], guidance: 'Rejoignez l’entrée indiquée, puis prenez l’ascenseur jusqu’à l’étage du lieu.'
  };
}
function fixture({ views = {}, raw = false, getView, onRoute, onReadHeader, onClose } = {}) {
  const original = globalThis.document, doc = documentStub(), invoker = doc.createElement('button'), calls = { views: [], routes: [], reads: [], closes: 0 };
  doc.body.append(invoker); invoker.focus(); globalThis.document = doc;
  const state = { views, denied: null };
  const api = createTabletInterface({
    getView(id) { calls.views.push(id); if (getView) return getView(id, state); if (state.denied) return { ok: false, message: state.denied, view: sampleView(id, true) }; const v = state.views[id] || sampleView(id); return raw ? v : { ok: true, view: v }; },
    onRoute(id, tabletId) { calls.routes.push([id, tabletId]); return onRoute ? onRoute(id, state, tabletId) : true; },
    onReadHeader(id) { calls.reads.push(id); if (onReadHeader) return onReadHeader(id, state); const view = state.views[id] || sampleView(id); view.world.place = 'Aurora, quartier des Passerelles'; state.views[id] = view; return true; },
    onClose() { calls.closes++; onClose?.(); }
  });
  const panel = walk(doc.body).find(n => n.tagName === 'DIALOG');
  return { api, doc, invoker, calls, state, panel, nodes: () => walk(panel), button(label) { const found = this.nodes().find(n => n.tagName === 'BUTTON' && n.textContent === label); assert.ok(found, `button ${label}`); return found; }, click(label) { const b = this.button(label); assert.ok(!b.disabled); b.onclick(); return b; }, input() { return this.nodes().find(n => n.tagName === 'INPUT'); }, dispose() { api.destroy(); globalThis.document = original; } };
}
const deferred = () => { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };
const settle = async () => { await Promise.resolve(); await Promise.resolve(); };

test('the real {ok,view} contract opens one accessible dialog with exact public details', () => {
  const f = fixture();
  try {
    assert.deepEqual(f.calls.views, []);
    assert.equal(f.doc.svgCreates, 0, 'no map before opening');
    assert.equal(f.api.open('tablet-south'), true);
    assert.equal(f.panel.open, true);
    assert.equal(f.doc.activeElement, f.button('Fermer'));
    assert.ok(f.panel.getAttribute('aria-labelledby') && f.panel.getAttribute('aria-describedby'));
    for (const label of ['Vous êtes ici', 'Café des aurores', 'Résidence 02 · Étage 2', 'Permanences prévues : 09:00–12:00', 'présence à vérifier sur place', 'Services autonomes : Eau potable, Toilettes.', '13 m à vol d’oiseau', 'Invitation']) {
      if (label === 'Invitation') assert.ok(!f.panel.textContent.includes(label));
      else assert.ok(f.panel.textContent.includes(label), label);
    }
    assert.ok(!f.panel.textContent.includes('Aurora') && !f.panel.textContent.includes('2089'), 'public record stays unread');
    assert.equal(f.nodes().filter(n => n.tagName === 'SVG').length, 1);
    assert.equal(f.nodes().find(n => n.tagName === 'SVG').getAttribute('role'), 'img');
    assert.equal(f.nodes().find(n => n.tagName === 'DETAILS').open, false, 'culture is optional and collapsed');
    assert.deepEqual(f.calls.views, ['tablet-south']);
    assert.equal(f.api.open('tablet-north'), true);
    assert.equal(f.doc.modalOpens, 1, 'existing native dialog is reused');
    assert.equal(walk(f.doc.body).filter(n => n.tagName === 'DIALOG').length, 1);
    assert.equal(walk(f.doc.head).filter(n => n.tagName === 'STYLE').length, 1);
  } finally { f.dispose(); }
});

test('search is accent-insensitive and updates only the list, never getView or the map', () => {
  const f = fixture({ views: { 'tablet-south': sampleView('tablet-south', true) } });
  try {
    f.api.open('tablet-south');
    const svg = f.doc.svgCreates, reads = f.calls.views.length, oldRoute = f.button('Rejoindre · Café des aurores');
    f.input().value = 'ATELIER'; f.input().oninput();
    assert.match(f.panel.textContent, /1 lieu affiché sur 2/);
    assert.ok(!f.nodes().some(n => n.tagName === 'BUTTON' && n.textContent === 'Rejoindre · Café des aurores'));
    oldRoute.onclick();
    assert.equal(f.calls.routes.length, 0, 'removed controls cannot trigger navigation');
    f.input().value = 'cafe'; f.input().oninput();
    assert.ok(f.button('Rejoindre · Café des aurores'));
    f.input().value = 'étage 3'; f.input().oninput();
    assert.ok(f.button('Rejoindre · Atelier des invités'));
    f.input().value = 'introuvable'; f.input().oninput();
    assert.match(f.panel.textContent, /Aucun lieu ne correspond/);
    f.input().value = ''; f.input().oninput();
    assert.match(f.panel.textContent, /2 lieux affichés sur 2/);
    assert.equal(f.doc.svgCreates, svg);
    assert.equal(f.calls.views.length, reads);
  } finally { f.dispose(); }
});

test('route clicks re-read live access, send venue/tablet ids, then close once', () => {
  const f = fixture();
  try {
    f.api.open('tablet-south');
    const button = f.click('Rejoindre · Café des aurores');
    assert.deepEqual(f.calls.views, ['tablet-south', 'tablet-south']);
    assert.deepEqual(f.calls.routes, [['cafe', 'tablet-south']]);
    assert.equal(f.panel.open, false);
    assert.equal(f.calls.closes, 1);
    assert.equal(f.doc.activeElement, f.invoker);
    button.onclick(); f.api.close();
    assert.equal(f.calls.routes.length, 1);
    assert.equal(f.calls.closes, 1);
  } finally { f.dispose(); }
});

test('withdrawing an invitation removes its list and map data before any routing callback', () => {
  const f = fixture({ views: { 'tablet-south': sampleView('tablet-south', true) } });
  try {
    f.api.open('tablet-south');
    const route = f.button('Rejoindre · Atelier des invités');
    f.state.views['tablet-south'] = sampleView('tablet-south');
    route.onclick();
    assert.deepEqual(f.calls.routes, []);
    assert.ok(!f.panel.textContent.includes('Atelier des invités'));
    assert.match(f.panel.textContent, /Les accès ont été actualisés/);
    assert.ok(f.panel.open);
  } finally { f.dispose(); }
});

test('a refused/out-of-range wrapper displays no old or nested view information', () => {
  const f = fixture({ views: { 'tablet-south': sampleView('tablet-south', true) } });
  try {
    f.api.open('tablet-south');
    f.state.denied = 'Approchez de cette tablette à pied dans la rue, à moins de 2,8 m.';
    f.click('Rejoindre · Atelier des invités');
    assert.deepEqual(f.calls.routes, []);
    assert.match(f.panel.textContent, /Approchez de cette tablette/);
    assert.ok(!f.panel.textContent.includes('Atelier des invités') && !f.panel.textContent.includes('Café des aurores'));
    assert.equal(f.nodes().filter(n => n.tagName === 'SVG').length, 0);
    assert.equal(f.api.open('tablet-north'), false);
    assert.equal(f.panel.open, true, 'a readable refusal remains closable');
    assert.equal(f.nodes().filter(n => n.tagName === 'BUTTON').length, 1);
    f.click('Fermer'); assert.equal(f.panel.open, false);
  } finally { f.dispose(); }
});

test('the header changes knowledge only through its explicit callback and fresh view', () => {
  const f = fixture();
  try {
    f.api.open('tablet-south');
    const before = f.doc.svgCreates, oldButton = f.click('Lire l’en-tête du plan');
    assert.deepEqual(f.calls.reads, ['tablet-south']);
    assert.match(f.panel.textContent, /Aurora, quartier des Passerelles/);
    assert.ok(!f.panel.textContent.includes('2089'));
    assert.ok(f.doc.svgCreates > before, 'one redraw for refreshed known location');
    assert.equal(f.calls.views.length, 3, 'initial read, permission recheck, refreshed view');
    oldButton.onclick();
    assert.equal(f.calls.reads.length, 1, 'old generation cannot repeat the read');
  } finally { f.dispose(); }
  const refused = fixture({ onReadHeader: () => ({ ok: false, message: 'Lecture indisponible.' }) });
  try {
    refused.api.open('tablet-south'); refused.click('Lire l’en-tête du plan');
    assert.match(refused.panel.textContent, /Lecture indisponible/);
    assert.ok(!refused.panel.textContent.includes('Aurora') && !refused.panel.textContent.includes('2089'));
  } finally { refused.dispose(); }
});

test('only explicitly known year is shown; opening/reading never adds it locally', () => {
  const view = sampleView(); view.world.year = 2089; view.world.place = 'Aurora, quartier des Passerelles';
  const before = clone(view), f = fixture({ raw: true, views: { 'tablet-south': view }, onReadHeader: () => true });
  try {
    f.api.open('tablet-south');
    assert.match(f.panel.textContent, /Année connue : 2089/);
    f.click('Lire l’en-tête du plan');
    assert.deepEqual(view, before, 'UI owns no discovery state');
  } finally { f.dispose(); }
});

test('unfiltered apartment/unknown-access rows and unmatched map labels are never rendered', () => {
  const view = sampleView();
  view.venues.push({ ...publicVenue, id: 'home', venueId: 'home', name: 'Private apartment owner', type: 'apartment' }, { ...publicVenue, id: 'secret', venueId: 'secret', name: 'Uninvited private lab', access: 'private' }, { ...publicVenue, id: 'person', venueId: 'person', name: 'Resident identity', residentId: 'private' });
  view.map.venues.push({ id: 'secret', name: 'Uninvited private lab', buildingId: 'other', x: 4, z: 10 });
  view.map.gardens.push({ id: 'secret-garden', name: 'Uninvited secret garden', access: 'private', x: 4, z: 10 });
  const f = fixture({ views: { 'tablet-south': view } });
  try {
    f.api.open('tablet-south');
    assert.ok(!/Private apartment owner|Uninvited|Resident identity/.test(f.panel.textContent));
    assert.match(f.panel.textContent, /1 lieu affiché sur 1/);
  } finally { f.dispose(); }
});

test('all source text is literal DOM text, with no HTML construction or URL injection', () => {
  const view = sampleView(), payload = '<img src=x onerror=alert(1)>';
  view.venues[0].name = payload; view.title = payload; view.world.description = payload; view.culture[0].text = payload;
  const f = fixture({ views: { 'tablet-south': view } });
  try {
    f.api.open('tablet-south');
    assert.ok(f.panel.textContent.includes(payload));
    assert.ok(!f.nodes().some(n => ['IMG', 'SCRIPT', 'IFRAME'].includes(n.tagName)));
    assert.ok(!f.nodes().some(n => Object.keys(n.attrs).some(key => ['href', 'src', 'onerror'].includes(key))));
  } finally { f.dispose(); }
});

test('missing floors disable navigation; invalid maps and failed reads remain usable', () => {
  const view = sampleView(); view.venues[0].floor = null; view.map.bounds.maxX = view.map.bounds.minX;
  const f = fixture({ views: { 'tablet-south': view } });
  try {
    f.api.open('tablet-south');
    assert.match(f.panel.textContent, /Le plan graphique est indisponible/);
    const route = f.button('Rejoindre · Café des aurores');
    assert.equal(route.disabled, true); route.onclick();
    assert.equal(f.calls.routes.length, 0);
  } finally { f.dispose(); }
  const broken = fixture({ getView: () => { throw new Error('Private stack trace'); } });
  try {
    assert.equal(broken.api.open('tablet-south'), false);
    assert.match(broken.panel.textContent, /Tablette indisponible/);
    assert.ok(!broken.panel.textContent.includes('Private stack trace'));
    broken.click('Fermer'); assert.equal(broken.calls.closes, 1);
  } finally { broken.dispose(); }
});

test('Escape, close, reopening and destroy are idempotent and detach all owned DOM', () => {
  const f = fixture();
  try {
    f.api.open('tablet-south');
    const stale = f.button('Rejoindre · Café des aurores');
    let prevented = 0;
    f.panel.dispatch('cancel', { preventDefault() { prevented++; } });
    assert.equal(prevented, 1); assert.equal(f.calls.closes, 1); assert.equal(f.panel.open, false);
    stale.onclick(); assert.equal(f.calls.routes.length, 0);
    f.api.open('tablet-north');
    f.panel.dispatch('close');
    assert.equal(f.panel.open, true); assert.equal(f.calls.closes, 1, 'late native event cannot close a reopened panel');
    f.api.destroy(); f.api.destroy(); f.api.close();
    assert.equal(f.calls.closes, 2);
    assert.equal(f.api.open('tablet-south'), false);
    assert.ok(!f.panel.isConnected);
    assert.equal(walk(f.doc.head).filter(n => n.tagName === 'STYLE').length, 0);
    assert.equal(f.panel.events.get('cancel').size, 0);
    assert.equal(f.panel.events.get('close').size, 0);
  } finally { f.dispose(); }
});

test('pending routes ignore double clicks and never close a newer or reopened panel', async () => {
  const pending = deferred(), f = fixture({ onRoute: () => pending.promise });
  try {
    f.api.open('tablet-south');
    const route = f.click('Rejoindre · Café des aurores');
    assert.equal(route.disabled, true); route.onclick();
    assert.equal(f.calls.routes.length, 1);
    assert.equal(f.button('Lire l’en-tête du plan').disabled, true);
    assert.equal(f.button('Fermer').disabled, false);
    f.api.close(); f.api.open('tablet-north');
    pending.resolve(true); await settle();
    assert.equal(f.panel.open, true);
    assert.match(f.panel.textContent, /Tablette de l’avenue nord/);
    assert.equal(f.calls.closes, 1);
    assert.equal(f.panel.getAttribute('aria-busy'), 'false');
  } finally { f.dispose(); }
});

test('pending header reads cannot refresh after close or destruction', async () => {
  const pending = deferred(), f = fixture({ onReadHeader: () => pending.promise });
  try {
    f.api.open('tablet-south'); f.click('Lire l’en-tête du plan');
    const reads = f.calls.views.length;
    f.api.destroy(); pending.resolve(true); await settle();
    assert.equal(f.calls.views.length, reads);
    assert.equal(f.calls.closes, 1);
    assert.equal(f.panel.isConnected, false);
  } finally { f.dispose(); }
});

test('route rejection or callback exceptions leave clear recoverable messages', async () => {
  const pending = deferred(), f = fixture({ onRoute: () => pending.promise });
  try {
    f.api.open('tablet-south'); f.click('Rejoindre · Café des aurores');
    pending.resolve({ ok: false, message: 'L’accès a changé. Approchez de nouveau.' }); await settle();
    assert.equal(f.panel.open, true); assert.match(f.panel.textContent, /L’accès a changé/);
    assert.equal(f.button('Rejoindre · Café des aurores').disabled, false);
  } finally { f.dispose(); }
  const error = fixture({ onRoute: () => { throw new Error('Private error payload'); } });
  try {
    error.api.open('tablet-south'); error.click('Rejoindre · Café des aurores');
    assert.match(error.panel.textContent, /Cette action n’a pas abouti/);
    assert.ok(!error.panel.textContent.includes('Private error payload'));
    assert.equal(error.button('Rejoindre · Café des aurores').disabled, false);
  } finally { error.dispose(); }
});

test('module has no frame loop, network, animation, external state writes or unsafe markup', () => {
  const source = fs.readFileSync(new URL('../public/tablet-interface.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /innerHTML|outerHTML|insertAdjacentHTML|DOMParser|eval\s*\(|fetch\s*\(|XMLHttpRequest|localStorage|sessionStorage|requestAnimationFrame|setTimeout|setInterval|Date\.now|Math\.random|animation:|transition:/);
  assert.throws(() => createTabletInterface({}), TypeError);
});
