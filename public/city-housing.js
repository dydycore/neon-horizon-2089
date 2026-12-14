// Home is an actual room in the city's geometry. The simulator owns groceries,
// cargo, money and deeds; this model adds physical limits and installed objects
// without a second authoritative stock or wallet.
const MAX=1e8,MAX_PEOPLE=52,MAX_ITEMS=7,MAX_EVENTS=96;
const moneyBuffer=12;
const limits=Object.freeze([
 Object.freeze({size:'compact',label:'Compact',fridge:5,storage:4,layoutScale:.88}),
 Object.freeze({size:'standard',label:'Standard',fridge:6,storage:6,layoutScale:.94}),
 Object.freeze({size:'grand',label:'Spacieux',fridge:8,storage:8,layoutScale:1})
]);
const furnished=Object.freeze({
 lampe:Object.freeze({id:'lampe',name:'Lampe de lecture',price:7,bulk:1,stock:8,venues:Object.freeze(['electronique','marche'])}),
 rangement:Object.freeze({id:'rangement',name:'Module de rangement',price:10,bulk:1,stock:8,venues:Object.freeze(['fabrique','marche']),extraStorage:3}),
 marmite:Object.freeze({id:'marmite',name:'Marmite à induction',price:9,bulk:2,stock:8,venues:Object.freeze(['marche','epicerie'])}),
 manteau:Object.freeze({id:'manteau',name:'Manteau des passerelles',price:13,bulk:2,stock:6,venues:Object.freeze(['vetements']),type:'apparel'}),
 foulard:Object.freeze({id:'foulard',name:'Foulard de fibre recyclée',price:6,bulk:1,stock:8,venues:Object.freeze(['vetements']),type:'apparel'}),
 radio:Object.freeze({id:'radio',name:'Radio de quartier',price:12,bulk:2,stock:5,venues:Object.freeze(['electronique']),type:'electronics'}),
 skate_planche:Object.freeze({id:'skate_planche',name:'Planche de skate à assistance',price:18,bulk:1,stock:3,venues:Object.freeze(['electronique']),type:'sport'}),
 veilleuse:Object.freeze({id:'veilleuse',name:'Veilleuse à lumière douce',price:8,bulk:1,stock:7,venues:Object.freeze(['electronique']),type:'electronics'})
});
export const HOUSING_OBJECTS=furnished;
const int=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const amount=n=>typeof n==='number'&&Number.isFinite(n)?Math.max(0,Math.min(MAX,Math.floor(n))):0;
const idMatch=id=>typeof id==='string'&&/^[a-z][a-z0-9_:-]{0,39}$/.test(id);
const keyMatch=(r,k)=>r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).sort().join(',')===k;
const hash=id=>{let h=2166136261;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const hasFurniture=id=>typeof id==='string'&&Object.hasOwn(furnished,id);
export function apartmentFormat(id){
 return idMatch(id)?limits[hash(id)%limits.length]:null;
}
export function validateCityHousing(value,known=idMatch){
 if(!(keyMatch(value,'events,objects,version')||keyMatch(value,'canonical,events,objects,version'))||value.version!==1||!value.objects||typeof value.objects!=='object'||
    Array.isArray(value.objects)||Object.keys(value.objects).length>MAX_PEOPLE||!Array.isArray(value.events)||value.events.length>MAX_EVENTS)return false;
 if(value.canonical!==undefined&&(!Array.isArray(value.canonical)||value.canonical.length>1||value.canonical.some(id=>id!=='rio:skate_planche'||!known('rio'))))return false;
 if(!Object.entries(value.objects).every(([id,ids])=>idMatch(id)&&known(id)&&Array.isArray(ids)&&ids.length<=MAX_ITEMS&&
    ids.every(hasFurniture)&&new Set(ids).size===ids.length))return false;
 return value.events.every(e=>keyMatch(e,'actor,amount,item,minute,type')&&idMatch(e.actor)&&known(e.actor)&&int(e.minute,0,MAX)&&
  (['install','gift'].includes(e.type)&&hasFurniture(e.item)&&e.amount===0||e.type==='property'&&idMatch(e.item)&&int(e.amount,1,5000)));
}
export function createCityHousing({residents=[],catalog,getCatalog,housesFor,propertyMarket,transferProperty,purchaseOrderFor,getUpgradeFormat,fresh=false,saved}={}){
 const cast=new Map(residents.map(r=>[r.id,r]));
 const valid=id=>cast.has(id);
 const s=validateCityHousing(saved,valid)?saved:null;
 const objects=new Map(Object.entries(s?.objects||{}).map(([id,ids])=>[id,[...ids]]));
 const events=(s?.events||[]).map(e=>({...e}));
 const canonical=new Set(s?.canonical||[]);
 let revision=0;
 function record(actor,minute,type,item,price=0){
  events.push({actor,amount:price,item,minute:amount(minute),type});
  if(events.length>MAX_EVENTS)events.shift();
  revision++;
 }
 function apartment(id){
  const index=getCatalog?.()||catalog;if(!valid(id)||!index)return null;
  const buildingId=index.homeBuilding?.[id],b=index.buildings?.find(x=>x.id===buildingId),floor=b?.roomFloors?.apartments?.[id];
  if(!b?.apartmentIds?.includes(id)||!Number.isInteger(floor))return null;
  const {label:sizeLabel,...format}=getUpgradeFormat?.(id)||apartmentFormat(id);
  return {id:b.id+':apartment:'+id,residentId:id,buildingId,floor,label:'Appartement de '+cast.get(id).name,
   buildingLabel:b.label,type:'apartment',primary:true,sizeLabel,...format};
 }
 function capacity(id){
  const a=apartment(id);if(!a)return null;
  const items=(objects.get(id)||[]).map(key=>furnished[key]),slots=items.reduce((n,i)=>n+i.bulk,0);
  const storage=Math.min(a.larger?14:8,a.storage+items.reduce((n,i)=>n+(i.extraStorage||0),0));
  return {fridge:a.fridge,storage,maxStorage:a.larger?14:8,freeForObjects:Math.max(0,storage-slots),objectSlots:slots,size:a.size,label:a.sizeLabel};
 }
 function canStore(id,{food=0,material=0,addFood=0,addMaterial=0,carriedItemIds=[]}={}){
  const c=capacity(id);if(!c)return false;
  const reserved=carriedItemIds.filter(uid=>hasFurniture(uid)&&!(objects.get(id)||[]).includes(uid)).reduce((n,uid)=>n+furnished[uid].bulk,0);
  // Older saves keep all existing provisions; a too-full space only blocks
  // additional storage, not meal preparation or other independent resources.
  return (!addFood||amount(food)+amount(addFood)<=c.fridge)&&
   (!addMaterial||amount(material)+amount(addMaterial)+reserved<=c.freeForObjects);
 }
 function canAcquire(id,itemId,carriedItemIds=[],{material=0}={}){
  const props=objects.get(id)||[], c=capacity(id);
  if(!c||!hasFurniture(itemId)||!Array.isArray(carriedItemIds)||props.includes(itemId)||carriedItemIds.includes(itemId))return false;
  const staged=[...new Set(carriedItemIds)].filter(uid=>hasFurniture(uid)&&!props.includes(uid));
  const slots=staged.reduce((n,k)=>n+furnished[k].bulk,0),item=furnished[itemId];
  const expansion=item.extraStorage?Math.min(c.maxStorage,c.storage+item.extraStorage)-c.storage:0;
  return amount(material)+slots+item.bulk<=c.freeForObjects+expansion;
 }
 function deliver(id,itemId,minute,{material=0}={}){
  if(!Number.isFinite(minute)||!canAcquire(id,itemId,[],{material}))return false;
  objects.set(id,[...(objects.get(id)||[]),itemId]);record(id,minute,'install',itemId);return true;
 }
 function canGive(id,itemId,{material=0}={}){
  const items=objects.get(id),home=apartment(id);
  if(!home||!items?.includes(itemId)||!hasFurniture(itemId))return false;
  const rest=items.filter(key=>key!==itemId).map(key=>furnished[key]);
  const storage=Math.min(home.larger?14:8,home.storage+rest.reduce((n,obj)=>n+(obj.extraStorage||0),0));
  return amount(material)+rest.reduce((n,obj)=>n+obj.bulk,0)<=storage;
 }
 function takeGift(id,itemId,{material=0,minute=0}={}){
  if(!Number.isFinite(minute)||minute<0||!canGive(id,itemId,{material}))return false;
  objects.set(id,objects.get(id).filter(key=>key!==itemId));
  record(id,minute,'gift',itemId);return true;
 }
 function seedStarterObjects(id,itemIds,{material=0}={}){
  // Explicit new game only, including when a legacy save predates housing.
  // Preowned items never move store stock or money, and never make ledger sales.
  if(!fresh||saved!==undefined&&saved!==null||objects.has(id)||!apartment(id)||!Array.isArray(itemIds))return [];
  objects.set(id,[]);
  for(const item of [...new Set(itemIds)].slice(0,2)){
   if(canAcquire(id,item,[],{material}))objects.get(id).push(item);
  }
  revision++;
  return [...objects.get(id)];
 }
 function seedCanonicalSkate({material=0}={}){
  const id='rio',item='skate_planche',key=id+':'+item;
  if(!valid(id)||canonical.has(key))return false;
  const list=objects.get(id)||[];
  canonical.add(key);
  // A single canonical board can be grandfathered into pre-feature saves.
  // Never resurrect it after giving it away or instantiate a second copy.
  if(list.includes(item)){revision++;return true;}
  if(list.length>=MAX_ITEMS||!canAcquire(id,item,[],{material})){revision++;return false;}
  objects.set(id,[...list,item]);revision++;return true;
 }
 function goal(id,{credits=0,food=0,material=0,carriedItemIds=[]}={}){
  const c=capacity(id);if(!c)return null;
  const index=hash(id)%3,fridgeLow=amount(food)<=1;
  if(fridgeLow)return {kind:'provisions',name:'Remplir le frigo',reserve:moneyBuffer};
  const defaults=index===0?['lampe','rangement','marmite']:index===1?['marmite','lampe','rangement']:['rangement','marmite','lampe'];
  const desired=purchaseOrderFor?.(id);
  const preferred=Array.isArray(desired)&&desired.length?desired:defaults;
  const nearFull=amount(material)+c.objectSlots>=c.storage-1&&c.storage<c.maxStorage;
  const ordering=[...new Set([...(nearFull?['rangement']:[]),...preferred,...Object.keys(furnished).filter(k=>k!=='skate_planche')])];
  const wanted=ordering.find(k=>canAcquire(id,k,carriedItemIds,{material}));if(!wanted)return null;
  const item=furnished[wanted],needed=item.price+moneyBuffer,short=needed-amount(credits);
  return {kind:short>0?'save-furniture':'furniture',itemId:wanted,name:item.name,price:item.price,reserve:moneyBuffer,short:Math.max(0,short)};
 }
 // Only existing completed city structures count as an additional property;
 // a construction permit has no storage and cannot be sold as a residence.
 function properties(id){
  if(!valid(id))return [];
  return (housesFor?.(id)||[]).filter(r=>r&&r.npc===id&&r.stage===2&&idMatch(r.id)&&Number.isFinite(r.x)&&Number.isFinite(r.z))
   .map(r=>({id:r.id,ownerId:id,label:r.name||r.id,type:'house',primary:false,interiorAccessible:false,x:r.x,z:r.z}));
 }
 function offer(id,{credits=0,food=0,material=0,minute=0}={}){
  if(!apartment(id)||properties(id).length||typeof propertyMarket!=='function'||!Number.isFinite(minute))return null;
  if(amount(food)<2)return null;
  const c=capacity(id),needed=c.size==='compact'||amount(material)+c.objectSlots>=c.storage-1;
  if(!needed)return null;
  const candidates=(propertyMarket(id,minute)||[]).filter(o=>o&&idMatch(o.id)&&valid(o.sellerId)&&o.sellerId!==id&&o.forSale===true&&
   int(o.price,12,5000)&&int(o.until,0,MAX)&&o.until>=minute&&
   properties(o.sellerId).some(h=>h.id===o.id)&&apartment(o.sellerId));
  const choice=candidates.sort((a,b)=>a.price-b.price||a.id.localeCompare(b.id))[0];
  if(!choice)return null;
  const reserve=24,short=Math.max(0,choice.price+reserve-amount(credits));
  return {kind:short?'save-home':'buy-home',id:choice.id,sellerId:choice.sellerId,price:choice.price,reserve,short,until:choice.until};
 }
 function buyProperty(id,{propertyId,credits=0,food=0,material=0,minute=0}={}){
  const p=offer(id,{credits,food,material,minute});
  if(!p||p.kind!=='buy-home'||p.id!==propertyId||typeof transferProperty!=='function')return false;
  // Only a synchronous authoritative mutation can transfer an actual deed
  // and settle the two wallets; this module neither debits nor invents one.
  if(transferProperty({id:p.id,buyerId:id,sellerId:p.sellerId,price:p.price,reserve:p.reserve,minute})!==true)return false;
  record(id,minute,'property',p.id,p.price);return true;
 }
 function report(id,{food=0,material=0,carriedFood=0,carriedMaterial=0,carriedItemIds=[],credits=0,minute=0}={}){
  const a=apartment(id),c=capacity(id);if(!a||!c)return null;
  const cold=Math.max(0,amount(food)-amount(carriedFood)),stocked=Math.max(0,amount(material)-amount(carriedMaterial));
  return {apartment:a,residences:[a,...properties(id)],fridge:{used:cold,capacity:c.fridge},
   storage:{used:c.objectSlots+stocked,capacity:c.storage,materials:stocked},
   cargo:{food:Math.min(amount(carriedFood),amount(food)),material:Math.min(amount(carriedMaterial),amount(material)),objects:[...new Set(carriedItemIds)].filter(hasFurniture).map(key=>furnished[key])},
   objects:(objects.get(id)||[]).map(key=>furnished[key]),
   containers:{
    fridge:{name:'Frigo',quantity:cold,capacity:c.fridge},
    cabinet:{name:'Placard',materials:stocked,objects:(objects.get(id)||[]).filter(key=>['marmite','rangement'].includes(key)).map(key=>furnished[key].name)},
    wardrobe:{name:'Penderie',objects:(objects.get(id)||[]).filter(key=>furnished[key].type==='apparel').map(key=>furnished[key].name)},
    shelf:{name:'Sur les meubles',objects:(objects.get(id)||[]).filter(key=>furnished[key].type!=='apparel'&&!['marmite','rangement'].includes(key)).map(key=>furnished[key].name)}
   },goal:goal(id,{credits,food,material,carriedItemIds}),
   propertyGoal:offer(id,{credits,food,material,minute}),events:events.filter(e=>e.actor===id).slice(-8).reverse().map(e=>({...e}))};
 }
 return Object.freeze({apartment,capacity,canStore,canAcquire,deliver,canGive,takeGift,seedStarterObjects,seedCanonicalSkate,objectIds:id=>[...(objects.get(id)||[])],goal,properties,offer,buyProperty,report,
  get revision(){return revision;},snapshot:()=>({version:1,...(canonical.size?{canonical:[...canonical]}:{}),objects:Object.fromEntries([...objects].map(([id,ids])=>[id,[...ids]])),events:events.map(e=>({...e}))})});
}


// Explicitly isolated local QA. Merely visiting the live game must not
// create an agreement, debit any wallet or change the player's save.
export function createLocalRentPilot({isolated=false,request,hostname,primaryHome,walletCredits,invoice,settle,onPayment}={}){
 const active=isolated===true&&request==='1'&&['localhost','127.0.0.1','[::1]'].includes(hostname);
 const sample=Object.freeze({residentId:'sora',id:'sora-local-rent-pilot',weekly:6,firstDue:900,reserve:8});
 let lastAttempt=null;
 const lease=id=>active&&id===sample.residentId&&primaryHome?.(id)===true?sample:null;
 function tick(minute,{playing=false,visible=false,ownsWorld=false}={}){
  if(!active||!playing||!visible||!ownsWorld||!Number.isFinite(minute)||minute<sample.firstDue||!lease(sample.residentId))return null;
  const day=Math.floor(minute/1440);
  if(lastAttempt&&day<lastAttempt.day)return null;
  const sameDay=lastAttempt?.day===day,balance=walletCredits?.(sample.residentId);
  // Retry an underfunded bill only when new income reaches its protected
  // threshold. Other refusals and completed bills remain once per day.
  if(sameDay&&(lastAttempt.reason!=='funds'||!Number.isFinite(lastAttempt.balance)||
     !Number.isFinite(balance)||!(lastAttempt.balance<lastAttempt.threshold&&balance>=lastAttempt.threshold)))return null;
  const bill=invoice?.(sample.residentId,minute);
  if(!bill?.dueNow||sameDay&&lastAttempt.period!==bill.period)return null;
  const result=settle?.(sample.residentId,bill.period,minute)??null;
  lastAttempt={day,period:bill.period,balance,threshold:bill.amount+bill.reserve,reason:result?.reason};
  if(result?.ok===true)onPayment?.(sample.residentId,result);
  return result;
 }
 return Object.freeze({active,lease,tick});
}
