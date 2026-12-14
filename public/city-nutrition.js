import {SURVIVAL_PRODUCTS} from './survival.js';
// A fictional game variable. It is not a nutritional model of real people, a
// reading of a real person's body, or a source of health/movement penalties.
export const CITY_NUTRITION_LIMITS=Object.freeze({version:1,windowMinutes:360,maxChangeKg:4.2,maxWindowStepKg:.18,mealRefs:12,playerRefs:96,maxResidents:64});
const PLAYER='player', WINDOW=CITY_NUTRITION_LIMITS.windowMinutes, MINUTES_PER_DAY=1440;
const CAP=3.2, BAND=.095, STREAK=2, MAX_STREAK=6, MAX_MINUTE=1e8;
const EXPENDITURE=Object.freeze({rest:1.62,idle:2.08,walk:3.12,run:4.12,work:2.74});
// Any consumable that restores hunger contributes to the simulated balance.
// Keep authored rates for existing meals, plus the separate counter/refuge actions.
const PORTIONS=Object.freeze({...Object.fromEntries(SURVIVAL_PRODUCTS.filter(p=>p.effects.food>0)
 .map(p=>[p.id,Math.round(p.effects.food*13.5)/1000])),pain:.34,fruits:.29,soupe:.68,repas:1.02,repas_jardin:1.02,repas_marche:1.02,repas_azur:1.02,aid:.57,ferment:.24,eau:0});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const nFinite=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
const round1=x=>Math.round(x*10)/10||0;
const validId=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9_-]{0,63}$/.test(id)&&!['prototype','constructor',PLAYER].includes(id);
const hash=s=>{let a=2166136261,b=1566083941;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^(c+i),3335557771);}return (a>>>0).toString(36)+(b>>>0).toString(36);};
function castOf(residents){
 const actors=residents instanceof Set?[...residents]:Array.isArray(residents)?residents:[];
 const cast=new Map();
 for(const actor of actors){
  const id=typeof actor==='string'?actor:actor?.id;
  if(validId(id)&&!cast.has(id))cast.set(id,actor);
  if(cast.size>=CITY_NUTRITION_LIMITS.maxResidents)break;
 }
 return cast;
}
const blank=()=>({minutes:0,balance:0,streak:0,deltaKg:0,refs:[]});
const fields=new Set(['minutes','balance','streak','deltaKg','refs']);
function readRecord(row,maxRefs){
 if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).some(k=>!fields.has(k))||
  !nFinite(row.minutes,0,WINDOW)||row.minutes>=WINDOW||!nFinite(row.balance,-CAP,CAP)||
  !Number.isInteger(row.streak)||Math.abs(row.streak)>MAX_STREAK||
  !nFinite(row.deltaKg,-CITY_NUTRITION_LIMITS.maxChangeKg,CITY_NUTRITION_LIMITS.maxChangeKg)||
  !Array.isArray(row.refs)||row.refs.length>maxRefs||new Set(row.refs).size!==row.refs.length||
  !row.refs.every(ref=>typeof ref==='string'&&/^[a-z0-9]{2,14}$/.test(ref)))return null;
 return {minutes:row.minutes,balance:row.balance,streak:row.streak,deltaKg:row.deltaKg,refs:[...row.refs]};
}
function rootRecord(saved){
 return !!saved&&typeof saved==='object'&&!Array.isArray(saved)&&saved.version===CITY_NUTRITION_LIMITS.version&&
  !!saved.npcs&&typeof saved.npcs==='object'&&!Array.isArray(saved.npcs)&&!!saved.player&&
  Object.keys(saved).every(k=>k==='version'||k==='player'||k==='npcs');
}
export function validateCityNutrition(saved,residents){
 if(saved===undefined)return true;
 if(!rootRecord(saved)||!readRecord(saved.player,CITY_NUTRITION_LIMITS.playerRefs))return false;
 const cast=castOf(residents),ids=Object.keys(saved.npcs);
 return ids.length<=CITY_NUTRITION_LIMITS.maxResidents&&ids.every(id=>cast.has(id)&&readRecord(saved.npcs[id],CITY_NUTRITION_LIMITS.mealRefs)!==null);
}
function baseFor(id,actor){
 const height=nFinite(actor?.height,.72,1.3)?(actor.height-1)*37:0;
 const seed=parseInt(hash(id).slice(0,6),36);
 return round1(53+(seed%241)/10+height);
}
function accrue(record,minutes,activity){
 const rate=Object.hasOwn(EXPENDITURE,activity)?EXPENDITURE[activity]:EXPENDITURE.idle,oldKg=record.deltaKg,oldTrend=trendFor(record);
 let left=minutes;
 while(left>1e-7){
  const time=Math.min(left,WINDOW-record.minutes);
  record.balance=clamp(record.balance-rate*time/MINUTES_PER_DAY,-CAP,CAP);
  record.minutes+=time;left-=time;
  if(record.minutes<WINDOW-1e-7)continue;
  const sign=record.balance>BAND?1:record.balance<-BAND?-1:0;
  record.streak=sign?clamp((Math.sign(record.streak)===sign?record.streak:0)+sign,-MAX_STREAK,MAX_STREAK):0;
  // Separate genuinely repeated conditions from a brief meal or skipped break.
  // Unused net intake does not magically spill into the next live window.
  if(Math.abs(record.streak)>=STREAK){
   const step=clamp((Math.abs(record.balance)-BAND)*.25,0,CITY_NUTRITION_LIMITS.maxWindowStepKg)*sign;
   record.deltaKg=clamp(record.deltaKg+step,-CITY_NUTRITION_LIMITS.maxChangeKg,CITY_NUTRITION_LIMITS.maxChangeKg);
  }
  record.minutes=0;record.balance=0;
 }
 return oldKg!==record.deltaKg||oldTrend!==trendFor(record);
}
const trendFor=r=>r.streak>=STREAK?'up':r.streak<=-STREAK?'down':'stable';
function credit(record,units,ref,limit){
 if(record.refs.includes(ref))return false;
 record.refs.push(ref);if(record.refs.length>limit)record.refs.shift();
 record.balance=clamp(record.balance+units,-CAP,CAP);return true;
}
function planKey(n){
 return typeof n?.plan?.key==='string'&&n.plan.key.length>0&&n.plan.key.length<=120?n.plan.key:'';
}
function lastMeal(n){
 return typeof n?.lastMealKey==='string'&&n.lastMealKey.length>0&&n.lastMealKey.length<=120?n.lastMealKey:'';
}
function sample(n){
 return {x:Number.isFinite(n.x)?n.x:null,z:Number.isFinite(n.z)?n.z:null,lastMeal:lastMeal(n),mealPlan:n?.plan?.kind==='meal'?planKey(n):'',place:n.plan?.place,mealTag:n.plan?.directorTag};
}
function residentActivity(n,prev,now){
 const moving=n?.walking===true||Number(n?.route?.length)>0;
 const canCompare=prev?.x!==null&&prev?.z!==null&&now.x!==null&&now.z!==null;
 const tookStep=canCompare?Math.hypot(now.x-prev.x,now.z-prev.z)>.002:moving;
 if(!n.held&&tookStep)return 'walk';
 if(n.held||moving)return 'idle';
 if(n?.plan?.kind==='rest')return 'rest';
 if(n?.plan?.kind==='work')return 'work';
 return 'idle';
}

export function createCityNutrition({residents=[],saved,playerBaseKg=68}={}){
 const actors=Array.isArray(residents)?residents:[],cast=castOf(actors);
 const baseline=new Map([...cast].map(([id,actor])=>[id,baseFor(id,actor)]));
 baseline.set(PLAYER,nFinite(playerBaseKg,40,120)?round1(playerBaseKg):68);
 const usable=rootRecord(saved);
 const player=(usable&&readRecord(saved.player,CITY_NUTRITION_LIMITS.playerRefs))||blank();
 const npcs=new Map([...cast].map(([id])=>[id,(usable&&Object.hasOwn(saved.npcs,id)&&readRecord(saved.npcs[id],CITY_NUTRITION_LIMITS.mealRefs))||blank()]));
 const seen=new Map();
 let revision=0,previousMinute=null;
 function observe({minute,elapsedSeconds,residents:current=actors,enabled=true,discontinuous=false,foregroundMealStep=false,playerActivity='idle'}={}){
  if(!enabled||!nFinite(minute,0,MAX_MINUTE)||!Array.isArray(current)){previousMinute=null;seen.clear();return false;}
  const delta=previousMinute===null?0:minute-previousMinute;
  // Current city has a wall-time clock, plus bounded QA acceleration. Never
  // treat a browser suspension, rest action jump or clock realignment as play.
  // The caller flags explicit discontinuities independently of this cap.
  const live=!discontinuous&&nFinite(elapsedSeconds,0,2)&&elapsedSeconds>0&&delta>=0&&delta<=elapsedSeconds*8+.055;
  // A short accepted frame can contain a genuine meal, but does not prove exertion.
  const mealOnly=!live&&foregroundMealStep&&previousMinute!==null&&delta>0&&delta<=.1;
  if(!live&&!mealOnly)seen.clear();
  previousMinute=minute;
  let changed=false;
  if(live&&delta>0&&accrue(player,delta,playerActivity))changed=true;
  for(const n of current){
   const record=npcs.get(n?.id);if(!record)continue;
   const now=sample(n),prev=seen.get(n.id);seen.set(n.id,now);
   if(!(live||mealOnly)||!prev)continue;
   if(live&&delta>0&&accrue(record,delta,residentActivity(n,prev,now)))changed=true;
   if(now.lastMeal&&now.lastMeal!==prev.lastMeal&&(now.lastMeal===now.mealPlan||now.lastMeal===prev.mealPlan)){
    const matching=now.lastMeal===now.mealPlan?now:prev;
    const units=matching.mealTag==='refuge'?.84:matching.place==='home'?.93:1.02;
    credit(record,units,hash(now.lastMeal),CITY_NUTRITION_LIMITS.mealRefs);
   }
  }
  if(changed)revision++;
  return changed;
 }
 function recordPlayerIntake({eventId,itemId}={}){
  if(typeof eventId!=='string'||!eventId.length||eventId.length>140||typeof itemId!=='string'||!Object.hasOwn(PORTIONS,itemId)||PORTIONS[itemId]===0)return false;
  return credit(player,PORTIONS[itemId],hash(eventId),CITY_NUTRITION_LIMITS.playerRefs);
 }
 function report(id=PLAYER){
  const r=id===PLAYER?player:npcs.get(id),baseKg=baseline.get(id);
  if(!r||!Number.isFinite(baseKg))return null;
  const trend=trendFor(r);
  return {baseKg,weightKg:round1(baseKg+r.deltaKg),changeKg:round1(r.deltaKg),trend,
   trendLabel:trend==='up'?'En légère hausse':trend==='down'?'En légère baisse':'Stable',
   bodyScale:1+r.deltaKg*.014};
 }
 const copy=r=>({...r,refs:[...r.refs]});
 return Object.freeze({observe,recordPlayerIntake,report,get revision(){return revision;},
  snapshot:()=>({version:CITY_NUTRITION_LIMITS.version,player:copy(player),npcs:Object.fromEntries([...npcs].map(([id,r])=>[id,copy(r)]))})});
}
