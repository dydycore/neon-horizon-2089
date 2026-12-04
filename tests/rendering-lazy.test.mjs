import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {surfaceMaterialModulation} from '../public/surface-materials.js';

// The unchanged eager rasterizer is the oracle. No old renderer is embedded.
const source=fs.readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const software=source.slice(source.indexOf('function project('),source.indexOf('function drawAtmosphere('));
const emptyPixelCheck='if(Math.max(0,Math.ceil(minX-.5-pixelSlack))>Math.min(width-1,Math.floor(maxX-.5+pixelSlack))||Math.max(0,Math.ceil(minY-.5-pixelSlack))>Math.min(height-1,Math.floor(maxY-.5+pixelSlack)))continue;';
const smallSurfaceCheck='if((maxX-minX)*(maxY-minY)<=16){';
function renderer({eager=false}={}){
 let code=software;
 if(eager){
  assert.ok(code.includes(emptyPixelCheck),'update the pixel-bounds oracle after refactoring');
  assert.ok(code.includes(smallSurfaceCheck),'update the eager-path oracle after refactoring');
  code=code.replace(emptyPixelCheck,'/* Pixel-bound rejection disabled in oracle. */').replace(smallSurfaceCheck,'if(false){');
 }
 code=code.replace('function softwareColor(arr,face,eye,indoor,decorativePower=1){','function softwareColor(arr,face,eye,indoor,decorativePower=1){colorCalls++;');
 return new Function('surfaceMaterialModulation','let colorCalls=0;'+code+`;return {
  rasterSoftwareTriangle,rasterSoftwareTriangleLazy,softwareColor,clipNear,drawSoftwareMesh,
  get colorCalls(){return colorCalls;},resetCalls(){colorCalls=0;}
 };`)(surfaceMaterialModulation);
}
const hash=a=>createHash('sha256').update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
function same(a,b,label){assert.equal(hash(a.pixels),hash(b.pixels),label+': exact pixels');assert.equal(hash(a.depth),hash(b.depth),label+': exact Float32 depth');}
const makeBuffers=(w,h,filled=false)=>({pixels:new Uint32Array(w*h),depth:Float32Array.from({length:w*h},(_,i)=>filled&&i%3?((i%17)+1)/10:0)});
function shadeFor(material=0){const arr=[0,0,0,0,0,1,.3,.5,.7,material],face={i:0,center:[18,8,-4],n:[0,0,1],material};return{arr,face,eye:[0,1.68,6],indoor:false,decorativePower:.42,color:null};}
function point(x,y,w=1,u=x,v=y){return{x,y,w,cx:x*w,cy:y*w,u,v};}
let seed=19723;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const materials=[-2,0,1,4,5,6,7,8,9,10];

test('lazy small-triangle raster matches eager pixels/depth across materials and occlusion',()=>{
 const api=renderer(),width=32,height=32;
 for(const material of materials)for(let i=0;i<80;i++){
  const sx=rand()*32,sy=rand()*32,scale=rand()*4,
   screen=[[sx,sy],[sx+scale,sy+.2],[sx+.1,sy+scale]],
   triangle=screen.map(([x,y])=>point((x/width-.5)*2,(.5-y/height)*2,.15+rand()*40,(rand()-.5)*10,(rand()-.5)*10));
  if(material===0||material===1||material===4)for(const p of triangle){delete p.u;delete p.v;}
  const shade=shadeFor(material),color=api.softwareColor(shade.arr,shade.face,shade.eye,shade.indoor,shade.decorativePower),a=makeBuffers(width,height,true),b={pixels:a.pixels.slice(),depth:a.depth.slice()};
  api.rasterSoftwareTriangle(...triangle,color,a.pixels,a.depth,width,height,material);
  api.resetCalls();api.rasterSoftwareTriangleLazy(...triangle,null,b.pixels,b.depth,width,height,material,shade);
  same(a,b,'material '+material+' case '+i);assert.ok(api.colorCalls<=1,'at most one light sample per original face');
 }
});

test('lazy raster performs no lighting for hidden samples and shares it across clipped fans',()=>{
 const api=renderer(),width=32,height=32,triangle=[point(-.1,-.1),point(.1,-.1),point(0,.1)],shade=shadeFor(8),hidden=makeBuffers(width,height);hidden.depth.fill(2);
 api.resetCalls();api.rasterSoftwareTriangleLazy(...triangle,null,hidden.pixels,hidden.depth,width,height,8,shade);
 assert.equal(api.colorCalls,0);assert.equal(shade.color,null);
 for(const material of materials){
  const shade=shadeFor(material),poly=api.clipNear([point(-.5,-.5,1),point(.5,-.5,1),point(0,.8,-.3)]),color=api.softwareColor(shade.arr,shade.face,shade.eye,shade.indoor,shade.decorativePower),a=makeBuffers(width,height),b=makeBuffers(width,height);
  for(let j=1;j<poly.length-1;j++)api.rasterSoftwareTriangle(poly[0],poly[j],poly[j+1],color,a.pixels,a.depth,width,height,material);
  api.resetCalls();for(let j=1;j<poly.length-1;j++)api.rasterSoftwareTriangleLazy(poly[0],poly[j],poly[j+1],null,b.pixels,b.depth,width,height,material,shade);
  same(a,b,'near-plane fan material '+material);assert.equal(api.colorCalls,1,'shared light sample across clipped triangles');
 }
});

test('pixel-bound rejection and small-surface routing match the eager path at pixel edges',()=>{
 const fast=renderer(),eager=renderer({eager:true}),width=32,height=32,vp=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],eye=[0,0,10],arr=[];
 for(let frame=0;frame<64;frame++){
  arr.length=0;
  for(let i=0;i<64;i++){
   const x=Math.floor(rand()*30)+.5+(i%3-1)*1e-12,y=Math.floor(rand()*30)+.5+(i%5-2)*1e-12;
   const ps=i%3===0?[[x,y],[x+20,y+1e-4],[x+2,y-1e-4]]:[[x-.1,y-.1],[x+rand()*4,y+.1],[x+.1,y+rand()*4]];
   for(const [px,py]of ps)arr.push((px/width-.5)*2,(.5-py/height)*2,0,0,0,1,.3,.5,.7,materials[i%materials.length]);
  }
  const a=makeBuffers(width,height,true),b={pixels:a.pixels.slice(),depth:a.depth.slice()};
  eager.drawSoftwareMesh(arr,vp,eye,false,a.pixels,a.depth,width,height,true);
  fast.drawSoftwareMesh(arr,vp,eye,false,b.pixels,b.depth,width,height,true);
  same(a,b,'changing same-array geometry '+frame);
 }
});
