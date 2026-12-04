// Private, local memory of a genuinely completed walk with Cindy. The
// dictionary (not model text or save data) names public destinations.
export const WALK_SPOTS=Object.freeze({
 'west-mist':Object.freeze({x:-14.5,z:-32,name:'Jardin des pluies lentes'}),
 'east-resonance':Object.freeze({x:14.5,z:-32,name:'Jardin des résonances'}),
 'quiet-resonance':Object.freeze({x:18.8,z:-32,name:'le fond du Jardin des résonances'}),
 'quiet-mist':Object.freeze({x:-18.8,z:-32,name:'le fond du Jardin des pluies lentes'}),

 parvis:Object.freeze({x:0,z:-94,name:'le parvis de l’observatoire'}),
 possibilites:Object.freeze({x:0,z:-45,name:'les lumières de la Place des possibles'}),
 avenue:Object.freeze({x:0,z:12,name:'les enseignes de l’avenue'})
});
const validNumber=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const minuteOK=n=>validNumber(n,0,1e8);
const max=50, firstDelay=20, repeatDelay=90, declineDelay=240;
const exact=(obj,keys)=>obj&&Object.keys(obj).sort().join(',')===keys;
export function validWalkRituals(s,known=()=>false){
 return !!(exact(s,'rows,version')&&s.version===1&&Array.isArray(s.rows)&&s.rows.length<=max&&new Set(s.rows.map(x=>x?.id)).size===s.rows.length&&s.rows.every(r=>
  exact(r,'first,id,last,next,spot,stopped,times')&&typeof r.id==='string'&&known(r.id)&&Object.hasOwn(WALK_SPOTS,r.spot)&&
  minuteOK(r.first)&&minuteOK(r.last)&&r.first<=r.last&&minuteOK(r.next)&&r.next>=r.last&&validNumber(r.times,1,999)&&typeof r.stopped==='boolean'));
}
export function createWalkRituals(saved,{known=()=>false}={}){
 const rows=new Map(validWalkRituals(saved,known)?saved.rows.map(row=>[row.id,{...row}]):[]);
 function complete(event,minute){
  const id=event?.id,spot=event?.landmark?.spot,m=Math.floor(minute),landmark=WALK_SPOTS[spot];
  if(!known(id)||!Object.hasOwn(WALK_SPOTS,spot)||!landmark||!minuteOK(m)||event.reason!=='arrived'||event.kind!=='lead'||event.scene!=='street'||
    event.landmark.x!==landmark.x||event.landmark.z!==landmark.z)return false;
  const row=rows.get(id);
  if(row?.stopped||row&&m<=row.last)return false;
  if(!row)rows.set(id,{id,spot,first:m,last:m,next:Math.min(m+firstDelay,1e8),times:1,stopped:false});
  else if(row.spot===spot){row.last=m;row.times=Math.min(row.times+1,999);row.next=Math.min(1e8,Math.max(row.next,m+repeatDelay));}
  else return false;
  return true;
 }
 function offer(id,{minute,trust,blocked=false}={}){
  const row=rows.get(id),m=Math.floor(minute);
  if(!row||row.stopped||blocked||!minuteOK(m)||m<row.next||!Number.isFinite(trust)||trust<32)return null;
  const spot=WALK_SPOTS[row.spot],destination={...spot,spot:row.spot};
  const at=/^Jardin/.test(spot.name)?'au '+spot.name:'vers '+spot.name;
  return {kind:'lead',ritual:true,landmark:destination,text:row.times===1?
   'J’ai aimé notre dernière promenade '+at+'. Ça te dit qu’on y retourne ?':
   (row.times%2?'Ça me dirait de refaire notre petit tour '+at+'. Tu viens ?':'On reprend notre promenade '+at+' ? Je n’ai rien de pressé là tout de suite.')};
 }
 function delay(id,minute,stop=false){
  const row=rows.get(id),m=Math.floor(minute);
  if(!row||row.stopped||!minuteOK(m)||m<row.last)return false;
  row.stopped=stop===true;row.next=Math.min(1e8,Math.max(row.next,m+declineDelay));return true;
 }
 return {complete,offer,delay,forget:id=>rows.delete(id),get:id=>rows.has(id)?{...rows.get(id)}:null,snapshot:()=>({version:1,rows:[...rows.values()].map(row=>({...row}))})};
}
