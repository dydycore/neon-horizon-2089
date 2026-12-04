/** An equipped view of one real bag item, never an independent copy or a reward. */
const items={
 eau:['bottle','object-bottle'],bouteille:['bottle','object-bottle'],canette:['can','object-can'],
 ferraille:['scrap','object-metal'],composant:['chip','object-metal'],
 bracelet:['jewelry','object-metal'],pendentif:['jewelry','object-metal'],
 souvenir_fil:['chip'],souvenir_bol:['bowl'],souvenir_billet:['ticket'],
 pain:['food'],banane:['banana'],fruits:['fruit'],soupe:['bowl'],repas:['bowl'],repas_azur:['azure-bowl','object-pickup'],
 veste_irisee:['fabric'],pantalon_cendre:['fabric'],gants_aurore:['fabric'],
 ordi_aurora:['terminal'],lampe_assemblee:['lamp']
};
export function objectInteraction({itemId,kind,collectible=false,owned=false}={}){
 const item=Object.hasOwn(items,itemId)?items[itemId]:null;
 if(item&&(collectible||owned))return {mode:'portable',shape:item[0],cue:item[1]};
 if(collectible)return {mode:'open-on-site',cue:'object-case'};
 if(['water','toilet','wash','object','repeatable','storage','television','checkout','cinema','meal','rest','leisure','seat'].includes(kind))return {mode:'use-on-site'};
 return {mode:'fixed'};
}
const LIMIT=96;
const exact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const goodPoint=p=>p&&typeof p.scene==='string'&&p.scene.length>0&&p.scene.length<=120&&[p.x,p.z].every(v=>Number.isFinite(v)&&Math.abs(v)<=400);
export function validatePlayerObjects(data,portable){
 if(!exact(data,['version','held','next','ground'])||data.version!==1||!Number.isSafeInteger(data.next)||data.next<1||
    data.held!==null&&!portable(data.held)&&!Object.hasOwn(items,data.held)||!Array.isArray(data.ground)||data.ground.length>LIMIT)return false;
 const ids=new Set();
 for(const g of data.ground){
  if(!exact(g,['id','itemId','scene','x','z'])||!Number.isSafeInteger(g.id)||g.id<1||g.id>=data.next||ids.has(g.id)||!portable(g.itemId)||!goodPoint(g))return false;
  ids.add(g.id);
 }
 return true;
}
export function createPlayerHeldObject({count,onCue=()=>{},portable=id=>Object.hasOwn(items,id),move=()=>false,saved}){
 let id=null,held=null,next=1,ground=[];
 const handModel=itemId=>Object.hasOwn(items,itemId)?objectInteraction({itemId,owned:true}):{mode:'portable',shape:'parcel'};
 const fail=reason=>({ok:false,reason});
 function set(itemId){id=itemId;held=id?{id,...handModel(id)}:null;}
 function current(){
  if(id&&!(count(id)>0))set(null);
  return held;
 }
 if(validatePlayerObjects(saved,portable)){next=saved.next;ground=saved.ground.map(x=>({...x}));if(saved.held&&count(saved.held)>0)set(saved.held);}
 return {get current(){return current();},get canDrop(){const item=current();return !!item&&portable(item.id);},hold(itemId,{pickedUp=false}={}){
  if((!portable(itemId)&&!Object.hasOwn(items,itemId))||!(count(itemId)>0))return false;
  if(current()?.id===itemId&&!pickedUp)return false;
  set(itemId);const cue=held.cue||(pickedUp?'object-pickup':null);if(cue)onCue(cue);return true;
 },stow(){if(!current())return false;set(null);return true;},
 drop(p,allowed){
  const item=current();
  if(!item)return fail('Tu n’as pas d’objet en main.');
  if(!portable(item.id))return fail('Ce souvenir d’enquête reste dans ton inventaire.');
  if(!goodPoint(p)||!allowed?.(p))return fail('Regarde vers un espace libre devant toi.');
  if(ground.length>=LIMIT||next>=Number.MAX_SAFE_INTEGER)return fail('Il y a trop d’objets déposés. Reprends-en un avant de continuer.');
  if(ground.some(g=>g.scene===p.scene&&Math.hypot(g.x-p.x,g.z-p.z)<.28))return fail('Il y a déjà un objet à cet endroit.');
  if(!move(item.id,-1))return fail('L’objet ne peut pas être retiré de ton inventaire.');
  const row={id:next++,itemId:item.id,scene:p.scene,x:p.x,z:p.z};
  ground.push(row);set(null);onCue(item.cue||'object-pickup');return {ok:true,row:{...row}};
 },
 pick(objectId,p,allowed,{hold=true}={}){
  const index=ground.findIndex(g=>g.id===objectId);const row=ground[index];
  if(!row||!goodPoint(p)||row.scene!==p.scene||Math.hypot(row.x-p.x,row.z-p.z)>1.85||!allowed?.(row))return fail('Approche-toi de l’objet.');
  if(!move(row.itemId,1))return fail('Pas assez de place dans ton inventaire. L’objet reste au sol.');
  ground.splice(index,1);if(hold&&!current())set(row.itemId);
  onCue(handModel(row.itemId).cue||'object-pickup');return {ok:true,row:{...row}};
 },
 visible(scene){return ground.filter(g=>g.scene===scene).map(g=>({...g,shape:handModel(g.itemId).shape}));},
 snapshot(){const item=current();return {version:1,held:item?.id||null,next,ground:ground.map(g=>({...g}))};}};
}
export function drawPlayerHeldObject(item,{player,eye,aspect=1.6},api){
 if(!item||!Array.isArray(eye))return;
 const {yaw,pitch}=player;if(![yaw,pitch,...eye].every(Number.isFinite))return;
 const dx=Math.sin(yaw),dz=-Math.cos(yaw),cx=Math.cos(yaw),cz=Math.sin(yaw);
 const lateral=Math.min(.26,Math.max(.055,aspect*.25));
 const dist=.66*Math.cos(pitch)+.24*Math.sin(pitch),x=eye[0]+dx*dist+cx*lateral,z=eye[2]+dz*dist+cz*lateral;
 const y=eye[1]+.66*Math.sin(pitch)-.24*Math.cos(pitch);
 api.box(x+cx*.06,y-.109,z+cz*.06,.12,.072,.11,[.18,.27,.31]);
 drawObjectShape(item.shape,x,y,z,1,api);
}
export function drawDroppedPlayerObject(item,api){
 if(!item||![item.x,item.z].every(Number.isFinite))return;
 const height={bottle:.115,can:.11,bowl:.10,'azure-bowl':.061,lamp:.09,banana:.08,ticket:.04,jewelry:.06}[item.shape]||.09;
 drawObjectShape(item.shape,item.x,height*1.7+.011,item.z,1.7,api);
}
// One compact lathed shell and a separate edible surface. Geometry stays
// identical when pictured in the hand or placed on the floor.
function azureBowlMesh(){
 const rows=[],steps=24;
 const shell=[[.043,-.061],[.060,-.052],[.077,-.036],[.095,-.011],[.103,.012],[.103,.021],[.094,.023],[.084,.009],[.070,-.015]];
 const ceramic=[.085,.17,.204],dark=[.046,.091,.11],metal=[.41,.59,.62],aurora=[.13,.63,.77],grain=[.61,.455,.307];
 const rings=[dark,ceramic,ceramic,ceramic,aurora,metal,metal,ceramic];
 const coord=([r,h],i)=>[r*Math.cos(i*2*Math.PI/steps),h,r*Math.sin(i*2*Math.PI/steps)];
 function emit(a,b,c,col,m=0){
  const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const l=Math.hypot(...n);if(l>0)rows.push([a,b,c,n.map(x=>x/l),col,m]);
 }
 const base=steps;
 for(let i=0;i<base;i++){
  for(let j=0;j<shell.length-1;j++){
   const a=coord(shell[j],i),b=coord(shell[j],i+1),c=coord(shell[j+1],i+1),d=coord(shell[j+1],i);
   emit(a,d,c,rings[j],j===4?14:0);emit(a,c,b,rings[j],j===4?14:0);
  }
  emit([0,-.061,0],coord(shell[0],i),coord(shell[0],i+1),dark);
  emit([0,.006,0],coord([.075,-.006],i+1),coord([.075,-.006],i),i%3?grain:[.69,.525,.36]);
 }
 const fruit=[[0,0,.018],[-.035,.009,.016],[.032,.031,.015],[.006,-.036,.014],[-.03,-.029,.012],[.034,-.02,.013],[.001,.037,.014]];
 fruit.forEach(([x,z,r],j)=>{
  const h=r*.93,y=.005,upper=[x,y+h,z],lower=[x,y-r*.47,z],c=j%2?[.125,.33,.65]:[.069,.255,.52];
  const spots=Array.from({length:6},(_,i)=>{const a=i*Math.PI/3;return [x+r*Math.cos(a),y,z+r*Math.sin(a)];});
  for(let i=0;i<6;i++){const a=spots[i],b=spots[(i+1)%6];emit(a,upper,b,i%2?c:[c[0]+.045,c[1]+.065,c[2]+.10]);emit(a,b,lower,c);}
 });
 return rows;
}
const AZURE_BOWL=azureBowlMesh();
function drawObjectShape(shape,x,y,z,scale,api){
 const hi=[.64,.74,.72],shadow=[.18,.27,.31],cloth=[.25,.46,.49],gold=[.83,.53,.24];
 const box=(dx,dy,dz,w,h,d,color,m=0)=>api.box(x+dx*scale,y+dy*scale,z+dz*scale,w*scale,h*scale,d*scale,color,m);
 const cyl=(dx,dy,dz,r,h,c,m=0)=>api.cylinder(x+dx*scale,y+dy*scale,z+dz*scale,r*scale,h*scale,c,m,8);
 switch(shape){
  case 'bottle':cyl(0,0,0,.051,.21,cloth);cyl(0,.13,0,.029,.07,hi);cyl(0,.172,0,.033,.018,shadow);break;
  case 'can':cyl(0,-.015,0,.055,.168,cloth);cyl(0,.067,0,.056,.011,hi);cyl(0,-.098,0,.055,.012,hi);break;
  case 'bowl':cyl(0,-.043,0,.083,.095,cloth);cyl(0,.008,0,.09,.019,hi);break;
  case 'azure-bowl':{
   if(typeof api.tri!=='function'){cyl(0,-.021,0,.085,.075,cloth);cyl(0,.019,0,.096,.018,[.13,.63,.77]);break;}
   const at=p=>[x+p[0]*scale,y+p[1]*scale,z+p[2]*scale];
   for(const [a,b,c,n,col,m] of AZURE_BOWL)api.tri(at(a),at(b),at(c),n,col,m);
   break;
  }
  case 'jewelry':cyl(0,.012,0,.043,.13,gold);cyl(0,.078,0,.035,.029,[.56,.86,.82],.3);break;
  case 'chip':case 'terminal':box(0,.008,0,.13,.10,.067,shadow);for(let k=-2;k<=2;k++)box(k*.023,.062,0,.007,.03,.055,k===0?cloth:gold);break;
  case 'lamp':cyl(0,-.048,0,.064,.06,shadow);cyl(0,.012,0,.021,.09,hi);cyl(0,.075,0,.057,.062,gold,.3);break;
  case 'suitcase':box(0,-.02,0,.25,.16,.083,shadow);box(0,.077,0,.10,.035,.044,hi);break;
  case 'ticket':box(0,-.015,0,.14,.095,.014,hi);break;
  case 'fabric':box(0,-.052,0,.14,.089,.115,cloth);box(0,-.007,0,.13,.009,.107,hi);break;
  case 'banana':for(let i=-2;i<=2;i++)box(i*.028,-.04+i*i*.009,0,.043,.048,.053,[.84,.71,.18]);break;
  case 'fruit':cyl(0,0,0,.055,.093,[.56,.23,.17]);cyl(0,.056,0,.01,.024,cloth);break;
  case 'food':box(0,-.02,0,.13,.073,.101,gold);break;
  default:box(0,-.028,0,.12,.091,.085,hi);box(.024,.025,-.008,.047,.023,.053,shadow);break;
 }
}
