import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityDirector,validateDirectorSave} from '../public/city-director.js';
const actor=(id,kind,x)=>({id,name:id[0].toUpperCase()+id.slice(1),x,z:-11,credits:30,hunger:40,energy:62,toilet:10,route:[],walking:false,
 plan:{key:id+'-bar',kind,place:'bar',label:'Au Virage'}});
test('an explicit Virage order pays the owner and uses exactly one unit only if the clerk is actually present',()=>{
 const noor=actor('noor','leisure',4),sacha=actor('sacha','work',5.8),buyer=actor('tao','leisure',5.2);
 const director=createCityDirector({residents:[noor,sacha,buyer],resolveVenue:p=>p==='bar'?
  {ownerId:'noor',operatorId:'noor',employees:['sacha'],kind:'commerce',name:'Le Virage'}:null});
 const m=16*60+32,before=director.overview(),scene=director.marketScene(buyer,sacha,{place:'bar',minute:m});
 assert.ok(scene&&scene.lines.length===4);assert.match(scene.lines[2].text,/je la prends/i);
 assert.equal(buyer.credits,30);assert.equal(noor.credits,30);
 sacha.walking=true;assert.equal(director.serveBar(scene.service,m),false);
 sacha.walking=false;assert.equal(director.serveBar(scene.service,m),true);
 assert.equal(buyer.credits,28);assert.equal(noor.credits,32);assert.equal(sacha.credits,30);
 assert.equal(director.overview().food,before.food-1);
 assert.equal(director.serveBar(scene.service,m+1),false);
 assert.match(director.lastAction(buyer.id).note,/Virage/);
 assert.ok(validateDirectorSave(director.snapshot(),id=>[noor,sacha,buyer].some(n=>n.id===id)));
});
