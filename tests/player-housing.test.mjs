import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlayerHousing,validatePlayerHousing,PLAYER_HOME_UNITS,playerStorageFor} from '../public/player-housing.js';
import {createSurvival,createSurvivalState,SURVIVAL_PRODUCTS} from '../public/survival.js';
import {parseYouTubeVideo} from '../public/aurora-tv.js';
test('six apartments debit real fictional credits, and rents do not silently extend',()=>{
 const survival=createSurvival({...createSurvivalState(),credits:100}),received=[];
 const player=createPlayerHousing({pay:(cost,data)=>survival.payFictionalOrder(cost,()=>{received.push(data);return true;})});
 const first=PLAYER_HOME_UNITS[0];
 assert.equal(player.view(100).length,6);assert.equal(player.canEnter(first.id,100),false);
 const rent=player.acquire(first.id,'rent',100);assert.equal(rent.until,100+7*1440);
 assert.equal(survival.view.credits,94);assert.equal(player.status(first.id,100),'rented');
 assert.equal(player.status(first.id,rent.until),'expired');assert.equal(survival.view.credits,94);
 assert.equal(player.acquire(PLAYER_HOME_UNITS[4].id,'buy',102).ok,false);
 assert.equal(player.acquire(first.id,'buy',102).ok,true);assert.equal(player.status(first.id,99e5),'owned');
 assert.equal(received.length,2);assert.equal(validatePlayerHousing(player.snapshot()),true);
});
test('food, apparel, and electronics transfer exactly once into distinct physical containers',()=>{
 const survival=createSurvival({...createSurvivalState(),credits:100,inventory:{banane:1,pain:1,manteau:1,radio:1}});
 const player=createPlayerHousing({pay:()=>true,moveBag:survival.moveBagItem}); const {id}=PLAYER_HOME_UNITS[0];
 assert.ok(player.acquire(id,'rent',100).ok);
 const move=(bin,item,put,minute=110,onSite=true)=>player.move({id,bin,item,put,minute,onSite});
 assert.equal(move('fridge','manteau',true).ok,false);assert.equal(move('fridge','banane',true,110,false).ok,false);
 for(const [bin,item]of [['fridge','banane'],['wardrobe','manteau'],['cabinet','radio']])assert.ok(move(bin,item,true).ok);
 assert.equal(survival.view.inventory.banane,0);assert.equal(move('fridge','banane',true).ok,false);
 assert.equal(player.view(110)[0].bins.fridge.banane,1);assert.equal(player.view(110)[0].bins.wardrobe.manteau,1);
 assert.equal(move('fridge','pain',true,10181).ok,false);
 assert.equal(move('fridge','banane',false,10181).ok,true);
 assert.equal(move('fridge','banane',false,10181).ok,false);
 assert.equal(survival.view.inventory.banane,1);
 assert.equal(validatePlayerHousing(player.snapshot()),true);
});
test('YouTube links produce only a privacy-enhanced, normalized player URL',()=>{
 const id='abcde_f12-3';
 for(const url of ['https://youtu.be/'+id,'https://www.youtube.com/watch?v='+id+'&list=ignored','https://www.youtube.com/shorts/'+id,'https://m.youtube.com/live/'+id]){
  const out=parseYouTubeVideo(url);assert.equal(out.id,id);assert.equal(new URL(out.embed).hostname,'www.youtube-nocookie.com');
  assert.equal(out.embed.includes('ignored'),false);
 }
 for(const url of ['javascript:alert(1)','https://youtube.com.example.net/watch?v='+id,'https://fake@youtube.com/watch?v='+id,'https://youtu.be/'+id+'/other','http://youtube.com/watch?v='+id,'https://youtube.com/watch?v=<script>']) assert.equal(parseYouTubeVideo(url),null);
});

test('the Régie starts with two real, differently priced and sized listings in each of three categories',()=>{
 const leases=createPlayerHousing({pay:()=>true}),units=leases.view(780);
 for(const tier of ['essential','comfort','premium']){
  const pair=units.filter(u=>u.tier===tier);
  assert.equal(pair.length,2);
  for(const key of ['style','rent','price','layoutScale','cabinet'])assert.notEqual(pair[0][key],pair[1][key]);
 }
 assert.ok(units.every(u=>u.status==='available'));
 for(const u of units)assert.ok(leases.acquire(u.id,'rent',780).ok);
 const loaded=createPlayerHousing({saved:leases.snapshot()});
 assert.equal(loaded.view(780).filter(u=>u.status==='rented').length,6);
});

test('takeout bowls and roof fruit can be put in the fridge and recovered after a save',()=>{
 const food=SURVIVAL_PRODUCTS.filter(p=>p.effects.food>0);
 for(const p of food)assert.equal(playerStorageFor(p.id),'fridge',p.id);
 assert.equal(playerStorageFor('cafe_aurora'),null,'the hot reusable cup has its own service flow');
 const survival=createSurvival({...createSurvivalState(),credits:100});
 const first=PLAYER_HOME_UNITS[0];
 const deps={pay:()=>true,moveBag:survival.moveBagItem};
 let home=createPlayerHousing(deps);
 assert.ok(home.acquire(first.id,'rent',600).ok);
 const takeout=['repas_marche','repas_jardin','repas_azur','fruit_toit','baie_azur'];
 const put=(item,store)=>home.move({id:first.id,bin:'fridge',item,put:store,minute:610,onSite:true});
 for(const item of takeout){
  const p=SURVIVAL_PRODUCTS.find(p=>p.id===item);let receipts=0;
  assert.ok(survival.buyRetailItem(item,1,p.price,()=>{receipts++;return true;}));
  assert.equal(receipts,1);
  assert.ok(put(item,true).ok);assert.equal(survival.inventoryCount(item),0);
 }
 assert.ok(validatePlayerHousing(home.snapshot()));
 home=createPlayerHousing({...deps,saved:JSON.parse(JSON.stringify(home.snapshot()))});
 assert.deepEqual(home.view(610)[0].bins.fridge,Object.fromEntries(takeout.map(id=>[id,1])));
 for(const item of takeout){assert.ok(put(item,false).ok);assert.equal(put(item,false).ok,false);assert.equal(survival.inventoryCount(item),1);}
 assert.deepEqual(home.view(610)[0].bins.fridge,{});
});
