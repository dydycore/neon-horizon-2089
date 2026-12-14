import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {characters} from '../characters.mjs';
import {homeTaskPerspective,canReflectThroughChore,domesticMoodFor} from '../simulation.mjs';
import {createResidentBeliefs} from '../public/resident-beliefs.js';

const base={scores:{joie:20,tristesse:7,peur:8,colère:5,dégoût:3},dominant:'joie'};
const home=(id,homeTask='clean')=>({id,energy:70,hunger:22,toilet:20,plan:{kind:'leisure',place:'home',homeTask,key:'h0:quiet:0'},homeRoutine:{key:'h0:quiet',step:0,seconds:4}});
test('all fifty residents have authored preferences for cleaning and tidying, with distinct preferences by task',()=>{
 assert.equal(characters.length,50);
 for(const {id} of characters)for(const task of ['clean','tidy'])
  assert.ok(['calme','utile','neutre','corvee'].includes(homeTaskPerspective(id,task)?.kind),id+':'+task);
 assert.equal(homeTaskPerspective('yuna','clean').kind,'calme');
 assert.equal(homeTaskPerspective('nova','clean').kind,'corvee');
 assert.equal(homeTaskPerspective('pavel','clean').kind,'neutre');
 assert.equal(homeTaskPerspective('sora','clean').kind,'neutre');
 assert.equal(homeTaskPerspective('sora','tidy').kind,'calme');
 assert.equal(homeTaskPerspective('inconnu','clean'),null);
});
test('ordinary cleaning can be calming reflection, neutral, or irritating, with no credit before presence and effort',()=>{
 const src=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const extract=src.slice(src.indexOf('let lastReflectionMinute='),src.indexOf('\npersonalInitiatives=createResidentInitiatives('));
 const actors=['yuna','nova','pavel'].map(id=>home(id));
 const clock={minute:800,paused:false},beliefs=createResidentBeliefs({residents:actors});
 const yuna=actors[0];yuna.homeRoutine.seconds=0;
 let atHome=false;
 const run=new Function('life','document','worldSession','residentBeliefs','npcs','residentPresence','playerShop','residentObjectWish','personalInitiatives','cityDirector','saveLife','canReflectThroughChore',extract+';return observeResidentReflections;')(
  clock,{hidden:false},{owned:true},beliefs,actors,()=>({ownHome:atHome}),{},()=>null,{report:()=>({goal:'Un projet'})},{},()=>{},canReflectThroughChore);
 run();atHome=true;clock.minute++;run();assert.ok(actors.every(n=>beliefs.privateView(n.id)===null));
 yuna.homeRoutine.seconds=4;clock.minute++;run();
 assert.equal(beliefs.privateView('yuna').minute,802);
 assert.equal(beliefs.privateView('nova'),null);
 assert.equal(beliefs.privateView('pavel'),null);
 assert.equal(canReflectThroughChore({...yuna,busy:true}),false);
 assert.equal(canReflectThroughChore({...yuna,walking:true}),false);
 assert.equal(canReflectThroughChore({...yuna,route:[{x:2,z:3}]}),false);
 assert.equal(canReflectThroughChore({...yuna,plan:{...yuna.plan,key:'wrong'}}),false);
});
test('only completed tasks change emotion, and the same saved receipt decays without stacking on reload',()=>{
 const taste={yuna:[22,2],nova:[18,10],pavel:[20,5],tao:[24,5]};
 for(const [id,values] of Object.entries(taste)){
  const n=home(id);
  assert.deepEqual(domesticMoodFor(n,806,base),base);
  n.homeRoutine.last={id:'home:h0:quiet:0',task:'clean',minute:806};
  assert.deepEqual(domesticMoodFor(n,805,base),base);
  const seen=domesticMoodFor(n,806,base);
  assert.deepEqual([seen.scores.joie,seen.scores.colère],values);
  const reload=JSON.parse(JSON.stringify(n));
  assert.deepEqual(domesticMoodFor(reload,806,base),seen);
  assert.deepEqual(domesticMoodFor(reload,881,base),base);
 }
});
