import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server.mjs';
import {characters} from '../characters.mjs';
import {getCharacterLifeProfile} from '../lore.mjs';
import {createResidentDossiers} from '../public/resident-dossiers.js';

test('God receives the revised canon only for the requested resident, separately from play evidence',async()=>{
 const env={OPENAI_GOD_API_KEY:'mock-test'},origin='https://test.neon.local';
 const mission={kind:'dialogue',reason:'precise_question_unanswered',worker:'service',target:'kian:reply',expected:'reply_json'};
 const dossier=createResidentDossiers({residents:characters}).missionSummary('kian',1100);
 const req=(input,user)=>new Request(origin+'/api/god',{method:'POST',headers:{'content-type':'application/json',
  origin,'oai-authenticated-user-id':user},body:JSON.stringify({residents:50,minute:1100,seatCases:0,paused:false,...input})});
 const original=globalThis.fetch;let calls=0,body;
 try{
  globalThis.fetch=async(_url,opt)=>{
   calls++;body=JSON.parse(opt.body);
   return Response.json({output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({advice:'Vérifie la reformulation en contexte.',next:'reproduire_dialogue'})}]}]});
  };
  assert.equal((await worker.fetch(req({mission,dossier},'bible-ok'),env)).status,200);
  const wire=JSON.parse(body.input), reference=wire.bibleResident;
  assert.match(body.instructions,/nouvelle Bible des 50 habitants remplace l’ancienne/);
  assert.equal(reference.id,'kian');
  assert.equal(reference.profilDeDepart.role,'Fabricant de taxis volants');
  assert.equal(reference.profilDeDepart.ambition,getCharacterLifeProfile('kian').desire);
  assert.equal(reference.objectifsNonAcquis.moyen.length,2);
  assert.equal(typeof reference.objectifsNonAcquis.long,'string');
  assert.deepEqual(reference.plansDeDepart.moyen.map(p=>p.objectif),reference.objectifsNonAcquis.moyen);
  assert.ok(reference.plansDeDepart.long.etapes.every(e=>e.lieu&&e.intention));
  assert.ok(reference.plansDeDepart.court.some(p=>p.etapes.some(e=>e.interlocuteur)));
  assert.match(reference.portee,/jamais des actes réalisés/);
  assert.deepEqual(wire.dossier.observations,[]);
  assert.ok(!('socialCircle' in reference.profilDeDepart));
  assert.equal((await worker.fetch(req({mission:{...mission,target:'sora:reply'},dossier},'bible-mismatch'),env)).status,400);
  assert.equal((await worker.fetch(req({mission,dossier,bibleResident:{id:'sora'}},'bible-injected'),env)).status,400);
  assert.equal(calls,1);
 }finally{globalThis.fetch=original;}
});
