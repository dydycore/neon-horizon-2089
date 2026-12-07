import test from 'node:test';
import assert from 'node:assert/strict';
import {createCivicOffices,validateCivicOffices,CINDY_JOB} from '../public/civic-offices.js';
import {createPlayerHousing,PLAYER_HOME_UNITS} from '../public/player-housing.js';
import {createSurvival} from '../public/survival.js';
import {buildInteriorCatalog,ensureSafeEntrances,createInteriorRoom} from '../interiors.mjs';
import {PLACES} from '../simulation.mjs';
const [studio,duplex,loft]=PLAYER_HOME_UNITS;
function harness({save,withAgent=false,wallet=300}={}){
 let payCount=0,wageCount=0,bank=50,agents=withAgent?{housing:'vega',jobs:'jade'}:{};
 const bag=createSurvival({version:2,credits:wallet,inventory:{banane:3,manteau:1,radio:1,pain:4}});
 const h=createPlayerHousing({saved:save?.housing,
  pay:amount=>bag.payFictionalOrder(amount,()=>{payCount++;bank+=amount;return true;}),
  moveBag:bag.moveBagItem});
 const o=createCivicOffices({saved:save?.civic,listUnits:h.view,getStaff:kind=>agents[kind],canPay:(price,wage)=>wage?bank>=wage:bag.view.credits>=price,
  acquire:h.acquire,relocate:h.relocate,
  cityWage:amount=>bag.receiveCivicWage(amount,()=>{if(bank<amount)return false;bank-=amount;wageCount++;return true;})});
 return {o,h,bag,get pays(){return payCount;},get wages(){return wageCount;},setAgents:v=>agents=v,save:()=>({housing:h.snapshot(),civic:o.snapshot()})};
}
const move=(h,id,bin,item,put=true)=>h.move({id,bin,item,put,minute:500,onSite:true});

test('T15: remote listing request, staffed visit key, exclusive reservation, payment and permanent access',()=>{
 const f=harness();
 assert.equal(f.o.requestVisit(studio.id,100).ok,true);
 assert.equal(f.o.reserve(studio.id,'buy',103,false).reason,'desk');
 f.o.tick({minute:102,active:true});assert.equal(f.o.canVisit(studio.id,102),false);
 assert.equal(f.h.canEnter(studio.id,102),false);
 f.setAgents({housing:'vega'});
 f.o.tick({minute:103,active:true});assert.equal(f.o.canVisit(studio.id,103),true);
 assert.equal(f.o.reserve(studio.id,'buy',104,true).reason,'visit');
 assert.equal(f.o.arrive(studio.id,105),true);
 assert.equal(f.o.reserve(studio.id,'buy',106,true).ok,true);
 assert.equal(f.o.reserve(studio.id,'rent',106,true).reason,'duplicate');
 assert.equal(f.o.finish(studio.id,'rent',106,true).reason,'reservation');
 assert.equal(f.o.finish(studio.id,'buy',107,false).reason,'desk');
 assert.equal(f.o.finish(studio.id,'buy',107,true).ok,true);
 assert.equal(f.o.finish(studio.id,'buy',107,true).reason,'reservation');
 assert.equal(f.pays,1);assert.equal(f.h.status(studio.id,107),'owned');assert.equal(f.o.primary,studio.id);
 const r=harness({save:f.save(),withAgent:true,wallet:f.bag.view.credits});
 assert.equal(r.o.finish(studio.id,'buy',107,true).reason,'reservation');assert.equal(r.pays,0);
 assert.equal(r.h.canEnter(studio.id,100000),true);assert.equal(r.o.journal().find(evt=>evt.type==='buy').cost,studio.price);
 assert.equal(validateCivicOffices(r.o.snapshot()),true);
});

test('T15: stale hold, expired temporary access and cancelled visit leave money untouched',()=>{
 const f=harness({withAgent:true});
 f.o.requestVisit(duplex.id,10);
 f.o.tick({minute:10,active:false});assert.equal(f.o.canVisit(duplex.id,10),false);
 f.o.tick({minute:10,active:true});f.o.arrive(duplex.id,12);f.o.reserve(duplex.id,'rent',15,true);
 assert.equal(f.o.finish(duplex.id,'rent',135,true).reason,'reservation');
 assert.equal(f.o.canVisit(duplex.id,1450),false);
 assert.equal(f.o.cancel(duplex.id,1451),true);assert.equal(f.pays,0);
 assert.equal(f.h.status(duplex.id,1451),'available');
});

test('T16: moving between actual different buildings is all-or-nothing and frees former paid rental access',()=>{
 const f=harness({withAgent:true});
 assert.notEqual(studio.buildingId,duplex.buildingId);
 for(const [unit,mode] of [[studio,'rent'],[duplex,'rent']])assert.equal(f.h.acquire(unit.id,mode,400).ok,true);
 for(const [bin,item] of [['fridge','banane'],['wardrobe','manteau'],['cabinet','radio']])assert.ok(move(f.h,studio.id,bin,item).ok);
 assert.equal(f.o.move(studio.id,duplex.id,501,false).reason,'desk');
 assert.equal(f.o.move(studio.id,duplex.id,501,true).ok,true);
 assert.equal(f.h.status(studio.id,501),'available');assert.equal(f.o.primary,duplex.id);
 const home=f.h.view(501).find(v=>v.id===duplex.id);
 assert.deepEqual(home.bins,{fridge:{banane:1},cabinet:{radio:1},wardrobe:{manteau:1}});
 assert.equal(f.o.move(studio.id,duplex.id,501,true).ok,false);
 const revived=harness({save:f.save()});assert.deepEqual(revived.h.view(501).find(v=>v.id===duplex.id).bins,home.bins);
});

test('T16: destination capacity failure does not delete any item or revoke the old key',()=>{
 const f=harness({withAgent:true});
 f.h.acquire(studio.id,'rent',400);f.h.acquire(duplex.id,'rent',400);
 for(let i=0;i<3;i++)assert.ok(move(f.h,duplex.id,'fridge','banane').ok);
 for(let i=0;i<4;i++)assert.ok(move(f.h,studio.id,'fridge','pain').ok);
 const before=f.h.snapshot();
 assert.equal(f.o.move(duplex.id,studio.id,500,true).reason,'capacity');
 assert.deepEqual(f.h.snapshot(),before);
 assert.ok(f.h.canEnter(duplex.id,500));
});

test('T17: no offer without demonstrated practical skill, refusal respected, physical night job pays once',()=>{
 const f=harness({withAgent:true});
 assert.ok(f.o.apply(800).ok);
 assert.equal(f.o.trial({minute:801,onSite:true,proof:'mix'}).reason,'practice');
 assert.equal(f.o.trial({minute:802,onSite:false,proof:'separate-check-lot'}).reason,'desk');
 assert.ok(f.o.trial({minute:803,onSite:true,proof:'separate-check-lot'}).ok);
 assert.equal(f.o.decide({minute:804,onSite:true,accept:false}).ok,true);
 assert.equal(f.o.job.phase,'declined');assert.ok(f.o.apply(805).ok);
 assert.ok(f.o.trial({minute:806,onSite:true,proof:'separate-check-lot'}).ok);
 const signed=f.o.decide({minute:807,onSite:true,accept:true});assert.ok(signed.ok);assert.equal(signed.start,1440+CINDY_JOB.start);
 const start=signed.start;
 for(let m=start-30;m<start+20;m++)f.o.tick({minute:m,active:true,onShift:false});
 assert.equal(f.o.collect(start+20,true,'stock-count-verified').reason,'shift');
 for(let m=start+20;m<=start+40;m++)f.o.tick({minute:m,active:true,onShift:true});
 assert.equal(f.o.collect(start+40,true,'mix').reason,'practice');
 assert.equal(f.o.collect(start+40,true,'stock-count-verified').wage,CINDY_JOB.wage);
 assert.equal(f.o.collect(start+40,true,'stock-count-verified').reason,'shift');assert.equal(f.wages,1);
 const r=harness({save:f.save(),withAgent:true,wallet:f.bag.view.credits});
 for(let m=start+42;m<=start+63;m++)r.o.tick({minute:m,active:true,onShift:true});
 assert.equal(r.o.collect(start+63,true,'stock-count-verified').reason,'shift');assert.equal(r.wages,0);
});

test('T18: no absent advisor, absent tutor, offline or accelerated skip can mint a key, offer or wage',()=>{
 const f=harness();
 f.o.requestVisit(loft.id,100);for(let m=101;m<250;m++)f.o.tick({minute:m,active:true});
 assert.equal(f.o.canVisit(loft.id,249),false);
 f.o.apply(500);assert.equal(f.o.trial({minute:501,onSite:true,proof:'separate-check-lot'}).reason,'desk');
 f.setAgents({jobs:'uma'});assert.ok(f.o.trial({minute:502,onSite:true,proof:'separate-check-lot'}).ok);
 const signed=f.o.decide({minute:503,onSite:true,accept:true});
 for(let m=signed.start;m<=signed.start+24;m++)f.o.tick({minute:m,active:true,onShift:true});
 assert.equal(f.o.job.workMinutes,0);
 f.setAgents({housing:'vega'});f.o.tick({minute:signed.start+25,active:true,onShift:true});
 f.o.tick({minute:signed.start+50,active:false,onShift:true});f.o.tick({minute:signed.start+80,active:true,onShift:true});
 assert.equal(f.o.collect(signed.start+80,true,'stock-count-verified').reason,'shift');assert.equal(f.wages,0);
});

test('both civic counters are modelled physical spots in addressed live venues',()=>{
 const input=[{x:16,z:-43,w:9,d:7,h:20},{x:16,z:-61,w:9,d:7,h:21}];
 const catalog=ensureSafeEntrances(buildInteriorCatalog(input,[],PLACES,{streetFrontages:true}));
 for(const [id,office] of [['place','housing'],['ecole','jobs']]){
  const b=catalog.buildings.find(x=>x.venueIds.includes(id));assert.ok(b?.address);
  const room=createInteriorRoom(b,{type:'venue',venueId:id},[]);
  const marker=room.hotspots.find(x=>x.kind==='civic-office'&&x.office===office);assert.ok(marker);
  assert.ok(room.colliders.every(x=>!(Math.abs(x.x-marker.x)<x.w/2&&Math.abs(x.z-marker.z)<x.d/2)));
 }
});

test('manual lease renewal is guarded against stale confirmations and leaves a receipt',()=>{
 const f=harness({withAgent:true});const paid=f.h.acquire(studio.id,'rent',100);assert.ok(paid.ok);
 assert.equal(f.o.renew(studio.id,paid.until,102,false).reason,'desk');
 assert.ok(f.o.renew(studio.id,paid.until,102,true).ok);
 assert.equal(f.o.renew(studio.id,paid.until,102,true).reason,'reservation');
 assert.equal(f.pays,2);assert.equal(f.o.journal().find(x=>x.type==='rent').cost,studio.rent);
 assert.equal(f.h.view(300)[0].until,paid.until+7*1440);
});

test('an on-site visitor can collect an immediate key only from the staffed desk, with no charge',()=>{
 const f=harness();
 assert.equal(f.o.requestVisit(studio.id,100,true).ready,false);
 f.setAgents({housing:'vega'});
 assert.equal(f.o.requestVisit(studio.id,101,false).ready,false);
 assert.equal(f.o.requestVisit(studio.id,101,true).ready,true);
 assert.equal(f.o.requestVisit(studio.id,101,true).ready,true);
 assert.equal(f.o.journal().filter(row=>row.type==='visit').length,1);
 assert.equal(f.o.canVisit(studio.id,101),true);
 assert.equal(f.o.arrive(studio.id,102),true);
 assert.equal(f.o.arrive(studio.id,102),false);
 assert.equal(f.h.status(studio.id,102),'available');
 assert.equal(f.h.canEnter(studio.id,102),false);
 assert.equal(f.pays,0);
 assert.equal(f.o.canVisit(duplex.id,102),false);
 assert.equal(f.o.canVisit(studio.id,1541),false);
});

test('the refuge shift view distinguishes unavailable, waiting, working and already paid after reload',()=>{
 const f=harness({withAgent:true});f.o.apply(800);f.o.trial({minute:801,onSite:true,proof:'separate-check-lot'});
 const {start}=f.o.decide({minute:802,onSite:true,accept:true});
 const view=(m,onSite=true)=>f.o.shiftView?.(m,onSite);
 assert.deepEqual(view(start-1),{state:'closed',minutes:0});
 f.setAgents({jobs:'jade',housing:null});assert.deepEqual(view(start),{state:'waiting',minutes:0});
 f.setAgents({jobs:'jade',housing:'vega'});assert.deepEqual(view(start,false),{state:'offsite',minutes:0});
 assert.deepEqual(view(start),{state:'ready',minutes:0});
 for(let m=start;m<=start+20;m++)f.o.tick({minute:m,active:true,onShift:true});
 assert.deepEqual(view(start+20),{state:'working',minutes:20});
 assert.ok(f.o.collect(start+20,true,'stock-count-verified').ok);
 assert.deepEqual(view(start+20),{state:'paid',minutes:0});
 const r=harness({save:f.save(),withAgent:true,wallet:f.bag.view.credits});
 assert.deepEqual(r.o.shiftView(start+21,true),{state:'paid',minutes:0});
 assert.equal(r.o.collect(start+21,true,'stock-count-verified').ok,false);
 assert.equal(r.wages,0);
});

test('a repeated visit request cannot erase a still-valid reservation after the visit key expires',()=>{
 const f=harness({withAgent:true});
 assert.ok(f.o.requestVisit(studio.id,100,true).ready);
 assert.ok(f.o.arrive(studio.id,1530));
 const hold=f.o.reserve(studio.id,'rent',1535,true);assert.ok(hold.ok);
 const again=harness({save:f.save(),withAgent:true,wallet:f.bag.view.credits});
 assert.equal(again.o.canVisit(studio.id,1540),false);
 const before=again.o.housing(studio.id);
 const request=again.o.requestVisit(studio.id,1541,true);
 assert.deepEqual(request,{ok:false,reason:'active-reservation'});
 assert.deepEqual(again.o.housing(studio.id),before);
 assert.equal(again.o.canVisit(studio.id,1541),false);
 assert.equal(again.o.journal().filter(e=>e.type==='visit').length,1);
 assert.equal(again.pays,0);
 assert.ok(again.o.finish(studio.id,'rent',1545,true).ok);
 assert.equal(again.o.finish(studio.id,'rent',1545,true).ok,false);
 assert.equal(again.pays,1);
});
