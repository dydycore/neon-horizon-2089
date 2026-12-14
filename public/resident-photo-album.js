// The album accepts only a developed image from the held world camera. The
// photopass renders WebGL geometry, never the desktop, DOM, messages or media.
export const DIEGO_PHOTO_WIDTH=320,DIEGO_PHOTO_HEIGHT=180;
const maxData=55000,maxPhotos=6,maxMinute=1e8,maxBuilding=/^building-[a-z0-9-]{1,48}$/;
const prefix='data:image/jpeg;base64,';
const minuteOK=v=>Number.isInteger(v)&&v>=0&&v<=maxMinute;
const keys=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===k;
const validVenue=v=>v==='galerie';
const idOf=(minute,buildingId)=>'diego-'+minute+'-'+buildingId;
export function validDiegoJPEG(url){
 if(typeof url!=='string'||url.length>maxData||!url.startsWith(prefix))return false;
 const body=url.slice(prefix.length);
 if(body.length<128||body.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(body))return false;
 try{
  const bytes=atob(body),b=i=>bytes.charCodeAt(i);
  if(b(0)!==255||b(1)!==216||b(bytes.length-2)!==255||b(bytes.length-1)!==217)return false;
  let i=2,dimensions=false;
  while(i+4<bytes.length){
   if(b(i++)!==255)return false;
   while(b(i)===255)i++;
   const marker=b(i++),len=b(i)*256+b(i+1);
   if(len<2||i+len>=bytes.length)return false;
   if([192,193,194].includes(marker)){
    if(dimensions||len<11||b(i+2)!==8||b(i+3)*256+b(i+4)!==DIEGO_PHOTO_HEIGHT||
      b(i+5)*256+b(i+6)!==DIEGO_PHOTO_WIDTH||![1,3].includes(b(i+7)))return false;
    dimensions=true;
   }
   if(marker===218)return dimensions&&bytes.length-(i+len)>64;
   i+=len;
  }
 }catch{}
 return false;
}
const eligible=(actor,location,minute)=>
 minuteOK(minute)&&actor?.id==='diego'&&actor.photoPose===true&&!actor.walking&&!actor.held&&!actor.busy&&!actor.sleeping&&
 !actor.route?.length&&actor.motionPhase==='active'&&actor.plan?.place===location?.venueId&&actor.plan.kind==='work'&&
 location?.type==='venue'&&validVenue(location.venueId)&&maxBuilding.test(location.buildingId)&&[actor.x,actor.z,actor.heading].every(Number.isFinite);
export function diegoPhotoCamera(actor,location,minute){
 if(!eligible(actor,location,minute))return null;
 const {x,z,heading}=actor,yaw=Math.PI-heading;
 return {eye:[x+.34*Math.sin(heading),1.56,z+.34*Math.cos(heading)],yaw,pitch:-.08,venueId:location.venueId,buildingId:location.buildingId};
}
function usablePixels(pixels){
 const colors=new Set();let opaque=0;
 for(let j=1;j<=9;j++)for(let i=1;i<=9;i++){
  const ix=4*(Math.floor(DIEGO_PHOTO_WIDTH*i/10)+DIEGO_PHOTO_WIDTH*Math.floor(DIEGO_PHOTO_HEIGHT*j/10));
  if(pixels[ix+3]<200)continue;
  opaque++;colors.add((pixels[ix]>>4)*256+(pixels[ix+1]>>4)*16+(pixels[ix+2]>>4));
 }
 return opaque>=40&&colors.size>=4;
}
export function captureDiegoWorldPhoto(gl,{actor,location,minute,draw,makeCanvas}={}){
 const camera=diegoPhotoCamera(actor,location,minute);
 if(!gl||!camera||typeof draw!=='function'||typeof makeCanvas!=='function'||gl.isContextLost?.())return null;
 const w=DIEGO_PHOTO_WIDTH,h=DIEGO_PHOTO_HEIGHT;
 let fb,tex,depth,prior;
 try{
  prior={frame:gl.getParameter(gl.FRAMEBUFFER_BINDING),tex:gl.getParameter(gl.TEXTURE_BINDING_2D),depth:gl.getParameter(gl.RENDERBUFFER_BINDING),viewport:gl.getParameter(gl.VIEWPORT)};
  fb=gl.createFramebuffer();tex=gl.createTexture();depth=gl.createRenderbuffer();
  if(!fb||!tex||!depth)return null;
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)return null;
  gl.viewport(0,0,w,h);
  if(draw(camera,w,h)!==true||gl.getParameter(gl.FRAMEBUFFER_BINDING)!==fb)return null;
  const pixels=new Uint8Array(w*h*4);
  gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  if(!usablePixels(pixels))return null;
  const canvas=makeCanvas(w,h);if(!canvas)return null;
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d'),out=ctx?.createImageData(w,h);if(!out)return null;
  for(let y=0;y<h;y++)out.data.set(pixels.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);
  ctx.putImageData(out,0,0);
  const image=canvas.toDataURL('image/jpeg',.78);
  return validDiegoJPEG(image)?image:null;
 }catch{return null;}finally{
  if(prior){gl.bindFramebuffer(gl.FRAMEBUFFER,prior.frame);gl.viewport(...prior.viewport);gl.bindTexture(gl.TEXTURE_2D,prior.tex);gl.bindRenderbuffer(gl.RENDERBUFFER,prior.depth);}
  if(fb)gl.deleteFramebuffer(fb);if(tex)gl.deleteTexture(tex);if(depth)gl.deleteRenderbuffer(depth);
 }
}
export function captureDiegoSoftwarePhoto({actor,location,minute,draw,makeCanvas}={}){
 const camera=diegoPhotoCamera(actor,location,minute);
 if(!camera||typeof draw!=='function'||typeof makeCanvas!=='function')return null;
 try{
  const w=DIEGO_PHOTO_WIDTH,h=DIEGO_PHOTO_HEIGHT,canvas=makeCanvas();
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d'),image=ctx?.createImageData(w,h);
  if(!image||draw(camera,w,h,image.data)!==true||!usablePixels(image.data))return null;
  ctx.putImageData(image,0,0);
  const encoded=canvas.toDataURL('image/jpeg',.78);
  return validDiegoJPEG(encoded)?encoded:null;
 }catch{return null;}
}
export function validateResidentPhotoAlbum(saved){
 if(!keys(saved,'rows,version')||saved.version!==1||!Array.isArray(saved.rows)||saved.rows.length>maxPhotos)return false;
 const ids=new Set();let last=-1;
 for(const p of saved.rows){
  if(!(keys(p,'buildingId,id,image,minute,published,venue')||keys(p,'buildingId,drop,id,image,minute,published,venue')&&keys(p.drop,'at,buildingId')&&minuteOK(p.drop.at)&&p.drop.at>=p.minute&&maxBuilding.test(p.drop.buildingId)&&(!p.published||p.published.at>=p.drop.at))||!minuteOK(p.minute)||!maxBuilding.test(p.buildingId)||!validVenue(p.venue)||
    p.id!==idOf(p.minute,p.buildingId)||ids.has(p.id)||p.minute-last<1||!validDiegoJPEG(p.image)||
    !(p.published===null||keys(p.published,'at,curator,place')&&p.published.curator==='remy'&&p.published.place==='bibliotheque'&&minuteOK(p.published.at)&&p.published.at>=p.minute))return false;
  last=p.minute;ids.add(p.id);
 }
 return true;
}
const view=p=>({...p,...(p.drop?{drop:{...p.drop}}:{}),published:p.published&&{...p.published}});
export function createResidentPhotoAlbum(saved,{onTake,onDeposit}={}){
 const rows=validateResidentPhotoAlbum(saved)?saved.rows.map(view):[];let revision=0,taking=false;
 function canTake({actor,location,minute}={}){
  return eligible(actor,location,minute)&&rows.length<maxPhotos&&
   (!rows.length||minute-rows.at(-1).minute>=1440);
 }
 function take({actor,location,minute,render}={}){
  if(taking||!canTake({actor,location,minute})||typeof render!=='function')return null;
  let image;taking=true;try{image=render();}catch{return null;}finally{taking=false;}
  if(!validDiegoJPEG(image)||rows.length>=maxPhotos||rows.length&&minute-rows.at(-1).minute<1440)return null;
  const row={id:idOf(minute,location.buildingId),minute,buildingId:location.buildingId,venue:location.venueId,image,published:null};
  rows.push(row);revision++;onTake?.(view(row));return view(row);
 }
 function leaveAtTerminal(id,{minute,location,present}={}){
  const p=rows.find(r=>r.id===id);
  if(!p||p.published||p.drop||!minuteOK(minute)||minute<p.minute||location?.type!=='venue'||location.venueId!=='bibliotheque'||!maxBuilding.test(location.buildingId)||present!==true)return false;
  p.drop={at:minute,buildingId:location.buildingId};revision++;return true;
 }
 function transmitFromGallery(id,{minute,location,destination,present}={}){
  const p=rows.find(r=>r.id===id);
  if(!p||p.published||p.drop||!minuteOK(minute)||minute<p.minute+5||location?.type!=='venue'||
     location.venueId!=='galerie'||p.buildingId!==location.buildingId||!maxBuilding.test(destination)||present!==true)return false;
  // Digital transfer between the two in-world terminals. The picture is not
  // public until the recipient is there to catalogue it.
  p.drop={at:minute,buildingId:destination};revision++;return true;
 }
 function deposit(id,{minute,curator,venue,present,photographerPresent,buildingId}={}){
  const p=rows.find(r=>r.id===id);
  if(!p||p.published||!minuteOK(minute)||minute<p.minute||curator!=='remy'||venue!=='bibliotheque'||present!==true||!(photographerPresent===true||p.drop?.buildingId===buildingId&&!!p.drop&&minute>=p.drop.at))return false;
  p.published={at:minute,curator,place:venue};revision++;onDeposit?.(view(p),{photographerPresent:photographerPresent===true});return true;
 }
 return Object.freeze({canTake,take,leaveAtTerminal,transmitFromGallery,deposit,list:()=>rows.map(view),published:()=>rows.filter(p=>p.published!==null).map(view),
  read:id=>{const p=rows.find(p=>p.id===id);return p?view(p):null;},get revision(){return revision;},snapshot:()=>({version:1,rows:rows.map(view)})});
}
