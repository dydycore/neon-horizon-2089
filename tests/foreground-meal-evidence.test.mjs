import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {characters} from '../characters.mjs';
import {createLifeSimulation} from '../simulation.mjs';
import {createCityDirector} from '../public/city-director.js';
import {createCityNutrition} from '../public/city-nutrition.js';
import {createCityDaybook} from '../public/city-daybook.js';
import {advanceSessionGame,REAL_GAME_MINUTES_PER_SECOND,SESSION_GAP_LIMIT_SECONDS} from '../public/real-game-clock.js';
const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const span=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const nutritionWiring=span(' if(started&&(t-lastNutritionFrame>', 'phase+=dt*moving');
const bookWiring=span(' if(started&&(t-lastDaybookFrame>', ' const meshMs=');
const clockWiring=span('if(fastClock){const before=life.minute;', 'const movementProof=').replace(/}\s*$/,'');
function fixture(close=false){
 const life=createLifeSimulation(characters.filter(n=>n.id==='iris'),null,0,{startMinute:640.99,openAvenue:true,offlineCatchUp:false,minutesPerSecond:REAL_GAME_MINUTES_PER_SECOND});
 const iris=life.get('iris');
 const director=createCityDirector({residents:[iris],mealFallbackPresence:()=>!close});
 const route=(n,_base,m)=>({key:m>=641&&close?'late-work':'iris:test-meal',kind:m>=641&&close?'work':'meal',
   place:m>=641&&close?'atelier':'home',day:0});
 life.installDirector({...director,route});
 Object.assign(iris,{...iris.destination,route:[],walking:false});
 const daybook=createCityDaybook({residents:[iris]}),nutrition=createCityNutrition({residents:[iris]});
 const worldSession={owned:true},document={hidden:false};
 let suspended;
 const run=runInNewContext(`(rawElapsed,t,elapsed)=>{${clockWiring}
 ${nutritionWiring}
 ${bookWiring}
 }`,{life,worldSession,document,daybook,nutrition,advanceSessionGame,SESSION_GAP_LIMIT_SECONDS,
 fastClock:false,started:true,lastNutritionFrame:-Infinity,lastDaybookFrame:-Infinity,supplyElapsed:0,
 player:{x:0,z:0},originX:0,originZ:0,keys:{},explore:{seated:false},locateNeighbour:()=>null,
 residentPresence:()=>({kind:'room',loc:{type:'apartment',residentId:iris.id}}),
 observerMobility:{sample:(_t,_m,_n,_p,opt)=>{suspended=opt.suspended;}},npcs:[iris]});
 run(0,1,0);
 return {life,iris,daybook,nutrition,director,run,suspended:()=>suspended};
}
test('normal foreground stall retains a real pantry handoff and does not imply movement or extra intake',()=>{
 const f=fixture();
 f.run(1.5,2.5,1);
 assert.equal(f.director.journal().filter(e=>e.action==='home_meal').length,1);
 assert.equal(f.daybook.timeline({minute:f.life.minute,category:'meals'}).filter(e=>e.kind==='meal').length,1);
 assert.equal(f.nutrition.snapshot().npcs.iris.refs.length,1);
 assert.equal(f.nutrition.snapshot().npcs.iris.minutes,0);
 assert.equal(f.suspended(),true);
 f.run(.6,3.1,.6);
 assert.equal(f.nutrition.snapshot().npcs.iris.refs.length,1);
 assert.equal(f.daybook.timeline({minute:f.life.minute,category:'meals'}).length,1);
});
test('a real closed meal window survives a short stall, while suspension never closes it',()=>{
 const f=fixture(true);f.run(1.5,2.5,1);
 assert.equal(f.iris.plan.kind,'work');
 assert.equal(f.daybook.timeline({minute:f.life.minute,category:'meals'})[0]?.kind,'meal_unconfirmed');
 assert.equal(f.nutrition.snapshot().npcs.iris.refs.length,0);
 const paused=fixture(true);paused.run(5.1,6.1,0);
 assert.equal(paused.iris.plan.kind,'meal');
 assert.deepEqual(paused.daybook.timeline({minute:paused.life.minute,category:'meals'}),[]);
});
