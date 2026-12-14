import test from 'node:test';
import assert from 'node:assert/strict';
import {createResidentTexts,createCityTexts,validateResidentTexts} from '../public/city-texts.js';
const copy=x=>JSON.parse(JSON.stringify(x));

for(const replyAt of [1441,1613,1614]){
 test('a late-night resident text stays isolated and consistent on reload at minute '+replyAt,()=>{
  const a={id:'ada',plan:{kind:'leisure'}},b={id:'lucas',plan:{kind:'leisure'},sleeping:true};
  const config={residents:[a,b],relation:()=>({friendship:60}),hasDevice:()=>true,presence:()=>({kind:'private',ownHome:true})};
  const tick=(t,m,active=true)=>t.tick({minute:m,active});
  const original=createResidentTexts(null,config);
  assert.equal(tick(original,1433),true);
  assert.deepEqual(original.activity(),[{from:'ada',to:'lucas',minute:1433,kind:'sent'}]);
  assert.equal(tick(original,1437),false);
  assert.equal(tick(original,1440,false),false);
  const saved=copy(original.snapshot());
  assert.ok(validateResidentTexts(saved,id=>['ada','lucas'].includes(id)));
  let restored=createResidentTexts(saved,config);
  b.sleeping=false;
  const inTime=replyAt<=1613;
  assert.equal(tick(restored,replyAt),inTime);
  assert.equal(restored.activity().filter(r=>r.kind==='reply').length,Number(inTime));
  const after=restored.activity();
  restored=createResidentTexts(copy(restored.snapshot()),config);
  assert.equal(tick(restored,replyAt),false,'reloading after a reply cannot open another conversation that minute');
  assert.equal(tick(restored,replyAt+1),false);
  assert.deepEqual(restored.activity(),after);
  assert.equal(createCityTexts(null).unread(),0);
  assert.equal(tick(restored,1625),true,'the next eligible slot can start a fresh exchange');
  assert.equal(restored.snapshot().rows.length,2);
 });
}
