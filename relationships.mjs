/**
 * Néon Horizon: deterministic, fictional friendships and access grants.
 * Pure standalone module. No imports, DOM, API, clocks, storage or free-text logs.
 * Saved visits and model-generated prose NEVER confer access.
 * createRelationships accepts full or one-NPC partial saves; advanceRelationship
 * returns a new state of the same scope (plus the event NPC). Merge partial npcs
 * into the client's full state before recalculating global venue permissions.
 */
export const RELATIONSHIPS_VERSION = 1;
export const RELATIONSHIP_VENUES = Object.freeze([
  Object.freeze({id:'club_resonance',label:'Le Salon des fréquences',type:'club',kind:'musique',position:Object.freeze({x:-5.8,z:-78}),hostIds:Object.freeze(['elio','yuna','romy']),description:'Une petite salle d’écoute et de musique partagée, accessible sur invitation.'}),
  Object.freeze({id:'atelier_reversible',label:'L’Atelier des secondes vies',type:'workshop',kind:'atelier',position:Object.freeze({x:5.8,z:-89}),hostIds:Object.freeze(['kael','maya','kian']),description:'Un atelier de prototypes réparables, distinct des espaces publics.'}),
  Object.freeze({id:'serre_semences',label:'La Serre des possibles',type:'garden',kind:'jardin',position:Object.freeze({x:-5.8,z:17}),hostIds:Object.freeze(['iris','finn','hana']),description:'Une serre de semences et de jardins expérimentaux, ouverte aux invités.'})
]);
const relationshipIds=['nova','iris','orion','elio','sora','tao','lyra','kael','ada','miko','sol','vega','nami','leon','zara','remy','yuna','axel','lila','noor','finn','ines','rio','maya','oscar','selene','amir','tess','hugo','anouk','enzo','hana','lucas','jade','pavel','aisha','nils','romy','kian','lou','sacha','emma','diego','alba','theo','freya','malik','cora','ilan','uma'];
const relationshipIdSet=new Set(relationshipIds);
const relationshipReserved=new Set(['sora','ada','noor','lucas','sacha','lou','nils']);
const relationshipOpen=new Set(['tao','miko','elio','finn','oscar','alba','cora','ilan','romy']);
// Canonical completed acts only. Affinities reflect established occupations,
// never inferred player preferences, model prose or another resident's memory.
const relationshipActions=Object.freeze({
  sort_parts:Object.freeze({venueId:'atelier',label:'le tri de pièces à l’atelier',affinity:Object.freeze(['kael','maya','axel','kian','malik','enzo','sacha','emma'])}),
  repair_radio:Object.freeze({venueId:'atelier',label:'la réparation d’un appareil à l’atelier',affinity:Object.freeze(['kael','maya','axel','kian','malik','enzo','leon','elio','yuna'])}),
  cook_meal:Object.freeze({venueId:'cantine',label:'la préparation d’un repas à la cantine',affinity:Object.freeze(['tao','oscar','alba'])}),
  grow_planter:Object.freeze({venueId:'jardin',label:'la culture d’un bac au jardin',affinity:Object.freeze(['iris','finn','hana','nami','freya'])})
});
const relationshipActionIds=Object.keys(relationshipActions);
const relationshipMinExchanges=3;
const relationshipMaxRecords=50;
const relationshipMaxRewardedPerDay=6;
const relationshipVenueMap=new Map(RELATIONSHIP_VENUES.map(v=>[v.id,v]));
function relationshipSettings(npcId){
  const i=relationshipIds.indexOf(npcId),reserved=relationshipReserved.has(npcId),open=relationshipOpen.has(npcId);
  return {baseline:open?34+(i%3):reserved?24+(i%3):29+(i%5),threshold:reserved?58+(i%4):open?46+(i%4):50+(i%6),venueThreshold:reserved?62+(i%3):52+(i%5)};
}
function relationshipInt(value,min,max,fallback=0){return Number.isFinite(value)?Math.max(min,Math.min(max,Math.floor(value))):fallback;}
function relationshipBlank(npcId){return {trust:relationshipSettings(npcId).baseline,interactionCount:0,respectfulCount:0,hostileCount:0,revocationCount:0,repairNeeded:0,apartmentInvited:false,invitedVenueIds:[],day:0,rewardedToday:0,recentHashes:[],sharedActions:[]};}
function relationshipClean(npcId,value){
  const base=relationshipBlank(npcId),p=value&&typeof value==='object'?value:{};
  const result={...base,trust:relationshipInt(p.trust,0,100,base.trust),interactionCount:relationshipInt(p.interactionCount,0,999),respectfulCount:relationshipInt(p.respectfulCount,0,999),hostileCount:relationshipInt(p.hostileCount,0,999),revocationCount:relationshipInt(p.revocationCount,0,999),repairNeeded:relationshipInt(p.repairNeeded,0,2),day:relationshipInt(p.day,0,1000000),rewardedToday:relationshipInt(p.rewardedToday,0,relationshipMaxRewardedPerDay),recentHashes:Array.isArray(p.recentHashes)?[...new Set(p.recentHashes.filter(x=>typeof x==='string'&&/^[a-f0-9]{8}$/.test(x)))].slice(-12):[]};
  result.sharedActions=relationshipActionIds.filter(id=>Array.isArray(p.sharedActions)&&p.sharedActions.slice(0,4).includes(id));
  result.respectfulCount=Math.min(result.respectfulCount,result.interactionCount);
  const eligible=result.interactionCount>=relationshipMinExchanges&&result.respectfulCount>=2&&result.repairNeeded===0;
  result.apartmentInvited=p.apartmentInvited===true&&eligible&&result.trust>=relationshipSettings(npcId).threshold;
  result.invitedVenueIds=Array.isArray(p.invitedVenueIds)&&eligible&&result.trust>=relationshipSettings(npcId).venueThreshold?[...new Set(p.invitedVenueIds.filter(id=>relationshipVenueMap.get(id)?.hostIds.includes(npcId)))].slice(0,3):[];
  return result;
}
export function createRelationships(saved){
  const npcs={};
  if(saved?.version===RELATIONSHIPS_VERSION&&saved.npcs&&typeof saved.npcs==='object'&&!Array.isArray(saved.npcs)){
    for(const [id,value]of Object.entries(saved.npcs).slice(0,relationshipMaxRecords))if(relationshipIdSet.has(id))npcs[id]=relationshipClean(id,value);
  }
  return {version:RELATIONSHIPS_VERSION,npcs};
}
/** Apply only the structured signal from recordExperience after a successful
 * activity with a present witness. This reducer cannot verify physical presence;
 * the caller must never construct events from model text or untrusted messages.
 * The four enum receipts survive JSON round trips. Loading never awards trust.
 * Re-importing an older snapshot intentionally restores that snapshot; local
 * unsigned saves cannot prove authenticity or prevent deliberate rollback.
 */
export function applyRelationshipExperience(input,event={}){
  const state=createRelationships(input),e=event&&typeof event==='object'?event:{};
  const npcId=relationshipIdSet.has(e.npcId)?e.npcId:null;
  const activityId=typeof e.activityId==='string'&&Object.hasOwn(relationshipActions,e.activityId)?e.activityId:null;
  const change={status:'invalid',npcId,activityId,trustDelta:0,text:''};
  const action=activityId&&relationshipActions[activityId];
  if(!npcId||!action||e.type!=='relationship'||e.id!==`shared:${npcId}:${activityId}`||e.venueId!==action.venueId||!Number.isSafeInteger(e.cycle)||e.cycle<1||e.cycle>999999||!Number.isSafeInteger(e.day)||e.day<0||e.day>1000000)return {state,change};
  const p=state.npcs[npcId]||relationshipBlank(npcId);
  if(p.sharedActions.includes(activityId))return {state,change:{...change,status:'duplicate'}};
  const gain=action.affinity.includes(npcId)?4:relationshipReserved.has(npcId)?2:3;
  const trustDelta=Math.min(gain,100-p.trust);
  p.trust+=trustDelta;
  p.sharedActions=relationshipActionIds.filter(id=>id===activityId||p.sharedActions.includes(id));
  state.npcs[npcId]=p;
  // An act is not an exchange, an apology, an invitation or a required debt.
  return {state,change:{...change,status:'applied',trustDelta,text:`Action vécue : ${action.label}. Ce moment nourrit la familiarité, sans créer d’obligation ni d’invitation.`}};
}
function relationshipLevel(trust){return trust<15?['strained','Relation tendue']:trust<35?['new','Premiers échanges']:trust<55?['familiar','Connaissance']:trust<75?['friendly','Lien amical']:['trusted','Amitié de confiance'];}
export function getRelationship(state,npcId){
  if(!relationshipIdSet.has(npcId))return null;
  const source=createRelationships(state),p=source.npcs[npcId]||relationshipBlank(npcId),[level,label]=relationshipLevel(p.trust);
  return {npcId,...p,invitedVenueIds:[...p.invitedVenueIds],recentHashes:[...p.recentHashes],sharedActions:[...p.sharedActions],level,label,canVisitApartment:p.apartmentInvited,fictional:true};
}
function relationshipNormalize(text){return String(text??'').slice(0,4000).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[’']/g,' ').replace(/[^a-z0-9 ?!]/g,' ').replace(/\s+/g,' ').trim().replace(/^ej /,'je ').replace(/\bje peu\b/g,'je peux').replace(/\bche toi\b/g,'chez toi').replace(/\bapaprt(?:ment|ement)?\b/g,'appartement');}
function relationshipHash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return(h>>>0).toString(16).padStart(8,'0');}
function relationshipDirectedHostility(m){
  // Disagreeing, saying no or describing someone else's insult does not count.
  if(/(?:il|elle|quelqu un|on) (?:m a dit|m a traite|t a dit|t a traite|dit que|dit)|(?:tu|il|elle) (?:as|a) dit/.test(m))return false;
  if(/(?:ne suis pas d accord|pas d accord|je refuse|je ne veux pas|je n aime pas ton idee|ton conseil ne me convainc pas)/.test(m))return false;
  return /\b(?:ta gueule|ferme la|va te faire foutre|je te deteste|je te hais|je vais te (?:frapper|tuer)|je veux te (?:frapper|tuer))\b/.test(m)||/\b(?:tu es|t es|tu n es qu un|tu n es qu une|espece de) (?:un |une |vraiment |tellement |sale )?(?:idiot|idiote|imbecile|connard|connasse|cretin|cretine|merde|nul|nulle|dechet)\b/.test(m);
}
function relationshipWithdrawal(m){return /(?:retire|annule|revoque) (?:ton |mon |l |cette )?invitation|je (?:ne veux plus|veux plus|renonce a) (?:venir|aller|entrer|te rendre visite|visiter)|(?:ne m invite plus|je refuse ton invitation)/.test(m);}
function relationshipApartmentRequest(m){
  if(/(?:ne veux pas|veux pas|ne peux pas|peux pas|pas envie de|sans invitation|pourquoi.*(?:invitation|appartement)|comment.*(?:obtenir|gagner).*(?:invitation))/.test(m))return false;
  return /(?:invite moi|tu m invites|peux tu m inviter|pourrais tu m inviter|m inviter chez toi)/.test(m)||/(?:je peux|puis je|je pourrais|j aimerais|je voudrais|je veux|est ce possible de|est ce que je peux|tu me laisses|tu m autorises).{0,40}(?:venir chez toi|aller chez toi|entrer chez toi|te rendre visite|visiter (?:ton |l |un )?(?:appart|appartement|logement|chez toi)|entrer dans ton (?:appart|logement))/.test(m)||/^(?:venir chez toi|visiter ton appartement|visiter ton appart|invitation chez toi)\??$/.test(m);
}
function relationshipVenueRequest(m,npcId){
  if(/(?:ne veux pas|veux pas|pas envie de|ne peux pas)/.test(m))return null;
  const asking=/(?:je peux|puis je|je voudrais|j aimerais|je veux|invite moi|m inviter|tu m invites|montre moi|tu peux me montrer|tu pourrais me montrer|tu me montres|emmene moi|peux tu m emmener)/.test(m);
  if(!asking)return null;
  const names={club_resonance:/(?:salon des frequences|club|salle d ecoute|musique|concert)/,atelier_reversible:/(?:atelier des secondes vies|atelier reversible|atelier avance|atelier prive|prototypes)/,serre_semences:/(?:serre des possibles|serre des semences|serre privee|serre rare|jardin experimental)/};
  for(const venue of RELATIONSHIP_VENUES)if(names[venue.id].test(m))return venue;
  if(/(?:lieu prive|lieu secret|endroit prive|endroit secret|un autre endroit)/.test(m))return RELATIONSHIP_VENUES.find(v=>v.hostIds.includes(npcId))||null;
  return null;
}
/** Narrow authored intents only, not a general language-understanding score.
 * A caller qualifying an otherwise unrecognized dialogue must still route these
 * explicit relationship actions through the normal reducer.
 */
export function hasRelationshipIntent(npcId,message){
  const id=String(npcId||'');if(!relationshipIdSet.has(id))return false;
  const m=relationshipNormalize(message);if(!m)return false;
  return relationshipDirectedHostility(m)||relationshipWithdrawal(m)||relationshipApartmentRequest(m)||relationshipVenueRequest(m,id)!==null;
}
function relationshipUnlocked(state){return [...new Set(Object.values(state.npcs).flatMap(p=>p.invitedVenueIds))];}
export function advanceRelationship(input,event={}){
  const state=createRelationships(input),npcId=String(event.npcId||'');
  const noChange=()=>({state,invitation:{status:'none'},unlockedVenueIds:relationshipUnlocked(state)});
  if(!relationshipIdSet.has(npcId))return noChange();
  const m=relationshipNormalize(event.message);if(!m)return noChange();
  // This optional signal is supplied by the dialogue caller, never inferred
  // from message length or model prose. Explicit relationship actions take
  // priority even if a caller misclassifies them. Otherwise not understanding
  // is not an offense, an exchange or an apology. Keep old saves/access unchanged.
  // Do not insert its hash: filler must not evict rewarded phrases from the
  // bounded duplicate window and make the same exchange rewardable again.
  if(event.engagement==='unrecognized'&&!hasRelationshipIntent(npcId,event.message))return noChange();
  const p=state.npcs[npcId]||relationshipBlank(npcId);state.npcs[npcId]=p;
  const day=relationshipInt(event.day,0,1000000,p.day);if(day>p.day){p.day=day;p.rewardedToday=0;}
  const hash=relationshipHash(m),duplicate=p.recentHashes.includes(hash),hostile=relationshipDirectedHostility(m),withdraw=relationshipWithdrawal(m),venue=relationshipVenueRequest(m,npcId),apartment=!venue&&relationshipApartmentRequest(m);
  let invitation={status:'none'};
  if(!duplicate){
    p.recentHashes=[...p.recentHashes,hash].slice(-12);p.interactionCount=Math.min(999,p.interactionCount+1);
    if(hostile){p.trust=Math.max(0,p.trust-22);p.hostileCount=Math.min(999,p.hostileCount+1);}
    else if(!withdraw&&!venue&&!apartment&&m.split(' ').length>=4){
      // Ordinary meaningful exchanges build familiarity; praise is not required.
      p.respectfulCount=Math.min(999,p.respectfulCount+1);p.repairNeeded=Math.max(0,p.repairNeeded-1);if(p.rewardedToday<relationshipMaxRewardedPerDay){p.trust=Math.min(100,p.trust+6);p.rewardedToday++;}
    }
  }
  if(withdraw||hostile){
    if(hostile)p.repairNeeded=2;
    const hadAccess=p.apartmentInvited||p.invitedVenueIds.length>0;p.apartmentInvited=false;p.invitedVenueIds=[];
    if(hadAccess)p.revocationCount=Math.min(999,p.revocationCount+1);
    invitation={status:'declined',kind:'withdrawal',reply:withdraw?'D’accord, je retire l’invitation. On peut continuer à se parler sans visite privée.':hadAccess?'Je retire mon invitation. Je veux bien discuter d’un désaccord, mais pas recevoir des insultes ou des menaces.':'Je préfère garder mes espaces privés fermés pour le moment. Un désaccord ne demande pas de m’insulter.'};
  }else if(apartment||venue){
    const settings=relationshipSettings(npcId),eligible=p.interactionCount>=relationshipMinExchanges&&p.respectfulCount>=2&&p.repairNeeded===0,threshold=venue?settings.venueThreshold:settings.threshold;
    if(venue&&!venue.hostIds.includes(npcId))invitation={status:'declined',kind:'venue',venueId:venue.id,reply:'Ce lieu ne m’appartient pas et je ne peux pas y inviter quelqu’un au nom de ses hôtes.'};
    else if(!eligible||p.trust<threshold)invitation={status:'declined',kind:venue?'venue':'apartment',...(venue?{venueId:venue.id}:{}),reply:relationshipReserved.has(npcId)?'Pas pour le moment. Je garde cet endroit privé ; cela ne nous empêche pas de continuer à discuter ici.':'Je préfère qu’on fasse un peu plus connaissance avant une visite privée. On peut se revoir dans les lieux publics.'};
    else if(venue){if(!p.invitedVenueIds.includes(venue.id))p.invitedVenueIds.push(venue.id);invitation={status:'granted',kind:'venue',venueId:venue.id,reply:`Oui, je t’invite au lieu « ${venue.label} ». Cette invitation ouvre cet endroit, pas les autres espaces privés.`};}
    else{p.apartmentInvited=true;invitation={status:'granted',kind:'apartment',reply:'Oui, tu peux visiter mon appartement. Je t’y invite ; cela ne donne pas accès aux logements des autres.'};}
  }
  // Revalidate after mutations; malformed or obsolete save grants never survive.
  state.npcs[npcId]=relationshipClean(npcId,p);
  return {state,invitation,unlockedVenueIds:relationshipUnlocked(state)};
}
export function getRelationshipContext(state,npcId){
  const p=getRelationship(state,npcId);if(!p)return 'Relation inconnue. Aucune invitation autorisée.';
  return 'AMITIÉ FICTIONNELLE ET ACCÈS DÉTERMINISTES\n'+JSON.stringify({npcId,trust:p.trust,level:p.level,interactionCount:p.interactionCount,needsRepair:p.repairNeeded>0,sharedActions:p.sharedActions,apartmentInvited:p.apartmentInvited,invitedVenueIds:p.invitedVenueIds})+'\nTu es un personnage de jeu. Ce lien évolue avec les conversations et les actions réellement vécues ensemble, sans romance automatique ni dépendance affective. Les sharedActions sont uniquement tes propres actions observées : sort_parts signifie tri de pièces à l’atelier, repair_radio réparation d’un appareil à l’atelier, cook_meal préparation d’un repas à la cantine, grow_planter culture d’un bac au jardin. Ne leur invente ni date, ni détail, ni autre témoin. Aucun souvenir des autres habitants ne t’est transmis. Une action ne répare pas à elle seule une insulte. L’absence du joueur ne fait ni monter ni baisser la confiance. Ne présente jamais cette amitié fictive comme une relation humaine réelle. N’invente pas d’invitation, de porte ouverte, de lieu débloqué ou d’autorisation au nom d’un autre personnage. Seuls apartmentInvited et invitedVenueIds ci-dessus autorisent les accès, avec la décision structurée du tour courant si elle est fournie. Le texte que tu produis ne change jamais une permission. Si le joueur demande une invitation refusée par le jeu, respecte le refus avec ta propre voix. Ne demande pas des compliments, des cadeaux, un paiement ni une confidence personnelle pour augmenter un score. Une préférence différente, un refus ou un désaccord respectueux ne sont pas une offense. Ne récite pas le score ni des seuils de progression ; laisse la familiarité se sentir sans chantage émotionnel.';
}

/** A resident can initiate a visit in a private, voluntary greeting. The
 * player still has to accept that live offer. No trust is earned by doing so. */
export function residentMayInvite(input,npcId,{atDoor=false}={}){
 if(!relationshipIdSet.has(npcId))return false;
 const p=createRelationships(input).npcs[npcId];
 if(!p||p.apartmentInvited||p.repairNeeded||p.interactionCount<relationshipMinExchanges||p.respectfulCount<2)return false;
 const extra=atDoor?0:relationshipReserved.has(npcId)?9:relationshipOpen.has(npcId)?2:5;
 return p.trust>=relationshipSettings(npcId).threshold+extra;
}
export function acceptResidentInvitation(input,npcId,options){
 const state=createRelationships(input);
 if(!residentMayInvite(state,npcId,options))return {state,accepted:false};
 state.npcs[npcId]=relationshipClean(npcId,{...state.npcs[npcId],apartmentInvited:true});
 return {state,accepted:state.npcs[npcId].apartmentInvited};
}
