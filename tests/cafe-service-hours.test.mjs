import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createLifeSimulation,LIFE_PROFILES,PLACES,lifePlan} from '../simulation.mjs';
import {buildServiceCatalog,cityVenueOpenAt,getVenueServiceStatus,SERVICE_PLACES} from '../services.mjs';
import {buildInteriorCatalog,residentInterior} from '../interiors.mjs';
import {projectCindyResetSave} from '../public/save-transfer.js';
import {SESSION_START_MINUTE,REAL_GAME_MINUTES_PER_SECOND} from '../public/real-game-clock.js';

const options={startMinute:SESSION_START_MINUTE,minutesPerSecond:REAL_GAME_MINUTES_PER_SECOND,offlineCatchUp:false,openAvenue:true};
const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
function fixture(saved=null){
 const life=createLifeSimulation(characters,saved,0,options),buildings=[];
 for(const side of [-1,1])for(let z=22;z>-110;z-=18){
  if(z===-32)continue;
  for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});
 }
 buildings.push({x:0,z:-115,w:16,d:13,h:64});
 const interiors=buildInteriorCatalog(buildings,life.residents,{...PLACES,...SERVICE_PLACES});
 const status=()=>getVenueServiceStatus('cafe',{minute:life.minute,catalog,residents:life.residents,
  residentLocations:Object.fromEntries(life.residents.map(n=>[n.id,residentInterior(n,interiors)]))});
 return {life,status};
}

test('Oscar keeps both jobs and his meal break; his cafe shift covers the 10:00 arrival',()=>{
 for(const [minute,kind,place] of [[360,'work','boulangerie'],[539.99,'work','boulangerie'],[540,'meal','cafe'],[599.99,'meal','cafe'],[600,'work','cafe'],[780,'work','cafe'],[839.99,'work','cafe']]){
  const p=lifePlan('oscar',minute);assert.equal(p.kind,kind,String(minute));assert.equal(p.place,place,String(minute));
 }
 assert.notEqual(lifePlan('oscar',840).kind,'work');
 const day=Array.from({length:1440},(_,minute)=>lifePlan('oscar',minute));
 assert.equal(day.filter(p=>p.kind==='work').length,420);
 assert.equal(day.filter(p=>p.kind==='work'&&p.place==='boulangerie').length,180);
 assert.equal(day.filter(p=>p.kind==='work'&&p.place==='cafe').length,240);
 assert.equal(LIFE_PROFILES.oscar.work,'cafe');
 assert.equal(LIFE_PROFILES.oscar.goal,'Créer un café abordable pour tous');
});

test('cafe opening boundaries follow the real shifts and do not create an always-open door',()=>{
 assert.equal(catalog.cafe.hours,'05:20–08:20 / 10:00–14:00');
 for(const [minute,open] of [[319.99,false],[320,true],[499.99,true],[500,false],[599.99,false],[600,true],[780,true],[839.99,true],[840,false]]){
  assert.equal(cityVenueOpenAt(catalog,'cafe',minute),open,String(minute));
 }
 assert.deepEqual(catalog.boulangerie.roster.find(r=>r.npcId==='leon').blocks.map(r=>[r.start,r.duration]),[[790,240]]);
});

test('a fresh 10:00 arrival has Oscar physically at the cafe; missing or travelling staff still closes it',()=>{
 const {life,status}=fixture(),oscar=life.get('oscar');
 assert.equal(life.minute,600);assert.equal(status().venueOpen,true);assert.ok(status().staffPresentIds.includes('oscar'));
 oscar.walking=true;oscar.route=[{x:oscar.x+.3,z:oscar.z}];
 assert.equal(status().scheduledOpen,true);assert.equal(status().venueOpen,false);
 oscar.walking=false;oscar.route=[];
 assert.equal(status().venueOpen,true);
});

test('restart reuses saved people and lets Oscar walk to his new shift before reopening the cafe',()=>{
 const late=createLifeSimulation(characters,null,0,{...options,startMinute:1100}).snapshot(0);
 const next=projectCindyResetSave(late,{scope:'cindy',restartClock:true});
 const {life,status}=fixture(next),before=late.residents.find(n=>n.id==='oscar'),oscar=life.get('oscar');
 assert.equal(life.minute,2040);assert.equal(oscar.x,before.x);assert.equal(oscar.z,before.z);
 assert.equal(oscar.credits,before.credits);assert.equal(oscar.plan.place,'cafe');assert.equal(oscar.plan.kind,'work');
 if(oscar.walking||oscar.route.length)assert.equal(status().venueOpen,false);
 // Bounded simulated play, not a fabricated presence or wall-clock wait.
 for(let i=0;i<1200&&!status().venueOpen;i++)life.advance(.5);
 assert.equal(status().venueOpen,true);assert.ok(status().staffPresentIds.includes('oscar'));
 assert.equal(oscar.credits,before.credits,'the arrival itself does not mint a wage');
});

test('at night, a cafe plan is not entry permission; only scheduled prep or open staffed service admits people',async()=>{
 const {cafeResidentAdmission,restrictCafeResidentLocations}=await import('../services.mjs');
 const loc={buildingId:'cafe-real',type:'venue',venueId:'cafe'};
 const raw={oscar:loc,tao:loc,uma:loc,nami:{type:'venue',venueId:'jardin'}};
 const oscar={id:'oscar',plan:{kind:'work',place:'cafe'},walking:false};
 const apply=(minute,confirmed={oscar:loc},residents=[oscar])=>restrictCafeResidentLocations(raw,
  cafeResidentAdmission({catalog,minute,residents,residentLocations:confirmed}));
 assert.deepEqual(apply(60),{oscar:null,tao:null,uma:null,nami:raw.nami});
 assert.equal(apply(1500).uma,null);
 assert.equal(apply(584).oscar,null);
 for(const minute of [585,599.99]){
  assert.equal(apply(minute).oscar,loc);
  assert.equal(apply(minute).tao,null);
  assert.equal(apply(minute).uma,null);
 }
 assert.equal(apply(600,{}).uma,null,'roster without an arrival does not open the customer door');
 assert.equal(apply(600,{oscar:loc},[{...oscar,walking:true}]).uma,null);
 assert.equal(apply(600).uma,loc);
 assert.equal(apply(840).uma,null);
});
test('reset at 1AM jumps to 10AM without replaying the intervening hours',()=>{
 const state=createLifeSimulation(characters,null,0,{...options,startMinute:1500}).snapshot(0);
 const next=projectCindyResetSave(state,{scope:'cindy',restartClock:true});
 assert.equal(next.minute,2040);
 assert.deepEqual(next.residents,state.residents);
});

test('Oscar qui circule à l’intérieur ne ferme pas le Café et ne débite rien au comptoir',()=>{
 const oscar={id:'oscar',plan:{kind:'work',place:'cafe'},walking:false,route:[]};
 const loc={buildingId:'cafe-real',type:'venue',venueId:'cafe'};
 const read=(minute,place)=>getVenueServiceStatus('cafe',{minute,catalog,residents:[oscar],
  residentLocations:{oscar:place}});
 const moving=read(600,{...loc,serviceMoving:true});
 assert.equal(moving.venueOpen,true);assert.equal(moving.deskOpen,false);assert.equal(moving.status,'busy');
 assert.deepEqual(moving.staffBusyIds,['oscar']);assert.deepEqual(moving.staffPresentIds,[]);
 assert.equal(read(600,loc).deskOpen,true);
 assert.equal(read(600,{...loc,type:'street',serviceMoving:true}).venueOpen,false);
 assert.equal(read(599,{...loc,serviceMoving:true}).venueOpen,false);
 assert.equal(read(840,{...loc,serviceMoving:true}).venueOpen,false);
});
