import {drawIntroDecorFacade} from '../public/intro-decor.js';
import {drawStorefrontClosure} from '../public/storefront-closures.js';
import {CAFE_SILL,cafeStreetLink,carveCafeStreetVolume,carveStreetInteriorVolume,clipCafeMesh} from '../public/cafe-street-link.js';
import {createCafeAuroresRoom} from '../cafe-aurores-room.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {characters} from '../characters.mjs';
import {PLACES} from '../simulation.mjs';
import {auroraMorningMist,auroraPublicGround} from '../public/street-spaces.js';
import {auroraTextureGain} from '../public/aurora-textures.js';
import {poolUnderDoor,drawFacadeInk,facadeInkRuns,drawFacadeTexture,facadeTextureAllocator} from '../public/urban-art.js';
import {createInteriorRoom,buildInteriorCatalog,ensureSafeEntrances,AURORA_BRIDGES,auroraBridgeSpan} from '../interiors.mjs';
import {premiumRoomPrimitives,drawPremiumCityRoom,drawPremiumFacadeCrown,drawAuroraRidges,drawAuroraResidentialBalconies} from '../public/city-premium.js';
import {surfaceMaterialModulation,streetWetGlow} from '../public/surface-materials.js';
const source=fs.readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const geometry=source.slice(source.indexOf('let seed=7814'),source.indexOf('const vertexSrc'));
const software=source.slice(source.indexOf('function project('),source.indexOf('function drawAtmosphere('));
const matrices=source.slice(source.indexOf('function multiply(')).split('\n').slice(0,2).join('\n');
const facadeCode=source.slice(source.indexOf('const facadeStyles='),source.indexOf('for(const [i,space] of streetSpaces.spaces'));
const testFacade=`
function renderFacades(V,catalog,drawIntroDecorFacade){
 const savedVertices=vertices,explore={catalog},npcs=characters;
 const facadeLettering=[],facadeEmitters=[],storefrontClosureBoards=[],cafeStreetFallback=[];
 let cafeStreetEntrance=null;
 vertices=V;
 try{
  ${facadeCode}
  if(cafeStreetEntrance)carveCafeStreetVolume(V,cafeStreetEntrance);
  return {facadeLettering,facadeEmitters,storefrontClosureBoards,cafeStreetEntrance,cafeStreetFallback};
 }finally{vertices=savedVertices;}
}`;
const api=new Function('surfaceMaterialModulation','streetWetGlow','AURORA_BRIDGES','auroraBridgeSpan','auroraTextureGain',
 'drawPremiumFacadeCrown','drawAuroraResidentialBalconies','poolUnderDoor','cafeStreetLink','CAFE_SILL','createCafeAuroresRoom','carveCafeStreetVolume','carveStreetInteriorVolume','clipCafeMesh','createInteriorRoom','premiumRoomPrimitives','drawPremiumCityRoom','characters',
 geometry+software+matrices+testFacade+'; return {V,colliders,clipNear,rasterSoftwareTriangle,prepareSoftwareMesh,softwareColor,box,tri,cylinder,sphere,drawSoftwareMesh,matrix,fillSoftwareSky,drawEnclosedCityBackdrop,exposedWallArtBay,drawAvenueSkybridge,drawAuroraBridgeView,renderFacades,useVertices(arr){vertices=arr;},setDaylight(v){softwareDaylight=v;},setMist(v){softwareMorningMist=v;}};')
 (surfaceMaterialModulation,streetWetGlow,AURORA_BRIDGES,auroraBridgeSpan,auroraTextureGain,drawPremiumFacadeCrown,drawAuroraResidentialBalconies,poolUnderDoor,cafeStreetLink,CAFE_SILL,createCafeAuroresRoom,carveCafeStreetVolume,carveStreetInteriorVolume,clipCafeMesh,createInteriorRoom,premiumRoomPrimitives,drawPremiumCityRoom,characters);
const point=(x,y,w)=>({x,y,w,cx:x*w,cy:y*w});
const raster=(triangles,width=32,height=32)=>{const pixels=new Uint32Array(width*height),depth=new Float32Array(width*height);for(const {v,c} of triangles)api.rasterSoftwareTriangle(...v,c,pixels,depth,width,height);return {pixels,depth};};

test('graphical upgrades preserve every generated building and collider exactly',()=>{
 assert.equal(api.colliders.length,42);
 assert.equal(createHash('sha256').update(JSON.stringify(api.colliders)).digest('hex'),'db7153b85962fbf0e9c755f36dbf303ebf961423c4af32a2548a962edceed71a');
 assert.ok(api.V.length/30<110000,'original local architecture stays within static triangle budget');
 assert.ok(api.V.every(Number.isFinite));
});
test('software depth handles overlapping walls independently of submission order',()=>{
 const back={v:[point(-1,-1,15),point(1,-1,15),point(0,1,15)],c:0xff222222};
 const front={v:[point(-.5,-.5,2),point(.5,-.5,2),point(0,.6,2)],c:0xff88eeaa};
 const a=raster([back,front]),b=raster([front,back]);
 assert.deepEqual(a.pixels,b.pixels);assert.equal(a.pixels[16*32+16],front.c);
 assert.ok(a.depth.every(Number.isFinite));
});
test('reciprocal depth resolves triangles crossing inside the same projected area',()=>{
 const xy=[[-1,-1],[1,-1],[0,1]],sloped={v:xy.map(([x,y],i)=>point(x,y,i===0?1:10)),c:0xff11aa33},flat={v:xy.map(([x,y])=>point(x,y,4)),c:0xffaa2211};
 const a=raster([sloped,flat]),b=raster([flat,sloped]);assert.deepEqual(a.pixels,b.pixels);
 assert.equal(a.pixels[24*32+8],sloped.c);assert.equal(a.pixels[24*32+23],flat.c);
});
test('two floor triangles cover a rectangle without cracks or diagonal strokes',()=>{
 const color=0xff718293,triangles=[{v:[point(-1,-1,4),point(1,-1,4),point(1,1,4)],c:color},{v:[point(-1,-1,4),point(1,1,4),point(-1,1,4)],c:color}];
 const {pixels}=raster(triangles);assert.ok(pixels.every(p=>p===color));
});
test('near-plane clipping remains finite when a wall crosses the camera',()=>{
 const clipped=api.clipNear([point(-.5,-.5,1),point(.5,-.5,1),point(0,.8,-.3)]);
 assert.equal(clipped.length,4);assert.ok(clipped.every(p=>p.w>=.15&&[p.x,p.y,p.cx,p.cy].every(Number.isFinite)));
 const triangles=[];for(let i=1;i<clipped.length-1;i++)triangles.push({v:[clipped[0],clipped[i],clipped[i+1]],c:0xffaabbcc});
 assert.ok(raster(triangles).pixels.some(p=>p===0xffaabbcc));
});
test('paired face triangles share lighting rather than exposing a false diagonal',()=>{
 const before=api.V.length;api.box(0,2,0,8,4,3,[.4,.3,.2],7);const faces=api.prepareSoftwareMesh(api.V).filter(f=>f.i>=before);
 for(let i=0;i<faces.length;i+=2){assert.deepEqual(faces[i].center,faces[i+1].center);assert.equal(api.softwareColor(api.V,faces[i],[0,1.68,6],true),api.softwareColor(api.V,faces[i+1],[0,1.68,6],true));}
});

test('collective energy choice dims only high decorative outdoor emitters',()=>{
 const arr=new Float32Array([0,0,0,0,0,1,.5,.8,.7,1.3]);
 const face={i:0,center:[18,12,-20],n:[0,0,1],material:1.3};
 const original=api.softwareColor(arr,face,[0,1.68,0],false,1),dim=api.softwareColor(arr,face,[0,1.68,0],false,.45);assert.notEqual(dim,original);
 for(const changed of [{...face,center:[18,4,-20]},{...face,center:[2,12,-20]},{...face,material:0},{...face,material:4}])assert.equal(api.softwareColor(arr,changed,[0,1.68,0],false,.45),api.softwareColor(arr,changed,[0,1.68,0],false,1));
 assert.equal(api.softwareColor(arr,face,[0,1.68,0],true,.45),api.softwareColor(arr,face,[0,1.68,0],true,1));
});


test('the furnished loggia keeps the correct door number and skyline fixed while its light follows game time',()=>{
 const building={id:'building-6',label:'Test',h:40,floorCount:9,address:{label:'106 avenue des Lumières'},
  venueIds:[],apartmentIds:['cindy-test','neighbour-test'],roomFloors:{apartments:{'cindy-test':3,'neighbour-test':3}},
  doorNumbers:{apartments:{'cindy-test':390,'neighbour-test':302}}};
 const {tri,box,cylinder,sphere}=api,width=240,height=150,eye=[0,1.68,-5.0],pitch=.11;
 try{
  const a=createInteriorRoom(building,{type:'apartment',residentId:'cindy-test'}),b=createInteriorRoom(building,{type:'apartment',residentId:'neighbour-test'});
  assert.ok(a.signs.some(s=>s.text==='Porte 390 · Niveau 3'));assert.ok(!a.signs.some(s=>s.text.includes('302')));
  assert.ok(b.signs.some(s=>s.text==='Porte 302 · Niveau 3'));assert.ok(!b.signs.some(s=>s.text.includes('390')));
  const verts=[];api.useVertices(verts);
  const ops={box,tri,cylinder,sphere};a.draw(premiumRoomPrimitives(ops,a));drawPremiumCityRoom(ops,a);
  const vp=api.matrix(eye,0,pitch,width/height),arr=new Float32Array(verts);
  const render=day=>{
   api.setDaylight(day);const pixels=new Uint32Array(width*height),depth=new Float32Array(width*height);
   api.fillSoftwareSky(pixels,width,height,pitch,true);
   api.drawSoftwareMesh(arr,vp,eye,true,pixels,depth,width,height);
   return {pixels,depth};
  };
  const day=render(1),night=render(0);
  assert.deepEqual(day.depth,night.depth,'same geometry and vantage');
  const count=day.pixels.reduce((n,p,i)=>n+(p!==night.pixels[i]),0);
  assert.ok(count>2000&&count<14000,'daylight changes strictly the visible window scene: '+count);
  const p=42*width+110;
  assert.ok((day.pixels[p]&255)>(night.pixels[p]&255)+20,'the sky through the loggia brightens');
  assert.deepEqual(day.pixels.slice(width*134),night.pixels.slice(width*134),'near floor is unchanged');
 }finally{api.setDaylight(0);api.useVertices(api.V);}
});

test('street rollback matches the earlier asphalt, curb and marking mesh exactly except for finishes',()=>{
 const positions=[],materials=new Set();
 for(let i=0;i<api.V.length;i+=30){
  if(![i,i+10,i+20].every(j=>api.V[j+4]===1&&api.V[j+1]>=-.11&&api.V[j+1]<=.08))continue;
  for(const j of [i,i+10,i+20]){positions.push(...api.V.slice(j,j+9));materials.add(api.V[j+9]);}
 }
 // Captured independently from the street before the ribbons and medallions.
 assert.equal(createHash('sha256').update(JSON.stringify(positions)).digest('hex'),'8b646e2c9428dc43a9d3d302553663deb0030698a6fed30927d2892f7dc91421');
 assert.ok(materials.has(-3)&&materials.has(18));
 assert.doesNotMatch(source,/drawAuroraPaving|drawGardenWayfinding/);
 assert.match(source,/drawEnclosedCityBackdrop\(box,tri,sign=>facadeLettering.push\(sign\)\)/);assert.doesNotMatch(source,/drawAuroraRidges\(tri\)/);assert.match(source,/drawAuroraResidentialBalconies\(\{box,tri,cylinder\},b\)/);
});

test('finer asphalt and paving show in the actual street render without changing scene depth',()=>{
 const arr=Float32Array.from(api.V),old=arr.slice();
 for(let i=9;i<old.length;i+=10){
  if(old[i]===-3)old[i]=-2;
  else if(old[i]===18)old[i]=old[i-8]>.05?8:7;
 }
 const width=180,height=112;
 for(const [eye,yaw,pitch] of [[[0,1.68,16],.11,-.25],[[9.75,1.68,16],.12,-.39]]){
  const vp=api.matrix(eye,yaw,pitch,width/height),render=(geom)=>{
   const pixels=new Uint32Array(width*height),depth=new Float32Array(width*height);
   api.fillSoftwareSky(pixels,width,height,pitch,false);api.drawSoftwareMesh(geom,vp,eye,false,pixels,depth,width,height);return {depth,pixels};
  };
  try{
   api.setDaylight(1);
   const a=render(arr),b=render(old);
   assert.deepEqual(a.depth,b.depth);
   const changed=a.pixels.reduce((n,x,i)=>n+(x!==b.pixels[i]),0);assert.ok(changed>700&&changed<width*height*.8,'visible material rather than geometry changes: '+changed);
  }finally{api.setDaylight(0);}
 }
});

test('Aurora street reference changes real facade and wet surface pixels without changing navigation geometry',()=>{
 const width=300,height=168,eye=[6.1,1.68,20],yaw=.06,pitch=.02;
 const vp=api.matrix(eye,yaw,pitch,width/height),arr=Float32Array.from(api.V);
 const bare=arr.slice();
 let brick=0,concrete=0;
 for(let i=9;i<bare.length;i+=10){
  if(bare[i]===19)brick++;
  if(bare[i]===20)concrete++;
  if(bare[i]===19||bare[i]===20)bare[i]=3;
 }
 assert.ok(brick>40&&concrete>40);
 const draw=(geometry,day)=>{
  api.setDaylight(day);
  const pixels=new Uint32Array(width*height),depth=new Float32Array(width*height);
  api.fillSoftwareSky(pixels,width,height,pitch,false);
  api.drawSoftwareMesh(geometry,vp,eye,false,pixels,depth,width,height);
  return {pixels,depth};
 };
 try{
  const a=draw(arr,.2),b=draw(bare,.2),day=draw(arr,.94);
  assert.deepEqual(a.depth,b.depth);assert.deepEqual(a.depth,day.depth);
  assert.ok(a.pixels.reduce((n,p,i)=>n+(p!==b.pixels[i]),0)>380,'brick/cast-concrete visibly change the rendered street');
  assert.ok(a.pixels.reduce((n,p,i)=>n+(p!==day.pixels[i]),0)>9000,'the overcast light follows time of day');
  assert.equal(streetWetGlow(0,1.4),0);
  assert.ok(Array.from({length:90},(_,i)=>streetWetGlow(7.4,i/5)).some(x=>x>.4));
  assert.doesNotMatch(source.slice(source.indexOf('const facadeStyles='),source.indexOf('function fillShopWindow')),/#ffe2ed|#ffeaf6|#ecdfff|#f1e3ff/);
  if(process.env.AURORA_STUDY_PPM){
   const rgb=Buffer.alloc(width*height*3);
   for(let i=0;i<a.pixels.length;i++){const p=a.pixels[i];rgb[i*3]=p&255;rgb[i*3+1]=(p>>>8)&255;rgb[i*3+2]=(p>>>16)&255;}
   fs.writeFileSync(process.env.AURORA_STUDY_PPM,Buffer.concat([Buffer.from('P6\n'+width+' '+height+'\n255\n'),rgb]));
  }
 }finally{api.setDaylight(0);}
});

test('the revised avenue uses two thin turquoise bridge edges and a bounded orange, green and blue storefront palette',()=>{
 const parts=[];new Function('AURORA_BRIDGES','auroraBridgeSpan',geometry+'; return drawAvenueSkybridge;')(AURORA_BRIDGES,auroraBridgeSpan)((...args)=>parts.push(args),-32);
 const edges=parts.filter(p=>p[7]===1.68),glass=parts.filter(p=>p[7]===4),lamps=parts.filter(p=>p[7]===1.2);
 assert.equal(edges.length,4);assert.equal(glass.length,22);assert.equal(lamps.length,16);
 assert.ok(edges.every(([,,z,w,h,,[r,g,b]])=>Math.abs(z+32)>1.5&&w>30&&h<.06&&g>b&&b>r));
 assert.ok(parts.every(([,y,,,h])=>y-h/2>14));
 const palette=source.slice(source.indexOf('const streetNeonPalette'),source.indexOf('function fillShopWindow'));
 const neon=new Function(palette+';return streetNeonForShop;')();
 assert.deepEqual(['cafe','plants','screen','civic','bar'].map(neon),[[1,.60,.23],[.30,.87,.46],[.29,.66,1],[.19,.86,.92],[1,.60,.23]]);
 const build=source.slice(source.indexOf('function buildFacadeBay'),source.indexOf('drawAuroraRidges(tri)'));
 assert.ok(.668+.018/2>.40+.52/2,'the accent is in front of the canopy, not hidden inside it');
 assert.match(build,/part\(0,3\.12,\.668,width\*\.91,\.031,\.018,streetNeonForShop\(kind\)/);
});

test('storm sky follows the camera in 3D, keeps a cool palette and changes continuously with daylight',()=>{
 const w=128,h=72;
 const draw=(yaw,day,indoor=false)=>{api.setDaylight(day);const p=new Uint32Array(w*h);api.fillSoftwareSky(p,w,h,.20,indoor,yaw);return p;};
 const night=draw(0,0),turned=draw(.42,0),day=draw(0,1);
 assert.deepEqual(night,draw(0,0));
 assert.ok(night.filter((p,i)=>p!==turned[i]).length>night.length*.93);
 assert.ok(night.every((p,i)=>(p&255)<(p>>>8&255)&&(p>>>8&255)<=(p>>>16&255)&&(p&255)<(day[i]&255)));
 assert.ok(new Set(night.slice(0,w*23)).size>180,'cloud patches vary across the sky, not just by elevation');
 assert.deepEqual(draw(.42,0,true),draw(0,1,true));
 api.setDaylight(0);
});

test('the reference viewpoint renders real storefronts and balconies on the unchanged avenue',()=>{
 const catalog=ensureSafeEntrances(buildInteriorCatalog([...api.colliders,{x:0,z:-115,w:16.7,d:13.7,h:64}],characters,PLACES,{streetFrontages:true}));
 const mesh=api.V.slice(),{tri,box}=api;api.useVertices(mesh);
 try{
  for(const bridge of AURORA_BRIDGES){const span=auroraBridgeSpan(bridge,api.colliders);assert.ok(span,bridge.id+' has two actual towers');api.drawAvenueSkybridge(box,bridge.z,span);}
  const metadata=api.renderFacades(mesh,catalog,drawIntroDecorFacade);
  assert.ok(metadata.cafeStreetEntrance,'the real café bay opens onto its own street');
  assert.ok(metadata.cafeStreetFallback.length>0&&metadata.cafeStreetFallback.every(Number.isFinite));
  assert.ok(metadata.facadeEmitters.length>=12,String(metadata.facadeEmitters.length));assert.ok(metadata.facadeLettering.some(s=>s.text.includes('Café')));
  assert.equal(catalog.buildings.filter(b=>metadata.facadeLettering.some(s=>s.text===b.label)).length,43);
  for(const {address} of catalog.buildings)assert.ok(metadata.facadeLettering.some(s=>s.text===address.street));
  const w=480,h=270,pitch=.125,eye=[0,1.68,-2],vp=api.matrix(eye,0,pitch,w/h);
  const draw=geometry=>{const pixels=new Uint32Array(w*h),depth=new Float32Array(w*h);api.fillSoftwareSky(pixels,w,h,pitch,false);api.drawSoftwareMesh(Float32Array.from(geometry),vp,eye,false,pixels,depth,w,h);return {pixels,depth};};
  api.setDaylight(.13);const result=draw(mesh),base=draw(api.V);
  assert.ok(result.pixels.reduce((n,x,i)=>n+(x!==base.pixels[i]),0)>3000);
  assert.ok(result.depth.some(q=>q===0),'actual sky remains visible above the street');
  const fixture=catalog.buildings.find(b=>!b.decorOnly&&b.h>=6&&Math.abs(b.x)<26&&b.door);
  const nx=Math.round(-Math.sin(fixture.door.yaw)),nz=Math.round(Math.cos(fixture.door.yaw));
  const undecorated=api.V.slice();
  api.useVertices(undecorated);
  api.renderFacades(undecorated,catalog,()=>0);
  const points=[];
  drawIntroDecorFacade((a,b,c)=>points.push(a,b,c),fixture,0);
  const target=points[0],view=[target[0]+nx*5,3.6,target[2]+nz*5],camera=api.matrix(view,Math.atan2(-nx,nz),.23,w/h);
  const fixtureFrame=geometry=>{
   const colors=new Uint32Array(w*h),distances=new Float32Array(w*h);
   api.drawSoftwareMesh(geometry,camera,view,false,colors,distances,w,h);
   return colors;
  };
  const baseFrame=fixtureFrame(undecorated),accentFrame=fixtureFrame(mesh);
  assert.ok(baseFrame.reduce((sum,p,i)=>sum+(p!==accentFrame[i]),0)>30,'actual imported facade geometry contributes screen pixels');
  const board=metadata.storefrontClosureBoards.find(b=>b.venueId==='epicerie'),signMesh=[];
  assert.ok(board,'a physical sign anchor is attached to the actual grocery storefront');
  api.useVertices(signMesh);
  drawStorefrontClosure({tri},board,['FERMÉ','Réouverture prévue','09 h 00'],()=>{});
  assert.ok(signMesh.length>0);
  const doorEye=[board.x+board.nx*3.1,1.68,board.z+board.nz*3.1],doorVP=api.matrix(doorEye,Math.atan2(-board.nx,board.nz),0,w/h);
  const doorFrame=closed=>{
   const pixels=new Uint32Array(w*h),depth=new Float32Array(w*h);
   api.drawSoftwareMesh(mesh,doorVP,doorEye,false,pixels,depth,w,h);
   if(closed)api.drawSoftwareMesh(signMesh,doorVP,doorEye,false,pixels,depth,w,h,true);
   return pixels;
  };
  const openDoor=doorFrame(false),closedDoor=doorFrame(true);
  assert.ok(closedDoor.reduce((n,x,i)=>n+(x!==openDoor[i]),0)>375,'the sign is visible and not buried behind the facade');

  if(process.env.AURORA_COMPLETE_PPM){
   const rgb=Buffer.alloc(w*h*3);for(let i=0;i<result.pixels.length;i++){const p=result.pixels[i];rgb[i*3]=p&255;rgb[i*3+1]=p>>>8&255;rgb[i*3+2]=p>>>16&255;}
   fs.writeFileSync(process.env.AURORA_COMPLETE_PPM,Buffer.concat([Buffer.from('P6\n'+w+' '+h+'\n255\n'),rgb]));
  }
 }finally{api.useVertices(api.V);api.setDaylight(0);}
});

test('the generated finish changes actual asphalt and brushed steel pixels without changing depth',()=>{
 const mesh=[],eye=[0,1.68,3.3],yaw=0,pitch=-.16,w=180,h=112;
 api.useVertices(mesh);
 try{
  api.box(0,-.09,-1,8,.18,12,[.13,.16,.18],-3);
  api.box(0,1.13,-1.85,2.4,1.9,.1,[.30,.35,.38],9);
  const geom=Float32Array.from(mesh),vp=api.matrix(eye,yaw,pitch,w/h);
  const draw=enabled=>{const p=new Uint32Array(w*h),d=new Float32Array(w*h);api.drawSoftwareMesh(geom,vp,eye,false,p,d,w,h,false,1,enabled);return {p,d};};
  const a=draw(false),b=draw(true);
  assert.deepEqual(a.d,b.d);
  for(const [name,minY,maxY,minimum] of [['steel',29,65,220],['asphalt',78,111,600]]){
   let changed=0;for(let y=minY;y<maxY;y++)for(let x=45;x<135;x++)if(a.p[y*w+x]!==b.p[y*w+x])changed++;
   assert.ok(changed>minimum,name+': '+changed+' textured pixels');
  }
 }finally{api.useVertices(api.V);}
});

test('the bar and café have distinct silhouettes, typography and neon rather than a common recolored plate',()=>{
 const sc=source.slice(source.indexOf('const streetNeonPalette'),source.indexOf('function fillShopWindow'));
 const design=source.slice(source.indexOf('const shopSignMode'),source.indexOf('function buildFacadeBay'));
 const draw=new Function(sc+design+';return drawShopIdentity;')();
 const spec=kind=>{
  const parts=[],letters=[],faces=[],mode=draw((...a)=>parts.push(a),(...a)=>letters.push(a),kind,{label:'Nom du lieu'},4,[.2,.3,.3],'#fff',[.3,.4,.5],'700 100px Georgia',(...a)=>faces.push(a));
  assert.ok(parts.every(a=>a[1]-a[4]/2>=3.25));
  assert.ok(letters.some(a=>a[0]==='Nom du lieu'));
  return {parts,letters,faces,mode};
 };
 const bar=spec('bar'),cafe=spec('cafe'),screen=spec('screen'),movie=spec('cinema');
 assert.equal(new Set([bar.mode,cafe.mode,screen.mode,movie.mode]).size,4);
 assert.notDeepEqual(bar.faces[0][0],cafe.faces[0][0]);
 assert.notEqual(bar.letters.find(a=>a[0]==='Nom du lieu')[7],cafe.letters.find(a=>a[0]==='Nom du lieu')[7]);
 assert.ok(bar.faces.some(a=>a[4]===21));assert.ok(cafe.faces.some(a=>a[4]===8));
 assert.ok(screen.letters.some(a=>a[0]==='MODULES · CIRCUITS'));assert.ok(movie.letters.some(a=>a[0]==='PROJECTIONS'));
});

test('side walls render painted façades with their own art; their geometry never occupies a garden path',()=>{
 const {box,tri}=api,mesh=[];
 api.useVertices(mesh);
 try{api.drawEnclosedCityBackdrop(box,tri);}
 finally{api.useVertices(api.V);}
 assert.ok(mesh.every(Number.isFinite));assert.ok(mesh.length/30<18000);
 for(let i=0;i<mesh.length;i+=10){
  const [x,y,z]=mesh.slice(i,i+3);
  assert.ok(y>=0);
  if(z>=-40.48&&z<=-23.52&&y>.075)assert.ok(Math.abs(x)>=28.54,'garden crossing remains empty except for flush paper');
 }
 const w=424,h=256,night=.12,eye=[22,1.68,-32],vp=api.matrix(eye,Math.PI/2,.07,w/h);
 const pixels=new Uint32Array(w*h),depth=new Float32Array(w*h);
 api.fillSoftwareSky(pixels,w,h,.07,false);api.setDaylight(night);
 try{api.drawSoftwareMesh(Float32Array.from(mesh),vp,eye,false,pixels,depth,w,h);}
 finally{api.setDaylight(0);}
 assert.ok(depth.filter(x=>x>0).length>25000,'the actual rasterizer sees a near wall from the public garden');
 const hues=new Set();
 for(let i=0;i<pixels.length;i++)if(depth[i]>0){const p=pixels[i],r=p&255,g=p>>>8&255,b=p>>>16&255;
  if(g>r*1.13&&g>b*.98)hues.add('green');
  if(r>g*1.14&&r>b*1.35)hues.add('orange');
  if(b>r*1.35&&b>g*1.15)hues.add('blue');
 }
 assert.ok(hues.size>=2,'multiple stencil pigments appear in the real scene');
 if(process.env.AURORA_WALL_PPM){
  const rgb=Buffer.alloc(w*h*3);for(let i=0;i<pixels.length;i++){rgb[i*3]=pixels[i]&255;rgb[i*3+1]=pixels[i]>>>8&255;rgb[i*3+2]=pixels[i]>>>16&255;}
  fs.writeFileSync(process.env.AURORA_WALL_PPM,Buffer.concat([Buffer.from('P6\n'+w+' '+h+'\n255\n'),rgb]));

 }
});

test('a foreground actor hides wall lettering, while a face behind the wall does not, in the real depth buffer',()=>{
 const scene=[],ink=[],actor=[],distant=[],width=164,height=114,eye=[0,1.68,2.6],vp=api.matrix(eye,0,0,width/height);
 api.useVertices(scene);
 api.box(0,1.68,-2.2,5,2.8,.2,[.21,.31,.34],20);
 const rgba=new Uint8Array(8*7*4);
 for(let y=0;y<7;y++)for(let x=0;x<8;x++)if(x===0||x===7||y===3)rgba[(y*8+x)*4+3]=255;
 const rectangles=facadeInkRuns(rgba,8,7);
 assert.equal(rectangles.length,5);
 api.useVertices(ink);drawFacadeInk(api.tri,{x:0,y:1.68,z:-2.085,nx:0,nz:1,tx:1,tz:0,width:2,height:.62,color:'#edffcf'},{width:8,height:7,rectangles});
 api.useVertices(actor);api.sphere(0,1.68,-.30,.38,[.59,.39,.28]);
 api.useVertices(distant);api.sphere(0,1.68,-2.85,.30,[.59,.39,.28]);
 api.useVertices(api.V);api.setDaylight(.22);
 function frame(...batches){
  const pixels=new Uint32Array(width*height),depth=new Float32Array(width*height);
  for(const arr of batches)api.drawSoftwareMesh(Float32Array.from(arr),vp,eye,false,pixels,depth,width,height,true);
  return pixels;
 }
 try{
  const index=(height>>1)*width+(width>>1);
  const wall=frame(scene),sign=frame(scene,ink);
  assert.notEqual(wall[index],sign[index]);
  assert.equal(frame(scene,ink,actor)[index],frame(scene,actor)[index]);
  assert.equal(frame(actor,scene,ink)[index],frame(scene,actor)[index]);
  assert.equal(frame(scene,ink,distant)[index],sign[index]);
  assert.match(source,/applyFacadePaint\(tri,facadeLettering/);
  assert.doesNotMatch(source,/facade-letter-layer|function drawFacadeLettering/);
 }finally{api.setDaylight(0);}
});

test('graffiti occupies wholly exposed wall, and actual baked image quads keep independent UVs',()=>{
 const {exposedWallArtBay}=api;
 assert.deepEqual(exposedWallArtBay(1,13,0,6,[]),{u:0,width:5.34});
 const partly=exposedWallArtBay(1,13,0,6,[{x:17,z:-2,w:11,d:4}]);
 assert.ok(partly.u-partly.width/2>=.579);
 assert.equal(exposedWallArtBay(1,13,0,6,[{x:17,z:0,w:11,d:7}]),null);
 const mesh=[],signs=[];api.useVertices(mesh);
 try{api.drawEnclosedCityBackdrop(api.box,api.tri,sign=>signs.push(sign));}
 finally{api.useVertices(api.V);}
 assert.ok(signs.length>=12);
 assert.equal(new Set(signs.map(s=>s.text)).size,signs.length,'no repeated design in the playable world');
 assert.ok(new Set(signs.map(s=>s.tagStyle)).size>=5);
 assert.ok(signs.every(s=>s.tag&&api.colliders.every(b=>Math.sign(b.x)!==Math.sign(s.x)||Math.abs(b.x)-b.w/2>Math.abs(s.x)+1.29||
  Math.abs(b.z-s.z)>=(b.d+s.width)/2)));
 const alloc=facadeTextureAllocator(64),uploaded=[];
 const one=alloc('first',20,10,(x,y)=>{uploaded.push([x,y]);return true;});
 assert.equal(alloc('first',20,10,()=>assert.fail('reuse')),one);
 const two=alloc('second',20,10,(x,y)=>{uploaded.push([x,y]);return true;});
 assert.ok(two.u0>one.u1);assert.equal(uploaded.length,2);
 const out=[];drawFacadeTexture((...a)=>out.push(a),signs[0],one);
 assert.equal(out.length,2);assert.ok(out.every(tri=>tri[5]===31));
 assert.deepEqual(out[0][6].map(s=>s.slice(0,2)),[[one.u0,one.v0],[one.u1,one.v0],[one.u1,one.v1]]);
 assert.match(source,/texture2D\(uFacadePaint,vC\.xy\).*discard/);
});

test('morning mist comes and goes on selected game days, shades distant surfaces, and leaves the interior intact',()=>{
 assert.equal(auroraMorningMist(360),0);
 assert.ok(auroraMorningMist(1440+360)>.5);
 assert.equal(auroraMorningMist(1440+550),0);
 assert.equal(auroraMorningMist(1440+240),0);
 assert.equal(auroraMorningMist(-1),0);
 const face={i:0,n:[0,0,1],material:20,center:[0,1,-56]},geometry=[0,1,-56,0,0,1,.23,.26,.25,20],eye=[0,1,0];
 api.setDaylight(.30);
 try{
  const outdoors=api.softwareColor(geometry,face,eye,false),indoors=api.softwareColor(geometry,face,eye,true);
  api.setMist(auroraMorningMist(1440+360));
  assert.notEqual(api.softwareColor(geometry,face,eye,false),outdoors);
  assert.equal(api.softwareColor(geometry,face,eye,true),indoors);
 }finally{api.setMist(0);api.setDaylight(0);}
});

test('the south vista ends in solid walls outside the playable curb, not an invisible stop in an open lane',()=>{
 const mesh=[];
 api.useVertices(mesh);
 try{api.drawEnclosedCityBackdrop(api.box,api.tri);}
 finally{api.useVertices(api.V);}
 for(const x of [-12,-8,-4,0,4,8,12]){
  assert.equal(auroraPublicGround(x,31.45),true);
  assert.equal(auroraPublicGround(x,32),false);
  assert.ok(api.prepareSoftwareMesh(mesh).some(f=>f.n[2]===-1&&f.center[2]>31.8&&f.center[2]<32.1&&Math.abs(f.center[0]-x)<2.1&&f.center[1]>2&&f.center[1]<6));
 }
});

test('optical inspection scales the world without shifting the view or extending interaction reach',async()=>{
 const {createCameraFraming}=await import('../public/presentation.js'),camera=createCameraFraming();
 const eye=[0,1.68,2.6],a=api.matrix(eye,0,0,1.5),b=api.matrix(eye,0,0,1.5,1.5);
 assert.ok(Math.abs(b[0]-a[0]*1.5)<1e-6&&Math.abs(b[5]-a[5]*1.5)<1e-6);
 assert.equal(b[11],a[11]);assert.equal(b[14],a[14]);assert.equal(b[15],a[15]);
 camera.step(0);camera.cycle();
 const frame=camera.step(1/60);
 assert.ok(frame>1&&frame<1.5);
 for(let i=0;i<120;i++)camera.step(1/60);
 assert.equal(camera.value,1.5);assert.equal(camera.cycle(),1.9);
 assert.equal(camera.cycle(),1);
 camera.turn(-144);assert.ok(camera.target>1);camera.step(.2,{scope:'another-room'});
 assert.equal(camera.target,1);assert.equal(camera.step(.1,{enabled:false}),1);
 const quiet=createCameraFraming({reducedMotion:true});
 quiet.step(0);quiet.turn(-60);assert.equal(quiet.step(.01),quiet.target);
 assert.match(source,/else renderSoftware\(vp,eye,\{zoom\}\)/);
 assert.match(source,/e\.ctrlKey\|\|e\.metaKey/);
});

test('balise Prismatique: the same avenue changes only at the real service wall in the isolated candidate',async()=>{
 const local=await import('../public/urban-art.js');
 let baseline=local,variant=local,override=true;
 if(process.env.NEON_COMPILED_PRISM==='1'){
  async function methods(worker){
   const fetch=async path=>{
    const response=await worker.fetch(new Request('https://candidate.invalid'+path),Object.freeze({}));
    assert.equal(response.status,200);return response.text();
   };
   assert.equal(await fetch('/game.js'),source,'both workers must serve the same tested rendering code');
   const data=await fetch('/urban-art.js');
   return import('data:text/javascript;base64,'+Buffer.from(data).toString('base64'));
  }
  baseline=await methods((await import('../dist/server/baseline.js')).default);
  variant=await methods((await import('../dist/server/index.js')).default);
  assert.equal(baseline.AVENUE_ART_TRIAL,false);
  assert.equal(variant.AVENUE_ART_TRIAL,true);
  override=false;
 }
 const {paintWorkshopPrism}=variant;
 // A small CPU implementation of the Canvas path calls records the actual
 // stencil, then the game's own ink mesh and z-buffer draw it on the street.
 const polygons=[];let points;
 paintWorkshopPrism({save(){},restore(){},scale(){},beginPath(){points=[];},
  moveTo(x,y){points.push([x,y]);},lineTo(x,y){points.push([x,y]);},
  closePath(){},fill(){polygons.push({points,fill:true});},stroke(){polygons.push({points,fill:false});}},240,150,false);
 assert.equal(polygons.length,7);
 function hasInk(x,y,{points,fill}){
  let inside=false;
  for(let i=0;i<points.length-(fill?0:1);i++){
   const [a,b]=points[i],[c,d]=points[(i+1)%points.length];
   if(fill){if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;}
   else{
    const t=Math.max(0,Math.min(1,((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2)));
    if(Math.hypot(x-a-t*(c-a),y-b-t*(d-b))<2)return true;
   }
  }
  return inside;
 }
 const inkWidth=96,inkHeight=60,rgba=new Uint8Array(inkWidth*inkHeight*4);
 for(let i=0;i<inkWidth*inkHeight;i++)if(polygons.some(p=>hasInk((i%inkWidth+.5)*240/inkWidth,(Math.floor(i/inkWidth)+.5)*150/inkHeight,p)))rgba[i*4+3]=255;
 const rectangles=facadeInkRuns(rgba,inkWidth,inkHeight);
 assert.ok(rectangles.length>30);
 const backdrop=api.V.slice();
 api.useVertices(backdrop);
 try{api.drawEnclosedCityBackdrop(api.box,api.tri);}finally{api.useVertices(api.V);}
 const pose=variant.avenuePrismPreviewPose({qa:true,request:'1',...(override?{enabled:true}:{})});
 assert.deepEqual(pose,local.AVENUE_PRISM_VIEW);
 assert.equal(baseline.avenuePrismPreviewPose({qa:false,request:'1'}),null);
 const w=260,h=154;
 function render(module,flags,camera=pose){
  const {x,z,yaw,pitch}=camera,eye=[x,1.68,z],vp=api.matrix(eye,yaw,pitch,w/h);
  const vertices=backdrop.slice();
  api.useVertices(vertices);
  try{
   if(module.avenueArtTrial(flags))module.drawFacadeInk(api.tri,module.avenuePrismDecal(),{rectangles,width:inkWidth,height:inkHeight});
   const pixels=new Uint32Array(w*h),depth=new Float32Array(w*h);
   api.setDaylight(.8);
   api.fillSoftwareSky(pixels,w,h,pitch,false,yaw);
   api.drawSoftwareMesh(Float32Array.from(vertices),vp,eye,false,pixels,depth,w,h);
   return {pixels,depth};
  }finally{api.useVertices(api.V);api.setDaylight(0);}
 }
 const selectedTrial=override?{enabled:true}:{};
 const before=render(baseline,{qa:true,request:'1'}),candidate=render(variant,{qa:true,request:'1',...selectedTrial});
 const differences=[];
 for(let i=0;i<before.pixels.length;i++)if(before.pixels[i]!==candidate.pixels[i])differences.push(i);
 assert.ok(differences.length>120 && differences.length<2000,'stencil pixels depth-tested at the wall: '+differences.length);
 assert.ok(differences.every(i=>before.depth[i]>0&&candidate.depth[i]>before.depth[i]),'all changed pixels are immediately in front of an actual surface');
 assert.ok(differences.every(i=>i%w>w*.28&&i%w<w*.72&&Math.floor(i/w)>h*.22&&Math.floor(i/w)<h*.69),'not an overlay or full-scene change');
 assert.deepEqual(render(variant,{qa:false,request:'1',...selectedTrial}),before);
 assert.deepEqual(render(variant,{qa:true,request:null,...selectedTrial}),before);
 assert.deepEqual(render(baseline,{qa:true,request:'1'}),before,'rollback restores the original raster and depth');
 // The side angle still sees paint at a new screen position; a camera
 // behind the opaque wall sees no paint, even with the trial selected.
 const side={...pose,x:pose.x+2,yaw:Math.atan2(-2,-6.78)};
 const sideBase=render(baseline,{qa:true,request:'1'},side);
 const sideCandidate=render(variant,{qa:true,request:'1',...selectedTrial},side);
 const sideDiff=sideCandidate.pixels.reduce((n,p,i)=>n+Number(p!==sideBase.pixels[i]),0);
 assert.ok(sideDiff>100&&sideDiff<2000,'a side angle still sees the wall mark');
 assert.notDeepEqual(sideCandidate.pixels,candidate.pixels);
 const behind={...pose,z:35,yaw:0};
 assert.deepEqual(render(variant,{qa:true,request:'1',...selectedTrial},behind),
  render(baseline,{qa:true,request:'1'},behind),'the opaque wall hides the mark from behind');

});

test('GOD-T06: the candidate start button enters the scene at the measured camera without the arrival intro',async()=>{
 const {avenuePrismPreviewPose,AVENUE_PRISM_VIEW}=await import('../public/urban-art.js');
 const enter=source.slice(source.indexOf('async function enterWorld('),source.indexOf('\nfunction arrivalView('));
 const start=source.match(/^\$\('#start'\)\.onclick=\(\)=>\{[\s\S]*?^\};/m)?.[0];
 assert.ok(start,'extract only the start handler, not adjacent keyboard or observer code');
 for(const [trial,qa,allowed,request] of [[false,true,true,'1'],[true,true,true,'1'],
                                         [true,true,true,'0'],[false,true,true,'0'],
                                         [true,false,true,'1'],[true,true,false,'1'],[true,true,true,null]]){
  const preview=trial&&qa&&request!==null,entered=preview&&allowed;
  let began=0,opened=0,saved=0,labEntries=0,bags=0;
  const nodes=new Map(),$=k=>{if(!nodes.has(k))nodes.set(k,{});return nodes.get(k);};
  const player={x:10,z:10};
  const deps={$,
   qaMode:qa,cafeTrial:false,openInSeuil:!qa,cafeAurores:{load(){}},query:new URLSearchParams(request===null?{}:{artTrial:request}),
   avenuePrismPreviewPose:opts=>avenuePrismPreviewPose({...opts,enabled:trial}),
   acquireWorld:async()=>allowed,groundCourts:new Map(),stored:null,cityObserver:{startSession(){began++;}},
   storageAvailable:false,explore:{enterAtSeuilForOpening(){labEntries++;return true;},equipArrivalBag(){bags++;return true;},restoreLocation:()=>assert.fail('the QA candidate does not restore the previous room'),campaignView:{}},
   restoreAirRoof:()=>assert.fail('the QA candidate does not restore a roof'),
   graphics:{sound:false},syncCitySound(){},toast(){},refreshLifeUI(){},saveLife(){saved++;},canvas:{focus(){}},
   player,openArrivalRoom(){opened++;},showArrival:true
  };
  new Function(...Object.keys(deps),'let started=false, openingBusy=false,last=0,airRoof=null,airGroundResidence=null;\n'+enter+'\n'+start)(...Object.values(deps));
  $('#start').onclick();
  await new Promise(setImmediate);
  assert.equal(opened,qa&&!preview?1:0);
  assert.equal(labEntries,!qa&&allowed?1:0);assert.equal(bags,labEntries);
  assert.equal(began,entered||labEntries?1:0);assert.equal(saved,began);
  assert.deepEqual(player,entered?AVENUE_PRISM_VIEW:{x:10,z:10});
 }
});
