// The two staffed civic desks are divisions of already modelled buildings.
// Browse anywhere; only authenticated in-world contact can confirm a transaction.
export const CIVIC_DESKS=Object.freeze({
 housing:Object.freeze({venue:'place',name:'Régie immobilière',staff:Object.freeze(['vega'])}),
 jobs:Object.freeze({venue:'ecole',name:'Centre de recrutement',staff:Object.freeze(['jade','freya','uma'])})
});
export const CINDY_JOB=Object.freeze({id:'registre-refuge',employer:'vega',venue:'place',role:'Préposée aux fournitures du refuge',start:1220,end:20,wage:8,duration:20,tutor:'vega',
 skills:'Lecture d’une étiquette, tri et tenue d’un relevé simple',description:'Vérifier le stock de provisions du refuge et isoler les caisses qui doivent être contrôlées.'});
const VISIT_TTL=1440, HOLD_TTL=120, MAX=1e8, LOG=64;
const time=m=>Number.isFinite(m)?Math.floor(m):NaN;
const at=m=>Number.isInteger(m)&&m>=0&&m<=MAX;
const actor=id=>typeof id==='string'&&/^[a-z][a-z0-9-]{0,48}$/.test(id);
const exact=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===k;
const getClock=m=>m%1440;
const liveShift=(m,s,e)=>s>e?getClock(m)>=s||getClock(m)<e:getClock(m)>=s&&getClock(m)<e;
const jobShiftKey=m=>Math.floor((m-CINDY_JOB.start)/1440);
const types=['visit','reserve','cancel','rent','buy','move','job-apply','job-offer','job-accept','job-decline','job-work','job-leave'];
const phases=['applied','offered','signed','declined','left'];
export function validateCivicOffices(s,{unit=actor,known=actor}={}){
 if(!exact(s,'housing,job,journal,primary,version')||s.version!==1||!(s.primary===null||unit(s.primary))||!Array.isArray(s.housing)||s.housing.length>6||
  !Array.isArray(s.journal)||s.journal.length>LOG||new Set(s.housing.map(r=>r?.id)).size!==s.housing.length)return false;
 if(!s.housing.every(r=>exact(r,'agent,created,hold,id,mode,visit,visited')&&unit(r.id)&&at(r.created)&&
  (r.agent===null||known(r.agent)&&CIVIC_DESKS.housing.staff.includes(r.agent))&&(r.visit===null||at(r.visit)&&r.visit>=r.created)&&
  (r.visited===null||at(r.visited)&&r.visit!==null&&r.visited>=r.visit)&&
  (r.hold===null?r.mode===null:at(r.hold)&&r.visited!==null&&r.hold>=r.visited&&['rent','buy'].includes(r.mode))))return false;
 if(s.job!==null&&(!exact(s.job,'agent,applied,offer,phase,shift,start')||!phases.includes(s.job.phase)||!at(s.job.applied)||
  !(s.job.agent===null||known(s.job.agent)&&CIVIC_DESKS.jobs.staff.includes(s.job.agent))||!(s.job.offer===null||at(s.job.offer)&&s.job.offer>=s.job.applied)||
  !(s.job.start===null||at(s.job.start)&&s.job.offer!==null&&s.job.start>s.job.offer)||!(s.job.shift===null||Number.isInteger(s.job.shift)&&s.job.shift>=0&&s.job.shift<=MAX)||
  (s.job.phase==='signed'&&s.job.start===null)))return false;
 return s.journal.every(r=>exact(r,'actor,cost,minute,target,type')&&known(r.actor)&&at(r.minute)&&types.includes(r.type)&&
  (r.target===CINDY_JOB.id||unit(r.target))&&Number.isInteger(r.cost)&&r.cost>=0&&r.cost<=400);
}
export function createCivicOffices({saved,listUnits=()=>[],getStaff,canPay,acquire,relocate,cityWage,onChange,onVisit,known=actor}={}){
 const unit=id=>listUnits(0).some(v=>v.id===id);
 const restore=validateCivicOffices(saved,{unit,known})?saved:null;
 const housing=(restore?.housing||[]).map(r=>({...r}));
 const journal=(restore?.journal||[]).map(r=>({...r}));
 let job=restore?.job?{...restore.job}:null,primary=restore?.primary??null,revision=0,locked=false,lastTick=-1,jobProgress=null;
 const row=id=>housing.find(r=>r.id===id), listing=(id,m)=>listUnits(m).find(x=>x.id===id);
 const staff=(kind,m)=>{const r=getStaff?.(kind,m);return CIVIC_DESKS[kind].staff.includes(r)&&known(r)?r:null;};
 const change=()=>{revision++;onChange?.();};
 const remember=(type,id,who,m,cost=0)=>{journal.push({type,target:id,actor:who,minute:m,cost});if(journal.length>LOG)journal.shift();change();};
 const fail=reason=>({ok:false,reason});
 function approveVisit(r,m,who){
  r.agent=who;r.visit=m;remember('visit',r.id,who,m);onVisit?.({...r});
 }
 function requestVisit(id,raw,onSite=false){
  const m=time(raw),l=listing(id,m);let r=row(id);
  if(!at(m)||!l||l.status==='owned')return fail('unavailable');
  if(canVisit(id,m))return {ok:true,existing:true,ready:true};
  // A visit key and a signed-at-desk reservation expire independently.
  // A stale request button cannot overwrite a reservation still in force.
  if(r?.hold!=null&&m<r.hold)return fail('active-reservation');
  const existing=r?.visit===null&&m>=r.created&&m-r.created<2*VISIT_TTL;
  if(!existing){
   if(r)housing.splice(housing.indexOf(r),1);
   r={id,created:m,agent:null,visit:null,visited:null,hold:null,mode:null};
   housing.push(r);
  }
  const who=onSite===true?staff('housing',m):null;
  if(who)approveVisit(r,m,who);else if(!existing)change();
  return {ok:true,existing,ready:!!who};
 }
 function canVisit(id,raw){const r=row(id),m=time(raw);return at(m)&&r?.visit!=null&&m>=r.visit&&m-r.visit<VISIT_TTL;}
 function arrive(id,raw){
  const m=time(raw),r=row(id);if(!canVisit(id,m)||r.visited!==null)return false;
  r.visited=m;change();return true;
 }
 function reserve(id,mode,raw,onSite){
  const m=time(raw),r=row(id),unitData=listing(id,m),who=staff('housing',m);
  if(!at(m)||!r||!unitData||unitData.status==='owned'||!['rent','buy'].includes(mode))return fail('unavailable');
  if(!onSite||!who)return fail('desk');
  if(r.visited===null||!canVisit(id,m))return fail('visit');
  if(r.hold!==null&&m<r.hold)return fail('duplicate');
  if(canPay?.(mode==='rent'?unitData.rent:unitData.price)!==true)return fail('funds');
  r.mode=mode;r.hold=m+HOLD_TTL;remember('reserve',id,who,m);return {ok:true,until:r.hold,mode};
 }
 function finish(id,mode,raw,onSite){
  const m=time(raw),r=row(id),who=staff('housing',m);
  if(!at(m)||!onSite||!who)return fail('desk');
  if(!r||r.hold===null||m>=r.hold||r.mode!==mode||locked)return fail('reservation');
  locked=true;
  try{
   const result=acquire?.(id,mode,m);if(result?.ok!==true)return result||fail('funds');
   housing.splice(housing.indexOf(r),1);primary??=id;remember(mode,id,who,m,result.cost||0);
   return {...result,agent:who};
  }finally{locked=false;}
 }
 function renew(id,expectedUntil,raw,onSite){
  const m=time(raw),l=listing(id,m),who=staff('housing',m);
  if(!at(m)||!onSite||!who)return fail('desk');
  if(locked||l?.status!=='rented'||l.until!==expectedUntil)return fail('reservation');
  locked=true;
  try{
   const r=acquire?.(id,'rent',m);if(r?.ok!==true)return r||fail('funds');
   remember('rent',id,who,m,r.cost||0);return r;
  }finally{locked=false;}
 }
 function cancel(id,raw){
  const m=time(raw),r=row(id);if(!at(m)||!r)return false;
  housing.splice(housing.indexOf(r),1);if(r.agent)remember('cancel',id,r.agent,m);else change();return true;
 }
 function move(from,to,raw,onSite){
  const m=time(raw),who=staff('housing',m);if(!at(m)||!who||!onSite||locked)return fail('desk');
  locked=true;
  try{
   const r=relocate?.({from,to,minute:m});if(r?.ok!==true)return r||fail('capacity');
   const old=row(from);if(old&&r.released)housing.splice(housing.indexOf(old),1);
   primary=to;remember('move',to,who,m);return r;
  }finally{locked=false;}
 }
 function apply(raw){const m=time(raw);if(!at(m)||job&&!['declined','left'].includes(job.phase))return fail('duplicate');
  job={phase:'applied',applied:m,agent:null,offer:null,start:null,shift:null};change();return {ok:true};}
 function trial({minute:raw,onSite,proof}={}){
  const m=time(raw),who=staff('jobs',m);
  if(!job||job.phase!=='applied'||!at(m)||!onSite||!who)return fail('desk');
  // A simple stock-handling audition. No inference of advanced professional skills.
  if(proof!=='separate-check-lot')return fail('practice');
  job.phase='offered';job.offer=m;job.agent=who;remember('job-offer',CINDY_JOB.id,who,m);
  return {ok:true};
 }
 function decide({minute:raw,onSite,accept}={}){
  const m=time(raw),who=staff('jobs',m);
  if(!job||job.phase!=='offered'||!at(m)||!onSite||!who||typeof accept!=='boolean')return fail('desk');
  if(accept&&canPay?.(0,CINDY_JOB.wage)!==true)return fail('budget');
  job.phase=accept?'signed':'declined';job.start=accept?1440*(Math.floor(m/1440)+1)+CINDY_JOB.start:null;
  remember(accept?'job-accept':'job-decline',CINDY_JOB.id,who,m);return {ok:true,start:job.start};
 }
 function quit(raw,onSite){
  const m=time(raw),who=staff('jobs',m);if(!at(m)||!onSite||!who||job?.phase!=='signed')return false;
  job.phase='left';jobProgress=null;remember('job-leave',CINDY_JOB.id,who,m);return true;
 }
 function tick({minute:raw,active,onShift=false}={}){
  const m=time(raw);
  if(!at(m)||!active){lastTick=-1;jobProgress=null;return;}
  if(m===lastTick)return;
  let contiguous=lastTick>=0&&m-lastTick===1;lastTick=m;
  for(const r of housing){
   if(r.visit!==null||m<r.created||m-r.created>=2*VISIT_TTL||listing(r.id,m)?.status==='owned')continue;
   const who=staff('housing',m);if(!who)continue;
   approveVisit(r,m,who);
  }
  if(job?.phase!=='signed'||m<job.start||!liveShift(m,CINDY_JOB.start,CINDY_JOB.end)||!onShift||staff('housing',m)!==CINDY_JOB.tutor){jobProgress=null;return;}
  const key=jobShiftKey(m);if(!jobProgress||jobProgress.key!==key||!contiguous)jobProgress={key,minutes:0};
  else jobProgress.minutes=Math.min(CINDY_JOB.duration,jobProgress.minutes+1);
 }
 function shiftView(raw,onSite){
  const m=time(raw);
  const state=job?.phase!=='signed'||!at(m)||m<job.start||!liveShift(m,CINDY_JOB.start,CINDY_JOB.end)?'closed':
   !onSite?'offsite':job.shift===jobShiftKey(m)?'paid':
   staff('housing',m)!==CINDY_JOB.tutor?'waiting':
   jobProgress?.key===jobShiftKey(m)?'working':'ready';
  return {state,minutes:state==='working'?jobProgress.minutes:0};
 }
 function collect(raw,onSite,proof){
  const m=time(raw),who=staff('housing',m);
  if(locked||job?.phase!=='signed'||!at(m)||!onSite||who!==CINDY_JOB.tutor||m<job.start||!liveShift(m,CINDY_JOB.start,CINDY_JOB.end)||
   !jobProgress||jobProgress.minutes<CINDY_JOB.duration||job.shift===jobProgress.key||jobProgress.key!==jobShiftKey(m))return fail('shift');
  if(proof!=='stock-count-verified')return fail('practice');
  locked=true;
  try{
   if(cityWage?.(CINDY_JOB.wage,who,m)!==true)return fail('budget');
   job.shift=jobProgress.key;remember('job-work',CINDY_JOB.id,who,m,CINDY_JOB.wage);return {ok:true,wage:CINDY_JOB.wage};
  }finally{locked=false;}
 }
 return {requestVisit,canVisit,arrive,reserve,finish,renew,cancel,move,apply,trial,decide,quit,tick,collect,shiftView,
  get primary(){return primary;},get revision(){return revision;},get job(){return job?{...job,workMinutes:jobProgress?.minutes||0}:null;},
  housing:id=>row(id)?{...row(id)}:null,
  journal:()=>journal.map(r=>({...r})).reverse(),
  snapshot:()=>({version:1,primary,housing:housing.map(r=>({...r})),job:job?{...job}:null,journal:journal.map(r=>({...r}))})};
}
