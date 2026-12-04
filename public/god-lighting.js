// Pilot: the adjustable ambient circuit in the public Galerie des reflets.
// The simulation owns intensity, the renderer owns pixels, and a change of
// intensity is never itself evidence that someone saw more or less light.
export const GOD_LIGHTING_LEVELS=Object.freeze(['Faible','Normale','Forte']);
export const GOD_LIGHTING_FACTORS=Object.freeze([.62,1,1.36]);
const roomPattern=/^building-\d{1,3}:venue:galerie$/;
const isRoom=roomId=>typeof roomId==='string'&&roomPattern.test(roomId);
const levelValid=n=>Number.isInteger(n)&&n>=0&&n<GOD_LIGHTING_LEVELS.length;
const revisionValid=n=>Number.isInteger(n)&&n>=0&&n<1e9;
const modes=new Set(['webgl','compatibility']);
const finiteLuma=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=255;
const viewValid=n=>typeof n==='string'&&n.length>0&&n.length<=160&&/^[a-z0-9:.,_+|-]+$/i.test(n);
const stable={level:1,revision:0,factor:1};
const REPEATED_NO_EFFECT=3;
const MAX_COMPARISON_SECONDS=35;
export const supportsGodLighting=({roomId,venueId}={})=>venueId==='galerie'&&isRoom(roomId);
export const GALLERY_LAMPS=Object.freeze([
 Object.freeze({id:'left',label:'Lampe gauche',x:-1.15,y:2.75,z:-9.25,color:Object.freeze([1,.56,.22])}),
 Object.freeze({id:'right',label:'Lampe droite',x:1.15,y:2.75,z:-9.25,color:Object.freeze([.22,.71,1])}),
]);
// Bind a spoken request to one fixture and a specific setting. No dialogue
// text, even a model reply, can directly mutate the light.
function lightRequestWords(value){
 if(typeof value!=='string'||value.length>700)return null;
 const q=value.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[’']/g,' ');
 return /\b(?:pas|jamais|sais|imagine|pourquoi|comment)\b/.test(q)?null:q;
}
function lightRequestLevels(q){
 const up=/\b(?:monte|monter|montes|augmente|augmenter|augmentes|eclaircis|eclaircir|plus fort[e]?)\b/.test(q);
 const down=/\b(?:baisse|baisser|baisses|diminue|diminuer|tamiser|tamise|moins fort[e]?)\b/.test(q);
 const explicit=/\b(?:mets?|mettre|regle|regler|passe|passer|essaye|essayer|essaie|essai)\b/.test(q);
 const weak=explicit&&/\b(?:faible|bas|basse)\b/.test(q),normal=explicit&&/\b(?:normal[e]?|moyen[ne]{0,2})\b/.test(q),strong=explicit&&/\b(?:fort[e]?|haut[e]?|maximum)\b/.test(q);
 return new Set([...(down||weak?[0]:[]),...(normal?[1]:[]),...(up||strong?[2]:[])]);
}
export function galleryAmbientIntent(value){
 const q=lightRequestWords(value);
 if(!q||!/\b(?:eclairage|lumiere) (?:general[e]?|ambiant[e]?|d ambiance)\b/.test(q)||/\b(?:lampe|projecteur|gauche|droite|orange|bleue?)\b/.test(q))return null;
 const levels=lightRequestLevels(q);
 if(!levels.size)return null;
 if(levels.size!==1)return {kind:'clarify'};
 if(/\b(?:essai|essaye|essayer|essaie|temporaire(?:ment)?|pour voir|pour la seance|un instant)\b/.test(q))return {kind:'persistent-only'};
 return {kind:'offer',level:[...levels][0]};
}
export function galleryAmbientDispute(value){
 if(typeof value!=='string'||value.length>700)return false;
 const q=value.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[’']/g,' ');
 return /\b(?:eclairage|lumiere) (?:general[e]?|ambiant[e]?|d ambiance)\b/.test(q)&&
  !/\b(?:lampe|projecteur|gauche|droite|orange|bleue?|si|peut etre|comment|pourquoi)\b/.test(q)&&
  /\b(?:pas de difference|aucune difference|reste pareil(?:le)?|n a pas change|a pas change|ne change pas|n a rien change|a rien change|pas d effet|aucun effet|toujours pareil(?:le)?|est identique)\b/.test(q);
}
export function galleryLampIntent(value){
 const q=lightRequestWords(value);
 if(!q||!/\b(?:lampe|lumiere|projecteur)\b/.test(q))return null;
 const left=/\b(?:gauche|orange)\b/.test(q),right=/\b(?:droite|bleue?)\b/.test(q);
 const levels=lightRequestLevels(q);
 if(!levels.size)return null;
 if(left===right||levels.size!==1)return {kind:'clarify'};
 return {kind:'offer',lampId:left?'left':'right',level:[...levels][0],
  temporary:/\b(?:essai|essaye|essayer|essaie|temporaire(?:ment)?|pour voir|pour la seance|un instant)\b/.test(q)};
}
export function offerGalleryLamp(state,ctx,intent){
 if(intent?.kind!=='offer'||!levelValid(intent.level))return null;
 const before=state.lampSetting({...ctx,lampId:intent.lampId});
 if(!before)return null;
 if(intent.temporary?(before.sessionId!==null||before.preference===intent.level):(before.preference===intent.level&&before.sessionId===null))return null;
 return Object.freeze({roomId:ctx.roomId,lampId:intent.lampId,level:intent.level,temporary:intent.temporary===true,
  expectedRevision:before.revision,expectedSessionId:before.sessionId});
}
export function confirmGalleryLamp(state,ctx,offer){
 if(!offer||ctx.permitted!==true||!supportsGodLighting(ctx)||ctx.roomId!==offer.roomId)return null;
 const before=state.lampSetting({...ctx,lampId:offer.lampId});
 const after=state.setLamp({...offer,roomId:ctx.roomId,venueId:ctx.venueId,permitted:true});
 return after?{before,after}:null;
}
export const GALLERY_LIGHT_OFF=Object.freeze([0,0]);
const lampPower=[.14,.48,.98];
export function galleryLightPowers(state,ctx){
 if(!supportsGodLighting(ctx))return GALLERY_LIGHT_OFF;
 return GALLERY_LAMPS.map(lamp=>lampPower[state.lampSetting({...ctx,lampId:lamp.id}).level]);
}
// The fixtures are aimed at the opaque rear display wall. Use one
// finite footprint for each source; the light must not bleed into the
// other fixture's display or appear in neighbouring rooms.
const beamCenter=1.93,beamWidth=1.08,beamHeight=1.35,beamFront=-8.95,beamDepth=.75;
const beamEdge=(x,y,z,nz,lamp)=>{
 const dx=(x-lamp.x)/beamWidth,dy=(y-beamCenter)/beamHeight,dz=(z-beamFront)/beamDepth;
 return Math.max(0,1-dx*dx-dy*dy-dz*dz)*Math.max(0,nz);
};
export function gallerySurfaceLight(x,y,z,nz,powers){
 if(z>-8.2||z<-9.7||nz<=0)return [0,0,0];
 const contribution=GALLERY_LAMPS.map((lamp,i)=>Math.pow(beamEdge(x,y,z,nz,lamp),2)*powers[i]);
 return [0,1,2].map(c=>GALLERY_LAMPS[0].color[c]*contribution[0]+GALLERY_LAMPS[1].color[c]*contribution[1]);
}
const glFloat=n=>Number(n).toFixed(3);
const glVec=v=>'vec3('+v.map(glFloat).join(',')+')';
export const GALLERY_LIGHT_GLSL=`
float galleryBeam(vec3 p,vec3 n,float x){
 vec3 d=(p-vec3(x,${glFloat(beamCenter)},${glFloat(beamFront)}))/${glVec([beamWidth,beamHeight,beamDepth])};
 float edge=max(0.,1.-dot(d,d))*max(0.,n.z);return edge*edge;
}
vec3 galleryLight(vec3 p,vec3 n,vec2 power){
 if(power.x+power.y<=0.||p.z>-8.2||p.z<-9.7||n.z<=0.)return vec3(0.);
 return ${glVec(GALLERY_LAMPS[0].color)}*power.x*galleryBeam(p,n,${glFloat(GALLERY_LAMPS[0].x)})+
        ${glVec(GALLERY_LAMPS[1].color)}*power.y*galleryBeam(p,n,${glFloat(GALLERY_LAMPS[1].x)});
}
`;
const lampIds=new Set(GALLERY_LAMPS.map(x=>x.id));
const validLampRows=rows=>Array.isArray(rows)&&rows.length<=2&&new Set(rows.map(r=>r?.id)).size===rows.length&&
 rows.every(r=>r&&Object.keys(r).sort().join(',')==='id,level,revision'&&lampIds.has(r.id)&&levelValid(r.level)&&revisionValid(r.revision)&&r.revision>0);
export function drawGalleryLamps(state,ctx,box){
 if(!supportsGodLighting(ctx))return;
 for(const lamp of GALLERY_LAMPS){
  const applied=state.lampSetting({...ctx,lampId:lamp.id}),f=GOD_LIGHTING_FACTORS[applied.level];
  const {x,y,z}=lamp,c=lamp.color.map(n=>n*[.38,.66,.92][applied.level]);
  box(x,y,z,.77,.21,.2,[.14,.18,.19],4);
  box(x,y-.035,z+.115,.62,.074,.023,c,.82*f);
  box(x,y-.108,z+.02,.55,.026,.16,c,.72*f);
 }
}
// The first measured boost is a bounded calibration, not continuous load.
const trialBudget=Object.freeze({before:{reserve:100,lighting:0,heat:0},after:{reserve:94,lighting:4,heat:2}});
const validEnergyMinute=m=>Number.isInteger(m)&&m>=0&&m<=1e8;
const energyReceiptValid=r=>r&&Object.keys(r).sort().join(',')==='delta,minute,mode,revision,roomId'&&
 isRoom(r.roomId)&&revisionValid(r.revision)&&r.revision>0&&validEnergyMinute(r.minute)&&modes.has(r.mode)&&finiteLuma(r.delta)&&r.delta>=5;
export function validateGodLighting(saved){
 if(!saved||!['room,version','lamps,room,version','energy,room,version','energy,lamps,room,version'].includes(Object.keys(saved).sort().join(','))||saved.version!==1)return false;
 if(Object.hasOwn(saved,'lamps')&&(!saved.lamps||Object.keys(saved.lamps).sort().join(',')!=='roomId,rows'||!isRoom(saved.lamps.roomId)||!validLampRows(saved.lamps.rows)))return false;
 const row=saved.room;
 if(Object.hasOwn(saved,'energy')&&(!energyReceiptValid(saved.energy)||!row||
   row.roomId===saved.energy.roomId&&row.revision<saved.energy.revision))return false;
 return row===null||!!(row&&Object.keys(row).sort().join(',')==='level,revision,roomId'&&isRoom(row.roomId)&&levelValid(row.level)&&revisionValid(row.revision));
}

export function createGodLighting(saved){
 const valid=validateGodLighting(saved);
 let room=valid&&saved.room?{...saved.room}:null;
 let energy=valid&&saved.energy?{...saved.energy}:null;
 let lampRoom=valid?saved.lamps?.roomId:null;
 const lamps=new Map(valid?(saved.lamps?.rows||[]).map(r=>[r.id,{...r}]):[]);
 const sessions=new Map();let nextLampSession=1;
 const validLamp=ctx=>supportsGodLighting(ctx)&&lampIds.has(ctx.lampId);
 function lampSetting(ctx={}){
  if(!validLamp(ctx))return null;
  const row=lampRoom===ctx.roomId?lamps.get(ctx.lampId):null,session=sessions.get(ctx.lampId);
  const revision=row?.revision??0,preference=row?.level??1;
  const active=session?.roomId===ctx.roomId&&session.base===revision?session:null;
  return {level:active?.level??preference,preference,revision,sessionId:active?.id??null};
 }
 function setLamp(ctx={}){
  if(ctx.permitted!==true||!validLamp(ctx)||!levelValid(ctx.level))return null;
  const before=lampSetting(ctx);
  if(ctx.expectedRevision!==before.revision||ctx.expectedSessionId!==before.sessionId)return null;
  if(ctx.temporary===true){
   if(before.sessionId!==null||before.preference===ctx.level)return null;
   sessions.set(ctx.lampId,{id:nextLampSession++,roomId:ctx.roomId,base:before.revision,level:ctx.level});
  }else{
   if(before.revision>=1e9-1||(before.preference===ctx.level&&before.sessionId===null))return null;
   if(lampRoom!==ctx.roomId){lamps.clear();lampRoom=ctx.roomId;for(const [id,s] of sessions)if(s.roomId!==ctx.roomId)sessions.delete(id);}
   sessions.delete(ctx.lampId);
   lamps.set(ctx.lampId,{id:ctx.lampId,level:ctx.level,revision:before.revision+1});
  }
  return lampSetting(ctx);
 }
 function endLampSession(ctx={}){
  if(ctx.permitted!==true||!validLamp(ctx))return null;
  const current=lampSetting(ctx);
  if(current.sessionId===null||current.sessionId!==ctx.sessionId||current.revision!==ctx.expectedRevision)return null;
  sessions.delete(ctx.lampId);
  return lampSetting(ctx);
 }
 // Runtime observations are not saved: a reload (or a moved camera) cannot
 // turn a stale reference frame into proof on a new scene.
 let baseline=null,pending=null,result=null,queued=null,nextCommandId=1;
 function setting(ctx){
  if(!supportsGodLighting(ctx)||room?.roomId!==ctx.roomId)return {...stable};
  return {level:room.level,revision:room.revision,factor:GOD_LIGHTING_FACTORS[room.level]};
 }
 function request(ctx={}){
  if(!supportsGodLighting(ctx))return {ok:false,reason:'unsupported'};
  if(ctx.permitted!==true)return {ok:false,reason:'not-permitted'};
  if(!levelValid(ctx.level))return {ok:false,reason:'invalid-level'};
  const before=setting(ctx);
  if(before.revision!==ctx.expectedRevision)return {ok:false,reason:'conflict',before};
  if(before.level===ctx.level)return {ok:true,changed:false,state:'unchanged',setting:before};
  if(queued)return {ok:false,reason:'await-engine'};
  if(before.revision>=1e9-1)return {ok:false,reason:'conflict',before};
  queued={roomId:ctx.roomId,commandId:nextCommandId++,revision:before.revision+1,before:before.level,after:ctx.level,
   reference:baseline?.roomId===ctx.roomId&&baseline.revision===before.revision?baseline:null};
  pending=null;
  const {reference,...ticket}=queued;
  result={...ticket,state:'awaiting'};
  return {ok:true,changed:false,state:'awaiting',before,revision:ticket.revision,commandId:ticket.commandId};
 }
 // Only the active scene frame acknowledges the exact pending revision. A
 // reopened panel or a late acknowledgement cannot repeat the mutation.
 function acknowledge(ctx={}){
  if(!queued||!supportsGodLighting(ctx)||ctx.permitted!==true||queued.roomId!==ctx.roomId||
     queued.commandId!==ctx.commandId||queued.revision!==ctx.revision||setting(ctx).revision+1!==ctx.revision)return null;
  const {reference,...ticket}=queued;
  queued=null;
  room={roomId:ticket.roomId,level:ticket.after,revision:ticket.revision};
  pending={...ticket,reference,misses:0};
  result={...ticket,state:'applied'};
  return {...result};
 }
 function departure(ctx={}){
  for(const [id,session] of sessions)if(!supportsGodLighting(ctx)||ctx.roomId!==session.roomId)sessions.delete(id);
  if(queued&&(!supportsGodLighting(ctx)||queued.roomId!==ctx.roomId)){
   queued=null;if(result?.state==='awaiting')result=null;
  }
  if(baseline&&baseline.roomId!==ctx.roomId)baseline=null;
  if(pending&&pending.roomId!==ctx.roomId)pending=null;
 }
 function observe(ctx={}){
  if(!supportsGodLighting(ctx)||!modes.has(ctx.mode)||!viewValid(ctx.viewKey)||!finiteLuma(ctx.luminance)||!Number.isFinite(ctx.time)||ctx.time<0)return null;
  const active=setting(ctx);
  if(ctx.revision!==active.revision)return null;
  if(baseline?.roomId===ctx.roomId&&ctx.time<=baseline.time)return null;
  const current={roomId:ctx.roomId,revision:ctx.revision,mode:ctx.mode,viewKey:ctx.viewKey,luminance:ctx.luminance,time:ctx.time};
  baseline=current;
  if(!pending||pending.roomId!==ctx.roomId||pending.revision!==ctx.revision)return null;
  const prev=pending.reference;
  if(!prev||prev.mode!==ctx.mode||prev.viewKey!==ctx.viewKey||ctx.time<=prev.time||ctx.time-prev.time>MAX_COMPARISON_SECONDS||ctx.time<=pending.lastSample)return null;
  pending.lastSample=ctx.time;
  const delta=ctx.luminance-prev.luminance;
  if(Math.sign(delta)!==Math.sign(pending.after-pending.before)||Math.abs(delta)<5){
   // Several stable, comparable renders are evidence against the command,
   // unlike an unchecked setting or a camera that left the room.
   if(++pending.misses<REPEATED_NO_EFFECT)return null;
   result={...result,state:'no-effect',mode:ctx.mode};pending=null;
   return {...result};
  }
  result={...result,state:'verified',mode:ctx.mode,delta:Math.round(delta*10)/10};pending=null;
  if(!energy&&result.after>result.before&&validEnergyMinute(ctx.minute)){
   energy={roomId:ctx.roomId,revision:ctx.revision,minute:ctx.minute,mode:ctx.mode,delta:result.delta};
   return {...result,energyRecorded:true};
  }
  return {...result};
 }
 function dispute(ctx={}){
  if(queued||!supportsGodLighting(ctx)||result?.roomId!==ctx.roomId||result.revision!==setting(ctx).revision||
     (ctx.expectedCommandId!==undefined&&ctx.expectedCommandId!==result.commandId)||
     !['applied','verified','no-effect','contested'].includes(result.state))return null;
  if(result.state==='contested')return {...result,changed:false};
  const {roomId,revision,commandId,before,after}=result;
  result={roomId,revision,commandId,state:'contested',before,after};
  pending=null;return {...result,changed:true};
 }
 const read=ctx=>supportsGodLighting(ctx)&&result?.roomId===ctx.roomId?{...result}:null;
 const energyReport=()=>energy?{id:'gallery-calibration:'+energy.roomId+':'+energy.revision,
  source:'Réserve de calibration',destinations:['Éclairage','Dissipation thermique'],cause:'Hausse mesurée sur la galerie',proof:{...energy},
  before:{...trialBudget.before},after:{...trialBudget.after}}:null;
 return Object.freeze({setting,request,acknowledge,departure,observe,dispute,read,lampSetting,setLamp,endLampSession,energyReport,snapshot:()=>({version:1,room:room&&{...room},
  ...(energy?{energy:{...energy}}:{}),
  ...(lamps.size?{lamps:{roomId:lampRoom,rows:[...lamps.values()].map(r=>({...r}))}}:{})})});
}

// A local beam is proven only by its receiving panel changing and the
// neighbouring panel staying stable. References and pending evidence are
// process-local; a replay must obtain a fresh view of both panels.
const lampStamp=s=>[s.level,s.revision,s.sessionId].join(':');
export function createGalleryLampEvidence(state){
 let roomId=null,baseline=null;const pending=new Map(),results=new Map();
 function update(ctx){
  const room=supportsGodLighting(ctx)?ctx.roomId:null;
  if(room!==roomId){roomId=room;baseline=null;pending.clear();results.clear();}
  return room!==null;
 }
 function marks(ctx){
  return GALLERY_LAMPS.map(lamp=>state.lampSetting({...ctx,lampId:lamp.id}));
 }
 function changed(ctx,{before,time}={}){
  if(!update(ctx)||!lampIds.has(ctx.lampId)||!before||!Number.isFinite(time))return null;
  const index=GALLERY_LAMPS.findIndex(lamp=>lamp.id===ctx.lampId);
  const current=marks(ctx),stamps=current.map(lampStamp);
  const usable=current[index].level!==before.level&&baseline&&baseline.stamps[index]===lampStamp(before)&&baseline.stamps[1-index]===stamps[1-index]&&time>=baseline.time&&time-baseline.time<=35;
  const result={lampId:ctx.lampId,outcome:usable?'awaiting':'no-reference',stamp:stamps[index],neighbour:stamps[1-index]};
  results.set(ctx.lampId,result);pending.delete(ctx.lampId);
  if(usable)pending.set(ctx.lampId,{index,base:baseline,stamps,direction:Math.sign(current[index].level-before.level),since:time,misses:0});
  return {...result};
 }
 function observe(ctx){
  if(!update(ctx)||!modes.has(ctx.mode)||!viewValid(ctx.viewKey)||!Number.isFinite(ctx.time)||ctx.time<0||
     !Array.isArray(ctx.pixels)||ctx.pixels.length!==2||!ctx.pixels.every(row=>Array.isArray(row)&&row.length===3&&row.every(finiteLuma))||
     (baseline&&baseline.time>=ctx.time))return [];
  const stamps=marks(ctx).map(lampStamp),pixels=ctx.pixels.map(r=>[...r]),next=[];
  baseline={mode:ctx.mode,viewKey:ctx.viewKey,time:ctx.time,pixels,stamps};
  for(const [lampId,p]of pending){
   const {index,base,direction}=p;
   if(ctx.time-p.since>35||stamps.some((s,i)=>s!==p.stamps[i])){
    pending.delete(lampId);
    results.set(lampId,{lampId,outcome:'no-reference',stamp:p.stamps[index],neighbour:p.stamps[1-index]});
    continue;
   }
   if(ctx.time<=p.since||!direction||base.mode!==ctx.mode||base.viewKey!==ctx.viewKey)continue;
   const control=pixels[1-index].every((v,i)=>Math.abs(v-base.pixels[1-index][i])<=3);
   if(!control)continue;
   const seen=pixels[index].every((v,i)=>(v-base.pixels[index][i])*direction>=5);
   if(!seen&&++p.misses<3)continue;
   pending.delete(lampId);
   const done={lampId,outcome:seen?'visible':'unchanged',stamp:p.stamps[index],neighbour:p.stamps[1-index]};
   results.set(lampId,done);next.push({...done});
  }
  return next;
 }
 const read=ctx=>{
  if(!update(ctx)||!lampIds.has(ctx.lampId))return null;
  const result=results.get(ctx.lampId),i=GALLERY_LAMPS.findIndex(lamp=>lamp.id===ctx.lampId),stamps=marks(ctx).map(lampStamp);
  return result&&result.stamp===stamps[i]&&result.neighbour===stamps[1-i]?{...result}:null;
 };
 return {observe,changed,read,departure:update};
}
