import {drawCafeWcFixtures} from './cafe-aurores-details.js';
/** Original, walkable pocket gardens. Data and geometry never alter cityBuildings.
 * Coordinates use the street's world space. All walking surfaces are flush;
 * only visible furniture is solid. No inventory, persistence, timers or audio
 * context is owned here: an explicit action may ask the caller for one cue.
 */
const freeze = value => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
};
const palette = freeze({
  stone: [.34, .39, .37], ceramic: [.53, .62, .57], shell: [.69, .72, .63],
  dark: [.12, .20, .21], soil: [.14, .20, .16], moss: [.22, .37, .27],
  leaf: [.34, .49, .32], vein: [.46, .57, .41], water: [.21, .42, .45],
  copper: [.46, .31, .21], membrane: [.58, .48, .36], seat: [.43, .48, .39]
});
const makeSeat = (spaceId, side, name, z, yaw) => {
  const id = `${spaceId}-seat-${name}`, forwardZ = -Math.cos(yaw);
  return {
    id, spaceId, label: name === 'south' ? 'Banc face à l’allée' : side < 0 ? 'Banc près des feuillages' : 'Banc près des membranes',
    x: side * 20.5, z, yaw, eyeHeight: .95, seatHeight: .48,
    approach: { x: side * 20.5, z: z + forwardZ * 1.25 },
    exit: { x: side * 20.5, z: z + forwardZ * 1.25 },
    colliderId: `${id}-solid`,
    description: 'Une assise en composite végétal, à hauteur de genoux. Le dossier laisse regarder le jardin ; se relever ramène devant le banc.'
  };
};
const makeSpace = (id, side, title, description) => {
  const seats = [makeSeat(id, side, 'south', -35.6, Math.PI), makeSeat(id, side, 'north', -28.4, 0)];
  return {
    id, side, title, description, x: side * 20.5, z: -32,
    bounds: { minX: side < 0 ? -28.5 : 12.5, maxX: side < 0 ? -12.5 : 28.5, minZ: -40.5, maxZ: -23.5, minY: -.04, maxY: 4.8 },
    entrance: { x: side * 12.5, z: -32 },
    avenue: { x: side * 6.5, z: -32 },
    exit: { x: side * 11.5, z: -32 },
    // A 3.2 m clear cross-axis is continuous from the avenue to the far edge.
    walkway: { x: side * 18.95, z: -32, w: 19.1, d: 3.2 },
    seats
  };
};

export const STREET_SPACES = freeze([
  makeSpace('west-mist', -1, 'Jardin des pluies lentes',
    'Des corolles de céramique recueillent l’humidité de l’air. Leurs dessous nervurés font de l’ombre ; de petits canaux conduisent les gouttes vers les racines. Ce sont des collecteurs d’eau, pas des arbres lumineux.'),
  makeSpace('east-resonance', 1, 'Jardin des résonances',
    'Des membranes tendues et des lames de composite donnent une forme au vent. Un petit pupitre permet d’entendre un motif doux quand le son est activé. Pour une personne de votre époque : un instrument public, sans écran ni publicité.')
]);

// Door corridors run along the building centres (z: 22, 4, -14, ...).
// These compact bins are in cross-block gaps or off the gardens' main paths.
export const STREET_BINS = freeze([
 ['south-west',-11.5,13],['south-east',11.5,13],['games',11.5,-5],['market',-11.5,-5],
 ['clothes',-11.5,-23],['east-garden',20.3,-37.8],['west-garden',-20.3,-37.8],
 ['place',11.5,-41],['studio',-11.5,-59],['library',11.5,-59],
 ['north-west',-11.5,-77],['north-east',11.5,-77],['station',-11.5,-95],
].map(([id,x,z])=>({id:'trash-'+id,x,z,w:.62,d:.57,h:1.0,kind:'trash-bin',label:'Poubelle du quartier',approach:{x:x-Math.sign(x)*.95,z}})));

function drawStreetBin(api,bin){
 const {x,z}=bin,side=Math.sign(x);
 api.cylinder(x,.44,z,.257,.88,[.17,.29,.28],9,12);
 api.cylinder(x,.108,z,.274,.216,[.12,.19,.18],9,12);
 api.cylinder(x,.904,z,.278,.098,[.34,.46,.43],21,12);
 api.cylinder(x,.957,z,.167,.016,[.041,.079,.078],9,10);
 api.box(x-side*.257,.690,z,.019,.102,.119,[.31,.82,.66],.57);
}

const resonanceStation=Object.freeze({x:16.2,z:-30.48});
const resonanceConsole=Object.freeze({x:16.2,z:-29});
/** The active (or frozen) visual state of the existing acoustic station. A
 * work plan, destination, rendered queue, or arrival alone is not evidence. */
export function resonanceInspectionFrame(actor){
  const task=actor?.resonanceInspection,plan=actor?.plan;
  if(actor?.id!=='yuna'||actor.interior||actor.walking||actor.route?.length||actor.held||actor.busy||actor.motionQueued||
     actor.motionPhase&&actor.motionPhase!=='street'||actor.streetTransitionPhase&&actor.streetTransitionPhase!=='street'||
     plan?.kind!=='work'||plan.stewardVenue!=='east-resonance'||plan.careFixture!=='resonant-membranes'||
     !task||task.key!==plan.key||!Number.isFinite(task.seconds)||task.seconds<=0||![actor.x,actor.z].every(Number.isFinite)||
     Math.hypot(actor.x-resonanceStation.x,actor.z-resonanceStation.z)>.18)return null;
  const t=task.seconds%8,phase=t<2.2?'listen':t<5.3?'test':'read';
  const pulse=phase==='test'?Math.sin(Math.PI*(t-2.2)/3.1)**2:0;
  return {id:actor.id,fixture:'resonant-membranes',spaceId:'east-resonance',phase,pulse,
    activityPose:'yuna-'+phase,heading:Math.atan2(resonanceConsole.x-actor.x,resonanceConsole.z-actor.z),
    completedAt:Number.isInteger(task.completedAt)?task.completedAt:null};
}

/** A small real device indicator and two highlights on an existing membrane.
 * No particles, new collider, resource, recording, or audio autoplay. */
export function drawResonanceInspection(api,frame){
  if(frame?.fixture!=='resonant-membranes'||typeof api?.box!=='function')return false;
  const test=Math.max(0,Math.min(1,Number(frame.pulse)||0)),{x,z}=resonanceConsole;
  for(let i=0;i<3;i++)api.box(x+(i-1)*.19,1.173,z-.27,.085,.024,.075,[.48+.25*test,.78,.59],.34+test*.64+i*.05);
  if(test>.04){
    api.box(16.1,3.37,-25.71,1.35,.024,.041,[.61,.76,.53],.33+test*.62);
    api.box(16.1,3.55,-25.71,1.19,.024,.036,[.61,.76,.53],.26+test*.53);
  }
  return true;
}

function furnitureFor(space) {
  const { id, side } = space;
  const solid = (name, x, z, w, d, h, kind) => ({ id: `${id}-${name}`, spaceId: id, x: side * x, z, w, d, h, kind });
  return [
    ...space.seats.map(seat => ({
      id: seat.colliderId, spaceId: id, seatId: seat.id, kind: 'seat',
      x: seat.x, z: seat.z + Math.cos(seat.yaw) * .045, w: 2.76, d: .99, h: 1.11
    })),
    solid('console', resonanceConsole.x, resonanceConsole.z, 1.16, .76, 1.16, 'console'),
    solid('south-outer', 24.6, -37.8, 2.7, 2.7, side < 0 ? 4.22 : 1.45, 'planter'),
    solid('south-inner', 16.1, -37.8, 2.7, 2.7, side < 0 ? 3.92 : 1.24, 'planter'),
    solid('north-outer', 24.6, -26.1, side < 0 ? 2.9 : 2.7, side < 0 ? 2.9 : 2.7, side < 0 ? 2.12 : 4.34, 'planter'),
    solid('north-inner', 16.1, -25.7, 2.7, 2.7, side < 0 ? 1.82 : 3.94, 'planter')
  ];
}

function hotspotsFor(space) {
  const seats = space.seats.map(seat => ({
    id: `sit-${seat.id}`, spaceId: space.id, kind: 'seat', seatId: seat.id,
    label: `S’asseoir · ${seat.label.toLowerCase()}`, text: seat.description,
    description: seat.description, x: seat.approach.x, z: seat.approach.z,
    interactionAnchor: { x: seat.x, y: seat.seatHeight, z: seat.z }
  }));
  const observation = space.side < 0 ? {
    id: 'mist-regulator', label: 'Examiner le régulateur de brume',
    text: 'Les nervures froides des corolles condensent les gouttes, comme la buée sur une vitre. Un réseau capillaire les mène au sol. Un exercice du pupitre présente une réserve presque pleine : où doit aller son trop-plein ?',
    choices: [
      { id: 'roots', label: 'Vers les racines' },
      { id: 'air', label: 'Vers les membranes d’ombre' },
      { id: 'store', label: 'Fermer le trop-plein' }
    ]
  } : {
    id: 'resonant-membranes', label: 'Écouter les membranes du jardin', cue: 'garden',
    text: 'Les grandes peaux nervurées vibrent comme celles d’un tambour très léger. Ici, le pupitre propose un motif bref et original. Le son reste facultatif ; rien n’est enregistré.',
    choices: [
      { id: 'listen', label: 'Jouer un motif doux' },
      { id: 'explain', label: 'Comprendre ces membranes' }
    ]
  };
  return [...seats, {
    ...observation, description: observation.text, spaceId: space.id, kind: 'observation',
    x: space.side * 16.2, z: -30.4,
    interactionAnchor: { x: space.side * 16.2, y: 1.1, z: -29 }
  }];
}

function drawBench(api, seat) {
  const { box, cylinder } = api, { x, z, yaw } = seat, back = Math.cos(yaw);
  // Two lateral feet and a low beam stop below the top of the seat. No pole
  // crosses the seated torso. The back's nearest face is 0.38 m behind it.
  for (const dx of [-.98, .98]) {
    cylinder(x + dx, .14, z, .21, .28, palette.dark, 3, 6);
    box(x + dx, .30, z, .23, .24, .52, palette.ceramic, 8);
  }
  box(x, .30, z, 2.15, .14, .24, palette.dark, 3);
  box(x, .415, z, 2.7, .12, .76, palette.seat, 10);
  // Five broad slats give a woven, replaceable surface rather than a neon box.
  for (let i = 0; i < 5; i++) box(x, .4775, z - .28 + i * .14, 2.58, .005, .12, palette.shell, 10);
  for (const dx of [-1.22, 1.22]) box(x + dx, .68, z + back * .12, .11, .4, .7, palette.ceramic, 8);
  for (let i = 0; i < 3; i++) box(x, .66 + i * .17, z + back * .43, 2.58, .13, .10, palette.seat, 10);
}

function drawPlant(api, x, z, radius, height, variant) {
  const { box, cylinder } = api;
  cylinder(x, .23, z, radius, .46, palette.ceramic, 8, 10);
  cylinder(x, .46, z, radius * .88, .06, palette.soil, 7, 10);
  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7 + variant * .7, r = .2 + (i % 3) * .27;
    const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, h = height * (.6 + (i % 3) * .18);
    cylinder(px, .48 + h / 2, pz, .045, h, palette.dark, 0, 5);
    // Flat, faceted leaf cushions and offset blades, each attached to its stem.
    if(typeof api.tri==='function'){
     for(const [j,angle] of [a,a+1.67,a-1.21].entries()){
      const y=.46+h-j*.13,len=.29+(i+j)%3*.072,cx=Math.cos(angle),cz=Math.sin(angle);
      const root=[px,y,pz],tip=[px+cx*len,y+.09-j*.018,pz+cz*len];
      const fold=[px+cx*len*.51,y+.09,pz+cz*len*.51];
      for(const side of [-1,1]){
       const mid=[fold[0]-cz*.091*side,y+.015,fold[2]+cx*.091*side],col=side<0?palette.leaf:palette.vein;
       api.tri(root,mid,fold,[0,1,0],col,10);api.tri(fold,mid,tip,[0,1,0],col,10);
      }
     }
    }else{
     cylinder(px, .48 + h, pz, .25 + i % 2 * .06, .11, palette.leaf, 6, 5);
     box(px + (i % 2 ? .12 : -.12), .4 + h * .65, pz, .38, .06, .15, palette.moss, 6);
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    box(x + Math.cos(a) * radius * .93, .27, z + Math.sin(a) * radius * .93, .07, .25, .07, palette.shell, 7);
  }
}

function drawCollector(api, x, z, height) {
  const { box, cylinder } = api;
  cylinder(x, .20, z, 1.34, .40, palette.stone, 7, 12);
  cylinder(x, .42, z, 1.19, .08, palette.dark, 3, 12);
  cylinder(x, .47, z, 1.02, .025, palette.water, 4, 12);
  cylinder(x, (height + .05) / 2, z, .18, height - .89, palette.ceramic, 8, 8);
  // A stepped, porous canopy, larger above and narrow below. It does not
  // cover the walkway; the visible collecting basin owns its ground collider.
  for (let level = 0; level < 4; level++) {
    const y = height - .52 + level * .14, r = .67 + level * .23;
    cylinder(x, y, z, r, .075, level % 2 ? palette.shell : palette.ceramic, 8, 12);
  }
  cylinder(x, height, z, .29, .18, palette.dark, 3, 8);
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5, px = x + Math.cos(a) * .9, pz = z + Math.sin(a) * .9;
    cylinder(px, height - .62, pz, .026, .68, palette.copper, 9, 5);
    box(px, height - .29, pz, .085, .13, .085, palette.dark, 7);
  }
  for (let j = 0; j < 4; j++) box(x + .31 + j * .15, .495, z, .065, .015, 1.3 - j * .18, palette.shell, 7);
}

function drawMembrane(api, x, z, height) {
  const { box, cylinder } = api;
  cylinder(x, .22, z, 1.34, .44, palette.stone, 7, 10);
  cylinder(x, .455, z, 1.18, .03, palette.moss, 6, 10);
  for (const dx of [-.75, .75]) {
    cylinder(x + dx, height / 2, z, .09, height, palette.copper, 9, 6);
    cylinder(x + dx, height - .08, z, .15, .12, palette.shell, 7, 6);
  }
  // Several thin, faceted skins make a suspended acoustic resonator. Their
  // fluted rims, perforations and ribs are physical, not emissive textures.
  for (let level = 0; level < 3; level++) {
    const y = height - .55 + level * .19, r = 1.1 - level * .18;
    cylinder(x, y, z, r, .045, level % 2 ? palette.shell : palette.membrane, 10, 12);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      cylinder(x + Math.cos(a) * r * .77, y + .031, z + Math.sin(a) * r * .77, .045, .018, palette.dark, 0, 5);
    }
    box(x, y + .03, z, r * 1.8, .025, .055, palette.copper, 9);
  }
  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7, r = .8;
    box(x + Math.cos(a) * r, .78 + (i % 3) * .14, z + Math.sin(a) * r, .11, .57 + (i % 3) * .28, .11, palette.membrane, 6);
  }
}

export function gardenWalkway(space){
 if(!STREET_SPACES.includes(space))return [];
 const main=Array.from({length:23},(_,i)=>{
  const t=i/22;
  return {x:space.side*(9.4+t*18.62),z:-32+.50*Math.sin(Math.PI*t)*Math.sin(2.56*Math.PI*t+space.side*.40),r:1.23+.10*Math.sin(t*9)};
 });
 const branch=seat=>Array.from({length:9},(_,i)=>{
  const t=i/8,depth=seat.approach.z+32;
  return {x:seat.x+space.side*(.89*(1-t)+.34*Math.sin(t*Math.PI)),z:-32+depth*t,r:.63+.11*Math.sin(t*Math.PI)};
 });
 return [main,...space.seats.map(branch)];
}
function drawGardenWalkway(tri,space){
 const paths=gardenWalkway(space),normal=[0,1,0];
 for(const [index,path] of paths.entries()){
  const sections=path.map((p,i)=>{
   const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
   return k=>[space.side*Math.max(9.4,Math.min(28.49,space.side*(p.x+k*p.r*dz/len))),.047+index*.002,p.z-k*p.r*dx/len];
  });
  const color=space.side<0?[.40,.445,.375]:[.33,.43,.425],edge=[.255,.326,.286];
  for(let i=1;i<sections.length;i++)for(const [u,v,col] of [[-1,-.87,edge],[-.87,.87,color],[.87,1,edge]]){
   const a=sections[i-1](u),b=sections[i](u),c=sections[i](v),d=sections[i-1](v);
   tri(a,b,c,normal,col,18);tri(a,c,d,normal,col,18);
  }
 }
}
function drawSpace(api, space) {
  const { box, cylinder } = api, s = space.side;
  // Same 4.5 cm surface as the existing pavement. There is no curb across
  // either entrance and no invisible platform requiring a jump.
  box(space.x, .005, -32, 16, .08, 17, palette.stone, 7);
  box(s * 10.95, .025, -32, 3.1, .04, 3.2, palette.stone, 7);
  if(typeof api.tri==='function')drawGardenWalkway(api.tri,space);
  else box(space.x,.046,-32,15.8,.002,3.2,palette.ceramic,7);
  for (const x of [14.25, 26.75]) for (const z of [-39.9, -24.1]) {
    cylinder(s * x, .052, z, .31, .01, palette.shell, 7, 6);
    cylinder(s * x, .061, z, .11, .008, palette.dark, 0, 6);
  }
  space.seats.forEach(seat => drawBench(api, seat));
  const x = s * resonanceConsole.x, z = resonanceConsole.z;
  box(x, .18, z, 1.16, .36, .76, palette.dark, 3);
  box(x, .73, z, .7, .74, .48, palette.ceramic, 8);
  box(x, 1.11, z, 1.04, .10, .7, palette.shell, 8);
  for (let i = 0; i < 3; i++) cylinder(x - .28 + i * .28, 1.175, z - .09, .085, .035, s < 0 ? palette.water : palette.copper, 0, 8);
  box(x, .83, z - .246, .48, .22, .012, palette.dark, 0);
  for (let i = 0; i < 3; i++) box(x - .15 + i * .15, .81 + i * .025, z - .256, .065, .08 + i * .05, .008, palette.shell, .2);
  if (s < 0) {
    drawCollector(api, s * 24.6, -37.8, 4.12);
    drawCollector(api, s * 16.1, -37.8, 3.82);
    drawPlant(api, s * 24.6, -26.1, 1.44, 1.45, 1);
    drawPlant(api, s * 16.1, -25.7, 1.34, 1.15, 2);
    // Small capillary channels connect the basin edges to the garden floor.
    for (const px of [16.1, 24.6]) for (let i = 0; i < 3; i++) box(s * (px + .36 + i * .16), .07, -39.5, .055, .04, .7, palette.water, 4);
  } else {
    drawMembrane(api, 24.6, -26.1, 4.28);
    drawMembrane(api, 16.1, -25.7, 3.88);
    drawPlant(api, 24.6, -37.8, 1.34, .82, 3);
    drawPlant(api, 16.1, -37.8, 1.34, .62, 4);
  }
}

/** Draws pure, repeatable geometry. api uses the renderer's box/cylinder/sphere signatures. */
export function drawStreetSpaces(api, spaceId) {
  if (!api || typeof api.box !== 'function' || typeof api.cylinder !== 'function') throw new TypeError('Street spaces require box and cylinder drawing functions.');
  for (const space of STREET_SPACES) if (spaceId === undefined || space.id === spaceId) drawSpace(api, space);
  if(spaceId===undefined||spaceId==='bins')for(const bin of STREET_BINS)drawStreetBin(api,bin);
}

// Prototype sanitaire public, à l'écart de l'axe traversant du Jardin des résonances.
const PARK_BOWL={x:27.66,z:-35.75};
const PARK_APPROACH={x:26.85,z:PARK_BOWL.z};
export const PARK_WC=freeze({park:'east-resonance',x:26.45,z:-35,front:-33.68,width:3.72,depth:2.64,
 outside:{x:26.45,z:-32.92},inside:{x:26.45,z:-34.34},toilet:PARK_APPROACH,seat:{id:'park-wc-seat',label:'Toilette du Jardin',x:PARK_BOWL.x-.12,z:PARK_BOWL.z,
 yaw:-Math.PI/2,eyeHeight:1.24,approach:PARK_APPROACH,exit:PARK_APPROACH,colliderId:'park-wc-bowl',sanitary:true}});
const WC_CLOSED='park-wc-sliding-door';
const WC_WALLS=freeze([
 {id:'park-wc-front-left',x:25.22,z:-33.70,w:1.24,d:.23},
 {id:'park-wc-front-right',x:27.68,z:-33.70,w:1.24,d:.23},
 {id:'park-wc-left',x:24.67,z:-35,w:.18,d:2.40},
 {id:'park-wc-right',x:28.23,z:-35,w:.18,d:2.40},
 {id:'park-wc-back',x:26.45,z:-36.23,w:3.56,d:.19},
 {id:'park-wc-bowl',...PARK_BOWL,w:.96,d:.74},
 {id:'park-wc-sink',x:25.22,z:-35.54,w:.64,d:.70},
 {id:WC_CLOSED,x:26.45,z:-33.68,w:1.28,d:.16}
].map(b=>({...b,h:b.id==='park-wc-bowl'?1.02:b.id==='park-wc-sink'?1.04:2.68,kind:'toilet-wall',spaceId:PARK_WC.park})));
const WC_DARK=[.15,.18,.20], WC_STEEL=[.67,.63,.56], WC_LIGHT=[.83,.78,.68], WC_AMBER=[1,.36,.095];
const nearWC=(p,q,r)=>Number.isFinite(p?.x)&&Number.isFinite(p?.z)&&Math.hypot(p.x-q.x,p.z-q.z)<=r;
// Unknown, stale, or shared occupancy cannot prove private use.
function soleWcOccupant(list,inside,p){
 let occupant=null;
 for(const a of list||[])if(inside(a)){if(occupant)return false;occupant=a;}
 return !!occupant&&nearWC(p,occupant,.05);
}
export function parkToiletOccupant(p){
 return Number.isFinite(p?.x)&&Number.isFinite(p?.z)&&Math.abs(p.x-PARK_WC.x)<1.80&&p.z>=-36.24&&p.z<PARK_WC.front+.01;
}
export function createParkToiletDoor(){
 let phase=0,target=0,positions=null;
 const publishPresence=people=>{positions=Array.isArray(people)&&people.every(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z))?people.map(p=>({x:p.x,z:p.z})):null;};
 const opaque=()=>!positions||positions.some(parkToiletOccupant);

 const nearDoor=p=>nearWC(p,{x:PARK_WC.x,z:PARK_WC.front},1.45);
 const onThreshold=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z)&&Math.abs(p.x-PARK_WC.x)<.80&&Math.abs(p.z-PARK_WC.front)<.43;
 const inPrivateRoom=p=>phase<=.04&&target===0&&nearWC(p,PARK_WC.toilet,.89)&&p.z<PARK_WC.front-.52&&p.z>-36.20&&soleWcOccupant(positions,parkToiletOccupant,p);
 return {publishPresence,get opaque(){return opaque();},get phase(){return phase;},get moving(){return Math.abs(phase-target)>1e-6;},get opening(){return target>0;},
  canToggle:p=>nearDoor(p)&&!(target===0&&opaque()&&!parkToiletOccupant(p)),inPrivateRoom,context:p=>({type:'park-wc',authorized:inPrivateRoom(p)}),
  toggle(p){if(!nearDoor(p)||target===0&&opaque()&&!parkToiletOccupant(p)||target===1&&(!positions||positions.some(onThreshold)||onThreshold(p)))return false;target=1-target;return true;},
  advance(seconds){const d=Number.isFinite(seconds)?Math.max(0,seconds)*1.75:0;if(target===0&&phase>0&&(!positions||positions.some(onThreshold)))target=1;phase+=Math.min(d,Math.max(-d,target-phase));return phase;},
  closeVacant(){if(opaque()||positions.some(onThreshold))return false;target=0;return true;},
  colliderLive:b=>b?.id!==WC_CLOSED||phase<.92};
}
export function sanitaryResidentPose(n,seat,blend,reducedMotion=false){
 const b=reducedMotion?Number(blend>=.5):blend;
 if(!b||!seat)return n;
 const wcSit=b*b*(3-2*b);
 return {...n,x:n.x+(seat.x-n.x)*wcSit,z:n.z+(seat.z-n.z)*wcSit,
  heading:Math.PI-seat.yaw,walking:false,wcSit,activityPose:'sit-social',seatHeight:.565};
}
// An outdoor trip has one authoritative world position, independent of the camera.
export function createParkResidentWc({door,people,isClear}){
 let trip=null;
 const outer=PARK_WC.outside,inner=PARK_WC.inside,seat={x:26.80,z:PARK_WC.toilet.z},axis={x:PARK_WC.x,z:seat.z};
 const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
 const close=(p,q,e=.075)=>valid(p)&&nearWC(p,q,e);
 const publish=()=>{const list=people?.();door.publishPresence(list);return Array.isArray(list)&&list.every(valid)?list:null;};
 const solid=(p,r,ignore)=>auroraPublicGround(p.x,p.z,r)&&!WC_WALLS.some(b=>b.id!==ignore&&door.colliderLive(b)&&
  Math.abs(p.x-b.x)<b.w/2+r&&Math.abs(p.z-b.z)<b.d/2+r)&&isClear(p.x,p.z,r,ignore);
 const pass=(a,b,list,id,ignore)=>{
  const steps=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.08));
  for(let i=1;i<=steps;i++){
   const p={x:a.x+(b.x-a.x)*i/steps,z:a.z+(b.z-a.z)*i/steps};
   if(!solid(p,.31,ignore)||list.some(o=>o.id!==id&&nearWC(p,o,.56)))return false;
  }
  return true;
 };
 function advanceTo(n,goal,dt,list){
  if(close(n,goal,.018)){n.walking=false;return true;}
  const dx=goal.x-n.x,dz=goal.z-n.z,len=Math.hypot(dx,dz),step=Math.min(len,1.25*dt);
  const p={x:n.x+dx*step/len,z:n.z+dz*step/len};
  if(!pass(n,p,list,n.id)){n.walking=false;return false;}
  n.x=p.x;n.z=p.z;n.heading=Math.atan2(dx,dz);n.walking=true;
  return close(n,goal,.018);
 }
 // Bypass points stay on the park's walkable side of the cabin. Search only
 // at reservation time and keep the same collision check during movement.
 const bypass=[{x:23.7,z:-37.0},{x:23.7,z:-34.5},{x:23.7,z:-32.7},
  {x:21.9,z:-32},{x:25.1,z:-32.45},{x:26.45,z:-31.65}];
 function approach(n,list){
  if(pass(n,outer,list,n.id))return [outer];
  const nodes=[n,...bypass,outer],end=nodes.length-1;
  const cost=nodes.map((_,i)=>i?Infinity:0),prev=nodes.map(()=>-1),seen=new Set();
  while(seen.size<nodes.length){
   let i=-1;
   for(let j=0;j<nodes.length;j++)if(!seen.has(j)&&cost[j]<=(i<0?14:cost[i]))i=j;
   if(i<0)break;
   if(i===end){
    const path=[];
    for(let j=end;j>0;j=prev[j])path.unshift(nodes[j]);
    return path;
   }
   seen.add(i);
   for(let j=1;j<nodes.length;j++){
    if(seen.has(j))continue;
    const d=cost[i]+Math.hypot(nodes[i].x-nodes[j].x,nodes[i].z-nodes[j].z);
    if(d<cost[j]&&d<=14&&pass(nodes[i],nodes[j],list,n.id)){cost[j]=d;prev[j]=i;}
   }
  }
  return null;
 }
 function request(n){
  if(trip||!n?.id||n.held||n.busy||n.walking||!nearWC(n,outer,8.5)||n.plan?.outdoor!==true)return false;
  const list=publish();
  if(!list||!list.some(p=>p.id===n.id&&close(p,n,.03))||door.opaque||door.opening)return false;
  const path=approach(n,list);
  if(!path)return false;
  trip={id:n.id,stage:'approach',seconds:0,dwell:0,used:false,ownsDoor:false,path,cursor:0};return true;
 }
 function step(n,dt,confirm){
  if(trip?.id!==n.id||!(dt>0))return;
  const r=trip,list=publish(),span=Math.min(dt,.5);
  door.advance(span);r.seconds+=span;
  if(!list){n.walking=false;return;}
  const other=list.some(p=>p.id!==n.id&&parkToiletOccupant(p));
  if((r.seconds>31||other)&&!parkToiletOccupant(n)&&r.stage!=='leave'){
   if(r.ownsDoor)door.closeVacant();trip=null;n.walking=false;return;
  }
  if(r.seconds>31&&parkToiletOccupant(n)&&!['seat-rise','axis-out','inner-out','leave'].includes(r.stage))r.stage=r.seatBlend>0?'seat-rise':'axis-out';
  if(r.stage==='approach'){
   const goal=r.path[r.cursor];
   if(advanceTo(n,goal,span,list)&&++r.cursor===r.path.length&&!other){
    if(!door.opening&&!door.toggle(n)){trip=null;return;}
    r.ownsDoor=true;r.stage='enter';
   }
  }else if(r.stage==='enter'){
   if(door.phase>=.92&&advanceTo(n,inner,span,list))r.stage='close';
  }else if(r.stage==='close'){
   n.walking=false;
   if(door.opening&&door.canToggle(n))door.toggle(n);
   if(!door.opening&&door.phase<=.04)r.stage='axis-in';
  }else if(r.stage==='axis-in'){
   if(advanceTo(n,axis,span,list))r.stage='seat';
  }else if(r.stage==='seat'){
   if(advanceTo(n,seat,span,list)){n.walking=false;r.seatBlend=0;r.stage='seat-lower';}
  }else if(r.stage==='seat-lower'||r.stage==='use'){
   n.walking=false;
   if(other||!door.inPrivateRoom(n)||!pass(n,PARK_WC.seat,list,n.id,PARK_WC.seat.colliderId)){r.stage='seat-rise';return;}
   if(r.stage==='seat-lower'){
    r.seatBlend=Math.min(1,r.seatBlend+span/.44);
    if(r.seatBlend===1)r.stage='use';
   }else{
    r.dwell+=span;
    if(r.dwell>=.55&&confirm(n.id)===true){r.used=true;r.stage='seat-rise';}
   }
  }else if(r.stage==='seat-rise'){
   n.walking=false;r.seatBlend=Math.max(0,r.seatBlend-span/.44);
   if(r.seatBlend===0)r.stage='axis-out';
  }else if(r.stage==='axis-out'){
   if(advanceTo(n,axis,span,list))r.stage='inner-out';
  }else if(r.stage==='inner-out'){
   if(advanceTo(n,inner,span,list)){
    if(!door.opening&&door.canToggle(n))door.toggle(n);
    if(door.opening&&door.phase>=.92)r.stage='leave';
   }
  }else if(r.stage==='leave'&&advanceTo(n,outer,span,list)){
   publish();door.closeVacant();n.walking=false;trip=null;
  }
 }
 function proof(id){
  const list=people?.(),a=list?.find(p=>p.id===id);
  return !!(trip?.id===id&&trip.stage==='use'&&trip.seatBlend===1&&!trip.used&&trip.dwell>=.55&&close(a,seat,.075)&&
   door.inPrivateRoom(a)&&list.every(p=>p.id===id||!parkToiletOccupant(p)));
 }
 function recover(n){
  if(trip||!n?.id||n.held||!parkToiletOccupant(n))return false;
  const list=publish();
  if(!list?.some(p=>p.id===n.id&&close(p,n,.03))||list.some(p=>p.id!==n.id&&parkToiletOccupant(p)))return false;
  // A saved position inside is eligible for an exit only, never a completed use.
  const deeper=n.z<inner.z-.10;
  const first=deeper?axis:inner;
  if(!pass(n,first,list,n.id)||deeper&&!pass(axis,inner,list,n.id))return false;
  trip={id:n.id,stage:deeper?'axis-out':'inner-out',seconds:0,dwell:0,used:false,ownsDoor:true};
  return true;
 }
 function pose(n,reducedMotion=false){
  if(trip?.id!==n.id||!trip.seatBlend||!parkToiletOccupant(n))return n;
  return sanitaryResidentPose(n,PARK_WC.seat,trip.seatBlend,reducedMotion);
 }
 return {request,recover,step,proof,pose,active:id=>trip?.id===id,busy:()=>!!trip,publish};
}
function wcLoop(x,z,w,d,r,y){
 const pts=[];
 for(const [sx,sz,a] of [[1,1,0],[-1,1,90],[-1,-1,180],[1,-1,270]]){
  for(let i=0;i<=8;i++){const angle=(a+i*90/8)*Math.PI/180;
   pts.push([x+sx*(w/2-r)+r*Math.cos(angle),y,z+sz*(d/2-r)+r*Math.sin(angle)]);
  }
 }
 return pts;
}
function wcSweep(api,lower,upper,col,m,skip){
 for(let j=0;j<lower.length;j++){
  const k=(j+1)%lower.length,a=lower[j],b=lower[k],c=upper[k],d=upper[j];
  if(skip?.(a,b))continue;
  const nx=b[2]-a[2],nz=a[0]-b[0],l=Math.hypot(nx,nz)||1,n=[nx/l,0,nz/l];
  api.tri(a,b,c,n,col,m);api.tri(a,c,d,n,col,m);
  if(m===42||m===43||m===1.76){const inward=[-n[0],-n[1],-n[2]];api.tri(a,c,b,inward,col,m);api.tri(a,d,c,inward,col,m);}
 }
}
function wcLid(api,x,z,y,w,d,r,c,m){
 const pts=wcLoop(x,z,w,d,r,y);
 for(let i=0;i<pts.length;i++){
  api.tri([x,y,z],pts[(i+1)%pts.length],pts[i],[0,1,0],c,m);
  if(m===42||m===43)api.tri([x,y,z],pts[i],pts[(i+1)%pts.length],[0,-1,0],c,m);
 }
}
function wcPlaque(api,x,y,z){
 const {box}=api, pale=[.92,.95,.89],blue=[.17,.24,.26];
 box(x,y,z,.55,.49,.034,blue,.32);
 for(const [a,skirt] of [[x-.115,false],[x+.115,true]]){
  box(a,y+.12,z+.023,.072,.073,.011,pale,.8);
  box(a,y+.02,z+.023,skirt?.075:.086,.11,.011,pale,.8);
  box(a-.048,y+.004,z+.023,.022,.09,.01,pale,.8);box(a+.048,y+.004,z+.023,.022,.09,.01,pale,.8);
  for(const dx of [-.022,.022])box(a+dx,y-.114,z+.023,.025,.12,.011,pale,.8);
  if(skirt)api.tri?.([a-.04,y+.052,z+.031],[a-.065,y-.071,z+.031],[a+.065,y-.071,z+.031],[0,0,1],pale,.8),api.tri?.([a-.04,y+.052,z+.031],[a+.065,y-.071,z+.031],[a+.04,y+.052,z+.031],[0,0,1],pale,.8);
 }
}
export function drawParkToiletDoor(api,phase,opaque=true){
 const {x,front}=PARK_WC, d=x+Math.min(1,Math.max(0,phase||0))*1.34,z=front+.026;
 if(opaque){
 api.box(d,1.136,z,1.27,2.25,.085,[.29,.34,.39],42);
 api.box(d,1.136,z+.05,1.145,2.12,.012,[.38,.43,.49],42);
 for(let i=0;i<29;i++)api.box(d,.16+i*.069,z+.060,1.09,.004,.007,i%3===0?[.46,.54,.54]:[.33,.41,.43],31);
 // Occupancy accents ride the sliding leaf, on its inner and outer faces.
 for(const face of [1,-1])for(const y of [.235,2.08])
  api.box(d,y,z+face*.067,1.01,.026,.013,WC_AMBER,1.8);
 }else{
  // Material 43 is composited separately from opaque surfaces.
  if(api.tri){
   const a=[d-.59,.047,z],b=[d+.59,.047,z],c=[d+.59,2.23,z],e=[d-.59,2.23,z];
   for(const f of [1,-1]){api.tri(a,b,c,[0,0,f],[.52,.71,.83],43);api.tri(a,c,e,[0,0,f],[.52,.71,.83],43);}
  }
  for(const xSide of [-.59,.59])api.box(d+xSide,1.136,z,.030,2.25,.07,[.45,.67,.66],14);
  for(const y of [.043,2.23])api.box(d,y,z,1.18,.037,.078,[.45,.67,.66],14);
  api.box(d-.51,1.70,z+.035,.012,.39,.005,[.71,.84,.81],1.25);
 }
 api.box(d-.45,1.035,z+.069,.046,.26,.045,WC_DARK,6);
 api.box(d+.575,1.13,z+.050,.019,2.18,.019,WC_AMBER,1.4);
}
const WC_IRIS=[[.24,.82,.77],[.34,.62,.96],[.71,.62,.94],[.90,.63,.43],[.46,.89,.76]];
export function drawParkToiletShell(api,opaque=true){
 const {box,tri}=api,{x,z,width:w,depth:d,front}=PARK_WC;
 const skip=(a,b)=>a[2]>front-.02&&b[2]>front-.02;
 if(typeof tri==='function'){
  const base=wcLoop(x,z,w,d,.50,.073),shoulder=wcLoop(x,z,w,d,.50,2.47);
  wcSweep(api,base,shoulder,opaque?[.49,.54,.56]:[.52,.71,.83],opaque?42:43,skip);
  const bands=opaque?[[.13,.065,WC_DARK,6],[2.396,.060,WC_DARK,6],[2.448,.024,WC_AMBER,1.6],[1.87,.020,[.68,.73,.76],14],[1.90,.056,[.60,.67,.70],14]]:
   [[.13,.035,WC_IRIS[0],14],[2.436,.030,WC_IRIS[2],14],[2.470,.023,WC_IRIS[0],1.4]];
  for(const [y,h,c,m] of bands)wcSweep(api,wcLoop(x,z,w+.024,d+.024,.513,y),wcLoop(x,z,w+.024,d+.024,.513,y+h),c,m,skip);
  if(opaque)for(const off of [.041,-.051]){
   // Two real emissive strips, kept proud of the shell so neither face hides the light.
   const y=off>0?2.105:2.292;
   wcSweep(api,wcLoop(x,z,w+off,d+off,.50,y),wcLoop(x,z,w+off,d+off,.50,y+.037),WC_AMBER,1.76,skip);
  }
  let old=wcLoop(x,z,w+.05,d+.065,.46,2.49);
  for(const [inset,y] of [[.035,2.57],[.13,2.72],[.27,2.83],[.44,2.90]]){
   const next=wcLoop(x,z,w-inset,d-inset,.42-inset/3,y);
   if(opaque)wcSweep(api,old,next,[.67,.72,.74],42);
   else{
    wcSweep(api,old,next,[.52,.71,.83],43);
    const stripe=next.map(([u,v,k])=>[u,v+.017,k]);
    wcSweep(api,next,stripe,WC_IRIS[Math.round(inset*8)%5],1.2);
   }
   old=next;
  }
  wcLid(api,x,z,2.90,w-.44,d-.44,.42-.44/3,opaque?[.54,.59,.61]:[.52,.71,.83],opaque?42:43);
  if(!opaque){
   // Iridescent edge/corner highlights only; no backing behind the clear areas.
   for(const [i,seg] of [3,5,10,14,22,31].entries()){
    const a=base[seg],q=shoulder[seg],ex=(q[0]-x)*.009,ez=(q[2]-z)*.009, c=WC_IRIS[i%5];
    box(a[0]+ex,1.28,a[2]+ez,i===0?.012:.018,2.26,.014,c,i%2?1.18:14);
   }
   for(const [dx,dy,col] of [[.07,.08,0],[.13,.15,2],[.18,.21,3]]){
    const a=[x-1.73+dx,.75+dy,front+.004],b=[x-1.09+dx,1.93+dy,front+.004];
    tri(a,[a[0]+.015,a[1],a[2]],b,[0,0,1],WC_IRIS[col],1.1);
   }
  }
 }else if(opaque){
  box(x-w/2+.07,1.28,z,.14,2.5,d-.38,WC_STEEL,42);box(x+w/2-.07,1.28,z,.14,2.5,d-.38,WC_STEEL,42);
  box(x,1.28,z-d/2+.07,w-.35,2.5,.14,WC_STEEL,42);box(x,2.67,z,w,.16,d,WC_LIGHT,42);
 }
 for(const dx of [-1,1]){
  if(opaque){
   box(x+dx*1.178,1.25,front-.066,1.10,2.37,.13,[.54,.59,.61],42);
   for(let j=0;j<4;j++)box(x+dx*1.175,1.81+j*.021,front+.001,1.09,.022,.006,
    [[.57,.63,.65],[.62,.68,.71],[.69,.74,.76],[.63,.69,.72]][j],14);
  }
  else {
   if(tri){
    const mid=x+dx*1.178,zf=front-.067,a=[mid-.55,.073,zf],b=[mid+.55,.073,zf],c=[mid+.55,2.434,zf],d=[mid-.55,2.434,zf];
    for(const f of [1,-1]){tri(a,b,c,[0,0,f],[.52,.71,.83],43);tri(a,c,d,[0,0,f],[.52,.71,.83],43);}
   }
   box(x+dx*1.16,.129,front-.025,1.10,.051,.036,WC_IRIS[dx<0?0:2],14);
   box(x+dx*1.16,2.37,front-.024,1.10,.033,.036,WC_IRIS[dx<0?2:0],14);
  }
 }
}
export function drawParkToiletFixtures(api){
 if(!api.tri)return;
 const pivot=PARK_BOWL,turn=([x,y,z])=>[-z,y,x];
 const move=([x,y,z])=>[pivot.x-z,y,pivot.z+x];
 drawCafeWcFixtures({tri(a,b,c,n,color,m){
  // The fixture generator is invoked in metres. Move only the toilet; no scaling or recoloring.
  const wc=a[0]<1;
  const material=m===48||m===59&&!wc&&color[0]<=color[2]+.22?42:m===46?59:m;
  api.tri(...(wc?[move(a),move(b),move(c),Array.isArray(n[0])?n.map(turn):turn(n)]:[a,b,c,n]),color,material);
 }},{x:0,z:0,sinkX:25.22,sinkZ:-35.54});
}
export function drawParkToilet(api,{fixtures=true,platform=true}={}){
 const {box,cylinder}=api,{x,z,width:w,depth:d,front}=PARK_WC;
 if(platform)box(x,.03,-33.48,2.16,.035,1.46,[.42,.50,.50],7);
 box(x,.043,z,w,.042,d,WC_DARK,7);
 for(const dx of [-1,1]){
  box(x+dx*.666,1.144,front+.025,.068,2.27,.10,WC_DARK,6);
  box(x+dx*.704,1.144,front+.088,.015,2.27,.014,WC_AMBER,1.55);
 }
 box(x,2.414,front+.004,1.56,.236,.16,WC_DARK,6);
 box(x,2.524,front+.124,1.52,.025,.022,WC_AMBER,1.75);
 box(x,2.304,front+.119,1.43,.035,.039,[.89,.70,.43],1.4);
 // Un lettering WC moulé dans le panneau, lisible sans suivre une flèche.
 const glyphs=[['10001','10001','10101','10101','01010'],['01110','11000','10000','11000','01110']];
 for(let g=0;g<2;g++)for(let i=0;i<5;i++)for(let j=0;j<glyphs[g][i].length;j++)if(glyphs[g][i][j]==='1')
  box(x+(g===0?-.209:.031)+j*.040,2.419+(.080-i*.040),front+.129,.040,.040,.015,[.92,.94,.91],1.18);
 box(x+1.20,1.96,front+.003,.032,.52,.025,[.49,.69,.69],14);
 wcPlaque(api,x+1.20,1.55,front+.017);

 // Same molded Café fixtures. A rigid quarter-turn leaves room for the approach.
 if(fixtures)drawParkToiletFixtures(api);
}
// Interior capsule: occupancy is actual current-room positions, never a scheduled task.
export function createIndoorSanitaryDoor(layout){
 let phase=0,target=0,poses=null,entryPending=false,vacantClosePending=false;
 const front=1.32*layout.sz;
 const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
 const local=p=>!valid(p)?null:layout.turn===1?{u:p.z-layout.z,v:layout.x-p.x}:layout.turn===3?{u:layout.z-p.z,v:p.x-layout.x}:{u:p.x-layout.x,v:p.z-layout.z};
 const inRoom=p=>{const q=local(p);return !!(q&&Math.abs(q.u)<1.78*layout.sx&&q.v>-1.33*layout.sz&&q.v<=front+.045);};
 const threshold=p=>{const q=local(p);return !!(q&&Math.abs(q.u)<.84*layout.sx&&Math.abs(q.v-front)<.43);};
 const onDoor=p=>{const q=local(p);return !!(q&&Math.abs(q.u)<.85&&Math.abs(q.v-front)<1.04);};
 const opaque=()=>!poses||poses.some(inRoom);
 const clear=()=>poses&&!poses.some(threshold);
 const closeVacant=()=>{if(!clear()||opaque())return false;target=0;entryPending=false;vacantClosePending=false;return true;};
 const canToggle=p=>onDoor(p)&&Math.abs(phase-target)<.05&&(target===0?(inRoom(p)||!opaque()):inRoom(p)&&clear());
 return {inRoom,canToggle,get phase(){return phase;},get opening(){return target===1;},get opaque(){return opaque();},
  get collider(){return phase<.92?layout.closed:null;},
  publishPresence(actors){
   const was=poses?.some(inRoom)===true;
   poses=Array.isArray(actors)&&actors.every(valid)?actors.map(({x,z})=>({x,z})):null;
   if(poses&&target===1&&!was&&poses.some(inRoom))entryPending=true;
   if(poses&&!poses.some(inRoom))entryPending=false;
  },
  step(dt){
   if(vacantClosePending)closeVacant();
   if(target===1&&entryPending&&clear()){target=0;entryPending=false;}
   if(target===0&&phase>0&&!clear()){target=1;entryPending=!!poses?.some(inRoom);}
   const d=Number.isFinite(dt)?Math.max(0,Math.min(.12,dt))*1.70:0;phase+=Math.min(d,Math.max(-d,target-phase));return phase;
  },
  toggle(p){if(!canToggle(p))return false;target=1-target;entryPending=false;vacantClosePending=false;return true;},
  closeVacant,
  closeWhenVacant(){if(!closeVacant())vacantClosePending=true;},
  privateUse(p){return !!(poses&&inRoom(p)&&phase<=.04&&target===0&&nearWC(p,layout.use,.24)&&soleWcOccupant(poses,inRoom,p));}
 };
}
export function drawIndoorSanitaryCabin(api,layout,state){
 const point=([x,y,z])=>{
  const u=(x-PARK_WC.x)*layout.sx,v=(z-PARK_WC.z)*layout.sz;
  return layout.turn===1?[layout.x-v,y,layout.z+u]:layout.turn===3?[layout.x+v,y,layout.z-u]:[layout.x+u,y,layout.z+v];
 };
 const finish=layout.finish;
 const coat=(color,m)=>!finish?color:m===42||m===31?color.map((v,i)=>v*.48+finish.shell[i]*.52):m===14?color.map((v,i)=>v*.55+finish.trim[i]*.45):color;
 const body={box(x,y,z,w,h,d,color,m){
  const deck=finish&&y===.043&&h===.042;
  api.box(...point([x,y,z]),(layout.turn?d*layout.sz:w*layout.sx),h,(layout.turn?w*layout.sx:d*layout.sz),deck?finish.floor:coat(color,m),deck?finish.mat:m);},
  tri(a,b,c,n,color,m){
   const [u,y,v]=[n[0]/layout.sx,n[1],n[2]/layout.sz],q=Math.hypot(u,y,v)||1;
   const normal=layout.turn===1?[-v/q,y/q,u/q]:layout.turn===3?[v/q,y/q,-u/q]:[u/q,y/q,v/q];
   api.tri(point(a),point(b),point(c),normal,coat(color,m),m);
  }};
 drawParkToilet(body,{fixtures:false,platform:false});
 drawParkToiletShell(body,state.opaque);drawParkToiletDoor(body,state.phase,state.opaque);
}
export function createStreetSpaces({ onCue = () => false, management = false, parkToilet = false } = {}) {
  const spaces = STREET_SPACES;
  const computers=management?spaces.map(s=>({venueId:s.id,x:s.side*18.1,z:-34.4,w:.68,d:.48})):[];
  const colliders = freeze([...spaces.flatMap(furnitureFor),...STREET_BINS,...computers,...(parkToilet?WC_WALLS:[])]);
  const seats = freeze(spaces.flatMap(space => space.seats));
  const hotspots = freeze([...spaces.flatMap(hotspotsFor),...computers.map(c=>({id:c.venueId+'-management',
   venueId:c.venueId,kind:'management-terminal',label:'Ordinateur de gestion du jardin',x:c.x,z:c.z+1}))]);
  const nearby = (hotspot, context) => context?.isStreet === true && Number.isFinite(context.player?.x) && Number.isFinite(context.player?.z)
    && Math.hypot(context.player.x - hotspot.x, context.player.z - hotspot.z) <= 2.8;
  const response = (hotspot, text, extra = {}) => ({ ok: true, title: hotspot.label, text, choices: hotspot.choices.map(choice => ({ ...choice })), ...extra });
  function interact(id, choiceId, context) {
    const hotspot = hotspots.find(h => h.id === id && h.kind === 'observation');
    if (!hotspot || !nearby(hotspot, context)) return { ok: false, title: 'Jardin hors de portée', text: 'Entre dans le jardin et approche-toi du pupitre pour l’examiner.', choices: [] };
    if (choiceId === undefined || choiceId === null) return response(hotspot, hotspot.text);
    if (!hotspot.choices.some(choice => choice.id === choiceId)) return { ok: false, title: hotspot.label, text: 'Ce choix n’est pas proposé par le pupitre.', choices: hotspot.choices.map(choice => ({ ...choice })) };
    if (id === 'mist-regulator') {
      const texts = {
        roots: 'Le pupitre confirme le bon trajet : le trop-plein descend par capillarité vers les racines. La réserve et l’ombre limitent l’évaporation. Il s’agit d’eau pour les plantes, pas d’eau potable ; aucune provision n’est ajoutée à votre sac.',
        air: 'Ces membranes font déjà de l’ombre sans recevoir d’eau. Arroser leur surface exposerait les gouttes à l’évaporation ; le réseau prévu pour le trop-plein descend plutôt vers les racines.',
        store: 'Fermer un réservoir presque plein ne crée pas de place. Son trop-plein protège les membranes et conduit l’excédent vers les racines. Vous pouvez comparer les trois choix sans modifier le circuit.'
      };
      return response(hotspot, texts[choiceId], { correct: choiceId === 'roots' });
    }
    if (choiceId === 'explain') return response(hotspot, 'Imaginez de très fines peaux de tambour, montées sur des nervures recyclables. Elles filtrent les vibrations du vent. Le motif du pupitre est une courte démonstration sonore originale, pas un enregistrement des passants.');
    let cuePlayed = false;
    try { cuePlayed = typeof onCue === 'function' && onCue('garden') === true; } catch { /* Optional sound cannot block leaving a garden. */ }
    return response(hotspot, cuePlayed
      ? 'Un motif doux se détache puis s’éteint. Vous pouvez rester sur le banc pour regarder les membranes ; cette écoute ne change ni vos ressources ni votre progression.'
      : 'Le motif est prêt. Si vous souhaitez l’entendre, activez le son puis réessayez après un instant. Le jardin reste utilisable en silence.', { cuePlayed });
  }
  function isPositionSafe(x, z, radius = .32, ignoreColliderId = null) {
    if (![x, z, radius].every(Number.isFinite) || radius < 0 || radius > 1) return false;
    return !colliders.some(c => !(c.kind === 'seat' && c.id === ignoreColliderId)
      && Math.abs(x - c.x) < c.w / 2 + radius && Math.abs(z - c.z) < c.d / 2 + radius);
  }
  function draw(api,spaceId){
   drawStreetSpaces(api,spaceId);
   if(parkToilet&&(!spaceId||spaceId===PARK_WC.park))drawParkToilet(api);
   for(const c of computers.filter(x=>!spaceId||spaceId===x.venueId)){
    api.box(c.x,.53,c.z,c.w,1.06,c.d,palette.dark,9);
    api.box(c.x,1.24,c.z,.62,.36,.12,palette.stone,9);
    api.box(c.x,1.24,c.z+.069,.53,.28,.015,[.28,.83,.72],1.05);
   }
  }
  return { spaces, colliders, hotspots, seats, draw, interact, isPositionSafe };
}

export function auroraPublicGround(x,z,radius=.22){
 if(![x,z,radius].every(Number.isFinite)||radius<0||z< -105+radius||z>31.8-radius)return false;
 const abs=Math.abs(x);
 if(abs<=12.63-radius)return true;
 return abs<=28.52-radius&&z>=-40.48+radius&&z<=-23.52-radius;
}

export function auroraRainLevel(minute){
 if(!Number.isFinite(minute))return .40;
 const phase=((Math.floor(minute/70)%7)+7)%7;
 return [.38,.18,.05,0,.24,.58,.72][phase];
}

/** Ground haze is tied to the local game day, not a real-time particle effect. */
export function auroraMorningMist(minute){
 if(!Number.isFinite(minute)||minute<0)return 0;
 const day=Math.floor(minute/1440),at=minute%1440;
 const strength=[0,.67,.39,0,.76,0,.51][day%7];
 const ease=t=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x);};
 return strength*ease((at-290)/70)*(1-ease((at-382)/126));
}
