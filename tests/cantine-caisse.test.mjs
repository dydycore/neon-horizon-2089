import test from 'node:test';
import assert from 'node:assert/strict';
import {createCitySupply} from '../public/city-supply.js';
import {createCityDirector} from '../public/city-director.js';
import {createVenueBudgets} from '../public/venue-budgets.js';
const locate=n=>({type:'venue',venueId:'cantine',buildingId:'food-hall'});
const actor=id=>({id,name:id,credits:0,route:[],plan:{kind:'work',place:'cantine',key:'shift-'+id}});
const venues=()=>[{id:'cantine',kind:'commerce',operatorId:'alba'}];

test('Cantine staples are paid from its venue budget and remain scheduled once after reload',()=>{
 const alba=actor('alba'),tao=actor('tao'),residents=[alba,tao];
 const prev=createCityDirector({residents}).snapshot();prev.stock.food=0;
 const d=createCityDirector({residents,saved:prev});
 const budget=createVenueBudgets({venues});d.installVenueBudgets(budget);
 const before=budget.get('cantine').balance,treasury=d.overview().treasury;
 const options={residents,capacityStatus:d.capacityStatus,paySupply:d.paySupply,deliverSupply:d.deliverSupply};
 let supply=createCitySupply(options);
 supply.advance({minute:600,locate});
 assert.equal(budget.get('cantine').balance,before-9);
 assert.equal(d.overview().treasury,treasury+9);
 assert.equal(alba.credits,0);
 assert.equal(d.overview().food,0);
 assert.equal(supply.report('cantine').pending.quantity,16);
 supply=createCitySupply({...options,saved:JSON.parse(JSON.stringify(supply.snapshot()))});
 for(let minute=610;minute<=622;minute++)supply.advance({minute,elapsed:1,locate});
 assert.equal(budget.get('cantine').balance,before-9);
 assert.equal(d.overview().food,16);
});

test('a Cantine account that cannot pay never raids the manager wallet',()=>{
 const alba=actor('alba');alba.credits=100;
 const d=createCityDirector({residents:[alba]});
 const budget=createVenueBudgets({venues});d.installVenueBudgets(budget);
 assert.equal(d.paySupply('tao',600,9,'Commande','cantine'),false);
 assert.ok(budget.spend({place:'cantine',manager:'alba',kind:'payroll',amount:budget.get('cantine').balance,minute:599}));
 assert.equal(d.paySupply('alba',600,9,'Commande','cantine'),false);
 assert.equal(alba.credits,100);
 assert.equal(budget.get('cantine').shortage.need,9);
});
