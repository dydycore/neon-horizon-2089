import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {characters} from '../characters.mjs';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
import {residentMesh} from '../public/visuals.js';
import {surfaceMaterialModulation,GARMENT_MATERIALS,SURFACE_MATERIAL_GLSL} from '../public/surface-materials.js';

const ids=new Set(Object.values(GARMENT_MATERIALS));
const kind=code=>code>=64?23+Math.floor((code-64)/262144):code;
const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
test('all authored costumes apply garment-local texture coordinates consistently across poses and distances',async()=>{
 const observed=new Set();
 for(const [i,n] of characters.entries()){
  await residentCostume(n.id)?.ready();
  for(const distance of [2,25]){
   const person={...n,...residentCostumeRender(n.id,{distance,detail:distance<10?2:0}),profile:{index:i},plan:{kind:'leisure'}};
   const rest=residentMesh(person,3,2).body,step=residentMesh({...person,walking:true,gaitPhase:.7,gaitStride:.8},3,2).body;
   assert.equal(rest.length,step.length,n.id);
   let clothing=0,heads=0;
   for(let j=9;j<rest.length;j+=30){
    const m=kind(rest[j]);
    assert.ok(m===22||m>=32&&m<=36||ids.has(m)||m>=27&&m<=30||m===41&&n.id==='nils',n.id);
    assert.equal(m,kind(rest[j+10]));assert.equal(m,kind(rest[j+20]));
    for(const offset of [0,10,20])assert.equal(rest[j+offset],step[j+offset],n.id+' grain is fixed to the mesh');
    if(ids.has(m)){clothing++;observed.add(m);}else heads++;
   }
   assert.ok(clothing>75&&heads>20,n.id);
  }
 }
 assert.deepEqual([...observed].sort(),[23,24,25,26]);
 assert.doesNotMatch(source,/floor\(u\*64\+v\*11\)|float fingers=sin/);
 assert.match(source,/face.garment\?23\+Math.floor/);
 assert.match(source,/surfaceMaterialModulation\(floor\(vM\+\.5\),vGarment,dis\)/);
});
test('generated cotton, velvet, metal, technical cloth and satin finishes are distinct, continuous and GPU/CPU aligned',()=>{
 const scalar=SURFACE_MATERIAL_GLSL.split('float arrivalCeramicPool(')[0]
 .replace(/float (\w+)\(([^)]*)\)/g,(_,name,args)=>`function ${name}(${args.replace(/float /g,'')})`)
 .replace(/\bfloat /g,'let ');
 const gpu=new Function('clamp','floor','abs','min','max','mod',`${scalar};return surfaceMaterialGain;`)(
  (n,lo,hi)=>Math.max(lo,Math.min(hi,n)),Math.floor,Math.abs,Math.min,Math.max,(a,b)=>a-b*Math.floor(a/b));
 for(const u of [-.10,-.07,-.04,0,.04,.07,.10])for(const v of [.09,.245,.259,.271,.308]){
  const a=surfaceMaterialModulation(41,u,v,1);
  assert.ok(a>=0&&a<=1);
  assert.ok(Math.abs(a-gpu(41,u,v,1))<1e-12);
 }
 const forms=[];
 for(const m of ids){
  const samples=[];
  for(let i=0;i<250;i++){
   const u=-.6+i*.00451,v=.17+i*.0039,q=.9;
   const a=surfaceMaterialModulation(m,u,v,q);
   assert.ok(a>=.81&&a<=1.19);assert.ok(Math.abs(a-gpu(m,u,v,q))<1e-12);
   assert.ok(Math.abs(a-surfaceMaterialModulation(m,u+1e-7,v,q))<1e-5);
   assert.equal(surfaceMaterialModulation(m,u,v,.1),1);
   samples.push(a);
  }
  const grain=Math.max(...samples)-Math.min(...samples);
  if(m===31)assert.ok(grain>.02&&grain<.04,'satin uses mainly directional light, not a heavy grain');
  else assert.ok(grain>.07);
  forms.push(JSON.stringify(samples));
 }
 assert.equal(new Set(forms).size,ids.size);
});

test('lips remain distinct on faces and vanish outside their own mouth shape',async()=>{
 const byId=[];
 for(const id of ['aisha','anouk','lila','romy','zara','yuna','orion']){
  const c=characters.find(x=>x.id===id),rig=await residentCostume(id).ready();
  const mesh=residentMesh({...c,profile:{index:characters.indexOf(c)},costumeRig:rig,plan:{kind:'leisure'}},1,2);
  const counts=new Map();
  for(let k=9;k<mesh.body.length;k+=30){const m=kind(mesh.body[k]);if(m>=27&&m<=30)counts.set(m,(counts.get(m)||0)+1);}
  assert.equal(counts.size,1,id);assert.ok([...counts.values()][0]>4,id);
  byId.push([...counts.keys()][0]);
 }
 assert.equal(new Set(byId).size,4);
 for(const m of byId){
  assert.ok(surfaceMaterialModulation(m,0,0,1)<.84);
  assert.equal(surfaceMaterialModulation(m,.1,0,1),1);
  assert.equal(surfaceMaterialModulation(m,0,0,.17),1);
 }
});

test('Hana’s native head is not repainted by the previous visor template',async()=>{
 const c=characters.find(x=>x.id==='hana');
 await residentCostume(c.id).ready();
 const person={...c,...residentCostumeRender(c.id),profile:{index:characters.indexOf(c)},plan:{kind:'leisure'}};
 const {nativeHeadStart}=person.costumeRig;
 const still=residentMesh(person,3,2).body,far=residentMesh(person,3,0).body;
 assert.deepEqual(still,far);assert.ok(nativeHeadStart>0);
 const points=still.slice(nativeHeadStart*30);
 let warm=0;
 for(let j=0;j<points.length;j+=10){
  assert.equal(kind(points[j+9]),22);
  if(points[j+6]>points[j+7]*1.15&&points[j+6]>.22)warm++;
 }
 assert.ok(warm>50);
});
