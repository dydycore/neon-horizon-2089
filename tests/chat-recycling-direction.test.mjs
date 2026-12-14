import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server.mjs';
import { PLACES } from '../simulation.mjs';

test('container-return guidance names the active Consigne and never the former station',async t=>{
 const origin='https://consigne-check.test',seen=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(url,'https://api.openai.com/v1/responses');seen.push(JSON.parse(options.body));
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:'Rapporte-les à la Consigne circulaire.'}]}]});
 });
 const request=new Request(origin+'/api/chat',{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':'consigne-direction-qa'},
  body:JSON.stringify({npc:'iris',messages:[{role:'user',content:'Où rapporter les canettes et bouteilles que je viens de trouver ?'}]})});
 const res=await worker.fetch(request,{OPENAI_API_KEY:'fixture-no-network'});
 assert.equal(res.status,200);assert.equal(seen.length,1);
 assert.equal(PLACES.gare.name,'Centre d’approvisionnement');
 const copy=seen[0].instructions;
 assert.match(copy,/Les petits objets lumineux[^\n]*automates? de la Consigne circulaire/);
 assert.doesNotMatch(copy,/\b(?:la |la vieille |l’ancienne )?gare\b/iu,'seule une instruction publique encore valide est permise, pas le vieux nom de la gare');
 assert.match(copy,/Lieux publics réellement visitables[^\n]*Centre d’approvisionnement/);
});
