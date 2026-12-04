// Metres in bind space. Adjust horizontal body sections independently;
// stature is applied to the entire posed assembly to keep all joints aligned.
const profiles=Object.freeze({
 original:Object.freeze({label:'D’origine',height:1,shoulders:0,chest:0,waist:0,hips:0,thighs:0}),
 compact:Object.freeze({label:'Compact · hanches plus larges',height:.94,shoulders:-.025,chest:.05,waist:-.045,hips:.105,thighs:.065}),
 long:Object.freeze({label:'Grand · épaules plus larges',height:1.08,shoulders:.095,chest:.075,waist:-.03,hips:-.045,thighs:-.065})
});
export const wardrobeFitProfiles=()=>Object.entries(profiles).map(([id,p])=>[id,p.label]);
export function wardrobeFitProfile(id){return Object.hasOwn(profiles,id)?profiles[id]:null;}
const retained=new WeakMap();
function band(y,center,radius){
 const t=(y-center)/radius;
 if(Math.abs(t)>=1)return [0,0];
 const a=1-t*t;return [a*a,-4*t*a/radius];
}
function axes(p,y){
 const [s,ds]=band(y,1.46,.12),[c,dc]=band(y,1.34,.16),
 [w,dw]=band(y,1.10,.17),[h,dh]=band(y,.94,.19),[t,dt]=band(y,.75,.17);
 return [
  1+p.shoulders*s+p.chest*.30*c+p.waist*w+p.hips*h+p.thighs*t,
  p.shoulders*ds+p.chest*.30*dc+p.waist*dw+p.hips*dh+p.thighs*dt,
  1+p.chest*c+p.waist*.65*w+p.hips*.55*h+p.thighs*.65*t,
  p.chest*dc+p.waist*.65*dw+p.hips*.55*dh+p.thighs*.65*dt
 ];
}
export function fitWardrobePoint(p,x,y,z,nx,ny,nz,allowance=0){
 let [sx,dx,sz,dz]=axes(p,y);
 const [w,dw]=band(y,1.065,.11);
 let a=1,b=0;
 const edge=Math.abs(x),t=(edge-.135)/.14;
 if(t>=1)a=0;
 else if(t>0){a=1-t*t*(3-2*t);b=-6*t*(1-t)*Math.sign(x)/.14;}
 // Give room only at the lower torso, keeping sleeves and wrists untouched.
 sx+=allowance*w*a;dx+=allowance*dw*a;sz+=allowance*w*a;dz+=allowance*dw*a;
 // J^-T of the localized taper, including its horizontal derivative.
 nz/=sz;nx=(nx-nz*z*allowance*w*b)/(sx+x*allowance*w*b);
 ny-=nx*x*dx+nz*z*dz;
 const length=Math.hypot(nx,ny,nz)||1;
 return [sx*x,y,sz*z,nx/length,ny/length,nz/length];
}
export function fitWardrobeRig(rig,id,allowance=0){
 const p=wardrobeFitProfile(id);
 if(!p)throw new RangeError('Unknown wardrobe fit profile');
 if(id==='original'&&!allowance)return rig;
 let cache=retained.get(rig);if(!cache){cache=new Map();retained.set(rig,cache);}
 const key=id+'|'+allowance;
 if(cache.has(key))return cache.get(key);
 const points=rig.points.slice();
 for(let i=0;i<points.length;i+=10)
  points.set(fitWardrobePoint(p,points[i],points[i+1],points[i+2],points[i+3],points[i+4],points[i+5],allowance),i);
 const fitted={...rig,points,surfaceBase:rig};cache.set(key,fitted);return fitted;
}
export function fitWardrobeHeight(mesh,id){
 const p=wardrobeFitProfile(id);
 if(!p)throw new RangeError('Unknown wardrobe fit profile');
 if(p.height===1)return mesh;
 for(let i=0;i<mesh.length;i+=10){
  mesh[i+1]*=p.height;
  const y=mesh[i+4]/p.height,len=Math.hypot(mesh[i+3],y,mesh[i+5])||1;
  mesh[i+3]/=len;mesh[i+4]=y/len;mesh[i+5]/=len;
 }
 return mesh;
}

// Cross-section through real indexed triangles. Intersect a line at x=0
// with the torso section to exclude sleeves, even when they share its y.
function section(rig,y,centralDepth=false){
 let lo=Infinity,hi=-Infinity;
 const {points:p,indices:ids}=rig;
 for(let i=0;i<ids.length;i+=3){
  const hits=[];
  for(let j=0;j<3;j++){
   const a=ids[i+j]*10,b=ids[i+(j+1)%3]*10,ay=p[a+1],by=p[b+1];
   if((ay<=y)===(by<=y))continue;
   const t=(y-ay)/(by-ay);
   hits.push([p[a]+(p[b]-p[a])*t,p[a+2]+(p[b+2]-p[a+2])*t]);
  }
  if(!centralDepth){
   for(const [x] of hits){lo=Math.min(lo,x);hi=Math.max(hi,x);}
  }else if(hits.length===2){
   const [[x,z],[a,b]]=hits;
   if((x<=0)!==(a<=0)){const v=z+(b-z)*x/(x-a);lo=Math.min(lo,v);hi=Math.max(hi,v);}
  }
 }
 return hi>lo?Math.round((hi-lo)*1000)/10:null;
}
export function wardrobeFitMeasurements(fitting,profile,allowance=0){
 if(!fitting)return null;
 const [,,,,top,pants]=fitting.rigs;
 const a=fitWardrobeRig(top,profile,allowance),b=fitWardrobeRig(pants,profile);
 return {top:section(a,1.37,true),hips:section(b,.94)};
}

// Audited on the actual modular mesh in ten poses. Do not infer
// approvals for other combinations, morphs or animations.
export const fitClearanceReceipts=Object.freeze({
 'bergs04|bergs04|bergs04|compact':0.12,
 'bergs04|bergs04|bergs04|long':0.12,
 'bergs04|bergs04|bergs06|compact':0.12,
 'bergs04|bergs04|bergs06|long':0.12,
 'bergs04|bergs06|bergs04|compact':0.12,
 'bergs04|bergs06|bergs04|long':0.12,
 'bergs04|bergs06|bergs06|compact':0.12,
 'bergs04|bergs06|bergs06|long':0.12,
 'bergs06|bergs04|bergs04|compact':0.12,
 'bergs06|bergs04|bergs04|long':0.12,
 'bergs06|bergs04|bergs06|compact':0.12,
 'bergs06|bergs04|bergs06|long':0.12,
 'bergs06|bergs06|bergs04|compact':0.12,
 'bergs06|bergs06|bergs04|long':0.12,
 'bergs06|bergs06|bergs06|compact':0.12,
 'bergs06|bergs06|bergs06|long':0.12,
 'bill01|bill01|bill02|long':0.12,
 'bill01|bill02|bill02|long':0.12,
 'bill02|bill02|bill01|long':0.12,
 'bill02|bill02|bill02|long':0.12,
});
