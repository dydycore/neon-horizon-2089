/** On-demand public wayfinding dialog. No simulation, grants, storage or timers.
 * getView(tabletId) returns publicTablets.interact(...): {ok,view} or {ok:false,
 * message}. A directly supplied filtered public-tablets view is also accepted.
 * onRoute(venueId, tabletId) owns final access validation/movement. Return false or
 * {ok:false,message} to keep the panel open. onReadHeader(tabletId) owns the reading.
 * Callbacks may return promises; obsolete replies never alter a newer panel.
 */
const NS = 'http://www.w3.org/2000/svg';
let nextId = 0;
const string = value => typeof value === 'string' ? value : '';
const searchKey = value => string(value).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('fr').trim();
const point = p => Number.isFinite(p?.x) && Number.isFinite(p?.z);
const allowedVenues = view => {
  const seen = new Set();
  return (Array.isArray(view?.venues) ? view.venues : []).filter(v => {
    if (!v || typeof v.id !== 'string' || !v.id || v.venueId !== v.id || !string(v.name).trim() || seen.has(v.id)
      || !['public', 'invitation'].includes(v.access) || (v.type && v.type !== 'venue') || Object.hasOwn(v, 'residentId')) return false;
    seen.add(v.id);
    return true;
  });
};
const canRoute = v => Number.isInteger(v?.floor) && v.floor >= 0 && typeof v.buildingId === 'string' && !!v.buildingId && point(v.door) && Number.isFinite(v.door.yaw);
const failure = result => result === false || result?.ok === false;
const styles = `
.public-tablet-interface{box-sizing:border-box;width:min(980px,calc(100vw - 28px));max-width:none;max-height:calc(100dvh - 28px);padding:0;border:1px solid #607b79;border-radius:16px;background:#10252a;color:#edf4ec;box-shadow:0 16px 60px #0009;font:15px/1.5 system-ui,sans-serif;text-align:left;letter-spacing:normal;overflow:auto}
.public-tablet-interface::backdrop{background:#071216b8}
.public-tablet-interface *{box-sizing:border-box}
.public-tablet-interface .tablet-top{position:sticky;top:0;z-index:1;display:flex;align-items:center;gap:18px;justify-content:space-between;padding:18px 22px;background:#10252a;border-bottom:1px solid #435e60}
.public-tablet-interface h2,.public-tablet-interface h3,.public-tablet-interface p{margin:0 0 10px}
.public-tablet-interface h2{font-size:22px;line-height:1.3}.public-tablet-interface h3{font-size:17px;line-height:1.35}
.public-tablet-interface .tablet-top h2{margin:0}.public-tablet-interface .tablet-content{padding:20px 22px}
.public-tablet-interface .tablet-intro{color:#cadbd3}.public-tablet-interface .tablet-layout{display:grid;grid-template-columns:minmax(240px,.85fr) minmax(320px,1.15fr);gap:22px;align-items:start}
.public-tablet-interface button,.public-tablet-interface input{font:inherit;color:inherit;border:1px solid #6d8985;border-radius:7px;min-height:44px;letter-spacing:normal}
.public-tablet-interface button{padding:9px 13px;background:#23413f;cursor:pointer;line-height:1.4}.public-tablet-interface button:hover{background:#31534d}
.public-tablet-interface button:disabled{opacity:.55;cursor:default}.public-tablet-interface :focus-visible{outline:3px solid #f2d293;outline-offset:3px}
.public-tablet-interface .tablet-close{flex:none}.public-tablet-interface .tablet-read{width:100%;margin:5px 0 12px}
.public-tablet-interface .tablet-map{display:block;width:100%;height:auto;max-height:430px;background:#0a1b23;border:1px solid #536e71;border-radius:10px}
.public-tablet-interface .tablet-note,.public-tablet-interface small{font-size:13px;color:#c3d7d1}.public-tablet-interface .tablet-note{margin:10px 0 16px}
.public-tablet-interface label{display:block;font-weight:600;margin-bottom:6px}.public-tablet-interface input{width:100%;padding:9px 12px;background:#0a1b23}
.public-tablet-interface .tablet-count{margin:8px 0 12px;color:#c3d7d1;font-size:13px}.public-tablet-interface .tablet-list{list-style:none;margin:0;padding:0;display:grid;gap:12px}
.public-tablet-interface .tablet-entry{padding:14px;border:1px solid #486364;border-radius:10px;background:#173037}.public-tablet-interface .tablet-entry h3{margin-bottom:7px}.public-tablet-interface .tablet-entry p{margin:0 0 6px}
.public-tablet-interface .tablet-address{font-weight:600;color:#b7e8d2}.public-tablet-interface .tablet-entry button{width:100%;margin-top:8px;text-align:left}
.public-tablet-interface .tablet-marker{display:inline-block;min-width:25px;border-radius:14px;background:#bddcc9;color:#112b2d;text-align:center;font-size:13px;margin-right:7px;padding:2px 5px;vertical-align:middle}
.public-tablet-interface .tablet-status:not(:empty){margin:0 0 16px;padding:10px 13px;border-left:3px solid #edce92;background:#33413b}
.public-tablet-interface details{margin-top:18px;border-top:1px solid #486364;padding-top:12px}.public-tablet-interface summary{cursor:pointer;min-height:44px;display:list-item;font-weight:600;padding:8px 0}.public-tablet-interface details h3{margin-top:12px}
.public-tablet-interface .tablet-footer{margin:20px 0 0;color:#c3d7d1;font-size:13px}
@media(max-width:740px){.public-tablet-interface .tablet-layout{grid-template-columns:minmax(0,1fr)}.public-tablet-interface .tablet-top{padding:14px}.public-tablet-interface .tablet-content{padding:16px}.public-tablet-interface h2{font-size:19px}.public-tablet-interface .tablet-map{max-height:350px}}
`;

export function createTabletInterface({ getView, onRoute, onReadHeader, onEcho, onClose } = {}) {
  if (![getView, onRoute, onReadHeader].every(fn => typeof fn === 'function')) throw new TypeError('Tablet interface requires getView, onRoute and onReadHeader callbacks.');
  const doc = globalThis.document;
  if (!doc?.createElement || !doc.body) throw new TypeError('Tablet interface requires a document.');
  const prefix = `public-tablet-${++nextId}`;
  const el = (tag, value, cls) => {
    const node = doc.createElement(tag);
    if (value !== undefined) node.textContent = string(value);
    if (cls) node.className = cls;
    return node;
  };
  const button = (label, action, cls) => {
    const node = el('button', label, cls);
    node.type = 'button';
    node.onclick = action;
    return node;
  };
  const css = el('style', styles), dialog = el('dialog', undefined, 'public-tablet-interface');
  dialog.setAttribute('aria-labelledby', `${prefix}-title`);
  dialog.setAttribute('aria-describedby', `${prefix}-intro`);
  const title = el('h2'), intro = el('p', undefined, 'tablet-intro');
  title.id = `${prefix}-title`;
  intro.id = `${prefix}-intro`;
  const top = el('header', undefined, 'tablet-top'), closeButton = button('Fermer', () => close(), 'tablet-close');
  closeButton.setAttribute('aria-label', 'Fermer la tablette');
  top.append(title, closeButton);
  const content = el('div', undefined, 'tablet-content'), status = el('p', '', 'tablet-status'), body = el('div');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  content.append(intro, status, body);
  dialog.append(top, content);
  (doc.head || doc.body).append(css);
  doc.body.append(dialog);
  let destroyed = false, opened = false, busy = false, generation = 0, tabletId = null, returnFocus = null, query = '', readIssue = '';
  let actionControls = [];
  const live = token => !destroyed && opened && dialog.open && token === generation;
  const message = value => { status.textContent = string(value); };
  function setBusy(value) {
    busy = value;
    dialog.setAttribute('aria-busy', value ? 'true' : 'false');
    for (const control of actionControls) control.disabled = value || control.dataset.unavailable === 'true';
  }
  function readView(id) {
    readIssue = '';
    try {
      const value = getView(id);
      if (value?.ok === false) { readIssue = string(value.message); return null; }
      const view = value?.ok === true ? value.view : value;
      return view && typeof view === 'object' && typeof view.then !== 'function' && Array.isArray(view.venues) ? view : null;
    } catch { return null; }
  }
  function finalizeClose() {
    if (!opened) return;
    opened = false;
    generation++;
    setBusy(false);
    tabletId = null;
    const focus = returnFocus;
    returnFocus = null;
    if (typeof onClose === 'function') {
      try { onClose(); } catch { /* Closing must remain possible if the host fails. */ }
    }
    if (!destroyed && !opened && focus?.isConnected && typeof focus.focus === 'function' && !doc.querySelector?.('dialog[open]')) focus.focus();
  }
  function close() {
    if (destroyed || !opened) return;
    if (dialog.open) dialog.close();
    finalizeClose();
  }
  const onCancel = event => { event.preventDefault(); close(); };
  const onNativeClose = () => { if (!dialog.open) finalizeClose(); };
  dialog.addEventListener('cancel', onCancel);
  dialog.addEventListener('close', onNativeClose);

  function perform(token, callback, done) {
    if (!live(token) || busy) return;
    setBusy(true);
    message('');
    const finish = result => {
      if (!live(token)) return;
      setBusy(false);
      done(result);
    };
    const failed = () => {
      if (!live(token)) return;
      setBusy(false);
      message('Cette action n’a pas abouti. Vous pouvez réessayer ou fermer la tablette.');
    };
    try {
      const result = callback();
      if (result && typeof result.then === 'function') Promise.resolve(result).then(finish, failed);
      else finish(result);
    } catch { failed(); }
  }

  function drawMap(view, venues, numbers) {
    const figure = el('figure');
    figure.style.margin = '0';
    const map = view.map, bounds = map?.bounds;
    if (!bounds || ![bounds.minX, bounds.maxX, bounds.minZ, bounds.maxZ].every(Number.isFinite) || bounds.maxX <= bounds.minX || bounds.maxZ <= bounds.minZ || !doc.createElementNS) {
      figure.append(el('p', 'Le plan graphique est indisponible. Les adresses restent consultables ci-dessous.', 'tablet-note'));
      return figure;
    }
    const svg = (tag, attrs = {}, value) => {
      const node = doc.createElementNS(NS, tag);
      for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, String(val));
      if (value !== undefined) node.textContent = string(value);
      return node;
    };
    const width = 400, height = 470, pad = 26;
    const scale = Math.min((width - 2 * pad) / (bounds.maxX - bounds.minX), (height - 2 * pad) / (bounds.maxZ - bounds.minZ));
    const ox = (width - (bounds.maxX - bounds.minX) * scale) / 2, oz = (height - (bounds.maxZ - bounds.minZ) * scale) / 2;
    const px = x => ox + (x - bounds.minX) * scale, pz = z => oz + (z - bounds.minZ) * scale;
    const inBounds = p => point(p) && p.x >= bounds.minX && p.x <= bounds.maxX && p.z >= bounds.minZ && p.z <= bounds.maxZ;
    const root = svg('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-labelledby': `${prefix}-map-title ${prefix}-map-desc`, class: 'tablet-map' });
    root.append(svg('title', { id: `${prefix}-map-title` }, 'Plan des entrées publiques'), svg('desc', { id: `${prefix}-map-desc` }, 'Nord en haut. Les numéros renvoient aux bâtiments du répertoire. Le point jaune indique votre position. Les espaces verts sont des jardins publics.'));
    if (bounds.minX < -8 && bounds.maxX > 8) root.append(svg('rect', { x: px(-8), y: oz, width: 16 * scale, height: (bounds.maxZ - bounds.minZ) * scale, fill: '#203d43' }));
    for (const b of (Array.isArray(map.buildings) ? map.buildings : []).slice(0, 100)) {
      if (!inBounds(b) || !Number.isFinite(b.w) || !Number.isFinite(b.d) || b.w <= 0 || b.d <= 0) continue;
      root.append(svg('rect', { x: px(b.x - b.w / 2), y: pz(b.z - b.d / 2), width: b.w * scale, height: b.d * scale, rx: 2, fill: '#42616a', stroke: '#6f898a', 'stroke-width': .7 }));
    }
    for (const garden of (Array.isArray(map.gardens) ? map.gardens : []).slice(0, 20)) {
      if (garden.access !== 'public' || !inBounds(garden)) continue;
      const x = px(garden.x), y = pz(garden.z), marker = svg('path', { d: `M ${x} ${y - 6} L ${x + 6} ${y + 5} L ${x - 6} ${y + 5} Z`, fill: '#80ba83', stroke: '#112b2d' });
      marker.append(svg('title', {}, string(garden.name)));
      root.append(marker);
    }
    const listed = new Map(venues.map(v => [v.id, v])), drawn = new Set();
    for (const p of Array.isArray(map.venues) ? map.venues : []) {
      const venue = listed.get(p.id), number = numbers.get(p.buildingId);
      if (!venue || p.buildingId !== venue.buildingId || !inBounds(p) || !number || drawn.has(p.buildingId)) continue;
      drawn.add(p.buildingId);
      const x = px(p.x), y = pz(p.z), group = svg('g');
      group.append(svg('title', {}, `Repère ${number} · ${string(venue.buildingLabel)}`), svg('circle', { cx: x, cy: y, r: 10, fill: '#c4dfcd', stroke: '#10252a', 'stroke-width': 2 }), svg('text', { x, y: y + 4, 'text-anchor': 'middle', 'font-size': 11, 'font-family': 'system-ui, sans-serif', 'font-weight': 700, fill: '#10252a' }, String(number)));
      root.append(group);
    }
    const here = map.youAreHere;
    if (inBounds(here)) {
      const x = px(here.x), y = pz(here.z), labelY = y > height - 50 ? y - 16 : y + 23;
      root.append(svg('circle', { cx: x, cy: y, r: 8, fill: '#f3cf82', stroke: '#10252a', 'stroke-width': 3 }), svg('text', { x: Math.max(60, Math.min(width - 60, x)), y: labelY, 'text-anchor': 'middle', 'font-size': 13, 'font-family': 'system-ui, sans-serif', 'font-weight': 700, fill: '#f7e3b7', stroke: '#0a1b23', 'stroke-width': 4, 'paint-order': 'stroke' }, 'Vous êtes ici'));
    }
    root.append(svg('text', { x: 16, y: 20, fill: '#ecf3e9', 'font-family': 'system-ui, sans-serif', 'font-size': 13 }, 'N ↑'));
    const caption = el('figcaption', 'Point jaune : vous. Numéros : entrées des bâtiments. Triangles verts : jardins publics.', 'tablet-note');
    figure.append(root, caption);
    return figure;
  }

  function render(view, { keepQuery = false } = {}) {
    generation++;
    const token = generation;
    if (!keepQuery) query = '';
    actionControls = [];
    setBusy(false);
    title.textContent = string(view.title) || 'Tablette publique';
    const where = string(view.world?.place) || string(view.world?.title) || 'Une avenue entre les tours';
    const when = Number.isInteger(view.world?.year) ? ` · Année connue : ${view.world.year}` : '';
    intro.textContent = `${where}${when}${string(view.time?.label) ? ` · ${view.time.label}` : ''}`;
    body.replaceChildren();
    const venues = allowedVenues(view), numbers = new Map();
    for (const v of venues) if (v.buildingId && !numbers.has(v.buildingId)) numbers.set(v.buildingId, numbers.size + 1);
    const layout = el('div', undefined, 'tablet-layout'), left = el('section'), right = el('section');
    left.setAttribute('aria-label', 'Plan du quartier');
    right.setAttribute('aria-label', 'Répertoire des lieux');
    left.append(el('h3', 'Vous êtes ici'), drawMap(view, venues, numbers));
    const canRead = Array.isArray(view.actions) && view.actions.some(a => a.id === 'read-header') && view.publicRecord?.clueId === 'place_aurora' && string(view.publicRecord.placeLabel);
    if (canRead) {
      const readButton = button('Lire l’en-tête du plan', () => {
        if (!live(token) || busy) return;
        const latest = readView(tabletId);
        if (!latest || !Array.isArray(latest.actions) || !latest.actions.some(a => a.id === 'read-header') || latest.publicRecord?.clueId !== 'place_aurora') {
          if (!latest) unavailable();
          else message('Cet en-tête n’est plus disponible. Fermez la tablette, puis réessayez sur place.');
          return;
        }
        perform(token, () => onReadHeader(tabletId), result => {
          const refreshed = readView(tabletId);
          if (refreshed) render(refreshed, { keepQuery: true });
          else unavailable();
          if (refreshed) message(failure(result) ? string(result?.message) || 'L’en-tête n’a pas pu être lu.' : 'En-tête consulté. Les repères affichés sont à jour.');
        });
      }, 'tablet-read');
      actionControls.push(readButton);
      left.append(readButton);
    }
    if (typeof onEcho==='function') {
      const echo=button('Parler à Écho',()=>{
        if(!live(token)||busy)return;
        if(!readView(tabletId)){unavailable();return;}
        close();onEcho();
      },'tablet-read');
      actionControls.push(echo);left.append(echo);
    }
    if (string(view.world?.description)) left.append(el('p', view.world.description, 'tablet-note'));
    const culture = (Array.isArray(view.culture) ? view.culture : []).slice(0, 8).filter(c => string(c.title) && string(c.text));
    if (culture.length) {
      const details = el('details'), summary = el('summary', 'Usages du quartier · facultatif');
      details.append(summary);
      for (const item of culture) details.append(el('h3', item.title), el('p', item.text, 'tablet-note'));
      left.append(details);
    }
    const searchLabel = el('label', 'Chercher un lieu'), input = el('input'), count = el('p', undefined, 'tablet-count'), list = el('ul', undefined, 'tablet-list');
    input.id = `${prefix}-search`;
    searchLabel.setAttribute('for', input.id);
    input.type = 'search';
    input.autocomplete = 'off';
    input.placeholder = 'Nom, bâtiment ou étage';
    input.value = query;
    count.setAttribute('role', 'status');
    count.setAttribute('aria-live', 'polite');
    right.append(el('h3', 'Lieux et services'), searchLabel, input, count, list);
    const updateList = () => {
      if (!live(token)) return;
      query = string(input.value).slice(0, 160);
      const key = searchKey(query), found = venues.filter(v => !key || searchKey([v.name, v.buildingLabel, v.floorLabel, v.accessLabel].join(' ')).includes(key));
      // Search touches only the list. Geometry and getView are not recalculated.
      actionControls = actionControls.filter(control => control.dataset.route !== 'true');
      list.replaceChildren();
      count.textContent = `${found.length} lieu${found.length === 1 ? '' : 'x'} affiché${found.length === 1 ? '' : 's'} sur ${venues.length}`;
      if (!found.length) list.append(el('li', key ? 'Aucun lieu ne correspond à cette recherche.' : 'Aucun lieu public n’est renseigné pour le moment.', 'tablet-note'));
      for (const v of found) {
        const item = el('li', undefined, 'tablet-entry'), heading = el('h3');
        const number = numbers.get(v.buildingId);
        if (number) {
          const marker = el('span', String(number), 'tablet-marker');
          marker.setAttribute('aria-label', `Repère ${number}`);
          heading.append(marker);
        }
        heading.append(el('span', v.name));
        item.append(heading, el('p', string(v.address) || [v.buildingLabel, v.floorLabel].filter(Boolean).join(' · '), 'tablet-address'), el('p', string(v.accessLabel) || (v.access === 'invitation' ? 'Invitation active · à revérifier à l’entrée' : 'Lieu public')));
        const service = v.service;
        item.append(el('p', string(service?.hoursLabel) || 'Horaires d’accueil non renseignés', 'tablet-note'));
        if (string(service?.label)) item.append(el('p', service.label, 'tablet-note'));
        const autonomous = (Array.isArray(service?.alwaysAvailable) ? service.alwaysAvailable : []).map(s => string(s.label)).filter(Boolean);
        if (autonomous.length) item.append(el('p', `Services autonomes : ${autonomous.join(', ')}.`, 'tablet-note'));
        if (string(v.distanceLabel)) item.append(el('small', v.distanceLabel));
        const route = button(`Rejoindre · ${v.name}`, () => {
          if (!live(token) || busy || !route.isConnected || !canRoute(v)) return;
          const latest = readView(tabletId), freshVenue = allowedVenues(latest).find(entry => entry.id === v.id);
          if (!latest || !canRoute(freshVenue)) {
            if (latest) render(latest, { keepQuery: true });
            else unavailable();
            if (latest) message('Ce lieu n’est plus disponible dans le plan. Les accès ont été actualisés.');
            return;
          }
          perform(token, () => onRoute(v.id, tabletId), result => {
            if (!failure(result)) { close(); return; }
            const refreshed = readView(tabletId);
            if (refreshed) render(refreshed, { keepQuery: true });
            else unavailable();
            if (refreshed) message(string(result?.message) || 'Impossible de rejoindre ce lieu pour le moment.');
          });
        });
        route.dataset.route = 'true';
        route.dataset.unavailable = canRoute(v) ? 'false' : 'true';
        route.disabled = busy || !canRoute(v);
        if (!canRoute(v)) route.title = 'L’adresse ou l’étage doit être confirmé avant de rejoindre ce lieu.';
        actionControls.push(route);
        item.append(route);
        list.append(item);
      }
    };
    input.oninput = updateList;
    layout.append(left, right);
    body.append(layout);
    if (string(view.guidance)) body.append(el('p', view.guidance, 'tablet-footer'));
    updateList();
  }

  function unavailable() {
    generation++;
    actionControls = [];
    setBusy(false);
    title.textContent = 'Tablette indisponible';
    intro.textContent = 'Le plan ne peut pas être consulté ici pour le moment.';
    message(readIssue);
    body.replaceChildren(el('p', 'Fermez le panneau, puis rapprochez-vous d’une tablette publique à pied.', 'tablet-note'));
  }

  function open(id) {
    if (destroyed || typeof id !== 'string' || !id) return false;
    const view = readView(id);
    if (!opened) returnFocus = doc.activeElement;
    tabletId = id;
    opened = true;
    if (!dialog.open) {
      try { dialog.showModal(); } catch { opened = false; tabletId = null; returnFocus = null; return false; }
    }
    message('');
    if (view) render(view);
    else unavailable();
    closeButton.focus();
    return !!view;
  }
  function destroy() {
    if (destroyed) return;
    destroyed = true;
    if (dialog.open) dialog.close();
    finalizeClose();
    generation++;
    dialog.removeEventListener('cancel', onCancel);
    dialog.removeEventListener('close', onNativeClose);
    dialog.remove();
    css.remove();
    actionControls = [];
  }
  return { open, close, destroy };
}
