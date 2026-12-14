import {BAKERY_FLOUR,createBakeryOven} from '/bakery-oven.js';
import {CAFE_SILL,cafeStreetLink,cafeViewOfStreet,carveCafeStreetVolume,carveStreetInteriorVolume,clipCafeMesh,createCafeThresholdFade} from '/cafe-street-link.js';
import {createCafeAuroresRoom} from '/cafe-aurores-room.mjs';
import {drawIntroDecorFacade,drawIntroDecorStreetBay} from '/intro-decor.js';
import {createCafeAuroresRenderer,inCafeBathroom} from '/cafe-aurores-renderer.js';
import {createCafeEntranceState,stepCafeEntrance,drawCafeEntranceLeaf} from '/cafe-aurores-details.js';
import {GARMENT_TINTS,GARMENT_FINISHES,HAIR_TINTS,dyeGarmentMesh,finishGarmentMesh,tintWorkshopHair} from '/garment-workshop.js';
import {PUBLIC_KEYRING,createFoundProperty,createFoundPickupSequence,drawGroundKeyring} from '/found-property.js';
import {storefrontClosureLines,drawStorefrontClosure} from '/storefront-closures.js';
import {createPlayerFinance} from '/player-finance.js';
import {residentCostume,residentCostumeRender} from '/resident-costumes.js';
import {createCityWater,createResidentWaterRounds,nearestResidentWaterPoints,canWaterAfterHomeMeal} from '/city-water.js';
import {ECHO_TOPICS,echoTopic,echoReply,echoPerform} from '/echo-interface.js';
import {echoAdministration} from '/echo-administration.js';
import {AUDIOBOOKS,createResidentAudiobooks} from '/resident-audiobooks.js';
import {mountEchoMerkaba,selectEchoProjection,drawEchoProjection} from '/echo-merkaba.js';
import {GARDEN_ROOF_ID,ROOF_BERRY_SEED,ROOF_BERRY_FRUIT,roofGardenLayout,gardenWalkable,roofBedInReach,createRoofGarden} from '/roof-garden.js';
import {premiumRoomPrimitives,drawPremiumCityRoom,drawPremiumFacadeCrown,drawPremiumGardenThreshold,drawPremiumStreetBay,drawPremiumRoofTerrace,drawAuroraResidentialBalconies} from '/city-premium.js';
import {ARRIVAL_MARK,ARRIVAL_RECORDER,ARRIVAL_TRACE,ARRIVAL_TRACE_LANDED,arrivalBeatsBetween,ARRIVAL_SPAWN,arrivalFocus,arrivalConsoleGuide,arrivalNextStep,moveInArrival,drawArrivalRoom,arrivalFxFrame,drawArrivalFx,createArrivalOpening,isSeuilWakePosition,needsArrivalOpening,validPlayerArrivalStyle,buildArrivalStylePicker,arrivalStyleSummary} from '/arrival-opening.js';
import {createGodTeam,summarizeGodActivity,verifiedGodMissionFor} from '/god-team.js';
import {createEchoLiaison,createEchoWaterWatch} from '/echo-liaison.js';
import {echoTaxiBoard} from '/echo-taxi.js';
import {createEchoCafeWatch,cafeOrderBlocker} from '/echo-cafe.js';
import {createCafeDishes,commitSeatedCafeCoffee,cafeDishWait} from '/cafe-dishes.js';
import {isPrivateObservation,observeWorldScene,socialEvidenceStillPresent,publicObjectQuestion,libraryPhotoQuestion,unsupportedLibraryPhotoReferral,LIBRARY_EVENT_PHOTO_REPLY} from '/world-observation.js';
import {triageGodMachine,lampEmitterInMesh,observeWorkshopLamp,createWorkshopLampPixels} from '/god-machine-triage.js';
import {routineEvidence,formatRoutineEvidence} from '/monde-routine-proof.js';
import {createGodMovementMonitor,createCityHealthWatch} from '/god-movement.js';
import {createResidentBeliefs,residentObjectWish} from '/resident-beliefs.js';
import {createGodLighting,createGalleryLampEvidence,drawGalleryLamps,galleryLightPowers,gallerySurfaceLight,GALLERY_LIGHT_OFF,GALLERY_LIGHT_GLSL,GALLERY_LAMPS,GOD_LIGHTING_LEVELS,supportsGodLighting,galleryAmbientDispute,galleryAmbientIntent,galleryLampIntent,offerGalleryLamp,confirmGalleryLamp} from '/god-lighting.js';
import {createGodWorkshop,godCaseReference,queueAvenueArtTrial,queueExternalScreenVerification,exportGodCapabilityTask,inspectGodCandidateReport,inspectGodArtifactContents,createProjectionPromises,createGodInterventionAgent,decodeDialogueResponse,dialogueFailureCode} from '/god-workshop.js';
import {GOD_REFERENCES,GOD_CASE_INDEX,searchGodCases,searchGodTopics} from '/god-references.js';
import {createWalkRituals,WALK_SPOTS} from '/walk-rituals.js';
import {createNeighbourhoodDispatch,urgentPatrolCall,unverifiedPatrolClaim} from '/neighbourhood-dispatch.js';
import {speechBubbleAnchor,nearbySpeechAnchor} from '/speech-bubble.js';
import {createResidentEscort,createDeferredBarOutings,readEscortRequest,neighbourhoodHelpIntent,escortDecision,escortIdea,escortAvailability,validEscortCheckpoint,resolveGuideDoor,publicDirectionEscort,acceptsPublicDirectionEscort} from '/resident-escort.js';
import {LUGGAGE_MODELS,isContainerGiftText} from '/player-luggage.js';
import {createFictionalCreditTransfers} from '/fictional-credit-transfers.js';
import {createAssistanceCases,isChairMoveRequest,isSeatingRequest,isSeatingFollowUp,SEAT_DIAGNOSES} from '/assistance-cases.js';
import {createReleaseCheckpoint,downloadLocalCheckpoint,readRecoverySave,readReleaseSave,redactResidentCopy} from '/release-checkpoint.js';
import {AURORA_CAPABILITIES,resolveVenueCapability,parseVenueCapabilityQuestion,parseVenueStewardQuestion,summarizeVenueSteward,privateStewardIntervention} from '/venue-capabilities.js';
import {attachDictation} from '/city-dictation.js';
import {createWorldSession} from '/world-session.js';
import {createCivicOffices,CIVIC_DESKS,CINDY_JOB} from '/civic-offices.js';
import {createCityMediaMail,createMediaMailStorage,attachLocalMediaThread,cityMediaArchiveClip} from '/city-media-mail.js';
import {bakeFacadeSigns,avenueArtTrial,avenuePrismDecal,avenuePrismPreviewPose,facadeTextureAllocator,interiorSignDecals,designUrbanBays,drawUrbanBay,contactShadow,poolUnderDoor,cityDaylightAt,roomLightProfile,createFootstepCadence} from '/urban-art.js';
import {createGameReleaseWatcher,gameReleaseStatusLabel} from '/game-release.js';
import {createResidentMoves} from '/resident-moves.js';
import {parseYouTubeVideo} from '/aurora-tv.js';
import {ARRIVAL_NOTE,STARTER_CREDITS,SURVIVAL_PRODUCTS,RECOVERY_ITEMS,OWNED_GIFT_ITEMS,SURVIVAL_LIMITS} from '/survival.js';
import {createPlayerShopOrders,findShopProduct,PLAYER_SHOP_PRODUCTS,DISPLAY_LAMP_TONES,drawDisplayLamps,drawMarketGardenShelf} from '/player-shop-orders.js';
import {createCityTexts,createResidentTexts,cityTextNumber} from '/city-texts.js';
import {drawDroppedPlayerObject,drawPlayerHeldObject} from '/player-held-object.js';
import {createPlayerServiceAnimation,drawPlayerServiceProps} from '/player-service-animation.js';
import {createPlayerHousing,HOUSING_TIERS,PLAYER_HOME_UNITS,playerStorageFor} from '/player-housing.js';
import {CINEMA_PROGRAM,createCinemaProgram,isProjectionist,findCinemaOperator,cinemaTechnicalReferral,resolveCinemaHelp,createRegisseurWorks,createNativeProjectorAudit} from '/cinema-program.js';
import {CINEMA_SURFACE,cinemaAudienceProjection,CINEMA_TRIAL_FIXTURE,EXTERNAL_PLAYER_RETRY_CONTRACT,externalPlayerRetryTrial,externalPlayerRetryAllowed,CINEMA_CHECK_PALETTES,createCinemaPatternCheck,createCinemaComplaintChecks,createCinemaSurfaceCases,createCinemaCaptures,createCinemaArchive,createCinemaContinuity,captureCompositedCinemaScreen,cinemaDossierTarget,cinemaComplaint,cinemaQuadVisible,cinemaSightClear,cinemaScreenTransform,externalCinemaPanelSize,externalCinemaGeometry,externalCinemaPlacement,externalScreenDiagnosis} from '/cinema-surface.js';
import {isResonanceIllustrationRequest,selectPublicExhibition,exhibitReservationLine,RESONANCE_LIBRARY_STYLE,publicLibraryCatalogue,publicLibraryProjectReply,createCityPlayerRequests,createResidentDirections,readResidentMoveRequest,PUBLIC_MEETING_VENUES,MEDIA_TYPES,MEDIA_STYLES,genresFor,creativePortfolio,creativeQuestion,creativeSpokenOffer} from '/city-player-requests.js';
import {makeCityAudio,cityVoiceLine,cityMediaFrame,observeExhibitCanvas,exportPublicIllustration} from '/city-media-player.js';
import {actualPublicDirection,actualPublicReferral,actualResidentWhereabouts,actualResidentRecognition,residentReputation,referralFollowUp,residentPickupReply} from '/resident-referrals.js';
import {createCityPhone,PLAYER_PHONE_NUMBER,personalDeviceQuestion,deniesPersonalDevice,RESIDENT_PHONE_LINE,contactHelpIntent,willingToRelay,residentPhoneTemperament} from '/city-phone.js';
import {createVenueBudgets} from '/venue-budgets.js';
import {createTailorOrders,TAILOR_MAKERS} from '/tailor-orders.js';
import {createResidentArt} from '/resident-art.js';
import {quickConversationReply,acceptsQuickRequest,doorVisitMemoryReply} from '/resident-availability.js';
import {placeRoomFixtures,chairMoveIssue} from '/room-layout.js';
import {createEconomyView,ECONOMY_CATEGORIES} from '/economy-observer.js';
import {createCityVacations} from '/city-vacations.js';
import {createResidentCareers} from '/resident-careers.js';
import {createResidentInitiatives} from '/resident-initiative.js';
const $=s=>document.querySelector(s);
const canvas=$('#world');
const gl=canvas.getContext('webgl',{antialias:true,alpha:false,powerPreference:'high-performance'});
const soft=!gl?canvas.getContext('2d'):null;
const cafeAurores=createCafeAuroresRenderer({gl,onError:reason=>{console.error('Café des Aurores:',reason);toast('Le décor détaillé du café n’a pas chargé. La partie reste ouverte ; recharge la page pour réessayer.');}});
let cafeStreetEntrance=null,cafeStreetDoor=createCafeEntranceState(),cafeOverlayGeometry=[],cafeOverlayBuffer=null;

import {createStreetSpaces,resonanceInspectionFrame,drawResonanceInspection,auroraPublicGround,auroraRainLevel,auroraMorningMist,createParkToiletDoor,drawParkToiletDoor,drawParkToiletShell,parkToiletOccupant,drawIndoorSanitaryCabin,createParkResidentWc} from '/street-spaces.js';
import {createPublicTablets} from '/public-tablets.js';
import {createTabletInterface} from '/tablet-interface.js';
import {getEncounterOptions} from '/encounter-options.js';
import {auroraTextureBytes,auroraTextureGain,AURORA_TEXTURE_SIZE,AURORA_TEXTURE_GLSL} from '/aurora-textures.js';
import {surfaceMaterialModulation,arrivalCeramicPool,streetWetGlow,SURFACE_MATERIAL_GLSL} from '/surface-materials.js';
import {characters} from '/characters.js';
import {prepareSaveExport,parseSaveImport,canResumeReleaseSave,SAVE_TRANSFER_LIMITS,SAVE_TRANSFER_PRIVACY_WARNING} from '/save-transfer.js';
import {wardrobePilotBodies,wardrobePilotOptions,loadWardrobePilot,poseWardrobePilot,wardrobeFitProfiles,wardrobePilotFittingOptions,wardrobePilotMeasurement,wardrobePilotCanTintHair} from '/wardrobe-pilot.js';
import {residentMesh,residentActivityPose,renderBudget,visiblePortraitDescription} from '/visuals.js';
import {publicResidentLeisure,parkInterestScene,streetContactMotive,streetContactTraits} from '/public-resident-leisure.js';
import {resolveVisibleResidentActivity,cantineCookingActor,visibleResidentThought} from '/visible-resident-activity.js';
import {createExactMeshCache,samplePoseTime} from '/resident-pose-cache.js';
import {createAdaptiveQuality,getRasterBudget,getResidentDetail} from '/performance-budget.js';
import {createDynamicBuffer} from '/dynamic-buffer.js';
import {createRenderDiagnostics} from '/render-diagnostics.js';
import {createCameraFraming,createSceneClock,createResidentOrientations,presentWalkingResident} from '/presentation.js';
import {createExploration,inventoryShortcut} from '/exploration.js';
import {scheduledFriendMeetingWitness,createNeighbourLife,socialScene,streetPauseSpace} from '/neighbour-life.js';
import {civilianDrive} from '/neighbour-topics.js';
import {streetDoorFor,residentInterior,createInteriorRoom,layoutInteriorResidents,AURORA_BRIDGES,auroraBridgeSpan,drawCantinePlateHeat} from '/interiors.js';
import {createCityStories,CITY_PROPS} from '/city-stories.js';
import {buildCityObserver,observerAllowsNearby} from '/city-observer.js';
import {createObserverMobility} from '/observer-mobility.js';
import {createCityDirector,DIRECTOR_PLOTS} from '/city-director.js';
import {createResidentEmotions} from '/resident-emotions.js';
import {createCitySocial} from '/city-social.js';
import {createCityOwnership,VENUE_OPERATORS} from '/city-ownership.js';
import {createCityProps} from '/city-props.js';
import {apartmentFormat,createCityHousing,createLocalRentPilot,HOUSING_OBJECTS} from '/city-housing.js';
import {createCityStyling} from '/city-style.js';
import {createCityMemory} from '/city-memory.js';
import {createCityOutings,residentAgenda,residentDrives,outingMeetingWitness} from '/city-outings.js';
import {createPlayerGreetings,createPlayerGreetingBubble,createNearbyResidentReplies,createFamiliarPassers,familiarGreetingMemory,periodSpeechClue,isPlayerGreetingSightClear} from '/player-greetings.js';
import {createCitySupply,cantineDutyAllowed,cantinePickupWindow,depotRouteWindow,cantineLockerLayout,cantineDeliveryCargo,describeCantineFreight} from '/city-supply.js';
import {createGardenTrolley,TROLLEY_WIDTH} from '/garden-trolley.js';
import {createCityCrafting} from '/city-crafting.js';
import {createCityInfluence,signalSequence,playerRelationMeters} from '/city-influence.js';
import {createCityInitiatives} from '/city-initiatives.js';
import {createCityNutrition} from '/city-nutrition.js';
import {createCityAlcohol} from '/city-alcohol.js';
import {createCityDaybook} from '/city-daybook.js';
import {createCityRenovations,RENOVATIONS,PAINTS} from '/city-renovations.js';
import {createCityAmbitions} from '/city-ambitions.js';
import {createCityTraining} from '/city-training.js';
import {createResidentDossiers} from '/resident-dossiers.js';
import {renderResidentDossier} from '/resident-dossier-view.js';
import {createResidentLifeGoals} from '/resident-life-goals.js';
import {createResidentPhotoAlbum,captureDiegoWorldPhoto,captureDiegoSoftwarePhoto} from '/resident-photo-album.js';
import {createCityFoodChain,suggestCantineTechnique,cantineMealId,marketBundleAvailable,cantineWalkInPlan,pickKitchenCourier} from '/city-food-chain.js';
import {acceptedCivicProof,AURORA_NEEDS} from '/city-contribution-paths.js';
import {CIVIC_ROLE_GAPS,RESIDENT_CIVIC_CONTRIBUTIONS} from '/resident-civic-contributions.js';
import {createPlayerPractice} from '/player-practice.js';
import {createResidentSkills,SKILL_LEVELS,GOD_SKILL_SOURCES} from '/resident-skills.js';
import {createCityInventions,INVENTION_RECIPES,skateSupplyStage} from '/city-inventions.js';
import {GROWTH_SITES,growthSiteFootprint} from '/city-expansion.js';
import {createGameAPIBudget,createProviderUsageReadout,createNeighbourAICadence,validProviderModel,createProviderSpendGate} from '/api-budget.js';
import {buildServiceCatalog,getVenueServiceStatus,cityVenueOpenAt,applyCareerRoster,careerHandoffGap,cafeResidentAdmission,restrictCafeResidentLocations,cantineCounterStatus} from '/services.mjs';
import {createSoundscape} from '/soundscape.js';
import {cantineIngredientProgress,createCityEquipment} from '/city-equipment.js';
import {createCargoPrototype,CARGO_ID} from '/cargo-prototype.js';
import {AIR_TERMINUS,AIR_PASS,AIR_CAPACITY,AIR_TERMS,NPC_AIR_WALLET_RESERVE,AIR_CHOICE_TEXT,createAirMobility,chooseAirTravel,airDoorStop,airCurbStop,airRoofTerraces,airResidentialBalconies,airBalconyStop,onAirBalcony,residenceForecourt,inResidenceForecourt,pearlPassengerMount,pearlEntryPose,PEARL_ENTRY_SECONDS,taxiApproachSide,drawFlightPod,balconyGateProgress,drawBalconyGate} from '/air-mobility.js';
import {createRelationships,getRelationship,advanceRelationship,applyRelationshipExperience,residentMayInvite,acceptResidentInvitation,RELATIONSHIP_VENUES} from '/relationships.js';
import {createLifeSimulation,residentEarlyHydration,lifePlan as canonicalLifePlan,supperPlan,formatWorldTime,worldDay,placeNameLife,PLACES,LIFE_PROFILES,MINUTES_PER_SECOND,makeRoute,GARDEN_CARE_ROUNDS,GARDEN_ACTIVITY_SPOTS,pocketParkStop,homeTaskPerspective,canReflectThroughChore,domesticMoodFor} from '/simulation.js';
import {createConversationMemory,sanitizeConversationMessages,safeFictionalThought,sanitizeDiscoveryNotes,containsObviousSecret,createSaveStorage,createDialogueRequests,boundedDialoguePayload,unansweredResidentQuestion} from '/conversation-memory.js';
import {civilGameDate,civilGameMonthWindow,getGreeting,arrivalWardrobeRemark,getJournalEntries,getNarrativeState,getLoreProfile,getNPCPerception,getCharacterLifeProfile,getCognitiveProfile,getDemoDialogue,npcOverseerReference,npcUnknownReference,npcActivityQuestion,npcActivityFact,npcUnbackedEscort,npcUnsupportedActivity,npcSkateActivityQuestion,npcGroundedObjectQuestion} from '/lore.mjs';
import {GAME_SAVE_KEY,REAL_GAME_MINUTES_PER_SECOND,SESSION_START_MINUTE,SESSION_GAP_LIMIT_SECONDS,activeFrameElapsed,advanceSessionGame,sessionClockView} from '/real-game-clock.js';
const lifePlan=(id,minute)=>canonicalLifePlan(id,minute,{parkPlans:true,pocketVisits:true});
const SAVE_KEY=GAME_SAVE_KEY;
const query=new URLSearchParams(location.search),prologueReplay=query.get('prologue')==='1',qaMode=query.get('qa')==='1'||prologueReplay;
const cafeTrial=qaMode&&query.get('cafeTrial')==='1';
const CINEMA_RETRY_GESTURE_TRIAL = false;
const CINEMA_RETRY_EXPECTED_CONTRACT = 1;
const cinemaRetryRequest=query.get('cinemaTrial');
const cinemaRetryTrial=qaMode&&EXTERNAL_PLAYER_RETRY_CONTRACT===CINEMA_RETRY_EXPECTED_CONTRACT&&
 (CINEMA_RETRY_GESTURE_TRIAL||cinemaRetryRequest==='1')&&externalPlayerRetryTrial({qa:qaMode,request:cinemaRetryRequest});
const fastClock=qaMode&&query.get('accelerate')==='1';
const qaMinute=qaMode&&/^\d{1,4}$/.test(query.get('minute')||'')?Math.min(1439,Number(query.get('minute'))):SESSION_START_MINUTE;
const saveStorage=createSaveStorage(qaMode);
const lunchPantryPilot=qaMode&&query.get('pantryPickupPilot')==='1'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const localRentPilot=createLocalRentPilot({isolated:qaMode,request:query.get('rentPilot'),hostname:location.hostname,
 primaryHome:id=>!!explore?.catalog?.homeBuilding[id],
 walletCredits:id=>life.get(id)?.credits,
 invoice:(id,minute)=>cityDirector.nextResidentRent(id,minute),
 settle:(id,period,minute)=>cityDirector.settleResidentRent(id,period,minute),
 onPayment:()=>saveLife()});
if(qaMode){const badge=document.createElement('div');badge.className='qa-banner';badge.textContent=prologueReplay?'PROLOGUE · Partie séparée, sauvegarde principale intacte':cinemaRetryTrial?'SESSION TEST · Essai du cinéma · sauvegarde principale intacte':'SESSION TEST · sauvegarde principale intacte';document.body.append(badge);}
const gameRelease=$('meta[name="game-release"]')?.content;
const releaseCheckpoint=createReleaseCheckpoint({storage:saveStorage,saveKey:SAVE_KEY});
const cinemaContinuity=createCinemaContinuity({storage:saveStorage,key:SAVE_KEY});
let seuilWakeActive=false,restoringOpeningScene=false;
let stored=null,storageAvailable=true,loadedSaveRaw=null,localSaveInvalid=false,releaseSaveUnsupported=false;
try {loadedSaveRaw=saveStorage.getItem(SAVE_KEY);stored=readReleaseSave(loadedSaveRaw,gameRelease,releaseCheckpoint,canResumeReleaseSave);}catch(error){storageAvailable=false;localSaveInvalid=true;releaseSaveUnsupported=error?.code==='RELEASE_SAVE_UNSUPPORTED';}
let playerArrivalStyle=validPlayerArrivalStyle(stored?.playerArrivalStyle)?{...stored.playerArrivalStyle}:null;
const echoCafe=createEchoCafeWatch(),cafeDishes=createCafeDishes(stored?.cafeDishes);
let echoCafeSeconds=0,echoCafeNextCheck=0;
let wornTailorOrder=typeof stored?.wornTailorOrder==='string'?stored.wornTailorOrder:null;
function playerLookNow(){return tailorOrders?.wearable(wornTailorOrder)?'aurora':'arrival';}
let cafeBeans=Number.isInteger(stored?.cafeBeans)&&stored.cafeBeans>=0&&stored.cafeBeans<=18?stored.cafeBeans:18,cafeBrew=null,cafeResidentPoll=0;
const escortSaveRules={known:id=>characters.some(n=>n.id===id),knownSpot:spot=>Object.hasOwn(WALK_SPOTS,spot)};
let pendingEscort=validEscortCheckpoint(stored?.escortCheckpoint,escortSaveRules.known,escortSaveRules.knownSpot)?stored.escortCheckpoint:null;
let escortSave=()=>pendingEscort;
const walkRituals=createWalkRituals(stored?.walkRituals,{known:id=>characters.some(n=>n.id===id)});
let propertyActor=null;
const foundProperty=createFoundProperty(stored?.foundProperty,{
 now:()=>Math.floor(life.minute),presence:id=>id===propertyActor?.id?propertyActor:null,
 canReach:(from,to)=>isPlayerGreetingSightClear({...from,y:.14},to,allStreetColliders.filter(colliderLive),.10)
});
const foundPickup=createFoundPickupSequence(foundProperty);
const worldSession=createWorldSession({locks:navigator.locks,key:SAVE_KEY+':single-world',isolated:qaMode,
 isCurrent:()=>{try{return saveStorage.getItem(SAVE_KEY)===loadedSaveRaw;}catch{return false;}}});
async function acquireWorld({replaceInvalid=false}={}){
 if(localSaveInvalid&&!replaceInvalid)return false;
 const r=await worldSession.acquire();
 if(r==='owned')return true;
 const msg=r==='busy'?'C’est déjà ouvert dans un autre onglet. Ferme cet onglet puis réessaie ici.':
  r==='stale'?'Cet onglet a une ancienne partie en mémoire. Recharge pour reprendre la dernière sauvegarde.':
  'Impossible de protéger la partie dans ce navigateur. Ouvre le jeu dans un navigateur récent.';
 const status=$('#worldSessionStatus');status.textContent=msg;status.hidden=false;toast(msg);
 return false;
}
let neighbourhoodDispatch,libraryCatalogueRefresh=null;
let residentGoals,foodChain,diegoAlbum;
let training,housing,cityProps,outings,crafting,supplyElapsed,alcohol,nutrition,personalInitiatives,careers,vacations,tailorOrders,cityRequests,cinemaProgram,playerHousing,cityTexts,playerShop,residentMoves;
const serviceCatalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES}), originalServiceCatalog=structuredClone(serviceCatalog);
let residentWater=null,verifiedFallbackDesk=null,verifiedMealPresence=null,retailTerminalOpenAt=null;
const life=createLifeSimulation(characters.map(n=>({...n,friendId:getLoreProfile(n.id)?.friendId})),stored,Date.now(),{offlineCatchUp:false,openAvenue:true,pocketVisits:true,foundPropertyRound:true,physicalCantineMeals:true,physicalBakeryMeals:true,physicalGrocerMeals:true,startMinute:qaMinute,minutesPerSecond:fastClock?MINUTES_PER_SECOND:REAL_GAME_MINUTES_PER_SECOND,movementFactor:id=>(alcohol?.motion(id)??1)*(residentWater?.pace(id,life.minute)??1),hasSkate:hasResidentSkate,socialRecovery:(id,m)=>!!personalInitiatives&&residentEmotions.wantsQuiet(id,m,()=>personalInitiatives.sociabilityFor(id)),routineMotives:(id,minute)=>{
 const r=personalInitiatives?.report(id,minute);
 if(!r)return null;
 const state=life.get(id),s=r.emotion.scores;
 return {desire:(state.energy<28||r.status?.stage==='blocked')&&s.joie<Math.max(s.tristesse,s.colère,s.peur)?'pause':'continuer',
  ambition:r.drives.ambition,emotions:s};
},directorFactory:sim=>{const listings=createCityOwnership({residents:sim.residents,serviceCatalog});return createCityDirector({residents:sim.residents,saved:stored?.cityDirector,fresh:!stored,enableExpansion:true,minute:sim.minute,publicParkStop:pocketParkStop,resolveVenue:listings.venue,mealPantryWindow:lunchPantryPilot?(n,base)=>n.id==='sora'&&base.stage==='meal'?base.day*1440+n.profile.shift+240:null:undefined,residentLeaseFor:localRentPilot.lease,spokenMealCheckout:true,diningReputation:true,settlePreparedCantine:e=>foodChain?.paidMeal(e),preparedCantineTerminal:true,preparedShelfMealTerminal:true,preparedBasketTerminal:true,preparedCantine:minute=>foodChain?.menu(minute).ready??0,bakeryBread:()=>playerShop?.bakeryBread(),settleBakeryBread:e=>playerShop?.takeBakeryBread(e.settle,{clerk:e.clerkId,minute:e.minute}),grocerBasket:(credits,maximum)=>playerShop?.groceryBasket(credits,maximum),settleGrocerBasket:e=>playerShop?.takeGroceryBasket(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute,maximum:e.maximum}),grocerMeal:credits=>playerShop?.groceryMeal(credits),settleGrocerMeal:e=>playerShop?.takeGroceryMeal(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute}),retailTerminalOpen:(place,m)=>retailTerminalOpenAt?.(place,m)===true,mealFallbackStaff:(place,m)=>verifiedFallbackDesk?.(place,m),mealFallbackPresence:(id,place)=>verifiedMealPresence?.(id,place),requireCantineArrival:true,separateCantineStock:true,venueOpenAt:(id,m)=>cityVenueOpenAt(serviceCatalog,id,m),
 chooseBarDrink:(n,m,key)=>alcohol?.select(n,m,key),onBarFerment:(id,visit,m)=>alcohol?.drink(id,visit,m),businessFor:id=>listings.resident(id)?.manages.filter(v=>v.kind==='commerce'&&v.ownerId===id),housingFor:()=>housing,craftingPlan:(n,b,m)=>crafting?.route(n,b,m),careerPlan:(n,b,m,mode)=>careers?.route(n,b,m,mode),vacationPlan:(n,b,m)=>vacations?.route(n,b,m),tailorPlan:(n,b,m)=>tailorRoute(n,b,m),playerRequestPlan:(n,b,m)=>cityRequests?.plan(n,b,m)||residentMoves?.plan(n,b,m),supperPlan:(n,b,m)=>supperPlan(n.id,b,m)||cantineGuestDetour(n,b,m),initiativePlan:(n,base,m)=>personalInitiatives?.route(n,base,m),residentGoalPlan:(n,base,m)=>diegoArchiveRoute(n,base,m)||residentGoals?.route(n,base,m),outingPlan:(n,base,m)=>outings?.plan(n,base,m),trainingPlan:(n,base,m)=>training?.plan?.(n,base,m,lifePlan)});}});
if(!fastClock)life.speed=1;
const npcs=life.residents;
const playerFinance=createPlayerFinance(stored?.playerFinance,{settle:(before,after)=>explore.settleCreditBalance(before,after,()=>true)});
const fictionalCreditTransfers=createFictionalCreditTransfers(stored?.fictionalCreditTransfers,{
 known:id=>!!life.get(id),
 readBalances:id=>({player:explore.survivalView.credits,npc:life.get(id)?.credits}),
 authorize:offer=>checkCreditOffer(offer.npcId,offer.direction,offer.amount)==='ready',
 settle:row=>explore.settleCreditBalance(row.before.player,row.after.player,()=>cityDirector.settlePlayerCreditGift(row))
});
const assistanceCases=createAssistanceCases(stored?.assistanceCases);
const lampPixels=createWorkshopLampPixels();
const godWorkshop=createGodWorkshop(stored?.godWorkshop,{known:id=>characters.some(n=>n.id===id)});
const godTeam=createGodTeam(stored?.godTeam,{release:gameRelease||'local',reads:godWorkshop.list,
 active:()=>started&&worldSession.owned&&!life.paused&&!document.hidden,onChange:()=>saveLife()});
const echoLiaison=createEchoLiaison({
 context:()=>({owned:worldSession.owned,active:started&&!life.paused&&!document.hidden,
  minute:Math.floor(life.minute),cycle:godTeam.cycle,release:gameRelease||'local'}),
 angel:ticket=>godTeam.receiveEchoWater(ticket,cityWater.view),
 god:(ticket,finding)=>godWorkshop.receiveEchoWater(ticket,finding,cityWater.view)
});
const echoWaterWatch=createEchoWaterWatch({read:()=>cityWater.view(),askGod:ticket=>godWorkshop.receiveEchoIntervention(ticket,cityWater.view)});
const godCapabilityWork=godWorkshop.capabilitySupervisor({
 authority:()=>worldSession.owned,
 active:()=>started&&!life.paused&&!document.hidden,
 scope:()=>({cycle:String(godTeam.cycle),version:gameRelease||'local'}),
 minute:()=>life.minute,
 // No isolated builder is available in the deployed game. In particular,
 // a dialogue model, a show runner and a user-visible iframe are not builders.
 builderAvailable:()=>false
});
let lastTeamSample=-Infinity;
const projectionPromises=createProjectionPromises(godWorkshop);
const godIntervention=createGodInterventionAgent({workshop:godWorkshop,minute:()=>life.minute,
 isActive:()=>started&&worldSession.owned&&!life.paused&&!document.hidden,
 retryRoute:(id,where,request,anchor)=>!airMobility.active(id)&&life.retryResidentRoute(id,where,request,anchor),save:()=>saveLife()});
// The owner reported a mismatch in the previous release; this is a report,
// not proof of a blocked path or an action performed in this save.
if(!godWorkshop.list().some(r=>r.kind==='activite'&&r.target==='yuna'))
 godWorkshop.record({kind:'activite',target:'yuna',venue:'street',reason:'activity_reported',minute:Math.floor(life.minute)});

const godLighting=createGodLighting(stored?.godLighting),galleryLampEvidence=createGalleryLampEvidence(godLighting);
const godMovement=createGodMovementMonitor();
const cityHealth=createCityHealthWatch();
const residentAudiobooks=createResidentAudiobooks({saved:stored?.residentAudiobooks,baseAt:life.calendarPlan,onEvent:e=>{
 const detail=e.step==='listen'?'A écouté « '+e.title+' ».':'Note après l’écoute : « '+e.idea+' »';
 daybook.record({npcId:e.id,minute:e.minute,kind:'action',place:'home',detail,eventId:'livre-audio:'+e.book+':'+e.step});
 saveLife();
}});
const playerPractice=createPlayerPractice(stored?.playerPractice);
const residentSkills=createResidentSkills({residents:npcs,saved:stored?.residentSkills});
const creditPractice=(actor,skill,variant,id,minute)=>residentSkills.practice({actor,skill,mode:'work',variant,id,minute:Math.floor(minute)});
const equipment=createCityEquipment({saved:stored?.cityEquipment,onChange:r=>{
 if(r){const detail={requested:'Demande à God un véhicule de service pour raccourcir les livraisons.',granted:'Obtient un trajet de service pour une livraison, sans voiture personnelle.',used:'A terminé le vol de service; la caisse doit encore être remise.',expired:'L’autorisation de vol de service a expiré.'}[r.phase];
  daybook.record({npcId:'miko',minute:life.minute,kind:'action',place:'cantine',detail,eventId:'equipement:'+r.lot+':'+r.phase});}
 saveLife();
},onIngredient:r=>{
 const name=life.get(r.actor)?.name||'La cuisine';
 const detail={requested:r.ingredient==='fruit-toit'?name+' demande un fruit du toit pour essayer une recette.':name+' demande un nouvel ingrédient; la source reste à vérifier.',allowed:'God autorise un essai si un fruit du toit est réellement récolté et remis à la Cantine.',received:'La Cantine confirme la remise d’un fruit du toit.'}[r.phase];
 daybook.record({npcId:r.actor,minute:life.minute,kind:'action',place:'cantine',detail,eventId:'ingredient-toit:'+r.actor+':'+r.phase+':'+r.at});
 saveLife();
}});
const bakeryOven=createBakeryOven({saved:stored?.bakeryOven,onEvent:e=>{
 const origine=e.source==='reserve-initiale'?'de la réserve initiale':e.source==='depot-gare'?'du centre d’approvisionnement':
  e.source?'du moulin du Jardin (lot '+e.source+')':null;
 const detail={start:'Réserve une mesure de farine'+(origine?' '+origine:'')+' et une unité d’eau. Lance la cuisson au four.',
  baked:'Sort trois pains du four et les met au rayon.'+(origine?' Farine '+origine+'.':''),
  ordered:'Paie 4 crédits de la caisse pour réserver deux mesures de farine au dépôt.',collected:'Prend le sac de farine réservé au dépôt pour le fournil.',
  received:'Réceptionne le sac livré par Miko. Deux mesures entrent dans la réserve du fournil.',
  'garden-ordered':'Commande deux mesures de farine du Jardin. Elles attendent au moulin, sans paiement ni réception.',
  'garden-collected':'Remet le prix de trois crédits au Jardin et prend les deux mesures commandées pour le fournil.',
  'garden-received':'Réceptionne de Nami deux mesures moulues au Jardin. Elles entrent dans la réserve du fournil.'}[e.kind];
 daybook.record({npcId:e.actor,minute:e.minute,kind:'action',place:e.place||'boulangerie',detail,eventId:'four-boulangerie:'+(e.startedAt??e.minute)+':'+e.kind});
 saveLife();
}});
const cargoPrototype=createCargoPrototype({saved:stored?.cargoPrototype,known:id=>!!life.get(id),onChange:r=>{
 if(r.phase==='ready')airMobility.registerCargo();
 const detail={waiting:'Projet cargo de Miko ouvert; attend les pièces et le poste de Kian.',assembly:'Kian assemble le cargo à partir des pièces réservées.',inspection:'Cargo assemblé; Kian lance l’inspection au second poste.',ready:'Kian valide le cargo et le confie à la flotte de service.'}[r.phase];
 daybook.record({npcId:'kian',minute:life.minute,kind:'action',place:'fabrique',detail,eventId:'prototype-cargo:'+r.requested+':'+r.phase});
 saveLife();
}});
const airMobility=createAirMobility({residents:npcs,saved:stored?.airMobility,
 authorizeWork:workFlightEligible,cargoReady:cargoPrototype.ready,
 balance:id=>id==='player'?explore.survivalView.credits:(life.get(id)?.credits||0),
 rideFareBalance:id=>id==='player'?explore.survivalView.credits:Math.max(0,(life.get(id)?.credits||0)-NPC_AIR_WALLET_RESERVE),
 charge(id,price){if(id==='player')return explore.payAirFare(price);const n=life.get(id);if(!n||n.credits-price<NPC_AIR_WALLET_RESERVE)return false;n.credits-=price;return true;},
 refund(id,price){if(id==='player')return explore.refundAirFare(price);const n=life.get(id);if(!n||n.credits+price>1e7)return false;n.credits+=price;return true;},
 onEvent:event=>airEvent(event)});
let airRoof=null,airGroundResidence=null;
const airStop=(id,ride)=>airMobility.stop(id,ride);
let airPlayer=null,airNextNpc=0,airNpcCursor=0,
 airNpcRetryDelay=4.5,airStatus='',airUiKey='',airNonce=0;
const airNpcFollow=new Map(),airRoofGuests=new Map(),airNpcTransfers=new Map(),airSeatSides=new Map();
// Read the same authored schedule as the movement engine. Forecasts must
// never execute the director or turn tomorrow's route into today's position.
function availablePlan(id,minute){
 const base=life.calendarPlan(id,minute),n=life.get(id);
 if(!n)return base;
 const priority=careers?.route(n,base,minute,'signed')||vacations?.route(n,base,minute)||supperPlan(id,base,minute);
 if(priority)return priority;
 return !base.meetingId&&['social','leisure','errand'].includes(base.kind)?
  cityRequests?.bookedSlot(id,minute)||outings?.bookedSlot(id,minute)||base:base;
}
const daybook=createCityDaybook({residents:npcs,saved:stored?.cityDaybook,planAt:availablePlan});
let lastDaybookFrame=-Infinity;
alcohol=createCityAlcohol({residents:npcs,saved:stored?.cityAlcohol,onChange:e=>{
 if(e.id==='player'){
  if(e.stage>1)toast('Effet de l’alcool : '+e.label.toLowerCase()+'. Tes mouvements sont ralentis.');
  else if(e.stage===0&&e.before>0)toast('Tu as retrouvé ton équilibre.');
 }else{
  daybook.record({npcId:e.id,minute:e.minute,kind:'action',place:daybookEventPlace(life.get(e.id)),
   detail:e.stage?'Effet du verre : '+e.label.toLowerCase()+'; déplacements ralentis.':'L’effet du verre est passé.',
   eventId:'alcohol:'+e.minute+':'+e.stage});
 }
}});
nutrition=createCityNutrition({residents:npcs,saved:stored?.cityNutrition});
let lastNutritionFrame=-Infinity;
const cityDirector=life.director;
const citizenMemory=createCityMemory({residents:npcs,saved:stored?.citizenMemory});
const citySocial=createCitySocial({residents:npcs,saved:stored?.citySocial,extended:true,initialNeighbours:true,groundedOnly:true,serviceCatalog,
 publicCircles:id=>getCharacterLifeProfile(id)?.socialCircle,
 publicRoutines:publicResidentRoutines});
const lastPhysicalAction=new Map();
outings=createCityOutings({residents:npcs,saved:stored?.cityOutings,relation:citySocial.relation,planAt:availablePlan,places:PLACES,
 motivated:true,minimumLead:fastClock?60:12,
 canMeet:(a,b,place)=>outingMeetingWitness(a,b,place,id=>explore.socialWitness(id),
  (x,y,walls)=>isPlayerGreetingSightClear({...x,y:1.54},y,walls,1.54)),
 isOpen:(id,minute)=>cityVenueOpenAt(serviceCatalog,id,minute),
 isOpenNow:(id,minute)=>getVenueServiceStatus(id,{minute,catalog:serviceCatalog,residents:npcs,
  residentLocations:explore.residentLocations()}).venueOpen===true,
 memory:(id,friend,minute)=>citizenMemory.subjects(id,{minute,partner:friend,publicPlace:id=>id==='street'||id!=='seuil'&&Object.hasOwn(PLACES,id)&&!RELATIONSHIP_VENUES.some(v=>v.id===id)})[0]?.subject,
 onAction:r=>{cityDirector.recordOuting?.(r);daybook.recordMeeting(r);
  if(r.status==='met'){
   const a=life.get(r.from),b=life.get(r.to);
   if(a&&b){for(const n of [a,b])n.social=Math.min(100,n.social+8);
    citySocial.completed(a,b,{minute:r.metAt,place:r.venue,reward:'bond',positive:true});}
  }
  if(r.from==='ines'&&['planned','declined'].includes(r.status))life.completeNeighbourOutreach(r.to);}});
const apiBudget=createGameAPIBudget({storage:saveStorage,locks:navigator.locks,monthlyCap:false});
const providerReadout=createProviderUsageReadout({storage:saveStorage,locks:navigator.locks});
const providerSpendGate=createProviderSpendGate();
const providerSpendLine='OpenAI a signalé une limite de dépenses atteinte. Les appels concernés sont suspendus dans cet onglet; le monde continue localement.';
let apiAvailable=false,apiFunctions=null,configuredAPIModel=null,neighbourModel=null,echoDeepModel=null,echoDeepInFlight=false;
let dialogueDepth='concis';try{if(saveStorage.getItem('neon-horizon-dialogue-depth-v1')==='developpe')dialogueDepth='developpe';}catch{}
const laneAvailable=lane=>apiAvailable&&!providerSpendGate.status(lane)&&(!apiFunctions||apiFunctions[lane]!=='off');
const neighbourAIRequests=createDialogueRequests({timeoutMs:14000});
let neighbourSpeechStatus='waiting';
const neighbourAICadence=createNeighbourAICadence();
const cityStories=createCityStories({saved:stored?.cityStories,minute:stored?.savedAt&&Number.isFinite(stored?.minute)?stored.minute:life.minute,planAt:lifePlan});
const residentEmotions=createResidentEmotions({residents:npcs,saved:stored?.residentEmotions,
 profileFor:getCharacterLifeProfile,mindFor:getCognitiveProfile,
 relation:(a,b)=>b==='cindy'?getRelationship(relationships,a):citySocial.relation(a,b)});
function calendarSocialWitness(a,b,place){
 return scheduledFriendMeetingWitness(a,b,place,id=>explore.socialWitness(id),
  (x,y,colliders)=>isPlayerGreetingSightClear({...x,y:1.54},y,colliders,1.54));
}
const neighbourLife=createNeighbourLife({residents:npcs,saved:stored?.neighbourLife,memory:citizenMemory,outings,serveBar:cityDirector.serveCounter,storyDialogue:cityStories.conversation,canInteract:cityDirector.canInteract,social:citySocial,marketScene:cityDirector.marketScene,worldScene:neighbourWorldScene,polishScene:generateNeighbourReply,generateScene:generateNeighbourReply,allowDistantSpeech:true,generatePublicSocial:generateNeighbourReply,autonomousPublicTalk:place=>place==='street'||Object.hasOwn(PLACES,place)&&place!=='seuil'&&!RELATIONSHIP_VENUES.some(v=>v.id===place),workplaceSocialBreak:place=>place==='atelier'||place==='fabrique',busierPublicLife:true,streetGrounding:true,purposefulSpeech:true,preferSoloThought:neighbourAICadence.preferThought,emotionFor:(id,minute)=>personalInitiatives?.emotionFor(id,minute),thoughtFor:fictionalThought,realTime:!fastClock,groundedOnly:true,observeAction:observedResidentAction,onConversation:daybook.recordConversation,onHeardLine:residentEmotions.hear,onGoalContact:receipt=>residentGoals?.contact(receipt),onConsulted:(token,m)=>personalInitiatives?.complete(token,m),onHire:(token,m)=>careers?.complete(token,m),
 allowClose:n=>alcohol.stage(n.id)<2,allowLongTalk:n=>alcohol.stage(n.id)<2,
 passingWitness:n=>{const v=residentPresence(n);return v.kind==='street'&&!v.waiting?{...n,...v.position,walking:v.walking}:null;},
 canGreet:(a,b)=>isPlayerGreetingSightClear({...a,y:1.54},b,allStreetColliders.filter(colliderLive),1.54),
 canNearbyTalk:(a,b,place)=>{
  const walls=place==='street'?allStreetColliders.filter(colliderLive):explore.sceneColliders();
  return isPlayerGreetingSightClear({...a,y:1.54},b,walls,1.54);
 },
 distantTalkWitness:(a,b,place)=>sharedSocialSight([explore.socialWitness(a.id),explore.socialWitness(b.id)],place),
 scheduledFriendWitness:calendarSocialWitness,
 canStopHere:(a,b)=>streetPauseSpace(a,b,renderNpcs,pedestrianObstacles.filter(colliderLive)),
 foreground:(a,b)=>started&&!chatNpc&&!$('dialog[open]')&&!explore?.indoors&&Math.max(Math.hypot(player.x-a.x,player.z-a.z),Math.hypot(player.x-b.x,player.z-b.z))<=10,
 propScene:(a,b,{room,minute})=>{
  if(!explore?.indoors||socialScene(explore.current)!==room)return null;
  return cityProps.scene(renderNpcs.find(n=>n.id===a.id),renderNpcs.find(n=>n.id===b.id),{current:explore.current,minute,room:explore.room,occupants:renderNpcs,player});
 },
 moveProp:(move,minute)=>cityProps.interact(renderNpcs.find(n=>n.id===move.actorId),{current:explore.current,minute,move,time:performance.now()/1000,room:explore.room?{...explore.room,colliders:[...explore.room.colliders,...roomFixtureColliders(explore.room,explore.current)]}:null,occupants:renderNpcs,player})});
let recentCraftScenes={stamp:'',rows:[]},recentInitiatives={revision:-1,rows:[]};
function publicContactTraits(id,minute){
 const a=life.get(id),r=personalInitiatives?.report(id,minute);
 return streetContactTraits(a,{motive:r?.drives,emotion:r?.emotion?.dominant});
}
function publicContactScene(a,b,minute,recent){
 const relation=citySocial.relation(a.id,b.id);
 return streetContactMotive(a,b,{minute,recent,relation,known:relation.familiarity>=10||daybook.hasSpokenWith(a.id,b.id,minute),
  driveFor:id=>publicContactTraits(id,minute),projectFor:id=>LIFE_PROFILES[id]?.goal});
}
let lastContactWalk=-Infinity;
const contactWalkHistory=new Map();
function startStreetContactWalk(t){
 if(t-lastContactWalk<3||life.paused||airRoof||airPlayer||explore.indoors||!started||chatNpc||$('dialog[open]'))return;
 lastContactWalk=t;
 const minute=Math.floor(life.minute),near=renderNpcs.filter(n=>n.plan?.outdoor===true&&['social','leisure'].includes(n.plan.kind)&&
  !n.walking&&!n.route?.length&&!n.plan.leisureSpot&&!n.held&&!n.motionQueued&&!n.seatId&&Math.abs(n.x)>=6.55&&
  Math.hypot(n.x-player.x,n.z-player.z)<17);
 const obstacles=pedestrianObstacles.filter(colliderLive);
 for(const a of near)for(const b of near){
  const gap=Math.hypot(a.x-b.x,a.z-b.z);
  if(a===b||gap<2.65||gap>4.8||Math.sign(a.x)!==Math.sign(b.x))continue;
  const key=[a.id,b.id].sort().join(':');
  if((contactWalkHistory.get(key)??-100)+70>minute)continue;
  const motive=publicContactScene(a,b,minute,[]);
  if(!motive||motive.lines[0].speakerId!==a.id)continue;
  const point={x:b.x+(a.x-b.x)*1.8/gap,z:b.z+(a.z-b.z)*1.8/gap};
  if(!streetPauseSpace({...a,...point},b,renderNpcs,obstacles))continue;
  const safe=p=>Math.abs(p.x)>=6.55&&[24,-10,-45,-80,-101].every(z=>Math.abs(p.z-z)>2.2)&&streetPositionSafe(p.x,p.z,.48)&&
   Math.hypot(p.x-player.x,p.z-player.z)>.85&&!renderNpcs.some(n=>n.id!==a.id&&Math.hypot(n.x-p.x,n.z-p.z)<.92);
  if(life.beginPublicSocialWalk(a.id,b.id,point,safe)){
   contactWalkHistory.set(key,minute);
   if(contactWalkHistory.size>180)contactWalkHistory.delete(contactWalkHistory.keys().next().value);
   return;
  }
 }
}
const goalContactReplies=[
 'J’ai un moment. Dis-moi ce que tu voudrais essayer.',
 'Vas-y, on en parle avant que je rentre.',
 'Ça m’intéresse. Tu as déjà une idée par où commencer ?',
 'Je peux t’écouter, mais je ne te promets rien tout de suite.',
 'D’accord. Qu’est-ce qui est le plus important pour toi là-dedans ?'
];
function stagedResidentGoalTalk(a,b,place,minute){
 if([a,b].some(n=>!['leisure','social','errand','work'].includes(n.plan?.kind)||n.plan.meetingId||n.held||n.busy||n.walking||alcohol.stage(n.id)>=2||!life.availability(n.id).canTalk))return null;
 const tie=citySocial.relation(a.id,b.id);
 if((tie?.enmity||0)>=29||(tie?.rivalry||0)>=52)return null;
 for(const [actor,peer]of [[a,b],[b,a]]){
  const step=residentGoals?.contactIntent(actor.id,peer.id,place,minute);if(!step)continue;
  const request='J’aimerais '+step.label[0].toLocaleLowerCase('fr-CA')+step.label.slice(1).replace(/[.!?]+$/,'')+'. T’as un moment ?';
  if(request.length>165)continue;
  const variant=[...actor.id+peer.id].reduce((acc,c)=>acc+c.codePointAt(0),0)%goalContactReplies.length;
  const base=step.label.toLocaleLowerCase('fr-CA');
  const reply=/essai|test|vérif|compar/.test(base)?'D’accord. Qu’est-ce qui nous permettrait de faire la différence ?':
   /jeu|jouer|échec/.test(base)?'Oui. Montre-moi d’abord une règle qu’on peut essayer sans matériel de plus.':
   /pause|plaisir|anecdote|activité|sans parler/.test(base)?'Oui, j’ai un moment. Ça me change de ma journée.':
   goalContactReplies[variant];
  const talking=[request,reply,['On commence par ça.','Merci. J’avais besoin d’un autre avis.','Ça me va, on ne décide de rien tout de suite.'][variant%3]];
  const i=step.track+':'+step.step;
  return {documented:true,moment:'projet-vie:'+actor.id+':'+i,topic:step.title||step.label,delta:1,
   goalContact:{actor:actor.id,partner:peer.id,track:step.track,step:step.step},lines:talking.map((text,i)=>({speakerId:i%2?peer.id:actor.id,listenerId:i%2?actor.id:peer.id,text}))};
 }
 return null;
}
function novaProjectRecall(a,b,{place,minute}){
 if(!['atelier','cafe','bibliotheque','galerie'].includes(place)||
    ![a,b].every(n=>n.plan&&['social','leisure','meal'].includes(n.plan.kind)&&!n.held&&!n.busy&&!n.walking&&!n.route?.length&&
     n.energy>=32&&n.hunger<72&&(n.toilet??0)<74&&alcohol.stage(n.id)<2))return null;
 const exchange=residentBeliefs.novaWitnessDialogue(a.id,b.id,{minute:Math.floor(minute),place,heard:neighbourLife.heardTopic});
 if(!exchange)return null;
 const loc=groundedSocialLocation(a),other=groundedSocialLocation(b);
 if(loc?.venueId!==place||other?.venueId!==place||loc.buildingId!==other.buildingId||loc.level!==other.level)return null;
 const sample=goalRoomSample(loc),p=sample?.actors.get(a.id),q=sample?.actors.get(b.id);
 if(!p||!q||Math.hypot(p.x-q.x,p.z-q.z)>3.6)return null;
 const seats=new Set(sample.room.activityStations.filter(s=>[p.activityStationId,q.activityStationId].includes(s.id))
  .map(s=>s.supportCollider).filter(Number.isInteger));
 return isPlayerGreetingSightClear({...p,y:1.50},q,sample.room.colliders.filter((_,i)=>!seats.has(i)),1.50)?exchange:null;
}
function neighbourWorldScene(a,b,{place,minute,recent}){
 if(place==='street'){
  if(!started||explore.indoors||airRoof)return null;
  const counsel=personalInitiatives?.scene(a,b,{place,minute,locate:locateNeighbour});
  if(counsel&&alcohol.stage(a.id)<2&&alcohol.stage(b.id)<2){
   const actor=counsel.consultation?.actor,goal=LIFE_PROFILES[actor]?.goal;
   return goal&&goal.length<=82?{...counsel,thread:{kind:'advice',actor,title:goal.replace(/[.!?]+$/,'')}}:counsel;
  }
  const pa=renderNpcs.find(n=>n.id===a.id),pb=renderNpcs.find(n=>n.id===b.id);
  if(!pa||!pb||![pa,pb].every(n=>['leisure','social'].includes(n.plan?.kind)))return null;
  const inParks=streetSpaces.spaces.some(s=>[pa,pb].every(n=>n.x>s.bounds.minX&&n.x<s.bounds.maxX&&n.z>s.bounds.minZ&&n.z<s.bounds.maxZ));
  const obstacles=allStreetColliders.filter(colliderLive);
  if(!isPlayerGreetingSightClear({...pa,y:1.5},pb,obstacles,1.5))return null;
  const dossier=id=>personalInitiatives?.report(id,minute);
  const activity=inParks?parkInterestScene(pa,pb,{minute,space:inParks,recent,relation:citySocial.relation(a.id,b.id),
   curiosity:id=>dossier(id)?.drives.curiosity||0,projectFor:dossier,
   leisureFor:n=>publicResidentLeisure(n,{spots:GARDEN_ACTIVITY_SPOTS,actors:renderNpcs,player,obstacles,reducedMotion,ownsSkate:hasResidentSkate})}):null;
  return activity||(Math.hypot(pa.x-pb.x,pa.z-pb.z)<2.55&&streetPauseSpace(pa,pb,renderNpcs,pedestrianObstacles.filter(colliderLive))?publicContactScene(pa,pb,minute,recent):null);
 }
 const orientation=careers?.scene(a,b,{place,minute});if(orientation&&alcohol.stage(a.id)<2&&alcohol.stage(b.id)<2)return orientation;
 const lesson=training?.scene(a,b,{place,minute});if(lesson)return lesson;
 const goalTalk=stagedResidentGoalTalk(a,b,place,minute);if(goalTalk)return goalTalk;
 const table=cityDirector.diningScene(a,b,{place,minute,knownSomeone:(x,y)=>daybook.hasSpokenWith(x,y,minute)||citySocial.relation(x,y).familiarity>=10,
  intent:(x,y)=>{const n=life.get(x),link=citySocial.relation(x,y),drives=residentDrives(n,link);
   return link.enmity<25&&link.rivalry<35&&(drives.companionship>=58||personalInitiatives?.report(x,minute)?.drives.curiosity>=58);}});
 if(table)return table;
 const counsel=personalInitiatives?.scene(a,b,{place,minute,locate:locateNeighbour});
 if(counsel&&alcohol.stage(a.id)<2&&alcohol.stage(b.id)<2){
   const actor=counsel.consultation?.actor,goal=LIFE_PROFILES[actor]?.goal;
   return goal&&goal.length<=82?{...counsel,thread:{kind:'advice',actor,title:goal.replace(/[.!?]+$/,'')}}:counsel;
  }
 if(a.id==='nova'||b.id==='nova'){
  const recalled=novaProjectRecall(a,b,{place,minute});if(recalled)return recalled;
 }
 if(initiatives.revision!==recentInitiatives.revision)recentInitiatives={revision:initiatives.revision,rows:initiatives.events().filter(e=>['failed','changed','done'].includes(e.stage))};
 const fact=recentInitiatives.rows.find(e=>place===e.place&&e.minute<=minute&&minute-e.minute<130&&
  ((a.id===e.actor&&b.id===e.partner)||(b.id===e.actor&&a.id===e.partner)));
 if(fact&&a.plan.kind!=='work'&&b.plan.kind!=='work'){
  const [speaker,other]=a.id===fact.actor?[a,b]:[b,a];
  const lines=fact.stage==='done'?['On a le résultat du test. '+fact.note,'Alors on peut dire que cet essai a fonctionné, pas que tous les prochains vont marcher.','Oui. On garde ce qui a marché et les limites de l’essai.']:
   fact.stage==='failed'?['Ça n’a pas suffi. '+fact.note,'Ce n’est pas une raison de refaire le même essai à l’identique.','Je suis d’accord. Avant de recommencer, il faut qu’on change une condition.']:
   [fact.note,'Ça nous donne quelque chose de différent à vérifier.','C’est ça. Tant qu’on ne l’a pas refait, je ne dirai pas que le problème est réglé.'];
  if(lines.every(t=>t.length<=165))return {documented:true,moment:'initiative:'+fact.id+':'+fact.stage,topic:'initiative:'+fact.id+':'+fact.stage,delta:1,
   lines:lines.map((text,i)=>({speakerId:i%2?other.id:speaker.id,listenerId:i%2?speaker.id:other.id,text}))};
 }
 const sameShift=place!=='street'&&[a,b].every(n=>n.plan.kind==='work'&&n.plan.place===place&&!n.held&&!n.walking&&!n.route?.length)&&explore?.current?.venueId===place&&
  explore.confirmedWorkPresence(a.id,place)&&explore.confirmedWorkPresence(b.id,place);
 if(sameShift){
  const pair=[a.id,b.id].sort().join(':'),stamp=Math.floor(minute/1440),tag='quart:'+pair+':'+stamp;
  const plan=b.plan.label?.trim();
  if(plan&&plan.length<=105&&!recent.includes(tag))return {documented:true,moment:tag,topic:tag,delta:1,
   lines:[{speakerId:a.id,listenerId:b.id,text:'Qu’est-ce qui est prioritaire pour ton quart ?'},
    {speakerId:b.id,listenerId:a.id,text:plan.replace(/^Travaille à /,'Je travaille à ').replace(/[.]+$/,'')+'.'}]};
 }
 if(place!=='fabrique'&&place!=='electronique'&&place!=='cantine'&&place!=='bibliotheque')return null;
 const stamp=crafting.revision+'|'+influence.revision+'|'+supply.revision;
 if(stamp!==recentCraftScenes.stamp){recentCraftScenes={stamp,rows:[
  ...crafting.journal().filter(e=>['part','work','done'].includes(e.kind)).slice(0,24),
  ...influence.journal().filter(e=>e.kind==='work'&&e.value==='game:2').slice(0,8),
  ...supply.events().filter(e=>e.type==='shop_supply').slice(0,12)
 ].sort((x,y)=>y.minute-x.minute)};}
 for(const e of recentCraftScenes.rows){
  if(minute-e.minute>75||e.minute>minute||(e.actor!==a.id&&e.actor!==b.id))continue;
  const speaker=e.actor===a.id?a:b,other=speaker===a?b:a;
  if(e.place&&e.place!==place)continue;
  let topic,lines;
  if(e.kind==='part'&&place==='electronique'){
   const component={board:'carte de calcul',cell:'cellule basse tension',screen:'écran photonique',diode:'diode diffuse',housing:'boîtier'}[e.value];
   topic='Pièce du montage';
   lines=['J’ai trouvé un '+(component==='écran photonique'||component==='boîtier'?component+' pour mon montage.':'élément que je cherchais : '+component+'.'),'Tu testes les pièces séparément avant de les monter ?', 'Oui, une pièce neuve n’est pas toujours la bonne. Je ne ferme rien avant de l’avoir testée.'];
  }else if(e.value==='game:2'&&place==='fabrique'){
   topic='Jeu publié';lines=['J’ai laissé mon jeu de signaux sur la borne. Il est jouable.', 'La série avec trois symboles ? Je passe l’essayer après ma pause.', 'Oui. Mon test, c’est de voir si la dernière séquence fonctionne sans briser le rythme.'];
  }else if(e.kind==='done'&&place==='fabrique'){
   topic='Montage terminé';lines=[e.value==='ordi_aurora'?'L’écran de mon ordinateur s’allume enfin. Le dernier essai a tenu.':'La lampe est assemblée. La diode ne tremble plus.', 'T’as eu plus de mal avec le montage ou à trouver les pièces ?', 'Le montage, je peux le prévoir. Le comptoir, il faut tomber au bon moment avec assez de crédits.'];
  }else if(e.type==='shop_supply'){
   topic=e.goods;
   lines=['Le lot de '+e.goods+' vient d’être réceptionné.',place==='cantine'?'Parfait, on va pouvoir préparer les prochains repas.':place==='bibliotheque'?'Bonne nouvelle. Ça remplace les cartouches qui ne se lisaient plus.':'Parfait, je vais pouvoir reprendre ma liste de pièces.', 'Oui. Entre la commande et l’arrivée, je ne promettais rien.'];
  }else continue;
  return {documented:true,moment:'city:'+e.actor+':'+e.minute+':'+(e.value||topic),topic,delta:1,lines:lines.map((text,i)=>({speakerId:i%2?other.id:speaker.id,listenerId:i%2?speaker.id:other.id,text}))};
 }
 return null;
}
function observedResidentAction(n){
 const physical=lastPhysicalAction.get(n.id),financial=cityDirector.lastAction?.(n.id);
 const event=(physical?.minute??-1)>=(financial?.minute??0)?physical:financial;
 const realEvent=event?.action==='visit'?null:event;
 const view=residentPresence(n),target=n.plan?.place;
 if(n.held||!target)return {event:realEvent};
 if(view.kind==='street'&&view.walking)return {event:realEvent,movement:'depart',movementKey:'depart:'+target,target,place:'street',
  note:target==='home'?'Rentre chez soi.':'Se dirige vers le lieu suivant : '+placeNameLife(target,n.plan.kind)+'.'};
 const confirmed=(view.kind==='room'&&view.loc.venueId===target)||
  (target==='home'&&(view.ownHome||view.loc?.residentId===n.id))||
  (view.kind==='street'&&n.plan.outdoor&&!view.walking&&n.destination&&Math.hypot(view.position.x-n.destination.x,view.position.z-n.destination.z)<.16);
 return confirmed?{event:realEvent,movement:'arrive',movementKey:'arrive:'+target,target,place:target,
  note:target==='home'?'Est de retour chez soi.':'Arrive au lieu suivant : '+placeNameLife(target,n.plan.kind)+'.'}:{event:realEvent};
}
const locateNeighbour=n=>residentInterior(n,explore.catalog);
// Observations use presentation ownership, not the itinerary or venue access for Cindy.
const residentPresence=n=>explore.residentLocator(n.id,{sync:false,access:false});
function groundedSocialLocation(n){
 const v=residentPresence(n);
 if(v.kind==='room')return v.loc;
 return v.kind==='street'?null:{type:'not-public'};
}
function ambitionLocation(n){
 // The outdoor seed route has its own garden-position check. Indoor
 // collaborations must use confirmed room occupancy, not the calendar.
 return n?.plan?.place==='jardin'?locateNeighbour(n):groundedSocialLocation(n);
}
function daybookEventPlace(n){
 if(!n)return 'unconfirmed';
 const v=residentPresence(n);
 return v.ownHome||v.loc?.residentId===n.id?'home':v.loc?.venueId||(v.kind==='street'?v.publicArea?.id||'street':'unconfirmed');
}
// The observer uses the same bodies, collisions and receipts as the game.
function sceneWorldEvidence(ids){
 const minute=Math.floor(life.minute),now=performance.now()/1000,current=explore.current;
 const publicRoom=!!current&&current.type==='venue';
 const furniture=publicRoom?[...cityProps.visible(current,minute,now),...explore.room.hotspots.filter(h=>['object','water','repeatable','service'].includes(h.kind)).map(h=>({...h,...h.interactionAnchor}))]:[];
 const peers=renderNpcs.filter(n=>!n.motionQueued&&!['arriving','leaving'].includes(n.motionPhase)).map(n=>({id:n.id,x:n.x,z:n.z,y:1.54,label:n.name}));
 const loose=!current?explore.recoveryPoints().filter(p=>!p.starter).map(p=>({...p,y:.18})):[];
 const objects=[...furniture,...loose,...peers];
 const colliders=publicRoom?explore.sceneColliders():!current?allStreetColliders.filter(colliderLive):[];
 const selected=renderNpcs.filter(n=>ids.includes(n.id)&&!['arriving','leaving'].includes(n.motionPhase)&&!n.motionQueued);
 const actors=ids.map(id=>selected.find(n=>n.id===id)||{id});
 return observeWorldScene({minute,actors,presence:id=>residentPresence(life.get(id)),
  portraits:id=>visiblePortraitDescription(life.get(id)),objects,transactions:cityDirector.journal(),
  canSee:(n,o)=>isPlayerGreetingSightClear({x:n.x,z:n.z,y:1.54},o,o.id==null?colliders:colliders.filter(c=>c.id!==o.id),o.y??.9)});
}
function sharedSocialSight(views,place){
 const [first,second]=views,[a,b]=[first?.actor,second?.actor];
 const street=place==='street';
 if(!a||!b||views.some(w=>(street?w.view.kind!=='street':
   w.view.kind!=='room'||w.view.loc?.venueId!==place||w.view.loc?.buildingId!==first.view.loc?.buildingId||w.view.floor!==first.view.floor)))return false;
 const walls=street?allStreetColliders.filter(colliderLive):first.layout?.colliders;
 return !!walls&&Math.hypot(a.x-b.x,a.z-b.z)<=(street?2.55:3.6)&&
  isPlayerGreetingSightClear({x:a.x,z:a.z,y:1.54},b,walls,1.54);
}
// Each actor can see a different set of things in the actual shared scene.
function socialWorldEvidence(ids,place){
 const minute=Math.floor(life.minute),now=performance.now()/1000;
 const views=ids.map(id=>explore.socialWitness(id));
 if(views.some(w=>!w||((w.view.kind==='street'?'street':w.view.loc.venueId)!==place)))return [];
 if(place!=='street'&&views.some(w=>w.view.loc.buildingId!==views[0].view.loc.buildingId||w.view.floor!==views[0].view.floor))return [];
 // A shared venue is not evidence that two people can actually talk.
 if(views.length===2&&!sharedSocialSight(views,place))return [];
 const receipts=cityDirector.journal();
 return views.flatMap(({view,actor,layout},i)=>{
  const id=ids[i],inRoom=view.kind==='room',other=views[1-i]?.actor;
  const furniture=inRoom&&layout?[
   ...cityProps.visible(view.loc,minute,now),
   ...layout.hotspots.filter(h=>['object','water','repeatable','service'].includes(h.kind)&&
    !/toil|\bwc\b|sanitair/i.test(h.id+' '+h.label)).map(h=>({...h,...h.interactionAnchor}))
  ]:[];
  const objects=[...furniture,...(other?[{...other,label:other.name,y:1.54}]:[])];
  const colliders=inRoom?layout?.colliders||[]:allStreetColliders.filter(colliderLive);
  const observed=observeWorldScene({minute,actors:[actor||{id}],presence:()=>view,portraits:()=>null,
   objects,transactions:receipts,
   canSee:(n,o)=>isPlayerGreetingSightClear({x:n.x,z:n.z,y:1.54},o,o.id==null?colliders:colliders.filter(c=>c.id!==o.id),o.y??.9)});
  const washed=observed[0]&&id==='oscar'&&place==='cafe'?daybook.lastCafeCupWash(minute,cafeDishes.view().washed):null;
  if(washed)observed[0].recent=washed;
  return observed;
 });
}
const sceneClock=createSceneClock(),socialClock=createSceneClock(),residentOrientations=createResidentOrientations();
let presentationDelta=0,presentationFrame=0,ambientLines=[];
const residentLabelHeights=new Map(),speechHeadHeights=new Map(),poseCache=createExactMeshCache(residentMesh);
const conversationMemory=createConversationMemory(stored?.conversations,npcs.map(n=>n.id));
const histories=conversationMemory.histories;
const deferredBarOutings=createDeferredBarOutings(stored?.deferredBarOutings,id=>npcs.some(n=>n.id===id));
let relationships=createRelationships(stored?.relationships);
let graphics={quality:'auto',effects:true,volume:.65,sound:true};try{const g=JSON.parse(saveStorage.getItem('neon-horizon-graphics-v1')||'null');if(g&&['auto','high','eco'].includes(g.quality))graphics={quality:g.quality,effects:g.effects!==false,sound:g.sound!==false,volume:Number.isFinite(g.volume)?Math.max(0,Math.min(1,g.volume)):.65};}catch{}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const cafeThresholdFade=createCafeThresholdFade();
const cafeThresholdShade=document.createElement('div');
cafeThresholdShade.id='cafeThresholdShade';cafeThresholdShade.hidden=true;
cafeThresholdShade.setAttribute('aria-hidden','true');document.body.append(cafeThresholdShade);
function beginCafeThresholdFade(cross){
 return cafeThresholdFade.begin(performance.now(),cross,reducedMotion);
}
function paintCafeThresholdFade(now){
 const opacity=cafeThresholdFade.step(now);
 cafeThresholdShade.hidden=!cafeThresholdFade.busy;
 cafeThresholdShade.style.opacity=String(opacity);
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){cafeThresholdFade.cancel();paintCafeThresholdFade(performance.now());}
});

const adaptiveQuality=createAdaptiveQuality({webgl:!!gl}),renderDiagnostics=createRenderDiagnostics();
let autoSlow=false,budget=renderBudget({webgl:!!gl,width:innerWidth});
const atmosphere=document.createElement('canvas');atmosphere.id='atmosphere';atmosphere.setAttribute('aria-hidden','true');document.body.insertBefore(atmosphere,$('.vignette'));const fx=atmosphere.getContext('2d');

const knowledge={};for(const id of Object.keys(stored?.knowledge||{})){if(characters.some(n=>n.id===id)){const k=stored.knowledge[id];knowledge[id]={memory:getNPCPerception({npcId:id,npcMemory:k?.memory,discoveredClues:stored?.clues}).memory,flags:Array.isArray(k?.flags)?k.flags.filter(x=>['work','goal','routine','social','culture'].includes(x)):[],notes:sanitizeDiscoveryNotes(k?.notes)};}}
function known(id,flag){return knowledge[id]?.flags.includes(flag);}
const discoveredClues=new Set(Array.isArray(stored?.clues)?getJournalEntries(stored.clues).map(c=>c.id):[]);
let selectedResident=null,lastLifeUI=0,lastSaved=0;
// File transfers are local and explicit. No server or API configuration is exported.
const SAVE_BACKUP_KEY=SAVE_KEY+'-before-import';
let saveSwapInProgress=false;
let civicOffices,civicWorking=false,civicHousingTransaction=false;
function currentSave(){const feelings=typeof residentEmotions==='undefined'?null:residentEmotions.snapshot();playerFinance.observe(explore?.survivalView?.credits,Math.floor(life.minute));const escortCheckpoint=escortSave(),archiveSnapshot=cinemaArchive.snapshot(),barOutingMemory=typeof deferredBarOutings==='undefined'?{}:deferredBarOutings.snapshot(life.minute);return {...life.snapshot(),...(typeof playerArrivalStyle!=='undefined'&&playerArrivalStyle?{playerArrivalStyle:{...playerArrivalStyle}}:{}),...(foundProperty.recall('sora')||foundProperty.recall('ines')?{foundProperty:foundProperty.snapshot()}:{}),...(escortCheckpoint?{escortCheckpoint}:{}),...(Object.keys(barOutingMemory).length?{deferredBarOutings:barOutingMemory}:{}),walkRituals:walkRituals.snapshot(),neighbourLife:neighbourLife.snapshot(),cityProps:cityProps.snapshot(),cityInventions:inventions.snapshot(),roofGarden:roofGarden.snapshot(),cityWater:cityWater.snapshot(),cafeBeans,...(cafeDishes.view().dirty||cafeDishes.view().washed||cafeDishes.view().carried?{cafeDishes:cafeDishes.snapshot()}:{}),...(typeof foodChain!=='undefined'&&foodChain?{cityFoodChain:foodChain.snapshot()}:{}),...(typeof bakeryOven!=='undefined'&&(bakeryOven.view().freight||bakeryOven.view().flour<BAKERY_FLOUR)?{bakeryOven:bakeryOven.snapshot()}:{}),cityTraining:training.snapshot(),residentAudiobooks:residentAudiobooks.snapshot(),...(typeof residentGoals!=='undefined'&&residentGoals?{residentLifeGoals:residentGoals.snapshot()}:{}),residentSkills:residentSkills.snapshot(),...(typeof playerPractice==='undefined'?{}:{playerPractice:playerPractice.snapshot()}),cityHousing:housing.snapshot(),citizenMemory:citizenMemory.snapshot(),cityOutings:outings.snapshot(),cityAmbitions:ambitions.snapshot(),cityInfluence:influence.snapshot(),cityCrafting:crafting.snapshot(),citySupply:supply.snapshot(),...(typeof equipment!=='undefined'&&(equipment.view()||equipment.ingredientView())?{cityEquipment:equipment.snapshot()}:{}),...(typeof cargoPrototype!=='undefined'&&cargoPrototype.view()?{cargoPrototype:cargoPrototype.snapshot()}:{}),...(typeof gardenTrolley!=='undefined'&&gardenTrolley.view()?{gardenTrolley:gardenTrolley.snapshot()}:{}),cityRenovations:renovation.snapshot(),airMobility:airMobility.snapshot(),...(airRoof?{airRoof:airRoof.id}:{}),...(!airRoof&&!explore?.indoors&&airGroundResidence?{airGroundResidence}:{}),...(airRoofGuests.size?{airRoofGuests:[...airRoofGuests].map(([id,{roof,until}])=>({id,roof:roof.id,until}))}:{}),cityDaybook:daybook.snapshot(),cityAlcohol:alcohol.snapshot(),cityNutrition:nutrition.snapshot(),cityInitiatives:initiatives.snapshot(),residentInitiatives:personalInitiatives.snapshot(),...(feelings?.rows.length?{residentEmotions:feelings}:{}),...(typeof residentBeliefs==='undefined'?{}:{residentBeliefs:residentBeliefs.snapshot()}),residentCareers:careers.snapshot(),cityStories:cityStories.snapshot(),cityPhone:cityPhone.snapshot(),...(typeof playerLookNow==='function'&&playerLookNow()==='aurora'?{wornTailorOrder}:{}),tailorOrders:tailorOrders.snapshot(),residentArt:residentArt.snapshot(),...(typeof diegoAlbum!=='undefined'&&diegoAlbum?.list().length?{diegoAlbum:diegoAlbum.snapshot()}:{}),cityPlayerRequests:cityRequests.snapshot(),residentDirections:residentDirections.snapshot(),...(neighbourhoodDispatch?{neighbourhoodDispatch:neighbourhoodDispatch.snapshot()}:{}),fictionalCreditTransfers:fictionalCreditTransfers.snapshot(),playerFinance:playerFinance.snapshot(),cinemaProgram:cinemaProgram.snapshot(),regisseurWorks:regisseurWorks.snapshot(),assistanceCases:assistanceCases.snapshot(),godWorkshop:godWorkshop.snapshot(),godTeam:godTeam.snapshot(),godLighting:godLighting.snapshot(),cinemaSurface:cinemaSurfaceCases.snapshot(),...(cinemaCaptures.snapshot().rows.length?{cinemaCaptures:cinemaCaptures.snapshot()}:{}),...(archiveSnapshot.rows.length?{cinemaArchive:archiveSnapshot}:{}),playerHousing:playerHousing.snapshot(),...(typeof civicOffices==='undefined'?{}:{civicOffices:civicOffices.snapshot()}),cityTexts:cityTexts.snapshot(),residentTexts:residentTexts.snapshot(),playerShop:playerShop.snapshot(),residentMoves:residentMoves.snapshot(),cityDirector:cityDirector.snapshot(),...(typeof venueBudgets==='undefined'?{}:{venueBudgets:venueBudgets.snapshot()}),citySocial:citySocial.snapshot(),clues:[...discoveredClues],seen:[...seen],knowledge:Object.fromEntries(Object.entries(knowledge).map(([id,k])=>[id,{...k,notes:sanitizeDiscoveryNotes(k.notes)}])),relationships,conversations:conversationMemory.snapshot(),exploration:saveExplorationCheckpoint()};}
function installSaveTransfer(){
 const section=textEl('details',null,'save-transfer'),summary=textEl('summary','Exporter ou importer votre partie');section.append(summary);
 section.append(textEl('p',SAVE_TRANSFER_PRIVACY_WARNING),textEl('p',qaMode?'Session test : seuls les fichiers et la sauvegarde de cet onglet sont utilisés.':'La partie reste dans ce navigateur. Conservez un export pour la reprendre ailleurs.'));
 const status=textEl('p','','storage-note');status.setAttribute('role','status');
 for(const [label,includeConversations]of [['Exporter avec les échanges',true],['Exporter sans les échanges personnels',false]]){
  const b=textEl('button',label,'hint-button');b.disabled=localSaveInvalid;b.onclick=()=>{try{const out=prepareSaveExport(currentSave(),{includeConversations});const url=URL.createObjectURL(new Blob([out.text],{type:out.mimeType})),a=document.createElement('a');a.href=url;a.download=out.filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);status.textContent='Export préparé. Le fichier reste sur votre appareil.';}catch(e){status.textContent=e.message||'Export impossible.';}};section.append(b);
 }
 const choose=textEl('button','Choisir une sauvegarde à importer','hint-button'),input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.hidden=true;choose.onclick=()=>input.click();section.append(choose,input);
 const preview=textEl('div',null,'save-import-preview');preview.hidden=true;section.append(preview);
 async function confirmReplacement(parsed,restore=false){
  if(!(await acquireWorld({replaceInvalid:true})))return;
  if(!window.confirm((restore?'Rétablir la copie de secours ?':'Remplacer cette partie par le fichier choisi ?')+'\n\nLa partie actuelle sera conservée comme copie de secours locale. Le jeu sera rechargé.\n'+(qaMode?'La sauvegarde principale reste intacte.':'Cela concerne seulement ce navigateur.')))return;
  const current=localSaveInvalid?(loadedSaveRaw??releaseCheckpoint.read()?.snapshot??null):JSON.stringify(currentSave()),next=JSON.stringify(parsed.save);
  if(current===null){status.textContent='Stockage inaccessible. Aucun fichier n’a été remplacé.';return;}
  saveSwapInProgress=true;
  try{
   saveStorage.setItem(SAVE_BACKUP_KEY,current);if(saveStorage.getItem(SAVE_BACKUP_KEY)!==current)throw new Error('La copie de secours n’a pas pu être vérifiée.');
   saveStorage.setItem(SAVE_KEY,next);if(saveStorage.getItem(SAVE_KEY)!==next)throw new Error('La nouvelle sauvegarde n’a pas pu être vérifiée.');
   dialogueRequests.cancelAll();worldSession.release();location.reload();
  }catch(e){try{saveStorage.setItem(SAVE_KEY,current);}catch{}saveSwapInProgress=false;status.textContent='Import interrompu : '+(e.message||'stockage indisponible')+' La session actuelle continue.';}
 }
 function showPreview(parsed,restore=false){preview.replaceChildren(textEl('h3',restore?'Copie de secours':'Vérifier avant de remplacer'),textEl('p',parsed.summary.text));for(const w of parsed.warnings||[])preview.append(textEl('p',w));const replace=textEl('button',restore?'Confirmer le rétablissement':'Confirmer le remplacement','primary');replace.onclick=()=>confirmReplacement(parsed,restore);preview.append(replace);preview.hidden=false;}
 input.onchange=async()=>{preview.hidden=true;const file=input.files?.[0];if(!file)return;try{if(file.size>SAVE_TRANSFER_LIMITS.maxBytes)throw new Error('Ce fichier est trop volumineux.');const parsed=parseSaveImport(await file.text(),{fileName:file.name,fileType:file.type,fileSize:file.size});showPreview(parsed);status.textContent='Fichier vérifié. Rien n’a été remplacé.';}catch(e){status.textContent=e.message||'Ce fichier n’est pas une sauvegarde valide.';}finally{input.value='';}};
 const restore=textEl('button','Rétablir la copie avant import','hint-button');restore.onclick=()=>{try{const raw=saveStorage.getItem(SAVE_BACKUP_KEY);if(!raw){status.textContent='Aucune copie de secours locale pour le moment.';return;}showPreview(parseSaveImport(raw),true);}catch(e){status.textContent=e.message||'Copie de secours indisponible.';}};section.append(restore);
 const update=releaseCheckpoint.read();
 if(update){
  const date=new Intl.DateTimeFormat('fr-CA',{dateStyle:'medium',timeStyle:'short'}).format(update.at);
  section.append(textEl('p','Copie avant mise à jour préparée le '+date+'. Elle reste dans ce navigateur.','muted'));
  const copy=textEl('button','Télécharger la copie avant mise à jour','hint-button');
  copy.onclick=()=>{const latest=releaseCheckpoint.read();status.textContent=latest&&downloadLocalCheckpoint(latest.snapshot)?'Copie prête. Relis-la avant de la partager.':'Copie indisponible.';};section.append(copy);
  const recover=textEl('button','Vérifier la copie avant mise à jour','hint-button');
  recover.onclick=()=>{try{const latest=releaseCheckpoint.read();if(!latest)throw Error('Copie indisponible.');showPreview(parseSaveImport(latest.snapshot),true);status.textContent='Rien n’a été remplacé.';}catch(e){status.textContent=e.message||'Copie indisponible.';}};section.append(recover);
 }
 const kept=textEl('details');
 function refreshCinemaContinuity(){
  const recovered=cinemaContinuity.read();kept.hidden=!recovered;
  kept.replaceChildren(textEl('summary','Copie des images du cinéma'));
  if(!recovered)return;
  kept.append(textEl('p','Copie indépendante d’avant une mise à jour. Si une ancienne version ne reconnaît plus une image, tu peux la récupérer ici sans remplacer ta partie.','muted'));
  for(const row of recovered.captures.rows){
   const event=CINEMA_PROGRAM.find(event=>event.id===row.film);
   const copy=textEl('a','Télécharger · '+(event?.title||row.eventId),'hint-button');
   copy.href=row.image;copy.download=row.eventId.replaceAll(':','-')+'.jpg';
   kept.append(textEl('p',(event?.title||row.eventId)+' · '+civilGameDate(row.at).label+(recovered.archive.rows.some(r=>r.id===row.eventId)?' · dépôt conservé dans la copie':'')),copy);
  }
 }
 section.append(kept);section.addEventListener('toggle',()=>{if(section.open)refreshCinemaContinuity();});
 refreshCinemaContinuity();section.append(status);$('#help').append(section);
}

function saveExplorationCheckpoint(){
 const snapshot=explore?.snapshot();
 return seuilWakeActive&&isSeuilWakePosition(snapshot?.location,explore?.room?.openingBed?.stand)?
  {...snapshot,seuilWakePending:true}:snapshot;
}
function saveLife(){if(saveSwapInProgress||restoringOpeningScene||!worldSession.owned)return false;try{saveStorage.setItem(SAVE_KEY,JSON.stringify(currentSave()));storageAvailable=true;}catch{storageAvailable=false;}$('#saveStatus').textContent=storageAvailable?(qaMode?'Session test sauvegardée dans cet onglet uniquement':'Sauvegardé dans ce navigateur · heure du jeu conservée'):'Sauvegarde indisponible : cette progression restera seulement dans cet onglet.';updateConversationStorageStatus();return storageAvailable;}


function advanceLifeMinutes(minutes){
 if(!Number.isFinite(minutes)||minutes<=0||!fastClock)return 0;
 const before=life.minute,paused=life.paused,speed=life.speed;
 try{life.paused=false;life.speed=1;life.advance(Math.min(minutes,480)/MINUTES_PER_SECOND);}
 finally{life.paused=paused;life.speed=speed;refreshLifeUI();}
 return Math.max(0,life.minute-before);
}
function conversationStorageText(){
 if(!storageAvailable)return 'Mémoire non sauvegardée · échanges conservés seulement pendant cette session.';
 return qaMode?'Mémoire de test · échanges récents dans cet onglet uniquement · sauvegarde principale intacte.':'Mémoire locale · échanges récents dans ce navigateur · sans synchronisation.';
}
function updateConversationStorageStatus(){
 $('.chat-foot').textContent='Personnage fictif · '+conversationStorageText();
 for(const el of document.querySelectorAll('.conversation-memory-status'))el.textContent=conversationStorageText();
}
function renderConversationControls(host,n,detailed=false){
 host.append(textEl('p',conversationStorageText(),'next conversation-memory-status'));
 if(detailed){
  const count=sanitizeConversationMessages(histories[n.id]).length;
  host.append(textEl('p',`${count} message${count>1?'s':''} récent${count>1?'s':''} en mémoire dans cet onglet. Sauvegarde limitée à 12 messages et 8 000 caractères par personne, 1 600 caractères par message. Un quota global peut retirer les échanges les plus anciens de chaque conversation.`,'next'));
  host.append(textEl('p','Ne partagez aucun secret. Un filtre simple repère certains mots de passe, clés et jetons, sans garantir leur détection. En mode IA, les échanges utiles à la réponse sont envoyés à OpenAI.','next'));
 }
 const forget=textEl('button','Oublier ses échanges locaux','hint-button');
 forget.onclick=()=>forgetResidentConversation(n);
 host.append(forget);
}
function forgetResidentCopies(id){
 chatDrafts.delete(id);chatReadPositions.delete(id);
 if(pendingReleaseChat?.npcId===id)pendingReleaseChat=null;
 if(chatNpc?.id===id){chatDictation.cancel();$('#message').value='';}
 if(!worldSession.owned)return false;
 const checked=[releaseCheckpoint.forgetResident(id)];
 for(const key of [SAVE_BACKUP_KEY,resetBackupKey]){
  try{
   const before=saveStorage.getItem(key),after=redactResidentCopy(before,id);
   if(before!==after){saveStorage.setItem(key,after);checked.push(saveStorage.getItem(key)===after);}
  }catch{checked.push(false);}
 }
 return checked.every(Boolean);
}
function forgetResidentConversation(n){
 const accepted=window.confirm(`Oublier les échanges locaux avec ${n.name} ?\n\nSes messages, sa perception de vos confidences, les citations de sa fiche et les souvenirs de promenades seront effacés de cette sauvegarde ${qaMode?'de test dans cet onglet':'dans ce navigateur'}, ainsi que le brouillon et ces échanges dans les copies locales de secours. Les fichiers déjà téléchargés ne sont pas modifiés.\n\nLes catégories découvertes, l’amitié, les invitations, les rencontres, le carnet et la progression des missions sont conservés. Cet oubli ne supprime pas les échanges déjà envoyés à OpenAI.`);
 if(!accepted)return false;
 const copiesClean=forgetResidentCopies(n.id);
 conversationMemory.forget(n.id,knowledge);walkRituals.forget(n.id);
 if(typeof deferredBarOutings!=='undefined')deferredBarOutings.clear(n.id);
 dialogueRequests.cancel(n.id);syncChatComposer();
 if(chatNpc?.id===n.id){$('#messages').replaceChildren();bubble('assistant','Les échanges locaux ont été effacés. Vous pouvez commencer une nouvelle conversation.');renderChatLife(n);}
 $('#residentDetail').dataset.renderKey='';
 saveLife();refreshLifeUI();
 toast(storageAvailable&&copiesClean?`Échanges locaux avec ${n.name} effacés. Amitié et progression conservées.`:'Échanges effacés de cette session, mais la sauvegarde ou une copie locale n’a pas pu être vérifiée.');
 return true;
}
updateConversationStorageStatus();
installSaveTransfer();

let seed=7814;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const V=[],D=[],parkGlass=[],cafeStreetFallback=[];let vertices=V,activeGeometry=V,renderNpcs=[];
const vert=(p,n,c,m=0)=>vertices.push(...p,...n,...c,m);
function tri(a,b,c,n,col,m,colors,uvMat){const smooth=Array.isArray(n[0]);vert(a,smooth?n[0]:n,colors?.[0]||col,uvMat?.[0]??m);vert(b,smooth?n[1]:n,colors?.[1]||col,uvMat?.[1]??m);vert(c,smooth?n[2]:n,colors?.[2]||col,uvMat?.[2]??m)}
function box(x,y,z,w,h,d,c,m=0){const a=x-w/2,b=x+w/2,k=y-h/2,l=y+h/2,s=z-d/2,t=z+d/2;const f=[[[a,k,t],[b,k,t],[b,l,t],[a,l,t],[0,0,1]],[[b,k,s],[a,k,s],[a,l,s],[b,l,s],[0,0,-1]],[[b,k,t],[b,k,s],[b,l,s],[b,l,t],[1,0,0]],[[a,k,s],[a,k,t],[a,l,t],[a,l,s],[-1,0,0]],[[a,l,t],[b,l,t],[b,l,s],[a,l,s],[0,1,0]],[[a,k,s],[b,k,s],[b,k,t],[a,k,t],[0,-1,0]]];for(const [a,b,d,e,n]of f){tri(a,b,d,n,c,m);tri(a,d,e,n,c,m)}}
function cylinder(x,y,z,r,h,c,m=0,n=10){for(let i=0;i<n;i++){const a=i/n*Math.PI*2,b=(i+1)/n*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),p=[x+r*ca,y-h/2,z+r*sa],q=[x+r*cb,y-h/2,z+r*sb],u=[x+r*cb,y+h/2,z+r*sb],v=[x+r*ca,y+h/2,z+r*sa],norm=[(ca+cb)/2,0,(sa+sb)/2];tri(p,q,u,norm,c,m);tri(p,u,v,norm,c,m);tri([x,y+h/2,z],v,u,[0,1,0],c,m)}}
function drawGardenTrolley(x,z,heading,trolley){
 // Narrow graphite chassis, quiet amber side strips, machined rims. Distinct
 // blue/green crates vanish only when their receipts clear the platform.
 const at=vertices.length,blue=[.25,.69,.85],green=[.33,.76,.48],metal=[.28,.38,.45],frame=[.15,.22,.28],warm=[.91,.59,.24];
 box(0,.205,0,.49,.11,.62,frame,9);box(0,.267,0,.455,.025,.58,metal,6);
 for(const a of [-1,1]){
  box(a*.22,.30,0,.035,.07,.59,metal,3);
  box(a*.242,.228,.035,.014,.035,.42,warm,1.1);
  box(a*.173,.55,-.267,.04,.62,.041,metal,6);
  for(const b of [-1,1]){
   const cx=a*.197,zWheel=b*.228,yWheel=.088,atWheel=vertices.length;
   cylinder(0,0,0,.088,.060,[.071,.095,.112],5,10);
   cylinder(0,a*.032,0,.050,.014,metal,9,8);
   cylinder(0,a*.041,0,.021,.012,blue,6,6);
   for(let i=atWheel;i<vertices.length;i+=10){
    const u=vertices[i],v=vertices[i+1],nu=vertices[i+3],nv=vertices[i+4];
    vertices[i]=cx+v;vertices[i+1]=yWheel-u;vertices[i+2]+=zWheel;
    vertices[i+3]=nv;vertices[i+4]=-nu;
   }
  }
 }
 box(0,.865,-.267,.39,.058,.061,frame,6);
 box(0,.898,-.267,.27,.021,.033,blue,1.4);
 if(trolley?.primaryAt===null){box(0,.392,.11,.39,.24,.286,[.24,.35,.39],5);box(0,.518,.11,.41,.025,.305,green,2);}
 if(trolley?.extraAt===null){box(0,.343,-.136,.365,.143,.21,[.26,.35,.42],4);box(0,.423,-.136,.38,.021,.233,blue,2);}
 const co=Math.cos(heading),si=Math.sin(heading);
 for(let i=at;i<vertices.length;i+=10){
  const u=vertices[i],v=vertices[i+2],nx=vertices[i+3],nz=vertices[i+5];
  vertices[i]=x+u*co+v*si;vertices[i+2]=z-u*si+v*co;
  vertices[i+3]=nx*co+nz*si;vertices[i+5]=-nx*si+nz*co;
 }
}
function sphere(x,y,z,r,c,m=0){const rings=6,n=10;for(let j=0;j<rings;j++)for(let i=0;i<n;i++){const p=(a,b)=>[x+r*Math.sin(b)*Math.cos(a),y+r*Math.cos(b),z+r*Math.sin(b)*Math.sin(a)],a=i/n*Math.PI*2,b=(i+1)/n*Math.PI*2,u=j/rings*Math.PI,v=(j+1)/rings*Math.PI,P=p(a,u),Q=p(b,u),R=p(b,v),S=p(a,v),N=p=>[(p[0]-x)/r,(p[1]-y)/r,(p[2]-z)/r];for(const point of [P,Q,R,P,R,S])vert(point,N(point),c,m)}}
const solid=[.17,.23,.27],aqua=[.16,.9,.95],red=[.88,.26,.13],gold=[1,.7,.32];
sphere(0,40,-35,230,[.03,.07,.13],-5);
box(0,-.3,-20,180,.5,230,[.08,.12,.16],-3);
box(0,-.017,-32,16,.02,148,[.035,.055,.075],-3);
for(let z=-103;z<40;z+=12){box(0,.003,z,.1,.01,4,[.3,.48,.45],.6);box(-8.1,.005,z, .05,.015,8,aqua,1.4);box(8.1,.005,z,.05,.015,8,aqua,1.4)}
for(const z of [24,-10,-45,-80,-101])for(let x=-6.5;x<=6.5;x+=1.2)box(x,.015,z,.7,.02,1.4,[.23,.4,.41],.25);
const colliders=[],avenueGroundShells=[];
// Distant dense blocks replace the mountains. They are not false destinations.
function exposedWallArtBay(side,x,z,width,buildings){
 const left=-width/2+.33,right=width/2-.33;
 let spans=[[left,right]];
 for(const b of buildings){
  if(Math.sign(b.x)!==side||Math.abs(b.x)-b.w/2>Math.abs(x)+.8)continue;
  const lo=(b.z-z)*side-b.d/2-.58,hi=(b.z-z)*side+b.d/2+.58;
  spans=spans.flatMap(([a,c])=>hi<=a||lo>=c?[[a,c]]:[[a,Math.min(c,lo)],[Math.max(a,hi),c]].filter(([l,r])=>r-l>.04));
 }
 const best=spans.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))[0];
 return best&&best[1]-best[0]>=1.65?{u:(best[0]+best[1])/2,width:best[1]-best[0]}:null;
}
function drawEnclosedCityBackdrop(box,tri,letter=()=>{}){
 const blueGrey=[.153,.228,.257],bronzeGrey=[.241,.245,.214],sandGrey=[.256,.272,.25],topTones=[blueGrey,bronzeGrey,sandGrey];
 function backdropBuilding(x,z,w,d,h,axis,front,id){
  box(x,h/2,z,w,h,d,topTones[id%3],20);
  const left=axis==='x',span=left?d:w,face=(left?x:z)+front*((left?w:d)/2+.015);
  const pane=(u,y,ww,hh,shade,m,out=0)=>facadeQuad(left?face+front*out:x+u,y,left?z+u:face+front*out,ww,hh,axis,front,shade,m);
  for(let y=6,level=1;y<h-2.2;y+=5.3,level++){
   for(const j of [-1.5,-.5,.5,1.5]){
    const u=j*span*.21;
    if(level%2===0)pane(u,y,1.59,1.57,[.141,.190,.198],9);
    pane(u,y,1.34,1.32,(id*7+level*4+j+40)%7<2?[.43,.34,.213]:[.102,.188,.229],(id+level+j+20)%3===0?.48:4,.017);
   }
   if(level%2===0)pane(0,y-1.16,span*.985,.14,[.211,.306,.328],9,.022);
  }
  bevelAvenueRoof(x,z,h,w,d);
  if(id%3!==1)pane((id%2?-.27:.27)*span,h-.82,span*.33,.039,id%3?[.19,.57,.43]:[.17,.53,.73],.85,.062);
  box(x,h+.35,z,w*.61,.53,d*.57,[.155,.225,.24],9);
 }
 for(const side of [-1,1])for(let i=0;i<10;i++)
  backdropBuilding(side*(76+(i%2)*3.8),34-i*16.5,16.8,17.2,34+((i*29+(side+1)*7)%53),'x',-side,(side===1?7:0)+i);
 for(const z of [-125,46])for(let i=-4;i<=4;i++)
  backdropBuilding(i*17.3,z,17.7,13.6,32+((i+6)*17+(z<0?8:0))%47,'z',Math.sign(-z),i+6+(z<0?5:0));
 // Street limits are unchanged. Recessed utility fronts and painted party
 // walls explain the closed blocks without suggesting new doors or paths.
 const palettes={
  pierre:{base:[.39,.354,.282],inset:[.282,.259,.214],trim:[.43,.38,.286],mat:20},
  ardoise:{base:[.222,.28,.3],inset:[.15,.211,.237],trim:[.337,.41,.425],mat:20},
  brique:{base:[.346,.24,.192],inset:[.232,.173,.155],trim:[.405,.302,.242],mat:19},
  metal:{base:[.214,.295,.296],inset:[.113,.203,.218],trim:[.345,.474,.459],mat:9}
 };
 const murals=[
  ['NÉON FAUVE','#f69b4b','#6c2f52','wild','rail',1.05],
  ['SANS SIGNAL','#82d9ff','#6056aa','stencil','relay',1.64],
  ['MUE','#ede8bf','#99d6a8','brush','serpent',1.20],
  ['209X','#c7f365','#348a79','fracture','prism',.90],
  ['NOX','#bba5fe','#5b558d','throw','orbit',1.28],
  ['LIGNE 0','#ffc16f','#9f5860','stencil','switchback',.93],
  ['SPIRA','#72d9ce','#5280bc','wild','vortex',1.34],
  ['MARA','#ef8a7c','#946b9b','brush','fragment',1.00],
  ['LUX.404','#aac8ff','#4468b9','fracture','pulse',1.52],
  ['HORS CHAMP','#f1d38c','#8e557d','throw','wing',.99],
  ['ÉCHO FROID','#68dfdc','#525da7','wild','reef',1.22],
  ['CRÈVE CIEL','#b0afff','#db8d66','fracture','spark',1.48],
  ['PASSE NUIT','#9fe194','#427d9c','brush','stream',1.16],
  ['BRUIT BLANC','#e6eaf5','#7c91ad','stencil','shards',1.42],
  ['K-IRO','#f6b58e','#af698c','throw','heart',1.09],
  ['IMPULSION','#7ee8ba','#6e54ae','fracture','steps',1.50],
  ['MÉMOIRE VIVE','#96c6ee','#6e6fa9','brush','relay',.88],
  ['LUCIDE','#f2bc4b','#8e6741','wild','orbit',1.46],
  ['GARDE L’ONDE','#f0a3b8','#796ab1','throw','serpent',.92],
  ['RETOUR 7','#afd58b','#548b96','stencil','fragment',1.29],
  ['PSY-Δ','#b8b2ff','#5b91cc','wild','spark',1.13],
  ['NI PHARE NI PORT','#e4d5ae','#a2727b','brush','wing',1.52],
  ['BASSE TENSION','#8fc2f3','#756aa6','fracture','pulse',1.01],
  ['FENÊTRE 8','#b5df8b','#637dc2','throw','prism',1.42],
  ['LES VAGUES','#8ae3d1','#347691','brush','reef',1.14],
  ['VECTRA','#f1aa62','#785382','stencil','switchback',1.37],
  ['À LA DÉRIVE','#aaaaff','#4f8a9d','throw','vortex',.97],
  ['SUD PAR NUIT','#e9dcb1','#5d8f9f','stencil','shards',1.21]
 ];
 const marks={
  rail:[[[-.92,-.18],[-.34,-.65],[.02,-.59],[.75,-.69]],[[.57,-.77],[.76,-.69],[.64,-.54]]],
  relay:[[[-.85,.52],[-.62,.53],[-.51,.79],[-.2,.72]],[[.48,-.64],[.67,-.52],[.84,-.54],[.89,-.25]]],
  serpent:[[[-.94,-.49],[-.63,-.75],[-.39,-.54],[-.35,-.37],[-.16,-.37],[.05,-.72],[.39,-.61],[.79,-.46],[.89,-.24]]],
  prism:[[[-.88,-.48],[-.58,.76],[-.34,.52]],[[.26,-.56],[.77,-.76],[.93,.18]],[[.55,-.63],[.77,-.76],[.45,-.89]]],
  orbit:[[[-.9,-.51],[-.48,-.77],[.36,-.78],[.82,-.6],[.91,-.34]],[[.92,-.02],[.79,.47],[.43,.66],[-.3,.77]]],
  switchback:[[[-.92,.54],[-.73,.71],[-.52,.54]],[[.25,-.65],[.45,-.58],[.51,-.81],[.74,-.77],[.92,-.5]]],
  vortex:[[[-.9,.16],[-.76,.55],[-.42,.72],[-.05,.79],[.58,.63]],[[.88,.17],[.86,-.31],[.58,-.59],[.35,-.62],[.08,-.81]]],
  fragment:[[[-.83,-.26],[-.61,-.69],[-.26,-.53]],[[.29,.48],[.59,.68],[.9,.47]],[[.32,-.65],[.50,-.51],[.83,-.57]]],
  pulse:[[[-.91,-.58],[-.59,-.62],[-.45,-.4],[-.30,-.73],[-.12,-.57],[.36,-.57],[.62,-.68],[.93,-.6]]],
  wing:[[[-.9,-.2],[-.75,.36],[-.54,.61],[-.17,.61]],[[.1,-.48],[.61,-.66],[.92,-.3],[.82,-.65],[.60,-.78]]],
  reef:[[[-.91,-.64],[-.59,-.61],[-.49,-.42],[-.23,-.57],[.33,-.61]],[[.42,-.61],[.59,-.37],[.6,-.55],[.86,-.39]]],
  spark:[[[-.96,-.22],[-.75,-.52],[-.50,-.52]],[[.63,.52],[.74,.77],[.80,.55],[.93,.61]]],
  stream:[[[-.93,-.41],[-.59,-.62],[-.2,-.69],[.21,-.62],[.53,-.40],[.87,-.49]]],
  shards:[[[-.95,-.47],[-.76,-.75],[-.69,-.51]],[[.37,.41],[.74,.72],[.77,.39]],[[.28,-.53],[.54,-.73],[.88,-.43]]],
  heart:[[[-.89,-.13],[-.83,.40],[-.7,.56],[-.53,.37]],[[.49,-.36],[.70,-.73],[.89,-.38],[.80,-.25],[.70,-.38],[.62,-.26],[.49,-.36]]],
  steps:[[[-.94,-.5],[-.75,-.52],[-.68,-.69],[-.45,-.67],[-.33,-.83],[-.03,-.79]],[[.47,.50],[.57,.70],[.77,.68],[.91,.50]]]
 };
 let piece=0;const jitter=i=>((i*27+13)%29)/29;
 function finish(side,x,z,h,w,id,garden=false){
  const n=-side,norm=[n,0,0],face=x+n*.463,base=(garden?['brique','pierre']:['brique','ardoise','pierre','metal','ardoise','pierre'])[id%(garden?2:6)];
  const pal=palettes[base],metal=base==='metal';
  const part=(u,y,ww,hh,d,col,mat=0,out=0)=>box(face+n*out,y,z+side*u,d,hh,ww,col,mat);
  const flat=(u,y,ww,hh,col,mat=0,out=.008)=>facadeQuad(face+n*out,y,z+side*u,ww,hh,'x',n,col,mat);
  const point=([u,y],out)=>[face+n*out,y,z+side*u];
  function stroke(points,width,col,out=.023){
   for(let j=1;j<points.length;j++){
    const [u,y]=points[j-1],[v,k]=points[j],len=Math.hypot(v-u,k-y);
    if(!len)continue;
    const dx=(k-y)/len*width*.5,dy=(u-v)/len*width*.5;
    const a=point([u-dx,y-dy],out),b=point([v-dx,k-dy],out),c=point([v+dx,k+dy],out),d=point([u+dx,y+dy],out);
    tri(a,b,c,norm,col,.18);tri(a,c,d,norm,col,.18);
   }
  }
  box(x,h/2,z,.91,h,w+.008,pal.base,pal.mat);
  part(0,.28,w*.988,.45,.04,pal.inset,9);
  part(0,h-.27,w*.991,.16,.07,pal.trim,9);
  part(0,h-.46,w*.986,.047,.09,pal.inset,9);
  if(w<1.8)return;
  const edge=metal?.065:.043;
  for(const p of [-1,1])part(p*w*.476,h*.53,edge,h*.87,.024,pal.inset,9);
  if(id%3===1&&!garden){
   // Glazed clerestory above solid enamel panels, no door outline.
   flat(0,h-.94,w*.79,.68,pal.inset,9);
   for(const p of [-1,0,1]){
    flat(p*w*.252,h-.94,w*.235,.49,[.105,.191,.235],4,.013);
    flat(p*w*.252,h-1.164,w*.232,.025,[.47,.35,.23],.68,.018);
   }
  }else{
   for(let j=0;j<5;j++)flat(w*.35,h-.79-j*.145,w*.15,.046,pal.inset,9);
  }
  const art=exposedWallArtBay(side,x,z,w,colliders);
  if(!art)return;
  const [label,color,shadow,style,mark,height]=murals[piece%murals.length],serial=piece++;
  const rgb=c=>[1,3,5].map(at=>parseInt(c.slice(at,at+2),16)/255);
  const ink=rgb(color),deep=rgb(shadow),chalk=[.84,.87,.73];
  const span=Math.min(2.21,art.width*.455),oy=2.47+(serial%3-1)*.25;
  const u=art.u+(serial%3-1)*Math.min(.09,art.width*.018);
  const pointSet=(segments,dy=0)=>segments.map(([q,y])=>[u+q*span,oy+y*height+dy]);
  for(const line of marks[mark]){
   stroke(pointSet(line,-.045),.12,deep,.018);
   stroke(pointSet(line),style==='brush'?.033:.054,ink,.024);
  }
  const tagWidth=Math.min(style==='throw'?3.72:3.38,art.width*.824),tagHeight=Math.min(1.20,tagWidth*.51,height*.83);
  letter({text:label,x:face+n*.058,z:z+side*u,y:oy,nx:n,nz:0,tx:0,tz:side,width:tagWidth,height:tagHeight,
   color,tag:true,tagStyle:style,tagShade:shadow,tagSerial:serial});
  // Broken droplets and fine overspray, with no rectangular substrate.
  let noise=(serial+8)*131;
  const rand=()=>{noise=(Math.imul(noise,1664525)+1013904223)>>>0;return noise/4294967296;};
  for(let j=0;j<31;j++){
   const q=(rand()*2-1)*span*.98,p=(rand()*2-1)*height*.73,weight=rand();
   if(Math.abs(q)<span*.41&&Math.abs(p)<height*.28)continue;
   flat(u+q,oy+p,.019+weight*.040,.022+rand()*.051,j%9===0?chalk:j%3?ink:deep,.12,.031);
  }
  for(let j=0;j<4+(serial%3);j++){
   const at=u+(rand()*1.34-.67)*span,start=oy-tagHeight*.34+rand()*.13;
   stroke([[at,start],[at-.02,start-.04-rand()*.30]],.019+rand()*.027,j%3?ink:deep,.036);
  }
  if(art.width>2.9&&serial%4===1){
   const fx=art.u+(serial%2?-.26:.26)*art.width,fy=3.82,tilt=serial%3?.22:-.19;
   function flyer(q,v,out){return point([fx+q*Math.cos(tilt)-v*Math.sin(tilt),fy+q*Math.sin(tilt)+v*Math.cos(tilt)],out);}
   function patch(l,t,r,b,c,out){
    const a=flyer(l,t,out),b0=flyer(r,t,out),d=flyer(l,b,out),e=flyer(r,b,out);
    tri(a,b0,e,norm,c,.26);tri(a,e,d,norm,c,.26);
   }
   patch(-.27,.38,.24,-.37,[.77,.75,.61],.018);
   patch(-.21,.24,.17,.01,deep,.022);
   patch(-.17,.14,.11,.06,ink,.025);
   patch(-.19,-.11,.12,-.14,[.22,.25,.24],.026);
   patch(-.19,-.19,.05,-.225,[.34,.36,.31],.026);
   tri(flyer(.09,-.37,.020),flyer(.24,-.37,.062),flyer(.24,-.186,.031),norm,[.51,.52,.43],.22);
  }
  if(serial%3===1){
   const px=face+n*.49,pz=z+side*(art.u+span*.53),k=.20+jitter(serial)*.29;
   const c0=[.64,.63,.50],c1=[.49,.52,.48],a=[px-.13*n,.028,pz-.13],b=[px+.12*n,.029,pz-.08],c=[px+.21*n,.048,pz+k-.13],d=[px-.07*n,.026,pz+k-.06];
   tri(a,b,c,[0,1,0],c0,.12);tri(a,c,d,[0,1,0],c1,.10);
   if(serial%6===1){
    box(px+n*.32,.039,pz-.44,.12,.038,.20,[.155,.30,.25],9);
    for(let i=0;i<4;i++)box(px+n*.32,.063,pz-.506+i*.042,.13,.008,.009,[.62,.42,.23],9);
   }
  }

 }
 for(const side of [-1,1]){
  for(let i=0;i<3;i++)finish(side,side*29.15,-32+(i-1)*16.9/3,7,16.9/3,i+6,true);
  let id=side<0?0:3;
  for(const [lo,hi] of [[-105,-40.49],[-23.51,31.8]])for(let z=lo;z<hi;z+=5.8){
   const w=Math.min(5.8,hi-z),h=5.6+.30*(Math.floor(z/5.8)%4+3);
   finish(side,side*13.18,z+w/2,h,w,id++);
  }
 }
 // Building fabric behind the curb closes the service end visually. To the
 // north, abut the Horizon tower on two sides and keep its real entry clear.
 const brick=[.325,.228,.188],rib=[.187,.245,.246],joint=[.115,.153,.165],mint=[.23,.69,.57];
 for(const side of [-1,1]){
  box(side*10.77,3.8,-105.86,5.2,7.6,1.43,brick,19);
  box(side*10.77,1.0,-105.10,5.17,.20,.065,rib,9);
  box(side*10.77,5.4,-105.06,4.84,.037,.059,mint,1.32);
  for(const i of [0,1,2])box(side*(9.03+1.72*i),3.825,-105.06,.11,7.65,.082,rib,9);
 }
 for(let i=0;i<7;i++){
  const x=(i-3)*3.77,h=6.8+(i%3)*.9;
  box(x,h/2,32.68,3.84,h,1.6,i%2?rib:brick,i%2?20:19);
  box(x,.19,31.855,3.67,.33,.04,joint,9);
  box(x,h-.20,31.844,3.43,.12,.07,rib,9);
  box(x,4.26,31.834,3.32,.041,.038,i%2?mint:[.85,.48,.24],1.21);
  if(i%2)for(let k=0;k<4;k++)box(x,2.18+k*.215,31.851,2.65,.06,.081,joint,9);
 }

}
function bevelAvenueRoof(x,z,y,w,d){
 const radius=Math.min(1.05,w*.08,d*.08),base=[.16,.235,.265],cap=[.25,.325,.35],sides=4;
 function rim(scale,height){
  const p=[];
  for(const [sx,sz,angle] of [[1,1,0],[-1,1,Math.PI/2],[-1,-1,Math.PI],[1,-1,3*Math.PI/2]])
   for(let i=0;i<=sides;i++){
    const a=angle+Math.PI/2*i/sides;
    p.push([x+sx*(w/2-radius)+Math.cos(a)*radius*scale,y+height,z+sz*(d/2-radius)+Math.sin(a)*radius*scale]);
   }
  return p;
 }
 const a=rim(.90,.03),b=rim(1.18,.28),c=rim(.63,.51);
 for(let i=0;i<a.length;i++){
  const j=(i+1)%a.length,theta=Math.atan2(b[i][2]+b[j][2]-2*z,b[i][0]+b[j][0]-2*x),n=[Math.cos(theta),.24,Math.sin(theta)],m=[n[0]*.58,.82,n[2]*.58];
  tri(a[i],a[j],b[j],n,base,9);tri(a[i],b[j],b[i],n,base,9);
  tri(b[i],b[j],c[j],m,cap,21);tri(b[i],c[j],c[i],m,cap,21);
  tri(c[i],c[j],[x,y+.51,z],[0,1,0],base,9);
 }
}
function building(x,z,w,d,h){const side=Math.sign(x),r=rand(),g=rand(),b=rand(),close=Math.abs(x)<25,brick=close&&Math.round(z/18+side)%2===0,c=brick?[.26+r*.12,.208+g*.066,.166+b*.060]:close?(side<0?[.13+r*.085,.194+g*.080,.215+b*.080]:[.34+r*.10,.32+g*.085,.265+b*.077]):[.105+r*.065,.155+g*.075,.19+b*.08],mat=brick?19:close?20:3,glass=[.06,.19+rand()*.09,.24+rand()*.09],neon=rand()>.48?aqua:rand()>.5?red:gold;if(Math.abs(x)<25){box(x,(h+4.5)/2,z,w,h-4.5,d,c,mat);const start=V.length;box(x+side*.60,2.25,z,w-1.2,4.5,d,c,mat);avenueGroundShells.push({x,z,w,d,c,mat,start,end:V.length});}else box(x,h/2,z,w,h,d,c,3);colliders.push({x,z,w:w+.7,d:d+.7,h});const tiers=Math.max(1,Math.floor(h/22));for(let j=0;j<tiers;j++){const y=h+j*3.8,shrink=1-j*.15;box(x,y+.9,z,w*.78*shrink,1.8,d*.78*shrink,glass,4);box(x,y+1.86,z,w*.81*shrink,.1,d*.81*shrink,neon,.9);}box(x,h+.1,z,w+.2,.25,d+.2,[.14,.21,.25]);for(let level=4;level<h;level+=8){box(x,level,z,w+.12,.13,d+.12,[.14,.2,.23]);}if(h>35){box(x,h+tiers*3.8+2,z,.1,5,.1,[.2,.3,.35]);sphere(x,h+tiers*3.8+4.5,z,.12,[1,.24,.16],1.4);}const face=x-side*w/2;
if(Math.abs(x)>=25){for(let dz=-d*.35;dz<=d*.35;dz+=4)box(face-side*.05,h/2,z+dz,.14,h,.17,[.12,.22,.27]);}
if(close){bevelAvenueRoof(x,z,h,w,d);box(x,h+.16,z+d/2+.11,w*.71,.048,.039,[.17,.81,.76],1.16);}}
for(let side of [-1,1])for(let z=22;z>-110;z-=18){if(z===-32)continue;building(side*(17+rand()*2),z,12+rand()*6,13,15+rand()*36);building(side*(36+rand()*4),z-5,14+rand()*7,14,32+rand()*52);building(side*(58+rand()*4),z,14+rand()*10,17,38+rand()*65)}
// The skyline landmark and its luminous crown.
box(0,32,-115,16,64,13,[.12,.22,.29],3);box(0,57,-115,23,3,19,[.19,.3,.35]);box(0,59,-115,24,.15,20,aqua,2.5);box(0,68,-115,7,12,7,[.15,.3,.37],3);box(0,76,-115,.3,10,.3,aqua,2);
// Roof hardware is attached to the landmark's existing crown, not to a playable roof.
function drawSkylineSolarBank(box,tri){
 const normal=[0,.928,.371],z= -110;
 for(let i=0;i<5;i++){
  const x=(i-2)*1.43,y=59.14;
  box(x,y+.25,z-.36,.09,.55,.11,[.23,.30,.31],9);
  const panel=(w,d,offset,c,mat)=>{
   const at=(dx,dz)=>[x+dx,y+.47-dz*.4+offset,z+dz];
   const a=at(-w/2,d/2),b=at(w/2,d/2),e=at(w/2,-d/2),f=at(-w/2,-d/2);
   tri(a,b,e,normal,c,mat);tri(a,e,f,normal,c,mat);
  };
  panel(1.32,1.63,0,[.30,.40,.45],9);
  panel(1.23,1.52,.011,[.075,.19,.27],4);
  panel(.021,1.53,.018,[.29,.46,.53],.32);
 }
}
drawSkylineSolarBank(box,tri);
// Sky bridges and elevated tram line.
function drawAvenueSkybridge(box,z,{center=0,width=32}={}){
 const raw=box,scale=(width+.34)/32,deck=15.55;
 box=(x,y,z,w,h,d,c,m)=>raw(center+x*scale,y,z,w*scale,h,d,c,m);
 for(const side of [-1,1]){
  // Both collars overlap their endpoint building face, not the street below.
  raw(center+side*width/2,deck+1.36,z,.85,2.93,3.71,[.145,.235,.255],9);
  raw(center+side*(width/2-.48),deck+1.72,z+1.91,.096,.72,.044,[.31,.85,.42],1.23);
 }

 box(0,15,z,32,1.1,3,[.12,.19,.22],9);
 box(0,18.36,z,31.7,.19,3.42,[.16,.25,.28],9);
 for(const side of [-1,1]){
  const face=z+side*1.505;
  // Separate bays retain a dark glass finish between the warm ceiling and the turquoise edges.
  for(let i=-5;i<=5;i++){
   const x=i*2.8,lit=(i+6)%3!==0;
   box(x,16.84,face,2.72,2.54,.065,lit?[.12,.27,.30]:[.075,.16,.20],4);
   box(x-1.4,16.84,face,.052,2.58,.13,[.23,.34,.36],9);
   if(lit)box(x,17.78,face+side*.052,1.08,.049,.035,[1,.73,.42],1.2);
  }
  box(15.37,16.84,face,.052,2.58,.13,[.23,.34,.36],9);
  box(0,15.57,face+side*.055,31.4,.049,.064,[.20,.89,.81],1.68);
  box(0,18.24,face+side*.055,31.4,.049,.064,[.20,.89,.81],1.68);
 }
 // Existing amber lighting below the bridge remains clear of the road.
 for(const x of [-9,0,9]){
  box(x,14.397,z,2.05,.12,.29,[.10,.12,.13],9);
  box(x,14.327,z,1.82,.027,.17,[1.,.63,.29],1.25);
 }
}
box(0,9,-93,135,.35,2,[.12,.23,.27]);box(0,9.2,-92.1,135,.06,.08,[.92,.49,.17],1.3);
// Thin ribs frame a distant civic rotunda rather than another rectangular block.
for(let i=0;i<20;i++){const a=i/20*Math.PI*2;box(Math.cos(a)*10,3.2,-105+Math.sin(a)*6,.18,6.4,.18,[.2,.31,.34]);}cylinder(0,6.5,-105,10,.25,[.14,.25,.29],0,32);cylinder(0,6.69,-105,9.8,.05,aqua,1.3,32);

// The civic terminus's canopy, building addresses and warm strip lights give
// the horizon a destination rather than a blank skyline seam. Nothing stands in the carriageway.
for(const x of [-6.2,-3.1,0,3.1,6.2]){
 const z=-105+Math.sqrt(1-(x/10)**2)*5.7;
 box(x,6.34,z,1.48,.095,.32,[.15,.22,.24],9);
 box(x,6.285,z,1.30,.027,.19,[1,.64,.30],1.24);
}
// Raised pavement boundaries.
for(const side of [-1,1]){box(side*9.2,.012,-35,.105,.022,150,[.31,.42,.46]);for(let z=-100;z<34;z+=3)box(side*10,.065,z,1,.02,.045,[.25,.35,.38])}
// Facade details are real geometry: the same silhouettes, windows and signs
// remain visible in WebGL and in the depth-tested compatibility renderer.
function facadeQuad(x,y,z,w,h,axis,side,color,material=0){
 const u=axis==='x'?[0,0,1]:[1,0,0],n=axis==='x'?[side,0,0]:[0,0,side];
 const p=(a,b)=>[x+u[0]*a,y+b,z+u[2]*a],a=p(-w/2,-h/2),b=p(w/2,-h/2),c=p(w/2,h/2),d=p(-w/2,h/2);
 tri(a,b,c,n,color,material);tri(a,c,d,n,color,material);
}
function detailFacade(b,index){
 const close=Math.abs(b.x)<26,actualW=b.w-.7,actualD=b.d-.7;
 const palettes=[[.19,.31,.37],[.30,.27,.24],[.22,.30,.31],[.29,.28,.24]],trim=palettes[index%4];
 for(const axis of ['x','z'])for(const side of [-1,1]){
  const span=axis==='x'?actualD:actualW,extent=axis==='x'?actualW:actualD,columns=Math.max(3,Math.floor(span/(close?2.4:3.2))),step=span/columns;
  const surface=extent/2+.025,plane=(u,y,w,h,col,mat=0,offset=0)=>facadeQuad(b.x+(axis==='x'?side*(surface+offset):u),y,b.z+(axis==='z'?side*(surface+offset):u),w,h,axis,side,col,mat);
  for(let column=0;column<columns;column++){
   const u=-span/2+step*(column+.5);
   plane(u-step*.46,b.h/2,.085,b.h-.5,trim,0,.012);
   for(let row=0,y=5.25;y<b.h-1.3;row++,y+=close?3.1:3.65){
    const state=((index*31+column*17+row*13+(side>0?7:0)+(axis==='x'?11:0))%19),lit=state>9;
    const warm=state%6!==0,glass=lit?(warm?[.88,.63,.33]:[.18,.30,.34]):[.054,.115,.15];
    plane(u,y,step*.72,1.86,glass,lit?(warm?.83:.28):4,.025);
    if(close){
     const frameWidth=step*.80;
     plane(u,y,frameWidth,1.99,[.085,.120,.134],9,.019);
     plane(u,y+.965,frameWidth,.078,[.23,.29,.30],9,.072);
     if(lit&&warm){
      plane(u,y-.56,step*.679,.35,[.80,.50,.24],.50,.043);
      if(state%3===0)plane(u+step*.23,y+.04,step*.128,1.77,[.69,.56,.40],.32,.050);
     }else if(!lit)plane(u,y+.46,step*.64,.10,[.10,.23,.27],.16,.045);
    }
    // Shallow jambs, transoms and occasional closed blinds read at street level.
    if(close){plane(u,y-.97,step*.78,.095,trim,9,.08);plane(u,y,.035,1.76,[.08,.12,.16],0,.055);if(state%6===0)plane(u,y+.41,step*.68,.57,[.20,.25,.27],0,.07);}
   }
  }
  plane(0,3.95,span,.16,trim,0,.045);
 }
 if(close){
  const side=-Math.sign(b.x),face=b.x+side*(actualW/2+.14);
  // A projecting blade sign and a striped canopy establish a human scale.
  box(face+side*.14,.14,b.z,.18,.28,actualD*.88,[.18,.22,.25],7);
 }
}
colliders.forEach(detailFacade);
detailFacade({x:0,z:-115,w:16.7,d:13.7,h:64},43);
// Pavement slabs, road drainage and restrained reflected pools of neon.
for(const side of [-1,1]){
 for(let z=-102;z<33;z+=3.5){
  box(side*10.25,.025,z,2.0,.04,3.42,[.19,.235,.25],18);
  box(side*8.6,.028,z,.62,.035,.085,[.035,.055,.066]);
 }
 for(let z=-80;z<28;z+=16){
  for(let j=0;j<6;j++){const zz=z+1.0+j*.34,ww=1.45-j*.15;box(side*(6.5+j*.04),.008,zz,ww,.004,.055+j*.012,[.045,.11+.012*j,.13+.015*j],.1);}
 }
}
// Surface-only wayfinding: darker transit lanes, paving joints, pedestrian
// islands and narrow inlays. The street stays entirely walkable.
for(const side of [-1,1]){
 const metal=[.20,.27,.30],stone=[.23,.26,.269],amber=[.66,.47,.26],cold=[.29,.64,.64];
 for(let z=-101;z<=30;z+=6){
  box(side*3.56,.001,z,2.15,.009,5.91,[.058,.078,.093],-3);
  box(side*2.42,.01,z,.057,.012,2.75,metal,9);
  box(side*6.83,.009,z,.075,.015,4.8,metal,9);
 }
 for(let z=-99;z<=31;z+=3.3){
  box(side*9.65,.055,z,2.39,.009,3.02,stone,18);
  box(side*10.12,.060,z+.10,.027,.008,2.55,[.37,.42,.40],9);
  if(Math.floor((z+105)/3.3)%3===0){
   box(side*8.55,.059,z,.23,.013,1.62,[.34,.42,.39],9);
   for(let k=-2;k<=2;k++)box(side*8.54,.070,z+k*.25,.089,.013,.06,cold,.3);
  }
 }
 for(const z of [24,-10,-32,-45,-80,-101]){
  box(side*8.7,.050,z,.82,.012,2.20,[.32,.26,.20],8);
  for(let k=-3;k<=3;k++)box(side*8.60,.062,z+k*.258,.43,.009,.059,amber,.25);
 }
}
// Low planting beds break up the lower skyline without changing navigable bounds.
for(const b of colliders.filter(b=>Math.abs(b.x)>30)){
 box(b.x,b.h+.35,b.z,b.w*.38,.5,b.d*.24,[.11,.18,.17]);
 for(let j=0;j<3;j++)sphere(b.x+(j-1)*1.8,b.h+1.05,b.z,.8,[.15,.26,.20]);
}
function drawAuroraBridgeView(api,b){
 for(let i=0;i<V.length;i+=30){
  const skip=[i,i+10,i+20].every(j=>Math.abs(V[j+2]-b.z)<1.9&&Math.abs(V[j]-b.center)<b.length/2+.6&&V[j+1]>14&&V[j+1]<18.6);
  if(skip)continue;
  const position=j=>[V[j+2]-b.z,V[j+1]-15.55,b.center-V[j]];
  api.tri(position(i),position(i+10),position(i+20),[V[i+5],V[i+4],-V[i+3]],[V[i+6],V[i+7],V[i+8]],V[i+9],V[i+9]===31?[i,i+10,i+20].map(j=>[V[j+6],V[j+7],0]):undefined);
 }
}
const vertexSrc=`attribute vec3 aPos;attribute vec3 aNormal;attribute vec3 aColor;attribute float aMat;uniform mat4 uVP;varying vec3 vP;varying vec3 vN;varying vec3 vC;varying float vM;varying vec2 vGarment;void main(){vP=aPos;vN=aNormal;vC=aColor;vM=aMat;vGarment=vec2(0.);
 if(aMat>=64.){float code=aMat-64.,p=mod(code,262144.);vM=23.+floor(code/262144.);vGarment=(vM>=49.&&vM<=51.)?vec2(floor(p/512.)/150.,mod(p,512.)/260.):vM==41.?vec2(floor(p/512.)/1000.-.255,mod(p,512.)/1000.):(vM>=27.&&vM<=30.||vM>=33.&&vM<=36.)?vec2(floor(p/512.)/1450.-.17,mod(p,512.)/1900.-.13):vec2(floor(p/512.)/160.-1.,mod(p,512.)/182.-.35);}
 gl_Position=uVP*vec4(aPos,1.);}`;
const fragSrc=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vP;varying vec3 vN;varying vec3 vC;varying float vM;varying vec2 vGarment;uniform sampler2D uFacadePaint;uniform vec3 uEye;uniform float uTime;uniform float uIndoor;uniform float uDecorativePower;uniform float uDaylight;uniform float uMorningMist;uniform float uRoomLight;uniform float uGodLight;uniform vec2 uGalleryPower;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float stormHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float stormNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(stormHash(i),stormHash(i+vec2(1.,0.)),f.x),mix(stormHash(i+vec2(0.,1.)),stormHash(i+vec2(1.,1.)),f.x),f.y);}
vec3 tone(vec3 c){return pow(c/(c+vec3(.65)),vec3(.85));}
${SURFACE_MATERIAL_GLSL}
${AURORA_TEXTURE_GLSL}
${GALLERY_LIGHT_GLSL}
void main(){vec3 n=normalize(vN);vec3 view=normalize(uEye-vP);float dis=length(vP-uEye);
if(abs(vM-31.)<.1){
 if(dot(n,view)<=0.)discard;
 vec4 ink=texture2D(uFacadePaint,vC.xy);if(ink.a<.46)discard;
 float surface=uIndoor>.5?mix(.78,1.,clamp(uGodLight,0.,1.)):mix(.64,1.,uDaylight);
 float mist=uMorningMist*(1.-uIndoor)*exp(-max(vP.y-1.5,0.)*.105);
 float haze=1.-exp(-dis*mix(.005,.0012,uIndoor)-max(dis-9.,0.)*.015*mist);
 gl_FragColor=vec4(mix(ink.rgb*surface,mix(vec3(.21,.27,.29),vec3(.37,.45,.47),mist*.56),haze),1.);return;
}
if(vM< -4.5){
 vec3 ray=normalize(vP-uEye);float horizon=pow(1.-clamp(abs(ray.y),0.,1.),3.);
 vec2 p=vec2(ray.x*8.+ray.z*4.,ray.y*10.-ray.z*5.);
 float field=.59*stormNoise(p)+.27*stormNoise(p*2.18+vec2(2.1,8.7))+.14*stormNoise(p*4.43+vec2(-3.1,12.8));
 float openSky=1.-smoothstep(.26,.78,field),edge=smoothstep(.39,.58,field)*(1.-smoothstep(.58,.78,field));
 vec3 sky=mix(vec3(.061,.105,.132),vec3(.220,.326,.350),horizon)*(.55+.53*openSky);
 sky+=vec3(.155,.307,.346)*(.44*openSky+.18*edge);
 sky+=uDaylight*(vec3(.17,.205,.222)+.08*horizon);
 gl_FragColor=vec4(sky,1.);return;
}
vec3 lightDir=normalize(vec3(-.45,.78,.42));float key=max(dot(n,lightDir),0.),rim=max(dot(n,normalize(vec3(.7,.18,-.5))),0.);
float skyAmount=.5+.5*n.y;vec3 ambient=mix(vec3(.17,.19,.23),vec3(.38,.46,.57),skyAmount);float theatre=step(1.5,uRoomLight),civic=step(.5,uRoomLight)*(1.-theatre);
ambient+=uIndoor*mix(vec3(.25,.19,.15),vec3(.085,.068,.12),theatre);
ambient+=civic*uIndoor*vec3(.015,.085,.13)+(1.-uIndoor)*mix(vec3(-.035,-.035,-.025),vec3(.25,.28,.30),uDaylight);
vec3 c=vC*(ambient+key*vec3(.78,.69,.56)+rim*vec3(.10,.22,.30));
float lampZ=floor((vP.z+88.)/16.)*16.-80.;vec3 lightPos=mix(vec3(vP.x<0.?-8.:8.,4.8,lampZ),vec3(0.,4.8,0.),uIndoor);vec3 l=lightPos-vP;float attenuation=1./(1.+dot(l,l)*mix(.09,.035,uIndoor));vec3 L=normalize(l);
vec3 interiorKey=mix(vec3(1.,.67,.40),vec3(.62,.40,.95),theatre);
interiorKey=mix(interiorKey,vec3(.54,.82,1.),civic);
c+=vC*mix(vec3(.76,.51,.26),interiorKey,uIndoor)*max(dot(n,L),0.)*attenuation*1.65;
if(uIndoor>.5&&theatre>.5&&vM<=0.)c*=.74;
if(uIndoor<.5&&vM< -1.&&vM> -4.5){
 float facadeShade=smoothstep(7.5,12.4,abs(vP.x));
 float underBridge=max(1.-smoothstep(.9,3.8,abs(vP.z+50.)),1.-smoothstep(.9,3.8,abs(vP.z+68.)));
 c*=1.-.30*facadeShade-.27*underBridge;
}
float fresnel=pow(1.-max(dot(n,view),0.),3.);vec2 uv=abs(n.y)>.6?vP.xz:(abs(n.x)>.5?vP.zy:vP.xy);
// Portrait-style fill is reserved for the resident's material range.
float actorRange=1.-smoothstep(12.,42.,dis);
float actorFacing=max(dot(n,view),0.);
float actorEdge=rim*(1.-.55*actorFacing);
if(abs(vM-22.)<.1||vM>26.8&&vM<30.2||vM>32.8&&vM<36.2){
 vec3 diffuse=ambient+(.16+.64*key)*vec3(.84,.73,.66)+rim*vec3(.08,.15,.19);
 vec3 fill=vec3(.12,.13,.145)*(.35+.65*actorFacing);
 vec3 contour=vec3(.07,.11,.17)*actorEdge;
 c=vC*(diffuse+(fill+contour)*actorRange)*(.82+.18*clamp(uGodLight,0.,1.5));
 // Broad reflected light under the jaw and softer cheek modelling.
 float cheek=pow(actorFacing,2.0)*(.45+.55*max(n.y,0.));
 float bounce=max(-n.y,0.)*(.36+.64*actorFacing);
 c+=vC*actorRange*(vec3(.055,.047,.039)*cheek+vec3(.070,.055,.047)*bounce);
 if(vM>32.8){
  float k=floor(vM+.5),lip=k<33.5?27.:k<34.5?29.:k<35.5?28.:29.;
  float amount=.90*(1.-smoothstep(.006,.011,vGarment.y))
    *(1.-surfaceMaterialModulation(lip,vGarment+vec2(0.,.004),dis));
  float hair=1.-surfaceMaterialModulation(k,vGarment,dis),shade=surfaceMaterialModulation(k+4.,vGarment,dis);
  vec3 pigment=k<33.5?vec3(.130,.058,.028):k<34.5?vec3(.017,.041,.086):k<35.5?vec3(.245,.170,.073):vec3(.251,.080,.024);
  c=mix(c,c*vec3(.73,.27,.36),amount)*shade;
  c=mix(c,pigment*(.6+.3*key),hair*.82);
 }else if(vM>26.8){float amount=.72*(1.-surfaceMaterialModulation(floor(vM+.5),vGarment,dis));c=mix(c,c*vec3(.73,.27,.36),amount);}
}
else if(abs(vM-32.)<.1||abs(vM-41.)<.1){
 float reflected=pow(max(dot(n,normalize(L+view)),0.),18.);
 c=vC*(ambient+(.22+.52*key)*vec3(.85,.92,1.)+.19*rim)
   +vec3(.12,.17,.22)*reflected*(.36+.34*attenuation);
 if(vM>40.5){
  float accent=1.-surfaceMaterialModulation(41.,vGarment,dis);
  c=mix(c,c*.48+vec3(.09,.40,.74),accent*.90);
 }
}
else if(abs(vM-42.)<.1){
 vec3 reflected=reflect(-view,n);
 float skyBand=smoothstep(-.07,.28,reflected.y);
 float bandDist=(reflected.y+.06)*8.9;
 float broad=exp(-bandDist*bandDist);
 float tight=pow(max(dot(n,normalize(L+view)),0.),33.);
 float grain=noise(uv*vec2(1.7,86.))*.03;
 float reflectedRibbon=pow(max(0.,cos(uv.x*1.18+uv.y*.25+reflected.z*.35)),11.);
 vec3 reflectedTint=mix(vec3(.095,.13,.18),vec3(.38,.52,.66),skyBand);
 c=vC*(.25+.28*skyBand+grain)+reflectedTint*(.30+.48*fresnel)+
  vec3(.72,.81,.88)*(broad*.50+reflectedRibbon*.46)+vec3(.86,.77,.59)*tight*(.32+.48*attenuation);
}

else if(abs(vM-46.)<.1){
 // Smooth molded white polymer. Broad sky fill and tight reflected light
 // bands use the curved panel normals, with no metallic or brushed grain.
 vec3 R=reflect(-view,n);
 float skyPlastic=smoothstep(-.30,.66,R.y);
 float strip=exp(-pow((R.y-.045)*9.5,2.));
 float softStrip=exp(-pow((R.y-.38)*5.6,2.));
 float windowShape=smoothstep(.47,.77,dot(R,normalize(vec3(.61,.12,-.78))));
 float gloss=pow(max(dot(n,normalize(view+L)),0.),64.);
 c=vC*(.94+.45*skyPlastic+.24*key)
  +vec3(.79,.86,.94)*(1.05*strip*(.54+.46*windowShape)+.27*softStrip)
  +vec3(1.,.93,.84)*gloss*(.32+.65*attenuation)
  +vec3(.44,.53,.66)*(.26*fresnel);
}
else if(abs(vM-53.)<.1||abs(vM-54.)<.1||abs(vM-55.)<.1){
 // Smooth pigment under a glass-like clear coat. A simplified reflection supplies
 // the skyline and luminous strips; the normal controls the curved sweep.
 vec3 R=reflect(-view,n);
 float f=pow(1.-clamp(dot(n,view),0.,1.),4.);
 float sky=smoothstep(-.18,.73,R.y);
 float fac=abs(R.x)*.84+R.z*.27;
 float ribbon=exp(-pow((R.y-.14-.14*R.z)*10.5,2.));
 float slim=exp(-pow((R.y+.14-R.x*.038)*23.,2.));
 float edge=exp(-pow((R.y-.54)*15.,2.));
 float windowRun=smoothstep(.31,.93,abs(fac))*.75+.25;
 float envWindows=smoothstep(.43,.63,R.y+.13*R.x)*(.45+.55*smoothstep(.24,.78,abs(R.z)));
 float wallBand=exp(-pow((R.y+.23+R.z*.14)*6.2,2.));
 float glassEdge=exp(-pow((R.y+.31+R.z*.19)*21.,2.));
 float pane=.32+.68*(smoothstep(.16,.22,abs(R.x))-.58*smoothstep(.72,.83,abs(R.x)));
 float pin=pow(max(dot(n,normalize(view+L)),0.),83.);
 vec3 scatter=vM<53.5?vec3(.19,.47,.49):vM<54.5?vec3(.47,.36,.16):vec3(.50,.27,.13);
 vec3 shine=vM<53.5?vec3(.59,.83,.89):vec3(.89,.84,.72);
 c=vC*(.66+.49*key+.75*sky)+scatter*(.36*envWindows+.35*f+.69*wallBand)
  +shine*(ribbon*.97*windowRun+slim*.43+edge*.37+glassEdge*.94*pane)
  +vec3(.91,.97,1.)*pin*(.39+.66*attenuation);
}
else if(abs(vM-47.)<.1){
 vec3 R=reflect(-view,n);float weave=noise(uv*96.)*(1.-smoothstep(3.,9.,dis));
 float brushed=exp(-pow((R.y-.24)*9.,2.));
 c=vC*(.52+.42*key+.19*weave)+vec3(.45,.61,.74)*(.11*brushed+.13*fresnel);
}
else if(abs(vM-49.)<.1||abs(vM-50.)<.1||abs(vM-51.)<.1||abs(vM-52.)<.1){
 vec3 R=reflect(-view,n);
 float soft=exp(-pow((R.y-.15)*5.,2.)),sharp=exp(-pow((R.y+.09)*17.,2.));
 if(vM<49.5){
  // Quiet luster across the whole liner; no repeated woven tiles.
  float mottled=(noise(vGarment*vec2(7.6,10.1)+vec2(3.2,8.7))-.5)*.055;
  c=vC*(.90+.42*key+mottled)+vec3(.26,.37,.46)*(.45*soft+.55*sharp+.33*fresnel);
 }else if(vM<50.5){
  // Polished cabin alloy: contrast and crisp reflected bars, no brush grain.
  float localCurve=.025*cos(vGarment.x*1.9+vGarment.y*1.4);
  float band=exp(-pow((R.y+.085+localCurve)*23.,2.));
  float second=exp(-pow((R.y-.36-R.x*.09)*13.,2.));
  float pin=pow(max(dot(n,normalize(view+L)),0.),94.);
  c=vC*(.41+.43*key+.33*soft)+vec3(.66,.76,.84)*(.91*band+.48*second+.54*pin+.42*fresnel);
 }else if(vM>51.5){
  float line=exp(-pow((R.y-.20)*23.,2.)),pin=pow(max(dot(n,normalize(view+L)),0.),92.);
  c=vC*(.51+.57*soft)+vec3(.76,.82,.87)*(.99*line+.52*pin+.36*fresnel);
 }else{
  // Dense suede fibers with two non-periodic local scales, thin and matte.
  float nap=noise(vGarment*vec2(29.7,62.8)+vec2(4.43,9.32));
  float fibers=noise(vGarment*vec2(118.7,166.2)+vec2(13.8,7.12));
  float clothFade=1.-smoothstep(2.3,6.7,dis);
  c=vC*(.57+.48*key+(.16*(nap-.5)+.11*(fibers-.5))*clothFade)+vec3(.074,.093,.121)*(.22+.65*fresnel);
 }
}
else if(abs(vM-56.)<.1){
 if(dot(n,view)<=0.)discard;
 vec3 R=reflect(-view,n);
 float edge=exp(-pow((R.y-.03)*12.,2.));
 c=vec3(.13,.26,.29)+vec3(.65,.83,.87)*(.38*edge+.28*fresnel);
}
else if(abs(vM-48.)<.1){
 if(dot(n,view)<=0.)discard;
 vec3 R=reflect(-view,n);
 float ribbon=exp(-pow((R.y-.02)*9.,2.));
 float skylight=pow(max(dot(R,normalize(vec3(.45,.55,-.70))),0.),18.);
 c=vec3(.044,.080,.117)+vec3(.45,.56,.65)*(.36*ribbon+.45*skylight)+vec3(.10,.19,.28)*fresnel;
}
else if(abs(vM-43.)<.1){
 if(dot(n,view)<=0.)discard;
 float tint=.5+.5*cos(vP.y*2.3+view.x*2.8+view.z*1.1);
 c=mix(vec3(.40,.85,.82),vec3(.72,.55,.95),tint)*(.62+.30*fresnel)+vec3(.23)*pow(max(dot(n,normalize(view+L)),0.),45.);
}
else if(abs(vM-59.)<.1){
 // Clean injection-moulded plastic. No atlas, noise, panel edges or brush grain.
 float lampFace=pow(max(dot(n,normalize(view+vec3(-.36,.86,-.28))),0.),31.);
 float coolFace=pow(max(dot(n,normalize(view+vec3(.64,.64,.38))),0.),17.);
 float edge=pow(1.-max(dot(n,view),0.),4.);
  c=vC*(.84+.53*max(dot(n,normalize(vec3(-.35,.89,.28))),0.)+.18*max(n.y,0.));
  c+=vec3(.82,.76,.63)*lampFace*.47+vec3(.71,.76,.81)*coolFace*.25+vec3(.30,.17,.041)*edge*.61;
}
else if(abs(vM-59.65)<.045){
 vec2 p=vec2(vP.z+35.75,27.66-vP.x);float pole=max(.012,length(p-vec2(0.,.129)));
 vec2 wav=normalize(vec2(p.x,p.y-.129)+vec2(.00001))*sin(pole*91.-uTime*3.1)*.035+
  vec2(cos(p.x*108.+p.y*39.+uTime*2.6),sin(p.y*85.-p.x*30.-uTime*2.35))*.023;
 vec3 waterN=normalize(vec3(-wav.y,1.,wav.x));
 float f=pow(1.-max(dot(view,waterN),0.),3.);
 float source=pow(max(dot(reflect(-view,waterN),normalize(vec3(-.23,.98,.20))),0.),18.);
 c=mix(vec3(.175,.262,.267),vec3(.35,.49,.52),.55*f)+source*vec3(.45,.55,.57)+(.5+.5*cos(pole*92.-uTime*3.+1.4*sin(p.x*69.)))*.034;
}
else if(abs(vM-59.85)<.045){
 vec2 p=fract(vec2(vP.z,vP.y)*vec2(52.,45.));
 c=vC*(.38+.9*step(.53,p.x)*step(.44,p.y)*step(.24,fract(vP.z*13.+floor(vP.y*45.)*.62-uTime*.49)));
}
else if(vM>17.8&&vM<20.2)c*=surfaceMaterialModulation(vM,uv,dis);
else if(vM>13.8&&vM<17.2){
 if(vM<14.5)c=vC*mix(vec3(.13,.20,.32),vec3(1.18,1.18,1.13),uDaylight);
 else if(vM<15.5)c=vC*mix(vec3(.30,.42,.59),vec3(.92,1.04,1.10),uDaylight);
 else if(vM<16.5)c=vC*mix(1.18,.17,uDaylight);
 else c=mix(vC*.88,vec3(.26,.43,.61)*1.18,uDaylight);
}
else if(vM>3.8&&vM<4.8){c=mix(c,vec3(.07,.16,.23),.20)+vec3(.20,.34,.47)*fresnel*.5;float band=.5+.5*sin(vP.y*.7+vP.z*.08);c+=vec3(.045,.08,.11)*band;}
else if(vM>4.8&&vM<5.8){float grain=noise(uv*vec2(1.2,26.))*.55+noise(uv*vec2(.35,95.))*.2;c*=.76+grain*.48;float seam=step(.989,fract(uv.x*.72));c*=1.-seam*.19;}
else if((vM>22.8&&vM<26.2)||abs(vM-31.)<.1){
 c+=vC*(vec3(.055,.060,.075)*(.35+.65*actorFacing)+vec3(.045,.072,.11)*actorEdge)*actorRange;
 float grain=surfaceMaterialModulation(floor(vM+.5),vGarment,dis);
 c*=1.+(grain-1.)*(1.+.34*actorRange);
 if(vM<23.2)c+=vC*vec3(.045,.050,.060)*actorRange*(.25+.75*actorFacing);
 if(vM>23.8&&vM<24.2)c=mix(c,c*.78+vC*vec3(.13,.12,.17),pow(1.-max(dot(n,view),0.),2.1)*.62);
 else if(vM>24.8&&vM<25.2){
  float highlight=pow(max(dot(n,normalize(L+view)),0.),24.);
  c=c*.82+vC*vec3(.15,.20,.26)*fresnel+vec3(.39,.54,.69)*highlight*(.24+.62*attenuation);
 }
 else if(abs(vM-31.)<.1){
  float sheen=pow(max(dot(n,normalize(L+view)),0.),14.);
  c+=vec3(.32,.33,.36)*sheen*(.42+.3*attenuation);
 }
 else if(vM>25.8)c+=vC*vec3(.08,.10,.13)*fresnel*(.50+.23*actorRange);
}
else if(vM>5.8&&vM<6.8)c*=surfaceMaterialModulation(23.,uv,dis);
else if(vM>7.8&&vM<13.8){c*=surfaceMaterialModulation(vM,uv,dis);float sheen=pow(max(dot(n,normalize(L+view)),0.),12.);c+=vec3(.08,.10,.12)*sheen*attenuation*(vM>8.8&&vM<9.8?.45:.14);if(abs(vM-11.)<.15&&n.y>.6)c*=vec3(.90,.96,1.03)+arrivalCeramicPool(uv)*vec3(.80,.54,.21);}
else if(vM>6.8){float grain=noise(uv*7.);c*=.91+grain*.14;vec2 grout=step(vec2(.992),fract(uv*.5));c*=1.-min(1.,grout.x+grout.y)*.12;}
else if(vM>2.9){c*=.91+.12*noise(uv*14.);float seam=step(.991,fract(vP.y*.5));c*=1.-seam*.16;}
else if(vM< -1.){
 float ripple=.5+.5*sin(vP.z*13.+sin(vP.x*8.)*.4+uTime*.5),puddle=smoothstep(.25,.78,noise(vP.xz*.36));
 float spec=pow(max(dot(n,normalize(L+view)),0.),48.);c+=vec3(.45,.65,.77)*spec*attenuation*1.8;
 float streak=streetWetGlow(uv.x,uv.y)*(.6+.4*fresnel);
 c+=mix(vec3(.38,.22,.10),vec3(.07,.20,.24),step(.55,puddle))*streak*(.76+.24*ripple)*(1.-uDaylight*.48);
 if(abs(vM+3.)<.15)c*=surfaceMaterialModulation(vM,uv,dis);else c*=.92+.10*noise(vP.xz*32.);
}else if(vM>0.)c=vC*(.8+vM*.65);else c+=vec3(.05,.12,.17)*fresnel*.12;
if(uIndoor>.5&&vM<=0.)c+=vC*galleryLight(vP,n,uGalleryPower);
if(uExteriorFinishes>.5)c*=auroraFinish(vM,uv,dis,n,view,lightDir,L,attenuation);
if(uIndoor<.5&&vP.y>6.&&abs(vP.x)>9.&&vM>0.&&vM<2.9)c*=uDecorativePower;
float contact=mix(.78,1.,smoothstep(0.,1.4,vP.y));if(vM<=0.||vM>=2.9)c*=mix(contact,1.,uIndoor*.4);
float lowFog=uMorningMist*(1.-uIndoor)*exp(-max(vP.y-1.5,0.)*.105);float fog=1.-exp(-dis*mix(.0076,.0015,uIndoor)-max(dis-9.,0.)*.015*lowFog);vec3 fogColor=mix(mix(vec3(.090,.145,.163),vec3(.24,.32,.35),uDaylight),mix(vec3(.14,.20,.27),vec3(.18,.23,.31),clamp(vP.y/90.,0.,1.)),uIndoor);fogColor=mix(fogColor,vec3(.34,.42,.43),lowFog*.48);bool galleryMatte=uGalleryPower.x+uGalleryPower.y>0.&&(vM==5.||vM==8.||vM==12.||vM==13.);if(uIndoor>.5&&(vM<=0.||galleryMatte))c*=uGodLight;c=mix(c,fogColor,fog);gl_FragColor=vec4(tone(c),abs(vM-43.)<.1?.23:abs(vM-48.)<.1?.31+.20*fresnel:abs(vM-56.)<.1?.18+.19*fresnel:1.);}`;
for(const bridge of AURORA_BRIDGES){
 const span=auroraBridgeSpan(bridge,colliders);
 if(span)drawAvenueSkybridge(box,bridge.z,span);
}
function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}let program,buf,dyn,uVP,uEye,uTime,uIndoor,uDecorativePower,uDaylight,uMorningMist,uRoomLight,uGodLight,uGalleryPower,uExteriorFinishes,bind; if(gl){program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertexSrc));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragSrc));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);buf=gl.createBuffer();dyn=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);const locations=['aPos','aNormal','aColor','aMat'].map(a=>gl.getAttribLocation(program,a));bind=function(b){gl.bindBuffer(gl.ARRAY_BUFFER,b);let off=0;[3,3,3,1].forEach((size,i)=>{gl.enableVertexAttribArray(locations[i]);gl.vertexAttribPointer(locations[i],size,gl.FLOAT,false,40,off*4);off+=size})};uVP=gl.getUniformLocation(program,'uVP');uEye=gl.getUniformLocation(program,'uEye');uTime=gl.getUniformLocation(program,'uTime');uIndoor=gl.getUniformLocation(program,'uIndoor');uDecorativePower=gl.getUniformLocation(program,'uDecorativePower');uDaylight=gl.getUniformLocation(program,'uDaylight');uMorningMist=gl.getUniformLocation(program,'uMorningMist');uRoomLight=gl.getUniformLocation(program,'uRoomLight');uGodLight=gl.getUniformLocation(program,'uGodLight');uGalleryPower=gl.getUniformLocation(program,'uGalleryPower');
 uExteriorFinishes=gl.getUniformLocation(program,'uExteriorFinishes');
 const tex=gl.createTexture();
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,AURORA_TEXTURE_SIZE,AURORA_TEXTURE_SIZE,0,gl.RGBA,gl.UNSIGNED_BYTE,auroraTextureBytes());
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
 gl.uniform1i(gl.getUniformLocation(program,'uAuroraAtlas'),0);
}
const makeFacadeCanvas=()=>document.createElement('canvas');
const facadePaintSize=2048;
let uploadFacadeTile=null;
if(gl&&gl.getParameter(gl.MAX_TEXTURE_SIZE)>=facadePaintSize){
 const tex=gl.createTexture();const allocate=facadeTextureAllocator(facadePaintSize);
 if(tex){
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,facadePaintSize,facadePaintSize,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.uniform1i(gl.getUniformLocation(program,'uFacadePaint'),1);
  uploadFacadeTile=(key,canvas)=>allocate(key,canvas.width,canvas.height,(x,y)=>{
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
   return true;
  });
  gl.activeTexture(gl.TEXTURE0);
 }
}
const applyFacadePaint=(tri,signs)=>bakeFacadeSigns(tri,signs,makeFacadeCanvas,uploadFacadeTile);


const dynamicBuffer=gl?createDynamicBuffer(gl,dyn):null;
const parkGlassBuf=gl?.createBuffer()||null,parkGlassUpload=gl?createDynamicBuffer(gl,parkGlassBuf):null;
function multiply(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let i=0;i<4;i++)o[c*4+r]+=a[i*4+r]*b[c*4+i];return o}
function matrix(eye,yaw,pitch,aspect,zoom=1){const forward=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)],right=[Math.cos(yaw),0,Math.sin(yaw)],up=[-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),Math.cos(yaw)*Math.sin(pitch)],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);let view=new Float32Array([right[0],up[0],-forward[0],0,right[1],up[1],-forward[1],0,right[2],up[2],-forward[2],0,-dot(right,eye),-dot(up,eye),dot(forward,eye),1]);const f=zoom/Math.tan(67*Math.PI/360),near=.1,far=400;let proj=new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);return multiply(proj,view)}
let player={x:0,z:27,yaw:-.1,pitch:.065},started=false,chatNpc=null,nearest=null,mode='demo',target=null,moving=0,seen=new Set((Array.isArray(stored?.seen)?stored.seen:[]).filter(id=>npcs.some(n=>n.id===id))),keys={},joy={x:0,y:0},drag=null,last=0,phase=0;
const cityBuildings=[...colliders,{x:0,z:-115,w:16,d:13,h:64}];
const parkToiletDoor=createParkToiletDoor();
const streetSpaces=createStreetSpaces({onCue:id=>soundscape.cue(id),management:true,parkToilet:true});
const allStreetColliders=[...cityBuildings.map((b,i)=>({...b,id:'street-building-'+i})),...streetSpaces.colliders];
function colliderLive(b){return parkToiletDoor.colliderLive(b)&&(!b.id?.startsWith('commerce-')||(cityDirector.expansion.outlet(b.id.slice('commerce-'.length))?.stage||0)>=1);}
let exactStreetRevision=-1,exactStreetFixtures=[];
function streetExactObstacles(){
 const revision=cityDirector.expansion.revision;
 if(exactStreetRevision!==revision){
  exactStreetRevision=revision;
  exactStreetFixtures=allStreetColliders.filter(b=>!b.id?.startsWith('street-building-')&&colliderLive(b));
 }
 return exactStreetFixtures;
}
function streetPositionSafe(x,z,radius=.22,ignoreColliderId=null){return Number.isFinite(x)&&Number.isFinite(z)&&x>=-65+radius&&x<=65-radius&&z>=-105+radius&&z<=32-radius&&!allStreetColliders.some(b=>(b.id?.startsWith('street-building-')||b.id!==ignoreColliderId)&&Math.abs(x-b.x)<b.w/2+radius&&Math.abs(z-b.z)<b.d/2+radius&&colliderLive(b));}
let explore,publicTablets,tabletInterface;
const escort=createResidentEscort();let escortDisposition=null,escortQuestion=null,publicGuideOffer=null,escortReunionSeconds=0;
escortSave=()=>pendingEscort||(explore?.escortCheckpointAllowed()?escort.checkpoint(escortSaveRules):null);
const escortBanner=$('#escortBanner'),escortStatus=$('#escortStatus');
const escortAt=(id,scene)=>escort.active?.id===id&&escort.active.scene===scene;
const escortCanStand=(x,z)=>explore.indoors?explore.canMove(x,z):streetPositionSafe(x,z,.34);
function escortLandmark(n){
 if(airPlayer||!explore.escortAuthorized())return null;
 const choices=explore.indoors?(explore.current?.type==='venue'?(explore.room?.hotspots||[]).filter(p=>['object','repeatable','activity','cinema'].includes(p.kind)).flatMap(p=>{
  const tip=p.interactionAnchor||p;
  const points=[{x:tip.x,z:tip.z+1.05},{x:tip.x,z:tip.z-1.05},{x:tip.x+1.05,z:tip.z},{x:tip.x-1.05,z:tip.z}];
  const at=points.find(q=>escortCanStand(q.x,q.z)&&Math.hypot(q.x-(explore.room.exit?.x||0),q.z-(explore.room.exit?.z||0))>1.8);
  return at&&p.label?[{...at,name:p.label}]:[];
 }):[]):[
  ...Object.entries(WALK_SPOTS).filter(([spot])=>!['quiet-resonance','quiet-mist'].includes(spot)).map(([spot,p])=>({...p,spot}))];
 return choices.filter(p=>escortCanStand(p.x,p.z)&&Math.hypot(p.x-n.x,p.z-n.z)>=3.7&&Math.hypot(p.x-n.x,p.z-n.z)<31)
  .sort((a,b)=>Math.hypot(a.x-n.x,a.z-n.z)-Math.hypot(b.x-n.x,b.z-n.z))[0]||null;
}
function requestedGardenEscort(req,actor){
 if(explore.indoors||!req.garden)return null;
 const area=explore.residentLocator(actor.id,{access:false}).publicArea?.id;
 const site=req.garden==='near-garden'?area||(actor.x>=0?'east-resonance':'west-mist'):req.garden;
 const spot=req.quiet&&site==='east-resonance'?'quiet-resonance':req.quiet&&site==='west-mist'?'quiet-mist':site;
 const p=WALK_SPOTS[spot];
 return p&&escortCanStand(p.x,p.z)?{...p,spot}:null;
}
function finishEscort(event){
 if(!event)return;
 escortBanner.hidden=true;escortDisposition=null;
 walkRituals.complete(event,life.minute);
 godIntervention.escortFinished(event);
 const msg={arrived:' te montre le repère : '+(event.landmark?.name||'destination')+'.',
  cancelled:' reprend sa route.',duty:' doit reprendre sa routine.',scene:' continue de son côté. Cette transition ne fait pas partie de la promenade.',
  destination_closed:' arrête le trajet : '+(event.landmark?.name||'le lieu prévu')+' est fermé pour le moment. Le trajet n’est pas terminé.',
  target_unavailable:' ne peut pas atteindre le bac partagé. Le trajet n’est pas terminé.',
  blocked:' ne trouve pas de passage dégagé et reprend sa route.',lost:' t’a perdue de vue et reprend sa route.',time:' a fini sa promenade et reprend sa journée.'}[event.reason];
 if(msg)toast(event.name+msg);
 if(started)saveLife();
}
function updateEscort(dt,modal){
 if(started&&pendingEscort&&!life.paused&&!document.hidden&&!modal&&!chatNpc&&!airPlayer){
  const saved=pendingEscort,scene=explore.escortScene(),state=life.get(saved.id);
  const actor=renderNpcs.find(n=>n.id===saved.id);
  const present=actor&&state?{...actor,plan:state.plan,energy:state.energy,hunger:state.hunger,toilet:state.toilet}:null;
  const authorized=explore.escortCheckpointAllowed(),expired=(escortReunionSeconds+=Math.min(.1,Math.max(0,dt)))>=5;
  if(!authorized||scene!==saved.scene||expired||!state||escortAvailability(state)){
   pendingEscort=null;saveLife();
   toast('La promenade n’a pas repris. '+(state?.name||'L’habitant')+' n’est plus disponible ici.');
  }else if(escort.resume(saved,{actor:present,person:player,scene,authorized,spotFor:spot=>Object.hasOwn(WALK_SPOTS,spot)?{...WALK_SPOTS[spot],spot}:null})){
   pendingEscort=null;saveLife();toast(state.name+' reprend la promenade avec toi.');
  }
 }
 const a=escort.active;if(!a)return;
 const actor=renderNpcs.find(n=>n.id===a.id);
 const state=life.get(a.id);
 const gate=a.landmark?.doorTarget||a.landmark?.streetTarget?.doorTarget;
 const enabled=!life.paused&&!document.hidden&&!modal&&!chatNpc;
 const destinationOpen=!gate||!enabled||explore.escortDestinationOpen(gate);
 const event=escort.tick({actor:actor&&state?{...actor,plan:state.plan,energy:state.energy,hunger:state.hunger,toilet:state.toilet}:actor,
  person:player,scene:explore.escortScene(),dt,enabled,destinationOpen,
  authorized:!airPlayer&&(a.landmark?.exitTarget||explore.escortAuthorized()),available:!!state&&!escortAvailability(state),canStand:escortCanStand});
 if(event){finishEscort(event);return;}
 const signature=a.id+':'+a.kind+':'+a.waiting+':'+!!a.crossing+':'+!!a.atDoor;
 if(signature!==escortDisposition){escortDisposition=signature;
  escortStatus.textContent=a.crossing?a.name+' passe la porte…':a.atDoor?a.name+(a.landmark.exitTarget?' t’attend à la sortie · F pour sortir':' t’attend devant '+a.landmark.name+' · F pour entrer'):a.kind==='follow'?a.name+' t’accompagne':a.name+(a.waiting?' t’attend':' te guide')+' · '+a.landmark.name;
 }
 escortBanner.hidden=!!modal||!!chatNpc;
}
$('#escortStop').onclick=()=>finishEscort(escort.stop());

explore=createExploration({
 parkToiletDoor,
 confirmResidentWc:id=>life.confirmPublicToilet(id),
 isPublicWcOpen:venueId=>cityVenueOpenAt(serviceCatalog,venueId,life.minute),
 cafeThresholdTransition:beginCafeThresholdFade,
 warmRoomResidents:residents=>{for(const n of residents)void residentCostume(n.id)?.ready();},
 chairMoveIssue,chairVerificationUI:()=>qaMode,groundAccess:playerGroundAccess,rearResidence:id=>Math.abs(airBuilding(id)?.x||0)>=25,atResidenceGround:id=>id===airGroundResidence&&playerGroundAccess(player.x,player.z),
 routeToApartmentAir:requestHomeBalcony,callResidenceTaxi,returnResidenceGround,clearResidenceGround:()=>{airGroundResidence=null;},apartmentBalcony:id=>homeBalcony(id),atApartmentBalcony:id=>atHomeBalconyDoor(id),
 returnApartmentBalcony:placeOnElevatedHome,isHighDeck:()=>!!airRoof,
 onPlayerPractice:event=>playerPractice.record(event,Math.floor(life.minute)),
 playerPracticeReport:playerPractice.report,
 getDossierEvidence:()=>({histories,seen:[...seen],receipts:cityDirector.journal(),messages:cityTexts?.snapshot().history}),
 getEscortPresentation:()=>escort.active&&Object.hasOwn(escort.active,'presentationLocation')?
  {id:escort.active.id,location:escort.active.presentationLocation}:null,
 holdEscortDoor:({buildingId,venueId,door})=>{
  const a=escort.active,target=a?.landmark?.doorTarget;
  if(a?.kind!=='lead'||a.scene!=='street'||target?.buildingId!==buildingId||target?.venueId!==venueId)return false;
  const n=renderNpcs.find(n=>n.id===a.id);
  return !a.atDoor||!n||Math.hypot(n.x-door.x,n.z-door.z)>4||Math.hypot(n.x-player.x,n.z-player.z)>3.85;
 },
 holdEscortExit:door=>{
  const a=escort.active;
  if(!a?.landmark?.exitTarget||a.scene!==explore.escortScene())return false;
  const n=renderNpcs.find(n=>n.id===a.id);
  return !a.atDoor||!n||Math.hypot(n.x-door.x,n.z-door.z)>4||Math.hypot(n.x-player.x,n.z-player.z)>3.85;
 },
 crossEscortDoor:({from,to,door,location,arrival,escortObjectTarget})=>{
  const a=escort.active;if(!a)return;
  const presented=renderNpcs.find(n=>n.id===a.id),state=life.get(a.id);
  const actor=presented&&state?{...presented,plan:state.plan,energy:state.energy,hunger:state.hunger,toilet:state.toilet}:null;
  escort.cross({from,to,actor,person:player,door,location,arrival,insideTarget:escortObjectTarget?.(a.landmark?.object),enabled:!life.paused&&!document.hidden&&!airPlayer});
 },
 getEscortGoal:scene=>escort.active?.scene===scene&&escort.goal?{...escort.goal,pace:escort.active.kind==='follow'?(explore.indoors?3.1:keys.ShiftLeft?4:3.65):2.15}:null,streetFrontages:true,avenueHousing:true,isAirborne:()=>!!airPlayer,outdoorDestinations:[],onAirRoofExit(){airRoof=null;},playerHomeUnits:PLAYER_HOME_UNITS,
 openCivicOffice:kind=>openCivicOffice(kind),playerHomeProspect:id=>civicOffices?.canVisit(id,life.minute),onCivicHomeEntered:id=>civicOffices?.arrive(id,life.minute),
 playerHomeStatus:id=>playerHousing.status(id,life.minute),playerHomeEnter:id=>playerHousing.canEnter(id,life.minute),
 playerHomeRecord:id=>playerHousing.view(life.minute).find(u=>u.id===id),playerStorageFor,playerItemLabel:id=>playerBagLabels.get(id)||id,
 hasRetail:id=>Object.hasOwn(PLAYER_SHOP_PRODUCTS,id),openRetail:id=>openRetail(id),openPlayerHousing:()=>openPlayerHousing(),movePlayerStorage:request=>playerHousing.move(request),buildings:cityBuildings,residents:npcs,places:PLACES,player,toast,save:saveLife,closeChat,getApartmentFormat:id=>residentMoves?.format(id)||apartmentFormat(id),
 openCityView(id){if(id==='phone')openCityPhone('home');else openCityPhone('firmament');},
 getBodyInfo:()=>playerBodyDetails(),getResidentMobility:id=>alcohol.motion(id)*(residentWater?.pace(id,life.minute)??1),isResidentAirborne:id=>airRoofGuests.has(id)||!!airMobility.riderVehicle(id),
 onFoodIntake:item=>recordPlayerPortion(item),
 observeGroceryCounter:()=>started&&worldSession.owned&&playerShop?.soupAuditNeeded()===true,
 networkTap:work=>cityWater.draw('lavabo',work),waterReserve:()=>cityWater.view().potable,cookingWater:{available:()=>cityWater.view().potable>0,draw:work=>cityWater.draw('cantine',work)},serveCafeCoffee,readCafeMachine,cafeDishView:readCafeDishes,returnCafeCup,cantineTerminalOpen:()=>worldSession.owned&&!life.paused&&!document.hidden&&shopTerminalOpen('cantine',life.minute),gardenMenu:()=>({...foodChain?.menu(life.minute),pantry:{staple:cityDirector.capacityStatus().cantineFood,potable:cityWater.view().potable},ingredientProgress:cantineIngredientProgress(equipment.ingredientView(),foodChain?.status()),transport:[cantineStapleStatus(),cantineArrivalStatus(foodChain?.transport(),'produce')].filter(Boolean)}),purchaseGardenMeal,roofFruitReceiver,offerRoofFruit,cantinePreparedOnly:true,cantineLocker:true,
 canOrderFerment:()=>life.paused?'Reprends la ville avant de commander.':alcohol.check('player','bar')||'Le comptoir attend que l’effet du dernier verre se calme.',
 settleFerment(staff){
  const clerk=staff.map(id=>renderNpcs.find(n=>n.id===id)).find(n=>n&&n.plan?.kind==='work'&&n.plan?.place==='bar'&&!n.held&&!n.walking);
  if(!clerk||playerService.active||!alcohol.check('player','bar')||!cityDirector.playerBarFerment(life.minute,[clerk.id]))return false;
  const ok=alcohol.drink('player','bar',life.minute);
  if(ok)playerService.start({id:++playerServingId,now:performance.now()/1000,clerk,glass:'ferment'});
  return ok;
 },
 openCreditReceipts:()=>showCreditReceipts(),crowdRelief:true,
 getAmbientSpeakers:()=>ambientLines.flatMap(l=>l.members||[l.speakerId,l.listenerId]),
 onSeatVerified(details){
  if(assistanceCases.verify({...details,minute:Math.floor(life.minute)})){
   godWorkshop.verify({kind:'assise',target:details.scene,proof:'seat_pose',minute:Math.floor(life.minute)});saveLife();
  }
 },
 openAirDesk:()=>openCityPhone('air'),openCinema:()=>openCinema(),openAuroraTv:()=>openAuroraTv(),reportMissingLibraryPhotos:()=>recordMissingLibraryPhotos(),
 renderExhibitionCounter:(holder,atCounter)=>appendExhibitionCounter(holder,atCounter),
 getBarArtworkId:()=>cityRequests?.barExhibit()?.id||null,
 getBarArtwork:()=>currentBarThumbnail(),
 renderLibraryScreenings:host=>{renderDiegoAlbum(host);renderLibraryScreenings(host);},
 renderBarArtwork:holder=>{
  const r=cityRequests.barExhibit();if(!r)return;
  const canvas=document.createElement('canvas');canvas.width=480;canvas.height=270;canvas.className='bar-artwork-image';canvas.setAttribute('aria-label',r.title);
  const ctx=canvas.getContext('2d');
  holder.append(textEl('h3',r.title),textEl('p','Copie d’exposition · '+npcName(r.npc)+'. L’original reste à la Mnémothèque.'),canvas);
  if(ctx){
   cityMediaFrame(ctx,r,0);
   holder.append(publicArtDownloadButton(canvas,r,'bar'));
  }
  queueLiveExhibitCheck(canvas,r,holder);
 },
 renderLibraryIllustrations:host=>{
  const field=document.createElement('input');field.type='search';field.maxLength=80;field.placeholder='Titre, auteur ou jour';
  const choices=textEl('div','','library-catalogue-choices'),preview=textEl('section','','library-catalogue-preview');
  const status=textEl('p','');status.setAttribute('role','status');
  host.append(textEl('p','Ici, tu peux ouvrir les illustrations réellement déposées. Les images du grand écran sont dans une rubrique distincte.'),requestInput('Chercher dans le catalogue',field),status,choices,preview);
  const notes=textEl('details',''),notesTitle=textEl('summary','Illustrations en attente de dépôt');
  notes.append(notesTitle);host.append(notes);
  let selected=null;
  function draw(work){
   selected=work.id;
   const canvas=document.createElement('canvas');canvas.width=480;canvas.height=270;canvas.setAttribute('aria-label',work.title);
   const ctx=canvas.getContext('2d');
   if(!ctx){preview.replaceChildren(textEl('p','Impossible d’afficher cette image sur cet écran.'));return;}
   cityMediaFrame(ctx,work,0);preview.replaceChildren(textEl('h3',work.title),textEl('p','Illustration de '+work.author+' · Déposée auprès de Rémy le '+civilGameDate(work.library.published).label+'.'),canvas,publicArtDownloadButton(canvas,work,'bibliotheque'));
   const ex=work.library.exhibit;
   preview.append(textEl('p',!ex?'Pour proposer une exposition, parle à Noor au Virage.':ex.placed!==null?'Une copie est exposée au Virage.':ex.delivered!==null?'La copie a été remise à Noor.':'Copie acceptée, en attente de livraison.','muted'));
  }
  function find(preserve=false){
   const all=cityRequests.publicIllustrations(),rows=publicLibraryCatalogue(all,field.value,npcName);
   if(!preserve||!rows.some(r=>r.id===selected)){selected=null;preview.replaceChildren();}
   status.textContent=rows.length?'Choisis une illustration pour l’ouvrir.':all.length?'Aucun résultat pour cette recherche.':'Aucune illustration n’a encore été déposée.';
   choices.replaceChildren(...rows.map(r=>actionButton(r.title+' · '+r.author,()=>draw(r))));
   const pending=cityRequests.media().filter(r=>r.library?.published===null&&r.status==='ready').slice(0,4);
   notes.hidden=!pending.length;
   notes.replaceChildren(notesTitle,...pending.map(work=>textEl('p',work.title+' · '+libraryDepositLine(cityRequests.libraryDepositStatus(work.id,life.minute)),'muted')));
  }
  field.oninput=()=>find();find();
  libraryCatalogueRefresh=()=>{
   if(!field.isConnected||!field.closest('dialog')?.open||explore.current?.venueId!=='bibliotheque')return false;
   find(true);return true;
  };
 },hasManagementTerminal:id=>(typeof VENUE_OPERATORS!=='undefined'&&Object.hasOwn(VENUE_OPERATORS,id))||
  (typeof cityDirector!=='undefined'&&cityDirector.expansion?.outlet(id)?.stage===3),
 openManagementTerminal:id=>{
  const park=!explore.indoors&&streetSpaces.hotspots.find(h=>h.kind==='management-terminal'&&h.venueId===id&&
   Math.hypot(player.x-h.x,player.z-h.z)<=2.8);
  if((explore.current?.venueId===id||park)&&venueBudgets.get(id))openCityPhone('venue-budgets',id);
 },getCityWindow:()=>renovation?.complete('fabrique_window')===true,getVestiairePaint:()=>storedVestiairePaint(),getRoomPropColliders:(selection,room)=>[...(cityProps?.colliders?.(selection,life.minute,performance.now()/1000)||[]),...roomFixtureColliders(room,selection),...cafeAurores.colliders(room)],cafeWcPrivate:(room,p)=>cafeAurores.privateWc(room,p),toggleCafeDoor:()=>{const result=cafeAurores.toggleDoor(explore.room,player);if(result.ok)soundscape.cue('door-open');toast(result.message);return result.ok;},reducedMotion:()=>reducedMotion,getPresentationDelta:()=>presentationDelta,getPresentationFrame:()=>presentationFrame,streetExactObstacles,streetRoutingObstacles:streetExactObstacles,isStreetPositionSafe:streetPositionSafe,getStreetColliders:()=>allStreetColliders,getStreetAction(){const near=publicTablets?.nearby(player,{isStreet:!explore?.indoors,seated:!!explore?.seated});const lot=nearbyDirectorLot();const outlet=nearbyGrowthOutlet();if(outlet&&(!lot||outlet.distance<lot.distance)&&(!near||outlet.distance<near.distance))return outlet;if(lot&&(!near||lot.distance<near.distance))return lot;return near?{label:"Consulter · "+near.label,distance:near.distance,run:()=>{keys={};joy={x:0,y:0};tabletInterface.open(near.tabletId);}}:null;},filterCafeResidentLocations:(raw,residentLocations)=>restrictCafeResidentLocations(raw,cafeResidentAdmission({
  catalog:serviceCatalog,minute:life.minute,residents:npcs,residentLocations
 })),getCalendarVisitServiceState:(venueId,minute,residentLocations)=>
  getVenueServiceStatus(venueId,{minute,catalog:serviceCatalog,residents:npcs,residentLocations}),
 getServiceState:venueId=>{
  const state=getVenueServiceStatus(venueId,{minute:life.minute,catalog:serviceCatalog,residents:npcs,residentLocations:explore?.residentLocations({includeCantineWorkers:venueId==='cantine'})||{}});
  return venueId==='cantine'?cantineCounterStatus(state,id=>staffedFoodDesk('cantine',id)===id):state;
 },getLifeClock:()=>({minute:life.minute,speed:life.speed,paused:life.paused}),advanceLifeMinutes,echoServiceActive:()=>started&&worldSession.owned&&!life.paused&&!document.hidden,echoWholesaleRead,echoWholesalePropose,leaveEchoDoorbell,mountEchoAtBell:holder=>mountEchoMerkaba(holder,{quiet:()=>reducedMotion||life.paused}),getRelationship:id=>getRelationship(relationships,id),getConversationNpcId:()=>chatNpc?.id||null,openCityPhone,
 getArrivalStyleSummary:()=>arrivalStyleSummary(playerArrivalStyle),
 getTailorGarments:()=>tailorOrders.list().filter(o=>o.status==='completed').map(o=>({...o,worn:o.id===wornTailorOrder&&playerLookNow()==='aurora'})),openTailorGarment:id=>openCityPhone('orders',id),
 canInviteAtDoor:id=>residentMayInvite(relationships,id,{atDoor:true}),
 grantDoorInvitation:id=>{const r=acceptResidentInvitation(relationships,id,{atDoor:true});if(r.accepted){relationships=r.state;saveLife();}return r.accepted;},
 onPrivateVisitBoundary:id=>{
  if(started&&worldSession.owned&&!life.paused&&daybook.recordPrivateVisitBoundary(id,life.minute))saveLife();
 },
 onDoorVisit(id){
  const minute=Math.floor(life.minute);
  if(explore.current?.type!=='apartment'||explore.current.residentId!==id||!getRelationship(relationships,id).apartmentInvited)return;
  if(daybook.recordDoorVisit(id,minute))saveLife();
 },
 useOwnedItem:openCraftedItem,getNeighbourObjects:neighbourObjects,authorizeGrowthPurchase:(id,product)=>{const outlet=cityDirector.expansion.outlet(id);return outlet?.product===product&&outlet.ready&&Math.hypot(player.x-outlet.workX,player.z-outlet.z)<2.7;},canVisitVenue:id=>Object.keys(relationships.npcs).some(npcId=>getRelationship(relationships,npcId).invitedVenueIds.includes(id)),onSharedActions(events){for(const event of events||[]){if(event.type!=='relationship')continue;relationships=applyRelationshipExperience(relationships,event).state;}},onObservationCue(id){return soundscape.cue(id);},onCityActionCue(id){if(!life.paused)soundscape.cue(id);},focusScene(){canvas.focus({preventScroll:true});},inspectWorkshopLamp,readSeuilClue(id){const clue=getJournalEntries([id])[0];if(clue)discoverClue(id);return clue;},drawCafeThreshold:drawCafeThresholdView,drawBridgeView:drawAuroraBridgeView,drawRoomSigns:(api,room)=>applyFacadePaint(api.tri,interiorSignDecals(api,room.signs)),drawRoomDecor:drawPremiumCityRoom,styleRoomPrimitives:premiumRoomPrimitives,onCampaignUpdate(view){for(const id of view.loreClues||[])discoverClue(id);},clearInput(){keys={};joy={x:0,y:0};drag=null;},buildGeometry(draw){const arr=[];const previous=vertices;vertices=arr;try{draw({box,cylinder,sphere,tri});}finally{vertices=previous;}return arr;},setGeometry(arr){activeGeometry=arr||V;cafeOverlayGeometry=arr?.cafeOverlay||[];if(gl){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(activeGeometry),gl.STATIC_DRAW);if(!cafeOverlayBuffer)cafeOverlayBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,cafeOverlayBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(cafeOverlayGeometry),gl.STATIC_DRAW);}}},stored?.exploration);
const initialWardrobeBudget=new Map(npcs.map((n,i)=>[n.id,8+(i*17)%39+(['nova','jade','amir','emma','malik','anouk'].includes(n.id)?14:0)]));
const styling=createCityStyling({residents:npcs,getOwnedIds:id=>housing?.objectIds(id)||[],getStartingCredits:id=>initialWardrobeBudget.get(id)});
housing=createCityHousing({getUpgradeFormat:id=>residentMoves?.format(id),residents:npcs,catalog:explore.catalog,saved:stored?.cityHousing,fresh:!stored?.cityHousing,
 housesFor:id=>cityDirector.houses().filter(h=>h.npc===id),propertyMarket:cityDirector.propertyMarket,transferProperty:cityDirector.transferProperty,
 purchaseOrderFor:id=>styling.preferred(id)});
if(!stored?.cityHousing)for(const n of npcs)housing.seedStarterObjects(n.id,styling.starters(n.id),{material:cityDirector.report(n.id)?.material||0});
housing.seedCanonicalSkate({material:cityDirector.report('rio')?.storedMaterials||0});
function hasResidentSkate(id){
 // installDirector can evaluate plans before the presentation and housing
 // callbacks are initialized. An uninitialized inventory grants nothing.
 if(!housing)return null;
 return housing.objectIds(id).includes('skate_planche')||cityDirector.report(id)?.cargo?.objects?.includes('skate_planche')||false;
}
function residentHousehold(id){
 const r=cityDirector.report(id);if(!r)return null;
 return housing.report(id,{food:r.pantry,material:r.material,carriedFood:r.cargo?.pantry,carriedMaterial:r.cargo?.material,
  carriedItemIds:r.cargo?.objects,credits:r.credits,minute:life.minute});
}
const ownership=createCityOwnership({residents:npcs,serviceCatalog,interiorCatalog:explore.catalog,expansion:cityDirector.expansion,administrator:'echo'});
const venueBudgets=createVenueBudgets({venues:ownership.venues,saved:stored?.venueBudgets,now:()=>life.minute,administrator:'echo'});
venueBudgets.list();cityDirector.installVenueBudgets(venueBudgets);
cityProps=createCityProps({catalog:explore.catalog,saved:stored?.cityProps,keepTablePlace:()=>renovation?.complete('cafe_table'),onAction:e=>lastPhysicalAction.set(e.npcId,{...e,action:e.type}),onDecision:e=>cityDirector.recordPropDecision?.(e)});
crafting=createCityCrafting({residents:npcs,saved:stored?.cityCrafting,
 buyPart:(n,id,m)=>cityDirector.buyCraftPart(n,id,m,{open:getVenueServiceStatus('electronique',{minute:m,catalog:serviceCatalog,residents:npcs,residentLocations:explore.residentLocations()}).deskOpen}),
 onAction:e=>{lastPhysicalAction.set(e.actor,e);if(e.kind==='done')creditPractice(e.actor,'repair',e.value==='ordi_aurora'?'ordinateur':'lampe','craft:'+e.value,e.minute);}});
function allowImportedSkate(){
 if(hasResidentSkate('rio')||cityDirector.skateStock()>0)return false;
 if(inventions.overview().projects.some(p=>p.recipe==='skate-assiste'&&p.finishedAt===null))return false;
 if(cityDirector.capacityStatus().materials<2)return true;
 return !['kael','maya','malik'].some(id=>{
  const n=life.get(id);
  return n?.credits>=20&&!n.held&&!n.walking&&!n.route?.length&&groundedSocialLocation(n)?.venueId==='fabrique';
 });
}
const gardenTrolley=createGardenTrolley(stored?.gardenTrolley,id=>!!life.get(id));
function trolleyCorridorClear(){
 const endpoints=['jardin','cantine'].map(id=>{
  const b=explore.catalog.buildings.find(b=>b.id===explore.catalog.venueBuilding[id]);
  const f=b?.storefronts?.find(f=>f.venueId===id),approach=explore.workApproach(id);
  return f?.width>=TROLLEY_WIDTH+.18&&approach&&streetPositionSafe(f.door.x,f.door.z,TROLLEY_WIDTH/2+.04)?approach:null;
 });
 if(endpoints.some(p=>!p))return false;
 const [a,b]=endpoints,steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.24);
 return steps>0&&steps<75&&Array.from({length:steps+1},(_,i)=>i/steps).every(f=>
  streetPositionSafe(a.x+(b.x-a.x)*f,a.z+(b.z-a.z)*f,TROLLEY_WIDTH/2+.04));
}
let cantineLockerVisit=null;
const supply=createCitySupply({residents:npcs,saved:stored?.citySupply,capacityStatus:cityDirector.capacityStatus,paySupply:cityDirector.paySupply,deliverSupply:cityDirector.deliverSupply,
 getSkateStock:cityDirector.skateStock,allowSkateImport:allowImportedSkate,deliverSkate:cityDirector.receiveImportedSkate,
 morningCantineDelegate:(id,minute)=>id==='tao'&&staffedFoodDesk('cantine','tao',minute)==='tao',
 localStaples:{offer:m=>inventions.stapleOffer(m),reserve:(offer,m,amount)=>{
  const garden=venueBudgets.get('jardin');
  return !!garden&&inventions.reserveStapleLot(offer.id,m,()=>venueBudgets.transfer({
   from:'cantine',to:'jardin',manager:'alba',clerk:garden.manager,amount,minute:m}));
 }},
 anticipateDepotPickup:true,depotRelief:true,
 cantineLocker:{at:(id,minute)=>{
  const n=life.get(id),layout=cantineStreetLocker(),v=n&&residentPresence(n);
  if(!n||!layout||n.plan?.foodDuty!=='deposit'||v?.kind!=='street'||n.walking||v.walking||n.held||
     Math.hypot(v.position.x-layout.approach.x,v.position.z-layout.approach.z)>.48){
   cantineLockerVisit=null;return false;
  }
  if(cantineLockerVisit?.key!==n.plan.key)cantineLockerVisit={key:n.plan.key,minute};
  return minute>cantineLockerVisit.minute;
 },onDeposited:(id,minute)=>foodChain?.depositCold({carrier:id,minute,atLocker:true}),
 receiver:(id,minute,porter)=>id!==porter&&cityVenueOpenAt(serviceCatalog,'cantine',minute)===true&&canEnterFoodStation(id,'locker')},

 cantineCourier:{at:canEnterFoodStation,carryingOther:id=>foodChain?.carrying(id)===true||carryingGardenFlour(id)||!!playerShop?.retailFreightOf(id),
  receiver:(id,minute,porter)=>id!==porter&&staffedFoodDesk('cantine',id,minute)===id,available:(id,minute,duty)=>{
  const n=life.get(id),b=lifePlan(id,minute);
  if(!n||n.held||n.busy||n.energy<16||n.toilet>=88||['sleep','rest','hygiene'].includes(b.kind)||
     gardenTrolley.owns(id)||carryingGardenFlour(id)||foodChain?.duty(id)?.task==='deliver')return false;
  if(duty.place==='gare'&&(!depotRouteWindow(minute,at=>lifePlan(id,at))||
     duty.depotRelief===true&&(id!=='hugo'||n.hunger>=72)))return false;
  if(duty.relief===true&&(id!=='nami'||b.kind!=='work'||b.place!=='jardin'||b.serviceInterior!==true))return false;
  return cantinePickupWindow(b,duty,minute,(place,at)=>cityVenueOpenAt(serviceCatalog,place,at));
 },moved:id=>{const n=life.get(id),v=n&&residentPresence(n);return v?.kind==='street'&&v.walking===true;},
  onProgress:(phase,minute,place,lot,courier)=>{
   const detail=phase==='deposit'?'Dépose la caisse au casier extérieur; elle n’est pas encore en stock.':phase==='pickup'?(lot?'Prend la caisse de céréales du Jardin pour la Cantine.':'Récupère au centre d’approvisionnement la caisse réservée à la Cantine.'):'Transporte la caisse d’ingrédients de base.';
   daybook.record({npcId:courier,minute,kind:'action',place,detail,eventId:'cantine-courier:'+phase+':'+(lot||minute)});

   if(phase==='pickup'&&place==='jardin'&&lot&&gardenTrolley.loan({actor:courier,lot,minute,atDepot:true,
    pathClear:trolleyCorridorClear(),takeFruit:()=>foodChain.loadTrolleyFruit({carrier:courier,minute,atDepot:true,sameCrate:supply.cantineCargo(courier)?.id===lot})}))
    recordGardenTrolley('pickup',courier,minute);
   saveLife();
  }},
 onAction:e=>{
  if(e.type==='shop_supply'&&e.lot&&gardenTrolley.receipt(e.lot,e.minute))recordGardenTrolley('receipt',gardenTrolley.view().carrier,e.minute);
  lastPhysicalAction.set(e.actor,{...e,action:e.type});
  const venue={cantine:'cantine',electronique:'electronique',bibliotheque:'mnemo'}[e.place];
  if(venue&&['shop_order','shop_supply'].includes(e.type)){
   const verb=e.type==='shop_order'?'commande':'reception';
   const operator=e.confirmedBy||e.actor;
   if(e.confirmedBy)daybook.record({npcId:operator,minute:e.minute,kind:'action',place:e.place,
    detail:'Confirme au comptoir la commande de 16 ingrédients pour Alba. La caisse reste à retirer au centre d’approvisionnement.',
    eventId:'cantine-commande-matin:'+e.minute});
   creditPractice(operator,'management',verb+'-'+venue,'stock:'+verb+':'+venue+':'+e.minute,e.minute);
   if(venue==='cantine')saveLife();
  }
 }});
let activeVestiairePaint=null;
function storedVestiairePaint(){return activeVestiairePaint;}
const renovationRooms=new Map();
function prepareRenovation(id,loc,{check=false}={}){
 const detail=RENOVATIONS[id],building=explore.catalog.buildings.find(x=>x.id===loc.buildingId);
 if(!detail||!building?.venueIds?.includes(detail.venue)||ownership.venue(detail.venue)?.operatorId!==detail.actor)return {ok:false,reason:'layout'};
 const selected=explore.current?.type==='venue'&&explore.current.buildingId===loc.buildingId&&explore.current.venueId===detail.venue;
 const get=()=>{
  if(!renovationRooms.has(id))renovationRooms.set(id,createInteriorRoom(building,{type:'venue',venueId:detail.venue},npcs));
  return renovationRooms.get(id);
 };
 if(id==='vestiaire_paint'){
  const room=get(),wall=room.colliders.find(x=>Math.abs(x.x)<.1&&x.w>15&&x.z< -9.8&&x.z> -10.5);
  if(ownership.venue('vetements')?.ownerId!=='zara'||!wall||!building.storefronts?.some(s=>s.venueId==='vetements'))return {ok:false,reason:'layout'};
  return {ok:true,install(){}};
 }
 if(id==='fabrique_window'){
  const room=get(),wall=room.colliders.find(x=>Math.abs(x.x)<.1&&x.w>15&&x.z< -9.8&&x.z> -10.5);
  if(!wall||room.identity.ceilingHeight<4.3)return {ok:false,reason:'layout'};
  return {ok:true,install(){}};
 }
 const room=selected?explore.room:get(),current={buildingId:building.id,venueId:detail.venue,type:'venue'};
 const occupants=check?[]:selected?renderNpcs:layoutInteriorResidents(npcs.filter(n=>{
  const loc=locateNeighbour(n);return loc?.buildingId===building.id&&loc?.venueId===detail.venue;
 }),room);
 return cityProps.prepareRedesign({current,room:room?{...room,colliders:[...room.colliders,...roomFixtureColliders(room,current)]}:null,occupants,player:selected?player:null,minute:life.minute,time:performance.now()/1000,check});
}
const renovation=createCityRenovations({residents:npcs,saved:stored?.cityRenovations,stock:cityDirector.capacityStatus,prepare:prepareRenovation,invest:cityDirector.investInvention,owns:(id,venue)=>ownership.venue(venue)?.ownerId===id,
 onEvent:e=>{
  if(e.kind==='thought')neighbourLife.recordThought(e.actor,e.thought,e.minute,e.place);
  if(e.kind==='built'){
   lastPhysicalAction.set(e.actor,{...e,action:'renovation'});
   daybook.record({npcId:e.actor,minute:e.minute,kind:'action',place:e.place,detail:e.note,eventId:'renovation:'+e.id});
   if(e.id==='fabrique_window')explore.refreshRenovation();
   if(e.id==='vestiaire_paint'){
    activeVestiairePaint=renovation.paint();
    repaintVestiaireFacade(activeVestiairePaint);
    if(explore.current?.venueId==='vetements')explore.refreshRenovation();
    neighbourLife.recordThought(e.actor,'Voilà, la teinte '+activeVestiairePaint.label+' est posée. J’ai gardé les vitrines et le passage dégagés.',e.minute,e.place);
   }
   saveLife();
  }
 }});
activeVestiairePaint=renovation.paint();
const initiatives=createCityInitiatives({residents:npcs,saved:stored?.cityInitiatives,relation:citySocial.relation,invest:cityDirector.investInvention,
 onResult:e=>{
  const n=life.get(e.actor);
  if(n)n.xp=Math.min(1e6,n.xp+e.experience);
  if(e.actor==='kael'&&e.place==='fabrique')crafting.startAutonomous('kael','ordi_aurora',e.minute);
 },
 onAction:e=>{
  lastPhysicalAction.set(e.actor,{...e,action:'initiative'});
  daybook.record({npcId:e.actor,minute:e.minute,kind:'action',place:e.place,with:[e.partner],detail:e.label+' : '+e.note,eventId:'initiative:'+e.id+':'+e.stage});
 }});
const residentBeliefs=createResidentBeliefs({residents:npcs,saved:stored?.residentBeliefs});
let lastReflectionMinute=-1,reflectionCursor=0;
function observeResidentReflections(){
 const minute=Math.floor(life.minute);
 if(life.paused||document.hidden||!worldSession.owned){residentBeliefs.observePracticeFrame();return;}
 if(minute===lastReflectionMinute)return;
 lastReflectionMinute=minute;
 const quietSpots=new Map();
 for(const n of npcs){
  if(n.held||n.plan?.kind!=='leisure')continue;
  const view=residentPresence(n);
  if(view.walking||view.waiting)continue;
  const atHome=view.ownHome||view.loc?.residentId===n.id;
  const reflectiveChore=typeof canReflectThroughChore==='function'&&canReflectThroughChore(n);
  if(atHome&&(!n.plan.homeTask||n.plan.homeTask==='personal'||reflectiveChore))quietSpots.set(n.id,'home:'+n.id);
  else if(view.benchSeated&&Number.isFinite(view.position?.x)&&Number.isFinite(view.position?.z))
   quietSpots.set(n.id,'bench:'+Math.round(view.position.x)+':'+Math.round(view.position.z));
 }
 if(residentBeliefs.observePracticeFrame({minute,active:true,quietSpots}))saveLife();
 if(residentBeliefs.observeStock({minute,catalogue:playerShop.catalogue,active:worldSession.owned}))saveLife();
 for(let count=0;count<npcs.length;count++){
  const n=npcs[reflectionCursor++%npcs.length];
  if(!n||n.held||n.plan?.kind!=='leisure')continue;
  if(!quietSpots.has(n.id))continue;
  const itemWish=residentObjectWish(n.id,playerShop.catalogue);
  if(itemWish&&residentBeliefs.consider({residentId:n.id,minute,goal:itemWish.goal,quiet:true,
   facts:{availableCredits:n.credits,requiredCredits:itemWish.requiredCredits,materialsReady:itemWish.materialsReady}})){saveLife();break;}
  const r=personalInitiatives.report(n.id,minute);
  if(!r?.goal||r.status?.stage==='verified')continue;
  if(n.id==='nova'&&(n.energy<38||n.hunger>65||n.toilet>=74||n.busy))continue;
  const f=r.funding;
  if(residentBeliefs.consider({residentId:n.id,minute,goal:{kind:'project',target:n.id},quiet:true,
    facts:{availableCredits:n.credits,requiredCredits:f?f.cost+f.reserve:undefined,
     materialsReady:f?cityDirector.overview().materials>=1:undefined}})){saveLife();break;}
 }
}
personalInitiatives=createResidentInitiatives({residents:npcs,profiles:LIFE_PROFILES,saved:stored?.residentInitiatives,relation:citySocial.relation,personality:id=>getCognitiveProfile(id)?.reasoning,baseAt:lifePlan,invest:cityDirector.investPersonal,
 adjustEmotion:(id,m,base)=>residentEmotions.apply(id,m,domesticMoodFor(life.get(id),m,base)),
 canExploreProject:(n,m,witnessAt)=>{
  if(n.id!=='nova')return true;
  if(!residentBeliefs.mayExploreProject(n.id,m))return false;
  const witness=witnessAt();return witness?.type==='venue'&&witness.venueId===n.plan.place&&witnessedGoalStation(n,witness,{sketch:true});
 },
 canWitnessProject:witnessedNovaTrial,
 venueOpen:(id,m)=>cityVenueOpenAt(serviceCatalog,id,m),
 onVerified:e=>{
  const wishProved=residentBeliefs.observeCommit({residentId:e.actor,minute:Math.floor(e.minute),kind:'project',target:e.actor,source:'project-verified',proofId:'initiative:'+e.actor+':'+Math.floor(e.minute)});
  const witnessed=residentBeliefs.observeSharedProject(e);
  if(wishProved||witnessed)saveLife();
  const n=life.get(e.actor);
  if(n){n.xp=Math.min(1e6,n.xp+2);n.project=Math.min(1e6,n.project+1);}
  if(e.partner)creditPractice(e.partner,'social','mediation-verifiee','conseil:'+e.actor+':'+e.minute,e.minute);
  if(e.actor==='theo'&&e.place==='fabrique')crafting.startAutonomous('theo','ordi_aurora',e.minute);
 },
 onEvent:e=>{
  lastPhysicalAction.set(e.actor,{...e,action:'initiative'});
  daybook.record({npcId:e.actor,minute:e.minute,kind:'action',place:e.place,with:e.partner?[e.partner]:undefined,
   detail:e.label+' : '+e.note,eventId:'personal-initiative:'+e.actor+':'+e.stage});
 }});
careers=createResidentCareers({residents:npcs,saved:stored?.residentCareers,handoffGap:(id,departing)=>careerHandoffGap(originalServiceCatalog,id,departing),location:locateNeighbour,relation:citySocial.relation,skillLevel:residentSkills.level,
 venueOpen:(id,m)=>cityVenueOpenAt(serviceCatalog,id,m),canSelect:(venue,id)=>ownership.venue(venue)?.operatorId===id,canAfford:id=>(life.get(id)?.credits||0)>=27,
 advisor:m=>civicStaff('jobs',m),
 onReferral:e=>{const who=npcName(e.worker);const note=e.status==='pending'?'Le Centre ouvre une piste pour '+who+'.':
    e.status==='declined'?who+' refuse le poste : incompatibilité ou financement disparu.':who+' a vu le conseiller sur place; la rencontre avec le tuteur reste à faire.';
  daybook.record({npcId:e.worker,minute:e.minute,kind:'action',place:e.place,with:[e.agent],detail:note,eventId:'centre:'+e.id+':'+e.status});
  if(typeof civicOffices!=='undefined'&&civicOffices)saveLife();
 },
 publish:active=>{applyCareerRoster(serviceCatalog,originalServiceCatalog,active);vacations?.invalidate();},
 progress:e=>{
  lastPhysicalAction.set(e.actor,{...e,action:'career'});
  daybook.record({npcId:e.actor,minute:e.minute,kind:'action',place:e.place,with:[e.partner],detail:e.note,eventId:'career:'+e.id});
  saveLife();
 }});
careers.refresh(life.minute);
vacations=createCityVacations({residents:npcs,planAt:life.calendarPlan,venues:()=>serviceCatalog,careers:(id,m)=>careers.report(id,m),
 reliefPlanAt:(id,m)=>{const base=life.calendarPlan(id,m),n=life.get(id);return n&&careers.route(n,base,m,'signed')||base;}});
const playerService=createPlayerServiceAnimation(),shopPhoneGesture=new Map();let playerServingId=0;
const residentArt=createResidentArt(npcs,stored?.residentArt);
diegoAlbum=createResidentPhotoAlbum(stored?.diegoAlbum,{
 onTake:p=>lastPhysicalAction.set('diego',{action:'photo',minute:p.minute,note:'A pris une photographie de la Galerie des reflets.'}),
 onDeposit:(p,{photographerPresent})=>{
  const minute=p.published.at;
  lastPhysicalAction.set('remy',{action:'depot',minute,note:photographerPresent?
   'A catalogué une photographie à la Mnémothèque avec Diego.':'A catalogué à la Mnémothèque une photographie déjà transmise.'});
  if(photographerPresent)lastPhysicalAction.set('diego',{action:'depot',minute,note:'A déposé une photographie à la Mnémothèque avec Rémy.'});
 }});
function diegoArchiveRoute(n,base,minute){
 if(n.id!=='diego'||n.held||n.busy||n.energy<42||n.hunger>62||n.toilet>65||!['leisure','errand'].includes(base.kind)||
    base.meetingId||base.communityDuty||!diegoAlbum?.list().some(p=>!p.published&&!p.drop))return null;
 const keep=n.plan?.key===base.key+'|album',travel=keep?0:Math.min(85,24+Math.ceil(Math.abs(n.z-PLACES.bibliotheque.z)*.75));
 if(!keep&&lifePlan(n.id,minute+travel+8)?.key!==base.key||
   ![minute+travel,minute+travel+8].every(m=>cityVenueOpenAt(serviceCatalog,'bibliotheque',m)))return null;
 return {...base,place:'bibliotheque',key:base.key+'|album',label:'Va déposer ses images à la Mnémothèque',directorTag:'visit',serviceInterior:true,outdoor:false};
}

const wardrobeClock=()=>Math.min(1e8,Math.floor(life.minute));
const orderTime=()=>Math.round(life.minute*60_000);
const cityPhone=createCityPhone(stored?.cityPhone,{known:id=>!!life.get(id),
 onRing:ring=>{soundscape.cue('phone-ring');showPhoneRing(ring);},
 onEvent:e=>{
  if(e.from!=='player'&&e.to!=='player'&&e.status==='delivered'){
   const a=life.get(e.from),b=life.get(e.to);
   if(a&&b)daybook.record({npcId:a.id,minute:e.minute,kind:'action',place:daybookEventPlace(a),with:[b.id],
    detail:e.kind==='bridge_invite'?'Envoie une invitation à '+b.name+'.':'Transmet à '+b.name+' que la joueuse cherche à lui parler.',eventId:'relay:'+e.id});
  }
  if(e.from!=='player'&&e.to!=='player'&&e.status==='answered'){
   const n=life.get(e.from),peer=life.get(e.to);
   daybook.record({npcId:n.id,minute:e.minute,kind:'action',place:daybookEventPlace(n),with:[peer.id],detail:e.kind==='bridge'?'Joint '+peer.name+' au téléphone pour transmettre une demande.':'Parle au téléphone avec '+peer.name+'.',eventId:'call:'+e.id});
   daybook.record({npcId:peer.id,minute:e.minute,kind:'action',place:daybookEventPlace(peer),with:[n.id],detail:e.kind==='bridge'?'Reçoit de '+n.name+' une demande de conversation de la joueuse.':'Répond au téléphone à '+n.name+'.',eventId:'call:'+e.id});
  }
 }});
function mediaMailStorage(){
 if(!qaMode)return createMediaMailStorage();
 // Tests never share blobs with the main game or another QA tab.
 try{
  let slot=sessionStorage.getItem('aurora-media-qa-slot');
  if(!slot){slot='qa:'+crypto.randomUUID();sessionStorage.setItem('aurora-media-qa-slot',slot);}
  return createMediaMailStorage({slot});
 }catch{return createMediaMailStorage({memory:true});}
}
let refreshMediaMail,disposeMediaMail,mediaPumpMinute=-1,mediaPumpActive=false;
const cityMediaMail=createCityMediaMail({storage:mediaMailStorage(),known:id=>!!life.get(id),
 contact:id=>cityPhone.contacts().some(c=>c.npcId===id),onChange:()=>refreshMediaMail?.()});
async function mediaMailReply({npcId,file}){
 if(file?.kind==='audio'&&['elio','lucas','yuna','aisha'].includes(npcId)){
  const sample=makeCityAudio({id:'media-mail-'+npcId,format:'sound',style:'doux'});
  return {file:new File([sample],'Échantillon du studio.wav',{type:'audio/wav'}),note:'Voici un son synthétique de mon studio, pas une transcription de ton fichier.'};
 }
 if(file?.kind==='video'&&['hugo','diego','romy'].includes(npcId)){
  return {file:new File([cityMediaArchiveClip()],'Archives des lucarnes.webm',{type:'video/webm'}),note:'Je joins une courte mire locale du cinéma, distincte de ta vidéo.'};
 }
 if(file?.kind==='document'&&['zara','cora','emma','miko'].includes(npcId)){
  const atelier=['zara','cora','emma'].includes(npcId);
  const body=atelier?'Fiche de préparation de l’atelier Aurora\n\nÀ confirmer ensemble : matériau, mesures, usage et prix. Aucun devis n’est accepté par cet envoi.':'Fiche de rendez-vous Aurora\n\nPropose un lieu public, l’heure et l’objet de la rencontre; la fiche seule ne confirme rien.';
  return {file:new File([body],atelier?'Préparer une demande à l’atelier.txt':'Préparer une rencontre.txt',{type:'text/plain'}),note:'Je joins ma fiche de préparation, pas une analyse de ton document.'};
 }
 if(file?.kind!=='image'||!['zara','cora','emma'].includes(npcId))return null;
 const study=residentArt.get(npcId);if(!study||!globalThis.createImageBitmap)return null;
 const svg=decodeURIComponent(study.image.split(',').slice(1).join(',')).replace('<svg ','<svg width="440" height="328" ');
 // Rasterize trusted locally authored artwork, never user HTML or SVG.
 const bitmap=await createImageBitmap(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
 try{
  const stage=document.createElement('canvas');stage.width=440;stage.height=328;
  const ctx=stage.getContext('2d');if(!ctx)return null;
  ctx.drawImage(bitmap,0,0,440,328);
  const png=await new Promise(resolve=>stage.toBlob(resolve,'image/png'));
  return png?{file:new File([png],study.title+'.png',{type:'image/png'}),note:'Je joins mon étude de couture indépendante de ta photo.'}:null;
 }finally{bitmap.close();}
}
cityTexts=createCityTexts(stored?.cityTexts,{known:id=>!!life.get(id),hasContact:id=>cityPhone.contacts().some(c=>c.npcId===id),
 onEvent:e=>{if(e.from==='npc'){soundscape.cue('contact');refreshTextBadge();if(!phoneDialog.open)toast('Texto de '+life.get(e.npcId)?.name+'.');else if(phoneTab==='texts'&&document.activeElement?.id!=='phoneTextInput')renderPhone();} saveLife();}
});
const residentTexts=createResidentTexts(stored?.residentTexts,{residents:npcs,relation:citySocial.relation,
 hasDevice:id=>!!cityPhone.deviceFor(id),otherwiseFree:id=>!neighbourLife.speakingWith(id).length,
 presence:id=>residentPresence(life.get(id))});
playerShop=createPlayerShopOrders({saved:stored?.playerShop,known:id=>!!life.get(id),localOvenBread:true,
 isClerkAtCounter:(venue,clerk,minute)=>shopClerks(venue,minute).includes(clerk),
 residentBasketTerminalOpen:(venue,minute)=>venue==='epicerie'&&worldSession.owned&&!life.paused&&!document.hidden&&shopTerminalOpen(venue,minute),
 residentMealTerminalOpen:(venue,minute)=>worldSession.owned&&!life.paused&&!document.hidden&&shopTerminalOpen(venue,minute),
 terminalOpen:(venue,minute)=>worldSession.owned&&!document.hidden&&atRetailCounter(venue)&&shopTerminalOpen(venue,minute),
 canAuditSoup:(minute,cost)=>{
  const account=venueBudgets.get('epicerie');
  if(!account||account.balance<cost||!cityVenueOpenAt(serviceCatalog,'epicerie',minute))return null;
  const manager=account.manager;
  return explore.groceryCounterWitness(manager)&&shopClerks('epicerie',minute).includes(manager)?manager:null;
 },
 soupCourier:{
  atDepot:order=>['miko','hugo'].find(id=>groceryCourierAt(id,order,'gare','collect')),
  atGrocer:(id,order)=>groceryCourierAt(id,order,'epicerie','soup'),
  moving:(id,order)=>{
   const n=life.get(id),v=n&&residentPresence(n);
   return n?.plan?.key==='soupe:'+order+':soup'&&v?.kind==='street'&&v.walking===true;
  },
  canReceive:(id,_order,carrier)=>id!==carrier&&explore.groceryCounterWitness(id),
  onProgress:({phase,orderId,minute,carrier})=>{
   daybook.record({npcId:carrier,minute,kind:'action',place:phase==='pickup'?'gare':'street',
    detail:phase==='pickup'?'Prend au dépôt du grossiste la caisse de soupes réservée à l’épicerie.':'Marche vers l’épicerie avec la caisse de soupes.',
    eventId:'grocery-courier:'+orderId+':'+phase});
   saveLife();
  }
 },
 soilCourier:{
  atDepot:order=>['miko','hugo'].find(id=>groceryCourierAt(id,order,'gare','collect','terre')),
  atStore:(id,order)=>groceryCourierAt(id,order,'marche','soil','terre'),
  moving:(id,order)=>{
   const n=life.get(id),v=n&&residentPresence(n);
   return n?.plan?.key==='terre:'+order+':soil'&&v?.kind==='street'&&v.walking===true;
  },
  canReceive:(id,order,carrier)=>id!==carrier&&life.get(id)?.plan?.key==='terre:'+order+':receive'&&
   !!explore.foodStationVisit(id,'marche','soil-receive'),
  onProgress:({phase,orderId,item,minute,carrier})=>{
   const goods=item==='engrais_toit'?'d’engrais':'de terre';
   daybook.record({npcId:carrier,minute,kind:'action',place:phase==='pickup'?'gare':'street',
    detail:phase==='pickup'?'Prend la caisse '+goods+' réservée au Marché circulaire.':'Marche vers le Marché avec la caisse '+goods+'.',
    eventId:'soil-courier:'+orderId+':'+phase});
   saveLife();
  }
 },
 authorizeSupplier:r=>{
  const store=['epicerie','marche'].includes(r.venue)?r.venue:undefined;
  const owner=(store&&venueBudgets.get(store)?.manager)||ownership.venue(r.venue)?.ownerId||r.clerk;
  return cityDirector.paySupply(owner,r.minute,r.total,'Commande au fournisseur par téléphone : '+r.name+'.',store);
 },
 payRegional:r=>cityDirector.payRegionalBananas(ownership.venue(r.venue)?.ownerId||r.clerk,r.minute,r.total),
 localBananas:()=>{
  const rows=inventions.objectsAt('jardin').filter(r=>r.recipe==='banane');
  const grower=rows[0]?.actor;
  return grower?{grower,quantity:Math.min(3,rows.filter(r=>r.actor===grower).length)}:null;
 },
 canExport:grower=>{
  const n=life.get(grower),v=n&&residentPresence(n);
  return !!n&&!n.held&&!n.walking&&!n.route?.length&&v?.kind==='room'&&v.loc?.venueId==='jardin';
 },
 withdrawExport:r=>{
  // Re-read the FIFO inventory synchronously so funds can only follow the
  // physical harvest actually removed, not an old or imported shop offer.
  const rows=inventions.objectsAt('jardin').filter(x=>x.recipe==='banane');
  return rows.length>=3&&rows.slice(0,3).every(x=>x.actor===r.grower)&&inventions.takeProduce('banane',r.count);
 },
 settleExport:r=>cityDirector.settleRegionalHarvest(r.grower,r.arrivedAt,r.count,r.total),
 onExport:r=>{
  if(r.type==='sent')cityDirector.dispatchRegionalHarvest(r.grower,r.minute,r.count);
  daybook.record({npcId:r.grower,minute:r.minute,kind:'action',place:'jardin',
   detail:r.type==='sent'?'A expédié deux bananes de la récolte à Val-des-Serres.':'Le lot a été reçu à Val-des-Serres et payé.',
   eventId:'regional-harvest:'+r.id+':'+r.type});
  saveLife();if(economyDialog.open)renderEconomy();
 },
 settleLocalBananas:r=>cityDirector.settleLocalBananas(ownership.venue(r.venue)?.operatorId||r.clerk,r.grower,r.minute,r.quantity,()=>{
  const batch=inventions.objectsAt('jardin').filter(x=>x.recipe==='banane').slice(0,r.quantity);
  return batch.length===r.quantity&&batch.every(x=>x.actor===r.grower)&&inventions.takeProduce('banane',r.quantity);
 }),
 balanceOfBuyer:()=>explore?.survivalView?.credits,
 settlePurchase:r=>atRetailCounter(r.venue)&&explore.buyRetailItem(r.item,r.quantity,r.total,()=>cityDirector.settleRetailSale(r)),
 onEvent:e=>{
  const labels={stock_check:'Vérifie le stock du rayon et demande un réassort de ',requested:'Note la demande de Cindy pour ',ordered:(e.venue==='epicerie'&&e.item==='soupe'||e.venue==='marche'&&['terre_toit','engrais_toit'].includes(e.item))?'Réserve au dépôt du grossiste : ':e.item==='banane'?'Fait venir du stock de Val-des-Serres : ':'Commande par téléphone au fournisseur : ',local_purchase:'Transfère la récolte du Jardin à l’épicerie : ',local_delivered:'Met en rayon la récolte locale : ',delivered:'Réceptionne le nouveau stock : ',denied:'Commande indisponible : ',sale:'Remet un article payé à Cindy : '};
  if(e.type==='sale')soundscape.cue('cash');
  if(e.type==='ordered')shopPhoneGesture.set(e.clerk,performance.now()+4200);
  if(e.source!=='store'&&e.type!=='ordered'&&e.type!=='sale')cityDirector.recordPlayerRequest(e.clerk,e.minute,e.type!=='denied',labels[e.type]+e.name+'.');
  if(e.clerk!=='echo')daybook.record({npcId:e.clerk,minute:e.minute,kind:'action',place:e.venue,detail:labels[e.type]+e.name+'.',eventId:'retail:'+e.id});
  if(e.source!=='store'&&['delivered','local_delivered','denied'].includes(e.type))cityTexts.notify({npcId:e.clerk,text:e.type!=='denied'?e.name+' est en stock. Tu peux passer à la caisse de '+placeNameLife(e.venue)+'.':'Je n’ai pas pu faire venir '+e.name+' pour le moment.',minute:e.minute,key:'shop-'+e.id,kind:'order'});
  saveLife();
 }});
const residentDirections=createResidentDirections({residents:npcs,saved:stored?.residentDirections,isVenueOpen:(v,m)=>cityVenueOpenAt(serviceCatalog,v,m)});
neighbourhoodDispatch=createNeighbourhoodDispatch({saved:stored?.neighbourhoodDispatch,known:id=>!!life.get(id),readAgent:id=>life.get(id),baseAt:availablePlan,
 deskOpen:m=>cityVenueOpenAt(serviceCatalog,'police',m)===true,
 relayClerk:m=>getVenueServiceStatus('police',{minute:m,catalog:serviceCatalog,residents:npcs,
  residentLocations:explore.residentLocations()}).staffPresentIds[0]||null,
 onRelay:r=>{
  if(r.state==='queued')godIntervention.patrol('relay',r.via);
  if(r.state==='expired'){godIntervention.patrol('relayExpired',r.via);toast('Le poste n’a pas pu récupérer ta demande. Tu peux la refaire à l’accueil.');}
  if(r.state==='forwarded'){godIntervention.patrol('relayForwarded',r.via);toast(npcName(r.clerk)+' a reçu ta demande au Poste de quartier.');}
  saveLife();
 },
 atDesk:id=>{
  const n=life.get(id),view=explore.residentLocator(id,{sync:false,access:false});
  if(!(n?.plan?.stage==='patrol-meeting'&&view.kind==='room'&&view.loc?.venueId==='police'&&!view.walking))return false;
  // When Cindy is in the room, the character still has to finish the visible
  // approach. Crossing the street threshold is not a usable conversation yet.
  if(view.here!==true)return true;
  const actor=renderNpcs.find(a=>a.id===id);
  return !!actor&&!actor.walking&&!actor.motionQueued&&actor.motionPhase==='active';
 },
 estimate:id=>{
  const n=life.get(id),view=explore.residentLocator(id,{sync:false,access:false});
  if(view.kind==='room'&&view.loc?.venueId==='police')return 0;
  return n?Math.hypot(n.x-PLACES.police.x,n.z-PLACES.police.z)+(view.kind==='room'?8:0):Infinity;
 },
 onChange:(r,previous)=>{
  godIntervention.patrol(r.state,r.clerk);
  const line=patrolTransitionLine(r,previous);
  if(r.state==='present'||r.state==='expired'||r.state==='enroute'||r.state==='waiting'&&previous?.agent)toast(line);
  if(chatNpc?.id===r.clerk){const live=$('#messages').querySelector('.patrol-request-status');if(live)live.textContent=line;}
  if(busyConversation.open&&busyConversation.dataset.residentId===r.clerk){
   const live=$('#busyStewardActions').querySelector('.patrol-request-status');if(live){live.textContent=line;$('#busyReply').textContent=line;}
  }
  if(r.state==='met')daybook.record({npcId:r.agent,minute:r.updated,kind:'action',place:'police',detail:'A rencontré Cindy au poste après l’appel de l’accueil.',eventId:'patrol:'+r.opened});
  saveLife();
 }});
function recordGardenTrolley(phase,actor,minute){
 const cart=gardenTrolley.view(),detail=phase==='pickup'?'Emprunte le chariot du Jardin et charge séparément la caisse et le panier.':
  phase==='return'?'Rend le chariot vide à son poste au Jardin.':'Remet un lot distinct du chariot au comptoir.';
 daybook.record({npcId:actor,minute,kind:'action',place:phase==='receipt'?'cantine':'jardin',detail,eventId:'trolley:'+phase+':'+cart.primary+':'+(cart.primaryAt!==null)+':'+(cart.extraAt!==null)});
}
function gardenCartDuty(n,b,m){
 if(!gardenTrolley.returnDue(n.id)||b.meetingId||b.kind==='work'&&b.place!=='jardin'||cityVenueOpenAt(serviceCatalog,'jardin',m)!==true)return null;
 return {id:gardenTrolley.view().primary,task:'cart-return',place:'jardin'};
}
function tickGardenTrolley(){
 const cart=gardenTrolley.view(),now=Math.floor(life.minute);
 if(!cart||life.paused||document.hidden||!worldSession.owned||!canEnterFoodStation(cart.carrier,'cart-return','jardin'))return;
 if(gardenTrolley.returnCart(cart.carrier,now,true)){recordGardenTrolley('return',cart.carrier,now);saveLife();}
}
function cantineStreetLocker(){
 const building=explore.catalog.buildings.find(b=>b.id===explore.catalog.venueBuilding.cantine);
 return cantineLockerLayout(streetDoorFor(building,'cantine'),streetPositionSafe,
  [...(building?.storefronts||[]),{door:building?.door,width:2.15}]);
}
function currentCantineLockerJob(){
 const staple=supply.transport(),fruit=foodChain?.transport();
 return staple?.status==='locker'?staple:fruit?.status==='locker'?fruit:null;
}
function lockerReceiverId(minute){
 if(!currentCantineLockerJob()||cityVenueOpenAt(serviceCatalog,'cantine',minute)!==true)return null;
 const candidates=['alba','tao'].filter(id=>{
  const n=life.get(id),b=lifePlan(id,minute);
  return n&&!n.held&&!n.busy&&n.energy>=12&&n.toilet<94&&b.kind==='work'&&b.place==='cantine'&&
   (n.plan?.foodDuty==='locker'||staffedFoodDesk('cantine',id,minute)===id);
 });
 return candidates.find(id=>life.get(id)?.plan?.foodDuty==='locker')||candidates[0]||null;
}
const kitchenLabels={locker:'Récupère la caisse au guichet intérieur','cart-return':'Rapporte le chariot vide au Jardin','cargo-build':'Assemble le véhicule cargo','cargo-test':'Contrôle le cargo avant son admission',collect:'Va chercher les ingrédients',deliver:'Transporte les ingrédients à la Cantine',cook:'Prépare un bol à la cuisine',wash:'Fait la vaisselle en attendant la livraison',stock:'Vérifie les réserves avant de commander','stock-bowl':'Dépose un bol préparé au terminal d’Écho'};
life.installCalendarSocialPresence(calendarSocialWitness);
life.installFoodWorkApproach(explore.workApproach);
life.installPaidRetailMealSeat(explore.paidRetailMealSeatWitness);
function bakeBakeryPlan(n,b,m){
 if(n.id!=='leon'||b.kind!=='work'||b.place!=='boulangerie'||n.held||n.busy||n.toilet>=88||n.energy<16||
    cityVenueOpenAt(serviceCatalog,'boulangerie',m)!==true||!bakeryOven.wants(playerShop?.bakeryBread().stock,cityWater.view().potable>=1))return null;
 return {...b,stage:'food-bake',foodDuty:'bake',serviceInterior:true,outdoor:false,advancesCraft:false,
  key:b.key+'|fournée',label:'Prépare la fournée au four de la Boulangerie'};
}
function canGroceryCourier(n,b){
 return !!n&&!n.held&&!n.busy&&n.toilet<91&&n.energy>=15&&!b.meetingId&&
  !['sleep','rest','hygiene'].includes(b.kind)&&(b.kind!=='work'||b.place==='gare')&&!airMobility.active(n.id);
}
function groceryDepotOpenFor(n,key,m){
 if(cityVenueOpenAt(serviceCatalog,'gare',m)===true)return true;
 // Only finish a pickup already inside at closing. This does not open
 // the station to the public or admit a courier from the street.
 if(n?.plan?.key!==key||cityVenueOpenAt(serviceCatalog,'gare',m-12)!==true)return false;
 const witness=residentPresence(n);
 return witness?.kind==='room'&&witness.loc?.venueId==='gare';
}
function groceryCourierPlan(n,b,m){
 if(!['miko','hugo'].includes(n.id)||!canGroceryCourier(n,b))return null;
 const load=playerShop?.retailFreightOf(n.id)??playerShop?.retailPickup();
 if(!load)return null;
 const soil=load.venue==='marche',goods=load.item==='engrais_toit'?'l’engrais':'la terre';
 const picking=load.pickedAt===null,place=picking?'gare':soil?'marche':'epicerie',role=picking?'collect':soil?'soil':'soup';
 const key=(soil?'terre':'soupe')+':'+load.id+':'+role;
 if(picking?!groceryDepotOpenFor(n,key,m):cityVenueOpenAt(serviceCatalog,place,m)!==true)return null;
 if(picking){
  // Prefer the depot courier, then an existing relief courier only if the
  // real schedule leaves room for a pickup. A carried order never changes hands.
  // Start walking on reservation rather than waiting at the previous job
  // until the supplier has almost finished. Pickup still waits at the depot.
  const choice=['miko','hugo'].find(id=>{
   const p=life.get(id),plan=availablePlan(id,m);
   return canGroceryCourier(p,plan)&&!playerShop?.retailFreightOf(id)&&!supply.duty(id)&&!foodChain?.duty(id)&&!gardenTrolley.owns(id)&&
    !(id==='miko'&&bakeryOven.view().freight?.carriedAt!=null&&bakeryOven.view().freight?.receivedAt===null)&&
    [10,20,30].every(dt=>{const future=availablePlan(id,m+dt);return !future.meetingId&&
     !['sleep','rest','hygiene'].includes(future.kind)&&(future.kind!=='work'||future.place==='gare');});
  });
  if(choice!==n.id)return null;
 }else if(load.carrier!==n.id)return null;
 return {kind:'work',place,stage:soil?'livraison-marche':'livraison-epicerie',foodDuty:role,serviceInterior:true,outdoor:false,
  advancesCraft:false,paidSideShift:false,exerciseBaseKey:b.key,key,
  label:soil?(picking?'Va chercher '+goods+' au dépôt du grossiste':'Apporte '+goods+' au Marché'):
   picking?'Va chercher les soupes au dépôt du grossiste':'Apporte la caisse de soupes à l’épicerie'};
}
function groceryCourierAt(id,order,place,role,product='soupe'){
 const n=life.get(id),m=Math.floor(life.minute);
 const key=product+':'+order+':'+role;
 return n?.plan?.key===key&&(role==='collect'?groceryDepotOpenFor(n,key,m):cityVenueOpenAt(serviceCatalog,place,m)===true)&&
  !airMobility.active(id)&&onShiftAt(n,place)&&!!explore.foodStationVisit(id,place,role);
}
function marketSoilReceivingPlan(n,b,m){
 const load=playerShop?.retailFreight('marche',{readyToReceive:true});
 if(load?.venue!=='marche'||!load.moved||n.id===load.carrier||b.kind!=='work'||b.place!=='marche'||
    n.held||n.busy||n.toilet>=91||n.energy<15||b.meetingId||!cityVenueOpenAt(serviceCatalog,'marche',m))return null;
 return {...b,kind:'work',place:'marche',stage:'reception-marche',foodDuty:'soil-receive',serviceInterior:true,outdoor:false,
  advancesCraft:false,key:'terre:'+load.id+':receive',label:load.item==='engrais_toit'?'Réceptionne la caisse d’engrais du grossiste':'Réceptionne les sacs de terre du grossiste'};
}
function bakeryCourierPlan(n,b,m){
 if(n.id!=='miko'||n.held||n.busy||n.toilet>=91||n.energy<15||b.meetingId||['sleep','rest','hygiene'].includes(b.kind)||!!playerShop?.retailFreightOf(n.id))return null;
 const load=bakeryOven.view().freight;
 if(!load||load.receivedAt!==null||m<=load.orderedAt)return null;
 const collecting=load.carriedAt===null,place=collecting?'gare':'boulangerie';
 // The paid sack can wait with its carrier overnight. Do not abandon
 // an in-progress trip back to the depot just because the bakery closes.
 if(collecting&&(supply.duty(n.id)||foodChain?.duty(n.id)||gardenTrolley.owns(n.id)||b.kind==='work'&&b.place!=='gare'))return null;
 if(cityVenueOpenAt(serviceCatalog,place,m)!==true)return null;
 const duty=collecting?'collect':'flour';
 return {kind:'work',place,stage:'four-livraison',foodDuty:duty,serviceInterior:true,outdoor:false,
  advancesCraft:false,paidSideShift:false,exerciseBaseKey:b.key,key:'farine:'+load.orderedAt+':'+duty,
  label:collecting?'Va au dépôt chercher la farine du fournil':'Livre le sac de farine au fournil'};
}
function bakeryReceivingPlan(n,b,m){
 if(n.id!=='leon'||b.kind!=='work'||b.place!=='boulangerie'||n.held||n.busy||n.toilet>=90||n.energy<15||
   !cityVenueOpenAt(serviceCatalog,'boulangerie',m))return null;
 const loads=bakeryOven.view();
 const local=loads.garden?.carriedAt!=null&&loads.garden.receivedAt===null;
 const freight=local?loads.garden:loads.freight,porter=life.get(local?'nami':'miko');
 if(freight?.carriedAt==null||freight.receivedAt!==null||porter?.plan?.foodDuty!=='flour'||
    !onShiftAt(porter,'boulangerie'))return null;
 return {...b,stage:'four-reception',foodDuty:'flour-receive',serviceInterior:true,outdoor:false,advancesCraft:false,
  key:b.key+(local?'|farine-jardin:':'|farine:')+freight.orderedAt,label:'Réceptionne la farine livrée au fournil'};
}
function advanceBakeryFreight(){
 if(!bakeryOven.view().freight&&bakeryOven.view().flour!==0)return;
 const m=Math.floor(life.minute),porter=life.get('miko'),leon=life.get('leon'),role=porter?.plan;
 const receiver=leon?.plan?.foodDuty==='flour-receive'&&onShiftAt(leon,'boulangerie')&&
  explore.foodStationVisit('leon','boulangerie','flour-receive')?'leon':null;
 const working=role?.stage==='four-livraison'&&!airMobility.active('miko')&&onShiftAt(porter,role.place);
 bakeryOven.advanceFreight({minute:life.minute,active:started&&worldSession.owned&&!life.paused&&!document.hidden,
  canOrder:staffedFoodDesk('boulangerie','leon',m)==='leon',pay:(amount,minute)=>venueBudgets.spend({place:'boulangerie',manager:'leon',kind:'supplies',amount,minute}),
  courier:porter?.id,atDepot:working&&role.place==='gare'&&!!explore.foodStationVisit(porter.id,'gare','collect'),
  atBakery:working&&role.place==='boulangerie'&&!!explore.foodStationVisit(porter.id,'boulangerie','flour'),receiver});
}
function carryingGardenFlour(id){
 if(id!=='nami')return false;
 const g=bakeryOven.view().garden;
 return g?.carriedAt!=null&&g.receivedAt===null;
}
function gardenFlourCourierPlan(n,b,m){
 if(n.id!=='nami'||n.held||n.busy||n.toilet>=91||n.energy<15||b.meetingId||['sleep','rest','hygiene'].includes(b.kind))return null;
 const load=bakeryOven.view().garden;
 if(!load||load.receivedAt!==null||m<=load.orderedAt)return null;
 const collecting=load.carriedAt===null,place=collecting?'jardin':'boulangerie';
 // Do not send an empty porter away from her real station or steal a
 // contracted Cantine trip. A bag already paid stays with its carrier.
 if(collecting&&(b.kind!=='work'||b.place!=='jardin'||supply.duty(n.id)||foodChain?.duty(n.id)||gardenTrolley.owns(n.id)))return null;
 if(cityVenueOpenAt(serviceCatalog,place,m)!==true)return null;
 const duty=collecting?'collect':'flour';
 return {kind:'work',place,stage:'four-jardin',foodDuty:duty,serviceInterior:true,outdoor:false,
  advancesCraft:false,paidSideShift:false,exerciseBaseKey:b.key,key:'farine-jardin:'+load.orderedAt+':'+duty,
  label:collecting?'Récupère au Jardin la farine commandée':'Apporte la farine du Jardin au fournil'};
}
function gardenFlourOrderPlan(n,b,m){
 if(n.id!=='leon'||b.kind!=='work'||b.place!=='boulangerie'||n.held||n.busy||n.toilet>=89||n.energy<15||
  !cityVenueOpenAt(serviceCatalog,'boulangerie',m))return null;
 const oven=bakeryOven.view();
 if(oven.freight?.receivedAt==null||oven.garden||oven.flour>1||!inventions?.millBagOffer(m))return null;
 // Use the real storefront approach, then the work surface, not the
 // abstract district waypoint for the clerk’s usual social appointment.
 return {...b,stage:'four-jardin-commande',foodDuty:'flour-order',serviceInterior:true,outdoor:false,advancesCraft:false,
  key:b.key+'|farine-jardin-commande',label:'Vérifie la réserve et commande la farine du Jardin'};
}
function advanceGardenFlour(){
 const oven=bakeryOven.view();
 if(oven.freight?.receivedAt==null||oven.garden?.receivedAt!=null)return;
 const m=Math.floor(life.minute),porter=life.get('nami'),leon=life.get('leon'),role=porter?.plan;
 if(!oven.garden&&oven.flour>1)return;
 const offer=oven.garden?null:inventions.millBagOffer(m);
 const acting=role?.stage==='four-jardin'&&!airMobility.active('nami')&&onShiftAt(porter,role.place);
 const receiver=leon?.plan?.foodDuty==='flour-receive'&&onShiftAt(leon,'boulangerie')&&
  explore.foodStationVisit('leon','boulangerie','flour-receive')?'leon':null;
 bakeryOven.advanceGarden({minute:life.minute,active:started&&worldSession.owned&&!life.paused&&!document.hidden,
  availableLot:offer?.id,canOrder:!!offer&&(staffedFoodDesk('boulangerie','leon',m)==='leon'||
    leon?.plan?.foodDuty==='flour-order'&&onShiftAt(leon,'boulangerie')&&!!explore.foodStationVisit('leon','boulangerie','flour-order')),
  courier:porter?.id,atGarden:acting&&role.place==='jardin'&&!!explore.foodStationVisit(porter.id,'jardin','collect'),
  atBakery:acting&&role.place==='boulangerie'&&!!explore.foodStationVisit(porter.id,'boulangerie','flour'),receiver,
  load:(lot,quantity,amount,minute)=>{
   const garden=venueBudgets.get('jardin');
   return !!garden&&venueBudgets.transfer({from:'boulangerie',to:'jardin',manager:'leon',clerk:garden.manager,amount,minute,
    withdrawStock:()=>inventions.takeMillBag(lot,quantity,minute)});
  }});
}
function advanceBakeryOven(){
 const n=life.get('leon'),at=!!n&&n.plan?.foodDuty==='bake'&&onShiftAt(n,'boulangerie')&&
  !!explore.foodStationVisit(n.id,'boulangerie','bake');
 bakeryOven.advance({minute:life.minute,actor:n?.id,at,shelf:()=>playerShop?.bakeryBread().stock,
  drawWater:commit=>cityWater.draw('boulangerie',commit),shelve:count=>playerShop?.shelveBakeryBread(count),
  active:started&&worldSession.owned&&!life.paused&&!document.hidden});
}
function gardenMillPlan(n,b,m){
 if(n.id!=='nami'||b.kind!=='work'||b.place!=='jardin'||n.walking&&n.plan?.foodDuty==='collect'||
   n.held||n.busy||n.toilet>=90||n.energy<15||!cityVenueOpenAt(serviceCatalog,'jardin',m)||
   supply.duty(n.id)||foodChain?.duty(n.id)||gardenTrolley.owns(n.id))return null;
 const task=inventions?.millTask(m);
 if(task?.actor!==n.id||m<task.ready)return null;
 return {...b,key:b.key+'|moulin:'+task.source,stage:'food-moulin',foodDuty:'moulin',outdoor:false,serviceInterior:true,advancesCraft:false,
  label:'Travaille au moulin du Jardin'};
}
life.installResidentDirections((n,b,m)=>cafeDishPlan(n,b,m)||bakeBakeryPlan(n,b,m)||bakeryReceivingPlan(n,b,m)||groceryCourierPlan(n,b,m)||marketSoilReceivingPlan(n,b,m)||bakeryCourierPlan(n,b,m)||gardenFlourOrderPlan(n,b,m)||gardenFlourCourierPlan(n,b,m)||gardenMillPlan(n,b,m)||neighbourhoodDispatch.plan(n,b,m)||residentDirections.plan(n,b,m)||(()=>{
 const fabrication=b.kind==='work'&&b.place==='fabrique'?cargoPrototype.duty(n.id):null;
 const staples=supply.duty(n.id),job=currentCantineLockerJob();
 const locker=lockerReceiverId(m)===n.id?{id:job.id,task:'locker',place:'cantine'}:null;
 const fruitDuty=foodChain?.duty(n.id);
 const sharedPickup=isMarketBundle(n,b,m,'epicerie')&&fruitDuty?.place==='epicerie'&&fruitDuty.task==='collect';
 const carryingRetail=!!playerShop?.retailFreightOf(n.id);
 const d=fabrication||(carryingRetail?null:(sharedPickup?fruitDuty:null)||staples||locker||gardenCartDuty(n,b,m)||fruitDuty);
 const carrying=d?.task==='deliver'?cantineLoadOf(n.id):null;
 if(staples&&d===staples&&carrying?.source==='gare'&&!cityVenueOpenAt(serviceCatalog,'cantine',m)){
  const point=cantineStreetLocker()?.approach;
  if(point&&!n.held&&!n.busy&&!b.meetingId&&n.toilet<94&&n.energy>=12&&!['work','rest','sleep','hygiene'].includes(b.kind))
   return {kind:'errand',place:'cantine',stage:'food-deposit',foodDuty:'deposit',outdoor:true,streetPoint:point,
    key:'food:'+n.id+':deposit:'+d.id,label:'Dépose la caisse au casier extérieur'};
 }
 if(!d||n.held||n.busy||n.toilet>=94||n.energy<12||['sleep','rest','hygiene'].includes(b.kind)||
    d===staples&&carrying?.source==='gare'&&b.kind==='work'&&b.place!=='gare'||
    d===fruitDuty&&d.task==='deliver'&&n.id==='hugo'&&b.kind==='work'&&b.place!=='cantine'||
    (d===staples||d.task==='deliver')&&!cantineDutyAllowed(b,d,{cargo:carrying,venueOpen:cityVenueOpenAt(serviceCatalog,d.place,m)})||
    (d.task==='wash'||d.task==='stock')&&Math.floor(m)%20>=5)return null;
 const {streetPoint,expansionSite,expansionTag,careFixture,gardenWorkStation,directorTag,communityWorkstation,...core}=b;
 return {...core,kind:'work',place:d.place,stage:'food-'+d.task,foodDuty:d.task,serviceInterior:true,outdoor:false,
  advancesCraft:false,paidSideShift:false,exerciseBaseKey:b.key,key:'food:'+n.id+':'+d.task+':'+d.id,label:kitchenLabels[d.task]};
})()||residentWater?.plan(n,b,m,n.plan?.waterDuty!==true||n.plan.place==='home'||cityVenueOpenAt(serviceCatalog,n.plan.place,m))||residentAudiobooks.plan(n,b,m));
function appendExhibitionCounter(holder,atCounter){
 const works=cityRequests.publicIllustrations();
 if(!works.length)return;
 const section=textEl('section','','resident-daybook'),status=textEl('p','','muted');
 status.setAttribute('role','status');
 section.append(textEl('h3','Exposer une illustration'),textEl('p','Propose un titre à Noor. Le cadre reçoit une copie; l’original reste à la Mnémothèque.'));
 for(const work of works.slice(0,64)){
  section.append(actionButton('Exposer · '+work.title+' · '+npcName(work.npc),()=>{
   if(explore.current?.venueId!=='bar'||!atCounter()){
    status.textContent='Approche du comptoir du Virage pour proposer cette illustration.';return;
   }
   if(!explore.confirmedWorkPresence('noor','bar')){
    status.textContent='Noor doit être présente à son poste pour accepter la copie.';return;
   }
   const result=cityRequests.proposeExhibit(work.id,life.minute,{keeper:'noor',present:true});
   status.textContent=exhibitReservationLine(result,result.ok?npcName(result.courier):'');
  }));
 }
 section.append(status);holder.append(section);
}
function reportExhibitHandoff({state,target,venue,phase,minute,resident,author,routeKey}){
 if(!worldSession.owned||life.paused||document.hidden)return;
 const kind='mediasuivi';
 if(state==='completed'){
  godWorkshop.verify({kind,target,proof:'exhibit_handoff',minute});
  return; // The resulting handoff event saves both the work and its proof.
 }
 if(state!=='waiting'||godWorkshop.list().some(r=>r.kind===kind&&r.target===target))return;
 const reason=phase==='retrait'?'exhibit_pickup_wait':'exhibit_delivery_wait';
 const row=godWorkshop.record({kind,target,venue,reason,minute});
 if(!row)return;
 // A collision repair may change the route, not the commitment. The
 // current route must still be for this specific handoff, not just the venue.
 if(row.state==='diagnostic'&&typeof routeKey==='string'&&routeKey.startsWith('cadre:media:'+author+':image:')&&
    routeKey.endsWith(':public:'+venue)&&target.startsWith(resident+':')&&!airMobility.active(resident)&&life.retryResidentRoute(resident,venue,routeKey)){
  godWorkshop.record({kind,target,venue,reason:phase==='retrait'?'exhibit_pickup_detour':'exhibit_delivery_detour',minute});
 }
 saveLife();
}
cityRequests=createCityPlayerRequests({residents:npcs,saved:stored?.cityPlayerRequests,planAt:availablePlan,relation:id=>getRelationship(relationships,id).trust,
 isOpen:(id,minute)=>cityVenueOpenAt(serviceCatalog,id,minute),
 isOpenNow:(id,minute)=>getVenueServiceStatus(id,{minute,catalog:serviceCatalog,residents:npcs,
  residentLocations:explore.residentLocations()}).venueOpen===true,
 canReserveExhibit:()=>worldSession.owned&&!life.paused&&!document.hidden,forecastExhibit:true,onExhibitCheck:reportExhibitHandoff,
 onEvent:({row,minute,memo,actor=row.npc})=>{
  const venue=row.venue?placeNameLife(row.venue):null;
  cityDirector.recordPlayerRequest(actor,minute,!['missed','cancelled'].includes(row.status),venue?memo+' '+venue+'.':memo);
  daybook.record({npcId:actor,minute,kind:'action',place:row.status==='completed'&&row.venue?row.venue:daybookEventPlace(life.get(actor)),detail:memo,eventId:row.id+':'+row.status+':'+minute});
  saveLife();
 },
 onNotice:({type,row,reason})=>{
  const name=life.get(row.npc)?.name;
  if(type==='waiting'){
   toast(name+' est arrivé(e) : '+placeNameLife(row.venue)+'.');
   if(cityTexts.notify({npcId:row.npc,kind:'appointment',minute:wardrobeClock(),key:row.id+'-arrive',text:'Je suis au lieu du rendez-vous : '+placeNameLife(row.venue)+'.'}))saveLife();
  }
  if(type==='missed'){
   const closed=reason==='venue-closed';
   toast(closed?'Rendez-vous avec '+name+' : le lieu est fermé. Consulte ton agenda.':'Rendez-vous manqué avec '+name+'. Consulte ton agenda.');
   if(cityTexts.notify({npcId:row.npc,kind:'appointment',minute:wardrobeClock(),key:row.id+'-miss',
    text:closed?'Notre rendez-vous était prévu ici : '+placeNameLife(row.venue)+'. Le lieu est fermé. On peut choisir un autre moment.':
     'Le créneau est passé. Si tu veux, on choisira un autre moment.'}))saveLife();
  }
  if(type==='ready')toast(row.library?'L’illustration de '+name+' est prête et attend d’être remise à Rémy.':'La création de '+name+' est prête. Suivi dans Téléphone → Album.');
  if(type==='exhibited')toast('Une copie de l’illustration est maintenant exposée au Virage.');
  if(type==='published'){
   if(libraryCatalogueRefresh?.()===false)libraryCatalogueRefresh=null;
   toast('L’illustration de '+name+' est consultable sur l’ordinateur du catalogue de la Mnémothèque.');
  }

 }});
const cinemaSurfaceCases=createCinemaSurfaceCases(stored?.cinemaSurface,{onChange:()=>saveLife()});
const cinemaCaptures=createCinemaCaptures(stored?.cinemaCaptures);
const cinemaArchive=createCinemaArchive(stored?.cinemaArchive,{capture:cinemaCaptures.read});
const regisseurWorks=createRegisseurWorks(stored?.regisseurWorks,{onEvent:({type,minute,row})=>{
 const memo=type==='queued'?'Chantier lancé en arrière-plan : mise en service du projecteur automatique.':
  'Projecteur automatique installé : la salle peut lancer des films sans opérateur pendant ses heures d’ouverture.';
 cityDirector.recordPlayerRequest(row.npcId,minute,true,memo);
 if(type==='installed'){
  const r=cinemaProgram.request(row.film,minute);
  if(atCinema()&&r.ok&&r.state==='ready')signalCinema('Le projecteur automatique est prêt.',{kind:'film',film:row.film});
  else toast('Régisseur : le projecteur automatique est installé.');
 }
 saveLife();
}});
const cinemaOperator=()=>findCinemaOperator(npcs,explore.residentLocations());
const projectorAudit=createNativeProjectorAudit({work:regisseurWorks.read,operator:cinemaOperator,
 active:()=>started&&worldSession.owned&&!life.paused&&!document.hidden,
 programme:film=>cinemaProgram.view().find(row=>row.id===film),
 findDossier:target=>godWorkshop.list().find(row=>row.kind==='cinema'&&row.target===target),
 record:row=>godWorkshop.record(row),verify:row=>godWorkshop.verify(row)});
cinemaProgram=createCinemaProgram({saved:stored?.cinemaProgram,isOpen:minute=>cityVenueOpenAt(serviceCatalog,'cinema',minute),
 planAt:availablePlan,automation:()=>regisseurWorks.enabled('projecteur_auto'),projectionist:cinemaOperator,
 onEvent:({type,minute,row,actor,automated})=>{
  projectorAudit.prepared({type,minute,row,automated});
  const text=automated?'Le projecteur automatique du Régisseur rend la séance disponible.':type==='request'?(row.state==='planned'?'Planifie la préparation de la séance.':'Met la projection à disposition.'):
   type==='ready'?'A préparé le film. La séance peut être lancée dans la salle.':'La lecture a atteint le grand écran du cinéma.';
  if(type!=='request'||row.state!=='planned')cityDirector.recordPlayerRequest(actor,minute,true,text);
  if(type==='ready'&&atCinema())signalCinema('Une projection vient d’être rendue disponible.',{kind:'film',film:row.film});
  saveLife();
 }});
const playerBagLabels=new Map([...SURVIVAL_PRODUCTS,...RECOVERY_ITEMS,...OWNED_GIFT_ITEMS].map(item=>[item.id,item.name]));
playerHousing=createPlayerHousing({saved:stored?.playerHousing,
 pay:(price,{kind,id,at})=>explore.settleTailorPayment(price,()=>cityDirector.settlePlayerHousing(price,at,kind,PLAYER_HOME_UNITS.find(u=>u.id===id)?.label)),
 moveBag:(item,delta)=>{for(const row of explore.bagItems)playerBagLabels.set(row.id,row.name);return explore.moveBagItem(item,delta);},
 onChange:()=>{if(!civicHousingTransaction)saveLife();}});
function civicHousingMutation(run){
 civicHousingTransaction=true;
 try{return run();}finally{civicHousingTransaction=false;}
}
civicOffices=createCivicOffices({saved:stored?.civicOffices,listUnits:m=>playerHousing.view(m),
 getStaff:civicStaff,known:id=>!!life.get(id),
 canPay:(price,wage)=>wage?cityDirector.civicWageAvailable(wage):explore.survivalView.credits>=price,
 acquire:(id,kind,m)=>civicHousingMutation(()=>playerHousing.acquire(id,kind,m)),
 relocate:info=>civicHousingMutation(()=>playerHousing.relocate(info)),
 cityWage:(cost,agent,m)=>explore.receiveCivicWage(cost,()=>cityDirector.settleCivicWage(cost,m,agent)),
 onChange:()=>saveLife(),
 onVisit:r=>{const unit=PLAYER_HOME_UNITS.find(u=>u.id===r.id);
  if(unit)cityTexts.notify({npcId:r.agent,kind:'appointment',text:housingVisitNotice(unit.label),minute:r.visit,key:'visite-'+r.id+'-'+r.visit});
  saveLife();
 }});
residentMoves=createResidentMoves({residents:npcs,saved:stored?.residentMoves,household:residentHousehold,
 findVacancy:(id,floor)=>explore.vacantHomeFloor(id,floor),
 settle:(n,row,cost,minute,floor)=>cityDirector.settleResidentMove(n,cost,minute,()=>explore.reassignHomeFloor(n.id,floor)),
 onEvent:({row,minute,cost,type})=>{
  const name=life.get(row.id)?.name||row.id;
  const memo=type==='looking'?name+' veut plus de rangements et prépare un déménagement.':name+' paie '+cost+' crédits, change de porte et gardera ses affaires dans son nouveau logement.';
  if(type==='looking')cityDirector.recordResidentHousingIdea(row.id,minute,memo);
  daybook.record({npcId:row.id,minute,kind:'action',place:type==='moved'?'place':'home',detail:memo,eventId:'homeMove:'+row.id+':'+type});saveLife();
 }});
for(const r of residentMoves.restored())explore.reassignHomeFloor(r.id,r.floor);
tailorOrders=createTailorOrders({saved:stored?.tailorOrders,
 buySupplies:o=>{
  const n=life.get(o.npcId);
  return cityDirector.buyTailorSupplies(n,o.materialCost,o.supplies.reduce((total,r)=>total+r.quantity,0),life.minute);
 },
 onEvent:({type,order})=>{
  const labels={accepted:'Accepte la commande sur mesure et prévoit les fournitures.', 'supplies-bought':'Achète les fournitures de la commande.', 'supplies-received':'Rapporte le lot de sa commande à l’atelier avant de coudre.',
   sewing:'Commence la confection à l’atelier.',ready:'Le vêtement est confectionné et prêt à être remis.',
   completed:'Remet le vêtement à Cindy après paiement.',rescheduled:'Conserve la nouvelle heure proposée et acceptée par Cindy.'};
  if(!labels[type])return;
  const n=life.get(order.npcId),note=labels[type];
  lastPhysicalAction.set(n.id,{minute:Math.floor(life.minute),place:n.plan.place,note,action:'tailor'});
  daybook.record({npcId:n.id,minute:life.minute,kind:'action',place:daybookEventPlace(n),detail:note,eventId:'commande:'+order.id+':'+type+':'+(type==='rescheduled'?order.dueAt:'')});
 },
 onReady:o=>{creditPractice(o.npcId,'textile',o.design.kind,'tailor:'+o.id,o.readyAt/60_000);queueTailorContact(o,'ready');saveLife();},
 settlePickup:o=>residentWithinReach(o.npcId)&&explore.settleTailorPayment(o.price,()=>cityDirector.settleTailorSale(o.npcId,life.minute,o.price,o.label))
});
function phoneAvailability(id){
 if(id==='echo')return 'available';
 const n=life.get(id),p=n?.plan;
 if(!n||!p)return 'asleep';
 if(n.walking||n.route?.length||n.held||n.busy)return 'busy';
 const at=residentPresence(n);
 // The plan can settle before the street or cabin animation has finished.
 if(at.kind==='transit'||at.kind==='street'&&(at.walking||at.waiting))return 'busy';
 if(p.kind==='rest'){
  // A bedtime on the schedule is not proof of being back in one's apartment.
  const ownHome=at.kind==='private'&&at.ownHome===true||
   at.kind==='room'&&at.loc?.type==='apartment'&&at.loc.residentId===id;
  return ownHome?'asleep':'busy';
 }
 return p.kind==='work'||p.kind==='hygiene'||['tailor-shop','tailor-sew'].includes(p.stage)?'busy':'available';
}
function tailorRoute(n,base,m){
 const stage=tailorOrders?.route(n.id);if(!stage||!base||base.meetingId||!['work','leisure','errand'].includes(base.kind))return null;
 const where=stage==='shop'?'vetements':'atelier',atTrade=base.kind==='work'&&base.place===where;
 if(!atTrade&&(base.kind==='work'||base.outdoor)||cityVenueOpenAt(serviceCatalog,where,m)!==true)return null;
 const peer=stage==='shop'&&npcs.some(p=>p.id!==n.id&&p.plan?.kind==='work'&&p.plan.place===where&&!p.walking&&!p.held);
 if(stage==='shop'&&!atTrade&&!peer)return null;
 const label=stage==='shop'?'Se rend au Vestiaire pour les fournitures de sa commande':stage==='transport'?'Rapporte les fournitures de sa commande à l’atelier':'Coud un vêtement sur mesure à l’atelier';
 return {...base,place:where,kind:base.kind==='work'?'work':stage==='shop'?'errand':'leisure',outdoor:false,serviceInterior:true,
  stage:stage==='shop'?'tailor-shop':'tailor-sew',key:base.key+'|sur-mesure|'+stage,directorTag:'visit',label};
}
function queueTailorContact(o,kind){
 if(cityPhone.queueReady({npcId:o.npcId,orderId:o.id,minute:wardrobeClock(),kind})){cityTexts.notify({npcId:o.npcId,kind:'order',minute:wardrobeClock(),key:'tailor-'+o.id+'-'+kind,text:kind==='ready'?'Ta commande est prête à récupérer.':'Ta commande prend du retard. Ouvre Commandes pour choisir un autre rendez-vous.'});saveLife();}
}
const allResidentIds=npcs.map(n=>n.id);
let lastTailorClock=-1,lastCareerOfficeMinute=-1;
function playerAppointmentWitness(id,place){
 if(explore.current?.venueId!==place||!residentWithinReach(id))return false;
 const person=renderNpcs.find(n=>n.id===id);
 return !!person&&isPlayerGreetingSightClear({x:player.x,z:player.z,y:1.54},person,explore.sceneColliders(),1.54);
}
function tickCityCommunication(){
 const active=started&&!document.hidden&&!life.paused;
 neighbourhoodDispatch.tick({minute:life.minute,active,now:performance.now()});
 if(residentTexts.tick({minute:life.minute,active:active&&worldSession.owned&&!saveSwapInProgress}))saveLife();
 const mediaNow=wardrobeClock();
 if(active&&worldSession.owned&&!saveSwapInProgress&&mediaNow!==mediaPumpMinute&&!mediaPumpActive){
  mediaPumpMinute=mediaNow;mediaPumpActive=true;
  cityMediaMail.tick({minute:mediaNow,open:true,paused:false,availability:phoneAvailability,reply:mediaMailReply,
   stillActive:()=>started&&worldSession.owned&&!saveSwapInProgress&&!document.hidden&&!life.paused}).catch(()=>{}).finally(()=>{mediaPumpActive=false;});
 }
 if(civicWorking&&!atCivicDesk('housing'))civicWorking=false;
 civicOffices.tick({minute:life.minute,active,onShift:civicWorking});
 refreshRefugeShift();
 if(active&&mediaNow!==lastCareerOfficeMinute){lastCareerOfficeMinute=mediaNow;careers.visitCenter(mediaNow);}
 residentMoves.tick({minute:life.minute,active,locate:locateNeighbour});
 playerShop.advance({minute:wardrobeClock(),active,getClerks:v=>shopClerks(v,life.minute)});
 if(retailDialog.open)refreshRetailAvailability();
 regisseurWorks.tick(life.minute,active);
 cinemaProgram.tick(life.minute,active);
 if(cinemaCue)cinemaCue.hidden=!(atCinema()&&performance.now()<cinemaHintUntil&&!cinemaDialog.open&&!$('dialog[open]'));
 if(cinemaDialog?.open&&cinemaRevision!==cinemaProgram.revision+':'+regisseurWorks.revision&&!cinemaDialog.querySelector('.media-card'))renderCinema();
 if(!active){cityRequests.advance({active:false});if(lastTailorClock!==-1){tailorOrders.tick({active:false});lastTailorClock=-1;}return;}
 const agendaVersion=cityRequests.revision;
 cityRequests.advance({minute:life.minute,locate:groundedSocialLocation,active:true,withPlayer:playerAppointmentWitness});
 cityTexts.tick({open:started&&worldSession.owned&&!document.hidden,paused:life.paused,minute:wardrobeClock(),availability:phoneAvailability,doorbellAvailable:echoDoorbellReadAtHome,reply:textReply,appointmentNotice:cityRequests.arrivalTextDisposition});
 if(phoneDialog.open&&phoneTab==='agenda'&&agendaVersion!==cityRequests.revision)renderPhone();
 const sample=Math.floor(life.minute*4);
 if(sample!==lastTailorClock){
  lastTailorClock=sample;
  for(const id of TAILOR_MAKERS){
   const n=life.get(id),loc=locateNeighbour(n),free=n&&!n.held&&!n.busy&&!n.walking&&!n.route?.length&&n.energy>=23&&n.hunger<85;
   tailorOrders.tick({active:true,npcId:id,now:orderTime(),atShop:free&&loc?.venueId==='vetements',atAtelier:free&&loc?.venueId==='atelier'&&
    (n.plan.kind==='work'||n.plan.stage==='tailor-sew')});
  }
  for(const o of tailorOrders.list()){
   if(o.status==='ready')queueTailorContact(o,'ready');
   else if(['supplies','transport','sewing'].includes(o.status)&&orderTime()>=o.dueAt)queueTailorContact(o,'delay');
  }
  cityPhone.advance({minute:wardrobeClock(),open:true,paused:false,availability:phoneAvailability,residents:allResidentIds,
   relation:(a,b)=>{const t=citySocial.relation(a,b);return Math.max(t?.friendship||0,t?.love||0,t?.professional||0);}});
  showPhoneRing(cityPhone.incoming(),false);
 }
}
const influence=createCityInfluence({residents:npcs,saved:stored?.cityInfluence,onAction:e=>lastPhysicalAction.set(e.actor,e)});
const ambitions=createCityAmbitions({residents:npcs,saved:stored?.cityAmbitions,invest:cityDirector.investInvention,
 onAction:e=>lastPhysicalAction.set(e.actor,{...e,action:e.type})});
const inventions=createCityInventions({residents:npcs,saved:stored?.cityInventions,invest:cityDirector.investInvention,
 canMill:(_offer,m)=>{
  const reserve=supply.report('cantine'),oven=bakeryOven.view();
  // Give pantry replenishment precedence. A paid Garden lot has already
  // left the source shelf; the moulin can only claim a distinct surplus.
  return oven.freight?.receivedAt!=null&&oven.flour<=1&&reserve?.stock>=32&&
   !reserve.pending?.lot&&cityVenueOpenAt(serviceCatalog,'jardin',m)===true;
 },
 atMill:n=>n?.plan?.foodDuty==='moulin'&&onShiftAt(n,'jardin')&&!!explore.foodStationVisit(n.id,'jardin','moulin'),
 wantStaples:()=>{const supplier=supply.report('cantine')?.supplier;
  return !!supplier&&supplier.available<=48&&inventions.overview().stock['cereales-serre']<16;
 },
 investStaples:(n,cost,minute)=>{const garden=venueBudgets.get('jardin');
  return !!garden&&venueBudgets.spend({place:'jardin',manager:garden.manager,kind:'supplies',amount:cost,minute});
 },
 needsOutput:id=>id==='skate-assiste'&&!hasResidentSkate('rio')&&!supply.skatePending()&&cityDirector.skateStock()===0,
 storeOutput:cityDirector.stockWorkshopSkate,
 onAction:e=>{
  lastPhysicalAction.set(e.actor,{...e,action:e.type});
  if(['cereales-serre','farine-jardin'].includes(e.recipe)){daybook.record({npcId:e.actor,minute:e.minute,kind:'action',place:'jardin',detail:e.note,eventId:'production-jardin:'+e.recipe+':'+e.type+':'+e.minute});saveLife();}
 }});
function onShiftAt(n,venue){
 return !!(n?.plan?.kind==='work'&&n.plan.place===venue&&!n.walking&&!n.route?.length&&!n.held&&!n.busy&&
  groundedSocialLocation(n)?.venueId===venue);
}
function canEnterFoodStation(id,task,source){
 const n=life.get(id),place=task==='collect'?source:task==='cart-return'?'jardin':task.startsWith('cargo-')?'fabrique':'cantine';
 if(n?.plan?.foodDuty!==task||['four-livraison','four-jardin','livraison-epicerie','livraison-marche'].includes(n.plan.stage)||!onShiftAt(n,place)||!explore.confirmedWorkPresence(id,place))return false;
 return !!explore.foodStationVisit(id,place,task);
}
const cantineWaterStops=new Map();
function cantineGuestDetour(n,b,m){
 const menu=foodChain?.menu(m);
 if(!menu?.ready||!['errand','social','leisure'].includes(b?.kind)||n.hunger<50||
    cityVenueOpenAt(serviceCatalog,'cantine',m+18)!==true)return null;
 const presence=residentPresence(n);
 if(presence.kind!=='room'||presence.loc?.venueId!=='cantine'||airMobility.active(n.id))return null;
 const future=[0,5,10,15,20].every(dt=>{
  const next=lifePlan(n.id,m+dt);
  return ['errand','social','leisure'].includes(next.kind)&&!next.meetingId&&!urgentPatrolCall(n.id,Math.floor(m+dt));
 });
 return cantineWalkInPlan({resident:n,base:b,minute:Math.floor(m),menu,inCantine:true,
  staffed:shopTerminalOpen('cantine',m),freeNext:future,finishedWater:m-(cantineWaterStops.get(n.id)??-Infinity)<=4});
}
const chooseFoodWorker=(ids,m,exclude,place)=>ids.find(id=>{
 const n=life.get(id),base=lifePlan(id,m);
 return id!==exclude&&n&&!n.held&&!n.busy&&n.energy>=12&&n.toilet<94&&base.kind==='work'&&(!place||base.place===place);
});
const staffedFoodDesk=(v,id,minute=life.minute)=>{
 if(!cityVenueOpenAt(serviceCatalog,v,minute))return null;
 return npcs.find(n=>(!id||n.id===id)&&!n.plan?.foodDuty&&!n.plan?.waterDuty&&onShiftAt(n,v)&&(v==='cantine'?explore.confirmedCantineCounter(n.id):explore.confirmedWorkPresence(n.id,v)))?.id??null;
};
verifiedFallbackDesk=(place,minute)=>staffedFoodDesk(place,null,minute);
retailTerminalOpenAt=shopTerminalOpen;
verifiedMealPresence=(id,place)=>{
 const n=life.get(id),presence=n&&residentPresence(n);
 return place==='home'?presence?.ownHome===true:presence?.kind==='room'&&presence.loc?.venueId===place;
};
function cantineLoadOf(id){return cantineDeliveryCargo(id,supply.cantineCargo(id),foodChain?.transport());}
function cantineStapleStatus(){return cantineArrivalStatus(supply.transport(),'staples');}
function cantineArrivalStatus(job,kind){
 if(job?.status!=='carrying')return job;
 const courier=life.get(job.carrier),venueOpen=cityVenueOpenAt(serviceCatalog,'cantine',life.minute)===true;
 const inside=venueOpen&&!!courier&&groundedSocialLocation(courier)?.venueId==='cantine'&&courier.plan?.foodDuty==='deliver';
 const atPost=inside&&canEnterFoodStation(courier.id,'deliver');
 const receiverReady=atPost&&serviceCatalog.cantine.roster.some(({npcId})=>npcId!==courier.id&&staffedFoodDesk('cantine',npcId)===npcId);
 return describeCantineFreight(job,{ride:kind==='staples'?airMobility.active(job.carrier):null,planKey:courier?.plan?.key,venueOpen,inside,atPost,receiverReady,name:courier?.name,kind});
}
function isMarketBundle(n,b,m,source){
 if(source!=='epicerie'||n?.id!=='hugo'||!b||n.held||n.busy||n.energy<18||n.toilet>=88)return false;
 const door=explore.workApproach('epicerie');
 const inside=residentPresence(n)?.loc?.venueId==='epicerie';
 const pending=foodChain?.duty(n.id);
 // A paid-on-pickup market detour can briefly finish while the
 // destination is closed. This never opens the Cantine or enables receipt.
 const continuing=pending?.task==='collect'&&pending.place==='epicerie';
 return !!door&&marketBundleAvailable({minute:Math.floor(m),staples:supply.cantineCargo(n.id),plan:b,continuing,walkMetres:inside?0:Math.hypot(n.x-door.x,n.z-door.z)});
}
foodChain=createCityFoodChain({saved:stored?.cityFoodChain,known:id=>!!life.get(id),
 harvests:()=>inventions.objectsAt('jardin'),withdraw:(n,id)=>inventions.takeProduce('banane',n,id),
 canDispatch:()=>npcs.some(n=>onShiftAt(n,'jardin')),
 findClerk:wanted=>staffedFoodDesk('cantine',wanted),
 terminalOpen:m=>worldSession.owned&&!life.paused&&!document.hidden&&shopTerminalOpen('cantine',m),
 operations:{
  pickCourier:(m,cook,source,assigned)=>{
   const finishing=assigned==='hugo'&&isMarketBundle(life.get(assigned),lifePlan(assigned,m),m,source);
   if(!finishing&&!cityVenueOpenAt(serviceCatalog,'cantine',m)||cityVenueOpenAt(serviceCatalog,source,m)===false)return null;
   const relays=source==='epicerie'?['hugo','nami','iris','yuna','hana']:['nami','iris','yuna','hana'];
   const eligible=id=>{
    const n=life.get(id),b=lifePlan(id,m);
    if(id===cook||!n||n.held||n.busy||b.meetingId||carryingGardenFlour(id))return false;
    if(id==='hugo')return isMarketBundle(n,b,m,source);
    const onPickupShift=b.kind==='work'&&(source==='jardin'&&b.place==='jardin'||id==='miko'&&b.place==='gare');
    return onPickupShift&&n.energy>=12&&n.toilet<94||['leisure','errand'].includes(b.kind)&&n.energy>=18&&n.toilet<90;
   };
   return pickKitchenCourier({assigned,relays,eligible,busy:id=>!!supply.duty(id)&&!isMarketBundle(life.get(id),lifePlan(id,m),m,source)||gardenTrolley.owns(id)});
  },
  coldReceiver:(m,porter)=>cityVenueOpenAt(serviceCatalog,'cantine',m)?
   ['alba','tao'].find(id=>id!==porter&&canEnterFoodStation(id,'locker')):null,
  pickCook:(m,courier)=>cityVenueOpenAt(serviceCatalog,'cantine',m)?chooseFoodWorker(['tao','alba'],m,courier,'cantine'):null,
  pickStocker:(m,preparedBy)=>cityVenueOpenAt(serviceCatalog,'cantine',m)?chooseFoodWorker([preparedBy,...['tao','alba'].filter(id=>id!==preparedBy)],m,null,'cantine'):null,
  canLeaveCounter:(cook,m)=>serviceCatalog.cantine.roster.some(({npcId})=>npcId!==cook&&staffedFoodDesk('cantine',npcId,m)===npcId),
  at:(id,task,source)=>(task!=='collect'||!supply.duty(id)||isMarketBundle(life.get(id),lifePlan(id,life.minute),life.minute,source))&&canEnterFoodStation(id,task,source),
  moved:id=>{const n=life.get(id),where=n&&residentPresence(n);return where?.kind==='street'&&where.walking===true;},
  hasStaple:()=>cityDirector.capacityStatus().cantineFood>0,
  takeStaple:cityDirector.takeCantineStaple,
  hasWater:()=>cityWater.view().potable>=1,
  withWater:commit=>cityWater.draw('cantine',commit),
  recipeReserve:()=>cityDirector.capacityStatus().cantineFood>=2&&cityWater.view().potable>=2,
  proposeRecipe:({actor,source})=>suggestCantineTechnique({source,skill:residentSkills.level(actor,'cuisine')}),
  market:minute=>{
   const stock=playerShop?.kitchenOffer(),clerk=staffedFoodDesk('epicerie',null,minute);
   if(stock&&clerk)return stock;
   if(!stock&&clerk&&cityVenueOpenAt(serviceCatalog,'cantine',minute))playerShop?.requestKitchenStock(clerk,minute);
   return null;
  },
  takeMarket:(offer,courier,minute)=>{
   const clerk=staffedFoodDesk('epicerie',null,minute);
   return clerk?playerShop.takeKitchen(offer.id,()=>cityDirector.settleCantineIngredient({buyer:courier,clerk,minute,price:offer.price}),{clerk,minute}):null;
  }
 },
 onEvent:e=>{
  if(e.kind==='receive'&&gardenTrolley.receipt(e.id,e.minute)){recordGardenTrolley('receipt',gardenTrolley.view().carrier,e.minute);saveLife();}
  if(e.kind==='prepare'){
   creditPractice(e.preparedBy,'cuisine','portion-preparee','repas:'+e.id,e.minute);
   if((e.preparedBy==='tao'||e.preparedBy==='alba'&&e.idea?.by==='alba')&&!/^(?:fruit|baie)-toit:/.test(e.id))
    equipment.askIngredient({actor:e.preparedBy,item:'fruit-toit',minute:e.minute,prepared:true});
  }
  const actor=({dispatch:e.carrier,deposit:e.carrier,receive:e.receivedBy,prepare:e.preparedBy,'stock-bowl':e.actor,serve:e.clerkId==='echo'?null:e.clerkId})[e.kind];
  if(actor)daybook.record({npcId:actor,minute:e.minute,kind:'action',place:e.place,
   detail:({dispatch:'Prend la caisse '+e.id,deposit:'Dépose le fruit au compartiment réfrigéré de la Cantine.',receive:'Réceptionne la caisse '+e.id,prepare:(e.idea?(e.idea.technique==='mijote'?'Essaie une cuisson mijotée avec le lot ':'Essaie une cuisson saisie avec le lot '):'Prépare un bol avec le lot ')+e.id,'stock-bowl':'Dépose le bol du lot '+e.id+' au terminal d’Écho.',serve:'Sert le bol du lot '+e.id})[e.kind],eventId:'cantine:'+e.id+':'+e.kind});
  if(e.kind==='stock-bowl'||['dispatch','receive'].includes(e.kind)&&/^banane-(?:region|epicerie):/.test(e.id))saveLife();
 }});
// Restore practice only from already validated physical preparation. Old
// saves used one stamp for all dishes, so additional finished lots may lack
// a skill entry. Stable lot IDs make each replay idempotent.
for(const lot of foodChain.status())if(lot.preparedBy&&lot.preparedAt!==null)
 creditPractice(lot.preparedBy,'cuisine','portion-preparee','repas:'+lot.id,lot.preparedAt);
function advanceCivicPlans(){
 if(life.paused||document.hidden)return;
 const minute=Math.floor(life.minute);
 if(minute===lastCivicAgendaMinute)return;
 lastCivicAgendaMinute=minute;
 const pending=diegoAlbum.list().find(p=>!p.published&&!p.drop);
 if(pending&&onShiftAt(life.get('diego'),'galerie'))
  diegoAlbum.transmitFromGallery(pending.id,{minute,location:groundedSocialLocation(life.get('diego')),destination:explore.catalog.venueBuilding.bibliotheque,present:true});
 if(cityVenueOpenAt(serviceCatalog,'bibliotheque',minute)){
  const item=diegoAlbum.list().find(p=>!p.published);
  if(item){
   const d=life.get('diego'),r=life.get('remy'),left=d&&groundedSocialLocation(d),right=r&&groundedSocialLocation(r);
   const delivery=d&&!d.held&&!d.busy&&!d.walking&&!d.route?.length&&left?.type==='venue'&&left.venueId==='bibliotheque';
   const terminal=loc=>{
    const b=loc&&explore.catalog.buildings.find(b=>b.id===loc.buildingId);
    return b&&createInteriorRoom(b,{type:'venue',venueId:'bibliotheque'},npcs).hotspots.some(p=>p.kind==='image-terminal');
   };
   if(delivery&&!item.drop&&terminal(left))diegoAlbum.leaveAtTerminal(item.id,{minute,location:left,present:true});
   if(right?.venueId==='bibliotheque'&&onShiftAt(r,'bibliotheque'))
    diegoAlbum.deposit(item.id,{minute,curator:'remy',venue:'bibliotheque',present:true,buildingId:right.buildingId,
     photographerPresent:delivery&&left?.buildingId===right.buildingId});
  }
 }
 const ready=residentGoals.preparation('theo')?.minute;
 if(Number.isInteger(ready)&&minute>=ready)influence.startAutonomousGame('theo',{minute,ready:true,paused:life.paused});
}
let lastCivicAgendaMinute=-1;
const goalStationRooms=new Map(),goalStationSamples=new Map();
let goalStationMinute=-Infinity;
function goalRoomSample(at){
 const minute=Math.floor(life.minute),selected=explore.current?.venueId===at.venueId&&explore.current?.buildingId===at.buildingId;
 if(selected&&explore.room)return {room:explore.room,actors:new Map(renderNpcs
   .filter(a=>a.motionPhase==='active'&&!a.motionQueued&&!a.held&&!a.walking)
   .map(a=>[a.id,a]))};
 if(goalStationMinute!==minute){goalStationMinute=minute;goalStationSamples.clear();}
 const key=at.buildingId+':'+at.venueId;
 let sample=goalStationSamples.get(key);
 if(!sample){
  let room=goalStationRooms.get(key);
  if(!room){
   const building=explore.catalog.buildings.find(b=>b.id===at.buildingId);if(!building)return false;
   room=createInteriorRoom(building,{type:'venue',venueId:at.venueId},npcs);if(!room)return false;
   goalStationRooms.set(key,room);
  }
  const occupants=npcs.filter(p=>{const loc=groundedSocialLocation(p);return loc?.buildingId===at.buildingId&&loc.venueId===at.venueId;});
  sample={room,actors:new Map(layoutInteriorResidents(occupants,room).map(p=>[p.id,p]))};goalStationSamples.set(key,sample);
 }
 return sample;
}
function witnessedGoalStation(n,at,{terminal=false,sketch=false}={}){
 const sample=goalRoomSample(at);
 const actor=sample?.actors.get(n.id);
 const station=actor&&sample.room.activityStations.find(s=>s.id===actor.activityStationId&&Math.hypot(s.x-actor.x,s.z-actor.z)<.31);
 if(!station)return false;
 if(sketch)return at.venueId==='atelier'&&station.pose==='sit-work'&&station.seatHeight>0;
 return terminal?at.venueId==='ecole'&&station.pose==='sit-read'&&station.seatHeight>0:
  !!(station.observableLabel||['read','sit-read','sit-work','work','repair','play','boardgame','practice'].includes(station.pose));
}

function witnessedNovaTrial(actor,observer,at){
  if(actor.id!=='nova')return true;
  const sample=goalRoomSample(at);
  const a=sample?.actors.get(actor.id),b=sample?.actors.get(observer.id);
  if(!a||!b||b.held||b.walking||Math.hypot(a.x-b.x,a.z-b.z)>3.6||
     !witnessedGoalStation(actor,at,{sketch:true}))return false;
  const contactSeating=new Set(sample.room.activityStations.filter(s=>s.id===a.activityStationId||s.id===b.activityStationId)
   .map(s=>s.supportCollider).filter(Number.isInteger));
  const visibleColliders=sample.room.colliders.filter((_,i)=>!contactSeating.has(i));
  return isPlayerGreetingSightClear({...b,y:1.48},a,visibleColliders,1.25);
}

residentGoals=createResidentLifeGoals({residents:npcs,places:PLACES,saved:stored?.residentLifeGoals,baseAt:lifePlan,linkedCivic:true,
 venueOpen:(id,m)=>cityVenueOpenAt(serviceCatalog,id,m),
 contactAvailable:(partner,place,arrive,actor)=>{
  const candidate=life.get(partner),plan=candidate&&lifePlan(partner,arrive),tie=citySocial.relation(actor,partner);
  if(!candidate||(tie?.enmity||0)>=29||(tie?.rivalry||0)>=52)return false;
  const allows=p=>p?.place===place&&['leisure','social','errand','work'].includes(p.kind)&&!p.meetingId;
  return allows(plan)||allows(candidate.plan)&&!candidate.busy&&life.availability(partner).canTalk&&groundedSocialLocation(candidate)?.venueId===place;
 },
 trainingAvailable:(module,place)=>place==='ecole'&&['access','archive','repair'].includes(module)});
training=createCityTraining({residents:npcs,saved:stored?.cityTraining,terminalAt:(n,at)=>n.plan.place==='ecole'&&witnessedGoalStation(n,at,{terminal:true}),canTeach:residentSkills.teacher,chooseCase:residentSkills.needCase,onGraduate:(n,e)=>{
 residentSkills.certify(e);
 residentGoals.graduate(e);
 n.xp+=e.xp;
 lastPhysicalAction.set(n.id,{action:'formation',minute:e.minute,note:'Termine une formation au centre Les Repères et gagne '+e.xp+' point d’expérience.'});
}});
if(!stored?.residentSkills)for(const lesson of training.events().reverse())residentSkills.certify(lesson,{historical:true});
let playerIntakeSerial=0;
function recordPlayerPortion(itemId){
 if(itemId==='eau')cityWater.recordDrink('player',Math.floor(life.minute));
 if(itemId==='cafe_aurora'&&started&&worldSession.owned&&!document.hidden)cafeDishes.used(explore.current?.venueId==='cafe');
 nutrition?.recordPlayerIntake({eventId:'cindy:'+Date.now()+':'+(++playerIntakeSerial),itemId});
}
function playerBodyDetails(){
 const e=alcohol.report(),w=nutrition?.report('player');
 return ['Équilibre : '+e.label+(e.pending?' · effet du dernier verre encore en train de monter.':'.'),
  ...(e.stage?['Déplacement à '+Math.round(e.moveFactor*100)+' %. L’effet diminue avec le temps vécu.']:[]),
  ...(w?[w.weightKg+' kg · '+w.trendLabel+' · indice fictif lié aux repas et à l’activité dans ce monde.']:[])];
}
function tabletContext(tabletId){return {tabletId,player,isStreet:!explore.indoors,seated:!!explore.seated,minute:life.minute,knownWorld:getNarrativeState([...discoveredClues]),authorizedVenueIds:new Set(Object.keys(relationships.npcs).flatMap(id=>getRelationship(relationships,id).invitedVenueIds))};}
publicTablets=createPublicTablets({catalog:explore.catalog,places:PLACES,relationshipVenues:RELATIONSHIP_VENUES,serviceCatalog,streetSpaces:streetSpaces.spaces,getServiceState:venueId=>getVenueServiceStatus(venueId,{minute:life.minute,catalog:serviceCatalog,residents:npcs,residentLocations:explore.residentLocations()})});
allStreetColliders.push(...publicTablets.colliders,...DIRECTOR_PLOTS.map(p=>({id:'build-'+p.id,x:p.x,z:p.z,w:2.6,d:3.65,h:2.25})),...GROWTH_SITES.map(p=>({id:'commerce-'+p.id,...growthSiteFootprint(p),h:2.25})));
const urbanBays=designUrbanBays({obstacles:allStreetColliders,spaces:streetSpaces.spaces,
 doors:explore.catalog.buildings.flatMap(b=>[b.door,...(b.storefronts||[]).map(s=>s.door)])});
allStreetColliders.push(...urbanBays.flatMap(b=>b.solids));
const pedestrianObstacles=allStreetColliders.filter(b=>Math.abs(b.x)-b.w/2<7.45);
let cachedPedestrianObstacles=[],obstacleRevision=-1;
life.setStreetObstacles(()=>{
 const revision=cityDirector.expansion.revision;
 if(revision!==obstacleRevision){obstacleRevision=revision;cachedPedestrianObstacles=pedestrianObstacles.filter(colliderLive);}
 return cachedPedestrianObstacles;
},{activities:streetExactObstacles,guest:()=>started&&!explore.indoors&&!airRoof&&!airPlayer?player:null});
life.setWorkPresence(explore.confirmedWorkPresence,{outdoor:(id,site)=>{
 const view=explore.residentLocator(id,{sync:false,access:false});
 return view.kind==='street'&&!view.walking&&!view.waiting&&!!view.position&&
  Math.hypot(view.position.x-site.point.x,view.position.z-site.point.z)<=.30;
}});
life.setHouseholdPresence(explore.confirmedHouseholdPresence);
life.installPublicToilet({request:explore.requestResidentWc,active:explore.residentWcActive,proof:explore.proofResidentWc});
const parkWcNpc=createParkResidentWc({door:parkToiletDoor,
 people:()=>[...(!explore.indoors&&!airRoof&&!airPlayer?[{...player,id:'player'}]:[]),
  ...npcs.filter(n=>!airRiders.has(n.id)&&!airRoofGuests.has(n.id)&&Math.abs(n.x-26.45)<12&&Math.abs(n.z+35)<12&&
   !residentInterior(n,explore.catalog))],
 isClear:(x,z,r,ignore)=>streetPositionSafe(x,z,r,ignore)});
life.installParkToilet(parkWcNpc);

tabletInterface=createTabletInterface({onEcho:()=>openCityPhone('echo'),getView:tabletId=>publicTablets.interact(tabletId,tabletContext(tabletId)),onRoute(venueId,tabletId){const context=tabletContext(tabletId);if(!publicTablets.interact(tabletId,context).ok)return false;const destination=publicTablets.route(venueId,context);if(!destination)return false;target=null;return explore.routeToVenue(destination.venueId);},onReadHeader(tabletId){const result=publicTablets.interact(tabletId,tabletContext(tabletId));if(!result.ok)return false;discoverClue(result.view.publicRecord.clueId);saveLife();toast('Le nom Aurora rejoint votre carnet.');return true;},onClose(){keys={};joy={x:0,y:0};}});
publicTablets.draw({box,cylinder,sphere});
streetSpaces.draw({box,cylinder,sphere,tri});
// In-world storefront architecture. Each signed bay has its own threshold.
// Street furniture stays in the gardens. The commercial avenue is illuminated from the façades.
const facadeLettering=[],facadeEmitters=[],storefrontClosureBoards=[];
const homeBalconies=airResidentialBalconies(explore.catalog.buildings),airTerraces=airRoofTerraces(explore.catalog.buildings);
const roofGarden=createRoofGarden(stored?.roofGarden),cityWater=createCityWater(stored?.cityWater,{residents:npcs.map(n=>n.id),rainAt:auroraRainLevel});
const residentWaterPoints=['cafe','bar','bibliotheque','cantine','place','gare'];
const waterRoster=npcs.map(n=>n.id),waterOffsets=new Map(waterRoster.map((id,i)=>[id,i%8*4]));
const staffedWaterPoint=(venue,minute)=>residentWaterPoints.includes(venue)&&cityVenueOpenAt(serviceCatalog,venue,minute)===true&&
 (venue==='place'||serviceCatalog[venue].roster.some(({npcId})=>{
  const worker=life.get(npcId);
  return worker?.plan?.kind==='work'&&worker.plan.place===venue&&groundedSocialLocation(worker)?.venueId===venue;
 }));
residentWater=createResidentWaterRounds(cityWater,{pilot:waterRoster,earlyHydration:residentEarlyHydration,allowPublicWait:true,stagger:id=>waterOffsets.get(id),outletOpen:(place,m)=>place.startsWith('home:')?explore.homeWaterAvailable(place.slice(5)):staffedWaterPoint(place,m),
 insideRefuge:(id,key)=>{const n=life.get(id);return !!(n?.plan?.key===key&&groundedSocialLocation(n)?.venueId==='place');},
 homeOutletFor:n=>explore.homeWaterAvailable(n.id)?'home:'+n.id:null,
 mealOutletFor:n=>groundedSocialLocation(n)?.venueId==='cantine'?'cantine':null,outletFor:n=>{
 const presence=residentPresence(n);
 // Never send someone away from a tap in the room they've already reached.
 return nearestResidentWaterPoints(residentWaterPoints,{
  position:presence.position||(!airMobility.active(n.id)&&!airRoofGuests.has(n.id)?n:null),
  insideVenue:presence.kind==='room'?presence.loc.venueId:null,approach:explore.workApproach
 });
},workplaceFor:(n,base)=>{
 if(!residentWaterPoints.includes(base.place)||base.outdoor||base.expansionSite||base.foodDuty||
    n.plan?.foodDuty||cafeBrew?.clerk===n.id||!onShiftAt(n,base.place)||(!n.plan?.waterDuty&&!explore.confirmedWorkPresence(n.id,base.place)))return null;
 return base.place;
},portablePlace:id=>{
 const n=life.get(id),p=n?.plan;
 if(!n||!p||n.held||n.busy||n.walking||n.route?.length||n.energy<22||n.toilet>=86||n.hunger>=80||
    p.meetingId||p.companionId||p.foodDuty||p.communityDuty||p.waterDuty||
    !['leisure','errand','social','work','home'].includes(p.kind)&&!canWaterAfterHomeMeal(n,p)||airMobility.active(id)||airRoofGuests.has(id))return null;
 const v=residentPresence(n);
 const actor=v.here&&explore.visibleResidents().find(a=>a.id===id);
 if(actor&&(actor.walking||actor.motionQueued||['arriving','leaving'].includes(actor.motionPhase)))return null;
 // The locator confirms ownHome before it hides the apartment address.
 if(v.ownHome)return 'home';
 return v.kind==='room'?v.loc?.venueId||null:null;
},onDrink:(npcId,minute,place,fromBottle,portable)=>{
 if(place==='cantine')cantineWaterStops.set(npcId,minute);
 const home=place.startsWith('home:');
 daybook.record({npcId,minute,kind:'action',place:home?'home':place,detail:portable?'A pris une pause et bu une portion de sa gourde, sans détour.':fromBottle?'A bu une portion de sa gourde déjà remplie.':cityWater.bottle(npcId)?.portions?'A bu au point d’eau et gardé une portion dans sa gourde.':'A bu une portion d’eau au robinet.',eventId:'eau:'+npcId+':'+minute});
 saveLife();
}});
const gardenRoof=airTerraces.find(r=>r.id===GARDEN_ROOF_ID);
const groundCourts=new Map(explore.catalog.buildings.filter(b=>!b.decorOnly&&Math.abs(b.x)>=25).map(b=>[b.id,residenceForecourt(b,airBlock(b.id))]).filter(([,court])=>court));
drawAirTerraces();drawHomeBalconies();drawGroundCourts();
// Materials, typography, display stock and window proportions are authored by trade.
const facadeStyles={
 marche:['#f6eee1',[.8,.58,.31],[.28,.29,.31],'800','Georgia','market'],
 epicerie:['#e6fff0',[.44,.72,.45],[.19,.29,.25],'700','Verdana','market'],
 cafe:['#ffeac9',[.8,.52,.31],[.31,.24,.21],'italic 700','Georgia','cafe'],
 boulangerie:['#fff4ce',[.88,.64,.31],[.38,.24,.18],'italic 800','Palatino, Georgia','bakery'],
 bar:['#ffe1c7',[.91,.32,.15],[.26,.17,.13],'italic 500','"Trebuchet MS"','bar'],
 electronique:['#d2f7ff',[.28,.71,.87],[.17,.25,.29],'700','"Courier New"','screen'],
 vetements:['#f5edde',[.80,.63,.32],[.29,.26,.20],'400','Georgia','textile'],
 hopital:['#edfff9',[.35,.74,.66],[.33,.39,.39],'700','Arial','health'],
 atelier:['#ffe0a8',[.68,.46,.24],[.25,.27,.25],'800','Arial','tools'],
 jardin:['#e4ffd4',[.41,.75,.37],[.19,.28,.22],'italic 700','Georgia','plants'],
 gare:['#ddfbff',[.37,.74,.83],[.21,.28,.37],'800','Verdana','transport'],
 place:['#edfadf',[.58,.76,.40],[.27,.30,.28],'700','"Trebuchet MS"','civic'],
 fabrique:['#f9d8ad',[.87,.52,.32],[.28,.25,.24],'800','"Courier New"','tools'],
 galerie:['#e3f2ff',[.32,.60,.82],[.20,.25,.30],'400','Verdana','gallery'],
 cantine:['#ffe1b9',[.87,.54,.29],[.31,.24,.21],'700','"Trebuchet MS"','cafe'],
 sport:['#e7f7ff',[.29,.64,.87],[.19,.28,.35],'italic 800','Arial','sport'],
 cinema:['#ffdaca',[.9,.41,.29],[.33,.20,.21],'800','Georgia','cinema'],
 musique:['#d7f5ff',[.26,.67,.75],[.18,.27,.29],'italic 500','Palatino, Georgia','music'],
 jeux:['#e1efff',[.29,.56,.92],[.20,.25,.35],'800','"Courier New"','screen'],
 bibliotheque:['#e2fae8',[.48,.74,.58],[.23,.29,.27],'400','Palatino, Georgia','gallery'],
 laverie:['#e1faff',[.47,.77,.79],[.23,.32,.38],'700','"Trebuchet MS"','laundry'],
 ecole:['#fff4c3',[.82,.68,.42],[.35,.32,.27],'700','Palatino, Georgia','civic'],
 police:['#e3f3ff',[.4,.60,.80],[.20,.29,.39],'800','Arial','civic'],
 consigne:['#e0ffe1',[.49,.79,.45],[.25,.34,.25],'700','"Courier New"','recycle'],
 pawnshop:['#ffeed2',[.76,.58,.35],[.34,.26,.20],'italic 700','"Trebuchet MS"','market'],
};
const streetNeonPalette=Object.freeze({
 orange:[1,.60,.23],green:[.30,.87,.46],blue:[.29,.66,1],
 turquoise:[.19,.86,.92],
});
function streetNeonForShop(kind){
 const tone=kind==='cinema'||kind==='bar'?'orange':
  ['plants','recycle','market','health'].includes(kind)?'green':
  ['screen','sport','gallery'].includes(kind)?'blue':
  ['bakery','cafe','tools','textile'].includes(kind)?'orange':'turquoise';
 return streetNeonPalette[tone];
}
function fillShopWindow(api,kind,offset,win,q,trim,fascia){
 const {part,round,ball}=api,wood=[.46,.28,.15],paper=[.79,.68,.49],metal=[.31,.38,.41];
 // A real recess and display furniture are visible through the glass opening.
 part(offset,1.45,-.92,win,2.25,.08,fascia,9);
 // A warm back plane inside the display, never at the entrance itself.
 part(offset,1.50,-.87,win*.92,1.94,.02,[.34+fascia[0]*.30,.225+fascia[1]*.30,.125+fascia[2]*.24],.24);
 part(offset,.38,-.50,win,.11,.84,wood,9);
 part(offset,2.55,-.46,win,.055,.30,[.97,.78,.54],.85);
 const u=d=>offset+d*win;
 const shelf=(y,c=wood)=>part(offset,y,-.53,win*.89,.055,.52,c,9);
 const items=q<0?[.72,1.18]:[.84,1.47];
 if(kind==='bakery'||kind==='market'){
  for(const y of items){shelf(y);for(const x of [-.28,0,.28]){
   if(kind==='bakery'){part(u(x),y+.09,-.41,win*.225,.12,.29,[.60,.31,.11],9);ball(u(x),y+.17,-.41,Math.min(.115,win*.14),[.91,.61,.27]);part(u(x),y+.24,-.32,win*.12,.012,.09,[.98,.81,.47]);}
   else{part(u(x),y+.055,-.40,win*.24,.11,.23,wood);ball(u(x),y+.15,-.37,Math.min(.11,win*.13),x<0?[.79,.24,.20]:x>0?[.44,.72,.27]:[.93,.66,.22]);}
  }}
 }else if(kind==='bar'||kind==='cafe'){
  for(const y of items){shelf(y);for(const x of [-.29,-.04,.22]){const c=x===-.04?trim:kind==='bar'?[.56,.28,.12]:paper,h=kind==='bar'?.25:.12;round(u(x),y+h/2,-.39,Math.min(.081,win*.13),h,c,9);if(kind==='bar')round(u(x),y+h+.049,-.39,.025,.095,paper,9);}}
  if(kind==='bar')part(offset,2.09,-.82,win*.77,.042,.05,trim,1.8);
 }else if(['screen','transport','cinema','gallery'].includes(kind)){
  const flat=kind==='cinema'||kind==='gallery';const h=flat?1.18:.48;
  shelf(.82,metal);part(offset,1.48,-.68,win*.73,h,.08,[.10,.14,.18],9);
  part(offset,1.48,-.63,win*.62,h*.78,.03,trim,1);
  for(let j=0;j<3;j++)part(offset,1.48+(j-1)*h*.155,-.606,win*(.38-j*.05),.019,.013,[.76,.86,.86],.9);
  if(kind==='screen')for(const x of [-.28,.24])part(u(x),.97,-.35,win*.23,.22,.19,metal,9);
 }else if(kind==='textile'){
  part(offset,2.13,-.55,win*.91,.046,.08,metal,9);
  for(const x of [-.23,.23]){part(u(x),1.58,-.49,win*.29,.85,.11,x<0?trim:[.69,.45,.39],6);part(u(x),1.93,-.47,win*.39,.18,.09,x<0?trim:paper,6);}
 }else if(kind==='plants'){
  shelf(.59);for(const x of [-.24,.25]){round(u(x),.72,-.42,.12,.26,wood,9);ball(u(x),1.07,-.43,Math.min(.21,win*.26),trim);ball(u(x),1.27,-.49,.11,[.45,.66,.25]);}
 }else if(kind==='laundry'||kind==='recycle'||kind==='health'){
  part(offset,1.10,-.49,win*.77,.94,.42,kind==='health'?[.68,.80,.79]:metal,9);
  if(kind==='health'){part(offset,1.14,-.255,win*.43,.075,.025,trim,1.1);part(offset,1.14,-.251,.07,.43,.025,trim,1.1);}
  else{part(offset,1.17,-.254,win*.44,.43,.025,[.16,.24,.29],9);part(offset,1.44,-.251,win*.35,.04,.03,trim,.9);}
 }else{
  shelf(.83,metal);shelf(1.55);
  for(const x of [-.24,.25]){
   part(u(x),1.00,-.39,win*.28,.24,.25,trim,9);
   round(u(x),1.72,-.42,Math.min(.09,win*.14),.24,kind==='music'?wood:paper,9);
   if(kind==='tools')part(u(x),1.86,-.42,win*.19,.21,.11,metal,9);
  }
 }
}
for(const side of [-1,1]){box(side*9.47,.021,-35.5,2.65,.055,130,[.23,.26,.28],9);box(side*8.16,.061,-35.5,.15,.11,130,[.34,.38,.38],9);}
const vestiaireFacadeRanges=[];
function repaintVestiaireFacade(paint,{upload=true}={}){
 if(!paint)return;
 for(const {start,end,tone} of vestiaireFacadeRanges){
  const col=paint[tone];
  for(let i=start+6;i<end;i+=10){V[i]=col[0];V[i+1]=col[1];V[i+2]=col[2];}
 }
 if(upload&&gl&&activeGeometry===V){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);}
}
// A storefront carries its own silhouette and optical behavior, not one badge recolored.
const shopSignMode=kind=>({
 cafe:'porcelain',bakery:'oven',bar:'night',cinema:'marquee',screen:'circuit',plants:'canopy',
 market:'market',textile:'atelier',gallery:'gallery',health:'health',sport:'stride',
 music:'sound',transport:'terminal',tools:'precision',recycle:'loop',laundry:'utility',civic:'public'
})[kind]||'public';
function drawShopIdentity(part,lettering,kind,shop,width,fascia,typeColor,trim,font,quad){
 const mode=shopSignMode(kind),w=width,neon=streetNeonForShop(kind);
 const slab=(y,span,height,col,m=9)=>part(0,y,.14,w*span,height,.21,col,m);
 const rail=(u,y,span,c=neon,out=.288)=>part(u*w,y,out,w*span,.035,.037,c,1.42);
 const name=(y,span,h,col=typeColor,face=font,upper=false)=>lettering(shop.label,0,y,w*span,h,.313,col,face,upper);
 const caption=(text,y,col=typeColor)=>lettering(text,0,y,w*.80,.136,.315,col,'700 100px Verdana, sans-serif',true);
 if(mode==='porcelain'||mode==='oven'){
  // Warm ceramic, rounded shoulders and a separate small letter ribbon.
  quad([[-.47,3.47],[-.46,3.86],[-.34,4.12],[.34,4.12],[.46,3.86],[.47,3.47]],w,.263,[.34,.25,.18],8);
  rail(0,3.47,.91,[1,.68,.29]);
  if(mode==='oven'){for(const u of [-.35,-.21,.21,.35])rail(u,4.15,.059,[1,.62,.21]);caption('FOURNIL',3.36,'#ffcd85');}
  else{rail(-.34,4.0,.115,[1,.71,.38]);rail(.34,4.0,.115,[1,.71,.38]);caption(shop.venueId==='cantine'?'CUISINE DE QUARTIER':'CAFÉ DE QUARTIER',3.36,'#ffdbac');}
  name(3.76,.89,.49,'#fff0cf',mode==='oven'?'italic 800 100px Palatino, Georgia, serif':'italic 700 100px Georgia, serif');
 }else if(mode==='night'){
  // Black enamel and an asymmetrical blade. Deliberately unlike the café.
  quad([[-.48,3.33],[-.47,3.77],[-.27,4.12],[.48,4.12],[.45,3.52],[.30,3.33]],w,.265,[.083,.101,.118],21);
  rail(.15,4.04,.61,[1,.41,.15],.306);rail(-.23,3.43,.35,[.22,.63,.93],.302);
  for(let i=0;i<3;i++)part(w*(.368+i*.035),3.55+.09*i,.29,.027,.16,.055,[1,.55,.22],1.41);
  name(3.74,.80,.58,'#ffe8c7','italic 900 100px "Arial Black", Impact, sans-serif',true);
 }else if(mode==='marquee'){
  slab(3.78,.99,.92,[.115,.147,.177],21);slab(3.80,.91,.62,[.082,.11,.126]);
  rail(0,4.17,.99,[1,.65,.23]);rail(0,3.34,.99,[1,.65,.23]);
  for(let i=0;i<9;i++)part(w*(i-4)*.106,3.41,.30,.024,.024,.03,[1,.76,.42],1.65);
  name(3.87,.90,.47,'#fff0c9','800 100px Georgia, serif',true);caption('PROJECTIONS',3.61,'#ffe3ab');
 }else if(['circuit','terminal','precision'].includes(mode)){
  quad([[-.48,3.49],[-.48,3.96],[-.35,4.11],[.49,4.11],[.49,3.65],[.36,3.49]],w,.267,[.087,.17,.22],9);
  rail(.17,4.145,.64);rail(-.17,3.428,.60);
  for(let i=0;i<4;i++)part(-w*(.36+i*.032),4.085-.064*i,.291,.026,.09,.043,neon,1.32);
  name(3.83,.88,.47,typeColor,mode==='terminal'?'800 100px Verdana, sans-serif':'700 100px "Courier New", monospace',true);
  if(mode!=='precision')caption(mode==='circuit'?'MODULES · CIRCUITS':'DÉPARTS',3.55,'#a2e6f1');
 }else if(['canopy','market','loop'].includes(mode)){
  quad([[-.49,3.46],[-.48,3.94],[-.29,4.10],[.29,4.10],[.48,3.94],[.49,3.46]],w,.27,mode==='market'?fascia:[.147,.239,.171],9);
  for(const u of [-.385,.385])rail(u,3.68,.155,neon,.299);
  rail(0,3.38,.87);name(3.80,.84,.53,typeColor,font,mode==='loop');
 }else if(mode==='atelier'||mode==='gallery'){
  slab(3.81,.88,.64,[.145,.194,.21],21);
  rail(-.32,4.185,.29,neon);rail(.32,3.442,.29,neon);
  name(3.81,.78,.48,typeColor,'500 100px "Times New Roman", Georgia, serif',false);
 }else{
  slab(3.78,.91,.72,fascia,9);
  rail(0,mode==='stride'?4.17:3.382,.88);
  if(mode==='sound'){for(let i=0;i<5;i++)part((i-2)*w*.09,4.124,.294,.023,.11+.03*(i%3),.033,neon,1.22);}
  else for(const u of [-.437,.437])part(w*u,3.79,.274,.039,.50,.04,neon,.92);
  name(3.78,.80,.48,typeColor,font,mode!=='sound');
 }
 return mode;
}
function drawBakeryStreetRoom(b,door,width,{nx,nz,tx,tz,fx,fz}){
 const sx=(width-.13)/16.6,sy=.74,sz=.33,wall=9.82;
 // The road model and venue have different scales. Project the actual
 // bakery room into this bay, keeping the entry collision/interaction intact.
 carveStreetInteriorVolume(V,{door,nx,nz,tx,tz},{halfWidth:(width-.10)/2,near:.64,far:7.75,bottom:.04,top:3.35});
 const room=createInteriorRoom(b,{type:'venue',venueId:'boulangerie'},npcs,{managementTerminal:true});
 const api={box,tri,cylinder,sphere};
 const raw=[],before=vertices;vertices=raw;
 try{room.draw(premiumRoomPrimitives(api,room));drawPremiumCityRoom(api,room);}finally{vertices=before;}
 const roomMesh=clipCafeMesh(raw,(_x,z)=>wall-z);
 for(let i=0;i<roomMesh.length;i+=10){
  const x=roomMesh[i]*sx,z=(roomMesh[i+2]-wall)*sz-.035,ax=roomMesh[i+3]/sx,ay=roomMesh[i+4]/sy,az=roomMesh[i+5]/sz;
  const l=Math.hypot(ax,ay,az)||1;
  roomMesh[i]=fx+tx*x+nx*z;roomMesh[i+1]=roomMesh[i+1]*sy+.045;roomMesh[i+2]=fz+tz*x+nz*z;
  roomMesh[i+3]=(tx*ax+nx*az)/l;roomMesh[i+4]=ay/l;roomMesh[i+5]=(tz*ax+nz*az)/l;
 }
 for(const value of roomMesh)V.push(value);
}
function buildFacadeBay(b,door,width,shop){
 const nx=-Math.sin(door.yaw),nz=Math.cos(door.yaw),tx=nz,tz=-nx,side=Math.abs(nx)>.5;
 const [typeColor,trim,fascia,weight,family,kind]=facadeStyles[shop?.venueId]||['#eaf2fb',[.4,.62,.7],[.27,.31,.36],'700','Verdana','civic'];
 const font=weight+' 100px '+family+', sans-serif';
 const inset=side||Math.abs(b.x)>.01?.83:.54;
 const cafe=shop?.venueId==='cafe',fx=door.x-nx*(cafe?0:inset),fz=door.z-nz*(cafe?0:inset);
 if(cafe){
  const link=cafeStreetLink(door,width),shell=avenueGroundShells.find(g=>g.x===b.x&&g.z===b.z);
  if(shell){
   // Keep the hall and its neighbours solid; remove the ground shell only in this shop's bay.
   V.fill(0,shell.start,shell.end);
   const cx=shell.x+Math.sign(shell.x)*.60,cz=shell.z,hx=(shell.w-1.2)/2,hz=shell.d/2;
   if(side){
    for(const [a,e] of [[cz-hz,fz-width/2],[fz+width/2,cz+hz]])if(e>a)box(cx,2.25,(a+e)/2,hx*2,4.5,e-a,shell.c,shell.mat);
   }else{
    for(const [a,e] of [[cx-hx,fx-width/2],[fx+width/2,cx+hx]])if(e>a)box((a+e)/2,2.25,cz,e-a,4.5,hz*2,shell.c,shell.mat);
   }
  }
  const {s,nx,nz,tx,tz}=link;
  cafeStreetEntrance={...link,side,matrix:new Float32Array([
   s*tx,0,s*tz,0,0,1,0,0,s*nx,0,s*nz,0,fx-s*nx*CAFE_SILL,0,fz-s*nz*CAFE_SILL,1
  ])};
  const project=(x,z)=>link.toStreet(x,z);
  const room=createCafeAuroresRoom(b,{streetEntry:true});
  const previous=vertices;vertices=cafeStreetFallback;
  room.draw({
   box(x,y,z,w,h,d,col,m){const p=project(x,z);box(p.x,y,p.z,(side?d:w)*link.s,h,(side?w:d)*link.s,col,m);},
   cylinder(x,y,z,r,h,col,m,segments){const p=project(x,z);cylinder(p.x,y,p.z,r*link.s,h,col,m,segments);}
  },false);vertices=previous;
  const frame={box(x,y,z,w,h,d,col,m){const p=project(x,z);box(p.x,y,p.z,(side?d:w)*link.s,h,(side?w:d)*link.s,col,m);}};
  room.drawFrontage(frame);
 }
 const bakery=shop?.venueId==='boulangerie';
 if(bakery)drawBakeryStreetRoom(b,door,width,{nx,nz,tx,tz,fx,fz});
 const part=(u,y,out,w,h,d,c,m=0)=>{
  const start=V.length;box(fx+tx*u+nx*out,y,fz+tz*u+nz*out,side?d:w,h,side?w:d,c,m);
  if(shop?.venueId==='vetements'&&(c===fascia||c===trim))vestiaireFacadeRanges.push({start,end:V.length,tone:c===fascia?'fascia':'trim'});
 };
 function lettering(text,u,y,w,h,out,color,face='700 100px Verdana, sans-serif',upper=true){
  facadeLettering.push({text,x:fx+tx*u+nx*out,z:fz+tz*u+nz*out,y,nx,nz,tx,tz,width:w,height:h,color,font:face,upper});
 }
 const glass=[.105,.22,.27],carcase=[.16,.19,.21],stile=[.30,.34,.36],doorW=cafe?3.3*width/12:shop?Math.min(1.38,width*.47):Math.min(1.55,width*.76),height=shop?3.05:2.82;
 if(shop)storefrontClosureBoards.push({venueId:shop.venueId,
  x:fx+nx*.135,y:1.64,z:fz+nz*.135,nx,nz,tx,tz,width:doorW*.94,lines:null,key:null,geometry:null});
 if(!shop)part(0,1.43,0,width,2.86,.11,carcase,9);
 else if(!cafe)part(0,1.46,-.88,doorW,2.91,.11,carcase,9);
 const shape=(fn,u,y,out,r,h,col,m)=>fn(fx+tx*u+nx*out,y,fz+tz*u+nz*out,r,h,col,m);
 if(shop){
  if(!cafe)for(const q of [-1,1]){
   const win=Math.max(.17,(width-doorW)/2-.15),offset=q*(doorW/2+.07+win/2);
   if(!bakery)fillShopWindow({part,round:(...args)=>shape(cylinder,...args),ball:(u,y,out,r,c)=>sphere(fx+tx*u+nx*out,y,fz+tz*u+nz*out,r,c)},kind,offset,win,q,trim,fascia);
   part(offset-q*win*.36,1.49,.094,.024,2.12,.015,[.65,.77,.8],.35);
   part(offset,.36,.084,win,.27,.12,fascia,9);
   part(offset,2.63,.095,win,.07,.13,trim,.65);
   part(offset,1.13,.105,win,.036,.04,stile,9);
   if(win>1.05)part(offset+.13,1.49,.105,.033,2.27,.05,stile,9);
  }
  if(bakery){
   // Continuous plinth seals the meeting with the pavement. The upper
   // glazing looks onto the ovens, not onto low fixtures at the entrance.
   for(const q of [-1,1]){
    const w=(width-doorW)/2-.03,u=q*(doorW/2+w/2+.015);
    part(u,.49,.111,w,.96,.110,fascia,9);
    part(u,.98,.168,w,.04,.125,trim,.44);
   }
   part(0,2.83,.098,width-.08,.29,.18,fascia,9);
  }
  const plate=(points,w,out,col,mat)=>{
   const origin=points.reduce((a,b)=>[a[0]+b[0]/points.length,a[1]+b[1]/points.length],[0,0]);
   const point=([u,y])=>[fx+tx*u*w+nx*out,y,fz+tz*u*w+nz*out],n=[nx,0,nz],center=point(origin);
   for(let i=0;i<points.length;i++)tri(center,point(points[i]),point(points[(i+1)%points.length]),n,col,mat);
  };
  drawShopIdentity(part,lettering,kind,shop,width,fascia,typeColor,trim,font,plate);
  if(kind==='bakery'||kind==='market')for(let i=-3;i<=3;i++)part(i*width*.135,3.12,.20,width*.13,.092,.28,i%2?fascia:trim,9);
  part(0,3.12,.40,width*.97,.09,.52,[.15,.17,.16],20);
  part(0,3.12,.668,width*.91,.031,.018,streetNeonForShop(kind),1.45);
  part(0,3.065,.43,width*.70,.026,.05,[.98,.68,.34],1.04);
  if(kind==='civic')drawPremiumFacadeCrown(tri,{fx,fz,nx,nz,tx,tz,width,trim,kind});

 }
 for(const q of [-1,1]){
  part(q*(doorW/2+.04),1.29,.12,.087,2.57,.14,stile,9);
  if(shop)part(q*(width*.497),1.64,.11,.066,3.25,.18,fascia,9);
 }
 if(!cafe)part(0,1.3,.09,doorW,2.52,.06,glass,4);
 if(!cafe)part(0,2.57,.14,doorW+.08,.085,.14,stile,9);
 part(0,.054,.23,doorW+.12,.09,.42,stile,9);
 if(shop?.venueId!=='cafe')part(doorW*.35,1.17,.16,.059,.34,.06,[.73,.77,.77],9);
 if(!shop)part(0,height,.12,Math.min(width,1.72),.57,.18,fascia,9);
 if(shop)part(doorW*.25,shop.venueId==='cafe'?2.82:2.19,.136,.62,.29,.035,fascia,9);
 lettering(shop?b.address.number+' · '+shop.unit:String(b.address?.number||''),shop?doorW*.25:0,shop?(shop.venueId==='cafe'?2.82:2.19):height,shop?.55:1.1,shop?.18:.43,.218,'#edfff8');
 if(!shop){
  const titleW=Math.min(3.95,width+1.28),street=b.address?.street||'',tone=street.includes('Prismes')||street.includes('Verrières')?[.26,.66,1]:
    street.includes('Échos')||street.includes('Lucioles')?[.38,.88,.48]:[1,.62,.26];
  part(0,4.10,.21,titleW,.61,.15,[.16,.25,.28],9);
  part(0,4.41,.23,titleW*.97,.057,.145,[.36,.44,.46],21);
  part(0,3.80,.29,titleW*.92,.036,.046,tone,1.46);
  lettering(b.label,0,4.20,titleW*.91,.260,.287,'#f1f4e9','800 100px Verdana, sans-serif',false);
  lettering(street,0,3.99,titleW*.91,.159,.290,'#b8dbe1','600 100px Verdana, sans-serif',false);
 }
 if(!shop&&b.skybridges?.length){part(0,3.30,.20,Math.min(width,2.65),.32,.17,[.10,.21,.25],9);lettering('Passerelle · niveau 4',0,3.30,width*.94,.226,.294,'#beeee4','700 100px Verdana, sans-serif',false);}
}
drawEnclosedCityBackdrop(box,tri,sign=>facadeLettering.push(sign));
let facadeDecorIndex=0;
for(const b of explore.catalog.buildings){
 if(b.decorOnly)continue;
 const linked=new Set((typeof homeBalconies==='undefined'?[]:homeBalconies).filter(r=>r.buildingId===b.id).map(r=>r.floor));
 if(linked.size)drawAuroraResidentialBalconies({box,tri,cylinder},{...b,roomFloors:{...b.roomFloors,apartments:Object.fromEntries(Object.entries(b.roomFloors.apartments).filter(([,f])=>!linked.has(f)))}});
 else drawAuroraResidentialBalconies({box,tri,cylinder},b);
 buildFacadeBay(b,b.door,b.storefronts?.[0]?.hallWidth||2.05,null);
 if(drawIntroDecorFacade(tri,b,facadeDecorIndex))facadeDecorIndex++;
 const nx=-Math.sin(b.door.yaw),nz=Math.cos(b.door.yaw);
 facadeEmitters.push({x:b.door.x+nx*.03,y:3.79,z:b.door.z+nz*.03,nx,nz,rgb:Math.abs(b.x)<25?'242,166,90':'106,181,234'});
 poolUnderDoor(tri,b.door,1.46,[.095,.135,.151]);
 for(const shop of b.storefronts||[]){
  buildFacadeBay(b,shop.door,shop.width,shop);
  poolUnderDoor(tri,shop.door,shop.width,[.22,.143,.071]);
  const nx=-Math.sin(shop.door.yaw),nz=Math.cos(shop.door.yaw);
  facadeEmitters.push({x:shop.door.x-nx*.47,y:3.28,z:shop.door.z-nz*.47,nx,nz,rgb:'239,172,94'});
 }
}
for(const [i,space] of streetSpaces.spaces.entries()){
 const nx=-space.side,x=space.entrance.x,z=space.entrance.z,trim=[.35,.48,.39];
 box(x,3.46,z,.17,.73,4.3,[.25,.31,.28],9);
 for(const dz of [-2.07,2.07])box(x,1.78,z+dz,.21,3.56,.18,trim,9);
 drawPremiumGardenThreshold({box,tri},space.entrance,space.side,i);
 const px=x-nx*.108;
 box(px,2.91,z,.097,.27,3.08,[.13,.24,.28],21);
 facadeLettering.push({text:'avenue des Aurores',x:px-nx*.055,z,y:2.91,nx:-nx,nz:0,tx:0,tz:nx,width:2.95,height:.198,color:'#c7e9ee',upper:false});

 facadeLettering.push({text:space.title,x:x+nx*.105,z,y:3.46,nx,nz:0,tx:0,tz:-nx,width:3.85,height:.52,color:'#eaf9db'});
}
for(const bay of urbanBays){drawUrbanBay({box,cylinder,tri,letter:sign=>facadeLettering.push(sign)},bay);drawPremiumStreetBay({box,tri},bay);drawIntroDecorStreetBay(tri,bay);}
for(const spot of Object.values(GARDEN_ACTIVITY_SPOTS)){
 box(spot.x,.014,spot.z,2.96,.02,2.96,[.23,.37,.33],8);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;box(spot.x+Math.cos(a)*1.31,.031,spot.z+Math.sin(a)*1.31,.12,.014,.12,[.72,.76,.61],5);}
}
for(const space of streetSpaces.spaces)for(const obj of streetSpaces.colliders.filter(o=>o.spaceId===space.id)){
 contactShadow(tri,obj.x,.039,obj.z,obj.w*.62,obj.d*.65,-space.side*.26,-.38,.77,10,[.125,.155,.148]);
}
repaintVestiaireFacade(activeVestiairePaint,{upload:false});
if(avenueArtTrial({qa:qaMode,request:query.get('artTrial')}))facadeLettering.push(avenuePrismDecal());
applyFacadePaint(tri,facadeLettering);
if(cafeStreetEntrance)carveCafeStreetVolume(V,cafeStreetEntrance);
if(gl){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);}
const labels=npcs.map(n=>{const el=document.createElement('div');el.className='npc-label';el.textContent=n.name;$('#npcLabels').append(el);
 const action=document.createElement('small');action.className='npc-visible-action';action.hidden=true;
 const thought=document.createElement('small');thought.className='npc-visible-thought';thought.hidden=true;
 el.append(action,thought);return el});
function cantinePlateContext(){
 const venueId=explore.current?.venueId,indoors=venueId==='cantine',paused=!started||life.paused||document.hidden;
 return {indoors,venueId,paused,stations:explore.room?.activityStations,cooking:indoors?foodChain?.menu(life.minute).cooking:null};
}
function visibleActionFor(n){
 if(!n)return null;
 if(n.id==='diego'&&n.photoPose)return {pose:'work',label:'Cadre une photo de la galerie'};
 const indoors=explore.indoors;
 const outdoorArea=!indoors&&streetSpaces.spaces.some(({bounds:b})=>n.x>=b.minX&&n.x<=b.maxX&&n.z>=b.minZ&&n.z<=b.maxZ);
 const venueId=explore.current?.venueId;
 const screening=venueId==='cinema'?cinemaAudienceProjection({roomId:explore.room?.id,native:activeCinemaFilm,
  live:cinemaSurfaceCases.live(),other:!!(externalCinema||nativeScreenCheck),paused:life.paused||document.hidden}):null;
 return resolveVisibleResidentActivity(residentNeedsPresentation(n),{...cantinePlateContext(),indoors,outdoorArea,reducedMotion,screening,
  construction:!indoors&&n.plan?.directorTag==='build'?cityDirector.constructionCue(n.id,life.minute):null});
}
function residentNeedsPresentation(n){
 if(n.activityPose==='cafe-wash'&&!cafeDishes.view().working)return {...n,activityPose:'idle'};
 if(explore.current?.venueId==='jardin'&&n.motionPhase==='active'&&!n.walking&&n.plan?.gardenWorkStation&&
   explore.room?.activityStations.some(s=>s.id===n.activityStationId&&s.greenhouseBay===n.plan.gardenWorkStation))
  return {...n,activityPose:'garden-tend'};
 const served=n.activityStationId&&n.motionPhase==='active'&&cityDirector.residentDrinkCue(n.id,life.minute);
 return served?{...n,observedDrink:served}:n;
}
function person(n,t,taxi=null){const visual=residentCostumeRender(n.id);if(visual.pending&&!taxi)return;const design=residentCostume(n.id);if(design)n={...n,height:design.height};const activity=taxi?null:visibleActionFor(n);const motion=n.held&&chatNpc?.id===n.id?{...n,conversationGesture:performance.now()<chatVoiceUntil&&!dialogueRequests.get(n.id)?'talk':'listen'}:activity?{...n,activityPose:activity.pose,visibleGesture:activity.gesture}:n;const dist=Math.hypot(n.x-player.x,n.z-player.z),detail=taxi&&dist<9?2:getResidentDetail({distance:dist,webgl:!!gl,mode:graphics.quality,tier:budget.tier,farDetail:budget.farDetail}),mesh=poseCache.mesh(presentWalkingResident({...motion,...visual,reduceMotion:reducedMotion,wardrobe:styling.forActor(n)?.outfit}),samplePoseTime(n.held&&chatNpc?.id===n.id?t:n.motionTime??t,{mode:dist>16?'eco':graphics.quality,tier:budget.tier,animationHz:dist>16?Math.min(18,budget.animationHz):budget.animationHz,speed:life.speed}),detail,{sampleGait:dist>16||graphics.quality==='eco'||(graphics.quality==='auto'&&budget.tier>0)}),desired=n.held?Math.atan2(player.x-n.x,player.z-n.z):(activity?.gesture==='survey'&&n.outdoorWork?.key===n.plan?.key?life.get(n.id)?.heading??n.heading:n.heading)+(!reducedMotion&&n.walking&&alcohol.stage(n.id)>=2?.12*Math.sin(t*3):0),scene=explore.current?JSON.stringify(explore.current):'street',heading=taxi?Math.PI-taxi.yaw:residentOrientations.resolve(n.id,desired,presentationDelta,scene);const cs=Math.cos(heading),sn=Math.sin(heading),height=taxi?(taxi.scale??Math.min(.60*(n.height||1),.59)):n.height||1,width=(design?.width??(1+(n.skin%3)*.045))*(nutrition?.report(n.id)?.bodyScale||1);
if(!taxi&&Number.isFinite(mesh.labelHeight)){residentLabelHeights.set(n.id,mesh.labelHeight);speechHeadHeights.set(n.id,(n.roofHeight||0)+mesh.labelHeight);}
const hs=Math.sin(mesh.headYaw||0),hc=Math.cos(mesh.headYaw||0),twist=mesh.torsoYaw||0,shift=mesh.weight||0;
for(const [arr,bob,turnHead]of [[mesh.body,mesh.bob,true],[mesh.limbs,0,false]])for(let i=0;i<arr.length;i+=10){
 let x=arr[i],z=arr[i+2],nx=arr[i+3],nz=arr[i+5];
 if(turnHead&&hs&&i>=mesh.headStart){const x0=x,nx0=nx;x=x0*hc+z*hs;z=z*hc-x0*hs;nx=nx0*hc+nz*hs;nz=nz*hc-nx0*hs;}
 if(turnHead&&twist){const upper=Math.max(0,Math.min(1,(arr[i+1]-.94)*2.1));const a=twist*upper,x0=x,nx0=nx;x+=z*a+shift*(1-upper*.45);z-=x0*a;nx+=nz*a;nz-=nx0*a;}
 x*=width*(taxi?.xScale??1);z*=taxi?.zScale??1;D.push(n.x+x*cs+z*sn,(n.roofHeight||0)+(arr[i+1]+bob)*height,n.z-x*sn+z*cs,nx*cs+nz*sn,arr[i+4],-nx*sn+nz*cs,arr[i+6],arr[i+7],arr[i+8],arr[i+9]);
}
// The cast direction comes from the closest side of the avenue; indoors it
// follows the room fill. The depth-tested floor occludes shadows behind props.
if(taxi)return;
const inner=explore.indoors,nearSide=Math.sign(n.x)||1,off=inner?.23:.45,y=(n.roofHeight||0)+(inner?.041:.061);
contactShadow(tri,n.x,y,n.z,.42,.38,-nearSide*off,inner?.27:.60,.88,dist<13?10:6);
}
const playerGreetings=createPlayerGreetings({curiousCity:true,groundedFirstContact:true,warmup:2.5,poll:1.55,globalCooldown:17,individualCooldown:85,linger:9});
let greetedSignal=null;
const greetingBubble=createPlayerGreetingBubble($('#npcLabels'),offer=>respondPlayerGreeting(offer),{
 onDismiss:()=>{playerGreetings.dismiss();greetingBubble.update(null,null);},
 onSignal:offer=>{if(greetedSignal===offer.id)return;greetedSignal=offer.id;soundscape.cue('contact');}
});
const nearbyReplies=createNearbyResidentReplies(),familiarPassers=createFamiliarPassers();
let visibleNearbyReply=null;
const nearbyReplyBubble=createPlayerGreetingBubble($('#npcLabels'),respondNearbyReply,{
 direct:true,onDismiss:r=>{nearbyReplies.take(r.actorId,r.id);visibleNearbyReply=null;nearbyReplyBubble.update(null,null);}
});
function respondNearbyReply(r=visibleNearbyReply){
 if(!r||r!==visibleNearbyReply||nearbyReplyBubble.el.hidden||chatNpc||life.paused||document.hidden||$('dialog[open]')||r.scene!==explore.escortScene())return false;
 const n=renderNpcs.find(a=>a.id===r.actorId);
 if(!n||!residentWithinReach(n.id)){toast('Approche-toi de '+r.name+' pour lui répondre.');return true;}
 if(!life.availability(n.id).canTalk){openChat(n);return true;}
 openChat(n,r.passing?r.text:undefined,{resume:!r.passing});return true;
}
function queueNearbyReply(n,text,request){
 if(chatNpc?.id===n.id||!started||request.nearbyScene!==explore.escortScene?.())return;
 nearbyReplies.queue({id:n.id,name:n.name,text,scene:request.nearbyScene,time:performance.now()/1000});
}
function paintNearbyReply(vp,eye,enabled,playerMoved=false){
 visibleNearbyReply=null;let pos=null;
 if(enabled&&!life.paused){
  let walls;
  const time=performance.now()/1000,scene=explore.escortScene();
  const anchor=actor=>{
   const head=actor&&speechHeadHeights.get(actor.id);
   if(!actor||!residentWithinReach(actor.id)||!Number.isFinite(head))return null;
   walls??=explore.indoors?(explore.room?.colliders||[]):allStreetColliders.filter(colliderLive);
   if(!isPlayerGreetingSightClear(eye,actor,walls,head-.16))return null;
   return speechBubbleAnchor(project(vp,actor.x,head,actor.z),{width:innerWidth,height:innerHeight});
  };
  const pass=familiarPassers.step({time,scene,player,moving:playerMoved,enabled:worldSession.owned&&!escort.active,
   actors:renderNpcs,memory:id=>familiarGreetingMemory(histories[id]),visible:actor=>!!anchor(actor),
   blocked:new Set(ambientLines.flatMap(l=>l.members||[l.speakerId,l.listenerId]))});
  if(pass)nearbyReplies.queue(pass);
  visibleNearbyReply=nearbyReplies.view({time,scene,visible:id=>!!(pos=anchor(renderNpcs.find(a=>a.id===id)))});
 }
 const shown=nearbyReplyBubble.update(visibleNearbyReply,pos?{sx:pos.x,sy:pos.y}:null);
 if(shown){nearbyReplyBubble.el.style.setProperty('--speech-tail',pos.tail+'px');greetingBubble.update(null,null);}
 return shown;
}
function greetingRelationship(n){
 const tie=getRelationship(relationships,n.id);
 const ownHistory=histories[n.id]||[];
 const userTurns=ownHistory.filter(t=>t.role==='user').slice(-7).map(t=>t.content);
 const lastTopic=userTurns.toReversed().map(t=>/\b(?:réparer|réparation|prototype|ordinateur)\b/i.test(t)?'craft':
  /\b(?:enquête|revenir|retour|passé|arrivée)\b/i.test(t)?'inquiry':/\b(?:emploi|travail|métier)\b/i.test(t)?'work':null).find(Boolean);
 const periodSpeech=periodSpeechClue(ownHistory);
 return {trust:tie.trust,lastTopic,periodSpeech:periodSpeech&&!ownHistory.some(t=>t.role==='assistant'&&t.content?.includes('« '+periodSpeech+' »'))?periodSpeech:null,
  noticeArrivalClothes:!ownHistory.some(t=>t.role==='assistant'&&/ta tenue|ton vêtement/i.test(t.content)),
  missionLine:cityRequests.greet(n.id),canInvite:residentMayInvite(relationships,n.id)};
}
function neighbourhoodOutreachOffer(n){
 const plan=n.plan;
 if(n.id!=='ines'||plan?.stage!=='neighbour-outreach'||typeof plan.outreachId!=='string'||neighbourLife.speakingWith(n.id).length)return null;
 const target=plan.outreachTarget&&renderNpcs.find(peer=>peer.id===plan.outreachTarget);
 if(target&&Math.hypot(target.x-n.x,target.z-n.z)<3.2)return null;
 return {kind:'recruitment',key:plan.outreachId,text:'Salut, moi c’est Inès. Je prépare une rencontre entre voisins. Y a-t-il un sujet que tu voudrais qu’on aborde ?'};
}
function greetingAnchor(n,vp){
 const p=project(vp,n.x,(n.roofHeight||0)+(residentLabelHeights.get(n.id)||2.2),n.z);
 const pos=speechBubbleAnchor(p,{width:innerWidth,height:innerHeight});
 return pos?{sx:pos.x,sy:pos.y,tail:pos.tail}:null;
}
function respondPlayerGreeting(offer=playerGreetings.offer){
 if(!offer||chatNpc||life.paused||$('dialog[open]')||document.hidden||greetingBubble.el.hidden)return false;
 const n=renderNpcs.find(n=>n.id===offer.actorId);
 if(!n||Math.hypot(n.x-player.x,n.z-player.z)>3.85||!life.availability(n.id).canTalk)return false;
 const welcome=playerGreetings.take(offer.id,n.id);if(!welcome)return false;
 if(welcome.mission)cityRequests.markGreeted(n.id);
 greetingBubble.update(null,null);
 if(welcome.invitation){
  const accepted=acceptResidentInvitation(relationships,n.id);
  if(!accepted.accepted){toast('La visite n’est plus proposée.');return true;}
  relationships=accepted.state;openChat(n,welcome.text);
  toast('Invitation reçue. Tu peux retrouver son appartement dans Lieux & adresses.');saveLife();return true;
 }
 openChat(n,welcome.text);
 if(welcome.escort&&chatNpc?.id===n.id){
  const host=$('#messages'),actions=textEl('div','','escort-actions');
  actions.append(actionButton(welcome.escort.kind==='lead'?'Je te suis':'Viens avec moi',()=>{
   actions.remove();answerEscort(n,welcome.escort.kind==='lead'?'Je te suis.':'Viens avec moi.',welcome.escort);
  }),actionButton('Pas maintenant',()=>{actions.remove();if(welcome.escort.ritual)walkRituals.delay(n.id,life.minute);recordResidentLine(n,'Pas maintenant.','Pas de souci. On se croisera plus tard.');}));
  if(welcome.escort.ritual)actions.append(actionButton('Ne plus proposer cette promenade',()=>{
   actions.remove();walkRituals.delay(n.id,life.minute,true);recordResidentLine(n,'Je préfère qu’on ne reprenne pas cette promenade.','D’accord. Je n’en ferai pas une habitude.');
  }));
  host.append(actions);host.scrollTop=host.scrollHeight;
 }
 return true;
}
let storefrontClosureSampleAt=-Infinity,storefrontClosureMinute=-1;
function appendStorefrontClosureBoards(eye,now){
 if(!started||explore.indoors||airPlayer||airRoof)return;
 const minute=Math.floor(life.minute);
 if(minute!==storefrontClosureMinute||now-storefrontClosureSampleAt>=.25){
  const residentLocations=explore.residentLocations();
  for(const board of storefrontClosureBoards){
   board.lines=storefrontClosureLines(getVenueServiceStatus(board.venueId,{minute,catalog:serviceCatalog,residents:npcs,residentLocations}),minute);
  }
  storefrontClosureSampleAt=now;storefrontClosureMinute=minute;
 }
 for(const board of storefrontClosureBoards){
  if(!board.lines||Math.hypot(board.x-eye[0],board.z-eye[2])>16||
     (eye[0]-board.x)*board.nx+(eye[2]-board.z)*board.nz<=0)continue;
  const key=board.lines.join('\n');
  if(key!==board.key){
   const verticesBefore=vertices,mesh=[];vertices=mesh;
   try{drawStorefrontClosure({tri},board,board.lines,applyFacadePaint);}finally{vertices=verticesBefore;}
   board.key=key;board.geometry=mesh;
  }
  for(const v of board.geometry)D.push(v);
 }
}
let cafeAvenueView=null;
function drawCafeThresholdView(){
 if(!cafeStreetEntrance)return;
 cafeAvenueView??=cafeViewOfStreet(V,cafeStreetEntrance);
 for(const v of cafeAvenueView)vertices.push(v);
}
function drawCafeStreetDoor(){
 const link=cafeStreetEntrance;if(!link||explore.indoors)return;
 const board=storefrontClosureBoards.find(b=>b.venueId==='cafe');
 const p=link.toRoom(player.x,player.z);
 cafeStreetDoor=stepCafeEntrance(cafeStreetDoor,{x:board?.lines?100:p.x,z:CAFE_SILL+(p.z-CAFE_SILL)*link.s,depth:14,dt:life.paused?0:presentationDelta,reducedMotion});
 if(Math.hypot(player.x-link.door.x,player.z-link.door.z)>24)return;
 if(!gl||!cafeAurores.ready)for(const v of cafeStreetFallback)D.push(v);
 const leafBox=(x,y,z,w,h,d,col,mat=9)=>{
  const p=link.toStreet(x,z);
  box(p.x,y,p.z,link.s*(link.side?d:w),h,link.s*(link.side?w:d),col,mat>=2?9:mat);
 };
 // The custom renderer draws actual glass from inside. Outside, keep the pane
 // unobstructed instead of substituting the old opaque city glass material.
 for(const side of [-1,1])drawCafeEntranceLeaf({box:leafBox},{side,phase:cafeStreetDoor.phase,depth:14});
}
function walkCafeThreshold(x,z){
 const link=cafeStreetEntrance;
 if(!link||airGroundResidence||explore.seated)return false;
 if(explore.indoors){
  if(explore.current?.venueId!=='cafe'||z<6.60||z<=player.z||Math.abs(x)>1.17||cafeAurores.state().entry<.85)return false;
  const at=link.toStreet(x,CAFE_SILL+.50/link.s);
  if(!isCafeStreetSafe(at))return false;
  return explore.crossCafeThreshold('exit',{...at,yaw:player.yaw+link.door.yaw,pitch:player.pitch});
 }
 const from=link.toRoom(player.x,player.z),to=link.toRoom(x,z);
 const edge=CAFE_SILL+.22/link.s;
 if(from.z<edge||to.z>=edge||Math.abs(to.x)>1.65-.25/link.s||cafeStreetDoor.phase<.85)return false;
 return explore.crossCafeThreshold('enter',{x:to.x,z:6.42,yaw:player.yaw-link.door.yaw,pitch:player.pitch});
}
function isCafeStreetSafe({x,z}){
 return playerGroundAccess(x,z)&&!allStreetColliders.some(b=>Math.abs(x-b.x)<b.w/2+.23&&Math.abs(z-b.z)<b.d/2+.23&&colliderLive(b));
}

function dynamic(t,ambientTime,ambientEnabled,vp,eye,wallTime,playerMoved=false,cabinDt=0){speechHeadHeights.clear();D.length=0;parkGlass.length=0;vertices=D;
 if(explore.current?.venueId==='marche'&&playerShop)drawMarketGardenShelf({box,cylinder},playerShop.marketGardenShelf());
 if(started&&!airRoof&&!airPlayer&&!document.hidden){
  const room=explore.indoors?explore.room:null;
  const tablet=!room?publicTablets.nearby(player,{isStreet:true,seated:!!explore.seated}):null;
  const streetTerminal=!room&&!tablet?streetSpaces.hotspots.find(h=>h.kind==='management-terminal'&&Math.hypot(player.x-h.x,player.z-h.z)<=2.25):null;
  const echo=selectEchoProjection({player,room,tablet,tabletShell:tablet&&publicTablets.tablets.find(t=>t.id===tablet.tabletId),streetTerminal});
  if(echo)drawEchoProjection({tri},echo,reducedMotion||life.paused?0:t*.68);
 }
 if(started&&!explore.indoors&&!airRoof){
  const layout=cantineStreetLocker();
  if(layout&&Math.hypot(player.x-layout.face.x,player.z-layout.face.z)<42){
   const {face,yaw}=layout, sx=Math.sin(yaw),cz=Math.cos(yaw),side=Math.abs(sx)>.70;
   const slab=(off,y,w,h,d,color,mat)=>box(face.x-sx*off,y,face.z+cz*off,side?d:w,h,side?w:d,color,mat);
   slab(0,1.02,1.13,1.14,.40,[.13,.22,.24],9);
   slab(.22,1.17,.99,.50,.06,[.30,.42,.45],9);
   slab(.26,1.26,.48,.036,.027,[.19,.67,.61],4);
   const occupied=supply.transport()?.status==='locker';
   slab(.26,1.54,.77,.043,.035,occupied?[.97,.52,.12]:[.22,.75,.70],2);
   slab(.26,.62,.72,.027,.032,[.58,.64,.65],9);
   slab(.24,.76,.86,.17,.06,[.16,.29,.38],9);
   slab(.28,.80,.63,.033,.026,foodChain?.transport()?.status==='locker'?[.39,.78,1]:[.25,.37,.44],3);
   slab(0,.21,.81,.40,.31,[.08,.15,.17],9);slab(0,.045,.99,.082,.43,[.30,.36,.38],9);
  }
 }
 if(airRoof?.id===GARDEN_ROOF_ID)drawRoofCrop();if(explore.current?.venueId==='cafe')drawCafeMachine();if(started){const aspect=innerWidth/Math.max(1,innerHeight);drawPlayerHeldObject(explore.heldObject,{player,eye,aspect},{box,cylinder,tri});
 for(const item of explore.droppedObjects){if(Math.hypot(player.x-item.x,player.z-item.z)<22)drawDroppedPlayerObject(item,{box,cylinder,tri});}
 for(const b of explore.visibleLuggage){const {x,z}=b.location.pos;if(Math.hypot(player.x-x,player.z-z)>24)continue;
 const [w,h,d]=b.model==='suitcase'?[.55,.25,.33]:b.model==='backpack'?[.39,.40,.25]:[.35,.23,.20];box(x,h*.5,z,w,h,d,[.18,.34,.36]);box(x,h+.03,z,w*.32,.055,d*.19,[.55,.69,.67]);box(x,h*.56,z+d*.505,w*.57,.025,.024,[.73,.53,.23]);}
 }renderNpcs=airRoof?[...airRoofGuests].filter(([,entry])=>entry.roof.id===airRoof.id).map(([id,entry])=>roofResidentView(id,entry)):
  explore.visibleResidents().filter(n=>!airRiders.has(n.id)&&!airRoofGuests.has(n.id)&&!airNpcTransfers.has(n.id));
 if(explore.current?.venueId==='cafe'){
  cafeAurores.observeBathroom(explore.room,player,renderNpcs);
  if(!inCafeBathroom(player,.10))renderNpcs=renderNpcs.filter(n=>!inCafeBathroom(n,.03));
 }
 if(started&&explore.indoors){
  const cabin=explore.privacyCabinFrame(renderNpcs,cabinDt);
  if(cabin){
   const {door,layout}=cabin;
   const shellTri=(...args)=>{if(args[5]!==43)return tri(...args);const v=vertices;vertices=parkGlass;tri(...args);vertices=v;};
   drawIndoorSanitaryCabin({box,tri:shellTri},layout,door);
   if(door.opaque&&!door.inRoom(player))renderNpcs=renderNpcs.filter(n=>!door.inRoom(n));
   renderNpcs=renderNpcs.map(n=>explore.presentResidentWc(n,reducedMotion));
  }
 } else if(started)explore.privacyCabinFrame(null,0);
 if(started&&!explore.indoors){
  parkWcNpc.publish();
  const wcOpaque=parkToiletDoor.opaque;
  if(Math.hypot(eye[0]-26.45,eye[2]+35)<45){
   const shellTri=(...args)=>{if(args[5]!==43)return tri(...args);const v=vertices;vertices=parkGlass;tri(...args);vertices=v;};
   drawParkToiletShell({box,tri:shellTri},wcOpaque);drawParkToiletDoor({box,tri:shellTri},parkToiletDoor.phase,wcOpaque);
  }
  // An opening is traversable, but it must not expose a model still inside.
  if((airRoof||airPlayer||!parkToiletOccupant(player))&&parkToiletDoor.opaque)renderNpcs=renderNpcs.filter(n=>!parkToiletOccupant(n));
  renderNpcs=renderNpcs.map(n=>parkWcNpc.pose(n,reducedMotion));
 }

 const trolley=gardenTrolley.view(),flourFreight=bakeryOven.view().freight;
 if(explore.current?.venueId==='jardin'&&(!trolley||trolley.back!==null))drawGardenTrolley(-5.06,2.42,0,null);
 for(const n of renderNpcs){
  if(n.motionQueued||!Number.isFinite(n.x)||!Number.isFinite(n.z))continue;
  if(trolley&&gardenTrolley.owns(n.id)&&['deliver','cart-return'].includes(n.plan?.foodDuty)){
   const heading=n.heading||0;
   drawGardenTrolley(n.x+Math.sin(heading)*.48,n.z+Math.cos(heading)*.48,heading,trolley);
   continue;
  }
  const retailLoad=playerShop?.retailFreightOf(n.id);
  if(retailLoad?.carrier===n.id){
   const h=n.heading||0,x=n.x+Math.sin(h)*.29,z=n.z+Math.cos(h)*.29,soil=retailLoad.venue==='marche';
   box(x,1.00,z,.42,.24,.30,soil?[.29,.36,.24]:[.24,.53,.55],6);
   box(x,1.13,z,.43,.035,.31,retailLoad.item==='engrais_toit'?[.39,.77,.62]:soil?[.63,.54,.31]:[.39,.78,.71],7);
   box(x,1.03,z+.152,.15,.09,.007,[.91,.65,.28],6);
   continue;
  }
  const localBag=carryingGardenFlour(n.id)&&n.plan?.stage==='four-jardin';
  if(localBag||(n.id==='miko'&&flourFreight?.carriedAt!=null&&flourFreight.receivedAt===null&&n.plan?.stage==='four-livraison')){
   const h=n.heading||0,x=n.x+Math.sin(h)*.29,z=n.z+Math.cos(h)*.29;
   box(x,1.0,z,.33,.28,.26,[.57,.43,.28],6);
   box(x,1.132,z,.28,.022,.22,[.77,.65,.40],6);
   box(x,1.01,z,.34,.068,.27,localBag?[.27,.62,.47]:[.72,.53,.26],6);
   continue;
  }
  const crate=supply.cantineCargo(n.id);
  if(!crate&&foodChain?.duty(n.id)?.task!=='deliver')continue;
  const front=n.heading||0,x=n.x+Math.sin(front)*.29,z=n.z+Math.cos(front)*.29;
  const color=crate?.source==='jardin'?[.38,.77,.49]:crate?[.91,.63,.25]:[.65,.76,.54];
  box(x,1.00,z,.42,.24,.30,[.29,.42,.50],6);
  box(x,1.10,z,.43,.035,.31,color,1.5);
  if(crate)for(const side of [-1,1])box(x+side*.145,1.122,z,.036,.012,.28,[.15,.21,.25],6);
 }
 const roomKey=socialScene(explore.current);
 const keepNearbyWhileReading=observerAllowsNearby({reading:$('#cityObserver')?.open===true,started,ownsWorld:worldSession.owned,
  paused:life.paused,hidden:document.hidden,airborne:!!(airPlayer||airRoof),directChat:!!chatNpc});
 if(ambientEnabled&&!document.hidden)startStreetContactWalk(ambientTime);
 if(!airPlayer&&!airRoof)maybeShopGreeting(ambientEnabled);
 // Advance the whole city's social layer even while Cindy reads a menu or
 // talks to somebody. Only the presentation depends on her location.
 if(started){
 tickCityCommunication();witnessResidentDirections();
 const elapsed=supplyElapsed;supplyElapsed=undefined;
 supply.advance({minute:life.minute,elapsed,locate:groundedSocialLocation,paused:life.paused});
 alcohol.advance(life.minute,{elapsed,paused:life.paused});
 renovation.advance({minute:life.minute,elapsed,locate:groundedSocialLocation,paused:life.paused});
 initiatives.advance({minute:life.minute,locate:locateNeighbour,paused:life.paused});
 observeResidentReflections();
 personalInitiatives.advance({minute:life.minute,locate:locateNeighbour,locateWitness:groundedSocialLocation,paused:life.paused});
 if(!life.paused)careers.refresh(life.minute);
 foodChain.advance({minute:life.minute,paused:life.paused||document.hidden});advanceBakeryOven();advanceBakeryFreight();advanceGardenFlour();tickGardenTrolley();advanceCivicPlans();crafting.advance({minute:life.minute,locate:groundedSocialLocation,paused:life.paused});influence.advance({minute:life.minute,locate:groundedSocialLocation,paused:life.paused});ambitions.advance({minute:life.minute,locate:ambitionLocation,paused:life.paused});outings.advance({minute:life.minute,locate:groundedSocialLocation,paused:life.paused});training.advance({minute:life.minute,locate:groundedSocialLocation,paused:life.paused});residentGoals.advance({minute:life.minute,locate:groundedSocialLocation,station:witnessedGoalStation,paused:life.paused||document.hidden});inventions.advance({minute:life.minute,locate:groundedSocialLocation,paused:life.paused});neighbourLife.advance({time:ambientTime,minute:life.minute,paused:life.paused,locate:groundedSocialLocation,visibleRoom:roomKey,observer:(ambientEnabled||keepNearbyWhileReading)&&!airRoof?player:null,visibleActors:escort.active?renderNpcs.filter(n=>n.id!==escort.active.id):renderNpcs});}
 ambientLines=ambientEnabled&&!life.paused?neighbourLife.view({time:ambientTime,room:roomKey,visible:renderNpcs,observer:player}):[];
 life.setAmbientParticipants(ambientLines.find(line=>line.hold&&!line.hold.some(p=>p.id===escort.active?.id))?.hold||[],{time:ambientTime,paused:life.paused});
 if(ambientLines.length){
  const actors=new Map(renderNpcs.map(n=>[n.id,n])),poses=new Map();
  for(const l of ambientLines){for(const id of l.members||[l.listenerId])if(id!==l.speakerId)poses.set(id,[l.speakerId,'listen']);poses.set(l.speakerId,[l.listenerId,l.approaching?'listen':'talk']);}
  renderNpcs=renderNpcs.map(n=>{
   const pose=poses.get(n.id);if(!pose||n.walking||n.held)return n;
   const partner=actors.get(pose[0]);
   return {...n,heading:n.activityPose?.startsWith('sit')?n.heading:Math.atan2(partner.x-n.x,partner.z-n.z),conversationGesture:pose[1]};
  });
 }
 let greetingWalls;
 const obstacles=()=>greetingWalls??=(explore.indoors?[...(explore.room?.colliders||[]),...cityProps.colliders(explore.current,life.minute,wallTime)]:allStreetColliders.filter(colliderLive));
 playerGreetings.tick({time:ambientTime,enabled:ambientEnabled&&!life.paused,scene:roomKey,venueId:explore.current?.venueId,minute:life.minute,player,actors:renderNpcs,
  isMet:n=>seen.has(n.id),outreachOffer:neighbourhoodOutreachOffer,escortOffer:(n,options)=>{
   if(escort.active)return null;
   if(roomKey==='street'){
    const tie=getRelationship(relationships,n.id);
    const ritual=walkRituals.offer(n.id,{minute:life.minute,trust:tie.trust,blocked:!!tie.repairNeeded});
    const point=ritual?.landmark,d=point&&Math.hypot(point.x-n.x,point.z-n.z);
    if(d>=3.7&&d<31&&escortCanStand(point.x,point.z)&&!escortDecision(n,{reason:true},tie))return ritual;
   }
   return escortIdea(n,{...options,landmark:escortLandmark(n)});
  },blocked:new Set([...ambientLines.flatMap(l=>l.members||[l.speakerId,l.listenerId]),escort.active?.id]),canTalk:n=>life.availability(n.id).canTalk,
  isVisible:n=>!!greetingAnchor(n,vp)&&isPlayerGreetingSightClear(eye,n,obstacles(),(residentLabelHeights.get(n.id)||2.2)-.18),
  obstacles,canStand:(x,z)=>explore.indoors?explore.canMove(x,z):streetPositionSafe(x,z,.29),playerSeated:!!explore.seated,relationship:greetingRelationship,publicPlace:roomKey==='street'||explore.current?.type==='venue'&&!RELATIONSHIP_VENUES.some(v=>v.id===explore.current.venueId),playerMoving:playerMoved});
 if(playerGreetings.presenting)renderNpcs=renderNpcs.map(playerGreetings.present);
 if((gl||soft)&&started&&!life.paused&&!chatNpc&&!$('dialog[open]')&&explore.current?.venueId==='galerie'){
  const actor=renderNpcs.find(n=>n.id==='diego'&&n.motionPhase==='active'&&n.activityStationId&&!n.walking&&!n.held&&!n.busy&&
   n.plan?.kind==='work'&&n.plan.place==='galerie'&&!neighbourLife.speakingWith('diego').length&&
   Math.hypot(n.x-player.x,n.z-player.z)<18);
  const place=explore.current;
  if(actor&&residentPresence(actor).loc?.buildingId===place.buildingId){
   const aimed={...actor,photoPose:true,heading:Math.atan2(-actor.x,-actor.z)};
   if(diegoAlbum.canTake({actor:aimed,location:place,minute:Math.floor(life.minute)})){
    renderNpcs=renderNpcs.map(n=>n===actor?aimed:n);
    const dx=.42*Math.sin(aimed.heading),dz=.42*Math.cos(aimed.heading);
    box(actor.x+dx,1.35,actor.z+dz,.19,.15,.13,[.10,.14,.16]);
    box(actor.x+dx*1.16,1.35,actor.z+dz*1.16,.11,.10,.10,[.22,.42,.47],.5);
   }
  }
 }
 const serviceActor=playerService.active,serveFrame=serviceActor&&playerService.frame({now:performance.now()/1000,player,clerk:renderNpcs.find(n=>n.id===serviceActor.actorId),counter:explore.room?.hotspots.find(s=>s.id==='bar-counter'),enabled:explore.current?.venueId==='bar'&&!document.hidden});
 if(serveFrame){renderNpcs=renderNpcs.map(n=>n.id===serveFrame.actorId?{...n,heading:serveFrame.heading,activityPose:'serve',workHeight:serveFrame.workHeight,playerServiceObserved:true}:n);drawPlayerServiceProps(serveFrame,{box,cylinder});}
 if(explore.current?.venueId==='cantine'){
  const counter=explore.room?.hotspots.find(h=>h.id==='food-register')?.interactionAnchor;
  const ready=foodChain?.menu(life.minute).ready||0;
  if(counter)for(let i=0;i<ready;i++){
   const x=counter.x+(i-1)*.27,z=counter.z;
   cylinder(x,counter.y+.035,z,.112,.07,[.74,.87,.82],0,14);
   cylinder(x,counter.y+.074,z,.091,.014,[.73,.43,.19],0,14);
  }
 }
 for(const n of renderNpcs){
  if((shopPhoneGesture.get(n.id)||0)<=performance.now()||n.walking||n.held)continue;
  const x=n.x+Math.sin(n.heading)*.25,z=n.z+Math.cos(n.heading)*.25;
  box(x,1.43,z,.105,.19,.043,[.13,.22,.24],9);box(x,1.44,z+.025,.079,.14,.014,[.36,.88,.80],1.25);
 }

 const courierId=cityRequests?.exhibitCarrier(),courier=courierId&&renderNpcs.find(n=>n.id===courierId&&n.walking);
 if(courier){
  const x=courier.x+Math.cos(courier.heading||0)*.28,z=courier.z-Math.sin(courier.heading||0)*.28;
  box(x,.88,z,.30,.52,.13,[.59,.43,.25],9);box(x,1.04,z,.31,.043,.142,[.32,.21,.13],9);
 }
 const gardenActor=!explore.indoors&&renderNpcs.find(n=>n.id==='yuna'),inspection=gardenActor&&resonanceInspectionFrame(gardenActor);
 if(inspection){
  renderNpcs=renderNpcs.map(n=>n===gardenActor?{...n,activityPose:inspection.activityPose,heading:inspection.heading,observedResonance:inspection}:n);
  drawResonanceInspection({box},inspection);
  const target=greetingAnchor(gardenActor,vp);
  if(!life.paused&&!document.hidden&&target&&inspection.completedAt!==null&&Math.hypot(gardenActor.x-player.x,gardenActor.z-player.z)<=9&&
    isPlayerGreetingSightClear(eye,gardenActor,obstacles(),1.5)&&
    godWorkshop.verify({kind:'activite',target:'yuna',proof:'activity_seen',minute:Math.floor(life.minute)}))saveLife();
 }
 if(!explore.indoors&&renderNpcs.some(n=>n.plan?.leisureSpot)){
  const obstacles=allStreetColliders.filter(colliderLive);
  renderNpcs=renderNpcs.map(n=>{
   if(!n.plan?.leisureSpot)return n;
   const activity=publicResidentLeisure(n,{spots:GARDEN_ACTIVITY_SPOTS,actors:renderNpcs,player:airPlayer?null:player,obstacles,reducedMotion,ownsSkate:hasResidentSkate});
   return activity?{...n,observedLeisure:activity,heading:activity.heading}:n;
  });
 }
 // Keep this in the visible scene pipeline, after any greeting or
 // conversation has reserved the resident's hands or attention.
 if(started&&ambientEnabled&&!life.paused&&!document.hidden&&!explore.indoors&&!airRoof){
  const actor=renderNpcs.find(n=>n.id==='sora'&&n.plan?.stage==='property-round'&&!n.held&&!n.motionQueued&&
   !n.activityPose?.startsWith('sit-')&&!n.conversationGesture&&!n.observedLeisure&&
   (!n.streetTransitionPhase||n.streetTransitionPhase==='street'));
  const ground=foundProperty.ground;
  const near=actor&&Math.hypot(actor.x-player.x,actor.z-player.z)<18;
  propertyActor=near?{id:actor.id,kind:'street',x:actor.x,z:actor.z,place:'place',walking:actor.walking,held:actor.held}:null;
  const beat=foundPickup.step({id:propertyActor?.id,dt:presentationDelta,active:!!propertyActor});
  propertyActor=null;
  if(beat){
   const anchor=ground||PUBLIC_KEYRING;
   renderNpcs=renderNpcs.map(n=>n.id===beat.id?{...n,foundPickup:beat,heading:Math.atan2(anchor.x-n.x,anchor.z-n.z)}:n);
   if(ground&&beat.committed)saveLife();
  }
 }else foundPickup.cancel();
 const visibleGroundKeyring=started&&!airRoof&&!explore.indoors?foundProperty.ground:null;
 if(visibleGroundKeyring&&Math.hypot(player.x-visibleGroundKeyring.x,player.z-visibleGroundKeyring.z)<22)
  drawGroundKeyring(visibleGroundKeyring,{box,cylinder});
 const greet=playerGreetings.offer,greeter=greet&&renderNpcs.find(n=>n.id===greet.actorId);
 greetingBubble.update(greet,greeter?greetingAnchor(greeter,vp):null);
 for(const n of renderNpcs){const dx=n.x-player.x,dz=n.z-player.z,dist=Math.hypot(dx,dz),forward=dx*Math.sin(player.yaw)-dz*Math.cos(player.yaw),side=Math.abs(dx*Math.cos(player.yaw)+dz*Math.sin(player.yaw)),depth=forward*Math.cos(player.pitch)+(1.45-eye[1])*Math.sin(player.pitch);if(!(['rest','hygiene'].includes(n.plan.kind)&&!n.route.length&&!n.held&&!['arriving','moving','leaving'].includes(n.motionPhase))&&dist<budget.npcDistance&&(dist<3||(depth>-.85&&side<=Math.max(0,depth)*Math.tan(67*Math.PI/360)*(innerWidth/Math.max(1,innerHeight))+2.7)))person(n,t);}if(explore.indoors){if(explore.current?.venueId==='gare'){
  box(0,.085,4.4,1.32,.03,.54,[.15,.40,.43],9);box(-.74,.63,4.4,.12,1.25,.12,[.15,.30,.34],9);
  box(-.74,1.22,4.40,.40,.13,.30,[.32,.73,.69],1.3);
 }if(explore.current?.venueId==='cantine'){
  const ctx=cantinePlateContext(),real=renderNpcs.some(n=>cantineCookingActor(n,ctx));
  drawCantinePlateHeat({box,cylinder},real,{t,reducedMotion:reducedMotion||!graphics.effects});
 }cafeAurores.drawFallbackDetails({tri,box},explore.room,{eye,reducedMotion});drawGalleryLamps(godLighting,godLightContext(),box);drawNeighbourObjects(explore.room,explore.current,t);vertices=V;if(gl){dynamicBuffer.upload(D)}return;}appendStorefrontClosureBoards(eye,wallTime);drawCafeStreetDoor();drawDirectorLots();drawGrowthOutlets();if(Math.hypot(player.x-5.8,player.z+17)<26)drawInventionObjects('jardin',5.8,-17,0);for(const item of explore.recoveryPoints()){const d=Math.hypot(item.x-player.x,item.z-player.z);if(d>26)continue;if(item.starter){box(item.x,.23,item.z,.72,.46,.39,[.12,.21,.24],6);box(item.x,.47,item.z,.68,.08,.36,[.18,.32,.34],3);for(const dx of [-.17,.17])box(item.x+dx,.24,item.z+.199,.065,.31,.024,[.41,.47,.51],6);box(item.x,.54,item.z,.21,.07,.085,[.55,.68,.66],3);box(item.x,.26,item.z+.207,.13,.05,.023,gold,4);continue;}const metal=['bracelet','pendentif'].includes(item.itemId);cylinder(item.x,.17,item.z,.13,.28,metal?gold:[.3,.65,.7],0,8);box(item.x,.05,item.z,.45,.025,.45,[.16,.34,.36]);box(item.x,.38+Math.sin(t*2+item.x)*.035,item.z,.06,.06,.06,metal?gold:aqua,1.5);}drawAirFleet(t);vertices=V;if(gl){dynamicBuffer.upload(D)}}
function allowed(x,z){if(airRoof)return insideAirRoof(airRoof,x,z)&&gardenWalkable(airRoof,x,z);const inside=explore?.canMove(x,z);if(inside!==null&&inside!==undefined)return inside;if(!playerGroundAccess(x,z))return false;for(const b of allStreetColliders)if(Math.abs(x-b.x)<b.w/2+.22&&Math.abs(z-b.z)<b.d/2+.22&&colliderLive(b))return false;return true}
function project(vp,x,y,z){const w=vp[3]*x+vp[7]*y+vp[11]*z+vp[15],cx=vp[0]*x+vp[4]*y+vp[8]*z+vp[12],cy=vp[1]*x+vp[5]*y+vp[9]*z+vp[13];return{w,cx,cy,x:cx/w,y:cy/w}}
function clipNear(ps){if(ps.every(p=>p.w>=.15))return ps;const out=[];for(let i=0;i<ps.length;i++){const a=ps[i],b=ps[(i+1)%ps.length],A=a.w>=.15,B=b.w>=.15;if(A)out.push(a);if(A!==B){const t=(.15-a.w)/(b.w-a.w),cx=a.cx+(b.cx-a.cx)*t,cy=a.cy+(b.cy-a.cy)*t;const p={w:.15,cx,cy,x:cx/.15,y:cy/.15};if(a.u!==undefined){p.u=a.u+(b.u-a.u)*t;p.v=a.v+(b.v-a.v)*t;}out.push(p);}}return out;}
// The fallback uses a real per-pixel reciprocal-depth buffer. Sorting triangle
// centroids cannot correctly draw intersecting walls, long floors or window panes.
// A scanline rasterizer has bounded pixel work and never draws triangle outlines.
const softwareMeshes=new WeakMap();
let softwareFrame=null;
function prepareSoftwareMesh(arr,refresh=false){
 const cached=softwareMeshes.get(arr);if(!refresh&&cached?.length===arr.length)return cached.faces;
 const faces=cached?.faces||[];let count=0;
 for(let i=0;i<arr.length;i+=30){
  if(arr[i+9]<-4.5)continue;
  const face=faces[count]||(faces[count]={ownCenter:[0,0,0],pairCenter:[0,0,0],n:[0,0,0]}),center=face.ownCenter;
  center[0]=(arr[i]+arr[i+10]+arr[i+20])/3;center[1]=(arr[i+1]+arr[i+11]+arr[i+21])/3;center[2]=(arr[i+2]+arr[i+12]+arr[i+22])/3;
  const nx=(arr[i+3]+arr[i+13]+arr[i+23])/3,ny=(arr[i+4]+arr[i+14]+arr[i+24])/3,nz=(arr[i+5]+arr[i+15]+arr[i+25])/3,len=Math.hypot(nx,ny,nz)||1;
  let radiusSquared=0;for(let j=0;j<30;j+=10){const dx=arr[i+j]-center[0],dy=arr[i+j+1]-center[1],dz=arr[i+j+2]-center[2];radiusSquared=Math.max(radiusSquared,dx*dx+dy*dy+dz*dz);}
  face.i=i;face.center=center;face.radius=Math.sqrt(radiusSquared);face.n[0]=nx/len;face.n[1]=ny/len;face.n[2]=nz/len;face.garment=arr[i+9]>=64;face.material=face.garment?23+Math.floor((arr[i+9]-64)/262144):arr[i+9];count++;
 }
 faces.length=count;
 // Adjacent halves share lighting, but retain independent mutable raw centers.
 for(let f=1;f<faces.length;f++){
  const first=faces[f-1],second=faces[f],a=first.i,b=second.i;
  if(b-a!==30||first.material!==second.material)continue;
  if(arr[a]===arr[b]&&arr[a+1]===arr[b+1]&&arr[a+2]===arr[b+2]&&arr[a+20]===arr[b+10]&&arr[a+21]===arr[b+11]&&arr[a+22]===arr[b+12]&&arr[a+3]===arr[b+3]&&arr[a+4]===arr[b+4]&&arr[a+5]===arr[b+5]&&arr[a+6]===arr[b+6]&&arr[a+7]===arr[b+7]&&arr[a+8]===arr[b+8]){
   const center=first.pairCenter;for(let k=0;k<3;k++)center[k]=(arr[a+k]+arr[a+10+k]+arr[a+20+k]+arr[b+20+k])*.25;
   first.radius+=Math.hypot(first.center[0]-center[0],first.center[1]-center[1],first.center[2]-center[2]);second.radius+=Math.hypot(second.center[0]-center[0],second.center[1]-center[1],second.center[2]-center[2]);first.center=center;second.center=center;f++;
  }
 }
 if(cached){cached.length=arr.length;cached.faces=faces;}else softwareMeshes.set(arr,{length:arr.length,faces});return faces;
}
// The exterior palette follows the reference: wet blue-gray concrete, muted ochre and warm windows.
const SKY_TOP=[.061,.105,.132],SKY_HORIZON=[.220,.326,.350],SKY_CLEAR=[.155,.307,.346];
const skySat=n=>Math.max(0,Math.min(1,n));
function skyEase(a,b,n){const v=skySat((n-a)/(b-a));return v*v*(3-2*v);}
function skyNoise(x,y){
 const i=Math.floor(x),j=Math.floor(y),a=skyEase(0,1,x-i),b=skyEase(0,1,y-j);
 const hash=(u,v)=>{const n=Math.sin(u*127.1+v*311.7)*43758.5453;return n-Math.floor(n);};
 const lo=hash(i,j)*(1-a)+hash(i+1,j)*a,hi=hash(i,j+1)*(1-a)+hash(i+1,j+1)*a;
 return lo+(hi-lo)*b;
}
function stormSky(rayX,rayY,rayZ,day){
 const u=rayX*8+rayZ*4,v=rayY*10-rayZ*5,horizon=Math.pow(1-skySat(Math.abs(rayY)),3);
 const field=.59*skyNoise(u,v)+.27*skyNoise(u*2.18+2.1,v*2.18+8.7)+.14*skyNoise(u*4.43-3.1,v*4.43+12.8);
 const open=1-skyEase(.26,.78,field),edge=skyEase(.39,.58,field)*(1-skyEase(.58,.78,field));
 const shade=.55+.53*open,light=.44*open+.18*edge;
 return SKY_TOP.map((c,i)=>(c+(SKY_HORIZON[i]-c)*horizon)*shade+SKY_CLEAR[i]*light+day*([.17,.205,.222][i]+.08*horizon));
}
let softwareDaylight=0,softwareMorningMist=0,softwareRoomLight=0,softwareGodLight=1,softwareGalleryPower=null;
function softwareColor(arr,face,eye,indoor,decorativePower=1){
 const [x,y,z]=face.center,[nx,ny,nz]=face.n,m=face.material,dist=Math.hypot(x-eye[0],y-eye[1],z-eye[2]);
 const sky=.5+.5*ny,key=Math.max(0,-nx*.452+ny*.784+nz*.422),rim=Math.max(0,nx*.797+ny*.205-nz*.569);
 const lightX=indoor?0:x<0?-8:8,lightZ=indoor?0:Math.floor((z+88)/16)*16-80,lx=lightX-x,ly=4.8-y,lz=lightZ-z,lensq=lx*lx+ly*ly+lz*lz;
 const direct=Math.max(0,(nx*lx+ny*ly+nz*lz)/Math.sqrt(lensq||1))/(1+lensq*(indoor?.035:.09))*1.65;
 const actorSurface=m>=22&&m<=36;
 const viewer=actorSurface?Math.max(0,(nx*(eye[0]-x)+ny*(eye[1]-y)+nz*(eye[2]-z))/Math.max(.001,dist)):0;
 const actorT=actorSurface?Math.min(1,Math.max(0,(dist-12)/30)):1;
 const actorRange=1-actorT*actorT*(3-2*actorT),actorEdge=rim*(1-.55*viewer),actorFill=.35+.65*viewer;
 const lowFog=indoor?0:softwareMorningMist*Math.exp(-Math.max(y-1.5,0)*.105);
 const fog=1-Math.exp(-dist*(indoor?.0015:.0076)-Math.max(dist-9,0)*.015*lowFog),contact=.78+.22*Math.max(0,Math.min(1,y/1.4));
 const room=indoor?softwareRoomLight:0,day=indoor?0:softwareDaylight;
 const ambient=[.17+.21*sky+(indoor?0:-.035+.285*day),.19+.27*sky+(indoor?0:-.035+.315*day),.23+.34*sky+(indoor?0:-.025+.325*day)],keyTint=[.78,.69,.56],rimTint=[.10,.22,.30],lamp=indoor?(room===1?[.54,.82,1.]:room===2?[.62,.40,.95]:[.98,.67,.38]):[.76,.51,.26];
 const local=indoor&&m<=0&&softwareGalleryPower?gallerySurfaceLight(x,y,z,nz,softwareGalleryPower):null;
 // Structural matte gallery surfaces use materials 5, 8, 12 and 13.
 const galleryMatte=softwareGalleryPower?.some(power=>power>0)&&(m===5||m===8||m===12||m===13);
 const color=[];
 for(let channel=0;channel<3;channel++){
  const base=arr[face.i+6+channel];let c=base*(ambient[channel]+(indoor?(room===2?[.085,.068,.12]:room===1?[.265,.275,.28]:[.25,.19,.15])[channel]:0)+key*keyTint[channel]+rim*rimTint[channel]+direct*lamp[channel]);
  if(m===22||m>=27&&m<=30||m>=33&&m<=36){
   c=base*(ambient[channel]+(indoor?.17:0)+(.16+.64*key)*[.84,.73,.66][channel]+rim*[.08,.15,.19][channel]+actorRange*([.12,.13,.145][channel]*actorFill+[.07,.11,.17][channel]*actorEdge))*(.82+.18*Math.max(0,Math.min(1.5,softwareGodLight)));
   const cheek=viewer**2*(.45+.55*Math.max(ny,0)),bounce=Math.max(-ny,0)*(.36+.64*viewer);
   c+=base*actorRange*([.055,.047,.039][channel]*cheek+[.070,.055,.047][channel]*bounce);
  }
  else if(m===32||m===41){
   const half=([ lx/Math.sqrt(lensq||1)+(eye[0]-x)/Math.max(.001,dist),ly/Math.sqrt(lensq||1)+(eye[1]-y)/Math.max(.001,dist),lz/Math.sqrt(lensq||1)+(eye[2]-z)/Math.max(.001,dist)]);
   const reflected=Math.max(0,(nx*half[0]+ny*half[1]+nz*half[2])/Math.max(.001,Math.hypot(...half)))**18;
   c=base*(ambient[channel]+(.22+.52*key)*[.85,.92,1][channel]+.19*rim)+[.12,.17,.22][channel]*reflected*(.36+.34/(1+lensq*(indoor?.035:.09)));
  }
  else if(Math.abs(m-59.65)<.01)c=base*(.62+.28*key)+[.085,.14,.15][channel];
  else if(Math.abs(m-59.85)<.01)c=base*.78+[.035,.09,.17][channel];
  else if(m===46||m===47){
   const d=Math.max(.001,dist),vx=(eye[0]-x)/d,vy=(eye[1]-y)/d,vz=(eye[2]-z)/d;
   const facing=Math.max(0,nx*vx+ny*vy+nz*vz),ry=2*facing*ny-vy;
   if(m===46){
    const skySheen=Math.min(1,Math.max(0,(ry+.30)/.96));
    const clearStrip=Math.exp(-(((ry-.045)*9.5)**2)),softStrip=Math.exp(-(((ry-.38)*5.6)**2));
    const alignment=.61*(2*facing*nx-vx)+.12*ry-.78*(2*facing*nz-vz);
    const window=Math.min(1,Math.max(0,(alignment-.47)/.30));
    c=base*(.94+.45*skySheen+.24*key)
      +[.79,.86,.94][channel]*(1.05*clearStrip*(.54+.46*window)+.27*softStrip)
      +[.44,.53,.66][channel]*.26*(1-facing)**3;
   }else{
    c=base*(.52+.42*key)+[.38,.56,.68][channel]*(.11*Math.exp(-(((ry-.24)*9)**2))+.18*(1-facing)**3);
   }
  }
  else if(m>=53&&m<=55){
   const d=Math.max(.001,dist),vx=(eye[0]-x)/d,vy=(eye[1]-y)/d,vz=(eye[2]-z)/d;
   const f=Math.max(0,nx*vx+ny*vy+nz*vz),rx=2*f*nx-vx,ry=2*f*ny-vy,rz=2*f*nz-vz;
   const sky=Math.min(1,Math.max(0,(ry+.18)/.91));
   const sweep=Math.exp(-(((ry-.14-.14*rz)*10.5)**2)),edge=Math.exp(-(((ry+.14-rx*.038)*23)**2));
   const broad=Math.exp(-(((ry+.23+.14*rz)*6.2)**2)),wall=Math.exp(-(((ry+.31+.19*rz)*21.)**2));
   const tint=m===53?[.19,.47,.49]:m===54?[.47,.36,.16]:[.50,.27,.13];
   c=base*(.66+.49*key+.75*sky)+tint[channel]*(.35*(1-f)**4+.69*broad)+(m===53?[.59,.83,.89]:[.89,.84,.72])[channel]*(.84*sweep+.43*edge+.74*wall);
  }
  else if(m>=49&&m<=52){
   const d=Math.max(.001,dist),facing=Math.max(0,(nx*(eye[0]-x)+ny*(eye[1]-y)+nz*(eye[2]-z))/d);
   const ry=2*facing*ny-(eye[1]-y)/d,soft=Math.exp(-(((ry-.15)*5)**2)),sharp=Math.exp(-(((ry+.09)*17)**2));
   c=m===52?base*(.51+.57*soft)+[.76,.82,.87][channel]*(sharp*.80+(1-facing)**3*.36):m===51?base*(.57+.48*key)+[.055,.083,.11][channel]*.34:
     m===50?base*(.41+.43*key+.33*soft)+[.66,.76,.84][channel]*(sharp*.77+(1-facing)**3*.42):base*(.86+.45*key)+[.27,.39,.53][channel]*(soft*.42+sharp*.57+(1-facing)**3*.35);
  }
  else if(m===48||m===56){
   const d=Math.max(.001,dist),facing=Math.max(0,(nx*(eye[0]-x)+ny*(eye[1]-y)+nz*(eye[2]-z))/d);
   const ry=2*facing*ny-(eye[1]-y)/d;
   const stripe=Math.exp(-(((ry-.02)*9.)**2));
   c=(m===56?[.13,.26,.29]:[.044,.080,.117])[channel]+[.45,.56,.65][channel]*(.36*stripe)+[.10,.19,.28][channel]*(1-facing)**3;
  }
  else if(m===43){
   const t=.5+.5*Math.cos(y*2.3+(eye[0]-x)*2.8/Math.max(.001,dist));
   c=[.40,.85,.82][channel]*(1-t)*.79+[.72,.55,.95][channel]*t*.79;
  }
  else if(m===59){
   const vx=(eye[0]-x)/Math.max(.001,dist),vy=(eye[1]-y)/Math.max(.001,dist),vz=(eye[2]-z)/Math.max(.001,dist);
   const h=(a,b,d,p)=>Math.max(0,(nx*(vx+a)+ny*(vy+b)+nz*(vz+d))/Math.max(.001,Math.hypot(vx+a,vy+b,vz+d)))**p;
   const edge=(1-Math.max(0,nx*vx+ny*vy+nz*vz))**4;
   c=base*(.84+.53*Math.max(0,-nx*.348+ny*.885+nz*.278)+.18*Math.max(ny,0))+
    [.82,.76,.63][channel]*h(-.36,.86,-.28,31)*.47+[.71,.76,.81][channel]*h(.64,.64,.38,17)*.25+[.30,.17,.041][channel]*edge*.61;
  }
  else if(m===42){
   const vx=(eye[0]-x)/Math.max(.001,dist),vy=(eye[1]-y)/Math.max(.001,dist),vz=(eye[2]-z)/Math.max(.001,dist);
   const nv=Math.max(0,nx*vx+ny*vy+nz*vz),ry=2*nv*ny-vy;
   const k=Math.max(0,Math.min(1,(ry+.07)/.35)),band=k*k*(3-2*k),broad=Math.exp(-(((ry+.06)*8.9)**2));
   const h=Math.hypot(lx,ly,lz)||1,hx=lx/h+vx,hy=ly/h+vy,hz=lz/h+vz;
   const bright=Math.max(0,(nx*hx+ny*hy+nz*hz)/Math.max(.001,Math.hypot(hx,hy,hz)))**33;
   const tint=[.095,.13,.18][channel]*(1-band)+[.38,.52,.66][channel]*band;
   c=base*(.25+.28*band)+tint*(.30+.48*(1-nv)**3)+[.72,.81,.88][channel]*broad*.50+
    [.86,.77,.59][channel]*bright*(.32+.48/(1+lensq*(indoor?.035:.09)));
  }
  else if(m>13.8&&m<17.2){
   const d=softwareDaylight;
   if(m<14.5)c=base*([.13,.20,.32][channel]*(1-d)+[1.18,1.18,1.13][channel]*d);
   else if(m<15.5)c=base*([.30,.42,.59][channel]*(1-d)+[.92,1.04,1.10][channel]*d);
   else if(m<16.5)c=base*(1.18*(1-d)+.17*d);
   else c=base*.88*(1-d)+[.26,.43,.61][channel]*1.18*d;
  }
  else if(m>=23&&m<=26||m===31){
   c+=base*actorRange*([.055,.060,.075][channel]*actorFill+[.045,.072,.11][channel]*actorEdge);
   const view=Math.max(0,(nx*(eye[0]-x)+ny*(eye[1]-y)+nz*(eye[2]-z))/Math.max(.001,dist)),edge=(1-view)**2;
   if(m===23)c+=base*[.045,.050,.060][channel]*actorRange*(.25+.75*viewer);
   if(m===24)c=c*(1-.16*edge)+base*[.13,.12,.17][channel]*edge*.60;
   if(m===25){
    const ld=Math.sqrt(lensq)||1,hx=lx/ld+(eye[0]-x)/Math.max(.001,dist),hy=ly/ld+(eye[1]-y)/Math.max(.001,dist),hz=lz/ld+(eye[2]-z)/Math.max(.001,dist);
    const highlight=Math.max(0,(nx*hx+ny*hy+nz*hz)/Math.max(.001,Math.hypot(hx,hy,hz)))**24;
    c=c*.82+base*[.15,.20,.26][channel]*edge+highlight*[.39,.54,.69][channel]*(.24+.62/(1+lensq*(indoor?.035:.09)));
   }
   if(m===31){
    const ld=Math.sqrt(lensq)||1,hx=lx/ld+(eye[0]-x)/Math.max(.001,dist),hy=ly/ld+(eye[1]-y)/Math.max(.001,dist),hz=lz/ld+(eye[2]-z)/Math.max(.001,dist);
    const sheen=Math.max(0,(nx*hx+ny*hy+nz*hz)/Math.max(.001,Math.hypot(hx,hy,hz)))**14;
    c+=[.32,.33,.36][channel]*sheen*(.42+.3/(1+lensq*(indoor?.035:.09)));
   }
   if(m===26)c+=base*[.08,.10,.13][channel]*edge*(.5+.23*actorRange);
   c*=indoor?contact*.6+.4:contact;
  }
  else if(m>0&&m<2.9)c=base*(.8+m*.65);
  else if(m>3.8&&m<4.8)c=c*.8+[.07,.16,.23][channel]*.2+[.025,.045,.065][channel];
  else c*=indoor?contact*.6+.4:contact;
  if(room===2&&m<=0)c*=.74;
  if(!indoor&&m< -1&&m> -4.5)c*=1-.26*Math.max(0,Math.min(1,(Math.abs(x)-7.5)/4.9))-.20*Math.max(0,1-Math.min(Math.abs(z+50),Math.abs(z+68))/3.6);
  if(!indoor&&y>6&&Math.abs(x)>9&&m>0&&m<2.9)c*=decorativePower;
  if(indoor&&(m<=0||galleryMatte))c=(c+(local?.[channel]||0)*base)*softwareGodLight;
  const fogColor=indoor?[.14,.20,.27][channel]:[.090,.145,.163][channel]+day*[.15,.175,.187][channel];
  c=c*(1-fog)+(fogColor*(1-lowFog*.48)+[.34,.42,.43][channel]*lowFog*.48)*fog;
  color.push(Math.round(255*Math.pow(Math.max(0,c)/(Math.max(0,c)+.65),.85)));
 }
 return (255<<24)|(color[2]<<16)|(color[1]<<8)|color[0];
}
// Reciprocal camera depth is affine in screen space, unlike Euclidean distance.
// Nearby smooth surfaces use this interpolated light path.
function rasterSoftwarePortrait(ps,arr,i,eye,indoor,pixels,depth,w,h,material=22){
 const nilsAccent=material===41,polishedShell=material===42;
 const groomed=material>=33&&material<=36,lip=groomed?[27,29,28,29][material-33]:material;
 const isLip=lip>=27&&lip<=30,lipTint=[.73,.27,.36],pigment=groomed?[[.130,.058,.028],[.017,.041,.086],[.245,.170,.073],[.251,.080,.024]][material-33]:null;
 const v=ps.map((p,j)=>({x:(p.x*.5+.5)*w,y:(.5-p.y*.5)*h,q:1/p.w,u:p.u,v:p.v,
  rgb:softwareColor(arr,{i:i+j*10,center:[arr[i+j*10],arr[i+j*10+1],arr[i+j*10+2]],n:[arr[i+j*10+3],arr[i+j*10+4],arr[i+j*10+5]],material},eye,indoor)}));
 const [a,b,c]=v,d=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);
 if(Math.abs(d)<.003)return;
 const x0=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x)-.5)),x1=Math.min(w-1,Math.floor(Math.max(a.x,b.x,c.x)-.5));
 const y0=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y)-.5)),y1=Math.min(h-1,Math.floor(Math.max(a.y,b.y,c.y)-.5));
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  const dx=x+.5-c.x,dy=y+.5-c.y,t=((b.y-c.y)*dx+(c.x-b.x)*dy)/d,u=((c.y-a.y)*dx+(a.x-c.x)*dy)/d,k=1-t-u;
  if(Math.min(t,u,k)<-.000001)continue;
  const xq=t*a.q,yq=u*b.q,zq=k*c.q,q=xq+yq+zq,idx=y*w+x;
  if(q<=depth[idx])continue;
  depth[idx]=q;let pixel=0xff000000;
  // Keep the same interpolated skin lighting under the lip paint. The old
  // path used the first vertex color across an entire lip-support triangle.
  const U=isLip||nilsAccent||polishedShell?(a.u*xq+b.u*yq+c.u*zq)/q:0,V=isLip||nilsAccent||polishedShell?(a.v*xq+b.v*yq+c.v*zq)/q:0;
  const metalReflection=polishedShell?Math.max(0,Math.cos(U*1.18+V*.25))**11:0;
  const lipEdge=groomed?Math.max(0,Math.min(1,(V-.006)/.005)):0;
  const amount=isLip?(groomed?.90:.72)*(1-lipEdge*lipEdge*(3-2*lipEdge))
   *(1-surfaceMaterialModulation(lip,U,V+(groomed?.004:0),q)):0;
  const shade=groomed?surfaceMaterialModulation(material+4,U,V,q):1;
  const hair=groomed?.82*(1-surfaceMaterialModulation(material,U,V,q)):0;
  const decal=nilsAccent?.90*(1-surfaceMaterialModulation(41,U,V,q)):0;
  for(let bit=0;bit<24;bit+=8){
   let color=(((a.rgb>>>bit)&255)*xq+((b.rgb>>>bit)&255)*yq+((c.rgb>>>bit)&255)*zq)/q;
   if(amount>0||shade<1||hair>0||decal>0){
    const t=(color/255)**(1/.85),base=.65*t/Math.max(1e-8,1-t)*(1-amount*(1-lipTint[bit/8]))*shade;
    let cLinear=hair?base*(1-hair)+pigment[bit/8]*.74*hair:base;
    if(decal>0)cLinear+=(cLinear*.48+[.09,.40,.74][bit/8]-cLinear)*decal;
    color=255*(cLinear/(cLinear+.65))**.85;
   }
   if(polishedShell)color+=metalReflection*[49,52,56][bit/8];
   pixel|=Math.max(0,Math.min(255,Math.round(color)))<<bit;
  }
  pixels[idx]=pixel;
 }
}
function rasterSoftwareTriangle(a,b,c,color,pixels,depth,width,height,material=0,exterior=false){
 const ax=(a.x*.5+.5)*width,ay=(.5-a.y*.5)*height,bx=(b.x*.5+.5)*width,by=(.5-b.y*.5)*height,cx=(c.x*.5+.5)*width,cy=(.5-c.y*.5)*height;
 const determinant=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(!Number.isFinite(determinant)||Math.abs(determinant)<.001)return;
 const qa=1/a.w,qb=1/b.w,qc=1/c.w,qx=((qb-qa)*(cy-ay)-(qc-qa)*(by-ay))/determinant,qy=((bx-ax)*(qc-qa)-(cx-ax)*(qb-qa))/determinant;
 const top=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),bottom=Math.min(height-1,Math.floor(Math.max(ay,by,cy)-.5));
 const xs=[ax,bx,cx],ys=[ay,by,cy];
 const textured=a.u!==undefined&&(material>=5||material< -1),kind=Math.floor(material),red=color&255,green=(color>>>8)&255,blue=(color>>>16)&255;
 const ua=(a.u||0)*qa,ub=(b.u||0)*qb,uc=(c.u||0)*qc,va=(a.v||0)*qa,vb=(b.v||0)*qb,vc=(c.v||0)*qc;
 const ux=((ub-ua)*(cy-ay)-(uc-ua)*(by-ay))/determinant,uy=((bx-ax)*(uc-ua)-(cx-ax)*(ub-ua))/determinant,vx=((vb-va)*(cy-ay)-(vc-va)*(by-ay))/determinant,vy=((bx-ax)*(vc-va)-(cx-ax)*(vb-va))/determinant;
 for(let y=top;y<=bottom;y++){
  const sampleY=y+.5;let left=Infinity,right=-Infinity;
  for(let edge=0;edge<3;edge++){const next=(edge+1)%3,ey=ys[edge],ny=ys[next];if((ey<=sampleY&&ny>sampleY)||(ny<=sampleY&&ey>sampleY)){const x=xs[edge]+(sampleY-ey)*(xs[next]-xs[edge])/(ny-ey);if(x<left)left=x;if(x>right)right=x;}}
  const start=Math.max(0,Math.ceil(left-.5)),end=Math.min(width-1,Math.floor(right-.5));if(start>end)continue;
  let offset=y*width+start,q=qa+qx*(start+.5-ax)+qy*(sampleY-ay),uq=ua+ux*(start+.5-ax)+uy*(sampleY-ay),vq=va+vx*(start+.5-ax)+vy*(sampleY-ay);
  if(!textured){for(let x=start;x<=end;x++,offset++,q+=qx){if(q>depth[offset]){depth[offset]=q;pixels[offset]=color;}}continue;}
  for(let x=start;x<=end;x++,offset++,q+=qx,uq+=ux,vq+=vx){
   if(q<=depth[offset])continue;depth[offset]=q;
   if(q<.035){pixels[offset]=color;continue;}
   const u=uq/q,v=vq/q;let grain=0;
   if(kind===5){const fine=Math.floor(v*32+Math.sin(u*2)*.5),broad=Math.floor(u*.7);grain=((fine*17+broad*13)&7)-4;if(u*.7-Math.floor(u*.7)<.018)grain=-8;}
   else if(kind===6)grain=0;
   else if(kind<8&&kind!==-3) {grain=((Math.floor(u*26)*13^Math.floor(v*26)*31)&3)-2;if(kind===7&&(u*.5-Math.floor(u*.5)<.008||v*.5-Math.floor(v*.5)<.008))grain=-5;}
   const photo=exterior&&typeof auroraTextureGain==='function'&&(kind===-3||kind===9||kind>=18&&kind<=21)?auroraTextureGain(kind,u,v,q):1;
   let materialGain=((kind>=8&&kind<=13||kind===-3||kind>=18&&kind<=20||kind===6||kind>=23&&kind<=31)?surfaceMaterialModulation(kind===6?23:kind,u,v,q):1)*photo;
   if(kind===42){
    const ribbon=Math.max(0,Math.cos(u*1.18+v*.25))**11;
    materialGain*=.91+.41*ribbon;
    grain+=Math.round(29*ribbon)+(Math.floor(v*146+u*2)&3)-1;
   }
   if(kind>=23&&kind<=26&&q>0){
    const t=Math.max(0,Math.min(1,(42-1/q)/30));
    materialGain=1+(materialGain-1)*(1+.34*t*t*(3-2*t));
   }
   const pool=kind===11&&typeof arrivalCeramicPool==='function'?arrivalCeramicPool(u,v):null;
   const wet=kind===-3&&typeof streetWetGlow==='function'?streetWetGlow(u,v)*(1-softwareDaylight*.48):0;
   const r=Math.max(0,Math.min(255,Math.round(red*(materialGain+(kind>=27&&kind<=30?.24*(1-materialGain):0))*(pool===null?1:.90+pool*.80))+grain+wet*40)),g=Math.max(0,Math.min(255,Math.round(green*materialGain*(pool===null?1:.96+pool*.54))+grain+wet*26)),b=Math.max(0,Math.min(255,Math.round(blue*materialGain*(pool===null?1:1.03+pool*.21))+grain+wet*12));pixels[offset]=(255<<24)|(b<<16)|(g<<8)|r;
  }
 }
}
// Small triangles often produce no visible sample. Shade only after a depth
// test succeeds, while retaining the same arithmetic and scanline order.
function rasterSoftwareTriangleLazy(a,b,c,color,pixels,depth,width,height,material=0,shade=null){
 if(shade)color=shade.color;
 const ax=(a.x*.5+.5)*width,ay=(.5-a.y*.5)*height,bx=(b.x*.5+.5)*width,by=(.5-b.y*.5)*height,cx=(c.x*.5+.5)*width,cy=(.5-c.y*.5)*height;
 const determinant=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(!Number.isFinite(determinant)||Math.abs(determinant)<.001)return;
 const qa=1/a.w,qb=1/b.w,qc=1/c.w,qx=((qb-qa)*(cy-ay)-(qc-qa)*(by-ay))/determinant,qy=((bx-ax)*(qc-qa)-(cx-ax)*(qb-qa))/determinant;
 const top=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),bottom=Math.min(height-1,Math.floor(Math.max(ay,by,cy)-.5));
 const xs=[ax,bx,cx],ys=[ay,by,cy];
 const textured=a.u!==undefined&&(material>=5||material< -1),kind=Math.floor(material);let red=color&255,green=(color>>>8)&255,blue=(color>>>16)&255;
 const ua=(a.u||0)*qa,ub=(b.u||0)*qb,uc=(c.u||0)*qc,va=(a.v||0)*qa,vb=(b.v||0)*qb,vc=(c.v||0)*qc;
 const ux=((ub-ua)*(cy-ay)-(uc-ua)*(by-ay))/determinant,uy=((bx-ax)*(uc-ua)-(cx-ax)*(ub-ua))/determinant,vx=((vb-va)*(cy-ay)-(vc-va)*(by-ay))/determinant,vy=((bx-ax)*(vc-va)-(cx-ax)*(vb-va))/determinant;
 for(let y=top;y<=bottom;y++){
  const sampleY=y+.5;let left=Infinity,right=-Infinity;
  for(let edge=0;edge<3;edge++){const next=(edge+1)%3,ey=ys[edge],ny=ys[next];if((ey<=sampleY&&ny>sampleY)||(ny<=sampleY&&ey>sampleY)){const x=xs[edge]+(sampleY-ey)*(xs[next]-xs[edge])/(ny-ey);if(x<left)left=x;if(x>right)right=x;}}
  const start=Math.max(0,Math.ceil(left-.5)),end=Math.min(width-1,Math.floor(right-.5));if(start>end)continue;
  let offset=y*width+start,q=qa+qx*(start+.5-ax)+qy*(sampleY-ay),uq=ua+ux*(start+.5-ax)+uy*(sampleY-ay),vq=va+vx*(start+.5-ax)+vy*(sampleY-ay);
  if(!textured){for(let x=start;x<=end;x++,offset++,q+=qx){if(q>depth[offset]){if(color===null){color=shade.color=softwareColor(shade.arr,shade.face,shade.eye,shade.indoor,shade.decorativePower);}depth[offset]=q;pixels[offset]=color;}}continue;}
  for(let x=start;x<=end;x++,offset++,q+=qx,uq+=ux,vq+=vx){
   if(q<=depth[offset])continue;if(color===null){color=shade.color=softwareColor(shade.arr,shade.face,shade.eye,shade.indoor,shade.decorativePower);red=color&255;green=(color>>>8)&255;blue=(color>>>16)&255;}depth[offset]=q;
   if(q<.035){pixels[offset]=color;continue;}
   const u=uq/q,v=vq/q;let grain=0;
   if(kind===5){const fine=Math.floor(v*32+Math.sin(u*2)*.5),broad=Math.floor(u*.7);grain=((fine*17+broad*13)&7)-4;if(u*.7-Math.floor(u*.7)<.018)grain=-8;}
   else if(kind===6)grain=0;
   else if(kind<8&&kind!==-3) {grain=((Math.floor(u*26)*13^Math.floor(v*26)*31)&3)-2;if(kind===7&&(u*.5-Math.floor(u*.5)<.008||v*.5-Math.floor(v*.5)<.008))grain=-5;}
   const photo=shade?.exterior&&typeof auroraTextureGain==='function'&&(kind===-3||kind===9||kind>=18&&kind<=21)?auroraTextureGain(kind,u,v,q):1;
   let materialGain=((kind>=8&&kind<=13||kind===-3||kind>=18&&kind<=20||kind===6||kind>=23&&kind<=31)?surfaceMaterialModulation(kind===6?23:kind,u,v,q):1)*photo;
   if(kind===42){
    const ribbon=Math.max(0,Math.cos(u*1.18+v*.25))**11;
    materialGain*=.91+.41*ribbon;
    grain+=Math.round(29*ribbon)+(Math.floor(v*146+u*2)&3)-1;
   }
   if(kind>=23&&kind<=26&&q>0){
    const t=Math.max(0,Math.min(1,(42-1/q)/30));
    materialGain=1+(materialGain-1)*(1+.34*t*t*(3-2*t));
   }
   const pool=kind===11&&typeof arrivalCeramicPool==='function'?arrivalCeramicPool(u,v):null;
   const wet=kind===-3&&typeof streetWetGlow==='function'?streetWetGlow(u,v)*(1-softwareDaylight*.48):0;
   const r=Math.max(0,Math.min(255,Math.round(red*(materialGain+(kind>=27&&kind<=30?.24*(1-materialGain):0))*(pool===null?1:.90+pool*.80))+grain+wet*40)),g=Math.max(0,Math.min(255,Math.round(green*materialGain*(pool===null?1:.96+pool*.54))+grain+wet*26)),b=Math.max(0,Math.min(255,Math.round(blue*materialGain*(pool===null?1:1.03+pool*.21))+grain+wet*12));pixels[offset]=(255<<24)|(b<<16)|(g<<8)|r;
  }
 }
}
const softwareChunks=new WeakMap();
function prepareSoftwareChunks(arr,faces){
 const cached=softwareChunks.get(arr);if(cached?.length===arr.length)return cached.chunks;
 const chunks=[];
 for(let start=0;start<faces.length;start+=128){
  const end=Math.min(start+128,faces.length);let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
  for(let f=start;f<end;f++){const i=faces[f].i;for(let j=i;j<i+30;j+=10){const x=arr[j],y=arr[j+1],z=arr[j+2];minX=Math.min(minX,x);minY=Math.min(minY,y);minZ=Math.min(minZ,z);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);maxZ=Math.max(maxZ,z);}}
  chunks.push({start,end,x:(minX+maxX)*.5,y:(minY+maxY)*.5,z:(minZ+maxZ)*.5,r:Math.hypot(maxX-minX,maxY-minY,maxZ-minZ)*.5});
 }
 softwareChunks.set(arr,{length:arr.length,chunks});return chunks;
}
function drawSoftwareMesh(arr,vp,eye,indoor,pixels,depth,width,height,dynamicMesh=false,decorativePower=1,exterior=!indoor){
 const shade={arr,eye,indoor,decorativePower,exterior,face:null,color:null};
 // Projection scratch is local to this synchronous draw, never retained by clipping.
 const p0={},p1={},p2={},projected=[p0,p1,p2];
 const faces=prepareSoftwareMesh(arr,dynamicMesh),planes=[];
 for(const [axis,sign] of [[0,1],[0,-1],[1,1],[1,-1]]){const a=vp[3]+vp[axis]*sign,b=vp[7]+vp[axis+4]*sign,c=vp[11]+vp[axis+8]*sign;planes.push([a,b,c,vp[15]+vp[axis+12]*sign,Math.hypot(a,b,c)]);}
 // Unroll the fixed four-plane loop without changing its arithmetic or order.
 const plane0=planes[0],plane1=planes[1],plane2=planes[2],plane3=planes[3];
 const chunks=dynamicMesh?[{start:0,end:faces.length}]:prepareSoftwareChunks(arr,faces);
 for(const chunk of chunks){
  if(!dynamicMesh){const {x,y,z,r}=chunk;if(vp[3]*x+vp[7]*y+vp[11]*z+vp[15]+r<.15)continue;let rejected=false;for(const p of planes)if(p[0]*x+p[1]*y+p[2]*z+p[3]<-r*p[4]){rejected=true;break;}if(rejected)continue;}
  for(let f=chunk.start;f<chunk.end;f++){const face=faces[f];
  const i=face.i,center=face.center,n=face.n,x=center[0],y=center[1],z=center[2],nx=n[0],ny=n[1],nz=n[2];
  if(nx*(eye[0]-x)+ny*(eye[1]-y)+nz*(eye[2]-z)<-.035)continue;
  const cameraDepth=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];if(cameraDepth+face.radius<.15)continue;
  if(plane0[0]*x+plane0[1]*y+plane0[2]*z+plane0[3]<-face.radius*plane0[4]||plane1[0]*x+plane1[1]*y+plane1[2]*z+plane1[3]<-face.radius*plane1[4]||plane2[0]*x+plane2[1]*y+plane2[2]*z+plane2[3]<-face.radius*plane2[4]||plane3[0]*x+plane3[1]*y+plane3[2]*z+plane3[3]<-face.radius*plane3[4])continue;
  for(let j=0;j<3;j++){const p=projected[j],k=i+j*10,wx=arr[k],wy=arr[k+1],wz=arr[k+2];p.w=vp[3]*wx+vp[7]*wy+vp[11]*wz+vp[15];p.cx=vp[0]*wx+vp[4]*wy+vp[8]*wz+vp[12];p.cy=vp[1]*wx+vp[5]*wy+vp[9]*wz+vp[13];p.x=p.cx/p.w;p.y=p.cy/p.w;p.u=undefined;p.v=undefined;}
  if((p0.w<.15&&p1.w<.15&&p2.w<.15)||(p0.cx< -p0.w&&p1.cx< -p1.w&&p2.cx< -p2.w)||(p0.cx>p0.w&&p1.cx>p1.w&&p2.cx>p2.w)||(p0.cy< -p0.w&&p1.cy< -p1.w&&p2.cy< -p2.w)||(p0.cy>p0.w&&p1.cy>p1.w&&p2.cy>p2.w))continue;
  if(face.garment){
   for(let j=0;j<3;j++){const tile=(arr[i+j*10+9]-64)%262144;projected[j].u=face.material===41?Math.floor(tile/512)/1000-.255:(face.material>=27&&face.material<=30||face.material>=33&&face.material<=36)?Math.floor(tile/512)/1450-.17:Math.floor(tile/512)/160-1;projected[j].v=face.material===41?(tile%512)/1000:(face.material>=27&&face.material<=30||face.material>=33&&face.material<=36)?(tile%512)/1900-.13:(tile%512)/182-.35;}
  }else if(face.material>=5||face.material< -1){const horizontal=Math.abs(ny)>.6,side=Math.abs(nx)>.5;for(let j=0;j<3;j++){projected[j].u=arr[i+j*10+(horizontal?0:side?2:0)];projected[j].v=arr[i+j*10+(horizontal?2:1)];}}
  const ps=p0.w>=.15&&p1.w>=.15&&p2.w>=.15?projected:clipNear(projected);if(ps.length<3)continue;
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  for(const p of ps){const sx=(p.x*.5+.5)*width,sy=(.5-p.y*.5)*height;minX=Math.min(minX,sx);maxX=Math.max(maxX,sx);minY=Math.min(minY,sy);maxY=Math.max(maxY,sy);}
  // Expand rather than shrink bounds to absorb interpolation roundoff at pixel edges.
  const pixelSlack=1e-9*(1+Math.max(Math.abs(minX),Math.abs(maxX),Math.abs(minY),Math.abs(maxY)));
  if(Math.max(0,Math.ceil(minX-.5-pixelSlack))>Math.min(width-1,Math.floor(maxX-.5+pixelSlack))||Math.max(0,Math.ceil(minY-.5-pixelSlack))>Math.min(height-1,Math.floor(maxY-.5+pixelSlack)))continue;
  if(ps===projected&&(cameraDepth<7&&(face.material===22||face.material>=27&&face.material<=30||face.material>=32&&face.material<=36||face.material===41)||cameraDepth<7&&(face.material===42||face.material===59))){rasterSoftwarePortrait(ps,arr,i,eye,indoor,pixels,depth,width,height,face.material);continue;}
  // Keep the original eager rasterizer for larger spans, avoiding a per-pixel branch.
  if((maxX-minX)*(maxY-minY)<=16){
   shade.face=face;shade.color=null;
   for(let j=1;j<ps.length-1;j++)rasterSoftwareTriangleLazy(ps[0],ps[j],ps[j+1],null,pixels,depth,width,height,face.material,shade);
  }else{
   const color=softwareColor(arr,face,eye,indoor,decorativePower);
   for(let j=1;j<ps.length-1;j++)rasterSoftwareTriangle(ps[0],ps[j],ps[j+1],color,pixels,depth,width,height,face.material,exterior);
  }
 }
}
}
function fillSoftwareSky(pixels,width,height,pitch,indoor,yaw=0,zoom=1){
 if(indoor){pixels.fill(0xff28201a);return;}
 const scale=Math.tan(67*Math.PI/360)/zoom,aspect=width/height;
 const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
 // Sample every four pixels with interpolation. Reuse the game camera basis
 // so the clouds stay on the skyline when the player turns.
 const step=4,cols=Math.ceil(width/step)+1,rows=Math.ceil(height/step)+1,grid=new Float32Array(cols*rows*3);
 for(let j=0;j<rows;j++){
  const v=(1-j*step*2/height)*scale;
  for(let i=0;i<cols;i++){
   const u=(i*step*2/width-1)*scale*aspect,inv=1/Math.hypot(1,u,v);
   const forward=cp-v*sp;
   const color=stormSky((sy*forward+cy*u)*inv,(sp+v*cp)*inv,(-cy*forward+sy*u)*inv,softwareDaylight);
   grid.set(color,(j*cols+i)*3);
  }
 }
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const f=(x%step)/step,g=(y%step)/step,n=(Math.floor(y/step)*cols+Math.floor(x/step))*3,m=n+cols*3;
  const a=(1-f)*(1-g),b=f*(1-g),c=(1-f)*g,d=f*g;let color=0xff000000;
  for(let ch=0;ch<3;ch++)color|=Math.round(255*skySat(grid[n+ch]*a+grid[n+ch+3]*b+grid[m+ch]*c+grid[m+ch+3]*d))<<(ch*8);
  pixels[y*width+x]=color;
 }
}
function overlayParkGlass(geometry,vp,eye,pixels,depth,width,height,layer){
 if(!geometry.length)return;
 layer.depth.fill(0);
 drawSoftwareMesh(geometry,vp,eye,false,layer.pixels,layer.depth,width,height,true);
 for(let i=0;i<pixels.length;i++){
  if(layer.depth[i]<=depth[i])continue;
  const a=pixels[i],b=layer.pixels[i];
  const mix=shift=>Math.round(.77*((a>>>shift)&255)+.23*((b>>>shift)&255));
  pixels[i]=(255<<24)|(mix(16)<<16)|(mix(8)<<8)|mix(0);
 }
}
function renderSoftware(vp,eye,{geometry=activeGeometry,dynamic=D,indoor=!!explore.indoors,pitch=player.pitch,decorativePower=explore.worldConsequences.decorativePower,zoom=1}={}){
 const ctx=soft,w=canvas.width,h=canvas.height;
 if(!softwareFrame||softwareFrame.width!==w||softwareFrame.height!==h){
  const image=ctx.createImageData(w,h);
  softwareFrame={width:w,height:h,image,pixels:new Uint32Array(image.data.buffer),depth:new Float32Array(w*h),staticPixels:new Uint32Array(w*h),staticDepth:new Float32Array(w*h),vp:[],geometry:null,indoor:null};
 }
 const state=softwareFrame,changed=state.decorativePower!==decorativePower||state.geometry!==geometry||state.geometryLength!==geometry.length||state.indoor!==indoor||state.daylight!==softwareDaylight||state.mist!==softwareMorningMist||state.roomLight!==softwareRoomLight||state.godLight!==softwareGodLight||state.galleryLeft!==softwareGalleryPower?.[0]||state.galleryRight!==softwareGalleryPower?.[1]||vp.some((v,i)=>Math.abs(v-state.vp[i])>1e-7)||state.vp.length!==16;
 if(changed){
  fillSoftwareSky(state.staticPixels,w,h,pitch,indoor&&explore.current?.type!=='bridge',player.yaw||0,zoom);state.staticDepth.fill(0);
  drawSoftwareMesh(geometry,vp,eye,indoor,state.staticPixels,state.staticDepth,w,h,false,decorativePower,!indoor||explore.current?.type==='bridge');
  state.decorativePower=decorativePower;state.geometry=geometry;state.geometryLength=geometry.length;state.indoor=indoor;state.daylight=softwareDaylight;state.mist=softwareMorningMist;state.roomLight=softwareRoomLight;state.godLight=softwareGodLight;state.galleryLeft=softwareGalleryPower?.[0];state.galleryRight=softwareGalleryPower?.[1];state.vp=Array.from(vp);
 }
 state.pixels.set(state.staticPixels);state.depth.set(state.staticDepth);
 if(dynamic?.length)drawSoftwareMesh(dynamic,vp,eye,indoor,state.pixels,state.depth,w,h,true,decorativePower);
 if(parkGlass.length){
  state.parkGlass??={pixels:new Uint32Array(w*h),depth:new Float32Array(w*h)};
  overlayParkGlass(parkGlass,vp,eye,state.pixels,state.depth,w,h,state.parkGlass);
 }
 ctx.putImageData(state.image,0,0);
}

function drawAtmosphere(t,vp){if(!fx)return;if(atmosphere.width!==innerWidth||atmosphere.height!==innerHeight){atmosphere.width=innerWidth;atmosphere.height=innerHeight;}const w=atmosphere.width,h=atmosphere.height;fx.clearRect(0,0,w,h);if(!graphics.effects||explore.indoors)return;
fx.globalCompositeOperation='lighter';if(budget.effects){const eye=[player.x,1.68,player.z];
 for(const lamp of facadeEmitters){
  const dist=Math.hypot(lamp.x-player.x,lamp.z-player.z);if(dist>30)continue;
  const p=project(vp,lamp.x,lamp.y,lamp.z);if(p.w<1||Math.abs(p.x)>1.15||Math.abs(p.y)>1.15||streetSignOccluded(lamp,eye,facadeOccluders))continue;
  const x=(p.x*.5+.5)*w,y=(-p.y*.5+.5)*h,r=Math.min(38,310/(dist+3)),halo=fx.createRadialGradient(x,y,0,x,y,r);
  halo.addColorStop(0,'rgba('+lamp.rgb+','+(.19-.10*softwareDaylight)+')');halo.addColorStop(.33,'rgba('+lamp.rgb+',.045)');halo.addColorStop(1,'rgba('+lamp.rgb+',0)');
  fx.fillStyle=halo;fx.fillRect(x-r,y-r,r*2,r*2);
 }
 drawTaxiEmitterHalo(fx,vp,w,h,t);
 if(!reducedMotion)drawTaxiMist(fx,vp,w,h,t);
 }fx.globalCompositeOperation='source-over';if(reducedMotion)return;fx.lineWidth=.65;for(let i=0,limit=Math.round(budget.particles*auroraRainLevel(life.minute));i<limit;i++){const depth=.45+(i%5)*.14,x=((i*149.3+t*24*depth)%(w+30))-15,y=((i*97.6+t*(200+depth*160))%(h+50))-25;fx.strokeStyle='rgba(147,191,203,'+(.035+depth*.055)+')';fx.beginPath();fx.moveTo(x,y);fx.lineTo(x-3*depth,y+12*depth);fx.stroke();}}
// A bounded near-field effect in the existing lighting layer. Glass and
// paint remain visible when FX are disabled or reduced motion is enabled.
function drawTaxiEmitterHalo(ctx,vp,w,h,t){
 const eye=[player.x,airPlayer?airPlayer.y+1.21:(airRoof?.height||0)+1.68,player.z];
 for(const v of airFleet){
  if(v.id==='cargo-1'||!['pickup','pickup_descent','flight','landing'].includes(v.phase))continue;
  const dist=Math.hypot(v.x-eye[0],v.y-eye[1],v.z-eye[2]);
  if(dist<2.3||dist>32)continue;
  const proxy={x:v.x,y:v.y-.28,z:v.z,nx:(eye[0]-v.x)/dist,nz:(eye[2]-v.z)/dist};
  if(streetSignOccluded(proxy,eye,facadeOccluders))continue;
  const a=v.yaw||0,c=Math.cos(a),s=Math.sin(a),power=.24+(reducedMotion?0:Math.sin(t*2.15)*.020);
  const nearSide=Math.sign((eye[0]-v.x)*c+(eye[2]-v.z)*s);
  for(const z of [-.56,.65]){
   const x=(nearSide||1)*.62;
   const p=project(vp,v.x+x*c-z*s,v.y-.405,v.z+x*s+z*c);
   if(p.w<1||Math.abs(p.x)>1.12||Math.abs(p.y)>1.12)continue;
   const px=(p.x*.5+.5)*w,py=(.5-p.y*.5)*h,r=Math.min(28,155/(dist+3));
   const glow=ctx.createRadialGradient(px,py,0,px,py,r);
   glow.addColorStop(0,'rgba(72,135,255,'+power+')');
   glow.addColorStop(.42,'rgba(54,99,255,'+power*.33+')');
   glow.addColorStop(1,'rgba(34,63,255,0)');
   ctx.fillStyle=glow;ctx.fillRect(px-r,py-r,r*2,r*2);
  }
 }
}
function drawTaxiMist(ctx,vp,w,h,t){
 const eye=[player.x,airPlayer?airPlayer.y+1.21:(airRoof?.height||0)+1.68,player.z];
 for(const taxi of airFleet){
  if(!['landing','pickup_descent','pickup'].includes(taxi.phase))continue;
  const distance=Math.hypot(taxi.x-eye[0],taxi.y-eye[1],taxi.z-eye[2]);if(distance<2.4||distance>43)continue;
  const proxy={x:taxi.x,y:taxi.y-.42,z:taxi.z,nx:(eye[0]-taxi.x)/distance,nz:(eye[2]-taxi.z)/distance};
  if(streetSignOccluded(proxy,eye,facadeOccluders))continue;
  const n=budget.tier>1?3:6;
  for(let i=0;i<n;i++){
   const age=(t*.61+i/n)%1,s=Math.sin(i*2.4),c=Math.cos(i*2.4);
   const p=project(vp,taxi.x+c*(.4+age*.92),taxi.y-.31-age*.55,taxi.z+s*(.4+age*.95));
   if(p.w<1||Math.abs(p.x)>1.12||Math.abs(p.y)>1.12)continue;
   const x=(p.x*.5+.5)*w,y=(.5-p.y*.5)*h,r=Math.min(29,(12+age*24)*6/(distance+1));
   const glow=ctx.createRadialGradient(x,y,0,x,y,r);
   glow.addColorStop(0,'rgba(125,171,183,'+((1-age)*.13)+')');glow.addColorStop(1,'rgba(125,171,183,0)');
   ctx.fillStyle=glow;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
 }
}
// Public wayfinding uses catalog names only, never resident biographies or homes.
function createStreetSigns(catalog,places,privateVenues=[],spaces=[]){
 const restricted=new Set(privateVenues.map(v=>v.id));
 const signs=catalog.buildings.map(b=>{const nx=-Math.sin(b.door.yaw),nz=Math.cos(b.door.yaw);return {
  id:b.id,label:b.label,x:b.door.x+nx*.12,y:3.8,z:b.door.z+nz*.12,nx,nz,
  names:(b.venueIds||[]).map(id=>({id,name:b.venueNames?.[id]||places[id]?.name||privateVenues.find(v=>v.id===id)?.label,private:restricted.has(id),floor:Number.isInteger(b.roomFloors?.venues?.[id])?b.roomFloors.venues[id]:null})).filter(v=>typeof v.name==='string'&&v.name.trim())
 };});
 return signs.concat(spaces.map(s=>({id:s.id,label:'Jardin public · accès libre',x:s.entrance.x,y:2.8,z:s.entrance.z,nx:-s.side,nz:0,names:[{id:s.id,name:s.title,private:false,floor:null}]})));
}
function visibleStreetNames(sign,granted){return sign.names.filter(v=>!v.private||granted.has(v.id));}
function streetVenueLabel(venue){return venue.name+(venue.floor===0?' · rez-de-chaussée':Number.isInteger(venue.floor)?' · étage '+venue.floor:'');}
// Segment/box occlusion is shared by WebGL and software. No depth readback or
// per-frame triangle scan is needed; rear entrances cannot show through towers.
function streetSignOccluded(sign,eye,buildings){
 if((eye[0]-sign.x)*sign.nx+(eye[2]-sign.z)*sign.nz<=.05)return true;
 const end=[sign.x,sign.y,sign.z],delta=end.map((v,i)=>v-eye[i]);
 for(const b of buildings){
  const lo=[b.x-b.w/2,0,b.z-b.d/2],hi=[b.x+b.w/2,b.h,b.z+b.d/2];let near=0,far=1;
  for(let i=0;i<3;i++){
   if(Math.abs(delta[i])<1e-7){if(eye[i]<lo[i]||eye[i]>hi[i]){far=-1;break;}}
   else{let a=(lo[i]-eye[i])/delta[i],c=(hi[i]-eye[i])/delta[i];if(a>c)[a,c]=[c,a];near=Math.max(near,a);far=Math.min(far,c);if(near>far)break;}
  }
  if(near<=far&&far>.001&&near<.995)return true;
 }
 return false;
}
function wrapStreetName(text,maxWidth,measure){
 const lines=[];let line='';for(const word of text.split(/\s+/)){const next=line?line+' '+word:word;if(line&&measure(next)>maxWidth){lines.push(line);line=word;}else line=next;}if(line)lines.push(line);return lines;
}
function streetRectsOverlap(a,b){return a.x<b.x+b.w+8&&a.x+a.w+8>b.x&&a.y<b.y+b.h+8&&a.y+a.h+8>b.y;}
function layoutStreetSigns(candidates,width,height,measure,blocked=[]){
 const placed=[],limit=width<760?2:4,maxWidth=Math.min(width-24,width<760?260:300);
 for(const c of [...candidates].sort((a,b)=>a.distance-b.distance)){
  const lines=c.names.flatMap(v=>wrapStreetName(streetVenueLabel(v)+(v.private?' · sur invitation':''),maxWidth-24,measure));
  if(!lines.length)lines.push('Hall · ascenseur');
  const heading=c.label+' · '+Math.round(c.distance)+' m',w=Math.min(maxWidth,Math.max(154,measure(heading)+24,...lines.map(t=>measure(t)+24))),h=34+lines.length*19;
  const positions=[{x:c.sx-w/2,y:c.sy-h-12},{x:c.sx-w/2,y:c.sy+12},{x:c.sx+15,y:c.sy-h/2},{x:c.sx-w-15,y:c.sy-h/2}];
  for(const p of positions){const r={x:Math.max(12,Math.min(width-w-12,p.x)),y:p.y,w,h};if(r.y<82||r.y+r.h>height-85||[...blocked,...placed].some(b=>streetRectsOverlap(r,b)))continue;placed.push({...c,...r,heading,lines});break;}
  if(placed.length>=limit)break;
 }
 return placed;
}
const streetSigns=createStreetSigns(explore.catalog,PLACES,RELATIONSHIP_VENUES,streetSpaces.spaces);
let signGrantSource=null,signGrants=new Set(),signObstacles=[],lastSignObstacles=-1;
function streetVenueGrants(){if(signGrantSource!==relationships){signGrantSource=relationships;signGrants=new Set(Object.values(relationships.npcs).flatMap(r=>r.invitedVenueIds||[]));}return signGrants;}
function drawStreetSigns(vp,eye,t,enabled){
 if(explore.catalog.buildings[0]?.address)return;
 if(!fx||!enabled||explore.indoors)return;
 const w=innerWidth,h=innerHeight,granted=streetVenueGrants(),candidates=[];
 for(const sign of streetSigns){const distance=Math.hypot(sign.x-eye[0],sign.z-eye[2]);if(distance>30)continue;const p=project(vp,sign.x,sign.y,sign.z);if(p.w<=.2||Math.abs(p.x)>1.02||Math.abs(p.y)>1||streetSignOccluded(sign,eye,explore.catalog.buildings))continue;candidates.push({...sign,distance,names:visibleStreetNames(sign,granted),sx:(p.x*.5+.5)*w,sy:(.5-p.y*.5)*h});}
 if(t-lastSignObstacles>.3){lastSignObstacles=t;signObstacles=[];for(const el of document.querySelectorAll('header,.objective,.district,.controls,#joystick,#mapButton,#interact,#sceneAction')){const r=el.getBoundingClientRect();if(r.width&&r.height)signObstacles.push({x:r.left,y:r.top,w:r.width,h:r.height});}}
 fx.save();fx.globalCompositeOperation='source-over';fx.font='600 13px "DM Sans", sans-serif';fx.textAlign='left';fx.textBaseline='top';
 let blocked=signObstacles;
 const speaker=ambientLines[0]&&renderNpcs.find(n=>n.id===ambientLines[0].speakerId);
 if(speaker){const p=project(vp,speaker.x,(residentLabelHeights.get(speaker.id)||2.55)+.55,speaker.z);if(p.w>0&&Math.abs(p.x)<1&&Math.abs(p.y)<1)blocked=[...blocked,{x:(p.x*.5+.5)*w-140,y:(.5-p.y*.5)*h-105,w:280,h:118}];}
 const panels=layoutStreetSigns(candidates,w,h,s=>fx.measureText(s).width,blocked);
 for(const p of panels){
  fx.globalAlpha=Math.min(1,(31-p.distance)/7);fx.strokeStyle='#80c8bc';fx.lineWidth=1;fx.beginPath();fx.moveTo(p.sx,p.sy);fx.lineTo(Math.max(p.x+8,Math.min(p.x+p.w-8,p.sx)),Math.max(p.y,Math.min(p.y+p.h,p.sy)));fx.stroke();fx.fillStyle='#b3f5df';fx.fillRect(p.sx-2,p.sy-2,4,4);
  fx.fillStyle='rgba(5,22,29,.94)';fx.fillRect(p.x,p.y,p.w,p.h);fx.strokeStyle='rgba(143,225,206,.65)';fx.strokeRect(p.x+.5,p.y+.5,p.w-1,p.h-1);fx.fillStyle='#a5f6da';fx.fillRect(p.x,p.y,3,p.h);
  fx.font='11px "DM Sans", sans-serif';fx.fillStyle='#a4c9c7';fx.fillText(p.heading,p.x+12,p.y+8);fx.font='600 13px "DM Sans", sans-serif';fx.fillStyle='#f1fff7';for(let i=0;i<p.lines.length;i++)fx.fillText(p.lines[i],p.x+12,p.y+27+i*19);
 }
 fx.restore();
}
// Project the real letterboard plane and clip it at the camera. An affine
// projection of the center alone expands letters off the wall at oblique angles.
const facadeOccluders=explore.catalog.buildings.map(b=>({...b,w:Math.abs(b.x)<.01?b.w:b.w-.7,d:Math.abs(b.x)<.01?b.d:b.d-.7}));
function drawFacadeTriangle(ctx,tex,a,b,c,w,h){
 const x=p=>(p.x*.5+.5)*w,y=p=>(.5-p.y*.5)*h;
 const X=x(a),Y=y(a),x1=x(b),y1=y(b),x2=x(c),y2=y(c);
 if(Math.max(X,x1,x2)<0||Math.min(X,x1,x2)>w||Math.max(Y,y1,y2)<0||Math.min(Y,y1,y2)>h)return;
 const u1=b.u-a.u,u2=c.u-a.u,v1=b.v-a.v,v2=c.v-a.v,det=u1*v2-u2*v1;
 if(Math.abs(det)<1e-6||Math.abs((x1-X)*(y2-Y)-(x2-X)*(y1-Y))<.10)return;
 const A=((x1-X)*v2-(x2-X)*v1)/det,C=((x2-X)*u1-(x1-X)*u2)/det;
 const B=((y1-Y)*v2-(y2-Y)*v1)/det,D=((y2-Y)*u1-(y1-Y)*u2)/det;
 ctx.save();ctx.beginPath();ctx.moveTo(X,Y);ctx.lineTo(x1,y1);ctx.lineTo(x2,y2);ctx.closePath();ctx.clip();
 ctx.transform(A,B,C,D,X-A*a.u-C*a.v,Y-B*a.u-D*a.v);ctx.drawImage(tex,0,0);ctx.restore();
}
function projectedFacadeStrips(sign,vp,textureWidth,textureHeight,strips=12){
 const sample=(u,v)=>{
  const across=(u-.5)*sign.width,y=sign.y+(.5-v)*sign.height;
  return {...project(vp,sign.x+across*sign.tx,y,sign.z+across*sign.tz),u:u*textureWidth,v:v*textureHeight};
 };
 const result=[];
 for(let i=0;i<strips;i++){
  const a=i/strips,b=(i+1)/strips;
  const poly=clipNear([sample(a,0),sample(b,0),sample(b,1),sample(a,1)]);
  for(let j=1;j<poly.length-1;j++)result.push([poly[0],poly[j],poly[j+1]]);
 }
 return result;
}
// A single light outline links F to the actual object selected in the scene.
function drawSceneFocus(vp,enabled){
 if(!fx||!enabled)return;const target=explore.focus,a=target?.anchor;if(!a||![a.x,a.z].every(Number.isFinite))return;
 const p=project(vp,a.x,Number.isFinite(a.y)?a.y:1.1,a.z);if(p.w<=.15||Math.abs(p.x)>.94||Math.abs(p.y)>.86)return;
 const x=(p.x*.5+.5)*innerWidth,y=(.5-p.y*.5)*innerHeight;
 fx.save();fx.globalCompositeOperation='source-over';fx.globalAlpha=.9;fx.strokeStyle='#caffea';fx.lineWidth=1.7;
 fx.beginPath();for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){fx.moveTo(x+sx*7,y+sy*13);fx.lineTo(x+sx*13,y+sy*13);fx.lineTo(x+sx*13,y+sy*7);}fx.stroke();fx.restore();
}
// The map also offers full, selectable text for nearby addresses (canvas signs
// are decorative). Existing searchable Lieux & adresses keeps every address.
const nearbyPlaces=document.createElement('section');nearbyPlaces.id='nearbyPlaces';nearbyPlaces.setAttribute('aria-label','Lieux à proximité');nearbyPlaces.style.cssText='margin:12px 0;padding:10px 12px;border:1px solid #7ba2b833;border-radius:4px';
$('#mapCanvas').nextElementSibling.after(nearbyPlaces);let nearbyPlacesKey='';
function updateNearbyPlaces(){
 const origin=explore.current?explore.catalog.buildings.find(b=>b.id===explore.current.buildingId)?.door||player:player;
 const granted=streetVenueGrants(),entries=streetSigns.map(s=>({...s,names:visibleStreetNames(s,granted),distance:Math.hypot(s.x-origin.x,s.z-origin.z)})).sort((a,b)=>a.distance-b.distance).slice(0,4);
 const key=entries.map(s=>s.id+':'+Math.round(s.distance)+':'+s.names.map(v=>v.id).join(',')).join('|');if(key===nearbyPlacesKey)return;nearbyPlacesKey=key;
 const heading=document.createElement('strong');heading.textContent='Lieux à proximité';heading.style.cssText='font-size:12px;color:#a5f6da';const list=document.createElement('ul');list.style.cssText='list-style:none;padding:0;margin:8px 0 0';
 for(const s of entries){const li=document.createElement('li');li.style.cssText='padding:5px 0;font-size:12px;line-height:1.6';const names=document.createElement('span');names.textContent=s.names.length?s.names.map(v=>streetVenueLabel(v)+(v.private?' (sur invitation)':'')).join(' · '):'Hall et ascenseur';const address=document.createElement('small');address.style.cssText='display:block;color:#9bbdc0';address.textContent=(explore.catalog.buildings.find(b=>b.id===s.id)?.address?.label||s.label)+' · '+Math.round(s.distance)+' m';li.append(names,address);list.append(li);}nearbyPlaces.replaceChildren(heading,list);
}
// One live utterance at a time. The speaker's real mesh sets the anchor.
const neighbourBubble=document.createElement('aside');
neighbourBubble.className='neighbour-bubble';
neighbourBubble.hidden=true;
neighbourBubble.setAttribute('role','status');
neighbourBubble.setAttribute('aria-atomic','true');
$('#npcLabels').append(neighbourBubble);
let lastNeighbourBubble='';
function drawAmbientDialogue(vp,eye,enabled){
 const worker=enabled&&explore.current?.venueId==='cafe'?renderNpcs.find(n=>n.activityStationId==='cafe:11'&&n.motionPhase==='active'&&!n.walking):null;
 const announcement=worker&&echoCafe.current(echoCafeSeconds,worker.id);
 const lines=enabled?(announcement?[{speakerId:worker.id,text:announcement.message,key:'echo-cafe:'+announcement.expires,displaySpeaker:'Écho · Poste café'},...ambientLines]:ambientLines):[];
 const projectedHeight=innerHeight,projectedWidth=innerWidth;
 let walls=null;
 for(const line of lines){
  if(line.approaching||!line.text)continue;
  const actor=renderNpcs.find(n=>n.id===line.speakerId);
  const head=actor&&speechHeadHeights.get(actor.id);
  if(!Number.isFinite(head))continue;
  const pos=nearbySpeechAnchor(project(vp,actor.x,head,actor.z),{width:projectedWidth,height:projectedHeight},Math.hypot(eye[0]-actor.x,eye[2]-actor.z));
  if(!pos)continue;
  walls??=explore.indoors?(explore.room?.colliders||[]):allStreetColliders.filter(colliderLive);
  if(!isPlayerGreetingSightClear(eye,actor,walls,head-.16))continue;
  const key=actor.id+':'+line.key;
  if(lastNeighbourBubble!==key){
   const row=document.createElement('span'),name=document.createElement('strong');
   name.textContent=(line.displaySpeaker||actor.name||actor.id)+' : ';
   row.append(name,document.createTextNode(line.text));neighbourBubble.replaceChildren(row);
   lastNeighbourBubble=key;neighbourBubble.dataset.speaker=actor.id;
   if(line.story)cityStories.overhear(line.story,line.turn);
  }
  neighbourBubble.dataset.caption=pos.caption?'true':'false';
  neighbourBubble.style.transform='translate3d('+pos.x+'px,'+pos.y+'px,0) translate(-50%,-100%)';
  neighbourBubble.style.setProperty('--speech-tail',pos.tail+'px');
  neighbourBubble.hidden=false;
  return;
 }
 neighbourBubble.hidden=true;
}
const walkingAudio=createFootstepCadence();
let vehicleAudioAt=-Infinity;

function audioStreetSpace(){
 if(explore.indoors)return null;
 return streetSpaces.spaces.find(s=>Math.hypot(player.x-s.x,player.z-s.z)<12)?.id||null;
}
function syncCitySound(){
 soundscape.update({scene:arrivalActive?'indoor':airPlayer?'transit':explore.indoors?(explore.current?.venueId||explore.current?.type||'indoor'):(audioStreetSpace()||'rue'),
  time:life.minute%1440/60,hidden:document.hidden,paused:!arrivalActive&&(life.paused||!started)});
 if($('#help').open)refreshSoundMonitor();
}
const labelVisible=new Uint8Array(labels.length);
const writeResidentLabel=(index,visible,p)=>{
 if(labelVisible[index]!==Number(visible)){
  labels[index].style.display=visible?'block':'none';labelVisible[index]=Number(visible);
 }else if(!visible&&labels[index].style.display==='')labels[index].style.display='none';
 if(!visible)return;
 const x=Math.round((p.x*.5+.5)*innerWidth)+'px',y=Math.round((.5-p.y*.5)*innerHeight)+'px';
 if(labels[index].style.left!==x)labels[index].style.left=x;
 if(labels[index].style.top!==y)labels[index].style.top=y;
};
function updateResidentLabels(vp){
 const indexed=new Map(renderNpcs.map(n=>[n.id,n]));let closest=4.4;nearest=null;
 let focusId=null,focusScore=Infinity;
 if(started&&!chatNpc)for(const n of renderNpcs){
  const distance=Math.hypot(n.x-player.x,n.z-player.z);
  if(distance>5.8||!n.walking&&!n.held&&['rest','hygiene'].includes(n.plan.kind))continue;
  const p=project(vp,n.x,(n.roofHeight||0)+(residentLabelHeights.get(n.id)||2.2),n.z),score=distance+Math.abs(p.x)*4;
  if(p.w>.3&&Math.abs(p.x)<.51&&Math.abs(p.y)<.87&&score<focusScore){focusScore=score;focusId=n.id;}
 }
 for(let i=0;i<npcs.length;i++){
  const n=indexed.get(npcs[i].id);
  if(!n){writeResidentLabel(i,false);continue;}
  const dist=Math.hypot(n.x-player.x,n.z-player.z);
  const asleep=['rest','hygiene'].includes(n.plan.kind)&&!n.route.length&&!n.held&&!['arriving','moving','leaving'].includes(n.motionPhase);
  if(!asleep&&dist<closest){nearest=n;closest=dist;}
  const walkingTogether=escort.active?.id===n.id;
  if(labels[i].classList.contains('escort-person')!==walkingTogether)labels[i].classList.toggle('escort-person',walkingTogether);
  if(!started||asleep||dist>=(walkingTogether?16:13)||chatNpc){writeResidentLabel(i,false);continue;}
  const p=project(vp,n.x+.1,(n.roofHeight||0)+(residentLabelHeights.get(n.id)||2.55),n.z);
  const show=p.w>0&&Math.abs(p.x)<1.05&&Math.abs(p.y)<1;
  const thought=labels[i].lastElementChild,action=thought.previousElementSibling,activity=show&&focusId===n.id?visibleActionFor(n):null;
  if(action.hidden===!!activity)action.hidden=!activity;
  if(activity&&action.textContent!==activity.label)action.textContent=activity.label;
  const thinking=activity&&visibleResidentThought(n,activity);
  if(thought.hidden===!!thinking)thought.hidden=!thinking;
  if(thinking){const content='Pense : « '+thinking+' »';if(thought.textContent!==content)thought.textContent=content;}
  writeResidentLabel(i,show,p);
 }
}
const lens=createCameraFraming({reducedMotion}),lensButton=$('#cameraLens');
function canInspectWithLens(){return started&&!arrivalActive&&!airPlayer&&!chatNpc&&!externalCinema&&!document.hidden&&!$('dialog[open]');}
function lensUI(){
 const current=lens.target;
 const label=current>1.01?current.toFixed(1).replace('.',',')+'×':'Vue';
 if(lensButton.textContent!==label)lensButton.textContent=label;
 const pressed=String(current>1.01);
 if(lensButton.getAttribute('aria-pressed')!==pressed)lensButton.setAttribute('aria-pressed',pressed);
}
lensButton.onclick=()=>{if(canInspectWithLens()){lens.cycle();lensUI();}};
let nextPhotoAttempt=0;
function captureDiegoPhoto(t,vp,eye){
 if((!gl&&!soft)||t<nextPhotoAttempt||!worldSession.owned)return;
 const actor=renderNpcs.find(n=>n.id==='diego'&&n.photoPose),location=explore.current,minute=Math.floor(life.minute);
 if(!actor||!diegoAlbum.canTake({actor,location,minute}))return;
 nextPhotoAttempt=t+12;
 const result=diegoAlbum.take({actor,location,minute,render:()=>gl?captureDiegoWorldPhoto(gl,{actor,location,minute,
  makeCanvas:()=>document.createElement('canvas'),
  draw:(camera,w,h)=>{
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniformMatrix4fv(uVP,false,matrix(camera.eye,camera.yaw,camera.pitch,w/h));
   gl.uniform3fv(uEye,camera.eye);
   bind(buf);gl.drawArrays(gl.TRIANGLES,0,activeGeometry.length/10);
   return true;
  }}):captureDiegoSoftwarePhoto({actor,location,minute,makeCanvas:()=>document.createElement('canvas'),
  draw:(camera,w,h,rgba)=>{
   const pixels=new Uint32Array(rgba.buffer),depth=new Float32Array(w*h);
   fillSoftwareSky(pixels,w,h,camera.pitch,true,camera.yaw,1);
   drawSoftwareMesh(activeGeometry,matrix(camera.eye,camera.yaw,camera.pitch,w/h),camera.eye,true,pixels,depth,w,h,false,explore.worldConsequences.decorativePower,false);
   return true;
  }})});
 if(gl){gl.uniformMatrix4fv(uVP,false,vp);gl.uniform3fv(uEye,eye);}
 if(result)saveLife();
}
function frame(ts){requestAnimationFrame(frame);
 if(arrivalActive){renderArrivalRoom(ts);return;}
 if(shortChatExpires&&chatNpc&&ts>=shortChatExpires&&!dialogueRequests.get(chatNpc.id)){
  const n=chatNpc;closeChat();if(phoneDialog?.open&&phoneTab==='quote')phoneDialog.close();
  toast(n.name+' reprend sa journée. Tu peux revenir quand tu veux.');
 }const t=ts/1000,rawElapsed=last?Math.max(0,(ts-last)/1000):0;
 const playedFrame=activeFrameElapsed(rawElapsed,{active:!document.hidden,gapLimit:fastClock?1:SESSION_GAP_LIMIT_SECONDS});
 const elapsed=Math.min(playedFrame,1),dt=Math.min(elapsed,.04);
 if(!document.hidden&&started&&!life.paused&&!parkWcNpc.busy()){parkWcNpc.publish();parkToiletDoor.advance(dt);}
 last=ts;presentationFrame++;if(presentationFrame%15===0)syncCitySound();
 presentationDelta=document.hidden||life.paused?0:elapsed;
 const sceneTime=sceneClock.advance(elapsed,{started,paused:life.paused,hidden:document.hidden,speed:life.speed});
 const socialTime=socialClock.advance(elapsed,{started,paused:life.paused,hidden:document.hidden});
 if(document.hidden||life.paused||!worldSession.owned)cityHealth.reset();
 if(document.hidden){roofGarden.advance(null,false);cityWater.advance(null,false);return;}
 paintCafeThresholdFade(ts);
 cafeAurores.step({room:explore.room,player,actors:explore.current?.venueId==='cafe'?explore.visibleResidents():[],dt,paused:!started||life.paused,reducedMotion});
 if(qaMode&&presentationFrame%15===0){const cafeState=cafeAurores.state();canvas.dataset.cafeRender=cafeState.status;canvas.dataset.cafeTriangles=String(cafeState.triangles);canvas.dataset.cafeEntrance=String(explore.current?.venueId==='cafe'?cafeState.entry:cafeStreetDoor.phase);canvas.dataset.cafeWc=String(cafeState.wc);canvas.dataset.playerPosition=JSON.stringify({x:player.x,z:player.z,yaw:player.yaw});canvas.dataset.cafeGlError=gl?String(gl.getError()):'software';}
 if(soundscape.enabled&&t-vehicleAudioAt>=.14){
  vehicleAudioAt=t;
  soundscape.vehicles(explore.indoors||life.paused||!started?[]:airFleet.filter(v=>['approach','pickup_descent','flight','landing','return'].includes(v.phase)),{...player,y:airPlayer?.y??airRoof?.height??1.68});
 }
 if(started)tickAirMobility(Math.min(elapsed,.18),rawElapsed);
 const qualitySample=adaptiveQuality.sample(elapsed,{active:started,moving:!!moving||!!keys.ArrowLeft||!!keys.ArrowRight});autoSlow=adaptiveQuality.level>0;if(qualitySample.fps!==null){const qualityText=(gl?'Rendu WebGL':'Rendu de compatibilité')+' · '+Math.round(qualitySample.fps)+' images/s · '+(graphics.quality==='auto'?(autoSlow?'résolution adaptée':'détails actifs'):graphics.quality==='eco'?'mode économique':'qualité élevée');if($('#graphicsStatus').textContent!==qualityText)$('#graphicsStatus').textContent=qualityText;}const frameCPUStart=performance.now();if(started&&!document.hidden){if(rawElapsed>(fastClock?1:SESSION_GAP_LIMIT_SECONDS)){crafting.advance({paused:true});influence.advance({paused:true});renovation.advance({paused:true});initiatives.advance({paused:true});personalInitiatives.advance({paused:true});alcohol.advance(null,{paused:true});}if(fastClock){const before=life.minute;if(rawElapsed<=1)life.advance(elapsed);supplyElapsed=life.minute-before;}else supplyElapsed=advanceSessionGame(life,rawElapsed);}const movementProof=godIntervention.trafficRecovered;
 for(const trouble of godMovement.sample({residents:npcs,now:t,enabled:started&&worldSession.owned&&!life.paused&&!document.hidden,discontinuous:rawElapsed>1,onRecovered:movementProof}))godIntervention.traffic(trouble);
 residentAudiobooks.advance({residents:npcs,minute:life.minute,seconds:rawElapsed,active:started&&worldSession.owned&&!life.paused&&!document.hidden&&!saveSwapInProgress,at:explore.confirmedHouseholdPresence});
 if(t-lastTeamSample>=2){
  lastTeamSample=t;
  const minute=Math.floor(life.minute),active=started&&worldSession.owned&&!life.paused&&!document.hidden;
  if(localRentPilot.active)localRentPilot.tick(minute,{playing:started&&!life.paused,visible:!document.hidden,ownsWorld:worldSession.owned});
  const echoChanged=echoWaterWatch(minute,active);
  // Check the actual public threshold being observed. Do not claim to see
  // an off-camera interior from a resident's itinerary alone.
  let thresholds=[];
  if(active&&!airPlayer&&!airRoof){
   const venue=explore.current?.type==='venue'?explore.current.venueId:null;
   if(venue&&shareableResidentVenue(venue))thresholds=[{scene:venue,scope:'inside',door:explore.room?.exit}];
   else if(!explore.indoors){
    const nearby=[];
    for(const building of explore.catalog.buildings)for(const shop of building.storefronts||[]){
     const id=shop.venueId;
     if(!shareableResidentVenue(id))continue;
     const door=streetDoorFor(building,id),d=Math.hypot(player.x-door.x,player.z-door.z);
     if(d<18)nearby.push({scene:id,scope:'street',portal:building.id+':'+id,door,d});
    }
    thresholds=nearby.sort((a,b)=>a.d-b.d).slice(0,8);
   }
  }
  const health=cityHealth.sample({now:t,minute:life.minute,active,thresholds,actors:renderNpcs,
   residents:npcs,pantry:active?foodChain.menu(minute):null});
  if(health.map(godWorkshop.record).some(Boolean))saveLife();

  if(active){godTeam.observe(minute);if(godCapabilityWork.reconcile()||echoChanged)saveLife();}
 }
 const simulationMs=performance.now()-frameCPUStart;if(started&&t-lastLifeUI>.7){refreshLifeUI();lastLifeUI=t;}if(started&&t-lastSaved>10){saveLife();lastSaved=t;}let mx=0,mz=0;const originX=player.x,originZ=player.z;const modal=$('dialog[open]');if(started&&!seuilWakeActive&&!airPlayer&&!chatNpc&&!modal&&!cafeThresholdFade.busy){mx=(keys.KeyD?1:0)-(keys.KeyA||keys.KeyQ?1:0)+joy.x;mz=(keys.KeyS?1:0)-(keys.KeyW||keys.KeyZ?1:0)+joy.y;if(keys.ArrowLeft)player.yaw-=dt*1.3;if(keys.ArrowRight)player.yaw+=dt*1.3;if(keys.ArrowUp)mz-=1;if(keys.ArrowDown)mz+=1;if((mx||mz)&&explore.seated&&!explore.standUp({silent:true})){mx=0;mz=0;}const norm=Math.max(1,Math.hypot(mx,mz)),speed=(keys.ShiftLeft?6.2:3.8)*(explore.moveMultiplier||1);const coordination=alcohol.report().moveFactor;mx/=norm;mz/=norm;const dx=(mx*Math.cos(player.yaw)-mz*Math.sin(player.yaw))*dt*speed*coordination,dz=(mx*Math.sin(player.yaw)+mz*Math.cos(player.yaw))*dt*speed*coordination;if(!(mx||mz)||!walkCafeThreshold(player.x+dx,player.z+dz)){if(allowed(player.x+dx,player.z))player.x+=dx;if(allowed(player.x,player.z+dz))player.z+=dz;}}moving=Math.hypot(mx,mz);
 if(soundscape.enabled){
  const step=walkingAudio.sample(Math.hypot(player.x-originX,player.z-originZ),explore.indoors?'indoor':audioStreetSpace()?'garden':'street',
    {allowed:started&&!airPlayer&&!life.paused&&!modal&&!chatNpc&&!explore.seated&&rawElapsed<.4,running:!!keys.ShiftLeft});
  if(step)soundscape.cue(step);
 }
 if(started&&(t-lastNutritionFrame>.35||rawElapsed>1||life.paused)){
  nutrition.observe({minute:life.minute,elapsedSeconds:t-lastNutritionFrame,enabled:!life.paused,discontinuous:rawElapsed>1,foregroundMealStep:rawElapsed>1&&!fastClock&&worldSession.owned&&supplyElapsed>0,
   playerActivity:Math.hypot(player.x-originX,player.z-originZ)>.002?(keys.ShiftLeft?'run':'walk'):explore.seated?'rest':'idle'});lastNutritionFrame=t;
 }phase+=dt*moving*8;let yaw=started?player.yaw:(!gl||reducedMotion?-.11:-.11+Math.sin(t*.06)*.045);const eye=[player.x,airPlayer?airPlayer.y+1.21:(airRoof?.height||0)+(explore.eyeHeight||1.68)+(started&&!explore.seated?Math.sin(phase)*.025:0),player.z];budget=renderBudget({mode:graphics.quality,width:innerWidth,pixelRatio:devicePixelRatio,slow:autoSlow,webgl:!!gl});const rasterBudget=getRasterBudget({mode:graphics.quality,level:adaptiveQuality.level,width:innerWidth,height:innerHeight,pixelRatio:devicePixelRatio,webgl:!!gl});budget.tier=rasterBudget.tier;budget.animationHz=rasterBudget.animationHz;budget.npcDistance=Math.min(budget.npcDistance,rasterBudget.npcDistance);const ratio=Math.min(budget.pixelRatio,rasterBudget.ratio);let w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;if(gl)gl.viewport(0,0,w,h)}const daylight=cityDaylightAt(life.minute),roomLight=roomLightProfile(explore.current?.venueId||explore.current?.type);
 applyGodLightRequest();
 const lightCtx=godLightContext(),godLight=godLighting.setting(lightCtx);
 softwareGalleryPower=supportsGodLighting(lightCtx)?galleryLightPowers(godLighting,lightCtx):null;
 const mist=explore.indoors?0:auroraMorningMist(life.minute);
 softwareMorningMist=Math.round(mist*12)/12;softwareDaylight=Math.round(daylight*12)/12;softwareRoomLight=roomLight;softwareGodLight=godLight.factor;
 const zoom=lens.step(dt,{enabled:canInspectWithLens(),scope:explore.room?.id||airRoof?.id||'street'});
 lensUI();
 const bedView=seuilWakeActive&&explore.room?.openingBed?.eye;
 if(bedView){eye[0]=bedView.x;eye[1]=bedView.y;eye[2]=bedView.z;yaw=bedView.yaw;}
 const vp=matrix(eye,yaw,bedView?bedView.pitch:player.pitch,innerWidth/innerHeight,zoom);const meshStart=performance.now();dynamic(sceneTime,socialTime,started&&!airPlayer&&!chatNpc&&!modal,vp,eye,t,Math.hypot(player.x-originX,player.z-originZ)>.003,!document.hidden&&!life.paused?dt:0);
 restoreReleaseChat();
 if(started&&(t-lastDaybookFrame>.35||rawElapsed>1||life.paused)){daybook.observe({minute:life.minute,enabled:!life.paused&&!document.hidden,discontinuous:rawElapsed>1,foregroundMealStep:rawElapsed>1&&!fastClock&&worldSession.owned&&supplyElapsed>0,locate:locateNeighbour,presence:residentPresence});lastDaybookFrame=t;observerMobility.sample(t,life.minute,npcs,residentPresence,{suspended:!worldSession.owned||document.hidden||life.paused||rawElapsed>1});}
 const meshMs=performance.now()-meshStart,drawStart=performance.now();if(gl){gl.clearColor(.055,.11,.17,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(uVP,false,vp);gl.uniform3fv(uEye,eye);gl.uniform1f(uTime,sceneTime);gl.uniform1f(uIndoor,explore.indoors?1:0);gl.uniform1f(uDecorativePower,explore.worldConsequences.decorativePower);gl.uniform1f(uDaylight,daylight);gl.uniform1f(uMorningMist,mist);gl.uniform1f(uRoomLight,roomLight);gl.uniform1f(uGodLight,godLight.factor);gl.uniform2f(uGalleryPower,...(softwareGalleryPower||GALLERY_LIGHT_OFF));gl.uniform1f(uExteriorFinishes,!explore.indoors||explore.current?.type==='bridge'?1:0);const cafeFrame={vp,eye,minute:life.minute,reducedMotion,daylight,roomLight,godLight:godLight.factor};const detailedCafe=explore.room?.authoredScene==='cafe-aurores'&&cafeAurores.drawOpaque(cafeFrame);if(!explore.indoors&&cafeStreetEntrance&&Math.hypot(eye[0]-cafeStreetEntrance.door.x,eye[2]-cafeStreetEntrance.door.z)<24){
  const p=cafeStreetEntrance.toRoom(eye[0],eye[2]);cafeAurores.drawStreetInterior({...cafeFrame,vp:multiply(vp,cafeStreetEntrance.matrix),eye:[p.x,eye[1],p.z],roomLight:roomLightProfile('cafe')});
 }bind(detailedCafe?cafeOverlayBuffer:buf);gl.drawArrays(gl.TRIANGLES,0,(detailedCafe?cafeOverlayGeometry:activeGeometry).length/10);bind(dyn);gl.drawArrays(gl.TRIANGLES,0,D.length/10);
 if(parkGlass.length){
  parkGlassUpload.upload(parkGlass);bind(parkGlassBuf);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  gl.drawArrays(gl.TRIANGLES,0,parkGlass.length/10);
  gl.depthMask(true);gl.disable(gl.BLEND);bind(dyn);
 }
 if(detailedCafe){cafeAurores.drawGlass(cafeFrame);bind(dyn);}}else renderSoftware(vp,eye,{zoom});captureDiegoPhoto(t,vp,eye);sampleGodLighting(t,godLight,{modal,vp,eye,daylight,zoom});sampleGalleryLamps(t,godLight,{modal,vp,eye,daylight,zoom});sampleWorkshopLampPixels(t,vp,eye,modal,zoom);const drawMs=performance.now()-drawStart;updateEscort(rawElapsed>SESSION_GAP_LIMIT_SECONDS?0:dt,modal);drawAtmosphere(sceneTime,vp);drawCinemaSurface(vp,eye,ts,!!modal||!!chatNpc);drawNativeScreenCheck(vp,eye,ts,modal);drawExternalCinema(vp,eye);drawStreetSigns(vp,eye,t,started&&!chatNpc&&!modal);const canShowSpeech=started&&!chatNpc&&!modal&&!airPlayer;if(!paintNearbyReply(vp,eye,canShowSpeech,Math.hypot(player.x-originX,player.z-originZ)>.003))drawAmbientDialogue(vp,eye,canShowSpeech);else drawAmbientDialogue(vp,eye,false);updateResidentLabels(vp);$('#interact').hidden=!nearest||!started||!!airPlayer||!!chatNpc||!!modal;if(nearest)$('#nearestName').textContent=nearest.name;if(target&&!explore.indoors){const n=life.get(target),view=explore.residentLocator(target);
  if(view.kind==='street'){
   const d=Math.round(Math.hypot(view.position.x-player.x,view.position.z-player.z));
   $('#coords').textContent=n.name.toUpperCase()+' · '+d+' M';
   if(nearest?.id===n.id){toast(n.name+' est juste à côté. Appuie sur E pour lui parler.');target=null;}
  }else if(view.kind==='room'){toast(n.name+' vient de rejoindre « '+view.label+' ». Ouvre sa fiche pour retrouver son chemin.');target=null;}
  else if(view.kind==='private'){toast(n.name+' a rejoint un lieu privé.');target=null;}
  else $('#coords').textContent=n.name.toUpperCase()+' · EN DÉPLACEMENT';
 }else $('#coords').textContent=airRoof?.label|| (discoveredClues.size===0?'UNE AVENUE INCONNUE':player.z<-40?'PASSAGE DES ÉTOILES':player.z<-10?'JARDINS SUSPENDUS':'AVENUE DES LUMIÈRES');explore.tick(t,started&&!airPlayer&&!airRoof&&!chatNpc&&!modal);drawSceneFocus(vp,started&&!chatNpc&&!modal);if($('#map').open&&t-lastMapDraw>.25){drawMap();lastMapDraw=t;}updateRoofGarden(started&&worldSession.owned&&!life.paused&&playedFrame>0);advanceCafeCoffee(life.paused?0:elapsed);advanceEchoCafe(playedFrame);advanceCafeDishes(playedFrame);residentWater.advance(life.minute,elapsed,{active:started&&worldSession.owned&&!life.paused&&!document.hidden,
 assigned:(id,key)=>life.get(id)?.plan?.key===key&&life.get(id)?.plan?.waterDuty===true,
 at:(id,key,place)=>life.get(id)?.plan?.key===key&&!!explore.foodStationVisit(id,place,'water')});const cpuMs=performance.now()-frameCPUStart;renderDiagnostics.record({active:started&&!chatNpc&&!modal,elapsed:rawElapsed,cpuMs,simulationMs,meshMs,drawMs,uiMs:Math.max(0,cpuMs-simulationMs-meshMs-drawMs),moving:!!moving||!!keys.ArrowLeft||!!keys.ArrowRight||!!drag,indoors:explore.indoors,width:w,height:h,staticTriangles:explore.room?.authoredScene==='cafe-aurores'&&cafeAurores.ready?cafeAurores.triangles+cafeOverlayGeometry.length/30:activeGeometry.length/30,dynamicTriangles:D.length/30,residents:renderNpcs.length,webgl:!!gl});}
function toast(msg){$('#toast').textContent=msg;$('#toast').style.opacity=1;clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').style.opacity=0,4200)}
// Replay writes to sessionStorage, never to the original playthrough.
function resetIsolatedPrologue(){
 if(!prologueReplay||!qaMode)return false;
 try{
  saveStorage.removeItem(SAVE_KEY);
  if(saveStorage.getItem(SAVE_KEY)!==null)return false;
  dialogueRequests.cancelAll();stopNeighbourAI();worldSession.release();location.reload();
  return true;
 }catch{return false;}
}
const restartDialog=$('#restartDialog');
const resetBackupKey=SAVE_KEY+'-before-cindy-reset';
const restartScope=document.createElement('select'),restartScopeLabel=textEl('label','Qu’est-ce qui recommence ?','request-field');
restartScope.setAttribute('aria-label','Choisir ce qui recommence');
for(const [value,label] of [['','Choisir…'],['cindy','Mon parcours seulement'],['residents','Mon parcours et les vies des habitants']]){
 const option=textEl('option',label);option.value=value;restartScope.append(option);
}
restartScopeLabel.append(restartScope);
restartDialog.querySelector('h2').textContent='Recommencer au prologue d’origine';
restartDialog.querySelector('p:not([id])').textContent='Dans les deux modes, tu reprends dans le prologue d’origine : la feuille tombe au sol, tu récupères la mallette et tu ouvres la porte. Le jeu repart à 10 h. Si 10 h est passée, le jeu reprend le lendemain. Les heures sautées ne sont pas simulées. Ton parcours repart sans tes crédits, objets portés, missions, échanges ou accès personnels. Les travaux d’Aurora, les comptes des habitants, les engagements déjà payés, les logements acquis et God restent. Ta clé de connexion est conservée. Son journal et les fichiers déjà archivés restent consultables.';
$('#restartStatus').before(restartScopeLabel);
$('#restartGame').setAttribute('aria-label','Recommencer sans effacer la ville');
$('#confirmRestart').textContent='Confirmer et recommencer';
const restartCopy=textEl('button','Télécharger la copie avant remise à zéro','hint-button');restartCopy.type='button';
restartCopy.onclick=()=>{
 try{const raw=saveStorage.getItem(resetBackupKey);
  $('#restartStatus').textContent=raw&&downloadLocalCheckpoint(raw)?'Copie téléchargée. Tu peux la rétablir via Aide → Importer.':'Aucune copie disponible.';
 }catch{$('#restartStatus').textContent='Copie de secours locale indisponible.';}
};
restartDialog.append(restartCopy);
if(prologueReplay){
 restartDialog.querySelector('h2').textContent='Recommencer le prologue d’essai';
 restartDialog.querySelector('p:not([id])').textContent='Tu retournes au début de la scène. Ta partie principale et les habitants de cette partie ne changent pas.';
 restartScopeLabel.hidden=true;restartCopy.hidden=true;
 $('#restartGame').setAttribute('aria-label','Recommencer le prologue d’essai');
}
let restartPending=false;
$('#restartGame').onclick=()=>{
 restartScope.value='';$('#confirmRestart').disabled=!prologueReplay;$('#restartStatus').textContent='';
 if(prologueReplay){restartDialog.showModal();return;}
 try{restartCopy.hidden=!saveStorage.getItem(resetBackupKey);}catch{restartCopy.hidden=true;}
 restartDialog.showModal();
};
restartScope.onchange=()=>{
 $('#confirmRestart').disabled=restartPending||!restartScope.value;
 $('#restartStatus').textContent=restartScope.value==='residents'?'Les habitants recommencent leurs routines, compétences, souvenirs et liens. Leurs comptes, propriétés et les travaux de God ne sont pas effacés.':
    restartScope.value==='cindy'?'Les habitants poursuivent leur vie. La valise du prologue te redonne ton budget de départ. Les autres récompenses déjà encaissées ne sont pas remises en circulation.':'';
};
$('#cancelRestart').onclick=()=>restartDialog.close();
$('#confirmRestart').onclick=async()=>{
 if(prologueReplay){
  $('#confirmRestart').disabled=true;
  if(!resetIsolatedPrologue()){
   $('#restartStatus').textContent='Le navigateur n’a pas réinitialisé cet essai. Ta partie principale reste intacte.';
   $('#confirmRestart').disabled=false;
  }
  return;
 }
 const scope=restartScope.value;if(restartPending||!['cindy','residents'].includes(scope))return;
 restartPending=true;$('#confirmRestart').disabled=true;let current=null,replaceAttempted=false;
 try{
  if(!(await acquireWorld()))throw new Error('La partie est protégée dans un autre onglet ou doit être rechargée.');
  const {projectCindyResetSave}=await import('/save-transfer.js');
  if(!restartDialog.open||restartScope.value!==scope)return;
  saveSwapInProgress=true;
  // At the welcome screen the world has not yet restored its location.
  // Preserve the exact verified save rather than the default camera there.
  const source=!started&&stored?stored:currentSave();
  current=!started&&stored&&loadedSaveRaw?loadedSaveRaw:JSON.stringify(source);
  const next=JSON.stringify(projectCindyResetSave(source,{scope,restartClock:true,physicalEffects:explore.worldConsequences}));
  saveStorage.setItem(resetBackupKey,current);
  if(saveStorage.getItem(resetBackupKey)!==current)throw new Error('La copie de secours n’a pas pu être vérifiée.');
  replaceAttempted=true;saveStorage.setItem(SAVE_KEY,next);
  if(saveStorage.getItem(SAVE_KEY)!==next)throw new Error('La nouvelle sauvegarde n’a pas pu être vérifiée.');
  dialogueRequests.cancelAll();stopNeighbourAI();worldSession.release();location.reload();
 }catch(e){
  if(replaceAttempted&&current)try{saveStorage.setItem(SAVE_KEY,current);}catch{}
  saveSwapInProgress=false;$('#restartStatus').textContent=(e?.message||'Le navigateur a refusé le remplacement.')+' La session actuelle reste ouverte.';
 }finally{
  restartPending=false;$('#confirmRestart').disabled=!restartScope.value;
 }
};
const arrivalHud=$('#arrivalOpening'),arrivalOpening=createArrivalOpening();
const showArrival=needsArrivalOpening(stored)&&!localSaveInvalid;
// Only the explicitly named isolated lab preview uses the separate Seuil venue.
const openInSeuil=showArrival&&qaMode&&!prologueReplay&&query.get('laboTrial')==='1';
const seuilWake=$('#seuilWake');
function leaveSeuilBed(){
 if(!seuilWakeActive)return;
 seuilWakeActive=false;seuilWake.hidden=true;saveLife();canvas.focus();
 toast('Deux indices sont sur le chevet. Regarde le relevé ou l’enregistreur et appuie sur F.');
}
$('#seuilStand').onclick=leaveSeuilBed;
for(const [button,clue] of [['seuilTrace','seuil_opening_trace'],['seuilRecorder','seuil_opening_recorder']]){
 $('#'+button).onclick=()=>{if(seuilWakeActive)explore.readOpeningClue(clue);};
}
const arrivalPlayer={...ARRIVAL_SPAWN};let arrivalLookForConsole=false;
let openingBusy=false,arrivalActive=false,arrivalRetryRelease=false,arrivalLast=0,arrivalGeometry=[],arrivalBuffer=null,arrivalMeshKey='',arrivalHintUntil=0;
const arrivalTarget=$('#arrivalTarget');
const arrivalDynamic=[];let arrivalFXBuffer=null,arrivalFXKey='',arrivalElapsed=0,arrivalPowerAt=Infinity,arrivalReadyAt=Infinity,arrivalBeatCursor=-1,arrivalFootstep=0;
function arrivalHint(text,duration=4800){
 $('#arrivalStatus').dataset.arrivalBeat='false';$('#arrivalStatus').textContent=text;arrivalHintUntil=performance.now()+duration;
}
function openArrivalRoom(){
 if(arrivalActive)return;
 arrivalActive=true;arrivalRetryRelease=false;last=0;arrivalLast=0;keys={};joy={x:0,y:0};drag=null;
 $('#welcome').hidden=true;$('.bottom-signature').hidden=true;
 if(fx)fx.clearRect(0,0,atmosphere.width,atmosphere.height);
 arrivalElapsed=0;arrivalBeatCursor=-1;arrivalFootstep=0;arrivalHud.hidden=false;
 arrivalHud.append($('#joystick'));canvas.focus();
 if(graphics.sound&&graphics.volume>0&&typeof startArrivalSound==='function')void startArrivalSound();
}
function closeArrivalRoom(){
 arrivalActive=false;arrivalHud.hidden=true;$('#hud').append($('#joystick'));
 $('#stick').style.transform='';keys={};joy={x:0,y:0};drag=null;
 if(gl){if(arrivalBuffer)gl.deleteBuffer(arrivalBuffer);if(arrivalFXBuffer)gl.deleteBuffer(arrivalFXBuffer);}
 arrivalBuffer=arrivalFXBuffer=null;arrivalGeometry=[];arrivalDynamic.length=0;
}
async function enterWorld(fromArrival=false,fromSeuil=false){
 const artPreview=!fromArrival?avenuePrismPreviewPose({qa:qaMode,request:query.get('artTrial')}):null;
 if(started||openingBusy||fromArrival&&!arrivalOpening.view().ready)return false;
 openingBusy=true;
 try{
  if(!(await acquireWorld())||started){
   if(fromArrival){
    // Keep the bag and lever state while the legitimate session lock is
    // unavailable. Show its actual diagnosis rather than blaming a second tab.
    arrivalPlayer.z=-3.85;arrivalRetryRelease=true;
    const message=$('#worldSessionStatus').textContent;
    const retry=/autre onglet/.test(message||'')?' Relâche la commande de déplacement, puis avance de nouveau.':'';
    arrivalHint(message?message+retry:'La partie ne peut pas être ouverte ici. Recharge la page avant de réessayer.',Infinity);
   }
   return false;
  }
  if(fromArrival){if(!arrivalOpening.act('exit'))return false;closeArrivalRoom();}
  restoringOpeningScene=true;
  if(fromSeuil){
   if(!openInSeuil||!explore.enterAtSeuilForOpening()){
    const status=$('#worldSessionStatus');status.textContent='Le Laboratoire du Seuil est indisponible. La partie n’a pas été lancée.';status.hidden=false;return false;
   }
  }
  $('#worldSessionStatus').hidden=true;
  last=0;cityObserver.startSession();started=true;
  void cafeAurores.load();
  if(groundCourts.has(stored?.airGroundResidence)&&inResidenceForecourt(groundCourts.get(stored.airGroundResidence),stored.exploration?.location?.x,stored.exploration?.location?.z))airGroundResidence=stored.airGroundResidence;
  const restored=fromSeuil||(!artPreview&&explore.restoreLocation());if(!artPreview&&!fromSeuil)restoreAirRoof();
  seuilWakeActive=restored&&(fromSeuil||stored?.exploration?.seuilWakePending===true)&&
   isSeuilWakePosition(explore.snapshot().location,explore.room?.openingBed?.stand);
  seuilWake.hidden=!seuilWakeActive;
  restoringOpeningScene=false;
  const priorStop=stored?.airRoof,priorBlock=stored?.airGroundResidence;
  if(!restored&&!airRoof&&priorStop?.startsWith('balcony:')){
   const id=priorStop.split(':')[2],b=airBuilding(explore.catalog.homeBuilding[id]||explore.catalog.buildings.find(row=>row.playerHomes?.[id])?.id);
   if(b?.door)Object.assign(player,{x:b.door.x-Math.sin(b.door.yaw)*1.05,z:b.door.z+Math.cos(b.door.yaw)*1.05,yaw:b.door.yaw,pitch:0});
  }else if(!restored&&!airRoof&&priorBlock&&explore.catalog.frontHousingBlock[priorBlock]){
   const b=airBuilding(explore.catalog.frontHousingBlock[priorBlock]);
   if(b?.door)Object.assign(player,{x:b.door.x-Math.sin(b.door.yaw)*1.05,z:b.door.z+Math.cos(b.door.yaw)*1.05,yaw:b.door.yaw,pitch:0});
  }
  if(artPreview){airRoof=null;airGroundResidence=null;Object.assign(player,artPreview);}
  if(cafeTrial&&!restored)explore.jumpToPlace('cafe');
  const hasBag=(fromArrival||fromSeuil)&&explore.equipArrivalBag();
  syncCitySound();if(graphics.sound&&graphics.volume>0)void startCitySound();
  $('#welcome').hidden=true;$('#hud').hidden=false;$('.bottom-signature').hidden=true;
  toast(artPreview?'Aperçu isolé : regarde le mur devant toi pour vérifier le résultat.':fromSeuil?('Laboratoire du Seuil. '+(hasBag?'Ton sac à dos est équipé. ':'')+'Tu peux examiner la pièce ou sortir.'):fromArrival?explore.arrivalCityHint({hasBag}):explore.locationResumeNotice||'Votre prénom : Cindy. Pour le reste, il faudra écouter et explorer.');
  for(const id of explore.campaignView.loreClues||[])discoverClue(id);
  refreshLifeUI();saveLife();canvas.focus();
  if(!qaMode&&storageAvailable&&!pendingReleaseChat)releaseCheckpoint.mark(gameRelease,true);
  return true;
 }finally{restoringOpeningScene=false;openingBusy=false;}
}

function arrivalView(){
 const eye=[arrivalPlayer.x,1.67,arrivalPlayer.z];
 return {eye,vp:matrix(eye,arrivalPlayer.yaw,arrivalPlayer.pitch,innerWidth/Math.max(1,innerHeight))};
}
function arrivalPick(vp,pointer){
 return arrivalFocus(arrivalPlayer,arrivalOpening.view(),(x,y,z)=>project(vp,x,y,z),{pointer,traceLanded:arrivalElapsed>=ARRIVAL_TRACE_LANDED||!graphics.effects||reducedMotion});
}
function interactArrival(hit=arrivalPick(arrivalView().vp)){
 if(!hit||openingBusy||$('dialog[open]'))return;
 const state=arrivalOpening.view();
 if(hit.action==='trace'){
  const kept=explore.carryArrivalTrace?.();
  arrivalHint(ARRIVAL_TRACE+(kept?' Relevé ajouté à ton inventaire.':''),9500);
 }else if(hit.action==='recorder'){
  arrivalHint(ARRIVAL_RECORDER,7700);
 }else if(hit.action==='door'){
  arrivalLookForConsole=!state.powered;
  arrivalHint(state.ready?'Passe le seuil pour sortir.':state.powered?'La porte est déverrouillée. Ta valise est encore sur le banc.':'Verrouillée. Cherche le panneau de déverrouillage à droite de la porte, près du levier rouge.');
 }else if(arrivalOpening.act(hit.action)){
  if(hit.action==='power')arrivalPowerAt=arrivalElapsed;
  if(!state.ready&&arrivalOpening.view().ready)arrivalReadyAt=arrivalElapsed;
  if(hit.action==='bag'){
   $('#arrivalRead').hidden=false;
   const credits=explore.claimArrivalCredits(),wallet=$('#arrivalWallet');
   wallet.textContent='Portefeuille : '+credits+' crédits';wallet.hidden=false;
   arrivalHint('Tu prends la valise : '+STARTER_CREDITS+' crédits dans ton portefeuille. Un papier dépasse de la doublure.'+(state.powered?' La porte de service près du levier est déjà déverrouillée.':''));
  }else if(hit.action==='inspect') arrivalHint(ARRIVAL_MARK+' Un levier rouge dépasse sur le panneau.',6200);
  else if(hit.action==='power')arrivalHint(state.bag?'Le verrou cède. Avance pour franchir le seuil.':'Le verrou cède. Prends la valise avant de franchir le seuil.');
 }else if(state.powered&&hit.action==='power') arrivalHint('Le verrou est déjà libéré.');
}
arrivalTarget.onclick=()=>interactArrival();
$('#arrivalRead').onclick=()=>{
 if(!arrivalActive||!arrivalOpening.view().bag)return;
 const paper=$('#arrivalPaper');paper.hidden=!paper.hidden;paper.textContent=ARRIVAL_NOTE;
 $('#arrivalRead').setAttribute('aria-expanded',String(!paper.hidden));
};
function moveArrivalPlayer(dt,canCross){
 const mx=(keys.KeyD?1:0)-(keys.KeyA||keys.KeyQ?1:0)+joy.x;
 const mz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.KeyZ||keys.ArrowUp?1:0)+joy.y;
 // A held key or joystick cannot renew a refused world-lock request.
 if(arrivalRetryRelease&&Math.hypot(mx,mz)<.06)arrivalRetryRelease=false;
 const crossed=moveInArrival(arrivalPlayer,{dt,mx,mz,turn:(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0)},
  {...arrivalOpening.view(),ready:canCross&&!arrivalRetryRelease});
 if(crossed)void enterWorld(true);
}
function renderArrivalRoom(ts){
 const dt=arrivalLast?Math.min(.04,Math.max(0,(ts-arrivalLast)/1000)):0;arrivalLast=ts;
 if(document.hidden){arrivalLast=0;return;}
 const state=arrivalOpening.view(),modal=$('dialog[open]');
 if(!modal){
  arrivalElapsed+=dt;
  for(const beat of arrivalBeatsBetween(arrivalBeatCursor,arrivalElapsed)){
   if(!arrivalHintUntil||$('#arrivalStatus').dataset.arrivalBeat==='true'){
    arrivalHint(beat.caption,4200);$('#arrivalStatus').dataset.arrivalBeat='true';
   }
   if(beat.cue&&graphics.sound&&graphics.volume>0)soundscape.cue(beat.cue);
  }
  arrivalBeatCursor=arrivalElapsed;
 }
 const t=Math.floor(arrivalElapsed*24)/24,past=at=>Number.isFinite(at)?Math.max(0,t-at):Infinity;
 const sequence=arrivalFxFrame({elapsed:t,powerAge:past(arrivalPowerAt),readyAge:past(arrivalReadyAt),ready:state.ready,powered:state.powered,effects:graphics.effects,reduced:reducedMotion});
 if(!modal&&!openingBusy){
  const oldX=arrivalPlayer.x,oldZ=arrivalPlayer.z;
  moveArrivalPlayer(dt,sequence.canCross);
  arrivalFootstep+=Math.hypot(arrivalPlayer.x-oldX,arrivalPlayer.z-oldZ);
  if(arrivalFootstep>=.83){arrivalFootstep=0;if(graphics.sound&&graphics.volume>0)soundscape.cue('step-interior');}
 }
 if(arrivalHintUntil&&ts>=arrivalHintUntil)arrivalHintUntil=0;
 if(!arrivalHintUntil&&arrivalElapsed>=3.15){
  const status=$('#arrivalStatus'),next=arrivalNextStep(state);
  if(status.textContent!==next)status.textContent=next;
 }
 const ratio=gl?Math.min(devicePixelRatio||1,1.5):Math.min(.72,440/innerHeight);
 const width=Math.max(1,Math.round(innerWidth*ratio)),height=Math.max(1,Math.round(innerHeight*ratio));
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
 const meshKey=String(state.bag)+String(state.powered);
 if(arrivalMeshKey!==meshKey){
  arrivalMeshKey=meshKey;arrivalGeometry=[];
  const previous=vertices;vertices=arrivalGeometry;
  try{drawArrivalRoom(box,state,{animated:true,triangle:tri});}finally{vertices=previous;}
  if(gl){arrivalBuffer??=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,arrivalBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arrivalGeometry),gl.STATIC_DRAW);}
 }
 const fxKey=[sequence.door,sequence.entry,sequence.surge,sequence.animate,sequence.entry>.01||t<2.6?t:0].join('|');
 if(arrivalFXKey!==fxKey){
  arrivalFXKey=fxKey;arrivalDynamic.length=0;
  const previous=vertices;vertices=arrivalDynamic;
  try{drawArrivalFx(box,sequence,tri);}finally{vertices=previous;}
  if(gl){arrivalFXBuffer??=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,arrivalFXBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arrivalDynamic),gl.DYNAMIC_DRAW);}
 }
 const {eye,vp}=arrivalView();
 if(gl){
  gl.viewport(0,0,width,height);gl.clearColor(.04,.08,.09,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix4fv(uVP,false,vp);gl.uniform3fv(uEye,eye);gl.uniform1f(uTime,ts/1000);gl.uniform1f(uIndoor,1);
  gl.uniform1f(uDecorativePower,1);gl.uniform1f(uDaylight,.5);gl.uniform1f(uMorningMist,0);gl.uniform1f(uRoomLight,state.powered ? .97 : .85);gl.uniform1f(uGodLight,sequence.light);gl.uniform2f(uGalleryPower,0,0);
  bind(arrivalBuffer);gl.drawArrays(gl.TRIANGLES,0,arrivalGeometry.length/10);
  bind(arrivalFXBuffer);gl.drawArrays(gl.TRIANGLES,0,arrivalDynamic.length/10);
 }else if(soft){
  softwareDaylight=.5;softwareMorningMist=0;softwareRoomLight=state.powered ? .97 : .85;softwareGodLight=sequence.light;softwareGalleryPower=null;
  renderSoftware(vp,eye,{geometry:arrivalGeometry,dynamic:arrivalDynamic,indoor:true,pitch:arrivalPlayer.pitch,decorativePower:1});
 }
 const hit=!modal&&!openingBusy&&arrivalPick(vp);
 const sign=$('#arrivalConsoleGuide'),guide=arrivalLookForConsole&&!modal&&!openingBusy&&hit?.id!=='console'&&arrivalConsoleGuide(state,(x,y,z)=>project(vp,x,y,z));
 sign.hidden=!guide;
 if(guide){
  sign.style.left=guide.left.toFixed(1)+'%';
  sign.style.top=guide.top.toFixed(1)+'%';
 }
 arrivalTarget.hidden=!hit;
 if(hit){
  arrivalTarget.style.left=Math.max(16,Math.min(84,(hit.x*.5+.5)*100))+'%';
  arrivalTarget.style.top=Math.max(18,Math.min(76,(.5-hit.y*.5)*100))+'%';
  const label=hit.text+' · F';if(arrivalTarget.textContent!==label)arrivalTarget.textContent=label;
 }
}
$('#start').onclick=()=>{
 if(started)return;
 if(cafeTrial||avenuePrismPreviewPose({qa:qaMode,request:query.get('artTrial')})||!showArrival){void enterWorld();return;}
 if(openInSeuil){void enterWorld(false,true);return;}
 openArrivalRoom();
};
addEventListener('keydown',e=>{if(seuilWakeActive&&!e.repeat&&['KeyF','KeyW','KeyZ','ArrowUp','Space'].includes(e.code)&&!e.target.closest?.('input,textarea,select,[contenteditable]')){
 e.preventDefault();leaveSeuilBed();return;
 }if(cafeThresholdFade.busy){e.preventDefault();return;}if(arrivalActive){
 if($('dialog[open]')||e.target.matches?.('input,textarea,select'))return;
 if(['KeyW','KeyA','KeyS','KeyD','KeyZ','KeyQ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();keys[e.code]=true;}
 if(e.code==='KeyF'&&!e.repeat){e.preventDefault();interactArrival();}
 if(e.code==='KeyR'&&!e.repeat)$('#arrivalRead').click();
 return;
 }if($('#residentCreation')?.open||e.target.matches('input,textarea,select,[contenteditable]'))return;
 if(e.target===lensButton&&e.code==='Space')return;
 if(e.code==='KeyV'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&canInspectWithLens()){e.preventDefault();lens.cycle();lensUI();return;}
 if(inventoryShortcut(e,{started,blocked:!!chatNpc||!!$('dialog[open]')})){e.preventDefault();explore.openInventory();return;}keys[e.code]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(e.code==='KeyE'&&!e.repeat&&!airPlayer&&!chatNpc&&started&&!$('dialog[open]')&&!respondNearbyReply()&&!respondPlayerGreeting()&&nearest)openChat(nearest);if(e.code==='KeyF'&&!e.repeat&&started&&!airPlayer&&!chatNpc&&!$('dialog[open]')&&!boardAirPlayer()){if(airRoof?.residentId)useHomeBalconyDoor();else if(!airRoof)explore.interact();}if(e.code==='KeyG'&&!e.repeat&&started&&!airPlayer&&!airRoof&&!chatNpc&&!$('dialog[open]'))explore.dropHeld();if(e.code==='KeyJ'&&started&&!chatNpc)explore.openMissions();if(e.code==='KeyM'&&started&&!chatNpc){if($('#map').open)$('#map').close();else openMap()}if(e.code==='Escape'&&!objectExchange.open)closeChat()});addEventListener('keyup',e=>keys[e.code]=false);addEventListener('blur',()=>{keys={};joy={x:0,y:0};drag=null;lens.reset();});
canvas.addEventListener('wheel',e=>{
 if(!canInspectWithLens()||e.ctrlKey||e.metaKey)return;
 const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?120:1);
 if(lens.turn(delta)){e.preventDefault();lensUI();}
},{passive:false});
canvas.addEventListener('pointerdown',e=>{if((!started&&!arrivalActive)||chatNpc||$('dialog[open]'))return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0};canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const camera=arrivalActive?arrivalPlayer:player,dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.travel+=Math.hypot(dx,dy);const precision=arrivalActive?1:1/lens.value;camera.yaw+=dx*.004*precision;camera.pitch=Math.max(-.7,Math.min(.7,camera.pitch-dy*.003*precision));drag.x=e.clientX;drag.y=e.clientY});const endDrag=()=>drag=null;canvas.addEventListener('pointerup',e=>{
 if(arrivalActive&&drag?.id===e.pointerId&&drag.travel<9){
  const p=arrivalPick(arrivalView().vp,{x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2,strict:true});if(p)interactArrival(p);
 }
 endDrag();
});canvas.addEventListener('pointercancel',endDrag);
const joystick=$('#joystick');let jid=null;function joyMove(e){const b=joystick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,d=Math.max(1,Math.hypot(x,y)/38);joy={x:x/d/38,y:y/d/38};$('#stick').style.transform=`translate(${x/d}px,${y/d}px)`}joystick.onpointerdown=e=>{jid=e.pointerId;joystick.setPointerCapture(jid);joyMove(e)};joystick.onpointermove=e=>{if(e.pointerId===jid)joyMove(e)};joystick.onpointerup=joystick.onpointercancel=()=>{jid=null;joy={x:0,y:0};$('#stick').style.transform=''};
for(const d of document.querySelectorAll('dialog')){if(!d.querySelector('.close'))continue;d.querySelector('.close').onclick=()=>d.close();d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}})}$('#settings').onclick=()=>$('#help').showModal();$('.close-help').onclick=()=>$('#help').close();$('#journalButton').onclick=openJournal;$('#mapButton').onclick=$('#people').onclick=openMap;function openMap(){keys={};joy={x:0,y:0};$('#map').showModal();refreshLifeUI();drawMap()}
let lastMapDraw=0;
const residentButtons=new Map();
for(const n of npcs){const b=document.createElement('button');b.className='resident';b.dataset.search=n.name.toLowerCase();b.setAttribute('aria-pressed','false');b.innerHTML=`<b>${n.name[0]}</b><span><strong>${n.name}</strong><small class="resident-status"></small></span>`;b.onclick=()=>{selectedResident=n.id;refreshLifeUI();$('#residentDetail').scrollIntoView({block:'nearest',behavior:'smooth'});};$('#residents').append(b);residentButtons.set(n.id,b);}
// The map is a destination picker as well as a live resident overview.
const mapCanvas=$('#mapCanvas'),mapDialog=$('#map'),mapLookup=document.createElement('section');
mapLookup.className='map-lookup';mapLookup.innerHTML='<label for="mapPlaceSearch">Destination</label><input type="search" id="mapPlaceSearch" placeholder="Nom, adresse ou lieu…" autocomplete="off" aria-describedby="mapPickHint"><small id="mapPickHint">Sélectionne un résultat pour t’y rendre.</small><div id="mapPlaceMatches" aria-live="polite"></div>';
mapCanvas.before(mapLookup);
const mapBubble=document.createElement('button');mapBubble.className='map-place-bubble';mapBubble.hidden=true;
const mapFrame=document.createElement('div');mapFrame.className='map-frame';mapCanvas.before(mapFrame);mapFrame.append(mapCanvas,mapBubble);
mapFrame.after(mapDialog.querySelector('.map-legend'));
const mapSearch=$('#mapPlaceSearch'),mapMatches=$('#mapPlaceMatches'),mapXY=p=>({x:250+p.x*2.5,y:12+(p.z+105)*2.2});
let mapDestination=null,mapPoints=[];
function previewMapPlace(row){
 mapDestination=row;
 const p=mapXY(row);mapBubble.style.left=Math.max(16,Math.min(84,p.x/5))+'%';mapBubble.style.top=Math.max(18,Math.min(91,p.y/3.3))+'%';
 const title=document.createElement('strong'),desc=document.createElement('small'),action=document.createElement('span');
 title.textContent=row.label;desc.textContent=row.detail;action.textContent=row.residentDoor?'Aller au palier · Cogner ↗':row.issue?'Me téléporter devant la porte ↗':'Me téléporter ici ↗';
 mapBubble.replaceChildren(title,desc,action);mapBubble.hidden=false;drawMap();
 const button=$('#mapSteward');
 const id=['outdoor','venue'].includes(row.kind)?row.id.split(':')[1]:null;
 button.hidden=!publicStewardVenue(id);
 button.onclick=()=>{if(!publicStewardVenue(id))return;mapDialog.close();openStewardCard(id);};

}
function searchMapPlaces(){
 const q=mapSearch.value.trim();mapPoints=mapPlacesWithRoofs(q);mapMatches.replaceChildren();
 if(!q){mapDestination=null;mapBubble.hidden=true;$('#mapSteward').hidden=true;drawMap();return;}
 if(!mapPoints.length){mapDestination=null;mapBubble.hidden=true;mapMatches.textContent='Aucun lieu trouvé.';drawMap();return;}
 for(const row of mapPoints.slice(0,8)){
  const button=document.createElement('button');button.type='button';button.textContent=row.label;button.title=row.detail;button.onclick=()=>travelFromMap(row);mapMatches.append(button);
 }
 previewMapPlace(mapPoints[0]);
}
mapSearch.addEventListener('input',searchMapPlaces);
function travelFromMap(row){
 if(!row)return false;
 if(airPlayer){toast('Attends la dépose avant de te téléporter.');return false;}
 const roof=airTerraces.find(r=>r.id===row.id);
 if(roof){
  if(explore.indoors)explore.exit();
  closeChat();airGroundResidence=null;airRoof=roof;Object.assign(player,{x:roof.x,z:roof.z,yaw:roof.yaw,pitch:0});mapDialog.close();saveLife();return true;
 }
 const result=explore.jumpToPlace(row.id);
 if(result===false)return false;
 target=null;keys={};joy={x:0,y:0};saveLife();return true;
}
function mapPlacesWithRoofs(query=''){
 const normalize=t=>t.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 return [...explore.mapPlaces(query),...airTerraces.filter(r=>normalize(r.label+(r.id===GARDEN_ROOF_ID?' jardin cultures':'')).includes(normalize(query))).map(r=>({...r,label:r.id===GARDEN_ROOF_ID?'Jardin sur le toit · 101, avenue des Aurores':r.label,kind:'outdoor',detail:r.id===GARDEN_ROOF_ID?'Jardin cultivable · ascenseur du 101':'Toit-terrasse · accès public'}))];
}
mapBubble.onclick=()=>travelFromMap(mapDestination);
mapDialog.addEventListener('close',()=>{mapDestination=null;mapBubble.hidden=true;$('#mapSteward').hidden=true;mapSearch.value='';mapPoints=mapPlacesWithRoofs();mapMatches.replaceChildren();});
mapCanvas.addEventListener('click',event=>{
 const r=mapCanvas.getBoundingClientRect(),x=(event.clientX-r.left)/r.width*500,y=(event.clientY-r.top)/r.height*330;
 const closest=mapPoints.map(row=>{const p=mapXY(row);return {row,d:Math.hypot(p.x-x,p.y-y)};}).sort((a,b)=>a.d-b.d)[0];
 if(closest&&closest.d<=10)travelFromMap(closest.row);
});
function drawMap(){updateNearbyPlaces();const c=$('#mapCanvas'),ctx=c.getContext('2d'),px=x=>250+x*2.5,pz=z=>12+(z+105)*2.2;
 ctx.fillStyle='#071b26';ctx.fillRect(0,0,500,330);
 ctx.strokeStyle='#2c546063';ctx.lineWidth=.65;ctx.beginPath();
 for(let x=10;x<500;x+=20){ctx.moveTo(x,0);ctx.lineTo(x,330);}
 for(let y=10;y<330;y+=20){ctx.moveTo(0,y);ctx.lineTo(500,y);}
 ctx.stroke();
 ctx.fillStyle='#183946';ctx.strokeStyle='#477985';ctx.lineWidth=.8;
 for(const b of colliders){const x=px(b.x-b.w/2),y=pz(b.z-b.d/2),w=b.w*2.5,h=b.d*2.2;ctx.fillRect(x,y,w,h);ctx.strokeRect(x,y,w,h);}
 for(const b of urbanBays){ctx.fillStyle=b.kind==='transit'?'#355e81':b.kind==='service'?'#6a5840':'#315e56';ctx.fillRect(px(b.x-b.w*.5),pz(b.z-b.d*.5),b.w*2.5,b.d*2.2);}
 ctx.strokeStyle='#4e9a9c';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(230,0);ctx.lineTo(230,330);ctx.moveTo(270,0);ctx.lineTo(270,330);ctx.stroke();
 ctx.strokeStyle='#7cccc4';ctx.lineWidth=.75;ctx.setLineDash([3,6]);ctx.beginPath();ctx.moveTo(250,0);ctx.lineTo(250,330);ctx.stroke();ctx.setLineDash([]);
 ctx.fillStyle='#42747e';for(const place of Object.values(PLACES))ctx.fillRect(px(place.x)-2,pz(place.z)-2,4,4);
 for(const space of streetSpaces.spaces){
  ctx.fillStyle='#245743';ctx.fillRect(px(space.bounds.minX),pz(space.bounds.minZ),(space.bounds.maxX-space.bounds.minX)*2.5,(space.bounds.maxZ-space.bounds.minZ)*2.2);
  ctx.fillStyle='#b3e9cc';ctx.font='10px sans-serif';ctx.textAlign=space.side<0?'right':'left';ctx.fillText(space.title,px(space.entrance.x)+space.side*2,pz(space.z)-8);
 }
 ctx.textAlign='left';if(selectedResident)explore.residentLocator(selectedResident);
 for(const n of npcs){const v=explore.residentLocator(n.id,{sync:false,access:false});if(!v.position||v.kind==='room'&&n.id!==selectedResident)continue;const {x,z}=v.position;
  ctx.fillStyle=n.id===selectedResident?'#ffe3ab':v.walking?'#a5f6da':'#8da8b2';ctx.beginPath();ctx.arc(px(x),pz(z),n.id===selectedResident?5:2.5,0,Math.PI*2);ctx.fill();
  if(n.id===selectedResident){ctx.font='11px sans-serif';ctx.fillText(n.name+(v.kind==='room'?' · '+v.label:''),px(x)+10,pz(z)-8);}
 }
 for(const row of mapPoints){
  const p=mapXY(row),active=mapDestination?.id===row.id,d=active?5:3;
  ctx.fillStyle=active?'#ffe3a6':row.kind==='outdoor'?'#9ee6a0':'#88e5fa';
  if(row.kind==='outdoor'){ctx.beginPath();ctx.arc(p.x,p.y,d,0,Math.PI*2);ctx.fill();}
  else{ctx.fillRect(p.x-d,p.y-d,d*2,d*2);}
  if(active){ctx.beginPath();ctx.arc(p.x,p.y,9.2,0,Math.PI*2);ctx.strokeStyle='#ffe3a6';ctx.lineWidth=1;ctx.stroke();}
 }
 ctx.fillStyle='#fff';ctx.save();ctx.translate(px(player.x),pz(player.z));ctx.rotate(player.yaw);ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,6);ctx.lineTo(0,3);ctx.lineTo(-5,6);ctx.closePath();ctx.fill();ctx.restore();
 ctx.fillStyle='#b7e2e7';ctx.font='12px monospace';ctx.fillText('N',17,21);ctx.strokeStyle='#a9d8d9';ctx.beginPath();ctx.moveTo(21,26);ctx.lineTo(21,42);ctx.stroke();
}
function textEl(tag,text,className){const e=document.createElement(tag);e.textContent=text;if(className)e.className=className;return e;}
function renderResidentDetail(){const host=$('#residentDetail');if(!selectedResident){host.hidden=true;return;}const n=life.get(selectedResident),d=life.describe(n.id),k=knowledge[n.id]||{flags:[],notes:[]};host.hidden=false;const renderKey=JSON.stringify([n.id,k.flags,k.notes,histories[n.id]?.length||0,storageAvailable,getRelationship(relationships,n.id),explore.experienceView(n.id).memories,n.plan.key,n.walking,Math.floor(n.project/4),d.level,d.relationship]);if(host.dataset.renderKey===renderKey)return;host.dataset.renderKey=renderKey;host.replaceChildren(textEl('h3',n.name));if(cityPhone.deviceFor(n.id))host.append(textEl('p','Équipement de base · Téléphone personnel','next'));const friendship=getRelationship(relationships,n.id);host.append(textEl('p',`Amitié · ${friendship.label} · ${friendship.trust}/100`,'friendship-level'),textEl('p',friendship.apartmentInvited?'Appartement : invitation reçue':'Appartement privé · une invitation est nécessaire','next'));if(known(n.id,'work'))host.append(textEl('p',n.role));if(!k.notes.length)host.append(textEl('p',k.flags.length?'Aucune citation conservée. Les catégories déjà découvertes restent disponibles.':'Vous ne connaissez que son prénom. Rejoignez cette personne et posez vos questions : sa fiche se remplira au fil de vos échanges.'));if(known(n.id,'routine'))host.append(textEl('p',d.activity),textEl('p','Sa routine connue : '+d.next,'next'));if(known(n.id,'goal'))host.append(textEl('p','Projet découvert : '+n.profile.goal),textEl('p',`${Math.floor(n.project/4)} étapes accomplies · métier niveau ${d.level}`));if(k.notes.length){host.append(textEl('h3','Ce que vous avez appris'));const list=document.createElement('ul');list.className='resident-history';for(const note of k.notes){const li=document.createElement('li');li.append(textEl('strong',note.title),textEl('p',note.text));list.append(li);}host.append(list,textEl('p','Ces notes reprennent ses paroles. Elles sont conservées dans ce navigateur.','next'));}const experienced=explore.experienceView(n.id);if(experienced.memories.length){host.append(textEl('h3','Actions partagées'));for(const memory of experienced.memories.slice(-3))host.append(textEl('p','Jour '+memory.day+' · '+memory.text));host.append(textEl('p','Souvenirs d’actions observées dans le jeu. Les confidences restent propres à chaque personne.','next'));}const memoryControls=textEl('section','');memoryControls.id='residentMemoryControls';renderConversationControls(memoryControls,n,true);host.append(memoryControls);if(friendship.apartmentInvited){const home=textEl('button','Visiter son appartement ↗','primary');home.onclick=()=>{closeChat();$('#map').close();explore.routeToHome(n.id);};host.append(home);}const simSheet=textEl('button','Voir sa fiche de simulation','hint-button');simSheet.onclick=()=>{$('#map').close();closeChat();openActorSheet(n.id);};host.append(simSheet);const go=textEl('button','Rejoindre '+n.name+' ↗','primary');go.onclick=()=>{$('#map').close();followCityResident(n.id);};host.append(go);}
const roomStoryAnchors=new WeakMap();
let editionCache={revision:-1,rows:[]};
function publishedGames(){
 if(editionCache.revision!==influence.revision)editionCache={revision:influence.revision,rows:['theo','enzo'].map(id=>({n:life.get(id),a:influence.report(id,life.minute)?.project})).filter(r=>r.n&&r.a?.key==='game'&&r.a.stage===3)};
 return editionCache.rows;
}
function openFabriqueTerminal(){
 const rows=publishedGames();if(!rows.length||explore.current?.venueId!=='fabrique')return;
 const body=$('#creationBody');$('#creationTitle').textContent='Borne de la Fabrique';body.replaceChildren(textEl('p','Éditions publiques déposées par les habitants.'));
 for(const {n,a} of rows){const b=textEl('button','Jouer à '+a.name+' · '+n.name,'hint-button');b.onclick=()=>showResidentCreation(n,a);body.append(b);}
 if(!signalDialog.open)signalDialog.showModal();
}
function neighbourObjects(room,selection){
 if(!room||!selection)return [];
 if(selection.type==='venue'&&selection.venueId==='galerie'&&diegoAlbum.list().length){
  return [{id:'diego-album-gallery',label:'Voir les photographies de Diego',x:0,z:-6.2,interactionAnchor:{x:0,y:1.8,z:-7.7},run:()=>{
   if(explore.current?.venueId!=='galerie')return;
   const body=$('#creationBody');$('#creationTitle').textContent='Galerie des reflets';body.replaceChildren();renderDiegoAlbum(body,{library:false});body.querySelector('details').open=true;
   if(!signalDialog.open)signalDialog.showModal();
  }}];
 }
 if(selection.type==='apartment'&&room.homeAnchors?.kitchen){
  const f=room.homeAnchors.kitchen,id=selection.residentId;
  const x=Math.sign(f.x)*Math.abs(f.x)*.57,z=f.z;
  return [{id:'household-fridge',label:'Voir le réfrigérateur',x,z,interactionAnchor:{...f,y:1.35},run:()=>{
   const home=residentHousehold(id);if(home)toast(`Réfrigérateur : ${home.fridge.used} / ${home.fridge.capacity} portions. Rangement : ${home.storage.used} / ${home.storage.capacity} places.`);
  }}];
 }
 if(selection.type!=='venue')return [];
 const props=cityStories.atVenue(selection.venueId,life.minute),slots=fixtureSlots(room,selection,props);
 const anchor=slots.get('fabrique-edition');
 const extra=anchor&&publishedGames().length?[{...anchor,label:'Borne des jeux publiés',interactionAnchor:{x:anchor.x,y:1.23,z:anchor.z},run:openFabriqueTerminal,theme:'edition'}]:[];
 return [...extra,...props.flatMap(p=>{
  const a=slots.get(p.id);return a?[{...p,...a,interactionAnchor:{x:a.x,y:1,z:a.z},run:()=>inspectNeighbourObject(p.id)}]:[];
 })];
}
const storyMaterials=[[.95,.58,.27],[.69,.62,1],[.4,1,.78]];
const stockMeshCache=new Map();
function fixtureSlots(room,selection,props=cityStories.atVenue(selection?.venueId,life.minute)){
 if(roomStoryAnchors.has(room))return roomStoryAnchors.get(room);
 const venue=selection?.venueId;
 const specs=props.map((p,i)=>({id:p.id,w:p.theme==='signal'?1.04:.80,d:.67,h:1.3,
  prefer:{x:(i%2?1:-1)*room.width*.35,z:room.spawn.z-4-(i>>1)}}));
 if(venue==='fabrique')specs.push({id:'fabrique-edition',w:.76,d:.54,h:1.5,prefer:{x:room.width*.37,z:room.spawn.z-2}});
 if(['atelier','fabrique','jardin'].includes(venue))specs.push({id:'stock-display',w:.75,d:.47,h:.5,prefer:{x:-room.width*.33,z:room.spawn.z-5.5}});
 const found=new Map(placeRoomFixtures(room,specs).map(p=>[p.id,p]));
 roomStoryAnchors.set(room,found);return found;
}
function roomFixtureColliders(room,selection){
 if(!room||selection?.type!=='venue')return [];
 const slots=fixtureSlots(room,selection);
 return [...slots.values()].filter(p=>p.id==='fabrique-edition'?publishedGames().length>0:
  p.id==='stock-display'?inventions.objectsAt(selection.venueId).length>0:true);
}
function drawInventionObjects(place,x,z,y){
 let cache=stockMeshCache.get(place);
 if(cache?.revision!==inventions.revision){cache={revision:inventions.revision,items:inventions.objectsAt(place).slice(0,6)};stockMeshCache.set(place,cache);}
 if(!cache.items.length)return;
 box(x,y+.16,z,.72,.32,.43,[.22,.35,.32],.3);
 cache.items.forEach((item,index)=>{
  const px=x-.23+(index%3)*.23,pz=z-.09+Math.floor(index/3)*.18,py=y+.35;
  if(item.recipe==='banane'){
   const yellow=[1,.77,.16];for(let i=0;i<5;i++)sphere(px+(i-2)*.032,py+.013*(i-2)**2,pz,.031,yellow,0,6,4);
  }else if(item.recipe==='cereales-serre'){
   box(px,py,pz,.13,.064,.14,[.49,.35,.15],.15);
   box(px,py+.032,pz,.105,.014,.11,[.82,.63,.30],.1);
   for(const dx of [-.035,0,.035])cylinder(px+dx,py+.046,pz+.012,.012,.026,[.95,.76,.43],.1,6);
  }else if(item.recipe==='farine-jardin'){
   box(px,py,pz,.13,.119,.102,[.76,.65,.45],6);box(px,py+.02,pz+.053,.102,.045,.007,[.25,.56,.47],.6);
  }else if(item.recipe==='lampe-reparee'){
   box(px,py,pz,.116,.025,.09,[.14,.20,.25]);cylinder(px,py+.065,pz,.022,.13,[.53,.61,.58],.2,8);box(px,py+.134,pz,.115,.03,.08,[.68,.88,.9],.75);
  }else {
   for(const a of [-1,1])box(px+a*.024,py,pz,.021,.028,.11,[.58,.62,.7],.12);
   box(px,py,pz+.045,.07,.032,.025,[.83,.55,.33],.25);
  }
 });
}
const domesticStateCache=new Map();
function drawHouseholdObjects(room,selection){
 if(selection?.type!=='apartment'||!room?.homeAnchors)return;
 const id=selection.residentId,stamp=cityDirector.revision+'|'+housing.revision;
 let visible=domesticStateCache.get(id);
 if(visible?.stamp!==stamp){visible={stamp,data:residentHousehold(id)};domesticStateCache.set(id,visible);}
 const {data}=visible;
 if(!data)return;
 const {fridge,desk,kitchen,shelf}=room.homeAnchors;
 if(fridge){
  box(fridge.x,fridge.y+.07,fridge.z+.015,.62,.13,.018,[.08,.16,.20],.1);
  for(let i=0;i<data.fridge.capacity;i++)box(fridge.x-.25+.5*(i+.5)/data.fridge.capacity,fridge.y+.075,fridge.z+.03,.043,.036,.015,
   i<data.fridge.used?[.44,.95,.73]:[.22,.34,.37],i<data.fridge.used?.9:0);
 }
 const objects=new Set(data.objects.map(x=>x.id));
 if(desk&&objects.has('lampe')){
  cylinder(desk.x,desk.y+.035,desk.z,.14,.045,[.24,.29,.34],.1,8);cylinder(desk.x,desk.y+.22,desk.z,.025,.34,[.66,.71,.73],.2,7);
  box(desk.x,desk.y+.4,desk.z,.38,.065,.2,[.95,.79,.48],.8);
 }
 if(desk&&(objects.has('radio')||objects.has('veilleuse'))){
  const x=desk.x+.31,z=desk.z;
  box(x,desk.y+.11,z,.29,.17,.16,[.22,.33,.43]);box(x,desk.y+.12,z+.086,.22,.08,.012,[.49,.83,1],.5);
 }
 if(kitchen&&objects.has('marmite')){
  cylinder(kitchen.x-.23,kitchen.y+.12,kitchen.z,.24,.23,[.30,.37,.40],.24,12);
  cylinder(kitchen.x-.23,kitchen.y+.239,kitchen.z,.25,.035,[.45,.53,.54],.15,12);
 }
 if(shelf&&objects.has('rangement')){
  box(shelf.x,shelf.y+.16,shelf.z,.54,.32,.42,[.31,.28,.25],.17);
  box(shelf.x,shelf.y+.17,shelf.z+.22,.48,.04,.05,[.61,.66,.63],.2);
 }
}
function drawNeighbourObjects(room,selection,t){
 if(selection?.type==='venue'&&selection.venueId==='electronique')
  drawDisplayLamps({box,cylinder},playerShop.displayCopies(retailDialog.open&&retailVenue==='electronique'?retailDisplayDraft:null));

 cityProps.draw(selection,life.minute,{box,cylinder,time:performance.now()/1000});
 drawHouseholdObjects(room,selection);
 if(['atelier','fabrique','jardin'].includes(selection?.venueId)){
  const anchor=fixtureSlots(room,selection).get('stock-display');if(anchor)drawInventionObjects(selection.venueId,anchor.x,anchor.z,0);
 }
 for(const p of neighbourObjects(room,selection)){
  const {x,z,stage}=p;if(Math.hypot(player.x-x,player.z-z)>20)continue;
  if(p.theme==='edition'){
   box(x,.045,z,.71,.09,.49,[.19,.31,.34]);box(x,.5,z,.37,.97,.28,[.14,.27,.3]);
   box(x,1.01,z,.62,.06,.39,[.18,.25,.32]);box(x,1.27,z-.10,.62,.45,.08,[.09,.25,.30]);
   box(x,1.28,z-.051,.54,.35,.015,[.2,.74,.55],.58);
   for(let i=0;i<3;i++)box(x-.17+i*.17,1.27,z-.037,.105,.15,.012,storyMaterials[i],.75);
   box(x,1.053,z+.15,.48,.028,.12,[.48,.57,.60]);continue;
  }
  // The album and fridge can expose actions but have no story mesh.
  const shade=Number.isInteger(stage)?storyMaterials[stage]:null;
  if(!shade||!['signal','water','table'].includes(p.theme))continue;
  const gunmetal=[.13,.26,.29],shimmer=.05*Math.sin(t*2);
  box(x,.036,z,.74,.072,.63,gunmetal);box(x,.086,z,.6,.025,.12,shade,.65);
  if(p.theme==='signal'){
   box(x,.36,z,.30,.65,.23,gunmetal);
   box(x,.96,z,1.0,.62,.12,[.12,.25,.30],.25);
   for(let i=0;i<3;i++)box(x-.31+i*.31,1.05,z+.071,.19,.15,.025,stage===0&&Math.floor(t*1.1+i)%2?storyMaterials[1]:shade,.75);
   box(x,.83,z+.075,.76,.026,.026,shade,1.05);
   if(p.id==='etalon')cylinder(x,.57,z,.26,.092,shade,.68,10);
  }else if(p.theme==='water'){
   box(x,.30,z,.45,.46,.35,gunmetal);
   box(x,.56,z,.75,.14,.54,gunmetal);
   for(const dx of [-.2,.19]){
    cylinder(x+dx,.65,z,.13,.25,gunmetal,0,8);
    cylinder(x+dx,.79+.05*stage+shimmer,z,.10,.09+stage*.07,shade,.55,8);
   }
   if(p.id==='semences')for(let i=0;i<3;i++)box(x-.26+.25*i,1.02+shimmer,z,.16,.25,.05,shade,.65);
  }else{
   box(x,.34,z,.42,.60,.35,gunmetal);
   box(x,.67,z,.76,.09,.6,gunmetal,.12);box(x,.96,z-.24,.76,.42,.08,gunmetal,.15);
   box(x,.99,z-.185,.57,.12,.028,shade,1.15);
   if(stage>0)box(x,.79+shimmer,z+.21,.30,.09,.23,shade,.8);
  }
  if(p.notice){box(x,.32,z+.27,.055,.56,.06,gunmetal);box(x,.62,z+.32,.25,.21,.03,[.95,.91,.69],1.3);}
 }
}
function inspectNeighbourObject(id){
 const p=neighbourObjects(explore.room,explore.current).find(x=>x.id===id);
 if(!p||Math.hypot(p.x-player.x,p.z-player.z)>3.2||Math.abs(player.pitch)>.8)return;
 const view=cityStories.inspect(id,life.minute);if(!view)return;
 const d=$('#storyObject'),b=d.querySelector('.story-body');
 d.querySelector('h2').textContent=view.label;
 b.replaceChildren(textEl('p',view.status,'story-status'),textEl('p',view.reading));
 if(view.notice)b.append(textEl('p',view.notice,'survival-note'));
 const see=textEl('button','Ouvrir mes notes du quartier','hint-button');see.onclick=()=>{d.close();openCityStories();};b.append(see);
 soundscape.cue('terminal');saveLife();d.showModal();
}
function teleportToResident(id){
 if(airPlayer){toast('Attends la dépose avant de changer de lieu.');return false;}
 const result=explore.jumpToResident(id);
 if(result.ok){target=null;keys={};joy={x:0,y:0};}
 toast(result.message);
}
function followCityResident(id){
 const n=life.get(id);if(!n)return;
 closeChat();target=null;if(explore.routeToResident(id))return;
 if(explore.indoors)explore.exit();
 const view=explore.residentLocator(id);if(view.kind!=='street')return;
 target=id;player.yaw=Math.atan2(view.position.x-player.x,-(view.position.z-player.z));toast('Direction '+n.name+' · sa position suit sa journée.');
}
function openCityStories(){
 const d=$('#cityStories'),b=d.querySelector('.story-body');
 const expandedStories=new Set([...b.querySelectorAll('[data-story-id][open]')].map(n=>n.dataset.storyId));b.replaceChildren();
 const groups=cityStories.notebook(life.minute);
 const routeButton=(venue,label)=>{const go=textEl('button',label,'hint-button');go.onclick=()=>{d.close();explore.routeToVenue(venue);};return go;};
 if(!groups.length){
  b.append(textEl('p','Écoutez les voisins ou examinez les objets ambrés dans les lieux publics. Vos notes ne montrent que ce que vous avez vu ou entendu.'));
  for(const p of CITY_PROPS.filter(p=>['quai','collecteur','table'].includes(p.id)))b.append(routeButton(p.venue,'Repérer · '+PLACES[p.venue].name));
 }
 for(const s of groups){
  const section=textEl('details',undefined,'story-section management-more');section.dataset.storyId=s.id;section.open=expandedStories.has(s.id);
  const count=s.fragments.length+s.artifacts.length+s.reports.length;
  section.append(textEl('summary',s.title),textEl('p',count+' source'+(count===1?'':'s')+' · '+(s.comparison?'Recoupées':'À explorer'),'muted'));
  for(const fragment of s.fragments)section.append(textEl('p','Entendu · '+life.get(fragment.npc).name+' : « '+fragment.text+' »'));
  for(const item of s.artifacts)section.append(textEl('p','Observé · '+item.title+' : '+item.status+'. '+item.text));
  for(const report of s.reports)section.append(textEl('p','Témoignage · '+life.get(report.npc).name+' : « '+report.text+' »'));
  for(const p of s.props)section.append(routeButton(p.venue,'Voir sur place · '+PLACES[p.venue].name));
  if(s.comparison){
   section.append(textEl('p','Sources recoupées · '+s.comparison,'survival-note'));
   if(s.choice)section.append(textEl('p',s.choice==='quiet'?'Note gardée pour vous.':s.posted?'Votre ajout est visible dans le quartier.':'Votre ajout sera affiché au jour '+s.postingDay+'.'));
   else for(const [value,label]of Object.entries(s.choices)){
    const choice=textEl('button',label,'hint-button');
    choice.onclick=()=>{if(cityStories.choose(s.id,value,life.minute)){saveLife();openCityStories();}};
    section.append(choice);
   }
  }
  b.append(section);
 }
 if(!d.open)d.showModal();
}
let observerPersonReturn=null;
const observerMobility=createObserverMobility();
const cityObserver=buildCityObserver({onMobility:observerMobility.rows,onResidentTexts:residentTexts.activity,defaultView:true,spokenOnly:true,thoughtView:true,dialog:$('#cityObserver'),source:neighbourLife,training:{revision:()=>training.revision,events:()=>training.events()},people:npcs,places:PLACES,clock:()=>`Jour ${worldDay(life.minute)} · ${formatWorldTime(life.minute)}${life.paused?' · Pause':''}`,onGo:followCityResident,onJump:teleportToResident,onProfile:id=>{$('#cityObserver').close();openActorSheet(id);}});
$('#cityObserverButton').onclick=()=>{keys={};joy={x:0,y:0};cityObserver.open();};
$('#cityStoriesButton').onclick=()=>{keys={};joy={x:0,y:0};openCityStories();};
const THOUGHT_MANNER={
 nova:'Je pourrais regarder autrement.',iris:'J’écoute avant de proposer quelque chose.',orion:'Je tiens à ce que les deux versions soient claires.',
 elio:'J’ai envie de garder un peu de place au silence.',sora:'Je veux savoir ce qui a vraiment été observé.',tao:'On peut régler ça en partageant quelque chose.',
 kael:'Je préfère un détail qu’on peut vérifier.',maya:'On n’a pas forcément besoin de remplacer la pièce.',alba:'Je me demande qui a encore été oublié.',
 noor:'Je ne veux pas prendre plus de place que nécessaire.',nils:'Je garderais la part dont on n’est pas sûrs.',malik:'J’aimerais commencer par ce qui peut être réparé.',
 cora:'J’ai une idée, mais je veux d’abord entendre la sienne.',tess:'J’ai envie de vérifier par l’autre chemin.',
 lyra:'Je voudrais attendre une deuxième observation.',ada:'J’ai envie de garder les sources séparées.',miko:'Si j’attends deux secondes, je vais peut-être remarquer le bon détail.',
 sol:'Je me demande ce que ça donnerait si on déplaçait la lumière.',vega:'Si quelqu’un ne peut pas passer, c’est le passage qui cloche.',
 nami:'Deux chiffres qui ne concordent pas, ça mérite un autre essai.',leon:'Je ne gagne rien à le presser.',zara:'J’aimerais savoir comment ça tombe quand on bouge.',
 remy:'Je garde un faible pour la version qu’on a mise de côté.',yuna:'On peut laisser une pause sans la remplir.',axel:'Je préfère un contrôle simple à trois grandes hypothèses.',
 lila:'Il y a peut-être une histoire dans le détail qu’on n’a pas regardé.',finn:'Il faut que je note la provenance avant d’oublier.',ines:'J’aimerais entendre aussi le contre-argument.',
 rio:'Je veux essayer le détour avec quelqu’un qui ne le connaît pas déjà.',oscar:'J’aime laisser le temps de choisir.',selene:'Il y a la carte, puis l’image qu’on s’en fait.',
 amir:'Je veux voir si ça tient en main, pas juste si ça tient sur le plan.',hugo:'J’aimerais voir ce que l’autre a regardé en premier.',anouk:'La petite irrégularité ne me dérange pas.',
 enzo:'Je pourrais en faire un tour, mais je veux qu’on puisse voir le truc.',hana:'Les petits habitués du lieu comptent aussi.',lucas:'Je ne répéterai pas ce qu’on m’a confié en privé.',
 jade:'Il faut pouvoir emprunter ce chemin sans demander de l’aide.',pavel:'J’aimerais qu’on s’entende sur la règle avant de commencer.',aisha:'Une odeur me revient, mais ce n’est peut-être pas la même pour l’autre.',
 romy:'Je voudrais essayer une version moins parfaitement synchronisée.',kian:'Est-ce qu’on peut s’en sortir avec ce qu’on a déjà sous la main?',
 lou:'Je voudrais retrouver la version du plan avant ce déplacement.',sacha:'Je peux réparer le défaut sans effacer sa trace.',emma:'Je cherche ce qui pourrait déjà aider quelqu’un aujourd’hui.',
 diego:'Je peux regarder sans cadrer tout ce que je vois.',theo:'Je veux une règle qu’on peut aussi refuser.',freya:'Je ne veux pas confondre s’habituer et régler le problème.',
 ilan:'J’aimerais laisser l’autre personne choisir par où commencer.',uma:'Qu’est-ce que cette différence change concrètement?'
};
const focuses={
 past:new Set(['ada','alba','anouk','cora','freya','hana','hugo','kael','leon','lila','lou','lucas','malik','noor','oscar','remy','sacha','sora']),
 future:new Set(['amir','diego','emma','enzo','ilan','iris','jade','lyra','miko','nami','nils','orion','romy','selene','tess','theo','uma','yuna','zara'])
};
function temporalFocus(who){return focuses.past.has(who)?'passé':focuses.future.has(who)?'avenir':'présent';}
const temporalThoughts={
 passé:['Avant de changer quelque chose, j’aimerais savoir comment on faisait quand ça marchait.','Les premiers essais comptent aussi, même si personne n’écrit leur nom.','J’ai peur qu’on oublie ce qui a mené à cette décision si on va trop vite.'],
 avenir:['J’ai envie de savoir ce que ce petit choix va rendre possible plus tard.','Avant de promettre quoi que ce soit, je veux savoir à quoi ressemblera la suite.','Je m’inquiète de ce qui va se passer si personne n’essaie une autre façon.'],
 présent:['Je vais commencer par regarder ce qui se passe ici, avant de tirer une conclusion.','Ça peut attendre. Ce qui mérite mon attention se passe juste devant moi.','Je n’ai pas besoin de régler demain tout de suite. Je peux choisir quoi faire maintenant.']
};
function timeColouredThought(n,minute,turn){
 const set=temporalThoughts[temporalFocus(n.id)];return set[(Math.floor(minute/60)+n.id.length+turn)%set.length];
}
function fictionalThought(n,partner,{response,stage,place,solo,minute=0,turn=0,prior='',variant=0}={}){
 if(solo){
  const recent=cityDirector.lastAction(n.id);
  const afterMeal=recent&&minute>=recent.minute&&minute-recent.minute<5&&
   ['meal','home_meal','refuge'].includes(recent.action);
  if(afterMeal&&recent.action==='refuge')return 'C’était pas fameux, mais ça m’a coupé le pire de la faim.';
  if(afterMeal)return n.hunger>52?'Ça m’a fait du bien, mais j’ai encore un peu faim.':
   n.plan?.kind==='work'?'Ça m’a fait du bien de manger. Je reprends mon quart.':
   'Ça m’a fait du bien de manger. Je prendrais bien encore deux minutes.';
  if(n.plan?.kind==='meal'&&n.hunger>52&&!n.walking)return 'J’ai hâte de manger. J’espère que ça va pas prendre trop de temps.';
  if(n.toilet>72)return 'Je dois passer aux toilettes avant de repartir.';
  if(n.energy<30)return 'Je suis trop fatigué pour ajouter une autre course.';
  if(n.hunger>70)return 'Il faut que je trouve de quoi manger avant ma prochaine activité.';
  if(n.plan?.kind==='errand'||n.plan?.kind==='resource')return cityDirector.intention(n.id)||'';
  const current=influence.report(n.id,minute)?.project;
  if(current?.name&&current.stage<3)return 'Il me reste à avancer sur « '+current.name+' ».';
  return '';
 }
 if(turn>=2){
  const words=(response?.lines?.[turn]?.text||'').toLocaleLowerCase('fr');
  const priorLine=prior.toLocaleLowerCase('fr');
  if(response?.report&&turn===2)return 'Je préfère noter ce que cette personne a réellement confirmé, pas ce que j’espérais entendre.';
  if(response?.reward==='transaction'&&turn===2)return n.plan.kind==='work'?'Est-ce qu’il reste de quoi servir sans vider ce qu’on garde pour le prochain quart ?':'Je garde quelques crédits. Je n’ai pas besoin d’acheter le premier choix.';
  if((response?.reward==='rendez-vous'||response?.reward==='couple')&&turn===2)return 'L’envie est là, mais je préfère que l’autre puisse dire non sans se justifier.';
  if(/pas d’accord|pas convaincu|au contraire|je doute|je ne crois/.test(words))return 'Je peux être en désaccord sans lui demander de se défendre sur tout le reste.';
  if(/j’ai peur|j’hésite|je n’ose|tu as peur/.test(words))return 'Je ne sais pas si j’arriverais à dire ça devant quelqu’un de moins proche.';
  if(/merci|c’est réglé|je te laisse|bonne route/.test(words)&&/faut|besoin|pourrais|essaie/.test(priorLine))return 'On a assez avancé pour ne pas se promettre plus qu’on peut faire.';
  if(turn===2&&n.energy>=24&&n.hunger<=80&&!stage&&!response?.report&&/pourquoi|comment|tu crois/.test(words))return timeColouredThought(n,minute,turn);
  return '';
 }
 if(response?.reward==='rendez-vous')return 'J’aimerais passer du temps avec '+partner.name+' sans lui mettre de pression.';
 if(response?.reward==='couple')return 'Ça me tient à cœur. Je veux qu’on puisse se le dire clairement.';
 if(response?.reward==='transaction'&&n.plan?.kind==='work')return THOUGHT_MANNER[n.id]||'Je veux régler la demande avant de reprendre mon quart.';
 if(response?.reward==='transaction')return THOUGHT_MANNER[n.id]||'Je vérifie ce dont j’ai besoin avant de repartir.';
 if(n.energy<24)return 'Je suis fatigué en ce moment. Je vais faire bref.';
 if(n.hunger>80)return 'J’ai besoin de manger; je pourrai mieux écouter après.';
 if(stage)return THOUGHT_MANNER[n.id]||'Je veux distinguer ce que j’ai vu de ce qu’on m’a raconté.';
 if(n.plan?.kind==='meal')return THOUGHT_MANNER[n.id]||'J’ai le temps de rester un moment à table.';
 if(n.walking)return (cityDirector.intention(n.id)||'Je ne veux pas perdre mon chemin.')+' Je peux quand même répondre en passant.';
 return THOUGHT_MANNER[n.id]||cityDirector.intention(n.id)||'Je vais écouter ce que '+partner.name+' a à dire.';
}
function openActorSheet(id){directorSelect.value=id;openPeople();}
function nearbyGrowthOutlet(){
 if(explore?.indoors||explore?.seated)return null;
 let best=null;
 for(const s of cityDirector.expansion.all()){
  if(s.stage===0)continue;
  const distance=Math.hypot(player.x-s.workX,player.z-s.z);
  if(s.stage===3){
   const terminalDistance=Math.hypot(player.x-s.workX,player.z-(s.z+1.55));
   if(terminalDistance<1.4&&terminalDistance<distance&&(!best||terminalDistance<best.distance)){
    best={distance:terminalDistance,label:'Ordinateur de gestion · '+s.name,run:()=>{
     if(!explore.indoors&&cityDirector.expansion.outlet(s.id)?.stage===3&&
        Math.hypot(player.x-s.workX,player.z-(s.z+1.55))<1.4&&venueBudgets.get(s.id))openCityPhone('venue-budgets',s.id);
    }};
    continue;
   }
  }
  if(distance>2.6||best&&best.distance<=distance)continue;
  best={distance,label:s.ready?'Commander · '+s.name:'Examiner · '+s.name,run:()=>openGrowth(s.id)};
 }
 return best;
}
function drawGrowthOutlets(){
 const metal=[.12,.24,.27],dark=[.075,.14,.17],shade=[.26,.31,.30];
 for(const s of cityDirector.expansion.all()){
  if(s.stage===0||Math.hypot(player.x-s.x,player.z-s.z)>32)continue;
  const {colour}=s,{x,z,w}=growthSiteFootprint(s),sx=w/2.6;
  const kioskBox=(bx,y,bz,bw,h,d,...style)=>box(x+(bx-x)*sx,y,bz,bw*sx,h,d,...style);
  kioskBox(x,.09,z,2.6,.18,4.2,metal);
  kioskBox(x+1.1,.30,z+1.65,.11,.6,.12,shade);kioskBox(x+1.11,.64,z+1.65,.26,.15,.035,colour,.8);
  if(s.stage===1){kioskBox(x-.58,.24,z,.8,.19,2.0,colour,.12);continue;}
  for(const ax of [-1.15,1.15])for(const az of [-1.85,1.85])kioskBox(x+ax,1.15,z+az,.13,2,.13,metal);
  kioskBox(x,2.2,z,2.53,.13,4.06,shade);
  if(s.stage===2){kioskBox(x+.94,1.02,z,.14,.24,2.95,colour,.3);continue;}
  kioskBox(x-1.12,1.19,z,.12,1.84,3.64,dark);kioskBox(x,1.19,z-1.80,2.15,1.84,.14,dark);
  kioskBox(x+1.04,.64,z,.48,.86,3.65,metal);kioskBox(x+1.08,1.10,z,.55,.075,3.72,colour,.44);
  kioskBox(x+1.2,2.0,z,.13,.3,3.41,colour,s.ready?1.25:.22);
  kioskBox(x+1.13,1.29,z+1.55,.20,.27,.55,metal,8);
  kioskBox(x+1.24,1.30,z+1.55,.024,.19,.42,[.33,.85,.73],1.2);
  for(let i=0;i<Math.min(4,s.stock);i++)kioskBox(x+1.03,1.27,z-.93+i*.55,.19,.20,.24,colour,.38);
 }
}
let growthSelected=null,growthStamp='';
function openGrowth(id=null){
 growthSelected=id;growthStamp='';keys={};joy={x:0,y:0};
 const d=$('#cityGrowth');if(!d.open)d.showModal();renderGrowth(true);
}
function routeGrowth(site){
 $('#cityGrowth').close();if(explore.indoors)explore.exit();
 player.yaw=Math.atan2(site.workX-player.x,-(site.z-player.z));player.pitch=0;
 toast(site.name+' · côté ouest de l’avenue · '+Math.round(Math.hypot(player.x-site.workX,player.z-site.z))+' m.');
}
function renderGrowth(force=false){
 const d=$('#cityGrowth');if(!d?.open)return;
 const state=cityDirector.expansion.all(),stamp=JSON.stringify([cityDirector.expansion.revision,growthSelected,state.map(x=>[x.ready,x.staff]),explore.survivalView.credits]);
 if(!force&&stamp===growthStamp)return;growthStamp=stamp;
 const host=$('#cityGrowthBody');host.replaceChildren();
 const card=site=>{
  const group=textEl('article',undefined,'observer-card');
  group.append(textEl('h3',site.name+' · '+site.status),textEl('p','Projet : '+site.ownerName+' · '+site.skill+'.'));
  group.append(textEl('p',site.stage<3?'Le commerce ne vend rien avant son ouverture.':`Stock : ${site.stock} portion(s) · ${site.sold} vente(s). ${site.staff?site.staff+' est au comptoir.':'Aucun personnel présent.'}`));
  if(site.stage===3)group.append(textEl('p',site.hireName?'Nouveau poste : '+site.hireName:site.applicantName?(site.app.state==='offered'?'Offre faite à ':'Candidature de ')+site.applicantName:'Poste affiché : '+site.skill+'.'));
  if(site.stage>0){const go=textEl('button','Repérer le local','hint-button');go.onclick=()=>routeGrowth(site);group.append(go);}
  if(site.ready&&growthSelected===site.id&&Math.hypot(player.x-site.workX,player.z-site.z)<=2.65&&!explore.indoors){
   const buy=textEl('button','Acheter · '+site.item+' · '+site.price+' cr.','hint-button');
   buy.onclick=()=>{const receipt=cityDirector.expansion.saleToPlayer(site.id,player,item=>explore.buyFromGrowth(site.id,item),life.minute);toast(receipt.message);if(receipt.ok)saveLife();renderGrowth(true);};
   group.append(buy);
  }
  return group;
 };
 for(const s of state.filter(site=>!growthSelected||site.id===growthSelected))host.append(card(s));
 if(growthSelected){const all=textEl('button','Tous les projets','hint-button');all.onclick=()=>{growthSelected=null;renderGrowth(true);};host.append(all);}
 else{
  host.append(textEl('h3','Journal des décisions'));
  const entries=cityDirector.expansion.events();
  for(const e of entries.slice(0,10))host.append(textEl('p',`Jour ${worldDay(e.minute)} · ${life.get(e.npc)?.name||'Un habitant'} · ${e.note}`,'director-event'));
  if(!entries.length)host.append(textEl('p','Les candidats doivent d’abord acquérir de l’expérience et réunir les ressources.'));
 }
}
$('#growthFromDirector').onclick=()=>{peopleDialog.close();openGrowth();};
function nearbyDirectorLot(){
 let best=null;
 for(const site of DIRECTOR_PLOTS){
  const distance=Math.hypot(player.x-site.workX,player.z-site.z);
  if(distance>2.65||best&&best.distance<=distance)continue;
  best={distance,label:'Examiner · '+site.name,run:()=>openDirectorLot(site)};
 }
 return best;
}
function drawDirectorLots(){
 const houses=new Map(cityDirector.houses().map(p=>[p.id,p])),steel=[.15,.27,.31],mint=[.33,.86,.72],glass=[.17,.45,.54],amber=[.95,.70,.26];
 for(const site of DIRECTOR_PLOTS){
  if(Math.hypot(player.x-site.x,player.z-site.z)>35)continue;
  const {x,z}=site,state=houses.get(site.id),stage=state?.stage??-1;
  box(x,.045,z,2.6,.09,3.65,steel);
  for(const dz of [-1.68,1.68])box(x,.12,z+dz,2.25,.035,.04,stage===2?mint:amber,.6);
  box(x+1.03,.42,z+1.65,.13,.84,.12,steel);box(x+1.03,.88,z+1.65,.28,.12,.07,stage===2?mint:amber,1);
  if(stage<0)continue;
  box(x,.21,z,2.26,.22,3.26,[.23,.31,.29],.05);
  if(stage===0){for(let i=0;i<3;i++)box(x-.64,.43+i*.12,z-.7,.65,.08,1.2,glass);continue;}
  for(const dx of [-.97,.97])for(const dz of [-1.37,1.37])box(x+dx,1.12,z+dz,.16,1.8,.16,steel);
  for(const dz of [-1.37,1.37])box(x,2.06,z+dz,2.1,.17,.16,steel);
  for(const dx of [-.97,.97])box(x+dx,2.06,z,.16,.17,2.9,steel);
  if(stage===1)continue;
  box(x,2.16,z,2.48,.16,3.22,steel);box(x,2.26,z,.95,.06,1.46,glass,.28);
  for(const dz of [-1.41,1.41])box(x,1.19,z+dz,1.98,1.7,.11,glass,.04);
  box(x-.93,1.19,z,.11,1.7,2.75,steel);
  box(x+.97,1.24,z-.60,.07,1.42,.9,glass,.24);
  box(x+.97,1.12,z+.78,.11,1.62,.68,[.12,.28,.32]);
  box(x+1.05,1.19,z+.52,.05,.035,.15,mint,.8);
 }
}
const directorDialog=$('#cityDirector'),peopleDialog=$('#cityPeople'),directorSelect=$('#directorResident');
function godLightContext(){return {roomId:explore.room?.id,venueId:explore.current?.venueId};}
let chatAmbientTicket=null;
function applyGodLightRequest(){
 const source=godLightContext();
 godLighting.departure(source);
 if(chatAmbientTicket&&chatAmbientTicket.roomId!==source.roomId){
  chatAmbientStatus(chatAmbientTicket,'Commande terminée : tu as quitté la galerie.');
  chatAmbientTicket=null;
 }
 if(!started||!worldSession.owned||life.paused||document.hidden||!explore.escortAuthorized())return;
 const ticket=godLighting.read(source);
 if(ticket?.state!=='awaiting')return;
 const done=godLighting.acknowledge({...source,commandId:ticket.commandId,revision:ticket.revision,permitted:true});
 if(!done)return;
 if(chatAmbientMatches(source,done)){
  chatAmbientTicket.expires=performance.now()/1000+35;
  chatAmbientStatus(chatAmbientTicket,'Réglage appliqué. Ferme le chat sans bouger pour vérifier l’image.');
 }
 godWorkshop.record({kind:'lumiere',target:source.roomId,venue:'galerie',reason:'adjusted',minute:Math.floor(life.minute)});
 saveLife();
}
let lastGodLightSample=-Infinity;
const godLightSamplePoints=[[.38,.52],[.5,.48],[.62,.52],[.45,.64],[.55,.65]];
function gallerySampleCovered(vp,eye,samples=godLightSamplePoints){
 if(!document.elementFromPoint)return true;
 if(samples.some(([x,y])=>document.elementFromPoint(x*innerWidth,y*innerHeight)!==canvas))return true;
 // A pedestrian behind a sampled pixel could be in front of the wall.
 // Prefer deferring to measuring their clothes instead of the circuit.
 for(const n of renderNpcs){
  const y=n.roofHeight||0,dx=n.x-eye[0],dz=n.z-eye[2];
  const d=Math.hypot(dx,dz);if(d<.45)return true;
  const rx=dz/d*.60,rz=-dx/d*.60;
  const points=[];
  for(const x of [-1,1])for(const h of [-.08,2.65]){
   points.push(project(vp,n.x+x*rx,y+h,n.z+x*rz));
  }
  if(points.every(p=>p.w<=0))continue;
  if(points.some(p=>p.w<.15))return true;
  const xs=points.map(p=>p.x*.5+.5),ys=points.map(p=>.5-p.y*.5);
  if(samples.some(([x,y])=>x>=Math.min(...xs)-.012&&x<=Math.max(...xs)+.012&&y>=Math.min(...ys)-.012&&y<=Math.max(...ys)+.012))return true;
 }
 return false;
}
function sampleGodLighting(time,setting,{modal,vp,eye,daylight,zoom=1}){
 const source=godLightContext();
 if(chatAmbientTicket?.expires&&time>chatAmbientTicket.expires){
  chatAmbientStatus(chatAmbientTicket,'L’image n’a pas permis de vérifier le réglage.');
  chatAmbientTicket=null;
 }
 if(!started||!worldSession.owned||life.paused||document.hidden||moving||modal||chatNpc||drag||!supportsGodLighting(source)||time-lastGodLightSample<.32)return;
 lastGodLightSample=time;
 const w=canvas.width,h=canvas.height;if(w<32||h<32||gallerySampleCovered(vp,eye))return;
 if(!gl&&(softwareFrame?.godLight!==setting.factor||softwareFrame.width!==w||softwareFrame.height!==h))return;
 const scratch=gl?new Uint8Array(16):null;
 let total=0,count=0;
 try{
  for(const [x,y] of godLightSamplePoints){
   const px=Math.floor(w*x),py=Math.floor(h*y);
   if(gl){
    scratch.fill(0);
    gl.readPixels(px,h-1-py,2,2,gl.RGBA,gl.UNSIGNED_BYTE,scratch);
    for(let i=0;i<scratch.length;i+=4){if(scratch[i+3]){total+=.2126*scratch[i]+.7152*scratch[i+1]+.0722*scratch[i+2];count++;}}
   }else{
    const i=(py*w+px)*4,p=softwareFrame?.image?.data;
    if(p?.[i+3]){total+=.2126*p[i]+.7152*p[i+1]+.0722*p[i+2];count++;}
   }
  }
 }catch{return;}
 if(count!==(gl?20:5))return;
 const viewKey=[w,h,...[...eye,player.yaw,player.pitch,zoom,daylight,explore.worldConsequences.decorativePower,...GALLERY_LAMPS.map(lamp=>godLighting.lampSetting({...source,lampId:lamp.id}).level)].map(n=>Number(n).toFixed(3))].join('|');
 const done=godLighting.observe({...source,revision:setting.revision,time,mode:gl?'webgl':'compatibility',viewKey,minute:Math.floor(life.minute),luminance:total/count});
 if(!done)return;
 if(chatAmbientMatches(source,done)){
  chatAmbientStatus(chatAmbientTicket,done.state==='verified'?'Variation mesurée sur l’image.':'Le réglage a changé, mais l’image ne confirme pas de différence.');
  chatAmbientTicket=null;
 }
 const minute=Math.floor(life.minute);
 if(done.state==='no-effect'){
  if(godWorkshop.record({kind:'lumiere',target:source.roomId,venue:'galerie',reason:'no_difference',minute}))saveLife();
 }else if(done.state==='verified'){
  const verified=godWorkshop.verify({kind:'lumiere',target:source.roomId,proof:'light_pixels',minute});
  if(verified||done.energyRecorded)saveLife();
 }
}
let lastGalleryLampSample=-Infinity,chatLampObservation=null,chatLampOffer=null;
function sampleGalleryLamps(time,setting,{modal,vp,eye,daylight,zoom=1}){
 const source=godLightContext();
 if(chatLampObservation&&chatLampObservation.roomId!==source.roomId)chatLampObservation=null;
 if(chatLampObservation&&time>chatLampObservation.expires){
  toast('Le réglage est appliqué, mais l’image n’a pas permis de vérifier l’effet.');
  chatLampObservation=null;
 }
 if(!galleryLampEvidence.departure(source)||!started||!worldSession.owned||life.paused||document.hidden||moving||modal||chatNpc||drag||time-lastGalleryLampSample<.48)return;
 lastGalleryLampSample=time;
 const w=canvas.width,h=canvas.height;if(w<32||h<32)return;
 const anchors=GALLERY_LAMPS.map(lamp=>[-.41,0,.41].map(dx=>project(vp,lamp.x+dx,1.94,-9.086)));
 if(anchors.flat().some(p=>p.w<.20||Math.abs(p.x)>.95||Math.abs(p.y)>.95))return;
 const points=anchors.flat().map(p=>[p.x*.5+.5,.5-p.y*.5]);
 if(gallerySampleCovered(vp,eye,points))return;
 const values=[],seen=new Set(),scratch=new Uint8Array(4);
 try{
  for(const [x,y]of points){
   const px=Math.floor(w*x),py=Math.floor(h*y),i=py*w+px;
   if(seen.has(i))return;seen.add(i);
   let rgb;
   if(gl){scratch.fill(0);gl.readPixels(px,h-1-py,1,1,gl.RGBA,gl.UNSIGNED_BYTE,scratch);rgb=scratch;}
   else rgb=softwareFrame?.image?.data?.subarray(4*i,4*i+4);
   if(!rgb?.[3])return;
   values.push(.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]);
  }
 }catch{return;}
 const viewKey=[w,h,setting.revision,...[...eye,player.yaw,player.pitch,zoom,daylight,explore.worldConsequences.decorativePower].map(n=>Number(n).toFixed(3))].join('|');
 for(const r of galleryLampEvidence.observe({...source,time,viewKey,mode:gl?'webgl':'compatibility',pixels:[values.slice(0,3),values.slice(3)]})){
  const target='lampe:'+source.roomId+':'+r.lampId,minute=Math.floor(life.minute);
  const found=r.outcome==='visible'?godWorkshop.verify({kind:'lumiere',target,proof:'light_pixels',minute}):
    godWorkshop.record({kind:'lumiere',target,venue:'galerie',reason:'no_difference',minute});
  if(found)saveLife();
  if(chatLampObservation?.lampId===r.lampId&&chatLampObservation.stamp===r.stamp){
   toast(r.outcome==='visible'?'Effet mesuré sur la lampe choisie. La lumière voisine est restée stable.':'Le réglage a changé, mais l’image ne confirme pas de différence.');
   chatLampObservation=null;
  }
 }
}
function galleryLampChanged(ctx,before){
 const evidence=galleryLampEvidence.changed(ctx,{before,time:performance.now()/1000});
 godWorkshop.record({kind:'lumiere',target:'lampe:'+ctx.roomId+':'+ctx.lampId,venue:'galerie',reason:'adjusted',minute:Math.floor(life.minute)});
 saveLife();return evidence;
}
function markGalleryAmbientDispute(ctx,expectedCommandId){
 if(!started||!worldSession.owned||life.paused||document.hidden||!explore.escortAuthorized())return null;
 const result=godLighting.dispute({...ctx,expectedCommandId});
 if(!result||!result.changed)return result;
 if(chatAmbientMatches(ctx,result)){
  chatAmbientStatus(chatAmbientTicket,'Vérification contestée : l’effet reste à confirmer.');
  chatAmbientTicket=null;
 }
 godWorkshop.record({kind:'lumiere',target:ctx.roomId,venue:'galerie',reason:'no_difference',minute:Math.floor(life.minute)});
 saveLife();return result;
}
const godLightPanel=textEl('details','','resident-daybook'),godLightRows=textEl('div','');
godLightPanel.append(textEl('summary','Éclairage · Galerie des reflets'),godLightRows);
function showGodLightControls(){
 const source=godLightContext(),local=supportsGodLighting(source),setting=godLighting.setting(source),result=godLighting.read(source);
 const unresolved=local&&godWorkshop.list().some(r=>r.kind==='lumiere'&&r.target===source.roomId&&r.reason==='no_difference'&&r.state==='diagnostic');
 const state=result?.state==='no-effect'||(!result&&unresolved)?'Le réglage a été enregistré, mais l’image n’a pas confirmé l’effet. Sans bouger, choisis un autre niveau pour comparer de nouveau.':result?.state==='verified'?'La variation a été mesurée sur l’image.':result?.state==='contested'?'Effet contesté. Reviens au niveau précédent, garde le même angle et réessaie.':result?.state==='awaiting'?'Commande envoyée. Le circuit n’a pas encore répondu.':result?.state==='applied'?'Réglage appliqué; ferme ce panneau sans bouger pour laisser le jeu vérifier l’image.':'Observe le décor sans bouger avant l’essai. Après avoir choisi un niveau, ferme ce panneau sans bouger pour comparer.';
 godLightRows.replaceChildren(textEl('p',local?'Niveau actuel : '+GOD_LIGHTING_LEVELS[setting.level]+'. '+state:'Entre dans la Galerie des reflets pour atteindre ce circuit.'));
 const energy=godLighting.energyReport();
 if(energy)godLightRows.append(textEl('p','Calibrage · unités fictives : réserve '+energy.before.reserve+' → '+energy.after.reserve+
  ' · éclairage +'+energy.after.lighting+' · chaleur +'+energy.after.heat+
  ' · preuve : hausse mesurée sur l’image.','director-event'));
 if(!local)return;
 for(const [level,label]of GOD_LIGHTING_LEVELS.entries()){
  const button=actionButton(label,()=>{
   const actual=godLightContext();
   const answer=godLighting.request({...actual,expectedRevision:setting.revision,level,permitted:started&&worldSession.owned&&!document.hidden&&!life.paused&&actual.roomId===source.roomId&&explore.escortAuthorized()});
   if(answer.state==='awaiting')toast('Commande envoyée. En attendant, garde la même vue.');
   else if(!answer.ok)toast('La commande ne peut pas s’appliquer ici maintenant.');
   showGodLightControls();
  });
  button.disabled=result?.state==='awaiting';
  godLightRows.append(button);
 }
 if(result&&['applied','verified','no-effect'].includes(result.state))godLightRows.append(actionButton('Je ne vois pas de différence',()=>{
  const actual=godLightContext();
  if(actual.roomId===source.roomId)markGalleryAmbientDispute(actual,result.commandId);
  showGodLightControls();
 }));
}
godLightPanel.addEventListener('toggle',()=>{if(godLightPanel.open)showGodLightControls();});
const lampControls=textEl('details','','resident-daybook'),lampRows=textEl('div','');
lampControls.append(textEl('summary','Deux lampes d’exposition · Galerie des reflets'),lampRows);
function showGalleryLampControls(){
 const ctx=godLightContext();
 lampRows.replaceChildren(textEl('p','Gauche orange, droite bleue. Un essai prend fin si tu quittes la galerie ou recharges. Ferme le panneau pour regarder les deux lampes.'));
 if(!supportsGodLighting(ctx)){lampRows.append(textEl('p','Entre dans la Galerie des reflets pour régler ces lampes.'));return;}
 const permitted=actual=>started&&worldSession.owned&&!document.hidden&&!life.paused&&actual.roomId===ctx.roomId&&explore.escortAuthorized();
 for(const lamp of GALLERY_LAMPS){
  const setting=godLighting.lampSetting({...ctx,lampId:lamp.id});
  const box=textEl('section','','director-event');
  const evidence=galleryLampEvidence.read({...ctx,lampId:lamp.id});
  if(evidence)box.append(textEl('p',({visible:'Effet mesuré sur le panneau; le panneau voisin est resté stable.',unchanged:'L’image ne confirme pas l’effet.',awaiting:'Ferme le panneau et garde les deux plaques en vue.', 'no-reference':'Pas de comparaison valide. Observe les deux plaques avant de réessayer.'})[evidence.outcome]));
  box.append(textEl('strong',lamp.label),textEl('p','Réglage : '+GOD_LIGHTING_LEVELS[setting.level]+(setting.sessionId!==null?' (essai)':'')+' · Préférence : '+GOD_LIGHTING_LEVELS[setting.preference]));
  for(const [level,label] of GOD_LIGHTING_LEVELS.entries())for(const temporary of [false,true]){
   if(temporary&&setting.sessionId!==null)continue;
   const button=actionButton((temporary?'Essayer : ':'Garder : ')+label,()=>{
    const actual=godLightContext();
    const applied=godLighting.setLamp({...actual,lampId:lamp.id,level,expectedRevision:setting.revision,expectedSessionId:setting.sessionId,temporary,permitted:permitted(actual)});
    if(applied)galleryLampChanged({...actual,lampId:lamp.id},setting);
    if(!applied)toast('Le réglage n’a pas changé.');
    showGalleryLampControls();
   });
   button.disabled=temporary?level===setting.preference:level===setting.preference&&setting.sessionId===null;
   box.append(button);
  }
  if(setting.sessionId!==null)box.append(actionButton('Terminer cet essai',()=>{
   const actual=godLightContext();
   if(godLighting.endLampSession({...actual,lampId:lamp.id,sessionId:setting.sessionId,expectedRevision:setting.revision,permitted:permitted(actual)}))galleryLampChanged({...actual,lampId:lamp.id},setting);
   showGalleryLampControls();
  }));
  lampRows.append(box);
 }
}
lampControls.addEventListener('toggle',()=>{if(lampControls.open)showGalleryLampControls();});



const operatorRegister=textEl('details','','resident-daybook'),operatorRegisterRows=textEl('div','');
operatorRegister.append(textEl('summary','Annuaire des services · qui peut agir ?'),operatorRegisterRows);
($('#directorWorks').closest('details')||$('#directorWorks')).after(operatorRegister);
operatorRegister.addEventListener('toggle',()=>{if(operatorRegister.open)renderCapabilityDirectory();});
let activeReferenceModule;
function loadActiveReferences(){return activeReferenceModule??=import('/god-reference-library.js').catch(error=>{activeReferenceModule=null;throw error;});}
function makeActiveReferenceShelf(reader){
 const shelf=textEl('details','','resident-daybook'),results=textEl('div','');
 const field=document.createElement('input');field.type='search';field.maxLength=140;
 field.placeholder='Ex. sauvegarde, cinéma, cabines sanitaires';field.setAttribute('aria-label','Chercher dans les références actives · '+reader);
 results.setAttribute('aria-live','polite');
 const openSource=(d,label)=>{
  const link=textEl('a',label,'hint-button');
  link.href='https://chatgpt.com/library?file_id='+encodeURIComponent(d.id)+'&account_id=personal';
  link.target='_blank';link.rel='noopener noreferrer';return link;
 };
 const catalog=textEl('details','','resident-daybook');
 catalog.append(textEl('summary','Voir les documents actifs'));
 let listed=false;
 catalog.addEventListener('toggle',async()=>{
  if(!catalog.open||listed)return;
  try{
  const {ACTIVE_DOCUMENTS}=await loadActiveReferences();if(!catalog.open||listed)return;
  listed=true;catalog.firstElementChild.textContent=ACTIVE_DOCUMENTS.length+' documents actifs';
  for(const d of ACTIVE_DOCUMENTS){const row=textEl('article','','director-event');row.append(textEl('strong',d.title),textEl('small',d.pages+' p. · révision '+d.version),openSource(d,'Ouvrir le PDF source'));catalog.append(row);}
  }catch{results.replaceChildren(textEl('p','Les références locales ne sont pas disponibles dans cette copie.','muted'));}
 });
 let timer;
 field.addEventListener('input',()=>{
  clearTimeout(timer);
  timer=setTimeout(async()=>{
   const query=field.value.trim();if(!query){results.replaceChildren();return;}
   let searchActiveDocuments;try{({searchActiveDocuments}=await loadActiveReferences());}catch{if(field.value.trim()===query)results.replaceChildren(textEl('p','Les références locales ne sont pas disponibles dans cette copie.','muted'));return;}
   if(field.value.trim()!==query)return;const hits=searchActiveDocuments(query);
   results.replaceChildren(...(hits.length?hits.map(d=>{
    const card=textEl('article','','director-event');
    card.append(textEl('strong',d.title),textEl('small','Page '+d.page+' · révision '+d.version+' · '+(d.scope==='essai-local'?'Essai local, non publié':d.scope==='conception'?'Conception, pas un fait joué':'Référence documentaire')),
     textEl('p',d.excerpt),openSource(d,'Ouvrir le PDF de référence'));
    return card;
   }):[textEl('p','Aucun passage actif ne correspond. Essaie le nom du lieu, de la fonction ou du document.','muted')]));
  },140);
 });
 shelf.append(textEl('summary','Références actives · '+reader),textEl('p','Lecture locale. Un document indique une règle ou une piste; seule la partie prouve ce qui est arrivé. Les archives et les solutions restent séparées.','muted'),field,results,catalog);
 return shelf;
}
const godReferenceBoard=textEl('details','','resident-daybook');
godReferenceBoard.append(textEl('summary','Références de God · PDF et priorité'),textEl('p','Guide court pour trouver vite, dossier détaillé pour les preuves et cahiers complets, Bible pour les habitants.','muted'));
const godKnowledge=textEl('section','','god-knowledge-search'),godKnowledgeRows=textEl('div','');
const godKnowledgeSearch=document.createElement('input');
godKnowledgeSearch.type='search';godKnowledgeSearch.placeholder='Ex. fermeture, XP, Nami ou ARCH-T05';
godKnowledgeSearch.setAttribute('aria-label','Trouver une règle ou la fiche d’un habitant');
godKnowledgeRows.setAttribute('aria-live','polite');
godKnowledge.append(textEl('h3','Trouver une règle ou un habitant'),godKnowledgeSearch,godKnowledgeRows);
const searchGodKnowledge=()=>{
 const query=godKnowledgeSearch.value.trim();
 if(!query){godKnowledgeRows.replaceChildren();return;}
 const normalized=query.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('fr').replace(/[^a-z0-9 -]/g,'');
 const cast=npcs.filter(n=>normalized.length>=2&&n.name.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('fr').startsWith(normalized)).slice(0,6);
 const rows=cast.map(n=>actionButton(n.name+' · ouvrir son dossier',()=>{
  if(directorDialog.open)directorDialog.close();
  agentsDossierSelected=n.id;agentsDossierOpen=true;openAgents();
 }));
 for(const hit of searchGodTopics(query)){
  const card=textEl('article','','director-event');
  card.append(textEl('strong',hit.title),textEl('p',hit.rule),textEl('p','Index rapide · p. '+hit.page+' · Pour le détail, ouvrir le Dossier détaillé ci-dessous.','muted'));rows.push(card);
 }
 const cases=searchGodCases(query);
 const matched=cases.length<=4&&cases.find(r=>normalized.replace(/[^a-z0-9]/g,'')===r.id.toLowerCase().replace(/[^a-z0-9]/g,''));
 if(matched)rows.push(actionButton(matched.id+' · '+matched.title,()=>{
  godCaseSearch.value=matched.id;godCaseFamily.value='';godCaseBoard.open=true;renderGodCases();godCaseSearch.focus();
 }));
 godKnowledgeRows.replaceChildren(...(rows.length?rows:[textEl('p','Aucun résultat. Essaie un nom, un sujet ou un numéro de scénario.','muted')]));
};
godKnowledgeSearch.addEventListener('input',searchGodKnowledge);
godReferenceBoard.append(makeActiveReferenceShelf('God'),godKnowledge);
for(const ref of GOD_REFERENCES){
 const row=textEl('article','','director-event'),source=textEl('a','Ouvrir le PDF dans la bibliothèque','hint-button');
 source.href='https://chatgpt.com/library?file_id='+encodeURIComponent(ref.id)+'&account_id=personal';
 source.target='_blank';source.rel='noopener noreferrer';
 row.append(textEl('strong',ref.title+' · '+ref.pages+' p.'),textEl('p',ref.use),source);godReferenceBoard.append(row);
}
const godCaseBoard=textEl('details','','resident-daybook'),godCaseResults=textEl('ul',''),godCaseCount=textEl('p','','muted');
const godCaseSearch=document.createElement('input'),godCaseFamily=document.createElement('select');
godCaseSearch.type='search';godCaseSearch.placeholder='Ex. INV10, cinéma, ARCH-T36';godCaseSearch.setAttribute('aria-label','Rechercher un scénario du Grand Cahier');
godCaseFamily.setAttribute('aria-label','Famille de scénarios');
godCaseCount.setAttribute('role','status');
for(const group of ['',...new Set(GOD_CASE_INDEX.map(row=>row.group))]){
 const opt=textEl('option',group||'Toutes les familles');opt.value=group;godCaseFamily.append(opt);
}
function renderGodCases(){
 if(!godCaseBoard.open)return;
 const found=searchGodCases(godCaseSearch.value,godCaseFamily.value);
 godCaseCount.textContent=found.length?found.length+' scénario(s) sur '+GOD_CASE_INDEX.length:'Aucun scénario correspondant.';
 godCaseResults.replaceChildren(...found.map(row=>{
  const li=textEl('li','');
  const receipt=row.review?.state==='partiel'?'Essai partiel':row.review?'Dossier ouvert':'Bilan individuel à établir';
  li.append(textEl('strong',row.id+' · '+row.title),textEl('p',row.group+' · '+receipt,'muted'));
  if(row.review){
   const detail=textEl('details','','god-case-review');
   detail.append(textEl('summary','Voir le bilan de '+row.id),textEl('p','Constat : '+row.review.proof),textEl('p','À vérifier : '+row.review.left,'muted'));
   li.append(detail);
  }
  return li;
 }));
}
godCaseBoard.append(textEl('summary','Index des 118 scénarios du Grand Cahier'),textEl('p','Cherche un dossier par son identifiant. Les constats d’essai et le travail restant sont séparés; un dossier indexé n’est pas un scénario validé.','muted'),godCaseSearch,godCaseFamily,godCaseCount,godCaseResults);
godCaseBoard.addEventListener('toggle',renderGodCases);godCaseSearch.addEventListener('input',renderGodCases);godCaseFamily.addEventListener('change',renderGodCases);
godReferenceBoard.append(godCaseBoard);
operatorRegister.after(godReferenceBoard);
const godJournal=textEl('details','','resident-daybook'),godJournalRows=textEl('div',''),godHistoryStatus=textEl('p','','muted');
const godFilter=document.createElement('select'),godSearch=document.createElement('input');
godFilter.setAttribute('aria-label','État du dossier God');godSearch.type='search';godSearch.placeholder='Référence, habitant ou lieu';godSearch.setAttribute('aria-label','Rechercher dans les dossiers de God');
godHistoryStatus.setAttribute('role','status');
for(const [value,label]of [['','Tous les états'],['diagnostic','À vérifier'],['suspended','En pause'],['cancelled','Annulé'],['verified','Vérifié']]){
 const option=textEl('option',label);option.value=value;godFilter.append(option);
}
let godPinnedRevision=-1,godPinned=[];
const godReasonLabels={
 queue_stalled:'Au moins dix habitants attendent au même seuil et n’avancent pas depuis 24 secondes. Vérifier le passage et les collisions; aucune cause n’est encore prouvée.',
 door_refusal_persisted:'Au moins dix habitants n’avancent plus au seuil depuis 24 secondes et le moteur leur refuse le passage. Vérifier horaire et présence avant de toucher à la porte.',
 food_no_staple:'La faim reste élevée chez au moins un quart de la ville depuis huit minutes. À la Cantine, il manque l’ingrédient de base; vérifier la livraison et les autres sources de repas.',
 food_no_water:'La faim persiste dans la ville; la préparation à la Cantine signale un manque d’eau. Ce constat n’explique pas à lui seul la faim du quartier.',
 food_intake_pending:'La faim persiste dans la ville; la Cantine attend une réception et n’a pas de portions prêtes.',
 food_no_cook:'La faim persiste dans la ville; la Cantine signale qu’aucun cuisinier n’est prêt à préparer le lot.',
 food_no_portions:'La faim persiste dans la ville et la Cantine n’a pas de portions prêtes. Vérifier préparation, livraison, prix et accès.',
 food_cause_unconfirmed:'La faim est élevée chez au moins un quart de la ville depuis huit minutes. Aucune cause commune n’a été confirmée. Vérifier les repas réellement servis et consommés.',
echo_eau_epuisee:'Écho demande à God de rétablir l’approvisionnement. Les deux réserves d’eau ont été mesurées à zéro; aucune panne de pompe n’est affirmée.',exhibit_pickup_detour:'God a proposé un détour praticable vers Rémy. La récupération de la copie reste à confirmer.',exhibit_delivery_detour:'God a proposé un détour praticable vers Noor. La remise de la copie reste à confirmer.',exhibit_pickup_wait:'Rémy est disponible depuis 15 minutes de jeu, mais la copie n’a pas encore été récupérée pour le Virage.',exhibit_delivery_wait:'Noor est disponible depuis 15 minutes de jeu, mais la copie ne lui a pas encore été remise.',event_album_missing:'L’image d’événement demandée n’a pas encore été ouverte dans le catalogue de la Mnémothèque.',scene_unconfirmed_item:'Un échange voulait annoncer une trouvaille sans preuve. Cette réplique n’a pas été prononcée.',unconfirmed_item:'Une réponse a affirmé une trouvaille sans preuve du jeu. Elle a été corrigée.',denied_public_exchange:'Une réponse a contredit une parole publique du même habitant. Elle a été corrigée.',precise_question_unanswered:'La réponse reporte la question sans donner le détail demandé. Le constat ne contient ni question ni réplique, et une réponse reçue ne suffit pas à le fermer.',repeated_reply:'Le service a répété une réplique déjà prononcée. Cette réponse n’a pas été ajoutée et la question reste ouverte.',timeout:'Le délai de réponse est dépassé.',html:'Le service a renvoyé une page web au lieu de la réponse du jeu.',invalid:'Le format de la réponse du service était inutilisable.',offline:'La connexion a été interrompue.',server:'Le service de dialogue a refusé ou n’a pas terminé la demande.',
 occupied:'Les places vues étaient prises.',blocked:'Le chemin vers la place était bloqué.',unsupported:'Aucune assise utilisable n’a été trouvée.',approach:'Une place a été repérée plus loin.',ready:'Une place est prête à être essayée.',programme:'Le programme est ouvert, mais l’image n’est pas encore vérifiée.',waiting:'La projection reste en attente.',black:'L’image n’est pas visible sur le grand écran.',missing_inventory_item:'Exemplaire absent du catalogue et de la réserve. Revoir le suivi de fabrication ou de livraison; aucun objet n’a été attribué.',external_autoplay_reported:'Démarrage non observé. Le lecteur propose un clic sur Lecture; cela ne prouve pas la lecture.',external_media_reported:'La joueuse signale un refus du lecteur externe; la cause n’a pas été lue automatiquement.',external_placement:'Le lecteur externe ne peut pas être utilisé depuis cette vue.',external_loading:'Le lecteur externe est encore en train de charger.',external_unverified:'Le lecteur est accessible, mais son image n’a pas été confirmée.',adjusted:'Le circuit de la galerie a reçu un nouveau niveau.',no_difference:'Le changement d’éclairage n’a pas été confirmé sur l’image.',traffic_stall:'Un habitant en route ne progressait plus malgré un trajet actif.',absent:'La commande attendue n’est pas présente sur cette machine.',no_effect:'La commande a répondu, mais la machine n’a pas confirmé l’effet attendu.',activity_reported:'Signalement : l’habitante semblait immobile dans la rue et a décrit une manipulation non observée.',activity_unverified:'Un geste mentionné ne correspondait à aucune action visible confirmée.',
 dispatch_relay:'Un habitant a laissé une demande au service du poste.',dispatch_relay_forwarded:'L’accueil a récupéré le message. Le suivi de la rencontre appartient au poste.',dispatch_relay_expired:'Le poste n’a pas pu récupérer le message avant la fin du délai.',dispatch_waiting:'L’accueil a demandé un agent, mais aucun n’est libre pour le moment.',dispatch_enroute:'Un agent de quartier était libre et a reçu la demande.',dispatch_present:'L’arrivée au poste est confirmée; le contact ne l’est pas encore.',dispatch_expired:'La demande a expiré; personne n’a été annoncé sans preuve.',dispatch_access:'La demande a été orientée vers le vrai accueil du poste, pas vers une intervention inventée.',
 guide_started:'Un trajet accompagné a réellement été accepté.',guide_blocked:'Le guide n’a pas trouvé de passage dégagé.',guide_interrupted:'Le guide ou la joueuse n’a pas pu poursuivre. Le trajet reste non confirmé.',
 cap_observed:'Une demande d’évolution attend une première vérification.',cap_no_builder:'Aucun atelier automatique n’est raccordé. Le dossier est exportable pour un essai isolé; rien n’est encore activé.',cap_waiting:'L’atelier doit être repris avant qu’un nouveau résultat puisse être accepté.',cap_delegated:'Un mandat de vérification a été confié à l’atelier.',cap_test_failed:'L’atelier a signalé un échec aux tests.',cap_tested:'Les tests sont confirmés; le changement n’est pas encore actif.',cap_active:'Le changement est actif, mais seul un essai en jeu peut confirmer son effet.',
 projection_requested:'Projection demandée ou disponible au pupitre; elle n’a pas encore été observée.',projection_planned:'Le dossier de la séance confirme sa préparation; pas encore d’image vérifiée.',projection_unproven:'Une réplique a annoncé un lancement sans preuve du jeu. La réponse a été corrigée.'};
const godNames={circulation:'File bloquée · seuil public',nutrition:'Faim persistante · quartier',approvisionnement:'Demande d’Écho · Eau',mediasuivi:'Suivi de la copie d’exposition',catalogue:'Contenu promis mais absent',coherence:'Cohérence des souvenirs',capacite:'Capacité à construire',dialogue:'Dialogue',assise:'Assise',cinema:'Projection',lumiere:'Éclairage',trajet:'Déplacement',escorte:'Accompagnement',dispatch:'Demande à un agent',machine:'Machine',activite:'Action d’un habitant',promesse:'Promesse de projection',
 unverified_frame:'La lecture ou la mire n’a pas fourni de preuve d’image dans la salle.'};
const godEvidence={flow_reobserved:'Passage réellement réobservé.',meal_access_reobserved:'Repas et accès réellement réobservés.',water_stock_real:'Une nouvelle mesure confirme le retour d’eau traitée dans la réserve. Cela ne confirme pas chaque robinet.',exhibit_handoff:'La remise de la bonne copie entre les deux habitants a eu lieu. Cette étape ne confirme pas l’affichage au mur.',event_album_visible:'Un album réel a été ouvert et ses images ont été confirmées dans le lieu.',coherent_reply:'La réplique contradictoire n’a pas été prononcée telle quelle. Aucune trouvaille n’est confirmée.',capacity_effect_seen:'Le moteur a confirmé l’effet dans la scène du dossier.',reply_json:'Une réponse valide du service a été reçue pour cet habitant. Cela ne prouve pas à lui seul que chaque réponse est juste.',seat_pose:'La position assise est confirmée sur le bon siège.',screen_frames:'Le moteur a observé des images qui changent sur le bon écran.',light_pixels:'Le moteur a mesuré une variation de lumière sur une vue comparable.',patrol_contact:'Cindy a ouvert la conversation avec l’agent présent au Poste de quartier.',guide_arrival:'Le guide et Cindy sont arrivés ensemble dans le bon lieu.',moved_same_goal:'L’habitant a repris un déplacement mesurable sans changer de destination.',machine_effect:'L’effet attendu a été confirmé sur la machine liée à la demande.',activity_seen:'Le même habitant a réalisé son geste auprès du bon objet dans la scène.',projection_frames:'Le jeu a vu des images changer sur le grand écran, pour cette salle et ce film.'};
function attachCandidateReport(card,target){
 const input=document.createElement('input'),archive=document.createElement('input');
 input.type='file';input.accept='.json,application/json';input.hidden=true;
 archive.type='file';archive.accept='.tar.gz,.gz,application/gzip';archive.hidden=true;
 const feedback=textEl('p','','muted');feedback.setAttribute('role','status');
 const checkArchive=actionButton('Comparer le paquet local',()=>archive.click());checkArchive.hidden=true;
 let sequence=0,reportText=null;
 input.onchange=async()=>{
  const file=input.files?.[0];input.value='';if(!file)return;
  const turn=++sequence;checkArchive.hidden=true;reportText=null;
  let info=null,raw=null;
  try{if(file.size<=2048){raw=await file.text();info=inspectGodCandidateReport(godCapabilityWork,target,raw);}}catch{}
  if(turn!==sequence)return;
  if(!info){feedback.textContent='Rapport non reconnu ou lié à un autre chantier. Aucun changement appliqué.';return;}
  const label={build_failed:'Compilation signalée en échec.',bundle_failed:'Le paquet compilé n’a pas répondu correctement dans l’essai isolé.',tests_failed:'Tests signalés en échec.',checks_reported:'Compilation et tests signalés réussis.'}[info.status];
  feedback.textContent='Rapport local non attesté · '+label+(info.bundle==='passed'?' Le paquet a répondu aux contrôles locaux.':'')+(info.candidateRelease===info.baseRelease&&info.baseRelease?' La répétition a recompilé la version de départ, sans nouvelle capacité.':info.candidateRelease?' Version du paquet : '+info.candidateRelease+'.':'')+(info.plan==='external-player-retry'?' Variante : relance manuelle du lecteur, sans preuve d’image.':'')+(info.plan==='avenue-prism-art'?' Variante : balise Prismatique dessinée pour la version d’essai.':'')+(info.rehearsedSwitch==='isolated-round-trip'?' Aller-retour testé sur une partie d’essai.':'')+(info.softwareCheck==='wall-render-compared'?' Le rapport indique une comparaison du mur en rendu logiciel, hors partie.':'')+' Rien n’a été activé et le chantier reste ouvert.';
  if(info.artifactDigest){reportText=raw;checkArchive.hidden=false;}
 };
 archive.onchange=async()=>{
  const file=archive.files?.[0];archive.value='';if(!file||!reportText)return;
  const turn=++sequence,raw=reportText,info=inspectGodCandidateReport(godCapabilityWork,target,raw);
  if(!info?.artifactDigest){checkArchive.hidden=true;feedback.textContent='Ce rapport ne correspond plus au chantier courant.';return;}
  const ok=await inspectGodArtifactContents(info,file);
  if(turn!==sequence)return;
  if(!inspectGodCandidateReport(godCapabilityWork,target,raw)){checkArchive.hidden=true;feedback.textContent='Ce rapport ne correspond plus au chantier courant.';return;}
  feedback.textContent=ok?'Le paquet correspond au rapport local, y compris le programme à l’intérieur. Rien n’a été publié ni activé.':'Le paquet ne correspond pas au rapport local ou n’a pas pu être lu. Aucun changement appliqué.';
 };
 card.append(actionButton('Lire un rapport d’essai local',()=>input.click()),input,checkArchive,archive,feedback);
}
function addLocalGodWorkshopButton(card,target){
 // Only the opt-in developer loopback serves this protocol. Published and
 // normal Windows copies have no access, and the session key is never saved.
 if(!qaMode||location.protocol!=='http:'||location.hostname!=='127.0.0.1'||location.port!=='5183')return;
 const feedback=textEl('p','','muted');feedback.setAttribute('role','status');
 const root='/__god-workshop/';
 const roleMessages=new Map([
  ['role-schema','Le profil proposé ne correspond pas au rôle prévu.'],
  ['tool-unavailable','L’outil requis n’est pas disponible dans cet atelier.'],
  ['role-permission','L’atelier n’autorise pas ce rôle à lancer l’essai.']
 ]);
 const previewTools=textEl('div','','god-preview-tools');
 const button=actionButton('Construire un essai local',async()=>{
  if(button.disabled)return;
  const job=exportGodCapabilityTask(godCapabilityWork,target);
  if(!job){feedback.textContent='Le dossier n’est plus actif.';return;}
  previewTools.replaceChildren();
  button.disabled=true;feedback.textContent='Vérification de l’atelier local…';
  const current=()=>card.isConnected&&JSON.stringify(exportGodCapabilityTask(godCapabilityWork,target))===JSON.stringify(job);
  const stillCurrent=()=>{
   if(current())return true;
   if(card.isConnected){
    previewTools.replaceChildren();
    feedback.textContent='Ce mandat ne correspond plus à cette partie. Rien n’a été activé.';
   }
   return false;
  };
  try{
   const read=await fetch(root+'status',{cache:'no-store'});
   if(!read.ok)throw Error('scope');
   const info=await read.json();
   if(!stillCurrent())return;
   if(info.release!==job.baseRelease||!(/^[a-f0-9]{48}$/).test(info.session))throw Error('scope');
   const headers={'x-god-local-session':info.session};
   const send=await fetch(root+'mandates',{method:'POST',headers:{...headers,'content-type':'application/json'},body:JSON.stringify(job)});
   const accepted=await send.json();
   if(!stillCurrent())return;
   if(!send.ok){
    const message=roleMessages.get(accepted.reason);
    if(!message)throw Error('scope');
    feedback.textContent=message+' Rien n’a été activé.';return;
   }
   const ticket=accepted.job;
   if(!/^[a-f0-9]{64}$/.test(ticket?.id))throw Error('scope');
   feedback.textContent='Dossier envoyé. L’atelier construit et teste une copie séparée.';
   for(let i=0;i<90;i++){
    if(!stillCurrent())return;
    const reply=await fetch(root+'mandates/'+ticket.id,{headers,cache:'no-store'});
    if(!reply.ok)throw Error('scope');
    const state=(await reply.json()).job;
    if(!stillCurrent())return;
    if(state?.status==='ready'){
     const report=state.report;
     const plan=job.capability==='avenue-art-trial'?'avenue-prism-art':job.capability==='external-screen-proof'?'external-player-retry':null;
     const flag=plan==='avenue-prism-art'?'artTrial':'cinemaTrial';
     if(!plan||report?.plan!==plan||report.tests!=='passed'||report.activation!=='not-requested'||
       !/^[a-f0-9]{16}$/.test(report.candidateRelease)||report.candidateRelease===job.baseRelease)throw Error('scope');
     if(plan==='avenue-prism-art'&&report.softwareCheck!=='wall-render-compared')throw Error('scope');
     feedback.textContent=(report.softwareCheck==='wall-render-compared'?'Candidat testé : comparaison du mur en rendu logiciel. ':'Candidat testé en local. ')+'Rien n’a été activé; l’effet reste à vérifier dans le jeu.';
     const prepare=actionButton('Préparer l’aperçu du candidat testé',async()=>{
      if(!current())return;
      const trigger=previewTools.firstElementChild;
      if(!trigger||trigger.disabled)return;
      trigger.disabled=true;
      try{
       const res=await fetch(root+'previews/'+ticket.id,{method:'POST',headers,cache:'no-store'});
       if(!res.ok)throw Error('preview');
       const {url,plan:openedPlan,candidateRelease,expiresAt}=await res.json(),now=Date.now();
       if(!current()||openedPlan!==plan||candidateRelease!==report.candidateRelease||
          !Number.isSafeInteger(expiresAt)||expiresAt<=now||expiresAt-now>10*60*1000||
          typeof url!=='string'||!/^http:\/\/127\.0\.0\.1:\d{1,5}\//.test(url))throw Error('preview');
       const parsed=new URL(url);
       if(parsed.hostname!=='127.0.0.1'||!parsed.port||parsed.port===location.port||parsed.pathname!=='/'||
          parsed.search!=='?qa=1&'+flag+'=1'||parsed.hash||parsed.username||parsed.password)throw Error('preview');
       const link=textEl('a','Ouvrir l’aperçu isolé ↗');
       link.href=url;link.target='_blank';link.rel='noopener noreferrer';
       link.onclick=e=>{
        if(!current()){e.preventDefault();return;}
        if(Date.now()<expiresAt)return;
        e.preventDefault();prepare.disabled=false;previewTools.replaceChildren(prepare);
        feedback.textContent='Cet aperçu a expiré. Tu peux rouvrir le même essai testé sans le reconstruire.';
       };
       const stop=actionButton('Arrêter cet aperçu local',async()=>{
        if(!current()||stop.disabled)return;
        stop.disabled=true;
        try{
         const ended=await fetch(root+'previews/'+ticket.id,{method:'DELETE',headers,cache:'no-store'});
         if(!ended.ok&&ended.status!==404)throw Error('preview-close');
         if(!current())return;
         prepare.disabled=false;previewTools.replaceChildren(prepare);
         feedback.textContent='Le lien d’essai est fermé. Tu peux fermer son onglet; ta partie d’origine n’a pas changé.';
        }catch{if(current()){stop.disabled=false;feedback.textContent='Impossible de confirmer la fermeture. Tu peux fermer l’onglet d’essai.';}}
       });
       const comparison=[];
       if(plan==='avenue-prism-art'){
        const compare=textEl('a','Comparer le même mur sans la balise ↗');
        parsed.search='?qa=1&artTrial=0';compare.href=parsed.href;compare.target='_blank';compare.rel='noopener noreferrer';compare.onclick=link.onclick;
        comparison.push(compare);
       }
       previewTools.replaceChildren(link,stop,...comparison,textEl('p','Version d’essai '+candidateRelease+' · expire à '+new Date(expiresAt).toLocaleTimeString('fr-CA',{hour:'2-digit',minute:'2-digit'})+'. Ne change pas ta partie.','muted'));
      }catch{if(current()){trigger.disabled=false;feedback.textContent='Aperçu indisponible. L’essai n’a pas été activé.';}}
     });
     previewTools.replaceChildren(prepare);
     return;
    }
    if(['failed','superseded'].includes(state?.status)){
     feedback.textContent=state.status==='failed'?(roleMessages.get(state.reason)||'L’essai n’a pas passé les contrôles.')+' Rien n’a été activé.':'Un nouveau mandat remplace celui-ci.';return;
    }
    await new Promise(resolve=>setTimeout(resolve,1400));
   }
   if(stillCurrent())feedback.textContent='Toujours en attente. Réessaie pour relire le même mandat, sans le dupliquer.';
  }catch{if(stillCurrent())feedback.textContent='Atelier indisponible pour cette version. Rien n’a été activé.';}
  finally{button.disabled=false;}
 });
 card.append(button,feedback,previewTools);
}
function refreshGodJournal(pin=false){
 if(pin){godPinned=godWorkshop.list();godPinnedRevision=godWorkshop.revision;}
 const capabilityTasks=godCapabilityWork.tasks();
 const oldCapability=new Set(capabilityTasks.filter(t=>t.stale).map(t=>t.target));
 const search=godSearch.value.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{M}/gu,'');
 const missions=godTeam.view(),proofs=[...missions.missions,...missions.history];
 const cards=godPinned.map(r=>({r,verifiedBy:verifiedGodMissionFor(r,proofs)?.label})).filter(({r,verifiedBy})=>(!godFilter.value||godFilter.value===r.state)&&
  [godCaseReference(r),godNames[r.kind],godReasonLabels[r.reason],verifiedBy,life.get(r.target.split(':')[0])?.name,r.venue&&placeNameLife(r.venue)].join(' ').toLocaleLowerCase('fr').normalize('NFD').replace(/\p{M}/gu,'').includes(search)).map(({r,verifiedBy})=>{
  const cinemaFilm=r.kind==='cinema'?cinemaProgram.view().find(f=>r.target.endsWith(':'+f.id)):null;
  const heading=godNames[r.kind]+(['dialogue','coherence','trajet','activite','promesse','escorte','dispatch','mediasuivi'].includes(r.kind)?' · '+(life.get(r.target.split(':')[0])?.name||r.target):r.venue?' · '+placeNameLife(r.venue):'');
  const card=textEl('article','','director-event'),reference=godCaseReference(r);
  const stateLabel=oldCapability.has(r.target)?'Version ou partie précédente':r.kind==='promesse'&&r.state==='verified'?'Terminée · image vérifiée':
   ({diagnostic:'À vérifier',suspended:'En pause',cancelled:'Suivi annulé',verified:'Vérifié'})[r.state];
  const autoProjector=r.kind==='cinema'&&r.target==='projecteur-auto:cinema';
  const workshopLamp=r.kind==='machine'&&r.target.startsWith('atelier:repair_lamp:start:');
  const lampPixelsReport=r.kind==='lumiere'&&r.target.startsWith('temoin:');
  card.append(textEl('strong',autoProjector?'Projecteur automatique · Cinéma des lucarnes':heading+(cinemaFilm?' · '+cinemaFilm.title:'')),textEl('p',autoProjector?
   r.proof?'La séance préparée par le projecteur, sans opérateur, a été visible sur le grand écran.':'Le projecteur a préparé une séance sans opérateur. L’image réelle reste à vérifier.':r.kind==='promesse'&&r.state==='verified'?'Le lancement a été confirmé sur le grand écran.':lampPixelsReport?'Mesure du témoin de la lampe de l’atelier.':godReasonLabels[r.reason]),
   textEl('small',stateLabel+' · Jour '+worldDay(r.last)+' · '+formatWorldTime(r.last)+' · '+(r.kind==='capacite'?'mandat '+r.count:r.count+' signalement(s)')));
  card.append(textEl('p',lampPixelsReport?(r.proof?'Le témoin de la lampe a changé sur des images de la même vue.':'Le témoin n’a pas changé sur les images comparées. Sans la vue d’avant, une simple revérification du modèle ne clôt pas ce constat.') : workshopLamp?(r.proof?'Le témoin de la lampe est présent dans le modèle 3D de l’atelier. L’image à l’écran n’a pas été mesurée.':'Revenir à la lampe de l’atelier et vérifier son témoin, sans reprendre la réparation.') : r.proof?godEvidence[r.proof]:r.kind==='dialogue'?'Prochaine vérification : recevoir une nouvelle réponse du service. Le repli local garde le jeu utilisable.':
   r.kind==='coherence'?'Prochaine vérification : observer un nouvel échange du même habitant dans le même lieu et vérifier ce qu’il affirme. Aucune réparation n’est confirmée.':r.kind==='mediasuivi'?'Le lieu et les horaires restent les mêmes. Seule une remise réelle termine cette étape.':r.kind==='catalogue'?'Ce dossier reste ouvert : vérifier un véritable album dans le catalogue avant de l’annoncer.':r.kind==='capacite'?'La projection native n’est pas une preuve pour le lecteur externe. Ce chantier reste ouvert tant qu’un nouvel outil n’a pas été testé.':r.kind==='activite'?'Prochaine vérification : observer le déplacement ou le geste auprès d’un objet existant. L’histoire racontée seule ne suffit pas.':r.kind==='machine'?'Prochaine vérification : reproduire la commande et constater son effet sur cet appareil.':r.kind==='trajet'?'Prochaine vérification : voir si l’habitant reprend sa route vers la même destination.':r.kind==='assise'?'Prochaine vérification : s’asseoir réellement sur la place.':r.kind==='lumiere'?'Prochaine vérification : comparer la même vue de la galerie, avant et après.':'Prochaine vérification : observer une image qui change dans la salle.', 'muted'));
  const detail=textEl('details','','resident-daybook');
  detail.append(textEl('summary','Référence et constat'),textEl('p','Référence : '+reference),
   textEl('p','Ouvert : jour '+worldDay(r.first)+' à '+formatWorldTime(r.first)+' · Dernier constat : jour '+worldDay(r.last)+' à '+formatWorldTime(r.last)+'.'),
   textEl('p',r.proof?'Une preuve de type « '+r.proof+' » est conservée dans la partie.':'Aucune preuve du résultat n’est conservée pour cet état.','muted'),
   actionButton('Télécharger le constat actuel',()=>{
    const receipt=godWorkshop.receipt(reference);
    if(!receipt){toast('Ce dossier n’est plus conservé dans cette partie.');refreshGodJournal(true);return;}
    downloadGameMedia(new Blob([JSON.stringify(receipt,null,2)+'\n'],{type:'application/json'}),'Neon-Horizon-constat-God.json');
   }));
  if(r.signals?.length){
   const labels={joueuse:'Cindy · écran signalé',lecteur:'Lecteur · image non confirmée',mire:'Mire · test non concluant'};
   for(const signal of r.signals)detail.append(textEl('p',labels[signal.observer]+' · essai '+signal.attempt+' · '+formatWorldTime(signal.minute),'muted'));
  }
  if(verifiedBy)card.append(textEl('small','Vérifié par : '+verifiedBy));
  card.append(detail);
  const reuseAllowed=()=>!r.target.endsWith(':external-screen-proof')||godWorkshop.list().some(row=>
   row.kind==='cinema'&&row.target==='external-reader:'+(gameRelease||'local')&&row.state==='diagnostic'&&row.reason==='external_unverified');
  const handoff=r.kind==='capacite'&&reuseAllowed()?exportGodCapabilityTask(godCapabilityWork,r.target):null;
  if(handoff)card.append(actionButton('Télécharger le dossier pour l’atelier',()=>{
   const current=reuseAllowed()?exportGodCapabilityTask(godCapabilityWork,r.target):null;
   if(!current){refreshGodJournal(true);return;}
   const file=new Blob([JSON.stringify(current,null,2)+'\n'],{type:'application/json'});
   downloadGameMedia(file,'Neon-Horizon-dossier-God.json');
  }),textEl('small','Ce fichier ne lance pas de construction et ne contient ni lien vidéo ni conversation.'));
  if(handoff){addLocalGodWorkshopButton(card,r.target);attachCandidateReport(card,r.target);}
  const plan=capabilityTasks.find(t=>t.target===r.target&&t.canReplan&&t.count===r.count);
  if(plan&&reuseAllowed())card.append(actionButton('Reprendre sur cette version',()=>{
   if(!reuseAllowed()){toast('Le dernier constat du lecteur ne correspond plus à cet essai.');refreshGodJournal(true);return;}
   const fresh=godCapabilityWork.replan({capability:plan.capability,ticket:{target:plan.target,generation:plan.count}});
   if(!fresh){toast('Ce dossier ne peut plus être repris ici.');refreshGodJournal(true);return;}
   godCapabilityWork.advance({capability:plan.capability,ticket:fresh,step:'delegate'});
   saveLife();refreshGodJournal(true);
  }),textEl('small','Le problème est repris, pas les anciens essais ni leur autorisation.'));

  if(r.kind==='capacite'&&!oldCapability.has(r.target)){
   const actions=r.state==='diagnostic'?[['interrupt','Suspendre le chantier']]:r.state==='suspended'?[['resume','Reprendre le chantier']]:[];
   for(const [action,label] of actions)card.append(actionButton(label,()=>{
    const current=action==='resume'&&!reuseAllowed()?null:godCapabilityWork.tasks().find(t=>t.target===r.target&&!t.stale&&t.count===r.count);
    if(!current||!godCapabilityWork.control({capability:current.capability,ticket:{target:current.target,generation:current.count},action})){
     refreshGodJournal(true);toast('Ouvre la partie active pour modifier ce suivi.');return;
    }
    saveLife();refreshGodJournal(true);
   }));
  }
  const available=['capacite','mediasuivi'].includes(r.kind)||r.state==='verified'?[]:r.state==='cancelled'?[['resume','Réactiver le suivi']]:r.state==='suspended'?[['resume','Reprendre'],['cancel','Annuler le suivi']]:[['pause','Mettre le suivi en pause'],['cancel','Annuler le suivi']];
  for(const [action,label] of available)card.append(actionButton(label,()=>{
   if(!started||!worldSession.owned||life.paused){toast('Reprends la partie active pour modifier ce suivi.');return;}
   const result=godWorkshop.control({kind:r.kind,target:r.target,action,minute:Math.floor(life.minute),expected:r});
   if(result){
    if(action!=='resume'){
     const activeMission=godTeam.view().missions.find(m=>m.id===godMissionRequest?.id&&m.kind===r.kind&&m.target===r.target&&m.first===r.first);
     if(activeMission)stopGodMission(activeMission.id);
    }
    godTeam.observe(Math.floor(life.minute));saveLife();
    if(action==='cancel')toast('Suivi arrêté. Les actions déjà réalisées ne sont pas annulées.');
   }
   else toast('Le dossier a changé. Relis le dernier constat avant de décider.');
   refreshGodJournal(true);
  }));
  return card;
 });
 const y=directorDialog.scrollTop;godJournalRows.replaceChildren(...(cards.length?cards:[textEl('p','Aucun dossier correspondant.','muted')]));directorDialog.scrollTop=y;
 godHistoryStatus.textContent=godPinnedRevision!==godWorkshop.revision?'Nouveaux éléments. Actualise la liste quand tu as fini de lire.':'Cette vue reste fixe pendant ta lecture.';
}
godFilter.onchange=godSearch.oninput=()=>refreshGodJournal();
let godMissionRequest=null;
function stopGodMission(onlyFor){if(!onlyFor||godMissionRequest?.id===onlyFor)godMissionRequest?.controller.abort();}
function renderEchoPrivateReceipt(role,host){
 const r=echoLiaison.privateView(role);
 const label=role==='god'?{refuge:'Orienter vers le Refuge',réseau:'Indiquer les points ouverts',à_recontrôler:'Ne pas confirmer le réseau; vérifier à nouveau'}[r?.verdict]
  :{traitement:'Eau brute présente; réserve traitée vide',reserve_vide:'Réserves brute et traitée vides',disponible:'Eau traitée en réserve'}[r?.finding];
 const info=r?'Écho · '+r.id+' · '+formatWorldTime(r.minute)+' · '+(label||r.status):'Aucune demande récente d’Écho dans cette partie.';
 if(host.textContent!==info)host.textContent=info;
}
const godEchoPrivate=textEl('p','','muted'),godEquipmentPrivate=textEl('p','','muted');
const godTeamPanel=document.createElement('details'),godTeamList=document.createElement('div');
godTeamPanel.append(textEl('summary','Angels · Missions'),actionButton('Actualiser les missions',renderGodTeam),godTeamList);
godTeamPanel.addEventListener('toggle',()=>{if(godTeamPanel.open)renderGodTeam();});
function renderGodTeam(){
 const {agents,missions}=godTeam.view(),states={queued:'En file',awaiting:'Attend une preuve du jeu',verified:'Preuve confirmée',suspended:'En pause',cancelled:'Annulée',obsolete:'Suivi devenu non valide'};
 godTeamList.replaceChildren(textEl('p',agents.length?'God garde ses Angels disponibles entre les missions. Les Angels observateurs lisent le jeu, sans modifier la ville.':'Aucun Angel n’a encore reçu de mission.'));
 const echoPrivate=textEl('p','','muted');renderEchoPrivateReceipt('angel',echoPrivate);godTeamList.append(echoPrivate);
 if(lastExhibitCanvas){
  const v=lastExhibitCanvas;
  godTeamList.append(textEl('p','Image du Virage · '+v.title+' · '+(v.result==='pixels'?'Image lue dans le panneau d’exposition':'Image absente ou illisible dans le panneau')+
   ' · '+formatWorldTime(v.minute)+' (partie en cours).','muted'));
 }
 for(const a of agents){
  const carnet=document.createElement('details');
  carnet.append(textEl('summary',a.label+' · '+(a.status==='incompatible'?'version incompatible':a.status==='veille'?'en veille':'en mission')+' · Carnet'),
   textEl('p',a.observed+' dossier(s), '+a.closed+' preuve(s) confirmée(s).','muted'));
  carnet.addEventListener('toggle',()=>{
   if(!carnet.open||carnet.children.length>2)return;
   const profile=godTeam.recall(a.id);if(!profile)return;
   carnet.append(textEl('p',profile.procedure||'Ce carnet est conservé. Cette copie du jeu ne connaît pas sa version et ne lancera aucune mission pour cet Angel.'),
    textEl('small','Profil v'+profile.profileVersion+' · Procédure v'+profile.procedureVersion+' · Lecture seule.','muted'));
   for(const {kind,proof} of profile.checks)carnet.append(textEl('p',(godNames[kind]||kind)+' : '+godEvidence[proof],'muted'));
   if(!profile.proofs.length)carnet.append(textEl('p','Aucune preuve confirmée pour ce carnet.','muted'));
   for(const p of profile.proofs)carnet.append(textEl('p',godEvidence[p.proof]+' · '+formatWorldTime(p.minute)+' · cycle '+p.cycle+' · '+p.release,'muted'));
  });
  godTeamList.append(carnet);
 }
 for(const m of missions.slice(0,16)){
  const card=textEl('article','','director-event');
  card.append(textEl('strong',(godNames[m.kind]||m.kind)+' · '+m.label),
   textEl('p',godReasonLabels[m.reason]||m.reason),
   textEl('small',states[m.state]+' · '+formatWorldTime(m.minute)+' · '+m.release),
   textEl('p',m.proof?godEvidence[m.proof]:'Aucun résultat confirmé pour cette mission.','muted'));
  const analysis=m.analysis?.signal===m.signal?m.analysis:null;
  if(analysis)card.append(textEl('p','Hypothèse OpenAI · '+analysis.note),
   textEl('small','Ne confirme ni réparation ni résultat.'));
  if(['queued','awaiting'].includes(m.state)){
   if(m.analysisRevoked){
    card.append(textEl('p','Analyse OpenAI désactivée pour cette mission. Le contrôle dans le jeu continue.','muted'),
     actionButton('Réautoriser cette analyse',()=>{if(godTeam.controlAnalysis(m.id,'allow'))renderGodTeam();}));
   }else{
    if(!analysis){
     const feedback=textEl('p','','muted');
     const analyze=actionButton('Analyser cette mission avec OpenAI',()=>askGodMission(m,analyze,feedback));
     card.append(analyze,feedback);
    }
    card.append(actionButton('Désactiver OpenAI pour cette mission',()=>{
     if(!godTeam.controlAnalysis(m.id,'revoke'))return;
     stopGodMission(m.id);renderGodTeam();
    }));
   }
  }
  godTeamList.append(card);
 }
}
function dossierForGodTarget(target,minute){
 if(typeof target!=='string')return null;
 const matched=target.split(':')[0];
 return life.get(matched)?residentDossiers.missionSummary(matched,minute):null;
}
async function askGodMission(m,button,feedback){
 if(button.disabled)return;
 const ticket=godTeam.startAnalysis(m.id,Math.floor(life.minute));
 if(!ticket){feedback.textContent='Mission indisponible. Reprends la partie ou actualise la liste.';return;}
 const controller=new AbortController();godMissionRequest={id:m.id,controller};button.disabled=true;
 try{
  if(!await directAPIPermit('god')){feedback.textContent=providerSpendGate.status('god')?providerSpendLine:'OpenAI n’est pas disponible.';return;}
  if(!started||!worldSession.owned||life.paused||document.hidden||controller.signal.aborted)return;
  const minute=Math.floor(life.minute);
  if(!godTeam.analysisCurrent(ticket,minute)){feedback.textContent='Le dossier a changé. Aucune analyse n’a été envoyée.';return;}
  feedback.textContent='God examine le dossier…';
  const dossier=dossierForGodTarget(ticket.mission.target,minute);
  const r=await fetch('/api/god',{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({
   residents:npcs.length,minute,seatCases:Math.min(100,assistanceCases.list().length),paused:false,
   mission:ticket.mission,...(dossier?{dossier}:{})})});
  noteProviderUsage('god',r);
  const data=await r.json();
  if(!controller.signal.aborted&&r.ok&&data.mode==='openai'&&godTeam.finishAnalysis(ticket,{note:data.advice,next:data.next,minute:Math.floor(life.minute)})){
   renderGodTeam();return;
  }
  feedback.textContent=r.ok?'Le dossier a changé ou l’analyse n’est plus applicable.':'God n’a pas obtenu d’analyse. Le dossier reste ouvert.';
 }catch{feedback.textContent='Analyse indisponible. Rien n’a changé dans le jeu.';}
 finally{if(godMissionRequest?.controller===controller)godMissionRequest=null;godTeam.releaseAnalysis(ticket);button.disabled=false;}
}
const godArtRequest=actionButton('Préparer une création : balise Prismatique',()=>{
 const task=queueAvenueArtTrial(godCapabilityWork,{active:started&&worldSession.owned&&!life.paused&&!document.hidden});
 if(!task){toast('Reprends ta partie pour préparer cette création.');return;}
 saveLife();godFilter.value='';godSearch.value=godCaseReference({kind:'capacite',target:task.target});
 refreshGodJournal(true);
});
godJournal.append(textEl('summary','God · Chantiers et historique'),godEchoPrivate,godEquipmentPrivate,godTeamPanel,godArtRequest,godSearch,godFilter,actionButton('Actualiser les dossiers',()=>refreshGodJournal(true)),godHistoryStatus,godJournalRows);
godJournal.addEventListener('toggle',()=>{if(godJournal.open)refreshGodJournal(true);});
const godBeliefPanel=textEl('details','','resident-daybook'),godBeliefRows=textEl('div','');
function showGodBeliefs(){
 const wishes=residentBeliefs.godView().sort((a,b)=>b.minute-a.minute),rows=wishes.slice(0,14);
 const labels={resources:'budget insuffisant',stock:'matériel indisponible',permission:'autorisation manquante',skills:'compétence manquante'};
 godBeliefRows.replaceChildren(textEl('p','God évalue les conditions. Un souhait n’est pas une commande ; un résultat n’est reconnu que si le projet a eu lieu. Ces pensées ne sont pas partagées aux autres habitants.','muted'));
 if(!rows.length)godBeliefRows.append(textEl('p','Pas encore de souhait noté. Il faut un moment calme et un projet personnel.','muted'));
 const practices=residentBeliefs.practiceGodView().sort((a,b)=>b.last-a.last).slice(0,6);
 if(practices.length)godBeliefRows.append(textEl('h3','Pratiques vécues, sans récompense automatique'));
 for(const r of practices){
  const name=life.get(r.residentId)?.name||'Habitant';
  const status=wishes.find(wish=>wish.residentId===r.residentId);
  const deferred=status&&Object.hasOwn(status,'stockSeenMinute')&&status.stockSeenMinute===null;
  godBeliefRows.append(textEl('p',name+' · '+r.practice+' · '+r.count+' séance'+(r.count>1?'s':'')+
   ' · '+r.conviction+' · '+r.again+(deferred?' · Souhait toujours différé, article en rupture.':''),'director-event'));
 }
 const effects=personalInitiatives.causalView().slice(0,5);
 if(effects.length)godBeliefRows.append(textEl('h3','Conseils et conséquences observées'));
 for(const {actorId,cause,transmission,reaction,result} of effects){
  const name=life.get(actorId)?.name||'Habitant';
  const lines=['Cause : '+cause.note,'Conseil transmis par '+transmission.partnerName+' à '+formatWorldTime(transmission.minute)+'.',
   reaction?'Réaction de '+name+' : '+reaction.note:'Aucune réaction observée pour le moment.'];
  if(result)lines.push('Vérifié à '+formatWorldTime(result.minute)+' : '+result.note);
  godBeliefRows.append(textEl('p',lines.join(' '),'director-event'));
 }
 const refusals=residentBeliefs.refusalGodView().sort((a,b)=>b.minute-a.minute).slice(0,6);
 if(refusals.length)godBeliefRows.append(textEl('h3','Visites privées · choix respectés'));
 for(const r of refusals){
  const name=life.get(r.residentId)?.name||'Habitant';
  godBeliefRows.append(textEl('p',formatWorldTime(r.minute)+' · '+name+' · '+(r.kind==='apartment'?'visite à domicile':'visite d’un lieu sur invitation')+
   ' · '+r.outcome+' : '+r.reason+'.','director-event'));
 }
 const shared=residentBeliefs.sharedGodView().sort((a,b)=>b.minute-a.minute).slice(0,6);
 if(shared.length)godBeliefRows.append(textEl('h3','Un même fait, deux interprétations'));
 for(const event of shared){
  const project=LIFE_PROFILES[event.actor]?.goal||'Projet achevé';
  const readings=event.reactions.map(r=>(life.get(r.residentId)?.name||'Habitant')+' : « '+r.interpretation+' »');
  godBeliefRows.append(textEl('p',formatWorldTime(event.minute)+' · '+project+' · '+readings.join(' / '),'director-event'));
 }
 for(const row of rows){
  const label=life.get(row.residentId)?.name||'Habitant';
  const wishName=row.kind==='item'?({lampe:'Lampe de lecture',radio:'Radio de quartier',foulard:'Foulard de fibre recyclée'})[row.target]:
   LIFE_PROFILES[row.target]?.goal||'Projet personnel';
  const verdict=Object.hasOwn(row,'stockSeenMinute')?
   (row.stockSeenMinute===null?'Souhait différé : en attente de stock':'Stock constaté '+formatWorldTime(row.stockSeenMinute)+' · objet non acquis'):
   row.disposition==='possible'?'Conditions réunies':row.disposition==='blocked'?'Bloqué : '+labels[row.blockedBy]:'À évaluer : conditions non confirmées';
  godBeliefRows.append(textEl('p',formatWorldTime(row.minute)+' · '+label+' · '+row.practice+' · '+wishName+' · '+verdict+(row.interpretation?' · Projet vérifié ensuite : « '+row.interpretation+' »':''),'director-event'));
 }
}
const rereadBeliefs=textEl('button','Actualiser les souhaits','small');rereadBeliefs.type='button';rereadBeliefs.addEventListener('click',showGodBeliefs);
godBeliefPanel.append(textEl('summary','God · Souhaits des habitants'),rereadBeliefs,godBeliefRows);
godBeliefPanel.addEventListener('toggle',()=>{if(godBeliefPanel.open)showGodBeliefs();});
operatorRegister.before(godJournal,godLightPanel,lampControls,godBeliefPanel);
function revealGodJournal(){
 // The journal sits inside the optional district details. Opening only the
 // journal leaves it hidden while that enclosing panel is collapsed.
 for(let panel=godJournal;panel;panel=panel.parentElement?.closest('details'))panel.open=true;
}
function openGodWorkshopCase(kind,target){
 closeChat();openDirector();revealGodJournal();godFilter.value='';godSearch.value=godCaseReference({kind,target})||godNames[kind]||'';
 refreshGodJournal(true);godJournal.scrollIntoView({block:'nearest'});
}

const godAiNote=textEl('p','God peut analyser l’état de cette partie avec la même clé que les dialogues. Il peut proposer un réglage de dialogue réversible.','muted');
godAiNote.setAttribute('aria-live','polite');
const godAiButton=actionButton('Analyser les conversations avec OpenAI',askGodAI);
const godAiControls=textEl('div','','panel-actions');
godReferenceBoard.append(godAiButton,godAiNote,godAiControls);
function applyGodDialogueDepth(value){
 if(!['concis','developpe'].includes(value))return;
 dialogueDepth=value;
 try{saveStorage.setItem('neon-horizon-dialogue-depth-v1',value);}catch{}
 godAiControls.replaceChildren(value==='developpe'?actionButton('Revenir aux dialogues concis',()=>applyGodDialogueDepth('concis')):textEl('p','Dialogues concis actifs.','muted'));
 if(value==='developpe')godAiControls.append(textEl('p','Dialogues un peu plus développés actifs pour les questions longues.','muted'));
}
if(dialogueDepth==='developpe')applyGodDialogueDepth(dialogueDepth);
let godGeneralRequest=null;
async function askGodAI(){
 if(godAiButton.disabled)return;
 const controller=new AbortController();godGeneralRequest=controller;godAiButton.disabled=true;
 try{
  if(!await directAPIPermit('god')){godAiNote.textContent=providerSpendGate.status('god')?providerSpendLine:'OpenAI est désactivé ou la connexion God n’est pas disponible.';return;}
  if(controller.signal.aborted)return;
  godAiNote.textContent='God analyse l’état de la partie…';
  const res=await fetch('/api/god',{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({
   residents:Math.min(50,npcs.length),minute:Math.floor(life.minute),seatCases:Math.min(100,assistanceCases.list().length),paused:life.paused===true,world:sceneWorldEvidence(renderNpcs.slice(0,5).map(n=>n.id))})});
  noteProviderUsage('god',res);
  const reply=await res.json();
  if(controller.signal.aborted)return;
  godAiNote.textContent=res.ok&&typeof reply.advice==='string'?'Conseil de God · '+reply.advice:(reply.error||'Analyse indisponible.');
  if(res.ok&&['concis','developpe'].includes(reply.change)&&reply.change!==dialogueDepth){
   godAiControls.replaceChildren(actionButton(reply.change==='developpe'?'Appliquer : dialogues un peu plus développés':'Appliquer : dialogues concis',()=>applyGodDialogueDepth(reply.change)));
  }
 }catch{godAiNote.textContent='Analyse indisponible. Rien n’a changé dans la partie.';}
 finally{if(godGeneralRequest===controller)godGeneralRequest=null;godAiButton.disabled=false;}
}


function resolveCityCapability(id,{scan=true}={}){
 return resolveVenueCapability(id,{venue:ownership.venue,resident:life.get,minute:life.minute,
  open:(v,t)=>v==='place'&&id==='refuge'||cityVenueOpenAt(serviceCatalog,v,t),
  present:(actor,venue)=>{const n=life.get(actor);return n?.plan?.kind==='work'&&n.plan.place===venue&&
   !n.walking&&!n.route?.length&&!n.sleeping&&locateNeighbour(n)?.venueId===venue;},
  schedule:scan?availablePlan:null});
}
function capabilityStatus(r){
 if(r.status==='automatic')return 'Service autonome : aucun agent requis.';
 if(r.status==='fixture')return 'Poste utilisable sur place.';
 if(r.status==='present')return 'De service sur place : '+r.staff.filter(x=>x.onDuty).map(x=>x.name).join(', ')+'.';
 if(r.status==='closed')return 'Fermé pour le moment.';
 if(r.status==='unassigned')return 'Pas de membre de l’équipe confirmé.';
 return 'Personne de l’équipe compétente n’est actuellement sur place.';
}
function capabilityMap(r){
 if(directorDialog.open)directorDialog.close();if(typeof busyConversation!=='undefined'&&busyConversation.open)busyConversation.close();closeChat();
 openMap();mapSearch.value=r.name;searchMapPlaces();
}
let stewardContext=null;
function publicStewardVenue(id){
 if(!id||id==='seuil')return null;
 const v=ownership.venue(id);return v?.access==='public'?v:null;
}
function stewardVenueAtPlayer(){
 if(explore.indoors)return explore.current?.type==='venue'?explore.current.venueId:null;
 const pending=cityDirector.expansion.all().find(o=>o.stage===2&&Math.hypot(player.x-o.workX,player.z-o.z)<=2.7);
 if(pending)return pending.id;
 const space=streetSpaces.spaces.find(({bounds:b})=>player.x>=b.minX&&player.x<=b.maxX&&player.z>=b.minZ&&player.z<=b.maxZ);
 if(space)return space.id;
 // Never treat a multi-tenant entrance as one arbitrary shop.
 let best=null,other=Infinity;
 for(const b of explore.catalog.buildings)for(const f of b.storefronts||[]){
  const distance=Math.hypot(player.x-f.door.x,player.z-f.door.z);
  if(distance>3.15||!publicStewardVenue(f.venueId))continue;
  if(!best||distance<best.distance){other=best?.distance??Infinity;best={id:f.venueId,distance};}
  else other=Math.min(other,distance);
 }
 return best&&other-best.distance>.7?best.id:null;
}
function stewardVenue(id){
 const shared=publicStewardVenue(id);if(shared)return shared;
 const caseRow=cityDirector.expansion.mandate(id);
 if(caseRow?.stage===2)return {id,name:caseRow.name,kind:'commerce',expanded:true,ready:false,staff:[],access:'public',
  scope:'Comptoir en chantier. Aucun rôle de coordination ou droit de vente n’est en vigueur.'};
 // A private mandate is visible only inside that particular authorized room.
 // Never pass it to the public directory, map or a remote conversation.
 if(id&&id!=='seuil'&&explore.current?.venueId===id&&explore.escortAuthorized())return ownership.venue(id);
 return null;
}
function stewardService(v){
 if(!v)return null;
 if(v.expanded){
  const ids=v.staff.filter(p=>{const n=life.get(p.npcId);return n?.plan?.expansionSite===v.id&&n.plan?.kind==='work'&&!n.walking&&!n.route?.length&&
   Math.hypot(n.x-(cityDirector.expansion.outlet(v.id)?.workX??Infinity),n.z-(cityDirector.expansion.outlet(v.id)?.z??Infinity))<1.5;}).map(p=>p.npcId);
  return {venueOpen:v.ready,staffPresentIds:ids.filter(id=>!life.get(id).held),staffBusyIds:ids.filter(id=>life.get(id).held)};
 }
 const care=Object.hasOwn(GARDEN_CARE_ROUNDS,v.operatorId)?GARDEN_CARE_ROUNDS[v.operatorId]:null,n=care?.venueId===v.id?life.get(v.operatorId):null;
 if(care&&n){
  const actor=!explore.indoors?renderNpcs.find(a=>a.id===n.id):null;
  const planned=n.plan?.stewardVenue===v.id;
  const at=planned&&actor&&!actor.walking&&!actor.route?.length&&Math.hypot(actor.x-care.point.x,actor.z-care.point.z)<1.25;
  return {venueOpen:true,staffPresentIds:at&&!n.held?[n.id]:[],staffBusyIds:at&&n.held?[n.id]:[],staffExpectedIds:planned?[n.id]:[]};
 }
 const locations=explore.residentLocations();
 const service=getVenueServiceStatus(v.id,{minute:life.minute,catalog:serviceCatalog,residents:npcs,residentLocations:locations});
 // A question to the current clerk temporarily holds their animation. It
 // still counts as on duty if the physical room and canonical shift agree.
 const speaker=chatNpc&&life.get(chatNpc.id);
 if(speaker?.held&&service.venueOpen&&speaker.plan?.kind==='work'&&speaker.plan.place===v.id&&
  service.staffExpectedIds.includes(speaker.id)&&locations[speaker.id]?.venueId===v.id&&renderNpcs.some(a=>a.id===speaker.id&&a.motionPhase==='active')){
  service.staffBusyIds=service.staffBusyIds.filter(id=>id!==speaker.id);
  if(!service.staffPresentIds.includes(speaker.id))service.staffPresentIds.push(speaker.id);
 }
 return service;
}
function citySteward(v,opts={}){
 return summarizeVenueSteward(v,{resident:life.get,service:stewardService(v),minute:life.minute,plan:availablePlan,formatMinute:cinemaDate,...opts});
}
function resolveRadioStewardAction(row){
 if(row?.action!=='repair_radio'||row.id!=='atelier'||explore.current?.venueId!==row.id||!explore.room?.id)return row;
 const known=explore.room.hotspots.some(h=>h.kind==='repeatable'&&h.activityId==='repair_radio');
 if(known)return row;
 const target='radio:'+explore.room.id+':repair_radio';
 const existing=godWorkshop.list().find(r=>r.kind==='machine'&&r.target===target&&!['verified','cancelled'].includes(r.state));
 if(!existing&&worldSession.owned&&!life.paused&&explore.escortAuthorized()&&
    godWorkshop.record({kind:'machine',target,venue:'atelier',reason:'absent',minute:Math.floor(life.minute)}))saveLife();
 return {...row,action:null,line:'La commande de la radio manque dans cette pièce. Je ne te conseille pas d’essayer F ici tant qu’elle n’est pas rétablie.'};
}
function stewardReferral(input,n){
 const here=stewardVenueAtPlayer(),scene=explore.escortScene();
 const limited=n&&privateStewardIntervention(input,{venue:publicStewardVenue(here),speakerId:n.id});
 if(limited)return limited;
 const previous=n&&stewardContext?.npc===n.id&&stewardContext.scene===scene&&performance.now()-stewardContext.at<120000?stewardContext.id:null;
 const choice=parseVenueStewardQuestion(input,{here,previous,venues:[...ownership.venues().filter(v=>v.id!=='seuil'),...cityDirector.expansion.all().filter(v=>v.stage===2)]});
 if(!choice)return null;
 if(!choice.venueId)return {line:'De quel lieu parles-tu ? Donne-moi le nom sur l’enseigne, ou pose la question quand tu es sur place.'};
 const v=stewardVenue(choice.venueId);
 if(!v)return {line:'Je ne peux pas confirmer les responsables d’un lieu privé depuis ici. Demande sur place si tu y es invitée.'};
 if(n)stewardContext={npc:n.id,id:v.id,scene,at:performance.now()};
 const row=resolveRadioStewardAction(citySteward(v,{kind:choice.kind,device:choice.device,speaker:n}));
 const pending=cityDirector.expansion.mandate(v.id);
 if(pending?.status==='vacant'){
  if(cityDirector.expansion.reportVacancy(v.id,life.minute))saveLife();
  row.line='Je n’ai pas de responsable inscrit pour '+v.name+'. Le dossier d’affectation est ouvert; un candidat n’est pas encore responsable.';
 }
 return {line:row.line,row};
}
function openStewardCard(id){
 const dialog=$('#venueSteward'),body=$('#venueStewardBody'),card=citySteward(stewardVenue(id));if(!card)return;
 closeChat();if($('#map').open)$('#map').close();if(busyConversation.open)busyConversation.close();if(directorDialog.open)directorDialog.close();
 $('#venueStewardTitle').textContent=card.name;
 body.replaceChildren(textEl('p','Administration : Écho.'),textEl('p','Le travail et les services sur place restent assurés par l’équipe de permanence.','muted'));
 body.append(textEl('h3','Équipe et permanence'));
 const current=card.team.filter(s=>['available','busy','scheduled'].includes(s.status));
 body.append(textEl('p',current.length?current.map(s=>s.name+' : '+({available:'au poste',busy:'au poste, occupé',scheduled:'prévu, présence non confirmée'}[s.status])).join(' · '):'Aucun membre de l’équipe confirmé au poste.'));
 if(card.hours)body.append(textEl('p','Horaires affichés : '+card.hours+'.','muted'));
 body.append(textEl('h3','Entretien et dépenses'),textEl('p',card.maintenance||'Affectation d’entretien non confirmée.'),
  textEl('p','Écho utilise la caisse du lieu pour régler les dépenses autorisées.'),
  actionButton('Actualiser la disponibilité',()=>openStewardCard(id)));
 const mandate=cityDirector.expansion.mandate(id);
 if(mandate){
  body.append(textEl('h3','Dossier d’affectation'));
  if(mandate.status==='vacant'){
   if(mandate.caseOpened==null)body.append(actionButton('Ouvrir le dossier',()=>{
    if(cityDirector.expansion.reportVacancy(id,life.minute))saveLife();openStewardCard(id);
   }));
   else body.append(textEl('p','Signalé le '+cinemaDate(mandate.caseOpened)+'. Aucun membre affecté au comptoir.'));
   body.append(textEl('p',mandate.candidate+' est la personne déjà associée au projet'+(mandate.profession?' ('+mandate.profession+')':'')+'. Projet : '+mandate.skill+'. '+(mandate.hasExperience?'Expérience minimale acquise.':'Expérience minimale en cours.')+' La prise en charge reste soumise à une visite sur place, au premier stock et à une réserve de crédits. Aucun quart public n’est déplacé.'));
  }else{
   body.append(textEl('p','Au comptoir : '+mandate.operator+(mandate.acceptedAt!=null?'. Mandat en vigueur depuis le '+cinemaDate(mandate.acceptedAt):'')+'. Préparation et service au comptoir seulement. Les recettes et les dépenses de démarrage sont celles du comptoir; pas de salaire de coordination ajouté.'),
    textEl('p',mandate.backup?'Relais au comptoir : '+mandate.backup+' a accepté ce poste. Aucun transfert de propriété ou de décision générale.':'Relais non engagé. Une candidature ou une offre ne vaut pas acceptation.'),
    textEl('p',mandate.contact?'En ce moment, adresse ta demande à '+mandate.contact+' au comptoir.':'Aucune présence confirmée au comptoir pour le moment. Actualise la fiche plus tard.'));
  }
 }
 if(publicStewardVenue(id))body.append(actionButton('Voir ce lieu sur le plan',()=>{dialog.close();capabilityMap(card);}));
 if(!dialog.open)dialog.showModal();
}
function stewardshipButtons(host,row){
 if(!row)return;
 host.append(actionButton('Fiche du lieu · '+row.name,()=>openStewardCard(row.id)));
 if(row.action==='repair_radio'&&explore.current?.venueId===row.id)host.append(actionButton('Repérer l’établi de la radio',()=>{
  if(explore.current?.venueId!==row.id)return;
  if(busyConversation.open)busyConversation.close();closeChat();
  const current=resolveRadioStewardAction(row);
  if(!current.action)return toast(current.line);
  const spot=explore.room?.hotspots.find(p=>p.kind==='repeatable'&&p.activityId===row.action);
  if(!spot)return toast('Ce poste n’est pas visible dans cette pièce.');
  player.yaw=Math.atan2(spot.x-player.x,-(spot.z-player.z));
  toast('Établi de la radio · approche-toi, puis F pour commencer.');
 }));
}
function renderCapabilityDirectory(){
 operatorRegisterRows.replaceChildren(textEl('p','Écho administre les lieux. Une permanence prévue ne confirme pas que quelqu’un est déjà au poste.','muted'),
  actionButton('Actualiser les permanences',renderCapabilityDirectory));
 const registry=textEl('div','','steward-register');
 for(const v of ownership.venues().filter(v=>publicStewardVenue(v.id))){
  registry.append(actionButton(v.name+' · Écho',()=>openStewardCard(v.id)));
 }
 for(const o of cityDirector.expansion.all().filter(o=>o.stage===2)){
  registry.append(actionButton(o.name+' · Affectation à confirmer',()=>openStewardCard(o.id)));
 }
 operatorRegisterRows.append(textEl('h3','Administration des lieux publics'),registry,textEl('h3','Services et postes spécialisés'));
 for(const service of AURORA_CAPABILITIES){
  const r=resolveCityCapability(service.id,{scan:false});if(!r)continue;
  const card=textEl('article','','director-event');
  card.append(textEl('strong',r.title+' · '+r.name),
   textEl('p',(r.owner? r.ownerLabel+' : '+r.owner+' · ':'')+capabilityStatus(r)),
   textEl('p',r.manual+' '+r.guidance,'muted'),actionButton('Voir sur le plan',()=>capabilityMap(r)));
  operatorRegisterRows.append(card);
 }
}
function publicServiceReferral(input){
 const id=parseVenueCapabilityQuestion(input,explore.current?.venueId);if(!id)return null;
 const row=resolveCityCapability(id);if(!row)return null;
 const lead=row.staff.filter(x=>x.onDuty);
 let line;
 if(row.status==='present')line=row.name+' : '+lead.map(x=>x.name).join(' ou ')+' peut t’aider. '+row.manual;
 else if(row.status==='automatic'||row.status==='fixture')line=row.name+' : '+row.manual+' '+capabilityStatus(row);
 else {
  line=row.name+' : '+capabilityStatus(row);
  if(row.next)line+=' D’après l’horaire, essaie avec '+row.next.name+' le '+cinemaDate(row.next.minute)+'.';
  else if(row.owner)line+=' Le responsable enregistré : '+row.owner+'. Je ne peux pas te garantir sa présence.';
 }
 return {row,line};
}

for(const n of [...npcs].sort((a,b)=>a.name.localeCompare(b.name,'fr'))){const option=textEl('option',n.name);option.value=n.id;directorSelect.append(option);}
directorSelect.value='nova';
let directorStamp='',peopleStamp='',directorPageLimit=12;
function effectRows(){
 const rows=[],add=(label,observed,next)=>{const row=textEl('li','','director-event');row.append(textEl('strong',label+' : '),document.createTextNode(observed+' '+next));rows.push(row);};
 const bar=cityVenueOpenAt(serviceCatalog,'bar',life.minute)===true;
 add('Le Virage',bar?'Le lieu est ouvert. Un verre exige quand même quelqu’un au comptoir, du stock et des crédits.':'Le lieu est fermé : les clients changent de destination.',
  bar?'On peut parler ou choisir sans alcool.':'On peut se retrouver ailleurs ou revenir à l’ouverture.');
 for(const n of [{id:'player',name:'Cindy'},...npcs].filter(n=>alcohol.stage(n.id)>0).slice(0,6)){
  const state=alcohol.report(n.id);add(n.name,state.label+' · déplacement à '+Math.round(state.moveFactor*100)+' %.','L’effet baisse avec le temps vécu, pas en rechargeant.');
 }
 const condition=explore.survivalView;
 if(condition.low?.length)add('Besoins de Cindy',condition.condition,'Passer au refuge, manger, boire ou se reposer selon la jauge basse.');
 const w=nutrition.report('player');
 add('Repas et activité',w.trendLabel+'. Un repas isolé ne change pas la silhouette.','La tendance évolue selon les portions prises et l’activité sur plusieurs périodes.');
 for(const project of renovation.reports().filter(r=>r.latest?.kind==='later')){
  const response={money:'Attendre d’avoir des crédits au-dessus de la réserve.',stock:'Attendre les prochaines pièces disponibles.',busy:'Attendre que le trajet se libère.',layout:'Laisser le lieu inchangé tant qu’aucun emplacement sûr n’est trouvé.'}[project.latest.reason];
  add(project.title,project.latest.note,response);
 }
 for(const row of supply.overview().filter(r=>r.pending))add(row.name,'Une commande a été payée, mais rien n’est encore ajouté.',row.pending.status==='À réceptionner'?'Attendre l’équipe de service et une place dans le stock.':'Attendre la livraison puis la réception.');
 return rows;
}
function renderGodAttention(){
 const now=life.minute, rows=[];
 const openOffice=kind=>{directorDialog.close();openCivicOffice(kind);};
 const job=civicOffices.job;
 if(job?.phase==='offered')rows.push(['Une offre d’emploi t’attend','Accepte-la ou refuse-la au Centre de recrutement.','Voir mon offre',()=>openOffice('jobs')]);
 if(job?.phase==='applied'){
  const onSite=atCivicDesk('jobs')&&civicStaff('jobs',now);
  rows.push(['Candidature déposée',onSite?'Le conseiller est là pour ta mise en situation.':'La mise en situation se fait avec un conseiller au Centre.','Voir ma candidature',()=>openOffice('jobs')]);
 }
 const homes=playerHousing.view(now);
 for(const u of homes){
  const pending=civicOffices.housing(u.id);
  if(pending?.hold>now&&['rent','buy'].includes(pending.mode)){
   const cost=pending.mode==='rent'?u.rent:u.price;
   rows.push([u.label,'Réservé jusqu’au '+civicDay(pending.hold)+'. '+cost+' cr. seulement si tu signes.','Voir la réservation',()=>{civicHousingSpotlight=u.id;openOffice('housing');}]);
  }
 }
 const host=$('#godAttentionRows');
 if(!host)return;
 const key=JSON.stringify(rows.map(r=>r.slice(0,3)));
 if(host.dataset.attentionKey===key)return;
 host.dataset.attentionKey=key;
 host.replaceChildren(...(rows.length?rows.map(([title,description,action,run])=>{
  const card=textEl('article','','management-action-row');card.append(textEl('strong',title),textEl('p',description),actionButton(action,run));return card;
 }):[textEl('p','Rien à décider de ton côté pour le recrutement ou les logements. Les actions de la ville restent dans le journal.','muted')]));
}
function renderDirector(force=false){
 if(!directorDialog.open)return;
 renderGodAttention();
 if(godJournal.open)renderEchoPrivateReceipt('god',godEchoPrivate);
 if(godJournal.open){
  const r=equipment.view(),text=r?{requested:'Miko a demandé un vol de service. God attend une route praticable et les crédits de la Cantine.',granted:'God a accordé un vol de service à Miko pour transporter une caisse à la Cantine.',used:'Le vol de service de Miko est terminé. La remise de la caisse reste une action distincte.',expired:'L’autorisation de vol de service de Miko a expiré.'}[r.phase]:'Aucune demande de véhicule de service.';
  const ingredient=equipment.ingredientView(),chefName=life.get(ingredient?.actor)?.name||'la cuisine';
  const line=ingredient?{requested:ingredient.ingredient==='fruit-toit'?chefName+' demande un fruit du toit. God vérifie la source.':chefName+' demande un nouvel ingrédient. Sa filière reste à établir.',allowed:'God autorise le fruit du toit demandé par '+chefName+' si la récolte est effectivement remise.',received:'Le fruit demandé par '+chefName+' a été reçu.'}[ingredient.phase]:'Aucune demande d’ingrédient.';
  const cargo=cargoPrototype.view(),fab=cargo?{waiting:'Cargo à la Fabrique : pièces et budget à réunir.',assembly:'Kian assemble le cargo.',inspection:'Kian inspecte le prototype.',ready:'Cargo de Miko admis en service.'}[cargo.phase]:'';
  const receipt=[text,line,fab].filter(Boolean).join(' ');
  if(godEquipmentPrivate.textContent!==receipt)godEquipmentPrivate.textContent=receipt;
 }
 if(lampControls.open&&lampRows.dataset.room!==(godLightContext().roomId||'')){
  lampRows.dataset.room=godLightContext().roomId||'';showGalleryLampControls();
 }
 if(godLightPanel.open&&godLightRows.dataset.proof!==String(godLighting.read(godLightContext())?.state)){godLightRows.dataset.proof=String(godLighting.read(godLightContext())?.state);showGodLightControls();}
 if(godJournal.open&&godPinnedRevision!==godWorkshop.revision)godHistoryStatus.textContent='Nouveaux éléments. Actualise la liste quand tu as fini de lire.';
 const filter=$('#directorEventKind').value;
 const stamp=[cityDirector.revision,initiatives.revision,personalInitiatives.revision,careers.revision,alcohol.revision,nutrition.revision,renovation.revision,supply.revision,crafting.revision,influence.revision,training.revision,inventions.revision,ambitions.revision,regisseurWorks.revision,cinemaSurfaceCases.revision,assistanceCases.revision,neighbourLife.archiveVersion,daybook.revision,Math.floor(life.minute),life.paused,filter].join('|');
 if(!force&&directorStamp===stamp)return;directorStamp=stamp;
 $('#directorClock').textContent=`Jour ${worldDay(life.minute)} · ${formatWorldTime(life.minute)}${life.paused?' · Pause':''}`;
 const journal=$('#directorEvents');
 const causes=$('#directorConsequences');causes.replaceChildren(...effectRows());
 const works=$('#directorWorks');
 const projects=renovation.reports();
 works.replaceChildren(textEl('h4','Cinéma · chantiers et preuves'),
  ...cinemaWorkRows(),textEl('h4','Assises · demandes et preuves'),
  ...(assistanceCases.list().length?assistanceCases.list().map(row=>{
   const card=textEl('article','','director-event');
   const labels={ready:'Place à portée',approach:'Place à rejoindre',occupied:'Places occupées',blocked:'Passage bloqué',unsupported:'Aucune assise vérifiable',seated:'Déjà assise',verified:'Assise vérifiée'};
   card.append(textEl('strong',(row.venue?placeNameLife(row.venue):row.scene==='street'?'Dans le quartier':'Dans le bâtiment')+' · '+labels[row.reason]),
    textEl('p',SEAT_DIAGNOSES[row.reason]),textEl('small','Jour '+worldDay(row.updated)+' · '+formatWorldTime(row.updated)+(row.reportedBy&&life.get(row.reportedBy)?' · Signalé en parlant à '+life.get(row.reportedBy).name:'')));
   if(!['verified','seated'].includes(row.reason)&&row.scene===explore.escortScene())
    card.append(actionButton('Revérifier cette assise',()=>reviewSeatCase(row)));
   return card;
  }):[textEl('p','Aucun blocage d’assise signalé.','muted')]),...(projects.length?projects.map(p=>renovationCard(p)): [textEl('p','Les projets apparaissent ici quand un habitant en a l’idée pendant son quart.','muted')]));
 const stock=$('#directorSupplies');stock.replaceChildren(...supply.overview().map(row=>textEl('p',row.name+' · '+row.stock+' en réserve'+(row.localStock||row.id==='cantine'?' sur place':' dans la réserve commune')+(row.supplier?' · '+row.supplier.name+' : '+row.supplier.available+' unités non réservées':'')+(row.parts?' · '+Object.entries(row.parts).map(([name,n])=>name+' : '+n).join(', '):'')+' · '+(row.pending?row.pending.status+(row.pending.remaining?' (~'+row.pending.remaining+' min actives)':''):'aucune commande en cours')+'.','director-event')));
 const paid=new Set(['resident_move','retail_sale','housing_paid','tailor_supplies','tailor_sale','prototype','wage','meal','pantry','materials','houseware','bar_drink','property','property_sale','bargain','craft_part','craft_sale','shop_order']);
 const decisions=new Set(['detour','blocked','permit','prop_ok','prop_no','outing_yes','outing_no','outing_missed']);
 const summaryRow=(minute,node,kind='actions')=>({minute,node,kind});
 const recent=neighbourLife.archive().rows;
 const simNames=ids=>ids.map(id=>life.get(id)?.name||id).join(' et ');
 const allRows=[
  ...daybook.privateVisitBoundaries(life.minute).map(({id,minute})=>summaryRow(minute,textEl('p',formatWorldTime(minute)+' · '+npcName(id)+' · A gardé son appartement privé. Aucune invitation donnée.','director-event'),'choices')),
  ...personalInitiatives.events().slice(0,80).map(e=>summaryRow(e.minute,textEl('p',formatWorldTime(e.minute)+' · '+life.get(e.actor).name+' · '+e.label+' : '+e.note,'director-event'),['goal','blocked','adapted'].includes(e.stage)?'choices':'actions')),
 ...initiatives.events().map(e=>summaryRow(e.minute,textEl('p',formatWorldTime(e.minute)+' · '+life.get(e.actor).name+' et '+e.partnerName+' · '+e.label+' : '+e.note,'director-event'),['goal','failed','changed'].includes(e.stage)?'choices':'actions')),
  ...renovation.events().map(e=>summaryRow(e.minute,textEl('p',formatWorldTime(e.minute)+' · '+(e.requester==='player'?'Cindy':life.get(e.requester||e.actor).name)+' · '+({thought:'Idée',later:'Reporté',yes:'Autorisé',built:'Terminé',choice:'Teinte choisie',refused:'Demande refusée'})[e.kind]+' · '+e.title+' : '+e.note,'director-event'),e.kind==='built'?'actions':'choices')),
  ...renovation.events().filter(e=>e.cost).map(e=>summaryRow(e.minute,textEl('p',formatWorldTime(e.minute)+' · '+life.get(e.actor).name+' · '+e.cost+' cr. · '+e.title+' · '+e.material+' matériau(x).','director-event'),'money')),
  ...supply.events().filter(e=>e.type==='shop_order').map(e=>summaryRow(e.minute,textEl('p',formatWorldTime(e.minute)+' · '+e.name+' · Commande acceptée : '+e.reason,'director-event'),'choices')),
  ...crafting.journal().filter(e=>e.kind!=='sale'&&e.kind!=='part').slice(0,70).map(e=>summaryRow(e.minute,directorEventText(e,true),['approved','redirect','declined'].includes(e.kind)?'choices':'actions')),
  ...influence.journal().slice(0,100).map(e=>summaryRow(e.minute,directorEventText(e,true),e.kind==='work'?'actions':e.kind==='emotion'?'influence':'choices')),
  ...recent.filter(e=>!isPrivateObservation(e)&&e.people.length===2&&['complete','disagreement','deferred','interrupted'].includes(e.outcome)&&new Set(e.lines.map(line=>line[0])).size===2).slice(-50).reverse().map(e=>{
   const outcome={complete:'Échange',disagreement:'Désaccord',deferred:'Discussion remise',interrupted:'Discussion interrompue'}[e.outcome], line=e.lines[1];
   return summaryRow(e.minute,textEl('p',formatWorldTime(e.minute)+' · '+outcome+' · '+simNames(e.people)+' · '+(e.place==='street'?'Dans la rue':placeNameLife(e.place))+' : « '+line[1]+' »','director-event'),'social');
  }),
  ...cityDirector.journal().map(e=>summaryRow(e.minute,directorEventText(e,true),paid.has(e.action)?'money':decisions.has(e.action)?'choices':'actions')),
  ...ambitions.events().map(e=>summaryRow(e.minute,textEl('p',formatWorldTime(e.minute)+' · '+life.get(e.actor).name+' · '+e.note,'director-event'))),
  ...training.events().slice(0,8).map(e=>summaryRow(e.minute,textEl('p',formatWorldTime(e.minute)+' · '+e.note,'director-event'))),
  ...inventions.overview().projects.map(e=>summaryRow(e.finishedAt??e.minute,textEl('p',formatWorldTime(e.finishedAt??e.minute)+' · '+life.get(e.actor).name+' · '+(e.finishedAt===null?'Projet accepté : ':'Objet terminé : ')+e.label,'director-event'),e.finishedAt===null?'choices':'actions')),
  ...neighbourLife.archive().rows.filter(e=>e.outcome==='action').slice(-18).map(e=>summaryRow(e.minute,textEl('p',formatWorldTime(e.minute)+' · '+life.get(e.people[0]).name+' · '+e.action.text,'director-event')))
 ];
 const byNewest=(a,b)=>b.minute-a.minute;
 // Keep a visible mix, even if one category is generating entries faster.
 const matching=allRows.filter(e=>filter==='actions'?e.kind==='actions'||e.kind==='choices':e.kind===filter).sort(byNewest);
 const rows=filter==='all'?['actions','choices','influence','social'].flatMap(kind=>allRows.filter(e=>e.kind===kind).sort(byNewest).slice(0,6)).sort(byNewest):matching.slice(0,directorPageLimit);
 $('#directorMore').hidden=filter==='all'||matching.length<=directorPageLimit;
 const alongside=$('#directorPayments');alongside.hidden=filter!=='all';
 $('#directorEventsTitle').textContent=({money:'Paiements',choices:'Choix et refus',social:'Échanges entre habitants',influence:'Tes effets sur les habitants'})[filter]||'Actions et décisions';
 if(!alongside.hidden){
  const money=allRows.filter(e=>e.kind==='money').sort((a,b)=>b.minute-a.minute).slice(0,12);
  $('#directorPaymentRows').replaceChildren(...(money.length?money.map(e=>e.node):[textEl('p','Aucun paiement récent.','muted')]));
 }
 journal.replaceChildren(...(rows.length?rows.map(x=>x.node):[textEl('p','Aucune décision enregistrée pour l’instant.','muted')]));
}
function influenceCard(n,personal){
 const card=textEl('section','','resident-influence');
 card.append(textEl('h4','Ton influence sur '+n.name),textEl('p','Effet sur le moral : '+personal.label+' ('+(personal.mood>0?'+':'')+personal.mood+'). Confiance dans tes conseils : '+(personal.influence>0?'+':'')+personal.influence+'.'));
 if(!personal.project)return card;
 const a=personal.project;
 card.append(textEl('strong',a.name),textEl('p',a.stage===3?'Terminé · '+placeNameLife(a.place):'Étapes terminées : '+a.stage+'/3 · '+placeNameLife(a.place)));
 if(a.stage<3)card.append(textEl('p',a.next,'muted'),textEl('p',a.effort+'/'+a.needed+' min de travail pour cette étape.'));
 else{
  const read=textEl('button',a.key==='game'?'Jouer à Feux de passage':'Lire ce que '+n.name+' a créé','hint-button');
  read.onclick=()=>showResidentCreation(n,a);card.append(read);
 }
 return card;
}
function craftingCard(p){
 const card=textEl('section','','resident-influence');card.append(textEl('h4',p.name));
 let status;
 if(p.gifted)status='Remis à Cindy. Il n’appartient plus au fabricant.';
 else if(p.complete)status='Assemblé et testé. Va parler à cette personne pour l’obtenir.';
 else if(p.wanted.length)status='À acheter : '+p.wanted.join(', ')+'.'+(p.acquired.length?' Déjà en main : '+p.acquired.join(', ')+'.':'');
 else status='À la Fabrique · assemblage '+p.work+'/'+p.required+' min.';
 card.append(textEl('p',status));
 if(!p.request)card.append(textEl('p','Ce projet est une initiative de l’habitant.','muted'));
 return card;
}
const signalDialog=$('#residentCreation');
function openCraftedItem(id){
 if(!(explore.survivalView.inventory[id]>0))return;
 const body=$('#creationBody');$('#creationTitle').textContent=id==='ordi_aurora'?'Ordinateur Aurora':'Lampe assemblée';
 body.replaceChildren(textEl('p',id==='ordi_aurora'?'Écran et cellule testés. Les jeux ne s’affichent ici qu’une fois publiés par leur auteur.':'La diode s’allume sans clignoter. Lumière douce de travail.'));
 if(id==='ordi_aurora'){
  for(const who of npcs){
   const p=influence.report(who.id,life.minute)?.project;
   if(p?.key!=='game'||p.stage!==3)continue;
   const play=textEl('button','Jouer à '+p.name+' · '+who.name,'hint-button');play.onclick=()=>showResidentCreation(who,p);body.append(play);
  }
  const check=textEl('button','Vérifier le terminal','hint-button');const result=textEl('p','');result.setAttribute('role','status');
  check.onclick=()=>{result.textContent='Vérification terminée : alimentation, écran et commandes répondent.';};
  body.append(check,result);
 }
 if(!signalDialog.open)signalDialog.showModal();
}
function showResidentCreation(n,a){
 const body=$('#creationBody');$('#creationTitle').textContent=a.name;
 body.replaceChildren(textEl('p','Créé par '+n.name+' · '+placeNameLife(a.place)));
 if(a.key!=='game'){
  const copy=a.key==='repair'?['Avant d’ouvrir un appareil, vérifie l’alimentation et regarde si le câble a du jeu.','Un bouton qui colle se nettoie avant de se remplacer.','Si le voyant fonctionne et que l’appareil ne démarre pas, compare les connexions à celles du banc de la Fabrique.']:['Les godets près de la rampe sèchent en premier.','Attends que les deux premières feuilles soient bien ouvertes avant de déplacer un semis.','Note ce qui a changé d’une visite à l’autre plutôt que d’arroser par habitude.'];
  const list=document.createElement('ol');for(const line of copy)list.append(textEl('li',line));body.append(list);
 }else{
  const signs=['Lune','Onde','Prisme'],sequences=signalSequence(n.id);
  let level=0,input=[],showing=true;
  const feedback=textEl('p','');feedback.setAttribute('role','status');
  const display=textEl('p','','signal-pattern'),choices=textEl('div','','signal-controls');
  const next=textEl('button','Je l’ai mémorisée','hint-button');
  const keys=signs.map((label,i)=>{const b=textEl('button',label,'hint-button');b.onclick=()=>pick(i);return b;});
  choices.append(...keys);
  function draw(message=''){
   const row=sequences[level];
   display.textContent=!row?'Les trois circuits sont ouverts.':showing?row.map(i=>signs[i]).join(' · '):'Signal '+(input.length+1)+' sur '+row.length;
   feedback.textContent=message;choices.hidden=showing||!row;next.hidden=!showing&&!!row;
   next.textContent=row?'Je l’ai mémorisée':'Rejouer';
  }
  function pick(i){
   const row=sequences[level];if(!row||showing)return;
   if(row[input.length]!==i){input=[];showing=true;draw('Pas tout à fait. Regarde le signal de nouveau.');next.focus();return;}
   input.push(i);
   if(input.length<row.length){draw();return;}
   level++;input=[];showing=true;draw(level===3?'Partie réussie !':'Circuit aligné. Voici la séquence suivante.');next.focus();
  }
  next.onclick=()=>{if(level===3){level=0;showing=true;draw();return;}showing=false;draw();keys[0].focus();};
  body.append(textEl('p','Mémorise le signal, puis reproduis-le de mémoire. Trois circuits à allumer.'),display,next,choices,feedback);draw();
 }
 if(!signalDialog.open)signalDialog.showModal();
}
function renovationCard(p){
 const card=textEl('section','','resident-influence');
 const status=p.phase==='finished'?'Terminé':p.phase==='build'?`Approuvé · ${p.effort}/${p.work} min de travail`:'Proposé';
 card.append(textEl('h4',p.title+' · '+status),textEl('p',life.get(p.actor).name+' : « '+p.thought+' »'),
  textEl('p',p.latest?.note||''),textEl('p',(p.phase==='finished'?'Dépense : ':'Coût prévu : ')+p.cost+' cr. · '+p.material+' matériau(x).','muted'));
 return card;
}
const dayChoices=new Map(),openDaybooks=new Map(),openResidentAgendas=new Map();
const journalPlace=key=>key==='street'?'Dans la rue':key==='home'?'Chez soi':key==='unconfirmed'?'Lieu non confirmé':streetSpaces.spaces.find(s=>s.id===key)?.title||placeNameLife(key);
function renderDaybook(id,resident,v){
 if(!v)return null;
 const card=textEl('details','','resident-daybook');card.open=openDaybooks.get(id)??true;
 card.ontoggle=()=>openDaybooks.set(id,card.open);
 card.append(textEl('summary','Journal de bord · '+resident.name));
 const present=v.current;
 card.append(textEl('p','Position actuelle observée · '+(present?.where||'Non confirmée'),'muted'));
 if(present?.destination&&['pending','traveling','local_move'].includes(present.status))
  card.append(textEl('p','Destination prévue · '+journalPlace(resident.plan?.pocketPark||resident.plan?.stewardVenue||present.destination),'muted'));
 const label=textEl('label','Journée observée '),select=document.createElement('select');
 select.setAttribute('aria-label','Journée observée');
 for(const p of v.days){const o=textEl('option',(p.day===v.today?'Aujourd’hui':'Jour '+p.day)+' · '+p.events+' fait(s)');o.value=String(p.day);select.append(o);}
 select.value=String(v.day);select.onchange=()=>{dayChoices.set(id,Number(select.value));renderPeople(true);};label.append(select);card.append(label);
 if(v.events.length){
  const list=textEl('ol','','resident-day-events');
  const place=journalPlace;
  for(const e of v.events.slice().reverse()){
   const title=e.kind==='depart'?'Part vers '+place(e.place):e.kind==='arrive'?'Arrive · '+place(e.place):e.detail||place(e.place);
   const who=(e.with||[]).map(w=>life.get(w)?.name).filter(Boolean).join(', ');
   list.append(textEl('li',formatWorldTime(e.minute)+' · '+title+(e.kind!=='depart'&&e.kind!=='arrive'?' · '+place(e.place):'')+(who?' · '+who:'')));
  }
  card.append(list);
 }else card.append(textEl('p','Rien n’a encore été observé ce jour-là pendant ta partie.','muted'));
 const next=textEl('section','','resident-plans');next.append(textEl('h4','Ce qui est prévu, pas encore vécu'));
 const seenKeys=new Set();
 for(const [key,title] of [['activity','Prochain créneau'],['work','Prochain quart'],['home','Retour prévu']]){
  const step=v.next[key];if(!step)continue;
  const k=step.minute+'|'+step.place;if(seenKeys.has(k))continue;seenKeys.add(k);
  const date=worldDay(step.minute),when=date===v.today?'Aujourd’hui':date===v.today+1?'Demain':'Jour '+date;
  const target=journalPlace(step.place),appointment=step.appointmentMinute;
  const timing=appointment===undefined?'':appointment===step.minute?' · heure convenue':
   ' · départ prévu ; rendez-vous '+(worldDay(appointment)>date?'le lendemain à ':'à ')+formatWorldTime(appointment);
  next.append(textEl('p',title+' · '+when+' '+formatWorldTime(step.minute)+' · '+target+(step.label?' · '+step.label:'')+timing));
 }
 next.append(textEl('p','Selon son horaire. Un lieu fermé, une rencontre ou un imprévu peut changer ses plans.','muted'));card.append(next);
 return card;
}
const ACTIVITY_LABELS={meals:'Suivi des repas',hygiene:'Toilettes',sleep:'Sommeil',work:'Travail',leave:'Congés',social:'Vie sociale',leisure:'Passions et loisirs',domestic:'Activités à la maison',errand:'Courses',actions:'Autres actions'};
let activityStamp='';
function renderCityActivities(force=false){
 const host=$('#cityActivityFeed'),group=$('#cityActivityKind').value,open=$('#cityActivities').open;
 if(!peopleDialog.open||!open)return;
 const stamp=[daybook.revision,Math.floor(life.minute),group].join('|');
 if(!force&&stamp===activityStamp)return;activityStamp=stamp;
 const rows=daybook.timeline({minute:life.minute,category:group,limit:65});
 if(!rows.length){host.replaceChildren(textEl('li','Aucun événement enregistré pour ce filtre.'));return;}
 host.replaceChildren(...rows.map(e=>{
  const row=textEl('li','','director-event'),n=life.get(e.actor);
  const actor=textEl('button',n?.name||e.actor,'hint-button');actor.onclick=()=>openActorSheet(e.actor);
  const who=(e.with||[]).map(id=>life.get(id)?.name).filter(Boolean);
  const place=journalPlace(e.place);
  row.append(textEl('time','Jour '+worldDay(e.minute)+' · '+formatWorldTime(e.minute)),actor,
   textEl('span',(e.detail||ACTIVITY_LABELS[e.category])+' · '+place+(who.length?' · avec '+who.join(', '):'')));
  return row;
 }));
}
$('#cityActivityKind').onchange=()=>renderCityActivities(true);
$('#cityActivities').ontoggle=()=>renderCityActivities(true);
function linkedCivicEvidence(id,preparation){
 const after=preparation?.minute;
 if(!Number.isInteger(after))return null;
 const game=influence.gamePublication(id);
 if(acceptedCivicProof('resident-game',game,id,after))
  return {minute:game.minute,label:'« '+game.title+' » est accessible sur la borne de la Fabrique.'};
 const local=foodChain.status().find(l=>l.id.startsWith('banane:')&&l.servedAt!==null&&l.servedAt>=after&&
  (id===l.grower&&l.dispatchedAt>=after||id===l.preparedBy||id===l.clerkId));
 if(local)return {minute:local.servedAt,label:'La cantine a servi à '+(local.buyerId==='player'?'Cindy':life.get(local.buyerId)?.name)+' une portion issue de ce lot du Jardin.'};
 const trainingProof=training.events().find(e=>acceptedCivicProof('resident-teaching',{...e,actor:e.mentorId},id,after));
 if(trainingProof)return {minute:trainingProof.minute,label:trainingProof.name+' a réussi un exercice indépendant après le cours.'};
 return null;
}
function recentContributionEvidence(id){
 // Read receipts from the businesses/school instead of granting a result
 // because a job title, intention, profile or scheduled shift exists.
 const output=[];
 for(const e of crafting.journal().filter(e=>e.npc===id&&e.kind==='done').slice(0,2))
  output.push({minute:e.minute,label:e.note});
 for(const e of training.events().filter(e=>e.mentorId===id&&e.verified&&e.xp===1).slice(0,2))
  output.push({minute:e.minute,label:e.name+' a réussi le test indépendant après la séance.'});
 const sale=cityDirector.journal().find(e=>e.receipt?.clerkId===id&&
  ['meal','pantry','retail_sale','houseware','craft_part'].includes(e.action)&&e.receipt.units>0&&e.cost>0);
 if(sale)output.push({minute:sale.minute,label:(sale.action==='retail_sale'?'Cindy':life.get(sale.npc)?.name||'Un client')+' a reçu une commande payée au comptoir : '+placeNameLife(sale.receipt.place)+'.'});
 const harvest=cityDirector.journal().find(e=>e.npc===id&&e.action==='regional_sale');
 if(harvest)output.push({minute:harvest.minute,label:harvest.note});
 return output.sort((a,b)=>b.minute-a.minute).slice(0,3);
}
function dossierActivity(id){
 const n=life.get(id);if(!n)return null;
 if(life.paused)return {kind:'paused'};
 const view=residentPresence(n),venue=view.loc?.type==='venue'&&Object.hasOwn(PLACES,view.loc.venueId)?view.loc.venueId:null;
 const location=view.kind==='room'&&venue?venue:view.kind==='street'?'street':null;
 const actual=location&&view.here?visibleActionFor(renderNpcs.find(r=>r.id===id)):null;
 const activity=actual?.label||(view.kind==='street'&&view.walking?'Marche dans le quartier':location&&location!=='street'?'Présence confirmée dans le lieu':null);
 const kind=view.kind==='room'&&location?'venue':view.kind==='street'?(view.walking?'moving':'street'):view.kind==='private'?'private':'unknown';
 const next=Object.hasOwn(PLACES,n.plan?.place)?placeNameLife(n.plan.place):null;
 return {kind,venueId:location,activity,planned:next?'Créneau prévu : '+next:null};
}
const residentDossiers=createResidentDossiers({residents:npcs,loreFor:getCharacterLifeProfile,
 workplaceFor:(id,m)=>{
  const career=careers.report(id,m),active=career?.phase==='active';
  const venueId=active?career.venue:LIFE_PROFILES[id]?.work;
  return venueId&&shareableResidentVenue(venueId)?{venueId,role:active?career.role:null}:null;
 },
 availableFor:dossierActivity,contributionFor:id=>RESIDENT_CIVIC_CONTRIBUTIONS[id],
 goalsFor:(id,m)=>residentGoals.report(id,m),intentFor:(id,m)=>residentGoals.currentIntent(id,m),
 tomorrowFor:(id,m)=>residentGoals.tomorrowIntent(id,m),skillsFor:id=>residentSkills.report(id),
 evidenceFor:id=>{
  const linked=linkedCivicEvidence(id,residentGoals.preparation(id));
  const photo=id==='diego'?diegoAlbum.published().slice(-1).map(p=>({minute:p.published.at,label:'Photo de la Galerie classée à la Mnémothèque.'})):[];
  return [...(linked?[linked]:[]),...photo,...recentContributionEvidence(id).map(e=>({...e,label:e.label.replace(/^Cindy /,'Un client ')}))];
 }});
const residentDossierTabs=new Map(),godDossierTabs=new Map();
let visibleResidentDossierKey='',agentsDossierSelected='nova',agentsDossierOpen=false;
function viewDossier(host,id,tabStore,refresh){
 const profile=residentDossiers.read(id,Math.floor(life.minute));
 if(!profile){host.replaceChildren(textEl('p','Cette fiche n’est pas disponible.','muted'));return;}
 renderResidentDossier(host,profile,{selectedTab:tabStore.get(id)||'today',onTab:tab=>{tabStore.set(id,tab);refresh();},placeName:placeNameLife});
}
function showResidentEmotions(host,id){
 const emotion=personalInitiatives.emotionFor(id,life.minute);
 if(emotion){
  const panel=textEl('section','','resident-influence resident-emotions');
  panel.append(textEl('h4','Émotions'));
  const gauges=textEl('div','','life-stats');
  for(const [name,value] of Object.entries(emotion.scores)){
   const label=textEl('label',name[0].toUpperCase()+name.slice(1)+' · '+value+'/100');
   const meter=document.createElement('meter');
   meter.min=0;meter.max=100;meter.value=value;meter.setAttribute('aria-label',name);
   label.append(meter);gauges.append(label);
  }
  panel.append(gauges);
  if(emotion.conversationEffect)panel.append(textEl('p','Influence récente d’une conversation : '+emotion.conversationEffect+'.','muted'));
  const habits=[['Nettoyer','clean'],['Ranger','tidy']].map(([label,task])=>label+' : '+homeTaskPerspective(id,task)?.label.toLocaleLowerCase('fr-CA'));
  panel.append(textEl('p','À la maison · '+habits.join(' · ')+'.','muted'));
  if(emotion.domesticEffect)panel.append(textEl('p','Effet récent du ménage · '+emotion.domesticEffect+'.','muted'));
  host.append(panel);
 }
}
function renderPeople(force=false){
 if(!peopleDialog.open)return;
 const id=directorSelect.value,tabs=residentDossierTabs,host=$('#residentDossier');
 const day=Math.floor(life.minute),key=[id,day,tabs.get(id)||'today',residentGoals.revision,training.revision,residentSkills.revision,diegoAlbum.revision,cityDirector.revision,crafting.revision,foodChain.revision,careers.revision,residentEmotions.revision,personalInitiatives.revision,life.paused].join(':');
 // Automatic refresh must not steal keyboard focus from a tab or disclosure.
 if(force||key!==visibleResidentDossierKey&&!host.contains(document.activeElement)){
  visibleResidentDossierKey=key;viewDossier(host,id,tabs,()=>renderPeople(true));showResidentEmotions(host,id);
 }
 renderCityActivities(force);
 if(force||$('#residentOperations').open||[...peopleDialog.querySelectorAll('[data-city-register]')].some(x=>x.open))
  renderPeopleOperations(force);
}
$('#residentOperations').ontoggle=()=>{if($('#residentOperations').open)renderPeopleOperations(true);};
for(const r of peopleDialog.querySelectorAll('[data-city-register]'))r.ontoggle=()=>{if(r.open)renderPeopleOperations(true);};
function renderPeopleOperations(force=false){
 if(!peopleDialog.open)return;
 const id=directorSelect.value,report=cityDirector.report(id);
 if(!report)return;
 const state=life.get(id),speaking=life.paused?[]:neighbourLife.speakingWith(id).map(peer=>life.get(peer)?.name).filter(Boolean);
 const evidence=routineEvidence(state),liveLocation=explore.residentLocator(id,{access:false}),usualPost=knownWorkplace(id);
 const observed=liveLocation.here&&!['private','unavailable','transit'].includes(liveLocation.kind)?visibleActionFor(renderNpcs.find(n=>n.id===id)):null;
 const hydration=cityWater.hydration(id,life.minute),paceWater=residentWater?.pace(id,life.minute)??1;
 const stamp=JSON.stringify([cityWater.bottle(id)?.portions,hydration.drank,paceWater,cityDirector.revision,cityDirector.expansion.revision,citySocial.revision,residentEmotions.revision,inventions.revision,training.revision,residentGoals.revision,residentSkills.revision,housing.revision,getRelationship(relationships,id),citizenMemory.revision,outings.revision,ambitions.revision,initiatives.revision,personalInitiatives.revision,careers.revision,alcohol.revision,nutrition?.revision,daybook.revision,renovation.revision,supply.revision,crafting.revision,influence.revision,id,Math.floor(life.minute),life.paused,report.credits,report.walking,state.plan?.key,evidence.state,speaking,liveLocation.kind,liveLocation.label,liveLocation.walking,liveLocation.publicArea?.id,liveLocation.benchSeated,usualPost,observed?.label]);
 if(!force&&stamp===peopleStamp)return;peopleStamp=stamp;
 const dl=$('#directorActor'),keepTraitsOpen=dl.querySelector('.director-traits')?.open===true;
 const selectedSame=dl.dataset.residentId===id,openLinks=new Set(selectedSame?[...dl.querySelectorAll('.relation-story[open]')].map(d=>d.dataset.partner):[]);
 const openSkills=new Set(selectedSame?[...dl.querySelectorAll('[data-skill-id][open]')].map(n=>n.dataset.skillId):[]);
 const keepMemoryOpen=selectedSame&&dl.querySelector('.resident-recall')?.open===true,
  keepPlayerHistoryOpen=selectedSame&&dl.querySelector('.resident-player-history')?.open===true;
 dl.dataset.residentId=id;
 dl.replaceChildren(textEl('h3',report.name),textEl('p','Projet · '+report.goal,'resident-project-label'),textEl('blockquote','« '+report.thought+' »'),
  textEl('p',`Solde ${report.credits} cr. · encaissé ${report.paid} cr. · dépensé ${report.spent} cr. · ${report.pantry} portion(s) · ${report.material} pièce(s)`),
  textEl('p',report.house||'Aucun projet de maison engagé.'));
 const bottle=cityWater.bottle(id);if(bottle)dl.append(textEl('p','Dans son sac · 1 gourde réutilisable · '+bottle.portions+'/'+bottle.capacity+' portions','survival-note'));
 dl.append(textEl('p','Eau bue aujourd’hui · '+hydration.drank+'/'+hydration.goal+' portions','survival-note'));
 const newRole=cityDirector.expansion.role(id);if(newRole)dl.append(textEl('p','Nouveau travail · '+newRole));
 const listing=ownership.resident(id),profile=getCharacterLifeProfile(id);
 const dining=cityDirector.diningStaff(id);
 const reputationLevel=residentReputation({...state,dining,publicRole:shareableResidentVenue(knownWorkplace(id))});
 const reputationLabels={discrete:'Discrète',public:'Des gens en ont entendu parler',milieu:'Connue dans son milieu',district:'Connue dans le quartier'};
 dl.append(textEl('p','Réputation professionnelle · '+reputationLabels[reputationLevel],'resident-project-label'));
 if(dining.served)dl.append(textEl('p','Service à table · '+dining.served+' repas servis'+(dining.served>=3?' · '+dining.average+'/5 selon leurs goûts':''),'muted'));
 const home=residentHousehold(id),look=styling.forActor(state);
 if(hasResidentSkate(id))dl.append(textEl('p','Équipement possédé : planche de skate à assistance.','survival-note'));
 const activity=textEl('div','','resident-now management-snapshot');
 const currentLog=daybook.report(id,{minute:life.minute,day:dayChoices.get(id),locate:locateNeighbour,presence:residentPresence});
 const leave=vacations.schedule(Math.floor(life.minute/1440));
 if(leave?.id===id)dl.append(textEl('p',leave.full?'Journée de congé au calendrier.':
  'Congé au calendrier · de '+formatWorldTime(leave.start)+' à '+(leave.end===1440?'minuit':formatWorldTime(leave.end))+'.','survival-note'));
 const day=renderDaybook(id,state,currentLog),currentDay=currentLog?.current,where=currentDay?.where||'Position non confirmée';
 const modeAir=airMobility.choice(id),rideAir=airMobility.active(id);
 if(modeAir)activity.append(textEl('p',(rideAir?'Transport aérien · '+AIR_RIDE_STATUS[rideAir.phase]+'. ': 'Dernier choix de transport · ')+(AIR_CHOICE_TEXT[modeAir.reason]||''),'director-event'));
 const archives=textEl('button','Voir son historique dans la ville','hint-button');
 archives.id='personObserverLink';
 archives.onclick=()=>{
  observerPersonReturn={id,scroll:peopleDialog.scrollTop};
  peopleDialog.close();cityObserver.openFor(id);$('#observerBackToPerson').hidden=false;
 };
 for(const work of renovation.reports().filter(p=>p.actor===id))dl.append(renovationCard(work));
 const activityNow=speaking.length?'Discute avec '+new Intl.ListFormat('fr-CA').format(speaking):liveLocation.benchSeated?'Prend une pause sur un banc':
  observed?.label||(['queued','waiting','traffic','planned'].includes(evidence.state)?formatRoutineEvidence(evidence,placeNameLife):currentDay?.activity||'Activité en cours non confirmée');
 activity.append(textEl('h4','En ce moment'),textEl('p',where+(life.paused?' · ville en pause':'')),textEl('p',activityNow),textEl('p','Activité prévue : '+(state.plan?.label||report.goal),'muted'),
  textEl('p','Lieu de travail habituel : '+placeNameLife(usualPost)+' (pas une position en direct).','muted'),
  textEl('p','Faim '+Math.round(state.hunger)+'/100 · énergie '+Math.round(state.energy)+'/100 · besoin des toilettes '+Math.round(state.toilet)+'/100','muted'),archives);dl.insertBefore(activity,dl.children[1]||null);if(day)dl.append(day);
 const effects=alcohol.report(id),body=nutrition?.report(id);
 if(effects.stage||effects.pending||body||paceWater<1){const card=textEl('section','','resident-influence');card.append(textEl('h4','État et effets'));
 if(paceWater<1)card.append(textEl('p','Soif · marche à '+Math.round(paceWater*100)+' % jusqu’à ce qu’une portion soit bue.'));
 if(effects.stage||effects.pending)card.append(textEl('p',effects.label+' · déplacements à '+Math.round(effects.moveFactor*100)+' %. L’effet se dissipe avec le temps vécu.'));
  if(body)card.append(textEl('p',body.weightKg+' kg · '+body.trendLabel+' · évolution progressive dans le jeu.'));
  dl.append(card);
 }
 const personal=histories[id]||[];
 if(personal.length){
  const myConversations=textEl('details','','resident-player-history');myConversations.open=selectedSame&&keepPlayerHistoryOpen;
  myConversations.append(textEl('summary','Tes échanges avec '+state.name));
  for(const m of personal)myConversations.append(textEl('p',(m.role==='user'?'Toi':state.name)+' : '+m.content,'director-event'));
  dl.append(myConversations);
 }
 const meetings=outings.report(id);
 const calendar=textEl('details','','resident-daybook');calendar.open=openResidentAgendas.get(id)??false;
 calendar.ontoggle=()=>{openResidentAgendas.set(id,calendar.open);if(calendar.open&&!calendar.querySelector('.resident-plans'))drawAgenda();};
 calendar.append(textEl('summary','Agenda personnel · '+state.name));
 const link=state.friend?citySocial.relation(id,state.friend):null,drives=residentDrives(state,link||{});
 const motives=personalInitiatives.report(id,life.minute)?.drives||drives;
 const contactStyle=publicContactTraits(id,life.minute);
 const goals=textEl('section','','resident-influence');goals.append(textEl('h4','Ce qui motive '+state.name),
  textEl('p',state.profile.goal),
  textEl('p','Sociabilité '+drives.sociability+'/100 · envie de compagnie '+drives.companionship+'/100 · affection '+drives.affection+'/100 · élan pour son projet '+motives.ambition+'/100'+(motives.curiosity===undefined?'':' · curiosité '+motives.curiosity+'/100'),'muted'));
 goals.append(textEl('p','Au contact des autres : '+contactStyle.temperament+' · '+contactStyle.conflict+'.','muted'));
 dl.append(goals,calendar);
 function drawAgenda(){
  const list=textEl('section','','resident-plans');
  const future=meetings.filter(m=>m.status==='planned').sort((a,b)=>a.start-b.start);
  list.append(textEl('h4','Rendez-vous confirmés'));
  if(!future.length)list.append(textEl('p','Aucun rendez-vous confirmé.','muted'));
  for(const m of future)list.append(textEl('p','Jour '+worldDay(m.start)+' · '+formatWorldTime(m.start)+' · '+(state.id===m.from?m.toName:m.fromName)+' '+m.where,'director-event'));
  list.append(textEl('h4','Prochains créneaux'));
  for(const slot of residentAgenda(id,life.minute,availablePlan))
   list.append(textEl('p','Jour '+worldDay(slot.start)+' · '+formatWorldTime(slot.start)+' → '+formatWorldTime(slot.end)+' · '+(slot.label||journalPlace(slot.place))+(slot.confirmed?' · rendez-vous confirmé':'')));
  calendar.append(list);
 }
 if(calendar.open)drawAgenda();
 if(meetings.length){
  dl.append(textEl('h4','Historique des invitations et sorties'));
  for(const m of meetings.slice(0,6)){
   const who=state.id===m.from?m.toName:m.fromName;
   dl.append(textEl('p',m.label+' avec '+who+' '+m.where+(m.start!==null?' · Jour '+worldDay(m.start)+' à '+formatWorldTime(m.start):'')+(m.reason?' · '+m.reason:''),'director-event'));
  }
 }
 if(home){
  dl.append(textEl('h4','Chez '+state.name),textEl('p',home.apartment.label+' · '+home.apartment.buildingLabel+' · étage '+home.apartment.floor+' · '+home.apartment.sizeLabel),
   textEl('p',`Frigo : ${home.fridge.used} / ${home.fridge.capacity} portions. Rangement : ${home.storage.used} / ${home.storage.capacity} places.`),
   textEl('p','Sur lui / elle : '+home.cargo.food+' portion(s), '+home.cargo.material+' pièce(s), '+(home.cargo.objects.map(x=>x.name).join(', ')||'aucun objet transporté')+'.'),
   textEl('p',residentMoves.get(id)?.stage==='looking'?'Projet : trouver un appartement plus grand.':residentMoves.get(id)?.stage==='moved'?'A déménagé dans un appartement plus grand.':''),
   textEl('p','Placard : '+home.containers.cabinet.materials+' pièce(s)'+(home.containers.cabinet.objects.length?' · '+home.containers.cabinet.objects.join(', '):'')+'.'),
   ...explore.getResidentContainers(id).filter(row=>row.location.mode==='resident').map(row=>textEl('p',bagLabel(row)+' · À '+state.name+' · '+describeBag(row,explore.luggage))),
   textEl('p','Penderie : '+(home.containers.wardrobe.objects.join(', ')||'vide')+'. Sur les meubles : '+(home.containers.shelf.objects.join(', ')||'aucun objet installé')+'.'),
   textEl('p',home.objects.length?'À la maison : '+home.objects.map(o=>o.name).join(', '):'Pas d’objet personnel installé pour le moment.'));
  if(home.cargo.objects.length)dl.append(textEl('p','Rapporte : '+home.cargo.objects.map(o=>o.name).join(', ')));
  for(const residence of home.residences.filter(r=>!r.primary))dl.append(textEl('p','Autre propriété : '+residence.label+(residence.interiorAccessible?'':' · extérieur seulement')));
  if(home.propertyGoal)dl.append(textEl('p',home.propertyGoal.short?'Épargne pour acheter une autre propriété : il manque '+home.propertyGoal.short+' cr.':'A trouvé une propriété abordable; peut aller la visiter.'));
 }else if(listing?.home)dl.append(textEl('p',listing.home.label+' · '+listing.home.buildingLabel+' · étage '+listing.home.floor));
 if(look)dl.append(textEl('h4','Goûts et tenue'),textEl('p','Couleur préférée : '+look.favorite.label+'. Tenue actuelle : '+look.outfit.label+'.'),textEl('p',look.taste.summary),textEl('p',look.taste.details));
 if(listing?.jobs.length){
  dl.append(textEl('h4','Travail et équipe'));
  for(const job of listing.jobs.slice(0,8))dl.append(textEl('p',job.name+' · '+(job.role==='operator'?job.operatorLabel:job.operatorName?'Équipe de '+job.operatorName:'Membre de l’équipe'),'director-event'));
 }
 if(listing){
  const firms=listing.manages.filter(v=>v.ownerId===id&&v.kind==='commerce');
  const staff=new Set(firms.flatMap(v=>v.employees)).size;
  const reserve=firms.length?Math.min(report.credits,12+staff*4):0;
  dl.append(textEl('h4','Situation économique'),textEl('p',firms.length?'Propriétaire de '+firms.map(v=>v.name).join(', ')+' · '+staff+' employé(s) distinct(s).':'Pas propriétaire d’un commerce. Son revenu principal vient de son travail ou de ses activités.'));
  dl.append(textEl('p',firms.length?'Capital disponible : '+report.credits+' cr. · dont '+reserve+' cr. à prévoir pour le prochain quart et les commandes. La réserve est un repère, pas un deuxième compte.':'Trésorerie personnelle : '+report.credits+' cr.'));
  dl.append(textEl('p','Recettes commerciales : '+(report.shopSales||0)+' cr. · paie versée à l’équipe : '+(report.shopPayroll||0)+' cr.','director-event'));
 }
 if(listing?.manages.length)dl.append(textEl('p','Contact sur place pour : '+listing.manages.map(v=>v.name).join(', ')));
 const earned=life.describe(id);
 const effect=influence.report(id,life.minute);
 const craft=crafting.report(id);
 const yourBond=getRelationship(relationships,id);
 const yours=textEl('section','','resident-influence');yours.append(textEl('h4','Tes liens avec '+state.name));
 for(const [label,value] of playerRelationMeters(yourBond,effect,{collaborated:Number(effect?.project?.stage===3)+Number(Boolean(craft?.request&&craft?.complete)),trade:Number(!!craft?.gifted)})){
  if(value===null){yours.append(textEl('p',label+' : pas de mécanique romantique avec Cindy pour l’instant.','muted'));continue;}
  const row=textEl('label',label+' · '+value+'/100');const meter=document.createElement('meter');
  meter.min=0;meter.max=100;meter.value=value;row.append(meter);yours.append(row);
 }
 dl.append(yours);
 const career=careers.report(id,life.minute);
 if(career){
  const card=textEl('details','','resident-influence');
  card.append(textEl('summary',career.phase==='active'?'Nouvel emploi · '+placeNameLife(career.venue):career.phase==='offered'?'Changement d’emploi accepté':'Piste d’emploi'),
   textEl('p',career.motive),textEl('p',career.role+' · Sélection : '+career.selector+' · Formation : '+career.mentor+' · '+formatWorldTime(career.start)+' à '+formatWorldTime(career.end)));
  if(career.phase==='considering'){
   card.append(textEl('p',career.qualificationReady?'Niveau de compétence requis atteint. L’essai et l’embauche restent à confirmer.':'Niveau '+SKILL_LEVELS[career.qualification.minimum].name+' requis dans le domaine du poste. Une formation puis une pratique vérifiée peuvent donner accès à l’orientation.'));
   if(career.handoffGap)card.append(textEl('p','En attente de relève : '+placeNameLife(career.handoffGap.place)+' · '+formatWorldTime(career.handoffGap.minute)+' sans relève au planning.'));
  }
  if(career.phase==='offered')card.append(textEl('p','L’ancien poste reste en vigueur jusqu’au premier quart : '+cinemaDate(career.activeAt)+'.'));
  dl.append(card);
 }
 const initiativeInfo=personalInitiatives.report(id,life.minute);
 if(initiativeInfo){
  const history=textEl('details','','resident-influence resident-initiative');
  history.append(textEl('summary','Initiative personnelle · '+(initiativeInfo.status?.label||'Pas encore commencée')),
   textEl('p','But : '+initiativeInfo.goal));
  if(initiativeInfo.status)history.append(textEl('p','Réaction à cette étape : '+initiativeInfo.status.feeling));
  history.append(textEl('p','En ce moment : '+initiativeInfo.emotion.nuance));

  history.append(textEl('p','Curiosité '+initiativeInfo.drives.curiosity+' · ambition '+initiativeInfo.drives.ambition+' · goût du risque '+initiativeInfo.drives.risk+' · sociabilité '+initiativeInfo.drives.sociability,'muted'));
  if(initiativeInfo.funding)history.append(textEl('p',initiativeInfo.funding.short?
   'Épargne pour l’essai : il manque '+initiativeInfo.funding.short+' cr. au-delà de sa réserve.':
   'Budget de l’essai : '+initiativeInfo.funding.cost+' cr., avec '+initiativeInfo.funding.reserve+' cr. gardés pour vivre. Une pièce doit aussi être disponible.'));
  if(initiativeInfo.target)history.append(textEl('p','Va chercher conseil auprès de '+initiativeInfo.target+'.'));
  for(const e of initiativeInfo.steps)history.append(textEl('p',formatWorldTime(e.minute)+' · '+e.label+' : '+e.note,'director-event'));
  dl.append(history);
 }
 for(const project of initiatives.report(id)){
  const section=textEl('details','','resident-influence resident-initiative');
  section.append(textEl('summary',project.project+' · '+project.label),textEl('p','Initiative de '+(life.get(project.actor)?.name||project.actor)+' : '+project.goal));
  for(const e of project.steps) section.append(textEl('p',formatWorldTime(e.minute)+' · '+e.label+' · '+(e.actor===id?e.partnerName:life.get(e.actor)?.name||e.actor)+' : '+e.note,'director-event'));
  dl.append(section);
 }
 if(effect)dl.append(influenceCard(state,effect));
 if(craft)dl.append(craftingCard(craft));
 const ordering=supply.report(id);
 if(ordering)dl.append(textEl('h4','Stock et commandes · '+ordering.name),textEl('p',ordering.stock+' · '+ordering.goods+(ordering.pending?' · '+ordering.pending.status:' · Pas de livraison attendue.')));
 if(earned.mood)dl.append(textEl('p','Humeur en ce moment : '+earned.mood));
 dl.append(textEl('h4','Compétences distinctes'),textEl('p','L’expérience générale de métier ('+state.xp+') est distincte des acquis vérifiés par domaine.','muted'));
 for(const skill of residentSkills.report(id)||[]){
  const details=textEl('details','','phone-row');details.dataset.skillId=skill.id;details.open=openSkills.has(skill.id);
  details.append(textEl('summary',skill.label+' · '+skill.rank+' · '+skill.xp+' XP'));
  if(skill.baseline)details.append(textEl('p',skill.baseline));
  if(skill.next)details.append(textEl('p','Vers '+skill.next.name+' : '+(skill.next.remaining?skill.next.remaining+' XP et ':'seuil XP atteint; reste ')+skill.next.test.toLowerCase()+'.'));
  if(skill.evidence.length)for(const proof of skill.evidence)details.append(textEl('p',formatWorldTime(proof.minute)+' · '+proof.label+' · +'+proof.xp+' XP','director-event'));
  else if(!skill.baseline)details.append(textEl('p','Aucune preuve de pratique enregistrée.','muted'));
  dl.append(details);
 }
 if(profile?.desire)dl.append(textEl('p','Ambition : '+profile.desire));
 if(report.shopSales||report.shopPayroll)dl.append(textEl('p',`Commerce : ${report.shopSales} cr. de ventes · ${report.shopPayroll} cr. de salaires versés`));
 if(report.cargo&&(report.cargo.pantry||report.cargo.material))dl.append(textEl('p',`Objets transportés : ${report.cargo.pantry} portion(s) · ${report.cargo.material} pièce(s)`));
 if(report.journey?.length){dl.append(textEl('h4','Derniers lieux atteints'),...report.journey.map(v=>textEl('p',formatWorldTime(v.minute)+' · '+v.label,'director-event')));}
 const network=citySocial.report(id);
 if(network){
  dl.append(textEl('h4','Envie de compagnie'),textEl('p',network.vision),textEl('p',network.romance,'muted'));
  for(const link of network.links){
   const entry=textEl('div','','director-relation');
   entry.append(textEl('strong',link.name+' · '+(link.label||link.status)+(link.colleagueVenue?' · '+link.colleagueVenue:'')));
   for(const [name,key] of [['Connaissance','familiarity'],['Collègues','colleague'],['Amitié','friendship'],['Amour','love'],['Rivalité','rivalry'],['Hostilité','enmity']]){
    if(!Number.isFinite(link[key]))continue;
    const label=textEl('label',name+' '+link[key]+' / 100'),gauge=document.createElement('meter');
    gauge.setAttribute('min','0');gauge.setAttribute('max','100');gauge.setAttribute('value',String(link[key]));gauge.dataset.gauge=key;label.append(gauge);entry.append(label);
   }
   const perspective=textEl('details','','relation-story');perspective.dataset.partner=link.id;perspective.open=openLinks.has(link.id);
   perspective.append(textEl('summary','Leur histoire et la suite possible'),textEl('h5','Passé'));
   if(link.past?.length)for(const e of link.past.slice(0,4)){
    perspective.append(textEl('p',`Jour ${worldDay(e.minute)} · ${formatWorldTime(e.minute)} · ${e.note}`));
    if(e.quote)perspective.append(textEl('p','« '+e.quote+' »','muted'));
   }else perspective.append(textEl('p','Un lien existe déjà, mais aucun de leurs échanges n’a encore été enregistré.','muted'));
   if(link.future)perspective.append(textEl('h5','Ce que '+state.name+' envisage'),textEl('p',link.future));
   entry.append(perspective);dl.append(entry);
  }
 }
 const canon=getCharacterLifeProfile(id),cognition=getCognitiveProfile(id);
 if(canon){
  const traits=document.createElement('details');traits.className='director-traits';traits.open=keepTraitsOpen;
  traits.append(textEl('summary','Personnalité, valeurs et ambitions'));
  for(const [label,value]of [['Caractère',life.get(id).personality],['Attention le plus souvent tournée vers',temporalFocus(id)],['Ambition',canon.desire],['Valeur et principe',canon.values],['Passion',canon.passion],['Besoin personnel',canon.needs],['Ce qui peut l’inquiéter',cognition?.emotion?.baseline],['Compétences',cognition?.competence?.expertise]]){
   if(value)traits.append(textEl('p',label+' : '+value));
  }
  dl.append(traits);
 }
 const civic=RESIDENT_CIVIC_CONTRIBUTIONS[id];
 if(civic){
  const panel=textEl('section','','director-traits');
  panel.append(textEl('h4','Son rôle dans Aurora'),textEl('p',civic.label),textEl('p','Qui en bénéficie : '+civic.recipient),
   textEl('p','Exemple à vérifier : '+civic.proof,'muted'));
  const proof=recentContributionEvidence(id);
  if(proof.length)panel.append(textEl('h5','Actions avec reçu dans la partie'),
   ...proof.map(e=>textEl('p','Jour '+worldDay(e.minute)+' · '+formatWorldTime(e.minute)+' · '+e.label,'director-event')));
  else panel.append(textEl('small','Exemple de scénario, pas une action déclarée accomplie.','muted'));
  dl.append(panel);
 }
 const recalled=citizenMemory.report(id);
 if(recalled.entries.length){
  const memory=textEl('details','','resident-recall');memory.open=keepMemoryOpen;memory.append(textEl('summary','Mémoire et envies'));
  if(recalled.want)memory.append(textEl('p','Ce qui lui trotte en tête : '+recalled.want));
  for(const e of recalled.entries.slice(0,5)){
   const name=life.get(e.source)?.name||e.source;
   memory.append(textEl('p',`Jour ${worldDay(e.minute)} · ${e.perspective==='said'?'Abordé avec':'Entendu de'} ${name} · ${e.text}`,'director-event'));
   if(e.resolution)memory.append(textEl('p','Ce qu’ils ont décidé : '+e.resolution,'muted'));
  }
  dl.append(memory);
 }
 if(network?.dossiers.length){
  dl.append(textEl('h4','Relevés à partager'));
  for(const row of network.dossiers)dl.append(textEl('p',row.topicLabel+' · '+row.other+' · '+row.status,'director-event'));
 }
 if(report.events.length)for(const row of report.events.slice(0,6))dl.append(directorEventText(row,false));
 else dl.append(textEl('p','Aucune transaction conservée pour cette personne pour le moment.','muted'));
 const aim=residentGoals.currentIntent(id,life.minute),tomorrow=residentGoals.tomorrowIntent(id,life.minute);
 if(tomorrow)dl.append(textEl('p','Demain, si le créneau le permet : '+tomorrow.label+' · '+placeNameLife(tomorrow.place),'director-event'));
 if(aim)dl.append(textEl('h4','Ce qui l’occupe ces temps-ci'),textEl('p',aim.label+' · '+placeNameLife(aim.place),'director-event'));
 const education=training.report(id);
 if(education&&(education.session||education.checkpoint||education.skills.length||education.work.length||education.mentorLearning.length)){
  dl.append(textEl('h4','Formation'));
  const active=education.session||education.checkpoint;
  if(active)dl.append(textEl('p',active.subject+' · avec '+active.mentorName+' · '+active.elapsed+' / '+active.duration+' minutes'+(education.checkpoint?' · en pause, travail conservé':''),'director-event'));
  for(const learned of education.skills)dl.append(textEl('p',learned.name+' · '+learned.points+' test(s) validé(s)','director-event'));
  for(const learned of education.mentorLearning.slice(0,3))dl.append(textEl('p','Ce que '+state.name+' retient comme formateur : '+learned.insight+' Prochaine fois : '+learned.nextTime,'director-event'));
  for(const attempt of education.work.slice(0,5)){
   const details=textEl('details',undefined,'observer-card');
   details.append(textEl('summary',formatWorldTime(attempt.minute)+' · '+attempt.subject+' · '+(attempt.verified?'compétence vérifiée':'test à reprendre')));
   details.append(textEl('p',attempt.artifact.title+' : '+attempt.artifact.result));
   for(const t of attempt.transcript)details.append(textEl('p',t.speaker+' · '+t.stage+' : '+t.text,'director-event'));
   dl.append(details);
  }
 }
 const school=training.center();
 $('#directorTraining').replaceChildren(textEl('p',school.name+' · à l’école · '+(school.operatorName||'Équipe de l’école')),
  textEl('p',school.open?'Un formateur est sur place.':'Aucun formateur sur place pour le moment.'),
  ...school.mentors.map(m=>{
   const details=textEl('details',undefined,'observer-card');
   details.append(textEl('summary',m.subject+' · '+m.name+(m.present?' · sur place':'')),
    textEl('p','Objectif : '+m.goal),textEl('p','Prérequis : '+m.prerequisite),
    textEl('p','Matériel fourni : '+m.materials+' Gratuit · '+school.duration+' min sur place.'));
   return details;
  }),
  ...school.trainees.map(m=>textEl('p',m.name+' suit « '+m.subject+' » avec '+m.mentorName+' ('+m.elapsed+' / '+m.duration+' min).','director-event')),
  ...training.events().slice(0,5).map(e=>textEl('p',formatWorldTime(e.minute)+' · '+e.note,'director-event')));
 const sharedProjects=ambitions.report(id);
 if(sharedProjects.length){
  dl.append(textEl('h4','Projets à réaliser avec d’autres'));
  for(const p of sharedProjects)dl.append(textEl('p',p.name+' · '+p.stage+' / '+p.total+' étapes · '+p.status,'director-event'),textEl('p',p.about));
 }
 $('#peopleAmbitions').replaceChildren(...ambitions.overview().map(p=>textEl('p',p.name+' · '+p.leadName+' · '+p.stage+' / '+p.total+' étapes · '+p.status+' · '+placeNameLife(p.place),'director-event')));
 const creative=inventions.report(id);
 if(creative.projects.length||creative.thoughts.length||creative.blocked){
  dl.append(textEl('h4','Idées et réalisations'));
  for(const item of creative.projects.slice(-4).reverse())dl.append(textEl('p',(item.finishedAt===null?'En cours : ':'Terminé : ')+item.label+'. '+item.note,'director-event'));
  if(creative.blocked?.note)dl.append(textEl('p','En attente : '+creative.blocked.note,'director-event'));
  for(const thought of creative.thoughts.slice(-2).reverse())dl.append(textEl('p','Pensée seulement : '+thought.text,'muted'));
 }
 const quantities=inventions.overview().stock;
 const shops=cityDirector.overview().wares||{};
 $('#directorGoods').replaceChildren(...Object.entries(shops).map(([id,count])=>textEl('p',(HOUSING_OBJECTS[id]?.name||id)+' · '+count+' en stock · '+placeNameLife(HOUSING_OBJECTS[id]?.venues[0])+' · '+(HOUSING_OBJECTS[id]?.price||0)+' cr.','director-event')),...Object.entries(INVENTION_RECIPES).map(([id,r])=>textEl('p',r.name+' : '+(quantities[id]||0)+' en stock · '+placeNameLife(r.places[0]),'director-event')));
 const venueList=$('#directorPlaceList');
 if(venueList.dataset.ownershipRevision!==String(cityDirector.expansion.revision)){
  venueList.dataset.ownershipRevision=String(cityDirector.expansion.revision);
  venueList.replaceChildren(...ownership.venues().sort((a,b)=>a.name.localeCompare(b.name,'fr')).map(v=>{
   const row=textEl('div','','director-event');
   row.append(textEl('strong',v.name),textEl('p','Administration : Écho'));
   if(v.staff.length)row.append(textEl('p','Équipe : '+v.staff.map(person=>person.name).join(', ')));
   else if(v.automated)row.append(textEl('p','Le service est automatisé.'));
   return row;
  }));
 }
}
function directorEventText(e,includeName){
 const name=includeName?(life.get(e.npc)?.name||e.npc)+' · ':'';
 const decision=['blocked','prop_no','bargain','outing_no','outing_missed'].includes(e.action)?'Refusé · ':['permit','prop_ok','outing_yes'].includes(e.action)?'Accepté · ':'';
 return textEl('p',formatWorldTime(e.minute)+' · '+name+decision+e.label+(e.cost?' · '+e.cost+' cr.':'')+' : '+e.note,'director-event');
}
function routeToDirectorLot(site){
 directorDialog.close();if(explore.indoors)explore.exit();
 player.yaw=Math.atan2(site.workX-player.x,-(site.z-player.z));player.pitch=0;
 toast(site.name+' · ouest de l’avenue, près de la Place des possibles · '+Math.round(Math.hypot(player.x-site.workX,player.z-site.z))+' m. Approche du petit repère lumineux.');
}
function openDirectorLot(site){
 const state=cityDirector.houses().find(h=>h.id===site.id);
 if(state)directorSelect.value=state.npc;
 openDirector();
 toast(site.name+(state?' · '+['Terrain réservé','Ossature montée','Maison terminée'][state.stage]:' · terrain libre'));
}
const housingDialog=$('#playerHousing'),housingRows=$('#playerHousingRows'),housingStatus=$('#playerHousingStatus');
const jobsDialog=$('#civicJobs'),jobsRows=$('#civicJobsRows'),jobsStatus=$('#civicJobsStatus');
function civicStaff(kind,minute=life.minute){
 const desk=CIVIC_DESKS[kind];if(!desk)return null;
 return getVenueServiceStatus(desk.venue,{minute,catalog:serviceCatalog,residents:npcs,residentLocations:explore.residentLocations()}).staffPresentIds.find(id=>desk.staff.includes(id))||null;
}
function atCivicDesk(kind){
 const desk=CIVIC_DESKS[kind],spot=explore.room?.hotspots?.find(v=>v.kind==='civic-office'&&v.office===kind);
 return started&&!life.paused&&explore.current?.venueId===desk?.venue&&!!spot&&Math.hypot(spot.x-player.x,spot.z-player.z)<=3.05;
}
function openCivicOffice(kind){
 keys={};joy={x:0,y:0};
 if(kind==='housing'){
  if(!housingDialog.open)housingDialog.showModal();
  const target=civicHousingSpotlight;civicHousingSpotlight=null;
  renderPlayerHousing();
  if(target){focusHousingOffer(target);const deed=housingRows.querySelector('[data-housing-deed="'+target+'"]');if(deed)deed.open=true;}
 }
 else if(kind==='jobs'){if(!jobsDialog.open)jobsDialog.showModal();renderCivicJobs();}
}
function openPlayerHousing(){openCivicOffice('housing');}
function civicDay(m){return 'jour '+worldDay(m)+' à '+formatWorldTime(m);}
function civicGo(kind,dialog){
 dialog.close();if(explore.current?.venueId===CIVIC_DESKS[kind].venue){toast('Approche-toi du comptoir et appuie sur F.');return;}
 explore.jumpToPlace('venue:'+CIVIC_DESKS[kind].venue);
}
function civicAddress(kind){
 const venue=CIVIC_DESKS[kind].venue,b=explore.catalog.buildings.find(b=>b.venueIds.includes(venue));
 const address=b?.address?.label||'',hours=serviceCatalog[venue]?.hours||'',actor=civicStaff(kind);
 return [placeNameLife(venue),address,hours,actor?'De service : '+npcName(actor):'Guichet fermé ou sans agent présent'].filter(Boolean).join(' · ');
}
const civicReasons={desk:'Un agent doit être présent; approche-toi du comptoir pendant sa permanence.',visit:'Visite d’abord le logement avec la clé temporaire.',reservation:'La réservation a expiré ou ne correspond plus.','active-reservation':'Ce logement est encore réservé. Tu peux revenir au comptoir pour signer sans demander une autre visite.',duplicate:'Une démarche est déjà ouverte.',funds:'Pas assez de crédits fictifs. Aucun débit.',capacity:'Le logement d’arrivée n’a pas assez de capacité. Les affaires restent à leur ancienne adresse.','invalid-home':'Choisis deux logements distincts avec les bons accès.',unavailable:'Le logement n’est pas disponible.',budget:'Le refuge n’a pas le budget pour confirmer maintenant.',practice:'L’essai ne montre pas encore la compétence demandée.',shift:'Travaille vingt minutes au poste avec ton tuteur, puis confirme le relevé avant la fin du quart.'};
function housingAction(result,ok){
 housingStatus.textContent=result?.ok?ok:civicReasons[result?.reason]||result?.reason||'Démarche non confirmée.';
 renderPlayerHousing();
}
let civicHousingFilter='',civicAffordable=false,civicMinStorage=0,civicHousingTier='all',civicHousingSpotlight=null,civicHousingReturn=null;
const housingCompare=new Set();
function showHousingOffer(id){
 const target=housingRows.querySelector('[data-housing-offer="'+id+'"]');
 if(!target)return;
 target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'});
}
function focusHousingOffer(id){
 if(!housingRows.querySelector('[data-housing-offer="'+id+'"]')){
  civicHousingFilter='';civicAffordable=false;civicMinStorage=0;civicHousingTier='all';renderPlayerHousing();
 }
 showHousingOffer(id);
}
function renderHousingComparison(host,all,wallet){
 const units=all.filter(u=>housingCompare.has(u.id));
 const header=textEl('div','','management-bar');
 header.append(textEl('h3','Comparer les logements'));
 if(units.length)header.append(actionButton('Effacer la comparaison',()=>{housingCompare.clear();renderPlayerHousing();}));
 host.append(header);
 if(units.length<2){
  host.append(textEl('p',units.length?'Ajoute une deuxième offre pour comparer.':'Sélectionne « Comparer » sur deux offres.','muted'));return;
 }
 const table=textEl('table','','housing-comparison-table');
 table.setAttribute('aria-label','Comparaison de deux logements');
 const heading=textEl('tr','');
 for(const label of ['Conditions',...units.map(u=>u.label)]){
  const th=textEl('th',label);th.scope='col';heading.append(th);
 }
 const thead=textEl('thead','');thead.append(heading);table.append(thead);
 const values=[
  ['Loyer pour 7 jours',u=>u.rent+' cr.'],
  ['Solde après le loyer',u=>wallet>=u.rent?(wallet-u.rent)+' cr.':'Il manque '+(u.rent-wallet)+' cr.'],
  ['Prix à l’achat',u=>u.price+' cr.'],
  ['Solde après l’achat',u=>wallet>=u.price?(wallet-u.price)+' cr.':'Il manque '+(u.price-wallet)+' cr.'],
  ['Étage',u=>u.floor],
  ['Frigo / placard / penderie',u=>[u.fridge,u.cabinet,u.wardrobe].join(' / ')]
 ];
 const tbody=textEl('tbody','');
 for(const [label,read] of values){
  const row=textEl('tr',''),th=textEl('th',label);th.scope='row';row.append(th,...units.map(u=>textEl('td',read(u))));tbody.append(row);
 }
 table.append(tbody);host.append(table,textEl('p','Ces montants sont des estimations. Une visite gratuite ne te fait rien payer.','muted'));
}

function renderPlayerHousing(){
 if(!housingDialog.open)return;
 const expanded=new Set([...housingRows.querySelectorAll('[data-housing-deed][open]')].map(el=>el.dataset.housingDeed));
 const states={available:'Disponible',rented:'Loué',owned:'À toi',expired:'Bail terminé · retrait des effets permis'},
 all=playerHousing.view(life.minute),wallet=explore.survivalView.credits,who=civicStaff('housing'),desk=atCivicDesk('housing');
 const top=textEl('div','','management-bar');
 top.append(textEl('strong',wallet+' cr. disponibles'),actionButton('Rejoindre la Régie',()=>civicGo('housing',housingDialog)));
 const tiers=textEl('nav','','case-views housing-tiers');tiers.setAttribute('aria-label','Gamme de logements');
 for(const [key,label] of [['all','Toutes'],...Object.entries(HOUSING_TIERS)]){
  const b=actionButton(label,()=>{civicHousingTier=key;renderPlayerHousing();housingRows.querySelector('[data-tier="'+key+'"]')?.focus({preventScroll:true});});
  b.dataset.tier=key;b.setAttribute('aria-pressed',String(key===civicHousingTier));tiers.append(b);
 }
 housingRows.replaceChildren(top,tiers);
 if(civicHousingReturn){const target=all.find(u=>u.id===civicHousingReturn);if(target)housingRows.append(actionButton('Reprendre l’offre : '+target.label,()=>focusHousingOffer(target.id)));}
 const comparison=textEl('details','','management-more housing-comparison');
 comparison.open=housingCompare.size===2;comparison.append(textEl('summary','Comparaison · '+housingCompare.size+'/2'));
 if(housingCompare.size)renderHousingComparison(comparison,all,wallet);
 else comparison.append(textEl('p','Sélectionne « Comparer » sur deux offres.'));
 housingRows.append(comparison);
 const conditions=textEl('details','','management-more');
 conditions.append(textEl('summary','Filtres et conditions'),textEl('p',civicAddress('housing')+' · Le loyer est prépayé pour sept jours du jeu. Ni dépôt, ni frais, ni renouvellement automatique.'));
 const filters=textEl('div',''),search=document.createElement('input');search.type='search';search.value=civicHousingFilter;search.placeholder='Chercher un nom, une adresse ou une rue';
 const box=document.createElement('input');box.type='checkbox';box.checked=civicAffordable;const checkbox=textEl('label',' Seulement les loyers dans mon budget');checkbox.prepend(box);
 const spaces=document.createElement('input');spaces.type='number';spaces.min='0';spaces.max='25';spaces.value=String(civicMinStorage);const capacity=textEl('label','Places de placard minimum : ');capacity.append(spaces);
 const filter=actionButton('Filtrer le registre',()=>{civicHousingFilter=search.value.trim().slice(0,80);civicAffordable=box.checked;civicMinStorage=Math.min(25,Math.max(0,Number(spaces.value)||0));renderPlayerHousing();});
 filters.className='request-field';search.setAttribute('aria-label','Chercher un logement');filters.append(search,checkbox,capacity,filter);conditions.append(filters);conditions.open=Boolean(civicHousingFilter||civicAffordable||civicMinStorage);housingRows.append(conditions);
 const grid=textEl('div','','management-grid');housingRows.append(grid);
 let visible=0;
 const tierOrder=Object.keys(HOUSING_TIERS);
 for(const u of all.sort((a,b)=>tierOrder.indexOf(a.tier)-tierOrder.indexOf(b.tier)||a.rent-b.rent)){
  const b=explore.catalog.buildings.find(b=>b.playerHomes?.[u.id]);if(!b)continue;
  const floor=b.roomFloors.apartments[u.id];
  const norm=s=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
  if(civicHousingTier!=='all'&&u.tier!==civicHousingTier||civicHousingFilter&&!norm(u.label+' '+b.address.label).includes(norm(civicHousingFilter))||civicAffordable&&u.rent>wallet||u.cabinet<civicMinStorage)continue;
  visible++;
  const tile=textEl('article','','management-tile'),r=civicOffices.housing(u.id),visit=civicOffices.canVisit(u.id,life.minute),held=r?.hold>life.minute;
  tile.dataset.housingOffer=u.id;tile.tabIndex=-1;
  const compared=housingCompare.has(u.id);
  const toggle=actionButton(compared?'Retirer du comparatif':'Comparer',()=>{
   if(!compared&&housingCompare.size>=2){housingStatus.textContent='Retire une des deux offres avant d’en ajouter une autre.';comparison.open=true;return;}
   if(compared)housingCompare.delete(u.id);else housingCompare.add(u.id);
   renderPlayerHousing();
   if(housingCompare.size===2)housingRows.querySelector('.housing-comparison > summary')?.focus();else showHousingOffer(u.id);
  });
  toggle.setAttribute('aria-pressed',String(compared));
  const card=textEl('details','','management-more'),actions=textEl('div','','management-actions');
  card.dataset.housingDeed=u.id;card.open=expanded.has(u.id);
  tile.append(textEl('small',HOUSING_TIERS[u.tier]+' · '+states[u.status],'management-tag'),textEl('h3',u.label),textEl('p',u.style+' · Étage '+floor,'muted'),
   textEl('p',u.rent+' cr. / sem.  ·  '+u.price+' cr. à l’achat','management-price'),actions,card);
  card.append(textEl('summary','Adresse, rangements et contrat'),
   textEl('p',b.address.label+' · Étage '+floor+' · Porte '+b.doorNumbers.apartments[u.id]+(civicOffices.primary===u.id?' · Domicile principal':'')),
   textEl('p','Frigo '+u.fridge+' · Placard '+u.cabinet+' · Penderie '+u.wardrobe+' places.'));

  if(u.until&&u.status==='rented'){
   const remaining=u.until-life.minute;
   card.append(textEl('p',(remaining<1440?'Échéance proche : ':'')+'bail payé jusqu’au '+civicDay(u.until)+'.'));
   if(desk&&who)card.append(actionButton('Examiner le renouvellement · '+u.rent+' cr.',()=>{
    housingStatus.replaceChildren(textEl('span','Ajouter sept jours à ton bail pour '+u.rent+' cr. ? Aucun renouvellement automatique. '),
     actionButton('Confirmer le renouvellement',()=>housingAction(civicOffices.renew(u.id,u.until,life.minute,atCivicDesk('housing')),'Bail renouvelé; reçu au registre.')),
     actionButton('Annuler',()=>{housingStatus.textContent='Aucun crédit débité.';}));
   }));
  }
  if(u.status==='available'&&!visit&&!held){
   if(r?.visit===null)actions.append(textEl('span','Clé de visite en attente','management-tag'),
    actionButton('Explorer le quartier en attendant',()=>{housingDialog.close();openCityStories();}));
   else if(r?.visit!=null)card.append(textEl('p','Clé de visite expirée. Tu peux en demander une nouvelle.'));
   if(r?.visit!==null||desk&&who)actions.append(actionButton(desk&&who?'Obtenir la clé de visite':'Demander une visite',()=>{
    const result=civicOffices.requestVisit(u.id,life.minute,atCivicDesk('housing'));
    housingAction(result,result.ready?'Clé temporaire prête. Tu peux visiter le logement en 3D, sans débit.':'Demande enregistrée. La Régie la traite à sa permanence; regarde aussi tes textos.');
   },'primary'));
  }
  if(visit&&u.status==='available')card.append(textEl('p','Clé gratuite jusqu’au '+civicDay(r.visit+1440)+' · '+(r.visited!==null?'Logement visité.':'Visite libre, sans contrat ni débit.')),
   );
  if(visit&&u.status==='available')actions.append(actionButton('Visiter en 3D',()=>{if(explore.visitRentalApartment(u.id)){civicHousingReturn=u.id;housingDialog.close();}},'primary'));
  if(u.status!=='available')actions.append(actionButton('Aller à ce logement',()=>{housingDialog.close();explore.jumpToPlace('apartment:'+u.id);}));
  if(['rented','expired'].includes(u.status)&&!visit&&!held){
   if(r?.visit===null)card.append(textEl('p','Démarche en attente à la Régie.'));
   if(r?.visit!==null||desk&&who)card.append(actionButton('Préparer un achat',()=>{
    const result=civicOffices.requestVisit(u.id,life.minute,atCivicDesk('housing'));
    housingAction(result,result.ready?'Va au logement, puis reviens au comptoir pour réserver l’achat.':'Démarche enregistrée à la Régie.');
   }));
  }
  if(held){
   card.append(textEl('p','Réservé pour '+(r.mode==='buy'?'l’achat':'la location')+' jusqu’au '+civicDay(r.hold)+'. Aucun débit avant signature.'));
   if(desk&&who)card.append(actionButton('Signer et payer · '+(r.mode==='buy'?u.price:u.rent)+' cr.',()=>{
    housingAction(civicOffices.finish(u.id,r.mode,life.minute,atCivicDesk('housing')),'Contrat réglé. La clé permanente ou le bail est dans le registre.');
   }));
  }else if(desk&&who&&typeof r?.visited==='number'&&visit&&u.status!=='owned'){
   for(const [mode,name] of [['rent','louer'],['buy','acheter']])card.append(actionButton('Réserver pour '+name,()=>housingAction(civicOffices.reserve(u.id,mode,life.minute,atCivicDesk('housing')),'Réservé pour deux heures du jeu. Lis les conditions, puis signe si tout te convient.')));
  }
  if(r)card.append(actionButton('Annuler cette démarche',()=>{civicOffices.cancel(u.id,life.minute);housingStatus.textContent='Démarche annulée. Aucun crédit débité.';renderPlayerHousing();}));
  if(desk&&who&&['owned','rented'].includes(u.status)){
   for(const from of all.filter(x=>x.id!==u.id&&x.bins&&Object.values(x.bins).some(bin=>Object.keys(bin).length))){
    card.append(actionButton('Préparer le déménagement depuis '+from.label,()=>{
     housingStatus.replaceChildren(textEl('span','Les trois rangements seront transférés ensemble si tout entre. Le bail quitté est annulé sans remboursement; un logement acheté reste à ton nom. '),
      actionButton('Confirmer le déménagement',()=>housingAction(civicOffices.move(from.id,u.id,life.minute,atCivicDesk('housing')),'Affaires transférées sans perte. Nouvelle adresse principale : '+u.label+'.')),
      actionButton('Annuler',()=>{housingStatus.textContent='Rien n’a bougé.';}));
    }));
   }
  }
  actions.append(toggle);grid.append(tile);
 }
 if(!visible)housingRows.append(textEl('p','Aucun logement ne correspond à ces critères. Élargis la zone, le prix ou la capacité requise.'));
 const recent=civicOffices.journal().filter(r=>['rent','buy','move'].includes(r.type)).slice(0,8);
 if(recent.length){const records=textEl('details','','management-more');records.append(textEl('summary','Contrats et reçus'),...recent.map(r=>textEl('p',civicDay(r.minute)+' · '+npcName(r.actor)+' · '+r.type.replace('rent','Loyer payé').replace('buy','Achat payé').replace('move','Déménagement')+' · '+(all.find(u=>u.id===r.target)?.label||r.target)+(r.cost?' · '+r.cost+' cr.':''))));housingRows.append(records);}
 if(desk&&civicOffices.job?.phase==='signed')housingRows.append(jobShiftCard());
}
function refugeShiftLine(minutes){
 return 'Minutes de travail observées : '+minutes+' / '+CINDY_JOB.duration+'. Vérifie les dates et isole les caisses non conformes.';
}
function refreshRefugeShift(){
 if(!housingDialog.open||civicOffices.job?.phase!=='signed')return;
 const card=housingRows.querySelector('[data-refuge-shift]');
 if(!card)return;
 const view=civicOffices.shiftView(life.minute,atCivicDesk('housing'));
 const stamp=view.state+':'+civicWorking;
 if(card.dataset.refugeShift!==stamp){card.replaceWith(jobShiftCard(view));return;}
 const progress=card.querySelector('[data-refuge-progress]');
 if(progress&&progress.dataset.refugeProgress!==String(view.minutes)){
  progress.dataset.refugeProgress=String(view.minutes);progress.textContent=refugeShiftLine(view.minutes);
 }
}
function jobShiftCard(view=civicOffices.shiftView(life.minute,atCivicDesk('housing'))){
 const status=civicOffices.job,card=textEl('article','','phone-row');
 card.dataset.refugeShift=view.state+':'+civicWorking;
 card.append(textEl('strong','Quart du refuge'),textEl('p','Horaire 20:20–00:20. Tuteur : '+npcName(CINDY_JOB.tutor)+' · Début '+civicDay(status.start)+'.'));
 if(view.state==='paid')card.append(textEl('p','Relevé déjà payé pour ce quart : '+CINDY_JOB.wage+' crédits fictifs.'));
 else if(view.state==='waiting')card.append(textEl('p','Le quart est commencé. Attends que Véga soit au comptoir.'));
 else if(view.state==='ready'||view.state==='working'){
  if(!civicWorking)card.append(actionButton('Commencer l’inventaire avec Véga',()=>{civicWorking=true;renderPlayerHousing();}));
  if(civicWorking){
   const progress=textEl('p',refugeShiftLine(view.minutes));progress.dataset.refugeProgress=String(view.minutes);card.append(progress);
   for(const [label,proof] of [['Mélanger les caisses à vérifier','mix'],['Isoler les caisses à vérifier, puis remettre le relevé','stock-count-verified']])card.append(actionButton(label,()=>{
    const r=civicOffices.collect(life.minute,atCivicDesk('housing'),proof);
    if(r.ok)civicWorking=false;housingAction(r,'Relevé vérifié. '+r.wage+' crédits fictifs ajoutés à ton sac.');
   }));
  }
 }else card.append(textEl('p','Le travail démarre uniquement au comptoir du refuge, pendant le quart, avec Véga réellement sur place.'));
 return card;
}
function renderCivicJobs(){
 if(!jobsDialog.open)return;
 const desk=atCivicDesk('jobs'),who=civicStaff('jobs'),status=civicOffices.job,job=CINDY_JOB;
 const stage=({applied:'Entretien',offered:'Offre à décider',signed:'Contrat signé'})[status?.phase]||'Tu peux postuler';
 const spotlight=textEl('article','','management-tile management-job');
 const roleDetails=textEl('details','','management-more');
 roleDetails.append(textEl('summary','Mission et compétences'),textEl('p',job.description+' Compétences évaluées : '+job.skills+'.'));
 spotlight.append(textEl('small','POUR TOI · '+stage,'management-tag'),textEl('h3',job.role),textEl('p',job.wage+' cr. par relevé · 20:20–00:20','management-price'),textEl('p',placeNameLife(job.venue)+' · Tuteur : Véga','muted'));
 jobsRows.replaceChildren(spotlight);
 const act=(r,ok)=>{jobsStatus.textContent=r?.ok?ok:civicReasons[r?.reason]||'Démarche indisponible.';renderCivicJobs();};
 if(!status||['declined','left'].includes(status.phase)){
  if(cityDirector.civicWageAvailable(job.wage))spotlight.append(actionButton('Déposer ma candidature',()=>act(civicOffices.apply(life.minute),'Candidature déposée. Reviens au comptoir pour la mise en situation avec un conseiller.'),'primary'));
  else spotlight.append(textEl('p','Poste suspendu : aucun financement disponible.'));
 }else if(status.phase==='applied'){
  spotlight.append(textEl('p',desk&&who?'Entretien : une caisse est étiquetée « Vérifier ». Que fais-tu avant de compter les stocks ?':'Candidature en attente de mise en situation au guichet, pendant les heures d’un conseiller.'));
  if(desk&&who)for(const [choice,proof] of [['Je la mélange au stock disponible','mix'],['Je la sépare et je note son numéro de lot','separate-check-lot']])spotlight.append(actionButton(choice,()=>act(civicOffices.trial({minute:life.minute,onSite:atCivicDesk('jobs'),proof}),'Essai réussi. Offre disponible; rien ne t’oblige à accepter.')));
 }else if(status.phase==='offered'){
  spotlight.append(textEl('p','Offre ouverte. Après signature, le quart commence le lendemain; le salaire suit la présence réelle et le relevé.'));
  if(desk&&who)for(const [choice,accept] of [['Accepter le poste',true],['Décliner le poste',false]])spotlight.append(actionButton(choice,()=>act(civicOffices.decide({minute:life.minute,onSite:atCivicDesk('jobs'),accept}),accept?'Offre acceptée. Vérifie la date de début ci-dessous.':'Offre refusée; aucun engagement.')));
 }else if(status.phase==='signed'){
  spotlight.append(textEl('p','Contrat signé · Début '+civicDay(status.start)+'.'),actionButton('Rejoindre le refuge pour mon quart',()=>civicGo('housing',jobsDialog)));
  if(desk&&who)spotlight.append(actionButton('Quitter le poste',()=>{if(civicOffices.quit(life.minute,atCivicDesk('jobs'))){civicWorking=false;jobsStatus.textContent='Départ enregistré; le poste est de nouveau vacant.';renderCivicJobs();}}));
 }
 spotlight.append(actionButton('Rejoindre le Centre',()=>civicGo('jobs',jobsDialog)),roleDetails);
 const jobGrid=textEl('div','','management-grid');jobsRows.append(textEl('h3','Postes du quartier'),jobGrid);
 for(const v of careers.listings(life.minute)){
  const visual=textEl('article','','phone-row');
  visual.append(textEl('strong',v.role),textEl('p',placeNameLife(v.place)+' · Sélection : '+v.selector+' · Formation pratique : '+v.mentor+' · '+formatWorldTime(v.start)+'–'+formatWorldTime(v.end)+' · '+(v.filled?(life.minute>=v.firstShift?'Pourvu et en vigueur':'Contrat signé · premier quart '+cinemaDate(v.firstShift)):!v.authorized?'En attente : aucune personne autorisée à recruter':!v.funded?'Financement insuffisant':v.handoffGap?'En attente de relève : '+placeNameLife(v.handoffGap.place)+' · '+formatWorldTime(v.handoffGap.minute)+' sans relève au planning':'Vacant et financé')));
  if(!v.filled){visual.append(textEl('p','Candidature → sélection selon les compétences → mise en situation avec le tuteur → offre à accepter → premier quart.','muted'));const requirement=residentSkills.report(v.id==='audio'?'lucas':'emma')?.find(x=>x.id===v.qualification.skill);visual.append(textEl('p',(requirement?.label||'Compétence')+' : '+SKILL_LEVELS[v.qualification.level].name+' → '+SKILL_LEVELS[v.qualification.minimum].name+' requis. '+(v.qualificationReady?'Niveau de compétence atteint.'+(v.handoffGap?' L’essai attend la relève.':''):'Passer par Les Repères pour progresser.')));}
  if(v.referral)visual.append(textEl('p',v.referral==='pending'?'Le conseiller attend de voir le candidat.':v.referral==='declined'?'Le candidat a refusé ou la piste n’est plus viable.':'Le candidat a reçu l’offre au Centre; l’essai avec le tuteur reste à faire.'));
  else if(v.open&&desk&&who)visual.append(actionButton('Signaler une piste au conseiller',()=>act({ok:careers.refer(v.id,life.minute,civicStaff('jobs'))},'Le conseiller retiendra cette piste. Le candidat garde le choix.')));
  jobGrid.append(visual);
 }
 const coverage=textEl('details','','management-more');coverage.append(textEl('summary','Disponibilité des comptoirs'));jobsRows.append(coverage);
 for(const id of ['bar','vetements','electronique','cinema','epicerie','place','ecole']){
  const c=getVenueServiceStatus(id,{minute:life.minute,catalog:serviceCatalog,residents:npcs,residentLocations:explore.residentLocations()});
  if(!c.deskOpen&&c.staffExpectedIds.length)coverage.append(textEl('p',placeNameLife(id)+' · '+c.label));
  else coverage.append(textEl('p',placeNameLife(id)+' · '+(c.deskOpen?'En poste : '+c.staffPresentIds.map(npcName).join(', '):'Guichet fermé')+' · '+c.hours));
 }
}
$('#playerHousingButton').onclick=openPlayerHousing;
$('#playerHousingClose').onclick=()=>housingDialog.close();
$('#civicJobsButton').onclick=()=>openCivicOffice('jobs');
$('#civicJobsClose').onclick=()=>jobsDialog.close();
const economyDialog=$('#cityEconomy'),economyPerson=$('#economyPerson'),economyCategory=$('#economyCategory'),economyPeriod=$('#economyPeriod');
for(const person of [...npcs].sort((a,b)=>a.name.localeCompare(b.name,'fr'))){const option=textEl('option',person.name);option.value=person.id;economyPerson.append(option);}
for(const [key,name] of Object.entries(ECONOMY_CATEGORIES)){const option=textEl('option',name);option.value=key;economyCategory.append(option);}
const creditText=value=>Number.isFinite(value)?new Intl.NumberFormat('fr-CA').format(value)+' cr.':'Non indiqué';
function renderEconomy(){
 if(!economyDialog.open)return;
 const data=createEconomyView({director:cityDirector,residents:npcs,minute:life.minute,
  filter:{residentId:economyPerson.value,category:economyCategory.value,period:economyPeriod.value},limit:60});
 $('#economyAsOf').textContent='Relevé · Jour '+worldDay(life.minute)+' · '+formatWorldTime(life.minute)+(life.paused?' · ville en pause':'');
 const balanceCard=(title,value)=>{
  const article=textEl('article','');article.append(textEl('h3',title),textEl('strong',value));return article;
 };
 const units=(n,unit)=>Number.isInteger(n)?n+' '+unit:'Non indiqué';
 $('#economyBalances').replaceChildren(balanceCard('Caisse de la ville',creditText(data.balances.treasury)),
  balanceCard('Ton portefeuille',creditText(explore.survivalView.credits)),
  balanceCard('Portefeuilles des habitants',creditText(data.balances.walletTotal)),
  balanceCard('Réserve de nourriture',units(data.stocks.food,'portion(s)')),
  balanceCard('Réserve de matériaux',units(data.stocks.materials,'pièce(s)')));
 const venueLedgerButton=textEl('button','Budgets des lieux · Révision de God','hint-button');
 venueLedgerButton.onclick=()=>openCityPhone('venue-budgets');$('#economyBalances').append(venueLedgerButton);
 for(const d of cityDirector.diningRows()){
  const restaurant=balanceCard(placeNameLife(d.place),d.label+(d.customers>=3?' · '+d.average+'/5':''));
  restaurant.append(textEl('p',d.meals+' repas servis · '+d.customers+' habitants différents · '+d.regulars+' déjà revenus','muted'));
  $('#economyBalances').append(restaurant);
 }
 const circuit=playerShop.circuit();
 if(circuit){
  const e=circuit.energy;
  $('#economyBalances').append(balanceCard(circuit.town,units(circuit.stock,'banane(s) en réserve')+' · '+creditText(circuit.cr)+' reçus'),
   balanceCard('Circuit de transport',e.available+' libres · '+e.inTransit+' en transport · '+e.recovering+' en récupération'));
  const cargo=circuit.export;
  if(cargo){
   const buyer=balanceCard('Ventes à '+circuit.town,cargo.delivered+' banane(s) du Jardin livrée(s) · '+creditText(cargo.balance-cargo.held)+' disponibles chez l’acheteur');
   if(cargo.pending)buyer.append(textEl('p',npcName(cargo.pending.grower)+' : '+cargo.quantity+' bananes en transport · '+cargo.pending.remaining+' min de jeu · '+creditText(cargo.held)+' réservés, pas encore versés.'));
   if(cargo.receipt)buyer.append(textEl('p','Dernier reçu '+cargo.receipt.id+' : '+npcName(cargo.receipt.grower)+' · '+creditText(cargo.total)+' encaissés à '+formatWorldTime(cargo.receipt.arrivedAt)+'.'));
   if(!cargo.pending&&!cargo.receipt)buyer.append(textEl('p','Le Jardin peut expédier un surplus. Les demandes locales passent d’abord.'));
   $('#economyBalances').append(buyer);
  }
 }
 $('#economyCount').textContent=data.stats.matches?data.stats.shown+' sur '+data.stats.matches+' opération(s) · '+creditText(data.stats.volume)+' dans la sélection du journal.':
  'Aucun mouvement consigné pour ce filtre. Le jeu continue pendant la lecture.';
 const ledger=$('#economyLedger');
 ledger.replaceChildren(...data.ledger.map(e=>{
  const tr=textEl('tr',''),operation=textEl('td',''),time='J'+worldDay(e.minute)+' '+formatWorldTime(e.minute);
  operation.append(textEl('strong',e.label),textEl('span',e.note||'Opération du journal'));
  const transfer=e.amount>0?(e.from?.name||'Origine non notée')+' → '+(e.to?.name||'Destinataire non noté'):
   e.from?.name?(e.to?.name?e.from.name+' → '+e.to.name:e.from.name):'Sans paiement';
  const party=textEl('td',transfer);
  if(e.venue)party.append(textEl('p',placeNameLife(e.venue),'muted'));
  tr.append(textEl('td',time),operation,party,textEl('td',e.amount>0?creditText(e.amount):'Sans paiement'));return tr;
 }));
 if(!data.ledger.length){const row=textEl('tr',''),cell=textEl('td','Aucune opération dans ce relevé.');cell.colSpan=4;row.append(cell);ledger.append(row);}
 $('#economyAccounts').replaceChildren(...data.accounts.map(a=>{
  const tr=textEl('tr',''),name=textEl('th',a.name);name.scope='row';tr.append(name,...[a.wagesEarned,a.spent,a.salesRevenue,a.payrollPaid,a.credits].map(x=>textEl('td',creditText(x))));return tr;
 }));
}
function openEconomy(){keys={};joy={x:0,y:0};if(!economyDialog.open)economyDialog.showModal();renderEconomy();}
$('#cityEconomyButton').onclick=openEconomy;
$('#economyRefresh').onclick=renderEconomy;
for(const filter of [economyPerson,economyCategory,economyPeriod])filter.onchange=renderEconomy;
function openDirector(){keys={};joy={x:0,y:0};if(!directorDialog.open)directorDialog.showModal();renderDirector(true);}
function godSkillGaugeForm({running,residentId,openProfile}){
 const gauges=textEl('details',''),gaugeForm=document.createElement('form');
 gauges.append(textEl('summary','Créer une jauge de God'));
 const label=document.createElement('input');label.type='text';label.required=true;label.minLength=3;label.maxLength=60;
 label.placeholder='Ex. Réglage des lampes';
 const source=document.createElement('select');source.required=true;
 const prompt=textEl('option','Choisir une preuve du jeu');prompt.value='';source.append(prompt);
 for(const [key,title]of Object.entries(GOD_SKILL_SOURCES)){
  const option=textEl('option',title);option.value=key;source.append(option);
 }
 const field=(title,control)=>{const l=textEl('label',title+' ');l.append(control);return l;};
 const add=textEl('button','Créer à 0 XP');add.type='submit';add.disabled=!running;
 const feedback=textEl('p',running?'':'Reprends la partie pour créer une jauge.','muted');feedback.setAttribute('role','status');
 gaugeForm.append(textEl('p','Pour l’habitant sélectionné ci-dessus. Seule une nouvelle preuve du jeu fera monter la jauge.'),
  field('Nom de la compétence',label),field('Preuve à reconnaître',source),
  actionButton('Suggérer une jauge',()=>{
   const proposed=residentSkills.suggestGodSkill(residentId());
   if(!proposed){feedback.textContent='Aucune nouvelle jauge attestable pour cet habitant.';return;}
   label.value=proposed.label;source.value=proposed.source;
   feedback.textContent='Proposition de God. Tu peux la modifier avant de créer la jauge.';
  }),add,feedback);
 gaugeForm.addEventListener('submit',event=>{
  event.preventDefault();
  if(!started||!worldSession.owned||life.paused||document.hidden){feedback.textContent='Reprends la partie pour créer une jauge.';return;}
  const result=residentSkills.defineGodSkill({actor:residentId(),label:label.value,source:source.value},Math.floor(life.minute));
  if(!result.ok){
   feedback.textContent=({duplicate:'Ce nom ou ce type de preuve est déjà associé à une jauge de cet habitant.',
    limit:'Limite de jauges atteinte.',invalid:'Utilise un nom distinct (3 à 60 caractères) et choisis une preuve du jeu.'})[result.reason];return;
  }
  const saved=saveLife();
  openProfile();gaugeForm.reset();
  feedback.textContent=result.label+' a été créée à 0 XP.'+(saved?'':' La sauvegarde est indisponible.');
 });
 gauges.append(gaugeForm);return gauges;
}
const agentsDialog=$('#agentsDialog'),agentSearch=$('#agentsSearch');
let agentView='open';
const agentCaseStates=Object.freeze({
 observed:'Signalement reçu',queued:'Mission en file',awaiting:'Attend une preuve dans le jeu',
 verified:'Résultat vérifié',suspended:'En pause',cancelled:'Suivi annulé',archive:'Version ou partie précédente',
 no_builder:'Bloqué : aucun atelier raccordé',waiting:'Attente de reprise',delegated:'Mandat transmis',
 test_failed:'Essai en échec',tested:'Testé, pas encore activé',active:'Activé, effet à vérifier'
});
const agentNext=Object.freeze({
 queued:'Le spécialiste doit prendre le dossier.',awaiting:'Observer l’action ou l’effet dans le jeu.',
 observed:'Préciser le problème ou l’orienter vers un spécialiste.',no_builder:'Un atelier de développement est nécessaire.',
 waiting:'Reprendre le dossier avant un nouvel essai.',delegated:'Attendre un résultat de l’atelier.',
 tested:'L’activation n’a pas encore eu lieu.',active:'Vérifier l’effet dans la scène.',
 test_failed:'Corriger le problème et refaire les tests.'
});
let agentsRenderKey='',agentPageLimit=24,agentsReturn=null,agentsGoalOpen=false,agentsCivicOpen=false,agentsGoalSelected='';
const agentGoalCardsOpen=new Set();
function renderAgents(force=false){
 if(!agentsDialog.open&&!force)return;
 const running=started&&worldSession.owned&&!life.paused&&!document.hidden;
 const key=[godTeam.revision,godWorkshop.revision,residentGoals.revision,residentSkills.revision,foodChain.revision,Math.floor(life.minute),running,agentView,agentSearch.value].join(':');
 if(!force&&key===agentsRenderKey)return;
 if(!force&&agentsDialog.contains(document.activeElement)&&document.activeElement?.closest?.('#agentsRows,#agentHistoryRows,#agentsMore,#agentsSearch,#agentsOverview')){
  $('#agentsStatus').textContent='Nouveaux éléments. Actualise quand tu as fini de lire.';
  return;
 }
 agentsRenderKey=key;
 const a=summarizeGodActivity({rows:godWorkshop.list(),archivedRows:godWorkshop.archived(),view:godTeam.view(),tasks:godCapabilityWork.tasks(),
  release:gameRelease||'local',cycle:godTeam.cycle,running,filter:agentView});
 const intro=textEl('article','','agent-card');
 intro.append(textEl('strong','God · Coordination'),textEl('span',running?'Partie active':'Suivi en pause','agent-state'),
  textEl('p','God attribue les missions. Les Angels vérifient ce qui se passe dans le jeu.'),
  textEl('small',a.open+' dossier(s) à suivre · '+a.verified+' résultat(s) vérifié(s)'));
 $('#agentsOverview').replaceChildren(intro);
 const pending=neighbourLife.continuity(Math.floor(life.minute));
 const continuity=textEl('article','','agent-card');
 continuity.append(textEl('strong','Angel · Continuité des relations'),textEl('span',running?'En veille':'En pause','agent-state'),
  textEl('p',pending.length?pending.length+' suite(s) possible(s). Les intéressés doivent se retrouver avant de reprendre.':'Aucun sujet vérifié à reprendre pour le moment.','muted'));
 for(const t of pending.slice(0,3))continuity.append(textEl('p',t.people.map(id=>life.get(id)?.name||id).join(' et ')+' · '+t.title));
 const goalSummary=residentGoals.summary(life.minute),goalCard=textEl('article','','agent-card');
 goalCard.append(textEl('strong','God · Projets de vie'),textEl('p',goalSummary.residents+' habitants · '+goalSummary.plans+' objectifs · '+goalSummary.done+' / '+goalSummary.total+' étapes constatées'),
  textEl('p','Un habitant ne voit que sa prochaine intention. God suit le chemin complet et distingue un blocage d’un résultat.','muted'));
 for(const e of goalSummary.pending.slice(0,4))goalCard.append(textEl('p',life.get(e.id)?.name+' · '+e.reason));
 const allPlans=textEl('details');allPlans.append(textEl('summary','Consulter les parcours'));
 const who=document.createElement('select');who.setAttribute('aria-label','Habitant à consulter');
 for(const n of npcs){const opt=textEl('option',n.name);opt.value=n.id;who.append(opt);}
 who.value=agentsGoalSelected||npcs[0].id;
 const rows=textEl('div');
 const draw=()=>{
  agentsGoalSelected=who.value;
  const report=residentGoals.report(who.value,life.minute);
  rows.replaceChildren();
  const contribution=RESIDENT_CIVIC_CONTRIBUTIONS[who.value];
  const prep=report?.preparation,impact=linkedCivicEvidence(who.value,prep);
  if(prep)rows.append(textEl('p','Du moyen au long terme : « '+prep.title+' » doit apporter '+prep.output.toLocaleLowerCase('fr-CA')+'.','director-event'),
   textEl('p',impact?'Effet constaté : '+impact.label:'Résultat à vérifier : '+(contribution?.proof||'une mise en service réelle.'),'muted'));
  if(contribution)rows.append(textEl('p',contribution.sector+' · '+contribution.label,'director-event'));
  let horizon='';
  for(const plan of report?.plan||[]){
   if(horizon!==plan.horizon){horizon=plan.horizon;rows.append(textEl('h4',horizon));}
   const card=textEl('details',undefined,'observer-card'),key=who.value+':'+plan.id;
   card.open=agentGoalCardsOpen.has(key);
   card.ontoggle=()=>card.open?agentGoalCardsOpen.add(key):agentGoalCardsOpen.delete(key);
   card.append(textEl('summary',plan.title+' · '+plan.steps.filter(s=>s.state==='done').length+' / '+plan.steps.length+
    (plan.status==='later'?' · Plus tard':plan.status==='blocked'?' · En attente':plan.id==='long-core'&&plan.status==='done'&&!impact?' · Démarches faites, effet à vérifier':'')));
   for(const s of plan.steps){
    const progress=s.state==='done'?({study:'Exercice validé',practice:'Séance au poste constatée',visit:'Visite constatée',contact:'Échange constaté',activity:'Activité constatée'}[s.kind]||'Étape constatée'):
     s.state==='next'&&plan.status!=='later'?'Prochaine étape':'Plus tard';
    card.append(textEl('p',progress+' · '+s.label+' · '+placeNameLife(s.place),'director-event'));
   }
   rows.append(card);
  }
 };
 who.onchange=draw;allPlans.open=agentsGoalOpen;allPlans.ontoggle=()=>{agentsGoalOpen=allPlans.open;};
 allPlans.append(who,rows);draw();goalCard.append(allPlans);
 const godProfiles=textEl('details',''),godRows=textEl('div',''),godWho=document.createElement('select');
 godProfiles.open=agentsDossierOpen;godProfiles.append(textEl('summary','Dossiers des habitants · référentiel de God'));
 godWho.setAttribute('aria-label','Dossier à lire dans God');
 for(const option of directorSelect.options){const copy=textEl('option',option.textContent);copy.value=option.value;godWho.append(copy);}
 godWho.value=agentsDossierSelected;
 const showGodDossier=()=>{agentsDossierSelected=godWho.value;viewDossier(godRows,godWho.value,godDossierTabs,showGodDossier);};
 godWho.onchange=showGodDossier;godProfiles.ontoggle=()=>{agentsDossierOpen=godProfiles.open;if(godProfiles.open&&!godRows.hasChildNodes())showGodDossier();};
 const gauges=godSkillGaugeForm({running,residentId:()=>godWho.value,openProfile:()=>{godDossierTabs.set(godWho.value,'identity');showGodDossier();}});
 godProfiles.append(godWho,godRows,gauges);if(godProfiles.open)showGodDossier();
 const cityCard=textEl('article','','agent-card');
 cityCard.append(textEl('strong','God · Équilibre de la ville'),
  textEl('p','Chaque habitant a un rôle. Un horaire ou un titre ne suffit pas pour déclarer un service ouvert.'));
 const cityGaps=textEl('details');cityGaps.append(textEl('summary','Ce qu’il reste à relier'));
 cityGaps.open=agentsCivicOpen;cityGaps.ontoggle=()=>{agentsCivicOpen=cityGaps.open;};
 for(const l of foodChain.status().slice(-4).reverse()){
  const actor=life.get(l.grower)?.name||'Jardin';
  const step=l.servedAt!==null?'Servi à '+(l.buyerId==='player'?'Cindy':life.get(l.buyerId)?.name):l.preparedAt!==null?'Préparé à la cantine':l.receivedAt!==null?'Reçu à la cantine':'En route';
  const origin=l.id.startsWith('fruit-toit:')?'Fruit du toit du 101 remis par Cindy':l.id.startsWith('banane-region:')?'Val-des-Serres via l’épicerie':l.id.startsWith('banane-epicerie:')?'Achat à l’épicerie':'Récolte de '+actor;
  cityCard.append(textEl('p',origin+' · '+step,'director-event'));
 }
 for(const [area,note]of AURORA_NEEDS)cityGaps.append(textEl('h4',area),textEl('p',note,'muted'));
 for(const e of CIVIC_ROLE_GAPS){
  cityGaps.append(textEl('h4',e.label+' · '+(e.status==='non-couvert'?'À créer':'Partiel')),textEl('p',e.note,'muted'));
 }
 cityCard.append(cityGaps);
 $('#agentsOverview').append(continuity,godProfiles,goalCard,cityCard);

 $('#agentsTeamCount').textContent=a.roleCount+' rôles prévus · '+a.agents.length+' avec un dossier dans cette sauvegarde · '+a.agents.filter(x=>x.onMission&&running).length+' en mission';
 $('#agentsTeam').replaceChildren(...(a.roster.length?a.roster.map(x=>{
  const card=textEl('article','','agent-card');
  const label=x.status==='unassigned'?'Pas encore mandaté':x.status==='incompatible'?'Version incompatible':x.onMission&&running?'En mission':x.onMission?'En pause':'En veille';
  card.append(textEl('strong',x.label),textEl('span',label,'agent-state'),
   textEl('small',x.status==='unassigned'?'Aucun dossier attribué dans cette sauvegarde.':x.observed+' mission(s) reçue(s) · '+x.closed+' preuve(s) confirmée(s)'));
  return card;
 }):[textEl('p','Aucun spécialiste n’a encore reçu de mission dans cette sauvegarde.','muted')]));
 const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const needle=normalize(agentSearch.value);
 const matches=(...fields)=>!needle||normalize(fields.join(' ')).includes(needle);
 const selected=a.selected.filter(r=>matches(godNames[r.kind],godReasonLabels[r.reason],r.agent,r.target,r.venue,agentCaseStates[r.status]));
 const missions=a.missionHistory.filter(m=>matches(godNames[m.kind],godReasonLabels[m.reason],m.agent,m.target,agentCaseStates[m.state]));
 const result=selected.slice(0,agentPageLimit).map(r=>{
  const card=textEl('article','','agent-card');
  const who=life.get(r.target.split(':')[0])?.name;
  const where=r.venue&&placeNameLife(r.venue);
  card.append(textEl('strong',(godNames[r.kind]||'Dossier')+(who||where?' · '+(who||where):'')),
   textEl('span',agentCaseStates[r.status]||'Dossier à vérifier','agent-state'+(r.verified?' agent-verified':'')),
   textEl('small',r.agent+' · Jour '+worldDay(r.last)+' · '+formatWorldTime(r.last)),
   textEl('p',godReasonLabels[r.reason]||'Un constat est enregistré pour ce dossier.'));
  if(r.verified)card.append(textEl('p',godEvidence[r.proof]||'Le jeu a enregistré une preuve.','agent-verified'));
  else if(agentNext[r.status]){
   const next=textEl('p','Prochaine étape : '+agentNext[r.status],'agent-next-step');
   card.append(next);
   if(['queued','delegated','no_builder','tested'].includes(r.status))card.append(textEl('small','Aucune action de ta part pour l’instant.'));
  }
  if(r.analysis&&!r.verified)card.append(textEl('p','Piste d’analyse, pas une preuve : '+r.analysis,'muted'));
  if(!r.archived){
   const details=actionButton('Voir le dossier complet',()=>{
    agentsReturn={id:r.kind+':'+r.target,scroll:agentsDialog.scrollTop};
    agentsDialog.close();openGodWorkshopCase(r.kind,r.target);$('#godBackToAngels').hidden=false;
   });
   details.dataset.agentCase=r.kind+':'+r.target;card.append(details);
  }
  return card;
 });
 $('#agentsRows').replaceChildren(...(result.length?result:[textEl('p',needle?'Aucun dossier ne correspond à ta recherche.':agentView==='verified'?'Aucun résultat n’a encore été vérifié.':'Aucun dossier dans cette vue.','muted')]));
 const showHistory=agentView==='all';
 $('#agentHistory').hidden=!showHistory;
 const history=showHistory?missions.slice(0,agentPageLimit).map(m=>{
  const card=textEl('article','','agent-card');
  const who=life.get(m.target.split(':')[0])?.name;
  card.append(textEl('strong',m.agent+' · '+(godNames[m.kind]||'Mission')+(who?' · '+who:'')),
   textEl('span',agentCaseStates[m.state]||'Mission enregistrée','agent-state'+(m.state==='verified'?' agent-verified':'')),
   textEl('small','Cycle '+m.cycle+' · Jour '+worldDay(m.minute)+' · '+formatWorldTime(m.minute)),
   textEl('p',godReasonLabels[m.reason]||'Un constat est enregistré pour cette mission.'));
  if(m.state==='verified')card.append(textEl('p',godEvidence[m.proof]||'Le jeu a enregistré une preuve.','agent-verified'));
  if(m.analysis)card.append(textEl('p','Piste d’analyse : '+m.analysis,'muted'));
  return card;
 }):[];
 $('#agentHistoryRows').replaceChildren(...(showHistory&&!history.length?[textEl('p','Aucune mission enregistrée pour le moment.','muted')]:history));
 $('#agentsMore').hidden=agentPageLimit>=Math.max(selected.length,showHistory?missions.length:0);
 $('#agentsStatus').textContent=selected.length?selected.length+(selected.length===1?' dossier':' dossiers')+(result.length<selected.length?' · '+result.length+' affichés':''):'';
}
agentsDialog.append(makeActiveReferenceShelf('Angels'));
function openAgents(){
 keys={};joy={x:0,y:0};
 if(!agentsDialog.open)agentsDialog.showModal();
 renderAgents(true);
}
$('#agentsButton').onclick=openAgents;
$('#agentsRefresh').onclick=()=>renderAgents(true);
for(const button of agentsDialog.querySelectorAll('[data-agent-view]')){
 button.onclick=()=>{
  agentView=button.dataset.agentView;agentPageLimit=24;
  for(const view of agentsDialog.querySelectorAll('[data-agent-view]'))view.setAttribute('aria-pressed',String(view===button));
  renderAgents(true);
 };
}
agentSearch.oninput=()=>{agentPageLimit=24;renderAgents(true);};
$('#agentsMore').onclick=()=>{agentPageLimit+=24;renderAgents(true);};
$('#agentsDirector').onclick=()=>{agentsDialog.close();openDirector();};
function openPeople(){keys={};joy={x:0,y:0};if(!peopleDialog.open)peopleDialog.showModal();renderPeople(true);}
$('#cityPeopleButton').onclick=openPeople;
$('#observerBackToPerson').onclick=()=>{
 const state=observerPersonReturn;
 if(!state)return;
 observerPersonReturn=null;$('#cityObserver').close();openActorSheet(state.id);
 if($('#residentOperations'))$('#residentOperations').open=true;
 renderPeople(true);$('#personObserverLink')?.focus({preventScroll:true});peopleDialog.scrollTop=state.scroll;
};
$('#cityObserver').addEventListener('close',()=>{if(!$('#cityObserver').open){observerPersonReturn=null;$('#observerBackToPerson').hidden=true;}});
$('#barFromPeople').onclick=()=>{peopleDialog.close();explore.routeToVenue('bar');};
$('#directorButton').onclick=openDirector;
$('#directorEventKind').onchange=()=>{directorPageLimit=12;renderDirector(true);};
$('#directorMore').onclick=()=>{directorPageLimit+=12;renderDirector(true);};
$('#godWorkshopShortcut').onclick=()=>{
 revealGodJournal();refreshGodJournal(true);
 godJournal.querySelector('summary')?.focus({preventScroll:true});
 godJournal.scrollIntoView({block:'start'});
};
$('#godAngelsShortcut').onclick=()=>{directorDialog.close();openAgents();};
$('#godBackToAngels').onclick=()=>{
 const state=agentsReturn;agentsReturn=null;directorDialog.close();openAgents();
 if(!state)return;
 const focus=[...agentsDialog.querySelectorAll('[data-agent-case]')].find(b=>b.dataset.agentCase===state.id);
 (focus||agentSearch).focus({preventScroll:true});agentsDialog.scrollTop=state.scroll;
};
directorDialog.addEventListener('close',()=>{if(!directorDialog.open){$('#godBackToAngels').hidden=true;agentsReturn=null;}});
$('#observerFromDirector').onclick=()=>{directorDialog.close();$('#cityObserverButton').click();};
$('#directorFromObserver').onclick=()=>{$('#cityObserver').close();openDirector();};
directorSelect.onchange=()=>renderPeople(true);
$('#directorTeleport').onclick=()=>{peopleDialog.close();teleportToResident(directorSelect.value);};
$('#directorFollow').onclick=()=>{peopleDialog.close();followCityResident(directorSelect.value);};
$('#directorKnock').onclick=()=>{peopleDialog.close();closeChat();if(!explore.knockAtResidence(directorSelect.value))toast('Impossible de rejoindre le palier pour le moment.');};
function refreshLifeUI(){renderAgents();showNeighbourSpeechStatus();cityObserver?.render();renderDirector();renderPeople();renderGrowth();const clock=sessionClockView(life.minute,life.paused),clockHost=$('#worldClock');
 if(clockHost.dataset.clock!==clock.label){
  clockHost.dataset.clock=clock.label;
  $('#worldClockTime').textContent=clock.time;$('#worldClockPeriod').textContent=clock.period;
  const date=civilGameDate(life.minute).label;
  if($('#cityPhone').open)updatePhoneClock();
  $('#worldClockDay').textContent=date.toLocaleUpperCase('fr')+(clock.paused?' · PAUSE':'');
  clockHost.setAttribute('aria-label',date+' · '+clock.label);$('#mapClock').textContent=date+' · '+clock.label;
 }
 $('#pauseLife').textContent=life.paused?'Reprendre':'Pause';$('#pauseLife').setAttribute('aria-pressed',String(life.paused));for(const b of document.querySelectorAll('.speed'))b.setAttribute('aria-pressed',String(Number(b.dataset.speed)===life.speed));$('#visited').textContent=seen.size;$('#progressDots').textContent=Math.round(seen.size/npcs.length*100)+' %';for(let i=0;i<npcs.length;i++){const n=npcs[i];const b=residentButtons.get(n.id);b.dataset.search=(n.name+(known(n.id,'work')?' '+n.role:'')).toLowerCase();b.querySelector('.resident-status').textContent=known(n.id,'work')?n.role:knowledge[n.id]?.notes.length?'Fiche en cours':'À découvrir';b.setAttribute('aria-pressed',String(selectedResident===n.id));}if($('#map').open){renderResidentDetail();const list=$('#lifeEvents');list.replaceChildren();for(const e of life.events.filter(e=>seen.has(e.npc)).slice(-6).reverse()){const li=document.createElement('li');li.append(textEl('time',`Jour ${worldDay(e.minute)} · ${formatWorldTime(e.minute)}`),document.createTextNode(known(e.npc,'goal')?e.text:(life.get(e.npc)?.name||'Un habitant')+' poursuit sa vie dans le quartier.'));list.append(li);}if(!life.events.length)list.append(textEl('li','Les habitants poursuivent leurs projets. Leurs avancées apparaîtront ici.'));}updateJournalBadge();}
$('#pauseLife').onclick=()=>{life.paused=!life.paused;if(life.paused)stopSessionAI();last=0;syncCitySound();if(!life.paused&&graphics.sound&&graphics.volume>0&&!soundscape.enabled)void startCitySound();refreshLifeUI();saveLife();};for(const b of document.querySelectorAll('.speed')){b.hidden=!fastClock;b.onclick=()=>{if(!fastClock)return;life.speed=Number(b.dataset.speed);life.paused=false;refreshLifeUI();saveLife();};}
function updateJournalBadge(){const state=getNarrativeState([...discoveredClues]);$('#districtName').textContent=state.knownPlace?'AURORA':'INCONNU';$('.brand small').textContent=state.knownYear?'ANNÉE '+state.knownYear:'UNE AVENUE INCONNUE';$('#clueCount').textContent=`${discoveredClues.size} indice${discoveredClues.size>1?'s':''}`;}
function openJournal(){$('#hintText').textContent='';$('#journalButton').classList.remove('new-clue');renderJournal();$('#journal').showModal();}
function renderJournal(){$('#journalIntro').textContent=explore.campaignView.completed?'Votre enquête a un dénouement. Ouvrez Missions pour relire vos preuves et votre choix.':getNarrativeState([...discoveredClues]).summary;const entries=getJournalEntries([...discoveredClues]),host=$('#clues');host.replaceChildren();if(!entries.length){host.append(textEl('li','Vous ne reconnaissez ni cette avenue ni ses enseignes. Observez les lieux ou adressez-vous à un habitant pour trouver un premier repère.','empty-journal'));return;}for(const entry of entries){const li=document.createElement('li');li.dataset.certainty=entry.certainty||'testimony';li.append(textEl('h3',entry.title||entry.id),textEl('p',entry.text||entry.description||''));if(entry.source||entry.certainty)li.append(textEl('small',[entry.source,({confirmed_local:'Repère confirmé localement',corroborated:'Sources recoupées',observation:'Observation rapportée',documented_rule:'Règle documentée',contradictory_evidence:'Sources contradictoires',bounded_inference:'Conclusion limitée'})[entry.certainty]||'Témoignage'].filter(Boolean).join(' · ')));host.append(li);}}
$('#journalHint').onclick=()=>{const state=getNarrativeState([...discoveredClues]),lead=state.optionalLeads[0];$('#hintText').textContent=lead?'Vous pourriez parler avec '+lead.npcIds.map(id=>life.get(id)?.name).filter(Boolean).join(' ou ')+'. Une question sur « '+lead.topic.toLocaleLowerCase('fr')+' » peut ouvrir une piste.':'Vos indices ne donnent pas encore une cause certaine. Comparez les points de vue et continuez à découvrir les habitants.';};
function discoverClue(clue){const id=typeof clue==='string'?clue:clue?.id;if(!id||discoveredClues.has(id))return;const valid=getJournalEntries([id]);if(!valid.length)return;discoveredClues.add(id);$('#journalButton').classList.add('new-clue');toast('Nouvel indice dans votre carnet : '+(valid[0].title||'une piste se précise'));updateJournalBadge();saveLife();}
function requestResidentGift(n){
 if(!objectExchangePossible(n))return;
 const result=explore.claimGift(n.id);
 recordResidentLine(n,'Tu as un objet à me donner ?',result.message);
 if(result.ok)toast('Le cadeau est dans ton sac.');
 refreshObjectExchange(n);
}
function encounterOptions(n){return getEncounterOptions({npcId:n.id,clues:[...discoveredClues],flags:knowledge[n.id]?.flags||[],history:histories[n.id]||[],friendship:getRelationship(relationships,n.id),life:life.context(n.id),memory:knowledge[n.id]?.memory});}
function renderConversationSuggestions(){
 const host=$('#suggestions'),panel=$('#chatPrompts');host.replaceChildren();
 if(!chatNpc){panel.hidden=true;return;}
 const project=chatNpc.id==='theo'?'Et si tu créais un jeu vidéo ?':chatNpc.id==='kael'?'Tu pourrais créer un guide de réparation ?':chatNpc.id==='iris'?'Tu pourrais créer un carnet de jardinage ?':null;
 const build=(chatNpc.id==='theo'||chatNpc.id==='kael')&&!crafting.report(chatNpc.id)?'Peux-tu me fabriquer un ordinateur ?':chatNpc.id==='maya'&&!crafting.report(chatNpc.id)?'Tu pourrais assembler une lampe ?':null;
 const options=[...new Set([...(build?[build]:[]),...(project&&!influence.report(chatNpc.id,life.minute)?.project?[project]:[]),...cityStories.suggestions(chatNpc.id),...encounterOptions(chatNpc).suggestions])].slice(0,3);
 panel.hidden=!options.length;
 for(const q of options){
  const b=actionButton(q,()=>{
   // A suggestion is a draft, not a line sent on Cindy's behalf.
   const input=$('#message');
   if(!input.value.trim())input.value=q;
   panel.open=false;input.focus();
  });
  host.append(b);
 }
}
const objectExchange=textEl('dialog',null,'object-exchange');
objectExchange.id='chatObjectExchange';objectExchange.setAttribute('aria-labelledby','chatObjectTitle');
const objectTitle=textEl('h2','Objets');objectTitle.id='chatObjectTitle';
const objectClose=actionButton('Retour au chat',()=>objectExchange.close());
const objectBody=textEl('div');objectExchange.append(objectClose,textEl('div','PASSERELLE D’ÉCHANGE','exchange-kicker'),objectTitle,objectBody);document.body.append(objectExchange);
let objectExchangeMode='give',objectExchangeGeneration=0,creditCurrentOffer=null,containerOffer=null,itemGiftOffer=null,transferNotice='';
const bagSignals=new Map();
function reportBagIssue(n,reason){
 const now=Math.floor(life.minute),last=bagSignals.get(n.id);
 if(last&&last.reason===reason&&now-last.time<60)return;
 bagSignals.set(n.id,{reason,time:now});
 cityDirector.recordPlayerRequest(n.id,now,false,'Bagage : '+reason);soundscape.cue('doorbell');
 saveLife();
}
function bagLabel(b){return LUGGAGE_MODELS[b.model]?.label||'Bagage';}
const wordsInBag=id=>[...SURVIVAL_PRODUCTS,...RECOVERY_ITEMS,...OWNED_GIFT_ITEMS].find(row=>row.id===id)?.name||id;
function describeBag(b,all){
 const pieces=Object.entries(b.items).filter(([,n])=>n>0).map(([id,n])=>n+' × '+wordsInBag(id));
 for(const child of all.filter(x=>x.location.parent===b.id))pieces.push(bagLabel(child)+' ('+describeBag(child,all)+')');
 return pieces.length?pieces.join(', '):'vide';
}
function bagOfferScope(id,all){
 const ids=new Set([id]);
 for(let size=-1;size!==ids.size;){
  size=ids.size;for(const b of all)if(ids.has(b.location.parent))ids.add(b.id);
 }
 return JSON.stringify(all.filter(b=>ids.has(b.id)).sort((a,b)=>a.id.localeCompare(b.id)).map(b=>
  [b.id,b.owner,b.model,b.location.mode,b.location.parent??null,Object.entries(b.items).sort(([a],[c])=>a.localeCompare(c))]));
}
function appendBagOffers(content,n,mode){
 const all=explore.luggage,active=containerOffer,seq=objectExchangeGeneration;
 if(active){
  const b=all.find(x=>x.id===active.id);
  if(!b){containerOffer=null;return;}
  const scope=bagOfferScope(b.id,all);
  content.append(textEl('p',(active.way==='give'?'Pour '+n.name+' : ':'À reprendre de '+n.name+' : ')+bagLabel(b)+' et son contenu ('+describeBag(b,all)+').'));
  content.append(actionButton('Confirmer le transfert du bagage',()=>{
   if(!objectExchange.open||seq!==objectExchangeGeneration||containerOffer!==active||!objectExchangePossible(n))return;
   containerOffer=null;
   if(bagOfferScope(active.id,explore.luggage)!==scope){
    transferNotice='Le bagage ou son contenu a changé. Rien n’a été transféré. Vérifie le contenu et refais l’offre.';
    renderObjectExchange(n);return;
   }
   const rel=getRelationship(relationships,n.id);
   const r=(rel.repairNeeded>0||active.way==='receive'&&rel.trust<25)?{ok:false,reason:'La personne préfère garder ses affaires pour l’instant.'}:
    explore.exchangeContainer(active.id,n.id,active.way);
   if(r.ok){
    transferNotice=bagLabel(b)+' transféré(e) avec son contenu.';
    cityDirector.recordPlayerRequest(n.id,life.minute,true,bagLabel(b)+' transféré(e) avec son contenu : '+(active.way==='give'?'Cindy → '+n.name:n.name+' → Cindy')+'.');
    recordResidentLine(n,active.way==='give'?'Je te donne ce bagage et ce qu’il y a dedans.':'Tu peux me remettre le bagage et son contenu ?',
       active.way==='give'?'D’accord. Je l’ai reçu avec ce qu’il y a dedans.':'Tiens. Je te le remets avec tout ce qu’il contient.');
   }else{
    transferNotice=r.reason;reportBagIssue(n,r.reason);
   }
   renderObjectExchange(n);
  }),actionButton('Annuler le transfert du bagage',()=>{if(!objectExchange.open||seq!==objectExchangeGeneration||containerOffer!==active)return;containerOffer=null;transferNotice='Le bagage n’a pas changé de main.';renderObjectExchange(n);}));
  return;
 }
 const options=mode==='give'?all.filter(b=>b.owner==='cindy'&&b.accessible&&b.location.mode!=='nested'):
  all.filter(b=>b.owner==='pnj:'+n.id&&b.location.mode==='resident');
 for(const b of options){
  const m=LUGGAGE_MODELS[b.model],remain=Math.max(0,m.slots-b.usage.slots);
  content.append(actionButton((mode==='give'?'Offrir · ':'Demander · ')+bagLabel(b)+' et son contenu',()=>{
   if(!objectExchange.open||seq!==objectExchangeGeneration||!objectExchangePossible(n))return;
   transferNotice='';containerOffer={id:b.id,way:mode};renderObjectExchange(n);
  }),textEl('small',(mode==='give'?'À toi · ':'À '+n.name+' · ')+describeBag(b,all)+' · '+remain+' place(s) libre(s).'));
 }
}
function offerContainerByText(n,message){
 if(!isContainerGiftText(message))return false;
 const bag=explore.luggage.find(b=>b.owner==='cindy'&&b.accessible&&b.location.mode!=='nested'&&
  (/valise/i.test(message)?b.model==='suitcase':/sacoche/i.test(message)?b.model==='satchel':/sac à dos/i.test(message)?b.model==='backpack':true));
 if(!bag){const reason='Rapproche-toi de ton propre bagage avant de pouvoir me le passer.';recordResidentLine(n,message,reason);reportBagIssue(n,reason);return true;}
 if(openObjectExchange(n,'give')){containerOffer={id:bag.id,way:'give'};renderObjectExchange(n);}
 return true;
}
const giftCaps={give:250,receive:10};
const creditCodes={
 relation:'Je préfère qu’on se connaisse mieux avant de se donner de l’argent.',
 reserve:'Je garde une réserve pour mon foyer. Je ne peux pas te donner ce montant.',
 already:'J’ai déjà pu te dépanner aujourd’hui. On en reparlera un autre jour.',
 away:'Il faut être près de la personne et lui parler.',
 insufficient_credits:'Le solde ne couvre pas ce montant.',
 balance_limit:'Le portefeuille ne peut pas recevoir ce montant.',
 invalid_amount:'Entre un montant entier positif dans la limite indiquée.',
 balance_changed:'Un solde a changé pendant la confirmation. Aucune somme transférée; refais l’offre.',
 settlement_refused:'Le transfert a été refusé. Aucun solde n’a changé.',
 already_committed:'Ce transfert a déjà été effectué. Aucun remboursement automatique.'
};
function checkCreditOffer(id,way,amount){
 if(!chatNpc||chatNpc.id!==id||!objectExchangePossible(chatNpc)||!worldSession.owned)return 'away';
 if(!Number.isInteger(amount)||amount<1||amount>(giftCaps[way]||0))return 'invalid_amount';
 const n=life.get(id),rel=getRelationship(relationships,id),player=explore.survivalView.credits;
 if(rel.repairNeeded>0||(way==='receive'&&(rel.trust<38||rel.respectfulCount<2)))return 'relation';
 if(way==='receive'){
  if(fictionalCreditTransfers.snapshot().rows.some(r=>r.npcId===id&&r.direction==='receive'&&worldDay(r.minute)===worldDay(life.minute)))return 'already';
  if(n.credits-amount<12)return 'reserve';
  if(player+amount>SURVIVAL_LIMITS.credits)return 'balance_limit';
 }else if(player<amount)return 'insufficient_credits';
 return 'ready';
}
function clearCreditOffer(){
 if(creditCurrentOffer)fictionalCreditTransfers.cancel(creditCurrentOffer.id);
 creditCurrentOffer=null;
}
function creditReceiptText(row){
 const name=life.get(row.npcId)?.name||'Habitant';
 return (row.direction==='give'?'Don à '+name:'Reçu de '+name)+' · '+row.amount+' cr. · Ton solde '+row.before.player+' → '+row.after.player+' cr.';
}
function appendCreditReceipts(host,rows){
 if(!rows.length){host.append(textEl('p','Aucun transfert de crédits enregistré.'));return;}
 for(const row of rows.slice(-20).reverse()){
  const node=textEl('p',creditReceiptText(row));
  node.append(document.createElement('br'),textEl('small','Reçu '+row.id+' · Jour '+worldDay(row.minute)+' · '+formatWorldTime(row.minute)));
  host.append(node);
 }
}
function appendCreditLookup(host){
 const label=textEl('label','Retrouver un reçu par numéro'),input=document.createElement('input');
 input.type='text';input.inputMode='numeric';input.maxLength=16;
 label.append(input);
 const status=textEl('p','','survival-note');status.setAttribute('role','status');
 function check(){
  const raw=input.value.trim();
  if(!/^[1-9]\d{0,15}$/.test(raw)){status.textContent='Entre le numéro exact affiché à la confirmation.';return;}
  const match=fictionalCreditTransfers.lookup(Number(raw));
  status.textContent=match.state==='committed'?'Reçu '+match.receipt.id+' · Transfert effectué. '+creditReceiptText(match.receipt):
   match.state==='prepared'?'Offre préparée, aucun transfert confirmé.':
   'Aucun reçu conservé pour ce numéro dans cette partie. Le jeu ne relance aucun transfert.';
 }
 input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();check();}});
 host.append(label,actionButton('Vérifier ce numéro',check),status);
}
function showCreditReceipts(){
 objectExchangeGeneration++;clearCreditOffer();objectExchangeMode='history';objectTitle.textContent='Mes transferts de crédits';objectClose.textContent='Fermer les reçus';
 const content=textEl('div',null,'object-exchange-list');
 objectBody.replaceChildren(content);
 appendCreditLookup(content);
 appendCreditReceipts(content,fictionalCreditTransfers.snapshot().rows||[]);
 if(!objectExchange.open)objectExchange.showModal();
}
function renderCreditExchange(content,n){
 const seq=objectExchangeGeneration;
 const current=()=>objectExchange.open&&objectExchangeMode==='credits'&&seq===objectExchangeGeneration&&objectExchangePossible(n);
 content.append(textEl('p','Ton solde : '+explore.survivalView.credits+' crédits du jeu. Aucun argent réel.'));
 const status=textEl('p',transferNotice,'survival-note');status.setAttribute('role','status');content.append(status);
 const offer=creditCurrentOffer;
 if(offer){
  content.append(textEl('p','Transfert nº '+offer.id+' · '+creditReceiptText(offer)),actionButton('Confirmer · '+offer.amount+' cr.',()=>{
   if(!current()||creditCurrentOffer?.id!==offer.id)return;
   const r=fictionalCreditTransfers.commit(offer.id);
   creditCurrentOffer=null;
   if(r.ok&&!r.duplicate){
    // Record balances and receipt together before rendering the conversation.
    // The dialogue is not the authority for either the transfer or persistence.
    const saved=saveLife();
    transferNotice='Transfert effectué · reçu '+r.receipt.id+'. '+creditReceiptText(r.receipt);
    if(!saved)transferNotice+=' Sauvegarde indisponible : vérifie le reçu dans cette session avant de réessayer.';
    const way=offer.direction==='give';
    try{
     recordResidentLine(n,way?'Je te donne '+offer.amount+' crédits.':'Merci de me dépanner de '+offer.amount+' crédits.',
      way?'Merci. Je les ai reçus.':'Tiens. Tu devrais les voir dans ton portefeuille.');
    }catch{/* A dialogue presentation failure does not undo a settled credit transfer. */}
   }else transferNotice=r.duplicate?'Déjà effectué · reçu '+r.receipt.id+'. Aucun second transfert.':creditCodes[r.code]||'Aucun nouveau transfert.';
   renderObjectExchange(n);
  }),actionButton('Annuler',()=>{
   if(!objectExchange.open||objectExchangeMode!=='credits'||!objectExchangePossible(n))return;
   const receipt=fictionalCreditTransfers.lookup(offer.id);
   if(receipt.state==='committed'){
    transferNotice=creditCodes.already_committed+' Reçu '+offer.id+'.';
   }else{
    if(creditCurrentOffer?.id!==offer.id)return;
    const cancel=fictionalCreditTransfers.cancel(offer.id);creditCurrentOffer=null;
    transferNotice=cancel.ok?'Offre annulée. Aucun crédit déplacé.':'L’offre n’est plus active.';
   }
   renderObjectExchange(n);
  }));
 }else{
  const label=textEl('label','Montant en crédits'),input=document.createElement('input');
  input.type='number';input.min='1';input.max='250';input.step='1';input.value='1';input.inputMode='numeric';label.append(input);
  content.append(label);
  for(const [way,title] of [['give','Offrir des crédits'],['receive','Demander un coup de main']]){
   content.append(actionButton(title,()=>{
    if(!current())return;
    const amount=Number(input.value),reason=checkCreditOffer(n.id,way,amount);
    if(reason!=='ready'){status.textContent=reason==='invalid_amount'?'Choisis entre 1 et '+giftCaps[way]+' crédits.':creditCodes[reason]||'Aucun crédit déplacé.';return;}
    const r=fictionalCreditTransfers.prepare({npcId:n.id,direction:way,amount,minute:Math.floor(life.minute),reason:way==='give'?'cadeau de Cindy':'coup de main'});
    if(!r.ok){status.textContent=creditCodes[r.code]||'Impossible de préparer ce transfert.';return;}
    // Persist the reserved sequence number before exposing it. Reloading
    // without confirming must not make the next offer reuse that number.
    if(!saveLife()){
     fictionalCreditTransfers.cancel(r.offer.id);
     status.textContent='Sauvegarde indisponible : aucune offre confirmable ni aucun débit.';
     return;
    }
    creditCurrentOffer=r.offer;transferNotice='Vérifie le montant avant de confirmer.';renderObjectExchange(n);
   }));
  }
 }
 const receipts=fictionalCreditTransfers.snapshot().rows?.filter(r=>r.npcId===n.id)||[];
 if(receipts.length){const list=textEl('details');list.append(textEl('summary','Reçus avec '+n.name));appendCreditReceipts(list,receipts);content.append(list);}
}
const giftLine=Object.freeze({full:'Je n’ai pas de place pour ça. Garde-le pour le moment.',away:'Rapproche-toi de moi pour qu’on puisse se passer l’objet.',unsupported:'Je n’ai pas où ranger ce type d’objet.'});
function objectExchangePossible(n){
 if(dialogueRequests.get(n.id)||chatNpc?.id!==n.id||!residentWithinReach(n.id))return false;
 const person=renderNpcs.find(row=>row.id===n.id);
 const walls=explore.current?explore.sceneColliders():allStreetColliders.filter(colliderLive);
 // An open conversation and a short distance don't let an object cross a wall.
 return !!person&&isPlayerGreetingSightClear([player.x,1.15,player.z],person,walls,1.15);
}
function refreshObjectExchange(n){
 if(objectExchange.open&&chatNpc?.id===n.id)renderObjectExchange(n);
}
function renderPlayerItemGift(content,n,seq){
 const current=()=>objectExchange.open&&seq===objectExchangeGeneration&&objectExchangePossible(n);
 const offer=itemGiftOffer;
 const status=id=>getRelationship(relationships,n.id).repairNeeded>0?'declined':cityDirector.playerGiftStatus(n.id,id);
 if(offer&&offer.npcId===n.id){
  const name=offer.name;
  content.append(textEl('p','Proposition à '+n.name+' : une unité de '+name+'. Rien n’a encore quitté ton sac.'));
  content.append(actionButton('Confirmer le cadeau',()=>{
   if(!current()||itemGiftOffer!==offer)return;
   itemGiftOffer=null;
   const fresh=explore.bagItems.find(item=>item.id===offer.id);
   const available=status(offer.id);
   if(!fresh||fresh.count!==offer.count){
    transferNotice='Le contenu du sac a changé. Aucun cadeau envoyé. Refais l’offre.';
   }else if(available!=='ready'){
    transferNotice=available==='declined'?n.name+' préfère ne rien accepter pour le moment.':giftLine[available]||giftLine.unsupported;
   }else if(explore.giveFromBag(n.id,offer.id,(id,key)=>cityDirector.acceptPlayerGift(id,key,life.minute))){
    transferNotice=name+' a été donné à '+n.name+'.';
    try{recordResidentLine(n,'Je te donne : '+name+'.','Merci, je l’ai reçu.');}catch{/* La réplique ne fait pas foi. */}
   }else transferNotice='Le transfert n’a pas eu lieu. Rien ne quitte ton sac.';
   renderObjectExchange(n);
  }),actionButton('Annuler le cadeau',()=>{
   if(!current()||itemGiftOffer!==offer)return;
   itemGiftOffer=null;transferNotice='Offre annulée. Rien ne quitte ton sac.';renderObjectExchange(n);
  }));
  return;
 }
 content.append(textEl('p','Choisis un objet de ton sac, puis confirme l’offre.'));
 const available=explore.bagItems.filter(item=>!['unsupported','unknown'].includes(cityDirector.playerGiftStatus(n.id,item.id)));
 if(!available.length)content.append(textEl('p','Tu n’as rien à lui offrir dans ton sac pour l’instant.'));
 for(const item of available){
  const button=actionButton('Offrir · '+item.name+' ('+item.count+')',()=>{
   if(!current())return;
   itemGiftOffer={npcId:n.id,id:item.id,name:item.name,count:item.count};transferNotice='';renderObjectExchange(n);
  });
  content.append(button);
  const code=status(item.id);
  if(code==='full')content.append(textEl('small','Ne peut pas le prendre : pas assez de place, ou objet déjà possédé.'));
  if(code==='declined')content.append(textEl('small','Préfère ne rien accepter pour le moment.'));
 }
}
function renderObjectExchange(n){
 const seq=++objectExchangeGeneration,mode=objectExchangeMode;
 objectTitle.textContent='Objets · '+n.name;
 const pick=(label,key)=>{
  const b=actionButton(label,()=>{clearCreditOffer();containerOffer=null;itemGiftOffer=null;transferNotice='';objectExchangeMode=key;renderObjectExchange(n);objectBody.querySelector('[aria-pressed="true"]')?.focus();});
  b.setAttribute('aria-pressed',String(mode===key));return b;
 };
 const tabs=textEl('div',null,'object-exchange-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Type d’échange');tabs.append(pick('Donner','give'),pick('Recevoir','receive'),pick('Crédits','credits'));
 const content=textEl('div',null,'object-exchange-list');objectBody.replaceChildren(tabs,content);
 if(!objectExchangePossible(n)){content.append(textEl('p',giftLine.away));return;}
 if(mode==='credits'){renderCreditExchange(content,n);return;}
 if(transferNotice)content.append(textEl('p',transferNotice,'survival-note'));
 if(containerOffer){appendBagOffers(content,n,mode);return;}
 if(mode==='give'&&itemGiftOffer){renderPlayerItemGift(content,n,seq);return;}
 appendBagOffers(content,n,mode);
 if(mode==='give'){
  renderPlayerItemGift(content,n,seq);
 }else{
  content.append(textEl('p','Tu peux lui demander un cadeau. La personne décide selon votre relation et ce qu’elle possède.'));
  const gift=explore.giftOffer(n.id);
  if(gift&&!gift.claimed)content.append(actionButton('Demander un petit cadeau',()=>requestResidentGift(n)));
  const items=textEl('div',null,'object-exchange-list');renderOwnedExchanges(items,n);content.append(items);
  if((!gift||gift.claimed)&&!items.childNodes.length)content.append(textEl('p','Aucun objet à recevoir pour le moment.'));
 }
}
function openObjectExchange(n,mode='give'){
 if(!objectExchangePossible(n)){toast('Rapproche-toi et reprends la conversation pour échanger un objet.');return false;}
 chatDictation.cancel();$('#chatMore').open=false;$('#chatPrompts').open=false;
 clearCreditOffer();containerOffer=null;itemGiftOffer=null;transferNotice='';objectClose.textContent='Retour au chat';objectExchangeMode=mode;renderObjectExchange(n);if(!objectExchange.open)objectExchange.showModal();return true;
}
$('#chatObjects').onclick=()=>{if(chatNpc)openObjectExchange(chatNpc);};
objectExchange.addEventListener('close',()=>{clearCreditOffer();containerOffer=null;itemGiftOffer=null;objectExchangeGeneration++;if(chatNpc&&!$('#chat').hidden)$('#message').focus();});
function reportTrade(n,result){
 toast(result.message);
 if(result.ok){recordResidentLine(n,'Je prends '+result.itemName+'.',result.itemName+' est dans ton sac.');renderChatLife(n);saveLife();}
 refreshObjectExchange(n);
}
function appendResidentBarter(host,n){
 const sequence=objectExchangeGeneration;
 const active=()=>objectExchange.open&&sequence===objectExchangeGeneration&&worldSession.owned&&!life.paused&&objectExchangePossible(n);
 const consent=()=>{const tie=getRelationship(relationships,n.id);return (tie?.trust||0)>=35&&!tie?.repairNeeded;};
 if((cityDirector.report(n.id)?.cargo?.objects||[]).length<2||!consent())return;
 const start=actionButton('Proposer un troc',()=>{
  if(!active())return;
  const quote=cityDirector.quotePlayerBarter(n.id,Math.floor(life.minute),{consent:consent()});
  if(!quote){toast('Il ou elle ne peut pas faire ce troc maintenant.');return;}
  start.disabled=true;
  const items=quote.items.map(id=>OWNED_GIFT_ITEMS.find(item=>item.id===id)?.name||id).join(' et ');
  host.append(textEl('p','Tu reçois '+items+'. Tu donnes un pain, un composant et '+quote.credits+' cr.'));
  host.append(actionButton('Confirmer ce troc',()=>{
   if(!active())return;
   const ok=explore.barterOwnedItems(n.id,quote,same=>cityDirector.settlePlayerBarter(same,Math.floor(life.minute),{consent:consent()}));
   toast(ok?'Troc confirmé. Les objets sont dans ton sac.':'Troc refusé : offre expirée, objet manquant ou place insuffisante. Rien n’a changé.');
   refreshObjectExchange(n);
  }));
 });
 host.append(start);
}
function renderOwnedExchanges(host,n){
 appendResidentBarter(host,n);
 const r=cityDirector.report(n.id),p=crafting.report(n.id);
 if(p&&!p.gifted){
  if(!p.complete)host.append(textEl('div',p.name+' · '+(p.wanted.length?'achat des pièces':'en montage')));
  else{
   const trade=textEl('button','Acheter · '+p.name+' · '+p.price+' cr.');
   trade.onclick=()=>{if(!objectExchange.open||!objectExchangePossible(n))return;
    reportTrade(n,explore.purchaseOwnedItem(n.id,p.key,p.price,(seller,item,price)=>crafting.give(seller,life.minute,key=>key===item&&cityDirector.payResidentForCraft(seller,life.minute,price,p.name),true)));
   };host.append(trade);
   const gift=textEl('button','Demander en cadeau · '+p.name);
   gift.onclick=()=>{if(!objectExchange.open||!objectExchangePossible(n))return;
    reportTrade(n,explore.receiveOwnedGift(n.id,p.key,(seller,item)=>crafting.give(seller,life.minute,key=>key===item)));
   };host.append(gift);
  }
 }
 const published=influence.report(n.id,life.minute)?.project;
 if(published?.stage===3&&published.key==='game'){
  const play=textEl('button','Essayer son jeu gratuitement');play.onclick=()=>{objectExchange.close();showResidentCreation(n,published);};host.append(play);
 }
 if(!r)return;
 const candidates=[...(r.cargo?.objects||[]).map(key=>[key,true]),...housing.objectIds(n.id).map(key=>[key,false])];
 const gifts=candidates.filter(([key,carried])=>carried||housing.canGive(n.id,key,{material:r.storedMaterials})).slice(0,3);
 if(!gifts.length)return;
 const section=textEl('details','','conversation-possessions');
 section.open=true;section.append(textEl('summary','Objets qu’il ou elle possède'));
 for(const [key,carried] of gifts){
  const status=explore.ownedGiftStatus(n.id,key),button=textEl('button','Demander · '+status.itemName);
  button.onclick=()=>{if(!objectExchange.open||!objectExchangePossible(n))return;
   const result=explore.receiveOwnedGift(n.id,key,(id,item)=>carried?cityDirector.takeCarriedGift(id,item):housing.takeGift(id,item,{material:cityDirector.report(id)?.storedMaterials||0,minute:life.minute}));
   if(result.ok)cityDirector.recordGift(n.id,life.minute,result.itemName);reportTrade(n,result);
  };
  section.append(button);
 }
 host.append(section);
}
function presentLibraryCurator(){
 const curator=life.get('remy'),place=explore.current;
 return !!(worldSession.owned&&!life.paused&&place?.type==='venue'&&place?.venueId==='bibliotheque'&&
  chatNpc?.id==='remy'&&residentWithinReach('remy')&&curator?.plan?.kind==='work'&&curator.plan.place==='bibliotheque'&&
  explore.confirmedWorkPresence('remy','bibliotheque')&&cityVenueOpenAt(serviceCatalog,'bibliotheque',life.minute));
}
function renderDiegoAlbum(host,{library=true}={}){
 const details=textEl('details',''),photos=library?diegoAlbum.published():diegoAlbum.list();
 details.append(textEl('summary',library?'Album de Diego · Mnémothèque':'Photographies de Diego'));
 if(!photos.length)details.append(textEl('p',library?'Aucune photo n’a encore été déposée par Diego.':'Diego n’a pas encore pris de photo vérifiée.','muted'));
 for(const p of photos.slice().reverse()){
  const card=textEl('figure',''),img=document.createElement('img');img.loading='lazy';img.width=320;img.height=180;
  img.alt='La Galerie des reflets, photographiée par Diego';img.src=p.image;
  card.append(img,textEl('figcaption','Galerie des reflets · Jour '+worldDay(p.minute)+' · '+formatWorldTime(p.minute)+
   (p.published?' · Déposée à la Mnémothèque':' · Pas encore déposée')));
  details.append(card);
 }
 host.append(details);
}
function renderLibraryScreenings(host){
 const panel=textEl('details',''),result=textEl('section',''),screenings=cinemaProgram.publicOccurrences(life.minute);
 panel.append(textEl('summary','Images des séances du cinéma'),textEl('p','Images du grand écran remises à Rémy. Ce ne sont pas des photos d’autres événements du quartier.','muted'));
 let selectedImage=null,showProof=null;
 panel.ontoggle=()=>{if(panel.open)showProof?.();};
 for(const event of screenings){
  const row=cinemaArchive.read(event.id),title=event.title;
  if(!row){
   const pending=textEl('p',title+(cinemaCaptures.has(event.id)?' · Image à remettre à Rémy.':' · Aucune image déposée.'),'muted');
   panel.append(pending,actionButton('Suivre cette image · '+title,()=>{
    if(explore.current?.venueId!=='bibliotheque'||!worldSession.owned||life.paused)return;
    const exists=godWorkshop.list().some(r=>r.kind==='catalogue'&&r.target===event.id&&r.state!=='verified');
    if(!exists&&godWorkshop.record({kind:'catalogue',target:event.id,venue:'bibliotheque',reason:'event_album_missing',minute:Math.floor(life.minute)}))saveLife();
    pending.textContent=title+' · Demande notée. L’image doit provenir de cette séance, puis être remise à Rémy.';
   }));
   continue;
  }
  panel.append(actionButton('Ouvrir · '+title,()=>{
   const item=cinemaArchive.read(event.id);
   if(!item||explore.current?.venueId!=='bibliotheque')return;
   const image=document.createElement('img');image.alt='Image témoin de '+title;image.width=192;
   selectedImage=image;
   let decoded=false,failed=false;
   result.replaceChildren(textEl('h3',title),textEl('p','Remise à Rémy le '+civilGameDate(item.deposited).label+'.'),image);
   const verifyVisible=()=>{
    const current=cinemaArchive.read(event.id);
    if(!decoded||failed||selectedImage!==image||!panel.open||!started||!worldSession.owned||document.hidden||
       life.paused||explore.current?.venueId!=='bibliotheque'||!image.isConnected||!image.closest('dialog[open]')||
       image.naturalWidth<40||image.naturalHeight<24||current?.image!==item.image||current?.deposited!==item.deposited)return;
    if(godWorkshop.verify({kind:'catalogue',target:event.id,proof:'event_album_visible',minute:Math.floor(life.minute)}))saveLife();
   };
   showProof=verifyVisible;
   image.onload=()=>{decoded=true;verifyVisible();};
   image.onerror=()=>{
    if(failed)return;
    failed=true;
    if(selectedImage===image&&image.isConnected)result.append(textEl('p','Image illisible. Le dossier reste ouvert.','muted'));
   };
   image.src=item.image;
  }));
 }
 if(!screenings.length)panel.append(textEl('p','Aucune séance du cinéma au catalogue.','muted'));
 panel.append(result);host.append(panel);
}
function openResidentMap(id,section='residentDetail'){
 selectedResident=id;openMap();
 $('#mapInhabitants').open=true;
 $('#'+section)?.scrollIntoView({block:'nearest'});
}
function renderChatLife(n){const host=$('#chatLife');const friendship=getRelationship(relationships,n.id),options=encounterOptions(n);host.replaceChildren(textEl('div',`Relation · ${friendship.label}`));
 host.append(actionButton('Demander un croquis',()=>receiveSketch(n)),actionButton('Échanger nos numéros',()=>exchangePhone(n)));
 if(n.id==='remy'&&explore.current?.venueId==='bibliotheque')for(const e of cinemaProgram.publicOccurrences(life.minute)){
  if(e.status!=='shown'||!cinemaCaptures.has(e.id)||cinemaArchive.read(e.id))continue;
  host.append(actionButton('Remettre à Rémy · '+e.title,()=>{
   const delivered=cinemaArchive.deposit(e.id,{curator:'remy',venue:explore.current?.venueId,permitted:presentLibraryCurator(),minute:Math.floor(life.minute)});
   if(!delivered){toast('Rémy doit être présent et de service pour recevoir cette image.');return;}
   saveLife();toast('Image remise. Tu peux l’ouvrir sur l’ordinateur de la Mnémothèque.');renderChatLife(n);
  }));
 }
 if(n.id==='diego')renderDiegoAlbum(host,{library:false});
 host.append(actionButton('Proposer un rendez-vous',()=>{requestPrompt='';openCityPhone('meeting',n.id);}));if(genresFor(n.id).length)host.append(actionButton('Voir ses créations',()=>{requestPrompt='';openCityPhone('media-request',n.id);}));
 const prepared=cityRequests.media().find(row=>row.npc===n.id&&!row.library&&row.status==='ready');
 if(prepared&&mediaHandoffWithinReach(n.id))host.append(actionButton('Recevoir · '+prepared.title,()=>{if(cityRequests.pickup(prepared.id,n.id,life.minute,mediaHandoffWithinReach(n.id))){phoneStatus=n.name+' a ajouté la création à ton album.';openCityPhone('album');}}));
 if(TAILOR_MAKERS.includes(n.id))host.append(actionButton('Commander un vêtement',()=>showOrderQuote(n)));if(friendship.apartmentInvited){host.append(textEl('div','Invitation à son appartement reçue.'));const visit=textEl('button','Rejoindre son logement');visit.onclick=()=>{closeChat();explore.routeToHome(n.id);};host.append(visit);}const invitationButton=textEl('button','Demander une invitation');invitationButton.onclick=()=>sendMessage('Est-ce que je peux visiter ton appartement ?');if(options.canSuggestVisit)host.append(invitationButton);for(const venue of RELATIONSHIP_VENUES.filter(v=>v.hostIds.includes(n.id)&&(options.canSuggestPrivateVenues||friendship.invitedVenueIds.includes(v.id)))){const vb=textEl('button',friendship.invitedVenueIds.includes(venue.id)?'Invitation · '+venue.label:'Parler de '+venue.label);vb.onclick=()=>sendMessage('Est-ce que je peux visiter '+venue.label+' ?');host.append(vb);}const sheet=textEl('button','Sa fiche · '+(knowledge[n.id]?.notes.length||0)+' découverte'+((knowledge[n.id]?.notes.length||0)>1?'s':''));sheet.onclick=()=>openResidentMap(n.id);host.append(sheet);const memoryButton=textEl('button','Mémoire locale');memoryButton.onclick=()=>openResidentMap(n.id,'residentMemoryControls');host.append(memoryButton);const enquiry=textEl('button','Parler de mon enquête');enquiry.onclick=()=>{const line=explore.talk(n.id);bubble('assistant',line||'Je n’ai pas d’autre élément vérifié pour le moment. Les bornes du quartier peuvent t’aider à recouper les traces.');};host.append(enquiry);if(known(n.id,'goal')){const help=textEl('button',n.lastHelpDay===worldDay(life.minute)?'Encouragement partagé aujourd’hui':'Encourager son projet');help.disabled=n.lastHelpDay===worldDay(life.minute);help.onclick=()=>{if(life.encourage(n.id)){toast(n.name+' se souviendra de votre soutien.');renderChatLife(n);saveLife();}};host.append(help);}$('#npcRole').textContent=known(n.id,'work')?n.role:'Une personne à découvrir';}
function rememberDiscovery(n,question,reply,reveals,discoveries){if(containsObviousSecret(question)||containsObviousSecret(reply))return;const q=question.toLocaleLowerCase('fr');let flags=Array.isArray(reveals)?reveals.filter(f=>['work','goal','routine','social','culture'].includes(f)):[];if(!flags.length&&!/toi|tu |vous |ton |ta |tes /.test(q))return;const k=knowledge[n.id]||(knowledge[n.id]={flags:[],notes:[]});for(const f of flags)if(!k.flags.includes(f))k.flags.push(f);const titles={work:'Son activité',goal:'Ce qui lui tient à cœur',routine:'Sa journée',social:'Ses liens',culture:'Sa vision du monde'};if(!k.notes.some(note=>note.text===reply))k.notes.push({title:(Array.isArray(discoveries)&&discoveries[0]?.label&&discoveries[0].label.length<80?discoveries[0].label:null)||titles[flags[0]]||'Ses paroles',text:reply.slice(0,1200)});k.notes=sanitizeDiscoveryNotes(k.notes);if(chatNpc?.id===n.id)renderChatLife(n);saveLife();}
addEventListener('pagehide',()=>{stopSessionAI();if(started)saveLife();});addEventListener('pageshow',e=>{if(e.persisted&&started)location.reload();});document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden){stopSessionAI();if(started)saveLife();}});
function paintSpokenBubble(el,spoken){el.textContent=spoken;}
function bubble(role,txt){if(role==='assistant'&&chatNpc)chatVoiceUntil=performance.now()+2400;const el=document.createElement('div');el.className='bubble '+role;if(role==='user'||role==='assistant')el.dataset.speaker=role==='user'?'Cindy':chatNpc?.name||'';const protectedTurn=role==='assistant'&&npcOverseerReference(txt);paintSpokenBubble(el,protectedTurn?npcUnknownReference(chatNpc?.id):txt);$('#messages').append(el);$('#messages').scrollTop=$('#messages').scrollHeight;return el}
const phoneDialog=$('#cityPhone'),phoneContent=$('#phoneContent');
let phoneTab='contacts',phoneFocus=null,phoneStatus='',activePhoneCall=null;
const phoneStatuses={delivered:'Message déposé',answered:'Répondu',missed:'Manqué',busy:'Occupé',asleep:'Pas de réponse',declined:'Refusé'};
const tailorStatuses={quote:'Devis non accepté',supplies:'Achats à faire',transport:'Fournitures achetées · trajet vers l’atelier',sewing:'À l’atelier',ready:'Prêt à remettre',completed:'Remis et dans ton sac',expired:'Devis expiré',failed:'Commande arrêtée'};
const orderStamp=stamp=>{const m=Math.floor(stamp/60000);return 'jour '+worldDay(m)+' à '+formatWorldTime(m);};
const npcName=id=>id==='player'?'Cindy':id==='echo'?'Écho':life.get(id)?.name||id;
function residentWithinReach(id){
 if(!started||document.hidden||life.paused)return false;
 const near=renderNpcs.find(n=>n.id===id);
 return !!near&&Math.hypot(near.x-player.x,near.z-player.z)<=3.85&&!['arriving','leaving','entering','queued-entry'].includes(near.motionPhase);
}
function mediaHandoffWithinReach(id){
 if(!residentWithinReach(id))return false;
 const person=renderNpcs.find(n=>n.id===id);
 return !!person&&isPlayerGreetingSightClear({x:player.x,z:player.z,y:1.54},person,explore.sceneColliders(),1.54);
}
const AIR_RIDE_STATUS={reserved:'Voiture attribuée',en_route:'Approche',waiting:'Voiture posée, prête',aboard:'À bord',holding:'Attente d’une aire dégagée',landed:'Dépose',completed:'Terminé',cancelled:'Annulé'};
const airLabels={funds:'Solde fictif insuffisant. Aucun débit.',unavailable:'Les trois voitures sont occupées ou en entretien. Réessaie quand une voiture sera revenue.',route:'Choisis une destination différente de ton point de départ.',bags:'Bagages trop lourds ou volumineux pour ce véhicule.',active:'Tu as déjà une réservation active.',closed:'Ce trajet n’est plus utile ou la destination a fermé.',blocked:'Aire occupée. Aucun débit avant départ.',incident:'Incident : une dépose sûre est organisée.',timeout:'Tu n’étais pas sur l’aire dans le délai prévu.',manual:'Trajet annulé sans frais avant l’embarquement.'};
const roofGardenHud=textEl('aside','','room-bar');
roofGardenHud.style.cssText='top:auto;bottom:18%;width:min(390px,87vw);max-height:46vh;overflow:auto';
roofGardenHud.hidden=true;document.body.append(roofGardenHud);
let gardenHudKey='';
function gardenEntry(){
 const stop=gardenRoof&&airBlock(gardenRoof.buildingId);
 return stop&&playerGroundAccess(stop.x,stop.z)&&streetPositionSafe(stop.x,stop.z)?stop:null;
}
function gardenMode(){
 if(!started||document.hidden||life.paused||explore.indoors||airPlayer||chatNpc||$('dialog[open]'))return '';
 const layout=roofGardenLayout(airRoof);
 if(layout){
  if(roofBedInReach(airRoof,player))return 'bed';
  return Math.hypot(player.x-layout.arrival.x,player.z-layout.arrival.z)<=1.19?'down':'';
 }
 if(airRoof||!gardenRoof||Math.abs(player.x-gardenRoof.x)>19||Math.abs(player.z-gardenRoof.z)>9)return '';
 const stop=gardenEntry();
 return stop&&Math.hypot(player.x-stop.x,player.z-stop.z)<=1.65?'up':'';
}
function useGardenLift(mode){
 if(gardenMode()!==mode)return false;
 const stop=gardenEntry(),layout=roofGardenLayout(gardenRoof);
 if(!stop||!layout)return false;
 airRoof=mode==='up'?gardenRoof:null;airGroundResidence=null;
 Object.assign(player,mode==='up'?layout.arrival:{x:stop.x,z:stop.z,yaw:stop.yaw+Math.PI,pitch:0});
 keys={};joy={x:0,y:0};target=null;airUiKey='';gardenHudKey='';saveLife();return true;
}
function updateRoofGarden(active){
 const minute=Math.floor(life.minute);
 const ripened=roofGarden.advance(minute,active);
 cityWater.advance(minute,active);
 if(ripened)saveLife();
 renderRoofGarden();
}
function renderRoofGarden(){
 const minute=Math.floor(life.minute);
 const mode=gardenMode(),v=roofGarden.view(),water=cityWater.view(),hydration=cityWater.hydration('player',minute);
 const seedCount=mode==='bed'?explore.survivalView?.inventory?.[ROOF_BERRY_SEED]||0:0;
 const kit=mode==='bed'?[explore.survivalView?.inventory?.terre_toit||0,explore.survivalView?.inventory?.engrais_toit||0]:[0,0];
 const key=mode+':'+JSON.stringify([v,water,hydration,seedCount,kit]);
 if(key===gardenHudKey)return;
 gardenHudKey=key;roofGardenHud.hidden=!mode;if(!mode)return;
 if(mode!=='bed'){
  roofGardenHud.replaceChildren(actionButton(mode==='up'?'Ascenseur · Jardin sur le toit (101)':'Ascenseur · Retour à la rue',()=>useGardenLift(mode)));return;
 }
 const label={empty:'Prépare le bac avec les réserves du toit.',prepared:'Le bac est prêt à semer.',growing:'Pousse en cours · '+v.remaining+' min de jeu',ready:v.crop===ROOF_BERRY_FRUIT?'Les baies azur sont mûres.':'Les fruits sont mûrs.',depleted:'Plus de fournitures dans le bac. Apporte un sac de terre et une dose d’engrais du Marché circulaire.'}[v.phase];
 const act=id=>{
  if(gardenMode()!=='bed')return;
  const apply=()=>roofGarden.apply(id,{near:true,minute:Math.floor(life.minute),sowSeed:item=>explore.moveBagItem(item,-1),consumeKit:()=>explore.consumeRoofKit(),receive:(count,crop)=>crop===ROOF_BERRY_FRUIT?explore.moveBagItem(crop,count):explore.moveBagItem('fruit_toit',count)});
  if(!(id==='eau'?cityWater.draw('irrigation',apply):apply())){
   if(id==='harvest')toast('Il faut de la place pour toute la récolte.');
   return;
  }
  saveLife();if(id==='harvest')toast(v.crop===ROOF_BERRY_FRUIT?'Deux baies azur ont rejoint ton sac.':'Deux fruits du toit ont rejoint ton sac.');renderRoofGarden();
 };
 roofGardenHud.replaceChildren(textEl('strong','Jardin du toit · Bac partagé'),textEl('p',label),
  textEl('small','Citerne du 101 · '+water.raw+' unités de pluie en réserve · traitement avant distribution'));
 roofGardenHud.append(textEl('small','Robinet extérieur · '+water.potable+' unités d’eau traitée · Bu aujourd’hui '+Math.min(hydration.goal,hydration.drank)+'/'+hydration.goal),
  actionButton('Remplir une portion d’eau',()=>{
   if(gardenMode()!=='bed')return;
   if(cityWater.draw('gourde',()=>explore.moveBagItem('eau',1))){saveLife();renderRoofGarden();}
   else toast('Aucune eau ajoutée : réseau vide ou sac plein.');
  }));
 const labels={terre:'Terre',engrais:'Engrais',eau:'Eau du robinet'};
 if(v.phase==='empty'||v.phase==='prepared'){
  for(const [id,s] of Object.entries(v.inputs)){
   const b=actionButton(s.added?labels[id]+' ✓':'Ajouter · '+labels[id]+' ('+s.stock+' en réserve)',()=>act(id));
   b.disabled=s.added||!s.stock||(id==='eau'&&water.potable<2);roofGardenHud.append(b);
  }
  const sow=actionButton('Planter',()=>act('plant'));sow.disabled=v.phase!=='prepared';roofGardenHud.append(sow);
  const berries=actionButton('Planter · Baies azur (1 sachet)',()=>act('plant-berries'));
  berries.disabled=v.phase!=='prepared'||!seedCount;roofGardenHud.append(berries);
  if(!seedCount)roofGardenHud.append(textEl('small','Semences de baies azur : voir le rayon Jardinage à l’épicerie. Les fruits habituels ne demandent pas de sachet.'));
 }else if(v.phase==='depleted'){
  roofGardenHud.append(textEl('small','Dans ton sac : '+kit[0]+' terre · '+kit[1]+' engrais'));
  const refill=actionButton('Réapprovisionner le bac',()=>act('refill-kit'));
  refill.disabled=!kit.every(n=>n>0);roofGardenHud.append(refill);
 }else if(v.phase==='ready')roofGardenHud.append(actionButton(v.crop===ROOF_BERRY_FRUIT?'Récolter · 2 baies azur':'Récolter · 2 fruits',()=>act('harvest')));
}
const airHud=textEl('aside','','room-bar');airHud.id='airRideBanner';airHud.style.cssText='top:auto;bottom:26%;max-width:min(90vw,480px);width:max-content';airHud.hidden=true;document.body.append(airHud);
let airFleet=airMobility.displayFleet(),airRiders=new Set(airMobility.riders());
const homeBalcony=id=>homeBalconies.find(r=>r.residentId===id);
function playerGroundAccess(x,z,r=.22){
 return airGroundResidence?inResidenceForecourt(groundCourts.get(airGroundResidence),x,z,r):auroraPublicGround(x,z,r);
}
function returnResidenceGround(id){
 const court=groundCourts.get(id);if(!court)return false;
 airRoof=null;airGroundResidence=id;
 const depth=Math.min(court.length,.86);
 Object.assign(player,{x:court.x+court.nx*depth,z:court.z+court.nz*depth,yaw:court.stop.yaw+Math.PI,pitch:0});
 airUiKey='';return true;
}
function callResidenceTaxi(id){
 const court=groundCourts.get(id);if(!court||airPlayer)return false;
 openCityPhone('air',court.stop.id);return true;
}
function homeAirStop(id){
 const b=explore.catalog.homeBuilding[id]||explore.catalog.buildings.find(row=>row.playerHomes?.[id])?.id;
 return homeBalcony(id)||airBlock(b);
}
function drawGroundCourts(){
 for(const court of groundCourts.values()){
  const {x,z,nx,nz,tx,tz,length}=court,span=2.28,deck=length+.96,steel=[.17,.26,.29],cyan=[.19,.78,.91],green=[.32,.89,.52];
  const part=(u,v,y,w,h,d,c,m=9)=>box(x+tx*u+nx*v,y,z+tz*u+nz*v,nx?d:w,h,nx?w:d,c,m);
  part(0,deck*.5,.013,span,.025,deck,[.215,.278,.294],18);
  for(const side of [-1,1]){
   part(side*1.135,deck*.56,.42,.072,.84,deck*.82,steel);
   part(side*1.135,deck*.56,.851,.089,.035,deck*.82,cyan,1.33);
  }
  part(0,deck-.02,.44,span,.88,.10,steel);
  part(0,deck-.08,.893,span*.92,.036,.11,green,1.38);
  for(const u of [-.74,.74])part(u,length,.028,.12,.019,.85,[1,.61,.24],1.21);
 }
}
function atHomeBalconyDoor(id){
 const r=homeBalcony(id);
 return !airPlayer&&!explore.indoors&&!!r&&airRoof?.id===r.id&&Math.hypot(player.x-r.door.x,player.z-r.door.z)<=1.55&&insideAirRoof(r,player.x,player.z);
}
function placeOnElevatedHome(r){
 airGroundResidence=null;airRoof=r;
 if(r.door)Object.assign(player,{x:r.door.x+r.door.nx*1.14,z:r.door.z+r.door.nz*1.14,yaw:r.yaw+Math.PI,pitch:0});
 else Object.assign(player,{x:r.x,z:r.z,yaw:r.yaw,pitch:0});
 airUiKey='';
}
function useHomeBalconyDoor(){
 const r=airRoof;
 if(!r?.residentId||airPlayer||chatNpc||$('dialog[open]'))return false;
 if(!atHomeBalconyDoor(r.residentId)){toast('Avance jusqu’à la porte '+r.doorNumber+' sur le balcon.');return true;}
 explore.openBalconyDoor(r.residentId);return true;
}
function requestHomeBalcony(id){
 const dock=homeAirStop(id);
 if(!dock)return false;
 if(airPlayer){toast('Attends la dépose avant de changer de trajet.');return false;}
 const citizen=life.get(id),owned=['owned','rented'].includes(playerHousing.status(id,life.minute))||civicOffices?.canVisit(id,life.minute)===true;
 if(!owned&&(!citizen||!knownAirHome(citizen))){toast('Demande son adresse à cette personne avant de réserver un taxi.');return false;}
 if(airRoof?.id===dock.id){toast('Tu es au bon balcon. Approche-toi de la porte et appuie sur F.');return true;}
 const lower=groundCourts.get(dock.buildingId)?.stop;
 if(lower&&airGroundResidence===dock.buildingId){toast('Tu es devant cette résidence. Entre dans le hall et prends l’ascenseur.');return true;}
 openCityPhone('air',lower?.id||dock.id);return true;
}
function drawHomeBalconies(){
 for(const r of homeBalconies){
  const {height:y,deck:b,door:p}=r,metal=[.145,.235,.259],edge=[.32,.43,.46],light=[.20,.81,.89];
  box(b.x,y-.15,b.z,b.w,.3,b.d,metal,9);
  const part=(t,out,dy,w,h,d,c,m=9)=>box(p.x+p.tx*t+p.nx*out,y+dy,p.z+p.tz*t+p.nz*out,p.nx?d:w,h,p.nx?w:d,c,m);
  const span=p.nx?b.d:b.w,reach=p.nx?b.w:b.d;
  for(const side of [-1,1]){
   part(side*(span/2-.075),reach*.53,.41,.09,.82,reach*.89,metal,9);
   part(side*(span/2-.075),reach*.53,.839,.125,.039,reach*.89,edge,21);
  }
  const opening=Math.min(2.05,span*.58),rail=(span-opening)/2;
  for(const side of [-1,1]){
   const u=side*(opening+rail)/2;
   part(u,reach-.07,.41,rail,.82,.105,metal);
   part(u,reach-.075,.843,rail,.04,.078,light,1.18);
  }
  part(0,.052,1.18,1.62,2.36,.103,[.115,.24,.29],9);
  for(const t of [-.84,.84])part(t,.10,1.21,.076,2.42,.14,edge,21);
  part(0,.11,2.435,1.86,.083,.19,[1,.66,.30],1.27);
  part(0,.12,2.69,1.0,.30,.13,metal,9);
  facadeLettering.push({text:String(r.doorNumber),x:p.x+p.nx*.195,z:p.z+p.nz*.195,y:y+2.69,nx:p.nx,nz:p.nz,tx:p.tx,tz:p.tz,width:.83,height:.228,color:'#effbfa'});
  // Flush indication of the taxi center, never collision or an extra door.
  for(const q of [-1,1])part(q*.51,reach*.62,.008,.05,.016,.72,[.40,.59,.55],.3);
 }
}
function drawRoofCrop(){
 const plot=roofGardenLayout(airRoof),v=roofGarden.view();
 if(!plot||!['growing','ready'].includes(v.phase))return;
 const {x,y,z}=plot.bed,berries=v.crop===ROOF_BERRY_FRUIT,k=v.phase==='ready'?1:.21+.7*(1-v.remaining/v.growMinutes);
 for(const i of [-1,0,1]){
  const cx=x+i*.91,cy=y+.06,h=(berries?.48:.78)*k;
  cylinder(cx,cy+h/2,z,.027,h,[.22,.45,.20],3,6);
  for(let j=0;j<5;j++){
   const a=j*2.39+i,t=j/5,bx=cx+Math.sin(a)*.06,bz=z+Math.cos(a)*.06,base=cy+h*(.45+t*.45);
   const leaf=berries?(j%2===0?[.24,.64,.57]:[.15,.42,.49]):(j%2===0?[.25,.63,.37]:[.13,.46,.35]),len=(.28+.18*t)*k,side=.13*k;
   const end=[bx+Math.sin(a)*len,base+.14*k,bz+Math.cos(a)*len];
   const left=[bx+Math.cos(a)*side+Math.sin(a)*len*.52,base+.16*k,bz-Math.sin(a)*side+Math.cos(a)*len*.52];
   const right=[bx-Math.cos(a)*side+Math.sin(a)*len*.52,base+.10*k,bz+Math.sin(a)*side+Math.cos(a)*len*.52];
   tri([cx,base,z],left,end,[0,1,0],leaf,3);tri([cx,base,z],end,right,[0,1,0],leaf.map(q=>q*.81),4);
  }
  if(v.phase==='ready')for(const d of berries?[-1,0,1]:[-1,1])sphere(cx+d*.086,cy+h*(d===0?.92:.73),z+.08,berries?.055:.082,berries?[.21,.54,1]:[.94,.47,.32],2);
 }
}
function drawAirTerraces(){
 for(const r of airTerraces){
  const {x,z,height:y,w,d}=r;
  box(x,y-.063,z,w,.126,d,[.19,.24,.28],9);
  for(const side of [-1,1]){
   box(x+side*(w/2-.07),y+.46,z,.13,.92,d,[.18,.32,.38],3);
   box(x,y+.46,z+side*(d/2-.07),w,.92,.13,[.18,.32,.38],3);
   box(x+side*(w/2-.07),y+.95,z,.17,.06,d,[.45,.8,.80],1.15);
   box(x,y+.95,z+side*(d/2-.07),w,.06,.17,[.45,.8,.80],1.15);
  }
  drawPremiumRoofTerrace({box,tri},r);
  const plot=roofGardenLayout(r);
  if(plot){
   const b=plot.bed,l=plot.lift,c=plot.collector,metal=[.15,.28,.31],mint=[.43,.92,.76];
   box(b.x,b.y-.29,b.z,b.w,.54,b.d,metal,12);
   box(b.x,b.y,b.z,b.w-.12,.075,b.d-.12,[.24,.146,.085],2);
   for(const q of [-1,1])box(b.x,b.y+.03,b.z+q*.49,b.w,.08,.08,mint,1.14);
   const px=b.x+1.26,pz=b.z-.06;
   box(px,y+.86,pz,.11,.53,.12,[.35,.58,.61],22);
   box(px,y+1.12,pz+.16,.115,.1,.39,[.42,.65,.66],25);
   box(px,y+1.04,pz+.31,.10,.19,.10,[.36,.62,.63],25);
   box(px+.075,y+1.15,pz,.19,.04,.055,mint,1.25);
   // Open-air rain funnel, sealed cistern and conduit into the roof.
   box(c.x,y+.43,c.z,.80,.77,.78,metal,12);
   box(c.x,y+.47,c.z+.40,.063,.31,.016,[.24,.77,.91],1.18);
   box(c.x,y+.88,c.z,.46,.18,.46,[.24,.36,.38],14);
   for(const q of [-1,1]){
    box(c.x+q*.435,y+1.01,c.z,.046,.14,.92,[.34,.51,.55],14);
    box(c.x,y+1.01,c.z+q*.435,.92,.14,.046,[.34,.51,.55],14);
   }
   box(c.x,y+.956,c.z,.87,.032,.87,[.09,.24,.29],19);
   box(c.x+.49,y+.13,c.z,.29,.17,.16,[.41,.61,.67],14);
   box(l.x,l.y,l.z,l.w,2.08,l.d,metal,11);
   box(l.x,l.y,l.z-.35,.89,1.86,.045,[.25,.45,.47],16);
   box(l.x,.80+y,l.z-.39,1.2,.037,.042,mint,1.3);
  }

 }
}
const insideAirRoof=(r,x,z)=>x>-64.9&&x<64.9&&z>-104.95&&z<31.9&&(r.deck?onAirBalcony(r.deck,x,z):Math.abs(x-r.x)<r.w/2-.26&&Math.abs(z-r.z)<r.d/2-.26);
function stopOnRoof(r){if(r.residentId)return airBalconyStop(r);const {w,d,...stop}=r;return stop;}
function restoreAirRoof(){
 for(const entry of stored?.airRoofGuests||[]){
  const roof=airTerraces.find(r=>r.id===entry.roof),n=life.get(entry.id);
  if(roof&&n&&Number.isFinite(entry.until)){
   n.held=true;airRoofGuests.set(n.id,{roof,until:Math.min(entry.until,airMobility.time+40)});
  }
 }
 const r=[...airTerraces,...homeBalconies].find(row=>row.id===stored?.airRoof),last=stored?.exploration?.location;
 if(!r||airMobility.riderVehicle())return;
 airRoof=r;Object.assign(player,{x:r.x,z:r.z,yaw:r.yaw,pitch:0});
 if(insideAirRoof(r,last?.x,last?.z)&&gardenWalkable(r,last.x,last.z))Object.assign(player,{x:last.x,z:last.z,yaw:last.yaw,pitch:last.pitch});
}
function roofResidentView(id,{roof,until}){
 const n=life.get(id),t=Math.max(0,38-(until-airMobility.time)),travel=Math.min(8,Math.max(0,t-1)),angle=roof.yaw+travel*.57;
 const r=1.9,x=roof.x+r*Math.cos(angle),z=roof.z+r*Math.sin(angle),walking=t>1&&t<9&&chatNpc?.id!==id;
 return {...n,x,z,roofHeight:roof.height,heading:Math.atan2(-Math.sin(angle),-Math.cos(angle)),walking,
  gaitPhase:(travel*1.9*.57/.61)*Math.PI,gaitStride:walking?.79:0,gaitDistance:travel*1.9*.57,trafficWait:0,
  held:chatNpc?.id===id,activityPose:null,conversationGesture:null,motionTime:t,plan:{...n.plan,kind:'leisure',label:walking?'Se promène sur le toit-terrasse':'Observe la ville depuis le toit-terrasse'}};
}
function giveRoofGuestView(id,pad){
 const n=life.get(id),roof=airTerraces.find(r=>r.id===pad.id);if(!n||!roof)return false;
 airNpcFollow.delete(id);airRoofGuests.set(id,{roof,until:airMobility.time+38});
 n.held=true;n.walking=false;explore.resetAirResident?.(id);return true;
}
function tickRoofGuests(){
 for(const [id,entry] of airRoofGuests){
  const n=life.get(id);if(!n){airRoofGuests.delete(id);continue;}
  n.held=true;n.walking=false;
  if(airMobility.time<entry.until||chatNpc?.id===id)continue;
  const exit=airBlock(entry.roof.buildingId);
  if(exit&&streetPositionSafe(exit.x,exit.z,.32)){
   airRoofGuests.delete(id);releaseNpcRide(id,exit);
   daybook.record({npcId:id,minute:life.minute,kind:'action',place:'street',detail:'Redescend du toit-terrasse par l’escalier de l’immeuble.',eventId:'toit:sortie:'+id+':'+Math.floor(airMobility.time)});
  }
 }
}
function currentAirDoors(id,building,venueId){
 const door=building?.storefronts?.find(f=>f.venueId===venueId)?.door||building?.door;
 if(!door||building.decorOnly)return null;
 const label=venueId?building.venueNames[venueId]||placeNameLife(venueId):building.address?.label||building.label;
 return airDoorStop(id,door,label,{canStand:(x,z,r)=>streetPositionSafe(x,z,r)&&(!building.avenueStairs||auroraPublicGround(x,z,r)),buildingId:building.id,...(venueId?{venueId}:{})});
}
function airBuilding(id){return explore.catalog.buildings.find(b=>b.id===id);}
function airVenue(venueId){return currentAirDoors('venue:'+venueId,airBuilding(explore.catalog.venueBuilding[venueId]),venueId);}
function airBlock(buildingId){return currentAirDoors('block:'+buildingId,airBuilding(buildingId));}
function airPark(area){
 const x=area.entrance.x,z=area.entrance.z;
 if(!streetPositionSafe(x,z,.78))return null;
 return {id:'park:'+area.id,label:area.title,x,z,yaw:area.side*Math.PI/2,height:0,kind:'street'};
}
function knownAirHome(n){
 const b=airBuilding(explore.catalog.homeBuilding[n.id]),address=b?.address?.label;
 if(!address)return false;
 const note=(knowledge[n.id]?.notes||[]).some(r=>r.title==='Adresse partagée'&&r.text===address);
 const invitation=getRelationship(relationships,n.id)?.apartmentInvited;
 return invitation||note?{b,address}:null;
}
function airAddressAnswer(n,txt){
 const q=txt.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 if(!/\b(?:ton adresse|ta rue|ton numero de porte|ou (?:est ton (?:appart|logement)|habites[- ]?tu))\b/.test(q))return false;
 const b=airBuilding(explore.catalog.homeBuilding[n.id]),tie=getRelationship(relationships,n.id);
 if(!b?.address||(!knownAirHome(n)&&!(tie?.trust>=58))){
  recordResidentLine(n,txt,'Je préfère garder mon adresse privée pour le moment. On peut se retrouver dans le quartier.');return true;
 }
 const k=knowledge[n.id]||(knowledge[n.id]={flags:[],notes:[]}),address=b.address.label;
 if(!(k.notes||[]).some(r=>r.title==='Adresse partagée'&&r.text===address))k.notes=sanitizeDiscoveryNotes([...(k.notes||[]),{title:'Adresse partagée',text:address}]);
 const dock=homeBalcony(n.id);
 recordResidentLine(n,txt,'J’habite au '+address+'. '+(dock?'Le taxi peut te déposer devant le hall ou à mon balcon, porte '+dock.doorNumber+'. Dans les deux cas, il faut sonner.':'Le taxi peut te déposer devant le hall. Prends l’ascenseur puis sonne au palier.'));return true;
}
function listAirDestinations(){
 const rows=[];
 for(const venueId of Object.keys(explore.catalog.venueBuilding)){
  if(venueId==='seuil'&&!discoveredClues.has('threshold_trace'))continue;
  if(RELATIONSHIP_VENUES.some(v=>v.id===venueId)&&!Object.keys(relationships.npcs).some(id=>getRelationship(relationships,id).invitedVenueIds.includes(venueId)))continue;
  const stop=airVenue(venueId);if(stop)rows.push({group:'Commerces et lieux',stop,label:stop.label+' · '+airBuilding(stop.buildingId).address.label});
 }
 for(const outlet of cityDirector.expansion.all().filter(o=>o.ready)){
  const at=airCurbStop({x:outlet.workX,z:outlet.z},{canStand:streetPositionSafe});
  if(at)rows.push({group:'Commerces et lieux',stop:{...at,id:'venue:'+outlet.id,label:outlet.name},label:outlet.name});
 }
 for(const area of streetSpaces.spaces){const stop=airPark(area);if(stop)rows.push({group:'Jardins',stop,label:stop.label});}
 for(const roof of airTerraces)rows.push({group:'Toits-terrasses accessibles',stop:stopOnRoof(roof),label:roof.label});
 const homes=new Map();
 function listHome(id,name,b){
  const ground=airBlock(b.id),dock=homeBalcony(id);
  for(const stop of [ground,dock&&stopOnRoof(dock)].filter(Boolean)){
   const entry=homes.get(stop.id)||{stop,names:[],address:stop.residentId?dock.label:b.address.label};
   entry.names.push(name);homes.set(stop.id,entry);
  }
 }
 for(const n of npcs){const known=knownAirHome(n);if(known)listHome(n.id,n.name,known.b);}
 for(const b of explore.catalog.buildings)for(const id of Object.keys(b.playerHomes||{})){
  const status=playerHousing.status(id,life.minute);
  if(['rented','owned'].includes(status)||civicOffices.primary===id||civicOffices?.canVisit(id,life.minute)===true)listHome(id,status==='available'?'Visite du logement':'Mon logement',b);
 }
 for(const row of homes.values())rows.push({group:row.stop.residentId?'Balcons d’appartements':'Adresses connues',stop:row.stop,label:row.names.join(' / ')+' · '+row.address+(row.stop.residentId?'':' · entrée sur l’avenue')});
 for(const b of explore.catalog.buildings){
  if(homes.has('block:'+b.id))continue;
  const stop=airBlock(b.id);if(stop)rows.push({group:'Entrées d’immeubles',stop,label:b.address.label+' · entrée'});
 }
 return rows;
}
function airStandForNpc(n){
 const view=explore.residentLocator(n.id,{sync:false,access:false});
 const point=view.kind==='street'?view.position:n;
 return airCurbStop(point,{canStand:streetPositionSafe});
}
function npcAirDestination(n){
 const plan=n.plan;if(plan.place==='home'){const dock=homeAirStop(n.id);return dock?stopOnRoof(dock):airBlock(explore.catalog.homeBuilding[n.id]);}
 if(plan.pocketPark||plan.stewardVenue){const area=streetSpaces.spaces.find(s=>s.id===(plan.pocketPark||plan.stewardVenue));if(area)return airPark(area);}
 if(plan.outdoor||plan.expansionSite||['place','jardin'].includes(plan.place)&&!plan.serviceInterior&&['leisure','social'].includes(plan.kind)){
  const stop=airCurbStop(n.destination,{canStand:streetPositionSafe});
  return stop&&{...stop,label:journalPlace(plan.place)};
 }
 return airVenue(plan.place);
}
function drawAirFleet(t){
 const glassTri=(...args)=>{if(args[5]!==43&&args[5]!==48&&args[5]!==56)return tri(...args.slice(0,6),undefined,args[6]);const v=vertices;vertices=parkGlass;tri(...args.slice(0,6));vertices=v;};
 const docks=new Map(airFleet.flatMap(v=>v.dock?.balcony?[[v.dock.stopId,v.dock]]:[]));
 for(const r of homeBalconies){
  if(Math.hypot(r.x-player.x,r.z-player.z)>83)continue;
  drawBalconyGate({box},r,balconyGateProgress(r,docks.get(r.id)));
 }
 for(const v of airFleet){
  const distance=Math.hypot(v.x-player.x,v.z-player.z),gap=Math.abs(v.y-(airPlayer?.y??airRoof?.height??0));
  if(distance>90)continue;
  const echoPhase=distance<24&&gap<24?(reducedMotion||life.paused?0:t*.90):undefined;
  const transfer=v.dock?.owner&&airNpcTransfers.get(v.dock.owner),movingRider=transfer&&life.get(v.dock.owner);
  const move=movingRider&&transfer.rideId===v.rideId&&pearlEntryPose(v,transfer.side,transfer.time,{
   exiting:transfer.exiting,height:residentCostume(movingRider.id)?.height??movingRider.height});
  drawFlightPod({tri:glassTri},v.id==='cargo-1'?v:{...v,detail:distance<9&&gap<12,echoPhase,transfer:move||null});
  if(v.id==='cargo-1'||distance>19)continue;
  if(move){
   const walking=move.moving&&!reducedMotion;
   person({...movingRider,x:move.x,z:move.z,roofHeight:move.offset,route:[],walking,held:false,
    streetTransitionPhase:null,motionPhase:walking?'moving':'active',activityPose:walking?'walk':'idle',
    gaitPhase:move.gait,gaitStride:walking?.62:0,gaitStepLength:.38,taxiSit:move.poseBlend,
    conversationGesture:null,visibleGesture:null,motionQueued:false,motionTime:transfer.time,
    seatHeight:move.seatHeight,passengerFootY:move.footY},0,{scale:move.scale,xScale:move.xScale,zScale:move.zScale,yaw:move.yaw});
   continue;
  }
  // Render only the real passenger, and use the side where they boarded.
  const rider=v.riderId&&life.get(v.riderId);
  if(rider){
   const fit=pearlPassengerMount(residentCostume(rider.id)?.height??rider.height,airSeatSides.get(rider.id));
   person({...rider,x:v.x+fit.x*Math.cos(v.yaw)-fit.z*Math.sin(v.yaw),z:v.z+fit.x*Math.sin(v.yaw)+fit.z*Math.cos(v.yaw),roofHeight:v.y+fit.offset,
    heading:Math.PI-v.yaw,route:[],walking:false,held:false,streetTransitionPhase:null,motionPhase:'active',
    activityPose:'sit-passenger',conversationGesture:null,visibleGesture:null,motionQueued:false,motionTime:0,seatHeight:fit.seatHeight,passengerFootY:fit.footY},0,{...fit,yaw:v.yaw});
  }
 }
}
function airEvent(e){
 if(e.owner==='player'){
  const messages={reservation:'Voiture attribuée. Le suivi indique le point de prise en charge.',pickup:'La voiture est là. Approche et appuie sur F.',board:'Tu es à bord. La voiture décolle.',arrival:'Arrivée : '+(airStop(e.pad,airMobility.list(e.owner).find(r=>r.id===e.rideId))?.label||'trajet terminé')+'.',cancel:'Réservation annulée avant départ. Aucun débit.',fault:'Dépose sûre en préparation, sans frais pour l’incident.',pass_blocked:'Renouvellement suspendu : pas assez de crédits fictifs.',pass_renew:'Abonnement aérien renouvelé pour 30 jours.'};
  if(messages[e.type])toast(messages[e.type]);
 }else if(['board','arrival'].includes(e.type)&&daybook){
  const ride=airMobility.list(e.owner).find(r=>r.id===e.rideId);
  if(e.type==='arrival'&&ride?.work&&ride.vehicleId!==CARGO_ID)equipment.arrival({owner:e.owner,destination:e.pad,work:true,emergency:ride.emergency});
  const pad=airStop(e.pad,ride);
  daybook.record({npcId:e.owner,minute:life.minute,kind:'action',place:'street',detail:e.type==='board'?'Embarque dans une voiture volante.':'Sort de la voiture volante près de '+(pad?.label||'son prochain lieu')+'.',eventId:'vol:'+e.rideId+':'+e.type});
 }
 saveLife();
}
function currentAirOrigin(){
 if(airRoof)return stopOnRoof(airRoof);
 if(!explore.indoors&&airGroundResidence)return groundCourts.get(airGroundResidence)?.stop||null;
 if(!explore.indoors)return airCurbStop(player,{canStand:(x,z,r)=>auroraPublicGround(x,z,r)&&streetPositionSafe(x,z,r)});
 const current=explore.current;
 return current.venueId&&airVenue(current.venueId)||airBlock(current.buildingId);
}
const canBoardHere=r=>{
 if(r?.phase!=='waiting'||explore.indoors||explore.seated)return false;
 const at=airStop(r.from,r);
 return !!at&&(!at.residentId||airFleet.some(v=>v.rideId===r.id&&v.dock?.ready))&&(at.kind==='roof'?at.id===airRoof?.id:!airRoof)&&Math.hypot(player.x-at.x,player.z-at.z)<=2.9;
};
let lastLampViewportAt=-Infinity,lastLampViewportRoom=null;
function sampleWorkshopLampPixels(time,vp,eye,modal,zoom=1){
 const room=explore.room,roomId=room?.id;
 if(explore.current?.venueId!=='atelier'){
  if(lastLampViewportRoom){lampPixels.clear();lastLampViewportRoom=null;}
  return;
 }
 if(lastLampViewportRoom&&lastLampViewportRoom!==roomId)lampPixels.clear();
 lastLampViewportRoom=roomId;
 if(!started||!worldSession.owned||life.paused||document.hidden||modal||chatNpc||moving||drag||
   time-lastLampViewportAt<.30||!document.elementFromPoint)return;
 const repaired=explore.lampRepairRecorded;
 if(repaired&&!lampPixels.pending)return;
 const lamp=room?.hotspots.find(h=>h.objectId==='repair_lamp'),witness=lamp?.witness;
 if(!witness||Math.hypot(player.x-lamp.x,player.z-lamp.z)>2.7||eye[0]<=witness.x+.2)return;
 // NPCs can cross the view without moving the camera. Let them clear the
 // small sightline rather than attribute their pixels to the witness panel.
 const dx=witness.x-eye[0],dz=witness.z-eye[2],length=Math.hypot(dx,dz);
 if(renderNpcs.some(n=>{
  const nx=n.x-eye[0],nz=n.z-eye[2],along=(nx*dx+nz*dz)/length;
  return along>0&&along<length+.18&&Math.abs(nx*dz-nz*dx)/length<.53;
 }))return;
 lastLampViewportAt=time;
 const w=canvas.width,h=canvas.height; if(w<32||h<32)return;
 if(!gl&&(softwareFrame?.geometry!==activeGeometry||softwareFrame.width!==w||softwareFrame.height!==h))return;
 const values=[],indices=new Set(),scratch=new Uint8Array(4);
 try{
  for(const offset of [-.155,0,.155]){
   const point=project(vp,witness.x,witness.y,witness.z+offset);
   if(point.w<.20||Math.abs(point.x)>.95||Math.abs(point.y)>.95)return;
   const sx=point.x*.5+.5,sy=.5-point.y*.5;
   if(document.elementFromPoint(sx*innerWidth,sy*innerHeight)!==canvas)return;
   const x=Math.floor(sx*w),y=Math.floor(sy*h),index=y*w+x;if(indices.has(index))return;indices.add(index);
   let rgb;
   if(gl){scratch.fill(0);gl.readPixels(x,h-1-y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,scratch);rgb=scratch;}
   else rgb=softwareFrame?.image?.data?.subarray(index*4,index*4+4);
   if(!rgb?.[3])return;
   values.push(.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]);
  }
 }catch{return;}
 const view=[w,h,...eye,player.yaw,player.pitch,zoom].map(x=>Number(x).toFixed(3)).join('|');
 const observed=lampPixels.observe({roomId,view,mode:gl?'webgl':'compatibility',time,values},{repaired});
 if(!observed)return;
 const target='temoin:'+roomId,minute=Math.floor(life.minute);
 if(observed.outcome==='visible'){
  const row=godWorkshop.list().find(r=>r.kind==='lumiere'&&r.target===target);
  if(!row)godWorkshop.record({kind:'lumiere',target,venue:'atelier',reason:'adjusted',minute});
  if(godWorkshop.verify({kind:'lumiere',target,proof:'light_pixels',minute}))saveLife();
  toast('Le changement du témoin de la lampe a été mesuré sur l’image du jeu.');
 }else if(godWorkshop.record({kind:'lumiere',target,venue:'atelier',reason:'no_difference',minute})){
  saveLife();toast('L’éclairage du témoin n’a pas changé sur les vues comparables.');
 }
}
function inspectWorkshopLamp({room,before,result,revision}){
 if(!started||!worldSession.owned||life.paused||document.hidden||room!==explore.room||explore.current?.venueId!=='atelier')return null;
 const compare=result?.step==='test_lamp'&&typeof lampPixels!=='undefined'&&lampPixels.arm(room.id,performance.now()/1000);
 const anchor=room.hotspots.find(h=>h.objectId==='repair_lamp')?.emitter;
 const sample=lampEmitterInMesh(activeGeometry,anchor);
 const finding=observeWorkshopLamp({before,result,roomId:room.id,revision,sample});
 const minute=Math.floor(life.minute),target=finding?.target;
 if(finding?.status==='no_effect'){
  if(godWorkshop.record({kind:'machine',target,venue:'atelier',reason:'no_effect',minute}))saveLife();
  return 'Réparation enregistrée, mais le modèle de la lampe n’émet pas. Vérification à reprendre dans God.';
 }
 if(finding?.status==='verified'){
  if(godWorkshop.verify({kind:'machine',target,proof:'machine_effect',minute}))saveLife();
  return compare?'Le modèle est allumé. Ferme le panneau sans bouger pour comparer l’image du même témoin.':'Le témoin lumineux est présent dans le modèle de la lampe. Aucun contrôle de l’image à l’écran.';
 }
 return 'La réparation est enregistrée, mais l’effet de la lampe n’a pas pu être mesuré.';
}
function cockpitDiagnostic(ride,board,beforeRevision){
 const craft=airMobility.displayFleet().find(v=>v.id===ride.vehicleId),present=craft?.rideId===ride.id;
 if(!present)return null;
 const venue=ride.from==='terminus'?'gare':airStop(ride.from,ride)?.venueId||'street';
 const evidence={venue,machineId:craft.id,actionId:'monter'};
 const candidates=[{venue,id:craft.id,visible:true,authorized:true,inspected:true,
  availability:'available',bindings:[{intent:'board',id:'monter'}]}];
 const current=airMobility.active(),rider=airMobility.riderVehicle('player');
 const measured=rider?.rideId===ride.id&&current?.id===ride.id&&current.phase==='aboard';
 const result=triageGodMachine({venue,intent:'board',candidates,
  attempt:{...evidence,id:ride.id,revision:beforeRevision,expectedEffect:'embarquement'},
  observation:{...evidence,attemptId:ride.id,revision:airMobility.revision,effect:'embarquement',final:board.ok===true&&board.replayed!==true,changed:measured}});
 const minute=Math.floor(life.minute),target=result?.target&&result.target+':'+ride.from;
 if(result?.status==='no_effect'&&godWorkshop.record({kind:'machine',target,venue,reason:'no_effect',minute})){
  saveLife();toast('Le véhicule n’a pas confirmé ton embarquement. God a ouvert un dossier.');
 }
 if(result?.status==='verified'&&godWorkshop.verify({kind:'machine',target,proof:'machine_effect',minute}))saveLife();
 return result;
}
function boardAirPlayer(){
 const ride=airMobility.active();
 if(!canBoardHere(ride))return false;
 if(life.paused){toast('Reprends la ville pour monter.');return true;}
 // A saved stop keeps its coordinates, not its permission to use a private balcony.
 if(ride.to.startsWith('balcony:')&&!listAirDestinations().some(({stop})=>stop.id===ride.to)){
  airMobility.cancel('player',ride.id,'closed');
  toast('Ce balcon n’est plus accessible. Trajet annulé sans débit.');
  saveLife();return true;
 }
 const luggage=explore.checkLuggageLoad?.(AIR_CAPACITY)||{ok:true,ids:[]};
 if(!luggage.ok){toast('Ce véhicule accepte 18 unités de poids, 3 emplacements et 20 de volume. Ajuste tes bagages avant de monter.');return true;}
 const beforeRevision=airMobility.revision;
 const board=airMobility.board('player',ride.id,{near:true,baggage:luggage.ids,load:()=>explore.loadLuggage?.(ride.id,AIR_CAPACITY)?.ok!==false});
 if(!board.ok){
  if(board.rollbackBaggage)explore.unloadLuggage?.(ride.id);
  toast(airLabels[board.reason]||'L’embarquement reste en attente.');return true;
 }
 if(cockpitDiagnostic(ride,board,beforeRevision)?.status==='no_effect')return true;
 closeChat();if(phoneDialog.open)phoneDialog.close();keys={};joy={x:0,y:0};const from=airStop(ride.from,ride),to=airStop(ride.to,ride);airRoof=null;airGroundResidence=null;player.yaw=Math.atan2(to.x-from.x,from.z-to.z);player.pitch=-.19;saveLife();return true;
}
function releaseNpcRide(id,pad){
 const n=life.get(id);if(!n)return;
 const move=airNpcFollow.get(id);airNpcFollow.delete(id);airNpcTransfers.delete(id);airSeatSides.delete(id);
 if(move?.held||pad){n.held=false;delete n.heldInterior;}
 if(pad){n.x=pad.x;n.z=pad.z;explore.resetAirResident?.(id);}
 if(n.destination)n.route=makeRoute(n,n.destination,n.profile?.index||0,true);
 n.walking=!!n.route?.length;
}
function airResidentTripIssue(ride){
 const plan=life.get(ride.owner)?.plan;
 if(!plan||plan.key!==ride.planKey)return 'changed';
 if(ride.work&&!workFlightEligible(ride))return 'changed';
 if(plan.place!=='home'&&!plan.outdoor&&cityVenueOpenAt(serviceCatalog,plan.place,life.minute)===false)return 'closed';
 return null;
}
function holdOrGuideNpc(ride){
 const n=life.get(ride.owner),pad=airStop(ride.from,ride);if(!n||!pad)return;
 // The boarding pose is updated before the fleet tick. Verify the trip
 // before that pose can commit a fare, not only while the fare is still due afterwards.
 const issue=ride.payment==='due'?airResidentTripIssue(ride):null;
 if(issue){if(airMobility.cancel(ride.owner,ride.id,issue).ok)releaseNpcRide(ride.owner);return;}
 function commitBoard(transfer){
  const result=airMobility.board(n.id,ride.id,{near:true});
  if(result.ok){
   if(transfer)airSeatSides.set(n.id,transfer.side);
   airNpcTransfers.delete(n.id);
  }else if(['funds','work','bags'].includes(result.reason)){
   if(airMobility.cancel(n.id,ride.id,result.reason==='work'?'changed':result.reason).ok)releaseNpcRide(n.id);
  }
  // A temporarily out-of-date pose must not rewind a completed animation.
 }
 let track=airNpcFollow.get(n.id);
 if(airMobility.riderVehicle(n.id)){
  if(!track||!track.held){n.held=true;delete n.heldInterior;airNpcFollow.set(n.id,{held:true,rideId:ride.id});}
  return;
 }
 if(n.held&&airNpcFollow.get(n.id)?.held!==true)return;
 const v=airFleet.find(v=>v.rideId===ride.id);
 if(ride.phase==='waiting'&&v?.dock?.ready&&!airNpcTransfers.has(n.id)&&!airMobility.boardingFundsAvailable(n.id,ride.id)){
  if(airMobility.cancel(n.id,ride.id,'funds').ok)releaseNpcRide(n.id);
  return;
 }
 if(ride.phase==='waiting'&&v?.dock?.ready&&!v.dock.balcony&&v.id!=='cargo-1'){
  const transfer=airNpcTransfers.get(n.id);
  const side=transfer?.side??track?.side??(taxiApproachSide(n,v)==='right'?1:-1);
  const step=pearlEntryPose(v,side,0),other=pearlEntryPose(v,-side,0);
  const target=streetPositionSafe(step.x,step.z,.22)?step:!transfer&&streetPositionSafe(other.x,other.z,.22)?other:null;
  // The pickup pad is not an alternate door. Never skip the chosen
  // threshold during an obstruction, even when animations are reduced.
  if(!target){
   if(airMobility.cancel(n.id,ride.id,'blocked').ok){
    airMobility.markChoice(n.id,'walk','blocked',ride.planKey);releaseNpcRide(n.id);
   }
   return;
  }
  if(Math.hypot(n.x-target.x,n.z-target.z)>.32&&!transfer){
   n.held=false;delete n.heldInterior;
   if(!track?.approach||track.side!==target.side||!n.route?.length){
    n.route=makeRoute(n,target,n.profile?.index||0,true);n.walking=!!n.route.length;
   }
   airNpcFollow.set(n.id,{held:false,rideId:ride.id,side:target.side,approach:true});return;
  }
  n.held=true;n.walking=false;delete n.heldInterior;
  airNpcFollow.set(n.id,{held:true,rideId:ride.id,side:target.side,approach:true});
  if(reducedMotion){commitBoard({side:target.side});return;}
  if(!transfer){airNpcTransfers.set(n.id,{rideId:ride.id,time:0,side:target.side,exiting:false});return;}
  if(transfer.time<PEARL_ENTRY_SECONDS)return;
  commitBoard(transfer);
  return;
 }
 const gap=Math.hypot(n.x-pad.x,n.z-pad.z);
 if(gap<=1.5){
  n.held=true;n.walking=false;delete n.heldInterior;
  airNpcFollow.set(n.id,{held:true,rideId:ride.id});
  if(ride.phase==='waiting'&&v?.dock?.ready)commitBoard(null);
 }else if(!track||!n.route?.length){
  n.route=makeRoute(n,pad,n.profile?.index||0,true);n.walking=!!n.route.length;
  airNpcFollow.set(n.id,{held:false,rideId:ride.id});
 }
}
function workFlightEligible({owner,to,planKey,vehicleId}={}){
 const n=life.get(owner),plan=n?.plan;
 const dedicated=owner==='miko'&&to==='venue:cantine'&&vehicleId===CARGO_ID&&cargoPrototype.ready()&&!!supply.cantineCargo(owner);
 return !!(started&&worldSession.owned&&!life.paused&&!document.hidden&&plan?.key===planKey&&plan?.foodDuty==='deliver'&&
  cityVenueOpenAt(serviceCatalog,'cantine',life.minute)===true&&(dedicated||equipment.eligible({owner,minute:Math.floor(life.minute),
   cargo:supply.cantineCargo(owner),destination:to,work:plan.kind==='work'&&plan.place==='cantine'})));
}
function advanceCargoPrototype(live){
 const minute=Math.floor(life.minute),request=equipment.view();
 if(live&&request&&!cargoPrototype.view())cargoPrototype.propose({owner:request.owner,minute,
  scenarioOK:!!airVenue('fabrique')&&!!venueBudgets.get('fabrique')&&!!life.get('kian')});
 if(cargoPrototype.ready()){airMobility.registerCargo();return;}
 const open=cityVenueOpenAt(serviceCatalog,'fabrique',minute)===true;
 cargoPrototype.advance({minute,live:live&&open,at:(id,task)=>canEnterFoodStation(id,task),
  clearBay:()=>{const pad=airVenue('fabrique');return !!pad&&streetPositionSafe(pad.x,pad.z,.7);},
  commitParts:amount=>{
   const venue=venueBudgets.get('cantine'),maker=venueBudgets.get('fabrique');
   return !!venue&&!!maker&&venueBudgets.transfer({from:'cantine',to:'fabrique',manager:venue.manager,clerk:maker.manager,amount,minute,
    withdrawStock:()=>cityDirector.reserveCargoMaterials(life.get('kian'))});
  }});
}
function sampleEquipment(){
 const n=life.get('miko'),cargo=supply.cantineCargo('miko'),where=cargo&&n&&residentPresence(n);
 if(equipment.ingredientView()?.phase==='requested')equipment.reviewIngredient({minute:Math.floor(life.minute),
  scenarioOK:worldSession.owned&&!arrivalActive&&cityVenueOpenAt(serviceCatalog,'cantine',life.minute)===true,
  sourceOK:!!gardenRoof&&!!airBlock(gardenRoof.buildingId)});
 equipment.sample({minute:life.minute,cargo,live:worldSession.owned&&!arrivalActive,
  walking:!!(cargo&&n?.plan?.foodDuty==='deliver'&&where?.kind==='street'&&where.walking&&n.walking&&!n.held&&!airMobility.active('miko'))});
 if(!cargo||n?.plan?.foodDuty!=='deliver'||!n.walking||equipment.view()?.phase!=='requested')return;
 const from=airStandForNpc(n),to=airVenue('cantine');
 if(!from||!to||Math.hypot(n.x-to.x,n.z-to.z)<24||!airMobility.registerStop(from)||!airMobility.registerStop(to))return;
 const minute=Math.floor(life.minute),cantine=venueBudgets.get('cantine'),gare=venueBudgets.get('gare');
 const scenarioOK=worldSession.owned&&!arrivalActive&&cityVenueOpenAt(serviceCatalog,'cantine',minute)===true&&!!cantine&&!!gare;
 const q=airMobility.quote('miko',from.id,to.id);
 const faster=!!q?.available&&q.waitSeconds+q.flightSeconds+4<Math.hypot(n.x-to.x,n.z-to.z)/1.35;
 equipment.review({minute,routeOK:faster,scenarioOK,
  reserve:amount=>!!cantine&&!!gare&&venueBudgets.transfer({from:'cantine',to:'gare',manager:cantine.manager,clerk:gare.manager,amount,minute})});
}
function considerNpcAir(){
 if(airMobility.time<airNextNpc||!npcs.length)return;
 airNextNpc=airMobility.time+1.25;
 let dispatched=0;
 for(let i=0;i<Math.min(14,npcs.length);i++){
  const n=npcs[airNpcCursor++%npcs.length],plan=n.plan;
  if(n.held||!n.walking||!n.destination||!plan?.key||plan.requestedWalk||plan.foodDuty==='deposit'||airMobility.active(n.id)||gardenTrolley.owns(n.id))continue;
  const prior=airMobility.choice(n.id),commute=plan.kind==='work';
  if(prior?.key===plan.key&&['blocked','diverted_walk'].includes(prior.reason))continue;
  const cancelled=airMobility.cancelledAttempt(n.id,plan.key);
  if(cancelled){
   const reason=cancelled==='funds'?'save':cancelled==='blocked'?'blocked':'cancelled_walk';
   if(prior?.key!==plan.key||prior.mode!=='walk'||prior.reason!==reason)airMobility.markChoice(n.id,'walk',reason,plan.key);
   continue;
  }
  const grant=equipment.view()?.grant,loan=equipment.view()?.phase==='granted';
  const deliveryLoad=plan.foodDuty==='deliver'?cantineLoadOf(n.id):null;
  const workDelivery=!!deliveryLoad;
  const proposal=n.id==='miko'&&deliveryLoad?.kind==='staples'&&(loan||cargoPrototype.ready());
  if(prior?.key===plan.key&&!(proposal&&(prior.reason!=='unavailable'||airMobility.time-prior.time>=airNpcRetryDelay))&&
     !(commute&&prior.reason==='unavailable'&&airMobility.time-prior.time>=airNpcRetryDelay))continue;
  const from=airStandForNpc(n),ordinary=npcAirDestination(n);
  if(!from||!ordinary)continue;
  // A small optional outlook detour happens only on leisure time. A
  // resident can always descend through the public hall without paying again.
  const outlook=plan.kind==='leisure'&&!airRoofGuests.size&&['lyra','diego','sacha','selene','noor'].includes(n.id)&&
   (worldDay(life.minute)+n.profile.index)%3===0&&!airMobility.activeRides().some(r=>r.to.startsWith('roof:'));
  const view=outlook&&airTerraces.find(r=>Math.hypot(r.x-from.x,r.z-from.z)>22&&airBlock(r.buildingId));
  const to=view?stopOnRoof(view):ordinary;
  if(from.id===to.id||life.paused||commute&&!plan.outdoor&&cityVenueOpenAt(serviceCatalog,plan.place,life.minute)===false)continue;
  airMobility.registerStop(from);airMobility.registerStop(to);
  const q=airMobility.quote(n.id,from.id,to.id);
  const choice=chooseAirTravel({distance:Math.hypot(n.x-to.x,n.z-to.z),quote:q?.price,credits:n.credits,energy:n.energy,
   commute,workDelivery,appointment:!!plan.meetingId||!!view,cargo:(cityDirector.report(n.id)?.cargo?.objects?.length||0)>0,
   weather:['rain','clear','clear'][Math.floor(life.minute/120)%3],preference:((n.profile.index*17)%63)/62,pass:q?.included});
  const qWork=proposal&&airMobility.quote(n.id,from.id,to.id,{work:true});
  const work=proposal&&Math.hypot(n.x-to.x,n.z-to.z)>=24&&workFlightEligible({owner:n.id,to:to.id,planKey:plan.key,vehicleId:qWork?.vehicleId});
  // A finished or intercepted delivery flight leaves a ground leg. Do not
  // rebook the same delivery when a diversion leaves the original goal far.
  if(work&&airMobility.completedWorkAttempt(n.id,plan.key,to.id)){
   if(prior?.key!==plan.key||prior.reason!=='work_delivery')airMobility.markChoice(n.id,'walk','work_delivery',plan.key);
   continue;
  }
  if(work||choice.mode==='air'||plan.place==='home'&&ordinary.kind==='roof'&&q?.available&&n.credits>=q.price){
   const r=airMobility.reserve({owner:n.id,from:from.id,to:to.id,requestId:(work?'service:'+(qWork?.vehicleId===CARGO_ID?'cargo':grant?.at):'routine:'+n.id)+':'+Math.floor(airMobility.time*10),planKey:plan.key,work});
   airMobility.markChoice(n.id,r.ok?'air':'walk',r.ok?(work?'cargo':choice.reason):r.reason==='diverted'?'diverted_walk':'unavailable',plan.key);if(r.ok){holdOrGuideNpc(r.ride);if(++dispatched>=2)return;}
  }else airMobility.markChoice(n.id,'walk',choice.reason,plan.key);
 }
}
function completeStreetTaxiNpcDrop(ride,pad){
 const v=airFleet.find(v=>v.rideId===ride.id),npc=life.get(ride.owner);
 if(npc&&pad.kind==='street'&&v&&v.id!=='cargo-1'&&!reducedMotion){
  // Use the vehicle's landed heading, not the separate storefront/camera
  // heading on the stop. The rendered and released feet meet at one point.
  const side=airSeatSides.get(ride.owner)??-1;
  const off=pearlEntryPose({...v,x:pad.x,z:pad.z,y:(pad.height??0)+1.5},side,0);
  if(off&&streetPositionSafe(off.x,off.z,.22)){
   const transfer=airNpcTransfers.get(ride.owner);
   if(!transfer?.exiting){airNpcTransfers.set(ride.owner,{rideId:ride.id,time:0,side,exiting:true});return false;}
   if(transfer.time<PEARL_ENTRY_SECONDS)return false;
   releaseNpcRide(ride.owner,{...pad,x:off.x,z:off.z});return true;
  }
 }
 releaseNpcRide(ride.owner,pad);return true;
}
function streetTaxiPadClearOfResidents(pad,ride,streetPresence){
 return !npcs.some(n=>{
  if(n.id===ride.owner||airRiders.has(n.id))return false;
  if(!streetPresence.has(n.id))streetPresence.set(n.id,explore.residentLocator(n.id,{sync:false,access:false}));
  const actual=streetPresence.get(n.id);
  return actual.kind==='street'&&actual.position&&Math.hypot(actual.position.x-pad.x,actual.position.z-pad.z)<.95;
 });
}
function tickAirMobility(dt,raw){
 const enabled=dt>0&&raw<=1&&!life.paused&&!document.hidden;
 if(enabled){
  for(const transfer of airNpcTransfers.values())transfer.time=Math.min(PEARL_ENTRY_SECONDS,transfer.time+dt);
  for(const [id] of airNpcFollow)if(!airMobility.active(id))releaseNpcRide(id);
  for(const r of airMobility.activeRides())if(r.owner!=='player')holdOrGuideNpc(r);
  const retiredStop=pad=>pad&&explore.catalog.frontHousingBlock[pad.buildingId]&&
   (pad.id.startsWith('block:')||pad.id.startsWith('balcony:'));
  for(const ride of airMobility.activeRides())if(ride.payment!=='due'&&retiredStop(airMobility.stop(ride.drop,ride)))
   airMobility.fault(ride.id,{padClear:p=>p.kind==='street'&&!retiredStop(p)&&auroraPublicGround(p.x,p.z,.70)&&streetPositionSafe(p.x,p.z,.70)});
  const streetPresence=new Map();
  airMobility.advance({seconds:dt,minutes:dt*(fastClock?MINUTES_PER_SECOND*(life.speed===4?4:1):REAL_GAME_MINUTES_PER_SECOND),hooks:{
   validTrip:r=>{
    if(r.payment==='due'&&(retiredStop(airMobility.stop(r.from,r))||retiredStop(airMobility.stop(r.to,r))))return false;
    return r.owner==='player'||airResidentTripIssue(r)===null;
   },
   padClear:(pad,ride)=>pad.kind==='roof'?[...airTerraces,...homeBalconies].some(r=>r.id===pad.id&&r.x===pad.x&&r.z===pad.z&&r.height===pad.height):
    streetPositionSafe(pad.x,pad.z,.70)&&(ride.owner==='player'||airRoof||airPlayer||explore.indoors||Math.hypot(player.x-pad.x,player.z-pad.z)>.9)&&streetTaxiPadClearOfResidents(pad,ride,streetPresence),
   onDrop:(ride,pad)=>{
    if(ride.owner==='player'){
     if(explore.indoors)explore.exit();
     airGroundResidence=groundCourts.get(pad.buildingId)?.stop.id===pad.id?pad.buildingId:null;
     airRoof=pad.kind==='roof'?[...airTerraces,...homeBalconies].find(r=>r.id===pad.id)||null:null;
     Object.assign(player,{x:pad.x,z:pad.z,yaw:pad.yaw??player.yaw,pitch:.015});keys={};joy={x:0,y:0};explore.unloadLuggage?.(ride.id);
    }else if(pad.residentId===ride.owner&&homeAirStop(ride.owner)?.id===pad.id&&life.get(ride.owner)?.plan?.place==='home'){
     releaseNpcRide(ride.owner,pad);const resident=life.get(ride.owner);resident.route=[];resident.walking=false;
     const entry=airBuilding(pad.buildingId)?.door;
     if(entry){resident.x=entry.x;resident.z=entry.z;}
    }else if(pad.kind!=='roof'||!giveRoofGuestView(ride.owner,pad))return completeStreetTaxiNpcDrop(ride,pad);
    return true;
   }
  }});
  tickRoofGuests();sampleEquipment();advanceCargoPrototype(worldSession.owned&&!arrivalActive);considerNpcAir();
 }
 airPlayer=airMobility.riderVehicle();airFleet=airMobility.displayFleet();airRiders=new Set(airMobility.riders());
 if(airPlayer){
  player.x=airPlayer.x;player.z=airPlayer.z;
  const dock=airFleet.find(v=>v.rideId===airPlayer.rideId)?.dock,r=dock?.kind==='drop'&&dock.balcony&&homeBalconies.find(b=>b.id===dock.stopId);
  if(r&&dock.ready&&!reducedMotion){
   const blend=Math.min(1,Math.max(0,(dock.elapsed-.72)/1.58));
   player.x+=-r.door.nx*.34*Math.sin(Math.PI*blend);player.z+=-r.door.nz*.34*Math.sin(Math.PI*blend);
   airPlayer={...airPlayer,y:airPlayer.y-.97*blend};
  }
 }
 const ride=airMobility.active(),ready=canBoardHere(ride),pickup=ride&&airStop(ride.from,ride),gap=pickup&&Math.hypot(player.x-pickup.x,player.z-pickup.z);
 // The roof taxi panel must not cover soil, water, or planting actions.
 const gardening=!!airRoof&&!ride&&gardenMode()==='bed';
 const side=ready&&!pickup?.residentId?taxiApproachSide(player,airFleet.find(v=>v.rideId===ride?.id)):null;
 const key=gardening?'garden-controls':explore.indoors&&!ride?'':pickup?ride.id+':'+ride.phase+':'+(airPlayer?ride.drop+':'+ride.payment+':'+!!ride.emergency:ready+':'+Math.round(gap)+':'+(side??'')):airRoof?.id||airGroundResidence||'';
 if(key!==airUiKey){airUiKey=key;airHud.hidden=gardening||!ride&&!airRoof&&!airGroundResidence;if(gardening)return;if(ride){
  const onboard=echoTaxiBoard(ride,airPlayer,airStop,phase=>AIR_RIDE_STATUS[phase]);
  if(onboard){
   const frame=textEl('section','','echo-taxi-board'),mark=textEl('span','','echo-taxi-mark'),body=textEl('div','','echo-taxi-readout');
   const still=document.createElement('img');still.src='/echo-portrait.svg';still.alt='Merkaba d’Écho';mark.append(still);
   body.append(textEl('small','ÉCHO · ORDINATEUR DE BORD'),textEl('strong',onboard.destination),
     textEl('span',onboard.state+' · '+onboard.fare),textEl('span',onboard.help,'echo-taxi-help'));
   frame.append(mark,body);airHud.replaceChildren(frame);
   mountEchoMerkaba(mark,{enabled:()=>airMobility.active()?.id===ride.id,quiet:()=>reducedMotion||life.paused||document.hidden});
   return;
  }
  const from=pickup,status=ride.phase==='landed'&&airStop(ride.drop,ride)?.residentId?'Taxi à l’arrêt · Ouverture des deux portes':AIR_RIDE_STATUS[ride.phase];
  airHud.replaceChildren(textEl('strong',status+(airPlayer?' · '+airStop(ride.drop,ride).label:' · '+from.label+' · '+Math.round(gap)+' m')));
  if(ready)airHud.append(actionButton(side==='left'?'Monter à gauche · F':side==='right'?'Monter à droite · F':'Monter · F',boardAirPlayer,'primary'));
  if(!airPlayer)airHud.append(actionButton('Suivi',()=>openCityPhone('air')));
 }else if(airRoof){
  airHud.replaceChildren(textEl('strong',airRoof.label),actionButton('Appeler une voiture',()=>openCityPhone('air')));
  if(airRoof.residentId)airHud.append(actionButton('Porte du balcon · F',useHomeBalconyDoor,'primary'));
  else airHud.append(actionButton('Descendre au hall',()=>{if(airRoof&&!airPlayer)explore.enter(airRoof.buildingId,{type:'lobby'});}));
 }else if(airGroundResidence&&!explore.indoors){
  const b=airBuilding(airGroundResidence);
  airHud.replaceChildren(textEl('strong',b?.address?.label||'Entrée de résidence'),textEl('span','Porte du hall · F, puis ascenseur'),actionButton('Appeler une voiture',()=>openCityPhone('air')));
 }else airHud.hidden=true;
 }
}
function renderAirPhone(){
 phoneContent.append(textEl('h3',AIR_TERMINUS.label),textEl('p',AIR_TERMINUS.operator+' · '+AIR_TERMINUS.crew),
  textEl('p','Appelle une voiture près de toi. Elle te dépose devant l’entrée du lieu choisi ou sur un toit-terrasse ouvert ou au balcon de l’adresse connue. Paiement en crédits du jeu seulement.'),
  actionButton('Ouvrir le plan',()=>{phoneDialog.close();openMap();}));
 const active=airMobility.active(),available=airMobility.displayFleet().filter(v=>v.phase==='idle').length,sub=airMobility.pass();
 phoneContent.append(textEl('p',available+' voiture(s) disponible(s) sur 3. Les autres reviennent, se rechargent ou font une course.'));
 if(active){
  const card=textEl('article','','phone-order'),from=airStop(active.from,active),to=airStop(active.drop,active);
  card.append(textEl('h4',active.id+' · '+AIR_RIDE_STATUS[active.phase]),textEl('p',from.label+' → '+to.label),textEl('p',active.passPeriod?'Trajet compris dans le pass.':active.price+' crédits fictifs · '+(active.payment==='due'?'pas encore débités':active.payment==='refunded'?'remboursés':'débités une seule fois')));
  if(canBoardHere(active))card.append(actionButton('Monter dans la voiture',boardAirPlayer,'primary'));
  if(active.payment==='due')card.append(actionButton('Annuler sans frais',()=>{const r=airMobility.cancel('player',active.id);airStatus=r.ok?'Annulé sans débit.':'L’embarquement est déjà engagé.';renderPhone();}));
  card.append(actionButton('Actualiser la réservation',renderPhone));phoneContent.append(card);
 }else{
  const from=currentAirOrigin();
  if(from){const select=textEl('select'),search=textEl('input'),key='reservation:'+screenMinute()+':'+(++airNonce);
   select.setAttribute('aria-label','Destination de la voiture');
   search.type='search';search.setAttribute('aria-label','Chercher une destination');search.placeholder='Lieu, toit, balcon ou adresse';
   airMobility.registerStop(from);
   const detail=textEl('p','','survival-note'),buy=actionButton('Réserver',()=>{
    if(life.paused){toast('Reprends la ville avant de réserver.');return;}
    const origin=currentAirOrigin();
    if(!origin||origin.id!==from.id){airStatus='Le point de départ a changé ou n’est plus dégagé. Aucun débit.';renderPhone();return;}
    const destination=listAirDestinations().find(({stop})=>stop.id===select.value)?.stop;
    if(!destination){airStatus='Cette destination n’est plus disponible. Aucun débit.';renderPhone();return;}
    airMobility.registerStop(origin);airMobility.registerStop(destination);
    const r=airMobility.reserve({from:origin.id,to:destination.id,requestId:key});
    airStatus=r.ok?'Réservée. Suis la voiture ou l’indication de distance pour monter.':airLabels[r.reason]||'Réservation indisponible.';renderPhone();
   },'primary');
   const change=()=>{const q=airMobility.quote('player',from.id,select.value);buy.disabled=!q?.available;
    detail.textContent=q?(q.included?'Inclus dans ton pass':q.price+' crédits fictifs')+' · Attente '+(q.waitSeconds===null?'indéterminée':q.waitSeconds+' s')+' · Vol et dépose ≈ '+q.flightSeconds+' s · 1 personne · bagages 18 poids / 3 places / 20 volume.':'Aucun trajet.';
   };
   const normal=v=>v.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
   function refreshStops(){
    const q=normal(search.value),previous=select.value,groups=new Map();
    select.replaceChildren();
    for(const {group,stop,label} of listAirDestinations()){
     if(q&&!q.split(' ').every(w=>normal(label).includes(w)))continue;
     airMobility.registerStop(stop);
     if(!airMobility.quote('player',from.id,stop.id))continue;
     if(!groups.has(group)){const optgroup=textEl('optgroup');optgroup.label=group;groups.set(group,optgroup);select.append(optgroup);}
     const opt=textEl('option',label);opt.value=stop.id;groups.get(group).append(opt);
    }
    if([...select.options].some(o=>o.value===previous))select.value=previous;
    change();
   }
   select.onchange=change;search.oninput=refreshStops;refreshStops();if([...select.options].some(o=>o.value===phoneFocus)){select.value=phoneFocus;change();}
   phoneContent.append(textEl('h4','Départ : '+from.label),textEl('p',explore.indoors?(from.residentId?'Sors sur le balcon : la voiture y attendra.':from.kind==='roof'?'Remonte à la terrasse : la voiture y attendra.':'Sors par l’entrée : la voiture attendra dehors.'):'La voiture vient à un endroit dégagé près de toi.', 'muted'),search,select,detail,textEl('p',AIR_TERMS,'muted'),buy,actionButton('Actualiser la disponibilité',()=>{const origin=currentAirOrigin();if(!origin||origin.id!==from.id){renderPhone();return;}airMobility.registerStop(origin);refreshStops();}));
  }else phoneContent.append(textEl('p','Pas d’espace dégagé pour une voiture ici. Avance de quelques pas vers un espace ouvert.','survival-note'));
 }
 if(airStatus)phoneContent.append(textEl('p',airStatus,'survival-note'));
 phoneContent.append(textEl('h4','Pass de 30 jours simulés'),textEl('p',AIR_PASS.price+' crédits fictifs · 10 trajets par période · même réseau · pas de recharge hors jeu.'));
 if(sub&&sub.minutesLeft>0){
  phoneContent.append(textEl('p',sub.remaining+' trajet(s) restant(s) · '+Math.ceil(sub.minutesLeft/1440)+' jour(s) simulé(s) · '+(sub.auto?'renouvellement automatique autorisé':'aucun renouvellement automatique')));
  if(sub.auto)phoneContent.append(actionButton('Arrêter le renouvellement',()=>{airMobility.cancelRenewal();renderPhone();}));
 }else{
  if(sub?.status==='suspended')phoneContent.append(textEl('p','Fonds insuffisants au renouvellement. Tu peux encore acheter un trajet ponctuel.','survival-note'));
  const box=textEl('input');box.type='checkbox';const label=textEl('label');label.append(box,document.createTextNode(' Renouveler automatiquement, si les crédits suffisent.'));
  const key='pass:'+screenMinute()+':'+(++airNonce);
  phoneContent.append(label,actionButton('Souscrire · 32 cr.',()=>{if(life.paused)return toast('Reprends la ville avant de souscrire.');const r=airMobility.subscribe('player',{auto:box.checked,key});airStatus=r.ok?'Pass actif pour 30 jours simulés.':airLabels[r.reason]||'Abonnement indisponible.';renderPhone();}));
 }
 const past=airMobility.list('player').filter(r=>['completed','cancelled'].includes(r.phase)).slice(-4).reverse();
 for(const r of past)phoneContent.append(textEl('p',r.id+' · '+AIR_RIDE_STATUS[r.phase]+' · '+airStop(r.drop,r).label+(r.payment==='refunded'?' · remboursé':r.reason?' · '+(airLabels[r.reason]||''):'') ,'director-event'));
}
function screenMinute(){return Math.floor(airMobility.time*100)+'-'+Math.floor(Math.max(0,life.minute));}
function phoneNow(){return {open:started&&!document.hidden,paused:life.paused,minute:wardrobeClock(),availability:phoneAvailability};}
function actionButton(label,fn,kind='hint-button'){const b=textEl('button',label,kind);b.type='button';b.onclick=fn;return b;}
function artworkFigure(image,title,by){
 const figure=textEl('figure','','phone-art'),art=textEl('img','');
 art.src=image;art.alt=title+' · croquis de '+by;art.loading='lazy';
 figure.append(art,textEl('figcaption',title+' · '+by));return figure;
}
function showPhoneRing(ring){
 const box=$('#phoneRing'),label=$('#phoneRingLabel');
 if(phoneDialog.open)refreshPhoneIncoming(ring);
 if(!ring){
  box.hidden=true;
  if(phoneDialog.open&&phoneTab==='incoming'&&phoneContent.querySelector('.phone-call-stage'))renderPhone();
  return;
 }
 label.textContent='Appel de '+npcName(ring.from);
 box.hidden=!started;
}
function answerPhone(){
 const r=cityPhone.answer(phoneNow());if(!r.ok){phoneStatus='Cet appel n’est plus disponible.';showPhoneRing(cityPhone.incoming());openCityPhone('history');return;}
 soundscape.cue('phone-connect');activePhoneCall=r.call;phoneStatus='';saveLife();showPhoneRing(null);openCityPhone('call');
}
function ignorePhone(){
 if(cityPhone.decline(phoneNow())){phoneStatus='Appel refusé. Le suivi est toujours disponible dans Commandes.';saveLife();}
 showPhoneRing(cityPhone.incoming());if(phoneTab==='incoming')openCityPhone('history');else renderPhone();
}
function openCityPhone(tab='home',focus=null,mediaFormat=null){
 const enteringEcho=tab==='echo'&&(!phoneDialog.open||phoneTab!=='echo');
 if(tab!=='call')activePhoneCall=null;
 requestMediaFocus=mediaFormat?{npc:focus,format:mediaFormat}:null;
 if(chatNpc)document.dispatchEvent(new Event('neon-compose-covered'));
 keys={};joy={x:0,y:0};phoneTab=tab;phoneFocus=focus;
 for(const d of document.querySelectorAll('dialog[open]'))if(d!==phoneDialog)d.close();
 if(!phoneDialog.open)phoneDialog.showModal();
 renderPhone();
 if(enteringEcho&&graphics.sound&&!life.paused&&!document.hidden)soundscape.cue('echo-signature');
 $('#phoneContent').parentElement.scrollTop=0;
 const first=tab==='home'?phoneDialog.querySelector('[data-phone-tab]'):tab==='incoming'?phoneContent.querySelector('.phone-call-answer'):null;
 first?.focus({preventScroll:true});
}
function observePrivateVisitDecision(n,decision){
 if(decision?.status!=='declined'||!worldSession.owned||life.paused)return false;
 const relation=getRelationship(relationships,n.id);
 if(!relation)return false;
 const isHost=decision.kind==='venue'&&RELATIONSHIP_VENUES.some(v=>v.id===decision.venueId&&v.hostIds.includes(n.id));
 const denied=decision.kind==='apartment'?relation.apartmentInvited===false:isHost&&!relation.invitedVenueIds.includes(decision.venueId);
 if(!denied)return false;
 return residentBeliefs.observeVisitRefusal({residentId:n.id,minute:Math.floor(life.minute),decision,access:'resident-refused'});
}
function offerPublicVisitAlternative(n,decision){
 if(decision?.status!=='declined'||!['apartment','venue'].includes(decision.kind)||chatNpc?.id!==n.id)return false;
 $('#messages').append(actionButton('Proposer un rendez-vous dans un lieu public',()=>{
  if(chatNpc?.id!==n.id||!residentWithinReach(n.id))return;
  requestPrompt='Rendez-vous dans un lieu public';openCityPhone('meeting',n.id);
 }));
 return true;
}
function recordResidentLine(n,txt,line){
 updateMode('game');
 cityRequests.witness(n.id,explore.current?.venueId,life.minute);
 bubble('user',txt);bubble('assistant',line);
 const h=histories[n.id]||(histories[n.id]=[]);h.push({role:'user',content:txt},{role:'assistant',content:line});
 h.splice(0,h.length,...sanitizeConversationMessages(h));saveLife();
}
function phoneTemperament(n){
 const live=life.get(n.id)||n;
 return residentPhoneTemperament(live,{emotion:personalInitiatives?.emotionFor(n.id,life.minute)?.dominant});
}
function exchangePhone(n,txt='On échange nos numéros ?'){
 const already=cityPhone.contacts().some(x=>x.npcId===n.id),tie=getRelationship(relationships,n.id),profile=phoneTemperament(n);
 const r=cityPhone.exchange({npcId:n.id,trust:tie.trust,met:already||seen.has(n.id)&&tie.interactionCount>=profile.minEncounters,
  minimumTrust:profile.minTrust,present:residentWithinReach(n.id),minute:wardrobeClock()});
 const consent={warm:'Oui, bien sûr ! Note mon numéro : ',hurried:'Vite, je te le donne avant de repartir : ',low:'Oui. Si tu veux me joindre, c’est le ',reserved:'D’accord. Garde ce numéro pour toi : ',tense:'Oui, mais je ne répondrai pas tout de suite : ',plain:'Oui, c’est le '};
 const decline={warm:'J’aime bien te parler. Pour mon numéro, j’attendrais encore un peu.',hurried:'Pas maintenant. On verra quand j’aurai plus de temps.',low:'Je préfère garder mon numéro pour moi, pour le moment.',reserved:'J’attends de connaître quelqu’un avant de lui donner mon numéro.',tense:'Non, pas aujourd’hui.',plain:'Pas tout de suite. On peut se reparler ici.'};
 const line=r.ok?consent[profile.tone]+r.contact.number+'.':r.reason==='trust'?decline[profile.tone]:'Rejoins-moi en personne pour qu’on échange nos numéros.';
 if(chatNpc?.id===n.id)recordResidentLine(n,txt,line);else toast(line);
 if(r.ok){for(const o of tailorOrders.list())if(o.npcId===n.id&&o.status==='ready')queueTailorContact(o,'ready');saveLife();}
}
function receiveSketch(n,txt='Tu peux me montrer un croquis ?'){
 if(!residentWithinReach(n.id))return;
 const art=residentArt.receive(n.id);if(!art)return;
 if(chatNpc?.id===n.id){
  recordResidentLine(n,txt,'Oui. Voici « '+art.title+' ». Tu peux le retrouver dans ton téléphone.');
  $('#messages').append(artworkFigure(art.image,art.title,n.name));$('#messages').scrollTop=$('#messages').scrollHeight;
 }
 saveLife();
}
function localDirection(n,input){
 const speaker=life.get(n.id);if(!speaker)return null;
 const currentPlace=explore.residentLocations()[n.id]?.venueId;
 const reported=()=>daybook.report(n.id,{minute:life.minute})?.events||[];
 const known=(_,id,row)=>(row?.kind==='outdoor'&&!explore.indoors&&Math.hypot(speaker.x-row.x,speaker.z-row.z)<=14)||[speaker.profile?.work,speaker.plan?.place,speaker.profile?.leisure,speaker.profile?.meal,
  ...(speaker.profile?.errands||[]).map(x=>x.place),...(speaker.profile?.leisureActivities||[]).map(x=>x.place)].includes(id)||
  reported().some(e=>(e.venueId||e.place)===id&&!['depart','travel'].includes(e.kind));
 return actualPublicDirection({speaker,input,lookup:explore.mapPlaces,currentPlace,known,
  canShare:(id,row)=>id!=='seuil'&&!RELATIONSHIP_VENUES.some(v=>v.id===id)&&(Object.hasOwn(PLACES,id)||row?.kind==='outdoor'&&streetSpaces.spaces.some(s=>s.id===id))});
}
const shareableResidentVenue=id=>Object.hasOwn(PLACES,id)&&id!=='seuil'&&!RELATIONSHIP_VENUES.some(v=>v.id===id);
function observedResidentHere(speakerId,targetId){
 if(airRiders.has(speakerId)||airRiders.has(targetId))return null;
 const scene=explore.current;
 if(scene&&(scene.type!=='venue'||!shareableResidentVenue(scene.venueId)))return null;
 const a=renderNpcs.find(row=>row.id===speakerId),b=renderNpcs.find(row=>row.id===targetId);
 if(!a||!b||Math.hypot(a.x-b.x,a.z-b.z)>7.5)return null;
 const blocked=new Set(['arriving','leaving','entering','queued-entry','queued-exit','deferred']);
 if([a,b].some(n=>blocked.has(n.motionPhase)||blocked.has(n.streetTransitionPhase)))return null;
 if(scene){
  const locations=explore.residentLocations();
  if([speakerId,targetId].some(id=>locations[id]?.venueId!==scene.venueId||locations[id]?.buildingId!==scene.buildingId))return null;
 }
 const walls=scene?[...(explore.room?.colliders||[]),...cityProps.colliders(scene,life.minute,performance.now()/1000)]:allStreetColliders.filter(colliderLive);
 return isPlayerGreetingSightClear([a.x,1.5,a.z],b,walls,1.5)?{here:true,place:scene?.venueId}:null;
}
function publicResidentRoutines(id){
 const p=LIFE_PROFILES[id];return p?[p.work,p.leisure,...p.leisureActivities.map(x=>x?.place)].filter(v=>v&&v!=='home'):[];
}
function reputationKnownBy(speaker,id){
 const actor=life.get(id),site=knownWorkplace(id);
 if(!actor||!shareableResidentVenue(site)||typeof actor.role!=='string')return null;
 const level=residentReputation({...actor,publicRole:true,dining:cityDirector.diningStaff(id)});
 const overlap=publicResidentRoutines(speaker).includes(site);
 if(level==='discrete'||level==='public'&&!overlap||level==='milieu'&&!overlap&&actor.plan?.place!==site)return null;
 return {level,role:actor.role};
}
function localWhereabouts(n,input){
 const context={speaker:life.get(n.id),input,history:histories[n.id],roster:npcs,minute:life.minute,
  seenNow:observedResidentHere,witness:daybook.witnessedOther,canShare:shareableResidentVenue,placeName:placeNameLife,
  relation:citySocial.relation,workplace:knownWorkplace,spokenWith:daybook.hasSpokenWith,
  reputation:id=>reputationKnownBy(n.id,id)};
 return actualResidentWhereabouts(context)||actualResidentRecognition(context);
}
function knownWorkplace(id){
 const career=careers?.report(id,life.minute);
 return career?.phase==='active'?career.venue:LIFE_PROFILES[id]?.work;
}
function localReferral(n,txt){
 const follow=referralFollowUp({speaker:life.get(n.id),input:txt,history:histories[n.id],roster:npcs,
  relation:citySocial.relation,workplace:knownWorkplace,describe:visiblePortraitDescription,placeName:placeNameLife,canShare:shareableResidentVenue});
 if(follow)return follow;
 return actualPublicReferral({speaker:life.get(n.id),input:txt,resident:life.get,minute:life.minute,
  relation:citySocial.relation,witness:daybook.witnessedOther,placeName:placeNameLife,
  workplace:knownWorkplace,canShare:shareableResidentVenue});
}
function handleContactHelp(n,txt,replyHost=null){
 const req=contactHelpIntent(txt,npcs,typeof histories==='undefined'?[]:histories[n.id]);
 if(!req)return false;
 function reply(line){if(replyHost)replyHost.textContent=line;else recordResidentLine(n,txt,line);}
 if(req.kind==='ambiguous'||req.kind==='unknown'){reply('Qui veux-tu que j’essaie de joindre ? Donne-moi son prénom.');return true;}
 const name=npcName(req.target);
 if(req.target===n.id){reply('Je suis juste ici. Tu peux m’en parler directement.');return true;}
 const tie=citySocial.relation(n.id,req.target)||{},trust=getRelationship(relationships,n.id).trust;
 if(Math.max(tie.friendship||0,tie.professional||0,tie.colleague||0,tie.love||0)<25){reply('Je n’ai pas les coordonnées de '+name+'. Tu peux essayer de lui parler en personne.');return true;}
 const habit=phoneTemperament(n);
 const willing=willingToRelay({...tie,professional:tie.professional||tie.colleague||0,trust,sociability:habit.sociability,necessary:req.necessary,initiative:req.initiative});
 const invite=req.channel==='invite',texting=req.channel==='text'||invite;
 const args={via:n.id,npcId:req.target,...phoneNow(),present:residentWithinReach(n.id),willing};
 if(invite&&args.open===true&&args.paused!==true&&args.present===true&&willing&&observedResidentHere(n.id,req.target)?.here){
  reply(name+' est déjà ici, je viens de voir cette personne. Tu peux lui parler directement.');return true;
 }
 const result=texting?cityPhone.relayText({...args,invite}):cityPhone.callForPlayer(args);
 if((result.call||result.message)&&!result.reused){shopPhoneGesture.set(n.id,performance.now()+4200);saveLife();}
 const prefix=habit.tone==='warm'?'Oui, je te donne un coup de main. ':habit.tone==='hurried'?'Je fais ça vite. ':habit.tone==='low'?'Je peux au moins faire ça. ':'';
 if(result.ok){
  let appointment=null;
  const guest=invite?life.get(req.target):null,venue=invite?explore.current?.venueId:null,guestHabit=guest&&phoneTemperament(guest);
  if(invite&&!result.reused&&guestHabit&&PUBLIC_MEETING_VENUES.includes(venue)&&phoneAvailability(req.target)==='available'&&
     ['warm','plain','reserved','low'].includes(guestHabit.tone)&&Math.max(tie.friendship||0,tie.love||0)>=34&&
     (guestHabit.sociability>=40||Math.max(tie.friendship||0,tie.love||0)>=64)){
   const earliest=Math.ceil((life.minute+18)/5)*5;
   for(let at=earliest;at<=earliest+35;at+=5){
    const trial=cityRequests.appointment(req.target,venue,at,life.minute);
    if(trial.ok){appointment=trial.row;saveLife();break;}
   }
  }
  if(appointment)reply(prefix+name+' a accepté l’invitation. Rendez-vous ici à '+formatWorldTime(appointment.at)+'. Il est dans ton agenda; '+name+' n’est pas encore sur place.');
  else if(texting)reply(prefix+(result.reused?'J’ai déjà envoyé ':'J’ai envoyé ')+(invite?'l’invitation à ':'le message à ')+name+'. Je ne sais pas si la personne l’a lu.');
  else reply(prefix+'J’ai joint '+name+' et transmis que tu aimerais parler. Rien n’est encore prévu.');
 }else reply(result.reason==='busy'?name+' est occupé. L’appel n’a pas abouti. Tu peux me demander de lui écrire.':
  result.reason==='asleep'?name+' n’a pas répondu. Tu peux me demander de lui laisser un message.':
  result.reason==='closed'?'Je ne peux rien envoyer pendant la pause.':
  result.reason==='absent'?'Rapproche-toi, je ne t’entends pas bien.':
  habit.tone==='tense'?'Non. Je ne veux pas m’en mêler.':habit.tone==='reserved'?'Je préfère te laisser prendre contact.':'Je te laisserais lui parler en personne, cette fois.');
 return true;
}
function appendCreativeOffer(n,format,question=''){
 if(!genresFor(n.id).includes(format)||chatNpc?.id!==n.id)return;
 const label={image:'Préparer la commande d’image',voice:'Préparer la commande de voix',sound:'Préparer la commande sonore',film:'Préparer la commande vidéo'}[format];
 $('#messages').append(actionButton(label,()=>{
  if(chatNpc?.id!==n.id||!worldSession.owned||life.paused||!residentWithinReach(n.id)){
   toast('Reprends la partie et parle à '+n.name+' pour préparer cette commande.');return;
  }
  requestPrompt=question;openCityPhone('media-request',n.id,format);
 }));
}
function localCreativeOffer(n,txt){
 const ask=creativeQuestion(txt);
 if(!ask)return false;
 const formats=creativePortfolio(n.id),matches=ask.format?formats.filter(m=>m.format===ask.format):formats;
 if(!matches.length){
  const studio=ask.format&&npcs.find(p=>genresFor(p.id).includes(ask.format));
  recordResidentLine(n,txt,studio?'Je ne crée pas ce format. Demande à '+studio.name+'. Rien n’est encore commandé.':'Je ne prends pas ce genre de commandes ici.');
  return true;
 }
 const labels={image:'une illustration',voice:'une voix',sound:'une création sonore',film:'une vidéo'};
 recordResidentLine(n,txt,'Je peux préparer '+matches.map(m=>labels[m.format]).join(' ou ')+'. Choisis le style, puis tu pourras décider si tu veux passer commande.');
 for(const {format} of matches)appendCreativeOffer(n,format,txt);
 return true;
}
function phoneIntent(n,txt){
 const q=txt.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{Diacritic}/gu,'');
 if(!/\b(?:son|leur|ses|leurs) (?:numero|telephone|coordonnees)\b/.test(q)&&/(?:numero|telephone).{0,48}(?:donner|echanger|appeler)|(?:donner|echanger|partager).{0,48}(?:numero|telephone)/.test(q)){exchangePhone(n,txt);return true;}
 if(/(?:montr|envo|donn|veux|peux).{0,70}(?:croquis|image|dessin|illustration|planche)/.test(q)){receiveSketch(n,txt);return true;}
 if(TAILOR_MAKERS.includes(n.id)&&/(?:faire|commander|fabriqu|coud|coudre).{0,55}(?:vetement|veste|robe|manteau|pantalon|foulard|haut)/.test(q)){showOrderQuote(n,txt);return true;}
 return false;
}
function showOrderQuote(n,request=''){
 if(!TAILOR_MAKERS.includes(n.id)||!residentWithinReach(n.id))return;
 openCityPhone('quote',n.id);
 if(request&&$('#tailorRequest'))$('#tailorRequest').value=request.slice(0,230);
}
function changeTailorDate(o){
 const now=orderTime(),next=Math.max(o.dueAt+60*60000,Math.round((Math.floor(life.minute/1440)+1)*1440*60000+16*3600000));
 const r=tailorOrders.reschedule(o.id,next,now);
 phoneStatus=r.ok?'Nouvelle cible acceptée : '+orderStamp(r.order.dueAt)+'. Le prix est inchangé.':'Il n’est plus possible de déplacer ce devis dans la semaine prévue. Vois le suivi dans Commandes.';
 if(r.ok)saveLife();renderPhone();
}
function renderQuoteForm(n,online=false){
 phoneContent.append(textEl('h3','Demander un devis à '+n.name),textEl('p','Décris la coupe, les couleurs ou le fini. Le croquis est une illustration locale du jeu. Aucun paiement avant la remise.'));
 if(!online&&!residentWithinReach(n.id)){phoneContent.append(textEl('p','Rejoins '+n.name+' pour définir la commande.'));return;}
 if(online)phoneContent.append(textEl('p','Vestiaire en ligne : commande à distance, retrait et paiement en personne. Zara rapporte le lot de fournitures à l’atelier.'));
 const form=textEl('form','','phone-quote'),desc=textEl('textarea',''),label=textEl('label','Vêtement et style '),day=textEl('input',''),time=textEl('input','');
 desc.id='tailorRequest';desc.maxLength=230;desc.required=true;desc.placeholder='Ex. une veste mauve avec un liseré lumineux pour la scène';label.append(desc);
 day.type='number';day.min=0;day.max=7;day.value=1;day.required=true;
 time.type='time';time.required=true;time.value='16:00';
 const lday=textEl('label','Dans combien de jours du jeu ? '),ltime=textEl('label','Heure souhaitée ');lday.append(day);ltime.append(time);
 const submit=textEl('button','Voir le croquis et le devis','primary');submit.type='submit';
 form.append(label,lday,ltime,submit);phoneContent.append(form);
 form.onsubmit=e=>{
  e.preventDefault();
  if((!online&&!residentWithinReach(n.id))||containsObviousSecret(desc.value))return;
  const parts=time.value.split(':').map(Number),d=Number(day.value);
  if(parts.length!==2||!Number.isInteger(d)||d<0||d>7||parts.some(p=>!Number.isFinite(p)))return;
  const due=((Math.floor(life.minute/1440)+d)*1440+parts[0]*60+parts[1])*60000;
  const r=tailorOrders.quote({npcId:n.id,request:desc.value,now:orderTime(),requestedDueAt:due,channel:online?'vestiaire':undefined});
  if(!r.ok){
   phoneStatus=r.reason==='deadline'?'Cette date ne laisse pas assez de temps ou est à plus de sept jours. '+(r.earliest?'Première cible : '+orderStamp(r.earliest)+'.':''):
    r.reason==='busy'?n.name+' a déjà une commande en cours.':'Cette demande ne peut pas être chiffrée maintenant.';
   if(r.reason==='busy')openCityPhone('orders',r.order?.id||null);else {$('#phoneStatus').textContent=phoneStatus;}
   return;
  }
  phoneStatus='Voici le devis et le croquis. Tu peux l’accepter sans payer tout de suite.';
  saveLife();openCityPhone('orders',r.order.id);
 };
}
function renderTailorOrder(o){
 const section=textEl('article','','phone-order'),maker=npcName(o.npcId),late=['supplies','transport','sewing'].includes(o.status)&&orderTime()>=o.dueAt;
 section.append(textEl('h3',o.label+' · '+maker),textEl('p',tailorStatuses[o.status]+(late?' · en retard':'')),
  textEl('p','Cible : '+orderStamp(o.dueAt)+' · '+o.price+' cr. fictifs'),
  artworkFigure(o.image,o.label,maker));
 if(o.status==='quote')section.append(actionButton('Accepter le devis · paiement à la remise',()=>{
  if(o.channel!=='vestiaire'&&!residentWithinReach(o.npcId)){phoneStatus='Rejoins '+maker+' avant d’accepter le devis.';return renderPhone();}
  const r=tailorOrders.accept(o.id,orderTime());phoneStatus=r.ok?maker+' a noté ta commande. Rien n’a été débité. Si vous échangez vos numéros, le téléphone peut te prévenir.':'Ce devis n’est plus disponible.';
  if(r.ok)saveLife();renderPhone();
 },'primary'),actionButton('Modifier la coupe ou la date',()=>{if(o.channel==='vestiaire'){openCityPhone('vestiaire-web');const desc=$('#tailorRequest');if(desc)desc.value=o.request;}else showOrderQuote(life.get(o.npcId),o.request);}));
 if(o.status==='completed'&&tailorOrders.wearable(o.id)){
  if(wornTailorOrder===o.id)section.append(textEl('strong','Porté en ce moment'));
  else section.append(actionButton('Porter ce vêtement',()=>{
   if(!worldSession.owned||!tailorOrders.wearable(o.id))return;
   wornTailorOrder=o.id;saveLife();phoneStatus='Vêtement porté. Ta tenue de départ reste disponible.';renderPhone();
  },'primary'));
 }
 if(o.status==='sewing')section.append(textEl('p','Temps réellement passé à l’atelier : '+Math.floor(o.workMs/60000)+' min sur '+o.effort+' min.','muted'));
 if(late)section.append(textEl('p',maker+' n’a pas encore terminé. La date était une cible, pas un résultat garanti.'),actionButton('Accepter une nouvelle date',()=>changeTailorDate(o)));
 if(o.status==='ready'){
  section.append(actionButton('Rejoindre '+maker,()=>{phoneDialog.close();closeChat();teleportToResident(o.npcId);}));
  const pay=actionButton('Payer '+o.price+' cr. et recevoir le vêtement',()=>{
   if(!residentWithinReach(o.npcId)){phoneStatus='Il faut être près de '+maker+' pour la remise.';return renderPhone();}
   const r=tailorOrders.pickup(o.id,orderTime());
   if(r.ok&&!r.duplicate){cityPhone.cancelOrder(o.id);saveLife();showPhoneRing(cityPhone.incoming());}
   phoneStatus=r.duplicate?'Cette remise a déjà été enregistrée. Aucun nouveau débit.':r.ok?'Le vêtement est maintenant dans ton sac. Le croquis reste dans Commandes.':'La remise ne s’est pas faite. Vérifie ton solde et que '+maker+' est toujours près de toi.';
   renderPhone();
  },'primary');pay.disabled=!residentWithinReach(o.npcId);section.append(pay);
 }
 return section;
}
const normalizePlayerRequest=txt=>txt.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{Diacritic}/gu,'');
let requestPrompt='',requestMediaFocus=null;
function movePointNearResident(state,view){
 const at=view.position;if(!at)return null;
 const dirs=[0,1,-1,2,-2,3,-3,4];
 const yaw=Math.atan2(at.x-player.x,at.z-player.z);
 for(const r of [3.2,4.55,5.8])for(const k of dirs){
  const a=yaw+k*Math.PI/4,x=+(at.x+Math.sin(a)*r).toFixed(2),z=+(at.z+Math.cos(a)*r).toFixed(2);
  if(Math.abs(x)>62||z<-103||z>30||
     Math.hypot(x-player.x,z-player.z)<2.1||renderNpcs.some(n=>n.id!==state.id&&Math.hypot(n.x-x,n.z-z)<1.05))continue;
  if([.3,.55,.78,1].every(f=>streetPositionSafe(at.x+(x-at.x)*f,at.z+(z-at.z)*f,.35)))return {x,z};
 }
 return null;
}
function recordDirectionArrival(row){
 daybook.record({npcId:row.id,minute:row.arrived,kind:'action',place:row.venue,
  detail:row.kind==='home'?'Arrive réellement à son logement.':'Arrive au nouvel endroit.',eventId:residentDirections.key(row)+':arrive'});
 saveLife();
}
function concreteMoveRequest(n,txt,replyHost=null){
 const state=life.get(n.id),last=residentDirections.get(n.id);
 const age=Math.floor(life.minute)-(last?.created??-Infinity);
 const kind=readResidentMoveRequest(txt,{recent:age>=0&&age<=20});
 if(!kind)return false;
 const line=text=>{if(replyHost){replyHost.textContent=text;saveLife();}else recordResidentLine(n,txt,text);return true;};
 if(life.paused||document.hidden)return line('Reprends la partie pour qu’on puisse bouger.');
 if(!state||airRoofGuests.has(n.id)||airRiders.has(n.id)||escort.active?.id===n.id)
  return line('Je ne peux pas changer de trajet dans cette situation.');
 const view=explore.residentLocator(n.id,{access:false}),places=['place','galerie','atelier','bibliotheque','cafe'];
 const from=explore.current?.venueId;
 const target=residentDirections.ask(state,kind,{minute:life.minute,view,near:residentWithinReach(n.id),
  safePoint:()=>movePointNearResident(state,view),
  chooseVenue:()=>view.kind==='street'?null:places.find(v=>v!==from&&airVenue(v)&&cityVenueOpenAt(serviceCatalog,v,life.minute)!==false)});
 if(!target.ok)return line(({duty:'Je ne peux pas quitter ce que je fais pour le moment. Je ne vais pas te dire que je pars si je ne peux pas.',blocked:'Il n’y a pas de passage dégagé pour me déplacer d’ici.',closed:'Le lieu est fermé pour le moment. Je garde mon trajet actuel.',home:'Je suis déjà chez moi.',no_request:'Je n’ai pas de nouveau trajet à démarrer.'})[target.reason]||'Rapproche-toi si tu veux me demander de bouger.');
 if(target.replay){
  if(target.row.arrived!==null)return line('J’ai déjà fini le trajet qu’on avait prévu.');
  const arrived=residentDirections.witness(state,view,life.minute);
  if(arrived){
   recordDirectionArrival(arrived);
   return line('J’ai déjà fini le trajet qu’on avait prévu.');
  }
  if(state.plan.key===residentDirections.key(target.row)&&(state.walking||state.route?.length))return line('Mon trajet est déjà lancé. Si tu fermes la jasette, tu vas me voir continuer.');
  return line('Le trajet est encore en pause. Je pourrai le reprendre si je me libère à temps.');
 }
 const wasHeld=state.held,savedRoom=state.heldInterior;
 delete state.heldInterior;life.release(n.id);
 const accepted=life.replanResident(n.id)&&state.plan.key===residentDirections.key(target.row)&&state.route?.length>0;
 if(!accepted){
  residentDirections.forget(target.row);life.replanResident(n.id);
  if(wasHeld){life.meet(n.id);if(savedRoom)state.heldInterior=savedRoom;}
  return line('Je n’ai pas réussi à démarrer un trajet d’ici. Je garde mon activité actuelle.');
 }
 const memo=kind==='home'?'Accepte de rentrer chez soi et prend le chemin du logement.':
  target.row.point?'Accepte de se décaler et part vers un passage dégagé.':'Accepte de changer de lieu et part vers '+placeNameLife(target.row.venue)+'.';
 const spoken=kind==='home'?'D’accord, je rentre chez moi maintenant.':target.row.point?'D’accord, je me décale là où le passage est libre.':'D’accord. Je sors d’ici et je me dirige vers '+placeNameLife(target.row.venue)+'.';
 line(spoken);
 cityDirector.recordPlayerRequest(n.id,life.minute,true,memo);
 daybook.record({npcId:n.id,minute:life.minute,kind:'action',place:view.loc?.venueId||view.publicArea?.id||'street',detail:memo,eventId:residentDirections.key(target.row)+':start'});
 if(replyHost){if(busyConversation.open)busyConversation.close();}else closeChat();
 toast(n.name+' : '+spoken);saveLife();return true;
}
let lastDirectionWitness=-Infinity;
function witnessResidentDirections(){
 const now=performance.now();
 if(!started||life.paused||document.hidden||now-lastDirectionWitness<620)return;
 lastDirectionWitness=now;
 for(const r of residentDirections.pending()){
  const n=life.get(r.id);
  if(!n||n.plan?.key!==residentDirections.key(r)||n.walking||n.route?.length)continue;
  const result=residentDirections.witness(n,explore.residentLocator(n.id,{sync:false,access:false}),life.minute);
  if(result)recordDirectionArrival(result);
 }
}
function presentPublicDirection(n,txt,direction){
 const actor=renderNpcs.find(row=>row.id===n.id),state=life.get(n.id);
 const req=publicDirectionEscort(direction);
 const destination=req?.venue?explore.escortVenueRoute(req.venue):!explore.indoors?req?.landmark:null;
 const duty=actor&&state?escortDecision({...actor,plan:state.plan,energy:state.energy,hunger:state.hunger,toilet:state.toilet},{reason:true},
  {trust:getRelationship(relationships,n.id).trust,influence:influence.report(n.id,life.minute)?.influence||0,idle:!escort.active}):true;
 const distance=actor&&destination&&Math.hypot(destination.x-actor.x,destination.z-actor.z);
 const canOffer=!!(req&&destination&&!destination.already&&!destination.issue&&!airPlayer&&!life.paused&&worldSession.owned&&
  explore.escortAuthorized()&&residentWithinReach(n.id)&&!duty&&distance<=37&&
  (destination.doorTarget||destination.exitTarget||distance>=2.5)&&escortCanStand(destination.x,destination.z));
 recordResidentLine(n,txt,direction.text+(canOffer?' Si tu veux, je peux te montrer le chemin.':''));
 if(canOffer){
  const ticket={id:n.id,scene:explore.escortScene(),expires:performance.now()+90000,request:req};
  publicGuideOffer=ticket;
  $('#messages').append(actionButton('Me guider · '+direction.row.label,()=>{
   if(publicGuideOffer===ticket&&chatNpc?.id===n.id&&worldSession.owned&&!life.paused)answerEscort(n,'Oui, je te suis.',ticket.request);
  }));
 }
 if(direction.row)$('#messages').append(actionButton('Voir sur le plan · '+direction.row.label,()=>capabilityMap({name:direction.row.label})));
 return true;
}
function playerRequestIntent(n,txt){
 const q=normalizePlayerRequest(txt);
 const steward=stewardReferral(txt,n);
 if(steward){recordResidentLine(n,txt,steward.line);stewardshipButtons($('#messages'),steward.row);return true;}
 const direction=localDirection(n,txt);
 if(direction)return presentPublicDirection(n,txt,direction);
 const referral=publicServiceReferral(txt);
 if(referral){
  recordResidentLine(n,txt,referral.line);
  $('#messages').append(actionButton('Voir sur le plan · '+referral.row.name,()=>capabilityMap(referral.row)));
  return true;
 }
 if(vestiairePaintIntent(n,txt,q)||retailIntent(n,txt,q))return true;
 if(cinemaIntent(n,txt))return true;
 if(/rendez[ -]?vous|(?:retrouv|rejoin|rencontr).{0,35}(?:heure|demain|\d{1,2}\s*h)/.test(q)){requestPrompt=txt;openCityPhone('meeting',n.id);return true;}
 const type=/\bvoix\b/.test(q)?'voice':/\b(?:video|film|clip)\b/.test(q)?'film':/\b(?:son|audio|musique|melodie)\b/.test(q)?'sound':/\b(?:illustration|image|dessin|croquis)\b/.test(q)?'image':null;
 if(!type||!/(?:avoir|donne|envoie|creer|cree|fabriq|compose|montre|gener|veux|possible|aimerais)/.test(q))return false;
 if(type==='image'&&!genresFor(n.id).includes(type)&&!/\b(?:fabriq|gener|cree|creer)/.test(q))return false; // Keep the universal sketch option.
 requestPrompt=txt;openCityPhone('media-request',n.id);return true;
}
function requestInput(label,input){
 const field=textEl('label','','request-field');field.append(textEl('span',label),input);return field;
}
function requestSelect(options,value){
 const select=document.createElement('select');
 for(const [key,label] of options){const t=textEl('option',label);t.value=key;select.append(t);}
 if(value!=null)select.value=String(value);return select;
}
function renderMeetingRequest(n){
 const q=normalizePlayerRequest(requestPrompt),next=Math.ceil((life.minute+20)/5)*5,clock=q.match(/\b(\d{1,2})\s*(?:h|:)\s*(\d{2})?/),current=explore.current?.venueId;
 const future=q.includes('demain')?1:Math.min(3,Math.max(0,Math.floor(next/1440)-Math.floor(life.minute/1440)));
 const place=PUBLIC_MEETING_VENUES.find(id=>q.includes(normalizePlayerRequest(placeNameLife(id))))||(PUBLIC_MEETING_VENUES.includes(current)?current:'cafe');
 const scope=requestSelect(PUBLIC_MEETING_VENUES.map(id=>[id,placeNameLife(id)]),place),day=requestSelect([[0,'Aujourd’hui'],[1,'Demain'],[2,'Dans deux jours'],[3,'Dans trois jours']],future);
 const time=document.createElement('input');time.type='time';time.required=true;
 time.value=clock&&+clock[1]<24?clock[1].padStart(2,'0')+':'+(clock[2]||'00'):String(Math.floor((next%1440)/60)).padStart(2,'0')+':'+String(next%60).padStart(2,'0');
 phoneContent.append(textEl('h3','Proposer un rendez-vous à '+n.name),textEl('p','Choisis où et quand. Son horaire et l’ouverture du lieu comptent. Une fois accepté, il se déplace jusqu’au rendez-vous.'),
  requestInput('Lieu public',scope),requestInput('Jour',day),requestInput('Heure locale du jeu',time),
  actionButton('Proposer ce rendez-vous',()=>{
   if(!residentWithinReach(n.id)){phoneStatus=n.name+' n’est plus à portée. Reviens lui parler.';return renderPhone();}
   const t=time.value.match(/^(\d{2}):(\d{2})$/);
   if(!t){phoneStatus='Entre une heure valide.';$('#phoneStatus').textContent=phoneStatus;return;}
   const at=(Math.floor(life.minute/1440)+Number(day.value))*1440+60*Number(t[1])+Number(t[2]),r=cityRequests.appointment(n.id,scope.value,at,life.minute);
   if(!r.ok){cityDirector.recordPlayerRequest(n.id,life.minute,false,r.reason);saveLife();phoneStatus=r.reason;$('#phoneStatus').textContent=phoneStatus;return;}
   phoneStatus=n.name+' a accepté : '+placeNameLife(r.row.venue)+', jour '+worldDay(at)+' à '+formatWorldTime(at)+'.';
   requestPrompt='';openCityPhone('agenda');
  },'primary'));
}
function renderMediaRequest(n,remote=false){
 const q=normalizePlayerRequest(requestPrompt),type=/\bvoix\b/.test(q)?'voice':/\b(?:video|film|clip)\b/.test(q)?'film':/\b(?:son|musique|audio|melodie)\b/.test(q)?'sound':/\b(?:image|croquis|dessin|illustration)\b/.test(q)?'image':null;
 const types=genresFor(n.id),requested=requestMediaFocus?.npc===n.id?requestMediaFocus.format:type;
 const format=requestSelect((types.length?types:Object.keys(MEDIA_TYPES)).map(id=>[id,MEDIA_TYPES[id]]),types.includes(requested)?requested:types[0]||requested||'image'),style=requestSelect(Object.entries(MEDIA_STYLES),q.includes('sombre')?'sombre':q.includes('rythm')?'rythme':q.includes('lumin')?'lumineux':'doux');
 const summary=types.length?'Du portfolio de '+n.name+' : '+types.map(id=>MEDIA_TYPES[id].toLowerCase()).join(', ')+'.':'Ce personnage ne tient pas de studio. Il peut t’orienter selon le format demandé.';
 const apply=custom=>{
  if(!worldSession.owned||life.paused){phoneStatus='Reprends la partie dans cet onglet avant de confirmer.';return renderPhone();}
  if(!residentWithinReach(n.id)&&!remote){phoneStatus=n.name+' n’est plus à portée.';return renderPhone();}
  const r=cityRequests.mediaRequest(n.id,format.value,style.value,custom,life.minute);
  if(!r.ok){cityDirector.recordPlayerRequest(n.id,life.minute,false,r.reason);saveLife();phoneStatus=r.reason;$('#phoneStatus').textContent=phoneStatus;return;}
  const line=r.row.status==='pending'?'D’accord. Je vais passer au studio. Tu retrouveras ça dans ton album.':r.row.status==='ready'?'C’est prêt. Viens me voir pour que je te le remette.':'Tiens, je te l’ai mis dans ton album.';
  if(chatNpc?.id===n.id&&requestPrompt)recordResidentLine(n,requestPrompt,line);
  phoneStatus=line;requestPrompt='';openCityPhone('album');
 };
 phoneContent.append(textEl('h3','Créations de '+n.name),textEl('p',summary),requestInput('Format',format),requestInput('Style de la commande',style),
  actionButton('Recevoir une création existante',()=>apply(false)),actionButton('Commander une version à ton goût',()=>apply(true)));
}
function publicArtDownloadButton(canvas,work,venue){
 return actionButton('Télécharger cette illustration (PNG)',()=>{
  const current=()=>{
   if(!worldSession.owned||document.hidden||explore.current?.venueId!==venue)return false;
   const saved=venue==='bar'?cityRequests.barExhibit():cityRequests.publicIllustrations().find(r=>r.id===work.id);
   return saved?.id===work.id&&saved.library.published===work.library.published&&
    (venue!=='bar'||saved.library.exhibit.placed===work.library.exhibit.placed);
  };
  exportPublicIllustration(canvas,work,{isCurrent:current,save:downloadGameMedia,
   onError:()=>toast('L’image n’a pas pu être enregistrée. Essaie de rouvrir le cadre ou le catalogue.')});
 });
}
function libraryDepositLine(status){
 if(status?.state!=='waiting')return '';
 if(status.minute===null)return 'Aucun créneau commun trouvé d’ici demain. Le dépôt reste en attente.';
 return 'Prochain créneau possible avec Rémy : '+civilGameDate(status.minute).label+' à '+formatWorldTime(status.minute)+'. La remise n’est pas encore confirmée.';
}
let lastExhibitCanvas=null;
function queueLiveExhibitCheck(canvas,r,holder){
 requestAnimationFrame(()=>{
  const current=cityRequests.barExhibit();
  if(!started||!worldSession.owned||document.hidden||explore.current?.venueId!=='bar'||
    current?.id!==r.id||current.library.exhibit.placed!==r.library.exhibit.placed)return;
  const result=observeExhibitCanvas(canvas,{viewportWidth:innerWidth,viewportHeight:innerHeight,hitTest:(x,y)=>document.elementFromPoint(x,y)});
  if(!result)return;
  lastExhibitCanvas={id:r.id,title:r.title,minute:Math.floor(life.minute),result};
  if(result!=='pixels')holder.append(textEl('p','La copie est accrochée, mais son image ne s’affiche pas correctement.', 'muted'));
 });
}
let barArtworkCache=null;
function currentBarThumbnail(){
 const row=cityRequests?.barExhibit();if(!row)return null;
 if(barArtworkCache?.id===row.id)return barArtworkCache.colors;
 const source=document.createElement('canvas'),sample=document.createElement('canvas');source.width=480;source.height=270;sample.width=12;sample.height=7;
 const ctx=source.getContext('2d'),small=sample.getContext('2d');if(!ctx||!small)return null;
 cityMediaFrame(ctx,row,0);small.drawImage(source,0,0,12,7);
 const pixels=small.getImageData(0,0,12,7).data;
 const colors=Array.from({length:84},(_,i)=>[pixels[i*4]/255,pixels[i*4+1]/255,pixels[i*4+2]/255]);
 barArtworkCache={id:row.id,colors};return colors;
}
let mediaURLs=[];
function mediaURL(blob){const url=URL.createObjectURL(blob);mediaURLs.push(url);return url;}
function cleanupMediaURLs(){for(const url of mediaURLs)URL.revokeObjectURL(url);mediaURLs=[];}
function mediaCard(row){
 const card=textEl('article','','phone-row media-card'),status={pending:'En production · '+row.worked+' / 30 min au studio',ready:'Prêt à récupérer auprès de '+npcName(row.npc),received:row.cinema?'Prêt à projeter':'Dans ton album'};
 card.append(textEl('strong',row.title),textEl('p',MEDIA_TYPES[row.format]+' · '+npcName(row.npc)+' · '+status[row.status]));
 if(row.library){card.append(textEl('p',Number.isInteger(row.library.published)?'Déposée auprès de Rémy · à voir à la Mnémothèque.':row.status==='ready'?'Prête · attends sa remise à Rémy.':'Projet public · atelier d’abord, puis remise à Rémy.'));return card;}
 if(row.status==='ready'){
  const b=actionButton('Recevoir la création',()=>{if(cityRequests.pickup(row.id,row.npc,life.minute,mediaHandoffWithinReach(row.npc)))renderPhone();});
  b.disabled=!mediaHandoffWithinReach(row.npc);card.append(b);return card;
 }
 if(row.status!=='received')return card;
 if(['voice','sound'].includes(row.format)){
  const zone=textEl('div','');
  if(row.format==='voice')zone.append(textEl('p','« '+cityVoiceLine(row)+' »'),actionButton('Écouter la voix de synthèse',()=>{
   const synth=globalThis.speechSynthesis,voices=synth?.getVoices?.().filter(v=>v.localService&&v.lang?.toLowerCase().startsWith('fr'))||[];
   if(!voices.length){toast('Ce navigateur n’a pas de voix française locale. L’extrait vocal synthétique reste disponible.');return;}
   const voice=new SpeechSynthesisUtterance(cityVoiceLine(row));voice.voice=voices[0];voice.lang=voices[0].lang;voice.rate=row.style==='rythme'?1.12:.9;voice.pitch=row.style==='sombre'?.66:1.02;synth.cancel();synth.speak(voice);
  }));
  const load=actionButton(row.format==='voice'?'Charger l’extrait vocal · WAV':'Charger le son · WAV',()=>{
   const sample=document.createElement('audio');sample.controls=true;sample.src=mediaURL(new Blob([makeCityAudio(row)],{type:'audio/wav'}));sample.setAttribute('aria-label',row.title);load.replaceWith(sample);
  });zone.append(load);card.append(zone);return card;
 }
 const canvas=document.createElement('canvas');canvas.width=480;canvas.height=270;canvas.setAttribute('aria-label',row.title);
 const ctx=canvas.getContext('2d');
 if(!ctx)return card;
 cityMediaFrame(ctx,row,0);
 if(row.format==='image'){
  card.append(canvas,actionButton('Enregistrer l’image',()=>canvas.toBlob(blob=>{if(blob)downloadGameMedia(blob,'creation-aurora.png');},'image/png')));return card;
 }
 card.append(canvas,actionButton('Lire la vidéo · 6 secondes',function(){
  if(canvas.dataset.playing==='yes')return;canvas.dataset.playing='yes';
  let begin,recorder,stream,chunks=[];
  if(typeof MediaRecorder==='function'&&typeof canvas.captureStream==='function'){
   try{stream=canvas.captureStream(24);recorder=new MediaRecorder(stream);recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    recorder.onstop=()=>{stream.getTracks().forEach(t=>t.stop());if(chunks.length&&card.isConnected){const clip=new Blob(chunks,{type:recorder.mimeType||'video/webm'}),video=document.createElement('video');video.controls=true;video.src=mediaURL(clip);video.setAttribute('aria-label',row.title+' · vidéo');canvas.replaceWith(video);}};
    recorder.start();
   }catch{stream?.getTracks().forEach(t=>t.stop());recorder=null;}
  }
  const tick=now=>{
   if(begin===undefined)begin=now;
   if(!canvas.isConnected||document.hidden||(!phoneDialog.open&&!cinemaDialog.open)||(now-begin)>=6000){if(recorder?.state==='recording')recorder.stop();delete canvas.dataset.playing;return;}
   cityMediaFrame(ctx,row,(now-begin)/1000);requestAnimationFrame(tick);
  };requestAnimationFrame(tick);
 }));return card;
}
const cinemaDialog=$('#cinemaDialog'),cinemaRows=$('#cinemaRows'),cinemaMessage=$('#cinemaMessage'),cinemaCue=$('#cinemaCue');
let nativeScreenCheck=null,lastNativeScreenCheck=null;
const cinemaComplaintChecks=createCinemaComplaintChecks();
let lastCinemaNotice='',cinemaHintUntil=0,cinemaRevision=-1,cinemaCueAction=null,cinemaThread=null,activeCinemaFilm=null,externalCinema=null;
const cinemaStages={selection:'Demande reçue',waiting:'Attend la préparation',playing:'Lecture en cours · affichage à confirmer',
 verified:'Affichage en salle vérifié',ended:'Terminé · affichage vérifié',interrupted:'Interrompu',diagnostic:'Diagnostic ouvert'};
const cinemaNext={selection:'Choisir et lancer la séance dans la salle.',waiting:'Préparation ou équipe du cinéma nécessaire.',
 playing:'Vérifier les pixels du grand écran sur deux images.',verified:'La séance joue sur l’écran de la salle.',
 ended:'La séance peut être relancée sans refaire la demande.',interrupted:'Relancer depuis le pupitre quand tu es dans la salle.',
 diagnostic:'Vérifier la source et le grand écran. Aucun succès déclaré.'};
function cinemaWorkRows(){
 const work=regisseurWorks.read('projecteur_auto'),cases=cinemaSurfaceCases.list(),out=[];
 if(lastNativeScreenCheck){
  out.push(textEl('p','Mire du grand écran · '+(lastNativeScreenCheck.verified?'Image de test vérifiée':'Vérification non concluante')+' · '+cinemaDate(lastNativeScreenCheck.minute)+'. Ce test ne prouve pas la lecture d’une vidéo.','director-event'));
 }
 if(work)out.push(textEl('p',work.remaining?'Projecteur automatique · installation '+(4-work.remaining)+'/4 minutes actives.':'Projecteur automatique installé. La lecture doit encore être vérifiée en salle.','director-event'));
 for(const r of cases){
  const title=cinemaProgram.view().find(f=>f.id===r.film)?.title||r.film;
  const card=textEl('article','','director-event');
  card.append(textEl('strong',title+' · '+cinemaStages[r.stage]),
   textEl('p','Cinéma des lucarnes · grand écran · responsable : Hugo · '+r.attempts+' tentative(s)'),
   textEl('p',cinemaNext[r.stage]),textEl('small','Dossier '+r.sequence+' · '+r.roomId+' / '+r.screenId+(r.verifiedAt===null?'':' · image confirmée '+cinemaDate(r.verifiedAt))));
  out.push(card);
 }
 return out.length?out:[textEl('p','Aucun dossier de projection ouvert.','muted')];
}
function atCinema(){return started&&!document.hidden&&explore.current?.type==='venue'&&explore.current?.venueId==='cinema';}
function cinemaDate(m){return 'jour '+worldDay(m)+' à '+formatWorldTime(m);}
function cinemaActionLabel(action){
 return action?.kind==='film'?'Lancer la projection':action?.kind==='youtube'?'Ouvrir la télé YouTube':'Ouvrir le programme';
}
function signalCinema(text,action={kind:'program'}){
 lastCinemaNotice=text;cinemaHintUntil=performance.now()+90000;cinemaCueAction=action;
 cinemaCue.textContent='🔔 '+cinemaActionLabel(action);
 cinemaCue.hidden=!atCinema();if(atCinema())soundscape.cue('doorbell');
}
function takeCinemaAction(action){
 if(!atCinema()){toast('Cette commande s’utilise dans la salle du cinéma.');return false;}
 closeChat();
 if(action?.kind==='youtube'&&openAuroraTv())return true;
 if(!openCinema())return false;
 if(action?.kind==='film'&&cinemaProgram.canWatch(action.film,life.minute,true))watchAtCinema(action.film);
 return true;
}
function recordCinemaObservation(row,observer,minute){
 if(!row||!worldSession.owned)return false;
 const reason=observer==='joueuse'?'black':'unverified_frame';
 const changed=godWorkshop.record({kind:'cinema',target:cinemaDossierTarget(row.roomId,row.film),venue:'cinema',reason,minute,
  signal:{observer,sequence:row.sequence,attempt:row.attempts,minute}});
 if(changed)saveLife();
 return !!changed;
}
function cinemaHasStaff(){
 return getVenueServiceStatus('cinema',{minute:life.minute,catalog:serviceCatalog,residents:npcs,residentLocations:explore.residentLocations()}).venueOpen===true;
}
function watchAtCinema(title){
 nativeScreenCheck=null;stopExternalCinema();
 const clip=cinemaProgram.view().find(f=>f.id===title);
 if(!clip||!cinemaProgram.canWatch(title,life.minute,atCinema())||!cinemaHasStaff()||life.paused){
  lastCinemaNotice='Cette séance n’est pas disponible maintenant.';return renderCinema();
 }
 const startedCase=cinemaSurfaceCases.start({roomId:explore.room?.id,film:title,requester:cinemaThread?.npcId||'hugo',at:Math.floor(life.minute)});
 if(!startedCase)return;
 const frame=document.createElement('canvas');frame.width=480;frame.height=270;
 const screen=document.createElement('canvas');screen.width=640;screen.height=166;
 const frameCtx=frame.getContext('2d'),screenCtx=screen.getContext('2d');
 if(!frameCtx||!screenCtx){const at=Math.floor(life.minute);recordCinemaObservation(cinemaSurfaceCases.report(explore.room.id,at,title),'lecteur',at);return;}
 projectorAudit.beginNative(startedCase);
 activeCinemaFilm={clip,frame,screen,frameCtx,screenCtx,roomId:explore.room.id,sequence:startedCase.sequence,attempt:startedCase.attempts,begin:null,nextSample:0,lastDraw:-1,announced:false};
 // This closes the settings panel, not the playback. The source now belongs
 // to the real screen facing the entrance, in both renderers.
 cinemaDialog.close();cinemaCue.hidden=true;keys={};joy={x:0,y:0};canvas.focus();soundscape.cue('switch');
 toast('Tourne-toi vers le grand écran. Lecture en cours : '+clip.title+'.');
}
function drawCinemaSurface(vp,eye,ts,covered=false){
 const p=activeCinemaFilm;if(!p)return;
 const at=Math.floor(life.minute);
 if(!atCinema()||explore.room?.id!==p.roomId||life.paused||!fx||!cinemaHasStaff()){
  activeCinemaFilm=null;cinemaSurfaceCases.stop(at,life.paused?'pause':'left');return;
 }
 if(p.begin===null)p.begin=ts;
 const time=(ts-p.begin)/1000;
 if(time>=p.clip.duration){
  activeCinemaFilm=null;const result=cinemaSurfaceCases.stop(at,'done');
  if(result?.stage==='diagnostic'){
   recordCinemaObservation(result,'lecteur',at);
   signalCinema('La lecture a tourné, mais l’image n’a pas été vérifiée sur le grand écran.',{kind:'film',film:p.clip.id});
  }
  return;
 }
 const s=CINEMA_SURFACE,width=atmosphere.width,height=atmosphere.height;
 const quad=[project(vp,s.x-s.width/2,s.y+s.height/2,s.z),project(vp,s.x+s.width/2,s.y+s.height/2,s.z),
  project(vp,s.x+s.width/2,s.y-s.height/2,s.z),project(vp,s.x-s.width/2,s.y-s.height/2,s.z)];
 const onScreen=cinemaQuadVisible(quad,eye,s)&&cinemaSightClear(eye,s,explore.room.colliders);
 if(!onScreen||covered){
  if(covered||time>=p.nextSample){p.nextSample=time+.17;cinemaSurfaceCases.observe({roomId:p.roomId,screenId:s.id,sequence:p.sequence,attempt:p.attempt,visible:false,mediaTime:time,sample:0,sampleMask:0,at});}
  return;
 }
 if(p.lastDraw<0||time-p.lastDraw>=1/24){
  p.lastDraw=time;
  cityMediaFrame(p.frameCtx,p.clip,time);
  p.screenCtx.fillStyle='#070a10';p.screenCtx.fillRect(0,0,p.screen.width,p.screen.height);
  const videoWidth=Math.round(p.screen.height*16/9);
  p.screenCtx.drawImage(p.frame,(p.screen.width-videoWidth)/2,0,videoWidth,p.screen.height);
 }
 for(const [a,b,c] of projectedFacadeStrips(s,vp,p.screen.width,p.screen.height,12))drawFacadeTriangle(fx,p.screen,a,b,c,width,height);
 if(!p.announced&&time>=p.nextSample){
  p.nextSample=time+.17;
  let sample=2166136261,count=0,sampleMask=0;
  // Sample the actual composited pixels that occupy the moving film region,
  // not the off-screen source or readiness from the menu.
  for(const [bit,[x,y]] of [[-.8,.36],[.62,-.42],[.1,.79],[-1.2,-.87],[1.2,.18]].entries()){
   const q=project(vp,s.x+x,s.y+y,s.z);
   const i=Math.round((q.x*.5+.5)*width),j=Math.round((.5-q.y*.5)*height);
   if(i<=0||j<=0||i>=width||j>=height)continue;
   let px;
   try{px=fx.getImageData(i,j,1,1).data;}catch{continue;}
   // The blank surround is RGB(7,10,16). A moving near-black readback
   // is not enough to certify that two visible images reached the screen.
   if(px[3]>150&&Math.max(px[0],px[1],px[2])>20){sample=Math.imul(sample^(px[0]+px[1]*256+px[2]*65536),16777619);count++;sampleMask|=1<<bit;}
  }
  if(cinemaSurfaceCases.observe({roomId:p.roomId,screenId:s.id,sequence:p.sequence,attempt:p.attempt,visible:count>=2,mediaTime:time,sample,sampleMask,at})){
   p.announced=true;cinemaProgram.show(p.clip.id,life.minute,true);
   const event=cinemaProgram.publicOccurrences(at).find(row=>row.film===p.clip.id);
   if(worldSession.owned&&event&&!cinemaCaptures.has(event.id)){
    const image=captureCompositedCinemaScreen(atmosphere,quad,()=>document.createElement('canvas'));
    if(image&&cinemaCaptures.remember({event,witness:cinemaSurfaceCases.live(),roomId:p.roomId,film:p.clip.id,
     sequence:p.sequence,attempt:p.attempt,at,image}))saveLife();
   }
   const promised=projectionPromises.confirmFrame({roomId:p.roomId,film:p.clip.id,minute:at,witness:cinemaSurfaceCases.live()});
   const target=cinemaDossierTarget(p.roomId,p.clip.id);
   const autoProof=projectorAudit.verifyNative({film:p.clip.id,roomId:p.roomId,sequence:p.sequence,attempt:p.attempt,minute:at,witness:cinemaSurfaceCases.live()});
   if(godWorkshop.verify({kind:'cinema',target,proof:'screen_frames',minute:at})||promised||autoProof)saveLife();
   toast('Projection visible : '+p.clip.title+'.');
  }
 }
}
function startNativeScreenCheck(ticket=null){
 if(!atCinema()||!worldSession.owned||life.paused||activeCinemaFilm||externalCinema||nativeScreenCheck||
  !cinemaHasStaff())return false;
 const roomId=explore.room?.id,observer=createCinemaPatternCheck(roomId);
 if(ticket&&!cinemaComplaintChecks.matches(ticket,cinemaSurfaceCases.latest(roomId,ticket.film))){
  toast('Ce contrôle correspond à une ancienne tentative. Ouvre le dossier actuel.');return false;
 }
 if(!observer)return false;
 const source=document.createElement('canvas');source.width=640;source.height=166;
 const context=source.getContext('2d');if(!context){toast('Impossible de préparer la mire du projecteur.');return false;}
 nativeScreenCheck={roomId,observer,source,context,start:null,phase:-1,next:0,ticket};
 cinemaDialog.close();keys={};joy={x:0,y:0};canvas.focus();
 toast('Regarde le grand écran sans bouger un instant : God teste deux couleurs.');
 return true;
}
function drawNativeScreenCheck(vp,eye,ts,covered){
 const p=nativeScreenCheck;if(!p)return;
 if(!atCinema()||!worldSession.owned||explore.room?.id!==p.roomId||life.paused||activeCinemaFilm||externalCinema||
  !cinemaHasStaff()){nativeScreenCheck=null;return;}
 if(p.start===null)p.start=ts;
 const elapsed=ts-p.start,s=CINEMA_SURFACE,width=atmosphere.width,height=atmosphere.height;
 if(elapsed>=6000){
  finishNativeScreenCheck(p,false);
  toast('Test non concluant. Place-toi face au grand écran, puis réessaie.');return;
 }
 if(covered||!fx)return;
 const quad=[project(vp,s.x-s.width/2,s.y+s.height/2,s.z),project(vp,s.x+s.width/2,s.y+s.height/2,s.z),
  project(vp,s.x+s.width/2,s.y-s.height/2,s.z),project(vp,s.x-s.width/2,s.y-s.height/2,s.z)];
 if(!cinemaQuadVisible(quad,eye,s)||!cinemaSightClear(eye,s,explore.room.colliders))return;
 const phase=Math.floor(elapsed/850)%2;
 if(p.phase!==phase){
  p.phase=phase;p.context.fillStyle='rgb('+CINEMA_CHECK_PALETTES[phase].join(',')+')';p.context.fillRect(0,0,p.source.width,p.source.height);
  p.context.fillStyle='#15273c';p.context.fillRect(0,0,48,p.source.height);p.context.fillRect(p.source.width-48,0,48,p.source.height);
 }
 for(const [a,b,c] of projectedFacadeStrips(s,vp,p.source.width,p.source.height,12))drawFacadeTriangle(fx,p.source,a,b,c,width,height);
 if(ts<p.next)return;
 p.next=ts+140;
 let samples;
 try{
  samples=[[-1,-.7],[1,-.7],[0,0],[-1,.7],[1,.7]].map(([x,y])=>{
   const q=project(vp,s.x+x,s.y+y,s.z),i=Math.round((q.x*.5+.5)*width),j=Math.round((.5-q.y*.5)*height);
   return i>0&&j>0&&i<width&&j<height?fx.getImageData(i,j,1,1).data:null;
  });
 }catch{return;}
 if(p.observer.observe(phase,samples)){
  finishNativeScreenCheck(p,true);
  toast('Le grand écran a affiché la mire. La lecture d’une vidéo reste à vérifier séparément.');
 }
}
function finishNativeScreenCheck(p,verified){
 nativeScreenCheck=null;
 const result={verified,minute:Math.floor(life.minute)};
 const film=p.ticket&&cinemaSurfaceCases.latest(p.roomId,p.ticket.film);
 if(p.ticket&&!cinemaComplaintChecks.finish(p.ticket,film,result))return;
 if(film&&!verified)recordCinemaObservation(film,'mire',result.minute);
 lastNativeScreenCheck=result;
}
function stopExternalCinema(){
 if(!externalCinema)return;
 const p=externalCinema;externalCinema=null;p.frame.remove();p.controls.remove();p.panel?.remove();
}
const externalCinemaHints={
 'out-of-view':'Place-toi face au grand écran pour le voir en entier, ou ouvre la vidéo sur YouTube.',
 'too-small':'Le lecteur est trop petit depuis cette place. Approche-toi ou ouvre la vidéo sur YouTube.',
 loading:'Le lecteur externe se charge. Aucune image confirmée.',
 occluded:'Le lecteur ne reçoit pas les clics à cet endroit. Ferme le panneau qui le recouvre ou déplace-toi.',
 'accessible-unverified':'Le lecteur est accessible sur le grand écran. Clique dans la vidéo. Le jeu ne peut pas confirmer son image.',
 unmeasured:'Le lecteur est ouvert; son affichage reste non vérifié.'
};
function externalCinemaStatus(v,state){
 if(!v.synthetic)return externalCinemaHints[state]||externalCinemaHints.unmeasured;
 const statuses={'out-of-view':'Place-toi face au grand écran ou ouvre la mire dans une fenêtre.',
  'too-small':'La mire est trop petite depuis cette place. Approche-toi ou utilise la fenêtre.',
  occluded:'Un panneau couvre la mire. Ferme-le ou utilise la fenêtre.',
  'accessible-unverified':'Mire accessible. Aucune vidéo lancée.'};
 return 'Mire locale · '+(statuses[state]||'Vérification du placement en cours.');
}
function reportExternalScreen(v,reportedRefusal=false){
 if(!v||v.synthetic||externalCinema!==v||!atCinema()||explore.room?.id!==v.roomId||life.paused||!worldSession.owned)return null;
 const before=godWorkshop.revision, at=Math.floor(life.minute);
 const finding=externalScreenDiagnosis({placement:v.lastStatus,reportedRefusal});
 godWorkshop.record({kind:'cinema',target:'external-reader:'+(gameRelease||'local'),venue:'cinema',reason:finding.reason,minute:at});
 let task=null;
 if(finding.mayReplan)task=queueExternalScreenVerification(godCapabilityWork,{scene:explore.current?.venueId,readerActive:true});
 else if(reportedRefusal){
  const current=godCapabilityWork.tasks().find(r=>!r.stale&&r.capability==='external-screen-proof'&&r.state==='diagnostic');
  if(current)godCapabilityWork.control({capability:current.capability,ticket:{target:current.target,generation:current.count},action:'interrupt'});
 }
 if(godWorkshop.revision!==before)saveLife();
 if(reportedRefusal)toast('Refus du lecteur signalé. Essaie sur YouTube ou choisis un autre film. Aucun correctif lancé.');
 else if(task)toast('Le lecteur est accessible, mais son image reste à vérifier. Aucun correctif lancé.');
 else toast(externalCinemaStatus(v,v.lastStatus));
 return task;
}
// An embedded player does not expose its autoplay rejection to this origin.
// A reported missing click and a reported publisher refusal are separate.
function reportExternalAutoplay(v){
 if(!v||v.synthetic||externalCinema!==v||v.autoplayReported||!atCinema()||
   explore.room?.id!==v.roomId||life.paused||!worldSession.owned)return false;
 v.autoplayReported=true;
 const row=godWorkshop.record({kind:'cinema',target:'external-autoplay:'+(gameRelease||'local'),venue:'cinema',
  reason:'external_autoplay_reported',minute:Math.floor(life.minute)});
 if(row)saveLife();
 v.note.textContent=externalAutoplayInstruction(v.lastStatus);
 return true;
}
function externalAutoplayInstruction(status){
 return status==='accessible-unverified'?'Le lancement automatique peut être bloqué. Clique sur Lecture dans la vidéo. L’image n’est pas confirmée.':
  'La lecture n’a pas démarré. Place-toi face à l’écran ou ouvre le lecteur dans une fenêtre, puis clique sur Lecture.';
}
function mountExternalCinema(video,mode='scene'){
 const synthetic=video===CINEMA_TRIAL_FIXTURE;
 if(synthetic&&(!qaMode||!cinemaRetryTrial))return false;
 if(!atCinema()||life.paused||!canUseAuroraTv()||!worldSession.owned)return false;
 const layout=mode==='panel'?externalCinemaPanelSize({width:innerWidth,height:innerHeight}):null;
 if(mode==='panel'&&!layout)return false;
 nativeScreenCheck=null;stopExternalCinema();
 if(activeCinemaFilm){activeCinemaFilm=null;cinemaSurfaceCases.stop(Math.floor(life.minute),'left');}
 const frame=document.createElement('iframe');
 frame.title=synthetic?'Mire locale du lecteur':'Lecteur YouTube sur le grand écran';frame.referrerPolicy='strict-origin-when-cross-origin';
 if(synthetic)frame.setAttribute('sandbox','');
 else{frame.allow='encrypted-media; fullscreen; picture-in-picture';frame.allowFullscreen=true;}
 frame.className='world-cinema-iframe';
 frame.style.cssText='position:fixed;left:0;top:0;width:640px;height:360px;border:0;transform-origin:0 0;z-index:1;background:#080d17';
 frame.hidden=true;
 const controls=textEl('div','','world-cinema-controls');controls.setAttribute('aria-label','Commandes de projection externe');
 const note=textEl('span','Le lecteur externe se charge. Aucune image confirmée.');note.setAttribute('role','status');
 controls.append(note,actionButton('Films d’Aurora',()=>{stopExternalCinema();openCinema();}),actionButton('Retirer de l’écran',stopExternalCinema));
 if(!synthetic){
  const fallback=textEl('a','Ouvrir sur YouTube','hint-button');fallback.href=video.watch;fallback.target='_blank';fallback.rel='noopener noreferrer';controls.append(fallback);
 }
 controls.style.cssText='position:fixed;left:50%;bottom:52px;transform:translateX(-50%);z-index:6;background:#0c1925ee;border:1px solid #6c9f99;padding:8px 12px;display:flex;justify-content:center;align-items:center;gap:8px;max-width:95vw;white-space:normal;flex-wrap:wrap;font-size:12px;border-radius:7px';
 const panel=layout?document.createElement('dialog'):null;
 externalCinema={frame,controls,note,panel,synthetic,video:synthetic?null:video,roomId:explore.room?.id,transform:'',loaded:false,nextCheck:0};
 const mount=externalCinema;
 frame.addEventListener('load',()=>{if(externalCinema===mount){mount.loaded=true;mount.nextCheck=0;}},{once:true});
 if(synthetic)frame.srcdoc=CINEMA_TRIAL_FIXTURE.html;
 else frame.src=video.embed; // Only a link explicitly submitted by the player.
 if(panel){
  panel.className='world-cinema-panel';panel.setAttribute('aria-label','Lecteur vidéo du cinéma');
  frame.style.cssText='display:block;border:0;background:#080d17';
  frame.title=synthetic?'Mire locale en fenêtre séparée':'Lecteur YouTube du cinéma, séparé du grand écran';
  frame.width=layout.width;frame.height=layout.height;frame.hidden=false;
  controls.className='world-cinema-panel-controls';controls.style.cssText='';
  note.textContent=synthetic?'Mire locale en fenêtre. Elle ne prouve pas la lecture d’une vidéo.':'Lecteur séparé du grand écran. Clique sur Lecture dans la vidéo. Son image n’est pas confirmée par le jeu.';
  controls.append(actionButton('Revenir au grand écran',()=>{if(externalCinema===mount)mountExternalCinema(video);}));
  panel.append(textEl('h2','Lecteur du cinéma'),frame,controls);
  panel.addEventListener('cancel',event=>{event.preventDefault();if(externalCinema===mount)stopExternalCinema();});
  panel.addEventListener('close',()=>{if(externalCinema===mount)stopExternalCinema();});
  document.body.append(panel);
  if(auroraTv.open)auroraTv.close();
  try{panel.showModal();}catch{stopExternalCinema();return false;}
 }else{
  document.body.append(frame,controls);
  if(!synthetic)controls.append(actionButton('Signaler un écran noir',()=>reportExternalScreen(mount)),
   actionButton('Signaler un refus de lecture',()=>reportExternalScreen(mount,true)),
   actionButton('La lecture ne démarre pas',()=>reportExternalAutoplay(mount)));
  controls.append(actionButton('Ouvrir le lecteur dans une fenêtre',()=>{
   if(externalCinema===mount&&!mountExternalCinema(video,'panel'))note.textContent=synthetic?'Pas assez d’espace pour la mire. Agrandis la fenêtre.':'Pas assez d’espace pour le lecteur. Ouvre la vidéo sur YouTube.';
  }));
 }
 if(!panel&&cinemaRetryTrial)controls.append(actionButton('Réessayer ce lecteur',()=>{
  if(!externalPlayerRetryAllowed({mounted:mount,current:externalCinema,inCinema:atCinema(),roomId:explore.room?.id,owned:worldSession.owned,paused:life.paused,trial:cinemaRetryTrial}))return;
  const status=externalCinemaPlacement({sameRoom:true,loaded:mount.loaded,frame:mount.frame,matrix:mount.matrix,viewport:{width:innerWidth,height:innerHeight},
   atPoint:typeof document.elementFromPoint==='function'?(x,y)=>document.elementFromPoint(x,y):undefined});
  if(status==='accessible-unverified')mountExternalCinema(video);
  else mount.note.textContent=externalCinemaStatus(mount,status);
 }));
 auroraTv.close();cinemaCue.hidden=true;return true;
}
function drawExternalCinema(vp,eye){
 const v=externalCinema;if(!v)return;
 if(!atCinema()||life.paused||!worldSession.owned||explore.room?.id!==v.roomId||!canUseAuroraTv()){stopExternalCinema();return;}
 if(v.panel){
  const layout=externalCinemaPanelSize({width:innerWidth,height:innerHeight});
  if(!layout){
   // Stop the request on a viewport that cannot fit the minimum.
   stopExternalCinema();toast('Pas assez d’espace pour le lecteur. Agrandis la fenêtre et ouvre à nouveau la vidéo.');return;
  }
  if(v.frame.width!==String(layout.width))v.frame.width=layout.width;
  if(v.frame.height!==String(layout.height))v.frame.height=layout.height;
  return;
 }
 const s=CINEMA_SURFACE,w=s.height*16/9;
 const q=[project(vp,s.x-w/2,s.y+s.height/2,s.z),project(vp,s.x+w/2,s.y+s.height/2,s.z),
  project(vp,s.x+w/2,s.y-s.height/2,s.z),project(vp,s.x-w/2,s.y-s.height/2,s.z)];
 const visible=cinemaQuadVisible(q,eye,s)&&cinemaSightClear(eye,s,explore.room.colliders);
 const matrix=visible?cinemaScreenTransform(q.map(t=>({x:(t.x*.5+.5)*innerWidth,y:(.5-t.y*.5)*innerHeight})),640,360):null;
 const viewport={width:innerWidth,height:innerHeight};
 v.matrix=matrix;
 v.frame.hidden=externalCinemaGeometry(matrix,viewport).status!=='fits';
 if(!v.frame.hidden){
  const transform='matrix3d('+matrix.map(n=>n.toFixed(8)).join(',')+')';
  if(transform!==v.transform){v.transform=transform;v.frame.style.transform=transform;}
 }
 const now=performance.now();
 if(now>=v.nextCheck){
  v.nextCheck=now+350;
  const state=externalCinemaPlacement({sameRoom:true,loaded:v.loaded,frame:v.frame,matrix,viewport,
   atPoint:typeof document.elementFromPoint==='function'?(x,y)=>document.elementFromPoint(x,y):undefined});
  if(state!==v.lastStatus){v.lastStatus=state;v.note.textContent=v.autoplayReported?externalAutoplayInstruction(state):externalCinemaStatus(v,state);}
 }
}
function renderCinema(){
 if(!cinemaDialog.open)return;
 cinemaMessage.textContent=lastCinemaNotice;
 if(!atCinema()||!cinemaHasStaff()){cinemaRows.replaceChildren(textEl('p','Le cinéma est fermé ou tu n’es plus dans la salle.'));return;}
 const pattern=actionButton('Tester le grand écran (mire)',()=>{if(!startNativeScreenCheck())toast('Attends que l’écran soit libre, puis réessaie.');});
 pattern.disabled=!!(activeCinemaFilm||externalCinema||nativeScreenCheck||life.paused);
 cinemaRows.replaceChildren(actionButton('Mettre une vidéo YouTube sur l’écran',openAuroraTv),pattern);
 if(qaMode&&cinemaRetryTrial)cinemaRows.append(actionButton('Essayer le lecteur sans YouTube',()=>{
  if(!mountExternalCinema(CINEMA_TRIAL_FIXTURE))return;
  cinemaDialog.close();cinemaCue.hidden=true;
 }));
 const work=regisseurWorks.read('projecteur_auto');
 if(work)cinemaRows.append(textEl('p',work.remaining?'Chantier de God : projecteur automatique · environ '+work.remaining+' min de jeu encore.':'Projecteur automatique en service.','survival-note'));
 for(const film of cinemaProgram.view()){
  const card=textEl('article','','phone-row');
  card.append(textEl('strong',film.title),textEl('p','Court métrage d’Aurora · '+film.duration+' secondes'));
  const dossier=cinemaSurfaceCases.latest(explore.room.id,film.id);
  if(dossier)card.append(textEl('p',cinemaStages[dossier.stage]+' · '+cinemaNext[dossier.stage],'muted'));
  const check=cinemaComplaintChecks.read(dossier);
  if(check)card.append(textEl('p',check.verified?'Mire visible pour cette tentative. Le dossier reste ouvert jusqu’à une nouvelle vérification du film.':
   'Mire non concluante pour cette tentative. Regarde l’écran depuis l’allée centrale avant de relancer.','muted'));
  if(cinemaProgram.canWatch(film.id,life.minute,true))card.append(actionButton('Lancer · '+film.title,()=>watchAtCinema(film.id),'primary'));
  else if(film.state==='planned')card.append(textEl('p','Pas disponible pour le moment. Séance prévue '+cinemaDate(film.start)+'.'));
  else card.append(actionButton('Demander la projection',()=>{
   const r=cinemaProgram.request(film.id,life.minute);
   cinemaSurfaceCases.prepare({roomId:explore.room.id,film:film.id,at:Math.floor(life.minute)},!r.ok||r.state==='planned');
   lastCinemaNotice=!r.ok?r.reason:r.state==='planned'?'Le projectionniste doit préparer le film. La séance est prévue '+cinemaDate(r.start)+'.':'Le film est prêt. Tu peux lancer la séance.';
   if(r.ok&&r.state==='ready')soundscape.cue('doorbell');renderCinema();
  }));
  cinemaRows.append(card);
 }
 cinemaRevision=cinemaProgram.revision+':'+regisseurWorks.revision;
}
function openCinema(){
 if(!atCinema())return false;
 keys={};joy={x:0,y:0};if(!cinemaDialog.open)cinemaDialog.showModal();renderCinema();cinemaCue.hidden=true;return true;
}
const auroraTv=$('#auroraTv'),auroraTvDisplay=$('#auroraTvDisplay'),auroraTvInput=$('#auroraTvUrl'),auroraTvNote=$('#auroraTvNote');
function canUseAuroraTv(){
 const loc=explore.current;
 return Boolean(loc?.venueId==='cinema'&&cinemaHasStaff()||
  loc?.type==='apartment'&&PLAYER_HOME_UNITS.some(u=>u.id===loc.residentId)&&['owned','rented'].includes(playerHousing.status(loc.residentId,life.minute)));
}
function openAuroraTv(){
 if(!canUseAuroraTv()){toast('Il faut utiliser la télé de ton logement ou une projection au cinéma.');return false;}
 keys={};joy={x:0,y:0};if(cinemaDialog.open)cinemaDialog.close();if(!auroraTv.open)auroraTv.showModal();return true;
}
$('#auroraTvForm').onsubmit=event=>{
 event.preventDefault();if(!canUseAuroraTv())return;
 const video=parseYouTubeVideo(auroraTvInput.value);
 if(!video){auroraTvNote.textContent='Colle un lien YouTube valide : vidéo, lien youtu.be, Short ou direct.';return;}
 if(atCinema()){mountExternalCinema(video);return;}
 const frame=document.createElement('iframe');frame.title='Vidéo YouTube sur l’écran d’Aurora';frame.src=video.embed;frame.referrerPolicy='strict-origin-when-cross-origin';frame.allow='encrypted-media; fullscreen; picture-in-picture';frame.allowFullscreen=true;
 const fallback=textEl('a','Regarder directement sur YouTube','hint-button');fallback.href=video.watch;fallback.target='_blank';fallback.rel='noopener noreferrer';
 auroraTvDisplay.replaceChildren(frame,fallback);auroraTvNote.textContent='Certains auteurs bloquent la lecture sur d’autres sites. Si elle est refusée, ouvre la vidéo sur YouTube.';
};
$('#auroraTvClose').onclick=()=>auroraTv.close();
auroraTv.addEventListener('close',()=>{auroraTvDisplay.replaceChildren();auroraTvInput.value='';auroraTvNote.textContent='La vidéo ne se charge qu’après ton clic.';});
function cinemaIntent(n,txt,{complaintOnly=false}={}){
 const here=atCinema(),now=performance.now(),following=cinemaThread?.npcId===n.id&&now-cinemaThread.at<180000;
 if(here&&cinemaComplaint(txt)&&externalCinema&&!externalCinema.synthetic){
  const {roomId,video}=externalCinema;
  reportExternalScreen(externalCinema);
  stopExternalCinema();
  recordResidentLine(n,txt,'Je ne peux pas confirmer l’image YouTube depuis la salle. J’ai retiré le lecteur, sans lancer un autre film. Tu peux choisir un film d’Aurora ou revoir ton lien.');
  const actions=[actionButton('Choisir un film d’Aurora',()=>takeCinemaAction({kind:'program'}))];
  if(video?.watch)actions.push(actionButton('Revoir mon lien YouTube',()=>{
   if(!atCinema()||explore.room?.id!==roomId||life.paused||!worldSession.owned)return;
   closeChat();if(!openAuroraTv())return;
   auroraTvInput.value=video.watch;
   auroraTvNote.textContent='Lien conservé. Rien ne se charge avant ton clic.';
  }));
  $('#messages').append(...actions);
  return true;
 }
 if(here&&cinemaComplaint(txt)){
  const roomId=explore.room?.id,at=Math.floor(life.minute);
  const running=cinemaSurfaceCases.live(),preferred=following?cinemaThread.film:null;
  const film=running?.roomId===roomId?running.film:preferred&&cinemaSurfaceCases.latest(roomId,preferred)?preferred:null;
  const problem=cinemaSurfaceCases.report(roomId,at,film);
  if(problem){
   if(!recordCinemaObservation(problem,'joueuse',at))saveLife();
   activeCinemaFilm=null;
   const ticket=cinemaComplaintChecks.mark(problem);
   const action={kind:'film',film:problem.film};
   recordResidentLine(n,txt,'Je ne vais pas te dire que le film joue si tu ne le vois pas. Le même dossier est rouvert. On peut relancer l’essai et vérifier le grand écran depuis l’allée centrale.');
   if(cinemaCueAction?.film!==problem.film)signalCinema('Vérification du grand écran en attente.',action);
   $('#messages').append(actionButton('Tester l’écran pour ce film',()=>{
    if(!atCinema())return;
    closeChat();startNativeScreenCheck(ticket);
   }),actionButton('Relancer l’essai dans la salle',()=>takeCinemaAction(action)));
   return true;
  }
 }
 if(complaintOnly)return false;
 const referral=cinemaTechnicalReferral(txt,{npcId:n.id,onSite:here,following,projectionist:here&&n.id==='enzo'?cinemaOperator():null});
 if(referral){
  const line=referral.operator?'Je peux t’expliquer les branchements, mais je n’ai pas accès aux commandes. '+npcName(referral.operator)+' est de service ici.':
   'Je connais les pièces du projecteur, mais je n’ai pas accès aux commandes. Personne n’est de service au pupitre pour l’instant. Le programme indique l’état de la séance.';
  recordResidentLine(n,txt,line);
  $('#messages').append(actionButton('Vérifier le pupitre',()=>takeCinemaAction({kind:'program'})));
  return true;
 }
 const r=resolveCinemaHelp(cinemaProgram,{text:txt,npcId:n.id,minute:life.minute,onSite:here,following,preferredFilm:following?cinemaThread.film:null,
  open:here&&cinemaHasStaff()});
 if(!r)return false;
 if(r.status==='directions'){
  if(!isProjectionist(n.id)&&!genresFor(n.id).includes('film')&&!following)return false;
  cinemaThread={npcId:n.id,at:now,film:r.film?.id};
  recordResidentLine(n,txt,'Le film se lance sur place, au Cinéma des lucarnes. Je peux t’indiquer l’entrée.');
  $('#messages').append(actionButton('Rejoindre le cinéma',()=>{closeChat();explore.jumpToPlace('cinema');}));
  return true;
 }
 cinemaThread={npcId:n.id,at:now,film:r.film?.id};
 const knownCase=r.film&&cinemaSurfaceCases.prepare({roomId:explore.room.id,film:r.film.id,requester:n.id,at:Math.floor(life.minute)},['planned','unavailable'].includes(r.status));
 if(!['closed','youtube','unavailable'].includes(r.status))projectionPromises.request({resident:n.id,roomId:explore.room.id,film:r.film?.id,
  minute:Math.floor(life.minute),booking:r.status==='planned'?knownCase:null});
 let line,notice,action={kind:'program'};
 let work=null;
 if((r.delegated||r.status==='unavailable')&&['planned','unavailable'].includes(r.status)){
  work=regisseurWorks.request('projecteur_auto',{film:r.film?.id||'last-tram',npcId:n.id,at:life.minute});
 }
 // A follow-up can report work already in progress without opening a duplicate.
 if(!work&&['planned','unavailable'].includes(r.status))work=regisseurWorks.read('projecteur_auto');
 if(r.status==='ready'||r.status==='shown'){
  action={kind:'film',film:r.film.id};
  const q=normalizePlayerRequest(txt);
  if(knownCase?.stage==='diagnostic')line='Le dossier est toujours ouvert. On n’a pas encore confirmé l’image dans la salle. Le bouton relance l’essai sur le grand écran.';
  else if(n.id==='diego')line='Oui, on est déjà au cinéma. Moi, je présente les photos. Le film « '+r.film.title+' » est disponible au pupitre. Essaie-le sur le grand écran.';
  else if(r.delegated)line='Le pupitre indique que la séance est prête : tu peux lancer « '+r.film.title+' » ici.';
  else if(following&&/\b(?:deja|on est la|on est ici)\b/.test(q))line='Oui, on est déjà dans la salle. Pas besoin de sortir : la projection se lance ici.';
  else if(following&&/\b(?:trouver|comment|ecran)\b/.test(q))line='Le pupitre propose « '+r.film.title+' ».';
  else line='Oui, « '+r.film.title+' » est prêt. La cloche à gauche ou le bouton ci-dessous lance la projection.';
  notice='Projection prête : '+r.film.title+'.';
 }else if(work?.remaining){
  line='Le projecteur automatique est en cours d’installation. Ça prend encore environ '+work.remaining+' minutes de jeu. Tu peux continuer à jouer; la cloche te préviendra.';
  notice='Projecteur automatique · chantier en cours.';
 }else if(r.status==='planned'){
  line='Le pupitre indique que « '+r.film.title+' » est en préparation. La séance est prévue '+cinemaDate(r.start)+'. La cloche t’ouvre le suivi.';
  notice='Projection en préparation · prévue '+cinemaDate(r.start)+'.';
 }else if(r.status==='youtube'){
  action={kind:'youtube'};line='Oui. Ouvre la télé avec le bouton ci-dessous et colle ton lien YouTube.';notice='Écran YouTube disponible.';
 }else if(r.status==='closed'){
  const status=getVenueServiceStatus('cinema',{minute:life.minute,catalog:serviceCatalog});
  line='La salle est fermée en ce moment. '+(status.nextOpeningMinute!=null?'Elle rouvre '+cinemaDate(status.nextOpeningMinute)+'. ':'')+'Tu peux vérifier l’horaire avec la cloche.';
  notice=line;
 }else{
  line=r.reason||'Il n’y a pas de séance disponible pour le moment. Tu peux vérifier le programme avec la cloche.';notice=line;
 }
 if(!following||r.delegated){cityDirector.recordPlayerRequest(n.id,life.minute,!['closed','unavailable'].includes(r.status),
  'God a pris en charge la demande de projection. '+notice);}
 recordResidentLine(n,txt,line);signalCinema(notice,action);
 $('#messages').append(actionButton(cinemaActionLabel(action),()=>takeCinemaAction(action)));
 $('#messages').scrollTop=$('#messages').scrollHeight;
 return true;
}
cinemaCue.onclick=()=>takeCinemaAction(cinemaCueAction);
$('#cinemaClose').onclick=()=>cinemaDialog.close();
cinemaDialog.addEventListener('close',()=>{cleanupMediaURLs();});
function downloadGameMedia(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);}
const retailDialog=$('#playerRetail'),retailSearch=$('#playerRetailSearch'),retailRows=$('#playerRetailRows'),retailStatus=$('#playerRetailStatus');
let retailDisplayDraft=null;
retailDialog.addEventListener('close',()=>{retailDisplayDraft=null;playerShop.clearDisplayPreview();});
let retailVenue=null,retailRevision=-1,retailRenderEpoch=0,retailAvailability='',retailPollAt=-Infinity,shopVisit=null,welcomeVisit=false,lastShopGreeting=-Infinity,lastShopPoll=-Infinity;
function shopTerminalOpen(venue,minute){
 if(venue!=='cantine'&&!Object.hasOwn(PLAYER_SHOP_PRODUCTS,venue))return false;
 return getVenueServiceStatus(venue,{minute,catalog:serviceCatalog,residents:npcs,
  residentLocations:explore.residentLocations()}).venueOpen===true;
}
function shopClerks(venue,minute){
 const s=getVenueServiceStatus(venue,{minute,catalog:serviceCatalog,residents:npcs,residentLocations:explore.residentLocations()});
 return s.venueOpen?s.staffPresentIds.filter(id=>venue!=='boulangerie'||!['bake','flour-receive','flour-order'].includes(life.get(id)?.plan?.foodDuty)):[];
}
function readCafeDishes(){
 const minute=life.minute,actor=life.get('oscar'),dishes={...cafeDishes.view(),counterTurn:cafeDishes.counterTurn(minute)};
 const staffOnShift=actor?.plan?.kind==='work'&&actor.plan.place==='cafe';
 return {...dishes,wait:cafeDishWait(dishes,{paused:life.paused||!worldSession.owned||document.hidden,
  open:cityVenueOpenAt(serviceCatalog,'cafe',minute),staffOnShift,potable:cityWater.view().potable})};
}
function cafeDishPlan(n,base,minute){
 if(n.id!=='oscar'||!cityVenueOpenAt(serviceCatalog,'cafe',minute)||
    !cafeDishes.shouldWash({actor:n,base,busy:!!cafeBrew,water:cityWater.view().potable,minute}))return null;
 return {...base,key:base.key+':cafe-wash',exerciseBaseKey:base.key,foodDuty:'wash',serviceInterior:true,advancesCraft:false,label:'Va laver les tasses sales du Café'};
}
function cafeWashPosition(){
 const n=life.get('oscar');
 if(n?.plan?.foodDuty!=='wash'||!onShiftAt(n,'cafe')||!cityVenueOpenAt(serviceCatalog,'cafe',life.minute))return null;
 if(explore.current?.venueId!=='cafe')return explore.foodStationVisit('oscar','cafe','wash');
 const sink=explore.room?.activityStations.find(s=>s.id==='cafe:10');
 const actor=sink&&explore.visibleResidents().find(a=>a.id==='oscar'&&a.activityStationId===sink.id&&
  a.motionPhase==='active'&&!a.walking&&!a.held&&!a.motionQueued&&Math.hypot(a.x-sink.x,a.z-sink.z)<.28);
 return actor?{id:actor.id,stationId:sink.id}:null;
}
function advanceCafeDishes(seconds){
 const active=started&&worldSession.owned&&!life.paused&&!document.hidden&&cityWater.view().potable>0;
 if(!active||!cafeDishes.view().dirty){cafeDishes.advance({active:false});return;}
 if(cafeDishes.advance({active,atSink:cafeWashPosition(),seconds,minute:life.minute,draw:commit=>cityWater.draw('lavabo',commit)})){
  const minute=Math.floor(life.minute),note='A lavé une tasse sale à l’évier du Café.';
  daybook.recordCafeCupWash(minute,cafeDishes.view().washed);
  lastPhysicalAction.set('oscar',{action:'cafe-wash',minute,note});saveLife();
 }
}
function returnCafeCup(){
 const ok=cafeDishes.giveBack(nearCafeOrder());
 if(ok)saveLife();
 return ok?'Tasse déposée dans le bac de vaisselle.':'Approche du comptoir avec une tasse vide à rendre.';
}
function cafeMachineWorker({actors,stations}=explore.cafeCoffeeScene()){
 const p=stations.find(s=>s.id==='cafe:11');
 return p&&actors.find(n=>n.activityStationId===p.id&&n.motionPhase==='active'&&!n.walking&&!n.held&&!n.motionQueued&&
  Math.hypot(n.x-p.x,n.z-p.z)<.28&&staffedFoodDesk('cafe',n.id)===n.id)?.id;
}
function advanceEchoCafe(dt){
 if(explore.current?.venueId!=='cafe'){echoCafe.hide();return;}
 if(!(dt>0)||!started||!worldSession.owned||life.paused||document.hidden)return;
 echoCafeSeconds+=dt;
 if(echoCafeSeconds<echoCafeNextCheck)return;
 echoCafeNextCheck=echoCafeSeconds+.5;
 const id=cafeMachineWorker(),actor=id&&life.get(id);
 echoCafe.observe({potable:cityWater.view().potable,beans:cafeBeans,
  worker:actor?{id:actor.id,name:actor.name,station:'cafe:11'}:null,
  inCafe:true,active:true,playedSeconds:echoCafeSeconds});
}
function readCafeMachine(){
 if(!started||!worldSession.owned||document.hidden||explore.current?.venueId!=='cafe')return {blocker:'Machine indisponible.',clerk:null,label:'Machine indisponible.'};
 const potable=cityWater.view().potable,beans=cafeBeans,clerk=cafeMachineWorker(),near=nearCafeOrder();
 const blocker=cafeOrderBlocker({near,inBrew:!!cafeBrew,clerk,potable,beans});
 const reason=echoCafe.report({potable,beans,workerId:clerk});
 return {blocker,clerk,label:reason?'Écho · '+reason:blocker||'Machine prête. Café disponible au comptoir.'};
}
function nearCafeOrder(){
 const p=explore.room?.hotspots.find(h=>h.id==='food-register');
 return worldSession.owned&&!life.paused&&!document.hidden&&explore.current?.venueId==='cafe'&&p&&Math.hypot(player.x-p.x,player.z-p.z)<=3.05;
}
function serveCafeCoffee(){
 const {blocker,clerk}=readCafeMachine();
 if(blocker)return {ok:false,message:blocker};
 cafeBrew={clerk,left:2.4};return {ok:true,message:'La tasse est sous le bec. Préparation en cours.'};
}
function cafeGuestAtSeat(a,stations){
 const seat=stations.find(s=>s.id===a.activityStationId&&s.id.startsWith('cafe:')&&s.seatHeight>0);
 return seat&&a.motionPhase==='active'&&!a.walking&&!a.held&&!a.motionQueued&&
  ['sit-drink','sit-eat','sit-social'].includes(a.activityPose)&&Math.hypot(a.x-seat.x,a.z-seat.z)<.28?seat.id:null;
}
function advanceCafeCoffee(dt){
 if(!(dt>0)||!started||!worldSession.owned||document.hidden||life.paused)return;
 if(!cafeBrew){
  // The player only has priority while using the café menu, not from across town.
  if((explore.current?.venueId==='cafe'&&$('dialog[open]'))||
     !cafeBeans||cityWater.view().potable<1||!cafeDishes.canAddDirty())return;
  cafeResidentPoll-=dt;if(cafeResidentPoll>0)return;cafeResidentPoll=.45;
  const scene=explore.cafeCoffeeScene(),clerk=cafeMachineWorker(scene),m=Math.floor(life.minute);
  if(!clerk)return;
  const a=scene.actors.find(a=>a.plan?.key&&cafeGuestAtSeat(a,scene.stations)&&cityDirector.canServeResidentCafe(a.id,clerk,m));
  if(a)cafeBrew={clerk,buyer:a.id,visit:a.plan.key,seat:cafeGuestAtSeat(a,scene.stations),left:5.4};
  return;
 }
 if(cafeBrew.buyer){
  const {buyer,clerk,seat,visit}=cafeBrew,m=Math.floor(life.minute);
  const scene=explore.cafeCoffeeScene(),customer=scene.actors.find(n=>n.id===buyer);
  if(customer?.plan?.key!==visit||cafeGuestAtSeat(customer,scene.stations)!==seat||
     cafeMachineWorker(scene)!==clerk||!cityDirector.canServeResidentCafe(buyer,clerk,m)){cafeBrew=null;return;}
  cafeBrew.left-=dt;if(cafeBrew.left>1e-6)return;
  cafeBrew=null;
  if(!commitSeatedCafeCoffee({water:cityWater,dishes:cafeDishes,beans:cafeBeans,settle:()=>cityDirector.settleResidentCafe(buyer,clerk,m,life.minute)}))return;
  cafeBeans--;cafeDishes.resumeAfterSale(m);
  daybook.record({npcId:buyer,minute:m,kind:'action',place:'cafe',detail:'Boit le café acheté au Café des Aurores et rend la tasse vide.',eventId:'cafe-tasse:'+buyer+':'+Math.floor(m/1440)});
  saveLife();return;
 }
 if(!nearCafeOrder()||cafeMachineWorker()!==cafeBrew.clerk){
  cafeBrew=null;toast('Préparation arrêtée. Rien n’a été débité.');return;
 }
 cafeBrew.left-=dt;if(cafeBrew.left>1e-6)return;
 const {clerk}=cafeBrew; cafeBrew=null;
 const cup=SURVIVAL_PRODUCTS.find(p=>p.id==='cafe_aurora'),minute=Math.floor(life.minute);
 const ok=cafeBeans>0&&cityWater.draw('cafe',()=>explore.buyRetailItem(cup.id,1,cup.price,()=>cityDirector.settleRetailSale({
  venue:'cafe',clerk,minute,quantity:1,total:cup.price,name:cup.name
 })));
 if(ok){cafeBeans--;cafeDishes.resumeAfterSale(life.minute);soundscape.cue('cash');saveLife();}
 const message=ok?'Café ajouté à ton inventaire. Une dose de grains et une unité d’eau utilisées.':'Tasse non remise. Rien n’a été débité.';
 toast(message);if($('dialog[open]')?.id==='exploration')explore.openShop(message);
}
function drawCafeMachine(){
 const sx=-1.21,sz=-3.4,m=[.37,.47,.51],bottom=[.10,.17,.20];
 box(sx,1.118,sz,.67,.09,.48,bottom,8);
 for(const side of [-1,1]){
  box(sx+side*.316,1.165,sz,.038,.08,.49,m,12);
  box(sx,1.165,sz+side*.223,.65,.08,.038,m,12);
 }
 cylinder(sx-.19,1.269,sz,.023,.245,m,13,8);
 box(sx-.11,1.38,sz,.20,.038,.047,m,13);
 if(cafeDishes.view().working&&cityWater.view().potable>0){
  cylinder(sx+.06,1.225,sz,.056,.103,[.72,.78,.83],10,10);
  if(!reducedMotion)cylinder(sx-.026,1.315,sz,.010,.095,[.58,.85,.98],7,6);
 }
 const x=1.78,z=-2.65,metal=[.20,.30,.33],light=[.42,.91,.77];
 box(x,1.198,z,.64,.096,.81,metal,14);
 box(x+.18,1.45,z,.28,.49,.78,metal,19);
 box(x,1.68,z,.64,.11,.78,metal,20);
 box(x-.27,1.69,z+.19,.12,.034,.24,light,1.2);
 cylinder(x-.19,1.59,z,.058,.13,metal,18,8);
 if(cafeBrew){
  const brown=[.47,.24,.11];
  cylinder(x-.19,1.264,z,.10,.127,[.54,.67,.66],12,12);
  cylinder(x-.19,1.423,z,.014,.235,brown,6,6);
  cylinder(x-.19,1.327,z,.08,.006,brown,4,8);
 }
}
function roofFruitReceiver(){
 const till=explore.room?.hotspots.find(p=>p.id==='roof-fruit-receipt');
 if(!worldSession.owned||life.paused||document.hidden||explore.current?.venueId!=='cantine'||!till||
  Math.hypot(player.x-till.x,player.z-till.z)>1.75)return null;
 return explore.visibleResidents().find(n=>n.motionPhase==='active'&&!n.walking&&Math.hypot(n.x-till.x,n.z-till.z)<3.45&&
  staffedFoodDesk('cantine',n.id)===n.id)?.id??null;
}
function offerRoofFruit(ingredient='fruit_toit'){
 if(!['fruit_toit','baie_azur'].includes(ingredient))return null;
 const clerkId=roofFruitReceiver();
 if(!clerkId)return null;
 const lot=foodChain.receiveRoofFruit({minute:Math.floor(life.minute),clerkId,atCounter:true,ingredient,take:()=>explore.moveBagItem(ingredient,-1)});
 if(lot){if(ingredient==='fruit_toit')equipment.receiveIngredient(lot);saveLife();}return lot;
}
function purchaseGardenMeal(id){
 const till=explore.room?.hotspots.find(s=>s.id==='food-register');
 if(!worldSession.owned||life.paused||document.hidden||explore.current?.venueId!=='cantine'||!till||Math.hypot(player.x-till.x,player.z-till.z)>3.05)return null;
 const minute=Math.floor(life.minute), product=SURVIVAL_PRODUCTS.find(x=>x.id===cantineMealId(id));
 if(!product)return null;
 const portion=foodChain.menu(minute).portions.find(x=>x.id===id),name=portion?.recipe?.name||product.name;
 const lot=foodChain.purchase({id,minute,clerkId:'echo',settle:()=>explore.buyRetailItem(product.id,1,product.price,
  ()=>cityDirector.settleRetailSale({venue:'cantine',clerk:'echo',minute,quantity:1,total:product.price,name}))});
 if(lot){soundscape.cue('cash');saveLife();}
 return lot;
}
function atRetailCounter(venue){
 const p=explore.room?.hotspots.find(s=>s.kind==='checkout');
 return Boolean(!life.paused&&explore.current?.venueId===venue&&p&&Math.hypot(player.x-p.x,player.z-p.z)<=3.05);
}
function electronicSkateStage(){
 return skateSupplyStage({stock:cityDirector.skateStock(),projects:inventions.overview().projects,
  shipment:supply.report('skate_import'),inRetailCatalogue:playerShop.catalogue('electronique').some(row=>row.id==='skate_planche')});
}
function inspectSkateSupply(){
 if(!worldSession.owned||!atRetailCounter('electronique')||!shopClerks('electronique',life.minute).length)return null;
 const stage=electronicSkateStage();
 if(stage?.status==='missing'&&!godWorkshop.list().some(r=>r.kind==='machine'&&r.target==='stock:skate_planche')){
  if(godWorkshop.record({kind:'machine',target:'stock:skate_planche',venue:'electronique',reason:'missing_inventory_item',minute:Math.floor(life.minute)}))saveLife();
 }
 return stage;
}
function openRetail(venue,q=''){
 if(explore.current?.venueId!==venue||!Object.hasOwn(PLAYER_SHOP_PRODUCTS,venue))return false;
 closeChat();keys={};joy={x:0,y:0};retailDisplayDraft=null;playerShop.clearDisplayPreview();retailVenue=venue;retailSearch.value=q;retailStatus.textContent='';
 if(!retailDialog.open)retailDialog.showModal();renderRetail();return true;
}
function retailRestockHint(row,venue){
 if(row.stock>0)return '';
 const order=row.order;
 if(order?.state==='ordered'){
  if(row.atReceivingPost)return 'Caisse à la réception · pas encore en rayon';
  if(order.freight)return order.freight.pickedAt===null?(order.freight.reserved?'Attend le livreur au dépôt':'Attend la réservation du grossiste'):
   !order.freight.moved?'Caisse ramassée au dépôt':'En livraison · heure de réception non confirmée';
  return order.remaining>0?'Au plus tôt dans '+order.remaining+' min en jeu · réception à confirmer':'Attend la réception au magasin';
 }
 if(order?.state==='requested')return order.source==='store'?'Réassort demandé':'Demande notée · heure non confirmée';
 if(row.restock!=='oven')return 'Aucune arrivée confirmée';
 const oven=bakeryOven.view(),b=oven.batch,n=life.get('leon');
 if(b&&b.left>0){
  const now=Math.floor(life.minute);
  const stillOpen=cityVenueOpenAt(serviceCatalog,venue,now)===true&&cityVenueOpenAt(serviceCatalog,venue,now+b.left)===true;
  // Remaining shop hours are not proof that this baker can stay at the oven.
  const ownShift=serviceCatalog[venue]?.roster?.find(worker=>worker.npcId===n?.id)?.blocks?.some(block=>{
   const worked=((now-block.start)%1440+1440)%1440;
   return worked+b.left<block.duration;
  });
  return !life.paused&&!document.hidden&&worldSession.owned&&stillOpen&&ownShift&&n?.plan?.foodDuty==='bake'&&onShiftAt(n,venue)&&
   explore.foodStationVisit(n.id,venue,'bake')?'Environ '+b.left+' min de cuisson en jeu':'Fournée en attente · heure non confirmée';
 }
 if(b)return 'Attend la mise en rayon';
 if(!oven.flour)return 'Attend la farine';
 if(cityWater.view().potable<1)return 'Attend de l’eau potable';
 return 'Prochaine fournée non commencée';
}
function retailCounterState(venue){
 const near=atRetailCounter(venue),clerks=shopClerks(venue,life.minute),terminal=worldSession.owned&&!document.hidden&&shopTerminalOpen(venue,life.minute);
 const hints=playerShop.catalogue(venue,retailSearch.value).filter(row=>row.stock===0).map(row=>[row.id,retailRestockHint(row,venue)]);
 return {near,clerks,terminal,key:JSON.stringify([venue,near,terminal,clerks,hints])};
}
function refreshRetailAvailability(){
 if(!retailDialog.open)return;
 if(retailRevision!==playerShop.revision){renderRetail();return;}
 const now=performance.now();
 if(now-retailPollAt<350)return;
 retailPollAt=now;
 // Shift boundaries and a blocked counter can change between sales without
 // any shop revision. Redraw only on a meaningful change to the controls.
 if(retailAvailability!==retailCounterState(retailVenue).key)renderRetail();
}
function renderRetail(){
 if(!retailDialog.open)return;
 const epoch=++retailRenderEpoch,venue=retailVenue;
 const {near,clerks,key,terminal}=retailCounterState(venue),clerk=clerks[0];
 retailAvailability=key;retailPollAt=performance.now();
 $('#playerRetailTitle').textContent='Terminal d’achat Écho · '+placeNameLife(retailVenue);
 $('#playerRetailWallet').textContent='Porte-monnaie : '+explore.survivalView.credits+' crédits fictifs. '+(!near?'Approche du terminal vert pour payer.':terminal?'Libre-service ouvert. L’article payé va directement dans ton inventaire.':'Le magasin est fermé pour le moment.');
 const rows=playerShop.catalogue(retailVenue,retailSearch.value);
 retailRows.replaceChildren();
 if(!rows.length)retailRows.append(textEl('p','Aucun article ne correspond à cette recherche.'));
 const receipt=playerShop.latestReceipt(venue);
 if(receipt){
  const card=textEl('article','','phone-row');
  card.append(textEl('strong','Dernier reçu de cette caisse · nº '+receipt.id),
   textEl('p',receipt.quantity+' × '+receipt.name+' · '+receipt.total+' cr.'+
    (receipt.balanceBefore===undefined?'':' · Solde : '+receipt.balanceBefore+' → '+receipt.balanceAfter+' cr.')));
  retailRows.append(card);
 }
 const checkout=playerShop.checkoutConfirmation();
 function transact(row,order){
  if(!retailDialog.open||epoch!==retailRenderEpoch||venue!==retailVenue)return;
  const live=retailCounterState(venue),current=order?live.clerks[0]:live.terminal?'echo':null;
  if(!live.near||!current){retailStatus.textContent=order?'Un membre du personnel doit être disponible pour noter la demande.':'Reviens au terminal d’Écho quand le magasin est ouvert.';return;}
  ++retailRenderEpoch; // Retire the displayed purchase controls before settlement.
  const details={venue,item:row.id,clerk:current,minute:wardrobeClock()};
  const before=explore.survivalView.credits;
  const r=order?playerShop.request(details):playerShop.buy({...details,confirmation:checkout});
  retailStatus.textContent=r.ok?(order?'La demande a été notée. La caisse te textera si la livraison arrive.':row.name+' est dans ton sac. '+r.total+' crédits fictifs payés. Solde : '+before+' → '+explore.survivalView.credits+' cr.'):({payment:'Pas assez de crédits ou plus de place dans ton sac.',stock:'Stock épuisé.',counter:'La caisse n’est pas disponible.',stale:'La caisse a changé. Vérifie l’article et confirme de nouveau.',stocked:'L’article est déjà en rayon.',limit:'La boutique ne peut pas ouvrir une autre commande.'})[r.reason]||'Cet article n’est pas disponible.';
  renderRetail();
 }
 for(const row of rows){
  const card=textEl('article','','phone-row'),status=row.stock>0?row.stock+' en rayon':'Épuisé';
  card.append(textEl('strong',row.name),textEl('p',row.category+' · '+row.price+' cr. · '+status));
  const hint=retailRestockHint(row,venue);
  if(hint)card.append(textEl('small',hint,'muted'));
  if(row.stock>0){const buy=actionButton('Payer '+row.price+' cr. · '+row.name,()=>transact(row,false));buy.disabled=!near||!terminal;card.append(buy);}
  else if(row.canOrder){const ask=actionButton('Demander une commande · '+row.name,()=>transact(row,true));ask.disabled=!near||!clerk;card.append(ask);}
  retailRows.append(card);
 }
 if(venue==='electronique'){
  const card=textEl('article','','phone-row');
  card.append(textEl('strong','Deux lampes d’exposition'),textEl('p','Même modèle, deux exemplaires. Aperçu réversible, sans achat.'));
  const active=()=>retailDialog.open&&epoch===retailRenderEpoch&&retailVenue===venue&&worldSession.owned&&!life.paused&&atRetailCounter(venue);
  for(const copy of playerShop.displayCopies(retailDisplayDraft)){
   const group=textEl('div','');
   const shade=DISPLAY_LAMP_TONES[copy.tone],label=textEl('p',copy.label+' · '+shade.label);
   label.style.borderLeft='1rem solid rgb('+shade.rgb.map(v=>Math.round(v*255)).join(',')+')';
   label.style.paddingLeft='.5rem';
   group.append(label);
   for(const [tone,style] of Object.entries(DISPLAY_LAMP_TONES)){
    if(tone===copy.tone)continue;
    const preview=actionButton('Essayer '+style.label.toLocaleLowerCase('fr-CA')+' · '+copy.label,()=>{
     if(!active()||!shopClerks(venue,life.minute).length)return;
     const draft=playerShop.previewDisplay(copy.id,tone);
     if(!draft){if(retailDisplayDraft?.id!==copy.id)return;playerShop.clearDisplayPreview();}
     retailDisplayDraft=draft;renderRetail();
    });
    preview.disabled=!near||!clerk;group.append(preview);
   }
   if(retailDisplayDraft?.id===copy.id){
    const draft=retailDisplayDraft;
    group.append(actionButton('Confirmer la finition · '+copy.label,()=>{
     if(!active()||retailDisplayDraft!==draft)return;
     const staff=shopClerks(venue,life.minute)[0];
     if(!staff||!playerShop.confirmDisplay(draft,{clerk:staff,minute:wardrobeClock()}))return;
     retailDisplayDraft=null;retailStatus.textContent=copy.label+' : finition confirmée, sans débit.';saveLife();renderRetail();
    }),actionButton('Annuler l’aperçu',()=>{
     if(retailDisplayDraft!==draft)return;
     retailDisplayDraft=null;playerShop.clearDisplayPreview();renderRetail();
    }));
   }
   card.append(group);
  }
  retailRows.append(card);
  const track=textEl('article','','phone-row');
  const read=actionButton('Vérifier la planche à assistance',()=>{
   if(!active())return;
   const s=inspectSkateSupply();
   retailStatus.textContent=s?.label||'Le personnel doit vérifier le stock au comptoir.';
  });
  read.disabled=!near||!clerk;track.append(textEl('strong','Suivi de fabrication et de livraison'),read);retailRows.append(track);
 }
 if(retailVenue==='vetements'){
  const p=renovation.paintStatus(),current=p?.tone?PAINTS[p.tone]:null;
  const card=textEl('article','','phone-row');
  card.append(textEl('strong','Le mur et la devanture du Vestiaire'),
   textEl('p',p?.phase==='finished'?'Repeints en '+current.label+'.':p?.phase==='build'?'Travaux en cours · '+current.label+'.':'Zara cherche une nouvelle teinte. Les trois coûtent 16 cr. et deux unités de peinture, à sa charge. Tu peux lui donner ton avis quand elle tient la caisse.'));
  if(!['build','finished'].includes(p?.phase))for(const [tone,palette] of Object.entries(PAINTS)){
   const ask=actionButton('Suggérer '+palette.label,()=>{
    if(!atRetailCounter('vetements')||!shopClerks('vetements',life.minute).includes('zara'))return;
    const r=renovation.choosePaint({requester:'player',adoptedBy:'zara',tone,minute:life.minute});
    retailStatus.textContent=r.ok?'Zara retient '+palette.label+'. Les travaux restent à autoriser.':'Ce projet ne peut plus changer de teinte.';
    saveLife();renderRetail();
   });ask.disabled=!near||!clerks.includes('zara');card.append(ask);
  }
  retailRows.append(card);
 }
 retailRevision=playerShop.revision;
}
retailSearch.oninput=renderRetail;
$('#playerRetailClose').onclick=()=>retailDialog.close();
function vestiairePaintIntent(n,txt,q){
 if(!/repein|peintur|recolor/.test(q)||!/(?:vestiaire|devanture|mur|boutique)/.test(q))return false;
 if(n.id!=='zara'){
  const tone=Object.keys(PAINTS).find(id=>q.includes(id));
  if(tone)renovation.choosePaint({requester:'player',tone,minute:life.minute});
  saveLife();recordResidentLine(n,txt,'C’est Zara qui décide de la peinture du Vestiaire. Moi, je ne peux pas autoriser les travaux.');return true;
 }
 const p=renovation.paintStatus();
 if(p?.phase==='finished'){recordResidentLine(n,txt,'C’est fait. J’ai choisi '+PAINTS[p.tone].label.toLowerCase()+' pour le mur du fond et la devanture.');return true;}
 if(p?.phase==='build'){recordResidentLine(n,txt,'La teinte est arrêtée, je termine les travaux pendant mes quarts.');return true;}
 if(!atRetailCounter('vetements')||!shopClerks('vetements',life.minute).includes('zara')){
  recordResidentLine(n,txt,'Passe me voir à la caisse du Vestiaire pendant mon quart. Je te montrerai les couleurs.');return true;
 }
 recordResidentLine(n,txt,'Mon mur du fond manque de lumière. J’hésite entre trois couleurs pour le mur et la devanture. Je veux bien ton avis.');
 for(const [tone,palette] of Object.entries(PAINTS))$('#messages').append(actionButton('Suggérer '+palette.label,()=>{
  if(!atRetailCounter('vetements')||!shopClerks('vetements',life.minute).includes('zara'))return toast('Zara doit être en personne à la caisse pour discuter de la peinture.');
  const r=renovation.choosePaint({requester:'player',adoptedBy:'zara',tone,minute:life.minute});
  saveLife();toast(r.ok?'Zara retient '+palette.label+'. Les travaux restent à autoriser.':'Ce projet ne peut plus changer de teinte.');
 }));
 return true;
}
function retailIntent(n,txt,q){
 const place=explore.current?.venueId;
 if(place!=='epicerie'&&findShopProduct('epicerie',q)?.id==='banane'&&/\b(?:envie|veux|voudrais|acheter|acheterais|commander|ou trouver|bananes? ou)\b/.test(q)){
  recordResidentLine(n,txt,'Demande à la caisse de l’épicerie. S’il n’y en a pas en rayon, la personne de service regarde d’abord la récolte du Jardin, puis ce qui peut venir de Val-des-Serres.');
  $('#messages').append(actionButton('Rejoindre l’épicerie',()=>{closeChat();explore.jumpToPlace('epicerie');}));return true;
 }
 if(place==='bar'&&/\b(?:verre|ferment|boisson)\b/.test(q)&&/(?:veux|prendr|commande|donne|servir|aimerais)/.test(q)){
  if(n.plan?.kind!=='work'||n.plan.place!=='bar'){
   recordResidentLine(n,txt,'Je ne suis pas de service. Si tu vas au comptoir, la personne de garde pourra te servir.');return true;
  }
  recordResidentLine(n,txt,'Oui. Si tu veux un ferment, on le règle au comptoir; je te le prépare devant toi.');
  $('#messages').append(actionButton('Commander au bar',()=>{
   closeChat();const r=explore.orderBarFerment();toast(r.message);
  }));return true;
 }
 if(!Object.hasOwn(PLAYER_SHOP_PRODUCTS,place)||!/(?:avez|avez-vous|aurais|vous avez|commander|achet|en stock|vous reste|tu as|je veux)/.test(q))return false;
 const product=findShopProduct(place,q);if(!product)return false;
 if(n.plan?.kind!=='work'||n.plan.place!==place){
   recordResidentLine(n,txt,'Je ne tiens pas la caisse. La personne de service peut vérifier ce qu’il reste.');return true;
 }
 const row=playerShop.catalogue(place,product.id).find(p=>p.id===product.id);
 let line;
 if(row?.stock)line='Oui, il m’en reste. Tu peux choisir l’article et le régler à la caisse.';
 else if(row?.order)line='C’est déjà demandé. On te fait signe par texto quand ça arrive.';
 else if(row?.restock==='oven')line='Il n’y a plus de pain en rayon. '+retailRestockHint(row,place)+'.';
 else if(product.id==='banane'&&atRetailCounter(place)&&/\b(?:commande|commander|fais venir|faire venir|acheter pour la prochaine fois)\b/.test(q)){
  const r=playerShop.request({venue:place,item:product.id,clerk:n.id,minute:wardrobeClock()});
  line=r.ok?'J’ai noté la demande. Je vérifie d’abord la récolte du Jardin. S’il n’y en a pas, je regarde chez le fournisseur de Val-des-Serres. On te texte quand on sait; tu n’as rien payé.':
   'La caisse ne peut pas enregistrer la demande maintenant. Vérifie qui est de service.';
 }else line='Je n’en ai plus. Je peux vérifier avec le fournisseur; demande la commande à la caisse.';
 recordResidentLine(n,txt,line);
 if(row)$('#messages').append(actionButton('Voir à la caisse · '+row.name,()=>openRetail(place,product.id)));
 return true;
}
const vendorHello={
 epicerie:'Salut! Les produits frais sont de ce côté. Si tu cherches quelque chose qu’on n’a plus, dis-moi.',
 boulangerie:'Salut! Le pain du jour est juste derrière moi.',
 marche:'Bienvenue. Tu peux regarder les articles, je reste près de la caisse.',
 vetements:'Salut! Tu peux regarder les manteaux et les foulards. Fais-moi signe si une pièce t’intéresse.',
 electronique:'Salut! Tu cherches une pièce ou tu viens voir ce qu’on a rentré?',
 bar:'Salut. Installe-toi au comptoir si tu veux un verre.'
};
function maybeShopGreeting(enabled){
 const place=explore.current?.venueId??null;if(place!==shopVisit){shopVisit=place;welcomeVisit=false;}
 if(!enabled||life.paused||chatNpc||!vendorHello[place]||welcomeVisit||performance.now()-lastShopGreeting<3500)return;
 if(performance.now()-lastShopPoll<350)return;lastShopPoll=performance.now();
 const ids=shopClerks(place,life.minute);
 const n=renderNpcs.find(a=>ids.includes(a.id)&&!a.held&&!a.walking&&Math.hypot(player.x-a.x,player.z-a.z)<3.15);
 if(n){welcomeVisit=true;lastShopGreeting=performance.now();if(Math.random()<.86)openChat(n,vendorHello[place],{brief:true});}
}
function echoTextReply(text){
 const topic=echoTopic(text),water=cityWater.view();
 if(topic==='home'){
  if(/^\s*(?:salut|allo|allô|bonjour|hey|coucou)[!.?\s]*$/i.test(text))return 'Salut Cindy. Oui, c’est Écho. Tu peux m’écrire d’ici.';
  return 'Je n’ai pas encore de réponse à ça. Par texto, je peux vérifier l’eau, le Café ou les repas de la Cantine.';
 }
 const state=id=>getVenueServiceStatus(id,{minute:life.minute,catalog:serviceCatalog,residents:npcs,residentLocations:explore.residentLocations({includeCantineWorkers:id==='cantine'})});
 const cafe=state('cafe');
 const review=topic==='water'?echoLiaison.consultWater(water):null;
 return echoReply(topic,{water,waterReview:review,coffee:{open:cafe.venueOpen,beans:cafeBeans},
  cantine:{...foodChain?.menu(life.minute),open:shopTerminalOpen('cantine',life.minute)},venue:null}).message;
}
function textReply({npcId,text}){
 if(npcId==='echo')return echoTextReply(text);
 const n=life.get(npcId),q=normalizePlayerRequest(text);
 if(!n)return null;
 if(npcOverseerReference(text))return npcUnknownReference(n.id);
 const address=localWhereabouts(n,text);if(address)return address.text;
 const words=q.replace(/[-‐‑’',]/g,' ').replace(/\s+/g,' ');
 // A plan is not an observation, and mentioning food is not a stock query.
 const asksStock=/\b(?:en stock|en rayon|disponible|acheter|commander|il (?:en )?reste|reste t il|il y a|y a t il)\b/.test(words)||
  /\b(?:as tu|avez vous|vous avez|t as) (?:du|des|de la|de l|encore)\b/.test(words);
 if(asksStock){
  const at=residentPresence(n),actual=at.kind==='room'?at.loc?.venueId:null;
  const here=findShopProduct(actual,q),planned=n.plan?.place,there=findShopProduct(planned,q);
  if(here){
   if(!shopTerminalOpen(actual,life.minute))return 'La boutique est fermée pour le moment.';
   if(playerShop.isStocked(actual,here.id))return 'Il en reste en rayon. Le terminal est ouvert.';
   return here.id==='pain'&&actual==='boulangerie'?'Il ne reste plus de pain en rayon.':'Le rayon est vide pour cet article.';
  }
  if(there)return 'Je ne suis pas sur place, je ne peux pas vérifier le rayon.';
 }
 // « À demain » ou l’heure d’une séance n’est pas une demande de rappel.
 const asksMeeting=/\b(?:on se|se) (?:retrouve|voit|rejoint) (?:ou|quand|a quelle heure)\b/.test(words)||
  /\b(?:rappelle moi|confirme moi|c est quand|quand est|a quelle heure est|ou est) (?:le |ce |notre )?rendez vous\b/.test(words)||
  /\b(?:le|notre) rendez vous (?:c est|est) (?:ou|quand|a quelle heure)\b/.test(words)||
  /\bon se (?:retrouve|voit|rejoint) (?:demain|aujourd hui)\s*\?$/.test(words);
 if(asksMeeting){
  const row=cityRequests.meetings().find(x=>x.npc===npcId&&['planned','waiting'].includes(x.status));
  if(row)return 'On a déjà noté '+placeNameLife(row.venue)+', '+cinemaDate(row.at)+'.';
 }
 const direction=localDirection(n,text);if(direction)return direction.text;
 const referral=localReferral(n,text);if(referral)return referral.text;
 return undefined;
}
function refreshTextBadge(){
 const b=phoneDialog.querySelector('[data-phone-tab="texts"] span');if(b)b.textContent='Textos'+(cityTexts.unread()?' · '+cityTexts.unread():'');
}
const phoneTextDrafts=new Map();
let phoneDictation;
function housingVisitNotice(label){return 'La visite de '+label+' est autorisée pour une journée du jeu. L’adresse et la clé de visite sont à la Régie.';}
function housingOfferFromText(m){
 if(m?.from!=='npc'||m.kind!=='appointment')return null;
 const log=civicOffices.journal();
 return PLAYER_HOME_UNITS.find(u=>m.text===housingVisitNotice(u.label)&&
  log.some(r=>r.type==='visit'&&r.target===u.id&&r.actor===m.npcId&&r.minute<=m.minute))?.id||null;
}
function leaveEchoDoorbell(id,text){
 if(!started||!worldSession.owned||life.paused||document.hidden)return {ok:false};
 return cityTexts.leaveDoorbell({npcId:id,text,minute:wardrobeClock(),atBell:true});
}
function echoDoorbellReadAtHome(id){
 const n=life.get(id),loc=n&&residentPresence(n);
 return (loc?.kind==='private'&&loc.ownHome===true||loc?.kind==='room'&&loc.loc?.type==='apartment'&&loc.loc.residentId===id)&&phoneAvailability(id)==='available';
}
function renderCityTexts(id){
 refreshTextBadge();
 const contacts=cityPhone.contacts(),threads=cityTexts.threads();
 if(!id){
  const intro=textEl('div','','firmament-top');
  intro.append(textEl('p','Messagerie fictive d’Aurora. Aucun vrai numéro n’est utilisé.','muted'),
   actionButton('Ouvrir Firmament',()=>openCityPhone('firmament')));
  phoneContent.append(intro);
  for(const npc of [...new Set(['echo',...contacts.map(c=>c.npcId),...threads.map(c=>c.npcId)])]){
   const row=threads.find(t=>t.npcId===npc);
   phoneContent.append(actionButton(npcName(npc)+(row?.unread?' · '+row.unread+' non lu(s)':''),()=>openCityPhone('texts',npc)));
  }
  if(!contacts.length&&!threads.length)phoneContent.append(textEl('p','Échangez vos numéros avec un habitant pour lui écrire. Les commandes et rendez-vous peuvent envoyer leurs propres avis.'));
  return;
 }
 cityTexts.markRead(id);refreshTextBadge();saveLife();
 phoneContent.append(actionButton('Toutes les conversations',()=>openCityPhone('texts')),textEl('h3',npcName(id)+(contacts.some(c=>c.npcId===id)?' · '+cityTextNumber(id):'')));
 for(const m of cityTexts.thread(id)){
  phoneContent.append(textEl('p',formatWorldTime(m.minute)+' · '+(m.from==='player'?'Toi':npcName(id))+(m.kind==='doorbell'?' · Sonnette':'')+' : '+m.text,'phone-text '+m.from));
  const offer=housingOfferFromText(m);
  if(offer)phoneContent.append(actionButton('Ouvrir cette offre de logement',()=>{
   phoneDialog.close();civicHousingSpotlight=offer;openPlayerHousing();
  }));
 }
 const canSend=id==='echo'||contacts.some(c=>c.npcId===id);
 if(id!=='echo')refreshMediaMail=attachLocalMediaThread(phoneContent,{mail:cityMediaMail,npcId:id,minute:wardrobeClock,canSend,label:npcName(id),onDispose:stop=>{disposeMediaMail=stop;}});
 if(!canSend)return;
 const form=document.createElement('form'),entry=document.createElement('input'),send=textEl('button','Envoyer un texto','hint-button');
 entry.id='phoneTextInput';entry.maxLength=280;entry.value=phoneTextDrafts.get(id)||'';const recordDraft=v=>phoneTextDrafts.set(id,v);entry.oninput=()=>recordDraft(entry.value);entry.placeholder='Ton message…';entry.setAttribute('aria-label','Ton texto');send.type='submit';
 form.append(entry,send);form.onsubmit=e=>{
  e.preventDefault();
  if(!phoneDialog.open||phoneTab!=='texts'||phoneFocus!==id||!form.isConnected||!started||!worldSession.owned||life.paused||document.hidden)return;
  const r=cityTexts.send({npcId:id,text:entry.value,minute:wardrobeClock()});
  if(r.ok){phoneTextDrafts.delete(id);renderPhone();}else $('#phoneStatus').textContent=r.reason==='invalid-text'?'Écris un message court, sans données privées.':'Tu as déjà plusieurs messages en attente.';
 };phoneContent.append(form);
 if(id==='echo'){
  const status=textEl('p',echoDeepModel?'Réponses locales par défaut. Le gros modèle est facultatif.':'Les textos d’Écho fonctionnent sans OpenAI.','muted');
  status.setAttribute('role','status');
  if(echoDeepModel)phoneContent.append(actionButton('Réponse approfondie avec OpenAI',async()=>{
   const visible=()=>phoneDialog.open&&phoneTab==='texts'&&phoneFocus==='echo'&&form.isConnected&&started&&worldSession.owned&&!life.paused&&!document.hidden;
   if(!visible()||echoDeepInFlight||!entry.value.trim())return;
   const question=entry.value.trim();
   if(containsObviousSecret(question)||npcOverseerReference(question)){status.textContent='Retire les données privées avant l’envoi.';return;}
   const allowed=()=>visible()&&!qaMode&&!!echoDeepModel&&$('#gameUseOpenAI')?.checked&&!providerSpendGate.status('dialogue');
   if(!allowed()){status.textContent='Le gros modèle est désactivé. Tu peux envoyer un texto local.';return;}
   echoDeepInFlight=true;
   status.textContent='Analyse en cours avec OpenAI…';
   try{
    if(!await apiBudget.take(false,allowed)||!allowed()){status.textContent='Analyse non envoyée.';return;}
    const response=await fetch('/api/echo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question}),
     signal:AbortSignal.timeout(10000)});
    noteProviderUsage('dialogue',response);
    if(!visible())return;
    const result=await response.json();
    if(!response.ok||!cityTexts.recordEchoDeep({text:question,answer:result.answer,minute:wardrobeClock()})){
     status.textContent='Analyse indisponible. Ton brouillon est encore là; tu peux l’envoyer localement.';return;
    }
    if(entry.value.trim()===question)phoneTextDrafts.delete('echo');
    else recordDraft(entry.value);
    renderPhone();
   }catch{if(visible())status.textContent='Analyse interrompue. Ton brouillon est conservé.';}
   finally{echoDeepInFlight=false;}
  },'hint-button'));
  phoneContent.append(status);
 }
 phoneDictation=attachDictation(entry,form,{visible:()=>phoneDialog.open&&!document.hidden&&form.isConnected,signalInput:recordDraft});
}
const pocketServices=Object.freeze({
 people:['Habitants','Retrouver quelqu’un, son activité ou ses projets.','cityPeopleButton','cityPeople'],
 stories:['Histoires du quartier','Relire les indices et les lieux à explorer.','cityStoriesButton','cityStories'],
 observer:['Observatoire','Parcourir les conversations et les archives.','cityObserverButton','cityObserver'],
 jobs:['Recrutement','Voir les postes et suivre ta candidature.','civicJobsButton','civicJobs'],
 housing:['Logements','Comparer les offres et retrouver une visite.','playerHousingButton','playerHousing'],
 economy:['Finances de la ville','Caisse et mouvements de la ville.','cityEconomyButton','cityEconomy'],
 god:['God','Décisions, chantiers et changements dans la ville.','directorButton','cityDirector'],
 angels:['Angels','Qui suit chaque dossier et ce qui a été vérifié.','agentsButton','agentsDialog']
});
function openPocketService(id,returnTab='network'){
 if(!Object.hasOwn(pocketServices,id))return;
 const [,,buttonId,dialogId]=pocketServices[id];
 phoneDialog.close();$('#'+buttonId).click();
 const target=$('#'+dialogId);if(!target.open)return;
 let back=target.querySelector('.pocket-return');
 if(!back){
  back=actionButton('Retour au téléphone',()=>{},'hint-button pocket-return');
  target.prepend(back);
 }
 back.textContent=returnTab==='firmament'?'Retour à Firmament':'Retour au téléphone';
 back.onclick=()=>{target.close();openCityPhone(returnTab);};
}
function renderPocketNetwork(){
 phoneContent.append(textEl('p','Le répertoire d’Aurora, dans le jeu. Pas de site Web externe.','muted'));
 const directory=textEl('div','','pocket-directory');
 for(const [id,[label,description]] of Object.entries(pocketServices)){
  if(id==='god'||id==='angels'||id==='economy')continue;
  const card=actionButton('',()=>openPocketService(id),'pocket-link');
  card.append(textEl('strong',label),textEl('small',description));
  directory.append(card);
 }
 phoneContent.append(directory);
}
function renderPlayerFinance(){
 const wallet=explore.survivalView.credits,account=playerFinance.balance;
 const card=textEl('section','','management-snapshot purse-summary');
 card.setAttribute('aria-label','Tes crédits fictifs');
 card.append(textEl('strong',(wallet+account)+' cr. au total'),textEl('p','Portefeuille : '+wallet+' cr. · Compte : '+account+' cr.'));
 const note=textEl('p','Dépôts et retraits déplacent tes crédits, sans frais. Aucun argent réel.','muted');
 const form=document.createElement('form'),amount=document.createElement('input');
 amount.type='number';amount.min='1';amount.max='9999';amount.step='1';amount.inputMode='numeric';amount.required=true;
 const caption=textEl('label','Montant en crédits');caption.append(amount);
 const buttons=textEl('div','','management-actions'),confirmation=textEl('div','','management-more');
 confirmation.hidden=true;
 const able=()=>started&&worldSession.owned&&!life.paused&&!document.hidden;
 function prepare(kind){
  if(!able()){$('#phoneStatus').textContent='Reprends ta partie pour faire un dépôt ou un retrait.';return;}
  const value=Number(amount.value),label=kind==='deposit'?'le dépôt':'le retrait';
  if(!Number.isInteger(value)||value<1||value>9999){amount.reportValidity();return;}
  const walletAtOffer=explore.survivalView.credits,next=playerFinance.next;
  confirmation.hidden=false;
  const accept=actionButton('Confirmer '+label,()=>{
   accept.disabled=true;
   if(!able()||walletAtOffer!==explore.survivalView.credits){$('#phoneStatus').textContent='Les soldes ont changé ou la partie est en pause. Vérifie avant de réessayer.';confirmation.hidden=true;return;}
   const result=playerFinance.move(kind,value,Math.floor(life.minute),walletAtOffer,next);
   if(result.ok){saveLife();phoneStatus=(kind==='deposit'?'Dépôt':'Retrait')+' de '+value+' cr. enregistré.';renderPhone();}
   else {$('#phoneStatus').textContent=result.reason;confirmation.hidden=true;}
  },'primary');
  confirmation.replaceChildren(textEl('p','Confirmer '+label+' de '+value+' cr. ?'),accept,
   actionButton('Annuler',()=>{confirmation.hidden=true;amount.focus();}));
  accept.focus();
 }
 form.onsubmit=e=>e.preventDefault();
 buttons.append(actionButton('Déposer',()=>prepare('deposit')),actionButton('Retirer',()=>prepare('withdraw')));
 form.append(caption,buttons,confirmation);
 const history=textEl('section','','personal-finance-history');
 history.append(textEl('h3','Tes transactions'));
 const moves=playerFinance.snapshot().rows.slice().reverse();
 if(!moves.length)history.append(textEl('p','Aucun mouvement enregistré dans Finance pour l’instant.','muted'));
 const recent=textEl('div','','pocket-directory'),older=textEl('details','','management-more');
 older.append(textEl('summary','Transactions précédentes'));
 for(const [index,row] of moves.entries()){
  const record=textEl('article','','phone-row'),sign=row.kind==='deposit'?'+':row.kind==='withdraw'?'−':row.amount>0?'+':'−';
  const label={deposit:'Dépôt au compte',withdraw:'Retrait du compte',wallet:'Mouvement du portefeuille'}[row.kind];
  record.append(textEl('strong',label+' · '+sign+Math.abs(row.amount)+' cr.'),textEl('small',civicDay(row.minute)+' · Compte '+row.account+' cr. · Portefeuille '+row.wallet+' cr.'));
  (index<6?recent:older).append(record);
 }
 history.append(recent);
 if(moves.length>6)history.append(older);
 phoneContent.append(card,note,form,history);
}
function renderVenueBudgetCards(){
 const m=Math.floor(life.minute);
 phoneContent.append(actionButton('Retour à Firmament',()=>openCityPhone('firmament')),
 textEl('p','Écho administre les commandes, les paies et l’entretien. Les caisses des lieux sont distinctes des portefeuilles des habitants.'));
 const scoped=typeof phoneFocus==='string';
 if(scoped)phoneContent.append(actionButton('Parler à Écho sur cet ordinateur',()=>openCityPhone('echo',phoneFocus)));
 const rows=scoped?[venueBudgets.get(phoneFocus)].filter(Boolean):venueBudgets.list();
 if(scoped&&!rows.length)phoneContent.append(textEl('p','Ce lieu n’a pas de caisse de gestion.'));
 for(const a of rows.sort((a,b)=>a.name.localeCompare(b.name,'fr'))){
  const card=textEl('details','','phone-row');
  card.open=scoped;
  card.append(textEl('summary',a.name+' · '+a.balance+' cr.'),textEl('p','Administration : Écho · Dotation initiale : '+a.opening+' cr.'),
   textEl('p','Budget de départ : achats '+a.plan.supplies+' · paie '+a.plan.payroll+' · entretien '+a.plan.maintenance+' · réserve '+a.reserve+' cr.'));
  if(a.shortage)card.append(textEl('p','Dernière dépense refusée : '+budgetLabel(a.shortage.kind)+' · '+a.shortage.need+' cr.'));
  if(a.adjustment)card.append(textEl('p','Révision de God : +'+a.adjustment+' cr. (non renouvelable).'));
  for(const e of a.history.slice(-6).reverse())card.append(textEl('p',budgetLabel(e.kind)+' · '+(e.amount>0?'+':'')+e.amount+' cr. · '+formatWorldTime(e.minute)));
  if(!scoped&&a.shortage&&!a.adjustment&&m<a.opened+4320){const review=actionButton('God · Vérifier la dotation',()=>{
   if(!worldSession.owned||life.paused||document.hidden||saveSwapInProgress)return;
   const r=venueBudgets.reviewOpening(a.id,Math.floor(life.minute));
   phoneStatus=r.ok?'God corrige la dotation de '+r.amount+' cr. pour la dépense constatée.':'Aucun ajustement justifié.';
   if(r.ok)saveLife();
   renderPhone();
  });review.disabled=!worldSession.owned||life.paused;card.append(review);}
  phoneContent.append(card);
 }
}
function budgetLabel(k){return ({supplies:'Approvisionnement',payroll:'Paie',maintenance:'Entretien',retail:'Vente', 'opening-review':'Ajustement de God'})[k]||k;}
function echoWholesaleRead(){
 if(explore.current?.venueId!=='gare'||!worldSession.owned||life.paused||document.hidden)return null;
 const row=supply.report('cantine');
 if(row?.supplier?.depot!=='gare')return null;
 const order=row.pending,available=row.supplier.available;
 const grocery=playerShop.orders('epicerie').find(r=>r.item==='soupe');
 const reserve=playerShop.wholesaleSoupStock();
 const soupText=grocery?.freight?.carrier
  ?'La caisse de soupes est avec '+npcName(grocery.freight.carrier)+'; le magasin ne l’a pas encore réceptionnée.'
  :grocery?.freight?.reserved?'Une caisse de quatre soupes attend le livreur pour l’épicerie.'
   :grocery?'Une demande de l’épicerie attend la confirmation.':'Aucune caisse de soupes en attente pour l’épicerie.';
 const b=order?order.lot?'Le lot vient du Jardin. Le grossiste ne fournit rien pour cette commande.':
   order.remaining>0?'La commande est payée et le lot est encore en livraison.':order.pickedAt==null?'Le lot est au dépôt. '+order.status+'.':(cantineStapleStatus()?.detail||'La caisse est en route. La Cantine doit encore la réceptionner.'):
   row.echoProposal?'La proposition attend Alba. Aucun achat pour le moment.':
   row.echoRefusal?'La dernière proposition n’a pas donné de commande. Aucun débit.':
   'Aucune commande de la Cantine n’attend ici.';
 return 'Écho : « '+b+' Réserve de la Cantine : '+available+' unités. Pour l’épicerie, il reste '+reserve+' soupes disponibles au dépôt. '+soupText+' »';
}
function echoWholesalePropose(){
 if(explore.current?.venueId!=='gare'||!worldSession.owned||life.paused||document.hidden)return null;
 const r=supply.proposeEchoCantine(Math.floor(life.minute));
 if(r.ok)return 'Écho : « J’ai préparé un lot de 16 unités pour Alba. Elle décidera à son poste. Rien n’a été acheté. »';
 return ({'en-cours':'Une commande est déjà en cours.','déjà-proposé':'Alba a déjà une proposition à examiner.',
  'stock-suffisant':'La Cantine a assez de stock pour le moment.'})[r.reason]||'Je ne peux pas préparer cette commande.';
}
function renderEchoAdministration(){
 const minute=life.minute,locations=explore.residentLocations(),minutes=m=>Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):'');
 const rows=echoAdministration({minute,residents:npcs,venues:ownership.venues(),planAt:life.calendarPlan,
  stateFor:id=>getVenueServiceStatus(id,{minute,catalog:serviceCatalog,residents:npcs,residentLocations:locations})});
 phoneContent.append(actionButton('Retour à Écho',()=>openCityPhone('echo')),
  textEl('h3','Écho · Administration des lieux'),
  textEl('p','Équipe prévue aujourd’hui, distincte des personnes réellement au poste à '+formatWorldTime(minute)+'.'),
  actionButton('Actualiser',renderPhone),actionButton('Voir les caisses',()=>openCityPhone('venue-budgets')));
 for(const r of rows){
  const d=textEl('details','','phone-row'), names=ids=>ids.map(npcName).join(', ');
  d.append(textEl('summary',r.name+' · '+r.workers.length+' affectation'+(r.workers.length===1?'':'s')),
   textEl('p',r.workers.length?r.workers.map(w=>w.name+' '+minutes(w.minutes)).join(' · '):r.automated?'Service automatisé.':'Aucun quart prévu aujourd’hui.'));
  if(r.available.length)d.append(textEl('p','Au poste : '+names(r.available)));
  if(r.busy.length)d.append(textEl('p','Sur place, occupé : '+names(r.busy)));
  if(r.possibleGap)d.append(textEl('p','Permanence prévue, personne confirmée au poste pour l’instant.','muted'));
  phoneContent.append(d);
 }
}
function renderEchoConsole(){
 const consoleView=textEl('section','','echo-console'),face=document.createElement('img'),banner=textEl('header','','echo-header');
 face.src='/echo-portrait.svg';face.alt='Écho, projection translucide en forme de Merkaba';face.width=320;face.height=290;
 banner.append(face,textEl('small','AURORA 2089 · INTELLIGENCE CIVIQUE'),textEl('h3','Écho'));
 const output=textEl('p','','echo-reply'),actions=textEl('div','','echo-actions'),options=textEl('div','','echo-topics');
 output.setAttribute('role','status');output.setAttribute('aria-live','polite');
 const state=id=>getVenueServiceStatus(id,{minute:life.minute,catalog:serviceCatalog,residents:npcs,residentLocations:explore.residentLocations({includeCantineWorkers:id==='cantine'})});
 const context=()=>({owned:worldSession.owned&&phoneDialog.open&&phoneTab==='echo'&&phoneContent.contains(consoleView),paused:life.paused,hidden:document.hidden});
 let replyEpoch=0;
 const cantineStatus=()=>({...foodChain?.menu(life.minute),open:shopTerminalOpen('cantine',life.minute)});
 const reply=topic=>{
  const epoch=++replyEpoch;
  const focus=typeof phoneFocus==='string'&&phoneFocus===explore.current?.venueId?phoneFocus:explore.current?.venueId;
  const cafe=state('cafe');
  const worldPos=explore.current&&explore.catalog.buildings.find(b=>b.id===explore.current.buildingId)?.door||player;
  const open=['bar','bibliotheque','cafe'].filter(id=>state(id).venueOpen).sort((a,b)=>
   Math.hypot(worldPos.x-PLACES[a].x,worldPos.z-PLACES[a].z)-Math.hypot(worldPos.x-PLACES[b].x,worldPos.z-PLACES[b].z))[0];
  const water=cityWater.view(),session=context();
  const waterReview=topic==='water'&&session.owned&&!session.paused&&!session.hidden?echoLiaison.consultWater(water):null;
  const result=echoReply(topic,{water,waterReview,coffee:{open:cafe.venueOpen,beans:cafeBeans},
   cantine:cantineStatus(),publicTap:open?{id:open,name:PLACES[open].name}:null,
   venue:focus?{name:PLACES[focus]?.name,label:state(focus).label}:null});
  output.textContent=result.message;
  actions.replaceChildren(...result.actions.map(a=>actionButton(a.label,()=>{
   if(epoch!==replyEpoch||!context().owned)return;
   // The last bowl can be sold while this answer is still on screen.
   // Refresh the answer instead of sending the player on a useless trip.
   if(a.id==='route:cantine'&&!echoReply('food',{cantine:cantineStatus()}).actions.some(now=>now.id===a.id)){
    reply('food');return;
   }
   if(!echoPerform(a.id,context(),id=>explore.routeToVenue(id)))output.textContent='Le trajet n’a pas démarré. Reprends la partie ou vérifie l’accès au lieu.';
   else phoneDialog.close();
  })));
 };
 const form=textEl('form','','echo-ask'),input=document.createElement('input'),label=textEl('label','Parle à Écho'),submit=textEl('button','Demander','primary');
 input.id='echo-question';input.maxLength=180;input.autocomplete='off';input.placeholder='Est-ce que le Café est ouvert ?';label.htmlFor=input.id;submit.type='submit';
 form.append(label,input,submit);form.onsubmit=e=>{e.preventDefault();reply(echoTopic(input.value));};
 for(const [topic,name] of ECHO_TOPICS)options.append(actionButton(name,()=>reply(topic)));
 const listen=actionButton('Écouter la signature d’Écho',()=>{
  if(!context().owned||document.hidden)return;
  if(!graphics.sound||graphics.volume<=0){toast('Active le son du jeu pour écouter Écho.');return;}
  if(life.paused){toast('Reprends la partie pour écouter Écho.');return;}
  soundscape.cue('echo-signature');
 });
 consoleView.append(banner,options,output,actions,form,listen,actionButton('Administration · équipes et caisses',()=>openCityPhone('echo-administration')),actionButton('Écrire à Écho dans Textos',()=>openCityPhone('texts','echo')),actionButton('Retour à Firmament',()=>openCityPhone('firmament')));
 phoneContent.append(consoleView);reply('home');
 if(banner.ownerDocument?.defaultView)mountEchoMerkaba(banner,{enabled:()=>phoneDialog.open&&phoneTab==='echo',quiet:()=>reducedMotion});
}
function renderAudiobookShelf(){
 phoneContent.append(actionButton('Retour à Firmament',()=>openCityPhone('firmament')),
  textEl('h3','Bibliothèque audio'),textEl('p','Trois courts extraits originaux. L’audio utilise une voix française locale si ton appareil en a une.'));
 for(const book of Object.values(AUDIOBOOKS)){
  const card=textEl('details','','phone-row');
  card.append(textEl('summary',book.domain+' · '+book.title),textEl('p',book.text));
  card.append(actionButton('Écouter l’extrait',()=>{
   const synth=globalThis.speechSynthesis,voices=synth?.getVoices?.().filter(v=>v.localService&&v.lang?.toLowerCase().startsWith('fr'))||[];
   if(!voices.length||typeof globalThis.SpeechSynthesisUtterance!=='function'){toast('Pas de voix française locale sur cet appareil. Tu peux lire le texte ci-dessus.');return;}
   const voice=new SpeechSynthesisUtterance(book.text);
   voice.voice=voices.find(v=>v.lang.toLowerCase()==='fr-ca')||voices[0];
   voice.lang=voice.voice.lang;voice.rate=.95;synth.cancel();synth.speak(voice);
  }));
  phoneContent.append(card);
 }
}
function renderFirmament(){
 const hub=textEl('div','','firmament-shell');
 const banner=textEl('header','','firmament-banner');
 banner.append(textEl('span','AURORA / 2089','firmament-kicker'),textEl('h3','Console de la ville'),
  textEl('p','Suivi et services de Néon Horizon.'));
 const section=(title,variant)=>{
  const area=textEl('section','','firmament-section');
  const grid=textEl('div','','firmament-grid '+variant);
  grid.setAttribute('aria-label',title);
  area.append(textEl('h4',title,'firmament-section-title'),grid);hub.append(area);
  return grid;
 };
 const card=(grid,id,icon,label,description,open)=>{
  const b=actionButton('',open,'firmament-card firmament-'+id);
  const emblem=textEl('span',icon,'firmament-emblem');emblem.setAttribute('aria-hidden','true');
  const cue=textEl('span','','firmament-open');cue.setAttribute('aria-hidden','true');
  b.append(emblem,textEl('strong',label),textEl('small',description),cue);grid.append(b);
 };
 hub.append(banner);
 const operations=section('Pilotage','firmament-primary');
 card(operations,'god','◈','God','Décisions et chantiers',()=>openPocketService('god','firmament'));
 card(operations,'angels','✦','Angels','Mandats et preuves',()=>openPocketService('angels','firmament'));
 const services=section('Services Aurora','firmament-services');
 card(services,'echo','◉','Écho','Les services d’Aurora, en direct',()=>openCityPhone('echo'));
 card(services,'audio-books','◖','Bibliothèque audio','Cuisine, fabrication et vêtements',()=>openCityPhone('audio-books'));
 card(services,'network','◎','Réseau Aurora','Habitants et services',()=>openCityPhone('network'));
 card(services,'orders','▤','Commandes','Suivi des demandes',()=>openCityPhone('orders'));
 card(services,'economy','¢','Finances de la ville','Caisse et échanges',()=>openPocketService('economy','firmament'));
 card(services,'texts','≋','Textos','Messages du jeu',()=>openCityPhone('texts'));
 card(services,'residents','◇','Tenues des habitants','Catalogue des tenues',()=>openCityPhone('wardrobe-residents'));
 card(services,'wardrobe','⌗','Atelier des tenues','Essais de matières',()=>openCityPhone('wardrobe'));
 phoneContent.append(hub);
}
// Read-only catalogue: use the same authored rig and equipped tint as
// the city, without applying any combination from the practice atelier.
function renderResidentWardrobe(){
 const view=document.createElement('canvas');view.width=340;view.height=340;view.className='wardrobe-preview';
 view.setAttribute('aria-label','Aperçu 3D de la tenue actuelle');
 const label=textEl('label','Habitant'),choice=document.createElement('select');
 const rows=npcs.slice().sort((a,b)=>a.name.localeCompare(b.name,'fr'));
 choice.replaceChildren(...rows.map(n=>{const option=textEl('option',n.name);option.value=n.id;return option;}));
 choice.value=rows.some(n=>n.id===phoneFocus)?phoneFocus:rows[0]?.id||'';
 label.append(choice);
 const status=textEl('p','','muted');status.setAttribute('role','status');
 const controls=textEl('div','','wardrobe-controls');controls.append(label);
 let sequence=0,angle=0,detail=false,currentMesh=null;
 const visible=()=>view.isConnected&&phoneTab==='wardrobe-residents';
 const turn=actionButton('Tourner le modèle',()=>{angle=(angle+1)%4;paint();});
 const zoom=actionButton('Voir les détails du tissu',()=>{detail=!detail;zoom.textContent=detail?'Voir la tenue entière':'Voir les détails du tissu';paint();});
 controls.append(turn,zoom);
 function paint(){
  if(!visible()||!currentMesh)return;
  const context=view.getContext('2d');if(!context)return;
  const w=view.width,h=view.height,frame=context.createImageData(w,h),pixels=new Uint32Array(frame.data.buffer);
  pixels.fill(0xff2c2019);
  const a=[.30,1.14,2.82,-.67][angle],r=detail?1.06:2.28,y=detail?1.35:1.09,aim=detail?1.20:.94;
  const eye=[Math.sin(a)*r,y,Math.cos(a)*r];
  drawSoftwareMesh(currentMesh,matrix(eye,-a,Math.atan2(aim-y,r),w/h,1.03),eye,true,pixels,new Float32Array(w*h),w,h,true,1,false);
  context.putImageData(frame,0,0);
 }
 async function choose(){
  const step=++sequence,n=rows.find(n=>n.id===choice.value);
  currentMesh=null;turn.disabled=zoom.disabled=true;
  view.getContext('2d')?.clearRect(0,0,view.width,view.height);
  if(!n){status.textContent='Aucun habitant disponible.';return;}
  status.textContent='Chargement de la tenue de '+n.name+'…';
  const design=residentCostume(n.id);
  try{
   const rig=await design?.ready();
   if(step!==sequence||!visible())return;
   const visual=residentCostumeRender(n.id);
   if(design&&!rig||visual.pending||!design&&!visual.fullBergs){status.textContent='La tenue de '+n.name+' n’a pas pu être chargée.';return;}
   const mesh=residentMesh({...n,...visual,height:design?.height??n.height,held:false,walking:false,reduceMotion:true,
    route:[],activityPose:null,plan:{kind:'leisure'},wardrobe:styling.forActor(n)?.outfit},1.1,2);
   const width=(design?.width??(1+(n.skin%3)*.045))*(nutrition?.report(n.id)?.bodyScale||1),height=design?.height??n.height??1;
   const output=new Float32Array(mesh.body.length+mesh.limbs.length);let offset=0;
   for(const [part,bob] of [[mesh.body,mesh.bob||0],[mesh.limbs,0]])for(let i=0;i<part.length;i+=10){
    output.set(part.subarray(i,i+10),offset);output[offset]*=width;output[offset+1]=(part[i+1]+bob)*height;offset+=10;
   }
   currentMesh=output;turn.disabled=zoom.disabled=false;paint();
   status.textContent=n.name+' · '+(design?.source||'Bergs02')+(design?.texture?' · '+design.texture:'')+'. Consultation seulement.';
  }catch{if(step===sequence&&visible())status.textContent='La tenue de '+n.name+' n’a pas pu être chargée.';}
 }
 choice.onchange=()=>void choose();
 phoneContent.append(actionButton('Retour à Firmament',()=>openCityPhone('firmament')),
  textEl('p','Ici, tu vois les vêtements déjà choisis pour les habitants. Les essais de l’atelier sont séparés.','muted'),
  view,controls,status);
 return choose();
}
// Isolated fitting on the original geometry. Opening the atelier does
// not buy, equip or affect anyone in the city.
function renderGarmentFitting(){
 const view=document.createElement('canvas');
 view.width=340;view.height=320;view.className='wardrobe-preview';
 view.setAttribute('aria-label','Aperçu 3D du haut et du pantalon');
 const controls=textEl('div','','wardrobe-controls'),status=textEl('p','Chargement de la tenue d’essai…','muted');
 status.setAttribute('role','status');
 const input=label=>{
  const name=textEl('label',label),box=document.createElement('select');
  name.append(box);controls.append(name);return box;
 };
 const fill=(box,items,initial)=>{
  box.replaceChildren(...items.map(([id,label])=>{const option=textEl('option',label);option.value=id;return option;}));
  box.value=initial||items[0]?.[0]||'';
 };
 const body=input('Modèle source'),top=input('Haut'),trousers=input('Pantalon'),profile=input('Silhouette');
 const topDye=input('Couleur du haut'),trouserDye=input('Couleur du pantalon');
 const topFinish=input('Matière du haut'),trouserFinish=input('Matière du pantalon'),hairTint=input('Couleur des cheveux');
 fill(body,wardrobePilotBodies().map(x=>[x.id,x.label]));
 for(const sel of [topDye,trouserDye])fill(sel,Object.entries(GARMENT_TINTS).map(([id,tone])=>[id,tone?.label||'D’origine']));
 for(const sel of [topFinish,trouserFinish])fill(sel,Object.entries(GARMENT_FINISHES).map(([id,tone])=>[id,tone?.label||'D’origine']));
 fill(hairTint,Object.entries(HAIR_TINTS).map(([id,tone])=>[id,tone?.label||'D’origine']));
 let angle=0,fitting=null,posed=null,frame=0,attempt=0,walking=false;
 const current=()=>view.isConnected&&phoneTab==='wardrobe';
 const turn=actionButton('Tourner le modèle',()=>{angle=(angle+1)%4;drawSoon();});
 const movement=actionButton('Voir un pas',()=>{walking=!walking;movement.textContent=walking?'Revenir au repos':'Voir un pas';pose();});
 const reset=actionButton('Couleurs et matières d’origine',()=>{for(const sel of [topDye,trouserDye,topFinish,trouserFinish,hairTint])sel.value='original';drawSoon();});
 function drawSoon(){
  if(frame||!posed)return;
  frame=requestAnimationFrame(()=>{
   frame=0;if(!current()||!posed)return;
   const {mesh:original,zones}=posed;
   const dyedHair=tintWorkshopHair(original,zones,hairTint.value);
   const mesh=finishGarmentMesh(dyeGarmentMesh(dyedHair,zones,{top:topDye.value,trousers:trouserDye.value}),
    zones,{top:topFinish.value,trousers:trouserFinish.value});
   const w=view.width,h=view.height,context=view.getContext('2d');
   if(!context){status.textContent='Aperçu 3D non disponible dans ce navigateur.';return;}
   const image=context.createImageData(w,h),pixels=new Uint32Array(image.data.buffer),depth=new Float32Array(w*h);
   pixels.fill(0xff2c2019);
   const a=[.22,.70,1.40,-.68][angle],eye=[Math.sin(a)*2.38,1.22,Math.cos(a)*2.38];
   drawSoftwareMesh(mesh,matrix(eye,-a,Math.atan2(-.28,2.38),w/h,1.03),eye,true,pixels,depth,w,h,true,1,false);
   context.putImageData(image,0,0);
  });
 }
 function pose(){
  if(!fitting)return;
  posed=poseWardrobePilot(fitting,residentActivityPose({plan:{kind:'leisure'},walking,gaitPhase:1.60,gaitStride:.62,reduceMotion:false},1.1),profile.value);
  const m=wardrobePilotMeasurement(fitting,profile.value);
  const fr=new Intl.NumberFormat('fr-CA',{maximumFractionDigits:1});
  status.textContent='Aperçu seulement · '+Math.ceil(fitting.bytes/1024)+' Kio de maillages compressés.'+
   (m?.top!=null&&m?.hips!=null?' Profondeur du haut '+fr.format(m.top)+' cm · largeur du pantalon aux hanches '+fr.format(m.hips)+' cm.':'')+
   (profile.children.length<wardrobeFitProfiles().length?' Certaines silhouettes sont encore à ajuster.':'')+
   (hairTint.disabled?' Couleur de cheveux d’origine pour cette coupe.':'');
  drawSoon();
 }
 async function equip(){
  const request=++attempt;
  status.textContent='Chargement des six pièces sélectionnées…';
  try{
   const next=await loadWardrobePilot(body.value,top.value,trousers.value);
   if(!current()||request!==attempt)return;
   if(!next){status.textContent='Cette combinaison n’a pas encore été ajustée.';return;}
   const previous=profile.value,options=wardrobePilotFittingOptions(next);
   fill(profile,options,options.some(([id])=>id===previous)?previous:'original');
   const canTint=wardrobePilotCanTintHair(next);
   const hairOptions=Object.entries(HAIR_TINTS).filter(([id])=>canTint||id==='original')
    .map(([id,tone])=>[id,tone?.label||'D’origine']);
   fill(hairTint,hairOptions,canTint?hairTint.value||'original':'original');
   hairTint.disabled=!canTint;
   hairTint.title=canTint?'':'Cette coupe comporte des surfaces superposées. Couleur d’origine conservée.';
   fitting=next;pose();
  }catch{
   if(current()&&request===attempt)status.textContent='Impossible de charger ces pièces. Choisis une autre combinaison.';
  }
 }
 function chooseBody(){
  const options=wardrobePilotOptions(body.value);
  if(!options)return;
  for(const [key,sel] of [['top',top],['trousers',trousers]]){
   fill(sel,options[key].map(id=>[id,wardrobePilotBodies().find(row=>id.startsWith(row.id+'-'))?.label||id]),body.value+'-'+key);
  }
  void equip();
 }
 body.onchange=chooseBody;
 profile.onchange=pose;
 top.onchange=trousers.onchange=()=>void equip();
 topDye.onchange=trouserDye.onchange=topFinish.onchange=trouserFinish.onchange=hairTint.onchange=drawSoon;
 controls.append(turn,movement,reset);
 phoneContent.append(actionButton('Retour à Firmament',()=>openCityPhone('firmament')),
  textEl('p','Essayage : quatre modèles de tes ressources, hauts et pantalons séparés. Change de silhouette : le haut et le pantalon s’ajustent séparément. L’essayage ne change pas la tenue dans la ville.','muted'),
  view,controls,status);
 chooseBody();
}
// Authored portraits use the same character models as the city. They are a
// contact photo, not a live camera feed or a second world simulation.
function phoneCallStage(peer,state){
 const stage=textEl('div','','phone-call-stage'),photo=document.createElement('img'),initial=textEl('span',peer.name[0],'phone-call-initial');
 photo.alt='';photo.width=230;photo.height=214;photo.hidden=true;initial.setAttribute('aria-hidden','true');
 const view=textEl('div','','phone-call-picture');view.append(initial,photo);
 stage.append(textEl('span',state,'phone-call-state'),view,textEl('h3',peer.name));
 if(/^[a-z]+$/.test(peer.id)){
  photo.decoding='async';
  photo.addEventListener('load',()=>{photo.hidden=false;initial.hidden=true;},{once:true});
  photo.src='/portraits/'+peer.id+'.webp';
 }
 return stage;
}
function updatePhoneClock(){
 const time=formatWorldTime(life.minute);
 $('#phoneClock').textContent=time;
 $('#phoneGlanceTime').textContent=time;
 $('#phoneGlanceDate').textContent=civilGameDate(life.minute).label;
}
function refreshPhoneIncoming(ring=cityPhone.incoming()){
 const row=$('#phoneIncomingNotice');
 if(!row)return;
 const key=ring&&phoneTab!=='incoming'?ring.id||ring.from:'';
 if(row.dataset.call===String(key))return;
 row.dataset.call=String(key);
 row.hidden=!key;
 row.replaceChildren();
 if(!row.hidden)row.append(actionButton('Appel de '+npcName(ring.from)+' · Ouvrir',()=>openCityPhone('incoming'),'hint-button phone-incoming-link'));
}
function renderPhone(){
 if(!phoneDialog.open)return;phoneDictation?.destroy();phoneDictation=null;disposeMediaMail?.();disposeMediaMail=refreshMediaMail=null;cleanupMediaURLs();phoneContent.replaceChildren();$('#phoneStatus').textContent=phoneStatus;
 phoneDialog.dataset.screen=phoneTab;
 updatePhoneClock();
 $('#phoneGlance').hidden=phoneTab!=='home';
 refreshPhoneIncoming();
 $('#phoneTitle').textContent=({home:'Téléphone',contacts:'Contacts',texts:'Textos',firmament:'Firmament',echo:'Écho',finance:'Finance','venue-budgets':'Budgets des lieux',network:'Réseau Aurora',agenda:'Agenda',album:'Album',orders:'Commandes',history:'Appels',air:'Vols',wardrobe:'Atelier des tenues','wardrobe-residents':'Tenues des habitants',call:'Appel',incoming:'Appel entrant',meeting:'Rendez-vous',quote:'Devis','vestiaire-web':'Vestiaire en ligne','media-request':'Création'})[phoneTab]||'Téléphone';
 for(const b of phoneDialog.querySelectorAll('[data-phone-tab]'))b.setAttribute('aria-pressed',String(b.dataset.phoneTab===phoneTab));
 if(phoneTab==='incoming'){
  const ring=cityPhone.incoming(),peer=ring&&life.get(ring.from);
  if(!peer){phoneContent.append(textEl('p','Cet appel n’est plus disponible.'),actionButton('Voir mes appels',()=>openCityPhone('history')));return;}
  const actions=textEl('div','','phone-call-actions');
  actions.append(actionButton('Pas maintenant',ignorePhone,'phone-call-end'),actionButton('Répondre',answerPhone,'phone-call-answer'));
  phoneContent.append(phoneCallStage(peer,'Appel entrant'),actions);return;
 }
 if(phoneTab==='home')return;
 if(phoneTab==='venue-budgets'){renderVenueBudgetCards();return;}
 if(phoneTab==='echo-administration'){renderEchoAdministration();return;}
 if(phoneTab==='audio-books'){renderAudiobookShelf();return;}
 if(phoneTab==='firmament'){renderFirmament();return;}
 if(phoneTab==='echo'){renderEchoConsole();return;}
 if(phoneTab==='wardrobe'){renderGarmentFitting();return;}
 if(phoneTab==='wardrobe-residents'){void renderResidentWardrobe();return;}
 if(phoneTab==='finance'){renderPlayerFinance();return;}
 if(phoneTab==='network'){phoneContent.append(actionButton('Retour à Firmament',()=>openCityPhone('firmament')));renderPocketNetwork();return;}
 if(phoneTab==='air'){renderAirPhone();return;}
 if(phoneTab==='texts'){renderCityTexts(phoneFocus);return;}
 if(phoneTab==='meeting'||phoneTab==='media-request'){const n=life.get(phoneFocus);if(n)(phoneTab==='meeting'?renderMeetingRequest:renderMediaRequest)(n);return;}
 if(phoneTab==='vestiaire-web'){const zara=life.get('zara');if(zara)renderQuoteForm(zara,true);return;}
 if(phoneTab==='quote'){const n=life.get(phoneFocus);if(n)renderQuoteForm(n);return;}
 if(phoneTab==='contacts'){
  const rows=cityPhone.contacts().sort((a,b)=>npcName(a.npcId).localeCompare(npcName(b.npcId),'fr'));
  if(!rows.length)phoneContent.append(textEl('p','Aucun numéro échangé. Demande à un habitant pendant une conversation, après avoir fait connaissance.'));
  for(const c of rows){
   const card=textEl('article','','phone-row');card.append(textEl('strong',npcName(c.npcId)),textEl('p',c.number),actionButton('Écrire un texto',()=>openCityPhone('texts',c.npcId)),
    actionButton('Appeler',()=>{
     const r=cityPhone.call({...phoneNow(),npcId:c.npcId});saveLife();
     if(r.ok){soundscape.cue('phone-connect');activePhoneCall=r.call;phoneStatus='';return openCityPhone('call');}
     phoneStatus=r.reason==='busy'?npcName(c.npcId)+' est occupé en ce moment.':r.reason==='asleep'?npcName(c.npcId)+' ne répond pas.':'L’appel n’a pas abouti.';renderPhone();
    }));phoneContent.append(card);
  }
 }else if(phoneTab==='orders'){
  phoneContent.append(actionButton('Retour à Firmament',()=>openCityPhone('firmament')),actionButton('Vestiaire en ligne · commander sur mesure',()=>openCityPhone('vestiaire-web'),'primary'));
  if(playerLookNow()==='aurora')phoneContent.append(actionButton('Remettre la tenue de départ',()=>{
   if(!worldSession.owned)return;
   wornTailorOrder=null;saveLife();phoneStatus='Tu portes de nouveau la tenue de départ.';renderPhone();
  }));
  const orders=tailorOrders.list().reverse().sort((a,b)=>Number(b.id===phoneFocus)-Number(a.id===phoneFocus));
  if(!orders.length)phoneContent.append(textEl('p','Aucune commande. Parle à Zara, Cora ou Emma pour un vêtement sur mesure.'));
  for(const o of orders)phoneContent.append(renderTailorOrder(o));
 }else if(phoneTab==='agenda'){
  const rows=cityRequests.meetings(),window=civilGameMonthWindow(life.minute);
  const otherDates=textEl('details','','phone-row'),history=textEl('details','','phone-row');
  const within=at=>at>=window.start&&at<window.endExclusive;
  otherDates.append(textEl('summary','Rendez-vous à d’autres dates'));history.append(textEl('summary','Rencontres passées et annulées'));
  phoneContent.append(textEl('h3','Rendez-vous · mois à venir'));
  if(!rows.length)phoneContent.append(textEl('p','Aucun rendez-vous. Propose une heure et un lieu public en parlant à un habitant.'));
  for(const row of rows){const card=textEl('article','','phone-row'),states={planned:'Confirmé',waiting:'Sur place',met:'Rencontre faite',missed:'Manqué',cancelled:'Annulé'};
   card.append(textEl('strong',npcName(row.npc)+' · '+placeNameLife(row.venue)),textEl('p',civilGameDate(row.at).label+' · '+formatWorldTime(row.at)+' · '+states[row.status]),actionButton('Rejoindre le lieu',()=>{phoneDialog.close();explore.jumpToPlace(row.venue);}));
   const upcoming=['planned','waiting'].includes(row.status);
   if(upcoming)card.append(actionButton('Annuler ce rendez-vous',()=>{cityRequests.cancel(row.id,life.minute);renderPhone();}));
   (upcoming?(within(row.at)?phoneContent:otherDates):history).append(card);
  }
  if(otherDates.childElementCount>1)phoneContent.append(otherDates);
  if(history.childElementCount>1)phoneContent.append(history);
  phoneContent.append(textEl('h3','Séances publiques du cinéma'));
  const screenings=cinemaProgram.publicOccurrences(life.minute);
  if(!screenings.length)phoneContent.append(textEl('p','Aucune séance n’a encore été demandée. Le programme est accessible au Cinéma des lucarnes.','muted'));
  for(const e of screenings){
   const status=e.status==='planned'?'En préparation, l’heure est indicative.':
    e.status==='shown'?(e.availableNow?'Déjà projeté, peut être relancé sur place.':'Déjà projeté, salle fermée en ce moment.'):
    e.availableNow?'Prêt à être lancé sur place.':'Prêt, mais la salle est fermée en ce moment.';
   const card=textEl('article','','phone-row');card.dataset.eventId=e.id;
   card.append(textEl('strong',e.title),textEl('p','Cinéma des lucarnes · '+civilGameDate(e.plannedAt).label+' à '+formatWorldTime(e.plannedAt)),textEl('p',status,'muted'),
    actionButton('Rejoindre le cinéma',()=>{phoneDialog.close();explore.jumpToPlace(e.venue);}));
   const capture=e.status==='shown'?cinemaCaptures.read(e.id):null;
   if(capture){
    const witness=textEl('details','');
    const image=document.createElement('img');image.src=capture.image;image.alt='Image du grand écran pendant '+e.title;
    image.width=192;image.loading='lazy';
    witness.append(textEl('summary','Voir l’image témoin du grand écran'),textEl('p',civilGameDate(capture.at).label+' à '+formatWorldTime(capture.at),'muted'),image);
    card.append(witness);
   }
   phoneContent.append(card);
  }
 }else if(phoneTab==='album'){
  for(const row of cityRequests.media())phoneContent.append(mediaCard(row));
  const art=residentArt.albums();if(!art.length&&!cityRequests.media().length)phoneContent.append(textEl('p','Ton album est vide. Demande un croquis à un habitant en personne ou lors d’un appel.'));
  for(const image of art)phoneContent.append(artworkFigure(image.image,image.title,image.maker));
 }else if(phoneTab==='history'){
  const all=cityPhone.history().slice(-36).reverse();
  if(!all.length)phoneContent.append(textEl('p','Aucun appel ni message transmis au journal pour l’instant.'));
  for(const e of all){
   const article=textEl('article','','phone-row');
   article.append(textEl('strong',npcName(e.from)+' → '+npcName(e.to)),textEl('p','Jour '+worldDay(e.minute)+' · '+formatWorldTime(e.minute)+' · '+phoneStatuses[e.status]+
    (e.kind==='ready'?' · Vêtement prêt':e.kind==='delay'?' · Retard de commande':e.kind==='bridge'?' · Demande de contact':e.kind==='bridge_invite'?' · Invitation à te rejoindre':e.kind==='bridge_text'?' · Message transmis':'')));
   if(e.orderId)article.append(actionButton('Voir la commande',()=>openCityPhone('orders',e.orderId)));phoneContent.append(article);
  }
 }else if(phoneTab==='call'&&activePhoneCall){
  const e=activePhoneCall,peer=life.get(e.from==='player'?e.to:e.from),current=e.orderId&&tailorOrders.list().find(o=>o.id===e.orderId);
  if(!peer){phoneContent.append(textEl('p','Appel terminé.'));return;}
  phoneContent.append(phoneCallStage(peer,'Appel en cours'),textEl('p',e.kind==='ready'&&current?'« Ton vêtement est prêt. Passe me voir quand tu veux qu’on fasse la remise. »':
   e.kind==='delay'&&current?'« Je ne serai pas prête à l’heure prévue. Je préfère te le dire. Je peux te proposer demain à 16 h, et je te rappelle dès que c’est prêt. »':
   '« Allô Cindy. Oui, j’ai un petit moment. »'));
  if(e.kind==='delay'&&current&&['supplies','transport','sewing'].includes(current.status))phoneContent.append(actionButton('Accepter la nouvelle date',()=>changeTailorDate(current)));
  if(current)phoneContent.append(actionButton('Voir la commande',()=>openCityPhone('orders',current.id)));
  phoneContent.append(actionButton('Demander un croquis',()=>{
   const sketch=residentArt.receive(peer.id);if(!sketch)return;
   phoneStatus=peer.name+' a envoyé le croquis dans ton album.';saveLife();openCityPhone('album');
  }),actionButton('Raccrocher',()=>{soundscape.cue('phone-connect');openCityPhone('contacts');},'phone-call-end'));
 }
}
$('#cityPhoneButton').onclick=()=>{phoneStatus='';openCityPhone('home');};
$('#phoneHome').onclick=()=>{phoneStatus='';openCityPhone('home');};
$('#phoneNumber').textContent=PLAYER_PHONE_NUMBER;
$('#phoneRingAnswer').onclick=()=>openCityPhone('incoming');
$('#phoneRingIgnore').onclick=ignorePhone;
phoneDialog.addEventListener('close',()=>{if(phoneDialog.open)return;activePhoneCall=null;phoneContent.replaceChildren();phoneDictation?.destroy();phoneDictation=null;disposeMediaMail?.();disposeMediaMail=refreshMediaMail=null;cleanupMediaURLs();globalThis.speechSynthesis?.cancel();});
for(const b of phoneDialog.querySelectorAll('[data-phone-tab]'))b.onclick=()=>{phoneStatus='';openCityPhone(b.dataset.phoneTab);};

const busyConversation=$('#busyConversation'),shortConversationKeys=new Map();
let shortChatExpires=0;
function askBusyResident(n,question){
 $('#busyStewardActions').replaceChildren();
 if(npcOverseerReference(question)){$('#busyReply').textContent=npcUnknownReference(n.id);return;}
 if(handleNeighbourhoodHelp(n,question,$('#busyReply')))return;
 if(handleContactHelp(n,question,$('#busyReply')))return;
 if(concreteMoveRequest(n,question,$('#busyReply')))return;
 const activity=observedActivityAnswer(n,question);if(activity){$('#busyReply').textContent=activity;return;}
 const address=localWhereabouts(n,question);if(address){$('#busyReply').textContent=address.text;return;}
 const steward=stewardReferral(question,n);
 if(steward){$('#busyReply').textContent=steward.line;stewardshipButtons($('#busyStewardActions'),steward.row);return;}
 if(readEscortRequest(question,{history:histories[n.id],deferredBar:typeof deferredBarOutings==='undefined'?null:deferredBarOutings.has(n.id,life.minute)})&&answerEscort(n,question,null,$('#busyReply')))return;
 if(seatAssistance(n,question,$('#busyReply'),true))return;
 const direction=localDirection(n,question);if(direction){$('#busyReply').textContent=direction.text;return;}
 const referral=publicServiceReferral(question);
 if(referral){$('#busyReply').textContent=referral.line;return;}
 const state=life.get(n.id),here=renderNpcs.find(p=>p.id===n.id);
 if(here&&residentWithinReach(n.id)){
  const quick=getDemoDialogue({npcId:n.id,...(typeof playerLookNow==='function'&&residentWithinReach(n.id)?{playerLook:playerLookNow()}:{}),message:question,history:histories[n.id],life:life.context(n.id)});
  if(['greeting','wellbeing','thanks','farewell','compliment'].includes(quick.topic)&&!npcUnsupportedActivity(n.id,quick.reply)){
   const line=quick.topic==='greeting'?'Salut ! Je suis sur mon quart, mais je peux répondre vite fait.':quick.reply;
   $('#busyReply').textContent=line;
   const h=histories[n.id]||(histories[n.id]=[]);h.push({role:'user',content:question},{role:'assistant',content:line});
   h.splice(0,h.length,...sanitizeConversationMessages(h));saveLife();return;
  }
 }
 if(here&&residentWithinReach(n.id)&&acceptsQuickRequest(state,{question,tie:getRelationship(relationships,n.id),
  tailor:TAILOR_MAKERS.includes(n.id),already:shortConversationKeys.get(n.id)===state.plan?.key})){
  shortConversationKeys.set(n.id,state.plan.key);busyConversation.close();
  const tailor=TAILOR_MAKERS.includes(n.id)&&/veste|robe|manteau|vêtement|foulard|pantalon/i.test(question);
  openChat(n,tailor?'Oui, ça entre dans mon travail. J’ai un moment pour regarder ta commande.':'Ça, je peux t’aider avec ça vite fait. Dis-moi ce qu’il te faut.',{brief:true});
  if(tailor)showOrderQuote(n,question);
  return;
 }
 const reply=!here||Math.hypot(here.x-player.x,here.z-player.z)>5?
  n.name+' est reparti. Retrouve cette personne dans Habitants.':
  quickConversationReply({resident:state,question,minute:life.minute,planAt:availablePlan,placeName:journalPlace,
   canMeet:(id,m,plan)=>!!plan?.outdoor||!RELATIONSHIP_VENUES.some(v=>v.id===id)&&cityVenueOpenAt(serviceCatalog,id,m)!==false});
 $('#busyReply').textContent=reply;
}
function openBusyConversation(n){
 busyConversation.dataset.residentId=n.id;
 keys={};joy={x:0,y:0};$('#busyTitle').textContent=n.name+' · un mot en passant';
 $('#busyReply').textContent='Je suis au travail. Je peux te dire quand me retrouver, mais je ne peux pas quitter mon poste.';
 const buttons=$('#busyQuestions');buttons.replaceChildren();$('#busyStewardActions').replaceChildren();
 if(typeof hasEarlierLibraryReferral==='function'&&hasEarlierLibraryReferral(histories[n.id])){
  recordMissingLibraryPhotos();$('#busyReply').textContent=LIBRARY_EVENT_PHOTO_REPLY;
 }
 if(explore.current?.venueId==='police')appendPatrolRequestControl(n,$('#busyStewardActions'),$('#busyReply'),{allowRelay:true});
 for(const question of ['À quelle heure es-tu libre ?','Où est-ce que je peux te retrouver ?']){
  const b=textEl('button',question,'hint-button');b.onclick=()=>askBusyResident(n,question);buttons.append(b);
 }
 const form=$('#busyForm'),field=$('#busyInput');field.value='';
 form.onsubmit=e=>{e.preventDefault();const q=field.value.trim();if(!q||containsObviousSecret(q))return;field.value='';askBusyResident(n,q);};
 if(!busyConversation.open)busyConversation.showModal();
}
const chatDrafts=new Map(),chatReadPositions=new Map();
let pendingReleaseChat=null;
const chatDictation=attachDictation($('#message'),$('#chatForm'),{visible:()=>!!chatNpc&&!$('#chat').hidden&&!document.hidden&&!document.querySelector('dialog[open]')});
function holdChatDraft(){if(chatNpc){
 chatDrafts.set(chatNpc.id,$('#message').value);
 chatReadPositions.set(chatNpc.id,$('#messages').scrollTop);
}}
function restoreReleaseChat(){
 if(!pendingReleaseChat||!started||document.hidden||life.paused)return;
 const {npcId,draft,scroll}=pendingReleaseChat;
 pendingReleaseChat=null;
 if(storageAvailable)releaseCheckpoint.mark(gameRelease,true);
 const npc=life.get(npcId);
 if(!npc||containsObviousSecret(draft))return;
 chatDrafts.set(npcId,draft);chatReadPositions.set(npcId,scroll);
 if(!chatNpc&&residentWithinReach(npcId)&&life.availability(npcId).canTalk)openChat(npc,null,{resume:true});
 else toast('Brouillon conservé. Reparle à '+npc.name+' pour le retrouver.');
}
function visibleResidentWork(id){
 const n=renderNpcs.find(a=>a.id===id),state=life.get(id);
 if(n?.roofHeight&&airRoofGuests.has(id))return {spoken:'Je regarde la ville depuis la terrasse. Je redescends dans un moment.'};
 if(!n||!state||n.held||n.walking||n.route?.length)return null;
 const withPeople=neighbourLife.speakingWith(id).map(peer=>life.get(peer)?.name).filter(Boolean);
 if(withPeople.length)return {spoken:'Je parlais avec '+new Intl.ListFormat('fr-CA').format(withPeople)+'.'};
 if(explore.indoors&&n.waitingForWorkstation===true)return {waiting:true,spoken:'J’attends qu’un poste se libère avant de commencer.'};
 if(n.seatId&&n.activityPose==='sit-social')return {spoken:'Je prends une pause sur le banc et je regarde les alentours.'};
 if(n.observedLeisure?.pose==='practice-skate')return {spoken:'Je travaillais mon équilibre sur cette planche. Je me suis arrêté pour te parler.',detail:'La planche était dans l’aire d’activité.'};
 if(n.observedLeisure?.pose==='play-ball')return {spoken:'Je faisais rebondir le ballon, juste ici.'};
 if(n.observedLeisure?.pose==='jump-rope')return {spoken:'Je sautais à la corde, juste ici.'};
 if(n.observedLeisure?.pose==='dance')return {spoken:'Je dansais un peu, juste ici.'};
 if(n.observedLeisure?.pose==='stretch')return {spoken:'Je m’étirais un peu, juste ici.'};
 if(n.outdoorWork&&n.outdoorWork.key===state.plan?.key&&n.outdoorWork.seconds>0&&state.plan.streetPoint&&Math.hypot(n.x-state.plan.streetPoint.x,n.z-state.plan.streetPoint.z)<.31){
  if(n.outdoorWork.id==='mist-regulator')return {spoken:'J’observais le régulateur de brume qui est juste devant moi.'};
  if(n.outdoorWork.id==='place-entry')return {spoken:'Je vérifiais si le passage devant cette entrée est dégagé.'};
 }
 if(n.observedResonance){
  const phase=n.observedResonance.phase;
  const spoken=phase==='test'?'J’étais en train de lancer un test au pupitre des membranes.':phase==='read'?'J’étais en train de vérifier le résultat au pupitre des membranes.':'J’écoutais les membranes, à côté du pupitre du jardin.';
  return {spoken,detail:'Le pupitre du jardin, pas des plantes. Ce sont les membranes que je vérifie.'};
 }
 if(explore.indoors&&n.motionPhase==='active'&&n.activityStationId){
  const station=explore.room?.activityStations.find(s=>s.id===n.activityStationId&&Number.isFinite(s.x)&&Math.hypot(s.x-n.x,s.z-n.z)<.30);
  if(explore.current?.venueId==='jardin'&&state.plan?.gardenWorkStation&&station?.greenhouseBay===state.plan.gardenWorkStation)
   return {spoken:'J’étais en train de m’occuper du bac devant moi, dans la serre.',detail:'Le bac de culture, juste devant mon poste.'};
  if(!station)return null;
  if(station.gymWarmup===true&&resolveVisibleResidentActivity(n,{indoors:true,venueId:explore.current?.venueId,stations:[station]})?.gymWarmup)
   return {spoken:'Je m’étirais un peu dans l’aire d’échauffement.'};
  if(n.plan?.foodDuty==='cook'&&station.kinds?.includes('food-cook'))
   return cantineCookingActor(n,cantinePlateContext())?{spoken:'Je remuais le bol sur la plaque.'}:{waiting:true,spoken:'J’attendais avant de lancer la cuisson.'};
  if(state.plan?.communityWorkstation&&state.plan.communityWorkstation===station.communityWorkstation){
   if(station.communityWorkstation==='chess-work')return {spoken:'Je préparais un problème d’échecs à la table du fond.'};
   if(station.communityWorkstation==='party-prep')return {spoken:'Je préparais la fête du voisinage, à ma table de préparation.'};
  }
  if(station.actorId===id&&n.activityPose===station.pose){
   if(station.communityWorkstation==='projection-prep'){
    if(station.fallbackTask==='projection-notes')return {spoken:'Je relisais mes fiches de séance sur cette ardoise. Je n’ai pas réglé l’objectif.'};
    return {spoken:'J’ajustais l’objectif du projecteur portatif, ici sur l’établi.'};
   }
   if(station.communityWorkstation==='route-prep')return {spoken:'Je traçais un parcours accessible sur mon ardoise, sans utiliser la planche.'};
  }
  if(state.plan?.kind==='meal'&&state.lastMealKey===state.plan.key&&['eat','sit-eat','sit-drink'].includes(n.activityPose))
   return {spoken:'J’étais en train de prendre mon repas.'};
  if(state.plan?.kind==='meal'&&state.lastMealKey!==state.plan.key&&n.activityPose?.startsWith('sit-')&&
     Number.isFinite(n.seatHeight)&&Number.isFinite(station.seatHeight))
   return {spoken:'J’attends mon repas, assis ici.'};
  const seenAtStation={
   'sit-drink':'Je prenais une gorgée.',serve:'Je m’occupais du comptoir.',
   'home-clean':'J’essuyais le comptoir.', 'home-tidy':'Je rangeais quelques affaires.', 'home-project':'J’avançais un projet à mon bureau.',
   read:'Je consultais ma liseuse.', 'sit-read':'Je consultais ma liseuse.', repair:'J’examinais une pièce à mon poste.',
   'sit-social':'Je prenais un moment assis.', work:'Je travaillais à mon poste.', 'sit-work':'Je travaillais à mon poste.'
  };
  if(Object.hasOwn(seenAtStation,n.activityPose))return {spoken:seenAtStation[n.activityPose]};
 }
 return null;
}
let residentActivityBeforeTalk=null,activityTurn=null,chatVoiceUntil=0;
function observedActivityAnswer(n,input){
 const prior=activityTurn?.id===n.id||n.id==='yuna'&&(histories[n.id]||[]).slice(-6).some(row=>row.role==='assistant'&&/plantes qui chantent|je les place là|petite pierre sonore/i.test(row.content));
 const intent=npcActivityQuestion(input,prior);
 if(!intent){if(activityTurn?.id===n.id)activityTurn=null;return null;}
 const state=life.get(n.id);
 if(!state)return null;
 if(airRoofGuests.has(n.id))return 'Je prends l’air sur le toit-terrasse. Je redescends dans un moment.';
 const view=residentActivityBeforeTalk?.id===n.id?residentActivityBeforeTalk.view:explore.residentLocator(n.id,{access:false});
 const route=view.kind==='street'?view.walking===true:!!state.route?.length||view.walking===true;
 const where=state.plan?.pocketPark||state.plan?.stewardVenue||state.plan?.place;
 const destination=where?journalPlace(where):null;
 const waiting=view.kind==='street'&&view.waitReason==='queue';
 const obstructed=!waiting&&(view.kind==='street'?view.waitReason==='blocked'||route&&(state.trafficWait||0)>.35:route&&(state.trafficWait||0)>.35);
 const performed=residentActivityBeforeTalk?.id===n.id?residentActivityBeforeTalk.performed:visibleResidentWork(n.id);
 if(intent==='stall'&&view.kind==='street'&&!route&&!performed&&!obstructed&&!waiting){
  if(godWorkshop.record({kind:'activite',target:n.id,venue:view.publicArea?.id||'street',reason:'activity_unverified',minute:Math.floor(life.minute)}))saveLife();
 }
 const repeat=activityTurn?.id===n.id;
 activityTurn={id:n.id,canResume:view.kind==='street'&&(route||view.waiting||!!state.route?.length)&&!performed};
 return npcActivityFact({intent,kind:view.kind,walking:route,obstructed,waiting,destination,performed,repeat,held:state.held===true&&chatNpc?.id===n.id});
}
function hasEarlierLibraryReferral(history){
 return (history||[]).slice(-8).some(m=>m.role==='assistant'&&unsupportedLibraryPhotoReferral(m.content));
}
function recordMissingLibraryPhotos(){
 const existing=godWorkshop.list().some(r=>r.kind==='catalogue'&&r.target==='bibliotheque-event-photos'&&r.state!=='verified');
 if(!existing&&godWorkshop.record({kind:'catalogue',target:'bibliotheque-event-photos',venue:'bibliotheque',reason:'event_album_missing',minute:Math.floor(life.minute)}))saveLife();
 return 'Le catalogue confirme que cet album n’est pas disponible. Le suivi est dans le journal de God.';
}
function openChat(n,opener,{brief=false,resume=false}={}){const availability=life.availability(n.id),plan=life.get(n.id)?.plan;
 if(!availability.canTalk&&!brief){if(plan?.kind==='work')openBusyConversation(n);else toast(availability.reason);return;}
 if(typeof nearbyReplies!=='undefined')nearbyReplies.take(n.id);
 opener=patrolConversationOpener(n,opener,{resume});
residentActivityBeforeTalk={id:n.id,view:explore.residentLocator(n.id,{access:false}),performed:visibleResidentWork(n.id)};activityTurn=null;
chatDictation.cancel();holdChatDraft();$('#chatMore').open=false;$('#chatPrompts').open=false;chatNpc=n;$('#message').value=chatDrafts.get(n.id)||'';shortChatExpires=brief?performance.now()+42000:0;life.meet(n.id,{resume});if(explore.indoors)life.get(n.id).heldInterior={...explore.current};renderChatLife(n);keys={};joy={x:0,y:0};document.body.classList.add('chatting');$('#chat').hidden=false;$('#npcName').textContent=n.name;
 if(!resume)cityRequests.witness(n.id,explore.current?.venueId,life.minute);
 const {view,performed}=residentActivityBeforeTalk;
 const shown=residentWithinReach(n.id)?renderNpcs.find(x=>x.id===n.id):null;
 const status=performed?.waiting?'Attend qu’un poste se libère':performed?'S’interrompt pour te parler':shown?.activityPose?.startsWith('sit-')?'Est assis près de toi':
  shown?.walking&&life.get(n.id)?.held?'Vient de s’arrêter':shown?'Est près de toi':'Tu lui parles';
 $('#playerChatContext').textContent=(airRoof?.label||(explore.current?.venueId?placeNameLife(explore.current.venueId):explore.indoors?'Dans le bâtiment':view.publicArea?.label||'Dans le quartier'))+' · '+status;
 $('#npcRole').textContent=known(n.id,'work')?n.role:'Une personne à découvrir';$('#avatar').textContent=n.name[0];$('#messages').replaceChildren();
 if(!resume&&!opener&&!histories[n.id]?.length&&residentActivityBeforeTalk?.performed)opener='Salut, moi c’est '+n.name+'. '+residentActivityBeforeTalk.performed.spoken;
 if(opener){const h=histories[n.id]||(histories[n.id]=[]);h.push({role:'assistant',content:opener});h.splice(0,h.length,...sanitizeConversationMessages(h));}
 if(!histories[n.id]?.length)histories[n.id]=[{role:'assistant',content:getGreeting(n.id,{discoveredClues:[...discoveredClues],encounters:[...seen],npcMemory:knowledge[n.id]?.memory,life:life.context(n.id),relationship:{...getRelationship(relationships,n.id),npcId:n.id}})}];
 if(!resume&&!brief&&!performed&&shown&&!dialogueRequests.get(n.id)&&typeof arrivalWardrobeRemark==='function'&&typeof playerLookNow==='function'&&!unansweredResidentQuestion(histories[n.id])){
  const h=histories[n.id],remark=arrivalWardrobeRemark(n.id,{playerLook:playerLookNow(),history:h});
  if(remark){h.push({role:'assistant',content:remark});h.splice(0,h.length,...sanitizeConversationMessages(h));}
 }
 for(const m of histories[n.id])if(m.role!=='assistant'||!npcUnsupportedActivity(n.id,m.content))bubble(m.role,m.content);
 if(!resume&&hasEarlierLibraryReferral(histories[n.id])){
  recordMissingLibraryPhotos();bubble('assistant',LIBRARY_EVENT_PHOTO_REPLY);
 }
 if(explore.current?.venueId==='police')appendPatrolRequestControl(n,$('#messages'),null,{allowRelay:true});
 const pending=dialogueRequests.get(n.id);if(pending){pending.waiting=bubble('assistant',n.name+' prépare sa réponse…');}
 else{
  const question=unansweredResidentQuestion(histories[n.id]);
  if(question)showUnansweredQuestion(n.id,question);
 }
 const reading=chatReadPositions.get(n.id);if(Number.isFinite(reading))$('#messages').scrollTop=reading;
 syncChatComposer();seen.add(n.id);$('#visited').textContent=seen.size;$('#progressDots').textContent=Math.round(seen.size/npcs.length*100)+' %';saveLife();if(seen.size===npcs.length)toast('50 rencontres, 50 façons de voir ce monde.')}
function closeChat(){chatLampOffer?.remove();chatLampOffer=null;escortQuestion=null;publicGuideOffer=null;if(objectExchange.open)objectExchange.close();chatDictation.cancel();holdChatDraft();shortChatExpires=0;if(chatNpc){delete life.get(chatNpc.id).heldInterior;life.release(chatNpc.id,{entrusted:typeof escort!=='undefined'&&escort.active?.id===chatNpc.id});}chatNpc=null;residentActivityBeforeTalk=null;activityTurn=null;$('#chat').hidden=true;document.body.classList.remove('chatting')}$('#closeChat').onclick=closeChat;$('#interact').onclick=()=>{if(nearest)openChat(nearest)};$('#chatForm').onsubmit=e=>{e.preventDefault();const txt=$('#message').value.trim();if(!txt||!chatNpc||dialogueRequests.get(chatNpc.id))return;
 if(containsObviousSecret(txt)){toast('Retire le secret avant d’envoyer ce message.');return;}
 const n=chatNpc;$('#message').value='';
 sendMessage(txt).catch(()=>{
  if(chatNpc?.id!==n.id)return;
  if(!$('#message').value)$('#message').value=txt;
  bubble('assistant','Le jeu n’a pas pu traiter ce message. Ton texte est resté dans la zone de saisie.');
  syncChatComposer();
 });
};
const dialogueRequests=createDialogueRequests();
function showUnansweredQuestion(id,question,node=null,message='Cette question n’a pas de réponse enregistrée.'){
 if(!node&&!question)return;
 const flag=node||bubble('assistant',message);
 flag.textContent=message;
 flag.classList.add('error','unanswered-question');
 if(chatNpc?.id===id&&flag.isConnected&&question)flag.append(' ',actionButton('Remettre dans la saisie',()=>{
  if(chatNpc?.id!==id||dialogueRequests.get(id)||unansweredResidentQuestion(histories[id])!==question)return;
  const field=$('#message');
  if(field.value.trim()&&field.value!==question){toast('Ton brouillon est encore là. Vide la saisie si tu veux reprendre cette question.');return;}
  field.value=question;field.focus();
 }));
}

function syncChatComposer(){
 const pending=!!chatNpc&&!!dialogueRequests.get(chatNpc.id);
 $('#send').disabled=pending;
 $('#send').title=pending?'En attente de la réponse':'Envoyer';
 $('#suggestions').hidden=pending;
 if(!pending&&chatNpc)renderConversationSuggestions();
}
let seatingThread=null;
function reviewSeatCase(row){
 if(!directorDialog.open||!started||document.hidden||airPlayer||row.scene!==explore.escortScene()||!assistanceCases.sameOffer(row))return;
 const current=explore.assessSeatHelp(row.seat);
 if(current.scene!==row.scene)return;
 if(current.reason==='seated'){toast(SEAT_DIAGNOSES.seated);return;}
 const minute=Math.floor(life.minute),seat=row.seat||current.seat?.id||null;
 const saved=assistanceCases.report({...row,reason:current.reason,seat,minute});
 if(!saved)return;
 if(saved.changed){godWorkshop.record({kind:'assise',target:current.scene,venue:row.venue,reason:current.reason,minute});saveLife();renderDirector(true);}
 if(!current.seat){toast(SEAT_DIAGNOSES[current.reason]);return;}
 if(!explore.reopenSeatAction(row.scene,current.seat.id))toast('La place a changé. Revérifie l’assise sur place.');
}
function chairMoveAssistance(n,txt){
 if(!isChairMoveRequest(txt)||explore.current?.venueId!=='cafe'||!residentWithinReach(n.id))return false;
 const chair=explore.seats.find(item=>item.movable),scene=explore.escortScene();
 const check=chair&&explore.assessSeatHelp(chair.id);
 if(!check?.seat){
  recordResidentLine(n,txt,SEAT_DIAGNOSES[check?.reason]||'Je ne trouve pas la chaise qu’on peut déplacer ici.');
  return true;
 }
 recordResidentLine(n,txt,'On peut décaler cette chaise si le passage reste libre. Regarde ses options; rien n’a encore bougé.');
 $('#messages').append(actionButton('Voir les options de la chaise',()=>{
  if(chatNpc?.id!==n.id||!worldSession.owned||life.paused||!residentWithinReach(n.id)||explore.escortScene()!==scene)return;
  closeChat();
  if(!explore.reopenSeatAction(scene,chair.id))toast('La place ou le passage a changé. Approche-toi de la chaise pour vérifier.');
 }));
 return true;
}
function seatAssistance(n,txt,container=$('#messages'),busyContext=false){
 if(!started||document.hidden||airPlayer||!explore)return false;
 const follow=seatingThread?.npcId===n.id&&performance.now()-seatingThread.at<90000&&
  isSeatingFollowUp(txt);
 if(!isSeatingRequest(txt)&&!follow)return false;
 const currentScene=explore.escortScene();
 const previous=assistanceCases.list().find(r=>r.scene===currentScene&&!['verified','seated'].includes(r.reason));
 const result=explore.assessSeatHelp(previous?.seat);
 if(!result.scene||(!isSeatingRequest(txt)&&seatingThread.scene!==result.scene))return false;
 seatingThread={npcId:n.id,scene:result.scene,at:performance.now()};
 if(result.reason==='seated'&&previous){
  const line='Tu es déjà assise. Relève-toi pour revérifier la place signalée; ta demande reste ouverte.';
  if(busyContext){container.replaceChildren(document.createTextNode(line));saveLife();}
  else recordResidentLine(n,txt,line);
  return true;
 }
 const entry=assistanceCases.report({scene:result.scene,venue:explore.current?.venueId||null,
  reportedBy:n.id,reason:result.reason,seat:previous?.seat||result.seat?.id||null,minute:Math.floor(life.minute)});
 if(!entry)return false;
 if(['occupied','blocked','unsupported','approach','ready'].includes(result.reason)&&entry.changed)
  godWorkshop.record({kind:'assise',target:result.scene,venue:explore.current?.venueId||null,reason:result.reason,minute:Math.floor(life.minute)});
 const diagnose=SEAT_DIAGNOSES[result.reason];
 if(busyContext){container.replaceChildren(document.createTextNode(diagnose));saveLife();}
 else recordResidentLine(n,txt,diagnose);
 if(entry.changed&&result.reason!=='seated'){
  soundscape.cue('doorbell');
  toast('Le problème de l’assise a été noté.');
 }
 if(result.seat){
  const action=actionButton(result.reason==='ready'?'Essayer cette place':'Repérer cette place',()=>{
   if(!assistanceCases.sameOffer(entry.row)){toast('Le constat a changé. Demande de nouveau quelle place est libre.');return;}
   if(busyContext){if(!busyConversation.open)return;busyConversation.close();}
   else {if(chatNpc?.id!==n.id)return;closeChat();}
   if(!explore.actOnSeatHelp(result.scene,result.seat.id))toast('La place ou le passage a changé. Approche-toi ou demande un nouveau diagnostic.');
  });
  container.append(action);
 }
 return true;
}
function answerEscort(n,text,offer=null,replyHost=null){
 const related=escortQuestion?.id===n.id&&performance.now()<escortQuestion.expires&&
  /^(?:parce que|car |pour |j['’]ai besoin|j['’]ai trouv[ée]|je veux te|j['’]aimerais te)/i.test(text);
 const history=typeof histories==='object'?histories[n.id]:[];
 const barMemory=typeof deferredBarOutings==='undefined'?null:deferredBarOutings;
 const deferredBar=barMemory?barMemory.has(n.id,life.minute):null;
 let req=offer||readEscortRequest(text,{history,deferredBar})||(related?{...escortQuestion.req,reason:true}:null);
 if(!offer&&!related&&req?.kind==='lead'&&!req.venue&&!req.garden&&typeof PLACES==='object'){
  const place=life.get(n.id)?.plan?.place;
  if(Object.hasOwn(PLACES,place))req=readEscortRequest(text,{history,deferredBar,itinerary:{venue:place,name:PLACES[place].name}})||req;
 }
 escortQuestion=null;if(!req)return false;
 const reply=line=>{
  if(replyHost){
   replyHost.textContent=line;
   if(req.outing||req.kind==='outing-memory'||req.kind==='outing-expired'||req.kind==='outing-cancel'){
    const h=histories[n.id]||(histories[n.id]=[]);
    h.push({role:'user',content:text},{role:'assistant',content:line});
    h.splice(0,h.length,...sanitizeConversationMessages(h));saveLife();
   }
  }else{recordResidentLine(n,text,line);const host=$('#messages');host.scrollTop=host.scrollHeight;}
  return true;
 };
 if(req.needsDestination)return reply('Tu veux qu’on aille où exactement ?');
 if(req.kind==='stop'){
  if(escort.active?.id!==n.id)return reply('On ne se suivait pas. Je continue ma journée.');
  finishEscort(escort.stop());return reply('Ça marche. On se revoit plus tard.');
 }
 const seenActor=renderNpcs.find(a=>a.id===n.id),state=life.get(n.id);
 if(!residentWithinReach(n.id)||!seenActor||!state||!explore.escortAuthorized())return reply('Rapproche-toi de moi dans un endroit accessible et on en reparle.');
 // The same live limits apply to a spontaneous invitation and the follow-up.
 // Refuse before evaluating the route, so work never sounds like an agreement.
 if(req.kind==='outing-cancel'){barMemory?.clear(n.id);return reply('D’accord, on laisse tomber le verre.');}
 if(req.kind==='outing-expired')return reply('Ce n’était pas un rendez-vous confirmé. Si tu veux toujours un verre, propose-le-moi à nouveau.');
 if(req.kind==='outing-memory'){
  return reply(escortAvailability(state)
   ?'Oui, on avait parlé d’un verre au Virage. Je ne suis pas libre maintenant; on en reparle quand on se recroise.'
   :'Oui, on avait parlé d’un verre au Virage. Si tu veux y aller maintenant, dis-le-moi et on vérifie si le bar est ouvert.');
 }
 if(req.outing){
  const unavailable=escortAvailability(state,req);
  if(unavailable){
   if(state.plan?.kind==='work'||state.plan?.communityDuty)barMemory?.note(n.id,life.minute);
   return reply(unavailable);
  }
  if(req.later)return reply('On peut en reparler quand on se recroise. Je ne réserve rien pour l’instant.');
 }

 // Named park paths are outdoors. The greenhouse's generic « jardin »
 // storefront alias must not change the destination or apply its opening hours.
 const streetPark=req.garden&&req.garden!=='racines';
 const leadTarget=req.kind==='lead'?(req.door||(req.venue?explore.escortVenueRoute?.(req.venue,req.object):null)||(!streetPark&&!offer&&!explore.indoors?resolveGuideDoor(req.garden==='racines'?'Serre des racines':text,explore.escortStorefronts(seenActor)):null)):null;
 if(req.venue&&!leadTarget)return reply(req.object?'Je n’ai pas de passage dégagé jusqu’au bac partagé depuis ici.':req.venue==='police'?'Je ne peux pas te guider à pied depuis cette pièce. Je peux te donner le Poste de quartier sur le plan.':'Il n’y a pas de trajet accompagné vers ce lieu depuis ici. Tu peux repérer son entrée sur le plan.');
 if(leadTarget?.already)return reply(req.venue==='police'?'On est déjà au Poste de quartier. Vérifions l’accueil; je ne peux pas te promettre que quelqu’un est disponible.':'On est déjà à destination : '+leadTarget.name+'.');
 if(leadTarget?.issue==='loin')return reply((leadTarget.name||'Ce lieu')+' est trop loin pour ce trajet. Repère-le sur le plan.');
 const escortVenue=leadTarget?.doorTarget?.venueId||leadTarget?.streetTarget?.doorTarget?.venueId;
 if(leadTarget?.ambiguous)return reply('Quel commerce exactement? Dis-moi le nom inscrit sur la devanture.');
 if(leadTarget&&(leadTarget.issue||escortVenue&&cityVenueOpenAt(serviceCatalog,escortVenue,life.minute)===false))
  return reply('Ce lieu n’est pas accessible maintenant. On peut choisir un autre endroit.');
 if(leadTarget?.near===false||req.venue&&leadTarget?.doorTarget&&Math.hypot(leadTarget.x-seenActor.x,leadTarget.z-seenActor.z)>37)return reply('C’est trop loin pour ce bout de chemin. Approche-toi du quartier du commerce et on pourra y aller ensemble.');
 if(req.kind==='lead'&&!offer&&/\b(?:chez|appartement|logement privé)\b/i.test(text))return reply('Je peux te guider vers un lieu public. Pour entrer chez quelqu’un, il faut une invitation.');
 const actor={...seenActor,...{plan:state.plan,energy:state.energy,hunger:state.hunger,toilet:state.toilet}},
  tie=getRelationship(relationships,n.id),denial=escortDecision(actor,offer||leadTarget?{...req,reason:true}:req,
   {trust:tie.trust,influence:influence.report(n.id,life.minute)?.influence||0,idle:!escort.active});
 if(denial){
  if(!offer&&!req.reason&&denial.includes('pourquoi'))escortQuestion={id:n.id,req:{...req,...(leadTarget?{door:leadTarget}:{})},expires:performance.now()+90000};
  return reply(denial);
 }
 const garden=req.garden&&!leadTarget?requestedGardenEscort(req,actor):null;
 if(req.garden==='racines'&&!leadTarget)return reply('La Serre des racines est à l’intérieur. Repère son entrée sur le plan; je ne peux pas te guider jusque-là depuis ici.');
 if(req.garden&&!leadTarget&&!garden)return reply('Je n’ai pas de passage dégagé vers cet endroit à partir d’ici.');
 if(garden&&Math.hypot(garden.x-actor.x,garden.z-actor.z)>37)return reply('C’est trop loin pour partir d’ici. Retrouve-moi plus près du jardin.');
 if(garden&&Math.hypot(garden.x-actor.x,garden.z-actor.z)<2.5)return reply('On est déjà près de cet endroit. Regarde autour de toi.');
 const landmark=req.kind==='lead'?offer?.landmark||leadTarget||garden||escortLandmark(actor):null;
 if(landmark&&!escortCanStand(landmark.x,landmark.z))return reply('Le passage devant ce commerce n’est pas dégagé.');
 if(req.kind==='lead'&&!landmark)return reply('Je ne vois pas de repère proche à te montrer d’ici. On peut marcher ensemble si tu veux.');
 if(explore.seated&&explore.standUp?.({silent:true})===false)return reply('On peut partir quand tu as la place pour te lever.');
 if(!escort.start({actor,person:player,scene:explore.escortScene(),kind:req.kind,landmark}))return reply('Attends que je sois sortie du passage avant qu’on parte.');
 if(req.outing)barMemory?.clear(n.id);
 pendingEscort=null;
 if(typeof godIntervention!=='undefined')godIntervention.escortStarted(escort.active);
 reply(req.kind==='lead'?(req.object&&leadTarget&&!leadTarget.exitTarget?(leadTarget.doorTarget?'Suis-moi jusqu’à la Serre des racines. Appuie sur F à la porte, puis je te montre le bac partagé.':'Suis-moi, je te montre le bac partagé.'):leadTarget?(leadTarget.exitTarget?'On sort d’abord ensemble par la porte de la rue. '+(req.venue==='police'?'Je te guide ensuite jusqu’au Poste de quartier.':'Ensuite, suis-moi vers '+landmark.name+'.'):'Je te montre '+landmark.name+'. Je t’attends à la porte. Quand tu y es, appuie sur F et j’entre avec toi.'):'D’accord. Je vais te montrer '+landmark.name+'. Je t’attends si tu prends du retard.'):
  'D’accord, je fais un bout de chemin avec toi. Je te laisse passer devant.');
 if(replyHost)busyConversation.close();else closeChat();
 escortBanner.hidden=false;
 escortDisposition=actor.id+':'+req.kind+':false';
 escortStatus.textContent=req.kind==='lead'?n.name+' te guide · '+landmark.name:n.name+' t’accompagne';
 saveLife();
 return true;
}
function patrolConversationOpener(n,opener,{resume=false}={}){
 if(!resume&&explore.current?.venueId==='police'&&residentWithinReach(n.id)&&neighbourhoodDispatch?.meet(n.id,life.minute))
  return opener||'Salut. L’accueil m’a transmis ta demande. Je suis là pour t’écouter. Qu’est-ce qui s’est passé?';
 return opener;
}
function patrolLine(r){
 if(r?.state==='enroute')return npcName(r.agent)+' a reçu ta demande. Je te préviens quand l’arrivée au Poste de quartier est confirmée.';
 if(r?.state==='present')return npcName(r.agent)+' est arrivé au poste. Approche-toi et parle-lui avec E.';
 if(r?.state==='met')return 'Tu as parlé à la personne envoyée par l’accueil.';
 if(r?.state==='expired')return 'La demande a expiré sans rencontre. Tu peux en faire une autre à l’accueil.';
 return 'Personne n’est libre tout de suite. La demande reste en attente : un appel urgent passe en premier.';
}
function patrolTransitionLine(r,previous){
 if(previous?.agent&&previous.agent!==r?.agent&&previous.opened===r?.opened&&['enroute','present','waiting'].includes(r.state))
  return (urgentPatrolCall(previous.agent,r.updated)?
   'Un appel prioritaire a changé la disponibilité. ':
   'La personne assignée n’est plus disponible. ')+'Ta demande reste ouverte. '+patrolLine(r);
 return patrolLine(r);
}
function confirmedPatrolClerk(n){
 if(explore.current?.venueId!=='police'||!residentWithinReach(n.id))return false;
 const state=getVenueServiceStatus('police',{minute:life.minute,catalog:serviceCatalog,residents:npcs,residentLocations:explore.residentLocations()});
 return state.venueOpen===true&&(state.staffPresentIds.includes(n.id)||state.staffBusyIds.includes(n.id)&&chatNpc?.id===n.id);
}
function requestNeighbourhoodAgent(n){
 if(life.paused||!confirmedPatrolClerk(n))return null;
 return neighbourhoodDispatch.request({clerk:n.id,minute:life.minute,confirmed:true});
}
function showPatrolRequest(host,r){
 host.querySelector?.('.patrol-request-status')?.remove();
 const status=textEl('p',patrolLine(r),'muted');
 status.classList.add('patrol-request-status');status.setAttribute('aria-live','polite');host.append(status);
}
function appendPatrolRequestControl(n,host,replyHost=null,{allowRelay=false}={}){
 const clerk=confirmedPatrolClerk(n);
 if(!host||!clerk&&(!allowRelay||!residentWithinReach(n.id))||host.querySelector?.('.patrol-request-action'))return;
 const control=actionButton(clerk?'Demander qu’un agent vienne te parler':'Transmettre ma demande au poste',()=>{
  if(replyHost?(!busyConversation.open||busyConversation.dataset.residentId!==n.id):chatNpc?.id!==n.id)return;
  handleNeighbourhoodHelp(n,'Peux-tu appeler un agent pour venir me parler?',replyHost);
 });
 control.classList.add('patrol-request-action');host.append(control);
}
function handleNeighbourhoodHelp(n,text,replyHost=null){
 // Device ownership is world equipment, not a model opinion or a contact grant.
 if(typeof personalDeviceQuestion==='function'&&personalDeviceQuestion(text)&&cityPhone.deviceFor(n.id)){
  if(replyHost)replyHost.textContent=RESIDENT_PHONE_LINE;else recordResidentLine(n,text,RESIDENT_PHONE_LINE);
  return true;
 }
 const intent=neighbourhoodHelpIntent(text,{history:histories[n.id],atPost:explore.current?.venueId==='police'});
 if(!intent)return false;
 function reply(line){if(replyHost)replyHost.textContent=line;else recordResidentLine(n,text,line);}
 if(intent==='lead'){
  const result=answerEscort(n,text,null,replyHost);
  if(result&&escort.active?.id===n.id)return true;
 }else if(intent==='status'&&typeof neighbourhoodDispatch!=='undefined'){
  const r=neighbourhoodDispatch?.view();
  reply(neighbourhoodDispatch?.relayView?.()?'Ton message est en attente à l’accueil. Personne ne l’a encore pris en charge.':
   r?patrolLine(r):'Je n’ai pas de demande en cours. Si tu veux, je peux transmettre la tienne au poste.');
  return true;
 }else if(intent==='dispatch'&&typeof neighbourhoodDispatch!=='undefined'){
  const r=requestNeighbourhoodAgent(n);
  if(r){
   reply(patrolLine(r));
   showPatrolRequest(replyHost?$('#busyStewardActions'):$('#messages'),r);
   return true;
  }
  const helped=typeof neighbourhoodDispatch?.requestRelay==='function'&&cityPhone.contactNeighbourhoodPost({
   npcId:n.id,minute:Math.floor(life.minute),present:residentWithinReach(n.id),paused:life.paused,submit:neighbourhoodDispatch.requestRelay});
  if(helped){
   reply(helped.relay?(life.paused?'J’ai noté la demande. Reprends la partie pour que le poste puisse la prendre en charge.':
    'Je te donne un coup de main. J’ai laissé un message au Poste de quartier avec mon téléphone. L’accueil le prendra quand quelqu’un sera libre.'):
    'Oui, je t’aide. L’accueil a pris ta demande. '+patrolLine(helped.case));
   if(helped.case)showPatrolRequest(replyHost?$('#busyStewardActions'):$('#messages'),helped.case);
  }else{
   godIntervention.patrol('access',n.id);
   reply(life.paused?'Je peux t’aider à transmettre la demande dès que tu reprends le jeu.':
    'Oui, je peux t’aider. Rapproche-toi de moi ou passe à l’accueil. Tu n’as pas besoin que ce soit urgent.');
  }
 }else if(intent==='decline-mediation'){
  reply('D’accord, on ne lance pas de médiation. Si tu veux simplement parler à un agent du quartier, je peux lui transmettre ta demande.');
  appendPatrolRequestControl(n,replyHost?$('#busyStewardActions'):$('#messages'),replyHost,{allowRelay:true});
  return true;
 }else if(intent==='concern'){
  reply('Je te prends au sérieux. Est-ce que quelqu’un te menace ici, ou tu cherches un endroit sûr? Je peux transmettre ta demande au Poste de quartier.');
 }else{
  const service=getVenueServiceStatus('police',{minute:life.minute,catalog:serviceCatalog,residents:npcs,residentLocations:explore.residentLocations()});
  const present=service.staffPresentIds.map(npcName),busy=service.staffBusyIds.map(npcName);
  const status=present.length?' À l’accueil en ce moment : '+present.join(' et ')+'.':
   busy.length?' L’accueil est occupé en ce moment.':service.venueOpen?' Il n’y a personne de confirmé au comptoir en ce moment.':
   ' Le poste est fermé'+(service.nextOpeningMinute!=null?' jusqu’à '+cinemaDate(service.nextOpeningMinute):' en ce moment')+'.';
  if(intent==='phone')reply('Il n’y a pas de numéro de police dans ce quartier. Si tu as déjà le numéro de la personne de service, tu peux lui écrire depuis ton téléphone.'+status);
  else reply(typeof neighbourhoodDispatch!=='undefined'&&neighbourhoodDispatch?
   'Le Poste de quartier fait de la médiation. L’accueil peut joindre un agent du quartier pour venir t’écouter, mais il n’y a pas d’équipe d’intervention policière.'+status+' Si tu veux, on peut y aller ensemble quand c’est ouvert.':
   'Le Poste de quartier a un accueil de médiation, pas d’équipe d’intervention policière.'+status+' Si tu veux, on peut y aller ensemble quand c’est ouvert.');
 }
 const host=replyHost?$('#busyStewardActions'):$('#messages');
 if(host&&typeof neighbourhoodDispatch!=='undefined'&&neighbourhoodDispatch&&['desk','concern','phone'].includes(intent))
  appendPatrolRequestControl(n,host,replyHost,{allowRelay:true});
 if(host)host.append(actionButton('Voir le Poste de quartier sur le plan',()=>{
  if(replyHost)busyConversation.close();else closeChat();
  explore.routeToVenue('police');
 }));
 return true;
}
function chatAmbientMatches(source,ticket){
 return chatAmbientTicket?.roomId===source.roomId&&chatAmbientTicket?.commandId===ticket.commandId&&chatAmbientTicket?.revision===ticket.revision;
}
function chatAmbientStatus(ticket,line){
 if(ticket.control.isConnected&&chatNpc?.id===ticket.npcId)ticket.control.textContent=line;
 else toast(line);
}
function handleGalleryAmbientDialogue(n,txt){
 const source=godLightContext();
 if(!supportsGodLighting(source)||!residentWithinReach(n.id))return false;
 if(galleryAmbientDispute(txt)){
  const current=godLighting.read(source);
  if(!current){recordResidentLine(n,txt,'Aucun réglage de l’éclairage général n’a été confirmé depuis l’ouverture du jeu. On peut faire un essai ici.');return true;}
  if(current.state==='awaiting'){recordResidentLine(n,txt,'La commande est encore en attente. Attends que le circuit ait répondu avant de comparer.');return true;}
  chatLampOffer?.remove();chatLampOffer=null;
  const report=markGalleryAmbientDispute(source,current.commandId);
  recordResidentLine(n,txt,!report?'Le signalement ne peut pas être enregistré pour l’instant.':
   'Je ne vais pas te dire que ça a changé. Pour comparer de nouveau, garde le même angle et demande le niveau précédent : '+GOD_LIGHTING_LEVELS[report.before].toLowerCase()+'.');
  return true;
 }
 const intent=galleryAmbientIntent(txt);
 if(!intent)return false;
 chatLampOffer?.remove();chatLampOffer=null;
 if(intent.kind==='clarify'){recordResidentLine(n,txt,'Choisis un seul niveau pour l’éclairage général : faible, normal ou fort.');return true;}
 if(intent.kind==='persistent-only'){recordResidentLine(n,txt,'Le réglage général se conserve. Pour un essai temporaire, demande plutôt la lampe orange ou bleue.');return true;}
 const before=godLighting.setting(source);
 if(before.level===intent.level){recordResidentLine(n,txt,'L’éclairage général est déjà à ce niveau.');return true;}
 if(godLighting.read(source)?.state==='awaiting'){recordResidentLine(n,txt,'Le circuit doit d’abord traiter la commande précédente.');return true;}
 recordResidentLine(n,txt,'Tu peux envoyer ce réglage au circuit. La lumière ne changera qu’une fois la commande traitée.');
 const control=actionButton('Confirmer · Éclairage général · '+GOD_LIGHTING_LEVELS[intent.level].toLowerCase(),()=>{
  if(chatLampOffer!==control||!control.isConnected||chatNpc?.id!==n.id)return;
  const actual=godLightContext(),permitted=worldSession.owned&&residentWithinReach(n.id)&&explore.escortAuthorized()&&actual.roomId===source.roomId;
  const result=godLighting.request({...actual,permitted,level:intent.level,expectedRevision:before.revision});
  control.disabled=true;chatLampOffer=null;
  if(result.state!=='awaiting'){control.textContent='Commande non appliquée';return;}
  control.textContent='En attente du circuit…';
  chatAmbientTicket={roomId:actual.roomId,commandId:result.commandId,revision:result.revision,npcId:n.id,control,expires:null};
 });
 chatLampOffer=control;$('#messages').append(control);$('#messages').scrollTop=$('#messages').scrollHeight;
 return true;
}
function handleGalleryLampDialogue(n,txt){
 const source=godLightContext();
 if(!supportsGodLighting(source)||!residentWithinReach(n.id))return false;
 const intent=galleryLampIntent(txt);
 if(!intent)return false;
 chatLampOffer?.remove();chatLampOffer=null;
 if(intent.kind==='clarify'){
  recordResidentLine(n,txt,'Choisis une lampe, gauche orange ou droite bleue, et un seul niveau : faible, normal ou fort.');
  return true;
 }
 const offer=offerGalleryLamp(godLighting,source,intent);
 if(!offer){
  recordResidentLine(n,txt,'Ce réglage ne changerait rien ou cette lampe est déjà en essai. Rien n’a bougé.');
  return true;
 }
 const lamp=GALLERY_LAMPS.find(x=>x.id===offer.lampId),label=GOD_LIGHTING_LEVELS[offer.level].toLowerCase();
 recordResidentLine(n,txt,'Tu peux régler la '+lamp.label.toLowerCase()+' à ce niveau. La commande ne touche pas l’autre lampe. Confirme pour appliquer.');
 const control=actionButton((offer.temporary?'Essayer':'Régler')+' · '+lamp.label+' · '+label,()=>{
  if(chatLampOffer!==control||!control.isConnected||chatNpc?.id!==n.id)return;
  const actual=godLightContext();
  const permitted=worldSession.owned&&!document.hidden&&!life.paused&&residentWithinReach(n.id)&&explore.escortAuthorized();
  const result=confirmGalleryLamp(godLighting,{...actual,permitted},offer);
  control.disabled=true;chatLampOffer=null;
  if(!result){control.textContent='Commande non appliquée';toast('Le réglage n’a pas changé. Refais la demande sur place.');return;}
  chatLampObservation=null;
  const evidence=galleryLampChanged({...actual,lampId:lamp.id},result.before);
  if(evidence?.outcome==='awaiting')chatLampObservation={roomId:actual.roomId,lampId:lamp.id,stamp:evidence.stamp,expires:performance.now()/1000+35};
  closeChat();
  toast(evidence?.outcome==='awaiting'?'Réglage appliqué. Garde les deux plaques en vue pour vérifier l’effet.':'Réglage appliqué, mais aucune image de référence ne permet de confirmer l’effet.');
 });
 chatLampOffer=control;$('#messages').append(control);$('#messages').scrollTop=$('#messages').scrollHeight;
 return true;
}
function directSceneStamp(n){
 const loc=typeof residentPresence==='function'?residentPresence(n):null;
 const spot=loc?.loc,publicArea=loc?.publicArea?.id;
 return JSON.stringify([explore.escortScene?.()??null,explore.sceneVisitRevision?.()??null,loc?.kind??null,spot?.buildingId??null,
  spot?.venueId??null,spot?.residentId??null,spot?.floor??null,publicArea??null]);
}
function hearPlayerEmotion(n,text){
 if(typeof worldSession!=='undefined'&&worldSession.owned&&!life.paused&&!document.hidden&&
    residentEmotions.hear({speakerId:'cindy',listenerId:n.id,text,minute:life.minute}))saveLife();
}
async function sendMessage(txt){
 function sameUnrequestedReply(history,reply,question){
  const q=String(question??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
   .replace(/[’‘]/g,"'").trim()
   .replace(/^(?:stp|s'il te plait|s'il vous plait)[ ,:]+/,'');
  // Acknowledge a requested replay, not a remark about a loop or quoted instructions.
  const request=q.replace(/^(?:est-ce que )?(?:peux[- ]tu|pourrais[- ]tu|tu peux|tu pourrais|pouvez[- ]vous|vous pouvez) (?:me |nous )?/,'');
  const wantsSimpler=/^(?:simplifie(?:r|z)?|reformule(?:r|z)?)\b|\b(?:en mots plus simples|plus simplement)\b/.test(request);
  const negative=/^(?:ne |n')|^(?:repete(?:r|z)?|redis|redire|redites|reexplique(?:r|z)?)(?:[- ](?:moi|nous|le|la|ca))* (?:pas|jamais|plus)\b/.test(request);
  if(!wantsSimpler&&!negative&&(
     /^(?:repete(?:r|z)?|redis|redire|redites|reexplique(?:r|z)?)\b/.test(request)||
     /^(?:dis|dire|dites|explique(?:r|z)?)(?:[- ](?:moi|nous|le|la|ca))*[ ,]+encore\b/.test(request)||
     /^(?:(?:on peut|peut-on|on pourrait|pourrait-on) )?(?:refais|refaites|refaire|reprends|reprenez|reprendre)(?:[- ](?:moi|nous|la|le))* (?:l[' ]|une? |cette |la )?(?:etape|exercice|manipulation)\b/.test(request)))return false;
  const last=history.findLast(row=>row.role==='assistant')?.content;
  const norm=value=>String(value??'').normalize('NFC').replace(/[’‘]/g,"'").replace(/[“”]/g,'"').replace(/\s+/g,' ').trim();
  const candidate=norm(reply);
  return candidate.length>0&&norm(last)===candidate;
 }
 // Only classify complete, recognized filler. Uncertain or unfamiliar
 // responses remain untouched; a specific limit is a legitimate answer.
 function isPreciseQuestionDeflection(question,reply){
  const fold=value=>String(value??'').normalize('NFD').replace(/\p{M}/gu,'')
   .toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
  const q=fold(question),line=fold(reply).replace(/[.!…]+$/,'').trim();
  if(!/^(?:qui|ou|quand|a quelle heure|quel jour)\s+\S+/.test(q)||q.length>240)return false;
  return /^(?:on|nous) (?:devra|doit|pourra|va) (?:en reparler|y revenir|regarder ca|voir ca)(?: (?:plus tard|ensemble))?$/.test(line)||
   /^(?:c'est|voila) (?:un point|une chose|une question) (?:important[e]?|a clarifier|dont il faut parler)$/.test(line)||
   /^(?:il faut|il faudra) (?:en reparler|y revenir|prendre le temps d'en parler|regarder ca)(?: (?:plus tard|ensemble))?$/.test(line);
 }
 if(!chatNpc||dialogueRequests.get(chatNpc.id))return;
 if(containsObviousSecret(txt)){toast('Ce message semble contenir un secret. Retirez-le avant de parler : il n’a été ni envoyé ni sauvegardé.');return;}
 const n=chatNpc;cityRequests.witness(n.id,explore.current?.venueId,life.minute);if(typeof txt!=='string'||!txt.trim()||txt.length>700)return;
 // A live room complaint must reach the actual dossier before the conversational fallback.
 if(explore.current?.venueId==='cinema'&&cinemaComplaint(txt)&&cinemaIntent(n,txt,{complaintOnly:true}))return;
 const blackScreen=typeof projectionPromises!=='undefined'?projectionPromises.correctBlackScreen?.({resident:n.id,question:txt,history:histories[n.id]}):null;
 if(blackScreen){recordResidentLine(n,txt,blackScreen);return;}
 if(npcOverseerReference(txt)){recordResidentLine(n,txt,npcUnknownReference(n.id));return;}
 if(typeof hearPlayerEmotion==='function')hearPlayerEmotion(n,txt);
 if(typeof handleGalleryAmbientDialogue==='function'&&typeof godLightContext==='function'&&handleGalleryAmbientDialogue(n,txt))return;
 if(typeof handleGalleryLampDialogue==='function'&&typeof godLightContext==='function'&&handleGalleryLampDialogue(n,txt))return;
 if(typeof handleNeighbourhoodHelp==='function'&&handleNeighbourhoodHelp(n,txt))return;
 const pickup=typeof residentPickupReply==='function'?residentPickupReply({
  speaker:life.get(n.id),input:txt,history:histories[n.id],roster:npcs,
  seenNow:observedResidentHere,canShare:shareableResidentVenue,unavailable:escortAvailability,
  canText:id=>{
   if(life.paused||!residentWithinReach(n.id))return false;
   const tie=citySocial.relation(n.id,id)||{};
   return willingToRelay({...tie,
    professional:tie.professional||tie.colleague||0,trust:getRelationship(relationships,n.id).trust,
    sociability:phoneTemperament(n).sociability});
  }
 }):null;
 if(pickup){recordResidentLine(n,txt,pickup.text);return;}
 if(typeof handleContactHelp==='function'&&handleContactHelp(n,txt))return;
 const item=npcGroundedObjectQuestion(txt);
 if(item==='notes'){recordResidentLine(n,txt,'Je n’ai pas de notes sorties à te montrer en ce moment.');return;}
 if(n.id==='enzo'&&/\b(?:planche|skate)\b/i.test(txt)&&/\b(?:command\w*|réapprovision\w*|reapprovision\w*|stock)\b/i.test(txt)){
  const reply=supply.publicReply(n.id,txt,{minute:life.minute,locate:groundedSocialLocation,paused:life.paused});
  if(reply){recordResidentLine(n,txt,reply);return;}
 }
 const skateContext=(histories[n.id]||[]).slice(-6).some(m=>/planche|skate/i.test(m.content));
 if(npcSkateActivityQuestion(txt,skateContext,n.id==='rio')){
  const observed=residentActivityBeforeTalk?.id===n.id?residentActivityBeforeTalk.performed:visibleResidentWork(n.id);
  const reply=observed?.detail?.includes('La planche')?observed.spoken:n.id==='rio'?'Non, je ne suis pas en train de faire une figure. Si tu ne vois pas la planche, c’est que je ne l’ai pas sortie ici.':'Je ne suis pas sur une planche en ce moment.';
  recordResidentLine(n,txt,reply);return;
 }
 if(item==='plant'&&n.id==='finn'){recordResidentLine(n,txt,'Je n’ai pas de graine à planter ici. Si tu veux voir les bacs, ils sont à la Serre des racines.');return;}
 if(n.id==='hugo'){
  const q=txt.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  const at=residentActivityBeforeTalk?.id===n.id?residentActivityBeforeTalk.performed:visibleResidentWork(n.id);
  if(/\b(?:lumieres?|projecteur)\b/.test(q)&&/\b(?:ici|voi[st]|allum|montre|ou|attend)/.test(q)||
     activityTurn?.id===n.id&&/\b(?:aps ici|pas ici|endroit|attendai|mieux a faire|meixu a faire)\b/.test(q)){
   const prep=at?.spoken?.includes('projecteur portatif');
   recordResidentLine(n,txt,prep?'Je règle l’objectif ici, à l’établi. Le projecteur est devant moi, mais aucune séance n’a commencé.':'Tu as raison : je ne projette rien ici. Quand je prépare un appareil, je le fais à l’établi. Pour une séance, c’est au cinéma.');
   return;
  }
 }
 if(isResonanceIllustrationRequest(txt)&&streetSpaces.spaces.some(s=>s.id==='east-resonance')){
  if(!genresFor(n.id).includes('image')){
   recordResidentLine(n,txt,'Demande à Diego : il réalise des planches du quartier. Rien n’a encore été commandé.');
   return;
  }
  if(getRelationship(relationships,n.id).trust<1){
   recordResidentLine(n,txt,'Je connais ces membranes. Apprenons d’abord à nous connaître un peu avant de passer une commande.');
   return;
  }
  recordResidentLine(n,txt,'Je peux dessiner les membranes du Jardin des résonances. Si tu confirmes, je ferai la planche à la Galerie, puis je l’apporterai à Rémy. Ce sera une illustration, pas une photo.');
  const offer=actionButton('Commander la planche du Jardin',()=>{
   if(chatNpc?.id!==n.id||!worldSession.owned||!residentWithinReach(n.id)||life.paused){
    toast('Il faut être avec l’artiste et avoir repris la partie pour confirmer.');return;
   }
   const r=cityRequests.mediaRequest(n.id,'image',RESONANCE_LIBRARY_STYLE,true,life.minute,{library:true});
   if(!r.ok){toast(r.reason);return;}
   offer.disabled=true;offer.textContent=r.existing?'Projet déjà enregistré':'Projet accepté';
   saveLife();toast(r.existing?'Cette planche est déjà dans le suivi des créations.':'La planche est en commande. Elle paraîtra après sa remise à Rémy.');
  });
  $('#messages').append(offer);return;
 }
 if(concreteMoveRequest(n,txt))return;
 const physical=observedActivityAnswer(n,txt);if(physical){
  recordResidentLine(n,txt,physical);
  if(activityTurn?.canResume)$('#messages').append(actionButton('Laisser '+n.name+' reprendre son chemin',()=>{
   if(chatNpc?.id!==n.id)return;closeChat();saveLife();
  }));
  return;
 }
 if(airAddressAnswer(n,txt))return;
 const address=localWhereabouts(n,txt);if(address){recordResidentLine(n,txt,address.text);return;}
 const recollection=doorVisitMemoryReply({question:txt,minute:life.minute,lookup:()=>daybook.lastDoorVisit(n.id,life.minute)});
 if(recollection){recordResidentLine(n,txt,recollection);return;}
 if(typeof offerContainerByText==='function'&&offerContainerByText(n,txt))return;
 if(typeof publicGuideOffer!=='undefined'&&publicGuideOffer?.id===n.id){
  const ticket=publicGuideOffer;publicGuideOffer=null;
  if(ticket.scene===explore.escortScene()&&performance.now()<=ticket.expires&&acceptsPublicDirectionEscort(txt)&&answerEscort(n,txt,ticket.request))return;
 }
 if(answerEscort(n,txt))return;
 if(chairMoveAssistance(n,txt)||seatAssistance(n,txt))return;
 if(n.id==='noor'&&typeof cityRequests!=='undefined'&&/\b(?:expos|accroch)\w*\b/i.test(txt)&&/\b(?:illustration|affiche|dessin|planche|oeuvre|œuvre)\b/i.test(txt)){
  const {work:r,issue}=selectPublicExhibition(cityRequests.media(),txt),atBar=explore.current?.venueId==='bar'&&residentWithinReach(n.id)&&explore.confirmedWorkPresence(n.id,'bar');
  const result=r?cityRequests.proposeExhibit(r.id,life.minute,{keeper:n.id,present:atBar===true}):null;
  recordResidentLine(n,txt,!result?(issue==='declined'?'D’accord, je ne réserve rien.':issue==='ambiguous'?'Quel titre veux-tu exposer ? Je ne réserve pas le cadre avant de savoir quelle illustration tu veux.':issue==='unpublished'?'Je ne trouve pas cette illustration parmi les œuvres déposées à la Mnémothèque. Rien n’a été réservé.':'Aucune illustration n’est encore déposée à la Mnémothèque.'):exhibitReservationLine(result,result.ok?npcName(result.courier):''));
  return;
 }
 if(typeof publicLibraryProjectReply==='function'){
  const catalogue=publicLibraryProjectReply(cityRequests.media(),{resident:n.id,question:txt});
  if(catalogue){
   const timing=typeof libraryDepositLine==='function'?libraryDepositLine(cityRequests.libraryDepositStatus(catalogue.id,life.minute)):'';
   recordResidentLine(n,txt,catalogue.text+(timing?' '+timing:''));
   if(catalogue.published)$('#messages').append(actionButton('Voir la Mnémothèque sur le plan',()=>{closeChat();explore.routeToVenue('bibliotheque');}));
   return;
  }
 }
 if(playerRequestIntent(n,txt))return;
 if(typeof localCreativeOffer==='function'&&localCreativeOffer(n,txt))return;
 const localUtility=typeof phoneIntent==='function'?phoneIntent(n,txt):false;
 if(localUtility)return;
 const referral=typeof localReferral==='function'?localReferral(n,txt):null;
 if(referral){recordResidentLine(n,txt,referral.text);return;}
 const influenceOptions={paused:life.paused,trust:getRelationship(relationships,n.id).trust,influence:influence.report(n.id,life.minute)?.influence||0};
 const tipsy=alcohol.report(n.id).stage>=3?'Je tiens mal le fil, là. Reviens me voir quand j’aurai récupéré.':null;
 const supplyReply=tipsy||supply.publicReply(n.id,txt,{minute:life.minute,locate:locateNeighbour,paused:life.paused});
 const influenceReply=(supplyReply?{text:supplyReply}:null)||crafting.interact(n.id,txt,life.minute,influenceOptions)||influence.interact(n.id,txt,life.minute,influenceOptions);
 const localReply=influenceReply||(/comment.{0,32}(revenir|rentrer)|\boù suis[- ]je\b|pourquoi.{0,14}(arriv|ici)/i.test(txt)?null:cityStories.ask(n.id,txt,life.minute));
 const directorReply=!localReply?(personalInitiatives.reply(n.id,txt)||cityDirector.publicReply(n.id,txt)):null;
 if(localReply||directorReply){
  const line=localReply?.text||directorReply,spoken=npcOverseerReference(line)?npcUnknownReference(n.id):line;
  if(influenceReply?.changed===true)relationships=advanceRelationship(relationships,{npcId:n.id,message:txt,day:worldDay(life.minute)}).state;
  bubble('user',txt);bubble('assistant',spoken);
  const h=histories[n.id]||(histories[n.id]=[]);h.push({role:'user',content:txt},{role:'assistant',content:spoken});
  h.splice(0,h.length,...sanitizeConversationMessages(h));if(influenceReply)renderChatLife(n);updateMode('game');saveLife();renderConversationSuggestions();return;
 }
 const topic=typeof publicObjectQuestion==='function'?publicObjectQuestion(txt,histories[n.id]||[]):null;
 const publicPlace=id=>id==='street'||id!=='seuil'&&Object.hasOwn(PLACES,id);
 const recentTalk=topic?neighbourLife.objectTalk(n.id,topic,Math.floor(life.minute),publicPlace):null;
 const objectTalk=topic?(recentTalk?.match==='exact'?recentTalk:citizenMemory.objectRecall(n.id,topic,Math.floor(life.minute),publicPlace)||recentTalk):null;
 const socialQuestion=/\b(?:sujet|souviens|parlais|parliez|discutais|discutiez)\b|(?:de quoi).{0,35}(?:parl|discut)/i.test(txt);
 const socialRecall=socialQuestion&&typeof citizenMemory!=='undefined'?citizenMemory.subjects(n.id,{minute:Math.floor(life.minute),publicPlace,
  partner:npcs.find(p=>p.id!==n.id&&txt.toLocaleLowerCase('fr').includes(p.name.toLocaleLowerCase('fr')))?.id}):[];
 const sceneQuestion=!!topic||/\b(?:ici|vois|voit|ressemb|apparenc|boi[ts]|boisson|objet|regard|autour|sommes|situe|termin|fini|déjà fait)\w*\b|(?:où|ou) (?:on|suis[- ]je|es[- ]tu)/i.test(txt);
 const sceneAtSend=sceneQuestion?directSceneStamp(n):null;
 const currentHistory=histories[n.id]||[];
 const openQuestion=currentHistory.at(-1);
 const dialogueCase=openQuestion?.role==='user'&&godWorkshop.list().find(row=>
  row.kind==='dialogue'&&row.target===n.id&&row.state==='diagnostic');
 const retryPrecise=dialogueCase?.reason==='precise_question_unanswered'&&openQuestion?.content===txt;
 const repair=dialogueCase?.reason==='repeated_reply'||retryPrecise;
 const lastSpoken=currentHistory.findLastIndex(row=>row.role==='assistant');
 const wireHistory=repair?currentHistory.filter((row,i)=>i<=lastSpoken||row.role!=='user'||row.content!==txt):currentHistory;
 const {encode}=boundedDialoguePayload({...(repair?{dialogueRepair:'repetition'}:{}),...(objectTalk?{objectTalk}:{}),...(socialRecall.length?{socialRecall}:{}),npc:n.id,withThought:true,messages:[...wireHistory,{role:'user',content:txt}],...(typeof playerLookNow==='function'&&residentWithinReach(n.id)?{playerLook:playerLookNow()}:{}),localOnly:true,dialogueDepth:typeof dialogueDepth==='string'?dialogueDepth:'concis',life:life.context(n.id),...(typeof residentGoals!=='undefined'&&residentGoals?.currentIntent(n.id,life.minute)?{goalIntentStep:residentGoals.currentIntent(n.id,life.minute).index}:{}),...(typeof sceneWorldEvidence==='function'&&sceneQuestion?{world:sceneWorldEvidence([n.id])}:{}),discoveredClues:[...discoveredClues].filter(id=>!id.startsWith('seuil_opening_')),encounters:[...seen],campaign:explore.snapshot().campaign,experiences:explore.experiencePayload(n.id),narrative:explore.narrativePayload?.(n.id),npcMemory:knowledge[n.id]?.memory,relationships:{version:1,npcs:relationships.npcs[n.id]?{[n.id]:relationships.npcs[n.id]}:{}},relationshipDay:worldDay(life.minute)});
 const request=dialogueRequests.start(n.id,conversationMemory.revision(n.id));
 request.nearbyScene=explore.escortScene?.();
 syncChatComposer();
 const history=histories[n.id]||(histories[n.id]=[]);
 if(!retryPrecise){bubble('user',txt);history.push({role:'user',content:txt});}
 const messages=sanitizeConversationMessages(history);
 history.splice(0,history.length,...messages);
 saveLife();
 const pendingLine=n.name+' prépare sa réponse…';
 const unresolved=retryPrecise?$('#messages').lastElementChild:null;
 if(unresolved?.classList.contains('unanswered-question')){
  unresolved.classList.remove('error','unanswered-question');
  unresolved.textContent=pendingLine;request.waiting=unresolved;
 }else request.waiting=bubble('assistant',pendingLine);
 const stillCurrent=()=>dialogueRequests.get(n.id)===request&&conversationMemory.isCurrent(n.id,request.revision);
 const keepIfMoved=()=>{
  if(sceneAtSend===null||directSceneStamp(n)===sceneAtSend)return false;
  showUnansweredQuestion(n.id,txt,request.waiting,'Le lieu a changé pendant la réponse. Cette action n’est pas confirmée. Ta question reste dans le fil.');
  saveLife();return true;
 };
 try{
  let data=await request.run(async signal=>{
   const ticket=directAPIPermit();
   const permit=typeof ticket==='boolean'?ticket:await ticket;
   if(signal.aborted)throw signal.reason;
   const res=await fetch('/api/chat',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:encode(!permit)});
   if(typeof noteProviderUsage==='function')noteProviderUsage('dialogue',res);
   return decodeDialogueResponse(res);
  });
  if(npcOverseerReference(data.reply))data={reply:npcUnknownReference(n.id),mode:'demo'};
  else if(typeof deniesPersonalDevice==='function'&&deniesPersonalDevice(data.reply))data={reply:RESIDENT_PHONE_LINE,mode:'demo'};
  else if(npcUnbackedEscort(data.reply))data={reply:'Je ne peux pas te dire qu’on part sans avoir réglé où et quand.',mode:'demo'};
  else if(npcUnsupportedActivity(n.id,data.reply))data={reply:'Je n’ai pas de manipulation à te montrer ici.',mode:'demo'};
  if(!stillCurrent())return;
  if(keepIfMoved())return;
  if(containsObviousSecret(data.reply)){request.waiting.classList.add('error');request.waiting.textContent='Réponse masquée : elle semble contenir un secret et n’a pas été conservée.';return;}
  if(sameUnrequestedReply(messages,data.reply,txt)){
   godWorkshop.record({kind:'dialogue',target:n.id,reason:'repeated_reply',minute:Math.floor(life.minute)});
   showUnansweredQuestion(n.id,txt,request.waiting,'La réponse s’est répétée sans rien ajouter. Ta question reste dans le fil.');
   saveLife();return;
  }
  if(isPreciseQuestionDeflection(txt,data.reply)){
   godWorkshop.record({kind:'dialogue',target:n.id,reason:'precise_question_unanswered',minute:Math.floor(life.minute)});
   showUnansweredQuestion(n.id,txt,request.waiting,'La réponse n’a pas donné le détail demandé. Ta question reste dans le fil.');
   saveLife();return;
  }
  if(typeof unverifiedPatrolClaim==='function'&&unverifiedPatrolClaim(data.reply)){
   const call=neighbourhoodDispatch?.view();
   if(!call)godIntervention.patrol('access',n.id);
   data={reply:call?patrolLine(call):'Je me suis avancé. Aucune demande n’a été envoyée. La personne de service au Poste de quartier peut la transmettre.',mode:'demo'};
  }
  {const reply=projectionPromises.observe({resident:n.id,line:data.reply,minute:Math.floor(life.minute)});
   if(reply!==data.reply)data={reply,mode:'demo'};}
  if(data.mode!=='game')godWorkshop.verify({kind:'dialogue',target:n.id,proof:'reply_json',minute:Math.floor(life.minute)});
  const thought=data.mode==='openai'&&typeof data.thought==='string'?safeFictionalThought(data.thought):'';
  if(typeof recordMissingLibraryPhotos==='function'&&(data.missingLibraryPhotos===true||
   typeof unsupportedLibraryPhotoReferral==='function'&&unsupportedLibraryPhotoReferral(data.reply))){
   recordMissingLibraryPhotos();data={...data,reply:LIBRARY_EVENT_PHOTO_REPLY,mode:'demo',thought:undefined};
  }
  const creative=typeof creativeSpokenOffer==='function'?creativeSpokenOffer(n.id,data.reply):null;
  if(creative?.allowed===false)data={...data,reply:'Je me suis avancé. Je ne crée pas ce format ici, et rien n’a été commandé.',mode:'demo',thought:undefined};
  request.waiting.textContent=data.reply;
  if(creative?.allowed&&typeof appendCreativeOffer==='function')appendCreativeOffer(n,creative.format,txt);
  if(chatNpc?.id===n.id&&typeof libraryPhotoQuestion==='function'&&(data.missingLibraryPhotos||libraryPhotoQuestion(txt,(histories[n.id]||[]).slice(-6).filter(m=>m.role==='assistant').map(m=>m.content).join(' ')))){
   $('#messages').append(actionButton('Proposer une illustration pour la Mnémothèque',()=>{
    if(chatNpc?.id!==n.id)return;
    const artist=genresFor(n.id).includes('image')?n:life.get('diego');
    if(!residentWithinReach(artist.id)){
     toast('Présente l’idée à '+artist.name+'. La commande n’est pas encore lancée.');return;
    }
    const r=cityRequests.mediaRequest(artist.id,'image','lumineux',true,life.minute,{library:true});
    if(!r.ok){toast(r.reason);return;}
    saveLife();toast('Projet accepté : illustration à créer en atelier, puis à remettre à Rémy pour le catalogue.');
   }));
  }
  if(data.coherence==='unconfirmed_item'||data.coherence==='denied_public_exchange'&&topic&&objectTalk){
   const at=Math.floor(life.minute);
   godWorkshop.record({kind:'coherence',target:n.id,reason:data.coherence,minute:at});
   godWorkshop.verify({kind:'coherence',target:n.id,proof:'coherent_reply',minute:at});
  }
  if(chatNpc?.id===n.id)chatVoiceUntil=performance.now()+2400;
  if(data.relationshipState){const partial=createRelationships(data.relationshipState);if(partial.npcs[n.id])relationships=createRelationships({version:1,npcs:{...relationships.npcs,[n.id]:partial.npcs[n.id]}});if(data.invitation?.status==='granted')toast('Invitation reçue de '+n.name+'. Le lieu est maintenant accessible.');else if(data.invitation?.status==='declined')toast(data.invitation.kind==='withdrawal'?'Invitation retirée.':'La visite privée n’est pas encore autorisée.');}
  if(data.npcMemory?.npcId===n.id){const k=knowledge[n.id]||(knowledge[n.id]={flags:[],notes:[]});k.memory=getNPCPerception({npcId:n.id,npcMemory:data.npcMemory,discoveredClues:[...discoveredClues]}).memory;}
  rememberDiscovery(n,txt,data.reply,data.reveals,data.discoveries);
  if(data.clue)discoverClue(data.clue);
  if(chatNpc?.id===n.id&&/arriv|temps|passage|retour|mission|indice|suis|ann.e|où|origine|seuil|trace/i.test(txt)){explore.campaignEvent({type:'talk',npcId:n.id});}
  history.push({role:'assistant',content:data.reply,...(thought?{thought}:{})});
  history.splice(0,history.length,...sanitizeConversationMessages(history));
  if(chatNpc?.id===n.id){if(!request.waiting.isConnected)bubble('assistant',data.reply);renderChatLife(n);}
  else if(typeof queueNearbyReply==='function')queueNearbyReply(n,data.reply,request);
  if(data.mode==='game'&&data.relationshipState&&typeof observePrivateVisitDecision==='function')observePrivateVisitDecision(n,data.invitation);
  if(typeof offerPublicVisitAlternative==='function')offerPublicVisitAlternative(n,data.invitation);
  if(chatNpc?.id===n.id)updateMode(data.mode,data.fallback==='openai_unavailable');saveLife();
 }catch(err){
  if(stillCurrent()){
   if(keepIfMoved())return;
   if(dialogueFailureCode(err)==='provider_spend_limit'){
    showUnansweredQuestion(n.id,txt,request.waiting,'OpenAI n’a pas répondu : limite de dépenses atteinte. Ta question reste dans le fil.');
    saveLife();return;
   }
   const caseRow=godWorkshop.record({kind:'dialogue',target:n.id,venue:explore.current?.venueId||null,
    reason:dialogueFailureCode(err),minute:Math.floor(life.minute)});
   const local=getDemoDialogue({npcId:n.id,...(typeof playerLookNow==='function'&&residentWithinReach(n.id)?{playerLook:playerLookNow()}:{}),message:txt,history:messages,life:life.context(n.id),discoveredClues:[...discoveredClues],encounters:[...seen]});
   const useful=local.engagement!=='unrecognized'&&typeof local.reply==='string'&&!sameUnrequestedReply(messages,local.reply,txt)&&!isPreciseQuestionDeflection(txt,local.reply)&&!npcUnsupportedActivity(n.id,local.reply)&&!containsObviousSecret(local.reply)&&!local.clue;
   if(useful){
    const reply=projectionPromises.observe({resident:n.id,line:local.reply,minute:Math.floor(life.minute)});
    request.waiting.textContent=reply;
    if(chatNpc?.id===n.id)chatVoiceUntil=performance.now()+2400;
    history.push({role:'assistant',content:reply});history.splice(0,history.length,...sanitizeConversationMessages(history));
    if(typeof queueNearbyReply==='function')queueNearbyReply(n,reply,request);
   }else{
    showUnansweredQuestion(n.id,txt,request.waiting,'La réponse n’est pas arrivée. Ta question est encore dans le fil.');
   }
   if(caseRow)toast('Le problème de dialogue a été noté.');
   if(chatNpc?.id===n.id)updateMode('demo',true);saveLife();
  }
 }finally{
  dialogueRequests.finish(request);
  if(chatNpc?.id===n.id){syncChatComposer();$('#messages').scrollTop=$('#messages').scrollHeight;}

 }
}
function stopNeighbourAI(){
 neighbourAIRequests.cancel('neighbours');
 if(neighbourSpeechStatus==='requesting'){
  neighbourSpeechStatus='waiting';showNeighbourSpeechStatus();
 }
}
function stopSessionAI(){
 stopNeighbourAI();stopGodMission();godGeneralRequest?.abort();
 dialogueRequests.cancelAll(request=>{
  if(request.waiting?.isConnected)showUnansweredQuestion(request.npcId,unansweredResidentQuestion(histories[request.npcId]),
  request.waiting,'Réponse interrompue. Ta question reste dans le fil; aucun renvoi automatique.');
 });
 syncChatComposer();
}
function noteProviderUsage(lane,response){
 if(!qaMode&&providerSpendGate.apply(lane,response,apiFunctions)){
  refreshAPIBudgetLabel();showNeighbourSpeechStatus();
 }
 if(!qaMode)void providerReadout.ingest(lane,response).then(added=>{if(added)refreshAPIBudgetLabel();});
}
function refreshAPIBudgetLabel(){
 const node=$('#gameAPIStatus'),box=$('#gameUseOpenAI'),q=apiBudget.read();if(!node||!box)return;
 box.disabled=!apiAvailable;
 node.textContent=!apiAvailable?'Clé OpenAI non disponible dans cette session. Pas de création libre entre PNJ; les échanges liés aux actions du jeu restent disponibles.':!q?'Compteur indisponible dans ce navigateur. OpenAI peut continuer à être utilisé.':
 `${q.total} tentatives autorisées ce mois dans ce navigateur, dont ${q.neighbours} entre PNJ. Aucun plafond mensuel du jeu. Les frais et limites d’OpenAI restent applicables.`;
 if(apiAvailable&&q){
  const {lanes:rows,latest}=providerReadout.read(),labels={dialogue:'Avec toi',neighbours:'Entre habitants',god:'God'};
  const receipts=Object.entries(rows).filter(([,r])=>r.observed||r.unknown).map(([lane,r])=>labels[lane]+
   ' : '+r.input.toLocaleString('fr-CA')+' jetons reçus en entrée, '+r.output.toLocaleString('fr-CA')+' en sortie'+(r.unknown?' · '+r.unknown+' retour(s) sans chiffres':''));
  if(['dialogue','neighbours','god'].some(lane=>providerSpendGate.status(lane)))node.textContent+=' '+providerSpendLine;
  if(configuredAPIModel)node.textContent+=' Toi, God et ses Angels : '+configuredAPIModel+'.';
  if(neighbourModel)node.textContent+=' Entre habitants : '+neighbourModel+'.';
  const samples=Object.entries(latest).map(([lane,sample])=>labels[lane]+' : '+sample.model+' · '+(sample.ms/1000).toLocaleString('fr-CA',{maximumFractionDigits:1})+' s');
  if(samples.length)node.textContent+=' Dernier retour identifié par voie (temps côté serveur, pas une moyenne) : '+samples.join(' ; ')+'.';
  if(receipts.length)node.textContent+=' Chiffres retournés par OpenAI dans ce navigateur, pas une facture : '+receipts.join(' ; ')+'.';
 }
}
function directAPIPermit(lane='dialogue'){
 const checkbox=$('#gameUseOpenAI');
 const allowed=()=>!qaMode&&started&&worldSession.owned&&!life.paused&&!document.hidden&&laneAvailable(lane)&&checkbox?.checked;
 if(!allowed())return false;
 return apiBudget.take(false,allowed).then(ok=>{refreshAPIBudgetLabel();return ok&&allowed();});
}
function showNeighbourSpeechStatus(){
 const node=$('#observerOpenAIState');if(!node)return;
 const labels={
  waiting:'Les habitants parlent quand ils ont une raison : une course, une leçon, une décision ou une relation à faire évoluer.',
  requesting:'Une discussion est en préparation.',
  received:'Une réponse OpenAI a été reçue. L’Observatoire conserve les tours lorsque les habitants les prononcent.',
  rate:'Le service freine les requêtes. Une discussion pourra reprendre après le délai.',
  invalid:'Le service n’a pas fourni de répliques utilisables. La scène n’a pas été inventée.',
  inconsistent:'Un échange renvoyait vers un contenu absent. Il n’a pas été joué et God a le signalement.',
  restricted:'Le service n’a pas accepté cette demande. Aucune réplique n’a été ajoutée.',
  unavailable:'Le service de discussion n’a pas répondu correctement. Aucun échange inventé.'
 };
 const label=life.paused?'Le jeu est en pause : pas de nouvelle discussion.':
  !$('#gameUseOpenAI')?.checked?'OpenAI est désactivé. Seules les scènes locales du jeu restent possibles.':
  providerSpendGate.status('neighbours')?providerSpendLine:
  !laneAvailable('neighbours')?'OpenAI n’est pas disponible sur cette copie : les scènes du jeu restent possibles, mais pas les nouvelles discussions libres.':labels[neighbourSpeechStatus];
 if(node.textContent!==label)node.textContent=label;
}
function generateNeighbourReply({actors,ex,now,priorTopics=[],socialHistory=[],revision}){
 if(qaMode||!started||!worldSession.owned||!apiAvailable||!$('#gameUseOpenAI')?.checked||document.hidden||life.paused||neighbourAIRequests.pending||
 !laneAvailable('neighbours')||!Object.hasOwn(PLACES,ex.place)&&ex.place!=='street'||!neighbourAICadence.take(now,{thought:ex.solo===true}))return null;
 const number=(x,max=100,min=0)=>Number.isFinite(x)?Math.max(min,Math.min(max,Math.round(x))):0;
 const [a,b]=actors,relation=b?citySocial.relation(a.id,b.id)||{}:{};
 const tie=b?neighbourLife.affinityFor?.(a.id,b.id)||{}:{};
 const nonce=[...crypto.getRandomValues(new Uint32Array(4))].map(x=>x.toString(16).padStart(8,'0')).join('');
 const actorIds=actors.map(n=>n.id);
 const groundedScene=ex.autonomous||ex.solo;
 const world=groundedScene?socialWorldEvidence(actorIds,ex.place):null;
 if(groundedScene&&world.length!==actorIds.length)return null;
 const payload=revision?{place:ex.place,speakers:actors.map(n=>n.id),lines:ex.lines.map(l=>[l.speakerId,l.text]),style:revision}:{place:ex.place,speakers:actors.map(n=>n.id),generation:{nonce,minute:Math.floor(life.minute),...(ex.cue?{cue:ex.cue}:{}),world:groundedScene?world:sceneWorldEvidence(actorIds),
  recalls:actors.flatMap(n=>{const partner=actors.find(a=>a.id!==n.id)?.id;if(!partner)return [];return citizenMemory.subjects(n.id,{
   minute:Math.floor(life.minute),partner,publicPlace:id=>id==='street'||id!=='seuil'&&Object.hasOwn(PLACES,id)}).slice(0,1).map(r=>({...r,owner:n.id}));}),
  ...(ex.autonomous?{bond:ex.bond,socialHistory,...(ex.socialMove?{socialMove:ex.socialMove}:{})}:{thoughts:true}),scene:ex.autonomous?'pause_sociale':ex.solo?'pensee':ex.resume?'reprise':ex.passing?'passage':ex.group?'groupe':'discussion',
  turns:ex.lines.slice(0,12).map(l=>l.speakerId),actors:actors.map((n,i)=>({id:n.id,activity:ex.context[i].kind,detail:ex.context[i].detail,emotion:personalInitiatives?.emotionFor(n.id,life.minute)?.dominant||'',hunger:number(n.hunger),energy:number(n.energy),social:number(n.social)})),
  encounters:priorTopics.filter(r=>r.place==='street'||Object.hasOwn(PLACES,r.place)),
  relationship:{count:number(tie.count,9999),affinity:number(tie.affinity,12,-12),friendship:number(relation.friendship),love:number(relation.love),professional:number(relation.colleague??relation.professional),rivalry:number(relation.rivalry)}}};
 if(!revision&&payload.generation.turns.length!==ex.lines.length)return null;
 const request=neighbourAIRequests.start('neighbours');
 if(!request)return null;
 if(!ex.solo){neighbourSpeechStatus='requesting';showNeighbourSpeechStatus();}
 const report=status=>{if(!ex.solo){neighbourSpeechStatus=status;showNeighbourSpeechStatus();}};
 const current=()=>neighbourAIRequests.get('neighbours')===request&&worldSession.owned&&!document.hidden&&!life.paused&&$('#gameUseOpenAI')?.checked;
 const valid=()=>current()&&!request.controller.signal.aborted;
 return request.run(async signal=>{
  const allowed=await apiBudget.take(true,valid);
  if(!valid())return null;
  refreshAPIBudgetLabel();if(!allowed)return null;
  const res=await fetch('/api/neighbours',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
  if(typeof noteProviderUsage==='function')noteProviderUsage('neighbours',res);
  if(!valid())return null;
  if(!res.ok){report(res.status===429?'rate':[400,401,403,409].includes(res.status)?'restricted':'unavailable');return null;}
  const data=await res.json();
  if(valid()&&!ex.solo&&data.missingLibraryPhotos===true){
   recordMissingLibraryPhotos();report('inconsistent');return null;
  }
  if(valid()&&data.coherence==='scene_unconfirmed_item'&&payload.speakers.includes(data.resident)){
   const minute=Math.floor(life.minute);
   const recorded=godWorkshop.record({kind:'coherence',target:data.resident,venue:ex.place,reason:data.coherence,minute});
   if(recorded)saveLife();
   report('inconsistent');return null;
  }
  if(!valid()||data.mode!=='openai'||!Array.isArray(data.lines)||data.lines.length!==ex.lines.length||
    data.lines.some(line=>typeof line!=='string'||!line.trim()||line.length>150||npcOverseerReference(line))){if(valid())report('invalid');return null;}
  const checkWorld=groundedScene?()=>socialEvidenceStillPresent(world,socialWorldEvidence(actorIds,ex.place)):null;
  if(checkWorld&&!checkWorld()){report('inconsistent');return null;}
  report('received');return {lines:data.lines,thoughts:data.thoughts,checkWorld};
 }).catch(error=>{
  if(current()&&(valid()||error?.name==='TimeoutError'))report('unavailable');
  return null;
 }).finally(()=>{
  const ownsLane=neighbourAIRequests.get('neighbours')===request;
  neighbourAIRequests.finish(request);
  // A cancellation may have freed the lane for a newer discussion already.
  if(ownsLane&&!ex.solo&&neighbourSpeechStatus==='requesting')report('waiting');
 });
}
$('#gameUseOpenAI').onchange=()=>{if(!$('#gameUseOpenAI').checked)stopSessionAI();updateMode();refreshAPIBudgetLabel();};
function updateMode(lastReply,upstreamUnavailable=false){
 const enabled=$('#gameUseOpenAI').checked;
 mode=apiAvailable&&enabled?'openai':'demo';
 $('#mode').innerHTML='<i></i> '+(mode==='openai'?'OPENAI CONNECTÉ':apiAvailable?'OPENAI DÉSACTIVÉ · MODE LOCAL':'MODE LOCAL · OPENAI NON DISPONIBLE');
 $('#chatMode').textContent=lastReply==='game'?'DERNIÈRE RÉPONSE · RÈGLE DU JEU':lastReply==='openai'?'DERNIÈRE RÉPONSE · OPENAI':lastReply==='demo'?(upstreamUnavailable?'DERNIÈRE RÉPONSE · LOCALE (OPENAI N’A PAS RÉPONDU CORRECTEMENT)':'DERNIÈRE RÉPONSE · LOCALE (NON ENVOYÉE À OPENAI)'):
  mode==='openai'?'OPENAI ACTIVÉ · CONVERSATIONS LIBRES':'DIALOGUE LOCAL · AUCUN MESSAGE ENVOYÉ À OPENAI';
 $('#aiTitle').textContent=apiAvailable?(enabled?'Les dialogues OpenAI sont activés.':'OpenAI est configuré, mais son usage est désactivé.'):'OpenAI n’est pas disponible dans cette session.';
 $('#aiHelp').textContent='La clé est gérée côté serveur. Une réponse locale ne change pas le réglage. Quand OpenAI est utilisé, les messages lui sont envoyés pour produire la réponse.';
}
fetch('/api/status?details=1').then(r=>r.json()).then(d=>{echoDeepModel=validProviderModel(d.echoModel)?d.echoModel:null;apiAvailable=d.mode==='openai'||!!echoDeepModel;apiFunctions=d.functions||null;configuredAPIModel=validProviderModel(d.model)?d.model:null;neighbourModel=validProviderModel(d.models?.neighbours)?d.models.neighbours:null;refreshAPIBudgetLabel();updateMode();}).catch(()=>updateMode());
const soundscape=createSoundscape({recorded:true,volume:graphics.volume,onStatus:refreshSoundControl});
function refreshSoundControl(status){
 const active=status==='on'||status==='paused';
 const audible=active&&graphics.volume>0;
 const control=$('#sound');
 control.style.color=audible?'#a5f6da':'';
 control.setAttribute('aria-label',audible?'Couper l’ambiance sonore':'Activer l’ambiance sonore');
 control.setAttribute('aria-pressed',String(audible));
 control.title=audible?(status==='paused'?'Ambiance en pause':'Couper l’ambiance sonore'):'Activer l’ambiance sonore';
}
async function startArrivalSound(){
 syncCitySound();await soundscape.start();
}
async function startCitySound(){
 // Call from the Play click itself, not a later frame, to unlock Web Audio.
 if(!(await soundscape.start())&&soundscape.status==='unavailable')toast('Le navigateur n’a pas démarré le son. Clique sur ♪ pour réessayer.');
}
$('#sound').onclick=async()=>{
 if(soundscape.enabled&&graphics.volume>0){graphics.sound=false;saveGraphics();await soundscape.toggle();toast('Ambiance sonore coupée.');return;}
 graphics.sound=true;
 if(graphics.volume===0){graphics.volume=soundscape.setVolume(.65);refreshCityVolume();refreshSoundControl(soundscape.status);}
 saveGraphics();syncCitySound();await startCitySound();
 if(soundscape.status==='on')toast('Ambiance sonore activée.');
 else if(life.paused)toast('Le son reprendra quand tu reprendras la partie.');
};
function refreshSoundMonitor(){
 const meter=$('#ambienceSignal'),level=soundscape.outputLevel();
 if(level!==null)meter.value=String(Math.min(100,Math.round(level*2200)));
 const label=level===null?'Le navigateur ne fournit pas de mesure du signal.'
  :level>.001?'Le jeu envoie du son. Si tu n’entends rien, vérifie le volume de l’onglet et la sortie audio.'
  :soundscape.enabled&&graphics.volume>0?(life.paused?'Son en pause.':'Son activé. Les sons se déclenchent quand une action ou un passage se produit à proximité.')
  :'Son coupé. Clique sur ♪ pour l’activer.';
 if($('#ambienceSignalStatus').textContent!==label)$('#ambienceSignalStatus').textContent=label;
}
function refreshCityVolume(){
 $('#ambienceVolume').value=String(Math.round(graphics.volume*100));
 $('#ambienceVolumeValue').textContent=Math.round(graphics.volume*100)+' %';
}
refreshCityVolume();
$('#ambienceVolume').oninput=e=>{
 graphics.volume=soundscape.setVolume(Number(e.target.value)/100);refreshCityVolume();refreshSoundControl(soundscape.status);
 if(graphics.volume>0&&!soundscape.enabled){graphics.sound=true;syncCitySound();void startCitySound();}
 saveGraphics();
};
document.addEventListener('visibilitychange',()=>{if(document.hidden){residentBeliefs.observePracticeFrame();tailorOrders.tick({active:false});lastTailorClock=-1;training.advance({paused:true});residentGoals.advance({paused:true});ambitions.advance({paused:true});influence.advance({paused:true});crafting.advance({paused:true});supply.advance({paused:true});renovation.advance({paused:true});initiatives.advance({paused:true});personalInitiatives.advance({paused:true});alcohol.advance(null,{paused:true});daybook.observe({enabled:false});nutrition.observe({enabled:false});lastNutritionFrame=-Infinity;}});
document.addEventListener('visibilitychange',syncCitySound);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopExternalCinema();});
window.addEventListener('pagehide',e=>{if(!e.persisted)soundscape.dispose();else soundscape.update({hidden:true});});
window.addEventListener('pagehide',()=>worldSession.release());
window.addEventListener('pageshow',e=>{if(e.persisted){if(started&&!worldSession.owned){location.reload();return;}syncCitySound();}});

$('#residentSearch').addEventListener('input',e=>{const q=e.target.value.toLowerCase();for(const b of document.querySelectorAll('.resident'))b.hidden=!b.dataset.search.includes(q)});

if(showArrival&&!openInSeuil&&!cafeTrial&&!avenuePrismPreviewPose({qa:qaMode,request:query.get('artTrial')})){
 const picker=$('#arrivalStylePicker');
 const selection=buildArrivalStylePicker(picker,{initial:playerArrivalStyle,onChange:style=>{playerArrivalStyle=style;}});
 if(selection){playerArrivalStyle=selection.snapshot();picker.hidden=false;}
}
if(openInSeuil){
 $('#start').textContent='Ouvrir les yeux au Laboratoire';
 $('#welcome p').textContent='Ton lit au Laboratoire du Seuil. Jour '+worldDay(life.minute)+' à '+formatWorldTime(life.minute)+'.';
}else if(stored?.version===1&&!showArrival){
 $('#start').textContent='Reprendre ma partie';
 $('#welcome h1').innerHTML='Le monde<br>vous <em>attend.</em>';
 $('#welcome p').textContent='Tu reprends où tu as quitté, à '+formatWorldTime(life.minute)+'.';
}
if(avenuePrismPreviewPose({qa:qaMode,request:query.get('artTrial')})){
 const reference=query.get('artTrial')==='0';
 $('#start').textContent=reference?'Voir le même mur sans la balise':'Voir la balise sur le mur';
 $('#welcome h1').textContent=reference?'Mur de référence':'Balise Prismatique';
 $('#welcome p').textContent='Même point de vue pour comparer le mur. Aucune observation du résultat n’est enregistrée automatiquement. Cette session ne remplace pas ta partie.';
}


const diagnosticPanel=textEl('details',null,'save-transfer');diagnosticPanel.append(textEl('summary','Diagnostic local du rendu'));
diagnosticPanel.append(textEl('p','Marchez et tournez quelques secondes, puis actualisez ce relevé. Les mesures restent dans cet onglet ; rien n’est transmis. Vous pouvez sélectionner ce texte pour le partager si vous le souhaitez.'));
const diagnosticText=textEl('textarea');diagnosticText.readOnly=true;diagnosticText.rows=13;diagnosticText.style.cssText='width:100%;font:12px/1.6 monospace;padding:10px;background:#0b1c26;color:#ddf5ed;border:1px solid #436b72;box-sizing:border-box';diagnosticText.setAttribute('aria-label','Mesures locales de performance');
const diagnosticRefresh=textEl('button','Actualiser les mesures','hint-button');diagnosticRefresh.onclick=()=>{diagnosticText.value=renderDiagnostics.formatReport();};diagnosticPanel.append(diagnosticRefresh,diagnosticText);$('#graphicsStatus').after(diagnosticPanel);
$('#qualitySelect').value=graphics.quality;$('#effectsToggle').checked=graphics.effects;function saveGraphics(){try{saveStorage.setItem('neon-horizon-graphics-v1',JSON.stringify(graphics));}catch{}}$('#qualitySelect').onchange=e=>{graphics.quality=e.target.value;saveGraphics();};$('#effectsToggle').onchange=e=>{graphics.effects=e.target.checked;saveGraphics();};

// In-world construction runs without a reload. The version watcher applies
// only a real deployment, and waits for neutral input plus a verified save.
if(localSaveInvalid){
 const status=$('#worldSessionStatus');status.hidden=false;
 status.textContent=releaseSaveUnsupported?'Cette version ne peut pas reprendre certains dossiers de ta partie. Ta sauvegarde n’a pas été remplacée.':'Cette sauvegarde ne peut pas être lue. Elle n’a pas été remplacée.';
 releaseCheckpoint.mark(gameRelease,false);
 const ticket=releaseCheckpoint.read();
 const recoverySave=()=>readRecoverySave(saveStorage,SAVE_KEY,ticket?.snapshot);
 if(recoverySave()){
  const currentCopy=textEl('button','Télécharger la partie actuelle','hint-button');
  currentCopy.onclick=()=>{if(!downloadLocalCheckpoint(recoverySave(),document,URL,'current'))currentCopy.textContent='Copie actuelle indisponible. Aucun fichier n’a été remplacé.';};
  status.append(document.createElement('br'),currentCopy);
 }
 if(ticket){
  const recover=textEl('button','Télécharger la copie avant mise à jour','hint-button');
  recover.onclick=()=>{if(!downloadLocalCheckpoint(ticket.snapshot))recover.textContent='Téléchargement impossible. La copie reste dans ce navigateur.';};
  status.append(document.createElement('br'),recover);
 }
 const help=textEl('button','Ouvrir les options de sauvegarde','hint-button');
 help.onclick=()=>$('#help').showModal();status.append(document.createElement('br'),help);
 $('#start').disabled=true;
}
if(gameRelease&&!qaMode){
 const releaseView=releaseCheckpoint.read();
 if(!localSaveInvalid&&releaseView?.to===gameRelease&&releaseView.status!=='loaded'&&releaseView.snapshot===loadedSaveRaw)
  pendingReleaseChat=releaseView.chat||null;
 const releaseButton=$('#chatRelease');let releaseChatTarget=null;
 const watchRelease=createGameReleaseWatcher({current:gameRelease,
  async readVersion(){const response=await fetch('/game-release.json',{cache:'no-store',signal:AbortSignal.timeout(4500)});return response.ok?(await response.json()).release:null;},
  safe:interactive=>!arrivalActive&&!document.hidden&&!localSaveInvalid&&(interactive?started&&worldSession.owned&&!!chatNpc&&chatNpc.id===releaseChatTarget&&!shortChatExpires&&
   residentWithinReach(chatNpc.id)&&!life.paused:!chatNpc)&&!dialogueRequests.pending&&!saveSwapInProgress&&!$('dialog[open]')&&!playerService.active&&!airPlayer&&!civicWorking&&!civicHousingTransaction&&!drag&&!moving&&
   Math.abs(joy.x||0)+Math.abs(joy.y||0)<.02&&!Object.values(keys).some(Boolean)&&explore.current?.type!=='elevator',
  save(target,interactive){
   if(activeCinemaFilm||externalCinema||nativeScreenCheck)return 'cinema';
   if(started){
    if(!worldSession.owned)return 'other-tab';
    try{
     const draft=interactive?$('#message').value:'';
     if(interactive&&containsObviousSecret(draft))return 'draft';
     const resume=interactive?{npcId:chatNpc.id,draft,scroll:Math.min(100000,Math.max(0,$('#messages').scrollTop))}:null;
     const resumable=currentSave();
     if(!canResumeReleaseSave(resumable))return 'save-format';
     if(!cinemaContinuity.protect(resumable))return 'media-copy';
     const fresh=JSON.stringify(resumable);
     saveStorage.setItem(SAVE_KEY,fresh);
     if(!releaseCheckpoint.prepare(gameRelease,target,fresh,resume))return 'checkpoint';
    }catch{return 'storage';}
    stopNeighbourAI();
   }
   saveSwapInProgress=true;
   return true;
  },
  onPending:visible=>{$('#gameReleaseNotice').hidden=!visible;releaseButton.hidden=!visible;},
  onState:state=>{
   const notice=$('#gameReleaseNotice');
   notice.textContent=gameReleaseStatusLabel(state);
  },
  reload:()=>location.reload()
 });
 releaseButton.onclick=async()=>{
  if(containsObviousSecret($('#message').value)){toast('Retire le secret du brouillon avant de recharger.');return;}
  if(releaseChatTarget||!chatNpc)return;
  releaseChatTarget=chatNpc.id;
  try{if(!await watchRelease.resumeChat())toast(gameReleaseStatusLabel(watchRelease.status)||'La mise à jour a changé. Le jeu attend la prochaine version.');}
  finally{releaseChatTarget=null;}
 };
 setInterval(()=>void watchRelease.tick({visible:!document.hidden}),2500);
}

// The directory now checks live room access, whose caches are initialized above.
// Start drawing only after all startup state and event handlers are ready.
mapPoints=mapPlacesWithRoofs();
requestAnimationFrame(frame);

// A confirmed restart already opted into the prologue; do not send it
// through the welcome screen or to the separate Seuil venue.
if(showArrival&&(prologueReplay||!qaMode&&stored?.exploration?.arrivalPending===true))queueMicrotask(openArrivalRoom);
