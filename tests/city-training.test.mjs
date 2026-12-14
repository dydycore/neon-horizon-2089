import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityTraining,TRAINING_CENTER,validateTrainingSave} from '../public/city-training.js';
import {characters} from '../characters.mjs';
import {createLifeSimulation,PLACES,lifePlan,LIFE_PROFILES} from '../simulation.mjs';
import {buildInteriorCatalog,residentInterior} from '../interiors.mjs';
import {createCityDirector} from '../public/city-director.js';
import {createCityOwnership} from '../public/city-ownership.js';
import {buildServiceCatalog} from '../services.mjs';
import {RELATIONSHIP_VENUES} from '../relationships.mjs';
const make=(id,kind,building='school')=>({id,name:id,xp:12,energy:85,hunger:30,route:[],building,plan:{place:'ecole',kind,key:id+'-plan'}});
const locate=n=>({type:'venue',venueId:'ecole',buildingId:n.building});
const roll=(t,start,end,extra={})=>{for(let minute=start;minute<=end;minute+=1.5)t.advance({minute,locate,...extra});};
test('named center pairs pupils and teachers only in their real room and independently advances a competency',()=>{
 const jade=make('jade','work'),uma=make('uma','work'),amir=make('amir','errand'),nova=make('nova','errand'),remy=make('remy','errand','different');
 const cast=[jade,uma,amir,nova,remy],t=createCityTraining({residents:cast});
 roll(t,900,907);
 assert.equal(t.center().operatorId,'jade');assert.equal(t.center().trainees.length,2);
 assert.equal(t.center().trainees.some(e=>e.npcId==='remy'),false);
 assert.equal(t.center().mentors.filter(m=>m.present).length,2);
 assert.equal(amir.xp,12);
 roll(t,907.5,925);
 assert.equal(amir.xp,13);assert.equal(nova.xp,13);assert.equal(remy.xp,12);
 assert.equal(t.report(amir.id).skills[0].points,1);assert.equal(t.events().length,2);
 assert.match(t.events()[0].note,/termine.*gagne 1 point/);
 roll(t,925.5,995);assert.equal(t.events().length,2);
 const saved=t.snapshot();assert.ok(validateTrainingSave(saved,id=>cast.some(n=>n.id===id)));
 const restored=createCityTraining({residents:cast,saved});
 roll(restored,1000,1030);assert.equal(restored.events().length,2);assert.equal(nova.xp,13);
 saved.events[0].mentorId='remy';assert.equal(validateTrainingSave(saved,id=>cast.some(n=>n.id===id)),false);
});
test('an interrupted, paused, or time-jumped class resumes the exact completed work without free progress',()=>{
 const teacher=make('jade','work'),pupil=make('amir','errand');
 const t=createCityTraining({residents:[teacher,pupil]});
 roll(t,10,16);assert.equal(t.report(pupil.id).session.duration,TRAINING_CENTER.duration);
 pupil.walking=true;roll(t,17.5,19);assert.equal(t.report(pupil.id).session,null);
 assert.equal(t.report(pupil.id).checkpoint.elapsed,6);
 pupil.walking=false;roll(t,20.5,23.5);roll(t,25,29.5,{paused:true});
 assert.equal(t.report(pupil.id).checkpoint.elapsed,9);
 const restored=createCityTraining({residents:[teacher,pupil],saved:t.snapshot()});
 assert.deepEqual(restored.report(pupil.id).checkpoint.transcript,t.report(pupil.id).checkpoint.transcript);
 roll(restored,600,607.5);assert.equal(pupil.xp,12);
 assert.equal(restored.report(pupil.id).session.elapsed,16);
 roll(restored,609,610.5);
 assert.equal(pupil.xp,13);assert.equal(restored.events().length,1);
});
test('the actual school schedule allows named skills to progress organically during city simulation',()=>{
 const buildings=[];
 for(const side of [-1,1])for(let z=22;z>-110;z-=18){
  if(z===-32)continue;
  for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});
 }
 buildings.push({x:0,z:-115,w:16,d:13,h:64});
 let t;
 const services=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const sim=createLifeSimulation(characters,null,1,{offlineCatchUp:false,directorFactory:sim=>{
  t=createCityTraining({residents:sim.residents});
  return createCityDirector({residents:sim.residents,enableExpansion:true,fresh:true,
   resolveVenue:createCityOwnership({residents:sim.residents,serviceCatalog:services}).venue,
   trainingPlan:(n,base,m)=>t.plan(n,base,m,lifePlan)});
 }});
 const catalog=buildInteriorCatalog(buildings,sim.residents,{...PLACES,...Object.fromEntries(RELATIONSHIP_VENUES.map(v=>[v.id,{name:v.label,...v.position}]))});
 for(let i=0;i<6000;i++){
  sim.advance(.6);t.advance({minute:sim.minute,locate:n=>residentInterior(n,catalog)});
  if(i%100===0)for(const n of sim.residents)if(lifePlan(n.id,sim.minute).kind==='work')assert.equal(n.plan.kind,'work');
 }
 assert.ok(t.events().length>=2,JSON.stringify(t.events()));
 assert.ok(new Set(t.events().map(e=>e.npc)).size>=2);
 assert.ok(t.events().every(e=>e.buildingId===catalog.venueBuilding.ecole));
});

test('every off-screen class retains a concrete worked example, mistake, correction and independent exam',()=>{
 const teacher=make('jade','work'),pupil=make('amir','errand'),t=createCityTraining({residents:[teacher,pupil]});
 roll(t,400,423);const [course]=t.events();
 assert.equal(course.transcript.length,12);
 assert.deepEqual(course.transcript.map(r=>r.stage),['objectif','question','explication','exemple','exercice','erreur','reformulation','correction','nouvel essai','test','réponse','vérification']);
 assert.equal(course.artifact.firstPassed,false);assert.equal(course.artifact.retryPassed,true);
 assert.notDeepEqual(course.artifact.corrected,course.artifact.independent);
 assert.equal(course.verified,true);assert.match(course.artifact.result,/cm.*marge/);
 assert.deepEqual(createCityTraining({residents:[teacher,pupil],saved:t.snapshot()}).events(),[course]);
});

test('an observed lapse fails the independent exam and never awards XP nor certification',()=>{
 const teacher=make('uma','work'),pupil=make('freya','errand'),t=createCityTraining({residents:[teacher,pupil]});
 roll(t,400,415);pupil.energy=30;roll(t,416.5,423);const [course]=t.events();
 assert.equal(course.verified,false);assert.equal(course.xp,0);assert.equal(pupil.xp,12);
 assert.equal(t.report('freya').skills.length,0);
 assert.equal(course.artifact.firstPassed,false);assert.equal(course.artifact.examPassed,false);
 const save=t.snapshot(),known=id=>id==='uma'||id==='freya';
 assert.equal(validateTrainingSave(save,known),true);
 save.events[0].verified=true;assert.equal(validateTrainingSave(save,known),false);
 roll(t,1840,1855);pupil.energy=82;roll(t,1856.5,1863);
 assert.equal(t.events()[0].verified,true);assert.equal(pupil.xp,13);
});

test('ARCH-T12: revoking permission before the exam preserves prior work without awarding XP',()=>{
 const teacher=make('jade','work'),pupil=make('amir','errand'),residents=[teacher,pupil];
 let permitted=true;
 const opts={residents,canTeach:()=>permitted};
 const t=createCityTraining(opts);roll(t,400,416.5);
 const before=t.report('amir').session;
 assert.ok(before.elapsed>=15);
 permitted=false;roll(t,418,423);
 assert.equal(pupil.xp,12);assert.equal(t.events().length,0);
 assert.deepEqual(t.report('amir').checkpoint,before);
 const reloaded=createCityTraining({...opts,saved:t.snapshot()});
 permitted=true;pupil.building='elsewhere';roll(reloaded,500,506);
 assert.deepEqual(reloaded.report('amir').checkpoint,before);assert.equal(pupil.xp,12);
 pupil.building=teacher.building;roll(reloaded,507.5,517);
 const [exam]=reloaded.events();
 assert.equal(exam.verified,true);assert.equal(pupil.xp,13);
 assert.notDeepEqual(exam.artifact.corrected,exam.artifact.independent);
});

test('a brief mentor interruption between samples cannot finish a class early',()=>{
 const teacher=make('jade','work'),pupil=make('amir','errand'),residents=[teacher,pupil];
 const t=createCityTraining({residents});
 roll(t,400,416.5);
 const before=t.report(pupil.id).session.elapsed;
 assert.ok(before>=15);
 teacher.busy=true;
 t.advance({minute:416.55,locate});
 assert.equal(t.report(pupil.id).session,null);
 assert.equal(t.report(pupil.id).checkpoint.elapsed,before);
 teacher.busy=false;
 t.advance({minute:418,locate});
 assert.equal(t.report(pupil.id).session.elapsed,before);
 assert.equal(pupil.xp,12);
 roll(t,419.5,425.5);
 assert.equal(pupil.xp,13);
 assert.equal(t.events().length,1);
});
