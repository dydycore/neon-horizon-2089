import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ECHO_TOPICS,echoTopic,echoReply,echoPerform} from '../public/echo-interface.js';
const state=Object.freeze({water:Object.freeze({potable:8,raw:23}),coffee:Object.freeze({open:true,beans:5}),cantine:Object.freeze({open:true,ready:2}),publicTap:Object.freeze({id:'bibliotheque',name:'Mnémothèque des voix'})});
test('Écho recognises municipal subjects and does not invent private capabilities',()=>{
 for(const [q,t] of [['où boire?','water'],['Où est la CITERNE ?','water'],['Le café est-il ouvert?','coffee'],['Où manger ?','food'],['quel horaire ici?','here'],['numéro privé de Maya','home'],['ouvre une console arbitraire','home']])assert.equal(echoTopic(q),t);
 assert.equal(ECHO_TOPICS.length,4);
});
test('Écho distinguishes stock, availability and an action that has not happened',()=>{
 const w=echoReply('water',state);
 assert.match(w.message,/8 unités d’eau traitée.*23 unités brutes/);assert.deepEqual(w.actions.map(a=>a.id),['route:bibliotheque','route:place']);
 const dry=echoReply('water',{...state,water:{potable:0,raw:19}});
 assert.match(dry.message,/à sec.*gourde déjà remplie.*Refuge/);assert.deepEqual(dry.actions.map(a=>a.id),['route:place']);
 assert.match(echoReply('coffee',state).message,/seulement si quelqu’un est au poste/);
 assert.match(echoReply('coffee',{...state,coffee:{open:false,beans:6}}).message,/n’est pas ouvert/);
 assert.match(echoReply('coffee',{...state,coffee:{open:true,beans:0}}).message,/court de grains/);
 assert.deepEqual(echoReply('food',{...state,cantine:{open:false,ready:2}}).actions.map(a=>a.id),['route:place']);
 assert.match(echoReply('food',state).message,/2 portions sont prêtes/);
});
test('Écho routes only to the explicit public services; rejected, paused and stale commands do not run',()=>{
 const log=[],route=v=>{log.push(v);return v!=='bar';};
 const flags={owned:true,paused:false,hidden:false};
 for(const key of ['route:private','buy:coffee','__proto__','transfer:credits'])assert.equal(echoPerform(key,flags,route),false);
 for(const flag of [{owned:false},{paused:true},{hidden:true}])assert.equal(echoPerform('route:cafe',{...flags,...flag},route),false);
 assert.deepEqual(log,[]);
 assert.ok(echoPerform('route:cafe',flags,route));assert.equal(echoPerform('route:bar',flags,route),false);
 assert.deepEqual(log,['cafe','bar']);
});
test('the actual game mounts the same character in Firmament, authorised tablets and scoped computers',()=>{
 const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
 const game=read('public/game.js'),tablets=read('public/tablet-interface.js');
 assert.match(game,/card\(services,'echo'.*openCityPhone\('echo'\)/);
 assert.match(game,/Parler à Écho sur cet ordinateur/);
 assert.match(game,/tabletInterface=createTabletInterface\(\{onEcho:\(\)=>openCityPhone\('echo'\)/);
 assert.match(tablets,/Parler à Écho[\s\S]{0,180}!readView\(tabletId\)[\s\S]{0,65}onEcho\(\)/);
 assert.match(game,/echoPerform\(a.id,context\(\),id=>explore.routeToVenue\(id\)\)/);
 assert.match(game,/phoneTab==='echo'&&phoneContent.contains\(consoleView\)/);
 assert.doesNotMatch(read('public/echo-interface.js'),/fetch\(|localStorage|eval\(/);
});

test('the mounted console reads live state and the actual control does not work after its screen is detached',()=>{
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const body=source.slice(source.indexOf('function renderEchoConsole(){'),source.indexOf('function renderFirmament(){'));
 class El{
  constructor(tag,label=''){this.tag=tag;this.textContent=label;this.children=[];}
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=children;}
  setAttribute(){}
  contains(x){return this.children.includes(x);}
 }
 const textEl=(tag,label)=>new El(tag,label);
 const actionButton=(label,onclick)=>Object.assign(new El('button',label),{onclick});
 const phoneContent=new El('root'),dialog={open:true,close(){this.open=false;}},routes=[];
 let potable=3,open=true,terminalOpen=true,session={owned:true};
 let cantine={ready:0,awaitingDeposit:true};
 const ex={current:{venueId:'cafe',buildingId:'venue-build'},catalog:{buildings:[{id:'venue-build',door:{x:10,z:1}}]},residentLocations:()=>({}),routeToVenue:id=>{routes.push(id);return true;}};
 new Function('api',`const {textEl,actionButton,phoneContent,phoneDialog,explore,life,worldSession,PLACES,player,cityWater,foodChain,cafeBeans,document,ECHO_TOPICS,echoTopic,echoReply,echoPerform,getVenueServiceStatus,shopTerminalOpen,echoLiaison}=api;
 let phoneFocus='cafe',phoneTab='echo',serviceCatalog={},npcs=[];function openCityPhone(){}
 `+body+'renderEchoConsole();')({
  textEl,actionButton,phoneContent,phoneDialog:dialog,explore:ex,life:{minute:650,paused:false},worldSession:session,
  PLACES:{cafe:{x:10,z:0,name:'Café'},bar:{x:-6,z:0,name:'Virage'},bibliotheque:{x:5,z:8,name:'Mnémothèque'}},player:{x:0,z:0},
  cityWater:{view:()=>({potable,raw:9})},foodChain:{menu:()=>cantine},cafeBeans:3,
  document:{hidden:false,createElement:tag=>new El(tag)},
  shopTerminalOpen:()=>terminalOpen,echoLiaison:{consultWater:()=>null},ECHO_TOPICS,echoTopic,echoReply,echoPerform,getVenueServiceStatus:id=>({venueOpen:open&&['cafe','cantine'].includes(id),label:open?'Ouvert':'Fermé',deskOpen:false})
 });
 const [consoleView]=phoneContent.children,[banner,options,out,choices,form]=consoleView.children;
 assert.equal(banner.children[0].src,'/echo-portrait.svg');
 options.children[2].onclick();assert.match(out.textContent,/pas encore été déposé/);
 assert.deepEqual(choices.children.map(x=>x.textContent),['À pied vers le Refuge']);
 cantine={ready:1};
 options.children[2].onclick();assert.match(out.textContent,/1 portion est prête au terminal/);
 assert.deepEqual(choices.children.map(x=>x.textContent),['À pied vers la Cantine','À pied vers le Refuge']);
 const oldCanteen=choices.children[0];
 cantine={ready:0};oldCanteen.onclick();
 assert.deepEqual(routes,[],'une portion vendue depuis la réponse ne déclenche pas un trajet');
 assert.match(out.textContent,/aucun bol/);
 assert.deepEqual(choices.children.map(x=>x.textContent),['À pied vers le Refuge']);
 cantine={ready:1};oldCanteen.onclick();
 assert.deepEqual(routes,[],'un bouton retiré ne déclenche pas de trajet même si le stock revient');
 terminalOpen=false;options.children[2].onclick();
 assert.match(out.textContent,/Cantine est fermée/);
 assert.deepEqual(choices.children.map(x=>x.textContent),['À pied vers le Refuge']);
 options.children[0].onclick();assert.match(out.textContent,/3 unités d’eau traitée/);
 potable=0;form.children[1].value='Où boire ?';form.onsubmit({preventDefault(){}});
 assert.match(out.textContent,/à sec/);
 const refuge=choices.children[0];
 refuge.onclick();assert.deepEqual(routes,['place']);assert.equal(dialog.open,false);
 // Reviving the dialog handle with a different view does not un-stale the former control.
 dialog.open=true;phoneContent.replaceChildren(new El('other'));
 refuge.onclick();assert.deepEqual(routes,['place']);
});

test('Écho distingue la cuisson, le dépôt et le service au terminal avant de proposer un trajet',()=>{
 const reply=(cantine)=>echoReply('food',{cantine});
 const fallback=['route:place'];
 const cooking=reply({open:true,ready:0,preparing:true,cooking:{atPlate:true,remaining:3}});
 assert.match(cooking.message,/cuisson est en cours/i);
 assert.deepEqual(cooking.actions.map(a=>a.id),fallback);
 const prepped=reply({open:true,ready:0,awaitingDeposit:true});
 assert.match(prepped.message,/cuit.*pas encore.*déposé/i);
 assert.deepEqual(prepped.actions.map(a=>a.id),fallback);
 const depleted=reply({open:true,ready:0});
 assert.match(depleted.message,/n’a aucun bol/i);
 const available=reply({open:true,ready:1,awaitingDeposit:true});
 assert.match(available.message,/1 portion est prête.*terminal/i);
 assert.deepEqual(available.actions.map(a=>a.id),['route:cantine','route:place']);
 const closed=reply({open:false,ready:1});
 assert.match(closed.message,/fermée/i);
 assert.deepEqual(closed.actions.map(a=>a.id),fallback);
});
