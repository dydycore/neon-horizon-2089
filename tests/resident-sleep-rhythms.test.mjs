import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {LIFE_PROFILES,LATE_SLEEP_ROUTINES,lifePlan} from '../simulation.mjs';
const slots=(id,day=0)=>Array.from({length:1440},(_,m)=>lifePlan(id,m+day*1440));
test('each resident gets an individually authored 6–8 hour sleep, with work and care protected',()=>{
 const distribution=new Set();
 for(const {id} of characters){
  for(const day of [0,1,2,3]){
   const window=slots(id,day),s=window.filter(p=>p.kind==='rest');
   assert.ok(s.length>=360&&s.length<=480,id+': '+s.length);
   assert.ok(s.every(p=>p.place==='home'),id);
   assert.equal(window.filter(p=>p.kind==='work').length,420,id);
   assert.equal(window.filter(p=>p.kind==='hygiene').length,30,id);
   assert.equal(window.filter(p=>p.stage==='meal').length,60,id);
   const midnightCrossings=s.length&&window.filter((p,i)=>p.kind==='rest'&&window[(i+1439)%1440].kind!=='rest').length;
   assert.equal(midnightCrossings,1,id+': contiguous normal sleep');
   distribution.add(s.length);
  }
 }
 assert.ok(distribution.size>=5,'traits set distinct sleep lengths');
});
test('Romy keeps her late wake and work hours with a later bedtime',()=>{
 const id='romy',shift=LIFE_PROFILES[id].shift;
 assert.notEqual(lifePlan(id,385).kind,'rest');
 assert.equal(lifePlan(id,445).stage,'rest');
 assert.equal(lifePlan(id,894.99).stage,'rest');
 assert.equal(lifePlan(id,895).stage,'hygiene-morning');
 assert.equal(lifePlan(id,910).stage,'breakfast');
 assert.equal(lifePlan(id,shift).kind,'work');
 assert.equal(lifePlan('vega',440).stage,'rest');
 assert.equal(lifePlan('vega',905).stage,'hygiene-morning');
});
