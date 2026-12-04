import test from 'node:test';
import assert from 'node:assert/strict';
import {PRODUCTS,basketResult,toggleCircuit,createCircuit,memorySequence,QUIZ} from '../public/activities.js';
import {readFile} from 'node:fs/promises';
test('shopping puzzle has a valid solution and never charges anything',()=>{const r=basketResult(['lentilles','pain','soupe']);assert.equal(r.won,true);assert.ok(r.cost<=10);assert.equal(basketResult(PRODUCTS.map(x=>x.id)).won,false);assert.deepEqual(basketResult(['bogus']),{cost:0,nutrition:0,variety:0,won:false});});
test('all repair puzzles are solvable by the original moves and input is immutable',()=>{for(let seed=1;seed<50;seed++){let b=createCircuit(seed);const before=[...b];toggleCircuit(b,4);assert.deepEqual(b,before);for(const i of [0,4,8,seed%9])b=toggleCircuit(b,i);assert.ok(b.every(x=>!x));}assert.deepEqual(toggleCircuit(Array(9).fill(false),-1),Array(9).fill(false));});
test('memory challenges vary and quiz answers are valid',()=>{const sequences=new Set();for(let i=1;i<30;i++){const s=memorySequence(i,4);assert.equal(s.length,4);assert.ok(s.every(x=>Number.isInteger(x)&&x>=0&&x<4));sequences.add(s.join());}assert.ok(sequences.size>15);for(const q of QUIZ)assert.ok(q.answers[q.correct]&&q.why.length>20);});
test('QA mode isolates storage from the normal save',async()=>{
 const src=await readFile('public/game.js','utf8');
 const {createSaveStorage}=await import('../public/conversation-memory.js');
 assert.match(src,/const saveStorage=createSaveStorage\(qaMode\)/);
 const values=new Map(),sessionStorage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
 const qa=createSaveStorage(true,{sessionStorage,get localStorage(){assert.fail('QA must not access the production store');}});
 qa.setItem('neon-horizon-life-v1','qa-only');assert.equal(qa.getItem('neon-horizon-life-v1'),'qa-only');
 const unavailable=createSaveStorage(true,{get sessionStorage(){throw Error('session unavailable');},get localStorage(){assert.fail('QA must not fall back to production');}});
 assert.throws(()=>unavailable.getItem('neon-horizon-life-v1'),/session unavailable/);
 assert.throws(()=>unavailable.setItem('neon-horizon-life-v1','x'),/session unavailable/);
 assert.ok(!src.includes('localStorage.setItem('));assert.ok(!src.includes('localStorage.getItem('));assert.match(src,/SESSION TEST/);
});
