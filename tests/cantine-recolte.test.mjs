import test from 'node:test';
import assert from 'node:assert/strict';
import {createCitySupply,validateCitySupply} from '../public/city-supply.js';
import {createCityInventions} from '../public/city-inventions.js';
import {createVenueBudgets} from '../public/venue-budgets.js';
const actors=[{id:'iris',plan:{kind:'work',place:'jardin'},route:[]},{id:'alba',plan:{kind:'work',place:'cantine'},route:[]},{id:'miko',plan:{kind:'work',place:'jardin'},route:[]}];
const locate=n=>({type:'venue',venueId:n.plan.place,buildingId:n.plan.place+'-building'});
const known=id=>actors.some(n=>n.id===id);
const crop={version:1,projects:[{recipe:'cereales-serre',actor:'iris',minute:100,finishedAt:1540}],dreams:[]};
const empty={version:1,media:6,wear:0,cantineDepot:0,orders:[],events:[],visits:{}};
test('the Cantine buys an identifiable mature batch from Jardin first and receives it once after a physical pickup and reload',()=>{
 const book=createVenueBudgets({venues:()=>[{id:'jardin',kind:'public',operatorId:'nami'},{id:'cantine',kind:'commerce',operatorId:'alba'}]});
 const garden=book.get('jardin').balance,kitchen=book.get('cantine').balance;
 const farm=createCityInventions({residents:actors,saved:crop});
 let food=0,step='none',from,backupCalls=0;
 const options={residents:actors,saved:empty,capacityStatus:()=>({food,materials:100}),paySupply:()=>++backupCalls>0,
  localStaples:{offer:farm.stapleOffer,reserve:(offer,m,cost)=>farm.reserveStapleLot(offer.id,m,()=>book.transfer({from:'cantine',to:'jardin',manager:'alba',clerk:'nami',amount:cost,minute:m}))},
  deliverSupply:(_a,_m,_k,q)=>{food+=q;return true;},
  cantineCourier:{at:(_id,task,p)=>{if(task==='collect')from=p;return step===task;},moved:()=>step==='walk'}};
 let supplies=createCitySupply(options);
 supplies.advance({minute:1600,locate,elapsed:1});
 assert.equal(supplies.report('cantine').pending?.lot,'cereales-serre:100:0');
 assert.equal(supplies.report('cantine').pending?.cost,7);
 assert.equal(farm.overview().stock['cereales-serre'],0);
 assert.equal(book.get('jardin').balance,garden+7);
 assert.equal(book.get('cantine').balance,kitchen-7);
 assert.equal(backupCalls,0);assert.equal(food,0);
 const snapshot=JSON.parse(JSON.stringify(supplies.snapshot()));assert.ok(validateCitySupply(snapshot,known));
 supplies=createCitySupply({...options,saved:snapshot});
 supplies.advance({minute:1603,locate,elapsed:1});
 step='collect';supplies.advance({minute:1604,locate,elapsed:1});assert.equal(from,'jardin');
 step='walk';supplies.advance({minute:1605,locate,elapsed:1});
 step='deliver';supplies.advance({minute:1606,locate,elapsed:1});
 assert.equal(food,16);assert.equal(backupCalls,0);
 assert.equal(supplies.events()[0].lot,'cereales-serre:100:0');
 assert.equal(supplies.report('cantine').pending,null);
 supplies.advance({minute:1607,locate,elapsed:1});assert.equal(food,16);assert.equal(backupCalls,0);
});
test('withdrawal validates the full crop and payment before moving any source unit',()=>{
 const farm=createCityInventions({residents:actors,saved:crop});
 const offer=farm.stapleOffer(1600);assert.equal(offer?.id,'cereales-serre:100:0');
 let paid=0;
 assert.equal(farm.reserveStapleLot(offer.id,1600,()=>false),false);
 assert.equal(farm.overview().stock['cereales-serre'],16);
 assert.equal(farm.reserveStapleLot('cereales-serre:099:0',1600,()=>++paid>0),false);
 assert.equal(paid,0);
 assert.equal(farm.reserveStapleLot(offer.id,1600,()=>++paid>0),true);
 assert.equal(farm.reserveStapleLot(offer.id,1601,()=>++paid>0),false);
 assert.equal(paid,1);
});
