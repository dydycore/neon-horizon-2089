import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityAlcohol,validateCityAlcohol,FERMENT_PRICE} from '../public/city-alcohol.js';
import {createCityDirector} from '../public/city-director.js';
import {createSurvival,createSurvivalState,applySurvivalAction} from '../public/survival.js';
const roll=(m,a,b)=>{for(let t=a*4;t<=b*4;t++)m.advance(t/4,{elapsed:.25});};

test('a served glass has an onset; several glasses can alter movement; lived time, not hiding or reload, restores it',()=>{
 const transitions=[],m=createCityAlcohol({onChange:e=>transitions.push(e)});
 m.advance(400,{elapsed:.25});assert.ok(m.drink('player','bar',400));
 assert.equal(m.report().stage,0);assert.ok(m.report().pending>0);assert.equal(m.drink('player','bar',400),false);
 roll(m,400.25,405);assert.ok(m.report().stage>0);assert.ok(m.motion('player')<1);
 assert.ok(m.drink('player','bar',405));roll(m,405.25,411);assert.equal(m.report().stage,3);
 assert.equal(m.drink('player','bar',411),false);assert.equal(m.motion('player'),.65);
 const saved=m.snapshot();assert.ok(validateCityAlcohol(saved,()=>false));
 const restored=createCityAlcohol({saved,onChange:e=>transitions.push(e)});
 restored.advance(null,{paused:true});restored.advance(1001,{elapsed:.25});
 assert.deepEqual(restored.report(),m.report());
 roll(restored,1001.25,1145);assert.equal(restored.report().stage,0);assert.equal(restored.motion(),1);
 assert.ok(transitions.some(e=>e.stage===3)&&transitions.some(e=>!e.stage&&e.before===1));
});

const adult={id:'iris',age:26,credits:35,energy:80,hunger:10,x:5.8,z:-11,plan:{kind:'leisure',place:'bar',key:'visit'}};
const worker={id:'noor',age:30,credits:20,x:5.9,z:-11,plan:{kind:'work',place:'bar',key:'work'}};
const bar=(door=true,desk=true)=>({type:'venue',venueId:'bar',authorized:true,serviceState:{venueOpen:door,deskOpen:desk,staffPresentIds:['noor']}});

test('player’s fictional drink settles at a real open staffed bar, debits and credits exactly once and uses stock',()=>{
 const owner=structuredClone(worker),s=createSurvival({...createSurvivalState(),credits:12});
 const alcohol=createCityAlcohol();let open=true;
 const d=createCityDirector({residents:[owner],resolveVenue:()=>({operatorId:'noor',ownerId:'noor'}),venueOpenAt:()=>open});
 const settle=staff=>alcohol.check('player','bar')&&d.playerBarFerment(100,staff)&&alcohol.drink('player','bar',100);
 assert.equal(s.buyFerment(bar(false),settle).ok,false);
 assert.equal(s.buyFerment(bar(true,false),settle).ok,false);
 open=false;assert.equal(s.buyFerment(bar(),settle).ok,false);open=true;
 assert.equal(s.buyFerment(bar(),settle).ok,true);
 assert.equal(s.view.credits,12-FERMENT_PRICE);assert.equal(owner.credits,20+FERMENT_PRICE);
 assert.equal(d.capacityStatus().food,349);assert.ok(alcohol.report().pending>0);
 assert.equal(s.buyFerment(bar(),settle).ok,false);assert.equal(d.capacityStatus().food,349);
});

test('a resident’s paid ferment only has effects if it is served once by the actual clerk',()=>{
 const visitor=structuredClone(adult),owner=structuredClone(worker);let open=true;
 const alcohol=createCityAlcohol({residents:[visitor,owner]});
 const d=createCityDirector({residents:[visitor,owner],resolveVenue:()=>({ownerId:'noor',operatorId:'noor'}),venueOpenAt:()=>open,
   chooseBarDrink:(n,m,key)=>alcohol.check(n.id,key)?{kind:'ferment',round:1}:null,onBarFerment:alcohol.drink});
 const order=d.marketScene(visitor,owner,{place:'bar',minute:900})?.service;
 assert.ok(order?.kind==='ferment');
 open=false;assert.equal(d.serveBar(order,900),false);assert.equal(alcohol.report(visitor.id).pending,0);
 open=true;assert.equal(d.serveBar(order,900),true);assert.equal(d.serveBar(order,900),false);
 assert.equal(visitor.credits,31);assert.equal(owner.credits,24);assert.ok(alcohol.report(visitor.id).pending>0);
 const minor=createCityAlcohol({residents:[{id:'teen',age:17}]});
 assert.equal(minor.drink('teen','bar',400),false);
});

test('eating after satiety actually uses a portion without giving more than a full gauge',()=>{
 const state=createSurvivalState();state.needs.food=100;
 const result=applySurvivalAction(state,{type:'consume',itemId:'pain',allowSurplus:true},{type:'street'});
 assert.equal(result.ok,true);assert.equal(result.state.inventory.pain,state.inventory.pain-1);
 assert.equal(result.state.needs.food,100);assert.match(result.message,/satiété/);
});
