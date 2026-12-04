import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {PLACES, LIFE_PROFILES} from '../simulation.mjs';
import {buildInteriorCatalog,getBuildingFloors,createInteriorRoom} from '../interiors.mjs';
import {INTERACTIVE_OBJECTS,createSurvivalState,getObjectStatus,applySurvivalAction} from '../public/survival.js';

const ctx={authorized:true,type:'venue',venueId:'bibliotheque',x:3.2,z:-2.2};
test('renamed reading destination stays addressable by legacy venue and floor IDs',()=>{
 assert.equal(PLACES.bibliotheque.name,'Mnémothèque des voix');
 const catalog=buildInteriorCatalog([{x:13,z:-55,w:8,d:12,h:32}],characters,PLACES);
 const b=catalog.buildings.find(b=>b.id===catalog.venueBuilding.bibliotheque);
 assert.ok(b);assert.equal(b.venueNames.bibliotheque,PLACES.bibliotheque.name);
 const destination=getBuildingFloors(b,characters).flatMap(f=>f.rooms).find(r=>r.venueId==='bibliotheque');
 assert.equal(destination.label,PLACES.bibliotheque.name);
 const r=createInteriorRoom(b,{type:'venue',venueId:'bibliotheque'},characters);
 assert.equal(r.title,PLACES.bibliotheque.name);assert.ok(r.hotspots.some(h=>h.objectId==='read_archive'));
});
test('prismatic reading changes tangible presentation, not old progress or rewards',()=>{
 const old=createSurvivalState({version:1,credits:237,inventory:{pain:4,composant:1},objectProgress:{read_archive:1,repair_lamp:3}});
 const before=structuredClone(old),st=getObjectStatus(old,'read_archive',ctx);
 assert.equal(st.stage,1);assert.match(INTERACTIVE_OBJECTS.find(o=>o.id==='read_archive').label,/Cadre/);
 assert.match(st.stageLabel,/fragment/);assert.doesNotMatch(st.description,/livre|pages/i);
 const result=applySurvivalAction(old,{type:'object_step',objectId:'read_archive',stepId:'read_repairs'},ctx);
 assert.equal(result.ok,true);assert.deepEqual(old,before);assert.deepEqual(result.state.inventory,before.inventory);assert.equal(result.state.credits,237);
 const reload=createSurvivalState(JSON.parse(JSON.stringify(result.state)));
 assert.equal(getObjectStatus(reload,'read_archive',ctx).completed,true);assert.equal(reload.objectProgress.repair_lamp,3);
 assert.equal(applySurvivalAction(reload,{type:'object_step',objectId:'read_archive',stepId:'read_repairs'},ctx).ok,false);
});
test('Rémy keeps identity and profession in a future medium without paper books',()=>{
 const r=characters.find(n=>n.id==='remy');assert.match(r.role,/Passeur/);assert.match(r.intro,/cartouches/);
 assert.doesNotMatch(JSON.stringify([r,LIFE_PROFILES.remy]),/livres|reliure|bibliothécaire/i);
});
