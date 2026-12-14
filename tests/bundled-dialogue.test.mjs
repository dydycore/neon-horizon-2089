import test from 'node:test';
import assert from 'node:assert/strict';
// Resolve the exact deployable bundle, not server.mjs. A missing handoff in
// build.mjs can break production while all source-module tests still pass.
import worker from '../dist/server/index.js';
const origin='https://packaged-neon.test';
const env={OPENAI_API_KEY:'fake-bundle-test-no-live-call'};
const request=(path,body,user='bundle-smoke')=>new Request(origin+path,{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':user},body:JSON.stringify(body)});
test('deployable Worker handles the player and neighbour dialogue routes without a missing binding',async()=>{
 const original=globalThis.fetch;let calls=0;
 globalThis.fetch=async(_,req)=>{
  calls++;const body=JSON.parse(req.body);
  const text=typeof body.input==='string'?'["Tu viens ?","J’arrive dans une minute."]':'Salut !';
  return Response.json({output:[{type:'message',content:[{type:'output_text',text}]}]});
 };
 try{
  const chat=(message,localOnly=false)=>worker.fetch(request('/api/chat',{npc:'oscar',localOnly,messages:[{role:'user',content:message}]}),env);
  const local=await chat('heyllo',true);assert.equal(local.status,200);assert.match((await local.json()).reply,/Oscar/);
  const live=await chat('heyllo');assert.equal(live.status,200);assert.equal((await live.json()).mode,'openai');
  const neighbours=await worker.fetch(request('/api/neighbours',{speakers:['oscar','tao'],place:'cantine',lines:[['oscar','Tu viens ?'],['tao','Oui.']]}),env);
  assert.equal(neighbours.status,200);assert.equal((await neighbours.json()).lines.length,2);assert.equal(calls,2);
 }finally{globalThis.fetch=original;}
});

test('the released dialogue worker keeps the overseer out of known facts, history, and ambient dialogue',async()=>{
 const original=globalThis.fetch;let calls=0;
 globalThis.fetch=async(_,req)=>{
  calls++; const data=JSON.parse(req.body);
  if(typeof data.input!=='string')assert.doesNotMatch(JSON.stringify(data.input),/ma[iî]tre du jeu/i);
  const text=typeof data.input==='string'?'["Salut !","Dieu ? Le maître du jeu dirige les histoires."]':'Ah, le maître du jeu coordonne les règles et les parcours.';
  return Response.json({output:[{type:'message',content:[{type:'output_text',text}]}]});
 };
 try{
  const chat=(messages,localOnly)=>worker.fetch(request('/api/chat',{npc:'oscar',localOnly,messages}),env);
  for(const [content,local] of [['tu connais le maitre du jeu',false],['god c est qui',true],['Maitre d u jeu ?',false]]){
   const r=await chat([{role:'user',content}],local);
   assert.equal(r.status,200);
   const {reply,mode}=await r.json();
   assert.match(reply,/Je ne vois pas de qui/);assert.equal(mode,'demo');
  }
  assert.equal(calls,0);
  const r=await chat([{role:'user',content:'Connais-tu God ?'},{role:'assistant',content:'Le maître du jeu est en coulisses.'},{role:'user',content:'Salut'}],false);
  assert.equal(r.status,200);assert.match((await r.json()).reply,/Je ne vois pas de qui/);
  const n=await worker.fetch(request('/api/neighbours',{speakers:['oscar','tao'],place:'cantine',lines:[['oscar','Tu viens ?'],['tao','Oui.']]}),env);
  assert.deepEqual(await n.json(),{lines:[]});
  assert.equal(calls,2);
 }finally{globalThis.fetch=original;}
});

test('Yuna’s generated words cannot silently become an escort or an invented visible activity',async()=>{
 const original=globalThis.fetch;
 let answer='D’accord, je t’y accompagne sans parler.';
 globalThis.fetch=async()=>Response.json({output:[{type:'message',content:[{type:'output_text',text:answer}]}]});
 try{
  const ask=()=>worker.fetch(request('/api/chat',{npc:'yuna',messages:[{role:'user',content:'Ça fait du bruit.'}]}),env);
  const one=await (await ask()).json();assert.match(one.reply,/sans avoir réglé où et quand/);
  answer='Des plantes qui chantent quand le vent passe.';
  const two=await (await ask()).json();assert.equal(two.reply,'Je n’ai pas de manipulation à te montrer ici.');
 }finally{globalThis.fetch=original;}
});

test('ordinary neighbours never mention their own scripted lines, but can discuss terminal software',async()=>{
 const original=globalThis.fetch;
 let lines=['On se revoit ici demain ?','Mes répliques sont écrites dans mon script.'];
 globalThis.fetch=async()=>Response.json({output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(lines)}]}]});
 const ask=()=>worker.fetch(request('/api/neighbours',{speakers:['oscar','tao'],place:'cantine',lines:[['oscar','On se revoit ici demain ?'],['tao','Si je termine assez tôt.']]},'bundle-scripted-speech'),env);
 try{
  const refused=await ask();assert.equal(refused.status,200);assert.deepEqual(await refused.json(),{lines:[]});
  lines=['On se revoit ici demain ?','Je dois finir de réparer le script du terminal.'];
  const valid=await ask();assert.equal(valid.status,200);assert.equal((await valid.json()).lines[1],lines[1]);
 }finally{globalThis.fetch=original;}
});

test('scripted self-knowledge never survives the fictional thought filter',async()=>{
 const {safeFictionalThought}=await import('../public/conversation-memory.js');
 const {npcOverseerReference}=await import('../lore.mjs');
 assert.equal(safeFictionalThought('Mon code source décide ce que je dis.'),'');
 assert.equal(safeFictionalThought('Je dois corriger le script du terminal.'),'Je dois corriger le script du terminal.');
 assert.equal(npcOverseerReference('Je suis une IA qui aide les habitants.','echo'),false);
 assert.equal(npcOverseerReference('Mes répliques sont écrites dans mon script.','echo'),true);
});

test('the bundled model receives the current local outfit rather than the old look',async()=>{
 const original=globalThis.fetch;let calls=0;
 globalThis.fetch=async(_,req)=>{
  calls++;
  const input=JSON.parse(req.body);
  assert.match(input.instructions,/porte actuellement une tenue locale/);
  assert.doesNotMatch(input.instructions,/porte une tenue de son époque/);
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:'Ta tenue passe bien ici.'}]}]});
 };
 try{
  const chat=playerLook=>worker.fetch(request('/api/chat',{npc:'zara',playerLook,messages:[{role:'user',content:'Ma tenue?'}]},'bundle-player-look'),env);
  assert.equal((await chat('invalid')).status,400);
  const r=await chat('aurora');assert.equal(r.status,200);assert.equal((await r.json()).reply,'Ta tenue passe bien ici.');
  assert.equal(calls,1);
 }finally{globalThis.fetch=original;}
});

test('inhabitants cannot describe being controlled from behind the screen or coded by the city developers',async()=>{
 const {safeFictionalThought}=await import('../public/conversation-memory.js');
 const {npcOverseerReference}=await import('../lore.mjs');
 const invalid=[
  'La personne derrière l’écran contrôle mes gestes.',
  'Quelqu’un derrière son écran décide de mes actions.',
  'Les développeurs du jeu ont programmé mes réactions.',
  'J’ai été codée par les développeurs pour réagir comme ça.',
 ];
 for(const line of invalid){
  assert.equal(safeFictionalThought(line),'',line);
  assert.equal(npcOverseerReference(line,'echo'),true,line);
 }
 for(const line of ['Je suis derrière l’écran du comptoir.','Les développeurs du terminal ont programmé les alertes.','J’ai codé les alarmes du café.'])
  assert.equal(safeFictionalThought(line),line);
 const original=globalThis.fetch;
 globalThis.fetch=async()=>Response.json({output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(['Tu attends quelqu’un ?',invalid[0]])}]}]});
 try{
  const res=await worker.fetch(request('/api/neighbours',{speakers:['oscar','tao'],place:'cantine',lines:[['oscar','Tu attends quelqu’un ?'],['tao','Oui, un ami.']]},'bundle-meta-screen'),env);
  assert.equal(res.status,200);assert.deepEqual(await res.json(),{lines:[]});
 }finally{globalThis.fetch=original;}
});
