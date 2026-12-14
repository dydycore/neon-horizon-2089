import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlayerShopOrders,validatePlayerShopOrders} from '../public/player-shop-orders.js';
import {createCityDirector} from '../public/city-director.js';
import {createVenueBudgets} from '../public/venue-budgets.js';
const venue='epicerie',item='soupe',manager='finn';
const venues=()=>[{id:venue,kind:'commerce',operatorId:manager,staff:[{npcId:'ines'}]}];
function fixture(saved){
 let staff=[];
 const owner={id:manager,name:'Finn',credits:100,route:[],plan:{kind:'work',place:venue,key:'shift'}};
 const city=createCityDirector({residents:[owner],saved:saved?.city});
 const budgets=createVenueBudgets({venues,saved:saved?.budgets});
 city.installVenueBudgets(budgets);
 const events=[];
 const shop=createPlayerShopOrders({saved:saved?.shop,
   isClerkAtCounter:(v,n)=>v===venue&&staff.includes(n),settlePurchase:()=>true,
   authorizeSupplier:r=>city.paySupply(manager,r.minute,r.total,'Commande de soupe',r.venue),
   onEvent:e=>events.push(e)
 });
 return {city,budgets,owner,shop,events,staff:(...ids)=>staff=ids,
  row:()=>shop.catalogue(venue,item)[0],
  advance:m=>shop.advance({minute:m,active:true,getClerks:()=>staff}),
  save:()=>JSON.parse(JSON.stringify({city:city.snapshot(),budgets:budgets.snapshot(),shop:shop.snapshot()}))};
}
function empty(f){
 f.staff(manager);
 assert.equal(f.shop.buy({venue,item,clerk:manager,minute:599,quantity:5}).ok,true);
 assert.equal(f.shop.buy({venue,item,clerk:manager,minute:599}).ok,true);
 assert.equal(f.row().stock,0);
}
test('Épicerie soup is paid once by the venue and stays off shelf until a clerk receives it',()=>{
 let f=fixture();empty(f);
 const before=f.budgets.get(venue).balance,treasury=f.city.overview().treasury;
 assert.equal(f.shop.request({venue,item,clerk:manager,minute:600}).ok,true);
 f.advance(600);f.advance(601);
 assert.equal(f.budgets.get(venue).balance,before-8);
 assert.equal(f.owner.credits,100);
 assert.equal(f.city.overview().treasury,treasury+8);
 assert.equal(f.row().stock,0);
 assert.equal(f.row().order.remaining,18);
 f=fixture(f.save());
 f.advance(700);
 for(let m=701;m<=718;m++) f.advance(m);
 assert.equal(f.row().stock,0);
 assert.equal(f.row().order.remaining,0);
 assert.equal(f.budgets.get(venue).balance,before-8);
 f.staff('ines');f.advance(719);f.advance(720);
 assert.equal(f.row().stock,4);
 assert.equal(f.row().order,null);
 assert.deepEqual(f.events.map(e=>[e.type,e.clerk,e.quantity]),[['delivered','ines',4]]);
 assert.equal(f.budgets.get(venue).history.filter(e=>e.kind==='supplies').length,1);
 assert.equal(validatePlayerShopOrders(f.shop.snapshot()),true);
});
test('Épicerie cannot raid the personal wallet when its venue cannot cover supplies',()=>{
 const f=fixture();empty(f);
 const b=f.budgets.get(venue);
 assert.equal(f.budgets.spend({place:venue,manager,kind:'payroll',amount:b.balance-b.reserve,minute:600}),true);
 assert.equal(f.shop.request({venue,item,clerk:manager,minute:600}).ok,true);
 f.advance(600);f.advance(601);
 assert.equal(f.events.at(-1).type,'denied');
 assert.equal(f.owner.credits,100);
 assert.equal(f.row().stock,0);
 assert.equal(f.row().order,null);
 assert.equal(f.budgets.get(venue).shortage.need,8);
});

test('an existing grocery request follows the store when another clerk takes the counter before approval',()=>{
 let f=fixture();empty(f);
 assert.ok(f.shop.request({venue,item,clerk:manager,minute:600}).ok);
 const budget=f.budgets.get(venue).balance;
 f.advance(600);f.staff('ines');f.advance(601);
 assert.equal(f.row().order.state,'ordered');
 assert.equal(f.row().order.clerk,'ines');
 assert.equal(f.budgets.get(venue).balance,budget-8);
 assert.equal(f.events.filter(e=>e.type==='ordered').length,1);
 f=fixture(f.save());f.staff('ines');
 for(let m=602;m<=621;m++)f.advance(m);
 assert.equal(f.row().stock,4);assert.equal(f.row().order,null);
 assert.equal(f.budgets.get(venue).balance,budget-8);
 assert.deepEqual(f.events.map(e=>[e.type,e.clerk]),[['delivered','ines']]);
});
