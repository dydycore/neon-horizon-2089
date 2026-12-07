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

test('a coworker on the roster cannot cover leave while their actual schedule sends them elsewhere',()=>{
 const residents=[{id:'ada'},{id:'remy'}];
 const windows=[{start:600,duration:120}];
 const venues={bibliotheque:{roster:residents.map(({id})=>({npcId:id,blocks:windows}))},
  archives:{roster:[{npcId:'remy',blocks:windows}]}};
 let elsewhere=true,shortBreak=false;
 const planAt=(id,minute)=>{
  const at=minute%1440;
  return at>=600&&at<720&&!(id==='remy'&&shortBreak&&at===660)?
   {kind:'work',key:id+'-shift',place:id==='remy'&&elsewhere?'archives':'bibliotheque'}:
   {kind:'leisure',key:id+'-rest',place:'home'};
 };
 const leave=createCityVacations({residents,planAt,venues,careers:id=>id==='remy'?{phase:'active'}:null});
 assert.equal(leave.schedule(2),null);
 elsewhere=false;shortBreak=true;leave.invalidate();
 assert.equal(leave.schedule(2),null,'the only fully covered stretches are shorter than the leave minimum');
 shortBreak=false;leave.invalidate();
 assert.deepEqual(leave.schedule(2),{id:'ada',start:0,end:1440,full:true});
});

test('a signed reassignment can supply the actual relief shift, not merely nominal roster hours',()=>{
 const residents=[{id:'ada'},{id:'remy'}],blocks=[{start:600,duration:120}];
 const venues={bibliotheque:{roster:residents.map(({id})=>({npcId:id,blocks}))}};
 const planAt=(id,minute)=>id==='ada'&&minute%1440>=600&&minute%1440<720?
  {kind:'work',key:'shift',place:'bibliotheque'}:{kind:'leisure',key:'home',place:'home'};
 const leave=createCityVacations({residents,venues,planAt,reliefPlanAt:(id,minute)=>
  id==='remy'&&minute%1440>=600&&minute%1440<720?{kind:'work',place:'bibliotheque'}:planAt(id,minute)});
 assert.equal(leave.schedule(2)?.id,'ada');
});
