import test from 'node:test';
import assert from 'node:assert/strict';
import {CAFE_SILL,cafeStreetLink,cafeViewOfStreet,carveCafeStreetVolume,carveStreetInteriorVolume,createCafeThresholdFade} from '../public/cafe-street-link.js';
import {buildInteriorCatalog,ensureSafeEntrances,streetDoorFor} from '../interiors.mjs';
import {createCafeAuroresRoom} from '../cafe-aurores-room.mjs';

test('café coordinates share the assigned storefront door, not the hall or an unrelated street',()=>{
 const catalog=ensureSafeEntrances(buildInteriorCatalog([{x:18,z:22,w:15,d:13,h:32}],[],{cafe:{x:6.3,z:21,name:'Café des Aurores'}},{streetFrontages:true}));
 const b=catalog.buildings[0],door=streetDoorFor(b,'cafe'),link=cafeStreetLink(door,b.storefronts[0].width);
 assert.notDeepEqual(b.door,door);
 assert.deepEqual(link.toStreet(0,CAFE_SILL),{x:door.x,z:door.z});
 for(const p of [[0,6.42],[1.04,6.53],[4.12,CAFE_SILL],[0,CAFE_SILL+1.6]]){
  const w=link.toStreet(...p),q=link.toRoom(w.x,w.z);
  assert.ok(Math.hypot(q.x-p[0],q.z-p[1])<1e-10);
 }
});
test('the storefront has clear sightlines through the door and both windows at eye height',()=>{
 const room=createCafeAuroresRoom({id:'cafe'}),solid=[];
 room.drawFrontage({box:(...args)=>solid.push(args)});
 for(const x of [0,-2.7,2.7,5,-5])assert.ok(!solid.some(([ax,y,z,w,h,d])=>
  Math.abs(x-ax)<w/2&&Math.abs(1.68-y)<h/2&&Math.abs(z-CAFE_SILL)<d/2),`occluded glass at ${x}`);
 assert.ok(room.colliders.some(c=>c.z>7&&c.x>2),'a visible window remains solid to the player');
});
test('the café window reuses avenue mesh, clips the host wall and keeps pavement continuity',()=>{
 const link=cafeStreetLink({x:10,z:21,yaw:Math.PI/2},6);
 const v=(u,z)=>{const p=link.toStreet(u,z);return [p.x,0,p.z,0,1,0,.4,.5,.6,7];};
 const mesh=[...v(-3,CAFE_SILL-1),...v(3,CAFE_SILL+2),...v(-3,CAFE_SILL+2),
  ...v(-3,CAFE_SILL-.2),...v(2,CAFE_SILL-.2),...v(0,CAFE_SILL-.9)];
 const outside=cafeViewOfStreet(mesh,link);
 assert.equal(outside.length,60);
 for(let i=0;i<outside.length;i+=10){
  assert.ok(outside[i+2]>=CAFE_SILL+.23999);
  assert.deepEqual(outside.slice(i+6,i+10),[.4,.5,.6,7]);
 }
});

test('removes all overlapping façade panels from the café without removing neighboring shops',()=>{
 const link=cafeStreetLink({x:10,z:21,yaw:Math.PI/2},6);
 const v=(u,y,z)=>{const p=link.toStreet(u,z);return [p.x,y,p.z,0,0,1,.4,.5,.6,7];};
 // Both walls have triangles that span the whole façade, so merely omitting
 // one mesh or deleting only triangles fully inside the room cannot work.
 const wall=z=>[...v(-10,0,z),...v(10,0,z),...v(-10,5,z),...v(-10,5,z),...v(10,0,z),...v(10,5,z)];
 const neighbor=[...v(6.6,.2,4),...v(8,.2,4),...v(7,2,4)];
 const city=[...wall(5.2),...wall(2.3),...neighbor];
 assert.equal(carveCafeStreetVolume(city,link),4);
 assert.deepEqual(city.slice(120,150),neighbor);
 for(let i=0;i<city.length;i+=30){
  const centers=[i,i+10,i+20].map(j=>link.toRoom(city[j],city[j+2]).x);
  const ys=[city[i+1],city[i+11],city[i+21]];
  assert.ok(centers.every(x=>x<=-5.959999)||centers.every(x=>x>=5.959999)||ys.every(y=>y<=.115001)||ys.every(y=>y>=3.639999));
 }
});

test('threshold fade paints full black BEFORE switching rooms, then reveals exactly once',()=>{
 const f=createCafeThresholdFade(),crossings=[];
 assert.equal(f.begin(2000,()=>crossings.push('into café')),true);
 assert.equal(f.begin(2001,()=>crossings.push('duplicate')),false);
 assert.ok(f.step(2070)>0&&f.step(2070)<1);
 assert.deepEqual(crossings,[]);
 assert.equal(f.step(2135),1);
 assert.deepEqual(crossings,[]);
 assert.equal(f.step(2153),1);
 assert.deepEqual(crossings,['into café']);
 assert.equal(f.step(2185),1);
 assert.ok(f.step(2280)<1);
 assert.equal(f.step(2366),0);
 assert.equal(f.busy,false);
});
test('fade cancellation before crossing and reduced motion preserve the existing doorway action',()=>{
 const f=createCafeThresholdFade();let crossed=0;
 f.begin(100,()=>crossed++);
 f.step(160);f.cancel();assert.equal(f.step(500),0);assert.equal(crossed,0);
 assert.equal(f.begin(520,()=>false,true),false);
 assert.equal(f.begin(550,()=>crossed++,true),true);assert.equal(crossed,1);assert.equal(f.busy,false);
});

test('the bakery reveal leaves its neighboring bay, pavement and upper sign intact',()=>{
 const origin={door:{x:0,z:0},nx:1,nz:0,tx:0,tz:-1};
 const vertex=(x,y,z)=>[x,y,z,1,0,0,.42,.24,.16,9];
 const panel=(x,y,z)=>[...vertex(x,y,z),...vertex(x,y+.15,z),...vertex(x,y,z+.13)];
 const removed=panel(-1,1,0);
 const keep=[...panel(-1,3.6,0),...panel(-1,1,4),...panel(-1,-.20,0),...panel(.1,1,0),...panel(-8,1,0)];
 const mesh=[...removed,...keep];
 assert.equal(carveStreetInteriorVolume(mesh,origin,{halfWidth:3,near:.64,far:7.75,bottom:.04,top:3.35}),1);
 assert.ok(mesh.slice(0,30).every(n=>n===0));
 assert.deepEqual(mesh.slice(30),keep);
});
