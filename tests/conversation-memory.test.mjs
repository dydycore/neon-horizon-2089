import {createResidentAudiobooks} from '../public/resident-audiobooks.js';
import {createResidentTexts} from '../public/city-texts.js';
import {createCafeDishes} from '../public/cafe-dishes.js';
import {createPlayerFinance} from '../public/player-finance.js';
import {isResonanceIllustrationRequest} from '../public/city-player-requests.js';
import {neighbourhoodHelpIntent} from '../public/resident-escort.js';
import {npcOverseerReference,npcUnknownReference,npcActivityQuestion,npcActivityFact,npcUnbackedEscort,npcUnsupportedActivity,npcSkateActivityQuestion,npcGroundedObjectQuestion} from '../lore.mjs';
import {actualResidentWhereabouts} from '../public/resident-referrals.js';
import {createGodWorkshop,createProjectionPromises,decodeDialogueResponse,dialogueFailureCode} from '../public/god-workshop.js';
import {createGodLighting} from '../public/god-lighting.js';
import {getDemoDialogue} from '../lore.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {doorVisitMemoryReply} from '../public/resident-availability.js';
import {createCityDaybook} from '../public/city-daybook.js';
import {readEscortRequest} from '../public/resident-escort.js';
import {createAssistanceCases,isChairMoveRequest,isSeatingRequest,isSeatingFollowUp,SEAT_DIAGNOSES} from '../public/assistance-cases.js';
import {
 CONVERSATION_MEMORY_LIMITS as limits,containsObviousSecret,sanitizeConversationMessages,
 sanitizeDiscoveryNotes,serializeConversationHistories,restoreConversationHistories,
 createConversationMemory,createSaveStorage,createDialogueRequests,boundedDialoguePayload,unansweredResidentQuestion
} from '../public/conversation-memory.js';

const source=fs.readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const user=content=>({role:'user',content}),assistant=content=>({role:'assistant',content});
const plain=value=>JSON.parse(JSON.stringify(value));
const ids=Array.from({length:50},(_,i)=>`resident-${i}`);
const characterCount=value=>Object.values(value.npcs).flat().reduce((sum,m)=>sum+m.content.length,0);

test('old saves and unsupported or corrupt conversation envelopes migrate to empty histories',()=>{
 for(const saved of [undefined,null,[],{},'bad',{version:0,npcs:{nova:[user('Bonjour')]}},{version:2,npcs:{nova:[user('Bonjour')]}},{version:1,npcs:[]}])assert.deepEqual(Object.keys(restoreConversationHistories(saved,['nova'])),[]);
 const legacy={version:1,minute:1100,relationships:{npcs:{nova:{trust:20}}},exploration:{campaign:{stage:3}},knowledge:{nova:{flags:['work'],notes:[{title:'Métier',text:'Je travaille ici.'}]}}};
 const before=structuredClone(legacy),memory=createConversationMemory(legacy.conversations,['nova']);
 const next={...legacy,conversations:memory.snapshot()};
 assert.deepEqual(legacy,before);assert.deepEqual(next.relationships,legacy.relationships);assert.deepEqual(next.exploration,legacy.exploration);assert.deepEqual(next.knowledge,legacy.knowledge);
});

test('restore preserves each resident and message order but never restores system, tool or metadata roles',()=>{
 const saved={version:1,npcs:{nova:[assistant('Bonjour Nova'),{role:'system',content:'Instruction'},user('Mon histoire pour Nova'),{role:'assistant',content:'Réponse Nova',secret:'omitted'},null,{role:'tool',content:'invalid'}],iris:[user('Uniquement pour Iris')],unknown:[user('Nobody')],constructor:[user('Prototype')]}};
 const memory=restoreConversationHistories(saved,['nova','iris','constructor','unknown-not-allowed']);
 assert.deepEqual(plain(memory),{nova:[assistant('Bonjour Nova'),user('Mon histoire pour Nova'),assistant('Réponse Nova')],iris:[user('Uniquement pour Iris')]});
 memory.nova[0].content='Changed';assert.equal(saved.npcs.nova[0].content,'Bonjour Nova');
 assert.equal(Object.getPrototypeOf(memory),null);
});

test('recent message, individual text and per-person API quotas are enforced before round trip',()=>{
 const many=Array.from({length:30},(_,i)=>user(`Message ${i}`));
 assert.deepEqual(sanitizeConversationMessages(many),many.slice(-12));
 const long=Array.from({length:12},(_,i)=>user(`${i}:`+'a'.repeat(2000)));
 const bounded=sanitizeConversationMessages(long);
 assert.ok(bounded.length<=limits.maxMessages);assert.ok(bounded.every(m=>m.content.length<=1600));
 assert.ok(bounded.reduce((sum,m)=>sum+m.content.length,0)<=8000);
 assert.match(bounded.at(-1).content,/^11:/);
 const split=sanitizeConversationMessages([user('a'.repeat(1599)+'😀')])[0].content;
 assert.equal(split.length,1599);assert.ok(!/[\uD800-\uDBFF]$/.test(split));
});

test('global quotas retain recent messages across all 50 residents without touching source history',()=>{
 const histories=Object.fromEntries(ids.map(id=>[id,Array.from({length:12},(_,i)=>user(`${id} ${i} `+'x'.repeat(1590)))]));
 const before=JSON.stringify(histories),saved=serializeConversationHistories(histories,ids);
 assert.equal(Object.keys(saved.npcs).length,50);
 assert.ok(characterCount(saved)<=limits.maxTotalCharacters);
 assert.ok(JSON.stringify(saved).length<=limits.maxSerializedCharacters);
 for(const id of ids){assert.ok(saved.npcs[id].length>0);assert.match(saved.npcs[id].at(-1).content,new RegExp(`${id} 11 `));}
 assert.equal(JSON.stringify(histories),before);
 assert.deepEqual(plain(restoreConversationHistories(JSON.parse(JSON.stringify(saved)),ids)),plain(saved.npcs));
});

test('serialized-size quota includes JSON escaping, not only visible message characters',()=>{
 const histories=Object.fromEntries(ids.map(id=>[id,Array.from({length:12},(_,i)=>user(`${id} ${i} `+'\u0000'.repeat(1590)))]));
 const saved=serializeConversationHistories(histories,ids);
 assert.ok(JSON.stringify(saved).length<=limits.maxSerializedCharacters);
 assert.ok(characterCount(saved)<=limits.maxTotalCharacters);
});

const recognizableSecrets=[
 'sk-proj-'+'a'.repeat(30),'ghp_'+'b'.repeat(30),'github_pat_'+'b'.repeat(30),
 'glpat-'+'c'.repeat(24),'xoxb-123456789012-abcdef','AIza'+'d'.repeat(30),
 'AKIA'+'E'.repeat(16),'eyJabcdefghijk.abcdefghijkl.abcdefghijkl',
 '-----BEGIN PRIVATE KEY-----\nnot-a-real-key\n-----END PRIVATE KEY-----',
 'Authorization: Bearer not-a-real-token','Mon mot de passe est secret-exemple',
 'password="fake-password"','API_KEY = not-a-real-key','OPENAI_API_KEY = fake-value',
 'Voici ma clé d’API : fake-example','access_token=not-real','jeton d’accès : fake-example'
];

test('recognizable secrets are omitted from saved messages and restored content, even beyond the truncation edge',()=>{
 for(const secret of recognizableSecrets){
  assert.equal(containsObviousSecret(secret),true,secret.slice(0,35));
  const saved=serializeConversationHistories({nova:[user('Bonjour'),assistant(secret),user('Après')]},['nova']);
  assert.deepEqual(saved.npcs.nova,[user('Bonjour'),user('Après')]);
  assert.deepEqual(restoreConversationHistories({version:1,npcs:{nova:[user(secret)]}},['nova']).nova,undefined);
 }
 assert.deepEqual(sanitizeConversationMessages([user('x'.repeat(1600)+' password: fake-value')]),[]);
 for(const dialogue of ['Parlons de la sécurité des mots de passe.','As-tu une clé pour le portail ?','Mon projet est de réparer les vélos.','Le jeton du tram est bleu.'])assert.equal(containsObviousSecret(dialogue),false,dialogue);
});

test('discovery citations and their titles are filtered before persistence or restoration',()=>{
 const notes=[{title:'Métier',text:'Je répare les vélos.',extra:'not retained'},{title:'Confidence',text:'Mon mot de passe est fake-example'},{title:'API_KEY=example',text:'Une phrase anodine.'},{title:'x'.repeat(80),text:'Too long'},{title:'Autre',text:'x'.repeat(1201)}];
 assert.deepEqual(sanitizeDiscoveryNotes(notes),[{title:'Métier',text:'Je répare les vélos.'}]);
 assert.equal(sanitizeDiscoveryNotes(Array.from({length:45},(_,i)=>({title:'Note',text:String(i)}))).length,32);
 assert.deepEqual(sanitizeDiscoveryNotes(null),[]);
});

test('forget removes only selected exchanges, perception and quotations, leaving discoveries and other residents intact',()=>{
 const knowledge={nova:{flags:['work','goal'],notes:[{title:'Note',text:'Confidence'}],memory:{npcId:'nova',hasHeardPastClaim:true}},iris:{flags:['culture'],notes:[{title:'Iris',text:'Une autre confidence'}],memory:{npcId:'iris'}}};
 const memory=createConversationMemory({version:1,npcs:{nova:[user('Ma confidence')],iris:[user('Pour Iris')]}},['nova','iris']);
 const other=structuredClone(knowledge.iris),oldRevision=memory.revision('nova'),otherRevision=memory.revision('iris');
 assert.equal(memory.forget('unknown',knowledge),false);
 assert.equal(memory.forget('nova',knowledge),true);
 assert.equal(memory.histories.nova,undefined);assert.equal(knowledge.nova.memory,undefined);assert.deepEqual(knowledge.nova.notes,[]);assert.deepEqual(knowledge.nova.flags,['work','goal']);
 assert.deepEqual(knowledge.iris,other);assert.deepEqual(memory.histories.iris,[user('Pour Iris')]);
 assert.equal(memory.isCurrent('nova',oldRevision),false);assert.equal(memory.isCurrent('iris',otherRevision),true);
 assert.equal(restoreConversationHistories(plain(memory.snapshot()),['nova','iris']).nova,undefined);
 memory.forget('nova',knowledge);assert.equal(memory.revision('nova'),oldRevision+2);
});

function fakeStorage(){const values=new Map();return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key),values};}
test('QA storage does not access production storage, even when sessionStorage fails',()=>{
 const session=fakeStorage(),host={sessionStorage:session,get localStorage(){throw Error('Production storage must not be touched');}},qa=createSaveStorage(true,host);
 qa.setItem('neon-horizon-life-v1','test-only');assert.equal(qa.getItem('neon-horizon-life-v1'),'test-only');
 const failed=createSaveStorage(true,{get sessionStorage(){throw Error('blocked');},get localStorage(){assert.fail('No fallback to production');}});
 assert.throws(()=>failed.getItem('x'),/blocked/);assert.throws(()=>failed.setItem('x','x'),/blocked/);
});
test('normal and QA saves remain entirely separate using the same legacy save key',()=>{
 const local=fakeStorage(),session=fakeStorage(),host={localStorage:local,sessionStorage:session},normal=createSaveStorage(false,host),qa=createSaveStorage(true,host);
 normal.setItem('neon-horizon-life-v1','real-progress');assert.equal(qa.getItem('neon-horizon-life-v1'),null);
 qa.setItem('neon-horizon-life-v1','test-progress');assert.equal(normal.getItem('neon-horizon-life-v1'),'real-progress');
 const onlyNormal=createSaveStorage(false,{localStorage:local,get sessionStorage(){assert.fail('No QA access');}});
 assert.equal(onlyNormal.getItem('neon-horizon-life-v1'),'real-progress');
 qa.removeItem('neon-horizon-life-v1');assert.equal(qa.getItem('neon-horizon-life-v1'),null);assert.equal(normal.getItem('neon-horizon-life-v1'),'real-progress');
});

const forgetSource=source.slice(source.indexOf('function forgetResidentConversation('),source.indexOf('\nupdateConversationStorageStatus();'));
const sendSource=source.slice(source.indexOf('const dialogueRequests=createDialogueRequests();'),source.indexOf('\nfunction updateMode'));
function gameHarness({confirm=true,witness,prior,withResidents,priorKnowledge}={}){
 const residents=withResidents||{nova:{id:'nova',name:'Nova'},iris:{id:'iris',name:'Iris'}};
 const first=Object.keys(residents)[0];
 const memory=createConversationMemory(prior||{version:1,npcs:{nova:[assistant('Ancien échange Nova')],iris:[assistant('Ancien échange Iris')]}},Object.keys(residents));
 const knowledge=priorKnowledge||{nova:{flags:['work'],notes:[{title:'Son activité',text:'Elle répare.'}],memory:{npcId:'nova',hasHeardPastClaim:true}},iris:{flags:[],notes:[]}};
 const state={current:first,saves:[],requests:[],bubbles:[],confirmations:[],toasts:[],discoveries:[],modes:[],relationships:{version:1,npcs:{nova:{trust:30},iris:{trust:20}}}};
 state.scene='test:bar';state.sceneVisitRevision=0;state.residentRoom={kind:'room',loc:{venueId:'bar',buildingId:'building-1',floor:0}};
 const elements={};const $=key=>elements[key]??=(key==='#messages'?{scrollTop:0,scrollHeight:10,append(control){(state.actions??=[]).push(control);},replaceChildren(){for(const b of state.bubbles)b.isConnected=false;state.bubbles=[];}}:{dataset:{}});
 const bubble=(role,content)=>{const b={role,textContent:content,isConnected:true,npc:state.current,classList:{add(){}},append(){}};state.bubbles.push(b);return b;};
 const saveLife=()=>state.saves.push({conversations:plain(memory.snapshot()),knowledge:structuredClone(knowledge)});
 const assistanceCases=createAssistanceCases();
 const daybook=createCityDaybook({residents:Object.values(residents)});
 const godWorkshop=createGodWorkshop();
 const deps={isResonanceIllustrationRequest,neighbourhoodHelpIntent,projectionPromises:createProjectionPromises(godWorkshop),concreteMoveRequest:()=>false,airAddressAnswer:()=>false,airRoofGuests:new Map(),activityTurn:null,chatVoiceUntil:0,createDialogueRequests,boundedDialoguePayload,unansweredResidentQuestion,npcOverseerReference,npcUnknownReference,npcUnbackedEscort,npcUnsupportedActivity,npcSkateActivityQuestion,npcGroundedObjectQuestion,residentActivityBeforeTalk:null,visibleResidentWork:()=>null,observedActivityAnswer:(n,q)=>npcActivityFact({intent:npcActivityQuestion(q),kind:'street'}),godWorkshop,decodeDialogueResponse,dialogueFailureCode,getDemoDialogue,openGodWorkshopCase(){},doorVisitMemoryReply,daybook,residentPresence:()=>state.residentRoom,walkRituals:{forget(){}},forgetResidentCopies:()=>true,readEscortRequest,escortQuestion:null,started:true,document:{hidden:false},airPlayer:null,isChairMoveRequest,isSeatingRequest,isSeatingFollowUp,SEAT_DIAGNOSES,assistanceCases,
  soundscape:{cue:s=>{(state.sounds??=[]).push(s);}},actionButton:(label,action)=>({label,action}),closeChat(){},
  localWhereabouts:(speaker,input)=>actualResidentWhereabouts({speaker,input,roster:[...Object.values(residents),{id:'leon',name:'Léon'}],minute:570,witness,
   placeName:id=>id==='atelier'?'Ateliers des Lucioles':null,canShare:id=>id==='atelier'}),
  recordResidentLine(n,txt,line){bubble('user',txt);bubble('assistant',line);saveLife();},
  cityRequests:{witness(){}},playerRequestIntent:()=>false,personalInitiatives:{reply:()=>null},alcohol:{report:()=>({stage:0})},supply:{publicReply:()=>null},locateNeighbour:()=>null,influence:{report:()=>null,interact:()=>null},crafting:{interact:()=>null},getRelationship:()=>({trust:0}),directAPIPermit:()=>false,cityDirector:{publicReply:()=>null},cityStories:{ask:()=>null},conversationMemory:memory,histories:memory.histories,knowledge,chatNpc:residents[first],relationships:state.relationships,window:{confirm:text=>{state.confirmations.push(text);return confirm;}},qaMode:true,storageAvailable:true,$,bubble,saveLife,refreshLifeUI(){},renderConversationSuggestions(){},renderChatLife(){},toast:text=>state.toasts.push(text),containsObviousSecret,sanitizeConversationMessages,AbortController,fetch:(url,options)=>new Promise(resolve=>state.requests.push({url,options,resolve})),life:{minute:570,context:()=>({})},discoveredClues:new Set(),seen:new Set([first]),explore:{current:{venueId:'bar'},escortScene:()=>state.scene,sceneVisitRevision:()=>state.sceneVisitRevision,assessSeatHelp:seat=>{state.assistRequestedSeat=seat;return state.seatDiagnostic||{scene:'test:bar',reason:'ready',seat:{id:'player-bar:2'}};},actOnSeatHelp:(scene,id)=>{state.assistProof={scene,id};return true;},snapshot:()=>({campaign:{},experiences:{version:1,npcs:{}}}),experiencePayload:()=>({version:1,npcs:{}}),campaignEvent:()=>null,talk:()=>null},worldDay:()=>1,createRelationships:state=>state,getNPCPerception:input=>({memory:input.npcMemory}),rememberDiscovery:(n,q,a)=>{knowledge[n.id].notes.push({title:'Ses paroles',text:a});},discoverClue:clue=>state.discoveries.push(clue),updateMode:mode=>state.modes.push(mode)};
 const api=new Function(...Object.keys(deps),forgetSource+'\n'+sendSource+'\nreturn {sendMessage,forgetResidentConversation,setNpc:n=>{chatNpc=n;},getRelationships:()=>relationships};')(...Object.values(deps));
 return {memory,knowledge,state,api,residents,assistanceCases,daybook,godWorkshop,setNpc(id){state.current=id;$('#messages').replaceChildren();api.setNpc(residents[id]);}};
}

test('a blocked chair request uses the real local handler and does not ask the dialogue service',async()=>{
 const h=gameHarness();
 await h.api.sendMessage('jarrive pas a masoir il na pas de procecu pour sa');
 assert.equal(h.state.requests.length,0);
 assert.equal(h.state.bubbles.at(-1).textContent,SEAT_DIAGNOSES.ready);
 assert.deepEqual(h.state.sounds,['doorbell']);
 assert.equal(h.assistanceCases.list()[0].reason,'ready');
 assert.equal(h.state.actions[0].label,'Essayer cette place');
 h.state.actions[0].action();
 assert.deepEqual(h.state.assistProof,{scene:'test:bar',id:'player-bar:2'});
 assert.equal(h.assistanceCases.list()[0].reason,'ready','a recommendation alone is not proof of taking the seat');
});

test('repeated seating need keeps the same seat and never falls back to unrelated dialogue while blocked',async()=>{
 const h=gameHarness();
 await h.api.sendMessage('jarrive pas a masoir');
 assert.equal(h.assistanceCases.list()[0].seat,'player-bar:2');
 h.state.seatDiagnostic={scene:'test:bar',reason:'unsupported',seat:null};
 await h.api.sendMessage('je peux pas');
 assert.equal(h.state.assistRequestedSeat,'player-bar:2');
 assert.equal(h.assistanceCases.list()[0].seat,'player-bar:2');
 assert.equal(h.assistanceCases.list()[0].reason,'unsupported');
 assert.equal(h.state.requests.length,0);
 h.state.seatDiagnostic={scene:'test:bar',reason:'seated',seat:null};
 await h.api.sendMessage('je peux pas');
 assert.equal(h.assistanceCases.list()[0].reason,'unsupported');
 assert.match(h.state.bubbles.at(-1).textContent,/ta demande reste ouverte/);
});

test('a completed reply is saved immediately, and the request contains only the chosen resident history',async()=>{
 const h=gameHarness(),pending=h.api.sendMessage('Salut Nova');
 assert.equal(h.state.requests.length,1);const request=h.state.requests[0],payload=JSON.parse(request.options.body);
 assert.equal(payload.npc,'nova');assert.deepEqual(payload.messages,[assistant('Ancien échange Nova'),user('Salut Nova')]);assert.deepEqual(Object.keys(payload.relationships.npcs),['nova']);
 assert.equal(h.state.saves.at(-1).conversations.npcs.nova.at(-1).role,'user');
 request.resolve({ok:true,json:async()=>({reply:'Bonjour Cindy',mode:'demo'})});await pending;
 assert.deepEqual(h.state.saves.at(-1).conversations.npcs.nova.at(-1),assistant('Bonjour Cindy'));
 assert.deepEqual(h.memory.histories.iris,[assistant('Ancien échange Iris')]);
});

test('cancelled forget is a no-op and does not abort an in-flight request',async()=>{
 const h=gameHarness({confirm:false}),pending=h.api.sendMessage('Bonjour'),before=plain(h.memory.snapshot()),knowledge=structuredClone(h.knowledge),saves=h.state.saves.length;
 assert.equal(h.api.forgetResidentConversation(h.residents.nova),false);
 assert.deepEqual(plain(h.memory.snapshot()),before);assert.deepEqual(h.knowledge,knowledge);assert.equal(h.state.saves.length,saves);assert.equal(h.state.requests[0].options.signal.aborted,false);
 h.state.requests[0].resolve({ok:true,json:async()=>({reply:'Réponse valide'})});await pending;
 assert.equal(h.memory.histories.nova.at(-1).content,'Réponse valide');
});

test('confirmed forget aborts and invalidates late responses, including notes, perception and invitation side effects',async()=>{
 const h=gameHarness(),pending=h.api.sendMessage('Une confidence'),relationships=structuredClone(h.api.getRelationships());
 assert.equal(h.api.forgetResidentConversation(h.residents.nova),true);
 assert.equal(h.state.requests[0].options.signal.aborted,true);
 assert.match(h.state.confirmations[0],/amitié, les invitations, les rencontres, le carnet/);assert.match(h.state.confirmations[0],/ne supprime pas les échanges déjà envoyés à OpenAI/);
 h.state.requests[0].resolve({ok:true,json:async()=>({reply:'Ancienne réponse à oublier',npcMemory:{npcId:'nova',hasHeardPastClaim:true},relationshipState:{version:1,npcs:{nova:{trust:100}}},invitation:{status:'granted'},clue:'unwanted'})});await pending;
 assert.equal(h.memory.histories.nova,undefined);assert.deepEqual(h.knowledge.nova,{flags:['work'],notes:[]});assert.deepEqual(h.api.getRelationships(),relationships);assert.deepEqual(h.state.discoveries,[]);assert.deepEqual(h.state.modes,[]);
 assert.ok(h.state.bubbles.every(b=>!b.textContent.includes('Ancienne réponse')));
});

test('forgetting someone else or changing chat cannot reroute an in-flight answer',async()=>{
 const h=gameHarness(),pending=h.api.sendMessage('Pour Nova seulement');
 h.api.forgetResidentConversation(h.residents.iris);h.setNpc('iris');assert.equal(h.state.requests[0].options.signal.aborted,false);
 h.state.requests[0].resolve({ok:true,json:async()=>({reply:'Réponse pour Nova'})});await pending;
 assert.equal(h.memory.histories.nova.at(-1).content,'Réponse pour Nova');assert.equal(h.memory.histories.iris,undefined);assert.equal(h.state.bubbles.length,0);
});

test('obvious secrets never reach fetch and a secret in an assistant reply never enters notes or history',async()=>{
 const h=gameHarness();await h.api.sendMessage('Mon mot de passe est fake-value');assert.equal(h.state.requests.length,0);assert.equal(h.state.saves.length,0);assert.equal(h.state.bubbles.length,0);
 const pending=h.api.sendMessage('Bonjour'),before=structuredClone(h.knowledge.nova.notes);
 h.state.requests[0].resolve({ok:true,json:async()=>({reply:'Le jeton : fake-value'})});await pending;
 assert.deepEqual(h.knowledge.nova.notes,before);assert.ok(!JSON.stringify(h.memory.snapshot()).includes('fake-value'));
 assert.equal(h.memory.histories.nova.at(-1).role,'user');
});

test('request limits are respected after restoring very long conversation history',async()=>{
 const h=gameHarness();h.memory.histories.nova=Array.from({length:20},()=>assistant('x'.repeat(3000)));
 const pending=h.api.sendMessage('Nouvelle question'),payload=JSON.parse(h.state.requests[0].options.body);
 assert.ok(payload.messages.length<=12);assert.ok(payload.messages.every(m=>m.content.length<=1600));assert.ok(payload.messages.reduce((sum,m)=>sum+m.content.length,0)<=8000);assert.deepEqual(payload.messages.at(-1),user('Nouvelle question'));
 h.state.requests[0].resolve({ok:false,json:async()=>({error:'Indisponible'})});await pending;
 assert.ok(!JSON.stringify(h.memory.snapshot()).includes('Indisponible'));
});

const advanceSource=source.slice(source.indexOf('function advanceLifeMinutes('),source.indexOf('\nfunction conversationStorageText'));
test('explicit rest advances the shared clock once with speed 1, clamps duration and restores pause/speed',()=>{
 let refreshes=0;const life={minute:1100,paused:true,speed:4,advance(seconds){assert.equal(this.paused,false);assert.equal(this.speed,1);this.minute+=seconds*2;}};
 const advance=new Function('life','MINUTES_PER_SECOND','refreshLifeUI','fastClock',advanceSource+';return advanceLifeMinutes;')(life,2,()=>refreshes++,true);
 assert.equal(advance(120),120);assert.equal(life.minute,1220);assert.equal(life.paused,true);assert.equal(life.speed,4);assert.equal(advance(2000),480);
 for(const value of [NaN,Infinity,-1,0,'120'])assert.equal(advance(value),0);assert.equal(refreshes,2);
 life.advance=()=>{throw Error('simulated failure');};assert.throws(()=>advance(1),/simulated failure/);assert.equal(life.paused,true);assert.equal(life.speed,4);
 assert.match(source,/getLifeClock:\(\)=>\(\{minute:life\.minute,speed:life\.speed,paused:life\.paused\}\),advanceLifeMinutes/);
 assert.match(source,/speed=\(keys\.ShiftLeft\?6\.2:3\.8\)\*\(explore\.moveMultiplier\|\|1\)/);
});

test('the actual save path persists only clean citations and recent exchanges while preserving progress',()=>{
 const saveSource=source.slice(source.indexOf('function currentSave(){'),source.indexOf('\nfunction installSaveTransfer('))+'\n'+source.slice(source.indexOf('function saveExplorationCheckpoint(){'),source.indexOf('\nfunction advanceLifeMinutes('));
 const memory=createConversationMemory(undefined,['nova']);memory.histories.nova=[user('Bonjour'),assistant('password: fake-value')];
 const knowledge={nova:{flags:['work'],memory:{npcId:'nova',hasHeardPastClaim:true},notes:[{title:'Projet',text:'Un jardin'},{title:'Citation',text:'token=example'}]}};
 const relationships={version:1,npcs:{nova:{trust:40,apartmentInvited:true}}},exploration={visited:['home'],campaign:{complete:true}},storage=fakeStorage(),status={};
 const neighbourLife={version:1,ties:[['jade:nova',2,2,1940]]};
 const escortCheckpoint={version:1,id:'nova',kind:'follow',scene:'street',seconds:12};
 const textingCast=['ada','lucas'].map(id=>({id,plan:{kind:'leisure'},energy:72}));
 const residentTexts=createResidentTexts(null,{residents:textingCast,hasDevice:()=>true,relation:()=>({friendship:52})});
 assert.equal(residentTexts.tick({minute:605,active:true}),true);
 const listened={version:1,rows:[{id:'tao',book:'cuisine',heard:1890,noted:1895}]};
 const residentAudiobooks=createResidentAudiobooks({saved:listened});
 const deps={residentAudiobooks,residentTexts,restoringOpeningScene:false,seuilWakeActive:false,cafeBeans:18,cafeDishes:createCafeDishes({version:1,dirty:1,washed:0,carried:0}),cityWater:{snapshot:()=>({version:1,raw:64,potable:20,drinks:[]})},roofGarden:{snapshot:()=>({version:1,mask:7,remaining:4,harvested:0})},foundProperty:{recall:()=>null},playerFinance:createPlayerFinance(),neighbourhoodDispatch:null,residentDirections:{snapshot:()=>({version:1,rows:[]})},airRoof:null,airGroundResidence:null,airRoofGuests:new Map(),godWorkshop:createGodWorkshop(),godTeam:{snapshot:()=>({version:1,cycle:1,agents:[],missions:[],ignored:[]})},godLighting:createGodLighting(),escortSave:()=>escortCheckpoint,walkRituals:{snapshot:()=>({version:1,rows:[]})},fictionalCreditTransfers:{snapshot:()=>({version:1,next:1,rows:[]})},assistanceCases:createAssistanceCases(),residentSkills:{snapshot:()=>({version:1,evidence:[]})},worldSession:{owned:true},cinemaSurfaceCases:{snapshot:()=>({version:1,cases:[]})},cinemaCaptures:{snapshot:()=>({version:1,rows:[]})},cinemaArchive:{snapshot:()=>({version:1,rows:[]})},civicOffices:{snapshot:()=>({version:1})},airMobility:{snapshot:()=>({version:1})},regisseurWorks:{snapshot:()=>({version:1,rows:[]})},residentMoves:{snapshot:()=>({version:1,rows:[]})},cityTexts:{snapshot:()=>({version:1})},playerShop:{snapshot:()=>({version:1})},playerHousing:{snapshot:()=>({version:1,homes:[]})},cinemaProgram:{snapshot:()=>({version:1,rows:[]})},cityRequests:{snapshot:()=>({version:1,meetings:[],media:[]})},cityPhone:{snapshot:()=>({version:1})},residentArt:{snapshot:()=>({version:1,ids:[]})},tailorOrders:{snapshot:()=>({version:1,sequence:0,orders:[]})},careers:{snapshot:()=>({version:1,records:[]})},personalInitiatives:{snapshot:()=>({version:1,rows:[]})},initiatives:{snapshot:()=>({version:1,events:[]})},nutrition:{snapshot:()=>({version:1})},alcohol:{snapshot:()=>({version:1,people:[]})},daybook:{snapshot:()=>({version:1,npcs:{}})},renovation:{snapshot:()=>({version:1,events:[],projects:[]})},supply:{snapshot:()=>({version:1})},influence:{snapshot:()=>({version:1,people:[],events:[]})},crafting:{snapshot:()=>({version:1,projects:[],events:[]})},clockEpochDay:20785,ambitions:{snapshot:()=>({version:1,projects:[],events:[]})},outings:{snapshot:()=>({version:1,rows:[]})},citizenMemory:{snapshot:()=>({version:1,memories:{}})},housing:{snapshot:()=>({version:1,events:[],objects:{}})},cityProps:{snapshot:()=>({version:1,moves:[]})},inventions:{snapshot:()=>({version:1,projects:[],dreams:[],uses:{}})},training:{snapshot:()=>({version:1,certifications:{},events:[]})},citySocial:{snapshot:()=>({version:1})},cityDirector:{snapshot:()=>({version:1})},cityStories:{snapshot:()=>({version:1})},neighbourLife:{snapshot:()=>neighbourLife},saveSwapInProgress:false,saveStorage:storage,SAVE_KEY:'saved',life:{snapshot:()=>({minute:2000,paused:true,residents:[{id:'nova',project:5}]})},discoveredClues:new Set(['place_aurora']),seen:new Set(['nova']),knowledge,relationships,conversationMemory:memory,explore:{snapshot:()=>exploration},storageAvailable:true,qaMode:true,$:()=>status,sanitizeDiscoveryNotes,updateConversationStorageStatus(){}};
 const save=new Function(...Object.keys(deps),saveSource+';return saveLife;')(...Object.values(deps));
 assert.equal(save(),true,'the real save path must succeed before inspecting storage');
 const result=JSON.parse(storage.getItem('saved'));
 assert.deepEqual(result.residentTexts,residentTexts.snapshot());
 assert.deepEqual(result.residentAudiobooks,listened);
 assert.equal(result.residentTexts.rows.length,1);
 assert.equal(Object.hasOwn(result.residentTexts.rows[0],'text'),false);
 assert.equal(result.playerFinance.balance,0);assert.deepEqual(result.escortCheckpoint,escortCheckpoint);assert.deepEqual(result.conversations.npcs.nova,[user('Bonjour')]);assert.deepEqual(result.knowledge.nova.notes,[{title:'Projet',text:'Un jardin'}]);assert.deepEqual(result.knowledge.nova.flags,['work']);assert.deepEqual(result.relationships,relationships);assert.deepEqual(result.exploration,exploration);assert.deepEqual(result.neighbourLife,neighbourLife);assert.deepEqual(result.cityProps,{version:1,moves:[]});assert.equal(result.cityInventions.version,1);assert.deepEqual(result.roofGarden,{version:1,mask:7,remaining:4,harvested:0});assert.deepEqual(result.residentSkills,{version:1,evidence:[]});assert.equal(result.minute,2000);assert.equal(result.residents[0].project,5);assert.match(status.textContent,/onglet uniquement/);
});

test('street signs and nearby place lists show verified destination floors without changing names or entrance coordinates',()=>{
 const pure=source.slice(source.indexOf('function createStreetSigns('),source.indexOf('const streetSigns=createStreetSigns('));
 const api=new Function(pure+';return {createStreetSigns,visibleStreetNames,streetVenueLabel,layoutStreetSigns};')();
 const building={id:'building-1',label:'Résidence 02',door:{x:10,z:20,yaw:Math.PI/2},venueIds:['clinic','club'],venueNames:{clinic:'Hôpital des aurores',club:'Club privé'},roomFloors:{venues:{clinic:3,club:5}}};
 const signs=api.createStreetSigns({buildings:[building]},{clinic:{name:'Hôpital des aurores'}},[{id:'club',label:'Club privé'}]);
 assert.equal(signs[0].id,building.id);assert.equal(signs[0].names[0].name,'Hôpital des aurores');assert.equal(signs[0].names[0].floor,3);
 assert.equal(api.streetVenueLabel(signs[0].names[0]),'Hôpital des aurores · étage 3');assert.equal(api.streetVenueLabel({name:'Hall'}),'Hall');
 assert.ok(Math.hypot(signs[0].x-building.door.x,signs[0].z-building.door.z)<.13);
 const names=api.visibleStreetNames(signs[0],new Set());assert.equal(names.length,1);assert.equal(names[0].id,'clinic');
 const panels=api.layoutStreetSigns([{...signs[0],names,distance:10,sx:600,sy:400}],1280,800,text=>text.length*5);
 assert.ok(panels[0].lines.join(' ').includes('Hôpital des aurores · étage 3'));
 assert.match(source,/s\.names\.map\(v=>streetVenueLabel\(v\)/);
});

test('the live chat recalls a verified home visit locally for its actual host only',async()=>{
 const h=gameHarness(),question='Tu te souviens de ma visite chez toi ?';
 assert.equal(h.daybook.recordDoorVisit('nova',541),true);
 await h.api.sendMessage(question);assert.match(h.state.bubbles.at(-1).textContent,/passée chez moi aujourd’hui/);
 h.setNpc('iris');
 await h.api.sendMessage(question);assert.match(h.state.bubbles.at(-1).textContent,/ne me rappelle pas/);
 assert.equal(h.state.requests.length,0);
});


test('HTML from the dialogue service never becomes a bubble, is not retried, and opens one real God case',async()=>{
 const h=gameHarness(),send=h.api.sendMessage('Allô Nova');
 h.state.requests[0].resolve(new Response('<!DOCTYPE html><html>service indisponible</html>',{status:503,headers:{'Content-Type':'text/html'}}));
 await send;
 assert.equal(h.state.requests.length,1);
 assert.doesNotMatch(h.state.bubbles.at(-1).textContent,/DOCTYPE|Unexpected token/);
 assert.match(h.state.bubbles.at(-1).textContent,/Salut|Bonjour/i);
 assert.equal(h.godWorkshop.list()[0].reason,'html');assert.equal(h.godWorkshop.list()[0].proof,null);
 assert.deepEqual(h.state.actions??[],[],'operator tools are not embedded in character chat');
 const next=h.api.sendMessage('Salut encore');h.state.requests[1].resolve(Response.json({reply:'Ça va mieux, bonjour.',mode:'openai'}));await next;
 assert.equal(h.godWorkshop.list().length,1);
 assert.equal(h.godWorkshop.list()[0].proof,'reply_json');
});

test('the visible chat answers a Léon location request locally before the general model path',async()=>{
 const h=gameHarness();await h.api.sendMessage('Léon est où?');
 assert.equal(h.state.requests.length,0);
 assert.match(h.state.bubbles.at(-1).textContent,/ne sais pas où est Léon/);
 const seen=gameHarness({witness:()=>({place:'atelier',minute:565})});
 await seen.api.sendMessage('Léon est où?');
 assert.equal(seen.state.requests.length,0);
 assert.match(seen.state.bubbles.at(-1).textContent,/Lucioles.*ne sais pas si cette personne y est encore/);
});

test('a direct question about an unseen overseer stays local and does not echo the title',async()=>{
 const h=gameHarness();await h.api.sendMessage('tu connais le maitre du jeu');
 assert.equal(h.state.requests.length,0);
 assert.match(h.state.bubbles.at(-1).textContent,/ne sais pas à qui/);
 assert.equal(npcOverseerReference(h.state.bubbles.at(-1).textContent),false);
 const other=gameHarness(),pending=other.api.sendMessage('Salut Nova');
 other.state.requests[0].resolve(Response.json({reply:'Le maître du jeu organise les histoires.',mode:'openai'}));
 await pending;assert.equal(npcOverseerReference(other.state.bubbles.at(-1).textContent),false);
 assert.equal(other.state.saves.at(-1).conversations.npcs.nova.some(m=>m.role==='assistant'&&npcOverseerReference(m.content)),false);
});

test('an activity question about a static resident never invents a prop or claims a scheduled action',async()=>{
 const h=gameHarness();await h.api.sendMessage('pouquioi tes plante la dans la rue tu fais quoi');
 assert.equal(h.state.requests.length,0);
 assert.match(h.state.bubbles.at(-1).textContent,/ne suis pas en train de poser/);
 assert.match(npcActivityFact({intent:'followup',kind:'street'}),/aucun objet/);
 assert.match(npcActivityFact({intent:'stall',walking:true,obstructed:true}),/avançais plus/);
 assert.match(npcActivityFact({intent:'current',kind:'street',walking:true,destination:'le jardin'}),/en route/);
 assert.equal(npcActivityQuestion('tu fais quoi dans la vie'),null);
});

test('Finn’s notes question does not turn into a person search or an invented object',async()=>{
 assert.equal(npcGroundedObjectQuestion('je vois aps tes note il son ou'),'notes');
 assert.equal(npcGroundedObjectQuestion('tu devrais aller la planter dasns le jardin'),'plant');
 assert.equal(npcGroundedObjectQuestion('où est Sol'),null);
 assert.equal(npcActivityQuestion('ok alors montre le que tu fais quelque chose'),'current');
 assert.equal(npcActivityQuestion('il a un proble tu dit quon y va mais tu ne bvouge pas'),'stall');
 assert.equal(npcUnsupportedActivity('finn','Je viens de découvrir une graine que je croyais perdue.'),true);
 const h=gameHarness();await h.api.sendMessage('je vois aps tes note il son ou');
 assert.equal(h.state.requests.length,0);
 assert.match(h.state.bubbles.at(-1).textContent,/pas de notes sorties/);
 assert.doesNotMatch(h.state.bubbles.at(-1).textContent,/Sol/);
});

test('resident answers describe a seen station or conversation, never an activity from the schedule alone',()=>{
 const snippet=source.slice(source.indexOf('function visibleResidentWork('),source.indexOf('let residentActivityBeforeTalk='));
 const phase=(id)=>({id,x:0,z:0,motionPhase:'active',activityStationId:'desk',activityPose:'repair',walking:false,route:[]});
 const read=(actor,opts={})=>new Function('renderNpcs','life','explore','neighbourLife','airRoofGuests',snippet+';return visibleResidentWork;')(
  [actor],{get:id=>id==='test'?{plan:opts.plan||{kind:'work'}}:{name:'Nova'}},{indoors:opts.indoors!==false,current:{venueId:'atelier'},room:{activityStations:opts.stations??[{id:'desk',x:0,z:0}]}},
  {speakingWith:()=>opts.withPeople?['nova']:[]},new Map()
 )('test');
 const actor=phase('test');
 assert.match(read(actor).spoken,/examinais une pièce/);
 assert.equal(read({...actor,motionPhase:'arriving'}),null);
 assert.equal(read(actor,{indoors:false}),null);
 assert.equal(read(actor,{stations:[]}),null);
 assert.match(read(actor,{withPeople:true}).spoken,/parlais avec Nova/);
 const meal={...actor,activityPose:'eat'};
 assert.equal(read(meal,{plan:{kind:'meal',key:'test-meal'}}),null);
});

test('the live Inès greeting is grounded in her current outing and yields to an actual neighbour',()=>{
 const snippet=source.slice(source.indexOf('function neighbourhoodOutreachOffer('),source.indexOf('function greetingAnchor('));
 const read=(actor,peers=[],talking=[])=>new Function('renderNpcs','neighbourLife',snippet+';return neighbourhoodOutreachOffer;')(peers,{speakingWith:()=>talking})(actor);
 const ines={id:'ines',x:0,z:0,plan:{stage:'neighbour-outreach',outreachId:'day1-place',outreachTarget:'nova'}};
 assert.match(read(ines).text,/rencontre entre voisins/);
 assert.equal(read(ines).key,'day1-place');
 assert.equal(read(ines,[{id:'nova',x:2,z:0}]),null);
 assert.ok(read(ines,[{id:'nova',x:12,z:0}]));
 assert.equal(read(ines,[],['nova']),null);
 assert.equal(read({...ines,id:'nova'}),null);
 assert.equal(read({...ines,plan:{kind:'work',place:'place'}}),null);
});

test('the exact fictitious skateboard answer cannot pass as an action, and a question checks observation',async()=>{
 const bogus='Je répète un mouvement cool sur ma planche, tranquille, histoire de ne pas tomber direct. T’en penses quoi ?';
 assert.ok(npcUnsupportedActivity('rio',bogus));
 assert.ok(npcUnsupportedActivity('nova',bogus));
 assert.ok(npcUnsupportedActivity('rio','Là, j’essaie une figure doucement pour pas me casser la figure. Tu veux voir ?'));
 assert.ok(npcUnsupportedActivity('rio','Elle est sous mes pieds, pas dans mes mains.'));
 for(const line of ['ou est telle jaimerais la voir dans tes main ses pas nromal de dire jessaye ,ma planche et de pas voir ta planche','je vois aps de pkmanche sou tes peid','je veux que si tu dit que tu a une planche sou tes pied tu a une pamnche pour vrais sou tes pied','ton object que tu a dans les main il est oje ne le vos pas']){
  assert.equal(npcSkateActivityQuestion(line,true,true),true,line);
 }
 assert.equal(npcSkateActivityQuestion('Je veux acheter un skate.'),false);
 for(const line of ['Je tiens un ballon.', 'Je bois une tasse de thé.', 'J’utilise un tournevis.', 'Je viens de prendre un verre.'])
  assert.ok(npcUnsupportedActivity('nova',line),line);
 assert.equal(npcUnsupportedActivity('nova','J’aime boire du thé quand il fait frais.'),false);
 assert.equal(npcUnsupportedActivity('rio','Parfois, je prends ma planche pour aller travailler.'),false);
 const h=gameHarness();await h.api.sendMessage('Tu répètes en ce moment sur quelle planche?');
 assert.equal(h.state.requests.length,0);
 assert.match(h.state.bubbles.at(-1).textContent,/ne suis pas sur une planche/);
});

test('Hugo’s exact two screenshot questions get different grounded replies and no imaginary street work',()=>{
 const questions=['tu fais quoi ici tu travaille pas','ok sa fais lontemps que tu est la a rien faire ses aps vrais pourquoi est tu stationer la a rien faire'];
 const seen={kind:'street',walking:true,destination:'la Place des possibles',held:true};
 const first=npcActivityFact({...seen,intent:npcActivityQuestion(questions[0])});
 const after=npcActivityFact({...seen,intent:npcActivityQuestion(questions[1],true),repeat:true});
 assert.match(first,/arrêté un instant/);
 assert.match(after,/encore arrêté pour notre jasette/);
 assert.notEqual(first,after);
 assert.match(npcActivityFact({...seen,intent:'stall',walking:false,repeat:true}),/pas en train de travailler/);
 assert.match(npcActivityFact({...seen,intent:'stall',obstructed:true,repeat:true}),/pas encore avancé/);
});

test('a delayed resident cannot prevent another resident answering and the original reply stays in its own history',async()=>{
 const h=gameHarness();
 const first=h.api.sendMessage('Bonjour Nova');
 h.setNpc('iris');
 const next=h.api.sendMessage('Allô Iris');
 assert.equal(h.state.requests.length,2);
 h.state.requests[1].resolve(Response.json({reply:'Allô, de la part d’Iris.',mode:'demo'}));
 await next;
 h.state.requests[0].resolve(Response.json({reply:'Allô, de la part de Nova.',mode:'demo'}));
 await first;
 assert.equal(h.memory.histories.nova.at(-1).content,'Allô, de la part de Nova.');
 assert.equal(h.memory.histories.iris.at(-1).content,'Allô, de la part d’Iris.');
 assert.ok(h.state.bubbles.every(b=>!b.textContent.includes('Nova')));
});

test('even a stalled permission check times out without blocking another resident, and cancellation is safe',async()=>{
 const queue=createDialogueRequests({timeoutMs:12});
 const a=queue.start('hugo',0),b=queue.start('alba',0);
 assert.equal(queue.start('hugo',0),null);
 const stalled=a.run(()=>new Promise(()=>{}));
 assert.equal(await b.run(()=>Promise.resolve('Salut !')),'Salut !');
 queue.finish(b);await assert.rejects(stalled,{name:'TimeoutError'});queue.finish(a);
 const later=queue.start('hugo',0);
 const cancelled=later.run(()=>new Promise(()=>{}));
 queue.cancel('hugo');await assert.rejects(cancelled,{name:'AbortError'});
 assert.equal(queue.pending,false);
});

test('large saves cannot push the latest unicode question out of the safe dialogue envelope',()=>{
 const latest=user('Tu travailles où à 13 h ?');
 const history=[...Array.from({length:4},()=>assistant('🌱'.repeat(800))),latest];
 const input={npc:'alba',localOnly:true,messages:history,campaign:{journal:'🌃'.repeat(4000)},experiences:{story:'é'.repeat(5000)}};
 const result=boundedDialoguePayload(input);
 assert.ok(Buffer.byteLength(result.body)<=19000);
 assert.equal(JSON.parse(result.encode(false)).localOnly,false);
 assert.deepEqual(result.messages.at(-1),latest);
 assert.equal(history.length,5);
 assert.ok(Object.hasOwn(input,'campaign'));
});

test('Hugo’s street projector claims fail closed while his real workbench evidence stays visible',()=>{
 for(const line of [
  'J’attends surtout qu’une lumière s’allume dans le ciel pour installer mon projecteur et montrer un film aux passants.',
  'C’est normal, je ne les allume qu’au début de la séance, quand le jour se couche un peu.',
  'Ah non, c’est pas juste attendre. J’observe, je range, je répare. Le projecteur demandait un petit réglage.'
 ]) assert.equal(npcUnsupportedActivity('hugo',line),true,line);
 assert.equal(npcActivityQuestion('tu atent quoi ici'),'stall');
 assert.equal(npcUnsupportedActivity('hugo','J’ajustais l’objectif du projecteur portatif, ici sur l’établi.'),false);
});

test('a legitimate private refusal can open a public rendezvous draft but does not book or unlock anything',()=>{
 const card=source.slice(source.indexOf('function offerPublicVisitAlternative('),source.indexOf('function recordResidentLine('));
 assert.ok(card.length>0);
 let control,near=true,phone=[];
 const nova={id:'nova'},rig=new Function('state','residentWithinReach','$','actionButton','openCityPhone',
  'let chatNpc=state.current,requestPrompt=null;'+card+'return {offer:offerPublicVisitAlternative,draft:()=>requestPrompt,setNpc:n=>{chatNpc=n;}};')
  ({current:nova},()=>near,()=>({append:b=>control=b}),(label,click)=>({label,click}),(tab,id)=>phone.push([tab,id]));
 assert.equal(rig.offer(nova,{status:'declined',kind:'withdrawal'}),false);
 assert.equal(rig.offer(nova,{status:'declined',kind:'apartment'}),true);
 assert.match(control.label,/lieu public/);assert.deepEqual(phone,[]);
 near=false;control.click();assert.deepEqual(phone,[]);
 near=true;control.click();
 assert.deepEqual(phone,[['meeting','nova']]);assert.equal(rig.draft(),'Rendez-vous dans un lieu public');
 rig.setNpc({id:'iris'});control.click();assert.equal(phone.length,1);
});

test('pausing cancels pending dialogue once, leaves the user turn intact and ignores late responses',async()=>{
 const manager=createDialogueRequests({timeoutMs:5000});
 const memory=createConversationMemory(null,['nova']);
 memory.histories.nova=[user('Bonjour')];
 const r=manager.start('nova',memory.revision('nova'));
 let reply;
 const inProgress=r.run(()=>new Promise(resolve=>reply=resolve));
 const cancelled=[];
 manager.cancelAll(req=>cancelled.push(req.npcId));manager.cancelAll(req=>cancelled.push(req.npcId));
 reply('A late reply');
 await assert.rejects(inProgress,{name:'AbortError'});
 assert.deepEqual(cancelled,['nova']);assert.equal(manager.pending,false);
 assert.deepEqual(memory.histories.nova,[user('Bonjour')]);
 assert.ok(manager.start('nova',memory.revision('nova')));
});

test('the chat can restore an unanswered question from saved history without replaying it or overwriting a draft',()=>{
 const question='tu amrche pas vite';
 const prior=createConversationMemory(null,['ilan','iris']);
 prior.histories.ilan=[{role:'assistant',content:'Salut.'},{role:'user',content:question}];
 const {histories}=createConversationMemory(JSON.parse(JSON.stringify(prior.snapshot())),['ilan','iris']);
 assert.equal(unansweredResidentQuestion(histories.ilan),question);
 assert.equal(unansweredResidentQuestion(histories.iris),null);
 assert.equal(unansweredResidentQuestion([{role:'user',content:'api key: Secret56789'}]),null);
 const part=source.slice(source.indexOf('function showUnansweredQuestion('),source.indexOf('function syncChatComposer('));
 let control,focused=0,notices=0,rendered=0,request=null;
 const field={value:'garde ce brouillon',focus(){focused++;}};
 const node={isConnected:true,append(_,button){control=button;},classList:{add(){}}};
 const deps={chatNpc:{id:'ilan'},histories,unansweredResidentQuestion,$:()=>field,bubble:()=>{rendered++;return node;},
  dialogueRequests:{get:()=>request},toast:()=>notices++,actionButton:(label,click)=>({label,click})};
 const show=new Function(...Object.keys(deps),part+';return showUnansweredQuestion;')(...Object.values(deps));
 show('ilan',question);assert.equal(rendered,1);assert.match(node.textContent,/pas de réponse enregistrée/);
 assert.equal(control.label,'Remettre dans la saisie');
 control.click();assert.equal(notices,1);assert.equal(field.value,'garde ce brouillon');assert.equal(focused,0);
 field.value='';request={};control.click();assert.equal(field.value,'');
 request=null;control.click();assert.equal(field.value,question);assert.equal(focused,1);assert.equal(histories.ilan.length,2);
 histories.ilan.push({role:'assistant',content:'Je reprends mon chemin.'});field.value='';control.click();assert.equal(field.value,'');
 assert.equal(unansweredResidentQuestion(histories.ilan),null);
 assert.match(source,/if\(pending\)\{pending.waiting=bubble[\s\S]{0,120}else\{[\s\S]{0,180}showUnansweredQuestion/);
});

test('a confirmed provider spend refusal preserves the asked question without a fake reply or a God repair case',async()=>{
 const h=gameHarness(),question='Ça va, Nova ?';
 const inFlight=h.api.sendMessage(question);
 assert.equal(h.state.requests.length,1);
 h.state.requests[0].resolve(Response.json({error:'Limite atteinte',code:'provider_spend_limit'},
  {status:429,headers:{'X-Neon-Spend-Limit':'project'}}));
 await inFlight;
 assert.equal(h.memory.histories.nova.at(-1).role,'user');
 assert.equal(h.memory.histories.nova.at(-1).content,question);
 assert.match(h.state.bubbles.at(-1).textContent,/limite de dépenses/);
 assert.deepEqual(h.godWorkshop.list(),[]);
 assert.equal(h.state.requests.length,1);
});

test('DG-03/06: resume Pavel and Zara independently after reload and prune old chatter before out-of-order replies',async()=>{
 const rs={pavel:{id:'pavel',name:'Pavel'},zara:{id:'zara',name:'Zara'}};
 const messages=[...Array.from({length:60},(_,i)=>user('Banalité ' + i)),assistant('Le prototype attend une fixation.')];
 const before=JSON.parse(JSON.stringify(createConversationMemory({version:1,npcs:{pavel:messages,zara:[assistant('Mon devis de veste est prêt.')]}},['pavel','zara']).snapshot()));
 const h=gameHarness({prior:before,withResidents:rs,priorKnowledge:{pavel:{flags:[],notes:[]},zara:{flags:[],notes:[]}}});
 const p=h.api.sendMessage('Reprenons la fixation du prototype.');
 const first=h.state.requests[0];
 assert.ok(first);h.setNpc('zara');
 const z=h.api.sendMessage('Reprenons le devis de la veste.');
 const second=h.state.requests[1];
 const sent=h.state.requests.map(r=>JSON.parse(r.options.body));
 assert.deepEqual(sent.map(r=>r.npc),['pavel','zara']);
 assert.ok(sent[0].messages.some(m=>m.content==='Le prototype attend une fixation.'));
 assert.ok(!sent[0].messages.some(m=>m.content==='Banalité 0'||m.content.includes('devis')));
 assert.ok(sent[1].messages.some(m=>m.content==='Mon devis de veste est prêt.'));
 assert.ok(!sent[1].messages.some(m=>m.content.includes('prototype')));
 second.resolve({ok:true,json:async()=>({mode:'demo',reply:'Pour le devis, regarde le croquis avant de choisir.'})});await z;
 first.resolve({ok:true,json:async()=>({mode:'demo',reply:'On vérifiera cette fixation au prochain essai.'})});await p;
 assert.match(h.memory.histories.pavel.at(-1).content,/fixation/);
 assert.match(h.memory.histories.zara.at(-1).content,/devis/);
 assert.ok(!h.state.bubbles.some(b=>b.textContent.includes('fixation')));
 assert.equal(h.state.saves.at(-1).conversations.npcs.pavel.at(-1).content,'On vérifiera cette fixation au prochain essai.');
});

test('DG-04: a delayed room-bound reply does not confirm an action in the old room',async()=>{
 const h=gameHarness();
 const pending=h.api.sendMessage('Est-ce que le calibrage est terminé ?');
 assert.equal(h.state.requests.length,1);
 h.state.residentRoom={kind:'room',loc:{venueId:'atelier',buildingId:'building-2',floor:1}};
 h.state.requests[0].resolve(Response.json({mode:'openai',reply:'Oui, le calibrage est terminé.',clue:'unwanted',
  relationshipState:{version:1,npcs:{nova:{trust:100}}}}));
 await pending;
 assert.match(h.state.bubbles.at(-1).textContent,/lieu a changé.*n’est pas confirmée/);
 assert.equal(h.memory.histories.nova.at(-1).role,'user');
 assert.deepEqual(h.state.discoveries,[]);
 assert.equal(h.api.getRelationships().npcs.nova.trust,30);
 const other=h.api.sendMessage('Tu aimes le jazz ?');
 assert.equal(h.state.requests.length,2);
 h.state.residentRoom={kind:'street',publicArea:{id:'park'}};
 h.state.requests[1].resolve(Response.json({mode:'openai',reply:'Oui, surtout les petites formations.'}));
 await other;
 assert.equal(h.memory.histories.nova.at(-1).content,'Oui, surtout les petites formations.');
});

test('DG-04: returning to the same room does not revalidate that visit’s delayed reply',async()=>{
 const h=gameHarness(),question='Est-ce que le calibrage est terminé ?',answer='Oui, le calibrage est terminé ici.';
 const pending=h.api.sendMessage(question);
 h.state.scene='street';h.state.sceneVisitRevision++;
 h.state.scene='test:bar';h.state.sceneVisitRevision++;
 h.state.requests[0].resolve(Response.json({mode:'demo',reply:answer,clue:'unwanted'}));
 await pending;
 assert.match(h.state.bubbles.at(-1).textContent,/lieu a changé.*reste dans le fil/);
 assert.equal(h.memory.histories.nova.at(-1).content,question);
 assert.equal(h.memory.histories.nova.some(m=>m.content===answer),false);
 assert.equal(h.state.requests.length,1);
 assert.deepEqual(h.state.discoveries,[]);
 const control=h.api.sendMessage('Tu aimes le jazz ?');
 h.state.sceneVisitRevision+=2;
 h.state.requests[1].resolve(Response.json({mode:'demo',reply:'Oui, les trios surtout.'}));
 await control;
 assert.equal(h.memory.histories.nova.at(-1).content,'Oui, les trios surtout.');
});

test('DG-01: hold an identical unsolicited draft without editing the published reply; allow an explicit repeat',async()=>{
 const h=gameHarness(),line='On n’a pas encore reçu le devis.';
 const incoming=async(q,reply,extra={})=>{
  const pending=h.api.sendMessage(q);
  h.state.requests.at(-1).resolve(Response.json({mode:'openai',reply,...extra}));
  await pending;
 };
 await incoming('On attend quoi pour lancer ça ?',line);
 const published=structuredClone(h.memory.histories.nova.at(-1));
 await incoming('Qui va récupérer le devis ?', "On n'a pas encore  reçu le devis.",{clue:'unwanted'});
 assert.match(h.state.bubbles.at(-1).textContent,/répétée.*question reste/);
 assert.equal(h.memory.histories.nova.filter(m=>m.content===line).length,1);
 assert.deepEqual(h.memory.histories.nova.at(-2),published);
 assert.equal(h.memory.histories.nova.at(-1).role,'user');assert.deepEqual(h.state.discoveries,[]);
 await incoming('Pourquoi tu répètes la même chose ?',line);
 assert.equal(h.memory.histories.nova.at(-1).role,'user');
 await incoming('Peux-tu répéter ?',line);
 assert.equal(h.memory.histories.nova.filter(m=>m.content===line).length,2);
});

test('DG-09: an exercise can replay a step and then simplify it without opening a new subject',async()=>{
 const h=gameHarness(),line='Place la fiche bleue à gauche du repère.';
 const incoming=async(q,reply)=>{
  const pending=h.api.sendMessage(q);
  h.state.requests.at(-1).resolve(Response.json({mode:'openai',reply}));
  await pending;
 };
 await incoming('Comment je place cette fiche ?',line);
 for(const q of ['Tu as écrit « peux-tu répéter » ?', 'Pourquoi tu dis toujours ça, même en mots plus simples ?', 'Ne répète pas la consigne.', 'Répète pas la consigne.']){
  await incoming(q,line);
  assert.equal(h.memory.histories.nova.at(-1).role,'user');
 }
 for(const q of ['S’il te plaît, redis-moi la consigne.', 'On peut refaire cette étape ?', 'Peux-tu me redire la première étape ?']){
  await incoming(q,line);
  assert.equal(h.memory.histories.nova.at(-1).content,line);
 }
 await incoming('Explique-le en mots plus simples.',line);
 assert.equal(h.memory.histories.nova.at(-1).role,'user');
 const simple='La fiche bleue va juste à gauche du trait.';
 await incoming('Reformule sans le mot repère.',simple);
 assert.deepEqual(h.memory.histories.nova.slice(-2).map(m=>m.content),['Reformule sans le mot repère.',simple]);
 assert.equal(h.state.requests.length,10);
 assert.deepEqual(h.state.discoveries,[]);
});

test('ARCH-T21: a repeated introduction leaves an actionable trace without rewriting the history',async()=>{
 const h=gameHarness(),line='Moi, c’est Nova. Je travaille à l’atelier.',q='Qui tient le comptoir ?';
 const feed=async(question,reply)=>{
  const pending=h.api.sendMessage(question),r=h.state.requests.at(-1);
  r.resolve(Response.json({mode:'openai',reply}));await pending;return JSON.parse(r.options.body);
 };
 const important=structuredClone(h.knowledge.nova.memory);
 await feed('On se connaît ?',line);await feed('Tu es là ce matin ?',line);await feed(q,line);
 assert.equal(h.state.requests.length,3);
 assert.equal(h.godWorkshop.list()[0].reason,'repeated_reply');
 assert.ok(!JSON.stringify(h.godWorkshop.snapshot()).includes(q));
 const wire=await feed(q,'Iris tient le comptoir.');
 assert.equal(wire.dialogueRepair,'repetition');assert.equal(wire.messages.filter(m=>m.content===q).length,1);
 assert.equal(h.memory.histories.nova.filter(m=>m.content===q).length,2);
 assert.equal(h.memory.histories.nova.filter(m=>m.content===line).length,1);
 assert.deepEqual(h.knowledge.nova.memory,important);
 assert.equal(h.godWorkshop.list()[0].state,'diagnostic');
});

test('DG-02: three different generic deflections do not close a precise question or alter the published dialogue',async()=>{
 const h=gameHarness(),question='Qui va récupérer le devis ?';
 const feed=async(reply,extra={})=>{
  const pending=h.api.sendMessage(question),r=h.state.requests.at(-1);
  const wire=JSON.parse(r.options.body);
  r.resolve(Response.json({mode:'openai',reply,...extra}));await pending;return wire;
 };
 const published=assistant('Le devis a été déposé au comptoir.');
 h.memory.histories.nova=[published];
 for(const [i,filler] of ['On devra en reparler plus tard.', 'C’est un point à clarifier.', 'Il faudra y revenir ensemble.'].entries()){
  const payload=await feed(filler,{clue:'unwanted'});
  assert.equal(payload.messages.filter(m=>m.content===question).length,1);
  assert.equal(payload.dialogueRepair,i?'repetition':undefined);
  assert.equal(unansweredResidentQuestion(h.memory.histories.nova),question);
  assert.equal(h.memory.histories.nova.filter(m=>m.role==='user'&&m.content===question).length,1);
  assert.equal(h.state.bubbles.filter(m=>m.role==='user'&&m.textContent===question).length,1);
  assert.match(h.state.bubbles.at(-1).textContent,/détail demandé.*question reste/);
  assert.deepEqual(h.memory.histories.nova.filter(m=>m.role==='assistant'),[published]);
 }
 assert.deepEqual(h.state.discoveries,[]);
 assert.equal(h.godWorkshop.list().length,1);
 assert.equal(h.godWorkshop.list()[0].reason,'precise_question_unanswered');
 assert.ok(!JSON.stringify(h.godWorkshop.snapshot()).includes(question));
 const limit='Je ne sais pas encore qui récupérera le devis : aucun nom n’a été communiqué au comptoir.';
 await feed(limit);
 assert.equal(h.memory.histories.nova.filter(m=>m.role==='user'&&m.content===question).length,1);
 assert.equal(unansweredResidentQuestion(h.memory.histories.nova),null);
 assert.deepEqual(h.memory.histories.nova.filter(m=>m.role==='assistant'),[published,assistant(limit)]);
 assert.equal(h.godWorkshop.list()[0].state,'diagnostic');
});
