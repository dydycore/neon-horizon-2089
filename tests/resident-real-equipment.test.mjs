import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityHousing,validateCityHousing} from '../public/city-housing.js';
import {createCityInventions,validateCityInventions,skateSupplyStage} from '../public/city-inventions.js';
test('Rio’s legacy board is one owned object, never created twice or restored after an actual gift',()=>{
 const r={id:'rio',name:'Rio'},building={id:'h1',apartmentIds:['rio'],roomFloors:{apartments:{rio:1}}};
 const catalog={buildings:[building],homeBuilding:{rio:'h1'}};
 const legacy={version:1,objects:{rio:[]},events:[]};
 const m=createCityHousing({residents:[r],catalog,saved:legacy});
 assert.ok(m.seedCanonicalSkate());
 assert.deepEqual(m.objectIds('rio'),['skate_planche']);
 assert.equal(m.seedCanonicalSkate(),false);
 assert.ok(m.takeGift('rio','skate_planche',{minute:780}));
 const snapshot=m.snapshot();
 assert.ok(validateCityHousing(snapshot,id=>id==='rio'));
 const after=createCityHousing({residents:[r],catalog,saved:snapshot});
 assert.equal(after.seedCanonicalSkate(),false);
 assert.deepEqual(after.objectIds('rio'),[]);
});
test('God’s validated deck recipe requires a real skilled maker, materials, time at the workshop and stock receipt',()=>{
 const maker={id:'maya',plan:{place:'fabrique',kind:'work'},x:0,z:0};
 const stranger={id:'nova',plan:maker.plan};
 const locate=n=>({type:'venue',venueId:n.plan.place});
 let funds=false,store=false,charged=0,delivered=0;
 const events=[],sys=createCityInventions({residents:[maker,stranger],needsOutput:id=>id==='skate-assiste',
   invest:(n,cost,inputs)=>{if(!funds)return false;if(n.id==='maya'&&cost===8&&inputs.materials===2){charged++;return true;}return false;},
   storeOutput:(n,item,count)=>{if(!store)return false;assert.equal(item,'skate_planche');assert.equal(count,1);delivered++;return true;},
   onAction:e=>events.push(e)});
 const start={minute:780,locate};
 const stage=()=>skateSupplyStage({stock:delivered,projects:sys.overview().projects,inRetailCatalogue:false});
 assert.equal(stage().status,'missing');
 assert.equal(sys.propose('nova','skate-assiste',start),false);
 assert.equal(sys.propose('maya','skate-assiste',start),false);
 funds=true;assert.equal(sys.propose('maya','skate-assiste',start),true);
 assert.equal(stage().status,'in-workshop');
 assert.equal(sys.propose('maya','skate-assiste',start),false);
 sys.advance({minute:840,locate});
 assert.equal(events.filter(e=>e.type==='fabrication').length,0);
 assert.equal(sys.overview().stock['skate-assiste'],0);
 store=true;sys.advance({minute:852,locate});
 assert.equal(charged,1);assert.equal(delivered,1);
 assert.equal(stage().status,'in-stock');assert.match(stage().label,/Aucune vente/);
 assert.equal(events.filter(e=>e.type==='fabrication').length,1);
 assert.equal(sys.overview().stock['skate-assiste'],0,'not duplicated between workshop and retailer');
 assert.ok(validateCityInventions(sys.snapshot(),id=>id==='maya'));
});

test('the live ownership callback is inert during director installation before any inventory is available',async()=>{
 const fs=await import('node:fs');
 const source=fs.readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const fn=source.slice(source.indexOf('function hasResidentSkate('),source.indexOf('function residentHousehold('));
 const before=new Function(fn+';let housing;return hasResidentSkate("rio");const cityDirector=null;');
 assert.equal(before(),null);
 const after=new Function('housing','cityDirector',fn+';return hasResidentSkate("rio");');
 assert.equal(after({objectIds:()=>['skate_planche']},{report:()=>null}),true);
 assert.equal(after({objectIds:()=>[]},{report:()=>({cargo:{objects:['skate_planche']}})}),true);
});
