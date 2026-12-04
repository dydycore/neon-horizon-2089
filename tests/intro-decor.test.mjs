import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {introDecor} from '../public/intro-decor-data.js';
import {drawIntroDecorFacade,drawIntroDecorStreetBay,placeIntroDecorPart} from '../public/intro-decor.js';
import {designUrbanBays} from '../public/urban-art.js';
import {buildInteriorCatalog,ensureSafeEntrances} from '../interiors.mjs';
import {characters} from '../characters.mjs';
import {PLACES} from '../simulation.mjs';

const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
const geometry=source.slice(source.indexOf('let seed=7814'),source.indexOf('const vertexSrc'));
const colliders=new Function(geometry+';return colliders;')();
const catalog=ensureSafeEntrances(buildInteriorCatalog(colliders,characters,PLACES,{streetFrontages:true,avenueHousing:true}));

test('source-derived assets are static, correctly triangulated, and capped at 1900 reusable triangles',()=>{
 assert.equal(introDecor.sha256,'b48e0b4e63c94f8092fee22a3d17a626f6f3b24d2cf4e71f0a25dbaba00767b1');
 assert.equal(Object.keys(introDecor.parts).length,12);
 assert.equal(new Set(Object.values(introDecor.parts).map(p=>p.source)).size,12);
 assert.ok(introDecor.materials.M_Glow[0]>.9&&introDecor.materials.MI_Intro_Colorway[2]>.15);
 let total=0;
 for(const [key,p] of Object.entries(introDecor.parts)){
  assert.doesNotMatch(p.geometry,/UCX_|SkeletalMesh|SkySphere/);
  assert.ok(p.positions.every(v=>Math.abs(v)<=.50001));
  assert.ok(p.triangles.every(i=>Number.isInteger(i)&&i>=0&&i<p.positions.length/3));
  const submitted=placeIntroDecorPart((a,b,c,n)=>assert.ok(Math.abs(Math.hypot(...n)-1)<1e-9),key,{x:1,y:1,z:1,nx:-1,nz:0},[2,.14,.25],[1,.5,.3],9);
  assert.ok(submitted>=p.triangles.length/3*.95,key);
  total+=submitted;
 }
 assert.ok(total<=1900);
});

test('real avenue architecture receives all four installations above the pedestrian level',()=>{
 const before=JSON.stringify(catalog),groups=new Set();let count=0,placements=0;
 for(const b of catalog.buildings){
  let upper=0,lower=99,overhang=0;
  const nx=Math.round(-Math.sin(b.door?.yaw)),nz=Math.round(Math.cos(b.door?.yaw));
  const wall=(nx?b.w:b.d)/2-.35;
  const n=drawIntroDecorFacade((a,bv,c)=>{
   for(const p of [a,bv,c]){
    lower=Math.min(lower,p[1]);upper=Math.max(upper,p[1]);
    overhang=Math.max(overhang,nx*(p[0]-b.x)+nz*(p[2]-b.z)-wall);
   }
  },b,placements);
  if(!n)continue;
  assert.ok(lower>=4.70&&upper<5.1);
  assert.ok(overhang<=.32);
  groups.add(placements%4);placements++;count+=n;
 }
 assert.equal(groups.size,4);assert.ok(placements>=10);
 assert.ok(count<23000);
 assert.equal(JSON.stringify(catalog),before);
 assert.match(source,/if\(drawIntroDecorFacade\(tri,b,facadeDecorIndex\)\)facadeDecorIndex\+\+/);
});

test('street details sit inside equipment footprints and never occupy bench, path or doorway',()=>{
 const bays=designUrbanBays({obstacles:colliders,doors:catalog.buildings.flatMap(b=>[b.door,...(b.storefronts||[]).map(s=>s.door)])});
 let count=0;
 for(const bay of bays){
  const before=JSON.stringify(bay.solids);
  count+=drawIntroDecorStreetBay((a,b,c)=>{
   for(const p of [a,b,c])assert.ok(bay.solids.some(s=>!s.id.endsWith('-bench')&&!s.id.endsWith('-seat')&&
    Math.abs(s.x-p[0])<s.w/2&&Math.abs(s.z-p[2])<s.d/2&&p[1]>=s.h&&p[1]<=s.h+.24));
  },bay);
  assert.equal(JSON.stringify(bay.solids),before);
 }
 assert.ok(count>100);
 assert.match(source,/drawIntroDecorStreetBay\(tri,bay\)/);
});
