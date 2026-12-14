import test from 'node:test';
import assert from 'node:assert/strict';
import {createStreetTransitions} from '../public/street-transitions.js';
import {createCityHealthWatch} from '../public/god-movement.js';
import {createGodWorkshop} from '../public/god-workshop.js';
import {createGodTeam} from '../public/god-team.js';
const door={x:0,z:0},actors=Array.from({length:10},(_,i)=>({id:'n'+i,x:i%5*.5,z:1+(i>=5?.5:0),streetWaiting:true}));
const crowd=(watch,from,to,f=x=>({actors}))=>{
 const all=[];
 for(let now=from;now<=to;now+=2)all.push(...watch.sample({now,minute:600,active:true,scene:'cafe',door,...f(now)}));
 return all;
};
test('ten people watching or moving through the same door do not open a jam case',()=>{
 assert.deepEqual(crowd(createCityHealthWatch(),0,60,()=>({actors:actors.map(a=>({...a,streetWaiting:false}))})),[]);
 assert.deepEqual(crowd(createCityHealthWatch(),0,52,t=>({actors:actors.map(a=>({...a,z:1+t*.045}))})),[]);
 assert.deepEqual(crowd(createCityHealthWatch(),0,60,t=>({actors:actors.map((a,i)=>({...a,id:i===0?'new'+t:a.id}))})),[]);
});
test('a sustained same-place refusal is one report; a pause, hidden gap or room change breaks evidence',()=>{
 const w=createCityHealthWatch(),closed=()=>({actors:actors.map(a=>({...a,physicalAccessBlocked:true}))});
 assert.deepEqual(crowd(w,0,20,closed),[]);
 assert.deepEqual(crowd(w,28,48,closed),[]);
 assert.deepEqual(crowd(w,50,75,t=>({...closed(),scope:'room',active:t!==62})),[]);
 assert.deepEqual(crowd(w,76,102,closed),[{kind:'circulation',target:'seuil:cafe',venue:'cafe',reason:'door_refusal_persisted',minute:600}]);
});
test('sustained hunger distinguishes stock evidence from an unverified cause',()=>{
 const residents=Array.from({length:50},(_,i)=>({id:'r'+i,hunger:i<13?84:31}));
 const run=pantry=>{
  const w=createCityHealthWatch();let reports=[];
  for(let i=0;i<=10;i++)reports.push(...w.sample({now:i*2,minute:600+i,active:true,residents,pantry}));
  return reports;
 };
 assert.equal(run({ready:2}).length,1);
 assert.equal(run({ready:2})[0].reason,'food_cause_unconfirmed');
 assert.equal(run({ready:0,shortage:'water'})[0].reason,'food_no_water');
 assert.equal(run({ready:0,shortage:'staple'})[0].reason,'food_no_staple');
 const w=createCityHealthWatch();
 for(let i=0;i<20;i++)assert.deepEqual(w.sample({now:i*2,minute:600+i,active:true,
  residents:i%3===2?residents.map(n=>({...n,hunger:40})):residents,pantry:{ready:0}}),[]);
});
test('God records the actual reason and Angels receive a pending diagnostic, not a fake repair',()=>{
 const workshop=createGodWorkshop(),team=createGodTeam(null,{release:'playtest',reads:workshop.list,active:()=>true});
 const records=crowd(createCityHealthWatch(),0,26);
 assert.equal(records.length,1);
 workshop.record(records[0]);
 assert.equal(workshop.list()[0].state,'diagnostic');
 assert.equal(workshop.list()[0].reason,'queue_stalled');
 assert.equal(workshop.record({...records[0],target:'wrong'}),null);
 team.observe(600);team.observe(601);
 const mission=team.view().missions.find(x=>x.kind==='circulation');
 assert.ok(mission);
 assert.ok(['awaiting','queued'].includes(mission.state));
 assert.equal(mission.proof,null);
});
test('ten people still blocked are reported even if other people come and go',()=>{
 const watch=createCityHealthWatch();
 const result=crowd(watch,0,60,t=>({actors:[...actors,...(t%4===0?[{id:'passing'+t,x:1,z:2,streetWaiting:true}]:[])]}));
 assert.deepEqual(result,[{kind:'circulation',target:'seuil:cafe',venue:'cafe',reason:'queue_stalled',minute:600}]);
});

test('a recent access refusal cannot explain a queue that was already blocked',()=>{
 const watch=createCityHealthWatch();
 assert.deepEqual(crowd(watch,0,26,t=>({actors:actors.map(a=>({...a,physicalAccessBlocked:t>=22}))})),
  [{kind:'circulation',target:'seuil:cafe',venue:'cafe',reason:'queue_stalled',minute:600}]);
});

test('changing entrances in the same venue does not carry over waiting time',()=>{
 const watch=createCityHealthWatch();
 assert.deepEqual(crowd(watch,0,44,t=>({actors,door:{x:t<=22?0:1,z:0}})),[]);
 assert.deepEqual(crowd(watch,46,48,()=>({actors,door:{x:1,z:0}})),
  [{kind:'circulation',target:'seuil:cafe',venue:'cafe',reason:'queue_stalled',minute:600}]);
});


test('ten actual blocked arrivals are attributed only to their own storefront, not the neighboring Café',()=>{
 const cafe={x:6.35,z:0,yaw:Math.PI/2},market={x:6.35,z:3,yaw:Math.PI/2};
 const catalog={buildings:[{id:'tour',x:10,z:0,w:6,d:12,door:{x:6.35,z:-4,yaw:Math.PI/2},
  storefronts:[{venueId:'cafe',door:cafe},{venueId:'marche',door:market}]}]};
 const transitions=createStreetTransitions({catalog,exactObstacles:()=>[{x:market.x,z:market.z,w:.12,d:.12}]});
 const people=actors.map((a,i)=>({...a,x:3+i%5*.58,z:1.4+Math.floor(i/5)*.68,streetWaiting:false}));
 const locations=Object.fromEntries(people.map(a=>[a.id,{buildingId:'tour',type:'venue',venueId:'marche'}]));
 transitions.update({residents:people,locations:{},dt:.2});
 const cafeWatch=createCityHealthWatch(),marketWatch=createCityHealthWatch(),atCafe=[],atMarket=[];
 for(let i=1;i<=130;i++){
  const body=transitions.update({residents:people,locations,dt:.2});
  assert.equal(body.filter(a=>a.physicalAccessBlocked).length,10);
  if(i%10!==0)continue;
  const base={now:i*.2,minute:600,active:true,scope:'street',actors:body};
  atCafe.push(...cafeWatch.sample({...base,scene:'cafe',portal:'tour:cafe',door:cafe}));
  atMarket.push(...marketWatch.sample({...base,scene:'marche',portal:'tour:marche',door:market}));
 }
 assert.deepEqual(atCafe,[]);
 assert.deepEqual(atMarket,[{kind:'circulation',target:'seuil:marche',venue:'marche',reason:'door_refusal_persisted',minute:600}]);
});

test('the street observer keeps distinct queues even when a closer storefront is clear',async()=>{
 const {readFileSync}=await import('node:fs'),{runInNewContext}=await import('node:vm');
 const src=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const extract=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
 const shopDoors={cafe:{x:1,z:0},marche:{x:5,z:0}};
 const renderNpcs=actors.map(a=>({...a,x:a.x+5,streetAccessPortal:'tower:marche'}));
 const env={life:{minute:600},active:true,airPlayer:null,airRoof:null,shareableResidentVenue:()=>true,player:{x:0,z:0},
   explore:{current:null,indoors:false,catalog:{buildings:[{id:'tower',storefronts:[{venueId:'cafe'},{venueId:'marche'}]}]}},
   streetDoorFor:(_building,id)=>shopDoors[id],cityHealth:createCityHealthWatch(),renderNpcs,npcs:[],foodChain:{menu:()=>null}};
 const proof=runInNewContext('(t,minute)=>{'+extract('  let threshold','  if(health.map')+'return health;}',env);
 const rows=[];
 for(let t=0;t<=26;t+=2)rows.push(...proof(t,600));
 assert.deepEqual(rows,[{kind:'circulation',target:'seuil:marche',venue:'marche',reason:'queue_stalled',minute:600}]);
});
