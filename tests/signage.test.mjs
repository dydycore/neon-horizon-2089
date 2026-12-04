import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildInteriorCatalog,ensureSafeEntrances} from '../interiors.mjs';
import {PLACES} from '../simulation.mjs';
import {STREET_SPACES} from '../public/street-spaces.js';
import {RELATIONSHIP_VENUES} from '../relationships.mjs';

const source=fs.readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const pure=source.slice(source.indexOf('function createStreetSigns('),source.indexOf('const streetSigns=createStreetSigns('));
const api=new Function(pure+';return {createStreetSigns,visibleStreetNames,streetSignOccluded,wrapStreetName,streetRectsOverlap,layoutStreetSigns};')();
const geometry=source.slice(source.indexOf('let seed=7814'),source.indexOf('const vertexSrc'));
const buildings=new Function(geometry+';return [...colliders,{x:0,z:-115,w:16,d:13,h:64}];')();
const places={...PLACES,...Object.fromEntries(RELATIONSHIP_VENUES.map(v=>[v.id,{name:v.label,...v.position}]))};
const catalog=ensureSafeEntrances(buildInteriorCatalog(buildings,[],places));
const signs=api.createStreetSigns(catalog,PLACES,RELATIONSHIP_VENUES);
const granted=new Set(RELATIONSHIP_VENUES.map(v=>v.id));
const measure=text=>text.length*7;
const matrixSource=source.slice(source.indexOf('function multiply('),source.indexOf('let player='));
const projectSource=source.slice(source.indexOf('function project('),source.indexOf('function clipNear('));
const projection=new Function(matrixSource+projectSource+';return {matrix,project};')();

test('43 entrance signs use exact catalog names and cover every public activity',()=>{
 assert.equal(signs.length,43);
 assert.equal(new Set(signs.map(s=>s.id)).size,43);
 const names=signs.flatMap(s=>api.visibleStreetNames(s,new Set()));
 for(const [id,place] of Object.entries(PLACES))assert.equal(names.find(v=>v.id===id)?.name,id==='place'?'Maison des possibles':place.name);
 for(const sign of signs){const building=catalog.buildings.find(b=>b.id===sign.id);assert.equal(sign.label,building.label);assert.ok([sign.x,sign.y,sign.z,sign.nx,sign.nz].every(Number.isFinite));assert.ok(Math.hypot(sign.x-building.door.x,sign.z-building.door.z)<.13);}
});

test('private venue names require an active invitation and disappear after withdrawal',()=>{
 for(const v of RELATIONSHIP_VENUES){const s=signs.find(s=>s.names.some(n=>n.id===v.id));assert.ok(s);assert.ok(!api.visibleStreetNames(s,new Set()).some(n=>n.id===v.id));assert.equal(api.visibleStreetNames(s,new Set([v.id])).find(n=>n.id===v.id).name,v.label);assert.ok(!api.visibleStreetNames(s,new Set()).some(n=>n.id===v.id));}
});

test('sign construction never reads apartment owners or resident biographies',()=>{
 const b={...catalog.buildings[0]};Object.defineProperty(b,'apartmentIds',{get(){throw new Error('Private apartment data accessed');}});Object.defineProperty(b,'residents',{get(){throw new Error('Resident identities accessed');}});
 const result=api.createStreetSigns({buildings:[b]},PLACES,RELATIONSHIP_VENUES);
 assert.equal(result[0].label,b.label);assert.ok(!Object.hasOwn(result[0],'apartmentIds'));assert.ok(!/\.(role|profile|plan|homeBuilding)\b/.test(pure));
 assert.ok(source.includes("el.textContent=n.name;$('#npcLabels').append(el)"));
});

test('every actual entrance remains visible from its safe approach, not its back',()=>{
 for(const s of signs){const eye=[s.x+s.nx*1.8,1.68,s.z+s.nz*1.8];assert.equal(api.streetSignOccluded(s,eye,catalog.buildings),false,s.id);assert.equal(api.streetSignOccluded(s,[s.x-s.nx*1.8,1.68,s.z-s.nz*1.8],catalog.buildings),true,s.id);}
});

test('segment occlusion blocks nearer walls and handles parallel axes and height',()=>{
 const sign={x:0,y:3.8,z:-10,nx:0,nz:1},eye=[0,1.68,0];
 assert.equal(api.streetSignOccluded(sign,eye,[]),false);
 assert.equal(api.streetSignOccluded(sign,eye,[{x:0,z:-5,w:4,d:2,h:8}]),true);
 assert.equal(api.streetSignOccluded(sign,eye,[{x:5,z:-5,w:2,d:2,h:8}]),false);
 assert.equal(api.streetSignOccluded(sign,eye,[{x:0,z:-5,w:4,d:2,h:1}]),false);
 assert.equal(api.streetSignOccluded(sign,eye,[{x:0,z:-15,w:4,d:2,h:8}]),false);
});

test('word wrapping preserves complete place names without ellipsis',()=>{
 const name='École des savoirs partagés · sur invitation';const lines=api.wrapStreetName(name,115,measure);
 assert.equal(lines.join(' '),name);assert.ok(lines.length>1);assert.ok(lines.every(s=>measure(s)<=115));
});

const candidate=(id,x,y,distance=10)=>({id,label:'Résidence 01',sx:x,sy:y,distance,names:[{id:'cafe',name:'Café des aurores',private:false}]});
test('panels avoid each other and HUD, and respect screen boundaries',()=>{
 const blocked=[{x:0,y:100,w:310,h:250}],candidates=[candidate('a',150,380),candidate('b',450,380),candidate('c',760,380),candidate('d',1000,550),candidate('e',400,620)];
 const panels=api.layoutStreetSigns(candidates,1280,800,measure,blocked);assert.ok(panels.length>0);assert.ok(panels.length<=4);
 for(let i=0;i<panels.length;i++){const p=panels[i];assert.ok(p.x>=12&&p.x+p.w<=1268&&p.y>=82&&p.y+p.h<=715);assert.ok(!blocked.some(b=>api.streetRectsOverlap(p,b)));for(let j=0;j<i;j++)assert.ok(!api.streetRectsOverlap(p,panels[j]));}
 assert.ok(api.layoutStreetSigns(candidates,390,844,measure).length<=2);
});

test('projection and readable layouts work on actual avenue positions and mobile',()=>{
 for(const [width,height] of [[1280,800],[390,844]]){
  const eye=[0,1.68,27],vp=projection.matrix(eye,-.1,.065,width/height),candidates=[];
  for(const s of signs){const distance=Math.hypot(s.x-eye[0],s.z-eye[2]),p=projection.project(vp,s.x,s.y,s.z);if(distance<=30&&p.w>.2&&Math.abs(p.x)<=1.02&&Math.abs(p.y)<=1&&!api.streetSignOccluded(s,eye,catalog.buildings))candidates.push({...s,distance,names:api.visibleStreetNames(s,new Set()),sx:(p.x*.5+.5)*width,sy:(.5-p.y*.5)*height});}
  const panels=api.layoutStreetSigns(candidates,width,height,measure);
  assert.ok(panels.length>0,`${width}px starting avenue has a readable sign`);
  assert.ok(panels.every(p=>p.lines.length&&p.lines.every(s=>typeof s==='string')));
 }
});

test('sign render is bounded, independent of effects, and inactive in interiors/dialogue',()=>{
 const draw=source.slice(source.indexOf('function drawStreetSigns('),source.indexOf('// The map also offers'));
 assert.ok(draw.includes('distance>30'));assert.ok(draw.includes('!enabled||explore.indoors'));assert.ok(!draw.includes('graphics.effects'));
 assert.ok(source.includes('drawStreetSigns(vp,eye,t,started&&!chatNpc&&!modal)'));
 assert.ok(draw.includes('t-lastSignObstacles>.3'));
 assert.ok(!/\b(saveStorage|localStorage|sessionStorage|saveLife|fetch)\b/.test(pure+draw));
 assert.ok(source.includes('function drawMap(){updateNearbyPlaces();'));
});

test('canvas signs paint with effects absent and avoid representative desktop/mobile HUD',()=>{
 const block=source.slice(source.indexOf('// Public wayfinding'),source.indexOf('// The map also offers'));
 for(const [width,height] of [[1280,800],[390,844]]){
  const text=[],fx={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillRect(){},strokeRect(){},measureText:s=>({width:measure(s)}),fillText:s=>text.push(s)};
  const mobile=width<760,rects=[{left:0,top:0,width,height:82},mobile?{left:20,top:96,width:200,height:230}:{left:42,top:123,width:290,height:260},mobile?{left:270,top:90,width:100,height:120}:{left:998,top:130,width:240,height:160},{left:20,top:height-90,width:110,height:80}];
  const document={querySelectorAll:()=>rects.map(r=>({getBoundingClientRect:()=>r}))},explore={catalog,indoors:false};
  const render=new Function('explore','PLACES','RELATIONSHIP_VENUES','fx','relationships','innerWidth','innerHeight','document','project','ambientLines','renderNpcs','residentLabelHeights','streetSpaces',block+';return drawStreetSigns;')(explore,PLACES,RELATIONSHIP_VENUES,fx,{npcs:{}},width,height,document,projection.project,[],[],new Map(),{spaces:[]});
  const eye=[0,1.68,27],vp=projection.matrix(eye,-.1,.065,width/height);
  render(vp,eye,1,true);assert.ok(text.length>0,`${width}px HUD leaves a readable sign`);
  assert.ok(!text.some(s=>RELATIONSHIP_VENUES.some(v=>s.includes(v.label))));
  text.length=0;render(vp,eye,2,false);assert.equal(text.length,0);
  explore.indoors=true;render(vp,eye,3,true);assert.equal(text.length,0);
 }
});


test('two garden signs preserve all building signs and face their real avenue entrances',()=>{
 const all=api.createStreetSigns(catalog,PLACES,RELATIONSHIP_VENUES,STREET_SPACES);assert.equal(all.length,45);assert.deepEqual(all.slice(0,43),signs);
 for(const space of STREET_SPACES){const sign=all.find(s=>s.id===space.id);assert.equal(sign.names[0].name,space.title);assert.equal(sign.names[0].floor,null);assert.equal(sign.names[0].private,false);assert.equal(sign.x,space.entrance.x);assert.equal(api.streetSignOccluded(sign,[space.avenue.x,1.68,space.avenue.z],catalog.buildings),false);}
});

test('projected cinema strips stay clipped if a plane crosses the camera',()=>{
 const helper=source.slice(source.indexOf('function projectedFacadeStrips('),source.indexOf('// A single light outline'));
 const clip=source.slice(source.indexOf('function clipNear('),source.indexOf('// The fallback uses a real'));
 const strips=new Function('project',clip+'\n'+helper+'\nreturn projectedFacadeStrips;')(projection.project);
 const sign={x:2,y:3.6,z:-.4,tx:0,tz:1,width:4.2,height:.74},eye=[1.8,1.68,0],vp=projection.matrix(eye,1.15,.11,1.5);
 const triangles=strips(sign,vp,600,128,14);
 assert.ok(triangles.length>2);assert.ok(triangles.flat().some(p=>Math.abs(p.w-.15)<1e-6));
 for(const points of triangles)for(const p of points){
  assert.ok([p.x,p.y,p.u,p.v].every(Number.isFinite));assert.ok(p.w>=.15-1e-6);
  assert.ok(p.u>=-1e-7&&p.u<=600+1e-7&&p.v>=-1e-7&&p.v<=128+1e-7);
 }
 const physical=(u,v)=>projection.project(vp,sign.x,sign.y+(.5-v/128)*sign.height,sign.z+(u/600-.5)*sign.width);
 for(const points of triangles)for(const p of points){const q=physical(p.u,p.v);assert.ok(Math.abs(q.x-p.x)<1e-5&&Math.abs(q.y-p.y)<1e-5);}
});
