import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createLifeSimulation,lifePlan,LIFE_PROFILES} from '../simulation.mjs';
import {advanceSessionGame} from '../public/real-game-clock.js';
const motive=()=>({desire:'pause',ambition:39,emotions:{joie:2,tristesse:29,colère:12,peur:18,dégoût:4}});
const pick=()=>{for(const n of characters)for(let m=360;m<1250;m+=5){
 const p=lifePlan(n.id,m,{parkPlans:true,pocketVisits:true,greenhouseWork:true});
 if(LIFE_PROFILES[n.id].index%4===0&&p.kind==='work'&&['work-a','work-b'].includes(p.stage)&&!p.communityDuty&&!p.gardenWorkStation&&!p.outdoor)return [n,m];
}};
function fixture(reason=motive){
 const [n,minute]=pick(),seed={version:1,minute,residents:[{id:n.id,energy:22,hunger:30,toilet:24,credits:33,workProgress:2}]};
 return {n,minute,sim:make(seed,reason)};
}
function make(saved,reason){return createLifeSimulation(characters,saved,0,{openAvenue:true,pocketVisits:true,offlineCatchUp:false,minutesPerSecond:1/60,routineMotives:reason});}
test('a reported motive can lead to one unpaid voluntary absence that survives a reload',()=>{
 const {n,sim}=fixture(),a=sim.get(n.id);
 assert.equal(a.plan.kind,'work');
 advanceSessionGame(sim,.2);
 assert.equal(a.plan.stage,'chosen-break');assert.equal(a.plan.place,'home');
 assert.ok(a.journal.some(e=>e.text.includes('A décidé de manquer')));
 for(let i=0;i<600;i++)advanceSessionGame(sim,.2);
 assert.equal(a.credits,33);
 assert.equal(a.journal.filter(e=>e.text.includes('A décidé de manquer')).length,1);
 const reload=make(sim.snapshot(0),()=>null);
 advanceSessionGame(reload,.2);
 assert.equal(reload.get(n.id).plan.stage,'chosen-break');
});
test('the normal shift wins if the resident still wants to work, while an urgent toilet break is real',()=>{
 const {n,sim}=fixture(()=>({...motive(),ambition:90}));
 const a=sim.get(n.id);
 advanceSessionGame(sim,.2);assert.equal(a.plan.kind,'work');
 a.toilet=99;advanceSessionGame(sim,.2);
 assert.equal(a.plan.stage,'urgent-break');assert.equal(a.plan.place,'home');
 a.toilet=56;advanceSessionGame(sim,.2);
 assert.equal(a.plan.kind,'work');assert.equal(a.journal.some(e=>e.text.includes('A décidé de manquer')),false);
});

test('an urgent pause preserves partial work, then returns to the same shift without queuing a new wage or erasing progress',()=>{
 const {n,sim}=fixture(()=>({...motive(),ambition:90}));
 const a=sim.get(n.id);
 const key=a.plan.key;a.toilet=95;a.workProgress=6;a.lastTaskKey=key;
 sim.advance(.12);
 assert.equal(a.plan.stage,'urgent-break');assert.equal(a.lastTaskKey,key);assert.equal(a.workProgress,6);
 a.toilet=55;sim.advance(.12);
 assert.equal(a.plan.key,key);assert.equal(a.lastTaskKey,key);assert.ok(a.workProgress>=6);
 assert.equal(a.credits,33);
});

test('a late absence remembers its individual shift day across midnight and reload',()=>{
 const saved={version:1,minute:4320,residents:[{id:'orion',energy:22,hunger:30,toilet:24,credits:33}]};
 const sim=make(saved,motive),o=sim.get('orion');
 assert.equal(o.plan.stage,'work-b');assert.equal(o.plan.day,2);
 sim.advance(.2);assert.equal(o.plan.stage,'chosen-break');
 const reload=make(sim.snapshot(0),()=>null);
 reload.advance(.2);assert.equal(reload.get('orion').plan.stage,'chosen-break');
 assert.equal(reload.get('orion').credits,33);
});
