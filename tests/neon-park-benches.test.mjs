import test from 'node:test';
import assert from 'node:assert/strict';
import {createStreetTransitions} from '../public/street-transitions.js';
const bench=(name,x)=>({id:name,spaceId:'west',x,z:3,yaw:0,seatHeight:.48,approach:{x,z:1.8}});
const fixtures=[{x:0,z:3,w:2.2,d:.9},{x:4,z:3,w:2.2,d:.9}];
const pause={key:'park-quiet',kind:'leisure',place:'jardin',parkPause:true,pocketPark:'west'};
const npc=(id,x,z=0,plan=pause)=>({id,x,z,walking:false,route:[],destination:{x,z},plan});
const run=opts=>createStreetTransitions({catalog:{buildings:[]},parkSeats:[bench('a',0),bench('b',4)],crowdRelief:true,exactObstacles:()=>fixtures,...opts});
const positions=(scene,ids)=>scene.filter(n=>ids.includes(n.id)).map(n=>[n.id,n.x,n.z,n.activityPose,n.seatId]);
test('residents reserve unique benches and sit only after walking on a clear final approach',()=>{
 const engine=run(),actors=[npc('one',0),npc('two',4),npc('extra',8)];
 const tick=(more={})=>engine.update({residents:actors,dt:.2,...more});
 let scene=tick(),one=scene.find(n=>n.id==='one');
 assert.equal(one.seatId,'a'); // IDs arbitrate shared scarcity, independently of input ordering.
 assert.notEqual(one.activityPose,'sit-social');assert.equal(one.walking,true);
 for(let i=0;i<45;i++)scene=tick();
 const seated=scene.filter(n=>n.activityPose==='sit-social');
 assert.equal(seated.length,2);assert.equal(new Set(seated.map(n=>n.seatId)).size,2);
 assert.ok(seated.every(n=>n.z===3&&n.seatHeight===.48));assert.equal(actors[0].z,0);
});
test('pausing holds presentation, a seated player owns their seat, and changed routes release',()=>{
 const engine=run(),subjects=[npc('one',0),npc('two',4)];
 const tick=(options={})=>engine.update({residents:subjects,dt:.2,playerSeatId:'a',playerPosition:{x:0,z:3},...options});
 let rows=tick({paused:true});assert.equal(rows.some(n=>n.seatId),false);
 for(let i=0;i<38;i++)rows=tick();
 assert.equal(rows.some(n=>n.seatId==='a'),false);
 const who=rows.find(n=>n.seatId==='b');assert.equal(who.activityPose,'sit-social');
 const before=positions(rows,['one','two']);assert.deepEqual(positions(tick({paused:true}),['one','two']),before);
 const changed=subjects.find(n=>n.id===who.id);changed.plan={kind:'work',key:'late',place:'marche'};
 assert.equal(tick({playerPosition:{x:4,z:1.8}}).find(n=>n.id===who.id).seatId,'b','does not stand onto the player');
 rows=tick();
 assert.equal(rows.find(n=>n.id===who.id).seatId,undefined);
 assert.notEqual(rows.find(n=>n.id===who.id).activityPose,'sit-social');
});
test('travel, work and social visits are not mistaken for an arrived quiet pause',()=>{
 const engine=run(),n=npc('one',0);
 n.route=[{x:4,z:0}];n.walking=true;n.destination={x:4,z:0};
 assert.equal(engine.update({residents:[n],dt:.2})[0].seatId,undefined);
 n.route=[];n.walking=false;n.destination={x:0,z:0};
 for(const kind of ['social','work']){n.plan={...pause,kind};assert.equal(engine.update({residents:[n],dt:.2})[0].seatId,undefined);}
});

test('real quiet calendar visits walk into a garden with a reachable fixture-backed bench',async()=>{
 const {createStreetSpaces}=await import('../public/street-spaces.js');
 const {lifePlan}=await import('../simulation.mjs');
 const city=createStreetSpaces();
 const real=lifePlan('nami',1030,{parkPlans:true,pocketVisits:true});
 // Use the first of this resident's real quiet garden windows (when present).
 let plan=real.stage==='park-quiet'?real:null;
 for(let at=480;at<1320&&!plan;at++){
  for(const id of ['nami','finn','miko','yuna','jade','nova','orion','tess','vega','lyra']){
   const r=lifePlan(id,at,{parkPlans:true,pocketVisits:true});
   if(r.stage==='park-quiet'){plan=r;break;}
  }
 }
 assert.ok(plan?.pocketPark);const park=city.spaces.find(s=>s.id===plan.pocketPark);
 const p=plan.streetPoint;assert.ok(p.x>park.bounds.minX&&p.x<park.bounds.maxX&&p.z>park.bounds.minZ&&p.z<park.bounds.maxZ);
 const n=npc('nami',p.x,p.z,plan),engine=createStreetTransitions({catalog:{buildings:[]},parkSeats:city.seats,exactObstacles:()=>city.colliders,crowdRelief:true});
 let row;
 for(let i=0;i<65;i++)row=engine.update({residents:[n],dt:.2})[0];
 assert.equal(row.activityPose,'sit-social');
 const bench=park.seats.find(s=>s.id===row.seatId);assert.ok(bench);assert.equal(row.x,bench.x);assert.equal(row.z,bench.z);
});

test('an accepted escort releases a bench and starts actual walking when the approach is clear',()=>{
 const engine=run(),n=npc('one',0);let row;
 const tick=(extra={})=>engine.update({residents:[n],dt:.2,...extra})[0];
 for(let i=0;i<45;i++)row=tick();
 assert.equal(row.activityPose,'sit-social');
 const goal={id:'one',x:0,z:-4,pace:2.15};
 row=tick({escortGoal:goal,dt:.2,heldIds:['one']});
 assert.equal(row.activityPose,'sit-social','the conversation still owns the seat');
 row=tick({escortGoal:goal,playerPosition:{x:-1.6,z:1.6}});
 assert.equal(row.seatId,undefined,'closing chat permits a clear stand-up');
 assert.equal(row.walking,true);
 for(let i=0;i<35;i++)row=tick({escortGoal:goal,playerPosition:{x:-1.6,z:1.6}});
 assert.ok(row.z< -3.8);
 assert.equal(n.z,0,'the presentation walks instead of teleporting the authoritative resident');
});

test('ARCH-T02: the real chat releases a seated guide who walks toward the agreed landmark instead of following Cindy',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createResidentEscort,escortDecision,readEscortRequest,resolveGuideDoor}=await import('../public/resident-escort.js');
 const {createLifeSimulation}=await import('../simulation.mjs');
 const {characters}=await import('../characters.mjs');
 const {runInNewContext}=await import('node:vm');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const answer=game.slice(game.indexOf('function answerEscort('),game.indexOf('function patrolLine('));
 const close=game.slice(game.indexOf('function closeChat(){'),game.indexOf("$('#closeChat').onclick="));
 const sim=createLifeSimulation(characters,null,1000),n=sim.get('yuna');
 Object.assign(n,npc(n.id,0),{energy:72,hunger:22,toilet:12});
 const engine=run(),escort=createResidentEscort(),player={x:-1.6,z:1.6},landmark={name:'le fond du Jardin des résonances',x:0,z:-4};
 let row;
 const motion=(goal=null)=>engine.update({residents:[n],dt:.1,heldIds:n.held?[n.id]:[],
  escortGoal:goal?{...goal,pace:2.15}:null,playerPosition:player})[0];
 for(let i=0;i<80;i++)row=motion();assert.equal(row.activityPose,'sit-social');
 const oldSeat=row.seatId,lines=[],host={hidden:false,scrollTop:0,scrollHeight:0};
 sim.meet(n.id,{resume:true});n.heldInterior={old:true};
 const deps={chatNpc:n,chatLampOffer:null,escortQuestion:null,objectExchange:{open:false},chatDictation:{cancel(){}},holdChatDraft(){},
  shortChatExpires:0,residentActivityBeforeTalk:null,activityTurn:null,document:{body:{classList:{remove(){}}}},pendingEscort:null,escortDisposition:null,
  $:()=>host,readEscortRequest,escortDecision,escort,renderNpcs:[row],life:sim,player,escortBanner:{hidden:true},escortStatus:{},
  explore:{indoors:false,seated:false,escortScene:()=> 'street',escortAuthorized:()=>true,escortStorefronts:()=>[
   {name:'Jardin des racines',aliases:['jardin','Serre des racines'],x:8,z:2,near:true,issue:'inaccessible',doorTarget:{buildingId:'other',venueId:'jardin'}}
  ]},
  resolveGuideDoor,requestedGardenEscort:()=>landmark,residentWithinReach:()=>true,escortCanStand:()=>true,
  getRelationship:()=>({trust:75}),relationships:{},influence:{report:()=>null},saveLife(){},
  recordResidentLine:(_n,_t,line)=>lines.push(line)};
 const ask=runInNewContext(close+';'+answer+';answerEscort',deps);
 assert.ok(ask(n,'Guide-moi au fond du Jardin des résonances.'));
 assert.match(lines[0],/Je vais te montrer/);
 assert.equal(deps.chatNpc,null);assert.equal(host.hidden,true);assert.equal(n.held,false);assert.equal(n.heldInterior,undefined);
 assert.equal(escort.active.kind,'lead');assert.equal(escort.active.landmark.name,landmark.name);
 // Reinject a stale hold after consent: it must not produce invented motion,
 // and clearing it again must restore the same goal rather than the park plan.
 n.held=true;
 escort.tick({actor:row,person:player,scene:'street',dt:.1});
 assert.equal(motion(escort.goal).seatId,oldSeat);
 sim.release(n.id);
 let walked=0;
 for(let i=0;i<18;i++){
  const event=escort.tick({actor:row,person:player,scene:'street',dt:.1});
  assert.equal(event,null);
  row=motion(escort.goal);if(row.walking)walked++;
 }
 assert.equal(row.seatId,undefined);assert.notEqual(row.activityPose,'sit-social');
 assert.ok(walked>8);assert.ok(row.z<.9);assert.equal(n.plan.key,pause.key);
 assert.equal(escort.active.kind,'lead');assert.equal(escort.active.landmark.z,landmark.z);
 // Cindy standing still to the side was not the walking target.
 assert.ok(row.x>-.8);
 const before=row.z;let finished=null;
 player.z=-1.9;for(let i=0;i<60;i++){
  const event=escort.tick({actor:row,person:player,scene:'street',dt:.1});
  if(event){finished=event;break;}
  row=motion(escort.goal);
 }
 assert.equal(finished?.reason,'arrived');assert.equal(finished.landmark.name,landmark.name);assert.ok(row.z<before);
});

test('a garden conversation owns the pause until it ends, even if there is a free seat',()=>{
 const engine=run(),n=npc('one',0);
 const tick=(speaking)=>engine.update({residents:[n],dt:.2,publicRestHoldIds:speaking?[n.id]:[]})[0];
 for(let i=0;i<20;i++){
  const row=tick(true);
  assert.equal(row.seatId,undefined);assert.equal(row.walking,false);assert.equal(row.z,0);
 }
 const approach=tick(false);assert.equal(approach.seatId,'a');assert.ok(approach.walking);
 for(let i=0;i<25;i++){
  const row=tick(true);
  assert.equal(row.z,approach.z);assert.equal(row.walking,false);assert.notEqual(row.activityPose,'sit-social');
 }
 let row;
 for(let i=0;i<35;i++)row=tick(false);
 assert.equal(row.activityPose,'sit-social');assert.equal(row.seatId,'a');
 assert.equal(tick(true).activityPose,'sit-social','an already seated resident can keep talking without standing up');
});

test('an actual new route interrupts a bench approach even if the leisure plan key has not changed',()=>{
 const engine=run(),n=npc('one',0),tick=()=>engine.update({residents:[n],dt:.2})[0];
 assert.equal(tick().seatId,'a');
 Object.assign(n,{x:0,z:-1,walking:true,route:[{x:0,z:-4}],destination:{x:0,z:-4}});
 const row=tick();
 assert.equal(row.seatId,undefined);assert.ok(row.walking);assert.notEqual(row.activityPose,'sit-social');
});

test('another activity can hold a garden visitor without booking an unused bench',()=>{
 const engine=run(),n={...npc('one',0),busy:true};
 const tick=()=>engine.update({residents:[n],dt:.2})[0];
 assert.equal(tick().seatId,undefined);
 n.busy=false;
 assert.equal(tick().seatId,'a');
});
