// Fictional embodied effects, not a blood alcohol measurement or advice.
// Only the event of a served glass may advance this model; time resolves
// pending absorption and recovery only while the simulation is active.
export const FERMENT_PRICE=4;
const PLAYER='player',max=1e8;
const finite=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
const keys=(x,k)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===k;
const moveFactors=[1,.97,.84,.65];
const hash=s=>[...s].reduce((a,c)=>Math.imul(a^c.codePointAt(0),16777619)>>>0,2166136261);
export function validateCityAlcohol(saved,known){
 return keys(saved,'people,version')&&saved.version===1&&Array.isArray(saved.people)&&saved.people.length<=64&&
 new Set(saved.people.map(p=>p?.id)).size===saved.people.length&&saved.people.every(p=>
 keys(p,'active,count,id,level,pending,venueKey')&&(p.id===PLAYER||known(p.id))&&finite(p.active,0,max)&&finite(p.level,0,100)&&
 finite(p.pending,0,100)&&p.level+p.pending<=100.0001&&Number.isInteger(p.count)&&p.count>=1&&p.count<=4&&
 typeof p.venueKey==='string'&&p.venueKey.length>0&&p.venueKey.length<=120);
}
export function createCityAlcohol({residents=[],saved,onChange}={}){
 const cast=new Map(residents.map(n=>[n.id,n])),restore=validateCityAlcohol(saved,id=>cast.has(id))?saved:null;
 const state=new Map((restore?.people||[]).map(p=>[p.id,{...p}]));
 let revision=0,last=null,bank=0;
 const stepFor=p=>p.level>=56?3:p.level>=35?2:p.level>=18?1:0;
 function stage(id=PLAYER){const p=state.get(id);return p?stepFor(p):0;}
 function report(id=PLAYER){
  const p=state.get(id),level=Math.round(p?.level||0),stage=p?stepFor(p):0;
  return {level,stage,pending:Math.round(p?.pending||0),label:['Sobre','Léger effet','Éméché','Ivre'][stage],
    moveFactor:moveFactors[stage],turnFactor:[1,1,.94,.82][stage]};
 }
 function check(id,key){
  if(id!==PLAYER&&!(cast.get(id)?.age>=18)||typeof key!=='string'||!key||key.length>120)return false;
  const p=state.get(id);
  return !p||p.pending+p.level<56&&p.active>=2&&(id===PLAYER||p.venueKey!==key||p.count<2);
 }
 function drink(id,key,minute){
  if(!check(id,key)||!finite(minute,0,max))return false;
  const prev=state.get(id),count=prev?.venueKey===key?Math.min(4,prev.count+1):1;
  const size=id===PLAYER?38:34+hash(id)%9;
  state.set(id,{id,level:prev?.level||0,pending:Math.min(size+(prev?.pending||0),100-(prev?.level||0)),active:0,count,venueKey:key});
  revision++;return true;
 }
 function select(n,minute,key){
  if(!n||!finite(minute,0,max)||!check(n.id,key)||hash(n.id)%4>=2||n.energy<30||n.hunger>78)return null;
  const prev=state.get(n.id);
  if(prev?.venueKey===key&&prev.count>=1&&(prev.active<12||hash(n.id+String(Math.floor(minute/1440)))%3===0))return null;
  return {kind:'ferment',round:prev?.venueKey===key?prev.count+1:1};
 }
 function advance(minute,{paused=false,elapsed}={}){
  if(paused||!finite(minute,0,max)){last=null;bank=0;return;}
  const delta=last===null?0:minute-last;last=minute;
  if(delta<=0||delta>.055&&!(Number.isFinite(elapsed)&&elapsed<=2&&Math.abs(delta-elapsed)<.05)){if(delta<0||delta>.055)bank=0;return;}
  bank+=delta;if(bank<.2)return;
  const dm=bank;bank=0;
  for(const [id,p] of state){
   if(p.active>240&&p.pending===0&&p.level===0)continue;
   const before=stepFor(p),shouldNotify=Math.floor(p.level);
   p.active=Math.min(max,p.active+dm);
   const absorption=Math.min(p.pending,7.8*dm);p.pending=Math.max(0,p.pending-absorption);
   p.level=Math.max(0,Math.min(100,p.level+absorption-.62*dm));
   const stage=stepFor(p);if(stage!==before)onChange?.({id,minute:Math.floor(minute),stage,before,...report(id)});
   if(shouldNotify!==Math.floor(p.level))revision++;
  }
 }
 return Object.freeze({advance,report,stage,motion:id=>moveFactors[stage(id)],drink,check,select,get revision(){return revision;},
  snapshot:()=>({version:1,people:[...state.values()].map(p=>({...p}))})});
}
