import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server.mjs';

test('no currently playing soundtrack is invented in natural ambient dialogue',async()=>{
 const origin='https://audio-proof.test',before=globalThis.fetch,ids=['iris','oscar'];let lines=[],attempt=0;
 globalThis.fetch=async()=>Response.json({output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(lines)}]}]});
 const ask=()=>worker.fetch(new Request(origin+'/api/neighbours',{method:'POST',
  headers:{origin,'content-type':'application/json','oai-authenticated-user-id':'audio-proof-'+(attempt++)},
  body:JSON.stringify({place:'cafe',speakers:ids,generation:{minute:602,nonce:'audio-proof-0001',scene:'pause_sociale',turns:ids,bond:'familiar',
   actors:ids.map(id=>({id,activity:'leisure',detail:'',hunger:30,energy:80,social:50})),
   encounters:[],world:ids.map(id=>({id,place:'Café des Aurores',visible:['Comptoir']})),
   relationship:{count:1,affinity:3,friendship:25,love:0,professional:0,rivalry:0}}})}),{OPENAI_API_KEY:'test-only'});
 try{
  for(const line of ['La chanson passe au bar.', 'Le morceau tourne dans ce café.', 'Oui, la chanson passe au bar.', 'Écoute, ce refrain tourne dans cette salle.', 'La musique est forte ici.', 'La musique joue dans le café.', 'Une chanson passe dans la salle.', 'Le refrain tourne au Virage.', 'Tu entends les basses ?', 'J’entends le beat d’ici.', 'Cette musique couvre nos voix.', 'Il y a de la musique ici.', 'Tu peux baisser le son ?']){
   lines=[line,'Ah bon ?'];const response=await ask();assert.equal(response.status,200);
   assert.deepEqual((await response.json()).lines,[],line);
  }
  for(const line of ['Si la chanson passe au bar, préviens-moi.', 'J’aime ça, ce refrain-là.', 'Me semble qu’on pourrait mettre ce morceau-là demain.', 'On l’a entendue hier, cette chanson-là.', 'La chanson passera au bar demain.', 'Hier, la chanson passait au bar.', 'J’aime la musique qui laisse de la place aux silences.', 'J’aime les basses profondes.', 'On pourrait mettre de la musique demain.', 'La radio était forte hier.', 'La musique jouait dans le café hier.', 'La chanson passera dans la salle demain.', 'Il y a de la musique dans le film que je t’ai recommandé.', 'On aime le son de ce groupe.', 'Demain, je vais baisser le son chez moi.']){
   lines=[line,'Ah oui ?'];const response=await ask();assert.equal(response.status,200);
   assert.deepEqual((await response.json()).lines,lines,line);
  }
 }finally{globalThis.fetch=before;}
});
