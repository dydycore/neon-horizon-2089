import test from 'node:test';
import assert from 'node:assert/strict';
import { characters } from '../characters.mjs';
import { LIFE_PROFILES, PLACES } from '../simulation.mjs';
import { WORLD_LORE, LORE_PROFILES, CLUES, getLoreProfile, getCognitiveProfile, getDemoDialogue, getOpenAIContext, getGreeting, getNPCPerception, getSocialCircle } from '../lore.mjs';
const sentences=text=>(text.match(/[^.!?]+(?:[.!?]+|$)/g)||[]).length;

test('future reading has a named place and physical supports with bounded capabilities',()=>{
  assert.equal(WORLD_LORE.readingCulture.venue,'Mnémothèque des voix');assert.equal(PLACES.bibliotheque.name,WORLD_LORE.readingCulture.venue);
  assert.match(WORLD_LORE.readingCulture.practice,/cadres prismatiques/);assert.match(WORLD_LORE.readingCulture.practice,/cartouches de mémoire/);assert.match(WORLD_LORE.readingCulture.writing,/ardoises photoniques/);
  assert.match(WORLD_LORE.readingCulture.boundary,/pas une lecture des pensées/);assert.match(WORLD_LORE.readingCulture.displayRule,/ne corrige pas ses souvenirs/);
  assert.ok(WORLD_LORE.technologies.some(x=>x.id==='prismatic_reading'));assert.ok(WORLD_LORE.technologies.some(x=>x.id==='photonic_notes'));
});

test('Remy canon stays aligned with simulation and keeps his independent tastes',()=>{
  const p=getLoreProfile('remy'),c=characters.find(x=>x.id==='remy');assert.equal(p.role,c.role);assert.equal(p.personal.goal,LIFE_PROFILES.remy.goal);
  assert.match(p.culture,/Mnémothèque des voix/);assert.match(p.personal.feature,/cadre prismatique/);assert.match(p.personal.home,/peu de cartouches/);assert.match(p.personal.experience,/ne me demandait aucun effort/);
  assert.match(getCognitiveProfile('remy').competence.expertise,/récits prismatiques/);assert.ok(p.friendIds.includes('lila'));assert.ok(getSocialCircle('remy').some(x=>x.npcId==='lila'));
});

test('all current biographies avoid conventional books, paper and bookmarks',()=>{
  for(const p of LORE_PROFILES){const text=JSON.stringify({role:p.role,culture:p.culture,tension:p.tension,belief:p.belief,bond:p.bond,memory:p.memory,question:p.question,personal:p.personal,mind:getCognitiveProfile(p.id)});assert.doesNotMatch(text,/\b(?:livres?|biblioth\S*|papier|marque.page)\b/i,p.id);}
  assert.match(getLoreProfile('sora').personal.feature,/ardoise photonique/);assert.match(getLoreProfile('freya').personal.feature,/ardoise photonique/);
});

test('specific device questions get brief relevant cultural answers without clues or exposition',()=>{
  for(const npcId of ['remy','sora','iris','leon'])for(const [message,term]of [['Que veut dire cartouche de mémoire ?','cartouche'],['Comment fonctionne le cadre prismatique ?','cadre prismatique'],['Comment vous écrivez sur une ardoise photonique ?','ardoise photonique'],['Vous avez encore des livres ?','Mnémothèque des voix']]){
    const r=getDemoDialogue({npcId,message,discoveredClues:[]});assert.equal(r.topic,'future_reading');assert.equal(r.clue,null);assert.match(r.reply,new RegExp(term,'i'));assert.ok(sentences(r.reply)<=2);assert.deepEqual(r.reveals,['culture']);assert.equal(r.perception.hasHeardPastClaim,false);
  }
});

test('reading culture does not replace origin memory, greet with a lecture or grant new knowledge',()=>{
  const old=getNPCPerception({npcId:'nova',message:'Je viens du passé, de 2026.'}).memory;
  const r=getDemoDialogue({npcId:'nova',message:'Dans mon époque je lisais des livres.',npcMemory:old});assert.equal(r.perception.memory.claimedOriginYear,2026);assert.equal(r.perception.memory.hasHeardPastClaim,true);
  assert.equal(getNPCPerception({npcId:'remy',npcMemory:old}).hasHeardPastClaim,false);
  for(const p of LORE_PROFILES){assert.doesNotMatch(getGreeting(p.id),/Mnémothèque|cartouche|ardoise|2089/);}
  assert.deepEqual(CLUES.map(x=>x.id),['place_aurora','year_2089','threshold_trace','protected_gap','two_clocks','welcome_not_order']);
});

test('AI context distinguishes fictional supports, private content and actual game actions',()=>{
  const early=getOpenAIContext({npcId:'remy',message:'Tu me recommandes une lecture ?'});
  assert.match(early,/CULTURE DE LECTURE DU QUARTIER/);assert.match(early,/pas de livres reliés/);assert.match(early,/Un habitant connaît ses usages, pas toutes leurs techniques/);assert.match(early,/sans réécrire sa confidence ou ses souvenirs/);assert.match(early,/Ne prétends pas que parler a chargé une cartouche/);assert.match(early,/CONVERSATION COURTE, PRIORITAIRE/);assert.match(early,/"knownYear":null/);
  assert.doesNotMatch(getOpenAIContext({npcId:'sora'}),/Soupçonne une incohérence dans les versions du journal/);
});
