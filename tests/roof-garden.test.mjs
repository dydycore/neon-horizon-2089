import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {characters} from '../characters.mjs';
import {PLACES,LIFE_PROFILES} from '../simulation.mjs';
import {buildInteriorCatalog,ensureSafeEntrances,streetDoorFor,selectStreetEntrance} from '../interiors.mjs';
import {RELATIONSHIP_VENUES} from '../relationships.mjs';
import {buildServiceCatalog} from '../services.mjs';
import {createStreetSpaces} from '../public/street-spaces.js';
import {createPublicTablets} from '../public/public-tablets.js';
import {designUrbanBays} from '../public/urban-art.js';
import {DIRECTOR_PLOTS} from '../public/city-director.js';
import {GROWTH_SITES,growthSiteFootprint} from '../public/city-expansion.js';
import {createAirMobility,airDoorStop,airCurbStop,airRoofTerraces,validateAirMobility} from '../public/air-mobility.js';

const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const snippet=game.slice(game.indexOf('let seed=7814'),game.indexOf('const vertexSrc'));
const buildings=new Function(snippet+';return [...colliders,{x:0,z:-115,w:16,d:13,h:64}];')();
const catalog=ensureSafeEntrances(buildInteriorCatalog(buildings,characters,{...PLACES,...Object.fromEntries(RELATIONSHIP_VENUES.map(v=>[v.id,{name:v.label,...v.position}]))},{streetFrontages:true}));
const spaces=createStreetSpaces();
const tablets=createPublicTablets({catalog,places:PLACES,relationshipVenues:RELATIONSHIP_VENUES,serviceCatalog:buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES}),streetSpaces:spaces.spaces});
const fixed=[...buildings,...spaces.colliders,...tablets.colliders,...DIRECTOR_PLOTS.map(p=>({x:p.x,z:p.z,w:2.6,d:3.65}))];
const expansion=GROWTH_SITES.map(p=>growthSiteFootprint(p));
const canStand=(x,z,r)=>Math.abs(x)+r<=65&&z>=-105+r&&z<=32-r&&![...fixed,...expansion].some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);
import {GARDEN_ROOF_ID,GARDEN_PLANT_MINUTES,GARDEN_BERRY_MINUTES,ROOF_BERRY_SEED,ROOF_BERRY_FRUIT,roofGardenLayout,gardenWalkable,roofBedInReach,createRoofGarden,validateRoofGarden} from '../public/roof-garden.js';
import {createSurvival} from '../public/survival.js';
import {createCityWater} from '../public/city-water.js';

test('the 101 roof has a reachable public threshold, a walkable landing and a solid bed off the taxi pad',()=>{
 const roof=airRoofTerraces(catalog.buildings).find(r=>r.id===GARDEN_ROOF_ID),layout=roofGardenLayout(roof);
 const building=catalog.buildings.find(b=>b.id===roof.buildingId);
 const stop=airDoorStop('block:'+building.id,building.door,building.address.label,{canStand,buildingId:building.id});
 assert.ok(stop&&canStand(stop.x,stop.z,.22));
 assert.equal(roof.height>10,true);
 assert.ok(gardenWalkable(roof,roof.x,roof.z)&&gardenWalkable(roof,layout.arrival.x,layout.arrival.z));
 assert.equal(gardenWalkable(roof,layout.bed.x,layout.bed.z),false);
 assert.equal(roofBedInReach(roof,{x:layout.bed.x,z:layout.bed.z+1.25}),true);
 assert.equal(roofBedInReach(roof,layout.arrival),false);
 assert.equal(roofBedInReach({...roof,id:'roof:building-15'},{x:layout.bed.x,z:layout.bed.z+1.25}),false);
 for(let z=layout.arrival.z;z>=layout.bed.z+1.25;z-=.15)assert.ok(gardenWalkable(roof,roof.x,z));
 assert.match(game,/function useGardenLift[\s\S]*?gardenMode\(\)!==mode[\s\S]*?airRoof=mode==='up'\?gardenRoof:null/);
 assert.match(game,/function updateRoofGarden[\s\S]*?roofGarden\.apply[\s\S]*?moveBagItem\('fruit_toit',count\)/);
});
test('all three resources are mandatory, finite and inaccessible when away from the bed',()=>{
 const m=600,here={near:true,minute:m};
 for(const missing of ['terre','engrais','eau']){
  const g=createRoofGarden();
  for(const id of ['terre','engrais','eau'].filter(id=>id!==missing))assert.ok(g.apply(id,here));
  assert.equal(g.apply(missing,{...here,near:false}),false);
  assert.equal(g.apply('plant',here),false);
  assert.ok(g.apply(missing,here));assert.equal(g.apply(missing,here),false);
  assert.ok(g.apply('plant',here));
  assert.equal(g.view().inputs[missing].stock,1);
  assert.equal(g.apply('plant',here),false);
 }
});
test('played growth preserves its progress, never pays itself twice and puts real fruit in the bag',()=>{
 let g=createRoofGarden(),wallet=createSurvival({version:2,inventory:{fruits:19}});
 const use=(id,m)=>g.apply(id,{near:true,minute:m,receive:q=>wallet.moveBagItem('fruits',q)});
 for(const id of ['terre','engrais','eau','plant'])assert.ok(use(id,600));
 g.advance(601,true);g.advance(2000,true);g.advance(2000,true);
 assert.equal(g.view().remaining,GARDEN_PLANT_MINUTES-1);
 assert.ok(validateRoofGarden(g.snapshot()));g=createRoofGarden(g.snapshot());
 g.advance(3999,false);g.advance(4000,true);
 assert.equal(g.view().remaining,GARDEN_PLANT_MINUTES-1);
 for(let m=4001;m<4000+GARDEN_PLANT_MINUTES;m++)g.advance(m,true);
 assert.equal(g.view().phase,'ready');
 assert.equal(use('harvest',4020),false);assert.equal(wallet.inventoryCount('fruits'),19);
 assert.ok(wallet.moveBagItem('fruits',-1));assert.ok(use('harvest',4020));
 assert.equal(wallet.inventoryCount('fruits'),20);assert.equal(use('harvest',4020),false);
 for(const id of ['terre','engrais','eau','plant'])assert.ok(use(id,4021));
 for(let m=4022;m<=4021+GARDEN_PLANT_MINUTES;m++)g.advance(m,true);
 assert.ok(wallet.moveBagItem('fruits',-2));assert.ok(use('harvest',4040));
 assert.equal(wallet.inventoryCount('fruits'),20);assert.equal(g.view().phase,'depleted');
 assert.equal(g.apply('eau',{near:true,minute:4041}),false);
 assert.ok(validateRoofGarden(g.snapshot()));assert.equal(validateRoofGarden({...g.snapshot(),mask:7}),false);
});

test('live game controls require the right door and bed, with a return to the same address',()=>{
 const roof=airRoofTerraces(catalog.buildings).find(r=>r.id===GARDEN_ROOF_ID),layout=roofGardenLayout(roof);
 const building=catalog.buildings.find(b=>b.id===roof.buildingId);
 const street=airDoorStop('block:'+building.id,building.door,building.address.label,{canStand,buildingId:building.id});
 const start=game.indexOf('function gardenEntry(){'),end=game.indexOf('const airHud=',start);
 const plant=createRoofGarden(),hud={hidden:true,children:[],replaceChildren(...c){this.children=c;},append(c){this.children.push(c);}};
 const inventory=createSurvival({version:2}),player={x:0,z:0};let saves=0;
 const harness=new Function('player','gardenRoof','roofGarden','roofGardenHud','api',`
 const {roofGardenLayout,roofBedInReach,cityWater,ROOF_BERRY_SEED,ROOF_BERRY_FRUIT}=api;
 const life={paused:false,minute:600},document={hidden:false},started=true,explore={indoors:false,moveBagItem:api.move};
 const airPlayer=null,chatNpc=null,$=()=>null,airBlock=()=>api.street,playerGroundAccess=api.canStand,streetPositionSafe=api.canStand;
 const saveLife=api.save,toast=()=>{},textEl=(tag,label)=>({tag,label}),actionButton=(label,click)=>({label,click});
 let airRoof=null,airGroundResidence=null,keys={},joy={},target=null,airUiKey='',gardenHudKey='';
 `+game.slice(start,end)+`return {gardenMode,useGardenLift,updateRoofGarden,get roof(){return airRoof},life};`)(
  player,roof,plant,hud,{roofGardenLayout,roofBedInReach,ROOF_BERRY_SEED,ROOF_BERRY_FRUIT,cityWater:createCityWater(),move:inventory.moveBagItem,street,canStand:(x,z)=>canStand(x,z,.22),save:()=>saves++});
 assert.equal(harness.useGardenLift('up'),false);
 Object.assign(player,street);harness.updateRoofGarden(true);assert.equal(hud.hidden,false);
 hud.children[0].click();assert.equal(harness.roof.id,roof.id);assert.equal(harness.gardenMode(),'down');
 Object.assign(player,{x:layout.bed.x,z:layout.bed.z+1.24});
 assert.equal(harness.useGardenLift('down'),false);
 harness.updateRoofGarden(true);
 for(const name of ['Terre','Engrais','Eau'])hud.children.find(b=>b.label.startsWith('Ajouter · '+name)).click();
 hud.children.find(b=>b.label==='Planter').click();
 for(let i=1;i<=GARDEN_PLANT_MINUTES;i++){harness.life.minute=600+i;harness.updateRoofGarden(true);}
 hud.children.find(b=>b.label==='Récolter · 2 fruits').click();assert.equal(inventory.inventoryCount('fruit_toit'),2);
 Object.assign(player,layout.arrival);harness.updateRoofGarden(true);hud.children[0].click();
 assert.equal(harness.roof,null);assert.deepEqual([player.x,player.z],[street.x,street.z]);assert.ok(saves>=7);
});

test('azure berries consume one actual packet, grow only during played time and enter the bag once',()=>{
 const wallet=createSurvival({version:2,inventory:{[ROOF_BERRY_SEED]:1}});
 let g=createRoofGarden();
 const apply=(action,minute=600,near=true)=>g.apply(action,{near,minute,sowSeed:id=>wallet.moveBagItem(id,-1),
  receive:(amount,id)=>wallet.moveBagItem(id,amount)});
 assert.equal(apply('plant-berries'),false);
 assert.equal(wallet.inventoryCount(ROOF_BERRY_SEED),1);
 for(const key of ['terre','engrais','eau'])assert.equal(apply(key),true);
 assert.equal(apply('plant-berries',600,false),false);
 assert.equal(apply('plant-berries'),true);
 assert.equal(wallet.inventoryCount(ROOF_BERRY_SEED),0);
 assert.equal(wallet.inventoryCount(ROOF_BERRY_FRUIT),0);
 assert.equal(g.view().remaining,GARDEN_BERRY_MINUTES);
 assert.equal(g.view().crop,ROOF_BERRY_FRUIT);
 assert.equal(g.advance(800,true),false);
 assert.equal(apply('harvest',800),false);
 const saved=g.snapshot();
 assert.ok(validateRoofGarden(saved));
 assert.equal(validateRoofGarden({...saved,crop:'unknown'}),false);
 g=createRoofGarden(saved);
 g.advance(600,true);
 for(let m=601;m<=600+GARDEN_BERRY_MINUTES;m++)g.advance(m,true);
 assert.equal(g.view().phase,'ready');
 assert.equal(wallet.inventoryCount(ROOF_BERRY_FRUIT),0);
 assert.ok(apply('harvest',700));
 assert.equal(wallet.inventoryCount(ROOF_BERRY_FRUIT),2);
 assert.equal(wallet.inventoryCount('fruit_toit'),0);
 assert.equal(apply('harvest',701),false);
 assert.equal(g.view().harvested,1);
 for(const key of ['terre','engrais','eau'])assert.equal(apply(key,702),true);
 assert.equal(apply('plant-berries',702),false);
 assert.equal(g.view().phase,'prepared');
 assert.equal(apply('plant',702),true);
 assert.equal(g.view().remaining,GARDEN_PLANT_MINUTES);
});

test('Marché supplies return one used bed to cultivation and are not consumed twice after save',async()=>{
 const {createPlayerShopOrders,validatePlayerShopOrders}=await import('../public/player-shop-orders.js');
 const {createCityDirector}=await import('../public/city-director.js');
 const {createVenueBudgets}=await import('../public/venue-budgets.js');
 const wallet=createSurvival({version:2,credits:20}),water=createCityWater();
 const clerk={id:'maya',credits:40};
 const directory=createCityDirector({residents:[clerk],resolveVenue:()=>({ownerId:'maya',operatorId:'maya'})});
 const bank=createVenueBudgets({venues:()=>[{id:'marche',kind:'commerce',operatorId:'maya'}]});
 directory.installVenueBudgets(bank);
 const old=createPlayerShopOrders().snapshot();
 delete old.stock['marche:terre_toit'];delete old.stock['marche:engrais_toit'];delete old.stock['epicerie:semence_baie_azur'];
 assert.ok(validatePlayerShopOrders(old));
 const shop=createPlayerShopOrders({saved:old,isClerkAtCounter:(venue,id)=>venue==='marche'&&id==='maya',
  balanceOfBuyer:()=>wallet.view.credits,
  settlePurchase:r=>wallet.buyRetailItem(r.item,r.quantity,r.total,()=>directory.settleRetailSale(r))});
 const badge=bank.get('marche').balance;
 const purchase=item=>shop.buy({venue:'marche',clerk:'maya',item,minute:600});
 let roof=createRoofGarden({version:1,harvested:2,mask:0,remaining:null});
 const act=(id,minute,near=true)=>roof.apply(id,{near,minute,consumeKit:wallet.consumeRoofKit,
  receive:(q,crop)=>wallet.moveBagItem(crop,q)});
 assert.ok(purchase('terre_toit').ok);
 assert.equal(act('refill-kit',601),false);
 assert.equal(wallet.inventoryCount('terre_toit'),1);
 assert.ok(purchase('engrais_toit').ok);
 assert.equal(wallet.view.credits,13);
 assert.equal(bank.get('marche').balance,badge+7);
 assert.ok(shop.journal().every(x=>x.type==='sale'&&x.total>0));
 assert.equal(shop.catalogue('epicerie','engrais').length,0);
 assert.equal(act('refill-kit',601,false),false);
 assert.equal(act('refill-kit',602),true);
 assert.equal(wallet.inventoryCount('terre_toit'),0);assert.equal(wallet.inventoryCount('engrais_toit'),0);
 assert.equal(act('refill-kit',603),false);
 assert.equal(roof.view().inputs.eau.stock,1);
 assert.equal(act('plant',603),false);
 assert.ok(act('terre',603));assert.ok(act('engrais',604));
 assert.equal(act('plant',604),false);
 assert.ok(water.draw('irrigation',()=>act('eau',605)));
 assert.ok(act('plant',606));
 roof=createRoofGarden(JSON.parse(JSON.stringify(roof.snapshot())));
 for(let m=607;m<=619;m++)roof.advance(m,true);
 assert.equal(roof.view().phase,'ready');
 assert.ok(act('harvest',620));
 assert.equal(wallet.inventoryCount('fruit_toit'),2);
 assert.equal(roof.view().harvested,3);
 assert.equal(roof.view().phase,'depleted');
 assert.equal(act('harvest',621),false);assert.equal(act('refill-kit',621),false);
 assert.ok(validateRoofGarden(roof.snapshot()));
});
