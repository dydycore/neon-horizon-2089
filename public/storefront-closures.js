const DAY=1440;

export function storefrontClosureLines(state,minute){
 if(state?.venueOpen!==false||state.status==='unknown'||state.automated||
    state.access==='invitation'||!Number.isFinite(minute))return null;
 if(state.scheduledOpen)return ['FERMÉ',state.staffArrivingIds?.length?'Personnel en route':'Personne en poste'];
 const next=state.nextOpeningMinute;
 if(!Number.isFinite(next)||next<=minute)return ['FERMÉ','Aucune ouverture annoncée'];
 const time=Math.floor(next)%DAY;
 const hours=String(Math.floor(time/60)).padStart(2,'0'),minutes=String(time%60).padStart(2,'0');
 const day=Math.floor(next/DAY)-Math.floor(minute/DAY);
 return ['FERMÉ','Réouverture prévue',`${day===1?'Demain, ':day>1?`Jour ${Math.floor(next/DAY)+1}, `:''}${hours} h ${minutes}`];
}

// Fixed to the same plane as the storefront door, not a HUD label.
export function drawStorefrontClosure(api,anchor,lines,paint){
 const {x,y,z,nx,nz,tx,tz,width}=anchor;
 const point=(u,v,offset=0)=>[x+tx*u+nx*offset,y+v,z+tz*u+nz*offset];
 const normal=[nx,0,nz];
 const plate=(w,h,color,offset)=>{
  const [a,b,c,d]=[point(-w/2,-h/2,offset),point(w/2,-h/2,offset),point(w/2,h/2,offset),point(-w/2,h/2,offset)];
  api.tri(a,b,c,normal,color,9);api.tri(a,c,d,normal,color,9);
 };
 plate(width,.51,[.67,.34,.14],0);
 plate(width-.035,.475,[.08,.12,.14],.003);
 const baseline=lines.length===3?[.127,-.012,-.145]:[.10,-.092];
 paint(api.tri,lines.map((text,i)=>({text,upper:false,x:x+nx*.008,z:z+nz*.008,y:y+baseline[i],
  nx,nz,tx,tz,width:width-.075,height:i===0?.145:.105,color:i===0?'#ffbe86':'#edf8f4',
  font:(i===0?'800':'700')+' 100px Verdana, sans-serif'})));
}
