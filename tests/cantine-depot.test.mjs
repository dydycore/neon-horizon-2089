import test from 'node:test';
import assert from 'node:assert/strict';
import {createCitySupply,validateCitySupply} from '../public/city-supply.js';
const alba={id:'alba',route:[],plan:{kind:'work',place:'cantine'}};
const miko={id:'miko',route:[],plan:{kind:'work',place:'gare'}};
const residents=[alba,miko],known=id=>residents.some(n=>n.id===id);
const locate=n=>({type:'venue',buildingId:n.plan.place+'-building',venueId:n.plan.place});
const initial={version:1,media:6,wear:0,orders:[],events:[],visits:{},cantineDepot:16};
const ask=(p,m)=>p.publicReply('alba','Peux-tu commander des ingrédients ?', {minute:m,locate});
test('the last finite depot lot is reserved once, persists across reload, and no money is taken when it is exhausted',()=>{
 let debits=0,food=0,phase='none';
 const config={residents,saved:initial,capacityStatus:()=>({food,materials:90}),paySupply:()=>{debits++;return true;},
  deliverSupply:(id,_,kind,q)=>id==='alba'&&kind==='food'&&(food+=q,true),
  cantineCourier:{at:(_i,m)=>phase===m,moved:()=>phase==='street'}};
 let p=createCitySupply(config);
 assert.equal(p.report('cantine').supplier.available,16);
 assert.match(ask(p,600),/passer la commande/);
 assert.equal(p.report('cantine').supplier.available,0);
 assert.equal(debits,1);assert.equal(food,0);
 p=createCitySupply({...config,saved:JSON.parse(JSON.stringify(p.snapshot()))});
 for(let minute=600;minute<=612;minute++)p.advance({minute,elapsed:1,locate});
 const advance=(minute,next)=>{phase=next;p.advance({minute,elapsed:1,locate});};
 advance(613,'collect');advance(614,'street');advance(615,'deliver');
 assert.equal(food,16);
 assert.match(ask(p,616),/grossiste.*rupture/);
 assert.equal(debits,1);
 assert.equal(p.report('cantine').pending,null);
 assert.equal(p.report('cantine').supplier.available,0);
 assert.equal(validateCitySupply({...p.snapshot(),cantineDepot:17},known),false);
});

test('a refused payment reserves nothing, and a legacy paid lot is preserved on upgrade',()=>{
 const config={residents,capacityStatus:()=>({food:0,materials:90}),paySupply:()=>false,cantineCourier:{}};
 let p=createCitySupply({...config,saved:initial});
 assert.match(ask(p,600),/pas assez de crédits/);
 assert.equal(p.report('cantine').supplier.available,16);
 const {cantineDepot,...legacy}=initial;
 p=createCitySupply({...config,saved:{...legacy,orders:[{site:'cantine',minute:600,remaining:12,reason:'Réserves basses.'}]}});
 assert.equal(p.report('cantine').supplier.available,48);
 assert.equal(p.report('cantine').pending.quantity,16);
 assert.equal(validateCitySupply(p.snapshot(),known),true);
});
