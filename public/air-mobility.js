// Aurora's fictional on-demand cars. This module is local, deterministic and
// only advances on explicitly supplied live simulation time.
export const AIR_PADS=Object.freeze([
 {id:'south',label:'Avenue des Lumières · aire sud',x:-1.8,z:23.6},
 {id:'cafe',label:'Café des aurores · aire publique',x:2.2,z:11.3},
 {id:'garden',label:'Jardins suspendus · aire centrale',x:-2.2,z:-18.8},
 {id:'atelier',label:'Fabrique et ateliers · aire ouest',x:2.2,z:-39.2},
 {id:'market',label:'Marché · aire de livraison publique',x:-2.2,z:-62.6},
 {id:'terminus',label:'Terminus aérien · halte du métro aérien',x:2.2,z:-91.5}
].map(Object.freeze));
export const AIR_TERMINUS=Object.freeze({venueId:'gare',padId:'terminus',label:'Terminus aérien des Passerelles',operator:'Régie des trajets aériens',crew:'Orion et Axel · balisage et entretien ; répartition automatisée.'});
export const AIR_PASS=Object.freeze({price:32,days:30,quota:10,periodMinutes:43200});
export const AIR_CAPACITY=Object.freeze({maxWeight:18,maxSlots:3,maxVolume:20,seats:1});
export const AIR_TERMS='Le tarif est réservé à la commande et débité une seule fois à l’embarquement. Annulation gratuite jusqu’à l’embarquement. En cas de panne, dépose sûre et remboursement du trajet ou restitution du trajet inclus.';
const PADS=new Map(AIR_PADS.map(p=>[p.id,p])),FLEET=Object.freeze([
 {id:'aero-1',x:-5.2,z:-99.7,altitude:14.8,lane:-1.35,color:[.47,.83,.81]},
 {id:'aero-2',x:-1.2,z:-99.7,altitude:18.2,lane:0,color:[.81,.65,.44]},
 {id:'aero-3',x:2.8,z:-99.7,altitude:21.6,lane:1.35,color:[.68,.63,.83]},
 {id:'cargo-1',x:5.25,z:-99.7,altitude:18.4,lane:.65,color:[.28,.88,.78]}
].map(Object.freeze));
const phases=new Set(['idle','reserved','approach','pickup_hold','pickup_descent','pickup','flight','land_hold','landing','return','maintenance']);
const ridePhases=new Set(['reserved','en_route','waiting','aboard','holding','landed','completed','cancelled']);
const payments=new Set(['due','paid','included','refunded']);
const TERMINAL=new Set(['completed','cancelled']),MANUAL_ID='player', V=1, MAX_RIDES=60, MAX_JOURNAL=90, MAX_TIME=1e10;
const int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const num=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
const idOK=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9_:-]{0,79}$/i.test(s)&&!['constructor','prototype','__proto__'].includes(s);
const clan=values=>new Set([MANUAL_ID,...(Array.isArray(values)?values.map(v=>typeof v==='string'?v:v?.id).filter(idOK).slice(0,64):[])]);
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const p=(raw,y=1.5)=>({x:raw.x,y,z:raw.z});
const keysOnly=(v,keys)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>keys.includes(k));
const pointValid=q=>keysOnly(q,['x','y','z'])&&num(q.x,-65,65)&&num(q.z,-105,32)&&num(q.y,1,124);
const lerp=(a,b,t)=>a+(b-a)*t;
const clamp01=t=>Math.min(1,Math.max(0,t));
const ease=t=>{t=clamp01(t);return t*t*(3-2*t);};
const copy=r=>JSON.parse(JSON.stringify(r));
const padsSorted=point=>AIR_PADS.slice().sort((a,b)=>d(point,a)-d(point,b));
const empty=(fleet)=>({id:fleet.id,phase:'idle',rideId:null,charge:100,cycles:0,from:p(fleet),pos:p(fleet),elapsed:0,duration:0});
export function nearestAirPad(point){
 if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.z))return null;
 const pad=padsSorted(point)[0];return {...pad,distance:d(point,pad)};
}
function fare(from,to){return 4+Math.ceil(d(from,to)/26);}
function flightTime(from,to){return 4.6+d(from,to)/10.5;}
function isRideId(id){return typeof id==='string'&&/^air-[1-9][0-9]{0,9}$/.test(id);}
const directId=id=>typeof id==='string'&&/^(?:curb|venue|block|roof|park|balcony):[a-z0-9_-]+(?::[a-z0-9_-]+)?$/i.test(id)&&id.length<=80;
const stopValid=(s,id=s?.id)=>keysOnly(s,['id','label','x','z','height','yaw','kind','buildingId','venueId','residentId'])&&
 directId(id)&&s.id===id&&typeof s.label==='string'&&s.label.length>0&&s.label.length<=150&&!/[\x00-\x1f]/.test(s.label)&&
 num(s.x,-64.7,64.7)&&num(s.z,-104.7,31.7)&&num(s.yaw,-7,7)&&num(s.height,0,105)&&
 ['street','roof'].includes(s.kind)&&(s.kind==='roof'?s.height>4&&(id==='roof:'+s.buildingId&&s.residentId===undefined||idOK(s.residentId)&&id==='balcony:'+s.buildingId+':'+s.residentId):s.height===0&&s.residentId===undefined&&!id.startsWith('balcony:'))&&
 (s.buildingId===undefined||/^building-[0-9]{1,3}$/.test(s.buildingId))&&(s.venueId===undefined||idOK(s.venueId));
const touchdown=s=>(s?.height||0)+1.5;
const rideStop=(r,id,registered)=>PADS.get(id)||r?.stops?.find(s=>s.id===id)||registered?.get(id);
const sameGround=(a,b)=>Math.abs((a.height||0)-(b.height||0))<1.2&&d(a,b)<2.8;
function validRide(r,known){
 return keysOnly(r,['id','requestId','owner','from','to','drop','phase','vehicleId','created','price','payment','passPeriod','baggage','planKey','emergency','reason','completedAt','stops','work'])&&isRideId(r.id)&&known.has(r.owner)&&idOK(r.requestId)&&(r.stops===undefined||Array.isArray(r.stops)&&r.stops.length<=2&&new Set(r.stops.map(p=>p?.id)).size===r.stops.length&&r.stops.every(p=>stopValid(p)&&[r.from,r.to].includes(p.id)))&&!!rideStop(r,r.from)&&!!rideStop(r,r.to)&&r.from!==r.to&&!!rideStop(r,r.drop)&&ridePhases.has(r.phase)&&payments.has(r.payment)&&
  (r.vehicleId!=='cargo-1'||r.work===true)&&FLEET.some(v=>v.id===r.vehicleId)&&num(r.created,0,MAX_TIME)&&int(r.price,4,16)&&
  (r.planKey===null||typeof r.planKey==='string'&&r.planKey.length<121)&&
  (r.work===undefined||r.work===true&&r.owner==='miko'&&r.to==='venue:cantine'&&r.passPeriod===0)&&
  typeof r.emergency==='boolean'&&int(r.passPeriod,0,1000000000)&&
  Array.isArray(r.baggage)&&r.baggage.length<=6&&new Set(r.baggage).size===r.baggage.length&&r.baggage.every(idOK)&&
  (r.reason===null||['manual','timeout','funds','bags','closed','incident','changed','blocked'].includes(r.reason))&&
  (r.completedAt===null||num(r.completedAt,0,MAX_TIME));
}
const signals=new Set(['reservation','pickup','board','arrival','cancel','fault','autor','pass_started','pass_renew','pass_blocked','pass_end']);
export function validateAirMobility(raw,residents){
 if(raw===undefined)return true;
 const known=clan(residents);
 if(!keysOnly(raw,['version','time','minutes','next','fleet','rides','passes','choices','events'])||raw.version!==V||!num(raw.time,0,MAX_TIME)||!num(raw.minutes,0,MAX_TIME)||!int(raw.next,1,1e9)||
  !Array.isArray(raw.fleet)||![FLEET.length-1,FLEET.length].includes(raw.fleet.length)||!Array.isArray(raw.rides)||raw.rides.length>MAX_RIDES||
  !raw.passes||typeof raw.passes!=='object'||Array.isArray(raw.passes)||!raw.choices||typeof raw.choices!=='object'||Array.isArray(raw.choices)||
  !Array.isArray(raw.events)||raw.events.length>MAX_JOURNAL)return false;
 const rideIds=new Set(),owners=new Set(),tokens=new Set(),knownStops=new Set(PADS.keys());
 for(const r of raw.rides){
  if(!validRide(r,known)||rideIds.has(r.id)||tokens.has(r.owner+':'+r.requestId)||Number(r.id.slice(4))>=raw.next)return false;
  rideIds.add(r.id);tokens.add(r.owner+':'+r.requestId);for(const id of [r.from,r.to,r.drop])knownStops.add(id);
  if(!TERMINAL.has(r.phase)){if(owners.has(r.owner))return false;owners.add(r.owner);}
 }
 const vehicles=new Set(),activeVehicles=new Set(),groundPads=[];
 for(const v of raw.fleet){
  if(!keysOnly(v,['id','phase','rideId','charge','cycles','from','pos','elapsed','duration'])||!FLEET.some(f=>f.id===v.id)||vehicles.has(v.id)||!phases.has(v.phase)||!num(v.charge,0,100)||!int(v.cycles,0,99999)||
   !pointValid(v.from)||!pointValid(v.pos)||!num(v.duration,0,90)||!num(v.elapsed,0,90)||v.elapsed>v.duration+1e-5)return false;
  vehicles.add(v.id);
  if(['idle','maintenance','return'].includes(v.phase)){if(v.rideId!==null)return false;}
  else {
   const ride=raw.rides.find(r=>r.id===v.rideId);
   if(!ride||ride.vehicleId!==v.id||TERMINAL.has(ride.phase)||activeVehicles.has(ride.id))return false;
   activeVehicles.add(ride.id);
   if(['pickup','pickup_descent','landing'].includes(v.phase)){
    const stop=rideStop(ride,v.phase==='landing'?ride.drop:ride.from);if(groundPads.some(other=>sameGround(other,stop)))return false;groundPads.push(stop);
   }
   if(['flight','land_hold','landing'].includes(v.phase)&&!['paid','included','refunded'].includes(ride.payment))return false;
  }
 }
 if(activeVehicles.size!==owners.size||FLEET.slice(0,-1).some(v=>!vehicles.has(v.id)))return false;
 const passes=Object.entries(raw.passes);
 if(passes.length>known.size||!passes.every(([owner,r])=>known.has(owner)&&keysOnly(r,['key','auto','end','period','remaining','status'])&&num(r.end,0,MAX_TIME)&&
   int(r.remaining,0,AIR_PASS.quota)&&int(r.period,1,1000000000)&&typeof r.auto==='boolean'&&
   ['active','cancelled','expired','suspended'].includes(r.status)&&idOK(r.key)))return false;
 const choices=Object.entries(raw.choices);
 if(choices.length>known.size||!choices.every(([owner,r])=>known.has(owner)&&keysOnly(r,['mode','reason','key','time'])&&['walk','air'].includes(r.mode)&&idOK(r.reason)&&
  typeof r.key==='string'&&r.key.length<=120&&num(r.time,0,MAX_TIME)))return false;
 return raw.events.every(e=>keysOnly(e,['type','owner','rideId','pad','time'])&&known.has(e.owner)&&signals.has(e.type)&&num(e.time,0,MAX_TIME)&&
  (e.rideId===null||isRideId(e.rideId))&&(e.pad===null||knownStops.has(e.pad)||directId(e.pad)));
}
const initial=()=>({version:V,time:0,minutes:0,next:1,fleet:FLEET.slice(0,-1).map(empty),rides:[],passes:{},choices:{},events:[]});

export function chooseAirTravel({distance,credits,quote,energy=70,weather='clear',appointment=false,cargo=false,preference=.5,pass=false,commute=false}={}){
 if(!num(distance,0,200)||distance<19)return {mode:'walk',reason:'near'};
 if(!num(credits,0,1e7)||!num(quote,0,16)||credits-quote<(commute?10:14))return {mode:'walk',reason:'save'};
 // Work is more time-sensitive, but preserve short walks and habits.
 if(commute&&distance>=24&&((num(preference,0,1)?preference:.5)>=.22||distance>=46||energy<36))
  return {mode:'air',reason:'commute'};
 const score=(distance-22)/85+(energy<36?.30:0)+(appointment?.24:0)+(weather==='rain'?.13:0)+(cargo?.16:0)+(pass?.21:0)+(.26*(num(preference,0,1)?preference:.5));
 if(score<.59)return {mode:'walk',reason:'prefer_walk'};
 return {mode:'air',reason:appointment?'appointment':cargo?'cargo':energy<36?'tired':weather==='rain'?'rain':pass?'pass':'distance'};
}
export const AIR_CHOICE_TEXT=Object.freeze({commute:'Prend une voiture pour se rendre au travail.',near:'Le prochain lieu est assez proche pour marcher.',save:'Garde une réserve de crédits et fait le trajet à pied.',prefer_walk:'Préfère marcher et garder le choix de s’arrêter.',appointment:'Prend une voiture pour arriver à son rendez-vous.',cargo:'Choisit une voiture pour éviter de porter sa commande tout le trajet.',tired:'Prend une voiture pour épargner sa fatigue.',rain:'Choisit le trajet couvert à cause des conditions.',pass:'Utilise un trajet de son abonnement.',distance:'Prend une voiture pour ce long déplacement.',unavailable:'La flotte est occupée : reprend son trajet à pied.'});

export function createAirMobility({residents=[],saved,balance=()=>0,charge=()=>false,refund=()=>false,authorizeWork=()=>false,cargoReady=()=>false,onEvent}={}){
 const known=clan(residents),state=validateAirMobility(saved,residents)&&saved?copy(saved):initial();
 let revision=0,locked=false;
 const registered=new Map();
 function registerStop(stop){
  if(!stopValid(stop))return null;
  registered.set(stop.id,copy(stop));
  if(registered.size>450)registered.delete(registered.keys().next().value);
  return stop.id;
 }
 const stop=(id,ride=null)=>rideStop(ride,id,registered);
 const stopsFor=r=>[r.from,r.to].map(id=>stop(id,r)).filter(s=>s&&!PADS.has(s.id)).map(copy);
 function touch(){revision++;}
 function emit(type,owner,rideId=null,pad=null){
  const event={type,owner,rideId,pad,time:state.time};state.events.push(event);
  if(state.events.length>MAX_JOURNAL)state.events.shift();
  touch();try{onEvent?.(copy(event));}catch{}
 }
 function pass(owner=MANUAL_ID){const v=Object.hasOwn(state.passes,owner)?state.passes[owner]:null;return v?{...v,minutesLeft:Math.max(0,v.end-state.minutes),eligible:v.end>state.minutes&&v.remaining>0&&['active','cancelled'].includes(v.status)}:null;}
 function registerCargo(){
  if(cargoReady()!==true||state.fleet.some(v=>v.id==='cargo-1'))return false;
  state.fleet.push(empty(FLEET.at(-1)));touch();return true;
 }
 function quote(owner,from,to,{work=false}={}){
  const o=stop(from),dest=stop(to);
  if(!known.has(owner)||!o||!dest||o.id===dest.id)return null;
  const cargo=work===true&&owner==='miko'&&to==='venue:cantine'&&cargoReady()===true;
  const available=state.fleet.filter(v=>v.phase==='idle'&&v.charge>=30&&(v.id!=='cargo-1'||cargo)).sort((a,b)=>Number(b.id==='cargo-1')-Number(a.id==='cargo-1')||d(a.pos,o)-d(b.pos,o)||a.id.localeCompare(b.id)),sub=pass(owner);
  const raw=fare(o,dest);
  return {from:o.id,to:dest.id,price:sub?.eligible?0:raw,standardPrice:raw,included:!!sub?.eligible,waitSeconds:available.length?Math.ceil(6+d(available[0].pos,o)/18):null,
   flightSeconds:Math.ceil(flightTime(o,dest)+2.2),vehicleId:available[0]?.id||null,available:available.length,...AIR_CAPACITY,terms:AIR_TERMS};
 }
 function active(owner=MANUAL_ID){const r=state.rides.find(r=>r.owner===owner&&!TERMINAL.has(r.phase));return r?copy(r):null;}
 function setStage(v,phase,duration){
  v.from={...v.pos};v.phase=phase;v.elapsed=0;v.duration=duration;touch();
 }
 function setRide(r,phase){if(r.phase!==phase){r.phase=phase;touch();}}
 function subscribe(owner=MANUAL_ID,{auto=false,key}={}){
  if(locked||!known.has(owner)||!idOK(key)||typeof auto!=='boolean')return {ok:false,reason:'invalid'};
  let existing=pass(owner);
  if(existing?.key===key)return {ok:true,pass:existing,replayed:true};
  if(existing?.minutesLeft>0&&['active','cancelled'].includes(existing.status))return {ok:false,reason:'active',pass:existing};
  locked=true;
  try{
   if(balance(owner)<AIR_PASS.price||charge(owner,AIR_PASS.price,'abonnement:'+key)!==true)return {ok:false,reason:'funds'};
   state.passes[owner]={key,auto,end:state.minutes+AIR_PASS.periodMinutes,period:(existing?.period||0)+1,remaining:AIR_PASS.quota,status:'active'};
   emit('pass_started',owner);return {ok:true,pass:pass(owner)};
  }finally{locked=false;}
 }
 function cancelRenewal(owner=MANUAL_ID){
  const r=state.passes[owner];if(!known.has(owner)||!r||!pass(owner)?.minutesLeft||r.status==='cancelled')return false;
  r.status='cancelled';r.auto=false;emit('pass_end',owner);return true;
 }
 function renew(){
  for(const [owner,r] of Object.entries(state.passes)){
   if(r.end>state.minutes||!['active','cancelled'].includes(r.status))continue;
   if(r.auto&&r.status==='active'){
    const next=r.period+1;
    if(balance(owner)>=AIR_PASS.price&&charge(owner,AIR_PASS.price,'renouvellement:'+r.key+':'+next)===true){
     r.end=state.minutes+AIR_PASS.periodMinutes;r.period=next;r.remaining=AIR_PASS.quota;emit('pass_renew',owner);continue;
    }
    r.status='suspended';r.remaining=0;emit('pass_blocked',owner);
   }else {r.status='expired';r.remaining=0;emit('pass_end',owner);}
  }
 }
 function reserve({owner=MANUAL_ID,from,to,requestId,planKey=null,work=false}={}){
  if(locked||!known.has(owner)||typeof work!=='boolean'||!idOK(requestId)||planKey!==null&&(typeof planKey!=='string'||planKey.length>=121))return {ok:false,reason:'invalid'};
  const existing=state.rides.find(r=>r.owner===owner&&r.requestId===requestId);
  if(existing)return {ok:true,replayed:true,ride:copy(existing)};
  if(active(owner))return {ok:false,reason:'active',ride:active(owner)};
  const q=quote(owner,from,to,{work});
  if(!q)return {ok:false,reason:'route'};
  if(!q.vehicleId)return {ok:false,reason:'unavailable',quote:q};
  if(work===true&&(owner!=='miko'||to!=='venue:cantine'||authorizeWork({owner,from,to,planKey,vehicleId:q.vehicleId})!==true))return {ok:false,reason:'work'};
  if(work!==true&&balance(owner)<q.price)return {ok:false,reason:'funds',quote:q};
  if(state.rides.length>=MAX_RIDES){
   const drop=state.rides.findIndex(r=>TERMINAL.has(r.phase));
   if(drop<0)return {ok:false,reason:'capacity'};state.rides.splice(drop,1);
  }
  if(state.next>=1e9)return {ok:false,reason:'capacity'};
  const v=state.fleet.find(v=>v.id===q.vehicleId);
  const r={id:'air-'+state.next++,requestId,owner,from,to,drop:to,phase:'reserved',vehicleId:v.id,created:state.time,price:q.standardPrice,
   ...(stopsFor({from,to}).length?{stops:stopsFor({from,to})}:{}),payment:'due',passPeriod:!work&&q.included?pass(owner).period:0,baggage:[],...(work===true?{work:true}:{}),planKey,emergency:false,reason:null,completedAt:null};
  state.rides.push(r);v.rideId=r.id;setStage(v,'reserved',.85);emit('reservation',owner,r.id,from);return {ok:true,ride:copy(r),quote:q};
 }
 function padOccupied(pad,vehicle,phaseCheck){
  return state.fleet.some(v=>v!==vehicle&&phaseCheck.has(v.phase)&&state.rides.some(r=>r.id===v.rideId&&sameGround(pad,stop(v.phase==='landing'?r.drop:r.from,r))));
 }
 const ground=new Set(['pickup','pickup_descent','landing']);
 const canUse=(pad,vehicle,hooks,ride)=>!padOccupied(pad,vehicle,ground)&&hooks.padClear?.(pad,copy(ride))!==false;
 function cruiseHeight(v,fleet,goal){
  const direct=v.from.y>24||goal.height>0||Math.abs(v.from.x)>6||Math.abs(goal.x)>6||directId(goal.id);
  return direct?Math.max(fleet.altitude,116,v.from.y,touchdown(goal)+6):fleet.altitude;
 }
 function curveCruise(v,fleet,goal,t){
  const altitude=cruiseHeight(v,fleet,goal);
  if(t<.2)return p(v.from,lerp(v.from.y,altitude,ease(t/.2)));
  if(t<.35){const u=ease((t-.2)/.15);return {x:lerp(v.from.x,fleet.lane,u),z:v.from.z,y:altitude};}
  if(t<.87){const u=ease((t-.35)/.52);return {x:fleet.lane,z:lerp(v.from.z,goal.z,u),y:altitude};}
  return {x:lerp(fleet.lane,goal.x,ease((t-.87)/.13)),z:goal.z,y:altitude};
 }
 function returning(v){
  const base=FLEET.find(f=>f.id===v.id);v.rideId=null;setStage(v,'return',5+d(v.pos,base)/16);
 }
 function cancel(owner,id,reason='manual'){
  if(locked||!known.has(owner))return {ok:false,reason:'invalid'};
  const r=state.rides.find(r=>r.owner===owner&&r.id===id);
  if(!r||TERMINAL.has(r.phase))return {ok:false,reason:'unknown'};
  if(r.payment!=='due'||['aboard','holding','landed'].includes(r.phase))return {ok:false,reason:'aboard'};
  const v=state.fleet.find(v=>v.id===r.vehicleId);
  r.reason=['manual','timeout','funds','bags','closed','incident','changed','blocked'].includes(reason)?reason:'manual';
  r.completedAt=state.time;setRide(r,'cancelled');returning(v);emit('cancel',owner,id,r.from);return {ok:true,ride:copy(r)};
 }
 function board(owner,id,{near=false,baggage=[],load}={}){
  const r=state.rides.find(r=>r.owner===owner&&r.id===id),v=r&&state.fleet.find(v=>v.id===r.vehicleId);
  if(r&&['aboard','holding','landed','completed'].includes(r.phase)&&r.payment!=='due')return {ok:true,replayed:true,ride:copy(r)};
  if(locked||!r||!v||v.phase!=='pickup'||r.phase!=='waiting'||near!==true)return {ok:false,reason:'position'};
  if(stop(r.from,r)?.residentId&&v.elapsed<.72)return {ok:false,reason:'position'};
  if(!Array.isArray(baggage)||baggage.length>6||new Set(baggage).size!==baggage.length||!baggage.every(idOK))return {ok:false,reason:'bags'};
  if(r.work&&authorizeWork(copy(r))!==true)return {ok:false,reason:'work'};
  const sub=pass(owner),included=r.passPeriod>0&&sub?.eligible&&sub.period===r.passPeriod;
  // Confirmed quote is kept even across an expiry: a held ride originally
  // offered with the pass still boards at zero, even if the new period began.
  const includedByQuote=r.work===true||included||r.passPeriod>0;
  locked=true;
  try{
   if(!includedByQuote&&balance(owner)<r.price)return {ok:false,reason:'funds'};
   if(typeof load==='function'&&load()!==true)return {ok:false,reason:'bags'};
   if(!includedByQuote&&charge(owner,r.price,'vol:'+id)!==true)return {ok:false,reason:'funds',rollbackBaggage:true};
   if(included&&state.passes[owner]?.remaining>0)state.passes[owner].remaining--;
   r.payment=includedByQuote?'included':'paid';r.baggage=[...baggage];setRide(r,'aboard');setStage(v,'flight',flightTime(stop(r.from,r),stop(r.to,r)));emit('board',owner,id,r.from);
   return {ok:true,ride:copy(r)};
  }finally{locked=false;}
 }
 function fault(id,{padClear}={}){
  const r=state.rides.find(r=>r.id===id);
  if(!r||TERMINAL.has(r.phase)||r.emergency)return false;
  if(r.payment==='due'){cancel(r.owner,id,'incident');emit('fault',r.owner,r.id,r.from);return true;}
  const v=state.fleet.find(v=>v.id===r.vehicleId);
  const alternate=padsSorted(v.pos).find(pad=>canUse(pad,v,{padClear},r))||stop(r.from,r);
  r.emergency=true;r.reason='incident';r.drop=alternate.id;setRide(r,'aboard');setStage(v,'flight',3+d(v.pos,alternate)/12);emit('fault',r.owner,r.id,alternate.id);return true;
 }
 function arrive(r,v,hooks){
  const at=stop(r.drop,r);
  if(at?.residentId&&r.phase!=='landed'){
   setRide(r,'landed');setStage(v,'landing',2.35);return;
  }
  setRide(r,'landed');
  if(r.emergency&&r.payment==='paid'&&refund(r.owner,r.price,'vol:'+r.id)===true)r.payment='refunded';
  else if(r.emergency&&r.payment==='included'){
   const sub=state.passes[r.owner];if(sub&&sub.period===r.passPeriod)sub.remaining=Math.min(AIR_PASS.quota,sub.remaining+1);
   r.payment='refunded';
  }
  if(hooks.onDrop?.(copy(r),{...at})===false){
   // A failed handoff remains landed, still owned by this vehicle; it retries
   // on subsequent live updates without charging/refunding a second time.
   return;
  }
  r.completedAt=state.time;setRide(r,'completed');v.cycles++;v.charge=Math.max(0,v.charge-9-d(stop(r.from,r),at)/5);
  returning(v);emit('arrival',r.owner,r.id,at.id);
 }
 function advance({seconds=0,minutes=0,enabled=true,paused=false,hooks={}}={}){
  if(locked||!enabled||paused||!num(seconds,0,1)||!num(minutes,0,10)||!seconds)return false;
  state.time=Math.min(MAX_TIME,state.time+seconds);state.minutes=Math.min(MAX_TIME,state.minutes+minutes);renew();
  for(const v of state.fleet){
   if(v.phase==='idle')continue;
   const spec=FLEET.find(f=>f.id===v.id),r=state.rides.find(q=>q.id===v.rideId);
   if(r&&r.payment==='due'&&hooks.validTrip?.(copy(r))===false){cancel(r.owner,r.id,'closed');continue;}
   v.elapsed=Math.min(v.duration,v.elapsed+seconds);
   const done=v.elapsed>=v.duration-1e-8,t=v.duration?v.elapsed/v.duration:1;
   const start=r&&stop(r.from,r),dest=r&&stop(r.drop,r);
   if(v.phase==='reserved'&&done){setRide(r,'en_route');setStage(v,'approach',3+d(v.pos,start)/18);}
   else if(v.phase==='approach'){
    v.pos=curveCruise(v,spec,start,t);
    if(done){const clear=canUse(start,v,hooks,r);setStage(v,clear?'pickup_descent':'pickup_hold',clear?2.15:12);}
   }else if(v.phase==='pickup_hold'){
    if(canUse(start,v,hooks,r))setStage(v,'pickup_descent',2.15);
    else if(done)cancel(r.owner,r.id,'blocked');
   }else if(v.phase==='pickup_descent'){
    if(!canUse(start,v,hooks,r)){setStage(v,'approach',2.6);continue;}
    v.pos=p(start,done?touchdown(start):lerp(v.from.y,touchdown(start),ease(t)));
    if(done){setRide(r,'waiting');setStage(v,'pickup',38);emit('pickup',r.owner,r.id,r.from);}
   }else if(v.phase==='pickup'){
    if(done)cancel(r.owner,r.id,'timeout');
   }else if(v.phase==='flight'){
    v.pos=curveCruise(v,spec,dest,t);
    if(done){
     const clear=canUse(dest,v,hooks,r);setRide(r,clear?'aboard':'holding');setStage(v,clear?'landing':'land_hold',clear?2.45:12);
    }
   }else if(v.phase==='land_hold'){
    if(canUse(dest,v,hooks,r)){setRide(r,'aboard');setStage(v,'landing',2.45);}
    else if(done){
     const alt=padsSorted(dest).find(pad=>pad.id!==dest.id&&canUse(pad,v,hooks,r));
     if(alt){r.drop=alt.id;r.emergency=true;r.reason='blocked';setRide(r,'aboard');setStage(v,'flight',3+d(v.pos,alt)/14);emit('fault',r.owner,r.id,alt.id);}
     else setStage(v,'land_hold',12);
    }
   }else if(v.phase==='landing'){
    if(r.phase!=='landed'&&!canUse(dest,v,hooks,r)){setRide(r,'holding');setStage(v,'flight',2.6);continue;}
    v.pos=p(dest,done?touchdown(dest):lerp(v.from.y,touchdown(dest),ease(t)));
    if(done)arrive(r,v,hooks);
   }else if(v.phase==='return'){
    v.pos=t<=.8?curveCruise(v,spec,spec,t/.8):p(spec,lerp(cruiseHeight(v,spec,spec),1.5,ease((t-.8)/.2)));
    if(done)setStage(v,'maintenance',v.cycles%3===0?14:7);
   }else if(v.phase==='maintenance'&&done){
    v.charge=100;setStage(v,'idle',0);
   }
  }
  return true;
 }
 function riderVehicle(owner=MANUAL_ID){
  const ride=active(owner);if(!ride||!['aboard','holding','landed'].includes(ride.phase))return null;
  const v=state.fleet.find(v=>v.rideId===ride.id);return v?{...v.pos,phase:v.phase,rideId:ride.id,pad:ride.drop}:null;
 }
 function dockView(v,r){
  const drop=r?.phase==='landed'&&v.phase==='landing',pickup=r?.phase==='waiting'&&v.phase==='pickup';
  if(!drop&&!pickup)return null;
  const at=stop(drop?r.drop:r.from,r);
  if(!at)return null;
  const open=ease(Math.min(1,v.elapsed/.72));
  return {stopId:at.id,owner:r.owner,kind:drop?'drop':'pickup',open,elapsed:v.elapsed,ready:open>=.999,
   x:at.x,z:at.z,y:touchdown(at),yaw:at.yaw||0,balcony:typeof at.residentId==='string'};
 }
 function markChoice(id,mode,reason,key){
  if(!known.has(id)||!['walk','air'].includes(mode)||!Object.hasOwn(AIR_CHOICE_TEXT,reason)||typeof key!=='string'||key.length>120)return false;
  state.choices[id]={mode,reason,key,time:state.time};touch();return true;
 }
 return Object.freeze({registerStop,registerCargo,stop,quote,reserve,board,cancel,fault,advance,
  activeRides:()=>state.rides.filter(r=>!TERMINAL.has(r.phase)).map(copy),
  riders:()=>state.rides.filter(r=>['aboard','holding','landed'].includes(r.phase)).map(r=>r.owner),subscribe,cancelRenewal,pass,active,riderVehicle,markChoice,
  choice:id=>state.choices[id]?{...state.choices[id]}:null,
  list:owner=>state.rides.filter(r=>owner===undefined||r.owner===owner).map(copy),
  displayFleet:()=>state.fleet.map(v=>{
   const r=v.rideId&&state.rides.find(row=>row.id===v.rideId),dock=dockView(v,r);
   const target=r&&stop(r.phase==='aboard'||r.phase==='holding'||r.phase==='landed'?r.drop:r.from,r);
   const dx=(target?.x??v.pos.x)-v.from.x,dz=(target?.z??v.pos.z)-v.from.z;
   const yaw=dock?.balcony?dock.yaw+Math.PI/2:Math.hypot(dx,dz)>.4?Math.atan2(dx,-dz):0;
   return {...v.pos,id:v.id,phase:v.phase,charge:v.charge,color:FLEET.find(f=>f.id===v.id).color,rideId:v.rideId,kind:'pod',period:v.rideId||('retour:'+v.cycles),yaw,...(r&&['aboard','holding','landed'].includes(r.phase)?{riderId:r.owner}:{}),...(dock?{dock}:{})};
  }),
  events:owner=>state.events.filter(e=>owner===undefined||e.owner===owner).map(copy),
  snapshot:()=>copy(state),get revision(){return revision;},get time(){return state.time;},get minutes(){return state.minutes;}});
}

// Uses the same storefront and hall thresholds as F. No street fixture is
// created: the curb is checked when the car arrives.
export function airDoorStop(id,door,label,{canStand=()=>true,buildingId,venueId}={}){
 if(!door)return null;
 const yaw=door.yaw||0,nx=-Math.sin(yaw),nz=Math.cos(yaw);
 for(const reach of [2.35,2.75,3.05,1.95,1.65,1.4,1,.7]){
  const x=+(door.x+nx*reach).toFixed(3),z=+(door.z+nz*reach).toFixed(3);
  const stop={id,label,x,z,yaw,height:0,kind:'street',...(buildingId?{buildingId}:{}),...(venueId?{venueId}:{})};
  if(stopValid(stop)&&canStand(x,z,.78)&&[.15,.5,.8].every(t=>canStand(door.x+nx*reach*t,door.z+nz*reach*t,.26)))return stop;
 }
 return null;
}

export function airCurbStop(point,{canStand=()=>true}={}){
 if(!Number.isFinite(point?.x)||!Number.isFinite(point?.z))return null;
 for(const [dx,dz] of [[0,0],[-1.2,0],[1.2,0],[0,-1.2],[0,1.2],[-2.15,0],[2.15,0],[0,-2.15],[0,2.15],[-1.55,-1.55],[1.55,1.55],[-1.55,1.55],[1.55,-1.55]]){
  const x=+(point.x+dx).toFixed(2),z=+(point.z+dz).toFixed(2);
  const stop={id:'curb:'+Math.round(x*2)+':'+Math.round(z*2),label:'Près de ta position',x,z,yaw:0,height:0,kind:'street'};
  if(stopValid(stop)&&canStand(x,z,.85)&&[.2,.5,.8].every(t=>canStand(point.x+dx*t,point.z+dz*t,.26)))return stop;
 }
 return null;
}

export function airRoofTerraces(buildings=[]){
 const candidates=buildings.filter(b=>b.address&&Math.abs(b.x)>9&&Math.abs(b.x)<24&&b.z>=-103&&b.h<=35&&b.h>=12&&b.w>=8&&b.d>=9);
 const byArea=[...new Set([26,-38,-96].map(z=>candidates.slice().sort((a,b)=>Math.abs(a.z-z)-Math.abs(b.z-z)||a.h-b.h)[0]).filter(Boolean))];
 return byArea.map(b=>{
  const height=+(b.h+(Math.max(1,Math.floor(b.h/22))-1)*3.8+2.06).toFixed(3);
  const stop={id:'roof:'+b.id,label:'Toit-terrasse · '+b.address.label,x:b.x,z:b.z,yaw:b.door.yaw,height,kind:'roof',buildingId:b.id};
  return {...stop,w:Math.min(7,b.w*.58),d:Math.min(7,b.d*.60)};
 }).filter(({w,d,...stop})=>stopValid(stop));
}

/** Private doors use the canonical household, level and street number. A stop
 * only exists if its landing column and full deck are clear of existing towers. */
export function airResidentialBalconies(buildings=[]){
 const result=[];
 const overlap=(a,b,pad=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+pad&&Math.abs(a.z-b.z)<(a.d+b.d)/2+pad;
 for(const b of buildings.filter(b=>b.address&&!b.decorOnly&&(b.avenueDock||Math.abs(b.x)>=25))){
  const levels=new Map();let dockCount=0;
  for(const id of [...(b.apartmentIds||[])].sort()){
   if(b.avenueDock&&dockCount>=1)break;
   const floor=b.roomFloors?.apartments?.[id],doorNumber=b.doorNumbers?.apartments?.[id];
   if(!Number.isInteger(floor)||floor<2||!Number.isInteger(doorNumber))continue;
   const height=+Math.min(b.h-3.0,3.72+(floor-1)*3.1).toFixed(3);if(height<5)continue;
   const side=Math.sign(b.x),used=levels.get(floor)||[];
   const directions=b.avenueDock?[[-side,0,Math.PI*side/2]]:[[-side,0,Math.PI*side/2],[side,0,-Math.PI*side/2],[0,1,0],[0,-1,Math.PI]];
   for(const [nx,nz,yaw] of directions){
    const across=nx?b.d:b.w,distance=((nx?b.w:b.d)-.7)/2;
    const forward=nx?3.25:3.8,span=nx?4.2:3.14;
    let dock=null;
    for(const offset of [0,-2.9,2.9,-3.8,3.8,-5.5,5.5,-6.8,6.8,-7.8,7.8]){
     if(Math.abs(offset)+span/2>across/2-.36)continue;
     const tx=nz,tz=-nx,doorX=b.x+nx*(distance+.03)+tx*offset,doorZ=b.z+nz*(distance+.03)+tz*offset;
     const padReach=nx?1.97:2.27,round=v=>+v.toFixed(3);
     const x=round(doorX+nx*padReach),z=round(doorZ+nz*padReach);
     const geom={x:doorX+nx*forward/2,z:doorZ+nz*forward/2,w:nx?forward:span,d:nx?span:forward};
     if(buildings.some(o=>o.id!==b.id&&overlap(geom,o,.22))||used.some(o=>overlap(geom,o,.12)))continue;
     const approach={x,z,w:1.9,d:2.96};
     if(result.some(o=>overlap(approach,o.deck,.14)||overlap({x:o.x,z:o.z,w:1.9,d:2.96},geom,.14)))continue;
     const stop={id:'balcony:'+b.id+':'+id,label:b.address.label+' · Balcon '+doorNumber,x,z,yaw,height,kind:'roof',buildingId:b.id,residentId:id};
     if(!stopValid(stop))continue;
     dock={...stop,deck:geom,door:{x:doorX,z:doorZ,nx,nz,tx,tz},doorNumber,floor,w:geom.w,d:geom.d};
     break;
    }
    if(dock){result.push(dock);dockCount++;used.push(dock.deck);levels.set(floor,used);break;}
   }
  }
 }
 return result;
}
export function airBalconyStop({deck,door,doorNumber,floor,w,d,...stop}){return stop;}
export function onAirBalcony(deck,x,z,margin=.28){
 return !!deck&&Math.abs(x-deck.x)<deck.w/2-margin&&Math.abs(z-deck.z)<deck.d/2-margin;
}

/** A small controlled landing court from the real curb stop to the real door. */
export function residenceForecourt(building,stop){
 if(!building?.door||!stop||stop.id!=='block:'+building.id||stop.height!==0||Math.abs(building.x)<25)return null;
 const door=building.door,nx=-Math.sin(door.yaw),nz=Math.cos(door.yaw),dx=stop.x-door.x,dz=stop.z-door.z;
 const length=dx*nx+dz*nz;
 if(length<.69||length>3.06||Math.abs(dx*nz-dz*nx)>.008)return null;
 return {id:building.id,x:door.x,z:door.z,nx,nz,tx:nz,tz:-nx,length,stop};
}
export function inResidenceForecourt(court,x,z,radius=.22){
 if(!court||![x,z,radius].every(Number.isFinite)||radius<0||x< -65+radius||x>65-radius||z< -105+radius||z>32-radius)return false;
 const dx=x-court.x,dz=z-court.z,u=dx*court.tx+dz*court.tz,v=dx*court.nx+dz*court.nz;
 return Math.abs(u)<=1.12-radius&&v>=-.06&&v<=court.length+1.01-radius;
}

/** Cargo prototype: a dedicated, cached outer shell and hinged rear deck. */
function makeCargoShell(){
 const faces=[];
 const metal=[.27,.40,.41], trim=[.055,.085,.10], belt=[.12,.19,.20],
  glass=[.055,.13,.17], frame=[.11,.18,.20], deck=[.23,.36,.38], teal=[.08,.66,.67],
  white=[.67,.94,.95], amber=[.99,.41,.11], nickel=[.44,.55,.56];
 const unit=n=>{const l=Math.hypot(...n)||1;return n.map(x=>x/l);};
 const normal=(a,b,c)=>{
  const x=b.map((v,i)=>v-a[i]),y=c.map((v,i)=>v-a[i]);
  return unit([x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]]);
 };
 function quad(a,b,c,d,ref,color,mat,lid=false,ns=null){
  const n=normal(a,b,c),good=n.reduce((s,x,i)=>s+x*ref[i],0)>=0;
  const r=ns||[n,n,n,n].map(v=>good?v:v.map(x=>-x));
  for(const ix of good?[[0,1,2],[0,2,3]]:[[0,2,1],[0,3,2]]){
   const p=[a,b,c,d],v=ix.map(k=>p[k]);
   if(Math.hypot(...normal(...v))>.7)faces.push([v,ix.map(k=>r[k]),color,mat,lid]);
  }
 }
 // Lofted sections have curved plan view and bevelled shoulders, not a box scaled by color.
 function loft(sections,count,top,color,mat,lid=false,part=null){
  const rows=sections.map(([z,w,y,h])=>Array.from({length:count+1},(_,i)=>{
   const t=(top?Math.PI:2*Math.PI)*i/count, x=Math.cos(t),v=Math.sin(t);
   return {p:[w*x,y+h*v,z],n:unit([x/Math.max(w,.04),v/Math.max(h,.04),0])};
  }));
  for(let j=1;j<rows.length;j++)for(let i=0;i<count;i++){
   const u=rows[j-1],v=rows[j],a=u[i],b=u[i+1],c=v[i+1],d=v[i];
   const ref=unit(a.n.map((x,k)=>x+b.n[k]+c.n[k]+d.n[k]));
   const [col,m]=part?.(j,i,count)??[color,mat];
   quad(a.p,b.p,c.p,d.p,ref,col,m,lid,[a.n,b.n,c.n,d.n]);
  }
  for(const [index,sign] of [[0,-1],[rows.length-1,1]]){
   const ring=rows[index],v=sections[index],center=[0,v[2],v[0]],ref=[0,0,sign];
   for(let i=0;i<count;i++){
    const a=ring[i].p,b=ring[i+1].p,n=normal(center,a,b);
    faces.push([[center,...(n[2]*sign>0?[a,b]:[b,a])],[ref,ref,ref],color,mat,lid]);
   }
  }
 }
 loft([[-1.66,.18,-.01,.10],[-1.53,.46,.01,.16],[-1.27,.77,.025,.25],
  [-.81,.94,.025,.32],[-.20,.99,.015,.34],[.51,.99,.015,.34],[1.06,.89,.01,.30],[1.45,.65,.00,.23],[1.59,.32,.005,.14]],12,false,metal,21,false,
  (_j,i,n)=>i>=n/2?[trim,9]:[metal,21]);
 // Smoked canopy with a satin perimeter and a graphite centre structural rib.
 loft([[-1.39,.25,.16,.035],[-1.17,.49,.19,.27],[-.86,.60,.205,.44],[-.51,.64,.22,.50],[-.17,.64,.21,.49],[.17,.55,.19,.36],[.36,.41,.18,.105]],10,true,glass,4,false,
  (j,i,n)=>j===1&&i===0||i===0||i===n-1||j===6?[frame,9]:[glass,4]);
 // The sculpted cargo cover shares the body line. It swings about its forward edge at the dock.
 const lid=[ [.37,.61,.198,.135],[.56,.72,.202,.29],[.86,.724,.199,.36],[1.15,.68,.193,.33],[1.39,.56,.182,.238],[1.54,.38,.157,.137] ];
 loft(lid,10,true,deck,21,true,(_j,i,n)=>i===0||i===n-1?[belt,9]:[deck,21]);
 function ribbon(list,width,color,mat,{vertical=false,lid=false,normal:[nx,ny,nz]=[0,1,0]}={}){
  const offset=(p,k)=>vertical?[p[0],p[1]+k*width,p[2]]:[p[0]+k*width,p[1],p[2]];
  for(let j=1;j<list.length;j++){
   const a=list[j-1],b=list[j];quad(offset(a,1),offset(b,1),offset(b,-1),offset(a,-1),[nx,ny,nz],color,mat,lid);
  }
 }
 for(const s of [-1,1]){
  // A slim daytime signature, recessed scoops and separate rear amber markers.
  ribbon([[s*.19,.096,-1.651],[s*.35,.129,-1.581],[s*.48,.166,-1.508],[s*.65,.189,-1.367]],.018,white,1.8,{vertical:true,normal:[s*.3,.15,-1]});
  ribbon([[s*.82,.098,-1.14],[s*.957,.101,-.68],[s*.986,.094,-.03],[s*.976,.083,.58],[s*.856,.064,1.12]],.024,belt,9,{vertical:true,normal:[s,0,0]});
  ribbon([[s*.959,.103,-.67],[s*.990,.096,-.02],[s*.979,.085,.55]],.009,teal,1.45,{vertical:true,normal:[s,0,0]});
  ribbon([[s*.36,.119,1.562],[s*.53,.145,1.511],[s*.65,.147,1.448]],.014,amber,1.6,{vertical:true,normal:[s*.34,0,1]});
  // Raised slender rails run along the lid rather than becoming a protruding crate.
  ribbon([[s*.41,.448,.57],[s*.448,.475,.85],[s*.422,.454,1.145],[s*.37,.367,1.37]],.028,nickel,21,{lid:true});
  ribbon([[s*.462,.446,.58],[s*.498,.46,.88],[s*.474,.437,1.12]],.011,trim,9,{lid:true});
 }
 ribbon([[-.11,.325,1.462],[.11,.325,1.462]],.018,nickel,21,{vertical:true,lid:true,normal:[0,.6,1]});
 // Four shallow turbine collars under the flush shell keep the footprint inside the original pad.
 for(const x of [-.59,.59])for(const z of [-.73,.79]){
  const n=10;for(let i=0;i<n;i++){
   const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,r=(t,k,y)=>[x+Math.cos(t)*k,y,z+Math.sin(t)*k];
   const radial=[Math.cos((a+b)/2),-.12,Math.sin((a+b)/2)];
   quad(r(a,.26,-.246),r(b,.26,-.246),r(b,.205,-.387),r(a,.205,-.387),radial,belt,9);
   quad(r(a,.205,-.387),r(b,.205,-.387),r(b,.18,-.390),r(a,.18,-.390),[0,-1,0],teal,1.55);
   quad(r(a,.177,-.385),r(b,.177,-.385),r(b,.13,-.320),r(a,.13,-.320),[0,-1,0],trim,9);
  }
 }
 return faces;
}
let cargoShell=null;
function drawCargoPod(tri,v){
 cargoShell??=makeCargoShell();
 const c=Math.cos(v.yaw),s=Math.sin(v.yaw),open=Math.max(0,Math.min(1,v.dock?.open??0)),a=open*.38,ca=Math.cos(a),sa=Math.sin(a);
 const rotate=([x,y,z],lid,vector=false)=>{
  if(lid){const y0=vector?0:.205,z0=vector?0:.37;[y,z]=[y0+(y-y0)*ca+(z-z0)*sa,z0+(z-z0)*ca-(y-y0)*sa];}
  return [(vector?0:v.x)+x*c-z*s,(vector?0:v.y)+y,(vector?0:v.z)+x*s+z*c];
 };
 for(const [pts,ns,col,mat,lid] of cargoShell){
  const [a,b,c]=pts.map(pt=>rotate(pt,lid));
  tri(a,b,c,ns.map(n=>rotate(n,lid,true)),col,mat);
 }
 return true;
}

// Passenger fleet: one common landing envelope, three recognizably different
// silhouettes. Build the local meshes once; transforms never change flight state.
const taxiDesigns=[
 {skin:[.63,.71,.73],light:[.30,.68,1],nose:.61,waist:.91,tail:.79,roof:.90,sweep:-.05},
 {skin:[.61,.34,.18],light:[1,.61,.27],nose:.49,waist:.89,tail:.94,roof:.94,sweep:.14},
 {skin:[.20,.43,.37],light:[.46,.93,.66],nose:.78,waist:.96,tail:.64,roof:.86,sweep:-.15}
];
const taxiMeshes=[];
const cabinAmber=[1,.66,.29],cabinCoal=[.235,.264,.29];
// Share normals across cushion cells without moving the seats or their mounts.
function cushionNormal(at,r,i,maxR,maxI){
 const sub=(a,b)=>a.map((v,j)=>v-b[j]);
 const u=sub(at(r,Math.min(maxI,i+1)),at(r,Math.max(0,i-1)));
 const v=sub(at(Math.min(maxR,r+1),i),at(Math.max(0,r-1),i));
 const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 const len=Math.hypot(...n)||1;
 return n.map(value=>value/len);
}
function makeTaxiShell({skin,light,nose,waist,tail,roof,sweep}){
 const faces=[],carbon=[.073,.115,.145],nickel=[.44,.55,.59],glass=[.34,.69,.79],white=[.77,.96,1],red=[.96,.20,.12];
 const unit=x=>{const l=Math.hypot(...x)||1;return x.map(k=>k/l);};
 function quad(a,b,c,d,col,mat,wing=0,ns=null){
  const u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i]);
  const normal=unit([u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]);
  const n=ns??[normal,normal,normal,normal];
  faces.push([a,b,c,n[0],n[1],n[2],col,mat,wing],[a,c,d,n[0],n[2],n[3],col,mat,wing]);
 }
 // Tapered, bevelled shell with a darker carbon keel. Normal smoothing is
 // around each section; the knuckle at the horizontal belt remains visible.
 const sections=[[-1.64,nose*.28,.088,.115,.068],[-1.42,nose*.86,.093,.192,.108],
  [-1.02,waist*.96,.125,.226,.122],[-.30,waist,.119,.254,.137],
  [.58,waist,.118,.254,.135],[1.18,tail,.107,.217,.113],[1.49,tail*.63,.092,.15,.075],[1.58,tail*.31,.083,.094,.049]];
 const ring=(row,i)=>{
  const [z,w,y,depth,cap]=row,a=i*Math.PI/4,cy=Math.sin(a);
  return [w*Math.cos(a),y+cy*(cy<0?depth:cap),z];
 };
 const norm=i=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4),0];
 for(let j=1;j<sections.length;j++)for(let i=0;i<8;i++){
  const a=sections[j-1],b=sections[j],top=i<4;
  // The passenger sits down inside a recessed tub, not on a solid bonnet.
  if(j>=3&&j<=5&&(i===1||i===2))continue;
  quad(ring(a,i+1),ring(a,i),ring(b,i),ring(b,i+1),top?skin:carbon,top?21:9,0,
   [norm(i+1),norm(i),norm(i),norm(i+1)]);
 }
 for(const [row,sign] of [[sections[0],-1],[sections.at(-1),1]]){
  const center=[0,row[2],row[0]],n=[0,0,sign];
  for(let i=0;i<8;i++){
   const a=ring(row,i),b=ring(row,i+1);
   faces.push([center,sign<0?b:a,sign<0?a:b,n,n,n,carbon,9,0]);
  }
 }

 // Oval canopy with a continuous curved windshield and roof. Its side
 // sectors are independent door leaves, cut from the same aerodynamic shell.
 const HALF=Math.PI,fore=.76,aft=2.39;
 const shape=(angle,t)=>{
  const q=Math.cos(angle),u=Math.sin(angle),e=t*t;
  const w=.775-.11*t-.265*e;
  const y=.206+(roof-.206)*(.46*t+.54*Math.sin(t*Math.PI/2));
  // A short swept nose and a longer curved taper behind the passenger.
  const mid=.012+sweep*(.6+t*.38),length=q>0?1.235-.68*e:1.01-.46*e;
  return [w*u,y-.028*u*u*(1-t),mid-length*q];
 };
 const line=(path,h,col,m,side=0)=>{
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],q=side||Math.sign(a[0]+b[0])||1;
   const shift=(v,k)=>[v[0]+q*.005,v[1]+k*h,v[2]];
   quad(shift(a,1),shift(b,1),shift(b,-1),shift(a,-1),col,m,side);
  }
 };
 const path=(lo,hi,n,t)=>Array.from({length:n+1},(_,i)=>shape(lo+(hi-lo)*i/n,t));
 const normal=(a,t)=>{
  const l=shape(a-.002,t),r=shape(a+.002,t),d=shape(a,t-.002),u=shape(a,t+.002),
   v=r.map((x,i)=>x-l[i]),w=u.map((x,i)=>x-d[i]);
  return unit([w[1]*v[2]-w[2]*v[1],w[2]*v[0]-w[0]*v[2],w[0]*v[1]-w[1]*v[0]]);
 };
 function pane(lo,hi,n,wing){
  const bands=[0,.34,.67,1];
  for(let i=0;i<n;i++)for(let j=0;j<bands.length-1;j++){
   const a=lo+(hi-lo)*i/n,b=lo+(hi-lo)*(i+1)/n,t=bands[j],u=bands[j+1];
   const ns=[normal(b,t),normal(a,t),normal(a,u),normal(b,u)];
   quad(shape(b,t),shape(a,t),shape(a,u),shape(b,u),glass,43,wing,ns);
  }
 }
 pane(-fore,fore,8,0);
 pane(aft,2*HALF-aft,6,0);
 pane(fore,aft,6,1);
 pane(-aft,-fore,6,-1);
 const roofContour=[];
 for(const [lo,hi,n] of [[-fore,fore,8],[fore,aft,6],[aft,2*HALF-aft,6],[2*HALF-aft,2*HALF-fore,6]]){
  for(let i=0;i<n;i++)roofContour.push(lo+(hi-lo)*i/n);
 }
 roofContour.push(2*HALF-fore);
 const crown=[0,roof+.039,.015+sweep],up=[0,1,0];
 for(let i=1;i<roofContour.length;i++){
  const a=shape(roofContour[i-1],1),b=shape(roofContour[i],1);
  faces.push([crown,b,a,up,up,up,skin,21,0]);
 }
 // Subtle upper border only at the front and rear; the view through the
 // centre stays clear. The side of the door is legible even when closed.
 line(path(-fore,fore,8,1).map(([x,y,z])=>[x,y,z-.013]),.008,light,1.42);
 line(path(-fore,fore,8,0).map(([x,y,z])=>[x,y+.009,z-.012]),.012,light,1.64);
 line(path(aft,2*HALF-aft,6,0).map(([x,y,z])=>[x,y+.008,z+.012]),.010,red,1.45);
 for(const side of [-1,1]){
  const lo=side===1?fore:-aft,hi=side===1?aft:-fore;
  const sill=path(lo,hi,6,0);
  const low=([x,y,z])=>[x*1.037,y-.081,z*.94];
  for(let i=1;i<sill.length;i++){
   const a=sill[i-1],b=sill[i];quad(b,a,low(a),low(b),skin,21,side);
  }
  line(sill.map(low),.012,carbon,9,side);
  line(sill,.012,nickel,21,side);
  line(path(lo,hi,6,1),.009,carbon,9,side);
  for(const end of [lo,hi])line([0,.34,.67,1].map(t=>shape(end,t)),.012,carbon,9,side);
  line(path(side*1.93,side*2.08,2,.12),.010,light,1.54,side);
  // Screen-free passenger cabin: side supports and floor-level lighting.
  const fixed=[[side*.60,.236,-1.03],[side*.61,.235,-.17],[side*.59,.232,.84]];
  line(fixed,.008,light,1.44);
  // Follow the fixed canopy rail: no geometry on the moving leaf here.
  const upperRail=path(lo,hi,6,1).map(([x,y,z])=>[x-side*.014,y-.024,z]);
  line(upperRail,.005,cabinAmber,1.91);


  // Wing-shaped sill, independent light signatures, and recessed lift coils.
  const skirt=[[-1.24,.62,-.036],[-.86,.91,-.044],[-.34,1.022,-.052],[.57,1.024,-.058],[1.20,.76,-.043]]
   .map(([z,x,y])=>[side*x,y,z]);
  line(skirt,.033,carbon,9);
  line(skirt.map(([x,y,z])=>[x+side*.015,y+.01,z]),.010,light,1.56);
  line([[side*nose*.16,.130,-1.648],[side*nose*.53,.154,-1.54],[side*nose*.79,.182,-1.438],[side*waist*.74,.229,-1.225]],.016,white,1.76);
  line([[side*tail*.17,.125,1.584],[side*tail*.44,.147,1.514],[side*tail*.73,.160,1.377]],.017,red,1.65);
  for(const z of [-.59,.74]){
   const fan=(i,r,y)=>[side*.58+Math.cos(i*Math.PI/3)*r,y,z+Math.sin(i*Math.PI/3)*r];
   for(let i=0;i<6;i++){
    quad(fan(i,.264,-.165),fan(i+1,.264,-.165),fan(i+1,.226,-.278),fan(i,.226,-.278),carbon,9);
    quad(fan(i,.224,-.279),fan(i+1,.224,-.279),fan(i+1,.174,-.283),fan(i,.174,-.283),light,1.62);
   }
  }
 }
 // One reclining seat facing the nose, no controls or steering column.
 const seat=cabinCoal,deck=[.075,.107,.133],welting=[.64,.68,.72],blue=[.11,.33,1],liner=[.19,.24,.29];
 // Upholstery has volume at the bolsters and at the rounded headrest.
 const pad=(rows,width,mat,c)=>{
  const at=([y,z,k],i)=>{const q=i*2/3-1;return [width*q*k,y+(1-q*q)*.023,z-(1-q*q)*.030];};
  const sample=(r,i)=>at(rows[r],i),n=(r,i)=>cushionNormal(sample,r,i,rows.length-1,3);
  for(let j=1;j<rows.length;j++)for(let i=1;i<=3;i++)
   quad(at(rows[j-1],i-1),at(rows[j-1],i),at(rows[j],i),at(rows[j],i-1),
    c,mat,0,[n(j-1,i-1),n(j-1,i),n(j,i),n(j,i-1)]);
 };
 pad([[.225,-.31,.76],[.253,-.25,.93],[.263,.13,1],[.256,.30,.91]],.29,13,seat);
 pad([[.254,.27,1],[.41,.365,.94],[.55,.428,.88],[.66,.50,.68],[.685,.51,.54]],.26,13,seat);
 pad([[.65,.528,.78],[.680,.54,1],[.757,.571,.86],[.773,.599,.62]],.145,9,liner);
 for(const q of [-1,1]){
  line([[q*.25,.27,-.26],[q*.29,.28,.10],[q*.245,.41,.355],[q*.211,.545,.421],[q*.166,.655,.49]],.008,welting,13);
  // Lounge-style armrest, fitted to the seat instead of blocking the sill.
  quad([q*.29,.392,-.19],[q*.38,.392,-.18],[q*.39,.410,.23],[q*.28,.410,.30],liner,9);
  line([[q*.34,.367,-.17],[q*.353,.38,.24]],.009,blue,1.45);
 }
 quad([-.63,.044,-.99],[.63,.044,-.99],[.58,.050,1.12],[-.58,.050,1.12],deck,9);
 for(const q of [-1,1]){
  const rail=Array.from({length:6},(_,i)=>[q*(.59+.065*Math.sin(Math.PI*i/5)),.190,-.97+i*.419]);
  line(rail,.012,nickel,21);
  // Two low light runners can be seen through the glass and open doors.
  const floorRun=Array.from({length:5},(_,i)=>[q*(.36+.12*Math.sin(Math.PI*i/4)),.056,-.88+i*.42]);
  for(let i=1;i<floorRun.length;i++){
   const a=floorRun[i-1],b=floorRun[i];
   quad(a,b,[b[0]+q*.036,b[1],b[2]],[a[0]+q*.036,a[1],a[2]],blue,1.56,0,[[0,1,0],[0,1,0],[0,1,0],[0,1,0]]);
  }
 }
 // Low passenger console, no steering column. Transport status remains
 // the existing onboard Echo HUD; this mounted surface is decorative.
 quad([-.62,.05,-.99],[-.61,.215,-.99],[.61,.215,-.99],[.62,.05,-.99],deck,9);
 quad([-.56,.225,-1.10],[.56,.225,-1.10],[.49,.177,-.84],[-.49,.177,-.84],liner,21);
 quad([-.25,.233,-1.035],[.25,.233,-1.035],[.22,.198,-.855],[-.22,.198,-.855],carbon,9);
 line([[-.18,.217,-.924],[-.093,.217,-.924],[-.047,.218,-.924]],.005,blue,1.45);
 // Tiny taxi roof marker flush with the spine, distinct from the rear lights.
 const r=roof+.045,z=-.23+sweep;
 quad([.15,r,z+.045],[.15,r,z-.045],[-.15,r,z-.045],[-.15,r,z+.045],light,1.67);
 return {faces,roof};
}

// Pearlescent cabin: a continuous nose-to-roof profile with glass set into
// the graphite belt. Four opposed sliding panels share the existing dock.
function makePearlTaxi(){
 const faces=[],pearl=[.76,.80,.82],silver=[.50,.58,.63],black=[.049,.070,.093],
  glass=[.36,.57,.74],blue=[.12,.33,1],light=[.36,.67,1],up=[0,1,0],top=[.64,.70,.75];
 const unit=(n)=>{const l=Math.hypot(...n)||1;return n.map(x=>x/l);};
 // z, shoulder width, waist height, roof height, roof-width ratio, belly.
 const profiles=[
  [-1.645,.19,.075,.14,.57,-.063],[-1.52,.41,.145,.28,.60,-.146],
  [-1.31,.64,.266,.46,.65,-.245],[-1.05,.80,.346,.665,.70,-.287],
  [-.78,.90,.408,.851,.76,-.302],[-.55,.958,.425,.944,.81,-.303],
  [-.22,.993,.423,.967,.81,-.303],[.17,1.010,.420,.968,.81,-.302],
  [.51,1.003,.421,.959,.80,-.29],[.83,.964,.421,.933,.79,-.269],
  [1.08,.852,.419,.838,.76,-.233],[1.28,.678,.421,.711,.69,-.183],
  [1.48,.438,.439,.585,.62,.113],[1.593,.145,.454,.494,.58,.343],
 ];
 // These points are ordered from the underside to the central roof spine.
 function half(row,q){
  const [z,w,y,h,k,b]=row, f=h-y;
  return [[0,b,z],[q*w*.44,b+.014,z],[q*w*.73,b+.073,z],[q*w*.914,b+(y-b)*.28,z],
   [q*w*.991,b+(y-b)*.56,z],[q*w,y-.028,z],
   [q*w*.994,y+.011,z],[q*w*(.52+.48*k),h-f*.47,z],
   [q*w*(k+.023),h-f*.13,z],[q*w*k,h-f*.041,z],
   [q*w*k*.82,h,z],[0,h+.008,z]];
 }
 function point(sign,[x,y,z]){return [sign*x,y,z];}
 function quad(a,b,c,d,col,mat,leaf=0,ns=null){
  const u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]);const n=unit([u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]);
  const [i,j,k,l]=ns??[n,n,n,n];
  faces.push([a,b,c,i,j,k,col,mat,leaf],[a,c,d,i,k,l,col,mat,leaf]);
 }
 for(const sign of [-1,1]){
  const rows=profiles.map(row=>half(row,sign));
  const normal=(j,k)=>{
   const u=rows[Math.min(j+1,rows.length-1)][k].map((x,i)=>x-rows[Math.max(j-1,0)][k][i]),
    w=rows[j][Math.min(k+1,11)].map((x,i)=>x-rows[j][Math.max(k-1,0)][i]);
   return unit([u[2]*w[1]-u[1]*w[2],u[0]*w[2]-u[2]*w[0],u[1]*w[0]-u[0]*w[1]].map(x=>x*sign));
  };
  for(let j=1;j<rows.length;j++){
   const a=rows[j-1],b=rows[j];
   for(let k=0;k<11;k++){
    const moving=(j>=6&&j<=9)&&k>=3&&k<=8,leaf=moving?sign*(j<=7?1:2):0;
    // In the front and rear, glazing runs between the two side arcs
    // without leaving a naked dashboard gap or an external roof plate.
    const band=k===6||k===7||(j<=4&&k>=8)||(j>=12&&k>=8);
    const material=band?43:k<=1?9:k===5||k===8?9:21;
    const color=band?glass:k<=1||k===5||k===8?black:k===2?silver:k>=9?top:pearl;
    const n=[normal(j-1,k),normal(j,k),normal(j,k+1),normal(j-1,k+1)];
    if(sign===1)quad(a[k],b[k],b[k+1],a[k+1],color,material,leaf,n);
    else quad(b[k],a[k],a[k+1],b[k+1],color,material,leaf,[n[1],n[0],n[3],n[2]]);
   }
  }
  for(const [j,s] of [[0,-1],[13,1]]){
   const row=rows[j],n=[0,0,s],center=[0,profiles[j][2],profiles[j][0]];
   for(let k=1;k<=10;k++){
    const a=row[k-1],b=row[k];if(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-7)continue;
    const [i,l]=sign*s>0?[a,b]:[b,a];faces.push([center,i,l,n,n,n,k>=6?black:pearl,21,0]);
   }
  }
  const ribbon=(p,h,c,m,leaf=0)=>{
   for(let i=1;i<p.length;i++){
    const a=p[i-1],b=p[i],f=(r,k)=>[r[0]+sign*.008,r[1]+k*h,r[2]];
    quad(f(a,1),f(b,1),f(b,-1),f(a,-1),c,m,leaf);
   }
  };
  for(const [i,leaf] of [[5,sign],[7,sign],[7,sign*2],[9,sign*2]]){
   const row=rows[i],p=row.slice(3,10).map(([x,y,z])=>[x+.005*sign,y,z+((i===5||leaf===sign*2&&i===7)?.006:-.006)]);
   ribbon(p,.008,black,9,leaf);
  }
  ribbon([[sign*.979,.343,-.305],[sign*.994,.339,-.168]],.015,silver,21,sign);
  ribbon([[sign*1.012,.346,.581],[sign*.997,.346,.713]],.015,silver,21,sign*2);
  ribbon(rows.slice(0,5).map(r=>r[6]),.012,light,1.8);
  ribbon(rows.slice(10).map(r=>r[5]),.017,[1,.24,.14],1.62);
  ribbon(rows.slice(3,11).map(r=>[sign*Math.abs(r[2][0])*.97,r[2][1]-.011,r[2][2]]),.013,blue,1.55);
  // Warm channels sit on the fixed body, separate from the blue floor accents.
  const rails=[
   [[.725,.929,-.52],[.752,.936,.15],[.730,.906,.77]],
   [[.742,-.067,-.53],[.821,-.063,.17],[.779,-.067,.87]],
  ];
  for(const rail of rails){
   const at=(out,dy)=>rail.map(([x,y,z])=>[sign*(x+out),y+dy,z]);
   ribbon(at(.006,0),.007,cabinAmber,1.91);
  }
  // Broad step and blue cabin light strip below the open doorway.
  const steps=[[-.56,.77],[.17,.84],[.88,.79]];
  for(let i=1;i<steps.length;i++){
   const [z,a]=steps[i-1],[t,b]=steps[i];
   quad(point(sign,[a-.25,-.058,z]),point(sign,[a,-.058,z]),point(sign,[b,-.058,t]),point(sign,[b-.25,-.058,t]),black,9,0,[up,up,up,up]);
   quad(point(sign,[a-.021,-.053,z]),point(sign,[a,-.053,z]),point(sign,[b,-.053,t]),point(sign,[b-.021,-.053,t]),light,1.52,0,[up,up,up,up]);
  }
  for(const z of [-.56,.65]){
   const ring=(i,r,y)=>[sign*.53+Math.sin(i*Math.PI/4)*r,y,z+Math.cos(i*Math.PI/4)*r];
   for(let i=0;i<8;i++){
    quad(ring(i,.23,-.219),ring(i+1,.23,-.219),ring(i+1,.193,-.306),ring(i,.193,-.306),black,9);
    quad(ring(i,.193,-.307),ring(i+1,.193,-.307),ring(i+1,.161,-.307),ring(i,.161,-.307),blue,1.52);
   }
  }
 }

 const seat=cabinCoal,piping=[.65,.71,.75],lining=[.22,.29,.37];
 const cushion=(rows,w,c,m)=>{
  const p=([y,z,t],i)=>{const q=2*i/4-1,k=1-q*q;return [q*w*t,y+.033*k,z-.034*k];};
  const at=(r,j)=>p(rows[r],j),n=(r,j)=>cushionNormal(at,r,j,rows.length-1,4);
  for(let i=1;i<rows.length;i++)for(let j=1;j<=4;j++)
   quad(p(rows[i-1],j-1),p(rows[i-1],j),p(rows[i],j),p(rows[i],j-1),
    c,m,0,[n(i-1,j-1),n(i-1,j),n(i,j),n(i,j-1)]);
 };
 quad([-.67,-.063,-1.12],[.67,-.063,-1.12],[.68,-.060,1.08],[-.68,-.06,1.08],black,9,0,[up,up,up,up]);
 quad([-.51,.235,-1.14],[.51,.235,-1.14],[.62,.193,-.89],[-.62,.193,-.89],lining,9,0,[up,up,up,up]);
 quad([-.24,.242,-1.035],[.24,.242,-1.035],[.21,.218,-.901],[-.21,.218,-.901],black,9,0,[up,up,up,up]);
 quad([-.13,.246,-1.013],[.13,.246,-1.013],[.13,.237,-.978],[-.13,.237,-.978],light,1.45,0,[up,up,up,up]);
 cushion([[.208,-.33,.75],[.237,-.25,.96],[.25,.13,1],[.252,.295,.92]],.29,seat,13);
 cushion([[.25,.27,1],[.375,.337,.93],[.51,.40,.88],[.63,.455,.82],[.665,.474,.67]],.25,seat,13);
 cushion([[.633,.489,.79],[.671,.503,.96],[.762,.55,.86],[.778,.565,.65]],.15,lining,9);
 for(const q of [-1,1]){
  const P=(x,y,z)=>[q*x,y,z];
  quad(P(.274,.260,-.23),P(.297,.260,-.22),P(.295,.268,.233),P(.272,.268,.232),piping,13);
  quad(P(.27,.385,-.23),P(.36,.390,-.21),P(.377,.404,.25),P(.285,.400,.265),lining,9);
  quad(P(.28,.39,-.2),P(.345,.39,-.20),P(.36,.401,.213),P(.292,.401,.232),piping,13);
  quad(P(.208,.269,.30),P(.225,.274,.30),P(.17,.637,.437),P(.158,.638,.436),piping,13);
  quad(P(.63,-.051,-.72),P(.656,-.051,-.72),P(.656,-.051,.78),P(.63,-.051,.78),blue,1.62,0,[up,up,up,up]);
 }
 return faces;
}
let pearlTaxi=null;
function drawPearlTaxi(tri,v){
 pearlTaxi??=makePearlTaxi();
 const c=Math.cos(v.yaw),s=Math.sin(v.yaw),open=Number.isFinite(v.dock?.open)?clamp01(v.dock.open):0;
 const offset=.202*ease(Math.min(1,open*2.6)),slide=.69*ease(clamp01((open-.20)/.8));
 const transform=([x,y,z],leaf,vector)=>{
  if(leaf&&!vector){x+=Math.sign(leaf)*offset;z+=Math.abs(leaf)===1?-slide:slide;}
  return [x*c-z*s+(vector?0:v.x),y+(vector?0:v.y),x*s+z*c+(vector?0:v.z)];
 };
 for(const [a,b,e,na,nb,ne,col,mat,leaf] of pearlTaxi)
  tri(transform(a,leaf,false),transform(b,leaf,false),transform(e,leaf,false),
   [transform(na,0,true),transform(nb,0,true),transform(ne,0,true)],col,mat);
 return true;
}

export function drawFlightPod({tri},v){
 if(typeof tri!=='function'||![v?.x,v?.y,v?.z,v?.yaw].every(Number.isFinite))return false;
 if(v.id==='cargo-1')return drawCargoPod(tri,v);
 if(v.id==='aero-1')return drawPearlTaxi(tri,v);
 const model=v.id==='aero-1'?0:v.id==='aero-2'?1:2;
 const {faces,roof}=taxiMeshes[model]??=makeTaxiShell(taxiDesigns[model]);
 const c=Math.cos(v.yaw),s=Math.sin(v.yaw),open=Number.isFinite(v.dock?.open)?clamp01(v.dock.open):0;
 const angle=open*1.39,ca=Math.cos(angle),sa=Math.sin(angle);
 function transform([x,y,z],wing,vector){
  if(wing&&open){
   const px=vector?0:wing*.4,py=vector?0:roof,dx=x-px,dy=y-py;
   x=px+dx*ca-wing*dy*sa;y=py+wing*dx*sa+dy*ca;
  }
  return [x*c-z*s+(vector?0:v.x),y+(vector?0:v.y),x*s+z*c+(vector?0:v.z)];
 }
 for(const [a,b,d,na,nb,nd,col,mat,wing] of faces)
  tri(transform(a,wing,false),transform(b,wing,false),transform(d,wing,false),
   [transform(na,wing,true),transform(nb,wing,true),transform(nd,wing,true)],col,mat);
 return true;
}
export function balconyGateProgress(balcony,dock){
 if(!balcony?.door||!dock?.balcony||dock.stopId!==balcony.id||!['drop','pickup'].includes(dock.kind)||
  ![dock.x,dock.y,dock.z,dock.open].every(Number.isFinite)||Math.hypot(dock.x-balcony.x,dock.z-balcony.z)>.04||
  Math.abs(dock.y-(balcony.height+1.5))>.06)return 0;
 return Math.max(0,Math.min(1,dock.open));
}
export function drawBalconyGate({box},r,progress=0){
 if(typeof box!=='function'||!r?.door||!r.deck)return false;
 const p=r.door,b=r.deck,y=r.height,reach=p.nx?b.w:b.d,gate=Math.min(2.05,(p.nx?b.d:b.w)*.58);
 const part=(t,out,dy,w,h,d,c,m=9)=>box(p.x+p.tx*t+p.nx*out,y+dy,p.z+p.tz*t+p.nz*out,p.nx?d:w,h,p.nx?w:d,c,m);
 const q=Math.max(0,Math.min(1,progress));
 for(const side of [-1,1]){
  const u=side*(gate/4+q*gate*.35),leaf=gate*(.47-.28*q);
  part(u,reach-.064,.425,leaf,.82,.103,[.136,.243,.273],9);
  part(u,reach-.074,.848,leaf*.95,.042,.095,q>.93?[.28,.90,.41]:[.20,.81,.9],1.4);
 }
 // Small boarding ledge extends up to the aperture; the room's door remains separate.
 if(q>.1)part(0,reach-.20,.002,gate*.90,.045,.14+q*.46,[.28,.39,.42],21);
 return true;
}
