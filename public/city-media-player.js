// Deterministic media made locally from a fictional creator's bounded palette.
import {resonanceLibraryArt} from './city-player-requests.js';
const hash=s=>[...s].reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619),2166136261)>>>0;
const base={doux:[51,186,171],rythme:[238,119,87],sombre:[147,105,232],lumineux:[245,205,116]};
const lines={
 elio:'Le quai quatre est libre. Écoutez les trois notes avant de traverser.',
 lucas:'Prochain départ, Jardin des racines. Laissez descendre les voyageurs.',
 lila:'La ville avait oublié une lumière allumée. Quelqu’un y écrivait encore.',
};
const d=2*Math.PI, rate=16000;
export function makeCityAudio(row){
 const seed=hash(row.id),dur=row.format==='voice'?3:5,count=rate*dur,bytes=new ArrayBuffer(44+2*count),v=new DataView(bytes);
 function string(o,s){for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));}
 string(0,'RIFF');v.setUint32(4,36+2*count,true);string(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,2*rate,true);v.setUint16(32,2,true);v.setUint16(34,16,true);string(36,'data');v.setUint32(40,2*count,true);
 for(let i=0;i<count;i++){
  const t=i/rate,pulse=row.style==='rythme'?4:row.style==='doux'?1.7:2.5,step=Math.floor(t*pulse),pos=t*pulse-step,root=101+(seed%97)+((seed>>step)&3)*19;
  const part=row.format==='voice'?(Math.sin(t*root*d)*.6+Math.sin(t*root*d*2+.4)*.22+Math.sin(t*(430+step%3*150)*d)*.19):
   Math.sin(t*root*d)*.56+Math.sin(t*root*1.502*d)*.25+Math.sin(t*root*(row.style==='sombre'?.502:2)*d)*.16;
  const env=Math.min(t*16,1,(dur-t)*10)*Math.sin(Math.PI*pos)*Math.exp(-pos*.8);
  v.setInt16(44+2*i,Math.round(part*env*12500),true);
 }
 return bytes;
}
export const cityVoiceLine=row=>lines[row.npc]||'De nouvelles lumières s’allument sur les passerelles d’Aurora.';
function gardenStudy(ctx,row,w,h){
 ctx.save();ctx.scale(w/480,h/270);
 const sky=ctx.createLinearGradient(0,0,0,270);sky.addColorStop(0,'#14213b');sky.addColorStop(.56,'#315367');sky.addColorStop(1,'#263b45');
 ctx.fillStyle=sky;ctx.fillRect(0,0,480,270);
 ctx.fillStyle='#1e3540';for(let i=0;i<14;i++)ctx.fillRect(i*39,106-i%3*15,30,98);
 ctx.fillStyle='#314f4a';ctx.fillRect(0,172,480,98);
 ctx.fillStyle='#536169';ctx.beginPath();ctx.moveTo(205,166);ctx.lineTo(282,166);ctx.lineTo(456,270);ctx.lineTo(56,270);ctx.closePath();ctx.fill();
 const banks=[[34,177],[96,196],[323,190],[393,173]];
 for(let i=0;i<banks.length;i++){
  const [x,y]=banks[i],s=hash(row.npc+':'+i),top=y-57-s%25;
  ctx.strokeStyle='#91bac0';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+8,top);ctx.moveTo(x+62,y);ctx.lineTo(x+55,top+7);ctx.stroke();
  ctx.fillStyle=i%2?'#7ccfc2':'#e7bd87';ctx.beginPath();ctx.moveTo(x+8,top);ctx.quadraticCurveTo(x+28,top+26,x+55,top+7);ctx.lineTo(x+62,y-18);ctx.quadraticCurveTo(x+34,y-2,x,y-21);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#284951';ctx.lineWidth=1;for(let j=0;j<6;j++){
   ctx.beginPath();ctx.moveTo(x+9+j*8,top+3+j);ctx.lineTo(x+3+j*10,y-19);ctx.stroke();
  }
 }
 ctx.fillStyle='#263f38';for(let i=0;i<95;i++){const x=(i*73)%480,y=170+(i*43)%100;
  if(x<Math.max(32,200-(y-166)*1.3)||x>Math.min(460,282+(y-166)*1.55))ctx.fillRect(x,y,2+i%4,1+i%3);}
 // Public instrument's small, off-path console.
 ctx.fillStyle='#202f3d';ctx.fillRect(340,202,27,32);ctx.fillStyle='#a1d5bf';ctx.fillRect(345,206,16,6);
 ctx.fillStyle='#f0f7eb';ctx.font='600 15px sans-serif';ctx.fillText(row.title,18,27);
 ctx.fillStyle='#c4decf';ctx.font='10px monospace';ctx.fillText('AURORA  /  ILLUSTRATION DU JARDIN PUBLIC',18,250);
 ctx.restore();
}
export function cityMediaFrame(ctx,row,time,width=480,height=270){
 if(resonanceLibraryArt(row))return gardenStudy(ctx,row,width,height);
 const s=hash(row.id),rgb=base[row.style]||base.doux,color='rgb('+rgb.join(',')+')';
 ctx.fillStyle='#101b2d';ctx.fillRect(0,0,width,height);
 const glare=ctx.createLinearGradient(0,3,0,height);glare.addColorStop(0,'#111e34');glare.addColorStop(1,color);ctx.globalAlpha=.43;ctx.fillStyle=glare;ctx.fillRect(0,0,width,height);ctx.globalAlpha=1;
 const v=row.style==='rythme'?1.8:row.style==='doux'?.65:1;
 for(let i=0;i<16;i++){
  const speed=13+(i%4)*12,x=((i*77+(time*speed*v)+(s%47))%(width+125))-62,y=95+(i*41+s)%84;
  ctx.fillStyle=i%3?'#15253b':'#25364c';ctx.fillRect(x,y,11+(i%5)*7,height-y);
  ctx.fillStyle=color;for(let j=1;j<7;j++)if((i+j+s)%4!==0)ctx.fillRect(x+3,y+j*9,2+(i%4),2);
 }
 const y=height*.7+Math.cos(time*v)*12;
 ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();
 for(let i=0;i<=30;i++){const x=i*width/30,a=y-16*Math.sin(i*.31+time*v)*Math.sin(i*.08);if(i)ctx.lineTo(x,a);else ctx.moveTo(x,a);}ctx.stroke();
 ctx.fillStyle='#f0fcff';ctx.font='600 15px sans-serif';ctx.fillText(row.title||'Studio Aurora',18,28);
 ctx.fillStyle=color;ctx.font='10px monospace';ctx.fillText('AURORA  /  '+(row.format==='film'?'STUDIO EN MOUVEMENT':'PLANCHE DU STUDIO'),18,height-15);
}

// A completed delivery is not proof of a visible image. Read actual local
// backing pixels only when the center of the open canvas is in the viewport
// and hit-testing says the image is not covered by another control.
export function observeExhibitCanvas(canvas,{viewportWidth,viewportHeight,hitTest}={}){
 if(!canvas?.isConnected||typeof canvas.getBoundingClientRect!=='function'||typeof hitTest!=='function'||
  !Number.isFinite(viewportWidth)||!Number.isFinite(viewportHeight)||typeof canvas.checkVisibility==='function'&&
  !canvas.checkVisibility({opacityProperty:true,visibilityProperty:true}))return null;
 const {left,right,top,bottom}=canvas.getBoundingClientRect();
 const l=Math.max(0,left),r=Math.min(viewportWidth,right),t=Math.max(0,top),b=Math.min(viewportHeight,bottom);
 if(![left,right,top,bottom].every(Number.isFinite)||r-l<Math.max(16,(right-left)*.4)||
  b-t<Math.max(16,(bottom-top)*.4)||hitTest((l+r)/2,(t+b)/2)!==canvas)return null;
 if(!Number.isInteger(canvas.width)||!Number.isInteger(canvas.height)||canvas.width<24||canvas.height<24||
  canvas.width>640||canvas.height>480)return null;
 try{
  const ctx=canvas.getContext('2d');if(!ctx)return 'unreadable';
  const {data}=ctx.getImageData(0,0,canvas.width,canvas.height),total=canvas.width*canvas.height*4;
  if(data.length!==total)return 'unreadable';
  // Sample the actual visible portion (up to 81 small RGB reads), not a
  // precomputed renderer receipt, external source, or substituted artwork.
  const colors=new Set();
  let opaque=0;
  for(let j=1;j<=9;j++)for(let i=1;i<=9;i++){
   const px=Math.min(canvas.width-1,Math.floor((l+(r-l)*i/10-left)/(right-left)*canvas.width));
   const py=Math.min(canvas.height-1,Math.floor((t+(b-t)*j/10-top)/(bottom-top)*canvas.height));
   const k=(py*canvas.width+px)*4;
   if(data[k+3]<200)continue;
   opaque++;colors.add((data[k]>>4)*256+(data[k+1]>>4)*16+(data[k+2]>>4));
  }
  if(opaque>=12&&colors.size>=3)return 'pixels';
  return opaque===0||colors.size===1&&r-l>=(right-left)*.8&&b-t>=(bottom-top)*.8?'blank':null;
 }catch{return 'unreadable';}
}

// Export the actual displayed work, never a generated replacement or an
// archival photograph. Revalidate the specific copy both before and after
// the asynchronous PNG encoder so an old button cannot export another work.
export function exportPublicIllustration(canvas,work,{isCurrent,save,onError}={}){
 const id=work?.id,published=work?.library?.published;
 if(typeof id!=='string'||work?.format!=='image'||!Number.isInteger(published)||
    !canvas?.isConnected||typeof canvas.toBlob!=='function'||typeof save!=='function'||isCurrent?.()!==true)return false;
 const title=String(work.title||'illustration').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
  .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,72)||'illustration';
 try{
  canvas.toBlob(blob=>{
   if(!canvas.isConnected||isCurrent()!==true)return;
   if(blob?.type!=='image/png'||!blob.size){onError?.();return;}
   save(blob,title+'-aurora.png');
  },'image/png');
  return true;
 }catch{onError?.();return false;}
}
