import {CAFE_TOILET_SIZE,drawStandardToilet,drawStandardBasin} from './sanitary-fixtures.js';
// Pure, deterministic room geometry. No network, DOM, simulation mutation or save changes.
import {createCafeAuroresRoom} from './cafe-aurores-room.mjs';
const TAU=Math.PI*2;
const mod=(n,d)=>((n%d)+d)%d;
const hash=value=>{let h=2166136261;for(const c of String(value)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const indexOf=n=>Number.isInteger(n?.profile?.index)&&n.profile.index>=0?n.profile.index:hash(n?.id||'resident')%50;
const tint=(a,k)=>a.map(v=>Math.min(1,Math.max(0,v*k)));
const PALETTES=[
 {accent:[.16,.9,.91],second:[.94,.49,.23],wall:[.38,.46,.47],cloth:[.22,.43,.45]},
 {accent:[1,.31,.58],second:[.39,.72,1],wall:[.47,.40,.45],cloth:[.48,.27,.37]},
 {accent:[.95,.69,.3],second:[.24,.85,.7],wall:[.49,.45,.37],cloth:[.45,.37,.25]},
 {accent:[.48,.62,1],second:[.98,.48,.28],wall:[.38,.43,.52],cloth:[.31,.38,.53]},
 {accent:[.34,.87,.48],second:[.94,.69,.31],wall:[.39,.48,.43],cloth:[.27,.45,.34]},
 {accent:[.75,.45,.94],second:[.29,.88,.89],wall:[.46,.40,.49],cloth:[.43,.31,.52]}
];
// The activity overlay and the authored appliance share a single anchor.
const CANTINE_BOWL_COUNTER=Object.freeze({x:-4.45,z:-3.34,y:1.04});
export const CANTINE_COOK_PLATE=Object.freeze({x:4.98,z:-4.86,y:1.02});
export function drawCantinePlateHeat({box,cylinder},active,{reducedMotion=false,t=0}={}){
 if(active!==true)return false;
 const {x,y,z}=CANTINE_COOK_PLATE;
 cylinder(x,y+.018,z,.174,.014,[.58,.24,.12],1.15,12);
 cylinder(x,y+.059,z,.131,.067,[.32,.37,.38],4,12);
 cylinder(x+.015,y+.096,z,.103,.018,[.75,.48,.25],0,10);
 box(x,y-.049,z+.184,.079,.016,.015,[1,.52,.22],1.45);
 if(!reducedMotion){
  const now=Number.isFinite(t)?t:0;
  for(let i=0;i<3;i++){
   const a=((now*.7+i*.347)%1+1)%1;
   cylinder(x+Math.sin(a*4+i)*(.028+.045*a),y+.115+.16*a,z+Math.cos(a*3+i)*.05,.012+.008*a,.020,[.55+.13*(1-a),.66,.67],.04,5);
  }
 }
 return true;
}
const FLOOR_THEMES=['Salon de lecture','Jardin intérieur','Atelier de voisinage','Salon de musique','Espace de repos','Galerie des habitants'];
const floorCountFor=b=>Math.max(3,Math.min(24,Math.floor((Number.isFinite(b?.h)?b.h:24)/3.8)));
const floorFor=(b,type,id)=>type==='lobby'?0:b.roomFloors?.[type==='venue'?'venues':'apartments']?.[id]??(type==='venue'?1:Math.min(4,b.floorCount||floorCountFor(b)));
const PHOTON=[.24,.84,.92],FRAME=[.12,.19,.24];
const METAL=[.23,.3,.34],DARK=[.065,.105,.14],WOOD=[.48,.32,.19],WHITE=[.8,.83,.78],WARM=[1,.79,.49],COOL=[.55,.82,.95];
const VENUE_NAMES={atelier:'Ateliers des Lucioles',jardin:'Serre des racines',gare:'Centre d’approvisionnement',cafe:'Café des aurores',bar:'Le Virage · Bar du quartier',archives:'Archives des voix',place:'Maison des possibles',observatoire:'Observatoire des étoiles',marche:'Marché circulaire',fabrique:'Fabrique partagée',galerie:'Galerie des reflets',seuil:'Chambre du seuil',cantine:'Cantine des voisins',boulangerie:'Boulangerie des matins',sport:'Salle des mouvements',cinema:'Cinéma des lucarnes',musique:'Studio des échos',jeux:'Arcade des possibles',bibliotheque:'Mnémothèque des voix',laverie:'Laverie des nuages',hopital:'Hôpital des aurores',belvedere:'Belvédère des vents',epicerie:'Épicerie des saisons',ecole:'École des horizons',police:'Poste de quartier',electronique:'Électronique des étincelles',vetements:'Vestiaire des couleurs',consigne:'Consigne circulaire',pawnshop:'Comptoir des trouvailles'};

// Public rooms use their own architecture, not a recolored residential corridor.
const VENUE_ARCHITECTURE={
 hopital:{kind:'clinic',width:18,depth:22,ceiling:3.45,finish:'resin',wall:[.73,.82,.8],floor:[.54,.65,.64],areas:[['waiting','Salle d’attente',5.8,.1,4,4],['reception','Accueil médical',5.8,4.8,4,3],['care','Deux salles de soins',-6.3,-2.1,5.4,13],['supplies','Matériel de soins',5.8,-6.7,4,5]]},
 epicerie:{kind:'grocer',ceiling:3.7,finish:'tile',wall:[.69,.66,.53],floor:[.48,.49,.41],areas:[['produce','Fruits et légumes',5.8,4.8,4,3],['checkout','Caisse et paniers',-5.8,5,4,3],['pantry','Épicerie sèche',-5.8,-3.7,4,9],['cold','Produits frais',5.8,-7.9,4,3]]},
 ecole:{kind:'classroom',ceiling:3.7,finish:'linoleum',wall:[.71,.72,.6],floor:[.45,.53,.46],areas:[['teaching','Tableau et démonstrations',0,-8.1,12,3],['desks','Tables d’étude',-5.8,1.8,4,11],['discovery','Sciences et découvertes',5.8,-3.7,4,4],['reading','Lecture et rangements',5.8,5.4,4,4]]},
 cafe:{kind:'coffeehouse',width:12,depth:14,ceiling:3.65,finish:'wood',wall:[.43,.34,.27],floor:[.38,.27,.18],areas:[['bar','Comptoir en L',-3.1,-5.1,5.2,2.9],['tables','Tables du café',-3.8,1.3,2.9,7.4],['banquette','Tables côté fenêtre',3.8,1.3,2.9,7.4],['pastry','Pâtisseries et infusion',-1.2,-5.3,1.5,1.4]]},
 bar:{kind:'listeningbar',ceiling:4.15,finish:'wood',areas:[['counter','Comptoir des infusions',-4.5,-5.9,6.4,3.4],['lounge','Salon du Virage',4.2,2.8,5.5,6.8],['sets','Coin d’écoute',4.9,-5.8,4,3.4]]},
 cantine:{kind:'dininghall',ceiling:3.9,finish:'tile',wall:[.65,.66,.55],floor:[.4,.47,.43],areas:[['shared','Grandes tables',0,3.5,15,6],['serving','Ligne de service',-5.8,-5.8,4,3],['kitchen','Cuisine ouverte',5.8,-6.7,4,5]]},
 bibliotheque:{kind:'mnemonotheque',width:14,depth:22,ceiling:4.3,finish:'resin',wall:[.29,.38,.43],floor:[.19,.27,.3],areas:[['stacks','Alcôves de mémoire',-4.8,-2.4,4.1,15],['reading','Bancs de projection',4.8,5.2,4,5],['archive','Cadres prismatiques',5.2,-2.2,2.8,4],['reference','Fragments de référence',4.8,-8.9,3.5,2]]},
 atelier:{kind:'repairshop',width:18,depth:16,ceiling:6,finish:'concrete',wall:[.37,.41,.41],floor:[.32,.34,.33],areas:[['repair','Réparation de lampes',-5.8,-2.1,4,3],['assembly','Assemblage',5.8,-2.3,4,3],['design','Dessin et préparation',0,3.8,16,4],['tools','Outils et pièces',0,-7.1,16,1.6]]},
 jardin:{kind:'greenhouse',ceiling:5.3,finish:'tile',areas:[['growing','Bacs de culture',-5.8,0,4,16],['nursery','Plants et semences',5.8,0,4,16]]},
 gare:{kind:'station',ceiling:5.3,finish:'concrete'},archives:{kind:'archive',ceiling:4.5,finish:'wood'},place:{kind:'community',ceiling:4.5,finish:'wood'},observatoire:{kind:'observatory',ceiling:5.3,finish:'concrete'},marche:{kind:'market',ceiling:5.3,finish:'tile'},fabrique:{kind:'fabrication',ceiling:4.8,finish:'concrete'},galerie:{kind:'gallery',ceiling:4.6,finish:'concrete'},seuil:{kind:'threshold',ceiling:5.3,finish:'concrete'},boulangerie:{kind:'bakery',ceiling:4.4,finish:'tile'},sport:{kind:'gym',ceiling:4.8,finish:'linoleum'},cinema:{kind:'cinema',ceiling:5.3,finish:'carpet'},musique:{kind:'studio',ceiling:4.4,finish:'wood'},jeux:{kind:'arcade',ceiling:4.6,finish:'carpet'},laverie:{kind:'laundry',ceiling:4.2,finish:'tile'},belvedere:{kind:'lookout',ceiling:5.3,finish:'wood'},police:{kind:'neighborhood-office',ceiling:4.2,finish:'linoleum'},electronique:{kind:'electronics',ceiling:4.3,finish:'concrete'},vetements:{kind:'clothing',ceiling:4.4,finish:'wood'},consigne:{kind:'recycling',ceiling:4.4,finish:'concrete'},pawnshop:{kind:'secondhand',ceiling:4.5,finish:'wood'}
};

/** apartmentIds are resident IDs; both lookup objects map IDs to stable building IDs. */
export function buildInteriorCatalog(buildings=[],residents=[],places={}, {streetFrontages=false,avenueHousing=false}={}){
 const venueBuilding={},homeBuilding={};
 const result=buildings.map((b,i)=>{const central=Math.abs(b.x)<.01&&b.z<-105,side=Math.sign(b.x)||1;
  return {...b,id:`building-${i}`,label:central?'Tour de l’Horizon':`Résidence ${String(i+1).padStart(2,'0')}`,door:{x:central?0:b.x-side*(b.w/2+.65),z:central?-103.1:b.z,yaw:central?0:side*Math.PI/2},venueIds:[],apartmentIds:[],venueNames:{},floorCount:floorCountFor(b),roomFloors:{lobby:0,venues:{},apartments:{}}};
 });
 // Shops live on the avenue frontage, never in a rear skyline block.
 const front=result.filter(b=>Math.abs(b.x)>0&&Math.abs(b.x)<25);
 const candidates=front.length?front:result;
 for(const [id,p] of Object.entries(places)){
  if(!candidates.length)break;
  const sameSide=candidates.filter(b=>Math.sign(b.x)===Math.sign(p.x));
  const pool=sameSide.length?sameSide:candidates;
  const b=pool.reduce((best,b)=>Math.hypot(b.door.x-p.x,b.door.z-p.z)<Math.hypot(best.door.x-p.x,best.door.z-p.z)?b:best);
  b.venueIds.push(id);b.venueNames[id]=id==='place'?VENUE_NAMES.place:p.name||VENUE_NAMES[id]||id;venueBuilding[id]=b.id;
 }
 const central=result.find(b=>Math.abs(b.x)<.01&&b.z<-105);
 if(central&&!venueBuilding.seuil){central.venueIds.push('seuil');central.venueNames.seuil=VENUE_NAMES.seuil;venueBuilding.seuil=central.id;}
 // Sorting makes ownership independent of caller array order. The first 43 homes
 // occupy all 43 buildings; the remaining homes share those buildings naturally.
 const ordered=[...residents].sort((a,b)=>indexOf(a)-indexOf(b)||String(a.id).localeCompare(String(b.id)));
 for(const [i,n] of ordered.entries())if(result.length&&typeof n.id==='string'){
  const b=result[i%result.length];b.apartmentIds.push(n.id);homeBuilding[n.id]=b.id;
 }
 // Identity-based floor assignment survives additions, input reordering and old saves.
 for(const b of result){
  const commercialTop=Math.min(3,b.floorCount-1),homeStart=Math.min(4,b.floorCount);
  for(const id of b.venueIds)b.roomFloors.venues[id]=1+hash(`venue:${id}`)%commercialTop;
  for(const id of b.apartmentIds)b.roomFloors.apartments[id]=homeStart+hash(`home:${id}`)%(b.floorCount-homeStart+1);
 }
 if(streetFrontages)assignStreetAddresses(result);
 const homeRelocations={},frontHousingBlock={};
 if(avenueHousing&&streetFrontages&&front.length){
  for(const block of result){
   if(Math.abs(block.x)<25)continue;
   const side=front.filter(b=>Math.sign(b.x)===Math.sign(block.x));
   const hosts=side.length?side:front;
   const host=hosts.reduce((best,b)=>Math.abs(b.z-block.z)<Math.abs(best.z-block.z)?b:best);
   frontHousingBlock[block.id]=host.id;
   block.decorOnly=true;
   // Keep the same room identity and layout, so a saved bag on the floor
   // or a prop inside the apartment does not get left at the old address.
   for(const id of block.apartmentIds){
    const floor=nearestAvenueHomeFloor(host,block.roomFloors.apartments[id]);
    host.apartmentIds.push(id);host.roomFloors.apartments[id]=floor;
    const used=new Set(Object.values(host.doorNumbers.apartments));let door=floor*100+1;
    while(used.has(door))door++;
    host.doorNumbers.apartments[id]=door;rememberHomeSceneOrigin(host,id,block.id);
    homeRelocations[id]=block.id;homeBuilding[id]=host.id;
   }
   block.apartmentIds=[];block.roomFloors.apartments={};block.doorNumbers.apartments={};
  }
  for(const b of front){b.avenueStairs=true;b.avenueDock=true;}
 }
 return {buildings:result,venueBuilding,homeBuilding,...(avenueHousing?{homeRelocations,frontHousingBlock}:{})};
}

export function nearestAvenueHomeFloor(building,preferred){
 return Math.max(2,Math.min(building.floorCount,preferred));
}
export function rememberHomeSceneOrigin(building,id,origin){
 building.homeSceneOrigins??={};building.homeSceneOrigins[id]=origin;
}
// Building identifiers and public/private ownership are unchanged by streetscape revisions.
const UPPER_VENUES=new Set(['observatoire','belvedere','seuil','archives','club_resonance','atelier_reversible','serre_semences']);
function assignStreetAddresses(buildings){
 const groups=new Map();
 for(const b of buildings){
  const x=Math.abs(b.x),western=b.x<0,street=x<25?'avenue des Aurores':x<50?(western?'rue des Prismes':'rue des Lucioles'):(western?'rue des Échos':'rue des Verrières');
  const key=street+':'+western;if(!groups.has(key))groups.set(key,[]);groups.get(key).push({b,street,western});
 }
 for(const street of groups.values())street.sort((a,b)=>b.b.z-a.b.z||a.b.x-b.b.x).forEach(({b,street,western},i)=>{
  const number=100+(western?1:0)+i*2;b.address={number,street,label:number+', '+street};
  b.streetVenueIds=b.venueIds.filter(id=>!UPPER_VENUES.has(id)&&Math.abs(b.x)>0&&Math.abs(b.x)<25);
  for(const id of b.streetVenueIds)b.roomFloors.venues[id]=0;
  b.doorNumbers={apartments:{},venues:{}};
  for(const [key,ids] of [['apartments',b.apartmentIds],['venues',b.venueIds]]){
   const units={};for(const id of [...ids].sort()){
    const floor=b.roomFloors[key][id];units[floor]=(units[floor]||0)+1;
    b.doorNumbers[key][id]=(floor===0?99:floor===1?110:floor*100)+units[floor];
   }
  }
 });
}
export function streetDoorFor(building,venueId){return building?.storefronts?.find(f=>f.venueId===venueId)?.door||building?.door;}
// Street-side destination for a work trip. Arrival still belongs to the
// physical entrance and its independent reservation/threshold crossing.
export function venueWorkApproach(building,venueId,canStand){
 const door=streetDoorFor(building,venueId);
 if(!door||!Number.isFinite(door.yaw)||typeof canStand!=='function')return null;
 for(const depth of [1.8,1.5,1.2,.9,.6]){
  const p={x:door.x-Math.sin(door.yaw)*depth,z:door.z+Math.cos(door.yaw)*depth};
  if(canStand(p.x,p.z,.31))return p;
 }
 return null;
}

// Resolve the door actually aimed at before scoring it against neighbouring
// halls. A shared facade has one plane, but several independent entrances.
export function selectStreetEntrance(entries,player,{frontages=true,maxDistance=3.3}={}){
 const dx=Math.sin(player.yaw),dz=-Math.cos(player.yaw);
 let best;
 for(const e of entries){
  const {door}=e,ox=door.x-player.x,oz=door.z-player.z,d=Math.hypot(ox,oz);
  if(d>=maxDistance)continue;
  if(!frontages){if(!best||d<best.d)best={...e,d};continue;}
  const nx=Math.sin(door.yaw),nz=-Math.cos(door.yaw);
  const facing=nx*dx+nz*dz,depth=ox*nx+oz*nz;
  if(facing<=.45||depth<-.12)continue;
  const width=e.shop?.width??e.b.storefronts?.[0]?.hallWidth??2.05;
  const miss=Math.abs((dx*depth/facing-ox)*(-nz)+(dz*depth/facing-oz)*nx);
  if(miss>Math.min(width*.42,1.1))continue;
  const score=miss+Math.max(0,depth)*.025;
  if(!best||score<best.score)best={...e,d,score};
 }
 return best;
}
function buildStorefronts(b){
 const ids=b.streetVenueIds;if(!ids?.length)return [];
 const d=b.door,nx=-Math.sin(d.yaw),nz=Math.cos(d.yaw),tx=nz,tz=-nx,span=(Math.abs(nx)>.5?b.d:b.w)-.85,total=ids.length+1,unit=span/total;
 // Keep the main lobby centered for existing routes and NPC residential access.
 const slots=Array.from({length:total},(_,i)=>(i-(total-1)/2)*unit);
 const hallOffset=slots.splice(Math.floor((total-1)/2),1)[0];
 b.door={...d,x:d.x+tx*hallOffset,z:d.z+tz*hallOffset};
 const hallWidth=unit*.84;
 return ids.map((id,i)=>{
  const offset=slots[i],width=unit*.95;
  return {venueId:id,door:{x:d.x+tx*offset,z:d.z+tz*offset,yaw:d.yaw},width,hallWidth,label:b.venueNames[id],unit:b.doorNumbers.venues[id]};
 });
}

/** Every numbered level is a real, walkable landing, including the top floor. */
export function getBuildingFloors(building,residents=[]){
 if(!building?.id)return [];
 const count=building.floorCount||floorCountFor(building),names=new Map(residents.map(n=>[n.id,n.name]));
 const floors=Array.from({length:count+1},(_,floor)=>({floor,label:floor===0?'RDC · Hall':'',rooms:[]}));
 floors[0].rooms.push({type:'lobby',floor:0,label:'Hall et sortie vers la rue'});
 if(building.storefronts?.length)floors[0].label='RDC · Hall et commerces sur rue';
 for(const venueId of building.venueIds||[]){const floor=floorFor(building,'venue',venueId);floors[floor].rooms.push({type:'venue',venueId,floor,label:building.venueNames?.[venueId]||VENUE_NAMES[venueId]||venueId,...(building.doorNumbers?{doorNumber:building.doorNumbers.venues[venueId]}:{})});}
 for(const residentId of building.apartmentIds||[]){const floor=floorFor(building,'apartment',residentId);floors[floor].rooms.push({type:'apartment',residentId,floor,label:building.playerHomes?.[residentId]?.label||`Appartement de ${names.get(residentId)||residentId}`,...(building.doorNumbers?{doorNumber:building.doorNumbers.apartments[residentId]}:{})});}
 for(const entry of floors.slice(1)){
  const publicRooms=entry.rooms.filter(r=>r.type==='venue'),homes=entry.rooms.filter(r=>r.type==='apartment');
  const uses=publicRooms.map(r=>r.label);
  if(homes.length)uses.push(homes.length===1?'Logement privé':'Logements privés');
  if(!uses.length)uses.push(`Palier commun · ${FLOOR_THEMES[(hash(building.id)+entry.floor)%FLOOR_THEMES.length]}`);
  entry.label=`Étage ${entry.floor}${entry.floor===count?' (dernier)':''} · ${uses.join(' / ')}`;
 }
 return floors;
}

/** A visual location only. Never write this back into life.residents or saves. */
export function residentInterior(n,catalog){
 if(!n||!catalog||n.walking||n.route?.length)return null;
 if(n.held){
  const held=n.heldInterior;
  return held&&catalog.buildings.some(b=>b.id===held.buildingId)?{...held}:null;
 }
 const plan=n.plan;
 if(!plan||plan.expansionSite)return null;
 if(plan.kind==='rest'||plan.place==='home'){
  const buildingId=catalog.homeBuilding[n.id];return buildingId?{buildingId,type:'apartment',residentId:n.id}:null;
 }
 if(plan.outdoor===true&&['meal','errand','leisure','social'].includes(plan.kind))return null;
 // These are outdoor public spaces, even though their community rooms are visitable.
 if((plan.place==='place'||plan.place==='jardin')&&plan.serviceInterior!==true)return null;
 if(!['work','meal','errand','leisure','social'].includes(plan.kind)&&!(plan.kind==='hygiene'&&plan.publicToilet===true&&plan.serviceInterior===true))return null;
 const buildingId=catalog.venueBuilding[plan.place];
 return buildingId?{buildingId,type:'venue',venueId:plan.place}:null;
}

/** Legacy 52 positions, or the bounded circulation points of an authored envelope. */
export function interiorResidentPosition(n,room){
 if(room?.circulationPositions?.length){const p=room.circulationPositions[mod(indexOf(n),room.circulationPositions.length)];return {...p};}
 const slot=mod(indexOf(n),52),column=Math.floor(slot/13),x=[-2.05,2.05,-2.95,2.95][column],z=5.8-(slot%13)*.95;
 return {x,z,heading:x<0?Math.PI/2:-Math.PI/2};
}

const intersects=(p,c,r=.31)=>Math.abs(p.x-c.x)<c.w/2+r&&Math.abs(p.z-c.z)<c.d/2+r;
// Pick a real, shared standing area away from the doorway, without moving furniture.
function friendChatStations(venueId,{width,depth,spawn,exit,colliders},kind='friend-chat'){
 const offers=[[2.9,3.85],[-2.9,3.85],[2.9,-3.85],[-2.9,-3.85],[1.5,2.5],[-1.5,2.5]];
 for(const x of [3.75,-3.75,3,-3,2.25,-2.25,1.5,-1.5,4.5,-4.5,5.25,-5.25])
  for(let z=-6;z<=6;z+=.25)offers.push([x,z]);
 const clear=(x,z)=>Math.abs(x)<width/2-.45&&Math.abs(z)<depth/2-.45&&
  Math.hypot(x-exit.x,z-exit.z)>1.65&&Math.hypot(x-spawn.x,z-spawn.z)>1.65&&
  !colliders.some(c=>intersects({x,z},c,.34));
 const spot=offers.flatMap(([x,z])=>[[x,z,0,1],[x,z,1,0]])
  .find(([x,z,dx,dz])=>[-.60,-.4,-.2,0,.2,.4,.60].every(d=>clear(x+dx*d,z+dz*d)));
 if(!spot)return [];
 const [x,z,dx,dz]=spot,angle=Math.atan2(dx,dz);
 return [-.60,.60].map((d,i)=>{
  const point={x:x+dx*d,z:z+dz*d};
  return {id:venueId+':'+kind+'-'+i,...point,heading:angle+i*Math.PI,pose:'idle',kinds:[kind],approach:[point]};
 });
}
// A planned outing has a small shared place to stand, without blocking a
// work station, doorway or the room's existing fixed friendship meeting.
function outingChatStations(venueId,room){
 const occupied=(room.activityStations||[]).map(s=>({x:s.x,z:s.z,w:1.02,d:1.02}));
 return friendChatStations(venueId,{...room,colliders:[...room.colliders,...occupied]},'outing-chat');
}
export const stationClear=(room,s)=>!room.colliders.some((c,i)=>i!==s.supportCollider&&intersects(s,c));

/** Furnishing-based, capacity-one visual assignments. Input residents and saves never change.
 * A seated station overlaps ONLY its own seat collider, which stays solid for the player.
 * Overflow residents wait in the free circulation area, never in another occupied seat.
 */
// Exact authored home interests, not arbitrary words from chat, and only
// when the real resident is actually in their own apartment.
const HOME_READING=Object.freeze({
 ada:'Explore les versions hésitantes de vieux discours',
 finn:'Parcourt un herbier volumétrique de plantes oubliées',
 lucas:'Relit des descriptions de voix sans les copier',
 remy:'Lit les annotations de projets abandonnés',
 uma:'Lit un argument avec lequel elle est en désaccord',
});
const HOME_DRAWING=Object.freeze({
 orion:'Dessine des animaux sur des cartes périmées',
 nami:'Dessine le parcours d’une goutte d’eau',
 selene:'Dessine des constellations imaginaires',
 hana:'Dessine un insecte peu remarqué',
 emma:'Dessine les motifs d’une feuille abîmée',
 freya:'Dessine une plante qui pousse dans un lieu difficile',
});
function indoorActivityKind(n,room){
 const p=n.plan;
 if(p?.kind==='social'&&p.place===room.venueId&&p.outingId)return 'outing-chat';
 if(p?.kind==='social'&&p.place===room.venueId&&p.calendarVenue===room.venueId&&p.meetingId)return 'friend-chat';
 if(p?.kind==='social'&&p.place===room.venueId&&(['jade:nova','oscar:tao','ada:freya'].includes(p.meetingId)||room.venueId==='epicerie'&&p.meetingId==='axel:orion'||room.venueId==='observatoire'&&p.meetingId==='lyra:selene'))return 'friend-chat';
 if(room.venueId==='observatoire'&&p?.place==='observatoire'&&p.kind==='leisure'&&
   (['clouds','stars','lights'].includes(p.opticalVisit)||p.label==='Observe le front de nuages'))return 'cloud-lookout';
 if(room.venueId==='belvedere'&&p?.place==='belvedere'&&p.kind==='leisure')return 'belvedere-lookout';
 if(room.venueId==='archives'&&p?.place==='archives'&&p.kind==='leisure'&&p.label==='Regarde des archives d’images')return 'archive-viewing';
 if(room.venueId==='fabrique'&&p?.place==='fabrique'&&p.kind==='errand'&&p.directorTag==='materials'&&p.serviceInterior===true)return 'material-depot';
 if(room.venueId==='electronique'&&p?.place==='electronique'&&p.kind==='errand'&&p.label==='Choisit des pièces pour réparer un appareil')return 'electronics-display';
 if(room.venueId==='police'&&p?.place==='police'&&p.kind==='errand'&&p.label==='Passe au bureau des objets retrouvés du quartier')return n.policeBenchVisit?'police-bench':'police-guide';
 if(room.venueId==='laverie'&&p?.place==='laverie'&&p.kind==='errand')return n.laundryBenchVisit?'laundry-bench':'errand';
 if(p?.waterDuty&&p.place==='home'&&room.type==='apartment'&&room.residentId===n.id)return 'home-water';
 if(p?.waterDuty&&p.place===room.venueId)return p.kind==='work'&&room.venueId==='cafe'?'food-water-staff':'food-water';
 if(p?.kind==='work'&&p.place===room.venueId&&['collect','deliver','cook','wash','stock','stock-bowl','cargo-build','cargo-test','cart-return','locker','flour','flour-receive','flour-order','moulin','soup','soil','soil-receive'].includes(p.foodDuty))return 'food-'+p.foodDuty;
 if(n.id==='oscar'&&p?.kind==='work'&&p.place==='cafe'&&room.venueId==='cafe')return 'cafe-counter';
 if(room.type!=='apartment'||room.residentId!==n.id||p?.place!=='home'||p.kind!=='leisure')return p?.kind||'idle';
 if(p.audiobookStep==='note'&&p.homeTask==='project')return 'project';
 if(p.homeTask==='personal'||p.stage==='personal-home'){
  if(Object.hasOwn(HOME_READING,n.id)&&p.label===HOME_READING[n.id])return 'home-reading';
  if(Object.hasOwn(HOME_DRAWING,n.id)&&p.label===HOME_DRAWING[n.id])return 'home-drawing';
  return 'personal';
 }
 // Opt-in for a later verified equipment/runtime source. « TV » is not a
 // synonym for an ordinary personal break; fallback to the lounge if absent.
 if(p.homeTask==='television'&&room.activityStations?.some(s=>s.kinds.includes('home-screen')))return 'home-screen';
 return p.homeTask==='television'?'personal':p.homeTask||p.kind;
}

export function layoutInteriorResidents(residents=[],room){
 if(!room)return residents.map(n=>({...n,...interiorResidentPosition(n),walking:false,interior:true}));
 const stations=(room.activityStations||[]).filter(s=>stationClear(room,s)),used=new Set(),placed=[],out=new Map();
 const receivingLane=stations.filter(s=>room.venueId==='cantine'?s.kinds.includes('food-deliver'):['gare','epicerie'].includes(room.venueId)&&s.kinds.includes('food-collect'));
 const ordered=[...residents].sort((a,b)=>indexOf(a)-indexOf(b)||String(a.id).localeCompare(String(b.id)));
 const available=s=>!used.has(s.id)&&placed.every(p=>Math.hypot(p.x-s.x,p.z-s.z)>.78);
 for(const n of ordered){
  const kind=indoorActivityKind(n,room);
  const greenhouse=room.venueId==='jardin'&&kind==='work'&&n.plan?.gardenWorkStation;
  const community=room.venueId==='place'&&['work','social'].includes(kind)&&n.plan?.place==='place'&&n.plan.serviceInterior===true&&n.plan.communityWorkstation;
  const preferred=stations.filter(s=>s.communityWorkstation?community===s.communityWorkstation&&n.id===s.actorId:
   community?false:greenhouse?s.greenhouseBay===greenhouse:s.kinds.includes(kind));
  const orderedDelivery=room.venueId==='cantine'&&kind==='food-deliver';
  const checkout=room.venueId==='cantine'&&kind==='work'&&['alba','tao'].includes(n.id)&&preferred.some(s=>s.bowlCashier===true);
  if(checkout)preferred.sort((a,b)=>Number(!!b.bowlCashier)-Number(!!a.bowlCashier));
  if(community||orderedDelivery)preferred.sort((a,b)=>Number(!!a.fallbackTask)-Number(!!b.fallbackTask));
  const offset=preferred.length&&!community&&!orderedDelivery&&!checkout?hash(`${n.id}:${room.id}`)%preferred.length:0;
  const choices=[...preferred.slice(offset),...preferred.slice(0,offset)];
  if(room.venueId==='atelier'&&kind==='work'){
   const rank=s=>n.id==='nova'?(s.atelierSketch?0:s.pose==='sit-work'?1:2):(s.atelierSketch?1:0);
   choices.sort((a,b)=>rank(a)-rank(b));
  }
  const station=choices.find(available);
  let position;
  if(station){
   used.add(station.id);
   position={x:station.x,z:station.z,heading:station.heading,activityPose:station.poses?.[kind]||station.pose,activityStationId:station.id,...(station.seatHeight?{seatHeight:station.seatHeight}:{}),...(station.workHeight?{workHeight:station.workHeight}:{}),activityApproach:station.approach.map(p=>({...p}))};
  }else{
   // Reserve points keep the center aisle and all exits free, even in a full room.
   const candidates=Array.from({length:room.circulationPositions?.length||52},(_,i)=>interiorResidentPosition({profile:{index:indexOf(n)+i}},room));
   const point=candidates.find(p=>!room.colliders.some(c=>intersects(p,c))&&placed.every(q=>Math.hypot(p.x-q.x,p.z-q.z)>.78)&&receivingLane.every(s=>Math.hypot(p.x-s.x,p.z-s.z)>.82));
   if(!point)continue; // Explicit visual capacity limit; never stack bodies or cross walls.
   position={...point,activityPose:kind==='meal'?'eat':kind==='work'?'work':'idle',activityStationId:null,activityApproach:[]};
  }
  const height=Number.isFinite(n.height)?Math.max(.75,Math.min(1.25,n.height)):1;
  position.labelHeight=station?.seatHeight?station.seatHeight+1.32*height:2.2*height;
  placed.push(position);out.set(n.id,{...n,...position,walking:false,interior:true});
 }
 // The visitor walks to a clear point within talking distance of the real advisor.
 // Only her target changes; the existing path engine moves her, and the advisor stays put.
 const visitor=out.get('nova'),peer=out.get(visitor?.plan?.consultationPeer)||(visitor?.plan?.consultationPeer&&room.consultationReference?.id===visitor.plan.consultationPeer?room.consultationReference:null);
 if(visitor&&!visitor.held&&peer&&!peer.held&&!peer.busy&&!peer.sleeping&&visitor.plan.place===room.venueId){
  const ownSeat=peer.supportCollider??room.activityStations?.find(s=>s.id===peer.activityStationId)?.supportCollider;
  const others=placed.filter(p=>p.x!==visitor.x||p.z!==visitor.z);
  const free=p=>Math.abs(p.x)<room.width/2-.45&&Math.abs(p.z)<room.depth/2-.45&&
   [room.spawn,room.exit].every(s=>!s||Math.hypot(s.x-p.x,s.z-p.z)>1.55)&&
   !room.colliders.some(c=>intersects(p,c,.37))&&others.every(q=>Math.hypot(q.x-p.x,q.z-p.z)>.89);
  const direct=p=>[.15,.3,.45,.6,.75,.9].every(weight=>{
   const at={x:p.x+(peer.x-p.x)*weight,z:p.z+(peer.z-p.z)*weight};
   return !room.colliders.some((c,i)=>i!==ownSeat&&!c.consultationBody&&(!Number.isFinite(c.h)||c.h>1.49)&&intersects(at,c,.03));
  });
  const near=[1.5,1.9,2.3,2.7,3.1].flatMap(d=>Array.from({length:16},(_,i)=>{
   const t=i*TAU/16;return {x:peer.x+d*Math.cos(t),z:peer.z+d*Math.sin(t)};
  })).filter(p=>free(p)&&direct(p));
  near.sort((a,b)=>Math.hypot(a.x-visitor.x,a.z-visitor.z)-Math.hypot(b.x-visitor.x,b.z-visitor.z));
  if(near.length)out.set(visitor.id,{...visitor,...near[0],heading:Math.atan2(peer.x-near[0].x,peer.z-near[0].z),
   activityPose:'idle',activityStationId:null,activityApproach:[],seatHeight:undefined,workHeight:undefined});
 }
 return residents.map(n=>out.get(n.id)).filter(Boolean);
}

// A single topology drives both visible bridge spans and the actual public floor portals.
export const AURORA_BRIDGES=Object.freeze([
 Object.freeze({id:'passerelle-des-prismes',label:'Passerelle des Prismes',z:-50,floor:4}),
 Object.freeze({id:'passerelle-des-lueurs',label:'Passerelle des Lueurs',z:-68,floor:4})
]);
export function auroraBridgeSpan(bridge,buildings){
 const ends=[-1,1].map(side=>buildings.find(b=>Math.sign(b.x)===side&&Math.abs(b.x)<25&&Math.abs(b.z-bridge.z)<.01&&b.h>19));
 if(ends.some(b=>!b))return null;
 const [a,b]=ends,left=a.x+(a.w-.7)/2,right=b.x-(b.w-.7)/2;
 if(!Number.isFinite(right-left)||right-left<12||right-left>26)return null;
 return {ends,left,right,center:(left+right)/2,width:right-left};
}
function bridgeConnections(catalog){
 for(const b of catalog.buildings)b.skybridges=[];
 for(const bridge of AURORA_BRIDGES){
  const span=auroraBridgeSpan(bridge,catalog.buildings);
  if(!span||span.ends.some(b=>b.floorCount<bridge.floor))continue;
  for(const [i,b] of span.ends.entries()){
   const other=span.ends[1-i];
   b.skybridges.push({...bridge,side:i===0?-1:1,center:span.center,length:span.width,
    from:b.address.label,to:other.address.label,otherBuildingId:other.id});
  }
 }
}
function createAuroraBridgeRoom(building,request){
 const data=building.skybridges?.find(b=>b.id===request.bridgeId&&b.floor===request.floor);
 if(!data)throw new RangeError('Unknown bridge entrance.');
 const {length:depth}=data,width=3.4,end=depth/2,metal=[.13,.20,.24],amber=[1,.65,.34],aqua=[.19,.85,.83];
 const ends=[-1,1].map(side=>({side,id:side===data.side?building.id:data.otherBuildingId,label:side===data.side?data.from:data.to,at:-side*(end-.78)}));
 return {id:'bridge:'+data.id,type:'bridge',buildingId:building.id,floor:data.floor,bridge:data,width,depth,title:data.label,
  spawn:{x:0,z:-data.side*(end-1.9),yaw:data.side<0?0:Math.PI},
  exit:{x:0,z:-data.side*(end-.78)},modelProps:[],fixtures:[],activityStations:[],
  colliders:[-1,1].map(side=>({id:'rail-'+side,x:side*1.53,z:0,w:.16,d:depth})),
  hotspots:ends.map(({id,label,at})=>({id:'bridge-'+id,kind:'bridge-exit',label:'Sortir · '+label,to:id,x:0,z:at})),
  signs:ends.map(({label,at})=>({text:label,x:0,y:2.46,z:at+Math.sign(at)*.45,yaw:at<0?0:Math.PI,width:2.55})),
  draw({box}){
   box(0,-.125,0,3.4,.25,depth+.2,metal,9);box(0,2.81,0,3.45,.2,depth+.1,metal,9);
   for(const side of [-1,1]){
    box(side*1.48,.45,0,.11,.90,depth,metal,9);
    box(side*1.43,.95,0,.07,.08,depth,aqua,.86);
    for(let z=-end+.42;z<end;z+=2.4){
     box(side*1.56,1.75,z,.12,1.62,.075,[.20,.30,.34],9);
     box(side*.89,2.697,z,.32,.04,.78,amber,1.11);
    }
   }
   for(const {at} of ends){
    const z=at+Math.sign(at)*.55;
    box(0,1.10,z,3.18,2.2,.13,[.15,.25,.29],9);
    for(const side of [-1,1])box(side*1.28,1.18,z-Math.sign(at)*.09,.08,2.45,.085,aqua,1.15);
    box(0,2.30,z-Math.sign(at)*.09,2.61,.067,.090,amber,1.04);
   }
  }};
}

/** objectStates is a read-only visual projection: only strict true marks completion. */
export function createInteriorRoom(building,request={type:'lobby'},residents=[],options={}){
 if(!building?.id)throw new TypeError('A catalog building is required.');
 const type=request.type||'lobby';
 if(type==='bridge')return createAuroraBridgeRoom(building,request);
 if(!['lobby','venue','apartment','landing','elevator'].includes(type))throw new RangeError('Unknown interior room type.');
 const venueId=request.venueId||building.venueIds?.[0]||'atelier';
 const residentId=request.residentId||building.apartmentIds?.[0]||'resident';
 const resident=residents.find(n=>n.id===residentId);
 const hasHousehold=type==='apartment'&&!building.playerHomes?.[residentId]&&typeof resident?.profile?.goal==='string';
 const equippedHouseholdScreen=hasHousehold&&options?.apartmentEquipment?.television===true;
 const greenhouseStations=type==='venue'&&venueId==='jardin'&&residents.some(n=>n.profile?.work==='jardin');
 const objectDone=id=>options?.objectStates?.[id]===true;
 const cycleVisual=id=>{const value=options?.repeatableStates?.[id]||{};return {stage:Number.isInteger(value.stage)?Math.max(0,Math.min(2,value.stage)):0,phase:['ready','active','growing','cooldown'].includes(value.phase)?value.phase:'ready'};};
 // Accept only the host's bounded visual enums, never descriptions or raw choices.
 // A private venue using the same furniture is not the public campaign venue.
 const consequenceMode=(field,venue,allowed)=>{
  const state=options?.worldConsequences;
  return type==='venue'&&venueId===venue&&state&&typeof state==='object'&&!Array.isArray(state)&&Object.prototype.hasOwnProperty.call(state,field)&&allowed.includes(state[field])?state[field]:'unchanged';
 };
 const gardenPlot=consequenceMode('gardenPlot','jardin',['wild','mosaic']);
 const galleryWall=consequenceMode('galleryWall','galerie',['blank','versions']);
 const tableMode=consequenceMode('tableMode','cafe',['quiet','optional_story']);
 const floor=type==='lobby'?0:['venue','apartment'].includes(type)?floorFor(building,type,type==='venue'?venueId:residentId):(request.floor??0);
 if(!Number.isInteger(floor)||floor<0||floor>(building.floorCount||floorCountFor(building)))throw new RangeError('Unknown building floor.');
 if(type==='venue'&&venueId==='cafe'){
  const cafe=createCafeAuroresRoom(building,{floor,streetEntry:Boolean(building.storefronts?.some(f=>f.venueId===venueId)),options});
  if(options.foodStations){cafe.activityStations.push(...friendChatStations(venueId,cafe));cafe.activityStations.push(...outingChatStations(venueId,cafe));}
  return cafe;
 }
 const floorSelection={type:floor===0?'lobby':'landing',floor};
 const elevatorStops=type==='elevator'?Array.from({length:(building.floorCount||floorCountFor(building))+1},(_,level)=>({floor:level,label:level===0?'RDC':`Étage ${level}`,active:level===floor})):null;
 const sceneBuildingId=type==='apartment'?(building.homeSceneOrigins?.[residentId]||building.id):building.id;
 const seed=hash(`${sceneBuildingId}:${type}:${type==='apartment'?residentId:['landing','elevator'].includes(type)?floor:venueId}`),p=PALETTES[type==='venue'&&venueId==='hopital'?0:seed%PALETTES.length];
 const canonicalVenue=({club_resonance:'musique',atelier_reversible:'fabrique',serre_semences:'jardin'})[venueId]||venueId;
 const architecture=VENUE_ARCHITECTURE[canonicalVenue]||VENUE_ARCHITECTURE.atelier;
 const distinctEnvelope=type==='venue'&&['cafe','hopital','atelier','bibliotheque'].includes(venueId);
 const roomWidth=distinctEnvelope?architecture.width:16,roomDepth=distinctEnvelope?architecture.depth:20;
 const spawn={x:0,z:roomDepth/2-3,yaw:0},exit={x:0,z:roomDepth/2-2};
 const signs=[],fixtures=[],modelProps=[],homeAnchors={},sanitaryFixtures=[],basinMeshes=[];let privacyCabin=null,homeBath=null,openingBed=null;
 const ops=[],colliders=[],activityStations=[],hotspots=[type==='landing'?{id:'exit',label:'Retour à l’ascenseur',kind:'elevator',floor,x:0,z:8}:type==='lobby'?{id:'exit',label:'Retour dans la rue',kind:'exit',x:0,z:8}:{id:'exit',label:floor===0?'Retour au hall':`Retour au palier ${floor}`,kind:'floor',floor,selection:floorSelection,x:0,z:8}];
 const streetEntry=type==='venue'&&building.storefronts?.some(f=>f.venueId===venueId);
 if(streetEntry){hotspots[0].kind='exit';hotspots[0].label='Sortir par la devanture';}
 if(distinctEnvelope)hotspots[0].z=exit.z;
 // New opaque finishes are restricted to their authored public-room surfaces.
 // An explicit material always wins: emitters, glass, timber and fabric stay intact.
 const refinedSurfaces=type==='venue'&&['bibliotheque','cafe','atelier','hopital'].includes(canonicalVenue);
 const ceramicSurfaces=type==='venue'&&['bibliotheque','hopital'].includes(canonicalVenue);
 const material=(c,m)=>m||(c===WOOD?5:c===p.cloth?6:c===METAL||c===FRAME?(refinedSurfaces?9:0):c===WHITE||c===p.wall?(ceramicSurfaces?8:7):0);
 const box=(x,y,z,w,h,d,c=METAL,m=0)=>ops.push(['box',[x,y,z,w,h,d,c,material(c,m)]]);
 const cylinder=(x,y,z,r,h,c=METAL,m=0,n=10)=>ops.push(['cylinder',[x,y,z,r,h,c,material(c,m),n]]);
 const sphere=(x,y,z,r,c=p.accent,m=0)=>ops.push(['sphere',[x,y,z,r,c,material(c,m)]]);
 const block=(x,y,z,w,h,d,c=METAL,m=0)=>{box(x,y,z,w,h,d,c,m);colliders.push({x,z,w,d});};
 const obstacle=(x,z,w,d)=>colliders.push({x,z,w,d});
 function sharedToilet(x,z,quarterTurn=0,footprint=null){
  const w=quarterTurn%2?CAFE_TOILET_SIZE.d:CAFE_TOILET_SIZE.w,d=quarterTurn%2?CAFE_TOILET_SIZE.w:CAFE_TOILET_SIZE.d;
  const collider={x:footprint?.x??x,z:footprint?.z??z,w:Math.max(w,footprint?.w??0),d:Math.max(d,footprint?.d??0),minW:w,minD:d};
  colliders.push(collider);
  sanitaryFixtures.push({kind:'cafe-rounded-orange',x,z,quarterTurn,w,d,h:CAFE_TOILET_SIZE.h});
 }
 function addPrivacyCabin({id,hotspotId,name,x,z,turn=0}){
  const sx=.82,sz=.84,front=1.32*sz,point=(u,v)=>turn===1?{x:x-v,z:z+u}:turn===3?{x:x+v,z:z-u}:{x:x+u,z:z+v};
  const rect=(u,v,w,d)=>({...point(u,v),w:turn?d:w,d:turn?w:d});
  privacyCabin={id,hotspotId,name,x,z,sx,sz,turn,front:z+front,
   doorway:point(0,front),handle:{...point(-.29,front),y:1.1},
   use:point(0,.50),outside:point(0,front+.52),inside:point(0,front-.36),
   closed:{id:id+'-door',...rect(0,front,1.28*sx,.16*sz)}};
  for(const side of [-1,1])colliders.push(rect(side*1.23*sx,front-.02,1.24*sx,.23*sz),rect(side*1.78*sx,0,.18*sx,2.40*sz));
  colliders.push(rect(0,-1.23*sz,3.56*sx,.19*sz));
  const anchor=point(0,-.22),bounds=rect(0,-.23,.88,.98);
  const colliderId=colliders.length;
  sharedToilet(anchor.x,anchor.z,turn,bounds);
  privacyCabin.seat={id:id+'-seat',label:'Toilette',...point(0,-.10),yaw:turn===1?-Math.PI/2:turn===3?Math.PI/2:Math.PI,
   eyeHeight:1.24,colliderId,approach:privacyCabin.use,exit:privacyCabin.use,sanitary:true};
  return privacyCabin;
 }
 function compactSanitaryBasin({x,z,turn}){
  const turnPoint=(u,v)=>turn===1?[x-v,z+u]:turn===3?[x+v,z-u]:[x+u,z+v];
  const [bx,bz]=turnPoint(.88,-.50),[mx,mz]=turnPoint(.88,-1.037);
  const width=(a,b)=>turn?b:a,depth=(a,b)=>turn?a:b;
  obstacle(bx,bz,width(.59,.48),depth(.59,.48));
  basinMeshes.push({x:bx,z:bz,turn});
  rounded(mx,1.81,mz,width(.61,.075),.82,depth(.61,.075),.017,[.44,.57,.63],42);
  const [lx,lz]=turnPoint(.88,-.99);
  box(lx,2.26,lz,width(.56,.032),.019,depth(.56,.032),WARM,1.5);
  const [px,pz]=turnPoint(.30,.60);
  hotspots.push({id:(type==='apartment'?'home':venueId)+'-basin',kind:'water',networkTap:true,privacyTap:true,label:'Utiliser le lavabo',x:px,z:pz,interactionAnchor:{x:bx,y:1.03,z:bz}});
 }
 function station(x,z,heading,pose,kinds,options={}){
  const s={id:`${venueId}:${activityStations.length}`,x,z,heading,pose,kinds,...options,approach:[]};
  activityStations.push(s);return s;
 }
 // Rounded slabs use six low-sided solids, not dozens of high-cost spheres.
 function rounded(x,y,z,w,h,d,r,c,m=0){
  box(x,y,z,w-2*r,h,d,c,m);box(x,y,z,w,h,d-2*r,c,m);
  for(const dx of [-w/2+r,w/2-r])for(const dz of [-d/2+r,d/2-r])cylinder(x+dx,y,z+dz,r,h,c,m,8);
 }
 function chair(x,z,facing=1){
  obstacle(x,z,.82,.84);
  const supportCollider=colliders.length-1;
  rounded(x,.49,z,.78,.15,.76,.12,p.cloth,6);
  for(const dx of [-.27,.27])for(const dz of [-.25,.25])cylinder(x+dx,.23,z+dz,.035,.46,METAL,0,6);
  box(x,.92,z+facing*.32,.77,.68,.1,WOOD);box(x,1.05,z+facing*.26,.63,.31,.035,p.cloth,6);
  return {supportCollider,seatHeight:.565};
 }
 function pendant(x,z,warm=true){
  const start=ops.length;
  cylinder(x,5.19,z,.25,.22,METAL,0,10);cylinder(x,4.59,z,.018,1,METAL,0,6);
  cylinder(x,4.05,z,.53,.16,warm?WOOD:METAL,0,12);cylinder(x,3.96,z,.45,.025,warm?WARM:COOL,1.25,12);
  if(type==='venue'){const drop=5.3-architecture.ceiling;for(let i=start;i<ops.length;i++)ops[i][1][1]-=drop;}
 }
 function rug(x,z,w=3.8,d=3.4){
  rounded(x,.027,z,w,.035,d,.15,tint(p.cloth,.75),6);
  for(const dx of [-w*.42,w*.42])box(x+dx,.048,z,.045,.008,d*.84,tint(p.second,.65),6);
  for(const dz of [-d*.39,d*.39])box(x,.048,z+dz,w*.84,.008,.045,tint(p.second,.65),6);
 }
 function plant(x,z,scale=1){
  cylinder(x,.32*scale,z,.34*scale,.64*scale,METAL,0,8);
  cylinder(x,.92*scale,z,.055*scale,1.0*scale,WOOD);
  for(let i=0;i<5;i++){const a=i*TAU/5;sphere(x+Math.cos(a)*.24*scale,(1.22+i*.06)*scale,z+Math.sin(a)*.24*scale,.29*scale,[.16+i*.02,.4+i*.03,.28]);}
  obstacle(x,z,.75*scale,.75*scale);
 }
 function screen(x,y,z,w=1.2,h=.7,color=p.accent,lines=true){
  box(x,y,z,w+.14,h+.14,.14,DARK);box(x,y,z+.078,w,h,.025,tint(color,.45),.7);
  if(lines)for(let i=0;i<4;i++){const length=w*(.26+(i%3)*.1);box(x-w*.4+length/2+(i%2)*w*.13,y+h*.28-i*h*.16,z+.096,length,.025,.008,color,1.05);}
 }
 function desk(x,z,style=0,standardEquipment=true,finish=null){
  obstacle(x,z,3.7,1.55);
  if(finish==='observatory'){
   const midnight=[.17,.25,.33],edge=[.25,.36,.43];
   rounded(x,.86,z,3.7,.16,1.55,.16,midnight,9);
   for(const dx of [-1.39,1.39]){
    box(x+dx,.073,z,.58,.146,1.25,edge,9);
    box(x+dx,.45,z,.41,.72,1.02,midnight,9);
   }
   box(x,.763,z+.565,3.38,.02,.03,[.43,.72,.76],.41);
   box(x+1.1,.51,z-.12,.68,.54,1.03,midnight,9);
   box(x+1.1,.66,z+.405,.38,.035,.035,edge,9);
  }else if(finish==='atelier'||finish==='archives'){
   const graphite=finish==='atelier'?[.17,.28,.31]:[.20,.31,.34],ledge=[.33,.42,.43],bronze=[.57,.46,.30];
   rounded(x,.86,z,3.7,.16,1.55,.17,graphite,9);
   for(const dx of [-1.29,1.29]){
    if(finish==='atelier')rounded(x+dx,.064,z,.65,.128,1.25,.10,ledge,9);
    else box(x+dx,.064,z,.65,.128,1.25,ledge,9);
    box(x+dx,.438,z,.46,.65,1.01,graphite,9);
   }
   box(x,.753,z+.65,3.2,.026,.024,bronze,.32);
   box(x+1.1,.54,z+.37,.67,.31,.038,graphite,9);
   box(x+1.1,.62,z+.395,.26,.03,.025,ledge,9);
  }else{
   rounded(x,.86,z,3.7,.16,1.55,.12,style?WHITE:WOOD);
   for(const dx of [-1.55,1.55])for(const dz of [-.52,.52])cylinder(x+dx,.41,z+dz,.045,.82,METAL,0,6);
   box(x+1.1,.51,z-.12,.68,.54,1.03,tint(p.cloth,.88),6);box(x+1.1,.66,z+.405,.38,.035,.035,WHITE);
  }
  if(standardEquipment){
   screen(x,1.48,z-.35,1.3,.75);box(x,.99,z+.3,1,.065,.32,DARK);box(x+.85,1,z+.23,.17,.1,.23,p.accent);
   box(x,1.05,z-.35,.12,.35,.12,METAL);box(x,.99,z-.35,.6,.055,.3,METAL);
   cylinder(x+1.2,1.04,z-.4,.12,.27,p.second);memoryCartridge(x-.95,.945,z+.22,.72,PHOTON);
   cylinder(x-1.45,1.04,z-.4,.2,.06,METAL,0,8);cylinder(x-1.45,1.43,z-.4,.025,.78,METAL,0,6);
   box(x-1.2,1.84,z-.4,.55,.08,.24,WOOD);box(x-1.2,1.79,z-.4,.44,.025,.17,WARM,1.1);
  }
  if(finish==='atelier'||finish==='archives'){
   const q=z+1.27,metal=[.38,.49,.50],graphite=[.17,.28,.31],cloth=finish==='atelier'?[.37,.47,.47]:[.25,.42,.45];
   obstacle(x,q,.82,.84);const supportCollider=colliders.length-1;
   cylinder(x,.068,q,.35,.136,graphite,9,12);
   cylinder(x,.149,q,.15,.049,[.62,.48,.30],9,12);
   cylinder(x,.262,q,.073,.19,metal,9,8);
   rounded(x,.49,q,.78,.15,.76,.12,cloth,6);
   rounded(x,.92,q+.32,.77,.68,.10,.042,metal,9);
   box(x,1.015,q+.258,.63,.38,.04,cloth,6);
   return {supportCollider,seatHeight:.565};
  }
  return finish==='observatory'?virageChair(x,z+1.27,1,false):chair(x,z+1.27,1);
 }
 function objectHotspot(objectId,label,x,z,interactionAnchor,description){
  hotspots.push({id:`object-${objectId}`,kind:'object',objectId,label,x,z,interactionAnchor,description});
 }
 function repairLamp(){
  const start=ops.length;
  const lit=venueId==='atelier'&&objectDone('repair_lamp'),x=-4.65,z=-2.1;
  // Two elbow joints, paired arms and a layered shade replace the old glowing pole.
  cylinder(x,1.66,z,.29,.09,DARK,0,12);cylinder(x,1.72,z,.23,.04,METAL,0,10);
  for(const dz of [-.065,.065]){
   cylinder(x-.12,1.98,z+dz,.026,.54,METAL,0,6);
   box(x-.37,2.23,z+dz,.5,.055,.045,p.second);
   cylinder(x-.62,2.42,z+dz,.024,.38,METAL,0,6);
  }
  for(const [xx,yy] of [[x-.12,2.23],[x-.62,2.23],[x-.62,2.61]])sphere(xx,yy,z,.075,METAL);
  box(x-.49,2.61,z,.27,.07,.07,p.second);
  cylinder(x-.35,2.64,z,.2,.2,p.cloth,6,10);cylinder(x-.35,2.55,z,.31,.1,METAL,0,12);
  cylinder(x-.35,2.493,z,.255,.018,lit?WARM:[.27,.29,.25],lit?1.35:0,12);
  sphere(x-.35,2.47,z,.085,lit?WARM:[.39,.4,.34],lit?1.35:0);
  cylinder(x+.11,1.755,z+.04,.045,.035,lit?p.accent:p.second,lit?.85:0,6);
  // The open service hatch, replacement module, screw tray and screwdriver are tangible.
  box(x-.36,1.647,z+.55,.55,.045,.4,DARK);box(x-.36,1.69,z+.55,.3,.045,.22,[.17,.4,.28]);
  for(const dx of [-.08,.08])box(x-.36+dx,1.726,z+.55,.045,.025,.12,WHITE);
  box(x-.92,1.65,z+.58,.36,.05,.34,METAL);
  for(const dx of [-.085,.085])cylinder(x-.92+dx,1.69,z+.58,.035,.04,WHITE,0,6);
  box(x-.85,1.7,z-.58,.08,.1,.3,p.second);box(x-.85,1.68,z-.87,.035,.035,.3,METAL);
  box(x-.03,1.66,z-.46,.035,.025,.48,DARK);box(x-.2,1.66,z-.7,.37,.025,.035,DARK);
  // This side-facing plate remains visible from the clear central aisle.
  box(-3.985,1.75,z,.035,.25,.75,DARK);box(-3.96,1.75,z,.018,.115,.51,lit?WARM:[.19,.22,.22],lit?1.15:0);
  for(let i=start;i<ops.length;i++)ops[i][1][1]-=.67;
  if(venueId==='atelier'){
   objectHotspot('repair_lamp','Lampe articulée de l’atelier',-3.2,z,{x,y:1.43,z},lit?'La lampe réparée éclaire à nouveau l’établi.':'Un établi équipé : lampe éteinte, composant de rechange et outils de précision.');
   hotspots.at(-1).emitter={x:x-.35,y:2.493-.67,z};
   hotspots.at(-1).witness={x:-3.949,y:1.75-.67,z};
  }
 }
 function harvestPlanter(x,z){
  const harvested=venueId==='jardin'&&objectDone('harvest_planter'),soil=harvested?[.12,.13,.085]:[.16,.11,.085];
  box(x,1.035,z,3.6,.08,2.1,soil);
  for(const dx of [-1.85,1.85])box(x+dx,1.1,z,.12,.14,2.35,WOOD);
  for(const dz of [-1.12,1.12])box(x,1.1,z+dz,3.8,.14,.12,WOOD);
  for(let i=0;i<6;i++){
   const xx=x-1.3+(i%3)*1.3,zz=z+(i<3?-.55:.55),leaf=[.15+i*.012,.4+i*.018,.25];
   cylinder(xx,1.43,zz,.027,.72,WOOD,0,6);
   box(xx-.13,1.47,zz,.32,.045,.14,leaf);box(xx+.13,1.66,zz,.32,.045,.17,leaf);
   sphere(xx,1.88+(i%3)*.1,zz,.24,leaf);
   if(!harvested)sphere(xx+.19,2.09,zz,.14,p.second);
  }
  // Surface irrigation lines and individual labels identify a tended crop bed.
  box(x,1.12,z-.94,3.45,.045,.045,DARK);
  for(const dx of [-1.3,0,1.3]){box(x+dx,1.115,z,.035,.035,1.85,DARK);cylinder(x+dx,1.15,z+.6,.035,.065,p.accent,0,6);}
  for(const dz of [-.48,.48]){
   box(x+1.94,.78,z+dz,.035,.28,.5,WHITE);box(x+1.965,.81,z+dz,.012,.055,.34,harvested?p.accent:p.second);
   box(x+1.965,.72,z+dz,.012,.025,.23,METAL);
  }
  // A low-sided watering can rests inside the rim, never in the walking path.
  const cx=x-.65,cz=z+.7;
  cylinder(cx,1.31,cz,.19,.36,p.accent,0,8);cylinder(cx,1.5,cz,.145,.035,METAL,0,8);
  box(cx+.26,1.32,cz,.24,.065,.07,p.accent);cylinder(cx+.4,1.37,cz,.07,.14,p.accent,0,6);
  for(const dx of [-.12,.12])box(cx+dx,1.65,cz,.035,.3,.035,METAL);
  box(cx,1.8,cz,.28,.035,.035,METAL);
  if(venueId==='jardin')objectHotspot('harvest_planter','Bac de culture partagé',-3.2,z,{x:x+1.3,y:1.65,z:z+.55},harvested?'Les fruits ont été cueillis ; les plants et le circuit d’arrosage restent en place.':'Des fruits mûrs, des étiquettes de culture et un arrosoir attendent près des plants.');
 }
 // An open rail assembly with depth and isolated light fragments. No page or cover.
 function prismFrame(x,y,z,w=1.2,h=.72,sideFacing=false,read=false){
  const part=(dx,dy,dz,ww,hh,dd,c=FRAME,m=0)=>sideFacing?box(x-dz,y+dy,z+dx,dd,hh,ww,c,m):box(x+dx,y+dy,z+dz,ww,hh,dd,c,m);
  const color=read?WARM:PHOTON;
  for(const dx of [-w/2,w/2]){
   part(dx,0,0,.075,h,.12);part(dx,-h*.4,.13,.11,.08,.3);
   part(dx-Math.sign(dx)*.07,h*.48,.03,.21,.065,.16);
  }
  part(0,-h/2,-.06,w,.065,.09);part(0,h/2,-.06,w*.66,.065,.09);
  for(let i=0;i<4;i++){
   const length=w*(.47+(i%3)*.105);
   part((i%2?.055:-.055)*w,h*.27-i*h*.18,.07+(i%2)*.055,length,.035,.045,color,read?1.1:.46);
  }
  part(w*.35,-h*.32,.06,.14,.13,.18,WHITE);
  furniture('prismatic-frame',x,z,sideFacing?.35:w,sideFacing?w:.35,y+h/2);
 }
 function memoryCartridge(x,y,z,scale=1,color=PHOTON){
  // Vertical hexagonal capsules in spaced sockets cannot read as book spines.
  cylinder(x,y+.16*scale,z,.11*scale,.32*scale,FRAME,0,6);
  cylinder(x,y+.04*scale,z,.135*scale,.055*scale,METAL,0,6);
  cylinder(x,y+.31*scale,z,.125*scale,.045*scale,color,.46,6);
  box(x,y+.17*scale,z+.112*scale,.045*scale,.17*scale,.014*scale,color,.46);
 }
 function photonSlate(x,y,z,w=.72,d=.4,record=true){
  for(const dx of [-w/2,w/2])box(x+dx,y+.055,z,.045,.11,d,FRAME);
  box(x,y+.015,z+d/2,w,.035,.045,FRAME);
  box(x,y+.045,z,w*.87,.025,d*.82,[.08,.22,.3],.18);
  for(let i=0;i<3;i++)box(x-w*.22+i*w*.2,y+.064,z+(i%2?-.035:.035),w*.12,.014,d*(.28+i*.09),PHOTON,.46);
  // A blunt stylus is docked outside the display, not lying across a page.
  cylinder(x+w*.39,y+.14,z-d*.31,.018,.19,PHOTON,.3,6);
  if(record)furniture('photon-slate',x,z,w,d,y+.16);
 }
 function archiveReader(){
  const read=objectDone('read_archive'),x=4.76,z=-2.2;
  // Same reachable desk and object anchor, now an aisle-facing prism reader.
  cylinder(x,.981,z,.37,.08,FRAME,0,6);box(x+.14,1.15,z,.07,.3,.09,METAL);
  prismFrame(x,1.48,z,.92,.72,true,read);
  for(const dz of [-.3,.3])memoryCartridge(5.6,.95,z+dz,.76,read?WARM:PHOTON);
  photonSlate(6.12,.95,z,.59,.7);
  objectHotspot('read_archive','Cadre des usages d’Aurora',3.2,z,{x:x-.1,y:1.48,z},read?'Le cadre garde le fragment consulté entre ses rails. La cartouche de mémoire reste dans son dock.':'Un cadre prismatique tourné vers l’allée projette des fragments de voix. Deux cartouches hexagonales et une ardoise photonique occupent le bureau.');
 }
 function shelf(x,z,memory=false,rows=5){
  if(memory){memoryBank(x,z,3.5,3.6,rows,.72);return;}
  obstacle(x,z,3.5,.72);box(x,1.8,z-.29,3.5,3.6,.11,tint(WOOD,.65),5);
  for(const dx of [-1.7,1.7])box(x+dx,1.8,z,.1,3.6,.72,WOOD);
  box(x,3.6,z,3.5,.12,.72,WOOD);box(x,.12,z,3.4,.24,.7,METAL);
  for(let row=0;row<rows;row++){
   const y=.28+row*.66;box(x,y,z+.15,3.5,.075,1.0,WOOD);
   for(let j=0;j<7;j++){
    const h=.23+((seed+row*5+j*3)%5)*.065,c=PALETTES[(j+row+seed)%6].accent,xx=x-1.35+j*.43;
    box(xx,y+.21,z+.19,.28,.3,.45,tint(c,.55));box(xx,y+.23,z+.425,.18,.06,.015,tint(WHITE,.82));
   }
  }
  box(x,3.49,z+.35,3.15,.025,.06,WARM,.7);
 }
 function sofa(x,z){
  obstacle(x,z,3.8,1.5);box(x,.27,z,3.5,.28,1.35,WOOD);
  const supportCollider=colliders.length-1;
  for(const dx of [-1.5,1.5])for(const dz of [-.5,.5])cylinder(x+dx,.12,z+dz,.055,.24,METAL,0,6);
  box(x,.98,z+.59,3.65,.88,.25,tint(p.cloth,.82),6);
  for(const dx of [-1.74,1.74]){box(x+dx,.63,z,.32,.62,1.3,p.cloth);cylinder(x+dx,.82,z-.62,.16,.24,p.cloth,6,8);}
  for(const dx of [-1.1,0,1.1]){rounded(x+dx,.66,z-.04,1.04,.25,1.15,.12,tint(p.cloth,1.18),6);box(x+dx,1.05,z+.4,.93,.57,.24,dx===0?tint(p.second,.8):tint(p.cloth,1.14),6);}
  box(x+1.12,.8,z-.46,.64,.04,.42,tint(p.second,.8),6);
  return {supportCollider,seatHeight:.785};
 }
 function table(x,z,round=false,placeCard=true){
  obstacle(x,z,round?1.6:2.5,1.6);
  if(round&&type==='venue'&&canonicalVenue==='cafe'){
   cylinder(x,.86,z,.8,.1,FRAME,0,8);cylinder(x,.794,z,.65,.03,PHOTON,.46,8);
   for(const dx of [-.25,.25])box(x+dx,.42,z,.08,.78,.24,METAL);
   cylinder(x,.06,z,.44,.09,FRAME,0,6);
  }else if(round){cylinder(x,.86,z,.8,.1,WOOD,5,20);cylinder(x,.79,z,.74,.045,tint(WOOD,.65),5,16);cylinder(x,.42,z,.07,.84,METAL);cylinder(x,.06,z,.44,.09,METAL,0,16);}
  else{rounded(x,.65,z,2.5,.14,1.5,.18,WOOD);for(const dx of [-.85,.85])box(x+dx,.31,z,.12,.62,.92,METAL);colliders[colliders.length-1]={x,z,w:2.5,d:1.5};}
  cylinder(x+.28,round?1:.8,z,.1,.2,WHITE);cylinder(x-.2,round?.96:.76,z+.1,.2,.035,p.second);
  if(placeCard)box(x-.45,round?.94:.73,z-.22,.43,.035,.31,tint(p.accent,.7));
 }
 function art(x,y,z,variant=seed){
  box(x,y,z,2.8,2.15,.12,METAL);box(x,y,z+.07,2.56,1.93,.025,DARK);
  for(let i=0;i<16;i++){const xx=x-1.06+(i%4)*.7,yy=y-.68+Math.floor(i/4)*.44;
   box(xx,yy,z+.11,.17+((variant>>>((i+2)%24))&3)*.12,.12+((variant>>>(i%24))&3)*.08,.035,(i+variant)%3?p.accent:p.second,.6);
  }
 }
 function bench(x,z){
  obstacle(x,z,3.8,1);rounded(x,.47,z,3.8,.18,1,.12,WOOD);
  for(const dx of [-1.45,1.45])box(x+dx,.22,z,.12,.44,.7,METAL);
  box(x,.95,z-.42,3.7,.8,.12,p.cloth);for(const dx of [-1.65,1.65])box(x+dx,.75,z,.08,.08,.9,METAL);
 }
 function terminal(kind,label){
  if(type==='apartment'){
   // A home has a quiet sideboard, rather than a public information kiosk.
   block(0,.4,-9.70,2.8,.8,.48,WOOD);rounded(0,.84,-9.70,2.95,.1,.56,.08,WHITE);
   for(const x of [-.68,.68])box(x,.62,-9.44,.45,.035,.035,METAL);
   cylinder(.85,1.08,-9.70,.13,.38,p.cloth);cylinder(.85,1.39,-9.70,.018,.35,WOOD,0,6);
   sphere(.85,1.63,-9.70,.19,[.29,.49,.36]);for(let i=0;i<3;i++)memoryCartridge(-1.05+i*.34,.89,-9.70,.65,PHOTON);
  }else{
   // Information remains available at its stable point, without a generic kiosk
   // standing between the entrance and the room's defining equipment.
   signs.push({text:label,x:0,y:Math.min(architecture.ceiling-.5,3.6),z:distinctEnvelope?-roomDepth/2+.24:-9.76,yaw:0,width:4.3,kind:'identity'});
  }
  const servicePositions={hopital:[3.2,4.8,4.15,1.02],epicerie:[-3.2,5,-4.15,.92],ecole:[3.2,-7.2,4.2,.86],cafe:[-3.2,-5.8,-4.2,1.05],cantine:[-3.2,-5.8,-4.2,.96],bibliotheque:[3.2,-2.2,4.2,.94],atelier:[3.2,-2.3,4.2,.945]};
  if(distinctEnvelope&&venueId==='cafe'){hotspots.push({id:venueId,label,kind,x:-1.3,z:-4.05,interactionAnchor:{x:-1.3,y:1.05,z:-5.05}});return;}
  const position=type==='venue'?servicePositions[venueId]:null;
  hotspots.push({id:type==='venue'?venueId:kind,label,kind,x:position?.[0]??0,z:position?.[1]??-5,...(position?{interactionAnchor:{x:position[2],y:position[3],z:position[1]}}:{})});
 }
 // A layered, modeled view. Towers sink below the sill at higher levels and
 // nearby streets disappear. Its geography is stable across rooms in one building.
 function panorama(x,z,side=0,w=3.7,h=2.25,y=3.05,ridge=false){
  const viewSeed=hash(`${building.id}:view:${side}:${z}`),altitude=floor/Math.max(1,building.floorCount);
  const pane=(dx,dy,depth,width,height,thickness,color,m=0)=>side?box(x-side*depth,y+dy,z+dx,thickness,height,width,color,m):box(x+dx,y+dy,z+depth,width,height,thickness,color,m);
  pane(0,0,0,w+.18,h+.18,.13,METAL);
  for(let band=0;band<3;band++)pane(0,-h/3+band*h/3,.075,w,h/3+.005,.025,(ridge?[[.48,.63,.68],[.36,.51,.63],[.26,.43,.61]]:[[.25,.38,.47],[.18,.30,.42],[.10,.20,.34]])[band],ridge?14:.18);
  const bottom=-h/2+.06;
  if(ridge)for(let i=0;i<14;i++){
   const width=w/14,rise=(.23+((i*11+viewSeed)%17)*.031)*h;
   pane(-w/2+(i+.5)*width,bottom+rise/2,.089,width*.96,rise,.012,[.21,.34,.40],15);
   if(i%3===0)pane(-w/2+(i+.5)*width,bottom+rise*.83,.098,width*.64,.016,.009,[.52,.68,.64],16);
  }
  for(let i=0;i<5;i++){
   const dx=-w*.4+i*w*.2,roof=.45+((viewSeed+i*13)%9)*.095-altitude*.28;
   pane(dx,bottom+roof/2,.099,w*.17,roof,.018,[.19,.29,.37],ridge?15:0);
  }
  pane(0,bottom+.08,.121,w,.12,.012,ridge?[.21,.34,.39]:[.31,.47,.51],ridge?15:.16);
  for(let i=0;i<4;i++){
   const dx=-w*.37+i*w*.25,roof=Math.max(.16,.48+((viewSeed+i*19)%7)*.13-altitude*.63),width=w*(i%2?.17:.13);
   pane(dx,bottom+roof/2,.14,width,roof,.025,[.105,.19,.26],ridge?15:0);
   if(roof>.45){pane(dx,bottom+roof*.58,.158,width*.48,.045,.008,i%2?WARM:COOL,ridge?16:.75);pane(dx,bottom+roof*.8,.158,width*.48,.035,.008,i%2?COOL:WARM,ridge?16:.65);}
  }
  if(ridge){
   for(let i=0;i<7;i++){
    const k=(viewSeed*31+i*37)%97,dx=(k/97-.5)*w*.85;
    const py=h*(.25+((i*11+viewSeed)%21)*.008),size=i%3?.017:.026;
    pane(dx,py,.083,size,size,.006,[.60,.76,.88],17);
   }
   const u=(viewSeed%3-1)*.24*w,tower=h*.52;
   pane(u,bottom+tower/2,.107,w*.055,tower,.012,[.085,.18,.24],15);
   pane(u,bottom+tower*.93,.116,w*.080,.044,.009,COOL,16);
   pane(u,bottom+tower+.10,.113,.018,.20,.012,[.34,.45,.49],15);
  }
  if(floor<4){pane(0,bottom+.025,.17,w,.035,.012,tint(WARM,.65),.3);for(const dx of [-w*.3,w*.22])pane(dx,bottom+.06,.18,.15,.035,.009,WHITE,.8);}
  for(const dx of [-w/2,0,w/2])pane(dx,0,.19,.055,h+.12,.095,METAL);
  for(const dy of [-h/2,h/2])pane(0,dy,.19,w+.12,.055,.095,WHITE);
  pane(0,-h/2-.09,.22,w+.26,.14,.25,WOOD);
  // Thin cool highlights imply glass; they do not veil the whole city view.
  pane(-w*.37,h*.2,.205,.025,h*.4,.008,[.52,.71,.77],4);
  pane(-w*.19,h*.37,.205,w*.26,.025,.008,[.52,.71,.77],4);
 }
 function areaSign(text,x,z,y=2.3,width=2.3){signs.push({text,x,y,z,yaw:0,width,kind:'area'});}
 function furniture(kind,x,z,w,d,height){fixtures.push({kind,x,z,width:w,depth:d,height});}
 function framedCounter(x,z,w=3.7,d=1.6,height=.96,finish=WOOD){
  obstacle(x,z,w,d);
  if(venueId==='atelier'||venueId==='archives'){
   const ledge=[.42,.51,.52],body=[.17,.28,.32],rim=[.55,.43,.29],hi=venueId==='atelier'&&x>0?[.71,.78,.75]:[.42,.68,.67];
   rounded(x,height-.06,z,w,.12,d,Math.min(.13,d*.19),ledge,9);
   for(const dx of [-w*.31,w*.31]){
    const base=venueId==='atelier'?w*.25:w*.33;
    box(x+dx,(height-.12)/2,z,base,height-.12,d*.82,body,9);
    box(x+dx,.056,z,base+.08,.112,d*.91,body,9);
   }
   box(x,height-.156,z+d*.408,w*.89,.026,.03,rim,.31);
   if(venueId==='atelier'&&x>0){
    rounded(x,.49,z+d*.40,w*.90,.46,.13,.052,body,9);
    rounded(x,.49,z+d*.425,w*.84,.37,.12,.045,rim,9);
    for(const u of [-.28,0,.28])box(x+w*u,.475,z+d*.463,.047,.09,.018,hi,.55);
   }else if(venueId==='archives')box(x,.61,z+d*.424,w*.54,.029,.025,hi,.4);
   furniture('counter',x,z,w,d,height);return;
  }
  box(x,height-.06,z,w,.12,d,finish,finish===WOOD?5:finish===METAL&&refinedSurfaces?9:ceramicSurfaces?8:7);
  for(const dx of [-w/2+.12,w/2-.12])for(const dz of [-d/2+.12,d/2-.12])box(x+dx,(height-.12)/2,z+dz,.085,height-.12,.085,METAL);
  box(x,.24,z,w-.28,.07,d-.22,finish);furniture('counter',x,z,w,d,height);
 }
 function memoryBank(x,z,w=3.5,h=2.45,rows=4,depth=.78){
  // Keep the old storage footprint; the structure is an open docking spine.
  obstacle(x,z,w,depth);
  const fragmentBay=type==='venue'&&canonicalVenue==='bibliotheque';
  const spine=x<0?[.21,.37,.38]:[.40,.43,.39],ledge=[.43,.52,.50],bronze=[.41,.31,.23];
  for(const dx of [-w*.43,w*.43]){
   if(fragmentBay){
    box(x+dx,h/2,z-.12,.18,h,depth*.63,spine,9);box(x+dx,.058,z,.30,.116,.65,bronze,9);
   }else{
    box(x+dx,h/2,z-.2,.09,h,.12,FRAME);cylinder(x+dx,.07,z,.21,.14,METAL,0,6);
   }
  }
  if(fragmentBay)box(x,h-.055,z,w,.11,depth*.71,ledge,9);
  else box(x,h-.05,z-.2,w,.1,.12,FRAME);
  for(let row=0;row<rows;row++){
   const y=.18+row*(h-.48)/rows;
   if(fragmentBay)box(x,y-.009,z,w*.99,.093,depth*.86,row%2?spine:ledge,9);
   else box(x,y,z,w*.94,.075,depth*.76,venueId==='archives'?[.36,.46,.46]:FRAME,venueId==='archives'?9:0);
   for(const [j,dx] of (fragmentBay?[-w*.31,w*.31]:[-w*.31,0,w*.31]).entries())memoryCartridge(x+dx,y+.04,z,.86,((j+row)%3)?PHOTON:p.second);
  }
  if(fragmentBay)prismFrame(x,1.55,z+.24,.95,.9);
  furniture('memory-bank',x,z,w,depth,h);
 }
 function projectionBench(x,z){
  obstacle(x,z,3.8,1.5);const supportCollider=colliders.length-1;
  const graphite=[.18,.31,.32],edge=[.42,.54,.51],weave=[.34,.49,.46];
  box(x,.065,z,3.58,.13,1.31,graphite,9);
  for(const dx of [-1.42,1.42])box(x+dx,.25,z,.35,.32,1.04,graphite,9);
  rounded(x,.48,z,3.64,.13,1.34,.10,edge,9);
  for(const dx of [-1.1,0,1.1]){
   rounded(x+dx,.66,z-.04,1.02,.25,.97,.14,weave,6);
   rounded(x+dx,1.04,z+.57,.94,.65,.15,.055,graphite,9);
   box(x+dx,1.06,z+.48,.78,.45,.036,weave,6);
   box(x+dx,1.30,z+.463,.72,.028,.012,edge,9);
  }
  // Two low projector arms stay inside the seat footprint and below eyeline.
  for(const dx of [-1.72,1.72]){box(x+dx,.76,z-.08,.1,.58,.11,METAL);cylinder(x+dx,1.07,z-.08,.13,.07,PHOTON,.46,6);}
  furniture('projection-bench',x,z,3.8,1.5,1.37);
  return {supportCollider,seatHeight:.785};
 }
 // These envelopes are authored independently of the legacy 16 × 20 rooms.
 // Furniture is placed at its real size; only architectural spans follow the walls.
 function authoredVenueShell(){
  const a=architecture,w=roomWidth,d=roomDepth,h=a.ceiling,hw=w/2,hd=d/2;
  const wall=a.wall,floorColor=a.floor,wm=venueId==='bibliotheque'?10:venueId==='hopital'?8:7;
  box(0,-.13,0,w+.5,.26,d+.5,floorColor,a.finish==='wood'?5:wm);
  box(0,.012,0,w-.1,.025,d-.1,floorColor,a.finish==='wood'?5:wm);
  block(-hw-.15,h/2,0,.3,h,d+.6,wall,wm);block(hw+.15,h/2,0,.3,h,d+.6,wall,wm);
  block(0,h/2,-hd-.15,w,h,.3,wall,wm);
  const flank=(w-3.4)/2;
  for(const side of [-1,1])block(side*(1.7+flank/2),h/2,hd+.15,flank,h,.3,wall,wm);
  box(0,h-.24,hd+.15,3.4,.48,.3,wall,wm);box(0,h+.07,0,w+.6,.14,d+.6,tint(WHITE,.84),7);
  for(const side of [-1,1])box(side*(hw-.07),.09,0,.12,.18,d,METAL);
  box(0,.09,-hd+.06,w-.1,.18,.12,METAL);
  for(const x of [-1.72,1.72])box(x,1.45,hd-.15,.18,2.9,.22,FRAME);
  box(0,2.94,hd-.15,3.62,.18,.22,FRAME);box(0,.015,hd-.28,3.2,.025,.4,METAL);box(0,2.94,hd-.3,3.2,.035,.035,WARM,.7);
  const window=(x,z,side,width,height)=>{const start=ops.length;panorama(x,z,side,width,height);const dy=Math.min(2.75,h-height/2-.3)-3.05;for(let i=start;i<ops.length;i++)ops[i][1][1]+=dy;};
  if(venueId==='cafe'){
   for(let row=0;row<14;row++)box(0,.029,-6.5+row,w-.12,.012,.018,tint(floorColor,.76),5);
   window(hw-.08,1.6,1,7.1,1.9);
   for(const x of [-3.8,3.8])for(const z of [-1.3,2.6])pendant(x,z);
   // A low curved-looking soffit follows the L counter, not a warehouse beam.
   box(-2.9,h-.24,-5.35,4.7,.28,1.4,WOOD);box(-5.02,h-.24,-4.25,.46,.28,2.6,WOOD);
   box(-2.9,h-.4,-5.05,4.4,.035,.08,WARM,.7);
  }else if(venueId==='atelier'){
   for(const z of [-6.7,0,6.7]){box(0,h-.3,z,w,.4,.2,METAL);for(const x of [-5.8,5.8]){box(x,h-.56,z,3.7,.12,.38,DARK);box(x,h-.63,z,3.4,.025,.22,COOL,1.05);}}
   // Full-height columns and a high maintenance gantry make the volume legible.
   for(const x of [-8.75,8.75]){box(x,h/2,0,.25,h,.3,METAL);box(x,h-.55,0,.3,.32,d-.4,METAL);}
   box(0,4.9,-6.85,16,.2,.26,METAL);for(const x of [-6.8,6.8])box(x,5.24,-6.85,.08,.5,.08,PHOTON,.46);
   for(const x of [-4,4])box(x,.03,0,.025,.015,d-.2,tint(floorColor,.75),7);
   window(-hw+.08,2.4,-1,5,2.4);window(hw-.08,2.4,1,5,2.4);
   furniture('high-workshop-gantry',0,-6.85,16,.26,5.5);
  }else if(venueId==='hopital'){
   for(const x of [-6,0,6])for(const z of [-7,0,7]){box(x,h-.055,z,1.7,.08,.78,WHITE,8);box(x,h-.104,z,1.54,.018,.64,COOL,1.05);}
   window(-hw+.08,5,-1,3.8,1.3);window(-hw+.08,-5.7,-1,3.3,1.05);
   box(5.8,.033,3.2,4.4,.025,9,[.43,.54,.53],8);
   for(const x of [-hw+.1,hw-.1])box(x,1.03,0,.1,.1,d-.2,[.25,.53,.54]);
  }else{
   // Four stepped rib vaults cap the separate memory alcoves.
   for(const z of [-8.9,-4.6,-.3,4]){
    box(-6.78,2.04,z,.18,4.08,.17,FRAME);box(-5.76,4.01,z,2.2,.16,.18,FRAME);
    box(-4.74,3.83,z,.16,.36,.18,FRAME);box(-3.77,3.65,z,2,.13,.18,FRAME);box(-4.73,3.57,z,1.9,.035,.08,PHOTON,.46);
   }
   for(const z of [-7,0,7]){box(0,h-.13,z,2.7,.12,.42,FRAME);for(const x of [-.85,0,.85])cylinder(x,h-.22,z,.23,.06,PHOTON,.46,6);}
   box(4.8,.035,4.6,4.2,.045,6.2,[.18,.32,.37],10);window(hw-.08,4,1,6.5,1.9);
  }
 }
 function publicUtilities(){
  function drinkingFountain(x,z){
   obstacle(x,z,.88,.64);box(x,.53,z,.65,1.06,.52,WHITE,8);box(x,.12,z,.86,.18,.65,FRAME,9);
   // Hexagonal basin, inset water, gooseneck and separate bottle-refill nozzle.
   cylinder(x,1.05,z,.43,.12,venueId==='bar'?[.32,.56,.52]:[.35,.55,.63],8,6);cylinder(x,1.116,z,.31,.025,[.1,.4,.49],4,6);
   box(x-.22,1.33,z-.15,.06,.46,.06,METAL,9);box(x-.09,1.55,z-.15,.32,.06,.06,METAL,9);
   cylinder(x+.04,1.48,z-.15,.035,.12,PHOTON,.46,6);
   box(x,1.02,z-.29,.52,.08,.07,PHOTON,.46);box(x,.65,z+.275,.24,.32,.035,DARK);
   cylinder(x,.67,z+.303,.08,.025,PHOTON,.46,6);furniture('drinking-fountain',x,z,.88,.64,1.58);
   hotspots.push({id:`${venueId}-water`,kind:'water',networkTap:true,publicFountain:['cantine','gare'].includes(venueId),label:'Utiliser l’abreuvoir',x,z:z+1.1,interactionAnchor:{x,y:1.3,z}});
   station(x,z+1.1,Math.PI,'drink-water',['food-water'],{id:venueId+':water'});
  }
  function sanitaryPod(x,z){
   // Preserve a walkable approach and the exact Café fixture dimensions.
   const name={bar:'du Virage',bibliotheque:'de la bibliothèque',hopital:'de l’hôpital'}[venueId];
   if(name){
    const id=venueId==='bar'?'virage-wc':venueId+'-wc';
    addPrivacyCabin({id,hotspotId:venueId+'-toilet',name,x,z});
   }else{
    block(x,1.3,z-.94,2.55,2.6,.14,WHITE,8);block(x-1.3,1.3,z-.1,.14,2.6,1.82,WHITE,8);
    box(x,2.62,z-.1,2.7,.08,1.95,FRAME,9);box(x,2.55,z+.8,2.3,.03,.06,PHOTON,.46);
    sharedToilet(x,z+.08,0,{x,z,w:.88,d:1.22});
   }
   // Hand basin is physical furniture; no wash action is advertised where unavailable.
   obstacle(x+.86,z-.45,.65,.55);basinMeshes.push({x:x+.86,z:z-.45,turn:0});
   if(privacyCabin)furniture('sanitary-pod',x,z,3.72*privacyCabin.sx,2.64*privacyCabin.sz,2.90);else furniture('sanitary-pod',x,z,2.7,1.95,2.66);furniture('hand-basin',x+.86,z-.45,.65,.55,1.32);
   if(!privacyCabin)areaSign('SANITAIRES',x,z-.85,2.15,1.9);
   hotspots.push({id:`${venueId}-toilet`,kind:'toilet',label:'Utiliser les sanitaires',x,z:privacyCabin?.outside.z??z+1.45,interactionAnchor:{x,y:privacyCabin?.55:.78,z:privacyCabin?z+.03:z+.18}});
  }
  if(venueId==='cantine')drinkingFountain(5.6,7.25);
  else if(venueId==='gare')drinkingFountain(3.5,6.5);
  else if(venueId==='cafe'){sanitaryPod(4.4,-5.35);drinkingFountain(1.05,-6.35);}
  else if(venueId==='bar'){sanitaryPod(5.75,7.2);drinkingFountain(-6.2,6.4);}
  else if(venueId==='bibliotheque'){sanitaryPod(-5.03,8.1);drinkingFountain(5.6,8.55);}
  else if(venueId==='hopital')sanitaryPod(-6.3,7.1);
 }
 function authoredStationApproaches(){
  const clear=(p,skip=-1)=>Math.abs(p.x)<=roomWidth/2-.33&&Math.abs(p.z)<=roomDepth/2-.33&&!colliders.some((c,i)=>i!==skip&&intersects(p,c,.33));
  for(const s of activityStations){
   if(!Number.isInteger(s.supportCollider)){s.approach=clear(s)?[{x:s.x,z:s.z}]:[];continue;}
   for(const reach of [.95,1.2,.72]){
    for(let i=0;i<16;i++){
     const angle=s.heading+Math.PI+i*Math.PI/8,p={x:s.x+Math.sin(angle)*reach,z:s.z+Math.cos(angle)*reach};
     if(clear(p)&&Array.from({length:25},(_,j)=>({x:s.x+(p.x-s.x)*j/24,z:s.z+(p.z-s.z)*j/24})).every(q=>clear(q,s.supportCollider)))s.approach.push(p);
    }
    if(s.approach.length)break;
   }
  }
 }
 function authoredCirculation(){
  const points=[],front=roomDepth/2-1.25,back=-roomDepth/2+1.25;
  // Keep a central egress lane. Compact rooms use more short columns, never
  // pretend that the legacy 52 coordinates fit through their new furniture.
  const columns=venueId==='cafe'?[-1.05,1.05,-1.9,1.9,-2.75,2.75]:venueId==='bar'?[-2.05,2.05,-2.95,2.95,-1.65,1.65]:[-2.05,2.05,-2.95,2.95,-1.15,1.15];
  for(const x of columns)for(let z=front;z>=back;z-=.9){
   const p={x,z:Number(z.toFixed(4)),heading:x<0?Math.PI/2:-Math.PI/2};
   if(Math.hypot(x-exit.x,p.z-exit.z)<1.6||colliders.some(c=>intersects(p,c,.33)))continue;
   points.push(p);
  }
  return points;
 }
 function venueShell(){
  if(distinctEnvelope){authoredVenueShell();return;}
  const a=architecture,h=a.ceiling,kind=a.kind,wall=a.wall||tint(p.wall,1.08),floorColor=a.floor||(a.finish==='wood'?[.36,.27,.19]:a.finish==='carpet'?[.18,.2,.24]:[.38,.42,.4]);
  const floorMaterial=ceramicSurfaces?8:7,wallMaterial=kind==='mnemonotheque'?10:kind==='clinic'?8:7;
  box(0,-.13,0,16.5,.26,20.5,floorColor,a.finish==='wood'?5:floorMaterial);
  // The floor is continuous across the width: there is no painted center corridor.
  if(a.finish==='wood')for(let row=0;row<19;row++){
   box(0,.009,-9.45+row*1.05,15.9,.018,1.025,tint(floorColor,1+(row%3)*.035),5);
   for(const x of [-5.3+(row%2)*1.7,1.5+(row%2)*1.7])box(x,.022,-9.45+row*1.05,.018,.008,1.02,tint(floorColor,.75),5);
  }else if(a.finish==='tile'){
   for(let x=-7;x<8;x+=2)box(x,.008,0,.02,.014,19.9,tint(floorColor,.78),7);
   for(let z=-9;z<10;z+=2)box(0,.008,z,15.9,.014,.02,tint(floorColor,.78),7);
  }else if(a.finish==='concrete'){
   for(const z of [-5,0,5])box(0,.008,z,15.9,.016,.022,tint(floorColor,.75),7);
   for(const x of [-4,4])box(x,.008,0,.022,.016,19.9,tint(floorColor,.75),7);
  }else if(a.finish==='carpet')box(0,.012,0,15.9,.025,19.9,floorColor,6);
  else box(0,.012,0,15.9,.025,19.9,floorColor,floorMaterial);
  block(-8.15,h/2,0,.3,h,20.6,wall,wallMaterial);block(8.15,h/2,0,.3,h,20.6,wall,wallMaterial);
  if(venueId==='fabrique'&&options?.cityRenovationWindow===true){
   // Cut the central rear-wall bay between the two existing shelves (inner
   // faces at x=±4.05). Keep the original full barrier at the glazing plane.
   const bayW=3.7,bayH=2.05,bayY=3.05,wallZ=-10.15,wing=(16-bayW)/2;
   const sill=bayY-bayH/2,head=bayY+bayH/2;
   obstacle(0,wallZ,16,.3);
   for(const side of [-1,1])box(side*(bayW+wing)/2,h/2,wallZ,wing,h,.3,wall,wallMaterial);
   box(0,sill/2,wallZ,bayW,sill,.3,wall,wallMaterial);
   box(0,(head+h)/2,wallZ,bayW,h-head,.3,wall,wallMaterial);
   // The interiors render alone. Recess the existing low-cost simulated
   // skyline into the actual cutout and catch cool exterior light at the sill.
   panorama(0,wallZ-.06,0,bayW-.14,bayH-.14);
   box(0,sill+.015,wallZ+.27,bayW-.24,.028,.13,[.53,.77,.86],.55);
  }else block(0,h/2,-10.15,16,h,.3,venueId==='vetements'&&options?.vestiairePaint?.wall||wall,wallMaterial);
  for(const x of [-4.85,4.85])block(x,h/2,10.15,6.3,h,.3,wall,wallMaterial);
  box(0,h-.24,10.15,3.4,.48,.3,wall,wallMaterial);box(0,h+.07,0,16.6,.14,20.6,tint(WHITE,kind==='cinema'?.27:.84),7);
  for(const x of [-7.93,7.93])box(x,.09,0,.12,.18,20,METAL);
  box(0,.09,-9.94,15.9,.18,.12,METAL);
  const frame=['coffeehouse','library','archive','bakery','secondhand','clothing'].includes(kind)?WOOD:METAL;
  for(const x of [-1.72,1.72])box(x,1.45,9.85,.18,2.9,.22,frame);
  box(0,2.94,9.85,3.62,.18,.22,frame);box(0,.015,9.72,3.2,.025,.4,METAL);
  box(0,3.18,9.78,1.1,.22,.06,DARK);box(0,3.18,9.73,.8,.07,.025,COOL,.8);
  // Several useful lighting types, each mounted to the actual room ceiling.
  if(kind==='mnemonotheque'){
   for(const z of [-7,0,7]){box(0,h-.13,z,2.7,.12,.42,FRAME);for(const x of [-.85,0,.85])cylinder(x,h-.22,z,.23,.06,PHOTON,.46,6);}
  }else if(['clinic','classroom','grocer','laundry'].includes(kind)){
   for(const x of [-5,1,5])for(const z of [-6.5,1.1,6.6]){box(x,h-.055,z,1.7,.08,.78,WHITE,7);box(x,h-.104,z,1.54,.018,.64,COOL,1.05);}
  }else if(['repairshop','fabrication','recycling','station','market'].includes(kind)){
   for(const z of [-7,0,7]){box(0,h-.25,z,16,.36,.18,METAL);for(const x of [-5.8,5.8]){box(x,h-.47,z,3.7,.12,.38,DARK);box(x,h-.54,z,3.4,.025,.22,COOL,1.05);}}
   for(const x of [-7.5,7.5]){box(x,h-.34,0,.28,.28,19.6,METAL);for(const z of [-8,-4,0,4,8])box(x,h-.34,z,.36,.36,.07,WHITE);}
  }else if(['cinema','studio','arcade'].includes(kind)){
   for(const x of [-7.8,7.8])for(const z of [-6,-2,2,6]){box(x,h*.5,z,.16,h*.7,1.6,tint(p.cloth,.5),6);box(x-Math.sign(x)*.1,.22,z,.035,.06,1.3,COOL,.7);}
   for(const z of [-6,0,6]){box(0,h-.1,z,4,.12,.22,DARK);box(0,h-.18,z,3.6,.025,.07,WARM,.6);}
  }else{
   for(const x of [-5.7,5.7])for(const z of [-5.8,2.2])pendant(x,z,true);
   for(const z of [-6,0,6]){box(0,h-.12,z,15.8,.2,.16,frame);box(0,h-.24,z,2.6,.025,.12,COOL,.7);}
  }
  // Windows follow the use of the space. The cinema, shelves and blackboard do
  // not all inherit the same four windows behind their equipment.
  const window=(x,z,side,w,height)=>{const start=ops.length;panorama(x,z,side,w,height);const dy=Math.min(2.75,h-height/2-.3)-3.05;for(let i=start;i<ops.length;i++)ops[i][1][1]+=dy;};
  if(['clinic','classroom','grocer','laundry','bakery','recycling'].includes(kind)){
   window(-7.92,5,-1,4.4,1.3);if(kind==='clinic')window(-7.92,-5.7,-1,3.3,1.05);
  }else if(['mnemonotheque','coffeehouse','archive','clothing'].includes(kind))window(7.92,2.8,1,7.3,1.9);
  else if(['cinema','studio','arcade'].includes(kind)){box(-7.91,2.7,8,.045,.7,1.1,DARK);box(-7.88,2.7,8,.025,.52,.92,[.34,.5,.53],4);}
  else if(['greenhouse','lookout','observatory'].includes(kind)){
   for(const side of [-1,1])window(side*7.92,0,side,12,3.3);window(0,-9.84,0,12,3.3);
   for(const x of [-6,-3,0,3,6]){box(x,h-.2,0,.12,.2,20,WOOD);box(x,h-.32,0,.035,.025,19.5,COOL,.5);}
  }else window(-7.92,4.5,-1,5,1.8);
  // All public rooms have a subdued warm threshold, never a shared central kiosk.
  box(0,2.94,9.7,3.2,.035,.035,WARM,.7);
  if(!['coffeehouse','library','archive','bakery','secondhand','clothing'].includes(kind))box(0,.027,9.55,3.15,.035,.28,WOOD);
  if(kind==='clinic'){
   box(5.8,.03,3.2,4,.03,9,[.43,.54,.53],8);
   for(const x of [-7.9,7.9]){box(x,1.03,0,.1,.1,19.8,[.25,.53,.54]);box(x,.97,0,.09,.022,19.8,WHITE);}
  }else if(kind==='coffeehouse'){
   for(let i=0;i<15;i++)box(-7.9,1.1,-8.5+i*.65,.08,2.2,.12,WOOD);
   box(5.75,.035,2.5,4.1,.04,8.5,[.31,.21,.17],6);
  }else if(kind==='classroom'){
   for(const z of [-3.1,3.7]){box(7.9,2.1,z,.1,1.25,3.5,WOOD);for(let i=0;i<4;i++)box(7.83,2.1,z-1.2+i*.8,.025,.8,.58,PALETTES[i].cloth,6);}
  }else if(kind==='mnemonotheque'){
   // Asymmetric overhead rails link capsule bays to the projection alcove.
   // These are new open structures, not a painted library ceiling.
   for(const z of [-8.9,-4.6,-.3,4]){
    box(-7.78,2.04,z,.18,4.08,.17,FRAME);box(-6.76,4.01,z,2.2,.16,.18,FRAME);
    box(-5.74,3.83,z,.16,.36,.18,FRAME);box(-4.77,3.65,z,2,.13,.18,FRAME);
    box(-5.73,3.57,z,1.9,.035,.08,PHOTON,.46);
   }
   box(5.8,.035,4.6,4.2,.045,6.2,[.18,.32,.37],10);
   for(const x of [4,7.6])box(x,.062,4.6,.045,.015,5.7,PHOTON,.35);
   for(const z of [-6.8,-2.4,2]){
    cylinder(5.8,4.05,z,.65,.12,FRAME,0,6);cylinder(5.8,3.97,z,.44,.035,PHOTON,.46,6);
   }
  }else if(kind==='dininghall')for(const z of [-6,0,6])for(const x of [-5.8,5.8])box(x,h-.32,z,3.7,.12,1.6,tint(p.cloth,.85),6);
  else if(kind==='gallery')for(const z of [-5,2]){box(0,h-.1,z,14,.08,.09,METAL);for(const x of [-5.8,5.8])cylinder(x,h-.28,z,.12,.3,WHITE,0,8);}
  else if(kind==='grocer')for(let i=0;i<11;i++)box(7.9,1.3,2+i*.55,.08,2.6,.1,WOOD);
 }
 function shell(){
  if(type==='venue'){venueShell();return;}
  const domestic=type==='apartment',floorColor=domestic?[.40,.29,.21]:[.28,.34,.36];
  box(0,-.13,0,16.5,.26,20.5,floorColor,domestic?5:7);
  // Broad laid surfaces, restrained joints and a legible uninterrupted main aisle.
  for(const x of [-5.05,5.05])for(let row=0;row<10;row++)box(x,.004,-9+row*2,5.8,.018,1.975,tint(floorColor,1+(row%3)*.055),domestic?5:7);
  box(0,.006,0,3.2,.024,20,domestic?floorColor:[.37,.43,.44],domestic?5:7);
  for(let z=-9;z<10;z+=2)box(0,.02,z,3.15,.008,.025,domestic?tint(floorColor,.82):[.22,.29,.31],domestic?5:7);
  if(!domestic)for(const x of [-1.64,1.64])box(x,.02,0,.045,.015,20,tint(p.second,.65));
  block(-8.15,2.65,0,.3,5.3,20.6,p.wall);block(8.15,2.65,0,.3,5.3,20.6,p.wall);block(0,2.65,-10.15,16,5.3,.3,p.wall);
  for(const x of [-4.85,4.85])block(x,2.65,10.15,6.3,5.3,.3,p.wall);
  box(0,4.37,10.15,3.4,1.86,.3,p.wall);box(0,5.37,0,16.6,.2,20.6,tint(WHITE,.72),7);
  for(const x of [-7.94,7.94]){
   const side=Math.sign(x);
   box(x,.47,0,.08,.94,20,tint(p.wall,.7),7);box(x-side*.04,.98,0,.08,.045,20,WOOD);
   box(x-side*.025,.12,0,.12,.18,20,METAL);box(x,4.96,0,.12,.18,20,WOOD);
   box(x-side*.04,5.08,0,.07,.035,19.8,WARM,.75);
   for(const zz of [-6,6]){
    box(x-side*.04,2.7,zz,.045,2.8,4.7,tint(p.wall,1.1),7);
    for(const dz of [-2.4,2.4])box(x-side*.08,2.7,zz+dz,.06,2.85,.045,WOOD);
    box(x-side*.08,4.14,zz,.06,.045,4.85,WOOD);
    box(x-side*.11,2.7,zz,.09,.68,.24,METAL);sphere(x-side*.2,2.8,zz,.13,WARM,1.1);
   }
  }
  box(0,.47,-9.94,15.8,.94,.08,tint(p.wall,.7),7);box(0,.97,-9.89,15.8,.045,.1,WOOD);
  for(const x of [-4.85,4.85]){box(x,.47,9.94,6.3,.94,.08,tint(p.wall,.7),7);box(x,.97,9.88,6.3,.045,.1,WOOD);}
  for(const z of [-9.91,9.91]){box(0,4.97,z,15.8,.15,.1,WOOD);box(0,5.08,z,15.7,.025,.06,WARM,.75);}
  // The return doorway remains physically open, with no invisible exit barrier.
  for(const x of [-1.72,1.72]){box(x,1.7,9.85,.2,3.4,.25,METAL);box(x,1.7,9.7,.045,3.2,.035,COOL,.8);}
  box(0,3.43,9.85,3.64,.18,.25,METAL);box(0,3.43,9.7,3.34,.04,.035,COOL,.8);box(0,.025,9.7,3.2,.03,.45,p.accent,.25);
  for(const z of [-7,-1,5]){box(0,5.18,z,6.8,.1,.65,METAL);box(0,5.115,z,6.3,.025,.22,COOL,1.1);}
  for(const x of [-5.5,5.5])panorama(x,-9.84);
  if(domestic){
   // A walkable glazed loggia inside the room envelope, not a route out
   // onto decorative street balconies. The original rear barrier remains.
   const view=hash(residentId)%4,rail=[[.26,.65,.61],[.68,.44,.31],[.50,.46,.70],[.44,.62,.75]][view];
   rounded(0,.024,-8.48,4.82,.045,2.32,.52,tint(rail,.58),12);
   panorama(0,-9.82,0,4.46,2.99,2.63,true);
   if(options.privateBalcony){
    box(0,1.42,-9.65,1.74,2.84,.15,[.13,.25,.29],9);
    for(const x of [-.91,.91])box(x,1.42,-9.53,.079,2.85,.12,[.35,.48,.51],21);
    box(0,2.86,-9.53,1.9,.054,.17,[.22,.83,.88],1.23);
    hotspots.push({id:'private-balcony',kind:'private-balcony',label:'Ouvrir la porte du balcon',x:0,z:-8.76});
   }

   const unit=building.doorNumbers?.apartments?.[residentId];
   if(Number.isInteger(unit)){
    const label='Porte '+unit+' · Niveau '+floor;
    box(0,4.53,-9.83,2.7,.29,.10,p.wall,9);
    areaSign(label,0,-9.765,4.53,2.61);
   }
   for(const x of [-2.29,2.29]){
    box(x,2.60,-9.51,.13,3.14,.18,METAL,9);
    box(x,2.58,-9.41,.043,3.05,.025,rail,.65);
   }
   rounded(0,1.04,-9.73,4.64,.10,.13,.056,rail,9);
   rounded(0,4.23,-9.55,4.89,.16,.43,.16,p.wall,12);
   rounded(0,4.14,-9.45,4.48,.022,.12,.05,p.accent,.65);
   for(const x of [-1.77,1.77]){
    for(let i=0;i<4;i++)box(x+(i-1.5)*.11,.055,-9.13,.024,.009,.69,rail,.38);
   }

  }
  if(!domestic&&options.privateBalcony){
   box(0,1.27,-9.64,1.71,2.54,.14,[.14,.26,.29],9);
   box(0,2.56,-9.54,1.81,.065,.15,[.21,.84,.88],1.22);
   hotspots.push({id:'private-balcony',kind:'private-balcony',label:'Ouvrir la porte du balcon',x:0,z:-8.76});
  }
  for(const side of [-1,1])panorama(side*7.92,0,side,4.4,2.35);
  for(const x of [-5.8,5.8])pendant(x,3.5,true);
  if(!domestic)for(const x of [-1.25,1.25])for(let z=-4;z<8;z+=2)box(x,.03,z,.025,.015,.38,p.accent,.35);
  for(let i=0;i<7;i++)box(-1.3+i*.43,3.95,9.91,.23,.2,.04,((seed>>>i)&1)?p.accent:p.second,.6);
 }
 function floorNumber(value,x,y,z,scale=.16,color=WHITE){
  const digits=String(value),segments=['abcedf','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
  // a/d are the top/bottom bars; b/c right, e/f left, g center.
  const lines={a:[0,.5,.6,.09],b:[.3,.25,.09,.5],c:[.3,-.25,.09,.5],d:[0,-.5,.6,.09],e:[-.3,-.25,.09,.5],f:[-.3,.25,.09,.5],g:[0,0,.6,.09]};
  for(let i=0;i<digits.length;i++)for(const segment of segments[Number(digits[i])]){
   const [dx,dy,w,h]=lines[segment],cx=x+(i-(digits.length-1)/2)*scale*.9;
   box(cx+dx*scale,y+dy*scale,z,w*scale,h*scale,.008,color,.6);
  }
 }
 function elevatorDoor(x=0,z=-9.7){
  box(x,2,z,3.1,4,.24,METAL);for(const dx of [-.73,.73])box(x+dx,1.9,z+.16,1.38,3.7,.08,[.25,.33,.38]);
  box(x,3.98,z+.25,3.3,.11,.06,p.accent,1.4);screen(x+2.1,1.7,z,.38,.55);
  box(x,4.23,z+.21,.95,.4,.06,DARK);floorNumber(floor,x,4.23,z+.25,.23,p.accent);
  hotspots.push({id:'elevator',kind:'elevator',floor,label:'Entrer dans la cabine de l’ascenseur',x:0,z:-5});
 }
 function avenueStairs(){
  if(!building.avenueStairs)return;
  const rises=[[1,'Monter',p.accent],[-1,'Descendre',p.second]];
  for(const [direction,word,tone] of rises){
   const next=floor+direction;
   if(next<0||next>building.floorCount)continue;
   const x=direction*2.38,z=4.88,stepDepth=.215;
   block(x,.14,z,.99,.28,1.62,FRAME,9);
   for(let i=0;i<7;i++){
    const depth=z+(3-i)*stepDepth,y=.28+(direction>0?i:6-i)*.138;
    box(x,y-.078,depth,1.00,.157,.228,[.24,.31,.335],18);
    box(x,y+.002,depth+.097,.98,.012,.028,tone,.48);
   }
   for(const side of [-1,1]){
    box(x+side*.56,.74,z+.615,.045,1.02,.045,METAL,9);
    box(x+side*.56,1.10,z-.52,.047,1.64,.041,METAL,9);
    box(x+side*.56,1.16,z,.047,.046,1.46,METAL,21);
   }
   signs.push({text:word+' · '+(next?'étage '+next:'hall'),x,y:1.89,z:z-.66,yaw:0,width:1.53});
   hotspots.push({id:'avenue-stairs-'+direction,kind:'avenue-stairs',x:x*.64,z:z+.79,label:word+' par l’escalier · '+(next?'étage '+next:'hall (RDC)'),nextFloor:next});
  }
 }
 function lobby(){
  const plan=hash(building.id)%4;
  if(plan===0){sofa(-5.75,4.7);table(-5.75,2.35);desk(5.8,3.5);plant(-6.5,7.7,1.15);plant(6.5,7.7,1.05);}
  else if(plan===1){for(const x of [-5.8,5.8]){bench(x,5);plant(x,.7,1.6);box(x,3.8,.7,3.5,.15,3.2,WOOD);}for(const z of [-3.2,-6.5])bench(-5.8,z);screen(5.8,2.4,-4,2.7,1.7);}
  else if(plan===2){desk(-5.8,4.7,1);sofa(5.8,4.8);shelf(-5.8,-4.8,true);table(5.8,-1,true);art(5.8,2.8,-9.5);plant(6.7,7.6);}
  else{for(const x of [-5.8,5.8]){bench(x,6);block(x,.6,-1.2,2.2,1.2,2.2,WHITE);sphere(x,1.8,-1.2,.55,x<0?p.accent:p.second,.5);art(x,3.1,-9.5);}plant(-6.7,3);plant(6.7,3);}
  for(const x of [-5.8,5.8])for(let r=0;r<3;r++)for(let c=0;c<4;c++){
   box(x-1.3+c*.85,1.1+r*.62,-9.65,.75,.52,.35,METAL);box(x-1.3+c*.85,1.1+r*.62,-9.45,.55,.055,.035,p.accent,.6);
  }
  avenueStairs();
  // A real elevator, not a painted doorway used as a direct room teleport.
  elevatorDoor();
  hotspots.push({id:'directory',kind:'directory',label:'Consulter l’annuaire des étages',x:3.2,z:7.1});
 }
 function landing(){
  const info=getBuildingFloors(building,residents)[floor],theme=(hash(building.id)+floor)%FLOOR_THEMES.length;
  // Doors line the side walls. Their standing points stay inside the clear aisle.
  info.rooms.forEach((selection,i)=>{
   const side=i%2?1:-1,z=-8+Math.floor(i/2)*3.1,x=side*7.82;
   box(x,1.7,z,.16,3.4,2.3,tint(p.cloth,.7));for(const dz of [-1.22,1.22])box(x-side*.08,1.7,z+dz,.12,3.5,.09,p.accent,1);
   box(x-side*.08,3.46,z,.12,.12,2.53,p.accent,1.1);sphere(x-side*.16,1.5,z+.7,.07,p.second,.5);
   for(let j=0;j<3;j++)box(x-side*.13,2.45+j*.16,z,.035,.05,.9-j*.2,WHITE,.4);
   if(selection.doorNumber){box(x-side*.16,2.78,z,.06,.48,.95,FRAME,9);signs.push({text:String(selection.doorNumber),x:x-side*.2,y:2.78,z,yaw:-side*Math.PI/2,width:1.1});}
   hotspots.push({id:`door-${selection.venueId||selection.residentId||'lobby'}`,kind:'room',label:selection.label,floor,selection:{...selection},x:side*3.2,z});
  });
  if(theme===0){shelf(-5.8,3,true);sofa(5.8,5.2);table(5.8,2.7);}
  else if(theme===1){for(const x of [-5.8,5.8]){block(x,.25,4,3.5,.5,2.6,WOOD);plant(x,4,1.5);bench(x,7);}}
  else if(theme===2){desk(-5.8,3,1);block(5.8,.75,4,3.4,1.5,2.2,WOOD);for(let j=0;j<5;j++)cylinder(4.6+j*.6,1.7,4,.16,.35,PALETTES[j].accent);}
  else if(theme===3){sofa(-5.8,4.7);block(5.8,.75,4.5,3.3,1.5,1.2,DARK);for(let i=0;i<12;i++)box(4.4+i*.25,1.55,4.9,.2,.05,.4,i%3?WHITE:DARK);box(5.8,2,4.35,3.3,.4,.1,WOOD);}
  else if(theme===4){for(const x of [-5.8,5.8]){sofa(x,4.7);plant(x,1.3);rug(x,4.7);}}
  else{for(const x of [-5.8,5.8]){block(x,.6,3.3,2,1.2,2,WHITE);sphere(x,1.6,3.3,.45,x<0?p.accent:p.second);bench(x,7);}}
  avenueStairs();
  elevatorDoor();
  for(const bridge of building.skybridges||[])if(bridge.floor===floor){
   box(0,1.47,-9.72,3.32,2.94,.14,[.11,.25,.30],9);
   for(const side of [-1,1])box(side*1.61,1.49,-9.57,.08,2.92,.12,[.17,.86,.84],1.24);
   box(0,2.94,-9.57,3.25,.072,.13,[.16,.86,.82],1.2);
   signs.push({text:bridge.label+' → '+bridge.to,x:0,y:3.03,z:-9.53,yaw:0,width:4.9});
   hotspots.push({id:bridge.id,kind:'bridge-entry',label:bridge.label+' → '+bridge.to,bridgeId:bridge.id,x:0,z:-8.76});
  }
  hotspots.push({id:'shared-leisure',kind:'leisure',label:floor===building.floorCount?'Profiter du panorama du dernier étage':`Profiter de l’espace commun : ${FLOOR_THEMES[theme].toLowerCase()}`,x:theme===0?3.2:-3.2,z:5});
  if(theme===4)hotspots.push({id:'shared-rest',kind:'rest',label:'Se reposer au salon de l’étage',x:3.2,z:5});
 }
 function elevator(){
  // Compact 8 x 9 m cabin inside the existing room coordinate system.
  box(0,-.1,5.2,8.4,.2,9.7,METAL);box(0,.015,5.2,7.7,.025,8.8,[.31,.37,.39],7);box(0,.033,5.2,6.6,.012,7.7,[.43,.47,.45],7);for(const x of [-3.35,3.35])box(x,.04,5.2,.04,.015,7.8,p.second);for(const z of [1.3,9.1])box(0,.04,z,6.7,.015,.04,p.second);
  block(-4.1,2.4,5.25,.2,4.8,9.9,METAL);block(4.1,2.4,5.25,.2,4.8,9.9,METAL);block(0,2.4,.4,8.4,4.8,.2,METAL);
  for(const x of [-2.9,2.9])block(x,2.4,10.1,2.2,4.8,.2,METAL);box(0,4.15,10.1,3.7,1.3,.2,METAL);box(0,4.9,5.2,8.4,.2,9.9,tint(WHITE,.75),7);
  for(const x of [-3.95,3.95]){const side=Math.sign(x);box(x,2.6,5.2,.08,3.7,9,[.43,.48,.48],7);box(x-side*.03,.54,5.2,.1,.94,9,WOOD);box(x-side*.06,1.1,5.2,.12,.08,8.5,WHITE);for(const z of [1.2,9.1]){box(x-side*.03,2.8,z,.09,3.9,.15,WOOD);box(x-side*.09,2.8,z,.03,3.75,.04,WARM,.9);}for(const z of [3.2,5.2,7.2])box(x-side*.02,2.8,z,.06,3.6,.035,METAL);}
  box(0,2.6,.52,7.7,3.7,.04,[.32,.4,.44],7);box(0,.55,.55,7.7,.95,.08,WOOD);box(0,1.1,.63,7.5,.08,.12,WHITE);for(const x of [-3.6,-1.8,1.8,3.6])box(x,2.8,.57,.03,3.7,.055,METAL);box(0,4.6,.59,7.7,.04,.09,WARM,.8);
  for(const x of [-1.7,1.7])box(x,1.9,9.95,.11,3.8,.2,p.accent,1.2);
  box(0,3.83,9.95,3.5,.1,.2,p.accent,1.2);for(const x of [-2.8,2.8])box(x,4.76,5.2,.18,.06,7.8,WHITE,1.6);
  screen(0,3.8,.65,2.7,.7,p.accent,false);floorNumber(floor,0,3.8,.76,.4,WHITE);
  const columns=elevatorStops.length<=12?3:5,rows=Math.ceil(elevatorStops.length/columns),step=.38;
  screen(2.65,2.15,.65,2.05,2.05,p.accent,false);
  for(const stop of elevatorStops){
   const column=stop.floor%columns,row=Math.floor(stop.floor/columns),x=2.65+(column-(columns-1)/2)*step,y=2.15+((rows-1)/2-row)*step;
   box(x,y,.77,.31,.30,.06,stop.active?tint(p.accent,.7):METAL);
   floorNumber(stop.floor,x,y,.809,.18,stop.active?WHITE:[.6,.72,.75]);
   if(stop.active)box(x,y-.14,.81,.27,.015,.008,p.second,1.2);
  }

  for(let i=0;i<9;i++){box(-3.5+i*.88,.04,1,.3,.025,.08,p.accent,.8);box(-3.5+i*.88,.04,9.4,.3,.025,.08,p.accent,.8);}
  hotspots.push({id:'elevator-controls',kind:'elevator',floor,label:'Choisir un étage sur le panneau de la cabine',x:2.6,z:2.3});
 }
 function atelier(){
  // Powered preparation desks and grounded benches keep their original work anchors.
  for(const x of [-5.8,5.8]){const seat=desk(x,3.8,1,true,'atelier');station(x,5.07,Math.PI,'sit-work',['work'],seat);memoryBank(x,-7.1,3.5,2.1,3);}
  framedCounter(-5.8,-2.1,3.6,2.2,.945,WOOD);framedCounter(5.8,-2.3,3.6,2.2,.94,METAL);
  box(-6.48,1.02,-1.6,1.2,.1,.6,[.21,.33,.29],6);repairLamp();
  for(let j=0;j<3;j++){cylinder(-7+j*.5,1.13,-2.5,.13,.34,PALETTES[j].cloth);cylinder(-7+j*.5,1.31,-2.5,.13,.035,METAL);}
  for(const x of [-6.6,-5,5,6.6]){
   const z=x<0?-.35:-.6,workHeight=.945;station(x,z,Math.PI,'repair',['work','errand','leisure'],{workHeight});
   box(x,1.0,z-.7,.45,.09,.3,DARK);box(x+.1,1.06,z-.7,.16,.035,.17,p.accent);
  }
  // Bench vise, open small-parts trays and a disassembled radio.
  box(6.75,1.08,-2.3,.45,.28,.38,DARK);box(6.75,1.24,-2.3,.58,.07,.42,METAL);box(6.75,1.1,-1.94,.5,.05,.055,METAL);
  box(6,.9725,-2.8,.38,.055,.24,METAL);modelProps.push({name:'Collectible_Board',x:6,y:1,z:-2.8,scale:.27,yaw:0});
  box(5.25,1.14,-2.5,.9,.38,.64,WOOD);box(5.25,1.15,-2.15,.75,.25,.025,DARK);
  for(let i=0;i<4;i++)box(4.95+i*.2,1.15,-2.125,.055,.22,.02,METAL);
  for(const z of [-7.1,-4.8]){
   box(7.9,1.9,z,.08,1.5,1.7,[.18,.29,.31],9);
   box(7.85,1.32,z,.019,.037,1.46,[.62,.46,.28],.37);
   for(let j=0;j<4;j++){box(7.83,2.15,z-.55+j*.36,.06,.5,.045,METAL);box(7.8,1.88,z-.55+j*.36,.1,.12,.15,p.second);}
  }
  obstacle(6.7,-5.6,1.2,1.05);
  const rack=[.18,.29,.31];
  for(const x of [6.2,7.2])box(x,.392,-5.6,.16,.784,.88,rack,9);
  for(const y of [.24,.8])rounded(6.7,y,-5.6,1.2,.08,1.05,.10,[.44,.50,.49],9);
  box(6.7,.265,-5.106,.82,.03,.035,[.54,.43,.31],.28);
  const sorting=cycleVisual('sort_parts');for(let i=0;i<3;i++){const x=-6.7+i*.9;box(x,1.04,3.7,.7,.09,1.1,METAL);for(let j=0;j<4;j++){const xx=x+(sorting.stage>1?(j%2)*.23-.12:Math.sin(j*2+i)*.2),zz=3.7+(j<2?-.22:.22);box(xx,1.13,zz,.17,.1,.16,PALETTES[i].cloth);}}
  const radio=cycleVisual('repair_radio');cylinder(5.5,1.43,-2.5,.025,.6,METAL,0,6);box(5.5,1.18,-2.12,.09,.09,.03,radio.phase==='cooldown'?[.35,.9,.5]:[.9,.4,.18],.6);box(5.25,1.37,-2.5,.93,.06,.66,radio.stage>0?METAL:WOOD);
  plant(-7.8,6.4,.9);areaSign('OUTILS ET PIÈCES',-5.8,-7.64,2.7,3);areaSign('ASSEMBLAGE',5.8,-7.64,2.7,3);
  // A separate drafting table gives the seventh worker a real assignment.
  // Keep it behind the repair bay, outside the entrance and central aisle.
  const sx=-3.05,sz=-5.28,w=2.28,d=1.28;
  obstacle(sx,sz,w,d);
  const graphite=[.17,.28,.31],edge=[.33,.42,.43],glass=[.26,.46,.49];
  rounded(sx,.86,sz,w,.15,d,.13,graphite,9);
  for(const dx of [-.81,.81])box(sx+dx,.405,sz,.19,.81,.92,edge,9);
  box(sx,.95,sz-.04,1.33,.043,.74,glass,9);
  for(const dx of [-.35,.35])box(sx+dx,.976,sz-.04,.014,.008,.56,p.accent,.53);
  const seatZ=sz+1.12;
  obstacle(sx,seatZ,.72,.69);
  const sketchSeat={supportCollider:colliders.length-1,seatHeight:.565};
  box(sx,.488,seatZ,.74,.15,.66,p.cloth,6);
  box(sx,.24,seatZ,.22,.48,.29,edge,9);
  box(sx,1.0,seatZ+.27,.70,.58,.10,graphite,9);
  station(sx,seatZ,Math.PI,'sit-work',['work'],{...sketchSeat,atelierSketch:true,observableLabel:'Dessine à sa table de dessin'});
 }
 function jardin(){
  if(venueId==='jardin'&&options?.foodStations)station(-5.8,2.42,0,'work',['food-collect','food-cart-return'],{workHeight:1,observableLabel:'Poste de collecte et retour du chariot'});
  for(const x of [-5.8,5.8])for(const z of [-6.8,-1.5,4]){
   if(venueId==='jardin'){
    obstacle(x,z,3.8,2.3);
    const base=[.16,.25,.26],jade=x<0?[.26,.45,.40]:[.28,.42,.37];
    for(const dx of [-.94,.94])box(x+dx,.294,z,1.63,.565,2.05,base,9);
    box(x,.69,z,3.54,.36,2.11,jade,9);
    rounded(x,.92,z,3.8,.16,2.3,.17,[.41,.52,.45],9);
    box(x,.815,z+1.071,3.15,.025,.016,x<0?[.47,.74,.60]:[.76,.67,.39],.39);
   }else block(x,.5,z,3.8,1,2.3,METAL);
   if(x<0&&z===4)harvestPlanter(x,z);
   else if(x>0&&z===4){
    box(x,1.03,z,3.6,.08,2.1,[.16,.11,.085]);const state=cycleVisual('grow_planter'),growing=state.stage>0,ripe=state.stage===2&&state.phase!=='growing';
    for(let i=0;i<6;i++){const xx=x-1.3+(i%3)*1.3,zz=z+(i<3?-.55:.55),h=growing?.55:.13;cylinder(xx,1.1+h/2,zz,.035,h,WOOD);sphere(xx,1.1+h,zz,growing?.24:.1,[.16,.46,.21]);if(ripe)sphere(xx+.12,1.14+h,zz,.13,[.89,.43,.15]);}
    cylinder(4.35,1.23,4.4,.17,.36,p.cloth);box(4.6,1.3,4.4,.35,.06,.08,METAL);
   }else if(x<0&&z===-1.5&&gardenPlot!=='unchanged'){
    box(x,1.03,z,3.6,.08,2.1,[.16,.11,.085]);
    if(gardenPlot==='wild'){
     // Unequal heights, loose spacing and flowers make a spontaneous patch.
     for(const [i,[dx,dz,h]] of [[-1.42,-.55,.62],[-.73,.37,.98],[-.12,-.63,.42],[.56,.49,.76],[1.36,-.4,1.08],[-1.2,.71,.36],[.1,.15,.91],[.89,-.05,.47],[1.42,.7,.58]].entries()){
      const xx=x+dx,zz=z+dz,leaf=[.14,.37+(i%3)*.045,.22];
      cylinder(xx,1.08+h/2,zz,.024,h,WOOD,0,6);
      sphere(xx-.06,1.08+h*.66,zz,.17+(i%3)*.035,leaf);
      box(xx+.13,1.08+h*.45,zz,.29,.035,.13,leaf);
      if(i%2===0)sphere(xx,1.09+h,zz,.095,i%3?p.second:WHITE);
     }
    }else{
     // Real low dividers alternate planted rows and a loose central strip.
     for(const dx of [-.58,.58])box(x+dx,1.12,z,.075,.09,1.95,WOOD);
     for(const dx of [-1.13,1.13])for(let i=0;i<4;i++){
      const xx=x+dx,zz=z-.66+i*.44,h=.37+(i%2)*.11;
      cylinder(xx,1.08+h/2,zz,.027,h,WOOD,0,6);
      box(xx-.1,1.11+h*.5,zz,.27,.045,.16,[.2,.47,.27]);
      box(xx+.1,1.08+h,zz,.27,.045,.16,[.2,.47,.27]);
     }
     for(const [i,dz] of [-.62,.08,.64].entries()){
      const xx=x+(i%2?.19:-.13),h=.48+i*.14;
      cylinder(xx,1.08+h/2,z+dz,.024,h,WOOD,0,6);
      sphere(xx,1.08+h*.8,z+dz,.19,[.17,.4,.24]);
      sphere(xx+.07,1.12+h,z+dz,.085,p.second);
     }
    }
    box(x,1.3,z+1.16,1.9,.28,.045,DARK);
    signs.push({id:'consequence-garden',kind:'consequence',text:gardenPlot==='wild'?'PARCELLE SPONTANÉE':'CULTURES ET BANDES SPONTANÉES',x,y:1.31,z:z+1.19,yaw:0,width:3.3});
    hotspots.push({id:'consequence-garden',kind:'consequence',label:'Observer la parcelle du milieu',x:-3.2,z,interactionAnchor:{x:x+1.3,y:1.5,z},description:gardenPlot==='wild'?'La parcelle de gauche, au milieu, garde des plantes de hauteurs variées et des fleurs spontanées, sans rangées imposées.':'La parcelle de gauche, au milieu, alterne deux petites rangées cultivées et une bande de plantes spontanées. De basses séparations dessinent la mosaïque.'});
   }else{
    box(x,1.03,z,3.6,.08,2.1,[.16,.11,.085]);
    for(let i=0;i<6;i++){const xx=x-1.3+(i%3)*1.3,zz=z+(i<3?-.55:.55);cylinder(xx,1.42,zz,.035,.8,WOOD);sphere(xx,1.9+(i%3)*.14,zz,.34,[.13+i*.02,.44+i*.02,.24]);sphere(xx+.19,2.13,zz,.14,p.second);}
   }
   if(greenhouseStations){
    const side=Math.sign(x),row=z< -5?'rear':z<0?'middle':'front';
    station(side*3.28,z,side*Math.PI/2,'work',['garden-work'],{greenhouseBay:`${row}-${side<0?'left':'right'}`,workHeight:1.02});
   }
   box(x,3.4,z,3.9,.12,.18,p.accent,1.2);for(const dx of [-1.85,1.85])box(x+dx,2.22,z,.06,2.4,.06,METAL);
  }
  for(const x of [-7.7,7.7])cylinder(x,2.2,0,.06,4.4,p.accent,.3);screen(5.8,3.3,-9.5,2,1);
  // General indoor workers use the front planting beds. Named greenhouse
  // workers retain their exact beds, so a free worker never claims their task.
  for(const x of [-5.8,5.8])for(const dx of [-.62,.62])
   station(x+dx,5.59,Math.PI,'work',venueId==='jardin'&&x>0&&dx>0?['work','food-moulin']:['work'],
    {workHeight:1.02,observableLabel:venueId==='jardin'&&x>0&&dx>0?'Utilise le moulin du Jardin':'Vérifie l’état des semis dans le bac'});
  if(venueId==='jardin'){
   // A fixed countertop grinder, not a new planter or a second water system.
   const x=6.42,z=4.80,bronze=[.50,.43,.33],frame=[.24,.36,.37];
   rounded(x,1.085,z,.68,.12,.54,.07,frame,9);
   cylinder(x,1.295,z,.181,.33,bronze,9,18);
   rounded(x,1.475,z,.43,.08,.39,.07,[.69,.72,.63],9);
   cylinder(x,1.53,z,.13,.065,[.26,.39,.38],9,16);
   box(x,1.268,z+.192,.17,.127,.041,frame,9);
   box(x,1.332,z+.215,.086,.025,.013,[.47,.94,.68],.80);
   box(x+.29,1.165,z+.045,.092,.067,.192,[.68,.53,.34],9);
  }
 }
 function platformBench(x,z){
  const supportCollider=colliders.length;obstacle(x,z,3.8,1);
  const blue=[.24,.39,.43],alloy=[.46,.55,.58],graphite=[.17,.24,.29];
  rounded(x,.47,z,3.8,.18,1,.12,z===5?blue:alloy,z===5?6:9);
  for(const dx of [-1.45,1.45]){
   box(x+dx,.063,z,.36,.126,.70,graphite,9);
   box(x+dx,.23,z,.19,.26,.39,graphite,9);
  }
  if(z===-4){for(const dx of [-1.19,0,1.19]){
   rounded(x+dx,.584,z+.02,1.07,.049,.79,.15,blue,6);
   box(x+dx,.91,z-.39,1.04,.69,.13,graphite,9);
   box(x+dx,.96,z-.307,.95,.53,.03,blue,6);
  }}else{
   const tall=z===5;
   box(x,tall?.94:.75,z-.40,3.64,tall?.78:.40,.14,graphite,9);
   box(x,tall?.95:.78,z-.315,3.49,tall?.65:.33,.043,blue,tall?6:9);
  }
  return supportCollider;
 }
 // One small model, with a physical printed face for each packaging sample.
 // These are examples, never inventory or a second pickup interaction.
 function depotSampleCrate(text,x,bottom,z,color,{width=.65,inward=false}={}){
  const depth=.46,height=.32,y=bottom+height/2;
  box(x,y,z,width,height,depth,color,9);
  box(x,bottom+height-.027,z,width+.027,.052,depth+.021,FRAME,9);
  for(const dx of [-width*.30,width*.30])
   box(x+dx,bottom+height+.005,z,.036,.014,depth-.037,METAL,9);
  const face=inward?-1:1;
  signs.push({text,x,y:y-.012,z:z+face*(depth/2+.006),yaw:inward?Math.PI:0,width:width-.07,kind:'crate-label'});
  furniture('depot-sample-crate',x,z,width,depth,height);
 }
 function gare(){
  const benches=[];
  for(const x of [-5.8,5.8])for(const z of [5,1,-4]){
   const supportCollider=platformBench(x,z);
   if(z!==5)benches.push({x,z,supportCollider});
  }
  for(const x of [-5.8,5.8]){screen(x,3,-9.45,3,1.45);box(x,3.96,-9.4,3.5,.1,.1,p.accent,1.5);}
  // Put the packaging examples on one reachable shelf under the board,
  // rather than under the repair bench or in the dispatch path.
  recoveryCounter(0,-8.98,3.38,.60,.87,[.43,.59,.62]);
  for(const [i,name] of ['TERRE','ENGRAIS','COMPOSANTS','CARTOUCHES'].entries())
   depotSampleCrate(name,(i-1.5)*.77,.87,-8.98,PALETTES[i].cloth,{width:.72});
  for(const z of [-7,-3,1,5])for(const x of [-7.7,7.7])box(x,.03,z,.1,.05,2.8,p.second,.8);
  screen(5.8,2.2,-7.9,1.4,2.3);obstacle(5.8,-7.9,1.6,.5);
  // Logistics board plus separated repair and dispatch equipment bays.
  box(0,2.25,-9.72,5.3,1.1,.08,FRAME);
  for(const x of [-1.35,0,1.35])for(const y of [1.94,2.12,2.30])
   box(x,y,-9.66,1.06,.055,.02,y>2.2?p.cloth:METAL,y>2.2?.6:9);
  areaSign('COMMANDES · LOTS · TOURNÉES',0,-9.61,2.57,4.25);
  for(const x of [-7.05,6.5]){
   recoveryCounter(x,8.5,1.22,.58,.86,[.43,.59,.62]);
   depotSampleCrate(x<0?'FARINE':'SOUPES',x,.86,8.49,x<0?[.52,.36,.23]:[.24,.38,.39],{width:.88,inward:true});
  }
  // Equipment inspection stays outside the pickup lane.
  recoveryCounter(-4.45,-7.9,2.7,1.06,.98,[.56,.72,.73]);
  for(const x of [-5.08,-3.82]){
   photonSlate(x,1.01,-7.86,.60,.37);
   station(x,-6.95,Math.PI,'work',['work'],{workHeight:.98,observableLabel:'Vérifie le matériel des tournées'});
  }
  if(options?.foodStations){
   // Depot pickup is in a dedicated recessed bay near the entrance:
   // the central aisle and the repair bench stay independent.
   const depotX=-3.15,depotZ=4.30;
   recoveryCounter(depotX,depotZ,1.68,.72,.98,[.50,.68,.70]);
   photonSlate(depotX+.45,1.02,depotZ,.45,.31);
   box(depotX-.31,1.08,depotZ,.46,.20,.33,[.44,.47,.49]);
   box(depotX-.31,1.09,depotZ+.17,.30,.035,.012,p.accent,1.9);
   station(depotX,depotZ+.94,Math.PI,'work',['food-collect'],{workHeight:.98,observableLabel:'Prend la livraison réservée au dépôt'});
   hotspots.push({id:'echo-gare-depot',kind:'echo-wholesale',label:'Écho · Suivre les commandes du grossiste',x:depotX+.60,z:depotZ+.90,interactionAnchor:{x:depotX+.45,y:1.10,z:depotZ}});
   areaSign('RETRAIT DES LIVRAISONS',depotX,depotZ-.45,1.85,2.1);
  }
  // Seats share the authored bench collision and leave the depot and tap separate.
  for(const {x,z,supportCollider} of benches)for(const dx of [-1.19,0,1.19])
   station(x+dx,z+.04,0,'sit-social',['leisure','social'],{supportCollider,seatHeight:z===-4?.6085:.56,platformSeat:true});
  areaSign('EMBALLAGES TÉMOINS',0,-9.23,1.57,2.6);
  areaSign('CENTRE D’APPROVISIONNEMENT',0,-9.6,3.25,4.8);
 }
 function cafe(){
  for(const x of [-3.8,3.8])for(const z of [2.6,-1.3]){
   const mode=x<0&&z===2.6?tableMode:'unchanged';
   table(x,z,true,mode==='unchanged');for(const dz of [-1.35,1.35]){
    const movable=x<0&&z===2.6&&dz>0,pose=movable?options.cafeChairPose:0;
    const px=pose===1?-4.65:pose==='door'?spawn.x:x,pz=pose==='door'?exit.z:z+dz;
    const seat=chair(px,pz,Math.sign(dz));station(px,pz,dz>0?Math.PI:0,'sit-eat',['meal','social','leisure','errand'],{...seat,...(movable?{movable:true}:{}),poses:{social:'sit-social',leisure:'sit-drink',errand:'sit-drink'}});
   }
   if(mode==='unchanged'){
    cylinder(x-.34,1.04,z-.15,.055,.26,[.31,.49,.35],0,6);sphere(x-.34,1.22,z-.15,.075,[.37,.56,.32]);
   }else{
    if(mode==='quiet'){
     // Three acoustic fins mark a quiet seat without writing equipment.
     cylinder(x-.2,.934,z-.25,.27,.035,FRAME,0,6);
     for(const [i,dx] of [-.17,0,.17].entries()){
      box(x-.2+dx,1.08,z-.25,.055,.22+(i===1?.09:0),.08,METAL);
      box(x-.2+dx,1.08,z-.2,.018,.12,.018,PHOTON,.35);
     }
    }else{
     // A photon slate and a small removable memory capsule, never a notebook.
     photonSlate(x-.13,.923,z-.31,.72,.4,false);
     memoryCartridge(x+.38,.92,z-.24,.56,PHOTON);
    }
    signs.push({id:'consequence-table',kind:'consequence',text:mode==='quiet'?'PLACE SILENCIEUSE':'TABLE DE TRACES · RÉCIT FACULTATIF · DROIT DE PASSER',x:x-.13,y:1.34,z:z-.2,yaw:0,width:2.5});
    hotspots.push({id:'consequence-table',kind:'consequence',label:'Observer la table près de l’entrée',x:-2.3,z,interactionAnchor:{x:x-.13,y:1.1,z:z-.25},description:mode==='quiet'?'La table de gauche près de l’entrée porte un repère de place silencieuse. On peut rester avec les autres sans se présenter ni raconter son histoire. Les sièges restent disponibles.':'Une ardoise photonique et sa cartouche de mémoire sont proposées sur la table de traces, à gauche près de l’entrée. Le repère indique « récit facultatif » et « droit de passer » : aucune histoire n’est exigée.'});
   }
  }
  // One compact L counter, with pastry display and two staff positions.
  framedCounter(-2.9,-5.3,4.6,1.4,1.05,METAL);framedCounter(-5.15,-4.45,.8,2.5,1.05,METAL);
  furniture('l-shaped-counter',-3.1,-5.1,5.2,2.9,1.05);
  for(const x of [-4.2,-3.15]){
   cylinder(x,1.12,-5.45,.33,.12,FRAME,0,6);for(const dx of [-.25,.25])box(x+dx,1.62,-5.45,.055,.94,.08,METAL);
   cylinder(x,1.61,-5.45,.19,.65,[.34,.49,.45],8,6);cylinder(x,2.09,-5.45,.31,.1,FRAME,0,6);cylinder(x,2.16,-5.45,.22,.035,PHOTON,.46,6);
   box(x,1.35,-5.2,.1,.13,.4,METAL);cylinder(x,1.2,-4.99,.1,.19,WHITE);
  }
  photonSlate(-2.2,1.11,-5.1,.54,.53);
  for(const x of [-1.6,-.95]){box(x,1.12,-5.3,.55,.055,.7,WHITE);for(const z of [-5.5,-5.15]){cylinder(x,1.23,z,.15,.16,[.64,.35,.15],0,8);box(x,1.33,z,.2,.035,.09,[.91,.68,.35]);}}
  for(const x of [-3.5,-1.3])station(x,-4.05,Math.PI,'serve',['work'],{workHeight:1.05});
  for(const x of [-5.1,5.1])plant(x,5.6,.6);
  areaSign('CAFÉ · INFUSIONS',-3.3,-6.7,2.75,3);areaSign('EAU · SANITAIRES',2.95,-6.7,2.9,3.1);
 }
 function archives(){
  for(const x of [-5.8,5.8]){shelf(x,-8.9,true);shelf(x,-4.9,true);const seat=desk(x,3.3,0,true,'archives');station(x,4.57,Math.PI,'sit-work',['work'],{...seat,workHeight:.94,observableLabel:'Consulte une cartouche de mémoire au bureau'});}
  for(const x of [-6.8,6.8]){obstacle(x,-.7,1.5,1.4);box(x,1,-.7,1.5,2,1.4,[.28,.36,.38],9);for(let i=0;i<7;i++){
   box(x,.2+i*.27,.02,1.3,.2,.025,[.13,.21,.25],9);
   box(x-.4,.2+i*.27,.04,.12,.03,.025,p.accent,.7);
   if(i%2===0)box(x+.23,.22+i*.27,.041,.32,.026,.019,[.57,.46,.32],9);
  }}
  for(const x of [-4.75,4.75]){
   framedCounter(x,6.7,1.75,.89,1.0,METAL);
   rounded(x,1.042,6.7,1.42,.084,.72,.08,[.28,.41,.43],9);
   cylinder(x-.38,1.105,6.68,.17,.048,[.61,.48,.32],9,10);
   memoryCartridge(x-.38,1.129,6.68,.9,PHOTON);
   cylinder(x-.02,1.105,6.72,.085,.047,[.15,.24,.27],9,10);
   photonSlate(x+.26,1.108,6.69,.62,.41);
   station(x,5.85,0,'work',['work'],{workHeight:1.0,observableLabel:'Vérifie l’index des cartouches de mémoire'});
  }
  // A small public catalogue display on the existing memory bank does not
  // consume a staff desk or the separate document interactions.
  for(const side of [-1,1]){
   const face=side*6.04;
   box(face,1.29,-.70,.12,.58,.82,DARK,9);
   box(face-side*.07,1.29,-.70,.019,.46,.69,tint(p.accent,.45),.75);
   for(let i=0;i<4;i++)box(face-side*.084,1.42-i*.072,-.78+i*.047,.015,.023,.32-i*.047,p.accent,.8);
   station(side*5.16,-.70,side*Math.PI/2,'work',['archive-viewing'],{workHeight:1.18,archiveViewing:true});
  }
  art(-5.8,3.45,-9.45);plant(6.3,7.4);
 }
 function refugePedestals(x,z,w,d,top,frame,trim,guide){
  for(const dx of [-w*.30,w*.30]){
   box(x+dx,(top-.10)/2,z,w*.23,top-.10,d*.73,frame,9);
   box(x+dx,.06,z,w*.27,.12,d*.85,trim,9);
  }
  box(x,top-.13,z,w*.88,.10,d*.77,frame,9);
  box(x,top-.112,z+d*.394,w*.76,.021,.013,guide,.32);
 }
 function place(){
  const steel=[.49,.55,.54],graphite=[.19,.30,.32],weave=[.31,.49,.47],bronze=[.53,.43,.31],glow=[.49,.76,.73];
  // Fixture and interaction share the same point; the refuge stays open after hours.
  if(building.address){
   shopPlinth(5.75,-6,2.9,1.05,.94,graphite,steel,glow);photonSlate(5.75,.99,-6,.64,.45);
   station(5.75,-5.06,Math.PI,'work',['work'],{workHeight:.94,observableLabel:'Consulte la console d’accueil'});
   areaSign('RÉGIE IMMOBILIÈRE',5.7,-9.38,2.9,4);
   hotspots.push({id:'housing-office',kind:'civic-office',office:'housing',label:'Consulter la Régie immobilière',x:3.15,z:-5.8});
  }
  // Community refuge: every offered essential has a physical, reachable fixture.
  obstacle(-5.8,4.9,3.7,2.5);
  rounded(-5.8,.33,4.9,3.7,.66,2.5,.17,graphite,9);
  box(-5.8,.40,6.155,3.12,.025,.014,[.82,.61,.34],.43);
  rounded(-5.8,.79,4.9,3.5,.26,2.3,.15,steel,6);
  rounded(-5.8,.95,5.2,3.52,.11,1.65,.13,weave,6);
  for(const dx of [-.64,.64])rounded(-5.8+dx,1.0,4.1,1.18,.24,.62,.12,steel,6);
  box(-5.8,1.3,3.72,3.7,1.1,.14,graphite,9);box(-5.8,1.3,3.82,3.35,.8,.07,weave,6);
  rug(-5.8,5,4.1,3.7);cylinder(-7.5,1.1,6.8,.035,2.2,METAL);cylinder(-7.5,2.25,6.8,.27,.2,WARM,.6);
  memoryReadingTable(-5.8,-.6);
  rounded(-5.17,.85,-.60,.62,.22,.45,.08,graphite,9);
  box(-5.16,.96,-.60,.41,.036,.24,glow,1.42);
  box(-4.84,.82,-.60,.017,.054,.29,[.17,.31,.29],9);
  const refugeSeats=[-1.25,1.25].map(dz=>({dz,...virageChair(-5.8,-.6+dz,Math.sign(dz),true)}));
  for(const x of [-6.45,-5.2]){cylinder(x,.76,-.6,.24,.035,WHITE);sphere(x,.88,-.6,.13,[.71,.44,.22]);}
  obstacle(-5.8,-6.4,3.7,1.8);
  shopPlinth(-5.8,-6.4,3.7,1.8,1.24,[.35,.38,.35],steel,[.83,.65,.38],false);
  rounded(-5.8,1.30,-6.4,3.85,.13,1.95,.12,steel,9);
  for(const dx of [-1.10,0,1.10])box(-5.8+dx,1.02,-5.492,.29,.036,.018,graphite,9);
  for(let i=0;i<3;i++){box(-6.9+i*1.1,1.43,-6.4,.8,.12,1.25,WOOD);for(let j=0;j<2;j++)sphere(-7.05+i*1.1+j*.28,1.59,-6.4,.16,i%2?p.second:[.66,.42,.22]);}
  // Pavel's actual study desk: a board with a sparse chess problem, not
  // a decorative stage or a leisure action that anyone may reserve.
  {
   const x=-5.45,z=-3.85,top=.94;
   obstacle(x,z,1.82,1.28);
   refugePedestals(x,z,1.82,1.28,top,graphite,steel,glow);
   rounded(x,top-.04,z,1.86,.08,1.32,.12,steel,9);
   box(x,top+.025,z,1.04,.05,1.04,WOOD);
   const square=.115;
   for(let row=0;row<8;row++)for(let col=0;col<8;col++)box(x+(col-3.5)*square,top+.06,z+(row-3.5)*square,square,.024,square,(col+row)%2?[.19,.22,.23]:[.89,.79,.62]);
   // White king g1, queen h5, rook f1; black king g8, pawns f7/g7/h7.
   for(const [col,row,kind,light] of [[6,7,'king',true],[7,3,'queen',true],[5,7,'rook',true],[6,0,'king',false],[5,1,'pawn',false],[6,1,'pawn',false],[7,1,'pawn',false]]){
    const a=x+(col-3.5)*square,b=z+(row-3.5)*square,c=light?[.98,.91,.77]:[.16,.25,.33],height=kind==='pawn'?.066:kind==='rook'?.082:.11;
    cylinder(a,top+.077,b,.047,.021,c,0,8);cylinder(a,top+.082+height*.5,b,.027,height,c,0,7);
    if(kind==='pawn')sphere(a,top+.15,b,.025,c);
    else {box(a,top+.085+height,b,.062,.024,.062,c);if(kind==='king')box(a,top+.121+height,b,.021,.045,.021,c);}
   }
   const support=virageChair(x,z+1.10,1,false);
   station(x,z+1.10,Math.PI,'sit-work',['work'],{...support,workHeight:top,communityWorkstation:'chess-work',actorId:'pavel',observableLabel:'Prépare un problème d’échecs'});
  }
  // Alba's assembly table: decoration materials are separate from the
  // refuge's food, drinking water and accessible exits.
  {
   const x=5.65,z=2.65,top=1.04;
   obstacle(x,z,1.62,1.55);shopPlinth(x,z,1.62,1.55,.98,bronze,steel,[.84,.66,.39],false);
   rounded(x,top-.035,z,1.68,.07,1.63,.125,steel,9);
   for(let i=0;i<3;i++)box(x-.24+i*.14,top+.015,z-.23-i*.12,.42,.019,.39,[p.accent,p.second,WHITE][i]);
   for(let i=0;i<3;i++){cylinder(x+.42,top+.055,z-.29+i*.23,.076,.095,[WARM,p.second,PHOTON][i],0,8);cylinder(x+.42,top+.108,z-.29+i*.23,.03,.017,WOOD,0,6);}
   box(x+.19,top+.075,z+.49,.53,.15,.31,WOOD);box(x+.19,top+.16,z+.49,.51,.02,.29,p.cloth);
   box(x-.43,top+.025,z+.39,.37,.036,.055,p.second);box(x-.43,top+.025,z+.49,.30,.036,.055,p.accent);
   station(x-1.27,z,Math.PI/2,'work',['work'],{workHeight:top,communityWorkstation:'party-prep',actorId:'alba',observableLabel:'Prépare le matériel de la fête'});
  }
  // Neighbourhood project corner: real built work surfaces, not a screening
  // or park feature implied by a chat message. The refuge remains usable.
  {
   const x=4.62,z=-8.32,top=1.09;
   obstacle(x,z,1.56,1.18);refugePedestals(x,z,1.56,1.18,top,graphite,steel,glow);
   rounded(x,1.045,z,1.64,.09,1.26,.11,steel,9);
   // Portable lens housing in a cradle and two sample frames on the tabletop.
   box(x-.02,top+.08,z-.09,.82,.16,.6,DARK);
   box(x-.03,top+.29,z-.1,.68,.28,.48,[.28,.47,.51],6);
   for(const dx of [-.41,.12]){cylinder(x+dx,top+.08,z+.32,.095,.11,FRAME,0,8);box(x+dx,top+.145,z+.32,.13,.025,.12,PHOTON,.3);}
   box(x+.03,top+.305,z+.15,.34,.17,.07,[.16,.30,.38],4);
   box(x+.04,top+.305,z+.191,.16,.10,.018,p.second,.32);
   areaSign('LENTILLES · PROJECTION DE QUARTIER',x,z-.67,1.47,1.85);
   station(x,z+1.03,Math.PI,'repair',['social'],{workHeight:top,communityWorkstation:'projection-prep',actorId:'hugo',observableLabel:'Ajuste l’objectif du projecteur portatif'});
  }
  {
   const x=4.86,z=-3.68,top=1.01;
   recoveryCounter(x,z,1.37,.84,top,glow);
   photonSlate(x,top+.035,z,1.0,.63);
   box(x+.34,top+.07,z+.16,.30,.095,.22,WOOD);
   areaSign('FICHES DE SÉANCE',x,z-.5,1.38,1.3);
   station(x-1.08,z,Math.PI/2,'home-project',['social'],{workHeight:top,
    communityWorkstation:'projection-prep',fallbackTask:'projection-notes',actorId:'hugo',observableLabel:'Relit les fiches de séance sur son ardoise'});
  }
  {
   const x=-4.3,z=1.8,top=1.08;
   obstacle(x,z,1.5,1.06);shopPlinth(x,z,1.5,1.06,1,graphite,steel,glow,false);
   rounded(x,1.04,z,1.58,.08,1.14,.09,steel,9);
   photonSlate(x-.08,top+.03,z-.04,1.04,.72);
   for(const [i,[dx,dz]] of [[-.43,-.26],[-.17,.15],[.12,-.25],[.39,.14]].entries()){
    box(x+dx,top+.12,z+dz,.115,.04,.11,i%2?p.accent:p.second,.22);
   }
   areaSign('TRACÉS ACCESSIBLES',x,z-.55,1.34,1.4);
   station(x,z+.94,Math.PI,'home-project',['work'],{workHeight:top,communityWorkstation:'route-prep',actorId:'rio',observableLabel:'Trace un parcours accessible sur son ardoise'});
  }
  // Visible drinking-water dispenser, cups and sink, not an abstract inventory.
  obstacle(5.8,5.4,3.7,1.55);
  shopPlinth(5.8,5.4,3.7,1.55,1.24,[.24,.40,.42],steel,glow,false);
  rounded(5.8,1.31,5.4,3.85,.12,1.68,.12,steel,9);
  for(const dx of [-1.10,0,1.10])box(5.8+dx,1.00,6.181,.31,.035,.015,graphite,9);
  box(4.9,1.39,5.4,.9,.04,.8,[.36,.51,.56],4);box(4.9,1.65,5.04,.055,.55,.055,METAL);box(4.9,1.93,5.19,.055,.055,.35,METAL);
  box(6.6,1.8,5.35,.85,.85,.7,WHITE);cylinder(6.6,2.51,5.35,.38,.65,[.27,.61,.72],4,12);cylinder(6.6,2.87,5.35,.17,.08,METAL);
  box(6.6,1.71,5.73,.16,.1,.12,p.accent);box(6.6,1.4,5.76,.62,.035,.25,DARK);
  for(let i=0;i<3;i++)cylinder(5.7,1.46+i*.07,5.8,.11,.12,WHITE);
  station(3.2,5.4,Math.PI/2,'drink-water',['food-water'],{id:'place:water'});
  if(options?.foodStations)for(const [i,{dz,...seat}] of refugeSeats.entries())
   station(-5.8,-.6+dz,dz>0?Math.PI:0,'sit-eat',['meal'],{...seat,id:'place:refuge-meal-'+i,workHeight:.75,observableLabel:'Mange son repas de secours'});
  // Keep the Refuge's existing west-facing approach. The capsule rotates,
  // but the Café toilet retains its true dimensions and palette.
  const refugeWc=addPrivacyCabin({id:'refuge-wc',hotspotId:'refuge-toilet',name:'du Refuge',x:6.29,z:-.85,turn:1});
  obstacle(6.48,-1.78,1.05,.64);
  basinMeshes.push({x:6.48,z:-1.78,turn:1});
  box(6.48,2.05,-2.15,1,.95,.04,[.51,.66,.68],4);
  for(const x of [-5.8,5.8])art(x,3.5,-9.5,seed+Math.round(x));plant(6.4,-6.3,1.1);
  hotspots.push(
   {id:'refuge-rest',kind:'rest',label:'Dormir sur la banquette du refuge',x:-3.2,z:4.9},
   {id:'refuge-meal',kind:'meal',echoEndpoint:true,label:'Écho · Prendre un repas gratuit',x:-3.2,z:-.6,interactionAnchor:{x:-5.16,y:1.0,z:-.60}},
   {id:'refuge-water',kind:'water',label:'Boire à la fontaine du Refuge',x:3.2,z:5.4,networkTap:true,publicFountain:true},
   {id:'refuge-wash',kind:'wash',label:'Se laver au point d’eau du refuge',x:3.2,z:6.6,networkTap:true},
   {id:'refuge-toilet',kind:'toilet',label:'Utiliser les sanitaires du refuge',...refugeWc.outside,interactionAnchor:{x:refugeWc.x-.03,y:.55,z:refugeWc.z}}
  );
 }
 function observatoire(){
  for(const x of [-5.8,5.8]){
   const seat=desk(x,4.5,1,true,'observatory');station(x,5.77,Math.PI,'sit-work',['work'],{...seat,workHeight:.94,observableLabel:'Consulte les relevés de l’observatoire'});obstacle(x,-3.9,3,3);cylinder(x,.28,-3.9,1.25,.55,METAL,0,16);cylinder(x,1.1,-3.9,.18,1.6,WHITE);
   box(x,1.8,-3.9,.5,.35,2.8,p.cloth);box(x,2.16,-4.4,.75,.72,2.2,METAL);box(x,2.16,-3.25,.6,.6,.1,p.accent,1.1);box(x,2.16,-5.55,.9,.9,.12,DARK);
   screen(x,3,-9.4,3,1.4);
  }
  for(let i=0;i<28;i++){const x=-7+(i*2.91)%14,z=-9+(i*4.71)%17;sphere(x,5.05,z,.035+(i%3)*.012,i%4?p.accent:p.second,1.4);}
  for(const x of [-5.8,5.8]){
   scientificCounter(x,-7.55,2.45,1.04,.98,[.45,.78,.81]);
   photonSlate(x,1.01,-7.55,.69,.44);
   station(x,-6.62,Math.PI,'work',['work'],{workHeight:.98,observableLabel:'Compare les mesures à la console optique'});
  }
  // Use the free side of each existing optical instrument, outside its base.
  for(const x of [-5.8,5.8])station(x-Math.sign(x)*1.92,-3.9,Math.sign(x)*Math.PI/2,'idle',['cloud-lookout'],{cloudLookout:true});
 }
 function marche(){
  for(const x of [-5.8,5.8])for(const z of [-5.5,3.3]){
   const frame=x<0?[.19,.44,.43]:[.50,.34,.22],shine=[.50,.56,.54],dark=[.16,.22,.24];
   const light=x<0?[.45,.77,.73]:[.86,.64,.37];
   obstacle(x,z,3.9,2.4);
   shopPlinth(x,z,3.9,2.4,1.20,frame,shine,light,false);
   rounded(x,1.25,z,4,.12,2.5,.145,shine,9);
   box(x,.064,z,3.82,.128,2.31,dark,9);
   for(const dx of [-1.85,1.85])box(x+dx,1.9,z-.85,.08,3.8,.08,METAL);
   rounded(x,3.77,z,4,.14,2.8,.14,dark,9);
   box(x,3.693,z,3.36,.018,.36,shine,.65);
   box(x,3.754,z+1.401,3.68,.018,.012,light,.50);
   if(options.foodStations&&x>0&&z<0){
    areaSign('JARDINAGE',x,z-.73,2.45,2.50);
    for(const dx of [-.95,.95])box(x+dx,1.25,z+1.256,1.53,.041,.018,dx<0?[.80,.57,.31]:[.39,.77,.62],9);
   }else for(let i=0;i<12;i++){const xx=x-1.45+(i%4)*.96,zz=z-.7+Math.floor(i/4)*.7;sphere(xx,1.48,zz,.19,PALETTES[(i+seed)%6].accent);}
  }
  for(const x of [-5.8,5.8])bakeryShelf(x,-9,true);
  for(const x of [-5.8,5.8])for(const z of [-5.5,3.3])
   station(x,z+1.64,Math.PI,'work',['work'],{workHeight:1.25,observableLabel:'Vérifie les produits de l’étal'});
  if(options?.foodStations){
   station(-3.1,4.05,-Math.PI/2,'serve',['food-soil'],{workHeight:1.25,observableLabel:'Dépose la caisse de jardinage au Marché'});
   station(-4.30,4.98,0,'work',['food-soil-receive'],{workHeight:1.25,observableLabel:'Réceptionne les produits de jardinage'});
   // The court-facing ends of the existing front stalls offer two standing meal spots.
   // Keep employee and soil stations separate, and leave the middle aisle clear.
   for(const side of [-1,1])
    station(side*3.23,-5.5,side*Math.PI/2,'eat',['meal'],{workHeight:1.25,marketMealCounter:true});
  }
 }
 function fabrique(){
  for(const x of [-5.8,5.8]){desk(x,4.7,1);shelf(x,-9,false);block(x,.52,-2,3.7,1.04,2.6,METAL);}
  // The public pickup counter is separate from the employee repair stations.
  const depotX=-4.48,depotZ=4.7;
  box(depotX,1.035,depotZ+.17,.56,.19,.32,[.40,.54,.56]);
  box(depotX,1.14,depotZ+.21,.43,.04,.22,p.accent,.8);
  areaSign('DÉPÔT DE MATÉRIAUX',-5.5,depotZ-.3,2.75,3);
  station(depotX,depotZ+1.20,Math.PI,'work',['material-depot'],{workHeight:.94,materialDepot:true});
  // Repair cradle and two articulated robot arms, assembled from simple solids.
  for(const x of [-6.8,4.8]){cylinder(x,1.3,-2,.4,.55,p.second);box(x,1.95,-2,.3,1.1,.3,p.accent);sphere(x,2.5,-2,.24,METAL);box(x+.55,2.5,-2,1.1,.2,.22,p.second);box(x+1.05,2.21,-2,.14,.6,.15,METAL);}
  box(-5.6,1.35,-1.6,1,.55,.8,p.cloth);sphere(-5.6,1.85,-1.6,.32,METAL);box(-5.6,1.9,-1.28,.48,.12,.04,p.accent,1);
  for(let i=0;i<4;i++)cylinder(5.4+i*.38,1.25,-1.5,.15,.4,WHITE);
  for(const x of [-6.4,-5.15,5.15,6.4])
   station(x,-.29,Math.PI,'repair',['work',...(x===5.15?['food-cargo-build']:x===6.4?['food-cargo-test']:[])],{workHeight:1.04,observableLabel:'Examine une pièce à l’établi de fabrication'});
 }
 function galleryBench(x,z){
  obstacle(x,z,3.8,1);
  const textile=x<0?[.30,.44,.47]:[.32,.42,.43],frame=[.18,.25,.28];
  rounded(x,.47,z,3.8,.18,1,.12,textile,6);
  for(const dx of [-1.42,1.42])box(x+dx,.205,z,.23,.41,.56,frame,9);
  for(const dx of [-.89,.89]){
   box(x+dx,.92,z-.40,1.75,.74,.135,frame,9);
   box(x+dx,.94,z-.317,1.61,.61,.042,textile,6);
  }
 }
 function galerie(){
  // Two matte reflectors give the wall lights a real receiving surface.
  // Subdivide for the compatibility rasterizer's per-face shading.
  for(const center of [-1.15,1.15]){
   box(center,1.94,-9.15,1.54,1.46,.075,METAL);
   for(let i=0;i<6;i++)for(let j=0;j<6;j++){
    const size=.20,x=center+(i-2.5)*size,y=1.94+(j-2.5)*size;
    box(x,y,-9.094,size-.001,size-.001,.014,[.57,.63,.66]);
   }
  }
  for(const x of [-5.8,5.8]){
   if(x>0||galleryWall==='unchanged')art(x,2.9,-9.5,hash(`${venueId}:${x}`));
   else if(galleryWall==='blank'){
    // Corner brackets frame the actual empty wall, not a blank painted picture.
    for(const dx of [-1.4,1.4])for(const dy of [-1.07,1.07]){
     box(x+dx-Math.sign(dx)*.13,2.9+dy,-9.49,.32,.045,.04,METAL);
     box(x+dx,2.9+dy-Math.sign(dy)*.13,-9.49,.045,.32,.04,METAL);
    }
    box(x,1.58,-9.47,2.8,.3,.06,WHITE);
    signs.push({id:'consequence-gallery-blank',kind:'consequence',text:'PARTIE MANQUANTE · ABSENCE CONSERVÉE',x,y:1.58,z:-9.43,yaw:0,width:3});
   }else{
    for(const [i,dx] of [-.8,.8].entries()){
     const xx=x+dx;
     box(xx,2.9,-9.5,1.4,2.05,.12,METAL);box(xx,2.9,-9.43,1.23,1.88,.025,DARK);
     if(i===0)for(let j=0;j<4;j++)box(xx-.43+j*.28,2.62+j*.13,-9.39,.15,.6+j*.15,.035,p.accent,.6);
     else for(let j=0;j<4;j++)box(xx+(j%2?.1:-.1),2.24+j*.4,-9.39,.7-j*.1,.14,.035,p.second,.6);
     box(xx,1.61,-9.47,1.45,.45,.06,WHITE);
     signs.push({id:`consequence-gallery-${i?'b':'a'}`,kind:'consequence',text:`HYPOTHÈSE ${i?'B':'A'} · RECONSTRUCTION`,x:xx,y:1.61,z:-9.43,yaw:0,width:1.5});
    }
   }
   for(const z of [-4,2.6]){obstacle(x,z,2.2,2.2);
    const base=x<0?[.21,.28,.34]:[.29,.30,.30],ceramic=[.61,.62,.60];
    cylinder(x,.098,z,.94,.18,[.13,.19,.22],9,16);
    cylinder(x,.51,z,.77,.79,base,9,14);
    rounded(x,1.047,z,2.2,.306,2.2,.185,ceramic,8);cylinder(x,1.55,z,.65,.7,METAL,0,6);sphere(x,2.2,z,.5,x<0?p.accent:p.second,.8);box(x,2.8,z,.18,.6,.18,WHITE);}
   galleryBench(x,6.9);
  }
  if(galleryWall!=='unchanged')hotspots.push({id:'consequence-gallery',kind:'consequence',label:'Observer le mur du fond à gauche',x:-3.2,z:-8.4,interactionAnchor:{x:-5.8,y:2.9,z:-9.5},description:galleryWall==='blank'?'Au fond à gauche, quatre repères encadrent un morceau de mur réellement vide. Le cartel signale une partie manquante et une absence conservée.':'Au fond à gauche, deux reconstructions de formes différentes sont exposées séparément. Leurs cartels distinguent « hypothèse A · reconstruction » et « hypothèse B · reconstruction ». Aucune n’est présentée comme un original certain. La provenance détaillée n’est pas affichée dans cette vue.'});
  for(const x of [-7.7,7.7])for(let i=0;i<5;i++)box(x,2.0+i*.35,-.8,.08,.13,2.1,PALETTES[i].accent,.9);
  // Low exhibit captions and wall-hung triptychs give each sculpture context.
  for(const x of [-5.8,5.8])for(const z of [-4,2.6]){box(x,.95,z+1.16,.6,.28,.045,DARK);for(let j=0;j<3;j++)box(x,.99-j*.055,z+1.19,.43-j*.07,.018,.01,WHITE);}
  for(const side of [-1,1])for(const z of [-6.6,-3.2,.2]){box(side*7.9,2.2,z,.1,1.4,1.1,WOOD);box(side*7.83,2.2,z,.025,1.18,.9,WHITE);box(side*7.8,2.2,z,.025,.62,.53,p.cloth);}
  areaSign('SCULPTURES ET REFLETS',0,-9.72,2.7,4);
  for(const x of [-6,6]){
   recoveryCounter(x,-7.5,2.7,.92,.98,[.46,.77,.77]);
   for(const dx of [-.62,.62]){
    photonSlate(x+dx,1.01,-7.51,.60,.40);
    station(x+dx,-6.62,Math.PI,'work',['work'],{workHeight:.98,observableLabel:'Examine les réglages d’éclairage de la galerie'});
   }
  }
 }
 function scientificCounter(x,z,w,d,h,accent){
  obstacle(x,z,w,d);furniture('counter',x,z,w,d,h);
  const dark=[.17,.25,.32],metal=[.43,.53,.56];
  rounded(x,h-.06,z,w,.12,d,.135,metal,9);
  box(x,.072,z,w-.12,.144,d-.13,dark,9);
  for(const dx of [-w*.32,w*.32])box(x+dx,(h-.12)/2,z,w*.22,h-.12,d*.75,dark,9);
  box(x,.218,z,w*.79,.078,d*.60,metal,9);
  box(x,h-.129,z+d*.477,w*.85,.023,.018,accent,.44);
 }
 function seuil(){
  for(const x of [-5.8,5.8])for(const z of [-5,2.5]){block(x,.3,z,2.5,.6,2.5,METAL);box(x,2,z,.4,3.4,.4,p.accent,.6);for(let i=0;i<5;i++)box(x,1.2+i*.55,z,1.2-i*.13,.08,1.2-i*.13,p.second,.8);}
  for(let i=0;i<14;i++){const a=i*TAU/14;sphere(Math.cos(a)*1.9,2.8+Math.sin(a)*1.9,-9.6,.095,p.accent,1.6);}
  box(0,2.7,-9.85,3.1,3.1,.08,DARK);screen(-5.8,3,-9.45,2.6,1.4);screen(5.8,3,-9.45,2.6,1.4);
  // A shallow alcove and concentric ceiling frames make this a contemplative
  // chamber, rather than a shop counter with unexplained colored blocks.
  openingBed={eye:{x:-5.50,y:1.02,z:-8.50,yaw:Math.PI*.69,pitch:.105},
   stand:{x:-4.25,z:-8.43,yaw:-2.66,pitch:-.09}};
  obstacle(-5.8,-8.5,2.3,1.4);
  rounded(-5.8,.072,-8.5,2.25,.144,1.37,.10,[.17,.23,.30],9);
  box(-5.8,.287,-8.5,2.08,.31,1.22,[.23,.30,.36],9);
  rounded(-5.8,.50,-8.5,2.3,.12,1.4,.118,[.47,.52,.53],9);
  box(-5.8,.435,-7.797,1.93,.021,.013,[.76,.59,.33],.36);
  rounded(-6.57,.603,-8.5,.42,.105,.87,.05,[.61,.66,.67],6);
  rounded(-5.49,.57,-8.5,1.45,.095,1.25,.06,[.23,.32,.36],6);
  box(-4.75,.69,-7.45,.48,.075,.49,METAL,9);
  box(-4.75,.33,-7.45,.29,.65,.31,METAL,9);
  box(-4.78,.737,-7.45,.27,.016,.34,[.83,.77,.62],0);
  box(-4.33,.83,-7.27,.24,.16,.34,[.10,.24,.28],9);
  box(-4.33,.922,-7.27,.12,.013,.19,[.4,.91,.88],1.5);
  hotspots.push({id:'seuil_opening_trace',kind:'seuil-opening-clue',label:'Lire le relevé au chevet',x:-4.75,z:-7.45,interactionAnchor:{x:-4.78,y:.75,z:-7.45}},
   {id:'seuil_opening_recorder',kind:'seuil-opening-clue',label:'Consulter l’enregistreur du lit',x:-4.33,z:-7.27,interactionAnchor:{x:-4.33,y:.91,z:-7.27}});
  for(let i=0;i<8;i++){const w=15-i*1.2,d=18-i*1.4,y=5.02-i*.065;for(const x of [-w/2,w/2]){box(x,y,0,.045,.08,d,METAL);box(x,y-.047,0,.02,.015,d-.2,COOL,.25);}for(const z of [-d/2,d/2]){box(0,y,z,w,.08,.045,METAL);box(0,y-.047,z,w-.2,.015,.02,WARM,.25);}}
  // Calibration controls are anchored beside their instrument, not in the aisle.
  scientificCounter(4.36,-7.95,2.75,1.03,1.02,[.85,.60,.32]);
  for(const x of [3.72,5.0]){
   photonSlate(x,1.045,-7.9,.59,.40);
   station(x,-7.0,Math.PI,'work',['work'],{workHeight:1.02,observableLabel:'Vérifie les mesures à la console du Seuil'});
  }
  areaSign('LABORATOIRE DU SEUIL',0,-9.7,4.7,6.0);
  signs.push({text:'LABORATOIRE DU SEUIL',x:7.83,y:2.85,z:1.7,yaw:-Math.PI/2,width:5.4,kind:'area'});
 }
 function virageRoundTable(x,z){
  obstacle(x,z,1.6,1.6);
  const mill=[.55,.60,.66],blue=[.20,.28,.36];
  cylinder(x,.86,z,.8,.1,mill,9,20);cylinder(x,.793,z,.74,.045,blue,9,16);
  cylinder(x,.427,z,.145,.715,blue,9,12);cylinder(x,.095,z,.43,.11,mill,9,16);
  cylinder(x,.043,z,.45,.075,blue,9,16);
  cylinder(x+.28,1,z,.1,.2,WHITE);cylinder(x-.2,.96,z+.1,.2,.035,p.second);
  box(x-.45,.94,z-.22,.43,.035,.31,tint(p.accent,.7));
 }
 function virageChair(x,z,facing,sage){
  obstacle(x,z,.82,.84);const supportCollider=colliders.length-1;
  const cloth=sage?[.35,.47,.43]:[.27,.43,.55],frame=[.16,.24,.30];
  rounded(x,.49,z,.78,.15,.76,.12,cloth,6);
  if(sage){
   for(const dx of [-.27,.27])box(x+dx,.068,z,.115,.115,.66,frame,9);
   for(const dx of [-.26,.26])box(x+dx,.25,z,.095,.34,.26,frame,9);
  }else{
   cylinder(x,.077,z,.35,.124,frame,9,12);cylinder(x,.267,z,.082,.26,METAL,9,8);
  }
  rounded(x,.92,z+facing*.32,.77,.68,.10,.045,frame,9);
  box(x,.99,z+facing*.256,.65,.48,.035,cloth,6);
  return {supportCollider,seatHeight:.565};
 }
 function virageShelves(z){
  const frame=[.20,.27,.34],ledge=[.43,.49,.54],bronze=[.51,.37,.30];
  const x=-4.35,w=5.8;
  obstacle(-5.5,z,3.5,.72);obstacle(-3.2,z,3.5,.72);
  box(x,1.8,z-.29,w,3.6,.11,frame,9);
  for(const dx of [-2.84,0,2.84])box(x+dx,1.8,z,.12,3.6,.72,dx?bronze:ledge,9);
  box(x,3.6,z,w,.12,.72,ledge,9);box(x,.12,z,w-.1,.24,.7,frame,9);
  for(let row=0;row<3;row++){
   const y=.28+row*.66;box(x,y,z+.15,w,.075,1,ledge,9);
   for(const sx of [-5.5,-3.2])for(let j=0;j<7;j++){
    const c=PALETTES[(j+row+seed)%6].accent,xx=sx-1.35+j*.43;
    box(xx,y+.21,z+.19,.28,.3,.45,tint(c,.55));box(xx,y+.23,z+.425,.18,.06,.015,tint(WHITE,.82));
   }
  }
  box(x,3.49,z+.35,w-.25,.025,.06,WARM,.7);
 }
 function bar(){
  const plum=[.31,.15,.29],rose=[.91,.36,.65],gold=[.99,.69,.35];
  // Open ends and an uninterrupted centre aisle leave the staffed counter
  // and both listening alcoves connected to the public landing.
  recoveryCounter(-4.45,-5.75,5.5,1.6,1.06,[.71,.51,.38],true);
  box(-4.45,.26,-4.92,5.35,.035,.04,rose,.68);
  box(-4.45,1.15,-6.03,4.85,.05,.30,plum,6);
  for(const [i,x] of [-6.45,-5.55,-4.65,-3.75,-2.85].entries()){
   cylinder(x,1.27,-6.03,.10,.21,i%2?rose:gold,.21,8);
   cylinder(x,1.4,-6.03,.045,.09,METAL,0,8);
  }
  virageShelves(-8.75);
  station(-5.55,-7.18,0,'serve',['work'],{workHeight:1.06});
  station(-3.0,-7.18,0,'serve',['work'],{workHeight:1.06});
  for(const x of [-6.25,-4.5,-2.75]){
   const supportCollider=colliders.length,z=-3.65;
   obstacle(x,z,.48,.48);cylinder(x,.065,z,.24,.13,FRAME,9,12);
   cylinder(x,.143,z,.215,.06,[.44,.54,.58],9,12);
   cylinder(x,.222,z,.17,.105,[.50,.38,.30],9,10);
   cylinder(x,.41,z,.07,.39,METAL,9,8);
   cylinder(x,.65,z,.24,.12,x===-4.5?[.36,.44,.46]:[.25,.42,.52],6,16);
   station(x,z,Math.PI,'sit-drink',['social','leisure','meal'],{supportCollider,seatHeight:.62,poses:{social:'sit-social',meal:'sit-drink'}});
  }
  for(const z of [.3,4.0]){
   const x=4.0;
   virageRoundTable(x,z);for(const dz of [-1.32,1.32]){const s=virageChair(x,z+dz,Math.sign(dz),z>2);station(x,z+dz,dz>0?Math.PI:0,'sit-drink',['social','leisure','errand'],{...s,poses:{social:'sit-social'}});}
   pendant(x,z);
  }
  for(const z of [-5,-1.4]){box(7.85,1.27,z,.14,.024,2.6,rose,.55);box(7.85,2.09,z,.13,.025,2.6,gold,.42);}
  box(5.3,.036,-5.18,4.2,.034,3.5,plum,6);
  obstacle(5.3,-6.35,2.15,.58);
  rounded(5.3,.51,-6.35,2.15,1.02,.58,.08,[.19,.25,.29],9);
  box(5.3,.99,-6.35,2.10,.06,.56,[.42,.48,.52],9);
  box(5.3,.82,-6.055,1.78,.022,.014,[.61,.45,.30],.38);
  for(const dx of [-.46,.46])box(5.3+dx,.46,-6.052,.80,.53,.018,[.30,.36,.40],9);
  for(const x of [4.6,6]){box(x,1.42,-6.35,.63,.82,.64,METAL);cylinder(x,1.4,-5.99,.22,.06,DARK,0,10);cylinder(x,1.4,-5.95,.13,.03,rose,.35,10);}
  areaSign('LE VIRAGE',-4.35,-9.64,4.15,3.26);
  const exhibit=options.barArtwork;
  if(exhibit?.length===84){
   box(7.87,1.84,2.10,.10,1.28,1.92,FRAME);
   for(let iy=0;iy<7;iy++)for(let ix=0;ix<12;ix++)
    box(7.805,2.38-iy*.167,1.23+ix*.158,.025,.169,.16,exhibit[iy*12+ix]);
   hotspots.push({id:'virage-artwork',kind:'bar-artwork',label:'Voir l’illustration exposée',x:6.68,z:2.10,interactionAnchor:{x:7.79,y:1.84,z:2.10}});
  }
  areaSign('COMPTOIR DES INFUSIONS',-4.35,-9.58,4.3,2.65);
  areaSign('SALON D’ÉCOUTE',5.3,-6.7,3.0,2.42);
  hotspots.push({id:'bar-counter',kind:'activity',label:'Voir le menu du Virage',x:-.95,z:-4.75,interactionAnchor:{x:-1.66,y:1.07,z:-5.31},
   description:'Infusion et jus sans alcool, ou ferment alcoolisé. Le comptoir dépend de la présence de son équipe.'});
  hotspots.push({id:'bar-lounge',kind:'leisure',label:'Écouter la sélection du Virage',x:2.15,z:-2.15,interactionAnchor:{x:5.3,y:1.18,z:-5.95}});
 }
 function cantine(){
  for(const x of [-5.3,5.3]){
   const body=[.18,.31,.33],top=[.50,.58,.56],weave=x<0?[.33,.50,.53]:[.49,.43,.32];
   obstacle(x,3.5,1.85,5);rounded(x,.72,3.5,1.85,.15,5,.21,top,9);
   furniture('communal-table',x,3.5,1.85,5,.795);
   for(const dx of [-1.35,1.35]){
    obstacle(x+dx,3.5,.55,4.6);const supportCollider=colliders.length-1;
    rounded(x+dx,.385,3.5,.55,.15,4.6,.10,body,9);
    for(const z of [1.7,3.4,5.1])rounded(x+dx,.453,z,.55,.074,1.15,.12,weave,6);
    for(const z of [1.5,5.5]){
     box(x+dx,.062,z,.55,.12,.41,body,9);box(x+dx,.20,z,.145,.28,.29,body,9);
    }
    for(const z of [1.7,3.4,5.1])station(x+dx,z,dx>0?-Math.PI/2:Math.PI/2,'sit-eat',['meal','social','leisure'],{supportCollider,seatHeight:.49,poses:{social:'sit-social',leisure:'sit-drink'}});
   }
   for(const z of [1.5,5.5]){
    box(x,.066,z,1.64,.13,.44,body,9);box(x,.36,z,1.32,.61,.20,body,9);
    box(x,.638,z,1.72,.032,.27,top,9);
   }
   for(let j=0;j<3;j++){const z=1.7+j*1.7;box(x,.825,z,1.4,.035,.9,[.56,.57,.51]);cylinder(x,.86,z,.29,.025,WHITE);cylinder(x+.6,.96,z,.1,.2,p.second);box(x-.53,.855,z,.035,.025,.43,METAL);}
  }
  shopPlinth(-5.8,-5.8,3.7,2.1,.96,[.28,.33,.34],[.55,.57,.53],[.80,.60,.39]);
  for(const x of [-6.9,-5.8,-4.7]){box(x,1.01,-5.8,.9,.1,1.35,DARK);box(x,1.08,-5.8,.8,.06,1.23,METAL);for(const dz of [-.35,.1,.42])cylinder(x,1.16,-5.8+dz,.2,.1,[.58,.39,.2],0,8);}
  for(const x of [-7.45,-4.15])box(x,1.36,-5.65,.045,.75,.045,METAL);
  box(-5.8,1.74,-5.65,3.4,.07,1.35,METAL);for(const x of [-7.4,-4.2])box(x,1.45,-4.96,.025,.51,.025,[.5,.64,.64],4);box(-5.8,1.69,-4.96,3.2,.025,.025,[.5,.64,.64],4);
  // The right side is unmistakably a kitchen: hob, sink, hood and plate rack.
  shopPlinth(5.8,-5.8,3.7,2.1,.94,[.26,.37,.36],[.55,.57,.53],[.56,.73,.66]);box(5.2,.97,-5.8,1.5,.06,1.5,DARK);
  for(const x of [4.8,5.6])for(const z of [-6.2,-5.4]){cylinder(x,1.015,z,.24,.025,METAL,0,12);cylinder(x,1.15,z,.19,.24,WHITE,0,10);box(x,1.28,z,.46,.035,.06,METAL);}
  box(6.85,.97,-5.8,.95,.06,1.35,DARK);box(6.85,1,-5.8,.8,.025,1.2,[.35,.46,.47],4);cylinder(6.85,1.24,-6.38,.035,.55,METAL,0,6);box(6.85,1.5,-6.2,.06,.06,.4,METAL);
  box(5.4,2.6,-5.8,2.7,.35,2.2,METAL);box(5.4,3.1,-5.8,.85,.7,.8,METAL);
  for(const x of [-5.8,5.8]){if(x<0||!options?.foodStations)station(x,-4.05,Math.PI,'serve',['work'],{workHeight:.96});shopPlinth(x,-9.05,3.7,1.1,.9,[.28,.36,.37],[.54,.57,.53],[.59,.66,.61]);}
  for(let j=0;j<6;j++)cylinder(-6.8+j*.4,1.01,-9.05,.18,.12,WHITE,0,10);
  for(let j=0;j<4;j++)box(4.6+j*.8,1.2,-9.08,.6,.54,.7,WHITE);
  if(options?.foodStations){
  if(options?.cantineLocker){
   const x=-3.05,z=7.18;
   recoveryCounter(x,z,1.12,.54,.90,[.37,.77,.66],true);
   box(x,1.03,z,.90,.22,.39,[.11,.23,.27]);
   box(x,1.035,z-.203,.72,.055,.022,p.accent,1.2);
   station(x,z-.87,0,'work',['food-locker'],{workHeight:.96,observableLabel:'Récupère la caisse au guichet intérieur'});
  }
  station(-6.9,-4.05,Math.PI,'serve',['work'],{workHeight:.96});
  station(-5.8,-3.0,Math.PI,'serve',['food-deliver'],{workHeight:.96,observableLabel:'Dépose la caisse de denrées'});
  hotspots.push({id:'roof-fruit-receipt',kind:'activity',label:'Remettre une récolte',x:-5.8,z:-2.05});
  station(5.1,-4.05,Math.PI,'work',['food-cook'],{workHeight:1.02,observableLabel:'Poste de cuisson'});
  const {x,y,z}=CANTINE_COOK_PLATE;
  box(x,y-.054,z,.39,.075,.40,[.085,.15,.19],9);
  cylinder(x,y-.006,z,.18,.026,[.15,.22,.26],4,12);
  box(x,y-.048,z+.184,.082,.013,.016,[.29,.35,.36],4);
  station(6.8,-4.05,Math.PI,'work',['food-wash'],{workHeight:.96,observableLabel:'S’occupe de la vaisselle à l’évier'});
  station(5.8,-7.65,Math.PI,'work',['food-stock'],{workHeight:.90,observableLabel:'Vérifie les réserves de la Cantine'});
  station(-7.48,-2.74,Math.PI,'work',['food-deliver'],{workHeight:.96,fallbackTask:true,observableLabel:'Dépose la caisse au relais latéral'});
  box(-7.25,1.05,-4.78,.57,.08,.22,[.08,.21,.25],4);
  box(-7.25,1.07,-4.65,.46,.024,.025,[.19,.84,.87],1.5);
  const handoff=CANTINE_BOWL_COUNTER;
  shopPlinth(handoff.x,handoff.z,1.02,.66,handoff.y,[.12,.27,.29],[.45,.60,.61],[.28,.85,.71]);
  box(handoff.x,handoff.y+.008,handoff.z,.49,.015,.31,[.15,.28,.31],9);
  station(handoff.x,-4.08,0,'serve',['work'],{workHeight:handoff.y,bowlCashier:true,observableLabel:'Accueille au comptoir de la Cantine'});
  station(handoff.x+.96,handoff.z,Math.PI/2,'serve',['food-stock-bowl'],{workHeight:handoff.y,observableLabel:'Dépose un bol préparé au terminal d’Écho'});

  }
  const cooking=cycleVisual('cook_meal');box(4.25,1.02,-5.3,.65,.045,.65,WOOD);cylinder(4.25,1.07,-5.3,.24,.035,WHITE);if(cooking.stage>0){sphere(4.2,1.15,-5.3,.11,[.84,.5,.2]);sphere(4.38,1.15,-5.25,.09,[.31,.6,.22]);}
  areaSign('LIGNE DE SERVICE',-5.8,-9.65,2.2,3);areaSign('CUISINE OUVERTE',5.8,-9.65,2.2,3);
 }
 function shopPlinth(x,z,w,d,h,shell,cap,strip,pedestal=true){
  if(pedestal){obstacle(x,z,w,d);furniture('counter',x,z,w,d,h);}
  rounded(x,(h-.13)/2+.035,z,w-.05,h-.2,d-.08,.14,shell,9);
  rounded(x,h-.065,z,w,.13,d,.16,cap,9);
  box(x,h-.22,z+d*.472,w-.36,.022,.022,strip,.37);
 }
 function bakeryShelf(x,z,market=false){
  const steel=[.37,.43,.46],copper=market?(x<0?[.42,.67,.63]:[.69,.52,.32]):[.58,.41,.30],smoke=[.22,.29,.31];
  obstacle(x,z,3.5,.72);box(x,1.8,z-.29,3.5,3.6,.11,smoke,9);
  for(const dx of [-1.67,1.67]){
   box(x+dx,1.8,z,.13,3.6,.72,steel,9);
   box(x+dx,1.8,z+.371,.066,3.52,.024,copper,9);
  }
  box(x,3.6,z,3.5,.12,.72,steel,9);box(x,.12,z,3.4,.24,.7,METAL);
  for(let row=0;row<5;row++){
   const y=.28+row*.66;box(x,y-.011,z+.15,3.5,.097,1,steel,9);
   box(x,y-.014,z+.655,3.14,.028,.016,copper,market?.35:9);
   for(let j=0;j<7;j++){
    const c=PALETTES[(j+row+seed)%6].accent,xx=x-1.35+j*.43;
    box(xx,y+.21,z+.19,.28,.3,.45,tint(c,.55));box(xx,y+.23,z+.425,.18,.06,.015,tint(WHITE,.82));
   }
  }
  box(x,3.49,z+.35,3.15,.025,.06,WARM,.7);
 }
 function boulangerie(){
  for(const x of [-5.8,5.8]){
   obstacle(x,2.5,3.7,3.4);
   const smoked=x<0?[.29,.32,.32]:[.24,.34,.33],bronze=[.47,.34,.24],tile=[.55,.56,.51];
   shopPlinth(x,2.5,3.7,3.4,1.20,smoked,tile,[.68,.49,.29],false);
   rounded(x,1.25,2.5,3.8,.12,3.5,.17,tile,9);
   const face=x+(x<0?1:-1)*1.826;
   box(face,.58,2.5,.066,.69,2.60,[.16,.21,.23],9);
   box(face+(x<0?.045:-.045),.62,2.5,.025,.55,2.41,bronze,9);
   box(face+(x<0?.061:-.061),.81,2.5,.012,.024,2.16,[.82,.60,.36],.48);
   for(const dz of [-.70,0,.70])box(face+(x<0?.061:-.061),.45,2.5+dz,.012,.105,.022,[.51,.72,.68],.40);
   for(let row=0;row<3;row++)for(let j=0;j<4;j++){const xx=x-1.2+j*.8,zz=1.4+row*1.05;box(xx,1.37,zz,.65,.1,.75,WOOD);sphere(xx,1.55,zz,.22,[.72+j*.025,.42+row*.025,.16]);}
   block(x,1.3,-6,3.6,2.6,2.2,METAL);for(const y of [.65,1.9]){box(x,y,-4.87,3.2,1,.07,DARK);box(x,y,-4.82,2.8,.65,.025,[.63,.26,.09],.45);box(x,y+.32,-4.7,2,.08,.08,WHITE);}
   bakeryShelf(x,-9);for(const j of [-1,0,1])cylinder(x+j,3.1,-6,.18,.9,METAL);
  }
  plant(-6.8,7.8);plant(6.8,7.8);
  // The delivery point is on the customer side, outside the aisle and
  // the oven workstations. Only a carried order can be placed there.
  recoveryCounter(-2.63,6.62,1.18,.68,.88,[.85,.65,.37]);
  station(-2.63,7.56,Math.PI,'work',['food-flour'],{workHeight:.88,observableLabel:'Remet le sac de farine à la boulangerie'});
  station(-2.63,5.68,0,'work',['food-flour-receive','food-flour-order'],{workHeight:.88,observableLabel:'Réceptionne le sac de farine du fournil'});

  for(const x of [-5.8,5.8]){
   station(x,-4.49,Math.PI,'work',['work','food-bake'],{workHeight:1.05,observableLabel:'Vérifie la cuisson devant le four'});
   station(x,4.67,Math.PI,'work',['work'],{workHeight:1.25,observableLabel:'Vérifie les produits sur le comptoir'});
  }
  // Two actual stools beyond the display, with a passage between them.
  if(options?.foodStations){
   block(5.62,.45,6.86,3.16,.90,.66,METAL);
   rounded(5.62,.93,6.86,3.22,.12,.73,.14,WOOD,9);
   for(const x of [4.65,6.63]){
    const seat=chair(x,5.84,-1);
    station(x,5.84,0,'sit-eat',['meal'],{...seat,workHeight:.99,bakeryMealSeat:true});
   }
  }
 }

 // Reconstructed from the archived before/after captures; gameplay anchors stay put.
 function recoveryCounter(x,z,w,d,height,accent,closed=false){
  const graphite=[.14,.19,.22],edge=[.31,.41,.46],brushed=[.46,.53,.57];
  obstacle(x,z,w,d);furniture('counter',x,z,w,d,height);
  rounded(x,height-.066,z,w,.132,d,.145,brushed,9);
  rounded(x,height-.152,z,w-.09,.054,d-.08,.10,edge,9);
  for(const dx of [-1,1]){
   const sideX=x+dx*(w*.34);
   rounded(sideX,.08,z,w*.23,.16,d*.86,.085,edge,9);
   rounded(sideX,(height-.13)/2,z,w*.2,height-.13,d*.71,.075,graphite,9);
   for(let j=0;j<3;j++)box(sideX,.42+j*.06,z-d*.36,w*.11,.018,.021,accent,j===2?.45:9);
  }
  box(x,.30,z,w*.82,.073,d*.48,closed?graphite:edge,9);
  if(closed)box(x,.48,z+d*.18,w*.48,.34,.075,graphite,9);
 }
 function sportWeightRack(x,z){
  const chassis=x<0?[.12,.25,.28]:[.19,.23,.25],steel=[.48,.55,.56],light=x<0?[.36,.75,.81]:[.86,.62,.39];
  obstacle(x,z,3.5,.8);
  rounded(x,1.222,z,3.5,.156,.8,.12,steel,9);
  box(x,.38,z,2.91,.14,.16,chassis,9);
  for(const dx of [-1.32,1.32]){
   rounded(x+dx,.067,z,.66,.134,.76,.065,chassis,9);
   rounded(x+dx,.65,z,.45,1.16,.49,.065,chassis,9);
   box(x+dx,.90,z+.25,.13,.32,.016,steel,9);
   box(x+dx,1.03,z+.262,.10,.023,.014,light,.55);
  }
 }
 function sportLocker(x,z){
  const frame=x<0?[.12,.24,.27]:[.22,.24,.25],skin=x<0?[.28,.41,.43]:[.39,.42,.44],
   light=x<0?[.41,.82,.86]:[.92,.62,.37];
  obstacle(x,z,.9,.6);
  rounded(x,1.05,z,.9,2.1,.6,.084,frame,9);
  rounded(x,1.05,z+.283,.76,1.94,.07,.028,skin,9);
  box(x,1.84,z+.322,.53,.027,.021,light,.44);
  box(x+.245,1.075,z+.321,.092,.28,.019,DARK,9);
  box(x+.245,1.158,z+.333,.038,.048,.012,light,.5);
  for(let j=0;j<3;j++)box(x,.34+j*.045,z+.322,.47,.017,.016,DARK,9);
 }
 function sport(){
  // Full-height mirrors, wall bars and personal lockers make this a training room.
  for(const side of [-1,1]){box(side*7.91,2.05,1,.08,2.6,9,METAL);box(side*7.85,2.05,1,.025,2.4,8.8,[.39,.52,.54],4);}
  for(const x of [-6.9,-5.8,-4.7,4.7,5.8,6.9])sportLocker(x,-8.9);
  areaSign('ENTRAÎNEMENT',0,-9.7,2.6,3.5);
  for(const x of [-5.8,5.8])for(const z of [4.5,-1]){
   block(x,.2,z,2.8,.4,3.2,DARK);box(x,.43,z,2.4,.06,2.6,p.cloth);for(const dx of [-1.15,1.15]){box(x+dx,1.15,z-1,.12,1.8,.12,METAL);box(x+dx,1.95,z-.4,.12,.1,1.3,p.accent);}box(x,1.95,z-1,2.4,.1,.1,WHITE);screen(x,2.2,z-1,1,.45);
  }
  for(const x of [-5.8,5.8]){sportWeightRack(x,-6.8);for(let i=0;i<5;i++){const xx=x-1.2+i*.6;box(xx,1.4,-6.8,.5,.1,.1,WHITE);for(const dx of [-.18,.18])sphere(xx+dx,1.4,-6.8,.16,p.second);}screen(x,2.8,-9.5,3,1.6);}
  for(const x of [-5.8,5.8]){
   recoveryCounter(x,7.65,2.55,.94,1.02,x<0?[.32,.72,.76]:[.88,.53,.32]);
   photonSlate(x,1.05,7.65,.63,.40);
   station(x,8.55,Math.PI,'work',['work'],{workHeight:1.02,observableLabel:'Consulte le programme d’entraînement'});
   station(x,-5.96,Math.PI,'work',['work'],{workHeight:1.30,observableLabel:'Vérifie le matériel d’entraînement'});
  }
  // Floor-only warm-up bays leave the central aisle and staffed machines free.
  for(const x of [-2.85,2.85]){
   rounded(x,.012,-1,1.46,.022,1.75,.14,p.cloth,9);
   for(const dx of [-.57,.57])box(x+dx,.027,-1,.035,.005,1.34,p.accent,.25);
   station(x,-1,0,'stretch',['leisure'],{gymWarmup:true});
  }
 }
 function cinema(){
  screen(0,3.05,-9.5,13,3.4,[.42,.68,.92]);
  for(const x of [-5.8,5.8])for(const z of [5.5,1.3,-3]){
   for(const dx of [-1,1]){
    const xx=x+dx,cloth=z<0?[.20,.32,.37]:z<4?[.27,.34,.43]:[.35,.30,.35],shell=[.18,.23,.27];
    const supportCollider=colliders.length;
    obstacle(xx,z,1.45,1.4);
    station(xx,z-.035,Math.PI,'sit-social',['leisure'],{supportCollider,seatHeight:.6325,audienceSeat:true});
    box(xx,.33,z,1.25,.22,1.19,shell,9);
    rounded(xx,.535,z-.035,1.22,.195,1.14,.15,cloth,6);
    rounded(xx,.995,z+.50,1.24,.94,.27,.12,shell,9);
    rounded(xx,1.08,z+.398,1.12,.67,.17,.076,cloth,6);
    rounded(xx,1.37,z+.44,1.04,.20,.24,.107,tint(cloth,1.19),6);
    box(xx,1.15,z+.639,.77,.018,.011,p.second,.38);
    for(const arm of [-.65,.65]){
     box(xx+arm,.70,z,.125,.19,1.21,shell,9);
     cylinder(xx+arm,.813,z-.4,.092,.029,DARK,0,8);
     box(xx+arm,.347,z+.25,.099,.59,.13,METAL,9);
    }
    for(const dz of [-.43,.43])box(xx,.14,z+dz,.96,.14,.13,shell,9);
   }
   box(x,.025,z-1.2,3.6,.025,.07,p.accent,.7);
  }
  for(const x of [-7.75,7.75])for(const z of [-7,-1,5])box(x,2.8,z,.08,3.4,.8,DARK);
  box(0,4.9,6,1.1,.5,1.4,METAL);sphere(0,4.9,5.25,.14,p.accent,1.4);
  // Two controls are reachable from the side aisle below the actual projector.
  recoveryCounter(4.05,7.82,2.75,1.02,.99,[.55,.69,.75],true);
  for(const x of [3.40,4.70]){
   photonSlate(x,1.015,7.85,.65,.4);
   station(x,6.9,0,'work',['work'],{workHeight:.99,observableLabel:'Vérifie la console de projection'});
  }
  areaSign('SALLE DE PROJECTION',0,-9.34,.83,4);
  if(building.address){
   box(-1.85,.64,5.2,.13,1.25,.11,METAL,9);box(-1.85,1.35,5.2,.68,.48,.13,FRAME,9);
   box(-1.85,1.35,5.278,.55,.33,.018,[.82,.50,.28],1.1);
   hotspots.push({id:'cinema-program',kind:'cinema',label:'Ouvrir le programme des films',x:-1.85,z:5.5});
  }
 }
 function musique(){
  block(-5.8,.22,-4.7,3.7,.44,5,WOOD);
  for(const [dx,dz,r] of [[0,0,.7],[-1,-.5,.42],[1,-.5,.42],[-.6,1,.35],[.7,1,.35]]){cylinder(-5.8+dx,.8,-4.7+dz,r,1, METAL,0,16);cylinder(-5.8+dx,1.32,-4.7+dz,r,.05,WHITE,0,16);}
  for(const dx of [-1.5,1.5]){cylinder(-5.8+dx,1.25,-6.5,.04,2.5,METAL);cylinder(-5.8+dx,2.5,-6.5,.5,.04,p.second,0,16);}
  block(5.8,.8,-4.5,3.6,1.6,1.7,DARK);box(5.8,1.65,-4,3.5,.1,1,WOOD);for(let i=0;i<15;i++)box(4.2+i*.23,1.74,-3.75,.2,.06,.55,i%3?WHITE:DARK);
  for(const x of [-5.8,5.8]){sofa(x,5);for(let j=0;j<6;j++)box(x-1.4+j*.56,3,-9.7,.25,2.3,.12,tint(p.cloth,j%2?.6:1));}
  cylinder(5.8,1.2,0,.055,2.4,METAL);sphere(5.8,2.5,0,.15,DARK);cylinder(5.8,.06,0,.5,.12,METAL);obstacle(5.8,0,1,1);
  for(const x of [4.80,6.18]){
   photonSlate(x,1.72,-3.87,.65,.39);
   station(x,-3.22,Math.PI,'work',['work'],{workHeight:1.68,observableLabel:'Vérifie les réglages de la console de son'});
  }
 }
 function jeux(){
  for(const x of [-5.8,5.8])for(const z of [5,0,-5]){
   block(x,.8,z,2.6,1.6,1.6,DARK);box(x,1.75,z-.5,2.6,1.8,.6,METAL);screen(x,2,z-.15,2.1,1.2,PALETTES[mod(Math.round(z)+seed,6)].accent);box(x,1.3,z+.6,2.6,.15,1,p.cloth);
   for(const dx of [-.55,.55]){cylinder(x+dx,1.45,z+.6,.08,.23,p.second);sphere(x+dx,1.62,z+.6,.12,p.accent);}for(let j=0;j<3;j++)cylinder(x+.6+j*.24,1.41,z+.8,.08,.06,PALETTES[j].accent);
  }
  for(const x of [-5.8,5.8])art(x,3.3,-9.5,seed+Math.round(x));
  for(const x of [-5.8,5.8])for(const z of [5,0,-5]){box(x,2.8,z-.37,2.6,.32,.9,p.cloth,6);box(x,2.8,z+.11,2.2,.18,.025,p.accent,.8);box(x,.65,z+.82,.34,.23,.025,METAL);box(x,.66,z+.84,.025,.12,.012,DARK);box(x,.45,z+.84,.2,.05,.012,p.second);}
  areaSign('JEUX D’ARCADE',0,-9.68,2.5,3.3);
  for(const x of [-5.8,5.8])for(const z of [-5,0])
   station(x,z+1.28,Math.PI,'work',['work'],{workHeight:1.37,observableLabel:'Vérifie les commandes d’une borne d’arcade'});
 }
 function memoryReadingTable(x,z){
  obstacle(x,z,2.5,1.5);
  const alloy=[.48,.56,.53],frame=[.20,.32,.33];
  rounded(x,.65,z,2.5,.14,1.5,.18,alloy,9);
  for(const dx of [-.85,.85]){
   box(x+dx,.071,z,.24,.124,1.11,frame,9);
   box(x+dx,.35,z,.13,.46,.70,frame,9);
  }
  cylinder(x+.28,.8,z,.1,.2,WHITE);cylinder(x-.2,.76,z+.1,.2,.035,p.second);
  box(x-.45,.73,z-.22,.43,.035,.31,tint(p.accent,.7));
 }
 function bibliotheque(){
  for(const z of [-8.9,-4.6,-.3,4]){memoryBank(-4.8,z,3.5,2.45,4);station(-4.8,z+1.2,Math.PI,'read',['leisure','errand','work']);}
  // Open-sided acoustic alcoves are real walls, with a broad continuous aisle.
  for(const z of [-6.8,-2.5,1.8]){block(-5.05,1.6,z,3.9,3.2,.16,FRAME,9);box(-5.05,3.22,z,3.9,.045,.2,PHOTON,.46);furniture('memory-alcove-divider',-5.05,z,3.9,.16,3.2);}
  const couch=projectionBench(4.8,5.2);for(const dx of [-1.1,0,1.1])station(4.8+dx,5.05,Math.PI,'sit-read',['leisure','social','errand'],{...couch,poses:{social:'sit-social'}});
  memoryReadingTable(4.8,2.8);cylinder(4.8,.79,2.8,.25,.14,FRAME,0,6);prismFrame(4.8,1.28,2.8,1.5,.8);
  recoveryCounter(5.2,-2.2,2.8,1.55,.94,[.75,.57,.38],true);const seat=chair(5.2,-.93,1);archiveReader();station(5.2,-.93,Math.PI,'sit-read',['leisure','work','errand'],seat);memoryBank(4.8,-8.9,3.5,2.45,4);
  recoveryCounter(5.2,-5.9,2.8,1.1,.88,[.33,.72,.74],true);for(let i=0;i<5;i++)memoryCartridge(4.2+i*.5,.89,-5.9,.94,PHOTON);
  // A separate, visible terminal on the accessible aisle side of the
  // counter. The prism remains the reader for written fragments.
  box(4.12,.925,-5.89,.54,.09,.70,FRAME);
  box(4.24,1.08,-5.89,.12,.33,.12,METAL);
  box(4.14,1.40,-5.89,.15,.57,.96,FRAME);
  box(4.058,1.41,-5.89,.02,.47,.84,DARK);
  for(let i=0;i<4;i++)box(4.039,1.56-i*.087,-5.89,.014,.024,.64-i*.09,PHOTON,.55);
  box(3.95,.955,-5.89,.31,.047,.62,METAL);
  hotspots.push({id:'library-image-terminal',kind:'image-terminal',label:'Ordinateur du catalogue',x:3.02,z:-5.89,
   interactionAnchor:{x:4.036,y:1.38,z:-5.89}});
  for(let i=0;i<6;i++){box(6.82,1.5,-5.6+i*.43,.1,2.5+(i%2)*.45,.085,FRAME);box(6.75,2.6,-5.6+i*.43,.035,.3,.085,PHOTON,.35);}
  areaSign('CARTOUCHES DE MÉMOIRE',-4.8,-10.66,2.85,3.4);areaSign('FRAGMENTS ET VOIX',4.8,-10.66,2.85,3.4);
 }
 function laverie(){
  for(const x of [-5.8,5.8])for(const z of [-5.8,-1.5]){
   block(x,1,z,3.5,2,2.3,WHITE);for(const dx of [-.9,.9]){box(x+dx,1.1,z+1.18,1.45,1.7,.05,METAL);sphere(x+dx,.95,z+1.23,.55,DARK);sphere(x+dx,.95,z+1.32,.37,[.12,.31,.4],.2);box(x+dx,1.75,z+1.24,.7,.1,.03,p.accent,.7);}
  }
  const waitingBenches=[];
  for(const x of [-5.8,5.8]){
   table(x,4.4);for(let j=0;j<4;j++)box(x,.82+j*.1,4.4,1.3,.09,.9,PALETTES[j].cloth);
   waitingBenches.push({x,supportCollider:colliders.length});bench(x,7.5);shelf(x,-9,false);
  }
  for(const x of [-5.8,5.8])for(const z of [-5.8,-1.5])
   station(x,z+1.61,Math.PI,'work',['work'],{workHeight:1.26,observableLabel:'Vérifie le panneau de commande de la laveuse'});
  for(const x of [-5.8,5.8]){
   // Face an actual washer door rather than the seam between the machines.
   station(x-Math.sign(x)*.9,.13,Math.PI,'work',['errand'],{workHeight:1.26,laundryVisit:'check'});
  }
  for(const {x,supportCollider} of waitingBenches)for(const dx of [-.92,.92])
   station(x+dx,7.56,0,'sit-social',['laundry-bench'],{supportCollider,seatHeight:.56,laundryVisit:'bench'});
 }
 function hopital(){
  const clinical=[.75,.84,.8],medical=[.2,.55,.56];
  function careMark(x,y,z,size=.55){
   box(x,y,z,size*1.15,size*1.15,.045,DARK);
   for(const side of [-1,1]){box(x+side*size*.27,y,z+.03,size*.3,size*.19,.015,medical,.5);box(x,y+side*size*.27,z+.03,size*.19,size*.3,.015,medical,.5);}
  }
  // Low reception with knee space, rounded nosing and an accessible side return.
  framedCounter(5.8,4.8,3.7,1.65,1.02,clinical);box(5.8,.52,5.57,3.45,.83,.08,medical);
  framedCounter(7.13,3.35,.8,1.3,.76,clinical);screen(5.2,1.4,4.45,.85,.52,medical);box(5.2,1.07,4.95,.7,.04,.25,DARK);careMark(5.8,.63,5.63);
  const receptionist=chair(5.8,3,-1);station(5.8,3,0,'sit-work',['work'],receptionist);
  for(const z of [.1,-1.35])for(const x of [5.05,6.55]){const seat=chair(x,z,-1);station(x,z,0,'sit-social',['errand','social'],seat);}
  plant(6.7,7.7,.9);box(7.88,1.45,1.5,.12,.52,.28,WHITE);box(7.8,1.45,1.5,.06,.16,.2,medical);
  for(const z of [-5.6,1.8]){
   // 1.05 x 2.2 m mattress over an open, wheeled 1.18 x 2.35 m frame.
   const x=-5.8;obstacle(x,z,1.28,2.4);furniture('care-bed',x,z,1.18,2.35,.72);
   box(x,.48,z,1.18,.14,2.35,METAL);rounded(x,.65,z,1.05,.18,2.2,.08,clinical,6);box(x,.76,z+.31,1.06,.035,1.45,[.31,.57,.6],6);rounded(x,.81,z-.77,.8,.18,.43,.08,WHITE,6);
   for(const dz of [-1.18,1.18]){box(x,.86,z+dz,1.23,.54,.075,medical);box(x,.98,z+dz+.045,.86,.045,.018,WHITE);}
   for(const dx of [-.49,.49])for(const dz of [-.94,.94]){box(x+dx,.29,z+dz,.06,.32,.06,METAL);cylinder(x+dx,.12,z+dz,.1,.12,DARK,0,8);}
   for(const dx of [-.65,.65]){box(x+dx,.93,z,.055,.055,1.45,METAL);for(const dz of [-.7,.7])box(x+dx,.79,z+dz,.045,.3,.045,METAL);}
   // IV pole, fluid bag and a pulse display on its own narrow wheeled stand.
   obstacle(-7.05,z-.65,.45,.45);cylinder(-7.05,1.05,z-.65,.022,2.1,METAL,0,6);box(-7.05,.08,z-.65,.48,.055,.48,METAL);box(-7.05,2.07,z-.65,.42,.035,.035,METAL);box(-7.2,1.87,z-.65,.2,.31,.075,clinical,4);box(-7.2,1.39,z-.65,.014,.65,.014,WHITE);
   obstacle(-4.45,z-.8,.5,.5);box(-4.45,.71,z-.8,.055,1.35,.055,METAL);box(-4.45,.08,z-.8,.48,.08,.48,METAL);screen(-4.45,1.55,z-.8,.57,.39,medical,false);
   for(let j=0;j<5;j++)box(-4.64+j*.085,1.55+(j%3)*.037,z-.702,.07,.018,.008,medical,.8);
   station(-4.45,z+.45,-Math.PI/2,'work',['work'],{workHeight:.95});
  }
  // Two separate care rooms, with wide doors opening toward the central aisle.
  block(-6.35,1.45,-1.9,5.3,2.9,.18,clinical,8);
  for(const [z,depth] of [[-8.6,3.2],[-2.85,2.3],[.1,1.2],[3.55,1.3]])block(-3.8,1.45,z,.18,2.9,depth,clinical,8);
  for(const z of [-5.6,1.8]){box(-3.8,2.77,z,.22,.26,2.6,medical);furniture('care-room-door',-3.8,z,.18,2.6,2.9);}
  furniture('care-room-divider',-6.35,-1.9,5.3,.18,2.9);
  // Low sealed medical storage, not warehouse shelves.
  block(5.8,1.1,-8.85,3.5,2.2,.72,clinical,8);box(5.8,1.4,-8.46,3.2,1.4,.025,[.28,.44,.43],4);
  for(const y of [.85,1.45]){box(5.8,y,-8.34,3.25,.045,.08,WHITE);for(let i=0;i<4;i++){box(4.65+i*.76,y+.19,-8.35,.31,.3,.12,WHITE);box(4.65+i*.76,y+.19,-8.27,.24,.05,.018,medical);}}
  for(const x of [5.67,5.93])box(x,1.4,-8.27,.035,.27,.04,METAL);
  framedCounter(5.8,-5.6,2.6,1.4,.85,METAL);for(const x of [4.7,6.9])for(const z of [-6.1,-5.1])cylinder(x,.07,z,.08,.12,DARK,0,8);
  box(5.6,.93,-5.6,1,.07,.7,WHITE);box(6.4,1.03,-5.6,.4,.28,.35,clinical);careMark(6.4,1.06,-5.41,.2);
  areaSign('SOINS',-5.8,-9.72,2.4,2.7);areaSign('MATÉRIEL MÉDICAL',5.8,-9.68,2.65,3.4);
  hotspots.push({id:'hospital-reception',kind:'venue',label:'Accueil · Hôpital des aurores',x:3.2,z:4.8,description:'Accueil médical, salle d’attente et deux salles de soins cloisonnées, ouvertes sur une allée accessible.'});
 }
 function belvedere(){
  for(const x of [-5.8,5.8]){
   bench(x,5.5);plant(x,1.4,1.4);block(x,.35,-5.3,2.8,.7,2.8,WOOD);cylinder(x,1.35,-5.3,.11,1.9,METAL);box(x,2.3,-5.7,.7,.55,2.2,WHITE);box(x,2.3,-4.55,.65,.5,.08,p.accent,.8);
   station(x-Math.sign(x)*2.20,-5.3,Math.sign(x)*Math.PI/2,'idle',['belvedere-lookout'],{belvedereLookout:true});
   box(x,3.2,-9.7,4,3.6,.08,[.11,.25,.35],.6);for(let j=0;j<8;j++){const h=.8+(j%4)*.35;box(x-1.7+j*.48,2+h/2,-9.55,.3,h,.04,[.14,.21,.28]);sphere(x-1.7+j*.48,2+h,-9.48,.045,p.second,1);}
  }
  for(const x of [-7.75,7.75])for(const z of [-6,0,6])box(x,2.8,z,.06,3,3.7,[.1,.23,.32],.5);
  for(const x of [-5.8,5.8]){
   framedCounter(x,-2.43,2.5,.85,1.05,METAL);
   photonSlate(x,1.08,-2.43,.68,.41);
   station(x,-1.58,Math.PI,'work',['work'],{workHeight:1.05,observableLabel:'Consulte la console de repérage du belvédère'});
  }
 }
 function epicerie(){
  if(options?.foodStations){
   const x=-2.26,z=7.34;
   recoveryCounter(x,z,1.04,.52,.94,[.41,.72,.61]);
   photonSlate(x+.27,1.0,z,.35,.26);
   box(x-.22,1.03,z,.30,.17,.31,[.20,.30,.32],9);
   box(x-.22,1.10,z-.159,.24,.022,.015,p.accent,1.6);
   station(x,6.44,0,'work',['food-collect'],{workHeight:.94,observableLabel:'Prend la denrée au comptoir de retrait'});
  }
  // Dry goods occupy two low, open gondolas rather than six bookcases.
  for(const z of [-5.8,-1.3]){
   const x=-5.8;obstacle(x,z,3.5,1.15);furniture('grocery-gondola',x,z,3.5,1.15,1.7);
   for(const dx of [-1.66,1.66])rounded(x+dx,.85,z,.16,1.7,1.11,.073,[.23,.37,.34],9);
   rounded(x,.073,z,3.5,.13,1.15,.13,[.17,.27,.27],9);
   for(let row=0;row<3;row++){const y=.25+row*.55;rounded(x,y,z,3.5,.065,1.15,.115,[.47,.55,.50],9);box(x,y+.08,z+.575,3.37,.10,.024,[.31,.48,.42],9);
    for(let j=0;j<6;j++){const xx=x-1.4+j*.56,c=PALETTES[(j+row)%6].cloth;if(row===1){cylinder(xx,y+.21,z,.115,.35,c,0,8);cylinder(xx,y+.4,z,.115,.025,METAL,0,8);}else{box(xx,y+.21,z,.32,.34,.42,c,6);box(xx,y+.24,z+.22,.21,.1,.012,WHITE);}}
   }
  }
  // A glazed cold wall has visible shelves, bottles and door handles.
  for(const x of [4.6,6.6]){
   obstacle(x,-8.8,1.85,1.1);box(x,1.13,-9.24,1.85,2.26,.18,[.23,.32,.37],9);
   for(const dx of [-.875,.875]){
    box(x+dx,1.13,-8.8,.10,2.26,1.1,[.29,.42,.46],9);
    box(x+dx,1.13,-8.235,.088,2.22,.037,[.52,.63,.64],9);
   }
   for(const y of [.15,.75,1.35,2.2]){
    box(x,y,-8.8,1.85,.07,1.1,[.48,.57,.57],9);
    box(x,y,-8.245,1.76,.045,.025,[.57,.68,.65],9);
   }
   for(const y of [.45,1.05,1.65])for(const dx of [-.5,0,.5]){cylinder(x+dx,y,-8.8,.11,.4,[.5,.64,.54],0,8);cylinder(x+dx,y+.23,-8.8,.055,.07,WHITE,0,6);}
   for(const dx of [-.8,.8])box(x+dx,1.13,-8.23,.025,2.05,.02,[.5,.64,.64],4);for(const y of [.12,2.15])box(x,y,-8.23,1.6,.025,.02,[.5,.64,.64],4);box(x+.65,1.2,-8.18,.045,.5,.055,METAL);box(x,2.23,-8.2,1.7,.035,.04,COOL,.8);
  }
  // Slatted produce crates carry recognizable separate fruit, leafy greens and roots.
  shopPlinth(5.8,5,3.7,2.6,.73,[.34,.43,.37],[.55,.59,.53],[.76,.61,.37]);
  for(let j=0;j<6;j++){
   const x=4.65+(j%3)*1.16,z=4.4+Math.floor(j/3)*1.2;box(x,.78,z,1.03,.07,1.02,WOOD);
   for(const dz of [-.49,.49]){box(x,.94,z+dz,1.05,.25,.055,WOOD);box(x,1.01,z+dz,.87,.035,.06,tint(WOOD,.6),5);}
   for(const dx of [-.5,.5])box(x+dx,.94,z,.055,.25,1,WOOD);
   for(const dx of [-.25,.2])for(const dz of [-.2,.2]){const c=[[.72,.22,.12],[.77,.55,.15],[.19,.43,.2]][j%3];sphere(x+dx,.99,z+dz,j%3===2?.16:.13,c);if(j%3===2)box(x+dx,1.12,z+dz,.18,.045,.12,[.28,.52,.25]);}
  }
  shopPlinth(-5.8,5,3.7,2.2,.92,[.23,.37,.37],[.53,.59,.57],[.43,.71,.66]);box(-6.4,.96,5,1.85,.055,1.35,DARK);screen(-4.65,1.31,4.7,.68,.44);box(-4.65,1,4.7,.07,.35,.07,METAL);box(-5.15,.98,5.05,.45,.05,.62,METAL);
  for(let i=0;i<3;i++){box(-6.8+i*.62,1.1,5,.35,.22,.5,PALETTES[i].cloth);box(-6.8+i*.62,1.22,5,.2,.035,.3,WHITE);}
  obstacle(5.8,-3.8,3.3,1.5);for(const x of [4.75,5.8,6.85]){rounded(x,.68,-3.8,.85,1.25,1.3,.10,[.32,.43,.39],9);
   rounded(x,1.34,-3.8,.9,.08,1.35,.10,[.54,.59,.52],9);
   box(x,1.242,-3.143,.67,.021,.014,[.80,.61,.34],.42);cylinder(x,1.52,-3.8,.28,.28,[.59,.45,.28],0,10);}
  areaSign('ÉPICERIE SÈCHE',-5.8,-9.72,2.25,3.5);areaSign('PRODUITS FRAIS',5.8,-9.72,2.7,3.3);station(-5.8,3.4,0,'serve',['work'],{workHeight:.92});
  if(options?.foodStations)station(-3.65,3.5,-1.55,'serve',['food-soup'],{workHeight:.92,observableLabel:'Remet la caisse de soupes au personnel de l’épicerie'});
  // Small shared meal counter, separate from stock aisles and the checkout.
  if(options?.foodStations){
   block(5.8,.45,-.10,3.2,.90,.72,METAL);
   rounded(5.8,.93,-.10,3.28,.12,.78,.14,p.cloth,9);
   for(const x of [4.6,5.8,7]){
    const seat=chair(x,1.07,1);
    station(x,1.07,Math.PI,'sit-eat',['meal'],{...seat,workHeight:.99,groceryMealSeat:true});
   }
  }

 }
 function ecole(){
  if(building.address){
   framedCounter(5.7,-7.25,2.8,1.05,.94,METAL);photonSlate(5.7,.99,-7.2,.64,.45);
   areaSign('CENTRE DE RECRUTEMENT',5.7,-9.5,3,4);
   hotspots.push({id:'jobs-office',kind:'civic-office',office:'jobs',label:'Consulter le Centre de recrutement',x:3.15,z:-7.1});
  }
  // Six pupil tables use photon slates below a shared demonstration wall.
  for(const x of [-5.8,5.8])for(const z of [-3.5,.7,4.9]){
   framedCounter(x,z,2.8,1.2,.74,WOOD);furniture('student-table',x,z,2.8,1.2,.74);
   const seat=chair(x,z+1.18,1);station(x,z+1.18,Math.PI,'sit-read',['work','leisure','errand'],seat);
   for(const dx of [-.75,.65])photonSlate(x+dx,.765,z,.64,.45);
   cylinder(x+1.12,.89,z-.32,.09,.28,[.4,.43,.31],0,8);for(const dx of [-.03,.03])box(x+1.12+dx,1.06,z-.32,.017,.32,.017,p.second);
  }
  box(0,2.22,-9.7,10.6,2.1,.12,WOOD);box(0,2.22,-9.61,10.3,1.86,.025,[.13,.25,.22]);box(0,1.24,-9.45,10.5,.075,.32,WOOD);
  for(let i=0;i<5;i++){box(-4.5+i*.75,2.65,-9.58,.32,.035,.012,WHITE);box(-4.5+i*.75,2.4,-9.58,.43,.025,.012,[.68,.73,.6]);}
  for(const x of [-1.1,.8,2.7]){box(x,2.38,-9.57,.025,.75,.012,WHITE);box(x+.3,2.02,-9.57,.6,.025,.012,WHITE);}
  framedCounter(5.8,-7.2,3.4,1.4,.86,WOOD);cylinder(6.5,1.25,-7.2,.34,.55,[.31,.49,.51],4,12);cylinder(6.5,.96,-7.2,.24,.1,WOOD,0,10);
  cylinder(4.7,1.04,-7.1,.12,.32,WHITE,0,8);box(4.7,1.31,-7.1,.16,.34,.1,METAL);box(4.8,1.46,-7.1,.34,.08,.15,METAL);sphere(5.55,1.3,-7.2,.37,[.33,.48,.49]);box(5.55,.99,-7.2,.06,.3,.06,WOOD);
  memoryBank(-5.8,-8.8,3.5,1.75,3);
  // Coat pegs and cubbies visibly distinguish the entry from a workplace.
  box(-7.9,1.6,5.1,.09,.16,4.2,WOOD);for(const z of [3.4,4.2,5,5.8,6.6]){box(-7.77,1.58,z,.22,.06,.06,METAL);box(-7.74,1.26,z,.24,.43,.32,p.cloth,6);}
  areaSign('LECTURE',-5.8,-9.65,2.35,2.5);areaSign('SCIENCES',5.8,-9.65,2.8,2.5);
 }
 function police(){
  for(const z of [4.7,-2.2]){
   const seat=desk(-5.8,z,1);
   station(-5.8,z+1.27,Math.PI,'sit-work',['work'],{...seat,workHeight:.94,observableLabel:'Consulte les signalements au bureau'});
  }
  bench(5.8,5);bench(5.8,1.3);
  const publicBench=colliders.length-1;
  for(const x of [5.05,6.55])station(x,1.33,0,'sit-social',['police-bench'],
   {supportCollider:publicBench,seatHeight:.56,policeVisit:'bench'});

  for(const x of [-5.8,5.8]){
   shelf(x,-8.9,true);screen(x,3.4,-9.4,2.6,1.2);for(let j=0;j<3;j++)box(x-1+j,2.4,-9.3,.5,.3,.025,WHITE,.4);
  }
  block(5.8,.7,-4,3.4,1.4,1.5,METAL);for(let j=0;j<4;j++)box(4.6+j*.8,1.52,-4,.5,.23,.6,PALETTES[j].cloth);plant(6.7,7.8);
  box(5.8,1.82,-3.29,2.32,.32,.1,FRAME,9);
  areaSign('ACCUEIL · SIGNALEMENTS',5.8,-3.229,1.82,2.25);
  station(5.8,-2.62,Math.PI,'idle',['police-guide'],{policeVisit:'guide'});

 }
 function electronique(){
  modelProps.push({name:'TV_2',x:5.8,y:1.5,z:5.1,scale:1,yaw:0});
  for(const x of [-5.8,5.8])for(const z of [5,-.5,-6]){
   block(x,.7,z,3.7,1.4,2,METAL);box(x,1.45,z,3.8,.1,2.1,DARK);for(const dx of [-.9,.9]){screen(x+dx,2.1,z-.3,1.2,.85,PALETTES[mod(seed+Math.round(z),6)].accent);box(x+dx,1.59,z-.31,.075,.18,.10,METAL);box(x+dx,1.56,z+.45,.9,.06,.42,WHITE);}
  }
  for(const x of [-5.8,5.8]){screen(x,3.4,-9.5,3.5,1.8);for(let j=0;j<5;j++)box(x-1.3+j*.65,2,-9.4,.35,.4,.15,p.second,.3);}
  for(const x of [-5.8,5.8]){
   // Front tables are public displays; staff keep the rear service counters.
   for(const dx of [-1.42,-.98].map(d=>d*Math.sign(x)))for(const dz of [-.35,.10]){
    box(x+dx,1.57,5.55+dz,.31,.14,.23,[.18,.28,.33],9);
    for(const j of [-1,1])box(x+dx+j*.09,1.65,5.55+dz,.04,.025,.17,p.accent,.25);
   }
   station(x-Math.sign(x)*2.32,5.35,Math.sign(x)*Math.PI/2,'repair',['electronics-display'],{workHeight:1.50,electronicsDisplay:true});
  }
  for(const x of [-5.8,5.8])for(const z of [-.5,-6])
   station(x,z+1.44,Math.PI,'work',['work'],{workHeight:1.50,observableLabel:'Vérifie le matériel au comptoir électronique'});
 }
 function vetements(){
  for(const x of [-5.8,5.8])for(const z of [-5.5,.3]){
   for(const dx of [-1.6,1.6]){box(x+dx,1.4,z,.1,2.8,.1,METAL);box(x+dx,.07,z,.45,.14,.9,METAL);}box(x,2.8,z,3.3,.08,.08,WHITE);obstacle(x,z,3.5,1.7);
   for(let j=0;j<6;j++){const xx=x-1.3+j*.52,c=PALETTES[(j+seed)%6].cloth;box(xx,2.25,z,.35,1.05,.8,c);box(xx,2.45,z, .48,.42,.95,c);box(xx,2.72,z,.2,.04,.4,WOOD);}
  }
  for(const x of [-5.8,5.8]){block(x,.5,5.5,3.5,1,2,WOOD);for(let j=0;j<4;j++)box(x-.8+j*.55,1.06,5.5,.7,.12,1.2,PALETTES[j].cloth);screen(x<0?-3.05:x,2.7,-9.5,3,3,[.38,.53,.57]);}
  for(const x of [-5.8,5.8]){
   station(x-0.64,6.94,Math.PI,'work',['work'],{workHeight:1.06,observableLabel:'Vérifie les vêtements sur le comptoir'});
   station(x+0.64,6.94,Math.PI,'work',['work'],{workHeight:1.06,observableLabel:'Vérifie les vêtements sur le comptoir'});
  }
 }
 function consigne(){
  const recycle=[.24,.65,.46],glass=[.29,.55,.62];
  const bottle=(x,y,z,c=glass)=>{cylinder(x,y+.24,z,.12,.48,c,4,8);cylinder(x,y+.55,z,.055,.16,c,4,8);cylinder(x,y+.65,z,.065,.05,WHITE,0,8);};
  const can=(x,y,z)=>{cylinder(x,y+.18,z,.13,.36,METAL,0,10);cylinder(x,y+.18,z,.134,.18,recycle);cylinder(x,y+.37,z,.13,.025,WHITE,0,10);};
  // A return machine, with a real intake tray, receipt slot and 24-hour display.
  block(-5.8,1.7,3.9,3.6,3.4,2.5,WHITE);box(-5.8,.24,5.18,3.35,.38,.09,METAL);
  box(-5.8,2.05,5.17,1.5,1.1,.06,METAL);box(-5.8,2.05,5.21,1.24,.84,.035,DARK);
  box(-5.8,1.6,5.48,1.6,.13,.7,METAL);box(-5.8,1.69,5.48,1.3,.045,.58,DARK);
  screen(-4.65,2.55,5.2,.68,.85,recycle);box(-4.65,1.55,5.24,.7,.12,.05,DARK);box(-4.65,1.42,5.28,.32,.25,.015,WHITE);
  box(-5.8,3.04,5.2,3.2,.08,.04,recycle,.8);box(-6.8,2.67,5.23,.55,.5,.04,DARK);floorNumber(24,-6.8,2.67,5.26,.3,recycle);
  bottle(-6.15,1.72,5.42);can(-5.52,1.72,5.5);
  // The belt and its guide rails visibly carry containers into the sorting area.
  block(-5.8,.57,.1,2.4,1.14,4.9,METAL);box(-5.8,1.17,.1,2.05,.1,4.8,DARK);
  for(let i=0;i<12;i++)box(-5.8,1.24,-2.1+i*.4,1.94,.035,.1,[.38,.45,.44]);
  for(const x of [-6.97,-4.63])box(x,1.4,.1,.085,.35,4.9,recycle);
  for(const z of [-1.65,.1,1.85]){bottle(-6.2,1.26,z);can(-5.4,1.26,z+.18);}
  // Three open bins have distinct color bands and visible sorted contents.
  for(const [i,z]of [4.7,.1,-4.5].entries()){
   const c=[recycle,glass,[.79,.57,.27]][i];obstacle(5.8,z,3.5,2.4);
   box(5.8,.12,z,3.5,.24,2.4,METAL);
   for(const x of [4.1,7.5])box(x,.85,z,.1,1.7,2.4,METAL);
   for(const dz of [-1.15,1.15]){box(5.8,.85,z+dz,3.5,1.7,.1,METAL);box(5.8,1.6,z+dz,3.52,.22,.13,c);}
   box(5.8,.99,z+1.215,1,.35,.02,WHITE);
   for(let j=0;j<4;j++){const x=4.7+j*.72;if(i===0)can(x,.24,z);else if(i===1)bottle(x,.24,z);else box(x,.39,z,.6,.3,.85,tint(WOOD,1.2));}
  }
  // Crates waiting for collection sit behind the conveyor, clear of the aisle.
  block(-5.8,.18,-6.8,3.7,.36,1.9,WOOD);
  for(const x of [-6.75,-4.85]){box(x,.8,-6.8,1.65,.9,1.6,recycle);for(let i=0;i<3;i++)box(x-.55+i*.55,.85,-5.98,.12,.6,.04,DARK);bottle(x,1.25,-6.8);}
  bench(5.8,8);screen(5.8,3.15,-9.5,3.1,1.1,recycle);pendant(-5.8,3.9,false);
  hotspots.push({id:'consigne-return',kind:'activity',label:'Déposer les canettes et les bouteilles',x:-5.8,z:6.2,interactionAnchor:{x:-5.8,y:1.69,z:5.62},description:'Automate de consigne disponible 24 h sur 24. Les contenants de votre inventaire sont triés et repris contre des crédits du jeu.'});
 }
 function pawnshop(){
  const gold=[.91,.69,.31];
  // An open-framed glass display keeps the jewelry visible from player height.
  block(-5.8,.53,4.7,3.7,1.06,2.3,WOOD);box(-5.8,1.1,4.7,3.8,.12,2.4,METAL);box(-5.8,1.18,4.7,3.45,.04,2.05,p.cloth,6);
  for(const x of [-7.58,-4.02]){box(x,1.54,4.7,.04,.72,2.25,[.4,.6,.62],4);for(const z of [3.6,5.8])box(x,1.55,z,.055,.8,.055,METAL);}
  for(const z of [3.58,5.82])box(-5.8,1.95,z,3.7,.06,.06,gold);
  for(const x of [-6.85,-6.05]){cylinder(x,1.24,4.8,.22,.065,gold,0,12);cylinder(x,1.28,4.8,.14,.03,p.cloth,6,12);sphere(x,1.37,4.6,.085,x<-6.5?p.accent:p.second);}
  for(let i=0;i<9;i++){const a=(i/8)*Math.PI*1.7;sphere(-4.8+Math.cos(a)*.45,1.27,4.7+Math.sin(a)*.6,.045,gold);}
  sphere(-4.8,1.29,5.35,.12,p.accent);box(-5.8,1.25,4,.23,.08,.75,gold);box(-5.8,1.31,4,.38,.08,.35,WHITE);
  // Reception includes a small balance and a customer-facing assessment screen.
  block(5.8,.65,5,3.7,1.3,1.9,WOOD);rounded(5.8,1.37,5,3.85,.14,2.05,.1,WHITE);
  screen(6.7,1.96,4.75,1.05,.72,p.accent);box(6.7,1.58,4.75,.09,.38,.09,METAL);box(6.7,1.5,5.35,.9,.055,.4,DARK);
  box(4.85,1.51,4.95,1.55,.1,.8,METAL);box(4.85,1.99,4.95,.08,.9,.08,gold);box(4.85,2.43,4.95,1.45,.055,.08,gold);
  for(const x of [4.25,5.45]){box(x,2.17,4.95,.02,.5,.02,gold);cylinder(x,1.9,4.95,.28,.055,gold,0,12);}
  box(5.9,1.49,5.5,.45,.055,.55,p.cloth,6);chair(6.6,2.7,-1);
  // A secondhand radio and camera, complete with speakers, lens and carry strap.
  block(-5.8,.65,-.3,3.5,1.3,2,WOOD);box(-5.8,1.34,-.3,3.65,.08,2.15,WHITE);
  box(-6.5,1.77,-.3,1.45,.78,.6,p.cloth);box(-6.77,1.78,.02,.75,.55,.025,DARK);
  for(let i=0;i<5;i++)box(-7.06+i*.14,1.78,.04,.035,.47,.018,METAL);
  box(-5.94,1.82,.025,.23,.28,.025,WHITE);cylinder(-6.9,2.55,-.5,.018,1.1,METAL,0,6);
  box(-4.85,1.65,-.25,.95,.55,.62,DARK);box(-4.85,1.67,.11,.38,.38,.18,METAL);sphere(-4.85,1.67,.22,.14,[.25,.47,.53],4);
  box(-4.85,1.99,-.25,.55,.06,.05,WOOD);for(const x of [-5.1,-4.6])box(x,1.9,-.25,.04,.18,.05,WOOD);
  // Old memory cartridges, repaired goods and a waiting bench mark the reuse shop.
  shelf(-5.8,-7.8,true,3);shelf(5.8,-7.8,false,3);bench(5.8,-.5);
  block(-5.8,.48,-4,2.4,.96,1.55,WOOD);box(-5.8,1,-4,2.5,.08,1.65,p.cloth,6);
  cylinder(-5.8,1.12,-4,.35,.12,METAL);cylinder(-5.8,1.64,-4,.04,.95,METAL);cylinder(-5.8,2.13,-4,.44,.25,WARM,.8,12);
  art(5.8,3.3,-9.5);pendant(-5.8,4.7,true);
  hotspots.push({id:'pawnshop-trade',kind:'activity',label:'Faire estimer et vendre vos trouvailles',x:3.2,z:5,description:'Présentez les bijoux et objets de réemploi de votre inventaire au comptoir. Les échanges utilisent uniquement des crédits fictifs du jeu.'});
  station(4.85,6.42,Math.PI,'work',['work'],{workHeight:1.40,observableLabel:'Consulte la balance du comptoir d’évaluation'});
  station(6.70,6.42,Math.PI,'work',['work'],{workHeight:1.40,observableLabel:'Vérifie l’écran du comptoir d’évaluation'});
 }
 function apartment(){
  // Six floor plans rearrange functional zones, not just their paint colors.
  const plans=[['living','kitchen','bed','desk','dining','bath'],['desk','living','bath','dining','kitchen','bed'],['bed','dining','kitchen','bath','living','desk'],['bath','desk','living','bed','dining','kitchen'],['dining','bed','bath','living','desk','kitchen'],['kitchen','living','desk','dining','bath','bed']];
  const arrangement=[...plans[hash(residentId)%plans.length]];
  // Keep private sanitary fixtures behind the front lounge and out of the
  // doorway cone without erasing the other varied apartment arrangements.
  const bath=arrangement.indexOf('bath');
  if(bath%3===0){const back=bath+2;[arrangement[bath],arrangement[back]]=[arrangement[back],arrangement[bath]];}
  const zones=arrangement.map((kind,i)=>({kind,x:i<3?-5.8:5.8,z:[5.3,-.5,-6.3][i%3]}));
  for(const x of [-5.8,5.8])for(const z of [2.4,-3.4]){
   block(x,.49,z,3.6,.98,.12,tint(p.wall,1.12),7);box(x,1.01,z,3.7,.07,.18,WOOD);
   for(let j=0;j<4;j++)box(x+Math.sign(x)*(.45+j*.4),1.92,z,.075,1.82,.12,WOOD);
  }
  for(const {kind,x,z} of zones){
   const side=Math.sign(x);
   if(kind==='bed'){
    block(x,.32,z,3.5,.64,4.1,WOOD);rounded(x,.79,z,3.3,.32,3.9,.16,WHITE);box(x,.98,z+.45,3.36,.11,2.8,p.cloth);box(x,.99,z+1.1,3.39,.13,.7,tint(p.second,.65),6);
    box(x,1.1,z-1.95,3.6,1.25,.18,tint(p.cloth,.75),6);for(const dx of [-.8,.8])rounded(x+dx,1.01,z-1.34,1.25,.24,.72,.13,WHITE,6);for(const dx of [-1.35,-.45,.45,1.35])box(x+dx,1.15,z-1.84,.025,1.04,.018,WOOD);
    for(const dx of [-1.65,1.65]){box(x+dx,.5,z-1.7,.25,.9,.3,METAL);sphere(x+dx,1.12,z-1.7,.14,p.second,.8);}
    box(x,2.55,z-2.1,3.65,.15,.12,WOOD);
    hotspots.push({id:'rest',kind:'rest',label:'Se reposer près du lit',x:side*3.2,z});
   }else if(kind==='kitchen'){
    homeAnchors.fridge={x:x+side*1.25,y:1.32,z:z-1.17};homeAnchors.kitchen={x,y:1.36,z:z+.48};
    block(x,.62,z,3.8,1.24,2,METAL);rounded(x,1.28,z,3.95,.12,2.1,.1,WHITE);box(x,.14,z+1.01,3.58,.035,.02,WARM,.45);
    for(const dx of [-1.25,0,1.25]){box(x+dx,.65,z+1.03,1.08,1.05,.055,p.cloth);box(x+dx,.97,z+1.07,.45,.055,.035,WHITE);}
    box(x-1,1.36,z+.1,1.15,.04,1.15,DARK);for(const dz of [-.3,.3])cylinder(x-1,1.4,z+.1+dz,.2,.025,p.accent,.7,16);
    box(x+.85,1.37,z+.05,1.1,.04,.85,tint(p.cloth,1.18),8);box(x+.85,1.65,z-.4,.06,.6,.06,METAL);box(x+.85,1.92,z-.23,.06,.06,.35,METAL);
    for(let i=0;i<3;i++)cylinder(x-.2+i*.28,1.53,z-.7,.09,.36,PALETTES[(seed+i)%6].accent);
    block(x+side*1.25,1.2,z-1.55,.85,2.4,.7,WHITE);box(x+side*1.25,1.3,z-1.17,.65,.08,.025,p.accent,.5);
    hotspots.push({id:'meal',kind:'meal',label:'Prendre un repas dans la cuisine',x:side*3.2,z});
    station(side*3.2,z+.76,side*Math.PI/2,'drink-water',['home-water'],{id:'home:kitchen-water'});
    hotspots.push({id:'kitchen-water',kind:'water',networkTap:true,label:'Utiliser le robinet de la cuisine',x:side*3.2,z:z+.76,interactionAnchor:{x:x+.85,y:1.9,z:z-.23}});
    if(hasHousehold)station(side*3.3,z,side*Math.PI/2,'home-clean',['clean','meal'],{poses:{meal:'eat'},workHeight:1.2});
   }else if(kind==='bath'){
    // Place the fixed-size sanitary capsule after scaling the surrounding home.
    homeBath={x,z,side};
   }else if(kind==='living'){
    homeAnchors.shelf={x:x+side*1.5,y:1.2,z:z-1.6};rug(x,z);const seat=sofa(x,z);
    block(x+side*1.5,.6,z-1.6,.6,1.2,.6,WOOD);cylinder(x+side*1.5,1.6,z-1.6,.035,1.4,METAL);cylinder(x+side*1.5,2.3,z-1.6,.3,.3,p.second,.6);
    hotspots.push({id:'leisure',kind:'leisure',label:'Prendre un moment au salon',x:side*3.2,z});
    if(hasHousehold){
     station(side*3.28,z-.15,side*Math.PI/2,'home-tidy',['tidy']);
     station(x-side*.8,z,Math.PI,'sit-social',equippedHouseholdScreen?['personal','home-screen']:['personal'],{...seat});
     // PNJ-40-OBJ-20 (Bible): Sacha's old screen is a fixed narrative
     // prop, not a working TV, terminal, new collectible or media source.
     if(equippedHouseholdScreen||residentId==='sacha'){
      const screenX=x-side*.8,screenZ=z-1.98,working=equippedHouseholdScreen;
      box(screenX,1.55,screenZ,working?1.78:1.24,working?1.06:.86,.17,DARK,9);
      box(screenX,1.55,screenZ+.095,working?1.62:1.06,working?.92:.68,.025,working?[.19,.25,.29]:[.088,.098,.115],0);
      box(screenX,1.16,screenZ-.09,.10,.73,.13,METAL,9);
      obstacle(screenX,screenZ,working?1.80:1.26,.24);
      homeAnchors[working?'television':'legacyScreen']={x:screenX,y:1.55,z:screenZ};
     }
    }
   }else if(kind==='desk'){
    homeAnchors.desk={x:x+.1,y:.94,z:z+.39};const seat=desk(x,z,0,false);prismFrame(x,1.43,z-.35,1.2,.76);
    for(let i=0;i<3;i++)memoryCartridge(x-1.4+i*.38,.945,z+.18,.72,PHOTON);photonSlate(x+.95,.95,z+.2,.61,.48);
    if(hasHousehold){
     station(side*3.28,z,side*Math.PI/2,'home-project',['project','home-drawing'],{workHeight:.91});
     if(Object.hasOwn(HOME_READING,residentId))station(x,z+1.27,Math.PI,'sit-read',['home-reading'],seat);
    }
   }
   else{table(x,z,Boolean(seed&1));for(const dz of [-1.35,1.35])chair(x,z+dz,Math.sign(dz));plant(x+side*1.3,z-1.5,.65);}
  }
  if(building.playerHomes?.[residentId]){
   const kitchen=zones.find(v=>v.kind==='kitchen'),living=zones.find(v=>v.kind==='living'),bedroom=zones.find(v=>v.kind==='bed'),side=Math.sign(bedroom.x);
   const tvX=Math.sign(living.x)*7.65;
   box(tvX,1.9,living.z,.20,1.13,1.95,DARK,9);box(tvX-Math.sign(tvX)*.115,1.90,living.z,.035,.94,1.75,[.28,.43,.49],4);
   hotspots.push({id:'apartment-tv',kind:'television',label:'Allumer la télé',x:Math.sign(living.x)*3.16,z:living.z+.68});
   block(bedroom.x-side*.2,1.2,bedroom.z+2.32,2.5,2.4,.45,WOOD,9);
   box(bedroom.x-side*.2,1.15,bedroom.z+2.57,2.3,2.1,.08,tint(p.wall,.80),9);
   for(const dx of [-.22,.22])box(bedroom.x+dx,1.23,bedroom.z+2.64,.10,.36,.05,WHITE,9);
   for(const [storageId,label,pos,dz] of [['fridge','Ouvrir le frigo',kitchen,-.62],['cabinet','Ouvrir le placard',living,-1.15],['wardrobe','Ouvrir la penderie',bedroom,1.88]])
    hotspots.push({id:'home-'+storageId,kind:'storage',storageId,label,x:Math.sign(pos.x)*3.14,z:Math.min(8,pos.z+dz)});
  }
  for(const x of [-5.8,5.8])box(x,5.09,0,.16,.12,17.6,WOOD);
  const collection=indexOf(resident||{id:residentId})%5,personal=zones.find(z=>z.kind==='desk');
  if(collection===1)plant(personal.x+Math.sign(personal.x)*1.1,personal.z-1.5,.7);
  else if(collection===2){cylinder(personal.x,1.42,personal.z+.1,.3,.15,WOOD);box(personal.x,1.75,personal.z+.1,.09,.7,.09,METAL);sphere(personal.x,2.1,personal.z+.1,.11,p.accent);}
  else if(collection===3)for(let i=0;i<4;i++)sphere(personal.x-1.3+i*.7,.94+.13+(i%2)*.04,personal.z,.13+(i%2)*.04,PALETTES[(seed+i)%6].accent);
  else if(collection===4){box(personal.x,1.15,personal.z+.3,.8,.3,.45,DARK);for(let i=0;i<4;i++)box(personal.x-.3+i*.2,1.32,personal.z+.32,.1,.04,.3,WHITE);}
  terminal('apartment',resident?`Chez ${resident.name}`:'Découvrir cet appartement');
  const lookout=[-8.65,-8.2,-7.75,-7.3,-6.7].find(z=>!colliders.some(c=>Math.abs(c.x)<c.w/2+.40&&Math.abs(z-c.z)<c.d/2+.40));
  if(lookout!==undefined)hotspots.push({id:'home-loggia',kind:'detail',label:'Loggia panoramique',x:0,z:lookout,description:'Un renfoncement vitré ouvre la vue sur les crêtes et les tours d’Aurora. La fenêtre ne s’ouvre pas sur la rue.'});
 }

 if(type==='elevator')elevator();
 else{
  shell();
  if(type==='lobby')lobby();
  else if(type==='landing')landing();
  else if(type==='apartment')apartment();
  else{
   if(['cafe','cantine','boulangerie','epicerie'].includes(venueId))hotspots.push({id:`${venueId}_meal`,kind:'meal',label:'Prendre un repas sur place',x:venueId==='cafe'?2.3:3.2,z:1});
   if(building.address&&['cafe','cantine'].includes(venueId)||venueId==='cantine'&&options?.foodStations){
    const point=venueId==='cafe'?{x:-1.1,z:-3.7}:options?.foodStations?{x:CANTINE_BOWL_COUNTER.x,z:-2.64,interactionAnchor:CANTINE_BOWL_COUNTER}:{x:2.95,z:-4.3};
    box(point.x-.43,1.22,point.z-.6,.32,.28,.15,METAL,9);
    box(point.x-.43,1.24,point.z-.515,.25,.19,.012,[.34,.84,.72],1.1);
    hotspots.push({id:'food-register',kind:'activity',label:venueId==='cantine'&&options?.foodStations?'Terminal d’achat · Écho':'Payer au comptoir',...point});
   }
   if(building.address&&['epicerie','boulangerie','marche','vetements','electronique'].includes(venueId)){
    const point=venueId==='epicerie'?{x:-3.05,z:4.7}:{x:-2.85,z:5.6};
    box(point.x-.6,.68,point.z-1.12,.14,1.3,.11,METAL,9);
    box(point.x-.6,1.31,point.z-1.1,.44,.34,.16,FRAME,9);box(point.x-.6,1.31,point.z-1.002,.39,.27,.015,[.34,.84,.72],1.15);
    hotspots.push({id:'retail-counter',kind:'checkout',label:'Terminal d’achat Écho · Voir le catalogue',...point});
   }
   if(['galerie','jardin','place','sport','cinema','musique','jeux','bibliotheque','belvedere'].includes(venueId))hotspots.push({id:'venue_leisure',kind:'leisure',label:'Profiter de cette activité',x:-3.2,z:1});
   ({atelier,jardin,gare,cafe,bar,archives,place,observatoire,marche,fabrique,galerie,seuil,cantine,boulangerie,sport,cinema,musique,jeux,bibliotheque,laverie,hopital,belvedere,epicerie,ecole,police,electronique,vetements,consigne,pawnshop,club_resonance:musique,atelier_reversible:fabrique,serre_semences:jardin}[venueId]||atelier)();
   if(distinctEnvelope||['bar','cantine','gare'].includes(venueId))publicUtilities();
   // These services used to exist in menus without a physical sanitary room.
   const campusWc={
    cantine:{x:-6,z:7.50,turn:0,name:'de la Cantine'},
    gare:{x:-5.75,z:7,turn:0,name:'du centre d’approvisionnement'},
    sport:{x:-4.50,z:-4,turn:3,name:'du centre sportif'},
    laverie:{x:-4.50,z:2,turn:3,name:'de la laverie'},
    boulangerie:{x:-5,z:8,turn:3,name:'de la boulangerie'},
    epicerie:{x:6.25,z:8.25,turn:1,name:'de l’épicerie'},
    ecole:{x:-6.25,z:8,turn:3,name:'de l’école'},
    cinema:{x:-6.25,z:8.25,turn:3,name:'du cinéma'},
    marche:{x:-6.5,z:8.25,turn:3,name:'du Marché circulaire'},
    musique:{x:6.5,z:8.25,turn:1,name:'du Studio des échos'},
    jeux:{x:-6.5,z:8.25,turn:3,name:'de l’Arcade'},
    electronique:{x:6.5,z:8.25,turn:1,name:'du magasin électronique'},
    consigne:{x:-6.5,z:8.25,turn:3,name:'de la Consigne circulaire'},
    fabrique:{x:-6.5,z:8.25,turn:3,name:'de la Fabrique partagée'},
    observatoire:{x:6.5,z:8.25,turn:1,name:'de l’Observatoire'},
    police:{x:-6.5,z:8.25,turn:3,name:'du Poste de quartier'},
    jardin:{x:6.5,z:8.25,turn:1,name:'de la Serre des racines'},
    belvedere:{x:6.5,z:8.25,turn:1,name:'du Belvédère des vents'},
    vetements:{x:-6.25,z:-8.75,turn:0,name:'du Vestiaire des couleurs'},
    pawnshop:{x:-6.5,z:8.25,turn:3,name:'du Comptoir des trouvailles'},
   }[venueId];
   if(campusWc){
    const id=venueId+'-toilet';
    const cabin=addPrivacyCabin({id:venueId+'-wc',hotspotId:id,...campusWc});
    // Match the neighbouring surfaces, while retaining the café silhouette and the glass/metal switch.
    const finishes={
     marche:{shell:[.38,.53,.48],floor:[.40,.46,.43],mat:8,trim:[.42,.73,.64]},
     musique:{shell:[.43,.39,.34],floor:[.35,.30,.24],mat:5,trim:[.74,.56,.33]},
     jeux:{shell:[.31,.32,.45],floor:[.18,.21,.25],mat:9,trim:[.59,.47,.80]},
     electronique:{shell:[.37,.48,.56],floor:[.36,.40,.43],mat:9,trim:[.35,.65,.81]},
     consigne:{shell:[.39,.50,.42],floor:[.33,.39,.36],mat:7,trim:[.50,.75,.63]},
     fabrique:{shell:[.36,.42,.45],floor:[.32,.36,.39],mat:9,trim:[.40,.65,.65]},
     observatoire:{shell:[.29,.36,.48],floor:[.29,.34,.46],mat:7,trim:[.44,.58,.78]},
     police:{shell:[.41,.47,.43],floor:[.39,.45,.41],mat:8,trim:[.60,.71,.59]},
     jardin:{shell:[.36,.52,.45],floor:[.36,.49,.41],mat:8,trim:[.53,.76,.63]},
     belvedere:{shell:[.31,.44,.56],floor:[.34,.42,.48],mat:9,trim:[.48,.66,.79]},
     vetements:{shell:[.43,.40,.49],floor:[.38,.33,.41],mat:9,trim:[.65,.57,.74]},
     pawnshop:{shell:[.47,.42,.35],floor:[.40,.36,.30],mat:7,trim:[.73,.62,.46]}
    };
    if(finishes[venueId])cabin.finish=finishes[venueId];
    compactSanitaryBasin(cabin);
    const [dx,dz]=cabin.turn===3?[.03,0]:[0,.03];
    furniture('sanitary-pod',cabin.x,cabin.z,cabin.turn?2.64*cabin.sz:3.72*cabin.sx,cabin.turn?3.72*cabin.sx:2.64*cabin.sz,2.90);
    hotspots.push({id,kind:'toilet',label:'Utiliser les sanitaires',...cabin.outside,
     interactionAnchor:{x:cabin.x+dx,y:.55,z:cabin.z+dz}});
   }
   if(options?.managementTerminal===true){
    // A compact dedicated computer, separated from the public point of sale.
    const free=(x,z,r=.42)=>!colliders.some(c=>Math.abs(x-c.x)<c.w/2+r&&Math.abs(z-c.z)<c.d/2+r);
    const bays=[[-1.65,6.2],[1.65,6.2],[-1.55,-6.6],[1.55,-6.6]];
    for(let z=-Math.floor(roomDepth/2)+2;z<=Math.floor(roomDepth/2)-2;z+=1)
     for(let x=1.6;x<roomWidth/2-1;x+=1)bays.push([x,z],[-x,z]);
    const bay=bays.find(([x,z])=>free(x,z,.46)&&free(x,z+1,.53)&&
     Math.hypot(x-spawn.x,z-spawn.z)>1.6&&hotspots.every(h=>Math.hypot(x-h.x,z+1-h.z)>1.16));
    if(bay){const [x,z]=bay;
     block(x,.53,z,.70,1.06,.48,FRAME,9);
     box(x,1.25,z,.62,.37,.10,METAL,9);
     box(x,1.25,z+.061,.54,.29,.016,p.accent,1.2);
     box(x,1.074,z+.17,.43,.026,.14,DARK,9);
     signs.push({text:'GESTION',x,y:1.59,z:z+.08,yaw:0,width:.71,kind:'identity'});
     hotspots.push({id:'management-computer',kind:'management-terminal',label:'Ordinateur de gestion',x,z:z+1,
      interactionAnchor:{x,y:1.25,z:z+.125}});
    }
   }
   terminal(['consigne','pawnshop'].includes(venueId)?'activity':'venue',building.venueNames?.[venueId]||VENUE_NAMES[venueId]||'Examiner le lieu');
  }
 }
 if(type==='venue'&&options?.foodStations&&['bibliotheque','epicerie','observatoire','place','bar','cantine','cinema','ecole','galerie','jeux','sport','belvedere'].includes(venueId))
  activityStations.push(...friendChatStations(venueId,{width:roomWidth,depth:roomDepth,spawn,exit,colliders}));
 if(type==='venue'&&options?.foodStations&&['bar','jardin','marche','place'].includes(venueId))
  activityStations.push(...outingChatStations(venueId,{width:roomWidth,depth:roomDepth,spawn,exit,colliders,activityStations}));
 if(type==='venue'){const tasks={cantine:[['cook_meal','Préparer un repas',3.2,-5.8]],atelier:[['sort_parts','Trier les pièces',-3.2,3.8],['repair_radio','Réparer un appareil',3.2,-2.3]],jardin:[['grow_planter','Cultiver le bac de droite',3.2,4]]};for(const [id,label,x,z]of tasks[venueId]||[])hotspots.push({id:'repeatable-'+id,activityId:id,kind:'repeatable',label,x,z});}
 if(type==='apartment'){const kitchen=hotspots.find(p=>p.kind==='meal');if(kitchen)hotspots.unshift({...kitchen,id:'repeatable-cook_meal',kind:'repeatable',activityId:'cook_meal',label:'Préparer un repas dans la cuisine'});}
 // Housing format enlarges the existing coherent layout and all collision,
 // spawn and interaction coordinates together. It never moves a doorway.
 const playerFormat=type==='apartment'?building.playerHomes?.[residentId]:null;
 const f=playerFormat?playerFormat.layoutScale:type==='apartment'&&['Compact','Standard','Spacieux','Loft'].includes(options?.apartmentFormat?.label)?
  Math.max(1,Math.min(1.15,options.apartmentFormat.layoutScale/.88)):1;
 if(Number.isFinite(f)&&f!==1){
  const point=p=>{if(!p)return;if(Number.isFinite(p.x))p.x*=f;if(Number.isFinite(p.z))p.z*=f;};
  point(spawn);point(exit);Object.values(homeAnchors).forEach(point);
  colliders.forEach(c=>{point(c);c.w=Math.max(c.minW??0,c.w*f);c.d=Math.max(c.minD??0,c.d*f);});
  sanitaryFixtures.forEach(point);
  for(const list of [hotspots,activityStations,signs,fixtures,modelProps])for(const item of list){
   point(item);point(item.interactionAnchor);point(item.anchor);point(item.position);
  }
  for(const [kind,args] of ops){
   if(!['box','cylinder','sphere'].includes(kind))continue;
   args[0]*=f;args[2]*=f;args[3]*=f;if(kind==='box')args[5]*=f;
  }
 }
 if(homeBath){
  const scale=Number.isFinite(f)?f:1;
  const x=homeBath.x*scale,z=homeBath.z*scale,side=homeBath.side,turn=side>0?1:3;
  const cab=addPrivacyCabin({id:'home-wc',hotspotId:'toilet',name:'du logement',x,z,turn});
  compactSanitaryBasin(cab);
  hotspots.push({id:'toilet',kind:'toilet',label:'Utiliser les toilettes',...cab.outside,interactionAnchor:{x:x-side*.03,y:.55,z}});
 }
 const title=type==='lobby'?`${building.label} · Hall`:type==='landing'?`${building.label} · ${getBuildingFloors(building,residents)[floor].label}`:type==='elevator'?`${building.label} · Ascenseur · ${floor===0?'RDC':`Étage ${floor}`}`:type==='apartment'?(playerFormat?.label||`Appartement de ${resident?.name||residentId}`):building.venueNames?.[venueId]||VENUE_NAMES[venueId]||'Espace partagé';
 const identity={label:title,kind:type==='venue'?architecture.kind:type,ceilingHeight:type==='venue'?architecture.ceiling:5.3,floorFinish:type==='venue'?architecture.finish:'existing',areas:type==='venue'?(architecture.areas||[['main',title,0,0,15,18]]).map(([id,label,x,z,width,depth])=>({id,label,x,z,width,depth})):[]};
 if(distinctEnvelope||['bar','place','gare','seuil','cinema'].includes(venueId)||hasHousehold||greenhouseStations||activityStations.some(s=>s.observableLabel))authoredStationApproaches();
 const circulationPositions=distinctEnvelope||venueId==='bar'?authoredCirculation():null;
 const suffix=type==='lobby'?'':['landing','elevator'].includes(type)?`:${floor}`:':'+(type==='venue'?venueId:residentId);
 // Stations describe furniture; the presentation layer navigates walkable paths between them.
 return {id:`${sceneBuildingId}:${type}${suffix}`,...(streetEntry?{streetEntry}:{}),buildingId:building.id,type,floor,...(type==='venue'?{venueId}:{}),...(type==='apartment'?{residentId,...(options?.apartmentFormat?{homeAnchors}:{})}:{}),title,identity,signs,fixtures,modelProps,...(elevatorStops?{elevatorStops}:{}),width:roomWidth*(Number.isFinite(f)?f:1),depth:roomDepth*(Number.isFinite(f)?f:1),spawn,exit,colliders,hotspots,activityStations,...(openingBed?{openingBed}:{}),...(circulationPositions?{circulationPositions}: {}),
  ...(sanitaryFixtures.length?{sanitaryFixtures}:{}),...(privacyCabin?{privacyCabin}:{}),
  draw(api){for(const [name,args] of ops){if(typeof api?.[name]!=='function')throw new TypeError(`Missing geometry primitive: ${name}`);api[name](...args);}for(const fixture of sanitaryFixtures)drawStandardToilet(api,fixture);for(const basin of basinMeshes)drawStandardBasin(api,basin);}
 };
}

/** Resolve a walkable threshold even where a skyline tower is behind a frontage. */
export function ensureSafeEntrances(catalog){
 const inside=(p,b)=>Math.abs(p.x-b.x)<b.w/2+.08&&Math.abs(p.z-b.z)<b.d/2+.08;
 const safe=d=>{const p={x:d.x-Math.sin(d.yaw)*1.8,z:d.z+Math.cos(d.yaw)*1.8};return p.x>=-64.7&&p.x<=64.7&&p.z>=-104.7&&p.z<=31.7&&!catalog.buildings.some(b=>inside(d,b)||inside(p,b));};
 for(const b of catalog.buildings){if(safe(b.door))continue;const candidates=[{x:b.x,z:b.z+b.d/2+.65,yaw:0},{x:b.x,z:b.z-b.d/2-.65,yaw:Math.PI},{x:b.x-b.w/2-.65,z:b.z,yaw:Math.PI/2},{x:b.x+b.w/2+.65,z:b.z,yaw:-Math.PI/2}];for(const t of [-.4,-.25,.25,.4])candidates.push({x:b.x+t*b.w,z:b.z+b.d/2+.65,yaw:0},{x:b.x+t*b.w,z:b.z-b.d/2-.65,yaw:Math.PI},{x:b.x-b.w/2-.65,z:b.z+t*b.d,yaw:Math.PI/2},{x:b.x+b.w/2+.65,z:b.z+t*b.d,yaw:-Math.PI/2});const choice=candidates.find(safe);if(choice)b.door=choice;}
 for(const b of catalog.buildings)if(b.streetVenueIds)b.storefronts=buildStorefronts(b);
 if(catalog.buildings.some(b=>b.address))bridgeConnections(catalog);
 return catalog;
}

/** Pick a safe standing point beside a resident, never inside them or a peer. */
export function findResidentArrival(actor,canStand,occupants=[]){
 if(!actor||!Number.isFinite(actor.x)||!Number.isFinite(actor.z)||typeof canStand!=='function')return null;
 const heading=Number.isFinite(actor.heading)?actor.heading:0;
 for(const distance of [1.55,2,2.55,3.15,3.75]){
  for(const angle of [0,Math.PI/2,-Math.PI/2,Math.PI,Math.PI/4,-Math.PI/4,3*Math.PI/4,-3*Math.PI/4]){
   const x=actor.x+Math.sin(heading+angle)*distance,z=actor.z+Math.cos(heading+angle)*distance;
   if(!canStand(x,z)||occupants.some(o=>o.id!==actor.id&&Math.hypot(o.x-x,o.z-z)<.78))continue;
   return {x,z,yaw:Math.atan2(actor.x-x,-(actor.z-z)),pitch:0};
  }
 }
 return null;
}
