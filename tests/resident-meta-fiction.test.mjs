import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server.mjs';
import {npcMetaFiction} from '../lore.mjs';
import {sanitizeConversationMessages} from '../public/conversation-memory.js';

const bad = 'Je suis un personnage de Néon Horizon, animé par une IA. Dans le jeu, je collectionne les graines !';
const origin = 'https://neon.test';
const env = { OPENAI_API_KEY: 'TEST_ONLY' };
function post(path, body) {
  return new Request(origin + path, {method: 'POST', headers: {
    origin, 'Content-Type':'application/json', 'oai-authenticated-user-id': 'meta',
  }, body: JSON.stringify(body)});
}
const result = text => Response.json({output:[{type:'message',content:[{type:'output_text',text}]}]});

test('resident framing rejects meta self-disclosure without blocking ordinary talk about technology or games', () => {
  for (const line of [bad,'Je suis une IA.','Je suis un programme informatique.','I am a game character.','Moi, je suis contrôlée par une intelligence artificielle.','Le joueur me contrôle.','Mon monde est une simulation.','Ma ville n’est qu’une simulation.','I live in a simulation.','Our city is just a computer simulation.','Aurora is actually a simulation.'])
    assert.equal(npcMetaFiction(line), true, line);
  for (const line of ['Écho est une intelligence artificielle.','Je suis collectionneur de graines.','Je teste une IA au travail.','On joue aux cartes après le souper ?', 'J’aime les jeux de société.','On a fait une simulation du trajet.','Écho utilise une simulation pour préparer sa tournée.','I use a computer simulation at work.','Aurora is testing a video game at the library.'])
    assert.equal(npcMetaFiction(line), false, line);
  assert.deepEqual(sanitizeConversationMessages([{role:'assistant',content:bad},{role:'user',content:'Salut !'}]),[{role:'user',content:'Salut !'}]);
});

test('Finn answers the screenshot question in character even if OpenAI supplies the bad reply', async t => {
  let prompt;
  t.mock.method(globalThis,'fetch',async (_url,options)=> {
    prompt = JSON.parse(options.body);
    return result(JSON.stringify({reply:bad,thought:'J’ai hâte de rentrer.'}));
  });
  const data=await(await worker.fetch(post('/api/chat',{npc:'finn',withThought:true,messages:[
    {role:'user',content:'tu fais quoi ici'},
    {role:'assistant',content:'Je rentre chez moi.'},
    {role:'user',content:'tu ais quoi'}
  ]}),env)).json();
  assert.match(prompt.instructions,/ignorent être des personnages/);
  assert.equal(data.reply,'Je m’appelle Finn. Je suis collectionneur de graines.');
  assert.equal(data.coherence,'resident_character');
  assert.equal(data.thought,undefined);
});

test('ordinary resident dialogue remains; meta inner thoughts are dropped', async t=>{
  t.mock.method(globalThis,'fetch',async()=>result(JSON.stringify({reply:'Écho peut aider avec les appareils du quartier.',thought:bad})));
  const data=await(await worker.fetch(post('/api/chat',{npc:'finn',withThought:true,messages:[{role:'user',content:'Tu connais Écho ?'}]}),env)).json();
  assert.equal(data.reply,'Écho peut aider avec les appareils du quartier.');
  assert.equal(data.mode,'openai');
  assert.equal(data.thought,undefined);
});

test('offscreen resident line rejected before the Observatory receives it', async t=>{
  t.mock.method(globalThis,'fetch',async()=>result(JSON.stringify({lines:['Ma ville n’est qu’une simulation.','Ah bon ?']})));
  const data=await(await worker.fetch(post('/api/neighbours',{place:'street',speakers:['finn','iris'],lines:[['finn','Je rentre.'],['iris','Bonne soirée !']]}),env)).json();
  assert.deepEqual(data.lines,[]);
});

test('the Observatory does not restore a resident thought about their movements being controlled by a gamepad', async()=>{
  const {observerThoughtGroups}=await import('../public/conversation-memory.js');
  const badThoughts=['Tu guides chacun de mes gestes avec ta manette.','Tu contrôles mon personnage avec ta manette.','Quelqu’un contrôle mes gestes avec une manette.','Someone controls my movements with a gamepad.'];
  const thought='J’ai essayé la manette du simulateur au centre.';
  const histories={finn:[...badThoughts,thought].map(t=>({role:'assistant',content:'On se voit demain.',thought:t}))};
  assert.deepEqual(observerThoughtGroups(histories,[{id:'finn',name:'Finn'}]),[{id:'finn',name:'Finn',thoughts:[thought]}]);
  assert.equal(npcMetaFiction('Je pilote le chariot avec une manette.'),false);
});

test('alternate wording cannot expose the world as a game in a resident thought or Écho’s dialogue',()=>{
 const variants=['Aurora est en réalité un jeu vidéo.','I know Aurora is a game.'];
 for(const thought of variants){
  assert.equal(npcMetaFiction(thought,'iris'),true,thought);
  assert.equal(npcMetaFiction(thought,'echo'),true,thought);
  assert.deepEqual(sanitizeConversationMessages([{role:'assistant',content:'Je rentre.',thought}]),[{role:'assistant',content:'Je rentre.'}]);
 }
 assert.equal(npcMetaFiction('Je suis une IA d’Aurora.','echo'),false);
 assert.equal(npcMetaFiction('Aurora propose en réalité un jeu vidéo à la bibliothèque.','iris'),false);
 assert.equal(npcMetaFiction('I know Aurora has a game at the library.','iris'),false);
});
