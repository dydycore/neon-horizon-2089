import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityCrafting,validCrafting,craftingIntent} from '../public/city-crafting.js';
import {createCityDirector,validateDirectorSave} from '../public/city-director.js';
import {createLifeSimulation,PLACES,LIFE_PROFILES} from '../simulation.mjs';
import {characters} from '../characters.mjs';
import {buildInteriorCatalog,residentInterior} from '../interiors.mjs';
import {createCityOwnership} from '../public/city-ownership.js';
import {buildServiceCatalog,getVenueServiceStatus} from '../services.mjs';

const idea='Peux-tu me fabriquer un ordinateur ?';
const buyer={id:'theo',name:'Théo',credits:50,x:5.8,z:-63,energy:90,hunger:20,plan:{key:'test',place:'electronique',kind:'errand'}};
const clerk={id:'enzo',name:'Enzo',credits:20,x:6,z:-63,plan:{place:'electronique',kind:'work'}};
test('a real price only settles when arrived, open, in stock and the clerk is there',()=>{
 const n=structuredClone(buyer),c=structuredClone(clerk),residents=[n,c],d=createCityDirector({residents,resolveVenue:p=>p==='electronique'?{ownerId:'enzo',operatorId:'enzo'}:null});
 assert.equal(craftingIntent('Hey, construis-moi un ordi !'),'ordi_aurora');
 assert.equal(craftingIntent('Peux-tu me faire un résumé de cet ordinateur ?'),null);
 assert.deepEqual(d.buyCraftPart(n,'board',7),{ok:false,reason:'close'});
 c.walking=true;assert.deepEqual(d.buyCraftPart(n,'board',8,{open:true}),{ok:false,reason:'clerk'});
 c.walking=false;n.credits=17;assert.deepEqual(d.buyCraftPart(n,'board',9,{open:true}),{ok:false,reason:'cash'});
 n.credits=50;assert.deepEqual(d.buyCraftPart(n,'board',10,{open:true}),{ok:true});
 assert.equal(n.credits,41);assert.equal(c.credits,29);assert.equal(d.capacityStatus().materials,33);
 assert.ok(validateDirectorSave(d.snapshot(),id=>residents.some(r=>r.id===id)));
});
test('no object before all components and the actual workshop, no offline completion or double transfer',()=>{
 const n=structuredClone(buyer),residents=[n];let paid=0,allow=false;
 const craft=createCityCrafting({residents,buyPart:()=>allow?(paid++,{ok:true}):{ok:false,reason:'stock'}});
 const loc=r=>({type:'venue',venueId:r.plan.place});
 function tick(a,b){for(let minute=a;minute<=b;minute++)craft.advance({minute,locate:loc});}
 assert.match(craft.interact(n.id,idea,0).text,/carte de calcul/);
 assert.equal(craft.give(n.id,1,()=>true),false);
 tick(0,15);assert.equal(paid,0);assert.match(craft.journal()[0].note,/stock/);
 allow=true;tick(16,30);assert.equal(paid,3);assert.equal(craft.report(n.id).parts.length,3);
 n.plan={key:'work',kind:'work',place:'fabrique'};tick(31,34);craft.advance({paused:true});tick(800,801);
 assert.equal(craft.report(n.id).complete,false);tick(802,825);assert.equal(craft.report(n.id).complete,true);
 assert.deepEqual(craft.report(n.id).parts,[]);
 assert.equal(craft.give(n.id,826,()=>false),false);assert.equal(craft.give(n.id,827,item=>item==='ordi_aurora',true),true);
 assert.equal(craft.give(n.id,828,()=>true),false);assert.equal(craft.journal()[0].kind,'sale');
 const saved=craft.snapshot();assert.ok(validCrafting(saved,id=>id==='theo'));
 const resumed=createCityCrafting({residents,saved});assert.equal(resumed.give(n.id,829,()=>true),false);
});
test('Théo completes a full paid shopping and construction chain in the living street',t=>{
 const buildings=[];for(const side of [-1,1])for(let z=22;z>-110;z-=18)for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});
 let craft;
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const sim=createLifeSimulation(characters,null,1000,{offlineCatchUp:false,startMinute:1070,minutesPerSecond:1,directorFactory:sim=>{
  const ownership=createCityOwnership({residents:sim.residents,serviceCatalog:catalog});
  return createCityDirector({residents:sim.residents,fresh:true,resolveVenue:ownership.venue,craftingPlan:(n,b,m)=>craft?.route(n,b,m)});
 }});
 const rooms=buildInteriorCatalog(buildings,sim.residents,PLACES);
 craft=createCityCrafting({residents:sim.residents,buyPart:(n,id,m)=>sim.director.buyCraftPart(n,id,m,{open:getVenueServiceStatus('electronique',{minute:m,catalog,residents:sim.residents,residentLocations:Object.fromEntries(sim.residents.map(r=>[r.id,residentInterior(r,rooms)]))}).deskOpen})});
 craft.interact('theo',idea,sim.minute);
 for(let i=0;i<5200&&!craft.report('theo').complete;i++){
  sim.advance(.8);craft.advance({minute:sim.minute,locate:n=>residentInterior(n,rooms)});
 }
 const story=craft.journal().filter(e=>e.npc==='theo');t.diagnostic(story.map(e=>[e.kind,e.minute,e.value]).join(' / '));
 assert.equal(craft.report('theo').complete,true);assert.equal(story.filter(e=>e.kind==='part').length,3);
});

test('Kaël can reconsider a self-chosen goal with a trusted influence, but cannot erase parts already bought',()=>{
 const n={id:'kael',name:'Kaël',credits:60,hunger:12,energy:80,plan:{kind:'errand',key:'course',place:'electronique'}};
 const sim=createCityCrafting({residents:[n],buyPart:()=>({ok:true})});
 assert.equal(sim.startAutonomous('kael','ordi_aurora',400),true);
 assert.match(sim.interact('kael','Tu pourrais construire une lampe ?',405,{trust:30,influence:10}).text,/préfère/);
 assert.match(sim.interact('kael','Tu pourrais construire une lampe ?',407,{trust:70,influence:16}).text,/change de priorité/);
 assert.equal(sim.report('kael').key,'lampe_assemblee');
 assert.equal(sim.journal()[0].kind,'redirect');
 const other=createCityCrafting({residents:[n],buyPart:()=>({ok:true})});
 other.startAutonomous('kael','ordi_aurora',408);
 for(let m=408;m<414;m++)other.advance({minute:m,locate:()=>({type:'venue',venueId:'electronique'})});
 assert.ok(other.report('kael').parts.length>=1);
 assert.match(other.interact('kael','Tu pourrais construire une lampe ?',414,{trust:70,influence:16}).text,/préfère/);
});
