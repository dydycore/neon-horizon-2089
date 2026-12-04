// First authored example of an idea from a resident becoming a made object.
export const CARGO_ASSEMBLY=12,CARGO_CHECK=4,CARGO_COST=22,CARGO_ID='cargo-1';
const time=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e8;
const phases=['waiting','assembly','inspection','ready'];
export function validateCargoPrototype(s,known=()=>true){
 return !!s&&Object.keys(s).sort().join()==='assembly,inspection,phase,requested,version'&&s.version===1&&
  known('miko')&&known('kian')&&time(s.requested)&&phases.includes(s.phase)&&time(s.assembly)&&time(s.inspection)&&
  (s.phase==='waiting'?s.assembly===0&&s.inspection===0:
   s.phase==='assembly'?s.assembly<CARGO_ASSEMBLY&&s.inspection===0:
   s.phase==='inspection'?s.assembly===CARGO_ASSEMBLY&&s.inspection<CARGO_CHECK:
   s.assembly===CARGO_ASSEMBLY&&s.inspection===CARGO_CHECK);
}
export function createCargoPrototype({saved,known=()=>true,onChange}={}){
 let state=validateCargoPrototype(saved,known)?{...saved}:null,last=null,holding=false;
 const view=()=>state&&{...state};
 function propose({owner,minute,scenarioOK}={}){
  if(state||owner!=='miko'||!known('miko')||!known('kian')||!time(minute)||scenarioOK!==true)return false;
  state={version:1,requested:minute,phase:'waiting',assembly:0,inspection:0};onChange?.(view());return true;
 }
 function duty(id){
  return id!=='kian'||!state||state.phase==='ready'?null:{
   task:state.phase==='inspection'?'cargo-test':'cargo-build',place:'fabrique',id:'cargo-'+state.requested
  };
 }
 function advance({minute,live,at,commitParts,clearBay}={}){
  if(live!==true||!time(minute)||!state||minute<state.requested){last=null;return false;}
  if(holding||minute===last||state.phase==='ready')return false;
  const played=last!==null&&minute===last+1;last=minute;
  if(!played||at?.('kian',duty('kian').task)!==true)return false;
  if(state.phase==='waiting'){
   holding=true;
   try{if(commitParts?.(CARGO_COST)!==true)return false;state.phase='assembly';onChange?.(view());return true;}
   finally{holding=false;}
  }
  if(state.phase==='assembly'){
   state.assembly++;
   if(state.assembly===CARGO_ASSEMBLY){state.phase='inspection';onChange?.(view());}
   return true;
  }
  if(clearBay?.()!==true)return false;
  state.inspection++;
  if(state.inspection===CARGO_CHECK){state.phase='ready';onChange?.(view());}
  return true;
 }
 return {view,snapshot:view,propose,duty,advance,ready:()=>state?.phase==='ready'};
}
