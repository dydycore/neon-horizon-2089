import {AURORA_TEXTURE_BYTES} from './aurora-texture-data.js';

// Single tiny repeatable luminance map: RGBA = asphalt, concrete, brick, metal.
// Static material data only; the 3D renderer determines shading and shadows.
export const AURORA_TEXTURE_SIZE=128;
const size=AURORA_TEXTURE_SIZE,mask=size-1;
const texels=Uint8Array.from(AURORA_TEXTURE_BYTES,c=>c.charCodeAt(0));
export function auroraTextureBytes(){return texels.slice();}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function sample(ch,u,v){
 const x=u*size-.5,y=v*size-.5,x0=Math.floor(x),y0=Math.floor(y),f=x-x0,g=y-y0;
 const a=texels[(((y0&mask)*size)+(x0&mask))*4+ch],b=texels[(((y0&mask)*size)+((x0+1)&mask))*4+ch];
 const c=texels[((((y0+1)&mask)*size)+(x0&mask))*4+ch],d=texels[((((y0+1)&mask)*size)+((x0+1)&mask))*4+ch];
 return (a+(b-a)*f+(c-a+(d-c-b+a)*f)*g)/255;
}
export function auroraTextureGain(kind,u,v,q){
 const ch=kind===-3?0:kind===18||kind===20?1:kind===19?2:kind===9||kind===21?3:-1;
 if(ch<0||!Number.isFinite(u)||!Number.isFinite(v)||!Number.isFinite(q)||q<.047)return 1;
 const fade=clamp((q-.047)/.155,0,1),w=fade*fade*(3-2*fade);
 const uv=ch===0?.92:ch===1?.57:ch===2?1.36:.84,x=u*uv,y=v*uv*(ch===3?(kind===21?.88:1.85):1);
 const h=sample(ch,x,y),hx=sample(ch,x+1/size,y)-h,hy=sample(ch,x,y+1/size)-h;
 return clamp(1+w*((h-.5)*(ch===0?.46:ch===1?.40:ch===2?.34:.27)+hx*.30-hy*.42),.72,1.30);
}

export const AURORA_TEXTURE_GLSL=`
uniform sampler2D uAuroraAtlas;
uniform float uExteriorFinishes;
float auroraChannel(float channel, vec2 uv){
 vec4 texel=texture2D(uAuroraAtlas,uv);
 if(channel<.5)return texel.r;
 if(channel<1.5)return texel.g;
 if(channel<2.5)return texel.b;
 return texel.a;
}
vec3 auroraFinish(float mat,vec2 uv,float dis,vec3 n,vec3 view,vec3 lightDir,vec3 lampDir,float lampStrength){
 float channel=mat==-3.?0.:mat==18.||mat==20.?1.:mat==19.?2.:mat==9.||mat==21.?3.:-1.;
 if(channel<0.||dis>=22.)return vec3(1.);
 float polish=step(20.95,mat);
 float spread=channel<.5?.92:channel<1.5?.57:channel<2.5?1.36:.84;
 vec2 p=uv*spread;p.y*=channel>2.5?mix(1.85,.88,polish):1.;
 float h=auroraChannel(channel,p);
 float hx=auroraChannel(channel,p+vec2(.0078125,0.))-h,hy=auroraChannel(channel,p+vec2(0.,.0078125))-h;
 vec3 u=abs(n.y)>.6||abs(n.x)<.5?vec3(1.,0.,0.):vec3(0.,0.,1.);
 vec3 v=abs(n.y)>.6?vec3(0.,0.,1.):vec3(0.,1.,0.);
 vec3 grainNormal=normalize(n-(u*hx+v*hy)*(channel>2.5?mix(.46,.16,polish):1.60));
 float shade=(dot(grainNormal,lightDir)-dot(n,lightDir))*.68+(dot(grainNormal,lampDir)-dot(n,lampDir))*lampStrength*.65;
 float highlight=0.;
 if(channel>2.5||channel<.5){
  vec3 halfRay=normalize(view+lampDir+.0001);
  float power=channel>2.5?mix(21.,58.,polish):28.;
  highlight=pow(max(0.,dot(grainNormal,halfRay)),power)*lampStrength*(channel>2.5?mix(.18,.52,polish):.15);
 }
 float detail=(h-.5)*(channel<.5?.46:channel<1.5?.40:channel<2.5?.34:.27)+shade;
 float fade=(1.-smoothstep(5.,22.,dis))*uExteriorFinishes;
 float skyReflection=polish*.235*pow(1.-max(0.,dot(n,view)),2.);
 return vec3(clamp(1.+detail*fade,.72,1.30))+(vec3(1.,.76,.52)*highlight+vec3(.52,.78,1.)*skyReflection)*fade;
}
`;
