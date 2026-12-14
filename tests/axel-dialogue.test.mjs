import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server.mjs';
import {GOD_REFERENCES} from '../public/god-references.js';
import {getDemoDialogue} from '../lore.mjs';
import {publicWorkplaceLife,currentActivityReplyLife,LIFE_PROFILES} from '../simulation.mjs';

const life={kind:'social',place:'place',stage:'late-social',minute:1110,walking:false};
const msg=(role,content)=>({role,content});
const transcript=['HEY SALUT','SA VA BIEN','TU FAIS QUOI ICI','TU TRVAILLE OU','OU EXACTEMENT'];
const origin='https://axel-dialogue.test';
const send=(messages,localOnly,env={})=>worker.fetch(new Request(origin+'/api/chat',{method:'POST',
 headers:{origin,'content-type':'application/json','cf-connecting-ip':'axel-dialogue','oai-authenticated-user-id':'axel-dialogue'},
 body:JSON.stringify({npc:'axel',life,messages,localOnly,encounters:['axel']})
}),env);

test('Axel answers the real five-turn exchange: wellbeing, current action and actual workplace',async()=>{
 const history=[msg('assistant','Salut, moi c’est Axel.')],expected=[/salut|heureux|plaisir/i,/ça va/i,/retrouve du monde/i,/au Centre d’approvisionnement/i,/sur ton plan/i];
 for(const [i,t] of transcript.entries()){
  history.push(msg('user',t));const r=await send(history,true);
  assert.equal(r.status,200);
  const a=await r.json();assert.match(a.reply,expected[i]);assert.doesNotMatch(a.reply,/manqué un bout|dire autrement|pas bien compris/i);
  if(i===2)assert.doesNotMatch(a.reply,/Mécanicien des rails/);
  history.push(msg('assistant',a.reply));
 }
});
test('ordinary spelling and Québécois variants do not confuse work, place, current action or a private home',()=>{
 const ctx={npcId:'axel',life,workplace:publicWorkplaceLife('axel'),activityReply:currentActivityReplyLife('axel',life)};
 for(const m of ['Tu trvaille ou','Tu travaille où','Où tu bosses?','Où travailles-tu?','C’est où ta job?'])assert.equal(getDemoDialogue({...ctx,message:m}).topic,'work_location',m);
 for(const m of ['sa va bien','Ça va tu bien?','ca roule'])assert.equal(getDemoDialogue({...ctx,message:m}).topic,'wellbeing',m);
 assert.equal(getDemoDialogue({...ctx,message:'Où tu habites ?'}).topic,'home');
 assert.equal(getDemoDialogue({...ctx,message:'Où sommes-nous ?'}).topic,'place');
 for(const id of Object.keys(LIFE_PROFILES)){
  const loc=publicWorkplaceLife(id);
  if(loc)assert.ok(loc.name.length>3&&loc.phrase.endsWith(loc.name));
 }
});
test('the configured AI gets Axel’s verified workplace, not just his job; missing grounding cannot masquerade as correct',async()=>{
 const prior=globalThis.fetch,env={OPENAI_API_KEY:'FAKE_TEST_ONLY'};let sent,answer='Au Centre d’approvisionnement. Je m’occupe des chariots de livraison.';
 globalThis.fetch=async(_,options)=>{sent=JSON.parse(options.body);return Response.json({output:[{type:'message',content:[{type:'output_text',text:answer}]}]});};
 try{
  const history=[msg('user','TU TRVAILLE OU')];
  const good=await(await send(history,false,env)).json();
  assert.equal(good.mode,'openai');assert.match(sent.instructions,/Lieu public confirmé : Centre d’approvisionnement/);assert.equal(sent.store,false);
  answer='Au Centre d’approvisionnement. J’y entretiens les rails du métro.';
  const retired=await(await send(history,false,env)).json();
  assert.equal(retired.mode,'demo','the current venue name does not validate a retired job');
  assert.match(retired.reply,/au Centre d’approvisionnement/);
  assert.doesNotMatch(retired.reply,/rails du métro/);
  answer='Je suis mécanicien et je passe où il faut.';
  const fallback=await(await send(history,false,env)).json();
  assert.equal(fallback.mode,'demo');assert.match(fallback.reply,/au Centre d’approvisionnement/);
 }finally{globalThis.fetch=prior;}
});
test('the packaged reference shelf serves the three current God PDFs',async()=>{
 assert.deepEqual(GOD_REFERENCES.map(r=>[r.key,r.pages]),[['god-actif',6],['god-detaille',43],['habitants-actifs',359]]);
 const r=await worker.fetch(new Request(origin+'/god-references.js'));
 assert.equal(r.status,200);assert.match(r.headers.get('Content-Type'),/javascript/);
});

test('a short follow-up about what Axel is doing stays at that public place, not his workplace',async()=>{
 const sequence=[
  msg('user','TU FAIS QUOI ICI'),msg('assistant','Je retrouve du monde après avoir récupéré.'),msg('user','OÙ EXACTEMENT ?')
 ];
 const r=await(await send(sequence,true)).json();
 assert.match(r.reply,/Place des possibles/);assert.doesNotMatch(r.reply,/Centre d’approvisionnement|Halte du métro aérien/);
});

test('short follow-ups expand the last anchored topic, never another resident or an abandoned topic',()=>{
 const step=(npcId,message,history=[])=>getDemoDialogue({npcId,message,history});
 const seed='Quel est ton métier ?',first=step('kael',seed);
 let history=[msg('user',seed),msg('assistant',first.reply)];
 let reason=step('kael','Pourquoi ?',history);
 assert.equal(reason.followUp.topic,'work');assert.notEqual(first.reply,reason.reply);assert.equal(reason.clue,null);
 history.push(msg('user','Pourquoi ?'),msg('assistant',reason.reply));
 const example=step('kael','Donne un exemple.',history);
 assert.equal(example.followUp.topic,'work');assert.match(example.reply,/robot|réparation/);
 assert.notEqual(example.reply,reason.reply);
 assert.equal(step('iris','Pourquoi ?',history.map(row=>({...row,npcId:'kael'}))).followUp,null);
 history.push(msg('user','Bonjour'),msg('assistant','Tiens. Salut.'));
 assert.equal(step('kael','Pourquoi ?',history).followUp,null);
});

test('OpenAI receives the follow-up anchor; an upstream rate limit leaves a useful local reply',async()=>{
 const prior=globalThis.fetch,env={OPENAI_API_KEY:'FAKE_TEST_ONLY'};let instructions='';
 globalThis.fetch=async(_,options)=>{instructions=JSON.parse(options.body).instructions;return Response.json({quota:'limited'},{status:429});};
 try{
  const messages=[msg('user','Quel est ton projet ?'),msg('assistant','Réduire les vibrations de la ligne du nord.'),msg('user','Pourquoi ?')];
  const r=await(await send(messages,false,env)).json();
  assert.match(instructions,/Relance comprise.*dernière réponse/);
  assert.equal(r.mode,'demo');assert.equal(r.fallback,'openai_unavailable');
  assert.match(r.reply,/maintenance/);
 }finally{globalThis.fetch=prior;}
});
