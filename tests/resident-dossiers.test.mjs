import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {getCharacterLifeProfile} from '../lore.mjs';
import {createResidentLifeGoals} from '../public/resident-life-goals.js';
import {createResidentSkills} from '../public/resident-skills.js';
import {RESIDENT_CIVIC_CONTRIBUTIONS as contributions} from '../public/resident-civic-contributions.js';
import {createResidentDossiers,RESIDENT_DOSSIER_VERSION,validateResidentDossierSummary} from '../public/resident-dossiers.js';

const known=new Set(characters.map(n=>n.id));
const sampleMinute=600;
test('each of the fifty canonical profiles exposes a unique civic job, grounded plans and public projection',()=>{
 assert.equal(known.size,50);
 const goals=createResidentLifeGoals({residents:characters});
 const skills=createResidentSkills({residents:characters});
 const service=createResidentDossiers({residents:characters,loreFor:getCharacterLifeProfile,
  contributionFor:id=>contributions[id],goalsFor:goals.report,
  intentFor:goals.currentIntent,tomorrowFor:goals.tomorrowIntent,skillsFor:skills.report});
 const roles=new Set(),civicWork=new Set();
 for(const n of characters){
  const row=service.read(n.id,sampleMinute);
  for(const field of ['name','role','personality','work','passion','values','needs','experience','sector','contribution','beneficiary','proof'])
   assert.ok(row[field],n.id+': '+field);
  assert.equal(row.age,n.age);
  assert.ok(row.preparation?.output);
  assert.ok(row.goals.every(p=>p.steps.length>0&&p.steps.every(s=>s.place&&s.label)));
  assert.ok([3,4].includes(row.goals.filter(p=>p.horizon==='Court terme').length));
  assert.equal(row.goals.filter(p=>p.horizon==='Moyen terme').length,2);
  assert.equal(row.goals.filter(p=>p.horizon==='Long terme').length,1);
  assert.ok(row.skills.length);
  assert.deepEqual(row.observations,[],'A role, schedule or plan does not prove actual activity');
  assert.equal(row.activity,null);
  roles.add(row.role);civicWork.add(row.contribution);
  assert.equal(validateResidentDossierSummary(service.missionSummary(n.id,sampleMinute),known,sampleMinute),true,n.id);
 }
 assert.equal(civicWork.size,50);
 assert.equal(service.read('nobody',sampleMinute),null);
 assert.equal(service.missionSummary('nobody',sampleMinute),null);
 assert.equal(service.version,RESIDENT_DOSSIER_VERSION);
});
test('stable immutable view with copies, trusted receipts only before now, forecast kept separate',()=>{
 const source={kind:'venue',venueId:'cinema',activity:'Au projecteur',planned:'Séance demain',thought:'not available'};
 const receipts=[{minute:610,label:'Dans le futur'},{minute:601,label:'Un peu en avance'},
  {minute:4,label:'Non confirmé',verified:false},{minute:2,label:'Pas effectué',planned:true},
  {minute:600,label:'Une séance a joué',type:'screen',privateNote:'Ne pas lire'},
  {minute:599,label:'Test sonore'},{minute:599,label:'Test sonore'}];
 const service=createResidentDossiers({residents:characters,evidenceFor:()=>receipts,activityFor:()=>source,
  loreFor:()=>({work:'Projection',privateNote:'Ne pas lire',socialCircle:['secret'],needs:'Privé'}),
  intentFor:()=>({label:'Préparer le projecteur',note:'Ne pas lire'}),tomorrowFor:()=>({label:'Vérifier les câbles'})});
 const first=service.read('hugo',600.8),summary=service.missionSummary('hugo',600);
 assert.deepEqual(first,service.read('hugo',600));
 assert.deepEqual(first.activity,{kind:'venue',venueId:'cinema',activity:'Au projecteur',planned:'Séance demain'});
 assert.deepEqual(first.observations,[{minute:600,label:'Une séance a joué',type:'screen'},{minute:599,label:'Test sonore'}]);
 assert.equal(first.intent,'Préparer le projecteur');
 assert.equal(first.tomorrow,'Vérifier les câbles');
 assert.equal(JSON.stringify(summary).includes('Ne pas lire'),false);
 assert.equal(Object.hasOwn(summary,'needs'),false);
 assert.ok(Object.isFrozen(first.observations[0])&&Object.isFrozen(summary.activity));
 assert.equal(Object.isFrozen(receipts[0]),false);
 assert.equal(Object.isFrozen(source),false);
 assert.equal(validateResidentDossierSummary(summary,known,600),true);
 assert.equal(validateResidentDossierSummary({...summary,privateNote:'secret'},known,600),false);
 assert.equal(validateResidentDossierSummary({...summary,observations:[{minute:601,label:'Dans le futur'}]},known,600),false);
 assert.equal(validateResidentDossierSummary({...summary,activity:{...summary.activity,thought:'not available'}},known,600),false);
 assert.equal(validateResidentDossierSummary({...summary,id:'stranger'},known,600),false);
});
test('private, unavailable and unconfirmed presence never leak planned or private location',()=>{
 for(const kind of ['private','unavailable','home','paused','unconfirmed']){
  const service=createResidentDossiers({residents:characters,availableFor:()=>({kind,venueId:'house1',planned:'Rendez-vous privé',activity:'Ne pas exposer'}),
   activityFor:()=>assert.fail('Do not inspect private resident'),intentFor:()=>({private:true,label:'Note privée'})});
  const summary=service.missionSummary('rio',10);
  assert.deepEqual(summary.activity,{kind,venueId:null,activity:null,planned:null});
  assert.equal(summary.intent,null);
  assert.equal(validateResidentDossierSummary(summary,known,10),true);
 }
});

test('profile workplace is public, separate from current presence and not sent in the mission summary',()=>{
 const d=createResidentDossiers({residents:characters,loreFor:getCharacterLifeProfile,
  workplaceFor:id=>id==='oscar'?{venueId:'cafe'}:id==='hugo'?{venueId:'galerie',role:'Responsable de projection'}:{venueId:'home',role:'Rôle privé'},
  activityFor:()=>({kind:'venue',venueId:'cinema',activity:'Présence confirmée'})});
 assert.equal(d.read('oscar',600).workplace,'cafe');
 const hugo=d.read('hugo',600);
 assert.equal(hugo.workplace,'galerie');
 assert.equal(hugo.currentJob,'Responsable de projection');
 assert.equal(hugo.role,'Projectionniste ambulant');
 assert.equal(hugo.activity.venueId,'cinema');
 assert.equal(d.read('rio',600).workplace,null);
 assert.equal(d.read('rio',600).currentJob,null);
 const summary=d.missionSummary('hugo',600);
 assert.equal(Object.hasOwn(summary,'workplace'),false);
 assert.equal(Object.hasOwn(summary,'currentJob'),false);
});

test('les fiches distinguent l’entretien du terminus et l’histoire de l’ancienne gare',()=>{
 for(const id of ['orion','axel','leon','lou']){
  const role=contributions[id];
  assert.doesNotMatch([role.label,role.recipient,role.proof].join(' '),/\b(?:gare|rails?)\b/i,id);
 }
 assert.match(contributions.orion.label,/aires du terminus aérien/);
 assert.match(contributions.axel.label,/matériel du terminus aérien/);
 assert.doesNotMatch(contributions.orion.proof,/arrivée.*liaison/i);
 assert.match(contributions.ada.label,/ancienne gare/);
});
