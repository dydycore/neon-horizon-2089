const LIMIT=9999;
export const CAFE_WASH_SECONDS=3;
export const CAFE_WASH_BATCH=2, CAFE_COUNTER_MINUTES=5;
const count=n=>Number.isInteger(n)&&n>=0&&n<=LIMIT;
export function validCafeDishes(s){
 return !!s&&Object.keys(s).sort().join(',')==='carried,dirty,version,washed'&&s.version===1&&[s.carried,s.dirty,s.washed].every(count);
}
export function createCafeDishes(saved){
 const s=validCafeDishes(saved)?{...saved}:{version:1,carried:0,dirty:0,washed:0};
 let elapsed=0,working=false,batch=0,counterUntil=0;
 function counterTurn(minute){return Number.isFinite(minute)&&minute<counterUntil;}
 function resumeAfterSale(minute){
  if(counterTurn(minute)){counterUntil=0;return true;}
  return false;
 }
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
 return {used,giveBack,shouldWash,advance,counterTurn,resumeAfterSale,view:()=>({...s,working}),snapshot:()=>({...s})};
}
