import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AIR_PADS,AIR_TERMINUS,AIR_PASS,AIR_TERMS,createAirMobility} from '../public/air-mobility.js';
const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const body=source.slice(source.indexOf('function renderAirPhone(){'),source.indexOf('function screenMinute(){'));
class Node{
 constructor(tag,text=''){this.tag=tag;this.textContent=text;this.children=[];this.value_='';}
 append(...children){this.children.push(...children);}
 replaceChildren(...children){this.children=children;this.value_='';}
 setAttribute(){}
 get options(){return this.children.flatMap(x=>x.tag==='option'?[x]:x.options??[]);}
 set value(v){this.value_=v;}
 get value(){return this.value_||(this.tag==='select'?this.options[0]?.value??'':'');}
}
const textEl=(tag,text)=>new Node(tag,text);
const flatten=n=>[n,...(n.children??[]).flatMap(flatten)];
function requestFixture(){
 const from=AIR_PADS.find(x=>x.id==='south'),target=AIR_PADS.find(x=>x.id==='terminus');
 const events=[];let spend=0,available=true,origin=from;
 const airMobility=createAirMobility({balance:()=>30,charge:()=>{spend++;return true;},onEvent:e=>events.push(e.type)});
 const phoneContent=new Node('section');
 const params={AIR_TERMINUS,AIR_PASS,AIR_TERMS,AIR_RIDE_STATUS:{reserved:"Voiture attribuée"},airStop:id=>AIR_PADS.find(x=>x.id===id),canBoardHere:()=>false,airMobility,phoneContent,textEl,
  listAirDestinations:()=>available?[{group:'Lieux',stop:target,label:target.label}]:[],
  currentAirOrigin:()=>origin,life:{paused:false},document:{createTextNode:text=>textEl('span',text)},
  actionButton:(label,fn)=>Object.assign(textEl('button',label),{onclick:fn}),screenMinute:()=>600,
  airLabels:{closed:'Destination fermée.'},explore:{indoors:false},toast:()=>{}};
 const session=new Function(...Object.keys(params),'let airNonce=0,airStatus="",phoneFocus="";'+body+
  'function renderPhone(){phoneContent.replaceChildren();renderAirPhone();}return {renderPhone,status:()=>airStatus};')(...Object.values(params));
 session.renderPhone();
 return {...session,phoneContent,airMobility,events,spend:()=>spend,close(){available=false;},blockOrigin(){origin=null;},
  button:name=>flatten(phoneContent).find(n=>n.tag==='button'&&n.textContent===name)};
}
test('phone checks the chosen destination again at reservation, including a stale keyboard activation',()=>{
 const f=requestFixture(),button=f.button('Réserver');
 assert.equal(button.disabled,false);
 f.close();button.onclick();
 assert.equal(f.airMobility.active(),null);
 assert.deepEqual(f.events,[]);assert.equal(f.spend(),0);
 assert.match(f.status(),/destination|disponible/i);
});
test('refreshing options removes a closed destination and gives no bookable quote',()=>{
 const f=requestFixture(),select=flatten(f.phoneContent).find(n=>n.tag==='select');
 assert.equal(select.options.length,1);
 f.close();f.button('Actualiser la disponibilité').onclick();
 assert.equal(select.options.length,0);
 assert.equal(f.button('Réserver').disabled,true);
 assert.deepEqual(f.events,[]);
});
test('an origin which becomes blocked is rejected, whereas a valid selection still books',()=>{
 const blocked=requestFixture();blocked.blockOrigin();blocked.button('Réserver').onclick();
 assert.equal(blocked.airMobility.active(),null);
 assert.deepEqual(blocked.events,[]);
 const valid=requestFixture();valid.button('Réserver').onclick();
 assert.equal(valid.airMobility.active()?.to,'terminus');
 assert.deepEqual(valid.events,['reservation']);assert.equal(valid.spend(),0);
});
