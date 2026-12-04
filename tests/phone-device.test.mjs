import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {characters} from '../characters.mjs';
import {createCityPhone,PLAYER_PHONE_NUMBER} from '../public/city-phone.js';

const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../public/style.css',import.meta.url),'utf8');
test('Aurora opens straight to apps on the illustrated home screen, with a portrait asset for every resident',()=>{
 const phone=html.slice(html.indexOf('<dialog id="cityPhone"'),html.indexOf('<dialog id="busyConversation"'));
 assert.match(phone,/id="phoneGlanceTime"/);
 assert.equal((phone.match(/<svg viewBox="0 0 24 24">/g)||[]).length,8);
 assert.match(css,/#cityPhone\[data-screen="home"\] \.phone-device::before[^\n]+image\/svg/);
 assert.equal(readdirSync(new URL('../public/portraits/',import.meta.url)).length,characters.length);
 for(const {id} of characters){
  const bytes=readFileSync(new URL('../public/portraits/'+id+'.webp',import.meta.url));
  assert.equal(bytes.toString('ascii',8,12),'WEBP');assert.ok(bytes.length<16000);
 }
});
function element(tag,text,className=''){
 return {tag,text,className,children:[],dataset:{},events:{},parentElement:{scrollTop:10},
  append(...rows){this.children.push(...rows)},replaceChildren(...rows){this.children=rows},
  setAttribute(k,v){this[k]=v},querySelector(selector){return flatten(this).find(node=>'.'+node.className===selector)},
  querySelectorAll:()=>[],addEventListener(k,cb){this.events[k]=cb},focus(){this.focused=true}
 };
}
const flatten=n=>[n,...(n.children||[]).flatMap(flatten)];
test('call UI follows actual dial availability, incoming answer, portrait and hangup',()=>{
 let minute=5,available='busy',saves=0;
 const people=new Map(characters.map(n=>[n.id,n])),phone=createCityPhone();
 assert.equal(phone.exchange({npcId:'hana',minute:1,met:true,present:true,trust:70}).ok,true);
 const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,element('div'));return nodes.get(id);};
 const dialog=$('#cityPhone');
 Object.assign(dialog,{open:false,showModal(){this.open=true},close(){this.open=false;this.events.close?.()}});
 const content=$('#phoneContent'),cues=[];
 const sandbox={phoneDialog:dialog,phoneContent:content,phoneTab:'home',phoneFocus:null,phoneStatus:'',activePhoneCall:null,
  $,cityPhone:phone,phoneNow:()=>({open:true,minute,availability:()=>available}),npcName:i=>people.get(i)?.name,
  life:{get:i=>people.get(i),get minute(){return minute}},started:true,cityTexts:{},tailorOrders:{list:()=>[]},
  phoneDictation:null,disposeMediaMail:null,refreshMediaMail:null,cleanupMediaURLs(){},styles:null,
  document:{createElement:element,querySelectorAll:()=>[]},textEl:element,requestMediaFocus:null,chatNpc:null,keys:{},joy:null,
  soundscape:{cue:i=>cues.push(i)},saveLife:()=>{saves++},PLAYER_PHONE_NUMBER,worldDay:()=>1,phoneStatuses:{answered:'Répondu',busy:'Occupé'},
  formatWorldTime:m=>m+' min',civilGameDate:()=>({label:'1er janvier'}),
  actionButton:(label,onclick,kind)=>({...element('button',label,kind),onclick})};
 runInNewContext(game.slice(game.indexOf('function showPhoneRing('),game.indexOf('function offerPublicVisitAlternative('))+
  game.slice(game.indexOf('function phoneCallStage('),game.indexOf('const busyConversation=')),sandbox);
 const find=label=>flatten(content).find(e=>e.text===label);
 $('#cityPhoneButton').onclick();
 assert.equal(dialog.dataset.screen,'home');assert.equal($('#phoneGlance').hidden,false);
 sandbox.openCityPhone('contacts');
 find('Appeler').onclick();
 assert.equal(dialog.dataset.screen,'contacts');assert.equal(phone.history().at(-1).status,'busy');
 minute++;available='available';find('Appeler').onclick();
 assert.equal(dialog.dataset.screen,'call');assert.equal(phone.history().at(-1).status,'answered');
 const image=flatten(content).find(e=>e.tag==='img');
 assert.equal(image.src,'/portraits/hana.webp');assert.equal(image.hidden,true);
 image.events.load();assert.equal(image.hidden,false);
 find('Raccrocher').onclick();assert.equal(dialog.dataset.screen,'contacts');assert.equal(sandbox.activePhoneCall,null);
 phone.queueReady({npcId:'hana',orderId:'dress:01',minute});minute++;
 phone.advance({minute,open:true,availability:()=>available});
 assert.ok(phone.incoming());sandbox.showPhoneRing(phone.incoming());
 const notice=$('#phoneIncomingNotice');assert.equal(notice.hidden,false);
 const button=notice.children[0];sandbox.showPhoneRing(phone.incoming());assert.equal(notice.children[0],button);
 button.onclick();assert.equal(dialog.dataset.screen,'incoming');assert.ok(phone.incoming());
 find('Répondre').onclick();assert.equal(phone.incoming(),null);assert.equal(dialog.dataset.screen,'call');
 assert.ok(find('Hana'));assert.equal(saves,3);
 assert.deepEqual(cues,['phone-connect','phone-connect','phone-connect']);
 dialog.close();assert.equal(sandbox.activePhoneCall,null);
});
