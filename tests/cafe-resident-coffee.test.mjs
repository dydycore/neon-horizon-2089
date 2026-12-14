import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityDirector,validateDirectorSave} from '../public/city-director.js';
import {createCafeDishes,commitSeatedCafeCoffee} from '../public/cafe-dishes.js';
import {createCityWater} from '../public/city-water.js';

test('un café réellement payé génère une seule tasse, rinçable avec une deuxième unité d’eau',()=>{
 const guest={id:'iris',x:1,z:0,credits:20,energy:70,toilet:40,plan:{key:'visit',kind:'leisure',place:'cafe'}};
 const clerk={id:'oscar',x:0,z:0,credits:21,plan:{key:'work',kind:'work',place:'cafe'}};
 let open=true,beans=2,m=602,d=createCafeDishes(),w=createCityWater({version:1,raw:0,potable:2,drinks:[]});
 const opts={residents:[guest,clerk],resolveVenue:()=>({ownerId:'oscar',operatorId:'oscar'}),venueOpenAt:()=>open};
 let city=createCityDirector(opts);
 const serve=(who='oscar')=>{
  const served=commitSeatedCafeCoffee({water:w,dishes:d,beans,settle:()=>city.settleResidentCafe('iris',who,m,m+.11)});
  if(served)beans--;return served;
 };
 guest.credits=9;assert.equal(serve(),false);
 assert.equal(city.residentDrinkCue('iris',m+.11),null,'no visible cup before a real payment');
 guest.credits=20;open=false;assert.equal(serve(),false);
 open=true;assert.equal(serve('iris'),false);
 guest.walking=true;assert.equal(serve(),false);guest.walking=false;
 assert.equal(w.view().potable,2);assert.equal(guest.credits,20);assert.equal(d.view().dirty,0);
 assert.ok(serve());assert.equal(w.view().potable,1);assert.equal(beans,1);assert.equal(d.view().dirty,1);assert.equal(guest.credits,16);assert.equal(clerk.credits,25);
 assert.equal(city.residentDrinkCue('iris',m+.09),null);
 assert.deepEqual(city.residentDrinkCue('iris',m+.2),{place:'cafe',key:'visit'});
 assert.equal(city.residentDrinkCue('iris',m+.36),null);
 guest.plan={...guest.plan,key:'later'};assert.equal(city.residentDrinkCue('iris',m+.2),null);
 guest.plan={...guest.plan,key:'visit'};
 assert.equal(city.journal()[0].action,'cafe_coffee');
 assert.equal(city.journal()[0].receipt.clerkId,'oscar');
 const save=city.snapshot();assert.ok(validateDirectorSave(save,id=>["iris","oscar"].includes(id)));
 city=createCityDirector({...opts,saved:save});d=createCafeDishes(d.snapshot());w=createCityWater(w.snapshot());
 assert.equal(city.residentDrinkCue('iris',m+.2),null,'no visual replay after reload');
 assert.equal(serve(),false,'une même tasse ne peut pas donner lieu à un second achat après rechargement');
 for(let i=0;i<6;i++)d.advance({seconds:.5,active:true,atSink:{id:'oscar',stationId:'cafe:10'},minute:m,draw:commit=>w.draw('lavabo',commit)});
 assert.equal(w.view().potable,0);assert.equal(d.view().washed,1);assert.equal(d.view().dirty,0);
 assert.equal(serve(),false);assert.equal(guest.credits,16);
});

test('switching plans at the same seat cancels the old coffee before any debit',async()=>{
 const {readFile}=await import('node:fs/promises');
 const src=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const body=src.slice(src.indexOf('function cafeGuestAtSeat('),src.indexOf('function drawCafeMachine('));
 const buyer={id:'iris',credits:20,x:1,z:0,activityStationId:'cafe:6',activityPose:'sit-social',
  motionPhase:'active',plan:{key:'first-pause',kind:'leisure',place:'cafe'}};
 const clerk={id:'oscar',credits:21,x:0,z:0,plan:{key:'shift',kind:'work',place:'cafe'}};
 const cityDirector=createCityDirector({residents:[buyer,clerk],resolveVenue:()=>({ownerId:'oscar',operatorId:'oscar'}),venueOpenAt:()=>true});
 const seats=[{id:'cafe:6',x:1,z:0,seatHeight:.5}];
 const explore={current:{venueId:'cafe'},cafeCoffeeScene:()=>({actors:[buyer],stations:seats})};
 const cityWater=createCityWater({version:1,raw:0,potable:2,drinks:[]}),cafeDishes=createCafeDishes();
 const entries=[],daybook={record:e=>entries.push(e)};
 const run=new Function('explore','cityDirector','cityWater','cafeDishes','commitSeatedCafeCoffee','daybook',
  'let cafeBeans=2,cafeBrew=null,cafeResidentPoll=0;const started=true,worldSession={owned:true},document={hidden:false},life={minute:602};'+
  'const $=()=>null,cafeMachineWorker=()=>"oscar",saveLife=()=>{};'+body+';return {advanceCafeCoffee,get brew(){return cafeBrew}};')(
  explore,cityDirector,cityWater,cafeDishes,commitSeatedCafeCoffee,daybook);
 const advance=n=>{for(let i=0;i<n;i++)run.advanceCafeCoffee(.2);};
 advance(25);
 assert.equal(run.brew.buyer,'iris');assert.equal(buyer.credits,20);
 explore.current={venueId:'galerie'}; // Leaving the café does not cancel or prevent a real customer's next order.
 buyer.plan={...buyer.plan,kind:'meal',key:'later-visit'};
 advance(3);
 assert.equal(buyer.credits,20);assert.equal(cityWater.view().potable,2);assert.equal(cafeDishes.view().dirty,0);
 assert.equal(entries.length,0);
 advance(31);
 assert.equal(buyer.credits,16);assert.equal(cityWater.view().potable,1);assert.equal(cafeDishes.view().dirty,1);
 assert.equal(entries.length,1);assert.equal(cityDirector.journal().filter(e=>e.action==='cafe_coffee').length,1);
});
