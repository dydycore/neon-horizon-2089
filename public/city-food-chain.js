// One generated fruit is a finite ingredient, not a fresh credit or item
// award. A transferred fruit becomes a tasting portion only after staffed
// reception, preparation and a real paid meal at the Cantine.
const maximum=9, capacity=3, travelMinutes=25, prepMinutes=8;
export const GARDEN_MEAL_ID='repas_jardin',MARKET_MEAL_ID='repas_marche',BERRY_MEAL_ID='repas_azur';
const minuteOk=n=>Number.isInteger(n)&&n>=0&&n<=1e8;
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===k;
const fruitId=x=>typeof x==='string'&&/^(?:banane:(?:0|[1-9][0-9]{0,8}):[012]|(?:fruit-toit|baie-toit):(?:0|[1-9][0-9]{0,8}):[1-3]|banane-(?:epicerie|region):[0-9]{1,9}:[0-9]{1,9}:[1-5])$/.test(x);
const berry=id=>id.startsWith('baie-toit:');
const roofFruit=id=>id.startsWith('fruit-toit:')||berry(id);
const sourceOf=id=>berry(id)?'baie':roofFruit(id)?'toit':id.startsWith('banane-region:')?'region':id.startsWith('banane-epicerie:')?'epicerie':'jardin';
const servedIngredient=Object.freeze({
 jardin:'une banane du Jardin',
 epicerie:'une banane de l’épicerie',
 region:'une banane de la région, livrée par le grossiste',
 toit:'un fruit du toit',
 baie:'une baie azur du toit',
});
export function cantineServedIngredient(id){
 return fruitId(id)?servedIngredient[sourceOf(id)]:null;
}
const techniques=Object.freeze({saisi:{minutes:9,label:'Bol de céréales et fruit saisi'},mijote:{minutes:10,label:'Bol de céréales et fruit mijoté'}});
const validTechnique=(id,technique)=>!berry(id)&&technique===(roofFruit(id)?'mijote':'saisi');
export function cantineMealId(id){
 return fruitId(id)?berry(id)?BERRY_MEAL_ID:['region','epicerie'].includes(sourceOf(id))?MARKET_MEAL_ID:GARDEN_MEAL_ID:null;
}
const duration=lot=>Object.hasOwn(lot,'idea')?techniques[lot.idea.technique].minutes:prepMinutes;
const copyLot=lot=>({...lot,...(lot.idea?{idea:{...lot.idea}}:{})});
// The cook starts from the ingredient already received, not a list of
// special dishes ordered by the player. An untrained cook keeps the base.
export function suggestCantineTechnique({source,skill}={}){
 return skill>=2?source==='toit'?'mijote':['jardin','region','epicerie'].includes(source)?'saisi':null:null;
}
export function validateCityFoodChain(save,known){
 if(!exact(save,'lots,version')||![1,2,3].includes(save.version)||!Array.isArray(save.lots)||save.lots.length>maximum)return false;
 const ids=new Set();
 let live=0,cold=0;
 for(const x of save.lots){
  const hasIdea=save.version===3&&!!x&&Object.hasOwn(x,'idea');
  const hasStock=save.version===3&&!!x&&Object.hasOwn(x,'stockedAt');
  const hasLocker=save.version===3&&!!x&&Object.hasOwn(x,'lockerAt');
  const fields=save.version===1?'buyerId,clerkId,dispatchedAt,grower,id,preparedAt,preparedBy,receivedAt,receivedBy,servedAt':
   save.version===2?'buyerId,clerkId,dispatchedAt,grower,id,left,preparedAt,preparedBy,receivedAt,receivedBy,servedAt':
   'buyerId,carrier,clerkId,dispatchedAt,grower,id,'+(hasIdea?'idea,':'')+'left,'+(hasLocker?'lockerAt,':'')+'moved,preparedAt,preparedBy,receivedAt,receivedBy,servedAt'+(hasStock?',stockedAt':'');
  if(!exact(x,fields)||!fruitId(x.id)||ids.has(x.id)||(roofFruit(x.id)?x.grower!=='player':!known(x.grower))||!minuteOk(x.dispatchedAt)||
     Number(x.id.split(':')[1])>x.dispatchedAt)return false;
  if(roofFruit(x.id)&&(save.version!==3||x.carrier!==null||x.receivedAt!==x.dispatchedAt||
   Number(x.id.split(':')[1])!==x.dispatchedAt))return false;
  if(hasLocker&&(!['region','epicerie'].includes(sourceOf(x.id))||!x.carrier||x.moved!==true||
    !minuteOk(x.lockerAt)||x.lockerAt<=x.dispatchedAt||x.receivedAt!==null&&x.receivedAt<=x.lockerAt))return false;
  if(hasLocker&&x.receivedAt===null&&++cold>1)return false;
  if(hasIdea&&(!exact(x.idea,'by,technique')||!known(x.idea.by)||!validTechnique(x.id,x.idea.technique)||x.receivedAt===null))return false;
  ids.add(x.id);
  if(save.version===3&&(typeof x.moved!=='boolean'||(x.carrier===null?x.moved:!known(x.carrier)||x.receivedAt!==null&&!x.moved)))return false;
  if(save.version>=2&&(!minuteOk(x.left)||x.left>(x.receivedAt===null?travelMinutes:x.preparedAt===null?duration(x):0)))return false;
  if(x.receivedAt===null){if(x.receivedBy!==null||x.preparedAt!==null||x.preparedBy!==null||x.servedAt!==null||x.buyerId!==null||x.clerkId!==null)return false;}
  else if(!minuteOk(x.receivedAt)||x.receivedAt<x.dispatchedAt+(roofFruit(x.id)?0:save.version===3&&x.carrier?1:travelMinutes)||!known(x.receivedBy))return false;
  if(x.preparedAt===null){if(x.preparedBy!==null||x.servedAt!==null||x.buyerId!==null||x.clerkId!==null)return false;}
  else if(x.receivedAt===null||!minuteOk(x.preparedAt)||x.preparedAt<x.receivedAt+duration(x)||!known(x.preparedBy))return false;
  if(hasStock&&(!minuteOk(x.stockedAt)||x.preparedAt===null||x.stockedAt<=x.preparedAt||x.servedAt!==null&&x.servedAt<x.stockedAt))return false;
  if(x.servedAt===null){live++;if(x.buyerId!==null||x.clerkId!==null)return false;}
  else if(x.preparedAt===null||!minuteOk(x.servedAt)||x.servedAt<x.preparedAt||(!known(x.buyerId)&&!(save.version>=2&&x.buyerId==='player'))||!(known(x.clerkId)||hasStock&&x.clerkId==='echo')||x.buyerId===x.clerkId)return false;
 }
 return live<=capacity;
}
// Keep an already assigned collector only if the same job is still safe.
export function pickKitchenCourier({preferred='miko',relays=[],assigned,eligible,busy}={}){
 const candidates=[...new Set([preferred,...relays])];
 const available=id=>eligible?.(id)===true&&busy?.(id)!==true;
 if(candidates.includes(assigned)&&available(assigned))return assigned;
 return candidates.find(available)??null;
}
// The base crate and a single market unit stay separate, even if the same
// courier walks both to the Cantine. Only allow a short on-route detour.
export function marketBundleAvailable({minute,staples,plan,walkMetres,continuing=false}={}){
 const time=minute%1440;
 return minuteOk(minute)&&time>=720&&time<(continuing?820:775)&&staples?.source==='gare'&&staples.quantity>0&&
  !plan?.meetingId&&['errand','social','leisure'].includes(plan?.kind)&&
  Number.isFinite(walkMetres)&&walkMetres>=0&&walkMetres<=19;
}
// A free resident already inside can notice a prepared bowl. This is
// only a plan; service and payment still use the original staffed checkout.
export function cantineWalkInPlan({resident,base,minute,menu,inCantine,staffed,freeNext,finishedWater=false}={}){
 if(!resident||!base||!minuteOk(minute)||!menu?.id||menu.ready<1||inCantine!==true||staffed!==true||freeNext!==true||
    !['errand','social','leisure'].includes(base.kind)||base.meetingId||base.companionId||base.communityDuty||
    resident.held||resident.busy||resident.credits<12||resident.hunger<50||resident.energy<20||resident.toilet>=86||
    resident.plan?.foodDuty||resident.plan?.waterDuty&&!finishedWater||
    resident.plan?.kind==='work'||resident.plan?.meetingId)return null;
 return {kind:'meal',place:'cantine',day:base.day,stage:'cantine-walkin',
  key:base.key+'|cantine-walkin:'+menu.id,serviceInterior:true,outdoor:false,
  label:'Prend un bol prêt au comptoir de la Cantine.'};
}
export function createCityFoodChain({saved,known=()=>false,harvests,withdraw,canDispatch,findClerk,onEvent,operations,terminalOpen}={}){
 const lots=validateCityFoodChain(saved,known)?saved.lots.map(x=>({...copyLot(x),left:saved.version>=2?x.left:x.receivedAt===null?travelMinutes:x.preparedAt===null?prepMinutes:0})):[];
 let revision=0,last=null,settling=false,collection=null,prep=null,shortage=null,waitingPickup=null,cooking=null;
 if(operations)for(const lot of lots){lot.carrier??=null;lot.moved??=false;}
 const withTerminal=!!operations&&typeof terminalOpen==='function';
 let drop=null;
 const foodTasks=()=>[drop,collection,prep].filter(Boolean);
 const saleable=(x,at)=>x.servedAt===null&&x.preparedAt!==null&&x.preparedAt<=at&&
  (!withTerminal||x.stockedAt!=null&&x.stockedAt<=at);
 const carried=x=>!!x.carrier&&x.receivedAt===null&&x.lockerAt==null;
 const inColdLocker=x=>x.lockerAt!=null&&x.receivedAt===null;
 const carrying=id=>lots.some(x=>x.carrier===id&&carried(x));
 function depositCold({carrier,minute,atLocker=false}={}){
  if(!operations||settling||atLocker!==true||!known(carrier)||!minuteOk(minute)||lots.some(inColdLocker))return null;
  const lot=lots.find(x=>x.carrier===carrier&&carried(x)&&x.moved&&minute>x.dispatchedAt&&['region','epicerie'].includes(sourceOf(x.id)));
  if(!lot)return null;
  lot.lockerAt=minute;emit('deposit',lot,minute);return lot.id;
 }
 // The Garden's take operation consumes the first unclaimed unit. Do not
 // announce a later fruit when an earlier unit cannot be taken.
 function firstGardenFruit(at){
  const unit=harvests?.()?.find(x=>x?.recipe==='banane');
  if(!unit||!fruitId(unit.id)||!unit.id.startsWith('banane:')||!known(unit.actor)||
    !minuteOk(unit.created)||unit.created>at||Number(unit.id.split(':')[1])>unit.created||
    lots.some(l=>l.id===unit.id))return null;
  return unit;
 }
 function duty(id){
  const cargo=lots.find(x=>x.carrier===id&&carried(x));
  return cargo?{id:cargo.id,task:'deliver',place:'cantine'}:foodTasks().find(x=>x.actor===id)||null;
 }
 function physicalStep(at,played){
  let changed=false,intake=false;waitingPickup=null;
  const cold=lots.find(inColdLocker);
  if(played&&cold&&at>cold.lockerAt){
   const clerk=operations.coldReceiver?.(at,cold.carrier);
   if(known(clerk)&&clerk!==cold.carrier){
    cold.receivedAt=at;cold.receivedBy=clerk;cold.left=prepMinutes;emit('receive',cold,at);changed=true;
   }
  }
  const cargo=lots.find(carried);
  if(cargo){
   if(!cargo.moved&&operations.moved?.(cargo.carrier)===true){cargo.moved=true;revision++;changed=true;}
   const clerk=findClerk?.();
   const present=cargo.moved&&at>cargo.dispatchedAt&&operations.at?.(cargo.carrier,'deliver')===true;
   intake=present&&(!known(clerk)||clerk===cargo.carrier);
   if(played&&present&&!intake){
    cargo.receivedAt=at;cargo.receivedBy=clerk;cargo.left=prepMinutes;emit('receive',cargo,at);changed=true;
   }
  }
  if(withTerminal){
   const bowl=lots.find(x=>x.preparedAt!==null&&x.preparedAt<at&&x.stockedAt==null&&x.servedAt===null);
   const worker=bowl&&operations.pickStocker?.(at,bowl.preparedBy);
   if(played&&known(worker)&&drop?.id===bowl.id&&drop.actor===worker&&operations.at?.(worker,'stock-bowl')===true){
    bowl.stockedAt=at;emit('stock-bowl',bowl,at,worker);changed=true;drop=null;
   }else drop=known(worker)?{actor:worker,task:'stock-bowl',place:'cantine',id:bowl.id}:null;
  }
  const waiting=lots.find(x=>x.receivedAt!==null&&x.receivedAt<at&&x.preparedAt===null);
  const cook=operations.pickCook?.(at,cargo?.carrier),hasBase=operations.hasStaple?.()===true;
  const hasWater=operations.hasWater?.()??true;
  const task=waiting&&hasBase&&hasWater?'cook':!hasBase||waiting&&!hasWater?'stock':'wash';
  // Cooking a received portion takes priority. A housekeeping round can
  // wait when it would leave an otherwise staffed reception unserved.
  const next=known(cook)&&cook!==drop?.actor&&(task==='cook'||!operations.canLeaveCounter||operations.canLeaveCounter(cook,at)===true)?
   {actor:cook,task,place:'cantine',id:waiting?.id??'cantine'}:null;
  // This evidence powers the status display and the actual preparation.
  // Time at the plate, not an assignment or a busy pose, advances the recipe.
  const atPlate=!!waiting&&next?.task==='cook'&&prep?.actor===cook&&prep?.task==='cook'&&prep?.id===waiting.id&&operations.at?.(cook,'cook')===true;
  if(played&&atPlate){
   // Keep base meals available, and never change a technique once cooking began.
   const yesterday=at-1440;
   const classicReady=lots.some(x=>!x.idea&&x.servedAt===null&&x.preparedAt!==null&&x.preparedAt<=at);
   const classicServed=lots.some(x=>!x.idea&&x.servedAt!==null&&x.servedAt>=yesterday&&x.servedAt<=at);
   const recentIdea=lots.some(x=>x.idea&&(x.servedAt===null||x.servedAt>=yesterday&&x.servedAt<=at));
   // An ordinary portion must be ready or have really sold recently. In the
   // second case, keep physical water and staples for another standard bowl.
   if(!waiting.idea&&waiting.left===prepMinutes&&operations.withWater&&!recentIdea&&
      (classicReady||classicServed&&operations.recipeReserve?.()===true)){
    const technique=operations.proposeRecipe?.({actor:cook,source:sourceOf(waiting.id),minute:at});
    if(validTechnique(waiting.id,technique)){
     waiting.idea={technique,by:cook};waiting.left=duration(waiting);
     revision++;changed=true;
    }
   }
   waiting.left=Math.max(0,waiting.left-1);
   const finish=()=>operations.takeStaple?.()===true;
   if(waiting.left===0&&at>=waiting.receivedAt+duration(waiting)&&(operations.withWater?operations.withWater(finish):finish())===true){
    waiting.preparedAt=at;waiting.preparedBy=cook;emit('prepare',waiting,at);changed=true;
   }
  }
  prep=next?.task==='cook'&&waiting?.preparedAt!==null?null:next;
  cooking=waiting?.preparedAt===null&&prep?.task==='cook'
   ?{actor:prep.actor,remaining:waiting.left,atPlate}:null;
  shortage=waiting&&!hasBase?'staple':waiting&&!hasWater?'water':intake?'intake':waiting&&!known(cook)?'cook':null;
  const legacy=lots.find(x=>x.receivedAt===null&&!x.carrier);
  if(cargo||lots.some(inColdLocker)||!legacy&&lots.filter(x=>x.servedAt===null).length>=capacity){collection=null;return changed;}
  const fruit=firstGardenFruit(at);
  const source=legacy||fruit?'jardin':'epicerie';
  const alternate=source==='epicerie'?operations.market?.(at):null;
  if(!legacy&&!fruit&&!alternate){collection=null;shortage??='produce';return changed;}
  // Only a picked lot has custody. Recheck the unpicked assignment so an absent worker cannot block all collection.
  const courier=operations.pickCourier?.(at,cook,source,collection?.place===source?collection.actor:null);
  if(!known(courier)||courier===cook){waitingPickup={id:(legacy||fruit||alternate).id,source,status:'waiting',carrier:null};collection=null;shortage??='courier';return changed;}
  const previous=collection;
  collection={actor:courier,task:'collect',place:source,id:(legacy||fruit||alternate).id};
  if(!played||previous?.actor!==courier||previous?.id!==collection.id||operations.at?.(courier,'collect',source)!==true)return changed;
  const unit=legacy||fruit||operations.takeMarket?.(alternate,courier,at);
  if(!unit||!fruitId(unit.id)||roofFruit(unit.id)||!known(unit.actor??unit.grower)||!legacy&&lots.some(x=>x.id===unit.id))return changed;
  if(fruit&&withdraw?.(1,fruit.id)!==true)return changed;
  if(legacy){legacy.carrier=courier;legacy.moved=false;}
  else{
   if(lots.length>=maximum)lots.splice(lots.findIndex(x=>x.servedAt!==null),1);
   const lot={id:unit.id,grower:unit.actor,dispatchedAt:at,left:0,carrier:courier,moved:false,receivedAt:null,receivedBy:null,preparedAt:null,preparedBy:null,servedAt:null,buyerId:null,clerkId:null};
   lots.push(lot);emit('dispatch',lot,at);
  }
  collection=null;return true;
 }
 // Same pickup, same carrier, second independently tracked ingredient.
 // The caller has already proved the depot station and the trolley clearance.
 function loadTrolleyFruit({carrier,minute,atDepot,sameCrate}={}){
  if(!operations||settling||atDepot!==true||sameCrate!==true||!known(carrier)||!minuteOk(minute)||
   lots.some(l=>l.receivedAt===null)||
   lots.filter(l=>l.servedAt===null).length>=capacity)return null;
  const fruit=firstGardenFruit(minute);if(!fruit)return null;
  settling=true;
  try{
   if(withdraw?.(1,fruit.id)!==true)return null;
   if(lots.length>=maximum)lots.splice(lots.findIndex(l=>l.servedAt!==null),1);
   const lot={id:fruit.id,grower:fruit.actor,dispatchedAt:minute,left:0,carrier,moved:false,receivedAt:null,receivedBy:null,preparedAt:null,preparedBy:null,servedAt:null,buyerId:null,clerkId:null};
   lots.push(lot);if(collection?.actor===carrier)collection=null;emit('dispatch',lot,minute);
   return lot.id;
  }finally{settling=false;}
 }
 function emit(kind,lot,minute,actor){revision++;onEvent?.({kind,minute,place:kind==='dispatch'?(sourceOf(lot.id)==='jardin'?'jardin':'epicerie'):'cantine',...copyLot(lot),...(actor?{actor}:{})});}
 function advance({minute,paused=false}={}){
  if(settling)return false;
  if(paused){last=null;if(cooking)cooking={...cooking,atPlate:false};return false;}
  const at=Math.floor(minute);
  if(!minuteOk(at)||last!==null&&at<=last)return false;
  const played=last!==null&&at===last+1;
  last=at;
  if(operations)return physicalStep(at,played);
  let changed=false;
  const clerk=findClerk?.();
  if(played)for(const x of lots)if(x.receivedAt===null&&at>x.dispatchedAt&&x.left>0)x.left--;
  if(played&&known(clerk)){
   // At most one receipt and one preparation per game minute.
   const toPrep=lots.find(x=>x.receivedAt!==null&&x.preparedAt===null&&at>x.receivedAt);
   if(toPrep){
    toPrep.left=Math.max(0,toPrep.left-1);
    if(toPrep.left===0&&at>=toPrep.receivedAt+prepMinutes){toPrep.preparedAt=at;toPrep.preparedBy=clerk;emit('prepare',toPrep,at);changed=true;}
   }
   const arriving=lots.find(x=>x.receivedAt===null&&x.left===0&&at>=x.dispatchedAt+travelMinutes);
   if(arriving){arriving.receivedAt=at;arriving.receivedBy=clerk;arriving.left=prepMinutes;emit('receive',arriving,at);changed=true;}
  }
  if(lots.filter(x=>x.servedAt===null).length>=capacity)return changed;
  // takeProduce is FIFO. Never select a later fruit while an earlier one
  // would be the unit actually removed from the Garden's inventory.
  const first=firstGardenFruit(at);
  if(!first||canDispatch?.(first.actor)!==true||withdraw?.(1,first.id)!==true)return changed;
  if(lots.length>=maximum)lots.splice(lots.findIndex(x=>x.servedAt!==null),1);
  const lot={id:first.id,grower:first.actor,dispatchedAt:at,left:travelMinutes,receivedAt:null,receivedBy:null,preparedAt:null,preparedBy:null,servedAt:null,buyerId:null,clerkId:null};
  lots.push(lot);emit('dispatch',lot,at);return true;
 }
 function receiveRoofFruit({minute:at,clerkId,atCounter,take,ingredient='fruit_toit'}={}){
  if(!operations||settling||!minuteOk(at)||last!==null&&at<last||atCounter!==true||!known(clerkId)||
   findClerk?.(clerkId)!==clerkId||typeof take!=='function'||lots.filter(x=>x.servedAt===null).length>=capacity)return null;
  const prefix=ingredient==='baie_azur'?'baie-toit':ingredient==='fruit_toit'?'fruit-toit':null;
  if(!prefix)return null;
  const id=[1,2,3].map(n=>prefix+':'+at+':'+n).find(id=>!lots.some(x=>x.id===id));
  if(!id)return null;
  settling=true;
  try{
   if(take()!==true)return null;
   if(lots.length>=maximum)lots.splice(lots.findIndex(x=>x.servedAt!==null),1);
   const unit={id,grower:'player',dispatchedAt:at,left:prepMinutes,carrier:null,moved:false,receivedAt:at,receivedBy:clerkId,
    preparedAt:null,preparedBy:null,servedAt:null,buyerId:null,clerkId:null};
   lots.push(unit);emit('receive',unit,at);return {...unit};
  }finally{settling=false;}
 }
 function menu(minute){
  const at=Math.floor(minute);
  const ready=minuteOk(at)?lots.filter(x=>saleable(x,at)):[], unserved=lots.filter(x=>x.servedAt===null);
  const idea=ready[0]?.idea;
  const portions=ready.map(lot=>({id:lot.id,grower:lot.grower,source:sourceOf(lot.id),mealId:cantineMealId(lot.id),
   ...(lot.idea?{recipe:{name:techniques[lot.idea.technique].label,by:lot.idea.by}}:{})}));
  return {id:ready[0]?.id??null,grower:ready[0]?.grower??null,source:ready[0]?sourceOf(ready[0].id):null,shortage,ready:ready.length,portions,
   ...(ready[0]&&berry(ready[0].id)?{mealId:BERRY_MEAL_ID}:{}),
   ...(idea?{recipe:{name:techniques[idea.technique].label,by:idea.by}}:{}),
   ...(cooking?{cooking:{...cooking}}:{}),
   ...(withTerminal?{awaitingDeposit:unserved.some(x=>x.preparedAt!==null&&x.preparedAt<=at&&(x.stockedAt==null||x.stockedAt>at))}:{}),
   pending:unserved.some(x=>x.receivedAt===null),preparing:unserved.some(x=>x.receivedAt!==null&&x.preparedAt===null)};
 }
 function serve(lot,at,clerkId,buyerId){
  lot.servedAt=at;lot.buyerId=buyerId;lot.clerkId=clerkId;emit('serve',lot,at);
  return copyLot(lot);
 }
 function purchase({id,minute,clerkId,settle}={}){
  const at=Math.floor(minute);
  if(settling||!fruitId(id)||!minuteOk(at)||!(withTerminal?clerkId==='echo'&&terminalOpen(at)===true:known(clerkId)&&findClerk?.(clerkId)===clerkId)||typeof settle!=='function')return null;
  const lot=lots.find(x=>x.id===id&&saleable(x,at));
  if(!lot)return null;
  settling=true;
  try{return settle()===true?serve(lot,at,clerkId,'player'):null;}
  finally{settling=false;}
 }
 function paidMeal({minute,place,clerkId,buyerId,settle}={}){
  if(settling||place!=='cantine'||!Number.isFinite(minute)||!(withTerminal?clerkId==='echo':known(clerkId))||!known(buyerId)||buyerId===clerkId)return null;
  const at=Math.floor(minute);
  // Even an accidental second event for the same meal cannot consume a
  // second portion. Resident meal action is already idempotent by plan key.
  if(!minuteOk(at)||lots.some(x=>x.buyerId===buyerId&&x.servedAt===at))return null;
  const lot=lots.find(x=>saleable(x,at));
  if(!lot)return null;
  if(settle===undefined&&!withTerminal)return serve(lot,at,clerkId,buyerId);
  if(typeof settle!=='function'||!(withTerminal?terminalOpen(at)===true:findClerk?.(clerkId)===clerkId))return null;
  settling=true;
  try{return settle()===true?serve(lot,at,clerkId,buyerId):null;}
  finally{settling=false;}
 }
 function transport(){
  const cold=lots.find(inColdLocker),cargo=lots.find(carried);
  if(cold)return {id:cold.id,source:sourceOf(cold.id),carrier:null,status:'locker',detail:'Fruit en compartiment réfrigéré, en attente du guichet.'};
  return cargo?{id:cargo.id,source:sourceOf(cargo.id),carrier:cargo.carrier,status:'carrying'}:
   collection?{id:collection.id,source:sourceOf(collection.id),carrier:collection.actor,status:'assigned'}:waitingPickup?{...waitingPickup}:null;
 }
 return Object.freeze({advance,paidMeal,menu,purchase,duty,carrying,transport,depositCold,receiveRoofFruit,loadTrolleyFruit,get revision(){return revision;},
  status:()=>lots.map(copyLot),
  snapshot:()=>({version:operations?3:2,lots:lots.map(copyLot)})});
}
