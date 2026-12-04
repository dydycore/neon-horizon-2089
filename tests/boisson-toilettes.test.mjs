import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityDirector} from '../public/city-director.js';
const person=(id,kind,x,toilet)=>({id,name:id,credits:90,x,z:-11,energy:75,hunger:40,toilet,route:[],plan:{key:id+'-visit-a',kind,place:'bar',label:'Virage'}});
test('only a real served drink increases the toilet need, and multiple distinct drinks accumulate',()=>{
 const sacha=person('sacha','work',5.8,15),tao=person('tao','leisure',5.3,81);
 const d=createCityDirector({residents:[tao,sacha],resolveVenue:()=>({ownerId:'sacha',operatorId:'sacha',employees:['sacha']})});
 const order=()=>d.marketScene(tao,sacha,{place:'bar',minute:650}).service;
 const first=order();
 sacha.walking=true;assert.equal(d.serveBar(first,650),false);assert.equal(tao.toilet,81);
 sacha.walking=false;assert.equal(d.serveBar(first,650),true);assert.equal(tao.toilet,89);
 assert.equal(d.serveBar(first,651),false);assert.equal(tao.toilet,89);
 tao.plan.key='tao-visit-b';assert.ok(d.serveBar(order(),652));assert.equal(tao.toilet,97);
 assert.equal(sacha.toilet,15);
});
