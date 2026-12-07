import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildCityObserver} from '../public/city-observer.js';

class Element {
 children=[]; listeners={}; value=''; textContent=''; open=false;
 append(...contents){this.children.push(...contents);}
 replaceChildren(...contents){this.children=contents;}
 addEventListener(name,fn){this.listeners[name]=fn;}
 after(){}
 setAttribute(name,value){this[name]=value;}
 showModal(){this.open=true;}
 close(){this.open=false;}
}

test('reopening the expanded resident-text panel from either route fetches recent activity',()=>{
 const original=globalThis.document, nodes=new Map(), dialog=new Element();
 globalThis.document={createElement:()=>new Element()};
 dialog.querySelector=key=>{if(!nodes.has(key))nodes.set(key,new Element());return nodes.get(key);};
 const get=dialog.querySelector;
 let activity=[],reads=0;
 try{
  const ui=buildCityObserver({dialog,people:[{id:'ada',name:'Ada'},{id:'lucas',name:'Lucas'}],places:{},
   source:{archiveVersion:0,archive:()=>({version:0,rows:[]})},clock:()=> 'Jour 1',defaultView:true,
   onResidentTexts:()=>{reads++;return activity;}});
  const panel=get('.observer-resident-texts'),list=get('.observer-resident-texts-list');
  ui.open();assert.equal(reads,0,'a collapsed panel does not read the activity');
  panel.open=true;panel.listeners.toggle();
  assert.match(list.children[0].textContent,/Aucun texto/);
  dialog.close();activity=[{from:'ada',to:'lucas',kind:'sent',minute:605,text:'hidden-example'}];
  ui.open();
  assert.equal(list.children[0].textContent,'Jour 1 · 10:05 · Ada → Lucas · message envoyé');
  dialog.close();activity=[{from:'lucas',to:'ada',kind:'reply',minute:610,text:'hidden-reply'},...activity];
  ui.openFor('ada');
  assert.equal(list.children[0].textContent,'Jour 1 · 10:10 · Lucas → Ada · réponse envoyée');
  assert.equal(list.children.length,2);
  assert.equal(reads,3);
 }finally{globalThis.document=original;}
});
