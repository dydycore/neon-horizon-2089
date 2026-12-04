import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createLifeSimulation, lifePlan, LIFE_PROFILES, LATE_SLEEP_ROUTINES, PLACES, MINUTES_PER_SECOND} from '../simulation.mjs';
import {SERVICE_PLACES, getServicePlan} from '../services.mjs';
import {buildInteriorCatalog, residentInterior} from '../interiors.mjs';

function city(saved=null){
 const life=createLifeSimulation(characters,saved,1000),buildings=[];
 for(const side of [-1,1])for(let z=22;z>-110;z-=18)if(z!==-32)
  for(const [x,w,d,h] of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});
 buildings.push({x:0,z:-115,w:16,d:13,h:64});
 const catalog=buildInteriorCatalog(buildings,life.residents,{...PLACES,...SERVICE_PLACES});
 return {life,catalog,street:()=>life.residents.filter(n=>!residentInterior(n,catalog))};
}
const position=n=>({x:n.x,z:n.z}),distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const progression=n=>Object.fromEntries(['energy','hunger','toilet','social','xp','credits','project','bond','friendship','journal'].map(key=>[key,n[key]]));

test('evening plans no longer send every errand and pastime to one global rendezvous',()=>{
 const venues=new Set();
 for(const id of Object.keys(LIFE_PROFILES))for(const minute of [1110,1150,1199,2550,2590,2639]){
  const plan=lifePlan(id,minute);assert.notEqual(plan.stage,'rendez-vous');
  if(['errand','social','leisure'].includes(plan.kind))venues.add(plan.place);
 }
 assert.ok(venues.size>=12,'individual destinations remain in use during the former crowd window');
});

test('public residents walk between activity stops while pause and conversations still freeze them',()=>{
 const {life}=city(),n=life.get('kael'),initial=position(n);
 assert.ok(n.plan.outdoor);assert.equal(n.walking,false);
 life.paused=true;life.advance(20);assert.deepEqual(position(n),initial);
 life.paused=false;life.advance(8);assert.ok(distance(n,initial)>.1);assert.ok(n.route.length===0||n.walking);
 life.meet(n.id);const held=position(n);life.advance(15);assert.deepEqual(position(n),held);
 life.release(n.id);life.advance(8);assert.ok(distance(n,held)>.1);
});

test('a legacy evening facade crowd disperses by walking without resetting saved progress',()=>{
 const base=city().life;base.minute=1170;
 const saved=city({...base.snapshot(1000),residents:[]}).life.snapshot(1000),crowd=[];
 for(const r of saved.residents){
  const plan=lifePlan(r.id,saved.minute),p=LIFE_PROFILES[r.id];
  if(!['errand','social','leisure'].includes(plan.kind)||plan.outdoor)continue;
  // Exact position formula used by the previous 18:30–20:00 global gathering.
  r.x=PLACES.place.x+(p.index%5-2)*.28;r.z=PLACES.place.z+(Math.floor(p.index/5)%10-4.5)*.55;
  Object.assign(r,{xp:39,project:24,bond:70,credits:219,journal:[{minute:1000,text:'Un progrès conservé.'}]});crowd.push(r.id);
 }
 assert.ok(crowd.length>=15);
 const original=structuredClone(saved),{life,street}=city(saved);
 assert.deepEqual(saved,original);
 for(const r of saved.residents){assert.deepEqual(position(life.get(r.id)),position(r));assert.deepEqual(progression(life.get(r.id)),progression(r));}
 life.advance(.1);
 for(const r of saved.residents)assert.ok(distance(life.get(r.id),r)<.17,'no teleport on resume');
 const moved=new Set();
 for(let i=0;i<120;i++){
  life.advance(.5);
  for(const id of crowd)if(distance(life.get(id),original.residents.find(r=>r.id===id))>2)moved.add(id);
 }
 assert.equal(moved.size,crowd.length,'every member resumes a physical route');
 assert.ok(street().filter(n=>distance(n,PLACES.place)<6).length<=6,'the captured facade crowd does not persist');
 const snapshot=life.snapshot(1000),restored=city(snapshot).life;
 assert.deepEqual(restored.snapshot(1000),snapshot,'saving and reloading keeps actual state');
});

test('two full days keep public stops brief, avoid stationary crowds and serve every main meal',()=>{
 const {life,catalog,street}=city(),stops=new Map(),ate=new Set(),publicWalkers=new Set();let maxStill=0,maxCluster=0;
 for(let step=0;step<2880;step++){
  life.advance(.5);
  const outside=street(),outsideIds=new Set(outside.map(n=>n.id));
  for(const id of stops.keys())if(!outsideIds.has(id))stops.delete(id);
  for(const n of life.residents){
   assert.ok(Number.isFinite(n.x)&&Number.isFinite(n.z));assert.ok(Math.abs(n.x)<=7.2&&n.z>=-103&&n.z<=28);
   if(n.plan.stage==='meal'&&!n.walking)ate.add(n.id);
   if(!outsideIds.has(n.id)){
    if(n.plan.serviceInterior)assert.equal(residentInterior(n,catalog)?.venueId,n.plan.place);
    continue;
   }
   if(n.publicMotion&&n.walking)publicWalkers.add(n.id);
   const prior=stops.get(n.id),same=prior&&distance(n,prior)<1e-8;
   const entry={...position(n),seconds:same?prior.seconds+.5:0};stops.set(n.id,entry);maxStill=Math.max(maxStill,entry.seconds);
   maxCluster=Math.max(maxCluster,outside.filter(other=>!other.walking&&distance(n,other)<3).length);
   const points=[position(n),...n.route];
   for(let i=1;i<points.length;i++)assert.ok(Math.abs(points[i].x-points[i-1].x)<1e-8||Math.abs(points[i].z-points[i-1].z)<1e-8,'routes do not cut diagonally across the avenue');
  }
 }
 assert.ok(maxStill<=8,`longest unheld public stop: ${maxStill}s`);
 assert.ok(maxCluster<=5,`largest stationary group within 3 m: ${maxCluster}`);
 assert.ok(publicWalkers.size>=20,'public movement is not limited to the opening pair');
 assert.equal(ate.size,characters.length,'all 50 residents reach their main meals');
});

test('authored breakfast counters alternate with home without changing service schedules',()=>{
 const varied=[];
 for(const [id,p]of Object.entries(LIFE_PROFILES)){
  const breakfasts=new Set();
  for(let day=-1;day<3;day++){
   const late=LATE_SLEEP_ROUTINES[id],minute=(late?late.start+late.duration+30:p.shift+1400)+day*1440,plan=lifePlan(id,minute);
   assert.equal(plan.stage,'breakfast');breakfasts.add(plan.place);
   for(const offset of [0,60,179,240,360,479]){
    const workMinute=p.shift+day*1440+offset,work=lifePlan(id,workMinute),duty=getServicePlan(id,workMinute,p);
    assert.equal(work.kind,'work');assert.equal(work.place,duty?.place||p.work);
    assert.equal(!!work.serviceInterior,!!duty);
   }
  }
  if(p.breakfast==='home')assert.deepEqual([...breakfasts],['home']);
  else {assert.deepEqual([...breakfasts].sort(),['home',p.breakfast].sort());varied.push(id);}
 }
 assert.equal(varied.length,8);
});

test('a pedestrian detours around a solid world object without crossing it or getting stuck at the facade',()=>{
 const {life}=city();
 const n=life.get('kael');
 life.residents.splice(0,life.residents.length,n);
 Object.assign(n,{x:4.18,z:-34,route:[{x:4.18,z:-24}],destination:{x:4.18,z:-24},walking:true,publicMotion:null});
 const obstacle={x:4.18,z:-31.4,w:1.1,d:1.1};life.setStreetObstacles(()=>[obstacle]);
 let wentAround=false;
 for(let i=0;i<18;i++){
  life.advance(.5);
  assert.ok(!(Math.abs(n.x-obstacle.x)<.81&&Math.abs(n.z-obstacle.z)<.81),'stays out of the solid object');
  if(Math.abs(n.x-4.18)>.84)wentAround=true;
 }
 assert.ok(wentAround,'steps around the object rather than freezing');
 assert.ok(n.z>-30.5,'finds a way past the obstruction');
});

test('boxed-in sidewalk below the crossing takes a checked diagonal and still reaches the original appointment',()=>{
 const life=createLifeSimulation(characters.filter(n=>n.id==='kael'),null,1000,{startMinute:1000,minutesPerSecond:1/60});
 const n=life.get('kael'),end={x:4.55,z:-31},walls=[{x:4.3,z:-46,w:1.8,d:3},{x:6.3,z:-46,w:.5,d:2}];
 Object.assign(n,{x:4.55,z:-57,route:[end],destination:end,walking:true,publicMotion:null});
 life.setStreetObstacles(()=>walls);
 let diagonal=false;
 for(let i=0;i<1200&&n.route.length;i++){
  const prev=position(n);life.advance(.025);
  assert.ok(distance(n,prev)<=.04,'all movements are continuous, not teleports');
  for(let f=0;f<=1;f+=.05){
   const q={x:prev.x+(n.x-prev.x)*f,z:prev.z+(n.z-prev.z)*f};
   assert.ok(walls.every(w=>Math.abs(w.x-q.x)>=w.w/2+.269||Math.abs(w.z-q.z)>=w.d/2+.269));
   assert.ok(q.x>=3.04,'the detour stays on the same sidewalk');
  }
  diagonal||=Math.abs(n.x-prev.x)>.005&&Math.abs(n.z-prev.z)>.005;
 }
 assert.deepEqual(position(n),end);
 assert.equal(diagonal,true,'the chosen safe walk includes a diagonal rather than right angles only');
});

test('live Aurora crosses the central road diagonally away from painted crossings and avoids another body',async()=>{
 const {makeRoute}=await import('../simulation.mjs');
 const life=createLifeSimulation(characters.filter(n=>['kael','iris'].includes(n.id)),null,1000,{startMinute:1000,minutesPerSecond:1/60,openAvenue:true});
 const person=life.get('kael'),neighbour=life.get('iris'),from={x:4.5,z:-26.5},to={x:-4.9,z:-34.5};
 Object.assign(person,{...from,route:makeRoute(from,to,0,true),destination:to,walking:true,publicMotion:null});
 // Stand beside the direct line; a shortcut must still sweep against people.
 Object.assign(neighbour,{x:0,z:-30.4,route:[],held:true,walking:false,publicMotion:{anchor:{x:0,z:-30.4}}});
 assert.deepEqual(person.route,[to]);
 const original={x:neighbour.x,z:neighbour.z};let usedMiddle=false,diagonal=false;
 for(let i=0;i<900&&person.route.length;i++){
  const prev=position(person);life.advance(.035);
  assert.ok(distance(person,neighbour)>=.61-1e-6);
  assert.deepEqual(position(neighbour),original);
  usedMiddle||=Math.abs(person.x)<2&&person.z<-26&&person.z>-34;
  diagonal||=Math.abs(person.x-prev.x)>.003&&Math.abs(person.z-prev.z)>.003;
 }
 assert.equal(usedMiddle,true);assert.equal(diagonal,true);assert.deepEqual(position(person),to);
});

test('50 schedules across an open avenue still reach meals and use the central lane over two days',()=>{
 const life=createLifeSimulation(characters,null,1000,{openAvenue:true,startMinute:1000});
 const middle=new Set(),meals=new Set();let worstWaiting=0;
 for(let i=0;i<2880;i++){
  life.advance(.5);
  for(const n of life.residents){
   if(n.route.length&&Math.abs(n.x)<2)middle.add(n.id);
   if(n.plan.stage==='meal'&&!n.walking)meals.add(n.id);
   worstWaiting=Math.max(worstWaiting,n.trafficWait||0);
   const onGardenSpur=['hana','yuna'].includes(n.id)&&Math.abs(n.z+32)<=1.6&&Math.sign(n.x)===(n.id==='hana'?-1:1);
   assert.ok(Math.abs(n.x)<=(onGardenSpur?18:7.2)&&n.z>=-103&&n.z<=28,`${n.id} at ${n.x},${n.z} cannot leave the city and only the two caretakers may cross onto their garden spur`);
  }
 }
 assert.equal(middle.size,50);assert.equal(meals.size,50);assert.ok(worstWaiting<12,'routes recover rather than leaving a fixed queue');
});

test('free-time park plans have different intentions, staggered times and spaced destinations without replacing work',()=>{
 const samples=[];
 for(let minute=8*60;minute<22*60;minute+=3)for(const id of Object.keys(LIFE_PROFILES)){
  const plan=lifePlan(id,minute,{parkPlans:true});
  if(plan.parkPause)samples.push({id,minute,plan});
 }
 const kinds=new Set(samples.map(x=>x.plan.kind));
 assert.deepEqual(kinds,new Set(['social','leisure']));
 assert.ok(samples.length>9);
 assert.ok(samples.every(({plan})=>plan.place==='jardin'&&plan.outdoor&&Math.abs(plan.streetPoint.x)<7.05));
 const starts=new Set(),points=new Set(),visited=new Set();
 for(const {id,minute,plan} of samples)if(!visited.has(id)){
  starts.add(minute);points.add(JSON.stringify(plan.streetPoint));visited.add(id);
 }
 assert.ok(starts.size>=4&&points.size>=4);
 const {id,minute,plan}=samples[0],rate=1/60;
 const life=createLifeSimulation(characters.filter(n=>n.id===id),null,1000,{startMinute:minute,minutesPerSecond:rate,openAvenue:true});
 const n=life.get(id);
 Object.assign(n,{...plan.streetPoint,route:[],walking:false,destination:{...plan.streetPoint}});
 for(let i=0;i<40;i++)life.advance(.1);
 assert.equal(n.plan.parkPause,true);assert.deepEqual(n.route,[],'a quiet park visit does not pace the entrance');
});

test('a walker replaces a stale destination buried in a new fixture rather than getting stuck there',()=>{
 const id='kael';
 const life=createLifeSimulation(characters.filter(n=>n.id===id),null,1000,{minutesPerSecond:1/60,openAvenue:true});
 const n=life.get(id),barrier={x:-5.2,z:-32,w:1.35,d:1.5},origin={x:-2,z:-32},end={x:-5.2,z:-32};
 life.setStreetObstacles(()=>[barrier]);
 Object.assign(n,{...origin,route:[end],destination:end,walking:true,publicMotion:null});
 for(let i=0;i<550&&n.route.length;i++)life.advance(.05);
 assert.equal(n.route.length,0);
 assert.notDeepEqual(position(n),end);
 assert.ok(Math.abs(n.x-barrier.x)>=barrier.w/2+.27||Math.abs(n.z-barrier.z)>=barrier.d/2+.27);
});

test('GOD-T12: a walled trip opens a real diagnosis; nearby voluntary conversation keeps its place',async()=>{
 const {createGodMovementMonitor}=await import('../public/god-movement.js');
 const {createGodInterventionAgent,createGodWorkshop}=await import('../public/god-workshop.js');
 const life=createLifeSimulation(characters.filter(n=>['kael','iris','tao'].includes(n.id)),null,1000,{
   startMinute:1000,minutesPerSecond:1/60,openAvenue:true
 });
 const walker=life.get('kael'),iris=life.get('iris'),tao=life.get('tao');
 const goal={x:0,z:-15},originalPlan=walker.plan;
 Object.assign(walker,{x:0,z:-35,destination:goal,route:[goal],walking:true,publicMotion:null});
 for(const [n,x] of [[iris,4],[tao,5]])Object.assign(n,{x,z:-45,destination:{x,z:-45},route:[],
   walking:false,publicMotion:null,canTalk:true,busy:false,sleeping:false,
   plan:{...n.plan,kind:'leisure',serviceInterior:false,communityDuty:false}
 });
 const talking=[iris,tao].map((n,i)=>({id:n.id,partnerId:[tao,iris][i].id,exchangeId:'voluntary-park-chat',
   planKey:n.plan.key,heading:i,startedAt:0,expiresAt:17}));
 const wall={x:0,z:-31,w:18,d:1};
 let closed=true,retries=0;
 life.setStreetObstacles(()=>closed?[wall]:[]);
 const workshop=createGodWorkshop(),watch=createGodMovementMonitor();
 const god=createGodInterventionAgent({workshop,minute:()=>life.minute,isActive:()=>!life.paused,
   retryRoute:(...args)=>{retries++;return life.retryResidentRoute(...args);}
 });
 function step(time){
   life.setAmbientParticipants(talking,{time});life.advance(.25);
   for(const signal of watch.sample({residents:life.residents,now:time,onRecovered:god.trafficRecovered}))god.traffic(signal);
 }
 for(let i=0;i<=56;i++)step(i*.25);
 assert.equal(retries,1);
 assert.deepEqual(workshop.list().map(({target,venue,state})=>({target,venue,state})),
  [{target:'kael',venue:originalPlan.place,state:'diagnostic'}]);
 assert.equal(walker.plan,originalPlan);assert.deepEqual(walker.destination,goal);
 assert.ok(walker.z<wall.z-.7);assert.deepEqual(position(iris),{x:4,z:-45});assert.deepEqual(position(tao),{x:5,z:-45});
 life.meet(walker.id,{resume:true});closed=false;
 const waitingAt=position(walker);
 for(let i=57;i<=88;i++)step(i*.25);
 assert.deepEqual(position(walker),waitingAt);assert.equal(retries,1);
 assert.equal(workshop.list()[0].state,'diagnostic','voluntary waiting cannot complete the repair');
 life.release(walker.id);
 for(let i=89;i<=107;i++)step(i*.25);
 assert.equal(workshop.list()[0].proof,'moved_same_goal');
 assert.equal(walker.plan,originalPlan);assert.deepEqual(walker.destination,goal);
 assert.equal(workshop.list().length,1);
});
