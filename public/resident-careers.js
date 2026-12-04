// Real vacancies in the fictional city. A worker does not leave their former
// shift unless a named mentor, current vacancy and completed orientation exist.
export const VACANCIES=Object.freeze({
 textile:{required:'textile',minimum:2,worker:'emma',selector:'zara',mentor:'zara',place:'vetements',start:810,end:1125,role:'Répare et prépare les vêtements de seconde vie',
  why:'Je voudrais faire de la réparation mon vrai métier, pas justifier un rachat dès qu’une couture lâche.',
  instruction:'Vérifie d’abord la trame et l’endroit où le tissu tire. Si la fibre est encore saine, choisis un fil que tu peux découdre.',
  practice:'Je compare les deux coutures sur la chute. Celle-ci tient mieux quand je tire dans le sens du tissu.',
  feedback:'Oui. Maintenant vérifie sans regarder la marque. Si le fil traverse trop près du bord, la couture va rouvrir.'},
 audio:{required:'repair',minimum:2,worker:'lucas',selector:'enzo',mentor:'enzo',place:'electronique',start:1150,end:1370,role:'Diagnostique les appareils audio au comptoir électronique',
  why:'J’aime les archives, mais j’ai envie de sauver les lecteurs qui permettent encore d’écouter les voix.',
  instruction:'Commence par vérifier le câble du banc et son alimentation. Même un appareil sain sonne faux si la référence est mauvaise.',
  practice:'La sortie craque sur le premier câble mais pas sur le second. Je note le câble en cause au lieu de condamner le lecteur.',
  feedback:'C’est ce qu’il faut. Fais aussi un essai sur une entrée connue avant de promettre qu’un bruit a disparu.'}
});
const max=1e8;
const entries=Object.entries(VACANCIES);
const minuteOf=m=>(Math.floor(m)%1440+1440)%1440;
const available=n=>n?.plan&&!n.walking&&!n.route?.length&&!n.held&&!n.sleeping&&!n.busy&&n.energy>=25&&n.hunger<82;
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===k;
export function validateResidentCareers(save,known){
 return (exact(save,'records,version')||exact(save,'records,referrals,version'))&&save.version===1&&Array.isArray(save.records)&&save.records.length<=entries.length&&
  new Set(save.records.map(e=>e?.id)).size===save.records.length&&save.records.every(e=>exact(e,'id,minute')&&Object.hasOwn(VACANCIES,e.id)&&
   known(VACANCIES[e.id].worker)&&known(VACANCIES[e.id].mentor)&&known(VACANCIES[e.id].selector)&&Number.isInteger(e.minute)&&e.minute>=0&&e.minute<=max-1440)&&
  (save.referrals===undefined||Array.isArray(save.referrals)&&save.referrals.length<=entries.length&&new Set(save.referrals.map(e=>e?.id)).size===save.referrals.length&&
   save.referrals.every(e=>exact(e,'agent,id,minute,status')&&Object.hasOwn(VACANCIES,e.id)&&known(VACANCIES[e.id].worker)&&known(e.agent)&&
     ['jade','freya','uma'].includes(e.agent)&&Number.isInteger(e.minute)&&e.minute>=0&&e.minute<=max&&['pending','notified','declined'].includes(e.status)));

}
export function createResidentCareers({residents=[],saved,location,relation,venueOpen,canAfford,publish,progress,advisor,onReferral,skillLevel,canSelect,handoffGap}={}){
 const cast=new Map(residents.map(n=>[n.id,n])),names=id=>cast.get(id)?.name||id;
 const known=id=>cast.has(id),restored=validateResidentCareers(saved,known)?saved:null,records=new Map((restored?.records||[]).map(r=>[r.id,{...r}]));
 const referrals=new Map((restored?.referrals||[]).map(r=>[r.id,{...r}]));
 let revision=0,lastDay=-1,lastActive='';
 const activeAt=r=>1440*(Math.floor(r.minute/1440)+1)+VACANCIES[r.id].start;
 const allowedToSelect=x=>canSelect?.(x.place,x.selector)!==false;
 const offerFor=id=>entries.find(([,x])=>x.worker===id);
 const qualification=x=>({skill:x.required,minimum:x.minimum,level:skillLevel?.(x.worker,x.required)??x.minimum});
 const qualified=x=>qualification(x).level>=x.minimum;
 const gapFor=x=>handoffGap?.(x.worker,[...records.keys()].map(id=>VACANCIES[id].worker))||null;
 function viable(x,a,b,minute){
  if(!allowedToSelect(x)||gapFor(x)||!available(a)||!available(b)||(!skillLevel&&a.xp<7)||!qualified(x)||a.credits<18||a.plan.kind==='work'||b.plan.kind!=='work'||b.plan.place!==x.place||
   venueOpen?.(x.place,minute)!==true||canAfford?.(x.mentor)===false)return false;
  const tie=relation?.(a.id,b.id)||{};
  return (tie.enmity||0)<24&&(tie.rivalry||0)<48;
 }
 function refresh(minute){
  if(!Number.isFinite(minute)||minute<0)return;
  const day=Math.floor(minute/1440),active=[...records.values()].filter(r=>minute>=activeAt(r));
  const stamp=active.map(r=>r.id).join('|');
  if(day===lastDay&&stamp===lastActive)return;
  lastDay=day;lastActive=stamp;
  publish?.(active.map(r=>({...VACANCIES[r.id],id:r.id})));revision++;
 }
 function route(n,base,m,mode){
  if(!base||!Number.isFinite(m))return null;
  const entry=offerFor(n.id);if(!entry)return null;
  const [id,x]=entry,r=records.get(id);
  if(mode!=='visit'&&r&&m>=activeAt(r)){
   const epoch=Math.floor(m/1440),clock=minuteOf(m),start=clock>=x.start&&clock<x.end;
   if(start&&base.kind!=='rest'&&base.kind!=='hygiene')return {...base,kind:'work',place:x.place,label:x.role,day:epoch,stage:'career-shift',key:epoch+':career:'+id,
    directorTag:'visit',serviceInterior:true,outdoor:false,career:true,careerMentor:x.mentor,advancesCraft:true};
   if(base.kind==='work')return {...base,kind:'leisure',place:'home',label:'Prend du temps chez soi avant son nouveau quart',key:base.key+'|career-free',
    stage:'career-free',serviceInterior:false,outdoor:false,communityDuty:false,dutyId:null,directorTag:'visit'};
   return null;
  }
  if(mode==='signed'||r||!['leisure','errand'].includes(base.kind)||base.meetingId||base.outdoor||n.held||(!skillLevel&&n.xp<7)||n.credits<18||n.energy<33||n.hunger>68)return null;
  const referral=referrals.get(id);
  if(referral?.status==='pending'&&advisor?.(m)){
   return {...base,kind:'errand',place:'ecole',label:'Consulte le Centre de recrutement au sujet d’une offre',key:base.key+'|centre:'+id,
    stage:'career-centre',directorTag:'visit',serviceInterior:true,outdoor:false};
  }
  if(referral?.status==='declined'||!qualified(x)||!allowedToSelect(x)||gapFor(x))return null;
  const peer=cast.get(x.mentor);
  if(!available(peer)||peer.plan.kind!=='work'||location?.(peer)?.venueId!==x.place||venueOpen?.(x.place,m)!==true||canAfford?.(x.mentor)===false)return null;
  const tie=relation?.(n.id,peer.id)||{};
  if((tie.enmity||0)>=24||(tie.rivalry||0)>=48)return null;
  return {...base,place:x.place,label:'Va rencontrer '+names(x.mentor)+' au sujet du poste',key:base.key+'|candidature:'+id,
   directorTag:'visit',serviceInterior:true,outdoor:false};
 }
 function scene(a,b,{place,minute}={}){
  for(const [learner,teacher] of [[a,b],[b,a]]){
   const entry=offerFor(learner.id);if(!entry)continue;
   const [id,x]=entry;if(records.has(id)||['pending','declined'].includes(referrals.get(id)?.status)||teacher.id!==x.mentor||x.place!==place||!viable(x,learner,teacher,minute))continue;
   const here=location?.(learner),there=location?.(teacher);
   if(here?.venueId!==place||here?.buildingId!==there?.buildingId||there?.venueId!==place)continue;
   const talk=['Salut '+names(teacher.id)+'. J’ai vu que tu cherchais du monde. Tu as une minute ?', 'Oui, bienvenue. Qu’est-ce qui te donne envie de changer ?',
    x.why,'Alors on essaie au banc de démonstration. '+x.instruction,x.practice,x.feedback,
    'Je pourrais faire l’essai de nouveau sans indication. Je veux être capable d’expliquer mon choix au prochain client.',
    'C’est une bonne base. Je te propose un vrai quart à partir de demain. Tu gardes ton poste d’ici là, le temps de passer le relais.',
    'Ça me va. Je termine ce que j’ai commencé à mon autre poste, puis je reviens pour le quart.',
    'Parfait. Je te laisse la fiche du poste. Si tu bloques, on revoit l’exercice plutôt que de cacher le problème.'];
   return {documented:true,lesson:true,delta:3,moment:'poste:'+id+':'+Math.floor(minute/1440),topic:'poste:'+id,
    careerOffer:{id},lines:talk.map((text,i)=>({text,speakerId:i%2?teacher.id:learner.id,listenerId:i%2?learner.id:teacher.id}))};
  }
  return null;
 }
 function complete(token,minute){
  const id=token?.id;if(!Object.hasOwn(VACANCIES,id)||records.has(id)||['pending','declined'].includes(referrals.get(id)?.status)||!Number.isFinite(minute)||minute>max-1440)return false;
  const x=VACANCIES[id],a=cast.get(x.worker),b=cast.get(x.mentor);
  if(!viable(x,a,b,minute)||location?.(a)?.venueId!==x.place||location?.(b)?.venueId!==x.place||location(a)?.buildingId!==location(b)?.buildingId)return false;
  const record={id,minute:Math.floor(minute)};records.set(id,record);revision++;
  progress?.({...record,actor:x.worker,partner:x.mentor,place:x.place,note:'Sélection après vérification de la compétence. Essai accompagné par '+names(x.mentor)+' réussi : '+x.feedback+' Offre de '+names(x.selector)+' acceptée. Premier quart prévu demain.'});
  return true;
 }
 function report(id,minute){
  const entry=offerFor(id);if(!entry)return null;
  const [key,x]=entry,r=records.get(key),q=qualification(x);
  return {phase:r?(minute>=activeAt(r)?'active':'offered'):'considering',venue:x.place,mentor:names(x.mentor),selector:names(x.selector),role:x.role,motive:x.why,
   start:x.start,end:x.end,qualification:q,qualificationReady:q.level>=q.minimum,handoffGap:r?null:gapFor(x),minute:r?.minute,activeAt:r?activeAt(r):null};
 }
 function listings(minute){
  return entries.map(([id,x])=>{
   const filled=records.has(id),gap=filled?null:gapFor(x),funded=canAfford?.(x.mentor)!==false,referral=referrals.get(id),q=qualification(x);
   return {id,place:x.place,role:x.role,mentor:names(x.mentor),candidate:names(x.worker),start:x.start,end:x.end,
    open:!filled&&!gap&&funded&&allowedToSelect(x),handoffGap:gap,filled,funded,authorized:allowedToSelect(x),selector:names(x.selector),firstShift:filled?activeAt(records.get(id)):null,qualification:q,qualificationReady:q.level>=q.minimum,referral:referral?.status||null,availableNow:available(cast.get(x.mentor))&&location?.(cast.get(x.mentor))?.venueId===x.place};
  });
 }
 function refer(id,raw,agent){
  const m=Math.floor(raw),x=Object.hasOwn(VACANCIES,id)?VACANCIES[id]:null;
  if(!x||!allowedToSelect(x)||gapFor(x)||records.has(id)||referrals.has(id)||canAfford?.(x.mentor)===false||advisor?.(m)!==agent||!known(agent)||!Number.isInteger(m)||m<0||m>max||
   !['jade','freya','uma'].includes(agent)||!known(x.worker))return false;
  const row={agent,id,minute:m,status:'pending'};referrals.set(id,row);revision++;
  onReferral?.({...row,worker:x.worker,place:'ecole'});
  return true;
 }
 function visitCenter(raw){
  const m=Math.floor(raw),agent=advisor?.(m);if(!Number.isInteger(m)||m<0||m>max||!['jade','freya','uma'].includes(agent))return;
  for(const [id,r] of referrals){
   const vacancy=VACANCIES[id],n=cast.get(vacancy.worker),a=cast.get(agent),loc=location?.(n),staffLoc=location?.(a);if(r.status!=='pending'||records.has(id)||
    !available(n)||!available(a)||n.plan?.stage!=='career-centre'||a.plan?.kind!=='work'||loc?.venueId!=='ecole'||staffLoc?.venueId!=='ecole'||loc.buildingId!==staffLoc.buildingId||
    Math.hypot(n.x-a.x,n.z-a.z)>6)continue;
   const conflict=!allowedToSelect(vacancy)||(relation?.(n.id,vacancy.mentor)?.enmity||0)>=24||canAfford?.(vacancy.mentor)===false;
   r.status=conflict?'declined':'notified';r.agent=agent;r.minute=m;revision++;
   onReferral?.({...r,worker:n.id,place:'ecole'});
  }
 }
 return Object.freeze({refresh,route,scene,complete,report,listings,refer,visitCenter,get revision(){return revision;},
  snapshot:()=>({version:1,records:[...records.values()].map(r=>({...r})),...(referrals.size?{referrals:[...referrals.values()].map(r=>({...r}))}:{})})});
}

// Pilot only: validates a single in-world relay proposal. It does not change
// anyone's route, hours, job, or payroll. Live evidence comes from the caller.
const AUDIO_RELAY=Object.freeze({candidate:'malik',incumbent:'lucas',venue:'electronique',skill:'repair',minimum:2,start:860,duration:240});
const relayMinute=m=>Number.isSafeInteger(m)&&m>=0&&m<=max;
const relayWindow=(start,end)=>relayMinute(start)&&relayMinute(end)&&minuteOf(start)===AUDIO_RELAY.start&&end===start+AUDIO_RELAY.duration;
function validAudioRelaySave(saved){
 if(!exact(saved,'row,version')||saved.version!==1)return false;
 const r=saved.row;if(r===null)return true;
 return exact(r,'accepted,end,exercise,proposed,relay,start')&&relayWindow(r.start,r.end)&&relayMinute(r.proposed)&&r.proposed<r.start&&
  (r.accepted===null||relayMinute(r.accepted)&&r.accepted>=r.proposed&&r.accepted<r.start)&&
  (r.exercise===null||r.accepted!==null&&relayMinute(r.exercise)&&r.exercise>=r.accepted&&r.exercise<r.start)&&
  (r.relay===null||r.exercise!==null&&relayMinute(r.relay)&&r.relay>=r.start&&r.relay<r.end);
}
export function createAudioReliefPilot({saved,planAt,skillLevel,location,observe,onReceipt}={}){
 let row=validAudioRelaySave(saved)&&saved.row?{...saved.row}:null;
 const good=()=>({ok:true}),fail=reason=>({ok:false,reason});
 const qualified=()=>{const level=skillLevel?.(AUDIO_RELAY.candidate,AUDIO_RELAY.skill);return Number.isInteger(level)&&level>=AUDIO_RELAY.minimum;};
 function conflict(){
  for(let m=row.start;m<row.end;m++){
   const plan=planAt?.(AUDIO_RELAY.candidate,m);
   // Refuse unknown calendars, appointments, essential needs and any existing work.
   if(!plan||plan.meetingId||!['leisure','errand','social'].includes(plan.kind))return true;
  }
  return false;
 }
 const proof=(kind,minute)=>observe?.(kind,Object.freeze({...AUDIO_RELAY,...row,minute}))===true;
 function propose({start,end,minute}={}){
  if(row)return fail('duplicate');
  if(!relayWindow(start,end)||!relayMinute(minute)||minute>=start)return fail('window');
  row={start,end,proposed:minute,accepted:null,exercise:null,relay:null};return good();
 }
 function assessConsent({actor,minute}={}){
  if(!row||actor!==AUDIO_RELAY.candidate||!relayMinute(minute)||minute<row.proposed||minute>=row.start||row.accepted!==null)return fail('consent');
  if(!qualified())return fail('skill');
  if(conflict())return fail('schedule');
  return good();
 }
 function accept({actor,minute}={}){
  const assessment=assessConsent({actor,minute});
  if(!assessment.ok)return assessment;
  if(!proof('consent',minute))return fail('consent');
  row.accepted=minute;return good();
 }
 function exercise({actor,minute}={}){
  if(!row||row.accepted===null||row.exercise!==null||actor!==AUDIO_RELAY.candidate||!relayMinute(minute)||minute<row.accepted||minute>=row.start)return fail('unprepared');
  if(!qualified())return fail('skill');
  if(conflict())return fail('schedule');
  if(!proof('exercise',minute))return fail('exercise');
  row.exercise=minute;return good();
 }
 function handoff({minute}={}){
  if(!row||row.exercise===null)return fail('unprepared');
  if(row.relay!==null)return fail('duplicate');
  if(!relayMinute(minute)||minute<row.start||minute>=row.end)return fail('window');
  if(!qualified())return fail('skill');
  if(conflict())return fail('schedule');
  const a=location?.(AUDIO_RELAY.candidate),b=location?.(AUDIO_RELAY.incumbent);
  if(a?.type!=='venue'||b?.type!=='venue'||a.venueId!==AUDIO_RELAY.venue||b.venueId!==AUDIO_RELAY.venue||
     typeof a.buildingId!=='string'||!a.buildingId||a.buildingId!==b.buildingId)return fail('presence');
  if(!proof('work',minute))return fail('work');
  row.relay=minute;
  onReceipt?.(Object.freeze({candidate:AUDIO_RELAY.candidate,incumbent:AUDIO_RELAY.incumbent,venue:AUDIO_RELAY.venue,minute}));
  return good();
 }
 return Object.freeze({propose,assessConsent,accept,exercise,handoff,snapshot:()=>({version:1,row:row?{...row}:null})});
}

// Adapter for an authored consent scene. Only the canonical engine returning
// the issued token and the fully spoken transcript can acknowledge consent.
export function createAudioReliefConsent({saved,planAt,skillLevel,location,willing,observe,onReceipt}={}){
 const issued=new WeakMap();
 let acknowledging=false;
 const pilot=createAudioReliefPilot({saved,planAt,skillLevel,location,onReceipt,
  observe:(kind,ctx)=>kind==='consent'?acknowledging:observe?.(kind,ctx)===true});
 const {candidate,incumbent,venue,skill,minimum}=AUDIO_RELAY;
 function together(){
  const a=location?.(candidate),b=location?.(incumbent);
  return a?.type==='venue'&&b?.type==='venue'&&a.venueId===venue&&b.venueId===venue&&
   typeof a.buildingId==='string'&&a.buildingId.length>0&&a.buildingId===b.buildingId;
 }
 function scene(a,b,{place,minute}={}){
  const row=pilot.snapshot().row,m=Math.floor(minute);
  const actors=new Map([[a?.id,a],[b?.id,b]]),malik=actors.get(candidate),lucas=actors.get(incumbent);
  if(!row||row.accepted!==null||place!==venue||!relayMinute(m)||m<row.proposed||m>=row.start||
     !available(malik)||!available(lucas)||lucas.plan.kind!=='work'||lucas.plan.place!==venue||malik.plan.kind==='work'||
     !together()||!(skillLevel?.(candidate,skill)>=minimum)||willing?.({candidate,incumbent,start:row.start,end:row.end,minute:m})!==true)return null;
  const eligibility=pilot.assessConsent({actor:candidate,minute:m});
  const blocked=eligibility.reason==='schedule';
  if(!eligibility.ok&&!blocked)return null;
  const text=[
   'Je pense changer de rôle. Est-ce que tu voudrais essayer de prendre mon ancien quart au comptoir ?',
   'Je veux garder mes autres engagements. On peut regarder le quart avant que je réponde ?',
   'De 14 h 20 à 18 h 20. Rien ne change tant qu’on n’a pas fait un essai et transmis le poste ensemble.',
   blocked?'Ce quart ne cadre pas avec mon horaire. Je ne prends pas l’essai à cette heure-là.':'J’accepte de faire l’essai pour ce quart, si mon horaire reste libre. Ça ne veut pas dire que je prends le poste.',
   blocked?'D’accord. Je garde mon quart. On pourra chercher un autre moment.':'D’accord, on garde les horaires tels quels pour l’instant.'
  ];
  const lines=text.map((line,i)=>({speakerId:i%2?candidate:incumbent,listenerId:i%2?incumbent:candidate,text:line}));
  if(blocked)return {documented:true,delta:0,moment:'releve-audio-refus:'+row.start,topic:'releve-audio',lines};
  const token=Object.freeze({id:'audio-relief'});
  issued.set(token,{speaker:candidate,minute:m,lines:lines.map(l=>[l.speakerId,l.text])});
  return {documented:true,delta:1,moment:'releve-audio:'+row.start,topic:'releve-audio',careerOffer:token,lines};
 }
 function complete(token,minute,transcript){
  const entry=issued.get(token);
  if(!entry||!together()||transcript?.place!==venue||transcript.outcome!=='complete'||
    !Array.isArray(transcript.lines)||transcript.lines.length!==entry.lines.length||
    !entry.lines.every(([speaker,text],i)=>transcript.lines[i]?.[0]===speaker&&transcript.lines[i][1]===text))return false;
  const row=pilot.snapshot().row,m=Math.floor(minute);
  if(!row||m<entry.minute||willing?.({candidate,incumbent,start:row.start,end:row.end,minute:m})!==true)return false;
  issued.delete(token);acknowledging=true;
  try{return pilot.accept({actor:entry.speaker,minute:m}).ok;}finally{acknowledging=false;}
 }
 return Object.freeze({pilot,scene,complete});
}

// Local training bench. Results come from the two cable paths in a small
// simulated signal chain, not from the actor's spoken diagnosis. A passing
// exercise is scoped to the named learner, supervisor and proposed shift.
export function createAudioRelayExercise({start,location,active}={}){
 const {candidate,incumbent,venue}=AUDIO_RELAY;
 const setup=relayMinute(start)&&minuteOf(start)===AUDIO_RELAY.start;
 let phase='reference',building=null,first=null,last=null,passed=null;
 const fail=reason=>({ok:false,reason});
 function sharedBench(){
  const a=location?.(candidate),b=location?.(incumbent);
  return active?.()===true&&a?.type==='venue'&&b?.type==='venue'&&a.venueId===venue&&b.venueId===venue&&
   a.buildingId&&a.buildingId===b.buildingId&&(!building||building===a.buildingId)?a.buildingId:null;
 }
 const compare=(tone,damaged)=>{
  const observed=tone.map((value,i)=>value+(damaged&&i%2===0?.22:0));
  return Object.freeze({tone:Object.freeze([...tone]),observed:Object.freeze(observed),
   reading:observed.some((value,i)=>Math.abs(value-tone[i])>.05)?'parasites':'signal-clair'});
 };
 function act({actor,action,minute}={}){
  if(!setup||actor!==candidate||!relayMinute(minute)||minute>=start||(last!==null&&minute<last))return fail('session');
  const at=sharedBench();
  if(!at)return fail('supervision');
  const actions={reference:'suspect',suspect:'remplacement',remplacement:'contre-essai','contre-essai':'terminé'};
  if(action!==phase||!Object.hasOwn(actions,action))return fail('étape');
  building=at;first??=minute;last=minute;phase=actions[action];
  const measurement=action==='remplacement'?null:compare(action==='contre-essai'?[.25,.1,-.25,-.1]:[.2,-.2,.2,-.2],action==='suspect');
  if(action==='contre-essai'&&measurement.reading==='signal-clair')passed=minute;
  return {ok:true,phase,...(measurement||{})};
 }
 function witness(ctx){
  return passed!==null&&ctx?.candidate===candidate&&ctx.incumbent===incumbent&&ctx.start===start&&
   relayMinute(ctx.accepted)&&ctx.accepted<=first&&relayMinute(ctx.minute)&&ctx.minute>=passed&&ctx.minute<start&&!!sharedBench();
 }
 return Object.freeze({act,witness,view:()=>({phase,passed})});
}
