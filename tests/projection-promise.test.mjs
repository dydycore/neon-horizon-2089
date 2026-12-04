import {isResonanceIllustrationRequest} from '../public/city-player-requests.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGodWorkshop,createProjectionPromises,validateGodWorkshop} from '../public/god-workshop.js';
import {CINEMA_SURFACE,createCinemaSurfaceCases} from '../public/cinema-surface.js';
const roomId='building-8:venue:cinema',film='last-tram',resident='diego';
test('the rendered message cannot claim Diego played a film while no engine evidence exists',()=>{
 const board=createGodWorkshop(),promises=createProjectionPromises(board);
 assert.match(promises.observe({resident,line:'Oui, j’ai lancé le film. La séance est en cours !',minute:45}),/ne peux pas confirmer/);
 assert.equal(board.list()[0].reason,'projection_unproven');
 const belief=promises.observe({resident,line:'Je crois que le film joue déjà.',minute:45});
 assert.match(belief,/Je croyais vraiment.*Désolé.*ne peux pas te confirmer/);
 assert.match(promises.observe({resident,line:'Je vais lancer la projection pour toi.',minute:46}),/ne peux pas confirmer/);
 const info='Le cinéma rouvre ce soir, mais je ne lance rien maintenant.';
 assert.equal(promises.observe({resident,line:info,minute:46}),info);
 assert.equal(board.list()[0].state,'diagnostic');
 assert.ok(!JSON.stringify(board.snapshot()).includes('lancé'));
});
test('requested, genuinely planned, and frame-observed remain different with old saves supported',()=>{
 const board=createGodWorkshop(),promises=createProjectionPromises(board),surface=createCinemaSurfaceCases();
 const input={roomId,film,requester:resident,at:50};
 const task={resident,roomId,film,minute:50};
 assert.ok(promises.request(task));assert.equal(board.list()[0].reason,'projection_requested');
 assert.equal(promises.confirmFrame({...task,witness:surface.latest(roomId,film)}),false);
 const booking=surface.prepare(input,true);
 assert.ok(promises.request({...task,booking}));assert.equal(board.list()[0].reason,'projection_planned');
 assert.ok(validateGodWorkshop(board.snapshot(),id=>id===resident));
 const wrongRoom='building-9:venue:cinema';
 promises.request({resident,roomId:wrongRoom,film,minute:51});
 promises.request({resident,roomId,film:'avenue-light',minute:51});
 const record=surface.start({...input,at:52});
 const observe={roomId,screenId:CINEMA_SURFACE.id,sequence:record.sequence,attempt:record.attempts,visible:true,sampleMask:3,at:52};
 assert.equal(surface.observe({...observe,mediaTime:0,sample:111}),false);
 assert.equal(promises.confirmFrame({roomId,film,minute:52,witness:surface.live()}),false);
 assert.ok(surface.observe({...observe,mediaTime:.2,sample:221}));
 assert.equal(promises.confirmFrame({roomId,film,minute:52,witness:surface.live()}),true);
 const done=board.list().filter(r=>r.state==='verified');
 assert.equal(done.length,1);assert.equal(done[0].target,resident+':'+roomId+':'+film);
 assert.equal(done[0].proof,'projection_frames');
 assert.equal(createGodWorkshop(board.snapshot()).list().filter(r=>r.state==='verified').length,1);
});

test('the real player chat handler corrects a false service reply before rendering or saving it',async()=>{
 const {readFileSync}=await import('node:fs');
 const {decodeDialogueResponse,dialogueFailureCode}=await import('../public/god-workshop.js');
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const source=game.slice(game.indexOf('async function sendMessage(txt)'),game.indexOf('function stopNeighbourAI()'));
 const board=createGodWorkshop(),projectionPromises=createProjectionPromises(board);
 const histories={},ui=[],saves=[];let requests=0;
 const no=()=>false,none=()=>null,obj=()=>({}),other=()=>({stage:0});
 const node={scrollTop:0,scrollHeight:1};
 const request={revision:1,run:fn=>fn(new AbortController().signal)};
 let current=null;
 const raw='Je crois que le film joue : j’ai lancé le film sur le grand écran.';
 const env={isResonanceIllustrationRequest,chatNpc:{id:'diego',name:'Diego'},dialogueRequests:{get:()=>current,start:()=>(current=request),finish:()=>{current=null;}},
  cityRequests:{witness(){}},life:{minute:58,paused:false,context:obj},explore:{current:null,snapshot:obj,experiencePayload:obj},
  containsObviousSecret:no,sanitizeConversationMessages:v=>v,npcOverseerReference:no,npcGroundedObjectQuestion:none,npcSkateActivityQuestion:no,
  concreteMoveRequest:no,observedActivityAnswer:none,airAddressAnswer:no,localWhereabouts:none,doorVisitMemoryReply:none,
  answerEscort:no,chairMoveAssistance:no,seatAssistance:no,playerRequestIntent:no,phoneIntent:no,localReferral:none,getRelationship:obj,
  influence:{report:none,interact:none},alcohol:{report:other},supply:{publicReply:none},locateNeighbour:none,crafting:{interact:none},
  cityStories:{ask:none},personalInitiatives:{reply:none},cityDirector:{publicReply:none},histories,relationships:{npcs:{}},
  discoveredClues:[],seen:[],knowledge:{},worldDay:()=>1,boundedDialoguePayload:()=>({encode:()=>JSON.stringify({npc:'diego'})}),
  conversationMemory:{revision:()=>1,isCurrent:()=>true},syncChatComposer(){},bubble(role,text){const el={role,textContent:text,isConnected:true,classList:{add(){}}};ui.push(el);return el;},
  saveLife:()=>saves.push(JSON.parse(JSON.stringify(histories))),directAPIPermit:no,
  recordResidentLine(n,question,line){histories[n.id].push({role:'user',content:question},{role:'assistant',content:line});saves.push(structuredClone(histories));},
  fetch:async path=>{requests++;assert.equal(path,'/api/chat');return Response.json({reply:raw,mode:'demo'});},decodeDialogueResponse,dialogueFailureCode,
  npcUnbackedEscort:no,npcUnsupportedActivity:no,projectionPromises,godWorkshop:board,rememberDiscovery(){},
  renderChatLife(){},updateMode(){},$:()=>node};
 const send=new Function(...Object.keys(env),'let chatVoiceUntil=0;'+source+'\nreturn sendMessage;')(...Object.values(env));
 await send('Ça va ?');
 assert.equal(ui[0].role,'user');assert.match(ui[1].textContent,/Désolé.*ne peux pas te confirmer/);
 assert.equal(histories.diego.at(-1).content,ui[1].textContent);
 assert.equal(saves.at(-1).diego.at(-1).content,ui[1].textContent);
 assert.equal(board.list()[0].reason,'projection_unproven');
 assert.equal(board.list()[0].state,'diagnostic');
 const before=structuredClone(histories.diego),cases=board.snapshot();
 await send('Mais le grand écran est noir, je ne vois pas d’image.');
 assert.equal(requests,1);
 assert.deepEqual(histories.diego.slice(0,-2),before);
 assert.match(histories.diego.at(-1).content,/pris le lancement pour une preuve.*ne relance rien/);
 assert.deepEqual(board.snapshot(),cases);
});
