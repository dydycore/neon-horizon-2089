import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityInventions,validateCityInventions} from '../public/city-inventions.js';

const resident=(id,place,props={})=>({id,credits:60,plan:{kind:'work',place},...props});
const inside=n=>({type:'venue',venueId:n.plan.place});
function budget(resources={food:6,materials:8,treasury:30}){
 const entries=[];
 const invest=(n,credits,{reserve,food,materials})=>{
  if(n.credits-credits<reserve||resources.food<food||resources.materials<materials)return false;
  resources.food-=food;resources.materials-=materials;resources.treasury+=credits;n.credits-=credits;
  entries.push([n.id,credits,food,materials]);return true;
 };
 return {resources,entries,invest};
}

test('a banana is only added after real supplies, time, and a return to the correct garden',()=>{
 const iris=resident('iris','jardin',{x:5.8,z:-17}),bank=budget(),notes=[];
 const city=createCityInventions({residents:[iris],invest:bank.invest,onAction:e=>notes.push(e)});
 assert.equal(city.propose('iris','banane',{minute:40,locate:()=>null}),true);
 assert.deepEqual(bank.entries,[['iris',8,2,1]]);
 assert.equal(iris.credits,52);
 assert.equal(bank.resources.treasury,38);
 assert.equal(city.overview().stock.banane,0);
 assert.equal(city.report('iris').projects[0].readyAfter,2920);
 iris.held=true;city.advance({minute:2930,locate:inside});
 assert.equal(city.overview().stock.banane,0);
 iris.held=false;iris.z=3;
 city.advance({minute:2960,locate:()=>null});
 assert.equal(city.overview().stock.banane,0,'a stale plan does not count as arriving');
 iris.z=-17;city.advance({minute:2972,locate:()=>null,paused:true});
 assert.equal(city.overview().stock.banane,0);
 city.advance({minute:2972,locate:()=>null});
 assert.equal(city.overview().stock.banane,3);
 assert.equal(city.objectsAt('jardin').length,3);
 assert.equal(new Set(city.objectsAt('jardin').map(x=>x.id)).size,3);
 assert.equal(city.objectsAt('cafe').length,0);
 assert.deepEqual(notes.slice(0,2).map(x=>x.type),['projet','fabrication']);
 assert.equal(validateCityInventions(city.snapshot(),id=>id==='iris'),true);
 assert.deepEqual(createCityInventions({residents:[iris],saved:city.snapshot()}).objectsAt('jardin'),city.objectsAt('jardin'));
 assert.equal(city.takeProduce('banane',0),false);
 assert.equal(city.takeProduce('banane',4),false);
 const [first,second]=city.objectsAt('jardin');
 assert.equal(city.takeProduce('banane',1,second.id),false);
 assert.equal(city.overview().stock.banane,3);
 const exact=createCityInventions({residents:[iris],saved:city.snapshot()});
 assert.equal(exact.takeProduce('banane',1,first.id),true);
 assert.equal(exact.takeProduce('banane',1,first.id),false);
 assert.equal(exact.objectsAt('jardin')[0].id,second.id);

 assert.equal(city.takeProduce('banane',2),true);
 assert.equal(city.overview().stock.banane,1);
 assert.equal(city.objectsAt('jardin').length,1);
 assert.equal(createCityInventions({residents:[iris],saved:city.snapshot()}).overview().stock.banane,1);
 assert.equal(validateCityInventions({...city.snapshot(),uses:{banane:4}},id=>id==='iris'),false);
});

test('unfunded requests and impossible ideas never spend credits or add objects',()=>{
 const leon=resident('leon','atelier'),bank=budget({food:2,materials:0,treasury:20}),notes=[];
 const city=createCityInventions({residents:[leon],invest:bank.invest,onAction:e=>notes.push(e)});
 assert.equal(city.propose('leon','pince-modulaire',{minute:100,locate:inside}),false);
 assert.match(city.report('leon').blocked.note,/fournitures insuffisants/);
 assert.equal(city.propose('leon','banane',{minute:100,locate:inside}),false);
 assert.equal(city.propose('leon','banane-infinie',{minute:100,locate:inside}),false);
 assert.equal(city.imagine('leon','banane-infinie',{minute:100}),true);
 assert.equal(city.imagine('leon','lampe-eternelle',{minute:104}),false);
 assert.equal(city.imagine('leon','__proto__',{minute:1600}),false);
 assert.match(city.report('leon').thoughts[0].text,/aucune serre/);
 assert.deepEqual(bank.entries,[]);assert.deepEqual(notes,[]);
 assert.deepEqual(city.overview().projects,[]);
 assert.equal(city.objectsAt('atelier').length,0);
});

test('the workshop creates only a finite number of successfully paid batches at the right site',()=>{
 const anouk=resident('anouk','atelier',{credits:200}),kael=resident('kael','fabrique',{credits:200});
 const b=budget({food:10,materials:40,treasury:30});
 const city=createCityInventions({residents:[anouk,kael],invest:b.invest});
 kael.plan.place='cafe';city.advance({minute:30,locate:inside});
 assert.equal(city.report('kael').projects.length,0);
 kael.plan.place='fabrique';
 for(let d=1;d<=5;d++){
  city.advance({minute:30+d*1440,locate:inside});
  city.advance({minute:160+d*1440,locate:inside});
 }
 assert.equal(city.overview().stock['pince-modulaire'],3);
 assert.equal(city.overview().stock['lampe-reparee'],3);
 assert.equal(city.overview().stock.banane,0);
 assert.equal(b.entries.length,6);
 assert.deepEqual(b.resources,{food:10,materials:31,treasury:66});
 assert.equal(anouk.credits+kael.credits+b.resources.treasury,430);
 const snapshot=city.snapshot();
 const bad=structuredClone(snapshot);bad.projects[0].finishedAt=bad.projects[0].minute;
 assert.equal(validateCityInventions(bad,id=>['anouk','kael'].includes(id)),false);
});
