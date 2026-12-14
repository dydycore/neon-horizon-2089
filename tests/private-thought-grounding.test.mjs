import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server.mjs';

test('unwitnessed current claims do not become private observations or erase valid dialogue',async t=>{
 const origin='https://thought-proof.test';
 let responseValue={},request=0;
 t.mock.method(globalThis,'fetch',async()=>Response.json({output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(responseValue)}]}]}));
 const ask=async(scene)=>{
  const ids=scene==='pensee'?['iris']:['iris','oscar'];
  const requestId=++request;
  const res=await worker.fetch(new Request(origin+'/api/neighbours',{method:'POST',
   headers:{origin,'content-type':'application/json','oai-authenticated-user-id':'thought-case-'+requestId},
   body:JSON.stringify({place:'cafe',speakers:ids,generation:{minute:602,nonce:'thought-proof-000'+requestId,scene,turns:ids,thoughts:true,
    actors:ids.map(id=>({id,activity:'leisure',detail:'',hunger:30,energy:80,social:50})),
    encounters:[],world:ids.map(id=>({id,place:'Café des Aurores',visible:['Machine à café']})),
    relationship:{count:0,affinity:0,friendship:0,love:0,professional:0,rivalry:0}}})}),{OPENAI_API_KEY:'test-only'});
  assert.equal(res.status,200);
  return res.json();
 };
 responseValue={lines:['Je viens de boire mon café.'],thoughts:['']};
 assert.deepEqual((await ask('pensee')).lines,[]);
 responseValue={lines:['J’aimerais prendre un café plus tard.'],thoughts:['']};
 assert.deepEqual((await ask('pensee')).lines,responseValue.lines);
 responseValue={lines:['Tu prends une pause ?', 'Juste deux minutes.'],thoughts:['Ça sent le café ici.', 'Après, je vais chercher un coin tranquille.']};
 const conversation=await ask('discussion');
 assert.deepEqual(conversation.lines,responseValue.lines);
 assert.deepEqual(conversation.thoughts,['',responseValue.thoughts[1]]);
 responseValue={lines:['Tu préfères marcher ou t’asseoir ?', 'Je vais marcher un peu.'],thoughts:['La radio est allumée au Café.', 'Après, je vais chercher un coin tranquille.']};
 const cafe=await ask('discussion');
 assert.deepEqual(cafe.lines,responseValue.lines);
 assert.deepEqual(cafe.thoughts,['',responseValue.thoughts[1]]);
 responseValue={lines:['Tu préfères le silence ?', 'Ça dépend du moment.'],thoughts:['La radio reste allumée seulement si quelqu’un veut de la musique.', 'Après, je vais chercher un coin tranquille.']};
 const conditional=await ask('discussion');
 assert.deepEqual(conditional.lines,responseValue.lines);
 assert.equal(conditional.thoughts[0],responseValue.thoughts[0]);


});
