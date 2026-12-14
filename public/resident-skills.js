import {cantineMealId} from './city-food-chain.js';
import {lessonCase,lessonEvidence,TERMINAL_WORKBOOK,ADAPTED_WORKBOOK} from './city-lesson-work.js';
// Domain ability derives from documented initial expertise and unique, committed
// world outcomes. Narrative text and model responses cannot grant experience.
export const SKILL_LEVELS=Object.freeze([
 {name:'Novice',xp:0,test:'État de départ'},
 {name:'Initié',xp:40,test:'Geste guidé et corrigé'},
 {name:'Autonome',xp:120,test:'Tâche courante vérifiée sans aide'},
 {name:'Confirmé',xp:300,test:'Trois preuves autonomes distinctes'},
 {name:'Expert',xp:700,test:'Cas complexe expliqué et vérifié'}
].map(Object.freeze));
const labels={access:'Accessibilité',archive:'Analyse de documents',repair:'Réparation technique',textile:'Couture et textile',grooming:'Coiffure, barbe et maquillage de scène',
 photo:'Photographie',cuisine:'Cuisine',management:'Gestion et approvisionnement',social:'Écoute et médiation',
 teaching:'Pédagogie',design:'Conception et fabrication',nature:'Sciences du vivant',sound:'Son et spectacle',
 mobility:'Déplacements et orientation',research:'Observation et mesure'};
const domainIds=Object.keys(labels);
const starting={
 access:'jade',archive:'ada remy lucas freya sora',repair:'kael leon axel maya enzo kian uma theo malik',
 textile:'zara emma cora',photo:'diego',cuisine:'tao oscar',management:'alba',social:'vega ines ilan',
 teaching:'pavel',design:'nova sol noor selene amir anouk aisha sacha',nature:'iris yuna finn hana',
 sound:'elio lila hugo romy',mobility:'orion miko rio tess lou',research:'lyra nami nils'
};
const base=Object.fromEntries(Object.entries(starting).flatMap(([s,names])=>names.split(' ').map(id=>[id,{[s]:2}])));
for(const id of ['jade','freya','uma'])base[id].teaching=2;
base.zara.grooming=2;
const MODULES=Object.freeze({access:{mentor:'jade',skill:'access'},archive:{mentor:'freya',skill:'archive'},repair:{mentor:'uma',skill:'repair'}});
const workCases=['school-0','school-1','school-2','school-3','school-4'];
const recipe={
 guided:{xp:40,level:1,label:'Cours et exercice guidé corrigé'}, solo:{xp:80,level:2,label:'Mise en pratique réussie sans aide'},
 work:{xp:55,level:2,label:'Travail vérifié dans la ville'}, instruct:{xp:45,level:2,label:'Leçon transmise avec résultat vérifié'}
};
const allowed={
 guided:{access:['school'],archive:['school'],repair:['school']},
 solo:{access:workCases,archive:workCases,repair:workCases.slice(0,2)},
 work:{repair:['ordinateur','lampe'],cuisine:['portion-preparee'],management:['commande-electronique','commande-cantine','commande-mnemo','reception-electronique','reception-cantine','reception-mnemo'],
  textile:['veste','manteau','robe','foulard','pantalon','haut'],social:['releve-verifie','mediation-verifiee']},
 instruct:{teaching:Object.keys(MODULES)}
};
const exact=(v,key)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===key;
const limit=2_000,has=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
// Named, finite evidence channels. A definition cannot add a hook or execute code.
export const GOD_SKILL_SOURCES=Object.freeze({
 'school-access':'Les Repères · exercice d’accessibilité validé',
 'school-archive':'Les Repères · exercice d’archives validé',
 'school-repair':'Les Repères · exercice de réparation validé',
 'work-pc':'Atelier · ordinateur terminé',
 'work-lamp':'Atelier · lampe terminée',
 'work-meal':'Cantine · portion préparée',
 'work-coat':'Vestiaire · manteau terminé'
});
const workSources={ 'work-pc':['repair','ordinateur'],'work-lamp':['repair','lampe'],
 'work-meal':['cuisine','portion-preparee'],'work-coat':['textile','manteau'] };
const maxDefinitions=48, perResident=4;
const labelPattern=/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ’'(),.‑-]{2,59}$/u;
const normalizeLabel=v=>typeof v==='string'?v.normalize('NFC').trim().replace(/ +/g,' '):'';
const labelKey=v=>v.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const existingLabels=new Set(Object.values(labels).map(labelKey));
const safeMinute=v=>Number.isInteger(v)&&v>=0&&v<=1e8;
const gaugeId=i=>'god-skill-'+i;
function validDefinition(v,known){
 return exact(v,'actor,createdAt,eligibleAfter,id,label,source')&&known(v.actor)&&has(GOD_SKILL_SOURCES,v.source)
  &&safeMinute(v.createdAt)&&safeMinute(v.eligibleAfter)&&typeof v.label==='string'&&v.label===normalizeLabel(v.label)
  &&labelPattern.test(v.label)&&!existingLabels.has(labelKey(v.label));
}
function validDefinitions(rows,known){
 if(!Array.isArray(rows)||rows.length<1||rows.length>maxDefinitions)return false;
 const topics=new Set(),names=new Set(),counts=new Map();
 return rows.every((d,i)=>{
  if(!validDefinition(d,known)||d.id!==gaugeId(i+1))return false;
  const topic=d.actor+':'+d.source,n=d.actor+':'+labelKey(d.label),count=(counts.get(d.actor)||0)+1;
  if(topics.has(topic)||names.has(n)||count>perResident)return false;
  topics.add(topic);names.add(n);counts.set(d.actor,count);return true;
 });
}
function receiptMatches(d,e){
 if(e.actor!==d.actor||e.minute<=d.eligibleAfter)return false;
 if(d.source.startsWith('school-'))return (e.mode==='guided'||e.mode==='solo')&&
  e.skill===d.source.slice(7)&&e.id.startsWith('course:'+e.skill+':');
 const [skill,variant]=workSources[d.source]||[];
 return e.mode==='work'&&e.skill===skill&&e.variant===variant;
}
export function retainGodSkillDefinitions(save,resetMinute){
 // World reset keeps the original creation date, but proofs need only postdate
 // the new cycle’s clock, even if a future reset rewinds the calendar.
 const cutoff=Math.floor(resetMinute);
 return safeMinute(cutoff)&&save?.version===2&&save.definitions?.length?
  {version:2,evidence:[],definitions:save.definitions.map(d=>({...d,eligibleAfter:cutoff}))}:null;
}
const mealWork=e=>e.mode==='work'&&e.skill==='cuisine'&&e.variant==='portion-preparee';
function validRow(e,known){
 return exact(e,'actor,id,minute,mode,skill,variant')&&known(e.actor)&&has(allowed,e.mode)&&has(allowed[e.mode],e.skill)&&allowed[e.mode][e.skill].includes(e.variant)&&
  typeof e.id==='string'&&/^[a-z0-9][a-z0-9:_-]{2,95}$/u.test(e.id)&&
  (!mealWork(e)||e.id.startsWith('repas:')&&cantineMealId(e.id.slice(6))!==null)&&Number.isInteger(e.minute)&&e.minute>=0&&e.minute<=1e8;
}
// Each actual portion is a finite work result, even if it uses the same recipe.
// The same physical lot cannot also give practice to another cook.
const stamp=e=>mealWork(e)?e.id:[e.actor,e.mode,e.skill,e.variant].join(':');
export function validateResidentSkills(save,known){
 if(!(save?.version===1&&exact(save,'evidence,version')||save?.version===2&&exact(save,'definitions,evidence,version')&&validDefinitions(save.definitions,known))||!Array.isArray(save.evidence)||save.evidence.length>limit||!save.evidence.every(e=>validRow(e,known)))return false;
 const evidence=new Set(),ids=new Set(),guided=new Set();
 for(const e of save.evidence){
  if(evidence.has(stamp(e))||ids.has(e.actor+':'+e.id))return false;
  if(e.mode==='solo'&&!guided.has(e.actor+':'+e.skill)&&!base[e.actor]?.[e.skill])return false;
  if(e.mode==='guided')guided.add(e.actor+':'+e.skill);
  evidence.add(stamp(e));ids.add(e.actor+':'+e.id);
 }
 return true;
}
function summarize(id,skill,all){
 const origin=base[id]?.[skill]||0;
 const xp=SKILL_LEVELS[origin].xp+all.reduce((n,e)=>n+recipe[e.mode].xp,0);
 const independent=all.filter(e=>recipe[e.mode].level>=2).length;
 const guided=origin>0||all.some(e=>e.mode==='guided')||independent>0;
 const tests=[true,guided,origin>=2||independent>0,independent>=3,false];
 let level=0;for(let i=1;i<tests.length;i++){if(xp<SKILL_LEVELS[i].xp||!tests[i])break;level=i;}
 const next=SKILL_LEVELS[level+1]||null;
 return {id:skill,label:labels[skill],xp,level,rank:SKILL_LEVELS[level].name,
  baseline:origin?'Aptitude initiale documentée par son rôle ou sa fonction enseignante.':null,
  next:next?{name:next.name,xp:next.xp,remaining:Math.max(0,next.xp-xp),test:next.test}:null,
  evidence:all.slice(-4).reverse().map(e=>({...e,label:recipe[e.mode].label,xp:recipe[e.mode].xp}))};
}
export function createResidentSkills({residents=[],saved,onAward}={}){
 const residentsById=new Map(residents.map(n=>[n.id,n])),known=id=>residentsById.has(id);
 const valid=validateResidentSkills(saved,known);
 const evidence=valid?saved.evidence.map(e=>({...e})):[];
 const definitions=valid&&saved.version===2?saved.definitions.map(d=>({...d})):[];
 const ids=new Set(evidence.map(e=>e.actor+':'+e.id)),topics=new Set(evidence.map(stamp));
 const cards=new Map();let revision=0;
 function custom(d,own){
  const receipts=own.filter(e=>receiptMatches(d,e));
  const xp=receipts.reduce((n,e)=>n+recipe[e.mode].xp,0);
  const level=xp>=120&&receipts.some(e=>e.mode==='solo'||e.mode==='work')?2:xp>=40?1:0;
  const next=level<2?SKILL_LEVELS[level+1]:null;
  return {id:d.id,label:d.label,xp,level,rank:SKILL_LEVELS[level].name,custom:true,
   source:GOD_SKILL_SOURCES[d.source],baseline:null,next:next?{name:next.name,xp:next.xp,remaining:Math.max(0,next.xp-xp),test:next.test}:null,
   evidence:receipts.slice(-4).reverse().map(e=>({...e,label:recipe[e.mode].label,xp:recipe[e.mode].xp}))};
 }
 const proposals={
  'work-pc':'Montage des terminaux Aurora','work-lamp':'Assemblage de lampes récupérables',
  'work-meal':'Préparation des récoltes de la cantine','work-coat':'Fabrication des manteaux',
  'school-repair':'Diagnostic de panne en atelier','school-access':'Repérage des obstacles de parcours',
  'school-archive':'Vérification des notices d’archives'
 };
 function suggestGodSkill(actor){
  if(!known(actor)||definitions.length>=maxDefinitions)return null;
  const own=definitions.filter(d=>d.actor===actor);
  if(own.length>=perResident)return null;
  const skill=Object.keys(base[actor]||{})[0];
  const preferred=[
   ...(['theo','kael'].includes(actor)?['work-pc']:[]),
   ...(['kael','maya','malik'].includes(actor)?['work-lamp']:[]),
   ...(['tao','oscar'].includes(actor)?['work-meal']:[]),
   ...(['cora','zara','emma'].includes(actor)?['work-coat']:[]),
   ...(has(MODULES,skill)?['school-'+skill]:[])
  ];
  const source=[...preferred,'school-access','school-archive','school-repair'].find(k=>
   !own.some(d=>d.source===k||labelKey(d.label)===labelKey(proposals[k])));
  return source?{actor,source,label:proposals[source]}:null;
 }
 function defineGodSkill(input,minute){
  if(!exact(input,'actor,label,source'))return {ok:false,reason:'invalid'};
  const d={actor:input.actor,label:normalizeLabel(input.label),source:input.source,createdAt:minute,eligibleAfter:minute,id:gaugeId(definitions.length+1)};
  if(!validDefinition(d,known))return {ok:false,reason:'invalid'};
  const own=definitions.filter(x=>x.actor===d.actor);
  if(own.some(x=>x.source===d.source||labelKey(x.label)===labelKey(d.label)))return {ok:false,reason:'duplicate'};
  if(definitions.length>=maxDefinitions||own.length>=perResident)return {ok:false,reason:'limit'};
  definitions.push(d);cards.delete(d.actor);revision++;
  return {ok:true,id:d.id,label:d.label};
 }
 function report(id){
  if(!known(id))return null;
  if(!cards.has(id)){
   const own=evidence.filter(e=>e.actor===id);
   cards.set(id,[...definitions.filter(d=>d.actor===id).map(d=>custom(d,own)),...domainIds.filter(s=>s!=='grooming'||id==='zara').map(s=>summarize(id,s,own.filter(e=>e.skill===s)))].sort((a,b)=>Number(!!b.custom)-Number(!!a.custom)||b.level-a.level||b.xp-a.xp||a.label.localeCompare(b.label,'fr')));
  }
  return cards.get(id).map(s=>({...s,next:s.next?{...s.next}:null,evidence:s.evidence.map(e=>({...e}))}));
 }
 function level(id,skill){return report(id)?.find(e=>e.id===skill)?.level||0;}
 function record(e,{silent=false}={}){
  if(!validRow(e,known)||evidence.length>=limit)return false;
  const stampId=e.actor+':'+e.id,stampTopic=stamp(e);
  if(ids.has(stampId)||topics.has(stampTopic))return false;
  if(e.mode==='solo'&&!topics.has([e.actor,'guided',e.skill,'school'].join(':'))&&!base[e.actor]?.[e.skill])return false;
  ids.add(stampId);topics.add(stampTopic);evidence.push({...e});cards.delete(e.actor);revision++;
  if(!silent)onAward?.({...e,xp:recipe[e.mode].xp,label:labels[e.skill],rank:SKILL_LEVELS[level(e.actor,e.skill)].name});
  return true;
 }
 function needCase(learner,module,seed){
  const course=has(MODULES,module)?MODULES[module]:null;if(!course)return seed;
  const own=evidence.filter(r=>r.actor===learner&&r.skill===course.skill&&r.mode==='guided');
  if(!own.length)return seed;
  const [,priorVersion,,priorSeed]=own[0].id.split(':').slice(1);
  const previous=lessonCase(module,Number(priorSeed),Number(priorVersion));
  return lessonCase(module,seed)===previous?((seed+1)>>>0):seed;
 }
 function teacher(mentorId,module,student){
  const course=has(MODULES,module)?MODULES[module]:null;
  return !!(course&&known(mentorId)&&known(student)&&course.mentor===mentorId&&mentorId!==student&&
   level(mentorId,course.skill)>level(student,course.skill)&&level(mentorId,'teaching')>=2);
 }
 function certify(e,{historical=false}={}){
  const course=has(MODULES,e?.module)?MODULES[e.module]:null;
  const terminal=e?.mentorId===null&&e.workbook===TERMINAL_WORKBOOK;
  if(!course||e.verified!==true||(!terminal&&![1,2,ADAPTED_WORKBOOK].includes(e.workbook))||e.examReady!==true||!Number.isInteger(e.seed)||e.seed<0||e.seed>0xffffffff||
   !Number.isInteger(e.started)||!(terminal?known(e.npc):teacher(e.mentorId,e.module,e.npc))||e.minute-e.started<18||
   !lessonEvidence(e.module,e.seed,undefined,{version:e.workbook,examReady:e.examReady})?.verified)return false;
  const key='course:'+e.module+':'+e.workbook+':'+e.started+':'+e.seed;
  const guided=evidence.find(r=>r.actor===e.npc&&r.mode==='guided'&&r.skill===course.skill);
  const variant=lessonCase(e.module,e.seed,e.workbook);
  if(guided){
   const [,priorVersion,,priorSeed]=guided.id.split(':').slice(1);
   if(lessonCase(e.module,Number(priorSeed),Number(priorVersion))===variant)return false;
  }
  const done=record({actor:e.npc,mode:guided?'solo':'guided',skill:course.skill,variant:guided?'school-'+variant:'school',id:key,minute:e.minute},{silent:historical});
  if(done&&!terminal)record({actor:e.mentorId,mode:'instruct',skill:'teaching',variant:e.module,id:key+':'+e.npc,minute:e.minute},{silent:historical});
  return done;
 }
 function meets(id,skill,need){
  const s=report(id)?.find(x=>x.id===skill);
  return !!s&&s.level>=need;
 }
 return Object.freeze({report,level,meets,teacher,needCase,certify,defineGodSkill,suggestGodSkill,
  practice(e){return e?.mode==='work'&&record(e);},
  snapshot:()=>({version:definitions.length?2:1,evidence:evidence.map(e=>({...e})),...(definitions.length?{definitions:definitions.map(d=>({...d}))}:{})}),get revision(){return revision;}
 });
}
