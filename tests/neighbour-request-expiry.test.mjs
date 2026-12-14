import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createLifeSimulation} from '../simulation.mjs';
import {characters} from '../characters.mjs';
import {socialEvidenceStillPresent} from '../world-observation.mjs';
import {createDialogueRequests} from '../public/conversation-memory.js';

const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const source=game.slice(game.indexOf('function generateNeighbourReply('),game.indexOf("$('#gameUseOpenAI').onchange"));
const statusSource=game.slice(game.indexOf('function showNeighbourSpeechStatus('),game.indexOf('function generateNeighbourReply('));
const stopSource=game.slice(game.indexOf('function stopNeighbourAI('),game.indexOf('function stopSessionAI('));
const turn=id=>({speakerId:id});
function fixture(permission=async()=>true,{sceneWorldEvidence=()=>({}),socialWorldEvidence=()=>[],soloActor='kael',soloPlace='marche'}={}){
 const queue=createDialogueRequests({timeoutMs:100}),requests=[];
 const life=createLifeSimulation(characters.filter(n=>n.id==='kael'),null,1000,{startMinute:1000,minutesPerSecond:1/60,openAvenue:true});
 const mover=life.get('kael'),goal={x:4.5,z:-20};
 Object.assign(mover,{x:4.5,z:-32,route:[goal],destination:goal,walking:true,publicMotion:null});
 const node={textContent:''},document={hidden:false},useOpenAI={checked:true};
 const {run,stop,paint}=runInNewContext(stopSource+statusSource+source+'({run:generateNeighbourReply,stop:stopNeighbourAI,paint:showNeighbourSpeechStatus})',{
  qaMode:false,started:true,worldSession:{owned:true},apiAvailable:true,$:id=>id==='#observerOpenAIState'?node:useOpenAI,document,providerSpendGate:{status:()=>false},
  life,neighbourAIRequests:queue,laneAvailable:()=>true,PLACES:{marche:{},cafe:{}},neighbourAICadence:{take:()=>true},
  citySocial:{relation:()=>({})},neighbourLife:{},crypto:{getRandomValues:x=>x},sceneWorldEvidence,socialWorldEvidence,socialEvidenceStillPresent,
  citizenMemory:{subjects:()=>[]},personalInitiatives:null,apiBudget:{take:permission},refreshAPIBudgetLabel(){},
  neighbourSpeechStatus:'waiting',npcOverseerReference:()=>false,
  fetch:(_url,{signal,body})=>new Promise(resolve=>requests.push({signal,resolve,payload:JSON.parse(body)}))
 });
 const start=()=>run({actors:[{id:'alba'},{id:'iris'}],ex:{place:'street',lines:[turn('alba'),turn('iris')],context:[{},{}]},now:1});
 return {queue,requests,mover,life,start,stop,paint,document,node,
  solo:()=>run({actors:[{id:soloActor}],ex:{place:soloPlace,solo:true,lines:[turn(soloActor)],context:[{}]},now:2})};
}
test('ARCH-T19: timeout frees the real neighbourhood request lane without publishing the old return',async()=>{
 const {requests,life,mover,start}=fixture();
 const first=start();await new Promise(setImmediate);assert.equal(requests.length,1);assert.equal(start(),null);
 for(let i=0;i<10;i++)life.advance(.2);
 assert.ok(mover.z>-31,'unrelated resident continues the real route');
 assert.equal(await first,null);assert.equal(requests[0].signal.aborted,true);
 const second=start();await new Promise(setImmediate);assert.equal(requests.length,2);
 let decoded=false;
 requests[0].resolve({ok:true,json(){decoded=true;}});
 requests[1].resolve(Response.json({mode:'openai',lines:['Allô, Alba.','Salut, Iris.']}));
 assert.deepEqual((await second).lines,['Allô, Alba.','Salut, Iris.']);assert.equal(decoded,false);
});

test('ARCH-T19: a permission resolved after timeout cannot start a provider request',async()=>{
 let permit;
 const {start,requests,queue}=fixture(()=>new Promise(resolve=>{permit=resolve;}));
 assert.equal(await start(),null);
 permit(true);await new Promise(setImmediate);
 assert.equal(requests.length,0);assert.equal(queue.pending,false);
});


test('after hiding and reopening, the cancelled request is no longer described as preparing a conversation',async()=>{
 const f=fixture(),inFlight=f.start();
 await new Promise(setImmediate);
 assert.equal(f.requests.length,1);
 assert.match(f.node.textContent,/en préparation/);
 f.document.hidden=true;f.stop();f.document.hidden=false;f.paint();
 assert.equal(f.requests[0].signal.aborted,true);
 assert.match(f.node.textContent,/Les habitants parlent/);
 const next=f.start();
 assert.equal(await inFlight,null);
 await new Promise(setImmediate);
 assert.match(f.node.textContent,/en préparation/,'old finalizer cannot reset the next request');
 f.requests[0].resolve(Response.json({mode:'openai',lines:['Ancien retour','À ignorer']}));
 f.requests[1].resolve(Response.json({mode:'openai',lines:['Salut, Alba.','Salut, Iris.']}));
 assert.deepEqual((await next).lines,['Salut, Alba.','Salut, Iris.']);
 assert.match(f.node.textContent,/Une réponse OpenAI a été reçue/);
});

test('if the local request permission is declined, the Observatory returns to waiting without sending',async()=>{
 const f=fixture(async()=>false),result=f.start();
 assert.match(f.node.textContent,/en préparation/);
 assert.equal(await result,null);
 assert.equal(f.requests.length,0);
 assert.equal(f.queue.pending,false);
 assert.match(f.node.textContent,/Les habitants parlent/);
});


test('an offscreen thought uses the resident’s own witnessed scene, and stale evidence cancels the return',async()=>{
 let visible=['Étal de semences'];
 const f=fixture(undefined,{
  sceneWorldEvidence:()=>[{id:'kael',place:'Marché circulaire',visible:[]}],
  socialWorldEvidence:(ids,place)=>{assert.deepEqual([...ids],['kael']);assert.equal(place,'marche');
   return [{id:'kael',place:'Marché circulaire',visible:[...visible]}];}
 });
 assert.equal(fixture().solo(),null,'without a witnessed place, no request is sent');
 const first=f.solo();await new Promise(setImmediate);
 assert.deepEqual(f.requests[0].payload.generation.world,[{id:'kael',place:'Marché circulaire',visible:['Étal de semences']}]);
 visible=[];
 f.requests[0].resolve(Response.json({mode:'openai',lines:['Tiens, les semences sont encore exposées.']}));
 assert.equal(await first,null);
 const next=f.solo();await new Promise(setImmediate);
 f.requests[1].resolve(Response.json({mode:'openai',lines:['Je repasserai plus tard.']}));
 assert.deepEqual((await next).lines,['Je repasserai plus tard.']);
});


test('when the last wash expires, an offscreen thought cannot claim it is still recent',async()=>{
 let recent={kind:'washed_cup',minute:790};
 const f=fixture(undefined,{soloActor:'oscar',soloPlace:'cafe',socialWorldEvidence:()=>[
  {id:'oscar',place:'Café des Aurores',visible:['Évier'],...(recent?{recent}:{})}
 ]});
 const start=async()=>{const result=f.solo();await new Promise(setImmediate);return {result,request:f.requests.at(-1)};};
 const stale=await start();assert.equal(stale.request.payload.generation.world[0].recent.minute,790);
 recent=null;
 stale.request.resolve(Response.json({mode:'openai',lines:['Je viens de finir la vaisselle.']}));
 assert.equal(await stale.result,null);
 recent={kind:'washed_cup',minute:802};
 const fresh=await start();
 fresh.request.resolve(Response.json({mode:'openai',lines:['Encore une tasse de faite.']}));
 const heard=await fresh.result;
 assert.deepEqual(heard.lines,['Encore une tasse de faite.']);
 assert.equal(heard.checkWorld(),true);
 recent=null;
 assert.equal(heard.checkWorld(),false,'also recheck before playback or archiving');
});
