// Named stewardship in Aurora. Existing schedules and apartment geometry remain
// the source of truth; this directory never creates a job, wage or visit.
const manifest={
 atelier:['cooperative','nova'],jardin:['public','nami'],gare:['public','orion'],
 cafe:['commerce','tao'],bar:['commerce','noor'],archives:['public','sora'],place:['public','vega'],
 observatoire:['public','lyra'],marche:['cooperative','aisha'],fabrique:['cooperative','kael'],
 galerie:['cooperative','sol'],cantine:['cooperative','alba'],boulangerie:['commerce','leon'],
 sport:['public','rio'],cinema:['commerce','hugo'],musique:['cooperative','yuna'],
 jeux:['cooperative','pavel'],bibliotheque:['public','ada'],laverie:['commerce','anouk'],
 hopital:['public','lila'],belvedere:['public','tess'],epicerie:['commerce','finn'],
 ecole:['public','jade'],police:['public','ines'],electronique:['commerce','enzo'],
 vetements:['commerce','zara'],consigne:['automated','axel'],pawnshop:['cooperative','amir'],
 club_resonance:['private','elio'],atelier_reversible:['private','kael'],serre_semences:['private','iris'],
 seuil:['public','lyra'],'west-mist':['public','hana'],'east-resonance':['public','yuna']
};
const operatorLabels={
 commerce:'Propriétaire',cooperative:'Responsable de la coopérative',public:'Responsable du lieu',
 private:'Propriétaire et hôte',automated:'Responsable de l’entretien'
};
export const VENUE_OPERATORS=Object.freeze(Object.fromEntries(Object.entries(manifest).map(([id,[kind,operatorId]])=>[
 id,Object.freeze({kind,operatorId,ownerId:['commerce','private'].includes(kind)?operatorId:null,operatorLabel:operatorLabels[kind]})
])));
// The dual mandates are deliberate, not additional overlapping shifts.
export const VENUE_MANDATES=Object.freeze({
 sport:'Coordonne l’accès à la salle et les séances; Kian vérifie le matériel partagé pendant son quart.',
 atelier:'Coordonne les postes partagés et les règles de la coopérative; chaque poste garde ses propres autorisations.',
 jeux:'Anime les parties, coordonne les créneaux et les jeux de stratégie.',
 fabrique:'Coordonne les postes publics de fabrication; le mandat ne couvre pas les biens privés des membres.',
 atelier_reversible:'Coordonne les prototypes réparables pendant l’accueil sur invitation, dans un autre bloc que la Fabrique.',
 observatoire:'Coordonne l’observation publique et l’accès à ses instruments.',
 seuil:'Coordonne les instruments de contrôle du seuil sur un bloc séparé de l’observatoire.',
 musique:'Coordonne les séances et les instruments du studio lors des permanences.',
 'west-mist':'Surveille les collecteurs d’eau et les bacs du jardin durant ses tournées horticoles; pas de guichet ni de quart supplémentaire.',
 'east-resonance':'Suit l’installation sonore en plein air et ses membranes; pas de guichet ni de quart supplémentaire.'
});
const streetSites={
 'west-mist':{name:'Jardin des pluies lentes',maintenanceLabel:'Hana suit les collecteurs d’eau et les bacs. Le ménage général n’a pas d’affectation confirmée.'},
 'east-resonance':{name:'Jardin des résonances',maintenanceLabel:'Yuna suit les membranes sonores. Le ménage général n’a pas d’affectation confirmée.'}
};
const byName=(a,b)=>a.name.localeCompare(b.name,'fr')||a.npcId.localeCompare(b.npcId);
const copyBlocks=blocks=>(blocks||[]).map(b=>({...b}));

export function createCityOwnership({residents=[],serviceCatalog={},interiorCatalog,expansion,administrator=null}={}){
 const cast=new Map(residents.map(n=>[n.id,n])),buildings=new Map((interiorCatalog?.buildings||[]).map(b=>[b.id,b]));
 const managed=new Map(),legacy=new Map();
 const administration=administrator==='echo'?{administratorId:'echo',administratorName:'Écho'}:{};
 const person=(npcId,blocks=[])=>({npcId,name:cast.get(npcId)?.name||npcId,blocks:copyBlocks(blocks)});
 const cloneVenue=v=>{
  const actual=serviceCatalog[v.id];if(!actual)return {...v,employees:[...v.employees],staff:v.staff.map(p=>({...p,blocks:copyBlocks(p.blocks)}))};
  const staff=(actual.roster||[]).filter(p=>cast.has(p.npcId)).map(p=>person(p.npcId,p.blocks)).sort(byName);
  return {...v,hours:actual.hours,staff,employees:staff.filter(p=>p.npcId!==v.operatorId).map(p=>p.npcId)};
 };
 for(const [id,service] of Object.entries(serviceCatalog)){
  const item=Object.hasOwn(VENUE_OPERATORS,id)?VENUE_OPERATORS[id]:null;
  if(!item)continue;
  // The selected operator is authored, but never displayed as present if the
  // character or shift does not exist. This also makes casts in tests safe.
  const operatorId=cast.has(item.operatorId)?item.operatorId:null;
  const ownerId=operatorId&&item.ownerId?operatorId:null;
  const operatorName=cast.get(operatorId)?.name??null,buildingId=interiorCatalog?.venueBuilding?.[id]??null;
  const staff=(service.roster||[]).filter(p=>cast.has(p.npcId)).map(p=>person(p.npcId,p.blocks)).sort(byName);
  const v={...administration,id,name:service.name||id,kind:item.kind,operatorId,ownerId,operatorName,operatorLabel:item.operatorLabel,
   employees:staff.filter(p=>p.npcId!==operatorId).map(p=>p.npcId),staff,buildingId,
   floor:buildings.get(buildingId)?.roomFloors?.venues?.[id]??null,hours:service.hours||null,
   access:service.access||'public',automated:!!service.automated,scope:VENUE_MANDATES[id]||'Coordonne le fonctionnement du lieu et répond aux demandes publiques dans les limites de son rôle.'};
  legacy.set(id,v);
  if(operatorId){if(!managed.has(operatorId))managed.set(operatorId,[]);managed.get(operatorId).push(v);}

 }
 for(const [id,data] of Object.entries(streetSites)){
  const m=VENUE_OPERATORS[id],operatorId=cast.has(m.operatorId)?m.operatorId:null;
  const v={...data,...administration,id,kind:m.kind,operatorId,ownerId:null,operatorName:cast.get(operatorId)?.name??null,operatorLabel:m.operatorLabel,
   staff:[],employees:[],buildingId:null,floor:null,hours:'Plein air · pas de permanence au comptoir',access:'public',automated:false,scope:VENUE_MANDATES[id]};
  legacy.set(id,v);if(operatorId){if(!managed.has(operatorId))managed.set(operatorId,[]);managed.get(operatorId).push(v);}
 }
 function growth(outlet){
  const operatorId=outlet?.founder;if(outlet?.stage!==3||!cast.has(operatorId))return null;
  const employees=cast.has(outlet.hire)&&outlet.hire!==operatorId?[outlet.hire]:[];
  return {...administration,id:outlet.id,name:outlet.name,kind:'commerce',operatorId,ownerId:operatorId,
   operatorName:cast.get(operatorId).name,operatorLabel:operatorLabels.commerce,employees,
   staff:[operatorId,...employees].map(npcId=>person(npcId)),buildingId:null,floor:null,hours:null,
   access:'public',automated:false,expanded:true,ready:!!outlet.ready,scope:'Gère son commerce lorsque le comptoir est opérationnel; l’équipe et les stocks dépendent de l’activité réelle.'};
 }
 function home(id){
  if(!cast.has(id))return null;
  const b=buildings.get(interiorCatalog?.homeBuilding?.[id]);if(!b||!b.apartmentIds?.includes(id))return null;
  return {type:'apartment',residentId:id,buildingId:b.id,buildingLabel:b.label,
   label:'Appartement de '+cast.get(id).name,floor:b.roomFloors?.apartments?.[id]??null};
 }
 return Object.freeze({
  venue(id){return legacy.has(id)?cloneVenue(legacy.get(id)):growth(expansion?.outlet?.(id));},
  venues(){return [...legacy.values()].map(cloneVenue).concat((expansion?.all?.()||[]).map(growth).filter(Boolean));},
  home,
  resident(id){
   if(!cast.has(id))return null;
   const list=[...legacy.values()].map(cloneVenue).flatMap(v=>{
    const person=v.staff.find(p=>p.npcId===id);return person?[{venueId:v.id,name:v.name,operatorId:v.operatorId,
    operatorName:v.operatorName,operatorLabel:v.operatorLabel,role:v.operatorId===id?'operator':'staff',blocks:person.blocks}]:[];
   });
   const runs=(managed.get(id)||[]).map(cloneVenue);
   for(const v of (expansion?.all?.()||[]).map(growth).filter(Boolean)){
    if(v.operatorId===id)runs.push(v);
    if(v.staff.some(s=>s.npcId===id))list.push({venueId:v.id,name:v.name,operatorId:v.operatorId,
     operatorName:v.operatorName,operatorLabel:v.operatorLabel,role:v.operatorId===id?'operator':'staff',blocks:[]});
   }
   return {npcId:id,home:home(id),jobs:list,manages:runs};
  }
 });
}
