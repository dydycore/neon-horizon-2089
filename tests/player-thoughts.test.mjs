import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import worker from '../server.mjs';
import {boundedDialoguePayload,sanitizeConversationMessages,observerThoughtGroups} from '../public/conversation-memory.js';

const message={role:'user',content:'Salut, ça va ?'};
const thought='Ça me fait du bien de décrocher un instant.';
const reply='Oui, ça va. Je prends un peu l’air.';
test('player chat writes fictional thought and spoken reply in one authenticated call',async()=>{
 const original=globalThis.fetch;
 const sent=[];
 let format=JSON.stringify({reply,thought});
 globalThis.fetch=async(url,options)=>{
  sent.push(JSON.parse(options.body));
  assert.equal(options.headers.Authorization,'Bearer fixture');
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:format}]}]});
 };
 const origin='https://thought-test.local';
 const run=body=>worker.fetch(new Request(origin+'/api/chat',{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':'player-thought-fixture'},body:JSON.stringify({npc:'iris',messages:[message],withThought:true,...body})}),{OPENAI_API_KEY:'fixture'}).then(r=>r.json());
 try{
  const good=await run({});
  assert.equal(good.mode,'openai');
  assert.equal(good.reply,reply);
  assert.equal(good.thought,thought);
  assert.deepEqual(sent[0].text.format.schema.required,['reply','thought']);
  assert.match(sent[0].instructions,/monologue intérieur fictif/);
  assert.equal(sent[0].store,false);
  for(const bad of ['Cindy me rassure.','Le maître du jeu m’a dit de répondre.','<script>mal</script>','x'.repeat(151)]){
   format=JSON.stringify({reply,thought:bad});
   const result=await run({});
   assert.equal(result.reply,reply);
   assert.equal(result.thought,undefined);
  }
  format='not JSON';
  const malformed=await run({});
  assert.equal(malformed.mode,'demo');
  assert.equal(malformed.thought,undefined);
  assert.equal(sent.length,6);
  const demo=await run({localOnly:true});
  assert.equal(demo.mode,'demo');
  assert.equal(demo.thought,undefined);
  assert.equal(sent.length,6);
 }finally{globalThis.fetch=original;}
});
test('thought survives save sanitization but never becomes spoken or is sent back in API history',()=>{
 const valid={role:'assistant',content:reply,thought};
 assert.deepEqual(sanitizeConversationMessages([valid,message]),[valid,message]);
 assert.deepEqual(sanitizeConversationMessages([{...message,thought}]),[message]);
 assert.deepEqual(JSON.parse(boundedDialoguePayload({messages:[valid,message]}).encode(false)).messages,[{role:'assistant',content:reply},message]);
});
test('the chat speaks only the reply, and the separate Observatory groups contain only fictional thoughts',()=>{
 const src=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const member=src.match(/function paintSpokenBubble\(el,spoken\)\{[^}]+\}/)[0];
 const paint=Function(member+';return paintSpokenBubble')();
 const bubble={textContent:''};
 paint(bubble,reply,thought);
 assert.equal(bubble.textContent,reply);
 assert.match(src,/bubble\(m\.role,m\.content\)/);
 assert.doesNotMatch(src,/bubble\(m\.role,m\.content,m\.thought\)|Moral après vos échanges/);
 const people=[{id:'iris',name:'Iris'},{id:'tao',name:'Tao'}];
 const log={iris:[message,{role:'assistant',content:reply,thought},{role:'assistant',content:reply,thought:'<script>caché</script>'}],tao:[{...message,thought:'Texte de la joueuse'}]};
 assert.deepEqual(observerThoughtGroups(log,people,'iris'),[{id:'iris',name:'Iris',thoughts:[thought]}]);
 assert.deepEqual(observerThoughtGroups(log,people,'tao'),[]);
 const obs=readFileSync(new URL('../public/city-observer.js',import.meta.url),'utf8');
 assert.match(obs,/observerPlayerThoughts/);
 assert.match(obs,/el\('em',line\)/);
});
