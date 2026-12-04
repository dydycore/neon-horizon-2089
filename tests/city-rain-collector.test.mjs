import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {auroraRainLevel} from '../public/street-spaces.js';
import {CITY_RAW_CAP,CITY_WATER_CAP,createCityWater,validateCityWater} from '../public/city-water.js';
import {roofGardenLayout,gardenWalkable,GARDEN_ROOF_ID} from '../public/roof-garden.js';
const fresh=(raw=0,potable=0)=>({version:1,raw,potable,drinks:[]});
const withWeather=(s=fresh())=>createCityWater(s,{rainAt:auroraRainLevel});
test('rain enters the raw reserve first; only treated water can make coffee, fill bottles or irrigate',()=>{
 const w=withWeather();
 w.advance(420,true);assert.equal(w.advance(421,true),true);
 assert.deepEqual(w.view(),{raw:2,potable:0});
 for(const k of ['gourde','cafe','lavabo','irrigation'])assert.equal(w.draw(k,()=>true),false);
 w.advance(422,true);assert.deepEqual(w.view(),{raw:3,potable:1});
 assert.ok(w.draw('cafe',()=>true));assert.equal(w.view().potable,0);
 w.advance(423,true);assert.ok(w.draw('gourde',()=>true));assert.equal(w.view().potable,0);
});
test('dry minutes, duplicate frames, hidden tab, skipped hours and reload cannot collect rain',()=>{
 const w=withWeather();
 w.advance(215,true);w.advance(216,true);
 w.advance(421,true);w.advance(421,true);assert.deepEqual(w.view(),{raw:0,potable:0});
 w.advance(422,false);w.advance(423,true);assert.equal(w.view().raw,0);
 w.advance(424,true);assert.equal(w.view().raw,2);
 const restored=withWeather(w.snapshot());restored.advance(428,true);
 assert.deepEqual(restored.view(),w.view());
 restored.advance(429,true);assert.deepEqual(restored.view(),{raw:3,potable:1});
});
test('full tanks cap collection; a dry spell can still exhaust both stocks',()=>{
 const w=withWeather(fresh(CITY_RAW_CAP,CITY_WATER_CAP));
 w.advance(420,true);assert.equal(w.advance(421,true),false);
 assert.deepEqual(w.view(),{raw:CITY_RAW_CAP,potable:CITY_WATER_CAP});
 assert.ok(w.draw('lavabo',()=>true));w.advance(422,true);
 assert.deepEqual(w.view(),{raw:CITY_RAW_CAP,potable:CITY_WATER_CAP});
 assert.ok(validateCityWater(w.snapshot()));
 assert.equal(validateCityWater(fresh(CITY_RAW_CAP+1,0)),false);
 const dry=withWeather(fresh(2,1));dry.advance(211,true);
 for(const m of [212,213,214]){dry.advance(m,true);assert.ok(dry.draw('lavabo',()=>true));}
 assert.deepEqual(dry.view(),{raw:0,potable:0});
});
test('from 10 to 22 the reservoir can supply 200 evenly distributed portions and more without retroactive water',()=>{
 const w=createCityWater(undefined,{rainAt:auroraRainLevel});
 let served=0;
 for(let m=600;m<1320;m++){
  w.advance(m,true);
  if(m%3===0&&w.draw('lavabo',()=>true))served++;
 }
 assert.equal(served,240);
});
test('outside collector collision does not block the lift to garden or the public faucet',()=>{
 const roof={id:GARDEN_ROOF_ID,w:7,d:7,x:0,z:0,height:24},g=roofGardenLayout(roof);
 assert.ok(Math.hypot(g.collector.x,g.collector.z)<3.3);
 assert.equal(gardenWalkable(roof,g.collector.x,g.collector.z),false);
 for(let z=g.arrival.z;z>=g.bed.z+1.1;z-=.05)assert.ok(gardenWalkable(roof,0,z));
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 assert.match(game,/createCityWater\(stored\?\.cityWater,\{residents:[^}]*rainAt:auroraRainLevel\}/);
 assert.match(game,/updateRoofGarden\(started&&worldSession\.owned&&!life\.paused&&playedFrame>0\)/);
 assert.match(game,/if\(document.hidden\)\{roofGarden\.advance\(null,false\);cityWater\.advance\(null,false\)/);
});
