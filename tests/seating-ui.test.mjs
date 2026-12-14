import test from 'node:test';
import {createStreetSpaces} from '../public/street-spaces.js';
import {seatingPathClear} from '../public/player-seating.js';
import {createAssistanceCases} from '../public/assistance-cases.js';
import {chairMoveIssue} from '../public/room-layout.js';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {characters} from '../characters.mjs';
import {PLACES,createLifeSimulation} from '../simulation.mjs';

function closedService(venueId){return {venueId,status:'closed',deskOpen:false,label:'Guichet fermé.',staffPresentIds:[],staffBusyIds:[],staffExpectedIds:[],staffArrivingIds:[],hours:'08 h 00–20 h 00',nextOpeningMinute:1920,alwaysAvailable:[],campaignAccess:true};}
function enter(f,venueId){assert.equal(f.explore.enter(f.explore.catalog.venueBuilding[venueId],{type:'venue',venueId}),true);}
const panel=f=>f.document.querySelector('#exploration');
const findButton=(f,label)=>buttons(panel(f)).find(n=>n.textContent.includes(label));

class NodeStub {
 constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.attrs={};this.dataset={};this.style={};this.open=false;this.hidden=false;this._text='';this.events={};this.classList={add(){},remove(){},toggle(){}};}
 set textContent(s){this._text=String(s);this.children=[];}get textContent(){return this._text+this.children.map(n=>n.textContent||'').join('');}
 append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}replaceChildren(...nodes){this._text='';this.children=[];this.append(...nodes);}after(n){this.parent?.append(n);}
 setAttribute(k,v){this.attrs[k]=String(v);}addEventListener(k,fn){this.events[k]=fn;}showModal(){this.open=true;}close(){this.open=false;this.events.close?.();}
}
const descendants=node=>[node,...node.children.flatMap(descendants)];
function domFixture(){const body=new NodeStub('body'),map=new Map();for(const [selector,tag]of [['#hud','section'],['.objective','aside'],['.district','div'],['#mapCanvas','canvas'],['#help','dialog'],['#coords','small'],['#map','dialog']]){const n=new NodeStub(tag);body.append(n);map.set(selector,n);}return {body,hidden:false,createElement:tag=>new NodeStub(tag),querySelector(sel){if(map.has(sel))return map.get(sel);return this.querySelectorAll(sel)[0]||null;},querySelectorAll(sel){const nodes=descendants(body);if(sel==='dialog[open]')return nodes.filter(n=>n.tagName==='DIALOG'&&n.open);if(sel.startsWith('#'))return nodes.filter(n=>n.id===sel.slice(1));return [];}};}
async function loadExploration(){let source=await readFile(new URL('../public/exploration.js',import.meta.url),'utf8');const names={'city-directory':'public/city-directory.js','resident-availability':'public/resident-availability.js','scene-focus':'public/scene-focus.js','interiors':'interiors.mjs','campaign':'campaign.mjs','models':'public/models.js','activities':'public/activities.js','relationships':'relationships.mjs','survival':'public/survival.js','interior-motion':'public/interior-motion.js','street-spaces':'public/street-spaces.js','player-held-object':'public/player-held-object.js','player-luggage':'public/player-luggage.js','player-seating':'public/player-seating.js','street-transitions':'public/street-transitions.js','player-seating':'public/player-seating.js','street-spaces':'public/street-spaces.js',experiences:'experiences.mjs','narrative-world':'narrative-world.mjs','world-consequences':'world-consequences.mjs','player-dossier':'public/player-dossier.js'};for(const [name,path]of Object.entries(names))source=source.replaceAll("'/"+name+".js'",JSON.stringify(new URL('../'+path,import.meta.url).href));return (await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).createExploration;}
const createExploration=await loadExploration();
function setup(saved={},options={}){
 const originalDocument=globalThis.document,originalPerformance=globalThis.performance;globalThis.document=domFixture();let now=0;Object.defineProperty(globalThis,'performance',{value:{now:()=>now},configurable:true});
 const buildings=[];for(const side of [-1,1])for(let z=22;z>-110;z-=18){if(z===-32)continue;for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});}buildings.push({x:0,z:-115,w:16,d:13,h:64});
 const sim=createLifeSimulation(characters,null,1000);for(const n of sim.residents)Object.assign(n,{plan:{key:'home',kind:'rest',place:'home'},route:[],walking:false,held:false});const invited=new Set(),privateVenues=new Set(),toasts=[];let saves=0;
 const host={buildings,residents:sim.residents,places:PLACES,player:{x:0,z:20,yaw:0,pitch:0},toast:s=>toasts.push(s),save:()=>saves++,closeChat(){},clearInput(){},getRelationship:id=>({apartmentInvited:invited.has(id)}),canVisitVenue:id=>privateVenues.has(id),buildGeometry:draw=>{draw({box(){},sphere(){},cylinder(){}});return [];},setGeometry(){host.geometryChanges=(host.geometryChanges||0)+1;},getLifeClock:()=>({minute:sim.minute,speed:sim.speed,paused:sim.paused}),advanceLifeMinutes:n=>{const before=sim.minute;sim.minute+=n;return sim.minute-before;}};
 const parks=createStreetSpaces(),cues=[];host.onObservationCue=id=>{cues.push(id);return true;};host.getStreetColliders=()=>[...buildings,...parks.colliders];host.isStreetPositionSafe=(x,z,r=.32,ignore=null)=>x>=-65+r&&x<=65-r&&z>=-105+r&&z<=32-r&&seatingPathClear({colliders:host.getStreetColliders()},{x,z},{x,z},ignore,{bodies:false});
 const statuses=new Map();
 host.getServiceState=venueId=>statuses.get(venueId)||closedService(venueId);
 Object.assign(host,options);
 const explore=createExploration(host,saved);
 const putStaff=(id,venueId,{busy=false,walking=false}={})=>{const n=sim.residents.find(n=>n.id===id);n.held=false;delete n.heldInterior;n.plan={kind:'work',place:venueId,key:'service-ui-'+venueId};n.route=[];n.walking=walking;return n;};
 const setService=(venueId,options={})=>{const value={...closedService(venueId),...options};statuses.set(venueId,value);return value;};
 return {explore,host,sim,parks,cues,invited,privateVenues,toasts,statuses,putStaff,setService,get saves(){return saves;},setNow:n=>now=n,document:globalThis.document,finish(){globalThis.document=originalDocument;Object.defineProperty(globalThis,'performance',{value:originalPerformance,configurable:true});}};
}
function buttons(root){return descendants(root).filter(n=>n.tagName==='BUTTON');}
function click(root,label){const b=buttons(root).find(n=>n.textContent.includes(label));assert.ok(b,'button '+label);assert.ok(!b.disabled,'enabled '+label);b.onclick();}



const sitButton=f=>findButton(f,'S’asseoir');
function seatAt(f,seat=f.explore.seats[0]){Object.assign(f.host.player,seat.approach);f.explore.openSeat(seat.id);sitButton(f).onclick();return seat;}
test('F selects a real park bench, cancel is inert, and seating has a visible stand control',()=>{
 const f=setup();try{
  const seat=f.explore.seats[0];Object.assign(f.host.player,seat.approach);const start={...f.host.player};f.explore.tick(2,true);assert.match(f.document.querySelector('#sceneAction').textContent,/S’asseoir/);f.explore.interact();assert.equal(panel(f).open,false);assert.equal(f.explore.seated,true);f.explore.standUp();Object.assign(f.host.player,start);f.explore.openSeat(seat.id);const cancelButton=sitButton(f);panel(f).close();cancelButton.onclick();assert.equal(f.explore.seated,false);assert.deepEqual(f.host.player,start);
  f.explore.openSeat(seat.id);sitButton(f).onclick();assert.equal(panel(f).open,false);assert.equal(f.explore.seated,true);assert.equal(f.explore.eyeHeight,.95);assert.match(f.document.querySelector('#sceneAction').textContent,/Se lever/);assert.equal(f.explore.canMove(seat.approach.x,seat.approach.z),false);f.explore.interact();assert.equal(f.explore.seated,false);assert.deepEqual({x:f.host.player.x,z:f.host.player.z},seat.approach);assert.equal(f.explore.eyeHeight,1.68);
 }finally{f.finish();}
});
test('seat controls revalidate distance and cannot execute after a newer panel or scene',()=>{
 const f=setup();try{
  const seat=f.explore.seats[0];Object.assign(f.host.player,seat.approach);f.explore.openSeat(seat.id);let stale=sitButton(f);f.host.player.z+=3;stale.onclick();assert.equal(f.explore.seated,false);assert.match(f.toasts.at(-1),/Rejoignez/);
  Object.assign(f.host.player,seat.approach);f.explore.openSeat(seat.id);stale=sitButton(f);f.explore.openNeeds();stale.onclick();assert.equal(f.explore.seated,false);
  f.explore.openSeat(seat.id);stale=sitButton(f);enter(f,'cafe');const position={...f.host.player};stale.onclick();assert.equal(f.explore.seated,false);assert.deepEqual(f.host.player,position);
 }finally{f.finish();}
});
test('sit and stand repeats cannot alter money, inventory, needs, clock, NPCs or durable progress',()=>{
 const f=setup();try{
  const seat=f.explore.seats[0];Object.assign(f.host.player,seat.approach);const before=f.explore.snapshot(),clock=f.sim.minute,npcs=structuredClone(f.sim.residents);
  for(let i=0;i<5;i++){f.explore.openSeat(seat.id);const old=sitButton(f);old.onclick();old.onclick();assert.equal(f.explore.seated,true);assert.equal(f.explore.standUp({silent:true}),true);assert.equal(f.explore.standUp({silent:true}),true);}
  const after=f.explore.snapshot();assert.deepEqual(after.survival,before.survival);assert.deepEqual(after.daily,before.daily);assert.deepEqual(after.campaign,before.campaign);assert.deepEqual(after.experiences,before.experiences);assert.deepEqual(after.activities,before.activities);assert.equal(f.sim.minute,clock);assert.deepEqual(f.sim.residents,npcs);
 }finally{f.finish();}
});
test('scene navigation resets the posture and cannot carry a seat through an invitation gate',()=>{
 const f=setup();try{
  seatAt(f);const home=f.explore.catalog.homeBuilding[f.sim.residents[0].id];assert.equal(f.explore.enter(home,{type:'apartment',residentId:f.sim.residents[0].id}),false);assert.equal(f.explore.seated,true,'denied action does not abandon seat inside its collider');
  enter(f,'cafe');assert.equal(f.explore.seated,false);assert.equal(f.explore.eyeHeight,1.68);assert.equal(f.explore.seats.length,10);seatAt(f);assert.equal(f.explore.seated,true);f.explore.exit();assert.equal(f.explore.seated,false);assert.equal(f.explore.eyeHeight,1.68);assert.equal(f.host.isStreetPositionSafe(f.host.player.x,f.host.player.z),true);
 }finally{f.finish();}
});
test('snapshot saves a safe standing point, ignores forged posture and rejects old furniture overlaps',()=>{
 let saved;const f=setup({survival:{version:2,credits:237,inventory:{pain:4,eau:3}},activities:{version:1,completed:{basket:2}}});try{
  const seat=seatAt(f);saved=f.explore.snapshot();assert.equal(f.explore.seated,true);assert.deepEqual({x:saved.location.x,z:saved.location.z},seat.approach);assert.equal('seated'in saved,false);assert.equal(saved.survival.credits,237);
 }finally{f.finish();}
 const g=setup({...saved,seated:true,seatState:{x:999,z:999}});try{assert.equal(g.explore.restoreLocation(),true);assert.equal(g.explore.seated,false);assert.equal(g.explore.eyeHeight,1.68);assert.equal(g.explore.survivalView.credits,237);assert.equal(g.explore.survivalView.inventory.pain,4);assert.equal(g.explore.snapshot().activities.completed.basket,2);assert.equal(g.host.isStreetPositionSafe(g.host.player.x,g.host.player.z),true);}finally{g.finish();}
 const seat=createStreetSpaces().seats[0],h=setup({...saved,location:{...saved.location,x:seat.x,z:seat.z}});try{assert.equal(h.explore.restoreLocation(),false);assert.equal(h.explore.seated,false);assert.equal(h.host.isStreetPositionSafe(h.host.player.x,h.host.player.z),true);}finally{h.finish();}
});
test('interior occupied seat does not move its resident and player reservation blocks future assignment',()=>{
 const f=setup();try{
  const n=f.sim.residents.find(n=>n.id==='ada');n.plan={kind:'leisure',place:'cafe',key:'reading'};enter(f,'cafe');const rendered=f.explore.visibleResidents(),actor=rendered.find(a=>a.id===n.id),seat=f.explore.seats.find(s=>s.stationId===actor.activityStationId);assert.ok(seat);
  Object.assign(f.host.player,seat.approach);f.explore.openSeat(seat.id);assert.match(panel(f).textContent,/occupée ou réservée/);const before=structuredClone(f.sim.residents),position={x:actor.x,z:actor.z};sitButton(f).onclick();assert.equal(f.explore.seated,false);assert.deepEqual(f.sim.residents,before);const afterward=f.explore.visibleResidents().find(a=>a.id===n.id);assert.deepEqual({x:afterward.x,z:afterward.z},position);
  panel(f).close();const free=f.explore.seats.find(s=>s.stationId!==actor.activityStationId);seatAt(f,free);assert.equal(f.explore.seated,true);
  for(const other of f.sim.residents.filter(x=>x.id!==n.id).slice(0,9))other.plan={kind:'leisure',place:'cafe',key:'visiting'};
  for(let i=0;i<10;i++){f.explore.visibleResidents();assert.ok(!f.explore.visibleResidents().some(a=>a.activityStationId===free.stationId));}
  assert.equal(f.explore.seated,true);
 }finally{f.finish();}
});
test('stand remains blocked when a fresh obstacle occupies the exit and succeeds when released',()=>{
 const f=setup();try{const seat=seatAt(f),original=f.host.getStreetColliders;let blocked=true;f.host.getStreetColliders=()=>[...original(),...(blocked?[{id:'temporary-obstacle',...seat.approach,w:.5,d:.5}]:[])];const before={...f.host.player};assert.equal(f.explore.standUp({silent:true}),false);assert.equal(f.explore.seated,true);assert.deepEqual(f.host.player,before);f.explore.interact();assert.match(f.toasts.at(-1),/bloque/);blocked=false;assert.equal(f.explore.standUp(),true);assert.equal(f.explore.seated,false);}finally{f.finish();}
});
test('park objects require nearby street context, choices play only requested local cues and stay reward-free',()=>{
 const f=setup();try{
  assert.equal(f.explore.openStreetObject('mist-regulator'),false);const mist=f.parks.hotspots.find(p=>p.id==='mist-regulator');Object.assign(f.host.player,mist);const before=f.explore.snapshot().survival;f.explore.tick(2,true);f.explore.interact();assert.match(panel(f).textContent,/racines/);click(panel(f),'Vers les racines');assert.equal(f.explore.seated,false);assert.deepEqual(f.explore.snapshot().survival,before);assert.equal(f.cues.length,0);
  const sound=f.parks.hotspots.find(p=>p.id==='resonant-membranes');Object.assign(f.host.player,{x:sound.x,z:sound.z});f.explore.openStreetObject(sound.id);const stale=findButton(f,'Jouer un motif');assert.equal(f.cues.length,0);stale.onclick();assert.deepEqual(f.cues,['garden']);stale.onclick();assert.deepEqual(f.cues,['garden'],'stale response cannot replay');
  f.explore.openStreetObject(sound.id);const moved=findButton(f,'Jouer un motif');f.host.player.x+=5;moved.onclick();assert.deepEqual(f.cues,['garden']);Object.assign(f.host.player,{x:sound.x,z:sound.z});f.explore.openStreetObject(sound.id);const changed=findButton(f,'Jouer un motif');enter(f,'cafe');changed.onclick();assert.deepEqual(f.cues,['garden']);assert.equal(f.explore.openStreetObject(sound.id,'listen'),false);assert.deepEqual(f.explore.snapshot().survival,before);
 }finally{f.finish();}
});
test('real door arrivals reserve seats before arrival and respect an already seated player',()=>{
 const f=setup();try{
  let frame=0;f.host.getPresentationFrame=()=>frame;f.host.getPresentationDelta=()=>.05;
  const building=f.explore.catalog.buildings.find(b=>b.id===f.explore.catalog.venueBuilding.cafe),door=building.door;
  const first=f.sim.residents.find(n=>n.id==='tao'),second=f.sim.residents.find(n=>n.id==='ada');
  for(const [i,n]of[first,second].entries())Object.assign(n,{x:door.x-Math.sin(door.yaw)*2.2+Math.cos(door.yaw)*i*3,z:door.z+Math.cos(door.yaw)*2.2+Math.sin(door.yaw)*i*3,plan:{kind:'leisure',place:'jardin',outdoor:true,key:'outside-'+n.id},route:[],walking:false});
  f.explore.visibleResidents();enter(f,'cafe');first.plan={kind:'leisure',place:'cafe',key:'cafe-first'};
  const step=()=>{frame++;return f.explore.visibleResidents();};let arrival;
  for(let i=0;i<1200;i++){arrival=step().find(n=>n.id===first.id);if(arrival)break;}
  assert.ok(arrival);assert.notEqual(arrival.motionPhase,'active');const reserved=f.explore.seats.find(s=>s.stationId===arrival.activityStationId);assert.ok(reserved);
  Object.assign(f.host.player,reserved.approach);f.explore.openSeat(reserved.id);assert.match(panel(f).textContent,/occupée ou réservée/);const before={x:arrival.x,z:arrival.z};sitButton(f).onclick();assert.equal(f.explore.seated,false);const unchanged=f.explore.visibleResidents().find(n=>n.id===first.id);assert.deepEqual({x:unchanged.x,z:unchanged.z},before);
  panel(f).close();const free=f.explore.seats.find(s=>s.stationId!==reserved.stationId&&Math.hypot(s.x-arrival.x,s.z-arrival.z)>2);assert.ok(free);seatAt(f,free);assert.equal(f.explore.seated,true);
  second.plan={kind:'leisure',place:'cafe',key:'cafe-second'};let incoming;
  for(let i=0;i<1600;i++){const actors=step();assert.ok(!actors.some(a=>a.activityStationId===free.stationId));incoming=actors.find(n=>n.id===second.id);if(incoming?.motionPhase==='active')break;}
  assert.equal(incoming?.motionPhase,'active');assert.notEqual(incoming.activityStationId,free.stationId);assert.equal(f.explore.seated,true);
 }finally{f.finish();}
});
test('discoverable seat prompt explains approach, disables unavailable action, and enables comfortable placement',()=>{
 const f=setup();try{
  const seat=f.explore.seats[0];Object.assign(f.host.player,{x:seat.approach.x,z:seat.approach.z+.9});f.explore.tick(2,true);assert.match(f.document.querySelector('#sceneAction').textContent,/Voir l’assise.*0,9 m/);f.explore.interact();assert.equal(sitButton(f).disabled,true);assert.match(panel(f).textContent,/Fermez ce panneau.*rapprochez-vous/);assert.match(sitButton(f).title,/devant du siège/);
  panel(f).close();Object.assign(f.host.player,{x:seat.approach.x+.65,z:seat.approach.z});f.explore.tick(3,true);assert.match(f.document.querySelector('#sceneAction').textContent,/S’asseoir/);f.explore.interact();assert.equal(panel(f).open,false);assert.equal(f.explore.seated,true);
 }finally{f.finish();}
});
test('obstacles and reservations leave seating disabled with the actual reason',()=>{
 const f=setup();try{const seat=f.explore.seats[0],original=f.host.getStreetColliders;Object.assign(f.host.player,seat.approach);f.host.getStreetColliders=()=>[...original(),{id:'blocking-wall',x:seat.x,z:(seat.z+seat.approach.z)/2,w:1,d:.01}];f.explore.openSeat(seat.id);assert.equal(sitButton(f).disabled,true);assert.match(panel(f).textContent,/bloqué/);assert.equal(f.explore.seated,false);}finally{f.finish();}
});

test('an older café save outside the compact envelope resumes at its safe entrance without losing money or progress',()=>{
 const f=setup();let saved;try{
  enter(f,'cafe');saved=f.explore.snapshot();saved.location={...saved.location,x:6.7,z:7,yaw:1,pitch:.2};saved.survival.credits=237;saved.survival.objectProgress.repair_lamp=2;
 }finally{f.finish();}
 const resumed=setup(saved);try{
  assert.equal(resumed.explore.restoreLocation(),true);assert.equal(resumed.explore.current.venueId,'cafe');
  assert.deepEqual({x:resumed.host.player.x,z:resumed.host.player.z},{x:resumed.explore.room.spawn.x,z:resumed.explore.room.spawn.z});
  assert.equal(resumed.explore.canMove(resumed.host.player.x,resumed.host.player.z),true);
  assert.equal(resumed.explore.snapshot().survival.credits,237);assert.equal(resumed.explore.snapshot().survival.objectProgress.repair_lamp,2);
 }finally{resumed.finish();}
});

test('assistance finds a usable seat in the actual room, guides without teleporting, and proves the actual sit',()=>{
 const f=setup();try{
  const reports=[];f.host.onSeatVerified=r=>reports.push(r);enter(f,'bar');
  assert.equal(f.explore.seats.length,7);
  const seat=f.explore.seats[0],p=f.host.player;
  const c=f.explore.room;
  const start=[-.9,.9,-1.2,1.2].flatMap(d=>[{x:seat.approach.x+d,z:seat.approach.z},{x:seat.approach.x,z:seat.approach.z+d}]).find(point=>
   seatingPathClear({colliders:c.colliders,width:c.width,depth:c.depth},point,seat.approach)&&!f.explore.seats.some(s=>Math.hypot(point.x-s.approach.x,point.z-s.approach.z)<=.75));
  assert.ok(start);Object.assign(p,start);
  const guidance=f.explore.assessSeatHelp();
  assert.equal(guidance.reason,'approach');assert.equal(f.explore.actOnSeatHelp(guidance.scene,guidance.seat.id),true);
  assert.deepEqual({x:p.x,z:p.z},start);assert.equal(reports.length,0);
  const nearly={x:guidance.seat.approach.x,z:guidance.seat.approach.z};
  Object.assign(p,nearly);
  assert.equal(f.explore.actOnSeatHelp(guidance.scene,guidance.seat.id),true);
  assert.equal(f.explore.seated,true);assert.equal(reports.length,1);assert.equal(reports[0].seating.seat.id,guidance.seat.id);
  f.explore.exit();assert.equal(f.explore.actOnSeatHelp(guidance.scene,guidance.seat.id),false);
 }finally{f.finish();}
});

test('CAS-06: hold a real bottle, block the exit, then stand and restore controls without losing or duplicating it',()=>{
 const f=setup({survival:{version:2,credits:23,inventory:{eau:2}}});let saved;
 try{
  f.explore.openInventory();click(panel(f),'Prendre en main · Eau filtrée');
  assert.equal(f.explore.heldObject.id,'eau');assert.equal(panel(f).open,false);
  const seat=seatAt(f),original=f.host.getStreetColliders;let blocked=true;
  f.host.getStreetColliders=()=>[...original(),...(blocked?[{id:'cas06-fixture',...seat.approach,w:.5,d:.5}]:[])];
  const initial=f.explore.snapshot(),seatedAt={...f.host.player};
  assert.equal(f.explore.standUp({silent:true}),false);
  f.explore.tick(2,true);
  assert.match(f.document.querySelector('#sceneAction').textContent,/Sortie bloquée.*se lever/);
  assert.equal(f.explore.seated,true);
  assert.deepEqual(f.host.player,seatedAt);
  assert.equal(f.explore.canMove(seat.approach.x,seat.approach.z),false);
  f.explore.openInventory();
  assert.match(panel(f).textContent,/En main · Eau filtrée/);
  assert.equal(findButton(f,'Déposer au sol').disabled,true);
  panel(f).close();
  assert.deepEqual(f.explore.snapshot().playerObjects,initial.playerObjects);
  blocked=false;
  f.explore.interact();
  assert.equal(f.explore.seated,false);assert.equal(f.explore.eyeHeight,1.68);
  assert.equal(f.host.isStreetPositionSafe(f.host.player.x,f.host.player.z),true);
  assert.deepEqual({x:f.host.player.x,z:f.host.player.z},seat.approach);
  assert.notEqual(f.explore.canMove(seat.approach.x,seat.approach.z),false);
  f.explore.openInventory();assert.equal(findButton(f,'Déposer au sol').disabled,false);panel(f).close();
  saved=f.explore.snapshot();assert.deepEqual(saved.playerObjects,initial.playerObjects);
  assert.deepEqual(saved.survival.inventory,initial.survival.inventory);assert.equal(saved.survival.credits,23);
  assert.equal(f.explore.droppedObjects.length,0);
 }finally{f.finish();}
 const resumed=setup(saved);try{
  assert.equal(resumed.explore.restoreLocation(),true);
  assert.equal(resumed.explore.heldObject.id,'eau');
  assert.equal(resumed.explore.survivalView.inventory.eau,2);
 }finally{resumed.finish();}
});

test('each public bridge links two real landings in both directions via the scene controls and restores its interior',()=>{
 let saved;
 const f=setup({}, {streetFrontages:true});try{
  const pairs=f.explore.catalog.buildings.flatMap(b=>(b.skybridges||[]).map(route=>({b,route})));
  assert.equal(pairs.length,4,'two bridges, two legitimate entrances each');
  for(const {b,route} of pairs){
   f.explore.enter(b.id,{type:'lobby'});
   assert.equal(f.explore.enter(b.id,{type:'bridge',floor:route.floor,bridgeId:route.id}),false);
   assert.equal(f.explore.enter(b.id,{type:'landing',floor:route.floor}),true);
   const portal=f.explore.room.hotspots.find(x=>x.kind==='bridge-entry'&&x.bridgeId===route.id);
   assert.ok(portal);assert.match(portal.label,new RegExp(route.to.split(',')[0]));
   let t=3+10*pairs.indexOf(pairs.find(p=>p.b.id===b.id));Object.assign(f.host.player,{x:0,z:0,yaw:0});f.explore.tick(t,true);f.explore.interact();
   assert.equal(f.explore.current.type,'landing','the F shortcut is not reachable from the center of the landing');
   Object.assign(f.host.player,{x:portal.x,z:portal.z+.9,yaw:0});f.explore.tick(t+.3,true);f.explore.interact();
   assert.equal(f.explore.current.type,'bridge');assert.equal(f.explore.current.bridgeId,route.id);
   const next=f.explore.room.hotspots.find(p=>p.to===route.otherBuildingId);
   assert.ok(Math.abs(f.host.player.z-next.z)>12,'destination requires crossing the span');
   assert.equal(f.explore.canMove(1.48,0),false,'rails block falling');
   for(const step of [0,.25,.5,.75,1]){
    const z=f.host.player.z+(next.z*.96-f.host.player.z)*step;
    assert.equal(f.explore.canMove(0,z),true);
   }
   saved=f.explore.snapshot();
   assert.equal(saved.location.type,'bridge');
   Object.assign(f.host.player,{x:0,z:next.z*.96,yaw:next.z<0?0:Math.PI});f.explore.tick(t+.6,true);f.explore.interact();
   assert.deepEqual(f.explore.current,{buildingId:route.otherBuildingId,type:'landing',floor:route.floor});
   assert.ok(f.explore.room.hotspots.some(p=>p.kind==='bridge-entry'&&p.bridgeId===route.id));
  }
 }finally{f.finish();}
 const g=setup(saved,{streetFrontages:true});try{
  assert.equal(g.explore.restoreLocation(),true);
  assert.equal(g.explore.current.bridgeId,saved.location.bridgeId);
  assert.equal(g.explore.current.buildingId,saved.location.buildingId);
  assert.equal(g.explore.canMove(g.host.player.x,g.host.player.z),true);
 }finally{g.finish();}
});

test('an aerial apartment requires the real balcony door and preserves knock and invitation',()=>{
 const f=setup();try{
  const id='ada',b=f.explore.catalog.buildings.find(b=>b.id===f.explore.catalog.homeBuilding[id]);
  const pad={id:'balcony:'+b.id+':'+id,buildingId:b.id,door:{x:42,z:-30}},routed=[],returned=[];
  let near=false;Object.assign(f.host,{rearResidence:value=>value===b.id,apartmentBalcony:value=>value===id?pad:null,
   atApartmentBalcony:value=>near&&value===id,routeToApartmentAir:value=>(routed.push(value),true),routeToApartmentBalcony:value=>(routed.push(value),true),returnApartmentBalcony:value=>returned.push(value)});
  const n=f.sim.residents.find(row=>row.id===id);n.plan={kind:'meal',place:'home',key:'at-home'};n.walking=false;n.route=[];
  assert.equal(f.explore.knockAtResidence(id),true);assert.deepEqual(routed,[id]);assert.equal(f.explore.current,null);
  f.invited.add(id);assert.equal(f.explore.enter(b.id,{type:'apartment',residentId:id}),true);assert.equal(f.explore.current,null,'an invitation does not teleport');
  near=true;f.invited.delete(id);assert.equal(f.explore.enter(b.id,{type:'apartment',residentId:id}),false,'the balcony does not grant permission');
  f.invited.add(id);f.explore.openBalconyDoor(id);
  assert.match(panel(f).textContent,/SUR LE BALCON/);click(panel(f),'Sonner · Ding dong');
  assert.match(panel(f).textContent,/Ding dong/);click(panel(f),'Accepter et entrer');
  assert.equal(f.explore.current.residentId,id);
  f.explore.exit(false,true);
  assert.equal(f.explore.current,null);assert.deepEqual(returned,[pad]);
  near=false;
  assert.equal(f.explore.enter(b.id,{type:'lobby'}),true);
  const floor=b.roomFloors.apartments[id];
  assert.equal(f.explore.enter(b.id,{type:'landing',floor}),true);
  const marker=f.explore.room.hotspots.find(x=>x.selection?.residentId===id);
  assert.ok(marker,'same apartment also has the normal door on its landing');
  Object.assign(f.host.player,marker);
  f.explore.openBalconyDoor(id);
  click(panel(f),'Sonner · Ding dong');click(panel(f),'Accepter et entrer');
  assert.equal(f.explore.current.residentId,id);assert.equal(f.explore.current.floor,floor);
 }finally{f.finish();}
});

test('CAS-05: fixed café chairs keep their visible geometry, reject stale placement flags and retain safe seating',()=>{
 const f=setup({}, {chairMoveIssue,chairVerificationUI:()=>true});let saved,geometry,seats;
 try{
  enter(f,'cafe');seats=f.explore.seats;geometry=structuredClone(f.explore.room.colliders);
  assert.equal(seats.length,10);assert.ok(seats.every(s=>!s.movable));
  const chair=seats[0];Object.assign(f.host.player,chair.approach);
  const before=f.explore.snapshot();f.explore.openSeat(chair.id);
  assert.equal(findButton(f,'Décaler la chaise'),undefined);
  assert.equal(findButton(f,'Remettre la chaise'),undefined);
  assert.equal(findButton(f,'Vérifier une pose devant la porte'),undefined);
  const stale=sitButton(f);panel(f).close();stale.onclick();assert.equal(f.explore.seated,false);
  f.explore.openSeat(chair.id);click(panel(f),'S’asseoir');
  assert.equal(f.explore.seatState.seat.id,chair.id);assert.equal(f.explore.standUp(),true);
  assert.deepEqual(f.explore.room.colliders,geometry);
  assert.deepEqual(f.explore.snapshot().survival,before.survival);
  saved={...f.explore.snapshot(),cafeChairPose:1};
 }finally{f.finish();}
 const g=setup(saved,{chairMoveIssue});try{
  assert.equal(g.explore.restoreLocation(),true);
  assert.deepEqual(g.explore.room.colliders,geometry,'legacy chair pose never moves only the collider of a baked chair');
  assert.deepEqual(g.explore.seats,seats);
  const chair=g.explore.seats[0];Object.assign(g.host.player,chair.approach);
  const obstacle={x:chair.approach.x,z:chair.approach.z,w:.1,d:.1};g.explore.room.colliders.push(obstacle);
  g.explore.openSeat(chair.id);const position={...g.host.player};assert.equal(sitButton(g).disabled,true);
  sitButton(g).onclick();assert.equal(g.explore.seated,false);assert.deepEqual(g.host.player,position);
  g.explore.room.colliders.pop();g.explore.openSeat(chair.id);click(panel(g),'S’asseoir');
  assert.equal(g.explore.seated,true);assert.equal(g.explore.standUp(),true);
 }finally{g.finish();}
});

test('CAS-07: carry the exact original seat need through a missing interaction and reopen its own controls without forcing a sit',()=>{
 const f=setup();try{
  const seat=f.explore.seats[0],scene=f.explore.escortScene(),base=f.host.getStreetColliders;
  let missing=true;
  f.host.getStreetColliders=()=>base().filter(c=>!missing||c.id!==seat.colliderId);
  const cases=createAssistanceCases();const verified=[];
  f.host.onSeatVerified=d=>{verified.push(d);cases.verify({...d,minute:1003});};
  Object.assign(f.host.player,seat.approach);
  const missingSeat=f.explore.assessSeatHelp(seat.id);
  assert.equal(missingSeat.reason,'unsupported');assert.equal(missingSeat.seat,null);
  cases.report({scene,reason:missingSeat.reason,seat:seat.id,reportedBy:'hugo',minute:1000});
  assert.equal(f.explore.reopenSeatAction(scene,seat.id),false);
  assert.equal(panel(f).open,false);assert.equal(verified.length,0);
  const afterReload=createAssistanceCases(cases.snapshot()).list()[0];
  assert.equal(afterReload.seat,seat.id);assert.equal(afterReload.reason,'unsupported');

  missing=false;
  assert.equal(f.explore.assessSeatHelp(afterReload.seat).seat.id,seat.id);
  const ready=cases.report({...afterReload,reason:'ready',seat:seat.id,minute:1002}).row;
  assert.equal(ready.at,1000);
  const starting={...f.host.player};
  assert.equal(f.explore.reopenSeatAction(scene,seat.id),true);
  assert.equal(panel(f).open,true);
  assert.equal(f.explore.seated,false);assert.deepEqual(f.host.player,starting);
  assert.equal(cases.list()[0].reason,'ready');assert.equal(verified.length,0);
  const old=sitButton(f);
  panel(f).close();old.onclick();assert.equal(f.explore.seated,false);
  assert.equal(f.explore.reopenSeatAction(scene,seat.id),true);
  sitButton(f).onclick();assert.equal(f.explore.seated,true);
  assert.equal(verified.length,1);assert.equal(verified[0].seating.seat.id,seat.id);
  assert.equal(cases.list()[0].reason,'verified');
  enter(f,'cafe');
  assert.equal(f.explore.reopenSeatAction(scene,seat.id),false);
 }finally{f.finish();}
});

test('a new café visit leads from the entrance to a real reversible action, without extra admin controls',()=>{
 const sounds=[],f=setup({}, {chairMoveIssue,onCityActionCue:id=>sounds.push(id)});
 try{
  enter(f,'cafe');
  assert.match(f.toasts.at(-1),/bouton « Piste ».*repères facultatifs.*Oscar/);
  const {player}=f.host,chair=[...f.explore.seats].sort((a,b)=>Math.hypot(a.approach.x-player.x,a.approach.z-player.z)-Math.hypot(b.approach.x-player.x,b.approach.z-player.z))[0];
  assert.ok(chair&&!chair.movable);
  f.explore.openSeat(chair.id);
  assert.equal(sitButton(f).disabled,true);assert.equal(findButton(f,'Décaler la chaise'),undefined);
  assert.ok(!buttons(panel(f)).some(b=>b.textContent.includes('Vérifier une pose')));
  panel(f).close();

  const step=.20,start={x:player.x,z:player.z},queue=[[0,0]],from=new Map([['0,0',null]]);
  const position=([i,j])=>({x:start.x+i*step,z:start.z+j*step});
  let hit;
  for(let cursor=0;cursor<queue.length;cursor++){
   const [i,j]=queue[cursor],p=position([i,j]);
   if(Math.hypot(p.x-chair.approach.x,p.z-chair.approach.z)<.19){hit=[i,j];break;}
   for(const [di,dj] of [[0,1],[0,-1],[1,0],[-1,0]]){
    const next=[i+di,j+dj],key=next.join(','),n=position(next);
    if(from.has(key)||!f.explore.canMove(n.x,n.z))continue;
    from.set(key,[i,j]);queue.push(next);
   }
  }
  assert.ok(hit,'a walkable route from the doorway reaches the chair');
  const path=[];for(let q=hit;q;q=from.get(q.join(',')))path.push(position(q));
  for(const p of path.reverse()){assert.ok(f.explore.canMove(p.x,p.z));Object.assign(player,p);}
  player.yaw=Math.atan2(chair.x-player.x,player.z-chair.z);
  const before=f.explore.snapshot().survival;
  f.explore.tick(2,true);
  assert.match(f.document.querySelector('#sceneAction').textContent,/S’asseoir/);
  f.explore.interact();
  assert.equal(panel(f).open,false);assert.equal(f.explore.seated,true);
  assert.equal(f.explore.seatState.seat.id,chair.id);
  assert.equal(f.explore.standUp(),true);assert.equal(f.explore.seated,false);
  assert.deepEqual(f.explore.snapshot().survival,before);
  assert.equal(sounds.filter(id=>id==='chair-slide').length,0);
  assert.ok(f.explore.canMove(player.x,player.z));
  f.explore.exit();enter(f,'cafe');
  assert.doesNotMatch(f.toasts.at(-1),/Le café rénové est dans ta partie/);
 }finally{f.finish();}
});

test('CAS-04: a visible seat blocked by a partition cannot teleport Cindy and the chat opens a real diagnostic',async()=>{
 const {isSeatingRequest,isSeatingFollowUp,SEAT_DIAGNOSES}=await import('../public/assistance-cases.js');
 const {runInNewContext}=await import('node:vm');
 const g=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const logic=g.slice(g.indexOf('function seatAssistance('),g.indexOf('function answerEscort('));
 const f=setup();
 try{
  const seat=f.explore.seats[0],base=f.host.getStreetColliders;
  // Fixture restricts all nearby seats, leaving distant park furniture intact.
  f.host.getStreetColliders=()=>[...base(),...f.explore.seats.filter(s=>Math.hypot(s.x-seat.x,s.z-seat.z)<10).map((s,i)=>({
   id:'qa-partition-'+i,x:(s.x+s.approach.x)/2,z:(s.z+s.approach.z)/2,w:.12,d:.12}))];
  Object.assign(f.host.player,seat.approach);
  const pos={...f.host.player};f.explore.openSeat(seat.id);
  assert.equal(sitButton(f).disabled,true);assert.match(panel(f).textContent,/bloqué/);
  sitButton(f).onclick();assert.deepEqual(f.host.player,pos);assert.equal(f.explore.seated,false);panel(f).close();
  const cases=createAssistanceCases(),lines=[],log=[],buttons=[];
  const fn=runInNewContext('let seatingThread=null;'+logic+';seatAssistance',{started:true,document:f.document,airPlayer:false,
    explore:f.explore,life:{minute:1000},assistanceCases:cases,isSeatingRequest,isSeatingFollowUp,SEAT_DIAGNOSES,
    performance:{now:()=>5},recordResidentLine:(_n,_t,line)=>lines.push(line),
    godWorkshop:{record:r=>log.push(r)},toast(){},soundscape:{cue(){}},
    actionButton:s=>s,$:()=>({append:b=>buttons.push(b)})});
  assert.equal(fn({id:'hugo'},'Peux-tu m’aider à m’asseoir ?'),true);
  assert.equal(cases.list()[0].reason,'blocked');assert.equal(log[0].reason,'blocked');
  assert.match(lines[0],/passage dégagé/);assert.deepEqual(buttons,[]);
  assert.deepEqual(f.host.player,pos);assert.equal(f.explore.seated,false);
 }finally{f.finish();}
});

test('CAS-24: past, quoted or hypothetical speech is inert; a present request cannot invent moving controls for fixed café chairs',async()=>{
 const {isChairMoveRequest,SEAT_DIAGNOSES}=await import('../public/assistance-cases.js');
 const {runInNewContext}=await import('node:vm');
 const s=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const logic=s.slice(s.indexOf('function chairMoveAssistance('),s.indexOf('function seatAssistance('));
 const f=setup({}, {chairMoveIssue});
 try{
  enter(f,'cafe');const chair=f.explore.seats[0],diego={id:'diego'},lines=[],buttons=[];
  Object.assign(f.host.player,chair.approach);const baseline=f.explore.snapshot();
  const env={isChairMoveRequest,SEAT_DIAGNOSES,explore:f.explore,residentWithinReach:()=>true,chatNpc:diego,
   worldSession:{owned:true},life:{paused:false},closeChat(){},toast(){},recordResidentLine:(_n,_t,line)=>lines.push(line),
   actionButton:(label,run)=>({label,run}),$:()=>({append:b=>buttons.push(b)})};
  const ask=runInNewContext(logic+';chairMoveAssistance',env);
  for(const phrase of ['Hier, je voulais déplacer cette chaise','Si on déplaçait cette chaise ?', 'Ne déplace pas cette chaise','Elle a dit « déplace cette chaise »','« Déplace cette chaise »']){
   assert.equal(ask(diego,phrase),false,phrase);
  }
  assert.deepEqual(lines,[]);assert.deepEqual(buttons,[]);assert.deepEqual(f.explore.snapshot(),baseline);
  assert.equal(ask(diego,'Peux-tu déplacer cette chaise ?'),true);
  assert.equal(panel(f).open,false);assert.deepEqual(f.explore.snapshot(),baseline);
  assert.match(lines[0],/Je ne trouve pas la chaise qu’on peut déplacer ici/);
  assert.deepEqual(buttons,[]);assert.deepEqual(f.explore.snapshot(),baseline);
  f.explore.openSeat(chair.id);assert.equal(findButton(f,'Décaler la chaise'),undefined);
  click(panel(f),'S’asseoir');assert.equal(f.explore.seatState.seat.id,chair.id);
  assert.equal(f.explore.standUp(),true);
 }finally{f.finish();}
});

test('ARCH-T01: identified café chair keeps the player standing on a late blocked approach, then seats and releases the same place',async()=>{
 const {isSeatingRequest,isSeatingFollowUp,SEAT_DIAGNOSES}=await import('../public/assistance-cases.js');
 const {createGodWorkshop}=await import('../public/god-workshop.js');
 const {runInNewContext}=await import('node:vm');
 const g=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const dialog=g.slice(g.indexOf('function seatAssistance('),g.indexOf('function answerEscort('));
 const observer=g.slice(g.indexOf(' onSeatVerified(details){'),g.indexOf(' openAirDesk:'));
 const f=setup();try{
  enter(f,'cafe');
  const seat=f.explore.seats[0];assert.ok(seat&&!seat.movable);
  Object.assign(f.host.player,seat.approach);
  const scene=f.explore.escortScene(),position={...f.host.player},controls=[],lines=[];
  const cases=createAssistanceCases(),work=createGodWorkshop(),npc={id:'diego'};
  assert.equal(f.explore.assessSeatHelp(seat.id).reason,'ready');
  // Explicitly identify the requested chair as the prior diagnosis does.
  cases.report({scene,venue:'cafe',reportedBy:npc.id,reason:'approach',seat:seat.id,minute:999});
  const deps={started:true,document:f.document,airPlayer:false,explore:f.explore,life:{minute:1000},chatNpc:npc,performance:{now:()=>200},
   assistanceCases:cases,isSeatingRequest,isSeatingFollowUp,SEAT_DIAGNOSES,godWorkshop:work,
   recordResidentLine:(_n,_q,line)=>lines.push(line),soundscape:{cue(){}},toast:m=>f.toasts.push(m),
   actionButton:(label,run)=>({label,run}),closeChat(){},saveLife(){},$:()=>({append:b=>controls.push(b)})};
  f.host.onSeatVerified=runInNewContext('({'+observer+'}).onSeatVerified',deps);
  const ask=runInNewContext('let seatingThread=null;'+dialog+';seatAssistance',deps);
  assert.ok(ask(npc,'Peux-tu m’aider à m’asseoir ?'));const stale=controls.at(-1);
  assert.equal(stale.label,'Essayer cette place');assert.equal(cases.list()[0].seat,seat.id);
  const blocker={id:'qa-late-seat-collider',...seat.approach,w:.12,d:.12};
  const colliders=f.explore.room.colliders;colliders.push(blocker);
  stale.run();
  assert.equal(f.explore.seated,false);assert.equal(f.explore.seatState,null);
  assert.equal(f.explore.eyeHeight,1.68);assert.deepEqual(f.host.player,position);
  assert.equal(work.list()[0].state,'diagnostic');
  assert.match(f.toasts.at(-1),/passage a changé/);
  assert.ok(ask(npc,'Peux-tu m’aider à m’asseoir ?'));
  assert.equal(cases.list()[0].reason,'blocked');assert.equal(controls.length,1);
  colliders.pop();
  deps.life.minute++;
  assert.ok(ask(npc,'Peux-tu m’aider à m’asseoir ?'));const current=controls.at(-1);
  assert.notEqual(current,stale);stale.run();assert.equal(f.explore.seated,false);
  current.run();
  assert.equal(f.explore.seated,true);assert.equal(f.explore.seatState.seat.id,seat.id);
  assert.deepEqual([f.host.player.x,f.host.player.z,f.host.player.yaw],[seat.x,seat.z,seat.yaw]);
  assert.equal(f.explore.eyeHeight,seat.eyeHeight);
  assert.equal(f.explore.assessSeatHelp(seat.id).reason,'seated');
  assert.equal(cases.list()[0].reason,'verified');assert.equal(work.list()[0].proof,'seat_pose');
  assert.equal(f.explore.standUp(),true);assert.equal(f.explore.seatState,null);
  assert.equal(f.explore.eyeHeight,1.68);assert.equal(f.explore.assessSeatHelp(seat.id).reason,'ready');
  assert.deepEqual([f.host.player.x,f.host.player.z],[seat.approach.x,seat.approach.z]);
  current.run();assert.equal(f.explore.seated,false);
 }finally{f.finish();}
});

test('ARCH-T03 / EXT-02: storefront entry and the escort query agree when the roster is open but the room is vacant',()=>{
 const f=setup({}, {streetFrontages:true});
 try{
  const id='cafe',b=f.explore.catalog.venueBuilding[id],goal={buildingId:b,venueId:id};
  f.setService(id,{scheduledOpen:true,venueOpen:true,deskOpen:true});
  assert.equal(f.explore.escortDestinationOpen(goal),true);
  assert.equal(f.explore.escortDestinationOpen({...goal,buildingId:'building-404'}),false);
  const door=f.explore.escortStorefronts(f.host.player).find(r=>r.doorTarget.venueId===id);
  assert.ok(door);assert.equal(door.issue,null);
  Object.assign(f.host.player,{x:door.x,z:door.z});const before={...f.host.player};
  f.setService(id,{scheduledOpen:true,venueOpen:false,deskOpen:false,label:'Fermé · aucun personnel arrivé.'});
  assert.equal(f.explore.escortDestinationOpen(goal),false);
  assert.equal(f.explore.enter(b,{type:'venue',venueId:id},true),false);
  assert.equal(f.explore.current,null);assert.deepEqual(f.host.player,before);
  assert.match(f.toasts.at(-1),/Fermé/);
  f.setService(id,{scheduledOpen:true,venueOpen:true,deskOpen:true});
  assert.equal(f.explore.escortDestinationOpen(goal),true);
  assert.equal(f.explore.enter(b,{type:'venue',venueId:id},true),true);
  assert.equal(f.explore.current.venueId,id);
 }finally{f.finish();}
});

test('main-story rehearsal uses the actual mission commands, real room clues, checkpoint reloads and a deliberate confirmation',async()=>{
 const {LOCATIONS}=await import('../campaign.mjs');
 let f=setup(),reads=0,decisions=0,reloads=0,confirmed=false;
 const select=['trace_local','route_gentle','validate_return','return_home'];
 try{
  const {getArrivalCase}=await import('../public/survival.js');
  const streetBag=getArrivalCase(f.explore.snapshot().survival);
  Object.assign(f.host.player,{x:streetBag.x,z:streetBag.z});
  assert.equal(f.explore.equipArrivalBag(),true);assert.ok(f.explore.luggage.some(b=>b.id==='valise_depart'&&b.location.mode==='hand'));
  for(let step=0;step<45&&!f.explore.campaignView.completed;step++){
   const view=f.explore.campaignView,goal=view.objectives.find(o=>!o.done);
   if(goal?.pointId){
    const point=LOCATIONS.find(p=>p.id===goal.pointId);assert.ok(point);
    f.setService(point.venue,{venueOpen:true,scheduledOpen:true});
    if(f.explore.current?.venueId!==point.venue)enter(f,point.venue);
    const anchor=f.explore.room.narrativeAnchors?.[point.id]||point.interiorAnchor;
    let chosen;
    for(const r of [.45,.8,1.15,1.55,2.1])for(let k=0;!chosen&&k<16;k++){
     const x=anchor.x+Math.sin(k*Math.PI/8)*r,z=anchor.z+Math.cos(k*Math.PI/8)*r;
     if(f.explore.canMove(x,z))chosen={x,z,yaw:Math.atan2(anchor.x-x,z-anchor.z)};
    }
    assert.ok(chosen,'physical approach for '+point.id);
    Object.assign(f.host.player,chosen);
    f.explore.openMissions();
    click(panel(f),'Examiner · '+point.label);
    assert.ok(f.explore.snapshot().campaign.inspected.includes(point.id),point.id);
    reads++;
   }else{
    const action=view.actions.find(a=>select.includes(a.id));assert.ok(action,'authored choice reachable in stage '+view.mission?.index);
    f.explore.openMissions();
    click(panel(f),action.label);
    if(action.requiresConfirmation){
     assert.equal(f.explore.campaignView.completed,false);
     click(panel(f),'Continuer à réfléchir');assert.equal(f.explore.campaignView.completed,false);
     click(panel(f),action.label);
     click(panel(f),'Confirmer · '+action.label);confirmed=true;
    }
    assert.equal(f.explore.snapshot().campaign.lastEvent.accepted,true);
    decisions++;
   }
   if((reads+decisions)%4===0&&!f.explore.campaignView.completed){
    const current=f.explore.current,checkpoint=JSON.parse(JSON.stringify(f.explore.snapshot()));
    f.finish();f=setup(checkpoint);
    if(current?.venueId)f.setService(current.venueId,{venueOpen:true,scheduledOpen:true});
    assert.equal(f.explore.restoreLocation(),true);
    assert.deepEqual(f.explore.snapshot().campaign.inspected,checkpoint.campaign.inspected);
    reloads++;
   }
  }
  assert.ok(reads>=9);assert.ok(decisions>=3);assert.ok(reloads>=2);assert.ok(confirmed);assert.ok(f.explore.campaignView.completed);
  const checkpoint=JSON.parse(JSON.stringify(f.explore.snapshot()));
  f.finish();f=setup(checkpoint);
  assert.equal(f.explore.campaignView.completed,true);
  f.explore.openMissions();assert.ok(buttons(panel(f)).some(b=>b.textContent.includes(f.explore.campaignView.result.freeplayLabel||'Continuer à explorer')));
 }finally{f.finish();}
});

test('a closed mission confirmation cannot complete the main story from a stale control',async()=>{
 const {createCampaignState,advanceCampaign,getCampaignView}=await import('../campaign.mjs');
 let campaign=createCampaignState(),end;
 for(let step=0;step<45;step++){
  const view=getCampaignView(campaign),goal=view.objectives.find(o=>!o.done);
  end=view.actions.find(a=>a.requiresConfirmation);if(end)break;
  const choice=view.actions.find(a=>['trace_local','route_gentle','validate_return'].includes(a.id));
  assert.ok(goal?.pointId||choice);
  campaign=advanceCampaign(campaign,goal?.pointId?{type:'inspect',pointId:goal.pointId}:{type:'choose',choiceId:choice.id});
 }
 assert.ok(end);
 const f=setup({campaign});try{
  f.explore.openMissions();click(panel(f),end.label);
  const stale=findButton(f,'Confirmer · '+end.label);assert.ok(stale);
  panel(f).close();stale.onclick();
  assert.equal(f.explore.campaignView.completed,false);
  f.explore.openMissions();click(panel(f),end.label);
  const replaced=findButton(f,'Confirmer · '+end.label);assert.ok(replaced);
  f.explore.openInventory();replaced.onclick();
  assert.equal(f.explore.campaignView.completed,false);
  f.explore.openMissions();click(panel(f),end.label);
  replaced.onclick();assert.equal(f.explore.campaignView.completed,false);
  click(panel(f),'Confirmer · '+end.label);assert.equal(f.explore.campaignView.completed,true);
 }finally{f.finish();}
});

test('a new 10:00 world can enter the café through the game gate while Oscar is on shift',async()=>{
 const {buildServiceCatalog,getVenueServiceStatus}=await import('../services.mjs');
 const {LIFE_PROFILES}=await import('../simulation.mjs');
 const {SESSION_START_MINUTE}=await import('../public/real-game-clock.js');
 const sim=createLifeSimulation(characters,null,1000,{startMinute:SESSION_START_MINUTE,offlineCatchUp:false,openAvenue:true,pocketVisits:true});
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const context=locations=>({minute:sim.minute,catalog,residents:sim.residents,residentLocations:locations});
 const f=setup({}, {residents:sim.residents,getLifeClock:()=>({minute:sim.minute}),getServiceState:id=>getVenueServiceStatus(id,context(f.explore.residentLocations()))});
 try{
  assert.equal(sim.minute,600);
  const state=getVenueServiceStatus('cafe',context(f.explore.residentLocations()));
  assert.equal(state.scheduledOpen,true);
  assert.ok(state.staffPresentIds.includes('oscar'));
  assert.equal(state.venueOpen,true);
  assert.match(f.explore.arrivalCityHint(),/Le café est ouvert/);
  const building=f.explore.catalog.venueBuilding.cafe;
  assert.equal(f.explore.enter(building,{type:'venue',venueId:'cafe'},true),true);
  assert.equal(f.explore.current.venueId,'cafe');
  assert.equal(f.explore.canMove(f.host.player.x,f.host.player.z),true);
  f.explore.exit();
  assert.equal(f.explore.current,null);
 }finally{f.finish();}
});

test('EXT-109: a saved 13:00 game can read both first clues without opening the closed café',async()=>{
 const {buildServiceCatalog,getVenueServiceStatus}=await import('../services.mjs');
 const {LIFE_PROFILES}=await import('../simulation.mjs');
 const savedHour=13*60;
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const f=setup({}, {getServiceState:id=>getVenueServiceStatus(id,{minute:savedHour,catalog})});
 try{
  const cafe=f.explore.catalog.venueBuilding.cafe;
  f.explore.openMissions();
  assert.ok(findButton(f,'Voir les copies au refuge'));
  assert.equal(f.explore.enter(cafe,{type:'venue',venueId:'cafe'},true),false);
  assert.equal(f.explore.current,null);
  assert.equal(f.explore.snapshot().campaign.inspected.length,0);
  enter(f,'place');
  // Public copies are near the entrance of the refuge, not behind the staffed desk.
  for(const [point,spot] of [['arrival_map',{x:-1.4,z:4}],['welcome_record',{x:1.4,z:4}]]){
   let stood;
   for(const dz of [.65,1,1.4,1.7])for(const dx of [0,.5,-.5,1,-1]){
    const x=spot.x+dx,z=spot.z+dz;
    if(!stood&&f.explore.canMove(x,z))stood={x,z,yaw:Math.atan2(spot.x-x,z-spot.z)};
   }
   assert.ok(stood);
   Object.assign(f.host.player,stood);
   if(panel(f).open)panel(f).close();
   const label=point==='arrival_map'?'Plan d’Aurora':'Messages d’accueil';
   f.explore.tick(point==='arrival_map'?2:3,true);
   assert.ok(f.explore.focus?.label.includes(label),f.explore.focus?.label);
   f.explore.interact();
   assert.ok(f.explore.snapshot().campaign.inspected.includes(point));
  }
  assert.equal(f.explore.campaignView.mission.index,2);
  assert.equal(getVenueServiceStatus('cafe',{minute:savedHour,catalog}).venueOpen,false);
 }finally{f.finish();}
});

test('EXT-110: Missions offers a reachable second lead instead of sending the player to a closed first door',async()=>{
 const {buildServiceCatalog,getVenueServiceStatus}=await import('../services.mjs');
 const {LIFE_PROFILES}=await import('../simulation.mjs');
 const {createCampaignState,advanceCampaign}=await import('../campaign.mjs');
 let campaign=createCampaignState();
 for(const pointId of ['arrival_map','welcome_record','civic_clock','sky_register'])campaign=advanceCampaign(campaign,{type:'inspect',pointId});
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 let minute=780,staffed=true;
 const f=setup({campaign},{getServiceState:id=>getVenueServiceStatus(id,{minute,catalog,
  residents:id==='atelier'&&staffed?[{id:'zara',plan:{kind:'work',place:'atelier'}}]:[],
  residentLocations:id==='atelier'&&staffed?{zara:{type:'venue',venueId:'atelier'}}:{}})});
 try{
  const actualStaff=f.putStaff('zara','atelier');
  Object.assign(actualStaff,PLACES.atelier);
  actualStaff.route=[];actualStaff.walking=false;
  f.sim.minute=minute;
  assert.equal(f.explore.campaignView.mission.index,3);
  f.explore.openMissions();
  assert.match(panel(f).textContent,/Chambre du seuil.*Fermé.*13 h 35/is);
  let route=findButton(f,'Rejoindre une autre piste ouverte');
  assert.ok(route);assert.match(route.textContent,/Ateliers des Lucioles/i);
  const saved=f.explore.snapshot(),pos={...f.host.player};
  staffed=false;
  route.onclick();
  assert.deepEqual(f.host.player,pos);
  assert.deepEqual(f.explore.snapshot().campaign,saved.campaign);
  assert.doesNotMatch(panel(f).textContent,/Rejoindre une autre piste ouverte/);
  staffed=true;f.explore.openMissions();route=findButton(f,'Rejoindre une autre piste ouverte');
  assert.ok(route);route.onclick();
  assert.notDeepEqual(f.host.player,pos);
  assert.deepEqual(f.explore.snapshot().campaign,saved.campaign);
  assert.deepEqual([f.host.player.x,f.host.player.z],[pos.x,pos.z],'route stays on foot');
  assert.equal(f.sim.minute,780,'choosing a route never changes the game clock');
 }finally{f.finish();}
});

test('EXT-111: the afternoon reading room has an independently sourced copy without opening the observatory early',async()=>{
 const {buildServiceCatalog,getVenueServiceStatus}=await import('../services.mjs');
 const {LIFE_PROFILES,lifePlan}=await import('../simulation.mjs');
 const {createCampaignState,advanceCampaign,LOCATIONS}=await import('../campaign.mjs');
 let campaign=createCampaignState();
 for(const pointId of ['arrival_map','welcome_record'])campaign=advanceCampaign(campaign,{type:'inspect',pointId});
 const minute=780,catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const aide={id:'sora',plan:lifePlan('sora',minute)};
 const status=id=>getVenueServiceStatus(id,{minute,catalog,residents:[aide],residentLocations:{sora:{type:'venue',venueId:'archives'}}});
 assert.equal(status('observatoire').venueOpen,false);assert.equal(status('observatoire').nextOpeningMinute-minute,5);
 assert.equal(status('archives').venueOpen,true);
 const f=setup({campaign},{getServiceState:status});try{
  const staff=f.putStaff('sora','archives');Object.assign(staff,PLACES.archives);
  f.sim.minute=minute;
  assert.equal(f.explore.enter(f.explore.catalog.venueBuilding.observatoire,{type:'venue',venueId:'observatoire'}),false);
  enter(f,'archives');
  const original=LOCATIONS.find(p=>p.id==='civic_clock').interiorAnchor;
  function read(x,z,label,t){
   let posed=false;
   for(const dz of [.7,1,-.8,1.5])for(const dx of [0,.6,-.6,1,-1])if(!posed&&f.explore.canMove(x+dx,z+dz)){
    Object.assign(f.host.player,{x:x+dx,z:z+dz,yaw:Math.atan2(-dx,dz)});posed=true;
   }
   assert.ok(posed);
   if(panel(f).open)panel(f).close();
   f.explore.tick(t,true);assert.match(f.explore.focus?.label||'',label);
   f.explore.interact();
  }
  read(original.x,original.z,/Calendrier civil/,2);
  assert.match(panel(f).textContent,/Observatoire.*13 h 05/is);
  const before=[f.host.player.x,f.host.player.z];
  click(panel(f),'Voir la copie aux Archives');
  assert.equal(f.explore.current.venueId,'archives');
  assert.deepEqual([f.host.player.x,f.host.player.z],before);
  read(-1.45,3.9,/Relevé du ciel.*Observatoire/,3);
  assert.equal(f.explore.snapshot().campaign.inspected.filter(id=>id==='sky_register').length,1);
  assert.equal(f.explore.campaignView.mission.index,3);
  assert.equal(f.sim.minute,minute);assert.equal(status('observatoire').venueOpen,false);
 }finally{f.finish();}
});

test('EXT-112: the plaque can be read in the correct public hall while the instrument room stays closed',async()=>{
 const {createCampaignState,advanceCampaign}=await import('../campaign.mjs');
 const {buildServiceCatalog,getVenueServiceStatus}=await import('../services.mjs');
 const {LIFE_PROFILES}=await import('../simulation.mjs');
 let campaign=createCampaignState();
 for(const pointId of ['arrival_map','welcome_record','civic_clock','sky_register'])campaign=advanceCampaign(campaign,{type:'inspect',pointId});
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES}),minute=780;
 const status=id=>getVenueServiceStatus(id,{minute,catalog});
 const f=setup({campaign},{getServiceState:status});try{
  f.sim.minute=minute;
  const id=f.explore.catalog.venueBuilding.seuil;
  assert.equal(status('seuil').venueOpen,false);
  f.explore.openMissions();assert.ok(findButton(f,'Rejoindre le hall public'));
  assert.equal(f.explore.enter(id,{type:'venue',venueId:'seuil'}),false);
  const other=f.explore.catalog.venueBuilding.cafe;assert.notEqual(other,id);
  assert.equal(f.explore.enter(other,{type:'lobby'}),true);
  f.explore.openMissions();assert.equal(findButton(f,'Examiner · Plaque de l’ancien passage'),undefined);
  assert.equal(f.explore.enter(id,{type:'lobby'}),true);
  const x=-1.45,z=4.2;
  const candidates=[.8,1.25,1.7,-.8].map(dz=>({x,z:z+dz,yaw:dz>0?0:Math.PI}));
  const at=candidates.find(p=>f.explore.canMove(p.x,p.z));assert.ok(at);
  Object.assign(f.host.player,at);
  f.explore.tick(2,true);assert.match(f.explore.focus?.label||'',/Plaque de l’ancien passage/);
  f.explore.interact();
  assert.equal(f.explore.snapshot().campaign.inspected.filter(x=>x==='threshold_plate').length,1);
  assert.equal(f.explore.current.type,'lobby');assert.equal(f.sim.minute,780);
  assert.equal(f.explore.enter(id,{type:'venue',venueId:'seuil'}),false);
  assert.equal(f.explore.snapshot().campaign.inspected.includes('split_record'),false);
 }finally{f.finish();}
});

// The fixture follows only short, collision-checked steps from the exact
// room spawn. Do not set x/z directly at a target or open the mission menu
// to grant a clue: the prompt must be selected by the same F as in the game.
function walkToPrompt(f,anchor,label,startSeconds,{street=false,max=2.9}={}){
 const p=f.host.player,{x:x0,z:z0}=p,h=street?.34:.18,valid=street?(x,z)=>f.host.isStreetPositionSafe(x,z,.32):f.explore.canMove,queue=[[0,0]],seen=new Map([['0,0',null]]);
 function matches(x,z){
  const d=Math.hypot(anchor.x-x,anchor.z-z);
  return d>=.65&&d<=max&&Number.isFinite(d);
 }
 let chosen=null,seconds=startSeconds;
 for(let i=0;!chosen&&i<queue.length&&i<(street?100000:24000);i++){
  const [a,b]=queue[i],x=x0+h*a,z=z0+h*b;
  if(matches(x,z)){
   // Candidates are tested along their full path, not by placing the
   // player at the endpoint. Undo a failed candidate by retracing it.
   let cursor=[a,b],route=[];
   while(cursor){route.push(cursor);cursor=seen.get(cursor.join(','));}
   route.reverse();
   const step=([u,v])=>{const x=x0+h*u,z=z0+h*v;assert.ok(valid(x,z),'walk step hits a collider');assert.ok(Math.hypot(x-p.x,z-p.z)<=h+.001);p.x=x;p.z=z;seconds+=h/3.8;};
   route.slice(1).forEach(step);
   p.yaw=Math.atan2(anchor.x-x,z-anchor.z);
   seconds+=.13;f.explore.tick(seconds,true);if(label.test(street?(f.document.querySelector('#sceneAction')?.textContent||''):(f.explore.focus?.label||'')))chosen={seconds,distance:(route.length-1)*h};
   else route.slice(0,-1).reverse().forEach(step);
  }
  for(const [u,v]of [[a+1,b],[a-1,b],[a,b+1],[a,b-1]]){
   const key=u+','+v,xx=x0+h*u,zz=z0+h*v;
   if(!seen.has(key)&&valid(xx,zz)&&valid((xx+x)/2,(zz+z)/2)){seen.set(key,[a,b]);queue.push([u,v]);}
  }
 }
 assert.ok(chosen,'walkable sightline to '+label+' from '+x0+','+z0);
 f.explore.interact();
 return chosen;
}
function walkToClue(f,anchor,label,startSeconds){
 const chosen=walkToPrompt(f,anchor,label,startSeconds);
 assert.equal(panel(f).open,true);panel(f).close();return chosen;
}

test('opening clues are physically reachable from their room entrances using collision-checked steps and F',async()=>{
 const {LOCATIONS,CAMPAIGN_PUBLIC_COPIES}=await import('../campaign.mjs');
 const f=setup();try{
  let seconds=2,distance=0;
  for(const [id,pattern]of [['arrival_map',/Plan d’Aurora/],['welcome_record',/Messages d’accueil/],['civic_clock',/Calendrier civil/],['sky_register',/Relevé du ciel/],['threshold_plate',/Plaque de l’ancien passage/]]){
   const copy=CAMPAIGN_PUBLIC_COPIES[id],venue=copy?.venue||LOCATIONS.find(x=>x.id===id).venue;
   if(copy?.hall){assert.equal(f.explore.enter(f.explore.catalog.venueBuilding[venue],{type:'lobby'}),true);}
   else if(f.explore.current?.venueId!==venue){f.setService(venue,{venueOpen:true,scheduledOpen:true});enter(f,venue);}
   const anchor=copy||LOCATIONS.find(x=>x.id===id).interiorAnchor;
   const result=walkToClue(f,anchor,pattern,seconds);seconds=result.seconds;distance+=result.distance;
   assert.equal(f.explore.snapshot().campaign.inspected.filter(x=>x===id).length,1,id);
  }
  assert.ok(distance>4,'a non-trivial amount of walking was required');assert.equal(f.explore.campaignView.mission.index,3);
 }finally{f.finish();}
});

test('both main routes confirm the final decision after physical interaction at every clue',async()=>{
 const {LOCATIONS,CAMPAIGN_PUBLIC_COPIES}=await import('../campaign.mjs');
 for(const route of ['route_gentle','route_collective']){
  const f=setup();try{
   let seconds=2,reads=0;
   for(let turn=0;turn<45;turn++){
    const view=f.explore.campaignView;
    if(view.mission.index===9)break; // Stop before choosing an ending.
    const goal=view.objectives.find(o=>!o.done&&o.pointId);
    if(!goal){
     const action=view.actions.find(a=>['trace_local',route,'validate_return'].includes(a.id));
     assert.ok(action,'feasible authored choice');f.explore.openMissions();click(panel(f),action.label);panel(f).close();continue;
    }
    const original=LOCATIONS.find(p=>p.id===goal.pointId),copy=CAMPAIGN_PUBLIC_COPIES[goal.pointId],venue=copy?.venue||original.venue;
    if(copy?.hall){assert.equal(f.explore.enter(f.explore.catalog.venueBuilding[venue],{type:'lobby'}),true);}
    else if(f.explore.current?.venueId!==venue){f.setService(venue,{venueOpen:true,scheduledOpen:true});enter(f,venue);}
    const label=copy?.label||original.label,exact={test:text=>text==='Examiner · '+label,toString:()=>label};
    seconds=walkToClue(f,copy||original.interiorAnchor,exact,seconds).seconds;
    assert.ok(f.explore.snapshot().campaign.inspected.includes(goal.pointId));reads++;
   }
   assert.equal(f.explore.campaignView.mission.index,9);assert.ok(reads>=15);assert.equal(f.explore.campaignView.completed,false);
   const ending=f.explore.campaignView.actions.find(a=>a.id===(route==='route_gentle'?'return_home':'stay_in_aurora'));
   assert.ok(ending);
   f.explore.openMissions();click(panel(f),ending.label);
   assert.equal(f.explore.campaignView.completed,false,'the result cannot precede confirmation');
   click(panel(f),'Confirmer · '+ending.label);
   assert.equal(f.explore.campaignView.progress.completed,9);
   assert.equal(f.explore.campaignView.result.id,ending.id);
  }finally{f.finish();}
 }
});

test('walk from the avenue to the refuge, read both opening clues, and leave through its real door',async()=>{
 const {CAMPAIGN_PUBLIC_COPIES}=await import('../campaign.mjs');
 const {buildServiceCatalog,getVenueServiceStatus}=await import('../services.mjs');
 const {LIFE_PROFILES}=await import('../simulation.mjs');
 const {streetDoorFor}=await import('../interiors.mjs');
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const minute=780,service=venueId=>getVenueServiceStatus(venueId,{minute,catalog});
 const f=setup({}, {streetFrontages:true,getServiceState:service});
 try{
  f.sim.minute=minute;assert.equal(service('cafe').venueOpen,false);
  assert.equal(service('place').venueOpen,true);
  assert.match(f.explore.arrivalCityHint({hasBag:true}),/papier.*Maison des possibles.*Missions/);
  assert.doesNotMatch(f.explore.arrivalCityHint({hasBag:true}),/café est ouvert/);
  f.explore.openMissions();
  const before={x:f.host.player.x,z:f.host.player.z};
  click(panel(f),'Voir les copies au refuge');
  assert.deepEqual({x:f.host.player.x,z:f.host.player.z},before,'route cue does not teleport');
  assert.match(f.toasts.at(-1),/À pied vers Maison des possibles/);
  assert.equal(f.explore.current,null);
  const building=f.explore.catalog.buildings.find(b=>b.id===f.explore.catalog.venueBuilding.place);
  const door=streetDoorFor(building,'place');
  const approached=walkToPrompt(f,door,/F · Ouvrir · Maison des possibles/,2,{street:true,max:3.2});
  assert.equal(f.explore.current?.venueId,'place');
  let seconds=approached.seconds;
  for(const [key,pattern]of [['arrival_map',/Plan d’Aurora/],['welcome_record',/Messages d’accueil/]]){
   seconds=walkToClue(f,CAMPAIGN_PUBLIC_COPIES[key],pattern,seconds).seconds;
   assert.ok(f.explore.snapshot().campaign.inspected.includes(key));
  }
  assert.ok(approached.distance>40,'the approach crosses a real stretch of the avenue');
  walkToPrompt(f,f.explore.room.exit,/Sortir dans la rue/,seconds);
  assert.equal(f.explore.current,null);
  assert.ok(f.host.isStreetPositionSafe(f.host.player.x,f.host.player.z,.26));
  assert.equal(f.explore.campaignView.mission.index,2);
  assert.equal(f.sim.minute,minute,'fixture clock is held, not fast-forwarded by commands');
 }finally{f.finish();}
});

test('when the required venue is closed, confirmed optional discoveries remain available without advancing time',async()=>{
 const {createCampaignState,advanceCampaign}=await import('../campaign.mjs');
 let campaign=createCampaignState();
 for(const pointId of ['arrival_map','welcome_record','civic_clock','sky_register','threshold_plate','maintenance_scan'])
  campaign=advanceCampaign(campaign,{type:'inspect',pointId});
 const f=setup({campaign});
 try{
  f.sim.minute=1050;
  f.setService('archives',{venueOpen:false,scheduledOpen:false});
  f.setService('jardin',{venueOpen:true,scheduledOpen:true});
  f.setService('cafe',{venueOpen:true,scheduledOpen:true});
  const baseline=f.explore.snapshot().campaign,x=f.host.player.x,z=f.host.player.z;
  f.explore.openMissions();
  assert.match(panel(f).textContent,/Archives.*Fermé.*À ton rythme.*Tu n’as rien raté/is);
  assert.ok(findButton(f,'Explorer à pied'));
  let detour=findButton(f,'Découvrir · Ce qui pousse sans permission');
  assert.ok(detour);assert.match(detour.textContent,/détour facultatif/);
  f.setService('jardin',{venueOpen:false,scheduledOpen:false});
  detour.onclick();
  assert.equal(findButton(f,'Découvrir · Ce qui pousse sans permission'),undefined);
  assert.ok(findButton(f,'Découvrir · Une place sans question'));
  assert.equal(f.explore.indoors,false);assert.deepEqual([f.host.player.x,f.host.player.z],[x,z]);
  assert.equal(f.sim.minute,1050);assert.deepEqual(f.explore.snapshot().campaign,baseline);
  click(panel(f),'Découvrir · Une place sans question');
  assert.equal(panel(f).open,false);assert.match(f.toasts.at(-1),/À pied vers Café/);
  assert.deepEqual([f.host.player.x,f.host.player.z],[x,z]);assert.equal(f.sim.minute,1050);
  assert.deepEqual(f.explore.snapshot().campaign,baseline);
 }finally{f.finish();}
});

test('when all venues are closed the garden gives a real outside discovery without bypassing the investigation',async()=>{
 const {createCampaignState,advanceCampaign}=await import('../campaign.mjs');
 let campaign=createCampaignState();
 for(const pointId of ['arrival_map','welcome_record','civic_clock','sky_register','threshold_plate','maintenance_scan'])
  campaign=advanceCampaign(campaign,{type:'inspect',pointId});
 const minute=1300;
 let saved;
 const f=setup({campaign},{streetFrontages:true});
 try{
  f.sim.minute=minute;
  for(const id of Object.keys(f.explore.catalog.venueBuilding))f.setService(id,{venueOpen:false,scheduledOpen:false});
  const main=f.explore.snapshot().campaign;
  f.explore.openMissions();click(panel(f),'Découvrir les collecteurs du jardin');
  assert.match(f.toasts.at(-1),/À pied vers le Jardin des pluies lentes/);
  assert.equal(f.explore.openStreetObject('mist-regulator','roots'),false);
  const spot=f.parks.hotspots.find(h=>h.id==='mist-regulator');
  assert.ok(spot);const approach=walkToPrompt(f,spot,/F · Examiner .*corolles|F · Examiner .*brume/i,2,{street:true,max:2.78});
  assert.ok(approach.distance>40);assert.equal(panel(f).open,true);
  assert.ok(!f.explore.snapshot().narrative.inspected.includes('nw_water'));
  click(panel(f),'Vers les membranes d’ombre');
  assert.ok(!f.explore.snapshot().narrative.inspected.includes('nw_water'));
  click(panel(f),'Vers les racines');
  assert.deepEqual(f.explore.snapshot().narrative.inspected,['nw_water']);
  const after=f.saves;click(panel(f),'Vers les racines');assert.equal(f.saves,after);
  click(panel(f),'Voir ce repère dans mon carnet');
  assert.match(panel(f).textContent,/Le trop-plein des corolles.*capillarité/is);
  f.explore.openMissions();assert.equal(findButton(f,'Découvrir les collecteurs du jardin'),undefined);
  assert.equal(f.sim.minute,minute);assert.deepEqual(f.explore.snapshot().campaign,main);
  saved=JSON.parse(JSON.stringify(f.explore.snapshot()));
 }finally{f.finish();}
 const g=setup(saved);try{
  assert.deepEqual(g.explore.snapshot().narrative.inspected,['nw_water']);
  g.explore.openNotebook();assert.match(panel(g).textContent,/Le trop-plein des corolles/);
 }finally{g.finish();}
});

test('city arrival describes only a confirmed open lead and never grants progress',()=>{
 const f=setup();
 try{
  const before=f.explore.snapshot();
  f.setService('cafe',{venueOpen:true});
  assert.match(f.explore.arrivalCityHint({hasBag:true}),/papier.*café est ouvert/);
  f.setService('cafe',{venueOpen:false,scheduledOpen:true});
  f.setService('place',{venueOpen:true});
  assert.match(f.explore.arrivalCityHint(),/inventaire.*Maison des possibles/);
  f.setService('place',{venueOpen:false,scheduledOpen:true});
  assert.match(f.explore.arrivalCityHint({hasBag:true}),/explorer.*pistes sont accessibles/);
  assert.doesNotMatch(f.explore.arrivalCityHint(),/Maison des possibles|café est ouvert/);
  assert.deepEqual(f.explore.snapshot(),before);
  assert.equal(f.saves,0);
 }finally{f.finish();}
});
test('10:00 opening: follow the storefront prompt from the street, enter the café, then use the inside exit',async()=>{
 const {buildServiceCatalog,getVenueServiceStatus}=await import('../services.mjs');
 const {LIFE_PROFILES}=await import('../simulation.mjs');
 const {SESSION_START_MINUTE}=await import('../public/real-game-clock.js');
 const {streetDoorFor}=await import('../interiors.mjs');
 const sim=createLifeSimulation(characters,null,1000,{startMinute:SESSION_START_MINUTE,offlineCatchUp:false,openAvenue:true,pocketVisits:true});
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const f=setup({}, {streetFrontages:true,residents:sim.residents,getLifeClock:()=>({minute:sim.minute}),getServiceState:id=>getVenueServiceStatus(id,{minute:sim.minute,catalog,residents:sim.residents,residentLocations:f.explore.residentLocations()})});
 try{
  const b=f.explore.catalog.buildings.find(x=>x.id===f.explore.catalog.venueBuilding.cafe);
  const door=streetDoorFor(b,'cafe');
  assert.notEqual(door,b.door);
  const walked=walkToPrompt(f,door,/F · Ouvrir · Café des aurores/i,2,{street:true,max:3.2});
  assert.equal(f.explore.current?.venueId,'cafe');
  assert.ok(f.explore.canMove(f.host.player.x,f.host.player.z));
  assert.match(f.toasts.at(-1),/bouton « Piste ».*repères facultatifs.*Oscar/);
  assert.equal(f.explore.snapshot().campaign.inspected.length,0);
  let seconds=walked.seconds;
  for(const [id,pattern] of [['arrival_map',/Plan près de l’entrée/],['welcome_record',/Messages d’accueil/]]){
   const at=f.explore.room.narrativeAnchors[id];
   assert.ok(f.explore.canMove(at.x,at.z),'the projection does not block the aisle');
   seconds=walkToClue(f,at,pattern,seconds).seconds;
   assert.equal(f.explore.snapshot().campaign.inspected.filter(x=>x===id).length,1);
  }
  assert.equal(f.explore.campaignView.mission.index,2);
  assert.match(f.explore.campaignView.journal.map(x=>x.text).join(' '),/Témoignage public d’Oscar.*Archives.*relevé du ciel/);
  walkToPrompt(f,f.explore.room.exit,/Sortir dans la rue|Sortir par la devanture/i,seconds);
  assert.equal(f.explore.current,null);
  assert.ok(f.host.isStreetPositionSafe(f.host.player.x,f.host.player.z,.26));
 }finally{f.finish();}
});

test('walking over the café sill preserves arrival position and orientation in each direction',async()=>{
 const {streetDoorFor}=await import('../interiors.mjs');
 const {cafeStreetLink,CAFE_SILL}=await import('../public/cafe-street-link.js');
 const f=setup({}, {streetFrontages:true});
 try{
  const b=f.explore.catalog.buildings.find(x=>x.id===f.explore.catalog.venueBuilding.cafe),shop=b.storefronts.find(x=>x.venueId==='cafe');
  const link=cafeStreetLink(streetDoorFor(b,'cafe'),shop.width),p={x:.18,z:6.42,yaw:.26,pitch:-.1};
  f.setService('cafe',{venueOpen:false});
  assert.equal(f.explore.crossCafeThreshold('enter',p),false);
  f.setService('cafe',{venueOpen:true});
  assert.equal(f.explore.crossCafeThreshold('enter',p),true);
  assert.equal(f.explore.current.venueId,'cafe');
  assert.deepEqual(f.host.player,p);
  const out={...link.toStreet(p.x,CAFE_SILL+.5/link.s),yaw:shop.door.yaw+Math.PI,pitch:0};
  f.setService('cafe',{venueOpen:false});
  assert.equal(f.explore.crossCafeThreshold('exit',out),true);
  assert.equal(f.explore.current,null);
  assert.deepEqual(f.host.player,out);
 }finally{f.finish();}
});

test('the café waits for the threshold transition in both directions and still enforces opening hours',()=>{
 let cross=null;const f=setup({}, {streetFrontages:true,cafeThresholdTransition(fn){if(cross)return false;cross=fn;return true;}});
 try{
  const inside={x:0,z:6.42,yaw:0};
  f.setService('cafe',{venueOpen:false});
  assert.equal(f.explore.crossCafeThreshold('enter',inside),false);assert.equal(cross,null);
  f.setService('cafe',{venueOpen:true});
  assert.equal(f.explore.crossCafeThreshold('enter',inside),true);
  assert.equal(f.explore.current,null);
  const open=cross;cross=null;assert.equal(open(),true);assert.equal(f.explore.current?.venueId,'cafe');
  const outside={x:8.1,z:18.25,yaw:Math.PI};
  assert.equal(f.explore.crossCafeThreshold('exit',outside),true);
  assert.equal(f.explore.current?.venueId,'cafe');
  const leave=cross;cross=null;assert.equal(leave(),true);
  assert.equal(f.explore.current,null);assert.equal(f.host.player.x,outside.x);
  assert.equal(f.host.player.z,outside.z);
 }finally{f.finish();}
});

test('morning investigation stays playable when the instrument room is closed, without opening it or skipping the evidence',async()=>{
 const {CAMPAIGN_PUBLIC_COPIES}=await import('../campaign.mjs');
 let saved;
 const f=setup({}, {streetFrontages:true});
 try{
  f.sim.minute=600;f.setService('seuil',{scheduledOpen:false,venueOpen:false});f.setService('cafe',{scheduledOpen:true,venueOpen:true});f.setService('archives',{scheduledOpen:true,venueOpen:true});f.setService('observatoire',{scheduledOpen:true,venueOpen:true});f.setService('atelier',{scheduledOpen:true,venueOpen:true});f.setService('place',{scheduledOpen:true,venueOpen:true});
  const lab=f.explore.catalog.venueBuilding.seuil;
  assert.equal(f.explore.enter(lab,{type:'venue',venueId:'seuil'}),false);
  f.explore.openMissions();
  assert.equal(findButton(f,'Rejoindre le hall public'),undefined,'no early recommendation or copied evidence');
  panel(f).close();
  let seconds=2;
  for(let turn=0;turn<45&&!f.explore.campaignView.completed;turn++){
   const view=f.explore.campaignView;
   const point=view.objectives.find(o=>!o.done&&o.pointId&&view.inspectables.some(p=>p.id===o.pointId));
   if(!point){
    const choice=view.actions.find(a=>['trace_local','route_gentle','validate_return','stay_in_aurora'].includes(a.id));
    assert.ok(choice,'reachable choice at '+view.mission.index);
    f.explore.openMissions();click(panel(f),choice.label);
    if(choice.requiresConfirmation){assert.equal(f.explore.campaignView.completed,false);click(panel(f),'Confirmer · '+choice.label);}
    panel(f).close();continue;
   }
   const original=view.inspectables.find(p=>p.id===point.pointId);
   const copy=CAMPAIGN_PUBLIC_COPIES[point.pointId];
   const destination=copy?.hall?'hall':point.venue==='jardin'?'place':point.venue;
   if(destination==='hall'){
    const before={...f.host.player},stamp=f.sim.minute;
    f.explore.openMissions();assert.ok(findButton(f,'Rejoindre le hall public'));
    click(panel(f),'Rejoindre le hall public');
    assert.deepEqual([f.host.player.x,f.host.player.z],[before.x,before.z]);
    assert.equal(f.sim.minute,stamp);assert.equal(f.explore.enter(lab,{type:'venue',venueId:'seuil'}),false);
    if(f.explore.current?.type!=='lobby'||f.explore.current.buildingId!==lab)assert.ok(f.explore.enter(lab,{type:'lobby'}));
   }else if(f.explore.current?.venueId!==destination)enter(f,destination);
   const target=destination==='hall'||destination!==point.venue?copy:f.explore.room.narrativeAnchors?.[original.id]||original.interiorAnchor;
   const label=destination==='hall'||destination!==point.venue?copy.label:original.label;
   const exact={test:text=>text==='Examiner · '+label,toString:()=>label};
   seconds=walkToClue(f,target,exact,seconds).seconds;
   assert.equal(f.explore.snapshot().campaign.inspected.filter(id=>id===point.pointId).length,1);
   f.sim.minute+=2; // estimated play pace, not a player-controlled time skip
  }
  assert.equal(f.explore.campaignView.progress.completed,9);
  assert.equal(f.explore.campaignView.completed,true);
  assert.ok(f.sim.minute<650);
  saved=JSON.parse(JSON.stringify(f.explore.snapshot()));
 }finally{f.finish();}
 const restored=setup(saved);
 try{assert.equal(restored.explore.campaignView.completed,true);assert.equal(restored.explore.campaignView.progress.completed,9);}
 finally{restored.finish();}
});

test('the mission guides to the real Archives door from its own landing without leaving or granting a clue',async()=>{
 const {createCampaignState,advanceCampaign,LOCATIONS}=await import('../campaign.mjs');
 let campaign=createCampaignState();
 for(const pointId of ['arrival_map','welcome_record'])campaign=advanceCampaign(campaign,{type:'inspect',pointId});
 const f=setup({campaign});
 try{
  const buildingId=f.explore.catalog.venueBuilding.archives,b=f.explore.catalog.buildings.find(row=>row.id===buildingId),floor=b.roomFloors.venues.archives;
  f.setService('archives',{venueOpen:true,scheduledOpen:true});
  assert.ok(f.explore.enter(buildingId,{type:'landing',floor}));
  f.explore.tick(2,true);
  const bar=descendants(f.document.querySelector('#hud')).find(n=>n.className==='room-bar');
  assert.match(bar.children[0].textContent,/Palier ·.*Archives des voix/i,'an address on the floor is not the current room');
  assert.ok(buttons(bar).some(x=>x.textContent==='Piste : entrer aux Archives'));
  const door=f.explore.room.hotspots.find(p=>p.selection?.venueId==='archives');
  assert.ok(door);
  const pos={...f.host.player},before=f.explore.snapshot().campaign;
  f.explore.openMissions();click(panel(f),'Rejoindre la prochaine piste');
  assert.equal(panel(f).open,false);assert.match(f.toasts.at(-1),/bon étage.*porte.*F/i);
  assert.equal(f.explore.current.type,'landing');
  assert.deepEqual([f.host.player.x,f.host.player.z],[pos.x,pos.z]);
  assert.equal(f.host.player.yaw,Math.atan2(door.x-pos.x,pos.z-door.z));
  assert.deepEqual(f.explore.snapshot().campaign,before);
  f.explore.openMissions();const stale=findButton(f,'Rejoindre la prochaine piste');assert.ok(stale);
  f.setService('archives',{venueOpen:false,scheduledOpen:false});stale.onclick();
  assert.equal(f.explore.current.type,'landing');assert.equal(panel(f).open,true);
  assert.match(panel(f).textContent,/Archives des voix.*Fermé/is);
  f.setService('archives',{venueOpen:true,scheduledOpen:true});panel(f).close();
  const walked=walkToPrompt(f,door,/Archives des voix/,4);
  assert.equal(f.explore.current.venueId,'archives');
  f.explore.tick(walked.seconds+1,true);
  assert.doesNotMatch(bar.children[0].textContent,/Palier/);
  assert.ok(buttons(bar).some(x=>x.textContent==='Piste : lire le calendrier civil'));
  const calendar=LOCATIONS.find(x=>x.id==='civic_clock');
  walkToClue(f,calendar.interiorAnchor,/Calendrier civil/,walked.seconds);
  assert.ok(f.explore.snapshot().campaign.inspected.includes('civic_clock'));
 }finally{f.finish();}
});

test('mission street guide points round an obstruction without walking or changing the destination',async()=>{
 const {createCampaignState,advanceCampaign}=await import('../campaign.mjs');
 let campaign=createCampaignState();
 for(const pointId of ['arrival_map','welcome_record','civic_clock','sky_register','threshold_plate','maintenance_scan','trace_ledger'])
  campaign=advanceCampaign(campaign,{type:'inspect',pointId});
 campaign=advanceCampaign(campaign,{type:'choose',choiceId:'trace_local'});
 for(const pointId of ['phase_coupler','thermal_balance'])campaign=advanceCampaign(campaign,{type:'inspect',pointId});
 const boxes=[];
 const f=setup({campaign},{streetFrontages:true,streetExactObstacles:()=>boxes,streetRoutingObstacles:()=>boxes});
 try{
  f.sim.minute=609;f.setService('observatoire',{venueOpen:true,scheduledOpen:true});
  const b=f.explore.catalog.buildings.find(x=>x.id===f.explore.catalog.venueBuilding.observatoire);
  const {x,z,yaw}=b.door,normal={x:-Math.sin(yaw),z:Math.cos(yaw)};
  const start={x:x+normal.x*8,z:z+normal.z*8};
  Object.assign(f.host.player,start,{yaw:0,pitch:.1});
  boxes.push({id:'test-facade-obstacle',x:x+normal.x*5.5,z:z+normal.z*5.5,w:1.6,d:1.6});
  f.host.isStreetPositionSafe=(x,z,r=.31)=>![...f.explore.catalog.buildings,...boxes].some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);
  const before=f.explore.snapshot().campaign;
  f.explore.openMissions();click(panel(f),'Rejoindre la prochaine piste');
  assert.match(f.toasts.at(-1),/À pied vers .*observatoire.*trottoir.*Missions/i);
  assert.deepEqual({x:f.host.player.x,z:f.host.player.z},start);
  assert.ok(Math.abs(Math.sin(f.host.player.yaw-yaw))>.15,'faces a real detour rather than the blocked straight line');
  assert.deepEqual(f.explore.snapshot().campaign,before);
  assert.equal(f.sim.minute,609);
  boxes.length=0;
  f.explore.openMissions();click(panel(f),'Rejoindre la prochaine piste');
  assert.doesNotMatch(f.toasts.at(-1),/trottoir/);
  assert.ok(Math.abs(Math.sin(f.host.player.yaw-yaw))<.001,'faces the access directly when the lane is clear');
 }finally{f.finish();}
});

test('mission 8 uses two distinct read-only Hall 114 controls without opening the Chamber or choosing an ending',async()=>{
 const {createCampaignState,advanceCampaign,CAMPAIGN_PUBLIC_COPIES}=await import('../campaign.mjs');
 const {buildServiceCatalog,getVenueServiceStatus}=await import('../services.mjs');
 const {LIFE_PROFILES}=await import('../simulation.mjs');
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES}),minute=614;
 const status=id=>getVenueServiceStatus(id,{minute,catalog});
 for(const [route,routePoints] of [['route_gentle',['quiet_bridge','garden_cells']],['route_collective',['grid_council','grid_reroute']]]){
  let campaign=createCampaignState();
  const read=pointId=>{campaign=advanceCampaign(campaign,{type:'inspect',pointId});assert.equal(campaign.lastEvent.accepted,true,pointId);};
  for(const id of ['arrival_map','welcome_record','civic_clock','sky_register','threshold_plate','maintenance_scan','trace_ledger'])read(id);
  campaign=advanceCampaign(campaign,{type:'choose',choiceId:'trace_local'});
  for(const id of ['phase_coupler','thermal_balance','stellar_phase','boot_log','split_record','case_review'])read(id);
  campaign=advanceCampaign(campaign,{type:'choose',choiceId:route});
  const f=setup({campaign},{getServiceState:status});try{
   f.sim.minute=minute;
   const id=f.explore.catalog.venueBuilding.seuil;
   assert.equal(status('seuil').venueOpen,false);
   assert.equal(f.explore.enter(id,{type:'lobby'}),true);
   f.explore.openMissions();
   assert.doesNotMatch(panel(f).textContent,/Ancre d’origine · affichage de contrôle au hall|Contrôle croisé · rapport indépendant au hall/);
  }finally{f.finish();}
  routePoints.forEach(read);
  const g=setup({campaign},{getServiceState:status});try{
   g.sim.minute=minute;
   const id=g.explore.catalog.venueBuilding.seuil;
   g.explore.openMissions();assert.ok(findButton(g,'Rejoindre le hall public'));panel(g).close();
   assert.equal(g.explore.enter(id,{type:'venue',venueId:'seuil'}),false);
   assert.equal(g.explore.enter(g.explore.catalog.venueBuilding.cafe,{type:'lobby'}),true);
   g.explore.openMissions();
   assert.equal(findButton(g,'Examiner · Ancre d’origine · affichage de contrôle au hall'),undefined);
   panel(g).close();
   assert.equal(g.explore.enter(id,{type:'lobby'}),true);
   let seconds=2;
   for(const [index,pointId] of ['origin_viewer','return_check'].entries()){
    const point=CAMPAIGN_PUBLIC_COPIES[pointId],pattern=index?/Contrôle croisé · rapport indépendant au hall/:/Ancre d’origine · affichage de contrôle au hall/;
    seconds=walkToClue(g,point,pattern,seconds).seconds;
    assert.ok(g.explore.snapshot().campaign.inspected.includes(pointId));
    assert.equal(g.explore.campaignView.mission.index,8);
    assert.equal(g.explore.campaignView.actions.some(x=>x.id==='validate_return'),index===1);
   }
   g.explore.openMissions();findButton(g,'Valider les deux contrôles').onclick();
   assert.equal(g.explore.campaignView.mission.index,9);
   assert.equal(g.explore.snapshot().campaign.ending,null);
   assert.equal(g.explore.current.type,'lobby');
   assert.equal(g.sim.minute,614);
   assert.equal(g.explore.enter(id,{type:'venue',venueId:'seuil'}),false);
  }finally{g.finish();}
 }
});

test('collective route: both source interactions can be reached on foot at 10:14 and survive reload',async()=>{
 const {createCampaignState,advanceCampaign}=await import('../campaign.mjs');
 const {buildServiceCatalog,getVenueServiceStatus}=await import('../services.mjs');
 const {LIFE_PROFILES}=await import('../simulation.mjs');
 const minute=614,catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const status=id=>{
  const expected=getVenueServiceStatus(id,{minute,catalog}).staffExpectedIds;
  return getVenueServiceStatus(id,{minute,catalog,
   residents:expected.map(npcId=>({id:npcId,plan:{kind:'work',place:id},route:[]})),
   residentLocations:Object.fromEntries(expected.map(npcId=>[npcId,{type:'venue',venueId:id}]))});
 };
 let campaign=createCampaignState(),saved;
 for(const id of ['arrival_map','welcome_record','civic_clock','sky_register','threshold_plate','maintenance_scan','trace_ledger','trace_local','phase_coupler','thermal_balance','stellar_phase','boot_log','split_record','case_review']){
  campaign=advanceCampaign(campaign,id==='trace_local'?{type:'choose',choiceId:id}:{type:'inspect',pointId:id});
  assert.equal(campaign.lastEvent.accepted,true,id);
 }
 const f=setup({campaign},{getServiceState:status});
 try{
  f.sim.minute=minute;
  for(const id of ['place','atelier'])for(const npcId of status(id).staffPresentIds)f.putStaff(npcId,id);
  assert.equal(f.explore.campaignView.mission.index,7);
  const pointIds=['grid_council','grid_reroute'];
  assert.ok(pointIds.every(id=>!f.explore.campaignView.inspectables.some(p=>p.id===id)));
  f.explore.openMissions();click(panel(f),'Préparer une route collective');panel(f).close();
  let seconds=2;
  for(const id of pointIds){
   const point=f.explore.campaignView.inspectables.find(p=>p.id===id);
   assert.ok(point,id);
   assert.equal(status(point.venue).venueOpen,true,point.venue);
   assert.equal(f.explore.enter(f.explore.catalog.venueBuilding[point.venue],{type:'venue',venueId:point.venue}),true,point.venue+': '+f.toasts.at(-1));
   const anchor=f.explore.room.narrativeAnchors?.[point.id]||point.interiorAnchor;
   const before=f.explore.snapshot().campaign;
   f.explore.openMissions();click(panel(f),'Rejoindre la prochaine piste');
   assert.deepEqual(f.explore.snapshot().campaign,before,'directions do not grant the clue');
   const exact={test:text=>text==='Examiner · '+point.label,toString:()=>point.label};
   seconds=walkToClue(f,anchor,exact,seconds).seconds;
   assert.equal(f.explore.snapshot().campaign.inspected.filter(x=>x===id).length,1);
   assert.equal(f.explore.campaignView.mission.index,id==='grid_council'?7:8);
  }
  assert.equal(f.sim.minute,minute);
  saved=JSON.parse(JSON.stringify(f.explore.snapshot()));
 }finally{f.finish();}
 const g=setup(saved,{getServiceState:status});
 try{
  assert.equal(g.explore.campaignView.mission.index,8);
  assert.equal(g.explore.snapshot().campaign.ending,null);
  assert.ok(['grid_council','grid_reroute'].every(id=>g.explore.snapshot().campaign.inspected.includes(id)));
 }finally{g.finish();}
});

test('a mission guide reroutes after a new fixture blocks its straight path without reopening Missions',async()=>{
 const {createCampaignState,advanceCampaign}=await import('../campaign.mjs');
 let campaign=createCampaignState();
 for(const pointId of ['arrival_map','welcome_record','civic_clock','sky_register','threshold_plate','maintenance_scan','trace_ledger'])
  campaign=advanceCampaign(campaign,{type:'inspect',pointId});
 campaign=advanceCampaign(campaign,{type:'choose',choiceId:'trace_local'});
 for(const pointId of ['phase_coupler','thermal_balance'])campaign=advanceCampaign(campaign,{type:'inspect',pointId});
 let boxes=[];
 const f=setup({campaign},{streetFrontages:true,streetExactObstacles:()=>boxes,streetRoutingObstacles:()=>boxes});
 try{
  f.sim.minute=609;f.setService('observatoire',{venueOpen:true,scheduledOpen:true});
  const {door}=f.explore.catalog.buildings.find(x=>x.id===f.explore.catalog.venueBuilding.observatoire);
  const normal={x:-Math.sin(door.yaw),z:Math.cos(door.yaw)};
  const start={x:door.x+normal.x*8,z:door.z+normal.z*8};
  Object.assign(f.host.player,start,{yaw:door.yaw,pitch:.1});
  f.host.isStreetPositionSafe=(x,z,r=.31)=>![...f.explore.catalog.buildings,...boxes].some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);
  const before=f.explore.snapshot().campaign;
  f.explore.openMissions();click(panel(f),'Rejoindre la prochaine piste');
  const guide=f.document.querySelector('#missionStreetGuide');
  f.explore.tick(1,true);assert.match(guide.textContent,/Devant toi/);
  boxes=[{id:'closing-trottoir',x:door.x+normal.x*5.5,z:door.z+normal.z*5.5,w:1.6,d:1.6}];
  f.explore.tick(2,true);
  assert.match(guide.textContent,/Vers la (gauche|droite)/);
  assert.deepEqual([f.host.player.x,f.host.player.z],[start.x,start.z]);
  assert.deepEqual(f.explore.snapshot().campaign,before);
  boxes=[];
  f.explore.tick(3,true);assert.match(guide.textContent,/Devant toi/);
  boxes=[{x:door.x+normal.x*1.5,z:door.z+normal.z*1.5,w:6,d:6}];
  f.explore.tick(4,true);assert.match(guide.textContent,/Pas de trajet à pied confirmé/);
  boxes=[];
  f.explore.tick(5,true);assert.match(guide.textContent,/Devant toi/);
 }finally{f.finish();}
});

test('the street shows the first clue without a menu or forced movement, and switches to the open copy',()=>{
 const f=setup({}, {streetFrontages:true});
 try{
  f.sim.minute=600;
  const start={...f.host.player,yaw:.34,pitch:.16};Object.assign(f.host.player,start);
  const before=f.explore.snapshot(),guide=f.document.querySelector('#missionStreetGuide');
  f.setService('cafe',{venueOpen:true});
  f.setService('place',{venueOpen:true});
  f.explore.tick(2,true);
  assert.equal(guide.hidden,false,'the first playable scene already gives a direction');
  assert.match(guide.textContent,/Café des Aurores.*m jusqu’à l’entrée/i);
  assert.match(guide.textContent,/Lis le plan près de l’entrée/i);
  assert.deepEqual(f.host.player,start);assert.equal(panel(f).open,false);
  assert.deepEqual(f.explore.snapshot(),before);assert.equal(f.saves,0);assert.equal(f.sim.minute,600);

  f.setService('cafe',{venueOpen:false});
  f.explore.tick(3,true);
  assert.equal(guide.hidden,false);
  assert.match(guide.textContent,/Maison des possibles.*Lis le plan près de l’entrée/);
  assert.doesNotMatch(guide.textContent,/Café des Aurores/i);
  f.setService('place',{venueOpen:false});
  f.explore.tick(4,true);
  assert.equal(guide.hidden,true,'no direction toward a confirmed closed door');
  assert.deepEqual(f.host.player,start);
 }finally{f.finish();}
});


test('the sheet read in the original lab becomes an optional rereadable document, not money or a campaign clue',()=>{
 const f=setup();let stored;
 try{
  f.explore.openInventory();assert.equal(findButton(f,'Relire · Relevé du laboratoire'),undefined);
  const before=f.explore.snapshot(),minute=f.sim.minute;
  assert.equal(f.explore.carryArrivalTrace(),true);
  assert.equal(f.explore.carryArrivalTrace(),false);
  stored=f.explore.snapshot();
  assert.deepEqual(stored,{...before,arrivalTrace:true});assert.equal(f.sim.minute,minute);
 }finally{f.finish();}
 const reopened=setup(stored);
 try{
  reopened.explore.openInventory();
  assert.equal(buttons(panel(reopened)).filter(n=>n.textContent.includes('Relire · Relevé du laboratoire')).length,1);
  findButton(reopened,'Relire · Relevé du laboratoire').onclick();
  assert.match(panel(reopened).textContent,/Deux signaux ont la même heure/);
  findButton(reopened,'Retour à l’inventaire').onclick();
  assert.ok(findButton(reopened,'Relire · Relevé du laboratoire'));
 }finally{reopened.finish();}
});

test('a closed venue resume never places Cindy inside a blocked street frontage',async()=>{
 const {streetDoorFor}=await import('../interiors.mjs');
 const {createCampaignState,advanceCampaign}=await import('../campaign.mjs');
 const initialCampaign=advanceCampaign(createCampaignState(),{type:'inspect',pointId:'arrival_map'});
 let saved;
 const f=setup({campaign:initialCampaign}, {streetFrontages:true});
 try{
  f.setService('cafe',{venueOpen:true,scheduledOpen:true});
  enter(f,'cafe');saved=f.explore.snapshot();
  assert.ok(saved.campaign.inspected.includes('arrival_map'));
 }finally{f.finish();}
 for(const variant of ['side-walkable','entire-frontage-blocked']){
  const f=setup(saved,{streetFrontages:true});
  try{
   f.setService('cafe',{venueOpen:false,scheduledOpen:false});
   const b=f.explore.catalog.buildings.find(b=>b.id===f.explore.catalog.venueBuilding.cafe);
   const door=streetDoorFor(b,'cafe'), before={x:f.host.player.x,z:f.host.player.z},safe=f.host.isStreetPositionSafe;
   f.host.isStreetPositionSafe=(x,z,r)=>{
    const side=(x-door.x)*Math.cos(door.yaw)+(z-door.z)*Math.sin(door.yaw),dist=Math.hypot(x-door.x,z-door.z);
    return !(dist<5&&(variant==='entire-frontage-blocked'||Math.abs(side)<.62))&&safe(x,z,r);
   };
   const campaign=f.explore.snapshot().campaign;
   assert.equal(f.explore.restoreLocation(),false,'never reopen the closed room');
   assert.equal(f.explore.current,null);
   const {x,z}=f.host.player;
   assert.ok(f.host.isStreetPositionSafe(x,z,.32),'placement must be genuinely walkable');
   if(variant==='side-walkable'){
    assert.ok(Math.hypot(x-door.x,z-door.z)<5);
    assert.match(f.explore.locationResumeNotice,/Tu reprends devant son entrée/);
   }else{
    assert.deepEqual({x,z},before);
    assert.match(f.explore.locationResumeNotice,/L’entrée est encombrée/);
   }
   assert.deepEqual(f.explore.snapshot().campaign,campaign);
  }finally{f.finish();}
 }
});

test('the first mission guides to the copy in the current room even when the café is open',()=>{
 const f=setup({}, {streetFrontages:true});
 try{
  f.sim.minute=605;
  f.setService('cafe',{venueOpen:true,scheduledOpen:true});
  f.setService('place',{venueOpen:true,scheduledOpen:true});
  const id=f.explore.catalog.venueBuilding.place;
  assert.ok(f.explore.enter(id,{type:'venue',venueId:'place'}));
  const position=[f.host.player.x,f.host.player.z];
  f.explore.openMissions();
  click(panel(f),'Rejoindre la prochaine piste');
  assert.equal(f.explore.current?.venueId,'place');
  assert.deepEqual([f.host.player.x,f.host.player.z],position);
  assert.match(f.toasts.at(-1),/piste est dans cette pièce.*appuie sur F/i);
  assert.equal(f.explore.snapshot().campaign.inspected.includes('arrival_map'),false);
 }finally{f.finish();}
});
