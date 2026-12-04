import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {characters} from '../characters.mjs';
import {lifePlan,PLACES} from '../simulation.mjs';
import {SERVICE_PLACES} from '../services.mjs';
import {auditMonthPlanning,compareBibleSchedules,planningCsv} from '../scripts/audit-month-planning.mjs';
const DAY=1440,people=ids=>characters.filter(n=>ids.includes(n.id));

test('the audit covers all 50 people and every minute of 30 days without a gap or double assignment',()=>{
 const r=auditMonthPlanning();assert.equal(r.mode,'forecast');assert.equal(r.totals.residents,50);
 assert.equal(r.totals.personDays,1500);assert.equal(r.totals.projectedMinutes,2_160_000);
 assert.deepEqual([r.startDay,r.endDay,r.from,r.to],[1,30,0,43_200]);
 assert.equal(new Set(r.people.map(n=>n.id)).size,50);
 for(const n of r.people){
  assert.equal(n.calendar.length,30);assert.ok(n.distinctDays>=1&&n.distinctDays<=30);
  for(const day of n.calendar){
   let pos=(day.day-1)*DAY;
   for(const p of day.blocks){
    assert.equal(p.start,pos);assert.ok(p.end>p.start);pos=p.end;
    assert.ok(p.place==='home'||Object.hasOwn(PLACES,p.place)||Object.hasOwn(SERVICE_PLACES,p.place));
    assert.ok(!('performed' in p)&&!('arrived' in p)&&!('completedAt' in p));
   }
   assert.equal(pos,day.day*DAY);assert.equal(Object.values(day.minutes).reduce((a,b)=>a+b,0),DAY);
  }
 }
});

test('audit rows keep original cross-midnight routine identity, not fabricated completion or new civil date',()=>{
 const report=auditMonthPlanning({startDay:41,days:2,cast:people(['axel'])}),[a,b]=report.people[0].calendar;
 assert.equal(a.blocks.at(-1).key,b.blocks[0].key);
 assert.equal(a.blocks.at(-1).end,b.blocks[0].start);
 assert.deepEqual([a.day,b.day],[41,42]);assert.equal(report.people[0].distinctWorkDays,1);
 const csv=planningCsv(report);
 assert.match(csv,/'?"jour"/);assert.match(csv,/"24:00"/);assert.doesNotMatch(csv,/2089-/);
 assert.throws(()=>auditMonthPlanning({days:0}),RangeError);
 assert.throws(()=>auditMonthPlanning({startDay:7e5,days:30}),RangeError);
 assert.throws(()=>auditMonthPlanning({cast:[{id:'nobody'}]}),TypeError);
});

const clock=m=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
function table(id,cycle){
 const rows=[];let last,from=0;
 for(let minute=0;minute<=DAY;minute++){
  const key=minute<DAY?lifePlan(id,(cycle-1)*DAY+minute).label:null;
  if(minute===0){last=key;continue;}
  if(last!==key){rows.push(`  ${clock(from)}–${clock(minute)}        ${last}`);last=key;from=minute;}
 }
 return `Jour ${cycle} du cycle\n\n${rows.join('\n\n')}`;
}
const footer=n=>`\n\nPNJ-01 · Ada                                                 ${String(n).padStart(3,'0')}\n`;
test('Bible parser isolates the four B tables from the following inventory pages',()=>{
 const text=[1,2,3,4].map(c=>table('ada',c)+(c===4?'\n\nC. Registre matériel consolidé\n                      Ne pas concaténer.':'')+footer(c)).join('\f')+
  '\fParamètres C\n                        Encore une ligne d’inventaire.\n'+footer(5);
 const result=compareBibleSchedules(text,{cast:people(['ada'])});
 assert.equal(result.tables,4);assert.equal(result.exactTables,4);assert.equal(result.differingMinutes,0);
 assert.equal(result.comparedMinutes,5760);
 assert.throws(()=>compareBibleSchedules(text.replace('00:00–','00:30–'),{cast:people(['ada'])}),/incohérente/);
 assert.throws(()=>compareBibleSchedules(text.replace('Jour 3 du cycle','Pas de table'),{cast:people(['ada'])}),/Tables B trouvées/);
});

test('CLI supports a scoped CSV projection, on demand, with no save argument',()=>{
 const dir=new URL('../',import.meta.url);
 const result=spawnSync(process.execPath,['scripts/audit-month-planning.mjs','--actor','Inès','--start-day','30','--days','1','--format','csv'],{cwd:dir,encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
 const rows=result.stdout.trimEnd().split('\n');assert.ok(rows.length>3);
 assert.match(rows[0],/"fin_exclusive"/);assert.ok(rows.slice(1).every(r=>r.startsWith('"ines","Inès","30"')));
});
