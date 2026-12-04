// Architectural layer only: no inventory, doorway, navmesh, actor or save effects.
import {trimBuilder,sectionArch} from './arrival-opening.js';

const tones={
 saffron:[[.29,.18,.11],[.54,.34,.19],[.50,.81,.77],[1,.70,.34]],
 azurite:[[.09,.18,.31],[.24,.32,.56],[.43,.90,.99],[.89,.57,.45]],
 iris:[[.27,.16,.28],[.46,.27,.43],[.68,.89,.81],[.99,.61,.55]],
 terracotta:[[.29,.19,.18],[.47,.25,.24],[.57,.82,.74],[1,.75,.45]],
 patina:[[.11,.24,.26],[.37,.24,.15],[.35,.84,.80],[.98,.69,.41]],
 ember:[[.26,.16,.15],[.52,.29,.16],[.48,.72,.71],[1,.66,.32]],
 lunar:[[.15,.23,.29],[.26,.36,.42],[.51,.83,.96],[.92,.75,.46]],
 orchid:[[.24,.16,.28],[.36,.28,.45],[.67,.75,1],[1,.51,.44]],
 moss:[[.17,.27,.21],[.31,.35,.22],[.44,.84,.61],[.88,.73,.39]],
 ink:[[.085,.125,.18],[.28,.22,.33],[.35,.63,.83],[.79,.43,.24]],
 roseCuivre:[[.24,.115,.18],[.48,.245,.24],[.62,.69,.86],[.99,.58,.38]],
 porcelain:[[.36,.44,.42],[.25,.38,.37],[.56,.89,.85],[.98,.75,.47]],
};
export const PREMIUM_VENUES=Object.freeze({
 bar:['roseCuivre','acoustique'],atelier:['patina','instruments'],jardin:['moss','botanique'],gare:['lunar','signal'],cafe:['ember','céramique'],
 archives:['ink','cartouches'],place:['patina','signal'],observatoire:['lunar','orbites'],marche:['ember','céramique'],
 fabrique:['patina','instruments'],galerie:['orchid','vitrail'],seuil:['ink','orbites'],cantine:['terracotta','céramique'],
 boulangerie:['saffron','céramique'],sport:['lunar','signal'],cinema:['ink','acoustique'],musique:['orchid','acoustique'],
 jeux:['orchid','instruments'],bibliotheque:['lunar','cartouches'],laverie:['porcelain','instruments'],
 hopital:['porcelain','signal'],belvedere:['lunar','orbites'],epicerie:['moss','céramique'],
 ecole:['porcelain','vitrail'],police:['patina','signal'],electronique:['azurite','instruments'],
 vetements:['iris','textile'],consigne:['patina','cartouches'],pawnshop:['ember','textile'],
 club_resonance:['orchid','acoustique'],atelier_reversible:['patina','instruments'],serre_semences:['moss','botanique'],
});
const blend=(a,b,t)=>a.map((n,i)=>n*(1-t)+b[i]*t);
const scale=(a,k)=>a.map(x=>Math.min(1,x*k));
const key=value=>{let h=0;for(const ch of String(value||''))h=(h*31+ch.charCodeAt(0))>>>0;return h;};

export function premiumRoomStyle(room){
 const n=key(room?.id),entry=Object.hasOwn(PREMIUM_VENUES,room?.venueId)?PREMIUM_VENUES[room.venueId]:null;
 const [tone,motif]=entry||(
  room?.type==='apartment'? [['ember','moss','lunar','patina','orchid'][n%5],'textile']:
  room?.type==='elevator'?['lunar','signal']:
  room?.type==='landing'?['patina','signal']:['ember','vitrail']);
 const [base,frame,cool,warm]=tones[tone];
 return {tone,motif,base,frame,cool,warm,variation:n%7};
}
// Refine the structural surfaces that already exist. Do not tint doors,
// fixtures, projected media or physics surfaces by guessing from a color.
export function premiumRoomPrimitives(api,room){
 if(!room||typeof api?.box!=='function')return api;
 const {base,frame,tone}=premiumRoomStyle(room),cabin=room.type==='elevator';
 const width=cabin?8:room.width,depth=cabin?9.5:room.depth,back=cabin?.40:-(depth/2+.15),front=cabin?10.1:depth/2+.15;
 const anglePanel=room.venueId==='cinema';
 return {...api,box(x,y,z,w,h,d,c,m){
  if(!Array.isArray(c)||!Number.isFinite(width)||!Number.isFinite(depth))return api.box(x,y,z,w,h,d,c,m);
  const structuralSide=h>2.8&&w>=.18&&w<=.36&&d>depth*.84&&Math.abs(Math.abs(x)-width/2)<.26;
  const structuralBack=h>2.8&&d>=.18&&d<=.36&&z<back+.17&&z>back-.30&&w>width*.82;
  const structuralFront=h>2.8&&d>=.18&&d<=.36&&Math.abs(z-front)<.26&&w>=width*.28;
  const floor=y>=-.18&&y<=.035&&h<=.31&&w>width*.60&&d>depth*.64;
  const ceiling=y>3.2&&h<=.25&&w>width*.91&&d>depth*.92;
  if(structuralSide||structuralBack||structuralFront){
   const t=tone==='porcelain'?.46:anglePanel?.50:.71;
   return api.box(x,y,z,w,h,d,blend(c,base,t),structuralSide?12:8);
  }
  if(floor){
   const mat=m===5?5:m===6?13:8;
   return api.box(x,y,z,w,h,d,blend(c,blend(base,frame,.30),tone==='porcelain'?.19:.63),mat);
  }
  if(ceiling)return api.box(x,y,z,w,h,d,blend(c,base,anglePanel?.43:.63),12);
  return api.box(x,y,z,w,h,d,c,m);
 }};
}
function curve(api,x,y,z,rx,ry,axis,start,span,color,m,w=.038){
 if(!api.tri)return;
 const side=axis==='x',map=(cos,sin,off)=>side?[x,y+sin*(ry+off),z+cos*(rx+off)]:[x+cos*(rx+off),y+sin*(ry+off),z];
 const n=side?[Math.sign(x)>0?-1:1,0,0]:[0,0,1];
 for(let i=0;i<16;i++){
  const a=start+span*i/16,b=start+span*(i+1)/16;
  const A=map(Math.cos(a),Math.sin(a),0),B=map(Math.cos(b),Math.sin(b),0),
   C=map(Math.cos(b),Math.sin(b),w),D=map(Math.cos(a),Math.sin(a),w);
  api.tri(A,B,C,n,color,m);api.tri(A,C,D,n,color,m);
 }
}
export function drawPremiumCityRoom(api,room){
 if(typeof api?.box!=='function'||!room?.type||!Number.isFinite(room.width)||!Number.isFinite(room.depth))return null;
 const {box}=api,r=trimBuilder(box,api.tri,{segments:2});
 const {tone,motif,base,frame,cool,warm,variation}=premiumRoomStyle(room);
 const cabin=room.type==='elevator',halfX=cabin?4:room.width/2,halfZ=cabin?4.75:room.depth/2,midZ=cabin?5.25:0;
 const ceiling=cabin?4.8:room.identity?.ceilingHeight||5.3;
 const roofY=Math.min(ceiling-.31,4.97),dark=[.055,.11,.14];
 const quiet=room.venueId==='cinema'||room.venueId==='seuil',glow=quiet?.30:.80;
 const addressSafe=room.type==='landing'||cabin;
 // Mounted coves: all lower faces above the volume of a pedestrian.
 for(const side of [-1,1]){
  const x=side*(halfX-.08);
  r('xz',x,roofY,midZ,.17,halfZ*1.79,.165,.065,frame,9);
  r('xz',x-side*.032,roofY-.083,midZ,.064,halfZ*1.72,.012,.031,side<0?cool:warm,glow);
 }
 if(cabin){
  // Keep the cabin's controls and headroom unchanged, with curved crown panels.
  for(const z of [2.25,5.2,8.15]){
   r('xz',0,4.60,z,2.85,.67,.11,.30,base,12);
   r('xz',0,4.535,z,2.56,.39,.024,.19,cool,.78);
  }
  return {tone,motif};
 }
 const loftY=roofY-.22;
 if(api.tri&&roofY>2.75){
  // Barrel ribs from the prologue, scaled to the envelope, never to the
  // furniture. A shallow room starts the arc higher to keep usable headroom.
  const rise=Math.min(.94,roofY-2.48),archY=roofY-rise+.02;
  for(const [i,depth] of [halfZ*.46,-halfZ*.38].entries()){
   const z=midZ+depth;
   sectionArch(api.tri,{z,rise,span:halfX-.18,y:archY,width:.115,depth:.095,color:scale(frame,1.23)});
   sectionArch(api.tri,{z:z+.115,rise:rise-.026,span:halfX-.21,y:archY,width:.035,depth:.012,color:i?warm:cool,material:quiet?.5:.95});
  }
 }

 for(const [i,at] of [-.62,.02,.64].entries()){
  const z=midZ+halfZ*at;
  const length=halfX*(i===1?1.25:1.50),width=quiet?.33:.57;
  r('xz',0,loftY,z,length,width,.11,.16,base,12);
  r('xz',0,loftY-.067,z,length*.91,width*.32,.016,.052,i%2?cool:warm,glow);
  for(const side of [-1,1])r('xz',side*(length*.46),loftY+.06,z,.44,width+.12,.12,.15,frame,9);
 }
 // Quiet theme variation on the wall planes: modules do not hide an existing
 // screen, door, service fixture or sign. Landing walls stay at crown height.
 for(const side of [-1,1])for(const dz of [-.65,.58]){
  const x=side*(halfX-.051),z=midZ+halfZ*dz;
  const y=addressSafe?roofY-.50:Math.max(2.59,Math.min(3.40,roofY-.53));
  const tall=addressSafe?.54:Math.min(.84,(roofY-y)*1.28);
  if(tall<.37)continue;
  r('yz',x,y,z,2.03,tall,.065,Math.min(.23,tall*.45),frame,9);
  r('yz',x-side*.045,y,z,1.87,tall*.84,.038,Math.min(.19,tall*.39),base,motif==='textile'||motif==='acoustique'?13:12);
  const tx=x-side*.075,light=side<0?cool:warm;
  if(motif==='céramique'){
   // Recessed samples: shallow wall relief, not actual shop stock.
   box(tx-side*.014,y-tall*.28,z,.070,.040,1.59,frame,9);
   for(let i=0;i<5;i++){
    const zz=z+(i-2)*.30,h=tall*(.29+(i%3)*.11),c=i%2?blend(base,light,.46):blend(frame,warm,.55);
    r('yz',tx-side*.028,y-tall*.25+h*.5,zz,.215,h,.079,.090,c,8);
    r('yz',tx-side*.07,y-tall*.25+h*.64,zz,.144,.058,.008,.025,scale(c,1.35),12);
   }
  }else if(motif==='orbites'||motif==='vitrail'||motif==='botanique'){
   for(let i=0;i<3;i++){
    const q=-.57+i*.57;
    curve(api,tx,y,z+q,.188+i*.023,tall*.25,'x',-.18,Math.PI*1.58,light,quiet?.44:1,.022);
    r('yz',tx,y-tall*.08,z+q,.09,.09,.015,.041,light,.71);
   }
  }else if(motif==='acoustique'||motif==='textile'){
   for(let i=0;i<9;i++)r('yz',tx,y,z+(i-4)*.18,.055,tall*(.25+((i+variation)%5)*.095),.025,.026,i%3?frame:light,i%3?9:glow);
  }else{
   for(let i=0;i<5;i++){
    const dz=(i-2)*.31,value=(i+variation)%3;
    r('yz',tx,y,z+dz,.22,tall*.63,.024,.063,i%2?dark:blend(base,frame,.6),i%2?8:9);
    box(tx-side*.018,y+tall*.13,z+dz,.015,.036,.10,value===2?warm:cool,glow);
   }
  }
 }
 // Integrate a display into open upper rear walls only. Cinema, threshold,
 // gallery, and navigation hubs keep their authored displays untouched.
 if(!['cinema','seuil','galerie','gare','observatoire','police','fabrique','atelier_reversible','bibliotheque','archives'].includes(room.venueId)&&!addressSafe){
  const rear=midZ-halfZ+.082,y=roofY-.60,h=.56;
  for(const side of [-1,1]){
   const x=side*halfX*.42;
   r('xy',x,y,rear,halfX*.40,h,.066,.19,frame,9);
   r('xy',x,y,rear+.043,halfX*.35,.41,.039,.15,base,12);
   for(let i=0;i<7;i++){
    const f=(i-3)*halfX*.038;
    if(motif==='orbites'||motif==='vitrail'||motif==='botanique'){
     curve(api,x+f,y,rear+.067,.11,.13,'z',i*.22,Math.PI*1.48,i%2?cool:warm,.63,.022);
    }else{
     const len=.106+((i+variation)%4)*.037;
     r('xy',x+f,y+.005,rear+.065,.11,len,.016,.04,i%2?cool:warm,.61);
    }
   }
  }
 }
 // Set the main shapes in the room's palette without putting an obstacle
 // or a fake use target on the central route.
 for(const side of [-1,1]){
  const x=side*Math.min(halfX*.41,3.05),width=halfX*.32;
  const ground=room.type==='apartment'?blend(base,frame,.50):scale(base,.91);
  const floorMat=room.type==='apartment'||motif==='acoustique'||motif==='textile'?13:8;
  r('xz',x,.042,midZ+halfZ*.25,width,halfZ*.73,.009,.25,ground,floorMat);
  r('xz',x,.052,midZ+halfZ*.25+.04,width*.83,halfZ*.66,.005,.17,scale(ground,1.16),floorMat);
  const direction=side<0?1:-1;
  for(let i=0;i<3;i++)r('xz',x+direction*width*.32,.057,midZ+halfZ*.25+(i-1)*halfZ*.13,
    .039,.34+(variation%3)*.105,.006,.018,blend(ground,side<0?cool:warm,.47),floorMat===13?13:9);

 }
 drawPremiumSignatureFurniture(api,room);
 return {tone,motif};
}

// In-ground rings go around an existing destination, not across a doorway
// or around a new prop. Their material is independent from the room overlay.
export function drawPremiumGardenThreshold(api,spot,side,index=0){
 const {box,tri}=api,r=trimBuilder(box,tri,{segments:2}),cool=index%2?[.32,.68,.55]:[.24,.60,.64];
 r('xz',spot.x+side*.38,.032,spot.z,1.37,2.69,.015,.55,[.13,.29,.25],8);
 r('xz',spot.x+side*.38,.043,spot.z,1.22,2.49,.006,.49,[.20,.38,.32],12);
 for(const s of [-1,1])r('xz',spot.x+side*.38,.052,spot.z+s*.85,.55,.065,.008,.031,cool,.64);
}

export function drawPremiumStreetBay(api,bay){
 const r=trimBuilder(api.box,api.tri,{segments:2});
 const base=bay.kind==='rain'?[.22,.39,.32]:bay.kind==='transit'?[.22,.35,.49]:bay.kind==='service'?[.48,.31,.19]:[.27,.33,.36];
 const light=bay.kind==='transit'?[.45,.76,.93]:bay.kind==='rain'?[.50,.80,.61]:[.91,.66,.37];
 // Rework the outline of the actual plaza, not the path outside it.
 for(const edge of [-1,1]){
  r('xz',bay.x,.038,bay.z+edge*bay.d*.43,bay.w*.93,.14,.012,.06,base,9);
  for(let i=0;i<3;i++)r('xz',bay.x+(i-1)*bay.w*.24,.048,bay.z+edge*bay.d*.43,bay.w*.16,.049,.009,.023,light,.65);
 }
 for(const solid of bay.solids){
  const top=solid.h-(solid.h>1?.13:.02);
  r('xz',solid.x,top,solid.z,solid.w*.86,solid.d*.83,.096,Math.min(solid.d*.3,.23),base,9);
  r('xz',solid.x,top+.053,solid.z,solid.w*.56,solid.d*.57,.012,Math.min(solid.d*.21,.18),light,.43);
 }
}

export function drawPremiumFacadeCrown(tri,{fx,fz,nx,nz,tx,tz,width,trim,kind}){
 if(typeof tri!=='function')return;
 const centerY=4.36,rx=width*.462,ry=.28,p=(a,edge,depth)=>[
  fx+tx*Math.sin(a)*(rx+edge)+nx*depth,
  centerY+Math.cos(a)*(ry+edge),fz+tz*Math.sin(a)*(rx+edge)+nz*depth];
 const base=kind==='cinema'?[.30,.25,.34]:blend(trim,[.55,.33,.18],.64);
 const normal=[nx,0,nz];
 for(let i=0;i<14;i++){
  const a=-Math.PI*.5+i*Math.PI/14,b=a+Math.PI/14;
  for(const [d,w,c,m] of [[.265,.105,base,9],[.273,.024,blend(trim,[.95,.68,.41],.37),.95]]){
   const edge=d===.273?.09:0;
   const A=p(a,edge,d),B=p(b,edge,d),C=p(b,edge+w,d),D=p(a,edge+w,d);
   tri(A,B,C,normal,c,m);tri(A,C,D,normal,c,m);
  }
 }
}

// Small authored furnishings sit in the footprint of a solid already
// registered by the room. They can never extend into a walking lane.
export function drawPremiumSignatureFurniture(api,room){
 const kind=room?.venueId;
 if(!['cafe','bar','atelier','bibliotheque','cinema','boulangerie','cantine','electronique','vetements'].includes(kind)||typeof api?.box!=='function')return [];
 const {frame,cool,warm,base}=premiumRoomStyle(room),r=trimBuilder(api.box,api.tri,{segments:2}),added=[];
 const shade=[.055,.105,.125],clay=[.38,.23,.16],nickel=[.43,.53,.54];
 function footprint(id,x,z,w,d,make){
  if(!room.colliders.some(c=>Math.abs(x-c.x)+w*.5<=c.w*.5+1e-8&&Math.abs(z-c.z)+d*.5<=c.d*.5+1e-8))return;
  added.push({id,x,z,w,d});
  make();
 }
 function fascia(id,x,z,w,d,h,count=7){
  footprint(id,x,z,w,d,()=>{
   const at=z+d*.48,y=h*.51,zinc=blend(frame,base,.32);
   r('xy',x,y,at,w*.87,h*.77,.029,.14,shade,9);
   r('xy',x,y,at+.019,w*.81,h*.63,.019,.12,zinc,12);
   r('xy',x,h*.68,at+.031,w*.73,.043,.006,.018,warm,.72);
   for(let i=0;i<count;i++){
    const p=x+w*(i-(count-1)/2)*.094;
    r('xy',p,h*.37,at+.031,.065,h*.20,.007,.03,i%3?frame:cool,i%3?9:.72);
   }
  });
 }
 function cartridgeTray(id,x,y,z,colors){
  footprint(id,x,z,.78,.38,()=>{
   r('xz',x,y+.032,z,.77,.37,.064,.104,shade,9);
   r('xz',x,y+.067,z,.69,.30,.013,.084,frame,12);
   for(const [i,c]of colors.entries()){
    const xx=x+(i-(colors.length-1)/2)*.17;
    r('xz',xx,y+.112,z,.116,.22,.074,.049,c,8);
    r('xz',xx,y+.154,z,.073,.061,.009,.02,i%2?warm:cool,.78);
   }
  });
 }
 function sleeve(id,x,z,w,d,h,y,accent){
  footprint(id,x,z,w,d,()=>{
   r('xz',x,y,z,w,d,h,Math.min(.14,d*.30),base,9);
   r('xy',x,y,z+d*.479,w*.70,h*.28,.011,.018,accent,.36);
  });
 }
 if(kind==='cafe'){
  fascia('cuivre-cafe',-2.9,-5.3,4.58,1.36,1.05);
  // Two low cups around the existing trays, beside rather than on the chalk slate.
  for(const [i,z]of [-1.3,2.6].entries()){
   const x=4.19,sz=z+.23;
   footprint('tasses-cafe-'+i,x,sz,.36,.32,()=>{
    r('xz',x,.929,sz,.33,.29,.030,.12,frame,9);
    api.cylinder?.(x,.999,sz,.094,.133,i?clay:[.49,.49,.36],8,12);
    api.cylinder?.(x,1.069,sz,.067,.011,shade,8,12);
   });
  }
 }else if(kind==='bar'){
  fascia('cuivre-virage',-4.45,-5.75,5.48,1.57,1.06);
  for(const [i,x]of [-6.25,-4.5,-2.75].entries()){
   const z=-3.65;
   footprint('jupe-tabouret-'+i,x,z,.45,.45,()=>{
    api.cylinder?.(x,.586,z,.223,.043,frame,9,12);
    api.cylinder?.(x,.519,z,.121,.082,cool,.35,10);
   });
  }
  cartridgeTray('plateau-verres',-2.41,1.06,-5.23,[nickel,clay,nickel]);
 }else if(kind==='atelier'){
  fascia('panneau-outils',5.8,-2.3,3.58,2.18,.94);
  cartridgeTray('calibres',7.15,.94,-2.92,[nickel,blend(frame,warm,.51),nickel]);
  cartridgeTray('analyseur',4.62,.94,-2.96,[blend(base,cool,.51),nickel,base]);
 }else if(kind==='bibliotheque'){
  fascia('panneau-mnemotheque',5.26,-5.9,2.62,1.06,.88);
  cartridgeTray('étui-cartouches',6.04,.88,-5.57,[base,nickel,base]);
  for(const [i,z]of [-6.8,-2.5,1.8].entries())sleeve('alcôve-'+i,-5.05,z,2.7,.14,.09,3.15,cool);
 }else if(kind==='boulangerie'){
  for(const side of [-1,1]){
   const x=side*5.8;
   fascia('vitrine-ambre-'+side,x,2.5,3.69,3.38,1.2);
   // A low ceramic apron, clear of both oven windows.
   footprint('émail-du-four-'+side,x,-6,3.58,2.18,()=>{
    for(let i=-3;i<=3;i++)r('xy',x+i*.44,.16,-4.924,.385,.17,.025,.072,i%2?frame:blend(frame,warm,.26),12);
   });
  }
 }else if(kind==='cantine'){
  fascia('carrelage-service',-5.8,-5.8,3.68,2.08,.96);
  fascia('carrelage-cuisine',5.8,-5.8,3.68,2.08,.94);
  for(const x of [-5.3,5.3])for(const z of [2.55,4.25])footprint('carafe-'+x+':'+z,x,z,.45,.44,()=>{
   r('xz',x,.812,z,.43,.42,.031,.13,base,12);
   api.cylinder?.(x,.94,z,.112,.23,[.52,.70,.63],8,12);
   api.cylinder?.(x,1.078,z,.07,.057,frame,8,12);
   api.cylinder?.(x,1.112,z,.086,.025,shade,8,12);
  });
 }else if(kind==='electronique'){
  for(const x of [-5.8,5.8])for(const z of [-.5,-6,5]){
   fascia('socle-azurite-'+x+':'+z,x,z,3.68,1.98,1.4,5);
   if(z!==5)footprint('banc-capteurs-'+x+':'+z,x,z+.40,.46,.49,()=>{
    r('xz',x,1.538,z+.40,.44,.47,.073,.09,frame,9);
    for(let j=-1;j<=1;j++)r('xz',x+j*.108,1.578,z+.40,.039,.31,.011,.019,cool,j?.32:.62);
   });
  }
 }else if(kind==='vetements'){
  for(const x of [-5.8,5.8]){
   fascia('meuble-iris-'+x,x,5.5,3.48,1.98,1);
   for(const z of [-5.5,.3])footprint('plinthe-du-portant-'+x+':'+z,x,z,3.48,1.62,()=>{
    for(const dx of [-1.56,1.56])r('xz',x+dx,.089,z,.34,.88,.035,.16,frame,9);
    r('xz',x,.047,z,2.82,1.43,.044,.47,blend(base,frame,.44),13);
   });
  }
 }else{
  for(const side of [-1,1])for(const z of [5.5,1.3,-3])for(const dx of [-1,1]){
   const x=side*5.8+dx; sleeve('socle-cinema-'+x+':'+z,x,z,1.24,1.20,.094,.27,blend(warm,[.39,.30,.36],.61));
  }
 }
 return added;
}

// Existing landing footprint and motion stay authoritative: floor art is
// flush, and the only taller additions sit directly on the safety rail.
export function premiumRoofStyle(roof){
 const z=roof?.z;
 return z>-5?{tone:'ambre',deck:[.23,.19,.16],lower:[.37,.29,.23],trace:[.99,.67,.37]}:
        z>-68?{tone:'menthe',deck:[.11,.23,.24],lower:[.21,.39,.35],trace:[.48,.91,.76]}:
        {tone:'opale',deck:[.17,.21,.32],lower:[.27,.31,.46],trace:[.51,.75,1]};
}
export function drawPremiumRoofTerrace(api,roof){
 const {x,z,height:y,w,d}=roof||{};
 if(typeof api?.box!=='function'||![x,z,y,w,d].every(Number.isFinite)||w<3.8||d<3.8)return null;
 const r=trimBuilder(api.box,api.tri,{segments:2}),{tone,deck,lower,trace}=premiumRoofStyle(roof);
 r('xz',x,y+.004,z,w-.31,d-.31,.014,.56,deck,8);
 r('xz',x,y+.013,z,w*.68,d*.57,.009,.45,lower,9);
 r('xz',x,y+.021,z,w*.63,d*.51,.006,.36,deck,8);
 // Painted rings suggest the landing area, not a new pad or destination.
 for(const side of [-1,1]){
  for(let i=0;i<4;i++){
   r('xz',x+side*w*.236,y+.026,z+(i-1.5)*d*.106,.065,d*.056,.005,.029,trace,.85);
   r('xz',x+(i-1.5)*w*.104,y+.026,z+side*d*.179,w*.059,.047,.005,.020,trace,.64);
  }
  const guardX=x+side*(w*.5-.07);
  for(const at of [-.34,0,.34]){
   r('xz',guardX,y+.956,z+at*d,.17,.34,.078,.08,lower,9);
   r('xz',guardX,y+.998,z+at*d,.088,.19,.008,.04,trace,1.22);
  }
  r('xz',x,y+.950,z+side*(d*.5-.07),w*.61,.151,.061,.072,lower,9);
 }
 return tone;
}

// All distant terrain is outside Aurora's collision and travel graph.
export function drawAuroraRidges(tri){
 const center=-35,steps=112;
 for(const [layer,radius,color] of [[0,201,[.19,.27,.37]],[1,174,[.105,.20,.26]]]){
  const profile=a=>{
   const peaks=.29*Math.sin(a*3+layer)+.21*Math.sin(a*7-1.22)+.13*Math.cos(a*13+.7)+.087*Math.sin(a*31+layer*1.42);
   const mass=.78+.24*Math.cos(a*2-.65+layer*.47);
   const r=radius+5*Math.sin(a*5+layer);
   return [Math.sin(a)*r,Math.max(8,(42+52*peaks)*mass+(1-layer)*13),center-Math.cos(a)*r];
  };
  for(let i=0;i<steps;i++){
   const a=i*Math.PI*2/steps,b=(i+1)*Math.PI*2/steps,p=profile(a),q=profile(b),mid=(a+b)/2;
   const shoulder=[(p[0]+q[0])*.46,Math.min(p[1],q[1])*.47,(p[2]+q[2]-2*center)*.46+center];
   const baseP=[p[0]*.85,-4,(p[2]-center)*.85+center],baseQ=[q[0]*.85,-4,(q[2]-center)*.85+center];
   const normal=[-Math.sin(mid)*.83,.56,Math.cos(mid)*.83];
   const lit=scale(color,1.04+.14*Math.cos(mid*4)+(q[1]-p[1])*.012);
   tri(p,q,shoulder,normal,lit,0);
   tri(p,shoulder,baseP,normal,color,0);
   tri(shoulder,q,baseQ,normal,scale(color,.83),0);
   tri(shoulder,baseQ,baseP,normal,scale(color,.91),0);
  }
 }
}

export function drawAuroraResidentialBalconies(api,building){
 const floors=[...new Set(Object.values(building?.roomFloors?.apartments||{}))].filter(f=>Number.isInteger(f)&&f>=2&&f<=building.floorCount).sort((a,b)=>a-b);
 if(!floors.length||!building.door||typeof api?.box!=='function')return [];
 const axis=Math.abs(Math.sin(building.door.yaw))>.7?'x':'z';
 const side=axis==='x'?-Math.sign(Math.sin(building.door.yaw)):Math.sign(Math.cos(building.door.yaw));
 const extent=(axis==='x'?building.w:building.d)-.7,span=(axis==='x'?building.d:building.w)-.7;
 const r=trimBuilder(api.box,api.tri,{segments:2}),style={frame:[.18,.255,.277],cool:[.15,.37,.40],warm:[1,.72,.43],base:[.26,.29,.24]};
 const place=(t,y,out)=>axis==='x'?[building.x+side*(extent/2+out),y,building.z+t]:[building.x+t,y,building.z+side*(extent/2+out)];
 const flat=(u,y,out,w,h,d,clr,m=0)=>api.box(...place(u,y,out),...(axis==='x'?[d,h,w]:[w,h,d]),clr,m);
 const results=[];
 for(const [i,floor] of floors.entries()){
  const y=Math.min(building.h-2.35,3.77+(floor-1)*3.1);
  if(y<6.7||results.some(l=>Math.abs(l.y-y)<2))continue;
  const w=Math.min(span*.55,i%2===0?4.7:3.9),u=(i%2===0?1:-1)*span*.17;
  const pos=place(u,y,1.0),depth=2.28;
  r('xz',...pos,axis==='x'?depth:w,axis==='x'?w:depth,.21,.41,style.frame,9);
  flat(u,y+.84,2.00,w*.84,.86,.055,style.cool,4);
  flat(u,y+1.31,2.03,w*.88,.073,.09,style.frame,9);
  flat(u,y-.14,1.54,w*.59,.036,.22,style.warm,1.17);
  for(const sign of [-1,1]){
   flat(u+sign*w*.426,y+.71,1.33,.075,1.13,1.38,style.frame,9);
   flat(u+sign*w*.426,y+1.31,1.34,.085,.08,1.37,style.frame,9);
  }
  // Planter and lounger share the existing decorative slab, above the door band.
  flat(u-w*.25,y+.36,.98,w*.25,.42,.64,style.base,12);
  for(let k=0;k<3;k++)api.cylinder?.(...place(u-w*.25+(k-1)*w*.066,y+.72,.98),.20,.39,[.17,.36,.28],0,6);
  flat(u+w*.22,y+.34,.97,w*.28,.22,.64,blend(style.cool,style.base,.62),13);
  results.push({floor,y});
 }
 return results;
}
