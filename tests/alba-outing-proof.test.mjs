import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createNeighbourLife} from '../public/neighbour-life.js';
import {createCityOutings,residentAgenda} from '../public/city-outings.js';
import {createCityDaybook} from '../public/city-daybook.js';
const free={kind:'social',place:'place',key:'pause'};
const shift={kind:'work',place:'cafe',key:'quart'};
const present=venue=>({type:'venue',venueId:venue,buildingId:venue});

test('Alba: actual spoken invitation, free slot after a shift and distinct presence evidence survive reload',()=>{
 const people=['alba','vega','ines'].map((id,i)=>({...characters.find(n=>n.id===id),
  x:i*.74,z:0,plan:{...free},route:[],energy:86,hunger:24,toilet:31,social:i?63:14}));
 const [alba,vega,ines]=people;
 // All actors retain the game's roles and profiles. The encounter and availability
 // are fixed test inputs; venue presence is fed separately to the real scheduler.
 const planAt=(id,m)=>id==='vega'&&m>=1020&&m<1100?shift:free;
 const daybook=createCityDaybook({residents:people,planAt}),events=[];
 const deps={residents:people,planAt,places:{place:{}},motivated:true,
  relation:(a,b)=>[a,b].includes('ines')?null:{love:65,friendship:63},
  onAction:r=>{events.push(r);daybook.recordMeeting(r);}};
 const outings=createCityOutings(deps);
 const start={minute:1020,visibleRoom:'b1:place',visibleActors:[alba,vega],locate:()=>({type:'venue',venueId:'place',buildingId:'b1'})};
 const ambient=createNeighbourLife({residents:people,outings,realTime:true,groundedOnly:true,canInteract:(a,b)=>a.id!=='ines'&&b.id!=='ines'});
 const draft=outings.scene(alba,vega,{minute:start.minute,place:'place'});
 assert.equal(draft.outing.from,'alba');assert.ok(draft.outing.start>=1100);
 assert.deepEqual(outings.report('alba'),[],'proposal is not an invitation receipt');
 for(let i=0;i<180&&!events.length;i++)ambient.advance({...start,time:i*.25});
 assert.equal(events.length,1);
 const [row]=events;assert.equal(row.from,'alba');assert.equal(row.to,'vega');
 assert.equal(row.status,'planned');assert.equal(row.metAt,null);assert.ok(row.start>=1100);
 assert.equal(outings.report('ines').length,0,'being nearby does not make the third resident a guest');
 const record=ambient.archive().rows.find(r=>r.lines.some(([id,line])=>id==='alba'&&/Ça te dirait/.test(line)));
 assert.ok(record,'only a genuinely spoken invitation is counted');
 assert.ok(record.lines.some(([id,line])=>id==='vega'&&/retrouve|m’arrange/.test(line)));
 assert.equal(outings.plan(vega,shift,row.start),null,'work retains priority even after the outing was booked');
 const agenda=residentAgenda('vega',1098,(id,m)=>planAt(id,m)===shift?shift:outings.bookedSlot(id,m)||free);
 assert.ok(agenda.some(x=>x.kind==='work'&&!x.confirmed));
 assert.ok(agenda.some(x=>x.start===row.start&&x.confirmed));
 alba.plan=outings.plan(alba,free,row.start);vega.plan=outings.plan(vega,free,row.start);
 outings.advance({minute:row.start,locate:n=>n===alba?present('place'):null});
 assert.equal(outings.report('alba')[0].status,'planned');
 vega.route=[{x:1,z:0}];
 outings.advance({minute:row.start+1,locate:()=>present('place')});
 assert.equal(outings.report('alba')[0].status,'planned','an actor walking to the venue does not count');
 vega.route=[];
 outings.advance({minute:row.start+2,locate:n=>n===alba?present('place'):present('cafe')});
 assert.equal(events.length,1);
 outings.advance({minute:row.start+3,locate:()=>present('place')});
 assert.equal(events.at(-1).status,'met');
 assert.equal(events.at(-1).metAt,row.start+3);
 outings.advance({minute:row.start+4,locate:()=>present('place')});
 assert.equal(events.length,2);
 const reload=o=>JSON.parse(JSON.stringify(o.snapshot()));
 assert.deepEqual(createCityOutings({...deps,saved:reload(outings)}).report('vega'),outings.report('vega'));
 assert.ok(createNeighbourLife({residents:people,saved:reload(ambient)}).archive().rows.some(r=>r.eventId===record.eventId));
 const restored=createCityDaybook({residents:people,planAt,saved:reload(daybook)});
 assert.deepEqual(restored.snapshot(),daybook.snapshot());
 assert.equal(restored.recordMeeting(events.at(-1)),false,'no duplicate receipt after reload');
});
