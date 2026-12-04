import test from 'node:test';
import assert from 'node:assert/strict';
import {createEchoCafeWatch} from '../public/echo-cafe.js';
import {readFileSync} from 'node:fs';

const worker={id:'oscar',name:'Oscar',station:'cafe:11'};
const empty={inCafe:true,active:true,playedSeconds:1,potable:0,beans:6,worker};
test('Écho addresses the actual coffee worker once per confirmed shortage, and re-arms after refill',()=>{
 const watch=createEchoCafeWatch();
 assert.equal(watch.observe({...empty,worker:null}),null);
 assert.equal(watch.observe({...empty,worker:{...worker,station:'cafe:10'}}),null);
 assert.equal(watch.observe({...empty,inCafe:false}),null);
 assert.equal(watch.observe({...empty,active:false}),null);
 assert.equal(watch.observe({...empty,potable:null}),null);
 const notice=watch.observe(empty);
 assert.equal(notice.id,'oscar');assert.match(notice.message,/^Oscar.*eau traitée est vide/);
 assert.equal(watch.current(6,'nami'),null);assert.equal(watch.current(6,'oscar'),notice);
 assert.equal(watch.current(8,'oscar'),null);
 assert.equal(watch.observe({...empty,playedSeconds:9}),null);
 assert.equal(watch.observe({...empty,potable:2,playedSeconds:9}),null);
 assert.notEqual(watch.observe({...empty,playedSeconds:10}),null);
});
test('the display distinguishes simultaneous and grain-only shortages without touching supplies or jobs',()=>{
 const watch=createEchoCafeWatch();
 assert.match(watch.observe({...empty,beans:0}).message,/et le bac à grains sont vides/);
 assert.match(watch.observe({...empty,potable:4,beans:0}).message,/le bac à grains est vide/);
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const integration=game.slice(game.indexOf('function advanceEchoCafe'),game.indexOf('function nearCafeOrder'));
 assert.match(integration,/worldSession\.owned/);
 assert.match(integration,/document\.hidden/);
 assert.match(integration,/const id=cafeMachineWorker\(\)/);
 assert.match(integration,/potable:cityWater\.view\(\)\.potable,beans:cafeBeans/);
 assert.doesNotMatch(integration,/\bdraw\(|cafeBeans\s*[-=]|\bpay\(/);
});

test('the machine gives useful live reasons and never offers a cup that cannot be prepared',async()=>{
 const {cafeOrderBlocker}=await import('../public/echo-cafe.js');
 const good={near:true,inBrew:false,clerk:'oscar',potable:2,beans:1};
 assert.equal(cafeOrderBlocker(good),'');
 assert.match(cafeOrderBlocker({...good,near:false}),/Approche/);
 assert.match(cafeOrderBlocker({...good,inBrew:true}),/préparation/);
 assert.match(cafeOrderBlocker({...good,clerk:null}),/personne/);
 assert.match(cafeOrderBlocker({...good,potable:0}),/eau/);
 assert.match(cafeOrderBlocker({...good,beans:0}),/grains/);
 assert.match(cafeOrderBlocker({...good,beans:0,potable:0}),/eau.*grains/);
 assert.match(cafeOrderBlocker({...good,beans:NaN}),/vérifié/);
});
