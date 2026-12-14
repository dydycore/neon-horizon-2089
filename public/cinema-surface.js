// The cinema state is a durable dossier, not a string inferred from a chat.
// Projection progress alone is never proof that the image reached the screen.
export const CINEMA_SURFACE=Object.freeze({id:'ecran-lucarnes',x:0,y:3.05,z:-9.397,width:12.84,height:3.31,tx:1,tz:0});
// Neither preparation, a test pattern, an external frame, nor a saved active
// row provides the changing native image used for audience activity.
export function cinemaAudienceProjection({roomId,native,live,other=false,paused=false}={}){
 if(paused)return 'unconfirmed';
 if(!native)return other?'unconfirmed':'idle';
 if(!live)return 'idle';
 const same=typeof roomId==='string'&&roomId===native.roomId&&roomId===live?.roomId&&
  native.clip?.id===live.film&&native.sequence===live.sequence&&native.attempt===live.attempts;
 return same&&live.stage==='verified'&&live.screenId===CINEMA_SURFACE.id?'playing':'unconfirmed';
}
// Fixed reviewable trial, disabled in the published base.
export const EXTERNAL_PLAYER_RETRY_TRIAL = false;
export const EXTERNAL_PLAYER_RETRY_CONTRACT = 1;
export const CINEMA_TRIAL_FIXTURE=Object.freeze({
 html:'<!doctype html><html lang="fr"><meta charset="utf-8"><title>Mire locale du cinéma</title><style>html,body{margin:0;height:100%;background:#092a34;color:#fff;font:700 16px system-ui}body{box-sizing:border-box;border:12px solid #8de0ba;display:grid;place-items:center;text-align:center}p{padding:10px}</style><p>Mire locale · Essai du lecteur<br>Aucune vidéo YouTube</p></html>'
});
// A production URL parameter alone is not enough: the whole game must
// already be in its isolated, provider-disabled QA session.
export function externalPlayerRetryTrial({qa,request}={}){
 return EXTERNAL_PLAYER_RETRY_TRIAL || (qa===true&&request==='1');
}
export function externalPlayerRetryAllowed({mounted,current,inCinema,roomId,owned,paused,trial=EXTERNAL_PLAYER_RETRY_TRIAL}={}){
 return trial===true&&!!mounted&&mounted===current&&inCinema===true&&
  typeof roomId==='string'&&roomId===mounted.roomId&&owned===true&&paused===false;
}
// Cross-origin load only confirms that a frame exists, not that media
// was accepted. A reported refusal remains a report, never a pixel proof.
export function externalScreenDiagnosis({placement,reportedRefusal=false}={}){
 if(reportedRefusal===true)return {reason:'external_media_reported',mayReplan:false};
 if(['out-of-view','too-small','occluded'].includes(placement))return {reason:'external_placement',mayReplan:false};
 if(placement==='loading')return {reason:'external_loading',mayReplan:false};
 return {reason:'external_unverified',mayReplan:placement==='accessible-unverified'};
}
const stages=['selection','waiting','playing','verified','interrupted','diagnostic','ended'];
const films=new Set(['last-tram','avenue-light','drone-dance']);
const actors=/^[a-z][a-z_-]{0,29}$/;
const room=/^building-\d{1,2}:venue:cinema$/;
export const cinemaDossierTarget=(roomId,film)=>typeof roomId==='string'&&room.test(roomId)&&films.has(film)?roomId+':'+film:null;
const validAt=n=>Number.isInteger(n)&&n>=0&&n<=100000000;
const reasons=new Set(['selected','operator','surface','source','reported','left','pause','done']);
const expectedKeys='attempts,film,firstAt,lastAt,reason,requester,roomId,sequence,stage,verifiedAt';
export function validateCinemaSurfaceSave(s){
 if(!s||s.version!==1||Object.keys(s).sort().join(',')!=='cases,version'||!Array.isArray(s.cases)||s.cases.length>12)return false;
 const seen=new Set();
 for(const r of s.cases){
  if(!r||Object.keys(r).sort().join(',')!==expectedKeys||!films.has(r.film)||!room.test(r.roomId)||!actors.test(r.requester)||!stages.includes(r.stage)||!reasons.has(r.reason)||
    !validAt(r.firstAt)||!validAt(r.lastAt)||r.lastAt<r.firstAt||!Number.isInteger(r.attempts)||r.attempts<0||r.attempts>99||
    !Number.isInteger(r.sequence)||r.sequence<1||r.sequence>1000000||r.verifiedAt!==null&&(!validAt(r.verifiedAt)||r.verifiedAt<r.firstAt||r.verifiedAt>r.lastAt)||
    ['verified','ended'].includes(r.stage)&&r.verifiedAt===null||seen.has(r.sequence))return false;
  seen.add(r.sequence);
 }
 return true;
}
export function cinemaComplaint(text){
 const s=String(text||'').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[’']/g,' ');
 if (/\b(?:je vois|on voit) (?:un |l )?ecran (?:tout )?noir\b|\becran (?:est|devient) (?:tout )?noir\b|\b(?:la projection|le (?:film|projecteur)) (?:ne )?(?:marche|fonctionne|demarre) (?:pas|pus|plus)\b(?!\s+mal\b)/.test(s))return true;
 return /ecran.{0,29}(?:vide|reste noir|n affiche|affiche rien)|\b(?:ca|sa) (?:ne )?(?:marche|fonctionne) (?:pas|pus|plus)|\b(?:je (?:ne )?vois|on (?:ne )?voit) (?:rien|pas)|\b(?:pas de film|film.{0,18}apparait pas|(?:ca|sa) (?:ne )?fait (?:toujours |encore |plus )?rien)\b/.test(s);
}
export function createCinemaSurfaceCases(saved,{onChange}={}){
 const records=validateCinemaSurfaceSave(saved)?saved.cases.map(r=>({...r})):[];
 let seq=Math.max(0,...records.map(r=>r.sequence)),live=null,revision=0;
 // Runtime render witnesses never survive a reload. Keep verified results and
 // mark only genuinely in-progress attempts interrupted; do not replay them.
 for(const r of records)if(r.stage==='playing'||r.stage==='verified'){r.stage='interrupted';r.reason='left';}
 const get=(roomId,film)=>records.findLast(r=>r.roomId===roomId&&(!film||r.film===film));
 const view=r=>r?({...r,screenId:CINEMA_SURFACE.id,operator:'hugo'}):null;
 const change=(r,stage,reason,at)=>{if(!validAt(at))return false;r.stage=stage;r.reason=reason;r.lastAt=Math.max(at,r.firstAt,r.lastAt);revision++;onChange?.(view(r));return true;};
 function select({roomId,film,requester='hugo',at}){
  if(!room.test(roomId)||!films.has(film)||!actors.test(requester)||!validAt(at))return null;
  const prev=get(roomId,film);if(prev){return view(prev);}
  const r={roomId,film,requester,firstAt:at,lastAt:at,stage:'selection',reason:'selected',attempts:0,verifiedAt:null,sequence:++seq};
  records.push(r);if(records.length>12)records.shift();change(r,'selection','selected',at);return view(r);
 }
 function prepare(input,waiting){
  const row=select(input);if(!row)return null;
  const r=get(row.roomId,row.film);
  // A diagnostic cannot be erased just because the menu says ready again.
  if(waiting&&['selection','waiting'].includes(r.stage)&&r.stage!=='waiting')change(r,'waiting','operator',input.at);
  return view(r);
 }
 function start(input){
  const row=select(input);if(!row||live)return null;
  const r=get(input.roomId,input.film);
  if(r.attempts>=99)return null;
  r.attempts++;r.verifiedAt=null;
  live={record:r,seen:null,witness:null};
  change(r,'playing','surface',input.at);
  return view(r);
 }
 function observe({roomId,screenId,sequence,attempt,visible,mediaTime,sample,sampleMask,at}){
  const r=live?.record;
  if(!r||r.roomId!==roomId||r.sequence!==sequence||r.attempts!==attempt||screenId!==CINEMA_SURFACE.id||r.stage!=='playing')return false;
  if(!visible||!Number.isFinite(mediaTime)||mediaTime<0||!Number.isInteger(sample)||!Number.isInteger(sampleMask)||sampleMask<1||sampleMask>31||!validAt(at)||at<r.lastAt){live.witness=null;return false;}
  const old=live.witness;live.witness={sample,mediaTime,sampleMask};
  if(!old||mediaTime<=old.mediaTime||mediaTime-old.mediaTime>.45||old.sampleMask!==sampleMask||old.sample===sample)return false;
  r.verifiedAt=at;change(r,'verified','surface',at);return true;
 }
 function stop(at,why='left'){
  const r=live?.record;if(!r)return null;
  live=null;
  if(why==='done')change(r,r.verifiedAt!==null?'ended':'diagnostic',r.verifiedAt!==null?'done':'surface',at);
  else change(r,'interrupted',why==='pause'?'pause':'left',at);
  return view(r);
 }
 function report(roomId,at,film=null){
  const r=!film&&live?.record.roomId===roomId?live.record:get(roomId,film);
  if(!r||!validAt(at)||at<r.lastAt)return null;
  if(live?.record===r)live=null;
  if(r.stage!=='diagnostic'||r.reason!=='reported')change(r,'diagnostic','reported',at);
  return view(r);
 }
 return {select,prepare,start,observe,stop,report,latest:(roomId,film)=>view(get(roomId,film)),live:()=>view(live?.record),list:()=>records.slice().reverse().map(view),
   get revision(){return revision;},snapshot:()=>({version:1,cases:records.map(r=>({...r}))})};
}
// Test camera extents and screen-side visibility in normalized device space.
export function cinemaQuadVisible(quad,eye,screen=CINEMA_SURFACE){
 if(!Array.isArray(quad)||quad.length!==4||!Array.isArray(eye)||eye[2]<=screen.z+.18)return false;
 if(quad.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.w<=.18))return false;
 const xs=quad.map(p=>p.x),ys=quad.map(p=>p.y);
 const width=Math.min(1,Math.max(...xs))-Math.max(-1,Math.min(...xs));
 const height=Math.min(1,Math.max(...ys))-Math.max(-1,Math.min(...ys));
 return width>=.025&&height>=.025;
}
// Existing colliders are furniture rectangles; chairs are short and only
// block rays inside their footprints and lower than the top of their backs.
export function cinemaSightClear(eye,screen,colliders=[]){
 const dx=screen.x-eye[0],dz=screen.z-eye[2],dy=screen.y-eye[1];
 for(const b of colliders){
  if(![b.x,b.z,b.w,b.d].every(Number.isFinite))continue;
  let lo=.015,hi=.985;
  for(const [o,d,c,r] of [[eye[0],dx,b.x,b.w/2],[eye[2],dz,b.z,b.d/2]]){
   if(Math.abs(d)<1e-6){if(Math.abs(o-c)>r){lo=1;break;}continue;}
   const a=(c-r-o)/d,z=(c+r-o)/d;
   lo=Math.max(lo,Math.min(a,z));hi=Math.min(hi,Math.max(a,z));
  }
  if(lo<=hi&&Math.min(eye[1]+dy*lo,eye[1]+dy*hi)<(b.height??1.52))return false;
 }
 return true;
}

// Map a pixel rectangle to the projected world-space quad. CSS matrix3d
// uses column-major storage and a perspective divisor in its last row.
export function cinemaScreenTransform(quad,sourceWidth,sourceHeight){
 if(!Array.isArray(quad)||quad.length!==4||quad.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y))||sourceWidth<=0||sourceHeight<=0)return null;
 const [a,b,c,d]=quad;
 const diffX=a.x-b.x+c.x-d.x,diffY=a.y-b.y+c.y-d.y;
 const m=b.x-c.x,n=d.x-c.x,p=b.y-c.y,q=d.y-c.y,det=m*q-n*p;
 if(Math.abs(det)<.001)return null;
 const g=(diffX*q-n*diffY)/det,h=(m*diffY-diffX*p)/det;
 if(1+g<.05||1+h<.05||1+g+h<.05)return null;
 const sx=(b.x-a.x+g*b.x)/sourceWidth,sy=(b.y-a.y+g*b.y)/sourceWidth;
 const tx=(d.x-a.x+h*d.x)/sourceHeight,ty=(d.y-a.y+h*d.y)/sourceHeight;
 return [sx,sy,0,g/sourceWidth, tx,ty,0,h/sourceHeight, 0,0,1,0, a.x,a.y,0,1];
}

// CSS coordinates after perspective, not the nominal iframe dimensions.
// An offscreen or undersized surface is never a usable external player.
// Keep room for the title and the separate buttons in the modal.
export function externalCinemaPanelSize(viewport){
 if(!Number.isFinite(viewport?.width)||!Number.isFinite(viewport?.height))return null;
 const width=Math.floor(Math.min(640,viewport.width-56));
 const height=Math.floor(Math.min(360,Math.max(200,width*9/16),viewport.height-188));
 return width>=200&&height>=200?{width,height}:null;
}
export function externalCinemaGeometry(matrix,viewport){
 if(!Array.isArray(matrix)||matrix.length!==16||matrix.some(n=>!Number.isFinite(n)))return {status:'out-of-view'};
 if(!Number.isFinite(viewport?.width)||!Number.isFinite(viewport?.height))return {status:'unmeasured'};
 const point=(u,v)=>{
  const x=u*640,y=v*360,scale=matrix[3]*x+matrix[7]*y+matrix[15];
  return scale>.05?{x:(matrix[0]*x+matrix[4]*y+matrix[12])/scale,y:(matrix[1]*x+matrix[5]*y+matrix[13])/scale}:null;
 };
 const q=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>point(u,v));
 if(q.some(p=>!p||p.x<0||p.y<0||p.x>viewport.width||p.y>viewport.height))return {status:'out-of-view'};
 // Compare the perpendicular screen spans; long slanted edges alone are
 // not enough to make a very thin trapezoid readable.
 const distance=(p,a,b)=>Math.abs((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x))/Math.hypot(b.x-a.x,b.y-a.y);
 for(let i=0;i<4;i++){
  const span=Math.min(distance(q[(i+2)%4],q[i],q[(i+1)%4]),distance(q[(i+3)%4],q[i],q[(i+1)%4]));
  if(!Number.isFinite(span)||span<200-.000001)return {status:'too-small'};
 }
 return {status:'fits',point};
}
// A load event and hit tests still say nothing about the video image.
export function externalCinemaPlacement({sameRoom,loaded,frame,matrix,viewport,atPoint}={}){
 if(sameRoom!==true||!frame)return 'inactive';
 const geometry=externalCinemaGeometry(matrix,viewport);
 if(geometry.status!=='fits')return geometry.status;
 if(!loaded)return 'loading';
 if(typeof atPoint!=='function')return 'unmeasured';
 // Check the lower corners and edge bands where actual controls live, not
 // just a few successful clicks in the centre of the player.
 for(const u of [.025,.25,.5,.75,.975])for(const v of [.025,.25,.5,.75,.975]){
  const p=geometry.point(u,v);
  if(!p||atPoint(p.x,p.y)!==frame)return 'occluded';
 }
 return 'accessible-unverified';
}

// The built-in test pattern uses the same physical screen as a film but a
// separate evidence path. It can never mark a film or external video played.
export const CINEMA_CHECK_PALETTES=Object.freeze([
 Object.freeze([32,204,122]),Object.freeze([219,90,194])
]);
export function createCinemaPatternCheck(roomId){
 if(!room.test(roomId))return null;
 let firstMask=0,result=null;
 function observe(phase,samples){
  if(result||!Array.isArray(samples)||samples.length>5||![0,1].includes(phase))return false;
  const expected=CINEMA_CHECK_PALETTES[phase];let mask=0;
  for(let i=0;i<samples.length;i++){
   const p=samples[i];
   if(p?.length===4&&p[3]>=210&&expected.every((value,k)=>Number.isFinite(p[k])&&Math.abs(p[k]-value)<=18))mask|=1<<i;
  }
  if(phase===0){firstMask|=mask;return false;}
  const both=firstMask&mask;
  if((both&(both-1))===0)return false;
  result={roomId,screenId:CINEMA_SURFACE.id,sampleMask:both};
  return true;
 }
 return {observe,result:()=>result?{...result}:null};
}

// A local retest is tied to the complaint, room, film and attempt. This
// session-only note is not an assertion that any film has played.
export function createCinemaComplaintChecks(){
 let current=null,note=null;
 function matches(ticket,row){
  return ticket!==null&&ticket===current&&row?.stage==='diagnostic'&&
   row.roomId===ticket.roomId&&row.film===ticket.film&&row.sequence===ticket.sequence&&row.attempts===ticket.attempt;
 }
 return {
  mark(row){
   if(row?.stage!=='diagnostic'||!cinemaDossierTarget(row.roomId,row.film)||!Number.isInteger(row.sequence)||!Number.isInteger(row.attempts))return null;
   note=null;current=Object.freeze({roomId:row.roomId,film:row.film,sequence:row.sequence,attempt:row.attempts});return current;
  },
  matches,
  finish(ticket,row,{verified,minute}={}){
   if(!matches(ticket,row)||!validAt(minute)||typeof verified!=='boolean')return false;
   note=Object.freeze({film:ticket.film,verified,minute});return true;
  },
  read(row){return note&&matches(current,row)?note:null;}
 };
}

// A still from the composited native screen, not an illustration or media source.
// In-game captures store no candid UI, external video, private room, or camera feed.
const captureId=(film,requested)=>'cinema:'+film+':'+requested;
const validJpeg=value=>typeof value==='string'&&value.length>100&&value.length<=18000&&
 /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(value);
function validCapture(r){
 return !!r&&Object.keys(r).sort().join(',')==='at,attempt,eventId,film,image,requested,roomId,sequence'&&
  cinemaDossierTarget(r.roomId,r.film)!==null&&validAt(r.requested)&&validAt(r.at)&&r.at>=r.requested&&
  r.eventId===captureId(r.film,r.requested)&&Number.isInteger(r.attempt)&&r.attempt>=1&&r.attempt<=99&&
  Number.isInteger(r.sequence)&&r.sequence>=1&&r.sequence<=1000000&&validJpeg(r.image);
}
export function validateCinemaCaptures(s){
 return !!s&&Object.keys(s).sort().join(',')==='rows,version'&&s.version===1&&Array.isArray(s.rows)&&s.rows.length<=3&&
  s.rows.every(validCapture)&&new Set(s.rows.map(r=>r.eventId)).size===s.rows.length;
}
export function createCinemaCaptures(saved){
 const rows=new Map(validateCinemaCaptures(saved)?saved.rows.map(r=>[r.eventId,{...r}]):[]);
 function remember({event,witness,roomId,film,sequence,attempt,at,image}={}){
  if(event?.status!=='shown'||typeof event.id!=='string'||event.film!==film||event.venue!=='cinema'||rows.has(event.id)||
     witness?.stage!=='verified'||witness.roomId!==roomId||witness.film!==film||witness.screenId!==CINEMA_SURFACE.id||
     witness.sequence!==sequence||witness.attempts!==attempt||witness.verifiedAt!==at)return null;
  const requested=Number(event.id?.split(':').at(-1));
  const row={eventId:event.id,requested,roomId,film,sequence,attempt,at,image};
  if(rows.size>=3||!validCapture(row))return null;
  rows.set(row.eventId,row);return {...row};
 }
 return Object.freeze({remember,has:id=>rows.has(id),read(id){const r=rows.get(id);return r?{...r}:null;},
  snapshot:()=>({version:1,rows:[...rows.values()].map(r=>({...r}))})});
}
export function captureCompositedCinemaScreen(canvas,quad,makeCanvas){
 if(!Array.isArray(quad)||quad.length!==4||!canvas||typeof makeCanvas!=='function')return null;
 const width=canvas.width,height=canvas.height;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<40||height<30||
    quad.some(p=>!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isFinite(p.w)||p.w<=.18))return null;
 const xs=quad.map(p=>(p.x*.5+.5)*width),ys=quad.map(p=>(.5-p.y*.5)*height);
 const left=Math.max(0,Math.floor(Math.min(...xs))),top=Math.max(0,Math.floor(Math.min(...ys)));
 const w=Math.min(width,Math.ceil(Math.max(...xs)))-left,h=Math.min(height,Math.ceil(Math.max(...ys)))-top;
 if(w<40||h<30)return null;
 try{
  const image=makeCanvas();image.width=192;image.height=Math.max(42,Math.min(110,Math.round(192*h/w)));
  const ctx=image.getContext('2d');if(!ctx)return null;
  ctx.fillStyle='#080b12';ctx.fillRect(0,0,image.width,image.height);
  ctx.drawImage(canvas,left,top,w,h,0,0,image.width,image.height);
  const data=image.toDataURL('image/jpeg',.68);
  return validJpeg(data)?data:null;
 }catch{return null;}
}

// A catalogue deposit references the original capture without duplicating or
// converting it. Opening a different event never verifies this deposit.
const eventIdPattern=/^cinema:(?:last-tram|avenue-light|drone-dance):(?:0|[1-9][0-9]{0,8})$/;
export function validateCinemaArchive(s){
 return !!s&&Object.keys(s).sort().join(',')==='rows,version'&&s.version===1&&Array.isArray(s.rows)&&s.rows.length<=3&&
  new Set(s.rows.map(r=>r?.id)).size===s.rows.length&&s.rows.every(r=>r&&
   Object.keys(r).sort().join(',')==='deposited,id'&&typeof r.id==='string'&&eventIdPattern.test(r.id)&&validAt(r.deposited));
}
export function createCinemaArchive(saved,{capture}={}){
 const rows=new Map(validateCinemaArchive(saved)?saved.rows.map(r=>[r.id,r.deposited]):[]);
 function read(id){
  const deposited=rows.get(id),item=capture?.(id);
  return deposited!==undefined&&item?.eventId===id&&validCapture(item)&&item.at<=deposited?{...item,deposited}:null;
 }
 function deposit(id,{curator,venue,permitted,minute}={}){
  if(curator!=='remy'||venue!=='bibliotheque'||permitted!==true||!validAt(minute)||rows.has(id)||rows.size>=3)return null;
  const item=capture?.(id);
  if(!validCapture(item)||item.eventId!==id||item.at>minute)return null;
  rows.set(id,minute);return read(id);
 }
 return Object.freeze({read,deposit,list:()=>[...rows.keys()].map(read).filter(Boolean),snapshot:()=>({version:1,rows:[...rows].map(([id,deposited])=>({id,deposited}))})});
}

// Small independent copy of the new cinema capability. An older game
// version may not know these save sections but does not write this key.
export function createCinemaContinuity({storage,key}={}){
 const slot=key+'-cinema-continuity-v1';
 const safe=value=>value&&Object.keys(value).sort().join(',')==='archive,captures,version'&&value.version===1&&
  validateCinemaCaptures(value.captures)&&value.captures.rows.length>0&&validateCinemaArchive(value.archive)&&
  value.archive.rows.every(r=>value.captures.rows.some(p=>p.eventId===r.id&&p.at<=r.deposited));
 function read(){
  try{
   const raw=storage.getItem(slot);if(!raw||raw.length>56000)return null;
   const value=JSON.parse(raw);return safe(value)?value:null;
  }catch{return null;}
 }
 function protect(save){
  if(!save?.cinemaCaptures)return true;
  const archive=save.cinemaArchive??{version:1,rows:[]};
  const next={version:1,captures:save.cinemaCaptures,archive};
  if(!safe(next))return false;
  const past=read(),captures=new Map((past?.captures.rows??[]).map(r=>[r.eventId,r])),deposits=new Map((past?.archive.rows??[]).map(r=>[r.id,r]));
  for(const row of next.captures.rows){
   const older=captures.get(row.eventId);
   // Never let an empty or partially recovered runtime destroy the older
   // archive. A conflicting capture is kept in the active save instead.
   if(older&&older.image!==row.image)return false;
   captures.set(row.eventId,row);
  }
  for(const row of next.archive.rows)if(!deposits.has(row.id))deposits.set(row.id,row);
  const kept={version:1,captures:{version:1,rows:[...captures.values()]},archive:{version:1,rows:[...deposits.values()]}};
  if(!safe(kept))return false;
  try{
   const bytes=JSON.stringify(kept);storage.setItem(slot,bytes);return storage.getItem(slot)===bytes;
  }catch{return false;}
 }
 return Object.freeze({read,protect});
}
