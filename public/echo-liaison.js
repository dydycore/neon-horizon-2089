// Two direct, session-scoped deliveries. No free text, network, stock writes,
// or transient receipts persisted as if they were long-term evidence.
const checks=new Set(['traitement','reserve_vide','disponible']);
const verdicts=new Set(['refuge','réseau','à_recontrôler']);
const whole=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const maxAge=5;
export function createEchoLiaison({context,angel,god}={}){
 let last=null,serial=0;
 function scope(){
  const s=context?.();
  return s?.owned&&whole(s.minute,0,1e8)&&whole(s.cycle,1,1e8)&&typeof s.release==='string'?s:null;
 }
 function latest(s){
  return s&&last&&last.cycle===s.cycle&&last.release===s.release&&s.minute>=last.minute&&s.minute-last.minute<=maxAge?last:null;
 }
 function consultWater(signal){
  const s=scope();
  if(!s||!s.active||!whole(signal?.raw,0,240)||!whole(signal?.potable,0,96))return null;
  const prev=latest(s);
  if(prev?.minute===s.minute&&prev.observed.raw===signal.raw&&prev.observed.potable===signal.potable)return prev.god.verdict;
  const {minute,cycle,release}=s;
  const observed=Object.freeze({raw:signal.raw,potable:signal.potable});
  const envelope=Object.freeze({id:'echo-eau-'+(++serial),sender:'echo',subject:'reserve-eau',minute,cycle,release,observed});
  const a=angel?.(envelope);
  const finding=a?.id===envelope.id&&checks.has(a.finding)?a.finding:null;
  const g=god?.(envelope,finding);
  const verdict=g?.id===envelope.id&&verdicts.has(g.verdict)?g.verdict:null;
  last={id:envelope.id,minute,cycle,release,observed,
   angel:{status:finding?'constat':'non confirmé',finding},god:{status:verdict?'décision':'non confirmée',verdict}};
  return verdict;
 }
 function privateView(role){
  const r=latest(scope());
  if(!r||(role!=='god'&&role!=='angel'))return null;
  return {id:r.id,minute:r.minute,sender:'Écho',...r[role]};
 }
 return Object.freeze({consultWater,privateView});
}

// A clean depletion is a supply request, not evidence of a faulty pump.
// Observe consecutive played minutes: no offline catch-up, no duplicate.
export function createEchoWaterWatch({read,askGod}={}){
 let previous=null,start=null,notified=false;
 return function observe(minute,active){
  if(!active||!whole(minute,0,1e8)){previous=start=null;return false;}
  const w=read?.();
  if(!whole(w?.raw,0,240)||!whole(w?.potable,0,96))return false;
  if(w.potable>0){
   previous=start=null;notified=false;
   return askGod?.({sender:'echo',subject:'eau-retour',minute})===true;
  }
  if(w.raw>0){previous=start=null;return false;}  // Treatment can still supply it.
  if(previous===minute)return false;
  if(previous===null||previous+1!==minute)start=minute;
  previous=minute;
  if(notified||minute-start<2)return false;
  notified=askGod?.({sender:'echo',subject:'eau-manque',minute})===true;
  return notified;
 };
}
