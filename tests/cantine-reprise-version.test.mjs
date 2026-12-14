import test from 'node:test';
import assert from 'node:assert/strict';
import {canResumeReleaseSave} from '../public/save-transfer.js';

const fruit={id:'banane-region:745:1:5',grower:'finn',dispatchedAt:804,left:0,carrier:'hugo',moved:true,
 receivedAt:null,receivedBy:null,preparedAt:null,preparedBy:null,servedAt:null,buyerId:null,clerkId:null,lockerAt:914};
const crate={site:'cantine',minute:609,remaining:0,reason:'Commande de Tao pour Alba.',pickedAt:728,moved:true,carrier:'hugo',depositedAt:914};
const order={site:'cantine',actor:'alba',minute:609,reason:crate.reason,type:'shop_order'};
const state=(minute,lot,orders=[crate],events=[order])=>({version:1,minute,
 residents:['romy','alba','tao','miko','hugo','finn'].map(id=>({id})),
 cityFoodChain:{version:3,lots:lot?[lot]:[]},citySupply:{version:1,media:6,wear:0,visits:{},orders,events}});

test('une relève de version refuse de perdre, redonner ou avancer un dépôt sans preuve',()=>{
 const from=state(927,fruit);
 assert.equal(canResumeReleaseSave(from),true);
 assert.equal(canResumeReleaseSave(from,from),true);
 assert.equal(canResumeReleaseSave(state(927,null),from),false);
 const held={...fruit};delete held.lockerAt;
 assert.equal(canResumeReleaseSave(state(927,held),from),false);
 assert.equal(canResumeReleaseSave(state(927,fruit,[]),from),false);
 const unparked={...crate};delete unparked.depositedAt;
 assert.equal(canResumeReleaseSave(state(927,fruit,[unparked]),from),false);
 const withoutSupply={...from};delete withoutSupply.citySupply;
 assert.equal(canResumeReleaseSave(withoutSupply,from),false);
 const received={...fruit,receivedAt:1086,receivedBy:'alba',left:8};
 assert.equal(canResumeReleaseSave(state(1090,received,[],[order,{...order,minute:1086,type:'shop_supply'}]),from),true);
});

test('un bol vendu depuis le casier reste vendu au même PNJ et à la même heure',()=>{
 const ready={...fruit,receivedAt:1086,receivedBy:'alba',preparedAt:1117,preparedBy:'alba'};
 const sold={...ready,servedAt:1207,buyerId:'romy',clerkId:'alba'};
 const receipt={...order,minute:1086,type:'shop_supply'};
 const after=state(1215,sold,[],[order,receipt]);
 assert.equal(canResumeReleaseSave(after,state(1120,ready,[],[order,receipt])),true);
 assert.equal(canResumeReleaseSave(after,after),true);
 assert.equal(canResumeReleaseSave(state(1215,ready,[],[order,receipt]),after),false);
 assert.equal(canResumeReleaseSave(state(1215,{...sold,buyerId:'tao'},[],[order,receipt]),after),false);
 assert.equal(canResumeReleaseSave(state(1215,null,[],[order,receipt]),after),false);
});
