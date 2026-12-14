// Player-only posture. No saved state, rewards, simulation clock or NPC mutations.
export const PLAYER_RADIUS = .32;
export const PLAYER_APPROACH_RADIUS = .75;
export const MAX_SEAT_DISTANCE = 1.6;
export const STANDING_EYE_HEIGHT = 1.68;
const EPS = 1e-7;
const point = p => ({x:p.x,z:p.z});
const finite = p => !!p && Number.isFinite(p.x) && Number.isFinite(p.z);
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const copy = value => value == null ? null : JSON.parse(JSON.stringify(value));

export function sweptSeatCollision(a,b,c,radius=PLAYER_RADIUS){
 if(!finite(a)||!finite(b)||!finite(c)||!Number.isFinite(c.w)||!Number.isFinite(c.d)||c.w<=0||c.d<=0)return true;
 let near=0,far=1;
 for(const [axis,size]of [['x','w'],['z','d']]){
  const lo=c[axis]-c[size]/2-radius+EPS,hi=c[axis]+c[size]/2+radius-EPS,delta=b[axis]-a[axis];
  if(Math.abs(delta)<EPS){if(a[axis]<=lo||a[axis]>=hi)return false;}
  else{const t1=(lo-a[axis])/delta,t2=(hi-a[axis])/delta;near=Math.max(near,Math.min(t1,t2));far=Math.min(far,Math.max(t1,t2));if(near>far)return false;}
 }
 return near<=1&&far>=0;
}
function segmentDistance(a,b,p){const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz,t=l?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/l)):0;return Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t);}
function solidId(c,i){return c.id??i;}
export function seatingPathClear(context,a,b=a,ignoreId=null,{bodies=true,radius=PLAYER_RADIUS}={}){
 if(!context||!finite(a)||!finite(b))return false;
 if((context.colliders||[]).some((c,i)=>solidId(c,i)!==ignoreId&&sweptSeatCollision(a,b,c,radius)))return false;
 // The host also knows exterior boundaries/buildings. Small samples plus the
 // full swept AABB test above preserve narrow furniture and wall collisions.
 const steps=Math.max(1,Math.ceil(distance(a,b)/.05));
 for(let i=0;i<=steps;i++){
  const p={x:a.x+(b.x-a.x)*i/steps,z:a.z+(b.z-a.z)*i/steps};
  if(Number.isFinite(context.width)&&Math.abs(p.x)>context.width/2-radius)return false;
  if(Number.isFinite(context.depth)&&Math.abs(p.z)>context.depth/2-radius)return false;
  if(context.isPositionSafe&&context.isPositionSafe(p.x,p.z,radius,ignoreId)!==true)return false;
 }
 return !bodies||(context.actors||[]).every(n=>!finite(n)||segmentDistance(a,b,n)>=PLAYER_RADIUS+.31+EPS);
}
function getSeat(context,id){return context?.seats?.find(s=>s.id===id&&finite(s)&&finite(s.approach));}
function occupied(context,seat){return (context.actors||[]).some(n=>(!!seat.stationId&&n.activityStationId===seat.stationId)||n.seatId===seat.id||(finite(n)&&distance(n,seat)<.72));}
function validSupport(context,seat){return (context.colliders||[]).some((c,i)=>solidId(c,i)===seat.colliderId&&sweptSeatCollision(seat,seat,c,0));}
const error=(code,message)=>({ok:false,code,message});

export function createPlayerSeating({player,getContext}){
 let state=null;
 function context(){const ctx=getContext();if(state&&state.scene!==ctx?.key)state=null;return ctx;}
 function status(id){
  const ctx=context(),seat=getSeat(ctx,id);
  if(state)return error('seated','Vous êtes déjà assise. Levez-vous pour changer de place.');
  if(!seat||ctx.authorized===false||!validSupport(ctx,seat))return error('unavailable','Cette assise n’est pas disponible ici.');
  if(occupied(ctx,seat))return error('occupied','Cette place est occupée ou réservée à une personne qui arrive.');
  if(!finite(player)||distance(player,seat.approach)>PLAYER_APPROACH_RADIUS||distance(player,seat)>MAX_SEAT_DISTANCE)return error('approach','Rejoignez le devant de cette assise à pied, puis utilisez F.');
  const fit=seat.sanitary?{radius:.22}:undefined;
  if(!seatingPathClear(ctx,player,player,null,fit)||!seatingPathClear(ctx,seat,player,seat.colliderId,fit)||!seatingPathClear(ctx,seat,seat.approach,seat.colliderId,fit)||!seatingPathClear(ctx,seat.approach,seat.approach,null,fit))return error('blocked','Le passage ou la place pour vous relever est bloqué.');
  return {ok:true,seat:copy(seat),scene:ctx.key};
 }
 function assess(preferredId=null){
  const ctx=context();
  if(state)return {scene:ctx.key,reason:'seated',seat:null};
  if(preferredId){
   const seat=getSeat(ctx,preferredId);
   if(!seat||ctx.authorized===false||!validSupport(ctx,seat)||!finite(player)||distance(player,seat.approach)>8)
    return {scene:ctx?.key,reason:'unsupported',seat:null};
   const r=status(preferredId);
   if(r.ok)return {scene:ctx.key,reason:'ready',seat:r.seat};
   if(r.code==='occupied')return {scene:ctx.key,reason:'occupied',seat:null};
   if(r.code==='approach'&&seatingPathClear(ctx,player,seat.approach)&&seatingPathClear(ctx,seat.approach,seat,seat.colliderId))
    return {scene:ctx.key,reason:'approach',seat:copy(seat)};
   return {scene:ctx.key,reason:'blocked',seat:null};
  }
  const candidates=(ctx?.seats||[]).filter(s=>finite(s)&&finite(s.approach)&&distance(player,s.approach)<=8).sort((a,b)=>distance(player,a.approach)-distance(player,b.approach));
  const verified=candidates.filter(s=>ctx.authorized!==false&&validSupport(ctx,s));
  let best=null,hasOccupied=false,hasBlocked=false;
  for(const seat of verified){
   const probe=status(seat.id);
   if(probe.ok)return {scene:ctx.key,reason:'ready',seat:copy(seat)};
   if(probe.code==='occupied'){hasOccupied=true;continue;}
   if(probe.code==='approach'&&seatingPathClear(ctx,player,seat.approach)&&
    seatingPathClear(ctx,seat.approach,seat,seat.colliderId)){best??=seat;continue;}
   hasBlocked=true;
  }
  return {scene:ctx?.key,reason:best?'approach':hasBlocked?'blocked':hasOccupied?'occupied':'unsupported',seat:copy(best)};
 }
 function sit(id){
  const result=status(id);if(!result.ok)return result;
  const seat=result.seat;
  state={scene:result.scene,seat,returnPoint:point(player)};
  Object.assign(player,point(seat));if(Number.isFinite(seat.yaw))player.yaw=seat.yaw;
  return {ok:true,seat:copy(seat),message:'Vous êtes assise. F ou un déplacement pour vous relever. Le sac reste accessible avec Tab.'};
 }
 function standUp(){
  const ctx=context();if(!state)return {ok:true,changed:false};
  const seat=state.seat;
  const candidates=[state.returnPoint,seat.exit,seat.approach,...(seat.exits||[])].filter(finite);
  const fit=seat.sanitary?{radius:.22}:undefined;
  const target=candidates.find(p=>distance(player,p)<=MAX_SEAT_DISTANCE&&seatingPathClear(ctx,p,p,null,fit)&&seatingPathClear(ctx,player,p,seat.colliderId,fit));
  if(!target)return error('blocked-exit','Quelqu’un ou un obstacle bloque votre sortie. Attendez que le passage se libère, puis réessayez.');
  Object.assign(player,point(target));state=null;return {ok:true,changed:true,message:'Vous êtes debout.'};
 }
 return Object.freeze({status,assess,sit,standUp,reset(){state=null;},sync(){context();},get seated(){return !!state;},get state(){return copy(state);},get eyeHeight(){return state?Math.max(.8,Math.min(1.3,Number(state.seat.eyeHeight)||1.1)):STANDING_EYE_HEIGHT;},get restorePoint(){return state?copy(state.returnPoint):null;}});
}

// Only geometrically verified seats in selected shared rooms are enabled.
// The existing station allocator remains authoritative for NPC reservations.
export function interiorPlayerSeats(room){
 if(!room||!['cafe','cantine','bibliotheque','bar','cinema','gare'].includes(room.venueId))return [];
 const ctx={colliders:room.colliders||[],width:room.width,depth:room.depth};
 return (room.activityStations||[]).filter(s=>Number.isInteger(s.supportCollider)&&s.seatHeight&&s.pose?.startsWith('sit')).flatMap(s=>{
  const collider=ctx.colliders[s.supportCollider];if(!collider)return [];
  const id='player-'+s.id,seat={id,label:room.venueId==='cantine'?'Place sur le banc':room.venueId==='bibliotheque'?'Siège de lecture':room.venueId==='bar'?'Siège du Virage':room.venueId==='cinema'?'Fauteuil du cinéma':room.venueId==='gare'?'Banc du centre d’approvisionnement':'Siège du café',x:s.x,z:s.z,yaw:Math.PI-(s.heading||0),eyeHeight:Math.min(1.25,s.seatHeight+.68),stationId:s.id,colliderId:s.supportCollider,...(s.movable===true?{movable:true}: {})};
  const exits=[];
  // Prefer a short lateral/backward approach rather than crossing the table.
  for(const reach of [.72,.95,1.2])for(let i=0;i<16;i++){
   const angle=(s.heading||0)+Math.PI+i*Math.PI/8,p={x:s.x+Math.sin(angle)*reach,z:s.z+Math.cos(angle)*reach};
   if(seatingPathClear(ctx,p)&&seatingPathClear(ctx,seat,p,s.supportCollider))exits.push(p);
  }
  if(!exits.length)return [];
  return [{...seat,approach:exits[0],exit:exits[0],exits}];
 });
}
