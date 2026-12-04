import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server.mjs';
import {characters} from '../characters.mjs';
import {createLifeSimulation,publicWorkplaceLife} from '../simulation.mjs';
import {boundedDialoguePayload} from '../public/conversation-memory.js';
import {decodeDialogueResponse} from '../public/god-workshop.js';

test('all 50 take a greeting and a real follow-up through the dialogue endpoint with a saved game at 13:00',async()=>{
 const city=createLifeSimulation(characters,null,0,{startMinute:780,openAvenue:true,pocketVisits:true,minutesPerSecond:1/60});
 const origin='https://dialogue-qa.test';
 const user=content=>({role:'user',content});
 for(const npc of characters){
  const ask=async messages=>{
   const {body}=boundedDialoguePayload({npc:npc.id,messages,localOnly:true,life:city.context(npc.id),discoveredClues:[],encounters:[],relationshipDay:1});
   const r=await worker.fetch(new Request(origin+'/api/chat',{method:'POST',headers:{origin,'Content-Type':'application/json','cf-connecting-ip':'qa-'+npc.id},body}));
   assert.equal(r.status,200,npc.name);
   return (await decodeDialogueResponse(r)).reply;
  };
  const hello=await ask([user('heyllo')]);
  const job=await ask([user('heyllo'),{role:'assistant',content:hello},user('TU TRVAILLE OU')]);
  assert.notEqual(hello,job,npc.name);
  const place=publicWorkplaceLife(npc.id);
  if(place)assert.ok(job.includes(place.name),npc.name+': '+job);
  else assert.match(job,/lieu de travail|chez moi/i,npc.name);
  if(npc.id==='hugo')assert.equal(place.name,'Galerie des reflets');
  if(npc.id==='alba')assert.equal(place.name,'Place des possibles');
 }
});
