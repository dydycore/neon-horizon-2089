import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {PLACES} from '../simulation.mjs';
import {CIVIC_PATHS,acceptedCivicProof} from '../public/city-contribution-paths.js';
import {createResidentLifeGoals,residentGoalsCatalog,validateResidentLifeGoals} from '../public/resident-life-goals.js';

test('the 50 resident medium outputs feed their own long-term ambitions without inventing completion',()=>{
 assert.deepEqual(Object.keys(CIVIC_PATHS),characters.map(n=>n.id));
 assert.equal(new Set(Object.values(CIVIC_PATHS).map(r=>r.output)).size,50);
 const goals=createResidentLifeGoals({residents:characters,places:PLACES,linkedCivic:true});
 for(const n of characters){
  const prep=goals.preparation(n.id);
  assert.equal(residentGoalsCatalog(n.id).find(p=>p.id===prep.track)?.horizon,'Moyen terme');
  assert.equal(prep.minute,null);
  assert.ok(goals.tomorrowIntent(n.id,780)?.label);
  assert.equal(goals.report(n.id,9000).plan.find(p=>p.id==='long-core').status,'later');
 }
});

test('another project can coexist but cannot stand in for the connected preparation; legacy milestones are intact',()=>{
 const id='theo',def=residentGoalsCatalog(id),prep=CIVIC_PATHS[id],n=characters.find(n=>n.id===id);
 const fill=(track,minute)=>def.find(p=>p.id===track).steps.map((s,i)=>({track,id,step:i,minute:minute+i*40}));
 const snapshot={version:2,rows:[...fill('short-core',200),...fill('medium-core',1900)]};
 assert.equal(validateResidentLifeGoals(snapshot,i=>i===id),true);
 const civic=saved=>createResidentLifeGoals({residents:[n],saved,linkedCivic:true});
 const gate=g=>g.report(id,6600).plan.find(p=>p.id==='long-core').status;
 assert.equal(prep.track,'medium-a');assert.equal(gate(civic(snapshot)),'later');
 const completed={...snapshot,rows:[...snapshot.rows,...fill('medium-a',2800)]};
 const eligible=civic(completed);
 assert.equal(gate(eligible),'available');
 assert.ok(eligible.preparation(id).minute>2800);
 const oldLong={...snapshot,rows:[...snapshot.rows,{track:'long-core',id,step:0,minute:5400}]};
 assert.equal(validateResidentLifeGoals(oldLong,i=>i===id),true);
 assert.equal(civic(oldLong).report(id,6600).plan.find(p=>p.id==='long-core').steps[0].state,'done');
});

test('a project never gets civic credit from a draft, an old receipt, an unseen teacher or the wrong actor',()=>{
 const proof={actor:'theo',minute:700,place:'fabrique',title:'Feux de passage',key:'game'};
 assert.equal(acceptedCivicProof('resident-game',proof,'theo',690),true);
 for(const changed of [{actor:'enzo'},{minute:689},{place:'street'},{title:''},{key:'idea'}])
  assert.equal(acceptedCivicProof('resident-game',{...proof,...changed},'theo',690),false);
 assert.equal(acceptedCivicProof('resident-teaching',{actor:'jade',mentorId:null,npc:'nova',minute:700,xp:1,verified:true},'jade',690),false);
});
