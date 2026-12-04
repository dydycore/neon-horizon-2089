// Two intersecting tetrahedra. Fixed render cost, no world-time or save writes.
const a=[[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]],faces=[[0,1,2],[0,3,1],[0,2,3],[1,3,2]];
const circle=Math.PI*2;
function echoFaces(phase,map){
 const t=Number.isFinite(phase)?phase%circle:0;
 const ax=.48+.62*Math.sin(t),ay=.49+t,az=-.14+.46*Math.sin(2*t+.4);
 const ct=[Math.cos(ax),Math.cos(ay),Math.cos(az)],st=[Math.sin(ax),Math.sin(ay),Math.sin(az)];
 function project([x,y,z]){
  [y,z]=[ct[0]*y-st[0]*z,st[0]*y+ct[0]*z];
  [x,z]=[ct[1]*x+st[1]*z,-st[1]*x+ct[1]*z];
  [x,y]=[ct[2]*x-st[2]*y,st[2]*x+ct[2]*y];
  return map(x,y,z);
 }
 return [1,-1].flatMap((sign,group)=>{
  const points=a.map(p=>project(p.map(x=>x*sign)));
  return faces.map((f,i)=>({group,i,points:f.map(j=>points[j]),depth:f.reduce((n,j)=>n+points[j][2],0)/3}));
 }).sort((u,v)=>u.depth-v.depth);
}
export function echoMerkabaFrame(phase=0){
 return echoFaces(phase,(x,y,z)=>{
  const k=1/(1-z*.105);
  return [160+57*k*x,128-57*k*y,z];
 });
}
const echoEndpointKinds=new Set(['management-terminal','image-terminal','echo-refuge-meal','echo-wholesale']);
export function selectEchoProjection({player,room,tablet,tabletShell,streetTerminal}={}){
 if(![player?.x,player?.z].every(Number.isFinite))return null;
 const coords=p=>[p?.x,p?.y,p?.z].every(Number.isFinite);
 const gap=p=>Math.hypot(player.x-p.x,player.z-p.z);
 if(room){
  const near=(room.hotspots||[]).filter(h=>(echoEndpointKinds.has(h.kind)||h.echoEndpoint===true)&&coords(h.interactionAnchor)&&gap(h)<=2.2)
   .sort((a,b)=>gap(a)-gap(b))[0];
  if(!near)return null;
  const a=near.interactionAnchor;
  return {id:near.id,x:a.x,y:a.y+(near.kind==='image-terminal'?.76:.71),z:a.z,scale:.195};
 }
 if(tablet&&tabletShell&&tablet.tabletId===tabletShell.id&&[tabletShell.x,tabletShell.h,tabletShell.z].every(Number.isFinite)&&gap(tablet.interactionAnchor||tabletShell)<=2.8)
  return {id:tablet.tabletId,x:tabletShell.x,y:tabletShell.h+.43,z:tabletShell.z,scale:.218};
 if(streetTerminal?.kind==='management-terminal'&&gap(streetTerminal)<=2.25)
  return {id:streetTerminal.id,x:streetTerminal.x,y:1.92,z:streetTerminal.z-1,scale:.185};
 return null;
}
const projectorTones=[[.32,.85,.72],[.93,.63,.29]];
export function drawEchoProjection(api,anchor,phase){
 if(typeof api?.tri!=='function'||![anchor?.x,anchor?.y,anchor?.z,anchor?.scale].every(Number.isFinite)||anchor.scale<=0)return false;
 const {x,y,z,scale}=anchor;
 const sub=(a,b)=>a.map((v,i)=>v-b[i]);
 const done=new Set();
 for(const {group,points} of echoFaces(phase,(u,v,w)=>[x+scale*u,y+scale*v,z+scale*w])){
  const tone=projectorTones[group];
  for(let i=0;i<3;i++){
   const p=points[i],q=points[(i+1)%3],key=group+':'+[p.join(','),q.join(',')].sort().join('/');
   if(done.has(key))continue;
   done.add(key);
   // Two-sided, crossed ribbons: light edges only. Nothing fills the volume.
   const axis=sub(q,p),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
   const unit=v=>v.map(x=>x/Math.hypot(...v));
   const u=unit(cross(axis,Math.abs(axis[1])/Math.hypot(...axis)>.87?[1,0,0]:[0,1,0])),v=unit(cross(axis,u));
   for(const [side,n] of [[u,v],[v,u]]){
    const shift=(a,k)=>a.map((x,i)=>x+side[i]*scale*.027*k);
    const A=shift(p,-1),B=shift(q,-1),C=shift(q,1),D=shift(p,1);
    api.tri(A,B,C,n,tone,1.63);api.tri(A,C,D,n,tone,1.63);
    const back=n.map(x=>-x);api.tri(A,C,B,back,tone,1.63);api.tri(A,D,C,back,tone,1.63);
   }
  }
 }
 return true;
}
const faceTone=[['#526b70','#879c9b','#426361','#344b59'],['#456e66','#507871','#ac885d','#304d60']];
export function paintEchoMerkaba(ctx,phase=0){
 ctx.save();ctx.scale(ctx.canvas.width/320,ctx.canvas.height/290);
 ctx.clearRect(0,0,320,290);
 const shape=(points,fill,stroke,width=1)=>{ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}};
 const bg=ctx.createLinearGradient(60,0,265,290);bg.addColorStop(0,'#223b47');bg.addColorStop(1,'#101c27');
 ctx.fillStyle=bg;ctx.fillRect(0,0,320,290);
 ctx.strokeStyle='#52827d36';ctx.lineWidth=.6;
 for(let x=14;x<310;x+=15){ctx.beginPath();ctx.moveTo(x,14);ctx.lineTo(x,276);ctx.stroke();}
 for(let y=14;y<280;y+=15){ctx.beginPath();ctx.moveTo(14,y);ctx.lineTo(306,y);ctx.stroke();}
 const ground=ctx.createRadialGradient(160,227,9,160,227,103);ground.addColorStop(0,'#67d6a445');ground.addColorStop(1,'#22535a00');
 ctx.fillStyle=ground;ctx.fillRect(50,184,220,91);
 shape([[65,227],[160,203],[255,227],[160,252]],'#41565d','#9bd6cb');
 shape([[65,227],[160,252],[255,227],[255,235],[160,263],[65,235]],'#1a303a','#638d88');
 shape([[83,227],[160,209],[237,227],[160,246]],'#182c35','#80c8b4');
 const frame=echoMerkabaFrame(phase);
 for(const {points,group,i} of frame){
  ctx.globalAlpha=.12;shape(points,faceTone[group][i]);ctx.globalAlpha=.70;shape(points,null,group?'#f7bd81':'#acebd2',1.5);ctx.globalAlpha=1;
 }
 for(const {points,group,depth} of frame.filter(f=>f.depth>0)){
  ctx.globalAlpha=.65;shape(points,null,group?'#ffd18e':'#c2f9df',1.7);ctx.globalAlpha=1;
 }
 ctx.setLineDash([4,6]);ctx.strokeStyle='#97d7c874';ctx.beginPath();ctx.moveTo(160,28);ctx.lineTo(160,90);ctx.moveTo(160,166);ctx.lineTo(160,213);ctx.stroke();ctx.setLineDash([]);
 ctx.restore();
}
export function mountEchoMerkaba(holder,{enabled=()=>true,quiet=()=>false}={}){
 const doc=holder?.ownerDocument,win=doc?.defaultView;
 if(!win?.requestAnimationFrame)return false;
 const c=doc.createElement('canvas');c.width=320;c.height=290;c.className='echo-merkaba';
 c.setAttribute('role','img');c.setAttribute('aria-label','Écho : deux tétraèdres translucides imbriqués qui tournent sur plusieurs axes');
 const ctx=c.getContext('2d');if(!ctx)return false;
 holder.append(c);
 const fallback=holder.querySelector('img');if(fallback)fallback.hidden=true;
 let last=-1000,frozen=false;
 const loop=stamp=>{
  if(!holder.isConnected||!enabled())return;
  const still=quiet()||win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if(still&&!frozen||!still&&stamp-last>=44){paintEchoMerkaba(ctx,still?0:stamp*.00043);last=stamp;}
  frozen=still;win.requestAnimationFrame(loop);
 };
 paintEchoMerkaba(ctx,0);win.requestAnimationFrame(loop);
 return true;
}
