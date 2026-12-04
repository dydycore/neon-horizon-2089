import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as refs from '../public/god-references.js';
const load=()=>import('../public/god-reference-library.js');
test('Firmament advertises the current guide and 50-resident bible, not the former editions',()=>{
 assert.equal(refs.GOD_REFERENCES[0].id,'libfile_reference_locale_f3cfb9af1fa44ff1');
 assert.equal(refs.GOD_REFERENCES[2].pages,359);
});
test('the offline active library excludes spoilers and all separate archived files',async()=>{
 const {ACTIVE_DOCUMENTS}=await load();
 assert.equal(ACTIVE_DOCUMENTS.length,30);
 assert.equal(new Set(ACTIVE_DOCUMENTS.map(x=>x.id)).size,30);
 assert.ok(ACTIVE_DOCUMENTS.every(x=>x.pages>0&&x.version>=0&&!/solution|épilogue|archives anciennes/i.test(x.title)));
 assert.equal(ACTIVE_DOCUMENTS.some(x=>x.title.includes('dépannage')),true);
});
test('search returns bounded cited passages, without historical entries by default',async()=>{
 const {searchActiveDocuments}=await load();
 assert.deepEqual(searchActiveDocuments(''),[]);
 assert.deepEqual(searchActiveDocuments('@@chou-fantôme-0000'),[]);
 const res=searchActiveDocuments('Exporter ou importer votre partie');
 assert.ok(res.length>=1&&res.length<=5);
 assert.ok(res.some(r=>r.title.includes('dépannage')));
 assert.ok(res.every(r=>r.page>0&&r.version>=0&&r.excerpt.length<=530&&r.scope!=='historique'));
});
test('mission lookup is bounded, read-only, and does not accept arbitrary selectors',async()=>{
 const {activeMissionReferences}=await load();
 assert.deepEqual(activeMissionReferences('https://example.test'),[]);
 const rows=activeMissionReferences('cinema');
 assert.ok(rows.length>=1&&rows.length<=2);
 assert.ok(rows.every(x=>x.kind==='reference-documentaire'&&x.excerpt.length<=400&&x.scope!=='historique'));
 const web=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const server=readFileSync(new URL('../server.mjs',import.meta.url),'utf8');
 assert.match(web,/makeActiveReferenceShelf\(['"]God/);
 assert.match(web,/makeActiveReferenceShelf\(['"]Angels/);
 assert.match(server,/activeMissionReferences\(mission\.kind\)/);
});

test('Firmament locates the revised sanitary annex under its original PDF, correctly attributed to the published v295',async()=>{
 const {searchActiveDocuments,ACTIVE_DOCUMENTS}=await load();
 const m=ACTIVE_DOCUMENTS.find(x=>x.title.includes('Inventaire illustré'));
 assert.equal(m.pages,454);assert.equal(m.version,11);
 const queries=['une toilette deux états','les cabines dans les lieux publics','dans les logements et au Café','les personnages vont aux toilettes'];
 for(const [i,q] of queries.entries()){
  const hit=searchActiveDocuments(q).find(d=>d.id===m.id&&d.page===443+i);
  assert.equal(hit?.scope,'reference');
  assert.match(hit.excerpt,/^Version privée 295/);
  assert.ok(!searchActiveDocuments(q,{essais:false}).some(d=>d.scope==='essai-local'));
 }
 for(const q of ['cabines sanitaires','toilettes du jardin','verre irisé'])assert.equal(searchActiveDocuments(q)[0].page,443);
 assert.match(searchActiveDocuments('mouvement réduit caméra').find(d=>d.page===445).excerpt,/reprise debout/);
 assert.match(searchActiveDocuments(queries[3]).find(d=>d.page===446).excerpt,/n’ont pas été validés/);
 const web=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 assert.match(web,/d\.scope==='essai-local'\?'Essai local, non publié'/);
});

test('Firmament recovers the v295 crate proof and independent Refuge rule',async()=>{
 const {searchActiveDocuments,ACTIVE_DOCUMENTS}=await load();
 const m=ACTIVE_DOCUMENTS.find(d=>d.title.includes('Économie vivante'));
 assert.equal(m.version,18);assert.equal(m.pages,99);
 const route=searchActiveDocuments('caisse verte transportée par Miko').find(d=>d.id===m.id);
 assert.equal(route?.page,97);assert.equal(route.scope,'reference');assert.match(route.excerpt,/16 unités.*7 crédits/);
 assert.ok(!searchActiveDocuments('caisse verte transportée par Miko',{essais:false}).some(d=>d.scope==='essai-local'));
 const refuge=searchActiveDocuments('repas de secours gratuit illimité déjà prêt',{essais:false}).find(d=>d.id===m.id);
 assert.equal(refuge?.page,97);assert.equal(refuge.scope,'reference');
});

test('the roof fruit receipt is indexed in the existing Economics PDF under the published v295',async()=>{
 const {searchActiveDocuments,ACTIVE_DOCUMENTS}=await load();
 const m=ACTIVE_DOCUMENTS.find(d=>d.title.includes('Économie vivante'));
 const find=searchActiveDocuments('jardin cultivable du toit du 101 terre engrais et eau');
 const garden=find.find(d=>d.id===m.id&&d.page===98);
 assert.equal(garden?.scope,'reference');
 assert.match(garden.excerpt,/fruit du toit peut être donné/);
 assert.ok(searchActiveDocuments('jardin cultivable du toit du 101',{essais:false}).some(d=>d.id===m.id&&d.page===98));
});

test('the Café production rule is attached to the same Economics guide as a published reference',async()=>{
 const {searchActiveDocuments,ACTIVE_DOCUMENTS}=await load();
 const m=ACTIVE_DOCUMENTS.find(d=>d.title.includes('Économie vivante'));
 const q='machine du Café dose de grains tasse sous le bec';
 assert.equal(searchActiveDocuments(q).find(r=>r.id===m.id&&r.page===99)?.scope,'reference');
 assert.ok(searchActiveDocuments(q,{essais:false}).some(r=>r.id===m.id&&r.page===99));
});

test('the object index locates the outdoor garden and Café fixtures under one existing catalogue',async()=>{
 const {searchActiveDocuments,ACTIVE_DOCUMENTS}=await load();
 const m=ACTIVE_DOCUMENTS.find(d=>d.title.includes('Inventaire illustré'));
 const queries=['jardin du 101 à ciel ouvert','machine tasse lavabo des aurores'];
 for(const [i,q] of queries.entries()){
  const page=447+i;
  assert.equal(searchActiveDocuments(q).find(r=>r.id===m.id&&r.page===page)?.scope,'reference');
  assert.ok(searchActiveDocuments(q,{essais:false}).some(r=>r.id===m.id&&r.page===page));
 }
});

test('the four new sanitary locations and reusable bottle stay in the existing object catalogue',async()=>{
 const {searchActiveDocuments,ACTIVE_DOCUMENTS}=await load();
 const m=ACTIVE_DOCUMENTS.find(d=>d.title.includes('Inventaire illustré'));
 for(const [q,p]of [['salle de bain boulangerie épicerie école cinéma',449],['gourde réutilisable cinquante habitants',450]]){
  assert.equal(searchActiveDocuments(q).find(r=>r.id===m.id&&r.page===p)?.scope,'reference');
  assert.ok(searchActiveDocuments(q,{essais:false}).some(r=>r.id===m.id&&r.page===p));
 }
});

test('the 101 rain collector notes refer to the published roof in the canonical PDFs',async()=>{
 const {searchActiveDocuments,ACTIVE_DOCUMENTS}=await load();
 const m=ACTIVE_DOCUMENTS.find(d=>d.title.includes('Inventaire illustré'));
 assert.equal(m.version,11);assert.equal(m.pages,454);
 const q='citerne de pluie du toit du 101 réserve brute';
 assert.equal(searchActiveDocuments(q).find(r=>r.id===m.id&&r.page===451)?.scope,'reference');
 assert.ok(searchActiveDocuments(q,{essais:false}).some(r=>r.id===m.id&&r.page===451));
});

test('the four locally finished Café basins are indexed with the correct orange rule and published reference',async()=>{
 const {searchActiveDocuments,ACTIVE_DOCUMENTS}=await load();
 const m=ACTIVE_DOCUMENTS.find(d=>d.title.includes('Inventaire illustré'));
 const q='lavabos marché circulaire studio arcade électronique robinet chromé';
 assert.equal(searchActiveDocuments(q).find(r=>r.id===m.id&&r.page===452)?.scope,'reference');
 assert.ok(searchActiveDocuments(q,{essais:false}).some(r=>r.id===m.id&&r.page===452));
});

test('the four additional cabins remain local despite the v295 references',async()=>{
 const {searchActiveDocuments,ACTIVE_DOCUMENTS}=await load();
 const m=ACTIVE_DOCUMENTS.find(d=>d.title.includes('Inventaire illustré'));
 const q='nouveaux coins sanitaires consigne fabrique observatoire poste quartier';
 assert.equal(searchActiveDocuments(q).find(r=>r.id===m.id&&r.page===453)?.scope,'essai-local');
 assert.ok(!searchActiveDocuments(q,{essais:false}).some(r=>r.id===m.id&&r.page===453));
});
