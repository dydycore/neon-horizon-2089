// Follow already-published versions. It cannot publish code or reload mid-action.
import {validGameRelease as valid} from './release-checkpoint.js';
const outcomes=new Set(['checkpoint','storage','save-format','media-copy','cinema','draft','other-tab']);
const releaseMessages=Object.freeze({
 waiting:'Mise à jour disponible. Elle attend la fin de l’action en cours.',
 quiet:'Mise à jour disponible. Le jeu attend quelques secondes au calme.',
 manifest:'Mise à jour en attente : la version publiée n’a pas pu être confirmée.',
 checkpoint:'Mise à jour en attente : la copie avant rechargement n’a pas pu être confirmée.',
 storage:'Mise à jour en attente : le navigateur n’a pas pu enregistrer la partie.',
 'save-format':'Mise à jour en attente : tous les dossiers de la partie n’ont pas pu être validés.',
 'media-copy':'Mise à jour en attente : la copie des images du cinéma n’a pas pu être vérifiée.',
 cinema:'Mise à jour en attente : ferme la projection avant de recharger.',
 draft:'Mise à jour en attente : retire le secret du brouillon avant de recharger.',
 'other-tab':'Mise à jour en attente : reprends la partie dans l’onglet qui la contrôle.',
 applying:'Rechargement de la partie…'
});
export const gameReleaseStatusLabel=state=>Object.hasOwn(releaseMessages,state?.reason)?releaseMessages[state.reason]:'';
export function createGameReleaseWatcher({current,readVersion,safe,save,reload,onPending,onState,now=()=>Date.now(),pollMs=45000,idleMs=6500}={}){
 let candidate=null,lastPoll=-Infinity,quietFrom=null,reading=false,applying=false,finished=false,status={target:null,reason:null};
 function report(reason){
  if(status.target===candidate&&status.reason===reason)return;
  status={target:candidate,reason};onState?.({...status});
 }
 function stage(value){
  if(!valid(value))return false;
  const next=value===current?null:value;
  if(next!==candidate){candidate=next;quietFrom=null;onPending?.(!!candidate);report(candidate?'waiting':null);}
  return true;
 }
 async function tick({visible=true}={}){
  if(!visible||finished||!valid(current)){quietFrom=null;return;}
  if(applying||reading)return;
  const t=now();
  if(t-lastPoll>=pollMs){
   lastPoll=t;reading=true;
   try{if(!stage(await readVersion?.())&&candidate)report('manifest');}catch{if(candidate)report('manifest');}finally{reading=false;}
  }
  if(finished||!candidate||safe?.(false)!==true){quietFrom=null;if(candidate)report('waiting');return;}
  const after=now();
  if(quietFrom===null){quietFrom=after;if(!outcomes.has(status.reason)&&status.reason!=='manifest')report('quiet');return;}
  if(after-quietFrom<idleMs)return;
  const attempted=candidate;
  // A failed local save must never destroy the current play session.
  if(!await apply(false)&&candidate===attempted)quietFrom=now();
 }
 async function apply(interactive){
  if(finished||reading||applying||!candidate)return false;
  if(safe?.(interactive)!==true){report('waiting');return false;}
  const target=candidate;applying=true;
  try{
   // Recheck the published manifest at the commit point. A new deployment
   // may have won since the first poll. Its quiet period starts afresh.
   let observed;
   try{observed=await readVersion?.();}catch{report('manifest');return false;}
   if(!stage(observed)){report('manifest');return false;}
   if(candidate!==target)return false;
   if(safe?.(interactive)!==true){report('waiting');return false;}
   const result=save?.(target,interactive);
   if(result!==true){report(outcomes.has(result)?result:'checkpoint');return false;}
   finished=true;report('applying');reload?.();return true;
  }catch{if(!finished)report('checkpoint');return false;}finally{applying=false;}
 }
 return {tick,resumeChat:()=>apply(true),get pending(){return candidate;},get status(){return {...status};}};
}
