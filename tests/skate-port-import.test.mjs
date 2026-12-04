import {skateSupplyStage} from '../public/city-inventions.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import {createCitySupply,validateCitySupply} from '../public/city-supply.js';

function fixture(saved){
 const residents=['enzo','lucas'].map((id)=>({id,name:id,plan:{kind:'work',place:'electronique'},walking:false}));
 const present=new Set(['enzo']); let stock=0,canImport=true,blocked=false;
 const charges=[],deliveries=[],events=[];
 const locate=(r)=>present.has(r.id)?{type:'venue',venueId:'electronique',buildingId:'a'}:null;
 const sync=()=>createCitySupply({residents,saved,capacityStatus:()=>({materials:80,parts:{board:2,cell:2,screen:2,diode:2,housing:2}}),
  getSkateStock:()=>stock,allowSkateImport:()=>canImport,paySupply:(...a)=>{charges.push(a);return true;},
  deliverSkate:(...a)=>{if(blocked||stock>=3)return false;deliveries.push(a);stock++;return true;},onAction:e=>events.push(e)});
 const model=sync();
 return {model,present,locate,charges,deliveries,events,stock:()=>stock,setStock:(v)=>{stock=v;},
  allow:(v)=>{canImport=v;},block:(v)=>{blocked=v;},tick:(minute,options={})=>model.advance({minute,locate,elapsed:1,...options})};
}
test('port fallback requires missing stock, no local project, and an on-duty manager',()=>{
 const f=fixture();
 f.allow(false);f.tick(50);
 assert.equal(f.charges.length,0);assert.equal(f.model.report('skate_import').pending,null);
 assert.match(f.model.publicReply('enzo','Commande une planche de skate',{minute:50,locate:f.locate}),/planche locale/);
 f.allow(true);f.setStock(1);f.tick(51);
 assert.equal(f.charges.length,0);
 f.setStock(0);f.present.clear();f.tick(52);
 assert.equal(f.charges.length,0);
 f.present.add('enzo');f.tick(53);
 assert.equal(f.charges.length,1);assert.equal(f.charges[0][0],'enzo');assert.equal(f.charges[0][2],16);
 assert.match(f.charges[0][3],/port d’une autre ville/);
 assert.equal(f.stock(),0);
 assert.match(f.model.publicReply('enzo','Commande une planche de skate',{minute:53,locate:f.locate}),/déjà|en chemin/);
 assert.equal(f.charges.length,1);
});
test('pending order is saved, no catch-up while paused, waits for a staffed receiver and space, delivers once',()=>{
 const state=f=>skateSupplyStage({inRetailCatalogue:false,stock:f.stock(),projects:[],shipment:f.model.report('skate_import')});
 const first=fixture();assert.equal(state(first).status,'missing');first.tick(42);first.tick(43);
 assert.equal(state(first).status,'in-transit');
 const saved=JSON.parse(JSON.stringify(first.model.snapshot()));
 assert.equal(validateCitySupply(saved,id=>['enzo','lucas'].includes(id)),true);
 assert.equal(saved.orders[0].remaining,23);
 assert.equal(first.model.skatePending(),true);
 const f=fixture(saved);f.present.clear();f.present.add('lucas');
 f.tick(540,{paused:true});f.tick(541);assert.equal(f.model.report('skate_import').pending.remaining,23);
 f.present.clear();
 for(let t=542;t<=564;t++)f.tick(t);
 assert.equal(f.model.report('skate_import').pending.status,'À réceptionner');
 assert.equal(state(f).status,'await-receipt');
 assert.equal(f.stock(),0);
 f.present.add('lucas');f.setStock(3);f.tick(565);assert.equal(f.deliveries.length,0);
 f.setStock(0);f.block(true);f.tick(566);assert.equal(f.deliveries.length,0);
 f.block(false);f.tick(567);f.tick(568);
 assert.equal(f.charges.length,0);
 assert.deepEqual(f.deliveries.map(x=>x.slice(0,3)),[['lucas',567,1]]);
 assert.equal(f.stock(),1);assert.equal(f.model.report('skate_import').pending,null);
 assert.equal(state(f).status,'in-stock');assert.match(state(f).label,/Aucune vente/);
 assert.equal(f.model.skatePending(),false);
 assert.deepEqual(f.model.events().filter(e=>e.site==='skate_import').map(e=>[e.type,e.place,e.cost]),[
  ['shop_supply','electronique',0],['shop_order','electronique',16]]);
});
