import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPlayerShopOrders,DISPLAY_LAMP_TONES,drawDisplayLamps} from '../public/player-shop-orders.js';
import {createSurvival,createSurvivalState} from '../public/survival.js';

const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const source=game.slice(game.indexOf('const retailDialog='),game.indexOf('function vestiairePaintIntent'));
function fixture(credits,saved){
 const wallet=createSurvival({...createSurvivalState(),credits});
 const n=(tag,textContent='')=>({tag,textContent,style:{},children:[],append(...nodes){this.children.push(...nodes);},replaceChildren(){this.children=[];}});
 const nodes=new Map(),$=key=>{if(!nodes.has(key))nodes.set(key,n(key));return nodes.get(key);};
 Object.assign($('#playerRetail'),{open:true,addEventListener(name,fn){this['on'+name]=fn;},close(){this.open=false;this.onclose?.();}});
 let venue='vetements';
 const explore={get current(){return {venueId:venue};},room:{hotspots:[{kind:'checkout',x:0,z:0}]},get survivalView(){return wallet.view;}};
 const playerShop=createPlayerShopOrders({saved,balanceOfBuyer:()=>wallet.view.credits,isClerkAtCounter:(venue,id)=>venue==='vetements'?id==='zara':id==='ines',
  settlePurchase:({item,total,quantity})=>wallet.buyRetailItem(item,quantity,total,()=>true)});
 const ctx={$,explore,player:{x:0,z:0},life:{minute:780,paused:false},playerShop,
  getVenueServiceStatus:id=>({venueOpen:true,staffPresentIds:[id==='vetements'?'zara':'ines']}),serviceCatalog:{},npcs:[],
  placeNameLife:id=>id,npcName:id=>id,textEl:n,actionButton:(text,onclick)=>({...n('button',text),onclick}),
  wardrobeClock:()=>780,worldSession:{owned:true},DISPLAY_LAMP_TONES,saveLife(){},renovation:{paintStatus:()=>null},PAINTS:{}};
 explore.residentLocations=()=>[];
 const render=new Function('env','with(env){'+source+';return id=>{retailVenue=id;renderRetail();};}')(ctx);
 const renderAt=id=>{venue=id;render(id);};
 return {renderAt,wallet,playerShop,$,buy:()=>$('#playerRetailRows').children.flatMap(x=>x.children).find(x=>x.tag==='button'&&x.textContent.startsWith('Payer'))};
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
