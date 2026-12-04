import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {surfaceMaterialModulation} from '../public/surface-materials.js';
import {createStreetSpaces} from '../public/street-spaces.js';

// CPU-only regressions. These execute the actual renderer without a browser,
// GPU, DOM, network, save data, or machine-dependent timing assertions.
const source=fs.readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const geometry=source.slice(source.indexOf('let seed=7814'),source.indexOf('const vertexSrc'));
const primitives=geometry.slice(0,geometry.indexOf('const solid='));
const camera=source.slice(source.indexOf('function multiply('),source.indexOf('let player='));
const software=source.slice(source.indexOf('function project('),source.indexOf('function drawAtmosphere('));
const chunkSelection='const chunks=dynamicMesh?[{start:0,end:faces.length}]:prepareSoftwareChunks(arr,faces);';

function renderer({city=false,unculled=false}={}){
 assert.ok(software.includes(chunkSelection),'update the unculling oracle if the renderer changes');
 // The oracle traverses every face in the same order. Its infinite chunk
 // cannot be rejected; original per-face clipping and depth tests still run.
 let code=unculled?software.replace(chunkSelection,'const chunks=[{start:0,end:faces.length,x:0,y:0,z:0,r:Infinity}];'):software;
 code=code.replace('const faces=prepareSoftwareMesh(arr,dynamicMesh),planes=[];','if(!dynamicMesh)staticDraws++; const faces=prepareSoftwareMesh(arr,dynamicMesh),planes=[];');
 const canvas={width:160,height:90},explore={indoors:false,worldConsequences:{decorativePower:1}},player={pitch:0};
 const soft={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};
 return new Function('surfaceMaterialModulation','canvas','explore','player','soft',
  (city?geometry:primitives)+camera+'let staticDraws=0;'+code+`;return {
   V,D,matrix,prepareSoftwareMesh,prepareSoftwareChunks,drawSoftwareMesh,renderSoftware,canvas,explore,player,
   build(draw){const previous=vertices,arr=[];vertices=arr;try{draw({box,cylinder,sphere});}finally{vertices=previous;}return arr;},
   addGardens(draw){const previous=vertices;vertices=V;try{draw({box,cylinder,sphere});}finally{vertices=previous;}},
   setGeometry(arr){activeGeometry=arr;},
   get frame(){return softwareFrame;},get staticDraws(){return staticDraws;}
  };`)(surfaceMaterialModulation,canvas,explore,player,soft);
}

const hash=array=>createHash('sha256').update(new Uint8Array(array.buffer,array.byteOffset,array.byteLength)).digest('hex');
const image=(api,arr,{eye=[0,1.68,6],yaw=0,pitch=0,aspect=16/9,width=240,indoor=false,dynamic=false}={})=>{
 const height=Math.round(width/aspect),pixels=new Uint32Array(width*height),depth=new Float32Array(width*height);
 api.drawSoftwareMesh(arr,api.matrix(eye,yaw,pitch,aspect),eye,indoor,pixels,depth,width,height,dynamic);
 return {pixels,depth};
};
function equalImage(actual,expected,label){
 assert.equal(hash(actual.pixels),hash(expected.pixels),label+': exact pixels');
 assert.equal(hash(actual.depth),hash(expected.depth),label+': exact Float32 depth');
}
const faceValues=faces=>faces.map(({i,center,radius,n,material})=>({i,center:[...center],radius,n:[...n],material}));

test('dynamic face refresh reuses records and matches a cold mesh across changing sizes and poses',()=>{
 const api=renderer(),dynamic=[];
 for(let frame=0;frame<32;frame++){
  const count=[2,2,5,1,0,3,3,1][frame%8],next=api.build(({box})=>{
   for(let i=0;i<count;i++)box((i-1)*1.1+Math.sin(frame*.2)*.2,.8+i*.1,-i*.7,1,.9,1,[.2+i*.06,.5,.6],frame%3===0?6:0);
   // Skipped sky faces must not leave stale entries when material counts change.
   if(frame%2)box(0,4,-8,2,1,1,[.1,.1,.1],-5);
  });
  dynamic.length=next.length;for(let i=0;i<next.length;i++)dynamic[i]=next[i];
  const warm=api.prepareSoftwareMesh(dynamic,true),before=warm[0];
  const cold=api.prepareSoftwareMesh([...dynamic]);
  assert.deepEqual(faceValues(warm),faceValues(cold),'frame '+frame+' metadata');
  const repeated=api.prepareSoftwareMesh(dynamic,true);
  assert.equal(repeated,warm,'the faces array is reused');
  if(before){assert.equal(repeated[0],before);assert.equal(repeated[0].center,repeated[1].center,'box halves retain their shared light sample');}
  equalImage(image(api,dynamic,{dynamic:true}),image(api,[...dynamic],{dynamic:true}),'frame '+frame);
  assert.ok(warm.every(f=>Number.isFinite(f.radius)&&f.center.every(Number.isFinite)&&f.n.every(Number.isFinite)));
 }
});

test('static chunk culling preserves city pixels and depth across avenue, garden and portrait views',()=>{
 const api=renderer({city:true}),oracle=renderer();
 // Avoid a second city allocation; the oracle uses its own metadata caches.
 const unculled=renderer({unculled:true});
 api.addGardens(draw=>createStreetSpaces().draw(draw));
 const views=[
  {eye:[0,1.68,27],yaw:-.1,pitch:.065},
  {eye:[20.5,1.68,-32],yaw:Math.PI/2,pitch:0},
  {eye:[-20.5,1.68,-32],yaw:-Math.PI/2,pitch:.1},
  {eye:[0,1.68,-50],yaw:0,pitch:.3},
  {eye:[0,1.68,27],yaw:Math.PI,pitch:-.2},
  {eye:[10,1.68,-95],yaw:1,pitch:-.1},
  {eye:[15,10,5],yaw:2.7,pitch:.6},
  {eye:[-30,2,-60],yaw:-1.1,pitch:-.6},
  {eye:[0,1.68,27],yaw:-.1,pitch:.065,aspect:9/16,width:135}
 ];
 for(const [i,view]of views.entries())equalImage(image(api,api.V,view),image(unculled,api.V,view),'view '+i);
 // Also cover a long wall crossing the near plane and multiple chunk bounds.
 const wall=oracle.build(({box})=>{for(let i=0;i<25;i++)box((i-12)*.4,1,0,1,2,8,[.3,.4,.5],7);});
 equalImage(image(api,wall,{eye:[0,1.68,.2],yaw:.1,pitch:-.2}),image(unculled,wall,{eye:[0,1.68,.2],yaw:.1,pitch:-.2}),'near wall');
});

test('static chunk bounds contain every actual vertex and cache by geometry identity and length',()=>{
 const api=renderer(),a=api.build(({box})=>{for(let i=0;i<30;i++)box(i*2,1,-i,1,2,1,[.3,.4,.5]);});
 const faces=api.prepareSoftwareMesh(a),chunks=api.prepareSoftwareChunks(a,faces);
 assert.ok(chunks.length>1);assert.equal(api.prepareSoftwareChunks(a,faces),chunks);
 let covered=0;
 for(const chunk of chunks){
  assert.equal(chunk.start,covered);assert.ok(chunk.end>chunk.start&&chunk.end-chunk.start<=128);
  for(let f=chunk.start;f<chunk.end;f++)for(let j=faces[f].i;j<faces[f].i+30;j+=10)
   assert.ok(Math.hypot(a[j]-chunk.x,a[j+1]-chunk.y,a[j+2]-chunk.z)<=chunk.r+1e-9,'all vertices lie within a conservative sphere');
  covered=chunk.end;
 }
 assert.equal(covered,faces.length);
 const b=a.map((v,i)=>i%10===0?v+100:v),other=api.prepareSoftwareChunks(b,api.prepareSoftwareMesh(b));
 assert.notEqual(other,chunks);assert.ok(Math.abs(other[0].x-chunks[0].x-100)<1e-8,'equal length new geometry gets new bounds');
 const extra=api.build(({box})=>box(-40,1,0,1,2,1,[.3,.4,.5]));a.push(...extra);
 const extended=api.prepareSoftwareChunks(a,api.prepareSoftwareMesh(a));
 assert.notEqual(extended,chunks);assert.equal(extended.at(-1).end,faces.length);
});

test('static framebuffer cache reuses an unmoved scene and redraws replacement geometry, length and camera changes',()=>{
 const api=renderer(),first=api.build(({box})=>box(-.8,1,0,1.5,2,1,[.7,.2,.1])),second=api.build(({box})=>box(.8,1,-1,1.5,2,1,[.1,.5,.7]));
 const eye=[0,1.68,6],vp=api.matrix(eye,0,0,16/9);api.setGeometry(first);api.renderSoftware(vp,eye);
 const firstImage={pixels:api.frame.pixels.slice(),depth:api.frame.depth.slice()},draws=api.staticDraws;
 api.renderSoftware(vp,eye);assert.equal(api.staticDraws,draws,'stationary cache avoids static redraw');
 equalImage(api.frame,firstImage,'cached frame');
 assert.equal(first.length,second.length);api.setGeometry(second);api.renderSoftware(vp,eye);
 assert.equal(api.staticDraws,draws+1,'new geometry identity redraws even at the same length');
 assert.notEqual(hash(api.frame.pixels),hash(firstImage.pixels));
 const secondDepth=image(renderer(),second,{eye,width:160});assert.equal(hash(api.frame.depth),hash(secondDepth.depth));
 second.push(...api.build(({box})=>box(0,2,-3,3,.3,1,[.1,.8,.3])));api.renderSoftware(vp,eye);
 assert.equal(api.staticDraws,draws+2,'same geometry with a changed length redraws');
 api.renderSoftware(api.matrix(eye,.1,0,16/9),eye);assert.equal(api.staticDraws,draws+3,'camera changes redraw');
 api.canvas.width=120;api.canvas.height=68;api.renderSoftware(vp,eye);
 assert.equal(api.staticDraws,draws+4,'resolution changes reallocate and redraw');
 assert.equal(api.frame.pixels.length,120*68);assert.equal(api.frame.depth.length,120*68);
});
