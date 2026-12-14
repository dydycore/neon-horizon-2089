// Seat chart for the pearl taxi, shared by the renderer and geometric tests.
export const PEARL_CABIN_SEAT=Object.freeze({z:.173,cushion:.205,depthScale:.76,widthScale:.69,poseHeight:.59,floor:-.061,spacing:.305,seatWidth:.72});
export function pearlPassengerMount(height=1,side=-1){
 const h=Math.max(.75,Math.min(1.25,Number.isFinite(height)?height:1)),s=PEARL_CABIN_SEAT;
 const scale=Math.min(.57*h,.596),offset=s.cushion+.017-(s.poseHeight/h+.047)*scale;
 // The base of the rendered hips touches the seat, independently of height.
 return {x:(side===1?1:-1)*s.spacing,scale,offset,footY:(s.floor+.014-offset)/scale+.065,z:s.z,xScale:s.widthScale,zScale:s.depthScale,seatHeight:s.poseHeight};
}
import {echoMerkabaFrame,drawEchoProjection} from './echo-merkaba.js';
export const PEARL_ENTRY_SECONDS=3.6;
// Vehicle-local staging: walking onto the lift, rising to the sill, then
// stepping through and sitting. Alighting traverses the exact path in reverse.
export function pearlEntryPose(vehicle,side,seconds,{exiting=false,height=1}={}){
 if(![vehicle?.x,vehicle?.y,vehicle?.z,vehicle?.yaw,seconds].every(Number.isFinite))return null;
 const p=Math.max(0,Math.min(PEARL_ENTRY_SECONDS,seconds));
 const t=exiting?PEARL_ENTRY_SECONDS-p:p,q=side===1?1:-1,fit=pearlPassengerMount(height,q);
 const k=(min,max)=>{const u=Math.max(0,Math.min(1,(t-min)/(max-min)));return u*u*(3-2*u);};
 const walk=k(0,.78),lift=k(.78,1.76),cross=k(1.76,2.76),sit=k(2.76,3.60);
 const x=q*(1.94-.54*walk-(1.40-PEARL_CABIN_SEAT.spacing)*cross);
 const z=-.19+(fit.z+.19)*k(2.26,3.0),dx=Math.cos(vehicle.yaw),dz=Math.sin(vehicle.yaw);
 const floor=PEARL_CABIN_SEAT.floor,deck=-1.46+(floor+1.46)*lift;
 const characterFloor=vehicle.y-1.50+(floor+1.50)*lift;
 const standScale=fit.scale+(Math.max(.75,Math.min(1.25,height))-fit.scale)*(1-k(1.48,2.52))*.77;
 const yaw0=vehicle.yaw-q*Math.PI/2,yaw1=vehicle.yaw;
 return {x:vehicle.x+x*dx-z*dz,z:vehicle.z+x*dz+z*dx,
  yaw:yaw0+(yaw1-yaw0)*k(2.2,2.95)+(exiting?q*Math.PI*(1-k(1.9,2.65)):0),
  floor:characterFloor,deck,seat:sit,poseBlend:Math.max(sit,k(1.35,2.15)*.74),offset:characterFloor+(fit.offset-floor)*sit,
  scale:standScale,xScale:1+(fit.xScale-1)*cross,zScale:1+(fit.zScale-1)*cross,
  footY:fit.footY,seatHeight:fit.seatHeight,side:q,
  moving:t<.78||t>1.80&&t<2.77,gait:p*9.5,done:p>=PEARL_ENTRY_SECONDS};
}

// Aurora's fictional on-demand cars. This module is local, deterministic and
// only advances on explicitly supplied live simulation time.
export const AIR_PADS=Object.freeze([
 {id:'south',label:'Avenue des Lumières · aire sud',x:-1.8,z:23.6},
 {id:'cafe',label:'Café des aurores · aire publique',x:2.2,z:11.3},
 {id:'garden',label:'Jardins suspendus · aire centrale',x:-2.2,z:-18.8},
 {id:'atelier',label:'Fabrique et ateliers · aire ouest',x:2.2,z:-39.2},
 {id:'market',label:'Marché · aire de livraison publique',x:-2.2,z:-62.6},
 {id:'terminus',label:'Terminus des taxis · Centre d’approvisionnement',x:2.2,z:-91.5}
].map(Object.freeze));
export const AIR_TERMINUS=Object.freeze({venueId:'gare',padId:'terminus',label:'Terminus aérien des Passerelles',operator:'Régie des trajets aériens',crew:'Orion et Axel · contrôle des aires et du matériel ; répartition automatisée.'});
export const AIR_PASS=Object.freeze({price:32,days:30,quota:10,periodMinutes:43200});
export const NPC_AIR_WALLET_RESERVE=12;
export const AIR_CAPACITY=Object.freeze({maxWeight:18,maxSlots:3,maxVolume:20,seats:1});
export const AIR_TERMS='Le tarif est réservé à la commande et débité une seule fois à l’embarquement. Annulation gratuite jusqu’à l’embarquement. En cas de panne, dépose sûre et remboursement du trajet ou restitution du trajet inclus.';
const PADS=new Map(AIR_PADS.map(p=>[p.id,p])),FLEET=Object.freeze([
 {id:'aero-1',x:-5.2,z:-99.7,altitude:14.8,lane:-1.35,color:[.47,.83,.81]},
 {id:'aero-2',x:-1.2,z:-99.7,altitude:18.2,lane:0,color:[1,.82,.40]},
 {id:'aero-3',x:2.8,z:-99.7,altitude:21.6,lane:1.35,color:[1,.47,.19]},
 {id:'cargo-1',x:5.25,z:-99.7,altitude:18.4,lane:.65,color:[.28,.88,.78]}
].map(Object.freeze));
const phases=new Set(['idle','reserved','approach','pickup_hold','pickup_descent','pickup','flight','land_hold','landing','return','maintenance']);
const ridePhases=new Set(['reserved','en_route','waiting','aboard','holding','landed','completed','cancelled']);
const payments=new Set(['due','paid','included','refunded']);
const TERMINAL=new Set(['completed','cancelled']),MANUAL_ID='player', V=1, MAX_RIDES=60, MAX_JOURNAL=90, MAX_TIME=1e10;
const PICKUP_APPROACH_LIMIT=45; // elapsed world seconds from reservation, including interrupted descents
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
 return keysOnly(r,['id','requestId','owner','from','to','drop','phase','vehicleId','created','price','payment','passPeriod','baggage','planKey','emergency','reason','completedAt','stops','work','landingRetrySince'])&&isRideId(r.id)&&known.has(r.owner)&&idOK(r.requestId)&&(r.stops===undefined||Array.isArray(r.stops)&&r.stops.length<=2&&new Set(r.stops.map(p=>p?.id)).size===r.stops.length&&r.stops.every(p=>stopValid(p)&&[r.from,r.to].includes(p.id)))&&!!rideStop(r,r.from)&&!!rideStop(r,r.to)&&r.from!==r.to&&!!rideStop(r,r.drop)&&ridePhases.has(r.phase)&&payments.has(r.payment)&&
  (r.vehicleId!=='cargo-1'||r.work===true)&&FLEET.some(v=>v.id===r.vehicleId)&&num(r.created,0,MAX_TIME)&&int(r.price,4,16)&&
  (r.planKey===null||typeof r.planKey==='string'&&r.planKey.length<121)&&
  (r.work===undefined||r.work===true&&r.owner==='miko'&&r.to==='venue:cantine'&&r.passPeriod===0)&&
  typeof r.emergency==='boolean'&&int(r.passPeriod,0,1000000000)&&
  Array.isArray(r.baggage)&&r.baggage.length<=6&&new Set(r.baggage).size===r.baggage.length&&r.baggage.every(idOK)&&
  (r.reason===null||['manual','timeout','funds','bags','closed','incident','changed','blocked'].includes(r.reason))&&
  (r.completedAt===null||num(r.completedAt,0,MAX_TIME))&&
  (r.landingRetrySince===undefined||!TERMINAL.has(r.phase)&&num(r.landingRetrySince,r.created,MAX_TIME));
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
  if(!validRide(r,known)||r.landingRetrySince>raw.time||rideIds.has(r.id)||tokens.has(r.owner+':'+r.requestId)||Number(r.id.slice(4))>=raw.next)return false;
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

export function chooseAirTravel({distance,credits,quote,energy=70,weather='clear',appointment=false,cargo=false,preference=.5,pass=false,commute=false,workDelivery=false}={}){
 // The scheduled service booking is separate; a paid passenger ticket is not a freight fallback.
 if(workDelivery===true)return {mode:'walk',reason:'work_delivery'};
 if(!num(distance,0,200)||distance<19)return {mode:'walk',reason:'near'};
 if(!num(credits,0,1e7)||!num(quote,0,16)||credits-quote<(commute?NPC_AIR_WALLET_RESERVE:14))return {mode:'walk',reason:'save'};
 // Work is more time-sensitive, but preserve short walks and habits.
 if(commute&&distance>=24&&((num(preference,0,1)?preference:.5)>=.22||distance>=46||energy<36))
  return {mode:'air',reason:'commute'};
 const score=(distance-22)/85+(energy<36?.30:0)+(appointment?.24:0)+(weather==='rain'?.13:0)+(cargo?.16:0)+(pass?.21:0)+(.26*(num(preference,0,1)?preference:.5));
 if(score<.59)return {mode:'walk',reason:'prefer_walk'};
 return {mode:'air',reason:appointment?'appointment':cargo?'cargo':energy<36?'tired':weather==='rain'?'rain':pass?'pass':'distance'};
}
export const AIR_CHOICE_TEXT=Object.freeze({blocked:'Accès au taxi bloqué : poursuit à pied sans frais.',cancelled_walk:'Trajet annulé avant l’embarquement : poursuit à pied.',diverted_walk:'Trajet aérien interrompu : continue à pied après la dépose.',work_delivery:'Poursuit la livraison à pied sans payer de trajet personnel.',commute:'Prend une voiture pour se rendre au travail.',near:'Le prochain lieu est assez proche pour marcher.',save:'Garde une réserve de crédits et fait le trajet à pied.',prefer_walk:'Préfère marcher et garder le choix de s’arrêter.',appointment:'Prend une voiture pour arriver à son rendez-vous.',cargo:'Choisit une voiture pour éviter de porter sa commande tout le trajet.',tired:'Prend une voiture pour épargner sa fatigue.',rain:'Choisit le trajet couvert à cause des conditions.',pass:'Utilise un trajet de son abonnement.',distance:'Prend une voiture pour ce long déplacement.',unavailable:'La flotte est occupée : reprend son trajet à pied.'});

export function createAirMobility({residents=[],saved,balance=()=>0,rideFareBalance=balance,charge=()=>false,refund=()=>false,authorizeWork=()=>false,cargoReady=()=>false,onEvent}={}){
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
  // A new request ID cannot turn an emergency drop into a second flight
  // for the same resident, destination and existing plan, even after reload.
  if(owner!==MANUAL_ID&&planKey&&state.rides.some(r=>r.owner===owner&&r.planKey===planKey&&r.to===to&&r.phase==='completed'&&r.emergency))
   return {ok:false,reason:'diverted'};
  const q=quote(owner,from,to,{work});
  if(!q)return {ok:false,reason:'route'};
  if(!q.vehicleId)return {ok:false,reason:'unavailable',quote:q};
  if(work===true&&(owner!=='miko'||to!=='venue:cantine'||authorizeWork({owner,from,to,planKey,vehicleId:q.vehicleId})!==true))return {ok:false,reason:'work'};
  if(work!==true&&rideFareBalance(owner)<q.price)return {ok:false,reason:'funds',quote:q};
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
 // A confirmed pass quote stays free even if the pass expires while waiting.
 const includedFare=r=>r.work===true||r.passPeriod>0;
 const canPayFare=r=>includedFare(r)||rideFareBalance(r.owner)>=r.price;
 function boardingFundsAvailable(owner,id){
  const r=state.rides.find(r=>r.owner===owner&&r.id===id);
  return !!r&&r.phase==='waiting'&&canPayFare(r);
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
  const includedByQuote=includedFare(r);
  locked=true;
  try{
   if(!canPayFare(r))return {ok:false,reason:'funds'};
   if(typeof load==='function'&&load()!==true)return {ok:false,reason:'bags'};
   if(!includedByQuote&&charge(owner,r.price,'vol:'+id)!==true)return {ok:false,reason:'funds',rollbackBaggage:true};
   if(included&&state.passes[owner]?.remaining>0)state.passes[owner].remaining--;
   r.payment=includedByQuote?'included':'paid';r.baggage=[...baggage];setRide(r,'aboard');setStage(v,'flight',flightTime(stop(r.from,r),stop(r.to,r)));emit('board',owner,id,r.from);
   return {ok:true,ride:copy(r)};
  }finally{locked=false;}
 }
 function divertBlockedLanding(r,v,dest,hooks){
  const alt=padsSorted(dest).find(pad=>pad.id!==dest.id&&canUse(pad,v,hooks,r));
  if(!alt)return false;
  delete r.landingRetrySince;
  r.drop=alt.id;r.emergency=true;r.reason='blocked';setRide(r,'aboard');
  setStage(v,'flight',3+d(v.pos,alt)/14);emit('fault',r.owner,r.id,alt.id);return true;
 }
 function fault(id,{padClear}={}){
  const r=state.rides.find(r=>r.id===id);
  if(!r||TERMINAL.has(r.phase)||r.emergency)return false;
  if(r.payment==='due'){cancel(r.owner,id,'incident');emit('fault',r.owner,r.id,r.from);return true;}
  const v=state.fleet.find(v=>v.id===r.vehicleId);
  const alternate=padsSorted(v.pos).find(pad=>canUse(pad,v,{padClear},r))||stop(r.from,r);
  delete r.landingRetrySince;r.emergency=true;r.reason='incident';r.drop=alternate.id;setRide(r,'aboard');setStage(v,'flight',3+d(v.pos,alternate)/12);emit('fault',r.owner,r.id,alternate.id);return true;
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
  delete r.landingRetrySince;r.completedAt=state.time;setRide(r,'completed');v.cycles++;v.charge=Math.max(0,v.charge-9-d(stop(r.from,r),at)/5);
  returning(v);emit('arrival',r.owner,r.id,at.id);
 }
 function advance({seconds=0,minutes=0,enabled=true,paused=false,hooks={}}={}){
  if(locked||!enabled||paused||!num(seconds,0,1)||!num(minutes,0,10)||!seconds)return false;
  state.time=Math.min(MAX_TIME,state.time+seconds);state.minutes=Math.min(MAX_TIME,state.minutes+minutes);renew();
  for(const v of state.fleet){
   if(v.phase==='idle')continue;
   const spec=FLEET.find(f=>f.id===v.id),r=state.rides.find(q=>q.id===v.rideId);
   if(r&&r.payment==='due'&&hooks.validTrip?.(copy(r))===false){cancel(r.owner,r.id,'closed');continue;}
   // Do not let a curb that clears during approach but blocks on every
   // descent restart its wait forever. The saved ride clock survives reload.
   if(r?.phase==='en_route'&&state.time-r.created>=PICKUP_APPROACH_LIMIT){cancel(r.owner,r.id,'blocked');continue;}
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
    else if(done&&!divertBlockedLanding(r,v,dest,hooks))setStage(v,'land_hold',12);
   }else if(v.phase==='landing'){
    if(r.phase!=='landed'&&!canUse(dest,v,hooks,r)){
     // If the curb always clears just long enough to retry the descent,
     // the normal holding timer never finishes. Keep this clock across saves.
     r.landingRetrySince??=state.time;
     if(state.time-r.landingRetrySince<12||!divertBlockedLanding(r,v,dest,hooks)){
      setRide(r,'holding');setStage(v,'flight',2.6);
     }
     continue;
    }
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
 return Object.freeze({registerStop,registerCargo,stop,quote,reserve,boardingFundsAvailable,board,cancel,fault,advance,
  activeRides:()=>state.rides.filter(r=>!TERMINAL.has(r.phase)).map(copy),
  riders:()=>state.rides.filter(r=>['aboard','holding','landed'].includes(r.phase)).map(r=>r.owner),subscribe,cancelRenewal,pass,active,riderVehicle,markChoice,
  choice:id=>state.choices[id]?{...state.choices[id]}:null,
  cancelledAttempt:(owner,planKey)=>owner!==MANUAL_ID&&typeof planKey==='string'?
   state.rides.findLast(r=>r.owner===owner&&r.planKey===planKey&&r.phase==='cancelled'&&
    ['funds','bags','timeout','blocked','incident','closed'].includes(r.reason))?.reason??null:null,
  completedWorkAttempt:(owner,planKey,to)=>state.rides.some(r=>r.owner===owner&&r.work===true&&
   r.planKey===planKey&&r.to===to&&TERMINAL.has(r.phase)),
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

// One passenger shell, three durable fleet colours. Cargo stays independent.
const taxiPaint=Object.freeze({
 'aero-1':{material:53},
 'aero-2':{material:54,body:[.96,.68,.19],roof:[1,.73,.24]},
 'aero-3':{material:55,body:[.95,.32,.071],roof:[1,.37,.082]},
});
// Pearlescent cabin: a continuous nose-to-roof profile with glass set into
// the graphite belt. Four opposed sliding panels share the existing dock.
function makePearlTaxi(near){
 const faces=[],glossTeal=[.023,.386,.378],silver=[.50,.58,.63],black=[.049,.070,.093],
  glass=[.36,.57,.74],blue=[.12,.33,1],light=[.36,.67,1],up=[0,1,0],top=[.023,.417,.402];
 const unit=(n)=>{const l=Math.hypot(...n)||1;return n.map(x=>x/l);};
 // z, shoulder width, waist height, roof height, roof-width ratio, belly.
 const profiles=[
  [-1.645,.11,.063,.088,.60,.037],[-1.52,.28,.116,.244,.62,-.016],
  [-1.31,.49,.190,.416,.67,-.122],[-1.05,.72,.295,.615,.72,-.239],
  [-.78,.865,.391,.786,.77,-.289],[-.55,.944,.435,.925,.81,-.301],
  [-.22,.990,.431,.966,.81,-.303],[.17,1.010,.429,.968,.81,-.300],
  [.51,1.001,.425,.955,.80,-.286],[.83,.941,.428,.931,.79,-.122],
  [1.08,.817,.445,.882,.76,.018],[1.28,.649,.477,.805,.69,.165],
  [1.48,.426,.517,.713,.62,.346],[1.593,.115,.560,.605,.58,.502],
 ];
 // These points are ordered from the underside to the central roof spine.
 function half(row,q){
  const [z,w,y,h,k,b]=row, f=h-y;
  return [[0,b,z],[q*w*.44,b+.014,z],[q*w*.73,b+.073,z],[q*w*.914,b+(y-b)*.28,z],
   [q*w*.991,b+(y-b)*.56,z],[q*w,y-.028,z],
   [q*w*.994,y+.011,z],[q*w*(.52+.48*k),h-f*.47,z],
   [q*w*(k+.023),h-f*.13,z],[q*w*k,h-f*.041,z],
   [q*w*k*.82,h,z],[0,h+.017,z]];
 }
 function point(sign,[x,y,z]){return [sign*x,y,z];}
 function quad(a,b,c,d,col,mat,leaf=0,ns=null){
  const u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]);const n=unit([u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]);
  const [i,j,k,l]=ns??[n,n,n,n];
  faces.push([a,b,c,i,j,k,col,mat,leaf],[a,c,d,i,k,l,col,mat,leaf]);
 }
 const curve=(v,l,o,r,t)=>v.map((x,i)=>{
  const d=l[i]-x,m=.44*(l[i]-o[i]),n=.44*(r[i]-x);
  return x+t*(m+t*(3*d-2*m-n+t*(m+n-2*d)));
 });
 for(const sign of [-1,1]){
  const rows=profiles.map((row,j)=>half(row,sign).map(([x,y,z],k)=>[x,y,z-([5,6,7,8,9].includes(j)?.133*Math.max(0,1-k/8):0)]));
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
    const hoodGlass=j<=4&&k>=6;
    const band=hoodGlass||(j>=5&&(k===6||k===7))||(j>=11&&k>=7);
    const material=band?(hoodGlass||j>=10?56:48):k<=1?49:k===2?50:k===5||k===8&&j>=4?47:53;
    const color=band?glass:k<=1||k===5||k===8&&j>=4?black:k===2?silver:k>=9?top:glossTeal;
    // Interpolate along the silhouette while preserving the numbered door seams.
    const at=(k,t)=>curve(a[k],b[k],rows[Math.max(0,j-2)][k],rows[Math.min(j+1,13)][k],t);
    const norm=(k,t)=>{const u=normal(j-1,k),v=normal(j,k);return unit(u.map((x,i)=>x+(v[i]-x)*t));};
    const steps=near&&(k>=3||j>=9)?(j<=5&&k>=4?3:2):1;
    for(let i=0;i<steps;i++){
     const t=i/steps,e=(i+1)/steps,A=at(k,t),B=at(k,e),C=at(k+1,e),D=at(k+1,t);
     const n=[norm(k,t),norm(k,e),norm(k+1,e),norm(k+1,t)];
     if(sign===1)quad(A,B,C,D,color,material,leaf,n);
     else quad(B,A,D,C,color,material,leaf,[n[1],n[0],n[3],n[2]]);
     if(near&&leaf){
      // A real door edge is a 3D return, not two paper-thin meshes.
      // The opaque skin folds in by ~5 cm; the pane keeps a thinner gasket.
      const inset=([x,y,z],k)=>[x-sign*(k<6?.052:.023),y+(k===3?.013:0),z];
      const edge=(P,Q,k,l,col,mat)=>quad(P,Q,inset(Q,l),inset(P,k),col,mat,leaf);
      if(k===3)edge(A,B,3,3,silver,50);
      if(k===8)edge(C,D,9,9,black,47);
      if(i===0&&(j===6||j===8))edge(D,A,k+1,k,black,47);
      if(i===steps-1&&(j===7||j===9))edge(B,C,k,k+1,silver,50);
      if(k<6){
       const inner=(p)=>inset(p,k);
       const ns=n.map(x=>x.map(v=>-v));
       if(sign===1)quad(inner(B),inner(A),inner(D),inner(C),[.13,.22,.26],49,leaf,[ns[1],ns[0],ns[3],ns[2]]);
       else quad(inner(A),inner(B),inner(C),inner(D),[.13,.22,.26],49,leaf,ns);
      }
     }
    }
   }
  }
  for(const [j,s] of [[0,-1],[13,1]]){
   const row=rows[j],n=[0,0,s],center=[0,profiles[j][2],profiles[j][0]];
   for(let k=1;k<=10;k++){
    const a=row[k-1],b=row[k];if(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-7)continue;
    const [i,l]=sign*s>0?[a,b]:[b,a];faces.push([center,i,l,n,n,n,k>=6?black:glossTeal,k>=6?47:53,0]);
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
  if(near){
   // Rubber glazing gasket and narrow polished bead on the body side. Run
   // along the fixed rear glass only; never bridge a sliding leaf.
   const seam=rows.slice(9,14).map((r,i)=>{const [x,y,z]=r[6];return [x+sign*.006,y+.009,z-.005*i];});
   ribbon(seam,.011,black,47);
   ribbon(seam.map(([x,y,z])=>[x+sign*.007,y+.011,z]),.0036,silver,52);
   const lip=rows.slice(10,14).map(r=>{const [x,y,z]=r[8];return [x+sign*.005,y+.003,z];});
   ribbon(lip,.0055,black,47);
   // Glass hood rests within a narrow trim line above the light strip.
   const hood=rows.slice(0,5).map(r=>{const [x,y,z]=r[6];return [x-sign*.005,y+.004,z];});
   ribbon(hood,.0055,black,47);
   ribbon(hood.map(([x,y,z])=>[x-sign*.008,y+.008,z]),.0025,silver,52);
  }
  // Flush oval thumb recess with a slim titanium lip. Both move with their door.
  if(near)for(const [x,y,z,leaf] of [[.986,.334,-.28,sign],[.992,.337,.61,sign*2]]){
   const grip=(i,r,dx)=>[sign*(x+dx),y+Math.sin(i*Math.PI/9)*.024*r,z+Math.cos(i*Math.PI/9)*.104*r];
   const count=12,sub=18/count;
   for(let j=0;j<count;j++){
    const i=j*sub,next=i+sub;
    quad(grip(i,1,.010),grip(next,1,.010),grip(next,.77,.019),grip(i,.77,.019),silver,50,leaf);
    const n=[sign,0,0];faces.push([grip(i,.77,.019),grip(next,.77,.019),grip(i,0,.013),n,n,n,black,47,leaf]);
    if(i>=2&&i<7)quad(grip(i,.86,.020),grip(next,.86,.020),grip(next,.79,.021),grip(i,.79,.021),light,1.54,leaf);
   }
  }
  for(const j of [1,2,3]){
   const get=i=>{const [x,y,z]=rows[i][6];return [x+sign*.009,y+.018,z];};
   const a=get(j-1),b=get(j),m=a.map((x,k)=>x+(b[k]-x)*.22),n=a.map((x,k)=>x+(b[k]-x)*.79);
   ribbon([m,n],.010,light,1.8);
  }
  ribbon(rows.slice(10).map(r=>r[5]),.017,[1,.24,.14],1.62);
  ribbon(rows.slice(3,11).map(r=>[sign*Math.abs(r[2][0])*.97,r[2][1]-.011,r[2][2]]),.013,blue,1.55);
  // Recessed lidar strip and three glass-ceramic ranging apertures, not an exposed grille.
  const surface=(j,k,dx)=>{const [x,y,z]=rows[j][k];return [x+sign*dx,y,z];};
  const sensor=[surface(1,5,.014),surface(2,5,.018),surface(3,5,.018),surface(4,5,.018)];
  ribbon(sensor,.043,black,47);
  ribbon(sensor.map(([x,y,z])=>[x+sign*.005,y+.010,z]),.005,light,1.63);
  for(const j of [1,2,3]){
   const [x,y,z]=sensor[j],sz=j===2?.024:.015,q=sign*(j===1?.88:.80);
   quad([x+sign*.004,y+sz,z-.027],[x+sign*.004,y+sz,z+.027],[x+sign*.004,y-sz,z+.027],[x+sign*.004,y-sz,z-.027],glass,47,0,
    Array(4).fill(unit([q,.16,-.38])));
  }
  // Flight readout on the moving panel: dot positions are fixed; intensity
  // hooks use the true vehicle phase below.
  for(let i=0;i<4;i++) {
   const z=.63+i*.047,x=sign*(1.005-i*.005);
   ribbon([[x,.337,z],[x,.337,z+.025]],.007,light,1.84,sign*2);
  }
  // Rear charging slot and scalloped diffuser teeth. Shapes are attached
  // to the hull and follow its curvature; there are no floating decals.
  ribbon([surface(10,2,.022),surface(11,2,.022),surface(12,2,.021)],.036,black,47);
  for(let i=0;i<4;i++){
   const a=surface(10,2,.023),b=surface(12,2,.023),k=(i+.4)/4;
   const [x,y,z]=a.map((v,j)=>v+(b[j]-v)*k);
   ribbon([[x,y,z],[x-sign*.020,y+.022,z+.026]],.008,silver,46);
  }
  // The recessed interior sill ends in machined grooves under the door.
  if(!near)ribbon(rows.slice(5,10).map(r=>[r[4][0]-sign*.020,r[4][1]-.006,r[4][2]+.018]),.008,silver,46);
  for(const dz of [-.38,-.08,.25,.57]){
   const a=point(sign,[.66,-.042,dz]),b=point(sign,[.79,-.042,dz]);
   quad(a,b,[b[0],b[1],b[2]+.014],[a[0],a[1],a[2]+.014],silver,47,0,[up,up,up,up]);
  }
 // Individual lens housings seat in the black band and stay on the nose.
  for(const [j,r] of [[1,.020],[2,.025],[3,.026]]){
   const [x,y,z]=surface(j,6,.017);
   const P=(u,v,off=0)=>[x+sign*(u+.022+off),y+v,z+u*.899];
   quad(P(-.041,-r),P(.040,-r),P(.040,r),P(-.041,r),black,47);
   quad(P(-.032,-r*.67,.002),P(.030,-r*.67,.002),P(.030,r*.67,.002),P(-.032,r*.67,.002),silver,50);
   quad(P(-.025,-.009,.004),P(.022,-.009,.004),P(.022,.010,.004),P(-.025,.010,.004),[.69,.86,1],1.83);
  }
 // Broad step and blue cabin light strip below the open doorway.
  const steps=[[-.56,.77],[.17,.84],[.88,.79]];
  for(let i=1;i<steps.length;i++){
   const [z,a]=steps[i-1],[t,b]=steps[i];
   quad(point(sign,[a-.25,-.058,z]),point(sign,[a,-.058,z]),point(sign,[b,-.058,t]),point(sign,[b-.25,-.058,t]),black,9,0,[up,up,up,up]);
   quad(point(sign,[a-.021,-.053,z]),point(sign,[a,-.053,z]),point(sign,[b,-.053,t]),point(sign,[b-.021,-.053,t]),light,1.52,0,[up,up,up,up]);
  }
  if(near){
   const ledge=[
    [-.71,.635,-.056],[-.52,.786,-.045],[-.27,.851,-.043],[.12,.883,-.043],
    [.46,.867,-.046],[.72,.816,-.052],[.91,.702,-.047],
   ];
   const R=([z,x,y])=>[[sign*(x-.202),y-.008,z],[sign*(x-.04),y,z],[sign*x,y-.014,z],[sign*(x-.036),y-.067,z],[sign*(x-.176),y-.077,z]];
   const vals=ledge.map(R),shade=k=>unit([sign*(k===0?.05:k===4?.40:.69),k<=1?.94:k===2?.62:k===3?-.52:-.88,0]);
   for(let j=1;j<vals.length;j++){
    const a=vals[j-1],b=vals[j];
    for(let i=0;i<4;i++)quad(a[i],b[i],b[i+1],a[i+1],i===1?silver:black,i===1?52:49,0,[shade(i),shade(i),shade(i+1),shade(i+1)]);
   }
   for(const end of [0,vals.length-1]){
    const [a,b,c,d,e]=vals[end],n=[0,0,end===0?-1:1];
    quad(a,b,c,d,black,47,0,[n,n,n,n]);faces.push([a,d,e,n,n,n,black,47,0]);
   }
  }
  for(const z of [-.56,.65]){
   const ring=(i,r,y)=>[sign*.53+Math.sin(i*Math.PI/4)*r,y,z+Math.cos(i*Math.PI/4)*r];
   for(let i=0;i<8;i++){
    quad(ring(i,.23,-.219),ring(i+1,.23,-.219),ring(i+1,.193,-.306),ring(i,.193,-.306),black,9);
    quad(ring(i,.193,-.307),ring(i+1,.193,-.307),ring(i+1,.161,-.307),ring(i,.161,-.307),blue,1.52);
   }
  }
 }

 // Echo's own two-tetrahedron silhouette, inlaid onto the curved hood.
 if(near){
  const mount=(x,z)=>[x,.276+.78*(z+1.52)-Math.abs(x)*.065,z];
  const outer=(i,k)=>{const a=i*Math.PI/12;return mount(Math.cos(a)*.133*k,-1.383+Math.sin(a)*.067*k);};
  for(let i=0;i<24;i++){
   const A=outer(i,1),B=outer(i+1,1),C=outer(i+1,.89),D=outer(i,.89);
   quad(A,B,C,D,silver,50,0,Array(4).fill(unit([0,1,-.8])));
   const O=mount(0,-1.383);
   faces.push([D,C,O,up,up,up,black,47,0]);
  }
  const seen=new Set(),nearSurface=(x,z)=>{const p=mount(x,z);p[1]+=.004;return p;};
  const normal=unit([0,1,-.8]);
  for(const {points,group} of echoMerkabaFrame(.15))for(let i=0;i<3;i++){
   const a=points[i],b=points[(i+1)%3],key=[a.join(','),b.join(',')].sort().join('/');
   if(seen.has(key))continue;seen.add(key);
   const x=(a[0]-160)*.00103,z=-1.383+(a[1]-128)*.00052,
         u=(b[0]-160)*.00103,v=-1.383+(b[1]-128)*.00052;
   const span=Math.hypot(u-x,v-z)||1,dx=(v-z)*.0021/span,dz=(x-u)*.0021/span;
   quad(nearSurface(x-dx,z-dz),nearSurface(u-dx,v-dz),nearSurface(u+dx,v+dz),nearSurface(x+dx,z+dz),
    group?[.95,.58,.23]:[.25,.88,.72],1.63,0,Array(4).fill(normal));
  }
 }
 const shadeDoor=[.078,.118,.15];
 const seat=[.25,.34,.42],piping=[.62,.72,.77],lining=[.13,.20,.27],champagne=[.63,.52,.41];
 const fabric=[.255,.289,.323],bolster=[.111,.154,.193],edgeCyan=[.06,.48,.84],ice=[.57,.90,1];
 const amber=[1,.59,.245],champagneLight=[1,.86,.62];
 const cushion=(rows,w,c,m)=>{
  const slices=near?10:2;
  const p=([y,z,t],i)=>{const q=2*i/slices-1,k=1-q*q;return [q*w*t,y+.010*k,z-.013*k];};
  for(let i=1;i<rows.length;i++)for(let j=1;j<=slices;j++){
   const edge=near&&(j<=2||j>=slices-1),col=edge?bolster:c,mat=edge?47:m;
   const normal=(row,sample)=>{
    const at=(r,k)=>p(rows[r],k),sub=(a,b)=>a.map((v,k)=>v-b[k]);
    const u=sub(at(row,Math.min(slices,sample+1)),at(row,Math.max(0,sample-1)));
    const v=sub(at(Math.min(rows.length-1,row+1),sample),at(Math.max(0,row-1),sample));
    return unit([u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]);
   };
   quad(p(rows[i-1],j-1),p(rows[i-1],j),p(rows[i],j),p(rows[i],j-1),col,mat,0,
    [normal(i-1,j-1),normal(i-1,j),normal(i,j),normal(i,j-1)]);
  }
 };
 const tube=(path,r,col,m,leaf=0,sides=8)=>{
  if(!near)return;
  const rings=path.map((p,i)=>{
   const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],t=unit(b.map((x,k)=>x-a[k]));
   const u=unit([0,t[2],-t[1]]),w=[t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]];
   return Array.from({length:sides},(_,k)=>{
    const angle=k*2*Math.PI/sides;
    const n=u.map((x,j)=>x*Math.cos(angle)+w[j]*Math.sin(angle));
    return [p.map((x,j)=>x+n[j]*r),n];
   });
  });
  for(let i=1;i<rings.length;i++)for(let j=0;j<sides;j++){
   const k=(j+1)%sides,[a,n]=rings[i-1][j],[b,o]=rings[i][j],[c,p]=rings[i][k],[d,q]=rings[i-1][k];
   quad(a,b,c,d,col,m,leaf,[n,o,p,q]);
  }
 };
 const repeatSeat=start=>{
  const original=faces.splice(start),sx=PEARL_CABIN_SEAT.seatWidth;
  for(const side of [-1,1])for(const f of original){
   const pos=([x,y,z])=>[side*PEARL_CABIN_SEAT.spacing+x*sx,y,z];
   const norm=([x,y,z])=>unit([x/sx,y,z]);
   faces.push([...f.slice(0,3).map(pos),...f.slice(3,6).map(norm),...f.slice(6)]);
  }
 };
 if(near){
  const baseStart=faces.length;
  // Turned polished-alloy pedestal; its collar rolls into the continuous
  // stem. Smooth shared normals keep the highlight from breaking into facets.
  const steps=14,rings=[
   [-.060,.87,-.84],[-.052,.98,-.41],[-.034,1,.05],
   [-.014,.961,.64],[.015,.823,.68],[.074,.712,.31],[.141,.661,.16],[.178,.623,.16],
  ];
  const foot=(i,row)=>{const a=i*Math.PI*2/steps,[y,k]=row;return [Math.sin(a)*.239*k,y,.085+Math.cos(a)*.255*k];};
  const face=(i,row)=>{const a=i*Math.PI*2/steps;return unit([Math.sin(a),row[2],Math.cos(a)*.94]);};
  for(let j=1;j<rings.length;j++)for(let i=0;i<steps;i++){
   const a=rings[j-1],b=rings[j],coat=j<=4||j===7?52:50,m=j<=4?[.61,.70,.72]:j===7?[.55,.68,.71]:[.34,.46,.51];
   quad(foot(i,a),foot(i+1,a),foot(i+1,b),foot(i,b),m,coat,0,[face(i,a),face(i+1,a),face(i+1,b),face(i,b)]);
  }
  repeatSeat(baseStart);
  // Keep the centre clear behind both seats: flat floor, no rear bench.
  // The existing light follows the fixed quarter panels instead.
  const trim=[.39,.51,.55],panel=[.111,.22,.25];
  for(const q of [-1,1]){
   const profile=[
    [.476,.610,.038,.634,.044],[.53,.640,.075,.675,.141],
    [.62,.660,.111,.716,.193],[.75,.674,.151,.730,.226],
    [.88,.644,.178,.703,.267],[.99,.580,.225,.649,.310],[1.10,.488,.280,.552,.351],
   ];
   const strip=([z,inner,y,outer,high])=>[[q*(inner-.036),-.059+Math.max(0,z-.81)*.47,z],[q*inner,y*.46+.020,z],
    [q*inner,y,z],[q*(outer*.970),high-.024,z],[q*outer,high,z]];
   const L=profile.map(strip),shade=(j,k)=>unit([-q*(k<2?.84:.52),k<2?.52:.91,-.31+.60*j/(L.length-1)]);
   for(let j=1;j<L.length;j++){
    const a=L[j-1],b=L[j];
    for(let k=0;k<4;k++){
     const mat=k===3?52:k===0?47:50,c=k===3?trim:k===0?black:panel;
     const [n,o,p,r]=[shade(j-1,k),shade(j-1,k+1),shade(j,k+1),shade(j,k)];
     if(q===1)quad(a[k],a[k+1],b[k+1],b[k],c,mat,0,[n,o,p,r]);
     else quad(b[k],b[k+1],a[k+1],a[k],c,mat,0,[r,p,o,n]);
    }
    const raise=([x,y,z])=>[x-q*.013,y+.005,z];
    const lower=([x,y,z])=>[x-q*.014,y-.003,z];
    quad(raise(a[3]),raise(b[3]),lower(b[3]),lower(a[3]),edgeCyan,1.72);
   }
  }
 }
 quad([-.67,-.063,-1.12],[.67,-.063,-1.12],[.68,-.060,1.08],[-.68,-.06,1.08],black,9,0,[up,up,up,up]);
 if(near){
  const contour=[[-1.642,.063,.039,.016],[-1.56,.203,.087,-.018],[-1.44,.335,.119,-.061],
   [-1.28,.451,.143,-.088],[-1.106,.554,.167,-.080],[-.944,.616,.190,-.059],[-.806,.613,.182,-.049]];
  const deck=([z,w,y,bottom],u,lower=false)=>{
   const q=(u-3)/3,arch=1-q*q;
   return [w*q*(lower?.92:1),lower?bottom:y+.054*arch,z+(1-arch)*.014];
  };
  const c=[.105,.19,.235],seal=[.18,.27,.32];
  const n=(u,j)=>unit([(u-3)*.29,1,-.38+j*.025]);
  for(let i=1;i<contour.length;i++){
   const a=contour[i-1],b=contour[i];
   for(let k=0;k<6;k++){
    quad(deck(a,k),deck(b,k),deck(b,k+1),deck(a,k+1),c,50,0,[n(k,i),n(k,i),n(k+1,i),n(k+1,i)]);
    quad(deck(a,k,true),deck(a,k+1,true),deck(b,k+1,true),deck(b,k,true),black,47,0,Array(4).fill([0,-1,0]));
   }
   for(const k of [0,6])quad(deck(a,k),deck(b,k),deck(b,k,true),deck(a,k,true),seal,50);
  }
  for(const row of [contour[0],contour.at(-1)])for(let i=0;i<6;i++){
   const m=[0,0,row===contour[0]?-1:1];
   quad(deck(row,i),deck(row,i+1),deck(row,i+1,true),deck(row,i,true),c,50,0,[m,m,m,m]);
  }
  const middle=contour.slice(1,6).map(row=>[0,row[2]+.055,row[0]]);
  for(let i=1;i<middle.length;i++){
   const a=middle[i-1],b=middle[i],d=(p,x)=>[x,p[1]+.004,p[2]];
   quad(d(a,-.018),d(b,-.020),d(b,.020),d(a,.018),silver,52,0,[up,up,up,up]);
  }
 }else quad([-.51,.235,-1.14],[.51,.235,-1.14],[.62,.193,-.89],[-.62,.193,-.89],lining,9,0,[up,up,up,up]);

 // Short waterfall edge: the knees and shins clear the seat instead of
 // intersecting a long platform. Closed shell underneath the upholstery.
 const seatStart=faces.length,C=PEARL_CABIN_SEAT.cushion;
 cushion([[C-.042,-.111,.73],[C-.021,-.128,.92],[C-.009,-.099,1],[C-.006,.039,1],[C-.006,.21,1],[C-.011,.303,.87]],.258,fabric,51);
 if(near)cushion([[.145,-.109,.71],[.151,-.043,.98],[.143,.216,.98],[.160,.301,.86]],.258,lining,50);
 if(near)cushion([[.151,-.102,.73],[.172,-.127,.91],[.194,-.10,1]],.257,bolster,47);
 cushion([[.211,.298,.94],[.265,.316,1],[.355,.327,1],[.47,.332,.94],[.58,.341,.86],[.65,.358,.72]],.236,fabric,51);
 cushion([[.630,.364,.81],[.673,.374,1],[.724,.387,.97],[.754,.406,.72]],.144,seat,51);
 if(near)for(const q of [-1,1]){
  // Close the visible cushion and backrest sides with a soft, curved edge;
  // leave their centrelines and all passenger-contact points unchanged.
  const rails=[
   [[.188,C-.042,-.111],[.237,C-.021,-.128],[.258,C-.009,-.099],[.258,C-.006,.039],[.258,C-.006,.21],[.224,C-.011,.303]],
   [[.222,.211,.298],[.236,.265,.316],[.236,.355,.327],[.222,.47,.332],[.203,.58,.341],[.170,.65,.358]],
  ];
  for(const [j,path] of rails.entries())for(let i=1;i<path.length;i++){
   const p=([x,y,z],r)=>[q*(x-r*.012),y-(j===0?r*.033:0),z+(j===1?r*.049:0)];
   const a=path[i-1],b=path[i],n=unit([q,.15,j===1?.26:-.09]);
   quad(p(a,0),p(b,0),p(b,1),p(a,1),bolster,51,0,[n,n,n,n]);
  }
 }
 repeatSeat(seatStart);
 for(const q of [-1,1]){
  const seatDetails=faces.length,P=(x,y,z)=>[q*x,y,z];
  quad(P(.246,.199,-.071),P(.256,.199,-.067),P(.255,.198,.229),P(.245,.198,.225),piping,52);
  quad(P(.211,.244,.304),P(.222,.24,.311),P(.171,.632,.353),P(.160,.635,.346),piping,52);
  if(near){
   // Upholstery seams are small modeled stitches, not a pattern spread over other parts.
   for(let i=0;i<12;i++){
    const z=-.088+.031*i,x=.203-.029*Math.max(0,i-9)/3,y=C+.001-.005*Math.max(0,i-9)/3;
    quad(P(x,y,z),P(x+.0038,y,z),P(x+.0038,y,z+.013),P(x,y,z+.014),[.45,.56,.60],13,0,[up,up,up,up]);
   }
   for(let i=0;i<11;i++){
    const y=.267+i*.029,z=.312+.036*i/10,x=.190-.038*i/10,n=[0,0,-1];
    quad(P(x,y,z),P(x+.0039,y,z),P(x+.0039,y+.013,z+.001),P(x,y+.013,z+.001),[.45,.56,.60],13,0,[n,n,n,n]);
   }
  }
  repeatSeat(seatDetails);
  quad(P(.63,-.051,-.72),P(.656,-.051,-.72),P(.656,-.051,.78),P(.63,-.051,.78),blue,1.62,0,[up,up,up,up]);
  if(near){
   // A fine chrome bevel and spaced anti-slip inserts, flush with the step.
   const route=[[-.55,.77],[-.10,.816],[.34,.831],[.72,.800],[.86,.789]];
   for(let i=1;i<route.length;i++){
    const [z,x]=route[i-1],[t,w]=route[i];
    quad(P(x+.004,-.052,z),P(w+.004,-.052,t),P(w+.013,-.049,t),P(x+.013,-.049,z),piping,52,0,[up,up,up,up]);
   }
   for(let i=0;i<6;i++){
    const z=-.48+i*.207,x=.758+.052*Math.sin(Math.PI*i/5);
    quad(P(x-.058,-.053,z),P(x-.032,-.053,z-.015),P(x-.032,-.053,z-.003),P(x-.058,-.053,z+.012),[.23,.32,.35],50,0,[up,up,up,up]);
   }
  }
 }
 // Side trim follows the opening; curved pulls are mounted at both ends.
 for(const q of [-1,1]){
  const p=(x,y,z)=>[q*x,y,z];
  if(near)for(const [z0,z1,leaf] of [[-.51,.13,q],[.19,.78,q*2]]){
   // Complete the inner skin into the door flange, then seat the pull
   // directly within cast feet on that same moving skin.
   const skin=(u,v)=>p(.78+.06*u+(.10-.01*u)*v,.06+(.282-.006*u)*v,z0+(z1-z0)*u);
   const A=skin(0,0),B=skin(1,0),C=skin(1,1),D=skin(0,1);
   quad(A,B,C,D,lining,49,leaf);
   const flange=([x,y,z],dx)=>[x+q*dx,y-.008,z];
   quad(D,C,flange(C,.071),flange(D,.069),lining,50,leaf);
   quad(A,D,flange(D,.069),flange(A,.085),shadeDoor,49,leaf);
   quad(C,B,flange(B,.084),flange(C,.071),shadeDoor,49,leaf);
   quad(B,A,flange(A,.085),flange(B,.084),shadeDoor,49,leaf);
   const led=(u,v)=>{const [x,y,z]=skin(u,v);return [x-q*.004,y,z];};
   quad(led(.05,.941),led(.95,.941),led(.95,.968),led(.05,.968),light,1.49,leaf);
   const handle=(u,v,d)=>{const [x,y,z]=skin(u,v);return [x-q*d,y,z];};
   const pull=[[.13,.91,-.012],[.16,.875,.020],[.22,.839,.045],[.34,.83,.053],
     [.44,.855,.039],[.49,.91,-.012]];
   tube(pull.map(r=>handle(...r)),.013,champagne,50,leaf,6);
   for(const u of [.13,.49]){
    const at=(du,v,d)=>handle(u+du,v,d);
    quad(at(-.041,.868,-.01),at(.041,.868,-.01),at(.035,.927,.020),at(-.035,.927,.020),silver,52,leaf);
    quad(at(-.035,.927,.020),at(.035,.927,.020),at(.044,.961,-.009),at(-.044,.961,-.009),lining,50,leaf);
   }
  }
  if(near){
   const footStart=faces.length;
   const foot=(i,r,y)=>p(.106+Math.sin(i*Math.PI/6)*.095*r,y,-.258+Math.cos(i*Math.PI/6)*.147*r);
   for(let i=0;i<12;i++){
    quad(foot(i,1,-.060),foot(i+1,1,-.060),foot(i+1,.86,-.048),foot(i,.86,-.048),champagne,50,0,[up,up,up,up]);
    faces.push([foot(i,.86,-.048),foot(i+1,.86,-.048),foot(i,0,-.048),up,up,up,lining,47,0]);
   }
   for(let i=0;i<6;i++){
    const z=-.348+.029*i,dx=.053+.014*Math.sin(i*Math.PI/6);
    quad(p(.106-dx,-.047,z),p(.106+dx,-.047,z),p(.106+dx,-.047,z+.004),p(.106-dx,-.047,z+.004),silver,50,0,[up,up,up,up]);
   }
   repeatSeat(footStart);
   const speaker=(i,k,o)=>{const a=i*Math.PI/6,y=.18+Math.sin(a)*.051*k,z=-.34+Math.cos(a)*.105*k;return p(.795+.327*(y-.06)-o,y,z);};
   const n=unit([-q,.31,0]);
   for(let i=0;i<12;i++){
    const A=speaker(i,1,.013),B=speaker(i+1,1,.013),C=speaker(i+1,.87,.015),D=speaker(i,.87,.015);
    quad(A,B,C,D,champagne,52,q,[n,n,n,n]);
    faces.push([D,C,speaker(0,0,.016),n,n,n,lining,51,q]);
   }
   // Thin blue touch rail and warm backlit dots, integrated under the rear pull.
   for(let i=0;i<3;i++){
    const z=.315+i*.034;
    quad(p(.875,.275,z),p(.875,.275,z+.020),p(.879,.286,z+.020),p(.879,.286,z),i===2?[.92,.58,.29]:light,1.55,q*2);
   }
  }
  // Sweep the armrest from under the seat shell up to the cushioned
  // grip, then curve it into the seatback. No planar shelf or loose ends.
  if(near){
   const armStart=faces.length,arm=[[.202,.165,.069,.014],[.247,.195,-.026,.032],[.281,.267,-.137,.029],
    [.303,.351,-.211,.024],[.316,.374,-.173,.028],[.333,.383,-.082,.036],
    [.345,.386,.066,.036],[.337,.387,.191,.036],[.299,.373,.270,.035],[.211,.349,.325,.021]];
   const lip=([x,y,z,w],k)=>p(x+w*Math.cos(k*Math.PI/3),y+.020*Math.sin(k*Math.PI/3),z);
   for(let j=1;j<arm.length;j++){
    const a=arm[j-1],b=arm[j];
    for(let k=0;k<6;k++){
     const m=k<3&&j>=4&&j<=8?51:k===3||k===5?52:50,c=m===51?seat:m===52?piping:lining;
     const n=i=>unit([q*Math.cos(i*Math.PI/3),Math.sin(i*Math.PI/3),j<4?-.23:0]);
     quad(lip(a,k),lip(b,k),lip(b,k+1),lip(a,k+1),c,m,0,[n(k),n(k),n(k+1),n(k+1)]);
    }
   }
   repeatSeat(armStart);
  }
  const roofPath=[[.24,-.62],[.31,-.52],[.37,-.34],[.391,-.10],[.393,.22],[.366,.47],[.319,.64]];
  const roofRows=profiles.map(row=>half(row,1));
  const roofHeight=(x,z)=>{
   const j=profiles.findIndex(r=>r[0]>=z),a=profiles[j-1][0],b=profiles[j][0];
   const t=(z-a)/(b-a),edge=k=>curve(roofRows[j-1][k],roofRows[j][k],roofRows[Math.max(0,j-2)][k],roofRows[Math.min(j+1,13)][k],t);
   const [w,y]=edge(10),[,h]=edge(11);
   return h+(y-h)*x/w;
  };
  if(near)for(let i=1;i<roofPath.length;i++){
   const a=roofPath[i-1],b=roofPath[i],floor=[0,-1,0],N=[floor,floor,floor,floor];
   const pos=([x,z],dx,dy)=>p(x+dx,roofHeight(x+dx,z)-.014+dy,z);
   const seatInRoof=([x,z],side)=>{const X=x+side*.026;return p(X,roofHeight(X,z)-.001,z);};
   // Housing is a continuous molded recess from the lens to the roof.
   for(const sign of [-1,1]){
    const low=r=>pos(r,sign*.016,-.002);
    quad(low(a),low(b),seatInRoof(b,sign),seatInRoof(a,sign),lining,50);
   }
   quad(pos(a,-.017,-.002),pos(b,-.017,-.002),pos(b,.017,-.002),pos(a,.017,-.002),black,47,0,N);
   quad(pos(a,-.012,-.006),pos(b,-.012,-.006),pos(b,.012,-.006),pos(a,.012,-.006),amber,1.63,0,N);
   quad(pos(a,-.004,-.008),pos(b,-.004,-.008),pos(b,.004,-.008),pos(a,.004,-.008),champagneLight,1.77,0,N);
  }
  if(near){
   // Shielded footwell lamps brighten the approach without lighting the street.
   for(const z of [-.53,-.34,.11,.30]){
    quad(p(.44,-.037,z),p(.54,-.037,z),p(.54,-.037,z+.023),p(.44,-.037,z+.023),edgeCyan,1.65,0,[up,up,up,up]);
    quad(p(.457,-.035,z+.008),p(.523,-.035,z+.008),p(.523,-.035,z+.015),p(.457,-.035,z+.015),ice,1.75,0,[up,up,up,up]);
   }
  }
  // Curved floor ribs with satin-metal edge, not a rug.
  if(near)quad(p(.48,-.055,-.69),p(.53,-.055,-.69),p(.53,-.055,.52),p(.48,-.055,.52),piping,52,0,[up,up,up,up]);
 }
 // A low integrated passenger terminal leaves the continuous front glazing clear.
 const display=(x,y,z)=>[x,.234+(y-.265)*.63,z-(y-.28)*.52];
 const normal=unit([0,.826,1]),N=[normal,normal,normal,normal];
 const baseZ=-.827;
 const screen=(a,b,c,d,col,mat,lift=0)=>quad(display(a,c,baseZ+lift),display(b,c,baseZ+lift),display(b,d,baseZ+lift),display(a,d,baseZ+lift),col,mat,0,N);
 if(near){
  // Wraparound dashboard shell: above it is only the view and the glass.
  // Its face sits behind the screen and the side rings curl into the cabin.
  const cradle=[[-.59,.256,.082,-.919],[-.51,.307,.056,-.868],[-.40,.354,.052,-.833],
   [-.29,.424,.031,-.811],[-.14,.446,.024,-.811],[0,.449,.018,-.810],
   [.14,.446,.024,-.811],[.29,.424,.031,-.811],[.40,.354,.052,-.833],[.51,.307,.056,-.868],[.59,.256,.082,-.919]];
  const slab=[.124,.238,.279],trim=[.51,.63,.66],shade=[.062,.122,.153];
  const at=([x,high,low,z])=>{
   const faceY=high-.024,lowerFace=Math.min(.253,high-.083);
   const panelZ=(y)=>baseZ-(((y-.234)/.63+.265)-.28)*.52-.016;
   const rear=(y)=>Math.min(z,panelZ(y));
   return [[x,low,z-.072],[x,low+.04,z],
    [x,lowerFace,rear(lowerFace)],[x,faceY,rear(faceY)],
    [x,high,rear(high)-.020],[x,high-.013,rear(high)-.071]];
  };
  const sections=cradle.map(at);
  const n=(X,k)=>unit([X*.61,k===0?-.90:k>=4?.92:k===3?.51:.055,k===0?-.31:k>=4?.44:.98]);
  for(let j=1;j<sections.length;j++){
   const a=sections[j-1],b=sections[j];
   for(let k=0;k<5;k++){
    const i=cradle[j-1][0],x=cradle[j][0];
    quad(a[k],b[k],b[k+1],a[k+1],k===4?trim:k===0?shade:slab,k===4?52:k===0?47:50,0,[n(i,k),n(x,k),n(x,k+1),n(i,k+1)]);
   }
   quad(a[5],b[5],b[0],a[0],shade,47);
   if(j<=3||j>=8){
    const bead=r=>[r[3][0],r[3][1]-.018,r[3][2]+.007];
    const A=bead(a),B=bead(b),inner=([x,y,z])=>[x,y-.004,z+.001];
    quad(A,B,inner(B),inner(A),[.17,.55,.68],1.36);
   }
  }
  for(const j of [0,sections.length-1]){
   const r=sections[j],x=cradle[j][0],n=[Math.sign(x),0,0];
   quad(r[0],r[1],r[2],r[3],shade,47,0,[n,n,n,n]);
   quad(r[0],r[3],r[4],r[5],shade,47,0,[n,n,n,n]);
  }
  // Fixed inner bulkhead. It shares the exact lower edge of the dash
  // and ends below the floor: opening the doors never moves these parts.
  const foot=(r,j)=>[r[0][0]*.96,-.066,-.944+.075*Math.sin(Math.PI*j/10)];
  for(let j=1;j<sections.length;j++){
   const a=sections[j-1],b=sections[j],A=foot(a,j-1),B=foot(b,j);
   const na=unit([a[0][0]*-.7,.15,1]),nb=unit([b[0][0]*-.7,.15,1]);
   quad(A,B,b[0],a[0],shade,47,0,[na,nb,nb,na]);
   if(j!==5&&j!==6){
    // The LED has a dark physical recess, a blue diffuser and a fine core.
    const p=(r,dy,dz)=>[r[1][0],r[1][1]+dy,r[1][2]+dz];
    quad(p(a,-.016,.006),p(b,-.016,.006),p(b,.010,.006),p(a,.010,.006),black,47);
    quad(p(a,-.008,.009),p(b,-.008,.009),p(b,.003,.009),p(a,.003,.009),edgeCyan,1.36);
    quad(p(a,-.004,.012),p(b,-.004,.012),p(b,.000,.012),p(a,.000,.012),ice,1.74);
   }
  }
  const ledShelf=[[.34,.123,-.837],[.424,.139,-.831],[.50,.153,-.850],[.562,.161,-.888],
   [.604,.149,-.926],[.635,.117,-.944],[.655,.077,-.947],[.650,.028,-.948],[.629,-.031,-.950]];
  for(const q of [-1,1]){
   const p=(x,y,z)=>[q*x,y,z],mir=r=>p(...r),path=ledShelf.map(mir);
   // Side fillets flow from the metal shelf into the fixed front body.
   for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j],r=([x,y,z],d)=>[x-q*d,y+d*.38,z+d*.42];
    quad(r(a,-.018),r(b,-.018),r(b,.018),r(a,.018),slab,50);
    quad(r(a,.011),r(b,.011),r(b,.014),r(a,.014),light,1.59);
   }
   // Elongated recessed vent face with a rounded chrome lip and louvers.
   const plane=(u,v,d)=>p(.435+u,.239+v-.54*u,-.832-.69*u-.20*v+d);
   const out=unit([-q*.56,.17,1]),ns=Array(4).fill(out);
   const point=(i,r,d)=>plane(.077*r*Math.cos(i*2*Math.PI/9),.042*r*Math.sin(i*2*Math.PI/9),d);
   for(let k=0;k<9;k++){
    quad(point(k,1,0),point(k+1,1,0),point(k+1,.89,.011),point(k,.89,.011),silver,52,0,ns);
    faces.push([point(k,.89,.011),point(k+1,.89,.011),plane(0,0,.002),out,out,out,black,47,0]);
   }
   for(const v of [-.017,-.004,.009,.021]){
    const reach=.057*Math.sqrt(1-(v/.033)**2);
    quad(plane(-reach,v,.008),plane(reach,v,.008),plane(reach,v+.004,.009),plane(-reach,v+.004,.009),slab,50,0,ns);
   }
  }
  // Below the display, the status panel is recessed into the nose. Its
  // diffusers are ambient accents, not additional interactive controls.
  const strip=(x,y,z)=>[x,y,z+.19*Math.abs(x)];
  const row=[[-.285,.155,-.741],[-.248,.184,-.739],[0,.189,-.739],[.248,.184,-.739],[.285,.155,-.741]];
  for(let j=1;j<row.length;j++){
   const [x,y,z]=row[j-1],[u,v,w]=row[j];
   quad(strip(x,y-.024,z-.026),strip(u,v-.024,w-.026),strip(u,v+.014,w-.023),strip(x,y+.014,z-.023),lining,50);
   quad(strip(x,y-.004,z-.016),strip(u,v-.004,w-.016),strip(u,v+.002,w-.016),strip(x,y+.002,z-.016),light,1.58);
  }
  const P=(i,k,depth)=>{const t=i*Math.PI/12,soft=q=>Math.sign(q)*Math.abs(q)**.58;
   return display(.333*k*soft(Math.cos(t)),.421+.154*k*soft(Math.sin(t)),baseZ+depth);};
  const C=display(0,.421,baseZ+.009);
  for(let i=0;i<24;i++){
   quad(P(i,1,-.035),P(i+1,1,-.035),P(i+1,1,0),P(i,1,0),lining,50);
   quad(P(i,1,0),P(i+1,1,0),P(i+1,.94,.009),P(i,.94,.009),silver,52,0,N);
   faces.push([P(i,.94,.009),P(i+1,.94,.009),C,normal,normal,normal,[.048,.099,.126],4.14,0]);
  }
  // Dark instrument bedding is bonded to the console, with a low trim.
  screen(-.287,.287,.220,.273,[.12,.22,.27],49,-.034);
  screen(-.253,.253,.263,.270,[.27,.52,.63],52,.007);
  const ink=[.55,.89,.91],amber=[.98,.66,.37],mute=[.235,.52,.58],depth=.0125;
  const ui=(x0,x1,y0,y1,col,mat=1.43)=>screen(x0,x1,y0,y1,col,mat,depth);
  const line=(x,y,u,v,w,col,mat=1.46)=>{
   const dx=u-x,dy=v-y,l=Math.hypot(dx,dy)||1,d=w*dy/l,h=w*dx/l;
   quad(display(x-d,y+h,baseZ+depth),display(u-d,v+h,baseZ+depth),display(u+d,v-h,baseZ+depth),display(x+d,y-h,baseZ+depth),col,mat,0,N);
  };
  const glyph={E:[7,4,6,4,7],C:[7,4,4,4,7],H:[5,5,7,5,5],O:[7,5,5,5,7],
    V:[5,5,5,5,2],L:[4,4,4,4,7],P:[7,5,7,4,4],R:[7,5,7,6,5],T:[7,2,2,2,2],Q:[7,5,5,7,1],U:[5,5,5,5,7],A:[2,5,7,5,5],I:[7,2,2,2,7]};
  const label=(str,x,y,d,col,mat)=>{
   for(const g of str){
    glyph[g].forEach((row,j)=>{
     for(let k=0;k<3;k++){
      if(!(row&(4>>k)))continue;
      let end=k+1;while(end<3&&(row&(4>>end)))end++;
      ui(x+k*d,x+end*d-.001,y-j*d,y-j*d+d-.001,col,mat);k=end-1;
     }
    });x+=4*d;
   }
  };
  label('ECHO',-.266,.540,.009,ink,1.55);
  ui(-.273,.273,.499,.5005,mute);
  // Schematic of a service route; not a claimed geospatial live map.
  for(const y of [.318,.352,.386,.420,.454,.488])ui(-.266,.075,y,y+.0014,[.078,.23,.30],.28);
  for(const x of [-.26,-.21,-.16,-.11,-.06,-.01,.04])ui(x,x+.0009,.313,.485,[.078,.23,.30],.28);
  const track=[[-.25,.342],[-.19,.369],[-.122,.365],[-.078,.437],[-.012,.446],[.060,.473]];
  for(let i=1;i<track.length;i++)line(...track[i-1],...track[i],.0036,[.20,.77,.90]);
  for(const [x,y] of track.filter((_,i)=>i%2===0))ui(x-.009,x+.009,y-.009,y+.009,ink,1.63);
  ui(.088,.090,.313,.490,mute);
  ui(.105,.273,.406,.4075,mute);
  ui(.106,.273,.345,.3465,mute);
  // The display switches between authentic vehicle phases; the charge bars
  // show the actual taxi percentage in four coarse intervals.
  label('VOL',.116,.463,.008,ink,2.71);
  label('PORTE',.116,.463,.008,ink,2.72);
  label('QUAI',.116,.463,.008,ink,2.73);
  for(let i=0;i<4;i++)ui(.116+i*.037,.143+i*.037,.366,.393,ink,2.80+i*.01);
  for(let i=0;i<5;i++)ui(.114+i*.03,.128+i*.03,.322,.329,i<3?mute:amber,i<3?.50:1.25);
  ui(-.254,.264,.292,.296,[.23,.52,.57],.52);
 }else{
  screen(-.26,.26,.238,.385,silver,50);
  screen(-.242,.242,.251,.372,black,47,.003);
  screen(-.178,.173,.305,.312,[.17,.66,.93],1.56,.006);
 }
 return faces;
}
const pearlTaxi=[];
// Stretch the glazed upper cell without shifting the sill, floor or cabin.
export function pearlRoofRise(y){return y<=.48?0:.112*Math.min(1,(y-.48)/.50);}

function taxiSurfaceUV([x,y,z],m,n){
 const quant=v=>Math.round(Math.max(0,Math.min(511,v)));
 const h=Math.abs(n[1])>.71,front=!h&&Math.abs(n[2])>Math.abs(n[0]);
 const u=front?x+1.66:z+1.67,v=h?x+.98:y+.64;
 return 64+(m-23)*262144+quant(u*150)*512+quant(v*260);
}
function drawPearlTaxi(tri,v,paint){
 const near=v.detail===true,mesh=pearlTaxi[+near]??=makePearlTaxi(near);
 const c=Math.cos(v.yaw),s=Math.sin(v.yaw),open=Number.isFinite(v.dock?.open)?clamp01(v.dock.open):0;
 const offset=.202*ease(Math.min(1,open*2.6)),slide=.69*ease(clamp01((open-.20)/.8));
 const transform=([x,y,z],leaf,vector)=>{
  if(leaf&&!vector){x+=Math.sign(leaf)*offset;z+=Math.abs(leaf)===1?-slide:slide;}
  return [x*c-z*s+(vector?0:v.x),y+(vector?0:v.y+pearlRoofRise(y)),x*s+z*c+(vector?0:v.z)];
 };
 const bright=['pickup','landing','pickup_descent','flight'].includes(v.phase),low=v.charge<24;
 for(const [a,b,e,na,nb,ne,col,mat,leaf] of mesh){
  const indicator=mat===1.84,headlamp=mat===1.83,reading=mat>=2.71&&mat<=2.73,cell=mat>=2.8&&mat<2.84;
  const docked=open>.45&&!['flight','return'].includes(v.phase);
  const readState=docked?2.72:['flight','approach','pickup_hold','pickup_descent','land_hold','return'].includes(v.phase)?2.71:2.73;
  if(reading&&mat!==readState)continue;
  const charge=Number.isFinite(v.charge)?Math.max(0,Math.min(100,v.charge)):0;
  const on=cell&&charge>0&&charge>Math.round((mat-2.8)*100)*25;
  const body=mat===53&&paint.body?(col[1]>.4?paint.roof:paint.body):col;
  tri(transform(a,leaf,false),transform(b,leaf,false),transform(e,leaf,false),
   [transform(na,0,true),transform(nb,0,true),transform(ne,0,true)],
   indicator?(low?[1,.37,.105]:bright?[.34,.78,1]:[.12,.25,.38]):headlamp?(bright?[.69,.86,1]:[.27,.34,.4]):cell?(on?(low?[.96,.55,.25]:col):[.098,.21,.25]):body,
   indicator?(bright?1.76:.85):headlamp?(bright?1.81:47):reading?1.69:cell?(on?1.61:.48):mat===53?paint.material:mat,
   mat>=49&&mat<=51?[a,b,e].map(p=>taxiSurfaceUV(p,mat,na)):undefined);
 }
 // Two fixed rails and captured telescopic runners per panel. Runners
 // terminate on the moving leaf; they are never left behind as it moves.
 const track=[.070,.093,.119],steel=[.47,.54,.58];
 function beam(a,b,w,h,color,material=47){
  const dx=b[0]-a[0],dz=b[2]-a[2],d=Math.hypot(dx,dz)||1;
  const p=(v,k,j)=>transform([v[0]+dz*w*k/d,v[1]+h*j,v[2]-dx*w*k/d],0,false);
  const v=[p(a,1,-1),p(b,1,-1),p(b,1,1),p(a,1,1),p(a,-1,-1),p(b,-1,-1),p(b,-1,1),p(a,-1,1)];
  for(const [a,b,c,d] of [[0,1,2,3],[5,4,7,6],[3,2,6,7],[4,5,1,0],[4,0,3,7],[1,5,6,2]]){
   const A=v[a],B=v[b],C=v[c],D=v[d],u=B.map((x,i)=>x-A[i]),w=C.map((x,i)=>x-A[i]);
   const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...n)||1;
   const N=n.map(x=>x/l);tri(A,B,C,[N,N,N],color,material);tri(A,C,D,[N,N,N],color,material);
  }
 }
 if(v.transfer&&v.dock?.ready&&!v.dock.balcony){
  const {side,deck}=v.transfer;
  if((side===1||side===-1)&&deck>=-1.47&&deck<=-.05){
   const q=side,y=deck-.022;
   beam([q*1.39,y,-.49],[q*1.39,y,.225],.342,.026,[.13,.21,.27],50);
   beam([q*1.695,y+.030,-.46],[q*1.695,y+.030,.197],.013,.007,[.28,.73,1],1.57);
   for(const z of [-.417,.157]){
    beam([q*.70,-.17,z],[q*1.015,y-.057,z],.023,.023,steel);
    beam([q*1.015,y-.057,z],[q*1.415,y-.055,z],.023,.026,track);
   }
  }
 }
 for(const q of [-1,1]){
  beam([q*.710,.933,-.48],[q*.731,.929,.76],.040,.036,track);
  beam([q*.710,-.091,-.54],[q*.766,-.076,.80],.048,.039,track,47);
  if(near){
   // The fixed metal fascias overlap the channel, with light nested in each lip.
   // They never move with the leaf or intrude into the passenger opening.
   const warm=[1,.66,.29],core=[1,.84,.52];
   const rails=[
    [[.712,.921,-.48],[.725,.919,.08],[.745,.916,.74]],
    [[.724,-.074,-.54],[.753,-.067,.08],[.768,-.063,.79]],
   ];
   for(const [row,path] of rails.entries())for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i];
    const rail=([x,y,z],w,d)=>[q*(x+w),y+d,z];
    beam(rail(a,.027,0),rail(b,.027,0),.024,.027,steel,50);
    const y=row===1 ? .016 : -.017;
    const lightStrip=(lip,half,color,material)=>{
     const A=transform(rail(a,lip,y-half),0,false),B=transform(rail(b,lip,y-half),0,false),
      C=transform(rail(b,lip,y+half),0,false),D=transform(rail(a,lip,y+half),0,false);
     const n=[q*c,0,q*s];
     tri(A,B,C,n,color,material);tri(A,C,D,n,color,material);
    };
    lightStrip(.060,.006,warm,1.91);
    lightStrip(.063,.002,core,1.92);
   }
   // Static end brackets visibly tie the tracks to the body on both sides.
   for(const [z,x] of [[-.47,.726],[.74,.748]]){
    beam([q*(x-.047),.909,z],[q*(x+.057),.921,z+.016],.042,.019,steel,50);
    beam([q*(x-.041),-.103,z],[q*(x+.068),-.074,z+.016],.043,.023,steel,50);
   }
  }
  for(const [base,isFront] of [[-.22,true],[.50,false]]){
   const end=base+(isFront?-slide:slide),carriage=Math.max(-.46,Math.min(.72,end)),sy=isFront?-.071:-.036;
   beam([q*.741,.916,carriage],[q*(.802+offset),.908,end],.022,.015,steel,47);
   beam([q*.735,.916,carriage-.039],[q*.735,.916,carriage+.039],.035,.021,track);
   beam([q*.751,-.073,carriage],[q*(.912+offset),sy,end-.055],.021,.016,steel);
  }
 }

 return true;
}

function drawTaxiEcho(tri,v,roof,depth){
 if(!Number.isFinite(v.echoPhase)||!['aero-1','aero-2','aero-3'].includes(v.id))return;
 const x=v.x-depth*Math.sin(v.yaw),z=v.z+depth*Math.cos(v.yaw),y=v.y+roof;
 const center=[x,y+.002,z],normal=[0,1,0],rim=[.40,.54,.57],mount=[.14,.22,.26];
 const ring=(i,r,h)=>[x+Math.sin(i*Math.PI/8)*r,y+h,z+Math.cos(i*Math.PI/8)*r];
 for(let i=0;i<16;i++){
  tri(center,ring(i,.080,.002),ring(i+1,.080,.002),normal,mount,50);
  tri(ring(i,.080,.002),ring(i,.112,0),ring(i+1,.112,0),normal,rim,52);
  tri(ring(i,.080,.002),ring(i+1,.112,0),ring(i+1,.080,.002),normal,rim,52);
 }
 drawEchoProjection({tri},{x,y:y+.181,z,scale:.103},v.echoPhase);
}
export function drawFlightPod({tri},v){
 if(typeof tri!=='function'||![v?.x,v?.y,v?.z,v?.yaw].every(Number.isFinite))return false;
 if(v.id==='cargo-1')return drawCargoPod(tri,v);
 const paint=Object.hasOwn(taxiPaint,v.id)?taxiPaint[v.id]:null;
 if(!paint)return false;
 drawPearlTaxi(tri,v,paint);
 drawTaxiEcho(tri,v,.983+pearlRoofRise(.983),.055);
 return true;
}
export function taxiApproachSide(point,vehicle){
 if(![point?.x,point?.z,vehicle?.x,vehicle?.z,vehicle?.yaw].every(Number.isFinite))return null;
 const x=(point.x-vehicle.x)*Math.cos(vehicle.yaw)+(point.z-vehicle.z)*Math.sin(vehicle.yaw);
 return x>.42?'right':x<-.42?'left':null;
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
