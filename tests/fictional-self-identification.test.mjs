import test from 'node:test';
import assert from 'node:assert/strict';
import {npcOverseerReference} from '../lore.mjs';
import {safeFictionalThought} from '../public/conversation-memory.js';
import {createCityTexts} from '../public/city-texts.js';
import worker from '../dist/server/index.js';

const admission='Je suis un personnage de jeu vidéo.';
const plural='Nous sommes des personnages de jeux vidéo.';
const harmless='Je dessine un personnage de jeu vidéo.';
const identity='Je suis une IA qui aide les habitants.';

test('self-identification as a video game character is not retained in thoughts or restored texts',()=>{
 for(const line of [admission,plural]){
  assert.equal(npcOverseerReference(line,'echo'),true,line);
  assert.equal(safeFictionalThought(line),'',line);
 }
 assert.equal(npcOverseerReference(identity,'echo'),false);
 assert.equal(safeFictionalThought(harmless),harmless);
 const history=[admission,harmless].map((text,i)=>({id:i+1,npcId:'iris',from:'npc',kind:'chat',minute:640,text,unread:true}));
 const saved={version:1,nextId:3,history,seen:[],queue:[]};
 assert.deepEqual(createCityTexts(saved).thread('iris').map(r=>r.text),[harmless]);
});

test('bundled neighbourhood dialogue refuses self-identification but preserves an ordinary creative reference',async t=>{
 const origin='https://fictional-self.test';
 let lines=['Tu dessines ce soir ?',admission];
 t.mock.method(globalThis,'fetch',async()=>Response.json({output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(lines)}]}]}));
 const ask=()=>worker.fetch(new Request(origin+'/api/neighbours',{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':'fiction-self-qa'},
  body:JSON.stringify({speakers:['oscar','tao'],place:'cafe',lines:[['oscar','Tu dessines ce soir ?'],['tao','Je vais essayer.']]})}),{OPENAI_API_KEY:'fixture-only'});
 const refused=await ask();assert.equal(refused.status,200);assert.deepEqual(await refused.json(),{lines:[]});
 lines=['Tu dessines ce soir ?',harmless];
 const allowed=await ask();assert.equal(allowed.status,200);assert.deepEqual((await allowed.json()).lines,lines);
});
