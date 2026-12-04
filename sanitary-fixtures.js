// Canonical Café des Aurores molded fixtures. Longitudinal loft makes the rear rise part of
// the continuous shell; the front seat is an actual annulus over a recessed well.
export function drawCafeWcFixtures(api,f){
 if(!f||typeof api.tri!=='function')return;
 const {x,z,sinkX,sinkZ}=f,orange=[.995,.245,.026],lip=[1,.353,.067],deep=[.73,.149,.018],graphite=[.235,.269,.295],polish=[.39,.43,.454];
 const tau=2*Math.PI,n=40;
 function face(a,b,c,col,m,smooth){
  const u=b.map((v,i)=>v-a[i]),v=c.map((w,i)=>w-a[i]);
  const t=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],d=Math.hypot(...t);
  if(d>1e-9)api.tri(a,b,c,smooth||t.map(v=>v/d),col,m===46&&col[0]>col[2]+.22?59:m);
 }
 function q(a,b,c,d,col,m){face(a,b,c,col,m);face(a,c,d,col,m);}
 const minus=(a,b)=>a.map((v,i)=>v-b[i]);
 const product=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 function rings(rows,at){
  const rings=rows.map(r=>Array.from({length:n},(_,k)=>at(r,k*tau/n)));
  const normals=rings.map((ring,j)=>ring.map((_p,k)=>{
   const prev=rings[Math.max(0,j-1)][k],next=rings[Math.min(j+1,rings.length-1)][k];
   const ref=Math.hypot(...minus(ring[(k+1)%n],ring[(k+n-1)%n]))>.0001?ring:rings[j?j-1:j+1];
   const N=product(minus(next,prev),minus(ref[(k+1)%n],ref[(k+n-1)%n])),len=Math.hypot(...N);
   return len>1e-7?N.map(x=>x/len):[0,1,0];
  }));
  for(let j=0;j<rows.length-1;j++)for(let k=0;k<n;k++){
   const b=(k+1)%n,R=rings[j],S=rings[j+1],P=normals[j],Q=normals[j+1],row=rows[j+1];
   face(R[k],S[k],S[b],row.at(-2),row.at(-1),[P[k],Q[k],Q[b]]);
   face(R[k],S[b],R[b],row.at(-2),row.at(-1),[P[k],Q[b],P[b]]);
  }
 }
 if(f.sinkOnly!==true){
 // Two curved envelopes become one monocoque around the opening.
 // The peak is an inflated continuation of the same skin and rolls directly
 // into the real cavity; there is no separate raised rectangular rear tank.
 const skin=(row,a)=>{
  const [y,rx,rz,zc,rise]=row,s=Math.sin(a),crest=Math.pow(Math.max(0,-s),2.05);
  return [x+rx*Math.cos(a),y+rise*crest-.013*Math.max(0,s),z+zc+rz*s];
 };
 const pod=[
  [.068,0,0,-.026,0,deep,46],[.071,.095,.118,-.019,0,orange,46],
  [.092,.162,.185,-.019,.003,orange,46],[.132,.224,.256,-.021,.006,orange,46],
  [.184,.281,.326,-.023,.014,orange,46],[.246,.322,.386,-.023,.028,orange,46],
  [.316,.349,.432,-.023,.063,orange,46],[.389,.363,.459,-.020,.115,orange,46],
  [.453,.367,.464,-.018,.182,orange,46],[.505,.363,.459,-.013,.247,orange,46],
  [.544,.351,.438,-.006,.348,orange,46],[.567,.331,.407,.010,.415,orange,46],
  [.580,.308,.371,.032,.413,orange,46],[.586,.279,.331,.056,.369,orange,46],
  [.583,.251,.293,.077,.307,orange,46],[.566,.227,.263,.095,.232,orange,46],
  [.541,.207,.233,.115,.159,orange,46],[.513,.181,.205,.123,.09,[.48,.119,.028],46],
  [.487,.153,.170,.125,.039,[.31,.090,.038],46],[.473,.125,.143,.127,.017,[.213,.076,.041],46],
  [.460,.099,.111,.128,.004,[.136,.067,.056],46],[.457,0,0,.130,0,[.10,.050,.042],46],
 ];
 rings(pod,skin);
 // The water is an independent, level patch well below the ergonomic lip.
 const center=[x,.487,z+.129];
 for(let k=0;k<n;k++){
  const at=t=>[x+Math.cos(t)*.104,.487,z+.129+Math.sin(t)*.119];
  face(center,at((k+1)*tau/n),at(k*tau/n),[.25,.357,.373],59.65);
 }
 const P=(row,a,lift)=>{
  const i=Math.floor(row),j=Math.ceil(row),t=row-i,A=skin(pod[i],a-Math.PI/2),B=skin(pod[j],a-Math.PI/2);
  return [A[0]+t*(B[0]-A[0]),A[1]+t*(B[1]-A[1])+lift*.44,A[2]+t*(B[2]-A[2])+lift];
 };
 function panel(rows,width,col,mat,lift){
  const count=10;
  for(let j=0;j+1<rows.length;j++)for(let i=0;i<count;i++){
   const a=width*(2*i/count-1),b=width*(2*(i+1)/count-1),lo=rows[j],hi=rows[j+1];
   q(P(lo,a,lift),P(lo,b,lift),P(hi,b,lift),P(hi,a,lift),col,mat);
  }
 }
 // The bezel's skirt is fused to the actual shell, not a detached label.
 const bezelRows=[15.15,15,14,13,12.30],bez=.33;
 for(const angle of [-bez,bez])for(let j=0;j<bezelRows.length-1;j++){
  const a=bezelRows[j],b=bezelRows[j+1];q(P(a,angle,-.006),P(a,angle,.005),P(b,angle,.005),P(b,angle,-.006),[.062,.080,.087],48);
 }
 panel(bezelRows,bez,[.064,.103,.127],48,.005);
 panel([14.90,14,13,12.62],.263,[.076,.315,.56],59.85,.008);
 // Concealed foot joins the monocoque to the floor from its shadowed underside.
 rings([[0,0,.031,[.192,.087,.022],48],[.12,.155,.033,[.192,.087,.022],48],[.137,.183,.066,[.248,.113,.024],48],[.155,.194,.110,[.280,.116,.027],48]],
  ([rx,rz,y],a)=>[x+Math.cos(a)*rx,y,z-.064+Math.sin(a)*rz]);
 }
 if(f.toiletOnly===true)return;
 const glaze=f.sinkGlaze||orange,raise=(c,k)=>c.map(v=>Math.min(1,v*k));
 const edge=f.sinkGlaze?raise(glaze,1.20):lip,inner=f.sinkGlaze?raise(glaze,.64):deep,drain=f.sinkGlaze?raise(glaze,.77):[.76,.24,.037];
 // Dark floating plinth with a shadow-line and no exposed square cabinetry.
 rings([
  [0,0,.031,graphite,59],[.147,.14,.033,graphite,59],[.179,.17,.079,graphite,59],[.190,.175,.244,graphite,59],
  [.204,.190,.315,graphite,59],[.221,.203,.396,graphite,59],
  [.243,.226,.647,graphite,59],[.277,.243,.748,polish,59],[.274,.246,.801,graphite,59],[.222,.203,.825,graphite,59],
 ],([rx,rz,y],a)=>[sinkX+Math.cos(a)*rx,y,sinkZ+Math.sin(a)*rz]);
 rings([
  [0,.790,graphite,48],[.212,.791,inner,46],[.269,.812,glaze,46],[.310,.852,glaze,46],[.319,.900,edge,46],
  [.309,.936,glaze,46],[.287,.948,edge,46],[.253,.943,glaze,46],[.227,.916,glaze,46],
  [.169,.872,inner,46],[.107,.839,drain,46],[.043,.833,polish,48],[0,.833,graphite,48],
 ],([r,y],a)=>[sinkX+Math.cos(a)*r,y,sinkZ+.020+Math.sin(a)*r*.95]);
 // Low coherent water arch, rooted within the glossy bowl's rear lip.
 const spout=[[.885,-.244,.051],[.920,-.246,.050],[.965,-.253,.035],[1.005,-.248,.030],[1.037,-.218,.026],[1.051,-.184,.025],[1.046,-.149,.025],[1.025,-.117,.024],[.998,-.101,.023]];
 const sp=(j,a)=>{
  const [y,z,r]=spout[j],p=spout[Math.max(0,j-1)],n=spout[Math.min(spout.length-1,j+1)],l=Math.hypot(n[0]-p[0],n[1]-p[1])||1;
  return [sinkX+r*Math.cos(a),y+r*Math.sin(a)*(n[1]-p[1])/l,sinkZ+z-r*Math.sin(a)*(n[0]-p[0])/l];
 };
 for(let j=0;j+1<spout.length;j++)for(let i=0;i<24;i++){
  const a=i*tau/24,b=(i+1)*tau/24;
  q(sp(j,a),sp(j,b),sp(j+1,b),sp(j+1,a),[.47,.55,.59],48);
 }
 const tip=[sinkX,.994,sinkZ-.101];
 for(let i=0;i<20;i++){
  const a=i*tau/20,b=(i+1)*tau/20;
  face(tip,[sinkX+.018*Math.cos(a),.994,sinkZ-.101+.018*Math.sin(a)],[sinkX+.018*Math.cos(b),.994,sinkZ-.101+.018*Math.sin(b)],[.11,.18,.20],48);
 }
}


// Exact dimensions in metres; placement is a rigid cardinal rotation.
export const CAFE_TOILET_SIZE=Object.freeze({w:.736,d:.932,h:1.02});
export function drawStandardToilet(api,{x,z,quarterTurn=0}){
 if(typeof api?.tri!=='function')return;
 const turn=((quarterTurn%4)+4)%4;
 function normal([a,b,c]){
  if(turn===1)return [-c,b,a];if(turn===2)return [-a,b,-c];if(turn===3)return [c,b,-a];return [a,b,c];
 }
 function move(p){const [a,b,c]=normal(p);return [x+a,b,z+c];}
 drawCafeWcFixtures({tri(a,b,c,n,color,m){
  api.tri(move(a),move(b),move(c),Array.isArray(n[0])?n.map(normal):normal(n),color,m===46?59:m===48?42:m);
 }},{x:0,z:0,toiletOnly:true});
}

export function drawStandardBasin(api,{x,z,turn=0,glaze}){
 if(typeof api?.tri!=='function')return;
 const normal=([a,b,c])=>turn===1?[-c,b,a]:turn===3?[c,b,-a]:[a,b,c];
 const move=p=>{const q=normal(p);return [x+q[0],q[1],z+q[2]];};
 drawCafeWcFixtures({tri(a,b,c,n,color,m){
  api.tri(move(a),move(b),move(c),Array.isArray(n[0])?n.map(normal):normal(n),color,m===46?59:m===48?42:m);
 }},{sinkX:0,sinkZ:0,sinkOnly:true,sinkGlaze:glaze});
}
