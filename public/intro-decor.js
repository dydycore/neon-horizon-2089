// Reuses geometry only: source scene event actors, collision and mannequin
// are never imported. The existing city supplies dimensions and materials.
import {introDecor} from './intro-decor-data.js';

const mix=(original,tint,weight)=>introDecor.materials[original].map((v,i)=>v*(1-weight)+tint[i]*weight);
const steel=mix('M_FlatCol',[.20,.30,.34],.72), blue=mix('MI_Intro_Colorway',[.40,.82,1],.78),
 turquoise=mix('M_Light',[.16,.82,.69],.90), copper=[.75,.36,.17],
 amber=mix('M_Glow',[.94,.78,.42],.52), leaf=[.33,.66,.44], basalt=mix('M_Metal',[.17,.25,.28],.73);
const sets=[
 [['beam',0,.00,-.06,.94,.11,.15,basalt,9],['chamfer',-.40,.04,.00,.15,.22,.11,steel,9],['chamfer',.40,.04,.00,.15,.22,.11,steel,9],['lamp',0,.01,.047,.68,.044,.05,amber,1.28]],
 [['brace',0,.00,-.055,.92,.17,.14,steel,9],['disc',-.23,.035,.04,.25,.23,.065,basalt,9],['disc',.23,.035,.04,.25,.23,.065,basalt,9],['lens',0,.025,.066,.19,.15,.06,blue,1.22]],
 [['bar',0,.01,-.054,.84,.13,.14,basalt,9],['cornice',-.35,.04,.035,.20,.21,.15,copper,9],['reveal',.34,.037,.035,.20,.19,.15,steel,9],['lamp',0,.015,.06,.48,.052,.05,turquoise,1.26]],
 [['cover',0,.01,-.056,.80,.18,.14,steel,9],['ramp',-.28,.015,.028,.24,.14,.13,basalt,9],['ramp',.28,.015,.028,.24,.14,.13,basalt,9],['beacon',0,.034,.071,.19,.17,.05,leaf,1.18]],
];

export function placeIntroDecorPart(tri,key,spot,size,col,material){
 const {positions:p,triangles:t}=introDecor.parts[key];
 const {x,y,z,nx=0,nz=1}=spot,[w,h,d]=size;
 const point=i=>[x+nz*p[i*3]*w+nx*p[i*3+2]*d,y+p[i*3+1]*h,z-nx*p[i*3]*w+nz*p[i*3+2]*d];
 let count=0;
 for(let i=0;i<t.length;i+=3){
  const a=point(t[i]),b=point(t[i+1]),c=point(t[i+2]);
  const [ux,uy,uz]=b.map((v,j)=>v-a[j]),[vx,vy,vz]=c.map((v,j)=>v-a[j]);
  const n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx],l=Math.hypot(...n);
  if(l<=1e-8)continue;
  tri(a,b,c,n.map(v=>v/l),col,material);
  count++;
 }
 return count;
}

export function drawIntroDecorFacade(tri,b,designIndex){
 if(b.decorOnly||b.h<6||!b.door)return 0;
 const nx=Math.round(-Math.sin(b.door.yaw)),nz=Math.round(Math.cos(b.door.yaw));
 if(Math.abs(nx)+Math.abs(nz)!==1)return 0;
 const front=(nx?b.w:b.d)/2-.35, span=(nx?b.d:b.w)-.7;
 const width=Math.min(2.5,span*.36),u0=nx?-nx*(b.door.z-b.z):nz*(b.door.x-b.x);
 const u=Math.max(-span/2+width*.57,Math.min(span/2-width*.57,u0));
 let count=0;
 for(const [key,side,dy,depth,w,h,d,pigment,m] of sets[designIndex%sets.length]){
  const x=b.x+nz*(u+side*width)+nx*(front+.16+depth),z=b.z-nx*(u+side*width)+nz*(front+.16+depth);
  count+=placeIntroDecorPart(tri,key,{x,y:4.80+dy,z,nx,nz},[w*width,h,d],pigment,m);
 }
 return count;
}

export function drawIntroDecorStreetBay(tri,bay){
 // Details sit on equipment already registered as solid. No additional
 // blocker or interaction and no geometry on the benches.
 const parts={
  filter:[['disc',.80,.055,.80,steel,9],['beacon',.23,.13,.23,leaf,1.14]],
  cabinet:[['cover',.79,.062,.80,basalt,9],['lamp',.61,.065,.19,amber,1.15]],
  transit:[['chamfer',.84,.105,.81,blue,9],['lens',.33,.068,.34,turquoise,1.18]],
  crate:[['ramp',.75,.076,.76,copper,9]],
 };
 let count=0;
 for(const solid of bay.solids){
  const kind=solid.id.split('-').at(-1);
  let bottom=solid.h+.027;
  for(const [key,w,h,d,pigment,m] of parts[kind]||[]){
   count+=placeIntroDecorPart(tri,key,{x:solid.x,y:bottom+h/2,z:solid.z},[solid.w*w,h,solid.d*d],pigment,m);
   bottom+=h*.96;
  }
 }
 return count;
}
