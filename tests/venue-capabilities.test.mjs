import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveVenueCapability,parseVenueCapabilityQuestion} from '../public/venue-capabilities.js';
const cast={hugo:{name:'Hugo'},diego:{name:'Diego'},selene:{name:'Sélène'}};
const v={name:'Cinéma des lucarnes',access:'public',operatorId:'hugo',operatorLabel:'Gestionnaire',staff:[{npcId:'diego'},{npcId:'hugo'},{npcId:'selene'}]};
const ctx={venue:()=>v,resident:id=>cast[id],minute:1100,present:(id,venue)=>venue==='cinema'&&['diego','selene'].includes(id),open:()=>true};
test('a coworker can refer without being treated as technical operator',()=>{
 const a=resolveVenueCapability('projection',ctx);assert.equal(a.owner,'Hugo');assert.equal(a.status,'present');
 assert.deepEqual(a.staff,[{id:'hugo',name:'Hugo',onDuty:false},{id:'selene',name:'Sélène',onDuty:true}]);
 assert.ok(!a.staff.some(r=>r.id==='diego'));
});
test('absent specialist gets a planned opening, not invented current capacity',()=>{
 const a=resolveVenueCapability('projection',{...ctx,present:()=>false,open:(p,m)=>m>=1111,
  schedule:(id,t)=>id==='hugo'&&t>=1113?{kind:'work',place:'cinema'}:null});
 assert.equal(a.status,'closed');assert.deepEqual(a.next,{minute:1115,name:'Hugo'});
 assert.equal(resolveVenueCapability('projection',{...ctx,venue:()=>({...v,access:'invitation'})}),null);
});
test('public wayfinding does not take over ordinary creative requests or private whereabouts',()=>{
 assert.equal(parseVenueCapabilityQuestion('À qui parler pour le projecteur ?'),'projection');
 assert.equal(parseVenueCapabilityQuestion('Qui s’occupe de la consigne ?'),'deposit');
 assert.equal(parseVenueCapabilityQuestion('Qui est responsable ici ?', 'bar'),'bar');
 assert.equal(parseVenueCapabilityQuestion('Où habite le projectionniste du cinéma ?'),null);
 assert.equal(parseVenueCapabilityQuestion('Fais un film pour moi'),null);
});

import {parseVenueStewardQuestion,summarizeVenueSteward} from '../public/venue-capabilities.js';
import {createCityOwnership} from '../public/city-ownership.js';
import {buildServiceCatalog} from '../services.mjs';
import {lifePlan,LIFE_PROFILES,PLACES,GARDEN_CARE_ROUNDS,createLifeSimulation} from '../simulation.mjs';
import {characters} from '../characters.mjs';
import {createStreetSpaces} from '../public/street-spaces.js';
const people=new Map(characters.map(n=>[n.id,n]));
const services=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
const venues=createCityOwnership({residents:characters,serviceCatalog:services});
const opts={resident:id=>people.get(id),minute:600,plan:lifePlan,formatMinute:m=>'minute '+m};
test('RM-01 recognizes Quebec wording, precise targets and named places without taking over personal conversation',()=>{
 const context={here:'atelier',venues:venues.venues()};
 assert.deepEqual(parseVenueStewardQuestion('C’est qui le boss ici ?',context),{venueId:'atelier',kind:'responsible',device:null});
 assert.equal(parseVenueStewardQuestion('À qui appartient cet endroit ?',context).kind,'owner');
 assert.equal(parseVenueStewardQuestion('Qui paie les factures ici ?',context).kind,'payment');
 assert.equal(parseVenueStewardQuestion('Et qui fait le ménage ?',context).kind,'upkeep');
 assert.equal(parseVenueStewardQuestion('Qui répare cette radio ?',context).device,'radio');
 assert.equal(parseVenueStewardQuestion('Qui gère la salle des mouvements ?',context).venueId,'sport');
 assert.equal(parseVenueStewardQuestion('Qui est responsable du Jardin des résonances ?',context).venueId,'east-resonance');
 assert.equal(parseVenueStewardQuestion('Et qui est de service ?', {previous:'jeux',venues:context.venues}).venueId,'jeux');
 for(const line of ['Où habite Rio ?', 'Qui fait mon appareil ?', 'Est-ce que tu connais un réparateur ?','Qui dirige tes ateliers chez lui ?', 'Es-tu mon ami ?'])
  assert.equal(parseVenueStewardQuestion(line,context),null,line);
});
test('RM-01 separates named public, cooperative and commercial responsibilities from actual availability',()=>{
 const sport=summarizeVenueSteward(venues.venue('sport'),{...opts,service:{venueOpen:true,staffPresentIds:['kian'],staffExpectedIds:['rio','kian']}});
 assert.equal(sport.role.name,'Rio');assert.equal(sport.role.status,'scheduled');assert.equal(sport.owner,null);assert.match(sport.line,/Kian au poste/);
 const repair=summarizeVenueSteward(venues.venue('sport'),{...opts,kind:'repair',device:'equipment',service:{venueOpen:true,staffPresentIds:['kian']}});
 assert.match(repair.line,/vérifie le matériel/);assert.match(repair.line,/Aucun mandat de réparation/);assert.deepEqual(repair.helper,[{name:'Kian',status:'available'}]);
 const atelier=summarizeVenueSteward(venues.venue('atelier'),{...opts,kind:'repair',device:'radio'});
 assert.equal(atelier.action,'repair_radio');assert.match(atelier.line,/Nova/);assert.match(atelier.line,/appuie sur F/);assert.doesNotMatch(atelier.line,/Nova répare/);
 const jeux=summarizeVenueSteward(venues.venue('jeux'),{...opts,kind:'owner',service:{venueOpen:false}});
 assert.equal(jeux.role.name,'Pavel');assert.equal(jeux.owner,null);assert.match(jeux.line,/Le collectif.*Pavel/);assert.match(jeux.line,/Reviens à l’ouverture/);
 const cafe=summarizeVenueSteward(venues.venue('cafe'),{...opts,service:{venueOpen:true,staffBusyIds:['tao'],staffPresentIds:['oscar']}});
 assert.equal(cafe.owner,'Tao');assert.equal(cafe.role.status,'busy');assert.match(cafe.line,/Oscar au poste/);
 const unknown=summarizeVenueSteward({...venues.venue('cafe'),operatorId:null,ownerId:null},{...opts,kind:'payment'});
 assert.equal(unknown.payer,null);assert.match(unknown.line,/n’indique pas qui règle/);assert.match(unknown.line,/pas de responsable identifié/);
});
test('two distinct outdoor mandates become real garden rounds without appointing all residents or taking a second shift',()=>{
 const city=venues.venues(),operators=city.map(v=>v.operatorId);
 assert.equal(city.length,34);assert.ok(operators.every(id=>people.has(id)));assert.equal(new Set(operators).size,31);
 const dual=Object.fromEntries([...new Set(operators)].map(id=>[id,city.filter(v=>v.operatorId===id).map(v=>v.id)]).filter(([,v])=>v.length>1));
 assert.deepEqual(dual,{lyra:['observatoire','seuil'],kael:['fabrique','atelier_reversible'],yuna:['musique','east-resonance']});
 const parks=createStreetSpaces();
 for(const [id,round] of Object.entries(GARDEN_CARE_ROUNDS)){
  const start=LIFE_PROFILES[id].shift+round.offset,minute=start+4,plan=lifePlan(id,minute,{parkPlans:true});
  assert.equal(plan.place,'jardin');assert.equal(plan.kind,'work');assert.equal(plan.stewardVenue,round.venueId);
  assert.equal(venues.venue(round.venueId).operatorId,id);
  assert.equal(lifePlan(id,start-1,{parkPlans:true}).stage,'work-a');
  assert.equal(lifePlan(id,start+round.duration,{parkPlans:true}).stage,'work-a');
  assert.equal(lifePlan(id,minute,{parkPlans:false}).stewardVenue,undefined);
  assert.ok(parks.isPositionSafe(round.point.x,round.point.z));
  const sim=createLifeSimulation(characters,null,Date.now(),{startMinute:minute,openAvenue:true,offlineCatchUp:false});
  const n=sim.get(id);assert.deepEqual(n.destination,round.point);
  const saved=sim.snapshot();const returnSim=createLifeSimulation(characters,saved,Date.now()+64e6,{openAvenue:true,offlineCatchUp:false});
  assert.equal(returnSim.get(id).x,n.x);assert.equal(returnSim.get(id).z,n.z);
  assert.equal(returnSim.minute,sim.minute);
 }
});

test('RM-03: a real public steward cannot turn their role into permission over a private place or object',async()=>{
 const {privateStewardIntervention}=await import('../public/venue-capabilities.js');
 const {readFile}=await import('node:fs/promises'),{runInNewContext}=await import('node:vm');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const code=game.slice(game.indexOf('function stewardReferral('),game.indexOf('function openStewardCard('));
 const cafe=venues.venue('cafe');assert.equal(cafe.operatorId,'tao');
 const noParse=()=>{throw Error('must not scan private records or mutate a venue');};
 const referral=runInNewContext(code+';stewardReferral',{
  stewardVenueAtPlayer:()=>cafe.id,explore:{escortScene:()=> 'cafe:interior'},privateStewardIntervention,
  publicStewardVenue:id=>id===cafe.id?cafe:null,parseVenueStewardQuestion:noParse
 });
 const r=referral('Peux-tu déplacer la machine privée dans son appartement ?', {id:'tao'});
 assert.deepEqual(Object.keys(r),['line']);assert.match(r.line,/pas de ce bien privé.*Demande l’accord/);
 for(const question of ['Qui est responsable ici ?', 'Ne déplace pas la machine privée', 'Elle a dit « répare la machine privée »','Peux-tu réparer la radio au café ?']){
  assert.equal(privateStewardIntervention(question,{venue:cafe,speakerId:'tao'}),null,question);
 }
 const input='Peux-tu ouvrir son appartement ?';
 assert.equal(privateStewardIntervention(input,{venue:cafe,speakerId:'oscar'}),null);
 assert.equal(privateStewardIntervention(input,{venue:{...cafe,access:'invitation'},speakerId:'tao'}),null);
});

test('RM-07: a missing radio binding suppresses the advice once, preserves its dossier, then restores the action',async()=>{
 const {readFile}=await import('node:fs/promises'),{runInNewContext}=await import('node:vm');
 const {createGodWorkshop}=await import('../public/god-workshop.js');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const code=game.slice(game.indexOf('function resolveRadioStewardAction('),game.indexOf('function openStewardCard('));
 const room={id:'building-8:venue:atelier',hotspots:[]},place={id:'atelier',name:'Ateliers des Lucioles'};
 const row={id:'atelier',line:'Approche puis appuie sur F.',action:'repair_radio'};
 const workshop=createGodWorkshop();let saves=0;
 const env={stewardVenueAtPlayer:()=>place.id,explore:{current:{venueId:'atelier'},room,escortScene:()=>room.id,escortAuthorized:()=>true},
  publicStewardVenue:()=>place,privateStewardIntervention:()=>null,parseVenueStewardQuestion:()=>({venueId:'atelier',kind:'repair',device:'radio'}),
  life:{minute:610,paused:false},worldSession:{owned:true},godWorkshop:workshop,saveLife:()=>saves++,
  performance:{now:()=>1},ownership:{venues:()=>[place]},cityDirector:{expansion:{all:()=>[],mandate:()=>null}},
  stewardVenue:()=>place,citySteward:()=>({...row})};
 const referral=runInNewContext('let stewardContext=null;'+code+';stewardReferral',env);
 const ask=()=>referral('Qui répare la radio ?', {id:'nova'});
 const a=ask();assert.equal(a.row.action,null);assert.match(a.line,/ne te conseille pas.*F/);
 assert.equal(workshop.list()[0].reason,'absent');assert.equal(workshop.list()[0].count,1);assert.equal(saves,1);
 const key=workshop.list()[0].target;
 room.hotspots.push({kind:'decoration',activityId:'repair_radio'});ask();assert.equal(saves,1);
 room.hotspots.push({kind:'repeatable',activityId:'repair_radio'});assert.equal(ask().row.action,'repair_radio');
 assert.equal(workshop.list()[0].target,key);assert.equal(workshop.list()[0].proof,null);
});
