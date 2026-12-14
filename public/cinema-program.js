// God may select an existing safe capability, not execute arbitrary code.
export const CINEMA_PROGRAM=Object.freeze([
 Object.freeze({id:'last-tram',npc:'hugo',format:'film',title:'Les fenêtres du dernier tram',style:'doux',duration:6}),
 Object.freeze({id:'avenue-light',npc:'diego',format:'film',title:'Reflets de l’avenue',style:'lumineux',duration:6}),
 Object.freeze({id:'drone-dance',npc:'romy',format:'film',title:'Ballet des drones',style:'rythme',duration:6}),
]);
const P=new Set(['hugo','selene','diego']);
export const isProjectionist=id=>P.has(id);
const OPERATORS=new Set(['hugo','selene']);
export const canOperateCinema=id=>OPERATORS.has(id);
export function findCinemaOperator(residents,locations){
 return residents.find(n=>canOperateCinema(n.id)&&!n.held&&!n.busy&&!n.walking&&!n.route?.length&&
  n.plan?.kind==='work'&&n.plan.place==='cinema'&&n.plan.waterDuty!==true&&locations[n.id]?.venueId==='cinema')?.id;
}
const minute=m=>Number.isInteger(m)&&m>=0&&m<=100000000;
const hasFilm=id=>CINEMA_PROGRAM.some(f=>f.id===id);
export function validateCinemaProgram(saved){
 return saved?.version===1&&Array.isArray(saved.rows)&&Object.keys(saved).sort().join(',')==='rows,version'&&saved.rows.length<=CINEMA_PROGRAM.length&&
  saved.rows.every(r=>r&&Object.keys(r).sort().join(',')==='film,requested,start,state,work'&&hasFilm(r.film)&&minute(r.requested)&&minute(r.start)&&r.start>=r.requested&&
   ['planned','ready','shown'].includes(r.state)&&Number.isInteger(r.work)&&r.work>=0&&r.work<=5&&(r.state==='planned'?r.work<=4:r.work===5))&&
  new Set(saved.rows.map(r=>r.film)).size===saved.rows.length;
}
export function createCinemaProgram({saved,isOpen,planAt,projectionist,automation,onEvent}={}){
 const rows=validateCinemaProgram(saved)?saved.rows.map(r=>({...r})):[];
 let last=null,revision=0;
 const open=m=>isOpen?.(m)===true;
 const upcoming=after=>{
  for(let m=after;m<after+2880;m++){
   if(!open(m)||!open(m+6))continue;
   if([...OPERATORS].some(id=>{const p=planAt?.(id,m),end=planAt?.(id,m+6);return p?.kind==='work'&&p.place==='cinema'&&end?.kind==='work'&&end.place==='cinema';}))return m+5;
  }
  return null;
 };
 function request(film,raw){
  const at=Math.floor(raw);
  if(!minute(at)||!hasFilm(film))return {ok:false,reason:'Ce film n’existe pas dans le programme.'};
  const prior=rows.find(r=>r.film===film),auto=open(at)&&automation?.()===true;
  if(prior){
   if(auto&&prior.state==='planned'&&!projectionist?.()){
    prior.state='ready';prior.work=5;prior.start=at;revision++;
    onEvent?.({type:'ready',minute:at,row:{...prior},actor:CINEMA_PROGRAM.find(f=>f.id===film).npc,automated:true});
   }
   return {ok:true,state:prior.state,start:prior.start};
  }
  const actor=open(at)&&projectionist?.(),ready=actor||auto;
  const start=ready?at:upcoming(at+2);
  if(start===null)return {ok:false,reason:'Il n’y a pas encore de projectionniste prévu. Regarde de nouveau plus tard.'};
  const r={film,requested:at,start,state:ready?'ready':'planned',work:ready?5:0};rows.push(r);revision++;
  onEvent?.({type:'request',minute:at,row:{...r},actor:actor||CINEMA_PROGRAM.find(x=>x.id===film).npc,automated:auto&&!actor});
  return {ok:true,state:r.state,start:r.start};
 }
 function tick(raw,active){
  const at=Math.floor(raw);
  if(!minute(at)||!active){last=null;return;}
  if(at===last)return;
  const progressed=last!==null&&at-last===1;last=at;
  if(!open(at)||!progressed)return;
  const actor=projectionist?.(),auto=automation?.()===true;if(!actor&&!auto)return;
  for(const r of rows)if(r.state==='planned'&&(auto||at>=r.start-5)){
   r.work=auto?5:r.work+1;
   if(r.work>=5){r.state='ready';revision++;onEvent?.({type:'ready',minute:at,row:{...r},actor:actor||CINEMA_PROGRAM.find(f=>f.id===r.film).npc,automated:auto&&!actor});}
  }
 }
 function canWatch(film,raw,onSite){
  const row=rows.find(r=>r.film===film),at=Math.floor(raw);
  return !!(onSite&&row&&minute(at)&&open(at)&&['ready','shown'].includes(row.state));
 }
 function show(film,raw,onSite){
  if(!canWatch(film,raw,onSite))return null;
  const r=rows.find(r=>r.film===film);if(r.state!=='shown'){r.state='shown';revision++;onEvent?.({type:'shown',minute:Math.floor(raw),row:{...r},actor:CINEMA_PROGRAM.find(f=>f.id===film).npc});}
  return {...CINEMA_PROGRAM.find(f=>f.id===film)};
 }
 // Stable ID is tied to the original in-game request, not a title,
 // planned date, or replay. The agenda is a window onto the real program.
 function publicOccurrences(raw){
  const at=Math.floor(raw);if(!minute(at))return [];
  const doorsOpen=open(at);
  return rows.map(r=>{
   const film=CINEMA_PROGRAM.find(x=>x.id===r.film);
   return Object.freeze({id:'cinema:'+r.film+':'+r.requested,venue:'cinema',film:r.film,title:film.title,
    plannedAt:r.start,status:r.state,availableNow:doorsOpen&&r.state!=='planned'});
  }).sort((a,b)=>a.plannedAt-b.plannedAt||a.id.localeCompare(b.id));
 }
 return {get revision(){return revision;},request,tick,show,canWatch,publicOccurrences,
  view:()=>CINEMA_PROGRAM.map(f=>({...f,...rows.find(r=>r.film===f.id),state:rows.find(r=>r.film===f.id)?.state||'unscheduled'})),
  snapshot:()=>({version:1,rows:rows.map(r=>({...r}))})};
}

const cinemaLanguage=text=>String(text??'').toLocaleLowerCase('fr').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[^a-z0-9]+/g,' ').trim();
/** A grounded action may carry over only from a recent cinema turn in this chat. */
export function cinemaHelpIntent(text,{onSite=false,following=false}={}){
 const q=cinemaLanguage(text);
 if(!q||/\b(?:ne veux pas|veux pas|pas envie|ne lance pas|lance pas|annule|arrete)\b/.test(q))return null;
 const local=onSite||following;
 if(/\b(?:creer|generer|fabriquer|realiser|tourner)\b.{0,38}\b(?:film|video|clip|court metrage)\b/.test(q))return null;
 const subject=/\b(?:films?|videos?|cinema|projections?|seance|court metrage)\b/.test(q);
 const verb=/\b(?:voir|ecout[a-z]*|regard[a-z]*|lanc[a-z]*|jouer|montr[a-z]*|projet[a-z]*|project[a-z]*|choisi[a-z]*|met{1,2}re|mets?|diffus[a-z]*|passer|ouvre|ouvrir|demarr[a-z]*|programmer|veux|veut|voudrais|aimerais)\b/.test(q);
 const handoff=/\b(?:demand[a-z]*|dis|laisse|appel[a-z]*)\b.{0,36}\b(?:automate|autimate|projectionniste|operateur|god|regisseur)\b/.test(q);
 if((subject&&(verb||/\b(?:projection|seance)\b/.test(q)))||(local&&handoff)||(local&&verb&&/\b(?:ecran|projecteur|tele)\b/.test(q))||
    (following&&/\b(?:on est (?:la|ici)(?: deja)?|deja (?:la|ici)|fais le|lance le|mets le|demande lui|trouve comment)\b/.test(q))){
  return {kind:/\byoutube\b/.test(q)?'youtube':'screening',delegated:handoff};
 }
 return null;
}

// Enzo's work on electronic parts is not authority to operate the booth.
export function cinemaTechnicalReferral(text,{npcId,onSite,projectionist,following=false}={}){
 const q=cinemaLanguage(text);
 if(npcId!=='enzo'||onSite!==true||/\b(?:annule|arrete|ne veux pas|veux pas)\b/.test(q))return null;
 const technical=/\b(?:aide technique|technicien|branch[a-z]*|panne|repar[a-z]*|cables?|piece[s]?)\b/.test(q);
 if(!technical||!following&&!/\b(?:projecteur|projection|cinema|ecran)\b/.test(q))return null;
 return {operator:canOperateCinema(projectionist)?projectionist:null};
}

/** The régisseur chooses a supported film and checks its real program state. */
export function resolveCinemaHelp(program,{text,npcId,minute,onSite,open,following=false,preferredFilm=null}){
 const intent=cinemaHelpIntent(text,{onSite,following});
 if(!intent)return null;
 const q=cinemaLanguage(text);
 const selectNamed=films=>films.find(f=>cinemaLanguage(f.title)&&q.includes(cinemaLanguage(f.title)));
 const prior=films=>following?films.find(f=>f.id===preferredFilm):null;
 if(!onSite){
  // Directions do not reserve a film. Keep only a title the player
  // actually named (or had just discussed with this resident).
  const film=intent.kind==='screening'?(selectNamed(CINEMA_PROGRAM)||prior(CINEMA_PROGRAM)):null;
  return {...intent,status:'directions',...(film?{film}:{})};
 }
 if(!open)return {...intent,status:'closed'};
 if(intent.kind==='youtube')return {...intent,status:'youtube'};
 const films=program.view();
 const chosen=selectNamed(films)||prior(films)||films.find(f=>f.npc===npcId&&program.canWatch(f.id,minute,true))||
  films.find(f=>program.canWatch(f.id,minute,true))||films.find(f=>f.npc===npcId)||films[0];
 if(!chosen)return {...intent,status:'unavailable'};
 const r=program.request(chosen.id,minute);
 if(!r.ok)return {...intent,status:'unavailable',film:chosen,reason:r.reason};
 return {...intent,film:chosen,status:r.state,start:r.start};
}

// The Régisseur can install vetted gameplay capabilities from a durable work
// queue. Dialogue is never executed; it can only select a registered blueprint.
const WORK_BLUEPRINTS=Object.freeze({projecteur_auto:Object.freeze({id:'projecteur_auto',name:'Projecteur automatique',duration:4})});
export function validateRegisseurWorks(saved){
 if(!saved||saved.version!==1||Object.keys(saved).sort().join(',')!=='rows,version'||!Array.isArray(saved.rows)||saved.rows.length>Object.keys(WORK_BLUEPRINTS).length)return false;
 return new Set(saved.rows.map(r=>r?.id)).size===saved.rows.length&&saved.rows.every(r=>{
  if(!r||Object.keys(r).sort().join(',')!=='film,id,npcId,remaining,requested'||!Object.hasOwn(WORK_BLUEPRINTS,r.id))return false;
  return hasFilm(r.film)&&P.has(r.npcId)&&minute(r.requested)&&Number.isInteger(r.remaining)&&r.remaining>=0&&r.remaining<=WORK_BLUEPRINTS[r.id].duration;
 });
}
export function createRegisseurWorks(saved,{onEvent}={}){
 const rows=validateRegisseurWorks(saved)?saved.rows.map(r=>({...r})):[];
 let last=null,revision=0;
 const read=id=>{const r=rows.find(x=>x.id===id);return r?{...r,name:WORK_BLUEPRINTS[r.id].name}:null;};
 function request(id,{film,npcId,at}={}){
  at=Math.floor(at);
  if(!Object.hasOwn(WORK_BLUEPRINTS,id)||!hasFilm(film)||!minute(at))return null;
  const old=read(id);if(old)return old;
  const r={id,film,npcId:P.has(npcId)?npcId:'hugo',requested:at,remaining:WORK_BLUEPRINTS[id].duration};
  rows.push(r);revision++;onEvent?.({type:'queued',minute:at,row:read(id)});return read(id);
 }
 function tick(raw,active){
  const m=Math.floor(raw);if(!active||!minute(m)){last=null;return;}
  if(m===last)return;
  const step=last!==null&&m-last===1;last=m;if(!step)return;
  for(const r of rows){
   if(!r.remaining||m<=r.requested)continue;
   --r.remaining;revision++;
   if(!r.remaining)onEvent?.({type:'installed',minute:m,row:read(r.id)});
  }
 }
 return {get revision(){return revision;},request,tick,read,enabled:id=>read(id)?.remaining===0,snapshot:()=>({version:1,rows:rows.map(r=>({...r}))})};
}

// A reviewed equipment plan can enable a new in-world action. This adapter
// cannot build or publish source code. Its receipts come only from the native
// programme and the screen observer, not from dialogue or an imported report.
export function createNativeProjectorAudit({work,active,operator,programme,findDossier,record,verify}={}){
 const capability='projecteur_auto',target='projecteur-auto:cinema';
 let pending=null,attempted=null;
 function prepared(event){
  const installed=work?.(capability);
  if(active?.()!==true||operator?.()||!installed||installed.remaining!==0||event?.automated!==true||
    !['request','ready'].includes(event.type)||event.row?.state!=='ready'||!hasFilm(event.row.film)||
    !minute(event.minute)||event.minute<installed.requested||installed.film!==event.row.film)return false;
  pending=Object.freeze({film:event.row.film,minute:event.minute});attempted=null;
  record?.({kind:'cinema',target,venue:'cinema',reason:'waiting',minute:event.minute});
  return true;
 }
 const validRoom=id=>typeof id==='string'&&/^building-\d{1,2}:venue:cinema$/.test(id);
 function beginNative(row){
  attempted=null;
  if(active?.()!==true||operator?.()||!hasFilm(row?.film)||row.stage!=='playing'||
     row.screenId!=='ecran-lucarnes'||!validRoom(row.roomId)||!Number.isInteger(row.sequence)||row.sequence<1||
     !Number.isInteger(row.attempts)||row.attempts<1)return false;
  // A reload may recover the pending preparation, never the pixels or the
  // prior attempt. Require the matching installed plan, programme and dossier.
  if(!pending){
   const installed=work?.(capability),plan=programme?.(row.film),old=findDossier?.(target);
   if(installed?.remaining!==0||installed.film!==row.film||plan?.film!==row.film||
      !['ready','shown'].includes(plan.state)||old?.kind!=='cinema'||old.target!==target||old.venue!=='cinema'||
      old.state!=='diagnostic'||old.reason!=='waiting'||old.proof!==null||!minute(old.first)||
      old.first<installed.requested||!minute(plan.requested)||old.first<plan.requested)return false;
   pending=Object.freeze({film:row.film,minute:old.first});
  }
  if(row.film!==pending.film)return false;
  attempted={roomId:row.roomId,sequence:row.sequence,attempt:row.attempts};
  return true;
 }
 function verifyNative({film,roomId,sequence,attempt,minute:at,witness}={}){
  if(active?.()!==true||operator?.()||!pending||pending.film!==film||!minute(at)||at<pending.minute||
     !attempted||attempted.roomId!==roomId||attempted.sequence!==sequence||attempted.attempt!==attempt||
     witness?.film!==film||witness.roomId!==roomId||witness.screenId!=='ecran-lucarnes'||
     witness.sequence!==sequence||!Number.isInteger(sequence)||sequence<1||witness.attempts!==attempt||!Number.isInteger(attempt)||attempt<1||witness.stage!=='verified'||witness.verifiedAt!==at)return false;
  const result=verify?.({kind:'cinema',target,proof:'screen_frames',minute:at});
  if(result){pending=null;attempted=null;}
  return !!result;
 }
 return Object.freeze({prepared,beginNative,verifyNative});
}
