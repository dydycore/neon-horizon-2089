import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {LIFE_PROFILES,createLifeSimulation} from '../simulation.mjs';
import {createResidentArt,validateResidentArt} from '../public/resident-art.js';
import {prepareSaveExport,parseSaveImport} from '../public/save-transfer.js';
test('each of the 50 residents makes one distinct safe local concept attached to their craft',()=>{
 const residents=characters.map(n=>({...n,profile:LIFE_PROFILES[n.id]}));
 const gallery=createResidentArt(residents),titles=new Set(),images=new Set();
 for(const person of residents){
  const art=gallery.receive(person.id);assert.equal(art.maker,person.name);titles.add(art.title);images.add(art.image);
  const svg=decodeURIComponent(art.image.split(',').slice(1).join(','));
  assert.match(svg,/^<svg [^>]+viewBox=/);assert.ok(!/<script|<foreignObject|href=|onload=/i.test(svg));
 }
 assert.equal(titles.size,50);assert.equal(images.size,50);assert.equal(gallery.albums().length,50);
 const save=createLifeSimulation(characters).snapshot(0);save.residentArt=gallery.snapshot();
 const restored=parseSaveImport(prepareSaveExport(save).text).save;
 assert.equal(createResidentArt(residents,restored.residentArt).albums().length,50);
 assert.ok(!validateResidentArt({version:1,ids:['theo','theo']}));
});
