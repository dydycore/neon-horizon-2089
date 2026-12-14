/** Pure fictional service assignments. No DOM, network, storage, real clock or save mutation. */
export const SERVICES_VERSION=1;
const DAY=1440,mod=(n,d=DAY)=>((n%d)+d)%d;
const freeze=value=>{if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;};
// A second duty preserves the resident's primary profession, authored tasks and project.
// These are community roles, never medical, legal or police qualifications.
// Real second work blocks of the same residents. Le Virage can operate from
// 14:00 to midnight with a hand-off and an overlapping afternoon shift.
const rows=[
 ['nova','b','bar','Accueille les gens au Virage et sert les infusions pétillantes au comptoir',false],
 ['sacha','b','bar','Tient le comptoir du Virage et choisit les projections d’ambiance',false],
 ['noor','b','bar','Ouvre sa salle et sert les boissons du soir au Virage',false],
 ['amir','b','pawnshop','Tient la permanence communautaire de reprise des objets de réemploi aux prix fictifs affichés',false],
 ['sol','b','pawnshop','Accueille au comptoir communautaire de revente des objets et explique les prix fictifs affichés',false],
 ['iris','b','serre_semences','Accueille les visiteurs de la serre et présente les semences',true],
 ['elio','b','club_resonance','Accueille la séance musicale du Salon des fréquences',true],
 ['sora','b','police','Tient le comptoir fictif des objets trouvés, sans acte de police',false],
 ['tao','b','cantine','Prépare le repas et accueille à la cantine des voisins',true],
 ['lyra','b','seuil','Présente les instruments de contrôle du seuil, sans action sur une personne',true],
 ['kael','b','atelier_reversible','Présente les prototypes réparables de l’atelier privé',true],
 ['ada','b','bibliotheque','Accueille les lecteurs et présente les chroniques du quartier',true],
 ['miko','b','hopital','Organise les fournitures et assure une permanence bénévole d’orientation des visiteurs, sans fournir de soins',true],
 ['vega','b','place','Assure l’accueil intérieur de la Maison des possibles et présente le refuge',true],
 ['nami','b','jardin','Accueille dans la serre publique et explique les collecteurs d’eau',true],
 ['leon','b','boulangerie','Assure une permanence communautaire de distribution du pain déjà préparé',false],
 ['zara','b','vetements','Accueille au vestiaire et explique comment réparer les fibres',true],
 ['remy','b','bibliotheque','Accueille les lecteurs et partage ses conseils de lecture',true],
 ['yuna','b','musique','Accueille au studio partagé et présente les instruments sonores',true],
 ['lila','b','hopital','Assure l’accueil bénévole de nuit et oriente les visiteurs, sans fournir de soins',false],
 ['finn','b','epicerie','Tient une permanence communautaire au comptoir des denrées',false],
 ['ines','b','police','Accueille au bureau de médiation et des objets trouvés, sans acte de police',true],
 ['rio','b','sport','Accueille dans la salle de mouvements et présente le matériel, sans avis médical',true],
 ['maya','b','atelier_reversible','Accueille à l’atelier privé et explique les boucles de réemploi',true],
 ['oscar','a','boulangerie','Assure le comptoir du matin et sert les pains déjà préparés',false],
 ['selene','b','cinema','Accueille la séance tardive et présente les projections lumineuses',true],
 ['tess','b','belvedere','Accueille au belvédère et présente la carte des vents',true],
 ['hugo','b','cinema','Prépare la projection et accueille les visiteurs du cinéma',true],
 ['anouk','b','laverie','Tient une permanence communautaire d’accueil à la laverie',false],
 ['enzo','b','electronique','Accueille au comptoir électronique et présente les pièces de projection',true],
 ['hana','b','serre_semences','Accueille dans la serre privée et présente les habitats de pollinisateurs',true],
 ['lucas','b','electronique','Présente les pièces de restauration sonore au comptoir électronique',true],
 ['jade','b','ecole','Anime un atelier pour adultes sur les passerelles accessibles',true],
 ['pavel','b','jeux','Accueille les joueurs et anime les parties de stratégie',true],
 ['aisha','b','epicerie','Assure une permanence communautaire de distribution des denrées',false],
 ['romy','b','club_resonance','Accueille la seconde séance de musique et de rythme du salon privé',true],
 ['kian','b','sport','Accueille à la salle et vérifie le matériel partagé, sans encadrement médical',true],
 ['lou','b','seuil','Accueille les visiteurs du seuil et explique ses accès autorisés',true],
 ['emma','b','laverie','Tient une permanence communautaire et présente l’entretien des fibres',false],
 ['diego','b','cinema','Accueille la séance d’images et présente les photographies du quartier',true],
 ['alba','b','cantine','Assure la permanence communautaire du repas du soir',false],
 ['theo','b','jeux','Accueille les joueurs et présente les énigmes lumineuses',true],
 ['freya','b','ecole','Anime un atelier pour adultes sur les archives du climat',true],
 ['cora','b','vetements','Accueille au vestiaire et montre comment reprendre les coutures',true],
 ['ilan','b','belvedere','Accueille les promeneurs et présente les points de vue accessibles',true],
 ['uma','b','ecole','Anime une discussion pour adultes sur les technologies choisies',true]
];
// Pilot only: employment at an essential counter pays independently of a
// resident's craft progression. Explicitly volunteer roles are unchanged.
const SERVICE_PAYROLL=new Set(['finn:b','sora:b']);
export const COMMUNITY_DUTIES=freeze(rows.map(([npcId,block,venueId,label,advancesCraft])=>({id:`${npcId}:${block}`,npcId,block,venueId,label,advancesCraft,interior:true,
 ...(SERVICE_PAYROLL.has(`${npcId}:${block}`)?{servicePayroll:true}:{})})));
// Oscar keeps his morning bakery duty, meal break and four-hour cafe shift:
// 06:00–09:00 bakery, 09:00–10:00 break, 10:00–14:00 cafe. A 10:00 arrival
// therefore has a real scheduled host, without adding work or a second worker.
export const SERVICE_SHIFT_OVERRIDES=freeze({hugo:990,sacha:720,noor:960,nils:545,lou:575,zara:770,oscar:360});
export const SERVICE_PLACES=freeze({
 club_resonance:{name:'Le Salon des fréquences',x:-5.8,z:-78},
 atelier_reversible:{name:'L’Atelier des secondes vies',x:5.8,z:-89},
 serre_semences:{name:'La Serre des possibles',x:-5.8,z:17},
 seuil:{name:'Chambre du seuil',x:0,z:-102}
});
const byResident=new Map(COMMUNITY_DUTIES.map(d=>[d.npcId,d]));
const privateIds=new Set(['club_resonance','atelier_reversible','serre_semences']);
const campaignIds=new Set(['cafe','archives','observatoire','seuil','atelier','jardin','place','galerie','marche']);
const essentials=freeze({place:['aid','refill','toilet','wash','rest','sleep'],hopital:['activity','toilet'],cafe:['refill','toilet'],cantine:['refill','toilet'],bar:['refill','toilet'],bibliotheque:['refill','toilet'],gare:['refill','toilet','deposit'],sport:['refill','toilet','wash'],laverie:['refill','toilet','wash'],club_resonance:['activity'],atelier_reversible:['activity'],serre_semences:['activity'],seuil:['activity'],epicerie:['deposit','toilet'],boulangerie:['toilet'],ecole:['toilet'],cinema:['toilet'],marche:['deposit','toilet'],musique:['toilet'],jeux:['toilet'],electronique:['toilet'],fabrique:['toilet'],observatoire:['toilet'],police:['toilet'],jardin:['toilet'],belvedere:['toilet'],vetements:['toilet'],pawnshop:['toilet'],consigne:['deposit','toilet']});
export function getCommunityDuty(npcId,block){const d=byResident.get(npcId);return d?.block===block?d:null;}
export function getServicePlan(npcId,minute,profile){
 if(!profile||!Number.isFinite(minute)||!Number.isFinite(profile.shift))return null;
 const local=mod(minute-profile.shift),block=local<180?'a':local>=240&&local<480?'b':null;
 if(!block)return null;
 const duty=getCommunityDuty(npcId,block);
 return duty?{place:duty.venueId,label:duty.label,stage:`service-${block}`,dutyId:duty.id,serviceInterior:true,communityDuty:true,advancesCraft:duty.advancesCraft,...(duty.servicePayroll?{servicePayroll:true}:{})}:null;
}
const clock=minute=>{const m=Math.floor(mod(minute));return `${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;};
function plannedWindows(roster){
 const occupied=Array(DAY).fill(false);
 for(const r of roster)for(const block of r.blocks)for(let i=0;i<block.duration;i++)occupied[mod(block.start+i)]=true;
 const windows=[];let start=null;
 for(let minute=0;minute<=DAY;minute++){const on=minute<DAY&&occupied[minute];if(on&&start===null)start=minute;if(!on&&start!==null){windows.push({start,end:minute});start=null;}}
 return windows;
}
export function buildServiceCatalog({profiles={},places={}}={}){
 const catalog={};
 for(const [id,place]of Object.entries({...places,...SERVICE_PLACES}))catalog[id]={id,name:place.name||id,automated:id==='consigne',access:privateIds.has(id)?'invitation':'public',campaignAccess:campaignIds.has(id),alwaysAvailable:[...(essentials[id]||[])],roster:[]};
 for(const [npcId,p]of Object.entries(profiles)){
  if(!p||!Number.isFinite(p.shift))continue;
  for(const [block,offset,duration]of [['a',0,180],['b',240,240]]){
   const duty=getCommunityDuty(npcId,block),venueId=duty?.venueId||p.work;
   // The original outdoor plaza and garden jobs are not indoor reception staff.
   if(!catalog[venueId]||(!duty&&['place','jardin'].includes(venueId)))continue;
   const entries=catalog[venueId].roster;let person=entries.find(r=>r.npcId===npcId);
   if(!person){person={npcId,blocks:[]};entries.push(person);}
   person.blocks.push({block,start:mod(p.shift+offset),duration,dutyId:duty?.id||null,label:duty?.label||p.tasks?.[block==='a'?0:1]||'Travaille sur place',communityDuty:!!duty});
  }
 }
 for(const entry of Object.values(catalog)){entry.windows=plannedWindows(entry.roster);entry.openingStarts=entry.windows.filter((w,index)=>w.start!==0||entry.windows.at(-1)?.end!==DAY).map(w=>w.start);entry.hours=entry.windows.map(w=>`${clock(w.start)}–${w.end===DAY?'24:00':clock(w.end)}`).join(' / ');entry.staffed=entry.roster.length>0;if(entry.automated)entry.hours='24 h/24 · automate';}
 return catalog;
}
/** Replace a worker's former roster blocks, including venue windows. The
 * caller passes only approved hires whose first day has arrived. */
export function applyCareerRoster(catalog,original,active=[]){
 const workers=new Set(active.map(r=>r.worker));
 for(const id of Object.keys(original)){
  const base=original[id],current=catalog[id];
  current.roster=base.roster.filter(r=>!workers.has(r.npcId)).map(r=>({...r,blocks:r.blocks.map(b=>({...b}))}));
  for(const r of active)if(r.place===id)current.roster.push({npcId:r.worker,blocks:[{block:'career',start:r.start,duration:r.end-r.start,label:r.role,communityDuty:false}]});
  current.windows=plannedWindows(current.roster);
  current.openingStarts=current.windows.filter(w=>w.start!==0||current.windows.at(-1)?.end!==DAY).map(w=>w.start);
  current.hours=current.automated?'24 h/24 · automate':current.windows.map(w=>`${clock(w.start)}–${w.end===DAY?'24:00':clock(w.end)}`).join(' / ');
  current.staffed=current.roster.length>0;
 }
}
const atBlock=(minute,block)=>mod(minute-block.start)<block.duration;
// Planning check only. Presence is still measured by getVenueServiceStatus.
export function careerHandoffGap(catalog,worker,departing=[]){
 const leave=new Set([worker,...departing]);
 for(const [place,venue] of Object.entries(catalog)){
  const old=venue.roster.find(person=>person.npcId===worker);
  if(!old||venue.automated)continue;
  const coverage=venue.roster.filter(person=>!leave.has(person.npcId)).flatMap(person=>person.blocks);
  for(const block of old.blocks)for(let offset=0;offset<block.duration;offset++){
   const minute=mod(block.start+offset);
   if(!coverage.some(candidate=>atBlock(minute,candidate)))return {place,minute};
  }
 }
 return null;
}
export function cityVenueOpenAt(catalog,venueId,minute){
 const venue=catalog?.[venueId];
 if(!venue||!Number.isFinite(minute))return null;
 const now=mod(minute);
 return !!(venue.automated||venueId==='place'||venue.windows.some(w=>now>=w.start&&now<w.end));
}
export function getVenueServiceStatus(venueId,{minute,catalog,residents=[],residentLocations={}}={}){
 const venue=catalog?.[venueId];
 if(!venue||!Number.isFinite(minute))return {venueId,status:'unknown',deskOpen:false,staffPresentIds:[],staffBusyIds:[],staffExpectedIds:[],staffArrivingIds:[],nextOpeningMinute:null,label:'Horaires indisponibles'};
 const expected=venue.roster.filter(r=>r.blocks.some(b=>atBlock(minute,b))),expectedIds=expected.map(r=>r.npcId),present=[],busy=[],arriving=[];
 for(const r of expected){const n=residents.find(n=>n?.id===r.npcId),loc=residentLocations[r.npcId];
  if(!n)continue;
  const scheduled=n.plan?.kind==='work'&&n.plan?.place===venueId;
  const inRoom=loc?.type==='venue'&&loc.venueId===venueId;
  if(!scheduled)continue;
  if(n.walking||n.route?.length){arriving.push(n.id);continue;}
  if(!inRoom)continue;
  if(n.held||n.plan?.waterDuty===true||(venueId==='cafe'&&(loc.serviceMoving===true||n.id==='oscar'&&n.plan.foodDuty==='wash')))busy.push(n.id);else present.push(n.id);
 }
 const deskOpen=present.length>0,status=venue.automated?'automated':deskOpen?'open':busy.length?'busy':expected.length?'delayed':'closed';
 let nextOpeningMinute=null;
 for(const start of venue.openingStarts){let candidate=Math.floor(minute/DAY)*DAY+start;if(candidate<=minute)candidate+=DAY;nextOpeningMinute=nextOpeningMinute===null?candidate:Math.min(nextOpeningMinute,candidate);}
 const nextLabel=nextOpeningMinute===null?'':`${Math.floor(nextOpeningMinute/DAY)>Math.floor(minute/DAY)?'demain à ':''}${clock(nextOpeningMinute)}`;
 // The roster answers when staff should work, not whether they arrived.
 // The refuge and the explicitly automated consigne remain autonomous.
 const scheduledOpen=cityVenueOpenAt(catalog,venueId,minute);
 const requiresStaff=!venue.automated&&venueId!=='place';
 const venueOpen=scheduledOpen&&(!requiresStaff||present.length+busy.length>0);
 const label=!scheduledOpen?`Lieu fermé${nextLabel?' · prochaine ouverture '+nextLabel:''}`:!venueOpen?(arriving.length?'Fermé pour le moment · personnel en route':'Fermé pour le moment · aucun membre du personnel sur place'):venue.automated?'Consigne automatique disponible 24 h/24':deskOpen?'Accueil ouvert · personnel présent':status==='busy'?'Accueil momentanément occupé':status==='delayed'?'Permanence prévue · accueil pas encore disponible':`Guichet fermé${nextLabel?' · prochaine permanence '+nextLabel:''}`;
 return {venueId,status,venueOpen,scheduledOpen,requiresStaff,automated:venue.automated,deskOpen,staffPresentIds:present,staffBusyIds:busy,staffExpectedIds:expectedIds,staffArrivingIds:arriving,nextOpeningMinute,label,hours:venue.hours,access:venue.access,campaignAccess:venue.campaignAccess,alwaysAvailable:[...venue.alwaysAvailable],fictional:true};
}
// A staffed Cantine can be open with a cook inside but with no cashier
// currently ready. This narrow adjustment never overrides the hours or
// permits use while everyone is in the street.
export function cantineCounterStatus(state,ready){
 if(state?.venueId!=='cantine'||state.venueOpen!==true)return state;
 const inside=[...new Set([...state.staffPresentIds,...state.staffBusyIds])];
 if(!inside.length)return {...state,deskOpen:false,venueOpen:false,status:'delayed',label:'La permanence est prévue, mais personne n’est encore sur place.'};
 const staffPresentIds=inside.filter(id=>!state.staffBusyIds.includes(id)&&ready?.(id)===true);
 const staffBusyIds=inside.filter(id=>!staffPresentIds.includes(id));
 const deskOpen=staffPresentIds.length>0;
 return {...state,staffPresentIds,staffBusyIds,deskOpen,status:deskOpen?'open':'busy',
  label:deskOpen?'Accueil ouvert · personnel présent':'Cantine ouverte · le personnel est occupé. Le comptoir reprend dès son retour.'};
}
// Staff admission and public opening are different: a scheduled worker
// can get in just before their shift, but does not open the register early.
export function cafeResidentAdmission({catalog,minute,residents,residentLocations}){
 const venue=catalog?.cafe;
 if(!venue||!Number.isFinite(minute))return {publicOpen:false,staffIds:new Set()};
 const staffIds=new Set(venue.roster.filter(r=>r.blocks.some(b=>
  atBlock(minute,b)||mod(b.start-minute)<=15)).map(r=>r.npcId));
 const status=getVenueServiceStatus('cafe',{catalog,minute,residents,residentLocations});
 return {publicOpen:status.venueOpen===true,staffIds};
}
export function restrictCafeResidentLocations(raw,admission){
 if(!admission||admission.publicOpen)return raw;
 return Object.fromEntries(Object.entries(raw).map(([id,loc])=>[
  id,loc?.type==='venue'&&loc.venueId==='cafe'&&!admission.staffIds.has(id)?null:loc
 ]));
}
export function getServiceDialogue(npcId,context,profiles){
 const p=profiles?.[npcId];if(!p||context?.kind!=='work'||!Number.isFinite(context.minute))return '';
 const duty=getServicePlan(npcId,context.minute,p);
 if(!duty||duty.place!==context.place||duty.stage!==context.stage)return '';
 return `Permanence secondaire du jeu : ${duty.label}. Le métier principal et le projet personnel restent ceux du personnage. ${context.walking?'Le personnage est encore en trajet, pas à son comptoir.':'Ne prétends être disponible à un autre lieu.'} Aucun soin, qualification professionnelle supplémentaire, acte de police, paiement ou rendez-vous réel.`;
}

/** Temporal/staff gate only. The caller must still enforce actual room and invitations. */
export function getServiceActionAvailability(status,action){
 const essential=Array.isArray(status?.alwaysAvailable)&&status.alwaysAvailable.includes(action);
 const allowed=status?.venueOpen!==false&&(status?.deskOpen===true||essential||(action==='inspect'&&status?.campaignAccess===true));
 return {ok:allowed,reason:allowed?'':status?.label||'Accueil indisponible',essential};
}
