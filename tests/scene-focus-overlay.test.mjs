import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const fn=source.slice(source.indexOf('function drawSceneFocus('),source.indexOf('// The map also offers full, selectable text'));
function render({enabled=true,focus={anchor:{x:1,y:1.2,z:2}},projection={w:2,x:0,y:0}}={}){
 const calls=[],fx=new Proxy({}, {get(t,key){return t[key]??((...args)=>calls.push([key,...args]));},set(t,key,value){t[key]=value;return true;}});
 const draw=new Function('fx','explore','project','innerWidth','innerHeight',fn+'; return drawSceneFocus;')(fx,{focus},()=>projection,1000,700);draw([],enabled);return calls;
}
test('a selected physical anchor gets a single bounded outline with no text, mesh or state write',()=>{
 const calls=render();assert.equal(calls.filter(c=>c[0]==='stroke').length,1);assert.equal(calls.filter(c=>c[0]==='moveTo').length,4);assert.equal(calls.filter(c=>c[0]==='lineTo').length,8);assert.ok(calls.filter(c=>c.length===3).every(c=>c[1]>=487&&c[1]<=513&&c[2]>=337&&c[2]<=363));assert.equal(calls[0][0],'save');assert.equal(calls.at(-1)[0],'restore');
});
test('menus, unavailable objects, invalid anchors and offscreen targets have no outline',()=>{
 for(const options of [{enabled:false},{focus:null},{focus:{anchor:{x:NaN,z:2}}},{projection:{w:-1,x:0,y:0}},{projection:{w:2,x:1,y:0}},{projection:{w:2,x:0,y:.9}}])assert.equal(render(options).length,0);
});
