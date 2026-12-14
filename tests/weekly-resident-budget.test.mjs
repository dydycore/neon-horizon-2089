import test from 'node:test';
import assert from 'node:assert/strict';
import {auditWeeklyLivingBudget,weeklyLivingScenarios} from '../scripts/weekly-resident-budget.mjs';
const range=(wage=12,food=2)=>Array.from({length:7},(_,i)=>({
 id:'iris',day:i+1,fullDay:true,creditsEarned:wage,paidMealCredits:food,pantryCredits:0,firstBalance:400,lastBalance:400+wage
}));
test('weekly studio, food and fare are pulled from the working game catalogs',()=>{
 const r=weeklyLivingScenarios();
 assert.equal(r.assumptions.foodPerDay,9);
 assert.equal(r.assumptions.weeklyPlayerStudioRent,6);
 assert.equal(r.assumptions.singleFare,6);
 assert.deepEqual(r.scenarios.map(s=>s.referenceRequired),[77,101]);
});
test('necessities and a leisure cushion are distinct, and savings never count as salary',()=>{
 const b=auditWeeklyLivingBudget({days:range()}).residents[0];
 assert.equal(b.wages,84);
 assert.equal(b.foodRecorded,14);
 assert.equal(b.foodBudget,63);
 assert.deepEqual(b.cases.map(c=>[c.essentialsCovered,c.leisureCovered,c.afterLeisure]),[[true,true,7],[false,false,-17]]);
 const c=auditWeeklyLivingBudget({days:range(0,10)}).residents[0];
 assert.equal(c.foodBudget,70);
 assert.equal(c.cases[0].afterLeisure,-84);
});
test('a missing week or a duplicate record cannot inflate affordability',()=>{
 assert.throws(()=>auditWeeklyLivingBudget({days:range().slice(1)}),/Seven consecutive/);
 assert.throws(()=>auditWeeklyLivingBudget({days:[...range(),range()[0]]}),/Duplicate/);
 const lacking=range();delete lacking[4].pantryCredits;
 assert.throws(()=>auditWeeklyLivingBudget({days:lacking}),/receipts/);
});
