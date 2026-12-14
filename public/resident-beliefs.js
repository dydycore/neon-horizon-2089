// Private, fictional reflections. This ledger cannot change game-world state.
const MAX=64, AGE=4320, LEARNING_MAX=99;
const kinds=['project','job','home','item'];
const learningKinds=kinds.filter(k=>k!=='item');
const objectWishes=Object.freeze({remy:{venue:'electronique',id:'lampe'},lucas:{venue:'electronique',id:'radio'},zara:{venue:'vetements',id:'foulard'}});
const objectTargets=new Set(Object.values(objectWishes).map(x=>x.id));
const validTarget=(kind,target)=>validId(target)&&(kind!=='item'||objectTargets.has(target));
// Only inspect catalogue metadata. This function cannot place an order.
export function residentObjectWish(id,catalogue){
 const item=Object.hasOwn(objectWishes,id)&&objectWishes[id];
 if(!item||typeof catalogue!=='function')return null;
 const product=catalogue(item.venue).find(row=>row.id===item.id);
 if(!product||!Number.isFinite(product.price)||!Number.isSafeInteger(product.stock))return null;
 return {goal:{kind:'item',target:item.id},requiredCredits:product.price,materialsReady:product.stock>0};
}
const proofSources={project:'project-verified',job:'hired',home:'moved'};
const outlooks=['believer','spiritual','undecided','skeptic'];
const dispositions=['possible','blocked','undetermined'];
const interpretations={believer:'prière entendue',spiritual:'coïncidence qui a du sens',undecided:'signe possible',skeptic:'résultat des démarches'};
const practices={believer:'prière',spiritual:'méditation',undecided:'souhait',skeptic:'visualisation'};
const validId=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9_-]{0,63}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const validProof=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9:_-]{0,95}$/.test(x);
const validMinute=x=>Number.isInteger(x)&&x>=0&&x<=1e8;
const hash=x=>{let h=2166136261;for(const c of x)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const recordKeys='blockedBy,disposition,kind,minute,outlook,proofId,proofMinute,residentId,target';
const stockWish=r=>r.kind==='item'&&r.blockedBy==='stock'&&Object.hasOwn(objectWishes,r.residentId)&&objectWishes[r.residentId].id===r.target;
const hasStockWatch=r=>Object.hasOwn(r,'stockSeenMinute');
const blockers=['resources','stock','permission','skills'];
const eligibleProof=(source,kind)=>Object.hasOwn(proofSources,kind)&&source===proofSources[kind];
function assessment(facts={}){
 const {availableCredits,requiredCredits,materialsReady,hasPermission,hasSkills}=facts||{};
 if(hasPermission===false)return ['blocked','permission'];
 if(hasSkills===false)return ['blocked','skills'];
 if(materialsReady===false)return ['blocked','stock'];
 const knownBudget=Number.isFinite(availableCredits)&&availableCredits>=0&&Number.isFinite(requiredCredits)&&requiredCredits>=0;
 if(knownBudget&&availableCredits<requiredCredits)return ['blocked','resources'];
 if(!knownBudget||materialsReady!==true||hasPermission!==true||hasSkills!==true)return ['undetermined',null];
 return ['possible',null];
}
function outlookFor(id,author){
 const known=author?.outlook;
 return outlooks.includes(known)?known:outlooks[hash(id)%outlooks.length];
}
function rowsValid(rows,cast){
 if(!Array.isArray(rows)||rows.length>MAX)return false;
 const ids=new Set(),proof=new Set();
 return rows.every(r=>{
  if(!r||![recordKeys,recordKeys.replace(',target',',stockSeenMinute,target')].includes(Object.keys(r).sort().join(','))||!validId(r.residentId)||cast&&!cast.has(r.residentId)
   ||ids.has(r.residentId)||!validMinute(r.minute)||!kinds.includes(r.kind)||!validTarget(r.kind,r.target)||!outlooks.includes(r.outlook)
   ||!dispositions.includes(r.disposition)||(r.disposition==='blocked'?!blockers.includes(r.blockedBy):r.blockedBy!==null))return false;
  if(hasStockWatch(r)&&(!stockWish(r)||r.stockSeenMinute!==null&&
    (!validMinute(r.stockSeenMinute)||r.stockSeenMinute<=r.minute)))return false;
  ids.add(r.residentId);
  if(r.proofId===null)return r.proofMinute===null;
  if(r.kind==='item')return false; // No verified NPC item-ownership adapter yet.
  if(!validProof(r.proofId)||!validMinute(r.proofMinute)||r.proofMinute<=r.minute||r.proofMinute-r.minute>AGE||proof.has(r.proofId))return false;
  proof.add(r.proofId);return true;
 });
}
function castFor(residents){
 return new Map((Array.isArray(residents)?residents:[]).slice(0,MAX)
  .map(n=>[typeof n==='string'?n:n?.id,n]).filter(([id])=>validId(id)));
}
function witnessesValid(value,cast){
 if(value===undefined)return true;
 if(!Array.isArray(value)||value.length>MAX)return false;
 const actors=new Set();
 return value.every(r=>{
  if(!r||Object.keys(r).sort().join(',')!=='actor,minute,partner,place'||
   ![r.actor,r.partner,r.place].every(validId)||r.actor===r.partner||actors.has(r.actor)||
   !validMinute(r.minute)||cast&&(!cast.has(r.actor)||!cast.has(r.partner)))return false;
  actors.add(r.actor);return true;
 });
}
const privateDestinations=new Set(['club_resonance','atelier_reversible','serre_semences']);
const refusalKey=r=>r.residentId+':'+r.kind+':'+(r.venueId||'');
function refusalsValid(items,cast){
 if(items===undefined)return true;
 if(!Array.isArray(items)||items.length>MAX)return false;
 return items.every(r=>r&&Object.keys(r).sort().join(',')==='kind,minute,residentId,venueId'&&
  validId(r.residentId)&&(!cast||cast.has(r.residentId))&&validMinute(r.minute)&&
  (r.kind==='apartment'?r.venueId===null:r.kind==='venue'&&privateDestinations.has(r.venueId)))&&
  new Set(items.map(refusalKey)).size===items.length;
}
const PRACTICE_CAP=60,DAY=1440;
function sessionsValid(value,cast){
 if(value===undefined)return true;
 if(!Array.isArray(value)||value.length>MAX)return false;
 const residents=new Set();
 return value.every(r=>{
  if(!r||Object.keys(r).sort().join(',')!=='count,first,last,residentId'||!validId(r.residentId)||
   cast&&!cast.has(r.residentId)||residents.has(r.residentId)||
   !validMinute(r.first)||!validMinute(r.last)||r.first>r.last||
   !Number.isInteger(r.count)||r.count<1||r.count>PRACTICE_CAP||
   r.count>Math.floor(r.last/DAY)-Math.floor(r.first/DAY)+1||(r.count===1)!==(r.first===r.last))return false;
  residents.add(r.residentId);return true;
 });
}
export function validateResidentBeliefs(value,residents){
 if(value===undefined)return true;
 const cast=Array.isArray(residents)?castFor(residents):null;
 return !!(value&&['learning','rows','version'].every(k=>Object.hasOwn(value,k))&&
  Object.keys(value).every(k=>['learning','refusals','rows','sessions','version','witnesses'].includes(k))&&value.version===1
  &&rowsValid(value.rows,cast)&&witnessesValid(value.witnesses,cast)&&refusalsValid(value.refusals,cast)&&sessionsValid(value.sessions,cast)&&value.learning&&Object.keys(value.learning).sort().join(',')==='home,job,project'
  &&learningKinds.every(k=>Number.isInteger(value.learning[k])&&value.learning[k]>=0&&value.learning[k]<=LEARNING_MAX));
}
export function createResidentBeliefs({saved,residents}={}){
 const cast=castFor(residents),restore=validateResidentBeliefs(saved,residents)&&saved;
 let learning=restore?{...saved.learning}:{project:0,job:0,home:0};
 const rows=new Map(restore?saved.rows.map(r=>[r.residentId,{...r}]):[]);
 const witnesses=new Map(restore?(saved.witnesses||[]).map(r=>[r.actor,{...r}]):[]);
 const refusals=new Map(restore?(saved.refusals||[]).map(r=>[refusalKey(r),{...r}]):[]);
 // A closed door is a choice, not a work order. Observe only a decision
 // from the relationship reducer; neither its reply nor player prose is proof.
 function observeVisitRefusal({residentId,minute,decision,access}={}){
  if(decision?.status!=='declined'||access!=='resident-refused')return false;
  const r={kind:decision.kind,minute,residentId,venueId:decision.kind==='apartment'?null:decision.venueId};
  if(!refusalsValid([r],cast))return false;
  const key=refusalKey(r);
  if(refusals.has(key))return false;
  if(refusals.size>=MAX)refusals.delete(refusals.keys().next().value);
  refusals.set(key,r);return true;
 }
 const refusalGodView=()=>[...refusals.values()].map(r=>({...r,outcome:'sans intervention',reason:'choix du résident respecté'}));
 const sessions=new Map(restore?(saved.sessions||[]).map(r=>[r.residentId,{...r}]):[]);
 let lastPracticeMinute=null,lastQuietSpots=new Map();
 // Only consecutive, physically quiet game minutes count. Partial sessions
 // are intentionally not restored after a pause or a reopened tab.
 function observePracticeFrame({minute,active,quietSpots}={}){
  if(active!==true||!validMinute(minute)||!(quietSpots instanceof Map)){
   lastPracticeMinute=null;lastQuietSpots.clear();return 0;
  }
  if(minute===lastPracticeMinute)return 0;
  const previous=lastPracticeMinute===minute-1?lastQuietSpots:new Map(),now=new Map();
  let committed=0;
  for(const [residentId,spot] of quietSpots){
   if(!cast.has(residentId)||!validProof(spot))continue;
   now.set(residentId,spot);
   const row=sessions.get(residentId);
   if(previous.get(residentId)!==spot||row&&(row.count>=PRACTICE_CAP||Math.floor(minute/DAY)<=Math.floor(row.last/DAY)))continue;
   sessions.set(residentId,{residentId,first:row?.first??minute,last:minute,count:(row?.count??0)+1});
   committed++;
  }
  lastQuietSpots=now;lastPracticeMinute=minute;return committed;
 }
 function practiceGodView(){
  return [...sessions.values()].map(r=>{
   const outlook=outlookFor(r.residentId,cast.get(r.residentId)),proof=rows.get(r.residentId)?.proofId!==null&&!!rows.get(r.residentId)?.proofId;
   const n=r.count;
   const conviction=outlook==='believer'?(n>=4||proof&&n>=2?'foi plus ancrée':'foi présente'):
    outlook==='spiritual'?(n>=5&&proof?'confiance dans sa pratique':'ouverture sans certitude'):
    outlook==='undecided'?(n>=5&&proof?'interprétation encore ouverte':'doute préservé'):'scepticisme préservé';
   const again=outlook==='believer'?n>=3?'envie régulière':'à son rythme':
    outlook==='skeptic'?n>=4?'utile pour préparer un essai':'occasionnel':
    outlook==='spiritual'?n>=2?'envie de reprendre':'à son rythme':n>=5?'plus curieux':'occasionnel';
   return {...r,practice:practices[outlook],conviction,again};
  });
 }
 function observeSharedProject({actor,partner,minute,place,stage,present}={}){
  if(stage!=='verified'||present!==true||witnesses.has(actor)||witnesses.size>=MAX||
    !witnessesValid([{actor,partner,minute,place}],cast))return false;
  const a=outlookFor(actor,cast.get(actor)),b=outlookFor(partner,cast.get(partner));
  // Nova's receipt is also practical shared knowledge, regardless of outlook.
  if(actor==='nova'?place!=='atelier':a===b)return false;
  witnesses.set(actor,{actor,partner,minute,place});return true;
 }
 function novaWitnessDialogue(first,second,{minute,place,heard}={}){
  const record=witnesses.get('nova');
  if(!record||!validMinute(minute)||minute-record.minute<6||minute-record.minute>AGE||
     ![first,second].includes('nova')||![first,second].includes(record.partner)||!validId(place))return null;
  const topic='Retour sur l’essai de Nova';
  if(heard?.(topic,['nova',record.partner],record.minute)===true)return null;
  const texts=[
   'Quand je t’ai vue à l’établi, tu as repris ton essai avec un gabarit démontable. C’est ce qui t’a permis de vérifier la fixation ?',
   'Oui. La fixation a tenu sous la charge d’essai et j’ai pu la démonter après.',
   'C’est bon à savoir. Ça ne nous dit pas encore comment elle tient après plusieurs montages.',
   'Exact. J’aimerais faire ce test-là avant de décider si je l’utilise pour la Maison des mémoires.'
  ];
  return {documented:true,continuity:true,moment:'nova-atelier-retour:'+record.minute,topic,delta:1,
   lines:texts.map((text,i)=>({speakerId:i%2?'nova':record.partner,listenerId:i%2?record.partner:'nova',text}))};
 }
 function sharedGodView(){
  return [...witnesses.values()].map(r=>({...r,eventId:'initiative:'+r.actor+':'+r.minute,
   reactions:[r.actor,r.partner].map(residentId=>{
    const outlook=outlookFor(residentId,cast.get(residentId));
    return {residentId,interpretation:interpretations[outlook]};
   })}));
 }
 function consider({residentId,minute,goal,facts,quiet}={}){
  if(quiet!==true||!cast.has(residentId)||!validMinute(minute)||!kinds.includes(goal?.kind)||!validTarget(goal?.kind,goal?.target))return null;
  const r=rows.get(residentId);
  if(r&&(hasStockWatch(r)&&r.stockSeenMinute===null||minute<=r.minute||r.proofMinute!==null&&minute<=r.proofMinute
    ||Math.floor(r.minute/1440)===Math.floor(minute/1440)
    ||r.kind===goal.kind&&r.target===goal.target&&r.proofId===null&&minute-r.minute<AGE))return null;
  const outlook=outlookFor(residentId,cast.get(residentId));
  const [disposition,blockedBy]=assessment(facts);
  const row={residentId,minute,kind:goal.kind,target:goal.target,outlook,disposition,blockedBy,proofId:null,proofMinute:null};
  if(stockWish(row))row.stockSeenMinute=null;
  rows.set(residentId,row);
  return privateView(residentId);
 }
 // Observation only: a staffed delivery changes the shop; a wish never does.
 function observeStock({minute,catalogue,active}={}){
  if(active!==true||!validMinute(minute)||typeof catalogue!=='function')return 0;
  let changed=0;
  for(const r of rows.values()){
   if(!hasStockWatch(r)||r.stockSeenMinute!==null||minute<=r.minute)continue;
   const fact=residentObjectWish(r.residentId,catalogue);
   if(fact?.goal.target!==r.target||!fact.materialsReady)continue;
   r.stockSeenMinute=minute;changed++;
  }
  return changed;
 }
 // Only call from gameplay commit handlers (not a dialog, plan, or model).
 function observeCommit({residentId,minute,kind,target,source,proofId}={}){
  const r=rows.get(residentId);
  if(!r||r.proofId!==null||!validMinute(minute)||minute<=r.minute||minute-r.minute>AGE||kind!==r.kind
    ||target!==r.target||!eligibleProof(source,kind)||!validProof(proofId)||[...rows.values()].some(x=>x.proofId===proofId))return false;
  r.proofId=proofId;r.proofMinute=minute;
  learning[kind]=Math.min(LEARNING_MAX,learning[kind]+1);return true;
 }
 // A prior voluntary reflection can open a first inquiry; it never
 // proves that a trial succeeded, that funding is available, or that XP is earned.
 function mayExploreProject(id,minute){
  const r=rows.get(id);
  return !!(r?.kind==='project'&&r.target===id&&r.proofId===null&&r.disposition!=='blocked'&&
   validMinute(minute)&&minute>r.minute&&minute-r.minute<=AGE);
 }
 function privateView(id){
  const r=rows.get(id);if(!r)return null;
  return {minute:r.minute,outlook:r.outlook,kind:r.kind,target:r.target,practice:practices[r.outlook],
   interpretation:r.proofId===null?null:interpretations[r.outlook]};
 }
 return {
  consider,mayExploreProject,observeStock,observeCommit,observeSharedProject,novaWitnessDialogue,privateView,sharedGodView,observeVisitRefusal,refusalGodView,observePracticeFrame,practiceGodView,
  godView:()=>[...rows.values()].map(r=>({...r,...privateView(r.residentId)})),
  snapshot:()=>({version:1,learning:{...learning},rows:[...rows.values()].map(r=>({...r})),...(witnesses.size?{witnesses:[...witnesses.values()].map(r=>({...r}))}:{}),...(refusals.size?{refusals:[...refusals.values()].map(r=>({...r}))}:{}),...(sessions.size?{sessions:[...sessions.values()].map(r=>({...r}))}:{})}),
  // The next part can retain only anonymous counts, not private thoughts or old proof.
  reset:()=>{rows.clear();witnesses.clear();refusals.clear();sessions.clear();observePracticeFrame();return {version:1,learning:{...learning},rows:[]};}
 };
}
