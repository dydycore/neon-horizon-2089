import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createNeighbourhoodDispatch,validateNeighbourhoodDispatch,urgentPatrolCall,unverifiedPatrolClaim} from '../public/neighbourhood-dispatch.js';
import {neighbourhoodHelpIntent} from '../public/resident-escort.js';
import {createGodWorkshop,createGodInterventionAgent} from '../public/god-workshop.js';
import {createLifeSimulation} from '../simulation.mjs';
import {characters} from '../characters.mjs';
import {createCityPhone,personalDeviceQuestion,RESIDENT_PHONE_LINE} from '../public/city-phone.js';

const free={kind:'social',place:'cafe',day:0},ready=id=>({id,energy:90,hunger:10,toilet:10});
const direct='Peux-tu appeler des agents pour venir me parler?';
test('dispatch detects explicit requests and a contextual delay, not just an unhappy sentence',()=>{
 assert.equal(neighbourhoodHelpIntent(direct),'dispatch');
 assert.equal(neighbourhoodHelpIntent('pourquoi personne vient',{history:[{role:'user',content:direct}]}),'status');
 assert.equal(neighbourhoodHelpIntent('Je suis fâchée contre tout le monde.'),null);
 assert.ok(unverifiedPatrolClaim('J’ai appelé un agent pour toi, elle s’en vient.'));
 assert.ok(unverifiedPatrolClaim('La patrouille est en route.'));
 assert.equal(unverifiedPatrolClaim('La personne de service peut appeler quelqu’un.'),false);
});
test('the nearest available agent really gets a route; a priority call redirects and reassigns',()=>{
 const agents={ilan:ready('ilan'),kian:ready('kian'),nils:ready('nils')},rows=[],physicallyAtDesk=new Set();
 const d=createNeighbourhoodDispatch({readAgent:id=>agents[id],baseAt:id=>id==='kian'?{kind:'work'}:free,
  estimate:id=>({ilan:1,nils:12,kian:2})[id],deskOpen:()=>true,atDesk:id=>physicallyAtDesk.has(id),onChange:x=>rows.push(x)});
 assert.equal(d.request({clerk:'ines',minute:783,confirmed:true}),null,'simulation not active');
 d.tick({minute:783,active:true});
 assert.equal(d.request({clerk:'ines',minute:783,confirmed:false}),null);
 assert.equal(d.request({clerk:'ines',minute:783,confirmed:true}).agent,'ilan');
 assert.equal(d.plan(agents.ilan,free,783).place,'police');
 assert.equal(d.meet('ilan',783),false);
 assert.equal(urgentPatrolCall('ilan',784),true);
 d.tick({minute:784,active:true});
 assert.equal(d.plan(agents.ilan,free,784).place,'place');
 assert.equal(d.view().agent,'nils');assert.equal(d.plan(agents.nils,free,784).place,'police');
 assert.equal(d.plan(agents.kian,{kind:'work'},784),null);
 physicallyAtDesk.add('nils');d.tick({minute:784.23,active:true});
 assert.equal(d.view().state,'present');
 assert.equal(d.meet('ilan',784),false);
 assert.equal(d.meet('nils',784),true);
 assert.equal(d.meet('nils',784),false);
 assert.deepEqual(rows.map(r=>r.state),['waiting','enroute','enroute','present','met']);
 assert.ok(validateNeighbourhoodDispatch(d.snapshot(),id=>['ines','ilan','kian','nils'].includes(id)));
});
test('paused reload preserves a pending call; no eligible agent means wait, expire, and no fake conversation',()=>{
 const known=id=>['sora','ilan','nils','kian'].includes(id);
 const original=createNeighbourhoodDispatch({known,deskOpen:()=>true});
 original.tick({active:true,minute:800});original.request({clerk:'sora',minute:800,confirmed:true});
 const d=createNeighbourhoodDispatch({saved:original.snapshot(),known,deskOpen:()=>true});
 assert.equal(d.view().state,'waiting');
 d.tick({minute:9999,active:false});assert.equal(d.view().state,'waiting');
 d.tick({minute:869,active:true});assert.equal(d.view().state,'waiting');
 d.tick({minute:870,active:true});assert.equal(d.view().state,'expired');
 assert.equal(d.meet('nils',870),false);
});
test('actual route controller leaves the original coordinates, with no teleport or attendance invented',()=>{
 const actors=characters.filter(c=>['ilan','nils','kian'].includes(c.id));
 const life=createLifeSimulation(actors,null,0,{openAvenue:true,pocketVisits:true,startMinute:780,minutesPerSecond:1/60,offlineCatchUp:false});
 const d=createNeighbourhoodDispatch({readAgent:life.get,baseAt:life.calendarPlan,estimate:id=>id==='ilan'?0:100,deskOpen:()=>true,atDesk:()=>false});
 life.installResidentDirections(d.plan);d.tick({minute:life.minute,active:true});
 d.request({clerk:'sora',minute:life.minute,confirmed:true});
 const a=life.get('ilan'),p={x:a.x,z:a.z};life.advance(.1);
 assert.equal(a.plan.stage,'patrol-meeting');assert.equal(a.plan.place,'police');assert.ok(a.route.length>0);
 assert.ok(Math.hypot(a.x-p.x,a.z-p.z)<1);
 assert.equal(d.view().state,'enroute');assert.equal(d.meet(a.id,life.minute),false);
});
test('God records the gap and the dispatch, and only a verified contact closes the case',()=>{
 const w=createGodWorkshop(undefined,{known:id=>id==='sora'});
 const g=createGodInterventionAgent({workshop:w,isActive:()=>true,minute:()=>790});
 g.patrol('access','sora');assert.equal(w.list()[0].reason,'dispatch_access');
 g.patrol('waiting','sora');g.patrol('enroute','sora');g.patrol('present','sora');
 assert.equal(w.list()[0].proof,null);
 assert.equal(g.patrol('met','sora'),true);assert.equal(w.list()[0].proof,'patrol_contact');
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 assert.match(game,/stage==='patrol-meeting'&&view.kind==='room'&&view.loc\?\.venueId==='police'/);
 assert.match(game,/residentWithinReach\(n.id\)&&neighbourhoodDispatch\?\.meet/);
});

test('the exact reported spelling executes through the real send handler at a confirmed desk, without the model or an emergency',async()=>{
 const {getVenueServiceStatus}=await import('../services.mjs');
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const source=game.slice(game.indexOf('function patrolLine('),game.indexOf('function stopNeighbourAI()'));
 const old='Je ne peux pas les appeler directement pour toi, ce ne serait pas correct sans raison urgente.';
 const clerk={id:'sora',name:'Sora',plan:{kind:'work',place:'police'},held:true,route:[]};
 const location={sora:{type:'venue',venueId:'police'}};
 const open={id:'police',automated:false,windows:[{start:780,end:1150}],openingStarts:[780],
  roster:[{npcId:'sora',blocks:[{start:780,duration:370}]}],alwaysAvailable:[]};
 const agent=ready('ilan'),states=[];
 const dispatch=createNeighbourhoodDispatch({known:()=>true,readAgent:id=>id==='ilan'?agent:null,
  baseAt:()=>free,deskOpen:()=>true,atDesk:()=>false,onChange:r=>states.push(r.state)});
 dispatch.tick({minute:780,active:true});
 const notes=[],ui=[],history={sora:[{role:'assistant',content:old},{role:'user',content:'e parle a god'},{role:'assistant',content:'Je ne sais pas à qui tu fais référence.'}]};
 const host={append(el){ui.push(el);},querySelector:()=>null};
 const explore={current:{venueId:'police'},residentLocations:()=>location};
 const no=()=>false;
 const env={neighbourhoodHelpIntent,personalDeviceQuestion,RESIDENT_PHONE_LINE,cityPhone:createCityPhone(),chatNpc:clerk,histories:history,neighbourhoodDispatch:dispatch,
  npcName:id=>id==='ilan'?'Ilan':id,life:{paused:false,minute:780},serviceCatalog:{police:open},npcs:[clerk],getVenueServiceStatus,explore,
  residentWithinReach:()=>true,cityRequests:{witness(){}},containsObviousSecret:no,npcOverseerReference:no,
  dialogueRequests:{get:()=>null},godIntervention:{patrol(){}},$:()=>host,
  textEl:(_,text)=>({textContent:text,classList:{add(){}},setAttribute(){}}),actionButton:(label,fn)=>({label,fn,classList:{add(){}}}),
  recordResidentLine(_n,user,line){notes.push({user,line});history.sora.push({role:'user',content:user},{role:'assistant',content:line});},
  fetch:()=>assert.fail('a grounded request must never call the language model')};
 const send=new Function(...Object.keys(env),source+'\nreturn {sendMessage,appendPatrolRequestControl};')(...Object.values(env));
 send.appendPatrolRequestControl(clerk,host);
 assert.match(ui[0].label,/Demander qu’un agent/);
 await send.sendMessage('maintenant tu peu tu appler ?');
 assert.match(notes[0].line,/Ilan a reçu ta demande/);
 assert.doesNotMatch(notes[0].line,/sans raison urgente|attends un peu/);
 assert.deepEqual(states,['waiting','enroute']);
 assert.equal(dispatch.plan(agent,free,780).place,'police');
 ui[0].fn();
 assert.match(notes[1].line,/Ilan a reçu ta demande/);
 assert.deepEqual(states,['waiting','enroute'],'the actual button reads the same request, not a duplicate');
 await send.sendMessage('As-tu appelé un agent?');
 assert.match(notes[2].line,/Ilan a reçu ta demande/);
 assert.deepEqual(states,['waiting','enroute'],'asking for status does not create a second call');
 explore.current={venueId:'cafe'};
 await send.sendMessage('tu pourais appler un agent pour moi');
 assert.match(notes[3].line,/Oui, je t’aide.*L’accueil a pris ta demande.*Ilan a reçu ta demande/);
 assert.deepEqual(states,['waiting','enroute']);
 env.life.minute=855;dispatch.tick({minute:855,active:true});assert.equal(dispatch.view().state,'expired');
 await send.sendMessage('tu pourais appler un agent pour moi');
 assert.match(notes[4].line,/J’ai laissé un message.*Poste de quartier/);
 assert.ok(dispatch.relayView());assert.equal(dispatch.view().state,'expired');
 const base=notes.length;
 explore.current={venueId:'police'};
 await send.sendMessage('JAIMERAI APRLER A UN AGENT CAR JE ME SUIS FAIS ATAQUER');
 await send.sendMessage('PEUT TU APPLER UN PIKLICIER POUR MOI QUI VIENEN ME VOIR');
 await send.sendMessage('OUI TU EPUT');
 await send.sendMessage('IL TE FAUDRAIS UN TELEPHONE');
 await send.sendMessage('TOU LE MONDE ICI A UN DISPISITIF COMME SA SES SUR');
 assert.match(notes[base].line,/Je te prends au sérieux/);
 assert.match(notes[base+1].line,/Ilan a reçu ta demande|Personne n’est libre/);
 assert.equal(notes[base+1].line,notes[base+2].line);
 assert.equal(notes[base+3].line,RESIDENT_PHONE_LINE);
 assert.equal(notes[base+4].line,RESIDENT_PHONE_LINE);
 assert.equal(dispatch.view().opened,855,'only one new request, using the restored case lifecycle');
});

test('common spellings still use the local dispatch intent, while a refusal does not dispatch',()=>{
 for(const q of ['tu pourrais appeller un agent pour moi','peut tu apeler la patrouille','tu pourais appler un agent pour moi','Fais venir un agent'])
  assert.equal(neighbourhoodHelpIntent(q),'dispatch',q);
 for(const q of ['Je ne veux pas appeler un agent','pas besoin de contacter un agent','parle à mon agent immobilier'])
  assert.notEqual(neighbourhoodHelpIntent(q),'dispatch',q);
});

test('a non-clerk can transmit from elsewhere; a closed desk queues and restores the referral without inventing an agent',()=>{
 const known=id=>['iris','sora','ilan'].includes(id),agent=ready('ilan');
 let open=false,clerk=null;
 const notifications=[];
 const controls={known,deskOpen:()=>open,relayClerk:()=>clerk,atDesk:()=>false,readAgent:id=>id==='ilan'?agent:null,
  baseAt:()=>free,onRelay:r=>notifications.push(r)};
 const d=createNeighbourhoodDispatch(controls);
 d.tick({active:true,minute:750});assert.equal(d.requestRelay({via:'iris',minute:750,confirmed:false}),null);
 const note=d.requestRelay({via:'iris',minute:750,confirmed:true});assert.deepEqual(note.relay,{via:'iris',opened:750});
 assert.equal(note.case,null);assert.equal(d.plan(agent,free,750),null);
 assert.ok(validateNeighbourhoodDispatch(d.snapshot(),known));
 assert.equal(validateNeighbourhoodDispatch({...d.snapshot(),relay:{via:'stranger',opened:750}},known),false);
 const r=createNeighbourhoodDispatch({...controls,saved:d.snapshot()});
 open=true;r.tick({active:false,minute:780});assert.equal(r.view(),null);
 r.tick({active:true,minute:780});assert.equal(r.view(),null);
 clerk='sora';r.tick({active:true,minute:781});
 assert.equal(r.relayView(),null);assert.equal(r.view().clerk,'sora');assert.equal(r.view().state,'enroute');
 assert.equal(r.plan(agent,free,781).place,'police');
 assert.deepEqual(notifications.map(r=>r.state),['queued','forwarded']);
 r.requestRelay({via:'iris',minute:781,confirmed:true});
 assert.equal(notifications.length,2,'an accepted request is not sent twice');
});

test('the short reply is contextual, and a paused request survives without dispatching in the background',()=>{
 assert.equal(neighbourhoodHelpIntent('maintenant tu peu tu appler ?', {atPost:true}),'dispatch');
 assert.equal(neighbourhoodHelpIntent('maintenant tu peu tu appler ?'),null);
 assert.equal(neighbourhoodHelpIntent('Peux-tu appeler ma sœur ?', {atPost:true}),null);
 const d=createNeighbourhoodDispatch({deskOpen:()=>true,relayClerk:()=> 'sora',readAgent:id=>id==='ilan'?ready(id):null,baseAt:()=>free});
 d.tick({minute:780,active:false});
 assert.ok(d.requestRelay({via:'sora',minute:780,confirmed:true,queueOnly:true}).relay);
 assert.equal(d.view(),null);assert.equal(d.plan(ready('ilan'),free,780),null);
 d.tick({minute:781,active:true});
 assert.equal(d.view().state,'enroute');assert.equal(d.view().clerk,'sora');
});

test('ARCH-T08: stale presence or clocks do not close a dispatch reassigned for a priority call',()=>{
 const present=new Set(),opts={readAgent:ready,baseAt:id=>id==='kian'?{kind:'work'}:free,
  estimate:id=>id==='ilan'?0:10,deskOpen:()=>true,atDesk:id=>present.has(id)};
 const original=createNeighbourhoodDispatch(opts);
 original.tick({minute:783,active:true});const opened=original.request({clerk:'ines',minute:783,confirmed:true});
 assert.equal(opened.agent,'ilan');
 original.tick({minute:784,active:true});assert.equal(original.view().agent,'nils');
 present.add('ilan');original.tick({minute:783,active:true});assert.equal(original.view().agent,'nils');
 assert.equal(original.meet('ilan',784),false);
 present.add('nils');const d=createNeighbourhoodDispatch({...opts,saved:original.snapshot()});
 d.tick({minute:786,active:true});assert.equal(d.view().state,'present');
 assert.equal(d.meet('nils',785),false);assert.equal(d.meet('nils',786),true);
 assert.equal(d.view().opened,opened.opened);
});

test('ARCH-T07: declining mediation allows a requested internal dispatch, but assignment and actual contact remain separate',async()=>{
 const {getVenueServiceStatus}=await import('../services.mjs');
 const {runInNewContext}=await import('node:vm');
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const functions=source.slice(source.indexOf('function patrolConversationOpener('),source.indexOf('async function sendMessage('));
 const actualPresence=source.slice(source.indexOf(" atDesk:id=>{"),source.indexOf(" estimate:id=>{",source.indexOf(" atDesk:id=>{")));
 const sora={id:'sora',name:'Sora',plan:{kind:'work',place:'police'},held:true,route:[]};
 const actors={sora,ilan:{...ready('ilan'),name:'Ilan',plan:free},nils:{...ready('nils'),name:'Nils',plan:free}};
 const locations=new Map(),received=[],messages=[],reached=new Set(['sora']);
 const life={minute:783,paused:false,get:id=>actors[id]};
 const explore={current:{venueId:'police'},residentLocations:()=>({sora:{type:'venue',venueId:'police'}}),
  residentLocator:id=>locations.get(id)||{kind:'street',walking:false}};
 const catalog={police:{id:'police',automated:false,windows:[{start:780,end:1150}],openingStarts:[780],
  roster:[{npcId:'sora',blocks:[{start:780,duration:370}]}],alwaysAvailable:[]}};
 const renderNpcs=[];
 const atDesk=runInNewContext('({'+actualPresence+'}).atDesk',{life,explore,renderNpcs});
 const dispatch=createNeighbourhoodDispatch({known:id=>!!actors[id],readAgent:life.get,baseAt:()=>free,estimate:id=>id==='ilan'?0:8,
  deskOpen:()=>true,atDesk,onChange:r=>received.push(r)});
 dispatch.tick({minute:783,active:true});
 const dependencies={life,explore,neighbourhoodHelpIntent,chatNpc:sora,histories:{sora:[]},neighbourhoodDispatch:dispatch,
  npcName:id=>actors[id]?.name,serviceCatalog:catalog,npcs:[sora],getVenueServiceStatus,residentWithinReach:id=>reached.has(id),
  fetch:()=>assert.fail('internal dialogue never contacts a real service'),
  recordResidentLine:(_n,q,answer)=>{messages.push(answer);dependencies.histories.sora.push({role:'user',content:q});},
  $:()=>({append(){}}),actionButton:()=>({classList:{add(){}}}),textEl:()=>({classList:{add(){}},setAttribute(){}})};
 const {send,opening}=runInNewContext(functions+';({send:handleNeighbourhoodHelp,opening:patrolConversationOpener})',dependencies);
 assert.equal(send(sora,'Non, pas de médiation.'),true);assert.match(messages.at(-1),/on ne lance pas de médiation/);
 assert.equal(dispatch.view(),null);
 assert.equal(send(sora,'Je ne veux pas de médiation. Je veux parler à un agent.'),true);
 assert.equal(dispatch.view().agent,'ilan');assert.equal(dispatch.view().state,'enroute');
 const p=dispatch.plan(actors.ilan,free,783);assert.equal(p.place,'police');
 assert.match(messages.at(-1),/Ilan a reçu ta demande/);assert.doesNotMatch(messages.at(-1),/est arrivé/);
 reached.add('ilan');assert.equal(opening(actors.ilan,null),null,'mere proximity cannot finish the case');
 actors.ilan.plan=p;locations.set('ilan',{kind:'room',loc:{venueId:'police'},walking:true});
 dispatch.tick({minute:783,active:true});assert.equal(dispatch.view().state,'enroute');
 life.minute=784;dispatch.tick({minute:784,active:true});assert.equal(dispatch.view().agent,'nils');
 assert.equal(dispatch.plan(actors.ilan,free,784).stage,'patrol-priority');
 actors.nils.plan=dispatch.plan(actors.nils,free,784);
 locations.set('nils',{kind:'room',loc:{venueId:'police'},walking:false,here:true});
 renderNpcs.push({id:'nils',motionPhase:'arriving',walking:true});
 assert.equal(atDesk('nils'),false,'being inside the room does not confirm the visible arrival');
 renderNpcs[0].motionPhase='active';renderNpcs[0].walking=false;
 dispatch.tick({minute:785,active:true});life.minute=785;
 assert.equal(dispatch.view().state,'present');assert.equal(opening(actors.nils,null),null,'arrival does not mean the conversation took place');
 reached.add('nils');assert.equal(opening(actors.ilan,null),null);assert.equal(opening(actors.nils,null,{resume:true}),null);
 assert.match(opening(actors.nils,null),/L’accueil m’a transmis ta demande/);assert.equal(opening(actors.nils,null),null);
 assert.deepEqual(received.map(r=>r.state),['waiting','enroute','enroute','present','met']);
 for(const s of ['Je ne veux pas parler à un agent.', 'Elle a dit « je veux parler à un agent ».','Je ne veux pas de médiation ni parler à un agent.']){
  assert.notEqual(neighbourhoodHelpIntent(s,{atPost:true}),'dispatch');
 }
});


test('a late click before the next simulation tick expires the visit without granting God a contact receipt',()=>{
 const states=[],minute=780,options={readAgent:id=>id==='ilan'?ready(id):null,baseAt:()=>free,
  deskOpen:()=>true,atDesk:()=>true,onChange:r=>states.push(r.state)};
 const d=createNeighbourhoodDispatch(options);
 d.tick({minute,active:true});
 assert.equal(d.request({clerk:'ines',minute,confirmed:true}).state,'present');
 assert.equal(d.plan(ready('ilan'),free,minute+69)?.stage,'patrol-meeting');
 assert.equal(d.plan(ready('ilan'),free,minute+70),null);
 assert.equal(d.meet('ilan',minute+70),false);
 assert.equal(d.view().state,'expired');
 assert.deepEqual(states,['waiting','present','expired']);
 assert.equal(d.meet('ilan',minute+71),false);
});

test('the actual notification distinguishes ordinary loss of availability from a genuine priority event',()=>{
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const code=game.slice(game.indexOf('function patrolLine('),game.indexOf('function confirmedPatrolClerk('));
 const line=new Function('urgentPatrolCall','npcName',code+';return patrolTransitionLine')(urgentPatrolCall,id=>id);
 const prev={state:'enroute',agent:'ilan',opened:780,updated:780};
 assert.match(line({state:'waiting',agent:null,opened:780,updated:781},prev),/plus disponible.*reste ouverte.*en attente/);
 assert.doesNotMatch(line({state:'waiting',agent:null,opened:780,updated:781},prev),/Un appel prioritaire a changé/);
 assert.match(line({state:'enroute',agent:'nils',opened:780,updated:784},prev),/Un appel prioritaire.*nils a reçu/);
});
