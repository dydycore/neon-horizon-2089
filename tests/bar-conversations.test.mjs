import test from 'node:test';
import assert from 'node:assert/strict';
import {barConversation} from '../public/bar-conversations.js';
import {validSocialLog,createNeighbourLife} from '../public/neighbour-life.js';
const actor=(id)=>({id,name:id,age:36,plan:{key:'bar',place:'bar',kind:'leisure'},x:1.5,z:1.5,energy:76,hunger:12,social:60});
const a=actor('hana'),b=actor('tao'),r={friendship:79,enmity:0};
test('a bar meeting deepens with actual closeness, ends on a grounded decision and avoids recently used topics',()=>{
 const opts={minute:1200,open:true};
 const brief=barConversation(a,b,opts),gettingClose=barConversation(a,b,{...opts,relation:{friendship:40}}),deep=barConversation(a,b,{...opts,relation:r});
 assert.equal(brief.lines.length,4);assert.equal(gettingClose.lines.length,6);assert.equal(deep.lines.length,10);
 assert.ok(deep.lines.every(l=>l.text.length<=165));assert.ok(deep.thoughts.every(t=>t.length<=155));
 assert.equal(new Set(deep.lines.map(x=>x.text)).size,10);
 assert.notEqual(barConversation(a,b,{...opts,relation:r,recent:[deep.topic]}).topic,deep.topic);
 assert.equal(barConversation(a,b,{...opts,open:false,relation:r}),null);
 assert.equal(barConversation({...a,plan:{...a.plan,kind:'work'}},b,{...opts,relation:r}),null);
 assert.equal(barConversation(a,b,{...opts,relation:{...r,enmity:90}}),null);
});
test('an actual long bar exchange survives in the original archive without loosening the limit in other places',()=>{
 const residents=[a,b],social={relation:()=>r,priority:()=>5,completed(){},started(){}};
 const life=createNeighbourLife({residents,social,thoughtFor:()=>'',worldScene:(a,b,{place,minute,recent})=>place==='bar'?barConversation(a,b,{minute,open:true,relation:r,recent}):null});
 for(let t=0;t<90;t+=.5)life.advance({time:t,minute:1200+t/60,locate:()=>({buildingId:'barhouse',type:'venue',venueId:'bar'})});
 const row=life.archive().rows.find(x=>x.outcome==='complete'&&x.lines.length===10);
 assert.ok(row);const known=id=>residents.some(n=>n.id===id);
 assert.ok(validSocialLog(row,known));assert.equal(validSocialLog({...row,place:'cafe'},known),false);
 assert.ok(createNeighbourLife({residents,saved:life.snapshot()}).archive().rows.some(x=>x.lines.length===10));
});
