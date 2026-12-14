// Describe an on-screen activity, never the completion of a planned task.
// Render copies may lag the authoritative route and can stand at an overflow
// point. Coordinates and a genuine station decide whether a prop is justified.
const observe=(label,gesture='look-around',pose='idle')=>({label,gesture,pose});
const transit=new Set(['entering','exiting','arriving','leaving','settling','deferred']);
const queue=new Set(['queued-entry','queued-exit','queue-entry','queue-exit']);
const parkThought=Object.freeze({
 'practice-skate':'Je trouve mon équilibre avant d’essayer plus vite.',
 'play-ball':'Je garde le rebond bas pour mieux le contrôler.',
 'jump-rope':'Je retrouve mon rythme.',
 dance:'Ce passage-là me donne envie de recommencer.',
 stretch:'Je sens mes épaules se relâcher.',
});
const workAt={
 'home-clean':'Essuie le comptoir','home-tidy':'Range ses affaires','home-project':'Avance un projet à son bureau',
 read:'Consulte une liseuse','sit-read':'Lit sur sa liseuse',repair:'Examine une pièce à son poste',
 work:'Travaille à son poste','sit-work':'Travaille à son bureau',
 serve:'S’occupe du comptoir','sit-social':'Prend un moment assis',
};
// Neither a job assignment nor a decorative hotplate can prove cooking.
export function cantineCookingActor(n,{indoors=false,venueId,stations=[],cooking,paused=false}={}){
 return !!(indoors&&venueId==='cantine'&&!paused&&cooking?.atPlate===true&&cooking.actor===n?.id&&
  n?.plan?.place==='cantine'&&n.plan.foodDuty==='cook'&&n.motionPhase==='active'&&!n.walking&&!n.held&&!n.motionQueued&&
  !n.conversationGesture&&stations.some(s=>s.id===n.activityStationId&&s.kinds?.includes('food-cook')&&Math.hypot(s.x-n.x,s.z-n.z)<.28));
}
export function resolveVisibleResidentActivity(n,{indoors=false,stations=[],outdoorArea=false,reducedMotion=false,venueId,cooking,paused,screening,construction}={}){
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
 if(!indoors&&n.closedAppointment&&n.closedAppointment.key===n.plan.key)return observe('Attend l’ouverture du lieu','wait');
 if(transit.has(n.motionPhase)||transit.has(n.streetTransitionPhase))return observe('Fait une courte halte dans son trajet','wait');
 if(n.cantineHandoffObserved)return {label:'Remet le bol payé au comptoir',pose:n.activityPose,gesture:null};
 if(n.playerServiceObserved)return {label:'Sert un verre',pose:'serve',gesture:null};
 if(!indoors&&!paused&&construction&&n.plan.directorTag==='build'&&construction.key===n.plan.key&&construction.plotId===n.plan.plotId&&
   !n.route?.length&&Math.hypot(n.x-construction.x,n.z-construction.z)<=.35){
  const step=construction.step;
  if(step==='permit')return {...observe('Inspecte le lot avant de le réserver','survey'),constructionStep:step};
  if(step==='frame'||step==='roof')return {label:step==='frame'?'Monte l’ossature de sa maison':'Ajuste la pièce de toiture',
   pose:'repair',gesture:null,constructionStep:step};
 }
 const outside=n.outdoorWork,p=n.plan.streetPoint;
 if(!indoors&&outside&&outside.key===n.plan.key&&outside.seconds>0&&p&&Math.hypot(n.x-p.x,n.z-p.z)<=.31){
  if(outside.id==='mist-regulator')return observe('Examine le régulateur de brume du jardin','survey');
  if(outside.id==='place-entry')return observe('Vérifie le passage jusqu’à l’entrée','survey');
 }

 const s=indoors&&n.motionPhase==='active'&&n.activityStationId&&stations.find(a=>a.id===n.activityStationId&&Math.hypot(a.x-n.x,a.z-n.z)<.30);
 if(s){
  const p=n.activityPose;
  if(p==='garden-tend'&&venueId==='jardin'&&n.plan.place===venueId&&n.plan.gardenWorkStation&&
     s.greenhouseBay===n.plan.gardenWorkStation)
   return {label:'S’occupe de son bac de culture',pose:p,gesture:null};
  if(n.plan.audiobookStep==='listen'&&n.plan.place==='home'&&!venueId&&s.kinds?.includes('personal')&&
     p==='sit-social'&&Number.isFinite(n.seatHeight)&&Number.isFinite(s.seatHeight))
   return {...observe(n.plan.label,'rest',p),audiobook:true};
  if(n.plan.audiobookStep==='note'&&n.plan.place==='home'&&!venueId&&s.kinds?.includes('project')&&p==='home-project')
   return {label:n.plan.label,pose:p,gesture:null,audiobook:true};
  if(p==='drink-water'&&n.plan.waterDuty===true&&Math.hypot(s.x-n.x,s.z-n.z)<=.28){
   const home=n.plan.place==='home'&&!venueId&&s.kinds?.includes('home-water');
   const same=n.plan.place===venueId&&s.kinds?.includes(
    venueId==='cafe'&&n.plan.kind==='work'?'food-water-staff':'food-water');
   if(home||same)return {
    label:home?'Prend de l’eau au robinet de sa cuisine':
     venueId==='cafe'&&n.plan.kind==='work'?'Prend de l’eau à l’évier du Café':'Prend de l’eau à la fontaine',
    gesture:null,pose:p
   };
  }
  if(venueId==='sport'&&n.plan.place===venueId&&n.plan.kind==='leisure'&&s.gymWarmup===true&&p==='stretch'&&s.pose===p&&s.kinds?.includes('leisure'))
   return {...observe('S’étire dans l’aire d’échauffement',null,p),gymWarmup:true};
  if(venueId==='marche'&&s.marketMealCounter===true&&n.plan.place===venueId&&n.plan.kind==='meal'&&p==='eat'){
   if(n.lastMealKey!==n.plan.key)return observe('Attend sa portion au comptoir du Marché','wait');
   return {label:'Mange sa portion au comptoir du Marché',pose:'eat',gesture:null};
  }
  if((venueId==='epicerie'&&s.groceryMealSeat===true||venueId==='boulangerie'&&s.bakeryMealSeat===true)&&n.plan.place===venueId&&n.plan.kind==='meal'&&p==='sit-eat'&&
     Number.isFinite(n.seatHeight)&&Number.isFinite(s.seatHeight)){
   if(n.lastMealKey!==n.plan.key)return observe('Attend sa portion, assis au comptoir','wait','sit-social');
   if(n.hunger<=.05)return {...observe('Termine sa pause au comptoir','rest','sit-social'),mealPauseDone:true};
   return {label:venueId==='boulangerie'?'Mange son pain à la boulangerie':'Mange sa portion au comptoir de l’épicerie',pose:'sit-eat',gesture:null};
  }
  if(venueId==='police'&&n.plan.place===venueId&&n.plan.kind==='errand'&&n.plan.label==='Passe au bureau des objets retrouvés du quartier'){
   if(s.policeVisit==='guide'&&p==='idle')return {...observe('Repère l’accueil des signalements','survey'),confirmedLookout:true,policeGuide:true};
   if(s.policeVisit==='bench'&&p==='sit-social'&&Number.isFinite(s.seatHeight)&&Number.isFinite(n.seatHeight))
    return observe('Prend une pause sur le banc du poste','rest',p);
  }
  if(venueId==='fabrique'&&n.plan.place===venueId&&n.plan.kind==='errand'&&n.plan.directorTag==='materials'&&
     n.plan.serviceInterior===true&&s.materialDepot===true&&s.kinds?.includes('material-depot')&&p==='work')
   return {label:'Examine les pièces au dépôt de matériaux',pose:p,gesture:null,materialDepot:true};
  if(venueId==='electronique'&&n.plan.place===venueId&&n.plan.kind==='errand'&&
    n.plan.label==='Choisit des pièces pour réparer un appareil'&&s.electronicsDisplay===true&&p==='repair')
   return {label:'Compare les pièces sur le présentoir',pose:p,gesture:null,electronicsDisplay:true};
  if(venueId==='laverie'&&n.plan.place===venueId&&n.plan.kind==='errand'){
   if(s.laundryVisit==='check'&&p==='work')return {label:'Vérifie les commandes d’une laveuse',pose:p,gesture:null};
   if(s.laundryVisit==='bench'&&p==='sit-social'&&Number.isFinite(s.seatHeight)&&Number.isFinite(n.seatHeight))
    return observe('Attend sur le banc de la laverie','rest',p);
  }
  if(venueId==='observatoire'&&n.plan.place===venueId&&n.plan.kind==='leisure'&&s.cloudLookout===true&&p==='idle'){
   const opticalVisit=n.plan.opticalVisit??(n.plan.label==='Observe le front de nuages'?'clouds':null);
   const label=opticalVisit==='stars'?'Oriente le télescope vers ses repères célestes':
    opticalVisit==='lights'?'Observe les lumières du ciel à la lunette':opticalVisit==='clouds'?'Examine le télescope':null;
   if(label)return {...observe(label,'survey'),confirmedLookout:true,opticalVisit};
  }
  if(venueId==='archives'&&n.plan.place===venueId&&n.plan.kind==='leisure'&&n.plan.label==='Regarde des archives d’images'&&
     s.archiveViewing===true&&p==='work'&&s.kinds?.includes('archive-viewing'))
   return {label:'Consulte les images au terminal des Archives',pose:p,gesture:null,archiveViewing:true};
  if(venueId==='belvedere'&&n.plan.place===venueId&&n.plan.kind==='leisure'&&s.belvedereLookout===true&&p==='idle')
   return {...observe('Regarde la ville depuis le belvédère','survey'),confirmedLookout:true,belvedereLookout:true};
  if(venueId==='gare'&&n.plan.place===venueId&&n.plan.kind==='leisure'&&n.plan.label==='Écoute les sons des chariots'&&
     s.platformSeat===true&&p==='sit-social'&&Number.isFinite(s.seatHeight)&&Number.isFinite(n.seatHeight))
   return observe('Écoute les sons du centre, assise sur un banc','rest',p);
  if(venueId==='cinema'&&n.plan.place===venueId&&n.plan.kind==='leisure'&&s.audienceSeat===true&&p==='sit-social'&&Number.isFinite(s.seatHeight)&&Number.isFinite(n.seatHeight)){
   if(screening==='playing')return observe('Regarde le film sur le grand écran','rest',p);
   if(screening==='idle')return observe('Attend le début de la projection','rest',p);
   return observe('Est assis face à l’écran','rest',p);
  }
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
   if(Number.isFinite(s.seatHeight)&&Number.isFinite(n.seatHeight)&&['sit-social','sit-drink','sit-eat'].includes(p)&&
      ['cafe','bar'].includes(venueId)&&n.plan.place===venueId&&n.observedDrink?.place===venueId&&n.observedDrink.key===n.plan.key)
    return {label:venueId==='cafe'?'Boit son café':'Boit la boisson servie',pose:'sit-drink',gesture:null};
   if(p!=='eat'&&p!=='sit-eat'&&Object.hasOwn(workAt,p))
    return {label:workAt[p],pose:p,gesture:p==='sit-social'?'rest':null};
   if(Number.isFinite(s.seatHeight)&&Number.isFinite(n.seatHeight))
    return observe(n.plan.kind==='meal'?'Attend son repas, assis':'Prend un moment assis','rest','sit-social');
  }
 }
 if(n.plan.stage==='neighbour-outreach')return observe(reducedMotion?'Fait une pause dans sa tournée':'Observe les alentours pendant sa tournée','survey');
 if(['epicerie','boulangerie'].includes(venueId)&&indoors&&n.plan.place===venueId&&n.plan.kind==='meal'){
  if(n.lastMealKey===n.plan.key)return {...observe('A reçu sa portion; aucune place disponible au comptoir','wait'),servedWithoutSeat:true};
  if(n.motionPhase==='active'&&!n.activityStationId&&stations.some(s=>s.groceryMealSeat||s.bakeryMealSeat))
   return observe('Attend qu’une place se libère au comptoir','wait');
 }
 if(n.plan.kind==='meal')return observe('Attend avant de manger','wait');
 if(n.plan.kind==='work'){
  if(indoors&&n.waitingForWorkstation===true)return observe('Attend qu’un poste se libère','wait');
  if(indoors)return observe('Est sur place, sans activité observable');
  return observe(n.plan.outdoor?'En pause à l’extérieur':'N’est pas encore à son poste','prepare');
 }
 if(n.publicLookout&&!indoors&&['leisure','social'].includes(n.plan.kind))
  return observe(reducedMotion?'Prend l’air':'S’arrête pour regarder les alentours','survey');
 if(outdoorArea)return observe(reducedMotion?'Prend une pause au jardin':'Prend une pause et regarde le jardin','rest');
 return observe(reducedMotion?'Prend un moment sur place':'S’arrête un moment et regarde autour','look-around');
}
// Short, authored fictional thoughts grounded in the current world state.
// Kept separate from conversations, saved memory, and generated dialogue.
export function visibleResidentThought(n,activity){
 const plan=n?.plan;
 if(!plan||!activity||n.held||n.conversationGesture||['hygiene','rest','sleep'].includes(plan.kind))return null;
 if(n.physicalAccessBlocked)return 'Je ne peux pas passer par cette entrée.';
 if(n.closedAppointment&&n.closedAppointment.key===plan.key)return 'Le lieu est encore fermé. J’attends que ça ouvre.';
 if(n.waitingForWorkstation)return 'J’attends qu’un poste se libère pour pouvoir travailler.';
 if(n.motionQueued||n.streetWaiting)return 'Je laisse le passage se dégager avant d’avancer.';
 if(n.walking){
  if(plan.waterDuty===true){
   if(plan.stage==='boire')return plan.place==='gare'?'Je vais boire au centre d’approvisionnement.':'Je vais chercher de l’eau.';
   if(plan.stage==='pause-eau-maison'&&plan.place==='home')return 'Je vais boire à la maison.';
   if(plan.stage==='pause-eau-travail'&&plan.kind==='work')return 'Je prends une pause pour boire de l’eau.';
  }
  if(plan.stage==='pantry-sufficient'&&plan.place==='home')return 'Il me reste assez de provisions à la maison.';
  if(plan.stage==='pantry-return')return 'Je rapporte mes provisions à la maison.';
  if(plan.stage==='material-return')return 'Je rapporte ma pièce chez moi.';
  if(plan.directorTag==='refuge')return 'Si je vais au Refuge, je peux manger sans payer.';
  if(plan.stage==='meal-closed-home')return plan.mealStaffUnavailable?'Personne ne peut me servir. Je rentre manger.':'J’ai encore de quoi manger à la maison.';
  if(plan.stage==='meal-closed-alternative')return 'Je vais essayer un autre comptoir qui peut me servir.';
  return null;
 }
 if(plan.kind==='meal'&&activity.servedWithoutSeat===true)return 'J’ai reçu ma portion. J’attends une place pour manger.';
 if(activity.mealPauseDone===true||activity.pose==='sit-eat'||activity.pose==='eat'||activity.pose==='sit-drink')return null;
 if(Number.isFinite(n.hunger)&&n.hunger>=76)return 'J’ai besoin de manger avant de poursuivre.';
 if(Number.isFinite(n.energy)&&n.energy<27)return 'Il me faut un moment pour récupérer.';
 // The rendered exercise, not the schedule, supports this present-tense thought.
 if(n.observedLeisure?.pose===activity.pose&&Object.hasOwn(parkThought,activity.pose))
  return activity.label==='Prend une pause dans l’aire d’activité'?'Ça me fait du bien de prendre l’air.':parkThought[activity.pose];
 if(activity.constructionStep==='permit')return 'Je vérifie le lot avant de payer le permis.';
 if(activity.constructionStep==='frame')return 'Je prépare la première pièce de l’ossature.';
 if(activity.constructionStep==='roof')return 'Je vérifie comment la pièce du toit s’ajuste.';
 if(activity.gymWarmup)return 'Je m’échauffe à mon rythme.';
 if(activity.electronicsDisplay)return 'Je compare les pièces avant de choisir.';
 if(activity.policeGuide)return 'Je regarde où je peux demander de l’aide.';
 if(activity.belvedereLookout)return 'J’aime voir le quartier d’un autre angle.';
 if(activity.confirmedLookout)return activity.opticalVisit==='stars'?'Je cherche mes repères pour retrouver une constellation.':
  activity.opticalVisit==='lights'?'Je regarde comment la lumière change au-dessus des tours.':'J’aimerais savoir où vont ces nuages.';
 if(activity.label==='Vérifie les commandes d’une laveuse')return 'Je vérifie si je peux utiliser cette laveuse.';
 if(activity.label==='Écoute les sons du centre, assise sur un banc')return 'J’aime écouter le rythme des chariots.';
 if(activity.label==='Attend le début de la projection')return 'J’attends que la projection commence.';
 if(n.publicLookout)return 'Je ralentis un peu pour regarder le quartier.';
 if(plan.kind==='meal'&&['idle','sit-social'].includes(activity.pose))return plan.place==='home'?'Je regarde ce que j’ai à préparer.':'J’attends qu’on me serve.';
 return null;
}
