import test from 'node:test';import assert from 'node:assert/strict';
import {createAdaptiveQuality,getRasterBudget} from '../public/performance-budget.js';
test('adaptation reacts within one second, even at five frames per second',()=>{
 const q=createAdaptiveQuality();for(let i=0;i<4;i++)q.sample(.2);assert.equal(q.level,2);for(let i=0;i<4;i++)q.sample(.2);assert.equal(q.level,3);
});
test('stationary cached frames cannot raise quality and cause movement oscillation',()=>{
 const q=createAdaptiveQuality({webgl:false});for(let i=0;i<1200;i++)q.sample(1/60,{moving:false});assert.equal(q.level,1);for(let i=0;i<500;i++)q.sample(1/60,{moving:true});assert.equal(q.level,0);
});
test('hidden and malformed samples do not affect quality',()=>{
 const q=createAdaptiveQuality();for(const elapsed of [NaN,Infinity,-1,0,2])q.sample(elapsed);for(let i=0;i<100;i++)q.sample(.2,{active:false});assert.equal(q.level,0);assert.equal(q.fps,null);
});
test('manual high and economy remain explicit and raster tiers are bounded',()=>{
 for(const webgl of [false,true])for(const mode of ['auto','eco','high'])for(const level of [0,1,2,3])for(const width of [390,1280,3840]){
  const b=getRasterBudget({webgl,mode,level,width,height:width*.5625,pixelRatio:3});assert.ok(b.ratio>0&&b.ratio<=1.5);assert.ok(b.npcDistance>=30);if(mode==='high')assert.equal(b.tier,0);if(mode==='eco')assert.equal(b.tier,2);if(!webgl)assert.ok(width*b.ratio<=960.001);
 }
});

test('economy and reduced auto use simpler close meshes while detailed mode preserves fidelity',async()=>{
 const {getResidentDetail}=await import('../public/performance-budget.js');
 for(const webgl of [false,true]){assert.equal(getResidentDetail({distance:1,webgl,mode:'eco'}),1);assert.equal(getResidentDetail({distance:13,webgl,mode:'eco'}),0);assert.equal(getResidentDetail({distance:1,webgl,mode:'auto',tier:3}),1);assert.equal(getResidentDetail({distance:1,webgl,mode:'high',tier:3}),2);assert.equal(getResidentDetail({distance:1,webgl,mode:'auto',tier:0}),2);}
});
