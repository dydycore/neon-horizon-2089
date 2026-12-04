import test from 'node:test';import assert from 'node:assert/strict';
import {createDynamicBuffer} from '../public/dynamic-buffer.js';
test('GPU dynamic allocation grows only when capacity is exceeded; uploaded Float32 order remains exact',()=>{
 const calls=[],buffer={},gl={ARRAY_BUFFER:1,DYNAMIC_DRAW:2,bindBuffer:(...a)=>calls.push(['bind',...a]),bufferData:(...a)=>calls.push(['allocate',...a]),bufferSubData:(...a)=>calls.push(['upload',...a.slice(0,2),a[2].slice()])},gpu=createDynamicBuffer(gl,buffer);
 for(const length of [10,35,5,0,1023,1025,6]){const source=Array.from({length},(_,i)=>Math.sin(i)*.7);assert.equal(gpu.upload(source),length);if(length)assert.deepEqual(calls.at(-1)[3],new Float32Array(source));}
 assert.equal(calls.filter(c=>c[0]==='allocate').length,2);assert.equal(gpu.capacity,2048);assert.ok(calls.filter(c=>c[0]==='bind').every(c=>c[2]===buffer));assert.throws(()=>gpu.upload({length:-1}),TypeError);
});
