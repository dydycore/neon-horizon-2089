import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createLifeSimulation, lifePlan, INDIVIDUAL_ROUTINES} from '../simulation.mjs';
import {createInteriorRoom, layoutInteriorResidents} from '../interiors.mjs';
import {residentActivityPose as pose, residentMesh as mesh, personalActivityKind, clearVisualCache} from '../public/visuals.js';

const population=createLifeSimulation(characters).residents;
const labels={sketch:'Dessine les façades',resonate:'Improvisation musicale',observe:'Observe les pollinisateurs'};
const actor=(kind,n=population[0])=>({...n,walking:false,held:false,route:[],activityPose:'idle',plan:{kind:'leisure',label:labels[kind]}});
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const freeze=value=>{Object.freeze(value);for(const child of Object.values(value))if(child&&typeof child==='object'&&!Object.isFrozen(child))freeze(child);return value;};
const totalTriangles=m=>(m.body.length+m.limbs.length)/30;

test('personal gestures are justified by existing plans across all fifty four-day schedules',()=>{
 assert.equal(population.length,50);
 const found=new Map(),activePeople=new Set();
 for(const n of population){
  for(const activity of [...n.profile.leisureActivities,{label:INDIVIDUAL_ROUTINES[n.id].homeActivity}]){
   const a={...actor('sketch',n),plan:{kind:'leisure',...activity}},kind=personalActivityKind(a);
   if(kind)found.set(activity.label,kind);
  }
  for(let day=0;day<4;day++)for(let local=0;local<1440;local+=20){
   const plan=lifePlan(n.id,n.profile.shift+day*1440+local),a={...actor('sketch',n),plan},kind=personalActivityKind(a);
   if(kind){assert.equal(plan.kind,'leisure');assert.equal(pose(a,1).kind,kind);activePeople.add(n.id);}
   else assert.ok(!Object.keys(labels).includes(pose(a,1).kind));
  }
 }
 assert.deepEqual(Object.fromEntries(Object.keys(labels).map(k=>[k,[...found.values()].filter(v=>v===k).length])),{sketch:17,resonate:2,observe:16});
 assert.ok(activePeople.size>=25,'new actions are reachable in actual authored schedules');
});

test('a current plan, not personality, age, profession or a vague keyword, authorizes the action',()=>{
 for(const kind of Object.keys(labels))for(const n of population){
  const a=actor(kind,n);
  assert.equal(personalActivityKind(a),kind);
  assert.equal(personalActivityKind({...a,age:84,role:'Autre métier',personality:'Autre tempérament',passion:'Autre passion'}),kind);
 }
 for(const label of ['Écoute une musique qui sort de ses habitudes','Écoute une répétition musicale','Prend un moment sans surveiller ses plantes',
  'Accorde ses petites pierres sonores','Photographie les silhouettes','Démonte un objet pour en comprendre le mécanisme',
  'Activité inconnue','Ne dessine pas les façades','Dessine les façades et fait autre chose','Dessine',null,{}]){
  const a={...actor('sketch'),plan:{kind:'leisure',label}};
  assert.equal(personalActivityKind(a),null);assert.equal(pose(a,0).kind,'idle');assert.equal(pose(a,0).prop,null);
 }
});

test('walking, blocked trips, queues, sleep and mandatory plans cannot spawn personal accessories',()=>{
 for(const kind of Object.keys(labels)){
  const a=actor(kind);
  const blocked=[{walking:true},{route:[{x:1,z:1}]},{held:true},{motionQueued:true},{motionPhase:'arriving'},
   {motionPhase:'leaving'},{motionPhase:'settling'},{motionPhase:'moving'},{streetTransitionPhase:'entering'},
   {conversationGesture:'talk'},{conversationGesture:'listen'}];
  for(const extra of blocked){
   const n={...a,...extra};assert.equal(personalActivityKind(n),null);
   assert.ok(!['light-slate','resonator'].includes(pose(n,1).prop));
  }
  for(const mandatory of ['work','meal','rest','hygiene','social','errand',undefined]){
   const n={...a,plan:{kind:mandatory,label:labels[kind]}};
   assert.equal(personalActivityKind(n),null);assert.ok(!Object.keys(labels).includes(pose(n,1).kind));
  }
 }
});

test('explicit stations retain their poses, heights and supported seats instead of personal fallbacks',()=>{
 const poses=['idle','walk','work','eat','read','repair','serve','sit-eat','sit-drink','sit-read','sit-work','sit-social'];
 for(const kind of Object.keys(labels))for(const activityPose of poses){
  const n={...actor(kind),activityPose,activityStationId:'actual-station',seatHeight:.57,workHeight:1.1};
  assert.equal(personalActivityKind(n),null);assert.equal(pose(n,1).kind,activityPose);
  assert.equal(pose(n,1).seated,activityPose.startsWith('sit-'));
 }
 for(const kind of Object.keys(labels)){
  assert.equal(pose(actor(kind),1).seated,false,'no unassigned seat is invented');
  assert.equal(personalActivityKind({...actor(kind),activityPose:'unknown-station-pose'}),null);
 }
 const building={id:'personal-room',label:'Test',floorCount:8,venueIds:[],apartmentIds:[],venueNames:{}};
 for(const n of population){
  const room=createInteriorRoom(building,{type:'apartment',residentId:n.id});
  const canonical={...actor('sketch',n),plan:lifePlan(n.id,n.profile.shift+2*1440+700)};
  const placed=layoutInteriorResidents([canonical],room)[0];
  assert.ok(placed);assert.equal(placed.activityPose,'idle');
  assert.equal(personalActivityKind(placed),personalActivityKind(canonical),'free standing home allocation permits only its actual personal plan');
 }
});

test('personal handling is continuous, feet planted, supplied-time frozen and visibly animated',()=>{
 for(const kind of Object.keys(labels)){
  const n=freeze(actor(kind)),before=structuredClone(n);let previous=pose(n,0),maxMotion=0;
  for(let frame=1;frame<=360;frame++){
   const current=pose(n,frame/60);
   assert.deepEqual(current.legs.map(l=>l.foot),previous.legs.map(l=>l.foot));
   for(let side=0;side<2;side++)assert.ok(distance(current.hands[side],previous.hands[side])<.007,`${kind}: bounded wrist speed`);
   maxMotion=Math.max(maxMotion,distance(current.hands[1],pose(n,0).hands[1]));previous=current;
  }
  assert.ok(maxMotion>.025,`${kind}: actual hand movement, not only breathing`);
  for(const detail of [0,1,2]){
   const frozen=mesh(n,2.6,detail);assert.deepEqual(mesh(n,2.6,detail),frozen);
   assert.notDeepEqual(mesh(n,4.1,detail).limbs,frozen.limbs);
   assert.equal(mesh(n,4.1,detail).limbs.length,frozen.limbs.length,'topology stays bounded during animation');
  }
  assert.deepEqual(n,before,'rendering cannot change economy, schedules or caller state');
 }
});

test('conversation hands stay available and both personal props disappear while talking or listening',()=>{
 for(const n of population)for(const kind of Object.keys(labels))for(const gesture of ['talk','listen']){
  const a={...actor(kind,n),conversationGesture:gesture},neutral={...a,plan:{kind:'social'}};
  assert.equal(pose(a,2).prop,null);
  assert.deepEqual(pose(a,2).hands,pose(neutral,2).hands);
  assert.deepEqual(mesh(a,2,0).limbs,mesh(neutral,2,0).limbs);
 }
});

test('personal geometry is finite, correctly wound and stays inside the existing standing-body envelope at every LOD',()=>{
 for(const n of population)for(const kind of Object.keys(labels))for(const detail of [0,1,2]){
  const a=actor(kind,n),m=mesh(a,1.7,detail),width=1+(n.skin%3)*.045;
  assert.ok(totalTriangles(m)<=[380,610,1100][detail]);
  assert.ok(m.limbs.length/30<=[230,300,420][detail]);
  for(const array of [m.body,m.limbs]){
   assert.equal(array.length%30,0);
   for(let i=0;i<array.length;i+=10){
    assert.ok(array.slice(i,i+10).every(Number.isFinite));
    assert.ok(Math.abs(Math.hypot(array[i+3],array[i+4],array[i+5])-1)<1e-5);
    assert.ok(Math.abs(array[i])<2.5&&Math.abs(array[i+1])<2.5&&Math.abs(array[i+2])<2.5);
    assert.ok(array[i+9]===6||array[i+9]===22&&array===m.body&&i>=m.headStart&&detail===2||array[i+9]>=0&&array[i+9]<=.65);
   }
   for(let i=0;i<array.length;i+=30){
    const u=[0,1,2].map(k=>array[i+10+k]-array[i+k]),v=[0,1,2].map(k=>array[i+20+k]-array[i+k]);
    const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    assert.ok(Math.hypot(...cross)>1e-12);assert.ok(cross.reduce((sum,x,k)=>sum+x*array[i+3+k],0)>=-1e-10);
   }
  }
  const neutral=mesh({...a,plan:{kind:'social'}},1.7,detail);
  let oldRadius=0,newRadius=0;
  for(let i=0;i<neutral.limbs.length;i+=10)oldRadius=Math.max(oldRadius,Math.hypot(neutral.limbs[i]*width,neutral.limbs[i+2]));
  for(let i=0;i<m.limbs.length;i+=10)newRadius=Math.max(newRadius,Math.hypot(m.limbs[i]*width,m.limbs[i+2]));
  assert.ok(newRadius<=oldRadius+1e-8,'tucked gestures never expand the existing idle silhouette');
  // Every newly appended accessory vertex fits inside the navigation body's .31 m radius.
  for(let i=neutral.limbs.length;i<m.limbs.length;i+=10)assert.ok(Math.hypot(m.limbs[i]*width,m.limbs[i+2])<=.31);
 }
});

test('prism reading keeps compatible poses but has luminous ribbons and no conventional paper geometry',()=>{
 for(const activityPose of ['read','sit-read'])for(const detail of [0,1,2])for(const time of [0,1.5,3.7]){
  const n={...actor('sketch'),activityPose},p=pose(n,time),m=mesh(n,time,detail);
  assert.equal(p.kind,activityPose);assert.equal(p.prop,'book','legacy internal identifier remains compatible');
  let top=-Infinity,ribbons=0;
  for(let i=0;i<m.limbs.length;i+=10){
   assert.ok(!(m.limbs[i+6]===.92&&m.limbs[i+7]===.9),'no previous paper layer');
   if(m.limbs[i+6]===.24&&m.limbs[i+7]===.84&&m.limbs[i+9]===.46){top=Math.max(top,m.limbs[i+1]);ribbons++;}
  }
  assert.ok(ribbons>=18,'open, separated light ribbons survive low LOD');
  assert.ok(Math.abs(p.hands[1][1]-.027-top)<1e-9,'right hand follows the raised layer');
  assert.equal(mesh(n,time,detail).body,m.body);
 }
});

test('all personal props reuse the fifty static bodies at all details without polluting the cache',()=>{
 clearVisualCache();
 const cached=population.map(n=>[0,1,2].map(detail=>mesh(actor('sketch',n),0,detail).body));
 for(let frame=0;frame<3;frame++)for(const [index,n] of population.entries())for(const detail of [0,1,2])for(const kind of Object.keys(labels)){
  const m=mesh(actor(kind,n),frame,detail);
  assert.equal(m.body,cached[index][detail]);
 }
});

test('fifty animated residents have bounded CPU generation and triangle budgets at all three details',t=>{
 for(const detail of [0,1,2]){
  const actors=population.map((n,index)=>actor(Object.keys(labels)[index%3],n));
  for(const n of actors)mesh(n,0,detail);
  const start=performance.now(),cpuStart=process.cpuUsage();let maxTriangles=0;
  for(let frame=0;frame<5;frame++){
   let triangles=0;
   for(const n of actors)triangles+=totalTriangles(mesh(n,frame*.17,detail));
   maxTriangles=Math.max(maxTriangles,triangles);
  }
  const elapsed=performance.now()-start,cpu=process.cpuUsage(cpuStart),cpuMs=(cpu.user+cpu.system)/1000;
  assert.ok(maxTriangles<=[19000,30500,55000][detail]);
  // Broad CPU regression guard only; this does not assert browser, GPU or mobile FPS.
  assert.ok(cpuMs<2500,`LOD ${detail}: five complete population meshes took ${cpuMs.toFixed(1)} ms process CPU`);
  t.diagnostic(`LOD ${detail}: ${maxTriangles} triangles; ${cpuMs.toFixed(1)} ms process CPU (${elapsed.toFixed(1)} ms wall) for five fifty-resident generations`);
 }
});

test('the Cantine utensil and heat are present only for the real cook at the plate',async()=>{
 const {createInteriorRoom,drawCantinePlateHeat,CANTINE_COOK_PLATE}=await import('../interiors.mjs');
 const {resolveVisibleResidentActivity,cantineCookingActor}=await import('../public/visible-resident-activity.js');
 const {residentActivityPose}=await import('../public/visuals.js');
 const room=createInteriorRoom({id:'test-cantine',label:'Cantine',venueIds:['cantine'],venueNames:{},apartmentIds:[]},
  {type:'venue',venueId:'cantine'},[],{foodStations:true});
 const s=room.activityStations.find(a=>a.kinds.includes('food-cook'));
 const alba={id:'alba',x:s.x,z:s.z,height:1,heading:s.heading,activityPose:s.pose,activityStationId:s.id,
  workHeight:s.workHeight,motionPhase:'active',plan:{place:'cantine',kind:'work',foodDuty:'cook'}};
 const cooking={actor:'alba',remaining:5,atPlate:true},ctx={indoors:true,stations:room.activityStations,venueId:'cantine',cooking};
 const depict=(n=alba,over={})=>resolveVisibleResidentActivity(n,{...ctx,...over});
 assert.equal(depict().pose,'cantine-stir');
 for(const [n,opts] of [[alba,{paused:true}],[alba,{cooking:{...cooking,atPlate:false}}],[alba,{cooking:null}],
   [alba,{venueId:'epicerie'}],[{...alba,x:alba.x+.6},{}],[{...alba,walking:true},{}],[{...alba,held:true},{}],
   [{...alba,conversationGesture:'listen'},{}],[{...alba,id:'tao'},{}]]){
  assert.equal(cantineCookingActor(n,{...ctx,...opts}),false);
  assert.notEqual(depict(n,opts)?.pose,'cantine-stir');
 }
 const work={...alba,activityPose:depict().pose};
 const first=residentActivityPose(work,1.2),then=residentActivityPose(work,1.8);
 assert.equal(first.prop,'cantine-spatula');assert.notDeepEqual(first.hands[1],then.hands[1]);
 assert.deepEqual(residentActivityPose({...work,reduceMotion:true},1.2).hands,residentActivityPose({...work,reduceMotion:true},7.2).hands);
 const primitives=(active,reducedMotion,t)=>{
  const items=[];const fn=(...args)=>items.push(args);
  drawCantinePlateHeat({box:fn,cylinder:fn},active,{reducedMotion,t});return items;
 };
 assert.deepEqual(primitives(false,false,1),[]);
 const steady=primitives(true,true,1),animated=primitives(true,false,1);
 assert.ok(steady[0][0]===CANTINE_COOK_PLATE.x&&steady.length<animated.length&&animated.length<=8);
 assert.deepEqual(steady,primitives(true,true,9));assert.notDeepEqual(animated,primitives(true,false,2));
});
