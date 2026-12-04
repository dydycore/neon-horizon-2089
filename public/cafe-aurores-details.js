// Café des Aurores drawing and geometry helpers.
// Copied from public/visite-cafe.html; no standalone player, DOM controls, or render loop.
// Source helper SHA-256: c05bb07208690826485f3bcd3eb6bd9f64480a71077f9f2f3391b475d0025738

// Café des aurores: depth-tested, unfilled glass-menu ring. Display only; no transactions.
const TAU=2*Math.PI,N=64;
const CAFE_MENU_PERIOD=72;
const CAFE_MENU_ANCHOR=Object.freeze({x:0,y:2.77,z:-2.65,radius:1.52});
const CAFE_MENU_TITLE='CAFÉ DES AURORES';
// Mirror the till in a test-checked, standalone-safe snapshot. Rows without a debit have no price.
const CAFE_MENU_PRODUCTS=Object.freeze([
 Object.freeze([['CAFÉ / INFUSION'],['EAU FILTRÉE','eau',1],['PAIN AUX CÉRÉALES','pain',2],['REPAS DU JOUR','repas',6]].map(Object.freeze)),
 Object.freeze([['CROISSANT DES AURORES','croissant_aurores',3],['BEIGNE ORBITE','beigne_orbite',4],['MUFFIN LUEUR','muffin_lueur',3],['SCONE DES AURORES','scone_aurores',3]].map(Object.freeze))
]);
const CAFE_MENU_LINES=Object.freeze(CAFE_MENU_PRODUCTS.map(rows=>Object.freeze([
 CAFE_MENU_TITLE,...rows.map(([label,id,price])=>id?label+'  '+price+' CR':label)
])));
function cafeMenuAngle(elapsedSeconds=0,reducedMotion=false){
 if(reducedMotion||!Number.isFinite(elapsedSeconds))return 0;
 return ((elapsedSeconds%CAFE_MENU_PERIOD+CAFE_MENU_PERIOD)%CAFE_MENU_PERIOD)*TAU/CAFE_MENU_PERIOD;
}
const glyph={
 A:[[0,1,.5,0],[.5,0,1,1],[.23,.58,.77,.58]],
 B:[[0,0,0,1],[0,0,.72,0],[.72,0,1,.15],[1,.15,1,.33],[1,.33,.76,.48],[.76,.48,0,.48],[.76,.48,1,.63],[1,.63,1,.83],[1,.83,.74,1],[.74,1,0,1]],
 C:[[1,.13,.79,0],[.79,0,.22,0],[.22,0,0,.20],[0,.20,0,.80],[0,.80,.22,1],[.22,1,.79,1],[.79,1,1,.87]],
 D:[[0,1,0,0],[0,0,.65,0],[.65,0,1,.22],[1,.22,1,.78],[1,.78,.65,1],[.65,1,0,1]],
 E:[[1,0,0,0],[0,0,0,1],[0,.48,.83,.48],[0,1,1,1]],
 F:[[0,1,0,0],[0,0,1,0],[0,.48,.83,.48]],
 G:[[1,.16,.82,0],[.82,0,.22,0],[.22,0,0,.20],[0,.20,0,.80],[0,.80,.22,1],[.22,1,.80,1],[.80,1,1,.80],[1,.80,1,.55],[1,.55,.58,.55]],
 I:[[.5,0,.5,1]],
 J:[[0,0,1,0],[.73,0,.73,.8],[.73,.8,.52,1],[.52,1,.19,1],[.19,1,0,.82]],
 L:[[0,0,0,1],[0,1,1,1]],
 M:[[0,1,0,0],[0,0,.5,.58],[.5,.58,1,0],[1,0,1,1]],
 N:[[0,1,0,0],[0,0,1,1],[1,1,1,0]],
 O:[[.20,0,.80,0],[.80,0,1,.20],[1,.20,1,.80],[1,.80,.80,1],[.80,1,.20,1],[.20,1,0,.80],[0,.80,0,.20],[0,.20,.20,0]],
 P:[[0,1,0,0],[0,0,.79,0],[.79,0,1,.15],[1,.15,1,.37],[1,.37,.79,.52],[.79,.52,0,.52]],
 R:[[0,1,0,0],[0,0,.79,0],[.79,0,1,.15],[1,.15,1,.37],[1,.37,.79,.52],[.79,.52,0,.52],[.52,.52,1,1]],
 S:[[1,.12,.77,0],[.77,0,.18,0],[.18,0,0,.14],[0,.14,0,.34],[0,.34,.22,.48],[.22,.48,.78,.52],[.78,.52,1,.68],[1,.68,1,.86],[1,.86,.81,1],[.81,1,.20,1],[.20,1,0,.88]],
 T:[[0,0,1,0],[.5,0,.5,1]],
 X:[[0,0,1,1],[1,0,0,1]],
 ' ':[],
 '1':[[.23,.24,.52,0],[.52,0,.52,1],[.15,1,.87,1]],
 '2':[[.04,.23,.23,0],[.23,0,.77,0],[.77,0,.98,.22],[.98,.22,.89,.40],[.89,.40,.04,1],[.04,1,.99,1]],
 '3':[[.08,0,.92,0],[.92,0,.56,.49],[.56,.49,.90,.59],[.90,.59,1,.78],[1,.78,.76,1],[.76,1,.20,1],[.20,1,.02,.84]],
 '4':[[.66,1,.66,0],[.66,0,0,.69],[0,.69,1,.69]],
 '6':[[.90,.10,.69,0],[.69,0,.28,0],[.28,0,.07,.25],[.07,.25,.07,.78],[.07,.78,.27,1],[.27,1,.76,1],[.76,1,.97,.79],[.97,.79,.97,.65],[.97,.65,.76,.48],[.76,.48,.30,.48],[.30,.48,.07,.64]],
 '/':[[0,1,1,0]],
 U:[[0,0,0,.80],[0,.80,.20,1],[.20,1,.80,1],[.80,1,1,.80],[1,.80,1,0]]
};
glyph['É']=[...glyph.E,[.39,-.16,.66,-.36]];
const pale=[.56,.99,.94],filament=[.16,.44,.46],still=[.11,.33,.34];
const titlePale=[.76,1,.96],pricePale=[.69,.99,1];
function strokeQuad(x1,y1,x2,y2,rib){
 const d=Math.hypot(x2-x1,y2-y1),u=(y2-y1)*rib/d,v=(x1-x2)*rib/d;
 return [[x1+u,y1+v],[x1-u,y1-v],[x2-u,y2-v],[x2+u,y2+v]];
}
function drawWordStrokes(word,line,role,center=0){
 const title=role==='title',price=role==='price';
 const height=title?.105:price?.074:.080,width=title?.083:price?.053:.066;
 const advance=title?.105:price?.064:.079;
 const top=title?.193:.051-(line-1)*.102;
 return Array.from(word).flatMap((letter,i)=>glyph[letter].map(([a,b,c,d])=>{
  const s=center+(i-(word.length-1)*.5)*advance;
  return [strokeQuad(s+(a-.5)*width,top-b*height,s+(c-.5)*width,top-d*height,title?.008:price?.0067:.0065),role];
 }));
}
const panels=CAFE_MENU_PRODUCTS.map(rows=>[
 ...drawWordStrokes(CAFE_MENU_TITLE,0,'title'),
 ...rows.flatMap(([label,id,price],i)=>[
  ...drawWordStrokes(label,i+1,'item',id?-.17:0),
  ...(id?drawWordStrokes(price+' CR',i+1,'price',.87):[])
 ])
]);
function quad(tri,p,q,r,s,n,color,m=.75){
 tri(p,q,r,n,color,m);tri(p,r,s,n,color,m);
}
function drawCafeMenuRing({tri}={}, {x,y,z,radius=1.60}={}, {elapsedSeconds=0,reducedMotion=false,eye}={}){
 if(typeof tri!=='function'||![x,y,z,radius].every(Number.isFinite)||radius<1.1)return 0;
 let count=0;
 const record=(...args)=>{tri(...args);count++;};
 const point=(a,t,r=radius)=>[x+Math.cos(a)*r,y+t,z+Math.sin(a)*r];
 const angle=cafeMenuAngle(elapsedSeconds,reducedMotion)+Math.PI/2;
 // Two hairlines only. The empty space between them stays fully transparent.
 for(let i=0;i<N;i++){
  const a=i/N*TAU,b=(i+1)/N*TAU,m=(a+b)*.5,n=[Math.cos(m),0,Math.sin(m)];
  for(const h of [-.348,.260]){
   quad(record,point(a,h+.006),point(b,h+.006),point(b,h-.006),point(a,h-.006),n,filament,.28);
  }
 }
 for(let i=0;i<4;i++){
  const a=angle+i*TAU/4,n=[Math.cos(a),0,Math.sin(a)];
  // Omit far facing-away labels to avoid mirrored text through the empty ring.
  if(Number.isFinite(eye?.[0])&&Number.isFinite(eye?.[2])&&(eye[0]-x)*n[0]+(eye[2]-z)*n[2]<=radius*.84)continue;
  // Negative tangent makes the letters read left-to-right from outside at every angle.
  const toPoint=([u,v])=>point(a-u/radius,v,radius+.011);
  for(const [[q0,q1,q2,q3],role] of panels[i%panels.length])quad(record,toPoint(q0),toPoint(q3),toPoint(q2),toPoint(q1),n,role==='title'?titlePale:role==='price'?pricePale:pale,role==='title'?1.36:role==='price'?1.24:1.18);
  for(const u of [-.907,.907]){
   const p=toPoint([u-.019,.132]),q=toPoint([u+.019,.132]),r=toPoint([u+.019,.102]),s=toPoint([u-.019,.102]);
   quad(record,p,s,r,q,n,still,.18);
  }
 }
 return count;
}

// Static graphite rack. The two heads emit the transparent ring across an air gap,
// with no tripod in the counter and no solid mesh behind the lettering.
function drawCafeMenuSupport({tri,cylinder},ceiling){
 if(typeof tri!=='function'||typeof cylinder!=='function'||!(ceiling>3.48))return;
 const {x,y,z,radius}=CAFE_MENU_ANCHOR;
 const baseZ=z+.26,hub=y+.59,top=y+.40;
 const dark=[.11,.17,.18],skin=[.13,.22,.24],satin=[.29,.39,.41];
 cylinder(x,ceiling-.021,baseZ,.177,.042,dark,48,24);
 cylinder(x,ceiling-.052,baseZ,.133,.027,satin,48,20);
 cylinder(x,(ceiling-.064+hub)*.5,baseZ,.043,ceiling-.064-hub,skin,48,16);
 cylinder(x,hub+.013,baseZ,.144,.090,dark,48,20);
 cylinder(x,hub-.039,baseZ,.102,.018,satin,48,16);
 for(const side of [-1,1]){
  const angle=.43,reach=radius;
  const endX=x+side*reach*Math.cos(angle),endZ=z+reach*Math.sin(angle);
  const dx=endX-x,dz=endZ-baseZ,L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L;
  const segments=10,sides=8;
  function section(i,j){
   const t=i/segments,p=j/sides*TAU;
   const fall=(hub-top)*t*t*t,gradient=3*(hub-top)*t*t/L;
   const inv=1/Math.hypot(1,gradient),cp=Math.cos(p),sp=Math.sin(p);
   const n=[-uz*cp+ux*gradient*inv*sp,inv*sp,ux*cp+uz*gradient*inv*sp];
   const width=.033-.011*t;
   return [[x+dx*t+n[0]*width,hub-fall+n[1]*width,baseZ+dz*t+n[2]*width],n];
  }
  for(let i=0;i<segments;i++)for(let j=0;j<sides;j++){
   const [a,na]=section(i,j),[b,nb]=section(i+1,j),[c,nc]=section(i+1,j+1),[d,nd]=section(i,j+1);
   const n=na.map((v,k)=>v+nb[k]+nc[k]+nd[k]),length=Math.hypot(...n);
   const normal=n.map(v=>v/length); 
   tri(a,b,c,normal,skin,48);tri(a,c,d,normal,skin,48);
  }
  cylinder(endX,top+.002,endZ,.079,.039,dark,48,20);
  cylinder(endX,top-.023,endZ,.064,.018,satin,48,20);
  cylinder(endX,top-.039,endZ,.048,.016,[.12,.29,.31],48,18);
  cylinder(endX,top-.049,endZ,.033,.007,[.47,.94,.88],.80,20);
 }
}

const {CAFE_ENTRANCE,createCafeEntranceState,stepCafeEntrance,cafeEntranceCanCross,drawCafeEntranceLeaf,createCafeDoorAudio}=(()=>{// Café des Aurores only. Distances are in the authored room's local metres.
const CAFE_ENTRANCE = Object.freeze({
  halfOpening: 1.65, zInset: .155, leafWidth: 1.611, leafHeight: 2.81,
  travel: 1.565, triggerZ: 2.75, releaseZ: 3.05, triggerX: 2.05,
  openSeconds: .52, closeSeconds: .68, holdSeconds: 1.05, actorRadius: .23,
});
const E = CAFE_ENTRANCE;
const clamp = (n, a=0, b=1) => Math.max(a, Math.min(b,n));
const finite = (n,fallback=0) => Number.isFinite(n)?n:fallback;
const cafeDoorZ = depth => depth/2 - E.zInset;
function createCafeEntranceState(openness = 0) {
  return {phase:clamp(finite(openness)), hold:0, target:false, cue:null};
}
function cafeLeafCenter(side, phase) {
  const p=clamp(finite(phase)), smooth=p*p*(3-2*p);
  return side * (E.leafWidth/2 + .007 + smooth * E.travel);
}
function stepCafeEntrance(state, {x, z, depth, dt, reducedMotion = false} = {}) {
  // Cap stalled frames; closing is not allowed across an occupied threshold.
  if (![x,z,depth].every(Number.isFinite) || depth<=0) return {...state,cue:null};
  const previous=Boolean(state?.target), step=clamp(finite(dt),0, .1), dz=Math.abs(z-cafeDoorZ(depth));
  const near=Math.abs(x)<E.triggerX && dz <= (previous ? E.releaseZ : E.triggerZ);
  const occupied=Math.abs(x)<=E.halfOpening+E.actorRadius && dz<=.40;
  const hold=near||occupied?E.holdSeconds:Math.max(0,finite(state?.hold)-step);
  const target=near||occupied||hold>0;
  const phase=reducedMotion?Number(target):clamp(finite(state?.phase)+(target?step/E.openSeconds:-step/E.closeSeconds));
  return {phase,hold,target,cue:target!==previous?(target?'open':'close'):null};
}
function cafeEntranceBlocks(x,z,depth,phase,radius=E.actorRadius) {
  if (![x,z,depth,phase,radius].every(Number.isFinite)) return true;
  const rr=clamp(radius,.0,.65);
  if (Math.abs(z-cafeDoorZ(depth))>.045+rr) return false;
  if (Math.abs(x)>E.halfOpening-rr) return true;
  const inner=cafeLeafCenter(1,phase)-E.leafWidth/2;
  return Math.abs(x)+rr>inner;
}
function cafeEntranceCanCross(from,to,depth,phase,radius=E.actorRadius) {
  // Swept check, including movement along a door frame: no tunneling.
  if (!from||!to||![from.x,from.z,to.x,to.z,depth,phase,radius].every(Number.isFinite)) return false;
  const z0=cafeDoorZ(depth), pad=.045+clamp(radius,.0,.65);
  const dz=to.z-from.z;
  if (Math.abs(dz)<1e-8) return Math.abs(from.z-z0)>pad ||
    !cafeEntranceBlocks(to.x,tp(from.z,z0,pad),depth,phase,radius);
  const a=(z0-pad-from.z)/dz,b=(z0+pad-from.z)/dz;
  const begin=Math.max(0,Math.min(a,b)),end=Math.min(1,Math.max(a,b));
  if (begin>end) return true;
  for (const t of [begin,end]){
    const x=from.x+t*(to.x-from.x);
    if(cafeEntranceBlocks(x,tp(from.z+t*dz,z0,pad),depth,phase,radius))return false;
  }
  return true;
}
function tp(z,z0,pad){return clamp(z,z0-pad+1e-8,z0+pad-1e-8);}

const COLORS = {dark:[.105,.173,.188], metal:[.35,.48,.49], core:[.166,.245,.255], teal:[.31,.62,.55], line:[.57,.76,.72]};
/** Draw one leaf in real room coordinates; glassBox is a separate transparent pass. */
function drawCafeEntranceLeaf({box,glassBox}, {side,phase=0,depth, local=false}={}) {
  if(![-1,1].includes(side)||typeof box!=='function'||!Number.isFinite(depth))return false;
  const x=local?0:cafeLeafCenter(side,phase), z=local?0:cafeDoorZ(depth);
  const w=E.leafWidth,h=E.leafHeight;
  const b=(dx,y,dz,bw,bh,bd,c,m=48)=>box(x+dx,y,z+dz,bw,bh,bd,c,m);
  for(const edge of [-1,1]){
    const dx=edge*(w/2-.039);
    b(dx,1.42,0,.078,h,.089,COLORS.dark);
    b(dx,1.42,.045,.022,h-.025,.012,COLORS.metal);
    b(dx,1.42,-.045,.022,h-.025,.012,COLORS.metal);
  }
  b(0,.081,0,w,.119,.094,COLORS.dark);
  b(0,h-.019,0,w,.124,.094,COLORS.dark);
  for(const face of [-1,1]){
    b(0,.096,face*.048,w-.066,.022,.010,COLORS.metal);
    b(0,h-.038,face*.048,w-.066,.025,.010,COLORS.metal);
    // Thin full-width safety marks remain visibly distinct from the glazing.
    for(let i=-2;i<=2;i++){
      b(i*.233,1.17,face*.021,.124,.026,.003,COLORS.line,48);
      b(i*.233,1.151,face*.022,.054,.008,.003,COLORS.teal,48);
    }
  }
  // Fine luminous traces are anchored to each leaf and slide with the glass.
  for(const face of [-1,1])for(const j of [0,1,2]){
    const line=[.39,.68,.60],dot=[.83,.59,.36],edge=side*(w/2-.104);
    const y=2.48-.123*j,trace=.21+.10*j;
    b(edge-side*trace/2,y,face*.021,trace,.009,.003,line,.68);
    b(edge-side*trace,y-.047,face*.021,.008,.096,.003,line,.59);
    b(edge-side*(trace+.08),y-.094,face*.022,.159,.008,.003,dot,.54);
    b(edge-side*(trace+.166),y-.094,face*.023,.020,.018,.003,line,.87);
  }
  const seam=-side*(w/2-.043);
  b(seam,1.44,0,.031,2.46,.094,COLORS.core);
  // Transmissive pane: actual alpha blending, no background-colored impostor.
  if(typeof glassBox==='function'){
    glassBox(x,1.419,z,w-.144,2.575,.009,[.34,.59,.59],.137,0);
  }
  return true;
}
function drawCafeEntranceSill({box}, depth){
  if(typeof box!=='function'||!Number.isFinite(depth))return false;
  const z=cafeDoorZ(depth);
  box(0,.018,z,3.27,.017,.154,COLORS.metal,48);
  for(const dz of [-.033,.033])box(0,.027,z+dz,3.21,.004,.013,COLORS.dark,48);
  return true;
}
// Local landing for the standalone walkable visit; permanent shell geometry
// and player limits stay the host's responsibility.
const CAFE_APRON=Object.freeze({halfWidth:3.05, depth:3.45, playerRadius:.23});
function cafeApronCanStand(x,z,depth,radius=CAFE_APRON.playerRadius){
  const r=clamp(finite(radius,.23),.0,.65);
  return [x,z,depth].every(Number.isFinite)&&Math.abs(x)<=CAFE_APRON.halfWidth-r&&
    z>=depth/2-r&&z<=depth/2+CAFE_APRON.depth-r;
}
function drawCafeEntranceApron({box},depth){
  if(typeof box!=='function'||!Number.isFinite(depth))return false;
  const face=depth/2,T=CAFE_APRON,tray=[.19,.215,.225],ceramic=[.27,.296,.306],line=[.178,.236,.238],sand=[.61,.50,.32];
  box(0,-.073,face+T.depth/2,T.halfWidth*2,.145,T.depth,tray,7);
  // Fine paved divisions near the curb; the crossing line remains flush.
  for(let lane=-2;lane<=2;lane++)for(let row=0;row<3;row++){
    box(lane*1.19,.007,face+(row+.5)*1.14,1.172,.010,1.12,ceramic,7);
  }
  for(const side of [-1,1]){
    box(side*3.01,.02,face+1.70,.099,.025,3.34,line,48);
    for(const z of [.68,2.65])box(side*2.73,.021,face+z,.12,.011,.24,sand,48);
  }
  box(0,.019,face+3.38,5.9,.017,.09,line,48);
  return true;
}
function cafeDoorSoundBuffer(direction='open', sampleRate=22050){
  // Authored muted mechanical soft roll and end stop, no third-party asset.
  if(direction==='step'){
    const sr=Math.max(1000,finite(sampleRate,22050)), samples=new Float32Array(Math.ceil(sr*.138));
    let seed=3953,color=0;
    for(let i=0;i<samples.length;i++){
      const t=i/sr;seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      color+=((seed/2147483648-1)-color)*.17;
      const env=Math.min(1,t/.008)*Math.exp(-t*39)*(1-t/.138);
      samples[i]=(.17*color+.078*Math.sin(t*378)+.031*Math.sin(t*871))*env;
    }
    return samples;
  }
  if(!['open','close'].includes(direction))return null;
  const sr=Math.max(1000,finite(sampleRate,22050)), seconds=direction==='open'?.49:.58;
  const result=new Float32Array(Math.ceil(sr*seconds));
  let seed=direction==='open'?8231:9309, smooth=0, ph=0;
  for(let i=0;i<result.length;i++){
    const t=i/sr,f=t/seconds,env=Math.sin(Math.PI*f)**1.65;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    smooth+=((seed/2147483648-1)-smooth)*.074;
    const drift=direction==='open' ? 1 : .82;
    ph+=2*Math.PI*(65+27*Math.sin(Math.PI*f))*drift/sr;
    const stop=Math.exp(-((f-.845)**2)/.0009);
    result[i]=env*(.17*smooth+.031*Math.sin(ph)+.016*Math.sin(ph*2.03))+.019*stop*Math.sin(2*Math.PI*110*t);
  }
  result[0]=result[result.length-1]=0;
  return result;
}
function createCafeDoorAudio({AudioContext=globalThis.AudioContext||globalThis.webkitAudioContext,volume=.38}={}){
  let context=null, source=null, level=null, muted=false;
  const cache=new Map();
  const unlock=async()=>{
    if(!AudioContext||muted)return false;
    try{ context??=new AudioContext(); if(context.state==='suspended')await context.resume();return context.state==='running';}
    catch{return false;}
  };
  function stop(){ try{source?.stop();}catch{} source=null; }
  function setMuted(on){muted=Boolean(on); if(muted)stop();}
  function play(direction){
    if(muted||context?.state!=='running'||!['open','close','step'].includes(direction))return false;
    stop();
    if(!cache.has(direction)){
      const pcm=cafeDoorSoundBuffer(direction,context.sampleRate),buffer=context.createBuffer(1,pcm.length,context.sampleRate);
      buffer.getChannelData(0).set(pcm);cache.set(direction,buffer);
    }
    source=context.createBufferSource();level=context.createGain();level.gain.value=clamp(finite(volume,.38));
    source.buffer=cache.get(direction);source.connect(level);level.connect(context.destination);
    const s=source,g=level;s.onended=()=>{s.disconnect();g.disconnect();if(source===s)source=null;};source.start();return true;
  }
  function dispose(){stop();cache.clear();context?.close?.().catch(()=>{});context=null;}
  return {unlock,play,setMuted,dispose};
}

return {CAFE_ENTRANCE,createCafeEntranceState,stepCafeEntrance,cafeEntranceCanCross,drawCafeEntranceLeaf,createCafeDoorAudio};})();
const {cafeWcDoorColliders,drawCafeWcDoor}=(()=>{
const slideHinge=(door,progress)=>door.hingeX-(door.leafWidth+.095)*Math.max(0,Math.min(1,Number.isFinite(progress)?progress:0));

function cafeWcDoorColliders(door,progress=0){
 if(!door||!Number.isFinite(door.hingeX))return [];
 const n=6,span=door.leafWidth/n,d=door.leafDepth,hinge=slideHinge(door,progress);
 return Array.from({length:n},(_,i)=>({x:hinge-span*(i+.5),z:door.z,w:span,d}));
}
const CAFE_WC_WIDTH=3.28,CAFE_WC_DEPTH=3.51;
function drawCafeWcLiner(api,liner){
 if(!liner)return;
 const {left,right,rear,front,doorLo,doorHi,height,radius,color,outer,screen}=liner;
 const y0=.0251,steps=9,cove=.083,path=[];
 if(typeof api?.tri!=='function'){
  api?.box?.((left+right)*.5,y0-.004,(rear+front)*.5,right-left-.11,.008,front-rear-.11,color,59);
  return;
 }
 const add=(x,z,nx,nz)=>{
  const p=path.at(-1);
  if(!p||Math.hypot(x-p.x,z-p.z)>.00001)path.push({x,z,nx,nz});
 };
 const turn=(cx,cz,r,angle)=>{
  for(let i=0;i<=steps;i++){
   const a=angle+Math.PI*.5*i/steps,co=Math.cos(a),si=Math.sin(a);
   add(cx+r*co,cz+r*si,-co,-si);
  }
 };
 const frontRight=Math.min(.12,(right-doorHi)*.75);
 add(doorLo,front,0,-1);
 turn(left+radius,front-radius,radius,Math.PI*.5);
 turn(left+radius,rear+radius,radius,Math.PI);
 turn(right-radius,rear+radius,radius,Math.PI*1.5);
 turn(right-frontRight,front-frontRight,frontRight,0);
 add(doorHi,front,0,-1);
 const point=(p,y,move=0)=>[p.x+p.nx*move,y,p.z+p.nz*move];
 function quad(a,b,c,d,na,nb,nc,nd,tint=color,m=59){
  const u=b.map((v,i)=>v-a[i]),v=c.map((w,i)=>w-a[i]);
  const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  if(cross.reduce((sum,x,i)=>sum+x*na[i],0)<0){
   api.tri(a,c,b,[na,nc,nb],tint,m);api.tri(a,d,c,[na,nd,nc],tint,m);
  }else{api.tri(a,b,c,[na,nb,nc],tint,m);api.tri(a,c,d,[na,nc,nd],tint,m);}
 }
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],na=[a.nx,0,a.nz],nb=[b.nx,0,b.nz];
  quad(point(a,y0+cove),point(b,y0+cove),point(b,height-cove),point(a,height-cove),na,nb,nb,na);
  for(const sign of [1,-1])for(let j=0;j<6;j++){
   const base=sign>0?y0:height;
   const t0=j*Math.PI/12,t1=(j+1)*Math.PI/12;
   const pos=(p,t)=>point(p,base+sign*cove*(1-Math.cos(t)),cove*(1-Math.sin(t)));
   const norm=(p,t)=>[p.nx*Math.sin(t),sign*Math.cos(t),p.nz*Math.sin(t)];
   quad(pos(a,t0),pos(b,t0),pos(b,t1),pos(a,t1),norm(a,t0),norm(b,t0),norm(b,t1),norm(a,t1));
  }
 }
 // An uninterrupted recess follows the actual moulded plan. Its final
 // straight piece closes the loop above the door lintel, not over the leaf.
 for(let i=0;i<path.length;i++){
  const a=path[i],b=path[(i+1)%path.length],na=[a.nx,0,a.nz],nb=[b.nx,0,b.nz],y=height-.14;
  quad(point(a,y-.013,.006),point(b,y-.013,.006),point(b,y+.013,.006),point(a,y+.013,.006),na,nb,nb,na,[.276,.107,.050],48);
  quad(point(a,y-.005,.010),point(b,y-.005,.010),point(b,y+.005,.010),point(a,y+.005,.010),na,nb,nb,na,[1,.342,.075],1.10);
 }
 // The floor uses the exact same border vertices and upward normals as the
 // cove. No overlapping rectangular slab or differently shaded edge.
 const up=[0,1,0],center=[(left+right)*.5,y0,(rear+front)*.5];
 for(let i=0;i<path.length;i++){
  const a=point(path[i],y0,cove),b=point(path[(i+1)%path.length],y0,cove);
  api.tri(center,b,a,[up,up,up],color,59);
 }
 // Rounded edges leave the square plan readable on its exterior, and the screen
 // has a softly moulded open edge inside the passage instead of a square blade.
 function cap(cx,cz,r,height,start,end,tint,m){
  for(let j=0;j<16;j++){
   const a=start+(end-start)*j/16,b=start+(end-start)*(j+1)/16;
   const at=(p,y)=>[cx+r*Math.cos(p),y,cz+r*Math.sin(p)],normal=p=>[Math.cos(p),0,Math.sin(p)];
   quad(at(a,y0),at(b,y0),at(b,height),at(a,height),normal(a),normal(b),normal(b),normal(a),tint,m);
  }
 }
 if(outer)cap(outer.x,outer.z,outer.r,outer.h,Math.PI*.5,Math.PI,outer.color,62);
 if(screen)cap(screen.x,screen.z,screen.r,screen.h,Math.PI*.5,Math.PI*1.5,color,59);
}
function drawCafeWcDoor(api,door,progress=0,{opaque=true}={}){
 if(!door||!Number.isFinite(door.hingeX))return;
 const hinge=slideHinge(door,progress),c=1,s=0,w=door.leafWidth,d=door.leafDepth,h=door.height-.058;
 const edge=[.175,.213,.247],metal=[.53,.60,.655],brushed=60.4;
 const point=(u,y,v)=>[hinge-u,y,door.z-v];
 function cuboid(u,y,v,b,h,d,col,m){
  if(typeof api?.tri!=='function'){
   if(typeof api?.box!=='function')return;
   const [x,Y,z]=point(u,y,v);
   api.box(x,Y,z,b*Math.abs(c)+d*Math.abs(s),h,b*Math.abs(s)+d*Math.abs(c),col,m);
   return;
  }
  const verts=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(([a,g,k])=>point(u+a*b/2,y+g*h/2,v+k*d/2));
  const faces=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]];
  for(const [a,b,c,d] of faces){
   const A=verts[a],B=verts[b],C=verts[c],D=verts[d],p=B.map((n,k)=>n-A[k]),q=C.map((n,k)=>n-A[k]);
   const n=[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],l=Math.hypot(...n)||1,N=n.map(x=>x/l);
   api.tri(A,B,C,N,col,m);api.tri(A,C,D,N,col,m);
  }
 }
 if(opaque){
  cuboid(w/2,h/2+.028,0,w,h,d,edge,brushed);
 } else {
  const frame=.061;
  for(const u of [frame/2,w-frame/2])cuboid(u,h/2+.028,0,frame,h,d,[.38,.65,.69],brushed);
  for(const y of [frame/2+.028,h-frame/2+.028])cuboid(w/2,y,0,w,frame,d,[.57,.63,.82],brushed);
  api?.glassBox?.(hinge-w/2,h/2+.028,door.z,w-2*frame,h-2*frame,.009,[.34,.77,.75],.137);
 }
 for(const sign of [-1,1]){
  if(opaque)cuboid(w/2,h/2+.031,sign*(d/2+.002),w-.044,h-.040,.008,sign>0?[.311,.379,.429]:[.418,.486,.546],brushed);
  cuboid(w-.132,1.095,sign*(d/2+.014),.064,.186,.025,edge,brushed);
  cuboid(w-.130,1.095,sign*(d/2+.036),.031,.134,.035,metal,brushed);
  cuboid(w-.173,1.112,sign*(d/2+.011),.026,.078,.022,[.115,.162,.172],48);
  cuboid(w-.173,1.112,sign*(d/2+.023),.013,.041,.009,[.18,.78,.72],.76);
 }
}
function drawCafeMixedBadge(api,b){
 if(!b||typeof api.tri!=='function')return;
 const N=[0,0,1],ink=[.72,.84,.82],rule=[.30,.42,.445];
 const pt=([x,y])=>[b.x+x,b.y+y,b.z];
 const tri=(a,c,d,col=ink,m=.37)=>api.tri(pt(a),pt(c),pt(d),N,col,m);
 const face=(a,b,c,d,col,m)=>{tri(a,b,c,col,m);tri(a,c,d,col,m);};
 const rect=(x,y,w,h,col,m)=>face([x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2],col,m);
 for(const [x,skirt] of [[-.064,true],[.064,false]]){
  for(let i=0;i<20;i++){
   const a=i*TAU/20,t=(i+1)*TAU/20;
   tri([x,.071],[x+.015*Math.cos(a),.071+.015*Math.sin(a)],[x+.015*Math.cos(t),.071+.015*Math.sin(t)]);
  }
  const foot=skirt?-.070:-.053;
  for(const k of [-1,1]){
   rect(x+k*.011,foot,.012,skirt?.047:.079);
   face([x+k*.022,.046],[x+k*.033,.044],[x+k*.049,-.015],[x+k*.038,-.018]);
  }
  if(skirt)face([x-.038,-.047],[x+.038,-.047],[x+.020,.047],[x-.020,.047]);
  else rect(x,.009,.047,.083);
 }
 rect(0,.005,.005,.171,rule,.27);
}

function drawCafeWcMirror(api,f){
 if(!f||typeof api.tri!=='function')return;
 const orange=[.98,.330,.041],mirror=[.57,.65,.69],path=[],rad=.249,stem=.213,r=.049,d=.052,z0=f.z+.047;
 function sample(x,y,nx,ny){path.push({x,y,nx,ny});}
 for(let i=0;i<6;i++)sample(rad,-stem+2*stem*i/6,1,0);
 for(let i=0;i<24;i++){const a=Math.PI*i/24;sample(rad*Math.cos(a),stem+rad*Math.sin(a),Math.cos(a),Math.sin(a));}
 for(let i=0;i<6;i++)sample(-rad,stem-2*stem*i/6,-1,0);
 for(let i=0;i<24;i++){const a=Math.PI+Math.PI*i/24;sample(rad*Math.cos(a),-stem+rad*Math.sin(a),Math.cos(a),Math.sin(a));}
 const tube=(p,a)=>{
  const B=Math.cos(a),D=Math.sin(a),len=Math.hypot(B/r,D/d);
  return {p:[f.x+p.x+r*B*p.nx,f.y+p.y+r*B*p.ny,z0+D*d],n:[B*p.nx/(r*len),B*p.ny/(r*len),D/(d*len)]};
 };
 const inset=p=>[f.x+p.x-(r-.008)*p.nx,f.y+p.y-(r-.008)*p.ny,z0+.010];
 const center=[f.x,f.y,z0+.010];
 for(let i=0;i<path.length;i++){
  const a=path[i],b=path[(i+1)%path.length];
  for(let j=0;j<12;j++){
   const A=tube(a,j*Math.PI/6),B=tube(b,j*Math.PI/6),C=tube(b,(j+1)*Math.PI/6),D=tube(a,(j+1)*Math.PI/6);
   api.tri(A.p,B.p,C.p,[A.n,B.n,C.n],orange,59);api.tri(A.p,C.p,D.p,[A.n,C.n,D.n],orange,59);
  }
  // Hairline diffuser set into the existing tube, following the exact
  // inner shoulder silhouette without increasing the mirror dimensions.
  const lightAt=(p,t)=>{const Q=tube(p,t);return Q.p.map((v,i)=>v+Q.n[i]*.0015);};
  const A=lightAt(a,2.276),B=lightAt(b,2.276),C=lightAt(b,2.350),D=lightAt(a,2.350);
  api.tri(A,B,C,[0,0,1],[1,.359,.088],.93);api.tri(A,C,D,[0,0,1],[1,.359,.088],.93);
  api.tri(center,inset(a),inset(b),[0,0,1],mirror,59.4);
 }
}

return {cafeWcDoorColliders,drawCafeWcDoor};})();
const {drawCafeFrontBirds}=(()=>{// Two stylized swifts beyond the front glazing. Decorative geometry only.
const TAU=Math.PI*2,DAY_START=345,DAY_END=1185;
const mul=(p,s)=>p.map(x=>x*s);
const mix=(a,b,f)=>a+(b-a)*f;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=v=>mul(v,1/(Math.hypot(...v)||1));
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const skins=[
 {back:[.21,.26,.31],breast:[.68,.646,.54],wing:[.19,.24,.29],feather:[.116,.152,.19],bill:[.18,.15,.13]},
 {back:[.27,.31,.34],breast:[.72,.69,.59],wing:[.24,.285,.32],feather:[.14,.18,.21],bill:[.19,.16,.12]}
];
const fan=[[[.30,.018,.055],[.442,.016,-.009],[.33,.010,-.085]],[[.28,.015,.016],[.397,.012,-.076],[.278,.008,-.116]],[[.224,.012,-.021],[.337,.01,-.126],[.224,.008,-.135]],[[.174,.007,-.041],[.271,.006,-.153],[.153,.004,-.127]]];
const band=[[-.176,.009,.013],[-.127,.039,.039],[-.04,.056,.055],[.063,.054,.058],[.119,.042,.051],[.165,.038,.043],[.197,.023,.031],[.207,.005,.010]];
function cafeFrontBirdFrames({entrance,seconds=0,reducedMotion=false,minute=720}={}){
 if(!Number.isFinite(entrance?.z)||!Number.isFinite(minute)||!Number.isFinite(seconds))return [];
 const m=(minute%1440+1440)%1440;
 if(m<DAY_START||m>=DAY_END)return [];
 const s=reducedMotion?2.5:seconds;
 return skins.map((_,i)=>{
  const a=s*(i?.362:.398)+(i?2.49:.54),vx=Math.cos(a),vz=-Math.sin(a);
  const flap=reducedMotion?.09:Math.sin(s*TAU*(i?2.77:2.86)+i*.93)*mix(.22,.61,.5+.5*Math.sin(s*.82+i*1.42))+.07;
  return {i,x:(i?1.8:2.40)*Math.sin(a)+(i?.46:-.40),y:2.04+i*.14+.23*Math.sin(a*2+i*.7),
   z:entrance.z+2.19+.54*Math.cos(a)+i*.51,heading:Math.atan2(vx*(i?1.8:2.4),vz*.54),
   roll:reducedMotion?0:.24*Math.sin(a),pitch:reducedMotion?0:.09*Math.cos(a*2),flap,tail:.09*Math.sin(a+i)};
 });
}
function bird(tri,f){
 const P=skins[f.i],scale=f.i?.94:1,c=Math.cos(f.heading),s=Math.sin(f.heading),cr=Math.cos(f.roll),sr=Math.sin(f.roll),cp=Math.cos(f.pitch),sp=Math.sin(f.pitch);
 const world=([x0,y0,z0])=>{
  const y=y0*cp-z0*sp,z=y0*sp+z0*cp,x=x0*cr-y*sr;
  return [f.x+scale*(x*c+z*s),f.y+scale*(x0*sr+y*cr),f.z+scale*(-x*s+z*c)];
 };
 let count=0;
 function face(a,b,c,color){
  const p=world(a),q=world(b),r=world(c);
  const d=cross(sub(q,p),sub(r,p));
  if(Math.hypot(...d)<1e-8)return;
  tri(p,q,r,norm(d),color,0);count++;
 }
 const sweep=band.map(([z,r,h])=>Array.from({length:10},(_,i)=>{
  const a=i*TAU/10;return [Math.cos(a)*r,Math.sin(a)*h,z];
 }));
 for(let j=0;j<sweep.length-1;j++)for(let k=0;k<10;k++){
  const a=sweep[j][k],b=sweep[j][(k+1)%10],u=sweep[j+1][k],v=sweep[j+1][(k+1)%10];
  const color=k>=5&&j>=1&&j<=5?P.breast:P.back;
  face(a,b,u,color);face(b,v,u,color);
 }
 const tip=[0,-.008,.241];
 face([-.018,-.012,.19],[0,.018,.193],tip,P.bill);
 face([0,.018,.193],[.018,-.012,.19],tip,P.bill);
 face([.018,-.012,.19],[-.018,-.012,.19],tip,P.bill);
 for(const h of [-1,1]){
  // Small eye with dark pupil and top glint sized for the stylized scale.
  const x=.031*h,eye=[[x,.018,.147],[x+.004*h,.018,.170],[x+.005*h,.035,.165],[x,.035,.148]];
  face(eye[0],eye[1],eye[2],[.029,.035,.037]);face(eye[0],eye[2],eye[3],[.029,.035,.037]);
  face([x+.006*h,.029,.155],[x+.006*h,.029,.160],[x+.006*h,.033,.158],[.68,.69,.60]);
  const tail=q=>[h*q[0],q[1]+f.tail*Math.abs(q[2]+.17),q[2]];
  const t0=tail([.001,.006,-.145]),t1=tail([.047,.006,-.168]),t2=tail([.085,.002,-.310]),t3=tail([.012,-.001,-.226]);
  face(t0,t1,t2,P.feather);face(t0,t2,t3,P.wing);face(t2,t1,t0,P.feather);face(t3,t2,t0,P.wing);
  const wing=([x,y,z])=>{
   const a=f.flap+(Math.max(0,x-.19)*2.0)*(.26*Math.sin(f.flap-1.1)-.13);
   return [h*(.036+x*Math.cos(a)-y*Math.sin(a)),.023+x*Math.sin(a)+y*Math.cos(a),z];
  };
  const A=[0,0,.063],B=[.165,.03,.095],C=[.305,.019,.075],D=[.445,.015,-.006],
   E=[.281,.004,-.112],F=[.145,.008,-.125],G=[0,0,-.094],ridge=[.171,.036,-.009];
  const outline=[A,B,C,D,E,F,G];
  for(let j=0;j<outline.length;j++){
   const [a,b,r]=[outline[j],outline[(j+1)%outline.length],ridge].map(wing);
   face(a,b,r,P.wing);face(b,a,r,j<2?P.breast:P.feather);
  }
  for(const [a,b,c] of fan.map(f=>f.map(wing))){face(a,b,c,P.feather);face(c,b,a,P.feather);}
 }
 return count;
}
function drawCafeFrontBirds({tri}={},settings={}){
 if(typeof tri!=='function')return 0;
 return cafeFrontBirdFrames(settings).reduce((sum,f)=>sum+bird(tri,f),0);
}

return {drawCafeFrontBirds};})();

export {
  CAFE_MENU_ANCHOR,
  CAFE_MENU_PERIOD,
  CAFE_MENU_PRODUCTS,
  drawCafeMenuRing,
  createCafeEntranceState,
  stepCafeEntrance,
  cafeEntranceCanCross,
  drawCafeEntranceLeaf,
  cafeWcDoorColliders,
  drawCafeWcDoor,
  drawCafeFrontBirds
};

export {drawCafeWcFixtures} from '../sanitary-fixtures.js';
