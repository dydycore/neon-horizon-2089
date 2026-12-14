// Hand-composed streetscape rules and depth-tested geometry. Plazas are
// flush, their solid furniture is registered, and the avenue stays clear.
const raw=[
 {id:'south-west',side:-1,z:15,kind:'arrival',label:'HALTE DES AURORES'},
 {id:'south-east',side:1,z:13,kind:'rain',label:'RÉSERVE DES PLUIES'},
 {id:'mid-west',side:-1,z:-15,kind:'service',label:'QUAI DE LIVRAISON'},
 {id:'mid-east',side:1,z:-13,kind:'rest',label:'COUR DES PASSERELLES'},
 {id:'north-west',side:-1,z:-56,kind:'rest',label:'COUR DU COMPOSITE'},
 {id:'north-east',side:1,z:-58,kind:'service',label:'ATELIER DE QUARTIER'},
 {id:'tram-west',side:-1,z:-90,kind:'transit',label:'HALTE DU TRAM'},
 {id:'tram-east',side:1,z:-89,kind:'transit',label:'PASSAGE VERS LE TRAM'},
];
const square=(x,z,w,d)=>({x,z,w,d});
const overlap=(a,b,pad=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+pad&&Math.abs(a.z-b.z)<(a.d+b.d)/2+pad;
export function designUrbanBays({obstacles=[],doors=[],spaces=[]}={}){
 const reserved=[...obstacles,...spaces.map(s=>square((s.bounds.minX+s.bounds.maxX)/2,(s.bounds.minZ+s.bounds.maxZ)/2,s.bounds.maxX-s.bounds.minX,s.bounds.maxZ-s.bounds.minZ)),
  ...doors.map(d=>square(d.x-Math.sin(d.yaw)*2.7,d.z+Math.cos(d.yaw)*2.7,Math.abs(Math.sin(d.yaw))>.5?6:4,Math.abs(Math.cos(d.yaw))>.5?6:4))];
 const bays=[];
 for(const zone of raw){
  let seat;
  // Select the nearest usable service nook to each authored anchor. Do not
  // fill a whole gap or straddle the central pedestrian approaches.
  for(const zoff of [0,-2,2,-4,4,-6,6,-8,8,-10,10,-12,12,-14,14]){
   for(const ax of [15,16,18,20,23,25,27,29,30,31,33,37,40,43,46,48]){
    const base=square(zone.side*ax,zone.z+zoff,4,3.45);
    if(base.z<-101||base.z>28||reserved.some(r=>overlap(base,r,.42)))continue;
    seat=base;break;
   }
   if(seat)break;
  }
  if(!seat)continue;
  reserved.push({...seat,w:seat.w+1.15,d:seat.d+1.15});
  const at=(u,v)=>({x:seat.x+zone.side*u,z:seat.z+v});
  const solids=[];
  const push=(id,u,v,w,d,h)=>solids.push({id:'urban-'+zone.id+'-'+id,...at(u,v),w,d,h});
  if(zone.kind==='rest'||zone.kind==='arrival'){
   push('seat',.65,-.83,2.2,.66,.78);push('planter',1.1,.85,1.02,.72,.63);
  } else if(zone.kind==='service'){
   push('cabinet',.89,-.83,1.6,.72,1.7);push('crate',1.18,.69,1.08,.76,.68);
  } else if(zone.kind==='rain'){
   push('filter',1.08,-.67,1.2,1.18,2.1);push('garden',.78,.8,1.85,.73,.66);
  } else {
   push('bench',.6,-.86,2.28,.65,.76);push('transit',1.28,.81,.63,.57,1.45);
  }
  bays.push({...zone,...seat,at,solids,approach:at(-1.47,.0)});
 }
 return bays;
}
const palette={
 arrival:[[.24,.38,.42],[.49,.90,.83]],rain:[[.24,.36,.31],[.50,.79,.57]],
 rest:[[.27,.34,.35],[.43,.80,.62]],service:[[.44,.34,.23],[.96,.72,.40]],
 transit:[[.24,.31,.49],[.60,.74,1]],
};
export function drawUrbanBay(api,bay){
 const {box,cylinder,tri}=api,{x,z,w,d,kind}=bay,[base,light]=palette[kind],steel=[.16,.23,.27],rim=[.39,.44,.45],warm=[.59,.40,.24];
 const b=(u,y,v,w,h,d,c,m)=>{const p=bay.at(u,v);box(p.x,y,p.z,w,h,d,c,m)};
 const cy=(u,y,v,r,h,col,n=8)=>{const p=bay.at(u,v);cylinder(p.x,y,p.z,r,h,col,0,n);};
 box(x,.009,z,w,.018,d,base.map(v=>v*.69),8);
 for(let i=-1;i<=1;i++)b(i*.97,.024,.040,Math.abs(i)===1?.82:1,.012,d*.80,base.map(v=>v*(.78+(i+1)*.09)),8);
 for(let i=0;i<4;i++)b(-1.40+i*.18,.031,-1.32,.091,.008,.23,light,.22);
 for(const f of [-1,1])b(0,.023,f*d*.475,w*.96,.018,.052,rim,9);
 for(const u of [-1.78,-1.68])b(u,.027,0,.029,.016,d*.86,light,u===-1.68?.36:0);
 for(const o of bay.solids)contactShadow(tri,o.x,.023,o.z,o.w*.60,o.d*.70,0,0,1);
 if(kind==='service'){
  b(.89,.84,-.83,1.6,1.64,.69,steel,9);
  for(const v of [-1,1])for(const u of [.47,1.25]){
   b(u,.96,-.83+v*.36,.62,1.07,.033,base,9);b(u+.23,.91,-.83+v*.391,.037,.21,.032,light,.45);
  }
  for(const u of [.90,1.47]){b(u,.35,.69,.48,.66,.74,warm,10);for(const v of [.35,1.02])b(u,.44,v,.46,.07,.035,steel,9);}
  b(.89,1.68,-.83,1.67,.06,.8,light,.55);
 }else if(kind==='rain'){
  cy(1.08,.48,-.67,.56,.94,steel);cy(1.08,1.48,-.67,.38,1.09,base);
  cy(1.08,2.07,-.67,.61,.11,light,12);b(1.08,1.49,-.266,.25,.69,.04,[.33,.66,.58],.85);
  b(.78,.21,.8,1.85,.42,.73,warm,8);b(.78,.43,.8,1.70,.05,.58,[.15,.25,.18],10);
  for(const u of [.17,.49,.83,1.18,1.46])cy(u,.54,.8+(u%2)*.074,.13,.17,[.34,.55,.31],6);
 }else{
  const t=kind==='transit',seatX=t?.6:.65;
  for(const u of [seatX-.72,seatX+.72])b(u,.25,-.83,.11,.5,.55,steel,9);
  b(seatX,.52,-.83,2.25,.14,.66,warm,5);
  for(const j of [0,1,2])b(seatX,.62+j*.071,-1.11,2.2,.044,.071,base,9);
  if(t){
   b(1.28,.71,.81,.58,1.42,.55,steel,9);b(1.28,1.23,1.095,.49,.37,.03,light,.75);
   for(const u of [1.16,1.28,1.40])b(u,1.23,1.119,.035,.18,.013,base,9);
  }else{
   b(1.1,.22,.85,1.02,.43,.72,warm,8);b(1.1,.43,.85,.89,.06,.63,base,10);
   for(const u of [.81,1.10,1.39]){cy(u,.60,.86,.053,.34,steel,5);cy(u,.75,.86,.19,.12,[.32,.50,.30],7);}
  }
 }
 const mount=bay.solids[0],side=bay.side,nx=-side;
 const mountX=mount.x+nx*(mount.w/2+.025),plateY=Math.min(1.31,mount.h*.82);
 box(mountX,plateY,mount.z,.045,.23,Math.min(.92,mount.d*.93),steel,9);
 api.letter?.({text:bay.label,x:mountX+nx*.028,y:plateY,z:mount.z,nx,nz:0,tx:0,tz:-nx,width:Math.min(.86,mount.d*.86),height:.17,color:'#f1faf1'});
}
const TAU=Math.PI*2;
/** Grounded shape with a contact core, falloff ring and displaced cast edge. */
export function contactShadow(tri,x,y,z,rx,rz,dx=0,dz=0,strength=1,steps=10,tint=[.08,.12,.16]){
 if(typeof tri!=='function'||![x,y,z,rx,rz,dx,dz,strength].every(Number.isFinite)||rx<=0||rz<=0)return;
 const n=[0,1,0];
 const colors=[
  tint.map(v=>v*(1-.70*strength)),tint.map(v=>v*(1-.43*strength)),tint.map(v=>v*(1-.20*strength))
 ];
 for(let i=0;i<steps;i++){
  const a=i*TAU/steps,b=(i+1)*TAU/steps;
  const vertex=(scale,theta)=>[x+Math.cos(theta)*rx*scale+dx*scale,y,z+Math.sin(theta)*rz*scale+dz*scale];
  { const A=vertex(.38,a),B=vertex(.38,b),C=vertex(.73,a),E=vertex(.73,b),F=vertex(1,a),G=vertex(1,b);
   tri([x,y,z],A,B,n,colors[0],0);
   tri(A,C,E,n,colors[1],0);tri(A,E,B,n,colors[1],0);
   tri(C,F,G,n,colors[2],0);tri(C,G,E,n,colors[2],0); }
 }
}
export function cityDaylightAt(minute){
 const hour=((Number.isFinite(minute)?minute:1090)%1440+1440)%1440;
 const rise=Math.min(1,Math.max(0,(hour-335)/135)),set=Math.min(1,Math.max(0,(1195-hour)/150));
 return Math.min(rise,set);
}

export function roomLightProfile(scene){
 if(['cinema','studio','atelier_arts','scene','bar'].includes(scene))return 2;
 if(['hopital','hall','lobby','landing','pavillon_formation','ecole','clinique'].includes(scene))return 1;
 return 0;
}

/** A flush, feathered reflection underneath lit storefronts, not solid clutter. */
export function poolUnderDoor(tri,door,width,color){
 if(typeof tri!=='function'||!door)return;
 const dx=-Math.sin(door.yaw),dz=Math.cos(door.yaw),point=(u,v)=>[door.x+dx*v+dz*u,.054,door.z+dz*v-dx*u],n=[0,1,0];
 const w=Math.min(1.65,width*.49);
 // Work from a bright threshold into the material of the public walkway.
 const bands=[[-.35,w*.53,1.15],[.62,w*.85,.72],[1.65,w*1.04,.20],[2.18,w*1.12,.05]];
 for(let i=0;i<bands.length-1;i++){
  const [a,wa,gain]=bands[i],[b,wb]=bands[i+1],c=color.map(v=>v*gain);
  tri(point(-wa,a),point(wa,a),point(wb,b),n,c,0);tri(point(-wa,a),point(wb,b),point(-wb,b),n,c,0);
 }
}

export function createFootstepCadence(){
 let accumulated=0,lastSurface=null;
 return {
  sample(distance,surface,{allowed=true,running=false}={}){
   if(!allowed||!Number.isFinite(distance)||distance>.8){accumulated=0;lastSurface=null;return null;}
   if(lastSurface!==surface){accumulated=0;lastSurface=surface;}
   if(!(distance>.002))return null;
   accumulated+=distance;
   if(accumulated<(running?1.20:.93))return null;
   accumulated=0;
   return surface==='garden'?'step-garden':surface==='indoor'?'step-interior':'step-street';
  }
 };
}

// Presentation and positional audio sample these same physical vehicle paths.
// Cycle identity changes only when a vehicle wraps off the end of its lane.
export function aerialVehicleAt(index,seconds){
  if(!Number.isInteger(index)||index<0||index>7||!Number.isFinite(seconds))return null;
  const tram=index===7,speed=tram?7:3+index*.2,extent=tram?150:145;
  const d=Math.max(0,seconds)*speed+(tram?0:index*21);
  const period=Math.floor(d/extent),part=d%extent;
  return {id:index,period,kind:tram?'tram':'pod',
    x:tram?part-75:(index%2?1:-1)*(3.2+(index%3)*.6),
    y:tram?10:7+(index%3)*3,z:tram?-93:-105+part};
}

// Compact binary coverage extracted from a raster sign. Adjacent pixels
// become rectangles on a single wall plane so both renderers depth-test
// the ink exactly like their existing scenery. No separate HUD pass.
export function facadeInkRuns(rgba,width,height,threshold=117){
 const rectangles=[],live=new Map();
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||rgba?.length!==width*height*4)return rectangles;
 for(let y=0;y<height;y++){
  const row=new Set();
  for(let x=0;x<width;){
   if(rgba[(y*width+x)*4+3]<threshold){x++;continue;}
   const left=x++;
   while(x<width&&rgba[(y*width+x)*4+3]>=threshold)x++;
   const id=left+':'+x;row.add(id);
   const saved=live.get(id);
   if(saved)saved[3]=y+1;
   else{const rect=[left,y,x,y+1];live.set(id,rect);rectangles.push(rect);}
  }
  for(const id of live.keys())if(!row.has(id))live.delete(id);
 }
 return rectangles;
}
export function drawFacadeInk(tri,sign,{width,height,rectangles}){
 const n=[sign.nx,0,sign.nz],rgb=/^#[\da-f]{6}$/i.test(sign.color||'')?
  [1,3,5].map(i=>parseInt(sign.color.slice(i,i+2),16)/255):[.84,.91,.88];
 const pos=(u,v)=>{const d=(u/width-.5)*sign.width;return [sign.x+sign.tx*d,sign.y+sign.height*(.5-v/height),sign.z+sign.tz*d];};
 for(const [x0,y0,x1,y1] of rectangles){
  const a=pos(x0,y0),b=pos(x1,y0),c=pos(x1,y1),d=pos(x0,y1);
  tri(a,b,c,n,rgb,.92);tri(a,c,d,n,rgb,.92);
 }
}
const sprayHands={
 wild:{font:'900 100px Impact, sans-serif',lean:-.23,drift:.105,rotate:.22,spread:.93,stretch:1.08},
 stencil:{font:'900 100px "DejaVu Sans Mono", monospace',lean:0,drift:.02,rotate:.028,spread:.98,stretch:.88},
 brush:{font:'italic 800 100px Georgia, serif',lean:-.145,drift:.15,rotate:.30,spread:.84,stretch:.90},
 fracture:{font:'900 100px "DejaVu Sans Mono", monospace',lean:-.08,drift:.095,rotate:.14,spread:.92,stretch:1.13},
 throw:{font:'900 100px "Arial Rounded MT Bold", "DejaVu Sans", sans-serif',lean:-.045,drift:.15,rotate:.16,spread:.79,stretch:1.05}
};
export function paintSprayTag(ctx,width,height,sign,label,colored=true){
 const mode=sprayHands[sign.tagStyle]||sprayHands.wild;
 const serial=Number.isInteger(sign.tagSerial)?sign.tagSerial:0;
 let noise=131*(serial+11);
 const next=()=>{noise=(Math.imul(noise,1664525)+1013904223)>>>0;return noise/4294967296;};
 const outline=sign.tagShade||'#495c6c',base=sign.color||'#f7edc8';
 const letters=Array.from(label);ctx.font=mode.font;ctx.textAlign='center';ctx.textBaseline='alphabetic';
 let advance=0;
 const glyphs=letters.map(letter=>{
  const metric=ctx.measureText(letter),weight=.85+next()*.25,m=(metric.width||42)*mode.spread*weight;
  const g={letter,x:advance+m/2,w:weight,rise:(next()-.5)*mode.drift,angle:(next()-.5)*mode.rotate};
  advance+=letter===' '?m*.58:m;return g;
 });
 const zoom=Math.min(width*.77/Math.max(1,advance),height*(sign.tagStyle==='throw'?.54:.56)/83);
 function text({offsetX=0,offsetY=0,color,stroke=0,highlight=false}){
  ctx.fillStyle=color;ctx.strokeStyle=color;ctx.lineWidth=stroke;ctx.lineJoin=sign.tagStyle==='throw'?'round':'bevel';
  for(let i=0;i<glyphs.length;i++){
   const g=glyphs[i];if(g.letter===' '||highlight&&i%3===1)continue;
   const amp=sign.tagStyle==='throw'?Math.sin(i*1.65)*.055:0;
   ctx.save();ctx.transform(zoom*g.w,0,mode.lean*zoom,zoom*mode.stretch,width/2+(g.x-advance/2)*zoom+offsetX,height*.68+(amp+g.rise)*height+offsetY);
   ctx.rotate(g.angle);
   if(stroke)ctx.strokeText(g.letter,0,0);else ctx.fillText(g.letter,0,0);
   ctx.restore();
  }
 }
 if(colored){
  text({offsetX:width*.019,offsetY:height*.075,color:'#111c28',stroke:sign.tagStyle==='throw'?23:13});
  text({offsetX:width*.014,offsetY:height*.058,color:outline,stroke:sign.tagStyle==='throw'?19:11});
  text({color:'#142330',stroke:sign.tagStyle==='throw'?16:8});
  if(sign.tagStyle==='wild'||sign.tagStyle==='throw')text({color:'#edd9a9',stroke:sign.tagStyle==='throw'?9:4});
 }
 text({color:colored?base:'#fff'});
 if(sign.tagStyle==='stencil'||sign.tagStyle==='fracture'){
  ctx.save();ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#fff';
  for(let i=0;i<glyphs.length;i++){
   const g=glyphs[i];if(i%2===0&&g.letter!==' '){
    const x=width/2+(g.x-advance/2)*zoom;
    ctx.fillRect(x-zoom*29,height*(i%3===0?.48:.65),zoom*58,Math.max(1,height*.021));
   }
  }
  ctx.restore();
 }
 if(colored&&sign.tagStyle!=='stencil'){
  ctx.fillStyle=sign.tagStyle==='brush'?'#ffedc5':outline;ctx.globalAlpha=.64;
  for(let i=0;i<29;i++){
   const x=width*(.075+.85*next()),y=height*(.125+.75*next());
   if(i%4&&x>width*.23&&x<width*.77&&y>height*.25&&y<height*.65)continue;
   ctx.fillRect(x,y,.5+next()*1.35,.6+next()*1.6);
  }
  ctx.globalAlpha=1;
 }
}
// Off in player releases. The reviewed workshop recipe turns this single
// source constant on in its isolated candidate, only for an explicit QA game.
export const AVENUE_ART_TRIAL = false;
export function avenueArtTrial({qa,request,enabled=AVENUE_ART_TRIAL}={}){
 return qa===true&&request==='1'&&enabled===true;
}
export const AVENUE_PRISM_VIEW=Object.freeze({x:0,z:25,yaw:Math.PI,pitch:.13});
export function avenuePrismPreviewPose(options){
 return (avenueArtTrial(options)||options?.qa===true&&options.request==='0'&&(options.enabled??AVENUE_ART_TRIAL)===true)?{...AVENUE_PRISM_VIEW}:null;
}
export function avenuePrismDecal(){
 return {text:'BALISE PRISME',art:'avenue-prism',x:0,y:2.58,z:31.78,nx:0,nz:-1,tx:-1,tz:0,
  width:2.86,height:1.79,color:'#8ce0d5'};
}
export function paintWorkshopPrism(ctx,width,height,colored=true){
 ctx.save();ctx.scale(width/240,height/150);
 const path=(points,fill,line='#8ce0d5')=>{
  ctx.beginPath();ctx.moveTo(...points[0]);for(const pt of points.slice(1))ctx.lineTo(...pt);
  if(fill){ctx.closePath();ctx.fillStyle=colored?fill:'#fff';ctx.fill();}
  else{ctx.strokeStyle=colored?line:'#fff';ctx.lineWidth=4;ctx.stroke();}
 };
 path([[18,122],[83,38],[101,57],[72,88],[92,97],[60,126]],'#1b8586');
 path([[56,104],[121,15],[180,118],[131,110],[120,83],[102,111]],'#83e3bb');
 path([[121,15],[133,40],[102,77],[89,75]],'#f1cb74');
 path([[143,66],[169,47],[209,96],[222,97],[200,123],[187,103]],'#5f8acc');
 path([[28,119],[36,125],[83,125],[111,132],[174,127],[202,131]],null,'#b3e1d9');
 path([[26,91],[44,68],[52,70]],null,'#59b0bd');
 path([[180,39],[206,61],[214,58]],null,'#f1cb74');
 ctx.restore();
}
export function bakeFacadeSigns(tri,signs,makeCanvas,textureTile){
 const canvas=makeCanvas(),ctx=canvas?.getContext('2d',{willReadFrequently:true});
 if(!ctx||typeof ctx.getImageData!=='function')return 0;
 const images=new Map();let count=0;
 for(const sign of signs){
  if(!sign.text||!(sign.width>0&&sign.height>0))continue;
  const label=sign.upper===false?sign.text:sign.text.toLocaleUpperCase('fr-CA'),family=sign.font||'700 100px Verdana, sans-serif';
  const height=textureTile?(sign.height>=.40?72:48):sign.height>=.35?23:sign.height>=.21?19:15;
  const width=Math.min(textureTile?416:360,Math.max(16,Math.round(height*sign.width/sign.height)));
  const key=[label,family,width,height,sign.color,sign.tag,sign.tagStyle,sign.tagShade,sign.tagSerial,sign.art].join('\t');let ink=images.get(key);
  if(!ink){
   canvas.height=height;canvas.width=width;
   if(sign.art==='avenue-prism')paintWorkshopPrism(ctx,width,height,!!textureTile);
   else if(sign.tag)paintSprayTag(ctx,width,height,sign,label,!!textureTile);
   else{
    ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.font=family;ctx.fillStyle=textureTile?(sign.color||'#dcefe7'):'#fff';
    const m=ctx.measureText(label),ascent=m.actualBoundingBoxAscent||68,descent=m.actualBoundingBoxDescent||19;
    const scale=Math.min(width*.96/Math.max(1,m.width),height*.84/(ascent+descent));
    ctx.setTransform(scale,0,0,scale,width/2,height/2+scale*(ascent-descent)/2);ctx.fillText(label,0,0);
   }
   const tile=textureTile?.(key,canvas);
   if(sign.tag&&textureTile&&!tile){
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,width,height);paintSprayTag(ctx,width,height,sign,label,false);
   }
   ink={width,height,tile,rectangles:tile?null:facadeInkRuns(ctx.getImageData(0,0,width,height).data,width,height)};images.set(key,ink);
  }
  if(ink.tile){drawFacadeTexture(tri,sign,ink.tile);count+=2;}
  else {drawFacadeInk(tri,sign,ink);count+=2*ink.rectangles.length;}
 }
 return count;
}

export function interiorSignDecals(api,signs=[]){
 const output=[];
 for(const s of signs){
  if(typeof s?.text!=='string'||!s.text.trim()||![s.x,s.y,s.z].every(Number.isFinite))continue;
  const yaw=Number.isFinite(s.yaw)?s.yaw:0,nx=Math.sin(yaw),nz=Math.cos(yaw),tx=nz,tz=-nx;
  const width=Math.min(4.9,Math.max(.45,s.width||1.6));
  const height=s.kind==='identity'?.52:s.kind==='area'?.32:s.kind==='consequence'?.24:s.kind==='crate-label'?.17:.28;
  const point=(u,v)=>[s.x+tx*u,s.y+v,s.z+tz*u],n=[nx,0,nz];
  if(s.kind==='area'||s.kind==='consequence'||s.kind==='crate-label'){
   const [a,b,c,d]=[point(-width/2,-height/2),point(width/2,-height/2),point(width/2,height/2),point(-width/2,height/2)];
   api.tri(a,b,c,n,[.09,.18,.19],9);api.tri(a,c,d,n,[.09,.18,.19],9);
  }
  output.push({text:s.text,upper:false,x:s.x+nx*.015,y:s.y,z:s.z+nz*.015,nx,nz,tx,tz,width:width*.94,height,color:'#e8f4e5',
   font:s.kind==='identity'?'800 100px Verdana, sans-serif':'700 100px Verdana, sans-serif'});
 }
 return output;
}

// Single shared texture for the paint and printed letters. UVs are vertex
// colours only for paint material 31, leaving the legacy vertex ABI intact.
export function drawFacadeTexture(tri,sign,tile){
 const n=[sign.nx,0,sign.nz],point=(u,v)=>[sign.x+sign.tx*u*sign.width,sign.y+v*sign.height,sign.z+sign.tz*u*sign.width];
 const a=point(-.5,.5),b=point(.5,.5),c=point(.5,-.5),d=point(-.5,-.5);
 const A=[tile.u0,tile.v0,0],B=[tile.u1,tile.v0,0],C=[tile.u1,tile.v1,0],D=[tile.u0,tile.v1,0];
 tri(a,b,c,n,A,31,[A,B,C]);tri(a,c,d,n,A,31,[A,C,D]);
}
export function facadeTextureAllocator(size=2048){
 let x=2,y=2,row=0;
 const held=new Map();
 return (key,w,h,upload)=>{
  if(held.has(key))return held.get(key);
  if(![w,h].every(v=>Number.isInteger(v)&&v>0&&v+4<size))return null;
  if(x+w+2>size){x=2;y+=row+3;row=0;}
  if(y+h+2>size)return null;
  if(upload(x,y)!==true)return null;
  const tile=Object.freeze({u0:(x+.5)/size,v0:(y+.5)/size,u1:(x+w-.5)/size,v1:(y+h-.5)/size});
  x+=w+3;row=Math.max(row,h);held.set(key,tile);return tile;
 };
}
