import test from 'node:test';
import assert from 'node:assert/strict';
import {createCafeAuroresRenderer} from '../public/cafe-aurores-renderer.js';
import {CAFE_AURORES_LAYOUT} from '../cafe-aurores-room.mjs';
import {drawCafeWcDoor,cafeWcDoorColliders} from '../public/cafe-aurores-details.js';
const dw=CAFE_AURORES_LAYOUT.wc;
const room={authoredScene:'cafe-aurores',depth:14,authoredRoom:{wc:dw}};
const outside={x:5.15,z:-2.8},inside={x:4.98,z:-4.8};
test('it slides laterally without swinging into either corridor and keeps its physical closed barrier',()=>{
 const closed=cafeWcDoorColliders(dw,0),open=cafeWcDoorColliders(dw,1);
 assert.equal(open.length,6);assert.ok(open.every((c,i)=>c.z===closed[i].z&&c.x<closed[i].x-1));
 assert.ok(closed.some(c=>Math.abs(c.x-dw.x)<.15));
 assert.ok(open.every(c=>c.x<dw.x-.63));
});
test('one remaining person keeps the glass opaque and a missing sample fails closed',()=>{
 const r=createCafeAuroresRenderer();
 const update=(player,actors)=>r.step({room,player,actors,dt:.1});
 update(outside,[]);assert.equal(r.state().wcOpaque,false);
 update(outside,[{...inside,id:'a'},{x:3.65,z:-5.6,id:'b'}]);assert.equal(r.state().wcOpaque,true);
 assert.equal(r.toggleDoor(room,outside).ok,false);
 update(outside,[{x:3.65,z:-5.6,id:'b'}]);assert.equal(r.state().wcOpaque,true);
 update(inside,[]);assert.equal(r.state().wcOpaque,true);
 assert.equal(r.toggleDoor(room,inside).ok,true);
 update(outside,[]);assert.equal(r.state().wcOpaque,false);
 r.step({room,player:outside,dt:.1});assert.equal(r.state().wcOpaque,true);
});
test('only the vacant leaf goes to the alpha layer',()=>{
 const log=[];
 const api={box(){},glassBox:(...a)=>log.push(a)};
 drawCafeWcDoor(api,dw,0,{opaque:true});assert.equal(log.length,0);
 drawCafeWcDoor(api,dw,0,{opaque:false});assert.equal(log.length,1);
 assert.ok(log[0][3]>.95);
});

test('the actual baked shell is separated without dropping room triangles or changing orange fixtures',async()=>{
 const {parseCafeAuroresScene,decodeCafeAsset,splitCafeBathroomShell}=await import('../public/cafe-aurores-renderer.js');
 const {readFile}=await import('node:fs/promises');
 const src=parseCafeAuroresScene(await readFile(new URL('../public/visite-cafe.html',import.meta.url),'utf8'));
 const mesh=new Float32Array((await decodeCafeAsset(src.geometry)).buffer);
 const {rest,opaque,glass}=splitCafeBathroomShell(mesh);
 assert.ok(opaque.length>=450*30);
 assert.equal(opaque.length,glass.length);
 assert.equal(rest.length+opaque.length,mesh.length);
 assert.ok(opaque.every((v,i)=>i%10!==9||Math.abs(v-60.4)<1e-4));
 assert.ok(glass.every((v,i)=>i%10!==9||Math.abs(v-.13)<1e-5));
 const countOrange=buffer=>{let n=0;for(let i=0;i<buffer.length;i+=10)if(buffer[i+6]>.95&&buffer[i+7]<.37&&buffer[i+8]<.12)n++;return n;};
 assert.equal(countOrange(rest),countOrange(mesh));
});
