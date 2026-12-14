// Follow up on a decision actually spoken to the same resident in a completed
// exchange. This is conversational continuity, not an action or a new memory.
const MIN_AGE=12,MAX_AGE=1440,MAX_LOG=240;
const caseRows=[
 {
  id:'plateau-cantine',places:['cantine'],
  proposal:'C’était en le posant à gauche. On garde ce bord libre pour le service, sans dire que la table est réparée.',
  agreement:'Compris. Les tasses vont au milieu. On n’a pas besoin de déplacer toute la table.',
  lines:[
   'On s’était dit de garder les tasses au milieu. Si le centre est déjà plein, tu les poserais où ?',
   'Pas sur le bord gauche. Je préfère attendre qu’une place se libère plutôt que de partir avec tout le plateau.',
   'Et avec une tasse brûlante, on demande d’abord à la personne qui sert ?',
   'Oui. On lui fait signe au lieu de déplacer les affaires de quelqu’un.'
  ]
 },{
  id:'sources-archives',places:['archives','bibliotheque'],
  proposal:'On ne sait pas laquelle doit remplacer l’autre. Si on garde les deux et leurs sources, on évite de perdre le désaccord.',
  agreement:'Je ne les fusionne pas. Deux versions séparées, chacune avec sa source.',
  lines:[
   'Pour les deux versions qu’on voulait garder séparées : si quelqu’un lit juste la première, comment il saura qu’il y en a une autre ?',
   'Une note à côté des deux suffirait. Elle dirait qu’une autre version existe, sans choisir à la place du lecteur.',
   'Alors on suggère une note qui renvoie à l’autre source, sans toucher au texte ?',
   'Oui, et la note garde bien la différence entre les deux témoins.'
  ]
 },{
  id:'quai-releve',places:['gare'],
  proposal:'L’heure sur mon relevé est une observation, pas une heure de départ annoncée. Je ne peux pas la donner comme horaire.',
  agreement:'Alors je la garde à part et je ne m’en sers pas pour annoncer le prochain départ.',
  lines:[
   'On voulait séparer l’heure relevée de l’horaire annoncé. Si la borne est éteinte, qu’est-ce qu’on dit à la personne qui attend ?',
   'Que le départ n’est pas confirmé. Notre relevé ne dit pas quand la prochaine rame va passer.',
   'Je lui donne le relevé si elle me le demande, mais je précise d’où il vient ?',
   'Oui. Et tant qu’il n’y a pas d’annonce, on ne lui fait pas courir jusqu’au quai.'
  ]
 },{
  id:'deuxieme-tasse',places:['cafe'],
  proposal:'Garde la deuxième, je prends la chaise du bout.',
  agreement:'D’accord, je la laisse au bord du comptoir.',
  lines:[
   'Pour l’autre fois, quand tu m’as demandé de garder une tasse : si tu changes de place, je te la laisse quand même au comptoir ?',
   'Non, si je bouge je te fais signe. Je veux pas que quelqu’un pense qu’on lui réserve la place aussi.',
   'Parfait. Je garde la tasse seulement si tu me le demandes, et la chaise reste libre ?',
   'C’est ça. Pas besoin de commander quoi que ce soit maintenant.'
  ]
 }
];
// These receipts are written by the simulator only after the physical move
// succeeds. The follow-up discusses a future case, never an unrecorded outcome.
const moves=[
 {id:'cafe-side-table',place:'cafe',type:'move-table',lines:[
  'Quand on a déplacé la table d’appoint, t’as vérifié le passage. Si la salle est pleine la prochaine fois, on fait quoi ?',
  'On la laisse en place. Si les gens ont besoin de place, je peux d’abord leur proposer le bout du comptoir.',
  'Même si on a déjà trouvé une bonne place pour la table ?',
  'Oui. Avoir une destination, c’est pas la même chose qu’avoir le chemin libre.'
 ]},
 {id:'cantine-tray',place:'cantine',type:'move-prop',lines:[
  'Le plateau orange qu’on a décalé : si le bord est plein au prochain service, tu le poserais où ?',
  'Je demanderais à la personne qui sert de nous montrer un coin libre. Je toucherais pas aux assiettes déjà placées.',
  'Donc on lui demande avant de réorganiser le milieu ?',
  'Oui. C’est elle qui sait quels bols vont sortir en premier.'
 ]},
 {id:'cafe-tray',place:'cafe',type:'move-prop',lines:[
  'Pour le plateau bleu qu’on a décalé : si quelqu’un y laisse sa tasse, on lui demande avant de le bouger ?',
  'Oui. Si personne répond, je laisse la tasse tranquille et je libère un autre coin.',
  'Bon. Je préfère ça plutôt que de perdre la tasse de quelqu’un en faisant de la place.',
  'Pareil. Et si le comptoir est plein, on attend deux minutes.'
 ]}
];
const byMove=new Map(moves.map(c=>[c.id,c]));
const byOpening=new Map([...caseRows,...moves].map(c=>[c.lines[0],c.id]));
const byAgreement=new Map(caseRows.map(c=>[c.agreement,c]));
const pairKey=(a,b)=>[a,b].sort().join(':');
const ready=n=>n?.id&&n.plan?.kind&&!['work','errand','rest','hygiene','sleep'].includes(n.plan.kind)&&
 !n.walking&&!n.held&&!n.busy&&!n.route?.length&&!(n.trafficWait>.3)&&!(n.detourCooldown>0)&&n.canTalk!==false&&
 !(n.energy<24)&&!(n.hunger>78)&&!(n.toilet>75);
const isMinute=t=>Number.isInteger(t)&&t>=0&&t<=1e8;
function spokenPair(row){
 if(!Array.isArray(row?.people)||row.people.length!==2||row.people[0]===row.people[1]||
  row.people.some(id=>typeof id!=='string'||!id)||!isMinute(row.minute)||row.group||!Array.isArray(row.lines))return null;
 return pairKey(...row.people);
}
/** Receipt for this particular authorized exchange, not a generic action log. */
export function verifiedSharedMove(move,event,{place,minute,lines}={}){
 const c=byMove.get(move?.propId);
 if(!c||!isMinute(minute)||event?.type!==c.type||event.propId!==c.id||
  place!==c.place||event.venueId!==place||event.npcId!==move.actorId||event.minute!==minute||
  lines?.length!==2||lines[1]?.speakerId!==move.actorId||lines[1]?.listenerId!==lines[0]?.speakerId||
  lines[0]?.listenerId!==move.actorId||lines[0]?.speakerId===move.actorId||!lines[0]?.speakerId)return null;
 return {kind:'shared-move',prop:c.id,actor:move.actorId,at:minute};
}
export function validSharedMove(row){
 const receipt=row?.decision,c=byMove.get(receipt?.prop);
 return !!(receipt&&Object.keys(receipt).sort().join(',')==='actor,at,kind,prop'&&receipt.kind==='shared-move'&&
  c?.place===row.place&&spokenPair(row)&&!row.story&&!row.beat&&!row.resume&&
  ['active','complete','interrupted','deferred'].includes(row.outcome)&&
  isMinute(receipt.at)&&receipt.at>=row.minute&&receipt.at-row.minute<=32&&row.people.includes(receipt.actor)&&
  row.lines.length===3&&row.lines[1]?.[0]===receipt.actor&&row.lines[0]?.[0]===row.lines[2]?.[0]&&
  row.lines[0][0]!==receipt.actor&&row.lines.every(l=>Array.isArray(l)&&row.people.includes(l[0])&&typeof l[1]==='string'&&l[1].trim()));
}
/** Build once per scan (or cache by archive revision). Uses no freeform memory
 * matching: use a verified structural receipt, or both legacy spoken turns.
 * A one-sided or interrupted decision does not count, regardless of wording. */
export function buildRelationContinuity(log=[],minute){
 const recent=new Map(),used=new Set();
 if(!Array.isArray(log)||!Number.isFinite(minute))return ()=>null;
 for(const row of log.slice(-MAX_LOG)){
  const pair=spokenPair(row);
  if(!pair||row.privateAside||row.minute>minute||minute-row.minute>MAX_AGE)continue;
  // If even the opening of this follow-up was already spoken, do not pitch it
  // again. The existing conversation resume path can handle its own suffix.
  for(const [speaker,line] of row.lines.filter(l=>Array.isArray(l)&&row.people.includes(l[0]))){
   const id=byOpening.get(line);
   if(id)used.add(pair+':'+id);
  }
  if(row.outcome==='complete'&&validSharedMove(row)&&row.decision.at<=minute){
   const {prop,actor,at}=row.decision,c=byMove.get(prop);
   if(!recent.has(pair))recent.set(pair,new Map());
   const known=recent.get(pair);
   if(!known.has(prop)||at>=known.get(prop).at)
    known.set(prop,{c,responder:actor,at,place:row.place});
  }
  if(row.outcome!=='complete'||row.story||row.beat||row.lines.length<4||
   row.lines.some((l,i)=>!Array.isArray(l)||!row.people.includes(l[0])||typeof l[1]!=='string'||i>0&&l[0]===row.lines[i-1][0]))continue;
  for(let i=1;i<row.lines.length;i++){
   const [responder,reply]=row.lines[i],c=byAgreement.get(reply);
   if(!c||!c.places.includes(row.place))continue;
   const opening=row.lines[i-1];
   if(opening[1]!==c.proposal||opening[0]===responder)continue;
   if(!recent.has(pair))recent.set(pair,new Map());
   const known=recent.get(pair),old=known.get(c.id);
   if(!old||row.minute>=old.at)known.set(c.id,{c,responder,at:row.minute,place:row.place});
  }
 }
 return (a,b,{place}={})=>{
  if(!ready(a)||!ready(b)||a.id===b.id)return null;
  const pair=pairKey(a.id,b.id),choices=recent.get(pair);
  if(!choices)return null;
  const match=[...choices.values()].filter(x=>x.place===place&&minute-x.at>=MIN_AGE&&!used.has(pair+':'+x.c.id))
   .sort((x,y)=>y.at-x.at||x.c.id.localeCompare(y.c.id))[0];
  if(!match)return null;
  // Last time one resident answered; let that person ask the first question now.
  const first=match.responder,second=a.id===first?b.id:a.id;
  return {moment:'followup:'+pair+':'+match.c.id,topic:match.c.lines[0],delta:1,
   lines:match.c.lines.map((text,i)=>({speakerId:i%2?second:first,listenerId:i%2?first:second,text}))};
 };
}

// Only domain scenes supply these tags; arbitrary model output cannot create
// an obligation, turn a proposal into an action, or expose private talk.
const livingKinds=new Set(['project','friction','meal','advice']);
const MAX_LIVING_AGE=3*1440;
export function validLivingThread(row){
 const t=row?.thread;
 if(!t||!livingKinds.has(t.kind)||!row.people?.includes(t.actor)||row.people.length!==2||row.group||row.story||row.privateAside||
  !['active','complete','disagreement','deferred','interrupted'].includes(row.outcome)||
  typeof t.title!=='string'||!t.title.trim()||t.title.length>82||/[<>\r\n]/.test(t.title))return false;
 return Object.keys(t).sort().join(',')==='actor,kind,title'||
  Object.keys(t).sort().join(',')==='actor,kind,source,title'&&isMinute(t.source)&&t.source<row.minute;
}
const threadKey=(pair,t,at)=>[pair,t.kind,t.actor,t.source??at].join(':');
export function livingThreadIndex(log,minute){
 const seen=new Map(),done=new Set();
 for(const r of (log||[]).slice(-650)){
  const k=spokenPair(r);
  if(!k||!validLivingThread(r)||r.minute>minute||minute-r.minute>MAX_LIVING_AGE||r.lines.length<2)continue;
  const t=r.thread,id=threadKey(k,t,r.minute);
  if(t.source!==undefined){if(r.outcome==='complete'||r.outcome==='deferred')done.add(id);continue;}
  if(!['complete','disagreement'].includes(r.outcome))continue;
  seen.set(id,{...t,pair:k,people:r.people.slice(),minute:r.minute});
 }
 const rows=[...seen].filter(([k])=>!done.has(k)).map(([,r])=>r).sort((a,b)=>b.minute-a.minute);
 return {
  pending:rows.filter(r=>minute-r.minute>=12),
  scene(a,b,{place}={}){
   if(!ready(a)||!ready(b)||a.id===b.id)return null;
   const pair=pairKey(a.id,b.id);
   const t=rows.find(row=>row.pair===pair&&minute-row.minute>=12&&minute-row.minute<=MAX_LIVING_AGE);
   if(!t)return null;
   const initiator=t.kind==='friction'?t.actor:(t.actor===a.id?b.id:a.id),other=initiator===a.id?b.id:a.id;
   const lines=t.kind==='friction'?['J’ai repensé à notre désaccord sur '+t.title+'. Tu veux qu’on reprenne calmement ?',
    'On peut en parler, oui. Mais je n’ai pas changé d’avis juste parce qu’on se revoit.']:
    t.kind==='meal'?['L’autre fois, on parlait de '+t.title+'. Tu y retournerais ?','On verra la prochaine fois. Ça dépend de ce que j’aurai envie de manger.']:
    ['Je repensais à ce que tu voulais faire : '+t.title+'. Tu en es où ?',
     'On peut reprendre par le premier essai. Je préfère te parler du résultat quand je pourrai te le montrer.'];
   return {documented:true,continuity:true,delta:0,moment:'suite:'+threadKey(pair,t,t.minute),
    topic:'Suite : '+t.title,thread:{kind:t.kind,actor:t.actor,title:t.title,source:t.minute},
    lines:lines.map((text,i)=>({speakerId:i?other:initiator,listenerId:i?initiator:other,text}))};
  }
 };
}
