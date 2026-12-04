// A housing ambition is a move to a real free door, not a teleport to a bigger model.
const stages=['looking','moved'],formats=[{label:'Standard',size:'standard',layoutScale:.94,fridge:6,storage:7},{label:'Spacieux',size:'grand',layoutScale:1,fridge:8,storage:10},{label:'Loft',size:'loft',layoutScale:1.06,fridge:8,storage:12}];
const validMinute=m=>Number.isInteger(m)&&m>=0&&m<=1e8;
export function validateResidentMoves(saved,known=()=>true){
 return saved?.version===1&&Object.keys(saved).sort().join(',')==='rows,version'&&Array.isArray(saved.rows)&&saved.rows.length<=50&&
  saved.rows.every(r=>r&&Object.keys(r).sort().join(',')==='created,floor,grade,id,stage'&&typeof r.id==='string'&&known(r.id)&&validMinute(r.created)&&Number.isInteger(r.floor)&&r.floor>=2&&r.floor<=24&&Number.isInteger(r.grade)&&r.grade>=0&&r.grade<3&&stages.includes(r.stage))&&
  new Set(saved.rows.map(r=>r.id)).size===saved.rows.length;
}
const time=m=>Math.floor(m);
const free=p=>p&&['leisure','social','errand','idle'].includes(p.kind)&&!p.meetingId&&!p.serviceInterior;
const calm=n=>n&&!n.held&&!n.walking&&!n.busy&&!n.route?.length&&n.energy>=32&&n.hunger<76&&n.toilet<78;
const officeOpen=m=>m%1440>=570&&m%1440<1140;
export function createResidentMoves({residents=[],saved,household,findVacancy,settle,onEvent}={}){
 const cast=new Map(residents.map(n=>[n.id,n])),rows=validateResidentMoves(saved,id=>cast.has(id))?saved.rows.map(r=>({...r})):[];
 let prev=null,revision=0;
 const row=id=>rows.find(r=>r.id===id);
 function plan(n,base,raw){
  const r=row(n?.id),m=time(raw);if(r?.stage!=='looking'||!free(base)||!officeOpen(m)||!validMinute(m)||n.energy<30||n.hunger>=80||n.toilet>=83)return null;
  return {...base,key:'move:'+n.id+':'+r.created,kind:'errand',place:'place',label:'Passe à la régie pour un logement plus spacieux',outdoor:false,serviceInterior:true,directorTag:'visit',stage:'move-lease'};
 }
 function tick({minute:raw,active,locate}={}){
  const m=time(raw);if(!active||!validMinute(m)||typeof locate!=='function'){prev=null;return;}
  if(m===prev)return;
  const progressed=prev!==null&&m-prev===1;prev=m;if(!progressed)return;
  for(const r of rows){
   if(r.stage!=='looking'||!officeOpen(m))continue;
   const n=cast.get(r.id),cost=21+r.grade*8;
   if(!calm(n)||n.plan?.stage!=='move-lease'||locate(n)?.venueId!=='place'||n.credits-cost<23)continue;
   const floor=findVacancy?.(r.id,r.floor);if(!Number.isInteger(floor))continue;
   if(settle?.(n,r,cost,m,floor)!==true)continue;
   r.floor=floor;r.stage='moved';revision++;onEvent?.({row:{...r},minute:m,cost,type:'moved'});
  }
  // New searches are discovered only while the household is actually at home.
  // Stagger the evaluation so the whole street does not rush to the hall.
  for(const n of cast.values()){
   if(row(n.id)||!calm(n)||((n.profile?.index||0)*3+m)%37!==0||locate(n)?.type!=='apartment')continue;
   const h=household?.(n.id);if(!h||!(h.storage.capacity>0)||!['compact','standard','grand'].includes(h.apartment.size))continue;
   const grade=['compact','standard','grand'].indexOf(h.apartment.size),cost=21+grade*8;
   const clutter=h.storage.used/h.storage.capacity,aspiring=(n.profile?.index||0)%5===0;
   if(clutter<(aspiring?.48:.77)||n.credits-cost<23)continue;
   const floor=findVacancy?.(n.id);
   if(!Number.isInteger(floor))continue;
   const entry={id:n.id,grade,floor,created:m,stage:'looking'};rows.push(entry);revision++;onEvent?.({row:{...entry},minute:m,cost:0,type:'looking'});
  }
 }
 return {get revision(){return revision;},tick,plan,get:id=>row(id)?{...row(id)}:null,
  format:id=>row(id)?.stage==='moved'?{...formats[row(id).grade],larger:true}:null,
  restored:()=>rows.filter(r=>r.stage==='moved').map(r=>({...r})),
  snapshot:()=>({version:1,rows:rows.map(r=>({...r}))})};
}
