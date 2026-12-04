/** Identité et contenu d'un bagage restent les mêmes à chaque transfert. */
export const LUGGAGE_MODELS=Object.freeze({
 satchel:Object.freeze({label:'Sacoche',slots:4,volume:6,weight:4,tare:.45,bulk:2,price:8,wear:'worn'}),
 backpack:Object.freeze({label:'Sac à dos',slots:8,volume:13,weight:9,tare:.85,bulk:4,price:16,wear:'worn'}),
 suitcase:Object.freeze({label:'Valise',slots:12,volume:22,weight:15,tare:2,bulk:7,price:26,wear:'hand'})
});
const shape={canette:[.04,.5],bouteille:[.16,.9],eau:[.55,.9],pain:[.38,1.1],banane:[.15,.45],fruits:[.3,.65],soupe:[.5,.8],repas:[.62,1.2],ferraille:[.8,.8],composant:[.24,.4],ordi_aurora:[2.2,3.2],lampe_assemblee:[1.3,2.6]};
export const luggageItemSize=id=>shape[id]||[.2,.38];
const keys=(obj,allowed)=>Object.keys(obj).every(k=>allowed.includes(k));
const residentOwner=id=>typeof id==='string'&&/^pnj:[a-z0-9_-]{1,35}$/.test(id);
const MAX=9, token=/^[a-z0-9_:-]{1,80}$/i;
const close=(a,b)=>a?.scene===b?.scene&&Math.hypot(a.x-b.x,a.z-b.z)<=2.25;
const validPos=p=>p&&keys(p,['scene','x','z'])&&typeof p.scene==='string'&&p.scene.length>0&&p.scene.length<=120&&[p.x,p.z].every(n=>Number.isFinite(n)&&Math.abs(n)<=400);
const good=(extra={})=>({ok:true,...extra});
const fail=reason=>({ok:false,reason});
const copy=v=>JSON.parse(JSON.stringify(v));
const finiteLimit=(n)=>Number.isFinite(n)&&n>=0?n:Infinity;
const weight=n=>Math.round(n*100)/100;
function usage(rows,id,path=new Set()){
 const item=rows[id];if(!item||path.has(id))return {weight:Infinity,volume:Infinity,slots:Infinity};
 path.add(id);
 let mass=0,volume=0,slots=0;
 for(const [key,n] of Object.entries(item.items)){const [w,v]=luggageItemSize(key);mass+=w*n;volume+=v*n;slots+=n;}
 for(const child of Object.values(rows)){
  if(child.location.mode!=='nested'||child.location.parent!==id)continue;
  const childUsage=usage(rows,child.id,path),model=LUGGAGE_MODELS[child.model];
  mass+=model.tare+childUsage.weight;volume+=Math.max(model.bulk,childUsage.volume);slots+=1;
 }
 path.delete(id);
 return {weight:weight(mass),volume:weight(volume),slots};
}
function capacityIssue(rows){
 for(const b of Object.values(rows)){
  const u=usage(rows,b.id),m=LUGGAGE_MODELS[b.model];
  if(!Number.isFinite(u.weight))return 'Impossible de placer un bagage dans lui-même ou dans un de ses descendants.';
  if(u.slots>m.slots)return m.label+' : plus d’emplacements libres.';
  if(u.volume>m.volume)return m.label+' : volume maximal dépassé.';
  if(u.weight>m.weight)return m.label+' : poids maximal dépassé.';
 }
 return null;
}
export function validateLuggageSnapshot(data,isItem,knownResident=()=>true){
 if(!data||!keys(data,['version','bags'])||data.version!==1||!Array.isArray(data.bags)||data.bags.length>MAX)return false;
 const rows=Object.create(null),allowed=['worn','hand','ground','storage','vehicle','nested','resident'];
 for(const b of data.bags){
  if(!b||!keys(b,['id','model','owner','items','location'])||typeof b.id!=='string'||!token.test(b.id)||rows[b.id]||!Object.hasOwn(LUGGAGE_MODELS,b.model)||!(['cindy','comptoir'].includes(b.owner)||residentOwner(b.owner)&&knownResident(b.owner.slice(4)))||!b.items||Array.isArray(b.items)||typeof b.items!=='object'||!allowed.includes(b.location?.mode))return false;
  const {mode,parent,rideId,previous,pos}=b.location;
  if(mode==='resident'&&!residentOwner(b.owner)||residentOwner(b.owner)&&!['resident','nested'].includes(mode))return false;
  if(!keys(b.location,['mode',...(['ground','storage'].includes(mode)?['pos']:mode==='vehicle'?['rideId','previous']:mode==='nested'?['parent']:[])]))return false;
  if((mode==='hand'||mode==='worn')&&mode!==LUGGAGE_MODELS[b.model].wear)return false;
  if(['ground','storage'].includes(mode)&&!validPos(pos))return false;
  if(mode==='nested'&&(typeof parent!=='string'||!token.test(parent)))return false;
  if(mode==='vehicle'&&(typeof rideId!=='string'||!token.test(rideId)||previous!==LUGGAGE_MODELS[b.model].wear))return false;
  if(Object.entries(b.items).some(([id,n])=>!isItem(id)||!Number.isInteger(n)||n<=0||n>20))return false;
  rows[b.id]=b;
 }
 if(Object.values(rows).some(b=>b.location.mode==='nested'&&(!rows[b.location.parent]||
    (residentOwner(b.owner)||residentOwner(rows[b.location.parent].owner))&&b.owner!==rows[b.location.parent].owner)))return false;
 const residentBags=Object.values(rows).filter(b=>b.location.mode==='resident');
 if(new Set(residentBags.map(b=>b.owner)).size!==residentBags.length||residentBags.some(b=>LUGGAGE_MODELS[b.model].tare+usage(rows,b.id).weight>8))return false;
 if(allowed.slice(0,2).some(mode=>Object.values(rows).filter(b=>b.location.mode===mode).length>1))return false;
 return !capacityIssue(rows);
}
export function createPlayerLuggage(saved,{getPosition,isItem,count,moveBag,pay,allowStore=()=>false,knownResident=()=>false}){
 let rows=Object.create(null);
 if(validateLuggageSnapshot(saved,isItem,knownResident))for(const b of copy(saved.bags))rows[b.id]=b;
 function access(id){
  const b=rows[id];if(!b)return false;
  const l=b.location;
  if(l.mode==='vehicle'||l.mode==='resident')return false;
  if(l.mode==='nested')return access(l.parent);
  return l.mode==='hand'||l.mode==='worn'||(close(l.pos,getPosition())&&(l.mode!=='storage'||allowStore()));
 }
 function carried(mode){return Object.values(rows).find(b=>b.location.mode===mode);}
 function acquire(model,{id=model,kind='purchase',ground}={}){
  if(!Object.hasOwn(LUGGAGE_MODELS,model)||typeof id!=='string'||!token.test(id)||rows[id]||Object.keys(rows).length>=(id==='valise_depart'?MAX:MAX-1)||!['purchase','loan','gift'].includes(kind))return fail('Ce bagage est indisponible.');
  const m=LUGGAGE_MODELS[model],pos=ground??getPosition();if(!validPos(pos))return fail('Aucun emplacement valable ici.');
  const row={id,model,owner:kind==='loan'?'comptoir':'cindy',items:{},location:{mode:'ground',pos}};
  const settle=()=>{rows[id]=row;return true;};
  if(kind==='purchase'&&!pay(m.price,settle))return fail('Crédits insuffisants.');
  if(kind!=='purchase')settle();
  return good({id});
 }
 function setLocation(id,mode,target){
  if(!access(id))return fail('Approchez du bagage pour le manipuler.');
  const b=rows[id],m=LUGGAGE_MODELS[b.model],pos=getPosition(),old=b.location;
  if(mode==='carry'){
   if(carried(m.wear)?.id===id)return good();
   if(carried(m.wear))return fail(m.wear==='hand'?'Tu as déjà une valise équipée. Pose-la ou range-la avant d’en prendre une autre.':'Tu portes déjà un sac.');
   b.location={mode:m.wear};
  }else if(mode==='ground'||mode==='storage'){
   if(!validPos(pos))return fail('Impossible de poser ici.');
   if(mode==='storage'&&!allowStore(true))return fail('Utilisez un espace de rangement dans votre logement.');
   b.location={mode,pos};
  }else if(mode==='nested'){
   if(!access(target))return fail('Le contenant de destination n’est pas accessible.');
   if(id===target)return fail('On ne peut pas ranger un sac à l’intérieur de lui-même.');
   b.location={mode,parent:target};
  }else return fail('Emplacement indisponible.');
  const issue=capacityIssue(rows);if(issue){b.location=old;return fail(issue);}
  return good();
 }
 function transfer(item,from,to,quantity=1){
  if(from===to||!isItem(item)||![from,to].every(id=>id==='pocket'||access(id)))return fail('Inventaire indisponible.');
  if(!Number.isInteger(quantity)||quantity<1||quantity>20)return fail('Choisis un nombre entier de 1 à 20.');
  const src=from==='pocket'?null:rows[from],dst=to==='pocket'?null:rows[to];
  const oldSource=src?.items[item]||0,available=src?oldSource:count(item);
  if(!Number.isInteger(available)||available<quantity)return fail('Cette quantité n’est pas disponible dans l’inventaire choisi.');
  const n=dst?.items[item]||0;
  if(dst&&n+quantity>20)return fail('Ce lot ne tient pas dans le contenant. Essaie une quantité moindre.');
  if(src){if(oldSource===quantity)delete src.items[item];else src.items[item]=oldSource-quantity;}
  if(dst)dst.items[item]=n+quantity;
  const rollback=()=>{if(src)src.items[item]=oldSource;if(dst){if(n)dst.items[item]=n;else delete dst.items[item];}};
  const issue=capacityIssue(rows);if(issue){rollback();return fail(issue+(quantity>1?' Essaie une quantité moindre ou un autre contenant.':''));}
  if(!src&&!moveBag(item,-quantity)){rollback();return fail('Impossible de transférer cette quantité.');}
  if(!dst&&!moveBag(item,quantity)){rollback();return fail('Tes poches ne peuvent pas recevoir cette quantité.'+(quantity>1?' Essaie une quantité moindre.':''));}
  return good({quantity});
 }
 function returnLoan(id){
  const b=rows[id];if(!b||b.owner!=='comptoir'||!access(id))return fail('Ce prêt ne peut pas être rendu ici.');
  if(Object.keys(b.items).length||Object.values(rows).some(q=>q.location.parent===id))return fail('Videz le bagage avant de rendre le prêt.');
  delete rows[id];return good();
 }
 function exchangeContainer(id,residentId,way,{authorized=false}={}){
  const owner='pnj:'+residentId,b=rows[id];
  if(!authorized||!residentOwner(owner)||!knownResident(residentId)||!b)return fail('Le bagage et son destinataire doivent être à portée.');
  const descendants=[b];
  for(let k=0;k<descendants.length;k++)for(const child of Object.values(rows)){
   if(child.location.mode==='nested'&&child.location.parent===descendants[k].id)descendants.push(child);
  }
  const m=LUGGAGE_MODELS[b.model];
  if(way==='give'){
   if(b.owner!=='cindy'||!access(id)||b.location.mode==='nested')return fail('Ce bagage doit t’appartenir et être accessible hors d’un autre contenant.');
   if(descendants.some(x=>x.owner!=='cindy'))return fail('Retire les bagages empruntés avant de faire le don.');
   if(Object.values(rows).some(x=>x.owner===owner&&x.location.mode==='resident'))return fail('Cette personne porte déjà un bagage.');
   if(m.tare+usage(rows,id).weight>8)return fail('Ce bagage dépasse sa charge portable de 8 kg.');
   for(const x of descendants)x.owner=owner;
   b.location={mode:'resident'};
  }else if(way==='receive'){
   if(b.owner!==owner||b.location.mode!=='resident')return fail('Cette personne ne possède plus ce bagage.');
   if(carried(m.wear))return fail('Libère l’emplacement de ce type de contenant avant de le recevoir.');
   for(const x of descendants)x.owner='cindy';
   b.location={mode:m.wear};
  }else return fail('Ce transfert n’est pas proposé.');
  return good({id,model:b.model,items:copy(b.items),children:descendants.slice(1).map(x=>x.id),owner:b.owner});
 }
 function checkLoad(limits={}){
  const bags=Object.values(rows).filter(b=>['worn','hand'].includes(b.location.mode));
  const totals={ids:bags.map(b=>b.id),slots:bags.length,weight:0,volume:0};
  for(const b of bags){const u=usage(rows,b.id),m=LUGGAGE_MODELS[b.model];totals.weight+=m.tare+u.weight;totals.volume+=Math.max(u.volume,m.bulk);}
  totals.weight=weight(totals.weight);totals.volume=weight(totals.volume);
  if(totals.slots>finiteLimit(limits.maxSlots)||totals.weight>finiteLimit(limits.maxWeight)||totals.volume>finiteLimit(limits.maxVolume))return {...totals,...fail('Le véhicule ne peut pas prendre tous ces bagages. Déposez les plus encombrants ou faites un autre trajet.')};
  return {...totals,ok:true};
 }
 function load(rideId,limits){
  if(typeof rideId!=='string'||!token.test(rideId))return fail('Trajet inconnu.');
  const checked=checkLoad(limits);if(!checked.ok)return checked;
  for(const id of checked.ids)rows[id].location={mode:'vehicle',rideId,previous:rows[id].location.mode};
  return checked;
 }
 function unload(rideId){
  const ids=[];
  for(const b of Object.values(rows))if(b.location.mode==='vehicle'&&b.location.rideId===rideId){
   const mode=b.location.previous;
   if(carried(mode)){
    const pos=getPosition();if(!validPos(pos))continue;b.location={mode:'ground',pos};
   }else b.location={mode};
   ids.push(b.id);
  }
  return ids;
 }
 return {acquire,access,setLocation,transfer,exchangeContainer,returnLoan,checkLoad,load,unload,
  carriedIds:()=>[carried('hand')?.id,carried('worn')?.id].filter(Boolean),
  // Legacy saves use "hand" as the suitcase equipment slot; it is no
  // longer a rendered or occupied hand. Only a bag put down exists in the scene.
  visible(scene){return Object.values(rows).filter(b=>b.location.mode==='ground'&&b.location.pos.scene===scene);},
  burden(){let total=0;for(const mode of ['worn','hand']){const row=carried(mode);if(row)total+=usage(rows,row.id).weight+LUGGAGE_MODELS[row.model].tare;}return total;},snapshot:()=>({version:1,bags:copy(Object.values(rows))}),
  list:()=>copy(Object.values(rows).map(b=>({...b,accessible:access(b.id),usage:usage(rows,b.id)})))};
}

export function isContainerGiftText(value){
 const q=String(value??'').normalize('NFD').toLowerCase().replace(/\p{Diacritic}/gu,'');
 return /\b(?:valise|sacoche|sac a dos|bagage)\b/.test(q)&&
  /\b(?:je te (?:donne|laisse|offre)|je veux te (?:donner|offrir)|je peux te donner|je t['’ ]offre)\b/.test(q);
}
