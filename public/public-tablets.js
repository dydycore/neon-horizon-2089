/** Public street information, never a resident tracker or an access authority.
 * Pure geometry and short-lived views. The host owns permissions, movement and UI.
 * Pass getNarrativeState(...) as context.knownWorld to show already-known place/year.
 */
const freeze = value => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
};
const finitePoint = p => Number.isFinite(p?.x) && Number.isFinite(p?.z);
const text = value => typeof value === 'string' && value.trim() ? value.trim() : null;
const mod = n => ((n % 1440) + 1440) % 1440;
const clock = minute => {
  const m = Math.floor(mod(minute));
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
const knownPrivateIds = ['club_resonance', 'atelier_reversible', 'serre_semences'];
export const TABLET_INTERACTION_DISTANCE = 2.8;
export const TABLETS = freeze([
  { id: 'tablet-south', label: 'Tablette de l’avenue sud', x: -3, z: 13, yaw: 0 },
  { id: 'tablet-north', label: 'Tablette de l’avenue nord', x: 3, z: -58, yaw: 0 }
].map(t => ({
  ...t, w: 1.38, d: .94, h: 1.98,
  approach: { x: t.x, z: t.z + 1.25 },
  interactionAnchor: { x: t.x, y: 1.43, z: t.z + .29 }
})));

// Short public customs from WORLD_LORE.institutions and readingCulture. No clues,
// solutions, personal accounts, calendar revelation or compulsory reading here.
export const TABLET_CULTURE = freeze([
  { id: 'commons', title: 'Les espaces communs', text: 'L’eau potable, un abri de base et l’accès aux informations publiques ne dépendent pas d’une note de popularité. Les ressources rares restent discutées et réparties.' },
  { id: 'reading', title: 'Lire autrement', text: 'À la Mnémothèque, des cartouches de mémoire et des cadres prismatiques donnent accès à des récits. On peut choisir du texte silencieux, une voix ou une annotation. Ces supports ne lisent pas les pensées.' },
  { id: 'withdrawal', title: 'Le droit de retrait', text: 'Une archive publique distingue les faits observés, les interprétations et les paroles autorisées. Chacun peut refuser un enregistrement ou une invitation.' }
]);
const materials = freeze({
  ceramic: [.63, .69, .64], copper: [.50, .34, .22], dark: [.10, .17, .20],
  metal: [.27, .35, .38], screen: [.10, .31, .34], light: [.60, .88, .80], ink: [.27, .52, .52]
});

/** A low, curved ceramic stem carries a recessed screen under a folded hood.
 * All solids fit the published collider; the luminous face is not the support.
 * Uses only the existing renderer's box/cylinder primitives, 594 triangles each.
 */
export function drawPublicTablets(api, tabletId) {
  if (!api || !['box', 'cylinder'].every(k => typeof api[k] === 'function')) throw new TypeError('Public tablets require box and cylinder drawing functions.');
  const { box, cylinder } = api, c = materials;
  for (const t of TABLETS) {
    if (tabletId !== undefined && tabletId !== t.id) continue;
    const { x, z } = t;
    // Split feet, a shallow base and an S-shaped, overlapping ceramic spine.
    box(x, .055, z, 1.12, .11, .88, c.dark, 9);
    for (const side of [-1, 1]) {
      box(x + side * .43, .105, z, .20, .10, .80, c.metal, 9);
      cylinder(x + side * .43, .17, z - .25, .10, .12, c.copper, 9, 6);
    }
    for (let i = 0; i < 5; i++) {
      const y = .30 + i * .19, dz = -.20 * Math.sin(i / 4 * Math.PI);
      cylinder(x, y, z + dz, .20 + .025 * Math.cos(i / 4 * Math.PI), .24, c.ceramic, 8, 6);
      if (i % 2 === 0) box(x + .18, y, z + dz, .06, .20, .06, c.copper, 9);
    }
    // Rear chassis and stepped, reclining screen face, with protective cheek fins.
    box(x, 1.40, z - .065, 1.12, .80, .28, c.metal, 9);
    for (let row = 0; row < 4; row++) {
      const y = 1.12 + row * .18, faceZ = z + .29 - row * .05;
      box(x, y, faceZ - .055, 1.06, .185, .16, c.ceramic, 8);
      box(x, y, faceZ + .031, .91, .172, .014, c.screen, .28);
      for (const side of [-1, 1]) box(x + side * .62, y, faceZ - .10, .13, .19, .38, c.ceramic, 8);
    }
    // A canopy with a central notch and bevel-like terraces keeps the face shaded.
    for (const side of [-1, 1]) {
      box(x + side * .34, 1.84, z + .035, .65, .10, .65, c.ceramic, 8);
      box(x + side * .34, 1.91, z - .03, .57, .04, .47, c.metal, 9);
    }
    box(x, 1.81, z + .33, .94, .025, .04, c.light, .7);
    // Etched avenue and physical raised location dot, visible without particles.
    for (const side of [-1, 1]) {
      box(x + side * .12, 1.30, z + .281, .022, .15, .012, c.ink, .3);
      for (let row = 0; row < 2; row++) box(x + side * .29, 1.30 + row * .18, z + .281 - row * .05, .17, .045, .014, c.light, .35);
    }
    box(x, 1.30, z + .283, .055, .055, .014, c.light, .6);
    box(x, .99, z + .34, .53, .025, .08, c.dark, 9);
    for (let i = -1; i <= 1; i++) box(x + i * .17, 1.015, z + .34, .068, .018, .068, c.copper, 9);
  }
}

const serviceLabels = {
  aid: 'Accueil de base', refill: 'Eau potable', toilet: 'Toilettes', wash: 'Se laver',
  rest: 'Repos', sleep: 'Abri de base', deposit: 'Dépôt autonome', activity: 'Activité autonome'
};
function serviceView(id, entry, minute, getServiceState) {
  const windows = (Array.isArray(entry?.windows) ? entry.windows : []).filter(w => Number.isFinite(w?.start) && Number.isFinite(w?.end) && w.start >= 0 && w.start < 1440 && w.end >= 0 && w.end <= 1440 && w.start !== w.end);
  const timed = Number.isFinite(minute), local = timed ? mod(minute) : null;
  const plannedNow = timed && windows.length ? windows.some(w => w.end > w.start ? local >= w.start && local < w.end : local >= w.start || local < w.end) : null;
  const hours = text(entry?.hours) || (windows.length ? windows.map(w => `${clock(w.start)}–${w.end === 1440 ? '24:00' : clock(w.end)}`).join(' / ') : null);
  const nextOpeningMinute = timed && windows.length ? Math.min(...windows.map(w => {
    let candidate = Math.floor(minute / 1440) * 1440 + w.start;
    if (candidate <= minute) candidate += 1440;
    return candidate;
  })) : null;
  const alwaysAvailable = [...new Set((Array.isArray(entry?.alwaysAvailable) ? entry.alwaysAvailable : []).filter(key => Object.hasOwn(serviceLabels, key)))].map(id => ({ id, label: serviceLabels[id] }));
  const result = {
    hours, plannedNow, nextOpeningMinute, alwaysAvailable, mode: 'schedule', status: 'unknown',
    label: plannedNow === true ? 'Permanence prévue maintenant · présence à vérifier sur place.' : plannedNow === false ? 'Hors permanence prévue · présence à vérifier sur place.' : 'Horaires d’accueil non renseignés · présence à vérifier sur place.',
    hoursLabel: hours ? `Permanences prévues : ${hours}` : 'Horaires non renseignés', deskOpen: null
  };
  if (entry?.automated === true) return { ...result, mode: 'automated', status: 'automated', label: 'Service automatique · disponible 24 h/24.', hoursLabel: 'Service automatique : 24 h/24', hours: '24 h/24', deskOpen: false };
  if (typeof getServiceState !== 'function') return result;
  let actual;
  try { actual = getServiceState(id); } catch { return result; }
  if (!actual || actual.venueId !== id) return result;
  // Only this explicitly supplied live source can assert a staffed, open desk.
  const open = actual.deskOpen === true && Array.isArray(actual.staffPresentIds) && actual.staffPresentIds.length > 0;
  const status = open ? 'open' : ['busy', 'delayed', 'closed'].includes(actual.status) ? actual.status : 'unknown';
  const label = { open: 'Accueil ouvert · personnel présent.', busy: 'Accueil momentanément occupé.', delayed: 'Permanence prévue · accueil pas encore disponible.', closed: 'Accueil fermé pour le moment.', unknown: 'Présence à l’accueil non confirmée.' }[status];
  return { ...result, mode: 'live', status, label, deskOpen: open };
}

function worldView(knownWorld) {
  // Only fields that the existing narrative state marks as known are accepted.
  const place = text(knownWorld?.knownPlace), year = Number.isInteger(knownWorld?.knownYear) ? knownWorld.knownYear : null;
  return {
    place, year, title: place || 'Une avenue entre les tours',
    description: 'Une avenue piétonne dessert les entrées des tours. Des passerelles et une ligne de transport passent au-dessus de la rue.',
    yearLabel: year === null ? 'Époque non établie dans vos repères.' : `Année connue : ${year}`
  };
}

/** Inputs are read, never frozen or changed. Every public result is an allowlist.
 * Unknown venues fail closed unless declared public by places/serviceCatalog.
 * authorizedVenueIds MUST come from current host grants, never saved view data.
 */
export function createPublicTablets({ catalog = {}, places = {}, relationshipVenues = [], serviceCatalog = {}, streetSpaces = [], getServiceState } = {}) {
  const colliders = freeze(TABLETS.map(t => ({ id: `${t.id}-solid`, tabletId: t.id, kind: 'public-tablet', x: t.x, z: t.z, w: t.w, d: t.d, h: t.h })));
  const hotspots = freeze(TABLETS.map(t => ({ id: t.id, tabletId: t.id, kind: 'tablet', label: t.label, ...t.approach, interactionAnchor: { ...t.interactionAnchor }, maxDistance: TABLET_INTERACTION_DISTANCE })));
  const restrictedIds = new Set([...knownPrivateIds, ...(Array.isArray(relationshipVenues) ? relationshipVenues : []).map(v => v.id)]);
  const buildingList = () => (Array.isArray(catalog.buildings) ? catalog.buildings : []).filter(b => typeof b?.id === 'string' && finitePoint(b));
  function venueList(context = {}) {
    const granted = new Set(context.authorizedVenueIds instanceof Set || Array.isArray(context.authorizedVenueIds) ? context.authorizedVenueIds : []), result = [], seen = new Set();
    const origin = finitePoint(context.player) ? context.player : TABLETS.find(t => t.id === context.tabletId) || TABLETS[0];
    for (const b of buildingList()) for (const id of Array.isArray(b.venueIds) ? b.venueIds : []) {
      if (typeof id !== 'string' || seen.has(id)) continue;
      seen.add(id);
      const place = Object.hasOwn(places, id) ? places[id] : null, service = Object.hasOwn(serviceCatalog, id) ? serviceCatalog[id] : null;
      const invitation = restrictedIds.has(id) || ['invitation', 'private'].includes(service?.access) || ['invitation', 'private'].includes(place?.access) || place?.private === true;
      if (invitation ? !granted.has(id) : !place && service?.access !== 'public') continue;
      const name = text(b.venueNames?.[id]) || text(place?.name) || text(service?.name);
      if (!name || !finitePoint(b.door) || !Number.isFinite(b.door.yaw)) continue;
      const floor = Number.isInteger(b.roomFloors?.venues?.[id]) && b.roomFloors.venues[id] >= 0 ? b.roomFloors.venues[id] : null;
      const door = { x: b.door.x, z: b.door.z, yaw: b.door.yaw };
      const floorLabel = floor === null ? 'Étage non renseigné' : floor === 0 ? 'RDC' : `Étage ${floor}`;
      const buildingLabel = text(b.label) || 'Bâtiment';
      result.push({
        id, venueId: id, name, buildingId: b.id, buildingLabel, floor, floorLabel, door,
        access: invitation ? 'invitation' : 'public', accessLabel: invitation ? 'Invitation active · à revérifier à l’entrée' : 'Lieu public',
        address: `${buildingLabel} · ${floorLabel}`, distance: Math.hypot(origin.x - door.x, origin.z - door.z),
        distanceLabel: `${Math.round(Math.hypot(origin.x - door.x, origin.z - door.z))} m à vol d’oiseau jusqu’à l’entrée`,
        service: serviceView(id, service, context.minute, context.getServiceState || getServiceState)
      });
    }
    return result.sort((a, b) => a.name.localeCompare(b.name, 'fr') || a.id.localeCompare(b.id));
  }
  function route(venueId, context = {}) {
    const venue = venueList(context).find(v => v.id === venueId);
    if (!venue || venue.floor === null) return null;
    return { buildingId: venue.buildingId, type: 'venue', venueId: venue.id, floor: venue.floor, door: { ...venue.door }, name: venue.name, access: venue.access };
  }
  function view(context = {}) {
    const tablet = TABLETS.find(t => t.id === context.tabletId) || TABLETS[0], venues = venueList(context);
    const buildings = buildingList().filter(b => Number.isFinite(b.w) && b.w > 0 && Number.isFinite(b.d) && b.d > 0).map(b => ({ id: b.id, label: text(b.label) || 'Bâtiment', x: b.x, z: b.z, w: b.w, d: b.d }));
    const bounds = { minX: Math.min(-65, ...buildings.map(b => b.x - b.w / 2)), maxX: Math.max(65, ...buildings.map(b => b.x + b.w / 2)), minZ: Math.min(-105, ...buildings.map(b => b.z - b.d / 2)), maxZ: Math.max(32, ...buildings.map(b => b.z + b.d / 2)) };
    const point = p => ({ x: p.x, z: p.z, u: (p.x - bounds.minX) / (bounds.maxX - bounds.minX), v: (p.z - bounds.minZ) / (bounds.maxZ - bounds.minZ) });
    const origin = finitePoint(context.player) ? context.player : tablet;
    return {
      id: tablet.id, title: tablet.label, tablet: { id: tablet.id, label: tablet.label, x: tablet.x, z: tablet.z },
      time: Number.isFinite(context.minute) ? { minute: context.minute, label: clock(context.minute), day: Math.floor(context.minute / 1440) + 1 } : null,
      world: worldView(context.knownWorld), culture: TABLET_CULTURE.map(item => ({ ...item })), venues,
      actions: [{ id: 'read-header', label: 'Lire l’en-tête du plan' }],
      publicRecord: { placeLabel: 'Aurora, quartier des Passerelles', clueId: 'place_aurora' },
      map: {
        bounds, north: 'Nord ↑', northVector: { x: 0, z: -1 },
        youAreHere: { label: 'Vous êtes ici', ...point(origin) },
        buildings: buildings.map(b => ({ ...b, ...point(b), width: b.w / (bounds.maxX - bounds.minX), depth: b.d / (bounds.maxZ - bounds.minZ) })),
        venues: venues.map(v => ({ id: v.id, name: v.name, buildingId: v.buildingId, floor: v.floor, access: v.access, ...point(v.door) })),
        tablets: TABLETS.map(t => ({ id: t.id, label: t.label, ...point(t) })),
        gardens: (Array.isArray(streetSpaces) ? streetSpaces : []).filter(s => typeof s?.id === 'string' && finitePoint(s.entrance) && text(s.title)).map(s => ({ id: s.id, name: s.title, access: 'public', ...point(s.entrance) })),
        legend: 'Les repères désignent les entrées réelles des bâtiments. Les étages sont indiqués dans le répertoire.'
      },
      guidance: 'Rejoignez l’entrée indiquée, puis prenez l’ascenseur jusqu’à l’étage du lieu. Une indication d’horaires ne garantit pas la présence à l’accueil.'
    };
  }
  function nearby(player, context = {}) {
    if (context.isStreet !== true || context.seated === true || !finitePoint(player)) return null;
    return hotspots.filter(h => { const t=TABLETS.find(t=>t.id===h.tabletId);return t&&(player.x-t.x)*Math.sin(t.yaw)+(player.z-t.z)*Math.cos(t.yaw)>=0; }).map(h => ({ ...h, distance: Math.hypot(player.x - h.interactionAnchor.x, player.z - h.interactionAnchor.z) })).filter(h => h.distance <= TABLET_INTERACTION_DISTANCE).sort((a, b) => a.distance - b.distance)[0] || null;
  }
  function interact(tabletId, context = {}) {
    const tablet = TABLETS.find(t => t.id === tabletId), h = nearby(context.player, context);
    if (!tablet || h?.tabletId !== tabletId) return { ok: false, code: 'out-of-reach', message: 'Approchez de l’écran de cette tablette à pied dans la rue, à moins de 2,8 m.' };
    return { ok: true, view: view({ ...context, tabletId }) };
  }
  function isPositionSafe(x, z, radius = .32) {
    if (![x, z, radius].every(Number.isFinite) || radius < 0) return false;
    return !colliders.some(c => Math.abs(x - c.x) < c.w / 2 + radius && Math.abs(z - c.z) < c.d / 2 + radius);
  }
  return { tablets: TABLETS, colliders, hotspots, draw: drawPublicTablets, nearby, interact, view, route, isPositionSafe };
}
