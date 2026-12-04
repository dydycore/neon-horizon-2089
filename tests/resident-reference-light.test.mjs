import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const a=source.indexOf('let softwareDaylight='),f=source.indexOf('function softwareColor(',a),b=source.indexOf('\nfunction ',f+10);
const code=source.slice(a,b);
const make=s=>new Function(s+'\n;return softwareColor;')();
const actual=make(code),without=make(code.replace('const actorT=actorSurface?Math.min(1,Math.max(0,(dist-12)/30)):1;','const actorT=1;'));
const unpack=c=>[c&255,(c>>>8)&255,(c>>>16)&255];
const at=(mode,m,d,base,normal=[0,0,1],indoors=false)=>mode([0,1.65,0,...normal,...base,0],{i:0,center:[0,1.65,0],n:normal,material:m},[0,1.65,d],indoors);
test('the actual compatibility shader gives portraits a readable fill while wall, street and park remain unchanged',()=>{
 const tones=[[.185,.11,.082],[.382,.232,.173],[.61,.399,.294]];
 for(const indoors of [false,true])for(const c of tones){
  const a=unpack(at(actual,22,4,c,[0,0,1],indoors)),b=unpack(at(without,22,4,c,[0,0,1],indoors));
  assert.ok(a.every((v,k)=>v>b[k]&&v-b[k]<36));
  assert.ok(a[0]>a[1]&&a[1]>a[2],'skin tone stays distinct, fill is not a white wash');
  for(const id of [0,6,-3,16,18])assert.equal(at(actual,id,4,c),at(without,id,4,c));
  assert.equal(at(actual,22,48,c),at(without,22,48,c));
 }
});
test('a cloth surface gains readability without merging cotton, velvet, metal and technical fabrics',()=>{
 const c=[.43,.38,.32],face=[.22,.69,.689];
 const four=[23,24,25,26].map(id=>at(actual,id,3,c,face));
 assert.equal(new Set(four).size,4);
 for(let i=0;i<four.length;i++)assert.notEqual(four[i],at(without,23+i,3,c,face));
 assert.match(source,/grain-1\.\)\*\(1\.\+\.34\*actorRange\)/);
 assert.equal((source.match(/if\(kind>=23&&kind<=26&&q>0\)/g)||[]).length,2);
});
