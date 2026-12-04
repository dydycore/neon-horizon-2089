import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {characters} from '../characters.mjs';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
import {residentMesh} from '../public/visuals.js';
import {surfaceMaterialModulation,arrivalCeramicPool} from '../public/surface-materials.js';

test('all 50 named entries use a real resident costume; the practice wardrobe is not a source',async()=>{
 assert.equal(characters.length,50);
 for(const n of characters){
  const design=residentCostume(n.id);
  if(n.id==='kael'){assert.equal(residentCostumeRender(n.id).fullBergs,true);continue;}
  assert.ok(await design?.ready(),n.id);
  assert.equal(residentCostumeRender(n.id).pending,false);
 }
});
test('Firmament opens its read-only named catalogue, rasterizes existing outfits and supports details',async t=>{
 const req=createRequire(import.meta.url);let createCanvas;
 try{({createCanvas}=req('@napi-rs/canvas'));}catch{
  try{({createCanvas}=req(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES||'/nonexistent','@napi-rs/canvas')));}
  catch{return t.skip('native canvas unavailable');}
 }
 const src=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
 assert.match(src,/card\(services,'residents',[^,]+,'Tenues des habitants'.*openCityPhone\('wardrobe-residents'\)/);
 assert.match(src,/if\(phoneTab==='wardrobe-residents'\)\{void renderResidentWardrobe\(\);return;\}/);
 const nodes=[],root=[],reads=[];
 let pixels=null,ready=null;
 const node=(tag,title)=>{const n={tag,title,children:[],isConnected:true,append(...a){this.children.push(...a);},replaceChildren(...a){this.children=a;},setAttribute(){}};nodes.push(n);return n;};
 const ctx={npcs:structuredClone(characters),phoneFocus:'ines',phoneTab:'wardrobe-residents',residentCostumeRender,residentMesh,surfaceMaterialModulation,arrivalCeramicPool,
  residentCostume(id){const d=residentCostume(id);reads.push(id);return d&&{...d,ready(){return ready=d.ready();}};},
  styling:{forActor:()=>null},nutrition:null,textEl:node,actionButton:(name,onclick)=>Object.assign(node('button',name),{onclick}),
  document:{createElement:tag=>tag!=='canvas'?node(tag):Object.assign(node(tag),{getContext(){
    const c=createCanvas(this.width,this.height).getContext('2d');return {createImageData:(...a)=>c.createImageData(...a),
      clearRect(){pixels=null;},putImageData(img){pixels=Buffer.from(img.data);}};
   }})},phoneContent:{append(...a){root.push(...a);}},openCityPhone(){}};
 const before=structuredClone(ctx.npcs);
 const code=cut('function multiply(','let player=')+cut('function project(','function drawAtmosphere(')+cut('function renderResidentWardrobe(','// Isolated fitting on the original geometry.');
 const open=new Function(...Object.keys(ctx),code+';return renderResidentWardrobe;')(...Object.values(ctx));
 await open();
 assert.deepEqual(reads,['ines'],'nothing else preloads');
 assert.match(root.at(-1).textContent,/Inès.*Topa07.*Consultation/);
 const initial=pixels;assert.ok(initial&&new Set(initial).size>35);
 nodes.find(n=>n.title==='Voir les détails du tissu').onclick();assert.notDeepEqual(pixels,initial);
 const choice=nodes.find(n=>n.tag==='select');assert.equal(choice.children.length,50);
 choice.value='zara';choice.onchange();await ready;await Promise.resolve();
 assert.match(root.at(-1).textContent,/Zara.*Topa09/);
 assert.notDeepEqual(pixels,initial);
 assert.deepEqual(ctx.npcs,before);
});
