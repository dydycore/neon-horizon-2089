import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCampaignState,advanceCampaign,getCampaignView} from '../campaign.mjs';
import {getWorldConsequences} from '../world-consequences.mjs';
import {buildPlayerDossier} from '../public/player-dossier.js';

const build=state=>buildPlayerDossier({campaign:getCampaignView(state),effects:getWorldConsequences(state)});
const clone=JSON.parse;
function reach(state,stage,branch){
 for(let guard=0;state.stage<stage&&guard<45;guard++){
  const view=getCampaignView(state),goal=view.objectives.find(item=>!item.done);
  const action=goal?.pointId?{type:'inspect',pointId:goal.pointId}:{type:'choose',
   choiceId:view.actions.find(a=>['trace_local',branch,'validate_return'].includes(a.id))?.id};
  state=advanceCampaign(state,action);
  assert.equal(state.lastEvent.accepted,true,JSON.stringify({action,stage:state.stage}));
 }
 assert.equal(state.stage,stage);
 return state;
}
const choose=(state,id)=>advanceCampaign(state,{type:'choose',choiceId:id});

test('a fresh local dossier distinguishes the mystery from established facts without spoiling place, year or ending',()=>{
 const dossier=build(createCampaignState());
 assert.match(dossier.story.location,/inconnu/);
 assert.match(dossier.story.year,/inconnue/);
 assert.match(dossier.story.returnStatus,/Aucun retour confirmé/);
 assert.ok(dossier.story.next.label);
 assert.equal(dossier.story.ending,null);
 assert.deepEqual(dossier.facts,[]);
 assert.doesNotMatch(JSON.stringify(dossier),/2089|route_collective|return_home/);
});

test('same prior experience yields different next clues, impact and endings when the player chooses differently',()=>{
 const common=reach(createCampaignState(),6),before=JSON.stringify(common);
 const gentle=choose(common,'route_gentle'),collective=choose(common,'route_collective');
 assert.equal(JSON.stringify(common),before);
 const g=build(gentle),c=build(collective);
 assert.match(g.story.next.label,/réserves/);assert.match(c.story.next.label,/accord/);
 assert.equal(g.story.next.venue,'jardin');assert.equal(c.story.next.venue,'place');
 const preparedGentle=reach(gentle,8,'route_gentle'),preparedCollective=reach(collective,8,'route_collective');
 const quiet=build(preparedGentle),lit=build(preparedCollective);
 assert.ok(lit.changes.some(e=>e.text.includes('éclairages décoratifs')));
 assert.ok(!quiet.changes.some(e=>e.text.includes('éclairages décoratifs')));
 assert.notEqual(quiet.story.returnStatus,'Retour accompli');
 const returned=choose(preparedGentle,'return_home'),stayed=choose(preparedCollective,'stay_in_aurora');
 assert.equal(build(returned).story.returnStatus,'Retour accompli');
 assert.equal(build(stayed).story.returnStatus,'Tu as choisi de rester');
 assert.equal(build(stayed).story.next,null);
 assert.deepEqual(build(stayed),build(createCampaignState(clone(JSON.stringify(stayed)))));
});

test('only own known contacts and verified actions appear, without reclassifying private thoughts or pending requests as fact',()=>{
 const people=[{id:'hugo',name:'Hugo'},{id:'jules',name:'Jules'}],minute=600;
 const input={people,seen:['jules','alien'],histories:{
  hugo:[{role:'user',content:'As-tu vu le projecteur ?'},{role:'assistant',content:'Je ne sais pas.'},{role:'thought',content:'Pensée privée'}],
  alien:[{role:'assistant',content:'Hors-jeu'}]},
  receipts:[{npc:'hugo',action:'player_gift',minute,note:'Reçoit de Cindy : cartouche.'},
   {npc:'hugo',action:'player_yes',minute,note:'Choix arbitraire ou en attente'},
   {npc:'hugo',action:'salary',minute,note:'Revenu privé'},{npc:'alien',action:'resident_gift',minute,note:'Hors-jeu'}],
  narrative:{journal:[{label:'Un récit',text:'Peut-être une piste.',certainty:'hypothèse'}]}};
 const before=JSON.stringify(input),r=buildPlayerDossier(input);
 assert.equal(JSON.stringify(input),before);
 assert.equal(r.encounterCount,2);
 assert.equal(r.contacts.length,1);
 assert.deepEqual(r.people,[{id:'hugo',name:'Hugo',hasHistory:true},{id:'jules',name:'Jules',hasHistory:false}]);
 assert.deepEqual(r.contacts[0].lines.map(x=>x.speaker),['Toi','Hugo']);
 assert.equal(r.actions.length,1);assert.equal(r.actions[0].label,'Objet donné');
 assert.equal(r.hypotheses[0].certainty,'hypothèse');
 assert.equal(r.facts.length,0);
 assert.doesNotMatch(JSON.stringify(r),/Hors-jeu|privée|arbitraire|Revenu/);
});

test('text exchanges are private and distinct from physically meeting an inhabitant',()=>{
 const r=buildPlayerDossier({people:[{id:'hugo',name:'Hugo'}],messages:[
  {npcId:'hugo',from:'player',minute:501,text:'Passe à la Place.'},
  {npcId:'hugo',from:'npc',minute:512,text:'Oui, ça me va.'},
  {npcId:'hugo',from:'thought',text:'Pensée privée.'}]});
 assert.equal(r.encounterCount,0);
 assert.equal(r.contacts.length,1);
 assert.deepEqual(r.contacts[0].texts.map(x=>[x.speaker,x.minute]),[['Toi',501],['Hugo',512]]);
 assert.deepEqual(r.contacts[0].lines,[]);
});
test('dossier opens from city and interior controls and has a private evidence-only host binding',()=>{
 const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
 const exploration=read('public/exploration.js');
 assert.match(exploration,/dossierButton\.onclick=openDossier/);
 assert.match(exploration,/dossierRoom\.onclick=openDossier/);
 assert.match(exploration,/getDossierEvidence\?\.\(\)/);
 assert.match(read('public/game.js'),/getDossierEvidence:\(\)=>\(\{histories,seen:\[\.\.\.seen\],receipts:cityDirector\.journal\(\),messages:cityTexts\?\.snapshot\(\)\.history\}\)/);
 for(const file of ['scripts/dev.mjs','scripts/build.mjs'])assert.match(read(file),/\/player-dossier\.js/);
 assert.doesNotMatch(read('public/player-dossier.js'),/fetch\(|localStorage|sessionStorage/);
});
