import test from 'node:test';
import assert from 'node:assert/strict';
import {createTailorOrders,designTailorGarment,sketchTailorDesign,TAILOR_SUPPLIES} from '../public/tailor-orders.js';
const min=60000;
const now=6*60*min;
const maker='zara';
function walk(t, start, minutes, where={}){
  for(let i=0;i<=minutes;i++)t.tick({now:start+i*min,npcId:maker,active:true,atAtelier:true,...where});
}

test('actual supply sale, in-place work, one readiness event, paid pickup and verified save',()=>{
  let stock=15,makerCredits=45,playerCredits=100,notices=0;
  const events=[],items=[];
  const hooks={
    buySupplies(o){
      const quantity=o.supplies.reduce((n,s)=>n+s.quantity,0);
      if(stock<quantity||makerCredits<o.materialCost)return false;
      stock-=quantity;makerCredits-=o.materialCost;return true;
    },
    settlePickup(o,item){
      if(playerCredits<o.price||items.some(i=>i.id===item.id))return false;
      playerCredits-=o.price;makerCredits+=o.price;items.push(item);return true;
    },
    onReady(){notices++;},onEvent(e){events.push(e.type);}
  };
  let t=createTailorOrders(hooks);
  const {order:o}=t.quote({npcId:maker,request:'Une veste lumineuse violette pour la scène',now});
  assert.deepEqual(o.design,{kind:'veste',palette:'iris',finish:'lueur'});
  assert.equal(o.materialCost,o.supplies.reduce((n,s)=>n+TAILOR_SUPPLIES[s.id].unitCost*s.quantity,0));
  assert.equal(o.dueAt,now+(45+25)*min);
  assert.equal(t.pickup(o.id,now).reason,'state');
  assert.equal(t.wearable(o.id),false);
  assert(t.accept(o.id,now).ok);
  assert.equal(t.route(maker),'shop');
  assert.equal(t.tick({now,active:true,npcId:maker,atAtelier:true}).reason,'shop');
  assert.equal(stock,15);
  assert(t.tick({now:now+5*min,active:true,npcId:maker,atShop:true}).ok);
  assert.equal(stock,11);
  assert.equal(t.route(maker),'atelier');
  walk(t,now+10*min,10);
  assert.equal(t.list()[0].workMs,10*min);
  t=createTailorOrders({...hooks,saved:t.snapshot()});
  walk(t,now+35*min,14);
  assert.equal(t.list()[0].workMs,24*min);
  assert.equal(t.list()[0].status,'sewing');
  walk(t,now+50*min,3);
  assert.equal(t.list()[0].status,'ready');
  assert.equal(notices,1);
  assert.equal(t.route(maker),null);
  assert.equal(t.wearable(o.id),false,'ready is not owned');
  assert(t.pickup(o.id,now+53*min).ok);
  assert.equal(t.wearable(o.id),true);
  assert.equal(t.wearable('arbitrary'),false);
  const retry=t.pickup(o.id,now+53*min);
  assert.equal(retry.ok,true);assert.equal(retry.duplicate,true);assert.equal(retry.order.id,o.id);assert.equal(retry.item,undefined);
  let lateCommits=0;
  const reloaded=createTailorOrders({saved:JSON.parse(JSON.stringify(t.snapshot())),settlePickup:()=>{lateCommits++;return true;}});
  assert.equal(reloaded.wearable(o.id),true);
  const late=reloaded.pickup(o.id,now+90*min);
  assert.deepEqual(late,retry);
  assert.equal(lateCommits,0);
  assert.equal(reloaded.pickup(o.id,now+min).reason,'clock');
  assert.equal(items.length,1);
  assert.equal(makerCredits,45-o.materialCost+o.price);
  assert.equal(playerCredits,100-o.price);
  assert.equal(items[0].image,o.image);
  assert.equal(createTailorOrders({saved:t.snapshot()}).list()[0].status,'completed');
  assert.deepEqual(events,['quote','accepted','supplies-bought','sewing','ready','completed']);
});

test('requires sufficient stock and credits, avoids duplicate settlement, and skips time away',()=>{
  let allowed=false,attempts=0;
  const t=createTailorOrders({buySupplies(){attempts++;return allowed;},settlePickup(){return false;}});
  const o=t.quote({request:'foulard noir',now}).order;
  t.accept(o.id,now);
  const tick=(at,extra)=>t.tick({now:at,active:true,npcId:maker,...extra});
  assert.equal(tick(now,{active:false,atShop:true}).reason,'inactive');
  assert.equal(tick(now,{atShop:true}).reason,'supplies');
  assert.equal(tick(now+min,{atShop:true}).reason,'retry');
  assert.equal(attempts,1);
  allowed=true;
  assert(tick(now+5*min,{atShop:true}).ok);
  walk(t,now+6*min,2);
  tick(now+9*min,{active:false,atAtelier:true});
  walk(t,now+80*min,2);
  assert.equal(t.list()[0].status,'sewing');
  assert.equal(t.list()[0].workMs,4*min);
  walk(t,now+83*min,10);
  assert.equal(t.list()[0].status,'ready');
  assert.equal(t.pickup(o.id,now+100*min).reason,'payment');
  assert.equal(t.list()[0].status,'ready');
  assert.equal(attempts,2);
});

test('accepts a negotiated estimate, limits each maker and rejects bogus saved order states',()=>{
  const t=createTailorOrders();
  assert.equal(t.quote({now,npcId:'kael',request:'manteau'}).reason,'maker');
  assert.equal(t.quote({now,request:'manteau',requestedDueAt:now+min}).reason,'deadline');
  assert.equal(t.quote({now,request:'manteau',requestedDueAt:now+8*24*60*min}).reason,'deadline');
  const dueAt=now+24*60*min;
  const a=t.quote({now,request:'manteau',requestedDueAt:dueAt}).order;
  const b=t.quote({now,request:'robe',npcId:'cora'}).order;
  assert.equal(a.dueAt,dueAt);
  assert(t.accept(a.id,now).ok);
  assert(t.accept(b.id,now).ok);
  assert.equal(t.quote({now,request:'une robe'}).reason,'busy');
  const c=t.quote({now,request:'pantalon',npcId:'emma'}).order;
  assert.equal(t.accept(c.id,c.dueAt).reason,'expired');
  const saved=t.snapshot();
  saved.orders[0].price=-2;
  saved.orders[0].image='javascript:steal()';
  saved.orders[1].readyAt=now+min;
  const restored=createTailorOrders({saved}).list();
  assert.equal(restored.length,2);
  assert.equal(restored[0].price,a.price);
  assert.equal(restored[0].image,a.image);
  assert.equal(designTailorGarment('<script>alert(1)</script> robe').kind,'robe');
  assert.equal(sketchTailorDesign({kind:'robe',palette:'"><script>',finish:'mat'}),'');
  const image=decodeURIComponent(sketchTailorDesign(designTailorGarment('<a href="remote">robe</a>')));
  assert(!image.includes('href'));
  assert(!image.includes('<a '));
});
