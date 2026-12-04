import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {characters} from '../characters.mjs';
import {createLifeSimulation,lifePlan,LIFE_PROFILES,PLACES} from '../simulation.mjs';
import {buildServiceCatalog,getVenueServiceStatus} from '../services.mjs';
import {createCityDaybook} from '../public/city-daybook.js';
import {createCityPlayerRequests} from '../public/city-player-requests.js';
import {createCityOutings} from '../public/city-outings.js';
import {nextConversationWindow} from '../public/resident-availability.js';

const DAY=1440,MONTH=30*DAY,cast=characters.map(x=>x.id);
const opts={openAvenue:true,pocketVisits:true,minutesPerSecond:1/60,offlineCatchUp:false};
const pos=p=>[p.place,p.kind,p.pocketPark,p.streetPoint?.x,p.streetPoint?.z].join(':');

test('every game minute for 50 residents across 30 days: no ambiguous destination, unmatched fixed rendezvous or wrong rostered work',t=>{
 const life=createLifeSimulation(characters,null,0,opts);
 const service=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const staffed=Object.values(service).flatMap(v=>v.roster.map(r=>[cast.indexOf(r.npcId),v.id,r.blocks]));
 const expected=Array.from({length:DAY},()=>[]);
 for(const [idx,venue,blocks] of staffed)for(const b of blocks)for(let dt=0;dt<b.duration;dt++){
  expected[(b.start+dt)%DAY].push([idx,venue]);
 }
 const ix=new Map(cast.map((id,i)=>[id,i]));let prev=[],shiftChecks=0,pairChecks=0,midnightChecks=0;
 for(let m=0;m<MONTH;m++){
  const row=cast.map(id=>life.calendarPlan(id,m)),local=m%DAY;
  for(let i=0;i<row.length;i++){
   const p=row[i],q=prev[i];
   if(q?.key===p.key&&pos(q)!==pos(p))assert.fail('Ambiguous route for '+cast[i]+' at '+m);
   if(p.meetingId){
    if(p.meetingId!==row[ix.get(p.companionId)]?.meetingId||p.place!==row[ix.get(p.companionId)]?.place)assert.fail('Unmatched calendar visit for '+cast[i]+' at '+m);
    pairChecks++;
   }
   if(q&&local===0){assert.ok(p.key&&p.place);midnightChecks++;}
  }
  for(const [i,venue] of expected[local]){
   const p=row[i];
   if(p.kind!=='work'||p.place!==venue||p.outdoor)assert.fail('Desk '+venue+' has the wrong roster for '+cast[i]+' at '+m);
   shiftChecks++;
  }
  prev=row;
 }
 assert.equal(cast.length,50);assert.ok(pairChecks>10000&&shiftChecks>250000&&midnightChecks===29*50);
 t.diagnostic(JSON.stringify({residentMinutes:cast.length*MONTH,rosteredWorkerMinutes:shiftChecks,pairedVisitMinutes:pairChecks,midnightTransitions:midnightChecks}));
});

test('minute boundaries, settled plans, location reporting and storefront presence stay separate',()=>{
 const life=createLifeSimulation(characters,null,0,opts);
 const atA=life.calendarPlan('tao',915),atB=life.calendarPlan('tao',916);
 assert.notEqual(atA.key,atB.key);assert.equal(atA.pocketPark,'east-resonance');assert.equal(atB.pocketPark,undefined);
 const r=life.get('tao');
 life.alignClock(915);assert.equal(r.plan.key,atA.key);
 life.alignClock(916);assert.equal(r.plan.key,atB.key);
 const actor={id:'noor',plan:{key:'late',kind:'work',place:'bar'},route:[]};
 const nextPlan=(_,m)=>m<1440?actor.plan:m<1442?{key:'short',kind:'social',place:'jardin',pocketPark:'west-mist'}:m<1467?actor.plan:{key:'break',kind:'meal',place:'home'};
 const daybook=createCityDaybook({residents:[actor],planAt:nextPlan});
 const state=daybook.report('noor',{minute:1439.95,presence:()=>({kind:'street',label:'Dans la rue'})});
 assert.equal(state.next.activity.minute,1440);assert.equal(state.next.activity.place,'west-mist');
 assert.equal(state.next.work.minute,1442);assert.equal(state.next.home.minute,1467);
 assert.equal(state.current.status,'pending');assert.notEqual(state.current.where,'bar');
 const service=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const visible=getVenueServiceStatus('bar',{minute:1380,catalog:service,residents:[actor],residentLocations:{noor:null}});
 assert.ok(visible.staffExpectedIds.includes('noor'));assert.equal(visible.deskOpen,false);
 assert.equal(getVenueServiceStatus('bar',{minute:1380,catalog:service,residents:[actor],residentLocations:{noor:{type:'venue',venueId:'bar'}}}).deskOpen,true);
});

test('calendar refuses double bookings on either side and detects a one-minute closing',()=>{
 const resident=id=>({id,name:id,age:25,energy:90,hunger:25,toilet:10,social:50,route:[],plan:{kind:'leisure',place:'place',key:'free'}});
 const a=resident('tao'),b=resident('alba'),base=a.plan;
 let requests,groups;const cal=(id,m)=>requests?.bookedSlot(id,m)||groups?.bookedSlot(id,m)||base;
 const venueOpen=(id,m)=>m!==1021;
 requests=createCityPlayerRequests({residents:[a,b],planAt:cal,relation:()=>2,isOpen:venueOpen});
 groups=createCityOutings({residents:[a,b],planAt:cal,relation:()=>({friendship:70}),places:{cafe:{}},isOpen:venueOpen});
 const proposal=groups.scene(a,b,{place:'cafe',minute:1000}).outing;
 assert.ok(proposal.start>1030);
 assert.equal(requests.appointment('tao','cafe',proposal.start,1001).ok,true);
 assert.equal(groups.complete(proposal,{minute:1002}),false);
 assert.equal(groups.bookedSlot('tao',proposal.start),null);
 assert.equal(cal('tao',proposal.start).meetingId.startsWith('meeting:'),true);
 assert.equal(requests.plan(a,{...base,meetingId:'friend-visit'},proposal.start),null);
 const after=groups.scene(a,b,{place:'cafe',minute:1080}).outing;
 assert.ok(groups.complete(after,{minute:1081}));
 assert.equal(requests.appointment('alba','cafe',after.start,1082).ok,false);
 const p=groups.plan(a,{...base,pocketPark:'west-mist',parkPause:true,streetPoint:{x:2,z:2}},after.start);
 assert.equal(p.serviceInterior,true);assert.equal(p.pocketPark,undefined);assert.equal(p.streetPoint,undefined);
 const window=nextConversationWindow({id:'tao',minute:1300,planAt:()=>base,canMeet:(_,m)=>m!==1311});
 assert.equal(window.start,1312);
 const client=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 assert.match(client,/const date=worldDay\(step.minute\),when=date===v.today\?'Aujourd’hui':date===v.today\+1\?'Demain'/);
 assert.match(client,/const base=life.calendarPlan\(id,minute\)/);
});

test('a confirmed outing wins over a discretionary request but not over signed work',async()=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const n={...characters.find(n=>n.id==='tao'),credits:60,hunger:15,energy:70};
 const book={key:'visit',kind:'social',place:'place',meetingId:'outing'};
 const buy={key:'shop',kind:'errand',place:'marche'},media={key:'film',kind:'social',place:'cinema'};
 const signed={key:'hire',kind:'work',place:'cafe'};
 const state=createCityDirector({residents:[n],outingPlan:()=>book,playerRequestPlan:()=>media,careerPlan:(n,p,m)=>m>10?signed:null});
 assert.equal(state.route(n,buy,5),book);
 assert.equal(state.route(n,buy,11),signed);
 const b=createCityDaybook({residents:[n],planAt:(_,m)=>m<100?{...buy}:{
  ...book,appointmentMinute:110}});
 assert.equal(b.report(n.id,{minute:98}).next.activity.appointmentMinute,110);
});

test('God can request a collision-checked retry without teleporting or discarding an obligation',()=>{
 const life=createLifeSimulation(characters.filter(n=>n.id==='tao'),null,0,opts),n=life.get('tao');
 const plan=n.plan;plan.playerRequest='fictional-exhibit-case';Object.assign(n,{x:0,z:-20,destination:{x:0,z:-3},route:[{x:0,z:-3}],walking:true,trafficWait:8,detourCooldown:30});
 assert.equal(life.retryResidentRoute('tao','wrong'),false);
 n.held=true;assert.equal(life.retryResidentRoute('tao',plan.place),false);n.held=false;
 life.paused=true;assert.equal(life.retryResidentRoute('tao',plan.place),false);life.paused=false;
 assert.equal(life.retryResidentRoute('tao',plan.place,'earlier-handoff'),false);
 assert.equal(life.retryResidentRoute('tao',plan.place,undefined,{plan:plan.key,x:0,z:-6}),false);
 assert.equal(life.retryResidentRoute('tao',plan.place,undefined,{plan:'old-goal',x:0,z:-3}),false);
 assert.equal(life.retryResidentRoute('tao',plan.place,'fictional-exhibit-case',{plan:plan.key,x:0,z:-3}),true);
 assert.deepEqual([n.x,n.z],[0,-20]);assert.equal(n.plan,plan);
 assert.deepEqual(n.route.at(-1),{x:0,z:-3});
 assert.equal(life.retryResidentRoute('tao',plan.place),false);
});
