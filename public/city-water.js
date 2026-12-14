// Credits and portions are symbolic game units. Treatment transfers stock;
// supplies do not regenerate from opening a menu or tapping a fixture.
export const CITY_WATER_CAP=96,CITY_RAW_CAP=240;
const CAP=CITY_WATER_CAP,RAW=CITY_RAW_CAP,GOAL=4;
const uses=Object.freeze({irrigation:2,gourde:1,cafe:1,lavabo:1,cantine:1,boulangerie:1});
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
export function validateCityWater(s,known=()=>true){
 return !!s&&['drinks,potable,raw,version','bottles,drinks,potable,raw,version'].includes(Object.keys(s).sort().join(','))&&s.version===1&&int(s.potable,0,CAP)&&int(s.raw,0,RAW)&&
 (!Object.hasOwn(s,'bottles')||Array.isArray(s.bottles)&&s.bottles.length<=50&&new Set(s.bottles.map(row=>row?.[0])).size===s.bottles.length&&s.bottles.every(row=>Array.isArray(row)&&row.length===2&&/^[a-z][a-z0-9_-]{0,39}$/.test(row[0])&&known(row[0])&&int(row[1],1,2)))&&
 Array.isArray(s.drinks)&&s.drinks.length<=51&&new Set(s.drinks.map(row=>row?.[0])).size===s.drinks.length&&
 s.drinks.every(row=>Array.isArray(row)&&row.length===3&&(row[0]==='player'||/^[a-z][a-z0-9_-]{0,39}$/.test(row[0])&&known(row[0]))&&
 int(row[1],0,70000)&&int(row[2],1,99));
}
export function createCityWater(saved,{residents=['iris','nami'],rainAt}={}){
 const start=validateCityWater(saved)?saved:{raw:64,potable:20,drinks:[]};
 let raw=start.raw,potable=start.potable,prev=null,busy=false;
 const roster=new Set(residents),bottles=new Map((start.bottles||[]).filter(([id])=>roster.has(id)));
 const drinks=new Map(start.drinks.map(([id,day,n])=>[id,{day,n}]));
 function advance(minute,active){
  if(!active||!int(minute,0,1e8)){prev=null;return false;}
  if(minute===prev)return false;
  const played=prev!==null&&minute===prev+1;
  prev=minute;
  if(!played||busy)return false;
  const before=raw+potable,ready=potable;
  // A played minute can treat at most one unit already in the cistern.
  if(raw>0&&potable<CAP){raw--;potable++;}
  // Moderate rain yields one unit; hard rain can yield two. No catch-up.
  const rain=typeof rainAt==='function'?rainAt(minute):0;
  if(Number.isFinite(rain)&&rain>=.24)raw=Math.min(RAW,raw+(rain>=.55?2:1));
  return before!==raw+potable||ready!==potable;
 }
 function draw(use,accept){
  if(!Object.hasOwn(uses,use)||busy||potable<uses[use]||typeof accept!=='function')return false;
  busy=true;
  try{if(accept()!==true)return false;potable-=uses[use];return true;}
  finally{busy=false;}
 }
 function recordDrink(id,minute){
  if(typeof id!=='string'||!/^[a-z][a-z0-9_-]{0,39}$/.test(id)||!int(minute,0,1e8)||!drinks.has(id)&&drinks.size>=51)return false;
  const day=Math.floor(minute/1440),old=drinks.get(id);
  if(old&&day<old.day)return false;
  drinks.set(id,{day,n:old?.day===day?Math.min(99,1+old.n):1});return true;
 }
 function hydration(id,minute){
  const row=drinks.get(id),day=Math.floor(minute/1440),drank=row?.day===day?row.n:0;
  return {drank,goal:GOAL,remaining:Math.max(0,GOAL-drank)};
 }
 function bottle(id){
  return roster.has(id)?{id:'gourde_reutilisable',name:'Gourde réutilisable',quantity:1,portions:bottles.get(id)||0,capacity:2}:null;
 }
 function fillBottle(id){
  const item=bottle(id);
  return !!item&&item.portions<item.capacity&&draw('gourde',()=>{bottles.set(id,item.portions+1);return true;});
 }
 function sipBottle(id,minute){
  const item=bottle(id);
  if(!item?.portions||!recordDrink(id,minute))return false;
  if(item.portions===1)bottles.delete(id);else bottles.set(id,item.portions-1);return true;
 }
 function drinkFromBottleOrTap(id,minute){
  const item=bottle(id);
  if(!item)return false;
  if(item.portions)return sipBottle(id,minute);
  // A dry/invalid attempt leaves both the bottle and city reserve alone.
  // The refill and sip for this visit count as one observable transaction.
  return draw('gourde',()=>recordDrink(id,minute));
 }
 return {draw,advance,recordDrink,hydration,bottle,fillBottle,sipBottle,drinkFromBottleOrTap,view:()=>({raw,potable}),snapshot:()=>({version:1,raw,potable,drinks:[...drinks].map(([id,{day,n}])=>[id,day,n]),...(bottles.size?{bottles:[...bottles]}:{})})};
}

// One resident can use each real drinking point, even with two visits planned.
// Being assigned a tap is not
// drinking, and a closed venue cannot consume water or satisfy anyone.
// Leave a buffer for cooking, café service and other residents.
const BOTTLE_RESERVE=24;
const REFUGE_LAST_METRES=12, DRY_TAP_GRACE=3;
const drinkSlots=[630,810,1020,1230];
const nightDrinkSlots=[150,...drinkSlots.slice(1)];
// Use the position last confirmed by the scene and the actual street approach,
// not the abstract venue markers used by the daily schedule.
export function nearestResidentWaterPoints(points,{position,insideVenue,approach,maxDistance=28}={}){
 const xy=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
 return points.map(place=>{
  const door=approach?.(place);
  const gap=xy(position)&&xy(door)?Math.hypot(position.x-door.x,position.z-door.z):Infinity;
  return {place,gap,inside:place===insideVenue};
 }).filter(v=>v.inside||v.gap<=maxDistance)
  .sort((a,b)=>Number(b.inside)-Number(a.inside)||a.gap-b.gap).map(v=>v.place);
}
// A late-shift resident can stay home for a quick drink once enough of
// this meal has actually been eaten. A plan or yesterday's receipt is not enough.
function enoughMealForWater(n,p){
 return p?.kind==='meal'&&typeof p.key==='string'&&p.key!==''&&
  n?.lastMealKey===p.key&&Number.isFinite(n.hunger)&&n.hunger<=45;
}
export function canWaterAfterHomeMeal(n,p){return p?.place==='home'&&enoughMealForWater(n,p);}

export function createResidentWaterRounds(network,{pilot=['iris','nami'],outletFor=()=> 'cafe',outletOpen=()=>true,stagger=()=>0,earlyHydration,portablePlace,workplaceFor,homeOutletFor,mealOutletFor,allowPublicWait=false,insideRefuge,onDrink}={}){
 const roster=new Set(pilot),earlyIds=new Set([...roster].filter(id=>earlyHydration?.(id)===true));
 const due=(id,minute,grace=0)=>(earlyIds.has(id)?nightDrinkSlots:drinkSlots).filter(at=>minute%1440>=at+grace).length;
 const retry=new Map(),rounds=new Map(),taps=new Map(),portableTimers=new Map();
 const available=id=>network.view().potable>0||(network.bottle(id)?.portions||0)>0;
 // Hold only a physically witnessed visit while the treatment tank can
 // recover. Never reserve a dry outlet for someone still on the way.
 const canWaitForTreatment=(round,at)=>round?.stationSeen===true&&network.view().raw>0&&at-(round.drySince??at)<DRY_TAP_GRACE;
 const offset=id=>{const n=stagger(id);return Number.isFinite(n)?Math.min(45,Math.max(0,n)):0;};
 function release(id,at){
  const round=rounds.get(id);if(!round)return;
  rounds.delete(id);if(taps.get(round.place)===id)taps.delete(round.place);retry.set(id,at+20);
 }
 function expired(round,m){
  if(m<round.until)return false;
  // The last metres inside can take longer than the street deadline.
  // Never extend someone who is still at the door, on a shift, or gone.
  return round.work||round.home||round.place!=='place'||m>=round.until+REFUGE_LAST_METRES||
   insideRefuge?.(round.id,round.key)!==true;
 }
 function plan(n,base,minute,open){
  if(!n||!roster.has(n.id)||!Number.isFinite(minute))return null;
  const at=Math.floor(minute),need=network.hydration(n.id,at).drank<due(n.id,at,offset(n.id));
  let round=rounds.get(n.id);
  const work=base.kind==='work',workplace=work&&need&&workplaceFor?.(n,base,at);
  const afterMeal=canWaterAfterHomeMeal(n,base);
  // The calendar can still say "visit the plaza" after the resident
  // has taken the household fallback. The kitchen still needs a real witness.
  const homeAfterPlaza=base.kind==='social'&&base.place==='place'&&typeof base.key==='string'&&
    !!n.plazaFallback&&base.key.replace(/\|visit$/,'')===n.plazaFallback&&n.plan?.place==='home'&&
    (n.plan.kind==='leisure'&&!!n.plan.homeTask||n.plan.stage==='pause-eau-maison'&&n.plan.waterDuty===true);
  const home=!work&&need&&(homeAfterPlaza||base.place==='home'&&(base.kind==='leisure'||afterMeal))&&homeOutletFor?.(n,base,at);
  const atCanteen=need&&base.place==='cantine'&&enoughMealForWater(n,base)&&mealOutletFor?.(n,base,at)==='cantine';
  const eligible=open&&need&&(available(n.id)||canWaitForTreatment(round,at))&&(!portablePlace||!network.bottle(n.id)?.portions)&&!n.held&&!n.busy&&n.toilet<86&&n.hunger<80&&n.energy>=22&&
    !base.meetingId&&!base.companionId&&!base.communityDuty&&(work?workplace===base.place:afterMeal?home==='home:'+n.id:atCanteen||['leisure','errand','social'].includes(base.kind));
  // A finished home meal or a witnessed return from the plaza can make
  // a public detour obsolete. Free its queue slot before using the kitchen.
  if(eligible&&(afterMeal||homeAfterPlaza)&&round&&!round.home&&home==='home:'+n.id&&outletOpen(home,at)===true){
   release(n.id,at);retry.delete(n.id);round=null;
  }
  if(!eligible||round&&(outletOpen(round.place,at)!==true||round.work!==work||work&&round.baseKey!==base.key||round.home&&home!==round.place||round.withMeal&&(!atCanteen||round.baseKey!==base.key)||expired(round,at))){
   release(n.id,at);return null;
  }
  if(!round){
   if((retry.get(n.id)??0)>at)return null;
   const proposed=work?workplace:home||(atCanteen?'cantine':outletFor(n,at)),candidates=Array.isArray(proposed)?proposed:[proposed];
   const place=candidates.find(v=>{
    if(typeof v!=='string'||!v||outletOpen(v,at)!==true)return false;
    const visits=[...rounds.values()].filter(r=>r.place===v);
    const cap=allowPublicWait&&!v.startsWith('home:')?2:1;
    return visits.length<cap&&(!work||!visits.some(r=>r.work));
   });
   if(!place)return null;
   round={id:n.id,place,key:'eau:'+n.id+':'+at,until:at+(work?20:35),seconds:0,work,home:home===place,withMeal:atCanteen,baseKey:base.key};
   rounds.set(n.id,round);
  }
  return {kind:work?'work':'errand',place:round.home?'home':round.place,day:base.day,stage:work?'pause-eau-travail':round.home?'pause-eau-maison':'boire',label:work?'Prend une pause d’eau pendant son quart':round.home?'Va boire au robinet de sa cuisine':'Va boire au point d’eau',
   ...(work?{advancesCraft:false}:{}),
   key:round.key,waterDuty:true,serviceInterior:true,outdoor:false,exerciseBaseKey:base.key};
 }
 function advance(minute,elapsed,{active,assigned,at}={}){
  if(!active||!Number.isFinite(minute)||!Number.isFinite(elapsed)||elapsed<=0){portableTimers.clear();taps.clear();for(const round of rounds.values()){round.seconds=0;round.stationSeen=false;}return false;}
  const m=Math.floor(minute),served=new Set();let drank=false;
  for(const round of [...rounds.values()]){
   const {id,place,key}=round;
   // A higher-priority director can replace the plan without calling the
   // water planner again. Clear the abandoned reservation, not a traveller's.
   if(assigned&&assigned(id,key)!==true||outletOpen(place,m)!==true||expired(round,m)){
    release(id,m);continue;
   }
   const wasAtTap=round.stationSeen===true;
   round.stationSeen=at?.(id,key,place)===true;
   if(!available(id)){
    round.seconds=0;if(taps.get(place)===id)taps.delete(place);
    if(!wasAtTap||!canWaitForTreatment(round,m))release(id,m);
    else round.drySince??=m;
    continue;
   }
   round.drySince=null;
   if(!round.stationSeen){
    round.seconds=0;if(taps.get(place)===id)taps.delete(place);continue;
   }
   if(served.has(place)||(taps.has(place)&&taps.get(place)!==id))continue;
   taps.set(place,id);
   round.seconds+=Math.min(elapsed,.25);if(round.seconds<1.5)continue;
   release(id,m);
   const fromBottle=(network.bottle(id)?.portions||0)>0;
   if(!network.drinkFromBottleOrTap(id,m))continue;
   if(!fromBottle&&portablePlace&&network.view().potable>BOTTLE_RESERVE)network.fillBottle(id);
   served.add(place);drank=true;onDrink?.(id,m,place,fromBottle);
  }
  if(portablePlace)for(const id of roster){
   if(rounds.has(id)||!network.bottle(id)?.portions||(retry.get(id)??0)>m||
      network.hydration(id,m).drank>=due(id,m,offset(id))){
    portableTimers.delete(id);continue;
   }
   const place=portablePlace(id);
   if(!place){portableTimers.delete(id);continue;}
   const last=portableTimers.get(id);
   const seconds=(last?.place===place?last.seconds:0)+Math.min(elapsed,.25);
   if(seconds<1.5){portableTimers.set(id,{place,seconds});continue;}
   portableTimers.delete(id);retry.set(id,m+20);
   if(network.sipBottle(id,m)){drank=true;onDrink?.(id,m,place,true,true);}
  }
  return drank;
 }
 function pace(id,minute){
  if(!roster.has(id))return 1;
  const short=due(id,minute,35+offset(id))-network.hydration(id,minute).drank;
  return short>1?.90:short===1?.96:1;
 }
 return {plan,advance,pace};
}
