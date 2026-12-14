import test from 'node:test';
import assert from 'node:assert/strict';
import {marketBundleAvailable} from '../public/city-food-chain.js';
test('un seul petit détour est éligible, sans annuler le quart ni créer une caisse',()=>{
 const candidate={minute:745,staples:{id:'cantine-609',source:'gare',quantity:16},plan:{kind:'errand'},walkMetres:13.8};
 assert.equal(marketBundleAvailable(candidate),true);
 assert.equal(marketBundleAvailable({...candidate,staples:null}),false);
 assert.equal(marketBundleAvailable({...candidate,staples:{source:'jardin',quantity:16}}),false);
 assert.equal(marketBundleAvailable({...candidate,walkMetres:19.01}),false);
 assert.equal(marketBundleAvailable({...candidate,minute:775}),false);
 assert.equal(marketBundleAvailable({...candidate,minute:803}),false);
 assert.equal(marketBundleAvailable({...candidate,minute:803,continuing:true}),true);
 assert.equal(marketBundleAvailable({...candidate,minute:820,continuing:true}),false);
 assert.equal(marketBundleAvailable({...candidate,plan:{kind:'work',place:'galerie'}}),false);
 assert.equal(marketBundleAvailable({...candidate,plan:{kind:'errand',meetingId:'rdv'}}),false);
});

test('le comptoir de retrait est près de la porte, sans supplanter le personnel',async()=>{
 const {createInteriorRoom,layoutInteriorResidents,stationClear}=await import('../interiors.mjs');
 const {createInteriorMotion}=await import('../public/interior-motion.js');
 const room=createInteriorRoom({id:'fruit-accueil',name:'Épicerie'},{type:'venue',venueId:'epicerie'},[],{foodStations:true});
 const point=room.activityStations.find(s=>s.kinds.includes('food-collect'));
 assert.ok(point&&stationClear(room,point));
 assert.ok(Math.abs(point.x-room.exit.x)>2&&Math.hypot(point.x-room.exit.x,point.z-room.exit.z)<3);
 const finn={id:'finn',plan:{kind:'work',place:'epicerie',key:'comptoir'}};
 const hugo={id:'hugo',plan:{kind:'work',place:'epicerie',foodDuty:'collect',key:'appel'}};
 const engine=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 const [{activityStationId}]=engine.update({room,residents:[finn]});
 let r=[];
 for(let i=0;i<48;i++)r=engine.update({room,residents:[finn,hugo],arrivingIds:['hugo'],dt:.125});
 assert.equal(r.find(n=>n.id==='finn').activityStationId,activityStationId);
 assert.equal(r.find(n=>n.id==='hugo').activityStationId,point.id);
 assert.equal(r.find(n=>n.id==='hugo').motionPhase,'active');
});
