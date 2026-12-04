export const API_DIALOGUE_LIMITS=Object.freeze({total:200,neighbours:50,minNeighbourInterval:24});
const LABEL='neon-horizon-api-counter-v1';
const zero=month=>({month,total:0,neighbours:0});
const monthKey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
export function createGameAPIBudget({storage,now=()=>new Date(),locks,monthlyCap=true}={}){
 function read(){
  const current=monthKey(now());
  const stored=storage.getItem(LABEL),value=stored?JSON.parse(stored):null;
  if(value?.month!==current)return zero(current);
  if(!Number.isInteger(value.total)||!Number.isInteger(value.neighbours)||value.neighbours<0||value.total<value.neighbours)throw Error('quota invalide');
  return value;
 }
 function take(neighbour,active){
  if(active&&active()!==true)return false;
  try{
   const a=read();
   if(monthlyCap&&(a.total>=API_DIALOGUE_LIMITS.total||neighbour&&a.neighbours>=API_DIALOGUE_LIMITS.neighbours))return false;
   a.total++;if(neighbour)a.neighbours++;
   storage.setItem(LABEL,JSON.stringify(a));
   return true;
  }catch{return !monthlyCap;}
 }
 return {take:(neighbour,active)=>locks?.request?locks.request(LABEL,()=>take(neighbour,active)).catch(()=>!monthlyCap&&(!active||active()===true)):Promise.resolve(take(neighbour,active)),read:()=>{try{return read();}catch{return null;}}};
}

// Spoken scenes get the first slot. A standalone thought may reserve a
// later slot, from the same shared cadence, when someone can reflect.
export function createNeighbourAICadence({interval=API_DIALOGUE_LIMITS.minNeighbourInterval}={}){
 let first=null,last=-Infinity,spoken=-Infinity,solo=-Infinity;
 return Object.freeze({
  preferThought(now){return first!==null&&now-last>=interval&&now-Math.max(first,solo)>=3*interval;},
  take(now,{thought=false}={}){
   if(!Number.isFinite(now))return false;
   first??=now;
   if(now-last<interval)return false;
   if(thought&&(now-first<interval||now-spoken<interval||now-solo<3*interval))return false;
   last=now;if(thought)solo=now;else spoken=now;
   return true;
  }
 });
}

// This is a local readout of provider token counters, not expenses or a
// replacement for the provider's usage dashboard. No prompt or ID is stored.
export const validProviderModel=model=>typeof model==='string'&&/^(?:gpt-[a-z0-9.-]{1,60}|o[1-9][a-z0-9.-]{0,60})$/.test(model);
export function createProviderUsageReadout({storage,locks,now=()=>new Date()}={}){
 const key=LABEL+'-provider-v1',seen=new WeakSet();
 const names=['dialogue','neighbours','god'];
 const clean=()=>({observed:0,unknown:0,input:0,output:0});
 const count=v=>Number.isSafeInteger(v)&&v>=0;
 function read(){
  const month=monthKey(now()),blank={month,lanes:Object.fromEntries(names.map(n=>[n,clean()])),latest:{}};
  try{
   const v=JSON.parse(storage.getItem(key)??'null');
   return v?.month===month&&Object.keys(v.lanes??{}).sort().join(',')==='dialogue,god,neighbours'&&names.every(n=>Object.keys(v.lanes?.[n]??{}).sort().join(',')==='input,observed,output,unknown'&&
    Object.values(v.lanes[n]).every(count))?{...blank,lanes:v.lanes,latest:Object.fromEntries(names.flatMap(n=>{
    const sample=v.latest?.[n];return validProviderModel(sample?.model)&&count(sample.ms)&&sample.ms<=60000?[[n,{model:sample.model,ms:sample.ms}]]:[];
   }))}:blank;
  }catch{return blank;}
 }
 function ingest(lane,response){
  if(!names.includes(lane)||!response?.headers||seen.has(response))return Promise.resolve(false);
  const status=response.headers.get('X-Neon-Usage');
  if(!['observed','unknown'].includes(status))return Promise.resolve(false);
  const token=name=>{const x=response.headers.get(name);return typeof x==='string'&&/^\d{1,7}$/.test(x)&&Number(x)<=1000000?Number(x):null;};
  const input=token('X-Neon-Input-Tokens'),output=token('X-Neon-Output-Tokens'),known=status==='observed'&&input!==null&&output!==null;
  const observedModel=response.headers.get('X-Neon-Response-Model'),msRaw=response.headers.get('X-Neon-Response-Ms');
  const sample=validProviderModel(observedModel)&&typeof msRaw==='string'&&/^\d{1,5}$/.test(msRaw)&&Number(msRaw)<=60000?{model:observedModel,ms:Number(msRaw)}:null;
  seen.add(response);
  const write=()=>{
   try{
    const state=read(),r=state.lanes[lane];
    if(known){r.observed++;r.input+=input;r.output+=output;}else r.unknown++;
    if(sample)state.latest[lane]=sample;
    if(!Object.values(r).every(count))return false;
    storage.setItem(key,JSON.stringify(state));return true;
   }catch{return false;}
  };
  return locks?.request?locks.request(key,write).catch(()=>false):Promise.resolve(write());
 }
 return Object.freeze({read,ingest});
}


// Only a confirmed upstream spend limit pauses paid attempts in this tab.
// Other keys may belong to a different project or organization.
export function createProviderSpendGate(){
 const lanes=['dialogue','neighbours','god'],blocked=new Map();
 return Object.freeze({
  status:lane=>blocked.get(lane)||null,
  apply(lane,response,sources){
   const scope=response?.headers?.get('X-Neon-Spend-Limit');
   if(response?.status!==429||!['project','organization'].includes(scope)||!lanes.includes(lane))return false;
   blocked.set(lane,scope);
   if(sources?.[lane]==='shared')for(const other of lanes)if(sources[other]==='shared')blocked.set(other,scope);
   return true;
  }
 });
}
