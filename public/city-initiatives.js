// Small resident-led trials. Outcomes are repeatable exercises or procedures,
// not buildings or inventory created by describing them.
const projects=Object.freeze({
 banc:{label:'Tester le contact d’une lampe',place:'fabrique',actors:['kael','maya','malik','enzo','kian'],trial:7,retry:13,xp:5,cost:4,materials:1,
  why:'Repérer le faux contact sans condamner une lampe qui peut encore servir.',
  first:'Essaie la lampe avec une pièce du dépôt et note quand la lumière coupe.',
  fail:'Un seul essai ne permet pas de distinguer le faux contact d’un problème dans la pièce de test.',
  alternate:'Reprend avec la lampe de référence et vérifie séparément le fil et l’interrupteur, avec un collègue.',
  result:'Le duo répète le test du fil et de l’interrupteur. Il valide un ordre de diagnostic pour l’établi; aucune lampe supplémentaire n’est créée.'},
 semis:{label:'Arroser sans détremper le bac',place:'jardin',actors:['iris','hana','finn','nami','yuna'],trial:6,retry:10,xp:5,
  why:'Éviter d’arroser un bac dont la terre est encore humide en profondeur.',
  first:'Compare la surface de deux bacs avant l’arrosage.',
  fail:'La surface sèche ne renseigne pas sur l’humidité en dessous.',
  alternate:'Compare aussi la terre en profondeur et demande à l’autre jardinier de refaire la comparaison.',
  result:'Les deux personnes retrouvent le même écart sous la surface. Elles retiennent la vérification en profondeur avant d’arroser.'},
 versions:{label:'Rendre deux versions comparables',place:'archives',actors:['ada','remy','sora','lucas','freya','uma'],trial:7,retry:12,xp:6,
  why:'Comparer deux fiches de travail sans effacer leur provenance.',
  first:'Place côte à côte deux fiches et essaie de retrouver leur source par leur titre.',
  fail:'Le titre seul ne permet pas de distinguer les versions.',
  alternate:'Note la provenance et la date à part, puis demande à l’autre archiviste de retrouver les deux versions.',
  result:'Deux personnes retrouvent les deux fiches avec leurs sources. La méthode de classement est vérifiée sans fusionner les documents.'},
 comptoir:{label:'Prévenir un oubli au changement de quart',place:'cafe',actors:['tao','oscar','cora','lila','sora'],trial:6,retry:9,xp:5,
  why:'Éviter que la relève reprenne une commande déjà en préparation.',
  first:'Teste avec l’autre personne comment passer une commande en cours au moment de changer de quart.',
  fail:'L’indication « à faire » ne sépare pas ce qui a été commencé de ce qui attend encore.',
  alternate:'Sépare les commandes de démonstration en attente, en préparation et servies; fait relire le passage au collègue.',
  result:'Le collègue retrouve le bon état des commandes de test. Le duo valide le passage de relais en trois étapes.'},
 releve:{label:'Retrouver le bon horaire au quai',place:'gare',actors:['orion','miko','axel','lou'],trial:6,retry:10,xp:6,
  why:'Ne pas confondre une heure observée sur le quai avec l’heure annoncée aux voyageurs.',
  first:'Demande à un collègue de retrouver un départ à partir d’une feuille d’essai qui contient les deux heures.',
  fail:'La feuille mélange l’heure observée et celle annoncée; le collègue ne peut pas choisir avec certitude.',
  alternate:'Inscrit les deux heures sous des titres différents et refait le test avec le collègue.',
  result:'Le collègue retrouve l’heure annoncée sans utiliser l’heure observée. La présentation du relevé a passé l’essai.'}
});
export const INITIATIVE_PROJECTS=projects;
const maximum=1e8;
const limits={idle:0,goal:1,attempt:2,failed:3,changed:4,retry:5,done:6};
const int=(n,min=0,max=maximum)=>Number.isInteger(n)&&n>=min&&n<=max;
const props=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).sort().join(',')===keys;
const validKey=id=>typeof id==='string'&&Object.hasOwn(projects,id);
function validEvent(e,known){
 if(!props(e,'actor,id,minute,partner,reason,stage')||!validKey(e.id)||!projects[e.id].actors.includes(e.actor)||!known(e.actor)||!known(e.partner)||
   !projects[e.id].actors.includes(e.partner)||e.actor===e.partner||!int(e.minute)||!(limits[e.stage]>=1))return false;
 return e.stage==='failed'?['method','resources'].includes(e.reason):e.stage==='attempt'?[null,'prepared'].includes(e.reason):e.reason===null;
}
const nexts={goal:new Set(['attempt']),attempt:new Set(['failed','done']),failed:new Set(['changed']),changed:new Set(['retry']),retry:new Set(['done']),done:new Set()};
export function validateCityInitiatives(saved,known){
 if(!props(saved,'events,version')||saved.version!==1||!Array.isArray(saved.events)||saved.events.length>Object.keys(projects).length*6||typeof known!=='function')return false;
 const last=new Map();
 for(const e of saved.events){
  if(!validEvent(e,known))return false;
  const prior=last.get(e.id);
  if(!prior&&e.stage!=='goal'||prior&&(prior.actor!==e.actor||e.minute<=prior.minute||!nexts[prior.stage].has(e.stage)))return false;
  if(prior){
   const s=projects[e.id],gap=e.stage==='attempt'?2:prior.stage==='attempt'?s.trial:e.stage==='changed'?3:e.stage==='retry'?2:s.retry;
   if(e.minute-prior.minute<gap||prior.stage==='attempt'&&e.stage==='done'&&prior.reason!=='prepared')return false;
  }
  last.set(e.id,e);
 }
 return true;
}
const answer={goal:'Objectif choisi',attempt:'Premier essai lancé',failed:'Essai insuffisant',changed:'Méthode changée',retry:'Nouvel essai lancé',done:'Résultat vérifié'};
const capable=n=>n?.plan&&!n.held&&!n.busy&&!n.sleeping&&!n.walking&&!n.route?.length&&n.energy>=23&&n.hunger<=83;
function location(n,s,locate){
 if(!capable(n)||n.plan.place!==s.place||!['work','leisure','social'].includes(n.plan.kind))return null;
 const l=locate(n);
 if(l?.type==='venue'&&l.venueId===s.place&&l.buildingId)return l.buildingId;
 if(!l&&s.place==='jardin'&&Math.hypot(n.x-5.8,n.z+17)<=12)return 'jardin-public';
 return null;
}
export function createCityInitiatives({residents=[],saved,relation,invest,onAction,onResult}={}){
 const cast=new Map(residents.map(n=>[n.id,n])),known=id=>cast.has(id);
 const events=(validateCityInitiatives(saved,known)?saved.events:[]).map(e=>({...e}));
 const latest=new Map(events.map(e=>[e.id,e])),work=new Map();
 let last=null,revision=0;
 const person=id=>cast.get(id)?.name||id;
 function view(e){
  const s=projects[e.id];
  const texts={goal:s.why,attempt:e.reason==='prepared'?s.alternate:s.first,failed:e.reason==='resources'?
   'Le premier essai ne peut pas se faire : il manque une pièce ou le budget ne laisse pas une réserve suffisante.':s.fail,changed:s.alternate,retry:s.alternate,done:s.result};
  return {...e,type:'initiative',place:s.place,project:s.label,label:answer[e.stage],partnerName:person(e.partner),note:texts[e.stage],
   experience:e.stage==='done'?1:0};
 }
 function record(id,actor,partner,stage,minute,reason=null){
  const e={id,actor,partner,minute,stage,reason};events.push(e);latest.set(id,e);work.delete(id);revision++;
  const event=view(e);
  if(stage==='done')onResult?.(event);
  onAction?.(event);
 }
 const openness=(a,b)=>{
  const gauges=relation?.(a.id,b.id);
  return !gauges||((gauges.enmity||0)<28&&(gauges.rivalry||0)<48);
 };
 function match(prior,s,locate){
  const leads=(prior?[prior.actor]:s.actors).map(id=>cast.get(id));
  for(const a of leads){
   const room=location(a,s,locate);if(!room||a.plan.kind!=='work')continue;
   const b=s.actors.map(id=>cast.get(id)).find(n=>n&&n.id!==a.id&&location(n,s,locate)===room&&openness(a,n)&&
    (room!=='jardin-public'||Math.hypot(a.x-n.x,a.z-n.z)<=5));
   if(b)return {a,b,room};
  }
  return null;
 }
 function advance({minute,locate,paused=false}={}){
  if(paused||!Number.isFinite(minute)||minute<0||minute>maximum||typeof locate!=='function'){last=null;work.clear();return;}
  if(last!==null&&minute>=last&&minute-last<1)return;
  const dt=last!==null&&minute>last&&minute-last<=5?minute-last:0;
  if(!dt)work.clear();last=minute;
  for(const [id,s] of Object.entries(projects)){
   const prior=latest.get(id);
   if(prior?.stage==='done'||prior&&Math.floor(minute)<=prior.minute)continue;
   const pair=match(prior,s,locate);
   if(!pair){work.delete(id);continue;}
   const {a,b,room}=pair,tick=Math.floor(minute),stage=prior?.stage||'idle';
   const key=[stage,room,a.id,a.plan.key,b.id,b.plan.key].join(':');
   const old=work.get(id),elapsed=old?.key===key?old.elapsed+dt:0;
   work.set(id,{key,elapsed});
   if(stage==='idle'&&elapsed>=4){record(id,a.id,b.id,'goal',tick);continue;}
   if(stage==='goal'&&elapsed>=2){
    const prepared=(a.xp||0)+(b.xp||0)>=s.xp*2;
    record(id,a.id,b.id,'attempt',tick,prepared?'prepared':null);continue;
   }
   if(stage==='attempt'&&elapsed>=s.trial){
    if(prior.reason==='prepared'){record(id,a.id,b.id,'done',tick);continue;}
    if(s.cost&&invest?.(a,s.cost,{reserve:12,materials:s.materials,food:0})!==true){record(id,a.id,b.id,'failed',tick,'resources');continue;}
    record(id,a.id,b.id,'failed',tick,'method');continue;
   }
   if(stage==='failed'&&elapsed>=3){record(id,a.id,b.id,'changed',tick);continue;}
   if(stage==='changed'&&elapsed>=2){record(id,a.id,b.id,'retry',tick);continue;}
   if(stage==='retry'&&elapsed>=s.retry)record(id,a.id,b.id,'done',tick);
  }
 }
 function overview(){
  return [...latest].map(([id,e])=>({...view(e),goal:projects[id].why,steps:events.filter(h=>h.id===id).map(view),done:e.stage==='done'}));
 }
 return Object.freeze({advance,overview,report:id=>overview().filter(p=>p.actor===id||p.steps.some(e=>e.partner===id)),
  events:()=>events.slice().reverse().map(view),get revision(){return revision;},
  snapshot:()=>({version:1,events:events.map(e=>({...e}))})});
}
