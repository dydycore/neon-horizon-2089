import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {buildInteriorCatalog} from '../interiors.mjs';
import {PLACES} from '../simulation.mjs';
import {residentStyle,createCityStyling} from '../public/city-style.js';
import {createCityHousing,HOUSING_OBJECTS,validateCityHousing} from '../public/city-housing.js';

const actor=id=>characters.find(x=>x.id===id);
const validRgb=rgb=>rgb.length===3&&rgb.every(n=>Number.isFinite(n)&&n>=0&&n<=1);
const building={x:18,z:20,w:15,d:13,h:32};

test('50 named residents have distinctive, stable tastes, wardrobe colors, and preferences tied to their roles',()=>{
 const views=characters.map((n,i)=>residentStyle({...n,credits:8+i}));
 assert.equal(new Set(views.map(v=>v.taste.summary)).size,50);
 assert.equal(new Set(views.map(v=>v.taste.details)).size,50);
 assert.ok(new Set(views.map(v=>v.favorite.label)).size>=24);
 assert.ok(new Set(views.map(v=>v.outfit.coat.join(','))).size>=35);
 for(const v of views){
  assert.ok(validRgb(v.outfit.coat)&&validRgb(v.outfit.trim)&&validRgb(v.outfit.accent));
  assert.ok(v.purchaseOrder.every(id=>Object.hasOwn(HOUSING_OBJECTS,id)));
 }
 assert.equal(residentStyle(actor('iris')).favorite.label,'Vert mousse');
 assert.match(residentStyle(actor('iris')).taste.summary,/plantations/);
 assert.equal(residentStyle(actor('tao')).purchaseOrder[0],'marmite');
 assert.equal(residentStyle(actor('zara')).purchaseOrder[0],'foulard');
 assert.equal(residentStyle(actor('kael')).purchaseOrder[0],'radio');
});

test('initial clothing compares available funds and job without spending credits or taking items from stores',()=>{
 const n={...actor('kael'),credits:10};
 const poor=residentStyle(n),rich=residentStyle(n,{startingCredits:50}),working=residentStyle({...n,plan:{kind:'work'}});
 assert.equal(poor.initial.quality,'reuse');assert.equal(rich.initial.quality,'made');
 assert.ok(poor.starterObjects.length<rich.starterObjects.length);
 assert.notDeepEqual(poor.outfit.coat,rich.outfit.coat);
 assert.equal(working.outfit.label,'Veste d’atelier renforcée');
 assert.equal(n.credits,10);
 assert.deepEqual(poor,residentStyle(n),'independent of wall clock');
});

test('newly owned apparel changes the actual returned look; protective outfits remain in work hours',()=>{
 const n={...actor('miko'),credits:30,plan:{kind:'leisure'}};
 let held=[];const styling=createCityStyling({residents:[n],getOwnedIds:()=>held});
 const first=styling.forActor(n);
 n.credits=95;
 assert.equal(styling.forActor(n),first,'earning credits is not silently buying a new outfit');
 held=['radio'];assert.equal(styling.forActor(n),first,'electronics are not worn');
 held.push('foulard');const scarf=styling.forActor(n);
 assert.equal(scarf.outfit.id,'foulard');assert.notDeepEqual(scarf.outfit.trim,first.outfit.trim);
 held.push('manteau');const coat=styling.forActor(n);
 assert.equal(coat.outfit.id,'manteau');assert.notDeepEqual(coat.outfit.coat,first.outfit.coat);
 assert.notEqual(coat.outfit.key,scarf.outfit.key);assert.equal(coat.initial,first.initial);
 n.plan.kind='work';assert.equal(styling.forActor(n).outfit.id,'work-terrain');
 n.plan.kind='meal';assert.equal(styling.forActor(n).outfit.id,'manteau');
});

test('starting possessions are one-time capacity-bounded and never retroactively alter old saves',()=>{
 const n={...actor('iris'),credits:48};
 const catalog=buildInteriorCatalog([building],[n],PLACES);
 const model=createCityHousing({residents:[n],catalog,fresh:true});
 const picks=residentStyle(n).starterObjects;
 assert.equal(picks.length,2);
 assert.deepEqual(model.seedStarterObjects(n.id,picks),picks);
 assert.deepEqual(model.seedStarterObjects(n.id,['radio']),[]);
 assert.equal(model.report(n.id).events.length,0);
 assert.equal(n.credits,48);
 const saved=model.snapshot();assert.ok(validateCityHousing(saved,id=>id===n.id));
 const restored=createCityHousing({residents:[n],catalog,saved});
 assert.deepEqual(restored.objectIds(n.id),picks);
 assert.deepEqual(restored.seedStarterObjects(n.id,['radio']),[]);
 const old=createCityHousing({residents:[n],catalog});
 assert.deepEqual(old.seedStarterObjects(n.id,picks),[]);
 assert.equal(old.objectIds(n.id).length,0);
 const over=createCityHousing({residents:[n],catalog,fresh:true});
 assert.deepEqual(over.seedStarterObjects(n.id,['radio','manteau'],{material:8}),[]);
});

test('preferences specialize purchase goals without inventing stock or automatically buying apparel',()=>{
 const n={...actor('zara'),credits:55},catalog=buildInteriorCatalog([building],[n],PLACES);
 const styling=createCityStyling({residents:[n]});
 const model=createCityHousing({residents:[n],catalog,purchaseOrderFor:styling.preferred});
 const goal=model.goal(n.id,{credits:n.credits,food:5});
 assert.equal(goal.itemId,'foulard');assert.equal(goal.kind,'furniture');
 assert.equal(n.credits,55);assert.deepEqual(model.objectIds(n.id),[]);
 assert.equal(model.goal(n.id,{credits:10,food:4}).kind,'save-furniture');
});
