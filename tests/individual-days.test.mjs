import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {getCharacterLifeProfile, SOCIAL_GRAPH} from '../lore.mjs';
import {createLifeSimulation, LIFE_PROFILES, LATE_SLEEP_ROUTINES,residentSleepMinutes, INDIVIDUAL_ROUTINES, FRIEND_VISITS, individualDayPlan, lifePlan, makeRoute, pedestrianSpeed, PLACES, lifeContextText} from '../simulation.mjs';
import {SERVICE_PLACES, getServicePlan, buildServiceCatalog, getVenueServiceStatus} from '../services.mjs';
import {buildInteriorCatalog, residentInterior} from '../interiors.mjs';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const position=n=>({x:n.x,z:n.z});
function city(saved=null){
 const life=createLifeSimulation(characters,saved,1000),buildings=[];
 for(const side of [-1,1])for(let z=22;z>-110;z-=18)if(z!==-32)
  for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});
 buildings.push({x:0,z:-115,w:16,d:13,h:64});
 const places={...PLACES,...SERVICE_PLACES},interiors=buildInteriorCatalog(buildings,life.residents,places),services=buildServiceCatalog({profiles:LIFE_PROFILES,places});
 return {life,interiors,services};
}
function safeRoute(n){
 const points=[position(n),...n.route];assert.ok(points.length<13,'passing cannot grow routes without a bound');
 for(const [i,p]of points.entries()){
  assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.z));assert.ok(Math.abs(p.x)<=7.2&&p.z>=-103&&p.z<=28);
  if(!i)continue;const previous=points[i-1];
  assert.ok(Math.abs(p.x-previous.x)<1e-8||Math.abs(p.z-previous.z)<1e-8,'no diagonal through buildings or the road');
  if(Math.sign(p.x)!==Math.sign(previous.x))assert.ok([24,-10,-45,-80,-101].some(z=>Math.abs(z-p.z)<=.4),'cross inside a painted pedestrian crossing');
 }
}

test('all 50 residents keep canon interests, values and contacts with a bounded four-day rhythm',()=>{
 assert.equal(Object.keys(INDIVIDUAL_ROUTINES).length,50);
 assert.equal(new Set(Object.values(INDIVIDUAL_ROUTINES).map(r=>r.homeActivity)).size,50);
 for(const [id,p]of Object.entries(LIFE_PROFILES)){
  const canon=getCharacterLifeProfile(id),routine=INDIVIDUAL_ROUTINES[id],before=structuredClone(canon);
  assert.equal(routine.passion,canon.passion);assert.equal(routine.values,canon.values);assert.equal(routine.needs,canon.needs);
  assert.deepEqual(routine.contacts,canon.socialCircle.map(c=>c.npcId));assert.ok(Object.isFrozen(routine));
  const signatures=new Set();let atHome=false;
  for(let day=0;day<4;day++){
   const rhythm=individualDayPlan(id,day);assert.deepEqual(rhythm,individualDayPlan(id,day+4));
   const activities=[];
   for(let local=480;local<(LATE_SLEEP_ROUTINES[id]?1440:840);local+=5){const plan=lifePlan(id,p.shift+day*1440+local);if(!['leisure','social','errand'].includes(plan.kind))continue;activities.push([local,plan.stage,plan.place]);if(plan.stage==='personal-home'){atHome=true;assert.equal(plan.kind,'leisure');assert.equal(plan.place,'home');assert.equal(plan.label,routine.homeActivity);}}
   signatures.add(JSON.stringify(activities));
  }
  assert.ok(signatures.size>=3,id+' has at least three genuinely different free-time days');assert.ok(atHome,id+' can spend a quiet free period at home');
  assert.deepEqual(getCharacterLifeProfile(id),before,'schedule never edits the canon');
 }
});

test('individual days never move service work, main meals, sleep or bathroom windows',()=>{
 for(const [id,p]of Object.entries(LIFE_PROFILES))for(let day=0;day<4;day++)for(const local of [0,90,179,180,210,239,240,300,479,1350-residentSleepMinutes(id),1364-residentSleepMinutes(id),1365-residentSleepMinutes(id),1364,1365,1379,1380,1439]){
  const minute=p.shift+day*1440+local,plan=lifePlan(id,minute);
  if(local<180||local>=240&&local<480){const duty=getServicePlan(id,minute,p);assert.equal(plan.kind,'work');assert.equal(plan.place,duty?.place||p.work);assert.equal(!!plan.serviceInterior,!!duty);}
  else if(local<240){assert.equal(plan.stage,'meal');assert.equal(plan.place,p.meal);}
  else if(LATE_SLEEP_ROUTINES[id]){
   const late=LATE_SLEEP_ROUTINES[id],sleep=(late.start+day*1440),wake=sleep+late.duration;
   for(const [at,stage] of [[sleep-1,'hygiene-evening'],[sleep,'rest'],[wake-1,'rest'],[wake,'hygiene-morning'],[wake+15,'breakfast']]){
    const protectedPlan=lifePlan(id,at);assert.equal(protectedPlan.stage,stage,id);assert.equal(protectedPlan.meetingId,undefined);
   }
   continue;
  }
  else if(local<1365-residentSleepMinutes(id)||local>=1365&&local<1380){assert.equal(plan.kind,'hygiene');assert.equal(plan.place,'home');}
  else if(local<1365){assert.equal(plan.stage,'rest');assert.equal(plan.place,'home');}
  else assert.equal(plan.stage,'breakfast');
  assert.equal(plan.meetingId,undefined);
 }
});

test('visits use only canonical contacts and never install fabricated fallback friendships',()=>{
 const edges=new Set(SOCIAL_GRAPH.map(e=>e.id));
 for(const visit of FRIEND_VISITS){assert.ok(edges.has(visit.id));assert.ok(visit.end-visit.start>=110&&visit.end-visit.start<=180);assert.equal(visit.members.length,2);}
 const life=createLifeSimulation(characters.map(n=>({...n,friendId:n.id==='nova'?'orion':'nova',privatePlayerNotes:'Not an input to the schedule.'})),null,1000);
 for(const n of life.residents)assert.ok(INDIVIDUAL_ROUTINES[n.id].contacts.includes(n.friend),n.id+' uses a canonical contact');
 assert.notEqual(life.get('nova').friend,'orion');
 const solo=createLifeSimulation(characters.filter(n=>n.id==='nova'),null,1000);assert.equal(solo.get('nova').friend,null);
 const id='noor',from=LIFE_PROFILES[id].shift+2*1440;
 const minute=Array.from({length:144},(_,i)=>from+i*10).find(m=>lifePlan(id,m).stage==='personal-home'),plan=lifePlan(id,minute);
 const text=lifeContextText(id,{...plan,minute,walking:false});assert.ok(text.includes(INDIVIDUAL_ROUTINES[id].homeActivity));assert.doesNotMatch(text,/Not an input|confidences|Cindy.*passé/);
});

test('routes have varied real lanes and speeds, and use opposite halves of marked crossings',()=>{
 const north=new Set(),south=new Set(),speeds=new Set();
 for(const [id,p]of Object.entries(LIFE_PROFILES)){
  north.add(makeRoute({x:6,z:24},{x:6,z:-80},p.index)[0].x);
  south.add(makeRoute({x:6,z:-80},{x:6,z:24},p.index)[0].x);speeds.add(pedestrianSpeed(id));
  for(const [from,to]of [[{x:-6,z:10},{x:6,z:-70}],[{x:6,z:-70},{x:-6,z:10}]]){
   const route=makeRoute(from,to,p.index);safeRoute({...from,route});
   const crossing=route.find((v,i)=>i&&Math.sign(v.x)!==Math.sign(route[i-1].x));
   assert.ok(crossing);const centre=[24,-10,-45,-80,-101].find(z=>Math.abs(z-crossing.z)<.4);
   assert.ok(Math.abs(crossing.z-centre-Math.sign(to.x)*.35)<1e-8);
  }
 }
 assert.equal(north.size,23);assert.equal(south.size,23);assert.equal(speeds.size,50);
 assert.ok(Math.max(...north)<Math.min(...south)-.8,'opposing sidewalk streams have a body-width separation');
});

function trafficPair(mode){
 const life=createLifeSimulation(characters.filter(n=>['nova','theo'].includes(n.id)),{version:1,minute:1300,residents:[]},1000),a=life.get('nova'),b=life.get('theo');
 for(const n of [a,b]){n.publicMotion=null;n.walking=true;n.route=[];}
 if(mode==='follow'||mode==='opposite'){
  a.x=b.x=4.1;a.z=mode==='opposite'?16:2.5;b.z=0;
  a.energy=mode==='follow'?8:80;b.energy=80;
  a.route=[{x:4.1,z:mode==='opposite'?-10:22}];b.route=[{x:4.1,z:22}];
 }else{
  a.x=-3;b.x=mode==='cross-opposite'?3:-5;a.z=24.35;b.z=mode==='cross-opposite'?23.65:24.35;
  a.energy=mode==='cross-follow'?8:80;b.energy=80;
  a.route=[{x:6,z:a.z}];b.route=[{x:mode==='cross-opposite'?-6:6,z:b.z}];
 }
 let min=Infinity,movedLaterally=false,maxStill=0;const stopped=new Map();
 for(let i=0;i<350;i++){
  const previous=[position(a),position(b)];life.advance(.1);
  for(const [index,n]of [a,b].entries()){
   assert.ok(distance(n,previous[index])<=.16+1e-8,'every displacement is physical and speed bounded');safeRoute(n);
   if(n.route.length){const still=distance(n,previous[index])<1e-8?(stopped.get(n.id)||0)+.1:0;stopped.set(n.id,still);maxStill=Math.max(maxStill,still);}
  }
  if(a.route.length&&b.route.length)min=Math.min(min,distance(a,b));
  movedLaterally ||= Math.abs(a.x-4.1)>.7||Math.abs(b.x-4.1)>.7;
 }
 return {a,b,min,movedLaterally,maxStill};
}

test('a faster resident really overtakes a slower one and opposing pedestrians both arrive',()=>{
 for(const mode of ['follow','opposite']){
  const {a,b,min,movedLaterally,maxStill}=trafficPair(mode);
  assert.ok(min>=.6,mode+': no body overlap');assert.ok(movedLaterally);assert.ok((a.overtakes||0)+(b.overtakes||0)>0);
  assert.equal(a.route.length,0);assert.equal(b.route.length,0);assert.ok(maxStill<3);
 }
});

test('opposing crossing flows remain separate and faster crossing traffic leaves a gap',()=>{
 for(const mode of ['cross-opposite','cross-follow']){
  const {a,b,min,maxStill}=trafficPair(mode);assert.ok(min>=.6,mode+': crossing gap');
  assert.equal(a.route.length,0);assert.equal(b.route.length,0);assert.ok(maxStill<3,'yielding is temporary');
 }
});

test('four complete days keep all 50 fed, preserve real service coverage and bounded public motion',t=>{
 const {life,interiors,services}=city(),meals=Array.from({length:4},()=>new Set()),staff=Array.from({length:4},()=>Object.fromEntries(Object.keys(services).map(id=>[id,0]))),home=new Set(),met=new Set(),stops=new Map();
 let maxStill=0,maxCluster=0,maxLine=0,close=0,pairSamples=0,maxHunger=0,minEnergy=100,minSeparation=Infinity,maxYield=0,yieldFrames=0;
 const start=performance.now();
 while(life.minute<7200){
  life.advance(.5);if(life.minute<1440||life.minute>=7200)continue;
  const day=Math.floor(life.minute/1440)-1,locations=Object.fromEntries(life.residents.map(n=>[n.id,residentInterior(n,interiors)])),outside=life.residents.filter(n=>!locations[n.id]),walkers=outside.filter(n=>n.walking);
  for(const id of stops.keys())if(locations[id])stops.delete(id);
  for(const n of life.residents){
   for(const key of ['energy','hunger','toilet','social'])assert.ok(Number.isFinite(n[key])&&n[key]>=0&&n[key]<=100);
   maxHunger=Math.max(maxHunger,n.hunger);minEnergy=Math.min(minEnergy,n.energy);maxYield=Math.max(maxYield,n.trafficWait||0);if(n.trafficWait>0)yieldFrames++;
   if(life.minute%10===0)safeRoute(n);
   if(!n.walking&&n.plan.stage==='meal'){meals[day].add(n.id);assert.equal(n.lastMealKey,n.plan.key);}
   if(!n.walking&&n.plan.stage==='personal-home'){home.add(n.id);assert.equal(locations[n.id]?.type,'apartment');assert.equal(locations[n.id]?.residentId,n.id);assert.equal(life.availability(n.id).canTalk,true,'quiet time is not falsely described as sleep');}
   if(n.plan.meetingId&&!n.walking){const friend=life.get(n.plan.companionId);if(friend?.plan.meetingId===n.plan.meetingId&&!friend.walking&&distance(n,friend)<5)met.add(n.plan.meetingId);}
  }
  for(const n of outside){
   const prior=stops.get(n.id),still=prior&&distance(n,prior)<1e-8?prior.seconds+.5:0;stops.set(n.id,{...position(n),seconds:still});maxStill=Math.max(maxStill,still);
   maxCluster=Math.max(maxCluster,outside.filter(other=>!other.walking&&distance(n,other)<3).length);
  }
  for(const n of walkers)maxLine=Math.max(maxLine,walkers.filter(other=>Math.abs(other.x-n.x)<.1&&Math.abs(other.z-n.z)<25&&Math.abs(other.heading-n.heading)<.1).length);
  for(let i=0;i<outside.length;i++)for(let j=i+1;j<outside.length;j++){pairSamples++;const gap=distance(outside[i],outside[j]);minSeparation=Math.min(minSeparation,gap);if(gap<.55){close++;t.diagnostic(JSON.stringify([life.minute,gap,outside[i].id,outside[i].plan.stage,outside[i].x,outside[i].z,outside[j].id,outside[j].plan.stage,outside[j].x,outside[j].z]));}}
  if(life.minute%3===0)for(const id of Object.keys(services)){
   const status=getVenueServiceStatus(id,{minute:life.minute,catalog:services,residents:life.residents,residentLocations:locations});
   if(status.deskOpen){staff[day][id]+=3;for(const npcId of status.staffPresentIds){const n=life.get(npcId);assert.equal(n.plan.kind,'work');assert.equal(n.walking,false);assert.equal(locations[npcId]?.venueId,id);}}
  }
 }
 for(const [day,set]of meals.entries())assert.equal(set.size,50,'calendar day '+(day+2)+': every resident reaches their main meal');
 for(const [day,coverage]of staff.entries())for(const [id,minutes]of Object.entries(coverage))if(services[id].staffed&&!services[id].automated)assert.ok(minutes>=60,`day ${day+2}, ${id}: ${minutes} genuinely staffed minutes`);
 assert.equal(home.size,50);assert.equal(met.size,FRIEND_VISITS.length);assert.ok(maxStill<=8);assert.ok(maxCluster<=5);assert.ok(maxLine<=4);
 assert.ok(maxHunger<85,'no resident repeatedly misses adequate food');assert.ok(minEnergy>20);assert.equal(close,0,'no body overlaps in the live city');assert.ok(minSeparation>=.6);assert.ok(maxYield<=1.5,'short yielding never becomes a permanent traffic jam');
 for(const n of life.residents){assert.ok(n.xp>0);assert.ok(n.project>0);}
 t.diagnostic(JSON.stringify({simulatedDays:4,residents:50,ms:Math.round(performance.now()-start),maxStill,maxCluster,maxLine,close,pairSamples,minSeparation,maxYield,yieldFrames,maxHunger,minEnergy,canonicalVisits:met.size}));
});

test('v1 restoration keeps earned state and two restores produce identical local progress',()=>{
 const {life}=city();life.advance(300);life.get('nova').bond=57;life.get('nova').friendship=29;life.get('nova').credits=218;
 const saved=life.snapshot(1000),original=structuredClone(saved),a=createLifeSimulation(characters,saved,1000),b=createLifeSimulation(characters,saved,1000);
 assert.deepEqual(a.snapshot(1000),saved);assert.deepEqual(saved,original);assert.equal(saved.version,1);
 for(const row of saved.residents){assert.equal(Object.hasOwn(row,'overtakes'),false);assert.equal(Object.hasOwn(row,'privatePlayerNotes'),false);}
 for(let i=0;i<100;i++){a.advance(.5);b.advance(.5);assert.deepEqual(a.snapshot(1000),b.snapshot(1000));}
 a.paused=true;const paused=a.snapshot(1000);a.advance(30);assert.deepEqual(a.snapshot(1000),paused);
 a.paused=false;a.meet('nova');const held=position(a.get('nova'));a.advance(20);assert.deepEqual(position(a.get('nova')),held);
});

test('a pedestrian goes around a stationary conversation partner without crossing their body',()=>{
 const life=createLifeSimulation(characters.filter(n=>['nova','theo'].includes(n.id)),{version:1,minute:1300,residents:[]},1000),standing=life.get('nova'),walker=life.get('theo');
 Object.assign(standing,{x:4.1,z:5,route:[],held:true,walking:false,publicMotion:{anchor:{x:4.1,z:5},stop:0,waitingUntil:null}});
 Object.assign(walker,{x:4.1,z:0,route:[{x:4.1,z:12}],destination:{x:4.1,z:12},walking:true,publicMotion:null});
 let minimum=Infinity,maxWait=0;
 for(let i=0;i<300;i++){life.minute=1300;life.advance(.1);minimum=Math.min(minimum,distance(standing,walker));maxWait=Math.max(maxWait,walker.trafficWait||0);safeRoute(walker);assert.deepEqual(position(standing),{x:4.1,z:5});}
 assert.ok(minimum>=.6);assert.equal(walker.route.length,0);assert.ok(walker.overtakes>0);assert.ok(maxWait<=1.5);
});

test('a dense two-way group keeps body separation and clears without a permanent queue',()=>{
 const life=createLifeSimulation(characters.slice(0,12),{version:1,minute:1300,residents:[]},1000);
 for(const [i,n]of life.residents.entries()){
  const x=3.5+i%4*.85,z=-15+Math.floor(i/4)*1.2,target={x,z:i%2?14:-32};
  Object.assign(n,{x,z,destination:target,route:[target],walking:true,publicMotion:null,energy:80});
 }
 let minimum=Infinity,maxWait=0,arrived=new Set();
 for(let i=0;i<600;i++){
  life.minute=1300;life.advance(.1);
  for(const n of life.residents){safeRoute(n);maxWait=Math.max(maxWait,n.trafficWait||0);if(!n.route.length)arrived.add(n.id);}
  const moving=life.residents.filter(n=>n.route.length);
  for(let a=0;a<moving.length;a++)for(let b=a+1;b<moving.length;b++)minimum=Math.min(minimum,distance(moving[a],moving[b]));
 }
 assert.ok(minimum>=.6);assert.equal(arrived.size,12);assert.ok(maxWait<=2,'dense traffic yields, rather than freezing');
});

test('pre-existing overlapping saved bodies can only separate, never move further through each other',()=>{
 const life=createLifeSimulation(characters.slice(0,6),{version:1,minute:1300,residents:[]},1000);
 for(const [i,n]of life.residents.entries()){
  const x=4+i%3*.28,z=Math.floor(i/3)*.55,target={x,z:20+i};
  Object.assign(n,{x,z,destination:target,route:[target],walking:true,publicMotion:null,energy:80});
 }
 const initial=life.residents.map(position);
 for(let tick=0;tick<600;tick++){
  const previous=life.residents.map(position);life.minute=1300;life.advance(.1);
  for(let a=0;a<life.residents.length;a++)for(let b=a+1;b<life.residents.length;b++){
   const before=distance(previous[a],previous[b]);if(before<.61&&life.residents[a].route.length&&life.residents[b].route.length)assert.ok(distance(life.residents[a],life.residents[b])>=before-1e-8,'an existing overlap never deepens');
  }
 }
 for(const [i,n]of life.residents.entries()){assert.ok(distance(n,initial[i])>5);assert.equal(n.route.length,0);}
});
