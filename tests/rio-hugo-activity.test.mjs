import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {characters} from '../characters.mjs';
import {LIFE_PROFILES,PLACES,createLifeSimulation,GARDEN_ACTIVITY_SPOTS,supperPlan} from '../simulation.mjs';
import {buildServiceCatalog,cityVenueOpenAt} from '../services.mjs';
import {buildInteriorCatalog,ensureSafeEntrances,createInteriorRoom,layoutInteriorResidents,residentInterior} from '../interiors.mjs';
import {createCityDirector} from '../public/city-director.js';
import {createCityOwnership} from '../public/city-ownership.js';
import {createCityHousing} from '../public/city-housing.js';
import {createStreetTransitions} from '../public/street-transitions.js';
import {createInteriorMotion} from '../public/interior-motion.js';
import {createStreetSpaces} from '../public/street-spaces.js';
import {publicResidentLeisure} from '../public/public-resident-leisure.js';
import {resolveVisibleResidentActivity} from '../public/visible-resident-activity.js';
import {residentActivityPose} from '../public/visuals.js';
import {REAL_GAME_MINUTES_PER_SECOND,advanceSessionGame} from '../public/real-game-clock.js';

const src=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const buildings=new Function(src.slice(src.indexOf('let seed=7814'),src.indexOf('const vertexSrc'))+';return [...colliders,{x:0,z:-115,w:16,d:13,h:64}];')();
const parkFixtures=createStreetSpaces().colliders;
const sidewalk=[...buildings,...parkFixtures].filter(b=>Math.abs(b.x)-b.w/2<7.45);
const services=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
const circle=GARDEN_ACTIVITY_SPOTS['east-resonance'];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const noFurniture=(n,room)=>room.colliders.every(c=>Math.abs(n.x-c.x)>=c.w/2+.31-1e-6||Math.abs(n.z-c.z)>=c.d/2+.31-1e-6);
const insidePose=(n,room)=>resolveVisibleResidentActivity(n,{indoors:true,stations:room.activityStations});

function reset({board=true,closed=false,saved=null,minute=13*60}={}){
 let housing;
 let fixture=closed?{...circle,w:.7,d:.7}:null;
 const fixtures=()=>fixture?[...parkFixtures,fixture]:parkFixtures;
 const ownsSkate=id=>housing?housing.objectIds(id).includes('skate_planche'):null;
 const life=createLifeSimulation(characters,saved,0,{startMinute:minute,offlineCatchUp:false,minutesPerSecond:REAL_GAME_MINUTES_PER_SECOND,
  openAvenue:true,pocketVisits:true,hasSkate:ownsSkate,directorFactory:sim=>{
   const ownership=createCityOwnership({residents:sim.residents,serviceCatalog:services});
   return createCityDirector({residents:sim.residents,fresh:!saved,minute:sim.minute,enableExpansion:true,resolveVenue:ownership.venue,
    venueOpenAt:(id,m)=>cityVenueOpenAt(services,id,m),supperPlan:(n,b,m)=>supperPlan(n.id,b,m),housingFor:()=>housing});
  }});
 const catalog=ensureSafeEntrances(buildInteriorCatalog(buildings,life.residents,PLACES,{streetFrontages:true}));
 housing=createCityHousing({residents:life.residents,catalog,fresh:true});
 housing.seedCanonicalSkate({material:life.director.report('rio')?.storedMaterials||0});
 if(!board)assert.ok(housing.takeGift('rio','skate_planche',{minute}));
 life.setStreetObstacles(()=>sidewalk,{activities:fixtures});
 const street=createStreetTransitions({catalog,crowdRelief:true,exactObstacles:fixtures});
 const interior=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 const place=catalog.buildings.find(b=>b.id===catalog.venueBuilding.place);
 const room=createInteriorRoom(place,{type:'venue',venueId:'place'},life.residents);
 function render(dt=0){
  const locations=Object.fromEntries(life.residents.map(n=>[n.id,residentInterior(n,catalog)]));
  const outside=street.update({residents:life.residents,locations,dt,paused:life.paused});
  const residents=life.residents.filter(n=>locations[n.id]?.venueId==='place'&&street.phase(n.id)==='inside');
  const inside=interior.update({room,residents,allResidents:life.residents,dt,paused:life.paused});
  return {inside,outside};
 }
 function tick(dt=.2){advanceSessionGame(life,dt);return render(dt);}
 const visibleAtCircle=(actor,scene,player=null)=>publicResidentLeisure(actor,{spots:GARDEN_ACTIVITY_SPOTS,actors:scene,obstacles:fixtures(),ownsSkate,player});
 return {life,housing,room,render,tick,street,ownsSkate,visibleAtCircle,unblock(){fixture=null;}};
}

test('actual 13h arrival: Hugo is at the accessible portable projector, not pacing in the street',t=>{
 const city=reset(),actor=city.life.get('hugo');
 assert.equal(actor.plan.stage,'late-social');
 assert.equal(actor.plan.kind,'social');
 assert.equal(actor.plan.directorTag,'visit');
 assert.equal(cityVenueOpenAt(services,'place',city.life.minute),true);
 const view=city.render(),visible=view.inside.find(n=>n.id===actor.id),station=city.room.activityStations.find(s=>s.id===visible?.activityStationId);
 assert.ok(station?.approach.length);
 assert.equal(view.outside.some(n=>n.id===actor.id),false);
 assert.ok(noFurniture(visible,city.room));
 assert.equal(station.communityWorkstation,'projection-prep');
 assert.equal(station.actorId,actor.id);
 assert.equal(dist(visible,station),0);
 assert.deepEqual(insidePose(visible,city.room),{label:'Ajuste l’objectif du projecteur portatif',pose:'repair',gesture:null});
 assert.notDeepEqual(residentActivityPose(visible,.1).hands,residentActivityPose(visible,.3).hands);
 assert.equal(residentActivityPose(visible,.3).prop,'tool');
 assert.notEqual(insidePose({...visible,x:visible.x+.6},city.room).label,station.observableLabel);
 assert.equal(insidePose({...visible,held:true},city.room).label,'Écoute');
 assert.notEqual(insidePose({...visible,conversationGesture:'listen'},city.room).label,station.observableLabel);
 const ops=[];city.room.draw({box:(...a)=>ops.push(a),sphere(){},cylinder(){}});
 assert.ok(ops.some(([x,y,z,w])=>Math.abs(x-station.x)<.10&&y>1&&z<station.z&&w===.82),'actual projector housing rendered by room');
 t.diagnostic(JSON.stringify({place:city.room.title,x:visible.x,z:visible.z,label:station.observableLabel,prop:'tool'}));
});

test('owned board: Rio actually reaches and uses it in separate sets, then walks to the indoor workbench',t=>{
 const c=reset(),rio=c.life.get('rio'),before={...rio},initial=c.render();
 assert.equal(c.ownsSkate('rio'),true);
 assert.equal(c.visibleAtCircle(initial.outside.find(n=>n.id==='rio'),initial.outside),null);
 let distance=0,old=initial.outside.find(n=>n.id==='rio'),first=null,second=null,stretch=false,back=null,arrivalWalk=false;
 for(let i=1;i<=1150&&!back;i++){
  const {outside,inside}=c.tick(),shown=outside.find(n=>n.id==='rio'),inRoom=inside.find(n=>n.id==='rio');
  if(shown&&old)distance+=dist(shown,old);
  old=shown;
  const activity=c.visibleAtCircle(shown,outside);
  if(activity?.pose==='practice-skate'){
   if(first===null)first=i*.2;
   if(stretch&&second===null)second=i*.2;
   assert.equal(residentActivityPose({...shown,activityPose:activity.pose},i*.2).prop,'skateboard');
   assert.equal(c.visibleAtCircle(shown,outside,{...circle}),null,'a nearby Cindy blocks the move');
  }
  if(activity?.pose==='stretch'){
   stretch=true;
   assert.equal(residentActivityPose({...shown,activityPose:activity.pose},i*.2).prop,null);
  }
  if(inRoom?.motionPhase==='arriving'){arrivalWalk||=inRoom.walking;assert.ok(noFurniture(inRoom,c.room));}
  if(inRoom&&insidePose(inRoom,c.room).label.includes('Trace un parcours')){
   assert.equal(inRoom.motionPhase,'active');assert.ok(noFurniture(inRoom,c.room));
   assert.equal(residentActivityPose(inRoom,i*.2).prop,'light-slate');
   back=i*.2;
  }
 }
 assert.ok(dist(before,circle)>18&&distance>39);
 assert.ok(first>10&&first<45&&second>first+35&&back>second+60,JSON.stringify({first,second,back}));
 assert.equal(arrivalWalk,true);
 assert.equal(rio.plan.kind,'work');
 assert.equal(rio.lastTaskKey,rio.plan.exerciseBaseKey);
 assert.equal(rio.plan.place,'place');
 assert.equal(c.life.snapshot(0).residents.find(n=>n.id==='rio').gardenLeisure,undefined);
 t.diagnostic(JSON.stringify({firstSkateSeconds:first,secondSkateSeconds:second,observedAtWorkshopSeconds:back,walkedMetres:Math.round(distance)}));
});

test('no usable board or blocked circle: route-drawing has a real desk, no observed skate and no paused progress',()=>{
 for(const options of [{board:false},{closed:true}]){
  const c=reset(options),rio=c.life.get('rio');c.render();
  let atDesk=false;
  for(let i=0;i<320&&!atDesk;i++){
   const {inside,outside}=c.tick();
   assert.equal(c.visibleAtCircle(outside.find(n=>n.id==='rio'),outside),null);
   const n=inside.find(n=>n.id==='rio');
   atDesk=!!n&&insidePose(n,c.room).pose==='home-project';
  }
  assert.equal(atDesk,true);
  assert.equal(rio.plan.communityWorkstation,'route-prep');
  assert.equal(rio.plan.kind,'work');
  const before=c.life.snapshot(0);
  c.life.paused=true;c.tick(3);c.life.paused=false;
  assert.deepEqual(c.life.snapshot(0),before);
  if(options.closed){
   c.unblock();
   let visible=false;
   for(let i=0;i<650&&!visible;i++){
    const {outside}=c.tick();
    visible=c.visibleAtCircle(outside.find(n=>n.id==='rio'),outside)?.pose==='practice-skate';
   }
   assert.equal(visible,true);
  }
 }
});

test('loss of the board stops a visible pose immediately; original post-break work and meals remain intact',()=>{
 const c=reset(),rio=c.life.get('rio');c.render();
 let visible;
 for(let i=0;i<360;i++){
  const {outside}=c.tick();const n=outside.find(a=>a.id==='rio');
  if(c.visibleAtCircle(n,outside)?.pose==='practice-skate'){visible={n,outside};break;}
 }
 assert.ok(visible);
 assert.ok(c.housing.takeGift('rio','skate_planche',{minute:c.life.minute}));
 assert.equal(c.visibleAtCircle(visible.n,visible.outside),null);
 c.tick();
 assert.equal(rio.plan.communityWorkstation,'route-prep');
 assert.equal(reset({minute:15*60+10}).life.get('rio').plan.kind,'meal');
 assert.equal(reset({minute:16*60+10}).life.get('rio').plan.dutyId,'rio:b');
 assert.equal(reset({minute:16*60+30}).life.get('hugo').plan.place,'galerie');
});

test('ARCH-T16: when the lens bench becomes unavailable Hugo walks to his slate without restarting the plan',()=>{
 const {life,room}=reset(),hugo=life.get('hugo'),interior=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 const plan=hugo.plan,progress=hugo.project;
 const start=interior.update({room,residents:[hugo]})[0];
 const first=room.activityStations.find(s=>s.id===start.activityStationId);
 assert.equal(first.communityWorkstation,'projection-prep');assert.equal(first.fallbackTask,undefined);
 const alternate=room.activityStations.find(s=>s.fallbackTask==='projection-notes');
 assert.ok(alternate);
 const unavailable={...room,activityStations:room.activityStations.filter(s=>s!==first)};
 let moved=false,finish;
 for(let i=0;i<1200;i++){
  const [view]=interior.update({room:unavailable,residents:[hugo],dt:.1});
  assert.ok(noFurniture(view,unavailable));moved||=view.walking;
  if(view.activityStationId===alternate.id&&view.motionPhase==='active'){finish=view;break;}
 }
 assert.equal(moved,true);assert.ok(finish,'reaches the real alternative station');
 assert.equal(finish.activityPose,'home-project');
 assert.match(insidePose(finish,unavailable).label,/Relit les fiches/);
 assert.equal(residentActivityPose(finish,.3).prop,'light-slate');
 assert.equal(hugo.plan,plan);assert.equal(hugo.project,progress);
});
