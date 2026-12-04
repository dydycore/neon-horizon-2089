import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createLifeSimulation} from '../simulation.mjs';
import {characters} from '../characters.mjs';
import {createDialogueRequests} from '../public/conversation-memory.js';

const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const source=game.slice(game.indexOf('function generateNeighbourReply('),game.indexOf("$('#gameUseOpenAI').onchange"));
const turn=id=>({speakerId:id});
function fixture(permission=async()=>true){
 const queue=createDialogueRequests({timeoutMs:100}),requests=[];
 const life=createLifeSimulation(characters.filter(n=>n.id==='kael'),null,1000,{startMinute:1000,minutesPerSecond:1/60,openAvenue:true});
 const mover=life.get('kael'),goal={x:4.5,z:-20};
 Object.assign(mover,{x:4.5,z:-32,route:[goal],destination:goal,walking:true,publicMotion:null});
 const run=runInNewContext(source+'generateNeighbourReply',{
  qaMode:false,started:true,worldSession:{owned:true},apiAvailable:true,$:()=>({checked:true}),document:{hidden:false},
  life,neighbourAIRequests:queue,laneAvailable:()=>true,PLACES:{},neighbourAICadence:{take:()=>true},
  citySocial:{relation:()=>({})},neighbourLife:{},crypto:{getRandomValues:x=>x},sceneWorldEvidence:()=>({}),
  citizenMemory:{subjects:()=>[]},personalInitiatives:null,apiBudget:{take:permission},refreshAPIBudgetLabel(){},
  showNeighbourSpeechStatus(){},neighbourSpeechStatus:'',npcOverseerReference:()=>false,
  fetch:(_url,{signal})=>new Promise(resolve=>requests.push({signal,resolve}))
 });
 const start=()=>run({actors:[{id:'alba'},{id:'iris'}],ex:{place:'street',lines:[turn('alba'),turn('iris')],context:[{},{}]},now:1});
 return {queue,requests,mover,life,start};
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
