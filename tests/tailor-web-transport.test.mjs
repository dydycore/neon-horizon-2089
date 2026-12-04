import test from 'node:test';
import assert from 'node:assert/strict';
import {createTailorOrders,validateTailorOrders} from '../public/tailor-orders.js';
const T=60_000;
const at=(minute,conditions={})=>({now:minute*T,active:true,npcId:'zara',...conditions});
test('a public Vestiaire order carries the same paid lot to the atelier, including after reload',()=>{
 let purchases=0;
 const options={buySupplies:()=>{purchases++;return true;}};
 let book=createTailorOrders(options);
 const q=book.quote({npcId:'zara',request:'foulard vert',now:T,channel:'vestiaire'});
 assert.equal(q.order.channel,'vestiaire');
 assert.ok(book.accept(q.order.id,2*T).ok);
 assert.equal(book.route('zara'),'shop');
 assert.equal(book.tick(at(12,{atShop:true,atAtelier:true})).order.status,'transport');
 assert.equal(book.route('zara'),'transport');
 assert.equal(book.tick(at(12,{atAtelier:true})).ok,false);
 const snapshot=JSON.parse(JSON.stringify(book.snapshot()));
 assert.ok(validateTailorOrders(snapshot));
 const fabricated=structuredClone(snapshot);fabricated.orders[0].receivedAt=13*T;
 assert.equal(validateTailorOrders(fabricated),false);
 book=createTailorOrders({...options,saved:snapshot});
 assert.equal(book.tick(at(13,{atShop:true})).ok,false);
 assert.equal(book.tick(at(14,{atAtelier:true,active:false})).ok,false);
 assert.equal(book.pickup(q.order.id,15*T).ok,false);
 assert.equal(book.tick(at(16,{atAtelier:true})).order.receivedAt,16*T);
 assert.equal(book.route('zara'),'atelier');
 assert.equal(purchases,1);
 for(let m=17;m<=29;m++)book.tick(at(m,{atAtelier:true}));
 assert.equal(book.list()[0].status,'ready');
 assert.ok(validateTailorOrders(book.snapshot()));
});
test('a failed materials purchase cannot create a travelling lot',()=>{
 const book=createTailorOrders({buySupplies:()=>false});
 const q=book.quote({request:'veste',now:T,channel:'vestiaire'});
 assert.ok(book.accept(q.order.id,2*T).ok);
 assert.equal(book.tick(at(12,{atShop:true})).ok,false);
 assert.equal(book.tick(at(18,{atAtelier:true})).ok,false);
 assert.equal(book.list()[0].receivedAt,null);
 assert.equal(book.route('zara'),'shop');
});

test('the online counter buys real stock once; the bag receipt only follows handoff',async()=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const {createSurvival}=await import('../public/survival.js');
 const zara={id:'zara',name:'Zara',x:1,z:2,credits:44,route:[],plan:{kind:'work',place:'vetements',key:'shop'}};
 const cora={id:'cora',name:'Cora',x:2,z:2,credits:20,route:[],plan:{kind:'work',place:'vetements',key:'shop'}};
 const director=createCityDirector({residents:[zara,cora],venueOpenAt:()=>true,resolveVenue:()=>({name:'Vestiaire',ownerId:'zara',operatorId:'zara',employees:['cora']})});
 const player=createSurvival({version:2,credits:90});
 let near=false;
 const hook={buySupplies:o=>director.buyTailorSupplies(zara,o.materialCost,o.supplies.reduce((sum,line)=>sum+line.quantity,0),40),
 settlePickup:o=>near&&player.payFictionalOrder(o.price,()=>director.settleTailorSale('zara',80,o.price,o.label))};
 let orders=createTailorOrders(hook);
 const {order:q}=orders.quote({request:'foulard vert',now:T,channel:'vestiaire'});
 assert.ok(orders.accept(q.id,2*T).ok);
 const initial=director.capacityStatus().materials;
 assert.equal(player.snapshot().credits,90);
 assert.equal(orders.tick(at(40,{atShop:true})).order.status,'transport');
 assert.equal(director.capacityStatus().materials,initial-2);
 orders=createTailorOrders({...hook,saved:orders.snapshot()});
 assert.equal(orders.tick(at(42,{atShop:true})).ok,false);
 zara.plan.place='atelier';
 assert.equal(orders.tick(at(45,{atAtelier:true})).order.receivedAt,45*T);
 for(let m=46;m<=60;m++)orders.tick(at(m,{atAtelier:true}));
 assert.equal(orders.list()[0].status,'ready');
 assert.equal(orders.pickup(q.id,80*T).ok,false);
 assert.equal(player.snapshot().credits,90);
 near=true;
 assert.equal(orders.pickup(q.id,81*T).item.orderId,q.id);
 assert.equal(orders.pickup(q.id,82*T).duplicate,true);
 assert.equal(player.snapshot().credits,90-q.price);
 assert.deepEqual(director.journal().filter(r=>r.action.startsWith('tailor_')).map(r=>r.action),['tailor_sale','tailor_supplies']);
});

test('the public form in the in-game phone accepts a remote quote without waiving pickup',async()=>{
 const {readFile}=await import('node:fs/promises');
 const src=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const formSrc=src.slice(src.indexOf('function renderQuoteForm('),src.indexOf('const normalizePlayerRequest='));
 const fn=new Function('ctx','with(ctx){'+formSrc+';return {renderQuoteForm,renderTailorOrder};}');
 const fields={},navigation=[],host={items:[],append(...a){this.items.push(...a);}};
 function node(tag,text){
  const e={tag,text,value:'',children:[],append(...a){this.children.push(...a);}};
  Object.defineProperty(e,'id',{set(id){fields[id]=this;}});
  return e;
 }
 const ctx={life:{get:()=>({id:'zara',name:'Zara'}),minute:600},orderTime:()=>600*T,
  phoneContent:host,phoneStatus:'',residentWithinReach:()=>false,containsObviousSecret:()=>false,textEl:node,
  tailorOrders:createTailorOrders(),saveLife(){},renderPhone(){},npcName:()=> 'Zara',orderStamp:String,
  tailorStatuses:{quote:'Devis',ready:'Prêt'},artworkFigure:()=>node('figure','Croquis'),
  actionButton:(title,onclick)=>({tag:'button',title,onclick}),openCityPhone:(...a)=>navigation.push(a),$:s=>fields[s.slice(1)]};
 const {renderQuoteForm,renderTailorOrder}=fn(ctx);
 renderQuoteForm(ctx.life.get(),false);
 assert.equal(host.items.some(e=>e.tag==='form'),false);
 renderQuoteForm(ctx.life.get(),true);
 const form=host.items.find(e=>e.tag==='form');assert.ok(form);
 fields.tailorRequest.value='Foulard vert';form.onsubmit({preventDefault(){}});
 const [o]=ctx.tailorOrders.list();
 assert.deepEqual(navigation.at(-1),['orders',o.id]);
 assert.equal(o.channel,'vestiaire');
 const order=renderTailorOrder(o);
 order.children.find(e=>e.title?.startsWith('Accepter')).onclick();
 assert.equal(ctx.tailorOrders.list()[0].status,'supplies');
 const ready=renderTailorOrder({...o,status:'ready'});
 assert.equal(ready.children.find(e=>e.title?.startsWith('Payer')).disabled,true);
});
