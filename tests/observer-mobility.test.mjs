import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCityObserver} from '../public/city-observer.js';
import {createObserverMobility} from '../public/observer-mobility.js';
const n={id:'ines',plan:{key:'shift'}};
const street=(x,extra)=>({kind:'street',position:{x,z:0},...extra});
test('distinguishes validated bench use, door obstructions and passage queues; clears private status',()=>{
 const tracker=createObserverMobility();
 const cases=[[street(1,{benchSeated:true}),/Pause assise/],[street(1,{waitReason:'blocked'}),/Entrée obstruée/],[street(1,{waitReason:'queue'}),/passage/]];
 for(const [i,[view,label]] of cases.entries()){tracker.sample(i,600,[n],()=>view);assert.match(tracker.rows()[0].label,label);}
 tracker.sample(3,600,[n],()=>({kind:'private'}));assert.deepEqual(tracker.rows(),[]);
});
test('does not call a stationary person blocked without evidence; a gap resets the observed duration',()=>{
 const track=createObserverMobility();
 for(let t=0;t<=20;t++){track.sample(t,600,[n],()=>street(0));if(t<20)assert.deepEqual(track.rows(),[]);}
 assert.match(track.rows()[0].label,/cause inconnue/);
 track.sample(25,600,[n],()=>street(0));assert.deepEqual(track.rows(),[]);
});
test('repeated physical backtracking on one plan is flagged cautiously; ordinary movement and a new plan are not',()=>{
 const track=createObserverMobility();
 for(const [t,x] of [0,0,2,0,2,0].entries())track.sample(t,600,[n],()=>street(x,{walking:true}));
 assert.match(track.rows()[0].label,/Allers-retours répétés/);
 track.sample(6,600,[{...n,plan:{key:'break'}}],()=>street(0,{walking:true}));assert.deepEqual(track.rows(),[]);
 for(const [t,x] of [1,2,3,4,5,6].entries())track.sample(7+t,600,[n],()=>street(x,{walking:true}));
 assert.deepEqual(track.rows(),[]);
});


test('the movement panel shows only the supplied evidence and does not consume the dialogue queue',()=>{
 class Ui {
  append(...children){(this.children??=[]).push(...children);}
  replaceChildren(...children){this.children=children;}
  addEventListener(k,fn){(this.handlers??={})[k]=fn;}
  after(){}
 }
 globalThis.document={createElement:()=>new Ui()};
 let reads=0,results=[];
 const fields=new Map(),dialog={querySelector(key){
  if(!fields.has(key))fields.set(key,new Ui());return fields.get(key);
 }};
 buildCityObserver({dialog,source:{archive(){reads++;return {rows:[]};}},onMobility:()=>results,
  people:[{id:'ines',name:'Inès'}],places:{},clock:()=>''});
 const panel=dialog.querySelector('.observer-mobility'),list=dialog.querySelector('.observer-mobility-list');
 panel.open=true;panel.handlers.toggle();assert.match(list.children[0].textContent,/Aucune/);
 results=[{id:'ines',minute:601,place:'Dans la rue',label:'Entrée obstruée'}];
 dialog.querySelector('.observer-mobility-refresh').handlers.click();
 assert.equal(list.children[0].textContent,'10:01 · Inès · Dans la rue · Entrée obstruée');assert.equal(reads,0);
});

test('a backtracking warning expires fifteen seconds after the last real reversal, even if the walk flag remains on',()=>{
 const track=createObserverMobility();
 const step=(t,x,walking=true)=>track.sample(t,600,[n],()=>street(x,{walking}));
 for(const [t,x] of [0,0,2,0,2,0].entries())step(t,x);
 assert.match(track.rows()[0].label,/Allers-retours répétés/);
 for(let t=6;t<=20;t++){step(t,0);assert.match(track.rows()[0].label,/Allers-retours répétés/);}
 step(21,0);assert.deepEqual(track.rows(),[],'a fresh frame with the same position is not another reversal');
 for(const [i,x] of [2,0,2,0].entries())step(22+i,x);
 assert.match(track.rows()[0].label,/Allers-retours répétés/,'genuine new backtracking can flag the route again');
 step(26,0,false);assert.match(track.rows()[0].label,/Allers-retours répétés/);
 for(let t=27;t<=41;t++)step(t,0,false);
 assert.deepEqual(track.rows(),[]);
 for(let t=42;t<=46;t++)step(t,0,false);
 assert.match(track.rows()[0].label,/Immobile.*cause inconnue/,'stillness is classified independently');
});

test('a walking pose without actual displacement is flagged only after 20 seconds and clears when the resident moves',()=>{
 const track=createObserverMobility();
 for(let t=0;t<=20;t++){
  track.sample(t,600,[n],()=>street(t%2*.08,{walking:true}));
  if(t<20)assert.deepEqual(track.rows(),[]);
 }
 assert.match(track.rows()[0].label,/Marche sur place.*cause inconnue/);
 track.sample(21,600,[n],()=>street(1,{walking:true}));
 assert.deepEqual(track.rows(),[]);
});

test('ordinary walking never triggers a stationary-walking report',()=>{
 const track=createObserverMobility();
 for(let t=0;t<=35;t++){
  track.sample(t,605,[n],()=>street(t*.35,{walking:true}));
  assert.deepEqual(track.rows(),[]);
 }
});
