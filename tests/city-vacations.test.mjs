import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {lifePlan,LIFE_PROFILES,PLACES} from '../simulation.mjs';
import {buildServiceCatalog} from '../services.mjs';
import {createCityVacations} from '../public/city-vacations.js';
import {createCityDaybook,validateCityDaybook} from '../public/city-daybook.js';

test('days off are staggered and no public desk loses the last scheduled colleague',()=>{
 const venues=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES}),residents=characters.map(n=>({...n,profile:LIFE_PROFILES[n.id]}));
 const world=createCityVacations({residents,planAt:lifePlan,venues}),assigned=new Set();
 assert.equal(world.holiday(0),null);
 for(let day=2;day<13;day++){
  const selected=world.schedule(day),id=selected?.id;assert.ok(id,'leave was selected');assigned.add(id);
  const n=residents.find(n=>n.id===id);let cancelled=0;
  for(let t=0;t<1440;t+=15){
   const minute=day*1440+t,base=lifePlan(id,minute),leave=world.route(n,base,minute);
   if(base.kind==='work'&&t>=selected.start&&t<selected.end){
    assert.ok(leave,'work on a vacation day is replaced');assert.equal(leave.kind,'leisure');assert.equal(leave.stage,'vacation');
    const v=venues[base.place];cancelled++;
    if(v?.roster.some(r=>r.npcId===id))assert.ok(v.roster.some(r=>r.npcId!==id&&r.blocks.some(b=>(t-b.start+1440)%1440<b.duration)));
   }
   if(['meal','hygiene','rest'].includes(base.kind)||base.meetingId)assert.equal(leave,null);
  }
  assert.ok(cancelled>0);
 }
 assert.ok(assigned.size>=4);
});

test('citywide timeline records a real toilet stop, sleep, meal and day off without logging intentions as fact',()=>{
 const a={id:'a',toilet:70,walking:false,route:[],plan:{key:'work',place:'atelier',kind:'work',label:'Travaille la fibre'},lastMealKey:''};
 const book=createCityDaybook({residents:[a]});
 const tick=(minute,kind,key,place,extra={})=>{a.plan={key,kind,place,...extra};book.observe({minute});};
 tick(10,'work','work','atelier');
 assert.equal(book.timeline({minute:10}).length,0);
 tick(11,'hygiene','toilets','home');
 a.toilet=8;tick(12,'hygiene','toilets','home');
 tick(13,'meal','meal','home');
 assert.equal(book.timeline({minute:13,category:'meals'}).length,0);
 a.lastMealKey='meal';tick(14,'meal','meal','home');
 tick(15,'rest','sleep','home');
 tick(16,'leisure','leave','home',{stage:'vacation',label:'En congé · prend son temps'});
 assert.deepEqual(book.timeline({minute:16}).map(r=>r.category),['leave','sleep','meals','hygiene']);
 assert.equal(book.timeline({minute:16,category:'hygiene'})[0].detail,'Est allé aux toilettes chez soi');
 assert.ok(validateCityDaybook(book.snapshot(),[a]));
 assert.equal(book.timeline({minute:5000}).length,0);
});
