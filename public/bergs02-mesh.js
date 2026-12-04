// Bergs02 for Kaël. The walking and activity pose comes from Aurora, not
// from the Fab demo. No FBX loader, new timers, or edits to the simulation.
import {bergs02Data} from './bergs02-data.js';
import {shapeResidentOutfit} from './resident-silhouettes.js';
import {residentBrowPigment} from './resident-brow-finish.js';
import {sculptNamedFringe,residentGroomPigment,roundOrionGoatee,lowerMaskPanel} from './resident-groom-finish.js';
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const shift=(v,x,y,z)=>[v[0]+x,v[1]+y,v[2]+z];
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const unit=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function basis(v){
 const y=unit(v),x=unit(cross(y,Math.abs(y[2])<.91?[0,0,1]:[0,1,0]));
 return [x,y,cross(x,y)];
}
let geometry;
export function decodeBergs(buffer,id,nativeHeadStart=null,preserveAuthored=false){
 const d=new DataView(buffer),bones=14;
 if(d.byteLength<8+bones*12||d.getUint32(0)!==0x4e484252)throw Error('Invalid Bergs02 asset');
 const count=d.getUint16(4,true),ic=d.getUint16(6,true),start=8+bones*12,end=start+count*15;
 if(count<3||count>24000||!ic||ic%3||ic>30000||d.byteLength!==end+ic*2)throw Error('Invalid Bergs02 geometry');
 const rest=[],points=new Float32Array(count*10),weights=new Uint8Array(count*3);
 for(let i=0;i<bones;i++){
  const off=8+i*12;
  const a=[0,2,4].map(j=>d.getInt16(off+j,true)/8192),b=[6,8,10].map(j=>d.getInt16(off+j,true)/8192);
  const v=sub(b,a),length=Math.hypot(...v);
  if(length<.035)throw Error('Invalid Bergs02 joint');
  rest.push({origin:a,basis:basis(v),length});
 }
 for(let i=0;i<count;i++){
  const p=start+i*15,k=i*10;
  for(let j=0;j<3;j++){
   points[k+j]=d.getInt16(p+j*2,true)/8192;
   points[k+3+j]=d.getInt8(p+6+j)/127;
   points[k+6+j]=d.getUint8(p+9+j)/255;
   weights[i*3+j]=d.getUint8(p+12+j);
  }
  if(weights[i*3]>=bones||weights[i*3+1]>=bones)throw Error('Invalid Bergs02 weights');
  points[k+9]=6;
 }
 const indices=new Uint16Array(ic);
 for(let i=0;i<ic;i++){
  indices[i]=d.getUint16(end+i*2,true);
  if(indices[i]>=count)throw Error('Invalid Bergs02 index');
 }
 if(nativeHeadStart!==null&&(!Number.isSafeInteger(nativeHeadStart)||nativeHeadStart<200||nativeHeadStart>=ic/3))
  throw Error('Invalid Blender face offset');
 if(nativeHeadStart===null&&!preserveAuthored)polishHead(points);
 if(id){
  if(nativeHeadStart===null&&!['rio','malik','leon','pavel','nils'].includes(id))fitResidentFace(points,weights,id);
  fitReviewSix(points,weights,id);
  if(nativeHeadStart===null){cleanRioStrayPigment(points,weights,id);refineRioCoiffure(points,weights,id);}
  if(nativeHeadStart===null)refineSculptedMoustache(points,weights,indices,id);
  if(nativeHeadStart===null)fitFourPortraits(points,weights,id);
  if(nativeHeadStart===null){fitZaraYuna(points,weights,indices,id);sculptNamedFringe(points,weights,indices,id);}
  roundOrionGoatee(points,weights,indices,id);
  fitResidentShoes(points,weights,id);
 }
 return {rest,points,weights,indices,count,nativeHeadStart};
}
// Keep the original plum brows and slate hair; adjust only their meshes.
function fitZaraYuna(points,weights,indices,id){
 if(id==='zara'){
  // Both complete, authored brow strips, including their anchors at the
  // temples. Include every duplicate corner to avoid splitting a strip.
  if(indices.length<2998*3)return;
  const brow=new Set(indices.subarray(2974*3,2998*3));
  for(const v of brow){
   const j=v*10,[x,y,z,,,,r,g,b]=points.subarray(j,j+9);
   if(weights[v*3]!==1||y<1.69||y>1.76||z<.04||r<.09||r>.12||g>.064||b>.08)return;
  }
  for(const v of brow){
   const j=v*10,[x,y,z]=points.subarray(j,j+3);
   const a=Math.abs(x),anchor=smooth(.080,.145,a);
   const center=1.706+.049*(1-smooth(.060,.129,z));
   const gentle=1.720+.013*band(a,.016,.058,.085,.145);
   points[j+1]=gentle+.65*(y-center)*(1-anchor)+(y-gentle)*anchor;
   points[j+2]=z-.002*smooth(.091,.125,z)*(1-anchor);
  }
 }
 if(id!=='yuna')return;
 function sweep(x,y,z){
  const front=smooth(.052,.105,z),ends=1-smooth(1.692,1.765,y);
  const cheek=band(Math.abs(x),.019,.047,.080,.132);
  const open=front*ends*cheek,taper=smooth(.015,.045,Math.abs(x));
  return [x+Math.sign(x)*.027*open*taper,y+.046*open,z-.017*open];
 }
 for(let v=0;v<weights.length/3;v++){
  if(weights[v*3]!==1)continue;
  const j=v*10,[x,y,z,nx,ny,nz,r,g,b]=points.subarray(j,j+9);
  if(y<1.612||y>1.78||r>.23||b<r*1.1||g<r*1.06)continue;
  const dest=sweep(x,y,z);
  if(dest[0]===x&&dest[1]===y&&dest[2]===z)continue;
  const h=.0006,u=sub(sweep(x+h,y,z),dest),dy=sub(sweep(x,y+h,z),dest),w=sub(sweep(x,y,z+h),dest);
  const m=[cross(dy,w),cross(w,u),cross(u,dy)];
  points.set(dest,j);points.set(unit(m[0].map((a,k)=>a*nx+m[1][k]*ny+m[2][k]*nz)),j+3);
 }
}
// FBX corner exports can carry different normals and near-identical skin
// swatches at the same point. Smooth only exposed facial skin, not hair,
// brows, lips, clothes, or silhouette.
function polishHead(points){
 const groups=new Map(),core=[];
 const skin=j=>{
  const r=points[j+6],g=points[j+7],b=points[j+8];
  return r>.20&&r>g*1.13&&g>b*1.05&&g>r*.50&&b>r*.30;
 };
 for(let i=0;i<points.length;i+=10){
  const [x,y,z]=points.subarray(i,i+3);
  if(y<1.531||y>1.809||z<.046||Math.abs(x)>.116||!skin(i))continue;
  core.push(i);
  const key=x+','+y+','+z;
  let group=groups.get(key);if(!group){group=[];groups.set(key,group);}group.push(i);
 }
 if(core.length<24)return;
 const reference=[6,7,8].map(axis=>{
  const swatches=core.filter(i=>points[i+1]>1.614&&points[i+1]<1.744).map(i=>points[i+axis]).sort((a,b)=>a-b);
  return swatches[Math.min(swatches.length-1,Math.floor(swatches.length*.67))];
 });
 if(!reference.every(Number.isFinite))return;
 for(const group of groups.values()){
  const key=group[0],x=points[key],y=points[key+1],z=points[key+2];
  const total=group.reduce((a,i)=>a.map((v,k)=>v+points[i+3+k]),[0,0,0]);
  const avg=unit(total),tone=.61*clamp((z-.046)/.045,0,1)*clamp((.115-Math.abs(x))/.027,0,1);
  for(const i of group){
   for(let j=0;j<3;j++)points[i+6+j]+=(reference[j]-points[i+6+j])*tone;
   if(group.length>1&&y>1.565){
    const n=unit(avg.map((v,k)=>v*.62+points[i+3+k]*.38));
    points.set(n,i+3);
   }
  }
 }
}
export function decodeBergs64(encoded,id,nativeHeadStart=null){
 const bytes=atob(encoded);
 const buffer=new Uint8Array(bytes.length);
 for(let i=0;i<buffer.length;i++)buffer[i]=bytes.charCodeAt(i);
 return decodeBergs(buffer.buffer,id,nativeHeadStart);
}
function rig(){return geometry??=decodeBergs64(bergs02Data,'kael');}
function frame(rest,a,b,ratio,yaw=0){
 const vector=sub(b,a),from=rest.basis,to=basis(vector),
  k=ratio?clamp(Math.hypot(...vector)/rest.length,.57,1.48):1;
 const sin=Math.sin(yaw),cos=Math.cos(yaw);
 function matrix(g,turn){
  const r=to[0].map((_,j)=>from[0].map((_,i)=>to[0][j]*from[0][i]+to[1][j]*from[1][i]*g+to[2][j]*from[2][i]));
  if(turn&&yaw){
   const row0=r[0].slice(),row2=r[2].slice();
   for(let i=0;i<3;i++){r[0][i]=cos*row0[i]+sin*row2[i];r[2][i]=cos*row2[i]-sin*row0[i];}
  }
  return r;
 }
 const rot=matrix(k,true),normal=matrix(1/k,true),mat=new Float32Array(21);
 for(let i=0;i<3;i++){
  mat.set(rot[i],i*4);mat[i*4+3]=a[i]-dot(rot[i],rest.origin);mat.set(normal[i],12+i*3);
 }
 return mat;
}
// Store a face material and two garment-local channels in one exact Float32.
 // Position/normal/color strides remain unchanged in both renderers.
 const garmentSurfaces=new WeakMap();
 const fabricFor=Object.freeze({
  lila:24,selene:24,noor:24,aisha:24,zara:24,elio:24,alba:24,uma:24,
  orion:26,axel:26,miko:26,nami:26,tess:26,hugo:26,freya:26,romy:26,vega:26,ilan:26,kael:26,
  malik:25,hana:25
 });
 // MilitaryA04: the visor shares the head rig, but these authored
 // triangles are equipment, not the face. Three seam faces stop the old
 // skin tint from bleeding around the edge. Preserve position and normal.
 const hanaVisorSeams=new Set([2924,2938,3020]);
 function hanaVisorFace(points,a,b,c,face){
  const verts=[a,b,c],top=Math.max(...verts.map(i=>points[i+1])),bottom=Math.min(...verts.map(i=>points[i+1]));
  return bottom>1.65&&top<1.724&&verts.every(i=>Math.abs(points[i])<.11)&&
   ((Math.max(...verts.map(i=>points[i+2]))>.150&&verts.every(i=>points[i+2]>.055))||hanaVisorSeams.has(face));
 }
 const mouthDetails=Object.freeze({
  aisha:[1.595,30],uma:[1.627,27],yuna:[1.627,28],anouk:[1.609,28],lila:[1.605,27],romy:[1.598,29],
  zara:[1.595,30],iris:[1.612,28],nova:[1.595,29],orion:[1.596,27],
  ines:[1.605,28],noor:[1.605,27],maya:[1.603,30],sol:[1.610,29],alba:[1.603,28],
  ada:[1.608,27],lyra:[1.607,27],miko:[1.600,29],nami:[1.607,30],freya:[1.606,27],tess:[1.604,29],cora:[1.605,28],
 });
// Hand-aligned to the front surface of these individual game meshes.
 // [centre Y, half-width, lip height scale, minimum front depth, material].
 // This maps only the lip pigment, not beard, hair, skin, or geometry.
 const fittedLip=Object.freeze({
  axel:[1.602,.031,1.21,.106,27],
  kian:[1.599,.026,1.33,.109,28],
  lucas:[1.602,.025,1.38,.105,27],
  remy:[1.595,.029,1.24,.107,29],
  romy:[1.596,.022,1.34,.092,29],
  tao:[1.604,.030,1.25,.110,28],
  diego:[1.594,.028,1.28,.099,27],
  enzo:[1.590,.026,1.27,.115,29],
  finn:[1.591,.031,1.31,.105,28],
  sol:[1.597,.028,1.24,.104,29],
  rio:[1.596,.024,1.28,.091,28],
  pavel:[1.592,.024,1.26,.103,27],
  theo:[1.603,.026,1.26,.106,29],
 });
 // Face indices measured on the original runtime assets, limited
 // to the modeled upper layer and its edge walls, including mirrored mates.
 const originalMoustacheFaces=Object.freeze({
  diego:[2349,2374,2381,2382],
  enzo:[5756,5757,5762,5763,5764,5765],
  finn:[3873,3874,3907,3914],
  sol:[3162,3163,3164,3166],
  rio:[1993,1996,2002,2003,2059,2062,2068,2069],
  pavel:[1208,1210,1211,1213,1214,1217,1219,1221,1222,1223],
 });
 const mirrorFaceKey=(p,indices,face)=>[0,1,2].map(k=>{
  const start=indices[face*3+k]*10;
  return [Math.round(Math.abs(p[start])*8192),Math.round(p[start+1]*8192),Math.round(p[start+2]*8192)].join(',');
 }).sort().join(';');
 function originalMoustache(rig,id){
  const seed=Object.hasOwn(originalMoustacheFaces,id)?originalMoustacheFaces[id]:null;
  if(!seed||rig.nativeHeadStart!==null)return null;
  const {points,weights,indices}=rig;
  const matched=new Set(seed.map(i=>mirrorFaceKey(points,indices,i))),triangles=new Set();
  for(let i=0;i<indices.length;i+=3){
   if(![0,1,2].every(k=>weights[indices[i+k]*3]===1))continue;
   const j=indices[i]*10;
   if(points[j+1]<1.58||points[j+1]>1.64||Math.abs(points[j])>.079||points[j+2]<.074)continue;
   if(matched.has(mirrorFaceKey(points,indices,i/3)))triangles.add(i/3);
  }
  return triangles;
 }
 // Only the two surfaces still awaiting approval. Deform every copy
 // of a shared point identically, leaving the original mouth layer alone.
 function refineSculptedMoustache(points,weights,indices,id){
  if(id!=='diego'&&id!=='enzo')return;
  const key=(p,j)=>[p[j],p[j+1],p[j+2]].map(x=>Math.round(x*8192)).join(',');
  const wanted=new Set();
  for(const t of originalMoustacheFaces[id])for(let k=0;k<3;k++){
   const j=indices[3*t+k]*10,[x,y,z]=points.subarray(j,j+3);
   if(id==='enzo'&&z<.135)continue;
   if(id==='diego'&&(y<1.58||z<.086))continue;
   wanted.add(key(points,j));
   wanted.add(key([-x,y,z],0));
  }
  function bend(x,y,z){
   const a=Math.abs(x);
   if(id==='enzo'){
    const edge=smooth(.008,.034,a),below=1-smooth(1.597,1.622,y);
    return [x*(1-.055*edge),y+.008*below*(1-.70*edge)-.009*edge*(1-below),z-.023*below-.011*edge*(1-below)];
   }
   const corner=smooth(.019,.070,a);
   return [x*(1-.105*corner),y-.003*(1-corner)+.008*corner,z-.005*(1-corner)-.007*corner];
  }
  for(let j=0;j<points.length;j+=10){
   if(weights[j/10*3]!==1)continue;
   const [x,y,z,nx,ny,nz,r,g,b]=points.subarray(j,j+9);
   if(wanted.has(key(points,j))){
    const v=bend(x,y,z),h=.0006;
    const a=sub(bend(x+h,y,z),v),b=sub(bend(x,y+h,z),v),c=sub(bend(x,y,z+h),v);
    const m=[cross(b,c),cross(c,a),cross(a,b)];
    points.set(v,j);points.set(unit(m[0].map((q,k)=>q*nx+m[1][k]*ny+m[2][k]*nz)),j+3);
   }
   if(id==='diego'&&y>1.515&&y<1.577&&z>.038&&Math.abs(x)<.072&&g>r*1.05&&b>r*1.10){
    const mask=band(y,1.514,1.529,1.568,1.578)*smooth(.038,.052,z)*(1-smooth(.058,.074,Math.abs(x)));
    points.set(mix([r,g,b],[.178,.100,.066],.95*mask),j+6);
   }
  }
 }
 // These source ranges contain the chin and jaw shell as well as the
 // sculpted moustache. Exclude the underlying lip shelf and neck lining.
 const beardPanels=Object.freeze({
  diego:[[2331,2442],[2631,2654]],
  enzo:[[5750,5797],[5803,5803],[5822,5822],[5842,5845]],
  rio:[[1977,2109]],
  theo:[[1290,1411],[1604,1605],[1612,1613]],
  pavel:[[1206,1223],[2208,2227]],
 });
 const beardScheme=Object.freeze({
  diego:[[.165,.077,.044],[.334,.163,.093]],
  enzo:[[.045,.092,.208],[.122,.221,.382]],
  rio:[[.086,.081,.164],[.158,.163,.311]],
  theo:[[.407,.346,.229],[.602,.530,.360]],
  pavel:[[.245,.140,.071],[.452,.291,.147]],
 });
 function fullBeardPigment(rig,id,raised){
  const ranges=Object.hasOwn(beardPanels,id)?beardPanels[id]:null;
  if(!ranges||rig.nativeHeadStart!==null)return null;
  const {points,indices,weights}=rig,paint=new Map();
  const [root,fiber]=beardScheme[id],mouthY=fittedLip[id][0];
  const lipShelf=face=>id==='diego'?[2339,2340,2360,2389,2390].includes(face):id==='rio'?[1994,2060,2007,2073].includes(face):id==='pavel'?[1206,1207,1215,1216,2211].includes(face):id==='enzo'&&[5752,5753,5764,5765].includes(face);
  for(const [a,b] of ranges)for(let face=a;face<=b;face++){
   const top=raised?.has(face);
   const vertices=[indices[3*face],indices[3*face+1],indices[3*face+2]];
   if(!vertices.every(i=>weights[i*3]===1))continue;
   const coords=vertices.map(i=>points.subarray(i*10,i*10+3));
   const y=coords.reduce((sum,p)=>sum+p[1],0)/3,z=coords.reduce((sum,p)=>sum+p[2],0)/3;
   if(!top&&(lipShelf(face)||y<1.507||y>1.621||z<.045||!coords.every(([x,y])=>Math.abs(x)<.106&&y<1.645)))continue;
   for(let k=0;k<3;k++){
    const [x,y,z]=coords[k],a=Math.abs(x);
    const front=smooth(.032,.082,z);
    const lipGuard=1-band(y,mouthY-.008,mouthY-.003,mouthY+.006,mouthY+.013)*(1-smooth(.020,.032,a));
    const contour=id==='diego'?1-.46*smooth(.044,.071,a)*smooth(1.569,1.608,y):
     id==='rio'?1-smooth(.059,.093,a)*smooth(1.584,1.623,y):1;
    const fade=(top?.92*(1-.30*smooth(.044,.078,a)):(.77+.22*front)*lipGuard
      *smooth(1.501,1.528,y)*(1-smooth(.069,.099,a)*smooth(1.577,1.616,y)))*contour;
    if(fade<.02)continue;
    const n=points[vertices[k]*10+4],strand=.5+.5*Math.sin(x*520+y*170+z*243);
    const relief=id==='diego'?-.09*(1-smooth(1.536,1.583,y))+.08*Number(top):0;
    const color=mix(root,fiber,.18+.31*strand+.10*Math.max(0,n)+.18*smooth(.055,.128,z)+relief);
    paint.set(3*face+k,[color,fade]);
   }
  }
  return paint;
 }
 const fittedLipWidth=[.034,.042,.039,.048];
 function fittedLipCoordinates(p,i,fit){
  const [y,width,scale]=fit,m=fit[4],mx=p[i]/width;
  // Cancel the stock shape's centre offset, not its individual curvature.
  return [mx*fittedLipWidth[m-27],(p[i+1]-y)*scale+.002+(m-27)*.0004];
 }
 function fittedLipTriangle(p,weights,ids,fit,normalZ){
  if(normalZ<=.39||!ids.every(i=>weights[(i/10)*3]===1)||Math.max(...ids.map(i=>p[i+2]))<fit[3])return false;
  const uv=ids.map(i=>fittedLipCoordinates(p,i,fit));
  const overlaps=(axis,lo,hi)=>Math.max(...uv.map(row=>row[axis]))>=lo&&Math.min(...uv.map(row=>row[axis]))<=hi;
  const width=fittedLipWidth[fit[4]-27];
  return overlaps(0,-width*1.14,width*1.14)&&overlaps(1,-.008,.020)
   &&Math.min(...ids.map(i=>p[i+1]))<fit[0]+.013;
 }
// Art direction, not a gender detector. Each row is a reviewed named
// resident. Jaw, brow and lip values are independent of their complexion.
const faceDesigns=Object.freeze({
 nova:[-.05,.002,.41],iris:[.03,.004,.43],sora:[-.02,.006,.33],lyra:[-.04,.006,.39],
 ada:[-.045,.005,.34],miko:[.025,.004,.43],vega:[.025,.003,.31],nami:[-.035,.004,.37],
 zara:[-.020,.010,.52],yuna:[-.015,.004,.42],lila:[-.06,.002,.45],noor:[-.02,.004,.38],
 ines:[-.068,.006,.47],maya:[-.059,.008,.43],selene:[-.014,.005,.48],tess:[-.039,.004,.40],
 anouk:[.025,.003,.41],hana:[-.021,.002,.37],jade:[.015,.003,.40],aisha:[.015,.001,.42],
 romy:[.013,.002,.48],lou:[-.05,.004,.38],emma:[-.03,.005,.40],alba:[-.070,.009,.49],
 freya:[-.05,.004,.36],cora:[-.065,.006,.44],uma:[-.01,.001,.34],
});
const collarFit=new Set(['ines','maya','alba','cora','tess','lou','nami','rio','elio']);
const smiles=Object.freeze({ines:.013,lila:.003,romy:.009,tao:.009});
const hairTone=Object.freeze({
 lou:[.08,.285,.405],malik:[.075,.082,.105],nils:[.29,.325,.389],
 tess:[.61,.52,.34],freya:[.76,.74,.70],
});
// [lip line, chin taper inner/outer, cheek strength, root, fiber].
const matchedBeards=Object.freeze({
 diego:[1.600,.018,.041,0,[.190,.091,.053],[.311,.168,.103]],
 enzo:[1.607,.020,.039,0,[.053,.095,.188],[.117,.192,.365]],
 finn:[1.601,.050,.082,.68,[.365,.243,.117],[.512,.376,.190]],
 sol:[1.605,.053,.085,.74,[.416,.147,.053],[.665,.285,.110]],
});
const facialHair=Object.freeze({
 orion:Object.freeze({tone:[.42,.52,.65],highlight:[.64,.72,.83],shape:'chin'}),
 axel:Object.freeze({tone:[.077,.094,.112],highlight:[.177,.213,.246],shape:'short'}),
 kael:Object.freeze({tone:[.35,.16,.095],highlight:[.50,.25,.15],shape:'short'}),
 leon:Object.freeze({tone:[.58,.65,.70],highlight:[.75,.81,.84],shape:'full'}),
 finn:Object.freeze({tone:[.461,.303,.145],highlight:[.61,.44,.239],shape:'short'}),
 lucas:Object.freeze({tone:[.174,.092,.054],highlight:[.313,.180,.112],shape:'short'}),
 diego:Object.freeze({tone:[.244,.132,.083],highlight:[.353,.202,.133],shape:'chin'}),
 enzo:Object.freeze({tone:[.070,.125,.256],highlight:[.145,.231,.410],shape:'chin'}),
 kian:Object.freeze({tone:[.122,.073,.044],highlight:[.208,.134,.084],shape:'short'}),
 pavel:Object.freeze({tone:[.34,.22,.126],highlight:[.46,.32,.19],shape:'short'}),
 remy:Object.freeze({tone:[.107,.077,.063],highlight:[.202,.151,.127],shape:'chin'}),
 sol:Object.freeze({tone:[.57,.205,.081],highlight:[.71,.30,.129],shape:'short'}),
 theo:Object.freeze({tone:[.525,.451,.316],highlight:[.67,.60,.43],shape:'chin'}),
});
export const residentFaceDesign=id=>typeof id!=='string'?null:
 id==='rio'?{renderedFace:'fitted',facialHair:'short'}:Object.hasOwn(faceDesigns,id)||collarFit.has(id)?{renderedFace:'clean',facialHair:null}:Object.hasOwn(facialHair,id)?{renderedFace:'fitted',facialHair:facialHair[id].shape}:null;
const smooth=(a,b,v)=>{const q=clamp((v-a)/(b-a),0,1);return q*q*(3-2*q);};
const band=(y,a,b,c,d)=>smooth(a,b,y)*(1-smooth(c,d,y));
const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);

function fitResidentFace(points,weights,id){
 const shape=Object.hasOwn(faceDesigns,id)?faceDesigns[id]:null,beard=Object.hasOwn(facialHair,id)?facialHair[id]:null;
 const smile=Object.hasOwn(smiles,id)?smiles[id]:0,cover=Object.hasOwn(hairTone,id)?hairTone[id]:null;
 if(!shape&&!beard&&!smile&&!cover&&!collarFit.has(id))return;
 const isHero=id==='orion',closeCollar=collarFit.has(id),groups=new Map(),basis=[];
 const mouth=mouthDetails[id]?.[0]??1.605;
 // Get the character's real complexion in the source mesh, rather than
 // darkening or lightening a face according to a universal swatch.
 for(let j=0;j<points.length;j+=10){
  const [x,y,z]=points.subarray(j,j+3),[r,g,b]=points.subarray(j+6,j+9);
  if(weights[(j/10)*3]!==1||Math.abs(x)>.060||y<mouth+.022||y>mouth+.16||z<.047)continue;
  if(r>.13&&r>g*1.18&&g>b*1.08&&g>r*.51&&g<r*.84&&b>r*.34&&b<r*.69)basis.push([r,g,b]);
 }
 const sample=basis.sort((a,b)=>a[0]-b[0])[Math.floor(basis.length*.60)];
 if(!sample)return;
 const isSkin=([r,g,b])=>r>sample[0]*.61&&r<sample[0]*1.90&&r>g*1.15&&g>b*1.06&&g>r*.49&&g<r*.83&&b>r*.32&&b<r*.70&&
  Math.abs(g/r-sample[1]/sample[0])<.135&&Math.abs(b/r-sample[2]/sample[0])<.116;
 function sculpt(x,y,z,skin,hairCurve){
  const a=Math.abs(x),f=smooth(.02,.094,z), lower=band(y,mouth-.102,mouth-.054,mouth+.02,mouth+.102);
  if(isHero){
   const side=smooth(.020,.062,a), eye=band(y,1.656,1.681,1.716,1.746);
   const chin=band(y,1.499,1.531,1.57,1.613), cheek=band(y,1.567,1.631,1.693,1.754);
   const brow=band(y,1.691,1.724,1.744,1.774);
   if(!skin&&y>1.752){
    const top=smooth(1.751,1.824,y),sweep=smooth(-.066,.080,x);
    return [x*(1-.11*top)-.038*top,y+(.019+.018*sweep)*top,z-.031*top+.012*sweep*top];
   }
   return [x*(1+.105*chin*f+.09*cheek+.034*eye),y+.009*chin*f+.008*eye*(1-side)*f+.012*brow*(1-side)*f-.006*cheek*side,
    z+.012*chin*f+.013*cheek*side*f-.010*eye*side*f
      -.013*band(y,1.629,1.646,1.658,1.674)*(1-smooth(.012,.044,a))*f];
  }
  if(hairCurve&&id==='ines'){
   const flow=band(y,1.465,1.52,1.605,1.728);
   return [x+.015*Math.sign(x)*flow,y-.125*flow,z-.016*flow];
  }
  if(hairCurve&&id==='yuna'){
   const crown=smooth(1.68,1.83,y),scale=1+.075*crown;
   return [x*scale,y+.012*crown,z*scale];
  }
  if(closeCollar&&!skin&&y<mouth-.006){
   // At the imported neckline, coat-color geometry was following the head
   // into the forward chin plane. Tuck only that projecting lining.
   const rim=smooth(.035,.075,z)*(1-smooth(.060,.105,a));
   const xNarrow=smooth(.011,.041,a);
   // The central lining passes beneath the chin, not through its silhouette.
   return [x,y-(.013+.012*(1-xNarrow))*rim,z-(.097-.019*xNarrow)*rim];
  }
  const lipLift=skin&&smile?smile*band(y,mouth-.027,mouth-.011,mouth+.010,mouth+.027)*
   band(a,.008,.024,.033,.052)*f:0;
  if(shape&&skin){
   const brow=band(y,mouth+.071,mouth+.103,mouth+.137,mouth+.16);
   const inner=1-smooth(.025,.085,a),chin=band(y,mouth-.102,mouth-.068,mouth-.027,mouth+.008);
   return [x*(1+shape[0]*lower*f),y+shape[1]*(inner*brow+.55*chin)*f+lipLift,
    z-(.008+.034*Math.abs(shape[0]))*lower*smooth(.013,.055,a)*f
      -(id==='nami'?.85*Math.max(0,z-.089)*band(y,1.529,1.571,1.694,1.742):0)];
  }
  return [x,y+lipLift,z];
 }
 for(let j=0;j<points.length;j+=10){
  if(weights[(j/10)*3]!==1)continue;
  const x=points[j],y=points[j+1],z=points[j+2],a=Math.abs(x),rgb=Array.from(points.subarray(j+6,j+9));
  if(y<1.497||y>1.95||a>.145)continue;
  const skin=isSkin(rgb);
  const face=z>.029&&y<mouth+.187&&a<.111;
  const hairCurve=!skin&&((id==='ines'&&rgb[0]<.18&&rgb[2]>rgb[0]&&(z<.041||a>.078))
   ||(id==='yuna'&&rgb[0]<.21&&rgb[2]>rgb[0]&&y>1.69));
  const capSkin=skin&&cover&&((id==='malik'&&a>.062&&y>1.562&&z>.060)
   ||(id==='lou'&&y>1.720&&z>.074&&a>.034)||(id==='nils'&&y>1.755)
   ||(id==='tess'&&y>1.745&&z>.044)||(id==='freya'&&y>1.763));
  const tuck=closeCollar&&!skin&&y<mouth-.006&&z>.035&&a<.105;
  if(shape&&(!face||!skin)&&!tuck&&!hairCurve&&!capSkin)continue;
  if(!shape&&!isHero&&!tuck&&!capSkin&&(!face||y>mouth+.055))continue;
  const anchor=skin||face&&y>mouth+.044&&y<mouth+.161;
  if(isHero||skin&&(shape||smile)||tuck||hairCurve){
   const next=sculpt(x,y,z,anchor,hairCurve),eq=next.every((v,k)=>v===points[j+k]);
   if(!eq){
    const h=.0006,u=sculpt(x+h,y,z,anchor,hairCurve).map((v,k)=>(v-next[k])/h),
     v=sculpt(x,y+h,z,anchor,hairCurve).map((v,k)=>(v-next[k])/h),
     w=sculpt(x,y,z+h,anchor,hairCurve).map((v,k)=>(v-next[k])/h);
    const co=[cross(v,w),cross(w,u),cross(u,v)];
    const nn=unit([0,1,2].map(k=>co[0][k]*points[j+3]+co[1][k]*points[j+4]+co[2][k]*points[j+5]));
    points.set(next,j);points.set(nn,j+3);
   }
  }
  if(shape&&face&&y<mouth+.025&&y>mouth-.097&&z>.044){
   // Restore one continuous facial plane where the imported faces were
   // stacked against a second shaper. Keep the authored lip and cheek forms.
   const strength=band(y,mouth-.097,mouth-.071,mouth-.011,mouth+.025)*smooth(.044,.095,z)*(1-smooth(.082,.111,a));
   if(strength>.07){
    const dome=unit([7.4*x,.04+Math.min(.12,(y-mouth)*5.1),1.06]);
    points.set(unit(mix(Array.from(points.subarray(j+3,j+6)),dome,.81*strength)),j+3);
   }
  }
  if((shape||smile)&&skin&&face){
   // Do not bake a hard dark line through tiny neighbouring chin facets.
   // The lips remain an authored narrow hue edge, not a moustache.
   const rim=smooth(.026,.077,z)*(1-smooth(.087,.109,a));
   const chin=band(y,mouth-.092,mouth-.052,mouth+.013,mouth+.045);
   const lip=band(y,mouth-.010,mouth-.004,mouth+.003,mouth+.008)*(1-smooth(.019,.041,a))*smooth(.081,.115,z);
   const warmth=rgb.map((v,k)=>v*.59+sample[k]*.41);
   let tone=mix(rgb,warmth,rim*(.16+.66*chin));
   tone=mix(tone,[sample[0]*1.14,sample[1]*.68,sample[2]*.79],lip*(shape?.[2]??.42));
   points.set(tone,j+6);
   if(rim>.12&&chin>.05){
    const key=[x,y,z].join(','),row=groups.get(key)||[];
    row.push([j,rim*chin]);groups.set(key,row);
   }
  }
  if(tuck&&a<.075&&z>.080&&y>1.535&&y>mouth-.076){
   const amount=band(y,mouth-.076,mouth-.057,mouth-.020,mouth-.006)*smooth(.079,.107,z)*(1-smooth(.05,.075,a));
   points.set(mix(rgb,sample,.86*amount),j+6);
  }
  if(capSkin){
   const t=.11+.22*(.5+.5*Math.sin(x*62+z*74));
   points.set(mix(cover,cover.map(v=>v*1.22),t),j+6);
  }
  if(beard&&face){
   const chinOnly=beard.shape==='chin',short=id==='remy',named=matchedBeards[id];
   if(named){
    const [line,wide,fall,side,root,fiber]=named;
    const bottom=band(y,line-.112,line-.080,line-.033,line-.012);
    const sideburn=side*smooth(.037,.071,a)*band(y,line-.086,line-.058,line-.016,line+.012);
    const outer=1-smooth(wide,fall,a),front=smooth(.041,.079,z);
    const t=Math.max(outer*bottom,sideburn)*front;
    const clean=1-band(y,line-.013,line-.007,line+.006,line+.016)*(1-smooth(.022,.041,a));
    const sh=clamp(.30+.20*points[j+4]+.19*Math.sin(x*135+z*84+y*51),0,1);
    if(t>.015)points.set(mix(Array.from(points.subarray(j+6,j+9)),mix(root,fiber,sh),.88*t*clean),j+6);
    continue;
   }
   const lower=band(y,mouth-.105,mouth-.076,mouth-.036,mouth-.014);
   const cheeks=smooth(.019,.074,a)*band(y,mouth-.087,mouth-.060,mouth+.005,mouth+.044);
   const narrow=1-smooth(chinOnly?(short?.015:.025):.061,chinOnly?(short?.030:.048):.094,a);
   const dark=isHero&&y<mouth-.033&&z>.063&&rgb[0]<sample[0]*.61;
   const mismatched=!skin&&y<mouth-.014&&y>mouth-.101&&z>.065&&
    (rgb[1]>rgb[0]*1.05||rgb[2]>rgb[1]*1.09||rgb[0]<sample[0]*.75);
   const inherited=!isHero&&mismatched;
   const mask=Math.max(lower*narrow,chinOnly?0:cheeks*(beard.shape==='full'?.91:.80),
     dark?.94:inherited?.98:0)*smooth(.035,.076,z);
   if(mask>.02){
    const lashes=.5+.5*Math.sin(x*96+z*36+y*52);
    const tone=mix(beard.tone,beard.highlight,.15+.53*lashes*smooth(mouth-.091,mouth-.022,y));
    points.set(mix(rgb,tone,Math.min(.98,mask*.96)),j+6);
   }
  }
  if(isHero&&skin&&face){
   const rim=band(y,1.552,1.602,1.709,1.749)*smooth(.053,.118,z);
   const warmth=[sample[0]*1.03,sample[1]*1.07,sample[2]*1.11];
   const lip=band(y,mouth-.012,mouth-.003,mouth+.003,mouth+.010)*(1-smooth(.016,.038,a))*smooth(.072,.107,z);
   points.set(mix(mix(rgb,warmth,.47*rim),[sample[0]*.88,sample[1]*.61,sample[2]*.68],lip*.64),j+6);
  }
  if(isHero&&!skin&&y>1.755){
   const streak=(.5+.5*Math.sin(x*114+y*87+z*37))**2;
   const silver=mix([.28,.37,.49],[.77,.82,.86],.25+.56*streak);
   points.set(mix(rgb,silver,.64),j+6);
  }
 }
 for(const group of groups.values()){
  const average=unit(group.reduce((v,[j])=>v.map((x,k)=>x+points[j+3+k]),[0,0,0]));
  for(const [j,amount] of group){const next=unit(mix(Array.from(points.subarray(j+3,j+6)),average,.83*amount));points.set(next,j+3);}
 }
}

// Six deliberate art corrections. Never infer identity, pigment or a
// beard from a resident's age or position in the roster; these are fittings
// to already-authored game assets. The equipment and joints are not swapped.
function fitReviewSix(points,weights,id){
 if(!['rio','romy','nils','malik','leon','pavel'].includes(id))return;
 const skin=id==='rio'?[.302,.176,.132]:id==='leon'?[.425,.259,.192]:id==='pavel'?[.474,.291,.216]:null;
 for(let j=0;j<points.length;j+=10){
  if(weights[j/10*3]!==1)continue;
  const x=points[j],y=points[j+1],z=points[j+2],a=Math.abs(x);
  const rgb=Array.from(points.subarray(j+6,j+9)),[r,g,b]=rgb;
  // Rio's turquoise jaw vertices are the projecting piece of an old
  // collar; the solid turquoise neck of the costume stays turquoise.
  if(id==='rio'&&a<.115&&z>.026&&y>1.510&&y<1.621&&(g>r*1.24||b>r*1.38)){
   const fit=smooth(.027,.063,z)*(1-smooth(.102,.117,a));
   points[j+1]=y-.033*fit;points[j+2]=z-.087*fit;
   points.set(mix(rgb,skin,.93*fit),j+6);
   continue;
  }
  if(id==='romy'&&z>.072&&a<.065&&y>1.558&&y<1.64){
   const lips=band(y,1.565,1.586,1.603,1.627)*(1-smooth(.012,.041,a))*smooth(.076,.114,z);
   if(lips>.02)points.set(mix(rgb,[.55,.268,.29],lips*.41),j+6);
   continue;
  }
  if(id==='nils'&&y>1.601&&y<1.880&&(b>g*1.06&&g>r*1.035&&b>.24||y>1.762&&z>.026&&r>g*1.15)){
   const edge=smooth(.08,.155,z),top=smooth(1.69,1.832,y);
   const steel=mix([.10,.25,.44],[.29,.54,.80],.16+.53*edge+.22*top);
   points.set(mix(rgb,steel,.83),j+6);
   continue;
  }
  // Malik's source complexion is deliberately untouched. Refinish
  // only the original dark, cool hair with soft teal-black glints.
  if(id==='malik'&&y>1.526&&r<.16&&b>g*1.075&&g>r*1.035){
   const fiber=(.5+.5*Math.sin(x*186+y*79+z*146))**2,t=.18+.32*fiber+.21*smooth(1.54,1.84,y);
   points.set(mix(rgb,[.13,.16,.19],t),j+6);
   continue;
  }
  if((id==='leon'||id==='pavel')&&y>1.511&&y<1.674&&z>.032&&a<.117){
   const face=smooth(.036,.084,z)*(1-smooth(.095,.114,a));
   const nearChin=band(y,1.510,1.544,1.579,1.605);
   const beardShape=(1-smooth(id==='leon'?.051:.033,id==='leon'?.081:.060,a))*nearChin*face;
   const oldCoat=y<1.592&&(g>r*.68&&g>0.19&&r>g*1.07||b>r*.91);
   const trueSkin=r>g*1.32&&g>b*1.19&&g/r<.70;
   if(oldCoat&&face>.18){
    points[j+2]=z-.038*face;
    points[j+1]=y-.012*face;
   }
   const frame=id==='leon'?trueSkin?mix(rgb,skin,.63*face):oldCoat?mix(rgb,skin,.87*face):rgb:
    oldCoat?mix(rgb,skin,.84*face):rgb;
   const fiber=(.5+.5*Math.sin(x*160+y*110+z*65))**2;
   const dye=id==='leon'?mix([.275,.278,.288],[.44,.45,.468],fiber*.61):
    mix([.292,.180,.105],[.427,.279,.159],fiber*.55);
   const tint=beardShape*(id==='leon'?.88:.91);
   points.set(mix(frame,dye,tint),j+6);
  }
 }
}

// Keep Rio's modeled beard. Remove stray cold pigment only from the rim
// below the ear; the beard dye is applied separately to the beard panel.
function cleanRioStrayPigment(points,weights,id){
 if(id!=='rio')return;
 for(let j=0;j<points.length;j+=10){
  if(weights[j/10*3]!==1)continue;
  const [x,y,z,,,,r,g,b]=points.subarray(j,j+9),a=Math.abs(x);
  if(y>1.530&&y<1.658&&a>.055&&a<.112&&z>-.029&&b>g*1.37&&g>r*1.21){
   const amount=.98*(1-smooth(1.638,1.659,y))*smooth(-.029,-.012,z);
   points.set(mix([r,g,b],[.281,.164,.124],amount),j+6);
  }
 }
}

// Offset the original fringe up and sideways. The taper is zero at the
// eyes/forehead and the beard is not part of this deformation.
function refineRioCoiffure(points,weights,id){
 if(id!=='rio')return;
 function sculpt(x,y,z){
  const front=smooth(.130,.171,z), visible=front*smooth(1.676,1.700,y)*(1-smooth(1.756,1.811,y));
  const crown=smooth(1.754,1.825,y),sweep=smooth(-.069,.071,x);
  // A shorter temple on one side, swept locks on the other, and a part
  // cut into the crown. These waves only change the hair silhouette.
  const path=x-.28*(y-1.741)+.25*(z-.148);
  const curl=.5+.5*Math.cos(path*128-.3);
  const part=1-smooth(.005,.025,Math.abs(path-.019));
  const open=band(x,-.069,-.045,-.016,.027);
  const fringe=(.010+.025*sweep+.013*open-.010*curl)*visible;
  const depth=(.012+.011*part-.006*curl)*visible;
  return [x+(.010+.010*sweep)*visible+.019*crown,y+fringe+(.009-.010*part)*crown,z-depth-.010*crown];
 }
 for(let j=0;j<points.length;j+=10){
  if(weights[j/10*3]!==1)continue;
  const [x,y,z,nx,ny,nz]=points.subarray(j,j+6);
  if(y<1.676)continue;
  const next=sculpt(x,y,z);
  if(next[0]===x&&next[1]===y&&next[2]===z)continue;
  const h=.0006,u=sub(sculpt(x+h,y,z),next),v=sub(sculpt(x,y+h,z),next),w=sub(sculpt(x,y,z+h),next);
  const m=[cross(v,w),cross(w,u),cross(u,v)];
  points.set(next,j);points.set(unit(m[0].map((a,k)=>a*nx+m[1][k]*ny+m[2][k]*nz)),j+3);
 }
}

// Individual portraits use the authored rig and complexion. These are
// centimetre-scale sculpt changes, not a new head or a distance fallback.
const portraitSculpt=Object.freeze({
 axel:[.101,.006,-.003,1.597],
 kian:[-.048,-.004,.012,1.600],
 lucas:[-.090,.009,.007,1.604],
 remy:[.027,-.009,-.006,1.597],
});
function fitFourPortraits(points,weights,id){
 if(!Object.hasOwn(portraitSculpt,id))return;
 const [jaw,chin,cheek,mouth]=portraitSculpt[id];
 function bend(x,y,z){
  const a=Math.abs(x),front=smooth(.041,.077,z),edge=1-smooth(.084,.113,a);
  const lower=band(y,1.546,1.563,mouth-.011,mouth+.021)*front*edge;
  const middle=band(y,mouth+.016,mouth+.042,mouth+.068,mouth+.102)*front*edge;
  const cheeks=smooth(.026,.075,a)*middle,center=1-smooth(.029,.079,a);
  return [x*(1+jaw*lower),y+chin*lower*center+cheek*.31*cheeks,z+chin*.52*lower*center+cheek*cheeks];
 }
 for(let j=0;j<points.length;j+=10){
  if(weights[j/10*3]!==1)continue;
  const [x,y,z,nx,ny,nz]=points.subarray(j,j+6);
  if(y<=1.546||y>=mouth+.102||z<=.041||Math.abs(x)>=.113)continue;
  const next=bend(x,y,z);
  if(next[0]===x&&next[1]===y&&next[2]===z)continue;
  const h=.0005;
  const a=sub(bend(x+h,y,z),next),b=sub(bend(x,y+h,z),next),c=sub(bend(x,y,z+h),next);
  const m=[cross(b,c),cross(c,a),cross(a,b)];
  points.set(next,j);
  points.set(unit(m[0].map((v,k)=>v*nx+m[1][k]*ny+m[2][k]*nz)),j+3);
 }
}

// Selected tapered game shoes. This is a visual fitting only: Y, soles,
// skeleton and stride remain identical to the authored rig.
const shoeTrim=Object.freeze({ines:[.56,.39,.30],romy:[.17,.54,.55],lila:[.52,.37,.20],
 zara:[.42,.23,.34],cora:[.48,.30,.30],alba:[.58,.44,.245]});
function fitResidentShoes(points,weights,id){
 if(!Object.hasOwn(shoeTrim,id))return;
 const centers=new Map(),ranges=new Map(),shade=shoeTrim[id];
 for(let j=0;j<points.length;j+=10){
  const bone=weights[(j/10)*3];
  if((bone!==7&&bone!==13)||points[j+1]>.16)continue;
  const row=centers.get(bone)||[0,0];row[0]+=points[j];row[1]++;centers.set(bone,row);
  const range=ranges.get(bone)||[Infinity,-Infinity];range[0]=Math.min(range[0],points[j+2]);range[1]=Math.max(range[1],points[j+2]);ranges.set(bone,range);
 }
 for(let j=0;j<points.length;j+=10){
  const bone=weights[(j/10)*3],row=centers.get(bone),range=ranges.get(bone),y=points[j+1],z=points[j+2];
  if(!row||y>.16||!range||range[1]-range[0]<.05)continue;
  const toe=smooth(.52,.99,(z-range[0])/(range[1]-range[0]));
  const factor=1-.15*toe,mid=row[0]/row[1];
  points[j]=mid+(points[j]-mid)*factor;
  points.set(unit([points[j+3]/factor,points[j+4],points[j+5]]),j+3);
  const rim=band(y,.025,.039,.058,.080)*toe;
  if(rim>.01)points.set(mix(Array.from(points.subarray(j+6,j+9)),shade,.47*rim),j+6);
 }
}

// Curated artist swatches: explicit hair palettes, never a skin-tone heuristic
// applied city-wide. Sample source triangles once in rest pose, never by distance.
const hairFinish=Object.freeze({
 axel:[(r,g,b)=>r>.058&&r<.14&&g>r*1.10&&b>g*1.04,[.22,.28,.34]],
 kian:[(r,g,b)=>r>.112&&r<.198&&g>r*.54&&g<r*.74&&b<g*.75,[.34,.213,.139]],
 lucas:[(r,g,b)=>r>.21&&r<.33&&g>r*.47&&g<r*.65&&b<g*.77,[.39,.237,.142]],
 remy:[(r,g,b)=>r>.12&&r<.23&&g>r*.65&&g<r*.81&&b>g*.79&&b<g*.98,[.30,.225,.184]],
 zara:[(r,g,b)=>r>=.068&&r<.17&&g<r*.66&&b>g*1.16,[.35,.12,.19]],
 iris:[(r,g,b)=>r>=.026&&r<.085&&g<.070&&b<.070,[.115,.12,.14]],
 alba:[(r,g,b)=>r>.24&&r<.44&&g<.13&&b>g*1.50,[.61,.135,.239]],
 sol:[(r,g,b)=>r>.50&&g<r*.43&&b<g*.59,[.76,.32,.13]],
 diego:[(r,g,b)=>r>.15&&r<.35&&g<r*.69&&b<g*.75,[.36,.205,.133]],
 enzo:[(r,g,b)=>r<.12&&g>r*1.45&&b>g*1.62,[.14,.235,.460]],
 finn:[(r,g,b)=>r>.36&&r<.62&&g>r*.63&&b<g*.55,[.64,.48,.23]],
 pavel:[(r,g,b)=>r>.34&&r<.48&&g>r*.57&&g<r*.72&&b<g*.7,[.49,.323,.191]],
 theo:[(r,g,b)=>r>.43&&r<.66&&g>r*.8&&b>g*.57&&b<g*.79,[.69,.61,.41]],
 ines:[(r,g,b)=>r<.14&&b>r+.028,[.16,.35,.65]],
 cora:[(r,g,b)=>r>.22&&g<.135&&b<.145,[.57,.19,.11]],
 maya:[(r,g,b)=>r>.25&&g<.145&&b<.155,[.62,.18,.23]],
 nami:[(r,g,b)=>r<.15&&g>.18&&b>.24,[.10,.50,.61]],
 tess:[(r,g,b)=>r>.38&&g>r*.72&&b<g*.73,[.67,.56,.37]],
 hana:[(r,g,b)=>r<.125&&g>r+.013&&b>r+.02,[.14,.26,.34]],
 uma:[(r,g,b)=>r<.235&&g<.25&&b>r+.047,[.35,.36,.63]],
 orion:[(r,g,b)=>r>.32&&r<.73&&b>r+.052&&g>r-.015,[.53,.66,.83]],
 malik:[(r,g,b)=>r<.19&&b>r+.018,[.17,.24,.33]],
 romy:[(r,g,b)=>r<.23&&g>.21&&b>g+.053,[.18,.48,.68]]
});
function paintedHair(rig,id){
 const preset=Object.hasOwn(hairFinish,id)?hairFinish[id]:null;
 if(!preset)return null;
 const {points,indices,weights,nativeHeadStart}=rig,[matches,accent]=preset;
 const painted=new Map();
 const native=nativeHeadStart!==null,framed=Object.hasOwn(matchedBeards,id);
 for(let i=(native?nativeHeadStart*3:0);i<indices.length;i+=3){
  const ids=[indices[i],indices[i+1],indices[i+2]];
  if(!ids.every(v=>{
   const j=v*10,y=points[j+1],z=points[j+2],x=points[j];
   // Keep lips, eyes, brows and cheeks untouched even if a dark swatch overlaps.
   return (native?(y>1.736||z<.085||Math.abs(x)>.098):weights[v*3]===1&&y>1.665&&(z<.074||y>1.764||framed&&y>1.725&&Math.abs(x)>.092))
    &&matches(points[j+6],points[j+7],points[j+8]);
  }))continue;
  for(const v of ids){
   if(painted.has(v))continue;
   const j=v*10,y=points[j+1],z=points[j+2],x=points[j],ny=points[j+4],nz=points[j+5];
   const crown=smooth(1.54,1.82,y),light=clamp(.36+.5*ny+.29*nz,0,1);
   const strand=.5+.5*Math.sin(x*79+z*34+y*20+Math.sin(y*16+z*22)*1.2);
   const amount=framed?.14+.19*crown+.13*light+.108*strand:.10+.19*crown+.15*light+.046*strand;
   painted.set(v,accent.map((t,k)=>points[j+6+k]*(1-amount*.72)+t*amount*.72));
  }
 }
 return painted;
}
// The fringe and strand tips have their own source faces. Repaint their
// corners, not shared vertices: nearby skin and brow polygons keep their tint.
// Lower fringe polygons verified on Rio's exported mesh. A few of
// their underside vertices are skin-coloured even though they form hair.
const rioFringePanels=[[1569,1569],[1572,1574],[1580,1580],[1609,1610],[1622,1628],
 [1642,1649],[1654,1659],[1794,1799],[1805,1811],[1834,1835],[1847,1849],
 [1852,1853],[1867,1874],[1879,1884],[2115,2119],[2134,2148],[2156,2163],
 [2188,2193],[2208,2223],[2230,2237]];
function paintedHairline({indices,points,weights},id){
 if(id!=='freya'&&id!=='malik'&&id!=='rio')return null;
 const cobalt=id==='rio',silver=id==='freya',paint=new Map();
 function kind(v,fringe){
  if(weights[v*3]!==1)return 0;
  const [x,y,z,,,,r,g,b]=points.subarray(v*10,v*10+9),a=Math.abs(x);
  if(cobalt){
   if(y>1.691&&b>g*1.35&&g>r*1.19&&b>.27)return 1;
   return y>1.687&&y<1.755&&z>(fringe?.121:.142)&&a<.101&&r>g*1.22&&g>b*1.10?2:0;
  }
  if(silver){
   if(r>.62&&g>r*.86&&b>g*.86&&y>1.57)return 1;
   return y>=1.704&&y<1.738&&z>.116&&a<.106&&r<.50&&r>g*1.23?2:0;
  }
  if(r<.18&&b>g*1.08&&g>r*1.06&&y>1.53&&(a>.075||y>1.723))return 1;
  // These ochre tips are brighter than Malik's skin and are outside the face.
  return r>.52&&r>g*1.44&&b<g*.69&&a>.074&&y<1.576&&y>1.507?2:0;
 }
 for(let i=0;i<indices.length;i+=3){
  const vs=[indices[i],indices[i+1],indices[i+2]],fringe=cobalt&&rioFringePanels.some(([a,b])=>a<=i/3&&i/3<=b);
  const ks=vs.map(v=>kind(v,fringe));
  if(cobalt?(!fringe&&!ks.includes(1)&&ks.filter(k=>k===2).length<2):(ks.includes(0)||!ks.includes(2)||silver&&!ks.includes(1)))continue;
  for(let k=0;k<3;k++){
   if(cobalt?!ks[k]:ks[k]!==2)continue;
   const j=vs[k]*10,[x,y,z]=points.subarray(j,j+3);
   const strand=.5+.5*Math.sin(x*101+y*63+z*43);
   if(cobalt){
    if(ks[k]===1&&y<1.754&&z>.059&&Math.abs(x)<.090)continue;
    const lift=smooth(1.701,1.815,y);
    const lock=.5+.5*Math.cos((x-.30*(y-1.741)+.25*(z-.148))*128-.4);
    const glint=.11+.19*strand+.28*lift+.29*lock*lock;
    paint.set(i+k,mix([.052,.095,.211],[.180,.282,.548],glint));
    continue;
   }
   paint.set(i+k,silver?mix([.49,.475,.450],[.73,.72,.69],.30+.58*strand):
    mix([.085,.098,.120],[.158,.189,.225],.25+.57*strand));
  }
 }
 return paint;
}

// Trim remains crisp: do not blend across different materials, strong hue
// boundaries, skin, hardware, or opposing sides. This averages only nearby
// tonal variations baked into the fabric by the source export.
function finishFabric(rig,surfaces){
 const {indices,points}=rig,paint=new Map(),cells=new Map(),group=new Map();
 const cell=.027,key=(mat,x,y,z)=>mat+':'+x+','+y+','+z;
 for(let i=0;i<indices.length;i++){
  const mat=23+Math.floor((surfaces[i]-64)/262144),v=indices[i],j=v*10;
  if(![23,24,26].includes(mat))continue;
  const code=v*32+mat;
  if(group.has(code))continue;
  group.set(code,{j,mat});
  const [x,y,z]=[0,1,2].map(axis=>Math.floor(points[j+axis]/cell));
  const k=key(mat,x,y,z);
  if(!cells.has(k))cells.set(k,[]);
  cells.get(k).push(j);
 }
 for(const [code,{j,mat}] of group){
  const [x,y,z]=[0,1,2].map(axis=>Math.floor(points[j+axis]/cell));
  const r=points[j+6],g=points[j+7],b=points[j+8],sum=Math.max(.06,r+g+b);
  let rr=0,gg=0,bb=0,weight=0;
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){
   const pointsInCell=cells.get(key(mat,x+dx,y+dy,z+dz));if(!pointsInCell)continue;
   for(const k of pointsInCell){
    if(k===j)continue;
    const d=(points[j]-points[k])**2+(points[j+1]-points[k+1])**2+(points[j+2]-points[k+2])**2;
    if(d>cell*cell||points[j+3]*points[k+3]+points[j+4]*points[k+4]+points[j+5]*points[k+5]<.72)continue;
    const sr=points[k+6],sg=points[k+7],sb=points[k+8],other=Math.max(.06,sr+sg+sb);
    if(other/sum<.66||other/sum>1.52||Math.abs(sr/other-r/sum)+Math.abs(sg/other-g/sum)+Math.abs(sb/other-b/sum)>.11)continue;
    const w=1-d/(cell*cell);
    rr+=w*sr;gg+=w*sg;bb+=w*sb;weight+=w;
   }
  }
  if(weight<.45)continue;
  const a=mat===24?.45:.58;
  paint.set(code,[r*(1-a)+a*rr/weight,g*(1-a)+a*gg/weight,b*(1-a)+a*bb/weight]);
 }
 const delta=new Float32Array(indices.length*3);
 for(let i=0;i<indices.length;i++){
  const v=indices[i],a=paint.get(v*32+23+Math.floor((surfaces[i]-64)/262144));
  if(a)for(let k=0;k<3;k++)delta[i*3+k]=a[k]-points[v*10+6+k];
 }
 return delta;
}
 // The old export mixed a skin-coloured trim into these two shells.
 // Delimit each individual helmet using its blue source colour and the
 // forward shell lip: above the eyes, in front of the actual brow surface.
 function helmetCorner(p,i,id){
  const [x,y,z,nx,ny,nz,r,g,b]=p.subarray(i,i+9);
  if(y<1.59)return 0;
  const forward=id==='nils'?.145:.148;
  if(y>=1.684&&z>forward&&Math.abs(x)<.115)return 2;
  if(b>.22&&b>g*1.12&&g>r*1.15&&(y>1.72||Math.abs(x)>.072||z<.047))return 1;
  return 0;
 }
 function wardrobeSurfaces(rig,id,part=null){
  const fit=Object.hasOwn(fittedLip,id)?fittedLip[id]:null;
  const fabric=fabricFor[id]||23, [mouthY,mouthType]=fit?[fit[0],fit[4]]:mouthDetails[id]||[1.605,27+((id||"").charCodeAt(0)||0)%4];
  let options=garmentSurfaces.get(rig);if(!options){options=new Map();garmentSurfaces.set(rig,options);}
  const key=part||id||fabric;
  if(options.has(key))return options.get(key);
  const {indices,points,weights}=rig,out=new Float32Array(indices.length),visor=id==='hana'&&rig.nativeHeadStart===null?new Uint8Array(indices.length/3):null;
  const shell=id==='nils'||id==='lou'?new Uint8Array(indices.length):null;
  const raised=part?null:originalMoustache(rig,id),fullBeard=part?null:fullBeardPigment(rig,id,raised);
  for(let i=0;i<indices.length;i+=3){
   if(['head','hair','hand'].includes(part)||rig.nativeHeadStart!==null&&i>=rig.nativeHeadStart*3){
    // The original Blender face and hair already have distinct authored
    // colors and normals, including lips and eyes. Do not repaint them.
    out.fill(22,i,i+3);continue;
   }
   const a=indices[i]*10,b=indices[i+1]*10,c=indices[i+2]*10;
   const x=(points[a]+points[b]+points[c])/3,y=(points[a+1]+points[b+1]+points[c+1])/3,z=(points[a+2]+points[b+2]+points[c+2])/3;
   const normals=[3,4,5].map(j=>points[a+j]+points[b+j]+points[c+j]);
   const ny=Math.abs(normals[1]),nx=Math.abs(normals[0]),nz=Math.abs(normals[2]);
   const bone=weights[indices[i]*3];
   const bare=y>1.501&&(bone===1||y>1.59)||((bone===4||bone===10)&&y<1.10&&Math.abs(x)>.34);
   const hardPanel=id==='orion'&&y>1.25&&y<1.53&&Math.abs(x)>.14&&z>-.10||
    id==='kael'&&y>1.19&&y<1.48&&Math.abs(x)<.145&&z>.053||
    (fabric===25&&y>1.17&&y<1.51&&Math.abs(x)>.11)||y<.20&&fabric>=25;
   const front=Math.max(.024,.074-Math.abs(x)*.3);
   const isRaised=raised?.has(i/3);
   const mouth=bare&&!isRaised&&(fit?fittedLipTriangle(points,weights,[a,b,c],fit,normals[2]):y>mouthY-.044&&y<mouthY+.042&&z>front&&Math.abs(x)<.071&&normals[2]>.39);
   const isVisor=visor&&hanaVisorFace(points,a,b,c,i/3);
   if(isVisor)visor[i/3]=1;
   const chefCap=id==='tao'&&y>1.75&&[a,b,c].every(j=>points[j+8]>.75);
   const helmet=shell&&[a,b,c].every(j=>weights[j/10*3]===1&&helmetCorner(points,j,id));
   if(helmet)[a,b,c].forEach((j,k)=>shell[i+k]=helmetCorner(points,j,id));
   const nilsDecal=id==='nils'&&!part&&([a,b,c].every(j=>weights[j/10*3]===1&&points[j+1]>1.68&&points[j+2]>.035)
    &&(helmet||[a,b,c].every(j=>points[j+8]>points[j+7]*1.12&&points[j+7]>points[j+6]*1.17))
    ||lowerMaskPanel(id,i/3,[a,b,c].map(j=>points.subarray(j,j+9))));
   const mat=part==='shoe'?26:isVisor?26:nilsDecal?41:helmet?32:chefCap?23:mouth?mouthType:bare?22:hardPanel?25:fabric===25?26:fabric;
   for(let j=0;j<3;j++){
    const s=indices[i+j]*10;
    if(mat===22){out[i+j]=22;continue;}
    const [u,v]=mouth?(fit?fittedLipCoordinates(points,s,fit):[points[s],points[s+1]-mouthY]):
     [nx>nz&&nx>ny?points[s+2]:points[s],ny>nx&&ny>nz?points[s+2]+.28*points[s+1]:points[s+1]];
    if(mat===41){
     const U=clamp(Math.round((points[s]+.255)*1000),0,511),V=clamp(Math.round((points[s+1]-1.48)*1000),0,511);
     out[i+j]=64+(mat-23)*262144+U*512+V;continue;
    }
    const U=clamp(Math.round(mouth?(u+.17)*1450:(u+1)*160),0,511),V=clamp(Math.round(mouth?(v+.13)*1900:(v+.35)*182),0,511);
    out[i+j]=64+(mat-23)*262144+U*512+V;
   }
  }
  const pass={surfaces:out,visor,shell,raised,fullBeard,hair:paintedHair(rig,id),hairline:paintedHairline(rig,id),cloth:finishFabric(rig,out),brows:part?null:residentBrowPigment(rig,id),groom:part?null:residentGroomPigment(rig,id)};options.set(key,pass);return pass;
 }
 export function bergs02Mesh(pose,wardrobe,rigOverride,id,part=null){
 const base=rigOverride??rig(),model=id&&!part?shapeResidentOutfit(base,id):base,{rest,points,weights,indices,count}=model,{legs,arms,bob}=pose;
 const {surfaces,visor,shell,raised,fullBeard,hair,hairline,cloth,brows,groom}=wardrobeSurfaces(model.surfaceBase??model,id,part);
 const hip=legs[0].hip.map((v,i)=>(v+legs[1].hip[i])*.5);
 const core=shift(hip,0,pose.seated?.052:.045,-.008);
 const neck=[hip[0]*.52,1.515+bob,-.014];
 const frames=[frame(rest[0],core,neck,true,pose.torsoYaw||0),
  frame(rest[1],neck,shift(neck,0,.253,.026),false,pose.headYaw||0)];
 for(let i=0;i<2;i++){
  // Source left is on model +X, opposite the procedural array's first slot.
  const {shoulder,elbow,hand}=arms[1-i],{hip,knee,ankle}=legs[1-i],k=2+i*6;
  const wrist=shift(hand,0,.016,-.009),tip=unit(sub(wrist,elbow)).map((v,j)=>wrist[j]+v*.094);
  const boot=shift(ankle,0,-.060,-.001);
  const toe=shift(boot,0,-.070,.134);
  frames.push(frame(rest[k],shoulder,elbow,true),frame(rest[k+1],elbow,wrist,true),
   frame(rest[k+2],wrist,tip,false),frame(rest[k+3],shift(hip,0,.009,0),knee,true),
   frame(rest[k+4],knee,boot,true),frame(rest[k+5],boot,toe,false));
 }
 const intermediate=points.slice(),coat=wardrobe?.coat;
 for(let i=0;i<count;i++){
  const j=i*10,k=i*3,u=frames[weights[k]],v=frames[weights[k+1]],s=weights[k+2]/255,t=1-s;
  for(let axis=0;axis<3;axis++){
   const p=axis*4,n=12+axis*3;
   intermediate[j+axis]=(s*u[p]+t*v[p])*points[j]+(s*u[p+1]+t*v[p+1])*points[j+1]+(s*u[p+2]+t*v[p+2])*points[j+2]+s*u[p+3]+t*v[p+3];
   intermediate[j+axis+3]=(s*u[n]+t*v[n])*points[j+3]+(s*u[n+1]+t*v[n+1])*points[j+4]+(s*u[n+2]+t*v[n+2])*points[j+5];
  }
  const nx=intermediate[j+3],ny=intermediate[j+4],nz=intermediate[j+5],g=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;
  intermediate[j+3]=nx/g;intermediate[j+4]=ny/g;intermediate[j+5]=nz/g;
  if(coat&&points[j+7]>points[j+6]*2.4&&points[j+8]>points[j+6]*2.7&&points[j+1]>.98&&points[j+1]<1.53)
   for(let axis=0;axis<3;axis++)intermediate[j+6+axis]=points[j+6+axis]*.76+coat[axis]*.24;
 }
 const verts=new Float32Array(indices.length*10);
 for(let i=0;i<indices.length;i++){
  const src=indices[i]*10,dst=i*10;
  for(let j=0;j<9;j++)verts[dst+j]=intermediate[src+j];
  // Preserve the color variation from equipped items.
  const paint=i*3;
  if(cloth[paint]||cloth[paint+1]||cloth[paint+2])
   for(let k=0;k<3;k++)verts[dst+6+k]=clamp(verts[dst+6+k]+cloth[paint+k],0,1);
  const strand=hair?.get(indices[i]);if(strand)verts.set(strand,dst+6);
  const edgeHair=hairline?.get(i);if(edgeHair)verts.set(edgeHair,dst+6);
  if(visor&&visor[Math.floor(i/3)]){
   const v=points[src+1],z=points[src+2];
   const edge=v<1.674&&z>.15,top=v>1.695;
   const tone=edge?[.23,.36,.35]:top?[.21,.30,.31]:[.105,.16,.174];
   verts.set(tone,dst+6);
  }
  const hairDye=fullBeard?.get(i);
  if(hairDye)verts.set(mix(Array.from(verts.subarray(dst+6,dst+9)),hairDye[0],hairDye[1]),dst+6);
  else if(raised?.has(Math.floor(i/3))&&Object.hasOwn(matchedBeards,id)){
   const [x,y,z]=points.subarray(src,src+3),[,,,,root,fiber]=matchedBeards[id];
   const fiberLight=.18+.34*(.5+.5*Math.sin(x*620+y*125+z*240));
   const strength=id==='enzo'?.14+.82*smooth(1.598,1.624,y):
    id==='sol'?.30+.64*smooth(1.595,1.619,y):.83+.12*smooth(1.595,1.625,y);
   const tip=1-.46*smooth(.043,.077,Math.abs(x));
   verts.set(mix(Array.from(verts.subarray(dst+6,dst+9)),mix(root,fiber,fiberLight),strength*tip),dst+6);
  }
  if(shell?.[i]===2){
   const y=points[src+1],z=points[src+2],rim=band(y,1.688,1.700,1.718,1.741);
   const [base,edge]=id==='nils'?[[.174,.328,.500],[.095,.165,.248]]:[[.067,.253,.347],[.045,.152,.204]];
   verts.set(mix(base,edge,rim*.89*smooth(.143,.167,z)),dst+6);
  }
  const grooming=groom?.get(i);if(grooming)verts.set(grooming,dst+6);
  const brow=brows?.get(i);if(brow)verts.set(brow,dst+6);
  verts[dst+9]=surfaces[i];
 }
 return verts;
}
