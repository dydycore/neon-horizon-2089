import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createSurvivalState,advanceSurvival,applySurvivalAction,getSurvivalServices,getSurvivalView,getShopProducts,createSurvival,SURVIVAL_PRODUCTS} from '../public/survival.js';
import {characters} from '../characters.mjs';
import {PLACES,LIFE_PROFILES,createLifeSimulation} from '../simulation.mjs';
import {buildServiceCatalog,getVenueServiceStatus} from '../services.mjs';
import {RELATIONSHIP_VENUES} from '../relationships.mjs';
import {INTERACTIVE_OBJECTS,getObjectStatus,getGiftOffer,RECOVERY_POINTS,RECOVERY_ITEMS} from '../public/survival.js';
const venue=id=>({type:'venue',venueId:id,authorized:true});
const withNeeds=values=>({...createSurvivalState(),needs:{...createSurvivalState().needs,...values}});

function closedService(venueId){return {venueId,status:'closed',deskOpen:false,label:'Guichet fermé.',staffPresentIds:[],staffBusyIds:[],staffExpectedIds:[],staffArrivingIds:[],hours:'08 h 00–20 h 00',nextOpeningMinute:1920,alwaysAvailable:[],campaignAccess:true};}
function openService(f,venueId,id='tao'){f.putStaff(id,venueId);return f.setService(venueId,{status:'open',deskOpen:true,label:'Accueil ouvert.',staffPresentIds:[id],nextOpeningMinute:null});}
function enter(f,venueId){assert.equal(f.explore.enter(f.explore.catalog.venueBuilding[venueId],{type:'venue',venueId}),true);}
const panel=f=>f.document.querySelector('#exploration');
const findButton=(f,label)=>buttons(panel(f)).find(n=>n.textContent.includes(label));

class NodeStub {
 constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.attrs={};this.dataset={};this.style={};this.open=false;this.hidden=false;this._text='';this.events={};this.classList={add(){},remove(){},toggle(){}};}
 set textContent(s){this._text=String(s);this.children=[];}get textContent(){return this._text+this.children.map(n=>n.textContent||'').join('');}
 append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}replaceChildren(...nodes){this._text='';this.children=[];this.append(...nodes);}after(n){this.parent?.append(n);}
 focus(){if(globalThis.document)document.activeElement=this;}
 contains(node){return this===node||this.children.some(c=>c.contains(node));}
 setAttribute(k,v){this.attrs[k]=String(v);}addEventListener(k,fn){this.events[k]=fn;}showModal(){this.open=true;}close(){this.open=false;this.events.close?.();}
}
const descendants=node=>[node,...node.children.flatMap(descendants)];
function domFixture(){const body=new NodeStub('body'),map=new Map();for(const [selector,tag]of [['#hud','section'],['.objective','aside'],['.district','div'],['#mapCanvas','canvas'],['#help','dialog'],['#coords','small'],['#map','dialog']]){const n=new NodeStub(tag);body.append(n);map.set(selector,n);}return {body,hidden:false,createElement:tag=>new NodeStub(tag),querySelector(sel){if(map.has(sel))return map.get(sel);return this.querySelectorAll(sel)[0]||null;},querySelectorAll(sel){const nodes=descendants(body);if(sel==='dialog[open]')return nodes.filter(n=>n.tagName==='DIALOG'&&n.open);if(sel.startsWith('#'))return nodes.filter(n=>n.id===sel.slice(1));return [];}};}
async function loadExploration(root=new URL('../',import.meta.url),name='createExploration'){let source=await readFile(new URL('public/exploration.js',root),'utf8');const names={'city-directory':'public/city-directory.js','resident-availability':'public/resident-availability.js','scene-focus':'public/scene-focus.js','interiors':'interiors.mjs','campaign':'campaign.mjs','models':'public/models.js','activities':'public/activities.js','relationships':'relationships.mjs','survival':'public/survival.js','interior-motion':'public/interior-motion.js','street-spaces':'public/street-spaces.js','player-held-object':'public/player-held-object.js','player-luggage':'public/player-luggage.js','player-seating':'public/player-seating.js','street-transitions':'public/street-transitions.js',experiences:'experiences.mjs','narrative-world':'narrative-world.mjs','world-consequences':'world-consequences.mjs','player-dossier':'public/player-dossier.js'};for(const [name,path]of Object.entries(names))source=source.replaceAll("'/"+name+".js'",JSON.stringify(new URL(path,root).href));return (await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64')))[name];}
const createExploration=await loadExploration();
function setup(saved={},streetFrontages=false,openExploration=createExploration){
 const originalDocument=globalThis.document,originalPerformance=globalThis.performance;globalThis.document=domFixture();let now=0;Object.defineProperty(globalThis,'performance',{value:{now:()=>now},configurable:true});
 const buildings=[];for(const side of [-1,1])for(let z=22;z>-110;z-=18){if(z===-32)continue;for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});}buildings.push({x:0,z:-115,w:16,d:13,h:64});
 const sim=createLifeSimulation(characters,null,1000),invited=new Set(),privateVenues=new Set(),toasts=[];let saves=0;
 const host={buildings,streetFrontages,residents:sim.residents,places:PLACES,player:{x:0,z:20,yaw:0,pitch:0},toast:s=>toasts.push(s),save:()=>saves++,closeChat(){},clearInput(){},getRelationship:id=>({apartmentInvited:invited.has(id)}),canVisitVenue:id=>privateVenues.has(id),buildGeometry:draw=>{draw({box(){},sphere(){},cylinder(){}});return [];},setGeometry(){host.geometryChanges=(host.geometryChanges||0)+1;},getLifeClock:()=>({minute:sim.minute,speed:sim.speed,paused:sim.paused}),advanceLifeMinutes:n=>{const before=sim.minute;sim.minute+=n;return sim.minute-before;}};
 const statuses=new Map();
 host.getServiceState=venueId=>statuses.get(venueId)||closedService(venueId);
 const explore=openExploration(host,saved);
 const putStaff=(id,venueId,{busy=false,walking=false}={})=>{const n=sim.residents.find(n=>n.id===id);n.held=false;delete n.heldInterior;n.plan={kind:'work',place:venueId,key:'service-ui-'+venueId};n.route=[];n.walking=walking;return n;};
 const setService=(venueId,options={})=>{const value={...closedService(venueId),...options};statuses.set(venueId,value);return value;};
 return {explore,host,sim,invited,privateVenues,toasts,statuses,putStaff,setService,get saves(){return saves;},setNow:n=>now=n,document:globalThis.document,finish(){globalThis.document=originalDocument;Object.defineProperty(globalThis,'performance',{value:originalPerformance,configurable:true});}};
}
function buttons(root){return descendants(root).filter(n=>n.tagName==='BUTTON');}
function click(root,label){const b=buttons(root).find(n=>n.textContent.includes(label));assert.ok(b,'button '+label);assert.ok(!b.disabled,'enabled '+label);b.onclick();}



test('objects require approach, resolve wrong and correct choices, and keep result geometry without teleport',()=>{
 const f=setup();try{
  enter(f,'atelier');const object=INTERACTIVE_OBJECTS.find(o=>o.id==='repair_lamp');
  const before=f.explore.snapshot().survival;
  f.explore.openObject(object.id);assert.deepEqual(f.explore.snapshot().survival,before);assert.match(f.toasts.at(-1),/Approchez/);
  const anchor=f.explore.room.hotspots.find(h=>h.objectId===object.id).interactionAnchor;Object.assign(f.host.player,{x:object.x,z:object.z,yaw:Math.atan2(anchor.x-object.x,-(anchor.z-object.z))});f.explore.tick(2,true);f.explore.interact();assert.ok(panel(f).textContent.includes(object.label));
  const pos={...f.host.player},status=getObjectStatus(before,object.id,{type:'venue',authorized:true,venueId:'atelier',...pos});
  const wrong=status.options.find(o=>o.id!==status.nextStep.id);assert.ok(wrong);click(panel(f),wrong.label);assert.deepEqual(f.explore.snapshot().survival,before);
  const oldButton=findButton(f,status.nextStep.label);oldButton.onclick();const once=f.explore.snapshot().survival;assert.equal(getObjectStatus(once,object.id).stage,1);oldButton.onclick();assert.deepEqual(f.explore.snapshot().survival,once,'stale choice cannot advance twice');
  for(let i=0;i<3&&!getObjectStatus(f.explore.snapshot().survival,object.id).completed;i++){const st=getObjectStatus(f.explore.snapshot().survival,object.id);click(panel(f),st.nextStep.label);}
  assert.equal(getObjectStatus(f.explore.snapshot().survival,object.id).completed,true);assert.equal(f.explore.snapshot().survival.inventory.composant,before.inventory.composant+1);assert.deepEqual(f.host.player,pos);assert.ok(f.host.geometryChanges>2);assert.match(panel(f).textContent,/Activité accomplie/);
  const saved=f.explore.snapshot();enter(f,'bibliotheque');enter(f,'atelier');assert.equal(getObjectStatus(saved.survival,object.id).completed,true);assert.equal(getObjectStatus(f.explore.snapshot().survival,object.id).completed,true);
 }finally{f.finish();}
});
test('object controls revalidate room, distance and changed selection',()=>{
 const f=setup();try{enter(f,'jardin');const obj=INTERACTIVE_OBJECTS.find(o=>o.id==='harvest_planter');Object.assign(f.host.player,{x:obj.x,z:obj.z});f.explore.openObject(obj.id);const st=getObjectStatus(f.explore.snapshot().survival,obj.id),control=findButton(f,st.nextStep.label),before=f.explore.snapshot().survival;
  f.host.player.x=7;control.onclick();assert.deepEqual(f.explore.snapshot().survival,before);
  Object.assign(f.host.player,{x:obj.x,z:obj.z});f.explore.openObject(obj.id);const stale=findButton(f,st.nextStep.label);enter(f,'atelier');stale.onclick();assert.deepEqual(f.explore.snapshot().survival,before);assert.match(f.toasts.at(-1),/lieu où/);
 }finally{f.finish();}
});
test('gift UI binds grant to active recipient and saves one actual inventory item',()=>{
 const f=setup();try{let current=null;f.host.getConversationNpcId=()=>current;f.host.getRelationship=id=>({npcId:id,trust:95,interactionCount:10,respectfulCount:10,repairNeeded:0});
  const before=f.explore.snapshot().survival;assert.equal(f.explore.giftOffer('nova'),null);assert.equal(f.explore.claimGift('kael').ok,false);assert.deepEqual(f.explore.snapshot().survival,before);
  current='iris';assert.equal(f.explore.claimGift('kael').ok,false);current='kael';const result=f.explore.claimGift('kael');assert.equal(result.ok,true);assert.equal(f.explore.snapshot().survival.inventory.composant,before.inventory.composant+1);assert.equal(f.explore.giftOffer('kael').claimed,true);const won=f.explore.snapshot().survival;assert.equal(f.explore.claimGift('kael').ok,false);assert.deepEqual(f.explore.snapshot().survival,won);
 }finally{f.finish();}
});
test('restored object progress and gifts preserve legacy balances, unrelated memories and activities',()=>{
 const state=createSurvivalState({version:1,credits:57,inventory:{pain:4}});const f=setup({survival:state,activities:{version:1,completed:{basket:3}}});try{assert.equal(f.explore.survivalView.credits,57);assert.equal(f.explore.survivalView.inventory.pain,4);const snapshot=f.explore.snapshot();assert.equal(snapshot.activities.completed.basket,3);assert.equal(snapshot.survival.credits,57);assert.equal(getObjectStatus(snapshot.survival,'repair_lamp').stage,0);assert.ok(!f.explore.giftOffer('iris').claimed);}finally{f.finish();}
});
test('completed library pages can be reread without advancing time or inventory',()=>{
 const f=setup();try{enter(f,'bibliotheque');const obj=INTERACTIVE_OBJECTS.find(o=>o.id==='read_archive');Object.assign(f.host.player,{x:obj.x,z:obj.z});f.explore.openObject(obj.id);
  for(let i=0;i<2;i++){const st=getObjectStatus(f.explore.snapshot().survival,obj.id);click(panel(f),st.nextStep.label);}
  const done=f.explore.snapshot().survival;const st=getObjectStatus(done,obj.id);assert.equal(st.pages.length,2);for(const page of st.pages){click(panel(f),'Relire · '+page.label);assert.ok(panel(f).textContent.includes(page.text));assert.deepEqual(f.explore.snapshot().survival,done);}
 }finally{f.finish();}
});

test('a street object reaches the visible hand, can be put away, and is never cloned by the bag',()=>{
 const f=setup();try{
  const p=RECOVERY_POINTS.find(s=>s.id==='canette_cafe'),cues=[];
  f.host.onCityActionCue=id=>cues.push(id);
  Object.assign(f.host.player,{x:p.x,z:p.z-.75,yaw:Math.PI});
  f.explore.tick(1,true);
  f.explore.interact();
  assert.equal(panel(f).open,false);
  assert.equal(f.explore.heldObject?.id,'canette');
  assert.equal(f.explore.recoveryPoints().some(q=>q.id===p.id),false);
  assert.equal(f.explore.survivalView.inventory.canette,p.quantity);
  assert.deepEqual(cues,['object-can']);
  f.explore.openNeeds();click(panel(f),'Ranger dans l’inventaire');
  assert.equal(f.explore.heldObject,null);
  assert.equal(f.explore.survivalView.inventory.canette,p.quantity);
  click(panel(f),'Prendre en main · Canette vide');
  assert.equal(f.explore.heldObject?.id,'canette');
  assert.equal(f.explore.survivalView.inventory.canette,p.quantity);
  enter(f,'atelier');
  const lamp=INTERACTIVE_OBJECTS.find(o=>o.id==='repair_lamp');Object.assign(f.host.player,{x:lamp.x,z:lamp.z});
  f.explore.openObject(lamp.id);
  assert.match(panel(f).textContent,/Utilisable sur place/);
  assert.equal(findButton(f,'Prendre en main · Lampe'),undefined);
 }finally{f.finish();}
});

test('bag panel: starter suitcase is real, contents remain at drop site, and reload resumes the same cargo',()=>{
 const f=setup({survival:createSurvivalState()});let loaded;
 try{
  const p=f.explore.recoveryPoints().find(q=>q.starter);
  Object.assign(f.host.player,{x:p.x,z:p.z-.75,yaw:Math.PI});
  f.explore.tick(1,true);f.explore.interact();
  assert.match(panel(f).textContent,/lettre de la valise/i);
  f.explore.openNeeds();click(panel(f),'Bagages ·');click(panel(f),'Valise de départ · Équipée');
  click(panel(f),'Mettre dedans · Pain aux céréales');
  click(panel(f),'Poser à mes pieds');
  assert.equal(f.explore.visibleLuggage[0].location.mode,'ground');
  const drop=f.explore.visibleLuggage[0].location.pos;
  assert.equal(f.explore.luggage[0].items.pain,2);
  Object.assign(f.host.player,{x:22,z:0});f.explore.openLuggage('valise_depart');
  assert.equal(findButton(f,'Reprendre · Pain aux céréales'),undefined);
  Object.assign(f.host.player,{x:drop.x,z:drop.z});f.explore.openLuggage('valise_depart');
  click(panel(f),'Prendre et porter');
  assert.equal(f.explore.loadLuggage('air-1',{maxVolume:1}).ok,false);
  assert.equal(f.explore.loadLuggage('air-1',{maxVolume:20,maxWeight:18,maxSlots:3}).ok,true);
  loaded=JSON.parse(JSON.stringify(f.explore.snapshot()));
 }finally{f.finish();}
 const restored=setup(loaded);try{
  assert.equal(restored.explore.visibleLuggage.length,0);
  restored.explore.openLuggage('valise_depart');assert.match(panel(restored).textContent,/verrouillé jusqu’au débarquement/);
  assert.deepEqual(restored.explore.unloadLuggage('air-2'),[]);
  assert.deepEqual(restored.explore.unloadLuggage('air-1'),['valise_depart']);
  restored.explore.openLuggage('valise_depart');
  click(panel(restored),'Reprendre · Pain aux céréales');
  assert.equal(restored.explore.survivalView.inventory.pain,loaded.survival.inventory.pain+1);
  assert.equal(restored.explore.luggage[0].items.pain,1);
 }finally{restored.finish();}
});

test('Vestiaire luggage purchases and loans require an accessible live checkout',()=>{
 const f=setup({survival:createSurvivalState({version:2,credits:40})},true);
 try{
  enter(f,'vetements');
  const checkout=f.explore.room.hotspots.find(p=>p.kind==='checkout');assert.ok(checkout);
  Object.assign(f.host.player,{x:checkout.x,z:checkout.z});
  f.explore.openLuggage();
  assert.equal(findButton(f,'Acheter Sac à dos'),undefined);
  openService(f,'vetements','zara');enter(f,'vetements');Object.assign(f.host.player,{x:checkout.x,z:checkout.z});
  f.explore.openLuggage();
  click(panel(f),'Acheter Sac à dos');
  assert.equal(f.explore.survivalView.credits,24);
  assert.equal(f.explore.luggage[0].owner,'cindy');
  click(panel(f),'Emprunter Sacoche');
  assert.equal(f.explore.survivalView.credits,24);
  assert.equal(f.explore.luggage.find(b=>b.model==='satchel').owner,'comptoir');
  click(panel(f),'Rendre ce bagage au Vestiaire');
  assert.equal(f.explore.luggage.some(b=>b.owner==='comptoir'),false);
 }finally{f.finish();}
});

test('an owned inventory item goes hand → floor → hand with exact count across reload',()=>{
 let f=setup({survival:createSurvivalState()});
 try {
  Object.assign(f.host.player,{x:0,z:20,yaw:0});
  f.explore.openNeeds();click(panel(f),'Prendre en main · Pain');
  const before=f.explore.survivalView.inventory.pain;
  assert.ok(before>0);
  f.explore.tick(1,true);
  assert.equal(f.document.querySelector('#dropHeldItem').hidden,false);
  f.document.querySelector('#dropHeldItem').onclick();
  assert.equal(f.explore.heldObject,null);assert.equal(f.explore.survivalView.inventory.pain,before-1);
  assert.equal(f.explore.droppedObjects.length,1);assert.equal(f.explore.droppedObjects[0].shape,'food');
  const archive=f.explore.snapshot();f.finish();f=setup(archive);
  assert.equal(f.explore.droppedObjects.length,1);
  Object.assign(f.host.player,{x:0,z:16,yaw:0});
  f.explore.tick(2,true);assert.doesNotMatch(f.document.querySelector('#sceneAction').textContent,/Ramasser · Pain/);
  Object.assign(f.host.player,{x:0,z:20,yaw:0});
  f.explore.tick(3,true);assert.match(f.document.querySelector('#sceneAction').textContent,/Ramasser · Pain/);
  f.explore.interact();f.explore.interact();
  assert.equal(f.explore.droppedObjects.length,0);assert.equal(f.explore.heldObject.id,'pain');
  assert.equal(f.explore.survivalView.inventory.pain,before);
  f.explore.openNeeds();
  const consume=buttons(panel(f)).find(b=>/^Manger/.test(b.textContent)&&b.textContent.includes('Pain aux céréales'));
  assert.ok(consume);
  const needs=f.explore.survivalView.needs,meals=f.explore.snapshot().daily.meal;
  consume.onclick();consume.onclick();
  const after=f.explore.snapshot();
  assert.equal(after.survival.inventory.pain,before-1);
  assert.equal(after.daily.meal,meals+1);
  assert.ok(f.explore.survivalView.needs.food>=needs.food);
 }finally{f.finish();}
});

test('a loose object stays in its own room and cannot be claimed from the street',()=>{
 const f=setup({survival:createSurvivalState()});try{
  enter(f,'atelier');
  Object.assign(f.host.player,{x:0,z:4,yaw:0});
  f.explore.openNeeds();click(panel(f),'Prendre en main · Pain');
  const stock=f.explore.survivalView.inventory.pain;
  f.explore.openNeeds();click(panel(f),'Déposer au sol · Pain');assert.equal(panel(f).open,false);
  const [prop]=f.explore.droppedObjects;assert.ok(prop.scene.includes(':venue:atelier'));
  f.explore.exit();assert.equal(f.explore.droppedObjects.length,0);assert.equal(f.explore.survivalView.inventory.pain,stock-1);
  enter(f,'atelier');Object.assign(f.host.player,{x:0,z:4,yaw:0});
  assert.equal(f.explore.droppedObjects[0].id,prop.id);
  f.explore.tick(3,true);assert.match(f.document.querySelector('#sceneAction').textContent,/Ramasser · Pain/);
  f.explore.interact();assert.equal(f.explore.survivalView.inventory.pain,stock);
 }finally{f.finish();}
});

// Exercise the chat bag controls from game.js with real exploration and a DOM
// fixture; only renderer, audio, and resident reachability are substituted.
test('chat bag gift: closed partition prevents transfer; confirm once, export/reload and recover exact nested contents',async()=>{
 const {runInNewContext}=await import('node:vm');
 const {isPlayerGreetingSightClear}=await import('../public/player-greetings.js');
 const {LUGGAGE_MODELS,isContainerGiftText}=await import('../public/player-luggage.js');
 const {OWNED_GIFT_ITEMS}=await import('../public/survival.js');
 const {parseSaveImport,prepareSaveExport}=await import('../public/save-transfer.js');
 const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const span=(start,end)=>{const a=source.indexOf(start),b=source.indexOf(end,a);assert.ok(a>=0&&b>a,'production code boundary '+start);return source.slice(a,b);};
 const production=span('function reportBagIssue','const giftCaps')+
  span('function objectExchangePossible','function refreshObjectExchange')+
  span("objectExchange.addEventListener('close',()=>{clearCreditOffer();containerOffer=null;",'\n');
 const npc={id:'kael',name:'Kael'};
 const initial={version:1,bags:[
  {id:'valise_depart',model:'suitcase',owner:'cindy',items:{pain:2},location:{mode:'hand'}},
  {id:'petit',model:'satchel',owner:'cindy',items:{fruits:3},location:{mode:'nested',parent:'valise_depart'}},
 ]};
 const occupied=(owner)=>({version:1,bags:initial.bags.map((b,i)=>({...b,owner,...(i===0?{location:{mode:owner==='cindy'?'hand':'resident'}}:{})}))});
 function bind(f){
  const history=[],events=[],cues=[];const dialogue=new NodeStub('dialog');let mode='give',atReach=true,activeNpc=npc,saved=null,partitionClosed=false;
  const badge=(tag,t)=>{const node=new NodeStub(tag);node.textContent=t;return node;};
  const saveLife=()=>{saved=JSON.parse(JSON.stringify({...f.sim.snapshot(1000),exploration:f.explore.snapshot()}));};
  const env={LUGGAGE_MODELS,isContainerGiftText,SURVIVAL_PRODUCTS,RECOVERY_ITEMS,OWNED_GIFT_ITEMS,explore:{...f.explore,current:{type:'venue'},sceneColliders:()=>partitionClosed?[{x:0,z:1,w:2,d:.2,h:2}]:[],get luggage(){return f.explore.luggage;}},objectExchange:dialogue,containerOffer:null,transferNotice:'',objectExchangeGeneration:0,
   life:f.sim,bagSignals:new Map(),cityDirector:{recordPlayerRequest:(...args)=>events.push(args)},soundscape:{cue:s=>cues.push(s)},
   textEl:badge,actionButton(t,fn){const b=badge('button',t);b.onclick=fn;return b;},
   player:{x:0,z:0},renderNpcs:[{id:npc.id,x:0,z:2}],isPlayerGreetingSightClear,
   get chatNpc(){return activeNpc;},dialogueRequests:{get:()=>null},residentWithinReach:()=>atReach,getRelationship:()=>({repairNeeded:0,trust:65}),relationships:{},
   saveLife,clearCreditOffer(){},$:()=>({hidden:false,focus(){}}),
   recordResidentLine(_n,question,reply){history.push([question,reply]);saveLife();},
   renderObjectExchange(n){dialogue.replaceChildren();env.appendBagOffers(dialogue,n,mode);},
   openObjectExchange(n,newMode){if(!env.objectExchangePossible(n))return false;mode=newMode;dialogue.showModal();env.renderObjectExchange(n);return true;},
  };
  f.host.getConversationNpcId=()=>activeNpc?.id;
  f.host.closeChat=()=>{activeNpc=null;};
  runInNewContext(production,env);
  const button=(label)=>{const found=buttons(dialogue).find(b=>b.textContent.includes(label));assert.ok(found,label);return found;};
  return {env,dialogue,history,events,cues,button,click:label=>button(label).onclick(),setReach:value=>{atReach=value;},setPartition:value=>{partitionClosed=value;},rejoin:()=>{activeNpc=npc;},get saved(){return saved;}};
 }
 const f=setup({survival:{version:2,credits:43,inventory:{pain:4,fruits:1}},luggage:initial});
 let imported,before;
 try{
  const a=bind(f),ask='Je te donne cette valise avec ce qu’il y a dedans';
  before=f.explore.snapshot();
  assert.equal(a.env.offerContainerByText(npc,ask),true);
  assert.match(a.dialogue.textContent,/2 × .*Sacoche \(3 ×/);
  const cancelled=a.button('Confirmer le transfert');
  a.click('Annuler le transfert');
  cancelled.onclick();
  assert.deepEqual(f.explore.snapshot(),before);
  assert.equal(a.history.length,0);
  assert.equal(a.env.offerContainerByText(npc,ask),true);
  const closed=a.button('Confirmer le transfert');
  a.dialogue.close();closed.onclick();
  assert.deepEqual(f.explore.snapshot(),before);
  assert.equal(a.env.offerContainerByText(npc,ask),true);
  a.setReach(false);a.click('Confirmer le transfert');a.setReach(true);
  assert.deepEqual(f.explore.snapshot(),before);
  const confirm=a.button('Confirmer le transfert');
  a.setPartition(true);confirm.onclick();
  assert.deepEqual(f.explore.snapshot(),before);assert.equal(a.history.length,0);assert.equal(a.events.length,0);
  a.setPartition(false);confirm.onclick();confirm.onclick();
  assert.equal(a.history.length,1);
  assert.match(a.history[0][1],/reçu avec ce qu’il y a dedans/);
  assert.equal(a.events.length,1);
  assert.deepEqual(f.explore.snapshot().luggage,occupied('pnj:kael'));
  assert.deepEqual(f.explore.snapshot().survival,before.survival);
  assert.deepEqual(a.saved.exploration.luggage,occupied('pnj:kael'));
  a.dialogue.close();f.explore.openLuggage('valise_depart');
  assert.doesNotMatch(panel(f).textContent,/Valise de départ|Reprendre ·/);
  imported=parseSaveImport(prepareSaveExport(a.saved).text).save;
  assert.deepEqual(imported.exploration.luggage,occupied('pnj:kael'));
 }finally{f.finish();}
 const restored=setup(imported.exploration);
 try{
  const a=bind(restored);
  assert.equal(a.env.openObjectExchange(npc,'receive'),true);
  a.click('Demander · Valise et son contenu');
  assert.match(a.dialogue.textContent,/2 × .*Sacoche \(3 ×/);
  const receive=a.button('Confirmer le transfert');
  receive.onclick();receive.onclick();
  assert.equal(a.events.length,1);
  assert.deepEqual(restored.explore.snapshot().luggage,initial);
  assert.deepEqual(restored.explore.snapshot().survival,before.survival);
  a.dialogue.close();restored.explore.openLuggage('valise_depart');
  assert.match(panel(restored).textContent,/Valise de départ|Valise/);
  assert.deepEqual(parseSaveImport(prepareSaveExport(a.saved).text).save.exploration.luggage,initial);
 }finally{restored.finish();}
});

test('the physical library computer opens with F from the aisle, not from other rooms',()=>{
 const f=setup();try{
  let openings=0;f.host.renderLibraryIllustrations=b=>{openings++;b.append({textContent:'Catalogue public',children:[]});};
  enter(f,'atelier');
  assert.ok(!f.explore.room.hotspots.some(h=>h.id==='library-image-terminal'));
  enter(f,'bibliotheque');
  const terminal=f.explore.room.hotspots.find(h=>h.id==='library-image-terminal');
  assert.ok(terminal);assert.equal(f.explore.canMove(terminal.x,terminal.z),true);
  const before=f.explore.snapshot().survival;
  Object.assign(f.host.player,{x:terminal.x-1,z:terminal.z,yaw:Math.PI/2,pitch:0});
  f.explore.tick(2,true);f.explore.interact();
  assert.match(panel(f).textContent,/Ordinateur du catalogue.*Catalogue public/);
  assert.equal(openings,1);
  assert.deepEqual(f.explore.snapshot().survival,before);
  click(panel(f),'Fermer l’ordinateur');
  Object.assign(f.host.player,{x:0,z:8,yaw:Math.PI/2});
  f.explore.tick(4,true);f.explore.interact();
  assert.equal(openings,1);
 }finally{f.finish();}
});

test('the Virage wall is blank before placement and opens the actual exhibit when present',()=>{
 const f=setup();try{
  let show=false,opened=0;
  f.host.getBarArtwork=()=>show?Array.from({length:84},()=>[.7,.4,.4]):null;
  f.host.getBarArtworkId=()=>show?'work-id':null;
  f.host.renderBarArtwork=b=>{opened++;b.append({textContent:'Reflets sur verre',children:[]});};
  enter(f,'bar');
  assert.ok(!f.explore.room.hotspots.some(h=>h.id==='virage-artwork'));
  show=true;f.explore.tick(2,true);
  const target=f.explore.room.hotspots.find(h=>h.id==='virage-artwork');assert.ok(target);
  Object.assign(f.host.player,{x:target.x-.6,z:target.z,yaw:Math.PI/2,pitch:0});
  f.explore.tick(3,true);f.explore.interact();
  assert.equal(opened,1);assert.match(panel(f).textContent,/Illustration exposée.*Reflets sur verre/);
 }finally{f.finish();}
});

test('exhibition saved during transit survives release changes, with one copy and the same accessible artwork',async()=>{
 const {runInNewContext}=await import('node:vm');
 const {pathToFileURL}=await import('node:url');
 const {civilGameDate}=await import('../lore.mjs');
 const root=new URL('../',import.meta.url);
 const oldRoot=process.env.NEON_EXHIBIT_REFERENCE?pathToFileURL(process.env.NEON_EXHIBIT_REFERENCE+'/'):root;
 const load=async(x)=>{
  const [ui,save,request,media]=await Promise.all(['public/game.js','public/save-transfer.js','public/city-player-requests.js','public/city-media-player.js'].map((p,i)=>
   i===0?readFile(new URL(p,x),'utf8'):import(new URL(p,x))));
  return {ui,save,request,media,exploration:x===root?createExploration:await loadExploration(x)};
 };
 const reference=await load(oldRoot),candidate=oldRoot===root?reference:await load(root);
 const person=(id,venue,kind)=>({id,where:venue,name:id,plan:{kind,place:venue},energy:90,hunger:30,toilet:10,route:[]});
 const make=(release,checkpoint)=>{
  const save=checkpoint?release.save.parseSaveImport(checkpoint).save:{version:1,minute:800,residents:['diego','remy','noor'].map(id=>({id,credits:id==='diego'?31:0})),cityPlayerRequests:{
   version:1,meetings:[],media:[{npc:'diego',format:'image',custom:true,style:'doux',created:690,status:'ready',worked:30,library:{published:799}}]}};
  const artist=person('diego','place','leisure'),remy=person('remy','bibliotheque','work'),noor=person('noor','bar','work'),people=[artist,remy,noor];
  const events=[],controller=release.request.createCityPlayerRequests({residents:people,saved:save.cityPlayerRequests,relation:()=>4,isOpen:()=>true,
   planAt:id=>people.find(n=>n.id===id)?.plan,onEvent:e=>events.push(e)});
  return {controller,artist,remy,noor,events,minutes:(...minutes)=>minutes.forEach(minute=>controller.advance({minute,active:true,locate:n=>({venueId:n.where})})),
   export:minute=>release.save.prepareSaveExport({...save,minute,cityPlayerRequests:controller.snapshot()},{exportedAt:1700000000000}).text};
 };
 function openImages(release,controller){
  const f=setup({},false,release.exploration);
  try{
   const draw=[];
   const native=f.document.createElement;
   f.document.createElement=tag=>{const element=native(tag);if(tag==='canvas'){
    const record=(op,...args)=>draw.push([op,...args]);
    element.getContext=()=>({createLinearGradient:()=>({addColorStop:(...a)=>record('gradient',...a)}),
     fillRect:(...a)=>record('fill',...a),beginPath(){},stroke(){},lineTo:(...a)=>record('line',...a),moveTo(){},fillText:(...a)=>record('text',...a)});
   }return element;};
   const textEl=(tag,txt)=>{const node=f.document.createElement(tag);node.textContent=txt;return node;};
   const start=release.ui.indexOf(' renderBarArtwork:holder=>'),end=release.ui.indexOf('getCityWindow:',start);
   assert.ok(start>=0&&end>start);
   const handlers=runInNewContext('({'+release.ui.slice(start,end)+'})',{
    cityRequests:controller,textEl,cityMediaFrame:release.media.cityMediaFrame,publicLibraryCatalogue:release.request.publicLibraryCatalogue,
    document:f.document,queueLiveExhibitCheck(){},civilGameDate,publicArtDownloadButton:()=>textEl('button','Télécharger'),life:{minute:820},libraryDepositLine:()=>'',npcName:id=>id,requestInput:(label,node)=>node,actionButton:(label,fn)=>Object.assign(textEl('button',label),{onclick:fn})});
   Object.assign(f.host,handlers,{getBarArtworkId:()=>controller.barExhibit()?.id,getBarArtwork:()=>controller.barExhibit()?Array.from({length:84},()=>[.7,.4,.4]):null});
   const aim=id=>{const target=f.explore.room.hotspots.find(h=>h.id===id);assert.ok(target,id);
    Object.assign(f.host.player,{x:target.x-(id==='virage-artwork'?.6:1),z:target.z,yaw:Math.PI/2,pitch:0});f.explore.tick(id==='virage-artwork'?3:5,true);f.explore.interact();};
   enter(f,'bar');
   if(!controller.barExhibit()){assert.ok(!f.explore.room.hotspots.some(h=>h.id==='virage-artwork'));return null;}
   aim('virage-artwork');assert.match(panel(f).textContent,/Illustration exposée.*Reflets sur verre/);
   const wall=draw.splice(0);assert.ok(wall.length>25);panel(f).close();
   enter(f,'bibliotheque');aim('library-image-terminal');click(panel(f),'Reflets sur verre');
   assert.match(panel(f).textContent,/Une copie est exposée au Virage/);
   assert.deepEqual(draw,wall);
   return draw;
  }finally{f.finish();}
 }
 const first=make(reference),[original]=first.controller.publicIllustrations();
 assert.ok(first.controller.proposeExhibit(original.id,800,{keeper:'noor',present:true}).ok);
 const free={kind:'leisure'},artist=first.artist;
 artist.plan=first.controller.plan(artist,free,801);artist.where='bibliotheque';
 first.minutes(801,802);assert.equal(first.controller.exhibitCarrier(),'diego');
 const inTransit=first.export(802);
 assert.equal(openImages(reference,first.controller),null);
 const next=make(candidate,inTransit),n=next.artist;
 n.plan=next.controller.plan(n,free,803);n.where='bar';
 next.minutes(803,804);assert.equal(next.controller.exhibitCarrier(),null);assert.equal(next.controller.barExhibit(),null);
 next.minutes(805,806);assert.equal(next.controller.barExhibit().id,original.id);
 const delivered=next.export(806),before=openImages(candidate,next.controller);
 const returned=make(reference,delivered),after=openImages(reference,returned.controller);
 assert.deepEqual(after,before);
 assert.equal(returned.controller.proposeExhibit(original.id,814,{keeper:'noor',present:true}).existing,true);
 returned.minutes(814,815,816);assert.equal(returned.events.length,0);
 const reopened=make(candidate,returned.export(816));
 assert.deepEqual(reopened.controller.barExhibit(),next.controller.barExhibit());
 assert.deepEqual(candidate.save.parseSaveImport(returned.export(816)).save.residents.map(n=>n.credits),[31,0,0]);
 assert.deepEqual(openImages(candidate,reopened.controller),before);
 assert.equal(reference.save.parseSaveImport(inTransit).save.cityPlayerRequests.media[0].library.exhibit.placed,null);
});

test('the opening equips the actual starter bag at the city entry once and keeps its clue readable',()=>{
 const f=setup();try{
  Object.assign(f.host.player,{x:0,z:27});
  assert.equal(f.explore.equipArrivalBag(),true);
  assert.equal(f.explore.snapshot().survival.credits,40);
  assert.ok(f.explore.luggage.some(r=>r.id==='valise_depart'&&r.location.mode==='hand'));
  const state=f.explore.snapshot();
  assert.equal(f.explore.equipArrivalBag(),true);
  assert.deepEqual(f.explore.snapshot().luggage,state.luggage);
  assert.equal(f.explore.snapshot().survival.credits,state.survival.credits);
  assert.equal(f.saves,0,'the world transition performs the first save');
  f.explore.openLuggage('valise_depart');click(panel(f),'Relire la lettre de la valise');
  assert.match(panel(f).textContent,/trois traits/);
 }finally{f.finish();}
 const resumed=setup({version:1,arrivalPending:true,survival:createSurvivalState({version:2,credits:0,collectedRecovery:{valise_depart:0},starterCredit40:true}),
  luggage:{version:1,bags:[]}});
 try{
  Object.assign(resumed.host.player,{x:0,z:27});
  assert.equal(resumed.explore.equipArrivalBag(),true);
  assert.equal(resumed.explore.snapshot().survival.credits,40);
  assert.ok(resumed.explore.luggage.some(r=>r.id==='sac_reprise'&&r.location.mode==='worn'));
  resumed.explore.openLuggage('sac_reprise');click(panel(resumed),'Lire le papier dans le sac');
  assert.match(panel(resumed).textContent,/trois traits/);
 }finally{resumed.finish();}
});

test('workshop lamp retest reconciles the same God dossier without changing inventory, clock or room',async()=>{
 const {createGodWorkshop}=await import('../public/god-workshop.js');
 const {lampEmitterInMesh,observeWorkshopLamp}=await import('../public/god-machine-triage.js');
 const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const hostCode=source.slice(source.indexOf('function inspectWorkshopLamp('),source.indexOf('function cockpitDiagnostic('));
 let mesh=[],biasDark=false,started=true;
 const f=setup({survival:createSurvivalState({version:1,objectProgress:{repair_lamp:2},credits:51})});
 try{
  const emit=new Function('let vertices=[];'+source.slice(source.indexOf('const vert='),source.indexOf('const solid='))+'return {vertices,box,cylinder,sphere};');
  f.host.buildGeometry=draw=>{const out=emit();draw(out);return out.vertices;};
  f.host.setGeometry=value=>{mesh=value;};
  const godWorkshop=createGodWorkshop();
  f.host.inspectWorkshopLamp=new Function('ctx',`return function(input){
    const {started,worldSession,document,life,explore,activeGeometry,lampEmitterInMesh,observeWorkshopLamp,godWorkshop,saveLife}=ctx();
    ${hostCode}return inspectWorkshopLamp(input);
  }`)(()=>({started,worldSession:{owned:true},document:f.document,life:f.sim,explore:f.explore,
   activeGeometry:biasDark?mesh.map((n,i)=>i%10===9&&n===1.35?0:n):mesh,lampEmitterInMesh,observeWorkshopLamp,godWorkshop,saveLife:f.host.save}));
  enter(f,'atelier');const obj=INTERACTIVE_OBJECTS.find(o=>o.id==='repair_lamp');Object.assign(f.host.player,{x:obj.x,z:obj.z});
  f.explore.openObject(obj.id);click(panel(f),'Ranger sans tester');
  assert.equal(godWorkshop.list().length,0);
  biasDark=true;click(panel(f),'Lancer le test de la lampe');
  assert.match(panel(f).textContent,/n’émet pas/);
  assert.equal(godWorkshop.list().length,1);assert.equal(godWorkshop.list()[0].state,'diagnostic');
  const saved=f.explore.snapshot(),time=f.sim.minute;
  biasDark=false;click(panel(f),'Revérifier le témoin');
  assert.match(panel(f).textContent,/Aucun contrôle de l’image/);
  assert.equal(godWorkshop.list().length,1);assert.equal(godWorkshop.list()[0].state,'verified');
  assert.deepEqual(f.explore.snapshot(),saved);assert.equal(f.sim.minute,time);
  const stale=findButton(f,'Revérifier le témoin');enter(f,'bibliotheque');biasDark=true;stale.onclick();
  assert.equal(godWorkshop.list()[0].state,'verified');
 }finally{f.finish();}
});

test('INV01: I does not steal Tab, typing, modified keys or another open dialog',async()=>{
 const inventoryShortcut=await loadExploration(undefined,'inventoryShortcut'),ready={started:true};
 const event={code:'KeyI',target:{closest:()=>null}};
 assert.equal(inventoryShortcut(event,ready),true);
 assert.equal(inventoryShortcut(event,{...ready,blocked:true}),false);
 assert.equal(inventoryShortcut({...event,code:'Tab'},ready),false);
 for(const key of ['isContentEditable','closest'])assert.equal(inventoryShortcut({...event,target:{[key]:key==='closest'?()=>({}):true}},ready),false);
 for(const key of ['metaKey','ctrlKey','shiftKey','altKey','repeat'])assert.equal(inventoryShortcut({...event,[key]:true},ready),false);
});

test('INV01: quick inventory and Escape return focus to the caller without moving Cindy or closing the room',async()=>{
 const f=setup();try{
  enter(f,'atelier');let sceneFocus=0;
  f.host.focusScene=()=>sceneFocus++;
  const doc=f.document,p=panel(f),inventory=doc.querySelector('#inventoryQuick'),start={...f.host.player};
  inventory.focus();inventory.onclick();assert.equal(p.open,true);assert.equal(p.attrs['aria-labelledby'],'explorationHeading');
  assert.equal(inventory.attrs['aria-expanded'],'true');assert.equal(doc.activeElement.attrs['aria-label'],'Fermer l’inventaire');
  let prevented=0;p.events.cancel({preventDefault:()=>prevented++});await Promise.resolve();
  assert.equal(prevented,1);assert.equal(p.open,false);assert.equal(doc.activeElement,inventory);
  assert.equal(inventory.attrs['aria-expanded'],'false');assert.equal(f.explore.current.venueId,'atelier');
  f.explore.openInventory();click(p,'Fermer l’inventaire');await Promise.resolve();
  assert.equal(sceneFocus,1);assert.deepEqual(f.host.player,start);
  f.explore.openInventory();click(p,'Fermer l’inventaire');const other=doc.querySelector('#help');other.showModal();
  await Promise.resolve();assert.equal(sceneFocus,1,'do not steal focus from the newly opened dialog');
 }finally{f.finish();}
});

test('styled Virage path continues past a resident and reaches the real counter; catalogue still responds to the on-screen action',async()=>{
 const {drawPremiumCityRoom,premiumRoomPrimitives}=await import('../public/city-premium.js');
 const {createInteriorMotion}=await import('../public/interior-motion.js');
 const {layoutInteriorResidents}=await import('../interiors.mjs');
 const f=setup();try{
  let decor=0,catalogueOpened=0;
  f.host.styleRoomPrimitives=premiumRoomPrimitives;
  f.host.drawRoomDecor=(api,room)=>{drawPremiumCityRoom(api,room);decor++;};
  f.host.renderLibraryIllustrations=body=>{catalogueOpened++;body.append({textContent:'Illustration de test présente au catalogue',children:[],contains:()=>false});};
  openService(f,'bar','noor');enter(f,'bar');
  const room=f.explore.room,bar=room.hotspots.find(h=>h.id==='bar-counter'),actor=f.sim.residents.find(n=>n.id==='noor');
  const transit=createInteriorMotion({layoutResidents:layoutInteriorResidents,radius:.32});
  let arrival=transit.update({room,residents:[actor],dt:0});
  for(let i=0;i<900&&arrival[0]?.motionPhase!=='active';i++)arrival=transit.update({room,residents:[actor],dt:.05});
  assert.equal(arrival[0]?.motionPhase,'active');
  const route=[{x:0,z:room.spawn.z},{x:0,z:2},{x:0,z:-2},{x:0,z:bar.z},{x:bar.x,z:bar.z}];
  for(let i=1;i<route.length;i++)for(let s=1;s<=30;s++){
   const a=route[i-1],b=route[i],x=a.x+(b.x-a.x)*s/30,z=a.z+(b.z-a.z)*s/30;
   assert.equal(f.explore.canMove(x,z),true,'walkable room through actual engine');
   assert.ok(Math.hypot(x-arrival[0].x,z-arrival[0].z)>.48,'pedestrian lane avoids the resident at work');
  }
  Object.assign(f.host.player,{x:bar.x,z:bar.z,yaw:Math.atan2(bar.interactionAnchor.x-bar.x,-(bar.interactionAnchor.z-bar.z))});
  f.explore.tick(2,true);f.explore.interact();
  assert.match(panel(f).textContent,/Virage|Acheter/i,JSON.stringify([f.document.querySelector('#sceneAction').textContent,f.explore.focus, f.toasts]));
  enter(f,'bibliotheque');const h=f.explore.room.hotspots.find(p=>p.id==='library-image-terminal');
  Object.assign(f.host.player,{x:h.x-1,z:h.z,yaw:Math.PI/2});
  f.explore.tick(4,true);
  const touch=f.document.querySelector('#sceneAction');assert.equal(touch.hidden,false);touch.onclick();
  assert.match(panel(f).textContent,/Ordinateur du catalogue.*Illustration de test/);
  assert.equal(catalogueOpened,1);assert.ok(decor>=2);
 }finally{f.finish();}
});

test('INV03: a stale consume action from the suitcase cannot spend a second portion',()=>{
 const f=setup({survival:createSurvivalState()});try{
  const p=f.explore.recoveryPoints().find(q=>q.starter);
  Object.assign(f.host.player,{x:p.x,z:p.z-.75,yaw:Math.PI});
  f.explore.tick(1,true);f.explore.interact();
  f.explore.openLuggage('valise_depart');
  const put=findButton(f,'Mettre dedans · Pain aux céréales');assert.ok(put);
  put.onclick();put.onclick(); // The second activation must not transfer another unit.
  const pack=()=>f.explore.luggage.find(b=>b.id==='valise_depart').items.pain||0;
  assert.equal(pack(),2);
  const consume=findButton(f,'Manger · Pain aux céréales');assert.ok(consume);
  const meals=f.explore.snapshot().daily.meal;consume.onclick();consume.onclick();
  assert.equal(pack(),1);
  assert.equal(f.explore.snapshot().daily.meal,meals+1);
 }finally{f.finish();}
});

test('Café purchase is visible from its receipt and the main inventory even with an equipped suitcase',()=>{
 const saved={survival:{...createSurvivalState(),credits:40,inventory:{},needs:{...createSurvivalState().needs,food:40}},
  luggage:{version:1,bags:[{id:'valise_depart',model:'suitcase',owner:'cindy',items:{pain:1},location:{mode:'hand'}}]}};
 const f=setup(saved,true);let after;
 try{
  openService(f,'cafe','oscar');enter(f,'cafe');
  const till=f.explore.room.hotspots.find(h=>h.id==='food-register');
  Object.assign(f.host.player,{x:till.x,z:till.z});f.explore.openShop();
  const buy=buttons(panel(f)).find(b=>b.attrs['aria-label']?.includes('Acheter · Croissant des Aurores'));
  assert.ok(buy&&!buy.disabled);buy.onclick();
  assert.equal(f.explore.snapshot().survival.credits,37);
  assert.equal(f.explore.snapshot().survival.inventory.croissant_aurores,1);
  buy.onclick();assert.equal(f.explore.snapshot().survival.credits,37,'stale menu cannot charge twice');
  click(panel(f),'Voir dans mon inventaire');
  assert.match(panel(f).textContent,/Provisions dans tes poches.*Croissant des Aurores/);
  click(panel(f),'Prendre en main · Croissant des Aurores');assert.equal(f.explore.heldObject.id,'croissant_aurores');
  f.document.querySelector('#inventoryQuick').onclick();assert.match(panel(f).textContent,/Ton inventaire/);
  assert.match(panel(f).textContent,/Manger · Croissant des Aurores ×1/);
  assert.deepEqual(f.explore.snapshot().luggage.bags[0].items,{pain:1});
  after=JSON.parse(JSON.stringify(f.explore.snapshot()));
 }finally{f.finish();}
 const resumed=setup(after);
 try{
  resumed.explore.openInventory();
  click(panel(resumed),'Manger · Croissant des Aurores ×1');
  assert.equal(resumed.explore.snapshot().survival.inventory.croissant_aurores,0);
  assert.equal(resumed.explore.snapshot().survival.needs.food,70);
  assert.equal(resumed.explore.snapshot().survival.credits,37);
 }finally{resumed.finish();}
});
