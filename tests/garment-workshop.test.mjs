import test from 'node:test';
import assert from 'node:assert/strict';
import {createGarmentWorkshop,dyeGarmentMesh,finishGarmentMesh} from '../public/garment-workshop.js';
const tops=['vest','shirt'],pants=['jeans','cargo'];
const bodies=[{id:'a',bind:'source-rig'},{id:'b',bind:'source-rig'},{id:'c',bind:'different-rig'}];
const pieces=[...tops.map(id=>({id,slot:'top'})),...pants.map(id=>({id,slot:'trousers'})),{id:'dress',slot:'onepiece'}]
 .map(o=>({...o,bind:'source-rig',zones:['cloth','trim']}));
const fittings=pieces.map(p=>({body:'a',piece:p.id,verified:true}));
const workshop=createGarmentWorkshop({bodies,pieces,fittings});
test('options form the true cross-product only when the body has verified individual fittings',()=>{
 assert.deepEqual(workshop.options('a','top').map(x=>x.id),tops);
 for(const top of tops)for(const trousers of pants){
  const r=workshop.compile({body:'a',pieces:{top:{id:top},trousers:{id:trousers,dyes:{trim:'cuivre'}}}});
  assert.equal(r.ok,true);assert.equal(r.design.pieces.trousers.dyes.trim,'cuivre');assert.ok(Object.isFrozen(r.design.pieces));
 }
 assert.deepEqual(workshop.options('b','top'),[]);
 assert.equal(workshop.compile({body:'b',pieces:{top:{id:'shirt'}}}).reason,'unverified-fitting');
 assert.throws(()=>createGarmentWorkshop({bodies,pieces,fittings:[{body:'c',piece:'shirt',verified:true}]}),/Invalid fitting receipt/);
});
test('an outfit keeps identity, slot and each tint separate, rejects extra metadata and fullscreen overlap',()=>{
 assert.equal(workshop.compile({body:'a',pieces:{onepiece:{id:'dress'},top:{id:'vest'}}}).reason,'one-piece-conflict');
 assert.equal(workshop.compile({body:'a',pieces:{trousers:{id:'vest'}}}).reason,'unverified-fitting');
 assert.equal(workshop.compile({body:'a',pieces:{top:{id:'vest',dyes:{skin:'petrol'}}}}).reason,'invalid-dye');
 assert.equal(workshop.compile({body:'a',pieces:{top:{id:'vest',dyes:{cloth:Object.create(null)}}}}).reason,'invalid-dye');
 assert.equal(workshop.compile({body:'a',pieces:{top:{id:'vest',dyes:{cloth:'constructor'}}}}).reason,'invalid-dye');
});
test('applying a tint only repaints the explicitly authored clothing region, with skin and rest geometry unchanged',()=>{
 const mesh=new Float32Array(90);
 for(let i=0;i<mesh.length;i+=10)mesh.set([1,2,3,0,1,0,.48,.41,.29,i<30?22:i<60?64+400:64+500],i);
 const original=mesh.slice();
 const colored=dyeGarmentMesh(mesh,['cloth','cloth','trim'],{cloth:'glacier'});
 assert.deepEqual(mesh,original);
 assert.deepEqual(colored.slice(0,30),original.slice(0,30));
 assert.deepEqual(colored.slice(60),original.slice(60));
 assert.notDeepEqual(colored.slice(30,60),original.slice(30,60));
 for(let i=30;i<60;i+=10)for(const j of [0,1,2,3,4,5,9])assert.equal(colored[i+j],original[i+j]);
 assert.equal(dyeGarmentMesh(mesh,['cloth','cloth','trim'],{cloth:'original'}),mesh);
});

test('the real fitting room loads a modular body, swaps a real top, and paints selected textile on the actual raster',async t=>{
 const {readFile}=await import('node:fs/promises'),{join}=await import('node:path'),{createRequire}=await import('node:module');
 const req=createRequire(import.meta.url);let createCanvas;
 try{({createCanvas}=req('@napi-rs/canvas'));}catch{
  try{({createCanvas}=req(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES||'/nonexistent','@napi-rs/canvas')));}
  catch{return t.skip('native canvas unavailable');}
 }
 const {surfaceMaterialModulation,arrivalCeramicPool}=await import('../public/surface-materials.js');
 const pilot=await import('../public/wardrobe-pilot.js'),{residentActivityPose}=await import('../public/visuals.js');
 const {GARMENT_TINTS,GARMENT_FINISHES,HAIR_TINTS,tintWorkshopHair}=await import('../public/garment-workshop.js');
 const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const cut=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
 assert.match(source,/card\(services,'wardrobe',[^,]+,'Atelier des tenues'.*openCityPhone\('wardrobe'\)/);
 const frames=[],root=[],byLabel=new Map();let written,loading;
 const node=(tag,label)=>{const e={tag,label,children:[],isConnected:true,append(...nodes){this.children.push(...nodes);},
  replaceChildren(...nodes){this.children=nodes;},setAttribute(){}};byLabel.set(label,e);return e;};
 const ctx={
  surfaceMaterialModulation,arrivalCeramicPool,residentActivityPose,GARMENT_TINTS,GARMENT_FINISHES,HAIR_TINTS,dyeGarmentMesh,finishGarmentMesh,tintWorkshopHair,
  ...pilot,loadWardrobePilot(...a){return loading=pilot.loadWardrobePilot(...a);},textEl:node,
  actionButton:(label,fn)=>Object.assign(node('button',label),{onclick:fn}),
  document:{createElement:tag=>tag!=='canvas'?node(tag,''):Object.assign(node(tag,''),{getContext(){
    const native=createCanvas(this.width,this.height).getContext('2d');
    return {createImageData:(...a)=>native.createImageData(...a),putImageData(image){written=Buffer.from(image.data);}};
   }})},phoneTab:'wardrobe',phoneContent:{append(...nodes){root.push(...nodes);}},openCityPhone:()=>{},
  requestAnimationFrame(fn){frames.push(fn);return frames.length;}
 };
 const code=cut('function multiply(','let player=')+cut('function project(','function drawAtmosphere(')+cut('function renderGarmentFitting(','// Authored portraits use');
 const open=new Function(...Object.keys(ctx),code+';return renderGarmentFitting')(...Object.values(ctx));
 open();await loading;await Promise.resolve();
 assert.equal(frames.length,1);frames.shift()();
 const original=written;
 const shape=byLabel.get('Silhouette').children[0];
 assert.equal(shape.children.length,3);
 shape.value='compact';shape.onchange();frames.shift()();
 assert.notDeepEqual(original,written);
 assert.match(root.at(-1).textContent,/Profondeur du haut.*largeur du pantalon aux hanches/);
 shape.value='original';shape.onchange();frames.shift()();
 assert.deepEqual(original,written);
 assert.ok(original&&new Set(original).size>32);
 const top=byLabel.get('Haut').children[0];
 top.value='bergs06-top';top.onchange();await loading;await Promise.resolve();frames.shift()();const changed=written;
 assert.notDeepEqual(changed,original);
 const dye=byLabel.get('Couleur du pantalon').children[0];
 dye.value='cuivre';dye.onchange();frames.shift()();const colored=written;
 assert.notDeepEqual(changed,colored);
 const cloth=byLabel.get('Matière du haut').children[0];
 cloth.value='technique';cloth.onchange();frames.shift()();assert.notDeepEqual(colored,written);
 const topDye=byLabel.get('Couleur du haut').children[0];topDye.value='ivoire';topDye.onchange();frames.shift()();
 cloth.value='coton';cloth.onchange();frames.shift()();const matte=written;
 cloth.value='satin';cloth.onchange();frames.shift()();assert.notDeepEqual(matte,written);const soft=written;
 const hair=byLabel.get('Couleur des cheveux').children[0];hair.value='cuivre';hair.onchange();frames.shift()();assert.notDeepEqual(soft,written);
 assert.match(root.at(-1).textContent,/maillages compressés/);
 byLabel.get('Voir un pas').onclick();frames.shift()();assert.notDeepEqual(colored,written);
});

test('all 16 body and outfit presentations use bounded lazy source weights and survive different poses without index or color corruption',async()=>{
 const {wardrobePilotBodies,wardrobePilotOptions,loadWardrobePilot,poseWardrobePilot}=await import('../public/wardrobe-pilot.js');
 const {residentActivityPose}=await import('../public/visuals.js');
 let checked=0;
 for(const {id} of wardrobePilotBodies()){
  const opts=wardrobePilotOptions(id);
  for(const top of opts.top)for(const trouser of opts.trousers){
   const load=await loadWardrobePilot(id,top,trouser);assert.ok(load.bytes<90*1024);
   const frames=[0,.6,1.6].map(gaitPhase=>poseWardrobePilot(load,residentActivityPose({walking:gaitPhase>0,gaitPhase,gaitStride:.62,plan:{kind:'leisure'}},.7)));
   assert.equal(frames[0].mesh.length,frames[1].mesh.length);assert.ok(frames[1].mesh.every(Number.isFinite));
   assert.notDeepEqual(frames[0].mesh,frames[2].mesh);
   assert.ok(frames[0].zones.includes('top')&&frames[0].zones.includes('trousers'));
   checked++;
  }
 }
 assert.equal(checked,16);assert.equal(await loadWardrobePilot('bergs04','bill01-top','bergs06-trousers'),null);
});
test('cloth finish preserves the original UV key and never turns skin or hardware into fabric',()=>{
 const p=new Float32Array(90),uv=127*512+197;
 for(let i=0;i<p.length;i+=10)p[i+9]=i<30?22:i<60?64+uv+262144:64+uv+2*262144;
 const result=finishGarmentMesh(p,['cloth','cloth','cloth'],{cloth:'technique'});
 assert.equal(result[9],22);assert.equal(result[39],64+uv+3*262144);
 assert.equal(result[69],p[69]);
 assert.equal((result[39]-64)%262144,(p[39]-64)%262144);
});

test('Zara keeps tailoring and has a separate canonical beauty skill without a fictitious completed lesson',async()=>{
 const {createResidentSkills}=await import('../public/resident-skills.js');
 const {getCognitiveProfile}=await import('../lore.mjs');
 const skills=createResidentSkills({residents:[{id:'zara'},{id:'ada'}]});
 assert.equal(skills.level('zara','textile'),2);
 const beauty=skills.report('zara').find(x=>x.id==='grooming');
 assert.equal(beauty.level,2);assert.equal(beauty.xp,120);assert.deepEqual(beauty.evidence,[]);
 assert.equal(skills.report('ada').some(x=>x.id==='grooming'),false);
 assert.match(getCognitiveProfile('zara').competence.expertise,/coiffure, barbes et maquillage/);
});


test('satin is a separate textile and hair color changes only the selected hair chunk',async()=>{
 const {tintWorkshopHair}=await import('../public/garment-workshop.js');
 const {surfaceMaterialModulation}=await import('../public/surface-materials.js');
 assert.notEqual(surfaceMaterialModulation(31,.17,.22,1),1);
 assert.equal(surfaceMaterialModulation(31,.17,.22,.03),1);
 const p=new Float32Array(90),uv=127*512+197;
 for(let i=0;i<p.length;i+=10)p.set([1,2,3,0,1,0,.3,.2,.11,i<60?22:64+uv],i);
 const colors=tintWorkshopHair(p,[null,'hair','top'],'argent');
 for(let i=0;i<p.length;i++)if(i<30||i>=60||![6,7,8].includes(i%10))assert.equal(colors[i],p[i]);
 assert.notEqual(colors[36],p[36]);
 const satin=finishGarmentMesh(colors,[null,'hair','top'],{top:'satin'});
 assert.equal(satin[29],22);assert.equal(satin[59],22);
 assert.equal(satin[89],64+uv+8*262144);
});
