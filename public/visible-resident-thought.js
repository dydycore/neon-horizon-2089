// Short, authored fictional thoughts grounded in the current world state.
// Kept separate from conversations, saved memory, and generated dialogue.
export function visibleResidentThought(n,activity){
 const plan=n?.plan;
 if(!plan||!activity||n.held||n.conversationGesture||['hygiene','rest','sleep'].includes(plan.kind))return null;
 if(n.physicalAccessBlocked)return 'Je ne peux pas passer par cette entrée.';
 if(n.waitingForWorkstation)return 'J’attends qu’un poste se libère pour pouvoir travailler.';
 if(n.motionQueued||n.streetWaiting)return 'Je laisse le passage se dégager avant d’avancer.';
 if(n.walking){
  if(plan.stage==='pantry-return')return 'Je rapporte mes provisions à la maison.';
  if(plan.stage==='material-return')return 'Je rapporte ma pièce chez moi.';
  if(plan.directorTag==='refuge')return 'Si je vais au Refuge, je peux manger sans payer.';
  if(plan.stage==='meal-closed-home')return 'J’ai encore de quoi manger à la maison.';
  if(plan.stage==='meal-closed-alternative')return 'Je vais essayer un autre comptoir qui peut me servir.';
  return null;
 }
 if(activity.pose==='sit-eat'||activity.pose==='eat'||activity.pose==='sit-drink')return null;
 if(Number.isFinite(n.hunger)&&n.hunger>=76)return 'J’ai besoin de manger avant de poursuivre.';
 if(Number.isFinite(n.energy)&&n.energy<27)return 'Il me faut un moment pour récupérer.';
 if(n.publicLookout)return 'Je ralentis un peu pour regarder le quartier.';
 if(plan.kind==='meal'&&['idle','sit-social'].includes(activity.pose))return plan.place==='home'?'Je regarde ce que j’ai à préparer.':'J’attends qu’on me serve.';
 return null;
}
