// A what-if budget for the fictional city. It reads witnessed salary receipts
// and actual catalog prices. No resident is charged, moved or assigned a lease.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {PLAYER_HOME_UNITS} from '../public/player-housing.js';
import {PLAYER_SHOP_PRODUCTS} from '../public/player-shop-orders.js';
import {createAirMobility} from '../public/air-mobility.js';

const DAYS=7, foodIds=['pain','fruits','soupe'];
export function weeklyLivingScenarios(){
 const house=PLAYER_HOME_UNITS.find(u=>u.id==='chez-cindy-studio');
 const grocery=foodIds.map(id=>PLAYER_SHOP_PRODUCTS.epicerie.find(p=>p.id===id));
 const air=createAirMobility(), fare=air.quote('player','garden','market')?.standardPrice;
 if(!house||grocery.some(x=>!x)||!Number.isSafeInteger(fare))throw Error('The reference catalog prices cannot be checked.');
 const foodPerDay=grocery.reduce((total,p)=>total+p.price,0);
 const assumptions={foodPerDay,items:grocery.map(({id,price})=>({id,price})),weeklyPlayerStudioRent:house.rent,
  leisureEnvelope:8,route:['garden','market'],singleFare:fare};
 return {assumptions,scenarios:[
  {id:'walk',rent:house.rent,transit:0,leisure:assumptions.leisureEnvelope},
  {id:'two-return-taxi-trips',rent:house.rent,transit:fare*4,leisure:assumptions.leisureEnvelope}
 ].map(s=>({...s,referenceRequired:foodPerDay*DAYS+s.rent+s.transit+s.leisure}))};
}

export function auditWeeklyLivingBudget(balance){
 const rows=balance?.days;
 if(!Array.isArray(rows)) throw Error('A recorded balance is required.');
 const people=new Map();
 for(const r of rows){
  if(r.fullDay!==true)continue;
  if(typeof r.id!=='string'||![r.day,r.creditsEarned,r.paidMealCredits,r.pantryCredits].every(n=>Number.isSafeInteger(n)&&n>=0))
   throw Error('Daily salary and food-expense receipts are required.');
  const rs=people.get(r.id)||new Map();
  if(rs.has(r.day))throw Error('Duplicate resident day.');
  rs.set(r.day,r);people.set(r.id,rs);
 }
 if(!people.size)throw Error('No full calendar days available.');
 const reference=weeklyLivingScenarios(),residents=[];
 let from=null,until=null;
 for(const [id,rs] of people){
  const calendar=[...rs.keys()].sort((a,b)=>a-b);
  if(calendar.length!==DAYS||calendar.some((d,i)=>d!==calendar[0]+i))throw Error('Seven consecutive full days per resident are required.');
  from??=calendar[0];until??=calendar.at(-1);
  if(calendar[0]!==from||calendar.at(-1)!==until)throw Error('Residents must share the same week.');
  const wages=[...rs.values()].reduce((a,r)=>a+r.creditsEarned,0),
    foodRecorded=[...rs.values()].reduce((a,r)=>a+r.paidMealCredits+r.pantryCredits,0);
  // A free emergency meal or a starter pantry can't make a recurring weekly
  // grocery budget artificially affordable. Never add past food spend twice.
  const foodBudget=Math.max(foodRecorded,DAYS*reference.assumptions.foodPerDay);
  const cases=reference.scenarios.map(s=>{
   const minimum=foodBudget+s.rent+s.transit,left=wages-minimum;
   return {id:s.id,minimum,left,afterLeisure:left-s.leisure,essentialsCovered:left>=0,leisureCovered:left>=s.leisure};
  });
  residents.push({id,wages,foodRecorded,foodBudget,cases});
 }
 return {period:{from,until},...reference,limits:[
  'No charges: housing prices are from the player listings, not active NPC rent agreements.',
  'Food prices are a repeatable budget benchmark, not proof the shops remain stocked.',
  'The walking or sample taxi trips and leisure envelope are scenarios, not observed travel or activity.',
  'Counts payslips only, not opening savings, trading income, benefits, gifts or employer-funded transport.'
 ],residents};
}
if(process.argv[1]&&process.argv[2]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const raw=JSON.parse(readFileSync(process.argv[2],'utf8'));
 console.log(JSON.stringify(auditWeeklyLivingBudget(raw.lifeBalance??raw),null,2));
}
