import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {parseCafeAuroresScene,decodeCafeAsset,createCafeAuroresRenderer} from '../public/cafe-aurores-renderer.js';
import {createCafeEntranceState,stepCafeEntrance,cafeEntranceCanCross,cafeWcDoorColliders} from '../public/cafe-aurores-details.js';

const html=readFileSync(new URL('../public/visite-cafe.html',import.meta.url),'utf8');
const scene=parseCafeAuroresScene(html);
const room={authoredScene:'cafe-aurores',authoredRoom:scene.room,depth:scene.room.depth};
const response=text=>({ok:true,text:async()=>text});
const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};};

// A stateful WebGL double: resource bindings, blend factors and depth writes are
// observable independently of the renderer's implementation. It does not claim
// to validate GLSL compilation or image appearance; those require real WebGL.
function mockGL({failLink=false}={}){
 let serial=0;
 const gl={calls:[],draws:[],attributePointers:new Map(),failDraw:false};
 const constants=['CURRENT_PROGRAM','ARRAY_BUFFER_BINDING','ACTIVE_TEXTURE','BLEND','CULL_FACE','DEPTH_TEST',
  'DEPTH_WRITEMASK','BLEND_SRC_RGB','BLEND_DST_RGB','BLEND_SRC_ALPHA','BLEND_DST_ALPHA','TEXTURE_BINDING_2D',
  'ARRAY_BUFFER','TEXTURE_2D','VERTEX_SHADER','FRAGMENT_SHADER','COMPILE_STATUS','LINK_STATUS','FLOAT',
  'RGBA','UNSIGNED_BYTE','TEXTURE_WRAP_S','TEXTURE_WRAP_T','REPEAT','CLAMP_TO_EDGE','TEXTURE_MAG_FILTER',
  'TEXTURE_MIN_FILTER','LINEAR','LINEAR_MIPMAP_LINEAR','STATIC_DRAW','DYNAMIC_DRAW','TRIANGLES',
  'SRC_ALPHA','ONE_MINUS_SRC_ALPHA'];
 for(const name of constants)gl[name]=name;
 gl.TEXTURE0=1000;
 const state={program:{city:'program'},buffer:{city:'buffer'},active:gl.TEXTURE0+7,
  textures:Array.from({length:8},(_,i)=>({cityTexture:i})),
  enabled:new Set([gl.BLEND,gl.CULL_FACE]),mask:false,
  srcRGB:'city-src-rgb',dstRGB:'city-dst-rgb',srcAlpha:'city-src-alpha',dstAlpha:'city-dst-alpha'};
 const record=(name,...args)=>{gl.calls.push({name,args});};
 const resource=kind=>{record('create'+kind);return {kind,id:++serial};};
 gl.snapshot=()=>({program:state.program,buffer:state.buffer,active:state.active,
  textures:[...state.textures],blend:state.enabled.has(gl.BLEND),cull:state.enabled.has(gl.CULL_FACE),
  depth:state.enabled.has(gl.DEPTH_TEST),mask:state.mask,
  srcRGB:state.srcRGB,dstRGB:state.dstRGB,srcAlpha:state.srcAlpha,dstAlpha:state.dstAlpha});
 gl.getParameter=key=>{
  record('getParameter',key);
  return ({[gl.CURRENT_PROGRAM]:state.program,[gl.ARRAY_BUFFER_BINDING]:state.buffer,
   [gl.ACTIVE_TEXTURE]:state.active,[gl.TEXTURE_BINDING_2D]:state.textures[state.active-gl.TEXTURE0],
   [gl.DEPTH_WRITEMASK]:state.mask,[gl.BLEND_SRC_RGB]:state.srcRGB,[gl.BLEND_DST_RGB]:state.dstRGB,
   [gl.BLEND_SRC_ALPHA]:state.srcAlpha,[gl.BLEND_DST_ALPHA]:state.dstAlpha})[key];
 };
 gl.isEnabled=flag=>{record('isEnabled',flag);return state.enabled.has(flag);};
 gl.enable=flag=>{record('enable',flag);state.enabled.add(flag);};
 gl.disable=flag=>{record('disable',flag);state.enabled.delete(flag);};
 gl.activeTexture=unit=>{record('activeTexture',unit);state.active=unit;};
 gl.bindTexture=(target,texture)=>{record('bindTexture',target,texture);state.textures[state.active-gl.TEXTURE0]=texture;};
 gl.bindBuffer=(target,buffer)=>{record('bindBuffer',target,buffer);state.buffer=buffer;};
 gl.useProgram=program=>{record('useProgram',program);state.program=program;};
 gl.depthMask=mask=>{record('depthMask',mask);state.mask=mask;};
 gl.blendFuncSeparate=(srcRGB,dstRGB,srcAlpha,dstAlpha)=>{
  record('blendFuncSeparate',srcRGB,dstRGB,srcAlpha,dstAlpha);
  Object.assign(state,{srcRGB,dstRGB,srcAlpha,dstAlpha});
 };
 gl.blendFunc=(src,dst)=>gl.blendFuncSeparate(src,dst,src,dst);
 gl.createProgram=()=>resource('Program');gl.createShader=()=>resource('Shader');
 gl.createBuffer=()=>resource('Buffer');gl.createTexture=()=>resource('Texture');
 for(const name of ['shaderSource','compileShader','attachShader','linkProgram','deleteShader','deleteTexture',
  'deleteProgram','deleteBuffer','texParameteri','generateMipmap','enableVertexAttribArray','disableVertexAttribArray'])
  gl[name]=(...args)=>record(name,...args);
 for(const name of ['texImage2D','texSubImage2D','bufferData'])gl[name]=(...args)=>{
  record(name,...args.map(a=>ArrayBuffer.isView(a)?{byteLength:a.byteLength}:a));
 };
 gl.getShaderParameter=()=>true;gl.getShaderInfoLog=()=>'';
 gl.getProgramParameter=()=>!failLink;gl.getProgramInfoLog=()=>'Simulated link failure';
 gl.getUniformLocation=(program,name)=>({program,name});
 for(const name of ['uniform1i','uniform1f','uniform2fv','uniform3fv','uniform4fv','uniformMatrix4fv'])
  gl[name]=(...args)=>record(name,...args);
 gl.getAttribLocation=(program,name)=>['aPos','aNormal','aColor','aMat'].indexOf(name);
 gl.vertexAttribPointer=(location,size,type,normalized,stride,offset)=>{
  record('vertexAttribPointer',location,size,type,normalized,stride,offset);
  gl.attributePointers.set(location,{buffer:state.buffer,size,type,normalized,stride,offset});
 };
 gl.drawArrays=(mode,first,count)=>{
  record('drawArrays',mode,first,count);
  if(gl.failDraw)throw new Error('Simulated draw failure');
  gl.draws.push({mode,first,count,state:gl.snapshot()});
 };
 return gl;
}

test('the real embedded scene preserves its mesh, room dimensions and seating metadata',async()=>{
 assert.equal(scene.room.width,12);assert.equal(scene.room.depth,14);
 assert.equal(scene.room.colliders.length,29);assert.equal(scene.room.benches.length,10);
 assert.deepEqual(scene.room.spawn,{x:0,z:4,yaw:0});
 const bytes=await decodeCafeAsset(scene.geometry);
 assert.equal(bytes.byteLength,16_507_440);
 assert.equal(bytes.byteLength/120,137_562);
 assert.equal(bytes.byteLength/120,scene.stats.triangles);
 assert.ok(new Float32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4).every(Number.isFinite));
 assert.throws(()=>parseCafeAuroresScene('<html>No embedded scene</html>'),/introuvable/);
});

test('entrance sweeps block a closed leaf and frame while holding an occupied threshold open',()=>{
 const from={x:0,z:6.35},to={x:0,z:7.3};
 assert.equal(cafeEntranceCanCross(from,to,14,0),false);
 assert.equal(cafeEntranceCanCross(from,to,14,1),true);
 assert.equal(cafeEntranceCanCross({x:1.6,z:6.35},{x:1.6,z:7.3},14,1),false);
 assert.equal(cafeEntranceCanCross({x:NaN,z:6.35},to,14,1),false);
 let entry=createCafeEntranceState(0);
 for(let i=0;i<8;i++)entry=stepCafeEntrance(entry,{x:0,z:6.5,depth:14,dt:.1});
 assert.equal(entry.phase,1);
 for(let i=0;i<40;i++)entry=stepCafeEntrance(entry,{x:0,z:6.845,depth:14,dt:.1});
 assert.equal(entry.phase,1,'a visitor standing in the threshold must not be closed on');
 for(let i=0;i<40;i++)entry=stepCafeEntrance(entry,{x:4,z:0,depth:14,dt:.1});
 assert.equal(entry.phase,0);
});

test('the WC door only responds nearby and keeps collision geometry synchronized with its phase',()=>{
 const renderer=createCafeAuroresRenderer();
 const player={x:5.18,z:-2.85};
 assert.equal(renderer.toggleDoor(room,{x:0,z:4}).ok,false);
 assert.equal(renderer.toggleDoor({authoredScene:'other'},player).ok,false);
 assert.equal(renderer.toggleDoor(room,{x:5.18,z:-3.49}).ok,false,'a body in the sweep must prevent rotation');
 const closed=renderer.colliders(room);
 assert.equal(closed.length,6);
 assert.equal(renderer.toggleDoor(room,player).ok,false,'unknown occupancy cannot open from outside');
 renderer.observeBathroom(room,player,[]);
 assert.equal(renderer.toggleDoor(room,player).ok,true);
 for(let i=0;i<5;i++)renderer.step({room,player,actors:[],dt:.1});
 assert.equal(renderer.state().wc,1);
 assert.deepEqual(renderer.colliders(room),cafeWcDoorColliders(scene.room.wc,1));
 assert.notDeepEqual(renderer.colliders(room),closed);
 assert.deepEqual(renderer.colliders({authoredScene:'other'}),[]);
});

test('decoding cannot mutate GL; initialization, opaque and glass passes restore city state',async()=>{
 const gl=mockGL(),initial=gl.snapshot(),gate=deferred(),started=deferred();
 const NativeDecompressionStream=globalThis.DecompressionStream;
 // Hold decoded chunks, proving that there is a real asynchronous boundary
 // after response parsing and before every GL allocation and state mutation.
 globalThis.DecompressionStream=class {
  constructor(format){
   const native=new NativeDecompressionStream(format);
   const wait=new TransformStream({async transform(chunk,controller){await gate.promise;controller.enqueue(chunk);}});
   started.resolve();
   return {writable:native.writable,readable:native.readable.pipeThrough(wait)};
  }
 };
 const renderer=createCafeAuroresRenderer({gl,fetchAsset:async()=>response(html)});
 try{
  const pending=renderer.load();
  await started.promise;
  assert.equal(gl.calls.length,0,'pending asset decoding must not even begin GL initialization');
  assert.equal(renderer.ready,false);
  gate.resolve();assert.equal(await pending,true);
 }finally{gate.resolve();globalThis.DecompressionStream=NativeDecompressionStream;}
 assert.deepEqual(gl.snapshot(),initial,'initializing separate resources must preserve city bindings');
 assert.equal(renderer.triangles,126_749,'the standalone street mesh is excluded');
 renderer.step({room,player:{x:0,z:4},dt:1/60});
 const settings={vp:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),
  eye:[0,1.68,4],daylight:.7,roomLight:.2,godLight:.9,minute:780};
 assert.equal(renderer.drawOpaque(settings),true);
 assert.deepEqual(gl.snapshot(),initial,'opaque pass must leave city bindings and depth/blend state usable');
 assert.equal(gl.draws.slice(0,2).reduce((count,row)=>count+row.count,0),renderer.triangles*3,
  "the fixed room and the separately rendered privacy shell preserve all authored interior triangles");
 for(const draw of gl.draws){
  assert.equal(draw.state.blend,false);assert.equal(draw.state.mask,true);
  assert.equal(draw.state.depth,true);assert.notEqual(draw.state.program,initial.program);
 }
 const beforeGlass=gl.draws.length;
 assert.equal(renderer.drawGlass(settings),true);
 assert.equal(gl.draws.length,beforeGlass+1);
 const glass=gl.draws.at(-1);
 assert.equal(glass.state.blend,true);assert.equal(glass.state.mask,false);
 assert.equal(glass.state.srcRGB,gl.SRC_ALPHA);assert.equal(glass.state.dstRGB,gl.ONE_MINUS_SRC_ALPHA);
 assert.deepEqual(gl.snapshot(),initial,'glass pass must restore city blend factors, textures and depth mask');
 // vertexAttribPointer state is intentionally not equated with ARRAY_BUFFER:
 // the main renderer must rebind its vertex layout before its next own draw.
 gl.failDraw=true;
 assert.throws(()=>renderer.drawOpaque(settings),/Simulated draw failure/);
 assert.deepEqual(gl.snapshot(),initial,'the state transaction must also unwind a failing draw');
});

test('failed shader linkage restores city GL state and reports an unavailable cafe renderer',async()=>{
 const tiny={geometry:gzipSync(new Uint8Array(120)).toString('base64'),
  vertexSrc:'void main(){}',fragSrc:'void main(){}',room:{width:12,depth:14},textures:[],uniforms:{}};
 const asset='<script id="scene" type="application/json">'+JSON.stringify(tiny)+'</script>';
 const gl=mockGL({failLink:true}),before=gl.snapshot(),errors=[];
 const renderer=createCafeAuroresRenderer({gl,fetchAsset:async()=>response(asset),onError:error=>errors.push(error)});
 assert.equal(await renderer.load(),false);assert.equal(renderer.ready,false);assert.equal(renderer.status,'error');
 assert.equal(errors.length,1);assert.match(errors[0],/link failure/);
 assert.deepEqual(gl.snapshot(),before);
});
