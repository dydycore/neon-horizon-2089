import test from 'node:test';
import assert from 'node:assert/strict';
import {actualPublicDirection,actualPublicReferral,actualResidentWhereabouts,referralFollowUp} from '../public/resident-referrals.js';
import {createCityDaybook} from '../public/city-daybook.js';
const residents=[{id:'nova',name:'Nova',personality:'sociable'},{id:'theo',name:'Théo'},{id:'kael',name:'Kaël'}];
const setup=over=>({speaker:residents[0],input:'Tu connais-tu quelqu’un qui fait des ordinateurs ?',resident:id=>residents.find(n=>n.id===id),minute:140,
 relation:()=>({friendship:37}),canShare:id=>['fabrique','cafe'].includes(id),placeName:id=>id==='cafe'?'Café des aurores':'Fabrique partagée',...over});
test('a referral needs familiarity; only recent witnessed conversation warrants a last-seen public location',()=>{
 const book=createCityDaybook({residents});
 const weak=actualPublicReferral(setup({relation:()=>({friendship:5})}));assert.equal(weak.confidence,'none');
 assert.equal(actualPublicReferral(setup()).confidence,'name');
 book.recordConversation({people:['nova','theo'],place:'cafe',minute:110,outcome:'complete',
  lines:[['theo','Je passe la soirée ici.'],['nova','Bien, on se reparle plus tard.']]});
 const actual=actualPublicReferral(setup({witness:book.witnessedOther}));
 assert.equal(actual.target,'theo');assert.equal(actual.confidence,'seen');assert.match(actual.text,/Café des aurores.*ne sais pas/);
 const old=actualPublicReferral(setup({witness:book.witnessedOther,minute:560}));assert.equal(old.confidence,'name');
});
test('private or unverified whereabouts are never quoted; reserved residents share less from the same bond',()=>{
 const w=()=>({place:'home',minute:100});
 assert.equal(actualPublicReferral(setup({witness:w})).confidence,'name');
 const quiet={...residents[0],personality:'introvertie, réservée'};
 assert.equal(actualPublicReferral(setup({speaker:quiet,relation:()=>({friendship:26})})).confidence,'none');
 assert.equal(actualPublicReferral(setup({input:'Où est Nova ?'})),null);
});

test('wayfinding uses a current public address only if this resident knows the destination',async()=>{
 const {actualPublicDirection}=await import('../public/resident-referrals.js');
 const gym={id:'venue:sport',kind:'venue',label:'Salle de sport des passerelles',detail:'107, avenue des Aurores · Rez-de-chaussée · Porte 102'};
 const privateHome={id:'apartment:theo',kind:'apartment',label:'Appartement de Théo',detail:'Porte 901'};
 const privateClub={id:'venue:club_resonance',kind:'venue',label:'Club résonance',detail:'Porte 808'};
 const open={speaker:residents[0],input:'Où est la salle de sport ?',lookup:()=>[gym,privateHome,privateClub],canShare:id=>id==='sport'};
 assert.equal(actualPublicDirection(open).confidence,'none');
 assert.doesNotMatch(actualPublicDirection(open).text,/107|102|808|901/);
 const route=actualPublicDirection({...open,known:(who,where)=>who==='nova'&&where==='sport'});
 assert.equal(route.confidence,'known');assert.match(route.text,/107, avenue des Aurores.*Porte 102/);
 assert.match(actualPublicDirection({...open,input:'Comment aller à la salle de sport ?',currentPlace:'sport'}).text,/On y est/);
 assert.equal(actualPublicDirection({...open,input:'Où habite Théo ?'}).confidence,'private');
 assert.equal(actualPublicDirection({...open,input:'Qui travaille à la salle de sport ?'}),null);
});

test('wayfinding does not select among distinct venues or confuse the parvis with its indoor door',async()=>{
 const {actualPublicDirection}=await import('../public/resident-referrals.js');
 const outside={id:'outdoor:observatoire',kind:'outdoor',label:'Parvis de l’observatoire',detail:'Esplanade'};
 const inside={id:'venue:observatoire',kind:'venue',label:'Parvis de l’observatoire · intérieur',detail:'Porte 701'};
 const other={id:'venue:elsewhere',kind:'venue',label:'Musée des horaires'};
 const open={speaker:residents[0],input:'Où est le parvis de l’observatoire ?',known:()=>true,canShare:()=>true,lookup:()=>[inside,outside]};
 assert.equal(actualPublicDirection(open).row.kind,'outdoor');
 assert.equal(actualPublicDirection({...open,input:'Où est le musée ?',lookup:()=>[inside,other]}).confidence,'ambiguous');
 assert.equal(actualPublicDirection({...open,input:'Où est-ce que je peux acheter des pièces ?',lookup:()=>[]}),null);
});

const leon={id:'leon',name:'Léon'};
const searchSetup=over=>({speaker:residents[0],input:'je cherche léon il est où ?',roster:[...residents,leon],minute:140,
 canShare:id=>['atelier','cafe','boulangerie'].includes(id),
 placeName:id=>({atelier:'Ateliers des Lucioles',cafe:'Café des aurores',boulangerie:'Boulangerie du matin'})[id],...over});

test('a typo-rich question about Léon never mistakes his workshop for his live whereabouts',()=>{
 for(const input of ['léon es ou', 'où est Leonn ?', 'Leonn y est où', 'je cherche leon', 'ou jpeu trouver léon',
  'tu la vu leon', 'Léon est tu là ?', 'je veu rejoindr léon', 'leon presentement', 'amène moi à Léon']){
  const reply=actualResidentWhereabouts(searchSetup({input,workplace:()=> 'atelier',seenNow:()=>null}));
  assert.equal(reply?.target,'leon',input);
  assert.equal(reply.confidence,'unknown',input);
  assert.doesNotMatch(reply.text,/Atelier|Lucioles/);
 }
 const ordinary=searchSetup({input:'où est le Café des aurores ?'});
 assert.equal(actualResidentWhereabouts(ordinary),null);
 assert.equal(actualResidentWhereabouts(searchSetup({input:'J’ai vu Léon au café.'})),null);
 assert.equal(actualResidentWhereabouts(searchSetup({input:'où travaille Léon ?'})),null);
 assert.equal(actualResidentWhereabouts(searchSetup({input:'Où habite Léon ?'})).confidence,'private');
});

test('a follow-up keeps the person but not an unverified place from chat history',()=>{
 const history=[{role:'assistant',npcId:'nova',content:'Essaie de voir Léon à l’Atelier des Lucioles.'}];
 for(const input of ['es tu certain qui est la','il es ou là', 'où je peux le trouver', 'Tu l’as vu où ?', 'il est pas là', 'je le vois pas']){
  const reply=actualResidentWhereabouts(searchSetup({input,history}));
  assert.equal(reply?.target,'leon',input);
  assert.equal(reply.confidence,'unknown',input);
  assert.doesNotMatch(reply.text,/Atelier|Lucioles/);
 }
 const future=actualResidentWhereabouts(searchSetup({witness:()=>({place:'atelier',minute:146})}));
 assert.equal(future.confidence,'unknown');
 const outdated=actualResidentWhereabouts(searchSetup({witness:()=>({place:'atelier',minute:62})}));
 assert.equal(outdated.confidence,'unknown');
 const privatePlace=actualResidentWhereabouts(searchSetup({
  seenNow:()=>({here:true,place:'home'}),witness:()=>({place:'home',minute:135})}));
 assert.equal(privatePlace.confidence,'unknown');
});

test('speaker sight, last encounter and usual work are expressed as different claims',()=>{
 const current=actualResidentWhereabouts(searchSetup({seenNow:(speaker,id)=>speaker==='nova'&&id==='leon'?{here:true,place:'boulangerie'}:null,
  witness:()=>({place:'cafe',minute:126})}));
 assert.equal(current.confidence,'current');
 assert.match(current.text,/Je vois Léon ici.*Boulangerie/);
 assert.doesNotMatch(current.text,/Café|Lucioles/);
 const seen=actualResidentWhereabouts(searchSetup({seenNow:()=>null,witness:()=>({place:'cafe',minute:126})}));
 assert.equal(seen.confidence,'seen');
 assert.match(seen.text,/Café des aurores.*14 min.*ne sais pas/);
 const job=referralFollowUp({...searchSetup({input:'ou travaille léon'}),relation:()=>({friendship:55}),workplace:()=> 'atelier'});
 assert.equal(job.confidence,'usual');
 assert.match(job.text,/habituellement.*Ateliers des Lucioles.*pas.*maintenant/);
});

test('matching a skill does not authorize a trip to the shared generic workshop',()=>{
 const counsel=actualPublicReferral({...searchSetup({input:'Tu connais quelqu’un qui répare les vieux objets ?'}),resident:id=>id==='leon'?leon:null,
  relation:()=>({friendship:90}),workplace:()=> 'atelier'});
 assert.equal(counsel.confidence,'name');
 assert.equal(counsel.target,'leon');
 assert.doesNotMatch(counsel.text,/Ateliers|Lucioles/);
});

test('questions sur les notes ou des objets ne sont pas des recherches de Sol ou de quelqu’un cité avant',()=>{
 const finn={id:'finn',name:'Finn'},sol={id:'sol',name:'Sol'};
 const history=[{role:'assistant',npcId:'finn',content:'J’ai laissé mes notes à côté. Sol m’a aidé à relire.'}];
 for(const input of ['je vois aps tes note il son ou', 'où sont tes notes sur Sol ?', 'j’vois pas tes dossiers, ils sont où ?', 'je ne les trouve pas', 'ils sont où ?']){
  const setup=searchSetup({speaker:finn,input,history,roster:[finn,sol,leon],seenNow:()=>assert.fail('not a person query')});
  assert.equal(actualResidentWhereabouts(setup),null,input);
  assert.equal(referralFollowUp(setup),null,input);
 }
 assert.equal(actualResidentWhereabouts(searchSetup({speaker:finn,roster:[finn,sol,leon],input:'Sol es où ?'})).target,'sol');
 assert.equal(actualResidentWhereabouts(searchSetup({speaker:finn,roster:[finn,sol,leon],input:'Leonn y est où ?'})).target,'leon');
});

test('questions about the garden are not mistaken for questions about an inhabitant',()=>{
 const ctx={speaker:residents[0],roster:residents,minute:140,
  history:[{role:'assistant',content:'Théo a parlé du jardin plus tôt.'}],
  seenNow:()=>({here:true,place:'cafe'}),canShare:()=>true,placeName:()=> 'Café des aurores'};
 for(const input of ['il est ou se jardin','Il est où, ce jardin ?','Où est le Jardin des racines ?','Où se trouve la serre ?'])
  assert.equal(actualResidentWhereabouts({...ctx,input}),null,input);
 assert.equal(actualResidentWhereabouts({...ctx,input:'Où est Théo dans ce jardin ?'})?.target,'theo');
});

test('direct help phrasing recognizes a real known place instead of a generic answer',()=>{
 const row={id:'venue:jardin',kind:'venue',label:'Jardin des racines'};
 const context={speaker:residents[0],lookup:q=>['jardin','jardin des racines'].includes(q)?[row]:[],known:()=>true,canShare:()=>true};
 for(const input of ['Il est où, ce jardin ?', 'Tu peux-tu m’aider à savoir où est le Jardin des racines ?','Où est le Jardin des racines ?'])
  assert.equal(actualPublicDirection({...context,input})?.place,'jardin',input);
});

test('recognition distinguishes an acquaintance, a friend, a colleague, and a professional reputation from location',async()=>{
 const {actualResidentRecognition,residentReputation}=await import('../public/resident-referrals.js');
 const book=createCityDaybook({residents:[...residents,leon]});
 const ask=over=>actualResidentRecognition(searchSetup({input:'Tu connais-tu Leonn ?',relation:()=>({}),...over}));
 assert.match(ask().text,/prénom me dit rien/);
 assert.match(ask({relation:()=>({status:'connaissance',familiarity:14})}).text,/de vue/);
 assert.match(ask({relation:()=>({colleague:24})}).text,/par le travail/);
 assert.match(ask({relation:()=>({friendship:62})}).text,/proches/);
 assert.match(ask({relation:()=>({rivalry:55})}).text,/ne s’entend pas/);
 assert.equal(ask({reputation:()=>({level:'public',role:'Horloger'})}).confidence,'reputation');
 assert.match(ask({reputation:()=>({level:'public',role:'Horloger'})}).text,/pas cette personne personnellement/);
 const workplace=()=> 'atelier';
 assert.doesNotMatch(actualResidentWhereabouts(searchSetup({relation:()=>({familiarity:13}),workplace})).text,/Ateliers/);
 assert.match(actualResidentWhereabouts(searchSetup({relation:()=>({friendship:55}),workplace})).text,/habituel.*Ateliers.*pas si/);
 assert.doesNotMatch(actualResidentWhereabouts(searchSetup({relation:()=>({rivalry:55}),workplace})).text,/Ateliers/);
 assert.equal(book.hasSpokenWith('nova','leon',146),false);
 book.recordConversation({people:['nova','leon'],place:'street',minute:120,outcome:'interrupted',lines:[['nova','Comment ça va ?'],['leon','Bien.']]});
 assert.equal(book.hasSpokenWith('nova','leon',146),true);
 assert.equal(book.witnessedOther('nova','leon',146),null,'a memory is not live location evidence');
 assert.match(ask({spokenWith:book.hasSpokenWith}).text,/déjà parlé/);
 assert.equal(residentReputation({publicRole:true}),'public');
 assert.equal(residentReputation({publicRole:true,xp:55,project:18}),'district');
});

test('going to get Véga answers the actual request instead of repeating where she works',async()=>{
 const {residentPickupReply}=await import('../public/resident-referrals.js');
 const {contactHelpIntent}=await import('../public/city-phone.js');
 const ines={id:'ines',name:'Inès'},vega={id:'vega',name:'Véga'};
 const history=[{role:'assistant',content:'Je connais bien Véga.'}];
 const ask=(input,extra)=>residentPickupReply({speaker:ines,input,roster:[ines,vega,...residents],history,...extra});
 const q='VA LA CHERCHER  ET ON VA CHEC TOI OU OU TU VEUX FAIRE LE PARTY';
 assert.equal(ask(q).target,'vega');
 assert.match(ask(q).text,/Je ne sais pas où est Véga.*pas partir à l’aveugle/);
 const busy=ask('Peux-tu aller chercher Vega ?',{
  unavailable:()=> 'Je ne peux pas quitter mon poste pendant mon quart. Demande-moi quand je termine.',
  canText:()=>true});
 assert.match(busy.text,/pendant mon quart.*Envoie un message à Véga/);
 assert.equal(contactHelpIntent(busy.text.split('« ')[1].split(' »')[0],[vega])?.target,'vega');
 assert.match(ask('Va chercher Véga',{
  seenNow:()=>({here:true,place:'street'})}).text,/Véga est juste là/);
 assert.doesNotMatch(ask('Va chercher Véga',{
  seenNow:()=>({here:true,place:'home'})}).text,/juste là|domicile|chez/);
 assert.match(ask('Va la chercher',{history:[]}).text,/Qui veux-tu/);
 assert.match(ask('Va chercher Véga et Théo').text,/Qui veux-tu/);
 for(const input of ['Ne va pas chercher Véga','Je vais la chercher','Va chercher le café de Véga',
  'Va chercher ta tasse','Va lui chercher un café','Où est Véga ?', 'Écris à Véga','Va chercher Véga sans me le dire'])
  assert.equal(ask(input),null,input);
});

test('chat dispatch handles the pickup without routing to the phone, location, or model fallback',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {residentPickupReply}=await import('../public/resident-referrals.js');
 const {escortAvailability}=await import('../public/resident-escort.js');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const start=game.indexOf('async function sendMessage('),end=game.indexOf(' const item=npcGroundedObjectQuestion',start);
 assert.ok(start>=0&&end>start);
 const text='Va la chercher et on va chez toi',ines={id:'ines',name:'Inès',plan:{kind:'work'}};
 const lines=[],notCalled=()=>assert.fail('unexpected contact, whereabouts, or movement');
 const run=new Function('residentPickupReply','escortAvailability','n','text','recordResidentLine','notCalled',`
  const chatNpc=n, dialogueRequests=new Map(), containsObviousSecret=()=>false, npcOverseerReference=()=>false;
  const explore={}, cityRequests={witness:()=>{}}, life={get:()=>n,minute:600};
  const histories={ines:[{role:'assistant',content:'Oui, je connais bien Véga.'}]};
  const npcs=[n,{id:'vega',name:'Véga'}], observedResidentHere=()=>null;
  const shareableResidentVenue=()=>false, residentWithinReach=()=>false, handleContactHelp=notCalled;
  ${game.slice(start,end)}
  notCalled();
  }
  return sendMessage(text);
 `);
 await run(residentPickupReply,escortAvailability,ines,text,(n,q,a)=>lines.push([n.id,q,a]),notCalled);
 assert.equal(lines.length,1);
 assert.equal(lines[0][1],text);
 assert.match(lines[0][2],/pendant mon quart/);
 assert.doesNotMatch(lines[0][2],/lieu de travail|message envoyé/);
});
