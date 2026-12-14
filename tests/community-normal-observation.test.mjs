import test from 'node:test';
import assert from 'node:assert/strict';
import {auditDailyResidentFlow} from '../scripts/audit-daily-resident-flow.mjs';

// These exact periods were marked "blocked workstation" by the accelerated
// three-day sweep. The clock below uses the actual normal-speed relationship.
for(const q of [
 {id:'alba',start:3636,end:3638,place:'place',label:'Prépare la fête du voisinage',station:true},
 {id:'lila',start:2519.8,end:2521.6,place:'bibliotheque',label:'Consulte une liseuse',station:true},
 {id:'vega',start:3965,end:3967,place:'rue',label:'Vérifie le passage jusqu’à l’entrée',station:false}
])test(q.id+' reaches the real routine at normal speed instead of the accelerated audit fallback',()=>{
 const report=auditDailyResidentFlow({start:q.start,end:q.end,resumeAt:Infinity,rate:1/60,traceId:q.id});
 const witnessed=report.transitions.find(t=>t.place===q.place&&t.label===q.label);
 assert.ok(witnessed,JSON.stringify(report.transitions));
 assert.equal(Boolean(witnessed.station),q.station);
 assert.ok(!report.episodes.some(e=>e.id===q.id&&e.kind==='blocked-workstation'));
});
