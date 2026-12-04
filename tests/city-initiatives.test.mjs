import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityInitiatives,validateCityInitiatives} from '../public/city-initiatives.js';
const resident=(id,place='fabrique',xp=0)=>({id,name:id,plan:{kind:'work',place,key:id+':work'},xp,hunger:22,energy:70,credits:60,route:[]});
const at=n=>({type:'venue',venueId:n.plan.place,buildingId:'b'});
const run=(world,start,end,locate=at)=>{for(let t=start;t<=end;t++)world.advance({minute:t,locate});};
test('Kaël and Maya try, acknowledge limits, change method, re-test and gain experience after success',()=>{
 const a=resident('kael'),b=resident('maya'),withheld=[],result=[],actions=[];
 const city=createCityInitiatives({residents:[a,b],invest:(n,cost,extra)=>{withheld.push([cost,extra]);n.credits-=cost;return true;},
  onAction:e=>actions.push(e),onResult:e=>{result.push(e);a.xp+=e.experience;}});
 run(city,80,160);
 assert.deepEqual(actions.map(e=>e.stage),['goal','attempt','failed','changed','retry','done']);
 assert.match(actions[2].note,/Un seul essai/);
 assert.match(actions[4].note,/séparément/);
 assert.match(actions[5].note,/diagnostic/);
 assert.equal(result.length,1);assert.equal(a.xp,1);assert.equal(a.credits,56);
 assert.deepEqual(withheld,[[4,{reserve:12,materials:1,food:0}]]);
 assert.equal(city.report('maya')[0].actor,'kael');
 assert.equal(city.report('kael')[0].steps.length,6);
 const save=city.snapshot();
 assert.ok(validateCityInitiatives(save,id=>['kael','maya'].includes(id)));
 assert.deepEqual(createCityInitiatives({residents:[a,b],saved:save}).snapshot(),save);
 const impossible=structuredClone(save);impossible.events[4].minute=impossible.events[3].minute+1;
 assert.equal(validateCityInitiatives(impossible,id=>['kael','maya'].includes(id)),false);
});
test('no ally, no progress; a refused budget can switch to existing tools without inventing stock',()=>{
 const a=resident('kael'),b=resident('maya');let debits=0;
 const city=createCityInitiatives({residents:[a,b],invest:()=>{debits++;return false;}});
 run(city,0,36,n=>n===a?at(a):{...at(b),buildingId:'elsewhere'});
 assert.deepEqual(city.events(),[]);
 run(city,40,75);assert.equal(city.overview()[0].steps.find(r=>r.stage==='failed')?.reason,'resources');
 b.walking=true;run(city,76,130);assert.notEqual(city.overview()[0].stage,'done');
 b.walking=false;run(city,400,403);assert.notEqual(city.overview()[0].stage,'done','a large game-clock jump cannot finish the test');
 run(city,404,470);
 assert.equal(city.overview()[0].done,true);
 assert.equal(debits,1);
});
test('experienced colleagues can select the more reliable protocol from the outset',()=>{
 const a=resident('ada','archives',12),b=resident('sora','archives',10),events=[];
 const city=createCityInitiatives({residents:[a,b],onAction:e=>events.push(e)});
 run(city,0,40);
 assert.deepEqual(events.map(e=>e.stage),['goal','attempt','done']);
 assert.equal(events[1].reason,'prepared');assert.match(events[1].note,/provenance/);
 const tried=city.snapshot();
 assert.ok(validateCityInitiatives(tried,id=>['ada','sora'].includes(id)));
 assert.equal(city.report('sora')[0].done,true);
});
