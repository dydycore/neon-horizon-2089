export {ARRIVAL_TRACE} from './survival.js';
// The playable opening is intentionally local and has no effect on a
// previously started world. Its clue is a motif, not a solved case.
export const ARRIVAL_RECORDER='Le relevé montre deux impulsions au sol à la même seconde. Le contact de la porte de service n’a pas bougé. La colonne « Origine » est vide.';
export const ARRIVAL_BEATS=Object.freeze([
 {at:0,caption:'Le sol cogne sous tes pieds.',cue:'switch'},
 {at:.75,caption:'Un deuxième choc. Les voyants suivent deux rythmes différents.',cue:'switch'},
 {at:1.80,caption:'Le petit boîtier devant toi rejette un papier.',cue:'terminal'},
 {at:3.15,caption:'Le calme revient. Ton souvenir commence ici, debout dans cette pièce.',cue:null}
].map(Object.freeze));
export const ARRIVAL_MARK='Trois traits. Celui du milieu est interrompu.';
export function needsArrivalOpening(save){
 return save===null||save?.exploration?.arrivalPending===true&&!save.exploration.location&&!save.exploration.campaign;
}
const outfitColor=(label,color)=>Object.freeze({label,color});
export const ARRIVAL_STYLE_OPTIONS=Object.freeze({
 body:Object.freeze({femme:outfitColor('Femme',''),homme:outfitColor('Homme','')}),
 jeans:Object.freeze({indigo:outfitColor('Indigo','#33496b'),bleu:outfitColor('Bleu délavé','#6f8aa4'),noir:outfitColor('Noir','#292c32'),gris:outfitColor('Gris','#666c74')}),
 shirt:Object.freeze({blanc:outfitColor('Blanc cassé','#ece8db'),bleu:outfitColor('Bleu pâle','#a3becb'),olive:outfitColor('Vert olive','#687251'),bordeaux:outfitColor('Bordeaux','#803d4b'),noir:outfitColor('Noir','#30343c')})
});
export const DEFAULT_ARRIVAL_STYLE=Object.freeze({body:'femme',jeans:'indigo',shirt:'blanc'});
export function validPlayerArrivalStyle(value){
 return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===3&&
  Object.entries(ARRIVAL_STYLE_OPTIONS).every(([key,list])=>Object.hasOwn(value,key)&&typeof value[key]==='string'&&Object.hasOwn(list,value[key]));
}
export function arrivalStyleSummary(style){
 if(!validPlayerArrivalStyle(style))return '';
 const name=key=>ARRIVAL_STYLE_OPTIONS[key][style[key]].label;
 return name('body')+' · Jean : '+name('jeans').toLowerCase()+' · Chemise : '+name('shirt').toLowerCase();
}
// Welcome-screen only. No appearance selection can gate or write the prologue.
export function buildArrivalStylePicker(root,{initial,onChange}={}){
 if(!root)return null;
 const style={...(validPlayerArrivalStyle(initial)?initial:DEFAULT_ARRIVAL_STYLE)};
 const preview=root.querySelector('[data-style-preview]'),description=root.querySelector('[data-style-summary]');
 const setPreview=()=>{
  preview.style.setProperty('--arrival-denim',ARRIVAL_STYLE_OPTIONS.jeans[style.jeans].color);
  preview.style.setProperty('--arrival-shirt',ARRIVAL_STYLE_OPTIONS.shirt[style.shirt].color);
  preview.dataset.body=style.body;
  description.textContent=arrivalStyleSummary(style);
 };
 const snapshot=()=>({...style});
 for(const [key,options] of Object.entries(ARRIVAL_STYLE_OPTIONS)){
  const select=root.querySelector('[data-style="'+key+'"]');
  for(const [value,row] of Object.entries(options)){
   const option=select.ownerDocument.createElement('option');option.value=value;option.textContent=row.label;select.append(option);
  }
  select.value=style[key];
  select.onchange=()=>{
   if(!Object.hasOwn(options,select.value)){select.value=style[key];return;}
   style[key]=select.value;setPreview();onChange?.(snapshot());
  };
 }
 setPreview();
 return Object.freeze({snapshot});
}
// The actual standing point is also the saved location while the camera
// shows the pillow. A general visit to the Seuil must never look like a restart.
export function isSeuilWakePosition(location,stand){
 return location?.type==='venue'&&location.venueId==='seuil'&&
  [location.x,location.z,stand?.x,stand?.z].every(Number.isFinite)&&
  Math.hypot(location.x-stand.x,location.z-stand.z)<.1;
}
// Persistent next step after the short opening captions, not a new gate.
export function arrivalNextStep({bag=false,seen=false,powered=false,finished=false}={}){
 if(finished)return '';
 if(!bag)return powered?'Le levier est déjà actionné. Prends la mallette brune sur la table avant de sortir.':'Repère la feuille près du boîtier au sol, puis prends la mallette brune sur la table.';
 if(!seen&&!powered)return 'Approche-toi du panneau à droite de la porte et examine-le avec F.';
 if(!powered)return 'Actionne le levier rouge avec F pour déverrouiller la porte.';
 return 'Tourne-toi vers la porte de service près du levier rouge, puis franchis la porte.';
}
export function createArrivalOpening(){
 let seen=false,bag=false,powered=false,finished=false;
 return Object.freeze({
  view:()=>({seen,bag,powered,finished,ready:bag&&powered&&!finished}),
  act(action){
   if(finished)return false;
   if(action==='inspect'&&!seen){seen=true;return true;}
   if(action==='bag'&&!bag){bag=true;return true;}
   if(action==='power'&&seen&&!powered){powered=true;return true;}
   if(action==='exit'&&powered&&bag){finished=true;return true;}
   return false;
  }
 });
}

// Coordinates are in the same metres as the city engine, but in a separate
// scene. Do not publish these as a city destination or a return waypoint.
export const ARRIVAL_SPAWN=Object.freeze({x:0,z:2.9,yaw:-.22,pitch:-.09});
const doorZ=-4.9,doorHalf=.94,radius=.24;
const fixtures=[{x:-2.14,z:-1.9,w:2.05,d:.64,height:.88,id:'bag'}, {x:1.98,z:-4.43,w:1.12,d:.67,height:1.46,id:'console'},{x:3.91,z:1.25,w:1.3,d:1.05,height:1.3,id:'crates'},{x:-4.08,z:-.10,w:1.06,d:2.9,height:2.2,id:'shelf'},{x:3.95,z:-2.22,w:1.04,d:1.7,height:1.20,id:'workbench'}];
const targets=[
 {id:'trace',x:.62,y:.16,z:.35,text:'Examiner le relevé tombé',reach:1.95},
 {id:'bag',x:-2.2,y:1.12,z:-1.67,text:'Prendre la valise',reach:2},
 {id:'console',x:1.98,y:1.43,z:-4.06,reach:2},
 {id:'recorder',x:-1.91,y:1.66,z:-4.64,text:'Lire le relevé de passage',reach:2.2},
 {id:'door',x:0,y:1.18,z:doorZ+.15,reach:1.85}
];
// A wayfinding label, not a second interaction target. It never unlocks the door.
export function arrivalConsoleGuide(state,project){
 if(state?.powered||typeof project!=='function')return null;
 const console=targets.find(t=>t.id==='console');
 const p=project(console.x,console.y+.25,console.z);
 if(!p||!(p.w>.15)||!Number.isFinite(p.x)||!Number.isFinite(p.y)||Math.abs(p.x)>.82||Math.abs(p.y)>.70)return null;
 return {left:(p.x*.5+.5)*100,top:(.5-p.y*.5)*100};
}
export function arrivalCanStand(x,z,state){
 if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>4.55||z>4.55||z < -6.05)return false;
 if(z<doorZ+radius*1.5&&(!state.ready||Math.abs(x)>=doorHalf-radius))return false;
 return !fixtures.some(o=>Math.abs(x-o.x)<o.w/2+radius&&Math.abs(z-o.z)<o.d/2+radius);
}
export function moveInArrival(player,{mx=0,mz=0,turn=0,dt=0},state){
 dt=Math.max(0,Math.min(.04,dt));
 player.yaw+=turn*dt*1.5;
 const n=Math.max(1,Math.hypot(mx,mz)),c=Math.cos(player.yaw),s=Math.sin(player.yaw),f=dt*3.45/n;
 const dx=(mx*c-mz*s)*f,dz=(mx*s+mz*c)*f;
 if(arrivalCanStand(player.x+dx,player.z,state))player.x+=dx;
 if(arrivalCanStand(player.x,player.z+dz,state))player.z+=dz;
 return state.ready&&player.z < -5.46&&Math.abs(player.x)<doorHalf-radius;
}
export function arrivalFocus(player,state,project,{pointer,traceLanded=false}={}){
 let best=null,score=Infinity;
 for(const t of targets){
  if(t.id==='bag'&&state.bag||t.id==='trace'&&!traceLanded)continue;
  if(Math.hypot(t.x-player.x,t.z-player.z)>t.reach)continue;
  const p=project(t.x,t.y,t.z);
  if(!p||!(p.w>.15))continue;
  const px=pointer?.x??0,py=pointer?.y??0,d=Math.hypot((p.x-px)*1.6,p.y-py);
  if(d>(pointer?.strict ? .23 : .68)||d>=score)continue;
  // Stop interactions through furniture. Own object may be touched on its
  // front face; its mesh does not hide its own interaction anchor.
  const blocked=fixtures.some(o=>{
   if(o.id===t.id)return false;
   for(let i=1;i<16;i++){
    const u=i/16,x=player.x+(t.x-player.x)*u,z=player.z+(t.z-player.z)*u,y=1.67+(t.y-1.67)*u;
    if(y<o.height&&Math.abs(x-o.x)<o.w/2&&Math.abs(z-o.z)<o.d/2)return true;
   }
   return false;
  });
  if(blocked)continue;
  score=d;best={...t,...p,action:t.id==='console'?(state.seen?'power':'inspect'):t.id,
   text:t.text||(t.id==='console'?(state.powered?'Verrou libéré':state.seen?'Actionner le levier':'Examiner la plaque'):(state.ready?'Passer la porte':state.powered?'Prendre la mallette avant de sortir':'Examiner la porte'))};
 }
 return best;
}

// Rounded extrusions hold their shape when the camera moves. One vertex
// convention is used by both the WebGL and the compatibility renderer.
function roundedOutline(w,h,r,segments){
 r=Math.min(r,w*.5,h*.5)*.999;
 const result=[];
 for(let j=0;j<4;j++){
  const start=j*Math.PI*.5,cx=(j===0||j===3?1:-1)*(w*.5-r),cy=(j<2?1:-1)*(h*.5-r);
  for(let i=0;i<=segments;i++){const a=start+i*Math.PI/(2*segments);result.push([cx+r*Math.cos(a),cy+r*Math.sin(a)]);}
 }
 return result;
}
export function trimBuilder(box,tri,{segments=3}={}){
 return (plane,x,y,z,w,h,depth,r,color,material=0)=>{
  if(!tri){const dims=plane==='xz'?[w,depth,h]:plane==='yz'?[depth,h,w]:[w,h,depth];box(x,y,z,...dims,color,material);return;}
  const outline=roundedOutline(w,h,r,segments);
  const point=(u,v,t)=>plane==='xz'?[x+u,y+t,z+v]:plane==='yz'?[x+t,y+v,z+u]:[x+u,y+v,z+t];
  const direction=(u,v,t)=>plane==='xz'?[u,t,v]:plane==='yz'?[t,v,u]:[u,v,t];
  const d=depth*.5,f=point(0,0,d),back=point(0,0,-d),rimColor=material<2?color.map(n=>n*.80):color;
  for(let i=0;i<outline.length;i++){
   const a=outline[i],b=outline[(i+1)%outline.length],q=point(...a,d),s=point(...b,d),p=point(...a,-d),t=point(...b,-d);
   const du=b[0]-a[0],dv=b[1]-a[1],l=Math.hypot(du,dv);if(l<1e-7)continue;
   const n=direction(dv/l,-du/l,0);
   tri(f,q,s,direction(0,0,1),color,material);
   tri(back,t,p,direction(0,0,-1),rimColor,material);
   tri(q,p,t,n,rimColor,material);tri(q,t,s,n,rimColor,material);
  }
 };
}
export function sectionArch(tri,{z,rise=1.03,span=4.86,y=2.20,width=.115,depth=.23,color=[.22,.31,.30],material=9}){
 if(!tri)return;
 function at(a,edge,p){
  return [Math.sin(a)*(span+edge),y+Math.cos(a)*(rise+edge),z+p];
 }
 function facet(a,b,c,d,n,shade=color,m=material){tri(a,b,c,n,shade,m);tri(a,c,d,n,shade,m);}
 for(let i=0;i<24;i++){
  const a=-Math.PI*.5+i*Math.PI/24,b=a+Math.PI/24;
  facet(at(a,0,depth),at(b,0,depth),at(b,width,depth),at(a,width,depth),[0,0,1]);
  facet(at(a,width,-depth),at(b,width,-depth),at(b,0,-depth),at(a,0,-depth),[0,0,-1]);
  const mid=(a+b)*.5,n=[-Math.sin(mid),-Math.cos(mid),0];
  facet(at(a,0,-depth),at(b,0,-depth),at(b,0,depth),at(a,0,depth),n,color.map(v=>v*.72));
 }
}

export function drawArrivalRoom(box,state,{animated=false,triangle=null}={}){
 const wall=[.105,.205,.225],dark=[.04,.08,.095],metal=[.24,.34,.36],
  mint=[.38,.94,.73],copper=[.8,.34,.19],yellow=[.75,.62,.35],linen=[.59,.46,.27];
 const b=(x,y,z,w,h,d,c=wall,m=0)=>box(x,y,z,w,h,d,c,m);
 const r=trimBuilder(box,triangle);
 const brass=[.55,.33,.16],amber=[.99,.72,.38],teal=[.20,.54,.55];

 b(0,-.13,-.50,10,.26,11.5,[.20,.25,.25],11);
 // Low, walkable arrival plate. Two data rails connect it to the wall recorder.
 // A small ticket printer at the front of the arrival plate; placement
 // leaves the centre line and left side walkable.
 r('xz',.84,.074,-.013,.37,.35,.145,.075,[.10,.20,.22],9);
 b(.84,.132,.179,.26,.025,.035,[.07,.48,.51],1.15);
 r('xz',0,.012,2.9,2.24,2.01,.025,.31,[.12,.46,.47],1.18);
 r('xz',0,.021,2.9,2.13,1.89,.028,.293,[.09,.16,.19],9);
 r('xz',0,.033,2.9,1.64,1.52,.001,.256,[.13,.21,.24],13);
 for(const x of [-.17,.17])b(x,.009,-1.06,.047,.017,5.97,[.09,.25,.29],1.04);
 b(-.98,.01,-4.04,1.94,.021,.058,[.10,.26,.29],1.04);

 b(0,3.46,-.50,10,.32,11.5,dark);
 b(-4.9,1.65,0,.2,3.3,10);b(4.9,1.65,0,.2,3.3,10);
 b(0,1.65,4.9,10,3.3,.2);
 b(-2.9,1.65,doorZ,3.89,3.3,.26);b(2.9,1.65,doorZ,3.89,3.3,.26);
 // Deep recesses, bolted panels, warm practical lights and cable runs.
 for(const x of [-4.23,-3.12,-2.01,-.99,.99,2.01,3.12,4.23]){
  if(Math.abs(x)<1.03)continue;
  r('xy',x,1.03,doorZ+.146,.99,1.89,.054,.14,[.18,.31,.33],9);
  r('xy',x,1.04,doorZ+.178,.88,1.76,.035,.12,[.10,.22,.238],12);
  r('xy',x,2.64,doorZ+.151,.97,.60,.053,.18,[.065,.145,.16],12);
  for(const dx of [-.42,.42])for(const y of [.22,1.84,2.86])b(x+dx,y,doorZ+.204,.035,.035,.03,[.49,.51,.46],8);
 }
 for(const x of [-3.43,3.43]){
  b(x,2.39,doorZ+.13,1.21,.13,.18,dark);
  b(x,2.325,doorZ+.20,.93,.055,.061,[.98,.65,.27],1.6);
  b(x,2.225,doorZ+.147,.93,.11,.016,[.31,.25,.17],1.05);
  b(x,2.11,doorZ+.147,.63,.08,.016,[.24,.23,.17],1.02);
 }
 for(const x of [-4.60,4.60])b(x,1.66,doorZ+.21,.13,3.12,.26,metal);
 // Raised cable trays and trim with deliberate points of warm contrast.
 for(const x of [-3.72,3.72]){
  b(x,3.06,-.20,.32,.14,8.96,dark);
  b(x-.09,2.974,-.18,.033,.043,9.01,copper);
  b(x+.09,2.974,-.18,.036,.040,9.01,metal);
  for(const z of [-4,-2,0,2,4])b(x,3.01,z,.43,.125,.11,metal);
 }
 for(const x of [-2.85,2.85])for(const z of [-4.14,-2.82,-1.50,-.18,1.14,2.46,3.78]){
  b(x,.002,z,1.18,.006,1.23,[.18,.24,.25],8);
  for(const dx of [-.50,.50])b(x+dx,.009,z,.019,.004,1.12,metal);
 }
 // Narrow safety bands reserve an uninterrupted path to the door.
 for(const x of [-.89,.89])b(x,.012,-1.35,.048,.014,5.68,[.37,.30,.14],1.12);

 b(0,2.97,doorZ,2,1.0,.26);
 // Beveled portal silhouette; the curvature is above the walkable opening.
 if(triangle){
  sectionArch(triangle,{z:doorZ+.11,span:1.015,y:2.22,rise:.46,width:.14,depth:.145,color:brass});
  sectionArch(triangle,{z:doorZ+.27,span:1.036,y:2.22,rise:.47,width:.025,depth:.017,color:[.89,.53,.27],material:1.25});
  for(const x of [-1.081,1.081])r('xy',x,1.12,doorZ+.158,.16,2.22,.28,.057,brass,9);
 }else{
  for(const x of [-.98,.98])b(x,1.2,doorZ+.03,.14,2.43,.34,metal);
  b(0,2.45,doorZ,.2+1.96,.14,.35,metal);
 }

 b(0,2.58,doorZ+.19,.58,.044,.04,state.powered?mint:copper,1.25);
 b(0,.012,doorZ,1.8,.029,.43,metal);
 if(!animated)drawArrivalDoor(box,state.ready?1:0,triangle);
 b(0,1.27,-6.25,2.4,2.54,.2,state.powered?[.51,.69,.65]:dark,state.powered?1:0);
 for(const x of [-1.04,1.04])b(x,1.22,-5.53,.14,2.44,1.1,metal);
 for(const z of [-3.50,-.90,1.74]){
  if(triangle){
   sectionArch(triangle,{z,rise:.90,span:4.67,y:2.22,color:[.30,.38,.36]});
   sectionArch(triangle,{z:z+.255,rise:.88,span:4.63,y:2.22,width:.042,depth:.015,color:z===-3.50?amber:teal,material:1.20});
  }else b(0,3.12,z,6.5,.18,.21,metal);
  for(const x of [-2.3,2.3]){
   r('xz',x,2.97,z,.86,.31,.07,.15,dark,9);
   r('xz',x,2.917,z,.70,.17,.045,.079,z===-3.50?amber:[.47,.82,.80],1.4);
  }
 }
 for(const x of [-4.72,4.72]){
  b(x,.46,0,.09,.09,9.5,metal);b(x,.42,0,.09,.025,9.5,mint,1.1);
  b(x,2.79,0,.12,.13,9.6,dark);
  for(const z of [-3.1,-.3,2.5])b(x,1.66,z,.13,3.17,.07,metal);
 }
 for(const z of [-3.96,-3.57,-3.18,-2.79,-2.40])b(0,.006,z,1.68,.012,.038,yellow);

 for(const x of [-2.95,-1.33])b(x,.34,-1.91,.11,.68,.51,metal);
 r('xz',-2.14,.758,-1.9,2.05,.64,.18,.23,[.16,.22,.22],9);
 r('xz',-2.14,.826,-1.9,1.95,.58,.13,.19,[.27,.23,.20],13);
 r('xy',-2.14,1.02,-2.25,2.05,.33,.101,.15,[.15,.20,.19],13);
 if(!state.bag){
  r('xy',-2.2,1.064,-1.91,.70,.37,.46,.083,[.66,.47,.26],13);
  r('xy',-2.2,1.062,-1.675,.673,.341,.028,.074,[.45,.32,.19],9);
  r('xy',-2.2,1.064,-1.657,.515,.27,.018,.045,linen,13);
  for(const x of [-2.43,-1.97])b(x,1.04,-1.665,.048,.34,.04,dark);
  b(-2.2,1.27,-1.91,.23,.045,.06,dark);for(const x of [-2.306,-2.094])b(x,1.235,-1.91,.03,.10,.065,dark);
  b(-2.12,1.227,-1.83,.21,.013,.12,[.88,.84,.69],1);
 }
 // The recorder sits flush on the wall. The plate and three lit traces
 // echo later in the campaign, without exposing the cause or destination.
 r('xy',-1.91,1.58,-4.74,1.16,1.73,.22,.25,brass,9);
 r('xy',-1.91,1.58,-4.60,1.08,1.64,.10,.19,dark,9);
 for(const x of [-2.39,-1.43])b(x,1.58,-4.635,.07,1.68,.063,metal);
r('xy',-1.91,1.83,-4.544,.84,.76,.026,.106,[.068,.24,.28],1.20);
 for(let j=0;j<8;j++)b(-1.91,1.55+j*.075,-4.523,.72,.009,.013,[.14,.38,.4],1.10);
 for(const x of [-2.15,-1.67])b(x,1.84,-4.523,.028,.54,.018,mint,1.25);
 for(const y of [1.66,2.02])b(-1.91,y,-4.523,.028,.18,.018,copper,1.3);
 for(const x of [-2.16,-1.97,-1.78,-1.59])b(x,1.23,-4.521,.076,.066,.06,[.19,.64,.67],1.2);
 b(-1.91,.87,-4.58,.15,.60,.12,metal);
 r('xz',1.98,.69,-4.43,1.12,.67,1.37,.23,[.09,.19,.205],12);
 r('xz',1.98,1.37,-4.36,1.14,.69,.20,.25,brass,9);
 r('xy',1.98,1.53,-4.11,.75,.36,.06,.12,dark,9);
 for(const x of [1.82,2.14])b(x,1.54,-4.082,.023,.22,.028,mint,1.25);
 for(const y of [1.48,1.60])b(1.98,y,-4.082,.023,.073,.028,mint,1.25);
 b(2.32,state.powered?1.17:1.34,-4.012,.09,.14,.06,copper,1);
r('xz',3.91,.45,1.25,1.30,1.05,.90,.24,[.20,.31,.31],12);r('xz',4.05,1.02,1.22,.92,.74,.24,.18,dark,9);
 for(const z of [.85,1.13,1.40,1.67])b(3.246,.48,z,.033,.52,.06,[.17,.24,.25],8);
 b(3.236,.59,1.2,.055,.116,.37,copper);
 // Left workshop shelves: cases, filters, power cells and coloured labels.
 for(const x of [-4.59,-3.62])for(const z of [-1.48,1.28])b(x,1.10,z,.075,2.20,.075,metal);
 for(const y of [.25,.82,1.44,2.05]){
  b(-4.10,y,-.10,1.01,.069,2.80,dark);
  b(-3.57,y,-.10,.048,.071,2.80,metal);
 }
 for(let i=0;i<12;i++){
  const y=[.25,.82,1.44][i%3],z=-1.18+Math.floor(i/3)*.69,h=[.27,.32,.40,.23][i%4];
  const color=[metal,[.28,.37,.31],[.43,.27,.18],[.15,.25,.31]][i%4];
  r('yz',-4.04,y+.038+h*.50,z,.47,h,.72,.07,color,i%2?13:9);
  b(-3.675,y+.075+h*.40,z,.022,.066,.23,i%3===0?[.70,.57,.28]:mint,1.12);
 }
 b(-4.06,2.23,-.84,.65,.27,.74,metal);
 b(-4.06,2.19,.37,.69,.20,1.25,[.30,.35,.32]);
 // Right service bench opposite, with an oscilloscope and hand tools.
 r('xz',3.95,1.12,-2.22,1.05,1.70,.14,.23,metal,9);
 for(const z of [-2.97,-1.48])b(3.96,.52,z,.87,1.04,.09,dark);
 b(4.12,1.67,-2.46,.68,.76,.94,dark);
 b(3.762,1.73,-2.46,.052,.52,.72,[.095,.28,.30],1.05);
 for(let i=0;i<8;i++)b(3.726,1.72+Math.sin(i*1.15)*.082,-2.72+i*.074,.024,.027,.073,mint,1.22);
 for(let i=0;i<5;i++)b(3.90+i*.094,1.22,-1.71,.072,.045,.24,i%2?metal:yellow,8);
 for(const z of [-3.33,-3.20,-3.07])b(4.65,1.95,z,.20,1.6,.048,metal);
 // Front recess appears to hold more infrastructure, but never a fake exit.
 r('xy',3.29,1.65,doorZ+.285,1.66,1.24,.216,.25,brass,9);
 r('xy',3.29,1.65,doorZ+.402,1.47,1.01,.068,.17,[.051,.13,.179],1.14);
 for(const x of [2.70,2.96,3.22,3.50,3.76])b(x,1.66,doorZ+.425,.098,.58+(x%1)*.18,.044,[.13,.40,.43],1.30);
 for(const y of [1.13,2.17])b(3.29,y,doorZ+.38,1.64,.078,.20,metal);

}

export const ARRIVAL_TRACE_DROP=1.8,ARRIVAL_TRACE_LANDED=2.44;
export function arrivalBeatsBetween(before,after){
 if(!Number.isFinite(after)||after<0||after<before)return [];
 return ARRIVAL_BEATS.filter(b=>b.at>before&&b.at<=after);
}
const unit=n=>Math.min(1,Math.max(0,n));
const smooth=n=>{const x=unit(n);return x*x*(3-2*x);};
// Timestamped presentation only: none of these effects changes the save,
// solves a puzzle, or gives the player knowledge of the ending.
export function arrivalFxFrame({elapsed=0,readyAge=Infinity,powerAge=Infinity,ready=false,powered=false,effects=true,reduced=false}={}){
 const animate=effects&&!reduced,entry=animate?smooth(elapsed/.38)*(1-smooth((elapsed-2.1)/2.0)):0;
 const surge=animate&&powered?(1-smooth((powerAge-.3)/1.75))*smooth(powerAge/.22):0;
 const door=ready?(animate?smooth(readyAge/.87):1):0;
 return {entry,surge,door,canCross:ready&&door>=.98,elapsed,light:Math.min(1.30,.80+entry*.32+surge*.19+(powered ? .15 : 0)),animate};
}
export function drawArrivalDoor(box,amount,triangle=null){
 const open=1.82*unit(amount),r=trimBuilder(box,triangle);
 if(triangle){
  r('xy',-open,1.19,doorZ-.07,1.82,2.36,.132,.23,[.074,.15,.175],9);
  r('xy',-open,1.23,doorZ+.014,1.58,2.08,.041,.18,[.14,.24,.26],12);
  r('xy',-open,1.25,doorZ+.043,1.34,1.76,.031,.14,[.107,.20,.21],9);
  box(-open,1.25,doorZ+.057,1.26,1.61,.016,[.107,.20,.21],9);
  for(const y of [.60,.97,1.34,1.71,2.08])r('xy',-open,y,doorZ+.065,1.12,.033,.026,.015,[.165,.29,.30],9);
  r('xy',-open+.57,1.23,doorZ+.086,.113,.46,.062,.054,[.58,.34,.14],9);
  return;
 }
 box(-open,1.19,doorZ-.07,1.82,2.36,.13,[.075,.12,.14]);
 box(-open,1.1,doorZ+.012,1.56,1.88,.045,[.12,.23,.25],8);
 box(-open+.54,1.13,doorZ+.062,.21,.05,.07,[.32,.41,.41]);
}
function arcSegment(box,x,y,x2,y2,z,c,width){
 const n=Math.max(1,Math.ceil(Math.hypot(x2-x,y2-y)/.075));
 for(let i=0;i<n;i++){const u=(i+.5)/n;box(x+(x2-x)*u,y+(y2-y)*u,z,width+.053,width+.04,.026,c,1.95);}
}
export function drawArrivalFx(box,frame,triangle=null){
 drawArrivalDoor(box,frame.door,triangle);
 const {entry,surge,elapsed}=frame;
 const ticket=frame.animate?unit((elapsed-ARRIVAL_TRACE_DROP)/(ARRIVAL_TRACE_LANDED-ARRIVAL_TRACE_DROP)):1;
 if(elapsed>=ARRIVAL_TRACE_DROP||!frame.animate){
  const y=.011+(1-ticket*ticket)*.13;
  box(.84-.22*ticket,y,.19+.16*ticket,.19,.018,.115,[.68,.58,.39],.95);
  for(const j of [-1,1])box(.84-.22*ticket,y+.012,.19+.16*ticket+j*.021,.14,.004,.009,[.08,.29,.34],1.04);
 }
 if(frame.animate&&elapsed<2.6){
  const first=elapsed<.72?smooth(elapsed/.18)*(1-smooth((elapsed-.25)/.47)):0;
  const second=elapsed>.75?smooth((elapsed-.75)/.22)*(1-smooth((elapsed-1.1)/1.25)):0;
  for(const [offset,amp] of [[0,first],[-.24,second]])if(amp>.012){
   const c=[.12+.1*amp,.24+.40*amp,.36+.44*amp];
   box(0,.039,1.95+offset,2.12,.025,.069,c,1.7);
   for(const x of [-1.055,1.055])box(x,.039,2.26+offset,.066,.023,.68,c,1.6);
  }
 }
 if(entry>.01){
  // One sustained discharge along the service wall, not a full-screen flash.
  const color=[.13+entry*.25,.40+entry*.42,.58+entry*.38],w=.015+entry*.012;
  const p=[[-1.77,2.99],[-1.42,2.65],[-1.56,2.40],[-1.29,2.12],[-1.52,1.81],[-1.43,1.49]];
  for(let i=1;i<p.length;i++)arcSegment(box,...p[i-1],...p[i],doorZ+.19,color,w);
  arcSegment(box,-1.56,2.40,-2.06,2.23,doorZ+.19,color,w*.65);
  const wave=1.9-Math.min(1,elapsed/3.85)*5.89;
  for(const x of [-.17,.17])box(x,.038,wave,.14,.022,.55,color,1.7);
  for(const x of [-1.05,1.05])box(x,.045,1.95,.088,.023,.36,color,1.7);
  box(-1.91,1.63+entry*.40,-4.55,.77,.031,.023,color,1.75);
  for(let i=0;i<11;i++){
   const t=(elapsed*.27+i*.139)%1;
   box(-1.56+Math.sin(i*2.39)*(.18+t*.63),2.78-t*1.87,doorZ+.22+t*.3+i*.019,.035,.044,.039,color,1.6);
  }
 }
 if(surge>.01){
  const c=[.19+surge*.24,.44+surge*.43,.43+surge*.42];
  box(1.98,1.735,-4.08,.64,.032,.048,c,1.9);
  box(0,2.54,doorZ+.24,1.75,.034,.044,c,1.9);
  const z=doorZ+.33+(1-surge)*2.73;
  box(0,.026,z,1.64,.016,.12,c,1.85);
  for(const x of [-.81,.81])box(x,.03,doorZ+.57,.045,.028,1.27,c,1.55);
 }
}
