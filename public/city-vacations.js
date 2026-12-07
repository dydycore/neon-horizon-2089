// Leave is a real schedule change. Use observed staffing assignments and give
// workers leave only when a scheduled colleague can cover the original desk.
const DAY=1440,STEP=5,MINIMUM=80;
const mod=n=>((n%DAY)+DAY)%DAY;
export function createCityVacations({residents=[],planAt,reliefPlanAt=planAt,venues,careers}={}){
 const circle=residents.map(n=>n.id),cache=new Map();
 function roster(){return typeof venues==='function'?venues():venues;}
 function schedule(day){
  if(!Number.isInteger(day)||day<2||!circle.length||typeof planAt!=='function')return null;
  if(cache.has(day))return cache.get(day);
  const index=((day-2)*13)%circle.length,actual=roster()||{},offset=DAY*day;
  const cover=id=>{
   if(careers?.(id,offset)?.phase==='active')return null;
   const windows=[];let open=null,total=0,covered=0;
   for(let t=0;t<DAY;t+=STEP){
    const p=planAt(id,offset+t),v=actual[p?.place],works=p?.kind==='work';
    if(works)total++;
    // Outdoor work has no staffed desk to abandon. For indoors require that
    // someone else be rostered from the beginning through the end of the slot.
    const own=v?.roster?.some(r=>r.npcId===id);
    const relief=works&&(!v||v.automated||!own||v.roster.some(r=>r.npcId!==id&&r.blocks.some(b=>mod(t-b.start)<b.duration&&mod(t+STEP-1-b.start)<b.duration)&&
     Array.from({length:STEP},(_,i)=>offset+t+i).every(at=>{
      const duty=reliefPlanAt(r.npcId,at);return duty?.kind==='work'&&duty.place===p.place;
     })));
    if(relief){covered++;if(open===null)open=t;}
    if(!relief&&open!==null){if(t-open>=MINIMUM)windows.push([open,t]);open=null;}
   }
   if(open!==null&&DAY-open>=MINIMUM)windows.push([open,DAY]);
   if(total&&covered===total)return {id,start:0,end:DAY,full:true};
   if(!windows.length)return null;
   windows.sort(([a,b],[c,d])=>(d-c)-(b-a));
   const [start,end]=windows[0];return {id,start,end,full:false};
  };
  let pick=null;
  const ordered=[...circle.slice(index),...circle.slice(0,index)];
  for(const id of ordered){pick=cover(id);if(pick)break;}
  cache.set(day,pick);if(cache.size>4)cache.delete(cache.keys().next().value);return pick;
 }
 function route(n,base,minute){
  if(!base?.key||!['work','leisure'].includes(base.kind)||!Number.isFinite(minute)||base.meetingId)return null;
  const p=schedule(Math.floor(minute/DAY)),clock=mod(minute);
  if(p?.id!==n.id||clock<p.start||clock>=p.end)return null;
  const next=base.kind==='work'&&base.stage==='work-a'?'home':n.profile?.leisure||'home';
  const place=base.outdoor?base.place:next;
  return {...base,kind:'leisure',stage:'vacation',key:base.key+'|vacances',place,
   outdoor:false,serviceInterior:false,communityDuty:false,dutyId:null,paidSideShift:false,
   label:place==='home'?'En congé · profite d’un moment chez soi':'En congé · '+(n.profile?.hobby||'Prend du temps pour soi')};
 }
 return Object.freeze({schedule,holiday:day=>schedule(day)?.id||null,route,invalidate:()=>cache.clear()});
}
