import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createPlayerShopOrders,validatePlayerShopOrders,REGIONAL_EXPORT} from '../public/player-shop-orders.js';
import {createCityInventions} from '../public/city-inventions.js';
import {createCityDirector} from '../public/city-director.js';
import {createEconomyView} from '../public/economy-observer.js';
const known=id=>['iris','ines'].includes(id);
function setup(){
 const iris={id:'iris',name:'Iris',credits:60,x:5.8,z:-17,route:[],plan:{kind:'work',place:'jardin'}};
 const ines={id:'ines',name:'Inès',credits:60,x:5.8,z:-76,route:[],plan:{kind:'work',place:'epicerie'}};
 const life=[iris,ines];
 const garden=createCityInventions({residents:life,invest:()=>true});
 const director=createCityDirector({residents:life,minute:3000});
 const shifts=[];
 let present=true,shop;
 const rows=()=>garden.objectsAt('jardin').filter(r=>r.recipe==='banane');
 function load(saved){
  shop=createPlayerShopOrders({saved,known,payRegional:()=>true,isClerkAtCounter:()=>true,
   localBananas:()=>rows()[0]?{grower:rows()[0].actor,quantity:Math.min(3,rows().length)}:null,
   canExport:()=>present,withdrawExport:r=>rows().slice(0,3).every(x=>x.actor===r.grower)&&garden.takeProduce('banane',r.count),
   settleExport:r=>director.settleRegionalHarvest(r.grower,r.arrivedAt,r.count,r.total),
   onExport:r=>{shifts.push(r);if(r.type==='sent')director.dispatchRegionalHarvest(r.grower,r.minute,r.count);}});
  return shop;
 }
 load();
 return {iris,ines,life,director,garden,shifts,load,rows,get shop(){return shop;},advance:(minute,active=true)=>shop.advance({minute,active,getClerks:()=>['ines']}),
  setPresent:v=>{present=v;},grow(at){assert.equal(garden.propose('iris','banane',{minute:at,locate:()=>null}),true);garden.advance({minute:at+2880,locate:()=>null});}};
}
test('only an on-site surplus is withdrawn and appears in cargo, then credited once after resumed live time',()=>{
 const f=setup();f.grow(110);assert.equal(f.rows().length,3);
 f.setPresent(false);f.advance(2990);f.advance(2991);assert.equal(f.rows().length,3);
 f.setPresent(true);f.advance(2992);assert.equal(f.rows().length,1);
 const c=f.shop.circuit(),budget=REGIONAL_EXPORT.openingBalance;
 assert.equal(c.export.held,4);assert.equal(c.export.balance,budget);assert.equal(c.energy.inTransit,2);
 assert.equal(f.iris.credits,60);assert.equal(f.shop.catalogue('epicerie','banane')[0].stock,0);
 const save=f.shop.snapshot();assert.ok(validatePlayerShopOrders(save,known));
 const corrupt=structuredClone(save);corrupt.regional.export.pending.grower='malik';assert.equal(validatePlayerShopOrders(corrupt,known),false);
 f.load(save);f.advance(7990,false);f.advance(8000);assert.equal(f.shop.circuit().export.pending.remaining,24);
 for(let m=8001;m<8024;m++)f.advance(m);
 assert.equal(f.shop.circuit().export.pending.remaining,1);assert.equal(f.iris.credits,60);
 f.advance(8024);f.advance(8024);
 const done=f.shop.circuit();assert.equal(done.export.pending,null);assert.equal(done.export.delivered,2);
 assert.equal(done.export.balance,budget-4);assert.equal(done.energy.recovering,2);assert.equal(f.iris.credits,64);
 assert.deepEqual(f.shifts.map(e=>e.type),['sent','received']);
 assert.ok(validatePlayerShopOrders(f.shop.snapshot(),known));
 f.load(f.shop.snapshot());f.advance(8025);f.advance(8026);assert.equal(f.iris.credits,64);
 const ledger=createEconomyView({director:f.director,residents:f.life,minute:8026}).ledger;
 assert.equal(ledger.find(e=>e.action==='regional_sale')?.from?.name,'Val-des-Serres');
 assert.equal(ledger.find(e=>e.action==='regional_sale')?.to?.name,'Iris');
});
test('local grocery demand wins, and imported shelf stock is never sold back to the region',()=>{
 const f=setup();f.grow(110);
 const request=f.shop.request({venue:'epicerie',item:'banane',clerk:'ines',minute:2990});assert.ok(request.ok);
 f.advance(2990);f.advance(2991);
 assert.equal(f.shop.circuit().export.pending,null);
 assert.equal(f.shop.circuit().moving,5);
 for(let m=2992;m<=3015;m++)f.advance(m);
 assert.equal(f.shop.circuit().export.pending,null);
 assert.equal(f.shop.catalogue('epicerie','banane')[0].stock,5);
 // The fake regional test authorized imports rather than a local purchase;
 // consume the remaining local batch then prove imported shelf stock stays.
 assert.equal(f.garden.takeProduce('banane',3),true);
 f.advance(3016);assert.equal(f.shop.circuit().export.sent,0);
});
test('the actual Economy button renderer distinguishes cargo from a paid receipt',()=>{
 const f=setup();f.grow(110);f.advance(2990);f.advance(2991);
 const source=fs.readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const body=source.slice(source.indexOf('function renderEconomy(){'),source.indexOf("$('#economyRefresh').onclick"));
 const view={};
 const element=(tag,text='')=>({tag,text,children:[],append(...a){this.children.push(...a);},replaceChildren(...a){this.children=a;}});
 const selections=s=>view[s]??(view[s]=element(s));
 const ctx={economyDialog:{open:true},createEconomyView,cityDirector:f.director,npcs:f.life,life:{minute:2991},economyPerson:{},economyCategory:{},economyPeriod:{},
  $:selections,textEl:element,explore:{survivalView:{credits:37}},creditText:n=>n+' crédits',npcName:id=>id==='iris'?'Iris':id,worldDay:()=>3,formatWorldTime:m=>''+m,placeNameLife:x=>x,playerShop:f.shop};
 const render=new Function(...Object.keys(ctx),body+'\nreturn renderEconomy;')(...Object.values(ctx));
 const collect=n=>[n.text,...n.children.flatMap(collect)].filter(Boolean).join(' ');
 render();
 assert.match(collect(selections('#economyBalances')),/Ton portefeuille 37 crédits/);
 assert.match(collect(selections('#economyBalances')),/Ventes à Val-des-Serres.*Iris.*en transport.*pas encore versés/);
 for(let m=2992;m<=3015;m++)f.advance(m);
 ctx.life.minute=3015;render();
 assert.match(collect(selections('#economyBalances')),/2 banane\(s\) du Jardin livrée\(s\).*Dernier reçu.*Iris.*4 crédits encaissés/);
});

test('simultaneous outgoing and incoming receipts conserve shared transport energy',()=>{
 const f=setup();f.grow(110);f.advance(2990);f.advance(2991);
 assert.ok(f.shop.request({venue:'epicerie',item:'banane',clerk:'ines',minute:2991}).ok);
 f.advance(2992);assert.equal(f.shop.circuit().energy.inTransit,4);
 for(let m=2993;m<=3015;m++)f.advance(m);
 assert.equal(f.shop.circuit().export.delivered,2);assert.equal(f.shop.circuit().moving,5);
 assert.equal(f.shop.circuit().energy.inTransit,2);
 f.advance(3016);
 const latest=f.shop.circuit();
 assert.equal(latest.delivered,5);assert.equal(latest.energy.inTransit,0);
 assert.equal(Object.values(latest.energy).reduce((a,b)=>a+b,0),8);
 assert.equal(f.iris.credits,64);assert.ok(validatePlayerShopOrders(f.shop.snapshot(),known));
});

test('the buyer cannot dispatch more cargo after its initial independent credit balance runs out',()=>{
 let onShelf=12,paid=0;
 const shop=createPlayerShopOrders({known,payRegional:()=>true,localBananas:()=>({grower:'iris',quantity:Math.min(onShelf,3)}),
  canExport:()=>true,withdrawExport:r=>{if(onShelf<r.count+1)return false;onShelf-=r.count;return true;},
  settleExport:r=>{paid+=r.total;return true;}});
 for(let m=4000;m<4150;m++)shop.advance({minute:m,active:true});
 assert.equal(shop.circuit().export.balance,0);assert.equal(shop.circuit().export.delivered,6);assert.equal(paid,12);
 assert.equal(onShelf,6,'unaffordable lots stay at the source');assert.ok(validatePlayerShopOrders(shop.snapshot(),known));
});
