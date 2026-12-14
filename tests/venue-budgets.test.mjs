import test from 'node:test';
import assert from 'node:assert/strict';
import {createVenueBudgets,validateVenueBudgets} from '../public/venue-budgets.js';
const locations=[
 {id:'cantine',name:'Cantine',kind:'cooperative',operatorId:'alba',staff:[{npcId:'alba'},{npcId:'tao'},{npcId:'iris'}]},
 {id:'vetements',name:'Vestiaire',kind:'commerce',operatorId:'zara',staff:[{npcId:'zara'},{npcId:'cora'}]},
 {id:'hopital',name:'Hôpital',kind:'public',operatorId:'lila',staff:[{npcId:'lila'}]},
];
test('different opening budgets belong to places and only their actual managers can authorize expenditure',()=>{
 const book=createVenueBudgets({venues:()=>locations});
 const cantine=book.get('cantine'),shop=book.get('vetements');
 assert.notEqual(cantine.opening,shop.opening);
 assert.ok(cantine.opening>=cantine.reserve+cantine.plan.supplies+cantine.plan.payroll+cantine.plan.maintenance);
 assert.ok(book.get('hopital').opening>0);
 assert.equal(book.spend({place:'vetements',manager:'alba',amount:4,kind:'supplies',minute:600}),false);
 assert.equal(book.spend({place:'vetements',manager:'zara',amount:4,kind:'supplies',minute:600}),true);
 assert.equal(book.get('vetements').balance,shop.balance-4);
 assert.equal(book.get('cantine').balance,cantine.balance);
 const saved=book.snapshot();assert.ok(validateVenueBudgets(saved));
 assert.deepEqual(createVenueBudgets({venues:()=>locations,saved}).get('vetements'),book.get('vetements'));
});
test('God can correct an opening grant once, based on recorded shortage only',()=>{
 const book=createVenueBudgets({venues:()=>locations});
 const base=book.get('vetements');
 assert.equal(book.reviewOpening('vetements',600).ok,false);
 assert.ok(book.spend({place:'vetements',manager:'zara',amount:base.balance-base.reserve-1,kind:'supplies',minute:600}));
 assert.equal(book.spend({place:'vetements',manager:'zara',amount:8,kind:'supplies',minute:601}),false);
 const r=book.reviewOpening('vetements',602);
 assert.equal(r.ok,true);assert.equal(r.amount,7);
 assert.equal(book.reviewOpening('vetements',603).ok,false);
 const saved=book.snapshot();assert.ok(validateVenueBudgets(saved));
 assert.equal(createVenueBudgets({venues:()=>locations,saved}).reviewOpening('vetements',604).ok,false);
});

test('purchases and staff pay affect only the matching workplace account; sales replenish it',async()=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const zara={id:'zara',name:'Zara',x:1,z:2,credits:44,route:[],xp:1,plan:{kind:'work',place:'vetements',key:'shop',label:'Tient le comptoir'}};
 const cora={id:'cora',name:'Cora',x:2,z:2,credits:20,route:[],xp:1,plan:{kind:'work',place:'vetements',key:'shop',label:'Vend les tenues'}};
 const director=createCityDirector({residents:[zara,cora],venueOpenAt:()=>true,
  resolveVenue:i=>i==='vetements'?{name:'Vestiaire',ownerId:'zara',operatorId:'zara',employees:['cora']}:null});
 const book=createVenueBudgets({venues:()=>locations});
 director.installVenueBudgets(book);
 const before=book.get('vetements').balance,food=book.get('cantine').balance,stock=director.capacityStatus().materials;
 assert.equal(director.buyTailorSupplies(zara,6,2,600),true);
 assert.equal(director.capacityStatus().materials,stock-2);
 assert.equal(zara.credits,44);
 assert.equal(director.wage(cora,601),true);
 assert.equal(director.wage(cora,601),false);
 assert.equal(cora.credits,24);
 assert.equal(director.settleRetailSale({venue:'vetements',clerk:'cora',minute:603,quantity:1,total:12,name:'foulard'}),true);
 assert.equal(director.settleTailorSale('zara',604,10,'veste'),true);
 assert.equal(book.get('vetements').balance,before-6-4+12+10);
 assert.equal(book.get('cantine').balance,food);
 assert.equal(zara.credits,44);
 assert.ok(validateVenueBudgets(book.snapshot()));
});
test('professional supply bills are atomic and neither resident pays personally',()=>{
 const book=createVenueBudgets({venues:()=>locations});
 const b=book.get('cantine'),s=book.get('vetements');
 const t={from:'cantine',to:'vetements',manager:'alba',clerk:'cora',amount:9,minute:610};
 assert.equal(book.transfer({...t,clerk:'lila'}),false);
 assert.equal(book.get('cantine').balance,b.balance);
 assert.equal(book.transfer(t),true);
 assert.equal(book.get('cantine').balance,b.balance-9);
 assert.equal(book.get('vetements').balance,s.balance+9);
});

test('the 34 permanent budgets have linked computers with clear approaches, including both gardens',async()=>{
 const {characters}=await import('../characters.mjs');
 const {PLACES}=await import('../simulation.mjs');
 const {RELATIONSHIP_VENUES}=await import('../relationships.mjs');
 const {buildInteriorCatalog,createInteriorRoom}=await import('../interiors.mjs');
 const {VENUE_OPERATORS}=await import('../public/city-ownership.js');
 const {createStreetSpaces}=await import('../public/street-spaces.js');
 const buildings=[{x:0,z:-112,w:18,d:14,h:42}];
 for(const x of [-18,18])for(let z=22;z>=-104;z-=18)buildings.push({x,z,w:15,d:13,h:32});
 const places={...PLACES,...Object.fromEntries(RELATIONSHIP_VENUES.map(v=>[v.id,{name:v.label,...v.position}]))};
 const layout=buildInteriorCatalog(buildings,characters,places,{streetFrontages:true,avenueHousing:true});
 const street=createStreetSpaces({management:true});
 for(const id of Object.keys(VENUE_OPERATORS)){
  const b=layout.buildings.find(b=>b.id===layout.venueBuilding[id]);
  if(!b){
   const p=street.hotspots.find(p=>p.venueId===id&&p.kind==='management-terminal');
   assert.ok(p&&street.isPositionSafe(p.x,p.z),id);
   continue;
  }
  const room=createInteriorRoom(b,{type:'venue',venueId:id},characters,{managementTerminal:true});
  const t=room.hotspots.find(p=>p.kind==='management-terminal');
  assert.ok(t,id);
  assert.equal(room.colliders.some(c=>Math.abs(t.x-c.x)<c.w/2+.23&&Math.abs(t.z-c.z)<c.d/2+.23),false,id);
 }
 assert.equal(Object.keys(VENUE_OPERATORS).length,34);
});

test('a location terminal opens only its own account and does not let a visitor increase it',async()=>{
 const {readFile}=await import('node:fs/promises');
 const raw=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const render=raw.slice(raw.indexOf('function renderVenueBudgetCards()'),raw.indexOf('function renderFirmament()'));
 const span=(tag,text)=>({tag,text,children:[],append(...a){this.children.push(...a);}});
 const phoneContent=span('root','');
 const flatten=e=>[e.text,...e.children.flatMap(flatten)];
 const ctx={life:{minute:600},phoneFocus:'vetements',phoneContent,venueBudgets:createVenueBudgets({venues:()=>locations}),
 textEl:span,openCityPhone(){},formatWorldTime:String,actionButton:(text,onclick)=>({...span('button',text),onclick})};
 ctx.venueBudgets.spend({place:'vetements',manager:'zara',kind:'supplies',amount:300,minute:600});
 new Function('ctx','with(ctx){'+render+';renderVenueBudgetCards();}')(ctx);
 const texts=flatten(phoneContent).join(' ');
 assert.ok(texts.includes('Vestiaire'));assert.ok(texts.includes('Administration : Écho'));assert.ok(!texts.includes('Responsable : zara'));
 assert.ok(!texts.includes('Cantine'));assert.ok(!texts.includes('God · Vérifier la dotation'));
});

test('a recovered and paid supply shortage cannot fund a second opening grant',()=>{
 const book=createVenueBudgets({venues:()=>locations});
 const shop=book.get('vetements'),spend=(amount,minute,kind='supplies')=>book.spend({place:'vetements',manager:'zara',kind,amount,minute});
 assert.equal(spend(shop.balance-shop.reserve-1,600),true);
 assert.equal(spend(8,601),false);
 assert.equal(book.get('vetements').shortage.need,8);
 assert.equal(book.receive({place:'vetements',clerk:'cora',amount:8,minute:602}),true);
 assert.equal(spend(8,603),true);
 const restored=createVenueBudgets({venues:()=>locations,saved:JSON.parse(JSON.stringify(book.snapshot()))});
 assert.equal(restored.reviewOpening('vetements',604).ok,false,'only a new refusal can request a grant');
 assert.equal(restored.get('vetements').shortage,null);
 assert.equal(restored.spend({place:'vetements',manager:'zara',kind:'supplies',amount:8,minute:605}),false);
 assert.deepEqual(restored.reviewOpening('vetements',606),{ok:true,amount:7,reason:'supplies'});
 assert.equal(restored.get('vetements').shortage,null);
});

test('net receipts clear only a shortage that the account can now cover, without crediting the resident',()=>{
 const book=createVenueBudgets({venues:()=>locations});
 const shop=book.get('vetements');
 assert.ok(book.spend({place:'vetements',manager:'zara',kind:'supplies',amount:shop.balance-shop.reserve-1,minute:600}));
 assert.equal(book.spend({place:'vetements',manager:'zara',kind:'maintenance',amount:9,minute:601}),false);
 const bill={from:'cantine',to:'vetements',manager:'alba',clerk:'cora',minute:602};
 assert.equal(book.transfer({...bill,amount:6}),true);
 assert.equal(book.get('vetements').shortage.need,9);
 assert.equal(book.transfer({...bill,amount:2,minute:603}),true);
 assert.equal(book.get('vetements').shortage,null);
 assert.equal(book.reviewOpening('vetements',604).ok,false);
 assert.ok(validateVenueBudgets(book.snapshot()));
});
