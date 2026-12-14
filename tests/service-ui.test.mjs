import test from 'node:test';
import {createCafeAuroresRenderer} from '../public/cafe-aurores-renderer.js';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createSurvivalState,advanceSurvival,applySurvivalAction,getSurvivalServices,getSurvivalView,getShopProducts,createSurvival,SURVIVAL_PRODUCTS} from '../public/survival.js';
import {characters} from '../characters.mjs';
import {PLACES,LIFE_PROFILES,createLifeSimulation} from '../simulation.mjs';
import {buildServiceCatalog,getVenueServiceStatus} from '../services.mjs';
import {RELATIONSHIP_VENUES} from '../relationships.mjs';
import {CAMPAIGN_PUBLIC_COPIES} from '../campaign.mjs';
const venue=id=>({type:'venue',venueId:id,authorized:true});
const withNeeds=values=>({...createSurvivalState(),needs:{...createSurvivalState().needs,...values}});

function closedService(venueId){return {venueId,status:'closed',deskOpen:false,label:'Guichet fermé.',staffPresentIds:[],staffBusyIds:[],staffExpectedIds:[],staffArrivingIds:[],hours:'08 h 00–20 h 00',nextOpeningMinute:1920,alwaysAvailable:[],campaignAccess:true};}
function openService(f,venueId,id='tao'){f.putStaff(id,venueId);return f.setService(venueId,{status:'open',deskOpen:true,label:'Accueil ouvert.',staffPresentIds:[id],nextOpeningMinute:null});}
function waitForStaff(f,venueId,id='tao'){
 for(let frame=0;frame<6000;frame++){if(f.explore.residentLocations()[id]?.venueId===venueId)return;f.explore.visibleResidents();}
 assert.equal(f.explore.residentLocations()[id]?.venueId,venueId,'staff must really arrive before using the desk');
}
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
function domFixture(){const body=new NodeStub('body'),map=new Map(),events=new Map();for(const [selector,tag]of [['#hud','section'],['.objective','aside'],['.district','div'],['#mapCanvas','canvas'],['#help','dialog'],['#coords','small'],['#map','dialog']]){const n=new NodeStub(tag);body.append(n);map.set(selector,n);}return {body,hidden:false,addEventListener:(type,fn)=>events.set(type,fn),dispatch:(type)=>events.get(type)?.(),createElement:tag=>new NodeStub(tag),querySelector(sel){if(map.has(sel))return map.get(sel);return this.querySelectorAll(sel)[0]||null;},querySelectorAll(sel){const nodes=descendants(body);if(sel==='dialog[open]')return nodes.filter(n=>n.tagName==='DIALOG'&&n.open);if(sel.startsWith('#'))return nodes.filter(n=>n.id===sel.slice(1));return [];}};}
async function loadExploration(){let source=await readFile(new URL('../public/exploration.js',import.meta.url),'utf8');const names={'city-directory':'public/city-directory.js','resident-availability':'public/resident-availability.js','scene-focus':'public/scene-focus.js','interiors':'interiors.mjs','campaign':'campaign.mjs','models':'public/models.js','activities':'public/activities.js','relationships':'relationships.mjs','survival':'public/survival.js','interior-motion':'public/interior-motion.js','street-spaces':'public/street-spaces.js','player-held-object':'public/player-held-object.js','player-luggage':'public/player-luggage.js','player-seating':'public/player-seating.js','street-transitions':'public/street-transitions.js',experiences:'experiences.mjs','narrative-world':'narrative-world.mjs','world-consequences':'world-consequences.mjs','player-dossier':'public/player-dossier.js'};for(const [name,path]of Object.entries(names))source=source.replaceAll("'/"+name+".js'",JSON.stringify(new URL('../'+path,import.meta.url).href));return (await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).createExploration;}
const createExploration=await loadExploration();
function setup(saved={},streetFrontages=false,startMinute=1100,lifeOptions={}){
 const originalDocument=globalThis.document,originalPerformance=globalThis.performance;globalThis.document=domFixture();let now=0;Object.defineProperty(globalThis,'performance',{value:{now:()=>now},configurable:true});
 const buildings=[];for(const side of [-1,1])for(let z=22;z>-110;z-=18){if(z===-32)continue;for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});}buildings.push({x:0,z:-115,w:16,d:13,h:64});
 const sim=createLifeSimulation(characters,null,1000,{startMinute,...lifeOptions}),invited=new Set(),privateVenues=new Set(),toasts=[];let saves=0;
 const host={buildings,streetFrontages,residents:sim.residents,places:PLACES,player:{x:0,z:20,yaw:0,pitch:0},toast:s=>toasts.push(s),save:()=>saves++,closeChat(){},clearInput(){},getRelationship:id=>({apartmentInvited:invited.has(id)}),canVisitVenue:id=>privateVenues.has(id),buildGeometry:draw=>{draw({box(){},sphere(){},cylinder(){}});return [];},setGeometry(){},getLifeClock:()=>({minute:sim.minute,speed:sim.speed,paused:sim.paused}),getPresentationDelta:()=>.05,advanceLifeMinutes:n=>{const before=sim.minute;sim.minute+=n;return sim.minute-before;}};
 const cafe=createCafeAuroresRenderer(),statuses=new Map();
 host.getRoomPropColliders=(selection,room)=>cafe.colliders(room);
 host.cafeWcPrivate=(room,player)=>cafe.privateWc(room,player);
 host.getServiceState=venueId=>statuses.get(venueId)||closedService(venueId);
 const explore=createExploration(host,saved);
 const putStaff=(id,venueId,{busy=false,walking=false}={})=>{const n=sim.residents.find(n=>n.id===id);n.held=false;delete n.heldInterior;n.plan={kind:'work',place:venueId,key:'service-ui-'+venueId};n.route=[];n.walking=walking;return n;};
 const setService=(venueId,options={})=>{const value={...closedService(venueId),...options};statuses.set(venueId,value);return value;};
 return {explore,host,cafe,sim,invited,privateVenues,toasts,statuses,putStaff,setService,get saves(){return saves;},setNow:n=>now=n,document:globalThis.document,finish(){globalThis.document=originalDocument;Object.defineProperty(globalThis,'performance',{value:originalPerformance,configurable:true});}};
}
function buttons(root){return descendants(root).filter(n=>n.tagName==='BUTTON');}
function click(root,label){const b=buttons(root).find(n=>n.textContent.includes(label));assert.ok(b,'button '+label);assert.ok(!b.disabled,'enabled '+label);b.onclick();}


test('service UI reports schedules and only employees really in the same rendered room',()=>{
 const f=setup();try{
  openService(f,'epicerie');f.putStaff('nova','atelier');const state=f.statuses.get('epicerie');state.staffPresentIds.push('nova');state.staffExpectedIds=['iris'];
  enter(f,'epicerie');f.explore.openShop();const text=panel(f).textContent;
  assert.match(text,/Accueil ouvert/);assert.match(text,/Permanences prévues : 08 h 00–20 h 00/);assert.match(text,/Présence à l’accueil : Tao/);assert.ok(!text.includes('Nova'));assert.ok(!text.includes('Iris'));
  assert.ok(f.explore.visibleResidents().some(n=>n.id==='tao'));assert.equal(f.explore.residentLocations().tao.venueId,'epicerie');
  assert.ok(f.toasts.some(t=>t.includes('Tao : « Bonjour, bienvenue. »')));
  assert.ok(!text.includes(f.sim.residents.find(n=>n.id==='tao').role),'service panels do not publish biographies or roles');
 }finally{f.finish();}
});

test('stale shop buttons recheck closing, actual presence, occupation and current room without charging',()=>{
 const f=setup({survival:{...createSurvivalState(),version:1,credits:30}});try{
  openService(f,'epicerie');enter(f,'epicerie');f.explore.openShop();const buy=findButton(f,'Acheter · Pain');assert.ok(buy);const before=f.explore.snapshot().survival;
  f.setService('epicerie');buy.onclick();assert.deepEqual(f.explore.snapshot().survival,before);assert.match(panel(f).textContent,/Guichet fermé/);
  openService(f,'epicerie');f.explore.openShop();const absent=findButton(f,'Acheter · Pain');f.putStaff('tao','cafe');absent.onclick();assert.deepEqual(f.explore.snapshot().survival,before);assert.match(f.toasts.at(-1),/indisponible/);
  openService(f,'epicerie');waitForStaff(f,'epicerie');f.explore.openShop();const busy=findButton(f,'Acheter · Pain');f.statuses.get('epicerie').staffBusyIds=['tao'];busy.onclick();assert.deepEqual(f.explore.snapshot().survival,before);
  openService(f,'epicerie');waitForStaff(f,'epicerie');f.explore.openShop();const moved=findButton(f,'Acheter · Pain');openService(f,'cafe');enter(f,'cafe');
  f.explore.openShop();
  const cafeMenu=panel(f).textContent,toastCount=f.toasts.length,saveCount=f.saves;
  moved.onclick();
  assert.deepEqual(f.explore.snapshot().survival,before);
  assert.equal(f.explore.current.venueId,'cafe');
  assert.equal(panel(f).textContent,cafeMenu);
  assert.equal(f.toasts.length,toastCount,'a detached button does not overwrite current feedback');
  assert.equal(f.saves,saveCount,'a detached purchase cannot write a checkpoint');
  enter(f,'epicerie');openService(f,'epicerie');waitForStaff(f,'epicerie');f.explore.openShop();click(panel(f),'Acheter · Pain');assert.equal(f.explore.snapshot().survival.credits,before.credits-2);
 }finally{f.finish();}
});

test('live service summaries refresh while a menu is open but needs stay frozen',()=>{
 const f=setup();try{
  openService(f,'cafe');enter(f,'cafe');f.explore.tick(1,true);f.sim.minute+=1;f.explore.tick(1.5,true);const before=f.explore.snapshot().survival;
  f.explore.openShop();f.setService('cafe',{status:'busy',label:'Accueil occupé.',staffPresentIds:[],staffBusyIds:['tao'],alwaysAvailable:['refill','toilet']});f.sim.minute+=10;f.explore.tick(2,true);
  assert.match(panel(f).textContent,/Accueil occupé/);assert.match(panel(f).textContent,/une personne est occupée/);assert.ok(buttons(panel(f)).find(n=>n.attrs['aria-label']?.startsWith('Acheter · Pain')).disabled);assert.deepEqual(f.explore.snapshot().survival,before);
  f.putStaff('tao','cafe',{walking:true});f.explore.tick(2.5,true);assert.match(panel(f).textContent,/Personne à l’accueil/);assert.ok(!panel(f).textContent.includes('Présence à l’accueil : Tao'));
 }finally{f.finish();}
});

test('entry and lift arrival leave public rooms accessible after closing without a working desk',()=>{
 const f=setup();try{
  openService(f,'epicerie');const bid=f.explore.catalog.venueBuilding.epicerie;f.explore.openEntrance(bid);assert.match(panel(f).textContent,/Permanences prévues/);
  assert.equal(f.explore.visitBuildingRoom(bid,{type:'venue',venueId:'epicerie'}),true);assert.equal(f.explore.current.type,'elevator');f.setService('epicerie');f.setNow(5000);f.explore.tick(5,true);
  assert.equal(f.explore.current.venueId,'epicerie');f.explore.openShop();assert.ok(!findButton(f,'Acheter · Pain'));assert.match(panel(f).textContent,/Prochaine permanence prévue : jour 2 à 08 h 00/);
  f.explore.exit();assert.equal(f.explore.current,null);f.explore.openEntrance(bid);assert.match(panel(f).textContent,/Guichet fermé/);click(panel(f),'Entrer dans le hall');f.explore.openDirectory();assert.ok(findButton(f,'Sortir du bâtiment'));
 }finally{f.finish();}
});

test('free refuge, water, toilets and fictional hospital orientation need no employee',()=>{
 const f=setup({survival:withNeeds({food:1,water:1,energy:1,toilet:1,hygiene:1})});try{
  f.setService('place',{alwaysAvailable:['aid','refill','toilet','wash','rest','sleep']});enter(f,'place');f.explore.openNeeds();click(panel(f),'Demander l’accueil solidaire');assert.equal(f.explore.snapshot().survival.needs.food,55);
  click(panel(f),'Dormir au refuge');assert.equal(f.explore.snapshot().survival.needs.energy,100);assert.ok(f.sim.minute>=1460);
  f.setService('cafe',{alwaysAvailable:['refill','toilet']});enter(f,'cafe');f.explore.openNeeds();assert.ok(findButton(f,'Boire & remplir'));assert.ok(!findButton(f,'Utiliser les sanitaires'));assert.ok(!findButton(f,'Acheter des provisions'));click(panel(f),'Boire & remplir');assert.equal(f.explore.snapshot().survival.needs.water,100);
  Object.assign(f.host.player,f.explore.room.cafeWcSeat.approach);
  f.cafe.observeBathroom(f.explore.room,f.host.player,[]);
  f.explore.openNeeds();assert.ok(findButton(f,'Utiliser les sanitaires'),'no employee required once inside the closed room');
  f.setService('hopital',{alwaysAvailable:['activity','toilet']});enter(f,'hopital');f.explore.openNeeds();click(panel(f),'Loisirs du lieu');assert.match(panel(f).textContent,/Aucun avis médical/);click(panel(f),'Trouver l’espace visiteurs');assert.equal(f.explore.snapshot().activities.completed.hopital,1);
 }finally{f.finish();}
});

test('activity callbacks recheck service state and cannot continue after moving rooms',()=>{
 const f=setup();try{
  openService(f,'bibliotheque');enter(f,'bibliotheque');f.explore.openNeeds();click(panel(f),'Loisirs du lieu');const fragment=findButton(f,'Fragment 1');assert.ok(fragment);const before=structuredClone(f.explore.snapshot().activities);
  f.setService('bibliotheque');fragment.onclick();assert.deepEqual(f.explore.snapshot().activities,before);assert.match(f.toasts.at(-1),/Guichet fermé/);
  openService(f,'bibliotheque');f.explore.openNeeds();click(panel(f),'Loisirs du lieu');const other=findButton(f,'Fragment 1');enter(f,'hopital');other.onclick();assert.deepEqual(f.explore.snapshot().activities,before);assert.match(f.toasts.at(-1),/lieu où vous l’avez ouverte/);
 }finally{f.finish();}
});

test('private autonomous activities still require invitation at every callback and on arrival',()=>{
 const f=setup();try{
  const v=RELATIONSHIP_VENUES[0],bid=f.explore.catalog.venueBuilding[v.id];f.setService(v.id,{alwaysAvailable:['activity']});assert.equal(f.explore.visitBuildingRoom(bid,{type:'venue',venueId:v.id}),false);
  f.privateVenues.add(v.id);enter(f,v.id);f.explore.openNeeds();click(panel(f),'Loisirs du lieu');const action=buttons(panel(f)).find(b=>b.textContent!=='×');assert.ok(action);const before=structuredClone(f.explore.snapshot().activities);f.privateVenues.delete(v.id);action.onclick();assert.deepEqual(f.explore.snapshot().activities,before);assert.match(f.toasts.at(-1),/accessible/);
  f.explore.tick(3,false);assert.equal(f.explore.current.type,'landing');f.explore.exit();assert.equal(f.explore.current,null);
 }finally{f.finish();}
});

test('closed campaign terminals stay usable but stale terminal actions require the real room',()=>{
 const f=setup();try{
  const point=f.explore.campaignView.inspectables[0];assert.ok(point);enter(f,point.venue);const pos=f.explore.room.narrativeAnchors?.[point.id]||point.interiorAnchor||point.position;Object.assign(f.host.player,{x:pos.x,z:pos.z});f.explore.openMissions();const inspect=findButton(f,'Examiner · '+point.label);assert.ok(inspect);const before=structuredClone(f.explore.snapshot().campaign);f.explore.exit();inspect.onclick();assert.deepEqual(f.explore.snapshot().campaign,before);
  enter(f,point.venue);Object.assign(f.host.player,{x:pos.x,z:pos.z});f.explore.openMissions();click(panel(f),'Examiner · '+point.label);assert.notDeepEqual(f.explore.snapshot().campaign,before);
 }finally{f.finish();}
});

test('refuge copies finish the first mission and the café originals share the same evidence',()=>{
 const f=setup();try{
  f.setService('cafe',{venueOpen:false});
  f.setService('place',{venueOpen:true,alwaysAvailable:['aid','refill','rest']});
  f.explore.openMissions();
  assert.match(panel(f).textContent,/Fermé/);
  assert.ok(findButton(f,'Voir les copies au refuge'));
  const read=(where,label,pos)=>{
   enter(f,where);Object.assign(f.host.player,{x:pos.x,z:pos.z});f.explore.openMissions();
   click(panel(f),'Examiner · '+label);
  };
  const arrivalIds=['arrival_map','welcome_record'];
  for(const id of arrivalIds){
   const copy=CAMPAIGN_PUBLIC_COPIES[id];
   read(copy.venue,copy.label,copy);
  }
  const first=structuredClone(f.explore.snapshot().campaign);
  assert.equal(f.explore.campaignView.mission.index,2);
  assert.deepEqual(first.inspected,arrivalIds);
  f.setService('cafe',{venueOpen:true});
  enter(f,'cafe');
  const originals=f.explore.campaignView.inspectables.filter(p=>arrivalIds.includes(p.id));
  assert.equal(originals.length,2);
  for(const original of originals)read('cafe',original.label,f.explore.room.narrativeAnchors[original.id]);
  const after=f.explore.snapshot().campaign;
  assert.deepEqual(after.inspected,first.inspected);
  assert.deepEqual(after.journalIds,first.journalIds);
  assert.deepEqual(after.completedMissions,first.completedMissions);
 }finally{f.finish();}
});

test('survival gates apply to each action, not just shops, but never to carried food',()=>{
 const state=withNeeds({food:10,water:10,energy:10,toilet:10,hygiene:10}),context={...venue('fabrique'),hasRest:true,serviceState:closedService('fabrique')};
 assert.equal(applySurvivalAction(state,{type:'work'},context).ok,false);assert.equal(applySurvivalAction(state,{type:'rest'},context).ok,false);assert.equal(applySurvivalAction(state,{type:'consume',itemId:'pain'},context).ok,true);
 const refuge={...venue('place'),serviceState:{...closedService('place'),alwaysAvailable:['aid','sleep','refill','toilet','wash','rest']}};for(const type of refuge.serviceState.alwaysAvailable)assert.equal(applySurvivalAction(state,{type},refuge).ok,true,type);
 assert.equal(applySurvivalAction(state,{type:'sleep'},{...refuge,authorized:false}).ok,false);assert.equal(applySurvivalAction(state,{type:'buy',itemId:'pain'},{...venue('epicerie'),serviceState:null}).ok,false);
});

test('real roster contract and rendered locations agree for available and occupied desks',()=>{
 const f=setup();try{
  const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});f.host.getServiceState=venueId=>getVenueServiceStatus(venueId,{minute:f.sim.minute,catalog,residents:f.sim.residents,residentLocations:f.explore.residentLocations()});
  const states=Object.keys(catalog).map(id=>f.host.getServiceState(id)),open=states.filter(s=>s.deskOpen);assert.ok(open.length>0);
  for(const state of open){if(state.access==='invitation')f.privateVenues.add(state.venueId);enter(f,state.venueId);f.explore.openNeeds();const visible=f.explore.visibleResidents().map(n=>n.id);for(const id of state.staffPresentIds){assert.ok(visible.includes(id));assert.ok(panel(f).textContent.includes(f.sim.residents.find(n=>n.id===id).name));}}
  const state=open.find(s=>s.access!=='invitation');enter(f,state.venueId);for(const id of state.staffPresentIds){const n=f.sim.residents.find(n=>n.id===id);n.held=true;n.heldInterior={...f.explore.current};}
  const busy=f.host.getServiceState(state.venueId);assert.equal(busy.deskOpen,false);assert.equal(busy.status,'busy');assert.ok(busy.staffBusyIds.length);f.explore.openNeeds();assert.match(panel(f).textContent,/occupé/);for(const id of busy.staffBusyIds)assert.ok(panel(f).textContent.includes(f.sim.residents.find(n=>n.id===id).name));
 }finally{f.finish();}
});

test('looking at reachable refuge water, toilets and wash uses them directly without opening an inventory menu',()=>{
 for(const [kind,need]of [['water','water'],['toilet','toilet'],['wash','hygiene']]){
  const f=setup({survival:{...withNeeds({water:10,toilet:10,hygiene:10}),credits:237}});try{
   f.setService('place',{alwaysAvailable:['refill','toilet','wash']});enter(f,'place');
   const h=f.explore.room.hotspots.find(p=>p.kind===kind);assert.ok(h);
   if(kind==='toilet'){
    const c=f.explore.room.privacyCabin;let time=2;
    const step=(frames=12)=>{for(let i=0;i<frames;i++){f.explore.privacyCabinFrame([],.08);f.explore.tick(time+=.08,true);}};
    Object.assign(f.host.player,c.outside);step();assert.match(f.document.querySelector('#sceneAction').textContent,/Ouvrir · Toilettes du Refuge/);
    f.explore.interact();step();assert.equal(f.explore.snapshot().survival.needs.toilet,10);
    for(let t=0;t<=1;t+=.05){const q={x:c.outside.x+(c.use.x-c.outside.x)*t,z:c.use.z};assert.ok(f.explore.canMove(q.x,q.z));Object.assign(f.host.player,q);step(1);}
    Object.assign(f.host.player,c.use);step();assert.match(f.document.querySelector('#sceneAction').textContent,/Utiliser · Toilettes du Refuge/);
   }else{
    Object.assign(f.host.player,{x:h.x,z:h.z+.2,yaw:0});f.explore.tick(2,true);
    assert.match(f.document.querySelector('#sceneAction').textContent,new RegExp(kind==='water'?'Boire':'laver'));
   }
   f.explore.interact();assert.equal(panel(f).open,false,'direct scene service stays in the scene');
   const save=f.explore.snapshot();assert.equal(save.survival.needs[need],100);assert.equal(save.survival.credits,237);
   if(kind==='water')assert.ok(save.survival.inventory.eau>=2);
   assert.ok(f.saves>0);assert.equal(createSurvival(save.survival).snapshot().needs[need],100,'bounded survival state persists');
  }finally{f.finish();}
 }
});

test('a stale object target cannot fill water after moving away or turning behind it',()=>{
 for(const change of [{x:0,z:-8},{yaw:Math.PI}]){
  const f=setup({survival:withNeeds({water:10})});try{
   f.setService('place',{alwaysAvailable:['refill']});enter(f,'place');const h=f.explore.room.hotspots.find(p=>p.kind==='water');
   Object.assign(f.host.player,{x:h.x,z:h.z+1,yaw:0});f.explore.tick(2,true);assert.equal(f.document.querySelector('#sceneAction').hidden,false);
   const before=f.explore.snapshot().survival;Object.assign(f.host.player,change);f.explore.interact();assert.deepEqual(f.explore.snapshot().survival,before);assert.equal(panel(f).open,false);
  }finally{f.finish();}
 }
});

test('new physical facilities in café, Mnémothèque and hospital drive only their advertised need without a menu',()=>{
 for(const [venueId,kind,action,need]of [['cafe','water','refill','water'],['cafe','toilet','toilet','toilet'],['bibliotheque','water','refill','water'],['bibliotheque','toilet','toilet','toilet'],['hopital','toilet','toilet','toilet']]){
  const f=setup({survival:{...withNeeds({water:10,toilet:10,hygiene:10}),credits:237}});try{
   f.setService(venueId,{alwaysAvailable:[action]});enter(f,venueId);const h=f.explore.room.hotspots.find(p=>p.kind===kind);assert.ok(h,venueId+'/'+kind);
   const anchor=h.interactionAnchor||h;Object.assign(f.host.player,{x:h.x,z:h.z,yaw:Math.atan2(anchor.x-h.x,-(anchor.z-h.z))});
   const c=kind==='toilet'&&f.explore.room.privacyCabin;
   if(c){
    let time=2;
    const step=(frames=12)=>{for(let i=0;i<frames;i++){f.explore.privacyCabinFrame([],.08);f.explore.tick(time+=.08,true);}};
    Object.assign(f.host.player,c.outside);step();
    assert.equal(f.explore.focus?.label,'Ouvrir · Toilettes '+c.name);
    assert.equal(f.explore.snapshot().survival.needs[need],10);
    f.explore.interact();step();
    for(let z=c.outside.z;z>=c.use.z;z-=.03){
     assert.ok(f.explore.canMove(c.x,z),String(z));Object.assign(f.host.player,{x:c.x,z});step(1);
    }
    Object.assign(f.host.player,c.use);step();
    assert.equal(f.explore.focus?.label,'Utiliser · Toilettes '+c.name);
   }else if(venueId==='cafe'&&kind==='toilet'){
    f.cafe.observeBathroom(f.explore.room,f.host.player,[]);
    f.explore.tick(2,true);assert.equal(f.explore.focus?.label,'Utiliser · Toilettes du Café');
   }else{
    f.explore.tick(2,true);assert.equal(f.explore.focus?.label,h.label,venueId+'/'+kind+' can be selected from its accessible approach');
   }
   f.explore.interact();assert.equal(panel(f).open,false);assert.equal(f.explore.snapshot().survival.needs[need],100);assert.equal(f.explore.snapshot().survival.credits,237);
  }finally{f.finish();}
 }
});

 test('closed venue blocks direct entry, routing and late lift arrival while keeping exits free',()=>{
 const f=setup({survival:{...withNeeds({water:10}),credits:237}});try{
  const bid=f.explore.catalog.venueBuilding.cafe;
  f.setService('cafe',{venueOpen:false,label:'Lieu fermé · prochaine ouverture 08 h 00'});
  assert.equal(f.explore.enter(bid,{type:'venue',venueId:'cafe'}),false);
  assert.equal(f.explore.visitBuildingRoom(bid,{type:'venue',venueId:'cafe'}),false);
  assert.equal(f.explore.routeToVenue('cafe'),false);
  assert.equal(f.explore.enter(bid,{type:'lobby'}),true);assert.equal(f.explore.enter(bid,{type:'venue',venueId:'cafe'}),false);
  assert.equal(f.explore.enter(bid,{type:'landing',floor:f.explore.catalog.buildings.find(b=>b.id===bid).roomFloors.venues.cafe}),true);assert.equal(f.explore.enter(bid,{type:'venue',venueId:'cafe'}),false);f.explore.exit();
  f.explore.openEntrance(bid);assert.match(panel(f).textContent,/Lieu fermé/);
  f.setService('cafe',{venueOpen:true});assert.equal(f.explore.visitBuildingRoom(bid,{type:'venue',venueId:'cafe'}),true);
  f.setService('cafe',{venueOpen:false,label:'Lieu fermé'});f.setNow(5000);f.explore.tick(5,true);
  assert.notEqual(f.explore.current?.type,'venue');f.explore.exit();assert.equal(f.explore.current,null);
  f.setService('cafe',{venueOpen:true,alwaysAvailable:['refill']});enter(f,'cafe');
  const before=f.explore.snapshot().survival;
  f.setService('cafe',{venueOpen:false,label:'Lieu fermé',alwaysAvailable:['refill']});f.explore.tick(6,true);f.explore.openNeeds();
  assert.ok(!findButton(f,'Boire & remplir'));assert.deepEqual(f.explore.snapshot().survival,before);
  f.explore.exit();assert.equal(f.explore.current,null);assert.equal(f.explore.snapshot().survival.credits,237);
 }finally{f.finish();}
 });
 test('restoring inside a now closed venue preserves progress and returns outside',()=>{
 let saved;let f=setup({survival:{...withNeeds({water:40}),credits:237}});try{f.setService('cafe',{venueOpen:true});enter(f,'cafe');saved=f.explore.snapshot();}finally{f.finish();}
 f=setup(saved);try{f.setService('cafe',{venueOpen:false,label:'Lieu fermé'});assert.equal(f.explore.restoreLocation(),false);assert.equal(f.explore.indoors,false);assert.deepEqual(f.explore.snapshot().survival,saved.survival);}finally{f.finish();}
 });

test('map pins enter open shops but a private address leads only to its public landing',()=>{
 const f=setup({},true);try{
  const bid=f.explore.catalog.venueBuilding.electronique,b=f.explore.catalog.buildings.find(b=>b.id===bid);
  const front=b.storefronts.find(s=>s.venueId==='electronique'),result=f.explore.mapPlaces('comptoir electronique')[0];
  assert.equal(result.id,'venue:electronique');assert.match(result.detail,/avenue des Aurores · Rez-de-chaussée · Porte /);
  assert.deepEqual([result.x,result.z],[front.door.x,front.door.z]);
  assert.ok(f.explore.mapPlaces(b.address.label).some(x=>x.id===result.id));
  assert.ok(f.explore.mapPlaces(b.address.label).every(x=>x.detail.startsWith(b.address.label)));
  assert.ok(f.explore.mapPlaces("porte "+front.unit).some(x=>x.id===result.id));
  f.setService('electronique',{venueOpen:false,label:'Boutique fermée.'});assert.equal(f.explore.jumpToPlace(result.id),true);
  assert.equal(f.explore.indoors,false);assert.match(f.toasts.at(-1),/Boutique fermée/);
  assert.equal(f.host.player.yaw,front.door.yaw);assert.ok(Math.hypot(f.host.player.x-front.door.x,f.host.player.z-front.door.z)<3.3);
  f.explore.tick(1,true);assert.match(f.document.querySelector('#sceneAction').textContent,/Fermé.*électronique/);
  f.explore.interact();assert.equal(f.explore.indoors,false);
  f.setService('electronique',{venueOpen:true});assert.equal(f.explore.jumpToPlace(result.id),true);
  assert.equal(f.explore.current.venueId,'electronique');assert.equal(f.explore.current.floor,0);
  f.explore.exit();assert.ok(Math.hypot(f.host.player.x-front.door.x,f.host.player.z-front.door.z)<3.3);
  const home=f.explore.mapPlaces('appartement de nova').find(x=>x.id==='apartment:nova');assert.ok(home);assert.match(home.detail,/Porte \d+/);
  assert.equal(home.residentDoor,true);assert.equal(f.explore.jumpToPlace(home.id),true);
  assert.equal(f.explore.current.type,'elevator');
  f.setNow(5000);f.explore.tick(6,true);
  assert.equal(f.explore.current.type,'landing');assert.match(f.toasts.at(-1),/cogner ou sonner/);
  assert.equal(f.explore.enter(f.explore.catalog.homeBuilding.nova,{type:'apartment',residentId:'nova'}),false);
  assert.equal(f.explore.current.type,'landing');
 }finally{f.finish();}
});

test('a resident move updates the real address and keeps the invitation gate',()=>{
 const f=setup({},true);try{
  const before=f.explore.mapPlaces('appartement de nova').find(r=>r.id==='apartment:nova');
  const bid=f.explore.catalog.homeBuilding.nova,building=f.explore.catalog.buildings.find(b=>b.id===bid);
  const old=building.roomFloors.apartments.nova,newFloor=f.explore.vacantHomeFloor('nova');assert.notEqual(newFloor,old);
  assert.equal(f.explore.reassignHomeFloor('nova',old),false);
  assert.equal(f.explore.reassignHomeFloor('nova',newFloor),true);
  const after=f.explore.mapPlaces('appartement de nova').find(r=>r.id==='apartment:nova');
  assert.notEqual(after.detail,before.detail);assert.match(after.detail,new RegExp('Étage '+newFloor+' · Porte '+(newFloor*100+75)));
  assert.match(after.issue,/invitation/);
  f.invited.add('nova');assert.equal(f.explore.enter(building.id,{type:'apartment',residentId:'nova',floor:old}),true);
  assert.equal(f.explore.current.floor,newFloor);
 }finally{f.finish();}
});

test('at 15:45 a real shop shift must be physically on the floor; an empty shop closes and reopens on arrival',()=>{
 const f=setup({},true,15*60+45,{openAvenue:true,pocketVisits:true,minutesPerSecond:1/60,offlineCatchUp:false});
 try{
  assert.equal(f.sim.minute,945);
  const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
  f.host.getServiceState=venueId=>getVenueServiceStatus(venueId,{minute:f.sim.minute,catalog,residents:f.sim.residents,residentLocations:f.explore.residentLocations()});
  for(const [venueId,npc] of [['epicerie','aisha'],['boulangerie','leon'],['vetements','cora'],['electronique','lucas'],['bar','nova']]){
   const actual=f.host.getServiceState(venueId);
   assert.ok(actual.scheduledOpen && actual.venueOpen && actual.staffPresentIds.includes(npc),JSON.stringify({venueId,actual,place:f.sim.get(npc).plan?.place,route:f.sim.get(npc).route,loc:f.explore.residentLocations()[npc]}));
   enter(f,venueId);
   assert.ok(f.explore.visibleResidents().some(n=>n.id===npc),npc+' is visibly in the shop');
   f.explore.exit();
  }
  const id='epicerie',selection={type:'venue',venueId:id},building=f.explore.catalog.venueBuilding[id];
  const a=f.sim.get('aisha'),realPlan=a.plan;
  a.plan={...realPlan,kind:'errand'};a.walking=true;a.route=[{x:1,z:2}];
  const vacant=f.host.getServiceState(id);
  assert.equal(vacant.scheduledOpen,true);
  assert.equal(vacant.venueOpen,false);
  assert.match(vacant.label,/aucun membre du personnel/);
  assert.equal(f.explore.enter(building,selection),false);
  a.plan=realPlan;a.walking=false;a.route=[];
  waitForStaff(f,id,'aisha');
  assert.equal(f.host.getServiceState(id).venueOpen,true);
  enter(f,id);
  a.heldInterior={...f.explore.current};a.held=true;
  const busy=f.host.getServiceState(id);
  assert.equal(busy.venueOpen,true,'the clerk can be occupied without the shop being empty');
  assert.equal(busy.deskOpen,false);
  assert.equal(f.host.getServiceState('consigne').venueOpen,true);
 }finally{f.finish();}
});

test('current-room mission directions face the real relocated terminal without reading it',()=>{
 const f=setup();try{
  f.setService('cafe',{venueOpen:true});
  enter(f,'cafe');
  const a=f.explore.room.narrativeAnchors.arrival_map;
  assert.ok(a);
  Object.assign(f.host.player,{x:0,z:6.42,yaw:0});
  const before=structuredClone(f.explore.snapshot().campaign);
  f.explore.openMissions();
  click(panel(f),'Rejoindre la prochaine piste');
  const expected=Math.atan2(a.x-f.host.player.x,f.host.player.z-a.z);
  assert.notEqual(expected,0);
  assert.equal(f.host.player.yaw,expected);
  assert.deepEqual([f.host.player.x,f.host.player.z],[0,6.42]);
  assert.deepEqual(f.explore.snapshot().campaign,before);
  assert.equal(panel(f).open,false);
 }finally{f.finish();}
});

test('the closed greenhouse does not stop mission 5 when a public copy is read at the refuge',()=>{
 const ids=['arrival_map','welcome_record','civic_clock','sky_register','threshold_plate','maintenance_scan','trace_ledger','phase_coupler','stellar_phase'];
 const f=setup({campaign:{version:1,inspected:ids,choices:{main_trace:'trace_local'}}},false,904);
 try{
  f.setService('jardin',{venueOpen:false});f.setService('place',{venueOpen:true,alwaysAvailable:['aid','refill','rest']});
  f.explore.openMissions();
  assert.equal(f.explore.campaignView.mission.index,5);
  assert.match(panel(f).textContent,/Jardin des racines · Fermé/);
  assert.ok(findButton(f,'Voir le bilan au refuge'));
  assert.equal(f.explore.snapshot().campaign.inspected.includes('thermal_balance'),false);
  assert.equal(findButton(f,'Examiner · Bilan des réserves thermiques · copie publique du refuge'),undefined);
  enter(f,'place');
  const copy=CAMPAIGN_PUBLIC_COPIES.thermal_balance;
  Object.assign(f.host.player,{x:copy.x,z:copy.z});
  f.explore.openMissions();
  click(panel(f),'Examiner · '+copy.label);
  assert.equal(f.explore.campaignView.mission.index,6);
  const first=structuredClone(f.explore.snapshot().campaign);
  assert.equal(first.inspected.filter(id=>id==='thermal_balance').length,1);
  const original=f.explore.campaignView.inspectables.find(p=>p.id==='thermal_balance');
  const garden=f.explore.catalog.venueBuilding.jardin;
  assert.equal(f.explore.enter(garden,{type:'venue',venueId:'jardin'}),false);
  openService(f,'jardin','hana');f.setService('jardin',{venueOpen:true});
  enter(f,'jardin');
  const pos=f.explore.room.narrativeAnchors?.[original.id]||original.interiorAnchor;
  Object.assign(f.host.player,{x:pos.x,z:pos.z});
  f.explore.openMissions();
  click(panel(f),'Examiner · '+original.label);
  const after=f.explore.snapshot().campaign;
  assert.deepEqual(after.inspected,first.inspected);
  assert.deepEqual([...after.journalIds].sort(),[...first.journalIds].sort());
  assert.equal(after.journalIds.filter(id=>id==='point:thermal_balance').length,1);
 }finally{f.finish();}
});

test('the Aurores counter lists canonical dishes and records exactly one purchase, with no café branding at other shops',()=>{
 const f=setup({survival:{...createSurvivalState(),version:1,credits:30}});try{
  openService(f,'cafe','oscar');enter(f,'cafe');waitForStaff(f,'cafe','oscar');
  f.explore.openShop();const box=panel(f);
  assert.equal(box.dataset.explorationScope,'aurora-counter');
  assert.match(box.textContent,/Vitrine des Aurores/);
  assert.match(box.textContent,/Présence à l’accueil : Oscar/);
  const findDish=name=>buttons(box).find(n=>(n.attrs['aria-label']||'').startsWith('Acheter · '+name));
  for(const item of getShopProducts('cafe'))assert.ok(findDish(item.name));
  const product=getShopProducts('cafe').find(p=>p.id==='croissant_aurores');
  const order=findDish(product.name),before=f.explore.snapshot().survival;
  assert.match(order.textContent,new RegExp(product.price+' cr'));
  order.onclick();const after=f.explore.snapshot().survival;order.onclick();
  assert.equal(after.credits,before.credits-product.price);
  assert.equal(after.inventory[product.id],before.inventory[product.id]+1);
  assert.deepEqual(f.explore.snapshot().survival,after);
  const receipt=descendants(box).find(n=>n.className==='aurora-ticket');
  assert.match(receipt.textContent,/Croissant des Aurores/);
  const scone=findDish('Scone');f.putStaff('oscar','atelier');scone.onclick();
  assert.deepEqual(f.explore.snapshot().survival,after);
  openService(f,'epicerie');enter(f,'epicerie');f.explore.openShop();
  assert.notEqual(box.dataset.explorationScope,'aurora-counter');
 }finally{f.finish();}
});

test('the real café menu stays readable with no clerk and enables ordering only on their arrival',()=>{
 const f=setup({survival:{...createSurvivalState(),version:1,credits:30}});try{
  f.setService('cafe',{venueOpen:true,status:'delayed',label:'Accueil indisponible.'});enter(f,'cafe');
  const till=f.explore.room.hotspots.find(h=>h.id==='food-register');
  Object.assign(f.host.player,{x:till.x,z:till.z+1.05,yaw:0,pitch:0});
  f.explore.tick(1,true);assert.equal(f.explore.focus?.label,'Payer au comptoir');
  f.explore.interact();
  const box=panel(f);
  const dish=()=>buttons(box).find(n=>n.attrs['aria-label']?.startsWith('Acheter · Croissant'));
  assert.equal(box.dataset.explorationScope,'aurora-counter');
  assert.ok(dish()?.disabled);
  const before=f.explore.snapshot().survival;
  const pending=dish();pending.onclick();assert.deepEqual(f.explore.snapshot().survival,before);
  openService(f,'cafe','oscar');waitForStaff(f,'cafe','oscar');f.explore.tick(2,true);
  assert.equal(dish(),pending,'no need to reopen the menu');
  assert.equal(pending.disabled,false);
  pending.onclick();assert.equal(f.explore.snapshot().survival.credits,27);
 }finally{f.finish();}
});

test('Cantine counter follows the same Jardin lot and removes the special after one payment',async()=>{
 const {createCityFoodChain}=await import('../public/city-food-chain.js');
 const {createCityInventions}=await import('../public/city-inventions.js');
 const {createCityDirector}=await import('../public/city-director.js');
 const f=setup({survival:{...createSurvivalState(),credits:30}},true,3000);try{
  const staff='alba',grower='iris';
  const garden=createCityInventions({residents:f.sim.residents,saved:{version:1,projects:[{actor:grower,finishedAt:2880,minute:0,recipe:'banane'}],dreams:[]}});
  let packing=true,cook=null;
  const chain=createCityFoodChain({known:id=>!!f.sim.get(id),harvests:()=>garden.objectsAt('jardin'),
   withdraw:n=>garden.takeProduce('banane',n),canDispatch:()=>packing,findClerk:()=>cook});
  let payments=0;
  const ledger=createCityDirector({residents:f.sim.residents,fresh:false});
  f.host.cantinePreparedOnly=true;
  f.host.gardenMenu=()=>chain.menu(f.sim.minute);
  f.host.purchaseGardenMeal=(id,clerkId)=>chain.purchase({id,minute:f.sim.minute,clerkId,settle:()=>{
   payments++;
   return f.explore.buyRetailItem('repas_jardin',1,6,()=>ledger.settleRetailSale({venue:'cantine',clerk:clerkId,minute:f.sim.minute,quantity:1,total:6,name:'Bol du Jardin'}));
  }});
  openService(f,'cantine',staff);enter(f,'cantine');waitForStaff(f,'cantine',staff);
  const till=f.explore.room.hotspots.find(x=>x.id==='food-register');
  Object.assign(f.host.player,{x:till.x,z:till.z+1.05,yaw:0,pitch:0});
  const original=garden.objectsAt('jardin')[0].id;
  chain.advance({minute:3000});packing=false;
  assert.equal(chain.status()[0].id,original);
  assert.equal(garden.objectsAt('jardin').some(x=>x.id===original),false);
  f.explore.tick(1,true);f.explore.interact();
  assert.match(panel(f).textContent,/Ingrédient en livraison/);
  assert.equal(findButton(f,'Acheter · Repas du jour'),undefined);
  assert.ok(findButton(f,'Acheter · Eau filtrée'));
  assert.equal(findButton(f,'Acheter · Bol du Jardin'),undefined);
  chain.advance({minute:6560,paused:true});chain.advance({minute:6561});
  for(let m=6562;m<=6586;m++)chain.advance({minute:m});
  assert.equal(chain.status()[0].receivedAt,null);
  cook=staff;chain.advance({minute:6587});
  f.sim.minute=6587;f.explore.tick(2,true);
  assert.match(panel(f).textContent,/Ingrédient reçu/);assert.equal(findButton(f,'Acheter · Bol du Jardin'),undefined);
  for(let m=6588;m<=6595;m++)chain.advance({minute:m});
  f.sim.minute=6595;f.explore.tick(3,true);
  const button=findButton(f,'Acheter · Bol du Jardin');
  assert.ok(button&&!button.disabled,panel(f).textContent);assert.match(button.textContent,new RegExp(original));
  button.onclick();button.onclick();
  assert.match(panel(f).textContent,/Aucun repas prêt/);
  assert.equal(findButton(f,'Acheter · Repas du jour'),undefined);
  assert.equal(f.explore.snapshot().survival.inventory.repas_jardin,1);
  assert.equal(f.explore.snapshot().survival.credits,24);
  assert.equal(payments,1);
  assert.equal(chain.status()[0].buyerId,'player');
  assert.equal(ledger.journal().filter(e=>e.action==='retail_sale').length,1);
 }finally{f.finish();}
});

test('le comptoir affiche et débite le vrai bol azur, jamais le bol du Jardin',async()=>{
 const {createCityFoodChain,cantineMealId}=await import('../public/city-food-chain.js');
 const {createCityDirector}=await import('../public/city-director.js');
 const {createVenueBudgets}=await import('../public/venue-budgets.js');
 const f=setup({survival:{...createSurvivalState(),credits:30}},true,3000);
 try{
  const clerk='alba';
  let hasWater=false,base=1,saveCount=0;
  const chain=createCityFoodChain({known:id=>!!f.sim.get(id),findClerk:()=>clerk,harvests:()=>[],terminalOpen:()=>true,
   operations:{pickCook:()=> 'tao',pickStocker:()=> 'tao',at:(id,task)=>id==='tao'&&['cook','stock-bowl'].includes(task),hasStaple:()=>base>0,
    takeStaple:()=>base>0&&!!base--,hasWater:()=>hasWater,withWater:fn=>hasWater&&fn()&&(hasWater=false,true)}});
  const ledger=createCityDirector({residents:f.sim.residents,fresh:false,venueOpenAt:()=>true,retailTerminalOpen:()=>true});
  const budgets=createVenueBudgets({venues:()=>[{id:'cantine',kind:'commerce',operatorId:clerk}],administrator:'echo'});
  ledger.installVenueBudgets(budgets);const startingBalance=budgets.get('cantine').balance;
  f.host.cantineTerminalOpen=()=>true;
  f.host.cantinePreparedOnly=true;
  f.host.gardenMenu=()=>chain.menu(f.sim.minute);
  const src=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
  const implementation=src.slice(src.indexOf('function purchaseGardenMeal('),src.indexOf('function atRetailCounter('));
  f.host.purchaseGardenMeal=new Function('explore','life','document','worldSession','player','cantineMealId','SURVIVAL_PRODUCTS','foodChain','cityDirector','soundscape','saveLife',implementation+';return purchaseGardenMeal;')(
   f.explore,f.sim,f.document,{owned:true},f.host.player,cantineMealId,SURVIVAL_PRODUCTS,chain,ledger,{cue(){}},()=>saveCount++);
  openService(f,'cantine',clerk);enter(f,'cantine');waitForStaff(f,'cantine',clerk);
  const till=f.explore.room.hotspots.find(x=>x.id==='food-register');
  Object.assign(f.host.player,{x:till.x,z:till.z+1.05,yaw:0,pitch:0});
  const lot=chain.receiveRoofFruit({ingredient:'baie_azur',minute:3000,clerkId:clerk,atCounter:true,take:()=>true});
  chain.advance({minute:3000});chain.advance({minute:3001});
  f.explore.tick(1,true);f.explore.interact();
  assert.match(panel(f).textContent,/L’eau potable manque/);
  assert.equal(findButton(f,'Acheter · Bol aux baies azur'),undefined);
  assert.equal(f.host.purchaseGardenMeal(lot.id,clerk),null);
  hasWater=true;
  for(let m=3002;m<=3013;m++)chain.advance({minute:m});
  f.sim.minute=3013;f.explore.tick(2,true);
  assert.match(panel(f).textContent,/Baies azur du toit du 101/);
  const buy=findButton(f,'Acheter · Bol aux baies azur');
  assert.ok(buy&&!buy.disabled,panel(f).textContent);
  assert.match(buy.textContent,/6 cr/);
  buy.onclick();buy.onclick();
  assert.equal(f.explore.snapshot().survival.inventory.repas_azur,1);
  assert.equal(f.explore.snapshot().survival.inventory.repas_jardin,0);
  assert.equal(f.explore.snapshot().survival.credits,24);
  assert.equal(chain.status()[0].buyerId,'player');
  assert.equal(ledger.journal().filter(e=>e.action==='retail_sale').length,0);
  assert.equal(budgets.get('cantine').balance,startingBalance+6);
  assert.equal(chain.status()[0].clerkId,'echo');
  assert.equal(saveCount,1);
 }finally{f.finish();}
});

test('le menu de la Cantine suit le vol ou l’attente et retire la ligne après réception',async()=>{
 const {describeCantineFreight}=await import('../public/city-supply.js');
 const f=setup({},true,3000);
 try{
  let job={id:'cantine-1027',status:'carrying',source:'gare',carrier:'miko'};
  const planKey='food:miko:deliver:cantine-1027';
  let ride={work:true,owner:'miko',to:'venue:cantine',planKey,phase:'aboard'},venueOpen=true;
  f.host.cantinePreparedOnly=true;
  f.host.gardenMenu=()=>({ready:0,portions:[],transport:[describeCantineFreight(job,{ride,planKey,name:'Miko',venueOpen})].filter(Boolean)});
  openService(f,'cantine','alba');enter(f,'cantine');waitForStaff(f,'cantine','alba');
  const till=f.explore.room.hotspots.find(x=>x.id==='food-register');
  Object.assign(f.host.player,{x:till.x,z:till.z+1.05,yaw:0,pitch:0});
  f.explore.tick(1,true);f.explore.interact();
  assert.match(panel(f).textContent,/Miko transporte la caisse en vol de service/);
  assert.doesNotMatch(panel(f).textContent,/Poste principal encombré|Les deux postes de remise sont encombrés/);
  venueOpen=false;ride=null;
  f.explore.tick(2,true);
  assert.match(panel(f).textContent,/Miko garde la caisse jusqu’à la réouverture/);
  assert.doesNotMatch(panel(f).textContent,/en vol de service/);
  job=null;f.explore.tick(3,true);
  assert.doesNotMatch(panel(f).textContent,/cantine-1027|garde la caisse/);
 }finally{f.finish();}
});

test('le comptoir distingue le lot de fruits et la caisse, même avec une remise en attente',async()=>{
 const {describeCantineFreight}=await import('../public/city-supply.js');
 const f=setup({},true,3000);
 try{
  let fruit={id:'banane-region:575:1:5',status:'carrying',source:'region',carrier:'nami'};
  const staples={id:'cantine-1027',status:'carrying',source:'gare',carrier:'miko'};
  f.host.cantinePreparedOnly=true;
  f.host.gardenMenu=()=>({ready:0,portions:[],transport:[
   describeCantineFreight(staples,{name:'Miko',venueOpen:true}),
   describeCantineFreight(fruit,{kind:'produce',name:'Nami',venueOpen:true,inside:true,atPost:true,receiverReady:true})
  ].filter(Boolean)});
  openService(f,'cantine','alba');enter(f,'cantine');waitForStaff(f,'cantine','alba');
  const till=f.explore.room.hotspots.find(x=>x.id==='food-register');
  Object.assign(f.host.player,{x:till.x,z:till.z+1.05,yaw:0,pitch:0});
  f.explore.tick(1,true);f.explore.interact();
  assert.match(panel(f).textContent,/Épicerie · arrivage régional · Nami est au poste de remise/);
  assert.match(panel(f).textContent,/Centre d’approvisionnement · Miko transporte la caisse/);
  fruit=null;f.explore.tick(2,true);
  assert.doesNotMatch(panel(f).textContent,/banane-region:575:1:5/);
  assert.match(panel(f).textContent,/cantine-1027/);
 }finally{f.finish();}
});

test('le comptoir du Café actualise la vaisselle et son bouton sans rouvrir le menu',()=>{
 const f=setup({survival:{...createSurvivalState(),credits:30}},true,600);
 try{
  let dishes={dirty:0,washed:0,carried:0,working:false},returned=0;
  f.host.cafeDishView=()=>({...dishes});
  f.host.returnCafeCup=()=>{returned++;dishes={...dishes,carried:dishes.carried-1,dirty:dishes.dirty+1};return 'Tasse déposée.';};
  openService(f,'cafe','oscar');enter(f,'cafe');waitForStaff(f,'cafe','oscar');
  const till=f.explore.room.hotspots.find(x=>x.id==='food-register');
  Object.assign(f.host.player,{x:till.x,z:till.z+1.05,yaw:0,pitch:0});
  f.explore.openShop();
  const status=f.document.querySelector('#cafeDishState'),back=findButton(f,'Rapporter une tasse');
  assert.equal(status.hidden,true);assert.equal(back.hidden,true);
  dishes={dirty:2,washed:0,carried:1,working:true};f.explore.tick(1,true);
  assert.equal(f.document.querySelector('#cafeDishState'),status);
  assert.equal(findButton(f,'Rapporter une tasse'),back);
  assert.equal(status.hidden,false);assert.match(status.textContent,/2 tasses à laver.*lave une tasse à l’évier/);
  assert.equal(back.hidden,false);assert.equal(back.disabled,false);
  dishes={dirty:1,washed:1,carried:1,working:false,counterTurn:true};
  f.setService('cafe',{venueOpen:true,scheduledOpen:true,deskOpen:false,staffBusyIds:['oscar'],status:'busy',label:'Accueil momentanément occupé'});
  f.explore.tick(2,true);
  assert.match(status.textContent,/1 tasse à laver.*1 tasse lavée.*Priorité au comptoir/);
  assert.match(panel(f).textContent,/Accueil momentanément occupé\. Permanences prévues/);
  assert.doesNotMatch(panel(f).textContent,/Prochaine permanence prévue/);
  Object.assign(f.host.player,{x:till.x+4,z:till.z});
  f.explore.tick(3,true);assert.equal(back.disabled,true);back.onclick();assert.equal(returned,0);
  Object.assign(f.host.player,{x:till.x,z:till.z+1.05});
  f.explore.tick(4,true);assert.equal(back.disabled,false);back.onclick();back.onclick();
  assert.equal(returned,1);assert.equal(findButton(f,'Rapporter une tasse').hidden,true);
  assert.match(f.document.querySelector('#cafeDishState').textContent,/2 tasses à laver/);
 }finally{f.finish();}
});

test('la fontaine du Refuge partage la réserve sans retirer le repas de secours',async()=>{
 const {createCityWater}=await import('../public/city-water.js');
 const f=setup({survival:{...withNeeds({food:0,water:10}),credits:0,inventory:{}}});
 try{
  let network=createCityWater({version:1,raw:0,potable:0,drinks:[]}),drank=0;
  f.host.networkTap=commit=>network.draw('lavabo',commit);
  f.host.waterReserve=()=>network.view().potable;
  f.host.onFoodIntake=item=>{if(item==='eau')drank++;};
  f.host.echoServiceActive=()=>true;
  f.setService('place',{venueOpen:true,deskOpen:false,alwaysAvailable:['refill','aid','refuge-meal']});
  enter(f,'place');
  const fountain=f.explore.room.hotspots.find(h=>h.id==='refuge-water');
  Object.assign(f.host.player,{x:fountain.x,z:fountain.z+.4,yaw:0});
  f.explore.openNeeds();assert.match(panel(f).textContent,/Fontaine à sec.*Le repas de secours reste gratuit/);
  const before=f.explore.snapshot().survival;
  click(panel(f),'Boire à l’abreuvoir');
  assert.deepEqual(f.explore.snapshot().survival,before);
  assert.equal(drank,0);assert.match(f.toasts.at(-1),/réseau est à sec/);
  click(panel(f),'Demander l’accueil solidaire');
  assert.equal(f.explore.survivalView.needs.food,55);assert.equal(f.explore.survivalView.needs.water,10);
  assert.equal(f.explore.survivalView.inventory.eau,0);assert.equal(f.explore.survivalView.inventory.pain,0);assert.equal(f.explore.survivalView.credits,0);
  network=createCityWater({version:1,raw:0,potable:1,drinks:[]});
  f.explore.openNeeds();click(panel(f),'Boire à l’abreuvoir');
  assert.equal(f.explore.survivalView.needs.water,48);assert.equal(network.view().potable,0);
  assert.equal(drank,1);assert.equal(f.explore.survivalView.inventory.eau,0);
  click(panel(f),'Boire à l’abreuvoir');
  assert.equal(f.explore.survivalView.needs.water,48);assert.equal(drank,1);
 }finally{f.finish();}
});

test('au Refuge, la fontaine et le lavabo restent deux services distincts quand les deux sont à portée',async()=>{
 const {createCityWater}=await import('../public/city-water.js');
 const f=setup({survival:withNeeds({food:10,water:12,hygiene:14})});
 try{
  const network=createCityWater({version:1,raw:0,potable:2,drinks:[]});
  f.host.networkTap=commit=>network.draw('lavabo',commit);
  f.host.waterReserve=()=>network.view().potable;
  f.setService('place',{venueOpen:true,deskOpen:false,alwaysAvailable:['refill','wash','aid']});
  enter(f,'place');
  const fountain=f.explore.room.hotspots.find(h=>h.id==='refuge-water'),sink=f.explore.room.hotspots.find(h=>h.id==='refuge-wash');
  Object.assign(f.host.player,{x:fountain.x,z:fountain.z+.35});
  f.explore.openNeeds();
  assert.ok(findButton(f,'Boire à l’abreuvoir'));
  assert.ok(findButton(f,'Se laver les mains'),'a reachable sink is not hidden by the nearer fountain');
  click(panel(f),'Se laver les mains');
  assert.equal(f.explore.survivalView.needs.hygiene,100);
  assert.equal(f.explore.survivalView.needs.water,12);
  assert.equal(network.view().potable,1);
  Object.assign(f.host.player,{x:sink.x,z:sink.z+.8});
  f.explore.openNeeds();
  assert.equal(findButton(f,'Boire au lavabo'),undefined);
  assert.equal(findButton(f,'Boire à l’abreuvoir'),undefined);
  assert.ok(findButton(f,'Se laver les mains'));
  Object.assign(f.host.player,{x:fountain.x,z:fountain.z-.8});
  f.explore.openNeeds();assert.equal(findButton(f,'Se laver les mains'),undefined);
  click(panel(f),'Boire à l’abreuvoir');
  assert.equal(f.explore.survivalView.needs.water,50);
  assert.equal(network.view().potable,0);
  click(panel(f),'Demander l’accueil solidaire');
  assert.equal(f.explore.survivalView.needs.food,55);
  assert.equal(network.view().potable,0);
 }finally{f.finish();}
});

test('a paused elevator does not deliver the passenger until the remaining ride has played',()=>{
 const f=setup();try{
  openService(f,'epicerie');const bid=f.explore.catalog.venueBuilding.epicerie;
  assert.ok(f.explore.visitBuildingRoom(bid,{type:'venue',venueId:'epicerie'}));
  assert.equal(f.explore.current.type,'elevator');
  f.setNow(200);f.explore.tick(.2,true);
  f.sim.paused=true;f.setNow(400);f.explore.tick(.4,true);
  f.setNow(4000);f.explore.tick(4,true);
  assert.equal(f.explore.current.type,'elevator');
  f.sim.paused=false;f.setNow(4100);f.explore.tick(4.1,true);
  assert.equal(f.explore.current.type,'elevator');
  f.setNow(7000);f.explore.tick(7,true);
  assert.equal(f.explore.current.venueId,'epicerie');
 }finally{f.finish();}
});


test('hiding the tab does not finish a cabin trip even when no hidden frames are drawn',()=>{
 const f=setup();try{
  openService(f,'epicerie');
  assert.ok(f.explore.visitBuildingRoom(f.explore.catalog.venueBuilding.epicerie,{type:'venue',venueId:'epicerie'}));
  f.setNow(100);f.explore.tick(.1,true);
  f.document.hidden=true;f.document.dispatch('visibilitychange');
  f.setNow(5000);f.document.hidden=false;f.document.dispatch('visibilitychange');
  f.explore.tick(5,true);
  assert.equal(f.explore.current.type,'elevator');
  f.setNow(7900);f.explore.tick(7.9,true);
  assert.equal(f.explore.current.venueId,'epicerie');
 }finally{f.finish();}
});
