// Stable personal tastes for Aurora's fifty inhabitants. No economy mutation:
// the renderer has permission to wear only clothing the simulator has delivered.
const palette=Object.freeze(Object.fromEntries(Object.entries({
 rouille:['Rouille',[.76,.29,.15]],mousse:['Vert mousse',[.24,.45,.19]],ambre:['Ambre',[.89,.56,.14]],
 lavande:['Lavande électrique',[.55,.36,.76]],indigo:['Indigo nuit',[.27,.32,.71]],vermillon:['Vermillon',[.80,.19,.19]],
 perle:['Gris perle',[.63,.70,.75]],vertdegris:['Vert-de-gris',[.29,.65,.55]],parchemin:['Parchemin',[.76,.68,.49]],
 citron:['Citron givré',[.78,.84,.28]],magenta:['Magenta',[.86,.26,.56]],turquoise:['Turquoise minéral',[.15,.66,.76]],
 cuivre:['Cuivre',[.69,.38,.22]],grisrail:['Gris rail',[.29,.40,.47]],rosepoudre:['Rose poudré',[.77,.47,.54]],
 petrol:['Bleu pétrole',[.14,.43,.49]],violet:['Violet brumeux',[.45,.31,.55]],corail:['Corail',[.87,.39,.28]],
 prune:['Prune',[.50,.18,.38]],sable:['Sable froid',[.65,.58,.43]],olive:['Olive',[.48,.55,.22]],
 ciel:['Bleu du matin',[.36,.64,.83]],ivoire:['Ivoire pâle',[.83,.80,.69]],glace:['Bleu glacier',[.42,.74,.83]],
 bronze:['Bronze',[.54,.39,.22]],bleunuit:['Bleu noir',[.20,.30,.52]],aqua:['Aqua',[.20,.79,.65]],vertpin:['Vert pin',[.18,.45,.34]],
 lilas:['Lilas',[.67,.55,.80]],or:['Or doux',[.87,.69,.34]],cyclamen:['Cyclamen',[.80,.28,.44]],jade:['Jade laiteux',[.40,.69,.52]]
}).map(([id,[label,rgb]])=>[id,Object.freeze({id,label,rgb:Object.freeze(rgb)})])));
const rows={
 nova:['rouille','Cherche des silhouettes qui laissent deviner comment on les a assemblées.','Poches à croquis, lampe basse et coutures apparentes.','lampe rangement foulard'],
 iris:['mousse','Préfère les fibres douces qui ne l’accrochent pas pendant ses plantations.','Une lumière douce et des bols dont elle connaît la provenance.','veilleuse marmite foulard'],
 orion:['ambre','Aime les vestes solides avec des détails qu’on voit depuis la rampe.','Il écoute surtout les radios dont on sent le bouton tourner.','radio manteau rangement'],
 elio:['lavande','Porte volontiers des étoffes mouvantes qui suivent les basses.','Il collectionne les timbres chauds et les foulards un peu trop longs.','radio foulard veilleuse'],
 sora:['indigo','Choisit des tissus mats qu’on ne remarque pas de loin.','Une lampe orientable et des tiroirs bien étiquetés, pas de lueur inutile.','lampe rangement manteau'],
 tao:['vermillon','Aime les tabliers à larges attaches et les couleurs d’épices.','Une marmite qui garde la chaleur dure plus qu’une belle vitrine.','marmite rangement lampe'],
 lyra:['perle','Aime les contrastes doux plutôt que les éclats qui gênent l’observation.','Elle règle ses lumières assez bas pour pouvoir garder les yeux au ciel.','veilleuse lampe foulard'],
 kael:['vertdegris','Regarde si la fermeture et les coudes peuvent être remplacés.','Il répare les radios qui n’ont pas de composants scellés.','radio rangement manteau'],
 ada:['parchemin','Préfère les étoffes sans motif qui ne prennent pas la poussière.','Un coin lecture clair, des rangements séparés pour les sources.','lampe rangement foulard'],
 miko:['citron','Veut des bandes lisibles dans les rues et rien qui gêne les épaules.','Un manteau léger, des attaches courtes et des objets pratiques en retour de tournée.','manteau rangement veilleuse'],
 sol:['magenta','Cherche toujours la touche de couleur que les autres auraient enlevée.','Aime les petites lumières colorées et les foulards de scène.','veilleuse foulard lampe'],
 vega:['turquoise','Porte volontiers des pièces confortables, solides et faciles à prêter.','Mieux vaut une grande marmite et des choses qu’on peut partager.','marmite manteau rangement'],
 nami:['glace','Aime les textiles clairs qui sèchent vite après ses relevés.','Préfère les radios simples à emporter et les lampes étanches.','radio manteau lampe'],
 leon:['cuivre','Aime les couches fines, et remarque les finitions patinées à la main.','Pour le soir, une lampe de travail chaude et une radio à l’ancienne.','lampe radio rangement'],
 zara:['rosepoudre','Mélange pièce affirmée et détails discrets repris à la main.','Un foulard doit bien tomber, même recyclé; un manteau mérite une deuxième vie.','foulard manteau rangement'],
 remy:['petrol','Porte des matières souples, avec assez de poches pour ses trouvailles.','Un éclairage de lecture dirigé, pas une pièce toute éclairée.','lampe foulard rangement'],
 yuna:['aqua','Préfère les couleurs de serre aux vêtements qui bruissent.','Un fond sonore calme et une petite lueur près des boutures.','radio veilleuse foulard'],
 axel:['grisrail','Choisit des couches rugueuses qui résistent à une journée de rails.','Crochets, modules solides, radio qui ne craint pas de tomber.','rangement radio manteau'],
 lila:['prune','Retrouve le goût des tissus lourds qui changent sous les projecteurs.','Une veilleuse ambrée quand elle répète ses histoires la nuit.','veilleuse foulard lampe'],
 noor:['bleunuit','Cherche une matière qui a plus de nuances à l’ombre qu’au soleil.','Une seule bonne lampe avec un faisceau précis vaut mieux que plusieurs.','lampe veilleuse foulard'],
 finn:['olive','Aime les tissus qui se tachent sans devenir laids.','Ses graines ont besoin d’une boîte compartimentée avant qu’il trouve une nouvelle veste.','rangement marmite manteau'],
 ines:['ivoire','Choisit des formes sans raideur qui mettent les gens à l’aise.','Un foulard doux et une lampe assez chaude pour une discussion du soir.','foulard lampe rangement'],
 rio:['corail','Regarde les épaules et les genoux avant la couleur des vêtements.','Un manteau souple et une radio facile à emporter sur la terrasse.','manteau radio veilleuse'],
 maya:['jade','Aime les vestes prises dans plusieurs anciens patrons plutôt qu’un uniforme.','Un rangement modulaire et des outils qu’elle peut réparer.','rangement manteau radio'],
 oscar:['sable','Aime les textures mates sur lesquelles les traces se voient peu.','Les casseroles fiables et un bon coin chaud avant le service.','marmite veilleuse foulard'],
 selene:['lilas','Aime les reflets qui n’apparaissent que sous un angle précis.','Étoffes légères et lumières de faible intensité près de sa table.','foulard veilleuse lampe'],
 amir:['bronze','Choisit une coupe simple, des coudes renforcés et des fibres naturelles.','Le rangement doit montrer son assemblage, pas le cacher.','rangement lampe manteau'],
 tess:['ciel','Teste toujours si on peut bouger avec la veste en haut des tours.','Préfère un manteau compact et une radio qui n’accroche pas sa carte.','manteau radio rangement'],
 hugo:['or','Récupère les pièces de projection qui éclairent bien les anciens tissus.','Radio mémorisable et lampe de réglage : objets modestes mais exacts.','radio lampe manteau'],
 anouk:['violet','Choisit au toucher, surtout des étoffes dont on sent le relief.','Lumière de veille diffuse sur les terres et les objets en cours.','veilleuse lampe rangement'],
 enzo:['citron','Préfère les petits détails lumineux qui font sourire à l’atelier.','Une radio à dépanner puis un module pour les composants.','radio rangement veilleuse'],
 hana:['vertpin','Choisit des couleurs discrètes pour travailler près des insectes.','Une petite veilleuse dirigée par terre, pas de lumière qui attire tout.','veilleuse rangement lampe'],
 lucas:['petrol','Porte des vêtements silencieux, sans accessoires qui claquent.','Veut surtout comparer une voix sur une radio et sous une bonne lampe.','radio lampe foulard'],
 jade:['vertdegris','Teste la mobilité et l’accessibilité des poches de ses vestes.','Range ses plans debout pour les consulter sans vider une pile.','rangement manteau lampe'],
 pavel:['parchemin','Garde la même coupe quand elle est confortable au-dessus d’un jeu.','Une lampe qui éclaire toutes les cases, pas seulement les pièces blanches.','lampe foulard veilleuse'],
 aisha:['corail','Aime les couches légères et les fibres qui prennent peu les odeurs.','Un foulard simple accompagne mieux ses mélanges qu’un grand bijou.','foulard rangement veilleuse'],
 nils:['glace','Cherche la chaleur, même si le modèle n’attire personne en vitrine.','Écoute les mesures sur une radio au bouton tactile.','manteau radio veilleuse'],
 romy:['vermillon','Essaie ses manches en danse avant de dire qu’elles lui plaisent.','Veut des pièces colorées qu’elle peut laver après chaque répétition.','foulard veilleuse manteau'],
 kian:['rouille','Préfère ce qui ne pend pas dans les roues et se lave facilement.','D’abord des cases solides pour ses pièces, puis la radio d’atelier.','rangement radio manteau'],
 lou:['ambre','Aime les marquages qu’on distingue même sous une lampe presque vide.','Une lampe nette, un manteau repliable; le reste attend.','lampe manteau radio'],
 sacha:['perle','Aime les coutures assez discrètes pour ne pas voler la lumière.','Lampe de lecture précise et boite séparée pour chaque fragment.','lampe rangement radio'],
 emma:['or','Compare les fibres en pleine lumière et garde celles denses mais souples.','Range les coupons avant d’acheter; quand elle choisit, c’est un foulard.','foulard rangement lampe'],
 diego:['grisrail','Aime les couleurs sobres qui ne se reflètent pas dans ses images.','Une lampe orientable, un petit manteau noirci par l’usage.','lampe manteau veilleuse'],
 alba:['cyclamen','Choisit des vêtements visibles sans voler la place aux invités.','Aime les objets qu’on retrouve autour d’une grande table.','marmite foulard veilleuse'],
 theo:['magenta','Porte un détail qui n’a pas l’air sérieux à côté de son tablier de test.','Éclairage de jeu réglable avant une radio à histoires.','veilleuse radio foulard'],
 freya:['glace','Préfère les doublures épaisses et les couleurs des archives d’hiver.','Un manteau durable, puis de quoi lire des mesures tard le soir.','manteau lampe rangement'],
 malik:['bronze','Vérifie d’abord où une étincelle pourrait se loger dans la veste.','Organise ses outils par poids pour atteindre le bon sans regarder.','rangement manteau radio'],
 cora:['rosepoudre','Aime les ourlets repris et les tissus qui ont déjà voyagé.','Un foulard doit être beau aussi côté couture; elle n’aime pas les objets jetables.','foulard manteau rangement'],
 ilan:['aqua','Préfère les couches faciles à enlever quand les promenades chauffent.','Une radio de poche et une veilleuse pour partir avant le jour.','radio veilleuse manteau'],
 uma:['indigo','Déteste les habits qui ne laissent aucune place à ses gestes.','Une lampe seule pour réfléchir; les radios doivent avoir un vrai bouton d’arrêt.','lampe radio foulard']
};
const catalog=Object.freeze(Object.fromEntries(Object.entries(rows).map(([id,[color,summary,detail,order]])=>[id,Object.freeze({
 color,summary,detail,order:Object.freeze(order.split(' '))
})])));
const allItems=Object.freeze(['lampe','rangement','marmite','manteau','foulard','radio','veilleuse']);
const apparel=new Set(['manteau','foulard']);
const families=Object.freeze({
 artisan:{styles:[2,1],work:2,workLabel:'Veste d’atelier renforcée',base:[.15,.24,.28],protective:true},
 cuisine:{styles:[1,3],work:4,workLabel:'Pantalon de service et tablier',base:[.25,.24,.35],protective:true},
 terrain:{styles:[2,4],work:4,workLabel:'Tenue de terrain à bandes visibles',base:[.18,.29,.34],protective:true},
 scene:{styles:[0,3],work:3,workLabel:'Tenue d’atelier créatif',base:[.31,.21,.36]},
 archives:{styles:[0,1],work:1,workLabel:'Veste de travail mate',base:[.22,.25,.34]},
 service:{styles:[1,3],work:1,workLabel:'Tenue de service du quartier',base:[.25,.28,.36]}
});
const canon=s=>String(s||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const stableInt=(credit)=>Number.isFinite(credit)?Math.max(0,credit):0;
const mix=(a,b,x)=>a.map((v,i)=>Math.round((v+(b[i]-v)*x)*1000)/1000);
const colorFor=n=>{const valid=Array.isArray(n?.color)&&n.color.length===3&&n.color.every(x=>Number.isFinite(x)&&x>=0&&x<=1);return valid?n.color:null;};
function chooseFamily(actor){
 const job=canon(actor.role),work=actor.profile?.work;
 if(/chef|barista/.test(job))return 'cuisine';
 if(/mecanici|reparat|ingenieur|ebenis|forger|horloger|tisseu|coutur|cerami/.test(job)||work==='fabrique')return 'artisan';
 if(/pilote|cartograph|coursier|explorat|guetteur|botanist|oceanog|entomol|guide/.test(job))return 'terrain';
 if(/musici|chor[eé]|stylis|conteur|peintr|reflet|projection|inventeur|constellat|artist|ombre/.test(job)||work==='galerie')return 'scene';
 if(/histor|archiv|conserv|philosoph|astronom|detectiv/.test(job)||work==='archives')return 'archives';
 return 'service';
}
const qualities=Object.freeze([
 Object.freeze({id:'reuse',label:'Seconde main réparée',coat:.25,trim:.56}),
 Object.freeze({id:'everyday',label:'Tenue de tous les jours',coat:.44,trim:.69}),
 Object.freeze({id:'made',label:'Pièce ajustée et finie à la main',coat:.6,trim:.82})
]);
function compile(actor,credits){
 const id=String(actor.id||'unknown'),index=hash(id),familyId=chooseFamily(actor),family=families[familyId],temper=canon(actor.personality);
 const draft=Object.hasOwn(catalog,id)?catalog[id]:null;
 const favorite=draft?palette[draft.color]:Object.values(palette)[index%Object.keys(palette).length];
 const favoriteTrim=mix(favorite.rgb,colorFor(actor)||family.base,.19);
 const bold=/exubera|extravert|expressiv|audacieu|extravag/.test(temper),quiet=/discret|reserve|calme|contempl/.test(temper);
 const quality=qualities[stableInt(credits)>=37?2:stableInt(credits)>=21?1:0];
 const purchaseOrder=[...new Set([...(id==='rio'?['skate_planche']:[]),...(draft?.order||[]),...allItems.slice(index%allItems.length),...allItems])];
 const quietStyle=family.styles[quiet?0:index%family.styles.length];
 const wearStyle=bold?3:quietStyle;
 const name='Haut '+favorite.label.toLocaleLowerCase('fr');
 const initial=Object.freeze({id:quality.id+'-'+familyId,label:quality.label+' · '+name,quality:quality.id,style:wearStyle,
  coat:Object.freeze(mix(family.base,favorite.rgb,quality.coat*(quiet?.76:1))),trim:Object.freeze(mix(family.base,favoriteTrim,quality.trim)),accent:Object.freeze(mix(favorite.rgb,favoriteTrim,.32))});
 const seedOrder=purchaseOrder.filter(x=>x!=='skate_planche'&&!apparel.has(x));
 const starterObjects=stableInt(credits)<18?(familyId==='cuisine'?['marmite']:[]):stableInt(credits)<33?seedOrder.slice(0,1):seedOrder.slice(0,2);
 const taste=Object.freeze({summary:draft?.summary||'Choisit ses vêtements selon ses habitudes, pas selon les vitrines.',
  details:draft?.detail||'Garde en priorité les objets utiles à sa journée.'});
 return Object.freeze({id,favorite,taste,initial,starterObjects:Object.freeze(starterObjects),purchaseOrder:Object.freeze(purchaseOrder),
  family, familyId, quality, favoriteTrim:Object.freeze(favoriteTrim)});
}
function withWardrobe(profile,ownedIds,workKind){
 const ids=new Set(ownedIds),coatOwned=ids.has('manteau'),scarfOwned=ids.has('foulard');
 const atWork=workKind==='work'&&profile.family.protective;
 const coat=atWork?mix(profile.family.base,profile.favorite.rgb,.25):coatOwned?mix(profile.family.base,profile.favorite.rgb,.76):profile.initial.coat;
 const trim=scarfOwned?mix(profile.favoriteTrim,[.94,.90,.79],.24):profile.initial.trim;
 const style=atWork?profile.family.work:coatOwned?0:scarfOwned?3:profile.initial.style;
 const label=atWork?profile.family.workLabel:coatOwned?'Manteau porté'+(scarfOwned?' avec son foulard':''):scarfOwned?'Tenue rehaussée d’un foulard':profile.initial.label;
 return Object.freeze({id:atWork?'work-'+profile.familyId:coatOwned?'manteau':scarfOwned?'foulard':profile.initial.id,label,style,
  coat:Object.freeze([...coat]),trim:Object.freeze([...trim]),accent:profile.initial.accent,key:[profile.id,profile.quality.id,atWork?'work':'off',coatOwned?'coat':'-',scarfOwned?'scarf':'-'].join('/')});
}
const reportStyle=(profile,ownedIds,workKind)=>Object.freeze({
 favorite:profile.favorite,taste:profile.taste,initial:profile.initial,starterObjects:profile.starterObjects,
 purchaseOrder:profile.purchaseOrder,outfit:withWardrobe(profile,ownedIds,workKind)
});
export function residentStyle(actor,{ownedIds=[],workKind=actor?.plan?.kind,startingCredits=actor?.credits}={}){
 if(!actor?.id)return null;
 return reportStyle(compile(actor,startingCredits),Array.isArray(ownedIds)?ownedIds:[],workKind);
}
export function createCityStyling({residents=[],getOwnedIds,getStartingCredits}={}){
 const fixed=new Map(residents.map(a=>[a.id,compile(a,getStartingCredits?.(a.id)??a.credits)])),cache=new Map();
 function forActor(actor){
  const profile=fixed.get(actor?.id);if(!profile)return null;
  const owned=getOwnedIds?.(actor.id)||[],work=actor.plan?.kind;
  const stamp=[work==='work'?'work':'off',owned.includes('manteau'),owned.includes('foulard')].join(':');
  const prev=cache.get(actor.id);if(prev?.stamp===stamp)return prev.view;
  const view=reportStyle(profile,owned,work);
  cache.set(actor.id,{stamp,view});return view;
 }
 return Object.freeze({forActor,preferred:id=>fixed.get(id)?.purchaseOrder||[],starters:id=>fixed.get(id)?.starterObjects||[]});
}
