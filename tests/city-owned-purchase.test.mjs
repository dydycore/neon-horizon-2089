import test from 'node:test';
import assert from 'node:assert/strict';
import {createSurvival,createSurvivalState} from '../public/survival.js';

const context={sellerId:'nova',authorized:true};
const makePlayer=(credits=48)=>createSurvival({...createSurvivalState(),credits});

test('a valid purchase settles both balances and moves an actual crafted project once, without trust or time checks',()=>{
 const player=makePlayer(), before=player.snapshot();
 const seller={credits:35,item:'ordi_aurora'};
 const settle=(sellerId,itemId,price)=>{
  assert.equal(sellerId,'nova');assert.equal(itemId,seller.item);assert.equal(price,22);
  assert.equal(player.purchaseOwnedItem('lampe_assemblee',1,context,()=>true).status,'unavailable');
  seller.credits+=price;seller.item=null;return true;
 };
 assert.equal(player.purchaseOwnedItem(seller.item,22,context,settle).status,'purchased');
 assert.equal(seller.credits,57);assert.equal(seller.item,null);
 const after=player.snapshot();
 assert.deepEqual(after,{...before,credits:26,inventory:{...before.inventory,ordi_aurora:1}});
 assert.equal(player.purchaseOwnedItem('ordi_aurora',22,context,settle).status,'full');
});

test('out-of-range prices, remote, broke, and unavailable buyers/sellers cannot change either state',()=>{
 const player=makePlayer(),before=player.snapshot();let calls=0;
 const settle=()=>{calls++;return false;};
 for(const price of [0,-1,99999,2.2,'25',NaN,Infinity]){
  assert.equal(player.purchaseOwnedItem('lampe_assemblee',price,context,settle).status,'invalid_price');
 }
 assert.equal(player.purchaseOwnedItem('lampe_assemblee',20,{...context,authorized:false},settle).status,'away');
 assert.equal(player.purchaseOwnedItem('lampe_assemblee',49,context,settle).status,'insufficient_credits');
 assert.equal(player.purchaseOwnedItem('credits',1,context,settle).status,'unknown');
 assert.equal(calls,0);
 assert.equal(player.purchaseOwnedItem('lampe_assemblee',48,context,settle).status,'unavailable');
 assert.equal(calls,1);
 assert.deepEqual(player.snapshot(),before);
 assert.equal(player.purchaseOwnedItem('lampe_assemblee',48,context,()=>true).status,'purchased');
 assert.equal(player.snapshot().credits,0);
});
