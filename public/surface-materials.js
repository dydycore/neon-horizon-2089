/**
 * Deterministic, world-anchored finishes for the custom renderer, not PBR.
 * IDs 8–13 are opaque: existing emission, glass, wood and cloth IDs stay intact.
 * No textures, requests, time, player text, saves, or per-pixel allocations.
 *
 * CPU: surfaceMaterialModulation(kind, worldU, worldV, reciprocalCameraDepth).
 * GLSL: insert SURFACE_MATERIAL_GLSL before main; multiply lit RGB by
 * surfaceMaterialModulation(vM, uv, dis) in the separate 8–13 branch.
 * CPU depth approximates GPU radial distance; the pattern formula is identical.
 */
export const SURFACE_MATERIALS=Object.freeze({sinteredCeramic:8,brushedMetal:9,bioComposite:10,inlaidCeramic:11,enamelFins:12,wovenLuggage:13});
export const GARMENT_MATERIALS=Object.freeze({cotton:23,velvet:24,metal:25,technical:26,satin:31});
export const STREET_SURFACE_MATERIALS=Object.freeze({asphalt:-3,stonePaving:18,streetBrick:19,streetConcrete:20});
export const SURFACE_MODULATION_RANGE=Object.freeze([.88,1.05]);

const smSmooth=(lo,hi,value)=>{const t=Math.max(0,Math.min(1,(value-lo)/(hi-lo)));return t*t*(3-2*t);};
const smWave=value=>{const t=1-Math.abs(2*(value-Math.floor(value))-1);return t*t*(3-2*t);};

/** Smooth reciprocal-depth fades avoid a visible band at the fallback cutoff. */
export function surfaceMaterialModulation(kind,u,v,q){
 if(kind===41&&Number.isFinite(u)&&Number.isFinite(v)&&Number.isFinite(q)){
  const a=Math.abs(u),fork=v-(.272-.20*a),gate=smSmooth(.025,.038,a)*(1-smSmooth(.098,.122,a));
  const upper=gate*((1-smSmooth(.0025,.006,Math.abs(fork)))+.63*(1-smSmooth(.0015,.0045,Math.abs(fork+.012))));
  const diamond=1-smSmooth(.68,1.05,a/.014+Math.abs(v-.308)/.015);
  const chin=(1-smSmooth(.005,.016,Math.abs(a-.075)))*(1-smSmooth(.002,.006,Math.abs(v-.091-.12*(a-.075))));
  return 1-Math.min(1,Math.max(upper,diamond,.78*chin))*smSmooth(.065,.35,q);
 }
 if((!Number.isInteger(kind)||(kind<8||kind>13)&&kind!==-3&&(kind<18||kind>20)&&(kind<23||kind>31)&&(kind<33||kind>40))||!Number.isFinite(u)||!Number.isFinite(v)||!Number.isFinite(q)||q<=.04||Math.abs(u)>1048576||Math.abs(v)>1048576)return 1;
 return surfaceMaterialGain(kind,u,v,q);
}

function surfaceMaterialGain(kind,u,v,q){
 const broad=smSmooth(.04,.2,q),fine=smSmooth(.125,.5,q);
 let delta=0;
 if(kind===8){
  // Staggered 1.11 m x .56 m sintered plates, with soft inset joints.
  const row=Math.floor(v*1.8),fu=u*.9+row*.5,fx=fu-Math.floor(fu),fy=v*1.8-Math.floor(v*1.8);
  const edge=Math.min(Math.min(fx,1-fx)/.9,Math.min(fy,1-fy)/1.8);
  const joint=1-smSmooth(.012,.05,edge),shoulder=1-smSmooth(.05,.11,edge);
  delta=(-.11*joint+.018*shoulder)*broad+(smWave(u*5.1+v*3.7)-.5)*.012*fine;
 }else if(kind===9){
  // Broad satin bands survive mid-distance; shallow brushing fades by 8 m.
  const band=smWave(u*.65+v*.075),brush=smWave(v*9+smWave(u*.35)*.18);
  delta=(band-.5)*.036*broad+(brush-.5)*.044*fine;
 }else if(kind===10){
  // Cross-laid fibers: soft diagonals with visibly different orientation/scale.
  const strand=smWave(u*3.2+v*.72),crossFiber=smWave(v*2.1-u*.43),bundle=smWave(u*.43+v*.18);
  delta=(bundle-.5)*.042*broad+((strand-.5)*.052+(crossFiber-.5)*.024)*fine;
 }
 if(kind===11){
  const row=Math.floor(v*1.35),a=u*.68+(row-Math.floor(row/2)*2)*.5,fx=a-Math.floor(a),fy=v*1.35-row;
  const edge=Math.min(Math.min(fx,1-fx)/.68,Math.min(fy,1-fy)/1.35);
  delta=(-.105*(1-smSmooth(.009,.047,edge))+.045*(smWave(u*.37+v*.48)-.5))*broad;
  delta+=(smWave(u*18+v*13)-.5)*.035*fine;
 }else if(kind===12){
  delta=(.095*(smWave(u*7.5)-.52)+.037*(smWave(v*.85)-.5))*broad;
  delta+=(smWave(v*21+u*3)-.5)*.022*fine;
 }else if(kind===-3||kind===18){
  // Mineral specks at ankle distance, non-directional wear in middle distance.
  // There are no new inlaid joints or drawn stripes.
  const weather=smWave(u*.71+smWave(v*.58)*.94)*smWave(v*.43+smWave(u*.37)*.84);
  const aggregate=smWave(u*17+smWave(v*8.9)*1.3)*smWave(v*23.7+smWave(u*11.2)*1.1);
  const pore=smWave((u-v)*.98+smWave(v*.70)) * smWave((v+u)*1.45);
  delta=(weather-.36)*(kind===-3?.065:.074)*broad+((aggregate-.34)*(kind===-3?.176:.119)+(pore-.34)*.035)*fine;
 }else if(kind===19){
  const row=Math.floor(v*5.7),x=u*2.65+(row&1)*.5,f=x-Math.floor(x),h=v*5.7-row;
  const edge=Math.min(Math.min(f,1-f)/2.65,Math.min(h,1-h)/5.7);
  const bond=1-smSmooth(.004,.019,edge);
  delta=broad*((smWave(Math.floor(x)*1.37+row*.63)-.5)*.09+bond*.08)+(smWave(u*16+v*18)-.5)*.046*fine;
 }else if(kind===20){
  const form=Math.min(Math.abs(u*.60-Math.round(u*.60))/.60,Math.abs(v*.43-Math.round(v*.43))/.43);
  const damp=smWave(u*1.31+smWave(v*.38)*.38)*smWave(v*.37+u*.12);
  const vents=smWave(u*5.8+smWave(v*.25)*.64);
  delta=broad*((smWave(u*.78+v*.24)-.5)*.068-.094*(1-smSmooth(.008,.047,form))-.072*damp)+(smWave(u*25+v*18)*vents-.25)*.068*fine;
 }else if(kind===13){
  delta=(smWave(u*3.1+v*.4)-.5)*.075*broad;
  delta+=(smWave(u*36)*smWave(v*32)-.33)*.11*fine;
 }
 if(kind>=27&&kind<=30){
  const shape=kind-27,half=shape===0?.034:shape===1?.042:shape===2?.039:.048,x=u/half;
  const extent=Math.max(0,1-x*x),curve=.002+shape*.0004+(.003+shape*.0021)*x*x+(shape===2?.003*x:0);
  const taper=1-smSmooth(.77,1.04,Math.abs(x)),lift=smSmooth(.19,.57,q);
  const lip=(1-smSmooth(.0018,shape===0?.006:.009,Math.abs(v-curve)))*extent;
  const line=(1-smSmooth(.001,.0033,Math.abs(v-curve)))*.15;
  return 1-taper*lift*(.29*lip+line);
 }
 // Face-sized UVs. Separate chroma and relief so the nose shadow cannot
 // inherit the beard colour. Kinds 37–40 are sampling channels, not meshes.
 if(kind>=33&&kind<=40){
  const k=(kind-33)%4,f=smSmooth(.16,.59,q),a=Math.abs(u);
  if(kind>=37){
   const nose=(1-smSmooth(.008,.023,a))*(1-smSmooth(.002,.011,Math.abs(v-(.037+k*.0006))));
   const chin=(1-smSmooth(.013,.038,a))*(1-smSmooth(.002,.012,Math.abs(v+.014)));
   return 1-f*(.137*nose+.097*chin);
  }
  const top=.023+k*.00055-.0035*(a/.040)**2;
  const body=smSmooth(.001,.005,a)*(1-smSmooth(.027+k*.001,.040+k*.001,a));
  const thickness=1-smSmooth(.001,.0062+k*.00045,Math.abs(v-top));
  const strands=.70+.30*smWave(u*860+v*240+smWave(u*68)*.25);
  return 1-f*body*thickness*strands*smSmooth(.0155,.0185,v);
 }
 if(kind===31)return 1+(smWave(u*3.73+v*1.16+smWave(v*2.21-u*.67)*.41)-.5)*.034*smSmooth(.12,.62,q);
 // Fine detail uses the rest-space coordinate, so the grain follows the garment.
 if(kind>=23&&kind<=26){
  const cloth=smSmooth(.12,.62,q),micro=smSmooth(.24,.88,q);
  const folds=smWave(u*3.73+v*1.16+smWave(v*2.21-u*.67)*.41);
  const nap=smWave(u*37.69+v*9.31+smWave(v*21.37+u*14.86)*2.18);
  const fibers=smWave(v*63.13-u*11.17+smWave(u*35.79+v*23.13)*2.13);
  const fleck=smWave(u*56.41+v*27.23+smWave(u*22.2-v*17.3)*1.24);
  const slub=smWave(v*34.6+u*9.17+smWave(v*10.43-u*20.2)*.86);
  if(kind===23)delta=(folds-.5)*.030*cloth+((nap-.5)*.050+(fibers-.5)*.026+(fleck-.5)*.046+(slub-.5)*.022)*micro;
  else if(kind===24)delta=(folds-.42)*.075*cloth+((nap-.51)*.042+(fibers-.50)*.023+(slub-.50)*.038)*micro;
  else if(kind===25)delta=(folds-.48)*.058*cloth+(smWave(v*51.7+smWave(u*3.79)*.35)-.5)*.15*micro;
  else delta=(folds-.48)*.038*cloth+(smWave(v*28.3+u*47.17+smWave(v*29.33-u*16.18)*1.66)-.5)*.052*micro+(fleck-.5)*.034*micro;
 }
 return Math.max(kind>=23?.81:.88,Math.min(kind>=23?1.19:1.05,1+delta));
}

/** A local floor light field, baked analytically into the arrival ceramic. */
export function arrivalCeramicPool(u,v){
 const rx=u-.76,rz=v+2.95,dx=u+2.14,dz=v+1.9;
 const pool=.66/(1+rx*rx*.88+rz*rz*.47);
 const shadow=.23*Math.max(0,1-dx*dx*.57-dz*dz*2.7);
 return pool-shadow;
}

export function streetWetGlow(u,v){
 const curb=Math.max(0,1-Math.abs(Math.abs(u)-7.4)*.24);
 const pool=smWave(v*.37+smWave(u*.72)*.75);
 const reflection=smWave(u*.62+v*.14)*smWave(v*1.9+u*.19);
 return curb*pool*reflection;
}

// GLSL ES 1.00: scalar arithmetic only. No derivatives, bitwise ops, textures,
// trigonometry, dynamic loops, extensions, new uniforms, or random hashes.
export const SURFACE_MATERIAL_GLSL=`
float smSmooth(float lo,float hi,float value){float t=clamp((value-lo)/(hi-lo),0.,1.);return t*t*(3.-2.*t);}
float smWave(float value){float t=1.-abs(2.*(value-floor(value))-1.);return t*t*(3.-2.*t);}
float streetWetGlow(float u,float v){
 float curb=max(0.,1.-abs(abs(u)-7.4)*.24);
 float pool=smWave(v*.37+smWave(u*.72)*.75);
 float reflection=smWave(u*.62+v*.14)*smWave(v*1.9+u*.19);
 return curb*pool*reflection;
}
float surfaceMaterialGain(float kind,float u,float v,float q){
 float broad=smSmooth(.04,.2,q),fine=smSmooth(.125,.5,q);
 if(kind==41.){
  float a=abs(u),fork=v-(.272-.20*a),gate=smSmooth(.025,.038,a)*(1.-smSmooth(.098,.122,a));
  float upper=gate*((1.-smSmooth(.0025,.006,abs(fork)))+.63*(1.-smSmooth(.0015,.0045,abs(fork+.012))));
  float diamond=1.-smSmooth(.68,1.05,a/.014+abs(v-.308)/.015);
  float chin=(1.-smSmooth(.005,.016,abs(a-.075)))*(1.-smSmooth(.002,.006,abs(v-.091-.12*(a-.075))));
  return 1.-min(1.,max(upper,max(diamond,.78*chin)))*smSmooth(.065,.35,q);
 }
 float delta=0.;
 if(kind==8.){
  float row=floor(v*1.8),fu=u*.9+row*.5,fx=fu-floor(fu),fy=v*1.8-floor(v*1.8);
  float edge=min(min(fx,1.-fx)/.9,min(fy,1.-fy)/1.8);
  float joint=1.-smSmooth(.012,.05,edge),shoulder=1.-smSmooth(.05,.11,edge);
  delta=(-.11*joint+.018*shoulder)*broad+(smWave(u*5.1+v*3.7)-.5)*.012*fine;
 }else if(kind==9.){
  float band=smWave(u*.65+v*.075),brush=smWave(v*9.+smWave(u*.35)*.18);
  delta=(band-.5)*.036*broad+(brush-.5)*.044*fine;
 }else if(kind==10.){
  float strand=smWave(u*3.2+v*.72),crossFiber=smWave(v*2.1-u*.43),bundle=smWave(u*.43+v*.18);
  delta=(bundle-.5)*.042*broad+((strand-.5)*.052+(crossFiber-.5)*.024)*fine;
 }
 if(kind==11.){
  float row=floor(v*1.35),a=u*.68+mod(row,2.)*.5,fx=a-floor(a),fy=v*1.35-row;
  float edge=min(min(fx,1.-fx)/.68,min(fy,1.-fy)/1.35);
  delta=(-.105*(1.-smSmooth(.009,.047,edge))+.045*(smWave(u*.37+v*.48)-.5))*broad;
  delta+=(smWave(u*18.+v*13.)-.5)*.035*fine;
 }else if(kind==12.){
  delta=(.095*(smWave(u*7.5)-.52)+.037*(smWave(v*.85)-.5))*broad;
  delta+=(smWave(v*21.+u*3.)-.5)*.022*fine;
 }else if(kind==-3.||kind==18.){
  float weather=smWave(u*.71+smWave(v*.58)*.94)*smWave(v*.43+smWave(u*.37)*.84);
  float aggregate=smWave(u*17.+smWave(v*8.9)*1.3)*smWave(v*23.7+smWave(u*11.2)*1.1);
  float pore=smWave((u-v)*.98+smWave(v*.70))*smWave((v+u)*1.45);
  delta=(weather-.36)*(kind==-3.?.065:.074)*broad+((aggregate-.34)*(kind==-3.?.176:.119)+(pore-.34)*.035)*fine;
 }else if(kind==19.){
  float row=floor(v*5.7),x=u*2.65+mod(row,2.)*.5,f=x-floor(x),h=v*5.7-row;
  float edge=min(min(f,1.-f)/2.65,min(h,1.-h)/5.7);
  float bond=1.-smSmooth(.004,.019,edge);
  delta=broad*((smWave(floor(x)*1.37+row*.63)-.5)*.09+bond*.08)+(smWave(u*16.+v*18.)-.5)*.046*fine;
 }else if(kind==20.){
  float form=min(abs(u*.60-floor(u*.60+.5))/.60,abs(v*.43-floor(v*.43+.5))/.43);
  float damp=smWave(u*1.31+smWave(v*.38)*.38)*smWave(v*.37+u*.12);
  float vents=smWave(u*5.8+smWave(v*.25)*.64);
  delta=broad*((smWave(u*.78+v*.24)-.5)*.068-.094*(1.-smSmooth(.008,.047,form))-.072*damp)+(smWave(u*25.+v*18.)*vents-.25)*.068*fine;
 }else if(kind==13.){
  delta=(smWave(u*3.1+v*.4)-.5)*.075*broad;
  delta+=(smWave(u*36.)*smWave(v*32.)-.33)*.11*fine;
 }
 if(kind>=27.&&kind<=30.){
  float shape=kind-27.,halfWidth=shape==0.?.034:shape==1.?.042:shape==2.?.039:.048,x=u/halfWidth;
  float extent=max(0.,1.-x*x),curve=.002+shape*.0004+(.003+shape*.0021)*x*x+(shape==2.?.003*x:0.);
  float taper=1.-smSmooth(.77,1.04,abs(x)),lift=smSmooth(.19,.57,q);
  float lip=(1.-smSmooth(.0018,shape==0.?.006:.009,abs(v-curve)))*extent;
  float line=(1.-smSmooth(.001,.0033,abs(v-curve)))*.15;
  return 1.-taper*lift*(.29*lip+line);
 }
 if(kind>=33.&&kind<=40.){
  float k=mod(kind-33.,4.),f=smSmooth(.16,.59,q),a=abs(u);
  if(kind>=37.){
   float nose=(1.-smSmooth(.008,.023,a))*(1.-smSmooth(.002,.011,abs(v-(.037+k*.0006))));
   float chin=(1.-smSmooth(.013,.038,a))*(1.-smSmooth(.002,.012,abs(v+.014)));
   return 1.-f*(.137*nose+.097*chin);
  }
  float edge=a/.040,top=.023+k*.00055-.0035*edge*edge;
  float body=smSmooth(.001,.005,a)*(1.-smSmooth(.027+k*.001,.040+k*.001,a));
  float thickness=1.-smSmooth(.001,.0062+k*.00045,abs(v-top));
  float strands=.70+.30*smWave(u*860.+v*240.+smWave(u*68.)*.25);
  return 1.-f*body*thickness*strands*smSmooth(.0155,.0185,v);
 }
 if(kind==31.)return 1.+(smWave(u*3.73+v*1.16+smWave(v*2.21-u*.67)*.41)-.5)*.034*smSmooth(.12,.62,q);
 if(kind>=23.&&kind<=26.){
  float cloth=smSmooth(.12,.62,q),micro=smSmooth(.24,.88,q);
  float folds=smWave(u*3.73+v*1.16+smWave(v*2.21-u*.67)*.41);
  float nap=smWave(u*37.69+v*9.31+smWave(v*21.37+u*14.86)*2.18);
  float fibers=smWave(v*63.13-u*11.17+smWave(u*35.79+v*23.13)*2.13);
  float fleck=smWave(u*56.41+v*27.23+smWave(u*22.2-v*17.3)*1.24);
  float slub=smWave(v*34.6+u*9.17+smWave(v*10.43-u*20.2)*.86);
  if(kind==23.)delta=(folds-.5)*.030*cloth+((nap-.5)*.050+(fibers-.5)*.026+(fleck-.5)*.046+(slub-.5)*.022)*micro;
  else if(kind==24.)delta=(folds-.42)*.075*cloth+((nap-.51)*.042+(fibers-.50)*.023+(slub-.50)*.038)*micro;
  else if(kind==25.)delta=(folds-.48)*.058*cloth+(smWave(v*51.7+smWave(u*3.79)*.35)-.5)*.15*micro;
  else delta=(folds-.48)*.038*cloth+(smWave(v*28.3+u*47.17+smWave(v*29.33-u*16.18)*1.66)-.5)*.052*micro+(fleck-.5)*.034*micro;
 }
 return clamp(1.+delta,kind>=23.?.81:.88,kind>=23.?1.19:1.05);
}
float arrivalCeramicPool(vec2 uv){
 vec2 r=uv-vec2(.76,-2.95),d=uv-vec2(-2.14,-1.9);
 float pool=.66/(1.+dot(r*r,vec2(.88,.47)));
 float shadow=.23*max(0.,1.-dot(d*d,vec2(.57,2.7)));
 return pool-shadow;
}
float surfaceMaterialModulation(float kind,vec2 uv,float cameraDistance){
 if(((kind<8.||kind>13.)&&kind!=-3.&&(kind<18.||kind>20.)&&(kind<23.||kind>31.)&&kind!=41.)||cameraDistance>=25.)return 1.;
 return surfaceMaterialGain(kind,uv.x,uv.y,1./max(cameraDistance,.001));
}
`;
