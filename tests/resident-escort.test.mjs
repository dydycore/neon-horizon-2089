import {readFile} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createResidentEscort,createDeferredBarOutings,escortAvailability,escortDecision,escortIdea,readEscortRequest} from '../public/resident-escort.js';
import {createStreetTransitions} from '../public/street-transitions.js';
import {createInteriorMotion} from '../public/interior-motion.js';
import {sanitizeConversationMessages} from '../public/conversation-memory.js';
import {createPlayerGreetings} from '../public/player-greetings.js';
const resident=(extra={})=>({id:'iris',name:'Iris',personality:'Curieuse',x:0,z:0,height:1,heading:0,
 energy:70,hunger:33,toilet:20,social:65,plan:{key:'leisure',kind:'leisure',place:'jardin'},...extra});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
test('escort intents distinguish direction, stop and a contextual reason',()=>{
 assert.deepEqual(readEscortRequest('Est-ce que tu peux me suivre pour voir le jardin ?'),{kind:'follow',reason:true});
 assert.equal(readEscortRequest('Je te suis.').kind,'lead');
 assert.deepEqual(readEscortRequest('Peux-tu me guider pour trouver le jardin ?'),{kind:'lead',reason:true});
 assert.equal(readEscortRequest('Ne me suis pas.').kind,'stop');
 assert.equal(readEscortRequest('Je veux entrer chez toi.'),null);
});
test('motivation and trust help without overriding shift, fatigue, meeting or access',()=>{
 const n=resident(), req=readEscortRequest('Suis-moi');
 assert.ok(escortDecision(n,req,{trust:0}));
 assert.equal(escortDecision(n,{...req,reason:true},{trust:0}),'');
 assert.ok(escortDecision(resident({personality:'Réservée'}),{...req,reason:true},{trust:0}));
 assert.match(escortDecision(resident({plan:{kind:'work'}}),{...req,reason:true},{trust:100}),/poste/);
 assert.ok(escortAvailability(resident({energy:10})));
 assert.ok(escortAvailability(resident({plan:{...n.plan,meetingId:'m'}})));
 const engine=createResidentEscort();
 assert.equal(engine.start({actor:n,person:{x:10,z:10},kind:'follow',scene:'street'}),false);
});
test('voluntary lead waits, arrives, and never teleports across scene changes',()=>{
 const n=resident(), chosen={x:9,z:0,name:'Jardin des racines'};
 assert.equal(escortIdea(n,{trust:35,sequence:0,landmark:chosen}),null);
 const offer=escortIdea(n,{trust:35,sequence:1,landmark:chosen});assert.equal(offer.kind,'lead');
 const engine=createResidentEscort(),person={x:2,z:0};
 assert.equal(engine.start({actor:n,person,...offer,scene:'street'}),true);
 engine.tick({actor:n,person,scene:'street',dt:.1});
 assert.equal(engine.goal.x,9);
 engine.tick({actor:{...n,x:8},person,scene:'street',dt:.1});
 assert.equal(engine.active.waiting,true);assert.equal(engine.goal.x,8);
 assert.equal(engine.tick({actor:{...n,x:9},person:{x:8,z:0},scene:'street',dt:.1}).reason,'arrived');
 assert.equal(engine.start({actor:n,person,kind:'follow',scene:'street'}),true);
 assert.equal(engine.tick({actor:n,person,scene:'apartment',dt:.1,authorized:false}).reason,'scene');
 assert.equal(engine.goal,null);
});
test('paused escort does not progress; teleport or no safe advance releases the commitment',()=>{
 const n=resident(),engine=createResidentEscort(),person={x:3.5,z:0};
 assert.equal(engine.start({actor:n,person,kind:'follow',scene:'street'}),true);
 for(let i=0;i<250;i++)assert.equal(engine.tick({actor:n,person,scene:'street',dt:.1,enabled:false}),null);
 assert.equal(engine.active.elapsed,0);
 let result;
 for(let i=0;i<95;i++)result=engine.tick({actor:n,person,scene:'street',dt:.1,canStand:()=>false})||result;
 assert.equal(result.reason,'blocked');
 engine.start({actor:n,person,kind:'follow',scene:'street'});
 assert.equal(engine.tick({actor:n,person:{x:20,z:0},scene:'street',dt:.08}).reason,'lost');
 engine.start({actor:n,person,kind:'follow',scene:'street'});
 assert.equal(engine.tick({actor:{...n,plan:{kind:'work'}},person,scene:'street',dt:.08}).reason,'duty');
});
const wall={x:3,z:0,w:1,d:3};
const outsideWall=p=>Math.abs(p.x-wall.x)>=wall.w/2+.31-1e-6||Math.abs(p.z-wall.z)>=wall.d/2+.31-1e-6;
test('real sidewalk navigator goes around a fixture and resumes canonical route after escort',()=>{
 const n=resident(),actors=[n],native=createStreetTransitions({catalog:{buildings:[]},exactObstacles:()=>[wall]});
 let previous=n,walked=0;
 for(let i=0;i<260;i++){
  const [p]=native.update({residents:actors,escortGoal:{id:n.id,x:7,z:0},dt:.05});
  assert.ok(outsideWall(p));assert.ok(dist(p,previous)<=2.3*.05+1e-5);if(p.walking)walked++;previous=p;
 }
 assert.ok(previous.x>6.7);assert.ok(walked>48);assert.equal(n.x,0);
 for(let i=0;i<300;i++)[previous]=native.update({residents:actors,dt:.05});
 assert.ok(dist(previous,n)<.2);
});
test('real room navigator walks around furniture and leaves no duplicate actor on release',()=>{
 const n=resident(),room={id:'test',width:22,depth:18,exit:{x:-5,z:7},colliders:[wall],activityStations:[]};
 const native=createInteriorMotion({layoutResidents:rows=>rows.map(p=>({...p,x:0,z:0,activityPose:'idle'}))});
 const options={room,residents:[n],dt:.05};
 let [previous]=native.update(options),walked=0;
 for(let i=0;i<260;i++){
  const result=native.update({...options,escortGoal:{id:n.id,x:7,z:0}});
  assert.equal(result.length,1);
  const [p]=result;assert.ok(outsideWall(p));assert.ok(dist(p,previous)<=1.8*.05+1e-5);
  if(p.walking)walked++;previous=p;
 }
 assert.ok(previous.x>6.7);assert.ok(walked>48);
 for(let i=0;i<280;i++)[previous]=native.update(options);
 assert.ok(dist(previous,n)<.2);
});
test('an existing greeting can carry an opt-in invitation from an NPC, not a forced move',()=>{
 const n=resident({x:2}), engine=createPlayerGreetings({random:()=>0,warmup:0,poll:0,globalCooldown:0,individualCooldown:0,linger:.3});
 const guide={kind:'lead',landmark:{x:8,z:0,name:'Parvis'},text:'Tu veux me suivre jusqu’au Parvis ?'};
 const opts={enabled:true,scene:'street',player:{x:0,z:0},actors:[n],isMet:()=>true,isVisible:()=>true,canTalk:()=>true,
  relationship:()=>({trust:40}),escortOffer:(actor,params)=>escortIdea(actor,{...params,landmark:guide.landmark})&&guide};
 let offer;
 for(let i=0;i<160;i++){offer=engine.tick({...opts,time:i/10});if(offer?.escort)break;}
 assert.equal(offer?.escort,guide);
 assert.equal(engine.take(offer.id+1,n.id),null);
 assert.equal(engine.take(offer.id,n.id)?.escort.kind,'lead');
 assert.equal(n.x,2);
});

test('physical crossing refuses wrong door, distant resident, guided-only and pauses',()=>{
  const engine=createResidentEscort(),actor=resident({x:0}),person={x:1,z:0},door={x:2,z:0};
  const link={from:'street',to:'b:cafe',door,actor,person,location:{type:'venue',floor:0,venueId:'cafe',buildingId:'b'}};
  assert.ok(engine.start({actor,person,kind:'follow',scene:'street'}));
  assert.equal(engine.cross({...link,enabled:false}),false);
  assert.equal(engine.cross({...link,actor:{...actor,x:-3}}),false);
  assert.equal(engine.cross({...link,location:{...link.location,type:'apartment'}}),false);
  assert.equal(engine.cross({...link,location:{...link.location,floor:2}}),false);
  assert.equal(engine.cross(link),true);
  const next={scene:link.to,person:{x:0,z:7},dt:.1};
  for(let i=0;i<240;i++)assert.equal(engine.tick({...next,enabled:false}),null);
  assert.equal(engine.active.crossing.elapsed,0);
  assert.equal(engine.goal,null);
  assert.equal(engine.tick({...next,available:false}).reason,'duty');
  assert.ok(engine.start({actor,person,kind:'lead',scene:'street',landmark:{x:8,z:0}}));
  assert.equal(engine.cross(link),false);
});

test('a real public guide can resume after reload without a fake arrival or private access',async()=>{
 const {WALK_SPOTS}=await import('../public/walk-rituals.js');
 const {validEscortCheckpoint}=await import('../public/resident-escort.js');
 const [spot,p]=Object.entries(WALK_SPOTS)[0],landmark={...p,spot},scene='street';
 const actor=resident({x:p.x-3,z:p.z}), person={x:p.x-9,z:p.z}, first=createResidentEscort();
 assert.ok(first.start({actor,person:{x:p.x-4,z:p.z},kind:'lead',scene,landmark}));
 for(let i=0;i<10;i++)first.tick({actor,person,scene,dt:.1});
 assert.equal(first.active.waiting,true);
 const rules={known:id=>id===actor.id,knownSpot:key=>key===spot};
 const saved=JSON.parse(JSON.stringify(first.checkpoint(rules)));
 assert.deepEqual(Object.keys(saved).sort(),['id','kind','scene','seconds','spot','version']);
 const restored=createResidentEscort(),ctx={actor,person,scene,authorized:true,spotFor:key=>key===spot?landmark:null};
 assert.equal(restored.resume(saved,{...ctx,actor:null}),false);
 assert.equal(restored.resume(saved,{...ctx,authorized:false}),false);
 assert.equal(restored.resume(saved,{...ctx,scene:'building-1:apartment:iris'}),false);
 assert.equal(restored.resume(saved,{...ctx,actor:{...actor,plan:{kind:'work'}}}),false);
 assert.equal(validEscortCheckpoint({...saved,doorOverride:true},rules.known,rules.knownSpot),false);
 assert.ok(restored.resume(saved,ctx));
 assert.equal(restored.active.elapsed,saved.seconds);
 assert.equal(restored.tick({...ctx,dt:.1}),null);
 assert.equal(restored.active.waiting,true);
 assert.ok(dist(restored.goal,actor)<.01);
 assert.equal(restored.tick({...ctx,person:{x:p.x-6,z:p.z},dt:.1}),null);
 assert.equal(restored.tick({...ctx,actor:{...actor,x:p.x},person:{x:p.x-2,z:p.z},dt:.1}).reason,'arrived');
 assert.equal(restored.checkpoint(rules),null);
});

test('a named public guide waits on the original side for the matching door and only finishes together',async()=>{
 const {resolveGuideDoor}=await import('../public/resident-escort.js');
 const n=resident(),p={x:0,z:1},e=createResidentEscort(),d={x:3,z:1};
 const cafe={name:'Café des passages',aliases:['café'],x:3,z:1,doorTarget:{buildingId:'b',venueId:'cafe'}};
 assert.equal(readEscortRequest('Guide-moi au café.').kind,'lead');
 assert.equal(resolveGuideDoor('Guide-moi au café des passages.',[cafe]),cafe);
 assert.equal(resolveGuideDoor('Je vais à la cafétéria.',[cafe]),null);
 assert.equal(resolveGuideDoor('Au café.',[cafe,{name:'Café du coin',aliases:['café']}]).ambiguous,true);
 assert.ok(e.start({actor:n,person:p,scene:'street',kind:'lead',landmark:cafe}));
 const near={...n,x:3,z:1};
 assert.equal(e.tick({actor:near,person:{x:2,z:1},scene:'street',dt:.1}),null);
 assert.equal(e.active.atDoor,true);
 const link={from:'street',to:'b:cafe',actor:near,person:{x:2,z:1},door:d,location:{type:'venue',floor:0,buildingId:'b',venueId:'cafe'},arrival:{x:0,z:7}};
 assert.equal(e.cross({...link,location:{...link.location,venueId:'bar'}}),false);
 assert.equal(e.cross({...link,actor:{...near,x:1}}),false);
 assert.equal(e.cross(link),true);
 assert.equal(e.tick({actor:null,person:{x:0,z:7},scene:'b:cafe',dt:.1}),null);
 assert.equal(e.tick({actor:{...n,x:0,z:7,motionPhase:'arriving'},person:{x:0,z:7},scene:'b:cafe',dt:.1}),null);
 assert.equal(e.tick({actor:{...n,x:0,z:7,motionPhase:'active'},person:{x:0,z:7},scene:'b:cafe',dt:.1}).reason,'arrived');
});

test('a typo-heavy suggestion to go to a quieter garden asks the real escort lane',()=>{
 assert.deepEqual(readEscortRequest('va dans le jardin dans le fon d se splus trnquille'),{kind:'lead',garden:'near-garden',quiet:true,reason:true});
 assert.deepEqual(readEscortRequest('allons dans le fond du jardin des résonances, il y a trop de bruit'),{kind:'lead',garden:'east-resonance',quiet:true,reason:true});
 assert.equal(readEscortRequest('je connais le jardin des racines'),null);
});

test('the real garden request handler refuses an on-duty actor and starts movement for a free one',async()=>{
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const body=game.slice(game.indexOf('function answerEscort('),game.indexOf('async function sendMessage('));
 const run=(plan)=>{
  const escort=createResidentEscort(),actor=resident({id:'yuna',name:'Yuna',x:14.5,z:-32,plan}),
   landmark={x:18.8,z:-32,name:'le fond du Jardin des résonances',spot:'quiet-resonance'},
   player={x:14.6,z:-31.1},lines=[],ui={hidden:true,textContent:''};
  const deps={readEscortRequest,escortDecision,escortQuestion:null,escort,deferredBarOutings:createDeferredBarOutings(null,()=>true),renderNpcs:[actor],life:{get:()=>actor,minute:400},
   residentWithinReach:()=>true,explore:{indoors:false,escortAuthorized:()=>true,escortStorefronts:()=>[],escortScene:()=> 'street'},
   resolveGuideDoor:()=>null,requestedGardenEscort:()=>landmark,player,getRelationship:()=>({trust:90}),relationships:{},influence:{report:()=>null},
   escortCanStand:()=>true,finishEscort:()=>{},pendingEscort:null,escortBanner:ui,escortStatus:ui,escortDisposition:null,
   recordResidentLine:(_n,_q,line)=>lines.push(line),$:()=>({scrollTop:0,scrollHeight:0}),closeChat:()=>{},saveLife:()=>{},
  };
  const answer=new Function(...Object.keys(deps),body+';return answerEscort;')(...Object.values(deps));
  assert.equal(answer(actor,'va dans le jardin dans le fon d se splus trnquille'),true);
  return {escort,actor,player,lines,ui};
 };
 const onDuty=run({kind:'work',key:'work',place:'jardin'});
 assert.match(onDuty.lines[0],/ne peux pas quitter mon poste/);assert.equal(onDuty.escort.active,null);
 const free=run({kind:'leisure',key:'free',place:'jardin'});
 assert.match(free.lines[0],/fond du Jardin des résonances/);
 assert.equal(free.escort.active.id,'yuna');assert.equal(free.ui.hidden,false);
 free.escort.tick({actor:free.actor,person:free.player,scene:'street',dt:.1});
 assert.ok(free.escort.goal.x>free.actor.x,'the real escort controller now requests physical motion');
});

test('the typo-heavy Finn continuation chooses the player’s last garden topic without trusting a generated promise',()=>{
 const history=[{role:'user',content:'tu devrais aller la planter dasns le jardin'},{role:'assistant',content:'On part pour le Jardin des racines.'}];
 assert.deepEqual(readEscortRequest('ok alosn y ensemble',{history}),{kind:'lead',reason:true,garden:'racines'});
 assert.deepEqual(readEscortRequest('ok alosn y ensemble',{history:[history[1]]}),{kind:'lead',reason:false,needsDestination:true});
 assert.deepEqual(readEscortRequest('ok allons-y ensemble',{history:[{role:'user',content:'le Jardin des résonances ?'}]}),{kind:'lead',reason:true,garden:'east-resonance'});
});

test('Finn’s follow-up starts the real greenhouse escort only after approval and refuses a closed door',async()=>{
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const body=game.slice(game.indexOf('function answerEscort('),game.indexOf('async function sendMessage('));
 function run(open){
  const escort=createResidentEscort(),actor=resident({id:'finn',name:'Finn',x:5,z:-9,plan:{kind:'leisure',place:'jardin'}}),player={x:4.5,z:-8},
   target={x:6.28,z:-19.14,name:'Jardin des racines',aliases:['Serre des racines'],near:true,doorTarget:{buildingId:'building-28',venueId:'jardin'}},lines=[];
  const deps={readEscortRequest,escortDecision,escortQuestion:null,escort,deferredBarOutings:createDeferredBarOutings(null,()=>true),histories:{finn:[
   {role:'user',content:'tu devrais aller la planter dasns le jardin'},
   {role:'assistant',content:'Je n’ai pas de graine à planter ici. Si tu veux voir les bacs, ils sont à la Serre des racines.'}
  ]},renderNpcs:[actor],life:{get:()=>actor,minute:800},residentWithinReach:()=>true,
   explore:{indoors:false,escortAuthorized:()=>true,escortScene:()=> 'street',escortStorefronts:()=>[target]},
   resolveGuideDoor:(text,doors)=>{assert.equal(text,'Serre des racines');return doors[0];},
   cityVenueOpenAt:()=>open,serviceCatalog:{},player,relationships:{},getRelationship:()=>({trust:80}),influence:{report:()=>null},
   escortCanStand:()=>true,pendingEscort:null,escortBanner:{},escortStatus:{},escortDisposition:null,
   recordResidentLine:(_n,_q,line)=>lines.push(line),$:()=>({scrollTop:0,scrollHeight:0}),closeChat:()=>{},saveLife:()=>{},
  };
  const answer=new Function(...Object.keys(deps),body+';return answerEscort;')(...Object.values(deps));
  assert.equal(answer(actor,'ok alosn y ensemble'),true);
  return {escort,lines,actor,player};
 }
 const closed=run(false);assert.equal(closed.escort.active,null);assert.match(closed.lines[0],/n’est pas accessible/);
 const open=run(true);assert.equal(open.escort.active.landmark.doorTarget.venueId,'jardin');
 assert.match(open.lines[0],/Jardin des racines/);
 open.escort.tick({actor:open.actor,person:open.player,scene:'street',dt:.1});
 assert.ok(open.escort.goal.z<open.actor.z,'Finn is given a real walking target');
});

test('Cindy’s exact safety questions and « alons y » resolve to the actual destination, not an invented guide',async()=>{
 const {neighbourhoodHelpIntent}=await import('../public/resident-escort.js');
 const {npcUnbackedEscort}=await import('../lore.mjs');
 const texts=['je veux quon arrter sdes mechante personne','il existe des police dans cet ville sa en prend de la vrais secutrite',
  'je pourais lui telephoner','je veux voir un vrais poilice','alons y'];
 const h=[];
 for(const [i,kind] of ['concern','desk','phone','desk','lead'].entries()){
  assert.equal(neighbourhoodHelpIntent(texts[i],{history:h}),kind);h.push({role:'user',content:texts[i]});
 }
 assert.deepEqual(readEscortRequest(texts.at(-1),{history:h.slice(0,-1)}),{kind:'lead',venue:'police',reason:true});
 assert.equal(neighbourhoodHelpIntent('alons y',{history:[{role:'assistant',content:'Suivez-moi vers le poste.'}]}),null);
 assert.equal(npcUnbackedEscort('Suivez-moi, c’est juste là, à deux portes.'),true);
});
test('local game chat opens a real guide route: stays together at the café exit and walks to the correct public door',async()=>{
 const {neighbourhoodHelpIntent}=await import('../public/resident-escort.js');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const source=game.slice(game.indexOf('function answerEscort('),game.indexOf('async function sendMessage('));
 const origin='building-1:venue:cafe',target={x:7,z:3,name:'Poste de quartier',doorTarget:{buildingId:'building-9',venueId:'police'}};
 const roomExit={x:0,z:4},finalApproach={...roomExit,exitTarget:true,streetTarget:target,name:target.name};
 const n=resident({id:'iris',name:'Iris',x:0,z:0,activityPose:'sit-social'}),player={x:0,z:1};
 const lines=[],banners=[],engine=createResidentEscort(),history={iris:[]};
 const status={staffPresentIds:[],staffBusyIds:[],venueOpen:true};
 const push=(_n,txt,line)=>{lines.push(line);history.iris.push({role:'user',content:txt},{role:'assistant',content:line});};
 let closed=0,stood=0,open=true;
 const host={append:()=>{},scrollHeight:0,scrollTop:0};
 const deps={night:false,readEscortRequest,neighbourhoodHelpIntent,escortDecision,escortQuestion:null,escort:engine,renderNpcs:[n],npcs:[n],
  life:{get:()=>n,minute:900},residentWithinReach:()=>true,escortCanStand:()=>true,
  explore:{indoors:true,seated:true,standUp(){stood++;return true;},escortAuthorized:()=>true,escortScene:()=>origin,escortVenueRoute:v=>v==='police'?finalApproach:null,residentLocations:()=>({})},
  serviceCatalog:{},getVenueServiceStatus:()=>status,npcName:id=>id,cityVenueOpenAt:()=>open,influence:{report:()=>null},getRelationship:()=>({trust:70}),relationships:{},histories:history,
  player,recordResidentLine:push,$:()=>host,actionButton:(s,f)=>({s,f}),closeChat(){closed++;},saveLife(){},pendingEscort:null,
  escortBanner:{},escortStatus:{set textContent(x){banners.push(x);}},escortDisposition:null};
 const chat=new Function(...Object.keys(deps),source+';return handleNeighbourhoodHelp;')(...Object.values(deps));
 assert.equal(chat(n,'je veux quon arrter sdes mechante personne'),true);assert.match(lines.at(-1),/prends au sérieux/);
 assert.equal(chat(n,'je veux voir un vrais poilice'),true);assert.match(lines.at(-1),/pas d’équipe d’intervention policière/);
 assert.doesNotMatch(lines.at(-1),/plusieurs agents/);
 assert.equal(chat(n,'je pourais lui telephoner'),true);assert.match(lines.at(-1),/pas de numéro/);
 assert.equal(chat(n,'alons y'),true);assert.match(lines.at(-1),/On sort d’abord ensemble/);
 assert.equal(closed,1);assert.equal(stood,1);assert.ok(banners.length);
 engine.tick({actor:n,person:player,scene:origin,dt:.1});assert.equal(engine.goal.z,4);
 // Engine will not cross before the resident is physically at the exit.
 const link={from:origin,to:'street',actor:n,door:roomExit,person:{x:0,z:3},location:null};
 assert.equal(engine.cross(link),false);
 const reached={...n,...roomExit};engine.tick({actor:reached,person:{x:0,z:3},scene:origin,dt:.1});
 assert.equal(engine.active.atDoor,true);assert.equal(engine.cross({...link,actor:reached}),true);
 const outdoors={...n,x:4,z:3};engine.tick({actor:outdoors,person:{x:4,z:3.8},scene:'street',dt:.1});
 assert.equal(engine.goal.x,7);assert.equal(engine.active.landmark.doorTarget.venueId,'police');
 const wrongDoor={from:'street',to:'building-3:venue:bar',door:target,actor:{...n,...target},person:{x:6,z:3},location:{type:'venue',floor:0,buildingId:'building-3',venueId:'bar'},arrival:{x:0,z:7}};
 assert.equal(engine.cross(wrongDoor),false);
 assert.equal(engine.cross({...wrongDoor,to:'building-9:venue:police',location:{...wrongDoor.location,buildingId:'building-9',venueId:'police'}}),true);
 assert.equal(engine.tick({actor:{...n,x:0,z:7,motionPhase:'active'},person:{x:0,z:7},scene:'building-9:venue:police',dt:.1}).reason,'arrived');
 open=false;
 assert.equal(chat(n,'Guide-moi au poste de quartier'),true);
 assert.equal(closed,1);assert.match(lines.at(-1),/n’est pas accessible/);
});

test('Ilan routes « on y va enseble » to his real public itinerary, not to a model promise',async()=>{
 const {npcUnbackedEscort}=await import('../lore.mjs');
 const history=[
  {role:'user',content:'que ce que tuf ais'},
  {role:'assistant',content:'Je vais au Jardin des racines, à pied. J’aime bien cette balade !'},
  {role:'user',content:'on y va enseble'},
  {role:'assistant',content:'Avec plaisir ! Allons jusqu’au jardin à ton rythme.'}
 ];
 const itinerary={venue:'jardin',name:'Jardin des racines'};
 assert.deepEqual(readEscortRequest('on y va enseble',{history,itinerary}),{kind:'lead',reason:true,venue:'jardin'});
 assert.deepEqual(readEscortRequest('on y va enseble',{history}),{kind:'lead',reason:false,needsDestination:true});
 assert.deepEqual(readEscortRequest('on y va enseble',{history,itinerary:{venue:'bar',name:'Le Virage'}}),{kind:'lead',reason:false,needsDestination:true});
 assert.equal(readEscortRequest('je veux pas qu’on y va ensemble',{history,itinerary}),null);
 assert.ok(npcUnbackedEscort(history[3].content));
 assert.equal(npcUnbackedEscort(history[1].content),false);
 assert.equal(npcUnbackedEscort('Le sentier continue jusqu’au jardin.'),false);

 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const src=game.slice(game.indexOf('function answerEscort('),game.indexOf('async function sendMessage('));
 function run(plan,open){
  const actor=resident({id:'ilan',name:'Ilan',plan}),player={x:-1,z:0},engine=createResidentEscort();
  const destination={x:6,z:0,name:'Serre des racines',doorTarget:{buildingId:'building-28',venueId:'jardin'}};
  let closed=0;const lines=[],ui={hidden:true,textContent:''},calls=[];
  const deps={PLACES:{jardin:itinerary},histories:{ilan:history.slice(0,2)},readEscortRequest,escortDecision,escortQuestion:null,
   escort:engine,renderNpcs:[actor],life:{get:()=>actor,minute:892},player,residentWithinReach:()=>true,
   explore:{indoors:false,escortAuthorized:()=>true,escortScene:()=> 'street',escortVenueRoute:key=>{calls.push(key);return destination;}},
   cityVenueOpenAt:(catalog,key)=>{assert.equal(key,'jardin');return open;},serviceCatalog:{},
   getRelationship:()=>({trust:60}),relationships:{},influence:{report:()=>null},escortCanStand:()=>true,
   recordResidentLine:(_n,_t,line)=>lines.push(line),$:()=>({scrollTop:0,scrollHeight:0}),closeChat:()=>{closed++;},saveLife:()=>{},
   pendingEscort:null,escortBanner:ui,escortStatus:ui,escortDisposition:null};
  assert.equal(new Function(...Object.keys(deps),src+';return answerEscort;')(...Object.values(deps))(actor,'on y va enseble'),true);
  return {engine,actor,player,destination,lines,closed,ui,calls};
 }
 const blocked=run({kind:'leisure',place:'jardin'},false);
 assert.equal(blocked.closed,0);assert.equal(blocked.engine.active,null);assert.match(blocked.lines[0],/pas accessible/);
 const working=run({kind:'work',place:'jardin'},true);
 assert.equal(working.closed,0);assert.equal(working.engine.active,null);assert.match(working.lines[0],/quart/);
 const free=run({kind:'leisure',place:'jardin'},true);
 assert.equal(free.closed,1);assert.equal(free.ui.hidden,false);assert.deepEqual(free.calls,['jardin']);
 assert.match(free.ui.textContent,/Ilan te guide · Serre des racines/);
 assert.deepEqual(free.engine.active.landmark.doorTarget,free.destination.doorTarget);
 free.engine.tick({actor:free.actor,person:free.player,scene:'street',dt:.1});
 const nav=createStreetTransitions({catalog:{buildings:[]},exactObstacles:()=>[]});
 let pos=free.actor;
 for(let i=0;i<25;i++)[pos]=nav.update({residents:[free.actor],escortGoal:{id:'ilan',...free.engine.goal},dt:.05});
 assert.ok(pos.walking);assert.ok(pos.x>free.actor.x+.7);
});

test('ARCH-T03 / EXT-02: the guide waits for Cindy, then a live storefront closure interrupts the same objective without an arrival',async()=>{
 const {runInNewContext}=await import('node:vm');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const logic=game.slice(game.indexOf('function finishEscort('),game.indexOf("$('#escortStop').onclick"));
 const actor=resident({x:1,z:1}),person={x:0,z:1},events=[],lines=[],engine=createResidentEscort();
 const door={x:9,z:1,name:'Café des passages',doorTarget:{buildingId:'b',venueId:'cafe'}};
 let present=true,calls=0,saves=0,scene='street';
 const deps={pendingEscort:null,started:true,escort:engine,renderNpcs:[actor],life:{paused:false,minute:950,get:()=>actor},document:{hidden:false},chatNpc:null,airPlayer:null,
  player:person,walkRituals:{complete:e=>events.push(e)},godIntervention:{escortFinished(){}},escortBanner:{},escortStatus:{},escortDisposition:null,
  escortAvailability:()=>'',escortCanStand:()=>true,explore:{escortScene:()=>scene,escortAuthorized:()=>true,
   escortDestinationOpen:target=>{assert.equal(target.venueId,'cafe');calls++;return present;}},
  toast:s=>lines.push(s),saveLife:()=>saves++};
 const update=runInNewContext(logic+';updateEscort',deps);
 const start=()=>engine.start({actor,person,kind:'lead',scene,landmark:door});
 assert.ok(start());update(.1,false);assert.equal(engine.goal.x,9);
 actor.x=5.2;update(.1,false);assert.equal(engine.active.waiting,true);assert.equal(engine.goal.x,5.2);assert.match(deps.escortStatus.textContent,/t’attend/);
 person.x=3.6;update(.1,false);assert.equal(engine.active.waiting,false);assert.equal(engine.goal.x,9);
 present=false;const priorCalls=calls;deps.life.paused=true;
 update(.1,false);assert.equal(calls,priorCalls);assert.ok(engine.active);
 deps.life.paused=false;update(.1,false);
 assert.equal(engine.active,null);assert.equal(engine.goal,null);assert.equal(events[0].reason,'destination_closed');
 assert.match(lines[0],/Café des passages est fermé/);assert.doesNotMatch(lines[0],/montre le repère/);
 assert.equal(saves,1);update(.1,false);assert.equal(events.length,1);assert.equal(saves,1);
 present=true;assert.ok(start());actor.x=9;person.x=8;update(.1,false);
 assert.equal(engine.active.atDoor,true);assert.equal(engine.active.landmark.name,door.name);
 const link={from:'street',to:'b:cafe',actor,person,door,location:{type:'venue',floor:0,venueId:'cafe',buildingId:'b'},arrival:{x:0,z:7}};
 assert.equal(engine.cross({...link,location:{...link.location,venueId:'bar'}}),false);
 assert.equal(engine.cross(link),true);
 scene=link.to;person.x=0;person.z=7;actor.x=0;actor.z=7;actor.motionPhase='arriving';
 update(.1,false);assert.equal(events.length,1);
 actor.motionPhase='active';update(.1,false);
 assert.equal(events[1].reason,'arrived');assert.equal(events[1].scene,'b:cafe');
});

test('Tao keeps the fruit destination when Cindy says ok je te suis; a different named garden wins',()=>{
 const history=[
  {role:'user',content:'ile s tou le panier de fruit je ne le vois aps'},
  {role:'assistant',content:'Pas un panier : le fruit se cueille dans le bac partagé du Jardin des racines.'},
  {role:'user',content:'il est ou se jardin'},
  {role:'assistant',content:'Tu parles de qui ?'},
  {role:'user',content:'le jardin des racin est a quel endroit tu veux my contruire'},
  {role:'assistant',content:'Viens, je te montre le bac partagé où cueillir ton fruit.'}
 ];
 const target={kind:'lead',reason:true,venue:'jardin',object:'harvest_planter'};
 assert.deepEqual(readEscortRequest('ok je te suis',{history,itinerary:{name:'Jardin des résonances',venue:'wrong'}}),target);
 assert.deepEqual(readEscortRequest(history[4].content,{history:history.slice(0,4)}),target);
 assert.deepEqual(readEscortRequest('guide-moi au bac partagé du Jardin des racines'),target);
 assert.deepEqual(readEscortRequest('ok je te suis',{history:[...history,{role:'user',content:'plutôt le Jardin des résonances'}]}),{kind:'lead',reason:true,garden:'east-resonance'});
 assert.equal(readEscortRequest('ne me suis pas',{history}).kind,'stop');
});
test('a harvest escort continues from the actual doorway, and the guide and player must arrive at the bac',()=>{
 const e=createResidentEscort(),actor=resident({id:'tao',x:0,z:0}),person={x:0,z:1};
 const door={x:3.2,z:0},destination={...door,name:'Serre des racines',object:'harvest_planter',doorTarget:{buildingId:'b',venueId:'jardin'}};
 const inside={x:1.5,z:-5,name:'Bac de culture partagé',object:'harvest_planter'};
 const arrival={x:0,z:4},entryActor={...actor,...door};
 assert.ok(e.start({actor,person,scene:'street',kind:'lead',landmark:destination}));
 assert.equal(e.tick({actor:entryActor,person:{x:2,z:1},scene:'street',dt:.1}),null);
 assert.equal(e.active.atDoor,true);
 const scene='b:venue:jardin';
 assert.ok(e.cross({from:'street',to:scene,actor:entryActor,person:{x:2,z:1},door,location:{type:'venue',floor:0,buildingId:'b',venueId:'jardin'},arrival,insideTarget:inside}));
 assert.deepEqual(e.goal,{id:'tao',...arrival,arrival:true});
 const step=(pos,player)=>e.tick({actor:{...actor,...pos,motionPhase:'active'},person:player,scene,dt:.1});
 assert.equal(step(arrival,arrival),null,'door crossing is not evidence of arrival at the fruit');
 assert.equal(e.goal.z,inside.z);
 assert.equal(step({x:.5,z:0},{x:.5,z:1}),null);
 assert.equal(step(inside,{x:inside.x,z:inside.z+3}),null,'the player has not reached the planter');
 assert.equal(step(inside,{x:inside.x,z:inside.z+1.2}).reason,'arrived');
});

test('from the Lot des Rives, Tao walks to the actual greenhouse frontage at normal pace',async()=>{
 const {characters}=await import('../characters.mjs');
 const {PLACES}=await import('../simulation.mjs');
 const {buildInteriorCatalog,ensureSafeEntrances,streetDoorFor}=await import('../interiors.mjs');
 const {DIRECTOR_PLOTS}=await import('../public/city-director.js');
 const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const geometry=source.slice(source.indexOf('let seed=7814'),source.indexOf('const vertexSrc'));
 const colliders=new Function(geometry+';return colliders;')();
 const catalog=ensureSafeEntrances(buildInteriorCatalog(colliders,characters,PLACES,{streetFrontages:true,avenueHousing:true}));
 const greenhouse=catalog.buildings.find(b=>b.venueIds.includes('jardin')),door=streetDoorFor(greenhouse,'jardin');
 const lot=DIRECTOR_PLOTS.find(p=>p.name==='Lot des Rives');
 const actor=resident({id:'tao',x:lot.workX,z:lot.z-1.4});
 const person={x:actor.x,z:actor.z+.85};
 const landmark={name:'Serre des racines',object:'harvest_planter',doorTarget:{buildingId:greenhouse.id,venueId:'jardin'},x:door.x-Math.sin(door.yaw)*2.5,z:door.z+Math.cos(door.yaw)*2.5};
 const e=createResidentEscort(),street=createStreetTransitions({catalog});
 assert.ok(e.start({actor,person,kind:'lead',scene:'street',landmark}));
 let view=actor,walks=0;
 for(let i=0;i<380&&!e.active?.atDoor;i++){
  const result=e.tick({actor:view,person,scene:'street',dt:.1});
  assert.equal(result,null,'no interruption from a wrong or jammed destination');
  const next=street.update({residents:[actor],locations:{tao:null},dt:.1,escortGoal:{...e.goal,pace:2.15}}).find(n=>n.id==='tao');
  assert.ok(next&&Math.hypot(next.x-view.x,next.z-view.z)<.25,'no jump or teleport');
  if(next.walking)walks++;
  person.x+=next.x-view.x;person.z+=next.z-view.z;view=next;
 }
 assert.ok(walks>70&&e.active?.atDoor);
 assert.ok(Math.hypot(view.x-landmark.x,view.z-landmark.z)<.55);
});

test('greenhouse geometry gives the guide a walkable, interactive target at the shared planter',async()=>{
 const {characters}=await import('../characters.mjs');
 const {PLACES}=await import('../simulation.mjs');
 const {buildInteriorCatalog,ensureSafeEntrances,createInteriorRoom}=await import('../interiors.mjs');
 const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const geometry=source.slice(source.indexOf('let seed=7814'),source.indexOf('const vertexSrc'));
 const colliders=new Function(geometry+';return colliders;')();
 const catalog=ensureSafeEntrances(buildInteriorCatalog(colliders,characters,PLACES,{streetFrontages:true,avenueHousing:true}));
 const greenhouse=catalog.buildings.find(b=>b.venueIds.includes('jardin')),current={type:'venue',venueId:'jardin',floor:0};
 const room=createInteriorRoom(greenhouse,current,characters);
 const exploration=await readFile(new URL('../public/exploration.js',import.meta.url),'utf8');
 const code=exploration.slice(exploration.indexOf(' function escortObjectTarget('),exploration.indexOf(' function escortVenueRoute('));
 const canMove=(x,z)=>Math.abs(x)<room.width/2-.35&&Math.abs(z)<room.depth/2-.35&&!room.colliders.some(c=>Math.abs(x-c.x)<c.w/2+.29&&Math.abs(z-c.z)<c.d/2+.29);
 const resolve=new Function('current','room','canMove',code+';return escortObjectTarget;')(current,room,canMove);
 const target=resolve('harvest_planter'),item=room.hotspots.find(p=>p.objectId==='harvest_planter');
 assert.ok(target&&Math.hypot(target.x-item.x,target.z-item.z)<2.8);assert.equal(target.name,item.label);
 const n=resident({id:'tao'}),native=createInteriorMotion({layoutResidents:rows=>rows.map(p=>({...p,...room.spawn,activityPose:'idle'}))});
 const options={room,residents:[n],dt:.05};
 let [p]=native.update(options),walked=0;
 for(let i=0;i<270;i++){
  [p]=native.update({...options,escortGoal:{id:'tao',...target}});
  if(p.walking)walked++;
 }
 assert.ok(walked>25&&Math.hypot(p.x-target.x,p.z-target.z)<.55);
});

test('a known public address becomes a real guide offer only if the resident can go and the player accepts',async()=>{
 const {publicDirectionEscort,acceptsPublicDirectionEscort}=await import('../public/resident-escort.js');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const wiring=game.slice(game.indexOf('function presentPublicDirection('),game.indexOf('function playerRequestIntent('));
 const n=resident({id:'tao',name:'Tao'}),e=createResidentEscort();
 const door={x:11,z:1,name:'Café des reflets',doorTarget:{buildingId:'building-4',venueId:'cafe'}};
 const direction={text:'Le café est au 40.',confidence:'known',place:'cafe',row:{id:'venue:cafe',kind:'venue',label:'Café des reflets'}};
 const lines=[],buttons=[],host={append:b=>buttons.push(b)};
 let guide=new Function(...Object.keys({
  publicDirectionEscort, renderNpcs:null,life:null,escortDecision,explore:null,escort:null,chatNpc:null,
  publicGuideOffer:null,worldSession:null,airPlayer:null,residentWithinReach:null,escortCanStand:null,relationships:null,
  getRelationship:null,influence:null,recordResidentLine:null,$:null,actionButton:null,answerEscort:null,capabilityMap:null}),
  wiring+';return presentPublicDirection;')(
  publicDirectionEscort,[n],{get:()=>n,minute:900},escortDecision,{escortVenueRoute:()=>door,escortScene:()=> 'street',escortAuthorized:()=>true},e,n,
  null,{owned:true},false,()=>true,()=>true,{},()=>({trust:70}),{report:()=>null},
  (_,q,line)=>lines.push(line),()=>host,(label,click)=>({label,click}),
  (npc,txt,request)=>e.start({actor:npc,person:{x:0,z:1},scene:'street',landmark:request.venue==='cafe'?door:null,kind:request.kind}),()=>{});
 assert.equal(guide(n,'Où est le café ?',direction),true);assert.equal(e.active,null);
 assert.match(lines[0],/je peux te montrer le chemin/);assert.match(buttons[0].label,/Me guider/);
 buttons[0].click();assert.equal(e.active?.guideVenue,'cafe');
 assert.equal(publicDirectionEscort({...direction,row:{...direction.row,issue:'Fermé'}}),null);
 assert.equal(publicDirectionEscort({...direction,confidence:'none'}),null);
 assert.equal(publicDirectionEscort({...direction,row:{...direction.row,id:'apartment:cafe',kind:'apartment'}}),null);
 assert.equal(acceptsPublicDirectionEscort('ok je te suis'),true);
 assert.equal(acceptsPublicDirectionEscort('je ne veux pas te suivre'),false);
});


test('Inès does not agree to a drink during a real shift, and only a free resident starts the named bar route',async()=>{
 const invitation='ONV A AU BAR ENSEMBLEM',follow='JE TE SUIS';
 // Match the original typo exactly; unrelated or negated lines are still inert.
 assert.deepEqual(readEscortRequest(invitation),{kind:'lead',reason:true,venue:'bar',outing:true});
 assert.equal(readEscortRequest('Moi je ne veux pas aller au bar avec toi.'),null);
 assert.equal(readEscortRequest('Tu connais quelqu’un au bar ?'),null);
 assert.equal(readEscortRequest('« On va au bar ensemble »'),null);
 const history=[{role:'user',content:invitation},{role:'assistant',content:'Je suis encore de quart.'}];
 assert.deepEqual(readEscortRequest(follow,{history}),{kind:'lead',reason:true,venue:'bar',outing:true});
 assert.equal(readEscortRequest(follow,{history:[...history,{role:'user',content:'Changeons de sujet'}]}).venue,undefined);
 const {escortAvailability}=await import('../public/resident-escort.js');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const body=game.slice(game.indexOf('function answerEscort('),game.indexOf('async function sendMessage('));
 const run=(plan,input,open,thread=[...history],busy=false,barMemory=createDeferredBarOutings(null,id=>id==='ines'))=>{
  const escort=createResidentEscort(),actor=resident({id:'ines',name:'Inès',x:12,z:-30,plan}),player={x:12,z:-29},
   landmark={x:15,z:-29,name:'Le Virage',doorTarget:{buildingId:'building-1',venueId:'bar'}};
  const lines=[],ui={hidden:true},calls=[],replyHost=busy?{textContent:''}:null;
  const deps={readEscortRequest,escortAvailability,escortDecision,escortQuestion:null,escort,deferredBarOutings:barMemory,sanitizeConversationMessages,histories:{ines:thread},renderNpcs:[actor],life:{get:()=>actor,minute:720},
   residentWithinReach:()=>true,explore:{indoors:false,escortAuthorized:()=>true,escortVenueRoute:id=>(calls.push(id),landmark),escortScene:()=> 'street'},
   cityVenueOpenAt:()=>open,serviceCatalog:{},player,getRelationship:()=>({trust:90}),relationships:{},influence:{report:()=>null},
   escortCanStand:()=>true,pendingEscort:null,escortBanner:ui,escortStatus:ui,escortDisposition:null,
   recordResidentLine:(_n,_q,line)=>lines.push(line),$:()=>({scrollTop:0,scrollHeight:0}),closeChat:()=>{},saveLife:()=>{},
  };
  const answer=new Function(...Object.keys(deps),body+';return answerEscort;')(...Object.values(deps));
  assert.equal(answer(actor,input,null,replyHost),true);
  return {escort,lines,calls,replyHost};
 };
 const work={kind:'work',key:'work',place:'place'},free={kind:'leisure',key:'free',place:'place'};
 for(const line of [invitation,follow]){
  const active=run(work,line,true);
  assert.match(active.lines[0],/ne peux pas quitter mon poste/);
  assert.equal(active.escort.active,null);assert.deepEqual(active.calls,[]);
 }
 const closed=run(free,invitation,false);assert.equal(closed.escort.active,null);assert.match(closed.lines[0],/pas accessible/);
 const walking=run(free,invitation,true);assert.equal(walking.escort.active.id,'ines');assert.deepEqual(walking.calls,['bar']);assert.match(walking.lines[0],/Le Virage/);
 const thread=[];
 const pending=createDeferredBarOutings(null,id=>id==='ines');
 const during=run(work,invitation,true,thread,true,pending);
 assert.match(during.replyHost.textContent,/on reparle du verre au Virage/);
 assert.equal(thread.length,2);assert.equal(during.escort.active,null);
 const resumed=JSON.parse(JSON.stringify(thread));
 const saved=JSON.parse(JSON.stringify(pending.snapshot(720)));
 const restored=createDeferredBarOutings(saved,id=>id==='ines');
 const followAfterShift=run(free,follow,true,resumed,false,restored);
 assert.match(followAfterShift.lines[0],/avait parlé d’un verre/);
 assert.deepEqual(followAfterShift.calls,[]);assert.equal(followAfterShift.escort.active,null);
 const recalled=run(free,'On fait quoi pour le verre?',true,[],false,restored);
 assert.match(recalled.lines[0],/avait parlé d’un verre/);assert.equal(recalled.escort.active,null);
 const expired=run(free,follow,true,resumed,false,createDeferredBarOutings(null,id=>id==='ines'));
 assert.equal(expired.escort.active,null);assert.deepEqual(expired.calls,[]);
 assert.match(expired.lines[0],/pas un rendez-vous confirmé/);
 const confirmed=run(free,invitation,true,resumed,false,restored);
 assert.equal(restored.has('ines',720),false);
 const cancelled=run(free,'Laisse tomber le verre.',true,[],false,createDeferredBarOutings(saved,id=>id==='ines'));
 assert.equal(cancelled.lines[0],'D’accord, on laisse tomber le verre.');assert.equal(cancelled.escort.active,null);
 assert.equal(createDeferredBarOutings(saved,id=>id==='ines').has('ines',2160),false);
 assert.equal(confirmed.escort.active.id,'ines');
 const later=run(free,'Ça te dit de prendre un verre au Virage après ton quart?',true,[]);
 assert.equal(later.escort.active,null);assert.deepEqual(later.calls,[]);

});


test('a deferred outing is remembered after unrelated chat and a serialized reload, without starting a trip on a reminder',()=>{
 const invite='Ça te dit de prendre un verre au Virage après ton quart?';
 const work=resident({plan:{kind:'work',key:'work',place:'place'}});
 const request=readEscortRequest(invite);
 assert.equal(request?.outing,true);
 const later=escortAvailability(work,request);
 assert.match(later,/après mon quart/);
 const history=JSON.parse(JSON.stringify([
  {role:'user',content:invite},{role:'assistant',content:later},
  {role:'user',content:'Comment va la place?'},{role:'assistant',content:'Ça se passe bien.'}
 ]));
 assert.deepEqual(readEscortRequest('On fait quoi pour le verre?',{history}),{kind:'outing-memory',venue:'bar'});
 assert.equal(readEscortRequest('On fait quoi pour le verre?',{history:[]}),null);
 assert.equal(readEscortRequest('Je te suis',{history}).venue,undefined);
 assert.equal(readEscortRequest('« On fait quoi pour le verre? »',{history}),null);
 assert.equal(readEscortRequest('On fait quoi pour le verre?',{history:[...history,{role:'user',content:'Laisse tomber le verre.'}]}),null);
 assert.equal(readEscortRequest('On va au bar plus tard, pas maintenant.'),null);
});

test('reloading an expired deferred drink cannot convert a stale short reply into assent to leave',()=>{
 const invite='On va au bar ensemble';
 const history=JSON.parse(JSON.stringify([
  {role:'user',content:invite},
  {role:'assistant',content:escortAvailability(resident({plan:{kind:'work',key:'work',place:'place'}}),readEscortRequest(invite))}
 ]));
 const saved=createDeferredBarOutings({ines:600},id=>id==='ines');
 const hour=2040;
 const reloaded=createDeferredBarOutings(JSON.parse(JSON.stringify(saved.snapshot(hour))),id=>id==='ines');
 assert.equal(reloaded.has('ines',hour),false);
 for(const reply of ['Je te suis','On y va']){
  assert.deepEqual(readEscortRequest(reply,{history,deferredBar:reloaded.has('ines',hour)}),{kind:'outing-expired',venue:'bar'});
 }
 assert.equal(readEscortRequest(invite,{history,deferredBar:false}).venue,'bar');
});
