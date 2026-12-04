import test from 'node:test';
import assert from 'node:assert/strict';
import {echoMerkabaFrame,paintEchoMerkaba,mountEchoMerkaba} from '../public/echo-merkaba.js';
test('two tetrahedra keep eight faces, four vertices each, and change depth and orientation across axes',()=>{
 const a=echoMerkabaFrame(.45),b=echoMerkabaFrame(1.08),c=echoMerkabaFrame(2.40);
 for(const f of [a,b,c]){
  assert.equal(f.length,8);
  for(const group of [0,1])assert.equal(new Set(f.filter(x=>x.group===group).flatMap(x=>x.points.map(p=>p.join(',')))).size,4);
  assert.ok(f.every(x=>x.points.every(([x,y,z])=>x>18&&x<302&&y>22&&y<245&&Math.abs(z)<1.75)));
 }
 assert.notDeepEqual(a,b);assert.notDeepEqual(b,c);assert.notDeepEqual(a.map(x=>x.depth),b.map(x=>x.depth));
 const a2=echoMerkabaFrame(.45+2*Math.PI);
 assert.ok(Math.abs(a[0].points[0][0]-a2[0].points[0][0])<1e-8);
});
test('surface stops on removal and reduced motion paints only a still pose',()=>{
 let frames=[],paints=0,quiet=true;
 const empty=()=>{},gradient=()=>({addColorStop:empty});
 const ctx={canvas:{width:1,height:1},save:empty,restore:empty,scale:empty,clearRect(){paints++;},
 createLinearGradient:gradient,createRadialGradient:gradient,fillRect:empty,beginPath:empty,moveTo:empty,lineTo:empty,closePath:empty,stroke:empty,fill:empty,setLineDash:empty};
 const fallback={hidden:false},holder={isConnected:true,append:empty,querySelector:()=>fallback,ownerDocument:{defaultView:{requestAnimationFrame:fn=>frames.push(fn)},createElement:()=>({setAttribute:empty,getContext:()=>ctx})}};
 assert.ok(mountEchoMerkaba(holder,{quiet:()=>quiet}));
 assert.equal(fallback.hidden,true);
 for(let i=0;i<8;i++)frames.shift()(i*64);
 assert.equal(paints,2);
 quiet=false;frames.shift()(800);frames.shift()(870);assert.equal(paints,4);
 holder.isConnected=false;frames.shift()(900);assert.equal(frames.length,0);
 assert.equal(paints,4);paintEchoMerkaba(ctx,1);
});
