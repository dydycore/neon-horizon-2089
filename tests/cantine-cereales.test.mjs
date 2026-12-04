import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityInventions,validateCityInventions} from '../public/city-inventions.js';
import {createVenueBudgets} from '../public/venue-budgets.js';
const iris={id:'iris',credits:0,route:[],plan:{place:'jardin',kind:'work'}};
const id='cereales-serre',known=n=>n==='iris'||n==='nami';
const venue={type:'venue',venueId:'jardin'};
const request={minute:600,locate:()=>venue};

test('a paid crop only matures while present, is harvested once and its finite identified units survive save/reload',()=>{
 const budget=createVenueBudgets({venues:()=>[{id:'jardin',kind:'public',operatorId:'nami'}]});
 const start=budget.get('jardin').balance;
 const opts={residents:[iris],wantStaples:()=>true,investStaples:(_,cost,minute)=>budget.spend({place:'jardin',manager:'nami',kind:'supplies',amount:cost,minute})};
 let farm=createCityInventions(opts);
 assert.equal(farm.propose('iris',id,{...request,locate:()=>null}),false);
 assert.equal(farm.propose('iris',id,request),true);
 assert.equal(iris.credits,0);
 assert.equal(budget.get('jardin').balance,start-5);
 assert.equal(farm.overview().stock[id],0);
 assert.equal(farm.takeProduce(id,16),false);
 assert.equal(farm.propose('iris',id,{...request,minute:601}),false);
 farm.advance({minute:2039,locate:()=>venue});
 assert.equal(farm.overview().stock[id],0);
 const save=JSON.parse(JSON.stringify(farm.snapshot()));
 assert.ok(validateCityInventions(save,known));
 farm=createCityInventions({...opts,saved:save});
 farm.advance({minute:2050,locate:()=>null});
 farm.advance({minute:2062,locate:()=>venue,paused:true});
 assert.equal(farm.overview().stock[id],0);
 farm.advance({minute:2063,locate:()=>venue});
 const lot=farm.objectsAt('jardin').filter(o=>o.recipe===id);
 assert.equal(lot.length,16);
 assert.equal(new Set(lot.map(x=>x.id)).size,16);
 assert.equal(lot[0].id,id+':600:0');
 assert.equal(farm.takeProduce(id,16),true);
 assert.equal(farm.takeProduce(id,1),false);
 assert.equal(createCityInventions({...opts,saved:farm.snapshot()}).overview().stock[id],0);
 assert.equal(budget.get('jardin').balance,start-5);
});

test('an absent budget or off-duty grower cannot invent a harvest',()=>{
 const opts={residents:[iris],wantStaples:()=>true,investStaples:()=>false};
 assert.equal(createCityInventions(opts).propose('iris',id,request),false);
 iris.plan.kind='leisure';
 assert.equal(createCityInventions({...opts,investStaples:()=>true}).propose('iris',id,request),false);
 iris.plan.kind='work';
});

test('a depleted third cereal crop does not block the next paid crop or create stock at planting',()=>{
 const saved={version:1,dreams:[],uses:{[id]:48},projects:[0,1800,3600].map(minute=>({recipe:id,actor:'iris',minute,finishedAt:minute+1440}))};
 let charges=0,permitted=false;
 const budget=createVenueBudgets({venues:()=>[{id:'jardin',kind:'public',operatorId:'nami'}]});
 const initial=budget.get('jardin').balance;
 const opts={residents:[iris],saved,wantStaples:()=>true,investStaples:(_,cost,minute)=>{
  if(!permitted)return false;const paid=budget.spend({place:'jardin',manager:'nami',kind:'supplies',amount:cost,minute});if(paid)charges++;return paid;
 }};
 let farm=createCityInventions(opts);
 assert.ok(validateCityInventions(saved,known));assert.equal(farm.overview().stock[id],0);
 farm.advance({minute:5400,locate:()=>venue});
 assert.equal(charges,0);assert.deepEqual(farm.snapshot(),saved);
 permitted=true;
 farm.advance({minute:5412,locate:()=>venue});
 const planted=farm.snapshot();
 assert.equal(charges,1);assert.equal(budget.get('jardin').balance,initial-5);
 assert.deepEqual(planted.projects.map(p=>p.minute),[1800,3600,5412]);
 assert.equal(planted.uses[id],32);
 assert.equal(farm.overview().stock[id],0);assert.equal(farm.stapleOffer(5412),null);
 assert.ok(validateCityInventions(planted,known));
 farm=createCityInventions({...opts,saved:planted});
 farm.advance({minute:6852,locate:()=>null});
 assert.equal(farm.overview().stock[id],0);
 farm.advance({minute:6864,locate:()=>venue});
 assert.equal(farm.overview().stock[id],16);
 const harvest=farm.stapleOffer(6864);
 assert.equal(harvest.id,id+':5412:0');
 assert.ok(farm.reserveStapleLot(harvest.id,6864,()=>true));
 assert.equal(farm.reserveStapleLot(harvest.id,6864,()=>true),false);
 assert.equal(charges,1);
});

test('no rotation can discard a live fruit, while fruit accounting remains finite',()=>{
 const recipe='banane',grower={...iris,credits:80};
 const projects=[0,3200,6400].map(minute=>({recipe,actor:'iris',minute,finishedAt:minute+2880}));
 const make=uses=>createCityInventions({residents:[grower],saved:{version:1,dreams:[],projects,uses:{[recipe]:uses}},invest:()=>true});
 const blocked=make(2);
 assert.equal(blocked.propose('iris',recipe,{minute:9800,locate:()=>venue}),false);
 assert.equal(blocked.overview().stock[recipe],7);
 const rotating=make(3),remaining=rotating.objectsAt('jardin');
 assert.ok(rotating.propose('iris',recipe,{minute:9800,locate:()=>venue}));
 assert.deepEqual(rotating.objectsAt('jardin'),remaining);
 assert.equal(rotating.snapshot().uses?.[recipe],undefined);
 assert.ok(validateCityInventions(rotating.snapshot(),known));
});
