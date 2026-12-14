import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityInfluence,readInfluenceIntent,validateCityInfluence,signalSequence} from '../public/city-influence.js';
import {createLifeSimulation,PLACES,lifePlan} from '../simulation.mjs';
import {characters} from '../characters.mjs';
import {buildInteriorCatalog,residentInterior} from '../interiors.mjs';
const person=id=>({id,name:id,energy:80,hunger:20,plan:{place:'fabrique',kind:'work'}});
const near=n=>({type:'venue',venueId:n.plan?.place});
const idea='Et si tu créais un jeu vidéo ?';
const move=(m,a,b,locate=near)=>{for(let minute=a;minute<=b;minute++)m.advance({minute,locate});};
test('explicit proposals recognized without treating ordinary questions, quotes or refraining as effects',()=>{
 assert.deepEqual(readInfluenceIntent(idea),{project:'game'});
 assert.deepEqual(readInfluenceIntent('Tu pourrais créer un carnet de jardinage ?'),{project:'seeds'});
 for(const text of ['Je ne veux pas que tu crées un jeu vidéo.','Est-ce que tu as déjà créé un jeu vidéo ?', '« Je crois en toi »','Peux-tu me dire pourquoi je suis ici ?','Comment ouvrir les portes ?'])assert.equal(readInfluenceIntent(text),null,text);
});
test('encouragement, upset, apology, replay brake and mood decay without affection overwrite',()=>{
 const k=createCityInfluence({residents:[person('theo'),person('kael')]});
 k.interact('theo','Ton idée est ridicule.',80);
 assert.ok(k.report('theo',80).mood<0);assert.equal(k.report('theo',80).influence,-8);
 assert.equal(k.interact('theo',idea,81).changed,false);
 assert.equal(k.journal()[0].value,'trust');
 k.interact('theo','Je suis désolée.',82);assert.ok(k.report('theo',82).mood>-21);
 k.interact('theo','Je crois en toi.',83);assert.ok(k.report('theo',83).mood>=0);
 assert.equal(k.interact('theo','Je crois en toi.',90).changed,false);
 assert.equal(k.interact('theo',idea,91).changed,true);
 assert.equal(k.report('theo',1000).mood,0);assert.ok(!k.report('kael',90));
});
test('The God explains refusals without teleporting or starting projects, and pauses work',()=>{
 const theo=person('theo'),kael=person('kael'),k=createCityInfluence({residents:[theo,kael]});
 assert.equal(k.interact('kael',idea,30).changed,false);assert.equal(k.journal()[0].value,'skill');
 k.interact('theo','Tu pourrais construire une étoile ?',31);assert.equal(k.journal()[0].value,'impossible');
 assert.equal(k.interact('theo',idea,33,{paused:true}).changed,false);assert.equal(k.report('theo',33).project,null);
 k.interact('theo',idea,34);theo.held=true;move(k,34,55);assert.equal(k.report('theo',55).project.stage,0);
 theo.held=false;move(k,56,70,()=>null);assert.equal(k.report('theo',70).project.stage,0);
 k.advance({minute:71,paused:true});move(k,180,182);assert.equal(k.report('theo',182).project.stage,0);
 move(k,183,195);assert.equal(k.report('theo',195).project.stage,3);
 assert.equal(k.journal().filter(v=>v.kind==='work').length,3);
 const s=k.snapshot(),known=id=>['theo','kael'].includes(id);assert.ok(validateCityInfluence(s,known));
 const resumed=createCityInfluence({residents:[theo,kael],saved:s});assert.equal(resumed.report('theo',195).project.stage,3);
 assert.deepEqual(resumed.snapshot(),s);
 s.people.find(p=>p.id==='theo').project.effort=9;assert.equal(validateCityInfluence(s,known),false);
});
test('a genuine published game becomes reachable through a normal Fabrique shift',()=>{
 const sim=createLifeSimulation(characters,null,1000,{offlineCatchUp:false,startMinute:450});
 const theo=sim.residents.find(n=>n.id==='theo'),buildings=[];
 for(const side of [-1,1])for(let z=22;z>-110;z-=18)for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});
 const catalog=buildInteriorCatalog(buildings,sim.residents,PLACES),k=createCityInfluence({residents:sim.residents});
 k.interact(theo.id,idea,sim.minute);
 for(let i=0;i<4000&&k.report('theo',sim.minute).project.stage<3;i++){
  sim.advance(.2);k.advance({minute:sim.minute,locate:n=>residentInterior(n,catalog)});
 }
 const project=k.report('theo',sim.minute).project;assert.equal(project.stage,3,JSON.stringify(project));
 assert.equal(lifePlan('theo',project.done).place,'fabrique');
 assert.deepEqual(signalSequence('theo').map(r=>r.length),[3,4,5]);
 assert.notDeepEqual(signalSequence('theo'),signalSequence('enzo'));
});

test('resident card meters never send a non-finite numeric value to DOM',async()=>{
 const {playerRelationMeters}=await import('../public/city-influence.js');
 for(const [,v] of playerRelationMeters({},null,{collaborated:NaN}))assert.ok(v===null||Number.isFinite(v));
 for(const [,v] of playerRelationMeters(undefined,undefined))assert.ok(v===null||Number.isFinite(v));
});

test('a gardening notebook cannot advance on the sidewalk or during transfer to the greenhouse',()=>{
 const iris={...person('iris'),x:5.8,z:-17,route:[],walking:false,plan:{place:'jardin',kind:'work',key:'greenhouse'}};
 const work=[];
 const create=saved=>createCityInfluence({residents:[iris],saved,onAction:e=>work.push(e)});
 let project=create();
 assert.equal(project.interact('iris','Tu pourrais créer un carnet de jardinage ?',800).changed,true);
 move(project,800,809,()=>null); // confirmed street, despite the work plan and nearby street pin
 move(project,810,819,()=>({type:'not-public'})); // doorway transfer or inaccessible room
 move(project,820,829,()=>({type:'venue',venueId:'marche'}));
 assert.equal(project.report('iris',829).project.effort,0);
 assert.equal(project.report('iris',829).project.stage,0);
 assert.equal(work.length,0);
 move(project,830,831,near);
 assert.equal(project.report('iris',831).project.effort,2);
 project=create(JSON.parse(JSON.stringify(project.snapshot())));
 move(project,832,833,()=>null);
 assert.equal(project.report('iris',833).project.effort,2);
 move(project,834,846,near);
 assert.equal(project.report('iris',846).project.stage,3);
 assert.equal(work.length,3);
 assert.equal(work.every(e=>e.minute>=834),true);
});
