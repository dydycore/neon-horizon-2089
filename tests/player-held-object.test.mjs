import test from 'node:test';
import assert from 'node:assert/strict';
import {createSurvival,RECOVERY_POINTS} from '../public/survival.js';
import {createPlayerHeldObject,drawPlayerHeldObject,objectInteraction} from '../public/player-held-object.js';
test('the fixture, automatic street case, furniture and portable item differ',()=>{
 assert.equal(objectInteraction({kind:'toilet'}).mode,'use-on-site');
 assert.equal(objectInteraction({kind:'object',itemId:'repair_lamp'}).mode,'use-on-site');
 assert.equal(objectInteraction({kind:'bench-static'}).mode,'fixed');
 assert.equal(objectInteraction({kind:'decor',itemId:'canette'}).mode,'fixed');
 assert.equal(objectInteraction({itemId:'valise',collectible:true}).mode,'open-on-site');
 assert.equal(objectInteraction({itemId:'canette',owned:true}).mode,'portable');
});
test('a physical street pickup happens once; holding, stowing and losing ownership do not mint inventory',()=>{
 const survival=createSurvival();const cues=[];
 const held=createPlayerHeldObject({count:survival.inventoryCount,onCue:cue=>cues.push(cue)});
 const can=RECOVERY_POINTS.find(p=>p.id==='canette_cafe');
 assert.ok(can&&!can.containerId&&Math.abs(can.x)>9);
 const act=(x,z)=>survival.act({type:'collect',pointId:can.id},{type:'street',authorized:true,x,z});
 assert.equal(act(0,0).ok,false);
 assert.equal(held.hold('canette',{pickedUp:true}),false);
 assert.equal(act(can.x,can.z).ok,true);
 assert.equal(held.hold('canette',{pickedUp:true}),true);
 assert.equal(held.current.shape,'can');
 assert.equal(act(can.x,can.z).ok,false);
 assert.equal(held.hold('canette'),false);
 assert.deepEqual(cues,['object-can']);
 assert.equal(held.stow(),true);
 assert.equal(survival.inventoryCount('canette'),2);
 assert.equal(held.hold('canette'),true);
 for(let i=0;i<2;i++)assert.equal(survival.moveBagItem('canette',-1),true);
 assert.equal(held.current,null);
 assert.equal(held.stow(),false);
});
test('hand-prop meshes stay in front as camera turns and are specific to the item',()=>{
 const draw=(shape,yaw,pitch)=>{const calls=[];drawPlayerHeldObject({shape},{player:{yaw,pitch},eye:[4,1.68,9]},{box:(...a)=>calls.push(a),cylinder:(...a)=>calls.push(a)});return calls;};
 const can=draw('can',0,0);assert.equal(can.length,4);assert.ok(can.every(v=>v[0]>4&&v[2]<9));
 assert.ok(draw('bottle',Math.PI/2,.5).every(v=>v[0]>4&&v[2]>9));
 assert.notDeepEqual(draw('terminal',0,0),can);
});

test('a blocked drop or full bag cannot lose, clone or relocate a floor object',()=>{
 const stock={lamp:1};let limit=1;
 const portable=i=>i==='lamp';
 const move=(id,delta)=>{const n=stock[id]+delta;if(n<0||n>limit)return false;stock[id]=n;return true;};
 const make=saved=>createPlayerHeldObject({count:id=>stock[id],portable,move,saved});
 const model=make(),p={scene:'street',x:1,z:1};
 assert.equal(model.hold('lamp'),true);assert.equal(model.drop(p,()=>false).ok,false);
 assert.equal(model.current.id,'lamp');assert.equal(stock.lamp,1);
 const dropped=model.drop(p,()=>true);assert.equal(dropped.ok,true);assert.equal(stock.lamp,0);
 const loaded=make(model.snapshot());assert.deepEqual(loaded.visible('street').map(x=>x.id),[dropped.row.id]);
 assert.equal(loaded.pick(dropped.row.id,{...p,scene:'inside'},()=>true).ok,false);
 limit=0;assert.equal(loaded.pick(dropped.row.id,p,()=>true).ok,false);assert.equal(loaded.visible('street').length,1);
 limit=1;assert.equal(loaded.pick(dropped.row.id,p,()=>true).ok,true);assert.equal(stock.lamp,1);
 assert.equal(loaded.pick(dropped.row.id,p,()=>true).ok,false);assert.equal(stock.lamp,1);
});

test('le vrai bol du jeu a un maillage circulaire avec son propre contenu, et suit la quantité du sac',()=>{
 const bag=createSurvival({version:2,credits:0,inventory:{repas_azur:1}});
 const held=createPlayerHeldObject({count:bag.inventoryCount});
 assert.equal(held.hold('repas_azur'),true);
 assert.equal(held.current.shape,'azure-bowl');
 const tris=[];
 drawPlayerHeldObject(held.current,{player:{yaw:0,pitch:0},eye:[0,1.65,0]},
  {box:()=>{},cylinder:()=>{},tri:(...a)=>tris.push(a)});
 assert.equal(tris.length,516);
 assert.ok(tris.every(t=>t.slice(0,5).flat().every(Number.isFinite)));
 assert.ok(tris.some(t=>t[4][2]>.66));
 assert.ok(tris.every(t=>t[0][2]<0));
 assert.ok(bag.moveBagItem('repas_azur',-1));
 assert.equal(held.current,null);
});
