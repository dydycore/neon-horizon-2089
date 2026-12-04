import {FERMENT_PRICE} from './city-alcohol.js';
import {CRAFT_PARTS} from './city-crafting.js';
import {createCityExpansion,validateExpansion} from './city-expansion.js';
import {HOUSING_OBJECTS} from './city-housing.js';
// "The God": deterministic local simulation arbiter. The observations displayed
// in the UI are fictional intentions generated from explicit world-state fields.
// No player history, OpenAI calls, or real currencies enter the economy.
// Keep all three original parcel IDs and footprint sizes. Site positions
// belong to world geometry, not saved ownership/build stages. These infill
// pads are south/north of the garden crossings, outside storefront aprons.
export const DIRECTOR_PLOTS=Object.freeze([
 Object.freeze({id:'lot_a',x:-8.6,z:-39.2,workX:-6.4,name:'Lot des Rives'}),
 Object.freeze({id:'lot_b',x:-8.6,z:-24.8,workX:-6.4,name:'Lot des Verrières'}),
 Object.freeze({id:'lot_c',x:8.6,z:-24.8,workX:6.4,name:'Lot des Échos'}),
]);
const BUILDERS=new Set(['nova','jade','amir','emma','malik','anouk']);
const FOOD_PRODUCERS=new Set(['cafe','cantine','marche','boulangerie','epicerie','jardin']);
const MATERIAL_PRODUCERS=new Set(['atelier','fabrique','electronique','atelier_reversible']);
const FOOD_VENUES=new Set(['cafe','cantine','marche','boulangerie','epicerie']);
const SAFE_FREE=new Set(['errand','leisure']);
const wares=Object.freeze(Object.fromEntries(Object.entries(HOUSING_OBJECTS).map(([id,item])=>[
 id,Object.freeze({label:item.name[0].toLowerCase()+item.name.slice(1),place:item.venues[0],cost:item.price,opening:item.stock})
])));
const partIds=Object.keys(CRAFT_PARTS);
const starterParts={board:3,cell:5,screen:2,diode:3,housing:3};
const validParts=p=>keyList(p,'board,cell,diode,housing,screen')&&Object.values(p).every(n=>int(n,0,12));
const wareIds=Object.freeze(Object.keys(wares)),wareOf=id=>typeof id==='string'&&Object.hasOwn(wares,id)?wares[id]:null;
const validWares=w=>w&&typeof w==='object'&&!Array.isArray(w)&&Object.keys(w).length<=wareIds.length&&
 ['lampe','marmite','rangement'].every(id=>Object.hasOwn(w,id))&&Object.entries(w).every(([id,n])=>wareOf(id)&&int(n,0,12));
const validCargoObjects=ids=>Array.isArray(ids)&&ids.length<=wareIds.length&&ids.every(wareOf)&&new Set(ids).size===ids.length;
const actionNames={resident_move_idea:'Recherche un logement plus grand',resident_move:'Logement plus spacieux',retail_sale:'Achat de Cindy à la caisse',housing_paid:'Logement de Cindy réglé',player_yes:'Interactions avec Cindy · décision',player_no:'Interactions avec Cindy · annulé ou manqué',tailor_supplies:'Tissu et fournitures achetés',tailor_sale:'Vêtement remis après paiement',prototype:'Essai financé',detour:'Détour vérifié',detour_arrival:'Détour terminé',wage:'Salaire encaissé',meal:'Repas acheté',pantry:'Achat de provisions',home_meal:'Repas préparé chez soi',refuge:'Repas au refuge',materials:'Matériau acheté',houseware:'Objet pour le foyer acheté',property:'Propriété achetée',property_sale:'Propriété vendue',permit:'Lot réservé',build:'Travaux réalisés',study:'Cartouche consultée',delivery:'Marchandise livrée',bargain:'Négociation sans vente',visit:'Arrivée',blocked:'Action refusée',prop_ok:'Déplacement autorisé',prop_no:'Déplacement non autorisé',outing_yes:'Rendez-vous accepté',outing_no:'Rendez-vous décliné',outing_met:'Rendez-vous réalisé',outing_missed:'Rendez-vous manqué',bar_drink:'Boisson payée',craft_part:'Composant acheté',craft_sale:'Projet vendu',resident_gift:'Objet donné',player_gift:'Cadeau reçu de Cindy',player_credit_gift:'Crédits transférés avec Cindy',regional_order:'Commande régionale',regional_dispatch:'Récolte envoyée hors ville',regional_sale:'Récolte vendue hors ville',producer_purchase:'Récolte locale achetée',own_harvest:'Récolte déplacée',shop_order:'Commande validée',shop_supply:'Commande livrée'};
actionNames.player_barter='Troc confirmé avec Cindy';
const titleOfStage=['Terrain réservé','Ossature montée','Maison terminée'];
const bound=(v,l,h)=>Math.min(h,Math.max(l,v));
const int=(v,l,h)=>Number.isInteger(v)&&v>=l&&v<=h;
const keyList=(o,keys)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===keys;
const findPlot=id=>DIRECTOR_PLOTS.find(p=>p.id===id);
const validType=id=>Object.hasOwn(actionNames,id);
const legacyPerson='done,material,paid,pantry,spent', commercePerson='done,logistics,material,paid,pantry,spent';
const safePlace=v=>typeof v==='string'&&/^[a-z_]{1,40}$/.test(v);
const fromId=x=>typeof x==='string'?x:x?.npcId;
function validLogistics(l){
 return keyList(l,'cargo,journey,received,wages')&&int(l.received,0,MAX)&&int(l.wages,0,MAX)&&
  (keyList(l.cargo,'material,pantry')||keyList(l.cargo,'material,objects,pantry')&&validCargoObjects(l.cargo.objects))&&int(l.cargo.pantry,0,8)&&int(l.cargo.material,0,8)&&
  Array.isArray(l.journey)&&l.journey.length<=6&&l.journey.every(j=>keyList(j,'label,minute,place')&&safePlace(j.place)&&int(j.minute,0,MAX)&&typeof j.label==='string'&&j.label.length<=100);
}
const TRANSCRIPT_MAX=180;
const MAX=1e8;
// Visits, opinions and staff service are separate counters. An opinion
// is a preference produced by a meal, not a review inferred from dialogue.
const DINING=['cafe','cantine','boulangerie'];
const isDining=id=>DINING.includes(id);
const containDining=(v,known)=>Array.isArray(v)&&v.length<=DINING.length&&new Set(v.map(r=>r?.place)).size===v.length&&v.every(r=>
 keyList(r,'diners,place,service')&&isDining(r.place)&&Array.isArray(r.diners)&&r.diners.length<=50&&
 new Set(r.diners.map(e=>e?.[0])).size===r.diners.length&&r.diners.every(e=>Array.isArray(e)&&e.length===4&&known(e[0])&&int(e[1],1,100000)&&int(e[2],1,5)&&int(e[3],0,MAX))&&
 Array.isArray(r.service)&&r.service.length<=50&&new Set(r.service.map(e=>e?.[0])).size===r.service.length&&
 r.service.every(e=>Array.isArray(e)&&e.length===4&&known(e[0])&&int(e[1],1,100000)&&int(e[2],e[1],e[1]*5)&&int(e[3],0,MAX)));
export function diningOpinion(resident,place,cost,minute){
 if(!isDining(place)||!int(cost,1,1000)||!Number.isFinite(minute)||!resident?.id)return null;
 const seed=[...resident.id].reduce((sum,c)=>sum*31+c.charCodeAt(0)>>>0,7);
 const taste=resident.profile?.breakfast;
 const favourite=isDining(taste)?taste:DINING[seed%3];
 const fallback=DINING[(seed%3+1+(seed>>>3)%2)%3];
 const value=place===favourite?5:place===fallback?4:3;
 const expensive=cost>=5&&(resident.credits<18||seed%5===0);
 return Math.max(1,value-(expensive?2:0));
}
export function validateDirectorSave(info,known){
 if(!info||!['events,people,plots,stock,version','events,expansion,people,plots,stock,version','dining,events,people,plots,stock,version','dining,events,expansion,people,plots,stock,version'].includes(Object.keys(info).sort().join(','))||info.version!==1||
    (info.dining!==undefined&&!containDining(info.dining,known))||
    (!info.stock||Object.keys(info.stock).some(k=>!['food','materials','treasury','wares','parts','cantineFood'].includes(k))||
   (Object.hasOwn(info.stock,'wares')&&!validWares(info.stock.wares))||(Object.hasOwn(info.stock,'parts')&&!validParts(info.stock.parts)))||Object.hasOwn(info.stock,'cantineFood')&&!int(info.stock.cantineFood,0,400)||!int(info.stock.food,0,400)||!int(info.stock.materials,0,100)||!int(info.stock.treasury,0,MAX))return false;
 if(!info.people||typeof info.people!=='object'||Array.isArray(info.people)||Object.keys(info.people).length>52)return false;
 for(const [id,r]of Object.entries(info.people)){
  if(!known(id)||(!keyList(r,legacyPerson)&&(!keyList(r,commercePerson)||!validLogistics(r.logistics)||r.logistics.cargo.pantry>r.pantry||r.logistics.cargo.material>r.material))||!int(r.pantry,0,8)||!int(r.material,0,8)||!int(r.paid,0,MAX)||!int(r.spent,0,MAX)||
   !r.done||typeof r.done!=='object'||Array.isArray(r.done)||Object.keys(r.done).some(a=>!validType(a)||typeof r.done[a]!=='string'||r.done[a].length>90))return false;
 }
 if(!Array.isArray(info.plots)||info.plots.length>3)return false;
 const seen=new Set(),owners=new Set();
 for(const p of info.plots){
  if(!keyList(p,'id,minute,npc,stage')||!findPlot(p.id)||seen.has(p.id)||owners.has(p.npc)||!known(p.npc)||p.stage!==2&&!BUILDERS.has(p.npc)||!int(p.minute,0,MAX)||!int(p.stage,0,2))return false;
  seen.add(p.id);owners.add(p.npc);
 }
 if(info.expansion&&!validateExpansion(info.expansion,known))return false;
 return Array.isArray(info.events)&&info.events.length<=TRANSCRIPT_MAX&&info.events.every(r=>(keyList(r,'action,cost,minute,note,npc')||keyList(r,'action,cost,minute,note,npc,receipt')&&keyList(r.receipt,'asked,clerkId,offer,ownerId,place,units')&&
  // A retail ledger row names the recipient, not the purchaser. NPC-to-NPC
  // receipts below name the purchaser and keep the existing non-self rules.
  (r.action==='retail_sale'
    ? known(r.receipt.clerkId)&&(r.receipt.ownerId===null||known(r.receipt.ownerId))&&(r.receipt.ownerId??r.receipt.clerkId)===r.npc
    : (r.receipt.ownerId===null||known(r.receipt.ownerId)&&r.receipt.ownerId!==r.npc)&&(r.receipt.clerkId===null||known(r.receipt.clerkId)&&r.receipt.clerkId!==r.npc))&&
  int(r.receipt.asked,1,1000)&&int(r.receipt.offer,1,r.receipt.asked)&&int(r.receipt.units,0,8)&&safePlace(r.receipt.place))&&known(r.npc)&&validType(r.action)&&int(r.minute,0,MAX)&&int(r.cost,0,1000)&&typeof r.note==='string'&&r.note.length<=155);
}

export function createCityDirector({residents=[],saved,fresh=false,plotIds,enableExpansion=false,minute=1100,resolveVenue,spokenMealCheckout=false,diningReputation=false,trainingPlan,housingFor,outingPlan,craftingPlan,initiativePlan,residentGoalPlan,careerPlan,supperPlan,vacationPlan,tailorPlan,playerRequestPlan,businessFor,venueOpenAt,chooseBarDrink,onBarFerment,onPaidMeal,preparedCantine,separateCantineStock=false,publicParkStop}={}){
 const actors=new Map(residents.map((n,i)=>[n.id,{n,i}]));
 const allowedPlots=new Set(Array.isArray(plotIds)?plotIds:DIRECTOR_PLOTS.map(p=>p.id));
 const restore=validateDirectorSave(saved,id=>actors.has(id))?saved:null;
 const stock={...(restore?.stock||{food:350,materials:34,treasury:60000})};
 if(separateCantineStock&&stock.cantineFood===undefined)stock.cantineFood=0;
 const cantineKey=Object.hasOwn(stock,'cantineFood')?'cantineFood':'food';
 stock.parts={...(stock.parts||starterParts)};
 if(housingFor||stock.wares)stock.wares=Object.fromEntries(wareIds.map(id=>[id,stock.wares?.[id]??wares[id].opening]));
 const housing=()=>typeof housingFor==='function'?housingFor():housingFor;
 const plots=new Map((restore?.plots||[]).map(p=>[p.id,{...p}]));
 const people=new Map(),intentions=new Map(),decisions=new Map(),pending=new Map(),lastResult=new Map(),lastAction=new Map();
 const events=(restore?.events||[]).map(r=>({...r}));
 const dining=new Map((restore?.dining||[]).map(r=>[r.place,{diners:new Map(r.diners.map(row=>[row[0],row.slice(1)])),service:new Map(r.service.map(row=>[row[0],row.slice(1)]))}]));
 function diningRows(){
  return DINING.map(place=>{
   const table=dining.get(place),diners=[...table?.diners.values()||[]],n=diners.length;
   const average=n?Math.round(10*diners.reduce((acc,row)=>acc+row[1],0)/n)/10:null;
   return {place,customers:n,meals:diners.reduce((acc,row)=>acc+row[0],0),regulars:diners.filter(x=>x[0]>1).length,average,
    label:n<3?'Pas assez de retours':average>=4.4?'Très appréciée':average>=3.5?'Appréciée':'Avis partagés'};
  });
 }
 function tableFeedback(n,place,price,minute,clerk){
  if(!diningReputation||!isDining(place)||!actors.has(clerk)||clerk===n.id)return;
  const score=diningOpinion(n,place,price,minute);if(score===null)return;
  if(!dining.has(place))dining.set(place,{diners:new Map(),service:new Map()});
  const t=dining.get(place),d=t.diners.get(n.id),s=t.service.get(clerk);
  const stamp=Math.floor(minute);
  t.diners.set(n.id,[Math.min(100000,(d?.[0]||0)+1),score,stamp]);
  if((s?.[0]||0)<100000)t.service.set(clerk,[(s?.[0]||0)+1,(s?.[1]||0)+score,stamp]);
 }
 function diningStaff(id){
  let served=0,total=0;
  for(const t of dining.values()){const row=t.service.get(id);if(row){served+=row[0];total+=row[1];}}
  return {served,average:served?Math.round(10*total/served)/10:null};
 }
 let version=0;
 const spokenMeals=new Map();
 const barterQuotes=new Map();let barterVersion=0;
 for(const [id,{n,i}]of actors){
  const r=restore?.people[id];
  people.set(id,r?{...r,done:{...r.done}}:{pantry:3+i%3,material:BUILDERS.has(id)?i%3:0,paid:0,spent:0,done:{}});
  if(resolveVenue||housingFor||r?.logistics){
   const l=r?.logistics;
   people.get(id).logistics=l?{...l,cargo:{...l.cargo,...(l.cargo.objects?{objects:[...l.cargo.objects]}:{})},journey:l.journey.map(j=>({...j}))}:{received:0,wages:0,cargo:{material:0,pantry:0},journey:[]};
  }
  if(fresh&&!restore){
   const initial=8+(i*17)%39+(BUILDERS.has(id)?14:0),own=businessFor?.(id)||[];
   // A commerce starts with working capital, not a free unlimited income.
   // The district puts up that starting capital once; older saves keep wallets.
   const seed=own.length?Math.min(stock.treasury,20+own.reduce((sum,v)=>sum+5*Math.min(3,v.employees?.length||0),0)):0;
   n.credits=initial+seed;stock.treasury-=seed;
  }
 }
 const mark=(n,action,key)=>{people.get(n.id).done[action]=key;};
 const done=(n,action,key)=>people.get(n.id)?.done[action]===key;
 const venue=place=>safePlace(place)?resolveVenue?.(place)||null:null;
 const getPlot=npc=>[...plots.values()].find(p=>p.npc===npc)||null;
 // A planning visit is exclusive while it is still the other builder's
 // active task. It costs nothing until the permit is issued on site.
 const availableLot=n=>DIRECTOR_PLOTS.find(p=>allowedPlots.has(p.id)&&!plots.has(p.id)&&
  ![...actors.values()].some(({n:peer})=>peer!==n&&peer.plan?.directorTag==='build'&&peer.plan.plotId===p.id));
 const validActor=n=>!!n&&actors.get(n.id)?.n===n;
 function canFit(n,addFood=0,addMaterial=0){
  const r=people.get(n.id);
  if(!r||r.pantry+addFood>8||r.material+addMaterial>8)return false;
  return housing()?.canStore?.(n.id,{food:r.pantry,material:r.material,addFood,addMaterial,carriedItemIds:r.logistics?.cargo.objects||[]})!==false;
 }
 function canOwn(n,id){const r=people.get(n.id);return housing()?.canAcquire?.(n.id,id,r?.logistics?.cargo.objects||[],{material:r?.material||0})===true;}
 const arrived=n=>!n.held&&!n.walking&&!n.route?.length;
 const mealCost=()=>stock.food<30?5:3;
 const localMealCost=place=>preparedCantine&&place==='cantine'?6:mealCost();
 const materialCost=()=>stock.materials<8?10:7;
 function event(n,minute,action,cost,note,receipt){
  const row={npc:n.id,minute:bound(Math.floor(minute),0,MAX),action,cost,note:note.slice(0,155),...(receipt?{receipt}:{})};
  events.push(row);if(events.length>TRANSCRIPT_MAX)events.shift();lastResult.set(n.id,row);if(!['blocked','bargain','prop_no','outing_no','outing_missed'].includes(action))lastAction.set(n.id,row);version++;
 }
 function reject(n,minute,reason){
  const previous=lastResult.get(n.id);
  if(previous?.action!=='blocked'||previous.note!==reason||minute-previous.minute>=120)event(n,minute,'blocked',0,reason);
  return false;
 }
 function canSpend(n,cost,recipient=null){
  return Number.isFinite(n.credits)&&n.credits>=cost&&(recipient?recipient.credits:stock.treasury)+cost<=MAX;
 }
 function operator(site,n){
  const recipient=actors.get(site?.ownerId)?.n;return recipient&&recipient!==n?recipient:null;
 }
 function clerkFor(site,n,place){
  if(!site||!resolveVenue)return null;
  for(const id of new Set([site.operatorId,...(site.employees||[]).map(fromId),...(site.staff||[]).map(fromId)])){
   const peer=actors.get(id)?.n;
   if(peer&&peer!==n&&arrived(peer)&&peer.plan?.kind==='work'&&peer.plan.place===place&&!(place==='cantine'&&peer.plan.foodDuty)&&
      Math.hypot(peer.x-n.x,peer.z-n.z)<=6)return peer;
  }
  return null;
 }
 function checkout(n,minute,action,asked,units,{haggle=false,reserve=0}={}){
  const place=n.plan.place,site=venue(place),owner=operator(site,n);
  const clerk=clerkFor(site,n,place),receipt={place,ownerId:owner?.id||null,clerkId:clerk?.id||null,asked,offer:asked,units};
  const day=Math.floor(minute/1440);
  const h=actors.get(n.id).i+day;
  const negotiate=haggle&&clerk&&asked>=5&&h%3!==1;
  // A real negotiation may fail. Never move the stock or debit the buyer until
  // both sides have agreed and the proposed price leaves the buyer's reserve.
  const counter=negotiate&&h%4===0?Math.max(1,asked-2):negotiate?asked-1:asked;
  receipt.offer=counter;
  const supply=action==='houseware'?(stock.wares?.[n.plan.wareId]||0):stock[action==='materials'?'materials':'food'];
  const threshold=action==='houseware'?2:action==='materials'?8:22;
  const concede=negotiate&&supply>threshold&&h%5!==4;
  const cost=concede?counter:asked;
  if(negotiate&&!concede&&h%2===0){
   event(n,minute,'bargain',0,'Propose '+counter+' cr. à '+clerk.name+'; le comptoir maintient '+asked+' cr. Aucune vente.',{...receipt,units:0});
   return null;
  }
  const account=venueBudget?.get(place);
  if(!canSpend(n,cost,account?null:owner)||n.credits-cost<reserve)return null;
  if(account){
   if(!clerk||!venueBudget.receive({place,clerk:clerk.id,amount:cost,minute:Math.floor(minute)}))return null;
   n.credits-=cost;const r=people.get(n.id);r.spent=bound(r.spent+cost,0,MAX);
  }else if(owner)finance.trade(n,owner,cost,reserve);
  else debit(n,cost);
  return {cost,receipt:resolveVenue&&site?receipt:null,
   suffix:account?' Paiement à la caisse du lieu.':owner?' Paiement à '+owner.name+'.':'',
   discount:cost<asked?' Tarif négocié : '+cost+' cr. au lieu de '+asked+' cr.':''};
 }
 function settleVisit(n,minute){
  const p=n.plan,l=people.get(n.id).logistics;
  if(!l||!safePlace(p.place)||done(n,'visit',p.key))return;
  mark(n,'visit',p.key);
  const label=p.expansionSite?(expansion?.outlet(p.expansionSite)?.name||p.label):
    p.plotId||p.purchasePlot?(findPlot(p.plotId||p.purchasePlot)?.name||p.label):p.place==='home'?'Chez soi':venue(p.place)?.name||p.label||p.place;
  if(l.journey.at(-1)?.place!==p.place||l.journey.at(-1)?.label!==label){
   const previous=l.journey.at(-1);
   l.journey.push({place:p.place,label:label.slice(0,100),minute:Math.floor(minute)});if(l.journey.length>6)l.journey.shift();version++;
   if(previous)lastAction.set(n.id,{action:'visit',minute:Math.floor(minute),note:'Destination atteinte : '+label+'.'});
  }
  const transported=[];
  if(p.place==='home'&&l.cargo.pantry){transported.push(l.cargo.pantry+' portion(s) au '+(housingFor?'réfrigérateur':'garde-manger'));l.cargo.pantry=0;}
  if((p.place==='home'||p.plotId)&&l.cargo.material){transported.push(l.cargo.material+' pièce(s) '+(p.plotId?'au chantier':'chez soi'));l.cargo.material=0;}
  if(p.place==='home'&&l.cargo.objects?.length){
   const model=housing(),stillCarried=[];
   for(const id of l.cargo.objects){
    if(model?.deliver?.(n.id,id,Math.floor(minute),{material:people.get(n.id).material})===true)transported.push(wares[id].label+' dans son appartement');
    else stillCarried.push(id);
   }
   l.cargo.objects=stillCarried;
  }
  if(transported.length)event(n,minute,'delivery',0,'A transporté et déposé '+transported.join(' et ')+'.');
 }
 function debit(n,cost){n.credits-=cost;stock.treasury+=cost;const r=people.get(n.id);r.spent=bound(r.spent+cost,0,MAX);}
 const finance={
  pantry:n=>canFit(n,1)?people.get(n.id).pantry:8,
  portion:n=>{const r=people.get(n.id);if(canFit(n,1)){r.pantry++;if(r.logistics)r.logistics.cargo.pantry++;}},
  invest(n,cost,{reserve=0,materials=0,food=0}={}){
   if(!validActor(n)||!canSpend(n,cost)||n.credits-cost<reserve||stock.materials<materials||stock.food<food)return false;
   debit(n,cost);stock.materials-=materials;stock.food-=food;return true;
  },
  trade(n,recipient,cost,reserve=0,{commerce=true}={}){
   if(!validActor(n)||!validActor(recipient)||n.id===recipient.id||n.credits-cost<reserve||recipient.credits+cost>MAX)return false;
   n.credits-=cost;recipient.credits+=cost;
   const r=people.get(n.id),l=people.get(recipient.id).logistics;r.spent=Math.min(MAX,r.spent+cost);if(l&&commerce)l.received=Math.min(MAX,l.received+cost);return true;
  }
 };
 const expansion=enableExpansion?createCityExpansion({residents,saved:restore?.expansion,minute,finance}):null;
 // Completed lots are secondary, optional property, never a claim on the
 // owner's primary apartment. A resident lists only if keeping both homes is
 // more expensive than the liquidity they need for their other ambitions.
 const propertyReserve=24;
 function propertyMarket(buyerId,minute){
  const model=housing();
  if(!Number.isFinite(minute)||minute<0||minute>MAX||!model?.apartment?.(buyerId)||getPlot(buyerId))return [];
  const offers=[];
  for(const p of plots.values()){
   const owner=actors.get(p.npc)?.n,point=findPlot(p.id);
   if(p.stage!==2||!owner||owner.id===buyerId||!point||minute-p.minute<1440||!model.apartment(owner.id))continue;
   const ownerIndex=actors.get(owner.id).i,daysHeld=(minute-p.minute)/1440;
   const wantsLiquidity=owner.credits<88+ownerIndex%17;
   const openListingDay=daysHeld>=3&&(Math.floor(minute/1440)+ownerIndex)%5===0;
   if(!wantsLiquidity&&!openListingDay)continue;
   const price=32+DIRECTOR_PLOTS.findIndex(x=>x.id===p.id)*5;
   offers.push({id:p.id,sellerId:owner.id,price,forSale:true,until:Math.min(MAX,Math.floor((Math.floor(minute/1440)+1)*1440-1))});
  }
  return offers;
 }
 function transferProperty({id,buyerId,sellerId,price,reserve,minute}={}){
  const buyer=actors.get(buyerId)?.n,seller=actors.get(sellerId)?.n,p=plots.get(id),site=findPlot(id);
  const ask=propertyMarket(buyerId,minute).find(v=>v.id===id&&v.sellerId===sellerId&&v.price===price);
  const pkey=buyer?.plan?.key,inspection=pending.get(buyerId);
  if(!p||!site||!ask||!buyer||!seller||!pkey||inspection?.key!==pkey||minute-inspection.minute<11||!arrived(buyer)||buyer.plan.directorTag!=='property'||
     buyer.plan.purchasePlot!==id||buyer.plan.kind!=='errand'||buyer.plan.place!=='place'||
     Math.hypot(buyer.x-site.workX,buyer.z-site.z)>1.2||reserve!==propertyReserve||
     (people.get(buyerId)?.pantry||0)<2||!finance.trade(buyer,seller,price,propertyReserve,{commerce:false}))return false;
  p.npc=buyer.id;p.minute=Math.floor(minute);
  event(buyer,minute,'property',price,'Achète la maison terminée au '+site.name+' à '+seller.name+'. Conserve son appartement comme résidence principale.');
  event(seller,minute,'property_sale',price,'Vend sa résidence secondaire au '+site.name+' à '+buyer.name+'. Conserve son appartement principal.');
  return true;
 }
 function explain(n,plan,minute,goal,thought){
  intentions.set(n.id,{goal,thought,slot:plan.key,minute:Math.floor(minute)});version++;
 }
 function route(n,base,minute){
  if(!validActor(n)||!base?.key)return base;
  const tracked=p=>(resolveVenue||housingFor)&&!p.directorTag?{...p,key:p.key+'|visit',directorTag:'visit'}:p;
  const last=decisions.get(n.id);if(last?.key===base.key)return last.plan;
  const r=people.get(n.id),wallet=n.credits,lot=getPlot(n.id),builder=BUILDERS.has(n.id);
  let plan=base,goal='',thought='';
  const patch=(tag,place,label,other={})=>{
   plan={...base,place,label,key:base.key+'|'+tag,directorTag:tag,...other};
  };
  const ambition=expansion?.plan(n,base,minute);
  if(ambition){explain(n,base,minute,ambition.goal,ambition.thought);decisions.set(n.id,{key:base.key,plan:ambition.plan});return ambition.plan;}
  if(base.kind==='work'){
   goal='Faire son quart';thought=n.hunger>70?'Je finis mon quart, puis je dois manger.':'Mon prochain bloc de travail paie mon prochain repas.';
  }else if(base.kind==='meal'){
   if(base.place==='home'&&r.pantry>0){
    goal='Cuisiner à la maison';thought='Il me reste de quoi cuisiner sans dépenser.';
   }else if(base.place==='cantine'&&preparedCantine){
    // A cooked bol has its own stock and price. The fallback below uses both.
    goal='Acheter un bol';thought='Je vérifie le prix et les bols prêts à la Cantine.';
   }else if((base.place==='home'&&r.pantry===0)||wallet<mealCost()||stock.food===0){
    patch('refuge','place','Va prendre un repas au refuge',{serviceInterior:true,outdoor:false});
    goal='Prendre un repas au refuge';thought=wallet<mealCost()?'Mon budget est trop serré pour le comptoir. Je prends le repas gratuit.':'Je n’ai pas de portion à préparer. Le refuge sert un repas.';
   }else{goal='Acheter un repas';thought='J’ai de quoi payer aujourd’hui. Je mange avant de reprendre.';}
  }else if(base.kind==='errand'&&(r.pantry<=1||n.hunger>70)&&wallet>=6){
   patch('pantry',FOOD_VENUES.has(base.place)?base.place:'marche','Fait des provisions pour la maison',{outdoor:false,serviceInterior:true});
   goal='Racheter des provisions';thought='Il me reste trop peu de portions pour les prochains matins.';
  }else if(base.kind==='errand'&&builder&&lot?.stage!==2&&(lot||availableLot(n))&&r.material<2){
   if(wallet>=materialCost()+10&&stock.materials>0){
    patch('materials','fabrique','Récupère un matériau au dépôt libre-service',{outdoor:false,serviceInterior:true});
    goal='Acheter un matériau';thought='Je peux acheter une pièce et garder de quoi manger ensuite.';
   }else{goal='Garder une réserve';thought='Cette pièce peut attendre. Je garde mes crédits pour le prochain repas.';}
  }else if(SAFE_FREE.has(base.kind)&&base.kind==='leisure'&&builder&&lot?.stage!==2&&r.material>0&&wallet>=10+(lot?0:5)&&(lot||availableLot(n))){
   const target=lot?findPlot(lot.id):availableLot(n);
   patch('build','place','Travaille sur sa maison au chantier public',{outdoor:true,serviceInterior:false,streetPoint:{x:target.workX,z:target.z},plotId:target.id,plotX:target.workX,plotZ:target.z});
   goal=lot?'Avancer sa maison':'Demander un lot pour sa maison';
   thought=lot?'J’ai la pièce nécessaire. J’avance le chantier avant de rentrer.':'Je peux réserver un lot et garder une réserve pour vivre.';
  }else if(builder&&lot?.stage===2){goal='Entretenir sa réserve';thought='La maison est montée. Je garde mon stock pour les réparations plutôt que de prendre un deuxième lot.';}
  else if(base.kind==='rest'){goal='Dormir';thought='Je rentre pour récupérer avant le prochain quart.';}
  else if(base.kind==='hygiene'){goal='Faire une pause';thought='Je prends quelques minutes chez moi.';}
  else if(base.kind==='leisure'&&['bibliotheque','archives'].includes(base.place)){
   plan={...base,directorTag:'study'};goal='Consulter une cartouche';thought='Je vais lire le relevé d’un autre habitant avant de conclure.';
  }else if(base.kind==='social'){goal='Retrouver des voisins';thought='J’ai un moment libre entre deux obligations.';}
  else{goal=base.kind==='errand'?'Faire sa course habituelle':'Garder son temps libre';thought='Je m’en tiens à mon programme tant qu’il n’y a rien d’urgent.';}
  if(plan===base&&residentGoalPlan){
   const aim=residentGoalPlan(n,base,minute);
   if(aim){plan=aim;goal='Avancer un projet personnel';thought='J’ai un créneau libre. Je peux commencer par la prochaine étape.';}
  }
  if(plan===base&&(base.kind==='leisure'||base.kind==='errand')&&trainingPlan){
   const lesson=trainingPlan(n,base,minute);
   if(lesson){plan=lesson;goal='Suivre une formation';thought='Je vais à l’école pour pratiquer avec une personne qui connaît le sujet.';}
  }
  if(plan===base&&housingFor&&base.kind==='errand'&&!base.meetingId&&!base.outdoor&&n.hunger<60&&n.energy>34){
   const offer=housing()?.offer?.(n.id,{credits:wallet,food:r.pantry,material:r.material,minute});
   const site=offer?.kind==='buy-home'&&findPlot(offer.id);
   if(site){patch('property','place','Visite une résidence secondaire en vente',{outdoor:true,serviceInterior:false,streetPoint:{x:site.workX,z:site.z},purchasePlot:site.id});
    goal='Visiter une maison en vente';thought='La maison est finie, le propriétaire l’a mise en vente et je peux garder une réserve après l’achat.';}
   else if(offer?.kind==='save-home'){goal='Épargner pour une résidence secondaire';thought='Je garde mon appartement. Il me manque '+offer.short+' crédits pour cette maison en plus de ma réserve.';}
  }
  if(plan===base&&stock.wares&&base.kind==='errand'&&!base.meetingId&&!base.outdoor&&n.hunger<55&&n.energy>35&&
     (Math.floor(minute/1440)+actors.get(n.id).i)%3===0){
   const offset=(actors.get(n.id).i+Math.floor(minute/1440))%wareIds.length;
   const preference=housing()?.goal?.(n.id,{credits:wallet,food:r.pantry,material:r.material,carriedItemIds:r.logistics?.cargo.objects||[]});
   const order=preference?.itemId?[preference.itemId]:wareIds.map((_,i)=>wareIds[(offset+i)%wareIds.length]);
   const candidate=order.find(id=>stock.wares[id]>0&&wallet>=wares[id].cost+12&&canOwn(n,id));
   if(candidate){const item=wares[candidate];patch('houseware',item.place,'Achète : '+item.label,{wareId:candidate,serviceInterior:true,outdoor:false});
    goal='Équiper son appartement';thought='Il me reste une réserve pour vivre; cet objet aura sa place chez moi.';}
  }
  explain(n,base,minute,goal,thought);
  plan=tracked(plan);decisions.set(n.id,{key:base.key,plan});return plan;
 }
 // Sources are the work and meal completions from the authoritative simulator.
 // In each work block, material/food produced enters finite town stock.
 let venueBudget=null;
 const grant=(place,kind,amount,minute)=>{const account=venueBudget?.get(place);
  return account?venueBudget.spend({place,manager:account.manager,kind,amount,minute:Math.floor(minute)}):null;};
 function wage(n,minute){
  if(!validActor(n)||!arrived(n)||n.plan?.kind!=='work')return false;
  const salt=n.plan.key+':'+n.xp;
  if(done(n,'wage',salt))return false;
  mark(n,'wage',salt);
  const amount=3+actors.get(n.id).i%4,r=people.get(n.id);
  if(FOOD_PRODUCERS.has(n.plan.place)&&(n.plan.place!=='cantine'||cantineKey==='food'))stock.food=Math.min(400,stock.food+6);
  if(MATERIAL_PRODUCERS.has(n.plan.place))stock.materials=Math.min(100,stock.materials+1);
  const owner=n.plan.expansionSite?null:operator(venue(n.plan.place),n);
  const grantPaid=venueBudget?.get(n.plan.place)&&n.credits+amount<=MAX?
   grant(n.plan.place,'payroll',amount,minute):null;
  const payroll=grantPaid===null&&owner&&owner.credits-amount>=12?owner:null;
  if(!grantPaid&&((payroll?payroll.credits:stock.treasury)<amount||n.credits+amount>MAX))return reject(n,minute,'La caisse ne peut pas régler ce bloc maintenant.');
  if(payroll){
   payroll.credits-=amount;const l=people.get(payroll.id).logistics;if(l)l.wages=bound(l.wages+amount,0,MAX);
  }else if(!grantPaid)stock.treasury-=amount;
  if(stock.wares&&stock.materials>20)for(const id of wareIds){
   if(id!=='skate_planche'&&wares[id].place===n.plan.place&&stock.wares[id]<3){stock.materials--;stock.wares[id]++;}
  }
  n.credits+=amount;r.paid=bound(r.paid+amount,0,MAX);
  event(n,minute,'wage',amount,grantPaid?'Quart payé par la caisse du lieu.':grantPaid===false?'Fonds de garantie : la caisse du lieu ne couvre pas ce quart.':payroll?'Quart réglé par '+payroll.name+' · '+n.plan.label:owner?'Le fonds de garantie paie le quart : la trésorerie de '+owner.name+' est trop basse.':'Bloc de travail accompli : '+n.plan.label.slice(0,100)+'.');expansion?.onWage(n,minute);return true;
 }
 const mealItems={cafe:'un repas au café',cantine:'un bol',boulangerie:'la soupe et le pain'};
 const foodServiceReady=(n,minute)=>preparedCantine&&n.plan.place==='cantine'?preparedCantine(minute)>0:stock.food>0;
 function spokenMealClerk(n,minute){
  if(!spokenMealCheckout||!mealItems[n.plan.place]||venueOpenAt?.(n.plan.place,minute)!==true||
     !foodServiceReady(n,minute)||!canSpend(n,localMealCost(n.plan.place)))return null;
  return clerkFor(venue(n.plan.place),n,n.plan.place);
 }
 function consumeMeal(n,minute,confirmed=null){
  if(!validActor(n)||!arrived(n)||n.plan.kind!=='meal')return false;
  const key=n.plan.mealOrigin||n.plan.key,r=people.get(n.id);
  if(done(n,'meal',key)||done(n,'home_meal',key)||done(n,'refuge',key))return !confirmed;
  if(spokenMealCheckout&&mealItems[n.plan.place]&&venueOpenAt?.(n.plan.place,minute)===false)return false;
  if(confirmed){
   if(confirmed.key!==n.plan.key||confirmed.price!==localMealCost(n.plan.place)||spokenMealClerk(n,minute)?.id!==confirmed.clerk)return false;
  }else if(spokenMealClerk(n,minute)){
   let hold=spokenMeals.get(n.id);
   if(!hold||hold.key!==key){hold={key,minute};spokenMeals.set(n.id,hold);}
   // Do not make a resident skip a meal when speech is interrupted or offscreen.
   if(minute-hold.minute<.32)return false;
  }
  if(n.plan.place==='home'){
   settleVisit(n,minute);
   if(r.pantry>(r.logistics?.cargo.pantry||0)){
    r.pantry--;mark(n,'home_meal',key);
    event(n,minute,'home_meal',0,housingFor?'Sort et mange une portion de son propre réfrigérateur.':'Une portion du garde-manger est consommée.');return true;
   }
  }
  if(n.plan.place==='place'&&n.plan.directorTag==='refuge'){
   // Ready-made emergency meals are a zero-credit safety net, separate from kitchens and shops.
   mark(n,'refuge',key);event(n,minute,'refuge',0,'Prend un repas de secours déjà prêt au Refuge. Peu appétissant, gratuit, et juste assez pour couper le pire de la faim.');return true;
  }
  const requiresPrep=!!preparedCantine&&n.plan.place==='cantine';
  if(!FOOD_VENUES.has(n.plan.place)||!foodServiceReady(n,minute)||!canSpend(n,localMealCost(n.plan.place)))return reject(n,minute,requiresPrep?'Aucun repas prêt ou paiement impossible à la Cantine.':'Pas de repas acheté : manque de stock, d’argent ou de comptoir.');
  if(requiresPrep&&!clerkFor(venue(n.plan.place),n,n.plan.place))return reject(n,minute,'Le comptoir attend un commis disponible.');
  const sale=checkout(n,minute,'meal',localMealCost(n.plan.place),1);if(!sale)return reject(n,minute,'Le comptoir ne peut pas traiter le paiement.');
  if(!requiresPrep)stock.food--;spokenMeals.delete(n.id);mark(n,'meal',key);tableFeedback(n,n.plan.place,sale.cost,minute,sale.receipt?.clerkId);
  const clerkId=sale.receipt?.clerkId;
  const local=sale.cost>0&&clerkId&&onPaidMeal?.({minute,place:n.plan.place,clerkId,buyerId:n.id});
  event(n,minute,'meal',sale.cost,'Paie une portion au comptoir et la mange.'+(local?(local.id?.startsWith('fruit-toit:')?' Elle comprenait un fruit du toit.':local.id?.startsWith('banane-')?' Elle comprenait une banane de l’épicerie.':' Elle comprenait une banane du Jardin.'):'')+sale.suffix,sale.receipt);return true;
 }
 function act(n,minute){
  if(!validActor(n)||!arrived(n)||!n.plan?.directorTag)return false;
  const p=n.plan,r=people.get(n.id),key=p.key,tag=p.directorTag;
  settleVisit(n,minute);
  if(p.expansionTag){
   if(!expansion?.act(n,minute))return false;
   const row=expansion.events()[0];
   if(row?.npc===n.id){lastAction.set(n.id,{action:row.type,minute:row.minute,note:row.note});version++;}
   return true;
  }
  if(!['pantry','materials','build','study','houseware','property'].includes(tag)||done(n,tag,key))return false;
  // A purchase/install takes time after arrival, rather than firing upon entering.
  const stamp=pending.get(n.id);
  if(stamp?.key!==key){pending.set(n.id,{key,minute});return false;}
  if(minute-stamp.minute<11)return false;
  if(tag==='study'){
   mark(n,tag,key);
   if(p.kind!=='leisure'||!['bibliotheque','archives'].includes(p.place))return reject(n,minute,'La cartouche n’est pas consultable depuis ce lieu.');
   event(n,minute,'study',0,'Compare deux versions d’un relevé dans une cartouche publique.');return true;
  }
  if(tag==='pantry'){
   if(p.kind!=='errand'||!FOOD_VENUES.has(p.place)||stock.food<3||!canFit(n,3)){mark(n,tag,key);return reject(n,minute,'Impossible de ramener trois portions sans stock, place ou crédits.');}
   mark(n,tag,key);
   const sale=checkout(n,minute,tag,6,3,{haggle:true});if(!sale)return lastResult.get(n.id)?.action==='bargain'?false:reject(n,minute,'La caisse n’a pas réglé l’achat de provisions.');
   stock.food-=3;r.pantry+=3;if(r.logistics)r.logistics.cargo.pantry+=3;
   event(n,minute,'pantry',sale.cost,'Achète et emporte trois portions.'+sale.suffix+sale.discount,sale.receipt);return true;
  }
  if(tag==='materials'){
   const cost=materialCost();
   if(p.kind!=='errand'||p.place!=='fabrique'||stock.materials<=0||!canFit(n,0,1)){mark(n,tag,key);return reject(n,minute,'La Fabrique ne peut pas céder une pièce sans stock ou sans réserve pour manger.');}
   mark(n,tag,key);
   const sale=checkout(n,minute,tag,cost,1,{haggle:true,reserve:10});if(!sale)return lastResult.get(n.id)?.action==='bargain'?false:reject(n,minute,'La caisse n’a pas réglé l’achat de la pièce.');
   stock.materials--;r.material++;if(r.logistics)r.logistics.cargo.material++;
   event(n,minute,'materials',sale.cost,'Achète et emporte une pièce certifiée.'+sale.suffix+sale.discount,sale.receipt);return true;
  }
  if(tag==='property'){
   mark(n,tag,key);
   if(housing()?.buyProperty?.(n.id,{propertyId:p.purchasePlot,credits:n.credits,food:r.pantry,material:r.material,minute})===true)return true;
   return reject(n,minute,'La visite ne conclut pas l’achat : la maison doit être sur le marché, visitée et réglée en gardant une réserve.');
  }
  if(tag==='houseware'){
   const id=p.wareId,item=wareOf(id);
   mark(n,tag,key);
   if(!item||p.kind!=='errand'||item.place!==p.place||!stock.wares||stock.wares[id]<1||!canOwn(n,id))
    return reject(n,minute,'Pas de vente : le magasin doit avoir l’objet et le foyer la place de le garder.');
   const sale=checkout(n,minute,tag,item.cost,1,{reserve:12,haggle:true});
   if(!sale)return lastResult.get(n.id)?.action==='bargain'?false:reject(n,minute,'Achat reporté : il faut garder une réserve pour les repas.');
   stock.wares[id]--;
   (r.logistics.cargo.objects??=[]).push(id);
   event(n,minute,'houseware',sale.cost,'Achète et transporte : '+item.label+'.'+sale.suffix+sale.discount,sale.receipt);
   return true;
  }
  const point=findPlot(p.plotId),old=getPlot(n.id);
  if(!BUILDERS.has(n.id)||!point||p.kind!=='leisure'||p.place!=='place'||!allowedPlots.has(point.id)||Math.hypot(n.x-point.workX,n.z-point.z)>1.05){
   mark(n,tag,key);return reject(n,minute,'Chantier refusé : la personne doit être au bon lot, hors de son quart.');
  }
  if(old&&old.id!==point.id||plots.has(point.id)&&plots.get(point.id).npc!==n.id){
   mark(n,tag,key);return reject(n,minute,'Lot déjà occupé. Aucune somme n’a été prélevée.');
  }
  if(!old){
   if(!canSpend(n,5)||n.credits-5<10||r.material<1){mark(n,tag,key);return reject(n,minute,'Permis refusé : il faut une pièce et une réserve de crédits.');}
   debit(n,5);plots.set(point.id,{id:point.id,npc:n.id,stage:0,minute:Math.floor(minute)});mark(n,tag,key);
   event(n,minute,'permit',5,point.name+' réservé; le chantier peut commencer au prochain créneau.');return true;
  }
  if(old.stage>=2||r.material<1||n.credits<10){mark(n,tag,key);return reject(n,minute,'Le montage exige un matériau et une réserve pour vivre.');}
  r.material--;old.stage++;old.minute=Math.floor(minute);mark(n,tag,key);
  event(n,minute,'build',0,titleOfStage[old.stage]+' au '+point.name+'. Une pièce du stock personnel est utilisée.');return true;
 }
 function barOrder(n,peer,minute,order){
  const visit=(n?.plan?.key||'')+':'+Math.floor(minute/1440),choice=chooseBarDrink?.(n,minute,visit);
  const drink=order?.kind==='ferment';
  if(drink&&(!choice||choice.round!==order.round))return false;
  const keys=drink?visit+':ferment:'+choice.round:visit;
  if(!validActor(n)||!validActor(peer)||!arrived(n)||!arrived(peer)||n.plan?.place!=='bar'||peer.plan?.place!=='bar'||
   n.plan.kind==='work'||peer.plan.kind!=='work'||venueOpenAt?.('bar',minute)===false||clerkFor(venue('bar'),n,'bar')?.id!==peer.id||done(n,'bar_drink',keys)||stock.food<1)return false;
  if(!drink&&String(people.get(n.id)?.done?.bar_drink||'').startsWith(visit+':ferment:'))return false;
  if(drink&&(n.age<18||typeof onBarFerment!=='function'))return false;
  const sale=checkout(n,minute,'bar_drink',drink?FERMENT_PRICE:2,1,{reserve:6});
  if(!sale)return reject(n,minute,'Le Bar du Virage ne valide pas cette commande : crédits, service ou stock insuffisants.');
  stock.food--;mark(n,'bar_drink',keys);
  // A paid drink served to this resident is the only event that adds the urge.
  // Keep the existing persistent need and the duplicate-receipt guard.
  if(Number.isFinite(n.toilet))n.toilet=bound(n.toilet+(drink?11:8),0,100);
  if(drink)onBarFerment(n.id,visit,minute);
  event(n,minute,'bar_drink',sale.cost,(drink?'Boit un verre de ferment alcoolisé servi au Virage.':'Prend une boisson sans alcool au Virage.')+sale.suffix,sale.receipt);return true;
 }
 function canInteract(a,b,{sameRoom=false,inStreet=false}={}){
  if(!validActor(a)||!validActor(b)||a.id===b.id||a.held||b.held||!sameRoom)return false;
  if([a,b].some(n=>['rest','hygiene'].includes(n.plan?.kind)||n.plan?.place==='home'&&!n.walking))return false;
  return !inStreet||Math.hypot(a.x-b.x,a.z-b.z)<=3.7;
 }
 return Object.freeze({
  route:(n,base,minute)=>{
   const signed=careerPlan?.(n,base,minute,'signed');
   const leave=!signed&&vacationPlan?.(n,base,minute);
   const scheduled=signed||leave||supperPlan?.(n,base,minute)||base;
   const requested=scheduled===base?playerRequestPlan?.(n,base,minute):null;
   const outing=scheduled===base&&!requested?.meetingId?outingPlan?.(n,base,minute):null;
   // An agreed time wins over discretionary commissions, shopping and
   // career visits, but not over a shift, a meal or a pressing need.
   const commitment=requested?.meetingId?requested:outing?.meetingId?outing:null;
   const tailoring=!commitment&&!leave&&!requested?tailorPlan?.(n,scheduled,minute):null;
   const craft=!commitment&&scheduled===base&&!tailoring?craftingPlan?.(n,base,minute):null;
   const regular=commitment||tailoring||signed||craft||route(n,scheduled,minute);
   const free=!commitment&&!tailoring&&!signed&&!craft&&scheduled===base&&(regular?.directorTag==='visit'&&regular?.key.endsWith('|visit')||regular?.directorTag==='study');
   const plan=commitment||requested||(free?outing||careerPlan?.(n,base,minute,'visit')||initiativePlan?.(n,base,minute)||regular:regular);
   if(plan?.kind==='meal'&&plan.place==='cantine'&&preparedCantine&&plan===regular&&
      (preparedCantine(minute)<=0||n.credits<localMealCost(plan.place))&&!done(n,'meal',plan.key)&&!done(n,'refuge',plan.key)){
    const preference=n.profile?.refugePreference??([...n.id].reduce((a,c)=>a+c.charCodeAt(0),0)%3===0?'avoid':'accept');
    const prefersPaid=preference==='avoid'&&n.credits>=mealCost()+8&&n.hunger<88;
    const staffed=place=>venueOpenAt?.(place,minute)===true&&[...actors.values()].some(({n:p})=>
     p!==n&&arrived(p)&&p.plan?.kind==='work'&&p.plan.place===place);
    const alternative=prefersPaid&&stock.food>0&&['cafe','boulangerie'].find(staffed);
    if(alternative||!prefersPaid){
     const next={...plan,place:alternative||'place',stage:alternative?'meal-alternative':'refuge',mealOrigin:plan.key,
      key:plan.key+'|secours',serviceInterior:true,outdoor:false,directorTag:alternative?'visit':'refuge',
      label:alternative?'Préfère acheter son repas ailleurs.':'Se rend au Refuge pour un repas de secours gratuit.'};
     decisions.set(n.id,{key:scheduled.key,plan:next});
     return next;
    }
   }
   if(!plan||plan.kind==='work'||plan.outdoor||plan.place==='home'||venueOpenAt?.(plan.place,minute)!==false)return plan;
   // Closing time applies to arrivals, bookings and plans already in flight.
   // Travellers keep moving physically to the fallback instead of teleporting.
   const name=venue(plan.place)?.name||plan.place,food=plan.kind==='meal';
   if(food)return {key:plan.key+'|ferme',stage:'refuge',day:plan.day,kind:'meal',place:'place',outdoor:false,
    serviceInterior:true,directorTag:'refuge',label:name+' est fermé. Se dirige vers le refuge pour prendre un repas.'};
   // A closed venue is not an appointment on its steps. The old west-side
   // fallback dropped unrelated shoppers right beside the Lot des Rives.
   // Home needs no availability check; the other options are public and outdoors.
   const index=actors.get(n.id).i,slot=(index+(plan.day||0)+50)%8;
   const place=slot<4?'home':slot<6?'jardin':slot===6?'place':'observatoire';
   const offsets=[-2.65,-1.75,-.85,0,.9,1.8,2.7],offset=offsets[(index*3+Math.floor(index/8))%offsets.length];
   const z=place==='jardin'?-17.5:place==='place'?-43:-96.5;
   const outdoor=place!=='home';
   const clock=(minute%1440+1440)%1440;
   const garden=outdoor&&slot>=4&&slot<=6&&clock>=600&&clock<1260?publicParkStop?.(index,plan.day||0):null;
   const where=place==='home'?'Rentre chez soi pour profiter de son temps libre.':
     place==='jardin'?'Prend l’air au Jardin des racines.':place==='place'?'Se détend du côté ouvert de la Place des possibles.':'Prend l’air sur le parvis de l’observatoire.';
   return {key:plan.key+'|ferme'+(garden?'|'+garden.id:''),stage:'closed-venue',day:plan.day,kind:'leisure',place:garden?'jardin':place,outdoor,
    serviceInterior:false,directorTag:'visit',settledBreak:true,...(outdoor?{streetPoint:garden?.point||{x:4.65+(Math.floor(index/8)%3)*.75,z:z+offset}}:{}),
    ...(garden?{parkPause:true,pocketPark:garden.id}:{}),label:name+' est fermé. '+(garden?'Va prendre l’air au '+garden.name+'.':where)};
  },wage,consumeMeal,act,canInteract,expansion,
  installVenueBudgets(book){venueBudget=book;},
  buyTailorSupplies(n,cost,units,minute){
   if(!validActor(n)||!arrived(n)||n.plan?.place!=='vetements'||venueOpenAt?.('vetements',minute)!==true||
    !Number.isSafeInteger(cost)||cost<1||cost>30||!Number.isSafeInteger(units)||units<1||units>8||
    stock.materials<units)return false;
   const site=venue('vetements'),clerk=clerkFor(site,n,'vetements'),owner=operator(site,n);
   if(!clerk)return false;
   const paid=grant('vetements','supplies',cost,minute);
   if(paid===false)return false;
   if(paid===null){
    if(n.credits-cost<9||!canSpend(n,cost,owner))return false;
    if(owner){if(!finance.trade(n,owner,cost,9))return false;}else debit(n,cost);
   }
   stock.materials-=units;
   event(n,minute,'tailor_supplies',cost,'Récupère le tissu, le fil et les attaches du vêtement commandé.',{place:'vetements',ownerId:owner?.id||null,clerkId:clerk.id,asked:cost,offer:cost,units});
   return true;
  },
  settleTailorSale(id,minute,price,label){
   const n=actors.get(id)?.n;
   if(!validActor(n)||!Number.isSafeInteger(price)||price<1||price>300||!['zara','cora','emma'].includes(id))return false;
   const account=venueBudget?.get('vetements');
   if(account){
    if(!venueBudget.receive({place:'vetements',clerk:account.manager,amount:price,minute:Math.floor(minute)}))return false;
   }else{
    if(n.credits+price>MAX)return false;
    n.credits+=price;const l=people.get(id)?.logistics;if(l)l.received=bound(l.received+price,0,MAX);
   }
   event(n,minute,'tailor_sale',price,'Remet à Cindy : '+label+'.');
   return true;
  },
  reserveCargoMaterials(n){
   if(!validActor(n)||n.id!=='kian'||!arrived(n)||n.plan?.kind!=='work'||n.plan.place!=='fabrique'||n.plan?.foodDuty!=='cargo-build'||
      stock.materials<4||['board','cell','housing'].some(part=>stock.parts[part]<1))return false;
   stock.materials-=4;for(const part of ['board','cell','housing'])stock.parts[part]--;version++;return true;
  },
  investPersonal(n,cost,inputs,minute){
   if(!validActor(n)||!arrived(n)||n.plan?.kind!=='work'||!Number.isFinite(minute)||!finance.invest(n,cost,inputs))return false;
   event(n,minute,'prototype',cost,'Finance un essai de son projet en gardant sa réserve pour vivre.');
   return true;
  },
  takeCantineStaple(){
   if(stock[cantineKey]<1)return false;
   stock[cantineKey]--;version++;return true;
  },
  settleCantineIngredient({buyer,clerk,minute,price}={}){
   const n=actors.get(buyer)?.n,seller=actors.get(clerk)?.n;
   const owner=venue('epicerie')?.ownerId;
   const to=actors.get(owner)?.n||seller;
   if(!n||!seller||!to||n===to||n===seller||!int(price,1,20)||!Number.isFinite(minute))return false;
   const account=venueBudget?.get('cantine');
   if(account&&venueBudget.get('epicerie')){
    if(!venueBudget.transfer({from:'cantine',to:'epicerie',manager:account.manager,clerk,amount:price,minute:Math.floor(minute)}))return false;
   }else{if(!canSpend(n,price,to))return false;n.credits-=price;to.credits+=price;}
   event(n,minute,'producer_purchase',price,'Achète une banane pour la Cantine à l’épicerie.',{place:'epicerie',clerkId:clerk,ownerId:to.id===seller.id?null:to.id,asked:price,offer:price,units:1});
   return true;
  },
  settleRetailSale({venue:place,clerk,minute,quantity,total,name,kitchenStaple=false}={}){
   const seller=actors.get(clerk)?.n,shop=venue(place),owner=shop?.ownerId?actors.get(shop.ownerId)?.n:null,recipient=owner||seller;
   if(!seller||!recipient||!int(total,1,300)||!int(quantity,1,5)||typeof name!=='string'||!Number.isFinite(minute))return false;
   if(kitchenStaple&&(place!=='cantine'||quantity!==1||stock[cantineKey]<1))return false;
   if(venueBudget?.get(place)){
    if(!venueBudget.receive({place,clerk,amount:total,minute:Math.floor(minute)}))return false;
   }else{
    if(recipient.credits+total>MAX)return false;
    recipient.credits+=total;const l=people.get(recipient.id)?.logistics;if(l)l.received=bound(l.received+total,0,MAX);
   }
   if(kitchenStaple)stock[cantineKey]--;
   event(recipient,minute,'retail_sale',total,'Cindy paie au comptoir : '+quantity+' × '+name+'.',{place,clerkId:clerk,ownerId:owner?.id||null,asked:total,offer:total,units:quantity});
   return true;
  },
  recordResidentHousingIdea(id,minute,note){const n=actors.get(id)?.n;if(n&&Number.isFinite(minute)&&typeof note==='string')event(n,minute,'resident_move_idea',0,note);},
  settleResidentMove(n,cost,minute,apply){
   if(!validActor(n)||n.plan?.stage!=='move-lease'||!arrived(n)||!int(cost,1,80)||!Number.isFinite(minute)||!canSpend(n,cost)||n.credits-cost<23||typeof apply!=='function')return false;
   if(apply()!==true)return false;
   debit(n,cost);event(n,minute,'resident_move',cost,'La régie confirme un logement plus spacieux. Les affaires sont conservées.');return true;
  },
  civicWageAvailable(cost){return int(cost,1,100)&&stock.treasury>=cost;},
  settleCivicWage(cost,minute,agent){
   const n=actors.get(agent)?.n;if(!n||!arrived(n)||n.plan?.kind!=='work'||n.plan?.place!=='place'||!Number.isFinite(minute)||!int(cost,1,100)||stock.treasury<cost)return false;
   stock.treasury-=cost;event(n,minute,'wage',cost,'Verse le crédit du refuge pour le quart vérifié de Cindy.');return true;
  },
  settlePlayerHousing(cost,minute,kind,label){
   const registrar=actors.get('miko')?.n;if(!registrar||!int(cost,1,300)||!Number.isFinite(minute)||!['rent','buy'].includes(kind)||typeof label!=='string'||stock.treasury+cost>MAX)return false;
   stock.treasury+=cost;event(registrar,minute,'housing_paid',cost,(kind==='rent'?'La régie encaisse le loyer de Cindy : ':'La régie conclut l’achat de Cindy : ')+label+'.');return true;
  },
  recordPlayerRequest(id,minute,accepted,note){const n=actors.get(id)?.n;if(n&&Number.isFinite(minute)&&typeof note==='string'&&note)event(n,minute,accepted?'player_yes':'player_no',0,note);},
  recordTraffic(n,minute,action){
   if(!validActor(n)||!(action==='detour'||action==='detour_arrival')||!Number.isFinite(minute))return;
   const destination=venue(n.plan?.place)?.name||'son prochain arrêt';
   const note=action==='detour'?'Le passage est bloqué. Le régisseur valide un détour sans traverser les autres personnes : direction '+destination+'.':'Après le détour, arrive à destination : '+destination+'.';
   event(n,minute,action,0,note);
  },
  recordPropDecision({npcId,actor,minute,accepted,note}={}){
   const n=actors.get(npcId||actor)?.n;
   if(n&&typeof accepted==='boolean'&&Number.isFinite(minute)&&typeof note==='string'&&note)event(n,minute,accepted?'prop_ok':'prop_no',0,note.slice(0,150));
  },
  recordOuting(row){
   const n=actors.get(row?.from)?.n,peer=actors.get(row?.to)?.n,tag={planned:'outing_yes',declined:'outing_no',met:'outing_met',missed:'outing_missed'}[row?.status];
   if(n&&peer&&tag){
    const m=Math.floor(row.status==='met'?row.metAt:row.status==='missed'?(row.start??row.created)+1:row.created);
    const text=tag==='outing_yes'?n.name+' et '+peer.name+' ont choisi de se retrouver '+row.where+'.':
     tag==='outing_met'?n.name+' et '+peer.name+' sont arrivés et se voient '+row.where+'.':
     peer.name+' : '+row.reason;
    event(n,m,tag,0,text);
   }
  },serveCounter:(action,minute)=>action?.kind==='meal'?consumeMeal(actors.get(action.buyer)?.n,minute,action):
   barOrder(actors.get(action?.buyer)?.n,actors.get(action?.clerk)?.n,minute,action),
  serveBar:(action,minute)=>barOrder(actors.get(action?.buyer)?.n,actors.get(action?.clerk)?.n,minute,action),
  playerBarFerment(minute,clerkIds){
   if(venueOpenAt?.('bar',minute)===false||stock.food<1||!Array.isArray(clerkIds))return false;
   const clerk=clerkIds.map(id=>actors.get(id)?.n).find(n=>n&&arrived(n)&&n.plan?.kind==='work'&&n.plan?.place==='bar');
   const owner=actors.get(venue('bar')?.ownerId)?.n||clerk;
   if(!clerk||!owner||!canSpend({credits:FERMENT_PRICE},FERMENT_PRICE,owner))return false;
   owner.credits+=FERMENT_PRICE;const l=people.get(owner.id)?.logistics;if(l)l.received=bound(l.received+FERMENT_PRICE,0,MAX);
   stock.food--;event(owner,minute,'bar_drink',FERMENT_PRICE,'Sert un ferment alcoolisé à Cindy au comptoir.');return true;
  },
  buyCraftPart(n,id,minute,{open=false}={}){
   if(!validActor(n)||!arrived(n)||!Object.hasOwn(CRAFT_PARTS,id)||n.plan?.kind!=='errand'||n.plan.place!=='electronique'||!open)return {ok:false,reason:'close'};
   const site=venue('electronique'),clerk=clerkFor(site,n,'electronique'),owner=operator(site,n);
   const part=CRAFT_PARTS[id];
   if(!clerk)return {ok:false,reason:'clerk'};
   if(stock.materials<1||stock.parts[id]<1)return {ok:false,reason:'stock'};
   if(!canSpend(n,part.cost,owner)||n.credits-part.cost<12)return {ok:false,reason:'cash'};
   if(owner)finance.trade(n,owner,part.cost,12);else debit(n,part.cost);
   stock.materials--;stock.parts[id]--;
   event(n,minute,'craft_part',part.cost,'Achète au comptoir : '+part.label+'.',{place:'electronique',clerkId:clerk.id,ownerId:owner?.id||null,asked:part.cost,offer:part.cost,units:1});
   return {ok:true};
  },
  settlePlayerCreditGift({npcId,direction,amount,before,after,minute}={}){
   const n=actors.get(npcId)?.n;
   if(!n||!int(before?.npc,0,1e7)||!int(after?.npc,0,1e7)||before.npc!==n.credits||
      !int(amount,1,250)||!int(minute,0,MAX)||
      (direction==='give'?after.npc!==before.npc+amount:direction!=='receive'||after.npc!==before.npc-amount||after.npc<12))return false;
   n.credits=after.npc;
   event(n,minute,'player_credit_gift',0,(direction==='give'?'Reçoit de Cindy ':'Donne à Cindy ')+amount+' crédits fictifs.');
   return true;
  },
  quotePlayerBarter(id,minute,{consent=false}={}){
   if(consent!==true||!int(minute,0,MAX))return null;
   const n=actors.get(id)?.n,items=(people.get(id)?.logistics?.cargo.objects||[]).filter(wareOf).slice(0,2);
   if(!n||items.length!==2||!canFit(n,1,1))return null;
   const credits=Math.max(1,items.reduce((total,item)=>total+wares[item].cost,0)-6);
   const quote=Object.freeze({npcId:id,items:Object.freeze(items),credits,version:++barterVersion,expires:minute+10});
   barterQuotes.set(id,quote);return quote;
  },
  settlePlayerBarter(quote,minute,{consent=false}={}){
   if(!quote||barterQuotes.get(quote.npcId)!==quote||consent!==true||!int(minute,0,MAX)||minute>quote.expires||minute<quote.expires-10)return false;
   const n=actors.get(quote.npcId)?.n,r=people.get(quote.npcId),cargo=r?.logistics?.cargo;
   if(!n||!Array.isArray(cargo?.objects)||!quote.items.every(id=>cargo.objects.includes(id))||
    !canFit(n,1,1)||!int(n.credits,0,MAX-quote.credits))return false;
   barterQuotes.delete(quote.npcId);
   cargo.objects=cargo.objects.filter(id=>!quote.items.includes(id));
   r.pantry++;r.material++;cargo.pantry++;cargo.material++;n.credits+=quote.credits;
   event(n,minute,'player_barter',0,'Remet '+quote.items.map(id=>wares[id].label).join(' et ')+' à Cindy. Reçoit un pain, un composant et '+quote.credits+' crédits.');
   return true;
  },
  playerGiftStatus(id,item){
   const n=actors.get(id)?.n;if(!n)return 'unknown';
   if(['pain','fruits','soupe','repas'].includes(item))return canFit(n,1,0)?'ready':'full';
   if(item==='composant')return canFit(n,0,1)?'ready':'full';
   if(!wareOf(item))return 'unsupported';
   return canOwn(n,item)?'ready':'full';
  },
  acceptPlayerGift(id,item,minute){
   const n=actors.get(id)?.n,r=people.get(id);
   if(!n||!r||!Number.isFinite(minute)||minute<0)return false;
   const foodLabel={pain:'Pain',fruits:'Fruits',soupe:'Soupe',repas:'Repas'};
   let label;
   if(Object.hasOwn(foodLabel,item)){
    if(!canFit(n,1,0))return false;
    r.pantry++;label=foodLabel[item];
   }else if(item==='composant'){
    if(!canFit(n,0,1))return false;
    r.material++;label='Composant';
   }else{
    if(!wareOf(item)||!canOwn(n,item)||housing()?.deliver(id,item,minute,{material:r.material})!==true)return false;
    label=HOUSING_OBJECTS[item].name;
   }
   event(n,minute,'player_gift',0,'Reçoit de Cindy : '+label+'.');
   return true;
  },
  takeCarriedGift(id,item){
   const cargo=people.get(id)?.logistics?.cargo,items=cargo?.objects;
   const at=items?.indexOf(item)??-1;if(at<0)return false;
   items.splice(at,1);version++;return true;
  },
  recordGift(id,minute,label){
   const n=actors.get(id)?.n;if(n&&typeof label==='string'&&label.length<=60)event(n,minute,'resident_gift',0,'Remet à Cindy : '+label+'.');
  },
  payResidentForCraft(id,minute,cost,label){
   const n=actors.get(id)?.n;if(!n||!int(cost,1,100)||!canSpend({credits:cost},cost,n)||typeof label!=='string')return false;
   n.credits+=cost;const l=people.get(id).logistics;if(l)l.received=bound(l.received+cost,0,MAX);
   event(n,minute,'craft_sale',cost,'Cindy achète : '+label+'.');return true;
  },
  skateStock:()=>stock.wares?.skate_planche??0,
  receiveImportedSkate(id,minute,count,note){
   const n=actors.get(id)?.n;
   if(!n||!['enzo','lucas'].includes(id)||!arrived(n)||n.plan?.kind!=='work'||n.plan.place!=='electronique'||
    count!==1||!int(minute,0,MAX)||typeof note!=='string'||!stock.wares||stock.wares.skate_planche>=3)return false;
   stock.wares.skate_planche++;
   event(n,minute,'shop_supply',0,note);
   return true;
  },
  stockWorkshopSkate(n,item,count,minute){
   if(!validActor(n)||!arrived(n)||n.plan.place!=='fabrique'||item!=='skate_planche'||count!==1||!int(minute,0,MAX)||
    !stock.wares||stock.wares.skate_planche>=3)return false;
   stock.wares.skate_planche++;
   event(n,minute,'shop_supply',0,'Termine la planche à assistance. Un exemplaire entre dans la réserve du Comptoir électronique, sans vente.');
   return true;
  },
  capacityStatus:()=>({food:stock.food,...(cantineKey!=='food'?{cantineFood:stock.cantineFood}:{}),materials:stock.materials,parts:{...stock.parts}}),
  payRegionalBananas(id,minute,cost){
   const n=actors.get(id)?.n;if(!validActor(n)||!int(minute,0,MAX)||cost!==8)return false;
   const paid=grant('epicerie','supplies',cost,minute);
   if(paid===false)return false;
   if(paid===null){
    if(!Number.isFinite(n.credits)||n.credits-cost<12)return false;
    n.credits-=cost;const r=people.get(id);r.spent=bound(r.spent+cost,0,MAX);
   }
   event(n,minute,'regional_order',cost,'L’épicerie verse 8 crédits au fournisseur de Val-des-Serres pour 5 bananes.');
   return true;
  },
  dispatchRegionalHarvest(grower,minute,count){
   const n=actors.get(grower)?.n;
   if(!validActor(n)||!int(minute,0,MAX)||count!==2)return false;
   event(n,minute,'regional_dispatch',0,'Expédie deux bananes du Jardin à Val-des-Serres. Paiement à réception.');
   return true;
  },
  settleRegionalHarvest(grower,minute,count,cost){
   const n=actors.get(grower)?.n;
   if(!validActor(n)||!int(minute,0,MAX)||count!==2||cost!==4||!canSpend({credits:cost},cost,n))return false;
   n.credits+=cost;const l=people.get(grower).logistics;if(l)l.received=bound(l.received+cost,0,MAX);
   event(n,minute,'regional_sale',cost,'Val-des-Serres a réceptionné et payé deux bananes du Jardin.');
   return true;
  },
  settleLocalBananas(id,grower,minute,count,take){
   const shop=actors.get(id)?.n,producer=actors.get(grower)?.n,cost=count*2;
   if(!validActor(shop)||!validActor(producer)||!int(count,1,3)||!int(minute,0,MAX)||typeof take!=='function')return null;
   if(venueBudget){
    const from=venueBudget.get('epicerie'),to=venueBudget.get('jardin');
    if(!from||!to||id!==from.manager||!venueBudget.transfer({from:'epicerie',to:'jardin',manager:id,
     clerk:to.manager,amount:cost,minute,withdrawStock:take}))return null;
    event(shop,minute,'producer_purchase',cost,'La caisse de l’Épicerie paie le Jardin pour la récolte de '+producer.name+'.');
    return {paid:cost};
   }
   const internal=shop===producer;
   if(!internal&&(!canSpend(shop,cost,producer)||shop.credits-cost<12))return null;
   if(take()!==true)return null;
   if(!internal){shop.credits-=cost;producer.credits+=cost;const payer=people.get(id);payer.spent=bound(payer.spent+cost,0,MAX);}
   event(shop,minute,internal?'own_harvest':'producer_purchase',internal?0:cost,internal?'Transfère sa propre récolte du Jardin vers l’épicerie.':'Achète la récolte du Jardin à '+producer.name+'.');
   return {paid:internal?0:cost};
  },
  paySupply(id,minute,cost,note,place){
   const n=actors.get(id)?.n;if(!n||!validActor(n)||!int(cost,1,70))return false;
   // Keep staffed food suppliers on the venue account, never the manager’s personal wallet.
   if((place==='cantine'||place==='epicerie')&&venueBudget){
    if(stock.treasury+cost>MAX||!venueBudget.spend({place,manager:id,kind:'supplies',amount:cost,minute}))return false;
    stock.treasury+=cost;
   }else{
    if(!canSpend(n,cost)||n.credits-cost<12)return false;
    debit(n,cost);
   }
   event(n,minute,'shop_order',cost,note);return true;
  },
  deliverSupply(id,minute,kind,quantity,note,component=null,place){
   const n=actors.get(id)?.n;if(!n||!int(quantity,1,30)||!['food','materials','media'].includes(kind))return false;
   if(component!==null){
    if(kind!=='materials'||!partIds.includes(component)||stock.parts[component]+quantity>12||stock.materials+quantity>100)return false;
    stock.parts[component]+=quantity;
   }
   const target=kind==='food'&&place==='cantine'?cantineKey:kind;
   if(target==='cantineFood'&&(!['alba','tao'].includes(id)||!arrived(n)||n.plan?.kind!=='work'||n.plan.place!=='cantine'||stock.cantineFood+quantity>400))return false;
   if(kind!=='media')stock[target]=Math.min(kind==='food'?400:100,stock[target]+quantity);
   event(n,minute,'shop_supply',0,note);return true;
  },
  propertyMarket,transferProperty,investInvention:(n,cost,inputs)=>finance.invest(n,cost,inputs),lastAction:id=>{const row=lastAction.get(id);return row?{action:row.action,minute:row.minute,note:row.note}:null;},intention:id=>intentions.get(id)?.thought||null,
  journal:()=>events.slice().reverse().map(e=>({...e,label:actionNames[e.action]})),
  houses:()=>[...plots.values()].map(p=>({...findPlot(p.id),...p})),
  get revision(){return version;},
  report(id){
   const actor=actors.get(id),r=people.get(id);if(!actor)return null;
   const n=actor.n,house=getPlot(id),intent=intentions.get(id);
   return {id,name:n.name,credits:Math.floor(n.credits),hunger:Math.floor(n.hunger),energy:Math.floor(n.energy),place:n.plan?.place||'',
    activity:n.plan?.label||'',walking:!!n.walking,paid:r.paid,spent:r.spent,pantry:r.pantry,material:r.material,
    fridgeFood:r.pantry-(r.logistics?.cargo.pantry||0),storedMaterials:r.material-(r.logistics?.cargo.material||0),
    journey:r.logistics?.journey.slice().reverse().map(j=>({...j}))||[],cargo:{...(r.logistics?.cargo||{material:0,pantry:0}),...(r.logistics?.cargo.objects?{objects:[...r.logistics.cargo.objects]}:{})},shopSales:r.logistics?.received||0,shopPayroll:r.logistics?.wages||0,
    house:house?findPlot(house.id).name+' · '+titleOfStage[house.stage]:null,goal:intent?.goal||'Prend ses repères',
    thought:intent?.thought||'Je regarde ce que j’ai à faire aujourd’hui.',events:events.filter(e=>e.npc===id||[e.receipt?.ownerId,e.receipt?.clerkId].includes(id)).slice(-10).reverse().map(e=>({...e,label:actionNames[e.action]}))};
  },
  overview:()=>({...stock,...(stock.wares?{wares:{...stock.wares}}:{}),houseCount:plots.size,complete:[...plots.values()].filter(p=>p.stage===2).length,events:events.slice(-14).reverse().map(e=>({...e,label:actionNames[e.action]}))}),
  diningRows,diningStaff,
  diningScene(a,b,{place,minute,knownSomeone,intent}={}){
   if(!diningReputation||!isDining(place)||[a,b].some(n=>!arrived(n)||n.plan?.place!==place||!['meal','social','leisure'].includes(n.plan.kind)||n.energy<28||n.toilet>76)||
      venueOpenAt?.(place,minute)===false)return null;
   for(const [speaker,guest] of [[a,b],[b,a]]){
    const v=dining.get(place)?.diners.get(guest.id);
    if(!v||minute-v[2]<0||minute-v[2]>38||intent?.(speaker.id,guest.id)!==true)continue;
    const fresh=knownSomeone?.(speaker.id,guest.id)!==true;
    const start=fresh?'Salut, moi c’est '+speaker.name+'. Ça vaut la peine de commander ici ?':'Ça te plaît, ce qu’ils servent ici ?';
    const review=v[1]>=5?'Ça me plaît. C’est exactement ce que je cherchais.':v[1]>=4?'Oui, j’en reprendrais.':
     v[1]===3?'Ça va, mais je préfère ce que je mange d’habitude.':'Pour moi, ça ne vaut pas le prix aujourd’hui.';
    const names=[speaker,guest],lines=[start,review];
    return {documented:true,moment:'table:'+place+':'+[speaker.id,guest.id].sort().join(':')+':'+Math.floor(minute/1440),
     topic:'table:'+guest.id+':'+v[2],thread:{kind:'meal',actor:guest.id,title:place==='cantine'?'la cantine':place==='cafe'?'ce qu’on sert au café':'la soupe et du pain'},delta:1,lines:lines.map((text,i)=>({text,speakerId:names[i].id,listenerId:names[1-i].id}))};
   }
   return null;
  },
  marketScene(a,b,{place,minute,groundedOnly=false}){
   const moment=expansion?.scene(a,b,{place,minute});if(moment)return moment;
   if(spokenMealCheckout&&mealItems[place]){
    const [buyer,clerk]=a.plan.kind==='meal'?[a,b]:[b,a],key=buyer.plan.key,price=localMealCost(buyer);
    if(buyer.plan.kind==='meal'&&buyer.plan.place===place&&arrived(buyer)&&!done(buyer,'meal',key)&&spokenMealClerk(buyer,minute)===clerk){
     const lines=['C’est combien pour '+mealItems[place]+' ?',price+' crédits.', 'D’accord, je paie.',place==='cantine'&&preparedCantine?'Je vérifie la portion au comptoir.':'C’est payé. Voilà ton repas.'];
     return {moment:'repas:'+buyer.id+':'+key,reward:'transaction',delta:0,service:{kind:'meal',buyer:buyer.id,clerk:clerk.id,key,price},
      lines:lines.map((text,i)=>({text,speakerId:i%2?clerk.id:buyer.id,listenerId:i%2?buyer.id:clerk.id}))};
    }
   }
   if(place==='bar'){
    const [buyer,clerk]=a.plan.kind==='work'?[b,a]:[a,b],visit=buyer.plan?.key+':'+Math.floor(minute/1440);
    if(buyer.plan?.kind==='work'||buyer.plan?.place!=='bar'||clerk.plan?.place!=='bar'||clerk.plan.kind!=='work'||!arrived(buyer)||!arrived(clerk)||
       venueOpenAt?.('bar',minute)===false||clerkFor(venue('bar'),buyer,'bar')?.id!==clerk.id||buyer.credits<8||stock.food<1)return null;
    const choice=chooseBarDrink?.(buyer,minute,visit),prior=people.get(buyer.id)?.done?.bar_drink;
    const ferment=!!choice&&buyer.credits>=FERMENT_PRICE+6;
    const key=ferment?visit+':ferment:'+choice.round:visit;
    if(prior===key||!ferment&&prior?.startsWith(visit+':ferment:')||ferment&&prior===visit)return null;
    const replies=ferment?['Le ferment, c’est combien ?', 'Quatre crédits.',
     'Je le prends.', 'C’est payé. Voilà ton verre.']:
     ['Combien pour la boisson aux agrumes ?', 'Deux crédits.',
     'Je la prends.', 'C’est payé. Voilà ta boisson.'];
    return {moment:'bar:'+buyer.id+':'+key,reward:'transaction',delta:0,service:{buyer:buyer.id,clerk:clerk.id,...(ferment?choice:{})},
     lines:replies.map((text,i)=>({speakerId:i%2?clerk.id:buyer.id,listenerId:i%2?buyer.id:clerk.id,text}))};
   }
   if(!FOOD_VENUES.has(place)&&place!=='fabrique'&&!wareIds.some(id=>wares[id].place===place)||a.walking||b.walking||a.held||b.held||a.plan.place!==place||b.plan.place!==place||Math.hypot(a.x-b.x,a.z-b.z)>6)return null;
   const purchase=n=>{
    const order=lastResult.get(n.id);
    return ['meal','errand'].includes(n.plan.kind)&&order&&minute-order.minute>=0&&minute-order.minute<=22&&['meal','pantry','materials','houseware','bargain'].includes(order.action)?order:null;
   };
   const available=[[a,b,purchase(a)],[b,a,purchase(b)]].filter(v=>v[2]);
   if(!available.length)return null;
   const [active,other,order]=available.find(([,peer,order])=>order.receipt?.clerkId===peer.id)||available[0];
   const receipt=order.receipt;
   if(receipt?.place===place&&receipt.clerkId===other.id&&(order.action==='bargain'||order.cost<receipt.asked)){
    const wanted=wareOf(active.plan.wareId),item=wanted?'cet article ('+wanted.label+')':place==='fabrique'?'la pièce':'les trois portions',offer=receipt.offer;
    const replies=order.action==='bargain'?[
     'Tu laisserais '+item+' pour '+offer+' crédits?',
     'Je ne peux pas. Le prix reste à '+receipt.asked+' crédits.',
     'Si tu gardes ce prix, ça ne rentre pas dans mon budget de courses.',
     'Je comprends, mais cette réserve me coûte aussi. Je ne peux pas refaire le tarif.',
     'On laisse tomber. Je vais revenir quand j’aurai mis de côté.'
    ]:[
     'Tu laisserais '+item+' pour '+offer+' crédits?',
     'Le prix affiché est '+receipt.asked+'. Quel est ton budget, exactement?',
     'Si tu prends '+offer+', je peux payer tout de suite.',
     'D’accord, je te le fais à '+offer+' crédits. Vérifie le montant sur le reçu.',
     'C’est bon. Merci, je l’emporte.'
    ];
    return {moment:active.id+':'+order.action+':'+order.minute,reward:order.action==='bargain'?'disagreement':'transaction',delta:order.action==='bargain'?-1:0,
     lines:replies.map((text,i)=>({speakerId:i%2?other.id:active.id,listenerId:i%2?active.id:other.id,text}))};
   }
   if(order.action==='houseware'&&receipt?.clerkId===other.id&&wareOf(active.plan.wareId)){
    const product=wares[active.plan.wareId].label,replies=[
     'Je prends cet article : '+product+'. Le prix reste '+order.cost+' crédits?',
     'Oui, c’est le montant du reçu. Je te laisse le paquet près de toi.',
     'Merci. Je l’installe en rentrant; j’ai justement fait de la place.'
    ];
    return {moment:active.id+':'+order.action+':'+order.minute,reward:'transaction',delta:0,
     lines:replies.map((text,i)=>({speakerId:i%2?other.id:active.id,listenerId:i%2?active.id:other.id,text}))};
   }
   if(['bargain','materials','houseware'].includes(order.action))return null;
   const clerk=other.plan.kind==='work'&&(!receipt||receipt.clerkId===other.id),grocery=order.action==='pantry',restaurant=['cafe','cantine','boulangerie'].includes(place);
   if(!grocery&&!restaurant)return null;
   if(spokenMealCheckout&&!grocery)return null; // The receipt was already recorded; do not replay the purchase.
   const menu=grocery?'les trois portions':place==='cafe'?'l’infusion':place==='boulangerie'?'la soupe et le pain':'le bol';
   if(groundedOnly){
    if(!receipt||!clerk||receipt.place!==place||receipt.clerkId!==other.id)return null;
    const replies=grocery?[
      'J’ai payé '+order.cost+' crédits pour les trois portions. Je peux en garder pour demain ?',
      'Oui. Si tu les manges pas ce soir, mets-les au froid en rentrant.'
    ]:[
      'Le '+(place==='cantine'?'bol':place==='cafe'?'prix de l’infusion':'prix de la formule')+' est bien à '+order.cost+' crédits ? C’est ce que je vois sur le reçu.',
      'Oui, c’est le montant pour '+menu+'. Rien ne s’ajoute au prix indiqué.'
    ];
    return {moment:active.id+':'+order.action+':'+order.minute,reward:'transaction',delta:0,
     lines:replies.map((text,i)=>({speakerId:i?other.id:active.id,listenerId:i?active.id:other.id,text}))};
   }
   const replies=grocery?(clerk?['Tu peux me passer les trois portions ensemble?','Oui. Garde les deux plus souples pour ce soir.']:['J’ai pris trois portions, je pourrai cuisiner demain.','Garde celle qui se défait pour une soupe.']):
    clerk?['Je prends '+menu+'. Le comptoir est libre de ce côté?','Oui. Prends ton reçu sur l’ardoise, je te laisse de la place.']:
    ['J’ai pris '+menu+'. La table au bout est libre?','Oui. Je décale mon plateau pour que tu puisses t’asseoir.'];
   return {moment:active.id+':'+order.action+':'+order.minute,reward:clerk?'transaction':'bond',lines:replies.map((text,i)=>({speakerId:i?other.id:active.id,listenerId:i?active.id:other.id,text})),delta:clerk?0:1};
  },
  publicReply(npc,text){
   const n=actors.get(npc)?.n;if(!n||typeof text!=='string')return null;
   const q=text.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
   const trade=expansion?.reply(npc,text);if(trade)return trade;
   if(!/(?:chantier|construis|construction|lot des|materiaux pour|maison que tu)/.test(q))return null;
   const lot=getPlot(npc);
   if(lot){
    const name=findPlot(lot.id).name;
    return lot.stage===0?'Je viens de réserver le '+name+'. J’attends le prochain créneau pour monter l’ossature.':lot.stage===1?'L’ossature est debout au '+name+'. Je garde une pièce de côté pour fermer le toit.':'La petite maison du '+name+' est finie. Je garde encore un peu de réserve pour les réparations.';
   }
   if(n.plan?.directorTag==='materials')return 'Je vais au dépôt de la Fabrique acheter une pièce. Je veux garder de quoi manger après ça.';
   if(BUILDERS.has(npc)&&n.plan?.directorTag==='build')return 'Je vais voir si le lot est encore libre. Je n’achète rien tant qu’il n’est pas confirmé.';
   return null;
  },
  snapshot:()=>({version:1,...(dining.size?{dining:[...dining].map(([place,t])=>({place,diners:[...t.diners].map(([id,row])=>[id,...row]),service:[...t.service].map(([id,row])=>[id,...row])}))}:{}),...(expansion?{expansion:expansion.snapshot()}:{}),stock:{...stock,parts:{...stock.parts},...(stock.wares?{wares:{...stock.wares}}:{})},people:Object.fromEntries([...people].map(([id,r])=>[id,{...r,done:{...r.done},...(r.logistics?{logistics:{...r.logistics,cargo:{...r.logistics.cargo,...(r.logistics.cargo.objects?{objects:[...r.logistics.cargo.objects]}:{})},journey:r.logistics.journey.map(j=>({...j}))}}:{})}])),plots:[...plots.values()].map(p=>({...p})),events:events.map(e=>({...e,...(e.receipt?{receipt:{...e.receipt}}:{})}))}),
 });
}
