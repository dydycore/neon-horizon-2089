import test from 'node:test';
import assert from 'node:assert/strict';
import {createEconomyView} from '../public/economy-observer.js';
import {createCityDirector} from '../public/city-director.js';

const people=[{id:'noor',name:'Noor',credits:40,xp:4,x:0,z:0,plan:{key:'am',kind:'work',place:'bar',label:'Tient le comptoir'}},
 {id:'sacha',name:'Sacha',credits:20,xp:3,x:0,z:1,plan:{key:'am',kind:'work',place:'bar',label:'Sert les boissons'}},
 {id:'tao',name:'Tao',credits:10,xp:2,x:0,z:2,plan:{key:'am',kind:'leisure',place:'bar'}}];
const catalog=place=>place==='bar'?{id:place,ownerId:'noor',operatorId:'noor',employees:['sacha']}:null;
const row=(action,npc,cost,minute,note='',receipt)=>({action,npc,cost,minute,note,...(receipt?{receipt}:{})});
const fake=(journal,overview={},reports={})=>({journal:()=>journal,overview:()=>overview,report:id=>reports[id]});

test('live controller records employer debit, guarantee payroll and accurately credits bar owner',()=>{
 const residents=structuredClone(people),[owner,worker,buyer]=residents;
 const director=createCityDirector({residents,resolveVenue:catalog});
 assert.equal(director.wage(worker,1031),true);
 assert.equal(director.serveBar({buyer:buyer.id,clerk:owner.id},1032),true);
 assert.equal(director.wage(owner,1033),true);
 const view=createEconomyView({director,residents,minute:1035});
 assert.deepEqual(view.ledger.map(r=>[r.action,r.amount,r.from.id,r.to.id,r.clerk?.id??null]),[
  ['wage',3,'city-treasury','noor',null],
  ['bar_drink',2,'tao','noor','noor'],
  ['wage',4,'noor','sacha',null]
 ]);
 assert.equal(view.balances.treasury,59997);
 assert.equal(view.balances.walletTotal,73);
 assert.equal(view.balances.combined,60070);
 assert.equal(view.stocks.food,349);
 const account=view.accounts.find(a=>a.id===owner.id);
 assert.equal(account.credits,41);assert.equal(account.salesRevenue,2);assert.equal(account.payrollPaid,4);
 const filtered=createEconomyView({director,residents,minute:1035,filter:{residentId:'noor',category:'wages'}});
 assert.equal(filtered.stats.matches,2);assert.equal(filtered.stats.volume,7);assert.equal(filtered.stats.knownVolume,7);
});
test('paired property buyer and seller entries reconcile exactly once; other money paths remain separate',()=>{
 const journal=[
  row('property_sale','noor',37,1503,'Vend sa résidence secondaire au Lot Nord à Sacha. Conserve son appartement principal.'),
  row('property','sacha',37,1503,'Achète la maison terminée au Lot Nord à Noor. Conserve son appartement comme résidence principale.'),
  row('craft_sale','tao',11,1502,'Cindy achète : une lampe.'),
  row('bar_drink','noor',6,1500,'Sert un ferment alcoolisé à Cindy au comptoir.'),
  row('shop_order','tao',3,1499,'Commande une livraison.'),
  row('wage','noor',7,1497,'Le fonds de garantie paie le quart : la trésorerie de Tao est trop basse.')
 ];
 const director=fake(journal),residents=people;
 const result=createEconomyView({director,residents,minute:1504});
 assert.equal(result.stats.matches,5);assert.equal(result.stats.volume,64);assert.equal(result.stats.unknownVolume,0);
 assert.deepEqual(result.ledger.map(r=>[r.from.id,r.to.id]),[
  ['sacha','noor'],['player','tao'],['player','noor'],['tao','city-treasury'],['city-treasury','noor']
 ]);
 const sellerOnly=createEconomyView({director:fake([journal[0]]),residents,minute:1504});
 assert.equal(sellerOnly.stats.volume,37);
 assert.equal(sellerOnly.ledger[0].from.id,'sacha');
});
test('missing or ambiguous sources remain unknown; never infer an employer from current job or a clerk',()=>{
 const journal=[
  row('wage','sacha',5,30,'Quart réglé par Alex · Garde le comptoir'),
  row('wage','noor',4,29,'Note héritée sans payeur enregistré.'),
  row('meal','sacha',3,28,'Un reçu absent ne permet pas de nommer la caisse.'),
  row('meal','sacha',5,27,'Achète un repas.',{place:'bar',ownerId:'regis',clerkId:'noor',units:1})
 ];
 const residents=[...people,{id:'alex_a',name:'Alex'},{id:'alex_b',name:'Alex'}];
 const result=createEconomyView({director:fake(journal,{food:0}),residents,minute:40});
 assert.equal(result.balances.treasury,null);assert.equal(result.balances.walletTotal,null);assert.equal(result.stocks.food,0);
 assert.equal(result.stats.knownVolume,0);assert.equal(result.stats.unknownVolume,17);
 assert.equal(result.ledger[0].from,null);assert.equal(result.ledger[3].to,null);assert.equal(result.ledger[3].clerk.id,'noor');
 assert.equal(createEconomyView({residents,minute:30}).stats.volume,null);
 assert.equal(createEconomyView({residents,minute:30}).stats.available,false);
});
test('filters use observed day and cap rows after filtering; nonfinancial detours and gifts cost nothing',()=>{
 const journal=[row('permit','noor',100,2880,'Future row'),
  row('detour','tao',0,1449),row('resident_gift','sacha',0,1448),row('bargain','noor',0,1447),
  row('shop_supply','tao',0,1446),row('permit','noor',5,1445),
  row('property','noor',0,1444),row('wage','sacha',4,1439,'Bloc de travail accompli : Rangement')];
 const director=fake(journal),residents=people;
 const today=createEconomyView({director,residents,minute:1449,limit:2,filter:{period:'today'}});
 assert.equal(today.stats.matches,4);assert.equal(today.stats.shown,2);assert.equal(today.stats.volume,5);
 assert.deepEqual(today.ledger.map(r=>r.action),['resident_gift','bargain']);
 const yesterday=createEconomyView({director,residents,minute:1449,filter:{period:'yesterday'}});
 assert.equal(yesterday.stats.matches,1);assert.equal(yesterday.stats.volume,4);
 assert.equal(yesterday.stats.lastMinute,1439);
});
test('stocks and accounts are newly projected objects, not references to authority',()=>{
 const residents=structuredClone(people);
 const original={treasury:15,food:11,materials:4,wares:{lampe:1},parts:{screen:2}};
 const report={id:'noor',credits:40,paid:10,spent:3,shopSales:8,shopPayroll:12};
 const director=fake([],original,{noor:report});
 const v=createEconomyView({director,residents,minute:40});v.stocks.wares.lampe=9;v.accounts[0].credits=99;
 assert.equal(original.wares.lampe,1);assert.equal(report.credits,40);
 assert.equal(v.balances.wallets,1);assert.equal(v.balances.walletTotal,null);
});

test('salary arrears keep the payer in the economy ledger',()=>{
 const director=fake([
  row('wage','sacha',4,120,'Rattrapage de salaire · Quart réglé par Noor · Sert les boissons'),
  row('wage','noor',3,119,'Rattrapage de salaire · Bloc de travail accompli : Accueil.')
 ]);
 const result=createEconomyView({director,residents:people,minute:125});
 assert.deepEqual(result.ledger.map(r=>[r.from.id,r.to.id]),[['noor','sacha'],['city-treasury','noor']]);
});
