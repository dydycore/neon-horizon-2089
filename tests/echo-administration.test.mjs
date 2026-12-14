import test from 'node:test';
import assert from 'node:assert/strict';
import {echoAdministration} from '../public/echo-administration.js';
import {createVenueBudgets,validateVenueBudgets} from '../public/venue-budgets.js';
import {characters} from '../characters.mjs';
import {PLACES,LIFE_PROFILES,lifePlan} from '../simulation.mjs';
import {buildServiceCatalog} from '../services.mjs';
test('Écho counts scheduled work separately from actual counter attendance',()=>{
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const rows=echoAdministration({minute:2341,residents:characters,venues:Object.values(catalog),planAt:lifePlan,
  stateFor:id=>id==='epicerie'?{scheduledOpen:true,staffPresentIds:[],staffBusyIds:[],staffExpectedIds:['aisha']}:null});
 assert.equal(new Set(rows.flatMap(r=>r.workers.map(w=>w.id))).size,50);
 const shop=rows.find(x=>x.id==='epicerie');
 assert.deepEqual(shop.workers.map(w=>[w.id,w.minutes]),[['aisha',240],['finn',240]]);
 assert.equal(shop.possibleGap,true);
 assert.deepEqual(shop.available,[]);
 assert.deepEqual(rows.find(x=>x.id==='consigne').workers,[]);
 assert.equal(rows.find(x=>x.id==='consigne').possibleGap,false);
});
test('Écho books approved venue expenses without pretending to be the physical cashier',()=>{
 const venue={id:'epicerie',kind:'commerce',operatorId:'finn',staff:[{npcId:'aisha'}],name:'Épicerie'};
 const known=id=>['finn','aisha'].includes(id),earlier=createVenueBudgets({venues:()=>[venue]});
 assert.equal(earlier.receive({place:venue.id,clerk:'aisha',amount:9,minute:1}),true);
 const book=createVenueBudgets({venues:()=>[venue],saved:earlier.snapshot(),administrator:'echo'});
 assert.equal(book.get(venue.id).administrator,'echo');
 assert.equal(book.spend({place:venue.id,manager:'spectator',kind:'supplies',amount:4,minute:2}),false);
 assert.equal(book.spend({place:venue.id,manager:'finn',kind:'supplies',amount:4,minute:2}),true);
 assert.equal(book.receive({place:venue.id,clerk:'echo',amount:9,minute:3}),false);
 assert.deepEqual(book.get(venue.id).history.map(r=>[r.actor,r.kind,r.amount]),[['aisha','retail',9],['echo','supplies',-4]]);
 assert.equal(validateVenueBudgets(book.snapshot(),known),true);
 assert.equal(createVenueBudgets({venues:()=>[venue],saved:book.snapshot(),administrator:'echo'}).get(venue.id).history.length,2);
});
