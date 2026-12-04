// Social effects are local rules, not side effects inferred from an AI reply.
// A resident can decline; approved work still needs real time at a real place.
const specs=Object.freeze({
 game:{name:'Feux de passage',idea:'créer un jeu vidéo',place:'fabrique',skills:['theo','enzo'],steps:[3,5,4],actions:['Écrit les règles de son jeu de mémoire.','Programme et assemble un prototype jouable.','Teste le jeu complet et publie sa version jouable.']},
 repair:{name:'Guide des petites réparations',idea:'créer un guide de réparation',place:'fabrique',skills:['kael','maya','kian','malik','enzo'],steps:[4,5,4],actions:['Choisit trois pannes courantes à documenter.','Écrit un diagnostic et le vérifie à l’établi.','Publie le guide de réparation.']},
 seeds:{name:'Carnet des pousses',idea:'créer un carnet de jardinage',place:'jardin',skills:['iris','nami','finn','hana'],steps:[4,5,3],actions:['Repère les pousses qu’il veut observer.','Vérifie les conditions qui aident les semis à reprendre.','Publie le carnet de jardinage.']}
});
const tones={support:{v:16,t:6},hurt:{v:-21,t:-8},repair:{v:8,t:3},reassure:{v:12,t:4}};
const replies={
 support:['Ça me fait du bien que tu me dises ça.','Merci. Je vais garder ça en tête.','Ah. J’en avais besoin sans trop vouloir l’admettre.'],
 hurt:['Aïe. Tu aurais pu me dire ça autrement.','Je ne suis pas d’accord, mais ça m’a quand même touché.','Je vais prendre un peu de recul, là.'],
 repair:['J’apprécie que tu me le dises. On se reparlera.','D’accord. Laisse-moi juste un peu de temps.','Merci de revenir me voir pour ça.'],
 reassure:['Je respire un peu mieux, là. Merci.','C’est moins lourd dit comme ça.','OK. Je vais y aller un morceau à la fois.']
};
const reason={
 skill:'Ce projet ne correspond pas aux compétences ou aux moyens de cette personne pour l’instant.',
 conflict:'Cette personne a déjà choisi un autre projet et ne l’échangera pas.',
 trust:'Cette personne préfère ne pas s’engager après vos derniers échanges.',
 impossible:'Ce projet n’est pas réalisable avec les lieux et les outils disponibles en ville.',
 duplicate:'Ce projet est déjà dans sa fiche.'
};
const notes={
 support:'Ton encouragement a remonté le moral et renforcé ton influence.',
 hurt:'Ta remarque a blessé cette personne et diminué ton influence.',
 repair:'Tes excuses ont calmé la tension sans tout effacer.',
 reassure:'Ton soutien a apaisé cette personne et renforcé ton influence.'
};
const verbs=/\b(?:creer|faire|programmer|creais|faisais|codais|coder|developper|lancer|monter|ouvrir|construire|fabriquer|inventer|organiser)\b/;
const knownSpec=x=>typeof x==='string'&&Object.hasOwn(specs,x);
const knownTone=x=>typeof x==='string'&&Object.hasOwn(tones,x);
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const keys=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===k;
export function readInfluenceIntent(raw){
 if(typeof raw!=='string'||raw.length>700)return null;
 const s=raw.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[’']/g,' ').trim();
 if(/\b(?:ne|n)\b.{0,55}\bpas\b|\b(?:ne|n)\b.{0,40}\bjamais\b/.test(s)&&!/\bne lache pas\b|\bt en fais pas\b/.test(s))return null;
 // Don't treat quoted speech, questions about someone's history, or commands to the director as consent.
 if(/[«»"]/.test(s))return null;
 if(/^(?:(?:hey|salut|allo)[,! ]+)?(?:je crois en toi|tu peux y arriver|je suis fier(?:e)? de toi|je t encourage|ne lache pas|bravo)\b/.test(s))return {tone:'support'};
 if(/^(?:je suis desolee?|excuse-moi|pardon)\b/.test(s))return {tone:'repair'};
 if(/^(?:je te soutiens|prends ton temps|t en fais pas|tu peux compter sur moi)\b/.test(s))return {tone:'reassure'};
 if(/^(?:tu es|t es|tu n es qu un(?:e)?|ton idee est|ton projet est)\b.{0,25}\b(?:nul(?:le)?|ridicule|pathetique|idiot(?:e)?)\b/.test(s))return {tone:'hurt'};
 const proposal=/^(?:(?:hey|salut|allo)[,! ]+)?(?:tu pourrais|voudrais-tu|aimerais-tu|peux-tu|ca te dirait|je te propose|j aimerais que tu|et si tu)\b/;
 if(!proposal.test(s)||!verbs.test(s))return null;
 if(/\b(?:jeu video|mini-jeu|prototype de jeu)\b/.test(s))return {project:'game'};
 if(/\b(?:guide de reparation|guide des petites reparations)\b/.test(s))return {project:'repair'};
 if(/\b(?:carnet de jardinage|carnet des pousses)\b/.test(s))return {project:'seeds'};
 return {project:'unsupported'};
}
export function validateCityInfluence(s,known){
 if(!keys(s,'events,people,version')||s.version!==1||!Array.isArray(s.people)||s.people.length>100||!Array.isArray(s.events)||s.events.length>300)return false;
 if(new Set(s.people.map(p=>p?.id)).size!==s.people.length)return false;
 if(!s.people.every(p=>keys(p,'at,id,influence,mood,project')&&known(p.id)&&int(p.at,0,1e8)&&int(p.influence,-35,45)&&int(p.mood,-60,60)&&
  (p.project===null||keys(p.project,'done,effort,key,stage')&&knownSpec(p.project.key)&&specs[p.project.key].skills.includes(p.id)&&int(p.project.stage,0,3)&&
   (p.project.stage===3?p.project.effort===0&&int(p.project.done,0,1e8):p.project.done===null&&int(p.project.effort,0,specs[p.project.key].steps[p.project.stage]-1)))))return false;
 const people=new Set(s.people.map(p=>p.id));
 return s.events.every(e=>keys(e,'kind,minute,npc,value')&&people.has(e.npc)&&int(e.minute,0,1e8)&&(
  e.kind==='emotion'&&knownTone(e.value)||e.kind==='approved'&&knownSpec(e.value)&&specs[e.value].skills.includes(e.npc)||
  e.kind==='declined'&&typeof e.value==='string'&&Object.hasOwn(reason,e.value)||
  e.kind==='work'&&typeof e.value==='string'&&knownSpec(e.value.split(':')[0])&&/^(game|repair|seeds):[0-2]$/.test(e.value)&&specs[e.value.split(':')[0]].skills.includes(e.npc)));
}
export function createCityInfluence({residents=[],saved,onAction}={}){
 const cast=new Map(residents.map(p=>[p.id,p])),restore=validateCityInfluence(saved,id=>cast.has(id))?saved:null;
 const data=new Map((restore?.people||[]).map(p=>[p.id,{...p,project:p.project?{...p.project}:null}]));
 const log=(restore?.events||[]).map(e=>({...e}));
 let revision=0,last=null;
 const fresh=id=>({id,at:0,influence:0,mood:0,project:null});
 const activeMood=(p,m)=>Math.sign(p.mood)*Math.max(0,Math.abs(p.mood)-Math.floor(Math.max(0,m-p.at)/12));
 function viewEvent(e){
  const [key,step]=e.value.split(':');
  return {...e,actor:e.npc,action:e.kind==='work'?'project_work':'player_influence',label:({emotion:'Ton influence',approved:'Projet accepté',declined:'Projet refusé',work:'Action accomplie'})[e.kind],
   note:e.kind==='emotion'?notes[e.value]:e.kind==='approved'?specs[key].name+' · la personne veut essayer et possède les compétences nécessaires.':e.kind==='declined'?reason[e.value]:specs[key].actions[Number(step)]};
 }
 function record(id,kind,value,minute){
  log.push({npc:id,kind,value,minute});if(log.length>300)log.shift();revision++;
  const event=viewEvent(log.at(-1));if(kind==='work')onAction?.(event);
  return event;
 }
 function interact(id,txt,minute,{paused=false,trust=0}={}){
  const n=cast.get(id),i=readInfluenceIntent(txt);if(!n||!i||!Number.isFinite(minute)||minute<0||minute>1e8)return null;
  if(paused)return {text:'Laisse-moi un instant. Reviens sur ça quand la ville reprend.',changed:false};
  minute=Math.floor(minute);
  const latest=i.tone&&log.findLast(e=>e.npc===id&&e.kind==='emotion'&&e.value===i.tone);
  const p=data.get(id)||fresh(id);
  if(i.tone){
   if(latest&&minute-latest.minute<45)return {text:'Je t’ai entendu. Donne-moi un peu de temps.',changed:false};
   if(i.tone==='repair'&&activeMood(p,minute)>=0)return {text:'C’est correct. On repart de là.',changed:false};
   const profile=tones[i.tone],factor=((n.name||id).codePointAt(0)%3+9)/10;
   p.mood=clamp(activeMood(p,minute)+Math.round(profile.v*factor),-60,60);
   p.influence=clamp(p.influence+profile.t,-35,45);p.at=minute;
   data.set(id,p);record(id,'emotion',i.tone,minute);
   const lines=replies[i.tone];return {text:lines[((n.name||id).codePointAt(0)+Math.floor(minute/45))%lines.length],changed:true};
  }
  const s=specs[i.project];
  const verdict=!s?'impossible':p.project?.key===i.project?'duplicate':p.project?'conflict':
   !s.skills.includes(id)?'skill':p.influence+Math.max(0,trust)/5<=-7?'trust':null;
  data.set(id,p);
  if(verdict){
   if(!log.some(e=>e.npc===id&&e.kind==='declined'&&e.value===verdict&&minute-e.minute<10))record(id,'declined',verdict,minute);
   return {text:({impossible:'Je ne vois pas comment faire ça ici avec ce qu’on a.',duplicate:'C’est déjà dans mon carnet. Je ne vais pas repartir de zéro.',conflict:p.project?.stage===3?'Je préfère continuer à montrer ce que j’ai déjà créé.':'Ça peut attendre. Je veux d’abord finir ce que j’ai commencé.',skill:'Je ne saurais pas par quel bout commencer. Ça prend quelqu’un qui connaît déjà ça.',trust:'Pas aujourd’hui. J’ai besoin de digérer notre dernière conversation.'})[verdict],changed:false};
  }
  p.project={key:i.project,stage:0,effort:0,done:null};
  record(id,'approved',i.project,minute);
  return {text:i.project==='game'?'Ça me tente. Je vais essayer une première version à la Fabrique. Si elle tient debout, tu pourras y jouer.':i.project==='repair'?'Bonne idée. Je vais vérifier mes notes à l’établi avant de les partager.':'Oui. Je vais prendre des notes quand je serai de retour au jardin.',changed:true};
 }
 // Readiness is supplied by the verified goal book, never by NPC dialogue.
 // This queues the same authored game that the existing Fabrique terminal
 // can open; production itself still needs the ordinary Fabrique work shift.
 function startAutonomousGame(id,{minute,ready=false,paused=false}={}){
  const n=cast.get(id);
  if(ready!==true||paused||!n||!specs.game.skills.includes(n.id)||!Number.isFinite(minute)||minute<0||minute>1e8)return false;
  const tick=Math.floor(minute),p=data.get(id)||fresh(id);
  if(p.project||activeMood(p,tick)<-30)return false;
  p.project={key:'game',stage:0,effort:0,done:null};
  data.set(id,p);
  record(id,'approved','game',tick);
  return true;
 }
 function gamePublication(id){
  const a=data.get(id)?.project;
  if(a?.key!=='game'||a.stage!==3||!int(a.done,0,1e8))return null;
  return {actor:id,minute:a.done,place:specs.game.place,title:specs.game.name,key:'game'};
 }
 function advance({minute,locate,paused=false}={}){
  if(paused||!Number.isFinite(minute)||typeof locate!=='function'){last=null;return;}
  const tick=Math.floor(minute);if(tick===last)return;
  const dt=last===null?0:tick-last;last=tick;if(dt!==1)return;
  for(const p of data.values()){
   const a=p.project,n=cast.get(p.id);
   if(!a||a.stage===3||!n||n.held||n.sleeping||n.busy||n.walking||n.route?.length||n.energy<25||n.hunger>85)continue;
   const s=specs[a.key];
   const mood=activeMood(p,tick);
   if(n.plan?.place!==s.place||n.plan?.kind!=='work'||mood< -30||mood<=-14&&tick%2===0)continue;
   const l=locate(n);
   if(l?.type==='venue'&&l.venueId!==s.place||l?.type==='apartment')continue;
   if(l?.type!=='venue'&&(s.place!=='jardin'||!Number.isFinite(n.x)||!Number.isFinite(n.z)||Math.hypot(n.x-5.8,n.z+17)>17))continue;
   a.effort++;revision++;
   if(a.effort>=s.steps[a.stage]){
    const index=a.stage;a.stage++;a.effort=0;if(a.stage===3)a.done=tick;
    record(p.id,'work',a.key+':'+index,tick);
   }
  }
 }
 function report(id,minute=0){
  const p=data.get(id);if(!p)return null;
  const m=activeMood(p,minute),a=p.project;
  const possible=Object.entries(specs).filter(([,s])=>s.skills.includes(id)).map(([key,s])=>({key,idea:s.idea}));
  return {mood:m,label:m>=26?'enthousiaste':m>=10?'de meilleure humeur':m<=-27?'très contrarié':m<=-10?'peiné':'stable',influence:p.influence,possible,
   project:a?{...a,name:specs[a.key].name,place:specs[a.key].place,next:specs[a.key].actions[a.stage]||null,needed:specs[a.key].steps[a.stage]||0}:null};
 }
 return Object.freeze({advance,interact,startAutonomousGame,gamePublication,report,get revision(){return revision;},journal:()=>log.slice().reverse().map(viewEvent),
  snapshot:()=>({version:1,people:[...data.values()].map(p=>({...p,project:p.project?{...p.project}:null})),events:log.map(e=>({...e}))})});
}
export const signalSequence=author=>{
 const seed=[...(author||'theo')].reduce((n,c)=>Math.imul(n,31)+c.codePointAt(0)|0,9);
 return [[0,1,2],[0,1,2,1],[1,0,2,1,0]].map((row,k)=>row.map((v,i)=>(v+((seed>>>((i+3*k)%16))%3))%3));
};

// Cindy has gauges derived from observed exchanges, not from a generated NPC reply.
export function playerRelationMeters(relation,effect,{collaborated=0,trade=0}={}){
 const r=relation||{},i=effect?.influence||0,m=effect?.mood||0,e=r.interactionCount||0;
 const bound=n=>Number.isFinite(n)?clamp(Math.round(n),0,100):0;
 return [
  ['Connaissance',bound(e*7+(r.respectfulCount||0)*2)],
  ['Collaboration',bound((r.sharedActions?.length||0)*14+collaborated*15+trade*4)],
  ['Amitié',bound(e||i?(r.trust||0)+i/2:0)],
  ['Amour',null],
  ['Rivalité',bound(Math.max(0,-i)*2)],
  ['Hostilité',bound((r.hostileCount||0)*13+(r.repairNeeded||0)*8+Math.max(0,-m)/2)]
 ];
}
