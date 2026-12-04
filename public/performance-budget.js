// Presentation-only budgets: never alter the clock, routes, save or interactions.
export function createAdaptiveQuality({webgl=true}={}){
 let level=webgl?0:1,seconds=0,frames=0,recovery=0,fps=null;
 return {
  sample(elapsed,{active=true,moving=false}={}){
   if(!active||!Number.isFinite(elapsed)||elapsed<=0||elapsed>1)return {level,fps,changed:false};
   seconds+=elapsed;frames++;if(seconds<.8)return {level,fps,changed:false};
   fps=frames/seconds;const previous=level;
   if(fps<20){level=Math.min(3,level+2);recovery=0;}
   else if(fps<32){level=Math.min(3,level+1);recovery=0;}
   else if(fps>53&&moving){recovery+=seconds;if(recovery>=6){level=Math.max(0,level-1);recovery=0;}}
   else recovery=0;
   seconds=0;frames=0;return {level,fps,changed:level!==previous};
  },
  get level(){return level;},get fps(){return fps;}
 };
}
export function getRasterBudget({mode='auto',level=0,width=1280,height=720,pixelRatio=1,webgl=true}={}){
 const tier=mode==='high'?0:mode==='eco'?2:Math.max(0,Math.min(3,Math.floor(level)||0));
 const ratios=[1.5,1,.8,.6],widths=[960,760,600,480],pixels=[480000,300000,200000,130000];
 const ratio=webgl?Math.min(pixelRatio,ratios[tier]):Math.min(pixelRatio,.8,widths[tier]/Math.max(1,width),Math.sqrt(pixels[tier]/Math.max(1,width*height)));
 return {tier,ratio:Math.max(.1,ratio),npcDistance:[65,50,40,30][tier],animationHz:webgl?[60,30,24,20][tier]:[30,24,20,15][tier]};
}

// Mesh fidelity only. Physical inhabitants, simulation and conversations stay intact.
export function getResidentDetail({distance=0,webgl=true,mode='auto',tier=0,farDetail=1}={}){
 if(mode==='eco'||(mode==='auto'&&tier>=2))return distance<12?1:0;
 return distance<(webgl?16:5)?2:distance<24?Math.max(webgl?0:1,farDetail):0;
}
