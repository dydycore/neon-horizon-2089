import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {getDemoDialogue} from '../lore.mjs';
import worker from '../server.mjs';

const ask='Qu’est-ce qui pourrait te faire changer d’avis sur ton travail ?';
const p=(role,content)=>({role,content});
test('all 50 characters give distinct criteria rather than job titles or imaginary results',()=>{
 const rows=characters.map(({id})=>[id,getDemoDialogue({npcId:id,message:ask})]);
 assert.equal(rows.length,50);
 assert.equal(new Set(rows.map(([,r])=>r.reply)).size,50);
 assert.ok(rows.every(([,r])=>r.topic==='work_values'&&r.clue===null&&r.discoveries.length===0));
 const by=Object.fromEntries(rows);
 assert.match(by.iris.reply,/racines/);assert.match(by.axel.reply,/vibration/);assert.match(by.zara.reply,/coupe/);
 assert.match(by.kael.reply,/réparable/);assert.match(by.tao.reply,/menu/);
});

test('a value question and a follow-up stay concrete, but do not overwrite routine or transactions',()=>{
 const first=getDemoDialogue({npcId:'axel',message:'QU EST CE QUE TU CHANGERAIS DANS TA JOB'});
 assert.equal(first.topic,'work_values');assert.match(first.reply,/réduire les vibrations/i);
 const why=getDemoDialogue({npcId:'axel',message:'POURQUOI',history:[p('user','Qu’est-ce que tu changerais dans ton travail ?'),p('assistant',first.reply)]});
 assert.equal(why.followUp.topic,'work_values');assert.notEqual(why.reply,first.reply);
 assert.equal(getDemoDialogue({npcId:'axel',message:'Tu travailles où ?'}).topic,'work_location');
 assert.notEqual(getDemoDialogue({npcId:'axel',message:'Est-ce que tu veux changer de travail ?'}).topic,'work_values');
});

test('the live dialogue route passes the right profile anchor to the same OpenAI connection',async()=>{
 const origin='https://work-values.test',old=globalThis.fetch;let sent;
 const request=localOnly=>new Request(origin+'/api/chat',{method:'POST',headers:{origin,'content-type':'application/json','cf-connecting-ip':'profiles-values','oai-authenticated-user-id':'profiles-values'},body:JSON.stringify({npc:'iris',messages:[p('user',ask)],localOnly,life:{kind:'work',place:'jardin',minute:1110}})});
 globalThis.fetch=async(_,options)=>{sent=JSON.parse(options.body);return Response.json({output:[{type:'message',content:[{type:'output_text',text:'Laisse-moi comparer les deux bacs. Si l’essai aide les racines sans les étouffer, je change de méthode.'}]}]});};
 try{
  const demo=await(await worker.fetch(request(true))).json();assert.match(demo.reply,/racines/);
  const ai=await(await worker.fetch(request(false),{OPENAI_API_KEY:'FAKE_TEST_ONLY'})).json();
  assert.equal(ai.mode,'openai');assert.match(sent.instructions,/Point d’appui de sa fiche.*racines/);
  assert.doesNotMatch(sent.instructions,/FAKE_TEST_ONLY/);assert.match(sent.instructions,/Les répliques des PDF.*pas un script/);assert.match(sent.instructions,/réponds à son argument/);assert.equal(ai.invitation.status,'none');
 }finally{globalThis.fetch=old;}
});

test('writing examples remain available as references but do not enter the live acting direction',async()=>{
 const {getDialogueExamples,getOpenAIContext}=await import('../lore.mjs');
 const examples=getDialogueExamples('iris');
 assert.ok(examples.length);
 const prompt=getOpenAIContext({npcId:'iris',message:'Qu’est-ce que tu penses de ça ?'});
 for(const sample of examples){assert.ok(!prompt.includes(sample.player));assert.ok(!prompt.includes(sample.character));}
 assert.match(prompt,/personnalité, pas un texte à réciter/);
});

test('a repeated criterion question does not replay the same example',()=>{
 for(const [npcId,anchor] of [['iris',/racines/],['axel',/vibration/],['zara',/coupe/]]){
  const first=getDemoDialogue({npcId,message:ask});
  const second=getDemoDialogue({npcId,message:ask,history:[p('user',ask),p('assistant',first.reply)]});
  assert.equal(second.topic,'work_values');
  assert.notEqual(second.reply,first.reply);
  assert.match(second.reply,anchor);
  assert.equal(second.clue,null);
 }
});
