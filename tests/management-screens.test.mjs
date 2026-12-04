import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {PLAYER_HOME_UNITS,HOUSING_TIERS} from '../public/player-housing.js';
const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
function element(tag,text,className){
 return {tag,text,className,dataset:{},children:[],setAttribute(k,v){this[k]=v},append(...rows){this.children.push(...rows)},prepend(...rows){this.children.unshift(...rows)},replaceChildren(...rows){this.children=rows},querySelectorAll(){return []},querySelector(){return null}};
}
const flatten=node=>[node,...(node.children||[]).flatMap(flatten)];
test('the management phone starts on its app screen, while God displays actions before other services',()=>{
 const phone=html.slice(html.indexOf('<dialog id="cityPhone"'),html.indexOf('<dialog id="busyConversation"'));
 assert.equal((phone.match(/data-phone-tab=/g)||[]).length,8);
 assert.match(phone,/id="phoneHome"/);
 assert.match(game,/cityPhoneButton[^\n]+openCityPhone\('home'\)/);
 assert.match(game,/if\(phoneTab==='home'\)return;/);
 const director=html.slice(html.indexOf('<dialog id="cityDirector"'),html.indexOf('<dialog id="cityEconomy"'));
 assert.match(director,/<option value="actions" selected>Actions et décisions/);
 assert.ok(director.indexOf('directorEvents')<director.indexOf('Services et détails du quartier'));
 assert.match(game,/directorPageLimit\+=12/);
});
test('six compact offers surface pricing and visit, and a valid key calls the real 3D entry adapter',()=>{
 const rows=element('div'),visited=[],asked=[],closures=[];
 const id=PLAYER_HOME_UNITS[0].id,other=PLAYER_HOME_UNITS[1].id;
 const housingDialog={open:true,close:()=>closures.push(true)};
 const buildings=PLAYER_HOME_UNITS.map(u=>({playerHomes:{[u.id]:true},roomFloors:{apartments:{[u.id]:u.floor}},doorNumbers:{apartments:{[u.id]:'401'}},address:{label:'Avenue'}}));
 const host={housingRows:rows,housingDialog,life:{minute:600},
  explore:{catalog:{buildings},survivalView:{credits:35},visitRentalApartment:i=>{visited.push(i);return true}},
  playerHousing:{view:()=>PLAYER_HOME_UNITS.map(u=>({...u,status:'available'}))},
  civicOffices:{housing:i=>i===id?{visit:580,visited:null}:undefined,canVisit:i=>i===id,requestVisit:i=>{asked.push(i);return {ok:true}},journal:()=>[]},
  civicStaff:()=>null,atCivicDesk:()=>false,civicAddress:()=> 'Bureau Régie',civicDay:()=> 'Jour 2',housingAction:()=>{},civicGo:()=>{},
  HOUSING_TIERS,textEl:element,document:{createElement:element},actionButton:(text,onclick,className)=>({...element('button',text,className),onclick})
 };
 const piece=game.slice(game.indexOf('let civicHousingFilter='),game.indexOf('function refugeShiftLine('));
 runInNewContext(piece+';renderPlayerHousing();',host);
 let all=flatten(rows);
 assert.equal(all.filter(n=>n.className==='management-tile').length,6);
 assert.ok(all.some(n=>n.text==='35 cr. disponibles'));
 assert.equal(all.filter(n=>n.text==='Visiter en 3D').length,1);
 assert.equal(all.filter(n=>n.text==='Demander une visite').length,5);
 all.find(n=>n.text==='Visiter en 3D').onclick();all.find(n=>n.text==='Demander une visite').onclick();
 assert.deepEqual(visited,[id]);assert.deepEqual(closures,[true]);assert.deepEqual(asked,[other]);
 all.filter(n=>n.text==='Comparer')[0].onclick();all=flatten(rows);
 all.filter(n=>n.text==='Comparer')[0].onclick();all=flatten(rows);
 const table=all.find(n=>n.className==='housing-comparison-table');
 assert.ok(table);
 const copy=flatten(table).map(n=>n.text).join('|');
 assert.match(copy,/Loyer pour 7 jours\|6 cr\.\|11 cr\./);
 assert.match(copy,/Solde après le loyer\|29 cr\.\|24 cr\./);
 assert.match(copy,/Solde après l’achat\|Il manque 13 cr\.\|Il manque 50 cr\./);
 assert.ok(all.some(n=>n.text==='Reprendre l’offre : '+PLAYER_HOME_UNITS[0].label));
 all.find(n=>n.dataset?.tier==='premium').onclick();all=flatten(rows);
 assert.equal(all.filter(n=>n.className==='management-tile').length,2);
 assert.ok(all.some(n=>n.className==='management-price'&&n.text.includes('36 cr.')));
});

test('God highlights a real job decision and an unexpired reservation without signing from the panel',()=>{
 const rows=element('div'),opened=[];
 const unit=PLAYER_HOME_UNITS[0],life={minute:600};
 const civicOffices={job:{phase:'offered'},housing:id=>id===unit.id?{hold:610,mode:'rent'}:null};
 const context={life,playerHousing:{view:()=>PLAYER_HOME_UNITS},civicOffices,
  directorDialog:{close(){}},openCivicOffice:kind=>opened.push(kind),civicHousingSpotlight:null,civicDay:()=> 'jour 2',
  textEl:element,actionButton:(text,onclick)=>({...element('button',text),onclick}),$:()=>rows};
 const start=game.indexOf('function renderGodAttention()'),stop=game.indexOf('function renderDirector(force=false)',start);
 runInNewContext(game.slice(start,stop)+';renderGodAttention();',context);
 let all=flatten(rows);
 assert.ok(all.some(n=>n.text==='Une offre d’emploi t’attend'));
 assert.ok(all.some(n=>n.text?.includes('6 cr. seulement si tu signes')));
 all.find(n=>n.text==='Voir mon offre').onclick();
 all.find(n=>n.text==='Voir la réservation').onclick();
 assert.deepEqual(opened,['jobs','housing']);assert.equal(context.civicHousingSpotlight,unit.id);
 life.minute=610;civicOffices.job=null;
 runInNewContext(game.slice(start,stop)+';renderGodAttention();',context);
 all=flatten(rows);
 assert.ok(all.some(n=>n.text?.startsWith('Rien à décider')));
 assert.equal(all.filter(n=>n.tag==='button').length,0);
});

test('only a municipal notice tied to a real visit record links to that exact housing offer',()=>{
 const unit=PLAYER_HOME_UNITS[2],sample={from:'npc',kind:'appointment',npcId:'vega',minute:605};
 const rows=[{type:'visit',target:unit.id,actor:'vega',minute:600}];
 const begin=game.indexOf('function housingVisitNotice('),end=game.indexOf('function renderCityTexts(',begin);
 const result=runInNewContext(game.slice(begin,end)+`;[
 housingOfferFromText({...sample,text:housingVisitNotice(unit.label)}),
 housingOfferFromText({...sample,text:housingVisitNotice(unit.label),from:'player'}),
 housingOfferFromText({...sample,text:housingVisitNotice(unit.label),kind:'chat'}),
 housingOfferFromText({...sample,text:housingVisitNotice(unit.label),npcId:'nova'}),
 housingOfferFromText({...sample,text:housingVisitNotice(unit.label),minute:599})
 ]`,{unit,sample,PLAYER_HOME_UNITS,civicOffices:{journal:()=>rows}});
 assert.deepEqual([...result],[unit.id,null,null,null,null]);
});

test('Firmament collects backstage and civic apps without duplicate HUD controls or WhatsApp',()=>{
 assert.match(html,/data-phone-tab="firmament"/);
 assert.match(html,/data-phone-tab="finance"/);
 assert.match(game,/phoneTab==='finance'\)\{renderPlayerFinance\(\);/);
 assert.match(html,/data-phone-tab="texts"[^>]*>[^\n]*?<span>Textos/);
 assert.doesNotMatch(html+game,/whatsapp/i);
 assert.doesNotMatch(html,/data-phone-service="economy"/);
 const beginning=html.indexOf('<aside class="objective">');
 const hud=html.slice(beginning,html.indexOf('</aside>',beginning));
 assert.doesNotMatch(hud,/Coulisses|directorButton|agentsButton/);
 for(const id of ['cityPeopleButton','cityStoriesButton','cityObserverButton','civicJobsButton','playerHousingButton','cityEconomyButton']){
  assert.ok(!hud.includes(id),id);
  assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
 }
 assert.match(html,/<div id="cityServiceRoutes" hidden>.*id="directorButton".*id="agentsButton"/);
 const start=game.indexOf('const pocketServices='),end=game.indexOf('function renderPhone()',start);
 const actions=[],nodes={};
 const selector=id=>nodes[id]??(nodes[id]={...element('div'),open:false,close(){this.open=false;actions.push(id+':close');}});
 const routes=[['God','#directorButton','#cityDirector'],['Angels','#agentsButton','#agentsDialog'],
  ['Finances de la ville','#cityEconomyButton','#cityEconomy']];
 for(const [label,button,dialog] of routes)selector(button).click=()=>{selector(dialog).open=true;actions.push(label+':open');};
 const context={$:selector,phoneDialog:selector('#cityPhone'),phoneContent:element('div'),openCityPhone:tab=>actions.push('phone:'+tab),
  textEl:element,actionButton:(text,onclick)=>({...element('button',text),onclick})};
 runInNewContext(game.slice(start,end)+";renderFirmament();",context);
 const cards=flatten(context.phoneContent).filter(n=>n.tag==='button');
 const labels=cards.map(b=>b.children.find(n=>n.tag==='strong')?.text);
 assert.deepEqual(labels,['God','Angels','Écho','Réseau Aurora','Commandes','Finances de la ville','Textos','Tenues des habitants','Atelier des tenues']);
 for(const [label,,dialog] of routes){
  const from=actions.length;
  cards[labels.indexOf(label)].onclick();
  assert.equal(selector(dialog).open,true);
  const back=selector(dialog).children[0];assert.equal(back.textContent,'Retour à Firmament');back.onclick();
  assert.deepEqual(actions.slice(from),['#cityPhone:close',label+':open',dialog+':close','phone:firmament']);
 }
 for(const [label,tab] of [['Écho','echo'],['Réseau Aurora','network'],['Commandes','orders'],['Textos','texts'],['Tenues des habitants','wardrobe-residents'],['Atelier des tenues','wardrobe']]){
  cards[labels.indexOf(label)].onclick();
  assert.equal(actions.at(-1),'phone:'+tab);
 }
});
