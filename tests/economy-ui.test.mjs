import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createSurvivalState,advanceSurvival,applySurvivalAction,getSurvivalServices,getSurvivalView,getShopProducts,createSurvival,SURVIVAL_PRODUCTS} from '../public/survival.js';
import {characters} from '../characters.mjs';
import {PLACES,LIFE_PROFILES,createLifeSimulation} from '../simulation.mjs';
import {buildServiceCatalog,getVenueServiceStatus} from '../services.mjs';
import {RELATIONSHIP_VENUES} from '../relationships.mjs';
import {RECOVERY_POINTS,RECOVERY_ITEMS} from '../public/survival.js';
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
function domFixture(){const body=new NodeStub('body'),map=new Map();for(const [selector,tag]of [['#hud','section'],['.objective','aside'],['.district','div'],['#mapCanvas','canvas'],['#help','dialog'],['#coords','small'],['#map','dialog']]){const n=new NodeStub(tag);body.append(n);map.set(selector,n);}return {body,hidden:false,createElement:tag=>new NodeStub(tag),querySelector(sel){if(map.has(sel))return map.get(sel);return this.querySelectorAll(sel)[0]||null;},querySelectorAll(sel){const nodes=descendants(body);if(sel==='dialog[open]')return nodes.filter(n=>n.tagName==='DIALOG'&&n.open);if(sel.startsWith('#'))return nodes.filter(n=>n.id===sel.slice(1));return [];}};}
async function loadExploration(){let source=await readFile(new URL('../public/exploration.js',import.meta.url),'utf8');const names={'city-directory':'public/city-directory.js','resident-availability':'public/resident-availability.js','scene-focus':'public/scene-focus.js','interiors':'interiors.mjs','campaign':'campaign.mjs','models':'public/models.js','activities':'public/activities.js','relationships':'relationships.mjs','survival':'public/survival.js','interior-motion':'public/interior-motion.js','street-spaces':'public/street-spaces.js','player-held-object':'public/player-held-object.js','player-luggage':'public/player-luggage.js','player-seating':'public/player-seating.js','street-transitions':'public/street-transitions.js',experiences:'experiences.mjs','narrative-world':'narrative-world.mjs','world-consequences':'world-consequences.mjs','player-dossier':'public/player-dossier.js'};for(const [name,path]of Object.entries(names))source=source.replaceAll("'/"+name+".js'",JSON.stringify(new URL('../'+path,import.meta.url).href));return (await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).createExploration;}
const createExploration=await loadExploration();
function setup(saved={}){
 const originalDocument=globalThis.document,originalPerformance=globalThis.performance;globalThis.document=domFixture();let now=0;Object.defineProperty(globalThis,'performance',{value:{now:()=>now},configurable:true});
 const buildings=[];for(const side of [-1,1])for(let z=22;z>-110;z-=18){if(z===-32)continue;for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});}buildings.push({x:0,z:-115,w:16,d:13,h:64});
 const sim=createLifeSimulation(characters,null,1000),invited=new Set(),privateVenues=new Set(),toasts=[];let saves=0;
 const host={buildings,residents:sim.residents,places:PLACES,player:{x:0,z:20,yaw:0,pitch:0},toast:s=>toasts.push(s),save:()=>saves++,closeChat(){},clearInput(){},getRelationship:id=>({apartmentInvited:invited.has(id)}),canVisitVenue:id=>privateVenues.has(id),buildGeometry:draw=>{draw({box(){},sphere(){},cylinder(){}});return [];},setGeometry(){},getLifeClock:()=>({minute:sim.minute,speed:sim.speed,paused:sim.paused}),getPresentationDelta:()=>.05,advanceLifeMinutes:n=>{const before=sim.minute;sim.minute+=n;return sim.minute-before;}};
 const statuses=new Map();
 host.getServiceState=venueId=>statuses.get(venueId)||closedService(venueId);
 const explore=createExploration(host,saved);
 const putStaff=(id,venueId,{busy=false,walking=false}={})=>{const n=sim.residents.find(n=>n.id===id);n.held=false;delete n.heldInterior;n.plan={kind:'work',place:venueId,key:'service-ui-'+venueId};n.route=[];n.walking=walking;return n;};
 const setService=(venueId,options={})=>{const value={...closedService(venueId),...options};statuses.set(venueId,value);return value;};
 return {explore,host,sim,invited,privateVenues,toasts,statuses,putStaff,setService,get saves(){return saves;},setNow:n=>now=n,document:globalThis.document,finish(){globalThis.document=originalDocument;Object.defineProperty(globalThis,'performance',{value:originalPerformance,configurable:true});}};
}
function buttons(root){return descendants(root).filter(n=>n.tagName==='BUTTON');}
function click(root,label){const b=buttons(root).find(n=>n.textContent.includes(label));assert.ok(b,'button '+label);assert.ok(!b.disabled,'enabled '+label);b.onclick();}



test('street pickup uses proximity, changes inventory once, survives restore and can be returned with closed staff desk',()=>{
 const f=setup();try{const point=RECOVERY_POINTS.find(p=>p.itemId==='canette');Object.assign(f.host.player,{x:point.x,z:point.z});f.explore.tick(1,true);f.explore.interact();let save=f.explore.snapshot();assert.equal(save.survival.inventory.canette,point.quantity);assert.equal(save.survival.credits,0);assert.equal(save.survival.elapsedMinutes,3);assert.equal(f.sim.minute,1103);assert.equal(panel(f).open,false);f.explore.tick(2,true);f.explore.interact();assert.equal(f.explore.snapshot().survival.inventory.canette,point.quantity);
 enter(f,'consigne');f.explore.openNeeds();assert.match(panel(f).textContent,/24 h/);click(panel(f),'Rendre à la consigne · Canette');assert.equal(f.explore.snapshot().survival.credits,1);assert.equal(f.explore.snapshot().survival.inventory.canette,point.quantity-1);
 const old=f.explore.snapshot().survival;const migrated=createSurvivalState(JSON.parse(JSON.stringify(old)));assert.deepEqual(migrated,old);assert.ok(!f.explore.recoveryPoints().length,'no exterior items inside a room');
 }finally{f.finish();}
});
test('found jewelry can only be sold at real staffed counter and stale controls cannot sell remotely',()=>{
 const point=RECOVERY_POINTS.find(p=>p.itemId==='bracelet'),f=setup();try{Object.assign(f.host.player,{x:point.x,z:point.z});f.explore.tick(1,true);f.explore.interact();assert.equal(f.explore.snapshot().survival.inventory.bracelet,1);enter(f,'pawnshop');f.explore.openNeeds();assert.ok(!findButton(f,'Vendre au comptoir'));openService(f,'pawnshop','amir');f.explore.openNeeds();assert.ok(!findButton(f,'Vendre au comptoir'),'arriving staff cannot open the counter');waitForStaff(f,'pawnshop','amir');f.explore.openNeeds();const sale=findButton(f,'Vendre au comptoir');assert.ok(sale);enter(f,'gare');sale.onclick();assert.equal(f.explore.snapshot().survival.inventory.bracelet,1);assert.equal(f.explore.snapshot().survival.credits,0);enter(f,'pawnshop');openService(f,'pawnshop','amir');waitForStaff(f,'pawnshop','amir');f.explore.openNeeds();const close=findButton(f,'Vendre au comptoir');f.setService('pawnshop');close.onclick();assert.equal(f.explore.snapshot().survival.credits,0);openService(f,'pawnshop','amir');f.explore.openNeeds();click(panel(f),'Vendre au comptoir');assert.equal(f.explore.snapshot().survival.credits,9);assert.equal(f.explore.snapshot().survival.inventory.bracelet,0);assert.ok(!findButton(f,'Vendre au comptoir'));
 }finally{f.finish();}
});
test('all recovery positions are clear of buildings and fountain, and control is bound to gameplay only',async()=>{
 const f=setup();try{for(const p of RECOVERY_POINTS){assert.ok(f.host.buildings.every(b=>Math.abs(p.x-b.x)>b.w/2+.4||Math.abs(p.z-b.z)>b.d/2+.4),p.id+' not within building');assert.ok(Math.hypot(p.x,p.z+32)>5,p.id+' not within fountain');assert.ok(Math.abs(p.x)<65&&p.z>-105&&p.z<32);}}
 finally{f.finish();}
 const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');assert.ok(source.includes("inventoryShortcut(e,{started,blocked:!!chatNpc||!!$('dialog[open]')})"));assert.ok(source.includes('e.preventDefault();explore.openInventory();return;'));
});
test('v1 player credit balance is retained while new UI starts at zero and exposes survival escape',()=>{
 const old=setup({survival:{...createSurvivalState(),version:1,credits:47}});try{old.explore.openNeeds();assert.match(panel(old).textContent,/47 crédits fictifs/);assert.equal(old.explore.snapshot().survival.credits,47);}finally{old.finish();}
 const fresh=setup();try{fresh.explore.openNeeds();assert.match(panel(fresh).textContent,/0 crédits fictifs/);assert.ok(findButton(fresh,'Accueil & refuge gratuit'));assert.ok(findButton(fresh,'Consigne circulaire'));assert.ok(findButton(fresh,'Comptoir des trouvailles'));assert.ok(!panel(fresh).textContent.includes('allocation de 12'));}finally{fresh.finish();}
});

test('INV08: repeat of the same resale button does not sell a second unit; campaign souvenir stays in the bag',()=>{
 const saved={survival:createSurvivalState({version:2,credits:11,inventory:{ferraille:2,souvenir_fil:1}})};
 const f=setup(saved);
 try{
  enter(f,'pawnshop');openService(f,'pawnshop','amir');waitForStaff(f,'pawnshop','amir');f.explore.openNeeds();
  assert.match(panel(f).textContent,/Fil lumineux devenu mat/);
  assert.equal(findButton(f,'Vendre au comptoir · Fil lumineux'),undefined);
  const sell=findButton(f,'Vendre au comptoir · Métal');
  assert.ok(sell);sell.onclick();sell.onclick();
  assert.equal(f.explore.survivalView.inventory.ferraille,1);
  assert.equal(f.explore.survivalView.inventory.souvenir_fil,1);
  assert.equal(f.explore.survivalView.credits,13);
  click(panel(f),'Vendre au comptoir · Métal');
  assert.equal(f.explore.survivalView.credits,15);
 }finally{f.finish();}
 const r=applySurvivalAction(saved.survival,{type:'sell',itemId:'souvenir_fil'},
  {type:'venue',venueId:'pawnshop',authorized:true,serviceState:{venueOpen:true,deskOpen:true}});
 assert.equal(r.ok,false);assert.match(r.message,/souvenir de ton parcours.*pas à vendre/);
 assert.equal(r.state.credits,11);assert.equal(r.state.inventory.souvenir_fil,1);
});
