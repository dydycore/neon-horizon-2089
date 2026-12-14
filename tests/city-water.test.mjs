import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityWater,validateCityWater} from '../public/city-water.js';
import {createRoofGarden} from '../public/roof-garden.js';
import {createSurvival} from '../public/survival.js';

test('the rooftop faucet shares a finite treated reserve with future fixtures',()=>{
 const water=createCityWater({version:1,raw:1,potable:2,drinks:[]});
 const roof=createRoofGarden(),bag=createSurvival({version:2,inventory:{eau:20}});
 const now={near:true,minute:600},irrigate=()=>water.draw('irrigation',()=>roof.apply('eau',now));
 assert.equal(water.draw('gourde',()=>bag.moveBagItem('eau',1)),false);
 assert.deepEqual(water.view(),{raw:1,potable:2});
 assert.ok(irrigate());assert.equal(irrigate(),false);
 assert.equal(water.draw('cafe',()=>true),false);
 water.advance(600,true);water.advance(680,true);water.advance(680,true);
 assert.deepEqual(water.view(),{raw:1,potable:0});
 water.advance(681,true);assert.deepEqual(water.view(),{raw:0,potable:1});
 assert.ok(water.draw('lavabo',()=>true));assert.equal(water.draw('gourde',()=>true),false);
 assert.equal(roof.view().inputs.eau.added,true);
 assert.ok(validateCityWater(water.snapshot()));
 assert.deepEqual(createCityWater(water.snapshot()).view(),{raw:0,potable:0});
});
test('refilling alone is not drinking, and daily drinking is tracked by character',()=>{
 const water=createCityWater(),bag=createSurvival({version:2});
 assert.ok(water.draw('gourde',()=>bag.moveBagItem('eau',1)));
 assert.deepEqual(water.hydration('player',600),{drank:0,goal:4,remaining:4});
 const action=bag.act({type:'consume',itemId:'eau'});
 assert.ok(action.ok);
 assert.ok(water.recordDrink('player',600));
 for(let i=0;i<4;i++)assert.ok(water.recordDrink('iris',600+i));
 assert.deepEqual(water.hydration('player',601),{drank:1,goal:4,remaining:3});
 assert.equal(water.hydration('iris',605).remaining,0);
 const restored=createCityWater(water.snapshot());
 assert.equal(restored.hydration('player',1439).drank,1);
 assert.equal(restored.hydration('player',1440).drank,0);
 assert.equal(restored.hydration('iris',1440).drank,0);
 assert.ok(restored.recordDrink('player',1440));assert.equal(restored.recordDrink('player',1439),false);
 assert.ok(validateCityWater(restored.snapshot(),id=>id==='iris'));
 assert.equal(validateCityWater(restored.snapshot(),()=>false),false);
});

test('residents do not drink in transit and return to their schedule after a witnessed sip',async()=>{
 const {createResidentWaterRounds}=await import('../public/city-water.js');
 const network=createCityWater({version:1,potable:1,raw:0,drinks:[]}),events=[];
 const round=createResidentWaterRounds(network,{onDrink:(id,minute)=>events.push([id,minute])});
 const iris={id:'iris',toilet:25,hunger:25,energy:70},nami={...iris,id:'nami'},base={kind:'leisure',day:0,key:'visit'};
 assert.equal(round.plan(iris,{...base,kind:'work'},860,true),null);
 assert.equal(round.plan(iris,{...base,meetingId:'met'},860,true),null);
 assert.equal(round.pace('iris',860),.9);
 assert.equal(round.pace('oscar',860),1);
 const plan=round.plan(iris,base,860,true);assert.equal(plan.place,'cafe');assert.equal(plan.waterDuty,true);
 assert.equal(round.plan(nami,base,860,true),null,'one real fixture, no simultaneous reservations');
 for(let t=0;t<20;t++)round.advance(861,.2,{active:true,at:()=>false});
 for(let t=0;t<20;t++)round.advance(861,.2,{active:false,at:()=>true});
 assert.equal(network.view().potable,1);
 assert.equal(network.hydration('iris',861).drank,0);
 for(let t=0;t<6;t++)round.advance(862,.25,{active:true,at:(id,key)=>id==='iris'&&key===plan.key});
 assert.equal(network.hydration('iris',862).drank,1);
 assert.deepEqual(events,[['iris',862]]);
 assert.equal(round.pace('iris',862),.96);
 assert.equal(round.plan(iris,base,862,true),null);
 assert.equal(round.plan(nami,base,862,true),null,'dry faucet must not create another errand');
});

test('all 50 residents retain one reusable bottle, and stored water is not consumption',async()=>{
 const {characters}=await import('../characters.mjs');
 const residents=characters.map(n=>n.id);
 assert.equal(residents.length,50);
 const water=createCityWater({version:1,raw:0,potable:2,drinks:[]},{residents});
 for(const id of residents)assert.deepEqual(water.bottle(id),{id:'gourde_reutilisable',name:'Gourde réutilisable',quantity:1,portions:0,capacity:2});
 assert.ok(water.fillBottle('iris'));assert.ok(water.fillBottle('iris'));
 assert.equal(water.hydration('iris',640).drank,0);assert.equal(water.bottle('iris').portions,2);
 assert.equal(water.fillBottle('nami'),false);assert.equal(water.fillBottle('player'),false);
 const snapshot=water.snapshot();assert.ok(validateCityWater(snapshot,id=>residents.includes(id)));
 const restored=createCityWater(snapshot,{residents});
 assert.ok(restored.sipBottle('iris',640));assert.ok(restored.sipBottle('iris',641));assert.equal(restored.sipBottle('iris',642),false);
 assert.equal(restored.bottle('iris').quantity,1);assert.equal(restored.hydration('iris',642).drank,2);
 assert.equal(restored.view().potable,0);
});

test('a refused drink cannot consume the network or leave a phantom portion in the bottle',()=>{
 const w=createCityWater({version:1,potable:1,raw:0,drinks:[['iris',3,2]]});
 assert.equal(w.drinkFromBottleOrTap('iris',600),false,'cannot write a drink before the last recorded day');
 assert.equal(w.drinkFromBottleOrTap('not-present',700),false);
 assert.equal(w.view().potable,1);
 assert.equal(w.bottle('iris').portions,0);
 assert.equal(w.hydration('iris',3*1440).drank,2);
 assert.equal(w.drinkFromBottleOrTap('iris',3*1440+640),true);
 assert.equal(w.view().potable,0);
 assert.equal(w.bottle('iris').portions,0);
 assert.equal(w.hydration('iris',3*1440+640).drank,3);
});

test('quatre points réels partagent la réserve sans double-réservation ni soif effacée en route',async()=>{
 const {createResidentWaterRounds}=await import('../public/city-water.js');
 const {characters}=await import('../characters.mjs');
 const ids=characters.map(c=>c.id),points=['cafe','bar','bibliotheque','cantine'],closed=new Set(),drinks=[];
 const w=createCityWater({version:1,raw:0,potable:3,drinks:[]},{residents:ids});
 const rounds=createResidentWaterRounds(w,{pilot:ids,outletFor:()=>points,outletOpen:p=>!closed.has(p),onDrink:(...e)=>drinks.push(e)});
 const residents=ids.map(id=>({id,toilet:25,hunger:30,energy:74})),leisure={kind:'leisure',key:'same',day:0};
 assert.equal(residents.length,50);
 const plan=residents.map(n=>rounds.plan(n,leisure,840,true));assert.equal(plan.filter(Boolean).length,4);
 assert.deepEqual(plan.slice(0,4).map(p=>p.place),points);
 closed.add('bar');
 for(let n=0;n<6;n++)rounds.advance(841,.25,{active:true,at:(id)=>id!==ids[2]});
 assert.equal(w.view().potable,1);assert.equal(w.hydration(ids[1],841).drank,0);assert.equal(w.hydration(ids[2],841).drank,0);
 assert.deepEqual(drinks.map(([id,,p])=>[id,p]),[[ids[0],'cafe'],[ids[3],'cantine']]);
 const other=rounds.plan(residents.at(-1),leisure,842,true);
 assert.equal(other.place,'cafe','un habitant hors pilote initial est admissible');
 for(let n=0;n<6;n++)rounds.advance(842,.25,{active:true,at:()=>true});
 assert.equal(w.hydration(ids[2],842).drank,1,'la première arrivée réelle boit le dernier volume disponible');
 assert.equal(w.hydration(ids.at(-1),842).drank,0,'la deuxième arrivée ne crée pas une portion fictive');
 assert.equal(w.view().potable,0);assert.equal(drinks.length,3);
});

test('les pauses d’eau rejoignent la véritable entrée au lieu du repère général du quartier',async()=>{
 const {createLifeSimulation,foodWorkVenue}=await import('../simulation.mjs');
 const {characters}=await import('../characters.mjs');
 const sim=createLifeSimulation(characters.filter(c=>c.id==='tao'),null,0,{startMinute:840,offlineCatchUp:false,openAvenue:true});
 const door={x:-9.61,z:-72.35};
 sim.installFoodWorkApproach(id=>id==='bar'?door:null);
 sim.installResidentDirections((n,b)=>({...b,kind:'errand',place:'bar',waterDuty:true,serviceInterior:true,outdoor:false,key:'eau:tao:840'}));
 sim.advance(1);
 assert.deepEqual(sim.get('tao').destination,door);
 assert.equal(foodWorkVenue({kind:'errand',place:'bar',waterDuty:false}),null);
 assert.equal(foodWorkVenue({kind:'errand',place:'home',waterDuty:true}),null);
});

test('une portion de réserve permet de boire plus tard sans rouvrir le robinet',async()=>{
 const {createResidentWaterRounds}=await import('../public/city-water.js');
 const w=createCityWater({version:1,raw:0,potable:26,drinks:[]}),ev=[];
 let place=null,open=true;
 const make=(network)=>createResidentWaterRounds(network,{outletOpen:()=>open,portablePlace:()=>place,onDrink:(...e)=>ev.push(e)});
 const rounds=make(w),npc={id:'iris',toilet:25,hunger:25,energy:70},base={kind:'leisure',key:'cafe'};
 const plan=rounds.plan(npc,base,630,true);assert.equal(plan.place,'cafe');
 for(let i=0;i<6;i++)rounds.advance(631,.25,{active:true,at:()=>true});
 assert.equal(w.hydration('iris',631).drank,1);
 assert.equal(w.bottle('iris').portions,1);
 assert.equal(w.view().potable,24);
 const saved=createCityWater(w.snapshot());open=false;
 const playback=make(saved);
 for(let i=0;i<12;i++)playback.advance(815,.25,{active:true});
 assert.equal(saved.hydration('iris',815).drank,1,'en transit, la gourde reste pleine');
 place='home';
 for(let i=0;i<5;i++)playback.advance(816,.25,{active:true});
 playback.advance(816,.25,{active:false});
 for(let i=0;i<5;i++)playback.advance(817,.25,{active:true});
 assert.equal(saved.bottle('iris').portions,1,'la pause a interrompu la gorgée');
 playback.advance(817,.25,{active:true});
 assert.deepEqual(ev.at(-1),['iris',817,'home',true,true]);
 assert.equal(saved.hydration('iris',817).drank,2);
 assert.equal(saved.bottle('iris').portions,0);
 assert.equal(saved.view().potable,24,'la portion transportée n’est pas débitée une seconde fois');
 for(let i=0;i<12;i++)playback.advance(817,.25,{active:true});
 assert.equal(saved.hydration('iris',817).drank,2);
});

test('le point d’eau du Refuge reprend la vraie fontaine avec une entrée et une pose libres',async()=>{
 const {createInteriorRoom,stationClear,layoutInteriorResidents}=await import('../interiors.mjs');
 const {foodWorkVenue}=await import('../simulation.mjs');
 const plan={kind:'errand',place:'place',waterDuty:true,serviceInterior:true};
 assert.equal(foodWorkVenue(plan),'place');
 assert.equal(foodWorkVenue({...plan,waterDuty:false}),null);
 const r=createInteriorRoom({id:'refuge-proof',name:'Refuge',x:0,z:0},{type:'venue',venueId:'place'},[]);
 const s=r.activityStations.find(x=>x.id==='place:water'),h=r.hotspots.find(x=>x.id==='refuge-water');
 assert.ok(s&&h&&stationClear(r,s));
 assert.deepEqual([s.x,s.z],[h.x,h.z]);
 const [n]=layoutInteriorResidents([{id:'iris',profile:{index:0},plan}],r);
 assert.equal(n.activityStationId,'place:water');
 assert.equal(n.activityPose,'drink-water');
});

test('une pause d’eau au travail reste dans le même lieu et ne progresse qu’au robinet',async()=>{
 const {createResidentWaterRounds}=await import('../public/city-water.js');
 const {foodWorkVenue}=await import('../simulation.mjs');
 const w=createCityWater({version:1,raw:0,potable:2,drinks:[]});
 const n={id:'iris',toilet:12,hunger:30,energy:66};
 const base={key:'quart:1',kind:'work',place:'cafe'};
 let present=false;
 const rounds=createResidentWaterRounds(w,{outletFor:()=> 'bar',workplaceFor:()=>present?'cafe':null});
 assert.equal(rounds.plan(n,base,630,true),null);
 present=true;
 assert.equal(rounds.plan(n,{...base,communityDuty:true},630,true),null,'un service communautaire non interruptible garde sa priorité');
 const task=rounds.plan(n,base,630,true);
 assert.equal(task.stage,'pause-eau-travail');assert.equal(task.place,'cafe');assert.equal(task.kind,'work');
 assert.equal(task.advancesCraft,false);assert.equal(task.exerciseBaseKey,base.key);assert.equal(foodWorkVenue(task),foodWorkVenue(base),'ne change pas son trajet extérieur de travail');
 for(let i=0;i<8;i++)rounds.advance(631,.25,{active:true,at:()=>false});
 assert.equal(w.view().potable,2);
 for(let i=0;i<6;i++)rounds.advance(632,.25,{active:true,at:(id,key,place)=>id===n.id&&key===task.key&&place==='cafe'});
 assert.equal(w.hydration(n.id,632).drank,1);assert.equal(w.view().potable,1);
 assert.equal(rounds.plan(n,base,633,true),null,'retour au quart normal');
});

test('au Café la pause du barista utilise son évier, jamais la fontaine des clients',async()=>{
 const {createCafeAuroresRoom}=await import('../cafe-aurores-room.mjs');
 const {layoutInteriorResidents,stationClear}=await import('../interiors.mjs');
 const r=createCafeAuroresRoom({id:'pause-quart'});
 const n={id:'oscar',profile:{index:0},plan:{kind:'work',place:'cafe',waterDuty:true}};
 const [worker]=layoutInteriorResidents([n],r);
 const [guest]=layoutInteriorResidents([{...n,id:'iris',plan:{...n.plan,kind:'errand'}}],r);
 assert.equal(worker.activityStationId,'cafe:10');assert.equal(worker.activityPose,'drink-water');
 assert.equal(guest.activityStationId,'cafe:water');
 assert.ok(stationClear(r,r.activityStations.find(s=>s.id==='cafe:10')));
});

test('les cuisines ont une vraie station de boisson, sans révéler ni relier les domiciles entre eux',async()=>{
 const {createInteriorRoom,stationClear,layoutInteriorResidents}=await import('../interiors.mjs');
 const {characters}=await import('../characters.mjs');
 for (const residentId of characters.map(c=>c.id)){
  const room=createInteriorRoom({id:'home-proof',apartmentIds:[residentId]},{type:'apartment',residentId},[]);
  const tap=room.hotspots.find(h=>h.id==='kitchen-water'),s=room.activityStations.find(s=>s.id==='home:kitchen-water');
  assert.ok(tap&&s&&stationClear(room,s),residentId);
  assert.deepEqual([s.x,s.z],[tap.x,tap.z]);
  const plan={kind:'errand',place:'home',waterDuty:true};
  assert.equal(layoutInteriorResidents([{id:residentId,profile:{index:0},plan}],room)[0].activityStationId,s.id);
 }
});

test('deux domiciles sont des postes distincts mais puisent dans la même réserve finie',async()=>{
 const {createResidentWaterRounds}=await import('../public/city-water.js');
 const w=createCityWater({version:1,potable:1,raw:0,drinks:[]}),p={kind:'leisure',key:'s',place:'home'};
 const n={id:'iris',energy:70,hunger:20,toilet:20},m={...n,id:'nami'};
 const rounds=createResidentWaterRounds(w,{homeOutletFor:n=>'home:'+n.id});
 const a=rounds.plan(n,p,630,true),b=rounds.plan(m,p,630,true);
 assert.equal(a.stage,'pause-eau-maison');assert.equal(b.place,'home');
 for(let i=0;i<6;i++)rounds.advance(631,.25,{active:true,at:(id,key,place)=>id==='iris'&&place==='home:iris'&&key===a.key});
 assert.equal(w.hydration('iris',631).drank,1);assert.equal(w.hydration('nami',631).drank,0);assert.equal(w.view().potable,0);
});

test('two public trips do not lock the tap before arrival or let two residents serve at once',async()=>{
 const {createResidentWaterRounds}=await import('../public/city-water.js');
 const ids=['iris','nami','orion'],w=createCityWater(null,{residents:ids}),events=[];
 const rounds=createResidentWaterRounds(w,{pilot:ids,allowPublicWait:true,onDrink:(id)=>events.push(id)});
 const people=ids.map(id=>({id,toilet:25,hunger:25,energy:70}));
 const base={kind:'leisure',key:'street'};
 const [first,second,full]=people.map(n=>rounds.plan(n,base,630,true));
 assert.equal(first.place,'cafe');assert.equal(second.place,'cafe');assert.equal(full,null);
 const tick=(at,times)=>{for(let i=0;i<times;i++)rounds.advance(631,.25,{active:true,at});};
 tick(id=>id==='nami',3);
 tick(()=>true,3);
 assert.deepEqual(events,['nami'],'a traveller cannot reserve another resident’s physical tap');
 tick(()=>true,5);
 assert.deepEqual(events,['nami'],'the next drink needs its own full duration');
 tick(()=>true,1);
 assert.deepEqual(events,['nami','iris']);
 assert.equal(w.hydration('orion',631).drank,0);
});

test('la pause d’eau préfère le lieu occupé et mesure les trajets aux vraies entrées',async()=>{
 const {nearestResidentWaterPoints,createResidentWaterRounds}=await import('../public/city-water.js');
 const points=['cafe','bar','place','cantine'],position={x:0,z:2};
 const approach=p=>({bar:{x:5,z:2},cafe:{x:12,z:2},place:{x:0,z:40}}[p]);
 assert.deepEqual(nearestResidentWaterPoints(points,{position,insideVenue:'cafe',approach}),['cafe','bar']);
 assert.deepEqual(nearestResidentWaterPoints(points,{position,approach}),['bar','cafe']);
 assert.deepEqual(nearestResidentWaterPoints(points,{position:null,approach}),[]);
 const w=createCityWater(null,{residents:['iris']});
 const round=createResidentWaterRounds(w,{outletFor:()=>nearestResidentWaterPoints(points,{position,insideVenue:'cafe',approach}),outletOpen:p=>p!=='cafe'});
 const npc={id:'iris',toilet:20,hunger:20,energy:75};
 assert.equal(round.plan(npc,{kind:'leisure',key:'pause'},630,true).place,'bar','un point déjà atteint mais fermé n’est jamais utilisé');
});

test('la fontaine du terminus rejoint le réseau sans bloquer le quai ni le retrait des livraisons',async()=>{
 const {createInteriorRoom,layoutInteriorResidents,stationClear}=await import('../interiors.mjs');
 const {foodWorkVenue}=await import('../simulation.mjs');
 const room=createInteriorRoom({id:'gare-proof',name:'Gare',x:0,z:0},{type:'venue',venueId:'gare'},[],{foodStations:true});
 const spot=room.activityStations.find(s=>s.id==='gare:water'),tap=room.hotspots.find(x=>x.id==='gare-water');
 assert.ok(spot&&tap&&stationClear(room,spot)&&tap.networkTap&&tap.publicFountain);
 assert.deepEqual([spot.x,spot.z],[tap.x,tap.z]);
 assert.ok(Math.abs(spot.x-room.exit.x)>=2.5,'la pose reste en dehors de l’axe de passage');
 const plan={kind:'errand',place:'gare',waterDuty:true,serviceInterior:true};
 assert.equal(foodWorkVenue(plan),'gare');
 const [resident]=layoutInteriorResidents([{id:'iris',profile:{index:0},plan}],room);
 assert.equal(resident.activityStationId,spot.id);
 assert.ok(room.activityStations.some(s=>s.kinds.includes('food-collect')&&stationClear(room,s)));
});

test('le Refuge donne un seul court délai après le seuil, jamais sur le trottoir ni au détriment du repas',async()=>{
 const {createResidentWaterRounds}=await import('../public/city-water.js');
 const w=createCityWater(null,{residents:['iris','nami','pavel','tao']});
 const present=new Set(),residents=['iris','nami','pavel','tao'].map(id=>({id,toilet:25,hunger:25,energy:75}));
 const rounds=createResidentWaterRounds(w,{pilot:residents.map(n=>n.id),allowPublicWait:true,outletFor:()=> 'place',insideRefuge:id=>present.has(id)});
 const base={kind:'leisure',key:'sortie'};
 const [iris,nami,pavel,tao]=residents;
 const i=rounds.plan(iris,base,630,true),n=rounds.plan(nami,base,630,true);
 present.add('iris');
 assert.equal(rounds.plan(nami,base,665,true),null);
 assert.equal(rounds.plan(iris,base,665,true).key,i.key);
 const before=w.view().potable;
 rounds.advance(666,.25,{active:true,at:()=>false});
 assert.equal(w.view().potable,before,'le seuil ne compte pas comme une gorgée');
 for(let j=0;j<6;j++)rounds.advance(666,.25,{active:true,at:(id,key)=>id==='iris'&&key===i.key});
 assert.equal(w.hydration('iris',666).drank,1);
 const p=rounds.plan(pavel,base,667,true),t=rounds.plan(tao,base,667,true);
 assert.ok(n&&p&&t);
 present.add('pavel');present.add('tao');
 assert.equal(rounds.plan(pavel,{...base,kind:'meal'},703,true),null);
 assert.equal(rounds.plan(tao,base,713,true).key,t.key);
 assert.equal(rounds.plan(tao,base,714,true),null,'aucune prolongation répétée');
 assert.equal(w.hydration('pavel',714).drank,0);assert.equal(w.hydration('tao',714).drank,0);
});

test('a late riser drinks after a real breakfast at home without skipping the meal',async()=>{
 const {createResidentWaterRounds}=await import('../public/city-water.js');
 const n={id:'romy',toilet:20,hunger:50,energy:76};
 const base={kind:'meal',place:'home',key:'0:breakfast|visit',day:0};
 const net=createCityWater(null,{residents:['romy']});
 let atHome=false,atTap=false;
 const water=createResidentWaterRounds(net,{pilot:['romy'],
  homeOutletFor:()=>atHome?'home:romy':null,outletOpen:p=>atHome&&p==='home:romy',outletFor:()=>[]});
 assert.equal(water.plan(n,base,920,true),null,'nothing was served and the resident is still outside');
 atHome=true;assert.equal(water.plan(n,base,921,true),null,'arrived does not mean eating');
 n.lastMealKey='old';n.hunger=49;assert.equal(water.plan(n,base,922,true),null,'old breakfast key is not proof');
 n.lastMealKey=base.key;assert.equal(water.plan(n,base,923,true),null,'keeps eating while hungry');
 n.hunger=35;const sip=water.plan(n,base,924,true);
 assert.equal(sip?.stage,'pause-eau-maison');assert.equal(sip?.place,'home');
 for(let i=0;i<6;i++)water.advance(924,.25,{active:true,at:()=>atTap});
 assert.equal(net.hydration('romy',924).drank,0);
 atTap=true;
 for(let i=0;i<6;i++)water.advance(925,.25,{active:true,at:(id,key,p)=>id==='romy'&&key===sip.key&&p==='home:romy'});
 assert.equal(net.hydration('romy',925).drank,1);
 assert.equal(net.view().potable,19);
 assert.equal(water.plan(n,base,926,true),null,'existing cooldown returns her to breakfast');
});

test('a paid meal away from home, sleep and hygiene cannot be overridden by a home water pause',async()=>{
 const {createResidentWaterRounds}=await import('../public/city-water.js');
 const net=createCityWater(null,{residents:['romy']});
 const n={id:'romy',toilet:20,hunger:35,energy:76,lastMealKey:'breakfast'};
 const water=createResidentWaterRounds(net,{pilot:['romy'],homeOutletFor:()=> 'home:romy',outletFor:()=> 'place'});
 for(const p of [{kind:'rest',place:'home'},{kind:'hygiene',place:'home'},{kind:'meal',place:'cantine'}])
  assert.equal(water.plan(n,{...p,key:'breakfast',day:0},924,true),null);
});

test('late-wake residents may drink before bed when awake at a physical late-night outlet',async()=>{
 const {createResidentWaterRounds}=await import('../public/city-water.js');
 const {residentEarlyHydration}=await import('../simulation.mjs');
 const ids=['romy','nova'],w=createCityWater(null,{residents:ids}),marks=[];
 const late={id:'romy',hunger:35,toilet:20,energy:75};
 const ordinary={...late,id:'nova'};
 const p={key:'gare-loisir',kind:'leisure',place:'gare',day:0};
 const rounds=createResidentWaterRounds(w,{pilot:ids,earlyHydration:residentEarlyHydration,outletFor:()=> 'gare',outletOpen:()=>true,onDrink:(...x)=>marks.push(x)});
 assert.equal(rounds.plan(late,p,149,true),null);
 assert.equal(rounds.plan(late,{...p,kind:'rest'},181,true),null,'never wake a sleeping resident to drink');
 assert.equal(rounds.plan(ordinary,p,181,true),null,'ordinary daylight schedule is unchanged');
 const care=rounds.plan(late,p,181,true);assert.equal(care?.place,'gare');
 for(let i=0;i<6;i++)rounds.advance(181,.25,{active:true,at:()=>false});
 assert.equal(w.hydration('romy',181).drank,0);
 for(let i=0;i<6;i++)rounds.advance(182,.25,{active:true,at:(id,key,place)=>id==='romy'&&key===care.key&&place==='gare'});
 assert.equal(w.hydration('romy',182).drank,1);assert.equal(marks.length,1);
 assert.equal(rounds.plan(late,p,700,true),null,'an earlier first slot does not add a fifth drink');
 assert.ok(rounds.plan(late,p,811,true),'second slot stays where it was');
});

test('one same-room water break can follow a real Cantine meal without preempting the shift',async()=>{
 const {createResidentWaterRounds}=await import('../public/city-water.js');
 const n={id:'romy',toilet:20,hunger:28,energy:70};
 const base={kind:'meal',place:'cantine',key:'0:meal|visit',day:0};
 let inRoom=false;
 const net=createCityWater(null,{residents:['romy']});
 const rounds=createResidentWaterRounds(net,{pilot:['romy'],outletFor:()=> 'place',
  mealOutletFor:()=>inRoom?'cantine':null,outletOpen:()=>true});
 assert.equal(rounds.plan(n,base,1160,true),null);
 n.lastMealKey=base.key;assert.equal(rounds.plan(n,base,1161,true),null,'a receipt in a different location is not sufficient');
 inRoom=true;
 const drink=rounds.plan(n,base,1162,true);assert.equal(drink?.place,'cantine');assert.equal(drink?.stage,'boire');
 assert.equal(rounds.plan(n,{kind:'work',place:'club_resonance',key:'shift-b',day:0},1163,true),null);
 for(let i=0;i<6;i++)rounds.advance(1163,.25,{active:true,at:()=>true});
 assert.equal(net.hydration(n.id,1163).drank,0,'the cancelled break cannot finish after the new shift');
 const wrong=createResidentWaterRounds(net,{pilot:['romy'],mealOutletFor:()=> 'place',outletFor:()=> 'place'});
 assert.equal(wrong.plan(n,base,1162,true),null,'the meal cannot be left for a different destination');
});

test('a higher-priority assignment releases the real water-round reservation without a phantom drink',async()=>{
 const {createResidentWaterRounds}=await import('../public/city-water.js');
 const {characters}=await import('../characters.mjs');
 const {createLifeSimulation}=await import('../simulation.mjs');
 const ids=['iris','nami'],net=createCityWater({version:1,raw:0,potable:4,drinks:[]},{residents:ids});
 const rounds=createResidentWaterRounds(net,{pilot:ids,outletFor:()=> 'cafe'});
 const life=createLifeSimulation(ids.map(id=>characters.find(n=>n.id===id)),null,1000,
  {startMinute:640,minutesPerSecond:1/60,openAvenue:true,offlineCatchUp:false});
 for(const n of life.residents)Object.assign(n,{held:false,busy:false,toilet:20,hunger:25,energy:75});
 let delivery=false;
 life.installResidentDirections((n,b,m)=>delivery&&n.id==='iris'?{...b,kind:'work',place:'gare',key:'tested-courier',advancesCraft:false}:
  rounds.plan(n,{kind:'leisure',place:'home',key:'test-break',day:b.day},m,true));
 const iris=life.get('iris'),nami=life.get('nami'),assigned=(id,key)=>life.get(id)?.plan?.key===key;
 life.advance(.25);
 assert.equal(iris.plan.waterDuty,true);
 assert.notEqual(nami.plan.waterDuty,true,'the same tap is already reserved');
 for(let i=0;i<5;i++)rounds.advance(life.minute,.25,{active:true,assigned,at:assigned});
 delivery=true;
 life.advance(.25);
 assert.equal(iris.plan.key,'tested-courier');
 rounds.advance(life.minute,.25,{active:true,assigned,at:assigned});
 life.advance(.25);
 assert.equal(nami.plan.waterDuty,true,'the former carrier relinquishes the abandoned tap');
 assert.equal(net.hydration('iris',life.minute).drank,0);
 assert.equal(net.view().potable,4);
 for(let i=0;i<6;i++)rounds.advance(life.minute,.25,{active:true,assigned,at:(id,key)=>id==='nami'&&assigned(id,key)});
 assert.equal(net.hydration('nami',life.minute).drank,1);
 assert.equal(net.view().potable,3);
});

test('a finished home meal replaces an obsolete public water detour with the actual kitchen tap',async()=>{
 const {createResidentWaterRounds}=await import('../public/city-water.js');
 const network=createCityWater({version:1,raw:0,potable:3,drinks:[]});
 const n={id:'iris',energy:72,toilet:15,hunger:54},notes=[];
 const rounds=createResidentWaterRounds(network,{outletFor:()=> 'cafe',
  homeOutletFor:()=> 'home:iris',onDrink:(...args)=>notes.push(args)});
 const old=rounds.plan(n,{kind:'leisure',key:'look-around'},630,true);
 assert.equal(old.place,'cafe');
 rounds.advance(631,.25,{active:true,at:()=>true});
 Object.assign(n,{lastMealKey:'actual-lunch',hunger:38});
 const home=rounds.plan(n,{kind:'meal',key:'actual-lunch',place:'home'},632,true);
 assert.equal(home.place,'home');assert.notEqual(home.key,old.key);
 for(let i=0;i<5;i++)rounds.advance(632,.25,{active:true,at:(_id,key,place)=>key===home.key&&place==='home:iris'});
 assert.equal(network.view().potable,3);
 rounds.advance(632,.25,{active:true,at:(_id,key,place)=>key===home.key&&place==='home:iris'});
 assert.deepEqual(notes,[['iris',632,'home:iris',false]]);
 assert.equal(network.view().potable,2);
});

test('a witnessed drink can wait briefly for treated rainwater without sending a second trip to the same tap',async()=>{
 const {createResidentWaterRounds}=await import('../public/city-water.js');
 const n={id:'iris',energy:72,toilet:15,hunger:30},drinks=[];
 const net=createCityWater({version:1,raw:0,potable:1,drinks:[]},{residents:['iris'],rainAt:m=>m===631?.6:0});
 const rounds=createResidentWaterRounds(net,{outletFor:()=> 'place',onDrink:(...args)=>drinks.push(args)});
 const base={kind:'leisure',key:'break',place:'home',day:0};
 const p=rounds.plan(n,base,630,true);
 assert.equal(p.place,'place');
 net.advance(630,true);
 for(let i=0;i<4;i++)rounds.advance(630,.25,{active:true,assigned:(_id,key)=>key===p.key,at:()=>true});
 assert.equal(net.draw('cafe',()=>true),true,'another real service draws the last treated portion first');
 net.advance(631,true);
 assert.deepEqual(net.view(),{raw:2,potable:0});
 assert.equal(rounds.plan(n,base,631,true)?.key,p.key,'the resident may wait briefly at their witnessed faucet');
 for(let i=0;i<6;i++)rounds.advance(631,.25,{active:true,at:()=>true});
 assert.equal(drinks.length,0);assert.equal(net.view().raw,2);
 net.advance(632,true);
 assert.equal(rounds.plan(n,base,632,true)?.key,p.key);
 for(let i=0;i<5;i++)rounds.advance(632,.25,{active:true,at:()=>true});
 assert.equal(drinks.length,0,'dry time is not credited toward the sip');
 rounds.advance(632,.25,{active:true,at:()=>true});
 assert.deepEqual(drinks,[['iris',632,'place',false]]);
 assert.equal(net.view().potable,0);
 assert.equal(net.hydration('iris',632).drank,1);
});

test('dry fountain grace does not admit someone in transit and expires without treatment',async()=>{
 const {createResidentWaterRounds}=await import('../public/city-water.js');
 const people=['iris','nami'].map(id=>({id,energy:72,toilet:15,hunger:30}));
 const [a,b]=people,base={kind:'leisure',key:'break',place:'home',day:0};
 const net=createCityWater({version:1,raw:2,potable:1,drinks:[]});
 const rounds=createResidentWaterRounds(net,{pilot:['iris','nami'],allowPublicWait:true,outletFor:()=> 'place'});
 const p=rounds.plan(a,base,630,true),q=rounds.plan(b,base,630,true);
 assert.ok(p&&q);assert.notEqual(p.key,q.key);
 const at=id=>id==='iris';
 rounds.advance(630,.25,{active:true,at});
 assert.ok(net.draw('cafe',()=>true));
 assert.equal(rounds.plan(b,base,631,true),null);
 rounds.advance(631,.25,{active:true,at});
 assert.equal(rounds.plan(a,base,633,true)?.key,p.key);
 assert.equal(rounds.plan(a,base,634,true),null);
 assert.equal(net.hydration('iris',634).drank,0);
 assert.deepEqual(net.view(),{raw:2,potable:0});
});

test('a resident already home after a plaza visit can drink before their next meal',async()=>{
 const {createResidentWaterRounds}=await import('../public/city-water.js');
 const net=createCityWater({version:1,raw:0,potable:1,drinks:[]},{residents:['diego']});
 let atHome=false;const out=[];
 const rounds=createResidentWaterRounds(net,{pilot:['diego'],outletFor:()=>['place'],
  homeOutletFor:()=>atHome?'home:diego':null,onDrink:(...a)=>out.push(a)});
 const base={kind:'social',place:'place',key:'0:social|visit',day:0};
 const n={id:'diego',toilet:20,hunger:30,energy:60,plazaFallback:'0:social',plan:{kind:'leisure',place:'home',homeTask:'personal'}};
 const before=rounds.plan(n,base,1355,true);
 assert.equal(before.place,'place','no kitchen service merely from the schedule');
 atHome=true;
 const pause=rounds.plan(n,base,1356,true);
 assert.equal(pause.stage,'pause-eau-maison');assert.equal(pause.place,'home');assert.notEqual(pause.key,before.key);
 n.plan=pause;
 assert.equal(rounds.plan(n,base,1356,true).key,pause.key);
 for(let t=0;t<6;t++)rounds.advance(1356,.25,{active:true,at:()=>false});
 assert.equal(net.hydration('diego',1356).drank,0);
 for(let t=0;t<8;t++)rounds.advance(1356,.25,{active:true,at:(_id,k,p)=>k===pause.key&&p==='home:diego'});
 assert.deepEqual(out,[['diego',1356,'home:diego',false]]);
 assert.equal(rounds.plan(n,{...base,meetingId:'a-b'},1356,true),null);
});
