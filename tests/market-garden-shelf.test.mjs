import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createInteriorRoom,stationClear} from '../interiors.mjs';
import {createPlayerShopOrders,drawMarketGardenShelf,MARKET_GARDEN_DISPLAY} from '../public/player-shop-orders.js';

function geometry(counts){
 const meshes=[];
 drawMarketGardenShelf({box:(...props)=>meshes.push(['box',...props]),cylinder:(...props)=>meshes.push(['cylinder',...props])},counts);
 return meshes;
}
test('stocked goods are distinct physical shapes within the stand; zero stock renders nothing',()=>{
 const shelf=MARKET_GARDEN_DISPLAY;
 const full=geometry({soil:8,feed:8});
 assert.equal(full.length,88);
 assert.deepEqual(geometry({soil:0,feed:0}),[]);
 assert.deepEqual(geometry({soil:-50,feed:1.2}),[]);
 assert.equal(geometry({soil:999999,feed:99999}).length,88);
 assert.ok(geometry({soil:1,feed:0}).every(t=>t[0]==='box'));
 assert.ok(geometry({soil:0,feed:1}).some(t=>t[0]==='cylinder'));
 for(const [type,x,y,z,w,h,d] of full){
  const halfX=type==='box'?w/2:w,halfZ=type==='box'?d/2:w;
  assert.ok(Math.abs(x-shelf.x)+halfX<=shelf.width/2);
  assert.ok(Math.abs(z-shelf.z)+halfZ<=shelf.depth/2);
  assert.ok(y-h/2>=shelf.y-.0001);
 }
});
test('purchase and delivery change the same shelf snapshot without mutating decorative samples',()=>{
 const saved=createPlayerShopOrders().snapshot();saved.stock['marche:terre_toit']=1;
 const s=createPlayerShopOrders({saved,known:id=>id==='aisha',isClerkAtCounter:()=>true,authorizeSupplier:()=>true,settlePurchase:()=>true});
 const item={venue:'marche',item:'terre_toit',clerk:'aisha',minute:700};
 assert.deepEqual(s.marketGardenShelf(),{soil:1,feed:4});
 const h=s.marketGardenShelf();h.soil=8;assert.equal(s.marketGardenShelf().soil,1);
 assert.ok(s.buy(item).ok);assert.deepEqual(s.marketGardenShelf(),{soil:0,feed:4});
 assert.equal(geometry(s.marketGardenShelf()).length,16);
 assert.ok(s.request(item).ok);
 for(let minute=700;minute<=724;minute++)s.advance({minute,active:true,getClerks:()=>['aisha']});
 assert.equal(s.journal().at(-1).type,'delivered');
 assert.deepEqual(s.marketGardenShelf(),{soil:4,feed:4});
 assert.equal(geometry(s.marketGardenShelf()).length,44);
});
test('the garden sign reuses the existing stand without blocking the cashier or aisle',()=>{
 const building={id:'test',name:'Marché'};
 const loc={type:'venue',venueId:'marche'};
 const plain=createInteriorRoom(building,loc,[],{}),styled=createInteriorRoom(building,loc,[],{foodStations:true});
 const tag=styled.signs.find(s=>s.text==='JARDINAGE');
 assert.ok(tag);
 assert.equal(tag.x,MARKET_GARDEN_DISPLAY.x);
 assert.equal(plain.signs.some(s=>s.text==='JARDINAGE'),false);
 assert.deepEqual(styled.colliders,plain.colliders);
 assert.ok(styled.activityStations.filter(s=>s.kinds.includes('work')).every(s=>stationClear(styled,s)));
 const client=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 assert.match(client,/if\(explore\.current\?\.venueId==='marche'&&playerShop\)drawMarketGardenShelf\(\{box,cylinder\},playerShop\.marketGardenShelf\(\)\)/);
});
