import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPlayerShopOrders,PLAYER_SHOP_PRODUCTS,DISPLAY_LAMP_TONES,drawDisplayLamps} from '../public/player-shop-orders.js';
import {createSurvival,createSurvivalState} from '../public/survival.js';

const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const source=game.slice(game.indexOf('const retailDialog='),game.indexOf('function vestiairePaintIntent'));
function fixture(credits,saved,options={}){
 const wallet=createSurvival({...createSurvivalState(),credits});
 const n=(tag,textContent='')=>({tag,textContent,style:{},children:[],append(...nodes){this.children.push(...nodes);},replaceChildren(){this.children=[];}});
 const nodes=new Map(),$=key=>{if(!nodes.has(key))nodes.set(key,n(key));return nodes.get(key);};
 Object.assign($('#playerRetail'),{open:true,addEventListener(name,fn){this['on'+name]=fn;},close(){this.open=false;this.onclose?.();}});
 let venue='vetements',onDuty=true,clerkAvailable=true,t=0;
 const explore={foodStationVisit:()=>options.atOven===true,get current(){return {venueId:venue};},room:{hotspots:[{kind:'checkout',x:0,z:0}]},get survivalView(){return wallet.view;}};
 const playerShop=createPlayerShopOrders({saved,localOvenBread:options.localOvenBread,soilCourier:options.soilCourier,authorizeSupplier:()=>true,balanceOfBuyer:()=>wallet.view.credits,isClerkAtCounter:(venue,id)=>venue==='vetements'?id==='zara':id==='ines',
  terminalOpen:()=>onDuty,
  settlePurchase:({item,total,quantity})=>wallet.buyRetailItem(item,quantity,total,()=>true)});
 const ctx={$,explore,bakeryOven:{view:()=>options.oven},onShiftAt:()=>options.atOven===true,
  cityWater:{view:()=>({potable:options.potable??1})},cityVenueOpenAt:()=>onDuty,player:{x:0,z:0},life:{minute:780,paused:false,get:()=>({id:'leon',plan:{foodDuty:'bake'}})},playerShop,
  getVenueServiceStatus:id=>({venueOpen:onDuty,staffPresentIds:onDuty&&clerkAvailable?[id==='vetements'?'zara':'ines']:[]}),serviceCatalog:{boulangerie:{roster:[{npcId:'leon',get blocks(){return [{start:720,duration:(options.bakerEnd??810)-720}];}}]}},npcs:[],performance:{now:()=>t},
  document:{hidden:false},PLAYER_SHOP_PRODUCTS,placeNameLife:id=>id,npcName:id=>id,textEl:n,actionButton:(text,onclick)=>({...n('button',text),onclick}),
  wardrobeClock:()=>780,worldSession:{owned:true},DISPLAY_LAMP_TONES,saveLife(){},renovation:{paintStatus:()=>null},PAINTS:{}};
 explore.residentLocations=()=>[];
 const ui=new Function('env','with(env){'+source+';return {render:id=>{retailVenue=id;renderRetail();},refresh:()=>typeof refreshRetailAvailability==="function"&&refreshRetailAvailability()};}')(ctx);
 const renderAt=id=>{venue=id;ui.render(id);};
 return {renderAt,wallet,playerShop,$,setDuty:v=>{onDuty=v;},setClerkAvailable:v=>{clerkAvailable=v;},poll:()=>{t+=400;ui.refresh();},buy:()=>$('#playerRetailRows').children.flatMap(x=>x.children).find(x=>x.tag==='button'&&x.textContent.startsWith('Payer'))};
}
test('INV08: double activation or a stale retail control never buys twice; fresh checkout can buy again',()=>{
 const f=fixture(60);f.renderAt('epicerie');
 const first=f.buy();assert.ok(first);
 first.onclick();
 const wallet=f.wallet.view.credits,stock=f.playerShop.snapshot().stock,bill=f.playerShop.journal().at(-1);
 assert.equal(bill.type,'sale');assert.equal(wallet,60-bill.total);
 first.onclick();
 assert.equal(f.wallet.view.credits,wallet);assert.deepEqual(f.playerShop.snapshot().stock,stock);
 assert.equal(f.playerShop.journal().filter(e=>e.type==='sale').length,1);
 assert.match(f.$('#playerRetailStatus').textContent,new RegExp('60 → '+wallet));
 const resumed=fixture(wallet,f.playerShop.snapshot());resumed.renderAt('epicerie');
 const receipt=resumed.playerShop.latestReceipt('epicerie');
 assert.equal(receipt.balanceBefore,60);assert.equal(receipt.balanceAfter,wallet);
 const receiptCard=resumed.$('#playerRetailRows').children[0];
 assert.match(receiptCard.children[0].textContent,/Dernier reçu/);
 assert.match(receiptCard.children[1].textContent,new RegExp('60 → '+wallet));
 const newControl=f.buy();assert.notEqual(newControl,first);
 f.renderAt('vetements');newControl.onclick();
 assert.equal(f.wallet.view.credits,wallet);
 f.renderAt('epicerie');const afterSwitch=f.buy();f.$('#playerRetail').close();afterSwitch.onclick();
 assert.equal(f.wallet.view.credits,wallet);
 f.$('#playerRetail').open=true;f.renderAt('epicerie');f.buy().onclick();
 assert.equal(f.playerShop.journal().filter(e=>e.type==='sale').length,2);
});
test('INV08: insufficient credits leave shelf and item balance unchanged',()=>{
 const f=fixture(0);f.renderAt('epicerie');const before=f.playerShop.snapshot();
 f.buy().onclick();
 assert.deepEqual(f.playerShop.snapshot(),before);
 assert.equal(f.wallet.view.credits,0);assert.match(f.$('#playerRetailStatus').textContent,/Pas assez de crédits/);
});

test('CAS-25: one electronics display changes finish via the real preview and confirm controls only',()=>{
 const f=fixture(60);f.renderAt('electronique');
 const controls=()=>$('#playerRetailRows').children.find(n=>n.children[0]?.textContent==='Deux lampes d’exposition').children.flatMap(n=>n.children||[]);
 const find=l=>controls().find(n=>n.textContent===l);
 const $=f.$,before=f.playerShop.snapshot(),original=f.playerShop.displayCopies();
 assert.equal(original[0].model,original[1].model);
 const draw=rows=>{const calls=[];drawDisplayLamps({box:(...a)=>calls.push(a),cylinder:(...a)=>calls.push(a)},rows);return calls;};
 const reference=draw(original);
 find('Essayer ambre · Lampe A').onclick();
 assert.match(controls().find(n=>n.textContent.startsWith('Lampe A')).textContent,/Ambre/);
 assert.match(controls().find(n=>n.textContent.startsWith('Lampe B')).textContent,/Graphite/);
 assert.deepEqual(f.playerShop.snapshot(),before);
 find('Annuler l’aperçu').onclick();
 assert.match(controls().find(n=>n.textContent.startsWith('Lampe A')).textContent,/Graphite/);
 find('Essayer ambre · Lampe A').onclick();const stale=find('Confirmer la finition · Lampe A');
 $('#playerRetail').close();stale.onclick();assert.deepEqual(f.playerShop.snapshot(),before);
 $('#playerRetail').open=true;f.renderAt('electronique');
 find('Essayer turquoise · Lampe A').onclick();const confirmed=find('Confirmer la finition · Lampe A');
 confirmed.onclick();confirmed.onclick();
 const saved=f.playerShop.snapshot();
 assert.deepEqual(saved.displayFinishes,[{id:'lampe-a',tone:'turquoise',revision:1}]);
 assert.equal(f.wallet.view.credits,60);assert.deepEqual(saved.stock,before.stock);assert.deepEqual(saved.log,before.log);
 const resumed=fixture(60,saved),visible=resumed.playerShop.displayCopies(),after=draw(visible);
 assert.equal(visible[0].tone,'turquoise');assert.deepEqual(visible[1],original[1]);
 assert.notDeepEqual(after.slice(0,4),reference.slice(0,4));
 assert.deepEqual(after.slice(4),reference.slice(4));
 for(let i=0;i<after.length;i++)assert.deepEqual(after[i].slice(0,5),reference[i].slice(0,5));
});

test('CAS-26: the actual missing-stock button logs once and cannot produce a physical unit',async()=>{
 const {skateSupplyStage}=await import('../public/city-inventions.js');
 const {createGodWorkshop}=await import('../public/god-workshop.js');
 const start=game.indexOf('function electronicSkateStage('),end=game.indexOf('function openRetail(',start);
 const basis=new Function('env','with(env){'+game.slice(start,end)+';return inspectSkateSupply;}');
 const journal=createGodWorkshop();let writes=0,stock=0,near=false,clerks=[];
 const inspect=basis({skateSupplyStage,worldSession:{owned:true},life:{minute:945},atRetailCounter:()=>near,
  shopClerks:()=>clerks,cityDirector:{skateStock:()=>stock},inventions:{overview:()=>({projects:[]})},
  supply:{report:()=>({id:'skate_import',pending:null})},playerShop:createPlayerShopOrders(),godWorkshop:journal,
  saveLife:()=>writes++});
 assert.match(game,/actionButton\('Vérifier la planche à assistance',\(\)=>/);
 assert.equal(inspect(),null);near=true;assert.equal(inspect(),null);clerks=['enzo'];
 assert.equal(inspect().status,'missing');assert.equal(inspect().status,'missing');
 const [row]=journal.list();assert.equal(writes,1);assert.equal(row.proof,null);assert.equal(stock,0);
 assert.equal(journal.verify({kind:'machine',target:row.target,proof:'machine_effect',minute:946}),null);
 stock=1;assert.equal(inspect().status,'in-stock');assert.equal(journal.list().length,1);
});

test('an open grocery checkout disables at shift loss and recovers at reopening without a stock mutation',()=>{
 const f=fixture(60);f.renderAt('epicerie');
 const original=f.buy(),revision=f.playerShop.revision;
 assert.equal(original.disabled,false);
 f.setDuty(false);
 original.onclick(); // The closing instant itself must already reject payment.
 assert.equal(f.wallet.view.credits,60);
 f.poll();
 assert.equal(f.buy().disabled,true);
 assert.match(f.$('#playerRetailWallet').textContent,/magasin est fermé/);
 assert.equal(f.playerShop.revision,revision);
 const closed=f.buy();
 f.setDuty(true);f.poll();
 assert.equal(f.buy().disabled,false);
 assert.match(f.$('#playerRetailWallet').textContent,/Libre-service ouvert/);
 assert.equal(f.playerShop.revision,revision);
 closed.onclick();original.onclick();
 assert.equal(f.wallet.view.credits,60);
 f.buy().onclick();
 assert.equal(f.playerShop.journal().filter(e=>e.type==='sale').length,1);
 assert.ok(f.wallet.view.credits<60);
});

test('the terminal still buys while the on-site employee is unavailable to act as cashier',()=>{
 const f=fixture(40);f.renderAt('marche');
 f.setClerkAvailable(false);f.poll();
 const button=f.buy();assert.equal(button.disabled,false);
 assert.equal(f.wallet.inventoryCount('marmite'),0);
 button.onclick();
 assert.equal(f.wallet.inventoryCount('marmite'),1);
 assert.equal(f.wallet.view.credits,31);
 const receipt=f.playerShop.latestReceipt('marche');
 assert.equal(receipt.clerk,'echo');assert.equal(receipt.item,'marmite');
});

test('an empty bakery shelf shows only a small, live oven estimate and cannot sell early',()=>{
 const saved=createPlayerShopOrders().snapshot();saved.stock['boulangerie:pain']=0;
 const options={localOvenBread:true,atOven:false,oven:{flour:1,batch:{left:7}}};
 const f=fixture(20,saved,options);
 f.renderAt('boulangerie');
 const bread=()=>f.$('#playerRetailRows').children.find(n=>n.children[0]?.textContent==='Pain aux céréales');
 const hint=()=>bread().children.find(n=>n.tag==='small')?.textContent;
 const canPay=()=>bread().children.some(n=>n.tag==='button'&&n.textContent.startsWith('Payer'));
 assert.equal(hint(),'Fournée en attente · heure non confirmée');
 assert.equal(canPay(),false);
 options.atOven=true;f.poll();
 assert.equal(hint(),'Environ 7 min de cuisson en jeu');
 options.oven.batch.left=5;f.poll();
 assert.equal(hint(),'Environ 5 min de cuisson en jeu');
 options.bakerEnd=784;f.poll();
 assert.equal(hint(),'Fournée en attente · heure non confirmée','a different clerk can keep the store open, but cannot finish this baker’s batch');
 assert.equal(canPay(),false);
 options.bakerEnd=810;f.poll();
 assert.equal(hint(),'Environ 5 min de cuisson en jeu');
 f.setDuty(false);f.poll();
 assert.match(hint(),/heure non confirmée/);
 assert.equal(canPay(),false);
 options.oven.batch=null;options.oven.flour=0;f.poll();
 assert.equal(hint(),'Attend la farine');
 f.playerShop.shelveBakeryBread(3);f.setDuty(true);f.poll();
 assert.equal(hint(),undefined);
 assert.equal(canPay(),true);
});

test('an open supplier order shows a lower-bound delay, then waits for receipt instead of selling',()=>{
 const s=createPlayerShopOrders().snapshot();s.stock['epicerie:banane']=0;
 const f=fixture(20,s),p=f.playerShop;
 p.request({venue:'epicerie',item:'banane',clerk:'ines',minute:750});
 const advance=(minute)=>p.advance({minute,active:true,getClerks:()=>['ines']});
 advance(750);advance(751);
 f.renderAt('epicerie');
 const row=()=>f.$('#playerRetailRows').children.find(n=>n.children[0]?.textContent==='Banane');
 assert.match(row().children.find(n=>n.tag==='small').textContent,/Au plus tôt dans 24 min.*réception à confirmer/);
 assert.ok(!row().children.some(n=>n.tag==='button'));
 // Keep the UI and clock live while receiving is interrupted. There is no
 // supplier delivery simply because its minimum transit duration elapsed.
 const pending=p.snapshot();
 const stock=createPlayerShopOrders({saved:pending,isClerkAtCounter:()=>false});
 for(let minute=751;minute<=775;minute++)stock.advance({minute,active:true});
 assert.equal(stock.catalogue('epicerie','banane')[0].stock,0);
 const waiting=fixture(20,stock.snapshot());waiting.renderAt('epicerie');
 const box=waiting.$('#playerRetailRows').children.find(n=>n.children[0]?.textContent==='Banane');
 assert.equal(box.children.find(n=>n.tag==='small')?.textContent,'Attend la réception au magasin');
 assert.ok(!box.children.some(n=>n.tag==='button'));
});

test('a fertilizer crate at the actual counter shows waiting for receipt, with no purchase or ETA',()=>{
 const saved=createPlayerShopOrders().snapshot();saved.stock['marche:engrais_toit']=0;
 let atDepot=false,walking=false,atCounter=false,receiver=false;
 const f=fixture(20,saved,{soilCourier:{atDepot:()=>atDepot?'miko':null,moving:()=>walking,atStore:()=>atCounter,canReceive:()=>receiver}});
 const p=f.playerShop,advance=minute=>p.advance({minute,active:true,getClerks:()=>['ines']});
 assert.equal(p.request({venue:'marche',item:'engrais_toit',clerk:'ines',minute:700}).ok,true);
 for(let minute=700;minute<=748;minute++)advance(minute);
 f.renderAt('marche');
 const row=()=>f.$('#playerRetailRows').children.find(n=>n.children[0]?.textContent.includes('engrais'));
 const hint=()=>row().children.find(n=>n.tag==='small')?.textContent;
 const buy=()=>row().children.find(n=>n.tag==='button'&&n.textContent.startsWith('Payer'));
 assert.match(hint(),/Attend le livreur/);assert.equal(buy(),undefined);
 atDepot=true;advance(749);f.poll();assert.equal(hint(),'Caisse ramassée au dépôt');
 walking=true;advance(750);f.poll();assert.match(hint(),/^En livraison/);
 atCounter=true;f.poll();
 assert.equal(hint(),'Caisse à la réception · pas encore en rayon');assert.equal(buy(),undefined);
 // A changed room or an obstructed post removes the current arrival proof.
 atCounter=false;f.poll();assert.match(hint(),/^En livraison/);
 atCounter=true;receiver=true;advance(751);f.poll();
 assert.ok(buy());assert.equal(hint(),undefined);
 assert.equal(f.wallet.view.credits,20);
});
