// One read-only projection for the resident screen, Firmament and God.
// Adapters must supply canon or observable game receipts, never chat logs,
// private player notes or inferences about health and relationships.
export const RESIDENT_DOSSIER_VERSION = 1;
const LIMIT = 240;
const key = v => typeof v === 'string' && /^[a-z][a-z0-9_-]{0,63}$/.test(v) ? v : null;
const clean = (v, size = LIMIT) => typeof v === 'string'
 ? (v.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,size).trim() || null) : null;
const clock = v => Number.isFinite(v) && v >= 0 ? Math.floor(v) : null;
const when = (v,m) => Number.isSafeInteger(v) && v >= 0 && m !== null && v<=m;
const list = x => Array.isArray(x) ? x : [];
const freeze = v => {
 if(v && typeof v==='object'){for(const x of Object.values(v))freeze(x);Object.freeze(v);}
 return v;
};
const nullable = v => v===null || (typeof v==='string' && !!v && clean(v)===v);
const shape = (v, names) => v && typeof v==='object' && !Array.isArray(v)
 && Object.keys(v).length===names.length && names.every(n=>Object.hasOwn(v,n));
const activityKinds = new Set(['public','private','unavailable','transit','unknown','venue','work','outdoors','open','closed','public-area','home','appointment','street','interior','paused','not-found','unconfirmed','moving','room']);
const hiddenKinds = new Set(['private','unavailable','unknown','home','paused','not-found','unconfirmed']);
const activityFields = ['kind','venueId','activity','planned'];
function publicActivity(raw, verified){
 if(!raw || !activityKinds.has(raw.kind))return null;
 if(hiddenKinds.has(raw.kind))return {kind:raw.kind,venueId:null,activity:null,planned:null};
 return {kind:raw.kind,venueId:key(raw.venueId),activity:clean(raw.activity ?? verified?.label),planned:clean(raw.planned)};
}
function evidence(rows,m){
 const seen=new Set();
 return list(rows).flatMap(o=>{
  const label=clean(o?.label);
  if(!label || !when(o.minute,m) || o.verified===false || o.planned===true)return [];
  const type=key(o.type);
  return [{minute:o.minute,label,...(type?{type}:{})}];
 }).sort((a,b)=>b.minute-a.minute).filter(o=>{
  const k=o.minute+' '+o.label;
  if(seen.has(k))return false;
  seen.add(k);return true;
 }).slice(0,5);
}
function objective(p){
 if(!p || !key(p.id)||!clean(p.title))return null;
 return {id:p.id,horizon:clean(p.horizon),title:clean(p.title),status:key(p.status),steps:list(p.steps).filter(Boolean).slice(0,20).map(s=>({
  step:Number.isSafeInteger(s.step)?s.step:null,label:clean(s.label),kind:key(s.kind),place:clean(s.place),state:key(s.state)
 })).filter(s=>s.label)};
}
function planCheck(p,m){
 if(!p || !clean(p.title))return null;
 return {id:key(p.id)||key(p.track),track:key(p.track),title:clean(p.title),output:clean(p.output),signal:key(p.signal),minute:when(p.minute,m)?p.minute:null};
}
function relationFreeIntent(v){
 if(typeof v==='string')return clean(v);
 if(!v || v.private===true || v.public===false)return null;
 // Canonical intent adapters can localize place; do not expose a private place
 // or arbitrary extra data on the intent object.
 return clean(v.label);
}
function publicSkill(s){
 if(!s||!key(s.id)||!clean(s.label))return null;
 return {id:s.id,label:clean(s.label),level:Number.isSafeInteger(s.level)?s.level:null,
  xp:Number.isSafeInteger(s.xp)&&s.xp>=0?s.xp:null,rank:clean(s.rank),
  ...(s.custom===true?{custom:true,source:clean(s.source)}:{})};
}

export function createResidentDossiers({
 residents=[],loreFor=()=>null,activityFor=()=>null,goalsFor=()=>null,intentFor=()=>null,
 tomorrowFor=()=>null,evidenceFor=()=>[],contributionFor=()=>null,skillsFor=()=>[],workplaceFor=()=>null,availableFor
}={}){
 const cast=new Map(list(residents).filter(n=>key(n?.id)).map(n=>[n.id,n]));
 const identity=new Map([...cast].map(([id,n])=>[id,{
  id,name:clean(n.name),age:Number.isSafeInteger(n.age)&&n.age>=0?n.age:null,role:clean(n.role),personality:clean(n.personality)
 }]));
 function common(id,m){
  const profile=identity.get(id);if(!profile)return null;
  const c=contributionFor(id,m)||{};
  const available=availableFor ? availableFor(id,m) : activityFor(id,m);
  return {...profile,sector:clean(c.sector),contribution:clean(c.label??c.contribution),
   beneficiary:clean(c.recipient??c.beneficiary),proof:clean(c.proof),
   intent:relationFreeIntent(intentFor(id,m)),tomorrow:relationFreeIntent(tomorrowFor(id,m)),
   observations:evidence(evidenceFor(id,m),m),activity:publicActivity(available,
    availableFor && available && !hiddenKinds.has(available.kind)?activityFor(id,m):null)};
 }
 function read(id,minute){
  const m=clock(minute),b=common(id,m);if(!b)return null;
  const lore=loreFor(id,m)||{},g=goalsFor(id,m)||{},job=workplaceFor(id,m);
  const workplace=job?.venueId==='home'?null:key(job?.venueId);
  return freeze({...b,work:clean(lore.work)||b.role,workplace,currentJob:workplace?clean(job?.role):null,passion:clean(lore.passion),values:clean(lore.values),needs:clean(lore.needs),
   experience:clean(lore.formativeExperience??lore.experience,500),
   preparation:planCheck(g.preparation,m),goals:list(g.plan??g.goals).slice(0,15).map(objective).filter(Boolean),
   skills:list(skillsFor(id,m)).slice(0,20).map(publicSkill).filter(Boolean)});
 }
 function missionSummary(id,minute){
  const b=common(id,clock(minute));if(!b)return null;
  const {name,role,sector,contribution,beneficiary,intent,tomorrow,activity,observations}=b;
  return freeze({version:RESIDENT_DOSSIER_VERSION,id,name,role,sector,contribution,beneficiary,intent,tomorrow,activity,observations});
 }
 return Object.freeze({version:RESIDENT_DOSSIER_VERSION,read,missionSummary});
}

export function validateResidentDossierSummary(value,known,minute){
 const m=clock(minute);
 const acceptsId = id => typeof known==='function' ? known(id)===true
  : known instanceof Set || known instanceof Map ? known.has(id)
  : Array.isArray(known) && known.some(n=>id===(typeof n==='string'?n:n?.id));
 if(!shape(value,['version','id','name','role','sector','contribution','beneficiary','intent','tomorrow','activity','observations'])
  || value.version!==RESIDENT_DOSSIER_VERSION || !key(value.id) || !acceptsId(value.id)
  || !['name','role','sector','contribution','beneficiary','intent','tomorrow'].every(k=>nullable(value[k]))
  || !value.name || !value.role || !Array.isArray(value.observations) || value.observations.length>5)return false;
 const a=value.activity;
 if(a!==null && (!shape(a,activityFields) || !activityKinds.has(a.kind)
  || (a.venueId!==null && !key(a.venueId)) || !nullable(a.activity) || !nullable(a.planned)
  || (hiddenKinds.has(a.kind) && activityFields.slice(1).some(k=>a[k]!==null))))return false;
 return value.observations.every((o,i,rows)=>shape(o,Object.hasOwn(o??{},'type')?['minute','label','type']:['minute','label'])
  && when(o.minute,m) && !!o.label && nullable(o.label) && (!Object.hasOwn(o,'type')||!!key(o.type))
  && (!i||rows[i-1].minute>=o.minute));
}
