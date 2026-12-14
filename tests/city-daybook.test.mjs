import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createLifeSimulation,lifePlan} from '../simulation.mjs';
import {createCityDaybook,validateCityDaybook,CITY_DAYBOOK_LIMITS} from '../public/city-daybook.js';
const plan=(key,kind,place,label=key)=>({key,kind,place,label});
const n={id:'nova',plan:plan('rest','rest','home')},peer={id:'iris',plan:plan('rest','rest','home')};
const ids=['nova','iris'];
const evt=(d,minute=80,day)=>d.report(n.id,{minute,day}).events;
test('actual departure, arrival and completed work, no fabricated morning when game opens',()=>{
 const actor={...n,x:0,z:0,project:0,workProgress:0},day=createCityDaybook({residents:[actor,peer]});
 day.observe({minute:60});assert.deepEqual(evt(day),[]);
 actor.plan=plan('shift','work','atelier');actor.route=[{x:3,z:0}];
 day.observe({minute:61});assert.deepEqual(evt(day),[],'blocked route did not leave yet');
 actor.x=.4;day.observe({minute:61.25});
 assert.deepEqual(evt(day).map(r=>r.kind),['depart']);
 day.observe({minute:62});actor.x=3;actor.route=[];
 day.observe({minute:63});day.observe({minute:63.01});
 actor.project=1;day.observe({minute:64});
 actor.project=2;day.observe({minute:65});
 assert.deepEqual(evt(day).map(r=>[r.kind,r.place,r.task]),[
  ['depart','atelier','work'],['arrive','atelier','work'],['activity','atelier','work'],['work_done','atelier','work'],['work_done','atelier','work']]);
 assert.equal(day.report(n.id,{minute:70}).current.status,'working');
});
test('actual food confirms only the matching plan mark; a failed meal is explicit after the slot',()=>{
 const actor={...n},day=createCityDaybook({residents:[actor]});day.observe({minute:15});
 actor.plan=plan('meal-one','meal','cafe','Repas prévu');actor.lastMealKey='earlier-meal';
 day.observe({minute:16});
 assert.equal(day.report(n.id,{minute:16}).current.status,'awaiting_meal');
 assert.ok(evt(day).every(r=>r.kind!=='meal'));
 actor.plan=plan('work','work','atelier');day.observe({minute:17});
 assert.deepEqual(evt(day).filter(r=>r.kind==='meal_unconfirmed').map(r=>r.place),['cafe']);
 actor.plan=plan('meal-two','meal','home');day.observe({minute:18});
 actor.lastMealKey='meal-two';day.observe({minute:18.1});day.observe({minute:18.8});
 assert.equal(day.report(n.id,{minute:18}).current.status,'ate');
 assert.deepEqual(evt(day).filter(r=>r.kind==='meal').map(r=>r.place),['home']);
 actor.plan=plan('night','rest','home');day.observe({minute:19});
 assert.equal(evt(day).filter(r=>r.kind==='meal_unconfirmed').length,1);
 const reloaded=createCityDaybook({residents:[actor],saved:day.snapshot()});
 const rows=reloaded.timeline({minute:19,category:'meals'});
 assert.deepEqual(rows.map(e=>[e.kind,e.place,e.minute]),[['meal','home',18],['meal_unconfirmed','cafe',17]]);
 assert.equal(rows[1].detail,'Créneau terminé sans repas confirmé');
 assert.equal(reloaded.timeline({minute:19}).filter(e=>e.kind==='meal_unconfirmed').length,1);
 assert.equal(reloaded.timeline({minute:19,category:'work'}).filter(e=>e.kind==='meal_unconfirmed').length,0);
});
test('small walks at the same activity do not become repeated departures or arrivals',()=>{
 const actor={...n},day=createCityDaybook({residents:[actor]});
 day.observe({minute:20});actor.plan=plan('park','leisure','jardin');actor.walking=true;day.observe({minute:21});
 actor.walking=false;day.observe({minute:22});
 actor.walking=true;day.observe({minute:23});assert.equal(day.report(actor.id,{minute:23}).current.status,'local_move');
 actor.walking=false;day.observe({minute:24});
 assert.deepEqual(evt(day).map(r=>r.kind),['depart','arrive','activity']);
});
test('pause, wall-time gap, hidden, re-open and rewind never reconstruct the missing itinerary',()=>{
 const actor={...n},day=createCityDaybook({residents:[actor]});day.observe({minute:15});
 actor.plan=plan('meal-one','meal','cafe');day.observe({minute:16});
 day.observe({minute:17,enabled:false});
 actor.plan=plan('work','work','atelier');day.observe({minute:18});
 actor.plan=plan('lunch','meal','cantine');actor.lastMealKey='lunch';day.observe({minute:80});
 assert.equal(day.report(n.id,{minute:80}).current.status,'ate');
 assert.deepEqual(evt(day).map(r=>r.kind),['activity']);
 actor.plan=plan('route','errand','marche'); actor.walking=true;
 day.observe({minute:81,discontinuous:true});day.observe({minute:81.25});day.observe({minute:78});
 assert.deepEqual(evt(day).map(r=>r.kind),['activity']);
 const again=createCityDaybook({residents:[actor],saved:JSON.parse(JSON.stringify(day.snapshot()))});
 actor.walking=false;again.observe({minute:82});
 assert.deepEqual(evt(again).map(r=>r.kind),['activity']);
});
test('forecasts of next work, destination home and activity stay separate from observations',()=>{
 const plans=(_,m)=>m<24?plan('work','work','atelier'):m<61?plan('break','meal','cantine'):m<83?plan('late','work','fabrique'):plan('sleep','rest','home');
 const actor={...n,plan:plan('active','errand','marche')};
 const day=createCityDaybook({residents:[actor],planAt:plans});day.observe({minute:21});
 const result=day.report(n.id,{minute:21});
 assert.equal(result.next.activity.minute,24);assert.equal(result.next.work.minute,61);assert.equal(result.next.work.place,'fabrique');
 assert.equal(result.next.home.minute,83);assert.equal(result.current.place,'marche');assert.deepEqual(result.events,[]);
});
test('planned appointments, monologues and repeat archive updates never become extra actual meetings',()=>{
 const day=createCityDaybook({residents:[n,peer]});
 const meeting={id:'outing-1',from:'nova',to:'iris',venue:'jardin',status:'planned',metAt:21};
 assert.equal(day.recordMeeting(meeting),false);assert.equal(day.recordMeeting({...meeting,status:'missed'}),false);
 const actual={...meeting,status:'met'};assert.equal(day.recordMeeting(actual),true);assert.equal(day.recordMeeting(actual),false);
 const row={minute:21,place:'jardin',people:ids,outcome:'active',lines:[['nova','Salut.']]};
 assert.equal(day.recordConversation(row),false);
 row.lines.push(['iris','Salut Nova.']);assert.equal(day.recordConversation(row),true);
 row.lines.push(['nova','Quel calme.']);assert.equal(day.recordConversation({...row,outcome:'complete'}),false);
 assert.deepEqual(evt(day).map(r=>[r.kind,...r.with]),[['meeting','iris'],['conversation','iris']]);
 assert.deepEqual(day.report('iris',{minute:21}).events.map(r=>r.with[0]),['nova','nova']);
 const snap=day.snapshot();assert.ok(!JSON.stringify(snap).includes('Salut Nova.'));
 assert.equal(createCityDaybook({residents:ids,saved:snap}).recordConversation(row),false);
});
test('recent day filters, snapshots bounded and malformed/unknown events ignored or import rejected',()=>{
 const day=createCityDaybook({residents:ids});
 const record=(minute,eventId,npcId='nova')=>day.record({npcId,minute,kind:'action',place:'atelier',eventId,detail:'A réparé un objet'});
 assert.equal(record(6,'no-one','unknown'),false);assert.equal(record(-1,'bad'),false);assert.equal(record(1e9,'bad'),false);
 assert.equal(day.record({npcId:'nova',minute:5,kind:'wish',eventId:'no'}),false);
 assert.equal(record(20,'first'),true);assert.equal(record(1450,'second'),true);assert.equal(record(2881,'third'),true);
 for(let i=0;i<130;i++)assert.equal(record(4320+i,'today:'+i),true);
 const current=4320+130;
 assert.deepEqual(day.report('nova',{minute:current}).days.map(r=>r.day),[4,3,2]);
 assert.equal(evt(day,current,4).length,CITY_DAYBOOK_LIMITS.events);assert.equal(day.snapshot().npcs.nova.length,CITY_DAYBOOK_LIMITS.events);
 const snap=day.snapshot();assert.equal(validateCityDaybook(snap,ids),true);
 assert.equal(validateCityDaybook(undefined,ids),true);
 assert.equal(validateCityDaybook({...snap,npcs:{unknown:snap.npcs.nova}},ids),false);
 assert.equal(validateCityDaybook({version:1,npcs:{nova:[{...snap.npcs.nova[0],with:['constructor']}]}},ids),false);
 assert.equal(validateCityDaybook({version:1,npcs:{nova:[{...snap.npcs.nova[0],minute:-5}]}},ids),false);
 assert.equal(createCityDaybook({residents:ids,saved:{version:1,npcs:{nova:[{minute:9,kind:'evil'}]}}}).report('nova',{minute:20}).events.length,0);
 const events=evt(day,current);events[0].kind='evil';assert.equal(evt(day,current)[0].kind,'action');
});
test('A played simulated day records actual activity for every one of the 50 living residents',()=>{
 const life=createLifeSimulation(characters,null,0,{offlineCatchUp:false,startMinute:450});
 const day=createCityDaybook({residents:life.residents,planAt:lifePlan});day.observe({minute:life.minute});
 for(let i=0;i<1440;i++){life.advance(1);day.observe({minute:life.minute});}
 assert.equal(life.residents.length,50);
 for(const actor of life.residents){
  const report=day.report(actor.id,{minute:life.minute});
  const events=report.days.flatMap(({day:date})=>day.report(actor.id,{minute:life.minute,day:date}).events);
  assert.ok(events.some(r=>r.task==='work'&&r.kind==='activity'),actor.id+' did not reach work');
  assert.ok(events.some(r=>r.kind==='meal'),actor.id+' did not have recorded meal');
  assert.ok(events.some(r=>r.place==='home'&&r.kind==='activity'),actor.id+' did not reach home');
  assert.ok(events.some(r=>r.kind==='depart')&&events.some(r=>r.kind==='arrive'),actor.id+' lacks actual movement');
 }
 assert.equal(validateCityDaybook(day.snapshot(),characters),true);
});

test('a visit actually accepted at the door is remembered only by its host after reload',()=>{
 const first=createCityDaybook({residents:['tao','ada']});
 assert.equal(first.lastDoorVisit('tao',541),null);
 assert.equal(first.recordDoorVisit('tao',541),true);
 assert.equal(first.recordDoorVisit('tao',541),false);
 const resumed=createCityDaybook({residents:['tao','ada'],saved:first.snapshot()});
 assert.deepEqual(resumed.lastDoorVisit('tao',1441),{minute:541});
 assert.equal(resumed.lastDoorVisit('ada',1441),null);
 assert.equal(resumed.lastDoorVisit('tao',540),null);
});

test('only a completed household task is recorded as such, once across reloads',()=>{
 const actor={...n,plan:{...plan('clean:1','leisure','home','Nettoie la cuisine'),homeTask:'clean'}};
 const options={locate:()=>({type:'apartment',residentId:'nova'})};
 let day=createCityDaybook({residents:[actor]});
 day.observe({minute:60,...options});
 assert.equal(day.report(actor.id,{minute:60,...options}).current.activity,'Nettoie la cuisine');
 assert.notEqual(day.report(actor.id,{minute:60,locate:()=>null}).current.status,'household');
 day.observe({minute:61,...options});
 assert.deepEqual(day.timeline({category:'domestic',minute:61}),[]);
 actor.homeRoutine={last:{id:'clean:1',minute:61,task:'clean'}};
 day.observe({minute:61.5,...options});
 assert.equal(day.timeline({category:'domestic',minute:62})[0].detail,'A terminé son ménage');
 day=createCityDaybook({residents:[actor],saved:day.snapshot()});
 day.observe({minute:62,...options});day.observe({minute:62.5,...options});
 assert.equal(day.timeline({category:'domestic',minute:62}).length,1);
 assert.equal(validateCityDaybook(day.snapshot(),['nova']),true);
});

test('live journal tells current verified room, street, and masked locations separately from a shift',()=>{
 const actor={...n,plan:plan('shift','work','atelier'),x:5,z:2,destination:{x:5,z:2},route:[]};
 const d=createCityDaybook({residents:[actor]});
 let view={kind:'street',position:{x:4,z:2},walking:false};
 const presence=()=>view, current=()=>d.report(actor.id,{minute:70,presence}).current;
 assert.deepEqual(current(),{status:'pending',activity:'Activité prévue · arrivée non confirmée',place:'street',task:'work',planLabel:'shift',movement:false,
  where:'Dans la rue',locationKind:'street',destination:'atelier',position:{x:4,z:2}});
 view={kind:'room',loc:{type:'venue',venueId:'cafe'},label:'Café vérifié'};
 assert.equal(current().where,'Café vérifié');assert.equal(current().place,'cafe');assert.equal(current().status,'pending');
 view={kind:'room',loc:{type:'venue',venueId:'atelier'},label:'Atelier réel'};
 assert.equal(current().status,'working');
 view={kind:'transit'};assert.equal(current().place,null);assert.equal(current().status,'traveling');
 view={kind:'unavailable'};assert.equal(current().place,null);assert.equal(current().status,'pending');
 view={kind:'private',label:'Adresse qui ne doit pas fuiter'};assert.equal(current().where,'Dans un lieu privé');
 assert.equal(current().place,null);assert.equal(current().status,'pending');
});
test('street at a venue anchor and the wrong actual room produce no inferred arrival or work',()=>{
 const actor={...n,x:5,z:2,destination:{x:5,z:2},route:[],project:0};
 const d=createCityDaybook({residents:[actor]});
 let view={kind:'street',position:{x:5,z:2}};
 const presence=()=>view,time=minute=>d.observe({minute,presence});
 time(60);
 actor.plan=plan('shift','work','atelier');time(61);actor.project++;time(62);
 view={kind:'room',loc:{type:'venue',venueId:'cafe'}};actor.project++;time(63);
 assert.deepEqual(evt(d),[]);
 view={kind:'room',loc:{type:'venue',venueId:'atelier'}};time(64);
 actor.project++;time(65);
 assert.deepEqual(evt(d).map(e=>[e.kind,e.minute,e.place]),[['arrive',64,'atelier'],['activity',64,'atelier'],['work_done',65,'atelier']]);
 view={kind:'private'};actor.project++;time(66);
 view={kind:'room',loc:{type:'venue',venueId:'atelier'}};actor.project++;time(67);
 assert.equal(evt(d).length,3);
 assert.equal(validateCityDaybook(d.snapshot(),[actor]),true);
});
test('public outdoor anchor can be reached, and own private home avoids revealing details',()=>{
 const actor={...n,x:3,z:2,destination:{x:3,z:2},route:[]};
 const d=createCityDaybook({residents:[actor]});
 let view={kind:'street',position:{x:0,z:2},walking:false};
 const presence=()=>view, sample=minute=>d.observe({minute,presence});
 sample(60);actor.plan=plan('park','leisure','jardin');sample(61);
 view.position={x:3,z:2};sample(62);
 assert.equal(d.report(actor.id,{minute:62,presence}).current.place,'street');
 assert.equal(d.report(actor.id,{minute:62,presence}).current.status,'present');
 view={kind:'private',ownHome:true,loc:{type:'apartment',residentId:actor.id},label:'Ne pas afficher'};
 actor.plan=plan('sleep','rest','home');sample(63);
 const c=d.report(actor.id,{minute:63,presence}).current;
 assert.equal(c.place,null);assert.equal(c.where,'Chez soi · lieu privé');assert.equal(c.status,'resting');
 assert.deepEqual(evt(d).map(e=>[e.kind,e.place]),[['arrive','jardin'],['activity','jardin'],['activity','home']]);
});

test('a physically reserved and occupied park bench counts as the actual pause, not an unfinished destination',()=>{
 const actor={...n,route:[],destination:{x:17.5,z:-32},plan:{key:'quiet',kind:'leisure',place:'jardin',parkPause:true,outdoor:true,pocketPark:'east-resonance'}};
 const d=createCityDaybook({residents:[actor]});
 let view={kind:'street',position:{x:20.5,z:-28.4},benchSeated:true,publicArea:{id:'east-resonance',label:'Jardin des résonances'}};
 const current=()=>d.report('nova',{minute:800,presence:()=>view}).current;
 assert.equal(current().status,'bench');assert.equal(current().where,'Jardin des résonances');
 assert.match(current().activity,/pause sur un banc/);
 view={...view,publicArea:{id:'west-mist',label:'Jardin des pluies lentes'}};
 assert.equal(current().status,'pending','a seat in another park is not proof of the planned pause');
});

test('GOD-T03: a witnessed private boundary is not a visit or a fault and contains no conversation',()=>{
 const book=createCityDaybook({residents:ids});
 assert.equal(book.recordPrivateVisitBoundary('unknown',660),false);
 assert.equal(book.recordPrivateVisitBoundary('nova',661),true);
 assert.equal(book.recordPrivateVisitBoundary('nova',664),false);
 const saved=book.snapshot();assert.ok(validateCityDaybook(saved,ids));
 const loaded=createCityDaybook({residents:ids,saved});
 const row=loaded.timeline({minute:680})[0];
 assert.equal(row.actor,'nova');assert.equal(row.detail,'A gardé son appartement privé. Aucune invitation donnée.');
 assert.equal('with' in row,false);
 assert.equal(loaded.lastDoorVisit('nova',680),null);
 assert.deepEqual(loaded.report('iris',{minute:680}).events,[]);
 assert.deepEqual(loaded.timeline({minute:8000}),[]);
});

test('GOD-T03: the choices view accepts only the genuine refusal observation, not an ordinary action or a visit',()=>{
 const book=createCityDaybook({residents:ids});
 assert.equal(book.record({npcId:'iris',minute:662,kind:'action',place:'home',detail:'A gardé son appartement privé. Aucune invitation donnée.',eventId:'unrelated-action'}),true);
 assert.equal(book.recordPrivateVisitBoundary('nova',661),true);
 assert.equal(book.recordDoorVisit('iris',663),true);
 const read=createCityDaybook({residents:ids,saved:book.snapshot()});
 assert.deepEqual(read.privateVisitBoundaries(660),[]);
 assert.deepEqual(read.privateVisitBoundaries(663),[{id:'nova',minute:661}]);
 assert.deepEqual(read.privateVisitBoundaries(12000),[]);
});

test('a witnessed public bathroom break never reports that the resident went home',()=>{
 const actor={...n,toilet:96,plan:plan('shift','work','bar')};
 let view={kind:'room',loc:{type:'venue',venueId:'bar'},label:'Bar Le Virage'};
 const presence=()=>view;
 const day=createCityDaybook({residents:[actor]});
 day.observe({minute:695,presence});
 actor.plan={...plan('urgent-bar','hygiene','bar','Prend une courte pause'),publicToilet:true};
 day.observe({minute:695.1,presence});
 const report=()=>day.report(actor.id,{minute:696,presence});
 assert.equal(report().current.activity,'Prend une courte pause');
 assert.equal(report().current.place,'bar');
 const pause=report().events.find(r=>r.kind==='activity'&&r.task==='hygiene');
 assert.equal(pause.detail,'Prend une courte pause');assert.equal(pause.place,'bar');
 view={kind:'unknown'};
 assert.equal(report().current.status,'pending');
 actor.plan=plan('home-break','hygiene','home');
 view={kind:'private',ownHome:true};
 day.observe({minute:696,presence});
 assert.equal(report().current.status,'at_home');
 assert.equal(report().current.activity,'Passe aux toilettes chez soi');
 assert.equal(report().events.filter(r=>r.kind==='activity').at(-1).detail,'Prend une pause à la maison');
});

test('the same public break label applies to an observed park stop without exposing the fixture',()=>{
 const actor={...n,toilet:96,plan:plan('park-walk','leisure','jardin'),destination:{x:26,z:-36}};
 const presence=()=>({kind:'street',publicArea:{id:'jardin',label:'Jardin'},position:{x:26,z:-36}});
 const day=createCityDaybook({residents:[actor]});
 day.observe({minute:700,presence});
 actor.plan={...plan('urgent-park','hygiene','jardin','Prend une courte pause au jardin'),parkToilet:true,outdoor:true};
 day.observe({minute:700.1,presence});
 const report=day.report(actor.id,{minute:700.2,presence});
 assert.equal(report.current.activity,'Prend une courte pause');assert.equal(report.current.place,'jardin');
 assert.equal(report.events.at(-1).detail,'Prend une courte pause');assert.equal(report.events.at(-1).place,'jardin');
});

test('a chore finished just before reloading is recovered at its original date without duplicating it',()=>{
 const actor={...n,plan:plan('after-midnight','rest','home'),homeRoutine:{last:{id:'home:h0:quiet:1',task:'tidy',minute:1439}}};
 const day=createCityDaybook({residents:[actor]});
 day.observe({minute:1440});
 assert.equal(day.report(actor.id,{minute:1440,day:2}).events.length,0);
 const [event]=day.report(actor.id,{minute:1440,day:1}).events;
 assert.equal(event.kind,'home_done');assert.equal(event.minute,1439);assert.equal(event.place,'home');
 const reloaded=createCityDaybook({residents:[actor],saved:day.snapshot()});
 reloaded.observe({minute:1440});
 assert.equal(reloaded.timeline({minute:1441,category:'domestic'}).length,1);
 assert.equal(validateCityDaybook(reloaded.snapshot(),[actor.id]),true);
 const later=createCityDaybook({residents:[actor]});
 later.observe({minute:1460});
 assert.deepEqual(later.timeline({minute:1460,category:'domestic'}),[]);
});
