// Credits and portions are symbolic game units. Treatment transfers stock;
// supplies do not regenerate from opening a menu or tapping a fixture.
export const CITY_WATER_CAP=96,CITY_RAW_CAP=240;
const CAP=CITY_WATER_CAP,RAW=CITY_RAW_CAP,GOAL=4;
const uses=Object.freeze({irrigation:2,gourde:1,cafe:1,lavabo:1,cantine:1});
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

// Begin with two residents while the district has a limited set of drinking
// points and finite stocks. Do not displace meals, work, rest or appointments.
const drinkSlots=[630,810,1020,1230];
const due=(minute,grace=0)=>drinkSlots.filter(at=>minute%1440>=at+grace).length;
export function createResidentWaterRounds(network,{pilot=['iris','nami'],outletFor=()=> 'cafe',onDrink}={}){
 const roster=new Set(pilot),retry=new Map();
 let round=null;
 const available=id=>network.view().potable>0||(network.bottle(id)?.portions||0)>0;
 function plan(n,base,minute,open){
  if(!n||!roster.has(n.id)||round&&round.id!==n.id)return null;
  const at=Math.floor(minute),need=network.hydration(n.id,at).drank<due(at),place=round?.place||outletFor(n,at);
  const eligible=open&&place&&need&&available(n.id)&&!n.held&&!n.busy&&n.toilet<86&&n.hunger<80&&n.energy>=22&&
    !base.meetingId&&!base.companionId&&!base.communityDuty&&['leisure','errand','social'].includes(base.kind);
  if(!eligible||round&&at>=round.until){
   if(round){round=null;retry.set(n.id,at+20);}
   return null;
  }
  if(!round){
   if((retry.get(n.id)??0)>at)return null;
   round={id:n.id,place,key:'eau:'+n.id+':'+at,until:at+35,seconds:0};
  }
  return {kind:'errand',place,day:base.day,stage:'boire',label:'Va boire au point d’eau',
   key:round.key,waterDuty:true,serviceInterior:true,outdoor:false,exerciseBaseKey:base.key};
 }
 function advance(minute,elapsed,{active,at}={}){
  if(!active||!round||!Number.isFinite(elapsed)||elapsed<=0)return false;
  if(Math.floor(minute)>=round.until||!available(round.id)){retry.set(round.id,Math.floor(minute)+20);round=null;return false;}
  if(!at?.(round.id,round.key,round.place)){round.seconds=0;return false;}
  round.seconds+=Math.min(elapsed,.25);
  if(round.seconds<1.5)return false;
  const {id,place}=round,m=Math.floor(minute);round=null;retry.set(id,m+20);
  const fromBottle=(network.bottle(id)?.portions||0)>0;
  if(!network.drinkFromBottleOrTap(id,m))return false;
  onDrink?.(id,m,place,fromBottle);return true;
 }
 function pace(id,minute){
  if(!roster.has(id))return 1;
  const short=due(minute,35)-network.hydration(id,minute).drank;
  return short>1?.90:short===1?.96:1;
 }
 return {plan,advance,pace};
}
