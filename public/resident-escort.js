import {greetingTemperament} from './player-greetings.js';

const normalize=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ');
const words=s=>normalize(s).replace(/[^a-z0-9]+/g,' ').trim();
export function resolveGuideDoor(input,doors=[]){
 const phrase=' '+words(input)+' ';
 const keys=doors.flatMap(door=>[door.name,...door.aliases||[]].map(words).filter(k=>k.length>=3&&phrase.includes(' '+k+' ')).map(k=>({door,length:k.length}))).sort((a,b)=>b.length-a.length);
 if(!keys.length)return null;
 if(keys.some(k=>k.length===keys[0].length&&k.door!==keys[0].door))return {ambiguous:true};
 return keys[0].door;
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const free=new Set(['social','leisure','errand']);
// Minimize the saved promise. No coordinates, personal messages, permission
// overrides or presentation positions travel with a checkpoint.
const publicScene=s=>s==='street'||typeof s==='string'&&/^building-[0-9]{1,3}:venue:[a-z][a-z0-9_-]{0,38}$/.test(s);
export function validEscortCheckpoint(v,known=()=>false,knownSpot=()=>false){
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!['version','id','kind','scene','seconds','spot'].includes(k))||
    v.version!==1||typeof v.id!=='string'||v.id.length>40||!known(v.id)||!publicScene(v.scene)||
    !Number.isFinite(v.seconds)||v.seconds<0||v.seconds>150)return false;
 return v.kind==='follow'?!Object.hasOwn(v,'spot'):v.kind==='lead'&&v.scene==='street'&&typeof v.spot==='string'&&v.spot.length<=45&&knownSpot(v.spot);
}
const transitions=new Set(['arriving','leaving','entering','queued-entry','queued-exit','deferred']);
const officer='(?:pikliciers?|piliciers?|agents?|patrouill[a-z]*|po(?:il|l)[a-z]*ic(?:e|iers?|ieres?)|polic(?:e|iers?|ieres?))';
const safetyPlace=/\b(?:police|poilice|policier|policiere|piklicier|poste de quartier|bureau de mediation|agent de securite)\b/;
const safetyConcern=/\b(?:je veux qu on (?:arreter|arrete)|arrete[rz]?|menace|menacent|mechant\w*|harcel\w*|securite|en danger)\b/;
// Ground spelled-out dispatch intent locally before generative dialogue.
const directDispatch=new RegExp('\\b(?:ap{1,3}e?l{1,3}(?:e(?:r|s|z)?|ons)?|fai[st] venir|envoie[a-z]*|faire venir|demande a|joindre|contacte[rs]?|conctacter)\\b.{0,38}\\b'+officer+'\\b(?! (?:commercial|immobilier|artistique))');
const noDispatch=/\b(?:(?:ne |n )?(?:veux|voudrais) pas|sans|pas besoin de|ne) (?:qu[e ](?:on|tu) )?(?:app|apel|envoy|contact|fai[rs])/;
const dispatchRequest=q=>!noDispatch.test(q)&&!/(?:^|\b)(?:tu as|vous avez|as tu|avez vous) (?:deja )?(?:ap{1,3}e?l{1,3}|envoy)/.test(q)&&directDispatch.test(q);
const safetyAcceptance=/^(?:(?:ok|oui|d accord|bon|alors) )*(?:(?:allons|alons|alosn|alon|alson) y|on y va|on part|je te suis|montre moi)(?: ensemble| maintenant)?$/;
const safetyLead=/\b(?:accompagne moi|emme?ne moi|amene moi|montre moi|guide moi|allons|alons|on va|on y va)\b/;
export function neighbourhoodHelpIntent(text,{history=[],atPost=false}={}){
 const q=words(text),prior=Array.isArray(history)?history.filter(r=>r?.role==='user').slice(-4).reverse().map(r=>words(r.content)):[];
 const last=prior[0]||'',thread=safetyPlace.test(last)||(/\b(?:telephon|appel|agent)\w*\b/.test(last)&&prior.slice(1,3).some(s=>safetyPlace.test(s)));
 if(dispatchRequest(q))return 'dispatch';
 // Refusing mediation is not refusing a conversation with a neighborhood agent.
 // Do not treat quoted examples or a bare refusal as permission to dispatch.
 if(atPost&&!/[«»“”"]/.test(String(text??''))){
  const clauses=String(text??'').split(/[.!?;,]/).map(words).filter(Boolean);
  const asksForAgent=part=>/^(?:mais |non |et |juste )*(?:(?:est ce que )?je (?:veux|voudrais|peux|pourrais|souhaite|prefererais)|j aimerais|je desire|puis je|je peux tu)(?: juste| plutot| seulement)? (?:parler|discuter|m entretenir) (?:a|avec) (?:un|une) (?:agent(?:e)?(?: (?:de securite|du quartier|de quartier))?|policier(?:e)?)(?: maintenant| svp| s il te plait)?$/.test(part);
  if(clauses.some(asksForAgent)&&!clauses.some(part=>/^(?:non )?je (?:ne )?(?:veux|voudrais) pas (?:qu |de |(?:parler|discuter) (?:a|avec) )?(?:un |une |d )?(?:agent|appeler)/.test(part)))return 'dispatch';
  if(clauses.some(part=>/^(?:non )?(?:(?:je (?:ne )?(?:veux|voudrais) pas (?:de|la)|pas de|sans|je refuse (?:la|toute)) mediation)$/.test(part)))return 'decline-mediation';
 }
 if(dispatchRequest(last)&&/^(?:oui|ok|d accord) (?:tu |vous )?(?:peu[xvt]?|eput|puex|veux bien|vas? y)(?: maintenant| pour moi)?$/.test(q))return 'dispatch';
 if(/\b(?:je m[e ] suis fai[st] at{1,2}aqu[a-z]*|je viens d etre at{1,2}aqu[a-z]*|on m a at{1,2}aqu[a-z]*)\b/.test(q))return 'concern';
 // Resolve a short follow-up against the actual service location. The last
 // visible control need not exist in the saved natural-language transcript.
 if((atPost||prior.some(dispatchRequest)||thread)&&
  /^(?:(?:et|bon|alors|maintenant|ok|oui) )*(?:(?:est ce que|tu|vous|peux tu|pourrais tu) )*(?:(?:peu(?:x|t)?|pou(?:r+)?ais|pouvez|pourriez) (?:tu |vous )?)?a?p{1,3}e?l{1,3}(?:e(?:r|s|z)?)?(?: (?:pour moi|maintenant))?$/.test(q))return 'dispatch';
 if(dispatchRequest(last)&&/^(?:pourquoi(?: pas)?|tu (?:peux|veux) (?:pas )?m aider|mais (?:aide moi|tu peux m aider))(?=$| )/.test(q)&&
  !/\b(?:en est|est l agent|personne vient|vient pas|ca prend)\b/.test(q))return 'dispatch';
 if((prior.some(dispatchRequest)||/\b(?:as tu|tu as|vous avez) (?:deja )?ap{1,3}e?l{1,3}e?\b.{0,28}\bagent/.test(q))&&/\b(?:ou en est|as tu|tu as|vous avez|ou est l agent|personne (?:ne )?vient|pourquoi .{0,30}(?:vient|bouge)|encore attendre|il arrive|ca bug|(?:ca|sa) (?:ne )?marche pas)\b/.test(q))return 'status';
 if((thread&&safetyAcceptance.test(q))||(safetyPlace.test(q)&&safetyLead.test(q)))return 'lead';
 if((thread||safetyPlace.test(q))&&/\b(?:telephone[rs]?|appeler|appel|numero|telephoner)\b/.test(q))return 'phone';
 if(safetyPlace.test(q))return 'desk';
 if(safetyConcern.test(q)&&/\b(?:mechant\w*|menace\w*|harcel\w*|en danger)\b/.test(q))return 'concern';
 return null;
}
const OUTING_MEMORY_MINUTES=1440;
export function validDeferredBarOutings(value,known){
 return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length<=50&&
  Object.entries(value).every(([id,minute])=>known(id)&&Number.isInteger(minute)&&minute>=0&&minute<=Number.MAX_SAFE_INTEGER);
}
export function createDeferredBarOutings(saved,known){
 const rows=new Map(validDeferredBarOutings(saved,known)?Object.entries(saved):[]);
 const now=m=>Math.floor(m);
 const has=(id,m)=>rows.has(id)&&now(m)>=rows.get(id)&&now(m)-rows.get(id)<OUTING_MEMORY_MINUTES;
 return {
  has,
  note(id,m){if(!has(id,m)&&known(id)&&Number.isSafeInteger(now(m))&&now(m)>=0)rows.set(id,now(m));},
  clear:id=>rows.delete(id),
  snapshot:m=>Object.fromEntries([...rows].filter(([id])=>has(id,m)))
 };
}
export function readEscortRequest(text,{history=[],itinerary=null,deferredBar=null}={}){
 const s=normalize(text),reason=/\b(?:parce que|car|pour|j ai besoin|j ai trouve|je veux te|j aimerais te)\s+[a-z]{2}/.test(s);
 if(/\b(?:arrete de me suivre|tu peux repartir|on se separe)\b/.test(s))return {kind:'stop'};
 if(/\b(?:ne me suis pas|ne me suivez pas|me suis pas|ne m accompagne pas)\b/.test(s))return {kind:'stop'};
 if(neighbourhoodHelpIntent(text,{history})==='lead')return {kind:'lead',venue:'police',reason:true};
 if(/\b(?:suis[- ]moi|suiv(?:re|ez)[- ]moi|me suivre|accompagne[- ]moi|m accompagner|marche avec moi|marcher avec moi|viens avec moi|venir avec moi)\b/.test(s))
  return {kind:'follow',reason};
 const garden=/\b(?:jardin|racines|resonances|pluies lentes)\b/.test(s)&&/\b(?:va dans|va au|allons|on va|allons y|amene moi|emmene moi|montre moi|guide moi|on y va|pourquoi pas aller)\b/.test(words(s));
 // Accept only short offers to go now; don't treat a mention or a
 // negation as consent. Resolve a model's prior mention only when the
 // resident's current authored itinerary independently names that place.
 const q=words(s),together=/^(?:(?:ok|oui|d accord|bon|alors) )*(?:(?:allons|alosn|alson|alon|alons) y|on y va|on part)(?: (?:ensemble|enseble|ensemle|ensmble|enssemble))?(?: maintenant)?$/.test(q);
 const goWith=/^(?:(?:ok|oui|d accord|alors) )*je te suis(?: maintenant)?$/.test(q);
 const itineraryName=words(itinerary?.name);
 const confirmed=itineraryName.length>=5&&typeof itinerary?.venue==='string'&&Array.isArray(history)&&history.filter(r=>r?.role==='assistant').slice(-2).some(r=>{
  const line=words(r.content);
  return /\bje (?:vais|pars|me rends|suis en route) (?:au|a|aux|vers|pour)\b/.test(line)&&
   (' '+line+' ').includes(' '+itineraryName+' ');
 });
 // A short acceptance keeps the concrete goal from the player's dialogue.
 // An explicit newer destination always overrides an older harvest request.
 const recent=Array.isArray(history)?history.filter(r=>r?.role==='user').slice(-4).reverse().map(r=>words(r.content)):[];
 // A concrete social outing goes through the physical escort, not a model promise.
 // Limit this to direct invitations; mentions, questions about other people,
 // quoted dialogue and refusals must not cause anybody to move.
 const barOuting=line=>/^(?:(?:ok|oui|bon|alors|et si|est ce qu) )*(?:(?:on va|onv a|on peut aller|on pourrait aller|allons|alons|viens) (?:(?:prendre|boire) un verre )?(?:au bar(?: le virage)?|au virage)|ca te dit d aller (?:au bar|au virage)|(?:ca te dit de|tu veux|on va|on prend) (?:prendre |boire )?un verre (?:au bar(?: le virage)?|au virage))(?: (?:ensemblem?|enseble|ensemle|maintenant|stp|s il te plait))*$/.test(line);
 const later=line=>/ (?:apres (?:ton|le|votre) (?:quart|travail|service)|quand tu (?:auras fini|finis|termines) (?:ton (?:quart|travail|service))?)$/.test(line);
 const withoutLater=line=>line.replace(/ (?:apres (?:ton|le|votre) (?:quart|travail|service)|quand tu (?:auras fini|finis|termines) (?:ton (?:quart|travail|service))?)$/,'');
 if(!/[«»“”"]/.test(String(text||''))){
  if(deferredBar&&/^(?:(?:non|finalement) )?(?:laisse tomber|annule|oublie|je ne veux plus)\b.*\b(?:verre|virage|bar)\b/.test(q))return {kind:'outing-cancel',venue:'bar'};
  if(barOuting(withoutLater(q)))return {kind:'lead',reason:true,venue:'bar',outing:true,...(later(q)?{later:true}:{})};
  if((goWith||together)&&barOuting(withoutLater(recent[0]||''))){
   const wasDeferred=history?.at(-1)?.role==='assistant'&&history.at(-1).content===DEFERRED_BAR_LINE;
   if(deferredBar===true||deferredBar===null&&wasDeferred)return {kind:'outing-memory',venue:'bar'};
   // A stale transcript can survive the saved proposal's expiry. It is
   // evidence of a past conversation, not consent to a new trip.
   if(deferredBar===false&&wasDeferred)return {kind:'outing-expired',venue:'bar'};
   if(!later(recent[0]))return {kind:'lead',reason:true,venue:'bar',outing:true};
  }
  if(/^(?:(?:et|alors|bon) )*(?:(?:on fait quoi pour|tu te souviens (?:de|du)|t en es ou pour|tu veux toujours prendre|c est toujours bon pour) (?:le |du |un |notre )?verre|toujours partant[e]? pour (?:le |un )?verre)$/.test(q)){
   if(deferredBar!==null)return deferredBar?{kind:'outing-memory',venue:'bar'}:null;
   const rows=Array.isArray(history)?history.slice(-12):[];
   for(let i=rows.length-1;i>=0;i--){
    const row=rows[i],line=words(row?.content);
    if(row?.role==='user'&&/\b(?:laisse tomber|annule|oublie|pas envie|ne veux plus)\b.*\b(?:verre|virage|bar)\b/.test(line))break;
    if(row?.role==='assistant'&&row.content===DEFERRED_BAR_LINE&&rows[i-1]?.role==='user'&&barOuting(withoutLater(words(rows[i-1].content))))
     return {kind:'outing-memory',venue:'bar'};
   }
  }
 }
 const fruitContext=/\b(?:bac partage|panier de fruits?|cueillir (?:un |des )?fruits?|(?:fruit|fruits) .{0,28}(?:racin(?:es?)?|serre))\b/;
 const lastPlace=recent.find(line=>fruitContext.test(line)||/\b(?:jardin|serre|racin(?:es?)?|resonances|pluies lentes)\b/.test(line));
 const harvest=fruitContext.test(q)||(/\b(?:racin(?:es?)?|serre)\b/.test(q)&&recent.some(line=>fruitContext.test(line)))||!!((goWith||together)&&lastPlace&&!/\b(?:resonances|pluies lentes)\b/.test(lastPlace)&&
  (fruitContext.test(lastPlace)||/\b(?:racin(?:es?)?|serre)\b/.test(lastPlace)&&recent.some(line=>fruitContext.test(line))));
 if(harvest&&!/\b(?:resonances|pluies lentes|pas aller|pas que tu)\b/.test(q)&&(goWith||together||/\b(?:amene moi|emmene moi|conduis moi|guide moi|montre moi|m y conduire|my conduire|my contruire|m y contruire)\b/.test(q)))
  return {kind:'lead',reason:true,venue:'jardin',object:'harvest_planter'};
 if(garden){
  const target=/resonances/.test(s)?'east-resonance':/pluies lentes/.test(s)?'west-mist':/racines/.test(s)?'racines':'near-garden';
  return {kind:'lead',garden:target,quiet:/\b(?:fond|tran?quill|trnquill|bruit|calm)/.test(s),reason:reason||/tran?quill|trnquill|bruit|calm/.test(s)};
 }
 if(goWith&&lastPlace&&/\b(?:racines|serre|resonances|pluies lentes)\b/.test(lastPlace))
  return {kind:'lead',reason:true,garden:/racines|serre/.test(lastPlace)?'racines':/resonances/.test(lastPlace)?'east-resonance':'west-mist'};
 if(together){
  const prior=Array.isArray(history)?history.filter(r=>r?.role==='user').slice(-3).reverse().map(r=>words(r.content)).find(q=>/\b(?:jardin|serre|racines|resonances|pluies lentes)\b/.test(q)):null;
  const target=/resonances/.test(prior||'')?'east-resonance':/pluies lentes/.test(prior||'')?'west-mist':/racines|serre|plant\w*|grain\w*/.test(prior||'')?'racines':prior?'near-garden':null;
  if(target)return {kind:'lead',reason:true,garden:target};
  if(confirmed)return {kind:'lead',reason:true,venue:itinerary.venue};
  return {kind:'lead',reason,needsDestination:true};
 }
 if(goWith&&confirmed){
  return {kind:'lead',reason:true,venue:itinerary.venue};
 }
 if(/\b(?:je peux te suivre|je te suis|tu peux me guider|peux[- ]tu me guider|guide[- ]moi|me guider|montre[- ]moi le chemin|me montrer le chemin)\b/.test(s))return {kind:'lead',reason};
 return null;
}
// Only a live known public direction can become an offer. Its caller
// still checks character availability, path/door and player consent.
export function publicDirectionEscort(direction){
 const row=direction?.row,id=direction?.place;
 if(direction?.confidence!=='known'||!row||row.id!==row.kind+':'+id||
    !/^[a-z][a-z0-9_-]{0,38}$/.test(id)||row.issue)return null;
 if(row.kind==='venue')return {kind:'lead',reason:true,venue:id};
 if(row.kind==='outdoor'&&point(row)&&typeof row.label==='string')
  return {kind:'lead',reason:true,landmark:{x:row.x,z:row.z,name:row.label}};
 return null;
}
export function acceptsPublicDirectionEscort(input){
 return /^(?:(?:ok|oui|d accord|bon|alors) )*(?:je te suis|allons y|alons y|on y va|on part|montre moi le chemin|tu peux me guider|peux tu me guider)(?: (?:maintenant|ensemble|stp))?$/.test(words(input));
}
const DEFERRED_BAR_LINE='Je ne peux pas quitter mon poste pendant mon quart. Si on se recroise après mon quart, on reparle du verre au Virage.';
export function escortAvailability(actor,request=null){
 const p=actor?.plan;
 if(!p)return 'Je ne suis pas disponible.';
 if((p.kind==='work'||p.communityDuty)&&request?.outing&&request.venue==='bar')return DEFERRED_BAR_LINE;
 if(p.kind==='work'||p.communityDuty)return 'Je ne peux pas quitter mon poste pendant mon quart. Demande-moi quand je termine.';
 if(!free.has(p.kind)||p.place==='home'||p.meetingId||p.playerRequest||p.serviceInterior||
   (p.directorTag&&p.directorTag!=='visit')||p.expansionSite)return 'J’ai déjà quelque chose de prévu. On peut se reprendre plus tard.';
 if(actor.energy<30||actor.hunger>75||actor.toilet>75)return 'J’ai besoin de prendre soin de moi avant de repartir.';
 return '';
}
export function escortDecision(actor,request,{trust=0,influence=0,idle=true}={}){
 if(!idle)return 'Finis d’abord la promenade en cours.';
 const unavailable=escortAvailability(actor);
 if(unavailable)return unavailable;
 const style=greetingTemperament(actor);
 const minimum={curious:20,playful:25,open:30,exact:36,soft:44}[style];
 const score=trust+Math.max(-10,Math.min(10,Number(influence)||0))
  +(request.reason?(style==='exact'?26:21):0)+(actor.social<50?5:0);
 if(score>=minimum)return '';
 if(request.kind==='lead')return 'Je ne te connais pas encore assez pour partir avec toi. Dis-moi ce que tu cherches ou pourquoi tu veux que je te guide.';
 return style==='soft'?'Je préfère rester ici pour l’instant. Dis-moi où tu vas et pourquoi, ou on peut apprendre à se connaître d’abord.':
  'Pas tout de suite. Dis-moi pourquoi tu aimerais que je vienne avec toi.';
}
export function escortIdea(actor,{trust=0,sequence=0,landmark=null}={}){
 if(escortAvailability(actor)||sequence%3!==1)return null;
 const style=greetingTemperament(actor);
 if(landmark&&trust>=({curious:21,playful:28,open:31,exact:39,soft:49}[style])){
  return {kind:'lead',landmark,text:style==='soft'?
   'J’allais faire un tour du côté de '+landmark.name+'. Tu veux marcher avec moi ?':
   'Viens, je peux te montrer '+landmark.name+'. Ça te dit de me suivre ?'};
 }
 if(trust>=({curious:23,playful:28,open:34,exact:41,soft:50}[style]))return {kind:'follow',text:'Tu continues par où ? Si ça te va, je peux faire un bout de chemin avec toi.'};
 return null;
}
export function createResidentEscort(){
 let active=null;
 function start({actor,person,kind,scene,landmark,resume=false}){
  if(active||!actor?.id||!point(actor)||!point(person)||distance(actor,person)>(resume&&kind==='lead'?12:3.85)||
    !scene||transitions.has(actor.motionPhase)||transitions.has(actor.streetTransitionPhase)||
    !['lead','follow'].includes(kind)||escortAvailability(actor)||kind==='lead'&&(!point(landmark)||(!resume&&!landmark.doorTarget&&!landmark.exitTarget&&!landmark.object&&distance(actor,landmark)<2.5)||distance(actor,landmark)>38))return false;
  active={id:actor.id,name:actor.name,kind,scene,guideVenue:landmark?.doorTarget?.venueId||landmark?.streetTarget?.doorTarget?.venueId||(landmark?.object==='harvest_planter'?'jardin':null),landmark:landmark?{...landmark}:null,elapsed:0,far:0,blocked:0,
   last:{x:actor.x,z:actor.z},lastPlayer:{x:person.x,z:person.z},crumbs:[],goal:{x:actor.x,z:actor.z},waiting:false};
  return true;
 }
 // A public doorway is the only supported cross-scene link. Scene changes
 // from a map, a lift or a private invitation never carry the companion.
 function cross({from,to,actor,person,door,location,arrival,insideTarget,enabled=true}={}){
  const a=active;
  if(!a||a.crossing||a.scene!==from||from===to||
   !enabled||!actor||actor.id!==a.id||!point(actor)||!point(person)||!point(door)||escortAvailability(actor)||
   transitions.has(actor.motionPhase)||transitions.has(actor.streetTransitionPhase)||
   distance(actor,door)>4||distance(person,door)>3.3||distance(actor,person)>3.85)return false;
  if(!(from==='street'&&location?.type==='venue'&&location.floor===0&&location.venueId&&location.buildingId||
       to==='street'&&location===null))return false;
  if(a.kind==='lead'){
   if(to==='street'&&a.landmark?.exitTarget&&a.landmark.streetTarget?.doorTarget){
    if(from==='street'||location!==null||distance(actor,a.landmark)>.78)return false;
    a.landmark=a.landmark.streetTarget;
   }else{
    const target=a.landmark?.doorTarget;
    if(!target||from!=='street'||!location||target.venueId!==location.venueId||target.buildingId!==location.buildingId||
       distance(actor,a.landmark)>.7||!point(arrival))return false;
    const object=a.landmark.object;
    a.landmark=object?(point(insideTarget)&&insideTarget.object===object?{...insideTarget}:null):{x:arrival.x,z:arrival.z,name:a.landmark.name};
    if(!a.landmark){a.arrivalProblem=true;a.landmark={...arrival,name:'l’entrée de la serre',object};}
    a.rendezvous={...arrival};
   }
  }
  a.scene=to;a.presentationLocation=location;a.crossing={elapsed:0};a.crumbs=[];a.far=0;a.blocked=0;
  return true;
 }
 function finish(reason){if(!active)return null;const event={reason,id:active.id,name:active.name,kind:active.kind,scene:active.scene,landmark:active.landmark,...(active.guideVenue?{guideVenue:active.guideVenue}:{})};active=null;return event;}
 function tick({actor,person,scene,dt=0,enabled=true,authorized=true,available=true,destinationOpen=true,canStand=()=>true}={}){
  const a=active;if(!a)return null;
  if(scene!==a.scene||!authorized)return finish('scene');
  if(!available)return finish('duty');
  if(!point(person))return finish('lost');
  if(!enabled)return null;
  if(!destinationOpen)return finish('destination_closed');
  const step=Math.max(0,Math.min(.1,dt||0));
  if(a.crossing){
   if(!point(actor)||actor.id!==a.id||transitions.has(actor.motionPhase)||transitions.has(actor.streetTransitionPhase)){
    a.crossing.elapsed+=step;
    return a.crossing.elapsed>18?finish('blocked'):null;
   }
   a.crossing=null;
   if(a.arrivalProblem)return finish('target_unavailable');
   a.rendezvous=null;a.last=point(actor)?{x:actor.x,z:actor.z}:a.last;
   a.lastPlayer={x:person.x,z:person.z};a.goal={...a.last};
  }
  if(!point(actor))return finish('lost');
  if(escortAvailability(actor))return finish('duty');
  if(distance(a.lastPlayer,person)>6)return finish('lost');
  a.lastPlayer={x:person.x,z:person.z};
  const range=distance(actor,person);
  a.elapsed+=step;a.far=range>13?a.far+step:0;
  if(a.far>=5)return finish('lost');
  if(a.elapsed>150)return finish('time');
  const atLandmark=a.kind==='lead'&&distance(actor,a.landmark)<.55;
  a.atDoor=!!(atLandmark&&(a.landmark.doorTarget||a.landmark.exitTarget));
  if(atLandmark&&!a.atDoor&&range<=(a.landmark.object?1.8:4))return finish('arrived');
  a.waiting=a.kind==='lead'&&(range>4.6||a.atDoor);
  if(a.kind==='lead'){
   a.goal=a.waiting||distance(actor,a.landmark)<.55?{x:actor.x,z:actor.z}:a.landmark;
  }else{
   if(!a.crumbs.length||distance(a.crumbs.at(-1),person)>.36){
    if(canStand(person.x,person.z))a.crumbs.push({x:person.x,z:person.z});
    if(a.crumbs.length>72)a.crumbs.shift();
   }
   // Walk behind the player. A real breadcrumb on their path is preferable
   // to aiming through a counter or across a corner to their current position.
   const behind=a.crumbs.findLast(p=>distance(p,person)>=1.5&&distance(p,person)<4);
   const d=Math.max(.01,range),fallback={x:person.x+(actor.x-person.x)*1.55/d,z:person.z+(actor.z-person.z)*1.55/d};
   a.goal=range<=1.65?{x:actor.x,z:actor.z}:behind&&distance(behind,actor)>.2?behind:
    canStand(fallback.x,fallback.z)?fallback:{x:actor.x,z:actor.z};
  }
  const expected=a.kind==='lead'?!a.waiting&&distance(actor,a.landmark)>.72:range>2.8;
  const moved=distance(actor,a.last);
  a.blocked=expected?(moved>.012?Math.max(0,a.blocked-step*2):a.blocked+step):0;
  a.last={x:actor.x,z:actor.z};
  return a.blocked>9?finish('blocked'):null;
 }
 function checkpoint({known,knownSpot}={}){
  const a=active;if(!a)return null;
  const v={version:1,id:a.id,kind:a.kind,scene:a.scene,seconds:Math.min(150,a.elapsed),...(a.kind==='lead'?{spot:a.landmark?.spot}:{})};
  return validEscortCheckpoint(v,known,knownSpot)?v:null;
 }
 function resume(saved,{actor,person,scene,authorized=false,spotFor=()=>null}={}){
  const landmark=saved?.kind==='lead'&&spotFor(saved?.spot);
  if(!authorized||!validEscortCheckpoint(saved,id=>id===actor?.id,key=>!!landmark&&landmark.spot===key)||scene!==saved.scene||
     !point(actor)||!point(person)||distance(actor,person)>(saved.kind==='lead'?12:3.85))return false;
  // A guide may have been waiting a few paces ahead, but only restart when
  // genuinely visible in this scene. Do not move either character to resume.

  if(!start({actor,person,kind:saved.kind,scene,landmark,resume:true}))return false;
  active.elapsed=saved.seconds;
  return true;
 }
 return {start,tick,cross,checkpoint,resume,stop:()=>finish('cancelled'),get active(){return active;},get goal(){return active?(active.crossing?(active.kind==='lead'?{id:active.id,x:(active.rendezvous||active.landmark).x,z:(active.rendezvous||active.landmark).z,arrival:true}:null):{id:active.id,...active.goal}):null;}};
}
