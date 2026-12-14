import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {characters} from '../characters.mjs';
import {PLACES,LIFE_PROFILES} from '../simulation.mjs';
import {buildInteriorCatalog,ensureSafeEntrances,streetDoorFor,selectStreetEntrance} from '../interiors.mjs';
import {RELATIONSHIP_VENUES} from '../relationships.mjs';
import {buildServiceCatalog} from '../services.mjs';
import {createStreetSpaces} from '../public/street-spaces.js';
import {createPublicTablets} from '../public/public-tablets.js';
import {designUrbanBays} from '../public/urban-art.js';
import {DIRECTOR_PLOTS} from '../public/city-director.js';
import {GROWTH_SITES,growthSiteFootprint} from '../public/city-expansion.js';
import {createAirMobility,airDoorStop,airCurbStop,airRoofTerraces,validateAirMobility} from '../public/air-mobility.js';

const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const snippet=game.slice(game.indexOf('let seed=7814'),game.indexOf('const vertexSrc'));
const buildings=new Function(snippet+';return [...colliders,{x:0,z:-115,w:16,d:13,h:64}];')();
const catalog=ensureSafeEntrances(buildInteriorCatalog(buildings,characters,{...PLACES,...Object.fromEntries(RELATIONSHIP_VENUES.map(v=>[v.id,{name:v.label,...v.position}]))},{streetFrontages:true}));
const spaces=createStreetSpaces();
const tablets=createPublicTablets({catalog,places:PLACES,relationshipVenues:RELATIONSHIP_VENUES,serviceCatalog:buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES}),streetSpaces:spaces.spaces});
const fixed=[...buildings,...spaces.colliders,...tablets.colliders,...DIRECTOR_PLOTS.map(p=>({x:p.x,z:p.z,w:2.6,d:3.65}))];
const expansion=GROWTH_SITES.map(p=>growthSiteFootprint(p));
const urban=designUrbanBays({obstacles:[...fixed,...expansion],spaces:spaces.spaces,doors:catalog.buildings.flatMap(b=>[b.door,...b.storefronts.map(f=>f.door)])});
const solids=[...fixed,...urban.flatMap(b=>b.solids)];
const canStand=(x,z,r)=>Math.abs(x)+r<=65&&z>=-105+r&&z<=32-r&&!solids.some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);
const entries=catalog.buildings.flatMap(b=>[{b,door:b.door},...b.storefronts.map(shop=>({b,shop,door:shop.door}))]);
const get=id=>catalog.buildings.find(b=>b.id===id);
const venue=id=>{const b=get(catalog.venueBuilding[id]);return airDoorStop('venue:'+id,streetDoorFor(b,id),b.venueNames[id],{canStand,buildingId:b.id,venueId:id});};
const home=id=>{const b=get(catalog.homeBuilding[id]);return airDoorStop('block:'+b.id,b.door,b.address.label,{canStand,buildingId:b.id});};
const roofs=airRoofTerraces(catalog.buildings),curb=airCurbStop({x:0,z:27},{canStand});

test('all real storefronts land facing the precise F entrance, and residential destinations face the public hall',()=>{
 const missing=[];let shops=0;
 for(const id of Object.keys(catalog.venueBuilding)){
  const stop=venue(id);if(!stop){missing.push(id);continue;}
  const b=get(stop.buildingId),shop=b.storefronts.find(f=>f.venueId===id);
  const hit=selectStreetEntrance(entries,stop);
  assert.equal(hit?.b.id,b.id,id);
  assert.equal(hit?.shop?.venueId,shop?.venueId,id);
  if(shop)shops++;
 }
 assert.deepEqual(missing,[]);assert.ok(shops>20);
 const missingHomes=[];
 for(const n of characters){
  const stop=home(n.id);if(!stop){missingHomes.push(n.id);continue;}
  assert.equal(selectStreetEntrance(entries,stop)?.b.id,catalog.homeBuilding[n.id],n.id);
  assert.equal(selectStreetEntrance(entries,stop)?.shop,undefined,n.id);
 }
 assert.deepEqual(missingHomes,[]);
 assert.ok(roofs.length>=2);
});

function walk(engine,until,hooks={}){
 for(let i=0;i<600;i++){
  if(until())return;
  engine.advance({seconds:.25,minutes:.005,hooks});
 }
 assert.fail('flight did not complete in simulated time');
}
test('shared vehicle engine takes player and residents from a curb, preserves a commissioned trip on reload and descends at the correct height and door',(t)=>{
 const ledger=[];
 let engine=createAirMobility({residents:characters,balance:()=>30,charge:(id,n)=>{ledger.push([id,n]);return true;}});
 const roof=(({w,d,...r})=>r)(roofs[0]);
 for(const owner of ['player','hugo']){
  const target=owner==='player'?roof:venue('consigne');
  for(const s of [curb,target])assert.equal(engine.registerStop(s),s.id);
  const r=engine.reserve({owner,from:curb.id,to:target.id,requestId:'door-'+owner});
  assert.ok(r.ok);
  walk(engine,()=>engine.active(owner)?.phase==='waiting');
  assert.ok(engine.board(owner,r.ride.id,{near:true}).ok);
  engine.advance({seconds:.9});
  const snap=engine.snapshot();
  assert.ok(validateAirMobility(snap,characters));
  engine=createAirMobility({residents:characters,saved:snap,balance:()=>30,charge:(id,n)=>{ledger.push([id,n]);return true;}});
  let landed;
  walk(engine,()=>!engine.active(owner),{onDrop:(ride,stop)=>{landed={ride,stop,car:engine.displayFleet().find(v=>v.id===ride.vehicleId)};}});
  assert.equal(landed.stop.id,target.id);assert.equal(landed.car.y,target.height+1.5);
  assert.equal(landed.car.x,target.x);assert.equal(landed.car.z,target.z);
  // Return and maintenance may finish independently of the next request.
 }
 assert.deepEqual(ledger.map(([id])=>id),['player','hugo']);
 t.diagnostic(JSON.stringify({roof:roof.label,consigne:venue('consigne').label}));
});
