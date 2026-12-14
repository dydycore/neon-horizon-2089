// Presentation-only cache. The caller still updates position, heading,
// visibility, navigation, interactions and simulation on every frame.
// Cached mesh arrays are read-only to callers, like residentMesh's body cache.
export function createExactMeshCache(residentMesh,limit=64){
 if(typeof residentMesh!=='function')throw new TypeError('A resident mesh builder is required');
 const capacity=Math.max(1,Math.min(64,Math.floor(Number(limit)||64)));
 const cache=new Map();let hits=0,misses=0;
 function mesh(n,time,detail=2,{sampleGait=false}={}){
  // Snapshot values, not object identities: presentation copies are disposable
  // and appearance/plan/color fields may also change on the same object.
  // Keep this list aligned with appearance(), residentActivityPose(),
  // personalActivityKind(), staticBody() and residentMesh() in visuals.js.
  const key=[
   time,detail,n.fullBergs,n.costumeRig,n.profile?.index,n.profile?.work,n.style,n.age,n.skin,
   n.color?.[0],n.color?.[1],n.color?.[2],n.wardrobe?.key,n.height,
   n.walking,n.held,n.reduceMotion,n.personality,n.activityPose,n.wcSit,n.taxiSit,n.foundPickup?.pose,n.foundPickup?.phase,n.foundPickup?.committed,n.seatHeight,n.passengerFootY,n.workHeight,n.conversationGesture,
   n.plan?.kind,n.plan?.label,n.plan?.parkPause,n.route?.length,n.motionQueued,
   n.streetTransitionPhase,n.motionPhase,n.activityStationId,n.visibleGesture,sampleGait,
   sampleGait?undefined:n.gaitPhase,sampleGait?undefined:n.gaitStride,sampleGait?undefined:n.gaitStepLength,
   sampleGait?undefined:n.gaitStopAge,sampleGait?undefined:n.gaitStopStride
  ];
  const previous=cache.get(n.id);
  if(previous&&key.every((value,i)=>Object.is(value,previous.key[i]))){hits++;return previous.mesh;}
  const result=residentMesh(n,time,detail);misses++;
  cache.set(n.id,{key,mesh:result});
  if(cache.size>capacity)cache.delete(cache.keys().next().value);
  return result;
 }
 return {
  mesh,
  clear(){cache.clear();hits=0;misses=0;},
  get stats(){return {hits,misses,size:cache.size,capacity};}
 };
}

// Only a reduced automatic tier or explicit Economy samples local pose time.
// Detailed mode and unrestricted Auto retain the original exact time.
// At 4x life speed, scale the sample interval too: the requested cadence still
// describes real seconds, without changing or writing any simulation clock.
export function samplePoseTime(time,{mode='high',tier=0,animationHz=20,speed=1}={}){
 if(!Number.isFinite(time)||time<0||!(mode==='eco'||mode==='auto'&&tier>0))return time;
 const hz=Number.isFinite(animationHz)?Math.max(15,Math.min(60,animationHz)):20;
 const pace=speed===4?4:1,scaled=time*hz/pace;
 if(!Number.isFinite(scaled))return time;
 return Math.min(time,Math.floor(scaled)*pace/hz);
}
