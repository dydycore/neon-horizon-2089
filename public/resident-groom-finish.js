const limit=n=>Math.max(0,Math.min(1,n));
const ramp=(a,b,x)=>{const p=limit((x-a)/(b-a));return p*p*(3-2*p);};
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const fringe={
 ada:[1990,2400,[.086,.122,.189],.030,.034],
 amir:[3880,4099,[.116,.092,.091],.024,-.031],
 axel:[4822,5165,[.111,.161,.203],.019,.014],
 elio:[2430,3060,[.38,.424,.503],.027,-.010],
};
const kianForelock=new Set([1867,1904,1905,1915,1920,1926,1975,1976,1977,1978,1979,1980,1981,2113,2130,2131,2146,2201,2202,2203,2204,2205,2206,2207]);
const isFringe=(id,y,z,r,g,b)=>y>1.665&&y<1.805&&z>.053&&(id==='amir'?
 r<.13&&Math.abs(r-b)<.04:id==='elio'?r>.24&&r<.39&&b>r*1.15:r<.159&&b>g&&g>r);
export function sculptNamedFringe(points,weights,indices,id){
 if(!Object.hasOwn(fringe,id))return;
 const [first,last,,lift,swing]=fringe[id],targets=new Set();
 for(let i=first*3;i<(last+1)*3&&i<indices.length;i++){
  const v=indices[i],j=v*10,[x,y,z,,,,r,g,b]=points.subarray(j,j+9);
  if(weights[v*3]!==1||!isFringe(id,y,z,r,g,b))continue;
  targets.add([x,y,z].join('/'));
 }
 // Deform shared spatial corners together, including side or underside
 // corners with source swatches that differ between triangles.
 for(let v=0;v<weights.length/3;v++){
  const j=v*10,[x,y,z]=points.subarray(j,j+3);
  if(weights[v*3]!==1||!targets.has([x,y,z].join('/')))continue;
  const front=ramp(.056,.147,z),fall=1-ramp(1.73,1.804,y);
  const lock=.55+.45*Math.cos(x*43+y*19);
  const t=front*fall;
  points[j]=x+swing*t;
  points[j+1]=y+lift*t*lock;
  points[j+2]=z-.012*t;
 }
}

const inRange=(n,lo,hi)=>n>=lo&&n<=hi;
const sachaFringe=new Set([1451,1452,1457,1458,1465,1466,1467,1468,1469,1470,1471,1635,1636,1641,1642,1648,1649,1650,1651,1652,1653,1654,1655,1728,1729,1764,1765]);
const axelJaw=new Set([1325,1326,1327,1328,1329,1332,1333,1349,1350,1351,1367,1368,1369,1370,1371,1374,1375,1390,1392,1393]);
const remyGoatee=new Set([2562,2563,2564,2565,2580,2581,2602,2603,2604,2605,2620,2621]);
const nilsFringe=new Set([1953,2066,2067]);
const nilsLightEdge=new Set([1948,1949,1950,1951,1952,1959,1960,1963,1964,2062,2063,2064,2065,2073,2074,2078,2079,1788,1789,1767,1702,1703,1616,1644]);
const nilsShellJoin=new Set([1558,1559,1611,1620,1621,1622,1623,1630,1634,1645,1706,1707,1749,1758,1765,1766,1702,1703,1788,1789,1767,1616,1644]);
const nilsVisorTrim=new Set([1943,1954,1955,2062,2066,2067,2068,2069,2070,2071,2074,2079]);
const orionGoatee=new Set([2487,2488,2493,2494,2495,2496,2497,2506,2507,2511,2512,2516,2517,2518,2519,2520,2521]);
// Round the point of Orion's original beard mesh. Move its exact shared
// corners together so the small profile detail doesn't separate at an edge.
export function roundOrionGoatee(points,weights,indices,id){
 if(id!=='orion'||indices.length<=2521*3)return;
 const key=(x,y,z)=>[x,y,z].join('/'),corners=new Set();
 for(const f of orionGoatee)for(let i=f*3;i<f*3+3;i++){
  const v=indices[i],k=v*10,[x,y,z]=points.subarray(k,k+3);
  if(weights[v*3]===1&&y>1.539&&y<1.574&&Math.abs(x)<.024&&z>.10)corners.add(key(x,y,z));
 }
 for(let i=0;i<weights.length/3;i++){
  if(weights[i*3]!==1)continue;
  const j=i*10,[x,y,z]=points.subarray(j,j+3);
  if(!corners.has(key(x,y,z)))continue;
  points[j]=x*1.10;
  points[j+1]=y+.009*(1-ramp(1.542,1.559,y))-.003*ramp(.008,.023,Math.abs(x));
  points[j+2]=z+.003*ramp(.105,.119,z);
 }
}
const leonWhiskers=new Set([2104,2120,2121,2198,2199,2205,2208,2209,2222,2223,2052,2053,2061,2062,2063,2064,2069,2070,2071,2072,2073,2074,2077,2078,2083,2084,2096,2097,2098,2099,2106,2107,2163,2164,2165,2166,2172,2173,2174,2175,2176,2179,2180,2185,2186]);
const axelMoustache=new Set([1319,1320,1330,1331,1336,1337,1346,1347,1361,1362,1372,1373,1378,1379,1388,1389]);
export function lowerMaskPanel(id,face,p){
 // Face numbers refer to accessory objects on the original rigs, not to
 // skin merely near the mask. The interior skin mesh is not in this set.
 const band=id==='nils'?inRange(face,1538,1778):id==='lou'?inRange(face,1310,1521):false;
 if(id==='nils'&&nilsShellJoin.has(face))return p.every(([,y,z])=>y>1.50&&y<1.693&&z>.025);
 if(!band)return false;
 const side=p.every(([,y,z])=>y>1.511&&y<1.653&&z>-.025);
 const anchor=p.some(([x,y,z,,,,r,g,b])=>b>r*1.65&&g>r*1.27);
 return side&&(anchor||id==='lou'&&(inRange(face,1334,1349)||inRange(face,1438,1468)||inRange(face,1406,1409)||inRange(face,1510,1521)||p.some(([x,y,z,,,,r,g,b])=>y<1.584&&r>.34&&r>g*1.25))||
  id==='nils'&&p.some(([x,y,z])=>y>=1.583&&y<1.620&&z>.141)&&p.every(([x,y,z])=>y<1.626));
}
export function residentGroomPigment({points,weights,indices},id){
 if(!Object.hasOwn(fringe,id)&&!['jade','malik','kael','axel','ilan','leon','orion','lou','nils','vega','freya','remy','sacha','kian'].includes(id))return null;
 const paint=new Map(),f=fringe[id];
 function fiber(x,y,z){return .5+.5*Math.sin(x*164+z*158+y*63+Math.cos((x-z)*51));}
 for(let i=0;i<indices.length;i+=3){
  const tri=i/3,vs=[indices[i],indices[i+1],indices[i+2]];
  if(id!=='freya'&&vs.some(v=>weights[v*3]!==1))continue;
  const p=vs.map(v=>Array.from(points.subarray(v*10,v*10+9)));
  const hairPanel=(id==='jade'&&tri>=2510&&tri<2982||id==='malik'&&tri>=1520&&tri<=1965||f&&tri>=f[0]&&tri<=f[1])&&
   p.some(([x,y,z,,,,r,g,b])=>id==='jade'?y>1.575&&r<.15&&b>g&&g>r:id==='malik'?y>1.626&&r<.16&&b>r*1.18:
    isFringe(id,y,z,r,g,b));
  const hairTips=id==='jade'&&((inRange(tri,2494,2510)||inRange(tri,2667,2707)||inRange(tri,2845,2918)))&&
   p.every(([x,y,z])=>y>1.651&&z>.058)&&p.some(([x,y,z])=>z>.132&&y>1.682)||
   id==='malik'&&((inRange(tri,1656,1672)||inRange(tri,1728,1766)))&&
   p.every(([x,y,z])=>x<-.030&&y>1.602&&z>.047)&&p.some(([x,y,z])=>z>.097)||
   id==='axel'&&(inRange(tri,4859,4866)||inRange(tri,4905,4915)||inRange(tri,5025,5037)||inRange(tri,5075,5090))&&
   p.every(([x,y,z])=>y>1.679&&z>.053)&&p.some(([x,y,z])=>z>.13);
  const collar=id==='freya'&&(inRange(tri,820,881)||inRange(tri,1140,1199)||inRange(tri,2614,2619))
   &&p.every(([,y])=>y>1.482&&y<1.66)&&p.some(([x,y,z,,,,r,g,b])=>r>.69&&g>r*.85&&b>g*.84);
  const lowerMask=lowerMaskPanel(id,tri,p);
  const hat=id==='vega'&&(tri>=990&&tri<=1165||tri>=3980&&tri<=4055)&&
   p.every(([x,y,z])=>y>1.659)&&(p.some(([x,y,z,,,,r,g,b])=>g>r*.82&&b>g*.86)||p.some(([x,y,z])=>z>.168));
  for(let k=0;k<3;k++){
   const [x,y,z,nx,ny,nz,r,g,b]=p[k],a=Math.abs(x),strand=fiber(x,y,z),rgb=[r,g,b];
   if(collar&&r>.61&&g>r*.84&&b>g*.78){
    paint.set(i+k,mix([.144,.290,.517],[.252,.455,.716],.36+.30*Math.max(0,ny)+.22*strand));
   }
   if(id==='sacha'&&sachaFringe.has(tri)&&y>1.675&&z>.075)
    paint.set(i+k,mix([.056,.048,.050],[.110,.090,.093],strand*.48+.18));
   if(id==='kian'&&kianForelock.has(tri)&&y>1.675&&z>.053)
    paint.set(i+k,mix([.159,.088,.053],[.283,.177,.109],strand*.57+.17));
   if(hairTips||hairPanel&&(id==='jade'?y>1.569:id==='malik'?y>1.603&&(z>.015||a>.062):y>1.665&&z>.041)){
    const color=id==='jade'?[.164,.213,.265]:id==='malik'?[.11,.151,.206]:f[2];
    const shaded=color.map(c=>c*(.76+.48*strand+.13*Math.max(0,ny)));
    paint.set(i+k,mix(rgb,shaded,id==='jade'||id==='malik'?.96:.92));
   }
   if(lowerMask||id==='nils'&&nilsVisorTrim.has(tri)&&y>1.675&&y<1.792){
    const q=id==='nils'?[[.145,.295,.465],[.254,.421,.629]]:[[.052,.225,.302],[.115,.364,.435]];
    paint.set(i+k,mix(q[0],q[1],.22+.27*Math.max(0,ny)+.18*Math.abs(nx)));
   }
   if(id==='nils'&&nilsLightEdge.has(tri)&&(y>1.68||lowerMask)){
    paint.set(i+k,mix([.167,.334,.519],[.245,.453,.668],.27+.29*Math.max(0,ny)+.16*strand));
   }
   if(id==='nils'&&nilsFringe.has(tri)&&r>g*1.22&&y>1.683&&y<1.706){
    paint.set(i+k,mix([.055,.078,.105],[.119,.149,.184],strand*.55));
   }
   if(hat)paint.set(i+k,mix([.263,.238,.222],[.369,.331,.296],.32+.23*strand+.32*Math.max(0,ny)));
   if(id==='axel'&&(axelMoustache.has(tri)||axelJaw.has(tri))){
    const chin=axelJaw.has(tri),grain=.13+.70*strand+.14*Math.max(0,ny);
    paint.set(i+k,mix(chin?[.045,.061,.084]:[.060,.078,.101],chin?[.151,.189,.228]:[.173,.212,.253],grain));
   }
   if(id==='kael'&&(tri>=1847&&tri<1929||[936,937,955,956,995,996,1014,1015,1954,1955,1958,1959,1962,1963,1966,1967].includes(tri))&&y<1.635&&y>1.522&&a<.096&&z>.041){
    const lip=[1864,1865,1866,1874,1875,1876,1912,1913,1914,1922,1923,1924].includes(tri);
    const deep=mix([.070,.035,.022],[.197,.116,.071],.20+.63*strand+.13*Math.max(0,ny));
    const lips=lip?(1-ramp(.012,.032,a))*ramp(1.565,1.575,y)*(1-ramp(1.589,1.598,y)):0;
    const beardTone=mix(deep,[.274,.136,.105],lips*.32);
    const softness=[955,956,1014,1015].includes(tri)?1-ramp(1.594,1.633,y):1;
    paint.set(i+k,mix(rgb,beardTone,softness));
   }
   if(id==='remy'&&remyGoatee.has(tri)){
    paint.set(i+k,mix([.080,.051,.038],[.211,.147,.106],.18+.64*strand+.14*Math.max(0,ny)));
   }
   if(id==='leon'&&(leonWhiskers.has(tri)||tri>=2033&&tri<2240&&y>1.510&&y<1.581&&a<.090&&z>.037&&g>=r*.72)){
    const wisps=leonWhiskers.has(tri)?1:ramp(.040,.101,z)*(1-ramp(.068,.092,a))*(1-ramp(1.571,1.585,y));
    if(wisps>.08)paint.set(i+k,mix(rgb,mix([.84,.865,.905],[.998,1,1],strand),wisps*.995));
   }
   if(id==='orion'&&orionGoatee.has(tri)){
    const gain=.44+.38*strand+.16*ramp(1.546,1.581,y);
    paint.set(i+k,mix([.63,.682,.75],[.91,.932,.957],gain));
   }
   if(id==='ilan'&&tri>=1744&&tri<=1763&&a<.049&&y>1.594&&y<1.627&&z>.085){
    paint.set(i+k,mix([.39,.44,.525],[.73,.77,.825],strand*.64+.17));
   }
  }
 }
 return paint.size?paint:null;
}
