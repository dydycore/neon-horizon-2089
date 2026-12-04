// Presentation only. This module cannot debit a wallet or move a simulated resident.
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const located=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const serviceClerk=n=>located(n)&&typeof n.id==='string'&&n.id.length>0&&
 n.plan?.kind==='work'&&n.plan?.place==='bar'&&!n.walking&&!n.held&&
 !['arriving','moving','leaving','entering','queued-exit','queued-entry'].includes(n.motionPhase);
const drinkingKinds=new Set(['ferment','water','juice','infusion']);
const colors={ferment:[.88,.48,.15],water:[.36,.76,.94],juice:[.93,.57,.21],infusion:[.71,.44,.26]};

export function createPlayerServiceAnimation({duration=2.8}={}){
 const span=Number.isFinite(duration)?clamp(duration,2,6):2.8;
 let active=null,lastOrder=null,lastTime=null;
 function reset(){active=null;lastTime=null;}
 function start({id,now,clerk,glass='ferment'}={}){
  if(active||!Number.isFinite(now)||!((typeof id==='string'&&id.length>0)||Number.isSafeInteger(id))||
   id===lastOrder||!serviceClerk(clerk)||!drinkingKinds.has(glass))return false;
  active={id,actorId:clerk.id,startedAt:now,glass};lastOrder=id;lastTime=now;return true;
 }
 function frame({now,clerk,player,counter,enabled=true}={}){
  if(!active)return null;
  if(!enabled||!Number.isFinite(now)||now<lastTime||now>=active.startedAt+span||
   !located(player)||!serviceClerk(clerk)||clerk.id!==active.actorId){reset();return null;}
  lastTime=now;
  const anchor=counter?.interactionAnchor||counter;
  if(!located(anchor)||Math.hypot(anchor.x-player.x,anchor.z-player.z)>5){reset();return null;}
  const p=clamp((now-active.startedAt)/span,0,1);
  const stage=p<.2?'prepare':p<.59?'pour':p<.86?'offer':'handoff';
  const ready=smooth(p/.2),fill=smooth((p-.2)/.39),toward=smooth((p-.59)/.27);
  const height=Number.isFinite(anchor.y)?clamp(anchor.y,.82,1.34):1.06;
  // The Virage counter's working edge runs east/west. Keep the serving props on
  // the countertop; a player approaching the open end cannot pull them sideways.
  const width=Number.isFinite(counter?.width)?clamp(counter.width,1,8):5.5;
  const center=Number.isFinite(counter?.centerX)?counter.centerX:-4.45;
  const x=clamp(clerk.x+.12,center-width/2+.18,center+width/2-.18);
  const z=anchor.z;
  const front=clamp(player.z-z,.08,.72);
  const serveX=clamp(player.x,Math.max(center-width/2+.18,x-.55),Math.min(center+width/2-.18,x+.55));
  const cup={x:mix(x,serveX,toward),y:height+.01+.07*Math.sin(Math.PI*toward),z:mix(z-.36,z+front,toward),fill};
  const tilt=stage==='pour'?.94*Math.sin(Math.PI*clamp((p-.18)/.44,0,1)):stage==='prepare'?mix(0,.28,ready):0;
  const bottle=stage==='offer'||stage==='handoff'?null:{x:cup.x+.19,y:height+.19+ready*.16,z:cup.z-.08,tilt};
  const stream=stage==='pour'?{x:cup.x+.02,y:height+.22,z:cup.z,height:.11+.12*fill}:null;
  return {id:active.id,actorId:active.actorId,glass:active.glass,phase:stage,progress:p,
   heading:Math.atan2(cup.x-clerk.x,cup.z-clerk.z),activityPose:'serve',workHeight:height,cup,bottle,stream};
 }
 return {start,frame,reset,get active(){return active?{...active}:null;}};
}

/** Both renderers already understand these depth-tested, textureless primitives. */
export function drawPlayerServiceProps(frame,{box,cylinder}={}){
 if(!frame||!located(frame.cup)||typeof cylinder!=='function'||typeof box!=='function')return false;
 const {cup,bottle,stream}=frame,liquid=colors[frame.glass]||colors.ferment;
 const glass=[.67,.88,.91],dark=[.20,.34,.37];
 cylinder(cup.x,cup.y+.008,cup.z,.076,.016,dark,0,8);
 // An opaque fill and a narrow pale rim read as a glass in software as well.
 if(cup.fill>.005)cylinder(cup.x,cup.y+.017+.075*cup.fill,cup.z,.065,.15*cup.fill,liquid,.22,8);
 cylinder(cup.x,cup.y+.171,cup.z,.074,.012,glass,.28,8);
 for(const side of [-1,1])box(cup.x+side*.063,cup.y+.087,cup.z,.009,.148,.068,glass,.18);
 if(bottle){
  const sideX=-Math.sin(bottle.tilt),sideY=Math.cos(bottle.tilt);
  cylinder(bottle.x,bottle.y,bottle.z,.070,.105,dark,0,8);
  box(bottle.x+sideX*.062,bottle.y+sideY*.065,bottle.z,.104,.095,.102,liquid,.18);
  box(bottle.x+sideX*.125,bottle.y+sideY*.116,bottle.z,.056,.062,.062,dark,.12);
 }
 if(stream)cylinder(stream.x,stream.y,stream.z,.018,stream.height,liquid,.42,6);
 return true;
}

// A paid Cantine handoff is a separate presentation. No player wallet,
// inventory or food lot can be changed here, even on pause or interruption.
const bowlCashier=(n,s)=>located(n)&&located(s)&&s.bowlCashier===true&&n.activityStationId===s.id&&
 Math.hypot(n.x-s.x,n.z-s.z)<.28&&n.motionPhase==='active'&&n.plan?.kind==='work'&&n.plan.place==='cantine'&&
 !n.plan.foodDuty&&!n.held&&!n.walking&&!n.motionQueued&&!n.conversationGesture;
export function createCantineBowlService(){
 const span=2.15;let active=null,lastId=null,lastTime=null;
 function start({receipt,clerk,station,counter,now}={}){
  if(active||!Number.isFinite(now)||!located(counter?.interactionAnchor)||!bowlCashier(clerk,station)||
   !receipt||receipt.buyerId!=='player'||receipt.clerkId!==clerk.id||!Number.isSafeInteger(receipt.servedAt)||receipt.servedAt<0||
   typeof receipt.id!=='string'||!receipt.id||receipt.id===lastId)return false;
  active={id:receipt.id,actorId:clerk.id,stationId:station.id,startedAt:now};lastId=active.id;lastTime=now;return true;
 }
 function frame({now,clerk,station,player,counter,enabled=true,reducedMotion=false}={}){
  if(!active)return null;
  const anchor=counter?.interactionAnchor;
  if(!enabled||!Number.isFinite(now)||now<lastTime||now-active.startedAt>=span||!located(player)||!located(anchor)||
   Math.hypot(player.x-counter.x,player.z-counter.z)>3.05||!bowlCashier(clerk,station)||clerk.id!==active.actorId||station.id!==active.stationId){
   active=null;return null;
  }
  lastTime=now;
  const phase=clamp((now-active.startedAt)/span,0,1),push=reducedMotion?1:smooth((phase-.17)/.62);
  const y=Number.isFinite(anchor.y)?anchor.y:1.04;
  return {id:active.id,actorId:active.actorId,x:anchor.x,y:y+.026+.045*Math.sin(Math.PI*push),z:anchor.z-.20+.38*push,
   pose:phase<.84?'serve-bowl':'idle',heading:Math.atan2(anchor.x-clerk.x,anchor.z-clerk.z),workHeight:y,push};
 }
 return {start,frame,get active(){return active?{...active}:null;}};
}
export function drawCantineBowlService(frame,{box,cylinder}={}){
 if(!located(frame)||!Number.isFinite(frame.y)||typeof box!=='function'||typeof cylinder!=='function')return false;
 const {x,y,z}=frame;
 box(x,y+.008,z,.39,.025,.286,[.12,.26,.29],4);
 cylinder(x,y+.045,z,.106,.056,[.64,.78,.77],4,10);
 cylinder(x,y+.085,z,.139,.037,[.79,.87,.83],4,12);
 cylinder(x,y+.108,z,.111,.013,[.72,.48,.25],0,10);
 cylinder(x-.028,y+.124,z+.022,.024,.018,[.82,.66,.25],0,6);
 return true;
}
