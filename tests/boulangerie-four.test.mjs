import test from 'node:test';
import assert from 'node:assert/strict';
import {createBakeryOven,validateBakeryOven,canResumeBakeryOven,validateGardenFlourLink} from '../public/bakery-oven.js';

test('une seule pâte utilise une farine et une eau, puis les pains sortent au vrai four après reprise',()=>{
 let water=1, shelf=9, receipts=0;
 let oven=createBakeryOven();
 const opts={actor:'leon',shelf:()=>shelf,drawWater:commit=>{if(!water||!commit())return false;water--;return true;},
  shelve:count=>{shelf+=count;receipts++;return true;}};
 const step=(minute,at=true)=>oven.advance({minute,at,...opts});
 assert.equal(step(100,false),false);
 assert.equal(step(101,false),false);
 assert.equal(oven.view().flour,2);
 assert.equal(step(102),true);
 assert.equal(water,0);assert.equal(oven.view().flour,1);assert.equal(shelf,9);
 for(let m=103;m<=107;m++)step(m);
 const saved=oven.snapshot();assert.equal(saved.batch.left,7);
 oven=createBakeryOven({saved});
 step(501);step(502,false);assert.equal(oven.view().batch.left,7);assert.equal(shelf,9);
 for(let m=503;m<=509;m++)step(m);
 assert.equal(shelf,12);assert.equal(receipts,1);assert.equal(oven.view().flour,1);
 assert.equal(oven.snapshot().baked,1);
 assert.equal(canResumeBakeryOven(oven.snapshot(),saved),true);
 assert.equal(canResumeBakeryOven({...saved,flour:2},saved),false);
 assert.equal(canResumeBakeryOven({...saved,batch:{...saved.batch,left:9}},saved),false);
 assert.ok(validateBakeryOven(oven.snapshot()));
});

test('pas de cuisson sans eau, et le pain attend si la tablette s’est remplie',()=>{
 let water=false,shelf=9, calls=0;
 let oven=createBakeryOven();
 const step=(m,actor='leon',live=true)=>oven.advance({minute:m,actor,at:live,shelf:()=>shelf,
  drawWater:commit=>water&&commit(),
  shelve:n=>{calls++;if(shelf+n>16)return false;shelf+=n;return true;}});
 step(100);step(101);assert.equal(oven.view().flour,2);assert.equal(shelf,9);
 water=true;step(102,'nova');assert.equal(oven.view().flour,2);
 step(103);shelf=16;
 for(let m=104;m<=115;m++)step(m);
 assert.equal(calls,1);assert.equal(shelf,16);assert.equal(oven.view().batch.left,0);
 shelf=12;oven=createBakeryOven({saved:oven.snapshot()});step(116);step(117);
 assert.equal(shelf,15);assert.equal(calls,2);
 assert.equal(validateBakeryOven({version:1,flour:2,baked:1,batch:null}),false);
});

test('a finite paid sack reaches the oven only through physical custody and staffed receipt, including after reload',()=>{
 const e=[];let payments=0;
 const make=saved=>createBakeryOven({saved,onEvent:v=>e.push(v)});
 let oven=make({version:1,flour:0,baked:2,batch:null});
 const f=(minute,o)=>oven.advanceFreight({minute,active:true,pay:(cost)=>{assert.equal(cost,4);payments++;return true;},...o});
 assert.equal(f(101,{canOrder:true}),false);
 assert.equal(f(102,{canOrder:true,pay:()=>false}),false);
 assert.equal(f(103,{canOrder:true}),true);
 assert.equal(f(104,{courier:'miko',atBakery:true,receiver:'leon'}),false);
 assert.equal(f(105,{courier:'other',atDepot:true}),false);
 assert.equal(f(106,{courier:'miko',atDepot:true}),true);
 const carried=oven.snapshot();
 assert.equal(carried.flour,0);
 assert.deepEqual(carried.freight,{orderedAt:103,carriedAt:106,receivedAt:null});
 oven=make(carried);
 assert.equal(f(108,{courier:'miko',atBakery:true,receiver:'leon'}),false);
 assert.equal(f(109,{courier:'miko',atBakery:true,receiver:'other'}),false);
 assert.equal(f(110,{courier:'miko',atBakery:false,receiver:'leon'}),false);
 assert.equal(f(111,{courier:'miko',atBakery:true,receiver:'leon'}),true);
 assert.equal(f(112,{courier:'miko',atBakery:true,receiver:'leon'}),false);
 assert.equal(payments,1);
 assert.equal(oven.snapshot().flour,2);
 assert.ok(canResumeBakeryOven(oven.snapshot(),carried));
 assert.ok(!canResumeBakeryOven(carried,oven.snapshot()));
 assert.ok(!validateBakeryOven({...oven.snapshot(),flour:3}));
 assert.deepEqual(e.map(x=>x.kind),['ordered','collected','received']);
});

test('a separate Garden request transfers stock and credits once, at physical pickup, then survives reload before receipt',()=>{
 const depot={orderedAt:1900,carriedAt:1950,receivedAt:2000},lot='farine-jardin:2100:0';
 const e=[];let pantry=16,gardenCash=30,bakeryCash=40,charge=0;
 let oven=createBakeryOven({saved:{version:2,flour:1,baked:3,batch:null,freight:depot},onEvent:x=>e.push(x)});
 const step=(minute,opts)=>oven.advanceGarden({minute,availableLot:lot,courier:'nami',load:(id,n,cost)=>{
  assert.equal(id,lot);assert.equal(n,2);assert.equal(cost,3);pantry-=n;gardenCash+=cost;bakeryCash-=cost;charge++;return true;
 },...opts});
 assert.equal(step(2120,{canOrder:true}),false);
 assert.equal(step(2121,{canOrder:true}),true);
 assert.equal(oven.snapshot().version,3);
 assert.deepEqual([pantry,gardenCash,bakeryCash,oven.snapshot().flour],[16,30,40,1]);
 assert.equal(step(2122,{atGarden:true,courier:'miko'}),false);
 assert.equal(step(2123,{atGarden:true,load:()=>false}),false);
 assert.equal(step(2124,{atGarden:true}),true);
 assert.deepEqual([pantry,gardenCash,bakeryCash,oven.snapshot().flour],[14,33,37,1]);
 const carrying=oven.snapshot();
 assert.ok(validateBakeryOven(carrying));
 const source={projects:[{recipe:'farine-jardin',minute:2100,finishedAt:2112}],uses:{'farine-jardin':2}};
 assert.ok(validateGardenFlourLink(carrying,source));
 assert.ok(!validateGardenFlourLink(carrying,{...source,uses:{}}));
 assert.ok(!validateGardenFlourLink(carrying,{...source,projects:[]}));

 oven=createBakeryOven({saved:carrying,onEvent:x=>e.push(x)});
 assert.equal(step(2125,{atBakery:true,receiver:'leon'}),false);
 assert.equal(step(2126,{atBakery:true,receiver:'oscar'}),false);
 assert.equal(step(2127,{atBakery:true,receiver:'leon'}),true);
 assert.equal(step(2128,{atBakery:true,receiver:'leon'}),false);
 assert.equal(charge,1);
 assert.equal(oven.snapshot().flour,3);
 assert.deepEqual(oven.snapshot().freight,depot);
 assert.ok(canResumeBakeryOven(oven.snapshot(),carrying));
 assert.ok(!canResumeBakeryOven(carrying,oven.snapshot()));
 assert.deepEqual(e.map(x=>x.kind),['garden-ordered','garden-collected','garden-received']);
});

test('the older depot measure is used before local flour; the local lot stays attached to dough through a reload',()=>{
 const archive={version:3,flour:3,baked:3,batch:null,
  freight:{orderedAt:15,carriedAt:20,receivedAt:30},
  garden:{orderedAt:80,carriedAt:90,receivedAt:100,lot:'farine-jardin:60:0'}};
 const ledger=[]; let oven=createBakeryOven({saved:archive,onEvent:e=>ledger.push(e)}),shelf=9,water=2;
 const step=m=>oven.advance({minute:m,actor:'leon',at:true,shelf:()=>shelf,
  drawWater:commit=>{if(!water||!commit())return false;water--;return true;},shelve:n=>{shelf+=n;return true;}});
 for(let m=101;m<=114;m++)step(m);
 assert.equal(shelf,12);assert.equal(oven.view().flour,2);
 assert.deepEqual(ledger.map(e=>e.source),['depot-gare','depot-gare']);
 for(let m=115;m<=119;m++)step(m);
 assert.equal(water,1);
 shelf=9;step(120);for(let m=121;m<=124;m++)step(m);
 const dough=oven.snapshot();
 assert.equal(dough.batch.source,archive.garden.lot);
 const {source,...historical}=dough.batch;
 assert.ok(validateBakeryOven({...dough,batch:historical}));
 assert.ok(!validateBakeryOven({...dough,batch:{...dough.batch,source:'depot-gare'}}));
 assert.ok(!canResumeBakeryOven({...dough,batch:historical},dough));
 oven=createBakeryOven({saved:dough,onEvent:e=>ledger.push(e)});
 step(125);for(let m=126;m<=134;m++)step(m);
 assert.deepEqual(ledger.map(e=>e.source),['depot-gare','depot-gare',archive.garden.lot,archive.garden.lot]);
 assert.equal(oven.view().flour,1);assert.equal(shelf,12);assert.equal(water,0);
});

test('an imported legacy dough can finish but is not assigned an invented origin',()=>{
 const saved={version:1,flour:1,baked:0,batch:{actor:'leon',at:10,left:1}};
 const events=[];const oven=createBakeryOven({saved,onEvent:e=>events.push(e)});
 oven.advance({minute:25,actor:'leon',at:true,shelve:()=>true});
 oven.advance({minute:26,actor:'leon',at:true,shelve:()=>true});
 assert.equal(events[0]?.kind,'baked');
 assert.ok(!Object.hasOwn(events[0],'source'));
 assert.equal(oven.view().baked,1);
});
