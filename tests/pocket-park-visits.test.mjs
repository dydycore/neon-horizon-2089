import test from 'node:test';
import assert from 'node:assert/strict';
import { LIFE_PROFILES, lifePlan, pocketParkStop, makeRoute } from '../simulation.mjs';
import { createCityDirector } from '../public/city-director.js';

test('walkers can reach both inner parks and return by their public passages',()=>{
  const results=new Set();
  for(let i=0;i<50;i++){
    const {id,point}=pocketParkStop(i,0);
    results.add(id);
    assert.ok(Math.abs(point.x)>17&&Math.abs(point.x)<22);
    assert.ok(Math.abs(point.z+32)<1);
    const street={x:2,z:-24};
    const inRoute=makeRoute(street,point,i,true), outRoute=makeRoute(point,street,i,true);
    assert.deepEqual(inRoute.at(-1),point);
    assert.deepEqual(outRoute.at(-1),street);
    assert.ok(inRoute.some(v=>Math.abs(v.z+32)<.1&&Math.sign(v.x)===Math.sign(point.x)));
    assert.ok(outRoute.some(v=>Math.abs(v.z+32)<.1&&Math.sign(v.x)===Math.sign(point.x)));
  }
  assert.deepEqual([...results].sort(),['east-resonance','west-mist']);
});

test('park detours preserve authored meetings, work, meals and night routines',()=>{
  let visits=0;
  for(const id of Object.keys(LIFE_PROFILES)){
    for(let minute=0;minute<1440;minute+=5){
      const baseline=lifePlan(id,minute,{parkPlans:true});
      const plan=lifePlan(id,minute,{parkPlans:true,pocketVisits:true});
      if(!plan.pocketPark){assert.deepEqual(plan,baseline);continue;}
      visits++;
      assert.ok(minute>=600&&minute<1260);
      assert.ok(['leisure','social'].includes(baseline.kind));
      assert.ok(!baseline.meetingId&&!baseline.stage.startsWith('street-'));
      assert.equal(plan.day,baseline.day);
      assert.ok(plan.parkPause&&plan.outdoor);
    }
  }
  assert.ok(visits>0);
});

test('a closed venue can send a visitor to a park, but not meal or work traffic',()=>{
  const residents=Object.keys(LIFE_PROFILES).map((id,index)=>({id,credits:40,profile:{index}}));
  const closed=createCityDirector({residents,venueOpenAt:()=>false,publicParkStop:pocketParkStop});
  const open=createCityDirector({residents,venueOpenAt:()=>true,publicParkStop:pocketParkStop});
  const base={key:'0:leisure',stage:'leisure',place:'vetements',kind:'leisure',day:0,label:'Va au magasin'};
  const meal={...base,kind:'meal',stage:'meal',key:'0:meal'};
  const work={...base,kind:'work',stage:'work-a',key:'0:work-a'};
  const settled=[];
  for(const n of residents){
    const p=closed.route(n,base,1100),later=closed.route(n,base,1275);
    assert.ok(!open.route(n,base,1100).pocketPark);
    assert.ok(!closed.route(n,meal,1100).pocketPark);
    assert.ok(!closed.route(n,work,1100).pocketPark);
    assert.ok(!later.pocketPark);
    if(p.pocketPark){settled.push(p.pocketPark);assert.notEqual(p.key,later.key);}
  }
  assert.deepEqual([...new Set(settled)].sort(),['east-resonance','west-mist']);
});

test('save round-trip preserves people in both parks, but rejects sideways coordinates off the garden path',async()=>{
  const {prepareSaveExport,parseSaveImport}=await import('../public/save-transfer.js');
  const save={version:1,minute:1100,residents:[
    {id:'hana',...pocketParkStop(0,0).point},
    {id:'yuna',...pocketParkStop(3,0).point}
  ]};
  assert.deepEqual(parseSaveImport(prepareSaveExport(save).text).save,save);
  assert.throws(()=>prepareSaveExport({...save,residents:[{...save.residents[0],z:20}]}),/residents\[0\].x/);
});

test('at 18 h Freya can leave the busy garden without a five-minute street queue',async()=>{
  const {auditDailyResidentFlow}=await import('../scripts/audit-daily-resident-flow.mjs');
  const {REAL_GAME_MINUTES_PER_SECOND}=await import('../public/real-game-clock.js');
  const passing=[];
  const p=auditDailyResidentFlow({start:1065,end:1086,resumeAt:Infinity,rate:REAL_GAME_MINUTES_PER_SECOND,
    verifiedPosts:true,lifeBalance:true,includeAuthoredWork:true,hydration:true,
    minuteObserver:(minute,life)=>{
      if(minute>=1080&&minute<=1082){
        const freya=life.get('freya');
        passing.push({minute,x:freya.x,destination:freya.plan.streetPoint,blockerStillInGarden:life.get('yuna').plan.pocketPark==='east-resonance'});
      }
    }});
  assert.equal(p.residents.length,50);
  assert.ok(passing.every(f=>f.blockerStillInGarden&&f.destination.x===5.24&&f.destination.z===23.475));
  assert.ok(passing.at(-1).x<10,JSON.stringify({passing,episodes:p.episodes.filter(e=>e.id==='freya')}));
  assert.ok(!p.episodes.some(e=>e.id==='freya'&&e.kind==='blocked-traffic'&&e.seconds>60));
});
