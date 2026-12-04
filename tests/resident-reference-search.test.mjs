import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {characters} from '../characters.mjs';
import {residentConversationBrief} from '../lore.mjs';
const fears=JSON.parse(readFileSync(new URL('../docs/references-god/craintes-de-reference.json',import.meta.url),'utf8'));
test('every resident has a stable core and searchable fear, motivation, skills, personality and relationship canon',()=>{
 const baseline=new Set();
 for(const n of characters){
  const v=(topic,text)=>residentConversationBrief(n.id,topic,text);
  const quiet=v('greeting','Bonjour !');
  assert.deepEqual(Object.keys(quiet),['nom','voix','temperament','sujet']);baseline.add(quiet.temperament);
  assert.equal(v('wellbeing','Qu’est-ce qui te fait peur ?').detail.crainteFictive,fears[n.id]);
  assert.ok(v('goal','Ton rêve ?').detail.ambition);
  assert.ok(v('work_location','Tu travailles où ?').detail.expertise);
  assert.ok(v('identity','Quel est ton caractère ?').detail.raisonnement);
  assert.ok(Array.isArray(v('social','Tes amis ?').detail.liens));
  assert.equal(JSON.stringify(v('greeting','Ne pas diffuser 555-1234')).includes('555'),false);
 }
 assert.equal(baseline.size,50);
 assert.equal(residentConversationBrief('unknown','work','?'),null);
});
