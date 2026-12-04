import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {characters} from '../characters.mjs';

// Reviewed transcription of the 50 opening dossier pages of the consolidated
// PDF (structured in the document so CI needs neither Poppler nor the PDF).
const source = readFileSync(new URL('../docs/habitants-pdf-v80.md', import.meta.url),'utf8');
const rows = [...source.matchAll(/^\| PNJ-(\d{2}) \| (\d+) \| `([a-z]+)` \| ([^|]+?) \| (\d+) \| ([^|]+?) \| ([^|]+?) \|$/gmu)]
  .map(([, dossier,page,id,name,age,role,personality])=>({dossier:Number(dossier),page:Number(page),id,name,age:Number(age),role,personality}));

test('Bible intégrale: 50 pages de référence et une seule clé de jeu par dossier',()=>{
 assert.equal(rows.length,50);
 assert.deepEqual(rows.map(r=>r.dossier),Array.from({length:50},(_,i)=>i+1));
 assert.equal(rows[0].page,23);
 assert.equal(rows.at(-1).page,566);
 assert.ok(rows.every((r,i)=>i===0||r.page>rows[i-1].page));
 assert.equal(new Set(rows.map(r=>r.id)).size,50);
 assert.equal(new Set(characters.map(n=>n.id)).size,characters.length);
 assert.deepEqual(rows.map(r=>r.id).sort(),characters.map(n=>n.id).sort());
});

test('Bible intégrale: nom affiché, âge initial, métier et traits des 50 identités de départ',()=>{
 // A later approved occupational change preserves the historical PDF transcription.
 const currentRole={kian:'Fabricant de taxis volants'};
 const game = new Map(characters.map(n=>[n.id,n]));
 for(const {dossier,page,id,name,age,role,personality} of rows){
  const actual = game.get(id);
  assert.ok(actual,`PNJ-${dossier}, p. ${page} : ${id}`);
  assert.deepEqual({name:actual.name,age:actual.age,role:actual.role,personality:actual.personality},
    {name,age,role:currentRole[id]||role,personality},`PNJ-${dossier}, p. ${page} : ${id}`);
 }
});
