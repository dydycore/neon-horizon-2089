// Ephemeral presentation state. No save data, personal memories or network calls.
const wrap = angle => ((angle + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;

export function createSceneClock() {
  let seconds = 0;
  return Object.freeze({
    advance(elapsed, {started = false, paused = false, hidden = false, speed = 1} = {}) {
      if (started && !paused && !hidden && Number.isFinite(elapsed) && elapsed > 0) {
        seconds += Math.min(elapsed, 1) * (speed === 4 ? 4 : 1);
      }
      return seconds;
    },
    get seconds() { return seconds; },
  });
}

// Store orientation independently of the copies used to render an interior.
// A scene change starts at the station heading; subsequent frames turn smoothly.
export function createResidentOrientations() {
  const states = new Map();
  return Object.freeze({
    resolve(id, desired, elapsed, scene = 'street') {
      if (typeof id !== 'string' || !id || !Number.isFinite(desired)) return 0;
      let record = states.get(id);
      if (!record || record.scene !== scene) {
        record = {scene, heading: wrap(desired), velocity:0};
        states.set(id, record);
        if (states.size > 64) states.delete(states.keys().next().value);
      } else {
        const dt=Number.isFinite(elapsed)?Math.max(0,Math.min(elapsed,.18)):0;
        if(dt){
          // Analytic critical damping: start the turn smoothly and settle
          // without overshoot. Constant goals are independent of frame rate.
          const lambda=11,error=wrap(record.heading-desired);
          const v=record.velocity,decay=Math.exp(-lambda*dt),carry=v+lambda*error;
          record.heading=wrap(desired+(error+carry*dt)*decay);
          record.velocity=(v-lambda*carry*dt)*decay;
        }
      }
      return record.heading;
    },
    clear() { states.clear(); },
  });
}

// A planned route may wait for a body to pass. Keep the plan intact while the
// visible feet stop; room motion already owns its actual walking state.
export function presentWalkingResident(resident) {
  return resident && !resident.motionPhase && Number.isFinite(resident.trafficWait) && resident.trafficWait > 0
    ? {...resident, walking:false} : resident;
}

const walkClamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const waypointOK=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const walkDist=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const triedCorners=new WeakSet();

// Round only an upcoming turn with enough real clearance for each swept
// segment. Visit door/station thresholds exactly; the caller can veto these.
// The destination is never moved. The mutable waypoint list belongs only to
// the renderer, not to the city's canonical walker.
export function roundWalkCorner(at,route,isClear,{radius=.40}={}){
 if(!waypointOK(at)||!Array.isArray(route)||route.length<2||Object.isFrozen(route)||typeof isClear!=='function')return false;
 const [corner,next]=route;
 if(!waypointOK(corner)||!waypointOK(next)||corner.rounded||triedCorners.has(corner)||next.rounded)return false;
 const before=walkDist(at,corner),after=walkDist(corner,next);
 if(before>radius*1.14||before<.075||after<.23)return false;
 triedCorners.add(corner);
 const ax=(corner.x-at.x)/before,az=(corner.z-at.z)/before,bx=(next.x-corner.x)/after,bz=(next.z-corner.z)/after;
 const alignment=ax*bx+az*bz;
 if(alignment>.925||alignment<-.65)return false;
 const exit=Math.min(before,.42,after*.64),end={x:corner.x+bx*exit,z:corner.z+bz*exit};
 const arc=[];
 for(let i=1;i<=4;i++){
  const t=i/4,r=1-t;
  const p={x:r*r*at.x+2*r*t*corner.x+t*t*end.x,z:r*r*at.z+2*r*t*corner.z+t*t*end.z,rounded:true};
  if(!isClear(arc.at(-1)||at,p))return false;
  arc.push(p);
 }
 // The outgoing connection also has to stay clear after the new tangent.
 if(!isClear(end,next))return false;
 route.splice(0,1,...arc);return true;
}

export function createWalkKinematics(){return {speed:0,phase:0,stepMeters:0,amplitude:0,stepLength:0,stopAge:0,stopStride:0};}
export const MAX_WALK_STRIDE=1.22;
export const WALK_SETTLE_SECONDS=.30;
export function walkingBudget(state,at,route,elapsed,pace,{stopAtEnd=true}={}){
 if(!state||!Array.isArray(route)||!route.length||!Number.isFinite(elapsed)||elapsed<=0||!Number.isFinite(pace)||pace<=0)return 0;
 const first=route[0],second=route[1],d=walkDist(at,first);
 let desired=pace;
 if(second&&!first.rounded&&d>.01&&d<1.04){
  const len=walkDist(first,second),alignment=len>.01?((first.x-at.x)*(second.x-first.x)+(first.z-at.z)*(second.z-first.z))/(d*len):1;
  const shape=walkClamp((alignment+.35)/1.35,0,1);
  const cornerSpeed=pace*(.34+.66*shape);
  desired=Math.min(desired,Math.sqrt(cornerSpeed**2+2*2.6*d));
 }
 if(stopAtEnd){
  // A short walk brakes to the destination. A moving pedestrian's goal can
  // be extended every frame, so the caller can skip this for live pursuit.
  let remaining=d;
  for(let i=1;i<Math.min(route.length,5)&&remaining<1.35;i++)remaining+=walkDist(route[i-1],route[i]);
  if(route.length<=5||remaining>=1.35)desired=Math.min(desired,Math.max(.20,Math.sqrt(Math.max(0,2*2.7*remaining))));
 }
 const previous=walkClamp(state.speed,0,pace),rate=desired>=previous?4.2:5.4;
 const ramp=Math.min(elapsed,Math.abs(desired-previous)/rate),direction=Math.sign(desired-previous);
 state.speed=walkClamp(previous+rate*ramp*direction,0,pace);
 return (previous+state.speed)*.5*ramp+state.speed*(elapsed-ramp);
}

export function noteWalkingDistance(state,meters,elapsed,height=1){
 if(!Number.isFinite(elapsed)||elapsed<=0)return;
 const d=Number.isFinite(meters)&&meters>0?meters:0;
 // Small positive steps at high refresh still advance the start ramp.
 // Only a genuinely stationary frame should brake it.
 if(d<=1e-6)state.speed=Math.max(0,state.speed-5.4*elapsed);
 if(d>0){state.stopAge=0;state.stopStride=0;}
 else if(state.stepLength>0&&(state.amplitude>.008||state.stopAge>0)){
  if(!state.stopAge)state.stopStride=state.amplitude;
  state.stopAge=Math.min(WALK_SETTLE_SECONDS,state.stopAge+elapsed);
  if(state.stopAge>=WALK_SETTLE_SECONDS)state.stopStride=0;
 }
 const body=Number.isFinite(height)?walkClamp(height,.75,1.25):1;
 const speed=d/elapsed,desired=d>0?walkClamp(speed/1.36,.08,MAX_WALK_STRIDE):0;
 const k=1-Math.exp(-(desired>state.amplitude?12:16)*elapsed);
 state.amplitude+=(desired-state.amplitude)*k;
 if(state.amplitude<.008)state.amplitude=0;
 // Step length is reduced at starts and tight turns. Phase is grounded in
 // real distance, rather than the same periodic wiggle at any velocity.
 if(d>0){
  const step=body*(.46+.205*walkClamp(speed/1.8,0,1));
  state.stepLength=step;
  state.phase=(state.phase+Math.PI*d/step)%(2*Math.PI);
  state.stepMeters+=d;
 }
}
export function walkPoseFields(state){
 return {gaitPhase:state.phase,gaitStride:state.amplitude,gaitDistance:state.stepMeters,gaitStepLength:state.stepLength,gaitStopAge:state.stopAge,gaitStopStride:state.stopStride};
}

/** Optical inspection only. Never move the avatar or extend action reach. */
export function createCameraFraming({reducedMotion=false}={}){
 const presets=[1,1.5,1.9];
 let target=1,value=1,scene=null;
 const reset=()=>{target=1;};
 function step(seconds,{enabled=true,scope='street'}={}){
  if(scene!==scope||!enabled)reset();
  scene=scope;
  const dt=Number.isFinite(seconds)?Math.min(.12,Math.max(0,seconds)):0;
  value=reducedMotion||!enabled?target:target+(value-target)*Math.exp(-15*dt);
  if(Math.abs(target-value)<.00025)value=target;
  return value;
 }
 function turn(delta){
  if(!Number.isFinite(delta)||!delta)return false;
  target=Math.max(1,Math.min(1.9,target*Math.exp(Math.max(-85,Math.min(85,-delta))*.0036)));return true;
 }
 function cycle(){target=presets.find(v=>v>target+.025)??1;return target;}
 return {step,turn,cycle,reset,get target(){return target;},get value(){return value;}};
}
