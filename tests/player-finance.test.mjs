import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlayerFinance,validatePlayerFinance} from '../public/player-finance.js';
import {createSurvival} from '../public/survival.js';
import {canResumeReleaseSave} from '../public/save-transfer.js';

test('deposits and withdrawals conserve fictional credits, and a confirmation runs once',()=>{
 const cash=createSurvival({version:2,credits:42});
 const settle=(before,after)=>cash.settleCreditBalance(before,after,()=>true);
 const f=createPlayerFinance(null,{settle});
 f.observe(42,600);
 assert.equal(f.move('deposit',15,601,42,1).ok,true);
 assert.deepEqual([cash.view.credits,f.balance],[27,15]);
 assert.equal(f.move('deposit',15,601,27,1).ok,false);
 assert.equal(f.move('withdraw',16,601,27,f.next).ok,false);
 assert.equal(f.move('withdraw',4,602,27,f.next).ok,true);
 assert.deepEqual([cash.view.credits,f.balance],[31,11]);
 assert.ok(validatePlayerFinance(f.snapshot()));
 const restored=createPlayerFinance(JSON.parse(JSON.stringify(f.snapshot())),{settle});
 assert.equal(restored.balance,11);
 assert.equal(restored.snapshot().rows.length,2);
});
test('wallet movements are logged only once and failed debits do not change the balance',()=>{
 const f=createPlayerFinance(null,{settle:()=>false});
 f.observe(10,600);f.observe(13,601);f.observe(13,601);
 assert.equal(f.move('deposit',4,603,13,f.next).ok,false);
 const snap=f.snapshot();
 assert.equal(snap.balance,0);
 assert.equal(snap.rows[0].amount,3);assert.equal(snap.rows.length,1);
 assert.ok(validatePlayerFinance(snap));
 snap.rows[0].account=7;assert.equal(validatePlayerFinance(snap),false);
});
test('a real bank journal travels with a release and cannot be silently discarded',()=>{
 const f=createPlayerFinance(null,{settle:()=>true});
 f.observe(12,600);f.move('deposit',5,601,12,f.next);
 const previous={version:1,minute:601,residents:[{id:'hana'}],playerFinance:f.snapshot()};
 assert.ok(canResumeReleaseSave(previous));
 assert.equal(canResumeReleaseSave({...previous,playerFinance:undefined},previous),false);
 const omitted={...previous};delete omitted.playerFinance;
 assert.equal(canResumeReleaseSave(omitted,previous),false);
});
