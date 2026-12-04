import test from 'node:test';
import assert from 'node:assert/strict';
// Resolve the exact deployable bundle, not server.mjs. A missing handoff in
// build.mjs can break production while all source-module tests still pass.
import worker from '../dist/server/index.js';
const origin='https://packaged-neon.test';
const env={OPENAI_API_KEY:'fake-bundle-test-no-live-call'};
const request=(path,body)=>new Request(origin+path,{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':'bundle-smoke'},body:JSON.stringify(body)});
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
