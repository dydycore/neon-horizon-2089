// First two real activity contracts for Cindy. Fixed-point XP, independent
// of inherited resident expertise, story choices, clicks or time online.
import {isCommittedActivity} from './survival.js';
export const C_SKILL_BARÈME='C-SKILL-1.0';
const numerators={difficulty:[50,100,150],quality:[0,25,50,80,100],novelty:[50,100],weight:[20,80,100]};
export function skillGainCents({difficulty,quality,novelty,participation,weight}={}){
 if(!numerators.difficulty.includes(difficulty)||!numerators.quality.includes(quality)||
  !numerators.novelty.includes(novelty)||!numerators.weight.includes(weight)||
  !Number.isInteger(participation)||participation<0||participation>100)return null;
 return Math.floor(1000*difficulty*quality*novelty*participation*weight/10_000_000_000);
}
const DOMAIN=Object.freeze({
 cook_meal:Object.freeze({skill:'cuisine',label:'Cuisine',item:'repas',quantity:1,place:['cantine','apartment'],task:'Préparer une portion avec de vrais ingrédients'}),
 grow_planter:Object.freeze({skill:'nature',label:'Jardinage',item:'fruits',quantity:2,place:['jardin'],task:'Cultiver le bac jusqu’à une vraie récolte'})
});
const ids=Object.keys(DOMAIN),SAT=1e6,RETAIN=40,MAX_TIME=1e8,BASE_GAIN=skillGainCents({difficulty:50,quality:80,novelty:50,participation:100,weight:100});
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const fields=(o,shape)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===shape;
const owns=id=>typeof id==='string'&&Object.hasOwn(DOMAIN,id);
export function validatePlayerPractice(save){
 if(save===undefined)return true;
 if(!fields(save,'cursor,rows,version')||save.version!==1||!fields(save.cursor,'cook_meal,grow_planter')||
  !ids.every(id=>fields(save.cursor[id],'cents,cycle')&&integer(save.cursor[id].cycle,0,SAT)&&integer(save.cursor[id].cents,0,SAT*BASE_GAIN)&&
   save.cursor[id].cents%BASE_GAIN===0&&save.cursor[id].cents<=save.cursor[id].cycle*BASE_GAIN)||!Array.isArray(save.rows)||save.rows.length>RETAIN)return false;
 const seen=new Set();
 return save.rows.every(r=>{
  if(!fields(r,'activity,barème,cents,cycle,minute,place')||!owns(r.activity)||r.barème!==C_SKILL_BARÈME||
   r.cents!==BASE_GAIN||!integer(r.cycle,1,save.cursor[r.activity].cycle)||!integer(r.minute,0,MAX_TIME)||
   !DOMAIN[r.activity].place.includes(r.place)||seen.has(r.activity+':'+r.cycle))return false;
  seen.add(r.activity+':'+r.cycle);return true;
 })&&ids.every(id=>save.rows.filter(r=>r.activity===id).length*BASE_GAIN<=save.cursor[id].cents);
}
export function createPlayerPractice(saved){
 const used=saved&&validatePlayerPractice(saved)?saved:null;
 const cursor=used?structuredClone(used.cursor):Object.fromEntries(ids.map(id=>[id,{cents:0,cycle:0}]));
 const rows=used?used.rows.map(r=>({...r})):[];
 const view=id=>{
  if(!owns(id))return null;
  const d=DOMAIN[id],g=cursor[id].cents/100;
  return {skill:d.skill,label:d.label,task:d.task,h:0,g,rank:'Novice',qualification:'Initiation à valider par une épreuve',
   next:g<40?'Encore '+(40-g)+' XP avant le seuil d’initiation.':'Seuil atteint. L’épreuve reste à valider.',
   evidence:rows.filter(r=>r.activity===id).slice(-4).reverse().map(r=>({...r}))};
 };
 // Called only from a successful survival-engine transaction. Neither an
 // attempted step, display callback nor AI response supplies a commit.
 const record=(event,minute)=>{
  if(!isCommittedActivity(event)||event?.type!=='repeatable_activity'||!owns(event.id)||!integer(event.cycle,1,SAT)||!integer(minute,0,MAX_TIME))return null;
  const d=DOMAIN[event.id],c=cursor[event.id];
  if(event.itemId!==d.item||event.quantity!==d.quantity||!d.place.includes(event.venueId)||event.cycle<=c.cycle)return null;
  c.cycle=event.cycle;c.cents+=BASE_GAIN;
  const row={activity:event.id,barème:C_SKILL_BARÈME,cents:BASE_GAIN,cycle:event.cycle,minute,place:event.venueId};
  rows.push(row);while(rows.length>RETAIN)rows.shift();return {...row,label:d.label};
 };
 return Object.freeze({view,report:()=>ids.map(view),record,snapshot:()=>({version:1,cursor:structuredClone(cursor),rows:rows.map(r=>({...r}))})});
}
