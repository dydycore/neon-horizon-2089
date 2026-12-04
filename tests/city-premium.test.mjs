import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PLACES} from '../simulation.mjs';
import {createInteriorRoom} from '../interiors.mjs';
import {premiumRoomStyle,premiumRoomPrimitives,drawPremiumCityRoom,PREMIUM_VENUES,drawPremiumFacadeCrown,drawPremiumStreetBay,drawPremiumGardenThreshold,drawPremiumSignatureFurniture,drawPremiumRoofTerrace,drawAuroraRidges,drawAuroraResidentialBalconies} from '../public/city-premium.js';

const venues=Object.keys(PREMIUM_VENUES);
const b={id:'building-12',label:'Aurora',h:40,floorCount:10,venueIds:venues,apartmentIds:['lea','noor']};
const rooms=[...venues.map(venueId=>({type:'venue',venueId})),{type:'lobby'},{type:'landing',floor:5},{type:'elevator',floor:5},{type:'apartment',residentId:'lea'},{type:'apartment',residentId:'noor'}];
function capture(){const calls={box:[],cylinder:[],sphere:[],tri:[]};return {...calls,api:Object.fromEntries(Object.entries(calls).map(([k,a])=>[k,(...v)=>a.push(v)]))};}

test('every room family receives a distinct design palette with no navigation or gameplay changes',()=>{
 assert.ok(Object.keys(PLACES).every(id=>Object.hasOwn(PREMIUM_VENUES,id)));
 for(const req of rooms){
  const room=createInteriorRoom(b,req),s=premiumRoomStyle(room),raw=capture(),styled=capture(),dec=capture(),state=JSON.stringify(room);
  assert.match(s.tone,/patina|ember|lunar|orchid|moss|ink|porcelain|roseCuivre|saffron|azurite|iris|terracotta/);
  room.draw(raw.api);room.draw(premiumRoomPrimitives(styled.api,room));
  drawPremiumCityRoom(dec.api,room);
  assert.equal(JSON.stringify(room),state);
  assert.equal(styled.box.length,raw.box.length);
  assert.deepEqual(styled.box.map(x=>x.slice(0,6)),raw.box.map(x=>x.slice(0,6)));
  assert.deepEqual(raw.cylinder,styled.cylinder);assert.deepEqual(raw.sphere,styled.sphere);
  for(const [i,row] of raw.box.entries())if(row[7]===4||row[7]>0&&row[7]<3)assert.deepEqual(styled.box[i],row,'glazing and emission unchanged');
  assert.notDeepEqual(raw.box,styled.box,'authored structure gets a palette');
  assert.ok(dec.tri.length>=400&&dec.tri.length+dec.box.length*12<7600,room.id+' '+dec.tri.length);
  const safe=y=>Number.isFinite(y)&&(y<.065||y>2.13);
  const supported=(x,z)=>room.colliders.some(c=>Math.abs(x-c.x)<=c.w*.5+1e-6&&Math.abs(z-c.z)<=c.d*.5+1e-6);
  assert.ok(dec.tri.every(t=>t.slice(0,3).every(v=>v.every(Number.isFinite)&&(safe(v[1])||supported(v[0],v[2])))),`${room.id} must leave floor-level paths clear`);
  assert.ok(dec.box.every(t=>(safe(t[1]-t[4]/2)&&safe(t[1]+t[4]/2))||supported(t[0],t[2])));
 }
 assert.notDeepEqual(premiumRoomStyle(createInteriorRoom(b,{type:'venue',venueId:'cafe'})),premiumRoomStyle(createInteriorRoom(b,{type:'venue',venueId:'cinema'})));
 assert.notDeepEqual(premiumRoomStyle(createInteriorRoom(b,{type:'venue',venueId:'jardin'})),premiumRoomStyle(createInteriorRoom(b,{type:'venue',venueId:'atelier'})));
});

test('exterior crowns clear the lettering and garden/side-bay decoration stays in its actual footprint',()=>{
 const c=capture(),trim=[.34,.55,.42];
 drawPremiumFacadeCrown(c.api.tri,{fx:5,fz:-3,nx:0,nz:1,tx:1,tz:0,width:4,trim,kind:'cafe'});
 assert.ok(c.tri.length>40);assert.ok(c.tri.every(t=>t.slice(0,3).every(p=>p[1]>=4.36&&p[1]<5&&Math.abs(p[0]-5)<=2.10)));
 const park=capture();drawPremiumGardenThreshold(park.api,{x:13,z:-10},-1,1);
 assert.ok(park.tri.every(t=>t.slice(0,3).every(p=>p[1]<.061)));
 const bay=capture(),spot={x:21,z:2,w:4,d:3.45,kind:'rain',solids:[{x:21.8,z:2.6,w:1.1,d:.90,h:.8}]};
 drawPremiumStreetBay(bay.api,spot);
 assert.ok(bay.tri.every(t=>t.slice(0,3).every(p=>Math.abs(p[0]-spot.x)<spot.w/2&&Math.abs(p[2]-spot.z)<spot.d/2)));
});
test('the live app and both build entry points actually use the layer',async()=>{
 const files=await Promise.all(['public/game.js','public/exploration.js','scripts/build.mjs','scripts/dev.mjs'].map(f=>readFile(new URL('../'+f,import.meta.url),'utf8')));
 assert.match(files[0],/drawRoomDecor:drawPremiumCityRoom,styleRoomPrimitives:premiumRoomPrimitives/);
 assert.match(files[1],/host\.styleRoomPrimitives.*host\.drawRoomDecor/);
 for(const code of files.slice(2))assert.match(code,/\/city-premium\.js/);
});

test('each crafted venue has only signature pieces supported by its real furniture',()=>{
 const expected={cafe:['cuivre-cafe','tasses-cafe-0','tasses-cafe-1'],bar:['cuivre-virage','jupe-tabouret-0','jupe-tabouret-1','jupe-tabouret-2','plateau-verres'],
  atelier:['panneau-outils','calibres','analyseur'],bibliotheque:['panneau-mnemotheque','étui-cartouches','alcôve-0','alcôve-1','alcôve-2'],cinema:Array(12).fill(null)};
 for(const [venue,parts] of Object.entries(expected)){
  const room=createInteriorRoom(b,{type:'venue',venueId:venue}),copy=JSON.stringify(room);
  const before=capture(),design=drawPremiumSignatureFurniture(before.api,room);
  assert.equal(design.length,parts.length,venue+': '+design.map(x=>x.id));
  if(venue!=='cinema')assert.deepEqual(design.map(x=>x.id),parts);
  assert.ok(before.tri.length>100);
  assert.equal(JSON.stringify(room),copy);
  for(const {x,z,w,d} of design)assert.ok(room.colliders.some(c=>Math.abs(x-c.x)+w*.5<=c.w*.5+1e-7&&Math.abs(z-c.z)+d*.5<=c.d*.5+1e-7));
  const unsupported=capture();
  assert.deepEqual(drawPremiumSignatureFurniture(unsupported.api,{...room,colliders:[]}),[]);
  assert.equal(unsupported.tri.length,0);
 }
});

test('each public rooftop uses its own finish without obstructing passenger or resident routes',()=>{
 const tones=[];
 for(const z of [23,-32,-91]){
  const roof={x:12,z,height:24,w:6.7,d:6.3,kind:'roof',id:'roof-test'},copy={...roof},ops=capture();
  tones.push(drawPremiumRoofTerrace(ops.api,roof));
  assert.deepEqual(roof,copy);
  assert.ok(ops.tri.length>1100&&ops.tri.length<2000);
  for(const entry of ops.tri)for(const [x,y,b] of entry.slice(0,3)){
   assert.ok(Math.abs(x-roof.x)<=roof.w/2+.02&&Math.abs(b-roof.z)<=roof.d/2+.02,'bounded by existing rail');
   assert.ok(y<=roof.height+.03||Math.abs(x-roof.x)>=roof.w/2-.26||Math.abs(b-roof.z)>=roof.d/2-.26,'no raised decoration within the walkable area');
  }
 }
 assert.deepEqual(tones,['ambre','menthe','opale']);
 assert.ok(new Set(tones).size===3);
});

test('retail and dining signatures have unique palettes and stay on supported fixtures',()=>{
 const styles=new Set();
 for(const [venueId,count] of [['boulangerie',4],['cantine',6],['electronique',10],['vetements',6]]){
  const room=createInteriorRoom(b,{type:'venue',venueId}),c=capture(),snapshot=JSON.stringify(room);
  styles.add(premiumRoomStyle(room).tone);
  const parts=drawPremiumSignatureFurniture(c.api,room);
  assert.equal(parts.length,count,venueId);
  assert.equal(JSON.stringify(room),snapshot);
  assert.ok(c.tri.length>150&&c.tri.length<8000);
  for(const tri of c.tri)for(const [x,,z] of tri.slice(0,3))
   assert.ok(room.colliders.some(o=>Math.abs(x-o.x)<=o.w*.5+1e-7&&Math.abs(z-o.z)<=o.d*.5+1e-7),venueId+' trim vertex');
  assert.deepEqual(drawPremiumSignatureFurniture(capture().api,{...room,colliders:[]}),[]);
 }
 assert.equal(styles.size,4);
});

test('Aurora ridges surround the city outside its map',()=>{
 const ridge=capture();
 drawAuroraRidges(ridge.api.tri);
 assert.equal(ridge.tri.length,896);
 assert.ok(ridge.tri.every(t=>t.slice(0,3).every(p=>Math.hypot(p[0],p[2]+35)>140)));
 const heights=ridge.tri.flatMap(t=>t.slice(0,3).map(v=>v[1]));
 assert.ok(Math.max(...heights)>45&&new Set(heights).size>130);

});

test('rounded exterior balconies are tied to residential levels and stay above thresholds',()=>{
 const deco=capture(),b={id:'test-residence',x:18,z:-23,w:16,d:13,h:35,floorCount:9,door:{yaw:Math.PI/2},roomFloors:{apartments:{noor:4,lea:6,ina:4}}};
 const before=structuredClone(b),result=drawAuroraResidentialBalconies(deco.api,b);
 assert.deepEqual(b,before);assert.deepEqual(result.map(v=>v.floor),[4,6]);
 assert.ok(deco.tri.length>85);
 assert.ok(deco.tri.every(t=>t.slice(0,3).every(v=>v[1]>6&&v[0]<b.x-(b.w-.7)/2+.15)));
 assert.ok(deco.box.every(([,y,,w,h])=>y-h/2>6&&w<3));
 assert.deepEqual(drawAuroraResidentialBalconies(deco.api,{...b,roomFloors:{}}),[]);
});
