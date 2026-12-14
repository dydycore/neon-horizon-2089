import {buildPlayerDossier} from '/player-dossier.js';
import {createPlayerLuggage,LUGGAGE_MODELS} from '/player-luggage.js';
import {createPlayerHeldObject,objectInteraction} from '/player-held-object.js';
import {homeRingState,homeDoorReply} from '/resident-availability.js';
import {createCityDirectory} from '/city-directory.js';
import {ARRIVAL_TRACE,ARRIVAL_NOTE,getArrivalCase} from '/survival.js';
import {selectSceneAction,isSceneActionAvailable} from '/scene-focus.js';
import {buildInteriorCatalog,ensureSafeEntrances,getBuildingFloors,createInteriorRoom,residentInterior,interiorResidentPosition,layoutInteriorResidents,findResidentArrival,streetDoorFor,venueWorkApproach,selectStreetEntrance,nearestAvenueHomeFloor,rememberHomeSceneOrigin,stationClear} from '/interiors.js';
import {getWorldConsequences} from '/world-consequences.js';
import {LOCATIONS,CAMPAIGN_PUBLIC_COPIES,createCampaignState,advanceCampaign,getCampaignView,getCampaignDialogue} from '/campaign.js';
import {modelMesh,MODEL_CREDITS} from '/models.js';
import {createActivities} from '/activities.js';
import {createInteriorMotion} from '/interior-motion.js';
import {createStreetTransitions} from '/street-transitions.js';
import {createPlayerSeating,interiorPlayerSeats,seatingPathClear,PLAYER_APPROACH_RADIUS,MAX_SEAT_DISTANCE} from '/player-seating.js';
import {createStreetSpaces,STREET_BINS,createIndoorSanitaryDoor,PARK_WC,parkToiletOccupant,sanitaryResidentPose} from '/street-spaces.js';
import {NARRATIVE_POINTS,createNarrativeState,advanceNarrative,getNarrativeView} from '/narrative-world.js';
import {createExperiences,recordExperience,getExperienceView} from '/experiences.js';
import {RELATIONSHIP_VENUES} from '/relationships.js';
import {createSurvival,createSurvivalState,SURVIVAL_NEEDS,SURVIVAL_PRODUCTS,RECOVERY_ITEMS,OWNED_GIFT_ITEMS,getShopProducts,getSurvivalServices,getSurvivalServiceIssue,getRecoveryPoints,getInventoryItems,isTransferableInventoryItem,getObjectStatus,INTERACTIVE_OBJECTS,getGiftOffer,REPEATABLE_ACTIVITIES,getRepeatableStatus,FERMENT_PRICE} from '/survival.js';
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
// I opens the inventory; Tab always keeps native keyboard navigation.
export function inventoryShortcut(event,{started=false,blocked=false}={}){
 const target=event?.target;
 return started&&!blocked&&event?.code==='KeyI'&&!event.repeat&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&!event.shiftKey&&
  !target?.isContentEditable&&!target?.closest?.('input,textarea,select,[contenteditable="true"],[role="textbox"]');
}
export function createExploration(host,saved={}){
 let arrivalTrace=saved?.arrivalTrace===true;
 function carryArrivalTrace(){
  if(arrivalTrace)return false;
  arrivalTrace=true;return true;
 }
 const places={...host.places,...Object.fromEntries(RELATIONSHIP_VENUES.map(v=>[v.id,{name:v.label,...v.position}]))};
 const catalog=ensureSafeEntrances(buildInteriorCatalog(host.buildings,host.residents,places,{streetFrontages:host.streetFrontages===true,avenueHousing:host.avenueHousing===true}));let current=null,room=null,campaign=createCampaignState(saved?.campaign),lastUI=0,nearestAction=null,trackBuilding=null,trackVenue=null,liftTrip=null,activityContext=null,interactionVersion=0,sceneVisit=0;
 for(const unit of host.playerHomeUnits||[]){
  const hostId=catalog.frontHousingBlock?.[unit.buildingId],b=catalog.buildings.find(b=>b.id===(hostId||unit.buildingId));
  if(!b||!hostId&&b.floorCount<unit.floor)continue;
  const floor=hostId?nearestAvenueHomeFloor(b,unit.floor):unit.floor;
  if(hostId){rememberHomeSceneOrigin(b,unit.id,unit.buildingId);catalog.homeRelocations[unit.id]=unit.buildingId;}
  const occupied=new Set(Object.values(b.doorNumbers.apartments));let number=floor*100+90;
  while(occupied.has(number))number++;
  b.playerHomes??={};b.playerHomes[unit.id]={...unit,buildingId:b.id,floor};b.apartmentIds.push(unit.id);
  b.roomFloors.apartments[unit.id]=floor;b.doorNumbers.apartments[unit.id]=number;
 }
 const serviceDisplays=[],serviceControls=[];let refreshGardenMenu=null,refreshCafeMachine=null,refreshCafeDishes=null;
 const motion=createInteriorMotion({layoutResidents:layoutInteriorResidents});let motionFrame=-1,motionRender=[];
 // These services contribute to supply even off camera. The job only
 // progresses once the resident reaches a real station.
 const verifiedWorkRooms=new Set(['cafe','cantine','epicerie','boulangerie','gare','jardin','police','marche']);
 const backgroundSocialRooms=new Set(['cafe','bar','jardin','marche','bibliotheque','place','fabrique','atelier','observatoire']);
 const foodRooms=new Map(),foodPlaces=new Set(['jardin','cantine','gare','epicerie','cafe','bar','bibliotheque','fabrique','place','boulangerie','marche','police','atelier','observatoire','cinema','ecole','galerie','jeux','sport','belvedere']);
 const exteriorEntries=catalog.buildings.filter(b=>!b.decorOnly).flatMap(b=>[{b,door:b.door},...(b.storefronts||[]).map(f=>({b,door:f.door,shop:f}))]);
 const streetSpaces=createStreetSpaces({onCue:id=>host.onObservationCue?.(id),management:typeof host.openManagementTerminal==='function',parkToilet:!!host.parkToiletDoor});
 const publicRestAreas=[...streetSpaces.spaces,{id:'place',bounds:{minX:3.5,maxX:7.05,minZ:-46.8,maxZ:-39.7}}];
 const street=createStreetTransitions({catalog,isWalkable:host.streetExactObstacles?undefined:host.isStreetPositionSafe,routeObstacles:host.streetRoutingObstacles,exactObstacles:host.streetExactObstacles,crowdRelief:host.crowdRelief===true,parkSeats:streetSpaces.seats,publicRestAreas,pendingArrivals:saved?.pendingStreetArrivals,pendingDepartures:saved?.pendingStreetDepartures});let streetFrame=-1,streetRender=[],presentedLocations={},doorArrivals=[];
 const rebuildDirectory=()=>createCityDirectory({catalog,residents:host.residents,streetSpaces:streetSpaces.spaces,places,outdoorDestinations:host.outdoorDestinations||[],accessIssue:roomAccessIssue});
 let cityDirectory=rebuildDirectory();
 const seating=createPlayerSeating({player:host.player,getContext:seatingContext});let seatRoom=null,roomSeats=[];
 const resumeLocation=saved?.location;let resumed=false;
 // New arrivals have no loose starter stock: the supplies are in the actual case.
 const fresh=!saved||!Object.keys(saved).length;
 const legacyRestartCase=saved?.luggage?.bags?.some(b=>b.id==='sac_reprise'&&b.owner==='cindy')===true;
 const survival=createSurvival(saved?.survival??(fresh?{...createSurvivalState(),inventory:{}}:undefined),{legacyRestartCase});const heldObject=createPlayerHeldObject({count:survival.inventoryCount,portable:isTransferableInventoryItem,move:survival.moveBagItem,saved:saved?.playerObjects,onCue:id=>host.onCityActionCue?.(id)});let experiences=createExperiences(saved?.experiences),narrative=createNarrativeState(saved?.narrative),visualCycleKey='';
 const luggagePosition=()=>({scene:sceneKey(),x:+host.player.x.toFixed(3),z:+host.player.z.toFixed(3)});
 function atLuggageCloset(store=false){
  const id=current?.residentId,home=findBuilding(current?.buildingId)?.playerHomes?.[id];
  const marker=room?.hotspots?.find(p=>p.storageId==='wardrobe'||p.storageId==='cabinet');
  return !!(home&&marker&&(!store||host.playerHomeStatus?.(id)!=='expired')&&Math.hypot(host.player.x-marker.x,host.player.z-marker.z)<=2.25);
 }
 const starterLuggageId='valise_depart',arrivalBackpackId='sac_reprise';
 const luggageName=bag=>bag.id===starterLuggageId?'Valise de départ':LUGGAGE_MODELS[bag.model].label;
 const starterCase=getArrivalCase(survival.snapshot());
 const migratedLuggage=saved?.luggage??(starterCase.collected?{version:1,bags:[{id:starterLuggageId,model:'suitcase',owner:'cindy',items:{},location:{mode:'ground',pos:{scene:'street',x:starterCase.x,z:starterCase.z}}}]}:undefined); const luggage=createPlayerLuggage(migratedLuggage,{knownResident:id=>host.residents.some(n=>n.id===id),getPosition:luggagePosition,isItem:isTransferableInventoryItem,count:survival.inventoryCount,moveBag:survival.moveBagItem,pay:survival.payFictionalOrder,allowStore:atLuggageCloset});

 // Last public choices survive a reset of Cindy's investigation. The three
 // allowlisted physical changes are independent of her new mission state.
 const durableWorld={version:1};
 for(const [key,values] of Object.entries({gardenPlot:['wild','mosaic'],galleryWall:['blank','versions'],tableMode:['quiet','optional_story']}))
  if(saved?.durableWorld?.version===1&&values.includes(saved.durableWorld[key]))durableWorld[key]=saved.durableWorld[key];
 if(saved?.durableWorld?.version===1&&saved.durableWorld.keepsakeLocked===true)durableWorld.keepsakeLocked=true;
 let effectSource=null,effectCache=null;
 function worldEffects(){if(effectSource!==campaign){
  effectSource=campaign;effectCache=getWorldConsequences(campaign);
  for(const key of ['gardenPlot','galleryWall','tableMode'])if(effectCache[key]==='unchanged'&&durableWorld[key])effectCache[key]=durableWorld[key];
  if(durableWorld.keepsakeLocked){effectCache.keepsake=null;effectCache.notices=effectCache.notices.filter(n=>!n.id.startsWith('something_to_carry:'));}
 }return effectCache;}
 const initialKeepsake=worldEffects().keepsake;if(initialKeepsake)survival.syncKeepsake(initialKeepsake.choiceId);
 const daily=Object.fromEntries(['meal','toilet','rest','leisure'].map(k=>[k,Number.isInteger(saved?.daily?.[k])?Math.max(0,Math.min(9999,saved.daily[k])):0]));
 const visited=new Set((Array.isArray(saved?.visited)?saved.visited:[]).filter(x=>typeof x==='string'&&x.length<100).slice(0,1600)),geometries=new Map();
 let inventoryOrigin=null,panelScope='';
 const panel=el('dialog',null,'explore-panel');panel.id='exploration';panel.setAttribute('aria-labelledby','explorationHeading');
 document.body.append(panel);const close=el('button','×','close icon');close.type='button';close.setAttribute('aria-label','Fermer l’exploration');close.onclick=()=>panel.close();panel.append(close);const body=el('div');panel.append(body);
 panel.addEventListener('close',()=>{
  if(panel.open)return;
  const ownerDocument=panel.ownerDocument||document;
  interactionVersion++;host.clearInput();
  const origin=inventoryOrigin;inventoryOrigin=null;panelScope='';
  inventoryButton.setAttribute('aria-expanded','false');
  close.setAttribute('aria-label','Fermer l’exploration');
  if(!origin)return;
  queueMicrotask(()=>{
   if(panel.open||ownerDocument.querySelector('dialog[open]'))return;
   const control=origin==='button'?inventoryButton:origin==='case'?caseButton:null;
   if(control&&!control.hidden&&control.isConnected!==false)control.focus?.({preventScroll:true});
   else host.focusScene?.();
  });
 });
 panel.addEventListener('cancel',event=>{
  if(panelScope!=='inventory')return;
  event.preventDefault();panel.close();
 });
 const actionButton=el('button',null,'interact scene-action');actionButton.id='sceneAction';actionButton.hidden=true;document.querySelector('#hud').append(actionButton);actionButton.onclick=()=>interact();
 const dropButton=el('button',null,'interact held-drop');dropButton.id='dropHeldItem';dropButton.hidden=true;
 dropButton.textContent='G · Déposer';dropButton.setAttribute('aria-label','Déposer l’objet en main');dropButton.onclick=()=>dropHeld();document.querySelector('#hud').append(dropButton);
 const inventoryRail=el('aside',null,'inventory-rail');inventoryRail.id='inventoryRail';inventoryRail.setAttribute('aria-label','Inventaire rapide de Cindy');
 const inventoryButton=el('button',null,'inventory-shortcut');inventoryButton.id='inventoryQuick';inventoryButton.type='button';
 const walletHUD=el('aside',null,'inventory-wallet-hud'),walletCaption=el('span','CRÉDITS'),walletBalance=el('strong','0','inventory-wallet');
 walletHUD.setAttribute('aria-label','Solde de crédits fictifs');walletHUD.setAttribute('aria-live','polite');walletBalance.id='inventoryWallet';
 walletHUD.append(walletCaption,walletBalance);document.querySelector('#hud').append(walletHUD);
 inventoryButton.append(el('span','Inventaire'),el('kbd','I'));
 inventoryButton.setAttribute('aria-keyshortcuts','I');inventoryButton.setAttribute('aria-haspopup','dialog');
 inventoryButton.setAttribute('aria-controls','exploration');inventoryButton.setAttribute('aria-expanded','false');
 inventoryButton.onclick=()=>{if(!panel.open)inventoryOrigin='button';openInventory();};
 inventoryButton.title='Inventaire · touche I';
 const caseButton=el('button',null,'inventory-case');caseButton.id='inventoryCase';caseButton.type='button';caseButton.hidden=true;
 const caseLabel=el('span','Valise de départ'),caseStatus=el('small','Sur toi');caseButton.append(caseLabel,caseStatus);
 caseButton.onclick=()=>{if(!panel.open)inventoryOrigin='case';const id=caseButton.dataset.bagId;if(id&&luggage.carriedIds().includes(id)&&luggage.access(id))openLuggage(id);else openNeeds();};
 inventoryRail.append(inventoryButton,caseButton);
 if(host.openCivicOffice){
  const jobs=el('button','Trouver du travail','inventory-jobs');jobs.id='inventoryJobs';jobs.type='button';
  jobs.onclick=()=>{if(panel.open)panel.close();host.closeChat();host.openCivicOffice('jobs');};inventoryRail.append(jobs);
 }
 document.querySelector('#hud').append(inventoryRail);
 const roomBar=el('div',null,'room-bar');roomBar.hidden=true;const roomName=el('strong'),directory=el('button','Étages & ascenseur'),leave=el('button','Sortir dans la rue');directory.onclick=()=>openDirectory();leave.onclick=()=>leaveRoom();const roomMission=el('button','Missions');roomMission.onclick=()=>openMissions();const roomActivity=el('button','Activités');roomActivity.onclick=()=>openLocalActivity();roomActivity.hidden=true;const roomObjects=el('button','Objets du lieu');roomObjects.onclick=()=>openObjectList();roomObjects.hidden=true;const roomNotebook=el('button','Repères & témoignages');roomNotebook.onclick=()=>openNotebook();const dossierRoom=el('button','Mon dossier');dossierRoom.onclick=openDossier;roomBar.append(roomName,directory,roomActivity,roomObjects,roomMission,roomNotebook,dossierRoom,leave);document.querySelector('#hud').append(roomBar);
 if(host.openCityView){
  const phone=el('button','Téléphone');phone.type='button';phone.onclick=()=>host.openCityView('phone');roomBar.append(phone);
 }

 const missionButton=el('button','Missions · Le seuil ↗');missionButton.id='missionButton';missionButton.onclick=()=>openMissions();const streetGuide=el('div');streetGuide.id='missionStreetGuide';streetGuide.hidden=true;
 const streetGuideTask=el('small');streetGuideTask.hidden=true;
 streetGuide.append(el('strong'),el('small'),el('small'),streetGuideTask);
 document.querySelector('.objective').append(missionButton,streetGuide);
 const dossierButton=el('button','Mon dossier · enquête ↗','hint-button');dossierButton.id='playerDossierButton';dossierButton.onclick=openDossier;document.querySelector('.objective').append(dossierButton);
 const notebookButton=el('button','Repères & témoignages ↗','hint-button');notebookButton.id='notebookButton';notebookButton.onclick=()=>openNotebook();document.querySelector('.objective').append(notebookButton);
 const cafeButton=el('button','Rejoindre le Café des Aurores ↗','hint-button');cafeButton.id='cafeShortcut';cafeButton.onclick=()=>{if(catalog.venueBuilding.cafe){routeTo(catalog.venueBuilding.cafe,true,'cafe');host.toast('Devant le Café des Aurores · avance vers la porte, puis F pour entrer.');}};document.querySelector('.objective').append(cafeButton);
 const buildingsButton=el('button','Lieux & adresses ↗','hint-button');buildingsButton.onclick=()=>openBuildings();document.querySelector('#mapCanvas').after(buildingsButton);
 const credits=el('details',null,'model-credits');credits.append(el('summary','Modèles 3D et licences'));for(const item of (Array.isArray(MODEL_CREDITS)?MODEL_CREDITS:[MODEL_CREDITS])){const p=el('p',item.title+' · '+item.license+' · ');const a=el('a','Source et licence');a.href=item.licenseUrl||item.sourceUrl||item.url;a.target='_blank';a.rel='noopener noreferrer';p.append(a);credits.append(p);}document.querySelector('#help').append(credits);
 function show(title,eyebrow='EXPLORER AURORA',scope=''){
  interactionVersion++;activityContext=null;refreshGardenMenu=null;refreshCafeMachine=null;refreshCafeDishes=null;serviceDisplays.length=0;serviceControls.length=0;host.clearInput();
  const fresh=!panel.open||panelScope!==scope,heading=el('h2',title);heading.id='explorationHeading';
  panelScope=scope;panel.dataset.explorationScope=scope;if(scope==='inventory'&&!inventoryOrigin)inventoryOrigin='scene';
  inventoryButton.setAttribute('aria-expanded',String(scope==='inventory'));
  close.setAttribute('aria-label',scope==='inventory'?'Fermer l’inventaire':'Fermer l’exploration');
  body.className='';body.replaceChildren(el('div',eyebrow,'eyebrow'),heading);
  for(const d of document.querySelectorAll('dialog[open]'))if(d!==panel)d.close();
  if(!panel.open)panel.showModal();
  if(scope==='inventory'&&(fresh||!document.activeElement||!panel.contains?.(document.activeElement)))close.focus?.({preventScroll:true});
  return body;
 }
 const button=(title,fn,description)=>{const b=el('button',null,'explore-option');b.append(el('strong',title));if(description)b.append(el('small',description));b.onclick=fn;return b;};

 function sceneKey(){return current?room?.id||JSON.stringify(current):'street';}
 let cafeChairPose=saved?.cafeChairPose===1?1:0;
 function availableSeats(){if(!current)return streetSpaces.seats;if(room!==seatRoom){seatRoom=room;roomSeats=interiorPlayerSeats(room);}return roomSeats;}
 function seatingContext(){
  syncPresentation();
  if(current){
   const wc=room?.privacyCabin?.seat||room?.cafeWcSeat;
   const seats=wc&&(seating.seated||currentCabin()?.privateUse(host.player)||room?.cafeWcSeat&&host.cafeWcPrivate?.(room,host.player))?[...availableSeats(),wc]:availableSeats();
   return {key:sceneKey(),authorized:!roomAccessIssue(findBuilding(current.buildingId),current),seats,colliders:currentColliders(),width:room?.width,depth:room?.depth,actors:motionRender};
  }
  const park=parkSeat();
  const seats=park?[...streetSpaces.seats,park]:streetSpaces.seats;
  return {key:'street',authorized:true,seats,colliders:host.getStreetColliders?.()||[...host.buildings,...streetSpaces.colliders],actors:streetRender,isPositionSafe:(x,z,r,ignore)=>host.isStreetPositionSafe?host.isStreetPositionSafe(x,z,r,ignore):x>=-65+r&&x<=65-r&&z>=-105+r&&z<=32-r};
 }
 let seatExitBlocked=false,wcEye=null;
 function wcEyeHeight(){
  const to=seating.eyeHeight;
  if(wcEye&&(wcEye.scene!==sceneKey()||host.reducedMotion?.()))wcEye=null;
  if(!wcEye)return to;
  const t=Math.min(1,Math.max(0,(performance.now()-wcEye.start)/440));
  if(t>=1){wcEye=null;return to;}
  return wcEye.from+(to-wcEye.from)*(t*t*(3-2*t));
 }
 function standAction(){return {label:seatExitBlocked?'Sortie bloquée · Réessayer de se lever':'Se lever',run:()=>standUp()};}
 function standUp({silent=false}={}){
  const wasWc=seating.state?.seat?.sanitary,from=wasWc?wcEyeHeight():0;
  const result=seating.standUp();
  if(!result.ok){
   seatExitBlocked=true;
   nearestAction=standAction();actionButton.hidden=false;actionButton.textContent='F · '+nearestAction.label;
   if(!silent)host.toast(result.message);
   return false;
  }
  seatExitBlocked=false;
  if(result.changed){if(wasWc)wcEye={scene:sceneKey(),start:performance.now(),from};motionFrame=-1;nearestAction=null;actionButton.hidden=true;if(!silent)host.toast(result.message);}
  return true;
 }
 function sitAt(id,expectedScene){
  if(expectedScene!==sceneKey()){host.toast('Cette assise appartient au lieu que vous avez quitté.');return false;}
  const result=seating.sit(id);host.toast(result.message);if(!result.ok)return false;
  host.onSeatVerified?.({scene:expectedScene,seating:seating.state});
  seatExitBlocked=false;motionFrame=-1;panel.close();nearestAction=standAction();actionButton.hidden=false;actionButton.textContent='F · Se lever';return true;
 }
 function actOnSeatHelp(scene,id){
  if(scene!==sceneKey()||host.isAirborne?.()||liftTrip||panel.open)return false;
  const fresh=seating.assess(id);
  if(!fresh.seat||fresh.seat.id!==id)return false;
  if(fresh.reason==='ready')return sitAt(id,scene);
  if(fresh.reason!=='approach')return false;
  const p=host.player,a=fresh.seat.approach,d=Math.hypot(a.x-p.x,a.z-p.z);
  p.yaw=Math.atan2(a.x-p.x,p.z-a.z);p.pitch=0;host.clearInput();
  host.toast('L’assise est devant toi, à '+d.toFixed(1).replace('.',',')+' m. Avance jusqu’à voir « F · S’asseoir ».');
  return true;
 }
 // Recovery of a missing UI action, not of the furniture: verify the same
 // seat and route, then reopen its real controls without setting the pose.
 function reopenSeatAction(scene,id){
  if(scene!==sceneKey()||host.isAirborne?.()||liftTrip)return false;
  const check=seating.assess(id);
  if(check.seat?.id!==id||!['approach','ready'].includes(check.reason))return false;
  openSeat(id);return true;
 }
 function useSceneSeat(id){const seat=availableSeats().find(x=>x.id===id);return !seat?.movable&&seating.status(id).ok?sitAt(id,sceneKey()):openSeat(id);}
 function moveCafeChair(id,placement){
  if(current?.venueId!=='cafe'||!room||!['side','door'].includes(placement)||typeof host.chairMoveIssue!=='function')return false;
  const seat=availableSeats().find(x=>x.id===id&&x.movable);
  if(!seat)return false;
  const usable=seating.status(id);
  if(!usable.ok){host.toast(usable.message);return false;}
  syncPresentation();
  const pose=placement==='door'?'door':1-cafeChairPose;
  const building=findBuilding(current.buildingId);
  const candidate=createInteriorRoom(building,current,host.residents,{worldConsequences:worldEffects(),cafeChairPose:pose});
  const issue=host.chairMoveIssue({...room,colliders:currentColliders()},{...candidate,colliders:[...candidate.colliders,...(host.getRoomPropColliders?.(current,candidate)||[])]},seat.stationId,{actors:motionRender,player:host.player,seatedId:seating.state?.seat?.id});
  const note=issue||(pose==='door'?'Cette proposition n’est pas un emplacement autorisé.':null);
  if(note){host.toast(note);return false;}
  cafeChairPose=pose;refreshObjectGeometry();motionFrame=-1;nearestAction=null;host.save();host.onCityActionCue?.('chair-slide');host.toast(pose===1?'Tu as décalé la chaise. Le passage reste libre.':'Tu as remis la chaise à sa place.');return true;
 }
 function openSeat(id){
  const seat=availableSeats().find(s=>s.id===id);if(!seat)return false;
  const expectedScene=sceneKey(),status=seating.status(id),b=show(seat.label,'PRENDRE PLACE'),version=interactionVersion;
  b.append(el('p',seat.movable?'Tu peux t’asseoir ici ou déplacer la chaise si elle est libre.':'Approche du devant du siège pour t’asseoir.'));
  const approachDistance=Math.hypot(seat.approach.x-host.player.x,seat.approach.z-host.player.z),remaining=Math.max(.1,approachDistance-PLAYER_APPROACH_RADIUS,Math.hypot(seat.x-host.player.x,seat.z-host.player.z)-MAX_SEAT_DISTANCE).toFixed(1).replace('.',',');
  const reason=status.code==='approach'?'Fermez ce panneau, puis rapprochez-vous encore d’environ '+remaining+' m du devant du siège. Le bouton S’asseoir sera disponible une fois le passage et la place libres.':status.message;
  if(!status.ok)b.append(el('p',reason,'survival-note'));
  const sitControl=button('S’asseoir',()=>{if(!panel.open||version!==interactionVersion)return;sitAt(id,expectedScene);},status.ok?'F ou un déplacement pour se relever. Le sac reste accessible avec I.':reason);
  sitControl.disabled=!status.ok;if(!status.ok)sitControl.title=reason;b.append(sitControl);
  if(seat.movable){
   const shift=button(cafeChairPose?'Remettre la chaise à sa place':'Décaler la chaise sur le côté',()=>{
    if(!panel.open||version!==interactionVersion||sceneKey()!==expectedScene)return;
    if(moveCafeChair(id,'side'))panel.close();
   },status.ok?'La chaise bouge dans le café. Tu peux la remettre en place.':reason);
   shift.disabled=!status.ok;b.append(shift);
   if(host.chairVerificationUI?.())b.append(button('Vérifier une pose devant la porte',()=>{
    if(panel.open&&version===interactionVersion&&sceneKey()===expectedScene)moveCafeChair(id,'door');
   },'Test de l’espace autour de la porte.'));
  }
  b.append(el('p','S’asseoir ne restaure pas automatiquement vos besoins. Mangez ou buvez depuis votre sac.','muted'),button('Revenir à la promenade',()=>panel.close()));return true;
 }
 function binAvailable(bin){
  return !current&&!seating.seated&&!host.isAirborne?.()&&!!selectSceneAction([{...bin.approach,interactionAnchor:bin}],{player:host.player,colliders:[...catalog.buildings,...streetSpaces.colliders],maxDistance:2.05});
 }
 function openStreetBin(bin,notice){
  if(!binAvailable(bin)){host.toast('Approche-toi de la poubelle en la regardant.');return false;}
  const b=show(bin.label,'POUBELLE · SUR PLACE'),version=interactionVersion;
  if(notice)b.append(el('p',notice,'survival-note'));
  const stock=getRecoveryPoints(survival.snapshot()).filter(p=>p.containerId===bin.id&&!p.collected);
  if(!stock.length)b.append(el('p','Pas de canettes récupérables dans cette poubelle pour le moment.'));
  for(const point of stock){
   const key=button('Récupérer · '+point.quantity+(point.quantity===1?' canette':' canettes'),()=>{
    if(!panel.open||version!==interactionVersion||!binAvailable(bin))return;
    const result=collectStreet(point,bin);
    openStreetBin(bin,result.message);
   });key.disabled=point.full;b.append(key);
  }
  if(survival.inventoryCount('canette')>0)b.append(button('Jeter une canette · 0 cr.',()=>{
   if(!panel.open||version!==interactionVersion||!binAvailable(bin))return;
   const result=actSurvival({type:'discard-can',binId:bin.id},false,null,true);
   openStreetBin(bin,result.message);
  }));
  b.append(el('p','Pour gagner 1 crédit par canette, rapporte-les plutôt à la Consigne circulaire.'),
   button('Rejoindre la Consigne circulaire',()=>{if(panel.open&&version===interactionVersion)jumpToPlace('venue:consigne');}),button('Fermer',()=>panel.close()));
  return true;
 }
 function openStreetObject(id,choiceId){
  const result=streetSpaces.interact(id,choiceId,{player:host.player,isStreet:!current&&!seating.seated});
  if(!result.ok){host.toast(result.text||result.message||'Approchez de cet objet à pied.');return false;}
  const b=show(result.title,'OBJET DU PARC · SUR PLACE'),version=interactionVersion;
  b.append(el('p',result.text));
  if(id==='mist-regulator'&&result.correct===true){
   const before=narrative.inspected.includes('nw_water');
   if(!before){narrative=advanceNarrative(narrative,{type:'inspect',pointId:'nw_water'},{campaign});host.save();}
   b.append(button('Voir ce repère dans mon carnet',()=>{if(panel.open&&version===interactionVersion)openNotebook('nw_water');}));
  }
  for(const choice of result.choices||[])b.append(button(choice.label,()=>{if(!panel.open||version!==interactionVersion)return;openStreetObject(id,choice.id);}));
  b.append(button('Revenir au parc',()=>panel.close()));return true;
 }
 function nearbySeatAction(){
  const near=availableSeats().map(seat=>({seat,d:Math.hypot(seat.approach.x-host.player.x,seat.approach.z-host.player.z)})).filter(p=>p.d<=1.35).sort((a,b)=>a.d-b.d)[0];
  if(!near)return null;const status=seating.status(near.seat.id);return {...near,label:status.ok?(near.seat.movable?'S’asseoir ou déplacer la chaise':'S’asseoir · '+near.seat.label):'Voir l’assise · devant à '+near.d.toFixed(1).replace('.',',')+' m'};
 }
 // Every mini-game callback belongs to the room that opened it, even after a menu stays open.
 const activities=createActivities({show(title,eyebrow){const selection=activityContext,b=show(title,eyebrow);activityContext=selection;if(selection?.venueId)addServiceDisplay(b,selection.venueId);return b;},button(title,fn,description){const selection=activityContext;return button(title,()=>{if(!activityAccess(selection))return;activityContext=selection;fn();},description);},el,save:()=>host.save(),toast:host.toast},saved?.activities);
 function sameRoom(location){return !!location&&!!current&&location.buildingId===current.buildingId&&location.type===current.type&&(location.type==='apartment'?location.residentId===current.residentId:location.venueId===current.venueId);}
 function sameLocation(a,b){return (!a&&!b)||(!!a&&!!b&&a.buildingId===b.buildingId&&a.type===b.type&&a.venueId===b.venueId&&a.residentId===b.residentId);}
 let cafeRinseInside=false;
 function rememberCafeRinse(actors){
  const a=actors.find(n=>n.id==='oscar');
  if(!a||a.plan?.place!=='cafe'||a.plan?.kind!=='work'||a.motionPhase==='arriving'||a.motionPhase==='leaving'){cafeRinseInside=false;return;}
  if(a.plan.foodDuty==='wash'&&a.activityStationId==='cafe:10'&&a.motionPhase==='active')cafeRinseInside=true;
  else if(a.plan.foodDuty!=='wash'&&a.motionPhase==='active')cafeRinseInside=false;
 }
 function cafeWorkerMovingInside(actor,loc){
  // A public arrival is not an indoor return from the sink.
  return loc?.type==='venue'&&loc.venueId==='cafe'&&actor?.id==='oscar'&&actor.plan?.kind==='work'&&actor.plan.place==='cafe'&&
   (actor.plan.foodDuty==='wash'||cafeRinseInside)&&!actor.motionQueued&&['moving','settling'].includes(actor.motionPhase);
 }
 const staffedLeisureDoors=new Set(['galerie','musique','cinema','jeux','sport','bibliotheque']);
 function canonicalLocations(closedAppointments){
  const raw=Object.fromEntries(host.residents.map(n=>[n.id,residentInterior(n,catalog)]));
  if(host.getCalendarVisitServiceState){
   const visitors=host.residents.filter(n=>{
    const venue=raw[n.id],plan=n.plan;
    if(venue?.type!=='venue'||!plan)return false;
    const playerAppointment=plan.stage==='player-appointment'&&plan.playerRequest===plan.meetingId;
    const appointment=plan.kind==='social'&&plan.meetingId&&(plan.friendWindow||plan.outingId||playerAppointment);
    const ordinary=staffedLeisureDoors.has(venue.venueId)&&['leisure','social'].includes(plan.kind);
    return (appointment||ordinary)&&
     !(sameLocation(venue,presentedLocations[n.id])&&!street.ownsStreet(n.id)&&!street.isInTransit(n.id));
   });
   if(visitors.length){
    // Use the last completed presentation so checking a door doesn't run
    // another frame. Employees can still enter to open it for visitors.
    const onSite=Object.fromEntries(host.residents.filter(n=>n.plan?.kind==='work'&&raw[n.id]?.type==='venue'&&
     n.plan.place===raw[n.id].venueId&&sameLocation(raw[n.id],presentedLocations[n.id])&&
     !street.ownsStreet(n.id)&&!street.isInTransit(n.id)&&!host.isResidentAirborne?.(n.id)).map(n=>[n.id,raw[n.id]]));
    const openings=new Map(),minute=host.getLifeClock?.()?.minute;
    for(const n of visitors){
     const id=raw[n.id].venueId;
     if(!openings.has(id))openings.set(id,host.getCalendarVisitServiceState(id,minute,onSite)?.venueOpen);
     if(openings.get(id)!==true){
      const off=raw[n.id],door=streetDoorFor(findBuilding(off.buildingId),id);
      if(openings.get(id)===false&&door&&closedAppointments)closedAppointments.set(n.id,{door,venueId:id,key:n.plan.key});
      raw[n.id]=null;
     }
    }
   }
  }
  if(!host.filterCafeResidentLocations||!Object.values(raw).some(loc=>loc?.type==='venue'&&loc.venueId==='cafe'))return raw;
  // Read only completed presentation, never recursively resolve a service.
  const insideCafe=current?.type==='venue'&&current.venueId==='cafe';
  const confirmed={};
  for(const [id,loc] of Object.entries(raw)){
   if(loc?.type!=='venue'||loc.venueId!=='cafe'||!sameLocation(loc,presentedLocations[id])||
      street.ownsStreet(id)||street.isInTransit(id)||host.isResidentAirborne?.(id))continue;
   const actor=(insideCafe?motionRender:foodRooms.get('cafe')?.render)?.find(a=>a.id===id);
   const moving=cafeWorkerMovingInside(actor,loc);
   if(insideCafe&&actor?.motionPhase!=='active'&&!moving)continue;
   confirmed[id]=moving?{...loc,serviceMoving:true}:loc;
  }
  return host.filterCafeResidentLocations(raw,confirmed);
 }
 function residentLocations({includeCantineWorkers=false}={}){
  syncPresentation();
  const actual=new Map(motionRender.map(n=>[n.id,n]));
  return Object.fromEntries(Object.entries(canonicalLocations()).map(([id,location])=>{
   // The service resolver consumes this lookup, so never call it from the
   // presentation step. An arriving or departing body is not serving a desk.
   const actor=actual.get(id),movingCantineWorker=includeCantineWorkers&&location?.venueId==='cantine'&&
    actor?.plan?.kind==='work'&&actor.plan.place==='cantine'&&['moving','settling'].includes(actor.motionPhase)&&!actor.motionQueued;
   const cafeActor=location?.venueId==='cafe'?(sameRoom(location)?actor:foodRooms.get('cafe')?.render.find(n=>n.id===id)):null;
   const movingCafeWorker=cafeWorkerMovingInside(cafeActor,location);
   const cafePostPending=host.cantinePreparedOnly===true&&location?.venueId==='cafe'&&
    cafeActor?.plan?.kind==='work'&&cafeActor.plan.place==='cafe'&&!confirmedWorkPresence(id,'cafe');
   const waterWorkerInside=actor?.plan?.kind==='work'&&actor.plan.waterDuty===true&&actor.plan.place===location?.venueId&&
    ['moving','settling'].includes(actor.motionPhase)&&!actor.motionQueued;
   const unavailable=!sameLocation(location,presentedLocations[id])||street.ownsStreet(id)||street.isInTransit(id)||(sameRoom(location)&&actor?.motionPhase!=='active'&&!movingCafeWorker&&!movingCantineWorker&&!waterWorkerInside)||(actor&&!sameRoom(location));
   return [id,unavailable?null:movingCafeWorker||cafePostPending?{...location,serviceMoving:true}:location];
  }));
 }
 function groundedServiceStation(id,place,loc){
  const state=foodRooms.get(place),inView=sameRoom(loc);
  const actor=(inView?motionRender:state?.render)?.find(n=>n.id===id);
  const live=host.residents.find(n=>n.id===id);
  if(!actor||actor.motionPhase!=='active'||actor.held||actor.walking||actor.motionQueued||
     actor.plan?.kind!=='work'||live?.plan?.kind!=='work'||live.plan.key!==actor.plan.key||live.plan.place!==place)return null;
  const station=(inView?room:state?.base)?.activityStations.find(s=>s.id===actor.activityStationId);
  if(!station||Math.hypot(station.x-actor.x,station.z-actor.z)>.28)return null;
  // Furniture can move after the last observation. A cached working pose
  // cannot offer service or earn work at a now obstructed station.
  const layout=inView?{colliders:currentColliders()}:liveFoodLayout(state);
  return stationClear(layout,station)?station:null;
 }
 function cafeCoffeeScene(){
  const state=foodRooms.get('cafe'),here=current?.type==='venue'&&current.venueId==='cafe';
  if(!here&&!state)return {actors:[],stations:[]};
  const loc=here?current:state.loc,layout=here?{...room,colliders:currentColliders()}:liveFoodLayout(state);
  const actors=(here?motionRender:state.render).filter(a=>{
   const live=host.residents.find(n=>n.id===a.id);
   return a.plan?.key&&live?.plan?.key===a.plan.key&&live.plan.place==='cafe'&&!live.walking&&!live.held&&!live.busy&&
    sameLocation(loc,presentedLocations[a.id])&&!street.ownsStreet(a.id)&&!street.isInTransit(a.id)&&!host.isResidentAirborne?.(a.id);
  });
  const occupied=new Set(actors.map(a=>a.activityStationId));
  return {actors,stations:(layout.activityStations||[]).filter(s=>occupied.has(s.id)&&stationClear(layout,s))};
 }
 function confirmedWorkPresence(id,place){
  // Read only the last completed render frame, not a work plan or doorway.
  const loc=presentedLocations[id];
  const atWork=place==='home'?loc?.type==='apartment'&&loc.residentId===id:loc?.type==='venue'&&loc.venueId===place;
  if(!atWork||host.isResidentAirborne?.(id)||street.ownsStreet(id)||street.isInTransit(id))return false;
  if(host.cantinePreparedOnly===true&&verifiedWorkRooms.has(place))return !!groundedServiceStation(id,place,loc);
  if(!sameRoom(loc))return true;
  const observed=motionRender.find(n=>n.id===id);
  return observed?.motionPhase==='active'&&!!observed.activityStationId;
 }
 function confirmedCantineCounter(id){
  const loc=presentedLocations[id];
  if(loc?.type!=='venue'||loc.venueId!=='cantine'||host.isResidentAirborne?.(id)||
     street.ownsStreet(id)||street.isInTransit(id))return false;
  return groundedServiceStation(id,'cantine',loc)?.bowlCashier===true;
 }
 function serviceState(venueId){
  if(typeof host.getServiceState!=='function')return undefined;
  const locations=residentLocations({includeCantineWorkers:venueId==='cantine'}),source=host.getServiceState(venueId);
  if(!source||source.venueId!==venueId)return {venueId,status:'unknown',deskOpen:false,label:'Accueil indisponible pour le moment.',staffPresentIds:[],staffBusyIds:[],alwaysAvailable:[]};
  const atVenue=id=>{const loc=locations[id];return loc?.type==='venue'&&loc.venueId===venueId&&loc.buildingId===catalog.venueBuilding[venueId];};
  const staffBusyIds=(source.staffBusyIds||[]).filter(atVenue),staffPresentIds=[...new Set([...(source.staffPresentIds||[]),...staffBusyIds])].filter(atVenue);
  // A desk cannot claim service from somebody who is not really in its rendered room.
  const deskOpen=source.deskOpen===true&&staffPresentIds.some(id=>!staffBusyIds.includes(id));
  const vacant=source.requiresStaff===true&&source.venueOpen===true&&!staffPresentIds.length;
  return {...source,staffPresentIds,staffBusyIds,deskOpen,...(vacant?{venueOpen:false,status:'delayed',label:'Fermé pour le moment · aucun membre du personnel sur place'}:
   source.deskOpen&&!deskOpen?{status:'delayed',label:'Accueil momentanément indisponible.'}:{})};
 }
 function serviceText(venueId){
  const state=serviceState(venueId);if(!state)return '';
  const leading=state.label||'Accueil indisponible pour le moment.';
  const parts=[/[.!?]$/.test(leading)?leading:leading+'.'];
  if(state.hours)parts.push('Permanences prévues : '+state.hours+'.');
  const cantine=venueId==='cantine',visibleNames=ids=>ids.map(id=>host.residents.find(n=>n.id===id)?.name).filter(Boolean);
  const names=visibleNames(cantine?state.staffPresentIds.filter(id=>!state.staffBusyIds.includes(id)):state.staffPresentIds);
  if(names.length)parts.push('Présence à l’accueil : '+names.join(', ')+(state.staffBusyIds.length?' · une personne est occupée.':'.'));
  else parts.push('Personne à l’accueil pour le moment.');
  if(cantine&&state.staffBusyIds.length){const busy=visibleNames(state.staffBusyIds);if(busy.length)parts.push('Personnel occupé sur place : '+busy.join(', ')+'.');}
  if(!state.deskOpen&&state.venueOpen!==true&&state.scheduledOpen!==true&&Number.isFinite(state.nextOpeningMinute)){const minute=Math.floor(state.nextOpeningMinute),hour=String(Math.floor(minute%1440/60)).padStart(2,'0'),min=String(minute%60).padStart(2,'0');parts.push('Prochaine permanence prévue : jour '+(Math.floor(minute/1440)+1)+' à '+hour+' h '+min+'. Présence à vérifier sur place.');}
  if(state.venueOpen!==false&&(state.alwaysAvailable?.length||state.campaignAccess))parts.push('Les services autonomes'+(state.campaignAccess?' et les bornes d’enquête':'')+' restent accessibles.');
  return parts.join(' ');
 }
 function addServiceDisplay(container,venueId){if(typeof host.getServiceState!=='function')return;const node=el('p',serviceText(venueId),'survival-note service-status');node.setAttribute('aria-live','polite');container.append(node);serviceDisplays.push({node,venueId});}
 function refreshServiceDisplays(readyContext){if(panel.open)refreshGardenMenu?.();const context=serviceControls.length?(readyContext||survivalContext()):null;for(const {node,selection,action,unavailable}of serviceControls){node.disabled=!!unavailable||context.buildingId!==selection.buildingId||context.type!==selection.type||context.venueId!==selection.venueId||!!getSurvivalServiceIssue(context,action);}if(panel.open){refreshCafeMachine?.();refreshCafeDishes?.();}for(const {node,venueId}of serviceDisplays){const text=serviceText(venueId);if(node.textContent!==text)node.textContent=text;}if(current?.type==='venue'){const state=serviceState(current.venueId);roomName.textContent=(current.venueId==='seuil'?'Laboratoire du Seuil':room.title||describeRoom(current))+' · NIVEAU '+current.floor+(state?.venueOpen===false?(current.venueId==='seuil'?' · SALLE D’ÉVEIL · SORTIE LIBRE':' · FERMÉ — SORTIE LIBRE'):'');roomActivity.textContent=current.venueId==='cinema'&&host.openCinema?'Programme des films':host.hasRetail?.(current.venueId)?'Caisse et catalogue':current.venueId==='cantine'&&host.cantineTerminalOpen?'Terminal d’achat · Écho':getShopProducts(current.venueId).length?(state&&!state.deskOpen?'Comptoir · '+({busy:'occupé',delayed:'en attente',closed:'fermé'}[state.status]||'indisponible'):'Comptoir'):current.venueId==='place'?'Accueil & refuge':current.venueId==='consigne'?'Borne de consigne':state&&!state.deskOpen?'Accueil & activités':'Activités';}}
 function activityAccess(selection){
  const context=survivalContext();let issue;
  if(!selection||context.type!=='venue'||context.buildingId!==selection.buildingId||context.venueId!==selection.venueId)issue='Cette activité se prend dans le lieu où vous l’avez ouverte.';
  else issue=getSurvivalServiceIssue(context,'activity');
  if(issue){host.toast(issue);openNeeds(issue);return false;}return true;
 }
 function openActivity(){const selection=current&&{...current};if(!activityAccess(selection))return;activityContext=selection;activities.open(RELATIONSHIP_VENUES.find(v=>v.id===selection.venueId)?.kind||selection.venueId);}

 const survivalStyle=el('style');survivalStyle.textContent=`
 .survival-hud{margin-top:16px;width:220px;text-align:left;letter-spacing:0;background:#091c23e8;border:1px solid #8fb7a94d;border-radius:7px;padding:10px;pointer-events:auto}
 .survival-hud button{display:flex;justify-content:space-between;width:100%;background:none;padding:0 0 7px;color:#ccf7df;font-size:11px;text-align:left}
 .survival-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px 10px}
 .survival-meter{display:block;min-width:0;color:#b8d0d2;font-size:9px;letter-spacing:0}.survival-meter span{font:inherit;letter-spacing:0;color:inherit}.district .survival-hud .survival-meter span{display:block;font-family:inherit;font-size:10px;font-weight:400;line-height:1.3;letter-spacing:0;white-space:nowrap}.survival-meter meter{display:block;width:100%;height:7px;margin-top:3px;accent-color:#a5f6da}
 .survival-meter[data-low=true]{color:#ffd79b}.survival-hud .survival-status{display:block;margin-top:7px;font-size:9px;line-height:1.4;letter-spacing:0;color:#c1d1c9}
 .survival-panel-stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin:16px 0}.survival-panel-stats .survival-meter{font-size:11px}.survival-panel-stats meter{height:14px}
 .survival-note{padding:11px 13px;border-left:2px solid #a5f6da;background:#12333b}.survival-shop .explore-option:disabled{opacity:.55;cursor:default}
 @media(max-width:760px){.survival-hud{width:122px;padding:8px;margin-top:10px}.survival-hud button{font-size:9px;display:block}.survival-grid{gap:5px}.survival-meter{font-size:8px}.district .survival-hud .survival-meter span{font-size:8px}.survival-hud .survival-status{font-size:8px}.survival-panel-stats{grid-template-columns:repeat(3,minmax(0,1fr))}}
 @media(max-height:600px){.survival-hud{width:190px;padding:7px;margin-top:7px}.survival-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.survival-hud .survival-status{display:none}}
 `;document.body.append(survivalStyle);
 const survivalHUD=el('aside',null,'survival-hud');survivalHUD.id='survivalHud';survivalHUD.setAttribute('aria-label','Besoins de Cindy');const survivalHeading=el('strong','État de Cindy','survival-heading');survivalHUD.append(survivalHeading);const survivalMeters=el('div',null,'survival-grid'),meterEntries={};
 function needMeter(key,value){const label=el('label',null,'survival-meter'),caption=el('span'),meter=el('meter');meter.min=0;meter.max=100;meter.low=25;meter.high=70;meter.optimum=100;label.append(caption,meter);function update(n){const rounded=Math.round(n);caption.textContent=SURVIVAL_NEEDS[key]+' '+rounded;meter.value=n;meter.setAttribute('aria-label',SURVIVAL_NEEDS[key]+' : '+rounded+' sur 100');label.dataset.low=String(n<25);}update(value);return {label,update};}
 for(const [key,value]of Object.entries(survival.view.needs)){meterEntries[key]=needMeter(key,value);survivalMeters.append(meterEntries[key].label);}survivalHUD.append(survivalMeters);const survivalStatus=el('span',null,'survival-status');survivalHUD.append(survivalStatus);document.querySelector('.district').append(survivalHUD);
 function updateInventoryRail(view=survival.view){
  const creditLabel=String(view.credits);
  if(walletBalance.textContent!==creditLabel)walletBalance.textContent=creditLabel;
  const carried=luggage.carriedIds(),primary=carried.includes(starterLuggageId)?starterLuggageId:carried[0];
  if(caseButton.dataset.bagId!==(primary||'')){
   caseButton.dataset.bagId=primary||'';caseButton.hidden=!primary;
   const row=primary&&luggage.list().find(b=>b.id===primary);
   if(row){caseLabel.textContent='Ouvrir · '+luggageName(row);caseStatus.textContent='Équipé';}
  }
 }
 function updateSurvivalHUD(view=survival.view){updateInventoryRail(view);for(const key of Object.keys(meterEntries))meterEntries[key].update(view.needs[key]);survivalStatus.textContent=view.low.length?view.condition+' Marche '+Math.round(view.moveMultiplier*100)+' %.':'Provisions et services gratuits';}
 function survivalContext(action){if(!current)return !host.isAirborne?.()&&host.parkToiletDoor?.inPrivateRoom(host.player)?host.parkToiletDoor.context(host.player):{type:'street',authorized:true,x:host.player.x,z:host.player.z};const building=findBuilding(current.buildingId);let authorized=!!building;if(current.type==='apartment'){const home=building.playerHomes?.[current.residentId];authorized=authorized&&building.apartmentIds.includes(current.residentId)&&(home?['owned','rented'].includes(host.playerHomeStatus?.(home.id)):!!host.getRelationship(current.residentId)?.apartmentInvited);}if(current.type==='venue')authorized=authorized&&building.venueIds.includes(current.venueId)&&(!RELATIONSHIP_VENUES.some(v=>v.id===current.venueId)||host.canVisitVenue(current.venueId));authorized=authorized&&!roomAccessIssue(building,current);const taps=room?.hotspots.filter(p=>p.networkTap===true)||[],refugeSharedWater=current.venueId==='place'&&!!(host.networkTap||host.cafeTap)&&taps.length>0;
  const tap=refugeSharedWater?taps.filter(p=>tapWithinReach(p)&&(action==='wash'?!p.publicFountain:action==='refill'?p.publicFountain:true))
   .sort((a,b)=>Math.hypot(a.x-host.player.x,a.z-host.player.z)-Math.hypot(b.x-host.player.x,b.z-host.player.z))[0]:taps.find(tapWithinReach);
  return {...current,authorized,...(refugeSharedWater?{refugeSharedWater:true}:{}),...((host.networkTap||host.cafeTap)&&taps.length?{connectedTap:!!tap,publicFountain:tap?.publicFountain===true}:{}),...(room?.privacyCabin?{privateWc:!!currentCabin()?.privateUse(host.player)}:room?.cafeWcSeat?{privateWc:host.cafeWcPrivate?.(room,host.player)===true}:{}),x:host.player.x,z:host.player.z,hasRest:!!room?.hotspots?.some(p=>p.kind==='rest'),hasKitchen:current.type==='apartment'&&!!room?.hotspots?.some(p=>p.kind==='meal'),...(current.type==='venue'&&typeof host.getServiceState==='function'?{serviceState:serviceState(current.venueId)}:{})};}
 function actSurvival(action,shop=false,selection=null,direct=false,{save=true,bin=null}={}){const foodBefore=survival.view.needs.food,context=survivalContext(action.type);if(bin&&binAvailable(bin))context.binId=bin.id;if(action.type==='refuge-meal')context.refugeDispenser=echoFixtureInReach('refuge-meal','place');const moved=selection&&action.type!=='consume'&&(context.buildingId!==selection.buildingId||context.type!==selection.type||context.venueId!==selection.venueId||context.residentId!==selection.residentId);const unprepared=host.cantinePreparedOnly&&context.venueId==='cantine'&&action.type==='buy'&&action.itemId!=='eau';const result=unprepared?{ok:false,message:'Choisis une portion réellement prête au comptoir de la Cantine.',minutesSpent:0}:moved?{ok:false,message:'Ce service se prend dans le lieu où vous l’avez ouvert.',minutesSpent:0}:
  Object.hasOwn(context,'connectedTap')&&['refill','wash'].includes(action.type)?useNetworkTap(action,context):survival.act(action,context);if(result.ok){if(['buy','sell','deposit'].includes(action.type))host.onCityActionCue?.('cash');else if(['refill','toilet','wash'].includes(action.type))host.onCityActionCue?.(({refill:'object-water',toilet:'object-toilet',wash:'object-wash'})[action.type]);if(action.type==='consume')host.onFoodIntake?.(action.itemId);else if(['aid','refuge-meal'].includes(action.type)&&result.state.needs.food>foodBefore)host.onFoodIntake?.('aid');
  const counter=action.type==='consume'?(['eau','cafe_aurora'].includes(action.itemId)?null:'meal'):action.type==='refuge-meal'?'meal':action.type==='toilet'?'toilet':['sleep','rest'].includes(action.type)?'rest':null;if(counter)daily[counter]=Math.min(9999,daily[counter]+1);if(result.minutesSpent)host.advanceLifeMinutes?.(result.minutesSpent);survival.sync(performance.now()/1000,host.getLifeClock?.()||{});if(save)host.save();updateSurvivalHUD();}host.toast(result.message);if(action.type==='collect'||direct)return result;if(shop)openShop(result.message);else openNeeds(result.message);return result;}
 function echoFixtureInReach(id,venue){
  const h=room?.hotspots.find(p=>p.id===id),p=host.player;
  return current?.venueId===venue&&!!h&&!host.isAirborne?.()&&
    Math.hypot(p.x-h.x,p.z-h.z)<=1.85&&host.echoServiceActive?.()===true;
 }
 function serveEchoMeal(){
  if(!echoFixtureInReach('refuge-meal','place')){host.toast('Approche du distributeur et reprends la partie.');return;}
  const r=actSurvival({type:'refuge-meal'},false,survivalContext(),true);
  if(r.ok)host.onCityActionCue?.('echo-signature');
 }
 function tapWithinReach(tap){
  const p=host.player;
  if(Math.hypot(p.x-tap.x,p.z-tap.z)>(tap.privacyTap?.85:1.65))return false;
  if(!tap.privacyTap)return true;
  const {doorway:d,outside:o}=room.privacyCabin;
  return (p.x-d.x)*(o.x-d.x)+(p.z-d.z)*(o.z-d.z)<0;
 }
 function useNetworkTap(action,context){
  const fail=message=>({ok:false,message,minutesSpent:0});
  if(!context.connectedTap||host.getLifeClock?.()?.paused)return fail('Approche du robinet et reprends la partie.');
  if(action.type==='wash'&&context.publicFountain)return fail('Utilise un lavabo pour te laver les mains.');
  let result;
  const committed=(host.networkTap||host.cafeTap)(()=>{result=survival.act(action,context);return result.ok;});
  if(!committed)return result||fail(context.publicFountain?'Le réseau est à sec. Rien ne coule à l’abreuvoir.':'Le réseau est à sec. Rien ne coule au lavabo.');
  if(action.type==='refill')host.onFoodIntake?.('eau');
  return result;
 }
 function libraryTerminal(){return current?.type==='venue'&&current.venueId==='bibliotheque'?(room?.hotspots||[]).find(h=>h.kind==='image-terminal'):null;}
 function openLibraryTerminal(){
  const target=libraryTerminal();
  if(!target||!survivalContext().authorized||Math.hypot(host.player.x-target.x,host.player.z-target.z)>2.15){
   host.toast('Approche de l’ordinateur dans l’allée de la Mnémothèque.');return false;
  }
  const b=show('Ordinateur du catalogue','MNÉMOTHÈQUE DES VOIX');
  host.renderLibraryIllustrations?.(b);
  host.renderLibraryScreenings?.(b);
  if(typeof host.openCityPhone==='function')b.append(button('Parler à Écho',()=>{
   const live=libraryTerminal();
   if(!live||!survivalContext().authorized||Math.hypot(host.player.x-live.x,host.player.z-live.z)>2.15)return;
   host.openCityPhone('echo','bibliotheque');
  }));
  b.append(button('Fermer l’ordinateur',()=>panel.close()));
  return true;
 }
 function openObjectList(){
  if(!['venue','apartment'].includes(current?.type))return;const b=show('Objets & activités du lieu','EXPLORER LE LIEU');
  b.append(el('p','Ces objets sont réellement dans la pièce. Rejoignez-les à pied puis utilisez F.'));
  if(current.venueId==='seuil')for(const p of room.hotspots.filter(v=>v.kind==='seuil-opening-clue'))b.append(button(p.label,()=>{if(!openSeuilClue(p)){panel.close();host.toast('Approche du chevet, puis utilise F.');}}));
  if(current.type==='venue'&&current.venueId==='cafe')b.append(el('p','Le Café des Aurores fait partie de ta ville. Ferme le comptoir pour explorer la salle, t’asseoir ou parler aux habitants.','muted'));
  appendRepeatables(b);
  const terminal=libraryTerminal();
  if(terminal)b.append(button(terminal.label,()=>{
   if(Math.hypot(host.player.x-terminal.x,host.player.z-terminal.z)<=2.15)openLibraryTerminal();
   else{panel.close();host.player.yaw=Math.atan2(terminal.x-host.player.x,-(terminal.z-host.player.z));host.toast('Approche de l’ordinateur puis utilise F.');}
  },'Images réellement déposées à la Mnémothèque.'));
  for(const obj of INTERACTIVE_OBJECTS.filter(o=>o.venueId===current.venueId)){const status=getObjectStatus(survival.snapshot(),obj.id,survivalContext());b.append(button((status.completed?'✓ ':'')+obj.label,()=>{if(Math.hypot(host.player.x-obj.x,host.player.z-obj.z)<=2.8)openObject(obj.id);else{panel.close();host.player.yaw=Math.atan2(obj.x-host.player.x,-(obj.z-host.player.z));host.toast('Approchez de l’objet, puis F pour interagir.');}},status.completed?'Activité terminée · résultat conservé':status.description));}
 }
 function openSeuilClue(p){
  if(current?.venueId!=='seuil'||!room?.hotspots.includes(p)||Math.hypot(host.player.x-p.x,host.player.z-p.z)>2.8)return false;
  const clue=host.readSeuilClue?.(p.id);if(!clue)return false;
  const body=show(clue.title,'LABORATOIRE DU SEUIL · INDICE');
  body.append(el('p',clue.text),el('p','Note ajoutée à ton carnet.','muted'));return true;
 }
 function localRepeatables(){const context=survivalContext();return REPEATABLE_ACTIVITIES.filter(a=>current?.type==='venue'?a.venueId===current.venueId:current?.type==='apartment'&&context.hasKitchen&&a.id==='cook_meal').map(a=>getRepeatableStatus(survival.snapshot(),a.id,context));}
 function repeatableStates(){return Object.fromEntries(REPEATABLE_ACTIVITIES.map(a=>{const st=getRepeatableStatus(survival.snapshot(),a.id,current?{...current,authorized:true,hasKitchen:current.type==='apartment'}:{});return [a.id,{stage:st.stage,phase:st.phase,completedCount:st.completedCount}];}));}
 function appendRepeatables(b){for(const status of localRepeatables())b.append(button(status.label,()=>{if(Math.hypot(host.player.x-status.x,host.player.z-status.z)<=2.8)openRepeatable(status.id);else{panel.close();host.player.yaw=Math.atan2(status.x-host.player.x,-(status.z-host.player.z));host.toast('Rejoignez le poste à pied, puis utilisez F.');}},status.completedCount+' cycle(s) achevé(s) · '+(status.waitingMinutes?'Attente : '+Math.ceil(status.waitingMinutes)+' min vécues':status.stageLabel)));}
 function experienceDay(){return Math.max(1,Math.floor((host.getLifeClock?.().minute||0)/1440)+1);}
 function actualWitnesses(){if(current?.type!=='venue')return [];return visibleResidents().filter(n=>n.motionPhase==='active'&&!['rest','hygiene'].includes(n.plan?.kind)&&Math.hypot(n.x-host.player.x,n.z-host.player.z)<6).map(n=>n.id).slice(0,8);}
 function repeatableContext(activityId){
  const context=survivalContext();
  if(activityId==='cook_meal'&&context.venueId==='cantine'&&host.cookingWater)
   context.cookingWaterAvailable=host.cookingWater.available?.()===true;
  return context;
 }
 function openRepeatable(activityId,notice){
  const context=repeatableContext(activityId),status=getRepeatableStatus(survival.snapshot(),activityId,context);
  if(!status||!localRepeatables().some(s=>s.id===activityId)||!context.authorized||Math.hypot(host.player.x-status.x,host.player.z-status.z)>2.8){host.toast('Approchez du poste dans la bonne pièce pour participer.');return;}
  const selection={...current},b=show(status.label,'ACTIVITÉ REJOUABLE · DANS LE JEU'),version=interactionVersion;b.className='object-panel repeatable-panel';
  const sharedWater=Object.hasOwn(context,'cookingWaterAvailable');
  if(sharedWater)b.append(el('p','Cuisine de la Cantine : le repas terminé utilise aussi une unité d’eau potable du réseau.','muted'));
  if(sharedWater&&status.stage===status.totalStages-1&&!context.cookingWaterAvailable)
   b.append(button('Vérifier l’eau potable',()=>{if(panel.open&&version===interactionVersion)openRepeatable(activityId);},'Relit la réserve sans dépenser de ressources.'));
  b.append(el('p',status.description),el('p',status.stageLabel,'activity-score'));if(notice)b.append(el('p',notice,'survival-note'));if(status.issue)b.append(el('p',status.issue,'muted'));
  const items=Object.entries(status.costs||{}).map(([id,n])=>n+' '+(getInventoryItems(survival.snapshot()).find(i=>i.id===id)?.name||id));
  b.append(el('p','Cycle '+status.cycle+' · '+status.completedCount+' achevé(s). '+(items.length?'Ressources : '+items.join(', ')+'. ':'')+'Résultat : '+[status.reward?.credits?status.reward.credits+' crédits fictifs':null,...Object.entries(status.reward?.items||{}).map(([id,n])=>n+' '+id)].filter(Boolean).join(' + ')+'.','muted'));
  for(const step of status.options||[]){const control=button(step.label,()=>{
   if(!panel.open||version!==interactionVersion||control.disabled)return;
   if(!current||current.buildingId!==selection.buildingId||current.type!==selection.type||current.venueId!==selection.venueId||current.residentId!==selection.residentId){host.toast('Ce poste appartient à la pièce où vous l’avez ouvert.');return;}
   const witnesses=actualWitnesses(),day=experienceDay();
   const latest=repeatableContext(activityId),action={type:'repeatable_step',activityId,stepId:step.id,cycle:status.cycle,stage:status.stage};
   let result;
   if(sharedWater&&step.id==='finish_meal'){
    if(latest.cookingWaterAvailable===false)result=survival.act(action,latest);
    else {
     const committed=host.cookingWater.draw(()=>{result=survival.act(action,latest);return result.ok;});
     if(!committed&&!result)result={ok:false,message:'Le réseau ne peut pas fournir d’eau potable. Rien n’a été consommé.',minutesSpent:0};
    }
   }else result=survival.act(action,latest);
   let practice=null;
   if(result.ok){if(result.activityEvent)practice=host.onPlayerPractice?.(result.activityEvent);
    if(result.activityEvent&&current.type==='venue'){const event=result.activityEvent;const recorded=recordExperience(experiences,{activityId:event.id,cycle:event.cycle,venueId:event.venueId,witnessIds:witnesses,day});experiences=recorded.state;host.onSharedActions?.(recorded.events);}
    if(result.minutesSpent)host.advanceLifeMinutes?.(result.minutesSpent);survival.sync(performance.now()/1000,host.getLifeClock?.()||{});refreshObjectGeometry();host.save();updateSurvivalHUD();}
   const message=practice?result.message+' +'+new Intl.NumberFormat('fr-CA').format(practice.cents/100)+' XP en '+practice.label.toLowerCase()+' : activité terminée et résultat obtenu.':result.message;
   host.toast(message);openRepeatable(activityId,message);
  },step.description);control.disabled=!status.available;b.append(control);}
  b.append(el('p','Chaque étape réussie avance le temps du jeu. Les délais de reprise avancent pendant votre vie dans le jeu, jamais pendant votre absence. Les habitants réellement présents et proches peuvent garder le souvenir du résultat.','muted'),button('Revenir à la pièce',()=>panel.close()),button('Consulter le sac',()=>openNeeds()));
 }
 let lampRepairRecorded=false;
 function objectStates(){
  const states=Object.fromEntries(INTERACTIVE_OBJECTS.map(obj=>[obj.id,!!getObjectStatus(survival.snapshot(),obj.id)?.completed]));
  lampRepairRecorded=states.repair_lamp;
  return states;
 }
 function refreshObjectGeometry(){
  if(!current||!room)return;
  const building=findBuilding(current.buildingId);room=createInteriorRoom(building,current,host.residents,{managementTerminal:host.hasManagementTerminal?.(current.venueId)===true,foodStations:host.cantinePreparedOnly===true,cantineLocker:host.cantineLocker===true,objectStates:objectStates(),repeatableStates:repeatableStates(),worldConsequences:worldEffects(),cityRenovationWindow:host.getCityWindow?.()===true,vestiairePaint:host.getVestiairePaint?.(),apartmentFormat:host.getApartmentFormat?.(current.residentId),barArtwork:current.venueId==='bar'?host.getBarArtwork?.():null,privateBalcony:current.type==='apartment'&&!!host.apartmentBalcony?.(current.residentId),cafeChairPose});
  geometries.clear();residentLayoutKey='';motionFrame=-1;host.setGeometry(addModels(buildRoomGeometry(room, current),current),true);
 }
 let lampMeshRevision=0;
 function openObject(objectId,notice){
  const context=survivalContext(),status=getObjectStatus(survival.snapshot(),objectId,context);if(!status)return;
  if(context.type!=='venue'||context.venueId!==status.venueId||!context.authorized||Math.hypot(host.player.x-status.x,host.player.z-status.z)>2.8){host.toast('Approchez de cet objet dans la bonne pièce.');return;}
  const capturedRoom=room?.id,selection={...current},b=show(status.label,'OBJET DU LIEU · INTERACTION SIMULÉE'),version=interactionVersion;b.className='object-panel';
  b.append(el('p',status.description),el('p','Utilisable sur place. Cet objet appartient au lieu et ne se prend pas.','muted'));if(notice&&(!status.completed||['read_archive','repair_lamp'].includes(objectId)))b.append(el('p',notice,'mission-notice'));
  b.append(el('p',status.completed?'✓ Activité accomplie · résultat conservé':status.stageLabel,'activity-score'));
  if(status.issue&&!status.completed)b.append(el('p',status.issue,'muted'));
  for(const option of status.completed?[]:status.options||[]){
   const control=button(option.label,()=>{
    const actual=survivalContext();if(!current||current.buildingId!==selection.buildingId||current.type!==selection.type||current.venueId!==selection.venueId){host.toast('Cette interaction appartient au lieu où vous l’avez ouverte.');return;}
    if(!panel.open||version!==interactionVersion)return;
    const before=objectId==='repair_lamp'&&option.id==='test_lamp'?getObjectStatus(survival.snapshot(),objectId,actual):null;
    const result=survival.act({type:'object_step',objectId,stepId:option.id},actual);
    if(result.ok){const sound=option.id==='water_planter'?'object-water':objectId==='repair_lamp'?'object-metal':objectId==='read_archive'?'switch':null;if(sound)host.onCityActionCue?.(sound);if(result.minutesSpent)host.advanceLifeMinutes?.(result.minutesSpent);survival.sync(performance.now()/1000,host.getLifeClock?.()||{});refreshObjectGeometry();host.save();updateSurvivalHUD();}
    const diagnostic=before&&result.ok?host.inspectWorkshopLamp?.({room,before,
      result:{ok:true,step:option.id},revision:++lampMeshRevision}):null;
    const message=diagnostic||result.message;
    host.toast(message);openObject(objectId,message);
   },option.description);control.disabled=!status.available;b.append(control);
  }
  if(objectId==='repair_lamp'&&status.completed&&host.inspectWorkshopLamp){
   b.append(button('Revérifier le témoin de la lampe',()=>{
    const actual=survivalContext(),fresh=getObjectStatus(survival.snapshot(),objectId,actual);
    if(!panel.open||version!==interactionVersion||room?.id!==capturedRoom||current?.buildingId!==selection.buildingId||
      actual.authorized!==true||actual.venueId!=='atelier'||!fresh?.completed||
      Math.hypot(actual.x-fresh.x,actual.z-fresh.z)>2.8||host.getLifeClock?.().paused===true){
     host.toast('Reprenez la partie et approchez de la même lampe pour la revérifier.');return;
    }
    refreshObjectGeometry();
    const check=host.inspectWorkshopLamp({room,before:fresh,result:{ok:true,recheck:true},revision:++lampMeshRevision});
    openObject(objectId,check||'Aucune mesure du modèle n’a pu être confirmée.');
   },'N’ajoute ni récompense ni minute au compteur de réparation.'));
  }
  if(objectId==='read_archive'){
   const result=el('p','Le cadre contient des fragments écrits. L’ordinateur de l’allée propose les illustrations et les images de séances déposées.','muted');
   b.append(el('p','Pour les illustrations déposées, utilise l’ordinateur dans l’allée.','muted'));
   b.append(result,button('Signaler une indication introuvable',()=>{
    if(current?.venueId==='bibliotheque'&&current.buildingId===selection.buildingId)result.textContent=host.reportMissingLibraryPhotos?.()||result.textContent;
   },'Ouvre un suivi si une conversation t’a envoyé chercher ces photos.'));
  }
  if(status.completed)for(const page of status.pages||[])b.append(button('Relire · '+page.label,()=>openObject(objectId,page.text),'Lecture libre · aucun temps ou objet supplémentaire'));
  b.append(el('p','Progression conservée dans ce navigateur. Vous devez être près de l’objet pour agir. Aucun appel IA ni paiement réel.','muted'),button('Revenir à la pièce',()=>panel.close()),button('Consulter le sac',()=>openNeeds()));
 }
 function giftOffer(npcId){return getGiftOffer(survival.snapshot(),npcId,host.getRelationship(npcId));}
 function claimGift(npcId){
  const active=host.getConversationNpcId?.();
  const result=survival.act({type:'claim_gift',npcId},{type:'conversation',npcId,authorized:active===npcId&&host.residents.some(n=>n.id===npcId),relationship:host.getRelationship(npcId)});
  if(result.ok){host.save();updateSurvivalHUD();}return result;
 }
 function ownedGiftContext(npcId){
  const active=host.getConversationNpcId?.();
  return {donorId:npcId,authorized:active===npcId&&host.residents.some(n=>n.id===npcId),relationship:host.getRelationship(npcId)};
 }
 function ownedGiftStatus(npcId,itemId){return survival.ownedGiftStatus(itemId,ownedGiftContext(npcId));}
 function receiveOwnedGift(npcId,itemId,take){
  const result=survival.receiveOwnedGift(itemId,ownedGiftContext(npcId),take);
  if(result.ok){host.save();updateSurvivalHUD();}return result;
 }
 function giveFromBag(npcId,itemId,accept){
  if(!ownedGiftContext(npcId).authorized||typeof accept!=='function')return false;
  const result=survival.giveBagItem(itemId,id=>accept(npcId,id));
  if(result){host.save();updateSurvivalHUD();}
  return result;
 }
 function ownedPurchaseContext(npcId){
  return {sellerId:npcId,authorized:host.getConversationNpcId?.()===npcId&&host.residents.some(n=>n.id===npcId)};
 }
 function ownedPurchaseStatus(npcId,itemId,price){return survival.ownedPurchaseStatus(itemId,price,ownedPurchaseContext(npcId));}
 function purchaseOwnedItem(npcId,itemId,price,settle){
  const result=survival.purchaseOwnedItem(itemId,price,ownedPurchaseContext(npcId),settle);
  if(result.ok){host.save();updateSurvivalHUD();}return result;
 }
 function barterOwnedItems(npcId,quote,settle){
  const committed=survival.barterOwnedItems(quote,ownedPurchaseContext(npcId),settle);
  if(committed){host.save();updateSurvivalHUD();}
  return committed;
 }
 function routeToService(venueId){return jumpToPlace('venue:'+venueId);}
 const inventoryLabels=new Map([...SURVIVAL_PRODUCTS,...RECOVERY_ITEMS,...OWNED_GIFT_ITEMS].map(i=>[i.id,i.name]));
 const itemName=id=>inventoryLabels.get(id)||host.playerItemLabel?.(id)||id;
 function objectWalls(){return room?currentColliders():[...catalog.buildings,...(host.streetRoutingObstacles?.()||[])];}
 function objectReach(p,range=1.85){
  return !!selectSceneAction([p],{player:host.player,colliders:objectWalls(),maxDistance:range});
 }
 function dropHeld({fromInventory=false}={}){
  if(host.isHighDeck?.()||host.isAirborne?.()||liftTrip||seating.seated||host.getConversationNpcId?.()||(panel.open&&!fromInventory))
   return false;
  const item=heldObject.current;if(!item)return false;
  const player=host.player,scene=sceneKey();
  const allowed=p=>(room?canMove(p.x,p.z):host.isStreetPositionSafe?.(p.x,p.z,.15)!==false)&&objectReach(p,1.25);
  for(const d of [.85,.62,1.04]){
   const p={scene,x:+(player.x+Math.sin(player.yaw)*d).toFixed(3),z:+(player.z-Math.cos(player.yaw)*d).toFixed(3)};
   const result=heldObject.drop(p,allowed);
   if(result.ok){if(panel.open)panel.close();host.save();updateSurvivalHUD();host.toast(itemName(item.id)+' · déposé au sol.');return true;}
   if(result.reason!=='Regarde vers un espace libre devant toi.'&&result.reason!=='Il y a déjà un objet à cet endroit.'){host.toast(result.reason);return false;}
  }
  host.toast('Regarde vers un espace libre devant toi pour déposer l’objet.');return false;
 }
 function pickDropped(id){
  if(host.isHighDeck?.()||host.isAirborne?.()||liftTrip||seating.seated||host.getConversationNpcId?.()||panel.open)return false;
  const result=heldObject.pick(id,luggagePosition(),p=>objectReach(p));
  if(result.ok){host.save();updateSurvivalHUD();host.toast(itemName(result.row.itemId)+' · repris.');return true;}
  host.toast(result.reason);return false;
 }
 function floorObjectActions(){
  return heldObject.visible(sceneKey()).filter(p=>Math.hypot(p.x-host.player.x,p.z-host.player.z)<1.86)
   .map(p=>({...p,kind:'object',maxDistance:1.85,label:'Ramasser · '+itemName(p.itemId),run:()=>pickDropped(p.id)}));
 }
 const HOME_BIN_LABELS={fridge:'Frigo',cabinet:'Placard et étagères',wardrobe:'Penderie'};
 function appendHomeInventory(b){
  const id=current?.type==='apartment'?current.residentId:null,building=findBuilding(current?.buildingId);
  if(!id||!building?.playerHomes?.[id])return;
  const home=host.playerHomeRecord?.(id),isVisit=home?.status==='available'&&host.playerHomeProspect?.(id)===true;
  if(!home||!home.bins&&!isVisit)return;
  const section=el('section',null,'inventory-carried'),expectedScene=room.id,version=interactionVersion;
  section.append(el('h3',isVisit?'Rangements à inspecter':'Rangements sur place'),el('p','Le contenu des meubles reste ici. Pour utiliser un objet, reprends-le d’abord.','muted'));
  for(const [bin,label] of Object.entries(HOME_BIN_LABELS)){
   const spot=room.hotspots.find(p=>p.storageId===bin);
   if(!spot)continue;
   const count=Object.values(home.bins?.[bin]||{}).reduce((a,b)=>a+b,0);
   section.append(button('Repérer · '+label,()=>{
    if(!panel.open||version!==interactionVersion||room?.id!==expectedScene)return;
    panel.close();host.player.yaw=Math.atan2(spot.x-host.player.x,host.player.z-spot.z);
    host.toast('Approche-toi du rangement et appuie sur F.');
   },isVisit?home[bin]+' places · aperçu sans transfert':count+' / '+home[bin]+' places occupées · interaction sur place'));
  }
  b.append(section);
 }
 const isDrink=id=>id==='eau'||id==='cafe_aurora';
 function openInventory(){return openNeeds();}
 function appendPocketProvisions(parent,view,version){
  const items=SURVIVAL_PRODUCTS.filter(product=>view.inventory[product.id]>0);
  if(!items.length)return false;
  const list=el('section',null,'inventory-carried');list.setAttribute('aria-label','Provisions dans tes poches');
  list.append(el('h3','Provisions dans tes poches'));
  for(const product of items){
   const count=view.inventory[product.id],drink=isDrink(product.id),surplus=!drink&&view.needs.food>=100;
   const item=el('div',null,'inventory-provision');
   const label=(drink?'Boire':surplus?'Manger quand même':'Manger')+' · '+product.name+' ×'+count;
   item.append(button(label,()=>{
    if(panel.open&&version===interactionVersion)actSurvival({type:'consume',itemId:product.id,allowSurplus:surplus});
   },Object.entries(product.effects).filter(([,value])=>value>0).map(([key,value])=>SURVIVAL_NEEDS[key]+' +'+value).join(' · ')));
   appendHoldControl(item,product);list.append(item);
  }
  parent.append(list);return true;
 }
 function openNeeds(notice){
 if(host.getConversationNpcId?.())host.closeChat();
 const view=survival.view,context=survivalContext(),services=getSurvivalServices(context),b=show('Ton inventaire','CINDY · OBJETS ET CONTENANTS','inventory');
 const version=interactionVersion;
 b.append(button('Fermer l’inventaire',()=>panel.close(),'Retour au jeu · Échap'));
 if(notice)b.append(el('p',notice,'survival-note'));
 const balance=el('div',null,'inventory-balance');
 balance.append(el('span','Porte-monnaie','inventory-readout-label'),el('strong',String(view.credits)),el('small',' crédits fictifs'));
 b.append(balance);
 if(arrivalTrace){
  const docs=el('section',null,'inventory-carried');docs.setAttribute('aria-label','Documents');
  docs.append(el('h3','Documents'),button('Relire · Relevé du laboratoire',()=>{
   if(!panel.open||version!==interactionVersion)return;
   const documentView=show('Relevé du laboratoire','DOCUMENT · PROLOGUE');
   documentView.append(el('p',ARRIVAL_TRACE),button('Retour à l’inventaire',()=>openInventory()));
  },'La feuille ramassée au sol.'));
  b.append(docs);
 }
 const pocketProvisions=appendPocketProvisions(b,view,version);
 if(catalog.venueBuilding.consigne)b.append(button(current?.venueId==='consigne'?'Ouvrir la borne de consigne':'Rejoindre la Consigne circulaire',()=>current?.venueId==='consigne'?openDeposit():jumpToPlace('venue:consigne'),'Canettes : 1 crédit. Bouteilles : 2 crédits. Service automatique 24 h/24.'));
 const storedBags=luggage.list().filter(row=>!row.owner.startsWith('pnj:'));
 const carried=storedBags.filter(bag=>['hand','worn'].includes(bag.location.mode)).sort((a,b)=>(b.id===starterLuggageId)-(a.id===starterLuggageId));
 const primary=carried[0],ownedStarter=storedBags.find(bag=>bag.id===starterLuggageId);
 const section=el('section',null,'inventory-carried');section.append(el('h3','Avec toi'));
 for(const bag of carried){
  const {usage}=bag,m=LUGGAGE_MODELS[bag.model],items=Object.entries(bag.items);
  const stock=items.length?items.map(([key,count])=>itemName(key)+' ×'+count).join(' · '):'Pas d’objet rangé dedans.';
  section.append(button('Ouvrir · '+luggageName(bag),()=>openLuggage(bag.id),'Équipé · '+usage.slots+'/'+m.slots+' places'),el('p',stock,'inventory-bag-contents'));
 }
 if(ownedStarter&&ownedStarter.id!==primary?.id&&!carried.some(bag=>bag.id===starterLuggageId)){
  const state={ground:'Posée au sol',storage:'Rangée dans le placard',vehicle:'Chargée en voiture volante',nested:'Dans un autre bagage'}[ownedStarter.location.mode]||'Dans le quartier';
  section.append(button(luggageName(ownedStarter)+' · '+state,()=>openLuggage(ownedStarter.id),ownedStarter.accessible?'Le contenu est à portée.':'Le contenu ne peut pas être manipulé d’ici.'));
 }
 if(!carried.length){
  section.append(el('p','Aucune valise ni sac équipé.','inventory-empty'));
  if(!getArrivalCase(survival.snapshot()).collected)section.append(el('p','La valise de départ est encore au sol. Approche-toi et appuie sur F pour la prendre.'));
 }
 b.append(section);appendHomeInventory(b);
 const meters=el('div',null,'survival-panel-stats');for(const [key,value]of Object.entries(view.needs))meters.append(needMeter(key,value).label);
 b.append(el('h3','État de Cindy'),meters,el('p',view.consequence));
 if(host.openCivicOffice)b.append(button('Trouver du travail',()=>{panel.close();host.closeChat();host.openCivicOffice('jobs');},'Centre de recrutement · déposer une candidature ou voir les offres.'));
 if(host.openCreditReceipts)b.append(button('Voir mes transferts de crédits',()=>{panel.close();host.openCreditReceipts();},'Dons et aides entre personnages, avec reçu.'));
 const condition=host.getBodyInfo?.();
 if(condition)b.append(el('h3','Effets et récupération'),...condition.map(line=>el('p',line,'muted')));
 if(host.openPlayerHousing)b.append(button('Logements à louer ou à acheter',()=>{panel.close();host.openPlayerHousing();},'Cinq logements et inventaires séparés.'));
 if(host.openCityPhone)b.append(button('Téléphone d’Aurora',()=>{panel.close();host.openCityPhone();},'Contacts, croquis, appels et commandes du jeu.'));
 const garments=host.getTailorGarments?.()||[];
 if(garments.length){b.append(el('h3','Vêtements sur mesure'));
  for(const item of garments)b.append(button(item.label,()=>host.openTailorGarment?.(item.id),item.worn?'Porté en ce moment.':'Acheté et remis dans la ville.'));}
 const held=heldObject.current;
 if(held){
  b.append(el('h3','En main · '+itemName(held.id)),button('Ranger dans l’inventaire',()=>{if(heldObject.stow())host.save();openNeeds();},'L’objet reste dans ton sac.'));
  if(heldObject.canDrop){
   const drop=button('Déposer au sol · '+itemName(held.id),()=>dropHeld({fromInventory:true}),seating.seated?'Lève-toi pour déposer cet objet. Tu peux le ranger dans ton sac sans te lever.':'Pose une unité devant toi. Regarde-la et appuie sur F pour la reprendre.');
   drop.disabled=seating.seated;b.append(drop);
  }
 }
 b.append(button('Bagages · sacs, sacoches et valises',()=>openLuggage(),'Transport, poids et inventaires séparés.'));
 if(!pocketProvisions&&carried.length&&!carried.some(bag=>Object.keys(bag.items).some(id=>SURVIVAL_PRODUCTS.some(p=>p.id===id))))
  b.append(el('p','Aucune provision sur toi. Le refuge de la Place des possibles peut t’aider gratuitement.'));
 appendRecoveryInventory(b,context,services);
 b.append(el('h3',current?'Services ici · '+describeRoom(current):'Trouver de quoi vivre'));if(context.type==='venue'&&context.authorized)addServiceDisplay(b,context.venueId);if(services.shop)b.append(button('Acheter des provisions',()=>openShop(),'Prix en crédits du jeu · ajout dans votre sac'));
 if(context.refugeSharedWater)b.append(el('p',host.waterReserve?.()===0?'Fontaine à sec : le réseau n’a plus d’eau. Le repas de secours reste gratuit.':'Le repas de secours reste gratuit. La fontaine utilise la réserve d’eau du quartier.','survival-note'));
 // The Refuge has two nearby fixtures: the nearest one does not decide
 // which of the two services to show. The click still checks real reach.
 const drink=context.refugeSharedWater?survivalContext('refill'):context;
 const wash=context.refugeSharedWater?survivalContext('wash'):context;
 const actions=[
  ['refill',drink.connectedTap?(drink.publicFountain?'Boire à l’abreuvoir':'Boire au lavabo'):'Boire & remplir la gourde',drink.connectedTap?'Une portion bue · réseau d’eau du quartier':'Gratuit · eau rétablie et au moins deux portions dans le sac'],
  ['toilet','Utiliser les sanitaires','Gratuit · confort rétabli, en privé'],
  ['wash',wash.connectedTap?'Se laver les mains':'Se rafraîchir','Gratuit · hygiène rétablie'],
  ['rest','Se reposer 30 minutes','Gratuit · énergie +24, jusqu’à 65 · le temps passe'],
  ['sleep',context.venueId==='place'?'Dormir au refuge · 6 heures':'Dormir · 6 heures',context.venueId==='place'?(context.refugeSharedWater?'Gratuit, sans invitation · énergie rétablie, repas simple et sanitaires inclus. Eau à la fontaine.':'Gratuit, sans invitation · énergie rétablie, petit déjeuner et sanitaires inclus'):'Énergie rétablie · prévoyez de quoi manger et boire au réveil'],
  ['aid','Demander l’accueil solidaire','Repas de secours sans frais, même de nuit · coupe le pire de la faim sans rassasier'],
  ['work','Donner un coup de main · +6 crédits','Trier des pièces pendant 45 minutes · fatigue légère · un service toutes les 120 minutes vécues']
 ];
 for(const [type,title,description] of actions){
  const selected=type==='refill'?drink:type==='wash'?wash:context;
  const available=selected===context?services[type]:getSurvivalServices(selected)[type];
  if(!available||type==='wash'&&(selected.publicFountain||context.refugeSharedWater&&!selected.connectedTap))continue;
  b.append(button(title,()=>type==='toilet'&&(room?.privacyCabin||room?.cafeWcSeat||context.type==='park-wc')?useCabin(context,context.type==='park-wc'):actSurvival({type},false,selected),description));
 }
 if(!Object.values(services).some(Boolean))b.append(el('p','Les services se prennent sur place. Vous pouvez manger et boire ce que vous transportez partout.'));
 if(current?.type==='venue'&&!['pawnshop','consigne'].includes(current.venueId)){b.append(button('Loisirs du lieu',openActivity,'Mini-jeux indépendants des achats et de votre sac'));if(locations().some(p=>p.venue===current.venueId))b.append(button('Examiner les pistes du lieu',openMissions));}
 if(localRepeatables().length)b.append(button('Activités rejouables ici',openObjectList,'Cuisine, travail, réparation ou culture selon le lieu · ressources du sac'));if(current?.type==='venue'){const objects=INTERACTIVE_OBJECTS.filter(o=>o.venueId===current.venueId);if(objects.length)b.append(el('h3','Objets à manipuler ici'));for(const obj of objects){const status=getObjectStatus(survival.snapshot(),obj.id,context);b.append(button((status.completed?'✓ ':'')+obj.label,()=>{const d=Math.hypot(host.player.x-obj.x,host.player.z-obj.z);if(d<=2.8)openObject(obj.id);else{panel.close();host.player.yaw=Math.atan2(obj.x-host.player.x,-(obj.z-host.player.z));host.toast('Approchez de '+obj.label.toLocaleLowerCase('fr')+' puis appuyez sur F.');}},status.completed?'Résultat conservé':Math.ceil(Math.hypot(host.player.x-obj.x,host.player.z-obj.z))+' m · interaction sur place'));}}
 b.append(el('h3','Adresses utiles'));for(const [id,label,description]of [['place','Accueil & refuge gratuit','Place des possibles · eau, repas de secours, toilettes, hygiène et sommeil sans invitation'],['epicerie','Épicerie · faire des provisions','Pain, fruits, soupe et eau'],['cantine','Cantine · manger & sanitaires','Repas, eau gratuite et toilettes'],['fabrique','Fabrique · gagner quelques crédits','Petit service facultatif contre des crédits fictifs'],['consigne','Consigne circulaire · rendre les contenants','Automates gratuits 24 h/24 · retour de canettes et bouteilles'],['pawnshop','Comptoir des trouvailles · revendre','Objets récupérés et bijoux fictifs · accueil selon présence']])if(catalog.venueBuilding[id])b.append(button('Rejoindre · '+label,()=>routeToService(id),description));b.append(el('p','Aucune mort automatique et aucune perte de mission : même épuisée, Cindy marche toujours au moins à 70 %. L’accueil solidaire reste ouvert, sans prix ni invitation.','muted'));}
 function luggageShopAvailable(){
  const marker=room?.hotspots?.find(p=>p.kind==='checkout');
  return current?.venueId==='vetements'&&survivalContext().authorized&&serviceState('vetements')?.deskOpen&&marker&&Math.hypot(host.player.x-marker.x,host.player.z-marker.z)<=3.05;
 }
 function openLuggage(selectedId,notice,selectedKey){
  if(host.getConversationNpcId?.())host.closeChat();
  const rows=luggage.list().filter(b=>!b.owner.startsWith('pnj:')),selected=rows.find(q=>q.id===selectedId);
  const b=show(selected?luggageName(selected):'Tes bagages','INVENTAIRE · CONTENANTS','inventory');
  const version=interactionVersion;
  const labels={hand:'Équipée · sur toi',worn:'Équipé · sur toi',ground:'Posé au sol',storage:'Rangé dans le placard',vehicle:'Chargé en voiture volante',nested:'Dans un autre bagage'};
  if(notice)b.append(el('p',notice,'survival-note'));
  const burden=Math.round(luggage.burden()*100)/100;if(burden>0)b.append(el('p','Poids porté : '+burden+' kg. Un chargement lourd ralentit vos déplacements.','muted'));
  const names=new Map(getInventoryItems(survival.snapshot()).map(item=>[item.id,item.name]));
  const update=(id,run)=>{if(!panel.open||version!==interactionVersion)return;const result=run();if(result.ok){host.save();updateSurvivalHUD();}openLuggage(id,result.ok?'C’est fait.':result.reason);};
  const row=selected, manage=el('details',null,'inventory-manage');
  manage.append(el('summary',row?'Options du bagage':'Services et adresses'));
  b.append(button('Retour à l’inventaire',()=>openNeeds()));appendHomeInventory(b);
  if(catalog.venueBuilding.consigne)manage.append(button(current?.venueId==='consigne'?'Ouvrir la borne de consigne':'Rejoindre la Consigne circulaire',()=>current?.venueId==='consigne'?openDeposit():jumpToPlace('venue:consigne')));
  if(row?.accessible&&[starterLuggageId,arrivalBackpackId].includes(row.id))manage.append(button(row.id===starterLuggageId?'Relire la lettre de la valise':'Lire le papier dans le sac',()=>arrivalNote(true,row.id),'Indice du début'));
  if(!row)for(const bag of rows){
   b.append(button(luggageName(bag)+' · '+labels[bag.location.mode],()=>openLuggage(bag.id),bag.owner==='cindy'?'À toi':'Prêt du Vestiaire'));
  }
  else b.append(el('p',labels[row.location.mode]+' · '+(row.owner==='cindy'?'À toi':'Prêt du Vestiaire'),'inventory-where'));
  if(!rows.length)b.append(el('p',luggage.list().some(b=>b.owner.startsWith('pnj:'))?'Tu n’as plus de bagage. Les bagages donnés restent dans les affaires de leur nouveau propriétaire.':'Récupérez la valise de départ ou passez à la caisse du Vestiaire des secondes vies.'));
  if(row){
   const {id,model,usage,accessible}=row,m=LUGGAGE_MODELS[model];
   const capacity=el('dl',null,'inventory-capacity inventory-readouts');
   for(const [label,value,max,unit] of [['Cases',usage.slots,m.slots,''],['Volume',usage.volume,m.volume,' L'],['Poids',usage.weight,m.weight,' kg']]){
    const cell=el('div',null,'inventory-readout'),text=value+' / '+max+unit;
    const meter=el('meter');meter.min=0;meter.max=max;meter.value=value;
    meter.setAttribute('aria-hidden','true');
    cell.append(el('dt',label,'inventory-readout-label'),el('dd',text),meter);
    if(label==='Cases')cell.append(el('small',(max-value)+' libres','inventory-free'));
    capacity.append(cell);
   }
   b.append(capacity);
   if(!accessible)b.append(el('p',row.location.mode==='vehicle'?'Contenu verrouillé jusqu’au débarquement.':'Approchez de ce bagage pour accéder au contenu.'));
   else{
    if(!['worn','hand'].includes(row.location.mode))manage.append(button('Prendre et porter',()=>update(id,()=>luggage.setLocation(id,'carry'))));
    if(row.location.mode!=='ground')manage.append(button('Poser à mes pieds',()=>update(id,()=>luggage.setLocation(id,'ground'))));
    if(atLuggageCloset(true)&&row.location.mode!=='storage')manage.append(button('Ranger le bagage dans le placard',()=>update(id,()=>luggage.setLocation(id,'storage'))));
    if(row.owner!=='cindy'&&luggageShopAvailable())manage.append(button('Rendre ce bagage au Vestiaire',()=>update(null,()=>luggageShopAvailable()?luggage.returnLoan(id):{ok:false,reason:'Rejoignez la caisse ouverte.'})));
    const gallery=el('div',null,'inventory-grid');gallery.setAttribute('role','group');gallery.setAttribute('aria-label','Cases de '+luggageName(row));
    const items=Object.entries(row.items),nested=rows.filter(bag=>bag.location.mode==='nested'&&bag.location.parent===id);
    let slotCount=0;
    const chosen=items.some(([key])=>key===selectedKey)?selectedKey:items[0]?.[0];
    const controls=el('section',null,'inventory-item-controls');controls.setAttribute('aria-label','Actions de l’objet choisi');
    const icons={pain:'🍞',fruits:'🍎',eau:'💧',banane:'🍌',soupe:'🥣',repas:'🍽',composant:'⚙',ferraille:'◆',ordi_aurora:'▣',lampe_assemblee:'◈',bouteille:'▤',canette:'▥'};
    const drawItem=key=>{
     const count=row.items[key];if(!count)return;
     for(const cell of gallery.querySelectorAll?.('button[data-item]')||[])cell.setAttribute('aria-pressed',String(cell.dataset.item===key));
     controls.replaceChildren(el('h4',itemName(key)+' · '+count+' unité'+(count>1?'s':'')+' dans la valise'));
     if(SURVIVAL_PRODUCTS.some(product=>product.id===key))controls.append(button((isDrink(key)?'Boire':'Manger')+' · '+itemName(key)+' ×'+count,()=>{
      if(!panel.open||version!==interactionVersion)return;
      const moved=luggage.transfer(key,id,'pocket');
      if(!moved.ok){openLuggage(id,moved.reason,key);return;}
      const consumed=actSurvival({type:'consume',itemId:key,allowSurplus:!isDrink(key)&&survival.view.needs.food>=100},false,null,true,{save:false});
      if(!consumed.ok)luggage.transfer(key,'pocket',id);
      else host.save();
      updateSurvivalHUD();openLuggage(id,consumed.message,key);
     },'Utiliser une portion directement.'));
     controls.append(button('Reprendre · '+itemName(key)+' ×'+count,()=>update(id,()=>luggage.transfer(key,id,'pocket'))));
     if(count>1)controls.append(button('Reprendre tout · '+itemName(key)+' ×'+count,()=>update(id,()=>luggage.transfer(key,id,'pocket',count))));
     controls.append(button('Prendre en main · '+itemName(key),()=>{
      if(!panel.open||version!==interactionVersion)return;
      const result=luggage.transfer(key,id,'pocket');
      if(!result.ok){openLuggage(id,result.reason,key);return;}
      heldObject.hold(key);host.save();updateSurvivalHUD();panel.close();
     },'Retire une unité de ce bagage et la met dans ta main.'));
    };
    const slot=(icon,label,key,run)=>{
     const cell=el('button',null,'inventory-slot inventory-slot--full');cell.type='button';cell.title=label;
     cell.setAttribute('aria-label','Case '+(++slotCount)+' · '+label);
     const symbol=el('span',icon,'slot-symbol');symbol.setAttribute('aria-hidden','true');
     cell.append(symbol,el('small',label,'slot-label'));if(key){cell.dataset.item=key;cell.setAttribute('aria-pressed',String(chosen===key));}
     cell.onclick=run;gallery.append(cell);
    };
    for(const [key,count] of items)for(let i=0;i<count;i++)slot(icons[key]||'◇',itemName(key)+(count>1?' '+(i+1)+'/'+count:''),key,()=>drawItem(key));
    for(const child of nested)slot('▤',luggageName(child),null,()=>openLuggage(child.id));
    while(slotCount<m.slots){
     const empty=el('div',null,'inventory-slot inventory-slot--empty');
     empty.setAttribute('aria-label','Case '+(++slotCount)+' libre');
     const index=el('span',String(slotCount).padStart(2,'0'),'slot-index');index.setAttribute('aria-hidden','true');
     empty.append(index,el('span','+','slot-empty-mark'));
     gallery.append(empty);
    }
    b.append(el('h3','Contenu'),gallery);
    if(chosen){drawItem(chosen);b.append(controls);}
    else if(!nested.length)b.append(el('p','Ce contenant est vide.'));
    for(const [key,name] of names)if(isTransferableInventoryItem(key)){
     b.append(button('Mettre dedans · '+name,()=>update(id,()=>luggage.transfer(key,'pocket',id))));
     const count=survival.inventoryCount(key);
     if(count>1)b.append(button('Ranger tout · '+name+' ×'+count,()=>update(id,()=>luggage.transfer(key,'pocket',id,count))));
    }
    for(const other of rows)if(other.id!==id&&other.accessible){
     b.append(button('Ranger ce bagage dans '+LUGGAGE_MODELS[other.model].label,()=>update(id,()=>luggage.setLocation(id,'nested',other.id))));
     for(const key of Object.keys(row.items))b.append(button('Transférer '+(host.playerItemLabel?.(key)||names.get(key)||key)+' vers '+LUGGAGE_MODELS[other.model].label,()=>update(id,()=>luggage.transfer(key,id,other.id))));
    }
   }
  }
  if(row&&rows.length>1)manage.append(button('Voir tous mes bagages',()=>openLuggage()));
  if(manage.children.length>1)b.append(manage);
  if(luggageShopAvailable()){
   b.append(el('h3','Au comptoir du Vestiaire'),button('Voir aussi les vêtements',()=>{panel.close();host.openRetail?.('vetements');}));
   for(const [model,m] of Object.entries(LUGGAGE_MODELS))for(const kind of ['purchase','loan']){
    const id=model+(kind==='loan'?'-pret':'');
    if(rows.some(row=>row.id===id))continue;
    b.append(button((kind==='loan'?'Emprunter ':'Acheter ')+m.label+(kind==='loan'?'':' · '+m.price+' cr.'),()=>update(id,()=>luggageShopAvailable()?luggage.acquire(model,{id,kind}):{ok:false,reason:'Le comptoir doit être ouvert et à portée.'})));
   }
  }else if(!row)b.append(button('Repérer le Vestiaire des secondes vies',()=>routeToService('vetements')));
 }
 function openPlayerStorage(bin,notice=''){
  const id=current?.residentId,building=findBuilding(current?.buildingId),row=building?.playerHomes?.[id];
  const labels=HOME_BIN_LABELS;
  const marker=room?.hotspots?.find(p=>p.storageId===bin);
  if(!row||!marker||Math.hypot(host.player.x-marker.x,host.player.z-marker.z)>3.25)return;
  const home=host.playerHomeRecord?.(id);
  if(home?.status==='available'&&host.playerHomeProspect?.(id)===true){
   const b=show(labels[bin],row.label+' · VISITE');b.append(el('p',row[bin]+' places · Tu peux inspecter le rangement. Il deviendra utilisable après la signature du bail.'));
   return;
  }
  if(!home?.bins?.[bin])return;
  const contents=home.bins[bin],total=Object.values(contents).reduce((a,b)=>a+b,0);
  const b=show(labels[bin],row.label),version=interactionVersion,expectedScene=room.id;
  let used=false;b.append(el('p',total+' / '+row[bin]+' places occupées. Le contenu est séparé de ton sac.'));
  if(notice)b.append(el('p',notice,'muted'));
  const move=(item,put)=>{
   if(used||!panel.open||version!==interactionVersion||room?.id!==expectedScene||current?.residentId!==id||
     roomAccessIssue(findBuilding(current.buildingId),current)||Math.hypot(host.player.x-marker.x,host.player.z-marker.z)>3.25)return;
   used=true;
   const r=host.movePlayerStorage?.({id,bin,item,put,minute:host.getLifeClock()?.minute||0,onSite:true});
   if(r)openPlayerStorage(bin,r.ok?(put?'Objet rangé.':'Objet repris dans ton sac.'):r.reason);
  };
  const bag=getInventoryItems(survival.snapshot());
  for(const [item,count] of Object.entries(contents)){const label=host.playerItemLabel?.(item)||item;b.append(button('Reprendre · '+label+' ×'+count,()=>move(item,false)));}
  if(home.status==='expired')b.append(el('p','Le bail est terminé. Tu peux reprendre tes effets, mais pas en ranger de nouveaux.'));
  else for(const item of bag.filter(item=>host.playerStorageFor?.(item.id)===bin))b.append(button('Ranger · '+item.name+' ×'+item.count,()=>move(item.id,true)));
 }
 function recoveryPoints(){if(current)return [];const s=survival.snapshot();return [getArrivalCase(s),...getRecoveryPoints(s)].filter(p=>p.available&&!p.full&&!p.containerId);}
 function arrivalNote(fromInventory=false,bagId=luggage.access(starterLuggageId)?starterLuggageId:arrivalBackpackId){
  const b=show('La lettre de la valise','ÉCRITE À LA MAIN');
  b.append(el('p',ARRIVAL_NOTE));
  if(luggage.access(bagId))b.append(button(bagId===starterLuggageId?'Voir le contenu de la valise':'Voir le contenu du sac',()=>openLuggage(bagId)));
  b.append(button(fromInventory?(bagId===starterLuggageId?'Retour à la valise':'Retour au sac'):'Reprendre le jeu',()=>fromInventory&&luggage.access(bagId)?openLuggage(bagId):panel.close()));
 }
 function collectStreet(point,bin=null,opening=false){
  const before=point.starter?Object.fromEntries(['pain','fruits','eau'].map(id=>[id,survival.inventoryCount(id)])):null;
  const result=actSurvival({type:'collect',pointId:point.id},false,null,true,{save:!point.starter,bin});
  if(result.ok){const interaction=objectInteraction({itemId:point.itemId,collectible:true});
   if(interaction.mode==='portable'){if(heldObject.hold(point.itemId,{pickedUp:true}))host.save();panel.close();}
   else if(point.starter){
    const earned=luggage.acquire('suitcase',{id:starterLuggageId,kind:'gift',ground:{scene:'street',x:point.x,z:point.z}});
    if(earned.ok){
     for(const [id,count] of Object.entries(before))if(survival.inventoryCount(id)>count)luggage.transfer(id,'pocket',starterLuggageId);
     luggage.setLocation(starterLuggageId,'carry');
    }
    updateSurvivalHUD();if(!opening){host.save();host.onCityActionCue?.(interaction.cue);arrivalNote();}
   }
  }
  return result;
 }
 function claimArrivalCredits(){
  survival.claimArrivalCredits();updateSurvivalHUD();return survival.view.credits;
 }
 function equipArrivalBag(){
  if(current){
   if(current.venueId!=='seuil'||!seuilOpeningUsed)return false;
   if(luggage.carriedIds().length)return true;
   const result=luggage.acquire('backpack',{id:arrivalBackpackId,kind:'gift'});
   if(!result.ok)return false;
   const equipped=luggage.setLocation(arrivalBackpackId,'carry').ok;
   if(equipped)updateSurvivalHUD();
   return equipped;
  }
  if(luggage.carriedIds().length)return true;
  const point=getArrivalCase(survival.snapshot());
  if(!point.collected){
   if(Math.hypot(host.player.x-point.x,host.player.z-point.z)>2.8)return false;
   const result=collectStreet(point,null,true);
   return result.ok&&luggage.carriedIds().includes(starterLuggageId);
  }
  // The restart has its own 40-credit allowance; never duplicate the old
  // valise or its physical supplies, even if someone else owns them now.
  claimArrivalCredits();
  const id=arrivalBackpackId;
  const result=luggage.acquire('backpack',{id,kind:'gift'});
  if(!result.ok)return false;
  const equipped=luggage.setLocation(id,'carry').ok;
  if(equipped)updateSurvivalHUD();
  return equipped;
 }
 function appendHoldControl(node,item){
  if(heldObject.current?.id===item.id||(!isTransferableInventoryItem(item.id)&&objectInteraction({itemId:item.id,owned:true}).mode!=='portable'))return;
  node.append(button('Prendre en main · '+item.name,()=>{if(heldObject.hold(item.id)){host.save();panel.close();}else host.toast('Cet objet ne se trouve plus dans votre sac.');},'Le montre dans votre main, sans utiliser ni dupliquer cet objet.'));
 }
 function appendRecoveryInventory(b,context,services){
  const version=interactionVersion;
  const items=getInventoryItems(survival.snapshot()).filter(p=>!p.effects);
  b.append(el('h3','Objets & souvenirs'));
  if(survival.snapshot().collectedRecovery.valise_depart!==undefined)b.append(button('Relire la lettre de la valise',arrivalNote));
  if(!items.length)b.append(el('p','Aucun objet récupéré. Cherchez les objets dans les jardins et près des murs, ou ouvrez une poubelle avec F.'));
  for(const item of items){const row=el('div',null,'survival-note');row.append(el('strong',item.name+' ×'+item.count),el('p',item.description||'Objet fictif trouvé dans la ville.'));const value=[];if(item.depositValue)value.push('Consigne : '+item.depositValue+' cr. / unité');if(item.sellValue)value.push('Revente : '+item.sellValue+' cr. / unité');if(value.length)row.append(el('small',value.join(' · ')));
   if(item.usable&&typeof host.useOwnedItem==='function')row.append(button(item.id==='ordi_aurora'?'Ouvrir le terminal Aurora':'Utiliser · '+item.name,()=>{
    if(survival.view.inventory[item.id]!==1){host.toast('Cet objet ne se trouve plus dans votre sac.');return;}
    panel.close();host.useOwnedItem(item.id);
   }));
   appendHoldControl(row,item);b.append(row);
   for(const [type,available,price,title]of [['deposit',services.deposit,item.depositValue,'Rendre à la consigne'],['sell',services.sell,item.sellValue,'Vendre au comptoir']])if(available&&price){const sell=button(title+' · '+item.name+' · +'+price+' cr.',()=>{if(panel.open&&version===interactionVersion)actSurvival({type,itemId:item.id,quantity:1},false,context);},'Retire réellement une unité de votre inventaire.');serviceControls.push({node:sell,selection:context,action:type,unavailable:false});b.append(sell);}
  }
  if(context.type==='venue'&&context.venueId==='consigne')b.append(el('p','Automate de consigne accessible 24 h/24. Seuls les contenants consignés sont repris.','muted'));
  if(context.type==='venue'&&context.venueId==='pawnshop')b.append(el('p','Le comptoir achète les objets et bijoux trouvés, à prix fictifs affichés. Aucune valeur du monde réel ni prêt sur gage.','muted'));
  if(!current){const points=recoveryPoints().map(p=>({...p,d:Math.hypot(p.x-host.player.x,p.z-host.player.z)})).filter(p=>p.d<12).sort((a,c)=>a.d-c.d);for(const p of points){const pickup=button((p.d<=2.8?'Ramasser · ':'Repéré · ')+p.label,()=>{const actual=Math.hypot(p.x-host.player.x,p.z-host.player.z);if(actual>2.8){panel.close();host.player.yaw=Math.atan2(p.x-host.player.x,-(p.z-host.player.z));host.toast('Approchez de l’objet lumineux puis appuyez sur F.');return;}collectStreet(p);},Math.ceil(p.d)+' m · '+(p.starter?'Récupérer ta valise':'La collecte prend 3 minutes dans le jeu'));b.append(pickup);}}
 }
 function buyFromGrowth(id,itemId){
  if(current||seating.seated||!host.authorizeGrowthPurchase?.(id,itemId))return {ok:false,message:'Le comptoir n’est pas accessible.',minutesSpent:0};
  return survival.act({type:'buy',itemId},{type:'venue',venueId:'epicerie',authorized:true,serviceState:{venueOpen:true,deskOpen:true}});
 }
 function orderBarFerment(){
  const context=survivalContext(),counter=room?.hotspots?.find(x=>x.id==='bar-counter');
  if(!counter||Math.hypot(counter.x-host.player.x,counter.z-host.player.z)>2.55)return {ok:false,message:'Approche-toi du comptoir du Virage avant de commander.'};
  const permission=host.canOrderFerment?.();
  if(permission!==true)return {ok:false,message:typeof permission==='string'?permission:'Ce verre n’est pas disponible.'};
  const result=survival.buyFerment(context,staff=>host.settleFerment?.(staff)===true);
  if(result.ok){host.onCityActionCue?.('cash');panel.close();host.onFoodIntake?.('ferment');host.save();updateSurvivalHUD();}
  return result;
 }
 function openShop(notice){
  const context=survivalContext(),cafe=context.type==='venue'&&context.venueId==='cafe',cantine=context.type==='venue'&&context.venueId==='cantine';
  // The café menu is readable in its actual room, even while service is
  // unavailable. Buying stays gated by the live desk and its location.
  if(!cafe&&!cantine&&!getSurvivalServices(context).shop){openNeeds(notice||getSurvivalServiceIssue(context,'buy')||'Entrez dans un commerce accessible pour acheter.');return;}
  const view=survival.view;
  const b=show(cafe?'Café des Aurores':places[context.venueId]?.name||'Comptoir',cafe?'COMPTOIR 01 / CAFÉ DES AURORES / 2089':'COMMERCE · CRÉDITS FICTIFS',cafe?'aurora-counter':'');
  const version=interactionVersion;
  b.className='survival-shop';
  let receipt;
  if(cafe){
   const fascia=el('div',null,'aurora-fascia');
   const balance=el('div',null,'aurora-balance');
   balance.append(el('span','PORTE-MONNAIE'),el('strong',view.credits+' cr. fictifs'));
   fascia.append(balance);
   addServiceDisplay(fascia,context.venueId);b.append(fascia);
   if(notice){
    receipt=el('div',null,'aurora-ticket');receipt.tabIndex=-1;
    receipt.append(el('small','RETOUR DU COMPTOIR'),el('p',notice),button('Voir dans mon inventaire',openInventory));b.append(receipt);
   }
  }else{
   addServiceDisplay(b,context.venueId);
   b.append(el('p',`Votre porte-monnaie : ${view.credits} crédits fictifs. Chaque achat ajoute une portion dans le sac ; choisissez ensuite de la manger ou de la boire. Aucun paiement réel.`));
   if(notice)b.append(el('p',notice,'survival-note'),button('Voir dans mon inventaire',()=>{
    if(panel.open&&version===interactionVersion)openInventory();
   }));
  }
  if(cantine&&host.gardenMenu){
   const section=el('section',null,'aurora-menu-group');
   const status=el('p',null,'survival-note');status.setAttribute('aria-live','polite');
   const offer=el('div');
   section.append(el('h3',host.cantineTerminalOpen?'Terminal d’achat · Écho':'Arrivages et bols du jour'),status,offer);
   b.append(section);
   let displayed='';
   refreshGardenMenu=()=>{
    if(version!==interactionVersion||!panel.open)return;
    const menu=host.gardenMenu(), now=survivalContext();
    if(!menu)return;
    const available=now.buildingId===context.buildingId&&now.venueId==='cantine'&&!getSurvivalServiceIssue(now,'buy');
    const terminal=typeof host.cantineTerminalOpen==='function',terminalOpen=terminal&&now.buildingId===context.buildingId&&now.venueId==='cantine'&&host.cantineTerminalOpen()===true;
    const clerk=terminal?terminalOpen?'echo':null:available?now.serviceState?.staffPresentIds.find(id=>!now.serviceState.staffBusyIds.includes(id)):null;
    const till=room?.hotspots?.find(x=>x.id==='food-register');
    const near=!!till&&Math.hypot(till.x-host.player.x,till.z-host.player.z)<=3.05;
    const wallet=survival.view;
    const options=(Array.isArray(menu.portions)?menu.portions:menu.id?[menu]:[]).flatMap(lot=>{
     const product=SURVIVAL_PRODUCTS.find(x=>x.id===(lot.mealId||(['region','epicerie'].includes(lot.source)?'repas_marche':'repas_jardin')));
     if(!product)return [];
     const missing=Math.max(0,product.price-wallet.credits);
     const blocker=missing?'Il te manque '+missing+' cr.':!near?'Approche du comptoir.':!clerk?(terminal?'Le terminal ne distribue pas de repas pour le moment.':'Le comptoir attend une personne disponible.'):
      wallet.inventory[product.id]>=(product.maxStack||20)?'Ton sac ne peut pas prendre un bol de plus.':null;
     return [{lot,product,missing,blocker}];
    });
    const fruit=wallet.inventory.fruit_toit||0,berries=wallet.inventory.baie_azur||0,receiver=fruit||berries?host.roofFruitReceiver?.():null;
    const lane=menu.transport?.some(job=>job.status==='carrying'&&job.nearCounter!==false)?cantineRemise():null;
    const key=JSON.stringify([menu,clerk,options.map(x=>x.blocker),fruit,berries,receiver,lane]);if(key===displayed)return;displayed=key;
    const delayText={water:'L’eau potable manque. La préparation reprendra quand la réserve sera alimentée.',staple:'Un ingrédient de base manque. L’équipe vérifie les réserves.',
     intake:'Le lot est arrivé, mais personne ne peut le réceptionner pour le moment.',
     cook:'Les ingrédients sont reçus. La cuisine attend une personne disponible.',
     courier:'Un lot est disponible, mais personne ne peut aller le chercher.',
     produce:'Aucun lot n’est prêt à ramasser au Jardin ou à l’épicerie.'};
    const immediateDelay=['staple','water','intake','cook'].includes(menu.shortage)?delayText[menu.shortage]:null;
    const provenance=lot=>lot.source==='baie'?'Baies azur du toit du 101':lot.source==='toit'?'Récolte du toit du 101':
     lot.source==='region'?'Val-des-Serres, via l’épicerie':lot.source==='epicerie'?'Acheté à l’épicerie':
     'Récolte de '+(host.residents.find(n=>n.id===lot.grower)?.name||'l’équipe du Jardin');

    status.textContent=menu.ready?menu.ready===1?'1 bol prêt · '+provenance(menu)+'.':menu.ready+' bols prêts. Choisis ta portion.':(menu.awaitingDeposit?'Cuisson terminée. Le bol sera offert dès que l’équipe le dépose au terminal.':null)||immediateDelay|| (menu.preparing?'Ingrédient reçu. Aucun bol ne sort avant la préparation.':menu.pending?'Ingrédient en livraison. Aucun bol n’est prêt.':host.cantinePreparedOnly&&delayText[menu.shortage]?delayText[menu.shortage]:host.cantinePreparedOnly?'Aucun repas prêt. La Cantine attend des ingrédients ou une livraison.':'Aucun bol du Jardin pour le moment. Le menu habituel reste disponible.');
    offer.replaceChildren();
    if(Number.isInteger(menu.pantry?.staple)&&Number.isInteger(menu.pantry?.potable)){
     const {staple,potable}=menu.pantry;
     const portions=n=>n+' '+(n===1?'portion':'portions');
     offer.append(el('p','Réserve de céréales de la Cantine : '+portions(staple)+' · Eau potable du réseau : '+portions(potable)+'.','survival-note'));
    }
    if(menu.ready>0&&menu.preparing&&['water','staple','cook'].includes(menu.shortage)){
     offer.append(el('p','Prochain bol · '+delayText[menu.shortage],'survival-note'));
    }
    if(menu.transport?.length){
     const names={gare:'Centre d’approvisionnement',jardin:'Jardin',epicerie:'Épicerie',region:'Épicerie · arrivage régional'};
     for(const job of menu.transport){
      const name=host.residents.find(n=>n.id===job.carrier)?.name;
      const label=job.detail||(job.status==='supplier'?'En route vers le dépôt.':job.status==='waiting'?(job.source==='gare'?'Lot réservé · attend un créneau de retrait.':'Retard : aucun livreur disponible.'):
       job.status==='carrying'?(name||'Le livreur')+' transporte le lot.':(name||'Le livreur')+' va chercher le lot.');
      offer.append(el('p',(names[job.source]||'Approvisionnement')+' · '+label.replace(/\.$/,'')+' · '+job.id,'survival-note'));
     }
    }
    if(lane==='blocked')offer.append(el('p','Les deux postes de remise sont encombrés. Le lot reste avec son livreur.','survival-note'));
    else if(lane==='side')offer.append(el('p','Poste principal encombré · Remise au relais latéral.','survival-note'));
    if(menu.cooking){
     const name=host.residents.find(n=>n.id===menu.cooking.actor)?.name||'la cuisine';
     const left=menu.cooking.remaining;
     const line=menu.cooking.atPlate?(left>0?name+' prépare le bol à la plaque · '+left+' min de cuisson dans le jeu, puis dépôt au terminal.':'Cuisson terminée · la cuisine doit confirmer les ingrédients.')
      :'En attente à la cuisine · '+name+' n’est pas au poste de cuisson.';
     offer.append(el('p',line,'survival-note'));
    }
    const progress=menu.ingredientProgress;
    if(progress){
     const requester=host.residents.find(n=>n.id===progress.requester)?.name||'La cuisine';
     const steps=['Source','Remise','Cuisine',progress.stage==='served'?'Servi':'Comptoir'];
     const stages={
      source:['Source à confirmer','La cuisine vérifie d’où viendra cet ingrédient.',0],
      handoff:['En attente d’une récolte','Cultive un fruit au toit du 101, puis remets-le au comptoir.',1],
      history:['Remise confirmée','La récolte a été reçue, mais le détail du bol n’est plus affiché.',1],
      kitchen:['Reçu, pas encore prêt','Le fruit a été remis. La cuisine doit encore préparer le bol.',2],
      ready:['Bol prêt au comptoir','Le fruit a été cuisiné. Cette portion n’a pas encore été servie.',3],
      served:['Bol servi','Ce fruit a été cuisiné, puis servi au comptoir.',3]
     };
     const [label,detail,index]=stages[progress.stage]||stages.source;
     const card=el('section',null,'cantine-ingredient-card');card.setAttribute('aria-label','Suivi de la demande d’ingrédient');
     const top=el('div',null,'cantine-ingredient-heading');
     top.append(el('strong',progress.kind==='roof'?'Fruit du toit du 101':'Nouvel ingrédient'),el('small','Demande · '+requester));
     const track=el('ol',null,'cantine-ingredient-track');
     for(const [i,step] of steps.entries()){
      const chip=el('li',step,i===index?'is-current':i<index?'is-complete':'');
      if(i===index)chip.setAttribute('aria-current','step');
      track.append(chip);
     }
     card.append(top,track,el('b',label),el('p',detail));offer.append(card);
    }
    if(fruit){
     const handoff=button('Donner 1 fruit du toit à la Cantine',()=>{
      if(!panel.open||version!==interactionVersion||handoff.disabled)return;
      const lot=host.offerRoofFruit?.();
      openShop(lot?'Fruit reçu. Il doit encore être préparé en cuisine.':'Rien n’a quitté ton sac. Il faut une place en réserve et une personne à la réception.');
     },receiver?fruit+' dans ton sac · Aucun crédit échangé.':'Approche du poste « Remettre une récolte » quand une personne est là.');
     handoff.disabled=!receiver;offer.append(handoff);
    }
    if(berries){
     const handoff=button('Donner 1 baie azur à la Cantine',()=>{
      if(!panel.open||version!==interactionVersion||handoff.disabled)return;
      const lot=host.offerRoofFruit?.('baie_azur');
      openShop(lot?'Baie reçue. Le bol aux baies azur sera offert après la cuisson.':'Rien n’a quitté ton sac. Il faut une place en réserve et une personne à la réception.');
     },receiver?berries+' dans ton sac · Aucun crédit échangé.':'Approche du poste « Remettre une récolte » quand une personne est là.');
     handoff.disabled=!receiver;offer.append(handoff);
    }
    if((!options.length||options.every(x=>x.missing))&&host.cantinePreparedOnly)offer.append(button('Trouver le Refuge · repas de secours gratuit',()=>routeToService('place'),'Place des possibles · ouvert jour et nuit, sans achat ni invitation.'));
    for(const {lot,product,blocker} of options){
     const expected=lot.id,recipeName=lot.recipe?.name||product.name;
     if(lot.recipe)offer.append(el('p','Essai proposé par '+(host.residents.find(n=>n.id===lot.recipe.by)?.name||'la cuisine')+' : '+recipeName+'.','survival-note'));
     const choice=button('Acheter · '+recipeName+' · '+product.price+' cr.',()=>{
      if(!panel.open||version!==interactionVersion||choice.disabled)return;
      const result=host.purchaseGardenMeal?.(expected,clerk);
      const notice=result?recipeName+' dans ton sac · lot '+result.id+' · '+product.price+' cr.':'Ce bol n’a pas été débité. Vérifie la disponibilité au comptoir.';
      host.toast(notice);openShop(notice);updateSurvivalHUD();
     },blocker||provenance(lot)+' · Lot '+expected+' · Bol à manger depuis ton sac.');
     choice.disabled=!!blocker;offer.append(choice);
    }
   };
   refreshGardenMenu();
  }
  if(context.venueId==='bar'){
   b.append(button('Boire au comptoir · Ferment d’Aurora · '+FERMENT_PRICE+' cr.',()=>{
    const receipt=orderBarFerment();host.toast(receipt.message);openShop(receipt.message);
   },'Alcool fictif. L’effet est progressif; plusieurs verres peuvent ralentir les déplacements. L’eau reste disponible.'));
   host.renderExhibitionCounter?.(b,()=>{
    const till=room?.hotspots?.find(h=>h.id==='bar-counter');
    return !!till&&Math.hypot(till.x-host.player.x,till.z-host.player.z)<=3.05;
   });
  }
  let machineCheck=null;
  function purchaseOption(product){
   const effects=Object.entries(product.effects).filter(([,n])=>n>0).map(([key,n])=>SURVIVAL_NEEDS[key]+' +'+n).join(' · ');
   const count=view.inventory[product.id];
   const description=effects+(!cafe||count?' · Dans tes poches : '+count:'');
   const label='Acheter · '+product.name+' · '+product.price+' cr.';
   const buy=button(label,()=>{
    if(!panel.open||version!==interactionVersion||buy.disabled)return;
    const till=room?.hotspots?.find(h=>h.id==='bar-counter'||h.id==='food-register');
    if(host.streetFrontages&&(!till||Math.hypot(till.x-host.player.x,till.z-host.player.z)>3.05)){host.toast('Approche du comptoir et paie sur place.');panel.close();return;}
    if(cafe&&product.id==='cafe_aurora'){
     const result=host.serveCafeCoffee();host.toast(result.message);openShop(result.message);updateSurvivalHUD();return;
    }
    actSurvival({type:'buy',itemId:product.id},true,context);
   },description);
   if(cafe){
    const name=el('strong',product.name),price=el('span',product.price+' cr.','aurora-price');
    buy.className='explore-option aurora-dish';buy.setAttribute('aria-label',label);
    buy.replaceChildren(name,price,el('small',description));
   }
   buy.disabled=view.credits<product.price||view.inventory[product.id]>=20;
   serviceControls.push({node:buy,selection:context,action:'buy',unavailable:buy.disabled});
   if(cafe&&product.id==='cafe_aurora'&&host.readCafeMachine){
    machineCheck=buy;buy.setAttribute('aria-describedby','cafeMachineAvailability');
   }
   return buy;
  }
  const products=getShopProducts(context.venueId).filter(x=>!cantine||!host.cantinePreparedOnly||x.id==='eau');
  if(cafe){
   if(typeof host.cafeDishView==='function'){
    const dishStatus=el('p','','muted');
    dishStatus.id='cafeDishState';dishStatus.hidden=true;dishStatus.setAttribute('role','status');dishStatus.setAttribute('aria-live','polite');
    const returnNote=el('small');
    const atCounter=()=>{
     const till=room?.hotspots?.find(h=>h.id==='food-register');
     return current?.venueId==='cafe'&&current.buildingId===context.buildingId&&!!till&&
      Math.hypot(host.player.x-till.x,host.player.z-till.z)<=3.05&&host.getLifeClock?.()?.paused!==true&&!document.hidden;
    };
    const returnCup=button('Rapporter une tasse vide',()=>{
     if(!panel.open||version!==interactionVersion||returnCup.hidden||returnCup.disabled||!atCounter()||!host.cafeDishView()?.carried)return;
     const message=host.returnCafeCup?.();
     if(message){host.toast(message);openShop(message);}
    });
    returnCup.append(returnNote);returnCup.hidden=true;returnCup.disabled=true;
    b.append(dishStatus,returnCup);
    const count=(n,one,many)=>n+' '+(n===1?one:many);
    refreshCafeDishes=()=>{
     if(!panel.open||version!==interactionVersion||current?.venueId!=='cafe'||current.buildingId!==context.buildingId)return;
     const dishes=host.cafeDishView(),items=[];
     if(dishes?.dirty)items.push(count(dishes.dirty,'tasse à laver','tasses à laver'));
     if(dishes?.washed)items.push(count(dishes.washed,'tasse lavée','tasses lavées'));
     const wait=dishes?.wait??(dishes?.working?'Oscar lave une tasse à l’évier':dishes?.counterTurn?'Priorité au comptoir, vaisselle en attente':'');
     if(dishes?.dirty&&wait)items.push(wait);
     const status=items.length?'Vaisselle d’Oscar · '+items.join(' · '):'';
     if(dishStatus.textContent!==status)dishStatus.textContent=status;
     if(dishStatus.hidden!==!status)dishStatus.hidden=!status;
     const carried=dishes?.carried||0,canReturn=!!carried&&atCounter()&&typeof host.returnCafeCup==='function';
     if(returnCup.hidden!==!carried)returnCup.hidden=!carried;
     if(returnCup.disabled===canReturn)returnCup.disabled=!canReturn;
     const hint=carried?count(carried,'tasse vide avec toi','tasses vides avec toi')+(canReturn?'':' · Approche du comptoir et reprends le jeu au besoin.'):'';
     if(returnNote.textContent!==hint)returnNote.textContent=hint;
    };
   }
   if(host.readCafeMachine){
    const status=el('p','','muted');status.id='cafeMachineAvailability';status.setAttribute('role','status');b.append(status);
    refreshCafeMachine=()=>{
     const machine=host.readCafeMachine();
     if(status.textContent!==machine.label)status.textContent=machine.label;
     if(machineCheck&&machine.blocker)machineCheck.disabled=true;
    };
   }
   if(host.serveCafeCoffee)products.unshift(SURVIVAL_PRODUCTS.find(p=>p.id==='cafe_aurora'));
   const showcase=new Set(['croissant_aurores','beigne_orbite','muffin_lueur','scone_aurores']);
   for(const [isShowcase,title] of [[true,'Vitrine des Aurores'],[false,'À boire et à manger']]){
    const group=el('section',null,'aurora-menu-group'),list=el('div',null,'aurora-menu-grid');
    group.append(el('h3',title));list.append(...products.filter(product=>showcase.has(product.id)===isShowcase).map(purchaseOption));
    group.append(list);b.append(group);
   }
   const foot=el('footer',null,'aurora-counter-foot');
   foot.append(el('p','Une fois servi, ton achat est dans Inventaire (I) → Provisions dans tes poches.'),button('Ouvrir mon inventaire',openInventory));
   const other=el('details');other.append(el('summary','Activités du lieu'),button('Défi du panier',openActivity,'Mini-jeu gratuit et séparé de la commande.'));
   foot.append(other);b.append(foot);refreshServiceDisplays(context);receipt?.focus?.({preventScroll:true});
  }else{
   b.append(...products.map(purchaseOption));
   if(!notice)b.append(button('Ouvrir mon inventaire',openInventory));
   b.append(button('Défi du panier',openActivity,'Mini-jeu gratuit et séparé : ne donne pas les produits du magasin'));
  }
 }
 function openDeposit(notice){
  const context=survivalContext();
  const issue=context.venueId!=='consigne'?'Il faut rejoindre la Consigne circulaire.':getSurvivalServiceIssue(context,'deposit');
  if(issue){host.toast(issue);return false;}
  const b=show('Consigne circulaire','AUTOMATE OUVERT 24 H/24'),version=interactionVersion;
  b.append(el('p','Ton solde : '+survival.view.credits+' crédits fictifs. La borne crédite ton porte-monnaie et retire les contenants du sac.'));
  if(notice)b.append(el('p',notice,'survival-note'));
  const items=getInventoryItems(survival.snapshot()).filter(i=>i.depositValue>0);
  if(!items.length)b.append(el('p','Tu n’as pas de contenant dans tes poches. Ramasse les canettes près des murs ou dans les poubelles avec F, ou transfère-les de ta valise vers tes poches.'));
  for(const item of items){
   const deposit=quantity=>{if(!panel.open||version!==interactionVersion)return;const result=actSurvival({type:'deposit',itemId:item.id,quantity},false,context,true);openDeposit(result.message);};
   b.append(button('Déposer · '+item.name+' ×'+item.count+' · +'+item.depositValue*item.count+' cr.',()=>deposit(item.count),item.depositValue+' crédit(s) fictif(s) par contenant.'));
   if(item.count>1)b.append(button('Déposer une unité · '+item.name+' · +'+item.depositValue+' cr.',()=>deposit(1)));
  }
  b.append(button('Fermer',()=>panel.close()));
  return true;
 }
 function openLocalActivity(){if(current?.venueId==='cafe')return openShop();if(current?.venueId==='consigne')return openDeposit();if(current?.venueId&&host.hasRetail?.(current.venueId)&&host.openRetail?.(current.venueId))return;if(current?.venueId==='cinema'&&host.openCinema?.())return;const services=getSurvivalServices(survivalContext());if(services.shop)openShop();else if(services.aid||services.work||services.deposit||services.sell||['laverie','pawnshop','consigne'].includes(current?.venueId))openNeeds();else openActivity();}
 updateSurvivalHUD();
 const liftStatus=el('div',null,'lift-status');liftStatus.hidden=true;document.body.append(liftStatus);
 function vacantHomeFloor(id,preferred){
  const b=findBuilding(catalog.homeBuilding[id]);if(!b)return null;
  const existing=b.roomFloors.apartments[id],occupied=new Set(Object.entries(b.roomFloors.apartments).filter(([p])=>p!==id).map(([,f])=>f));
  const alternatives=[preferred,...Array.from({length:b.floorCount-1},(_,i)=>b.floorCount-i)];
  return alternatives.find(f=>Number.isInteger(f)&&f>=2&&f<=b.floorCount&&f!==existing&&!occupied.has(f))??null;
 }
 function reassignHomeFloor(id,floor){
  const b=findBuilding(catalog.homeBuilding[id]);
  if(!b?.doorNumbers||vacantHomeFloor(id,floor)!==floor)return false;
  b.roomFloors.apartments[id]=floor;b.doorNumbers.apartments[id]=floor*100+75;
  geometries.clear();cityDirectory=rebuildDirectory();
  if(current?.residentId===id&&current?.type==='apartment')enter(b.id,{type:'landing',floor});
  return true;
 }
 function findBuilding(id){return catalog.buildings.find(b=>b.id===id);}
 function describeRoom(selection){return selection.type==='apartment'?'Appartement · '+(host.residents.find(n=>n.id===selection.residentId)?.name||'un habitant'):selection.type==='venue'?(places[selection.venueId]?.name||'Laboratoire du seuil'):selection.type==='elevator'?'Cabine d’ascenseur':selection.type==='landing'?'Palier · étage '+selection.floor:'Hall & ascenseur';}
 function floorFor(building,selection){if(selection.type==='apartment')return building.roomFloors?.apartments?.[selection.residentId]||0;if(selection.type==='venue')return building.roomFloors?.venues?.[selection.venueId]||0;return Number.isInteger(selection.floor)?Math.max(0,Math.min(building.floorCount,selection.floor)):0;}
 function roomAccessIssue(building,selection,seuilArrival=false){if(!building||building.decorOnly)return 'Passe par une entrée sur l’avenue.';if(selection?.type==='bridge')return building.skybridges?.some(b=>b.id===selection.bridgeId&&b.floor===selection.floor)?null:'Cette passerelle n’est pas accessible d’ici.';if(!['lobby','landing','elevator','venue','apartment'].includes(selection?.type)||(selection.type==='venue'&&!building.venueIds.includes(selection.venueId))||(selection.type==='apartment'&&!building.apartmentIds.includes(selection.residentId)))return 'Cette pièce ne fait pas partie de ce bâtiment.';if(selection.type==='apartment'&&(building.playerHomes?.[selection.residentId]?host.playerHomeEnter?.(selection.residentId)!==true&&host.playerHomeProspect?.(selection.residentId)!==true:!host.getRelationship(selection.residentId)?.apartmentInvited))return building.playerHomes?.[selection.residentId]?'Logement à louer ou à acheter à la régie.':'Appartement privé. Il faut recevoir une invitation de '+(host.residents.find(n=>n.id===selection.residentId)?.name||'cet habitant')+'.';if(selection.type==='venue'&&RELATIONSHIP_VENUES.some(v=>v.id===selection.venueId)&&!host.canVisitVenue(selection.venueId)){const v=RELATIONSHIP_VENUES.find(v=>v.id===selection.venueId);return 'Lieu privé. Parlez à '+v.hostIds.map(id=>host.residents.find(n=>n.id===id)?.name||id).join(', ')+' pour demander une invitation.';}if(selection.type==='venue'){const state=serviceState(selection.venueId);if(state?.venueOpen===false&&!(seuilArrival&&selection.venueId==='seuil'&&building.id===catalog.venueBuilding.seuil))return state.label||'Ce lieu est fermé. Revenez pendant ses horaires d’ouverture.';}return null;}
 function visitBuildingRoom(buildingId,selection){if(selection.type==='apartment'&&host.atApartmentBalcony?.(selection.residentId))return enter(buildingId,selection);if(selection.type==='apartment'&&host.rearResidence?.(buildingId)&&current?.buildingId!==buildingId)return host.routeToApartmentAir?.(selection.residentId)===true;if(host.isAirborne?.()){host.toast('Attendez la dépose avant de changer de lieu.');return false;}if(liftTrip){host.toast('La cabine est en route. Attendez son arrivée.');return false;}const building=findBuilding(buildingId),issue=roomAccessIssue(building,selection);if(issue){host.toast(issue);return false;}const floor=floorFor(building,selection);if(selection.type==='venue'&&building.storefronts?.some(f=>f.venueId===selection.venueId))return enter(buildingId,selection);if(current?.buildingId===buildingId&&current.floor===floor){enter(buildingId,{...selection,floor});return true;}if(current?.buildingId!==buildingId)enter(buildingId,{type:'elevator',floor:0});travelFloor(floor,{...selection,floor});return true;}
 function doorApproach(id){
  const balcony=host.apartmentBalcony?.(id);
  if(balcony&&host.atApartmentBalcony?.(id))return {...balcony.door,buildingId:balcony.buildingId};
  if(current?.type!=='landing'||!room)return null;
  const b=findBuilding(current.buildingId);
  if(!b?.apartmentIds.includes(id)||floorFor(b,{type:'apartment',residentId:id})!==current.floor)return null;
  return room.hotspots.find(p=>p.selection?.type==='apartment'&&p.selection.residentId===id&&Math.hypot(p.x-host.player.x,p.z-host.player.z)<=3.2)||null;
 }
 function homeReply(id){
  const n=host.residents.find(p=>p.id===id);
  if(!n)return 'silent';
  const actual=residentInterior(n,catalog);
  const present=actual?.type==='apartment'&&actual.residentId===id&&actual.buildingId===(current?.buildingId||host.apartmentBalcony?.(id)?.buildingId)&&!street.isInTransit(id);
  return homeRingState(n,{present,invited:host.getRelationship(id)?.apartmentInvited===true,invitable:host.canInviteAtDoor?.(id)===true});
 }
 function openHomeDoor(id,result,ring){
  const marker=doorApproach(id);
  if(!marker){host.toast('Approche-toi de la porte de cet appartement sur son palier.');return;}
  const buildingId=marker.buildingId||current?.buildingId,building=findBuilding(buildingId),unitRecord=building?.playerHomes?.[id];
  if(unitRecord){if(!enter(buildingId,{type:'apartment',residentId:id}))host.openPlayerHousing?.();return;}
  const n=host.residents.find(p=>p.id===id),b=show('Chez '+(n?.name||'cet habitant'),marker.buildingId?'SUR LE BALCON':'SUR LE PALIER');
  const unit=building?.doorNumbers?.apartments[id];
  if(unit)b.append(el('p',building.address.label+' · Porte '+unit,'muted'));
  if(ring)b.append(el('p',ring==='doorbell'?'Ding dong.':'Toc, toc.'));
  const line=result?homeDoorReply(n,{result,ring,minute:host.getLifeClock?.().minute}):'Tu es devant la porte. Tu peux cogner ou sonner. Une réponse ne veut pas forcément dire que tu peux entrer.';
  const reply=el('p',line,'survival-note');reply.setAttribute('role','status');b.append(reply);
  const offerVersion=interactionVersion,offeredFrom=buildingId;
  const stillAtDoor=()=>panel.open&&interactionVersion===offerVersion&&(current?.buildingId||host.apartmentBalcony?.(id)?.buildingId)===offeredFrom&&!!doorApproach(id);
  if(result==='welcome'){
   b.append(button('Accepter et entrer',()=>{
    if(!stillAtDoor())return;
    if(homeReply(id)!=='welcome'){openHomeDoor(id,homeReply(id));host.toast('L’invitation n’est plus disponible.');return;}
    if(!host.getRelationship(id)?.apartmentInvited&&host.grantDoorInvitation?.(id)!==true){host.toast('L’invitation n’est plus disponible.');panel.close();return;}
    if(enter(offeredFrom,{type:'apartment',residentId:id}))host.onDoorVisit?.(id);
   }),button('Une autre fois',()=>{if(stillAtDoor())panel.close();}));
   return;
  }
  if(result==='silent'&&ring==='doorbell'&&typeof host.leaveEchoDoorbell==='function'){
   const form=el('form','','echo-ask'),input=el('input'),label=el('label','Message privé à '+(n?.name||'cet habitant')),send=el('button','Laisser le message','primary');
   input.id='echo-doorbell-message';input.maxLength=280;input.autocomplete='off';label.htmlFor=input.id;send.type='submit';
   const portrait=el('div','','echo-bell-mark');
   host.mountEchoAtBell?.(portrait);
   form.append(portrait,el('p','Écho : « Personne n’a répondu. Tu peux laisser un message ici. »'),label,input,send);
   form.onsubmit=e=>{
    e.preventDefault();
    if(!stillAtDoor()||host.echoServiceActive?.()!==true)return;
    const r=host.leaveEchoDoorbell(id,input.value);
    reply.textContent=r?.ok?'Écho : « Ton message est enregistré. Il attend dans cette sonnette. »':
     r?.reason==='already-waiting'?'Il y a déjà un message en attente à cette porte.':'Le message n’a pas été enregistré. Écris un court texte sans données privées.';
    if(r?.ok)form.remove();
   };
   b.append(form);
  }
  if(result==='private'&&ring){
   host.onPrivateVisitBoundary?.(id);
   b.append(button('Voir les lieux publics',()=>{
    if(!stillAtDoor())return;
    directoryFilters.kind='outdoor';directoryFilters.query='';openBuildings();
   },'Consulter la carte sans changer les permissions de ce logement ni prendre rendez-vous.'));
  }
  for(const [cue,label] of [['knock','Frapper · Toc toc'],['doorbell','Sonner · Ding dong']]){
   b.append(button(label,()=>{if(!stillAtDoor())return;host.onObservationCue?.(cue);openHomeDoor(id,homeReply(id),cue);}));
  }
  b.append(button('Repartir',()=>{if(stillAtDoor())panel.close();}));
 }
 function faceResidentDoor(id){
  if(current?.type!=='landing'||liftTrip)return false;
  const marker=room?.hotspots.find(p=>p.selection?.type==='apartment'&&p.selection.residentId===id);
  if(!marker)return false;
  const side=Math.sign(marker.x)||1,unit=marker.selection.doorNumber;
  // The explicit address shortcut lands in the public hallway, on the
  // walkable side of the door. No remote knock, auto-entry, or new permission.
  const safe=[.95,1.35,1.75,2.2].map(offset=>({x:marker.x-offset*side,z:marker.z}))
   .find(p=>canMove(p.x,p.z)&&seatingPathClear(seatingContext(),p,{x:marker.x,z:marker.z},null,{bodies:false}));
  if(!safe){
   host.player.yaw=Math.atan2(marker.x-host.player.x,host.player.z-marker.z);
   host.toast('Approche-toi de la porte '+(unit||'de cet appartement')+' et appuie sur F pour cogner ou sonner.');
   return true;
  }
  Object.assign(host.player,safe,{yaw:side*Math.PI/2,pitch:0});
  host.save();
  openHomeDoor(id);
  host.toast('Palier · porte '+(unit||'de cet appartement')+' · tu peux cogner ou sonner.');
  return true;
 }
 function goToResidentDoor(buildingId,id){
  const building=findBuilding(buildingId);
  if(!building?.apartmentIds.includes(id)||building.playerHomes?.[id]||host.isAirborne?.()||liftTrip)return false;
  if(host.atApartmentBalcony?.(id)){openHomeDoor(id);return true;}
  if(host.rearResidence?.(buildingId)&&current?.buildingId!==buildingId&&!host.atResidenceGround?.(buildingId))return host.routeToApartmentAir?.(id)===true;
  if(!current&&host.atResidenceGround?.(buildingId))return enter(buildingId,{type:'lobby'});
  const floor=floorFor(building,{type:'apartment',residentId:id});
  if(floor<1)return false;
  if(current?.buildingId===buildingId&&current.type==='landing'&&current.floor===floor){
   panel.close();return faceResidentDoor(id);
  }
  if(!visitBuildingRoom(buildingId,{type:'landing',floor}))return false;
  if(liftTrip){liftTrip.doorResidentId=id;return true;}
  return faceResidentDoor(id);
 }
 function knockAtResidence(id){const buildingId=catalog.homeBuilding[id];return !!buildingId&&goToResidentDoor(buildingId,id);}
 function openEntrance(buildingId,preferredVenue){const building=findBuilding(buildingId);if(!building)return;const b=show(building.label+' · RDC + '+building.floorCount+' étages','ENTRÉE · CHOISIR UN LIEU');if(building.address)b.append(el('p',building.address.label,'muted'));b.append(el('p','Cette porte donne accès aux lieux ci-dessous. Choisissez votre destination : la cabine vous conduit au bon étage puis vous entrez dans la pièce. Vous pouvez aussi explorer le hall et les paliers librement.'));const venues=[...building.venueIds].sort((a,c)=>(c===preferredVenue?1:0)-(a===preferredVenue?1:0));for(const venueId of venues){const selection={type:'venue',venueId},floor=floorFor(building,selection),issue=roomAccessIssue(building,selection);b.append(button((issue?'🔒 ':'Aller à · ')+(building.venueNames[venueId]||places[venueId]?.name||venueId),()=>visitBuildingRoom(building.id,selection),'Niveau '+floor+' · '+(issue?issue:floor===0?'Entrée directe depuis la rue':'Ascenseur puis entrée dans ce lieu')));addServiceDisplay(b,venueId);}const doors=building.apartmentIds.filter(id=>!building.playerHomes?.[id]);for(const residentId of doors)b.append(button('Cogner ou sonner · '+(host.residents.find(n=>n.id===residentId)?.name||residentId),()=>goToResidentDoor(building.id,residentId),'Appartement · niveau '+floorFor(building,{type:'apartment',residentId})));b.append(button('Entrer dans le hall',()=>enter(building.id,{type:'lobby'}),'Rez-de-chaussée · ascenseur et tous les paliers'));if(!venues.length)b.append(el('p','Ce bâtiment contient des logements. Les appartements demandent une invitation ; les espaces communs restent accessibles.'));}
 function liftTravelRatio(trip){
  const now=performance.now(),suspended=document.hidden||host.getLifeClock?.()?.paused===true;
  if(!suspended&&!trip.suspended)trip.elapsed+=Math.max(0,now-trip.sampleAt);
  trip.sampleAt=now;trip.suspended=suspended;
  return Math.min(1,trip.elapsed/trip.duration);
 }
 document.addEventListener?.('visibilitychange',()=>{
  if(liftTrip&&document.hidden){liftTrip.suspended=true;liftTrip.sampleAt=performance.now();}
 });
 function stopLift(){liftTrip=null;liftStatus.hidden=true;document.body.classList.remove('lift-moving');}
 function returnToFloor(){if(!current)return;const floor=current.floor||0;enter(current.buildingId,{type:floor?'landing':'lobby',floor});}
 function enterLift(){if(!current||liftTrip)return;enter(current.buildingId,{type:'elevator',floor:current.floor||0});}
 function travelFloor(floor,destination=null){if(!current||liftTrip)return;const building=findBuilding(current.buildingId),from=current.floor||0;if(!Number.isInteger(floor)||floor<0||floor>building.floorCount)return;enter(building.id,{type:'elevator',floor:from});liftTrip={buildingId:building.id,from,floor,destination,sampleAt:performance.now(),elapsed:0,suspended:document.hidden||host.getLifeClock?.()?.paused===true,duration:Math.min(2600,850+Math.abs(floor-from)*120)};liftStatus.hidden=false;liftStatus.textContent='Ascenseur · départ du '+(from?'niveau '+from:'rez-de-chaussée')+(destination?' → '+describeRoom(destination):'');document.body.classList.add('lift-moving');host.clearInput();}
 function streetApproach(door,frontage=false){
  const point=distance=>({x:door.x-Math.sin(door.yaw)*distance,z:door.z+Math.cos(door.yaw)*distance});
  return (frontage?[3.15,2.5,1.8,1.2]:[1.8,1.2,.7]).map(point).find(p=>host.isStreetPositionSafe?.(p.x,p.z,.26)!==false)||point(1.8);
 }
 // A closed storefront can acquire furniture or a barrier after the last
 // save. Resume only on verified sidewalk, never at the ungated fallback.
 function safeResumeApproach(door){
  const sin=Math.sin(door.yaw),cos=Math.cos(door.yaw);
  for(const side of [0,.9,-.9,1.55,-1.55])for(const distance of [3.15,2.5,1.8,1.2]){
   const x=door.x-sin*distance+cos*side,z=door.z+cos*distance+sin*side;
   if(host.groundAccess?.(x,z,.32)!==false&&host.isStreetPositionSafe?.(x,z,.32)!==false)return {x,z};
  }
  return null;
 }
 const guideWalkable=(x,z)=>host.groundAccess?.(x,z,.31)!==false&&host.isStreetPositionSafe?.(x,z,.31)!==false;
 let walkingTurn=0,walkingWaypoint=null,walkingFixtures=null,walkingRefreshAt=-Infinity,walkingUnavailable=false,walkingProbe=null,passiveGuideKey=null;
 function refreshMissionStreetGuide(enabled,time,view,leadVenue){
  const passive=enabled&&!current&&!trackBuilding&&!!leadVenue&&!host.isAirborne?.();
  const active=passive?findBuilding(catalog.venueBuilding[leadVenue]):null;
  const destination=active?{id:leadVenue,name:active.venueNames[leadVenue]||places[leadVenue]?.name,
   floor:floorFor(active,{type:'venue',venueId:leadVenue})}:trackVenue;
  const shown=enabled&&!current&&!host.isAirborne?.()&&(!!active||trackVenue?.guide===true&&!!trackBuilding);
  if(streetGuide.hidden===shown)streetGuide.hidden=!shown;
  if(!shown)return;
  const b=active||findBuilding(trackBuilding),door=streetDoorFor(b,destination.id),pos=host.player;
  const distance=Math.hypot(door.x-pos.x,door.z-pos.z);
  const near=selectStreetEntrance(exteriorEntries,pos,{frontages:host.streetFrontages===true});
  // A hall and its storefronts share an address, not an entrance.
  const storefront=b.storefronts?.find(s=>s.venueId===destination.id);
  const sameFacade=near?.b.id===b.id;
  const rightDoor=sameFacade&&(storefront?near.shop?.venueId===storefront.venueId:!near.shop);
  const fixtures=host.streetExactObstacles?.()??null;
  const newPassive=!!active&&passiveGuideKey!==leadVenue;
  if(newPassive){
   walkingWaypoint=null;walkingRefreshAt=-Infinity;walkingUnavailable=false;walkingProbe=null;
  }
  passiveGuideKey=active?leadVenue:null;
  const changed=newPassive||fixtures!==walkingFixtures;
  const reached=walkingWaypoint&&Math.hypot(walkingWaypoint.x-pos.x,walkingWaypoint.z-pos.z)<1.65;
  // A cleared or newly blocked sidewalk should update the guide without J.
  // Throttle visibility searches; they never steer or move the player.
  const movedAfterBlock=walkingUnavailable&&walkingProbe&&Math.hypot(walkingProbe.x-pos.x,walkingProbe.z-pos.z)>=1.5;
  if(!rightDoor&&(changed||reached||movedAfterBlock)&&time-walkingRefreshAt>=.5){
   walkingRefreshAt=time;walkingFixtures=fixtures;walkingProbe={x:pos.x,z:pos.z};
   const next=street.previewWalk(pos,streetApproach(door,true),guideWalkable);
   walkingWaypoint=next?.length>1?(changed?next[0]:next.find(p=>Math.hypot(p.x-pos.x,p.z-pos.z)>=1.65))||null:null;
   walkingUnavailable=!next;
  }
  const target=sameFacade&&!rightDoor?door:(walkingWaypoint||door);
  const delta=Math.atan2(target.x-pos.x,pos.z-target.z)-pos.yaw;
  const bearing=Math.atan2(Math.sin(delta),Math.cos(delta));
  const direction=Math.abs(bearing)>2.48?'Derrière toi':bearing>.37?'Vers la droite':bearing<-.37?'Vers la gauche':'Devant toi';
  const level=destination.floor?'Niveau '+destination.floor:'Rez-de-chaussée';
  const detail=(b.address?.label||b.label)+' · '+level;
  const step=rightDoor?(destination.floor?'F · Ouvrir l’entrée, puis choisir le lieu':'F · Ouvrir l’entrée'):
   walkingUnavailable?'Pas de trajet à pied confirmé pour le moment':direction+' · '+Math.max(1,Math.round(distance))+' m jusqu’à l’entrée';
  for(const [index,value] of [destination.name,detail,step].entries()){
   const node=streetGuide.children[index];if(node&&node.textContent!==value)node.textContent=value;
  }
  const task=active?(view.destination?.pointId==='arrival_map'?'Lis le plan près de l’entrée.':'Lis les messages d’accueil.'):'';
  if(streetGuideTask.textContent!==task)streetGuideTask.textContent=task;
  streetGuideTask.hidden=!task;
 }
 function routeTo(id,fast=false,venueId,guide=false,arrivalNotice=null){walkingTurn=0;walkingWaypoint=null;walkingFixtures=host.streetExactObstacles?.()??null;walkingRefreshAt=-Infinity;walkingUnavailable=false;walkingProbe=null;passiveGuideKey=null;if(host.isAirborne?.()){host.toast('Attendez la dépose avant de changer de lieu.');return false;}trackVenue=null;const b=findBuilding(id);if(!b)return false;const door=streetDoorFor(b,venueId),resumePoint=fast&&arrivalNotice?safeResumeApproach(door):null;if(fast&&arrivalNotice&&!resumePoint)return false;if(host.rearResidence?.(b.id)&&!host.atResidenceGround?.(b.id))return host.callResidenceTaxi?.(b.id)===true;if(host.groundAccess&&!host.groundAccess(door.x,door.z,0)){host.toast('Ce secteur n’est pas accessible à pied.');return false;}host.onAirRoofExit?.();if(current)exit();if(!host.rearResidence?.(b.id))host.clearResidenceGround?.();trackBuilding=id;panel.close();document.querySelector('#map')?.close();const dx=door.x-host.player.x,dz=door.z-host.player.z;if(fast){seating.reset();wcEye=null;Object.assign(host.player,resumePoint||streetApproach(door,!!b.storefronts?.some(f=>f.venueId===venueId)));host.player.yaw=door.yaw;host.player.pitch=0;trackBuilding=null;}else{
  let face=door;
  if(guide&&host.isStreetPositionSafe){
   const approach=streetApproach(door,true);
   const path=street.previewWalk(host.player,approach,guideWalkable);
   walkingUnavailable=!path;walkingProbe={x:host.player.x,z:host.player.z};
   if(path?.length>1){face=walkingWaypoint=path[0];walkingTurn=Math.max(1,Math.round(Math.hypot(face.x-host.player.x,face.z-host.player.z)));}
   else if(path?.length===1&&Math.hypot(dx,dz)>3.25&&Math.hypot(approach.x-host.player.x,approach.z-host.player.z)>.2)face=approach;
  }
  host.player.yaw=Math.atan2(face.x-host.player.x,host.player.z-face.z);
 }host.toast(arrivalNotice||(fast?'Vous arrivez devant '+b.label+'. Appuyez sur F pour entrer.':'Direction '+b.label+' affichée. Vous pouvez aussi utiliser le trajet rapide.'));return true;}
 function routeToVenue(venueId,guide=false){const b=catalog.buildings.find(b=>b.venueIds.includes(venueId));if(!b)return false;const issue=roomAccessIssue(b,{type:'venue',venueId});if(issue){host.toast(issue);return false;}if(!routeTo(b.id,false,venueId,guide))return false;trackVenue={id:venueId,guide,name:b.venueNames[venueId]||places[venueId]?.name,floor:floorFor(b,{type:'venue',venueId})};host.toast('À pied vers '+trackVenue.name+' · '+(b.address?.label||b.label)+(trackVenue.floor?' · niveau '+trackVenue.floor:' · entrée sur rue')+'.'+(walkingTurn?' Contourne par le trottoir : avance '+walkingTurn+' m dans la direction indiquée, puis rouvre Missions (J).':''));return true;}
 const directoryFilters={query:'',kind:'all'};
 function directoryJump(row){
  if(host.isAirborne?.()){host.toast('Attendez la dépose avant de changer de lieu.');return false;}
  if(liftTrip){host.toast('Attendez que la cabine arrive.');return false;}
  if(row.kind==='outdoor'){
   const p=row.point;if(host.groundAccess&&p&&!host.groundAccess(p.x,p.z,.32)){host.toast('Ce point est hors de la zone piétonne.');return false;}
   if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)||host.isStreetPositionSafe?.(p.x,p.z,.29)===false){
    host.toast('Le point d’arrivée est obstrué. Il reste accessible à pied depuis l’avenue.');return false;
   }
   host.onAirRoofExit?.();if(current)exit();host.clearResidenceGround?.();seating.reset();wcEye=null;trackVenue=trackBuilding=null;host.closeChat();host.clearInput();
   Object.assign(host.player,{x:p.x,z:p.z,yaw:p.yaw||0,pitch:0});panel.close();document.querySelector('#map')?.close();
   host.save();host.toast('Vous êtes arrivé à : '+row.label+'.');return true;
  }
  const building=findBuilding(row.buildingId),issue=roomAccessIssue(building,row.selection);
  if(row.kind==='apartment'&&!building?.playerHomes?.[row.selection?.residentId]){document.querySelector('#map')?.close();return goToResidentDoor(row.buildingId,row.selection?.residentId);}
  if(issue){if(host.streetFrontages&&building){routeTo(building.id,true,row.selection?.venueId);host.toast(issue);return true;}host.toast(issue);return false;}
  document.querySelector('#map')?.close();
  if(row.kind==='building')return routeTo(row.buildingId,true)!==false;
  return visitBuildingRoom(row.buildingId,row.selection);
 }
 function visitRentalApartment(id){
  const b=catalog.buildings.find(row=>Object.hasOwn(row.playerHomes||{},id));
  if(!b||host.playerHomeStatus?.(id)!=='available'||host.playerHomeProspect?.(id)!==true){
   host.toast('La clé de visite n’est pas active. Vérifie la fiche du logement à la Régie.');return false;
  }
  return visitBuildingRoom(b.id,{type:'apartment',residentId:id});
 }
 function jumpToPlace(id){const entries=cityDirectory.entries,row=entries.find(r=>r.id===id)||entries.find(r=>r.id==='venue:'+id);return row?directoryJump(row):false;}
 function mapPlaces(query=''){return cityDirectory.search(query).filter(r=>query.trim()||r.kind==='venue'||r.kind==='outdoor').map(r=>{const p=r.point||streetDoorFor(findBuilding(r.buildingId),r.selection?.venueId);return p?{id:r.id,label:r.label,detail:r.detail,kind:r.kind,issue:r.issue,residentDoor:r.kind==='apartment'&&!findBuilding(r.buildingId)?.playerHomes?.[r.selection?.residentId],x:p.x,z:p.z}:null;}).filter(Boolean);}
 function openBuildings(){
  const b=show('Lieux et adresses','RÉPERTOIRE D’AURORA');
  b.append(el('p','Cherche une adresse, un numéro de porte, un lieu ou un habitant. Tu peux rejoindre un lieu ouvert directement. Les appartements et lieux privés demandent toujours une invitation.'));
  const search=el('input'),controls=el('div',null,'city-directory-controls'),kind=el('select'),status=el('p',null,'muted'),list=el('div',null,'city-directory-list');
  search.type='search';search.placeholder='Ex. 100 avenue des Aurores, porte 401, jardin…';search.autocomplete='off';search.setAttribute('aria-label','Rechercher un lieu');search.className='place-search';search.value=directoryFilters.query;
  kind.setAttribute('aria-label','Type de lieu');
  for(const [id,label] of [['all','Tous les lieux'],['outdoor','Dehors'],['venue','Commerces et lieux intérieurs'],['apartment','Appartements'],['building','Immeubles']]){
   const o=el('option',label);o.value=id;kind.append(o);
  }
  kind.value=directoryFilters.kind;status.setAttribute('role','status');
  controls.append(search,kind);b.append(controls,status,list);
  const render=()=>{
   const rows=cityDirectory.search(search.value,{kind:kind.value});
   status.textContent=rows.length?rows.length+' lieu(x) trouvé(s)':'Aucun lieu ne correspond à cette recherche.';
   list.replaceChildren(...rows.map(row=>{
    const card=el('article',null,'building-row city-directory-result');
    card.append(el('h3',row.label));if(row.detail)card.append(el('p',row.detail,'muted'));
    const building=findBuilding(row.buildingId),privateResident=row.kind==='apartment'&&!building?.playerHomes?.[row.selection?.residentId];
    if(row.issue&&!privateResident)card.append(el('p',row.issue,'muted'));
    if(privateResident)card.append(el('p','Appartement privé. Tu peux cogner sans invitation.', 'muted'));
    if(privateResident)card.append(button('Aller au palier · Cogner',()=>directoryJump(row)));
    else if(row.issue&&row.buildingId)card.append(button('Rejoindre l’entrée',()=>directoryJump(row)));
    else if(!row.issue)card.append(button(row.kind==='building'?'Rejoindre la porte':'Aller à · '+row.label,()=>directoryJump(row)));
    return card;
   }));
  };
  search.oninput=()=>{directoryFilters.query=search.value;render();};
  kind.onchange=()=>{directoryFilters.kind=kind.value;render();};render();search.focus();
 }
 function openDirectory(){if(!current)return;if(liftTrip){host.toast('La cabine arrive dans un instant.');return;}const building=findBuilding(current.buildingId),floor=current.floor||0,b=show(building.label+' · RDC + '+building.floorCount+' étages','ÉTAGES & ASCENSEUR');b.append(el('p','Vous êtes '+(floor?'au niveau '+floor:'au rez-de-chaussée')+'. Choisissez un niveau : vous voyagez en cabine puis arrivez dans son palier. Les portes donnent sur les lieux et les appartements.'));if(current.type!=='elevator')b.append(button('Entrer dans la cabine',enterLift,'Cabine 3D et panneau des étages'));if(current.type==='venue'||current.type==='apartment')b.append(button('Revenir au palier',returnToFloor));const floors=getBuildingFloors(building,host.residents);for(const route of building.skybridges||[])b.append(el('p','Niveau '+route.floor+' · '+route.label+' vers le '+route.to+'. Au palier, suis l’enseigne et approche de la porte.','muted'));for(const item of floors){const section=el('div',null,'floor-row');section.append(button((item.floor===floor?'● ':'')+item.label,()=>travelFloor(item.floor),item.rooms.map(r=>r.label).join(' · ')||'Espace commun accessible'));if(item.floor===floor&&current.type!=='elevator')for(const selection of item.rooms){if(selection.type==='lobby')continue;const door=selection.type==='apartment'&&!building.playerHomes?.[selection.residentId];section.append(button((door?'Cogner ou sonner · ':roomAccessIssue(building,selection)?'🔒 ':'Ouvrir · ')+selection.label,()=>door?goToResidentDoor(building.id,selection.residentId):enter(building.id,selection),door?'Approcher la porte au palier':roomAccessIssue(building,selection)||'Même étage'));if(selection.type==='venue')addServiceDisplay(section,selection.venueId);}b.append(section);}b.append(button('Choisir un lieu par son nom',()=>openEntrance(building.id),'Accès guidé par ascenseur'),button('Sortir du bâtiment',exit));}
 function addModels(mesh,selection){
  const overlayStart=mesh.length;
  // Props belong to a room's authored layout, never a universal set of crates.
  for(const prop of room?.modelProps||[]){
   const {name,x,y,z,scale=1,yaw=0}=prop,a=modelMesh(name);if(!a||![x,y,z,scale,yaw].every(Number.isFinite)||scale<=0)continue;
   const c=Math.cos(yaw),s=Math.sin(yaw);
   for(let i=0;i<a.length;i+=10)mesh.push((a[i]*c+a[i+2]*s)*scale+x,a[i+1]*scale+y,(-a[i]*s+a[i+2]*c)*scale+z,a[i+3]*c+a[i+5]*s,a[i+4],-a[i+3]*s+a[i+5]*c,...a.slice(i+6,i+10));
  }
  for(const point of (selection.type==='lobby'?(current?.buildingId===catalog.venueBuilding.seuil?publicEntryCopies(LOCATIONS).filter(p=>p.hall):[]):(['place','archives'].includes(selection.venueId)?[...LOCATIONS,...publicEntryCopies(LOCATIONS)]:LOCATIONS).filter(p=>!p.hall&&selection.type==='venue'&&p.venue===selection.venueId))){const a=authoredPoint(point).interiorAnchor;mesh.push(...host.buildGeometry(api=>{api.cylinder(a.x,.025,a.z,.30,.05,[.18,.41,.42],.35,10);api.box(a.x,.53,a.z,.09,1.0,.09,[.22,.48,.50]);api.box(a.x,1.1,a.z,.08,.25,.08,[.55,.95,.85],1.8);}));}if(mesh.cafeOverlay)mesh.cafeOverlay.push(...mesh.slice(overlayStart));return mesh;
 }
 function atCafeThreshold(cross){return typeof host.cafeThresholdTransition==='function'?host.cafeThresholdTransition(cross):cross();}
 function leaveRoom(walkedDoor=false,arrival=null){
  if(current?.venueId!=='cafe'||!room?.streetEntry)return exit(walkedDoor,false,arrival);
  const place=current;
  return atCafeThreshold(()=>current===place&&exit(walkedDoor,false,arrival)!==false);
 }
 function enterCafeByDoor(buildingId,arrival){
  const selection={type:'venue',venueId:'cafe'},building=findBuilding(buildingId),issue=roomAccessIssue(building,selection);
  if(current)return false;
  if(issue){host.toast(issue);return false;}
  return atCafeThreshold(()=>!current&&enter(buildingId,selection,true,arrival));
 }
 function hasPublicStreetDoor(building,selection){
  return !!building&&selection?.type==='venue'&&floorFor(building,selection)===0&&
   building.storefronts?.some(f=>f.venueId===selection.venueId)&&!RELATIONSHIP_VENUES.some(v=>v.id===selection.venueId);
 }
 function publicEscortDoor(building,selection){return hasPublicStreetDoor(building,selection)&&!roomAccessIssue(building,selection);}
 function escortStorefronts(center){
  if(current||!center)return [];
  return exteriorEntries.filter(({shop})=>shop).map(({b,door,shop})=>{
   const {venueId}=shop,selection={type:'venue',venueId},at=streetApproach(door,true);
   const issue=publicEscortDoor(b,selection)?null:'Ce lieu n’est pas accessible maintenant.';
   return {...at,name:shop.label,aliases:[venueId,...({cafe:['café'],bar:['bar'],cinema:['cinéma'],jardin:['Serre des racines','Jardin des racines','la serre'],police:['police','poste de quartier','bureau de médiation'],epicerie:['épicerie'],boulangerie:['boulangerie'],vetements:['magasin de vêtements']}[venueId]||[])],
     issue,near:Math.hypot(at.x-center.x,at.z-center.z)<38,doorTarget:{buildingId:b.id,venueId}};
  });
 }
 function escortObjectTarget(objectId){
  if(current?.venueId!=='jardin'||objectId!=='harvest_planter')return null;
  const item=room?.hotspots?.find(p=>p.objectId===objectId);
  if(!item?.interactionAnchor)return null;
  const target=[[-1.2,0],[1.2,0],[0,1.3],[0,-1.3],[-1,1],[1,1]].map(([x,z])=>({x:item.x+x,z:item.z+z}))
   .find(p=>canMove(p.x,p.z));
  return target?{...target,name:item.label,object:objectId}:null;
 }
 function escortVenueRoute(venueId,object){
  const target=exteriorEntries.find(({shop})=>shop?.venueId===venueId);
  if(!target)return null;
  const {b,door,shop}=target,selection={type:'venue',venueId};
  const outer=streetApproach(door,true);
  // The guide needs body clearance, not just the player's narrower map spawn.
  const guideApproach=object?[[0,2.5],[.8,2.5],[-.8,2.5],[0,1.8],[.8,1.8],[-.8,1.8],[0,3.15]]
   .map(([side,out])=>({x:door.x-Math.sin(door.yaw)*out+Math.cos(door.yaw)*side,z:door.z+Math.cos(door.yaw)*out+Math.sin(door.yaw)*side}))
   .find(p=>host.isStreetPositionSafe?.(p.x,p.z,.34)!==false):outer;
  if(!guideApproach)return null;
  const at=guideApproach,streetTarget={...at,name:shop.label,doorTarget:{buildingId:b.id,venueId},...(object?{object}:{}),
   issue:publicEscortDoor(b,selection)?null:'inaccessible'};
  if(!current)return streetTarget;
  if(current.venueId===venueId)return object?escortObjectTarget(object):{already:true,name:shop.label};
  const origin=findBuilding(current.buildingId);
  if(!room?.streetEntry||!room.exit||!hasPublicStreetDoor(origin,current))return null;
  const exterior=streetApproach(streetDoorFor(origin,current.venueId),true);
  if(Math.hypot(at.x-exterior.x,at.z-exterior.z)>37)return {...streetTarget,issue:'loin'};
  const exit=room.exit,near=[{x:exit.x,z:exit.z-1.02},{x:exit.x+.8,z:exit.z-1.1},{x:exit.x-.8,z:exit.z-1.1}].find(p=>canMove(p.x,p.z));
  return near?{...near,name:shop.label,exitTarget:true,streetTarget,...(object?{object}:{}),issue:streetTarget.issue}:null;
 }
 const restoreBridge=Symbol('restoreBridge'),bridgeLanding=Symbol('bridgeLanding'),restoreApartment=Symbol('restoreApartment'),seuilArrivalDoor=Symbol('seuilArrivalDoor');
 let seuilOpeningUsed=false;
 function enterAtSeuilForOpening(){
  const id=catalog.venueBuilding.seuil;
  if(current||seuilOpeningUsed||!id||saved.location||saved.campaign)return false;
  if(!enter(id,{type:'venue',venueId:'seuil'},seuilArrivalDoor))return false;
  const stand=room?.openingBed?.stand;
  if(stand&&canMove(stand.x,stand.z))Object.assign(host.player,stand);
  seuilOpeningUsed=true;host.save();return true;
 }
 function enter(buildingId,selection={type:'lobby'},walkedDoor=false,thresholdArrival=null){if(selection.type==='bridge'&&walkedDoor!==restoreBridge&&(current?.buildingId!==buildingId||current?.type!=='landing'||current.floor!==selection.floor))return false;if(host.isAirborne?.()){host.toast('Attendez la dépose avant d’entrer.');return false;}const comingFromStreet=!current;const building=findBuilding(buildingId),issue=roomAccessIssue(building,selection,walkedDoor===seuilArrivalDoor);if(selection.type==='apartment'&&walkedDoor!==restoreApartment&&host.rearResidence?.(buildingId)&&!host.atApartmentBalcony?.(selection.residentId)&&(current?.buildingId!==buildingId||current?.floor!==floorFor(building,selection)||current?.type!=='landing'))return host.routeToApartmentAir?.(selection.residentId)===true;if(issue){host.toast(issue);return false;}
  if(walkedDoor&&walkedDoor!==seuilArrivalDoor&&comingFromStreet&&publicEscortDoor(building,selection)&&host.holdEscortDoor?.({buildingId,venueId:selection.venueId,door:streetDoorFor(building,selection.venueId)})){
   host.toast('Attends ton guide devant la porte. Tu peux aussi arrêter la promenade pour entrer seule.');return false;
  }
  const previousScene=sceneKey();
  host.onAirRoofExit?.();stopLift();seating.reset();wcEye=null;nearestAction=null;host.closeChat();host.clearInput();motion.reset();motionRender=[];motionFrame=-1;selection={...selection,floor:floorFor(building,selection)};current={buildingId,...selection};room=createInteriorRoom(building,selection,host.residents,{managementTerminal:host.hasManagementTerminal?.(current.venueId)===true,foodStations:host.cantinePreparedOnly===true,cantineLocker:host.cantineLocker===true,objectStates:objectStates(),repeatableStates:repeatableStates(),worldConsequences:worldEffects(),cityRenovationWindow:host.getCityWindow?.()===true,vestiairePaint:host.getVestiairePaint?.(),apartmentFormat:host.getApartmentFormat?.(current.residentId),barArtwork:current.venueId==='bar'?host.getBarArtwork?.():null,privateBalcony:current.type==='apartment'&&!!host.apartmentBalcony?.(current.residentId),cafeChairPose});current.floor=room.floor??selection.floor;if(previousScene!==sceneKey())sceneVisit++;
  // Load the actual room occupants' authored meshes immediately, rather than
  // only when they enter the camera frustum. Membership still comes from the
  // canonical simulation; this neither teleports nor adds an occupant.
  if(host.warmRoomResidents){
   const locations=canonicalLocations();
   host.warmRoomResidents(host.residents.filter(n=>sameRoom(locations[n.id])));
  }
  if(walkedDoor&&walkedDoor!==seuilArrivalDoor&&comingFromStreet&&publicEscortDoor(building,current)){
   const spawn=room.spawn;
   const arrival=[[1.05,-.25],[-1.05,-.25],[0,-1.05],[0,1.05]].map(([x,z])=>({x:spawn.x+x,z:spawn.z+z})).find(p=>canMove(p.x,p.z));
   host.crossEscortDoor?.({from:'street',to:sceneKey(),door:streetDoorFor(building,current.venueId),location:{...current},arrival,escortObjectTarget});
  }
  if(comingFromStreet||selection.type==='venue'||selection.type==='apartment'||selection.type==='bridge'||walkedDoor===bridgeLanding)host.onCityActionCue?.('door-open');const key=room.id+':'+JSON.stringify([objectStates(),repeatableStates(),worldEffects(),host.getCityWindow?.()===true,host.getVestiairePaint?.()?.label,current.venueId==='bar'?host.getBarArtworkId?.():null]);visualCycleKey=JSON.stringify([repeatableStates(),current.venueId==='bar'?host.getBarArtworkId?.():null]);let geometry=geometries.get(key);if(!geometry){geometry=addModels(buildRoomGeometry(room, current),selection);geometries.set(key,geometry);if(geometries.size>12)geometries.delete(geometries.keys().next().value);}host.setGeometry(geometry,true);Object.assign(host.player,walkedDoor===bridgeLanding?{x:0,z:-7.85,yaw:Math.PI}:thresholdArrival||room.spawn);host.player.pitch=thresholdArrival?.pitch||0;roomName.textContent=(selection.type==='landing'?'Palier · '+(room.title||describeRoom(selection)):selection.venueId==='seuil'?'Laboratoire du Seuil':room.title||describeRoom(selection))+(['apartment','venue'].includes(selection.type)?' · NIVEAU '+current.floor:'');roomBar.hidden=false;directory.hidden=leave.hidden=current.type==='bridge';leave.textContent=host.rearResidence?.(buildingId)?'Retour à la dépose du taxi':'Sortir dans la rue';roomActivity.hidden=selection.type!=='venue';roomObjects.hidden=!room.hotspots.some(p=>['repeatable','object','seuil-opening-clue'].includes(p.kind));roomActivity.textContent=selection.venueId==='cinema'&&host.openCinema?'Programme des films':getShopProducts(selection.venueId).length?'Comptoir':selection.venueId==='place'?'Accueil & refuge':'Activités';document.querySelector('#coords').textContent=roomName.textContent+' · '+(current.floor?'NIVEAU '+current.floor:'RDC');document.body.classList.add('indoors');const firstCafe=selection.venueId==='cafe'&&!visited.has(room.id);visited.add(room.id);panel.close();trackBuilding=trackVenue=null;if(selection.type==='apartment'&&building.playerHomes?.[selection.residentId])host.onCivicHomeEntered?.(selection.residentId);host.save();refreshServiceDisplays();const state=selection.type==='venue'?serviceState(selection.venueId):null,welcomer=state?.deskOpen?host.residents.find(n=>state.staffPresentIds.includes(n.id)&&!state.staffBusyIds.includes(n.id)):null;host.toast(selection.venueId==='cafe'&&campaign.stage===0?'Pour ton enquête, ouvre le bouton « Piste » en haut : lis le plan, puis les messages d’accueil. « Observer » ouvre des repères facultatifs. Tu peux aussi parler à Oscar.':firstCafe?'Café des Aurores · F pour la chaise, le comptoir ou la porte.':roomName.textContent+' · '+(welcomer?welcomer.name+' : « Bonjour, bienvenue. »':state?.label||'F pour interagir. Étages & ascenseur pour monter ou descendre.'));return true;}
 function exit(walkedDoor=false,toBalcony=false,thresholdArrival=null){if(!current)return;
  const fromBuilding=findBuilding(current.buildingId),balcony=toBalcony&&current.type==='apartment'&&host.apartmentBalcony?.(current.residentId);
  if(walkedDoor===true&&hasPublicStreetDoor(fromBuilding,current)){
   if(host.holdEscortExit?.(room.exit)){host.toast('Attends que la personne arrive à la sortie. Tu peux arrêter le trajet pour sortir seule.');return false;}
   host.crossEscortDoor?.({from:sceneKey(),to:'street',door:room.exit,location:null});
  }host.onCityActionCue?.('door-open');stopLift();seating.reset();wcEye=null;nearestAction=null;const b=findBuilding(current.buildingId),leavingCafe=current.venueId==='cafe',door=streetDoorFor(b,current.venueId);host.closeChat();motion.reset();motionRender=[];motionFrame=-1;current=null;room=null;sceneVisit++;host.setGeometry(null,false);const cafeExit=leavingCafe?(thresholdArrival||[.38,.58,.8,1.12].map(d=>({x:door.x-Math.sin(door.yaw)*d,z:door.z+Math.cos(door.yaw)*d})).find(p=>host.isStreetPositionSafe?.(p.x,p.z,.24)!==false)):null;Object.assign(host.player,cafeExit||streetApproach(door,door!==b.door),{yaw:cafeExit?.yaw??door.yaw+Math.PI,pitch:cafeExit?.pitch??.03});roomBar.hidden=true;document.body.classList.remove('indoors');panel.close();host.clearInput();if(balcony)host.returnApartmentBalcony?.(balcony);else if(host.rearResidence?.(b.id))host.returnResidenceGround?.(b.id);host.save();}
 let residentLayoutKey='';
 function foodRoomState(id){
  const residentId=typeof id==='string'&&id.startsWith('home:')?id.slice(5):null;
  if(host.cantinePreparedOnly!==true||!(residentId?catalog.homeBuilding[residentId]:foodPlaces.has(id)))return null;
  const building=findBuilding(residentId?catalog.homeBuilding[residentId]:catalog.venueBuilding[id]);
  if(!building)return null;
  const cached=foodRooms.get(id);
  if(cached?.loc.buildingId===building.id)return cached;
  const loc=residentId?{type:'apartment',residentId,buildingId:building.id}:{type:'venue',venueId:id,buildingId:building.id};loc.floor=floorFor(building,loc);
  const opts=residentId?{apartmentFormat:host.getApartmentFormat?.(residentId),privateBalcony:!!host.apartmentBalcony?.(residentId)}:
   {foodStations:true,cantineLocker:host.cantineLocker===true,managementTerminal:host.hasManagementTerminal?.(id)===true};
  const base=createInteriorRoom(building,loc,host.residents,opts);
  const background=base.privacyCabin?.closed?{...base,colliders:[...base.colliders,base.privacyCabin.closed]}:base;
  const state={loc,base,background,render:[],engine:createInteriorMotion({layoutResidents:layoutInteriorResidents})};
  foodRooms.set(id,state);return state;
 }
 function liveFoodLayout(state){
  if(sameRoom(state.loc))return {...room,colliders:currentColliders()};
  const extra=host.getRoomPropColliders?.(state.loc,state.base)||[];
  return extra.length?{...state.background,colliders:[...state.background.colliders,...extra]}:state.background;
 }
 const domesticTask=n=>n?.plan?.kind==='leisure'&&n.plan.place==='home'&&(['clean','tidy','project'].includes(n.plan.homeTask)||n.plan.homeTask==='personal'&&n.plan.audiobookStep==='listen');
 function confirmedHouseholdPresence(id,key,task){
  const live=host.residents.find(n=>n.id===id),loc=presentedLocations[id];
  if(!domesticTask(live)||live.plan.key!==key||live.plan.homeTask!==task||live.held||live.busy||
     loc?.type!=='apartment'||loc.residentId!==id||street.ownsStreet(id)||street.isInTransit(id)||host.isResidentAirborne?.(id))return false;
  const local=sameRoom(loc),state=foodRooms.get('home:'+id);
  if(!local&&!sameLocation(state?.loc,loc))return false;
  const actor=(local?motionRender:state.render).find(a=>a.id===id);
  if(!actor||actor.plan?.key!==key||actor.walking||actor.held||actor.motionQueued||actor.motionPhase!=='active')return false;
  const layout=local?{...room,colliders:currentColliders()}:liveFoodLayout(state);
  const station=layout.activityStations.find(s=>s.id===actor.activityStationId&&s.kinds.includes(task));
  return !!station&&stationClear(layout,station)&&Math.hypot(actor.x-station.x,actor.z-station.z)<=.28;
 }
 function homeWaterAvailable(id){
  const loc=presentedLocations[id];
  if(loc?.type!=='apartment'||loc.residentId!==id||street.ownsStreet(id)||street.isInTransit(id)||host.isResidentAirborne?.(id))return false;
  const state=foodRoomState('home:'+id);
  if(!state||!sameLocation(state.loc,loc))return false;
  const layout=liveFoodLayout(state);
  return layout.activityStations.some(x=>x.id==='home:kitchen-water'&&stationClear(layout,x));
 }
 function cantineRemise(){
  const state=foodRoomState('cantine');if(!state)return null;
  const layout=liveFoodLayout(state),stations=layout.activityStations.filter(s=>s.kinds.includes('food-deliver'));
  if(!stations.length)return null;
  const open=stations.find(s=>!s.fallbackTask&&stationClear(layout,s))||stations.find(s=>stationClear(layout,s));
  return open?(open.fallbackTask?'side':'main'):'blocked';
 }
 function paidRetailMealSeatWitness(id,key,place){
  if(place!=='epicerie'&&place!=='boulangerie')return false;
  const live=host.residents.find(n=>n.id===id),loc=presentedLocations[id];
  if(!key||live?.plan?.key!==key||live.plan.kind!=='meal'||live.plan.place!==place||live.walking||live.route?.length||
     live.held||loc?.venueId!==place||street.ownsStreet(id)||street.isInTransit(id)||host.isResidentAirborne?.(id))return false;
  const state=foodRooms.get(place),inView=sameRoom(loc);
  if(!inView&&!sameLocation(state?.loc,loc))return false;
  const actor=(inView?motionRender:state?.render)?.find(n=>n.id===id);
  if(!actor||actor.plan?.key!==key||actor.walking||actor.held||actor.motionQueued||actor.motionPhase!=='active'||
     actor.activityPose!=='sit-eat'||!Number.isFinite(actor.seatHeight))return false;
  const layout=inView?{...room,colliders:currentColliders()}:liveFoodLayout(state);
  const seat=layout.activityStations?.find(s=>s.id===actor.activityStationId&&(place==='epicerie'?s.groceryMealSeat===true:s.bakeryMealSeat===true));
  return !!(seat&&Number.isInteger(seat.supportCollider)&&layout.colliders[seat.supportCollider]&&
   stationClear(layout,seat)&&Math.hypot(seat.x-actor.x,seat.z-actor.z)<=.28);
 }
 function groceryCounterWitness(id){
  const state=foodRooms.get('epicerie'),actor=state?.render.find(n=>n.id===id);
  if(!actor||actor.plan?.kind!=='work'||actor.plan.place!=='epicerie'||actor.walking||actor.held||
     actor.motionQueued||actor.motionPhase!=='active'||!sameLocation(state.loc,presentedLocations[id])||
     street.ownsStreet(id)||street.isInTransit(id))return false;
  const station=state.base.activityStations.find(s=>s.id===actor.activityStationId&&s.kinds.includes('work'));
  if(!station||!stationClear(liveFoodLayout(state),station))return false;
  return Math.hypot(actor.x-station.x,actor.z-station.z)<=.28&&Math.hypot(actor.x+3.65,actor.z-3.5)<2.6;
 }
 function foodStationVisit(id,place,task){
  const state=foodRooms.get(place),a=state?.render.find(a=>a.id===id);
  if(!a||!sameLocation(state.loc,presentedLocations[id])||street.ownsStreet(id)||street.isInTransit(id)||
     (task==='water'?!a.plan?.waterDuty:a.plan?.foodDuty!==task)||a.motionPhase!=='active'||a.walking||a.held||a.motionQueued)return null;
  const role=task==='water'&&place==='home:'+id?'home-water':task==='water'&&place==='cafe'&&a.plan?.kind==='work'?'food-water-staff':'food-'+task;
  const s=state.base.activityStations.find(s=>s.id===a.activityStationId&&s.kinds.includes(role));
  if(!s||Math.hypot(a.x-s.x,a.z-s.z)>.28||!stationClear(liveFoodLayout(state),s))return null;
  return {id,place,task,stationId:s.id,x:a.x,z:a.z,...(task==='deliver'?{side:!!s.fallbackTask}:{})};
 }
 function syncPresentation(advance=false){
  const frame=host.getPresentationFrame?.(),freshStreet=frame===undefined||streetFrame!==frame,freshRoom=frame===undefined||motionFrame!==frame;
  if(!freshStreet&&(!current||!freshRoom))return;
  const closedAppointments=freshStreet?new Map():null;
  const escortGoal=host.getEscortGoal?.(sceneKey()),locations=canonicalLocations(closedAppointments),clock=host.getLifeClock?.()||{},conversation=host.getConversationNpcId?.();
  const crossing=host.getEscortPresentation?.();
  const visualLocations=crossing&&Object.hasOwn(locations,crossing.id)?{...locations,[crossing.id]:crossing.location}:locations;
  const options={dt:advance||frame!==undefined?host.getPresentationDelta?.()||0:0,speed:clock.speed,walkPaceScale:host.getResidentWalkPaceScale?.(),paused:clock.paused===true,hidden:document.hidden,heldIds:[...host.residents.filter(n=>n.held).map(n=>n.id),...(conversation?[conversation]:[])]};
  if(freshStreet){
   // Keep the old observed room's body until it has walked all the way to its
   // interior exit. The next frame releases it at the real exterior door.
   const deferExitIds=[...new Set([...(current?motionRender.map(n=>n.id):[]),...Array.from(foodRooms.values()).flatMap(s=>s.render.filter(n=>n.plan?.foodDuty||n.plan?.waterDuty).map(n=>n.id))])];
   const approaching=streetRender.filter(n=>n.streetTransitionPhase==='entering').map(n=>n.id);
   streetRender=street.update({residents:host.residents,locations:visualLocations,...options,deferExitIds,playerSeatId:current?null:seating.state?.seat?.id,playerPosition:current||host.isAirborne?.()?null:host.player,thresholdLuggage:luggage.visible('street').map(b=>b.location.pos),publicRestHoldIds:host.getAmbientSpeakers?.()||[],escortGoal:current?null:escortGoal,escortExitId:crossing?.location===null?crossing.id:null});streetFrame=frame;presentedLocations=visualLocations;
   streetRender=streetRender.map(a=>{
    const target=closedAppointments.get(a.id);
    if(!target||a.plan?.key!==target.key||a.walking||a.held||a.motionQueued||a.streetWaiting||a.physicalAccessBlocked||
       Math.hypot(a.x-target.door.x,a.z-target.door.z)>5)return a;
    return {...a,closedAppointment:{venueId:target.venueId,key:target.key,label:places[target.venueId]?.name||'Lieu du rendez-vous'}};
   });
   doorArrivals=approaching.filter(id=>street.phase(id)==='inside');
  }
  const physicallyIn=(n,loc)=>sameLocation(visualLocations[n.id],loc)&&sameLocation(visualLocations[n.id],presentedLocations[n.id])&&!street.ownsStreet(n.id)&&!street.isInTransit(n.id);
  const socialCounts=new Map();
  if(freshStreet&&host.cantinePreparedOnly===true)for(const n of host.residents){
   const id=visualLocations[n.id]?.venueId;
   if(id&&n.plan?.place===id&&(n.plan?.calendarVenue===id&&!!n.plan.meetingId||backgroundSocialRooms.has(id)&&
      (['social','leisure','meal'].includes(n.plan.kind)||['atelier','fabrique'].includes(id)&&n.plan.kind==='work')))
    socialCounts.set(id,(socialCounts.get(id)||0)+1);
  }
  if(freshStreet&&host.cantinePreparedOnly===true)for(const id of foodPlaces){
   if(current?.venueId===id)continue;
   const cached=foodRooms.get(id);
   if(!(socialCounts.get(id)>=2)&&!(id==='epicerie'&&(host.observeGroceryCounter?.()||host.residents.some(n=>n.plan?.kind==='social'&&n.plan.meetingId==='axel:orion'&&visualLocations[n.id]?.venueId===id)))&&
      !host.residents.some(n=>n.plan?.kind==='social'&&n.plan?.outingId&&n.plan.place===id&&visualLocations[n.id]?.venueId===id)&&
      !(['epicerie','boulangerie'].includes(id)&&host.residents.some(n=>n.plan?.kind==='meal'&&n.plan.place===id&&visualLocations[n.id]?.venueId===id))&&
      !(verifiedWorkRooms.has(id)&&cached?.render.length)&&
      !cached?.render.some(n=>n.plan?.foodDuty||n.plan?.waterDuty||cafeWorkerMovingInside(n,cached.loc))&&
      !host.residents.some(n=>(n.plan?.foodDuty||n.plan?.waterDuty||verifiedWorkRooms.has(id)&&n.plan?.kind==='work'&&n.plan.place===id)&&
       visualLocations[n.id]?.venueId===id))continue;
   const s=foodRoomState(id);if(!s)continue;
   const staff=host.residents.filter(n=>physicallyIn(n,s.loc));
   const extra=host.getRoomPropColliders?.(s.loc,s.base)||[];
   const geometry=extra.length?{...s.background,colliders:[...s.background.colliders,...extra]}:s.background;
   s.render=s.engine.update({room:geometry,residents:staff,allResidents:host.residents,...options,
    mobility:host.getResidentMobility,arrivingIds:[...doorArrivals,...staff.filter(n=>n.plan?.foodDuty||n.plan?.waterDuty).map(n=>n.id)]});
   if(id==='cafe')rememberCafeRinse(s.render);
  }
  if(freshStreet&&host.cantinePreparedOnly===true){
   const homeActivity=new Set();
   for(const n of host.residents)if(domesticTask(n)||n.plan?.waterDuty&&n.plan.place==='home'){
    homeActivity.add(n.id);
    if(visualLocations[n.id]?.residentId!==n.id)continue;
    const state=foodRoomState('home:'+n.id);
    if(!state||sameRoom(state.loc)||!physicallyIn(n,state.loc))continue;
    state.render=state.engine.update({room:liveFoodLayout(state),residents:[n],allResidents:host.residents,
     ...options,mobility:host.getResidentMobility,arrivingIds:[...doorArrivals,n.id]});
   }
   for(const [key,state] of foodRooms)if(state.loc.type==='apartment'&&!sameRoom(state.loc)&&
       !homeActivity.has(state.loc.residentId))foodRooms.delete(key);
  }
  if(current&&freshRoom){
   const residents=host.residents.filter(n=>physicallyIn(n,current));
   // A scene change may initialize a room in this frame, but cannot advance
   // the shared presentation clock for a second time.
   const playerStation=seating.state?.seat?.stationId,fullGeometry=currentColliders();
   // The swept reservation already contains the moving table. Use that fixed
   // rectangle for NPC route plans during the animation, not 120 moving grids.
   const sweptIds=new Set(fullGeometry.filter(c=>c.id?.endsWith('-sweep')).map(c=>c.id.slice(0,-6)));
   const colliders=sweptIds.size?fullGeometry.filter(c=>!sweptIds.has(c.id)):fullGeometry;
   const presentationRoom=playerStation||colliders!==room.colliders?{...room,colliders,activityStations:(room.activityStations||[]).filter(s=>s.id!==playerStation)}:room;
   const shared=foodRoomState(current.type==='apartment'?'home:'+current.residentId:current.venueId),engine=shared?.engine||motion;
   motionRender=engine.update({room:presentationRoom,residents,allResidents:host.residents,...options,mobility:host.getResidentMobility,
    escortGoal:toiletMovement()||escortGoal,arrivingIds:shared?[...doorArrivals,...residents.filter(n=>n.plan?.foodDuty||n.plan?.waterDuty).map(n=>n.id)]:doorArrivals,
    dt:freshStreet?options.dt:0});
   if(shared)shared.render=motionRender;
   if(current.venueId==='cafe')rememberCafeRinse(motionRender);
   motionFrame=frame;
  }
 }
 function visibleResidents(){syncPresentation(true);return current?motionRender:streetRender;}
 function locationSnapshot(){const p=seating.restorePoint||host.player;return {...(current||{type:'street'}),x:p.x,z:p.z,yaw:host.player.yaw,pitch:host.player.pitch};}
 function takeAvenueStairs(hotspot){
  const floor=hotspot?.nextFloor,b=findBuilding(current?.buildingId);
  if(!b?.avenueStairs||!['landing','lobby'].includes(current.type)||!Number.isInteger(floor)||floor<0||floor>b.floorCount||
    Math.abs(floor-current.floor)!==1||host.isAirborne?.()||liftTrip)return false;
  const direction=Math.sign(floor-current.floor);
  if(!enter(b.id,{type:floor?'landing':'lobby',floor}))return false;
  const from=room.hotspots.find(h=>h.id==='avenue-stairs-'+(-direction));
  if(from&&canMove(from.x,from.z))Object.assign(host.player,{x:from.x,z:from.z,yaw:direction*.33,pitch:0});
  host.save();return true;
 }
 let locationResumeNotice=null;
 function restoreLocation(){
  if(resumed)return false;resumed=true;const p=resumeLocation;if(!p||typeof p!=='object'||![p.x,p.z,p.yaw,p.pitch].every(Number.isFinite))return false;
  if(p.type==='street'){
   const radius=host.parkToiletDoor&&parkToiletOccupant(p)&&nearFixture(p,PARK_WC.seat.approach,.75)?.22:.32;
   if(host.groundAccess&&!host.groundAccess(p.x,p.z,radius))return false;
   if(seatingPathClear(seatingContext(),p,p,null,{bodies:false,radius})){Object.assign(host.player,{x:p.x,z:p.z,yaw:p.yaw,pitch:Math.max(-.65,Math.min(.65,p.pitch))});return true;}return false;}
  const moved=p.type==='apartment'&&catalog.homeRelocations?.[p.residentId]===p.buildingId?
   catalog.buildings.find(b=>b.apartmentIds.includes(p.residentId)):null;
  const former=findBuilding(p.buildingId),front=catalog.frontHousingBlock?.[p.buildingId];
  if(!moved&&former?.decorOnly){
   if(!front)return false;
   return enter(front,{type:'lobby'});
  }
  const building=moved||former;if(!building||!['venue','apartment','lobby','landing','elevator','bridge'].includes(p.type))return false;
  const selection=p.type==='bridge'?{type:'bridge',bridgeId:p.bridgeId,floor:p.floor}:{type:p.type,floor:p.floor,venueId:p.venueId,residentId:p.residentId};const restoreSeuil=selection.type==='venue'&&selection.venueId==='seuil'&&building.id===catalog.venueBuilding.seuil;
  const issue=roomAccessIssue(building,selection,restoreSeuil);
  if(issue){
   const storefront=selection.type==='venue'&&building.storefronts?.find(f=>f.venueId===selection.venueId);
   const notice=storefront?'Tu reprends devant son entrée. '+issue:null;
   const guided=routeTo(building.id,true,storefront?.venueId,false,notice);
   if(notice)locationResumeNotice=guided?notice:'L’entrée est encombrée. Tu reprends à un point dégagé. '+issue;
   return false;
  }
  if(!enter(building.id,selection,restoreSeuil?seuilArrivalDoor:p.type==='bridge'?restoreBridge:p.type==='apartment'?restoreApartment:false))return false;
  const c=room?.privacyCabin,radius=(c&&currentCabin()?.inRoom(p)&&nearFixture(p,c.use,.75)||room?.cafeWcSeat&&nearFixture(p,room.cafeWcSeat.approach,.32))?.22:.32;
  if(seatingPathClear(seatingContext(),p,p,null,{bodies:false,radius}))Object.assign(host.player,{x:p.x,z:p.z,yaw:p.yaw,pitch:Math.max(-.65,Math.min(.65,p.pitch))});
  return true;
 }

 // Use synchronized bodies only; a scheduled venue is not an eyewitness.
 function socialWitness(id){
  const view=residentLocator(id,{sync:false,access:false});
  const active=a=>a.id===id&&!a.motionQueued&&!a.held&&!a.walking&&
   (!a.motionPhase||a.motionPhase==='active')&&!['entering','exiting'].includes(a.streetTransitionPhase)&&
   !a.toiletTrip&&!a.inWashroom;
  if(view.kind==='street')return {view,actor:streetRender.find(active),layout:null};
  if(view.kind!=='room'||view.loc?.type!=='venue'||view.loc.venueId==='seuil'||
   RELATIONSHIP_VENUES.some(v=>v.id===view.loc.venueId))return null;
  const state=foodRooms.get(view.loc.venueId),here=sameRoom(view.loc);
  const layout=here?{...room,colliders:currentColliders()}:
   sameLocation(state?.loc,view.loc)?liveFoodLayout(state):null;
  const planKey=host.residents.find(n=>n.id===id)?.plan?.key;
  const actor=(here?motionRender:layout?state.render:[])?.find(a=>active(a)&&a.plan?.key===planKey);
  const cabin=layout?.privacyCabin;
  if(actor&&(residentWcActive(id,view.loc.venueId)||view.loc.venueId==='cafe'&&layout&&host.cafeWcPrivate?.(layout,actor)||
   cabin&&Math.abs(actor.x-cabin.x)<1.55&&Math.abs(actor.z-cabin.z)<1.55))return null;
  return {view,actor,layout};
 }
 function residentLocator(id,{sync=true,access=true}={}){
  const n=host.residents.find(n=>n.id===id);
  if(!n)return {kind:'unknown'};
  if(host.isResidentAirborne?.(id))return {kind:'transit'};
  if(sync)syncPresentation();
  const outside=streetRender.find(actor=>actor.id===id);
  const loc=residentInterior(n,catalog);
  const inside=loc&&sameLocation(loc,presentedLocations[id])&&!street.ownsStreet(id)&&!street.isInTransit(id);
  // Neither a plan nor a queue on an exterior door proves room occupancy.
  if(inside){
   const building=findBuilding(loc.buildingId);
   if(!building)return {kind:'unavailable'};
   const ownHome=loc.type==='apartment'&&loc.residentId===id;
   if(loc.type==='apartment'&&!host.getRelationship(loc.residentId)?.apartmentInvited||
      loc.type==='venue'&&RELATIONSHIP_VENUES.some(v=>v.id===loc.venueId)&&!host.canVisitVenue(loc.venueId))
    return {kind:'private',...(ownHome?{ownHome:true}:{})};
   if(access&&roomAccessIssue(building,loc))return {kind:'unavailable'};
   return {kind:'room',loc,floor:floorFor(building,loc),address:building.address?.label||building.label,
    label:loc.venueId==='jardin'?'Serre des racines':describeRoom(loc),position:streetDoorFor(building,loc.venueId),here:sameRoom(loc)};
  }
  if(outside){
   const {x,z}=outside;
   const garden=streetSpaces.spaces.find(({bounds:b})=>x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ);
   const closedAppointment=outside.closedAppointment?.key===n.plan?.key?outside.closedAppointment:null;
   const waitReason=outside.physicalAccessBlocked?'blocked':outside.streetWaiting||outside.motionQueued?'queue':closedAppointment?'venue-closed':null;
   const routeObstructed=!waitReason&&outside.streetTransitionPhase==='street'&&n.walking&&n.route?.length&&!n.held&&!n.heldInterior&&
    !outside.seatId&&n.trafficWait>=.35&&Math.hypot(n.x-x,n.z-z)<.5;
   return {kind:'street',position:{x,z},walking:!!outside.walking,waiting:!!waitReason,waitReason,here:!current,
    ...(routeObstructed?{routeObstructed:true}:{}),...(closedAppointment?{closedAppointment}:{}),
    ...(outside.seatId&&outside.activityPose==='sit-social'?{benchSeated:true}:{}),
    ...(garden?{publicArea:{id:garden.id,label:garden.title}}:{})};
  }
  return {kind:'transit'};
 }
 function routeToResident(id){
  const n=host.residents.find(n=>n.id===id),view=residentLocator(id);
  if(view.kind==='street')return false;
  if(view.kind!=='room'){host.toast(view.kind==='private'?'Lieu privé. Demande une invitation pour rejoindre '+n?.name+'.':
   view.kind==='unavailable'?'Ce lieu n’est pas accessible en ce moment.':'Position de '+(n?.name||'cet habitant')+' non confirmée pendant son déplacement.');return true;}
  const {loc,floor,here,label,address}=view,building=findBuilding(loc.buildingId);
  if(here){host.toast(n.name+' se trouve dans la même pièce.');return true;}
  if(host.isAirborne?.()){host.toast('Attends la dépose avant de changer de lieu.');return true;}
  routeTo(building.id,true,loc.venueId);
  host.toast(n.name+' se trouve à « '+label+' » · '+address+(floor?' · niveau '+floor+'.':'. Appuie sur F à l’entrée.'));
  return true;
 }
 function jumpToResident(id){
  const n=host.residents.find(n=>n.id===id);
  if(!n)return {ok:false,message:'Habitant introuvable.'};
  const view=residentLocator(id),loc=view.loc;
  if(view.kind==='private')return {ok:false,message:'Lieu privé. Demande une invitation pour rejoindre '+n.name+'.'};
  if(view.kind==='unavailable')return {ok:false,message:'Ce lieu n’est pas accessible en ce moment.'};
  if(view.kind==='transit')return {ok:false,message:n.name+' est en déplacement. Sa position exacte n’est pas confirmée.'};
  if(loc){
   if(loc.type==='apartment'&&host.rearResidence?.(loc.buildingId)&&!host.atApartmentBalcony?.(loc.residentId)&&(current?.buildingId!==loc.buildingId||current?.type!=='landing'||current?.floor!==floorFor(findBuilding(loc.buildingId),loc))){const opened=host.routeToApartmentAir?.(loc.residentId)===true;return {ok:opened,message:opened?'Le trajet aérien est proposé dans le téléphone.':'Il faut l’adresse de ce logement pour réserver le trajet.'};}
   const building=findBuilding(loc.buildingId);
   if(!enter(building.id,loc))return {ok:false,message:'Impossible d’entrer là où se trouve '+n.name+'.'};
   const present=visibleResidents(),inside=present.find(r=>r.id===id);
   if(!inside)return {ok:true,message:'Tu es arrivé à « '+view.label+' ». '+n.name+' n’est pas encore visible dans la pièce.'};
   const near=findResidentArrival(inside,canMove,present);
   if(near){
    Object.assign(host.player,near);host.save();
    return {ok:true,message:'Tu es à côté de '+n.name+' · '+roomName.textContent+'.'};
   }
   return {ok:true,message:'Tu es dans la pièce de '+n.name+'. Il n’y avait pas de place libre juste à côté.'};
  }
  syncPresentation(true);
  const actor=streetRender.find(r=>r.id===id);
  if(!actor)return {ok:false,message:'Le déplacement de '+n.name+' n’est pas encore terminé.'};
  const bodies=streetRender;
  const near=findResidentArrival(actor,(x,z)=>host.groundAccess?.(x,z,.3)!==false&&host.isStreetPositionSafe?.(x,z,.3)!==false,bodies);
  if(!near)return {ok:false,message:'Pas de place libre près de '+n.name+' pour le moment.'};
  if(current)exit();
  panel.close();trackBuilding=null;trackVenue=null;host.closeChat();host.clearInput();
  Object.assign(host.player,near);host.save();return {ok:true,message:'Tu es à côté de '+n.name+(view.publicArea?' · '+view.publicArea.label:', dans la rue.')};
 }
 let cabinScene=null,cabinDoor=null,residentWc=null;
 function currentCabin(){
  const layout=room?.privacyCabin,key=layout?sceneKey():null;
  if(cabinScene!==key){cabinScene=key;cabinDoor=layout?createIndoorSanitaryDoor(layout):null;residentWc=null;}
  return cabinDoor;
 }
 const npcWcPoint=c=>{
  const x=c.doorway.x-c.use.x,z=c.doorway.z-c.use.z,d=Math.hypot(x,z)||1;
  return {x:c.use.x+.115*x/d,z:c.use.z+.115*z/d};
 };
 const nearFixture=(a,b,r)=>!!a&&!!b&&Math.hypot(a.x-b.x,a.z-b.z)<=r;
 function requestResidentWc(n){
  const door=currentCabin(),place=current?.venueId;
  if(!door||residentWc||!place||current.type!=='venue'||n?.plan?.place!==place||n.held||n.busy||n.walking||
    !['leisure','social','errand'].includes(n.plan.kind)||host.getLifeClock?.()?.paused||document.hidden||
    panel.open||liftTrip||host.getEscortGoal?.(sceneKey())||host.getConversationNpcId?.()===n.id||
    door.opaque||door.opening||host.isPublicWcOpen?.(place)===false||
    !motionRender.some(a=>a.id===n.id&&a.motionPhase==='active'&&!a.walking))return false;
  residentWc={id:n.id,place,scene:sceneKey(),stage:'approach',seconds:0,dwell:0,used:false};
  return true;
 }
 function residentWcActive(id,place=current?.venueId){
  return residentWc?.id===id&&residentWc.scene===sceneKey()&&residentWc.place===place&&current?.venueId===place;
 }
 function residentSeatSweep(actor,c){
  return !!(c?.seat&&seatingPathClear({colliders:currentColliders(),width:room.width,depth:room.depth},actor,c.seat,c.seat.colliderId,{bodies:false}));
 }
 function presentResidentWc(n,reducedMotion=false){
  const trip=residentWc,c=room?.privacyCabin;
  return trip?.id===n.id&&trip.seatBlend>0&&currentCabin()?.inRoom(n)?sanitaryResidentPose(n,c.seat,trip.seatBlend,reducedMotion):n;
 }
 function proofResidentWc(id,place=current?.venueId){
  const trip=residentWc,door=currentCabin(),actor=motionRender.find(n=>n.id===id);
  return !!(residentWcActive(id,place)&&trip.stage==='use'&&trip.seatBlend===1&&!trip.used&&trip.dwell>=.55&&door?.privateUse(actor)&&
   !actor.walking&&actor.motionPhase==='active'&&nearFixture(actor,npcWcPoint(room.privacyCabin),.075)&&
   !door.inRoom(host.player)&&!motionRender.some(p=>p.id!==id&&door.inRoom(p)));
 }
 function toiletMovement(){
  const trip=residentWc,c=room?.privacyCabin;
  if(!trip||!c||trip.scene!==sceneKey())return null;
  if(trip.stage==='enter'&&cabinDoor.phase>=.92)trip.crossing=true;
  const atSeat=['seat-lower','use','seat-rise','openExit'].includes(trip.stage)||trip.stage==='enter'&&trip.crossing;
  return {id:trip.id,...(atSeat?npcWcPoint(c):c.outside),pace:1.34};
 }
 function privacyCabinFrame(actors,dt){
  const door=currentCabin();
  if(!door)return null;
  const people=Array.isArray(actors)?[host.player,...actors]:null,c=room.privacyCabin;
  door.publishPresence(people);
  door.step(dt);
  const trip=residentWc;
  if(trip&&dt>0&&current?.venueId===trip.place){
   const a=actors?.find(n=>n.id===trip.id);
   const other=people?.some(n=>n!==a&&door.inRoom(n));
   const span=Math.min(dt,.12);trip.seconds+=span;
   if(!a||(trip.seconds>27||host.isPublicWcOpen?.(trip.place)===false)&&!door.inRoom(a)){if(trip.ownsDoor)door.closeWhenVacant();residentWc=null;}
   else if(trip.stage==='approach'&&nearFixture(a,c.outside,.18)&&!other){
    if(!door.opening&&!door.toggle(a))residentWc=null;
    else{trip.ownsDoor=true;trip.stage='enter';}
   }else if(trip.stage==='enter'&&nearFixture(a,npcWcPoint(c),.075)&&door.privateUse(a)&&!other){
    if(residentSeatSweep(a,c)){trip.seatBlend=0;trip.stage='seat-lower';}
    else trip.stage='openExit';
   }else if(trip.stage==='seat-lower'||trip.stage==='use'){
    if(other||!door.privateUse(a)||!residentSeatSweep(a,c)||host.isPublicWcOpen?.(trip.place)===false)trip.stage='seat-rise';
    else if(!a.walking&&a.motionPhase==='active'){
     if(trip.stage==='seat-lower'){
      trip.seatBlend=Math.min(1,trip.seatBlend+span/.44);
      if(trip.seatBlend===1)trip.stage='use';
     }else{
      trip.dwell+=span;
      if(proofResidentWc(a.id)&&host.confirmResidentWc?.(a.id)===true){trip.used=true;trip.stage='seat-rise';}
     }
    }
   }else if(trip.stage==='seat-rise'){
    trip.seatBlend=Math.max(0,trip.seatBlend-span/.44);
    if(trip.seatBlend===0)trip.stage='openExit';
   }
   // Finish standing before attempting the threshold after an interrupted use.
   if(trip.seconds>27&&a&&door.inRoom(a)&&!['seat-rise','leave'].includes(trip.stage))trip.stage=trip.seatBlend>0?'seat-rise':'openExit';
   if(trip.stage==='openExit'){
    if(!door.opening)door.toggle(a);
    if(door.opening&&door.phase>=.92)trip.stage='leave';
   }
   if(trip.stage==='leave'&&!door.inRoom(a)&&nearFixture(a,c.outside,.17)){door.closeWhenVacant();residentWc=null;}
  }
  return {door,layout:c};
 }
 function parkSeat(){
  return !current&&!host.isAirborne?.()&&host.parkToiletDoor&&
   (seating.seated&&seating.state?.seat?.id===PARK_WC.seat.id||host.parkToiletDoor.inPrivateRoom(host.player))?PARK_WC.seat:null;
 }
 function useCabin(expected,isPark=false){
  const state=survivalContext(),seat=isPark?parkSeat():(room?.privacyCabin?.seat||room?.cafeWcSeat);
  if(expected&&(expected.type!==state.type||expected.buildingId!==state.buildingId||expected.venueId!==state.venueId||expected.residentId!==state.residentId)||!seat||!state.authorized||!(isPark?state.type==='park-wc':state.privateWc))return actSurvival({type:'toilet'},false,expected||state,true);
  const check=seating.status(seat.id);
  if(!check.ok){host.toast(check.message);return;}
  const outcome=actSurvival({type:'toilet'},false,state,true);
  if(!outcome.ok)return;
  const from=wcEyeHeight();
  if(!seating.sit(seat.id).ok)return;
  wcEye={scene:sceneKey(),start:performance.now(),from};
  seatExitBlocked=false;motionFrame=-1;panel.close();
  nearestAction=standAction();actionButton.hidden=false;actionButton.textContent='F · Se lever';
 }
 function cabinAction(){
  const door=currentCabin(),p=host.player;
  if(!door){
   if(!room?.cafeWcSeat)return null;
   const toilet=room.cafeWcSeat.approach,at=room.wc.controls.find(q=>nearFixture(q,p,.60));
   if(host.cafeWcPrivate?.(room,p))return {sanitary:true,label:'Utiliser · Toilettes du Café',interactionAnchor:{...toilet,y:.78},
    run:()=>{if(host.cafeWcPrivate?.(room,p))useCabin();}};
   if(at)return {sanitary:true,label:'Ouvrir ou fermer · Toilettes du Café',interactionAnchor:at.anchor,
    run:()=>{if(room?.cafeWcSeat&&nearFixture(at,p,.60))host.toggleCafeDoor?.();}};
   return null;
  }
  const layout=room.privacyCabin;
  if(door.privateUse(p))return {label:'Utiliser · Toilettes '+layout.name,interactionAnchor:room.hotspots.find(h=>h.id===layout.hotspotId)?.interactionAnchor||{...layout.use,y:.78},
   run:()=>{if(door===currentCabin()&&door.privateUse(p))useCabin();}};
  if(!door.canToggle(p))return null;
  return {label:door.opening?'Fermer · Porte des toilettes':'Ouvrir · Toilettes '+layout.name,
   interactionAnchor:layout.handle,
   run:()=>{if(door===currentCabin()&&door.toggle(p))host.onCityActionCue?.('object-door');}};
 }
 function currentColliders(){
  const fixed=room?.colliders||[],moving=host.getRoomPropColliders?.(current,room)||[],door=currentCabin()?.collider;
  return door?[...fixed,...moving,door]:moving.length?[...fixed,...moving]:fixed;
 }
 function canMove(x,z){if(seating.seated)return false;if(liftTrip)return false;if(!room)return null;const halfW=(room.width||16)/2-.35,halfD=(room.depth||20)/2-.35;if(Math.abs(x)>halfW||Math.abs(z)>halfD)return false;return !currentColliders().some(c=>Math.abs(x-c.x)<c.w/2+.22&&Math.abs(z-c.z)<c.d/2+.22);}
 function authoredPoint(point,target=room){
  const anchor=target?.narrativeAnchors?.[point.id];
  return anchor&&(point.venue===target.venueId||point.venueId===target.venueId)?{...point,interiorAnchor:{...point.interiorAnchor,...anchor}}:point;
 }
 function narrativeView(){const view=getNarrativeView(narrative,{campaign});return {...view,inspectables:view.inspectables.map(p=>authoredPoint(p))};}
 function narrativePoint(id){return narrativeView().inspectables.find(p=>p.id===id);}
 function buildRoomGeometry(target,selection){
  const authored=target.authoredScene==='cafe-aurores';
  const overlays=api=>{
   target.drawOverlay?.(api);target.drawLead?.(api);host.drawRoomSigns?.(api,target);
   if(selection?.type==='lobby'&&target.buildingId===catalog.venueBuilding.seuil){
    for(const copy of Object.values(CAMPAIGN_PUBLIC_COPIES).filter(p=>p.hall)){
     api.box(copy.x,.58,copy.z,.11,1.16,.11,[.14,.23,.26],.55);
     api.box(copy.x,1.38,copy.z,.66,.42,.10,[.16,.26,.3],.65);
     api.box(copy.x,1.38,copy.z+.052,.55,.32,.014,[.24,.67,.58],.85);
    }
   }

   if(selection?.type==='venue')for(const point of NARRATIVE_POINTS.filter(p=>!p.streetHotspotId&&p.venueId===selection.venueId)){
    const a=authoredPoint(point,target).interiorAnchor;
    api.box(a.x,.6,a.z,.12,1.2,.12,[.16,.23,.25]);api.box(a.x,.08,a.z,.5,.12,.4,[.12,.19,.21]);
    api.box(a.x,1.4,a.z,.75,.6,.12,[.13,.25,.28]);api.box(a.x,1.4,a.z+.07,.62,.45,.04,[.6,.9,.76],.7);
   }
  };
  const mesh=host.buildGeometry(api=>{
   if(target.type==='bridge'){target.draw(api);host.drawBridgeView?.(api,target.bridge);}
   else if(authored)target.draw(api);
   else{target.draw(host.styleRoomPrimitives?.(api,target)||api);host.drawRoomDecor?.(api,target);}
   overlays(api);
  });
  if(authored){
   const street=host.buildGeometry(api=>host.drawCafeThreshold?.(api));
   for(const v of street)mesh.push(v);
   mesh.cafeOverlay=host.buildGeometry(api=>{overlays(api);target.drawFrontage?.(api);});
   for(const v of street)mesh.cafeOverlay.push(v);
  }
  return mesh;
 }

 function observe(point){const available=narrativePoint(point.id),a=point.interiorAnchor;
  if(!available||available.streetHotspotId||!atVenue(point.venueId)||!survivalContext().authorized||Math.hypot(host.player.x-a.x,host.player.z-a.z)>3.5){host.toast('Rejoignez le pupitre vert dans le lieu indiqué.');return false;}
  narrative=advanceNarrative(narrative,{type:'inspect',pointId:point.id},{campaign});host.onObservationCue?.(({nw_chime:'tram',nw_sign:'sign',nw_shade:'water'})[point.id]||'terminal');host.save();openNotebook(point.id);return true;
 }
 function openDossier(){
  const dossier=buildPlayerDossier({campaign:getCampaignView(campaign),narrative:narrativeView(),effects:worldEffects(),
   experiences:getExperienceView(experiences),people:host.residents,...host.getDossierEvidence?.()});
  const b=show('Mon dossier','CARNET PRIVÉ · TON PARCOURS');b.classList.add('player-dossier');
  const hero=el('section',null,'player-dossier-overview');const info=el('dl');
  for(const [label,value] of [['Où suis-je ?',dossier.story.location+' · '+dossier.story.year],['Pourquoi suis-je ici ?',dossier.story.cause],['Puis-je revenir ?',dossier.story.returnStatus]])
   info.append(el('dt',label),el('dd',value));
  hero.append(info);
  const arrivalStyle=host.getArrivalStyleSummary?.();
  if(arrivalStyle)hero.append(el('p','Personnage au départ : '+arrivalStyle,'muted'));
  if(dossier.story.next){
   hero.append(el('p','Prochaine étape : '+dossier.story.next.label));
   if(dossier.story.next.venue&&catalog.venueBuilding[dossier.story.next.venue])
    hero.append(button('Me guider vers cette piste',()=>routeToService(dossier.story.next.venue)));
   hero.append(button('Ouvrir les missions',openMissions));
  }
  if(dossier.story.ending)hero.append(el('h3',dossier.story.ending.title),el('p',dossier.story.ending.text));
  b.append(hero);
  const section=(title,rows,none,render)=>{
   const block=el('section',null,'player-dossier-section');block.append(el('h3',title));
   if(!rows.length)block.append(el('p',none,'muted'));else for(const row of rows)render(block,row);
   b.append(block);
  };
  const note=(e,r)=>{e.append(el('h4',r.title||r.label),el('p',r.text));if(r.source)e.append(el('small',r.source,'muted'));};
  const progression=host.playerPracticeReport?.()||[];
  if(progression.length)section('Mes compétences',progression,'Aucune pratique vérifiée.',(parent,r)=>{
   const skill=el('details',null,'player-dossier-contact');skill.append(el('summary',r.label+' · '+r.g+' XP acquis · '+r.rank));
   skill.append(el('p',r.task),el('p','Capital initial : '+r.h+' XP · Gain de partie : '+r.g+' XP.'),el('p',r.next,'muted'));
   if(r.evidence.length)for(const proof of r.evidence)skill.append(el('p','Jour '+(Math.floor(proof.minute/1440)+1)+' · +'+(proof.cents/100)+' XP · cycle '+proof.cycle+' · '+proof.barème));
   else skill.append(el('p','Aucun résultat de pratique validé pour l’instant.','muted'));
   parent.append(skill);
  });
  section('Indices établis et observations',dossier.facts,'Aucun indice établi pour l’instant. Une rumeur seule ne suffit pas.',note);
  section('Choix réellement faits',dossier.decisions,'Tes décisions apparaîtront ici quand tu les auras prises.',note);
  section('Ce qui a changé dans Aurora',dossier.changes,'Aucun changement matériel lié à ton enquête n’est encore documenté.',(e,r)=>{
   e.append(el('p',r.text));if(r.venue&&catalog.venueBuilding[r.venue])e.append(button('Voir sur place · '+(places[r.venue]?.name||r.venue),()=>routeToService(r.venue)));
  });
  section('Témoignages et hypothèses',dossier.hypotheses,'Aucun repère du quartier noté.',(e,r)=>{note(e,{...r,title:r.title+(r.certainty?' · '+r.certainty:'')});if(r.conclusion)e.append(el('p',r.conclusion));});
  section('Actions vécues et échanges d’objets',[...dossier.lived,...dossier.actions],'Rien de confirmé dans les traces disponibles.',(e,r)=>{
   const day=r.day??(Number.isFinite(r.minute)?Math.floor(r.minute/1440)+1:null);
   note(e,{...r,title:(day?'Jour '+day+' · ':'')+r.label+(r.person?' · '+r.person:'')});
  });
  const noHistory=dossier.people.filter(p=>!p.hasHistory);
  section('Mes contacts · '+dossier.encounterCount+' rencontre'+(dossier.encounterCount>1?'s':''),dossier.contacts,noHistory.length?'Aucun message conservé pour ces rencontres.':'Aucune rencontre enregistrée pour l’instant.',(e,c)=>{
   const detail=el('details',null,'player-dossier-contact');const count=c.lines.length+c.texts.length;detail.append(el('summary',c.name+' · '+count+' message'+(count>1?'s':'')));
   detail.addEventListener('toggle',()=>{
    if(!detail.open||detail.children.length!==1)return;
    if(c.lines.length){detail.append(el('h4','Conversations'));for(const line of c.lines)detail.append(el('p',line.speaker+' : '+line.text));}
    if(c.texts.length){detail.append(el('h4','Textos et avis'));for(const line of c.texts)detail.append(el('p',line.speaker+' : '+line.text));}
   });
   e.append(detail);
  });
  if(noHistory.length)b.append(el('p','Rencontrés sans message conservé : '+noHistory.map(p=>p.name).join(', '),'muted'));
  b.append(el('p','Ce dossier ne montre que ta partie et les traces encore conservées dans ce navigateur. Il ne révèle pas les pensées privées des habitants.','muted'));
 }
 function guideToStreetObservation(id){
  if(host.isAirborne?.())return false;
  const spot=streetSpaces.hotspots.find(p=>p.id===id&&p.kind==='observation');
  const park=streetSpaces.spaces.find(p=>p.id===spot?.spaceId);
  if(!spot||!park)return false;
  panel.close();
  if(!current){trackBuilding=trackVenue=null;host.player.yaw=Math.atan2(park.avenue.x-host.player.x,host.player.z-park.avenue.z);}
  host.toast((current?'Sors d’abord, puis va vers le ':'À pied vers le ')+park.title+' · côté ouest de l’avenue, entre par l’allée du jardin.');
  return true;
 }
 function openNotebook(focusId){const view=narrativeView(),b=show(view.title,'CARNET PRIVÉ · REPÈRES & TÉMOIGNAGES','notebook');
  b.append(button('Ouvrir mon dossier d’enquête',openDossier));
  b.append(el('p','Observez les pupitres verts sur place. Un témoignage ou une lecture ne sont pas une preuve : comparez-les, puis recoupez-les avec les traces de votre enquête.'));
  if(!view.journal.length)b.append(el('p',campaign.stage===0?'Vous ne savez encore ni où vous êtes, ni quelle année il est. Aucun habitant ne connaît votre histoire sans que vous la lui racontiez.':'Vous n’avez pas encore noté de repère du quotidien. Les indices déjà établis restent dans votre carnet de mission.','survival-note'));
  const entries=[...view.journal].sort((a,b)=>Number(b.id===focusId)-Number(a.id===focusId));
  for(const entry of entries){b.append(el('h3',entry.label+' · '+entry.certainty),el('p',entry.text),el('small',entry.source,'muted'));if(entry.conclusion)b.append(el('p',entry.conclusion,'survival-note'));}
  b.append(el('h3','À observer sur place'));
  for(const point of view.inspectables){
   if(point.streetHotspotId){b.append(button((point.inspected?'✓ ':'')+point.label,()=>guideToStreetObservation(point.streetHotspotId),'Jardin des pluies lentes · à ciel ouvert'));continue;}
   const local=atVenue(point.venueId),a=point.interiorAnchor,d=local?Math.hypot(host.player.x-a.x,host.player.z-a.z):Infinity;
   b.append(button((point.inspected?'✓ ':'')+point.label,()=>{if(local&&d<=3.5){observe(point);return;}if(local){panel.close();host.player.yaw=Math.atan2(a.x-host.player.x,-(a.z-host.player.z));host.toast('Approchez du pupitre vert près de l’entrée, puis F.');}else{routeTo(catalog.venueBuilding[point.venueId],true);host.toast('Entrez dans '+places[point.venueId]?.name+' puis rejoignez le pupitre vert.');}},(places[point.venueId]?.name||point.venueId)+(local?' · '+Math.ceil(d)+' m':' · rejoindre le bâtiment')));
  }
  for(const action of view.actions)b.append(button(action.label,()=>{narrative=advanceNarrative(narrative,{type:'choose',choiceId:action.id},{campaign});host.save();openNotebook();}));
  if(view.route){b.append(el('p',view.route.text,'survival-note'),button(view.route.label,()=>routeTo(catalog.venueBuilding[view.route.venueId],true)));}
  if(view.consequences.recording)b.append(el('p','Ce choix décrit votre préférence sur les voix. Le jeu ne capture aucun son de microphone. Les derniers messages écrits se gèrent séparément dans chaque fiche.','muted'));
  b.append(el('p','Carnet sauvegardé dans ce navigateur, sans synchronisation. Les hypothèses ne remplacent pas les indices établis de la mission.','muted'));
 }
 function campaignEvent(event){const before=JSON.stringify(campaign),beforeEffects=JSON.stringify(worldEffects());campaign=advanceCampaign(campaign,event);if(JSON.stringify(campaign)!==before){const effects=worldEffects();if(effects.keepsake)survival.syncKeepsake(effects.keepsake.choiceId);if(beforeEffects!==JSON.stringify(effects)){geometries.clear();if(current)refreshObjectGeometry();}host.save();const view=getCampaignView(campaign);host.onCampaignUpdate?.(view);if(view.notice)host.toast(view.notice.length>150?'Une découverte rejoint votre journal de mission.':view.notice);}return getCampaignView(campaign);}
 function publicEntryCopies(points){
  return points.filter(p=>Object.hasOwn(CAMPAIGN_PUBLIC_COPIES,p.id)).map(p=>{
   const copy=CAMPAIGN_PUBLIC_COPIES[p.id];
   return {...p,venue:copy.venue,label:copy.label,...(copy.hall?{hall:true}:{}),interiorAnchor:{x:copy.x,y:1,z:copy.z}};
  });
 }
 function locations(){
  const points=getCampaignView(campaign).inspectables||[];
  return [...points,...publicEntryCopies(points)].map(point=>authoredPoint(point));
 }
 function atVenue(venue){return current?.type==='venue'&&current.venueId===venue;}
 function atCampaignPoint(point){
  return point.hall?CAMPAIGN_PUBLIC_COPIES[point.id]?.hall===true&&current?.type==='lobby'&&current.buildingId===catalog.venueBuilding[point.venue]:atVenue(point.venue);
 }
 function inspectAt(point){const context=survivalContext(),pos=point.interiorAnchor||point.position||{x:0,z:-5};if(!context.authorized||!atCampaignPoint(point)||Math.hypot(host.player.x-(pos.x??0),host.player.z-(pos.z??-5))>3.5){host.toast('Approchez de la borne lumineuse dans la bonne pièce.');return;}campaignEvent({type:'inspect',pointId:point.id});if(point.id==='maintenance_scan'&&campaign.inspected?.includes(point.id)){const result=recordExperience(experiences,{type:'inspect',pointId:point.id,venueId:'atelier',campaignStage:campaign.stage,inspectedPointIds:campaign.inspected,day:experienceDay(),witnessIds:actualWitnesses()});experiences=result.state;host.save();}openMissions();}
 // Only confirmed destinations are advertised, and the documents at the
 // Refuge are the same first clue, not a shortcut to a later revelation.
 function firstOpenLead(){
  return ['cafe','place'].find(id=>catalog.venueBuilding[id]&&serviceState(id)?.venueOpen===true)||null;
 }
 function localFirstLead(){return ['cafe','place'].some(id=>atVenue(id)&&serviceState(id)?.venueOpen===true);}
 function arrivalCityHint({hasBag=false}={}){
  const bag=hasBag?'Un papier dépasse de ton bagage. ':'Tu peux ouvrir ton inventaire à gauche. ';
  const lead=firstOpenLead();
  if(lead==='cafe')
   return bag+'Le café est ouvert. Lis le plan et les messages près de l’entrée. Missions (J) indique le chemin.';
  if(lead==='place')
   return bag+'Les premiers documents t’attendent à l’entrée de la Maison des possibles. Ouvre Missions (J) pour trouver le chemin.';
  return bag+'Tu peux explorer le quartier. Ouvre Missions (J) pour vérifier quelles pistes sont accessibles.';
 }
 function missionHudLabel(view,lead){
  const next=view.objectives.find(o=>!o.done);
  if(view.completed)return 'Épilogue · Mon carnet ↗';
  if(!next)return 'Enquête · Faire ton choix ↗';
  if(view.mission?.index===1){
   const map=next.pointId==='arrival_map';
   if(localFirstLead())return map?'Piste · Lis le plan près de l’entrée ↗':'Piste · Lis les messages d’accueil ↗';
   if(lead==='cafe')return 'Piste · Va au Café des Aurores ↗';
   if(lead==='place')return 'Piste · Va à la Maison des possibles ↗';
   return 'Piste · Vérifie les lieux accessibles ↗';
  }
  return 'Piste · '+next.label+' ↗';
 }
 function guideMissionExit(){
  if(!current)return false;
  const e=room?.exit;
  if(e)host.player.yaw=Math.atan2(e.x-host.player.x,host.player.z-e.z);
  panel.close();
  host.toast('Sors d’abord par la porte de cette pièce. Ouvre ensuite Missions (J) pour continuer à pied.');
  return true;
 }
 function openMissions(){const view=getCampaignView(campaign),b=show(view.mission?.title||view.title||'Le seuil de continuité','MISSIONS DE CINDY','mission');const missionVersion=interactionVersion;const missionCurrent=()=>panel.open&&interactionVersion===missionVersion;b.append(el('p',view.mission?.summary||view.mission?.description||view.description||'Découvrez pourquoi vous avez traversé le temps et cherchez un chemin de retour.'));if(view.result)b.append(el('p',typeof view.result==='string'?view.result:view.result.body||view.result.text||view.result.description||'Votre choix a ouvert une nouvelle vie.','mission-result'));if(view.mission)b.append(el('p',`Mission ${view.mission.index} / ${view.mission.total} · ${view.progress.sideCompleted} détour(s) accompli(s)`,'muted'));if(view.notice)b.append(el('p',view.notice,'mission-notice'));if(view.result){b.append(el('h3',view.result.title));for(const line of view.result.epilogue||[])b.append(el('p',line));b.append(button(view.result.freeplayLabel||'Continuer à explorer',()=>panel.close()));}b.append(button('Voir mon dossier d’enquête',openDossier));const goals=el('ul',null,'mission-objectives');for(const objective of view.objectives||[]){const li=el('li',(objective.done?'✓ ':'○ ')+(objective.label||objective.text||objective.description||objective.id));goals.append(li);}b.append(goals);if(view.mission?.index===1&&atVenue('cafe'))b.append(el('p','Les actions « Examiner » ci-dessous servent à l’enquête. Les actions « Observer » dans la salle sont facultatives.','muted'));const pending=(view.objectives||[]).filter(o=>!o.done&&o.pointId&&catalog.venueBuilding[o.venue]);
 const lead=pending[0];
 if(lead){
  const labelFor=id=>findBuilding(catalog.venueBuilding[id])?.venueNames?.[id]||places[id]?.name||id;
  const stateFor=id=>serviceState(id);
  const primary=stateFor(lead.venue);
  const copy=Object.hasOwn(CAMPAIGN_PUBLIC_COPIES,lead.pointId)?CAMPAIGN_PUBLIC_COPIES[lead.pointId]:null;
  const hall=copy?.hall?catalog.venueBuilding[copy.venue]:null;
  const diagnostic=!!hall&&['origin_viewer','return_check'].includes(lead.pointId);
  const alternate=copy&&!copy.hall&&catalog.venueBuilding[copy.venue]?copy.venue:null;
  const closed=primary?.venueOpen===false;
  // An open public copy already in this room is the next clue. Do not
  // send the player back outside solely because the original venue is open.
  const hereCopy=!!alternate&&!closed&&atVenue(alternate)&&stateFor(alternate)?.venueOpen===true;
  const coolingCopy=lead.pointId==='thermal_balance',reserveCopy=lead.pointId==='garden_cells';
  const addRoute=(venue,label,details,{anchor=null,confirmedOnly=false,pointId=null}={})=>b.append(button(label,()=>{
   if(!missionCurrent())return;
   const access=stateFor(venue)?.venueOpen;
   if(access===false||confirmedOnly&&access!==true){openMissions();return;}
   if(atVenue(venue)){
    const point=pointId?locations().find(row=>row.id===pointId&&atCampaignPoint(row)):null;
    const target=point?.interiorAnchor||point?.position||anchor;
    if(target){const dx=target.x-host.player.x,dz=host.player.z-target.z;if(Math.hypot(dx,dz)>.03)host.player.yaw=Math.atan2(dx,dz);}
    panel.close();host.toast('La piste est dans cette pièce. Approche-toi de la borne et appuie sur F.');return;
   }
   const building=findBuilding(catalog.venueBuilding[venue]),selection={type:'venue',venueId:venue};
   if(current?.type==='landing'&&building?.id===current.buildingId&&current.floor===floorFor(building,selection)){
    const issue=roomAccessIssue(building,selection);
    if(issue){host.toast(issue);return;}
    const door=room?.hotspots.find(p=>p.kind==='room'&&p.selection?.type==='venue'&&p.selection.venueId===venue&&p.floor===current.floor);
    if(door){
     const dx=door.x-host.player.x,dz=host.player.z-door.z;
     if(Math.hypot(dx,dz)>.03)host.player.yaw=Math.atan2(dx,dz);
     panel.close();host.toast('Tu es au bon étage. Avance vers la porte de « '+labelFor(venue)+' », puis appuie sur F.');return;
    }
   }
   if(guideMissionExit())return;
   if(routeToVenue(venue,true))panel.close();
  },details));
  if(closed){
   const at=primary.nextOpeningMinute,now=host.getLifeClock?.().minute;
   const h=Number.isFinite(at)?String(Math.floor(at%1440/60)).padStart(2,'0')+' h '+String(at%60).padStart(2,'0'):'';
   const day=Number.isFinite(at)&&Number.isFinite(now)?Math.floor(at/1440)-Math.floor(now/1440):0;
   const timing=primary.scheduledOpen?'Permanence prévue, présence à confirmer.':
    h?'Prochaine ouverture prévue : '+(day===1?'demain à ':day>1?'jour '+(Math.floor(at/1440)+1)+' à ':'')+h+'.':'Aucune heure de réouverture confirmée.';
   b.append(el('p',labelFor(lead.venue)+' · Fermé. '+timing,'mission-notice'));
   if(diagnostic)b.append(el('p','Les deux bornes du hall affichent les relevés indépendants en lecture seule. La Chambre reste fermée.','muted'));
   if(alternate&&stateFor(alternate)?.venueOpen!==false)b.append(el('p',coolingCopy?'Le Jardin a déposé le même bilan au refuge. Les collecteurs extérieurs ne remplacent pas ce document.':reserveCopy?'L’inventaire signé du Jardin se lit au refuge. Aucune cellule n’est déplacée.':alternate==='place'?'Les mêmes documents sont consultables à l’entrée du refuge.':'L’Observatoire a publié son relevé. Une copie officielle est consultable aux Archives.','muted'));
  }else if(hereCopy)addRoute(alternate,'Rejoindre la prochaine piste',labelFor(alternate)+' · copie dans cette pièce',{anchor:copy,confirmedOnly:true,pointId:lead.pointId});
  else addRoute(lead.venue,'Rejoindre la prochaine piste',labelFor(lead.venue)+' · '+lead.label,{pointId:lead.pointId});
  if(hall)b.append(button('Rejoindre le hall public',()=>{
   if(!missionCurrent())return;
   if(current?.type==='lobby'&&current.buildingId===hall){
    host.player.yaw=Math.atan2(copy.x-host.player.x,host.player.z-copy.z);panel.close();
    host.toast('La borne de consultation est dans le hall. Approche-toi puis appuie sur F.');return;
   }
   if(guideMissionExit())return;
   if(!routeTo(hall,false,undefined,true))return;
   host.toast((walkingTurn?'Contourne par le trottoir, puis rouvre Missions (J) après le coin. ':'')+'Entre par la porte du hall public, pas par l’accès à la Chambre. La borne de consultation est près de l’entrée.');
  },diagnostic?'Hall du 114 · '+lead.label+' · lecture seule':'Consultation au hall · aucune ouverture de la Chambre'));
  if(alternate&&!hereCopy&&stateFor(alternate)?.venueOpen!==false)addRoute(alternate,coolingCopy?'Voir le bilan au refuge':reserveCopy?'Lire l’inventaire au refuge':alternate==='place'?'Voir les copies au refuge':'Voir la copie aux Archives',labelFor(alternate)+' · document public',{anchor:copy,pointId:lead.pointId});
  const offered=new Set([lead.venue,...(alternate?[alternate]:[])]);
  for(const objective of pending.slice(1)){
   const id=objective.venue;if(offered.has(id)||stateFor(id)?.venueOpen===false)continue;
   offered.add(id);
   addRoute(id,'Rejoindre une autre piste ouverte',labelFor(id)+' · '+objective.label,{pointId:objective.pointId});
  }
  // A closed door is part of the world's rhythm, not a countdown.
  // Suggest real optional discoveries rather than opening venues or granting clues.
  const mainAvailable=!!hall||pending.some(o=>stateFor(o.venue)?.venueOpen===true)||
   !!alternate&&stateFor(alternate)?.venueOpen===true;
  if(!mainAvailable){
   b.append(el('h3','À ton rythme'),el('p','Tu n’as rien raté. Tu peux explorer le quartier et reprendre cette piste plus tard, quand le lieu rouvrira.','muted'));
   const seen=new Set();
   for(const side of view.sideMissions||[]){
    if(side.completed||side.inspected||seen.size>=2)continue;
    const point=view.inspectables.find(p=>p.id===side.pointId);
    if(!point||seen.has(point.venue)||!catalog.venueBuilding[point.venue]||stateFor(point.venue)?.venueOpen!==true)continue;
    seen.add(point.venue);addRoute(point.venue,'Découvrir · '+side.title,labelFor(point.venue)+' · détour facultatif',{anchor:point.interiorAnchor,confirmedOnly:true,pointId:point.id});
   }
   const outdoors=narrativePoint('nw_water');
   if(outdoors&&!outdoors.inspected)b.append(button('Découvrir les collecteurs du jardin',()=>{if(missionCurrent())guideToStreetObservation(outdoors.streetHotspotId);},'Jardin des pluies lentes · dehors, sans horaire'));
   b.append(button('Explorer à pied',()=>{if(missionCurrent())panel.close();},'Les rues et les parcs restent accessibles.'));
  }
 }
 for(const action of view.actions||[]){
  const id=action.id||action.choiceId;
  if(id)b.append(button(action.label||action.title||id,()=>{
   if(!missionCurrent())return;
   if(!action.requiresConfirmation){campaignEvent({type:'choose',choiceId:id});openMissions();return;}
   const confirm=show('Confirmer ce dénouement ?','VOTRE CHOIX'),confirmVersion=interactionVersion;
   const confirmationCurrent=()=>panel.open&&interactionVersion===confirmVersion;
   confirm.append(el('p',action.consequence||action.description));
   if(id==='return_home'&&view.progress.sideCompleted<view.progress.sideTotal)confirm.append(el('p','Les détours encore ouverts ne pourront plus être terminés après ce choix. Tu peux prendre plus de temps et les faire avant de partir.','muted'));
   confirm.append(button('Confirmer · '+action.label,()=>{
     if(!confirmationCurrent())return;
     campaignEvent({type:'choose',choiceId:id});openMissions();
    }),button('Continuer à réfléchir',()=>{if(confirmationCurrent())openMissions();}));
  },action.description));
 }
 if(current){const points=locations().filter(atCampaignPoint);for(const point of points){const pos=point.interiorAnchor||point.position||{x:0,z:-5},d=Math.hypot(host.player.x-(pos.x??0),host.player.z-(pos.z??-5));b.append(button('Examiner · '+point.label,()=>{if(!missionCurrent())return;if(d>3.5){panel.close();host.player.yaw=Math.atan2((pos.x||0)-host.player.x,-((pos.z||-5)-host.player.z));host.toast('Avance vers « '+point.label+' », puis rouvre Missions (J) ou appuie sur F quand « Examiner » s’affiche.');}else inspectAt(point);},d>3.5?'Approchez de la borne dans cette pièce':'À portée'));}}
 const effects=worldEffects();if(effects.notices.length){b.append(el('h3','Ce que vos choix ont changé'));for(const notice of effects.notices){b.append(el('p',notice.text,'survival-note'));if(notice.venue&&catalog.venueBuilding[notice.venue])b.append(button('Voir sur place · '+(places[notice.venue]?.name||notice.venue),()=>routeToService(notice.venue)));}}const shared=getExperienceView(experiences);if(shared.objective)b.append(el('p',shared.objective.label,'survival-note'));if(shared.memories.length){b.append(el('h3','Actions vécues'));for(const memory of shared.memories.slice(-6))b.append(el('p','Jour '+memory.day+' · '+memory.text));}if(view.journal?.length){b.append(el('h3','Ce que vous avez établi'));for(const item of view.journal){b.append(el('p',typeof item==='string'?item:(item.title?item.title+' · ':'')+(item.text||item.description||'')));}}b.append(el('p',`${visited.size} pièce${visited.size>1?'s':''} visitée${visited.size>1?'s':''} · progression sauvegardée dans ce navigateur.`,'muted'));}
 function interact(){if(liftTrip||panel.open)return;if(seating.seated){standUp();return;}if(nearestAction?.streetDoor&&(current||selectStreetEntrance(exteriorEntries,host.player)?.door!==nearestAction.streetDoor)){nearestAction=null;actionButton.hidden=true;return;}if(nearestAction?.sceneKey!==undefined&&(nearestAction.sceneKey!==sceneKey()||!isSceneActionAvailable(nearestAction,{player:host.player,colliders:currentColliders(),maxDistance:3.1}))){nearestAction=null;actionButton.hidden=true;host.toast('Approchez et regardez l’objet pour l’utiliser.');return;}if(nearestAction)nearestAction.run();}
 function tick(time,enabled){survival.tick(time,{enabled:enabled&&!liftTrip&&!panel.open,hidden:document.hidden,clock:host.getLifeClock?.()||{}});if(current?.type==='apartment'&&roomAccessIssue(findBuilding(current.buildingId),current)){returnToFloor();host.toast('L’invitation n’est plus active. Vous êtes revenu au palier.');}if(current?.type==='venue'&&RELATIONSHIP_VENUES.some(v=>v.id===current.venueId)&&!host.canVisitVenue(current.venueId)){returnToFloor();host.toast('L’accès privé a été retiré.');}if(liftTrip){const trip=liftTrip,ratio=liftTravelRatio(trip),level=Math.round(trip.from+(trip.floor-trip.from)*ratio);liftStatus.textContent='ASCENSEUR · '+(level?'NIVEAU '+level:'REZ-DE-CHAUSSÉE')+' → '+(trip.floor?'NIVEAU '+trip.floor:'RDC');if(ratio>=1){stopLift();enter(trip.buildingId,{type:trip.floor?'landing':'lobby',floor:trip.floor});if(trip.destination&&trip.destination.type!=='landing')enter(trip.buildingId,trip.destination);if(trip.doorResidentId)faceResidentDoor(trip.doorResidentId);else if(!trip.destination)host.toast('Les portes s’ouvrent '+(trip.floor?'au niveau '+trip.floor:'au rez-de-chaussée')+'.');}else enabled=false;}if(current)document.querySelector('#coords').textContent=roomName.textContent;else if(trackBuilding){const b=findBuilding(trackBuilding);document.querySelector('#coords').textContent=(trackVenue?trackVenue.name+' · NIVEAU '+trackVenue.floor:b.label)+' · '+Math.round(Math.hypot(streetDoorFor(b,trackVenue?.id).x-host.player.x,streetDoorFor(b,trackVenue?.id).z-host.player.z))+' M';}dropButton.hidden=!enabled||!heldObject.canDrop||panel.open||!!liftTrip||!!seating.seated;if(time-lastUI<.12)return;lastUI=time;const view=getCampaignView(campaign),lead=view.mission?.index===1?firstOpenLead():null;refreshMissionStreetGuide(enabled,time,view,lead);if(current){const key=JSON.stringify([repeatableStates(),current.venueId==='bar'?host.getBarArtworkId?.():null]);if(key!==visualCycleKey){visualCycleKey=key;refreshObjectGeometry();}}updateSurvivalHUD();refreshServiceDisplays();nearestAction=null;if(enabled){if(seating.seated){nearestAction=standAction();}else if(!current){const nearby=selectStreetEntrance(exteriorEntries,host.player,{frontages:host.streetFrontages===true});const bin=STREET_BINS.find(bin=>Math.hypot(bin.approach.x-host.player.x,bin.approach.z-host.player.z)<2.05&&binAvailable(bin));const collectible=recoveryPoints().map(p=>({...p,d:Math.hypot(p.x-host.player.x,p.z-host.player.z)})).filter(p=>p.d<=2.8).sort((a,b)=>a.d-b.d)[0];const groundBags=luggage.visible('street').filter(b=>b.location.mode==='ground'&&luggage.access(b.id)).map(b=>({x:b.location.pos.x,z:b.location.pos.z,bag:b}));const groundBag=groundBags.length?selectSceneAction(groundBags,{player:host.player,colliders:host.streetRoutingObstacles?.()||[],maxDistance:2.25}):null;const park=streetSpaces.hotspots.filter(p=>p.kind!=='seat').map(p=>({...p,d:Math.hypot(p.x-host.player.x,p.z-host.player.z)})).filter(p=>p.d<=2.8).sort((a,b)=>a.d-b.d)[0],seat=nearbySeatAction(),wc=!host.isAirborne?.()&&host.parkToiletDoor;if(wc?.inPrivateRoom(host.player))nearestAction={sanitary:true,label:'Utiliser · Toilettes du jardin',run:()=>{if(parkSeat())useCabin(undefined,true);}};else if(wc?.canToggle(host.player)&&!wc.moving)nearestAction={sanitary:true,label:wc.opening?'Fermer · Porte des toilettes':'Ouvrir · Toilettes du jardin',run:()=>{if(!current&&!host.isAirborne?.()&&wc.toggle(host.player))host.onCityActionCue?.('door-open');}};else if(nearby?.shop){const venueId=nearby.shop.venueId,state=serviceState(venueId);nearestAction={label:(state?.venueOpen===false?'Fermé · ':'Ouvrir · ')+nearby.shop.label,streetDoor:nearby.door,run:()=>venueId==='cafe'?enterCafeByDoor(nearby.b.id,{x:0,z:6.42,yaw:0}):enter(nearby.b.id,{type:'venue',venueId},true)};}else if(bin)nearestAction={label:'Ouvrir · '+bin.label,run:()=>openStreetBin(bin)};else if(groundBag)nearestAction={label:'Ouvrir · '+LUGGAGE_MODELS[groundBag.bag.model].label,run:()=>{if(luggage.access(groundBag.bag.id))openLuggage(groundBag.bag.id);}};else if(seat&&(!park||seat.d<park.d))nearestAction={label:seat.label,run:()=>useSceneSeat(seat.seat.id)};else if(park)nearestAction=park.kind==='management-terminal'?{label:park.label,run:()=>host.openManagementTerminal?.(park.venueId)}:{label:'Examiner · '+park.label,run:()=>openStreetObject(park.id)};else if(collectible)nearestAction={label:'Ramasser · '+collectible.label,run:()=>collectStreet(collectible)};else if(nearby?.d<3.3&&host.streetFrontages&&!nearby.shop)nearestAction={label:'Hall · '+nearby.b.address.label,run:()=>enter(nearby.b.id,{type:'lobby'})};else if(nearby?.d<3.3&&!host.streetFrontages)nearestAction={label:'Entrée · '+(nearby.b.venueIds.map(id=>places[id]?.name||nearby.b.venueNames[id]).filter(Boolean).join(' / ')||nearby.b.label),run:()=>openEntrance(nearby.b.id,trackVenue?.id)};const extra=host.getStreetAction?.();if(!nearestAction?.streetDoor&&!nearestAction?.sanitary&&extra&&Number.isFinite(extra.distance)&&extra.distance<=2.8&&typeof extra.run==='function'&&(!nearestAction||extra.distance<Math.min(seat?.d??Infinity,park?.d??Infinity,collectible?.d??Infinity,nearby?.d??Infinity)))nearestAction=extra;}else{const choices=[{x:room.exit?.x||0,z:room.exit?.z||8,label:current.type==='lobby'||room.streetEntry?'Sortir dans la rue':current.type==='landing'?'Prendre l’ascenseur':'Revenir au palier',run:current.type==='lobby'||room.streetEntry?()=>leaveRoom(true):current.type==='landing'?enterLift:returnToFloor}];if(current.type==='bridge')choices.length=0;if(current.type==='venue'&&current.venueId==='gare'&&host.openAirDesk)choices.push({x:0,z:4.4,kind:'transport',label:'Comptoir · Terminus aérien',run:host.openAirDesk});for(const p of room.hotspots||[])choices.push({...p,label:p.selection?.type==='apartment'?(findBuilding(current.buildingId)?.playerHomes?.[p.selection.residentId]?'Ouvrir · ':'Cogner ou sonner · ')+'Porte '+(p.selection.doorNumber||'')+' · '+p.label:p.label,run:()=>{if(p.kind==='cafe-door'){host.toggleCafeDoor?.();}else if(p.kind==='seuil-opening-clue'){openSeuilClue(p);}else if(p.kind==='private-balcony'&&current.type==='apartment'){exit(false,true);}else if(p.kind==='bridge-entry'&&current.type==='landing'){enter(current.buildingId,{type:'bridge',floor:current.floor,bridgeId:p.bridgeId});}else if(p.kind==='bridge-exit'&&current.type==='bridge'&&(p.to===current.buildingId||p.to===room.bridge.otherBuildingId)){enter(p.to,{type:'landing',floor:current.floor},bridgeLanding);}else if(p.kind==='civic-office'){host.openCivicOffice?.(p.office);}else if(p.kind==='television'){host.openAuroraTv?.();}else if(p.kind==='checkout'){if(current.venueId==='vetements')openLuggage();else host.openRetail?.(current.venueId);}else if(p.kind==='storage'){openPlayerStorage(p.storageId);}else if(p.kind==='cinema'){host.openCinema?.();}else if(p.kind==='image-terminal'){openLibraryTerminal();}else if(p.kind==='management-terminal'&&current.type==='venue'){host.openManagementTerminal?.(current.venueId);}else if(p.kind==='bar-artwork'){
 if(current?.venueId==='bar'&&survivalContext().authorized&&Math.hypot(host.player.x-p.x,host.player.z-p.z)<=2.4)
  host.renderBarArtwork?.(show('Illustration exposée','LE VIRAGE'));
}else if(p.kind==='consequence'){const details=show(p.label,'CHOIX DE L’ENQUÊTE');details.append(el('p',p.description),el('p','Ce détail reflète votre choix local, sans modifier les paroles ni les souvenirs privés des habitants.','muted'));}else if(p.kind==='repeatable'){openRepeatable(p.activityId);}else if(p.kind==='object'){openObject(p.objectId);}else if(p.id==='refuge-meal'){serveEchoMeal();}else if(p.kind==='echo-wholesale'){
  if(!echoFixtureInReach('echo-gare-depot','gare')){host.toast('Approche de l’ordinateur de retrait.');return;}
  const b=show('Écho · Commandes du grossiste','CENTRE D’APPROVISIONNEMENT'),version=interactionVersion;
  const still=()=>panel.open&&version===interactionVersion&&echoFixtureInReach('echo-gare-depot','gare');
  const response=el('p','','survival-note');response.setAttribute('role','status');
  const read=()=>{if(still())response.textContent=host.echoWholesaleRead?.()||'Écho : « Je ne peux pas confirmer l’état du dépôt. »';};
  b.append(response,button('Actualiser le suivi',read),button('Proposer un lot à la Cantine',()=>{
   if(!still())return;
   response.textContent=host.echoWholesalePropose?.()||'La proposition n’a pas été envoyée.';
  },'Écho prépare la demande. La responsable décide en service; aucun achat ici.'));
  read();host.onCityActionCue?.('echo-signature');
 }else if(p.kind==='meal'){if(getSurvivalServices(survivalContext()).shop)openShop();else openNeeds('Choisissez un repas dans votre sac.');}else if(p.kind==='toilet'){actSurvival({type:'toilet'},false,survivalContext(),true);}else if(p.kind==='water'){if(p.networkTap&&(host.networkTap||host.cafeTap))openNeeds(p.label+' · branché au réseau.');else actSurvival({type:'refill'},false,survivalContext(),true);}else if(p.kind==='wash'){actSurvival({type:'wash'},false,survivalContext(),true);}else if(p.kind==='rest'){openNeeds('Choisissez une pause ou du sommeil dans les services du lieu.');}else if(p.kind==='leisure'){if(current.type==='venue')openLocalActivity();else openNeeds('Un moment pour consulter vos réserves et vous reposer.');}else if(p.kind==='exit'){if(current.type==='lobby'||room.streetEntry)leaveRoom(true);else returnToFloor();}else if(p.kind==='room'&&p.selection){if(p.selection.type==='apartment')openHomeDoor(p.selection.residentId);else enter(current.buildingId,p.selection);}else if(p.kind==='floor')returnToFloor();else if(p.kind==='avenue-stairs')takeAvenueStairs(p);else if(p.kind==='elevator'){if(current.type==='elevator')openDirectory();else enterLift();}else if(p.id==='consigne-return')openDeposit();else if(p.kind==='activity')openLocalActivity();else if(p.kind==='directory')openDirectory();else if(current.type==='venue'){if(getSurvivalServices(survivalContext()).shop||['place','laverie','atelier','fabrique','consigne','pawnshop'].includes(current.venueId))openLocalActivity();else if(locations().some(point=>point.venue===current.venueId))openMissions();else openActivity();}else{const b=show(p.label,'DÉTAIL DU LIEU');b.append(el('p',p.description||'Des objets du quotidien portent les traces d’une vie. Pour connaître cette personne, vous pouvez lui poser vos questions.'));}}});for(const p of locations().filter(atCampaignPoint)){const a=p.interiorAnchor||p.position||{x:0,z:-5};choices.unshift({x:a.x??0,z:a.z??-5,...(a.interactionAnchor?{interactionAnchor:a.interactionAnchor}:{}),label:'Examiner · '+p.label,run:()=>inspectAt(p)});}for(const p of narrativeView().inspectables.filter(p=>!p.streetHotspotId&&atVenue(p.venueId))){const a=p.interiorAnchor;choices.push({x:a.x,z:a.z,label:'Observer · '+p.label,run:()=>observe(p)});}for(const p of host.getNeighbourObjects?.(room,current)||[])choices.push({...p,label:'Examiner · '+p.label,kind:'neighbour-detail'});const seat=nearbySeatAction();if(seat)choices.push({x:seat.seat.approach.x,z:seat.seat.approach.z,kind:'seat',interactionAnchor:{x:seat.seat.x,y:seat.seat.seatHeight+.17,z:seat.seat.z},label:seat.label,run:()=>useSceneSeat(seat.seat.id)});for(const bag of luggage.visible(sceneKey()))if(bag.location.mode==='ground'){const {x,z}=bag.location.pos;choices.push({x,z,kind:'luggage',interactionAnchor:{x,y:.25,z},label:'Ouvrir · '+LUGGAGE_MODELS[bag.model].label,run:()=>{if(luggage.access(bag.id))openLuggage(bag.id);}});}for(const c of choices){c.maxDistance=['object','repeatable'].includes(c.kind)?2.8:c.kind==='seat'?1.35:c.kind==='luggage'?2.25:(c.id==='refuge-meal'||c.kind==='echo-wholesale')?1.85:3.1;c.sceneKey=sceneKey();}nearestAction=cabinAction()||selectSceneAction(room.privacyCabin?choices.filter(c=>c.id!==room.privacyCabin.hotspotId):room.cafeWcSeat?choices.filter(c=>c.id!=='cafe-toilet'&&c.kind!=='cafe-door'):choices,{player:host.player,colliders:currentColliders(),maxDistance:3.1});}}if(enabled&&!panel.open&&!liftTrip&&!seating.seated){const props=floorObjectActions(),target=props.length?selectSceneAction(props,{player:host.player,colliders:objectWalls(),maxDistance:1.85}):null;if(target&&!nearestAction?.streetDoor&&!nearestAction?.sanitary)nearestAction=target;}actionButton.hidden=!nearestAction;actionButton.textContent=nearestAction?'F · '+nearestAction.label:'';if(trackBuilding){const b=findBuilding(trackBuilding);document.querySelector('#coords').textContent=(trackVenue?trackVenue.name+' · NIVEAU '+trackVenue.floor:b.label)+' · '+Math.round(Math.hypot(streetDoorFor(b,trackVenue?.id).x-host.player.x,streetDoorFor(b,trackVenue?.id).z-host.player.z))+' M';}if(current)document.querySelector('#coords').textContent=roomName.textContent;const label=missionHudLabel(view,lead);if(missionButton.textContent!==label)missionButton.textContent=label;
 let roomLabel='Missions';
 if(view.mission?.index===1&&['cafe','place'].includes(current?.venueId)){
  if(localFirstLead())roomLabel=view.destination?.pointId==='arrival_map'?'Piste : lire le plan':'Piste : lire les messages';
  else if(lead)roomLabel=lead==='cafe'?'Piste : aller au Café':'Piste : aller à la Maison des possibles';
 }
 if(view.mission?.index===2){
  const archive=catalog.venueBuilding.archives,entry=findBuilding(archive);
  if(current?.type==='landing'&&entry?.id===current.buildingId&&
     current.floor===floorFor(entry,{type:'venue',venueId:'archives'}))roomLabel='Piste : entrer aux Archives';
  else if(atVenue('archives'))roomLabel=view.objectives.some(o=>o.pointId==='civic_clock'&&!o.done)?
   'Piste : lire le calendrier civil':'Piste : lire le relevé du ciel';
 }
 if(roomMission.textContent!==roomLabel)roomMission.textContent=roomLabel;}
 function talk(id){const line=getCampaignDialogue(id,campaign);campaignEvent({type:'talk',npcId:id});return typeof line==='string'?line:line?.text||line?.reply||null;}
 return {readOpeningClue(id){
   const clue=room?.hotspots.find(p=>p.kind==='seuil-opening-clue'&&p.id===id);
   return !!clue&&openSeuilClue(clue);
  },catalog,foodStationVisit,groceryCounterWitness,cafeCoffeeScene,paidRetailMealSeatWitness,homeWaterAvailable,privacyCabinFrame,presentResidentWc,requestResidentWc,residentWcActive,proofResidentWc,
  crossCafeThreshold(direction,arrival){
   if(direction==='exit')return current?.venueId==='cafe'&&room?.streetEntry&&leaveRoom(true,arrival)!==false;
   return !current&&!!catalog.venueBuilding.cafe&&enterCafeByDoor(catalog.venueBuilding.cafe,arrival);
  },
 exchangeContainer(id,npcId,way){return luggage.exchangeContainer(id,npcId,way,{authorized:host.getConversationNpcId?.()===npcId});},
 getResidentContainers:npcId=>luggage.list().filter(b=>b.owner==='pnj:'+npcId),
 settleCreditBalance:survival.settleCreditBalance,assessSeatHelp:id=>seating.assess(id),actOnSeatHelp,reopenSeatAction,resetAirResident:id=>street.resetResident(id),payAirFare:price=>survival.payFictionalOrder(price,()=>true),refundAirFare:price=>survival.receiveCivicWage(price,()=>true),receiveCivicWage:survival.receiveCivicWage,vacantHomeFloor,reassignHomeFloor,orderBarFerment,buyRetailItem:survival.buyRetailItem,consumeRoofKit:survival.consumeRoofKit,get heldObject(){return heldObject.current;},get droppedObjects(){return heldObject.visible(sceneKey());},dropHeld,openLuggage,get luggage(){return luggage.list();},get visibleLuggage(){return luggage.visible(sceneKey());},checkLuggageLoad:luggage.checkLoad,loadLuggage:luggage.load,unloadLuggage:luggage.unload,get bagItems(){return getInventoryItems(survival.snapshot());},moveBagItem:survival.moveBagItem,settleTailorPayment:(price,settle)=>survival.payFictionalOrder(price,settle),refreshRenovation(){if(['fabrique','vetements'].includes(current?.venueId))refreshObjectGeometry();},jumpToResident,restoreLocation,get locationResumeNotice(){return locationResumeNotice;},enterAtSeuilForOpening,equipArrivalBag,claimArrivalCredits,carryArrivalTrace,arrivalCityHint,buyFromGrowth,get focus(){return current&&nearestAction&&!panel.open&&!liftTrip?{label:nearestAction.label,anchor:nearestAction.interactionAnchor||{x:nearestAction.x,y:1.1,z:nearestAction.z}}:null;},get seated(){return seating.seated;},get eyeHeight(){return wcEyeHeight();},get seatState(){return seating.state;},get seats(){return JSON.parse(JSON.stringify(availableSeats()));},standUp,openSeat,openStreetObject,openBalconyDoor:openHomeDoor,get current(){return current;},get room(){return room;},get lampRepairRecorded(){return room?.venueId==='atelier'&&lampRepairRecorded;},get indoors(){return !!current;},get moveMultiplier(){return survival.view.moveMultiplier*Math.max(.76,1-luggage.burden()*.014);},get survivalView(){return survival.view;},recoveryPoints,get campaignView(){return getCampaignView(campaign);},get worldConsequences(){return worldEffects();},workApproach:venueId=>venueWorkApproach(findBuilding(catalog.venueBuilding[venueId]),venueId,host.isStreetPositionSafe),escortScene:sceneKey,sceneVisitRevision:()=>sceneVisit,escortStorefronts,escortVenueRoute,escortDestinationOpen(target){return publicEscortDoor(findBuilding(target?.buildingId),{type:'venue',venueId:target?.venueId});},escortCheckpointAllowed:()=>!current||!liftTrip&&current.type==='venue'&&!RELATIONSHIP_VENUES.some(v=>v.id===current.venueId)&&!roomAccessIssue(findBuilding(current.buildingId),current),escortAuthorized:()=>!current||!liftTrip&&!roomAccessIssue(findBuilding(current.buildingId),current),visibleResidents,residentLocations,confirmedWorkPresence,confirmedHouseholdPresence,confirmedCantineCounter,canMove,tick,interact,enter,exit,routeToHome(id){if(!host.getRelationship(id)?.apartmentInvited){host.toast('Une invitation est nécessaire.');return;}const bid=catalog.homeBuilding[id],building=findBuilding(bid);if(!building)return;routeTo(bid,true);host.toast('Appartement au niveau '+building.roomFloors.apartments[id]+'. Entrez puis prenez l’ascenseur.');},openBuildings,jumpToPlace,mapPlaces,openDirectory,openEntrance,visitBuildingRoom,visitRentalApartment,routeToVenue,openMissions,openNotebook,observe,openInventory,openNeeds,openShop,openObject,openRepeatable,experienceView:id=>getExperienceView(experiences,id),narrativePayload:id=>narrative.choices.guide===id?{version:1,inspected:['nw_pause','nw_shade'],comparisons:[],corroborated:[],choices:{...narrative.choices},lastEvent:{accepted:false,changed:false,notice:''}}:undefined,experiencePayload:id=>({version:1,npcs:experiences.npcs[id]?{[id]:experiences.npcs[id]}:{}}),giftOffer,claimGift,giveFromBag,ownedGiftStatus,receiveOwnedGift,ownedPurchaseStatus,purchaseOwnedItem,barterOwnedItems,talk,campaignEvent,snapshot:()=>{const locations=canonicalLocations(),pending=street.pendingEntrySnapshot(locations),departures=street.pendingDepartureSnapshot(locations);return {version:1,location:locationSnapshot(),...(arrivalTrace?{arrivalTrace:true}:{}),...(cafeChairPose?{cafeChairPose}:{}),campaign,...(pending.length?{pendingStreetArrivals:pending}:{}),...(departures.length?{pendingStreetDepartures:departures}:{}),...(Object.keys(durableWorld).length>1?{durableWorld}:{}),visited:[...visited],daily,survival:survival.snapshot(),luggage:luggage.snapshot(),playerObjects:heldObject.snapshot(),activities:activities.snapshot(),experiences,narrative};},routeToResident,residentLocator,socialWitness,sceneColliders:currentColliders,knockAtResidence};
}
