// Observed events and an independent forecast. No wall-clock, catch-up,
// storage, network, UI or NPC schedule changes take place here.
export const CITY_DAYBOOK_LIMITS=Object.freeze({version:1,residents:64,days:3,events:72,detail:115,maxMinute:1e8});
const planKinds=new Set(['work','meal','hygiene','rest','leisure','errand','social']);
const eventKinds=new Set(['depart','arrive','activity','meal','meal_unconfirmed','work_done','meeting','conversation','action','toilet','vacation','home_done']);
const externalKinds=new Set(['meeting','conversation','action']);
const outcomes=new Set(['active','complete','deferred','disagreement','interrupted']);
const forbidden=new Set(['__proto__','prototype','constructor']);
const validId=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9_-]{0,63}$/.test(id)&&!forbidden.has(id);
const minuteOf=n=>Number.isFinite(n)&&n>=0&&n<=CITY_DAYBOOK_LIMITS.maxMinute?Math.floor(n):null;
const dayOf=m=>Math.floor(m/1440)+1;
const label=s=>typeof s==='string'?s.replace(/[\x00-\x1f\x7f]+/g,' ').trim().slice(0,CITY_DAYBOOK_LIMITS.detail):'';
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0).toString(36);};
const keyOf=(p)=>typeof p?.key==='string'&&p.key.length>0&&p.key.length<=120?p.key:null;
const planOf=p=>keyOf(p)&&planKinds.has(p.kind)&&validId(p.place)?p:null;
const isMoving=n=>n?.walking===true||Number(n?.route?.length)>0;
const effectivePlace=p=>p.kind==='rest'?'home':p.place;
const homeDoneLabel=new Map([
 ['clean','A terminé son ménage'],['tidy','A terminé son rangement'],
 ['project','A avancé son projet à la maison'],['personal','A terminé son activité personnelle à la maison']
]);
const castOf=residents=>new Set((residents instanceof Set?[...residents]:Array.isArray(residents)?residents:[])
 .map(n=>typeof n==='string'?n:n?.id).filter(validId).slice(0,CITY_DAYBOOK_LIMITS.residents));
const allowedKeys=new Set(['minute','kind','place','task','tag','detail','with']);
function readRow(row,actor,cast){
 if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).some(k=>!allowedKeys.has(k))
  ||!Number.isInteger(row.minute)||minuteOf(row.minute)===null||!eventKinds.has(row.kind)||!validId(row.place)
  ||(row.task!==undefined&&!planKinds.has(row.task))||typeof row.tag!=='string'||!/^[a-z0-9]{1,14}$/.test(row.tag)
  ||(row.detail!==undefined&&(!row.detail||row.detail!==label(row.detail))))return null;
 const peers=row.with;
 if(peers!==undefined&&(!Array.isArray(peers)||!peers.length||peers.length>4||new Set(peers).size!==peers.length||peers.some(id=>id===actor||!cast.has(id))))return null;
 return {minute:row.minute,kind:row.kind,place:row.place,...(row.task?{task:row.task}:{}),tag:row.tag,
  ...(row.detail?{detail:row.detail}:{}),...(peers?.length?{with:[...peers]}:{})};
}
const rowKey=r=>r.kind+':'+r.tag;
const byMinute=(a,b)=>a.minute-b.minute;
function trimRows(rows,day){
 return rows.filter(r=>dayOf(r.minute)>=day-CITY_DAYBOOK_LIMITS.days+1).slice(-CITY_DAYBOOK_LIMITS.events);
}
function rowsFor(saved,cast,strict=false){
 if(!saved||saved.version!==CITY_DAYBOOK_LIMITS.version||!saved.npcs||typeof saved.npcs!=='object'||Array.isArray(saved.npcs))return strict?null:new Map();
 if(strict&&Object.keys(saved).some(k=>k!=='version'&&k!=='npcs'))return null;
 const result=new Map(),ids=Object.keys(saved.npcs);
 if(strict&&(ids.length>CITY_DAYBOOK_LIMITS.residents||ids.some(id=>!cast.has(id))))return null;
 for(const id of cast){
  if(!Object.hasOwn(saved.npcs,id))continue;
  const rows=saved.npcs[id];
  if(!Array.isArray(rows)||strict&&rows.length>CITY_DAYBOOK_LIMITS.events){if(strict)return null;continue;}
  const accepted=[],seen=new Set();
  for(const row of rows.slice(-CITY_DAYBOOK_LIMITS.events)){
   const clean=readRow(row,id,cast);
   if(!clean||seen.has(rowKey(clean))){if(strict)return null;continue;}
   seen.add(rowKey(clean));accepted.push(clean);
  }
  if(!accepted.length)continue;
  accepted.sort(byMinute);
  const recent=trimRows(accepted,dayOf(accepted.at(-1).minute));
  if(strict&&recent.length!==accepted.length)return null;
  result.set(id,recent);
 }
 return result;
}
export function validateCityDaybook(value,residents){return value===undefined||rowsFor(value,castOf(residents),true)!==null;}
const nearGroundAnchor=(p,n)=>Number.isFinite(p?.x)&&Number.isFinite(p?.z)&&
 Number.isFinite(n.destination?.x)&&Number.isFinite(n.destination?.z)&&Math.hypot(p.x-n.destination.x,p.z-n.destination.z)<=.16;
function groundedPresence(n,p,presence){
 const view=presence(n),dest=p?effectivePlace(p):null,loc=view?.loc;
 switch(view?.kind){
 case 'room':{
  const home=loc?.type==='apartment'&&loc.residentId===n.id;
  const place=home?'home':validId(loc?.venueId)?loc.venueId:null;
  return {kind:'room',place,where:label(view.label)||(home?'Chez soi':null),atPlan:place!==null&&place===dest,position:null,loc};
 }
 case 'private':{
  const home=view.ownHome===true;
  return {kind:'private',place:null,where:home?'Chez soi · lieu privé':'Dans un lieu privé',atPlan:home&&dest==='home',position:null,
   loc:home?{type:'apartment',residentId:n.id}:null};
 }
 case 'street':{
  const outdoor=p&&(p.outdoor===true||p.expansionSite||(['jardin','place'].includes(dest)&&p.serviceInterior!==true));
  const area=validId(view.publicArea?.id)&&label(view.publicArea.label)?view.publicArea:null;
  const bench=!!area&&p?.kind==='leisure'&&p.parkPause===true&&p.pocketPark===area.id&&view.benchSeated===true;
  return {kind:'street',place:area?.id||'street',where:area?.label||'Dans la rue',
   atPlan:!!outdoor&&!view.walking&&!isMoving(n)&&(bench||nearGroundAnchor(view.position,n)),
   position:view.position,loc:null,bench};
 }
 case 'transit': return {kind:'transit',place:null,where:'En déplacement · position exacte non confirmée',atPlan:false,position:null,loc:null};
 case 'unavailable': return {kind:'unavailable',place:null,where:'Dans un lieu actuellement inaccessible',atPlan:false,position:null,loc:null};
 default: return {kind:'unknown',place:null,where:'Position non confirmée',atPlan:false,position:null,loc:null};
 }
}
function currentFor(n,previous,locate,presence){
 const live=typeof presence==='function';
 const p=planOf(n?.plan);
 const here=live&&n?groundedPresence(n,p,presence):null;
 const visible=here?{where:here.where,locationKind:here.kind,destination:p?effectivePlace(p):null,
  ...(Number.isFinite(here.position?.x)&&Number.isFinite(here.position?.z)?{position:{x:here.position.x,z:here.position.z}}:{})}:{};
 if(!p)return here?{status:'pending',activity:'Activité non confirmée',place:here.place,task:null,planLabel:null,movement:here.kind==='transit',...visible}:null;
 const traveling=here?.kind==='transit'||isMoving(n),hasEaten=p.kind==='meal'&&n.lastMealKey===p.key;
 const loc=live?here.loc:!traveling&&typeof locate==='function'?locate(n):null;
 const place=live?here.place:!traveling&&validId(loc?.venueId)?loc.venueId:effectivePlace(p);
 let status,activity;
 if(n.held){status='in_conversation';activity='Échange en cours';}
 else if(traveling){
  const local=here?.kind!=='transit'&&previous?.key===p.key&&previous.arrived;
  status=local?'local_move':'traveling';activity=local?'Se déplace sur place':'En route';
 }
 else if(here&&!here.atPlan){status='pending';activity='Activité prévue · arrivée non confirmée';}
 else if(here?.bench){status='bench';activity='Prend une pause sur un banc';}
 else if(p.place==='home'&&p.kind==='leisure'&&homeDoneLabel.has(p.homeTask)&&(loc?.type==='apartment'&&loc.residentId===n.id)){
  status='household';activity=label(p.label)||'S’occupe à la maison';
 }
 else if(p.kind==='work'){status='working';activity='Sur son lieu de travail';}
 else if(p.kind==='rest'){status='resting';activity='Dort chez soi';}
 else if(p.kind==='meal'){status=hasEaten?'ate':'awaiting_meal';activity=hasEaten?'Repas pris':'Repas non confirmé pour le moment';}
 else if(p.kind==='hygiene'){
  status=p.place==='home'?'at_home':'present';
  activity=p.place==='home'?((n.toilet??0)>8?'Passe aux toilettes chez soi':'Se prépare chez soi'):'Prend une courte pause';
 }
 else if(p.stage==='vacation'){status='vacation';activity='En congé';}
 else{status='present';activity=p.kind==='social'?'Présent pour sa pause sociale':p.kind==='errand'?'Sur place pour une course':'Sur place pour son loisir';}
 return {status,activity,place,task:p.kind,planLabel:label(p.label),movement:traveling,...visible};
}
function forecastFor(id,minute,planAt){
 const result={activity:null,work:null,home:null};
 if(typeof planAt!=='function')return result;
 const base=planOf(planAt(id,minute));
 if(!base)return result;
 const destination=p=>[p.pocketPark,p.stewardVenue].find(validId)||effectivePlace(p);
 const view=(p,at)=>({minute:at,place:destination(p),task:p.kind,label:label(p.label),...(Number.isInteger(p.appointmentMinute)&&p.appointmentMinute>=at?{appointmentMinute:p.appointmentMinute}:{})});
 let previous=base;
 for(let at=Math.floor(minute)+1;at<=Math.min(Math.floor(minute)+1440,CITY_DAYBOOK_LIMITS.maxMinute);at++){
  const next=planOf(planAt(id,at));
  if(!next)break;
  if(next.key!==previous.key||destination(next)!==destination(previous)||next.kind!==previous.kind){
   if(!result.activity)result.activity=view(next,at);
   if(!result.work&&next.kind==='work'&&(previous.kind!=='work'||next.place!==previous.place))result.work=view(next,at);
   if(!result.home&&effectivePlace(next)==='home'&&effectivePlace(previous)!=='home')result.home=view(next,at);
   if(result.activity&&result.work&&result.home)break;
  }
  previous=next;
 }
 return result;
}
function activityDetail(p){
 return p.kind==='work'?'Commence un bloc de travail':p.kind==='rest'?'Commence son repos':p.kind==='hygiene'?(p.place==='home'?'Prend une pause à la maison':'Prend une courte pause'):
  p.kind==='meal'?'Arrive à son créneau de repas, sans présumer qu’il a mangé':p.kind==='social'?'Prend une pause sociale, sans rencontre confirmée':
  p.kind==='errand'?'Sur place pour sa course':'Sur place pour son loisir';
}
export function createCityDaybook({residents=[],saved,planAt}={}){
 const initial=Array.isArray(residents)?residents:[];
 const cast=castOf(residents),known=new Map(initial.filter(n=>n&&typeof n==='object'&&cast.has(n.id)).map(n=>[n.id,n]));
 const log=rowsFor(saved,cast),tracking=new Map();
 let revision=0,last=null;
 function add(npcId,row){
  const rows=log.get(npcId)||[];
  if(rows.some(r=>rowKey(r)===rowKey(row)))return false;
  const retained=trimRows([...rows,row].sort(byMinute),Math.max(dayOf(row.minute),rows.length?dayOf(rows.at(-1).minute):0));
  if(!retained.includes(row))return false;
  log.set(npcId,retained);revision++;return true;
 }
 function record({npcId,minute,kind,place='street',with:peers,detail,eventId}={}){
  const at=minuteOf(minute);
  if(!cast.has(npcId)||at===null||!externalKinds.has(kind)||!validId(place)||typeof eventId!=='string'||!eventId.length||eventId.length>220)return false;
  const clean=readRow({minute:at,kind,place,tag:hash(eventId),...(label(detail)?{detail:label(detail)}:{}),...(peers!==undefined?{with:peers}:{})},npcId,cast);
  return !!clean&&add(npcId,clean);
 }
 const cafeWashDetail='A lavé une tasse sale à l’évier du Café.';
 const cafeWashKey=(count,minute)=>'cafe-wash:'+count+':'+minute;
 const washCount=n=>Number.isInteger(n)&&n>0&&n<=9999;
 function recordCafeCupWash(minute,count){
  const at=minuteOf(minute);
  return at!==null&&washCount(count)&&record({npcId:'oscar',minute:at,kind:'action',place:'cafe',
   detail:cafeWashDetail,eventId:cafeWashKey(count,at)});
 }
 function lastCafeCupWash(minute,count){
  const at=minuteOf(minute);
  if(at===null||!washCount(count))return null;
  const recent=(log.get('oscar')||[]).findLast(e=>e.minute<=at&&at-e.minute<=10&&e.kind==='action'&&
   e.place==='cafe'&&!e.with&&e.detail===cafeWashDetail&&
   (e.tag===hash(cafeWashKey(count,e.minute))||e.tag===hash('cafe-wash:'+count)));
  return recent?{kind:'washed_cup',minute:recent.minute}:null;
 }
 const doorVisitDetail='A reçu Cindy chez soi après une invitation acceptée au palier.';
 function recordDoorVisit(npcId,minute){
  const at=minuteOf(minute);
  return at!==null&&record({npcId,minute:at,kind:'action',place:'home',eventId:'accepted-door-visit:'+at+':'+npcId,detail:doorVisitDetail});
 }
 const privateVisitBoundary='A gardé son appartement privé. Aucune invitation donnée.';
 const boundaryKey=(id,minute)=>'private-visit-boundary:'+Math.floor(minute/15)+':'+id;
 function recordPrivateVisitBoundary(npcId,minute){
  const at=minuteOf(minute);
  if(at===null)return false;
  // One semantic observation per person and quarter hour, regardless of
  // retries. No private reason, transcript, location coordinate or address.
  return record({npcId,minute:at,kind:'action',place:'home',
   eventId:boundaryKey(npcId,at),detail:privateVisitBoundary});
 }
 function privateVisitBoundaries(minute){
  const now=minuteOf(minute);if(now===null)return [];
  const decisions=[];
  for(const [id,rows] of log)for(const e of rows)
   if(e.minute<=now&&dayOf(now)-dayOf(e.minute)<CITY_DAYBOOK_LIMITS.days&&
    e.kind==='action'&&e.place==='home'&&e.detail===privateVisitBoundary&&!e.with&&e.tag===hash(boundaryKey(id,e.minute)))
    decisions.push({id,minute:e.minute});
  return decisions.sort((a,b)=>b.minute-a.minute||a.id.localeCompare(b.id)).slice(0,60);
 }
 function lastDoorVisit(npcId,minute){
  const now=minuteOf(minute);if(!cast.has(npcId)||now===null)return null;
  const entry=(log.get(npcId)||[]).findLast(e=>e.minute<=now&&dayOf(now)-dayOf(e.minute)<CITY_DAYBOOK_LIMITS.days&&
   e.place==='home'&&e.kind==='action'&&e.detail===doorVisitDetail&&e.tag===hash('accepted-door-visit:'+e.minute+':'+npcId));
  return entry?{minute:entry.minute}:null;
 }
 function recordMeeting(row){
  const people=[row?.from,row?.to],minute=row?.metAt;
  if(row?.status!=='met'||!validId(row.venue)||minuteOf(minute)===null||typeof row?.id!=='string'||!row.id.length||!people.every(id=>cast.has(id))||people[0]===people[1])return false;
  let added=false;
  for(const [i,npcId] of people.entries())if(record({npcId,minute,kind:'meeting',place:row.venue,with:[people[1-i]],eventId:'outing:'+row.id,detail:'Rendez-vous effectivement réalisé'}))added=true;
  return added;
 }
 function recordConversation(row){
  if(row?.privateAside===true)return false;
  const people=row?.people,lines=row?.lines;
  if(!Array.isArray(people)||people.length!==2||people[0]===people[1]||!people.every(id=>cast.has(id))||!outcomes.has(row?.outcome)
   ||!validId(row.place)||minuteOf(row.minute)===null||!Array.isArray(lines)||lines.length<2||!lines.slice(0,2).every(l=>Array.isArray(l)&&people.includes(l[0])&&typeof l[1]==='string'&&l[1].length>0&&l[1].length<=200)||lines[0][0]===lines[1][0])return false;
  const eventId='exchange:'+row.minute+':'+row.place+':'+people.slice().sort().join(',')+':'+hash(lines.slice(0,2).map(l=>l.join(':')).join('|'));
  let added=false;
  for(const [i,npcId] of people.entries())if(record({npcId,minute:row.minute,kind:'conversation',place:row.place,with:[people[1-i]],eventId,detail:'Conversation réellement échangée'}))added=true;
  return added;
 }
 function observe({minute,residents:actors=initial,locate,presence,enabled=true,discontinuous=false,foregroundMealStep=false}={}){
  const at=minuteOf(minute);
  if(!enabled||at===null||!Array.isArray(actors)){tracking.clear();last=null;return 0;}
  // A clock reset, browser suspension or fast-forward is not lived time.
  // A first sample only creates a baseline, never events for past routines.
  const baseline=last===null||minute<last-.005||minute-last>12||discontinuous;
  const priorMeals=baseline&&foregroundMealStep&&last!==null&&minute>last&&minute-last<=.1?new Map(tracking):null;
  if(baseline)tracking.clear();
  last=minute;const before=revision;
  for(const n of actors){
   if(!cast.has(n?.id))continue;
   if(n.held){tracking.delete(n.id);continue;}
   const p=planOf(n.plan);
   if(!p){tracking.delete(n.id);continue;}
   const prev=tracking.get(n.id),change=!!prev&&prev.key!==p.key;
   const here=typeof presence==='function'?groundedPresence(n,p,presence):null,move=here?.kind==='transit'||isMoving(n);
   const dest=effectivePlace(p),location=!here&&!move&&typeof locate==='function'?locate(n):null;
   const arrived=here?!move&&here.atPlan:!move;
   // Entries still use the original, validated schema. Private home events
   // say only "home"; no private names, floors or addresses are persisted.
   const place=here?(here.atPlan&&(here.kind!=='street'||here.place==='street')?dest:here.place):!move&&validId(location?.venueId)?location.venueId:dest;
   const mealKey=typeof n.lastMealKey==='string'&&n.lastMealKey.length<=120?n.lastMealKey:'';
   const project=Number.isSafeInteger(n.project)&&n.project>=0?n.project:null;
   const workProgress=Number.isFinite(n.workProgress)?n.workProgress:null;
   const toilet=Number.isFinite(n.toilet)?n.toilet:null;
   const point=here?here.position:n;
   const x=Number.isFinite(point?.x)?point.x:null,z=Number.isFinite(point?.z)?point.z:null;
   const done=n.homeRoutine?.last,lastHome=typeof done?.id==='string'&&done.id.length>0&&done.id.length<=180&&
    homeDoneLabel.has(done.task)&&Number.isInteger(done.minute)&&minuteOf(done.minute)!==null&&done.minute<=at?done:null;
   const measured=prev&&prev.x!==null&&prev.z!==null&&x!==null&&z!==null;
   const advanced=prev&&(measured?Math.hypot(x-prev.x,z-prev.z)>.001:!here);
   const pendingDepart=move&&(change||prev?.pendingDepart===true);
   const firstArrival=arrived&&!change&&prev&&!prev.arrived;
   const track={key:p.key,task:p.kind,place,arrived:change||!prev?arrived:prev.arrived||arrived,arrivedNow:arrived,mealKey,project,workProgress,toilet,x,z,lastHomeId:lastHome?.id,pendingDepart:pendingDepart&&!advanced};
   tracking.set(n.id,track);
   const mealPrev=prev??priorMeals?.get(n.id);
   const emit=(kind,detail,suffix='',actualPlace=place)=>add(n.id,{minute:at,kind,place:actualPlace,task:p.kind,tag:hash(p.key+':'+actualPlace+':'+suffix),...(detail?{detail}:{})});
   if(mealPrev&&mealPrev.key!==p.key&&validId(mealPrev.place)&&mealPrev.task==='meal'&&mealPrev.mealKey!==mealPrev.key&&mealKey!==mealPrev.key)
    add(n.id,{minute:at,kind:'meal_unconfirmed',place:mealPrev.place,task:'meal',tag:hash(mealPrev.key+':'+mealPrev.place),detail:'Créneau terminé sans repas confirmé'});
   const mealArrived=mealPrev&&arrived&&p.kind==='meal'&&mealKey===p.key&&mealPrev.mealKey!==p.key;
   // A saved completion is evidence even if the observer had not sampled
   // that last frame. Use its date and existing tag; never rebuild old days.
   if(lastHome&&prev?.lastHomeId!==lastHome.id&&lastHome.minute>=at-1)
    add(n.id,{minute:lastHome.minute,kind:'home_done',place:'home',task:'leisure',tag:hash('home-finish:'+lastHome.id),detail:homeDoneLabel.get(lastHome.task)});
   if(!prev){
    if(mealArrived)emit('meal',place==='home'?'A mangé chez soi':'A pris un repas');
    continue;
   }
   if(pendingDepart&&advanced)emit('depart',undefined,'',here?dest:place);
   if(firstArrival)emit('arrive');
   if(change&&arrived||firstArrival)emit(p.stage==='vacation'?'vacation':'activity',
    p.stage==='vacation'?label(p.label)||'Commence un moment de congé':
    here&&p.kind==='work'?'Présence vérifiée au lieu du quart, travail non confirmé':(['leisure','errand','work'].includes(p.kind)&&label(p.label)?label(p.label):activityDetail(p)));
   if(arrived&&place==='home'&&p.kind==='hygiene'&&toilet!==null&&prev.toilet!==null&&toilet<=9&&prev.toilet>9)
    emit('toilet','Est allé aux toilettes chez soi');
   if(mealArrived)emit('meal',place==='home'?'A mangé chez soi':'A pris un repas');
   if(!change&&arrived&&p.kind==='work'&&(here?prev.arrivedNow:prev.arrived)){
    if(project!==null&&prev.project!==null&&project>prev.project)emit('work_done','Bloc de travail accompli',String(project));
    else if(p.paidSideShift===true&&prev.workProgress!==null&&prev.workProgress<45&&workProgress>=45)emit('work_done','Bloc de travail accompli','paid');
   }
  }
  return revision-before;
 }
 function report(npcId,{minute,resident=known.get(npcId),day,locate,presence}={}){
  const at=minuteOf(minute);
  if(!cast.has(npcId)||at===null)return null;
  const today=dayOf(at),range=Array.from({length:Math.min(today,CITY_DAYBOOK_LIMITS.days)},(_,i)=>today-i);
  const selected=range.includes(day)?day:today,all=(log.get(npcId)||[]).filter(r=>r.minute<=at&&range.includes(dayOf(r.minute)));
  return {day:selected,today,days:range.map(day=>({day,events:all.filter(r=>dayOf(r.minute)===day).length})),
   events:all.filter(r=>dayOf(r.minute)===selected).map(r=>({...r,...(r.with?{with:[...r.with]}:{})})),
   current:resident?.id===npcId?currentFor(resident,tracking.get(npcId),locate,presence):null,next:forecastFor(npcId,at,planAt)};
 }
 function hasSpokenWith(listener,other,minute){
  const at=minuteOf(minute);
  if(at===null||!cast.has(listener)||!cast.has(other)||listener===other)return false;
  return (log.get(listener)||[]).some(e=>e.minute<=at&&['meeting','conversation'].includes(e.kind)&&e.with?.includes(other));
 }
 function witnessedOther(listener,other,minute){
  const at=minuteOf(minute);
  if(at===null||!cast.has(listener)||!cast.has(other)||listener===other)return null;
  const rows=log.get(listener)||[];
  for(let j=rows.length-1;j>=0;j--){
   const e=rows[j];
   if(e.minute<=at&&at-e.minute<=120&&['meeting','conversation'].includes(e.kind)&&e.with?.includes(other)&&e.place!=='home'&&e.place!=='street')return {place:e.place,minute:e.minute};
  }
  return null;
 }
 function timeline({minute,category='all',limit=45}={}){
  const at=minuteOf(minute);if(at===null)return [];
  const tags=e=>['meal','meal_unconfirmed'].includes(e.kind)?'meals':e.kind==='toilet'?'hygiene':e.kind==='vacation'?'leave':e.kind==='meeting'||e.kind==='conversation'?'social':
   e.kind==='work_done'?'work':e.kind==='home_done'?'domestic':e.kind==='activity'?({rest:'sleep',work:'work',leisure:'leisure',errand:'errand',social:'social'}[e.task]):e.kind==='action'?'actions':null;
  const result=[];
  for(const [id,rows] of log)for(const e of rows){
   const group=tags(e);if(e.minute>at||dayOf(e.minute)<dayOf(at)-CITY_DAYBOOK_LIMITS.days+1||!group||category!=='all'&&category!==group)continue;
   result.push({...e,actor:id,category:group,...(e.with?{with:[...e.with]}:{})});
  }
  return result.sort((a,b)=>b.minute-a.minute||a.actor.localeCompare(b.actor)).slice(0,Math.max(1,Math.min(120,Math.floor(limit)||45)));
 }
 return Object.freeze({observe,record,recordCafeCupWash,lastCafeCupWash,recordDoorVisit,recordPrivateVisitBoundary,privateVisitBoundaries,lastDoorVisit,recordMeeting,recordConversation,report,timeline,witnessedOther,hasSpokenWith,get revision(){return revision;},
  snapshot:()=>({version:CITY_DAYBOOK_LIMITS.version,npcs:Object.fromEntries([...log].map(([id,rows])=>[id,rows.map(r=>({...r,...(r.with?{with:[...r.with]}:{})}))]))})});
}
