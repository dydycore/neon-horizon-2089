import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';
import {isPlayerGreetingSightClear} from '../public/player-greetings.js';

const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const nearby=game.slice(game.indexOf('function residentWithinReach('),game.indexOf('const AIR_RIDE_STATUS='));
const cardSource=game.slice(game.indexOf('function mediaCard('),game.indexOf(" if(row.status!=='received')return card;",game.indexOf('function mediaCard(')))+'}';

test('a ready personal creation cannot be handed over through a wall, even from a stale button',()=>{
 const wall={x:1.2,z:0,w:.2,d:1,h:2};
 const actor={id:'diego',x:2.4,z:0};
 const row={id:'media:diego:image',npc:'diego',format:'image',status:'ready'};
 let closed=true,receipts=0;
 const view=runInNewContext(nearby+cardSource+';mediaCard',{
  started:true,document:{hidden:false},life:{paused:false,minute:720},player:{x:0,z:0},renderNpcs:[actor],
  explore:{sceneColliders:()=>closed?[wall]:[]},isPlayerGreetingSightClear,
  cityRequests:{pickup:(id,npc,time,near)=>{if(!near)return false;receipts++;return true;}},
  renderPhone(){},textEl(){return {children:[],append(...args){this.children.push(...args);}};},
  actionButton(_label,click){return {click}},npcName:()=>actor.id,MEDIA_TYPES:{image:'Illustration'}
 });
 const button=()=>view(row).children.at(-1);
 assert.equal(button().disabled,true);
 closed=false;
 const exposed=button();
 assert.equal(exposed.disabled,false);
 closed=true;exposed.click();
 assert.equal(receipts,0);
 closed=false;exposed.click();
 assert.equal(receipts,1);
});
