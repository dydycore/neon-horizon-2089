import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {characters} from '../characters.mjs';
import {createLifeSimulation} from '../simulation.mjs';
import {cityDaylightAt} from '../public/urban-art.js';
import {GAME_SAVE_KEY,SESSION_START_MINUTE,REAL_GAME_MINUTES_PER_SECOND,advanceSessionGame,sessionClockView} from '../public/real-game-clock.js';
const live=(saved=null,now=0,startMinute=SESSION_START_MINUTE)=>createLifeSimulation(characters,saved,now,{offlineCatchUp:false,startMinute,minutesPerSecond:REAL_GAME_MINUTES_PER_SECOND,openAvenue:true});

test('session clock ticks one minute for sixty seconds played, independent of wall-clock time',()=>{
 const life=live();
 for(let i=0;i<600;i++)advanceSessionGame(life,.1);
 assert.ok(Math.abs(life.minute-(SESSION_START_MINUTE+1))<1e-6);
 assert.deepEqual(sessionClockView(life.minute),{day:1,time:'10:01',period:'AM',paused:false,label:'Jour 1 · 10:01 AM'});
});

test('hidden, paused, and suspended sessions do not advance',()=>{
 const life=live();const before=life.snapshot(0);
 assert.equal(advanceSessionGame(life,3,{active:false}),0);
 assert.equal(advanceSessionGame(life,3600),0);
 life.paused=true;assert.equal(advanceSessionGame(life,3),0);life.paused=false;
 assert.deepEqual(life.snapshot(0),before);
 assert.ok(advanceSessionGame(life,3)>0,'a short frame stall counts as active gameplay');
});

test('reopen after days and a changed system clock resumes the exact saved game minute and schedule',()=>{
 const life=live(null,0,955.5);
 advanceSessionGame(life,2.7);
 const saved={...life.snapshot(1000),clockEpochDay:20406}; // legacy metadata must not move the game
 const schedules=life.residents.map(n=>[n.id,n.plan.key,n.credits,n.xp,n.hunger]);
 const reopened=live(saved,4*86_400_000);
 assert.equal(reopened.minute,saved.minute);assert.equal(reopened.offlineMinutes,0);
 assert.deepEqual(reopened.residents.map(n=>[n.id,n.plan.key,n.credits,n.xp,n.hunger]),schedules);
 advanceSessionGame(reopened,1);
 assert.ok(Math.abs(reopened.minute-saved.minute-1/60)<1e-7);
 assert.equal(GAME_SAVE_KEY,'neon-horizon-life-real-v2','the existing save is retained');
});

test('12-hour AM/PM and day number change at game noon and game midnight',()=>{
 assert.equal(sessionClockView(0).label,'Jour 1 · 12:00 AM');
 assert.equal(sessionClockView(719).label,'Jour 1 · 11:59 AM');
 assert.equal(sessionClockView(720).label,'Jour 1 · 12:00 PM');
 assert.equal(sessionClockView(1439).label,'Jour 1 · 11:59 PM');
 assert.equal(sessionClockView(1440,true).label,'Jour 2 · 12:00 AM · Pause');
 assert.equal(cityDaylightAt(720),1);assert.equal(cityDaylightAt(0),0);
 assert.ok(cityDaylightAt(400)>0&&cityDaylightAt(400)<1);
});

test('production uses the saved clock for both display and day/night, with a flush on exit',()=>{
 const src=fs.readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 assert.doesNotMatch(src,/wallGameMinute|gameClockEpoch|life\.alignClock/);
 assert.match(src,/advanceSessionGame\(life,rawElapsed\)/);
 assert.match(src,/sessionClockView\(life.minute,life.paused\)/);
 assert.match(src,/daylight=cityDaylightAt\(life.minute\)/);
 assert.match(src,/addEventListener\('pagehide',\(\)=>\{stopSessionAI\(\);if\(started\)saveLife\(\)/);
 assert.match(src,/function stopSessionAI\(\)\{\s*stopNeighbourAI\(\);stopGodMission\(\);godGeneralRequest\?\.abort\(\);\s*dialogueRequests\.cancelAll/);
 assert.match(html,/id="worldClock" role="timer"/);
 assert.match(html,/id="worldClockPeriod"/);
 assert.match(src,/projectCindyResetSave\(source,\{scope,restartClock:true,physicalEffects:explore.worldConsequences\}\)/);
 assert.match(src,/saveStorage\.setItem\(SAVE_KEY,next\);/);
 assert.match(src,/stopNeighbourAI\(\);worldSession\.release\(\);location\.reload\(\);/);
});

test('new game starts at 10:00 AM while an ordinary reload keeps its saved hour',()=>{
 const fresh=live(null,Date.UTC(2026,10,29,23,17));
 assert.equal(fresh.minute,600);
 assert.equal(sessionClockView(fresh.minute).label,'Jour 1 · 10:00 AM');
 const old=live(null,0,1100).snapshot(1000);
 assert.equal(live(old,40000000).minute,1100);
});

test('every resident knows the fictional date including month transitions, without the device clock',async()=>{
 const {civilGameDate,civilDateQuestion,civilDateConflict,getDemoDialogue}=await import('../lore.mjs');
 const {characters}=await import('../characters.mjs');
 const feb=31*1440;
 assert.equal(civilGameDate(780).label,'1er janvier 2089');
 assert.equal(civilGameDate(feb-1).label,'31 janvier 2089');
 assert.equal(civilGameDate(feb).label,'1er février 2089');
 assert.equal(civilGameDate(365*1440).label,'1er janvier 2090');
 for(const {id} of characters){
  const date=getDemoDialogue({npcId:id,message:'On est en quel mois ?',life:{minute:feb}});
  assert.equal(date.topic,'time',id);assert.match(date.reply,/février 2089/i,id);
  const year=getDemoDialogue({npcId:id,message:'On est en quelle année ?',life:{minute:feb}});
  assert.match(year.reply,/2089/,id);
 }
 assert.equal(civilDateQuestion('Quelle est la date de notre prochain rendez-vous ?'),null);
 assert.equal(civilDateQuestion('Je viens de 2026.'),null);
 assert.equal(getDemoDialogue({npcId:'ada',message:'Quelle date sommes-nous ?',life:{minute:feb}}).clue?.id,'year_2089');
 assert.equal(civilDateConflict('On est en février 2089.',feb),false);
 assert.equal(civilDateConflict('On est en mars 2089.',feb),true);
 assert.equal(civilDateConflict('Aujourd’hui, nous sommes en 2026.',feb),true);
 assert.equal(civilDateConflict('La voyageuse dit venir de 2026.',feb),false);
 assert.equal(civilDateConflict('C’est en mars 2089, la prochaine représentation.',feb),false);
});
