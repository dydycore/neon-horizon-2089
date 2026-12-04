import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {surfaceMaterialModulation} from '../public/surface-materials.js';
const src=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const raster=new Function('surfaceMaterialModulation',src.slice(src.indexOf('let softwareDaylight='),src.indexOf('function rasterSoftwareTriangle('))+'\nreturn rasterSoftwarePortrait;')(surfaceMaterialModulation);
const arr=new Float32Array([
 -.08,1.59,.1,.12,.18,.98,.48,.30,.20,22,
 .08,1.59,.1,.03,.03,1,.39,.22,.17,22,
 0,1.67,.1,-.05,.19,.98,.47,.27,.18,22,
]);
const w=100,h=100;
function pixels(mat){
 const points=[{x:-.8,y:-.8,w:1,u:-.08,v:-.014},{x:.8,y:-.8,w:1,u:.08,v:-.014},{x:0,y:.8,w:1,u:0,v:.016}];
 const out=new Uint32Array(w*h);
 raster(points,arr,0,[0,1.62,1.1],true,out,new Float32Array(w*h),w,h,mat);
 return out;
}
test('mouth texture shares the exact skin shading outside the pigment and is applied within the same triangle at pixel resolution',()=>{
 const skin=pixels(22);
 for (const mat of [27,28,29,30]){
  const lips=pixels(mat);
  let same=0, changed=0;
  for(let k=0;k<lips.length;k++){
   if(!skin[k]){assert.equal(lips[k],0);continue;}
   const x=k%w+.5,y=Math.floor(k/w)+.5;
   const u=(x-50)*.002,v=-.014+(90-y)*.000375;
   if(surfaceMaterialModulation(mat,u,v,1)===1)assert.equal(lips[k],skin[k]);
   if(lips[k]===skin[k])same++;else changed++;
  }
  assert.ok(same>1500&&changed>50&&changed<1700,`material ${mat}: same ${same}, changed ${changed}`);
  assert.equal(lips[80*w+28],skin[80*w+28]);
 }
});
test('both rendering paths apply the close lip tint to the lit complexion without changing underlying mesh or skin swatches',()=>{
 assert.match(src,/mix\(c,c\*vec3\(\.73,\.27,\.36\),amount\)/);
 assert.match(src,/cameraDepth<7&&\(face\.material===22\|\|face\.material>=27&&face\.material<=30\|\|face\.material>=32&&face\.material<=36\|\|face\.material===41\)/);
 assert.deepEqual(Array.from(arr.subarray(6,9)),Array.from(new Float32Array([.48,.30,.20])));
});

test('a rendered bare-skin band spans the moustache and lip at all four fitted finishes',()=>{
 const points=[{x:-.8,y:-.8,w:1,u:-.055,v:-.018},{x:.8,y:-.8,w:1,u:.055,v:-.018},{x:0,y:.8,w:1,u:0,v:.048}];
 const draw=k=>{
  const out=new Uint32Array(w*h);
  raster(points,arr,0,[0,1.62,1.1],true,out,new Float32Array(w*h),w,h,k);
  return out;
 };
 const skin=draw(22);
 for(const k of [33,34,35,36]){
  const portrait=draw(k);
  let bare=0,upper=0,lower=0;
  for(let j=0;j<skin.length;j++){
   if(!skin[j])continue;
   const x=j%w+.5,y=Math.floor(j/w)+.5,U=(x-50)*.001375,V=-.018+(90-y)*.000825;
   if(Math.abs(U)<.032&&V>=.011&&V<=.0155){assert.equal(portrait[j],skin[j]);bare++;}
   if(portrait[j]!==skin[j]&&.006<Math.abs(U)&&Math.abs(U)<.027&&V>.020&&V<.026)upper++;
   if(portrait[j]!==skin[j]&&Math.abs(U)<.028&&V>-.005&&V<.003)lower++;
  }
  assert.ok(bare>170&&upper>60&&lower>120,`${k}: ${bare}/${upper}/${lower}`);
 }
});
