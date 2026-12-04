import test from 'node:test';
import assert from 'node:assert/strict';
import {getDemoDialogue,playerNameContext} from '../lore.mjs';
import worker from '../server.mjs';
import {longNeighbourScene} from '../public/long-neighbour-scenes.js';
import {contextualNeighbourLines,neighbourSubject} from '../public/neighbour-topics.js';
import {createNeighbourLife} from '../public/neighbour-life.js';

const spoken=(role,content,npcId)=>({role,content,...(npcId?{npcId}:{})});
test('Oscar never gets the player name before a direct introduction; an old model mistake is not proof',async()=>{
 const origin='https://unintroduced-oscar.test',previous=globalThis.fetch,calls=[];
 const q=t=>spoken('user',t);
 const send=(npc,m)=>worker.fetch(new Request(origin+'/api/chat',{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':'unintroduced-oscar'},body:JSON.stringify({npc,messages:m})}),{OPENAI_API_KEY:'FAKE_KEY_ONLY'}).then(r=>r.json());
 globalThis.fetch=async(_url,options)=>{
  const blob=JSON.parse(options.body);calls.push(blob);
  assert.doesNotMatch(JSON.stringify(blob),/Cindy|Cindhy/);
  assert.match(blob.instructions,/ne connais pas le prénom/);
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:'Salut Cindy. Tu veux un café ?'}]}]});
 };
 try{
  const bad=spoken('assistant','Salut Cindy. Tu veux un café ?'),hi=q('heyllo');
  const first=await send('oscar',[hi]);
  assert.match(first.reply,/salut|bonjour/i);assert.doesNotMatch(first.reply,/Cindy/);
  assert.equal(first.fallback,'private_name');
  const again=await send('oscar',[hi,bad,q('Salut !')]);
  assert.doesNotMatch(again.reply,/Cindy/);assert.equal(calls.length,2);
  const questions=['tu connais monn nom','comemtn ta trouver que je mapplais cindy','ses la premier fois quon se parle','je tes dit alo et tu a dit mon nom ses aps supsoer','jai jamais donner mon nom'];
  const rows=[hi,bad];
  for(const ask of questions){rows.push(q(ask));const r=await send('oscar',rows);assert.match(r.reply,/ne me l’as pas donné|ne m’as pas dit|ne m’as pas donné/);assert.doesNotMatch(r.reply,/allait me dire|tout à l’heure|Cindy/);rows.push(spoken('assistant',r.reply));}
  assert.equal(calls.length,2);
  const introduced=await send('oscar',[q('Je m’appelle Cindy.')]);assert.match(introduced.reply,/Cindy/);
  const name=await send('oscar',[q('Je m’appelle Cindy.'),q('Tu connais mon nom ?')]);assert.match(name.reply,/Cindy/);
  const elsewhere=await send('iris',[spoken('user','Je m’appelle Cindy.','oscar'),q('Tu connais mon nom ?')]);assert.doesNotMatch(elsewhere.reply,/Cindy/);
  assert.equal(playerNameContext({message:'Tu connais mon nom ?',npcId:'oscar',history:[q('C’est Cindy ?'),bad]}).known,'');
  assert.equal(getDemoDialogue({npcId:'oscar',message:'heyllo'}).topic,'greeting');
 }finally{globalThis.fetch=previous;}
});
const actor=(id,kind,place,label='',x=1)=>({id,name:id,x,z:0,personality:'calme',energy:75,social:70,hunger:30,toilet:22,plan:{kind,place,key:id,label}});
test('the transcript’s cantine pair gets a concrete kitchen decision; another pair cannot replay the same chapter',()=>{
 const make=id=>actor(id,'leisure','cantine','Échange des recettes dans la cuisine partagée');
 const iris=make('iris'),hana=make('hana'),tao=make('tao');
 const options={place:'cantine',minute:1122,relation:{friendship:56},strictRecent:true};
 const first=longNeighbourScene(iris,hana,options);
 assert.ok(first?.lines.length>=14);
 assert.match(first.lines[2].text,/recette de soupe/);assert.match(first.lines.at(-1).text,/portion|bol|essai comparable/);
 assert.equal(longNeighbourScene(iris,tao,{...options,minute:1125,recent:[first.beat]}),null);
 const ended={beat:first.beat,outcome:'complete',minute:1122,lines:first.lines.map(x=>[x.speakerId,x.text])};
 const second=longNeighbourScene(iris,hana,{...options,minute:1213,history:[ended]});
 assert.match(second.beat,/:2$/);assert.match(second.lines[2].text,/nos deux bols/);
});
test('Noor and Hugo discuss the real gallery work, with a named subject and a next test instead of an invented repair',()=>{
 const a=actor('noor','work','galerie','Ajuste une installation d’ombres'),b=actor('hugo','work','galerie','Répare un projecteur ambulant');
 const lines=contextualNeighbourLines(a,b,{place:'galerie',choose:r=>r[0],persona:'exact'});
 assert.match(lines[0],/projecteur|ombres/);assert.match(lines[2],/\?$/);assert.match(lines.at(-1),/contour|essai/);
 assert.equal(neighbourSubject(lines[0],'galerie'),'Lumière et réglages à la galerie');
 const loc={type:'venue',buildingId:'b',venueId:'galerie'},sim=createNeighbourLife({residents:[a,b],groundedOnly:true,realTime:true});
 for(let t=0;t<=85;t+=.65)sim.advance({time:t,minute:1122+Math.floor(t/60),locate:()=>loc});
 const row=sim.archive().rows.find(r=>r.outcome==='complete');
 assert.ok(row?.subject);assert.equal(createNeighbourLife({residents:[a,b],saved:sim.snapshot(),groundedOnly:true}).archive().rows[0].subject,row.subject);
});
test('a generic thought does not get echoed across residents in the same minute',()=>{
 const loc={type:'venue',buildingId:'b',venueId:'cantine'},cast=Array.from({length:6},(_,i)=>actor('npc'+i,'leisure','cantine'));
 const sim=createNeighbourLife({residents:cast,realTime:true,groundedOnly:true,canInteract:()=>false,thoughtFor:()=> 'Je veux terminer ce que j’ai commencé.'});
 for(let t=0;t<=95;t+=.65)sim.advance({time:t,minute:1122+Math.floor(t/60),locate:()=>loc});
 assert.equal(sim.archive().rows.filter(r=>r.outcome==='thought').length,1);
});
