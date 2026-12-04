// Read-only audit of a finite forecast. It never creates a simulation, reads a
// save, calls a model, or converts a plan into evidence of arrival/execution.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {characters} from '../characters.mjs';
import {buildServiceCatalog,cityVenueOpenAt,SERVICE_PLACES} from '../services.mjs';
import {lifePlan,supperPlan,LIFE_PROFILES,PLACES} from '../simulation.mjs';

const DAY=1440,MAX_MINUTE=1e8;
export const FORECAST_OPTIONS=Object.freeze({parkPlans:true,pocketVisits:true,greenhouseWork:true});
const KINDS=['work','meal','hygiene','rest','leisure','errand','social'];
const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
const codeSort=(a,b)=>a<b?-1:a>b?1:0;
const knownPlace=id=>id==='home'||Object.hasOwn(PLACES,id)||Object.hasOwn(SERVICE_PLACES,id);
const durationRange=ns=>[Math.min(...ns),Math.max(...ns)];
const clock=m=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
const samePlan=(a,b)=>a&&a.key===b.key&&a.kind===b.kind&&a.place===b.place&&a.stage===b.stage&&a.label===b.label&&
 a.meetingId===b.meetingId&&a.with===b.companionId&&a.area===(b.pocketPark||b.stewardVenue)&&a.station===b.gardenWorkStation&&
 a.indoors===!!b.serviceInterior&&a.outdoors===!!b.outdoor&&a.x===b.streetPoint?.x&&a.z===b.streetPoint?.z;
const stamp=p=>[p.kind,p.place,p.stage,p.label,p.meetingId||'',p.with||'',p.area||'',p.station||'',p.indoors,p.outdoors,p.x??'',p.z??''].join('|');
function withoutAbsoluteDate(blocks,dayStart){
 const merged=[];
 for(const p of blocks){
  const prev=merged.at(-1),signature=stamp(p);
  if(prev?.signature===signature&&prev.end===p.start)prev.end=p.end;
  else merged.push({start:p.start,end:p.end,signature});
 }
 return merged.map(p=>`${p.start-dayStart}-${p.end-dayStart}:${p.signature}`).join('\n');
}
const forecast=(id,m)=>{const p=lifePlan(id,m,FORECAST_OPTIONS);return supperPlan(id,p,m)||p;};
const shouldCheckVenue=p=>p.place!=='home'&&p.kind!=='work'&&!p.outdoor&&p.kind!=='rest'&&p.kind!=='hygiene';
const sum=(rows,read)=>rows.reduce((total,n)=>total+read(n),0);

export function auditMonthPlanning({startDay=1,days=30,cast=characters}={}){
 if(!Number.isSafeInteger(startDay)||startDay<1||!Number.isInteger(days)||days<1||days>62||(startDay+days-1)*DAY>MAX_MINUTE)
  throw new RangeError('startDay ≥ 1, days de 1 à 62 et borne dans l’horloge du jeu.');
 if(!Array.isArray(cast)||cast.length<1||cast.length>characters.length||new Set(cast.map(n=>n?.id)).size!==cast.length||cast.some(n=>!Object.hasOwn(LIFE_PROFILES,n?.id)))
  throw new TypeError('La liste doit contenir des IDs canoniques uniques.');
 const from=(startDay-1)*DAY,to=from+days*DAY,people=[];
 for(const actor of [...cast].sort((a,b)=>codeSort(a.name,b.name))){
  const id=actor.id,calendar=[],signatures=new Set(),workSignatures=new Set(),quietDays=new Set();
  for(let day=0;day<days;day++){
   const start=from+day*DAY,end=start+DAY,blocks=[],minutes=Object.fromEntries(KINDS.map(k=>[k,0]));
   let current,closed=0,supper=0,mainMeal=0,linked=0,unpaired=0,bath=0;
   for(let m=start;m<end;m++){
    const p=forecast(id,m);
    if(!KINDS.includes(p.kind)||!knownPlace(p.place)||typeof p.key!=='string'||!p.label)throw new Error(`Projection inconnue : ${id}@${m}.`);
    const shut=shouldCheckVenue(p)&&cityVenueOpenAt(catalog,p.place,m)===false;
    if(!samePlan(current,p)||current.closed!==shut){
     current={start:m,end:m+1,key:p.key,kind:p.kind,place:p.place,label:p.label,stage:p.stage,indoors:!!p.serviceInterior,outdoors:!!p.outdoor,closed:shut,
      ...(p.meetingId?{meetingId:p.meetingId,with:p.companionId}:{}),...(p.pocketPark||p.stewardVenue?{area:p.pocketPark||p.stewardVenue}:{}),
      ...(p.gardenWorkStation?{station:p.gardenWorkStation}:{}),...(p.streetPoint?{x:p.streetPoint.x,z:p.streetPoint.z}:{})};
     blocks.push(current);
    }else current.end=m+1;
    minutes[p.kind]++;if(p.stage==='supper')supper++;
    if(p.stage==='meal')mainMeal++;
    if(p.kind==='hygiene')bath++;
    if(p.stage==='personal-home')quietDays.add(day);
    if(shut)closed++;
    if(p.meetingId&&p.companionId&&Object.hasOwn(LIFE_PROFILES,p.companionId)){
     const peer=forecast(p.companionId,m);
     if(peer.meetingId===p.meetingId&&peer.companionId===id&&peer.place===p.place)linked++;else unpaired++;
    }
   }
   // Normalization intentionally ignores the changing numeric plan key. For
   // diversity, merge adjacent equal semantic blocks split only by openings.
   const info=withoutAbsoluteDate(blocks,start);signatures.add(info);
   workSignatures.add(withoutAbsoluteDate(blocks.filter(p=>p.kind==='work'),start));
   calendar.push({day:startDay+day,minutes,closed,supper,mainMeal,linked,unpaired,bath,blocks});
  }
  const coverage=Object.fromEntries(KINDS.map(k=>[k,{days:calendar.filter(c=>c.minutes[k]>0).length,minutesPerDay:durationRange(calendar.map(c=>c.minutes[k]))}]));
  people.push({id,name:actor.name,work:LIFE_PROFILES[id].work,shift:LIFE_PROFILES[id].shift,coverage,
   distinctDays:signatures.size,distinctWorkDays:workSignatures.size,quietDays:quietDays.size,supperDays:calendar.filter(c=>c.supper>0).length,
   closedDays:calendar.filter(c=>c.closed>0).length,closedMinutes:sum(calendar,c=>c.closed),matchedContactMinutes:sum(calendar,c=>c.linked),
   unpairedContactMinutes:sum(calendar,c=>c.unpaired),calendar});
 }
 const flatDays=people.flatMap(n=>n.calendar);
 const totals={residents:people.length,daysPerResident:days,personDays:flatDays.length,projectedMinutes:flatDays.length*DAY,
  segments:sum(flatDays,d=>d.blocks.length),distinctDayRange:durationRange(people.map(n=>n.distinctDays)),distinctWorkRange:durationRange(people.map(n=>n.distinctWorkDays)),
  personDaysWithoutWork:flatDays.filter(d=>!d.minutes.work).length,personDaysWithoutMainMeal:flatDays.filter(d=>!d.mainMeal).length,
  personDaysWithoutRest:flatDays.filter(d=>!d.minutes.rest).length,personDaysWithoutBathroom:flatDays.filter(d=>!d.bath).length,
  personDaysWithSupper:flatDays.filter(d=>d.supper>0).length,closedPersonDays:flatDays.filter(d=>d.closed>0).length,closedMinutes:sum(flatDays,d=>d.closed),
  matchedContactPersonMinutes:sum(flatDays,d=>d.linked),unpairedContactPersonMinutes:sum(flatDays,d=>d.unpaired)};
 return {startDay,endDay:startDay+days-1,from,to,mode:'forecast',totals,people};
}

const normalize=s=>s.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
const minuteOf=s=>Number(s.slice(0,2))*60+Number(s.slice(3));
/** Optional companion to pdftotext -layout. Reads only the four B tables per
 * named dossier; ignores object ledgers, examples, and past event prose. */
export function compareBibleSchedules(text,{cast=characters}={}){
 const lookup=new Map(cast.map(n=>[normalize(n.name),n.id]));const tables=[];let cur=null;
 const cell=/^\s*(\d{2}:\d{2})\s*[–—-]\s*(\d{2}:\d{2})\s{2,}(.+)$/;
 for(const [idx,page]of text.split('\f').entries()){
  const footer=[...page.matchAll(/^\s*PNJ-\d{2}\s*·\s*(\S[^\n]*?)\s{2,}\d{3}\s*$/gm)].at(-1);
  const id=footer&&lookup.get(normalize(footer[1]));
  if(!id){cur=null;continue;}
  if(cur?.id!==id)cur=null;
  for(const line of page.split('\n')){
   const opening=line.match(/^\s*Jour ([1-4]) du cycle\s*$/);
   if(opening){cur={id,cycle:+opening[1],page:idx+1,rows:[]};tables.push(cur);continue;}
   if(!cur)continue;
   if(/^\s*[C-Z]\.\s+/.test(line)){cur=null;break;}
   if(/^\s*PNJ-\d{2}\s*·/.test(line))break;
   const row=cell.exec(line);
   if(row)cur.rows.push({start:minuteOf(row[1]),end:minuteOf(row[2]),label:row[3].trim()});
   else if(cur.rows.length&&/^\s{20,}\S/.test(line))cur.rows.at(-1).label+=' '+line.trim();
  }
 }
 const compare=t=>{
  let pos=0,mismatches=0,withVenue=0,activityDifferences=0,venueDifferences=0;const examples=[];
  for(const r of t.rows){
   if(r.start!==pos||r.start>=r.end||r.end>DAY)throw new Error(`Table B incohérente ${t.id} jour ${t.cycle} p.${t.page}, ${r.label}`);
   pos=r.end;
   const [label,...tail]=r.label.split(/\s+·\s+/); const venue=normalize(tail.join(' · '));
   for(let minute=r.start;minute<r.end;minute++){
    const p=lifePlan(t.id,(t.cycle-1)*DAY+minute);
    const name=PLACES[p.place]?.name||SERVICE_PLACES[p.place]?.name||'';
    if(venue)withVenue++;
    const changedActivity=normalize(p.label)!==normalize(label),changedVenue=!!venue&&normalize(name)!==venue;
    if(!changedActivity&&!changedVenue)continue;
    const actual=p.label+(name?' · '+name:'');mismatches++;if(changedActivity)activityDifferences++;if(changedVenue)venueDifferences++;
    if(examples.length<4&&!examples.some(e=>e.expected===r.label&&e.actual===actual))examples.push({minute,expected:r.label,actual});
   }
  }
  if(pos!==DAY)throw new Error(`Table B incomplète ${t.id} jour ${t.cycle} p.${t.page}, fin ${pos}.`);
  return {id:t.id,cycle:t.cycle,page:t.page,rows:t.rows.length,comparedMinutes:DAY,withVenue,mismatches,activityDifferences,venueDifferences,examples};
 };
 const keys=tables.map(t=>t.id+':'+t.cycle);
 if(new Set(keys).size!==keys.length||keys.length!==cast.length*4)throw new Error(`Tables B trouvées : ${keys.length}; ${cast.length*4} attendues.`);
 const results=tables.map(compare);
 return {tables:results.length,comparedMinutes:sum(results,r=>r.comparedMinutes),exactTables:results.filter(r=>!r.mismatches).length,
  differingMinutes:sum(results,r=>r.mismatches),results};
}

const csv=s=>'"'+String(s??'').replaceAll('"','""')+'"';
const safeCell=s=>String(s??'').replace(/\|/g,'\\|');
export function planningCsv(report){
 const header=['id','nom','jour','début','fin_exclusive','classe','lieu_id','libellé','étape','code_canon','zone','poste','contact_prévu','fermeture_théorique'];
 return [header.map(csv).join(','),...report.people.flatMap(n=>n.calendar.flatMap(d=>d.blocks.map(p=>[
  n.id,n.name,d.day,clock(p.start-(d.day-1)*DAY),clock(p.end-(d.day-1)*DAY),p.kind,p.place,p.label,p.stage,p.key,p.area,p.station,p.with,p.closed?'oui':'non'
 ].map(csv).join(','))))].join('\n')+'\n';
}
export function planningMarkdown(report){
 const t=report.totals;
 return `# Audit de projection, jours ${report.startDay} à ${report.endDay}\n\n`+
 `**${t.residents} habitants × ${t.daysPerResident} jours = ${t.personDays} journées, ${t.projectedMinutes} minutes, ${t.segments} segments.**\n\n`+
 `Prévision seule : aucun trajet, service, repas ni échange n’est confirmé par ce fichier. Les 30 jours sont une fenêtre d’audit, pas le mois grégorien demandé par le cahier.\n\n`+
 `- Journées distinctes par habitant : ${t.distinctDayRange.join(' à ')}. Profils de quarts distincts : ${t.distinctWorkRange.join(' à ')}.\n`+
 `- Jours sans travail / repas principal / sommeil / pause sanitaire prévue : ${t.personDaysWithoutWork} / ${t.personDaysWithoutMainMeal} / ${t.personDaysWithoutRest} / ${t.personDaysWithoutBathroom}.\n`+
 `- Soupers prévus : ${t.personDaysWithSupper} journées. Lieu nominal fermé : ${t.closedPersonDays} journées (${t.closedMinutes} minutes : pas des portes forcées).\n`+
 `- Visites codées concordantes : ${t.matchedContactPersonMinutes} minutes-personne. Non concordantes : ${t.unpairedContactPersonMinutes}.\n`+
 (report.bible?`- Bible B : ${report.bible.exactTables}/${report.bible.tables} tables strictement identiques (activité + lieu), ${report.bible.differingMinutes}/${report.bible.comparedMinutes} minutes différentes.\n`:'')+
 `\n| Habitant | Début du quart de base | Jours distincts | Travail (min/j) | Repos (min/j) | Soupers | Jours à lieu nominal fermé | Minutes de contact concordantes |\n|---|---:|---:|---:|---:|---:|---:|---:|\n`+
 report.people.map(n=>`| ${safeCell(n.name)} | ${clock(n.shift)} | ${n.distinctDays} | ${n.coverage.work.minutesPerDay.join('–')} | ${n.coverage.rest.minutesPerDay.join('–')} | ${n.supperDays} | ${n.closedDays} | ${n.matchedContactMinutes} |`).join('\n')+'\n';
}

function main(args){
 const usage='Usage: node scripts/audit-month-planning.mjs [--start-day 1] [--days 30] [--actor ines] [--format markdown|json|csv] [--bible-text PATH]';
 const opt={startDay:1,days:30};let format='markdown',bible;
 while(args.length){const flag=args.shift();if(flag==='--help'){console.log(usage);return;}
  const value=args.shift();if(!value||value.startsWith('--'))throw new Error(usage);
  if(flag==='--start-day')opt.startDay=Number(value);else if(flag==='--days')opt.days=Number(value);
  else if(flag==='--actor')opt.cast=characters.filter(n=>normalize(n.id)===normalize(value)||normalize(n.name)===normalize(value));
  else if(flag==='--format')format=value;else if(flag==='--bible-text')bible=value;else throw new Error(usage);
 }
 const output={markdown:planningMarkdown,json:r=>JSON.stringify(r,null,2)+'\n',csv:planningCsv}[format];if(!output)throw new Error(usage);
 const report=auditMonthPlanning(opt);if(bible)report.bible=compareBibleSchedules(readFileSync(bible,'utf8'),{cast:opt.cast||characters});
 process.stdout.write(output(report));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main(process.argv.slice(2));
