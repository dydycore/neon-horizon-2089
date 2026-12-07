// Fictional housing deeds and storage. The bag remains authoritative for what is carried.
export const HOUSING_TIERS=Object.freeze({essential:'Essentiel',comfort:'Confort',premium:'Haut de gamme'});
export const PLAYER_HOME_UNITS=Object.freeze([
 {id:'chez-cindy-studio',label:'Studio des Lucioles',tier:'essential',style:'Industriel compact',buildingId:'building-0',floor:2,rent:6,price:48,fridge:5,cabinet:5,wardrobe:3,layoutScale:.83},
 {id:'chez-cindy-deux',label:'Deux pièces des Aurores',tier:'essential',style:'Minéral lumineux',buildingId:'building-6',floor:3,rent:11,price:85,fridge:8,cabinet:8,wardrobe:5,layoutScale:.90},
 {id:'chez-cindy-loft',label:'Loft des Résonances',tier:'comfort',style:'Atelier ouvert',buildingId:'building-9',floor:4,rent:17,price:125,fridge:12,cabinet:13,wardrobe:8,layoutScale:.97},
 {id:'chez-cindy-terrasse',label:'Appartement de la Terrasse',tier:'comfort',style:'Bois chaud et métal',buildingId:'building-24',floor:5,rent:25,price:179,fridge:17,cabinet:18,wardrobe:12,layoutScale:1.04},
 {id:'chez-cindy-panoramique',label:'Suite panoramique des Lanternes',tier:'premium',style:'Panorama bleu orage',buildingId:'building-31',floor:7,rent:36,price:265,fridge:22,cabinet:25,wardrobe:16,layoutScale:1.10},
 {id:'chez-cindy-belvedere',label:'Belvédère des Prismes',tier:'premium',style:'Verre et cuivre',buildingId:'building-36',floor:6,rent:30,price:214,fridge:20,cabinet:20,wardrobe:14,layoutScale:1.07}
].map(Object.freeze));
export const isPlayerHome=id=>PLAYER_HOME_UNITS.some(u=>u.id===id);
export const PLAYER_STORAGE={fridge:'Frigo',cabinet:'Placard et étagères',wardrobe:'Penderie'};
const items={
 eau:'fridge',banane:'fridge',pain:'fridge',fruits:'fridge',soupe:'fridge',repas:'fridge',
 fruit_toit:'fridge',baie_azur:'fridge',repas_marche:'fridge',repas_jardin:'fridge',repas_azur:'fridge',
 croissant_aurores:'fridge',beigne_orbite:'fridge',muffin_lueur:'fridge',scone_aurores:'fridge',
 manteau:'wardrobe',foulard:'wardrobe',veste_irisee:'wardrobe',pantalon_cendre:'wardrobe',gants_aurore:'wardrobe',
 canette:'cabinet',bouteille:'cabinet',ferraille:'cabinet',composant:'cabinet',bracelet:'cabinet',pendentif:'cabinet',
 lampe:'cabinet',marmite:'cabinet',radio:'cabinet',veilleuse:'cabinet',rangement:'cabinet',ordi_aurora:'cabinet',lampe_assemblee:'cabinet',
};
export const playerStorageFor=id=>typeof id==='string'&&Object.hasOwn(items,id)?items[id]:null;
const key=(r,ks)=>r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).sort().join(',')===ks;
const unitOf=id=>PLAYER_HOME_UNITS.find(u=>u.id===id);
const goodTime=n=>Number.isInteger(n)&&n>=0&&n<=100000000;
export function validatePlayerHousing(s){
 return key(s,'homes,version')&&s.version===1&&Array.isArray(s.homes)&&s.homes.length<=PLAYER_HOME_UNITS.length&&new Set(s.homes.map(h=>h?.id)).size===s.homes.length&&s.homes.every(r=>{
  const u=unitOf(r?.id);return !!u&&key(r,'bins,id,owned,until')&&typeof r.owned==='boolean'&&(r.owned?r.until===null:goodTime(r.until))&&key(r.bins,'cabinet,fridge,wardrobe')&&
   Object.entries(r.bins).every(([name,stock])=>stock&&typeof stock==='object'&&!Array.isArray(stock)&&Object.entries(stock).every(([id,n])=>playerStorageFor(id)===name&&Number.isInteger(n)&&n>0&&n<=20)&&Object.values(stock).reduce((a,b)=>a+b,0)<=u[name]);
 });
}
const copy=r=>({...r,bins:Object.fromEntries(Object.entries(r.bins).map(([k,stock])=>[k,{...stock}]))});
export function createPlayerHousing({saved,pay,moveBag,onChange}={}){
 const homes=validatePlayerHousing(saved)?saved.homes.map(copy):[];
 let busy=false;
 const get=id=>homes.find(h=>h.id===id);
 function status(id,minute){const h=get(id);if(!h)return 'available';return h.owned?'owned':minute<h.until?'rented':'expired';}
 function acquire(id,kind,minute){
  const u=unitOf(id),at=Math.floor(minute),before=status(id,at);
  if(!u||!goodTime(at)||!['rent','buy'].includes(kind)||before==='owned'||busy)return {ok:false,reason:'Ce logement n’est pas offert ainsi.'};
  const cost=kind==='rent'?u.rent:u.price,until=kind==='rent'?Math.max(at,get(id)?.until||0)+7*1440:null;
  if(until!==null&&!goodTime(until))return {ok:false,reason:'Le bail dépasse la durée prévue.'};
  busy=true;
  try{
   if(pay?.(cost,{id,kind,at})!==true)return {ok:false,reason:'Pas assez de crédits fictifs. Rien n’a été débité.'};
   const h=get(id)||{id,bins:{fridge:{},cabinet:{},wardrobe:{}}};
   if(!get(id))homes.push(h);
   h.owned=kind==='buy';h.until=until;
   onChange?.();return {ok:true,cost,until,label:u.label};
  }finally{busy=false;}
 }
 function move({id,bin,item,put,minute,onSite}={}){
  const u=unitOf(id),row=get(id),state=status(id,minute),allowed=typeof put==='boolean'&&(state==='owned'||state==='rented'||!put&&state==='expired');
  if(!u||!row||!allowed||onSite!==true||!Object.hasOwn(PLAYER_STORAGE,bin)||playerStorageFor(item)!==bin||busy)return {ok:false,reason:'Ce transfert n’est pas disponible ici.'};
  const stock=row.bins[bin],count=stock[item]||0,total=Object.values(stock).reduce((a,b)=>a+b,0);
  if(put&&(total>=u[bin]||count>=20))return {ok:false,reason:'Ce rangement est plein.'};
  if(!put&&!count)return {ok:false,reason:'Cet objet n’est pas dans le rangement.'};
  busy=true;
  try{
   if(moveBag?.(item,put?-1:1)!==true)return {ok:false,reason:put?'L’objet n’est plus dans ton sac.':'Ton sac ne peut pas recevoir cet objet.'};
   const next=count+(put?1:-1);if(next)stock[item]=next;else delete stock[item];onChange?.();return {ok:true};
  }finally{busy=false;}
 }
 function relocate({from,to,minute,releaseFormer=true}={}){
  const m=Math.floor(minute),a=get(from),b=get(to),target=unitOf(to);
  if(busy||a===b||!a||!b||!target||!goodTime(m)||!['owned','rented'].includes(status(to,m)))return {ok:false,reason:'invalid-home'};
  const merged={};
  for(const bin of Object.keys(PLAYER_STORAGE)){
   const shelf={...b.bins[bin]};
   for(const [id,n] of Object.entries(a.bins[bin]))shelf[id]=(shelf[id]||0)+n;
   if(Object.values(shelf).some(n=>n>20)||Object.values(shelf).reduce((sum,n)=>sum+n,0)>target[bin])return {ok:false,reason:'capacity',bin};
   merged[bin]=shelf;
  }
  busy=true;
  try{
   b.bins=merged;
   if(!a.owned&&releaseFormer)homes.splice(homes.indexOf(a),1);
   else a.bins={fridge:{},cabinet:{},wardrobe:{}};
   onChange?.();return {ok:true,released:!a.owned&&releaseFormer};
  }finally{busy=false;}
 }
 return {status,acquire,move,relocate,canEnter:(id,minute)=>status(id,minute)!=='available',
  view:minute=>PLAYER_HOME_UNITS.map(u=>({...u,status:status(u.id,minute),until:get(u.id)?.until??null,bins:get(u.id)?copy(get(u.id)).bins:null})),
  snapshot:()=>({version:1,homes:homes.map(copy)})};
}
