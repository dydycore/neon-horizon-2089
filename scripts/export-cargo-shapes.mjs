import {readFileSync,writeFileSync} from 'node:fs';
import {drawFlightPod} from '../public/air-mobility.js';
const oldPath=process.argv[2],exportPath=process.argv[3];
const old=await import('data:text/javascript;base64,'+Buffer.from(readFileSync(oldPath,'utf8')).toString('base64'));
const sample=(draw,open)=>{
 const rows=[];
 draw({tri:(a,b,c,n,col,mat)=>rows.push({pts:[a,b,c],n,color:col,mat})},{id:'cargo-1',x:0,y:0,z:0,yaw:0,phase:'pickup',dock:{open}});
 return rows;
};
writeFileSync(exportPath,JSON.stringify({before:sample(old.drawFlightPod,0),closed:sample(drawFlightPod,0),open:sample(drawFlightPod,1)}));
