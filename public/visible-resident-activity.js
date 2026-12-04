// Describe an on-screen activity, never the completion of a planned task.
// Render copies may lag the authoritative route and can stand at an overflow
// point. Coordinates and a genuine station decide whether a prop is justified.
const observe=(label,gesture='look-around',pose='idle')=>({label,gesture,pose});
const transit=new Set(['entering','exiting','arriving','leaving','settling','deferred']);
const queue=new Set(['queued-entry','queued-exit','queue-entry','queue-exit']);
const workAt={
 'home-clean':'Essuie le comptoir','home-tidy':'Range ses affaires','home-project':'Avance un projet à son bureau',
 read:'Consulte une liseuse','sit-read':'Lit sur sa liseuse',repair:'Examine une pièce à son poste',
 work:'Travaille à son poste','sit-work':'Travaille à son bureau',
 serve:'S’occupe du comptoir','sit-social':'Prend un moment assis',
 'sit-drink':'Prend une gorgée','garden-tend':'S’occupe de son bac de culture',
};
// Neither a job assignment nor a decorative hotplate can prove cooking.
export function cantineCookingActor(n,{indoors=false,venueId,stations=[],cooking,paused=false}={}){
 return !!(indoors&&venueId==='cantine'&&!paused&&cooking?.atPlate===true&&cooking.actor===n?.id&&
  n?.plan?.place==='cantine'&&n.plan.foodDuty==='cook'&&n.motionPhase==='active'&&!n.walking&&!n.held&&!n.motionQueued&&
  !n.conversationGesture&&stations.some(s=>s.id===n.activityStationId&&s.kinds?.includes('food-cook')&&Math.hypot(s.x-n.x,s.z-n.z)<.28));
}
export function resolveVisibleResidentActivity(n,{indoors=false,stations=[],outdoorArea=false,reducedMotion=false,venueId,cooking,paused}={}){
 if(!n||!n.plan||!Number.isFinite(n.x)||!Number.isFinite(n.z))return null;
 if(n.walking)return {label:n.publicStroll?'Fait quelques pas pour prendre l’air':n.streetDetour?'Contourne un obstacle':'Se déplace',pose:'walk',gesture:null};
 if(n.held)return {label:'Écoute',pose:n.activityPose?.startsWith('sit-')?n.activityPose:'idle',gesture:null};
 if(n.conversationGesture==='talk'||n.conversationGesture==='listen')return {
  label:n.conversationGesture==='talk'?'Est en train de parler':'Écoute son interlocuteur',
  pose:n.activityPose?.startsWith('sit-')?n.activityPose:'idle',gesture:null
 };
 if(n.observedLeisure)return {label:n.observedLeisure.label,pose:n.observedLeisure.pose,gesture:null};
 if(n.observedResonance)return {label:'Vérifie le pupitre du jardin',pose:n.activityPose,gesture:null};
 if(n.seatId&&n.activityPose==='sit-social'&&Number.isFinite(n.seatHeight))return {
  label:reducedMotion?'Se repose sur le banc':'Se repose sur le banc et observe les alentours',
  pose:'sit-social',gesture:'rest'
 };
 if(n.physicalAccessBlocked)return observe('L’entrée est obstruée','wait');
 if(n.streetWaiting||n.motionQueued||queue.has(n.streetTransitionPhase)||queue.has(n.motionPhase))return observe('Attend que le passage se libère','wait');
 if(transit.has(n.motionPhase)||transit.has(n.streetTransitionPhase))return observe('Fait une courte halte dans son trajet','wait');
 if(n.cantineHandoffObserved)return {label:'Remet le bol payé au comptoir',pose:n.activityPose,gesture:null};
 if(n.playerServiceObserved)return {label:'Sert un verre',pose:'serve',gesture:null};
 const outside=n.outdoorWork,p=n.plan.streetPoint;
 if(!indoors&&outside&&outside.key===n.plan.key&&outside.seconds>0&&p&&Math.hypot(n.x-p.x,n.z-p.z)<=.31){
  if(outside.id==='mist-regulator')return observe('Examine le régulateur de brume du jardin','survey');
  if(outside.id==='place-entry')return observe('Vérifie le passage jusqu’à l’entrée','survey');
 }

 const s=indoors&&n.motionPhase==='active'&&n.activityStationId&&stations.find(a=>a.id===n.activityStationId&&Math.hypot(a.x-n.x,a.z-n.z)<.30);
 if(s){
  const p=n.activityPose;
  if(n.plan.foodDuty==='cook'&&s.kinds?.includes('food-cook')){
   return cantineCookingActor(n,{indoors,venueId,stations,cooking,paused})?
    {label:'Remue le bol sur la plaque',pose:'cantine-stir',gesture:null}:observe('Attend avant de cuire','wait');
  }
  if(p==='cafe-wash'&&n.id==='oscar'&&n.plan.foodDuty==='wash'&&s.id==='cafe:10')return {label:'Lave les tasses à l’évier',pose:p,gesture:null};
  if(n.plan.communityWorkstation&&s.communityWorkstation===n.plan.communityWorkstation&&s.actorId===n.id&&s.pose===p){
   const label=s.communityWorkstation==='party-prep'?'Prépare la fête du voisinage':s.observableLabel;
   if(label)return {label,pose:p,gesture:null};
  }
  const supportedSeat=!p?.startsWith('sit-')||Number.isFinite(s.seatHeight)&&Number.isFinite(n.seatHeight);
  if(supportedSeat){
   if(n.plan.kind==='work'&&p===s.pose&&['work','sit-work','repair','serve'].includes(p)&&!s.communityWorkstation&&typeof s.observableLabel==='string'&&s.observableLabel)
    return {label:s.observableLabel,pose:p,gesture:null};
   if((p==='eat'||p==='sit-eat')&&n.plan.kind==='meal'&&n.lastMealKey===n.plan.key)
    return {label:'Mange son repas',pose:p,gesture:null};
   if(p==='sit-drink'&&n.plan.kind==='meal'&&n.lastMealKey===n.plan.key)
    return {label:'Mange son repas',pose:'sit-eat',gesture:null};
   if(p!=='eat'&&p!=='sit-eat'&&!(p==='sit-drink'&&n.plan.kind==='meal')&&Object.hasOwn(workAt,p))
    return {label:workAt[p],pose:p,gesture:p==='sit-social'?'rest':null};
   if(Number.isFinite(s.seatHeight)&&Number.isFinite(n.seatHeight))
    return observe(n.plan.kind==='meal'?'Attend son repas, assis':'Prend un moment assis','rest','sit-social');
  }
 }
 if(n.plan.stage==='neighbour-outreach')return observe(reducedMotion?'Fait une pause dans sa tournée':'Observe les alentours pendant sa tournée','survey');
 if(n.plan.kind==='meal')return observe('Attend avant de manger','wait');
 if(n.plan.kind==='work')return observe(indoors?'Attend qu’un poste se libère':n.plan.outdoor?'En pause à l’extérieur':'N’est pas encore à son poste','prepare');
 if(outdoorArea)return observe(reducedMotion?'Prend une pause au jardin':'Prend une pause et regarde le jardin','rest');
 return observe(reducedMotion?'Prend un moment sur place':'S’arrête un moment et regarde autour','look-around');
}
