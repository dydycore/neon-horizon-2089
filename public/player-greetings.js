// Local, ephemeral NPC initiative. This layer does not call the API, advance
// friendships, set an NPC's destination, or store anything in the save.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const mix=(a,b,k)=>a+(b-a)*k;
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const textKey=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const freeKinds=new Set(['leisure','social','errand','meal']);
const inTransit=new Set(['arriving','moving','leaving','entering','queued-exit','queued-entry','settling']);
const baseText={
 open:['Tu viens de loin ?', 'Tu cherches quelque chose dans le coin ?', 'Tu t’arrêtes souvent ici ?'],
 exact:['Tu cherches une adresse précise ?', 'Qu’est-ce qui t’a fait prendre cette rue ?', 'Tu veux un repère pour le chemin ?'],
 soft:['Ça va, ce coin te plaît ?', 'Tu fais aussi une petite pause ?', 'Ça te va si je te demande ce que tu cherches ?'],
 playful:['Tu sais où tu vas, ou tu improvises comme moi ?', 'On se croise souvent ou c’est la rue qui est petite ?', 'Tu prends toujours les chemins les moins évidents ?'],
 curious:['Qu’est-ce qui a attiré ton regard en arrivant ?', 'Quel détail t’a surprise ici ?', 'Tu connais déjà un coin que tu voudrais revoir ?'],
 familiar:['Ça va mieux depuis qu’on s’est croisés ?', 'Qu’est-ce qui t’amène par ici aujourd’hui ?', 'T’as trouvé un coin à toi dans le quartier ?'],
 garden:['C’est le calme ou les plantes qui t’ont attirée ici ?', 'Tu préfères ce coin quand il pleut ou quand il fait sec ?'],
 market:['Tu viens repérer les étals ou t’as quelque chose de précis en tête ?', 'Tu connais déjà les bonnes échoppes du coin ?'],
 meal:['Tu as déjà goûté quelque chose ici ?', 'Tu viens pour la cuisine ou pour le calme ?'],
 atelier:['Tu répares aussi tes affaires, quand ça casse ?', 'Ton premier réflexe quand un objet casse, c’est de l’ouvrir ou de l’écouter ?'],
 archive:['Tu préfères voir la trace originale ou l’entendre racontée ?', 'Tu connais déjà les cadres à récits, ou c’est la première fois ?'],
 night:['Tu aimes cette rue de nuit ?', 'C’est plus simple pour toi de te repérer quand les enseignes s’allument ?'],
};
export function greetingTemperament(actor){
 const s=textKey(actor?.personality);
 if(/curieu|imagin|creativ|reveur/.test(s))return 'curious';
 if(/drol|taquin|joueu|sarcas|moqueu|espiegl|humour|rieu/.test(s))return 'playful';
 if(/methodi|precis|scepti|rigour|pragmati|analyt|meticul/.test(s))return 'exact';
 if(/douce|patient|calme|sensible|reserv|introvert|discr/.test(s))return 'soft';
 return 'open';
}
// Only recognized period vocabulary from the resident's own recent exchange.
export function periodSpeechClue(history=[]){
 const last=Array.isArray(history)?history.filter(r=>r?.role==='user'&&typeof r.content==='string').slice(-4).reverse():[];
 const terms=[[/\bcellulaire\b/,'cellulaire'],[/\bcle usb\b/,'clé USB'],[/\blecteur dvd\b/,'lecteur DVD'],[/\bdisquette\b/,'disquette'],[/\bmagnetoscope\b/,'magnétoscope'],[/\btelephone fixe\b/,'téléphone fixe'],[/\bteleavertisseur\b/,'téléavertisseur']];
 for(const row of last){
  const q=textKey(row.content);
  for(const [pattern,term] of terms)if(pattern.test(q))return term;
 }
 return null;
}
const attireQuestion={
 curious:'Ta tenue a une coupe que je ne vois pas souvent ici. C’est un style de chez toi ?',
 playful:'Ta tenue, là, c’est du rétro ou c’est moi qui manque de repères ?',
 exact:'Je reconnais pas cette coupe. Ça date de quand, ton vêtement ?',
 soft:'Je peux te demander d’où vient ta tenue ? Je n’en vois pas souvent des comme ça.',
 open:'Salut. J’aime bien ta tenue. C’est courant là d’où tu viens ?'
};
export function playerCuriosityLine(actor,{outfit=false,heardTerm=null}={}){
 const style=greetingTemperament(actor);
 if(typeof heardTerm==='string'&&heardTerm){
  return style==='exact'?'Quand tu as dit « '+heardTerm+' », tu parlais de quoi exactement ?':
   style==='playful'?'Attends, « '+heardTerm+' », c’est quoi chez toi ? Ici, on dit pas ça.':
   'Tu as dit « '+heardTerm+' » tantôt. Ça veut dire quoi pour toi ?';
 }
 return outfit===true?attireQuestion[style]:null;
}
// Pick a motive from a real activity or a detail the resident can notice.
export function strangerGreetingMotive(actor,{venueId='',met=false,aloneFor=0,noticeArrivalClothes=false,publicPlace=false}={}){
 if(met||!actor?.plan)return null;
 const style=greetingTemperament(actor),kind=actor.plan.kind;
 const focus=textKey([actor.role,actor.profile?.work,actor.profile?.goal,actor.plan.label].filter(Boolean).join(' '));
 const fashion=/vetement|coutur|stylis|textil|tailleur|broder|tenue/.test(focus);
 if(fashion&&noticeArrivalClothes)return {kind:'clothes',text:playerCuriosityLine(actor,{outfit:true}),weight:.52,quick:true};
 if(aloneFor>=40&&['curious','open','soft'].includes(style))
  return {kind:'help',text:style==='soft'?'Excuse-moi. Si tu cherches ton chemin, je peux essayer de t’aider.':'Hé, ça va ? Tu cherches un endroit dans le quartier ?',weight:.46,quick:false};
 if(publicPlace&&kind==='leisure'&&actor.plan.parkPause&&!['exact','soft'].includes(style))
  return {kind:'pause',text:'Je prends une petite pause ici. Ça te dit de rester un moment ?',weight:.30,quick:false};
 if(publicPlace&&kind==='errand'&&actor.plan.outdoor===true&&['curious','open'].includes(style)&&actor.toilet<68)
  return {kind:'errand',text:'Excuse-moi, je fais une course dans le coin. Tu connais bien le quartier ?',weight:.25,quick:true};
 if(['curious','playful','open'].includes(style)&&publicPlace)
  return {kind:'hello',text:style==='playful'?'Hé, salut ! Je ne crois pas qu’on se soit croisés.':'Salut ! Comment ça va ?',weight:.11,quick:false};
 return null;
}
export function playerGreetingQuestion(actor,{scene='street',venueId='',minute,met=false,sequence=0,previous=''}={}){
 const theme=greetingTemperament(actor),venue=textKey(venueId),hour=Number.isFinite(minute)?((minute%1440)+1440)%1440/60:null;
 const local=actor?.plan?.kind==='meal'&&scene!=='street'?'meal':/jardin|serre/.test(venue)?'garden':
  /marche|epicerie|friperie/.test(venue)?'market':/atelier|repara/.test(venue)?'atelier':
  /bibli|mnemo/.test(venue)?'archive':scene==='street'&&hour!==null&&(hour>=21||hour<5)?'night':null;
 const options=[...baseText[theme],...(met?baseText.familiar:[]),...(local?baseText[local]:[])];
 // Locale topics get a distinct chance but do not give every resident the same opener.
 const base=met?baseText.familiar:local&&theme!=='soft'?baseText[local]:baseText[theme];
 const pool=sequence%3===0?base:options,seed=hash(String(actor?.id||'')+':'+theme);
 const index=(seed+Math.max(0,Number.isFinite(sequence)?Math.floor(sequence):0))%pool.length;
 return pool[index]!==previous?pool[index]:pool.find(s=>s!==previous)||options.find(s=>s!==previous)||pool[index];
}
// Fractional intersection along a 2D segment. Y is handled by the sight test.
function segmentBox(a,b,c,pad=0){
 const hw=c.w/2+pad,hd=c.d/2+pad;
 if(!point(c)||!(hw>0&&hd>0))return null;
 let low=0,high=1;
 for(const [key,half] of [['x',hw],['z',hd]]){
  const delta=b[key]-a[key],offset=a[key]-c[key];
  if(Math.abs(delta)<1e-8){if(Math.abs(offset)>=half)return null;continue;}
  const f=(-half-offset)/delta,t=(half-offset)/delta;
  low=Math.max(low,Math.min(f,t));high=Math.min(high,Math.max(f,t));
  if(low>=high)return null;
 }
 return {low,high};
}
const solid=b=>b&&b.solid!==false&&b.active!==false&&(!Number.isFinite(b.h)||b.h>.08);
export function isPlayerGreetingSightClear(eye,actor,obstacles=[],headY=1.55){
 const origin=Array.isArray(eye)?{x:eye[0],z:eye[2]}:eye;
 const y0=Array.isArray(eye)?eye[1]:eye?.y;
 if(!point(origin)||!point(actor)||!Number.isFinite(y0)||!Number.isFinite(headY))return false;
 for(const b of obstacles){
  if(!solid(b))continue;
  const hit=segmentBox(origin,actor,b);
  if(hit&&hit.high>.01&&hit.low<.99){
   const bottom=Number.isFinite(b.bottom)?b.bottom:0,top=Number.isFinite(b.h)?bottom+b.h:Infinity;
   const yA=mix(y0,headY,hit.low),yB=mix(y0,headY,hit.high);
   if(Math.min(yA,yB)<top&&Math.max(yA,yB)>bottom)return false;
  }
 }
 return true;
}
function segmentDistance(a,b,c){
 const dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz;
 const f=len>1e-10?clamp(((c.x-a.x)*dx+(c.z-a.z)*dz)/len,0,1):0;
 return Math.hypot(a.x+dx*f-c.x,a.z+dz*f-c.z);
}
export function isPlayerGreetingStepClear(from,to,{obstacles=[],actors=[],player,actorId,canStand}={}){
 if(!point(from)||!point(to)||dist(from,to)>1.05||!point(player))return false;
 if(canStand&&(!canStand(to.x,to.z)||!canStand(mix(from.x,to.x,.5),mix(from.z,to.z,.5))))return false;
 for(const b of obstacles)if(solid(b)&&segmentBox(from,to,b,.29))return false;
 if(segmentDistance(from,to,player)<.90&&!(dist(from,player)<.90&&dist(to,player)>dist(from,player)))return false;
 return !actors.some(a=>a?.id!==actorId&&point(a)&&segmentDistance(from,to,a)<.66
  &&!(dist(from,a)<.66&&dist(to,a)>dist(from,a)));
}
function allowed(n,blocked,canTalk,outreach=false){
 const plan=n?.plan;
 return !!(point(n)&&typeof n.id==='string'&&plan&&(freeKinds.has(plan.kind)||outreach&&plan.kind==='work')
  &&plan.place!=='home'&&(outreach||!plan.serviceInterior||plan.playerRequest?.startsWith('cherche:'))&&!plan.communityDuty&&(!plan.directorTag||plan.directorTag==='visit')&&!plan.expansionSite
  &&!n.held&&!n.busy&&!n.sleeping&&!n.walking&&!n.motionQueued
  &&n.canTalk!==false&&!inTransit.has(n.motionPhase)&&!inTransit.has(n.streetTransitionPhase)
  &&!blocked?.has(n.id)&&!(n.energy<25||n.hunger>85||n.toilet>80)
  &&(!canTalk||canTalk(n)));
}
export function greetingMotivation(n,{minute,isMet,trust=0,lastTopic}={}){
 const type=greetingTemperament(n);
 const sample=hash(String(n?.id||'')+':greeting');
 const hour=Number.isFinite(minute)?Math.floor(minute%1440/60):12;
 const curiosity={curious:.17,playful:.09,open:.04,exact:-.04,soft:-.17}[type]+((sample%15)-7)*.009;
 const lowEnergy=n?.energy<44?-.14:0,pressure=n?.hunger>62?-.10:0;
 const dusk=hour>=20?(type==='soft'?-.10:type==='curious'?.025:0):0;
 return clamp(curiosity+(isMet?Math.min(.18,trust*.004)+(lastTopic ? .035:0):0)+lowEnergy+pressure+dusk,-.36,.30);
}
function socialChance(n,met,addition=0){
 const style=greetingTemperament(n),base={curious:.93,playful:.85,open:.78,exact:.64,soft:.48}[style];
 return clamp(base+(met ? .20 : 0)+(Number.isFinite(n.social)&&n.social<40?.10:0)+addition,.05,.96);
}
export function createPlayerGreetings({random=Math.random,warmup=5,poll=2.25,globalCooldown=27,individualCooldown=105,linger=7.5,curiousCity=false,groundedFirstContact=false}={}){
 let active=null,offset=null,lastTime=null,nextPoll=0,scene=null,candidate=null,serial=0,offer=null;
 let lastOutreachScan=-Infinity,outreachCandidate=null,quietSince=null,lastStranger=-Infinity;
 const cooldowns=new Map(),topics=new Map(),turns=new Map(),offeredOutreach=new Map(),noticed=new Map();
 const chance=()=>{const n=random();return Number.isFinite(n)?clamp(n,0,1):.5;};
 const store=(map,key,value)=>{map.set(key,value);if(map.size>128)map.delete(map.keys().next().value);};
 const clear=()=>{active=null;offer=null;candidate=null;outreachCandidate=null;};
 const stop=time=>{clear();nextPoll=Math.max(nextPoll,time+2);};
 function tick({time,enabled=false,scene:sceneId,venueId='',minute,player,actors=[],blocked,canTalk,isVisible,isMet,obstacles,canStand,playerMoving=false,playerSeated=false,publicPlace=false,relationship,escortOffer,outreachOffer}={}){
  if(!Number.isFinite(time))return null;
  const dt=lastTime===null?0:clamp(time-lastTime,0,.065);
  if(lastTime===null||time<lastTime||scene!==sceneId){clear();offset=null;lastOutreachScan=-Infinity;quietSince=time;if(lastTime!==null&&time<lastTime)lastStranger=-Infinity;nextPoll=lastTime===null||time<lastTime?time+warmup:Math.max(nextPoll,time+1.5);}
  scene=sceneId;lastTime=time;
  if(!point(player)||!scene){clear();offset=null;return null;}
  let colliderList;
  const walls=()=>colliderList??=(typeof obstacles==='function'?obstacles():obstacles)||[];
  const beyond=a=>dist(a,player)>3.85;
  const shown=a=>typeof isVisible==='function'&&!!isVisible(a);
  const met=a=>isMet?.(a)===true||a.greetingMet===true;
  const details=a=>relationship?.(a)||{};
  if(!enabled||!publicPlace||playerMoving||actors.filter(a=>point(a)&&dist(a,player)<6).length>1)quietSince=time;
  if(quietSince===null)quietSince=time;
  const motive=a=>groundedFirstContact?strangerGreetingMotive(a,{venueId,met:met(a),aloneFor:time-quietSince,
   noticeArrivalClothes:details(a).noticeArrivalClothes===true&&!(noticed.get(a.id)||[]).includes('clothes'),publicPlace}):null;
  const chanceFor=a=>socialChance(a,met(a),relationship?greetingMotivation(a,{...details(a),minute,isMet:met(a)})+(curiousCity?.08:0):0);
  const notMetOutreach=(a,allowShown=false)=>{
   if(!a||!outreachOffer||met(a))return null;
   const o=outreachOffer(a,{scene,venueId,minute});
   if(o?.kind!=='recruitment'||typeof o.key!=='string'||!o.key.trim()||o.key.length>96||
    typeof o.text!=='string'||!o.text.trim()||o.text.length>165||!allowShown&&offeredOutreach.has(JSON.stringify([a.id,o.key])))return null;
   return o;
  };
  let actor=active&&actors.find(a=>a.id===active.id);
  const liveOutreach=active?.outreach?notMetOutreach(actor,!!offer):null;
  if(!enabled||active&&(!actor||!allowed(actor,blocked,canTalk,!!active.outreach)||active.outreach&&liveOutreach?.key!==active.outreach||active.planKey!==actor.plan?.key||dist(player,active.player)>1.45||time>=active.end||beyond(actor)))stop(time);
  if(active&&actor&&!shown({...actor,x:actor.x+(offset?.x||0),z:actor.z+(offset?.z||0)}))stop(time);
  if(active&&actor){
   let posed=actor;
   if(!offer&&!playerMoving&&time<=active.approachEnd&&typeof canStand==='function'&&obstacles&&!playerSeated&&!actor.activityPose?.startsWith('sit')&&dist(actor,player)>2.30){
    const range=dist(actor,player),amount=Math.min(curiousCity?1.03:.72,range-2.25),tx=(player.x-actor.x)*amount/range,tz=(player.z-actor.z)*amount/range;
    const ox=offset?.x||0,oz=offset?.z||0,dx=tx-ox,dz=tz-oz,len=Math.hypot(dx,dz),pace=len?Math.min(1,dt*1.20/len):0;
    const ex=ox+dx*pace,ez=oz+dz*pace,from={x:actor.x+ox,z:actor.z+oz},to={x:actor.x+ex,z:actor.z+ez};
    if(pace>0&&isPlayerGreetingStepClear(from,to,{obstacles:walls(),actors,player,actorId:actor.id,canStand})){
     offset={id:actor.id,x:ex,z:ez,moving:true};posed={...actor,...to};
    }else if(offset)offset.moving=false;
   }else if(offset)offset.moving=false;
   if(offset&&posed===actor)posed={...actor,x:actor.x+offset.x,z:actor.z+offset.z};
   active.heading=Math.atan2(player.x-posed.x,player.z-posed.z);
   if(!offer&&time>=active.start+.23&&dist(posed,player)<=2.72&&(time>=active.approachEnd||dist(posed,player)<=2.32||playerSeated||actor.activityPose?.startsWith('sit'))){
    if(!shown(posed)){stop(time);}else{
     const count=turns.get(actor.id)||0;
     const tie=details(actor),prior=tie.lastTopic,previous=topics.get(actor.id);
     const mission=met(actor)&&typeof tie.missionLine==='string'&&tie.missionLine!==previous;
     const invite=!mission&&tie.canInvite===true&&met(actor)&&count%4===0&&actor.energy>46&&actor.hunger<62;
     const prompt=met(actor)&&count%3===0&&({inquiry:'L’autre fois tu cherchais à comprendre comment tu étais arrivée. T’as trouvé une nouvelle piste ?',craft:'Tu m’avais parlé d’un objet à réparer. Finalement, t’as pu t’en occuper ?',work:'On avait parlé du travail l’autre fois. T’as trouvé ce que tu cherchais ?'})[prior];
     const line=({soft:'Si ça te tente, je peux t’inviter chez moi. On serait plus tranquilles.',
       exact:'J’ai un moment aujourd’hui. Ça te dirait de passer chez moi ?',
       curious:'Tu veux passer chez moi ? Il y a un truc que j’aimerais te montrer.'})[greetingTemperament(actor)]||'Ça te dit de passer chez moi un de ces jours ?';
     const seen=noticed.get(actor.id)||[];
     const key=tie.periodSpeech&&met(actor)?'speech:'+tie.periodSpeech:tie.noticeArrivalClothes?'clothes':null;
     const curiosity=curiousCity&&key&&!seen.includes(key)&&(!met(actor)||key!=='clothes'||count%3===1)&&
      (greetingTemperament(actor)!=='soft'||count%3===2)?playerCuriosityLine(actor,{outfit:key==='clothes',heardTerm:key==='clothes'?null:tie.periodSpeech}):null;
     const stranger=active.motive,motiveLine=stranger?.text;
     const useCuriosity=!liveOutreach&&!mission&&!invite&&!motiveLine&&!!curiosity;
     if(useCuriosity||stranger?.kind==='clothes')store(noticed,actor.id,[...seen.slice(-5),useCuriosity?key:'clothes']);
     const escort=!mission&&!invite&&!useCuriosity&&met(actor)?escortOffer?.(actor,{trust:tie.trust,sequence:count}):null;
     const text=liveOutreach?liveOutreach.text:mission?tie.missionLine:invite?line:motiveLine|| (useCuriosity?curiosity:escort?escort.text:prompt&&prompt!==previous?prompt:playerGreetingQuestion(actor,{scene,venueId,minute,met:met(actor),sequence:count,previous}));
     offer=Object.freeze({id:++serial,actorId:actor.id,name:String(actor.name||'Une personne'),text,...(mission?{mission:true}:{}),...(invite?{invitation:'apartment'}:{}),...(escort?{escort}:{}),...(liveOutreach?{outreach:Object.freeze({key:liveOutreach.key,kind:liveOutreach.kind})}:{})});
     if(liveOutreach)store(offeredOutreach,JSON.stringify([actor.id,liveOutreach.key]),true);
     store(turns,actor.id,count+1);store(topics,actor.id,text);
     active.end=time+linger;quietSince=time;
    }
   }else if(!offer&&time>=active.approachEnd+.16)stop(time);
  }
  if(!active&&offset){
   actor=actors.find(a=>a.id===offset.id);
   if(!actor||Math.hypot(offset.x,offset.z)<.002){offset=null;}
   else{
    const len=Math.hypot(offset.x,offset.z),k=Math.max(0,1-dt*1.22/len),from={x:actor.x+offset.x,z:actor.z+offset.z},to={x:actor.x+offset.x*k,z:actor.z+offset.z*k};
    // Let canonical navigation lead after a fixture/dense crowd has moved
    // into the short offset; don't steer through it to recover the gesture.
    if(k<1&&isPlayerGreetingStepClear(from,to,{obstacles:walls(),actors,player,actorId:actor.id,canStand})){
     offset.x*=k;offset.z*=k;offset.moving=enabled&&k>0;if(!k)offset=null;
    }else offset.moving=false;
   }
  }
  if(active||!enabled||offset)return offer;
  const outreachOnly=playerMoving||time<nextPoll;
  const quickWindow=groundedFirstContact&&playerMoving&&time>=nextPoll&&time-lastStranger>=25;
  if(outreachOnly){
   if((!outreachOffer&&!quickWindow)||time<lastOutreachScan+.24)return offer;
   lastOutreachScan=time;
  }
  let pick=null,pickOutreach=null,pickMotive=null,score=-Infinity;
  for(const n of actors){
   if((cooldowns.get(n.id)||0)>time)continue;
   const d=dist(n,player);
   if(d<(playerSeated ? .85 : 1.15)||d>(curiousCity?3.48:3.30)||((playerSeated||n.activityPose?.startsWith('sit'))&&d>2.72))continue;
   const outreach=notMetOutreach(n);
   if(!allowed(n,blocked,canTalk,!!outreach)||!shown(n))continue;
   const why=motive(n);
   const quick=!outreach&&quickWindow&&d<=2.65&&why?.quick===true;
   if(outreachOnly&&(!outreach||d>2.65)&&!quick)continue;
   if(groundedFirstContact&&!met(n)&&!outreach&&time-lastStranger<25)continue;
   const weight=3.4-d+(outreach?3.1:0)+chanceFor(n)*1.1+(why?.weight||0)+(met(n)&&details(n).missionLine?2.8:0);
   if(weight>score){pick=n;pickOutreach=outreach;pickMotive=why;score=weight;}
  }
  if(!pick){if(outreachOnly)outreachCandidate=null;else{candidate=null;nextPoll=time+poll;}return null;}
  const pending=outreachOnly?outreachCandidate:candidate;
  if(!pending||pending.id!==pick.id){
   if(outreachOnly)outreachCandidate={id:pick.id,time};else{candidate={id:pick.id,time};nextPoll=time+.34;}
   return null;
  }
  if(time-pending.time<.28)return null;
  candidate=null;outreachCandidate=null;
  const stranger=groundedFirstContact&&!met(pick)&&!pickOutreach;
  const threshold=stranger?Math.min(.78,pickMotive?(pickMotive.kind==='hello'?.28:.34+pickMotive.weight*.62):.13):chanceFor(pick);
  if(!pickOutreach&&!(met(pick)&&details(pick).missionLine)&&chance()>threshold){nextPoll=time+poll;return null;}
  if(stranger)lastStranger=time;
  active={id:pick.id,start:time,end:time+1.75,approachEnd:time+(playerMoving&&(pickOutreach||pickMotive?.quick) ? .25 : curiousCity?1.12:.85),planKey:pick.plan.key,player:{x:player.x,z:player.z},heading:0,...(pickMotive?{motive:pickMotive}:{}),...(pickOutreach?{outreach:pickOutreach.key}:{})};
  active.heading=Math.atan2(player.x-pick.x,player.z-pick.z);
  store(cooldowns,pick.id,time+individualCooldown+chance()*24);
  nextPoll=time+globalCooldown+chance()*12;
  return null;
 }
 function present(actor){
  const moving=offset?.id===actor.id&&offset.moving,attending=active?.id===actor.id;
  if(!attending&&offset?.id!==actor.id)return actor;
  const x=actor.x+(offset?.id===actor.id?offset.x:0),z=actor.z+(offset?.id===actor.id?offset.z:0);
  const seated=actor.activityPose?.startsWith('sit');
  return {...actor,x,z,...(attending&&!seated?{heading:active.heading,conversationGesture:offer?'talk':'listen'}:{}),
   ...(moving?{walking:true,activityPose:'walk',conversationGesture:null}: {})};
 }
 function take(id,actorId){
  if(!offer||offer.id!==id||(actorId!==undefined&&offer.actorId!==actorId))return null;
  const current=offer;stop(lastTime);return current;
 }
 return {tick,present,take,get offer(){return offer;},get presenting(){return !!(active||offset);},dismiss:()=>stop(lastTime??0)};
}
export function familiarGreetingMemory(history=[]){
 let answered=0,topic=null,pending=null;
 const greetingOnly=/^(?:(?:salut|allo|bonjour|bonsoir|hello|coucou|yo|ca va|comment ca va|hey|merci|ok|oui|non)\s*)+$/;
 for(const row of Array.isArray(history)?history.slice(-30):[]){
  if(typeof row?.content!=='string')continue;
  if(row.role==='user'){
   const q=textKey(row.content).replace(/[^a-z0-9]+/g,' ').trim();
   pending=/\b(?:cherch\w*|ou est|ou se trouve|ou je peux trouv\w*|trouver|me rendre)\b/.test(q)?'search':
    /\b(?:bac partage|cueillir|fruit|manger)\b/.test(q)?'food':
    /\b(?:repar\w*|prototype|cass\w*)\b/.test(q)?'craft':greetingOnly.test(q)?'hello':null;
   if(pending===null)pending='other';
  }else if(row.role==='assistant'&&pending){
   answered++;
   if(!['hello','other'].includes(pending))topic=pending;
   pending=null;
  }
 }
 return {answered,topic};
}
const passerLines={
 soft:['Salut !','Bonjour. J’espère que ça va.','Ça me fait plaisir de te revoir.'],
 playful:['Hé, salut !','Tiens, on se recroise !','Salut ! Encore toi dans le coin ?'],
 exact:['Salut.','Bonjour, ça va ?','Salut. Bonne journée !'],
 curious:['Salut !','Hé, comment ça va ?','Contente de te revoir par ici.'],
 open:['Salut !','Salut, comment ça va ?','Hé, bonne journée !']
};
const passerTopic={search:'Hé, t’as trouvé ce que tu cherchais, finalement ?',food:'Salut ! T’as trouvé de quoi manger ?',craft:'Salut ! T’as pu t’occuper de ta réparation ?'};
export function createFamiliarPassers({globalDelay=3.5,sameResidentDelay=90}={}){
 let scene=null,next=-Infinity,last=-Infinity;
 const close=new Set(),spoken=new Set(),entries=new Map();
 return {step({time,enabled=true,scene:here,player,moving=false,actors=[],memory,visible,blocked}={}){
  if(!Number.isFinite(time)||!point(player)||!here)return null;
  if(here!==scene||time<last){close.clear();spoken.clear();if(time<last){next=-Infinity;entries.clear();}}
  scene=here;last=time;
  const near=actors.filter(a=>point(a)&&dist(a,player)<=4.45);
  const stillNear=new Set(near.map(a=>a.id));
  for(const id of close)if(!stillNear.has(id)){close.delete(id);spoken.delete(id);}
  for(const a of near)close.add(a.id);
  if(!enabled||!moving||time<next)return null;
  let pick=null,best=Infinity;
  for(const a of near){
   const gap=dist(a,player),prior=entries.get(a.id);
   if(gap<.55||gap>3.75||spoken.has(a.id)||time<(prior?.time??-Infinity)+sameResidentDelay||
      blocked?.has(a.id)||a.busy||a.held||a.sleeping||a.motionQueued||a.plan?.communityDuty||
      ['rest','hygiene'].includes(a.plan?.kind)||inTransit.has(a.motionPhase)||inTransit.has(a.streetTransitionPhase))continue;
   const history=memory?.(a.id);
   if(!history?.answered||visible?.(a)!==true||gap>=best)continue;
   pick={a,prior,history};best=gap;
  }
  if(!pick)return null;
  const {a,prior,history}=pick,count=prior?.count||0;
  const palette=passerLines[greetingTemperament(a)],topic=history.topic;
  const useTopic=!!passerTopic[topic]&&prior?.topic!==topic&&((hash(a.id)+count)%3!==0||history.answered>=2);
  const line=useTopic?passerTopic[topic]:palette[(hash(a.id)+count)%palette.length];
  spoken.add(a.id);next=time+globalDelay;
  entries.set(a.id,{time,count:count+1,topic:useTopic?topic:prior?.topic});
  if(entries.size>96)entries.delete(entries.keys().next().value);
  return {id:a.id,name:a.name||a.id,text:line,scene:here,time,passing:true};
 }};
}
// Replies awaiting delivery in the world are presentation-only. The ordinary
// chat history remains their durable source of truth and is not written twice.
export function createNearbyResidentReplies({linger=45,limit=6}={}){
 const pending=new Map();let sequence=0;
 return {
  queue({id,name,text,scene,time,passing=false}={}){
   if(typeof id!=='string'||!id||typeof name!=='string'||typeof text!=='string'||!text.trim()||typeof scene!=='string'||!scene||!Number.isFinite(time))return false;
   if(passing&&pending.has(id)&&!pending.get(id).passing&&pending.get(id).expires>=time)return false;
   pending.delete(id);
   pending.set(id,{id:++sequence,actorId:id,name,text:text.trim(),scene,expires:time+(passing?5:linger),...(passing?{passing:true}:{})});
   if(pending.size>limit)pending.delete(pending.keys().next().value);
   return true;
  },
  view({time,scene,visible}={}){
   if(!Number.isFinite(time)||typeof visible!=='function')return null;
   for(const [id,r] of pending)if(time>r.expires)pending.delete(id);
   const recent=[...pending.values()].reverse();
   for(const passing of [false,true])for(const r of recent)if(!!r.passing===passing&&r.scene===scene&&visible(r.actorId))return r;
   return null;
  },
  take(id,ticket){if(ticket!==undefined&&pending.get(id)?.id!==ticket)return false;return pending.delete(id);},
  clear(){pending.clear();}
 };
}
export function createPlayerGreetingBubble(host,onRespond,{onDismiss,onSignal,direct=false}={}){
 const doc=host.ownerDocument,el=doc.createElement('aside'),name=doc.createElement('small'),line=doc.createElement('span'),button=doc.createElement('button');
 el.className='neighbour-bubble player-greeting-bubble';el.id=direct?'residentReplyBubble':'playerGreetingBubble';el.hidden=true;
 name.id=direct?'residentReplyName':'playerGreetingName';line.id=direct?'residentReplyLine':'playerGreetingLine';line.setAttribute('aria-live','polite');
 button.id=direct?'residentReplyRespond':'playerGreetingRespond';button.type='button';button.textContent='Répondre · E';
 button.setAttribute('aria-describedby',name.id+' '+line.id);
 const pass=doc.createElement('button');pass.type='button';pass.className='greeting-pass';pass.textContent='Pas maintenant';
 el.append(name,line,button,pass);host.append(el);
 el.addEventListener('click',event=>{if(event.target!==button&&event.target!==pass&&!el.hidden&&current)onRespond?.(current);});
 let current=null;
 button.addEventListener('click',()=>{if(!el.hidden&&current)onRespond?.(current);});
 pass.addEventListener('click',()=>{if(!el.hidden&&current)onDismiss?.(current);});
 return {el,button,update(offer,anchor){
  if(!offer||!anchor||!Number.isFinite(anchor.sx)||!Number.isFinite(anchor.sy)){current=null;el.hidden=true;return false;}
  if(current?.id!==offer.id){name.textContent=offer.name;line.textContent=offer.text;button.textContent=direct?(offer.passing?'Répondre · E':'Reprendre la conversation · E'):offer.invitation?'Accepter l’invitation · E':'Répondre · E';onSignal?.(offer);}
  current=offer;
  const transform='translate3d('+Math.round(anchor.sx)+'px,'+Math.round(anchor.sy)+'px,0) translate(-50%,-100%)';
  if(el.style.transform!==transform)el.style.transform=transform;
  if(Number.isFinite(anchor.tail))el.style.setProperty?.('--speech-tail',anchor.tail+'px');
  el.hidden=false;return true;
 }};
}
