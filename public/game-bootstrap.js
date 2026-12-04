// The recovery panel does not import the simulation.
import {createReleaseCheckpoint,downloadLocalCheckpoint,readRecoverySave} from '/release-checkpoint.js';
import {GAME_SAVE_KEY} from '/real-game-clock.js';
let checkpoint=null;
const qa=new URLSearchParams(location.search).get('qa')==='1';
try{if(!qa)checkpoint=createReleaseCheckpoint({storage:localStorage,saveKey:GAME_SAVE_KEY});}catch{}
try{
 await import('/game.js');
}catch(error){
 const button=document.getElementById('start'),status=document.getElementById('worldSessionStatus');
 if(button)button.disabled=true;
 if(status){
  status.hidden=false;
  status.textContent='Le jeu n’a pas fini de charger. Cette ouverture n’a pas remplacé ta sauvegarde.'+
   (qa?' Aperçu : '+String(error?.message||error).replace(/\s+/g,' ').slice(0,260):'');
  const current=document.querySelector('meta[name="game-release"]')?.content;
  checkpoint?.mark(current,false);
  const ticket=checkpoint?.read();
  const latestSave=()=>{try{return qa?null:readRecoverySave(localStorage,GAME_SAVE_KEY,ticket?.snapshot);}catch{return null;}};
  if(latestSave()){
   const currentCopy=document.createElement('button');currentCopy.className='hint-button';
   currentCopy.textContent='Télécharger la partie actuelle';
   currentCopy.onclick=()=>{if(!downloadLocalCheckpoint(latestSave(),document,URL,'current'))currentCopy.textContent='Copie actuelle indisponible. Aucun fichier n’a été remplacé.';};
   status.append(document.createElement('br'),currentCopy);
  }
  if(ticket){
   const backup=document.createElement('button');backup.className='hint-button';
   backup.textContent='Télécharger la copie avant mise à jour';
   backup.onclick=()=>{if(!downloadLocalCheckpoint(ticket.snapshot))backup.textContent='Téléchargement impossible. La copie reste dans ce navigateur.';};
   status.append(document.createElement('br'),backup);
  }
 }
 console.error('Néon Horizon: démarrage interrompu',error);
}
