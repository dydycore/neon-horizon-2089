import test from 'node:test';
import assert from 'node:assert/strict';
import {getDemoDialogue,getOpenAIContext} from '../lore.mjs';
import {createExperiences,recordExperience} from '../experiences.mjs';
import worker from '../server.mjs';

const user=(content,npcId)=>({role:'user',content,...(npcId?{npcId}:{})});
const assistant=(content,npcId)=>({role:'assistant',content,...(npcId?{npcId}:{})});
const work='Quel est ton métier ?';
const memoryQuestion='Tu te souviens de ce que je t’avais demandé ?';
const replyFor=(npcId,message,prior=[],extra={})=>getDemoDialogue({npcId,message,history:[...prior,user(message)],...extra});
const answered=[user(work),assistant('Je travaille avec les gens du quartier.')];
const origin='https://recall.neon.test';
function request(npc,messages,extra={}){
 return new Request(origin+'/api/chat',{method:'POST',headers:{origin,'Content-Type':'application/json','oai-authenticated-user-id':'recall-tests','cf-connecting-ip':'recall-'+npc},body:JSON.stringify({npc,messages,...extra})});
}
test('Explicit recall names the last confirmed topic in distinct voices, not the original sentence',()=>{
 const replies=[];
 for(const npc of ['nova','iris','kael','elio']){
  const r=replyFor(npc,memoryQuestion,answered);
  assert.equal(r.topic,'recall',npc);assert.equal(r.recall.matched,true,npc);
  assert.match(r.reply,/mon métier/);assert.notEqual(r.reply,answered[1].content);
  assert.deepEqual(r.discoveries,[],'a recalled topic is not new evidence');assert.equal(r.clue,null);
  replies.push(r.reply);
 }
 assert.equal(new Set(replies).size,4);
});
test('A different resident, an unanswered turn, or a different specific topic are not a memory',()=>{
 const q='Qu’est-ce que je t’ai demandé ?';
 for(const prior of [
   [],[user(work)],[assistant('Je travaille avec les gens du quartier.')],
   [user(work,'iris'),assistant('Je travaille.','iris')],
   [user(work,'nova'),assistant('Je travaille.','iris')],
   [user(work),assistant('Là, je ne te suis pas.')]
 ]){
  const r=replyFor('nova',q,prior,{encounters:['iris','nova']});
  assert.equal(r.recall?.matched,false);assert.doesNotMatch(r.reply,/mon métier/);
 }
 const chosen=replyFor('nova','Tu te souviens de ma question sur les drones ?',[
  user('As-tu vu les drones ici ?'),assistant('Ils font le tour de la place.'),
  user('Tu connais les navettes ?'),assistant('Un autre moyen de transport.')
 ]);
 assert.equal(chosen.recall.subject,'les drones');assert.match(chosen.reply,/les drones/);assert.doesNotMatch(chosen.reply,/navettes/);
 assert.equal(replyFor('nova','Tu te souviens du jardin ?',answered).recall.matched,false);
});
test('Repeated stable questions advance in character without needless repetition or cross-talk',()=>{
 for(const npc of ['nova','iris','kael','elio']){
  const first=replyFor(npc,work),old=[user(work),assistant(first.reply)];
  const second=replyFor(npc,work,old);
  assert.equal(second.recall?.mode,'repeat');assert.notEqual(second.reply,first.reply);
  const third=replyFor(npc,work,[...old,user(work),assistant(second.reply)]);
  assert.notEqual(third.reply,second.reply);
  assert.equal(replyFor(npc,'Comment vas-tu ?',old).recall,null);
 }
});
test('A prior private transcript value stays private: no secret echoed in local reply or AI instructions',()=>{
 const fake='sk-proj-THIS_IS_A_FAKE_SENTINEL_123456789';
 const prior=[user('Quel est ton métier ? Mon mot de passe : '+fake),assistant('J’ai compris.'),user('Qui occupe la gare ?','iris'),assistant('OTHER_RESIDENT_MARKER','iris')];
 const r=replyFor('nova',memoryQuestion,prior);
 assert.equal(r.recall.matched,false);assert.ok(!r.reply.includes(fake));
 const ctx=getOpenAIContext({npcId:'nova',message:memoryQuestion,history:[...prior,user(memoryQuestion)]});
 assert.match(ctx,/Aucune question antérieure correspondante/);assert.ok(!ctx.includes(fake));assert.ok(!ctx.includes('OTHER_RESIDENT_MARKER'));
});
test('Demo server favors what the resident physically does now and honors an invitation answer',async()=>{
 const questions=[...answered,user('Tu te souviens de ton métier ? Que fais-tu en ce moment ?')];
 const running={kind:'errand',place:'marche',stage:'errand',walking:true,minute:1100,energy:60,hunger:40,toilet:40,social:40,level:1,project:0,bond:0};
 const now=await (await worker.fetch(request('nova',questions,{life:running}))).json();
 assert.match(now.reply,/Je vais|marché/i);assert.doesNotMatch(now.reply,/Tu m’avais posé/);
 const asked=await (await worker.fetch(request('nova',[...answered,user('Tu te souviens de ma question ? Est-ce que je peux visiter ton appartement ?')]))).json();
 assert.equal(asked.invitation.status,'declined');assert.equal(asked.reply,asked.invitation.reply);
});
test('Explicit memory of completed activity names only the actually witnessed matching activity',async()=>{
 let state=recordExperience(createExperiences(),{activityId:'repair_radio',cycle:1,venueId:'atelier',day:1,witnessIds:['kael']}).state;
 state=recordExperience(state,{activityId:'sort_parts',cycle:1,venueId:'atelier',day:1,witnessIds:['kael']}).state;
 const ask=content=>worker.fetch(request('kael',[...answered,user(content)],{experiences:{version:1,npcs:{kael:state.npcs.kael}}})).then(r=>r.json());
 const a=await ask('Tu te souviens de ma réparation de radio ?');
 assert.match(a.reply,/réparation d’un appareil/);assert.doesNotMatch(a.reply,/tri de pièces/);
 const b=await ask('Tu te souviens de ce que je t’ai demandé ?');
 assert.match(b.reply,/mon métier/);assert.doesNotMatch(b.reply,/pièces|réparation/);
});
test('Actual API Worker sends only selected safe messages; rejects obvious secrets before model dispatch',async()=>{
 const fake='sk-proj-THIS_IS_A_FAKE_SENTINEL_123456789',previous=globalThis.fetch;
 let wire,call=0;
 globalThis.fetch=async(url,opts)=>{
  call++;assert.equal(url,'https://api.openai.com/v1/responses');wire=JSON.parse(opts.body);
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:'Oui, ta question sur mon métier.'}]}]});
 };
 try{
  const env={OPENAI_API_KEY:'FAKE_TEST_ONLY'};
  const messages=[
    user('La clé API : '+fake),assistant('one excluded conversation'),
    user('Question privée','iris'),assistant('answer never forwarded','iris'),
    ...answered,user(memoryQuestion)
  ];
  const response=await worker.fetch(request('nova',messages),env);assert.equal(response.status,200);
  assert.match(wire.instructions,/rappel explicite a une question antérieure répondue.*mon métier/);
  assert.deepEqual(wire.input,[...answered,user(memoryQuestion)]);assert.ok(!JSON.stringify(wire).includes(fake));assert.equal(call,1);
  assert.equal((await worker.fetch(request('nova',[user('Ma clé API : '+fake)]),env)).status,400);
  assert.equal((await worker.fetch(request('nova',[user(memoryQuestion,'iris')]),env)).status,400);
  assert.equal(call,1,'no further provider calls');
 }finally{globalThis.fetch=previous;}
});
