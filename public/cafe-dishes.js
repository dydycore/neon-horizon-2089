const LIMIT=9999;
export const CAFE_WASH_SECONDS=3;
export const CAFE_WASH_BATCH=2, CAFE_COUNTER_MINUTES=5;
const count=n=>Number.isInteger(n)&&n>=0&&n<=LIMIT;
const dishFields=new Set(['carried','dirty','version','washed','batch','counterUntil']);
export function validCafeDishes(s){
 return !!s&&typeof s==='object'&&!Array.isArray(s)&&Object.keys(s).every(k=>dishFields.has(k))&&
 s.version===1&&[s.carried,s.dirty,s.washed].every(count)&&
 (!Object.hasOwn(s,'batch')||Number.isInteger(s.batch)&&s.batch>=0&&s.batch<CAFE_WASH_BATCH)&&
 (!Object.hasOwn(s,'counterUntil')||Number.isFinite(s.counterUntil)&&s.counterUntil>=0&&s.counterUntil<=1e8+CAFE_COUNTER_MINUTES);
}
export function createCafeDishes(saved){
 const value=validCafeDishes(saved)?saved:{version:1,carried:0,dirty:0,washed:0};
 const {batch:priorBatch=0,counterUntil:priorTurn=0,...s}=value;
 // Only completed washes and the shift priority persist, never partial sink time.
 let elapsed=0,working=false,batch=priorBatch,counterUntil=priorTurn;
 function counterTurn(minute){return Number.isFinite(minute)&&minute<counterUntil;}
 function resumeAfterSale(minute){
  if(counterTurn(minute)){counterUntil=0;return true;}
  return false;
 }
 function canAddDirty(){return s.dirty<LIMIT;}
 function used(onsite){
  const key=onsite?'dirty':'carried';
  if(s[key]>=LIMIT)return false;
  s[key]++;return true;
 }
 function giveBack(inReach){
  if(!inReach||s.carried<=0||s.dirty>=LIMIT)return false;
  s.carried--;s.dirty++;return true;
 }
 function shouldWash({actor,base,busy,water,minute}){
  return actor?.id==='oscar'&&!actor.held&&!actor.busy&&actor.toilet<90&&actor.energy>=12&&
   base?.kind==='work'&&base.place==='cafe'&&!busy&&!counterTurn(minute)&&water>0&&s.dirty>0;
 }
 function advance({seconds,active,atSink,draw,minute}){
  if(!active||atSink?.id!=='oscar'||atSink?.stationId!=='cafe:10'||!s.dirty||counterTurn(minute)){elapsed=0;working=false;return false;}
  if(!Number.isFinite(seconds)||seconds<=0||seconds>1){working=false;return false;}
  elapsed+=seconds;working=true;
  if(elapsed+1e-7<CAFE_WASH_SECONDS)return false;
  elapsed=0;
  const done=draw?.(()=>{
   if(s.dirty===0)return false;
   s.dirty--;s.washed=Math.min(LIMIT,s.washed+1);return true;
  })===true;
  working=false;
  if(done&&Number.isFinite(minute)){
   batch++;
   if(batch>=CAFE_WASH_BATCH||!s.dirty){
    if(batch>=CAFE_WASH_BATCH)counterUntil=minute+CAFE_COUNTER_MINUTES;
    batch=0;
   }
  }
  return done;
 }
 return {used,canAddDirty,giveBack,shouldWash,advance,counterTurn,resumeAfterSale,view:()=>({...s,working}),snapshot:()=>({...s,...(batch?{batch}:{}),...(counterUntil?{counterUntil}:{})})};
}

// Call only after the machine and guest seat have both been witnessed.
// A rejected checkout leaves the shared water and dish queue untouched.
export function commitSeatedCafeCoffee({water,dishes,beans,settle}){
 if(beans<1||!dishes.canAddDirty()||!water.draw('cafe',settle))return false;
 dishes.used(true);
 return true;
}

export function cafeDishWait(dishes,{paused,open,staffOnShift,potable}={}){
 if(!dishes?.dirty)return '';
 if(paused)return 'Vaisselle en pause';
 if(open!==true||staffOnShift!==true)return 'En attente du prochain quart d’Oscar';
 if(!potable)return 'Rinçage en attente d’eau';
 if(dishes.working)return 'Oscar lave une tasse à l’évier';
 if(dishes.counterTurn)return 'Priorité au comptoir, vaisselle en attente';
 return 'En attente à l’évier';
}
