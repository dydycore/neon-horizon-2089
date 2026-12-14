// Intentions are not results. Verify visits, station time, exams and social
// exchanges in the world; no dialogue or model can award its own progress.
import {RESIDENT_GOAL_CATALOG} from './resident-goal-catalog.js';
import {RESIDENT_GOAL_ADDITIONS} from './resident-goal-additions.js';
import {CIVIC_PATHS} from './city-contribution-paths.js';
const horizons=['Court terme','Moyen terme','Long terme'];
const day=1440,maxMinute=1e8;
const activities=new Set(['visit','practice','study','contact']);
const suitable=n=>n&&!n.held&&!n.busy&&!n.sleeping&&n.energy>=38&&n.hunger<=60&&(n.toilet??0)<=62;
const settled=n=>suitable(n)&&!n.walking&&!n.route?.length;
const free=p=>p?.kind==='leisure'&&!p.meetingId&&!p.communityDuty;
const eligibleActivity=p=>['work','leisure','errand'].includes(p?.kind);
const isInt=x=>Number.isInteger(x)&&x>=0&&x<=maxMinute;
function hash(id){let v=0;for(const c of id)v=(Math.imul(v,31)+c.charCodeAt(0))>>>0;return v;}
const legacyTracks=['short-core','medium-core','long-core'];
const trackNames=['short-a','short-b','short-c'];
const catalog=new Map(),legacy=new Map();
for(const [id,g] of Object.entries(RESIDENT_GOAL_CATALOG)){
 const add=RESIDENT_GOAL_ADDITIONS[id],groups=[
  [g[0],...(add?.short||[])],[g[1],...(add?.medium?[add.medium]:[])],[g[2]]
 ];
 let index=0;
 const plans=groups.flatMap((group,h)=>group.map((goal,i)=>{
  const track=i===0?legacyTracks[h]:h===0?trackNames[i-1]:'medium-a';
  return {id:track,horizon:h,title:goal.title,steps:goal.steps.map((s,step)=>({...s,track,step,index:index++,horizon:h,title:goal.title}))};
 }));
 catalog.set(id,plans);legacy.set(id,plans.filter(p=>legacyTracks.includes(p.id)).flatMap(p=>p.steps));
}
const plansFor=id=>catalog.get(id)||[];
const byTrack=(id,track)=>plansFor(id).find(p=>p.id===track);
const maxRows=[...catalog.values()].reduce((sum,plans)=>sum+plans.reduce((n,p)=>n+p.steps.length,0),0);
const exact=(o,keys)=>o&&Object.keys(o).sort().join(',')===keys;
function rowKey(id,track){return id+':'+track;}
function gates(id,p,latest){
 if(!p.horizon)return 0;
 // A single finished project at the preceding horizon suffices. The other
 // tracks keep their progress and cannot block the next horizon.
 let unlock=Infinity;
 for(const earlier of plansFor(id)){
  if(earlier.horizon!==p.horizon-1)continue;
  const e=latest.get(rowKey(id,earlier.id));
  if(e?.step===earlier.steps.length-1)unlock=Math.min(unlock,e.minute+p.horizon*day);
 }
 return unlock;
}
function firstDue(id,p,latest){
 const row=latest.get(rowKey(id,p.id));
 return row?row.minute+30:gates(id,p,latest);
}
export function residentGoalsCatalog(id){
 return plansFor(id).map(g=>({id:g.id,horizon:horizons[g.horizon],title:g.title,steps:g.steps.map(s=>({...s}))}));
}
export function residentGoalIntentAt(id,index){
 const s=isInt(index)&&plansFor(id).flatMap(p=>p.steps).find(s=>s.index===index);
 return s?{label:s.label,place:s.place,index:s.index}:null;
}
export function validateResidentLifeGoals(save,known){
 if(!exact(save,'rows,version')||![1,2].includes(save.version)||!Array.isArray(save.rows)||save.rows.length>maxRows)return false;
 const latest=new Map(),lastMinute=new Map();
 for(const e of save.rows){
  if(!exact(e,save.version===1?'id,minute,step':'id,minute,step,track')||!known(e.id)||!isInt(e.minute)||!isInt(e.step))return false;
  if(save.version===1){
   const wanted=legacy.get(e.id)?.[e.step],before=latest.get(e.id);
   if(!wanted||e.step!==(before?before.step+1:0)||before&&e.minute<before.minute+(wanted.step===0?wanted.horizon*day:30))return false;
   latest.set(e.id,e);
  }else{
   const p=byTrack(e.id,e.track),key=rowKey(e.id,e.track),before=latest.get(key);
   if(!p||e.step>=p.steps.length||e.step!==(before?before.step+1:0)||e.minute<firstDue(e.id,p,latest)||
      e.minute<=(lastMinute.get(e.id)??-1))return false;
   latest.set(key,e);lastMinute.set(e.id,e.minute);
  }
 }
 return true;
}
export function createResidentLifeGoals({residents=[],places={},saved,baseAt,venueOpen,trainingAvailable,contactAvailable,onProgress,linkedCivic=false}={}){
 const cast=new Map(residents.map(n=>[n.id,n]));
 const rows=validateResidentLifeGoals(saved,id=>cast.has(id))?saved.rows.map(e=>{
  if(saved.version===2)return {...e};
  const s=legacy.get(e.id)[e.step];return {...e,step:s.step,track:s.track};
 }):[];
 const latest=new Map(rows.map(e=>[rowKey(e.id,e.track),e])),lastMinute=new Map(rows.map(e=>[e.id,e.minute]));
 const sample=new Map(),blocked=new Map(),chosen=new Map(),attempted=new Map();
 let clock=null,revision=0;
 function preparation(id){
  const path=CIVIC_PATHS[id],p=path&&byTrack(id,path.track);
  if(!p)return null;
  const rec=latest.get(rowKey(id,p.id));
  return {...path,title:p.title,minute:rec?.step===p.steps.length-1?rec.minute:null};
 }
 function dueFor(id,p){
  const normal=firstDue(id,p,latest);
  if(!linkedCivic||p.horizon!==2||latest.has(rowKey(id,p.id)))return normal;
  const built=preparation(id)?.minute;
  return Number.isInteger(built)?Math.max(normal,built+2*day):Infinity;
 }
 const allNext=(id,m)=>plansFor(id).map(p=>{
  const row=latest.get(rowKey(id,p.id)),step=p.steps[(row?.step??-1)+1];
  return step?{...step,due:dueFor(id,p),previous:row?.minute??-1}:null;
 }).filter(s=>s&&s.due<=m)
 .sort((a,b)=>{
  // Start with a small familiar goal; once unlocked, give deeper work a fair
  // turn instead of exhausting every short goal first.
  return a.previous-b.previous||b.horizon-a.horizon||a.index-b.index;
 });
 const owner=(n,s)=>!n.plan?.goalTrack||n.plan.goalTrack===s.track&&n.plan.goalTrackStep===s.step;
 const hasOpenBlock=(id,s,m)=>blocked.get(rowKey(id,s.track))?.until>m;
 function noteBlock(id,s,m,reason){blocked.set(rowKey(id,s.track),{reason,until:m+120});}
 function mark(id,s,m){
  m=Math.floor(m);if(m< s.due||m<=(lastMinute.get(id)??-1))return false;
  const e={id,minute:m,step:s.step,track:s.track},key=rowKey(id,s.track);
  if(s.step!==(latest.get(key)?.step??-1)+1)return false;
  rows.push(e);latest.set(key,e);lastMinute.set(id,m);sample.delete(id);blocked.delete(key);chosen.delete(id);revision++;
  onProgress?.({...s,...e});return true;
 }
 const outingKey=(p,s)=>p.key+'|objectif:'+s.track+':'+s.step;
 function route(n,p,m){
  if(!n||!free(p)||!suitable(n))return null;
  const options=allNext(n.id,m);
  if(!options.length)return null;
  let retained=options.find(s=>n.plan?.goalTrack===s.track&&n.plan.goalTrackStep===s.step&&n.plan.key===outingKey(p,s));
  if(!retained){
   const old=chosen.get(n.id);if(old?.slot===p.key)retained=options.find(s=>s.track===old.track&&s.step===old.step);
  }
  if(!retained&&Math.floor(m/day)%3!==hash(n.id)%3)return null;
  const tried=s=>attempted.get(rowKey(n.id,s.track))??-1;
  const ordered=options.filter(s=>s!==retained).sort((a,b)=>tried(a)-tried(b));
  if(retained)ordered.unshift(retained);
  for(const s of ordered){
   if(!Object.hasOwn(places,s.place)||hasOpenBlock(n.id,s,m))continue;
   const dest=places[s.place],est=Math.min(83,Math.max(22,Math.ceil(Math.hypot(n.x-dest.x,n.z-dest.z)*.65+18)||35));
   const duration=s.kind==='study'?24:s.kind==='practice'?12:s.kind==='contact'?10:5;
   const same=s===retained&&n.plan?.key===outingKey(p,s)&&n.plan.goalTrack===s.track&&n.plan.goalTrackStep===s.step;
   if(!same&&baseAt?.(n.id,m+est+duration)?.key!==p.key)continue;
   if(venueOpen?.(s.place,m+(same?0:est)+duration)===false){noteBlock(n.id,s,m,'Lieu fermé au créneau disponible');continue;}
   if(s.kind==='study'&&trainingAvailable?.(s.module,s.place)===false){noteBlock(n.id,s,m,'Module de formation indisponible');continue;}
   if(s.kind==='contact'&&contactAvailable?.(s.partner,s.place,m+(same?0:est),n.id)===false){
    noteBlock(n.id,s,m,'Le partenaire n’est pas disponible');continue;
   }
   if(chosen.get(n.id)?.slot!==p.key||chosen.get(n.id)?.track!==s.track)attempted.set(rowKey(n.id,s.track),Math.floor(m));
   chosen.set(n.id,{track:s.track,step:s.step,slot:p.key});
   return {...p,place:s.place,key:outingKey(p,s),directorTag:'visit',outdoor:false,serviceInterior:true,
    label:'Se rend '+(s.place==='ecole'?'à l’école':'au lieu prévu')+' pour avancer son projet',
    ...(s.kind==='study'?{trainingModule:s.module}:{}),goalStep:s.kind,goalTrack:s.track,goalTrackStep:s.step,
    ...(s.kind==='contact'?{goalPartner:s.partner}:{})};
  }
  chosen.delete(n.id);
  return null;
 }
 function advance({minute:m,locate,station,paused=false}={}){
  if(paused||!Number.isFinite(m)||m<0||m>maxMinute||typeof locate!=='function'){sample.clear();clock=null;return;}
  if(clock!==null&&m>=clock&&m-clock<1){
   // Keep the slow accrual cadence, but do not bridge a short interruption
   // between its samples. Only already active proofs are checked here.
   for(const [id,proof] of sample){
    const n=cast.get(id),p=n?.plan;
    if(!settled(n)||!eligibleActivity(p)||p.key!==proof.planKey||p.place!==proof.venue||
       venueOpen?.(proof.venue,m)===false){sample.delete(id);continue;}
    const at=locate(n);
    if(at?.type!=='venue'||at.buildingId!==proof.building||at.venueId!==proof.venue||
       proof.kind==='practice'&&station?.(n,at)!==true)sample.delete(id);
   }
   return;
  }
  const dt=clock!==null&&m>clock&&m-clock<=4?m-clock:0;clock=m;
  if(!dt)sample.clear();
  for(const n of cast.values()){
   if(!settled(n)||!eligibleActivity(n.plan)||venueOpen?.(n.plan.place,m)===false){sample.delete(n.id);continue;}
   const candidates=allNext(n.id,m).filter(s=>s.place===n.plan.place&&owner(n,s)&&(s.kind==='visit'||s.kind==='practice'));
   if(!candidates.length){sample.delete(n.id);continue;}
   const at=locate(n);
   if(at?.type!=='venue'||at.venueId!==n.plan.place||!at.buildingId){sample.delete(n.id);continue;}
   const s=candidates.find(s=>s.kind==='visit'||station?.(n,at)===true);
   if(!s){sample.delete(n.id);continue;}
   const key=n.plan.key+':'+at.buildingId+':'+s.track+':'+s.step,old=sample.get(n.id);
   const elapsed=old?.key===key?old.elapsed+dt:0;
   if(elapsed>=(s.kind==='practice'?6:2))mark(n.id,s,m);
   else sample.set(n.id,{key,elapsed,planKey:n.plan.key,building:at.buildingId,venue:at.venueId,kind:s.kind});
  }
 }
 function graduate(e){
  const n=cast.get(e?.npc);
  if(!n||e.verified!==true||e.xp!==1||!isInt(e.started)||!isInt(e.minute)||e.started>e.minute||
     e.started<=(lastMinute.get(n.id)??-1))return false;
  const s=allNext(n.id,e.started).find(s=>s.kind==='study'&&e.module===s.module&&owner(n,s));
  return s?mark(n.id,s,e.minute):false;
 }
 function contactIntent(actor,partner,place,minute){
  const n=cast.get(actor);
  if(!n||!cast.has(partner)||partner===actor||!Number.isFinite(minute)||venueOpen?.(place,minute)===false)return null;
  return allNext(actor,minute).find(s=>s.kind==='contact'&&partner===s.partner&&place===s.place&&owner(n,s))||null;
 }
 function contact(e){
  const n=cast.get(e?.actor);
  if(!n||!cast.has(e.partner)||e.partner===n.id||e.completed!==true||!isInt(e.minute))return false;
  const s=contactIntent(n.id,e.partner,e.place,e.minute);
  return s&&(e.track===undefined||e.track===s.track&&e.step===s.step)?mark(n.id,s,e.minute):false;
 }
 function focus(id,open,m){
  const active=cast.get(id)?.plan,possible=open.filter(s=>!hasOpenBlock(id,s,m));
  return possible.find(s=>active?.goalTrack===s.track&&active.goalTrackStep===s.step)||
   possible.find(s=>chosen.get(id)?.track===s.track)||possible[0]||open[0]||null;
 }
 function report(id,m){
  const definitions=plansFor(id);if(!definitions.length)return null;
  const options=allNext(id,m),s=focus(id,options,m),current=[];
  const plan=definitions.map(p=>{
   const row=latest.get(rowKey(id,p.id)),next=(row?.step??-1)+1;
   const ready=p.steps.length>next&&dueFor(id,p)<=m;
   const block=blocked.get(rowKey(id,p.id));
   if(ready&&block?.until>m)current.push({track:p.id,title:p.title,reason:block.reason});
   return {id:p.id,horizon:horizons[p.horizon],title:p.title,status:p.steps.length===next?'done':ready?(block?.until>m?'blocked':'available'):'later',
    steps:p.steps.map(t=>({...t,state:t.step<next?'done':t.step===next?'next':'later'}))};
  });
  return {plan,preparation:preparation(id),next:s&&{...s,available:!hasOpenBlock(id,s,m)},
   done:plan.reduce((n,p)=>n+p.steps.filter(s=>s.state==='done').length,0),
   total:plan.reduce((n,p)=>n+p.steps.length,0),blocked:current[0]?.reason??null,blockedTracks:current};
 }
 return Object.freeze({route,advance,graduate,contact,contactIntent,report,preparation,
  get revision(){return revision;},
  summary(m){const pending=[];let plans=0,residents=0,done=0,total=0;
   for(const n of cast.values()){const r=report(n.id,m);if(!r)continue;
    residents++;plans+=r.plan.length;done+=r.done;total+=r.total;
    pending.push(...r.blockedTracks.map(e=>({...e,id:n.id})));
   }
   return {plans,residents,done,total,pending};},
  tomorrowIntent(id,m){
   if(!Number.isFinite(m))return null;
   const tomorrow=(Math.floor(m/day)+1)*day+13*60;
   const options=allNext(id,tomorrow),s=focus(id,options,tomorrow);
   return s?residentGoalIntentAt(id,s.index):null;
  },
  currentIntent(id,m){const s=focus(id,allNext(id,m),m);return s&&!hasOpenBlock(id,s,m)?residentGoalIntentAt(id,s.index):null;},
  snapshot:()=>({version:2,rows:rows.map(r=>({...r}))})
 });
}
export function validGoalCatalog(cast,places){
 const ids=[...catalog.keys()],known=new Set(cast.map(n=>n.id));
 const titles=ids.flatMap(id=>plansFor(id).map(g=>g.title));
 return ids.length===known.size&&Object.keys(RESIDENT_GOAL_ADDITIONS).length===known.size&&ids.every(id=>known.has(id)&&Object.hasOwn(RESIDENT_GOAL_ADDITIONS,id))&&
  new Set(titles).size===titles.length&&ids.every(id=>{
   const plans=plansFor(id);
   const counts=horizons.map((_,i)=>plans.filter(p=>p.horizon===i).length);
   return [3,4].includes(counts[0])&&counts[1]===2&&counts[2]===1&&plans.every(g=>
    typeof g.title==='string'&&g.title.trim()&&g.steps.length>=2&&g.steps.length<=4&&g.steps.every(s=>activities.has(s.kind)&&Object.hasOwn(places,s.place)&&
     typeof s.label==='string'&&s.label.trim()&&(s.kind!=='study'||(s.place==='ecole'&&['access','archive','repair'].includes(s.module)))&&
     (s.kind!=='contact'||s.partner!==id&&known.has(s.partner))));
  });
}
