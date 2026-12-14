// Stable directory of authored destinations. It only describes routes;
// the scene controller must revalidate permissions before teleporting.
const collator=new Intl.Collator('fr-CA',{sensitivity:'base',numeric:true});
const words=value=>String(value??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/æ/g,'ae').match(/[a-z0-9]+/g)||[];
const name=value=>typeof value==='string'?value.trim():'';
const finitePoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const floorNo=n=>Number.isInteger(n)&&n>=0?n:null;
const floorText=n=>n===0?'Rez-de-chaussée':n===null?'Étage non indiqué':'Étage '+n;
const stopWords=new Set(['a','au','aux','d','de','des','du','et','l','la','le','les','un','une']);
const privateVenueIds=new Set(['serre_semences','atelier_reversible','club_resonance']);
const kinds=new Set(['building','venue','apartment','outdoor']);
const aliases={
 atelier:'atelier réparation bricolage',
 jardin:'jardin jardins parc serre botanique culture plantes',
 gare:'dépôt approvisionnement grossiste entrepôt livraison colis taxi transport',
 cafe:'café cafétéria boisson',
 bar:'bar salon écoute musique',
 archives:'archives mémoire collection',
 place:'place espace public refuge accueil esplanade',
 observatoire:'observatoire parvis étoiles ciel',
 marche:'marché magasin courses épicerie',
 fabrique:'fabrique atelier fabrication pièces réparation',
 galerie:'galerie art musée exposition photographie',
 seuil:'laboratoire seuil',
 cantine:'cantine restaurant repas cuisine manger',
 boulangerie:'boulangerie pain comptoir repas',
 sport:'sport gym gymnase',
 cinema:'cinéma projection film',
 musique:'studio musique enregistrement',
 jeux:'jeux arcade parties',
 bibliotheque:'bibliothèque livres lecture mnémothèque',
 laverie:'laverie buanderie ménage lessive',
 hopital:'hôpital clinique soins santé',
 belvedere:'belvédère panorama parvis',
 epicerie:'épicerie magasin courses',
 ecole:'école formation classe cours',
 police:'police poste objets trouvés',
 electronique:'électronique magasin comptoir pièces ordinateurs composants',
 vetements:'vêtements vestiaire magasin friperie',
 consigne:'consigne recyclage automate canette canettes bouteille bouteilles dépôt déposer retour contenants',
 pawnshop:'comptoir prêt réemploi occase occasion',
 club_resonance:'club musique salon',
 atelier_reversible:'atelier fabrique réparation',
 serre_semences:'jardin jardins serre botanique plants culture',
};
const outdoorLabels={
 jardin:'Jardin des racines',
 place:'Place des possibles',
 observatoire:'Parvis de l’observatoire'
};
const categoryNames={building:'Bâtiments',venue:'Lieux intérieurs',apartment:'Appartements',outdoor:'Espaces extérieurs'};
export const CITY_DIRECTORY_CATEGORIES=Object.freeze({...categoryNames});

export function createCityDirectory({catalog,residents=[],streetSpaces=[],places={},outdoorDestinations=[],accessIssue}={}){
 const rows=[],used=new Set(),byBuilding=new Map();
 const cast=new Map(residents.filter(n=>name(n?.id)).map(n=>[n.id,name(n.name)]));
 const add=(row,extra)=>{
  if(used.has(row.id)||!name(row.label))return;
  used.add(row.id);
  rows.push({row,index:[...new Set(words([row.label,row.detail,...extra].join(' ')))]});
 };
 for(const b of catalog?.buildings||[]){
  if(!name(b?.id)||b.decorOnly||byBuilding.has(b.id))continue;
  byBuilding.set(b.id,b);
  const buildingLabel=name(b.label)||b.id;
  const address=b.address?.label||'', buildingRef={buildingId:b.id,buildingLabel,address,point:null};
  const detail=(level,unit)=>[address||buildingLabel,floorText(level),unit?'Porte '+unit:null].filter(Boolean).join(' · ');
  add({id:'building:'+b.id,kind:'building',label:buildingLabel,detail:detail(0),floor:0,
   selection:{type:'lobby',floor:0},...buildingRef},['bâtiment immeuble résidence hall entrée',b.id]);
  for(const venueId of b.venueIds||[]){
   if(!name(venueId))continue;
   const level=floorNo(b.roomFloors?.venues?.[venueId]),base=name(b.venueNames?.[venueId])||name(places[venueId]?.name)||venueId;
   const hasOutdoor=Object.hasOwn(outdoorLabels,venueId)&&finitePoint(places[venueId]);
   add({id:'venue:'+venueId,kind:'venue',label:base+(hasOutdoor?' · intérieur':''),unit:b.doorNumbers?.venues?.[venueId]||null,
    detail:detail(level,b.doorNumbers?.venues?.[venueId]),floor:level,
    selection:{type:'venue',venueId,...(level===null?{}:{floor:level})},...buildingRef},
   [venueId,aliases[venueId]||'',hasOutdoor?'intérieur salle':null]);
  }
  for(const residentId of b.apartmentIds||[]){
   if(!name(residentId))continue;
   const level=floorNo(b.roomFloors?.apartments?.[residentId]),residentName=cast.get(residentId)||residentId;
   add({id:'apartment:'+residentId,kind:'apartment',label:b.playerHomes?.[residentId]?.label||'Appartement de '+residentName,unit:b.doorNumbers?.apartments?.[residentId]||null,
    detail:detail(level,b.doorNumbers?.apartments?.[residentId])+' · Logement privé',floor:level,
    selection:{type:'apartment',residentId,...(level===null?{}:{floor:level})},...buildingRef},
   [b.playerHomes?.[residentId]?'Cindy bail location achat logement disponible':residentName,residentId,'appartement logement domicile privé maison résident résidence chez']);
  }
 }
 for(const s of streetSpaces){
  const p=s?.entrance||s?.avenue;
  if(!name(s?.id)||!finitePoint(p))continue;
  const yaw=Math.sign(s.side || p.x)*Math.PI/2,address=(100+streetSpaces.indexOf(s))+', promenade des Jardins';
  add({id:'outdoor:'+s.id,kind:'outdoor',label:name(s.title)||name(s.name),
   detail:'Jardin public · plein air · '+address,address,buildingId:null,buildingLabel:null,floor:null,selection:null,point:{x:p.x,z:p.z,yaw}},
  ['jardin jardins parc extérieur plein air jardin public',s.id]);
 }
 for(const [id,label] of Object.entries(outdoorLabels)){
  const p=places[id];if(!finitePoint(p))continue;const address=(100+Object.keys(outdoorLabels).indexOf(id))+', esplanade des Lanternes';
  add({id:'outdoor:'+id,kind:'outdoor',label:name(p.name)||label,
   detail:'Espace public · plein air · '+address,address,buildingId:null,buildingLabel:null,floor:null,selection:null,
   point:{x:p.x,z:p.z,yaw:Number.isFinite(p.yaw)?p.yaw:0}},
  [id,aliases[id]||'','extérieur plein air dehors',id==='place'?'jardin parc esplanade':'']);
 }
 // Optional actual outdoor businesses or landmarks supplied by the scene,
 // never unbuilt concepts. The caller is responsible for safe approach points.
 for(const s of outdoorDestinations){
  const p=s?.point;
  if(!name(s?.id)||!finitePoint(p))continue;
  add({id:'outdoor:'+s.id,kind:'outdoor',label:name(s.label)||name(s.name),
   detail:name(s.detail)||'Espace extérieur',buildingId:null,buildingLabel:null,floor:null,selection:null,
   point:{x:p.x,z:p.z,yaw:Number.isFinite(p.yaw)?p.yaw:0}},
  [s.id,...(Array.isArray(s.aliases)?s.aliases:[])]);
 }
 rows.sort((a,b)=>collator.compare(a.row.label,b.row.label)||collator.compare(a.row.id,b.row.id));
 const materialize=({row})=>{
  const selection=row.selection?{...row.selection}:null;
  const b=row.buildingId&&byBuilding.get(row.buildingId);
  // Permission is read on every search because opening hours, doors and
  // invitations may have changed since the directory was built.
  const guarded=row.kind==='apartment'||privateVenueIds.has(selection?.venueId);
  const result=b&&selection&&typeof accessIssue==='function'?accessIssue(b,selection):guarded?'Invitation à vérifier.':null;
  const issue=name(result)||(result===true?'Accès non disponible.':null);
  return {...row,selection,point:row.point?{...row.point}:null,issue};
 };
 function search(query='',{kind='all'}={}){
  const raw=words(query),filtered=raw.filter(t=>!stopWords.has(t));
  const tokens=filtered.length?filtered:raw;
  const house=raw.includes('porte')?null:raw.find(t=>/^\d+$/.test(t)),streetQuery=house&&raw.some(t=>['avenue','rue','promenade','esplanade'].includes(t));
  const doorAt=raw.indexOf('porte'),door=doorAt>=0&&/^\d+$/.test(raw[doorAt+1]||'')?raw[doorAt+1]:null;
  return rows.filter(e=>(!streetQuery||words(e.row.address)[0]===house)&&(!door||String(e.row.unit)===door)).filter(e=>(!kinds.has(kind)||e.row.kind===kind)&&tokens.every(t=>e.index.some(x=>/^\d+$/.test(t)?x===t:x.startsWith(t))))
   .map(materialize);
 }
 return Object.freeze({get entries(){return search();},search});
}
