import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server.mjs';
import {createNarrativeState,getNarrativeContext,validateNarrativeState} from '../narrative-world.mjs';
import {createExperiences,recordExperience} from '../experiences.mjs';
import {createRelationships} from '../relationships.mjs';

const origin='https://v13-context.test',copy=value=>JSON.parse(JSON.stringify(value));
// This noncredential only selects the server's mocked OpenAI branch. Every test
// intercepts fetch before calling it; no network or real API credential is used.
const mockEnv={OPENAI_API_KEY:'not-a-real-credential-test-only'};
let requestId=0;
const narrativeFor=npc=>createNarrativeState({inspected:['nw_pause','nw_shade'],choices:{recording:'local',guide:npc}});
const dataFor=(npc='iris',narrative=narrativeFor(npc))=>({npc,messages:[{role:'user',content:'Bonjour.'}],...(narrative===undefined?{}:{narrative})});
function request(data){
 return new Request(origin+'/api/chat',{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':'v13-context-'+(++requestId)},body:JSON.stringify(data)});
}
function mockOpenAI(t){
 const sent=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(url,'https://api.openai.com/v1/responses');assert.equal(options.method,'POST');
  sent.push(JSON.parse(options.body));
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:'Bonjour, nous pouvons en parler ici.'}]}]});
 });
 return sent;
}

test('only the chosen NPC receives the narrow route request, not arbitrary notebook text',async t=>{
 const sent=mockOpenAI(t);
 for(const npc of ['iris','orion']){
  const data=dataFor(npc),ownContext=getNarrativeContext(data.narrative,npc);
  data.narrative.lastEvent.notice='private-notebook-sentinel-for-no-model';
  const before=copy(data),response=await worker.fetch(request(data),mockEnv);
  assert.equal(response.status,200);assert.equal((await response.json()).mode,'openai');
  const body=sent.at(-1);assert.ok(body.instructions.includes(ownContext));
  const other=npc==='iris'?'orion':'iris';
  assert.ok(!body.instructions.includes(getNarrativeContext(narrativeFor(other),other)));
  assert.doesNotMatch(JSON.stringify(body),/private-notebook-sentinel-for-no-model|not-a-real-credential-test-only|nw_pause|nw_shade/);
  assert.deepEqual(body.input,data.messages);assert.equal(body.store,false);assert.deepEqual(data,before);
 }
 assert.equal(sent.length,2);
});

test('no prepared request is disclosed when notebook context is omitted',async t=>{
 const sent=mockOpenAI(t);
 for(const npc of ['iris','orion','kael']){
  const data={npc,messages:[{role:'user',content:'Bonjour.'}]};
  assert.equal((await worker.fetch(request(data),mockEnv)).status,200);
  for(const recipient of ['iris','orion'])assert.ok(!sent.at(-1).instructions.includes(getNarrativeContext(narrativeFor(recipient),recipient)));
 }
});

test('narrative input rejects other recipients, private choices, full notebooks and unknown fields before model dispatch',async t=>{
 const sent=mockOpenAI(t),invalid=[];
 const change=mutate=>{const data=dataFor();mutate(data);invalid.push(data);};
 change(d=>d.npc='orion');change(d=>d.npc='kael');
 change(d=>d.narrative.choices.guide='private');change(d=>d.narrative.choices.guide=null);
 change(d=>d.narrative.choices.guide='nova');change(d=>d.narrative.choices.recording=null);
 change(d=>d.narrative.choices={guide:'iris',recording:'local'});
 change(d=>d.narrative.inspected=['nw_pause']);
 change(d=>d.narrative.inspected=['nw_shade']);
 change(d=>d.narrative.inspected.push('nw_chime'));
 change(d=>d.narrative.inspected.push('nw_date','nw_route'));
 change(d=>{d.narrative.inspected.push('nw_date','nw_route');d.narrative.comparisons=['nw_date:nw_route'];});
 change(d=>{d.narrative.inspected.push('nw_date','nw_route');d.narrative.comparisons=['nw_date:nw_route'];d.narrative.corroborated=['nw_date'];});
 change(d=>d.narrative.comparisons=['nw_date:nw_route']);
 change(d=>d.narrative.corroborated=['nw_date']);
 for(const field of ['notes','journal','npcs','text','instructions','source'])change(d=>d.narrative[field]='other-resident-private-sentinel');
 change(d=>d.narrative.choices.note='other-resident-private-sentinel');
 change(d=>d.narrative.lastEvent.note='other-resident-private-sentinel');
 change(d=>d.narrative.lastEvent.notice='x'.repeat(201));
 change(d=>d.narrative.version=2);change(d=>delete d.narrative.lastEvent);
 for(const narrative of [null,[],{},'other-resident-private-sentinel'])invalid.push({...dataFor(),narrative});
 for(const data of invalid)assert.equal((await worker.fetch(request(data),mockEnv)).status,400,JSON.stringify(data.narrative));
 assert.equal(sent.length,0);
});

test('the 600-character serialized narrative boundary is enforced before dispatch',async t=>{
 const sent=mockOpenAI(t);
 function sizedNarrative(size){
  const narrative=narrativeFor('iris'),extra=size-JSON.stringify(narrative).length;
  narrative.lastEvent.notice='\u0000'.repeat(Math.floor(extra/6))+'x'.repeat(extra%6);
  assert.equal(JSON.stringify(narrative).length,size);assert.equal(validateNarrativeState(narrative),true);
  return narrative;
 }
 for(const size of [599,600])assert.equal((await worker.fetch(request(dataFor('iris',sizedNarrative(size))),mockEnv)).status,200);
 for(const size of [601,700])assert.equal((await worker.fetch(request(dataFor('iris',sizedNarrative(size))),mockEnv)).status,400);
 assert.equal(sent.length,2);
 for(const body of sent)assert.doesNotMatch(JSON.stringify(body),/\\u0000/);
});

test('selected-resident memories and receipts do not disclose another resident or free-text notes',async t=>{
 const sent=mockOpenAI(t);
 let experiences=recordExperience(createExperiences(),{activityId:'repair_radio',cycle:1,venueId:'atelier',day:1,witnessIds:['kael']}).state;
 experiences=recordExperience(experiences,{activityId:'grow_planter',cycle:1,venueId:'jardin',day:1,witnessIds:['iris']}).state;
 const data=dataFor('iris');
 data.experiences={version:1,npcs:{iris:{...experiences.npcs.iris,notes:'other-resident-private-sentinel',memories:experiences.npcs.iris.memories.map(memory=>({...memory,text:'other-resident-private-sentinel'}))}}};
 data.relationships=createRelationships({version:1,npcs:{iris:{trust:42,sharedActions:['grow_planter']}}});
 data.relationships.npcs.iris.notes='other-resident-private-sentinel';
 data.narrative.lastEvent.notice='other-resident-private-sentinel';
 const response=await worker.fetch(request(data),mockEnv);assert.equal(response.status,200);
 assert.match(sent[0].instructions,/J’ai vu votre culture d’un bac au jardin/);
 assert.doesNotMatch(sent[0].instructions,/J’ai vu votre réparation d’un appareil à l’atelier|other-resident-private-sentinel/);
 const relationshipJSON=sent[0].instructions.split('AMITIÉ FICTIONNELLE ET ACCÈS DÉTERMINISTES\n')[1].split('\n')[0];
 const relationship=JSON.parse(relationshipJSON);assert.equal(relationship.npcId,'iris');assert.deepEqual(relationship.sharedActions,['grow_planter']);
 assert.equal(relationship.apartmentInvited,false);assert.deepEqual(relationship.invitedVenueIds,[]);
 const bad=[
  {...data,experiences:{version:1,npcs:{iris:experiences.npcs.iris,kael:experiences.npcs.kael}}},
  {...data,experiences:{version:1,npcs:{iris:experiences.npcs.iris},journal:experiences.journal}},
  {...data,relationships:{version:1,npcs:{iris:data.relationships.npcs.iris,kael:{trust:99}}}},
  {...data,npcMemory:{version:1,npcId:'kael'}}
 ];
 for(const body of bad)assert.equal((await worker.fetch(request(body),mockEnv)).status,400);
 assert.equal(sent.length,1);
});
