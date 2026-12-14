// Authored, deterministic character silhouettes. All geometry stays local and offline.
// Interleaved vertices: position 3, unit normal 3, linear-ish color 3, emissive 1.
import {MAX_WALK_STRIDE,WALK_SETTLE_SECONDS} from './presentation.js';
import {appendMakeHumanHead} from './makehuman-head-cc0.js';
import {bergs02Mesh} from './bergs02-mesh.js';
const bodyCache = new Map(),headStarts=new WeakMap();
const MAX_CACHED_BODIES = 150; // Three LODs for the fifty inhabitants, never an unbounded cache.
const palettes = [
 ['#294b58','#c4cec2'], ['#685064','#ddc5a0'], ['#3e6256','#e2b488'],
 ['#414e75','#b9cad7'], ['#785543','#b5c8ae'], ['#8b6050','#e4d5b3'],
 ['#465a68','#d4b3a1'], ['#656a42','#e0cda8']
];
const rgb = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16)/255);
// Authored Black cast: melanin-rich tones with independent warm, neutral and
// red undertones. Shape, hairstyle, sex, age and clothing are not tied to tone.
const skins = [
 [.49,.290,.215],[.345,.203,.153],[.61,.399,.294],[.425,.248,.194],
 [.555,.344,.258],[.286,.165,.131],[.468,.309,.247],[.375,.223,.183],
 [.522,.312,.235],[.322,.193,.167],[.588,.369,.266],[.398,.263,.211],
];
const tint = (c,f) => c.map(v => Math.min(1,Math.max(0,v*f)));
const mix = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t);
const unit = v => {const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const TAU = Math.PI*2;
const CLOTH = 6;

function meshBuilder() {
 const a=[];
 const vertex=(p,n,c,m=0)=>a.push(...p,...n,...c,m);
 const tri=(p,q,r,n,c,m=0)=>{const normal=unit(n);for(const v of [p,q,r])vertex(v,normal,c,m);};
 const quad=(p,q,r,s,n,c,m=0)=>{tri(p,q,r,n,c,m);tri(p,r,s,n,c,m);};
 const smooth=(p,q,r,c,m=0)=>{for(const v of [p,q,r])vertex(v.p,v.n,c,m);};
 // A front-facing cloth/face patch uses two triangles instead of a six-sided box.
 const patch=(p,q,r,s,c,m=0)=>{const n=unit(cross(q.map((v,i)=>v-p[i]),r.map((v,i)=>v-p[i])));if(n[2]<0)quad(p,s,r,q,n.map(v=>-v),c,m);else quad(p,q,r,s,n,c,m);};
 function box(x,y,z,w,h,d,c,m=0) {
  const X=x-w/2,Y=y-h/2,Z=z-d/2,A=x+w/2,B=y+h/2,C=z+d/2;
  quad([X,Y,C],[A,Y,C],[A,B,C],[X,B,C],[0,0,1],c,m);
  quad([A,Y,Z],[X,Y,Z],[X,B,Z],[A,B,Z],[0,0,-1],c,m);
  quad([A,Y,C],[A,Y,Z],[A,B,Z],[A,B,C],[1,0,0],c,m);
  quad([X,Y,Z],[X,Y,C],[X,B,C],[X,B,Z],[-1,0,0],c,m);
  quad([X,B,C],[A,B,C],[A,B,Z],[X,B,Z],[0,1,0],c,m);
  quad([X,Y,Z],[A,Y,Z],[A,Y,C],[X,Y,C],[0,-1,0],c,m);
 }
 // A shaped toe and low angled instep replace the rectangular shoe.
 // This uses 20 triangles, fewer than the old 24-triangle boot + sole.
 function shoe(x,y,z,w,tone,style){
  const sole=tint(tone,.68),upper=tint(tone,1.34),heel=tint(tone,.84);
  const shape=[[-.42,-.07],[.42,-.07],[.50,.069],[.37,.163],[-.37,.163],[-.50,.069]];
  const low=shape.map(([u,v])=>[x+u*w,y-.064,z+v]);
  const high=shape.map(([u,v])=>[x+u*w*(v>.14?.91:.95),y+(v>.14?.012:style%3===0?.092:.057),z+v*.965]);
  const oriented=(a,b,d,e,c)=>{
   const n=unit(cross(b.map((v,i)=>v-a[i]),d.map((v,i)=>v-a[i])));
   quad(a,b,d,e,n,c,CLOTH);
  };
  for(let i=0;i<shape.length;i++){
   const j=(i+1)%shape.length;
   oriented(low[i],high[i],high[j],low[j],i===0?heel:i===3?upper:tone);
  }
  for(let i=1;i<shape.length-1;i++){
   const a=high[0],b=high[i+1],c=high[i],n=unit(cross(b.map((v,j)=>v-a[j]),c.map((v,j)=>v-a[j])));
   tri(a,b,c,n,upper,CLOTH);
   tri(low[0],low[i],low[i+1],[0,-1,0],sole,CLOTH);
  }
 }
 function ellipsoid(x,y,z,rx,ry,rz,c,m=0,rings=5,segments=8) {
  const at=(i,j)=>{const u=i/segments*TAU,v=j/rings*Math.PI,n=[Math.sin(v)*Math.cos(u),Math.cos(v),Math.sin(v)*Math.sin(u)];return {p:[x+n[0]*rx,y+n[1]*ry,z+n[2]*rz],n:unit([n[0]/rx,n[1]/ry,n[2]/rz])};};
  for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){
   const p=at(i,j),q=at(i+1,j),r=at(i+1,j+1),s=at(i,j+1);
   // Do not emit zero-area triangles at either pole.
   if(j>0)smooth(p,q,r,c,m);
   if(j<rings-1)smooth(p,r,s,c,m);
  }
 }
 function limb(from,to,r1,r2,c,m=0,segments=8) {
  const axis=to.map((v,i)=>v-from[i]),length=Math.hypot(...axis);
  if(length<.0001)return;
  const u=axis.map(v=>v/length),v=unit(cross(u,Math.abs(u[1])<.9?[0,1,0]:[1,0,0])),w=cross(u,v);
  const at=(i,end)=>{const t=i/segments*TAU,radial=v.map((n,k)=>n*Math.cos(t)+w[k]*Math.sin(t));return {p:(end?to:from).map((x,k)=>x+radial[k]*(end?r2:r1)),n:unit(radial.map((n,k)=>n+u[k]*(r1-r2)/length))};};
  for(let i=0;i<segments;i++){const p=at(i,0),q=at(i+1,0),r=at(i+1,1),s=at(i,1);smooth(p,q,r,c,m);smooth(p,r,s,c,m);}
 }
 // One continuous sleeve/trouser leg: shared rings through the joint.
 // An oriented guide keeps the seams on the same side when a joint bends.
 function jointTube(a,b,c,radii,color,segments,ratio=1){
  const along=(p,q)=>unit(q.map((v,i)=>v-p[i])),ab=along(a,b),bc=along(b,c);
  const mean=ab.map((v,i)=>v+bc[i]),mid=Math.hypot(...mean)>.08?unit(mean):ab;
  const guides=[[1,0,0],[0,1,0],[0,0,1]],axes=[ab,mid,bc];
  const score=g=>Math.max(...axes.map(d=>Math.abs(d[0]*g[0]+d[1]*g[1]+d[2]*g[2])));
  const preferred=ratio>.9?guides[0]:guides[2];
  const guide=score(preferred)<.96?preferred:guides.reduce((best,g)=>score(g)<score(best)?g:best);
  const rings=[a,b,c].map((p,j)=>{
   const u=unit(cross(axes[j],guide)),v=cross(axes[j],u),r=radii[j];
   return Array.from({length:segments},(_,i)=>{
    const t=i/segments*TAU,cs=Math.cos(t),sn=Math.sin(t);
    return {p:p.map((x,k)=>x+r*(u[k]*cs+v[k]*sn*ratio)),n:unit(u.map((z,k)=>z*cs+v[k]*sn/ratio))};
   });
  });
  const emit=(a,b,c)=>{
   const n=cross(b.p.map((x,i)=>x-a.p[i]),c.p.map((x,i)=>x-a.p[i]));
   const area=Math.hypot(...n); if(area<1e-10)return;
   const dot=n.reduce((total,x,i)=>total+x*(a.n[i]+b.n[i]+c.n[i]),0);
   const verts=dot>=0?[a,b,c]:[a,c,b],sign=dot>=0?1:-1;
   for(const v of verts){
    const consistent=n.reduce((total,x,i)=>total+x*v.n[i],0)*sign>=0;
    vertex(v.p,consistent?v.n:n.map(x=>x*sign/area),color,CLOTH);
   }
  };
  for(let j=0;j<2;j++)for(let i=0;i<segments;i++){
   const k=(i+1)%segments,u=rings[j],v=rings[j+1];
   emit(u[i],v[k],u[k]);emit(u[i],v[i],v[k]);
  }
 }
 // Elliptical cross-sections give the neck, jaw, shoulders and hems their own shape.
 function torso(levels,c,segments=8,m=0) {
  const at=(j,i)=>{const [y,rx,rz,z=0]=levels[j],lo=levels[Math.max(0,j-1)],hi=levels[Math.min(levels.length-1,j+1)],t=i/segments*TAU,dy=hi[0]-lo[0]||1,dx=(hi[1]-lo[1])/dy,dz=(hi[2]-lo[2])/dy;
   return {p:[Math.cos(t)*rx,y,Math.sin(t)*rz+z],n:unit([Math.cos(t)/rx,-(Math.cos(t)**2*dx/rx+Math.sin(t)**2*dz/rz),Math.sin(t)/rz])};};
  for(let j=1;j<levels.length;j++)for(let i=0;i<segments;i++){const p=at(j-1,i),q=at(j-1,i+1),r=at(j,i+1),s=at(j,i);const tone=typeof c==='function'?c(j-1,i):c;smooth(p,r,q,tone,m);smooth(p,s,r,tone,m);}
 }
 function disc(x,y,z,rx,ry,c,segments=6) {
  for(let i=0;i<segments;i++)tri([x,y,z],[x+Math.cos(i/segments*TAU)*rx,y+Math.sin(i/segments*TAU)*ry,z],[x+Math.cos((i+1)/segments*TAU)*rx,y+Math.sin((i+1)/segments*TAU)*ry,z],[0,0,1],c);
 }
 return {a,tri,patch,box,shoe,ellipsoid,limb,jointTube,torso,disc,vertex,smooth};
}

const hairColors={
 ink:[.063,.052,.049],umber:[.16,.087,.050],chestnut:[.29,.151,.083],copper:[.45,.205,.096],
 honey:[.60,.44,.25],sable:[.26,.215,.17],ash:[.44,.42,.38],silver:[.64,.63,.59],plum:[.205,.107,.146],
};
// Canonical portrait order. Each person has their own cut, pigment, part and
// mass. Clothes and complexion remain independent of the hairstyle.
const portraitRows=[
 ['bob','ink',-1,1.1],['coils','umber',1,1.15],['crop','silver',-1,.78],['wave','chestnut',1,1.18],['bun','ink',1,.90],
 ['sweep','sable',-1,.76],['braids','umber',-1,1.16],['undercut','ink',1,1.05],['shag','copper',-1,1.07],['buzz','ash',1,.79],
 ['halo','ink',1,1.07],['quiff','umber',-1,.89],['bob','plum',1,.92],['bald','silver',-1,.7],['pony','chestnut',-1,1.15],
 ['sweep','ink',1,1.1],['braids','ink',1,1.23],['crest','chestnut',-1,.94],['waves-long','umber',1,1.19],['coils','ink',-1,.87],
 ['buzz','copper',-1,.89],['bob','sable',-1,.84],['quiff','honey',1,1.04],['bun','umber',-1,1.14],['shag','umber',1,1.12],
 ['wave','silver',-1,1.11],['crop','ink',1,.92],['ponytail-high','copper',1,1.18],['coils','sable',1,.97],['braids','chestnut',-1,.89],
 ['undercut','plum',-1,1.15],['halo','chestnut',-1,.94],['bald','ash',1,.77],['waves-long','ink',-1,1.25],['crop','honey',-1,.99],
 ['braids','ink',-1,.80],['quiff','ash',-1,1.19],['shag','honey',1,.84],['pony','ink',1,.83],['sweep','chestnut',-1,.95],
 ['crest','ink',1,1.08],['wave','copper',-1,.85],['undercut','chestnut',1,.87],['halo','honey',1,1.02],['bun','plum',-1,1.02],
 ['waves-long','ash',1,.96],['buzz','ink',1,1.14],['coils','plum',1,1.04],['ponytail-high','umber',-1,.86],['bob','copper',1,1.18],
];
const hairForms={
 bald:[.006,1.78,1.85,0],buzz:[.016,1.695,1.806,.012],crop:[.035,1.685,1.798,.019],
 bob:[.045,1.62,1.793,.025],coils:[.064,1.655,1.800,.037],wave:[.075,1.68,1.812,.041],
 bun:[.027,1.687,1.81,.016],sweep:[.057,1.685,1.80,.024],braids:[.034,1.682,1.81,.022],
 undercut:[.05,1.738,1.829,.022],shag:[.065,1.62,1.782,.048],halo:[.092,1.645,1.805,.046],
 quiff:[.082,1.694,1.823,.031],pony:[.034,1.695,1.807,.020],crest:[.073,1.738,1.826,.033],
 'waves-long':[.052,1.65,1.796,.025],'ponytail-high':[.040,1.69,1.814,.021],
};
const positiveIndex=(n,len)=>((n%len)+len)%len;
function appearance(n) {
 const id=Number.isInteger(n.profile?.index)?n.profile.index:0,style=n.wardrobe?.style??n.style??0,age=n.age||35,k=positiveIndex(id,50);
 const [hairStyle,tone,part,volume]=portraitRows[k];
 const hairBase=hairColors[tone],complexion=positiveIndex(k*7+Math.floor(k/3)*2,skins.length),palette=palettes[k%palettes.length];
 const shoulder=.187+((k*7)%13)*.00305,hip=.162+((k*13)%11)*.0048;
 const torsoDepth=.105+((k*5)%11)*.0039,waist=hip*(.81+((k*11)%9)*.023);
 return {id,style,age,coat:n.wardrobe?.coat||rgb(palette[0]),trim:n.wardrobe?.trim||rgb(palette[1]),skin:skins[complexion],accent:n.wardrobe?.accent||n.color||[.3,.8,.8],
  hair:mix(hairBase,[.72,.72,.68],age>=65?.66:age>=55?.23:0),hairStyle,part,volume,
  shoulder,hip,waist,torsoDepth,headWidth:.126+((k*7)%13)*.0022,jaw:.068+((k*11)%9)*.0051,faceDepth:.94+(k*3%7)*.02,faceHeight:.95+(k*5%11)*.01};
}

const nativePortraitHair=Object.freeze({
 ines:'des cheveux longs et foncés',maya:'des cheveux acajou volumineux',cora:'un carré acajou',
 tess:'un carré blond',nami:'une coupe bleu lagon',uma:'une coiffure indigo relevée',hana:'des cheveux noirs qui encadrent son visage'
});
export function visiblePortraitDescription(n){
 if(n?.name&&Object.hasOwn(nativePortraitHair,n.id))return n.name+' a la peau brune et '+nativePortraitHair[n.id]+'.';

 if(n.id==='orion')return 'Orion a la peau brune, les cheveux argentés balayés et un bouc gris bleuté.';
 if(n.id==='tao')return 'Tao a la peau brune, les cheveux poivre et sel, une petite toque blanche, une veste et un pantalon blancs, et un tablier long couleur terre cuite.';
 if(!Number.isInteger(n?.profile?.index))return '';
 if(n.id==='kael')return n.name+' a la peau brune, des cheveux foncés plaqués sur les côtés et une barbe courte.';
 const p=appearance(n),forms={bald:'le crâne rasé',buzz:'les cheveux presque rasés',crop:'les cheveux courts',bob:'un carré',coils:'des boucles serrées',wave:'les cheveux ondulés',bun:'un chignon',sweep:'une mèche sur le côté',braids:'des tresses',undercut:'les côtés rasés',shag:'une coupe dégradée',halo:'des boucles volumineuses',quiff:'une mèche relevée',pony:'une queue-de-cheval',crest:'une mèche en crête','waves-long':'les cheveux longs et ondulés','ponytail-high':'une queue-de-cheval haute'};
 return n.name+' a la peau brune'+(p.hairStyle==='bald'?' et le crâne rasé':', avec '+(forms[p.hairStyle]?.replace(/^les cheveux /,'des cheveux ')||'une coupe bien distincte'))+'.';
}

function hairMesh(m,p,detail,compact=false) {
 const style=p.hairStyle,rx=p.headWidth,h=p.hair,seg=detail===2?(compact?8:10):6;
 if(style==='bald')return;
 const [height,back,fringe,spread]=hairForms[style],volume=p.volume;
 const top=1.923+height*volume,swept=['bob','sweep','quiff','wave','shag','crest','waves-long','undercut'].includes(style);
 const at=(i,j)=>{
  const t=i/seg*TAU,f=j/(detail===0?2:3),front=Math.max(0,Math.sin(t)),fromPart=p.part*Math.cos(t);
  const rippled=style==='halo'||style==='coils'||style==='shag';
  const locks=(rippled?.010:.004)*Math.sin(t*4+p.id*.8)*Math.sin(f*2.5);
  const fall=swept?-.024*fromPart*front+.011*Math.sin(t*3+p.id*.7)*front:0;
  const edge=back+(fringe-back)*front+fall,angle=f*Math.PI*.5;
  const radial=(rx+spread*volume*Math.sin(f*2.15))*(.94+.06*front)+locks;
  return {p:[Math.cos(t)*Math.sin(angle)*radial+p.part*height*.42*(1-f),top-(top-edge)*(1-Math.cos(angle))+locks,Math.sin(t)*Math.sin(angle)*(.142+(compact?.013*front:0)+spread*.58*volume)-.016],
   n:unit([Math.cos(t)*Math.sin(angle),Math.cos(angle)*1.23,Math.sin(t)*Math.sin(angle)])};
 };
 for(let j=0;j<(detail===0?2:3);j++)for(let i=0;i<seg;i++){
  const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1);
  const tone=tint(h,.89+j*.045+(Math.cos(i*.92+p.id*1.7)+1)*.086);
  if(j)m.smooth(a,b,c,tone);m.smooth(a,c,d,tone);
 }
 const plume=(x,y,z,w,hy,d,c=h)=>m.ellipsoid(x,y,z,w,hy,d,c,0,detail===2&&(!['coils','halo'].includes(style))?3:2,detail===2?(compact?5:6):4);
 const rope=(a,b,w,r,c=h)=>m.limb(a,b,w,r,c,0,detail===2?(compact?4:6):detail===1?4:3);
 const sign=p.part,wide=rx+spread*.52,cheek=1.68+(volume-1)*.12;
 if(['bob','waves-long','shag'].includes(style)){
  const short=style==='bob',wavy=style==='waves-long';
  for(const s of [-1,1]){
   // Tapered side masses hug the temples; the face and eyes stay uncovered.
   plume(s*(wide-.005),short?cheek:1.665,-.034,short?.044:.052,short?.127:.162,wavy?.097:.086,tint(h,s===sign?1.12:.91));
   if(wavy)rope([s*(wide+.008),1.71,-.070],[s*(wide+.031),1.438+(s===sign?.055:0),-.067],.050,.022,tint(h,s===sign?.89:1.12));
   if(style==='shag'&&detail)rope([s*wide,1.76,.010],[s*(wide+.036),1.555+(s===sign?.055:0),-.032],.037,.010,tint(h,1.15));
  }
 }else if(style==='bun'||style==='pony'||style==='ponytail-high'){
  const high=style==='ponytail-high',y=high?1.945:style==='bun'?1.878:1.748,base=[sign*.019,y,-.145];
  plume(...base,style==='bun'?.077:.047,style==='bun'?.068:.046,style==='bun'?.068:.055,tint(h,1.09));
  if(style!=='bun'){
   const mid=[sign*.087,y-.148,-.193],end=[sign*.132,y-(high?.43:.30),-.166];
   rope(base,mid,.042,.043,tint(h,.94));rope(mid,end,.043,.012,tint(h,1.12));
  }
  if(detail)rope([base[0]-.031,y-.019,base[2]+.035],[base[0]+.031,y-.022,base[2]+.035],.009,.009,tint(p.trim,.78));
 }else if(style==='braids'){
  for(const s of [-1,1]){
   const y=1.48+(1-volume)*.5+(s===sign?.028:0),a=[s*(rx+.012),1.812,-.041],b=[s*(rx+.034),1.614,.014],c=[s*(rx+.025),y,.034];
   rope(a,b,.026,.030,tint(h,.9));rope(b,c,.030,.014,tint(h,1.11));
   if(detail)for(let k=0;k<(compact?2:3);k++){
    const t=(k+1)/4,sy=b[1]+(c[1]-b[1])*t,xx=b[0]+(c[0]-b[0])*t;
    rope([xx-.014,sy+.013,.036],[xx+.014,sy-.006,.041],.004,.003,tint(h,1.38));
   }
  }
 }else if(['wave','sweep','quiff','crest','undercut'].includes(style)){
  const high=style==='quiff'||style==='crest',wideWave=style==='wave';
  plume(sign*(wideWave?.044:.034),top-(high?.035:.043),wideWave?.020:.044,(wideWave?.105:style==='crest'?.063:.078)*volume,
   (high?.066:.051)*volume,high?.106:.092,tint(h,1.15));
  if(detail)rope([-sign*.06,top-.018,.015],[sign*.087,top-.050,.079],.013,.005,tint(h,1.27));
 }else if(style==='coils'||style==='halo'){
  const loops=detail===2?(compact?5:7):detail===1?4:2;
  for(let i=0;i<loops;i++){
   const t=i/loops*TAU+p.id*.41,r=(style==='halo'?.074:.061)*volume;
   plume(Math.cos(t)*wide*.62,top-.030+(i%2)*.025,Math.sin(t)*wide*.59-.018,r,r*1.03,r,tint(h,1.05+(i%3)*.12));
  }
 }
 if(detail===2&&style!=='buzz'){
  // Fine strand groups are engraved in the shape. No individually rendered hair.
  for(let k=0;k<(compact?1:3);k++){
   const i=(.08+k*.09)*seg,from=at(i,1.65),to=at(i+(swept?sign*.41:.16),2.85);
   const lift=v=>v.p.map((x,j)=>x+v.n[j]*.0045);
   rope(lift(from),lift(to),.005,.0025,tint(h,1.34+(k%2)*.16));
  }
 }
}

function faceMesh(m,p,detail) {
 const skin=p.skin,w=p.headWidth,eyeX=.048+(p.id%3)*.003,eyeY=1.759+(p.id%2)*.005;
 const eyeZ=.139,lip=mix(skin,[.41,.19,.17],.38),shadow=tint(skin,.65),brow=tint(p.hair,.76);
 const eyewear=[2,8,13,18,21,26,32,34,36,39,45,49].includes(p.id);
 const mouthWidth=.022+positiveIndex(p.id*7,9)*.0019,smile=(positiveIndex(p.id,5)-2)*.0026;
 const glasses=[.062+.055*(p.id%3),.055+.042*(p.id%3),.05+.027*(p.id%3)];
 if(detail===0)return;
 // At middle distance, eyes and mouth remain human-readable without all close-up geometry.
 if(detail===1){
  for(const s of [-1,1]){
   const x=s*eyeX;
   m.patch([x-.02,eyeY-.005,eyeZ],[x+.02,eyeY-.005,eyeZ],[x+.02,eyeY+.006,eyeZ],[x-.02,eyeY+.006,eyeZ],brow);
   if(eyewear)m.patch([x-.03,eyeY+.013,.15],[x+.03,eyeY+.013,.15],[x+.03,eyeY+.019,.15],[x-.03,eyeY+.019,.15],glasses);
  }
  m.patch([-mouthWidth,1.666+smile,.124],[mouthWidth,1.666+smile,.124],[mouthWidth*.82,1.672,.132],[-mouthWidth*.82,1.672,.132],lip);
  m.tri([-.016,1.705,.14],[.017,1.705,.14],[0,1.745,.182],[0,.3,.954],tint(skin,1.06));
  return;
 }
 for(const s of [-1,1]){
  const x=s*eyeX,slant=(p.id%3-1)*.003;
  // Soft almond eye opening, colored iris and a tiny highlight, never emissive eyes.
  m.patch([x-.023,eyeY,eyeZ],[x,eyeY-.008,eyeZ+.003],[x+.023,eyeY+slant,eyeZ],[x,eyeY+.010,eyeZ+.003],mix(skin,[.94,.93,.86],.83));
  const iris=[[.18,.24,.19],[.25,.16,.10],[.19,.25,.28]][p.id%3];
  m.disc(x+s*.001,eyeY,.145,.009,.010,iris,6);
  m.disc(x+s*.001,eyeY,.146,.0045,.006,[.035,.033,.029],5);
  m.tri([x-.002,eyeY+.003,.147],[x+.001,eyeY+.003,.147],[x-.002,eyeY+.006,.147],[0,0,1],[.9,.9,.85]);
  m.limb([x-.024,eyeY+.001,eyeZ+.001],[x,eyeY+.011,.144],.0025,.002,brow,0,4);
  m.limb([x,eyeY+.011,.144],[x+.023,eyeY+.003,eyeZ+.001],.002,.0025,brow,0,4);
  m.patch([x-.026,eyeY+.025,.135],[x+.022,eyeY+.027+slant,.135],[x+.022,eyeY+.034+slant,.133],[x-.026,eyeY+.032,.133],brow);
  m.ellipsoid(s*(w+.001),1.722,.002,.022,.042,.026,skin,0,3,5);
  m.patch([s*w-.008,1.71,.024],[s*w+.008,1.71,.024],[s*w+.008,1.737,.024],[s*w-.008,1.737,.024],mix(skin,lip,.4));
  if(eyewear){
   const round=p.id%2===0,ry=round?.016:.013,rx=.029;
   const points=round?Array.from({length:6},(_,i)=>[x+Math.cos(i/6*TAU)*rx,eyeY+Math.sin(i/6*TAU)*ry,.154]):[[x-rx,eyeY-ry,.153],[x+rx,eyeY-ry,.153],[x+rx,eyeY+ry,.153],[x-rx,eyeY+ry,.153]];
   const inset=pt=>[x+(pt[0]-x)*.87,eyeY+(pt[1]-eyeY)*.83,pt[2]];
   for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];m.patch(a,b,inset(b),inset(a),glasses);}
  }
  if([1,8,10,21,28,33,37,46,49].includes(p.id))m.ellipsoid(s*(w+.011),1.675,.009,.009,.014,.006,mix(p.trim,[.66,.49,.27],.27),0,2,5);
  if(p.age>=55){
   for(let k=0;k<2;k++)m.patch([x-.018,eyeY-.022-k*.007,.136-k*.002],[x+.019,eyeY-.021-k*.007,.134-k*.002],[x+.02,eyeY-.019-k*.007,.134-k*.002],[x-.018,eyeY-.020-k*.007,.136-k*.002],mix(skin,shadow,.45));
  }
 }
 if(eyewear)m.limb([-.021,eyeY+.008,.154],[.021,eyeY+.008,.154],.0019,.0019,glasses,0,4);
 const noseWidth=.015+(p.id%3)*.003,noseZ=.173+(p.id%4)*.005;
 m.tri([0,1.777,.139],[-noseWidth,1.703,.142],[0,1.706,noseZ],[-.68,.03,.733],tint(skin,.93));
 m.tri([0,1.777,.139],[0,1.706,noseZ],[noseWidth,1.703,.142],[.68,.03,.733],tint(skin,1.06));
 m.tri([-noseWidth,1.703,.142],[noseWidth,1.703,.142],[0,1.706,noseZ],[0,-.8,.6],shadow);
 m.patch([-mouthWidth,1.665+smile,.123],[mouthWidth,1.665+smile,.123],[mouthWidth*.64,1.674,.134],[-mouthWidth*.64,1.674,.134],lip);
 m.patch([-mouthWidth*.83,1.662,.127],[mouthWidth*.83,1.662,.127],[mouthWidth*.96,1.665+smile,.128],[-mouthWidth*.96,1.665+smile,.128],tint(lip,.79));
 m.patch([-mouthWidth*.69,1.656,.126],[mouthWidth*.69,1.656,.126],[mouthWidth*.83,1.662,.129],[-mouthWidth*.83,1.662,.129],mix(lip,skin,.47));

}

function garmentMesh(m,p,detail) {
 const seg=detail===2?10:detail===1?8:5,coat=p.coat,trim=p.trim,fit=positiveIndex(p.id*11,17),cut=positiveIndex(p.id*3,7);
 const hem=[.76,.94,.88,.935,1.045][p.style%5]+(fit-8)*.004,depth=p.torsoDepth,loose=p.style===0||p.style===3;
 const neck=.075+(cut%4)*.004,midZ=.012+(fit%5)*.002;
 const levels=[
  [hem,p.hip+(loose?.023:.007),depth*.98],
  [Math.max(hem+.055,1.055),p.waist+(loose?.022:.004),depth*.98,.001],
  [1.215,p.shoulder*.84+cut*.0018,depth*1.12,midZ],
  [1.344,p.shoulder*.99,depth,.004],
  [1.409,p.shoulder*.78,depth*.83,-.002],
  [1.471,neck,depth*.64,-.005]
 ];
 // Dyes and seams in the garment surface rather than stacked plates.
 const warmTrim=mix(coat,trim,.30),panelTone=mix(coat,trim,.14);
 m.torso(levels,(ring,i)=>{
  const front=Math.sin((i+.5)*TAU/seg),across=Math.cos((i+.5)*TAU/seg);
  if(ring===4&&front>.17)return tint(warmTrim,1+(i%2)*.035);
  if(ring===0&&loose)return tint(coat,.93);
  if(front>.15&&Math.abs(across)<.64&&((p.style===2&&ring<3&&across*p.part>0)||(p.style===4&&ring===2)))return panelTone;
  return tint(coat,front<-.32?.91:1);
 },seg,CLOTH);
 if(!detail)return;
 // Low relief collar ribbing and an inset fastener follow the garment front.
 const point=(level,t,extra=.004)=>{
  const [y,rx,rz,z=0]=levels[level],step=(t/TAU*seg)%1,left=t-step*TAU/seg,right=left+TAU/seg;
  return [rx*(Math.cos(left)*(1-step)+Math.cos(right)*step),y,z+(rz+extra)*(Math.sin(left)*(1-step)+Math.sin(right)*step)];
 };
 const a=Math.PI*.5;
 if(p.style===3){
  const collar=mix(coat,trim,.44);
  m.torso([[1.445,neck*1.16,depth*.69],[1.493,neck*.97,depth*.61]],collar,seg,CLOTH);
 }else if(p.style!==4){
  m.patch(point(3,a+.16),point(3,a-.15),point(5,a-.23),point(5,a+.20),mix(coat,trim,.45),CLOTH);
 }
 if(detail===2&&(p.style===0||p.style===1||p.style===4)){
  const center=a+(p.style===4?p.part*.28:0),zip=mix(coat,trim,p.style===1?.30:.47);
  for(let j=0;j<3;j++)m.patch(point(j,center+.041,.011),point(j,center-.041,.011),point(j+1,center-.041,.011),point(j+1,center+.041,.011),zip,CLOTH);
 }
 if(detail===2&&[0,1,2].includes(p.style)){
  for(const side of [-1,1]){
   const u=a+side*.49,v=u+side*.29;
   m.patch(point(1,v),point(1,u),point(2,u),point(2,v),mix(coat,trim,.10),CLOTH);
  }
 }
}

function staticBody(n,p,detail,seated=false) {
 const key=`${n.id}:${detail}:${seated?'seat':'stand'}`,signature=[p.id,p.style,p.age,n.skin,...p.accent,...p.coat,...p.trim].join(':');
 const cached=bodyCache.get(key);
 if(cached?.signature===signature)return cached.body;
 const m=meshBuilder(),seg=detail===2?10:6;
 garmentMesh(m,p,detail);
 m.limb([0,1.425,-.005],[0,1.582,-.005],.069,.066,p.skin,0,seg);
 const headStart=m.a.length;
 const crown=p.hairStyle==='bald'?(p.part*.006):0;
 const headLevels=detail===2?
  [[1.522,.045,.046,.008],[1.561,p.jaw,.082,.013],[1.645,p.headWidth*.91,.111,.009],[1.733,p.headWidth,.131,.004],[1.814,p.headWidth*.96,.128,-.005],[1.89,p.headWidth*.66,.093,-.014],[1.923+crown,.015,.02,-.018]]:
  [[1.53,.052,.055,.008],[1.64,p.headWidth*.9,.111,.009],[1.755,p.headWidth,.135,.003],[1.875,p.headWidth*.73,.10,-.01],[1.92+crown,.017,.024,-.018]];
 const licensedHead=detail===2;
 if(licensedHead){
  appendMakeHumanHead(m.a,p.skin,{width:p.headWidth/.14,jaw:p.jaw/.088,depth:p.faceDepth,height:p.faceHeight});
 }
 else m.torso(headLevels,p.skin,seg);
 hairMesh(m,p,detail,licensedHead);
 if(licensedHead)for(let i=headStart+9;i<m.a.length;i+=10)m.a[i]=22;
 if(!licensedHead)faceMesh(m,p,detail);
 const body=new Float32Array(m.a);
 // A seated coat drapes above the cushion instead of cutting through the chair.
 // This deformation is cached with the body, never regenerated for each gesture.
 if(seated)for(let i=0;i<body.length;i+=10)if(body[i+1]<1.04){
  body[i+1]=1.04+(body[i+1]-1.04)*.3;
  const normal=unit([body[i+3],body[i+4]/.3,body[i+5]]);body.set(normal,i+3);
 }
 if(bodyCache.size>=MAX_CACHED_BODIES&&!bodyCache.has(key))bodyCache.delete(bodyCache.keys().next().value);
 headStarts.set(body,headStart);bodyCache.set(key,{signature,body});
 return body;
}

const LEISURE_POSES=new Set(['play-ball','jump-rope','dance','stretch','practice-skate']);
const ACTIVITY_POSES=new Set(['idle','walk','work','eat','read','repair','serve','serve-bowl','sit-eat','sit-drink','drink-water','cafe-wash','cantine-stir','sit-read','sit-work','sit-social','sit-passenger','home-clean','home-tidy','home-project','garden-tend','yuna-listen','yuna-test','yuna-read',...LEISURE_POSES]);
// Only these authored current plans authorize a personal gesture. In particular,
// a profession, passion, age or a mention of plants/music does not select a prop.
// Keep this small allowlist aligned with simulation.mjs; unknown plans stay neutral.
const PERSONAL_ACTIVITIES=new Map([
 ...[
  'Dessine les façades','Croque les passants','Écrit une scène au café',
  'Dessine des étoiles inventées','Dessine un voyage possible','Dessine des motifs de feuilles',
  'Dessine des animaux sur des cartes périmées','Dessine un détour pour le plaisir du paysage',
  'Dessine le parcours d’une goutte d’eau','Dessine un parcours accessible aux débutants',
  'Dessine des constellations imaginaires','Dessine un voyage sans obligation de le faire',
  'Dessine un insecte peu remarqué','Dessine un mouvement sans chercher la perfection',
  'Dessine les motifs d’une feuille abîmée','Dessine une plante qui pousse dans un lieu difficile',
  'Note une question ordinaire sur la ville'
 ].map(label=>[label,'sketch']),
 ...['Improvisation musicale','Joue et écoute de la musique au studio partagé'].map(label=>[label,'resonate']),
 ...[
  'Observe les pollinisateurs','Regarde les lumières du ciel','Contemple les constellations',
  'Suit les mouvements des nuages','Observe les couleurs des enseignes','Étudie les formes des arbres',
  'Cherche des formes dans les reflets','Observe une colonie discrète','Observe la circulation du quartier',
  'Observe le front de nuages','Étudie une fresque de lumière','Attend une lumière singulière',
  'Observe les plantes résilientes','Prend l’air et observe la ville depuis le belvédère',
  'Observe les nuages sans en faire une prévision','Attend une lumière sans certitude de la voir'
 ].map(label=>[label,'observe'])
]);

/** Pure visual fallback, never a new simulation activity or a station assignment. */
export function personalActivityKind(n={}){
 if(!['leisure','social'].includes(n.plan?.kind)||n.walking||n.held||['talk','listen'].includes(n.conversationGesture))return null;
 if(n.route?.length||n.motionQueued||n.streetTransitionPhase&&n.streetTransitionPhase!=='street'||n.motionPhase&&!['active','street'].includes(n.motionPhase))return null;
 // Seated/working/reading stations retain their own supported pose. The idle
 // produced by a free standing room allocation may use a personal gesture.
 if(n.activityStationId||n.activityPose&&n.activityPose!=='idle')return null;
 return n.plan.parkPause?'observe':n.plan.kind==='leisure'?PERSONAL_ACTIVITIES.get(n.plan.label)||null:null;
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
// Smooth approach and return with a short resting/handling interval at each end.
// No wall-clock state: a frozen motionTime freezes hands, light layers and props too.
const handlingLift=phase=>{const v=clamp((Math.sin(phase)+.72)/1.44,0,1);return v*v*(3-2*v);};
const readingLayerLift=phase=>.012+.055*handlingLift(phase*.7);

// Independent of the action choice: a lively voice uses wider and quicker
// gestures; a reserved voice keeps the same intent but smaller movements.
function gestureTemperament(n,p){
 const text=String(n.personality||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 if(/reserve|introvert|discret|timide|retenu|calme|pudique/.test(text))return {scope:.63,tempo:.79,twoHands:.12};
 if(/extravert|sociab|enthousias|expressif|expressive|chaleure|joueu/.test(text))return {scope:1.31,tempo:1.19,twoHands:.76};
 return {scope:.85+(p.id%4)*.09,tempo:.88+(p.id%5)*.06,twoHands:.30};
}
// A sparse rest cycle based solely on presentation time. Feet remain planted;
// shifting weight, adjusting a sleeve and scanning the room do not count as
// gameplay actions, conversations, movement, seat use, or proof of work.
function neutralPresence(phase,p,manner,{queued=false,seated=false,mode}={}){
 const scanScale=(queued||mode==='wait')?.18:(seated||mode==='rest')?.16:mode==='survey'?.28:mode==='prepare'?.23:.20;
 const prep=!queued&&mode==='prepare';
 const slow=phase*manner.tempo*(prep?1.15:mode==='rest'?.77:1);
 const lean=Math.sin(slow*.34+p.id*.91)*(.021+.004*(p.id%4));
 // One small one-handed adjustment per resident-specific cycle, not a wave.
 const waiting=queued||mode==='wait', beat=Math.sin(slow*((waiting?.63:prep?.49:.33)+(p.id%5)*.022)+p.id*1.39);
 const rise=clamp((beat-.76)/.24,0,1),settle=rise*rise*(3-2*rise);
 const scan=Math.sin(slow*(.29+(p.id%7)*.021)+p.id*.88);
 return {lean:lean*(queued?.72:1),settle:settle*manner.scope*(waiting?1.22:1),side:p.id%2?1:-1,
  gaze:scan*scanScale*manner.scope};
}
/** Pure, time-driven pose contract for WebGL and software rendering alike. */
export function residentActivityPose(n={},time=0){
 if(!n.walking&&Number.isFinite(n.wcSit)&&n.wcSit>0||Number.isFinite(n.taxiSit)&&n.taxiSit>0){
  const base={...n,wcSit:undefined,taxiSit:undefined,walking:false,reduceMotion:true,held:false,conversationGesture:null,foundPickup:null};
  const taxi=Number.isFinite(n.taxiSit),down=residentActivityPose({...base,activityPose:taxi?'sit-passenger':'sit-social'},time),b=clamp(taxi?n.taxiSit:n.wcSit,0,1);
  if(b===1)return down;
  const up=residentActivityPose({...base,walking:taxi&&n.walking,activityPose:'idle'},time),mixN=(x,y)=>x+(y-x)*b;
  const point=(a,c)=>a.map((v,i)=>mixN(v,c[i]));
  const bones=(a,c)=>a.map((o,i)=>Object.fromEntries(Object.entries(o).map(([k,v])=>
   [k,Array.isArray(v)?point(v,c[i][k]):v])));
  return {...down,bob:mixN(up.bob,down.bob),labelHeight:mixN(up.labelHeight,down.labelHeight),
   arms:bones(up.arms,down.arms),legs:bones(up.legs,down.legs),hands:up.hands.map((p,i)=>point(p,down.hands[i]))};
 }
 const p=appearance(n),t=Number.isFinite(time)?time%86400:0,height=Number.isFinite(n.height)?clamp(n.height,.75,1.25):1;
 const settledRole=!n.motionQueued&&!n.route?.length&&!n.streetTransitionPhase&&(!n.motionPhase||n.motionPhase==='active');
 let kind=n.walking?'walk':ACTIVITY_POSES.has(n.activityPose)?n.activityPose:!settledRole?'idle':n.plan?.kind==='meal'?'eat':n.plan?.kind==='work'?'work':'idle';
 if(kind==='idle')kind=personalActivityKind(n)||kind;
 const seated=kind.startsWith('sit-'),seat=clamp(Number.isFinite(n.seatHeight)?n.seatHeight:.565,.35,.9)/height;
 const gesture=!n.walking&&['talk','listen'].includes(n.conversationGesture)?n.conversationGesture:null;
 const pickup=n.foundPickup;
 const reaching=!n.held&&!n.walking&&!seated&&!gesture&&!n.motionQueued&&!n.route?.length&&
  (!n.streetTransitionPhase||n.streetTransitionPhase==='street')&&
  ['reach','recover'].includes(pickup?.pose)&&Number.isFinite(pickup.phase)&&pickup.phase>=0&&pickup.phase<=1;
 if(reaching)kind='pick-found';

 const manner=gestureTemperament(n,p);
 if(LEISURE_POSES.has(kind)&&(n.held||gesture||n.motionQueued||n.route?.length||
   n.streetTransitionPhase&&n.streetTransitionPhase!=='street'||n.motionPhase&&!['active','street'].includes(n.motionPhase)))kind='idle';
 if(n.held&&!seated&&!gesture)kind='idle';
 const phase=t+p.id*.71,legacyWalk=t*7.4+p.id*.8;
 const settling=!n.reduceMotion&&!n.walking&&!n.held&&!gesture&&kind==='idle'&&
  n.gaitStopAge>0&&n.gaitStopAge<WALK_SETTLE_SECONDS&&n.gaitStopStride>.008&&Number.isFinite(n.gaitPhase);
 const easeStep=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
 const stopProgress=settling?easeStep(n.gaitStopAge/WALK_SETTLE_SECONDS):0;
 const pickupBend=reaching?easeStep(pickup.pose==='reach'?pickup.phase:1-pickup.phase):0;
 const neutral=!n.reduceMotion&&!n.held&&!gesture&&['idle','sit-social'].includes(kind)?
  neutralPresence(phase,p,manner,{queued:!!n.motionQueued||['queued-entry','queued-exit','deferred','arriving','leaving'].includes(n.streetTransitionPhase||n.motionPhase),seated,mode:n.visibleGesture}):null;
 const leisure=LEISURE_POSES.has(kind),ball=kind==='play-ball',rope=kind==='jump-rope',dance=kind==='dance',stretch=kind==='stretch',skate=kind==='practice-skate';
 const heldFrame=!!n.reduceMotion,leisurePhase=heldFrame?0:phase*manner.tempo;
 const ropeAngle=heldFrame?0:leisurePhase*7.1;
 const hop=rope&&!heldFrame?.135*Math.max(0,-Math.sin(ropeAngle))**4:0;
 const rhythm=dance&&!heldFrame?Math.sin(leisurePhase*3.45):0;
 const balance=skate&&!heldFrame?Math.sin(leisurePhase*1.8):0;
 const lead=skate&&!heldFrame?.047*Math.sin(leisurePhase*1.13):0;
 const lean=(neutral?.lean||0)*(settling?stopProgress:1)||(dance?.074*rhythm:skate?.066*balance:0);
 const walkingPose=kind==='walk',gaitActive=!seated&&!n.held&&!gesture&&Number.isFinite(n.gaitPhase)&&n.gaitStride>.008&&
  (walkingPose||!n.gaitStopAge&&['moving','arriving','leaving','street'].includes(n.motionPhase)&&kind==='idle');
 const renderFeet=gaitActive||settling;
 const strideGain=gaitActive?clamp(n.gaitStride,.008,n.reduceMotion?.72:MAX_WALK_STRIDE):walkingPose?(n.reduceMotion?.72:1):0;
 const legPhase=renderFeet?n.gaitPhase:legacyWalk;
 const moving=renderFeet||walkingPose;
 const walkCycle=renderFeet?legPhase:legacyWalk;
 const upperStride=settling?n.gaitStopStride*(1-stopProgress):strideGain;
 const transfer=moving&&!n.reduceMotion?Math.sin(walkCycle)*upperStride:0;
 const weight=transfer*(.016+(p.id%5)*.002);
 const socialBeat=phase*manner.tempo,leadSide=p.id%4===1?-1:1;
 // Keep conversation changes in the pose layer. The actor, route, and
 // transcript are unchanged; frozen clocks and reduced motion stay still.
 const social=gesture&&!n.walking&&!n.held&&!n.motionQueued&&!n.route?.length&&
  (!n.streetTransitionPhase||n.streetTransitionPhase==='street');
 const talkAccent=gesture==='talk'?(n.reduceMotion?.32:handlingLift(socialBeat*.72)):0;
 const turn=social&&!n.reduceMotion?leadSide*manner.scope*(gesture==='talk'?.025+.055*talkAccent:.038):0;
 const torsoYaw=transfer*(.057+(p.id%7)*.008)+turn;
 const walkBob=n.reduceMotion?0:moving?(.009-.012*Math.cos(walkCycle*2)+.0025*Math.sin(walkCycle))*upperStride:0;
 const bob=-.60*pickupBend+hop+(skate?-.047-.038*Math.abs(balance):0)+(seated?seat-.83:0)+(renderFeet||walkingPose?walkBob:n.reduceMotion&&(kind==='idle'||kind==='sit-social'||leisure)?0:Math.sin(t*1.5+p.id)*(seated?.003:.008));
 const reading=['read','sit-read'].includes(kind),eating=['eat','sit-eat'].includes(kind),drinking=kind==='sit-drink'||kind==='drink-water';
 const stirring=kind==='cantine-stir',repairing=kind==='repair',working=['work','sit-work','serve'].includes(kind);
 const sketching=kind==='sketch'||kind==='home-project',resonating=kind==='resonate',observing=kind==='observe',personal=sketching||resonating||observing;
 const cleaning=kind==='home-clean',tidying=kind==='home-tidy',gardenTending=kind==='garden-tend',listeningDevice=kind==='yuna-listen',testingDevice=kind==='yuna-test',readingDevice=kind==='yuna-read';
 const workHeight=clamp(Number.isFinite(n.workHeight)?n.workHeight:1.12,.8,1.65)/height;
 const lift=handlingLift(phase*.9),layer=reading?readingLayerLift(phase):0,service=kind==='serve'?handlingLift(phase*.65):0,hands=[],arms=[],legs=[];
 for(const side of [-1,1]){
  // A planted foot sweeps back over most of the cycle; the other foot lifts
  // through a softer, shorter recovery stroke. Slow movement shortens both.
  let swing=walkingPose?Math.sin(legacyWalk)*.25*side*strideGain:0;
  let footLift=walkingPose?Math.max(0,Math.cos(legacyWalk)*side)**2*.08*strideGain:0;
  if(renderFeet){
   const oldStride=settling?n.gaitStopStride:strideGain;
   const cycle=((legPhase/(2*Math.PI)+(side===1?.5:0))%1+1)%1,contact=.61;
   // One phase revolution represents two measured steps. During support,
   // the foot must travel the same distance backward as the body advances.
   // Keep the legacy sample for scripted walks without measured distances.
   const measured=Number.isFinite(n.gaitStepLength)&&n.gaitStepLength>0;
   const settle=clamp(oldStride/.19,0,1);
   const halfSupport=measured?clamp(n.gaitStepLength,.25,.88)*contact*settle*(n.reduceMotion?.72:1):.315*oldStride;
   if(cycle<contact){swing=halfSupport*(1-2*cycle/contact);footLift=0;}
   else{
    const u=(cycle-contact)/(1-contact),ease=u*u*(3-2*u);
    swing=halfSupport*(-1+2*ease);footLift=.112*oldStride*Math.sin(Math.PI*u)**1.55;
   }
   if(settling){
    // The foot already in the air lands first. The support foot holds
    // a beat, then takes a small recovery step without moving the actor.
    const base=((legPhase/(2*Math.PI))%1+1)%1;
    const first=base>.61?-1:base>.11&&base<.50?1:base<.31?-1:1;
    const u=side===first?clamp(n.gaitStopAge/.20,0,1):clamp((n.gaitStopAge-.075)/.225,0,1);
    const soften=easeStep(u);
    footLift=footLift*(1-soften)+Math.min(.042,Math.abs(swing)*.16)*Math.sin(Math.PI*u)**2;
    swing*=1-soften;
   }
  }
  if(rope)footLift=hop;
  if(dance){const step=Math.max(0,side*rhythm);footLift=.08*step*step;swing=.15*step;}
  const foot=seated?[side*.14,kind==='sit-passenger'?(Number.isFinite(n.passengerFootY)?clamp(n.passengerFootY,.10,.36):.265):.095,.51]:skate?[side*.064,.177,side*.232]:[side*(.108+(dance?.10*Math.max(0,side*rhythm):0)),.095+footLift,swing];
  const knee=reaching?[side*.124,.52-.26*pickupBend,.04+.22*pickupBend]:seated?[side*.14,seat+.055,.43]:skate?[side*.10+lean*.55,.56+bob,side*.16+.08+lead]:[side*.112,.52+bob+footLift*.28,swing*.52+.025+footLift*.12];
  legs.push({side,hip:[side*.102+lean*.68+weight,seated?seat+.11:.94+bob,lead-(reaching?.10*pickupBend:0)],knee,ankle:[foot[0],foot[1]+.05,foot[2]],foot});
  const rootX=p.shoulder*.78;
  const shoulder=[side*rootX+lean+weight*.55,1.365+bob,.004+lead-side*torsoYaw*rootX];
  // Counter-swing with individual amplitude and a small delayed elbow/wrist follow-through.
  const armGain=.82+(p.id%7)*.057,follow=moving&&!n.reduceMotion?Math.cos(walkCycle)*upperStride*side:0;
  let elbow=[side*(p.shoulder+.026)+weight*.44,1.12+bob,-swing*.55*armGain+.019*follow],
   hand=[side*(p.shoulder+.028)+weight*.36,.89+bob+Math.abs(swing)*.20,-swing*.82*armGain+.033*follow];
  if(seated)hand=[side*.2,seat+.23,.24];
  if(kind==='sit-passenger'){
   // The two hands rest separately on their thighs; there is no driving pose.
   hand=[side*(side===1?.138:.153),seat+(side===1?.113:.102),side===1?.31:.38];
   elbow=[side*.212,seat+.31,side===1?.075:.12];
  }
  if(!n.held&&!gesture){
   if(eating||drinking){
    // The utensil/cup approaches the lower face, then returns to the plate.
    const resting=seated?seat+.42:1.15,mouth=1.50+bob;
    hand=side===1?[.20-lift*.13,resting+(mouth-resting)*lift,.30-lift*.06]:[-.17,(seated?seat+.43:1.08),.33];
   }
   else if(reading){hand=[side*.19,1.23+bob+.045+(side===1?layer:0),.37];}
   else if(repairing){hand=side===1?[-.13+.012*Math.sin(phase*2.2),workHeight+.267+.018*handlingLift(phase*4.4),.59]:[-.22,workHeight+.075,.59];}
   else if(working){
    const reach=handlingLift(phase*.82+side*1.12);
    hand=kind==='serve'?[side*.18,workHeight+.08+service*.025,.43+service*.08]:
      [side*(.17+.04*reach),workHeight+.05+bob+.09*reach,.31+.14*reach];
   }
   else if(kind==='serve-bowl'){
    hand=[side*.14,workHeight+.085,.44];
   }
   else if(stirring){
    const wave=n.reduceMotion?0:phase*2.15;
    hand=side===1?[.15+.050*Math.sin(wave),workHeight+.155+.016*Math.sin(wave*2),.56+.064*Math.cos(wave)]:
     [-.13,workHeight+.092,.37];
   }
   else if(kind==='cafe-wash'){
    const rinse=n.reduceMotion?0:Math.sin(phase*2.8);
    hand=side===1?[.09+rinse*.07,workHeight+.066,.46+rinse*.055]:[-.09,workHeight+.045,.47];
   }
   else if(cleaning){const sweep=Math.sin(phase*2.1);hand=side===1?[.12+sweep*.145,workHeight+.033+bob,.54+Math.cos(phase*2.1)*.10]:[-.20,workHeight+.013+bob,.42];}
   else if(tidying){const reach=handlingLift(phase*.75);hand=[side*.157,1.02+bob+.24*reach,.245+.27*reach];}
   else if(gardenTending){
    const tend=handlingLift(phase*1.36);
    hand=side===1?[.07+.23*tend,workHeight+.11+bob-.055*tend,.30+.32*tend]:[-.16,workHeight+.12+bob,.35+.11*tend];
   }
   else if(ball){
    const release=heldFrame?0:(1-Math.cos(leisurePhase*5.3))*.5;
    hand=side===1?[.23,1.11-.23*release,.32+.045*release]:[-.23,1.02,.22];
   }
   else if(rope){
    const grip=heldFrame?0:Math.cos(ropeAngle);
    hand=[side*.45,1.10+bob+.035*grip,.09+.045*grip];
   }
   else if(dance){
    const lift=.5+.5*side*rhythm;
    hand=[side*(.29+.27*lift)+lean,1.16+bob+.40*lift,.18+.13*lift];
   }
   else if(skate){
    hand=[side*(.43+.06*side*balance)+lean,1.27+bob+.11*side*balance,.19+lead];
   }
   else if(stretch){
    const reach=heldFrame?.38:.36+.64*handlingLift(leisurePhase*.78);
    hand=[side*(.41+.20*reach),1.38+.47*reach,.13];
   }
   else if(neutral){
    const adjustment=side===neutral.side?neutral.settle:0;
    const restingHand=seated?[side*.20+lean,seat+.23+.08*adjustment,.24+.045*adjustment]:
     [side*(p.shoulder+.039-.041*adjustment)+lean,.89+bob+.21*adjustment,.095*adjustment];
    const restingElbow=[side*(p.shoulder+.028)+lean,1.10+bob+(seated?-.10:0)+.07*adjustment,.04*adjustment];
    hand=settling?hand.map((v,i)=>v+(restingHand[i]-v)*stopProgress):restingHand;
    elbow=settling?elbow.map((v,i)=>v+(restingElbow[i]-v)*stopProgress):restingElbow;
   }
   else if(listeningDevice){const lean=handlingLift(phase*.8);hand=side===1?[.195-.038*lean,1.34+.24*lean+bob,.20-.085*lean]:[-.16,1.00+bob,.10];}
   else if(testingDevice){const scan=handlingLift(phase*1.1);hand=side===1?[.13+.065*Math.sin(phase*1.35),1.18+.065*scan+bob,.41+.10*scan]:[-.18,1.08+bob,.18];}
   else if(readingDevice){const tap=handlingLift(phase*1.35);hand=side===1?[.10-.035*tap,1.26+.045*tap+bob,.27]:[-.11,1.20+bob,.25];}
   else if(sketching){
    // A short stylus stroke on a floating panel; the other hand carries its rail.
    hand=side===1?[.035+.044*Math.sin(phase*1.7),1.29+bob+.033*Math.sin(phase*2.1),.215]:[-.13,1.20+bob,.205];
   }
   else if(resonating){
    // Alternating thumb plucks on the two banks of a palm-sized resonance frame.
    const pluck=handlingLift(phase*3+side*Math.PI*.5);
    hand=[side*(.115-.014*pluck),1.265+bob+.014*pluck,.215];
   }
   else if(observing){
    // Raise the near hand to the chin, pause, then lower it; no invented gadget.
    const attention=handlingLift(phase*.48);
    hand=side===1?[.10-.045*attention,1.14+bob+.43*attention,.19]:[-.18,1.0+bob,.12];
   }
  }
  if(gesture==='talk'){
   const accent=talkAccent,breath=n.reduceMotion?0:Math.sin(socialBeat*1.42);
   hand=side===leadSide?[side*(.23+manner.scope*(.025+.057*breath*accent)),1.12+bob+manner.scope*(.05+.16*accent),.185+manner.scope*(.04+.107*accent)]:
    [side*(.22+manner.twoHands*.05*accent),1.04+bob+manner.twoHands*.18*accent,.20+manner.twoHands*.10*accent];
  }
  if(gesture==='listen'){
   const breathe=n.reduceMotion?0:Math.sin(socialBeat*.72)*.012;
   if(social&&seated)hand=[side*(.167+(side===leadSide?.018:0)),seat+.235+breathe,.255];
   else if(social)hand=side===leadSide?
    [side*(p.shoulder+.018),.96+bob+breathe,.132]:[side*(p.shoulder+.032),.902+bob,.045];
   else hand=side===1?[.21,1.02+bob+breathe,.18]:[-.22,.94+bob,.12];
  }
  if(seated||reading||repairing||stirring||eating||drinking||['serve','serve-bowl'].includes(kind)||cleaning||tidying||gardenTending||listeningDevice||testingDevice||readingDevice||gesture)elbow=[side*(p.shoulder+.07),(shoulder[1]+hand[1])*.5-.10,(shoulder[2]+hand[2])*.42];
  if(social){
   // Follow the gesture through the upper body without pointing both
   // elbows outward. As the other person speaks, let the wrists settle.
   const relaxed=gesture==='listen',quietArm=side!==leadSide;
   const spread=relaxed?.036:quietArm?.048:.058+.014*manner.scope;
   elbow=[(shoulder[0]+hand[0])*.5+side*spread,
    (shoulder[1]+hand[1])*.5-(relaxed?.075:.082),
    (shoulder[2]+hand[2])*(relaxed?.38:.46)-.012];
  }
  if(leisure)elbow=[(shoulder[0]+hand[0])*.5+side*.075,(shoulder[1]+hand[1])*.5-.09,(shoulder[2]+hand[2])*.5];
  if(personal){hand[2]-=.026;elbow=[side*.18,(shoulder[1]+hand[1])*.5-.11,.082];}
  if(reaching){
   hand=side===1?[.19-.16*pickupBend,.89-.79*pickupBend,.08+.40*pickupBend]:[-.20,.88-.45*pickupBend,.12+.10*pickupBend];
   elbow=[side*.25,(shoulder[1]+hand[1])*.51,.08+.16*pickupBend];
  }
  hands.push(hand);arms.push({side,shoulder,elbow,hand});
 }
 const prop=reaching?(pickup.pose==='recover'&&pickup.committed===true?'found-keyring':null):n.held||gesture?null:reading?'book':repairing?'tool':stirring?'cantine-spatula':eating?'meal':drinking?(kind==='drink-water'?'gourde':'cup'):working?(kind==='serve'?'cup':'work'):cleaning?'cloth':tidying?'sorting-box':gardenTending?'garden-trowel':testingDevice||readingDevice?'resonance-probe':sketching?'light-slate':resonating?'resonator':ball?'play-ball':rope?'jump-rope':skate?'skateboard':null;
 const headYaw=n.reduceMotion||n.held&&!gesture?0:moving?-torsoYaw*.80:gesture==='listen'?(.066*Math.sin(socialBeat*.78)+.026*leadSide)*manner.scope:gesture==='talk'?-turn*.44:
  observing?.26*manner.scope*Math.sin(phase*.59*manner.tempo):listeningDevice?.14*Math.sin(phase*.84):
  dance?.10*rhythm:skate?.12*balance:neutral?.gaze??0;
 const playBall=ball?(heldFrame?[hands[1][0],hands[1][1]-.13,hands[1][2]+.06]:
   [hands[1][0],.105+.885*Math.abs(Math.cos(leisurePhase*2.65)),.40]):null;
 const ropeCenter=rope?{y:heldFrame?.22:(hands[0][1]+hands[1][1])*.5+Math.sin(ropeAngle)*1.22,
   z:heldFrame?.60:.09+Math.cos(ropeAngle)*1.0}:null;
 if(ropeCenter)ropeCenter.y=Math.max(.035,ropeCenter.y);
 return {kind,seated,gesture,bob,weight,torsoYaw,legs,arms,hands,prop,phase,headYaw,workHeight,playBall,ropeCenter,labelHeight:(seated?seat+1.32:2.2-.60*pickupBend)*height};
}

export function residentMesh(n,time,detail=2) {
 detail=detail===2?2:detail===1?1:0;
 const p=appearance(n),m=meshBuilder(),pose=residentActivityPose(n,time),{bob}=pose;
 // Restrict the new rig to the poses where it has passed deformation checks.
 const fullCostume=n.costumeRig;
 const fullBergs=n.id==='kael'&&n.fullBergs===true;
 const segments=detail===2?7:5,pants=tint(p.coat,p.style===2?.47:.61),boot=p.style===1?[.14,.11,.081]:p.style===4?[.12,.145,.153]:[.095,.106,.109];
 if(!fullBergs&&!fullCostume)for(let j=0;j<2;j++){
  const {side,hip,knee,ankle,foot}=pose.legs[j],{shoulder,elbow,hand}=pose.arms[j];
  m.jointTube(hip,knee,ankle,[.080+(p.hip-.162)*.33,.059,.043],pants,segments,.91);
  if(detail)m.shoe(foot[0],foot[1],foot[2],p.style===2?.144:.126,boot,p.style);
  else m.box(foot[0],foot[1],foot[2]+.032,.125,.135,.235,boot);
  m.jointTube(shoulder,elbow,hand,[.067+(p.shoulder-.187)*.25,.052,.035],p.coat,segments,.86);
  if(detail){
   const cuff=hand.map((v,i)=>v+(elbow[i]-v)*.11);
   m.limb(cuff,hand,.038,.036,mix(p.coat,p.trim,.35),CLOTH,5);
  }
  m.ellipsoid(hand[0],hand[1]-.042,hand[2],.042,.065,.033,p.skin,0,detail===2?3:2,5);
  if(detail===2){
   m.limb([hand[0]-side*.029,hand[1]-.01,hand[2]+.01],[hand[0]-side*.045,hand[1]-.055,hand[2]+.025],.015,.012,p.skin,0,4);
  }
 }
 if(pose.prop==='found-keyring'){
  const [x,y,z]=pose.hands[1],cy=y-.066;
  const point=(a,r)=>[x+.014+Math.sin(a)*r,cy+Math.cos(a)*r,z+.040];
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,b=a+Math.PI/4;
   m.limb(point(a,.030),point(b,.030),.006,.006,[.15,.67,.68],0,4);
  }
  for(const [dx,dz,h] of [[-.008,0,.060],[.028,.007,.071]]){
   m.box(x+.014+dx,cy-.026-h/2,z+.040+dz,.014,h,.009,[.61,.65,.67]);
   m.box(x+.020+dx,cy-.021-h,z+.040+dz,.020,.014,.009,[.62,.66,.67]);
  }
 }
 if(pose.prop==='gourde'){
  const [x,y,z]=pose.hands[1];m.limb([x,y-.08,z],[x,y+.11,z],.043,.045,[.27,.57,.62],4,8);
  m.limb([x,y+.10,z],[x,y+.145,z],.032,.031,p.trim,1,8);
 }
 if(pose.prop==='meal'||pose.prop==='cup'){
  const [x,y,z]=pose.hands[1];
  if(pose.prop==='cup'||(detail&&!pose.seated))m.limb([x,y-.02,z+.025],[x,y+.10,z+.025],.048,.057,p.trim,0,detail===2?8:5);
  if(pose.prop==='meal'&&pose.seated){
   const left=pose.hands[0];m.box(left[0]+.04,left[1]-.04,left[2]+.04,.29,.035,.23,[.78,.82,.74]);
   if(detail){m.ellipsoid(left[0]+.04,left[1]-.006,left[2]+.04,.09,.045,.065,[.72,.4,.18],0,2,5);m.limb([x,y+.025,z+.035],[x,y+.16,z+.07],.009,.009,[.7,.75,.73],0,4);}
  }
 }
 if(pose.prop==='book'){
  // Legacy prop ID retained for callers, but no cover, paper, spine or page.
  // An open prism reader suspends separate luminous data ribbons between rails.
  const y=1.23+bob,z=.37,lift=readingLayerLift(pose.phase),metal=[.12,.19,.24],light=[.24,.84,.92];
  for(const side of [-1,1]){
   m.box(side*.19,y,z,.028,.045,.23,metal);
   m.box(side*.19,y+.026,z,.012,.008,.18,p.accent,.38);
  }
  m.box(0,y-.016,z-.105,.38,.025,.022,metal);
  m.box(-.15,y-.038,z-.065,.06,.032,.10,tint(p.trim,.68)); // replaceable data cartridge
  const count=detail===2?5:3;
  for(let k=0;k<count;k++){
   const zz=z-.075+k*.15/(count-1),left=-.16+(k%2)*.028;
   m.patch([left,y+.018,zz-.009],[.19,y+.018+lift,zz-.009],[.19,y+.018+lift,zz+.009],[left,y+.018,zz+.009],light,.46);
  }
  if(detail)for(let k=0;k<3;k++)m.box(-.12+k*.055,y+.045,z-.055,.025,.016,.025,p.accent,.25);
 }
 const personalPropStart=m.a.length;
 if(pose.prop==='light-slate'){
  const y=1.24+bob,metal=[.12,.19,.24],light=[.24,.84,.92];
  // Narrow side rails and an open centre, rather than a paper notebook or screen box.
  for(const side of [-1,1])m.box(side*.13,y,.205,.022,.25,.028,metal);
  m.box(0,y-.117,.205,.26,.022,.028,metal);
  m.patch([-.116,y-.1,.226],[.116,y-.1,.226],[.116,y+.1,.226],[-.116,y+.1,.226],[.045,.15,.19],.10);
  // A small original architectural trace remains recognisable in the economy LOD.
  const trace=[[-.09,-.062],[-.09,.023],[-.032,.073],[.026,.023],[.026,-.062],[.084,-.062],[.084,.045]];
  for(let i=1;i<trace.length;i++)m.limb([trace[i-1][0],y+trace[i-1][1],.231],[trace[i][0],y+trace[i][1],.231],.0035,.0035,light,.42,3);
  const [x,hy,z]=pose.hands[1],tip=[x-.022,hy-.115,.234];
  m.limb(tip,[x+.008,hy+.025,z+.026],.006,.008,p.trim,0,detail===2?5:4);
  m.limb(tip,[tip[0]+.003,tip[1]+.015,tip[2]-.002],.004,.005,light,.55,3);
  if(detail)m.box(-.13,y-.074,.23,.035,.035,.018,p.accent,.24);
 }
 if(pose.prop==='resonator'){
  const y=1.20+bob,metal=[.12,.19,.24];
  // Five unequal resonant blades bridge an open frame. This is a visual instrument,
  // not an audio generator, and its whole silhouette stays close to the chest.
  for(const side of [-1,1])m.limb([side*.085,y-.08,.215],[side*.105,y+.09,.215],.024,.022,metal,0,detail===2?6:4);
  m.box(0,y-.075,.215,.18,.028,.05,metal);
  m.box(0,y+.07,.215,.21,.025,.05,tint(p.trim,.65));
  for(let k=0;k<5;k++){
   const h=.115-Math.abs(k-2)*.014,pluck=handlingLift(pose.phase*3+(k<2?-1:1)*Math.PI*.5);
   m.box((k-2)*.033,y+.07-h/2,.248+pluck*.003,.017,h,.012,[.46,.71,.75],.12+pluck*.16);
  }
  if(detail)for(const side of [-1,1])m.box(side*.102,y-.035,.244,.018,.035,.015,p.accent,.26);
 }
 if(['light-slate','resonator'].includes(pose.prop))for(let i=personalPropStart+2;i<m.a.length;i+=10)m.a[i]-=.026;
 if(pose.prop==='cantine-spatula'){
  const [x,y,z]=pose.hands[1];
  m.limb([x,y-.048,z-.039],[x-.014,y-.185,z+.16],.012,.009,[.47,.63,.65],4,5);
  m.ellipsoid(x-.014,y-.18,z+.16,.030,.012,.046,[.61,.70,.69],4,2,6);
 }
 if(pose.prop==='tool'){
  const [x,y,z]=pose.hands[1];m.limb([x,y-.11,z],[x,y+.055,z],.023,.027,[.91,.58,.19],0,detail===2?6:4);
  m.limb([x,y-.22,z],[x,y-.11,z],.009,.009,[.65,.7,.72],0,4);
  if(detail)m.box(pose.hands[0][0]+.07,pose.workHeight+.025,.59,.18,.035,.13,tint(p.accent,.55));
 }
 if(pose.prop==='cloth'){
  const [x,y,z]=pose.hands[1];
  m.box(x,y-.045,z+.016,.126,.023,.094,[.41,.66,.60]);
  if(detail)m.box(x,y-.031,z+.025,.104,.006,.048,[.56,.75,.69]);
 }
 if(pose.prop==='sorting-box'){
  const y=(pose.hands[0][1]+pose.hands[1][1])*.5-.047,z=pose.hands[1][2]+.007;
  m.box(0,y,z,.29,.116,.172,[.24,.38,.36]);
  m.box(0,y+.064,z,.302,.02,.179,[.39,.55,.51]);
 }
 if(pose.prop==='resonance-probe'){
  const [x,y,z]=pose.hands[pose.kind==='yuna-read'?0:1],v=pose.kind==='yuna-read',color=[.52,.76,.56];
  m.box(x+(v?.095:0),y-.03,z+.035,v?.22:.09,.08,.13,[.21,.34,.34]);
  m.box(x+(v?.095:0),y+.015,z+.038,v?.17:.058,.012,.09,color,.38);
  if(!v)m.box(x,y-.025,z+.116,.040,.035,.045,color,.58);
 }
 if(pose.prop==='garden-trowel'){
  const [x,y,z]=pose.hands[1];
  m.limb([x,y-.028,z],[x+.07,y-.12,z+.16],.019,.022,[.31,.23,.14],0,5);
  m.limb([x+.065,y-.11,z+.145],[x+.10,y-.16,z+.23],.027,.037,[.56,.61,.56],8,5);
 }
 if(pose.prop==='play-ball'&&pose.playBall){
  const [x,y,z]=pose.playBall, orange=[.80,.30,.095], trim=[.29,.10,.08];
  m.ellipsoid(x,y,z,.103,.103,.103,orange,0,detail===2?5:3,detail===2?10:6);
  if(detail)for(const axis of [0,1])for(let i=0;i<6;i++){
   const angle=j=>j*Math.PI/3;
   const edge=j=>axis===0?[x+.103*Math.cos(angle(j)),y,z+.103*Math.sin(angle(j))]:
    [x+.103*Math.cos(angle(j)),y+.103*Math.sin(angle(j)),z];
   m.limb(edge(i),edge(i+1),.005,.005,trim,0,3);
  }
 }
 if(pose.prop==='jump-rope'&&pose.ropeCenter){
  const c=pose.ropeCenter, [left,right]=pose.hands,count=detail===2?10:6;
  const arc=i=>{
   const t=i/count,k=Math.sin(Math.PI*t),h=(a,b)=>a+(b-a)*t;
   return [h(left[0],right[0]),h(left[1],right[1])*(1-k)+c.y*k,h(left[2],right[2])*(1-k)+c.z*k];
  };
  for(let j=0;j<count;j++)m.limb(arc(j),arc(j+1),.011,.011,[.80,.55,.14],.16,4);
  for(const [x,y,z] of pose.hands)m.limb([x,y-.05,z],[x,y+.07,z],.024,.024,p.trim,0,5);
 }
 if(pose.prop==='skateboard'){
  const wood=[.49,.26,.13],grip=[.15,.18,.19],wheel=[.66,.66,.57];
  // Stationary deck, grip and four wheels. The rider transfers weight
  // above it; neither the board nor the actor advances along a route.
  m.box(0,.101,0,.30,.026,.86,wood);
  m.box(0,.115,0,.286,.006,.79,grip);
  for(const end of [-1,1]){
   m.limb([0,.102,end*.35],[0,.132,end*.46],.11,.077,grip,0,5);
   m.limb([-.16,.057,end*.27],[.16,.057,end*.27],.015,.015,[.37,.39,.39],0,4);
   for(const side of [-1,1])m.limb([side*.135,.057,end*.27],[side*.172,.057,end*.27],.056,.056,wheel,0,detail===2?8:5);
  }
 }
 if(pose.prop==='work'&&detail){
  const garden=n.profile?.work==='jardin',cafe=n.profile?.work==='cafe';
  if(cafe)m.limb([.13,1.10+bob,.31],[.13,1.22+bob,.31],.04,.05,p.trim,0,8);
  else if(garden){m.box(.1,1.08+bob,.35,.17,.14,.14,[.26,.4,.33]);m.limb([.16,1.11+bob,.35],[.28,1.2+bob,.40],.02,.012,p.trim,0,6);}
  else{m.box(0,1.10+bob,.30,.34,.025,.23,[.08,.14,.16]);m.box(0,1.116+bob,.30,.28,.006,.18,p.accent,.65);}
 }
 if(fullBergs||fullCostume){
  return {body:bergs02Mesh(pose,n.id==='kael'?n.wardrobe:null,fullCostume,n.id),headStart:Infinity,headYaw:0,weight:0,torsoYaw:0,limbs:m.a,bob:0,labelHeight:pose.labelHeight};
 }
 const body=staticBody(n,p,detail,pose.seated);
 return {body,headStart:headStarts.get(body),headYaw:pose.headYaw,weight:pose.weight,torsoYaw:pose.torsoYaw,limbs:m.a,bob,labelHeight:pose.labelHeight};
}

export function clearVisualCache(){bodyCache.clear();}
export function renderBudget({mode='auto',width=1280,pixelRatio=1,slow=false,webgl=true}={}) {
 const compact=width<760,economy=mode==='eco'||(mode==='auto'&&slow)||!webgl;
 return {pixelRatio:Math.min(pixelRatio,economy?.8:compact?1.1:1.5),npcDistance:economy?40:65,farDetail:economy?0:1,particles:economy?22:compact?42:78,effects:!economy};
}
