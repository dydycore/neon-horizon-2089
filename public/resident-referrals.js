// NPCs can refer acquaintances for public craft skills. A relationship is
// not shared memory of the whole city and does not confer a private address.
const skills=Object.freeze({
 informatique:{match:/ordinat|informat|comput|pc\b|terminal/,label:'les ordinateurs',ids:['theo','kael']},
 vetements:{match:/vetement|coutur|foulard|robe|manteau|veste|tailleur/,label:'les vêtements sur mesure',ids:['zara','cora','emma']},
 son:{match:/musiqu|producteur sonore|enregistr|restaur.*son/,label:'le son et la musique',ids:['elio','yuna','lucas']},
 repare:{match:/repar|diagnost|materiau|outil|mecani/,label:'la réparation',ids:['kael','maya','malik','kian','leon']},
 jardin:{match:/jardi|plant|botan|semence/,label:'la culture et les jardins',ids:['iris','nami','finn','hana']},
 cuisine:{match:/recett|bouillon|cuisin|repas|bouffe/,label:'la cuisine',ids:['tao','alba','oscar']},
 image:{match:/croqu|dessin|visuel|project|photographi|image/,label:'les visuels',ids:['sol','noor','diego','hugo','selene']},
 design:{match:/architect|constru|passerell|plan de maison/,label:'les plans et les bâtiments',ids:['nova','jade','amir','emma']},
 archive:{match:/histori|archiv|memoir/,label:'les archives',ids:['ada','remy','freya','sora']},
});
const normalized=t=>String(t||'').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[’']/g,' ').replace(/\s+/g,' ');
const discreet=n=>/discret|reserve|introvert|prudente|prudent|timide/.test(normalized(n.personality));
const outgoing=n=>/ouvert|sociabl|chaleure|extravert|enthousias/.test(normalized(n.personality));
const meetsRequest=q=>/\b(?:tu connais|connais tu|connait quelqu|recommand|me refer|qui (?:peut|fait|sait|repare|s occupe|travaille)|quelqu un qui|vers qui)\b/.test(q);
const validPublic=(place,canShare)=>typeof place==='string'&&place!=='home'&&place!=='street'&&canShare?.(place)===true;
export function actualPublicReferral({speaker,input,resident,minute,relation,witness,canShare,placeName,workplace}={}){
 if(!speaker||typeof resident!=='function'||typeof relation!=='function'||!Number.isFinite(minute))return null;
 const q=normalized(input);if(!meetsRequest(q))return null;
 const craft=Object.values(skills).find(s=>s.match.test(q));if(!craft)return null;
 const privacy=discreet(speaker),open=outgoing(speaker);
 const rows=craft.ids.filter(id=>id!==speaker.id&&resident(id)).map(id=>{
  const tie=relation(speaker.id,id)||{};
  const closeness=Math.max(tie.friendship||0,tie.trust||0,tie.love||0,tie.professional||0);
  const familiar=Math.max(closeness,tie.knowledge||0,tie.familiarity||0,tie.colleague||0);
  const observed=witness?.(speaker.id,id,minute);
  const actual=observed&&observed.minute<=minute&&minute-observed.minute<=60&&validPublic(observed.place,canShare)?observed:null;
  const eligible=(tie.enmity||0)<32&&(tie.rivalry||0)<52&&(familiar>=(privacy?36:open?17:24)||actual&&closeness>=14&&!privacy);
  return {id,closeness,familiar,actual,eligible,score:closeness+(actual?18:0)};
 }).filter(x=>x.eligible).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
 const pick=rows[0];
 if(!pick){
  const own=craft.ids.includes(speaker.id);
  return {confidence:'none',text:own?'Je peux déjà te parler de '+craft.label+'. Si tu cherches quelqu’un d’autre, je préfère ne pas te donner un nom pour rien.':
   privacy?'Je ne connais personne assez bien pour te recommander quelqu’un sur ça.':'Je n’ai pas de nom fiable pour '+craft.label+'. J’aime mieux te le dire que t’envoyer au mauvais endroit.'};
 }
 const name=resident(pick.id).name;
 const intro=privacy?'Je peux te donner un nom : '+name+'.':open?'Oui, je pense à '+name+' !':'Je pense à '+name+'.';
 if(pick.actual&&pick.closeness>=(privacy?58:32)){
  const where=placeName?.(pick.actual.place)||pick.actual.place;
  return {confidence:'seen',target:pick.id,place:pick.actual.place,text:intro+' On s’est croisés à « '+where+' » il n’y a pas longtemps. Je ne sais pas si tu l’y trouveras encore.'};
 }
 // A craft category is not a workplace. Even a known actual workplace is
 // only an answer to a workplace question, never a generic lead for a person.
 const usual=workplace?.(pick.id),where=placeLabel(usual,canShare,placeName);
 if(pick.closeness>=(privacy?62:44)&&where&&/\b(?:lieu de travail|ou (?:est ce que )?(?:il |elle )?tr[ae]?vaill?\w*|boulot)\b/.test(q))
  return {confidence:'usual',target:pick.id,place:usual,text:intro+' Son lieu de travail habituel est « '+where+' ». Je ne sais pas où cette personne est maintenant.'};
 return {confidence:'name',target:pick.id,text:intro+' Cette personne connaît '+craft.label+'. Je ne sais pas où elle est en ce moment.'};
}

// Navigation knowledge is separate from the directory itself. A directory
// match proves where the public entrance is, not that this speaker knows it.
export function actualPublicDirection({speaker,input,lookup,known,currentPlace,canShare}={}){
 if(!speaker?.id||typeof lookup!=='function'||typeof canShare!=='function')return null;
 const q=normalized(input).trim().replace(/^(?:(?:est ce que )?(?:tu peux(?:[- ]tu)?|peux[- ]tu|tu pourrais(?:[- ]tu)?|pourrais[- ]tu) m aider (?:a (?:savoir|trouver)|en me disant)|aide[- ]moi a (?:savoir|trouver))\s+/,'');
 const privateAddress=/^(?:tu sais )?(?:ou (?:habite|habites|habitent)\b|(?:(?:c est quoi|quelle est|quel est)\s+l adresse|(?:c est ou|ou (?:est|se trouve))\b).*\b(?:domicile|privee?|chez|appartement)\b)/.test(q);
 if(privateAddress)return {confidence:'private',text:'Je ne donne pas d’adresse privée à la place de quelqu’un. Le mieux, c’est de lui demander directement.'};
 if(/\b(?:domicile|chez|appartement|privee?|qui)\b/.test(q))return null;
 const match=q.match(/^(?:(?:salut|bonjour)[, !]+)?(?:(?:est ce que tu sais|tu sais)(?:\s*[-,]\s*|\s+))?(?:c est ou|ou (?:est|se trouve|aller pour|est situe)|comment (?:aller|me rendre|on va))\s+(.+?)[?!. ]*$/)
  ||q.match(/^(?:il|elle) (?:est|et) ou[, ]+(.+?)[?!. ]*$/)
  ||q.match(/^(?:c est quoi|quelle est|quel est)\s+l adresse\s+(?:de|du|des|d)\s+(.+?)[?!. ]*$/);
 if(!match)return null;
 const query=match[1].replace(/^(?:(?:au[x]?|a|de|du|des|l|le|la|les|ce|se|cet|cette)\s+)+/,'').trim();
 if(query.length<3||query.length>90)return null;
 const rows=lookup(query).filter(r=>{
  const id=r.id?.split(':')[1];
  return ['venue','outdoor'].includes(r.kind)&&canShare(id,r)===true;
 });
 const clean=s=>normalized(s).replace(/\s*·\s*interieur$/,'').replace(/[^a-z0-9 ]/g,'').trim();
 const exact=rows.filter(r=>clean(r.label)===clean(query)||r.id?.split(':')[1]===clean(query));
 const possible=exact.length?exact:rows;
 if(!possible.length)return null;
 // The outdoor and indoor entries can share one name; use the place the
 // speaker actually means rather than confusing the square with a room.
 const targets=[...new Set(possible.map(r=>r.id.split(':')[1]))];
 if(targets.length!==1)return {confidence:'ambiguous',text:'Tu parles de quel endroit exactement ? Essaie son nom complet.'};
 const id=targets[0];
 const isOutside=/\b(?:parvis|esplanade|plein air|dehors|place|jardin)\b/.test(query);
 const row=possible.find(r=>r.kind===(isOutside?'outdoor':'venue'))||possible[0];
 if(currentPlace!==id&&known?.(speaker.id,id,row)!==true)
  return {confidence:'none',text:'Je ne connais pas assez bien cet endroit pour te donner la bonne porte. Essaie le plan du quartier ou demande à quelqu’un qui y va.'};
 const lead=currentPlace===id?'On y est. ':'Oui, je connais : ';
 return {confidence:'known',place:id,row,text:lead+row.label+(row.detail?' : '+row.detail+'.':'.')};
}


// A short third-person follow-up is grounded in this speaker's own chat.
// It cannot share a phone number, a home or someone's current position.
export function referralFollowUp({speaker,input,history=[],roster=[],relation,workplace,describe,placeName,canShare}={}){
 if(!speaker)return null;
 const q=normalized(input).trim();
 const looks=/\b(?:app?arence|res(?:s)?em\w*|decri[st]|physique)\b/.test(q);
 const work=/\b(?:tr[ae]?vaill?\w*|job|boulot|metier)\b/.test(q),number=/\b(?:numero|telephone|coordonnees)\b/.test(q);
 const mentions=text=>namedResidents(text,roster.filter(n=>n.id!==speaker.id));
 if(artifactQuery.test(cleanWords(q))||pluralSubject.test(cleanWords(q)))return null;
 const named=mentions(q),third=named.length>0||/\b(?:il|elle|son|sa|lui)\b/.test(q);
 if(!(looks||work||number)||!(third||looks))return null;
 let target=named.length===1?named[0]:null;
 if(!target)for(const row of history.slice(-8).reverse()){
  if(row?.role!=='assistant'||row.npcId&&row.npcId!==speaker.id)continue;
  const choices=mentions(row.content);
  if(choices.length>1)return {text:'Tu parles de qui exactement ? Donne-moi son prénom.'};
  if(choices.length===1){target=choices[0];break;}
 }
 if(!target)return looks&&third?{text:'Tu parles de qui exactement ? Dis-moi son prénom et je vais te dire si je connais la personne.'}:null;
 const tie=relation?.(speaker.id,target.id)||{};
 const familiar=Math.max(tie.friendship||0,tie.knowledge||0,tie.trust||0,tie.professional||0,tie.familiarity||0,tie.colleague||0,tie.love||0);
 const hasPublicReference=history.slice(-8).some(r=>r.role==='assistant'&&(!r.npcId||r.npcId===speaker.id)&&mentions(r.content).length===1&&mentions(r.content)[0].id===target.id);
 const parts=[];
 if(looks)parts.push(hasPublicReference||familiar>=18?describe?.(target)||'Je n’ai pas de détail fiable pour t’aider à reconnaître '+target.name+'.':'Je ne connais pas assez '+target.name+' pour te donner un détail fiable.');
 if(work){
  const venue=workplace?.(target.id);
  parts.push((hasPublicReference||familiar>=18)&&validPublic(venue,canShare)?target.name+' travaille habituellement à « '+placeName(venue)+' ». Ça ne veut pas dire que la personne est de service maintenant.':'Je ne connais pas son lieu de travail avec assez de certitude pour t’y envoyer.');
 }
 if(number)parts.push('Je ne donne pas le numéro de quelqu’un d’autre. Demande-le directement à '+target.name+'.');
 return {confidence:work?'usual':'detail',target:target.id,text:parts.join(' ')};
}

// Third-person live whereabouts, unlike public wayfinding, are not a lookup
// of the city's omniscient schedules. The speaker requires direct evidence.
const cleanWords=t=>normalized(t).replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
const identityWords=n=>cleanWords(n.name);
// Function words are never names, even if one edit would make them look
// like one. This includes common chat spellings of « ils sont ».
const nonName=new Set('a au aux c ca ce cet cette chez d de des du e elle elles en es est et eux i ici il ils j je l la le les leur leurs lui m ma me mes moi mon n ne notre nos on ou par pas aps po pu qu qui quoi s sa se ses soi son sons sont on t ta te tes toi ton tu un une vos votre vous y'.split(' '));
const artifactQuery=/\b(?:ces|des|les?|la|mes|mon|ma|nos|notre|ses|son|sa|tes|ton|ta|vos|votre)\s+(?:petit(?:e|es|s)?\s+)?(?:notes?|carnets?|dossiers?|documents?|fichiers?|rapports?|preuves?|indices?|photos?|objets?|cles?|outils?|relev[eé]s?|listes?|messages?|traces?)\b/;
// A named place or an inverted « il est où, ce jardin » is not a
// missing resident. Do not swallow « où est Théo dans ce jardin ? ».
const placeSubject=/\b(?:ou (?:est|et|se trouve)|(?:il|elle) (?:est|et) ou) (?:le |la |l |ce |se |cet |cette |un |une )?(?:jardin|serre|parc|place|poste|cafe|bar|cinema|epicerie|boulangerie|atelier|mediatheque|bibliotheque|gare)\b/;
const pluralSubject=/\b(?:ils|elles|il) (?:sont|son) (?:ou|la|ici)\b|\bou (?:sont|son) (?:ils|elles|il)\b/;
const oneEdit=(a,b)=>{
 if(a===b||Math.min(a.length,b.length)<4||Math.abs(a.length-b.length)>1)return false;
 let i=0,j=0,edits=0;
 while(i<a.length&&j<b.length){
  if(a[i]===b[j]){i++;j++;continue;}
  if(++edits>1)return false;
  if(a.length>=b.length)i++;
  if(b.length>=a.length)j++;
 }
 return edits+(a.length-i)+(b.length-j)===1;
};
function namedResidents(text,roster,{typos=false}={}){
 const words=cleanWords(text),tokens=words.split(' '),exact=roster.filter(n=>(' '+words+' ').includes(' '+identityWords(n)+' '));
 if(exact.length||!typos)return exact;
 // Only the grammatical target gets a typo allowance, not words anywhere
 // in a question (e.g. « là-bas » or a shop name near a genuine resident).
 const member=words.match(/\b(?:ou\s+(?:est|es|et|se trouve)|je\s+(?:cherche|cherch|recherche)|trouv(?:e|er|ez)|rejoindr(?:e|ez)?|vu[e]?)\s+([a-z]+)\b/)?.[1]||
  words.match(/^(?:dis moi )?([a-z]+)\s+(?:(?:y|il|elle)\s+)?(?:est|es|et)\s+ou\b/)?.[1]||
  words.match(/\b(?:ou|vu[e]?)\s+([a-z]+)$/)?.[1]||words.match(/(?:tu connai[st](?: tu)?|connai[st] tu|qui est) +([a-z]+)$/)?.[1]||null;
 return member&&tokens.includes(member)&&!nonName.has(member)?roster.filter(n=>oneEdit(member,identityWords(n))):[];
}
function historicalResident(history,roster,speakerId){
 for(const row of history.slice(-8).reverse()){
  if(!['assistant','user'].includes(row?.role)||row.npcId&&row.npcId!==speakerId)continue;
  const choices=namedResidents(row.content,roster);
  if(choices.length)return choices.length===1?choices[0]:null;
 }
 return null;
}
const ageInMinutes=(observed,now)=>Number.isFinite(observed?.minute)&&observed.minute<=now?now-observed.minute:Infinity;
const placeLabel=(id,canShare,placeName)=>validPublic(id,canShare)&&placeName?.(id)||null;
function residentLink(tie){
 if(!tie)return 'unknown';
 if(tie.status==='couple')return 'partner';
 if(tie.status==='rivalité'||(tie.rivalry||0)>=40)return 'rival';
 if(tie.status==='proche'||tie.status==='alliance'||(tie.friendship||0)>=44||tie.status==='rendez-vous')return 'friend';
 if(tie.colleagueVenue||(tie.colleague||0)>=20)return 'colleague';
 if(tie.status==='connaissance'||(tie.familiarity||0)>=10)return 'acquaintance';
 return 'unknown';
}
function nameOfLink(target,link){
 const name=target.name;
 return link==='partner'?'Oui, '+name+' et moi, on est ensemble.':
  link==='rival'?'Oui, je connais '+name+', mais on ne s’entend pas toujours.':
  link==='friend'?'Oui, je connais bien '+name+'. On est proches.':
  link==='colleague'?'Oui, je connais '+name+' par le travail.':
  link==='acquaintance'?'Oui, je connais '+name+' de vue.':'';
}
// Familiarity by public reputation never carries a location or private details.
export function residentReputation(tally={}){
 const xp=Number.isFinite(tally.xp)?Math.max(0,tally.xp):0;
 const projects=Number.isFinite(tally.project)?Math.max(0,tally.project):0;
 const visibility=outgoing(tally)?8:discreet(tally)?-4:0;
 const dining=tally.dining?.served>=3&&Number.isFinite(tally.dining.average)?Math.max(-12,Math.min(12,(tally.dining.average-3.5)*8)):0;
 const merit=dining+Math.min(64,xp)*.8+Math.min(24,projects)*2+(tally.publicRole===true?16+visibility:0);
 return merit>=63?'district':merit>=29?'milieu':merit>=12?'public':'discrete';
}
function reputationLine(target,reputation){
 const r=reputation?.(target.id);
 if(!r||!['public','milieu','district'].includes(r.level)||typeof r.role!=='string'||!r.role||r.role.length>90)return '';
 return 'J’ai entendu parler de '+target.name+' pour son travail ('+r.role.toLocaleLowerCase('fr-CA')+'), mais je ne connais pas cette personne personnellement.';
}
export function actualResidentRecognition({speaker,input,history=[],roster=[],relation,witness,spokenWith,reputation,minute}={}){
 if(!speaker?.id||typeof input!=='string'||typeof relation!=='function')return null;
 const q=cleanWords(input),others=roster.filter(n=>n.id!==speaker.id&&n.name);
 if(artifactQuery.test(q)||/\b(?:quelqu un qui|qui peut|qui fait|qui travaille|telephone|numero|adresse|habite|travaille)\b/.test(q))return null;
 const group=/\b(?:qui (?:sont tes amis|tu connais)|(?:tes|des) amis|tes (?:proches|collegues)|ton cercle|connais qui)\b/.test(q);
 const ask=/\b(?:tu connai[st]|connai[st] tu|connais tu|as tu deja parle|t as deja parle|tu (?:lui as|as) deja parle|vous vous connaissez|c est qui|qui est|tu sais qui est|c est (?:ton ami|ta collegue))\b/.test(q);
 if(!ask&&!group)return null;
 const named=namedResidents(q,others,{typos:true});
 if(named.length>1)return {confidence:'ambiguous',text:'De qui veux-tu que je te parle en premier ?'};
 if(group&&!named.length){
  const all=others.map(t=>[t,residentLink(relation(speaker.id,t.id))]);
  const select=(links,max)=>all.filter(x=>links.includes(x[1])).slice(0,max).map(([t])=>t.name);
  const friends=select(['partner','friend'],3),work=select(['colleague'],3),familiar=select(['acquaintance'],3);
  const list=names=>new Intl.ListFormat('fr-CA').format(names);
  const text=(friends.length?'Je suis proche de '+list(friends)+'. ':'')+(work.length?'Au travail, je connais '+list(work)+'. ':'')+
   (!friends.length&&!work.length&&familiar.length?'Je reconnais '+list(familiar)+' quand on se croise.':'');
  return {confidence:'circle',text:text.trim()||'Je connais encore peu de monde dans le quartier.'};
 }
 const target=named[0]||(/\b(?:il|elle|lui|le|la)\b/.test(q)?historicalResident(history,others,speaker.id):null);
 if(!target)return null;
 const seen=spokenWith?.(speaker.id,target.id,minute)||witness?.(speaker.id,target.id,minute);
 const link=residentLink(relation(speaker.id,target.id));
 const rumour=link==='unknown'&&!seen?reputationLine(target,reputation):'';
 const text=seen&&link==='acquaintance'?'Oui, '+target.name+' et moi, on s’est déjà parlé.':nameOfLink(target,link)||
  (seen?'Oui, '+target.name+' et moi, on s’est déjà parlé.':rumour||'Le prénom me dit rien. Je ne crois pas avoir déjà parlé avec '+target.name+'.');
 return {confidence:rumour?'reputation':link==='unknown'&&seen?'acquaintance':link,target:target.id,text};
}
export function actualResidentWhereabouts({speaker,input,history=[],roster=[],minute,seenNow,witness,canShare,placeName,relation,workplace,spokenWith,reputation}={}){
 if(!speaker?.id||typeof input!=='string'||!Number.isFinite(minute))return null;
 const q=cleanWords(input),others=roster.filter(n=>n.id!==speaker.id&&n.name);
 // In an artifact search the name, if any, can be the owner or subject
 // of the notes, not the subject of the location question. These belong to
 // the relevant inventory/notes conversation, not a resident search.
 if(artifactQuery.test(q)||pluralSubject.test(q)||placeSubject.test(q))return null;
 const asksLocation=/\bou\b|\b(?:ouest|oues|ouil)\b/.test(q);
 const asksSearch=/\b(?:trouv\w*|cherch\w*|recherch\w*|rejoin\w*|retrouv\w*|aper\w*|crois\w*|vu|vue|voir|rencontr\w*|guid\w*|amen\w*|emmen\w*)\b/.test(q);
 const asksAt=/\b(?:est|es|et)\s+(?:tu\s+)?(?:la|ici|au|a la|aux|dans|chez|parti[e]?)\b/.test(q);
 const asksNow=/\b(?:en ce moment|maintenant|presentement|live|la la|ouest|oues)\b/.test(q);
 const notHere=/\b(?:n (?:est|es)|est|es) pas (?:la|ici|au|aux|dans)\b|\b(?:le|la) (?:voi[st]|vois) pas\b/.test(q);
 if(!asksLocation&&!asksSearch&&!asksAt&&!asksNow&&!notHere)return null;
 if(!asksLocation&&!asksNow&&/^j (?:ai|avais) (?:croise|vu|apercu)\b/.test(q))return null;
 if(/\b(?:depuis quand|pourquoi|comment va|comment vas|d ou vient|d ou viens)\b/.test(q))return null;
 const workOnly=/\b(?:tr[ae]?vaill?\w*|boulot|job|metier)\b/.test(q)&&!asksSearch&&!asksNow&&!asksAt;
 if(workOnly)return null;
 const named=namedResidents(q,others,{typos:true});
 const mentionsSelf=namedResidents(q,[speaker]).length===1;
 if(!named.length&&mentionsSelf)return null;
 const personal=/\b(?:il|elle|lui|ce gars|cette personne|cet homme|cette femme)\b/.test(q)||
  /\b(?:le|la)\s+(?:trouv\w*|cherch\w*|retrouv\w*|rejoin\w*|voi[rs]|crois\w*)\b/.test(q)||
  /\bl (?:a|as|ai|avais) (?:vu|vue|croise|croisee|apercu)\b/.test(q)||
  asksAt&&/\b(?:certain\w*|sur\w*|confirme)\b.*\b(?:qui|qu il|qu elle)\b/.test(q)||notHere&&/\b(?:il|elle|le|la)\b/.test(q);
 const unknownPerson=/\b(?:cette personne|ce gars|quelqu un)\b/.test(q)&&!(/\b(?:qui|pour)\b/.test(q));
 if(!named.length&&!personal&&!unknownPerson)return null;
 if(named.length>1)return {confidence:'ambiguous',text:'De quel habitant parles-tu exactement ? Donne-moi son prénom.'};
 const target=named[0]||historicalResident(history,others,speaker.id);
 if(!target)return {confidence:'ambiguous',text:'Tu parles de qui ? Donne-moi son prénom et je te dirai si je sais où le trouver.'};
 if(/\b(?:habite|domicile|appartement|adresse privee|chez soi|chez lui|chez elle)\b/.test(q))
  return {confidence:'private',text:'Je ne partage pas son adresse ni ce qui se passe chez cette personne.'};
 const name=target.name;
 const current=seenNow?.(speaker.id,target.id);
 const live=placeLabel(current?.place,canShare,placeName);
 if(current?.here===true&&(live||current.place===undefined||current.place==='street')){
  const where=live;
  return {confidence:'current',target:target.id,...(where?{place:current.place}:{}),
   text:where?'Je vois '+name+' ici, à « '+where+' ».':'Je vois '+name+' pas loin de moi, dans la rue.'};
 }
 const seen=witness?.(speaker.id,target.id,minute),where=placeLabel(seen?.place,canShare,placeName);
 if(where&&ageInMinutes(seen,minute)<=60){
  const age=Math.max(0,Math.floor(ageInMinutes(seen,minute))),when=age<2?'tout à l’heure':`il y a environ ${age} min`;
  return {confidence:'seen',target:target.id,place:seen.place,
   text:'J’ai croisé '+name+' à « '+where+' » '+when+'. Je ne sais pas si cette personne y est encore.'};
 }
 const tie=relation?.(speaker.id,target.id),link=residentLink(tie),recognition=nameOfLink(target,link)||
  (spokenWith?.(speaker.id,target.id,minute)?'Oui, '+name+' et moi, on s’est déjà parlé.':reputationLine(target,reputation));
 if(recognition){
  const usual=workplace?.(target.id),hint=['partner','friend','colleague'].includes(link)?placeLabel(usual,canShare,placeName):null;
  return {confidence:'unknown',target:target.id,text:recognition+' Je ne sais pas où cette personne est en ce moment.'+
   (hint?' Son lieu de travail habituel, c’est « '+hint+' », mais je ne sais pas si tu vas l’y trouver.':'')};
 }
 return {confidence:'unknown',target:target.id,text:'Je ne sais pas où est '+name+' en ce moment. Je ne veux pas t’envoyer à un endroit sans l’avoir vu.'};
}

// A request to go get someone is not a question about their usual workplace.
// This answer never changes a schedule, starts a trip, or sends a message.
export function residentPickupReply({speaker,input,history=[],roster=[],seenNow,canShare,unavailable,canText}={}){
 if(!speaker?.id||typeof input!=='string')return null;
 const q=cleanWords(input);
 const request=q.match(/^(?:stp |s il te plait )?(?:(?:est ce que )?(?:tu peux(?: tu)?|peux tu|tu pourrais|pourrais tu) aller|va|allez) (?:(le|la) )?chercher(?: (.*))?$/);
 if(!request)return null;
 const [,pronoun,tail='']=request,others=roster.filter(n=>n.id!==speaker.id&&n.name);
 const object=tail.replace(/(?:^| )(?:(?:et|puis) (?:on|je|tu|nous)|pour)\b.*$/,'').replace(/ stp$/,'');
 const names=pronoun&&!object?[]:namedResidents(object,others);
 if(names.length>1)return {text:'Qui veux-tu que j’aille chercher en premier ? Donne-moi juste son prénom.'};
 if(object&&(names.length!==1||identityWords(names[0])!==object))return null;
 if(!pronoun&&!names.length)return null;
 const target=names[0]||historicalResident(history,others,speaker.id);
 if(!target)return {text:'Qui veux-tu que j’aille chercher ? Donne-moi son prénom.'};
 const sight=seenNow?.(speaker.id,target.id);
 if(sight?.here===true&&(!sight.place||sight.place==='street'||validPublic(sight.place,canShare)))
  return {target:target.id,text:target.name+' est juste là. Tu peux lui parler directement.'};
 const blocked=unavailable?.(speaker);
 const alternative=canText?.(target.id)?' Si tu veux, demande-moi : « Envoie un message à '+target.name+'. »':'';
 return {target:target.id,text:(blocked||'Je ne sais pas où est '+target.name+' en ce moment. Je ne vais pas partir à l’aveugle pour chercher cette personne.')+alternative};
}
