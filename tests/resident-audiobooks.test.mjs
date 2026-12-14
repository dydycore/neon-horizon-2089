import test from 'node:test';
import assert from 'node:assert/strict';
import {createResidentAudiobooks,validateResidentAudiobooks,AUDIOBOOKS} from '../public/resident-audiobooks.js';
import {lifePlan} from '../simulation.mjs';
const b=lifePlan('tao',1160),n={id:'tao',energy:56,hunger:35,toilet:20};
const sample=(c,actor,seconds,playing=true,witness=true,minute=1160)=>c.advance({residents:[actor],minute,seconds,active:playing,at:()=>witness});

test('three real personal slots are chosen by interest, never a shift or another person’s topic',()=>{
 const controller=createResidentAudiobooks({baseAt:lifePlan});
 for(const [book,id,start] of [['cuisine','tao',1160],['fabrication','kael',1330],['couture','cora',1400]]){
  const base=lifePlan(id,start),actor={...n,id};
  const p=controller.plan(actor,{...base,key:base.key+'|visit'},start);
  assert.equal(p.audiobook,book);assert.equal(p.homeTask,'personal');
  assert.equal(controller.plan({...actor,hunger:80},base,start),null);
  assert.equal(controller.plan(actor,{...base,kind:'work'},start),null);
  assert.equal(controller.plan(actor,{...base,meetingId:'together'},start),null);
 }
 assert.equal(controller.plan({...n,id:'iris'},lifePlan('iris',1210),1210),null);
});

test('a chapter must be heard at the seat, and a later note survives reload without replay',()=>{
 const log=[],c=createResidentAudiobooks({baseAt:lifePlan,onEvent:e=>log.push(e)});
 const actor={...n,plan:c.plan(n,b,1160)};
 for(let i=0;i<120;i++)sample(c,actor,.25,true,false);
 assert.equal(log.length,0);
 for(let i=0;i<90;i++)sample(c,actor,.25);
 sample(c,actor,40); // Hidden or catch-up wall time must never complete an excerpt.
 for(let i=0;i<103;i++)sample(c,actor,.25);
 assert.equal(log.length,0);
 sample(c,actor,.25);
 assert.equal(log.length,1);
 assert.equal(log[0].step,'listen');
 assert.equal(validateResidentAudiobooks(c.snapshot()),true);
 assert.equal(validateResidentAudiobooks({version:1,rows:[{id:'tao',book:'couture',heard:1160,noted:null}]}),false);
 const copy=createResidentAudiobooks({saved:c.snapshot(),baseAt:lifePlan,onEvent:e=>log.push(e)});
 actor.plan=copy.plan(actor,b,1161);
 assert.equal(actor.plan.audiobookStep,'note');assert.equal(actor.plan.homeTask,'project');
 for(let i=0;i<28;i++)sample(copy,actor,.25,true,true,1161);
 assert.equal(log[1].idea,AUDIOBOOKS.cuisine.idea);
 assert.equal(log.length,2);
 assert.equal(copy.plan(actor,b,1162),null);
 for(let i=0;i<28;i++)sample(copy,actor,.25,true,true,1162);
 assert.equal(log.length,2);
 assert.deepEqual(copy.snapshot().rows,[{id:'tao',book:'cuisine',heard:1160,noted:1161}]);
});
