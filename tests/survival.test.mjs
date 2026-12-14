import {createCityWater as createCantineWater} from '../public/city-water.js';
import {cafeOrderBlocker,createEchoCafeWatch} from '../public/echo-cafe.js';
import {createCitySupply,cantinePickupWindow,cantineDutyAllowed} from '../public/city-supply.js';
import {createCityInventions} from '../public/city-inventions.js';
import {createCityFoodChain} from '../public/city-food-chain.js';
import {createVenueBudgets} from '../public/venue-budgets.js';
import {createCafeAuroresRenderer} from '../public/cafe-aurores-renderer.js';
import {createCityDirector} from '../public/city-director.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createSurvivalState,advanceSurvival,applySurvivalAction,getSurvivalServices,getSurvivalView,getShopProducts,createSurvival,SURVIVAL_PRODUCTS} from '../public/survival.js';
import {characters} from '../characters.mjs';
import {PARK_WC,createParkToiletDoor,createStreetSpaces,auroraPublicGround} from '../public/street-spaces.js';
import {PLACES,LIFE_PROFILES,lifePlan,createLifeSimulation} from '../simulation.mjs';
import {RELATIONSHIP_VENUES} from '../relationships.mjs';
const venue=id=>({type:'venue',venueId:id,authorized:true,serviceState:{deskOpen:true}});
const withNeeds=values=>({...createSurvivalState(),needs:{...createSurvivalState().needs,...values}});

test('v2 migration starts without money, preserves values and sanitizes only known bounded fields',()=>{
 const fresh=createSurvivalState();assert.equal(fresh.version,2);assert.equal(fresh.credits,0);assert.equal(fresh.inventory.eau,2);assert.equal(fresh.inventory.pain,2);
 const legacy={version:1,daily:{meal:1500,rest:1500},campaign:{stage:3}};assert.deepEqual(createSurvivalState(legacy.survival),fresh);assert.deepEqual(legacy,{version:1,daily:{meal:1500,rest:1500},campaign:{stage:3}});
 const s={...fresh,credits:7,needs:{...fresh.needs,food:42.25},inventory:{...fresh.inventory,pain:3},elapsedMinutes:1500,nextWorkAt:1540,helpCount:4};assert.deepEqual(createSurvivalState(s),{...s,allowanceDay:1});
 const bad=createSurvivalState({version:1,credits:-100,needs:{food:Infinity,water:-40,energy:500,hygiene:'bad'},inventory:{pain:-9,eau:Infinity,fruits:999,evil:20},nextWorkAt:1e20,elapsedMinutes:8});assert.equal(bad.credits,0);assert.equal(bad.needs.food,fresh.needs.food);assert.equal(bad.needs.water,0);assert.equal(bad.needs.energy,100);assert.equal(bad.inventory.pain,0);assert.equal(bad.inventory.eau,0);assert.equal(bad.inventory.fruits,20);assert.ok(!('evil' in bad.inventory));assert.equal(bad.nextWorkAt,128);assert.deepEqual(createSurvivalState({version:99,credits:0}),fresh);
});
test('live time lowers all needs but inactive, hidden and paused advances do nothing',()=>{
 const initial=createSurvivalState(),before=structuredClone(initial),after=advanceSurvival(initial,60);for(const key of Object.keys(initial.needs))assert.ok(after.needs[key]<initial.needs[key]);assert.deepEqual(initial,before);
 for(const options of [{active:false},{hidden:true},{paused:true}])assert.deepEqual(advanceSurvival(initial,600,options),initial);
 for(const minutes of [-1,0,NaN,Infinity,'60'])assert.deepEqual(advanceSurvival(initial,minutes),initial);
 const empty=advanceSurvival(initial,1e20);for(const n of Object.values(empty.needs))assert.ok(n>=0&&n<=100);assert.equal(empty.elapsedMinutes,1440);assert.equal(empty.credits,0);assert.ok(getSurvivalView(empty).moveMultiplier>=.7);assert.ok(!('dead' in empty));
});
test('session clock cannot charge dialogue, menu, pause, background or offline catch-up',()=>{
 const s=createSurvival(),base=s.snapshot();s.tick(0,{clock:{minute:1100,speed:1}});s.tick(.5,{clock:{minute:1101,speed:1}});assert.equal(s.snapshot().elapsedMinutes,1);
 s.tick(1,{enabled:false,clock:{minute:1102,speed:1}});s.tick(600,{enabled:false,clock:{minute:2300,speed:1}});s.tick(600.5,{enabled:true,clock:{minute:2301,speed:1}});assert.equal(s.snapshot().elapsedMinutes,1);
 s.tick(601,{clock:{minute:2302,speed:1}});assert.equal(s.snapshot().elapsedMinutes,2);
 s.tick(601.5,{clock:{minute:2302,speed:1,paused:true}});s.tick(602,{clock:{minute:2302,speed:1,paused:true}});s.tick(602.5,{clock:{minute:2303,speed:1}});assert.equal(s.snapshot().elapsedMinutes,2);
 s.tick(603,{hidden:true,clock:{minute:2304,speed:1}});s.tick(700,{clock:{minute:3700,speed:1}});assert.equal(s.snapshot().elapsedMinutes,2);s.tick(700.5,{clock:{minute:3701,speed:1}});assert.equal(s.snapshot().elapsedMinutes,3);
 s.tick(9999,{clock:{minute:8000,speed:1}});assert.equal(s.snapshot().elapsedMinutes,3);
 const loaded=createSurvival(s.snapshot());loaded.tick(10000,{clock:{minute:99999}});assert.deepEqual(loaded.snapshot(),s.snapshot());assert.ok(base.needs.food>loaded.snapshot().needs.food);
});
test('clock observes x4 simulation, uses fallback safely, and explicit rest synchronizes once',()=>{
 const s=createSurvival();s.tick(1,{clock:{minute:0,speed:4}});s.tick(1.5,{clock:{minute:4,speed:4}});assert.equal(s.snapshot().elapsedMinutes,4);
 s.act({type:'sleep'},venue('place'));const before=s.snapshot();s.sync(2,{minute:364,speed:4});s.tick(2.2,{clock:{minute:365.6,speed:4}});assert.deepEqual(s.snapshot(),before);s.tick(2.7,{clock:{minute:369.6,speed:4}});assert.equal(s.snapshot().elapsedMinutes,before.elapsedMinutes+4);
 const fallback=createSurvival();fallback.tick(10);fallback.tick(10.5);assert.equal(fallback.snapshot().elapsedMinutes,1);
});
test('purchases require the entered shop, valid product, money and bag room; no negative spending',()=>{
 const start={...createSurvivalState(),credits:30},before=structuredClone(start),success=applySurvivalAction(start,{type:'buy',itemId:'pain'},venue('epicerie'));assert.ok(success.ok);assert.equal(success.state.credits,28);assert.equal(success.state.inventory.pain,3);assert.deepEqual(start,before);
 for(const context of [{}, {...venue('epicerie'),authorized:false},venue('place'),{...venue('epicerie'),type:'lobby'}])assert.equal(applySurvivalAction(start,{type:'buy',itemId:'pain'},context).ok,false);
 for(const itemId of ['repas','bogus','__proto__','toString'])assert.equal(applySurvivalAction(start,{type:'buy',itemId},venue('boulangerie')).ok,false);
 for(const quantity of [-1,0,2,1.5,Infinity,'1'])assert.equal(applySurvivalAction(start,{type:'buy',itemId:'pain',quantity},venue('epicerie')).ok,false);
 assert.equal(applySurvivalAction({...start,credits:1},{type:'buy',itemId:'pain'},venue('epicerie')).ok,false);
 assert.equal(applySurvivalAction({...start,inventory:{...start.inventory,pain:20}},{type:'buy',itemId:'pain'},venue('epicerie')).ok,false);
 let s={...start,credits:3};for(let i=0;i<40;i++)s=applySurvivalAction(s,{type:'buy',itemId:'pain'},venue('epicerie')).state;assert.equal(s.credits,1);assert.equal(s.inventory.pain,3);
 for(const id of ['epicerie','boulangerie','cantine','cafe','marche'])assert.ok(getShopProducts(id).length);assert.deepEqual(getShopProducts('__proto__'),[]);assert.deepEqual(getShopProducts('toString'),[]);
});
test('consumption changes real reserves once per item, never invents provisions',()=>{
 const start=withNeeds({food:10,water:10}),r=applySurvivalAction(start,{type:'consume',itemId:'pain'});assert.ok(r.ok);assert.equal(r.state.needs.food,35);assert.equal(r.state.inventory.pain,1);
 let s=r.state;for(let i=0;i<30;i++)s=applySurvivalAction(s,{type:'consume',itemId:'pain'}).state;assert.equal(s.needs.food,60);assert.equal(s.inventory.pain,0);
 const drink=applySurvivalAction(start,{type:'consume',itemId:'eau'});assert.equal(drink.state.needs.water,48);assert.ok(drink.state.needs.toilet<start.needs.toilet);
 const full=withNeeds({food:100});assert.equal(applySurvivalAction(full,{type:'consume',itemId:'pain'}).ok,false);assert.equal(full.inventory.pain,2);
});
test('local facilities and apartment permission govern sleep, toilets, hygiene and refills',()=>{
 const exhausted=withNeeds({food:5,water:5,energy:5,toilet:5,hygiene:5});
 for(const type of ['toilet','wash','sleep','refill','aid'])for(const context of [{},{...venue('place'),authorized:false}])assert.equal(applySurvivalAction(exhausted,{type},context).ok,false);
 assert.equal(applySurvivalAction(exhausted,{type:'sleep'},venue('hopital')).ok,false,'hospital is not a public hostel');
 for(const authorized of [false,true]){const context={type:'apartment',authorized};assert.equal(getSurvivalServices(context).sleep,authorized);assert.equal(applySurvivalAction(exhausted,{type:'toilet'},context).ok,authorized);}
 assert.equal(applySurvivalAction(exhausted,{type:'toilet'},venue('cantine')).state.needs.toilet,100);
 assert.equal(applySurvivalAction(exhausted,{type:'wash'},venue('laverie')).state.needs.hygiene,100);
 const water=applySurvivalAction(exhausted,{type:'refill'},venue('place'));assert.equal(water.state.needs.water,100);assert.equal(water.state.inventory.eau,2);assert.equal(applySurvivalAction(water.state,{type:'refill'},venue('place')).ok,false);
 const rested=applySurvivalAction(exhausted,{type:'rest'},{type:'landing',authorized:true,hasRest:true});assert.equal(rested.minutesSpent,30);assert.ok(rested.state.needs.energy>5);assert.ok(rested.state.needs.energy<=65);
});
test('free refuge breaks zero-credit/zero-provision dead ends, without stack or money farming',()=>{
 let empty={...withNeeds({food:0,water:0,energy:0,toilet:0,hygiene:0}),credits:0,inventory:{}};
 const aid=applySurvivalAction(empty,{type:'aid'},venue('place'));assert.ok(aid.ok);assert.equal(aid.state.credits,0);assert.equal(aid.state.inventory.pain,1);assert.equal(aid.state.inventory.eau,1);assert.equal(getSurvivalView(aid.state).moveMultiplier,1);assert.equal(applySurvivalAction(aid.state,{type:'aid'},venue('place')).ok,false);
 const sleep=applySurvivalAction(empty,{type:'sleep'},venue('place'));assert.ok(sleep.ok);assert.equal(sleep.minutesSpent,360);assert.equal(sleep.state.needs.energy,100);assert.ok(sleep.state.needs.food>=55);assert.ok(sleep.state.needs.water>=65);assert.equal(sleep.state.credits,0);assert.equal(applySurvivalAction(sleep.state,{type:'sleep'},venue('place')).ok,false);
});
test('small work is fictional, local, costs time/energy and cannot be click-farmed',()=>{
 const initial=createSurvivalState(),work=applySurvivalAction(initial,{type:'work'},venue('fabrique'));assert.ok(work.ok);assert.equal(work.minutesSpent,45);assert.equal(work.state.credits,6);assert.ok(work.state.needs.energy<initial.needs.energy);assert.equal(applySurvivalAction(work.state,{type:'work'},venue('fabrique')).ok,false);
 assert.equal(applySurvivalAction(initial,{type:'work'},venue('hopital')).ok,false);assert.equal(applySurvivalAction(withNeeds({energy:0}),{type:'work'},venue('atelier')).ok,false);
 const later=advanceSurvival(work.state,120);assert.equal(applySurvivalAction(later,{type:'work'},venue('atelier')).ok,true);
 const capped=applySurvivalAction({...initial,credits:9990,elapsedMinutes:1430},{type:'work'},venue('fabrique'));assert.ok(capped.ok);assert.ok(capped.state.credits<=9999);
});

class NodeStub {
 constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.attrs={};this.dataset={};this.style={};this.open=false;this.hidden=false;this._text='';this.events={};this.classList={add(){},remove(){},toggle(){}};}
 set textContent(s){this._text=String(s);this.children=[];}get textContent(){return this._text+this.children.map(n=>n.textContent||'').join('');}
 append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}replaceChildren(...nodes){this._text='';this.children=[];this.append(...nodes);}after(n){this.parent?.append(n);}
 setAttribute(k,v){this.attrs[k]=String(v);}addEventListener(k,fn){this.events[k]=fn;}showModal(){this.open=true;}close(){this.open=false;this.events.close?.();}
}
const descendants=node=>[node,...node.children.flatMap(descendants)];
function domFixture(){const body=new NodeStub('body'),map=new Map();for(const [selector,tag]of [['#hud','section'],['.objective','aside'],['.district','div'],['#mapCanvas','canvas'],['#help','dialog'],['#coords','small'],['#map','dialog']]){const n=new NodeStub(tag);body.append(n);map.set(selector,n);}return {body,hidden:false,createElement:tag=>new NodeStub(tag),querySelector(sel){if(map.has(sel))return map.get(sel);return this.querySelectorAll(sel)[0]||null;},querySelectorAll(sel){const nodes=descendants(body);if(sel==='dialog[open]')return nodes.filter(n=>n.tagName==='DIALOG'&&n.open);if(sel.startsWith('#'))return nodes.filter(n=>n.id===sel.slice(1));return [];}};}
async function loadExploration(){let source=await readFile(new URL('../public/exploration.js',import.meta.url),'utf8');const names={'city-directory':'public/city-directory.js','resident-availability':'public/resident-availability.js','scene-focus':'public/scene-focus.js','interiors':'interiors.mjs','campaign':'campaign.mjs','models':'public/models.js','activities':'public/activities.js','relationships':'relationships.mjs','survival':'public/survival.js','interior-motion':'public/interior-motion.js','street-spaces':'public/street-spaces.js','player-held-object':'public/player-held-object.js','player-luggage':'public/player-luggage.js','player-seating':'public/player-seating.js','street-transitions':'public/street-transitions.js',experiences:'experiences.mjs','narrative-world':'narrative-world.mjs','world-consequences':'world-consequences.mjs','player-dossier':'public/player-dossier.js'};for(const [name,path]of Object.entries(names))source=source.replaceAll("'/"+name+".js'",JSON.stringify(new URL('../'+path,import.meta.url).href));return (await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).createExploration;}
const createExploration=await loadExploration();
function setup(saved={},hostExtras={}){
 const originalDocument=globalThis.document,originalPerformance=globalThis.performance;globalThis.document=domFixture();let now=0;Object.defineProperty(globalThis,'performance',{value:{now:()=>now},configurable:true});
 const buildings=[];for(const side of [-1,1])for(let z=22;z>-110;z-=18){if(z===-32)continue;for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});}buildings.push({x:0,z:-115,w:16,d:13,h:64});
 const sim=createLifeSimulation(characters,null,1000),invited=new Set(),privateVenues=new Set(),toasts=[];let saves=0;
 const host={buildings,residents:sim.residents,places:PLACES,player:{x:0,z:20,yaw:0,pitch:0},toast:s=>toasts.push(s),save:()=>saves++,closeChat(){},clearInput(){},getRelationship:id=>({apartmentInvited:invited.has(id)}),canVisitVenue:id=>privateVenues.has(id),buildGeometry:draw=>{draw({box(){},sphere(){},cylinder(){}});return [];},setGeometry(){},getLifeClock:()=>({minute:sim.minute,speed:sim.speed,paused:sim.paused}),advanceLifeMinutes:n=>{const before=sim.minute;sim.minute+=n;return sim.minute-before;}};
 Object.assign(host,hostExtras);const explore=createExploration(host,saved);return {explore,host,sim,invited,privateVenues,toasts,get saves(){return saves;},setNow:n=>now=n,document:globalThis.document,finish(){globalThis.document=originalDocument;Object.defineProperty(globalThis,'performance',{value:originalPerformance,configurable:true});}};
}
function buttons(root){return descendants(root).filter(n=>n.tagName==='BUTTON');}
function click(root,label){const b=buttons(root).find(n=>n.textContent.includes(label));assert.ok(b,'button '+label);assert.ok(!b.disabled,'enabled '+label);b.onclick();}

test('all 43 entrance menus enumerate their real places/floors, including hospital',()=>{
 const f=setup();try{const {explore}=f;assert.equal(explore.catalog.buildings.length,43);assert.equal(Object.keys(explore.catalog.venueBuilding).length,Object.keys(PLACES).length+RELATIONSHIP_VENUES.length+1);
 for(const building of explore.catalog.buildings){explore.openEntrance(building.id);const text=f.document.querySelector('#exploration').textContent;for(const id of building.venueIds){const name=id==='place'?'Maison des possibles':PLACES[id]?.name||RELATIONSHIP_VENUES.find(v=>v.id===id)?.label||building.venueNames[id];assert.ok(text.includes(name),building.id+' exposes '+name);assert.ok(text.includes('Niveau '+building.roomFloors.venues[id]));}assert.ok(text.includes('Entrer dans le hall'));}
 const hospital=explore.catalog.buildings.find(b=>b.venueIds.includes('hopital'));assert.equal(hospital.label,'Résidence 25');assert.equal(hospital.roomFloors.venues.hopital,3);assert.equal(Object.keys(explore.catalog.venueBuilding).length,Object.keys(PLACES).length+RELATIONSHIP_VENUES.length+1);explore.openEntrance(hospital.id);click(f.document.querySelector('#exploration'),'Aller à · '+PLACES.hopital.name);assert.equal(explore.current.type,'elevator');f.setNow(5000);explore.tick(5,true);assert.equal(explore.current.type,'venue');assert.equal(explore.current.venueId,'hopital');assert.equal(explore.current.floor,hospital.roomFloors.venues.hopital);assert.equal(explore.room.venueId,'hopital');
 }finally{f.finish();}
});
test('guided entry reaches every public venue and exact floor, no street label-only shortcut',()=>{
 const f=setup();try{for(const [venueId,buildingId]of Object.entries(f.explore.catalog.venueBuilding)){if(RELATIONSHIP_VENUES.some(v=>v.id===venueId))continue;f.explore.exit();f.setNow(0);assert.equal(f.explore.visitBuildingRoom(buildingId,{type:'venue',venueId}),true);assert.equal(f.explore.current.type,'elevator');f.setNow(5000);f.explore.tick(5,true);assert.equal(f.explore.current.venueId,venueId);const building=f.explore.catalog.buildings.find(b=>b.id===buildingId);assert.equal(f.explore.current.floor,building.roomFloors.venues[venueId]);assert.equal(f.explore.room.venueId,venueId);}}
 finally{f.finish();}
});
test('street F opens the real destination chooser and interrupted or repeated lift actions stay safe',()=>{
 const f=setup();try{const hospital=f.explore.catalog.buildings.find(b=>b.venueIds.includes('hopital'));Object.assign(f.host.player,hospital.door);f.explore.tick(1,true);f.explore.interact();assert.ok(f.document.querySelector('#exploration').open);assert.ok(f.document.querySelector('#exploration').textContent.includes(PLACES.hopital.name));assert.equal(f.explore.current,null);
 click(f.document.querySelector('#exploration'),'Aller à · '+PLACES.hopital.name);assert.equal(f.explore.current.type,'elevator');assert.equal(f.explore.visitBuildingRoom(hospital.id,{type:'venue',venueId:'hopital'}),false);f.explore.exit();f.setNow(5000);f.explore.tick(5,true);assert.equal(f.explore.current,null,'cancelled travel cannot resurrect a room');
 f.explore.openEntrance(hospital.id);f.document.querySelector('#exploration').close();assert.equal(f.explore.current,null);f.explore.openEntrance(hospital.id);click(f.document.querySelector('#exploration'),'Entrer dans le hall');assert.equal(f.explore.current.type,'lobby');f.explore.openDirectory();assert.ok(f.document.querySelector('#exploration').textContent.includes('Choisir un lieu par son nom'));
 }finally{f.finish();}
});

test('private gates apply before departure and again after lift; wrong building selections fail',()=>{
 const f=setup();try{const v=RELATIONSHIP_VENUES[0],bid=f.explore.catalog.venueBuilding[v.id];assert.equal(f.explore.visitBuildingRoom(bid,{type:'venue',venueId:v.id}),false);assert.equal(f.explore.current,null);f.privateVenues.add(v.id);assert.equal(f.explore.visitBuildingRoom(bid,{type:'venue',venueId:v.id}),true);f.privateVenues.delete(v.id);f.setNow(5000);f.explore.tick(5,true);assert.equal(f.explore.current.type,'landing');assert.ok(f.toasts.at(-1).includes('privé'));
 const resident=characters[0],home=f.explore.catalog.homeBuilding[resident.id];assert.equal(f.explore.enter(home,{type:'apartment',residentId:resident.id}),false);f.invited.add(resident.id);f.explore.enter(home,{type:'apartment',residentId:resident.id});assert.equal(f.explore.current.type,'apartment');f.invited.delete(resident.id);f.explore.openNeeds();assert.ok(!f.document.querySelector('#exploration').textContent.includes('Dormir · 6 heures'));f.explore.tick(6,false);assert.equal(f.explore.current.type,'landing');
 const hospitalId=f.explore.catalog.venueBuilding.hopital,other=f.explore.catalog.buildings.find(b=>b.id!==hospitalId);assert.equal(f.explore.enter(other.id,{type:'venue',venueId:'hopital'}),false);
 }finally{f.finish();}
});
test('real UI purchase, consumption, free sleep and snapshot survive reload without changing campaign',()=>{
 const saved={version:1,daily:{meal:3,toilet:2,rest:1,leisure:0},visited:['old:room'],activities:{version:1,completed:{panier:2}},survival:{...createSurvivalState(),version:1,credits:30}},f=setup(saved);try{
 const initialCampaign=structuredClone(f.explore.snapshot().campaign);f.explore.enter(f.explore.catalog.venueBuilding.epicerie,{type:'venue',venueId:'epicerie'});f.explore.openShop();click(f.document.querySelector('#exploration'),'Acheter · Pain aux céréales');assert.equal(f.explore.snapshot().survival.credits,28);assert.equal(f.explore.snapshot().survival.inventory.pain,3);f.explore.openNeeds();click(f.document.querySelector('#exploration'),'Manger · Pain aux céréales');assert.equal(f.explore.snapshot().survival.inventory.pain,2);assert.equal(f.explore.snapshot().daily.meal,4);
 f.explore.enter(f.explore.catalog.venueBuilding.place,{type:'venue',venueId:'place'});f.explore.openNeeds();const before=f.sim.minute;click(f.document.querySelector('#exploration'),'Dormir au refuge');assert.equal(f.sim.minute,before+360);assert.equal(f.explore.snapshot().survival.needs.energy,100);assert.deepEqual(f.explore.snapshot().campaign,initialCampaign);assert.ok(f.explore.snapshot().visited.includes('old:room'));assert.equal(f.explore.snapshot().activities.completed.panier,2);assert.ok(f.document.querySelector('#survivalHud'));
 const snap=f.explore.snapshot();const restored=createSurvival(snap.survival);assert.deepEqual(restored.snapshot(),snap.survival);assert.ok(f.saves>=4);
 }finally{f.finish();}
});
test('exploration meters advance indoors, not while menus open, and private service callbacks recheck access',()=>{
 const f=setup({survival:withNeeds({energy:40,toilet:10})});try{const person=characters[0],bid=f.explore.catalog.homeBuilding[person.id];f.invited.add(person.id);f.explore.enter(bid,{type:'apartment',residentId:person.id});f.explore.tick(1,true);f.sim.minute+=1;f.explore.tick(1.5,true);const elapsed=f.explore.snapshot().survival.elapsedMinutes;assert.equal(elapsed,1);
 const c=f.explore.room.privacyCabin;f.explore.openNeeds();
 assert.equal(buttons(f.document.querySelector('#exploration')).some(b=>b.textContent.includes('Utiliser les sanitaires')),false,'cannot use from the hall');
 f.document.querySelector('#exploration').close();Object.assign(f.host.player,c.use);f.explore.privacyCabinFrame([],0);
 f.explore.openNeeds();const toilet=buttons(f.document.querySelector('#exploration')).find(b=>b.textContent.includes('Utiliser les sanitaires'));assert.ok(toilet);f.sim.minute+=5;f.explore.tick(2,true);assert.equal(f.explore.snapshot().survival.elapsedMinutes,elapsed);f.invited.delete(person.id);const comfort=f.explore.snapshot().survival.needs.toilet;toilet.onclick();assert.equal(f.explore.snapshot().survival.needs.toilet,comfort);assert.ok(f.toasts.at(-1).includes('accessible'));
 }finally{f.finish();}
});
test('survival is local and exploration persists it without replacing the v1 save contract',async()=>{
 const src=await readFile(new URL('../public/survival.js',import.meta.url),'utf8'),explore=await readFile(new URL('../public/exploration.js',import.meta.url),'utf8');assert.doesNotMatch(src,/\b(fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage)\s*[.(]/);assert.match(explore,/survival:survival.snapshot\(\)/);assert.match(explore,/get moveMultiplier/);assert.match(explore,/\.district \.survival-hud \.survival-meter span\{[^}]*font-size:10px[^}]*letter-spacing:0/);assert.match(explore,/saved\?\.survival/);assert.ok(SURVIVAL_PRODUCTS.some(p=>p.id==='banane'));
});

test('the arrival suitcase opens into the real left inventory and keeps its checked contents and credits across reload',()=>{
 const f=setup();let saved;
 try{
  const inventory=f.document.querySelector('#inventoryRail'),panel=f.document.querySelector('#exploration');
  assert.ok(inventory);assert.equal(f.document.querySelector('#inventoryCase').hidden,true);
  f.explore.openNeeds();assert.match(panel.textContent,/Aucune valise ni sac équipé/);
  assert.equal(f.document.querySelector('#inventoryWallet').textContent,'0');assert.doesNotMatch(panel.textContent,/Manger · Pain/);panel.close();
  Object.assign(f.host.player,{x:.2,z:24.8});f.explore.tick(1,true);f.explore.interact();
  assert.match(panel.textContent,/La lettre de la valise/);
  click(panel,'Voir le contenu de la valise');
  assert.match(panel.textContent,/Valise de départ/);
  assert.match(panel.textContent,/Équipée · sur toi/);
  assert.match(panel.textContent,/Cases3 \/ 12.*9 libres/);
  const slots=descendants(panel).filter(x=>x.className?.startsWith('inventory-slot '));
  assert.equal(slots.length,12);assert.equal(slots.filter(x=>x.className.includes('--full')).length,3);
  const opened=f.explore.snapshot();
  assert.equal(opened.survival.credits,40);assert.equal(opened.survival.inventory.pain,0);
  assert.deepEqual(opened.luggage.bags[0],{id:'valise_depart',model:'suitcase',owner:'cindy',items:{pain:1,fruits:1,eau:1},location:{mode:'hand'}});
  assert.equal(f.document.querySelector('#inventoryWallet').textContent,'40');
  assert.equal(f.document.querySelector('#inventoryCase').hidden,false);assert.deepEqual(f.explore.visibleLuggage,[]);
  click(panel,'Retour à l’inventaire');assert.match(panel.textContent,/Pain aux céréales ×1/);
  click(inventory,'Ouvrir · Valise de départ');click(panel,'Relire la lettre de la valise');
  assert.match(panel.textContent,/Cherche au café/);click(panel,'Retour à la valise');
  click(panel,'Manger · Pain aux céréales ×1');
  saved=f.explore.snapshot();
  assert.equal(saved.survival.inventory.pain,0);assert.equal(saved.luggage.bags[0].items.pain,undefined);
  assert.equal(saved.survival.credits,40);
 }finally{f.finish();}
 const after=setup(saved);try{
  after.explore.enter(after.explore.catalog.venueBuilding.place,{type:'venue',venueId:'place'});after.explore.tick(3,true);
  assert.equal(after.document.querySelector('#inventoryWallet').textContent,'40');
  click(after.document.querySelector('#inventoryRail'),'Ouvrir · Valise de départ');
  const panel=after.document.querySelector('#exploration');
  assert.match(panel.textContent,/Équipée · sur toi/);click(panel,'Eau filtrée');assert.match(panel.textContent,/Boire · Eau/);assert.doesNotMatch(panel.textContent,/Manger · Pain/);
  assert.deepEqual(after.explore.snapshot().luggage,saved.luggage);
 }finally{after.finish();}
});

test('the left shortcut uses the actual recruitment route and an older valise is not filled again',()=>{
 const old={survival:{...createSurvivalState(),credits:47,collectedRecovery:{valise_depart:0}},luggage:{version:1,bags:[{id:'valise_depart',model:'suitcase',owner:'cindy',items:{composant:2},location:{mode:'hand'}}]}};
 const opens=[];const f=setup(old,{openCivicOffice:id=>opens.push(id)});try{
  f.explore.tick(1,true);
  assert.equal(f.document.querySelector('#inventoryWallet').textContent,'69');
  click(f.document.querySelector('#inventoryRail'),'Ouvrir · Valise de départ');
  const panel=f.document.querySelector('#exploration');assert.match(panel.textContent,/Composant récupérable ×2/);assert.doesNotMatch(panel.textContent,/Manger · Pain/);
  assert.deepEqual(f.explore.snapshot().luggage,old.luggage);assert.equal(f.explore.snapshot().survival.credits,69);
  click(f.document.querySelector('#inventoryRail'),'Trouver du travail');assert.deepEqual(opens,['jobs']);assert.equal(panel.open,false);
 }finally{f.finish();}
});

test('physical bin F → collect once → throw one away → Consigne credits only the other',()=>{
 const automatic={venueId:'consigne',venueOpen:true,automated:true,deskOpen:false,label:'Consigne automatique disponible 24 h/24',alwaysAvailable:['deposit']};
 const f=setup({}, {streetFrontages:true,getServiceState:id=>id==='consigne'?automatic:null});
 try{
  const {explore,host,document}=f,panel=document.querySelector('#exploration');
  assert.ok(!explore.recoveryPoints().some(p=>p.id==='canette_avenue_sud'));
  Object.assign(host.player,{x:10.5,z:13,yaw:Math.PI/2});
  explore.tick(1,true);explore.interact();
  assert.match(panel.textContent,/POUBELLE · SUR PLACE/);
  click(panel,'Récupérer · 2 canettes');
  assert.equal(explore.snapshot().survival.inventory.canette,2);
  click(panel,'Jeter une canette · 0 cr.');
  assert.equal(explore.snapshot().survival.inventory.canette,1);
  assert.equal(explore.snapshot().survival.credits,0);
  assert.ok(!buttons(panel).some(b=>b.textContent.includes('Récupérer · 2 canettes')));
  click(panel,'Rejoindre la Consigne circulaire');
  assert.equal(explore.current.venueId,'consigne');assert.equal(explore.current.floor,0);
  const intake=explore.room.hotspots.find(h=>h.id==='consigne-return');
  Object.assign(host.player,{x:intake.x,z:intake.z+.5,yaw:0});
  explore.tick(2,true);explore.interact();
  assert.match(panel.textContent,/AUTOMATE OUVERT 24 H/);
  click(panel,'Déposer · Canette vide ×1 · +1 cr.');
  assert.equal(explore.snapshot().survival.inventory.canette,0);
  assert.equal(explore.snapshot().survival.credits,1);
  assert.match(panel.textContent,/Ton solde : 1 crédits fictifs/);
  assert.ok(!buttons(panel).some(b=>b.textContent.includes('Déposer')));
  assert.equal(explore.heldObject,null);
 }finally{f.finish();}
});

for(const [venueId,name] of [['bar','du Virage'],['bibliotheque','de la bibliothèque'],['hopital','de l’hôpital'],['place','du Refuge'],['cantine','de la Cantine'],['gare','de la gare'],['sport','du centre sportif'],['laverie','de la laverie']])test(venueId+' real F prompt opens and closes the physical cubicle before it grants a toilet use',()=>{
 const f=setup({survival:withNeeds({toilet:18})});try{
  const {explore,host}=f;
  assert.ok(explore.enter(explore.catalog.venueBuilding[venueId],{type:'venue',venueId}));
  const c=explore.room.privacyCabin,p=host.player;let time=1;
  const action=()=>buttons(f.document.querySelector('#hud')).find(b=>b.id==='sceneAction').textContent;
  const step=(frames=12)=>{let frame;for(let i=0;i<frames;i++){frame=explore.privacyCabinFrame([], .08);explore.tick(time+=.08,true);}return frame.door;};
  Object.assign(p,c.outside);step();assert.equal(action(),'F · Ouvrir · Toilettes '+name);
  const clear=point=>explore.canMove(point.x,point.z);
  assert.equal(clear(c.doorway),false);
  explore.interact();step();assert.equal(clear(c.doorway),true);
  for(let t=0;t<=1;t+=.035){
   const pt={x:c.outside.x+(c.use.x-c.outside.x)*t,z:c.outside.z+(c.use.z-c.outside.z)*t};
   assert.ok(clear(pt),JSON.stringify(pt));Object.assign(p,pt);step(1);
  }
  Object.assign(p,c.use);assert.equal(step().phase,0);assert.equal(action(),'F · Utiliser · Toilettes '+name);
  explore.interact();assert.equal(explore.snapshot().survival.needs.toilet,100);
  assert.equal(explore.seated,true);assert.equal(explore.seatState.seat.sanitary,true);
  assert.equal(explore.canMove(c.inside.x,c.inside.z),false);assert.equal(action(),'F · Se lever');
  explore.interact();assert.equal(explore.seated,false);assert.deepEqual({x:p.x,z:p.z},c.use);
  Object.assign(p,c.inside);step();assert.equal(action(),'F · Ouvrir · Toilettes '+name);
  explore.interact();step();assert.equal(clear(c.doorway),true);
 }finally{f.finish();}
});

test('an invited apartment visitor uses the sideways cabin through F, and cannot keep using it after access ends',()=>{
 const f=setup({survival:withNeeds({toilet:18})});try{
  const n=characters[0],bid=f.explore.catalog.homeBuilding[n.id],ex=f.explore,p=f.host.player;let time=1;
  f.invited.add(n.id);assert.ok(ex.enter(bid,{type:'apartment',residentId:n.id}));
  const c=ex.room.privacyCabin;
  const step=(frames=12)=>{for(let i=0;i<frames;i++){ex.privacyCabinFrame([],.08);ex.tick(time+=.08,true);}};
  Object.assign(p,c.outside);step();
  assert.equal(ex.focus.label,'Ouvrir · Toilettes du logement');ex.interact();step();
  for(let t=0;t<=1;t+=.04){const q={x:c.outside.x+(c.use.x-c.outside.x)*t,z:c.use.z};assert.ok(ex.canMove(q.x,q.z));Object.assign(p,q);step(1);}
  Object.assign(p,c.use);step();assert.equal(ex.focus.label,'Utiliser · Toilettes du logement');
  f.invited.delete(n.id);ex.interact();assert.equal(ex.snapshot().survival.needs.toilet,18);
  assert.match(f.toasts.at(-1),/accessible|autorisé|invitation/i);
 }finally{f.finish();}
});

test('a Virage customer walks to the private toilet and cannot gain relief at the door or before arriving',()=>{
 const sim=createLifeSimulation(characters,null,1000,{autonomousLife:true,offlineCatchUp:false,startMinute:1010,minutesPerSecond:1/60});
 const n=sim.get('iris');n.plan={...n.plan,place:'bar',key:'test:visible-customer',kind:'leisure'};
 Object.assign(n,{x:5.3,z:-11,credits:90,route:[],walking:false,toilet:87});
 const clerk={id:'sacha',name:'Sacha',x:5.8,z:-11,credits:60,energy:70,hunger:20,route:[],plan:{key:'service',kind:'work',place:'bar'}};
 const director=createCityDirector({residents:[n,clerk],resolveVenue:()=>({ownerId:'sacha',operatorId:'sacha',employees:['sacha']})});
 const order=director.marketScene(n,clerk,{place:'bar',minute:650}).service;
 assert.ok(director.serveBar(order,650));assert.equal(n.toilet,95);
 let frame=0;
 const f=setup({}, {residents:sim.residents,getPresentationFrame:()=>frame,getPresentationDelta:()=>.08,
  isPublicWcOpen:()=>true,confirmResidentWc:id=>sim.confirmPublicToilet(id),getLifeClock:()=>({minute:sim.minute,speed:1,paused:sim.paused})});
 try{
  const ex=f.explore;
  assert.ok(ex.enter(ex.catalog.venueBuilding.bar,{type:'venue',venueId:'bar'}));
  const tick=()=>{frame++;const visible=ex.visibleResidents();ex.privacyCabinFrame(visible,.08);return visible.find(a=>a.id===n.id);};
  let a=tick();assert.ok(a&&a.motionPhase==='active',JSON.stringify(a?.motionPhase));
  const c=ex.room.privacyCabin;
  sim.installPublicToilet({request:ex.requestResidentWc,active:ex.residentWcActive,proof:ex.proofResidentWc});
  assert.ok(sim.replanResident(n.id));assert.equal(n.plan.publicToilet,true,JSON.stringify(n.plan));
  assert.equal(sim.confirmPublicToilet(n.id),false);
  assert.equal(n.toilet,95);
  const initial={x:a.x,z:a.z};let walked=0,last={...initial},inside=false,used=false,lowered=false,rose=false,previousBlend=0;
  for(let i=0;i<400;i++){
   a=tick();assert.ok(a,'physical body persisted in the local room');
   const move=Math.hypot(a.x-last.x,a.z-last.z);assert.ok(move<=.25,'physical positions cannot jump');walked+=move;last=a;
   if(Math.hypot(a.x-c.use.x,a.z-c.use.z)<.15)inside=true;
   if(!inside)assert.equal(n.toilet,95);
   const pose=ex.presentResidentWc(a),blend=pose.wcSit||0;
   if(blend>0&&blend<1&&!used)lowered=true;
   if(n.toilet===60&&!used){assert.equal(blend,1);assert.equal(pose.x,c.seat.x);assert.equal(pose.z,c.seat.z);used=true;}
   if(used&&blend<previousBlend)rose=true;
   previousBlend=blend;
   if(used&&!ex.residentWcActive(n.id))break;
  }
  assert.ok(walked>.75&&inside&&used&&lowered&&rose,'walked, lowered, used the seat and stood');
  assert.ok(!ex.residentWcActive(n.id),'finished by walking out');
  assert.equal(sim.confirmPublicToilet(n.id),false,'proof is not reusable');
  sim.replanResident(n.id);assert.notEqual(n.plan.publicToilet,true);
 }finally{f.finish();}
});

test('public toilet relief needs living proof; absent or refused reservations preserve the home fallback',()=>{
 const sim=createLifeSimulation(characters,null,1000,{autonomousLife:true,offlineCatchUp:false,startMinute:1010,minutesPerSecond:1/60});
 const n=sim.get('iris');n.plan={...n.plan,place:'bar',key:'test:visible-customer',kind:'leisure'};n.route=[];n.walking=false;n.toilet=95;
 sim.installPublicToilet({request:()=>true,active:()=>true,proof:()=>false});
 sim.replanResident(n.id);assert.equal(n.plan.publicToilet,true);
 sim.advance(8);assert.ok(n.toilet>=95);assert.equal(sim.confirmPublicToilet(n.id),false);
 sim.installPublicToilet({request:()=>false,active:()=>false,proof:()=>false});
 sim.replanResident(n.id);assert.equal(n.plan.place,'home');
});

for(const place of ['bibliotheque','hopital','place','cantine','gare','sport','laverie'])test(place+' sanitary trip uses the observed room, real positions and intact privacy',()=>{
 const sim=createLifeSimulation(characters,null,1000,{autonomousLife:true,offlineCatchUp:false,startMinute:1010,minutesPerSecond:1/60});
 const n=sim.get('iris');Object.assign(n,{plan:{...n.plan,place,kind:'leisure',key:'test:public-visit',serviceInterior:true},route:[],walking:false,toilet:96});
 let frame=0,open=true,proofs=0;
 const f=setup({}, {residents:sim.residents,getPresentationFrame:()=>frame,getPresentationDelta:()=>.08,
  isPublicWcOpen:id=>open&&id===place,confirmResidentWc:id=>{const ok=sim.confirmPublicToilet(id);if(ok)proofs++;return ok;},
  getLifeClock:()=>({minute:sim.minute,speed:1,paused:sim.paused})});
 try{
  const ex=f.explore;assert.ok(ex.enter(ex.catalog.venueBuilding[place],{type:'venue',venueId:place}));
  const c=ex.room.privacyCabin,p=f.host.player;
  const tick=()=>{frame++;const a=ex.visibleResidents();ex.privacyCabinFrame(a,.08);return a.find(q=>q.id===n.id);};
  tick();
  open=false;assert.equal(ex.requestResidentWc(n),false,'closed premises');
  open=true;Object.assign(p,c.use);tick();assert.equal(ex.requestResidentWc(n),false,'player is already inside');
  Object.assign(p,ex.room.spawn);tick();
  sim.installPublicToilet({request:ex.requestResidentWc,active:ex.residentWcActive,proof:ex.proofResidentWc});
  assert.ok(sim.replanResident(n.id));assert.equal(n.plan.publicToilet,true);
  assert.equal(n.plan.place,place);
  assert.equal(sim.confirmPublicToilet(n.id),false);
  assert.equal(ex.requestResidentWc({...n,id:'different-patron'}),false,'one reservation maximum');
  let used=false,prior=null,lowered=false,fullySeated=false,stood=false,lastBlend=0;
  for(let i=0;i<410;i++){
   const a=tick();assert.ok(a,'real moving body stays rooted to the observed place');
   if(prior)assert.ok(Math.hypot(a.x-prior.x,a.z-prior.z)<.25);
   prior=a;
   const pose=ex.presentResidentWc(a),blend=pose.wcSit||0;
   if(blend>0&&blend<1&&!used)lowered=true;
   if(blend===1){
    fullySeated=true;assert.equal(pose.x,c.seat.x);assert.equal(pose.z,c.seat.z);
    assert.equal(pose.heading,Math.PI-c.seat.yaw);
   }
   if(n.toilet===60&&!used){assert.equal(blend,1);used=true;assert.ok(proofs===1);}
   if(used&&blend<lastBlend)stood=true;
   lastBlend=blend;
   if(used&&!ex.residentWcActive(n.id))break;
  }
  assert.ok(used&&lowered&&fullySeated&&stood&&!ex.residentWcActive(n.id),place+' physically completed assise and exit');
  assert.equal(proofs,1);
 }finally{f.finish();}
});

test('a player menu left open cannot use the toilet when a second person enters',()=>{
 const f=setup({survival:withNeeds({toilet:18})});try{
  const {explore,host}=f;
  assert.ok(explore.enter(explore.catalog.venueBuilding.bar,{type:'venue',venueId:'bar'}));
  const c=explore.room.privacyCabin;
  Object.assign(host.player,c.use);
  explore.privacyCabinFrame([],0);
  explore.openNeeds();
  const option=buttons(f.document.querySelector('#exploration')).find(b=>b.textContent.includes('Utiliser les sanitaires'));
  assert.ok(option);
  assert.ok(explore.privacyCabinFrame([{id:'visitor',...c.inside}],0).door.opaque);
  option.onclick();
  assert.equal(explore.snapshot().survival.needs.toilet,18);
  explore.privacyCabinFrame([],0);
  explore.openNeeds();
  click(f.document.querySelector('#exploration'),'Utiliser les sanitaires');
  assert.equal(explore.snapshot().survival.needs.toilet,100);
 }finally{f.finish();}
});

for(const reduced of [false,true])test('the private seated player camera respects reduced motion='+reduced+' and saves a clear standing position',()=>{
 const f=setup({survival:withNeeds({toilet:18})},{reducedMotion:()=>reduced});try{
  const {explore,host}=f;
  assert.ok(explore.enter(explore.catalog.venueBuilding.bar,{type:'venue',venueId:'bar'}));
  const c=explore.room.privacyCabin;
  Object.assign(host.player,c.use);f.setNow(1000);
  explore.privacyCabinFrame([],0);explore.tick(1,true);
  explore.interact();
  assert.equal(explore.eyeHeight,reduced?1.24:1.68);
  const pos=explore.snapshot().location;
  assert.deepEqual({x:pos.x,z:pos.z},c.use);
  f.setNow(1220);
  assert.ok(Math.abs(explore.eyeHeight-(reduced?1.24:1.46))<.00001);
  f.setNow(1450);assert.equal(explore.eyeHeight,1.24);
  explore.interact();
  assert.equal(explore.seated,false);
  assert.equal(explore.eyeHeight,reduced?1.68:1.24);
  f.setNow(1910);assert.equal(explore.eyeHeight,1.68);
 }finally{f.finish();}
});

test('the park F prompt seats the player on the garden fixture and preserves a walkable exit',()=>{
 const door=createParkToiletDoor(),street=createStreetSpaces({parkToilet:true});
 const positionSafe=(x,z,r,ignore)=>auroraPublicGround(x,z,r)&&!street.colliders.some(c=>
  c.id!==ignore&&door.colliderLive(c)&&Math.abs(x-c.x)<c.w/2+r&&Math.abs(z-c.z)<c.d/2+r);
 const f=setup({survival:withNeeds({toilet:18})},{parkToiletDoor:door,getStreetColliders:()=>street.colliders,
  isStreetPositionSafe:positionSafe,getStreetAction:()=>({label:'Autre objet',distance:.1,run:()=>assert.fail('private WC should take priority')})});
 try{
  const {explore,host}=f,p=host.player;
  const label=()=>buttons(f.document.querySelector('#hud')).find(b=>b.id==='sceneAction').textContent;
  let time=1;
  const frame=(people=[p])=>{door.publishPresence(people);door.advance(1);explore.tick(time+=.2,true);};
  Object.assign(p,PARK_WC.outside);frame();
  assert.equal(label(),'F · Ouvrir · Toilettes du jardin');explore.interact();frame();assert.equal(door.phase,1);
  const walkTo=(x,z)=>{const from={...p};for(let k=1;k<=24;k++){
   const at={x:from.x+(x-from.x)*k/24,z:from.z+(z-from.z)*k/24};
   assert.ok(positionSafe(at.x,at.z,.22));Object.assign(p,at);frame();
  }};
  walkTo(PARK_WC.inside.x,PARK_WC.inside.z);assert.ok(door.opaque);
  assert.equal(label(),'F · Fermer · Porte des toilettes');explore.interact();frame();assert.equal(door.phase,0);
  walkTo(PARK_WC.inside.x,PARK_WC.toilet.z);walkTo(PARK_WC.toilet.x,PARK_WC.toilet.z);
  frame([p,{x:26,z:-34.6}]);assert.notEqual(label(),'F · Utiliser · Toilettes du jardin');
  frame();assert.equal(label(),'F · Utiliser · Toilettes du jardin');
  f.setNow(1000);explore.interact();
  assert.equal(explore.seatState?.seat.id,'park-wc-seat');assert.equal(explore.eyeHeight,1.68);
  assert.equal(label(),'F · Se lever');assert.equal(explore.snapshot().survival.needs.toilet,100);
  assert.equal(explore.snapshot().location.x,PARK_WC.toilet.x);
  f.setNow(1450);assert.equal(explore.eyeHeight,1.24);
  frame();assert.ok(door.opaque);explore.interact();
  assert.ok(!explore.seated&&positionSafe(p.x,p.z,.22));
  walkTo(PARK_WC.inside.x,PARK_WC.toilet.z);walkTo(PARK_WC.inside.x,PARK_WC.inside.z);
  assert.equal(label(),'F · Ouvrir · Toilettes du jardin');explore.interact();frame();
  walkTo(PARK_WC.outside.x,PARK_WC.outside.z);assert.equal(door.opaque,false);
 }finally{f.finish();}
});

for(const where of ['bar','park'])test('reloading the saved standing point near the '+where+' bowl preserves a usable exit',()=>{
 const door=createParkToiletDoor(),street=createStreetSpaces({parkToilet:true}),outdoors=where==='park';
 const clear=(x,z,r,ignore)=>auroraPublicGround(x,z,r)&&!street.colliders.some(c=>
  c.id!==ignore&&door.colliderLive(c)&&Math.abs(x-c.x)<c.w/2+r&&Math.abs(z-c.z)<c.d/2+r);
 const extras=outdoors?{parkToiletDoor:door,getStreetColliders:()=>street.colliders,isStreetPositionSafe:clear,groundAccess:auroraPublicGround}:{};
 const first=setup({},extras);let saved;
 try{
  const {explore,host}=first;
  if(outdoors)Object.assign(host.player,{x:PARK_WC.toilet.x+.075,z:PARK_WC.toilet.z});
  else{
   assert.ok(explore.enter(explore.catalog.venueBuilding.bar,{type:'venue',venueId:'bar'}));
   Object.assign(host.player,explore.room.privacyCabin.use);
  }
  if(outdoors)door.publishPresence([host.player]);else explore.privacyCabinFrame([],0);
  explore.tick(1,true);explore.interact();assert.ok(explore.seated);
  saved=explore.snapshot();assert.equal(saved.location.type,outdoors?'street':'venue');
 }finally{first.finish();}
 const f=setup(saved,extras);
 try{
  assert.ok(f.explore.restoreLocation());const {x,z}=f.host.player;
  assert.equal(x,saved.location.x);assert.equal(z,saved.location.z);
  assert.equal(f.explore.seated,false);
  assert.equal(f.explore.eyeHeight,1.68);
  if(outdoors){
   assert.ok(clear(x,z,.22)&&!clear(x,z,.32));
   Object.assign(f.host.player,PARK_WC.inside);door.publishPresence([f.host.player]);
   assert.ok(door.toggle(f.host.player));
  }else{
   assert.ok(f.explore.canMove(x,z));
   Object.assign(f.host.player,f.explore.room.privacyCabin.inside);
   const local=f.explore.privacyCabinFrame([],0).door;
   assert.ok(local.toggle(f.host.player));
  }
 }finally{f.finish();}
});

test('the real Café doorway leads around its partition to private seating and back out',()=>{
 const cafe=createCafeAuroresRenderer();
 const f=setup({survival:withNeeds({toilet:18})},{
  getRoomPropColliders:(selection,room)=>cafe.colliders(room),
  cafeWcPrivate:(room,player)=>cafe.privateWc(room,player)
 });
 try{
  const {explore,host}=f,p=host.player;
  assert.ok(explore.enter(explore.catalog.venueBuilding.cafe,{type:'venue',venueId:'cafe'}));
  const room=explore.room,seat=room.cafeWcSeat;
  Object.assign(host,{toggleCafeDoor:()=>cafe.toggleDoor(room,p)});
  let time=0;
  const frame=(bodies=[])=>{cafe.step({room,player:p,actors:bodies,dt:.08});explore.tick(time+=.16,true);};
  const step=(count=8)=>{for(let i=0;i<count;i++)frame();};
  const label=()=>buttons(f.document.querySelector('#hud')).find(b=>b.id==='sceneAction').textContent;
  const walk=(x,z)=>{
   const from={...p};for(let i=1;i<=28;i++){
    const q={x:from.x+(x-from.x)*i/28,z:from.z+(z-from.z)*i/28};
    assert.ok(explore.canMove(q.x,q.z),JSON.stringify({q,cafe:cafe.state()}));
    Object.assign(p,q);frame();
   }
  };
  const panel=f.document.querySelector('#exploration');
  Object.assign(p,room.wc.controls[0]);frame();
  assert.equal(cafe.state().wcOpaque,false);assert.equal(explore.canMove(room.wc.x,room.wc.z),false);
  explore.openNeeds();assert.ok(!buttons(panel).some(b=>b.textContent.includes('Utiliser les sanitaires')));panel.close();
  frame();assert.match(label(),/Ouvrir ou fermer · Toilettes du Café/);
  explore.interact();step();assert.equal(cafe.state().wc,1);
  walk(5.18,-4.10);assert.equal(cafe.state().wcOpaque,true);
  walk(3.94,-4.10);walk(3.94,-5.48);walk(seat.approach.x,seat.approach.z);
  step();assert.equal(cafe.state().wc,0);
  frame([{x:3.57,z:-5.35}]);assert.notEqual(label(),'F · Utiliser · Toilettes du Café');
  assert.equal(explore.snapshot().survival.needs.toilet,18);
  frame();assert.equal(label(),'F · Utiliser · Toilettes du Café');
  explore.interact();assert.equal(explore.seatState?.seat.id,'cafe-wc-seat');
  assert.equal(explore.snapshot().survival.needs.toilet,100);assert.equal(label(),'F · Se lever');
  frame();explore.interact();assert.equal(explore.seated,false);
  walk(3.94,-5.48);walk(3.94,-4.10);walk(4.22,-4.12);
  assert.match(label(),/Ouvrir ou fermer · Toilettes du Café/);
  explore.interact();step();assert.equal(cafe.state().wc,1);
  walk(5.18,-4.10);walk(room.wc.controls[0].x,room.wc.controls[0].z);
  step();assert.equal(cafe.state().wcOpaque,false);
 }finally{f.finish();}
});

test('during an indoor sit the privacy change aborts relief and preserves a physical exit',()=>{
 const sim=createLifeSimulation(characters,null,1000,{autonomousLife:true,offlineCatchUp:false,startMinute:1010,minutesPerSecond:1/60});
 const n=sim.get('iris');Object.assign(n,{plan:{...n.plan,place:'bar',kind:'leisure',key:'test:sit-interruption',serviceInterior:true},route:[],walking:false,toilet:96});
 let frame=0;const f=setup({}, {residents:sim.residents,getPresentationFrame:()=>frame,getPresentationDelta:()=>.08,
  isPublicWcOpen:()=>true,confirmResidentWc:id=>sim.confirmPublicToilet(id)});
 try{
  const ex=f.explore;assert.ok(ex.enter(ex.catalog.venueBuilding.bar,{type:'venue',venueId:'bar'}));
  const c=ex.room.privacyCabin;
  const step=()=>{
   frame++;const list=ex.visibleResidents();const d=ex.privacyCabinFrame(list,.08).door;
   const a=list.find(p=>p.id===n.id);return {d,a,pose:ex.presentResidentWc(a),reduced:ex.presentResidentWc(a,true)};
  };
  step();sim.installPublicToilet({request:ex.requestResidentWc,active:ex.residentWcActive,proof:ex.proofResidentWc});
  sim.replanResident(n.id);let mid;
  for(let i=0;i<360;i++){const r=step();if(r.pose.wcSit>0&&r.pose.wcSit<1){mid=r;break;}}
  assert.ok(mid&&mid.d.opaque);assert.ok(!mid.reduced.wcSit||mid.reduced.wcSit===1);
  Object.assign(f.host.player,c.inside);
  for(let i=0;i<9;i++){const r=step();assert.ok(r.d.opaque);assert.equal(sim.confirmPublicToilet(n.id),false);}
  assert.equal(n.toilet,96);
  Object.assign(f.host.player,ex.room.spawn);
  for(let i=0;i<125&&ex.residentWcActive(n.id);i++)step();
  assert.equal(ex.residentWcActive(n.id),false);assert.equal(n.toilet,96);
 }finally{f.finish();}
});

for(const [place,id,task] of [['jardin','miko','collect'],['cantine','alba','cook'],['cantine','miko','deliver'],['gare','miko','collect'],['epicerie','iris','collect'],['cafe','oscar','wash']])test(place+' food station is a physical proof even when the player is elsewhere',async()=>{
 const sim=createLifeSimulation(characters,null,1000,{offlineCatchUp:false,startMinute:650});
 const n=sim.get(id),dest=PLACES[place];let frame=0,dt=.10;
 Object.assign(n,{x:dest.x,z:dest.z,route:[],walking:false,busy:false,held:false,
  plan:{...n.plan,key:'test:food-offscreen',kind:'work',place,foodDuty:task,serviceInterior:true,outdoor:false}});
 const f=setup({}, {cantinePreparedOnly:true,residents:sim.residents,getPresentationFrame:()=>frame,getPresentationDelta:()=>dt});
 try{
  const ex=f.explore;
  const tick=()=>{frame++;return ex.visibleResidents();};
  assert.equal(ex.current,null);
  for(let k=0;k<6;k++){tick();assert.equal(ex.foodStationVisit(id,place,task),null);}
  if(place==='jardin'||place==='gare'){
   assert.ok(ex.enter(ex.catalog.venueBuilding[place],{type:'venue',venueId:place}));
   const viewed=ex.visibleResidents().find(a=>a.id===id);
   assert.ok(viewed&&viewed.motionPhase!=='active','entering the scene cannot jump ahead of the route');
   ex.exit();
  }
  let proof;
  for(let k=0;k<350&&!proof;k++){tick();proof=ex.foodStationVisit(id,place,task);}
  assert.ok(proof&&proof.stationId,'physical station must become available from the real path');
  if(place==='cafe'){
   const {createCafeDishes}=await import('../public/cafe-dishes.js');
   const {createCityWater}=await import('../public/city-water.js');
   const water=createCityWater({version:1,raw:0,potable:2,drinks:[]}),dishes=createCafeDishes();
   assert.equal(ex.current,null);dishes.used(true);
   for(let i=0;i<60;i++){tick();dishes.advance({active:true,seconds:dt,atSink:ex.foodStationVisit(id,place,task),draw:fn=>water.draw('lavabo',fn)});}
   assert.deepEqual(dishes.snapshot(),{version:1,dirty:0,carried:0,washed:1});
   assert.equal(water.view().potable,1);
  }

  assert.equal(ex.foodStationVisit(id,place,task==='cook'?'collect':'cook'),null);
  assert.ok(ex.enter(ex.catalog.venueBuilding[place],{type:'venue',venueId:place}));
  const peopleHere=ex.visibleResidents(),a=peopleHere.find(a=>a.id===id);
  assert.equal(a?.activityStationId,proof.stationId);
  if(place==='gare'){
   const agent=peopleHere.find(a=>a.id==='lou');
   assert.ok(agent?.activityStationId&&agent.activityStationId!==proof.stationId);
   assert.ok(Math.hypot(agent.x-a.x,agent.z-a.z)>.78);
  }
  if(place==='epicerie'){
   const customer=peopleHere.find(a=>a.id==='tess');
   assert.ok(customer&&Math.hypot(customer.x-a.x,customer.z-a.z)>.82);
  }
  assert.ok(Math.hypot(a.x-proof.x,a.z-proof.z)<.03,'opening the room reuses the same body position');
 }finally{f.finish();}
});

for(const blockedLane of [0,1,2])test([
 'one Garden crate follows Miko across view changes, then feeds exactly one paid meal',
 'a blocked main Cantine handoff routes the paid crate to the real side station',
 'two blocked Cantine handoffs leave the paid crate with Miko without stock or another debit'
][blockedLane],()=>{
 const start=2080,ids=['miko','alba','iris'];
 const sim=createLifeSimulation(characters.filter(c=>ids.includes(c.id)),null,1000,
  {startMinute:start,minutesPerSecond:1,openAvenue:true,offlineCatchUp:false});
 let frame=0;
 const f=setup({}, {cantinePreparedOnly:true,residents:sim.residents,getPresentationFrame:()=>frame,getPresentationDelta:()=>.18,
  getLifeClock:()=>({minute:sim.minute,speed:1,paused:sim.paused}),
  getRoomPropColliders:(location,room)=>location.venueId==='cantine'
   ?room.activityStations.filter(s=>s.kinds.includes('food-deliver')).slice(0,blockedLane)
     .map(s=>({id:'qa-'+s.id,x:s.x,z:s.z,w:.40,d:.40})):[]});
 try{
  const ex=f.explore,miko=sim.get('miko'),alba=sim.get('alba');
  const bank=createVenueBudgets({venues:()=>[{id:'jardin',kind:'public',operatorId:'iris'},{id:'cantine',kind:'commerce',operatorId:'alba'}]});
  const budget=bank.get('cantine').balance,garden=bank.get('jardin').balance;
  const crop=createCityInventions({residents:sim.residents,saved:{version:1,projects:[{recipe:'cereales-serre',actor:'iris',minute:100,finishedAt:1540}],dreams:[]}});
  const city=createCityDirector({residents:sim.residents,separateCantineStock:true});
  const locate=n=>{
   const view=ex.residentLocator(n.id,{sync:false,access:false});return view.kind==='room'?view.loc:null;
  };
  let supply,chain,initialExit=false,sawCargo=false,watchInside=false,stillInTransit=0,dispatch=0,travel=0,fallback=0,paid=0;
  const crate='cereales-serre:100:0';
  let deliveryProof=null;
  const at=(id,task,source)=>{
   const proof=ex.foodStationVisit(id,task==='collect'?source:'cantine',task);
   if(task==='deliver'&&proof)deliveryProof=proof;
   return !!proof;
  };
  const options={residents:sim.residents,capacityStatus:city.capacityStatus,deliverSupply:city.deliverSupply,paySupply:()=>{fallback++;return false;},
   localStaples:{offer:crop.stapleOffer,reserve:(offer,m,price)=>crop.reserveStapleLot(offer.id,m,()=>bank.transfer({from:'cantine',to:'jardin',manager:'alba',clerk:'iris',amount:price,minute:m}))},
   cantineCourier:{at,moved:id=>{const r=ex.residentLocator(id,{sync:false,access:false});return r.kind==='street'&&r.walking;},
    onProgress:(stage,_m,_venue,lot)=>{assert.equal(lot,crate);if(stage==='pickup')dispatch++;else travel++;}}};
  supply=createCitySupply({...options,saved:{version:1,media:6,wear:0,cantineDepot:0,orders:[],events:[],visits:{}}});
  sim.installResidentDirections((n,b)=>{
   if(n.id==='alba')return {...b,kind:'work',place:'cantine',outdoor:false,serviceInterior:true,key:'staff:alba'};
   const d=supply.duty(n.id)||chain?.duty(n.id);
   return d&&{...b,foodDuty:d.task,place:d.place,kind:'work',outdoor:false,serviceInterior:true,key:'food:'+d.task+':'+d.id};
  });
  assert.ok(ex.enter(ex.catalog.venueBuilding.jardin,{type:'venue',venueId:'jardin'}));
  function tick(){
   const before=sim.minute;sim.advance(.20);frame++;
   const view=ex.visibleResidents();
   const beforePersonal=alba.credits;
   supply.advance({minute:sim.minute,elapsed:sim.minute-before,locate});
   assert.equal(alba.credits,beforePersonal,'supply cannot spend the manager’s wages');
   chain?.advance({minute:sim.minute,elapsed:sim.minute-before});return view;
  }
  for(let i=0;i<1300&&city.capacityStatus().cantineFood===0;i++){
   const actors=tick(),order=supply.report('cantine').pending;
   if(order&&!initialExit){
    assert.equal(order.lot,crate);assert.ok(!order.carrier);assert.equal(supply.cantineCargo('miko'),null);assert.equal(bank.get('cantine').balance,budget-7);
    ex.exit();initialExit=true;
   }
   if(order?.carrier==='miko'){
    assert.equal(order.lot,crate);assert.deepEqual(supply.cantineCargo('miko'),{id:crate,source:'jardin',quantity:16});assert.equal(supply.cantineCargo('alba'),null);assert.equal(city.capacityStatus().cantineFood,0);sawCargo=true;
    const m=ex.residentLocator('miko',{sync:false,access:false});
    if(m.kind==='street'&&m.walking&&!watchInside){
     assert.ok(ex.enter(ex.catalog.venueBuilding.cantine,{type:'venue',venueId:'cantine'}));watchInside=true;
    }
    if(watchInside&&actors.some(a=>a.id===miko.id&&a.plan.foodDuty==='deliver'&&!at(miko.id,'deliver'))){
     stillInTransit++;assert.equal(supply.report('cantine').pending?.carrier,'miko');
    }
   }
  }
  if(blockedLane===2){
   assert.ok(initialExit&&sawCargo&&watchInside&&stillInTransit>0);
   assert.equal(deliveryProof,null);
   assert.equal(city.capacityStatus().cantineFood,0);
   assert.equal(supply.cantineCargo('miko')?.id,crate);
   assert.equal(bank.get('cantine').balance,budget-7);
   assert.equal(supply.events().filter(e=>e.type==='shop_supply'&&e.lot===crate).length,0);
   return;
  }
  assert.equal(deliveryProof?.side,blockedLane===1);
  assert.equal(city.capacityStatus().cantineFood,16,JSON.stringify({order:supply.report('cantine').pending,dispatch,travel,where:ex.residentLocator('miko'),when:sim.minute}));
  assert.ok(initialExit&&sawCargo&&watchInside&&stillInTransit>0);
  assert.equal(dispatch,1);assert.equal(travel,1);assert.equal(fallback,0);assert.equal(supply.cantineCargo('miko'),null);
  assert.equal(bank.get('cantine').balance,budget-7);assert.equal(bank.get('jardin').balance,garden+7);
  assert.equal(supply.events().filter(e=>e.type==='shop_supply'&&e.lot===crate).length,1);
  if(blockedLane===1)return;
  const fruit='banane:90:0',received=Math.floor(sim.minute)-2;
  const network=createCantineWater({version:1,raw:1,potable:0,drinks:[]});
  chain=createCityFoodChain({known:id=>ids.includes(id),findClerk:()=> 'alba',
   saved:{version:3,lots:[{id:fruit,grower:'iris',carrier:'miko',moved:true,left:8,dispatchedAt:received-4,receivedAt:received,
    receivedBy:'alba',preparedAt:null,preparedBy:null,servedAt:null,buyerId:null,clerkId:null}]},
   operations:{pickCook:()=> 'iris',hasStaple:()=>city.capacityStatus().cantineFood>0,takeStaple:city.takeCantineStaple,at,
    hasWater:()=>network.view().potable>=1,withWater:commit=>network.draw('cantine',commit)}});
  const sale=()=>chain.purchase({id:fruit,minute:sim.minute,clerkId:'alba',settle:()=>{paid++;return true;}});
  assert.equal(sale(),null);assert.equal(paid,0);
  for(let i=0;i<75;i++)tick();
  assert.equal(chain.menu(sim.minute).shortage,'water');
  assert.equal(sale(),null);assert.equal(city.capacityStatus().cantineFood,16);
  network.advance(Math.floor(sim.minute)-1,true);network.advance(Math.floor(sim.minute),true);
  assert.deepEqual(network.view(),{raw:0,potable:1});
  for(let i=0;i<1000&&chain.menu(sim.minute).ready===0;i++)tick();
  assert.equal(chain.menu(sim.minute).ready,1);
  assert.equal(city.capacityStatus().cantineFood,15);assert.equal(network.view().potable,0);
  assert.ok(sale());assert.equal(sale(),null);assert.equal(paid,1);
 }finally{f.finish();}
});

test('the authored Cantine receipt needs its nearby visible worker and removes only the roof item',async()=>{
 const ids=['alba','tao'], world=createLifeSimulation(characters.filter(n=>ids.includes(n.id)),null,1000,{offlineCatchUp:false,startMinute:690});
 const alba=world.get('alba'),dest=PLACES.cantine;
 Object.assign(alba,{x:dest.x,z:dest.z,walking:false,route:[],busy:false,held:false,
  plan:{...alba.plan,kind:'work',place:'cantine',key:'roof-receipt:alba',serviceInterior:true,outdoor:false}});
 const known=id=>ids.includes(id);let frame=0,saves=0,chain,player;
 const seed=withNeeds({food:40});seed.inventory.fruit_toit=1;seed.inventory.baie_azur=1;
 const f=setup({survival:seed},{cantinePreparedOnly:true,residents:world.residents,getPresentationFrame:()=>frame,getPresentationDelta:()=>.16,
  gardenMenu:()=>chain.menu(world.minute)});
 try{
  const ex=f.explore;player=f.host.player;
  const staffed=(_v,id)=>id==='alba'&&!alba.held&&ex.confirmedWorkPresence(id,'cantine')?id:null;
  chain=createCityFoodChain({known,findClerk:id=>staffed('cantine',id||'alba'),operations:{hasStaple:()=>true}});
  const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
  const code=game.slice(game.indexOf('function roofFruitReceiver(){'),game.indexOf('function purchaseGardenMeal('));
  const {createCityEquipment}=await import('../public/city-equipment.js');
  const equipment=createCityEquipment();
  assert.ok(equipment.askIngredient({actor:'tao',item:'fruit-toit',minute:689,prepared:true}));
  assert.ok(equipment.reviewIngredient({minute:690,sourceOK:true,scenarioOK:true}));
  const api=new Function('explore','player','life','foodChain','staffedFoodDesk','saveLife','document','worldSession','equipment',code+
   ';return {roofFruitReceiver,offerRoofFruit};')(ex,player,world,chain,staffed,()=>saves++,f.document,{owned:true},equipment);
  Object.assign(f.host,api);
  assert.ok(ex.enter(ex.catalog.venueBuilding.cantine,{type:'venue',venueId:'cantine'}));
  const p=ex.room.hotspots.find(h=>h.id==='roof-fruit-receipt');
  assert.ok(p&&ex.canMove(p.x,p.z));
  assert.equal(api.offerRoofFruit(),null);
  Object.assign(player,{x:p.x,z:p.z});
  let clerk;
  for(let i=0;i<260&&!clerk;i++){frame++;ex.visibleResidents();clerk=api.roofFruitReceiver();}
  assert.equal(clerk,'alba');
  ex.openShop();const panel=f.document.querySelector('#exploration');
  click(panel,'Donner 1 baie azur');
  assert.equal(chain.status()[0].id,'baie-toit:690:1');
  assert.equal(ex.survivalView.inventory.baie_azur,0);
  assert.equal(ex.survivalView.inventory.fruit_toit,1);
  assert.equal(equipment.ingredientView().phase,'allowed','a different ingredient cannot complete the God mandate');
  click(panel,'Donner 1 fruit du toit');
  assert.equal(ex.survivalView.inventory.fruit_toit,0);
  assert.equal(ex.survivalView.inventory.fruits,seed.inventory.fruits);
  assert.equal(chain.status()[0].receivedBy,'alba');assert.equal(chain.menu(world.minute).ready,0);
  assert.equal(equipment.ingredientView().lot,chain.status()[1].id);assert.equal(equipment.ingredientView().phase,'received');
  assert.equal(saves,2);assert.equal(api.offerRoofFruit(),null);assert.equal(api.offerRoofFruit('baie_azur'),null);
  assert.equal(chain.status().length,2);assert.equal(saves,2);
 }finally{f.finish();}
});

test('the Café prepares a cup only with the worker at the machine, water and coffee beans',async()=>{
 const {createCityWater}=await import('../public/city-water.js');
 const water=createCityWater({version:1,potable:2,raw:0,drinks:[]});
 const seed=withNeeds({food:40});seed.credits=10;
 const oscar=characters.find(c=>c.id==='oscar'),book=createVenueBudgets({venues:()=>[{id:'cafe',kind:'commerce',operatorId:'oscar',staff:[]}]});
 const sim=createLifeSimulation([oscar],null,1000,{offlineCatchUp:false,startMinute:625}),n=sim.get('oscar');
 Object.assign(n,{x:PLACES.cafe.x,z:PLACES.cafe.z,walking:false,busy:false,held:false,route:[],
  plan:{...n.plan,key:'machine:oscar',kind:'work',place:'cafe',serviceInterior:true,outdoor:false}});
 const city=createCityDirector({residents:[{...oscar,credits:0}],resolveVenue:()=>({ownerId:'oscar'})});
 city.installVenueBudgets(book);
 let frame=0;
 const f=setup({survival:seed},{residents:sim.residents,getPresentationFrame:()=>frame,getPresentationDelta:()=>.17});let clerk=null,saveCount=0;
 try{
  const {explore,host}=f,life={minute:625,paused:false},balance=book.get('cafe').balance;
  const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
  const code=source.slice(source.indexOf('function cafeMachineWorker(){'),source.indexOf('function drawCafeMachine(){'));
  const api=new Function('explore','player','life','worldSession','document','cityWater','staffedFoodDesk','SURVIVAL_PRODUCTS','cityDirector','soundscape','saveLife','toast','$','cafeOrderBlocker','echoCafe','started','cafeDishes',
   'let cafeBeans=1,cafeBrew=null;'+code+';return {serveCafeCoffee,advanceCafeCoffee,cafeMachineWorker,readCafeMachine,get beans(){return cafeBeans},get brewing(){return !!cafeBrew}};')(
    explore,host.player,life,{owned:true},f.document,water,(_v,id)=>clerk===id?id:null,SURVIVAL_PRODUCTS,city,{cue(){}},()=>saveCount++,()=>{},()=>null,cafeOrderBlocker,createEchoCafeWatch(),true,(await import('../public/cafe-dishes.js')).createCafeDishes());
  host.serveCafeCoffee=api.serveCafeCoffee;host.readCafeMachine=api.readCafeMachine;
  assert.equal(api.serveCafeCoffee().ok,false);
  assert.ok(explore.enter(explore.catalog.venueBuilding.cafe,{type:'venue',venueId:'cafe'}));
  const counter=explore.room.hotspots.find(p=>p.id==='food-register');
  Object.assign(host.player,counter);
  assert.equal(api.serveCafeCoffee().ok,false);
  clerk='oscar';
  let worker;
  for(let i=0;i<320&&!worker;i++){frame++;explore.visibleResidents();worker=api.cafeMachineWorker();}
  assert.equal(worker,'oscar',JSON.stringify(explore.visibleResidents().map(a=>[a.id,a.activityStationId,a.x,a.z,a.motionPhase])));
  explore.openShop();
  const cafeButton=buttons(f.document.querySelector('#exploration')).find(b=>b.attrs['aria-label']?.startsWith('Acheter · Café filtre'));
  assert.ok(cafeButton&&!cafeButton.disabled);cafeButton.onclick();
  assert.equal(api.brewing,true);assert.equal(api.serveCafeCoffee().ok,false);
  assert.equal(explore.survivalView.inventory.cafe_aurora,0);assert.equal(water.view().potable,2);
  Object.assign(host.player,explore.room.spawn);api.advanceCafeCoffee(1);assert.equal(api.brewing,false);
  assert.equal(saveCount,0);assert.equal(api.beans,1);
  Object.assign(host.player,counter);assert.ok(api.serveCafeCoffee().ok);
  api.advanceCafeCoffee(2);assert.equal(explore.survivalView.inventory.cafe_aurora,0);
  api.advanceCafeCoffee(.4);assert.equal(explore.survivalView.inventory.cafe_aurora,1);
  assert.equal(explore.survivalView.credits,6);assert.equal(book.get('cafe').balance,balance+4);
  assert.equal(water.view().potable,1);assert.equal(api.beans,0);
  assert.match(api.serveCafeCoffee().message,/bac à grains/);
  explore.openShop();
  const bin=buttons(f.document.querySelector('#exploration'));
  const unavailable=bin.find(b=>b.attrs['aria-label']?.startsWith('Acheter · Café filtre'));
  const pastry=bin.find(b=>b.attrs['aria-label']?.startsWith('Acheter · Croissant'));
  assert.ok(unavailable?.disabled,'dry coffee machine does not offer a sale');
  assert.equal(pastry?.disabled,false,'the croissants remain for sale');
  assert.equal(explore.survivalView.inventory.cafe_aurora,1);assert.equal(saveCount,1);
 }finally{f.finish();}
});

test('the Café basin uses the common water stock for a real drink or hand wash, with no phantom bottles',async()=>{
 const {createCityWater}=await import('../public/city-water.js');
 const network=createCityWater({version:1,raw:0,potable:2,drinks:[]});
 const seed=withNeeds({water:20,hygiene:35});
 const f=setup({survival:seed},{cafeTap:work=>network.draw('lavabo',work),onFoodIntake:id=>{if(id==='eau')network.recordDrink('player',620);}});
 try{
  const {explore,host}=f;assert.ok(explore.enter(explore.catalog.venueBuilding.cafe,{type:'venue',venueId:'cafe'}));
  const panel=f.document.querySelector('#exploration');
  explore.openNeeds();assert.ok(!buttons(panel).some(b=>/Boire au lavabo|Boire & remplir la gourde/.test(b.textContent)));
  panel.close();
  const p=explore.room.hotspots.find(h=>h.id==='cafe-water');
  assert.ok(p&&explore.canMove(p.x,p.z));Object.assign(host.player,p);
  explore.openNeeds();click(panel,'Boire au lavabo');
  assert.equal(explore.survivalView.needs.water,58);
  assert.equal(explore.survivalView.inventory.eau,seed.inventory.eau);
  assert.equal(network.hydration('player',620).drank,1);
  assert.equal(network.view().potable,1);
  click(panel,'Se laver les mains');
  assert.equal(explore.survivalView.needs.hygiene,100);
  assert.equal(network.hydration('player',620).drank,1);
  assert.equal(network.view().potable,0);
  click(panel,'Boire au lavabo');
  assert.equal(explore.survivalView.needs.water,58);
  assert.equal(network.hydration('player',620).drank,1);
  assert.equal(network.draw('cafe',()=>true),false);
 }finally{f.finish();}
});

for(const [chosen,outlet] of [['iris','cafe'],['nami','cafe'],['iris','bar'],['nami','bibliotheque'],['iris','cantine']])test(chosen+' physically walks to the '+outlet+' tap and drinks even if the player was outside',async()=>{
 const {createCityWater,createResidentWaterRounds}=await import('../public/city-water.js');
 const water=createCityWater({version:1,potable:3,raw:0,drinks:[]});
 const rounds=createResidentWaterRounds(water,{outletFor:()=>outlet});
 const roster=characters.filter(n=>n.id===chosen),sim=createLifeSimulation(roster,null,1000,{offlineCatchUp:false,startMinute:660,minutesPerSecond:.04,openAvenue:true});
 const iris=sim.get(chosen);let frame=0,now=0;
 Object.assign(iris,{x:0,z:PLACES[outlet].z-5,walking:false,route:[],busy:false,held:false,toilet:10,hunger:10,energy:75});
 sim.installResidentDirections((n,b,m)=>rounds.plan(n,{kind:'leisure',key:'free-afternoon',day:0},m,true));
 const f=setup({}, {cantinePreparedOnly:true,residents:sim.residents,getPresentationFrame:()=>frame,getPresentationDelta:()=>.18,
  getLifeClock:()=>({minute:sim.minute,speed:1,paused:false})});
 try{
  const ex=f.explore,already=()=>water.hydration(chosen,sim.minute).drank;
  let walked=false,witness=null,entered=false;
  for(let i=0;i<560&&!already();i++){
   frame++;sim.advance(.18);ex.visibleResidents();ex.tick(now+=.18,true);
   if(iris.walking)walked=true;
   const at=(id,key)=>{
    if(iris.plan?.key!==key)return false;
    const proof=ex.foodStationVisit(id,outlet,'water');
    if(proof&&!witness){assert.equal(already(),0);witness=proof;
     assert.equal(ex.current,null);entered=ex.enter(ex.catalog.venueBuilding[outlet],{type:'venue',venueId:outlet});}
    return !!proof;
   };
   rounds.advance(sim.minute,.18,{active:true,at});
  }
  assert.ok(walked&&witness&&entered,JSON.stringify({x:iris.x,z:iris.z,plan:iris.plan,locator:ex.residentLocator(iris.id,{sync:false,access:false})}));
  assert.equal(witness.stationId,outlet+':water');assert.equal(already(),1);
  assert.equal(water.view().potable,2);
  sim.advance(.18);assert.equal(iris.plan?.waterDuty,undefined);
 }finally{f.finish();}
});

test('home, workplaces and public fixtures can take turns on the same water reserve',async()=>{
 const {createCityWater}=await import('../public/city-water.js');
 const water=createCityWater({version:1,raw:0,potable:9,drinks:[]});
 const f=setup({survival:withNeeds({water:10,hygiene:20})},{networkTap:fn=>water.draw('lavabo',fn)});
 try{
  const {explore:ex,host}=f,panel=f.document.querySelector('#exploration');
  const use=key=>{
   const tap=ex.room.hotspots.find(p=>p.id===key&&p.networkTap);
   assert.ok(tap&&ex.canMove(tap.x,tap.z),key+': '+JSON.stringify(tap));
   Object.assign(host.player,tap);ex.openNeeds();
   const b=buttons(panel).find(b=>b.textContent.includes('Boire au lavabo'));
   assert.ok(b&&!b.disabled,key);b.onclick();panel.close();
  };
  const venues=[['bar','bar-water'],['bibliotheque','bibliotheque-water'],['cantine','cantine-basin'],['gare','gare-basin'],['sport','sport-basin'],['laverie','laverie-basin']];
  for(const [id,key] of venues){
   assert.ok(ex.enter(ex.catalog.venueBuilding[id],{type:'venue',venueId:id}),id);
   const tap=ex.room.hotspots.find(p=>p.id===key&&p.networkTap);
   assert.ok(tap&&ex.canMove(tap.x,tap.z),key);ex.exit();
  }
  f.invited.add('nova');assert.ok(ex.enter(ex.catalog.homeBuilding.nova,{type:'apartment',residentId:'nova'}));
  assert.ok(ex.room.hotspots.some(p=>p.id==='home-basin'&&p.networkTap));
  use('kitchen-water');assert.equal(water.view().potable,8);ex.exit();
  assert.ok(ex.enter(ex.catalog.venueBuilding.bar,{type:'venue',venueId:'bar'}));
  use('bar-water');assert.equal(water.view().potable,7);ex.exit();
  assert.ok(ex.enter(ex.catalog.venueBuilding.cantine,{type:'venue',venueId:'cantine'}));
  use('cantine-basin');assert.equal(water.view().potable,6);
 }finally{f.finish();}
});

for(const order of ['resident-first','coffee-first'])test('one treated unit is spent once when the Café machine and Iris compete: '+order,async()=>{
 const {createCityWater,createResidentWaterRounds}=await import('../public/city-water.js');
 const water=createCityWater({version:1,potable:1,raw:0,drinks:[]});
 const rounds=createResidentWaterRounds(water,{outletFor:()=> 'cafe'}),seed=withNeeds({water:14,food:20});
 seed.credits=10;
 const oscar=characters.find(c=>c.id==='oscar'),irisProfile=characters.find(c=>c.id==='iris');
 const sim=createLifeSimulation([oscar,irisProfile],null,1000,{offlineCatchUp:false,startMinute:668,minutesPerSecond:.04,openAvenue:true});
 const [employee,iris]=[sim.get('oscar'),sim.get('iris')];
 Object.assign(employee,{x:PLACES.cafe.x,z:PLACES.cafe.z,walking:false,busy:false,held:false,route:[],
  plan:{...employee.plan,key:'machine:oscar',kind:'work',place:'cafe',serviceInterior:true,outdoor:false}});
 Object.assign(iris,{x:0,z:PLACES.cafe.z-4.6,walking:false,route:[],busy:false,held:false,toilet:10,hunger:10,energy:75});
 sim.installResidentDirections((n,b,m)=>n.id==='oscar'?employee.plan:rounds.plan(n,{kind:'leisure',key:'free',day:0},m,true));
 const book=createVenueBudgets({venues:()=>[{id:'cafe',kind:'commerce',operatorId:'oscar',staff:[]}]});
 const city=createCityDirector({residents:[{...oscar,credits:0}],resolveVenue:()=>({ownerId:'oscar'})});
 city.installVenueBudgets(book);
 let frame=0,now=0,saves=0,notes=[];
 const f=setup({survival:seed},{cantinePreparedOnly:true,residents:sim.residents,getPresentationFrame:()=>frame,getPresentationDelta:()=>.18,
  getLifeClock:()=>({minute:sim.minute,speed:1,paused:false}),networkTap:job=>water.draw('lavabo',job)});
 try{
  const ex=f.explore,player=f.host.player,doc=f.document,balance=book.get('cafe').balance;
  const src=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
  const body=src.slice(src.indexOf('function cafeMachineWorker(){'),src.indexOf('function drawCafeMachine(){'));
  const coffee=new Function('explore','player','life','worldSession','document','cityWater','staffedFoodDesk','SURVIVAL_PRODUCTS','cityDirector','soundscape','saveLife','toast','$','cafeOrderBlocker','echoCafe','started','cafeDishes',
    'let cafeBeans=2,cafeBrew=null;'+body+';return {serveCafeCoffee,advanceCafeCoffee,cafeMachineWorker,readCafeMachine,get beans(){return cafeBeans}};')(
    ex,player,sim,{owned:true},doc,water,(_venue,id)=>id==='oscar'?id:null,SURVIVAL_PRODUCTS,city,{cue(){}},()=>saves++,s=>notes.push(s),()=>null,cafeOrderBlocker,createEchoCafeWatch(),true,(await import('../public/cafe-dishes.js')).createCafeDishes());
  f.host.serveCafeCoffee=coffee.serveCafeCoffee;
  assert.ok(ex.enter(ex.catalog.venueBuilding.cafe,{type:'venue',venueId:'cafe'}));
  Object.assign(player,ex.room.hotspots.find(h=>h.id==='food-register'));
  let arrival=null,walked=false;
  for(let i=0;i<640&&(!arrival||coffee.cafeMachineWorker()!=='oscar');i++){
   frame++;sim.advance(.18);ex.visibleResidents();ex.tick(now+=.18,true);
   if(iris.walking)walked=true;
   const proof=ex.foodStationVisit('iris','cafe','water');
   if(proof&&iris.plan?.waterDuty)arrival=proof;
  }
  assert.ok(walked&&arrival&&iris.plan.waterDuty&&coffee.cafeMachineWorker()==='oscar',JSON.stringify(ex.visibleResidents().map(a=>[a.id,a.activityStationId,a.motionPhase])));
  assert.equal(arrival.stationId,'cafe:water');
  ex.openShop();
  const btn=buttons(doc.querySelector('#exploration')).find(b=>b.attrs['aria-label']?.startsWith('Acheter · Café filtre'));
  assert.ok(btn&&!btn.disabled);btn.onclick();
  assert.equal(water.view().potable,1);assert.equal(ex.survivalView.inventory.cafe_aurora,0);
  const witness=(id,key,place)=>sim.get(id)?.plan?.key===key&&!!ex.foodStationVisit(id,place,'water');
  for(let i=0;i<5;i++)assert.equal(rounds.advance(sim.minute,.25,{active:true,at:witness}),false);
  coffee.advanceCafeCoffee(2.25);assert.equal(water.view().potable,1);
  const finishSip=()=>rounds.advance(sim.minute,.25,{active:true,at:witness});
  if(order==='resident-first'){assert.ok(finishSip());coffee.advanceCafeCoffee(.15);}
  else{coffee.advanceCafeCoffee(.15);assert.equal(finishSip(),false);}
  const won=order==='coffee-first';
  assert.equal(water.view().potable,0);
  assert.equal(ex.survivalView.inventory.cafe_aurora,won?1:0);
  assert.equal(ex.survivalView.credits,won?6:10);
  assert.equal(book.get('cafe').balance,balance+(won?4:0));
  assert.equal(coffee.beans,won?1:2);
  assert.equal(saves,won?1:0);
  assert.equal(water.hydration('iris',sim.minute).drank,won?0:1);
  assert.equal(water.bottle('iris').portions,0);
  if(!won)assert.match(notes.at(-1),/Rien n’a été débité/);
  doc.querySelector('#exploration').close();ex.exit();
  assert.ok(ex.enter(ex.catalog.venueBuilding.place,{type:'venue',venueId:'place'}));
  const fountain=ex.room.hotspots.find(h=>h.id==='refuge-water');
  Object.assign(player,{x:fountain.x,z:fountain.z+.4,yaw:0});
  const before=ex.survivalView.needs.water;
  ex.openNeeds();click(doc.querySelector('#exploration'),'Boire à l’abreuvoir');
  assert.equal(ex.survivalView.needs.water,before,'the same empty network also supplies the Refuge');
  click(doc.querySelector('#exploration'),'Demander l’accueil solidaire');
  assert.equal(ex.survivalView.needs.food,55,'the ration does not depend on the water network');
  assert.equal(ex.survivalView.needs.water,before);
  assert.equal(ex.survivalView.credits,won?6:10);
  assert.deepEqual(water.view(),{raw:0,potable:0});
 }finally{f.finish();}
});

test('a stocked Cantine offers the real refuge route when Cindy cannot afford the bowl',()=>{
 const seed=withNeeds({food:15});seed.credits=4;
 const menu={id:'banane:600:0',grower:'iris',source:'jardin',ready:1};
 let purchases=0;
 const f=setup({survival:seed},{cantinePreparedOnly:true,gardenMenu:()=>menu,purchaseGardenMeal:()=>{purchases++;return null;}});
 try{
  const {explore,host}=f;
  assert.ok(explore.enter(explore.catalog.venueBuilding.cantine,{type:'venue',venueId:'cantine'}));
  Object.assign(host.player,explore.room.hotspots.find(x=>x.id==='food-register'));
  explore.openShop();
  const panel=f.document.querySelector('#exploration');
  assert.match(panel.textContent,/1 bol prêt/);
  assert.match(panel.textContent,/Il te manque 2 cr/);
  const bowl=buttons(panel).find(b=>b.textContent.includes('Acheter · Bol du Jardin'));
  assert.ok(bowl?.disabled);bowl.onclick();assert.equal(purchases,0);
  click(panel,'Trouver le Refuge · repas de secours gratuit');
  assert.equal(explore.current.type,'elevator');
  f.setNow(5000);explore.tick(5,true);
  assert.equal(explore.current.venueId,'place');
  assert.equal(explore.survivalView.credits,4);
  assert.equal(explore.survivalView.needs.food,15,'the route does not feed Cindy remotely');
 }finally{f.finish();}
});

test('the public Cantine fountain can spend the last unit without charging or washing hands',()=>{
 const water=createCantineWater({version:1,raw:0,potable:1,drinks:[]});
 const seed=withNeeds({water:10,hygiene:20});seed.credits=0;
 const f=setup({survival:seed},{networkTap:fn=>water.draw('lavabo',fn),onFoodIntake:item=>water.recordDrink('player',620)});
 try{
  const {explore:ex,host}=f,panel=f.document.querySelector('#exploration');
  assert.ok(ex.enter(ex.catalog.venueBuilding.cantine,{type:'venue',venueId:'cantine'}));
  const tap=ex.room.hotspots.find(h=>h.id==='cantine-water');
  assert.ok(tap?.publicFountain&&ex.canMove(tap.x,tap.z));
  assert.ok(ex.room.fixtures.some(x=>x.kind==='drinking-fountain'));
  Object.assign(host.player,tap);
  ex.openNeeds();assert.ok(!buttons(panel).some(b=>b.textContent.includes('Se laver les mains')));
  click(panel,'Boire à l’abreuvoir');
  assert.equal(water.view().potable,0);assert.equal(water.hydration('player',620).drank,1);
  assert.equal(ex.survivalView.credits,0);assert.equal(ex.survivalView.needs.water,48);
  assert.equal(ex.survivalView.needs.hygiene,20);
  click(panel,'Boire à l’abreuvoir');assert.match(f.toasts.at(-1),/à sec/);
  assert.equal(ex.survivalView.needs.water,48);assert.equal(water.hydration('player',620).drank,1);
 }finally{f.finish();}
});

test('Cindy finishes a meal at the Cantine only when her ingredients and a real unit of water can settle together',()=>{
 const water=createCantineWater({version:1,raw:1,potable:0,drinks:[]});
 const seed=withNeeds({food:20});seed.inventory.pain=3;seed.inventory.repas=0;
 const f=setup({survival:seed},{cantinePreparedOnly:true,cookingWater:{available:()=>water.view().potable>0,draw:cb=>water.draw('cantine',cb)},
  getServiceState:venueId=>({venueId,venueOpen:true,deskOpen:true,staffPresentIds:['tao'],staffBusyIds:[],alwaysAvailable:[]})});
 try{
  const {explore:ex,host}=f,panel=f.document.querySelector('#exploration');
  Object.assign(f.sim.get('tao'),{x:PLACES.cantine.x,z:PLACES.cantine.z,held:false,busy:false,walking:false,route:[],
   plan:{kind:'work',place:'cantine',key:'cantine-cuisine:tao',serviceInterior:true,outdoor:false}});
  assert.ok(ex.enter(ex.catalog.venueBuilding.cantine,{type:'venue',venueId:'cantine'}));
  const at=ex.room.hotspots.find(x=>x.id==='repeatable-cook_meal');Object.assign(host.player,at);
  ex.openRepeatable('cook_meal');
  click(panel,'Repas de pain · 2 pains');click(panel,'Nettoyer puis préparer les ingrédients');
  assert.match(panel.textContent,/manque une unité d’eau potable/);
  const finish=()=>buttons(panel).find(b=>b.textContent.includes('Préparer et emporter le repas'));
  const stale=finish(),staged=ex.snapshot().survival;
  assert.ok(stale.disabled);stale.onclick();assert.deepEqual(ex.snapshot().survival,staged);
  assert.equal(staged.inventory.pain,3);assert.equal(staged.inventory.repas,0);
  water.advance(620,true);water.advance(621,true);
  click(panel,'Vérifier l’eau potable');
  assert.equal(finish().disabled,false);
  const cooking=finish();cooking.onclick();cooking.onclick();stale.onclick();
  const done=ex.snapshot().survival;
  assert.equal(done.inventory.pain,1);assert.equal(done.inventory.repas,1);
  assert.equal(done.repeatableProgress.cook_meal.completedCount,1);
  assert.equal(water.view().potable,0);
  assert.equal(water.hydration('player',620).drank,0,'cooking is not drinking');
 }finally{f.finish();}
});

test('a real prepared Cantine experiment shows its cook and the same sale price on the menu',()=>{
 const f=setup({}, {cantinePreparedOnly:true,gardenMenu:()=>({id:'fruit-toit:600:1',grower:'player',source:'toit',ready:1,recipe:{name:'Bol de céréales et fruit mijoté',by:'tao'}})});
 try{
  const {explore:ex}=f;
  assert.ok(ex.enter(ex.catalog.venueBuilding.cantine,{type:'venue',venueId:'cantine'}));ex.openShop();
  const panel=f.document.querySelector('#exploration');
  assert.match(panel.textContent,/Essai proposé par Tao : Bol de céréales et fruit mijoté/);
  assert.ok(buttons(panel).some(b=>b.textContent.includes('Acheter · Bol de céréales et fruit mijoté · 6 cr.')));
 }finally{f.finish();}
});

test('Kian walks to the Fabrique build bench and the separate inspection position',()=>{
 const worker=characters.find(n=>n.id==='kian');
 for(const task of ['cargo-build','cargo-test']){
  const sim=createLifeSimulation([worker],null,1000,{offlineCatchUp:false,startMinute:660});
  const n=sim.get('kian');let frame=0;
  Object.assign(n,{x:PLACES.fabrique.x,z:PLACES.fabrique.z,walking:false,route:[],held:false,busy:false,
   plan:{kind:'work',place:'fabrique',key:task,foodDuty:task,serviceInterior:true,outdoor:false}});
  const f=setup({}, {cantinePreparedOnly:true,residents:sim.residents,getPresentationFrame:()=>frame,getPresentationDelta:()=>.18});
  try{
   let proof;
   for(let i=0;i<360&&!proof;i++){frame++;f.explore.visibleResidents();proof=f.explore.foodStationVisit(n.id,'fabrique',task);}
   assert.ok(proof,'physical station for '+task);
   assert.equal(proof.x,task==='cargo-build'?5.15:6.4);
  }finally{f.finish();}
 }
});

test('the paid Gare shipment waits overnight, then Miko really collects and brings one crate to the morning clerk',async()=>{
 const {buildServiceCatalog,cityVenueOpenAt}=await import('../services.mjs');
 const service=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const openAt=(place,m)=>cityVenueOpenAt(service,place,m);
 const course=characters.filter(n=>['alba','tao','miko'].includes(n.id)),known=id=>course.some(n=>n.id===id);
 const budget=createVenueBudgets({venues:()=>[{id:'cantine',kind:'commerce',operatorId:'alba'}]});
 const opening=budget.get('cantine').balance,receipts=[],physical=[];
 let restored;
 assert.equal(openAt('gare',990),false);
 for(const phase of [{start:980,until:1030,night:true},{start:1970,until:2110,night:false}]){
  const world=createLifeSimulation(course,null,1000,{startMinute:phase.start,minutesPerSecond:1,openAvenue:true,offlineCatchUp:false});
  const city=createCityDirector({residents:world.residents,separateCantineStock:true});
  let frame=0;
  const f=setup({}, {cantinePreparedOnly:true,residents:world.residents,getPresentationFrame:()=>frame,getPresentationDelta:()=>.18,
   getLifeClock:()=>({minute:world.minute,speed:1,paused:world.paused})});
  try{
   const ex=f.explore;
   const locate=n=>{const r=ex.residentLocator(n.id,{sync:false,access:false});return r.kind==='room'?r.loc:null;};
   const supply=createCitySupply({residents:world.residents,saved:restored,capacityStatus:city.capacityStatus,
    paySupply:(id,m,cost)=>budget.spend({place:'cantine',manager:id,kind:'supplies',amount:cost,minute:m}),
    deliverSupply:city.deliverSupply,
    onAction:e=>{if(e.type==='shop_supply')receipts.push(e);},
    cantineCourier:{
     available:(id,m,d)=>cantinePickupWindow(lifePlan(id,m),d,m,openAt),
     at:(id,task,from)=>{
      const place=task==='collect'?from:'cantine',n=world.get(id),proof=ex.foodStationVisit(id,place,task);
      if(!proof||n.walking||n.route?.length||locate(n)?.venueId!==place)return false;
      physical.push({task,stationId:proof.stationId,minute:Math.floor(world.minute)});return true;
     },
     moved:id=>{const r=ex.residentLocator(id,{sync:false,access:false});return r.kind==='street'&&r.walking;},
     receiver:(id,m,carrier)=>id!==carrier&&openAt('cantine',m)&&ex.confirmedWorkPresence(id,'cantine'),
    }});
   world.installFoodWorkApproach(ex.workApproach);
   world.installResidentDirections((n,b,m)=>{
    const d=supply.duty(n.id);
    return d&&cantineDutyAllowed(b,d,{cargo:supply.cantineCargo(n.id),venueOpen:openAt(d.place,m)})
     ?{...b,kind:'work',place:d.place,outdoor:false,serviceInterior:true,foodDuty:d.task,key:'food:'+d.task+':'+d.id}:null;
   });
   let retainedMiko=false, sawStreet=false;
   for(let i=0;world.minute<phase.until&&i<1600&&city.capacityStatus().cantineFood===0;i++){
    const before=world.minute;world.advance(.20);frame++;
    ex.visibleResidents();supply.advance({minute:world.minute,elapsed:world.minute-before,locate});
    if(supply.cantineCargo('miko')){
     retainedMiko=true;
     const r=ex.residentLocator('miko',{sync:false,access:false});
     sawStreet||=r.kind==='street'&&r.walking===true;
    }
   }
   if(phase.night){
    assert.equal(supply.transport()?.status,'waiting');
    assert.equal(supply.duty('miko'),null);assert.equal(city.capacityStatus().cantineFood,0);
    assert.equal(budget.get('cantine').balance,opening-9);
    assert.equal(physical.length,0);assert.equal(receipts.length,0);
    restored=supply.snapshot();assert.ok(restored.orders[0].remaining===0);
   }else{
    assert.equal(city.capacityStatus().cantineFood,16,JSON.stringify({m:world.minute,remaining:supply.report('alba').pending,physical,receipt:receipts}));
    assert.ok(retainedMiko&&sawStreet);
    assert.deepEqual(physical.map(p=>p.task),['collect','deliver']);
    assert.ok(physical[0].stationId.startsWith('gare:')&&physical[1].stationId.startsWith('cantine:'));
    assert.equal(receipts.length,1);assert.equal(receipts[0].actor,'tao');assert.equal(budget.get('cantine').balance,opening-9);
    console.info('Gare → Cantine',JSON.stringify({physical,received:receipts[0].minute,clerk:receipts[0].actor,stock:city.capacityStatus().cantineFood}));
   }
  }finally{f.finish();}
 }
});

for(const cooking of [false,true])test(cooking?
 'a regional fruit becomes one paid meal only after water, cereals and the actual evening cooking station':
 'Val-des-Serres receipt supplies an actual grocery-to-Cantine handoff without multiplying the purchases',async()=>{
 const {createPlayerShopOrders,validatePlayerShopOrders}=await import('../public/player-shop-orders.js');
 const {buildServiceCatalog,cityVenueOpenAt}=await import('../services.mjs');
 const {pickKitchenCourier}=await import('../public/city-food-chain.js');
 const {cantineCookingActor,resolveVisibleResidentActivity}=await import('../public/visible-resident-activity.js');
 const service=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const open=(v,m)=>cityVenueOpenAt(service,v,m);
 const cast=characters.filter(n=>['finn','aisha','hana','alba','tao'].includes(n.id)),known=id=>cast.some(n=>n.id===id);
 const world=createLifeSimulation(cast,null,1000,{startMinute:968,minutesPerSecond:1,openAvenue:true,offlineCatchUp:false});
 let frame=0;const f=setup({}, {cantinePreparedOnly:true,residents:world.residents,getPresentationFrame:()=>frame,getPresentationDelta:()=>.18,
  getLifeClock:()=>({minute:world.minute,speed:1,paused:world.paused})});
 try{
  const ex=f.explore,charges=[],journey=[],actions=[];let shop,regional,proofLost=false;
  const water=createCantineWater({version:1,raw:1,potable:0,drinks:[]});
  let cereal=cooking?1:0;
  const budgets=createVenueBudgets({venues:()=>[{id:'epicerie',kind:'commerce',operatorId:'finn',staff:[{npcId:'aisha'}]},{id:'cantine',kind:'commerce',operatorId:'alba'}],administrator:'echo'});
  const city=createCityDirector({residents:world.residents,resolveVenue:id=>({ownerId:id==='epicerie'?'finn':'alba'}),venueOpenAt:open,
   retailTerminalOpen:(v,m)=>open(v,m)&&ex.residentLocations().alba?.venueId===v});
  city.installVenueBudgets(budgets);
  const sat=id=>world.get(id);
  const staff=(id,v,m)=>open(v,m)&&sat(id)?.plan?.kind==='work'&&sat(id).plan.place===v&&!sat(id).plan.foodDuty&&!sat(id).walking&&!sat(id).route?.length&&ex.confirmedWorkPresence(id,v);
  const staffList=v=>v==='epicerie'?['finn','aisha']:['alba','tao'];
  const cashier=(v,m)=>staffList(v).find(id=>staff(id,v,m))??null;
  const shopOptions={known,isClerkAtCounter:(v,id,m)=>staff(id,v,m),payRegional:r=>{
   const ok=city.payRegionalBananas('finn',r.minute,r.total);if(ok)charges.push(['epicerie',r.total]);return ok;
  }};
  shop=createPlayerShopOrders(shopOptions);
  const chain=createCityFoodChain({known,harvests:()=>[],findClerk:()=>cashier('cantine',world.minute),onEvent:e=>actions.push(e),
   ...(cooking?{terminalOpen:m=>open('cantine',m)&&ex.residentLocations().alba?.venueId==='cantine'}:{}),
   operations:{
    pickCourier:(m,cook,source,assigned)=>open('cantine',m)&&open(source,m)?pickKitchenCourier({assigned,relays:['hana'],eligible:id=>id!==cook&&['errand','leisure'].includes(lifePlan(id,m).kind),busy:()=>false}):null,
    market:m=>!actions.some(e=>e.kind==='receive')&&cashier('epicerie',m)?shop.kitchenOffer():null,
    takeMarket:(offer,id,m)=>{
     const clerk=cashier('epicerie',m);
     return clerk?shop.takeKitchen(offer.id,()=>{const ok=city.settleCantineIngredient({buyer:id,clerk,minute:m,price:offer.price});if(ok)charges.push(['cantine',offer.price]);return ok;},{clerk,minute:m}):null;
    },
    at:(id,task,source)=>{
     const p=ex.foodStationVisit(id,task==='collect'?source:'cantine',task);
     if(p&&!journey.some(x=>x.task===task))journey.push({task,station:p.stationId,minute:Math.floor(world.minute)});
     return !!p;
    },
    moved:id=>{const r=ex.residentLocator(id,{sync:false,access:false});return r.kind==='street'&&r.walking;},
    pickCook:m=>cooking&&open('cantine',m)&&lifePlan('alba',m).place==='cantine'?'alba':null,
    pickStocker:(_m,id)=>id,
    canLeaveCounter:()=>false,
    hasStaple:()=>cereal>0,takeStaple:()=>cereal>0&&(cereal--)>0,
    hasWater:()=>water.view().potable>0,withWater:fn=>water.draw('cantine',fn)
   }});
  world.installFoodWorkApproach(ex.workApproach);
  world.installResidentDirections((n,b)=>{
   const d=chain.duty(n.id);
   return d?{...b,foodDuty:d.task,kind:'work',place:d.place,outdoor:false,serviceInterior:true,key:'fruit:'+d.task+':'+d.id}:null;
  });
  for(let i=0;i<1150&&!actions.some(e=>e.kind==='receive');i++){
   world.advance(.20);frame++;ex.visibleResidents();const m=Math.floor(world.minute),clerk=cashier('epicerie',m);
   if(clerk)shop.requestKitchenStock(clerk,m);
   shop.advance({minute:m,active:true,getClerks:staffList});
   if(!regional&&shop.circuit().delivered){
    regional=shop.kitchenOffer();
    assert.ok(regional);
    const save=shop.snapshot();assert.ok(validatePlayerShopOrders(save,known));shop=createPlayerShopOrders({...shopOptions,saved:save});
    proofLost=JSON.stringify(shop.kitchenOffer())!==JSON.stringify(regional);
   }
   chain.advance({minute:world.minute});
  }
  assert.ok(regional&&!proofLost);
  assert.match(regional.id,/^banane-region:/);
  const received=actions.find(e=>e.kind==='receive');
  assert.ok(received,JSON.stringify({journey,actions,transport:chain.transport(),minute:world.minute}));
  assert.equal(received.receivedBy,'alba');assert.equal(received.id,regional.id);
  assert.deepEqual(journey.map(({station})=>station.split(':')[0]),['epicerie','cantine']);
  assert.equal(chain.menu(world.minute).ready,0,'un fruit reçu n’est pas un repas cuisiné');
  assert.equal(shop.catalogue('epicerie','banane')[0].stock,4);
  assert.deepEqual(charges,[['epicerie',8],['cantine',3]]);
  if(!cooking)return;
  const product=SURVIVAL_PRODUCTS.find(p=>p.id==='repas_marche');
  const wallet=createSurvival({...createSurvivalState(),credits:12,needs:{...createSurvivalState().needs,food:10}});
  const sale=()=>chain.purchase({id:regional.id,minute:world.minute,clerkId:'echo',
   settle:()=>wallet.buyRetailItem(product.id,1,product.price,
    ()=>city.settleRetailSale({venue:'cantine',clerk:'echo',minute:world.minute,quantity:1,total:product.price,name:product.name}))});
  const tick=()=>{world.advance(.20);frame++;ex.visibleResidents();chain.advance({minute:world.minute});};
  for(let i=0;i<45;i++)tick();
  assert.equal(chain.menu(world.minute).shortage,'water');
  assert.equal(sale(),null);assert.equal(wallet.view.credits,12);assert.equal(cereal,1);
  const m=Math.floor(world.minute);water.advance(m-1,true);water.advance(m,true);
  const panel=f.document.querySelector('#exploration');
  f.host.gardenMenu=()=>chain.menu(world.minute);
  assert.ok(ex.enter(ex.catalog.venueBuilding.cantine,{type:'venue',venueId:'cantine'}));
  let queued=false,working=false,awaiting=false;
  for(let i=0;i<430&&!chain.menu(world.minute).ready;i++){
   tick();const menu=chain.menu(world.minute),p=menu.cooking;
   if(!awaiting&&menu.awaitingDeposit){awaiting=true;assert.equal(sale(),null);assert.equal(wallet.view.credits,12);}
   if(!queued&&p?.actor==='alba'&&!p.atPlate){
    ex.openShop();assert.match(panel.textContent,/Alba n’est pas au poste de cuisson/);panel.close();queued=true;
   }
   if(!working&&p?.actor==='alba'&&p.atPlate&&p.remaining<8){
    ex.openShop();assert.match(panel.textContent,/Alba prépare le bol à la plaque · [1-7] min/);
    const a=ex.visibleResidents().find(n=>n.id==='alba');
    const ctx={indoors:true,venueId:'cantine',stations:ex.room.activityStations,cooking:p};
    assert.ok(cantineCookingActor(a,ctx));
    assert.equal(resolveVisibleResidentActivity(a,ctx)?.pose,'cantine-stir');
    assert.equal(cantineCookingActor(a,{...ctx,cooking:null}),false);
    panel.close();working=true;
   }
  }
  assert.ok(awaiting,'a completed bowl is not offered during the real walk to the terminal');
  assert.ok(journey.some(j=>j.task==='stock-bowl'));
  assert.ok(queued&&working,'show waiting and real progress separately at the actual plate');
  const done=actions.find(e=>e.kind==='prepare');
  assert.ok(done?.preparedBy==='alba');
  assert.equal(cereal,0);assert.equal(water.view().potable,0);assert.equal(chain.menu(world.minute).ready,1);
  assert.ok(journey.some(j=>j.task==='cook'&&j.station.startsWith('cantine:')));
  const till=ex.room.hotspots.find(h=>h.id==='food-register');
  Object.assign(f.host.player,{x:till.x,z:till.z+.82,yaw:0,pitch:0});
  assert.ok(ex.canMove(f.host.player.x,f.host.player.z));
  const {cantineMealId}=await import('../public/city-food-chain.js');
  const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
  const implementation=source.slice(source.indexOf('function purchaseGardenMeal('),source.indexOf('function atRetailCounter('));
  const live=Object.create(ex);Object.defineProperty(live,'buyRetailItem',{value:wallet.buyRetailItem});
  let cues=0,saves=0;
  const purchase=new Function('explore','life','document','worldSession','player','cantineMealId','SURVIVAL_PRODUCTS','foodChain','cityDirector','soundscape','saveLife',implementation+';return purchaseGardenMeal;')(
   live,world,f.document,{owned:true},f.host.player,cantineMealId,SURVIVAL_PRODUCTS,chain,city,{cue(){cues++;}},()=>saves++);
  const handoff=purchase(regional.id,'alba');
  assert.ok(handoff);assert.equal(purchase(regional.id,'alba'),null);assert.equal(wallet.view.credits,6);
  assert.equal(cues,1);assert.equal(saves,1);
  assert.equal(handoff.clerkId,'echo');
  assert.equal(wallet.inventoryCount(product.id),1);
  const meal=applySurvivalAction(wallet.snapshot(),{type:'consume',itemId:product.id});
  assert.ok(meal.ok);assert.equal(meal.state.inventory[product.id],0);assert.equal(meal.state.needs.food,70);
  console.info('Plaque → bol',JSON.stringify({received:received.minute,cooked:done.minute,served:actions.find(e=>e.kind==='serve')?.minute,journey,credits:wallet.view.credits,meal:meal.state.needs.food}));
 }finally{f.finish();}
});

test('when two real portions are ready the Cantine lets Cindy choose the second lot directly',()=>{
 const base={left:0,moved:true,carrier:'miko',grower:'iris',dispatchedAt:601,receivedAt:603,receivedBy:'alba',preparedAt:612,preparedBy:'tao',servedAt:null,buyerId:null,clerkId:null};
 const garden={...base,id:'banane:600:0'}, market={...base,id:'banane-region:580:600:1'};
 const known=id=>['miko','iris','alba','tao','player'].includes(id);
 const chain=createCityFoodChain({saved:{version:3,lots:[garden,market]},known,findClerk:()=> 'alba'});
 const seed=withNeeds({food:20});seed.credits=14;
 const wallet=createSurvival(seed);
 const sale=(id)=>chain.purchase({id,minute:620,clerkId:'alba',settle:()=>wallet.buyRetailItem(id===market.id?'repas_marche':'repas_jardin',1,6,()=>true)});
 const f=setup({survival:seed},{cantinePreparedOnly:true,gardenMenu:()=>chain.menu(620),purchaseGardenMeal:sale,getServiceState:venueId=>({venueId,venueOpen:true,deskOpen:true,staffPresentIds:['alba'],staffBusyIds:[],alwaysAvailable:[]})});
 try{
  const ex=f.explore, panel=f.document.querySelector('#exploration');
  assert.ok(ex.enter(ex.catalog.venueBuilding.cantine,{type:'venue',venueId:'cantine'}));
  Object.assign(f.host.player,ex.room.hotspots.find(x=>x.id==='food-register'));
  ex.openShop();assert.match(panel.textContent,/2 bols prêts/);
  assert.ok(buttons(panel).some(b=>b.textContent.includes('Acheter · Bol du Jardin')&&!b.disabled));
  assert.ok(buttons(panel).some(b=>b.textContent.includes('Acheter · Bol du marché')&&!b.disabled));
  click(panel,'Acheter · Bol du marché · 6 cr.');
  assert.equal(wallet.view.credits,8);assert.equal(wallet.inventoryCount('repas_marche'),1);
  assert.deepEqual(chain.menu(620).portions.map(p=>p.id),[garden.id]);
  assert.match(panel.textContent,/1 bol prêt/);
  assert.ok(!buttons(panel).some(b=>b.textContent.includes('Acheter · Bol du marché')));
 }finally{f.finish();}
});

test('Cantine menu distinguishes the kitchen cereal stock from the shared potable reserve',()=>{
 const pantry={staple:2,potable:0};
 const f=setup({}, {cantinePreparedOnly:true,gardenMenu:()=>({id:null,ready:0,shortage:pantry.potable?null:'water',preparing:true,pantry:{...pantry}})});
 try{
  const ex=f.explore,panel=f.document.querySelector('#exploration');
  assert.ok(ex.enter(ex.catalog.venueBuilding.cantine,{type:'venue',venueId:'cantine'}));
  Object.assign(f.host.player,ex.room.hotspots.find(x=>x.id==='food-register'));
  ex.openShop();assert.match(panel.textContent,/Réserve de céréales de la Cantine : 2 portions · Eau potable du réseau : 0 portions/);
  assert.match(panel.textContent,/L’eau potable manque/);
  pantry.potable=1;ex.openShop();
  assert.match(panel.textContent,/Eau potable du réseau : 1 portion\./);
  assert.match(panel.textContent,/Aucun bol ne sort avant la préparation/);
  assert.doesNotMatch(panel.textContent,/Acheter · Bol/);
 }finally{f.finish();}
});

test('a ready Cantine meal stays available when the next meal is blocked by water',()=>{
 const menu={id:'banane:600:0',grower:'iris',source:'jardin',ready:1,preparing:true,shortage:'water',pantry:{staple:2,potable:0}};
 const seed=withNeeds({food:20});seed.credits=14;
 const f=setup({survival:seed},{cantinePreparedOnly:true,gardenMenu:()=>menu,
  getServiceState:venueId=>({venueId,venueOpen:true,deskOpen:true,staffPresentIds:['alba'],staffBusyIds:[],alwaysAvailable:[]})});
 try{
  const ex=f.explore,panel=f.document.querySelector('#exploration');
  assert.ok(ex.enter(ex.catalog.venueBuilding.cantine,{type:'venue',venueId:'cantine'}));
  Object.assign(f.host.player,ex.room.hotspots.find(x=>x.id==='food-register'));
  ex.openShop();
  assert.match(panel.textContent,/1 bol prêt/);
  assert.match(panel.textContent,/Prochain bol · L’eau potable manque/);
  const bowl=buttons(panel).find(b=>b.textContent.includes('Acheter · Bol du Jardin'));
  assert.ok(bowl&&!bowl.disabled);
  menu.shortage=null;menu.pantry.potable=1;ex.openShop();
  assert.doesNotMatch(panel.textContent,/Prochain bol · L’eau potable manque/);
  assert.match(panel.textContent,/1 bol prêt/);
 }finally{f.finish();}
});

test('the grocery ignores an old buy button after the first receipt, and the actual purchase remains usable in inventory',()=>{
 const seed=withNeeds({food:35});seed.credits=30;
 const f=setup({survival:seed});
 try{
  const {explore}=f,panel=f.document.querySelector('#exploration');
  assert.ok(explore.enter(explore.catalog.venueBuilding.epicerie,{type:'venue',venueId:'epicerie'}));
  explore.openShop();
  const price=2,initial=explore.survivalView.inventory.pain;
  const first=buttons(panel).find(b=>b.textContent.startsWith('Acheter · Pain aux céréales'));
  assert.ok(first&&!first.disabled);
  first.onclick();
  assert.match(panel.textContent,/Pain aux céréales ajouté à ton inventaire/);
  assert.equal(explore.survivalView.credits,30-price);
  assert.equal(explore.survivalView.inventory.pain,initial+1);
  const saves=f.saves;first.onclick();
  assert.equal(explore.survivalView.credits,30-price,'an already replaced receipt must not pay again');
  assert.equal(explore.survivalView.inventory.pain,initial+1);
  assert.equal(f.saves,saves);
  click(panel,'Voir dans mon inventaire');
  click(panel,'Manger · Pain aux céréales');
  assert.equal(explore.survivalView.inventory.pain,initial);
  explore.openShop();
  click(panel,'Acheter · Pain aux céréales');
  assert.equal(explore.survivalView.credits,30-price*2,'a new deliberate purchase still works');
 }finally{f.finish();}
});

test('the Cantine terminal offers deposited bowls without a free cashier and does not sell a cooked bowl before deposit',()=>{
 const seed=withNeeds({food:30});seed.credits=14;
 const lot={id:'banane:600:0',grower:'iris',source:'jardin',mealId:'repas_jardin'};
 let deposited=false,open=true,charges=0;
 const f=setup({survival:seed},{cantinePreparedOnly:true,cantineTerminalOpen:()=>open,
  getServiceState:venueId=>({venueId,venueOpen:open,deskOpen:false,staffPresentIds:[],staffBusyIds:['tao'],alwaysAvailable:[]}),
  gardenMenu:()=>deposited?{...lot,ready:1,portions:[lot]}:{id:null,ready:0,awaitingDeposit:true,portions:[]},
  purchaseGardenMeal:(id,seller)=>{
   if(!deposited||!open||id!==lot.id||seller!=='echo')return null;
   if(!f.explore.buyRetailItem(lot.mealId,1,6,()=>{charges++;return true;}))return null;
   deposited=false;return lot;
  }});
 try{
  const ex=f.explore,panel=f.document.querySelector('#exploration');
  assert.ok(ex.enter(ex.catalog.venueBuilding.cantine,{type:'venue',venueId:'cantine'}));
  const till=ex.room.hotspots.find(h=>h.id==='food-register');
  assert.match(till.label,/Écho/);
  const station=ex.room.activityStations.find(s=>s.kinds.includes('food-stock-bowl'));
  assert.ok(station&&ex.canMove(station.x,station.z));
  Object.assign(f.host.player,till);ex.openShop();
  const bowl=()=>buttons(panel).find(b=>b.textContent.includes('Acheter · Bol du Jardin'));
  assert.match(panel.textContent,/Cuisson terminée.*dépose au terminal/);
  assert.equal(bowl(),undefined);
  deposited=true;open=false;ex.openShop();assert.equal(bowl()?.disabled,true);
  open=true;ex.openShop();const stale=bowl();assert.equal(stale?.disabled,false);
  stale.onclick();stale.onclick();
  assert.equal(ex.survivalView.credits,8);assert.equal(ex.survivalView.inventory.repas_jardin,1);
  assert.equal(charges,1);
 }finally{f.finish();}
});

test('an interrupted public cabin closes after the doorway clears and can serve the next resident',()=>{
 const place='bar',sim=createLifeSimulation(characters,null,1000,{autonomousLife:true,offlineCatchUp:false,startMinute:1010,minutesPerSecond:1/60});
 const n=sim.get('iris'),m=sim.get('oscar');
 const visits=(who,level)=>Object.assign(who,{plan:{...who.plan,place,kind:'leisure',key:'test:reopen-wc:'+who.id,serviceInterior:true},route:[],walking:false,toilet:level});
 visits(n,96);visits(m,95);
 let frame=0,open=true;const receipts=[];
 const f=setup({}, {residents:sim.residents,getPresentationFrame:()=>frame,getPresentationDelta:()=>.08,
  isPublicWcOpen:id=>id===place&&open,confirmResidentWc:id=>{const ok=sim.confirmPublicToilet(id);if(ok)receipts.push(id);return ok;},
  getLifeClock:()=>({minute:sim.minute,speed:1,paused:sim.paused})});
 try{
  const ex=f.explore;assert.ok(ex.enter(ex.catalog.venueBuilding[place],{type:'venue',venueId:place}));
  const step=()=>{frame++;const list=ex.visibleResidents();return {list,door:ex.privacyCabinFrame(list,.08).door};};
  const until=(pred,max=450)=>{for(let i=0;i<max;i++){const state=step();if(pred(state))return state;}assert.fail('expected state after physical frames');};
  until(({list})=>[n,m].every(who=>list.some(a=>a.id===who.id&&!a.walking&&a.motionPhase==='active')));
  sim.installPublicToilet({request:ex.requestResidentWc,active:ex.residentWcActive,proof:ex.proofResidentWc});
  assert.ok(sim.replanResident(n.id));assert.ok(ex.residentWcActive(n.id));
  const occupying=until(({list})=>{const a=list.find(x=>x.id===n.id);const p=a&&ex.presentResidentWc(a);return p?.wcSit>0&&p.wcSit<1;});
  assert.equal(occupying.door.opaque,true);assert.equal(ex.requestResidentWc(m),false);
  open=false;
  for(let i=0;i<8;i++){const s=step();if(s.list.some(a=>a.id===n.id&&s.door.inRoom(a)))assert.equal(s.door.opaque,true);}
  assert.equal(n.toilet,96);assert.equal(m.toilet,95);assert.deepEqual(receipts,[]);
  until(({door})=>!ex.residentWcActive(n.id)&&!door.opaque);
  assert.equal(ex.requestResidentWc(m),false,'closed room does not grant a new use');
  open=true;
  {let s;for(let j=0;j<30;j++)s=step();assert.equal(s.door.opening,false,"the empty doorway must eventually finish closing");}
  assert.ok(sim.replanResident(m.id));assert.ok(ex.residentWcActive(m.id));
  until(({door})=>receipts.length===1&&!ex.residentWcActive(m.id)&&!door.opaque);
  assert.deepEqual(receipts,[m.id]);assert.equal(m.toilet,60);assert.equal(n.toilet,96);
  assert.equal(sim.confirmPublicToilet(m.id),false);
 }finally{f.finish();}
});
