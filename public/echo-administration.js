// Administration does not count Écho as a worker, invent an attendance
// witness, or treat an uncovered counter as paid labor.
export function echoAdministration({minute,residents=[],venues=[],planAt,stateFor}={}){
 if(!Number.isFinite(minute)||typeof planAt!=='function')return [];
 const from=Math.floor(minute/1440)*1440,byPlace=new Map(venues.map(v=>[v.id,{id:v.id,name:v.name,automated:v.automated===true,people:new Map()}]));
 for(const n of residents){
  if(!n?.id||n.id==='echo')continue;
  for(let t=from;t<from+1440;t++){
   const p=planAt(n.id,t);
   if(p?.kind!=='work'||!p.place)continue;
   const row=byPlace.get(p.place);
   if(row)row.people.set(n.id,{id:n.id,name:n.name,minutes:(row.people.get(n.id)?.minutes??0)+1});
  }
 }
 return [...byPlace.values()].map(({people,...row})=>{
  const s=stateFor?.(row.id)??{};
  const workers=[...people.values()].sort((a,b)=>a.name.localeCompare(b.name,'fr'));
  const available=(s.staffPresentIds??[]).filter(id=>id!=='echo');
  const busy=(s.staffBusyIds??[]).filter(id=>id!=='echo');
  const planned=(s.staffExpectedIds??[]).filter(id=>id!=='echo');
  return {...row,workers,available,busy,planned,
   possibleGap:!row.automated&&s.scheduledOpen===true&&available.length===0&&busy.length===0&&planned.length>0};
 }).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
}
