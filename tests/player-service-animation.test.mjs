import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlayerServiceAnimation,drawPlayerServiceProps} from '../public/player-service-animation.js';

const bartender={id:'tao',x:-3,z:-7.18,plan:{kind:'work',place:'bar'}};
const counter={x:-.95,z:-4.75,interactionAnchor:{x:-1.83,y:1.07,z:-5.77}};
const player={x:-1.4,z:-4.65};
const inputs={clerk:bartender,player,counter};

test('an order proceeds through preparation, pouring, sliding the full glass, and end',()=>{
 const s=createPlayerServiceAnimation({duration:3});
 assert.equal(s.start({id:'receipt-1',now:10,clerk:bartender}),true);
 const at=t=>s.frame({now:t,...inputs});
 const beginning=at(10.1),pour=at(11.2),serve=at(12.18),end=at(12.84);
 assert.deepEqual([beginning.phase,pour.phase,serve.phase,end.phase],['prepare','pour','offer','handoff']);
 assert.equal(beginning.cup.fill,0);assert.ok(pour.cup.fill>0&&pour.cup.fill<1);
 assert.ok(pour.bottle.tilt>.45);assert.ok(pour.stream.height>.1);
 assert.ok(serve.cup.z>pour.cup.z);assert.equal(end.cup.fill,1);assert.equal(end.bottle,null);
 assert.equal(at(13),null);assert.equal(s.active,null);
 assert.equal(s.start({id:'receipt-1',now:14,clerk:bartender}),false);
});
test('cannot stage a wrong actor, non-working resident, or stale scene',()=>{
 const s=createPlayerServiceAnimation();
 assert.equal(s.start({id:'1',now:0,clerk:{...bartender,plan:{kind:'social',place:'bar'}}}),false);
 assert.equal(s.start({id:'1',now:0,clerk:{...bartender,plan:{kind:'work',place:'cafe'}}}),false);
 assert.equal(s.start({id:'1',now:0,clerk:{...bartender,walking:true}}),false);
 assert.equal(s.start({id:'1',now:0,clerk:bartender,glass:'bogus'}),false);
 assert.equal(s.start({id:'1',now:0,clerk:bartender}),true);
 assert.equal(s.start({id:'2',now:.1,clerk:bartender}),false);
 assert.equal(s.frame({now:.3,...inputs,clerk:{...bartender,id:'other'}}),null);
 assert.equal(s.start({id:'2',now:1,clerk:bartender}),true);
 assert.equal(s.frame({now:1.3,...inputs,enabled:false}),null);
 assert.equal(s.active,null);
});
test('cup, bottle and pouring stream emit finite mesh primitives',()=>{
 const s=createPlayerServiceAnimation();
 assert.equal(s.start({id:'cash',glass:'juice',now:0,clerk:bartender}),true);
 const props=[];
 const add=kind=>(...args)=>props.push({kind,args});
 const valid=drawPlayerServiceProps(s.frame({now:1,...inputs}),{box:add('box'),cylinder:add('cylinder')});
 assert.equal(valid,true);assert.ok(props.length>=8);
 for(const {args} of props)assert.ok(args.slice(0,4).every(Number.isFinite));
 assert.ok(props.some(({kind,args})=>kind==='cylinder'&&args[3]===.018));
});

test('Cantine handoff needs a paid meal for this player and the physical cashier',async()=>{
 const {createCantineBowlService,drawCantineBowlService}=await import('../public/player-service-animation.js');
 const {createInteriorRoom,layoutInteriorResidents}=await import('../interiors.mjs');
 const r=createInteriorRoom({id:'room',address:{label:'Cantine'},venueIds:['cantine'],apartmentIds:[],venueNames:{}},
  {type:'venue',venueId:'cantine'},[],{foodStations:true});
 const till=r.hotspots.find(h=>h.id==='food-register');
 const [position]=layoutInteriorResidents([{id:'alba',plan:{kind:'work',place:'cantine'},height:1}],r);
 const station=r.activityStations.find(s=>s.id===position.activityStationId);
 assert.ok(station?.bowlCashier);assert.ok(till?.interactionAnchor);
 const clerk={...position,activityStationId:station.id,motionPhase:'active'},player={x:till.x,z:till.z};
 const sale={id:'banane-region:995:1:5',clerkId:'alba',buyerId:'player',servedAt:1135};
 const anim=createCantineBowlService(),start={receipt:sale,clerk,counter:till,station,now:10};
 for(const bad of [{receipt:null},{receipt:{...sale,buyerId:'hana'}},{receipt:{...sale,servedAt:null}},
  {clerk:{...clerk,x:clerk.x+1}},{clerk:{...clerk,walking:true}},{clerk:{...clerk,held:true}}])
  assert.equal(anim.start({...start,...bad}),false);
 assert.equal(anim.start(start),true);
 const f=(time,override={})=>anim.frame({now:time,clerk,player,counter:till,station,...override});
 const a=f(10.05),b=f(11.15);
 assert.equal(a.pose,'serve-bowl');assert.equal(a.id,sale.id);assert.ok(b.z>a.z&&b.y>=till.interactionAnchor.y);
 const parts=[];assert.ok(drawCantineBowlService(b,{box:(...q)=>parts.push(q),cylinder:(...q)=>parts.push(q)}));
 assert.ok(parts.length>=4&&parts.length<=9&&parts.every(x=>x.slice(0,4).every(Number.isFinite)));
 const still=f(11.4,{reducedMotion:true}),later=f(11.9,{reducedMotion:true});
 assert.equal(still.z,later.z);assert.equal(still.y,later.y);
 assert.equal(f(12,{enabled:false}),null);assert.equal(anim.start({...start,now:12}),false);
 assert.equal(anim.start({...start,receipt:{...sale,id:'banane-region:995:1:4'},now:13}),true);
 assert.equal(f(13.1,{player:{x:30,z:2}}),null);
});
