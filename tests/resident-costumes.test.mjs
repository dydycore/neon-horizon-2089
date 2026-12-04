import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {costumeDesigns,residentCostume} from '../public/resident-costumes.js';
import {residentMesh} from '../public/visuals.js';
import {createExactMeshCache} from '../public/resident-pose-cache.js';

test('the first nine owners load distinct measured outfits; no shared replacement or unexpected loading',async()=>{
 assert.equal(residentCostume('kael'),null);
 assert.deepEqual(Object.values(costumeDesigns).slice(0,9).map(d=>d.source),['Topa09','Topa10','Survival08','BillW02 + Survival04','BillW10 + Survival05','BillW01 + Survival10','BillW04 + Survival09','BillW06 + Topa03','BillW08 + Topa08']);
 const props=[];
 for(const [id,tri,ht] of [['zara',4332,169],['iris',5660,164],['nova',4112,158],['aisha',4130,153],['uma',3892,154],['yuna',3436,162],['anouk',2944,156],['lila',4424,174],['romy',4113,165]]){
  const d=residentCostume(id),actor=characters.find(c=>c.id===id);
  assert.equal(d.heightCm,ht);
  const [rig,same]=await Promise.all([d.ready(),d.ready()]);
  assert.ok(rig&&rig===same&&d.mesh()===rig);
  assert.equal(rig.indices.length/3,tri);
  const n={...actor,profile:{index:characters.indexOf(actor)},costumeRig:rig,height:d.height,plan:{kind:'leisure'}};
  const idle=residentMesh(n,1.2,2),walk=residentMesh({...n,walking:true,gaitPhase:1.5,gaitStride:.75},1.2,2);
  const sit=residentMesh({...n,activityPose:'sit-read'},1.2,2);
  assert.equal(idle.body.length,tri*30);
  for(const s of [idle,walk,sit]){
   assert.ok(s.body.every(Number.isFinite));
   for(let i=1;i<s.body.length;i+=10)assert.ok(s.body[i]>-.10&&s.body[i]<2.1);
  }
  assert.notDeepEqual(idle.body,walk.body);
  assert.ok(sit.limbs.length>100);
  assert.ok(new Set(rig.points.filter((_,i)=>i%10===6)).size>=12);
  const cache=createExactMeshCache(residentMesh);
  assert.equal(cache.mesh(n,1.2).body.length,tri*30);
  assert.notEqual(cache.mesh({...n,costumeRig:null},1.2).body.length,tri*30);
  props.push(d);
 }
 assert.equal(new Set(props.map(d=>d.width)).size,9);
 assert.equal(new Set(props.map(d=>d.height)).size,9);
});

const bulk=[["elio",182,6426],["sora",173,4364],["tao",176,4554],["lyra",186,4802],["ada",161,3152],["miko",155,3996],["sol",185,5300],["vega",177,5354],["nami",170,5400],["leon",188,3779],["remy",172,4042],["axel",190,5186],["noor",184,5158],["finn",191,4192],["ines",160,4194],["rio",152,5050],["maya",171,4130],["oscar",166,3938],["selene",180,4180],["amir",189,4106],["tess",195,4276],["hugo",163,5064],["enzo",175,6518],["hana",168,6354],["lucas",181,3641],["jade",187,5186],["pavel",193,3258],["nils",159,4334],["kian",178,4210],["lou",183,5712],["sacha",192,3908],["emma",194,4056],["diego",151,5192],["alba",157,3816],["theo",150,5236],["freya",196,4294],["malik",198,3395],["cora",197,5196],["ilan",199,3730]];
test('the 50 residents have an authored look without sharing a rig or overwriting Kaël’s tailored model',async()=>{
 assert.equal(Object.keys(costumeDesigns).length,49);
 assert.deepEqual(Object.keys(costumeDesigns).concat(['kael']).sort(),characters.map(c=>c.id).sort());
 assert.equal(new Set(Object.values(costumeDesigns).map(d=>d.heightCm)).size,49);
 for(const [id,cm,tri] of bulk){
  const n=characters.find(c=>c.id===id),look=residentCostume(id),rig=await look.ready();
  assert.ok(rig&&rig.points.every(Number.isFinite),id);
  assert.equal(look.heightCm,cm,id);
  assert.equal(rig.indices.length/3,tri,id);
  const actor={...n,profile:{index:characters.indexOf(n)},plan:{kind:'leisure'},height:look.height,costumeRig:rig};
  const frames=[{}, {walking:true,gaitPhase:1.7,gaitStride:.72}, {activityPose:'sit-read'}].map(pose=>residentMesh({...actor,...pose},1.3,2));
  for(const f of frames)assert.ok(f.body.length===30*tri&&f.body.every(Number.isFinite),id);
  assert.notDeepEqual(frames[0].body,frames[1].body,id);
 }
});

test('Tao assembles the two named Underking donors with a tied front apron, without duplicates',async()=>{
 const model=residentCostume('tao'),top=residentCostume('remy'),head=residentCostume('hugo');
 assert.equal(model.source,top.source+' + '+head.source);
 const [rig,t,h]=await Promise.all([model.ready(),top.ready(),head.ready()]);
 assert.notEqual(rig,t);assert.notEqual(rig,h);
 assert.deepEqual(rig.rest[1],h.rest[1]);
 let apron=0,ivory=0;
 for(let i=0;i<rig.points.length;i+=10){
  const [x,y,z,nx,ny,nz,r,g,b]=rig.points.subarray(i,i+9);
  if(y>=1&&y<=1.45&&Math.abs(x)<.2&&z>.1&&r>1.65*g&&g>b*1.18&&nz>.75)apron++;
  if(y>1.0&&y<1.46&&r>.61&&g>.5&&b>.45)ivory++;
 }
 assert.ok(apron>70&&ivory>450);
 const actor={...characters.find(c=>c.id==='tao'),costumeRig:rig,height:model.height};
 assert.deepEqual(residentMesh(actor,0,0).body,residentMesh(actor,0,2).body);
});

test('Tao gets a compact white cap, white trousers and a longer hem attached to his rig',async()=>{
 const look=residentCostume('tao'),rig=await look.ready();
 let hat=0,pants=0,hem=0;
 for(let i=0;i<rig.count;i++){
  const [x,y,z,nx,ny,nz,r,g,b]=rig.points.subarray(i*10,i*10+9);
  if(y>1.76&&r>.81&&g>.80&&b>.75){hat++;assert.ok(y<1.9);assert.equal(rig.weights[i*3],1);}
  if(y>.3&&y<.78&&r>.65&&g>.65&&b>.6)pants++;
  if(y>.83&&y<.86&&r>1.62*g&&z>.2){hem++;assert.equal(rig.weights[i*3],0);}
 }
 assert.ok(hat>160&&pants>500&&hem>=9,[hat,pants,hem].join(','));
 const actor={...characters.find(c=>c.id==='tao'),height:look.height,costumeRig:rig};
 for(const state of [{walking:true,gaitPhase:.8,gaitStride:.82},{activityPose:'sit-read'}]){
  const pose=residentMesh({...actor,...state},1.8,2).body;
  assert.ok(pose.every(Number.isFinite));
 }
});
