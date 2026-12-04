// Project a drawn speaker's head onto the viewport. At the sides the subtitle
// stays readable while its small pointer remains aimed at the same person.
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export function speechBubbleAnchor(head,{width,height}={}){
 if(!head||![head.w,head.x,head.y,width,height].every(Number.isFinite)||
   head.w<=.2||width<160||height<180||Math.abs(head.x)>1.02||head.y>1.08||head.y<-.99)return null;
 const headX=(head.x+1)*width*.5,headY=(1-head.y)*height*.5;
 const capacity=Math.min(276,Math.floor(width*.72));
 const x=clamp(headX,capacity/2+10,width-capacity/2-10);
 return {x:Math.round(x),y:Math.round(clamp(headY-12,Math.min(134,height*.38),height-18)),
  tail:Math.round(clamp(headX-x,-capacity/2+14,capacity/2-14))};
}
