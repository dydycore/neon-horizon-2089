// Source triangle ranges for the two authored brow strips of each resident.
const hairReferenceFaces=Object.freeze({
 alba:[1010,1185,895,1186],cora:[4925,4613,4634,4645],
 diego:[2198,1806,2448,1923],lila:[4075,4079,4073],
 maya:[3843,3939,3935],uma:[3663,3636],yuna:[3077,3082,3260,3264],
});
export const browFinishes=Object.freeze({
 alba:[[[730,749],[1168,1171]],[0.62,0.2,0.37]],
 anouk:[[[2510,2533]],[0.44,0.31,0.13]],
 cora:[[[4488,4511]],[0.7,0.32,0.1]],
 diego:[[[1745,1754],[1763,1772],[2435,2436],[2439,2440]],[0.64,0.29,0.09]],
 elio:[[[2326,2345],[3102,3105]],[0.48,0.51,0.57]],
 enzo:[[[5336,5355],[5798,5801]],[0.102,0.21,0.44]],
 hana:[[[5920,5943]],[0.076,0.105,0.123]],
 hugo:[[[1928,1947],[2504,2507]],[0.32,0.34,0.39]],
 ilan:[[[1194,1213],[1764,1767]],[0.52,0.55,0.59]],
 ines:[[[3636,3659]],[0.105,0.132,0.225]],
 leon:[[[2235,2258]],[.78,.82,.86]],
 lila:[[[3918,3941]],[0.67,0.31,0.09]],
 lyra:[[[612,631],[1104,1107]],[0.84,0.86,0.9]],
 malik:[[[1477,1496],[1959,1962]],[0.15,0.196,0.257]],
 maya:[[[3632,3655]],[0.68,0.28,0.085]],
 miko:[[[1138,1157],[1314,1317]],[0.11,0.32,0.48]],
 nami:[[[4854,4877]],[0.085,0.34,0.36]],
 noor:[[[2664,2683],[3272,3275]],[0.103,0.078,0.063]],
 orion:[[[1964,1983],[2530,2533]],[0.85,0.89,0.92]],
 oscar:[[[2386,2409]],[0.23,0.14,0.12]],
 remy:[[[2636,2657],[3398,3399]],[0.18,0.123,0.1]],
 romy:[[[3609,3632]],[0.135,0.35,0.52]],
 selene:[[[1306,1329]],[0.79,0.81,0.86]],
 sol:[[[3048,3067],[3202,3205]],[0.55,0.255,0.118]],
 sora:[[[1268,1287],[1560,1563]],[0.113,0.127,0.148]],
 tao:[[[3172,3191],[3748,3751]],[0.3,0.28,0.252]],
 tess:[[[3776,3799]],[0.62,0.5,0.26]],
 yuna:[[[3006,3029]],[.13,.16,.18]],
 uma:[[[3316,3339]],[0.225,0.27,0.427]],
});
export function residentBrowPigment({indices,points,weights},id){
 if(!Object.hasOwn(browFinishes,id))return null;
 const [ranges,baseTone]=browFinishes[id],out=new Map();
 const refs=hairReferenceFaces[id];
 const tone=refs?baseTone.map((_,axis)=>{
  // Sample the same authored hair pigment, not a separate generic orange/pink.
  let total=0;
  for(const tri of refs)for(let j=0;j<3;j++)total+=points[indices[tri*3+j]*10+6+axis];
  return total/(refs.length*3);
 }):baseTone;
 for(const [first,last] of ranges)for(let i=first*3;i<(last+1)*3;i++){
  const v=indices[i],j=v*10,[x,y,z]=points.subarray(j,j+3);
  if(weights[v*3]!==1||y<1.687||y>1.768||z<.035||Math.abs(x)<.007||Math.abs(x)>.168)return null;
  const grain=.91+.11*(.5+.5*Math.sin(x*168+y*49+z*22))+.045*Math.max(0,points[j+4]);
  out.set(i,tone.map(c=>c*grain));
 }
 return out;
}
