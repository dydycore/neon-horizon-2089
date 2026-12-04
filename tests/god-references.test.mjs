import test from 'node:test';
import assert from 'node:assert/strict';
import {GOD_REFERENCES} from '../public/god-references.js';

test('God displays the quick guide, complete detail index and resident canon, without stale duplicates or historical links',()=>{
 const [guide,detail,bible]=GOD_REFERENCES;
 assert.deepEqual(GOD_REFERENCES.map(r=>r.key),['god-actif','god-detaille','habitants-actifs']);
 assert.equal(guide.pages,6);assert.match(guide.use,/3 décembre 2026/);
 assert.equal(detail.pages,43);assert.match(detail.use,/118 scénarios/);
 assert.equal(bible.pages,359);assert.match(bible.use,/états courants/);
 assert.equal(new Set(GOD_REFERENCES.map(x=>x.id)).size,GOD_REFERENCES.length);
 assert.ok(GOD_REFERENCES.every(x=>x.id.startsWith('libfile_')&&Object.isFrozen(x)));
});

test('the reception summary lists all twenty core cases and never claims blanket validation',async()=>{
 const {GOD_ACCEPTANCE}=await import('../public/god-references.js');
 assert.deepEqual(GOD_ACCEPTANCE.map(x=>x.id),Array.from({length:20},(_,i)=>'GOD-T'+String(i+1).padStart(2,'0')));
 assert.ok(GOD_ACCEPTANCE.every(x=>Object.isFrozen(x)&&['partiel','ouvert'].includes(x.state)&&x.proof.length>20&&x.left.length>20));
 for(const id of ['GOD-T06','GOD-T07'])assert.equal(GOD_ACCEPTANCE.find(x=>x.id===id).state,'ouvert');
});

test('the latest Grand Cahier index covers 118 distinct scenarios, pages and search without inventing approval',async()=>{
 const {GOD_CASE_INDEX,searchGodCases}=await import('../public/god-references.js');
 const exact=[['GOD-T',20],['CAS-',28],['RM-',8],['INV',12],['DG-',10],['ARCH-T',40]].flatMap(([prefix,n])=>Array.from({length:n},(_,i)=>prefix+String(i+1).padStart(2,'0')));
 assert.deepEqual(GOD_CASE_INDEX.map(x=>x.id),exact);
 assert.equal(GOD_CASE_INDEX.length,118);
 assert.ok(GOD_CASE_INDEX.every(x=>x.title&&Object.isFrozen(x)&&x.page>=54&&x.page<=126));
 assert.equal(GOD_CASE_INDEX.filter(x=>x.review!==null).length,118);
 assert.ok(GOD_CASE_INDEX.every(x=>x.review?.state!=='verified'));
 for(const [term,id,page] of [['inv10','INV10',97],['arch t40','ARCH-T40',126],['RM07','RM-07',90],['GOD-T06','GOD-T06',55]]){
  const hits=searchGodCases(term);assert.deepEqual(hits.map(x=>[x.id,x.page]),[[id,page]]);
 }
 assert.equal(searchGodCases('croyance','Essais entre les couches').length,2);
 assert.equal(searchGodCases('','Conversations et mémoire').length,10);
 assert.match(searchGodCases('DG-01')[0].review.proof,/première publication.*question reste ouverte/);
 assert.match(searchGodCases('DG-03')[0].review.proof,/recharge.*purge.*Pavel et Zara/);
 assert.match(searchGodCases('DG-04')[0].review.proof,/brouillon périmé.*question est conservée/i);
 assert.match(searchGodCases('DG-08')[0].review.proof,/confidence.*mémoire.*souvenir public indépendant/);
 assert.match(searchGodCases('DG-06')[0].review.proof,/retardée de Pavel.*pas dans le chat de Zara/);
 assert.match(searchGodCases('DG-07')[0].title,/deux panneaux/);
 assert.match(searchGodCases('DG-07')[0].review.proof,/même identifiant.*pas de deuxième entrée/);
 assert.match(searchGodCases('DG-09')[0].review.proof,/étape connue.*même fil/);
 assert.deepEqual(searchGodCases('pas de cas ici'),[]);
});

test('search results link exact, partial evidence with a distinct next verification',async()=>{
 const {searchGodCases}=await import('../public/god-references.js');
 for(const [id,proof,left] of [
  ['GOD-T03',/palier.*refus privé/,/vente/],
  ['GOD-T12',/même blocage.*même destination/,/vraie ville/],
  ['GOD-T13',/deux Workers.*dépôt après/,/activation/],
  ['GOD-T14',/pas de renvoi ni de rechargement/,/navigateur/],
  ['GOD-T15',/registre d’objets déposés est refusée/,/activation/],
  ['GOD-T16',/paquet de secours.*essai local/,/version réelle/],
  ['GOD-T17',/nouveau manifeste.*ancien motif/,/véritables chantiers/]
 ]){
  const [row]=searchGodCases(id,'Noyau de God');
  assert.equal(row.id,id);
  assert.equal(row.review.state,'partiel');
  assert.match(row.review.proof,proof);
  assert.match(row.review.left,left);
 }
});

test('all ten early physical PDF cases record motor evidence separately from browser acceptance',async()=>{
 const {searchGodCases}=await import('../public/god-references.js');
 for(const id of ['CAS-01','CAS-02','CAS-03','CAS-04','CAS-05','CAS-06','CAS-07','CAS-08','CAS-09','CAS-10']){
  const [row]=searchGodCases(id,'Cas physiques et moteur');
  assert.equal(row.page,81);assert.equal(row.review.state,'partiel');
  assert.match(row.review.left,/navigateur|écran|vraie scène/);
 }
});


test('the cinema reviews distinguish speech, menu readiness and actual screen evidence',async()=>{
 const {searchGodCases}=await import('../public/god-references.js');
 for(const [id,proof] of [['CAS-11',/Diego.*Hugo/],['CAS-12',/ferme le menu.*panneau/],['CAS-13',/quasi noires.*même tentative/],['CAS-15',/compétence électronique.*droit de projection/],['CAS-16',/conserve le lien.*programme.*automatiquement/]]){
  const [row]=searchGodCases(id,'Cas physiques et moteur');
  assert.equal(row.page,82);assert.equal(row.review.state,'partiel');assert.match(row.review.proof,proof);
 }
 assert.equal(searchGodCases('CAS-14')[0].review.state,'partiel');
 assert.match(searchGodCases('CAS-14')[0].review.left,/vrai navigateur/);
});


test('traffic reviews link only the scenarios with real motor evidence',async()=>{
 const {searchGodCases}=await import('../public/god-references.js');
 for(const id of ['CAS-17','CAS-18','CAS-19','CAS-20','CAS-21','CAS-22','CAS-23']){
  const [row]=searchGodCases(id,'Cas physiques et moteur');assert.equal(row.page,83);assert.equal(row.review.state,'partiel');
 }
});


test('current action and release cases are distinguished from descriptions and blanket acceptance',async()=>{
 const {searchGodCases}=await import('../public/god-references.js');
 const [action]=searchGodCases('CAS-24'),[release]=searchGodCases('CAS-28');
 assert.equal(action.page,83);assert.equal(release.page,84);
 assert.equal(action.review.state,'partiel');assert.equal(release.review.state,'partiel');
 assert.match(action.review.proof,/Récit.*demande directe.*choisir/);
 assert.match(release.review.proof,/biens.*entrée sûre/);
 assert.match(searchGodCases('CAS-27')[0].review.proof,/identifiant.*reçu.*après recharge/);
});


test('machine reviews distinguish place governance, access and proof of actual effect',async()=>{
 const {searchGodCases}=await import('../public/god-references.js');
 for(const [id,page] of [['RM-01',89],['RM-02',89],['RM-03',89],['RM-04',89],['RM-05',89],['RM-06',90],['RM-07',90],['RM-08',90]]){
  const [row]=searchGodCases(id,'Responsables et machines');assert.equal(row.page,page);assert.equal(row.review.state,'partiel');
 }
 assert.match(searchGodCases('RM-06')[0].review.proof,/même zoom.*géométrie actuelle/);
 assert.match(searchGodCases('RM-02')[0].review.proof,/seul dossier.*candidature.*nomination/);
 assert.match(searchGodCases('RM-03')[0].review.proof,/autorisation de son propriétaire/);
});


test('inventory evidence covers focus, tangible items, and carried bags without claiming all storage',async()=>{
 const {searchGodCases}=await import('../public/god-references.js');
 for(const [id,page] of [['INV01',96],['INV02',96],['INV03',97],['INV04',97],['INV05',97],['INV06',97],['INV07',97],['INV08',97],['INV10',97],['INV11',97],['INV12',98]]){
  const [row]=searchGodCases(id,'Inventaires et échanges');assert.equal(row.page,page);assert.equal(row.review.state,'partiel');
 }
});

test('current guide lookup tolerates accents and habits and routes God only to relevant trusted rules', async()=>{
 const {searchGodTopics,currentRulesForGod}=await import('../public/god-references.js');
 assert.equal(searchGodTopics('FERMÉ')[0].id,'fermeture');
 assert.equal(searchGodTopics('réinitialiser la jauge')[0].page,3);
 assert.equal(searchGodTopics('quel xp')[0].id,'jauges');
 assert.equal(searchGodTopics('le et').length,0);
 assert.ok(currentRulesForGod('escorte')[0].title.includes('accompagnement'));
 assert.equal(currentRulesForGod('constructor').length,1);
 assert.equal(JSON.stringify(currentRulesForGod('dialogue')).includes('libfile'),false);
 assert.equal(currentRulesForGod('cinema','external_autoplay_reported')[0].relatedCheck.id,'CAS-14');
 assert.match(currentRulesForGod('dispatch')[0].relatedCheck.scope,/pas une preuve/);
});
