import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorldSession} from '../public/world-session.js';
function fakeLocks(){
 const keys=new Set();return {async request(key,opts,call){assert.deepEqual(opts,{mode:'exclusive',ifAvailable:true});if(keys.has(key))return call(null);keys.add(key);try{return await call({key});}finally{keys.delete(key);}}};
}
test('two tabs cannot acquire the same wallet and the second can recover the fresh save after close',async()=>{
 let version=1;const locks=fakeLocks(),a=createWorldSession({locks,key:'world',isCurrent:()=>true}),b=createWorldSession({locks,key:'world',isCurrent:()=>version===1});
 assert.equal(await a.acquire(),'owned');assert.equal(await b.acquire(),'busy');assert.equal(b.owned,false);
 version=2;a.release();await new Promise(r=>setTimeout(r,0));
 assert.equal(await b.acquire(),'stale');assert.equal(b.owned,false);
 const fresh=createWorldSession({locks,key:'world',isCurrent:()=>version===2});assert.equal(await fresh.acquire(),'owned');fresh.release();
});
test('test sandbox isolated and browser without a lock cannot silently open a writable shared world',async()=>{
 const qa=createWorldSession({isolated:true});assert.equal(await qa.acquire(),'owned');qa.release();assert.equal(qa.owned,false);
 assert.equal(await createWorldSession({}).acquire(),'unsupported');
});
