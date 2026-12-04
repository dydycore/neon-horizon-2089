import {CAFE_SILL,clipCafeMesh} from './cafe-street-link.js';
import {CAFE_MENU_PERIOD,CAFE_MENU_ANCHOR,drawCafeMenuRing,createCafeEntranceState,stepCafeEntrance,
 drawCafeEntranceLeaf,cafeWcDoorColliders,drawCafeWcDoor} from './cafe-aurores-details.js';

// The existing authored asset is data, never another game or an executable iframe.
// Its meshes share the city's coordinates, camera, depth buffer and live residents.
export function parseCafeAuroresScene(html){
 const match=String(html).match(/<script\s+id="scene"\s+type="application\/json">([\s\S]*?)<\/script>/);
 if(!match)throw new Error('Le décor du café est introuvable.');
 const scene=JSON.parse(match[1]);
 if(typeof scene.geometry!=='string'||typeof scene.vertexSrc!=='string'||typeof scene.fragSrc!=='string'||
    scene.room?.width!==12||scene.room?.depth!==14||!Array.isArray(scene.textures))
  throw new Error('Le décor du café est incomplet.');
 return scene;
}

export async function decodeCafeAsset(data){
 const raw=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
 return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}

export function inCafeBathroom(p,r=0){
 return !!p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>=2.70-r&&p.x<=6.03+r&&p.z>=-7.02-r&&p.z<=-3.49+r;
}
export function splitCafeBathroomShell(mesh){
 const rest=[],opaque=[],glass=[];
 for(let i=0;i<mesh.length;i+=30){
  const t=mesh.subarray(i,i+30);
  // The authored charcoal shell has an exact material / tint signature.
  // Its orange fixtures, floor, metal trim and Café façade remain untouched.
  const matches=[0,10,20].every(j=>t[j+9]===59&&t[j]>2.65&&t[j]<6.04&&t[j+2]<-3.38&&t[j+2]>-7.04&&
   Math.abs(t[j+6]-.205)<.001&&Math.abs(t[j+7]-.231)<.001&&Math.abs(t[j+8]-.254)<.001);
  const standing=(t[1]+t[11]+t[21])/3>.16&&Math.abs((t[4]+t[14]+t[24])/3)<.85;
  if(!matches||!standing){rest.push(...t);continue;}
  for(const j of [0,10,20]){
   const [x,y,z,nx,ny,nz]=t.subarray(j,j+6),wave=(1+Math.cos(.68*x+1.31*y+.73*z))/2;
   opaque.push(x,y,z,nx,ny,nz,.38+wave*.09,.43+wave*.10,.56-wave*.07,60.4);
   glass.push(x,y,z,nx,ny,nz,.33+wave*.19,.74-wave*.15,.73+wave*.15,.13);
  }
 }
 return {rest:new Float32Array(rest),opaque:new Float32Array(opaque),glass:new Float32Array(glass)};
}
export function createCafeAuroresRenderer({gl,fetchAsset=()=>fetch('/visite-cafe.html'),onError=()=>{}}={}){
 let scene=null,loading=null,error=null,ready=false,program=null,meshBuffer=null,detailBuffer=null,glassBuffer=null,shellMetal=null,shellGlass=null,shellCount=0;
 let attributes=[],textures=[],uniforms=new Map(),vertices=0,entry=createCafeEntranceState(1),wcPhase=0,wcTarget=0,wcOpaque=true,wcPeople=null;
 let active=false,elapsed=0,menuElapsed=0,lastDetail=-Infinity,lastEye='',solidCount=0,glassCount=0;
 const uniform=name=>{if(!uniforms.has(name))uniforms.set(name,gl.getUniformLocation(program,name));return uniforms.get(name);};
 // Asset decoding is asynchronous. GL initialization and every render pass are
 // synchronous transactions, so city frames cannot inherit half-loaded state.
 function withState(run){
  const prior={program:gl.getParameter(gl.CURRENT_PROGRAM),buffer:gl.getParameter(gl.ARRAY_BUFFER_BINDING),
   active:gl.getParameter(gl.ACTIVE_TEXTURE),blend:gl.isEnabled(gl.BLEND),cull:gl.isEnabled(gl.CULL_FACE),
   depth:gl.isEnabled(gl.DEPTH_TEST),mask:gl.getParameter(gl.DEPTH_WRITEMASK),
   srcRGB:gl.getParameter(gl.BLEND_SRC_RGB),dstRGB:gl.getParameter(gl.BLEND_DST_RGB),
   srcAlpha:gl.getParameter(gl.BLEND_SRC_ALPHA),dstAlpha:gl.getParameter(gl.BLEND_DST_ALPHA),textures:[]};
  for(let unit=0;unit<6;unit++){gl.activeTexture(gl.TEXTURE0+unit);prior.textures.push(gl.getParameter(gl.TEXTURE_BINDING_2D));}
  try{return run();}finally{
   for(let unit=0;unit<6;unit++){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,prior.textures[unit]);}
   gl.activeTexture(prior.active);gl.bindBuffer(gl.ARRAY_BUFFER,prior.buffer);gl.useProgram(prior.program);
   gl.depthMask(prior.mask);gl.blendFuncSeparate(prior.srcRGB,prior.dstRGB,prior.srcAlpha,prior.dstAlpha);
   for(const [flag,enabled] of [[gl.BLEND,prior.blend],[gl.CULL_FACE,prior.cull],[gl.DEPTH_TEST,prior.depth]])
    enabled?gl.enable(flag):gl.disable(flag);
  }
 }
 function compile(type,source){
  const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const reason=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw new Error(reason||'Rendu du café indisponible.');}
  return shader;
 }
 function bind(buffer){
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(const [location,size,offset] of attributes)if(location>=0){gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,size,gl.FLOAT,false,40,offset);}
 }
 function allocateTexture(unit,w,h,bytes,repeat=false,mip=false){
  gl.activeTexture(gl.TEXTURE0+unit);const texture=gl.createTexture();textures[unit]=texture;gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
  if(mip)gl.generateMipmap(gl.TEXTURE_2D);
 }
 function initialize(data,mesh,images){
  withState(()=>{
   scene=data;program=gl.createProgram();
   const shaders=[compile(gl.VERTEX_SHADER,data.vertexSrc),compile(gl.FRAGMENT_SHADER,data.fragSrc)];
   for(const shader of shaders)gl.attachShader(program,shader);gl.linkProgram(program);
   for(const shader of shaders)gl.deleteShader(shader);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program)||'Rendu du café indisponible.');
   gl.useProgram(program);
   // Texture zero is not used by the café's indoor finishes but every sampler
   // must remain complete on WebGL 1 implementations.
   for(let unit=0;unit<6;unit++)allocateTexture(unit,1,1,new Uint8Array([112,128,125,255]));
   data.textures.forEach((t,i)=>{
    gl.deleteTexture(textures[t.unit]);allocateTexture(t.unit,t.w,t.h,t.subs?null:images[i],t.repeat,t.mip);
    if(t.subs)t.subs.forEach((s,j)=>gl.texSubImage2D(gl.TEXTURE_2D,0,s.x,s.y,s.w,s.h,gl.RGBA,gl.UNSIGNED_BYTE,images[i][j]));
   });
   const shell=splitCafeBathroomShell(new Float32Array(mesh.buffer,mesh.byteOffset,mesh.byteLength/4));
   function fixed(data){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return b;}
   meshBuffer=fixed(shell.rest);shellMetal=fixed(shell.opaque);shellGlass=fixed(shell.glass);shellCount=shell.glass.length/10;
   vertices=shell.rest.length/10;detailBuffer=gl.createBuffer();glassBuffer=gl.createBuffer();
   attributes=['aPos','aNormal','aColor','aMat'].map((name,i)=>[gl.getAttribLocation(program,name),i===3?1:3,i*12]);
   for(const [name,value] of Object.entries(data.uniforms)){
    const loc=uniform(name);if(loc===null)continue;
    if(/Atlas|uFacadePaint|uCafeFinish|uPilotUV|uTableWood$|uCafeSeaSand|Sampler/.test(name))gl.uniform1i(loc,value);
    else if(typeof value==='number')gl.uniform1f(loc,value);
    else if(value.length===2)gl.uniform2fv(loc,value);
    else if(value.length===3)gl.uniform3fv(loc,value);
    else if(value.length===4)gl.uniform4fv(loc,value);
   }
   ready=true;
  });
 }
 function load(){
  if(!gl)return Promise.resolve(false);
  if(loading)return loading;
  loading=(async()=>{
   try{
    const response=await fetchAsset();if(!response.ok)throw new Error('Le décor du café n’a pas pu être chargé.');
    const data=parseCafeAuroresScene(await response.text());
    const [mesh,...images]=await Promise.all([decodeCafeAsset(data.geometry),...data.textures.map(t=>t.subs?Promise.all(t.subs.map(s=>decodeCafeAsset(s.data))):decodeCafeAsset(t.data))]);
    if(mesh.byteLength%120)throw new Error('Géométrie du café invalide.');
    // The standalone preview has its own square outside. It must never appear
    // in the city game, whose real avenue is rendered through the storefront.
    const interior=new Float32Array(clipCafeMesh(new Float32Array(mesh.buffer,mesh.byteOffset,mesh.byteLength/4),(_x,z)=>CAFE_SILL-.04-z));
    initialize(data,new Uint8Array(interior.buffer),images);return true;
   }catch(reason){error=String(reason?.message||reason);onError(error);return false;}
  })();
  return loading;
 }
 function observeBathroom(room,player,actors){
  if(room?.authoredScene!=='cafe-aurores')return;
  const valid=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
  const next=Array.isArray(actors)&&actors.every(valid)&&valid(player)?[player,...actors]:null;
  const occupied=!next||next.some(p=>inCafeBathroom(p,.23));
  const inside=next?.some(p=>inCafeBathroom(p)&&p.z<=-3.95);
  if(inside&&!wcPeople?.some(p=>inCafeBathroom(p)&&p.z<=-3.95))wcTarget=0;
  wcPeople=next?.map(({x,z})=>({x,z}))||null;wcOpaque=occupied;
 }
 function step({room,player,actors,dt=0,paused=false,reducedMotion=false}={}){
  const inside=room?.authoredScene==='cafe-aurores';
  if(!inside){if(active){wcPeople=null;wcPhase=wcTarget=0;wcOpaque=true;}active=false;return;}
  if(!active){entry=createCafeEntranceState(1);lastDetail=-Infinity;active=true;void load();}
  const delta=paused?0:Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0));
  if(!paused){elapsed+=delta;if(!reducedMotion)menuElapsed=(menuElapsed+delta)%CAFE_MENU_PERIOD;}
  entry=stepCafeEntrance(entry,{...player,depth:room.depth,dt:delta,reducedMotion});
  observeBathroom(room,player,actors);
  const door=room.authoredRoom?.wc||scene?.room.wc;
  if(door&&wcPhase!==wcTarget){
   const next=reducedMotion?wcTarget:wcTarget?Math.min(1,wcPhase+delta*2.65):Math.max(0,wcPhase-delta*2.65);
   if(!cafeWcDoorColliders(door,next).some(c=>[player,...(wcPeople||[])].some(p=>Math.abs(p.x-c.x)<c.w/2+.255&&Math.abs(p.z-c.z)<c.d/2+.255)))wcPhase=next;
  }
 }
 function toggleDoor(room,player){
  const door=room?.authoredRoom?.wc||scene?.room.wc;
  if(room?.authoredScene!=='cafe-aurores'||!door||Math.hypot(player.x-door.x,player.z-door.z)>2.65)return {ok:false,message:'Approche-toi de la porte des toilettes.'};
  if((!wcPeople||wcPeople.some(p=>inCafeBathroom(p)))&&!inCafeBathroom(player))return {ok:false,message:'Les toilettes sont occupées.'};
  const inSweep=Array.from({length:11},(_,i)=>i/10).some(p=>cafeWcDoorColliders(door,p).some(c=>Math.abs(player.x-c.x)<c.w/2+.255&&Math.abs(player.z-c.z)<c.d/2+.255));
  if(inSweep)return {ok:false,message:'Recule un peu pour laisser coulisser la porte.'};
  wcTarget=1-wcTarget;lastDetail=-Infinity;return {ok:true,message:wcTarget?'La porte des toilettes s’ouvre.':'La porte des toilettes se ferme.'};
 }
 function privateWc(room,player){
  const use=room?.cafeWcSeat?.approach;
  if(!use||!wcPeople||wcPhase>.04||wcTarget!==0||!inCafeBathroom(player)
     ||Math.hypot(player.x-use.x,player.z-use.z)>.27)return false;
  const inside=wcPeople.filter(p=>inCafeBathroom(p));
  return inside.length===1&&Math.hypot(player.x-inside[0].x,player.z-inside[0].z)<=.05;
 }
 function colliders(room){
  const door=room?.authoredRoom?.wc||scene?.room.wc;
  return room?.authoredScene==='cafe-aurores'&&door?cafeWcDoorColliders(door,wcPhase):[];
 }
 function prepare({vp,eye,reducedMotion=false,daylight=1,roomLight=0,godLight=1}={}){
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
  for(let unit=0;unit<textures.length;unit++){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,textures[unit]);}
  gl.uniformMatrix4fv(uniform('uVP'),false,vp);gl.uniform3fv(uniform('uEye'),eye);
  gl.uniform1f(uniform('uTime'),reducedMotion?0:elapsed);gl.uniform1f(uniform('uDaylight'),daylight);
  gl.uniform1f(uniform('uRoomLight'),roomLight);gl.uniform1f(uniform('uGodLight'),godLight);
 }
 function rebuildDetails({eye,reducedMotion=false,minute=780}={}){
  const pose=[...eye,entry.phase,wcPhase,Number(wcOpaque),Number(reducedMotion)].join('|');
  if(pose===lastEye&&elapsed-lastDetail<1/24)return;
  lastEye=pose;lastDetail=elapsed;
  const solid=[],glass=[];
  const put=(list,a,b,c,n,col,mat)=>{for(const p of [a,b,c])list.push(...p,...n,...col,mat||0);};
  const tri=(...args)=>put(solid,...args);
  const box=(x,y,z,w,h,d,col,m)=>{
   const p=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(p=>[x+p[0]*w/2,y+p[1]*h/2,z+p[2]*d/2]);
   for(const [a,b,c,e,n] of [[0,3,2,1,[0,0,-1]],[4,5,6,7,[0,0,1]],[0,4,7,3,[-1,0,0]],[1,2,6,5,[1,0,0]],[0,1,5,4,[0,-1,0]],[3,7,6,2,[0,1,0]]]){
    tri(p[a],p[b],p[c],n,col,m);tri(p[a],p[c],p[e],n,col,m);
   }
  };
  const glassBox=(x,y,z,w,h,d,col)=>{
   const a=[x-w/2,y-h/2,z],b=[x+w/2,y-h/2,z],c=[x+w/2,y+h/2,z],e=[x-w/2,y+h/2,z],n=[0,0,z>eye[2]?-1:1];
   put(glass,a,b,c,n,col,.13);put(glass,a,c,e,n,col,.13);
  };
  if(scene.menu)drawCafeMenuRing({tri},scene.menu,{eye,elapsedSeconds:menuElapsed,reducedMotion});
  if(scene.room.entrance){
   for(const side of [-1,1])drawCafeEntranceLeaf({box,glassBox},{side,phase:entry.phase,depth:scene.room.depth});
  }
  if(scene.room.wc)drawCafeWcDoor({tri,box,glassBox},scene.room.wc,wcPhase,{opaque:wcOpaque});
  for(const [buffer,data] of [[detailBuffer,solid],[glassBuffer,glass]]){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);}
  solidCount=solid.length/10;glassCount=glass.length/10;
 }
 function drawOpaque(settings){
  if(!ready||!active)return false;
  return withState(()=>{
   prepare(settings);gl.disable(gl.BLEND);gl.depthMask(true);gl.uniform1f(uniform('uCafePaneFade'),0);
   bind(meshBuffer);gl.drawArrays(gl.TRIANGLES,0,vertices);
   if(wcOpaque&&shellCount){bind(shellMetal);gl.drawArrays(gl.TRIANGLES,0,shellCount);}
   rebuildDetails(settings);bind(detailBuffer);gl.drawArrays(gl.TRIANGLES,0,solidCount);return true;
  });
 }
 function drawStreetInterior(settings){
  if(!ready||active)return false;
  return withState(()=>{
   prepare(settings);gl.disable(gl.BLEND);gl.depthMask(true);gl.uniform1f(uniform('uCafePaneFade'),0);
   bind(meshBuffer);gl.drawArrays(gl.TRIANGLES,0,vertices);if(shellCount){bind(shellMetal);gl.drawArrays(gl.TRIANGLES,0,shellCount);}return true;
  });
 }
 function drawGlass(settings){
  if(!ready||!active||!glassCount)return false;
  return withState(()=>{
   prepare(settings);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   gl.uniform1f(uniform('uCafePaneFade'),.83);if(!wcOpaque&&shellCount){bind(shellGlass);gl.drawArrays(gl.TRIANGLES,0,shellCount);}bind(glassBuffer);gl.drawArrays(gl.TRIANGLES,0,glassCount);return true;
  });
 }
 function drawFallbackDetails(api,room,{eye,reducedMotion=false}={}){
  if(ready||room?.authoredScene!=='cafe-aurores')return;
  const tri=(a,b,c,n,color,material)=>api.tri(a,b,c,n,color,material>=2?9:material);
  const box=(x,y,z,w,h,d,color,material)=>api.box(x,y,z,w,h,d,color,material>=2?9:material);
  const glassBox=(x,y,z,w,h,d,color)=>api.box(x,y,z,w,h,d,color,4);
  drawCafeMenuRing({tri},CAFE_MENU_ANCHOR,{eye,elapsedSeconds:menuElapsed,reducedMotion});
  for(const side of [-1,1])drawCafeEntranceLeaf({box,glassBox},{side,phase:entry.phase,depth:room.depth});
  if(room.authoredRoom?.wc)drawCafeWcDoor({tri,box},room.authoredRoom.wc,wcPhase,{opaque:wcOpaque});
 }
 return {load,step,observeBathroom,toggleDoor,privateWc,colliders,drawOpaque,drawStreetInterior,drawGlass,drawFallbackDetails,get ready(){return ready;},
  get triangles(){return (vertices+shellCount)/3;},get status(){return error?'error':ready?'ready':loading?'loading':'idle';},
  state:()=>({ready,status:error?'error':ready?'ready':loading?'loading':'idle',triangles:(vertices+shellCount)/3,entry:entry.phase,wc:wcPhase,wcOpen:!!wcTarget,wcOpaque})};
}
