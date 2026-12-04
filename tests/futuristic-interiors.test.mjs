import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createInteriorRoom} from '../interiors.mjs';

const venues=['atelier','jardin','gare','cafe','archives','place','observatoire','marche','fabrique','galerie','seuil','cantine','boulangerie','sport','cinema','musique','jeux','bibliotheque','laverie','hopital','belvedere','epicerie','ecole','police','electronique','vetements','consigne','pawnshop','club_resonance','atelier_reversible','serre_semences'];
const residents=Array.from({length:50},(_,i)=>({id:`person-${i}`,name:`Person ${i}`,profile:{index:i}}));
const building=seed=>({id:`building-${seed}`,label:'Test',h:36,floorCount:9,venueIds:venues,apartmentIds:residents.map(n=>n.id)});
const make=(id,options={},seed=0)=>createInteriorRoom(building(seed),{type:'venue',venueId:id},residents,options);
const draw=room=>{const calls=[],api=Object.fromEntries(['box','cylinder','sphere'].map(kind=>[kind,(...a)=>calls.push([kind,...a])]));room.draw(api);room.drawOverlay?.(api);return calls;};
const near=(a,b)=>Math.abs(a-b)<1e-8;
const requests=[{type:'lobby'},...venues.map(venueId=>({type:'venue',venueId})),...residents.map(n=>({type:'apartment',residentId:n.id})),...Array.from({length:10},(_,floor)=>({type:'landing',floor})),...Array.from({length:10},(_,floor)=>({type:'elevator',floor}))];

// This digest was captured from the original room generator before its visual
// refit. It intentionally excludes prose, geometry, and fixture display names.
// It locks collision, stations, actions and addresses outside the four v19
// volume redesigns and rooms with separately tested physical stations:
// Place, Consigne, Gare, Seuil, Cinéma and the nineteen workstation coverage rooms.
// Cantine now has a physical sanitary module and dedicated tests. The remaining
// 63 cases are pinned to the projection of the prior, unchanged room baseline.
test('63 untouched non-residential rooms preserve deterministic navigation',()=>{
 const records=[];
 for(let seed=0;seed<3;seed++)for(const request of requests.filter(r=>r.type!=='venue'||!['cantine','atelier','cafe','hopital','bibliotheque','place','consigne','gare','seuil','cinema','archives','observatoire','fabrique','galerie','sport','marche','boulangerie','musique','club_resonance','jeux','laverie','belvedere','police','electronique','vetements','pawnshop','jardin','serre_semences','atelier_reversible','epicerie','ecole'].includes(r.venueId))){
  if(request.type==='apartment')continue;
  const room=createInteriorRoom(building(seed),request,residents);
  records.push({id:room.id,floor:room.floor,colliders:room.colliders,activityStations:room.activityStations,spawn:room.spawn,exit:room.exit,hotspots:room.hotspots.map(({label,description,selection,...h})=>({...h,...(selection?{selection:Object.fromEntries(Object.entries(selection).filter(([key])=>key!=='label'))}:{})}))});
 }
 assert.equal(records.length,63);
 assert.equal(createHash('sha256').update(JSON.stringify(records)).digest('hex'),'1669d7c3df609e837dd49b9c9c021fc7096c696be93884383cf8b9a857d1c1ca');
});

test('the Mnémothèque has memory docks, open prism frames and a dedicated projection bench',()=>{
 const room=make('bibliotheque'),calls=draw(room);
 assert.equal(room.title,'Mnémothèque des voix');assert.equal(room.identity.kind,'mnemonotheque');assert.equal(room.identity.floorFinish,'resin');
 assert.deepEqual(room.identity.areas.map(a=>a.id),['stacks','reading','archive','reference']);
 assert.ok(room.identity.areas.some(a=>a.label==='Bancs de projection'));
 assert.equal(room.fixtures.filter(f=>f.kind==='memory-bank').length,5);
 assert.equal(room.fixtures.filter(f=>f.kind==='projection-bench').length,1);
 assert.equal(room.fixtures.filter(f=>f.kind==='prismatic-frame').length,7);
 assert.equal(room.fixtures.some(f=>f.kind==='bookcase'),false);
 assert.ok(calls.filter(([kind,x,y,z,r,h,c,m,n])=>kind==='cylinder'&&x<0&&y<2.5&&n===6&&near(r,.0946)).length>=32,'separate hexagonal memory capsules fill the four left docking banks');
 assert.ok(calls.some(([kind,x,y,z,w,h,d])=>kind==='box'&&near(x,-4.74)&&near(y,3.83)&&w===.16&&h===.36),'stepped overhead ribs replace the timber library frame');
 const frame=room.fixtures.find(f=>f.kind==='prismatic-frame'&&near(f.z,2.8));
 const fragments=calls.filter(([kind,x,y,z,w,h,d,c,m])=>kind==='box'&&Math.abs(x-frame.x)<.12&&y>.9&&y<1.7&&z>2.85&&z<2.94&&h===.035&&d===.045&&m===.46);
 assert.equal(fragments.length,4);assert.equal(new Set(fragments.map(c=>c[3])).size,2,'the suspended ribbons have two physical depths');
 assert.equal(calls.some(([kind,x,y,z,w,h,d])=>kind==='box'&&near(x,5.65)&&near(h,.018)&&near(d,.4)),false,'the open reference book is gone');
 assert.equal(room.hotspots.find(h=>h.objectId==='read_archive').label,'Cadre des usages d’Aurora');
});

test('all homes use the same futuristic reading vocabulary without changing their six functional layouts',()=>{
 const layouts=new Set();
 for(const resident of residents){
  const room=createInteriorRoom(building(0),{type:'apartment',residentId:resident.id},residents),calls=draw(room);
  assert.equal(room.fixtures.filter(f=>f.kind==='prismatic-frame').length,1);
  assert.equal(room.fixtures.filter(f=>f.kind==='photon-slate').length,1);
  assert.equal(calls.some(([kind,x,y,z,w,h,d])=>kind==='box'&&near(y,1.1)&&w===.2&&d===.42),false,'no row of upright books on the desk');
  assert.equal(calls.some(([kind,x,y,z,w,h,d])=>kind==='box'&&near(x,-.7)&&near(z,-9.05)&&w===.7&&h===.06&&d===.44),false,'no paper stack on the sideboard');
  layouts.add(JSON.stringify(['rest','meal','toilet','leisure'].map(kind=>{const p=room.hotspots.find(h=>h.kind===kind);return [kind,p.x,p.z];})));
 }
 assert.equal(layouts.size,6);
 for(const id of ['archives','atelier','ecole','police','pawnshop']){
  const room=make(id);assert.ok(room.fixtures.some(f=>f.kind==='memory-bank'),`${id}: memory cartridges replace conventional books`);
  assert.equal(room.fixtures.some(f=>f.kind==='bookcase'),false);
 }
});

test('the table of traces changes only its offered object and preserves the right to silence',()=>{
 const base=make('cafe'),quiet=make('cafe',{worldConsequences:{tableMode:'quiet'}}),story=make('cafe',{worldConsequences:{tableMode:'optional_story'}});
 assert.ok(draw(base).some(([kind,x,y,z,r,h,c,m,n])=>kind==='cylinder'&&near(y+h/2,.905)&&r===.8&&n===8),'café tables keep the authored tabletop height');
 for(const room of [quiet,story]){
  assert.deepEqual(room.colliders,base.colliders);assert.deepEqual(room.activityStations,base.activityStations);assert.deepEqual(room.fixtures,base.fixtures);
  assert.deepEqual(room.hotspots.filter(h=>h.kind!=='consequence'),base.hotspots);
 }
 assert.match(story.hotspots.find(h=>h.id==='consequence-table').description,/ardoise photonique.*cartouche de mémoire/);
 assert.match(story.hotspots.find(h=>h.id==='consequence-table').description,/aucune histoire n’est exigée/);
 assert.match(quiet.hotspots.find(h=>h.id==='consequence-table').description,/sans se présenter ni raconter/);
 assert.notDeepEqual(draw(quiet),draw(story));
});

test('all rebuilt rooms and narrative outcomes remain deterministic, finite and within original mobile budgets',()=>{
 for(let seed=0;seed<3;seed++)for(const request of requests){
  const b={...building(seed),venueIds:[request.venueId||'atelier'],apartmentIds:[request.residentId||'person-0']},options={objectStates:{read_archive:true},worldConsequences:{gardenPlot:seed%2?'wild':'mosaic',galleryWall:seed%2?'blank':'versions',tableMode:seed%2?'quiet':'optional_story'}},before=structuredClone({b,request,residents,options});
  const room=createInteriorRoom(b,request,residents,options),calls=draw(room);
  assert.deepEqual(draw(createInteriorRoom(b,request,residents,options)),calls);assert.deepEqual({b,request,residents,options},before);
  assert.ok(calls.length<650,`${room.id}: primitive budget`);
  const triangles=calls.reduce((sum,[kind,...a])=>sum+(kind==='box'?12:kind==='cylinder'?a[7]*3:120),0);
  assert.ok(triangles<15000,`${room.id}: triangle budget`);
  for(const [kind,...a] of calls){
   const ci=kind==='box'?6:kind==='cylinder'?5:4;
   assert.ok(a.slice(0,ci).every(Number.isFinite));assert.ok(a.slice(3,ci).every(v=>v>0));assert.ok(a[ci].every(v=>Number.isFinite(v)&&v>=0&&v<=1));assert.ok(Number.isFinite(a[ci+1]));
  }
 }
});
