// One geometry checker for generated floor fixtures and furniture moves. It
// intentionally does not repair or teleport around an impossible placement.
const point=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
const rectangular=r=>point(r)&&Number.isFinite(r.w)&&Number.isFinite(r.d)&&r.w>0&&r.d>0;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const overlap=(a,b,pad=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+pad&&Math.abs(a.z-b.z)<(a.d+b.d)/2+pad;
const inBox=(p,b,pad)=>Math.abs(p.x-b.x)<b.w/2+pad&&Math.abs(p.z-b.z)<b.d/2+pad;
export function roomPaths(room,additional=[],radius=.30){
 const w=room?.width,d=room?.depth;
 if(!(w>0&&w<=30&&d>0&&d<=34)||!point(room?.spawn))return ()=>false;
 const props=[...(room.colliders||[]),...(additional||[])].filter(rectangular);
 const clear=p=>point(p)&&Math.abs(p.x)<=w/2-radius&&Math.abs(p.z)<=d/2-radius&&!props.some(b=>inBox(p,b,radius));
 const move=(a,b)=>{
  const d=gap(a,b),steps=Math.max(1,Math.ceil(d/.16));
  for(let i=0;i<=steps;i++)if(!clear({x:a.x+(b.x-a.x)*i/steps,z:a.z+(b.z-a.z)*i/steps}))return false;
  return true;
 };
 const step=.42,wCount=Math.ceil((w/2-radius)/step)*2,zCount=Math.ceil((d/2-radius)/step)*2;
 const x0=room.spawn.x,z0=room.spawn.z,pointAt=(i,j)=>({x:x0+i*step,z:z0+j*step});
 const done=new Set(['0:0']),queue=clear(room.spawn)?[[0,0]]:[];
 for(let k=0;k<queue.length;k++){
  const [i,j]=queue[k],a=pointAt(i,j);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const [ni,nj]=[i+dx,j+dz],key=ni+':'+nj;
   if(Math.abs(ni)>wCount||Math.abs(nj)>zCount||done.has(key))continue;
   done.add(key);
   if(move(a,pointAt(ni,nj)))queue.push([ni,nj]);else done.delete(key);
  }
 }
 const reachable=new Set(queue.map(([i,j])=>i+':'+j));
 return p=>{
  if(!clear(p))return false;
  const ii=Math.round((p.x-x0)/step),jj=Math.round((p.z-z0)/step);
  for(let i=ii-1;i<=ii+1;i++)for(let j=jj-1;j<=jj+1;j++)
   if(reachable.has(i+':'+j)&&move(pointAt(i,j),p))return true;
  return false;
 };
}
export function layoutAccessIssue(room,added){
 if(!Array.isArray(added)||added.some(p=>!rectangular(p)))return 'La taille ou la position de l’objet est invalide.';
 if(!point(room?.spawn)||!point(room?.exit))return 'Impossible de vérifier la sortie du lieu.';
 const targets=[room.exit,...(room.hotspots||[]).filter(h=>!['exit','directory'].includes(h.kind)),
  ...(room.activityStations||[]).flatMap(s=>Array.isArray(s.approach)?s.approach.slice(0,1):[])].filter(point);
 if(targets.some(p=>added.some(b=>inBox(p,b,.32))))return 'Le meuble bloque la porte, un service ou une zone nécessaire à une activité.';
 const before=roomPaths(room),after=roomPaths(room,added);
 if(!after(room.exit)||targets.some(p=>before(p)&&!after(p)))return 'Le meuble couperait le chemin vers la sortie, un service ou une activité.';
 return null;
}
export function placeRoomFixtures(room,specs=[]){
 if(!point(room?.spawn)||!point(room?.exit)||!(room.width>0&&room.depth>0))return [];
 const result=[],fixed=[...(room.colliders||[])].filter(rectangular),hotspots=[...(room.hotspots||[]),room.spawn,room.exit].filter(point);
 const used=[];
 const aisle=(p,w)=>Math.abs(p.x-(room.spawn.x+room.exit.x)/2)<w/2+1.15;
 const cap=specs.slice(0,8);
 for(const spec of cap){
  if(!spec?.id||!Number.isFinite(spec.w)||spec.w<.2||spec.w>1.6||!Number.isFinite(spec.d)||spec.d<.2||spec.d>1.6)continue;
  const ranked=[];
  for(let x=-room.width/2+.7;x<=room.width/2-.7;x+=.45)for(let z=-room.depth/2+.7;z<=room.depth/2-.7;z+=.45){
   const p={id:spec.id,x:Math.round(x*100)/100,z:Math.round(z*100)/100,w:spec.w,d:spec.d,h:spec.h||1.3};
   if(aisle(p,spec.w)||gap(p,room.exit)<2.65||hotspots.some(q=>gap(p,q)<1.05)||
    [...fixed,...used].some(b=>overlap(p,b,.20)))continue;
   const hint=point(spec.prefer)?spec.prefer:{x:Math.sign(result.length%2-.5)*room.width*.35,z:room.spawn.z-3.5};
   ranked.push({p,cost:gap(p,hint)});
  }
  ranked.sort((a,b)=>a.cost-b.cost);
  const chosen=ranked.slice(0,12).find(({p})=>{
   const props=[...used,p];if(layoutAccessIssue(room,props))return false;
   const approach=roomPaths(room,props);
   return [{x:p.x+p.w/2+.46,z:p.z},{x:p.x-p.w/2-.46,z:p.z},{x:p.x,z:p.z-p.d/2-.46},{x:p.x,z:p.z+p.d/2+.46}].some(approach);
  });
  if(chosen){const {p}=chosen;result.push(p);used.push(p);}
 }
 return result;
}

/** A chair keeps its support collider and stable station identity when moved.
 * Caller supplies the actual revised room. No arbitrary coordinates are committed. */
export function chairMoveIssue(room,next,stationId,{actors=[],player,seatedId}={}){
 const old=room?.activityStations?.find(s=>s.id===stationId),updated=next?.activityStations?.find(s=>s.id===stationId);
 if(!old||!updated||!point(player)||gap(player,old)>1.9)return 'Approche-toi de la chaise avant de la déplacer.';
 if(seatedId==='player-'+stationId||actors.some(a=>a.activityStationId===stationId||point(a)&&gap(a,old)<.72))return 'La chaise est occupée ou réservée à une personne qui approche.';
 const first=room.colliders[old.supportCollider],last=next.colliders[updated.supportCollider];
 if(!rectangular(first)||!rectangular(last))return 'La chaise n’a pas un support physique vérifiable.';
 const sweep={x:(first.x+last.x)/2,z:(first.z+last.z)/2,w:first.w+Math.abs(first.x-last.x),d:first.d+Math.abs(first.z-last.z)};
 const fixed=room.colliders.filter((_,i)=>i!==old.supportCollider);
 if(![room.spawn,room.exit].every(point)||[room.spawn,room.exit].some(p=>inBox(p,sweep,.55)))return 'La chaise bloquerait la porte ou son dégagement.';
 if(Math.abs(sweep.x)+sweep.w/2+.3>room.width/2||Math.abs(sweep.z)+sweep.d/2+.3>room.depth/2||fixed.some(p=>overlap(p,sweep,.08)))return 'La chaise toucherait un mur ou un meuble pendant le trajet.';
 if([player,...actors].filter(point).some(actor=>inBox(actor,sweep,.32)))return 'Une personne se trouve dans le trajet de la chaise.';
 const structure={...room,colliders:fixed,activityStations:room.activityStations.filter(s=>s.id!==stationId)};
 const issue=layoutAccessIssue(structure,[sweep]);if(issue)return issue;
 const accessible=roomPaths({...next,colliders:next.colliders});
 if(!(updated.approach||[]).some(accessible))return 'La nouvelle place n’a pas d’approche sûre.';
 return null;
}
