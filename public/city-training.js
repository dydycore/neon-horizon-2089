import {WORKBOOK,WORKBOOK_VERSION,LESSON_STEPS,TERMINAL_WORKBOOK,ADAPTED_WORKBOOK,MENTOR_LEARNING,lessonEvidence} from './city-lesson-work.js';
// Le centre est une activité réelle dans les salles d'école déjà accessibles.
// The God vérifie les deux présences, la disponibilité et la durée; aucune
// formation (ni expérience métier) ne progresse depuis un menu ou hors jeu.
export const TRAINING_CENTER=Object.freeze({
 id:'atelier-reperes',name:'Centre de formation Les Repères',venueId:'ecole',operatorId:'jade',
 operatorLabel:'Responsable du centre',duration:18,capacity:2
});
const modules=Object.freeze({
 access:Object.freeze({name:'Accessibilité des passerelles',mentorId:'jade',goals:['nova','amir','remy','uma']}),
 archive:Object.freeze({name:'Archives du climat',mentorId:'freya',goals:['nova','jade','remy','uma']}),
 repair:Object.freeze({name:'Technologies réparables',mentorId:'uma',goals:['nova','jade','amir','freya','lucas','emma']})
});
const mentors=Object.entries(modules);
const DAY=1440,MAX=1e8,MAX_LOG=60,MAX_POINTS=99,SAMPLE=1.25,MAX_SAMPLE_GAP=6;
const phases=elapsed=>Math.min(LESSON_STEPS-1,Math.floor(elapsed*LESSON_STEPS/TRAINING_CENTER.duration)+1);
const day=m=>Math.floor(m/DAY);
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===keys;
const knownModule=id=>typeof id==='string'&&Object.hasOwn(modules,id);
const ready=n=>n&&!n.held&&!n.walking&&!n.route?.length&&!n.sleeping&&!n.busy&&n.energy>=23&&n.hunger<=82&&(n.toilet??0)<=79;
const hash=s=>{let h=0;for(const c of s)h=(Math.imul(h,31)+c.charCodeAt(0))>>>0;return h;};
const sameSlot=(n,key)=>n.plan?.key===key;

function validEvidence(e,known,finished=false){
 if(!exact(e,finished?'buildingId,examReady,mentorId,minute,module,npc,seed,started,verified,workbook,xp':'buildingId,elapsed,mentorId,module,npc,seed,started,workbook')||
  !known(e.npc)||!knownModule(e.module)||(e.mentorId!==null&&(!known(e.mentorId)||e.npc===e.mentorId||modules[e.module].mentorId!==e.mentorId))||
  typeof e.buildingId!=='string'||!e.buildingId.length||e.buildingId.length>64||
  !integer(e.started,0,MAX)||!integer(e.seed,0,0xffffffff)||(e.mentorId===null?e.workbook!==TERMINAL_WORKBOOK:![1,WORKBOOK_VERSION,ADAPTED_WORKBOOK].includes(e.workbook)))return false;
 if(!finished)return Number.isFinite(e.elapsed)&&e.elapsed>=0&&e.elapsed<TRAINING_CENTER.duration;
 return integer(e.minute,e.started+TRAINING_CENTER.duration,MAX)&&typeof e.examReady==='boolean'&&
  typeof e.verified==='boolean'&&e.verified===lessonEvidence(e.module,e.seed,LESSON_STEPS,{examReady:e.examReady,version:e.workbook}).verified&&e.xp===Number(e.verified);
}
export function validateTrainingSave(save,known){
 if(!save||![1,2].includes(save.version)||!exact(save,save.version===1?'certifications,events,version':'certifications,events,progress,version')||
 !save.certifications||typeof save.certifications!=='object'||Array.isArray(save.certifications)||Object.keys(save.certifications).length>52||
 !Array.isArray(save.events)||save.events.length>MAX_LOG)return false;
 for(const [id,r] of Object.entries(save.certifications)){
  if(!known(id)||!exact(r,'last,points')||!integer(r.last,0,MAX)||!r.points||typeof r.points!=='object'||Array.isArray(r.points)||
   Object.keys(r.points).length>mentors.length||Object.entries(r.points).some(([m,p])=>!knownModule(m)||!integer(p,1,MAX_POINTS)))return false;
 }
 if(save.version===2&&(!Array.isArray(save.progress)||save.progress.length>52||new Set(save.progress.map(x=>x?.npc)).size!==save.progress.length||!save.progress.every(e=>validEvidence(e,known))))return false;
 return save.events.every(e=>(e!=null&&Object.hasOwn(e,'workbook'))?save.version===2&&validEvidence(e,known,true):
  exact(e,'buildingId,mentorId,minute,module,npc,xp')&&known(e.npc)&&known(e.mentorId)&&e.npc!==e.mentorId&&
  knownModule(e.module)&&modules[e.module].mentorId===e.mentorId&&typeof e.buildingId==='string'&&e.buildingId.length>0&&e.buildingId.length<=64&&
  integer(e.minute,0,MAX)&&e.xp===1);
}
export function createCityTraining({residents=[],saved,onGraduate,canTeach,chooseCase,terminalAt,schoolPoint={x:-5.8,z:2}}={}){
 const cast=new Map(residents.map(n=>[n.id,n]));const known=id=>cast.has(id);
 const restore=validateTrainingSave(saved,known)?saved:null;
 const certified=new Map(Object.entries(restore?.certifications||{}).map(([id,r])=>[id,{last:r.last,points:{...r.points}}]));
 const audit=(restore?.events||[]).map(e=>({...e})),active=new Map(),progress=new Map((restore?.progress||[]).map(e=>[e.npc,{...e}]));
 const attempted=new Map([...certified].map(([id,r])=>[id,r.last]));
 for(const e of audit)attempted.set(e.npc,Math.max(attempted.get(e.npc)??0,e.minute));
 let last=null,next=-Infinity,revision=0,activeBuilding=null;const currentMentors=new Set();
 const name=id=>id===null?'Terminal de l’école':cast.get(id)?.name||id;
 function plan(n,base,minute,planAt){
  if(cast.get(n?.id)!==n||!base?.key||!['errand','leisure'].includes(base.kind)||base.meetingId||
     base.outdoor||n.energy<38||n.hunger>60||(n.toilet??0)>64||typeof planAt!=='function')return null;

  const previous=certified.get(n.id);if(day(attempted.get(n.id))===day(minute))return null;
  // Give the normal pedestrian navigation time to reach the school. Crossing
  // the avenue can be substantially longer than the direct distance.
  const direct=Math.hypot(n.x-schoolPoint.x,n.z-schoolPoint.z);
  const transit=Math.min(95,Math.ceil((Number.isFinite(direct)?direct:15)*.95+20));
  const pending=progress.get(n.id);
  // Announce optional cross-training gradually, never the whole cast in one
  // day. Existing mentor/need/shift/travel checks still determine admission.
  const optionalDay=typeof canTeach==='function'&&day(minute)%8===hash(n.id)%8;
  const interested=(id,m)=>pending?.module===id||m.goals.includes(n.id)||optionalDay;
  const lastMoment=minute+transit+TRAINING_CENTER.duration-(pending?.elapsed||0)+7;
  if(planAt(n.id,lastMoment)?.key!==base.key)return null;
  const module=mentors.find(([id,m])=>(!pending||id===pending.module)&&m.mentorId!==n.id&&interested(id,m)&&canTeach?.(m.mentorId,id,n.id)!==false&&(previous?.points[id]||0)<MAX_POINTS&&
   [minute+transit-4,lastMoment].every(at=>{const p=planAt(m.mentorId,at);return p?.kind==='work'&&p.place===TRAINING_CENTER.venueId;}));
  if(!module&&!terminalAt)return null;
  if(!module&&!mentors.some(([id,m])=>(!pending||pending.mentorId===null&&id===pending.module)&&interested(id,m)&&(previous?.points[id]||0)<MAX_POINTS))return null;
  return {...base,place:TRAINING_CENTER.venueId,label:'Se rend au '+TRAINING_CENTER.name,key:base.key+'|formation',
    directorTag:'visit',serviceInterior:true,outdoor:false,trainingModule:module?.[0]||pending?.module||mentors.find(([id,m])=>interested(id,m)&&(previous?.points[id]||0)<MAX_POINTS)?.[0]};
 }
 function visibleAtSchool(n,locate){
  if(!ready(n)||n.plan?.place!==TRAINING_CENTER.venueId||n.plan.outdoor===true)return null;
  const at=locate(n);
  return at?.type==='venue'&&at.venueId===TRAINING_CENTER.venueId&&typeof at.buildingId==='string'&&at.buildingId.length>0&&at.buildingId.length<=64?at.buildingId:null;
 }
 function completion(n,slot,minute){
  const r=certified.get(n.id)||{last:0,points:{}};
  if((r.points[slot.module]||0)>=MAX_POINTS||day(attempted.get(n.id))===day(minute))return;
  const examReady=n.energy>=32&&n.hunger<=76;
  const verdict=lessonEvidence(slot.module,slot.seed,LESSON_STEPS,{examReady,version:slot.workbook});
  const row={npc:n.id,mentorId:slot.mentorId,module:slot.module,buildingId:slot.buildingId,minute:Math.floor(minute),
   started:slot.started,seed:slot.seed,workbook:slot.workbook,examReady,verified:verdict.verified,xp:Number(verdict.verified)};
  if(row.verified&&Number.isInteger(n.xp)&&n.xp>=0&&n.xp<9999){
   if(onGraduate)onGraduate(n,{...row});else n.xp+=row.xp;
   r.last=row.minute;r.points[slot.module]=(r.points[slot.module]||0)+1;certified.set(n.id,r);
  }
  attempted.set(n.id,row.minute);
  audit.push(row);if(audit.length>MAX_LOG)audit.shift();revision++;
 }
 function advance({minute,locate,paused=false}={}){
  if(paused||!Number.isFinite(minute)||minute<0||minute>MAX||typeof locate!=='function'){
   if(active.size||currentMentors.size){active.clear();currentMentors.clear();revision++;}
   last=null;next=-Infinity;activeBuilding=null;return;
  }
  if(last!==null&&(minute<last||minute-last>MAX_SAMPLE_GAP)){
   if(active.size){active.clear();revision++;}
   next=-Infinity;
  }
  last=minute;
  if(minute<next){
   // Accrual stays on the slower cadence, but a departure observed between
   // samples invalidates that interval. Keep the last earned checkpoint.
   for(const [id,slot] of active){
    const n=cast.get(id),mentor=slot.mentorId===null?null:cast.get(slot.mentorId);
    const at=visibleAtSchool(n,locate);
    const validLearner=at===slot.buildingId&&sameSlot(n,slot.key)&&['errand','leisure'].includes(n.plan.kind)&&
     (!n.plan.trainingModule||n.plan.trainingModule===slot.module);
    const validSource=validLearner&&(slot.mentorId===null?
     terminalAt?.(n,{type:'venue',venueId:TRAINING_CENTER.venueId,buildingId:slot.buildingId})===true:
     visibleAtSchool(mentor,locate)===slot.buildingId&&mentor.plan.kind==='work'&&sameSlot(mentor,slot.mentorKey)&&
     canTeach?.(slot.mentorId,slot.module,id)!==false);
    if(!validSource){active.delete(id);revision++;}
   }
   return;
  }
  next=minute+SAMPLE;
  const at=new Map();
  const teachers=[];
  for(const [module,m]of mentors){
   const n=cast.get(m.mentorId),buildingId=visibleAtSchool(n,locate);
   if(!buildingId||n.plan.kind!=='work')continue;
   teachers.push({module,mentorId:n.id,mentorKey:n.plan.key,buildingId});at.set(n.id,buildingId);
  }
  const teacherStamp=teachers.map(t=>t.mentorId).join('|');
  if(teacherStamp!==[...currentMentors].join('|')){currentMentors.clear();teachers.forEach(t=>currentMentors.add(t.mentorId));revision++;}
  activeBuilding=teachers[0]?.buildingId||null;
  const learners=[];
  for(const n of cast.values()){
   if(!['errand','leisure'].includes(n.plan?.kind))continue;
   const buildingId=visibleAtSchool(n,locate);if(!buildingId)continue;
   at.set(n.id,buildingId);learners.push(n);
  }
  for(const [id,slot]of active){
   const n=cast.get(id),teacher=teachers.find(t=>t.mentorId===slot.mentorId&&t.buildingId===slot.buildingId);
   const permitted=slot.mentorId===null?terminalAt?.(n,{type:'venue',venueId:TRAINING_CENTER.venueId,buildingId:slot.buildingId})===true:
    teacher?.mentorKey===slot.mentorKey&&canTeach?.(slot.mentorId,slot.module,id)!==false;
   if(!permitted||at.get(id)!==slot.buildingId||!sameSlot(n,slot.key)||(n.plan.trainingModule&&n.plan.trainingModule!==slot.module)){
    active.delete(id);revision++;continue;
   }
   const before=phases(slot.elapsed);
   slot.elapsed=Math.min(TRAINING_CENTER.duration,slot.elapsed+Math.max(0,minute-slot.sample));slot.sample=minute;
   if(slot.elapsed>=TRAINING_CENTER.duration){active.delete(id);progress.delete(id);completion(n,slot,minute);}
   else {progress.set(id,checkpoint(id,slot));if(before!==phases(slot.elapsed))revision++;}
  }
  if(active.size>=TRAINING_CENTER.capacity)return;
  // Favour people with an actual project suited to the lesson, then those
  // least experienced in that subject. Vary ties by day, not by frame.
  const candidates=[];
  for(const n of learners){
   const record=certified.get(n.id);
   if(active.has(n.id)||day(attempted.get(n.id))===day(minute))continue;
   const pending=progress.get(n.id);
   for(const t of teachers){
    const m=modules[t.module],level=record?.points[t.module]||0;
    if(n.plan.trainingModule&&n.plan.trainingModule!==t.module||pending?.mentorId===null)continue;
    if(at.get(n.id)!==t.buildingId||level>=MAX_POINTS||canTeach?.(t.mentorId,t.module,n.id)===false)continue;
    const priority=(pending?.module===t.module?100:0)+(m.goals.includes(n.id)?50:0)-level*4+(hash(n.id+t.module+day(minute))%13);
    candidates.push({n,t,priority});
   }
   const requested=n.plan.trainingModule;
   // The terminal has its own exercises and cannot continue a teacher's
   // workbook. Keep a paused paired lesson intact until its mentor returns.
   if(terminalAt&&(!pending||pending.mentorId===null)&&(knownModule(requested)||n.plan.key.endsWith('|formation'))&&
      terminalAt(n,{type:'venue',venueId:TRAINING_CENTER.venueId,buildingId:at.get(n.id)})===true){
    const module=pending?.module||requested||mentors.find(([id,m])=>m.goals.includes(n.id)&&(record?.points[id]||0)<MAX_POINTS)?.[0]||'access';
    if(knownModule(module)&&(record?.points[module]||0)<MAX_POINTS)candidates.push({n,t:{module,mentorId:null,buildingId:at.get(n.id)},priority:-1000});
   }
  }
  candidates.sort((a,b)=>b.priority-a.priority||a.n.id.localeCompare(b.n.id));
  for(const {n,t}of candidates){
   if(active.size>=TRAINING_CENTER.capacity)break;
   if(active.has(n.id)||[...active.values()].some(s=>s.mentorId===t.mentorId))continue;
   const prior=progress.get(n.id),saved=prior?.module===t.module&&prior.mentorId===t.mentorId?prior:null;
   // Preserve existing work if that teacher is not available during this visit.
   if(prior&&!saved)continue;
   const proposed=hash(n.id+t.module+Math.floor(minute));
   const optional=chooseCase?.(n.id,t.module,proposed);
   const slot={...t,key:n.plan.key,start:minute,sample:minute,elapsed:saved?.elapsed||0,
    started:saved?.started??Math.floor(minute),seed:saved?.seed??(integer(optional,0,0xffffffff)?optional:proposed),
    workbook:saved?.workbook??(t.mentorId===null?TERMINAL_WORKBOOK:audit.some(e=>e.workbook&&e.mentorId===t.mentorId&&e.module===t.module)?ADAPTED_WORKBOOK:WORKBOOK_VERSION)};
   active.set(n.id,slot);progress.set(n.id,checkpoint(n.id,slot));revision++;
  }
 }
 function checkpoint(npc,s){
  return {npc,module:s.module,mentorId:s.mentorId,buildingId:s.buildingId,elapsed:s.elapsed,seed:s.seed,started:s.started,workbook:s.workbook};
 }
 function evidence(e,p=null){
  const data=lessonEvidence(e.module,e.seed,p??LESSON_STEPS,{examReady:e.examReady,version:e.workbook});
  return {...data,transcript:data.transcript.map(t=>({...t,
   role:e.mentorId===null&&t.role==='mentor'?'terminal':t.role,
   speakerId:t.role==='mentor'?e.mentorId:e.npc,speaker:t.role==='mentor'?name(e.mentorId):name(e.npc)}))};
 }
 function described(e){const subject=modules[e.module].name;
  const mentorLearning=e.workbook&&e.mentorId!==null?{
   mentorId:e.mentorId,fromId:e.npc,kind:'retour-pedagogique',xp:0,
   insight:MENTOR_LEARNING[e.module].insight,nextTime:MENTOR_LEARNING[e.module].nextTime
  }:null;
  return {...e,name:name(e.npc),mentorName:name(e.mentorId),mode:e.mentorId===null?'terminal':'pair',mentorLearning,subject,
  ...(e.workbook?evidence(e):{}),
  note:e.verified===false?name(e.npc)+' a passé le test de « '+subject+' », mais aucune compétence n’a été validée. Une nouvelle tentative est nécessaire.':
   name(e.npc)+' termine « '+subject+' » avec '+name(e.mentorId)+' et gagne '+e.xp+' point d’expérience.'};}
 function status(id,slot){return {npcId:id,name:name(id),mentorId:slot.mentorId,mentorName:name(slot.mentorId),mode:slot.mentorId===null?'terminal':'pair',module:slot.module,
  subject:modules[slot.module].name,elapsed:Math.floor(slot.elapsed),duration:TRAINING_CENTER.duration,buildingId:slot.buildingId,
  ...evidence({...slot,npc:id},phases(slot.elapsed))};}
 return Object.freeze({
  advance,plan,modules:()=>mentors.map(([id,m])=>({id,name:m.name,mentorId:m.mentorId})),
  scene(a,b,{place,minute}={}){
   if(place!==TRAINING_CENTER.venueId||!a?.id||!b?.id||a.id===b.id)return null;
   const [learner,teacher]=active.get(a.id)?.mentorId===b.id?[a,b]:[b,a],slot=active.get(learner.id);
   if(slot?.mentorId!==teacher.id||minute<slot.start)return null;
   const lines=status(learner.id,slot).transcript.slice(-2);
   if(lines.length<2||lines[0].speakerId===lines[1].speakerId)return null;
   return {documented:true,lesson:true,delta:0,moment:'lecon:'+learner.id+':'+slot.started+':'+lines[1].stage,topic:'lecon:'+slot.module,
    lines:lines.map(({text,speakerId})=>({text,speakerId,listenerId:speakerId===teacher.id?learner.id:teacher.id}))};
  },
  get revision(){return revision;},
  center:()=>({...TRAINING_CENTER,operatorName:known(TRAINING_CENTER.operatorId)?name(TRAINING_CENTER.operatorId):null,
   open:currentMentors.size>0||active.size>0,buildingId:activeBuilding||[...active.values()][0]?.buildingId||null,mentors:mentors.filter(([,m])=>known(m.mentorId)).map(([module,m])=>({module,npcId:m.mentorId,name:name(m.mentorId),subject:m.name,present:currentMentors.has(m.mentorId),...WORKBOOK[module]})),
   trainees:[...active].map(([id,slot])=>status(id,slot))}),
  report(id){
   if(!known(id))return null;
   const r=certified.get(id),slot=active.get(id);
   return {session:slot?status(id,slot):null,checkpoint:!slot&&progress.has(id)?status(id,progress.get(id)):null,mentorLearning:audit.filter(e=>e.workbook&&e.mentorId===id).slice().reverse().map(e=>({...described(e).mentorLearning,minute:e.minute,module:e.module})),work:audit.filter(e=>e.npc===id&&e.workbook).slice().reverse().map(described),skills:Object.entries(r?.points||{}).map(([module,points])=>({module,name:modules[module].name,points})),completed:r?.last??null};
  },
  events:()=>audit.slice().reverse().map(described),
  snapshot:()=>({version:2,progress:[...progress.values()].map(e=>({...e})),certifications:Object.fromEntries([...certified].map(([id,r])=>[id,{last:r.last,points:{...r.points}}])),events:audit.map(e=>({...e}))})
 });
}
