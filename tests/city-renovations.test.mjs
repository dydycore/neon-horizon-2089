import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityRenovations,validateRenovations} from '../public/city-renovations.js';
import {createCityProps} from '../public/city-props.js';
import {createCityDirector} from '../public/city-director.js';
import {createInteriorRoom,findResidentArrival,layoutInteriorResidents,residentInterior} from '../interiors.mjs';
import {createNeighbourLife} from '../public/neighbour-life.js';
import {lifePlan} from '../simulation.mjs';
const site=(venueId)=>({type:'venue',venueId,buildingId:venueId});
const actor=(id,venue,credits=40)=>({id,plan:{kind:'work',place:venue},credits,energy:99,hunger:10});
const clock=(sim,a,b,paused=false,locate=n=>site(n.plan.place))=>{for(let t=a*2;t<=b*2;t++)sim.advance({minute:t/2,elapsed:.5,locate,paused});};

test('observed work creates a saved thought; authority waits for money and resources, debits exactly once',()=>{
 const tao=actor('tao','cafe',13),residents=[tao],director=createCityDirector({residents});
 const social=createNeighbourLife({residents});
 let materials=0,installs=0,available=false;
 const hooks={residents,stock:()=>({materials}),prepare:()=>({ok:available,install:()=>installs++}),invest:director.investInvention,onEvent:e=>{
  if(e.kind==='thought')assert.ok(social.recordThought(e.actor,e.thought,e.minute,e.place));
 }};
 const m=createCityRenovations(hooks);
 clock(m,100,107);assert.equal(m.reports()[0].phase,'proposed');
 assert.equal(m.events()[0].reason,'money');assert.equal(tao.credits,13);
 assert.match(social.archive().rows[0].thoughts[0][1],/table d’appoint/);
 tao.credits=40;clock(m,107.5,112);assert.equal(m.events()[0].reason,'stock');
 materials=30;clock(m,112.5,117);assert.equal(m.events()[0].reason,'layout');
 available=true;clock(m,117.5,125);
 assert.ok(m.complete('cafe_table'));assert.equal(installs,1);assert.equal(tao.credits,36);assert.equal(director.capacityStatus().materials,33);
 assert.deepEqual(m.events().filter(e=>e.kind!=='later').map(e=>e.kind),['built','yes','thought']);
 const s=m.snapshot();assert.ok(validateRenovations(s,id=>id==='tao'));
 clock(createCityRenovations({...hooks,saved:s}),126,160);
 assert.equal(installs,1);assert.equal(tao.credits,36);
});

test('paused, closed, and remote time cannot create a finished window; next active shift can',()=>{
 const kael=actor('kael','fabrique'),residents=[kael],spends=[];
 const r=createCityRenovations({residents,stock:()=>({materials:30}),prepare:()=>({ok:true,install(){}}),
  invest:(n,amount,rest)=>{spends.push({n:n.id,amount,...rest});return true;}});
 clock(r,5,10,true);assert.equal(r.reports().length,0);
 clock(r,11,30,false,()=>site('cafe'));assert.equal(r.reports().length,0);
 kael.walking=true;clock(r,31,50);assert.equal(r.reports().length,0);kael.walking=false;
 clock(r,51,56);assert.equal(r.reports()[0].phase,'build');assert.equal(r.complete('fabrique_window'),false);
 r.advance({paused:true});r.advance({minute:960,locate:()=>site('fabrique')});assert.equal(r.complete('fabrique_window'),false);
 clock(r,960.5,975);assert.ok(r.complete('fabrique_window'));
 assert.deepEqual(spends,[{n:'kael',amount:12,reserve:12,materials:2}]);
});
test('café improvement uses the actual collider envelope and waits for an empty sweep',()=>{
 const current=site('cafe'),building={id:'cafe',venueIds:['cafe'],apartmentIds:[],label:'Café',floorCount:5};
 const room=createInteriorRoom(building,current),catalog={venueBuilding:{cafe:'cafe'}};
 let locked=false;const p=createCityProps({catalog,keepTablePlace:()=>locked});
 const base={current,room,minute:500,time:120,occupants:[],player:{x:0,z:7}};
 assert.ok(p.prepareRedesign({...base,check:true}).ok);
 assert.deepEqual(p.prepareRedesign({...base,player:{x:2.6,z:3.2}}),{ok:false,reason:'busy'});
 assert.deepEqual(p.prepareRedesign({...base,room:{...room,exit:{x:2.3,z:4}}}),{ok:false,reason:'layout'});
 const allowed=p.prepareRedesign(base);assert.ok(allowed.ok);allowed.install();locked=true;
 assert.ok(p.colliders(current,500,120).some(b=>b.id==='cafe-side-table-sweep'));
 const table=p.colliders(current,501,123).find(b=>b.id==='cafe-side-table');
 assert.equal(table.x,2.7);
 const restored=createCityProps({catalog,saved:p.snapshot(),keepTablePlace:()=>true});
 assert.equal(restored.colliders(current,600,200)[0].x,2.7);
});
test('actual shifts support both autonomous projects, even without Cindy in either room',()=>{
 const residents=[actor('tao','cafe',60),actor('kael','fabrique',70)];
 const catalog={buildings:['cafe','fabrique'].map(id=>({id,label:id,floorCount:5,venueIds:[id],apartmentIds:[]})),venueBuilding:{cafe:'cafe',fabrique:'fabrique'}};
 const cities=createCityDirector({residents});
 let renovation;
 const props=createCityProps({catalog,keepTablePlace:()=>renovation.complete('cafe_table')});
 renovation=createCityRenovations({residents,stock:cities.capacityStatus,invest:cities.investInvention,prepare(id,loc,{check}){
  const room=createInteriorRoom(catalog.buildings.find(b=>b.id===loc.buildingId),loc);
  if(id==='fabrique_window')return {ok:room.colliders.some(c=>c.w>15&&c.z< -9.8),install(){}};
  const occupants=layoutInteriorResidents(residents.filter(n=>n.plan.place===loc.venueId),room);
  return props.prepareRedesign({current:loc,room,check,occupants,minute:400});
 }});
 for(let t=280;t<700;t+=.5){
  for(const n of residents)n.plan=lifePlan(n.id,t);
  renovation.advance({minute:t,elapsed:.5,locate:n=>residentInterior(n,catalog)});
 }
 assert.ok(renovation.complete('cafe_table'),JSON.stringify(renovation.reports()));
 assert.ok(renovation.complete('fabrique_window'));
 assert.equal(cities.capacityStatus().materials,31);
});
test('teleport searches nearby free standing points without occupying a person or blocked wall',()=>{
 const actor={x:0,z:0,heading:0,id:'target'},peer={id:'peer',x:0,z:1.55};
 const p=findResidentArrival(actor,(x,z)=>x<=0&&z>=0,[peer]);
 assert.ok(p);assert.ok(Math.hypot(p.x,p.z)>=1.54&&Math.hypot(p.x-peer.x,p.z-peer.z)>=.78);
 assert.ok(Math.abs(Math.sin(p.yaw)*Math.hypot(p.x,p.z)+p.x)<1e-8);
 assert.equal(findResidentArrival(actor,()=>false,[peer]),null);
});
test('a closed bar cancels travel as a customer and preserves work and legitimate refuge routes',()=>{
 const visitor=actor('kael','bar',40);
 const director=createCityDirector({residents:[visitor],venueOpenAt:p=>p==='bar'?false:true});
 const go={key:'evening',day:0,kind:'leisure',place:'bar',label:'Va au bar'};
 const before=director.route(visitor,go,800);
 assert.notEqual(before.place,'bar');assert.equal(before.stage,'closed-venue');assert.equal(before.settledBreak,true);assert.match(before.label,/fermé/);
 if(before.outdoor)assert.ok(before.streetPoint.x>0,'a backup outing does not block the west-side facade');
 assert.equal(director.route(visitor,{...go,key:'bar-work',kind:'work'},800).place,'bar');
});

test('Zara can adopt a suggestion but competing orders cannot overwrite her contract or colour',()=>{
 const zara=actor('zara','vetements',60),cora=actor('cora','vetements',60),residents=[zara,cora];
 const director=createCityDirector({residents});
 let owner='zara',installs=0;
 const hooks={residents,stock:director.capacityStatus,prepare:()=>({ok:true,install:()=>installs++}),invest:director.investInvention,owns:id=>id===owner};
 let sim=createCityRenovations(hooks);
 assert.deepEqual(sim.choosePaint({requester:'cora',tone:'cuivre',minute:100}),{ok:false,reason:'owner'});
 assert.equal(sim.paintStatus(),null);
 assert.ok(validateRenovations(sim.snapshot(),id=>residents.some(n=>n.id===id)));
 assert.equal(sim.choosePaint({requester:'player',adoptedBy:'zara',tone:'prune',minute:100}).ok,true);
 clock(sim,100,108);
 assert.equal(sim.paintStatus().phase,'build');
 assert.equal(sim.paint(),null);
 assert.deepEqual(sim.choosePaint({requester:'cora',tone:'jade',minute:108}),{ok:false,reason:'owner'});
 assert.deepEqual(sim.choosePaint({requester:'zara',tone:'cuivre',minute:108}),{ok:false,reason:'busy'});
 owner='cora';clock(sim,108.5,122);assert.equal(installs,0);
 owner='zara';sim=createCityRenovations({...hooks,saved:sim.snapshot()});
 clock(sim,124,149);
 assert.equal(sim.paint().label,'Prune électrique');
 assert.equal(zara.credits,44);assert.equal(cora.credits,60);assert.equal(director.capacityStatus().materials,32);
 assert.equal(installs,1);
 assert.match(sim.reports()[0].latest.note,/Prune électrique/);
 assert.equal(sim.events().filter(e=>e.kind==='refused').length,3);
 const after=createCityRenovations({...hooks,saved:JSON.parse(JSON.stringify(sim.snapshot()))});
 clock(after,150,174);
 assert.equal(after.paint().label,'Prune électrique');
 assert.equal(installs,1);
});

test('the selected tone actually changes the rear wall geometry without changing its identity or collisions',async()=>{
 const {PAINTS}=await import('../public/city-renovations.js');
 const place={id:'vestiaire',venueIds:['vetements'],apartmentIds:[],floorCount:4,label:'Vestiaire'};
 const draw=opts=>{
  const room=createInteriorRoom(place,site('vetements'),[],opts),boxes=[];
  room.draw({box:(...args)=>boxes.push(args),cylinder(){},sphere(){}});
  return {room,wall:boxes.find(b=>b[0]===0&&b[2]===-10.15&&b[3]===16)};
 };
 const base=draw(),after=draw({vestiairePaint:PAINTS.prune});
 assert.ok(base.wall&&after.wall);
 assert.deepEqual(after.wall[6],PAINTS.prune.wall);
 assert.notDeepEqual(base.wall[6],after.wall[6]);
 assert.equal(after.room.id,base.room.id);
 assert.deepEqual(after.room.colliders,base.room.colliders);
});

test('Kaël’s window repair neither advances nor debits while his real position is outside the Fabrique',async()=>{
 const {readFile}=await import('node:fs/promises');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const routes=game.slice(game.indexOf('const locateNeighbour='),game.indexOf('function ambitionLocation('));
 const wire=game.match(/renovation\.advance\(\{minute:life\.minute,elapsed,locate:\w+,paused:life\.paused\}\)/)?.[0];
 assert.ok(routes&&wire);
 const n=actor('kael','fabrique'),people=[n],loc=site('fabrique'),spends=[];
 const director=createCityDirector({residents:people});
 const hooks={residents:people,stock:director.capacityStatus,prepare:()=>({ok:true,install(){spends.push('installed');}}),invest:director.investInvention};
 let renovation=createCityRenovations(hooks),view={kind:'room',loc};
 const tick=new Function('life','elapsed','renovation','residentInterior','explore',routes+';'+wire);
 const run=(first,last)=>{for(let minute=first;minute<=last;minute+=.5)
  tick({minute,paused:false},.5,renovation,()=>loc,{residentLocator:()=>view});};
 run(100,106);
 assert.equal(renovation.reports()[0].phase,'build');
 const before=renovation.snapshot(),balance=n.credits,stock=director.capacityStatus().materials;
 view={kind:'street',position:{x:6,z:-37},waiting:true};run(106.5,115);
 view={kind:'transit'};run(115.5,119);
 assert.deepEqual(renovation.snapshot(),before);
 assert.equal(n.credits,balance);assert.equal(director.capacityStatus().materials,stock);
 renovation=createCityRenovations({...hooks,saved:JSON.parse(JSON.stringify(before))});
 view={kind:'room',loc};run(119.5,145);
 assert.equal(renovation.complete('fabrique_window'),true);
 assert.deepEqual(spends,['installed']);
 assert.equal(n.credits,balance-12);assert.equal(director.capacityStatus().materials,stock-2);
});
