// Gameplay projection of the authored Café des Aurores scene.
// The frozen layout below is extracted from public/visite-cafe.html's scene.room.
// It contains no renderer, navigation owner, persistence or simulation mutation.
const freeze = value => {
 if (value && typeof value === 'object') {
  Object.values(value).forEach(freeze);
  Object.freeze(value);
 }
 return value;
};
export const CAFE_AURORES_LAYOUT = freeze({
 "width": 12,
 "depth": 14,
 "spawn": {
  "x": 0,
  "z": 4,
  "yaw": 0
 },
 "entrance": {
  "x": 0,
  "z": 6.845,
  "depth": 14,
  "width": 3.3,
  "height": 2.81
 },
 "wc": {
  "x": 5.18,
  "z": -3.49,
  "width": 1.26,
  "height": 2.31,
  "hingeX": 5.7749999999999995,
  "leafWidth": 1.185,
  "leafDepth": 0.052,
  "swing": 1.6336281798666925,
  "controls": [
   {
    "x": 5.18,
    "z": -2.85,
    "anchor": {
     "x": 4.633,
     "y": 1.11,
     "z": -3.3810000000000002
    }
   },
   {
    "x": 4.22,
    "z": -4.12,
    "anchor": {
     "x": 4.633,
     "y": 1.11,
     "z": -3.599
    }
   }
  ]
 },
 "colliders": [
  [
   -6.15,
   0,
   0.3,
   14.6
  ],
  [
   6.15,
   0,
   0.3,
   14.6
  ],
  [
   0,
   -7.15,
   12,
   0.3
  ],
  [
   -3.8499999999999996,
   7.15,
   4.3,
   0.3
  ],
  [
   3.8499999999999996,
   7.15,
   4.3,
   0.3
  ],
  [
   -4.2,
   3.72,
   1.6,
   1.6
  ],
  [
   -4.2,
   2.41,
   0.82,
   0.84
  ],
  [
   -4.2,
   5.03,
   0.82,
   0.84
  ],
  [
   -3.8,
   0.25,
   1.6,
   1.6
  ],
  [
   -3.8,
   -1.06,
   0.82,
   0.84
  ],
  [
   -3.8,
   1.56,
   0.82,
   0.84
  ],
  [
   4.2,
   3.72,
   1.6,
   1.6
  ],
  [
   4.2,
   2.41,
   0.82,
   0.84
  ],
  [
   4.2,
   5.03,
   0.82,
   0.84
  ],
  [
   3.8,
   0.25,
   1.6,
   1.6
  ],
  [
   3.8,
   -1.06,
   0.82,
   0.84
  ],
  [
   3.8,
   1.56,
   0.82,
   0.84
  ],
  [
   -4.04,
   -4.42,
   1.23,
   1.23
  ],
  [
   -4.04,
   -5.54,
   0.82,
   0.84
  ],
  [
   -4.04,
   -3.3,
   0.82,
   0.84
  ],
  [
   0,
   -1.46,
   4.38,
   1.08
  ],
  [
   -1.78,
   -3.08,
   0.82,
   2.64
  ],
  [
   1.78,
   -3.08,
   0.82,
   2.64
  ],
  [
   2.7870000000000004,
   -5.245,
   0.134,
   3.51
  ],
  [
   3.635,
   -3.49,
   1.8299999999999996,
   0.135
  ],
  [
   5.904999999999999,
   -3.49,
   0.1900000000000004,
   0.135
  ],
  [
   5.16,
   -4.8100000000000005,
   1.6799999999999997,
   0.16
  ],
  [
   4.9,
   -6.35,
   0.88,
   0.96
  ],
  [
   3.8000000000000003,
   -6.55,
   0.65,
   0.55
  ]
 ],
 "benches": [
  [
   -4.2,
   2.41
  ],
  [
   -4.2,
   5.03
  ],
  [
   -3.8,
   -1.06
  ],
  [
   -3.8,
   1.56
  ],
  [
   4.2,
   2.41
  ],
  [
   4.2,
   5.03
  ],
  [
   3.8,
   -1.06
  ],
  [
   3.8,
   1.56
  ],
  [
   -4.04,
   -5.54
  ],
  [
   -4.04,
   -3.3
  ]
 ]
});

const ROOM = CAFE_AURORES_LAYOUT;
const RADIUS = .33;
const WOOD = [.38, .25, .16], METAL = [.12, .19, .22];
const CLOTH = [.26, .38, .34], WALL = [.43, .34, .27];
const WHITE = [.79, .83, .79], LIGHT = [.32, .85, .74];
const TABLES = freeze([
 {x:-4.2,z:3.72,radius:.8,collider:5},
 {x:-3.8,z:.25,radius:.8,collider:8},
 {x:4.2,z:3.72,radius:.8,collider:11},
 {x:3.8,z:.25,radius:.8,collider:14},
 {x:-4.04,z:-4.42,radius:.615,collider:17},
]);
const overlap = (p,c,r=RADIUS) => Math.abs(p.x-c.x)<c.w/2+r-1e-8 && Math.abs(p.z-c.z)<c.d/2+r-1e-8;
const clear = (p,colliders,skip=-1) => Math.abs(p.x)<=ROOM.width/2-RADIUS && Math.abs(p.z)<=ROOM.depth/2-RADIUS &&
 !colliders.some((c,i)=>i!==skip&&overlap(p,c));
const segmentClear = (a,b,colliders,skip=-1) => {
 const steps=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.04));
 for(let i=0;i<=steps;i++)if(!clear({x:a.x+(b.x-a.x)*i/steps,z:a.z+(b.z-a.z)*i/steps},colliders,skip))return false;
 return true;
};

function seatStations(colliders){
 return ROOM.benches.map(([x,z],i)=>{
  const table=TABLES[Math.floor(i/2)],heading=z<table.z?0:Math.PI;
  const supportCollider=colliders.findIndex(c=>c.x===x&&c.z===z&&c.w===.82&&c.d===.84);
  const station={id:`cafe:${i}`,x,z,heading,pose:'sit-eat',kinds:['meal','social','leisure','errand'],
   supportCollider,seatHeight:.565,movable:false,tableAnchor:{x:table.x,y:.905,z:table.z},
   poses:{social:'sit-social',leisure:'sit-drink',errand:'sit-drink'},approach:[]};
  for(const reach of [.95,1.2,.72]){
   for(let n=0;n<16;n++){
    const angle=heading+Math.PI+n*Math.PI/8,p={x:x+Math.sin(angle)*reach,z:z+Math.cos(angle)*reach};
    if(clear(p,colliders)&&segmentClear(station,p,colliders,supportCollider))station.approach.push(p);
   }
   if(station.approach.length)break;
  }
  return station;
 });
}

function circulation(colliders,exit){
 const points=[];
 // Waiting visitors stay in public circulation, not behind the U or in the WC.
 for(let row=0;row<8;row++)for(let col=0;col<13;col++){
  const p={x:Number((-5.4+col*.9).toFixed(3)),z:Number((5.8-row*.9).toFixed(3))};
  if(Math.hypot(p.x-exit.x,p.z-exit.z)<1.2||!clear(p,colliders))continue;
  points.push({...p,heading:p.x<0?Math.PI/2:-Math.PI/2});
 }
 return points;
}

function tableConsequence(options){
 const s=options?.worldConsequences;
 return s&&typeof s==='object'&&!Array.isArray(s)&&Object.hasOwn(s,'tableMode')&&
  ['quiet','optional_story'].includes(s.tableMode)?s.tableMode:'unchanged';
}

/** Pure room contract. The host renders authoredScene and owns all dynamic doors. */
export function createCafeAuroresRoom(building,{floor=0,streetEntry=false,options={}}={}){
 if(!building?.id)throw new TypeError('A catalog building is required.');
 const colliders=ROOM.colliders.map(([x,z,w,d])=>({x,z,w,d}));
 const wcApproach={x:4.9,z:-5.46};
 const cafeWcSeat={id:'cafe-wc-seat',label:'Toilette du café',x:4.9,z:-6.23,yaw:Math.PI,eyeHeight:1.24,
  colliderId:27,approach:wcApproach,exit:wcApproach,sanitary:true};
 const spawn={...ROOM.spawn},exit={x:0,z:5};
 const title=building.venueNames?.cafe||'Café des aurores';
 const activityStations=seatStations(colliders);
 // The barista faces the left preparation wing. Its working point is far
 // enough behind the front lip for the existing walking solver to round the
 // back corner without grazing it. Oscar can return directly to the
 // machine without treating his previous washing position as equivalent.
 for(const [i,p] of [{x:-.5,z:-3.4,heading:-Math.PI/2},{x:.55,z:-2.65,heading:0}].entries())
  activityStations.push({id:`cafe:${10+i}`,...p,pose:'serve',...(i===0?{kinds:['work','food-wash','food-water-staff'],poses:{'food-wash':'cafe-wash','food-water-staff':'drink-water'}}:{kinds:['work','cafe-counter']}),workHeight:1.15,
   approach:[{x:p.x,z:p.z}]});
 activityStations.push({id:'cafe:water',x:3.8,z:-5.82,heading:Math.PI,pose:'drink-water',kinds:['food-water'],approach:[{x:3.8,z:-5.82}]});
 const publicCounter=(id,kind,label,x)=>({id,kind,label,x,z:-.4,interactionAnchor:{x,y:1.15,z:-1.06}});
 const hotspots=[
  streetEntry?{id:'exit',kind:'exit',label:'Sortir par la devanture',...exit}:
   {id:'exit',kind:'floor',label:floor===0?'Retour au hall':`Retour au palier ${floor}`,floor,
    selection:{type:floor===0?'lobby':'landing',floor},...exit},
  publicCounter('cafe','venue',title,0),
  publicCounter('food-register','activity','Payer au comptoir',-.8),
  publicCounter('cafe_meal','meal','Prendre un repas sur place',.8),
  {id:'cafe-toilet',kind:'toilet',label:'Utiliser les sanitaires',x:4.9,z:-5.46,
   interactionAnchor:{x:4.9,y:.7,z:-6.12}},
  {id:'cafe-water',kind:'water',networkTap:true,label:'Utiliser le lavabo',x:3.8,z:-5.82,
   interactionAnchor:{x:3.8,y:1.1,z:-6.55}},
  ...ROOM.wc.controls.map((p,i)=>({id:i?'cafe-wc-door-inside':'cafe-wc-door',kind:'cafe-door',
   label:'Ouvrir ou fermer la porte des toilettes',x:p.x,z:p.z,interactionAnchor:{...p.anchor},doorId:'cafe-wc'})),
 ];
 if(options?.managementTerminal===true)hotspots.push({id:'management-computer',kind:'management-terminal',
  label:'Ordinateur de gestion',x:-.85,z:-4.78,interactionAnchor:{x:-.85,y:1.46,z:-5.6}});
 const fixtures=[
  ...TABLES.map(t=>({kind:'cafe-table',x:t.x,z:t.z,width:t.radius*2,depth:t.radius*2,height:.905,collider:t.collider})),
  ...ROOM.colliders.slice(20,23).map(([x,z,w,d])=>({kind:'counter',x,z,width:w,depth:d,height:1.15})),
  {kind:'u-shaped-counter',x:0,z:-2.66,width:4.38,depth:3.48,height:1.15},
  {kind:'sanitary-pod',x:4.9,z:-6.35,width:.88,depth:.96,height:1.15},
  {kind:'hand-basin',x:3.8,z:-6.55,width:.65,depth:.55,height:1.3,services:['water']},
  {kind:'water-point',x:3.8,z:-6.55,width:.65,depth:.55,height:1.3},
 ];
 const signs=[{text:title,x:0,y:3.1,z:-6.84,yaw:0,width:3.8,kind:'identity'}];
 const mode=tableConsequence(options);
 if(mode!=='unchanged'){
  signs.push({id:'consequence-table',kind:'consequence',text:mode==='quiet'?'PLACE SILENCIEUSE':'TABLE DE TRACES · RÉCIT FACULTATIF · DROIT DE PASSER',
   x:-4.2,y:1.34,z:3.5,yaw:0,width:2.5});
  hotspots.push({id:'consequence-table',kind:'consequence',label:'Observer la table près de l’entrée',x:-2.85,z:3.72,
   interactionAnchor:{x:-4.2,y:1.1,z:3.72},description:mode==='quiet'?
    'La table de gauche près de l’entrée porte un repère de place silencieuse. On peut rester avec les autres sans se présenter ni raconter son histoire. Les sièges restent disponibles.':
    'Une ardoise photonique et sa cartouche de mémoire sont proposées sur la table de traces, à gauche près de l’entrée. Le repère indique « récit facultatif » et « droit de passer » : aucune histoire n’est exigée.'});
 }
 // Legacy campaign IDs and state stay intact; the host projects only their local anchors.
 const narrativeAnchors={
  arrival_map:{x:-2.3,z:5.9,interactionAnchor:{x:-2.3,y:1.4,z:6.48}},
  welcome_record:{x:1.8,z:4.7,interactionAnchor:{x:1.8,y:1.4,z:5.22}},
  shared_table:{x:-2.85,z:3.72,interactionAnchor:{x:-4.2,y:1.1,z:3.72}},
  nw_chime:{x:2.1,z:4.3},nw_pause:{x:-2.1,z:4.3},
 };
 const leadTerminals=['arrival_map','welcome_record'].map(key=>narrativeAnchors[key].interactionAnchor);
 function drawLead({box}){
  // Public mission terminals are part of the room, not invisible triggers.
  for(const [i,{x,z}] of leadTerminals.entries()){
   box(x,3.51,z,.31,.25,.20,METAL,9);
   box(x,3.35,z,.16,.065,.10,[.29,.83,.55],9,.7);
   for(const side of [-1,1]){
    box(x,1.4,z+side*.054,.64,.35,.018,[.13,.39,.29],.75);
    for(let j=0;j<3;j++)box(x+(i?.06:-.04),1.51-j*.095,z+side*.065,.4-j*.05,.025,.008,[.55,.97,.7],.9);
   }
  }
 }
 function drawOverlay({box,cylinder}){
  if(options?.managementTerminal===true){box(-.85,1.22,-5.67,.12,.38,.13,METAL,9);
   box(-.85,1.47,-5.67,.58,.34,.10,METAL,9);
   box(-.85,1.47,-5.608,.48,.25,.016,[.33,.85,.73],1.1);}

  if(mode==='quiet'){
   cylinder(-4.2,.93,3.5,.25,.04,METAL,9,8);
   for(const dx of [-.15,0,.15])box(-4.2+dx,1.07,3.5,.045,.24,.06,LIGHT,.4);
  }else if(mode==='optional_story'){
   box(-4.33,.955,3.51,.72,.08,.4,METAL,9);
   box(-4.33,1.0,3.51,.64,.012,.32,LIGHT,.46);
   box(-3.82,.968,3.48,.25,.1,.15,METAL,9);
  }
 }
 function drawFrontage({box}){
  // Collision is a continuous front wall outside the central door, but the
  // actual mesh has two full-height view openings with minimal mullions.
  const z=6.845;
  box(0,3.25,z,12,.85,.25,WALL,7);
  for(const side of [-1,1]){
   box(side*3.85,.20,z,4.3,.40,.23,METAL,9);
   for(const x of [1.70,4.12,5.92])box(side*x,1.70,z,.12,2.96,.20,METAL,9);
   box(side*3.85,2.86,z,4.3,.06,.16,LIGHT,.65);
  }
 }
 function draw({box,cylinder},includeFrontage=true){
  if(typeof box!=='function'||typeof cylinder!=='function')throw new TypeError('Missing café geometry primitive.');
  // A deliberately small fallback, in the exact authored footprints. The host
  // replaces it with the baked mesh when ready; it never overlays the old café.
  box(0,-.13,0,12.4,.26,14.4,WOOD,5);
  for(const [x,z,w,d]of ROOM.colliders.slice(0,3))box(x,1.825,z,w,3.65,d,WALL,7);
  if(includeFrontage)drawFrontage({box});
  box(0,3.72,0,12.4,.14,14.4,WALL,7);
  for(const t of TABLES){
   cylinder(t.x,.855,t.z,t.radius,.1,METAL,9,8);
   cylinder(t.x,.42,t.z,.07,.84,METAL,9,8);
   cylinder(t.x,.06,t.z,.36,.1,METAL,9,8);
  }
  for(const s of activityStations.filter(s=>s.seatHeight)){
   box(s.x,.49,s.z,.78,.15,.76,CLOTH,6);
   box(s.x,.92,s.z-Math.cos(s.heading)*.32,.77,.68,.1,WOOD,5);
   for(const dx of [-.27,.27])for(const dz of [-.25,.25])box(s.x+dx,.23,s.z+dz,.05,.46,.05,METAL,9);
  }
  for(const [x,z,w,d]of ROOM.colliders.slice(20,23)){
   box(x,.54,z,w,1.08,d,WOOD,5);
   box(x,1.105,z,w,.09,d,METAL,9);
  }
  // WC partitions stay solid; its moving leaf is drawn/blocked by the host.
  for(const [x,z,w,d]of ROOM.colliders.slice(23,26))box(x,1.325,z,w,2.65,d,WALL,7);
  {const [x,z,w,d]=ROOM.colliders[26];box(x,.9,z,w,1.8,d,WALL,7);}
  box(4.9,.31,-6.35,.66,.62,.86,WHITE,8);
  box(4.9,.77,-6.68,.75,.8,.18,WHITE,8);
  cylinder(4.9,.625,-6.18,.34,.06,METAL,9,8);
  box(3.8,.4,-6.55,.25,.8,.31,METAL,9);
  box(3.8,.86,-6.55,.65,.12,.55,WHITE,8);
  box(3.8,1.1,-6.72,.045,.42,.045,METAL,9);
  box(3.8,1.29,-6.61,.045,.045,.25,METAL,9);
 }
 return {id:`${building.id}:venue:cafe`,buildingId:building.id,type:'venue',venueId:'cafe',floor,title,
  ...(streetEntry?{streetEntry:true}:{}),authoredScene:'cafe-aurores',authoredRoom:ROOM,
  entrance:ROOM.entrance,wc:ROOM.wc,cafeWcSeat,width:ROOM.width,depth:ROOM.depth,spawn,exit,
  identity:{label:title,kind:'coffeehouse',ceilingHeight:3.65,floorFinish:'wood',areas:[
   {id:'bar',label:'Comptoir en U',x:0,z:-2.66,width:4.38,depth:3.48},
   {id:'tables',label:'Tables près de l’entrée',x:0,z:3.72,width:10,depth:4.6},
   {id:'alcove',label:'Table de l’alcôve',x:-4.04,z:-4.42,width:2.8,depth:4},
   {id:'wc',label:'Sanitaires',x:4.36,z:-5.245,width:3.28,depth:3.51},
  ]},colliders,hotspots,activityStations,fixtures,signs,modelProps:[],narrativeAnchors,
  circulationPositions:circulation(colliders,exit),cafeChairPolicy:'fixed-authored',draw,drawLead,drawOverlay,drawFrontage};
}
