import test from 'node:test';
import assert from 'node:assert/strict';
import {createGodTeam,validateGodTeam} from '../public/god-team.js';
import {createGodWorkshop} from '../public/god-workshop.js';

// Actual process restart belongs to the outer local suite. Workshop test
// copies intentionally run without permission to spawn any command.
const log=w=>w.record({kind:'assise',target:'building-3:venue:cafe',reason:'blocked',minute:800});
const rig=({saved,w=createGodWorkshop()}={})=>{
 let enabled=false;
 return {w,g:createGodTeam(saved,{release:'test-a',reads:w.list,active:()=>enabled}),start:()=>{enabled=true;}};
};

test('ARCH-T25: a new process remembers the same Angel, keeps it dormant, and quarantines an unknown procedure',async()=>{
 const {spawnSync}=await import('node:child_process');
 const {canResumeReleaseSave}=await import('../public/save-transfer.js');
 const first=rig();first.start();
 const id='obs-assise',target='building-3:venue:cafe';
 log(first.w);first.g.observe(800);first.g.observe(800);
 const completedId=first.g.view().missions[0].id;
 assert.ok(first.w.verify({kind:'assise',target,minute:801,proof:'seat_pose'}));
 first.g.observe(801);
 const original=first.g.recall(id);
 assert.deepEqual([original.profileVersion,original.procedureVersion],[1,1]);
 const saved=first.g.snapshot();
 const code=`
  import {readFileSync} from 'node:fs';
  import {createGodTeam} from ${JSON.stringify(new URL('../public/god-team.js',import.meta.url).href)};
  import {createGodWorkshop} from ${JSON.stringify(new URL('../public/god-workshop.js',import.meta.url).href)};
  let calls=0, reads=0, writes=0;
  globalThis.fetch=()=>{calls++;throw Error('sleeping specialist made a request');};
  const {saved,work}=JSON.parse(readFileSync(0,'utf8'));
  const w=createGodWorkshop(work);
  const g=createGodTeam(saved,{release:'test-a',active:()=>true,reads:()=>{reads++;return w.list();},onChange:()=>writes++});
  const before=g.snapshot(), recalled=g.recall('obs-assise');
  const idle={calls,reads,writes,unchanged:JSON.stringify(g.snapshot())===JSON.stringify(before)};
  w.record({kind:'assise',target:'building-3:venue:bar',reason:'blocked',minute:810});
  g.observe(810);g.observe(810);
  const active=g.view().missions.find(m=>m.target==='building-3:venue:bar');
  console.log(JSON.stringify({recalled,idle,calls,active:active??null,view:g.view()}));
 `;
 const restart=state=>{
  const r=spawnSync(process.execPath,['--input-type=module','-e',code],{input:JSON.stringify({saved:state,work:first.w.snapshot()}),encoding:'utf8',timeout:5000});
  assert.equal(r.status,0,r.stderr||String(r.error));return JSON.parse(r.stdout);
 };
 const initial=restart(saved);
 assert.deepEqual(initial.recalled,original);
 assert.deepEqual(initial.idle,{calls:0,reads:0,writes:0,unchanged:true});
 assert.equal(initial.calls,0);
 assert.equal(initial.active.agent,id);assert.notEqual(initial.active.id,completedId);assert.equal(initial.active.state,'awaiting');
 assert.equal(initial.view.agents.length,1);
 const newer=structuredClone(saved);newer.agents[0].procedureVersion=2;
 assert.ok(validateGodTeam(newer));
 const future=restart(newer);
 assert.equal(future.recalled.status,'incompatible');assert.equal(future.recalled.procedure,null);assert.deepEqual(future.recalled.checks,[]);
 assert.deepEqual(future.recalled.proofs,original.proofs);
 assert.equal(future.active,null);assert.equal(future.calls,0);
 const body={version:1,minute:810,residents:[{id:'tao'}]};
 assert.equal(canResumeReleaseSave({...body,godTeam:saved},{...body,godTeam:newer}),false,'an older version cannot silently erase the recorded profile revision');
 const pending=rig();pending.start();log(pending.w);pending.g.observe(800);
 const active=pending.g.snapshot();active.agents[0].profileVersion=2;
 const blocked=rig({saved:active,w:pending.w});blocked.start();
 const mission=blocked.g.view().missions[0];
 assert.equal(blocked.g.startAnalysis(mission.id,800),null);
 assert.equal(blocked.g.controlAnalysis(mission.id,'revoke'),false);
 blocked.g.observe(800);
 assert.equal(blocked.g.view().missions[0].state,'suspended');
 assert.equal(blocked.g.recall(id).status,'incompatible');
});
