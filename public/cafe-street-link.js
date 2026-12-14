// The café and avenue share one doorway; these helpers are independent of the renderer.
export const CAFE_SILL=6.845;
export function cafeStreetLink(door,width){
 const {yaw}=door,nx=-Math.sin(yaw),nz=Math.cos(yaw),tx=nz,tz=-nx,s=width/12;
 return {door,s,nx,nz,tx,tz,
  toStreet:(x,z)=>({x:door.x+s*(tx*x+nx*(z-CAFE_SILL)),z:door.z+s*(tz*x+nz*(z-CAFE_SILL))}),
  toRoom:(x,z)=>{const dx=x-door.x,dz=z-door.z;return {x:(tx*dx+tz*dz)/s,z:CAFE_SILL+(nx*dx+nz*dz)/s};}
 };
}
// Ten float vertex format; clip crossing triangles, rather than leaving holes in the avenue pavement.
export function clipCafeMesh(mesh,distance){
 const out=[];
 for(let i=0;i<mesh.length;i+=30){
  const tri=[i,i+10,i+20],dist=tri.map(j=>distance(mesh[j],mesh[j+2]));
  if(dist.every(d=>d<0))continue;
  if(dist.every(d=>d>=0)){for(let j=i;j<i+30;j++)out.push(mesh[j]);continue;}
  const poly=[];
  for(let j=0;j<3;j++){
   const k=(j+1)%3,a=tri[j],b=tri[k],da=dist[j],db=dist[k];
   if(da>=0)poly.push(Array.from(mesh.slice(a,a+10)));
   if((da>=0)!==(db>=0)){const t=da/(da-db);poly.push(Array.from({length:10},(_,l)=>l<6?mesh[a+l]+(mesh[b+l]-mesh[a+l])*t:mesh[a+l]));}
  }
  for(let j=1;j<poly.length-1;j++)out.push(...poly[0],...poly[j],...poly[j+1]);
 }
 return out;
}
export function cafeViewOfStreet(mesh,link){
 const {door,nx,nz,tx,tz}=link;
 const depth=(x,z)=>(x-door.x)*nx+(z-door.z)*nz;
 const across=(x,z)=>(x-door.x)*tx+(z-door.z)*tz;
 let view=clipCafeMesh(mesh,(x,z)=>depth(x,z)-.12);
 view=clipCafeMesh(view,(x,z)=>43-depth(x,z));
 view=clipCafeMesh(view,(x,z)=>32-across(x,z));
 view=clipCafeMesh(view,(x,z)=>32+across(x,z));
 for(let i=0;i<view.length;i+=10){
  const p=link.toRoom(view[i],view[i+2]),x=view[i+3],z=view[i+5];
  view[i]=p.x;view[i+2]=p.z;view[i+3]=x*tx+z*tz;view[i+5]=x*nx+z*nz;
 }
 return view;
}

// Procedural city façades can contain multiple overlapping meshes. Carve the
// entire ground-floor café volume, not just the building's base shell.
// Keep original vertex slots so separately tracked façade ranges stay valid.
export function carveCafeStreetVolume(mesh,link){
 const {door,nx,nz,tx,tz,s}=link;
 return carveStreetInteriorVolume(mesh,link,{halfWidth:s*5.96,near:.10,far:s*14.03,bottom:.115,top:3.64});
}
export function carveStreetInteriorVolume(mesh,{door,nx,nz,tx,tz},{halfWidth,near,far,bottom,top}){
 const across=(x,z)=>(x-door.x)*tx+(z-door.z)*tz;
 const inward=(x,z)=>-((x-door.x)*nx+(z-door.z)*nz);
 const bounds=[
  (x,y,z)=>across(x,z)+halfWidth,(x,y,z)=>halfWidth-across(x,z),
  (x,y,z)=>inward(x,z)-near,(x,y,z)=>far-inward(x,z),
  (x,y,z)=>y-bottom,(x,y,z)=>top-y,
 ];
 const end=mesh.length;
 let count=0;
 const split=(poly,plane)=>{
  const inside=[],outside=[];
  let a=poly.at(-1),da=plane(a[0],a[1],a[2]);
  for(const b of poly){
   const db=plane(b[0],b[1],b[2]);
   if((da>=0)!==(db>=0)){
    const t=da/(da-db),p=a.map((v,k)=>k<6?v+(b[k]-v)*t:v);
    inside.push(p);outside.push(p);
   }
   (db>=0?inside:outside).push(b);
   a=b;da=db;
  }
  return [inside,outside];
 };
 for(let i=0;i<end;i+=30){
  const ids=[i,i+10,i+20];
  if(bounds.some(fn=>ids.every(j=>fn(mesh[j],mesh[j+1],mesh[j+2])<0)))continue;
  let inner=ids.map(j=>mesh.slice(j,j+10)),keep=[];
  for(const plane of bounds){
   const [inside,outside]=split(inner,plane);
   if(outside.length>=3)for(let j=1;j+1<outside.length;j++)keep.push(...outside[0],...outside[j],...outside[j+1]);
   inner=inside;if(inner.length<3)break;
  }
  if(inner.length<3)continue;
  count++;
  if(keep.length){
   for(let j=0;j<30;j++)mesh[i+j]=keep[j];
   for(let j=30;j<keep.length;j++)mesh.push(keep[j]);
  }else mesh.fill(0,i,i+30);
 }
 return count;
}

/** A presentation-only transition. Only the existing doorway action changes scenes. */
export function createCafeThresholdFade(){
 const durations={out:135,black:50,in:180};
 let phase='idle',startedAt=0,cross=null;
 function cancel(){phase='idle';cross=null;}
 function begin(now,action,reduced=false){
  if(phase!=='idle'||!Number.isFinite(now)||typeof action!=='function')return false;
  if(reduced)return action()!==false;
  phase='out';startedAt=now;cross=action;return true;
 }
 function step(now){
  if(phase==='idle'||!Number.isFinite(now))return 0;
  const elapsed=Math.max(0,now-startedAt);
  if(phase==='out'){
   if(elapsed<durations.out)return (elapsed/durations.out)**1.25;
   // Hold the blackout for a painted frame BEFORE changing either scene.
   phase='black';startedAt=now;return 1;
  }
  if(phase==='black'){
   const atDoor=cross;
   if(atDoor){cross=null;atDoor();return 1;}
   if(elapsed<durations.black)return 1;
   phase='in';startedAt=now;return 1;
  }
  if(elapsed>=durations.in){cancel();return 0;}
  return (1-elapsed/durations.in)**1.25;
 }
 return {begin,step,cancel,get busy(){return phase!=='idle';},get phase(){return phase;}};
}
