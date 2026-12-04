import test from 'node:test';
import assert from 'node:assert/strict';
import {createNeighbourLife,validSocialLog} from '../public/neighbour-life.js';
import {filterArchive} from '../public/city-observer.js';
import {prepareSaveExport,parseSaveImport} from '../public/save-transfer.js';
import {createLifeSimulation} from '../simulation.mjs';
import {characters} from '../characters.mjs';
const meal=(id,x)=>({id,x,z:0,energy:75,hunger:32,plan:{kind:'meal',key:'pause',place:'cafe',label:'Prend le repas du midi'}});
const story={id:'signal:0',delta:1,lines:[{speakerId:'nova',listenerId:'jade',text:'Le café est calme.'},{speakerId:'jade',listenerId:'nova',text:'Oui, je reste encore cinq minutes.'}]};
const cafe={type:'venue',buildingId:'b1',venueId:'cafe'};
const step=(life,t,locate)=>life.advance({time:t,minute:1000+t*2,locate});
const known=id=>['nova','jade'].includes(id);

test('two diners have their actual confirmed and unconfirmed activities snapshotted before speech',()=>{
 const a=meal('nova',0),b=meal('jade',1);a.lastMealKey='pause';
 const cast=[a,b],world=createNeighbourLife({residents:cast,storyDialogue:()=>story});
 step(world,0,()=>cafe);
 b.lastMealKey='pause'; // After the encounter began, not part of its opening context.
 for(let t=.5;t<=9;t+=.5)step(world,t,()=>cafe);
 const row=world.archive().rows[0],byId=Object.fromEntries(row.context.map(c=>[c.id,c]));
 assert.equal(byId.nova.kind,'meal');assert.equal(byId.jade.kind,'meal_break');
 assert.equal(byId.nova.at,'cafe');assert.equal(byId.jade.at,'cafe');
 assert.equal(byId.nova.target,'');
 assert.ok(validSocialLog(row,known));
 assert.equal(filterArchive([row],{query:'commencé à manger'}).length,1);
 assert.equal(filterArchive([row],{query:'repas pas encore confirmé'}).length,1);
 const invalid=structuredClone(row);invalid.context[0].at='atelier';
 assert.equal(validSocialLog(invalid,known),false);
 const older={...row};delete older.context;assert.equal(validSocialLog(older,known),true);
 const save={...createLifeSimulation(characters).snapshot(12345),neighbourLife:world.snapshot()};
 assert.deepEqual(parseSaveImport(prepareSaveExport(save).text).save.neighbourLife,save.neighbourLife);
 row.context[0].kind='moving';assert.notEqual(world.archive().rows[0].context[0].kind,'moving','copies do not mutate retained observations');
});

test('a destination in a route is not mistaken for a person having arrived at that location',()=>{
 const a={...meal('nova',0),walking:true,route:[{x:3,z:0}],lastMealKey:'pause'};
 const b={...meal('jade',1),plan:{kind:'work',key:'t',place:'fabrique',label:'Trie les pièces du dépôt'}};
 const world=createNeighbourLife({residents:[a,b],storyDialogue:()=>story});
 for(let t=0;t<=10;t+=.5)step(world,t,()=>null);
 const row=world.archive().rows[0],byId=Object.fromEntries(row.context.map(c=>[c.id,c]));
 assert.deepEqual(byId.nova,{id:'nova',at:'street',kind:'moving',target:'cafe',detail:''});
 assert.deepEqual(byId.jade,{id:'jade',at:'street',kind:'work_slot',target:'',detail:''});
 assert.equal(filterArchive([row],{query:'Café des aurores'},{cafe:'Café des aurores'}).length,1);
});
