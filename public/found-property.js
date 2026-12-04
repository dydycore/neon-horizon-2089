/** Physical custody for one authored test object, not a claim extracted
 * from dialogue. Locations come from the engine; this module never moves
 * a resident or interprets a line from an AI.
 */
export const PUBLIC_KEYRING = Object.freeze({
 id:'aurores-keyring-1',label:'Trousseau avec anneau turquoise',x:3.8,z:-44.1,place:'place',
});
const object=PUBLIC_KEYRING;
const finders=new Set(['sora','ines']);
const minuteOK=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e8;
const exact=(r,keys)=>!!r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).length===keys.length&&keys.every(k=>Object.hasOwn(r,k));
export function validateFoundProperty(v){
 if(!exact(v,['version','id','finder','foundAt','depositedAt'])||v.version!==1||v.id!==object.id)return false;
 if(v.finder===null)return v.foundAt===null&&v.depositedAt===null;
 return finders.has(v.finder)&&minuteOK(v.foundAt)&&(v.depositedAt===null||minuteOK(v.depositedAt)&&v.depositedAt>=v.foundAt);
}
const fresh=()=>({version:1,id:object.id,finder:null,foundAt:null,depositedAt:null});
export function createFoundProperty(saved,{presence=()=>null,canReach=()=>false,deskReady=()=>false,now=()=>null}={}){
 let state=validateFoundProperty(saved)?{...saved}:fresh();
 function live(id){
  const at=presence(id);
  return at&&at.id===id&&at.held!==true&&Number.isFinite(at.x)&&Number.isFinite(at.z)?at:null;
 }
 function canFind(id){
  const at=live(id);
  return finders.has(id)&&state.finder===null&&at?.kind==='street'&&at.place===object.place&&
   at.walking===false&&Math.hypot(at.x-object.x,at.z-object.z)<=.72&&canReach(at,object)===true;
 }
 function find(id){
  const t=now();
  if(!minuteOK(t)||!canFind(id))return false;
  state={...state,finder:id,foundAt:t};return true;
 }
 function deposit(id){
  const t=now(),at=live(id);
  if(!minuteOK(t)||t<state.foundAt||state.finder!==id||state.depositedAt!==null||
     at?.kind!=='room'||at.venueId!=='police'||at.walking!==false||deskReady(at)!==true)return false;
  state={...state,depositedAt:t};return true;
 }
 return Object.freeze({
  canFind,find,deposit,
  get ground(){return state.finder===null?object:null;},
  get desk(){return state.depositedAt===null?null:{id:object.id,label:object.label,venueId:'police'};},
  carriedBy(id){return id===state.finder&&state.depositedAt===null?{id:object.id,label:object.label}:null;},
  // Other residents cannot borrow this person's memory, including after deposit.
  recall(id){
   if(id!==state.finder||!state.finder)return null;
   return {id:object.id,label:object.label,foundAt:state.foundAt,foundPlace:object.place,
    ...(state.depositedAt!==null?{depositedAt:state.depositedAt,depositVenue:'police'}:{carried:true})};
  },
  snapshot(){return {...state};}
 });
}

// Subtle but physical: a turquoise ring with two separate metal teeth.
export function drawGroundKeyring(item,{box,cylinder}){
 if(item?.id!==object.id||item.x!==object.x||item.z!==object.z)return false;
 const {x,z}=item;
 cylinder(x-.08,.056,z,.076,.036,[.15,.67,.68],0,10);
 cylinder(x-.08,.079,z,.045,.01,[.24,.29,.30],0,10);
 for(const [dx,dz] of [[.04,-.035],[.08,.034]]){
  box(x+dx,.048,z+dz,.19,.033,.048,[.61,.65,.67]);
  box(x+dx+.065,.045,z+dz+.035,.052,.035,.034,[.62,.66,.67]);
 }
 return true;
}

// Transient pose request; a paused, hidden or interrupted session never
// progresses it. A receipt is committed only once, at the contact phase.
export function createFoundPickupSequence(ledger){
 let run=null;
 function step({id,dt,active}={}){
  if(active!==true||!(Number.isFinite(dt)&&dt>=0&&dt<=.15)){run=null;return null;}
  if(run?.committed){
   if(run.id!==id||!ledger.carriedBy(id)){run=null;return null;}
   run.elapsed+=dt;if(run.elapsed>=1.05){run=null;return null;}
   return {id,pose:'recover',phase:Math.min(1,(run.elapsed-.68)/.37),committed:true};
  }
  if(!ledger.canFind(id)){run=null;return null;}
  if(run?.id!==id)run={id,elapsed:0,committed:false};
  run.elapsed+=dt;
  if(run.elapsed<.68)return {id,pose:'reach',phase:run.elapsed/.68,committed:false};
  if(!ledger.find(id)){run=null;return null;}
  run.committed=true;return {id,pose:'recover',phase:0,committed:true};
 }
 return Object.freeze({step,cancel(){run=null;}});
}
