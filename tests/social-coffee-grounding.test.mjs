import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server.mjs';

test('a coffee machine being visible is not proof the speaker just bought or drank coffee',async t=>{
 const origin='https://coffee-proof.test',ids=['iris','oscar'];
 let lines=[],attempt=0;
 t.mock.method(globalThis,'fetch',async()=>Response.json({output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(lines)}]}]}));
 const ask=()=>worker.fetch(new Request(origin+'/api/neighbours',{method:'POST',
  headers:{origin,'content-type':'application/json','oai-authenticated-user-id':'coffee-attempt-'+(attempt++)},
  body:JSON.stringify({place:'cafe',speakers:ids,generation:{minute:602,nonce:'coffee-proof-0001',scene:'pause_sociale',turns:ids,bond:'familiar',
   actors:ids.map(id=>({id,activity:'leisure',detail:'',hunger:30,energy:80,social:50})),
   encounters:[],world:ids.map(id=>({id,place:'Café des Aurores',visible:['Machine à café']})),
   relationship:{count:1,affinity:3,friendship:25,love:0,professional:0,rivalry:0}}})}),{OPENAI_API_KEY:'test-only'});
 for(const line of ['Je viens d’acheter un café.','Je viens de boire mon café.','J’ai payé mon café à l’instant.']){
  lines=['Tu prends une pause ?',line];
  const response=await ask();assert.equal(response.status,200);
  assert.deepEqual((await response.json()).lines,[],line);
 }
 for(const line of ['J’aimerais prendre un café avant de rentrer.','Tu veux boire un café plus tard ?','J’aime le café sans sucre.']){
  lines=[line,'Ah oui ?'];
  const response=await ask();assert.equal(response.status,200);
  assert.deepEqual((await response.json()).lines,lines,line);
 }
});
