import test from 'node:test';
import assert from 'node:assert/strict';
import { LORE_PROFILES, SOCIAL_GRAPH, getCognitiveProfile, getCharacterLifeProfile, getSocialCircle, getGreeting, getOpenAIContext, getNPCPerception } from '../lore.mjs';
const direction = (id,input={}) => JSON.parse(getOpenAIContext({npcId:id,...input}).split('DIRECTION DE JEU INDIVIDUELLE — APPLIQUER, NE PAS RÉCITER\n')[1].split('\n\nPROFIL DU PERSONNAGE')[0]);

test('fifty citizens have distinct reasoning, domain limits and emotional baselines',()=>{
  const minds=LORE_PROFILES.map(p=>getCognitiveProfile(p.id));assert.equal(minds.length,50);
  for(const m of minds){assert.ok(m.reasoning&&m.competence.expertise&&m.competence.familiarity&&m.competence.limits);assert.ok(m.emotion.baseline&&m.emotion.disagreement&&m.emotion.delight);assert.ok(Object.isFrozen(m)&&Object.isFrozen(m.competence)&&Object.isFrozen(m.emotion));assert.ok(!Object.hasOwn(m,'iq'));}
  for(const read of [m=>m.reasoning,m=>m.competence.limits,m=>m.emotion.baseline])assert.equal(new Set(minds.map(read)).size,50);
  assert.equal(getCognitiveProfile('missing'),null);
});

test('language complexity varies without assigning intelligence or worth scores',()=>{
  const minds=LORE_PROFILES.map(p=>getCognitiveProfile(p.id));assert.deepEqual([...new Set(minds.map(m=>m.complexity))].sort(),[1,2,3,4,5]);assert.equal(new Set(minds.map(m=>m.language)).size,50);
  const p=getOpenAIContext({npcId:'leon'});assert.match(p,/Un style simple peut porter un raisonnement fin/);assert.match(p,/pas un compte rendu de pensées internes/);
});

test('fifty first greetings and return greetings remain distinct without role or plot dumps',()=>{
  const first=[],again=[];for(const p of LORE_PROFILES){const a=getGreeting(p.id),b=getGreeting(p.id,{encounters:[p.id]});first.push(a);again.push(b);assert.ok(a.length<220&&b.length<180);assert.ok(!a.includes(p.role));assert.ok(!/2089|calibration|prototype|clé API|cause canonique/.test(a));assert.ok(!/souvenir caché|traumatisme/.test(a));}
  assert.equal(new Set(first).size,50);assert.equal(new Set(again).size,50);
});

test('needs, passions, values, work and formative experience stay anchored to existing canon',()=>{
  const needs=[];for(const p of LORE_PROFILES){const life=getCharacterLifeProfile(p.id);needs.push(life.needs);assert.equal(life.work,p.role);assert.equal(life.passion,p.personal.passion);assert.equal(life.values,p.belief);assert.equal(life.desire,p.personal.goal);assert.equal(life.formativeExperience,p.personal.experience);assert.ok(life.socialCircle.length>0);}
  assert.equal(new Set(needs).size,50);assert.equal(getCharacterLifeProfile('unknown'),null);
});

test('shared social histories are symmetric, valid and never auto-share player confidences',()=>{
  assert.equal(SOCIAL_GRAPH.length,50);const ids=new Set(LORE_PROFILES.map(p=>p.id));assert.equal(new Set(SOCIAL_GRAPH.map(e=>e.id)).size,50);
  for(const edge of SOCIAL_GRAPH){assert.equal(edge.members.length,2);assert.notEqual(...edge.members);assert.ok(edge.members.every(id=>ids.has(id)));assert.equal(edge.sharesPlayerConfidences,false);assert.equal(edge.playerDiscovery,'conversation_only');
    const left=getSocialCircle(edge.members[0]).find(x=>x.edgeId===edge.id),right=getSocialCircle(edge.members[1]).find(x=>x.edgeId===edge.id);assert.deepEqual(left.sharedHistory,right.sharedHistory);assert.equal(left.npcId,edge.members[1]);assert.equal(right.npcId,edge.members[0]);}
  for(const p of LORE_PROFILES)for(const friendId of p.friendIds)assert.ok(getSocialCircle(p.id).some(x=>x.npcId===friendId));
});

test('AI acting directions contain only the current citizen local social graph',()=>{
  for(const p of LORE_PROFILES){const d=direction(p.id);assert.deepEqual(d.lifeAnchors.socialCircle,getSocialCircle(p.id));assert.deepEqual(d.cognitiveProfile,getCognitiveProfile(p.id));assert.ok(d.lifeAnchors.socialCircle.length<SOCIAL_GRAPH.length);assert.equal(d.emotionalFrame.cue,'ordinary');}
  assert.match(getOpenAIContext({npcId:'nova'}),/aucun accès aux confidences, pensées ou conversations des autres/);
});

test('emotional responses distinguish challenge, appreciation, distress and an asked personal failure',()=>{
  for(const id of ['kael','ines','lila','nova','iris','leon']){
    assert.equal(direction(id,{message:'Ton conseil ne me convainc pas.'}).emotionalFrame.cue,'respectful_challenge');
    assert.equal(direction(id,{message:'Merci, j’aime ton idée.'}).emotionalFrame.cue,'appreciation');
    assert.equal(direction(id,{message:'Je suis perdue, j’ai peur.'}).emotionalFrame.cue,'expressed_distress');
    assert.equal(direction(id,{message:'Tu regrettes une erreur ?'}).emotionalFrame.cue,'asked_about_failure');
    assert.match(direction(id,{message:'Ton conseil ne me convainc pas.'}).emotionalFrame.direction,/ni retrait automatique/);
  }
});

test('multi-turn history controls the latest emotional cue and keeps NPC memory isolated',()=>{
  const history=[{role:'user',content:'Je viens du passé, de 2026.'},{role:'assistant',content:'Je t’ai entendue.'},{role:'user',content:'Ton conseil ne me convainc pas.'}];
  assert.equal(direction('nova',{history}).emotionalFrame.cue,'respectful_challenge');const p=getNPCPerception({npcId:'nova',history});assert.equal(p.hasHeardPastClaim,true);assert.equal(p.claimedOriginYear,2026);
  assert.equal(getNPCPerception({npcId:'iris',npcMemory:p.memory}).hasHeardPastClaim,false);assert.ok(!Object.hasOwn(p.memory,'mood'));assert.ok(!Object.hasOwn(p.memory,'cognitiveProfile'));
  const d=direction('nova',{history:[{role:'user',content:'Bonjour.'},{role:'assistant',content:'Merci, bonne idée.'}]});assert.equal(d.emotionalFrame.cue,'ordinary');
});

test('roleplay constraints prohibit hidden-memory invention and preserve private knowledge gating',()=>{
  const early=getOpenAIContext({npcId:'sora'}),late=getOpenAIContext({npcId:'sora',discoveredClues:['threshold_trace','year_2089']});
  assert.ok(!early.includes('Soupçonne une incohérence dans les versions du journal'));assert.ok(late.includes('Soupçonne une incohérence dans les versions du journal'));
  for(const id of ['nova','aisha','uma']){const p=getOpenAIContext({npcId:id});assert.match(p,/un souvenir caché, un traumatisme ou un état mental de Cindy/);assert.match(p,/ROLEPLAY FLUIDE/);assert.match(p,/pas de formule d’accueil à chaque tour/);assert.match(p,/pas de petit exposé moral/);}
});
