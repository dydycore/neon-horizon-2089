// Read-only estimate from authored rosters. No evidence of physical arrival,
// no change to the real clock: estimated wait is an accounting variable only.
import {pathToFileURL} from 'node:url';
import {createCampaignState,advanceCampaign,getCampaignView,CAMPAIGN_PUBLIC_COPIES} from '../campaign.mjs';
import {buildServiceCatalog,cityVenueOpenAt,getVenueServiceStatus} from '../services.mjs';
import {LIFE_PROFILES,PLACES,lifePlan} from '../simulation.mjs';
import {SESSION_START_MINUTE} from '../public/real-game-clock.js';
const MINUTES_PER_DAY=1440;
const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
const forecasts=new Map();
function staffedForecast(venue,minute){
 if(venue==='place')return true;
 if(!cityVenueOpenAt(catalog,venue,minute))return false;
 // The calendar repeats daily for openings, but the full minute and day
 // remain in the cache key so plan variations cannot be glossed over.
 const key=venue+':'+minute;if(forecasts.has(key))return forecasts.get(key);
 const residents=(catalog[venue]?.roster||[]).map(r=>({id:r.npcId,plan:lifePlan(r.npcId,minute,{parkPlans:true,pocketVisits:true,greenhouseWork:true})}));
 const residentLocations=Object.fromEntries(residents.map(n=>[n.id,{type:'venue',venueId:venue}]));
 const forecast=getVenueServiceStatus(venue,{minute,catalog,residents,residentLocations}).venueOpen===true;
 forecasts.set(key,forecast);return forecast;
}
function targets(objective){
 const alternate=CAMPAIGN_PUBLIC_COPIES[objective.pointId];
 return [{venue:objective.venue,kind:'original'},...(alternate?[{venue:alternate.venue,kind:alternate.hall?'hall':'public-copy'}]:[])];
}
const available=(target,m)=>target.kind==='hall'||staffedForecast(target.venue,m);
export function auditCampaignWindows({start=SESSION_START_MINUTE,spacing=2,route='route_gentle'}={}){
 if(!Number.isInteger(start)||start<0||!Number.isInteger(spacing)||spacing<1||spacing>20||!['route_gentle','route_collective'].includes(route))
  throw new TypeError('Paramètres de répétition invalides.');
 const options=new Set(['trace_local',route,'validate_return','return_home']);
 let state=createCampaignState(),minute=start,totalWait=0,maxWait=0;
 const stages=[];
 for(let i=0;i<45;i++){
  const view=getCampaignView(state);if(view.completed)break;
  const index=view.mission.index;
  const stage=stages.find(r=>r.mission===index)||{mission:index,actions:0,wait:0,longestWait:0,source:null};
  if(!stages.includes(stage))stages.push(stage);
  const pending=view.objectives.filter(o=>!o.done&&o.pointId&&view.inspectables.some(p=>p.id===o.pointId));
  let event;
  if(pending.length){
   let possible=null,at=minute;
   for(;at<=minute+MINUTES_PER_DAY*2&&!possible;at++){
    for(const clue of pending){
     const source=targets(clue).find(x=>available(x,at));
     if(source){possible={source,clue,at};break;}
    }
   }
   if(!possible)return {completed:false,blockedMission:index,stages,totalWait,maxWait};
   const wait=possible.at-minute;
   stage.wait+=wait;totalWait+=wait;maxWait=Math.max(wait,maxWait);
   if(wait>stage.longestWait){stage.longestWait=wait;stage.source=possible.source.venue;}
   minute=possible.at;
   event={type:'inspect',pointId:possible.clue.pointId};
  }else{
   const choice=view.actions.find(a=>options.has(a.id));
   if(!choice)throw Error('Commande attendue absente à la mission '+index);
   event={type:'choose',choiceId:choice.id};
  }
  state=advanceCampaign(state,event);
  if(!state.lastEvent.accepted)throw Error('Commande refusée à la mission '+index);
  stage.actions++;minute+=spacing;
 }
 return {completed:getCampaignView(state).completed,stages,totalWait,maxWait};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const summary=[['parcours A','route_gentle'],['parcours B','route_collective']].map(([label,route])=>({label,...auditCampaignWindows({route})}));
 console.log(JSON.stringify({type:'projection calendrier, pas une partie jouée',summary},null,2));
}
