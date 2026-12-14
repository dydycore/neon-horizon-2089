import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createCityDirector,validateDirectorSave} from '../public/city-director.js';
import {createLifeSimulation,advanceMealHunger,LIFE_PROFILES,PLACES} from '../simulation.mjs';
import {buildServiceCatalog,cityVenueOpenAt} from '../services.mjs';
import {createInteriorRoom,layoutInteriorResidents,stationClear} from '../interiors.mjs';
const time=600,base={key:'0:meal',kind:'meal',place:'epicerie',day:0};
const who=(id,credits,hunger)=>({id,name:id,credits,hunger,x:0,z:0,walking:false,route:[]});
test('two emergency meals keep physical presence and completion separate through a reload',()=>{
 const a=who('iris',0,90),b=who('nami',0,88),people=[a,b],present=new Set();
 const opts={residents:people,venueOpenAt:p=>p==='place',mealFallbackStaff:()=>null,
   mealFallbackPresence:(id,place)=>place==='place'&&present.has(id)};
 const seed=createCityDirector(opts).snapshot();
 for(const n of people)seed.people[n.id].pantry=0;
 let m=createCityDirector({...opts,saved:seed});
 for(const n of people){n.plan=m.route(n,base,600);assert.equal(n.plan.directorTag,'refuge');}
 present.add(a.id);
 assert.ok(m.consumeMeal(a,601));assert.equal(m.consumeMeal(b,601),false);
 a.hunger=advanceMealHunger(a.hunger,50,true,true);
 a.plan=m.route(a,base,602);assert.equal(a.plan.kind,'leisure');
 assert.ok(validateDirectorSave(m.snapshot(),id=>people.some(n=>n.id===id)));
 m=createCityDirector({...opts,saved:JSON.parse(JSON.stringify(m.snapshot()))});
 assert.equal(m.route(a,base,603).kind,'leisure');
 assert.equal(m.consumeMeal(b,603),false);
 present.delete(a.id);present.add(b.id);
 assert.ok(m.consumeMeal(b,604));
 assert.deepEqual(people.map(n=>n.credits),[0,0]);
 b.hunger=advanceMealHunger(b.hunger,50,true,true);
 assert.equal(m.route(b,base,605).kind,'leisure');
 assert.equal(m.route(a,base,605).kind,'leisure');
 assert.equal(m.route(a,{...base,key:"0:jardin",kind:"work",place:"jardin"},670).place,"jardin");
 assert.equal(m.journal().filter(e=>e.action==="refuge").length,2);
});
