// Small regional fittings over the existing authored outfits; not new outfits
// or changes to collision, height, identity or skeleton. Numbers are scale
// deltas for shoulders, torso depth, waist, hips and thigh respectively.
const groups=[
 ['compact',[-.036,.014,-.010,.027,.027],'nova miko theo rio'],
 ['long-trunk',[-.018,-.013,-.035,-.019,-.012],'lyra leon noor ilan'],
 ['sturdy',[.057,.038,.030,.045,.035],'axel amir malik'],
 ['tapered',[.048,.024,-.050,-.027,.014],'orion diego enzo'],
 ['angular',[.037,.010,-.038,-.015,-.024],'vega lou nils'],
 ['rounded',[.019,.045,.038,.057,.043],'alba oscar'],
 ['dancer',[.004,.009,-.039,.039,.015],'romy lila cora'],
 ['straight',[-.005,.002,-.010,.005,-.016],'sora ada hana'],
 ['runner',[.027,.019,-.030,.003,.038],'tess pavel kian'],
 ['relaxed',[.025,.030,.032,.027,.022],'tao hugo sol'],
 ['light',[-.041,-.026,-.042,-.032,-.031],'aisha iris lucas remy'],
 ['flared',[-.026,.013,-.038,.050,.040],'ines maya anouk'],
 ['tall-athletic',[.051,.023,-.021,.034,.044],'emma freya finn'],
 ['wide-hip',[.010,.021,-.006,.060,.052],'uma yuna jade'],
 ['soft-shoulder',[-.045,.030,.019,.029,.009],'zara selene kael elio nami sacha']
];
// Individual tailoring atop the existing groups. Only the named outfit
// envelope changes; the locomotion and sleeve fitting limits stay intact.
const individual=Object.freeze({
 diego:[.056,.017,-.065,-.038,.003],
 enzo:[.021,.034,-.069,.014,-.008],
 finn:[.071,.028,-.023,.018,.053],
 sol:[.010,.023,.046,.047,.035],
});
const catalog=new Map(groups.flatMap(([id,measure,roster])=>roster.split(' ').map(name=>[name,Object.freeze({id,measure:Object.freeze(individual[name]??measure)})])));
export const residentSilhouette=id=>catalog.get(id)||null;
const kept=new WeakMap();
function bump(y,m,r){
 const t=(y-m)/r;
 if(Math.abs(t)>=1)return [0,0];
 const v=1-t*t;
 return [v*v,-4*t*v/r];
}
export function shapeResidentOutfit(rig,id){
 const design=residentSilhouette(id);
 if(!design)return rig;
 let cache=kept.get(rig);
 if(!cache){cache=new Map();kept.set(rig,cache);}
 if(cache.has(id))return cache.get(id);
 const [shoulder,depth,waist,hip,thigh]=design.measure,points=rig.points.slice();
 for(let i=0;i<points.length;i+=10){
  const [x,y,z]=points.subarray(i,i+3);
  // Do not move face, collar top, exposed limbs, cuffs or footwear.
  if(y<=.62||y>=1.468||Math.abs(x)>=.275)continue;
  const [s,ds]=bump(y,1.362,.106),[c,dc]=bump(y,1.295,.17),[w,dw]=bump(y,1.117,.177),[h,dh]=bump(y,.967,.18),[t,dt]=bump(y,.779,.156);
  const xw=shoulder*s+waist*w+hip*h+thigh*t,zw=depth*c+.55*waist*w+.42*hip*h+.60*thigh*t;
  const xdy=shoulder*ds+waist*dw+hip*dh+thigh*dt,zdy=depth*dc+.55*waist*dw+.42*hip*dh+.60*thigh*dt;
  const u=Math.min(1,Math.max(0,(Math.abs(x)-.177)/.098)),f=1-u*u*(3-2*u),df=-6*u*(1-u)*Math.sign(x)/.098;
  const sx=1+f*xw,sz=1+f*zw;
  let nx=points[i+3],ny=points[i+4],nz=points[i+5];
  nz/=sz;nx=(nx-nz*z*zw*df)/(sx+x*xw*df);
  ny-=nx*x*f*xdy+nz*z*f*zdy;
  const length=Math.hypot(nx,ny,nz)||1;
  points[i]=x*sx;points[i+2]=z*sz;
  points.set([nx/length,ny/length,nz/length],i+3);
 }
 const result={...rig,points,surfaceBase:rig};
 cache.set(id,result);return result;
}
