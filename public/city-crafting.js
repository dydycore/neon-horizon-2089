// Finite components are bought with real simulation credits before making
// anything. The renderer is not a source of stock, work or ownership.
export const CRAFT_PARTS=Object.freeze({
 board:{label:'carte de calcul',cost:9},cell:{label:'cellule basse tension',cost:5},screen:{label:'écran photonique',cost:8},
 diode:{label:'diode diffuse',cost:4},housing:{label:'boîtier réutilisable',cost:5}
});
const blueprints={
 ordi_aurora:{label:'Ordinateur Aurora',parts:['board','cell','screen'],makers:['theo','kael'],effort:12},
 lampe_assemblee:{label:'Lampe assemblée',parts:['diode','cell','housing'],makers:['kael','maya','malik'],effort:9}
};
const known=id=>typeof id==='string'&&Object.hasOwn(blueprints,id);
const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const keys=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===k;
const max=1e8;
const reasons={skill:'Ce PNJ ne sait pas assembler cet objet.',trust:'Ce PNJ ne souhaite pas s’engager après vos derniers échanges.',busy:'Un montage est déjà inscrit dans sa fiche.',cash:'Achat reporté : il faut garder une réserve pour vivre.',stock:'Achat reporté : le stock de composants est épuisé.',clerk:'Achat reporté : aucun autre membre de l’équipe ne peut servir au comptoir.',close:'Achat reporté : le comptoir est fermé.'};
const events=new Set(['approved','redirect','declined','part','work','done','gift','sale']);
export function validCrafting(s,person){
 return keys(s,'events,projects,version')&&s.version===1&&Array.isArray(s.projects)&&s.projects.length<=50&&
 new Set(s.projects.map(p=>p?.npc)).size===s.projects.length&&s.projects.every(p=>
  keys(p,'gifted,key,npc,parts,request,work')&&known(p.key)&&person(p.npc)&&blueprints[p.key].makers.includes(p.npc)&&
  typeof p.request==='boolean'&&typeof p.gifted==='boolean'&&Array.isArray(p.parts)&&p.parts.length<=3&&
  p.parts.every((part,i)=>part===blueprints[p.key].parts[i])&&int(p.work,0,blueprints[p.key].effort)&&
  (p.work===blueprints[p.key].effort?p.parts.length===0:!p.work||p.parts.length===3)&&(!p.gifted||p.work===blueprints[p.key].effort))&&
 Array.isArray(s.events)&&s.events.length<=180&&s.events.every(e=>keys(e,'kind,minute,npc,value')&&person(e.npc)&&
 int(e.minute,0,max)&&events.has(e.kind)&&typeof e.value==='string'&&(
 e.kind==='declined'?Object.hasOwn(reasons,e.value):e.kind==='part'?Object.hasOwn(CRAFT_PARTS,e.value):known(e.value)));
}
export function craftingIntent(raw){
 if(typeof raw!=='string'||raw.length>700||/["«»]/.test(raw))return null;
 const s=raw.normalize('NFD').replace(/\p{M}/gu,'').replace(/[’']/g,' ').toLowerCase().trim();
 if(/\b(?:ne|n)\b.{0,40}\bpas\b/.test(s))return null;
 if(!/^(?:(?:hey|salut|allo)[,! ]+)?(?:tu pourrais|voudrais-tu|aimerais-tu|peux-tu|tu peux|ca te dirait|je te propose|j aimerais que tu|et si tu|construis-moi|fabrique-moi|assemble-moi)\b/.test(s)||
  !/\b(?:construire|fabriquer|assembler|monter|faire|creer|construis|fabrique|assemble|fabriquais|construisais|assemblais|faisais|creais)\b/.test(s))return null;
 if(/\b(?:ordinateur|ordi|terminal portable)\b/.test(s)&&!/\b(?:resume|description|expliquer|schema|dessin|liste)\b/.test(s))return 'ordi_aurora';
 if(/\b(?:lampe|luminaire)\b/.test(s))return 'lampe_assemblee';
 return null;
}
export function createCityCrafting({residents=[],saved,buyPart,onAction}={}){
 const cast=new Map(residents.map(n=>[n.id,n])),restore=validCrafting(saved,id=>cast.has(id))?saved:null;
 const projects=new Map((restore?.projects||[]).map(p=>[p.npc,{...p,parts:[...p.parts]}]));
 const log=(restore?.events||[]).map(e=>({...e}));
 const arrivals=new Map();let last=null,revision=0;
 function toEvent(e){
  return {...e,actor:e.npc,action:'fabrication',label:({approved:'Montage accepté',redirect:'Projet réorienté',declined:'Achat ou projet refusé',part:'Pièce emportée',work:'Montage commencé',done:'Objet assemblé',gift:'Objet donné',sale:'Projet remis après la vente'})[e.kind],note:
   e.kind==='declined'?reasons[e.value]:e.kind==='part'?'Emporte sa '+CRAFT_PARTS[e.value].label+' à la sortie du magasin.':
   e.kind==='redirect'?'Change de projet avant d’acheter des pièces. Nouvel objectif : '+blueprints[e.value].label+'.':
   e.kind==='approved'?'Prévoit de monter cet objet : '+blueprints[e.value].label+'.':
   e.kind==='work'?'Commence à assembler : '+blueprints[e.value].label+'.':
   e.kind==='done'?'A monté et testé son objet : '+blueprints[e.value].label+'.':
   (e.kind==='sale'?'Vend à Cindy ':'Remet à Cindy ')+blueprints[e.value].label+'.'};
 }
 function append(npc,kind,value,minute){
  if(kind==='declined'&&log.some(e=>e.npc===npc&&e.kind===kind&&e.value===value&&minute-e.minute<45))return;
  log.push({npc,kind,value,minute});if(log.length>180)log.shift();
  revision++;if(['part','work','done','gift'].includes(kind))onAction?.(toEvent(log.at(-1)));
 }
 function interact(id,txt,minute,{paused=false,influence=0,trust=0}={}){
  const key=craftingIntent(txt);if(!key||!cast.has(id))return null;
  if(paused)return {text:'On en reparle quand la ville reprend.'};
  minute=Math.floor(minute);const b=blueprints[key],old=projects.get(id);
  if(old?.key===key)return {text:old.gifted?'Je te l’ai déjà remis.':old.work===b.effort?'J’ai fini de le monter. On peut en parler.':'J’ai déjà commencé à m’en occuper.'};
  const participant=cast.get(id);
  const readyToSwitch=!!old&&!old.request&&!old.parts.length&&!old.work&&b.makers.includes(id)&&trust>=58&&influence>=8&&participant.energy>=28;
  if(readyToSwitch){
   projects.set(id,{npc:id,key,parts:[],work:0,request:true,gifted:false});
   append(id,'redirect',key,minute);
   return {text:'Je change de priorité. Je n’avais pas encore acheté les pièces, alors je vais mettre mon énergie sur '+b.label+' plutôt que de lancer deux montages.'};
  }
  const issue=old?'busy':!b.makers.includes(id)?'skill':influence+Math.max(0,trust)/5<=-7?'trust':null;
  if(issue){
   append(id,'declined',issue,minute);
   return {text:issue==='skill'?'Je ne maîtrise pas ce genre de montage. Demande plutôt à quelqu’un qui travaille à la Fabrique.':issue==='busy'?'Je préfère garder le montage sur lequel je travaille déjà.':'Je ne suis pas à l’aise de faire ça pour toi pour le moment.'};
  }
  projects.set(id,{npc:id,key,parts:[],work:0,request:true,gifted:false});
  append(id,'approved',key,minute);
  return {text:'Je veux bien essayer. Il me faut '+b.parts.map(p=>CRAFT_PARTS[p].label).join(', ')+'. Je passerai au comptoir quand j’aurai de quoi payer sans toucher à ma réserve.'};
 }
 function route(n,base,minute){
  const p=projects.get(n.id);if(!p||p.work===blueprints[p.key].effort||p.parts.length>=3||base.kind!=='errand'||n.hunger>60||n.energy<30)return null;
  const part=blueprints[p.key].parts[p.parts.length];
  // Don't push out meals, essential rest, a scheduled lesson or a rendezvous.
  if(n.credits<CRAFT_PARTS[part].cost+12)return null;
  return {...base,key:base.key+'|craft-shop',place:'electronique',label:'Cherche des pièces pour son projet',directorTag:'visit',serviceInterior:true,outdoor:false};
 }
 function startAutonomous(id,key,minute){
  const n=cast.get(id),b=blueprints[key];
  if(!n||!b?.makers.includes(id)||projects.has(id)||!Number.isFinite(minute)||minute<0||minute>max||
   n.credits<CRAFT_PARTS[b.parts[0]].cost+12||n.held||n.sleeping||n.busy)return false;
  projects.set(id,{npc:id,key,parts:[],work:0,request:false,gifted:false});
  append(id,'approved',key,Math.floor(minute));return true;
 }
 function advance({minute,locate,paused=false}={}){
  if(paused||!Number.isFinite(minute)||typeof locate!=='function'){last=null;arrivals.clear();return;}
  const t=Math.floor(minute);if(t===last)return;
  const step=last!==null&&t-last===1;last=t;if(!step){arrivals.clear();return;}
  // Autonomous ambition: once Maya has spare credits and an errand, a real
  // project can start without Cindy assigning it. This doesn't reserve a shop.
  if(t>=1440&&t%17===0){
   const maya=cast.get('maya'),theo=cast.get('theo');
   if(maya?.plan?.kind==='errand'&&maya.credits>=33)startAutonomous('maya','lampe_assemblee',t);
   if(theo?.plan?.kind==='work'&&theo.plan.place==='fabrique'&&theo.xp>=8&&locate(theo)?.venueId==='fabrique')startAutonomous('theo','ordi_aurora',t);
  }
  for(const [id,p] of projects){
   const n=cast.get(id),b=blueprints[p.key];
   if(p.work>=b.effort||n.held||n.busy||n.sleeping||n.walking||n.route?.length||n.hunger>85||n.energy<22){arrivals.delete(id);continue;}
   const place=locate(n);
   if(p.parts.length<b.parts.length){
    if(place?.type!=='venue'||place.venueId!=='electronique'||n.plan?.kind!=='errand'){arrivals.delete(id);continue;}
    if(arrivals.get(id)?.key!==n.plan.key){arrivals.set(id,{key:n.plan.key,at:t-1});continue;}
    const window=arrivals.get(id);if(t-window.at<2)continue;window.at=t;
    const part=b.parts[p.parts.length],purchase=buyPart?.(n,part,t);
    if(purchase?.ok){p.parts.push(part);append(id,'part',part,t);}
    else if(purchase?.reason&&Object.hasOwn(reasons,purchase.reason))append(id,'declined',purchase.reason,t);
    continue;
   }
   if(place?.type!=='venue'||place.venueId!=='fabrique'||n.plan?.kind!=='work')continue;
   if(p.work===0)append(id,'work',p.key,t);
   p.work++;revision++;
   if(p.work===b.effort){p.parts=[];append(id,'done',p.key,t);}
  }
 }
 function report(id){
  const p=projects.get(id);if(!p)return null;
  const b=blueprints[p.key],complete=p.work===b.effort,price=b.parts.reduce((sum,id)=>sum+CRAFT_PARTS[id].cost,8);
  return {...p,parts:[...p.parts],complete,price,name:b.label,required:b.effort,wanted:complete?[]:b.parts.slice(p.parts.length).map(id=>CRAFT_PARTS[id].label),
   acquired:p.parts.map(id=>CRAFT_PARTS[id].label)};
 }
 function give(id,minute,accept,sold=false){
  const p=projects.get(id),b=p&&blueprints[p.key];
  if(!b||p.work!==b.effort||p.gifted||typeof accept!=='function'||accept(p.key)!==true)return false;
  p.gifted=true;append(id,sold?'sale':'gift',p.key,Math.floor(minute));return true;
 }
 return Object.freeze({interact,startAutonomous,route,advance,report,give,get revision(){return revision;},journal:()=>log.slice().reverse().map(toEvent),
  snapshot:()=>({version:1,projects:[...projects.values()].map(p=>({...p,parts:[...p.parts]})),events:log.map(e=>({...e}))})});
}
