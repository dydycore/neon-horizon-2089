import test from 'node:test';
import assert from 'node:assert/strict';
import {auroraTextureBytes,auroraTextureGain,AURORA_TEXTURE_SIZE,AURORA_TEXTURE_GLSL} from '../public/aurora-textures.js';
test('the four generated textures are different, periodic and packed without padding or mutable public data',()=>{
 const size=AURORA_TEXTURE_SIZE,bytes=auroraTextureBytes();
 assert.equal(size,128);assert.equal(bytes.length,size*size*4);
 const signatures=[];
 for(let channel=0;channel<4;channel++){
  const values=new Set();let signature=0;
  for(let j=0;j<size;j++){
   assert.equal(bytes[(j*size)*4+channel],bytes[(j*size+size-1)*4+channel],'horizontal wrap');
   assert.equal(bytes[j*4+channel],bytes[((size-1)*size+j)*4+channel],'vertical wrap');
  }
  for(let i=channel;i<bytes.length;i+=4){values.add(bytes[i]);signature=(Math.imul(signature,31)+bytes[i])>>>0;}
  assert.ok(values.size>100);signatures.push(signature);
 }
 assert.equal(new Set(signatures).size,4);
 const before=bytes[0];bytes[0]=255-before;assert.equal(auroraTextureBytes()[0],before);
});
test('close-range atlas relief follows world coordinates and fades out of the far scene',()=>{
 const kinds=[-3,20,19,9];for(const k of kinds){
  const values=Array.from({length:260},(_,i)=>auroraTextureGain(k,i*.089-6,i*.071,.5));
  assert.ok(Math.max(...values)-Math.min(...values)>.10);
  assert.ok(values.every(value=>value>=.72&&value<=1.30));
  assert.equal(auroraTextureGain(k,1.2,2.7,1/32),1);
 }
 assert.equal(auroraTextureGain(4,1,1,1),1,'glass does not receive a concrete pattern');
 assert.match(AURORA_TEXTURE_GLSL,/grainNormal/);
});
