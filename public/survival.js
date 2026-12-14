import {STREET_BINS} from './street-spaces.js';
import {FERMENT_PRICE} from './city-alcohol.js';
export {FERMENT_PRICE};
// Cindy's fictional needs and local-only economy. No network, payments or health advice.
import {HOUSING_OBJECTS} from './city-housing.js';
export const SURVIVAL_VERSION = 2;
// Proof from the current engine transaction, never from saved or copied text.
const committedActivities=new WeakSet();
export const isCommittedActivity=event=>committedActivities.has(event);
export const SURVIVAL_NEEDS = Object.freeze({food:'Repas',water:'Eau',energy:'Énergie',toilet:'Toilettes',hygiene:'Hygiène'});
export const SURVIVAL_PRODUCTS = Object.freeze([
 {id:'eau',name:'Eau filtrée',price:1,effects:{water:38,toilet:-5}},
 {id:'cafe_aurora',name:'Café filtre des Aurores',price:4,effects:{water:15,energy:12,toilet:-6}},
 {id:'pain',name:'Pain aux céréales',price:2,effects:{food:25}},
 {id:'banane',name:'Banane',price:3,effects:{food:24,water:5}},
 {id:'fruits',name:'Fruits des serres',price:3,effects:{food:22,water:8}},
 {id:'fruit_toit',name:'Fruit du toit du 101',price:3,effects:{food:22,water:8}},
 {id:'baie_azur',name:'Baie azur du toit',price:2,effects:{food:15,water:5}},
 {id:'soupe',name:'Soupe des voisins',price:4,effects:{food:40,water:15}},
 {id:'repas_marche',name:'Bol du marché',price:6,effects:{food:60,energy:5}},
 {id:'repas_jardin',name:'Bol du Jardin',price:6,effects:{food:60,energy:5}},
 {id:'repas_azur',name:'Bol aux baies azur',price:6,effects:{food:60,energy:5}},
 {id:'repas',name:'Repas du jour',price:6,effects:{food:60,energy:5}},
 {id:'croissant_aurores',name:'Croissant des Aurores',price:3,effects:{food:30}},
 {id:'beigne_orbite',name:'Beigne orbite',price:4,effects:{food:32}},
 {id:'muffin_lueur',name:'Muffin lueur',price:3,effects:{food:28}},
 {id:'scone_aurores',name:'Scone des Aurores',price:3,effects:{food:28}}
].map(p=>Object.freeze({...p,effects:Object.freeze(p.effects)})));
/** One inert story object, selected by the canonical campaign, never a reward currency. */
export const KEEPSAKE_ITEMS=Object.freeze([
 {id:'souvenir_fil',choiceId:'carry_thread',name:'Fil lumineux devenu mat',category:'souvenirs',depositValue:0,sellValue:0,maxStack:1,description:'Souvenir fictif du jeu : un fragment de fibre lumineuse devenu mat, inerte et sans données personnelles. À conserver, sans usage ni valeur marchande.'},
 {id:'souvenir_bol',choiceId:'carry_cup',name:'Petit bol de réemploi',category:'souvenirs',depositValue:0,sellValue:0,maxStack:1,description:'Souvenir fictif du jeu : un petit bol de réemploi, non vivant. À conserver, sans usage ni valeur marchande.'},
 {id:'souvenir_billet',choiceId:'carry_ticket',name:'Billet sans destination',category:'souvenirs',depositValue:0,sellValue:0,maxStack:1,description:'Souvenir fictif du jeu : un ancien billet sans destination, qui ne prescrit aucune route. À conserver, sans usage ni valeur marchande.'}
].map(Object.freeze));
/** Nonconsumable fictional objects in Aurora, never belongings inferred from Cindy's real life. */
export const RECOVERY_ITEMS=Object.freeze([
 {id:'canette',name:'Canette vide',category:'consigne',depositValue:1,sellValue:0,maxStack:20,description:'Contenant du jeu à rapporter dans une borne de consigne.'},
 {id:'bouteille',name:'Bouteille consignée',category:'consigne',depositValue:2,sellValue:0,maxStack:20,description:'Bouteille vide du jeu acceptée par les bornes de consigne.'},
 {id:'terre_toit',name:'Sac de terre pour bac',category:'jardin',depositValue:0,sellValue:0,maxStack:4,description:'Avec une dose d’engrais, renouvelle les réserves du bac extérieur du 101 après les récoltes de départ.'},
 {id:'engrais_toit',name:'Dose d’engrais pour bac',category:'jardin',depositValue:0,sellValue:0,maxStack:4,description:'Avec un sac de terre, recharge un cycle de culture sur le 101. Il faut encore de l’eau du robinet.'},
 {id:'semence_baie_azur',name:'Semences de baie azur',category:'jardin',depositValue:0,sellValue:0,maxStack:4,description:'Un sachet pour le bac extérieur du 101. Il faut aussi de la terre, de l’engrais et de l’eau.'},
 {id:'ferraille',name:'Métal de récupération',category:'materiaux',depositValue:0,sellValue:2,maxStack:20,description:'Morceau de métal déposé pour le réemploi dans la ville fictive.'},
 {id:'composant',name:'Composant récupérable',category:'materiaux',depositValue:0,sellValue:4,maxStack:20,description:'Pièce de réemploi fictive que le pawn shop peut acheter.'},
 {id:'bracelet',name:'Bracelet de cuivre fictif',category:'bijoux',depositValue:0,sellValue:9,maxStack:5,description:'Bijou du jeu découvert dans un bac de dons, sans lien avec vos biens réels.'},
 {id:'pendentif',name:'Pendentif de verre fictif',category:'bijoux',depositValue:0,sellValue:12,maxStack:5,description:'Petit bijou du jeu proposé au réemploi, sans histoire personnelle attribuée à Cindy.'},
 ...KEEPSAKE_ITEMS
].map(Object.freeze));
/** Stable, bounded street anchors. No arbitrary caller-authored pickup can mint an item. */
export const ARRIVAL_TRACE='Le papier est encore tiède. Deux signaux ont la même heure, mais leurs courbes ne se superposent pas. À côté, le contact de la porte de service est resté fermé.';
export const ARRIVAL_NOTE='Si tu lis ceci, tu as bien traversé. Ne donne pas ton nom à la première borne. Cherche au café le témoin qui se souvient d’une date impossible. Sur la poignée de la valise : trois traits, celui du milieu interrompu.';
export const STARTER_CREDITS=40;
const LEGACY_STARTER_CREDITS=18;
export const STARTER_POINT=Object.freeze({id:'valise_depart',itemId:'valise',quantity:1,x:.2,z:24.8,label:'Valise laissée pour Cindy',repeat:'once',starter:true});
const binsById=new Map(STREET_BINS.map(b=>[b.id,b]));
const BINNED_CANS = Object.freeze({
 canette_entree:'south-west',canette_avenue_sud:'south-east',canette_terrasse:'south-west',
 canette_hopital:'south-east',canette_ecole:'market',canette_jeux:'games',canette_allee_marche:'market',
 canette_passage_jardin:'east-garden',canette_vestiaire:'clothes',canette_passerelles:'west-garden',
 canette_rue_centrale:'place',canette_plaza:'west-garden',canette_mnemo:'library',canette_studio:'studio',
 canette_electronique:'library',canette_quartier_nord:'north-west',canette_epicerie:'north-east',
 canette_cinema:'north-east',canette_consigne:'north-west',canette_allee_gare:'station',canette_belvedere:'station'
});
const GROUND_CANS=Object.freeze({
 canette_cafe:{x:12.95,z:13.1,label:'Canettes au coin du café'},
 canette_marche:{x:-12.95,z:-5,label:'Canettes contre le coin du marché'},
 canette_place:{x:21.4,z:-34.7,label:'Canettes au bord du Jardin des résonances'},
 canette_gare:{x:-12.9,z:-94.9,label:'Canettes contre le mur près du centre d’approvisionnement'}
});
const locateRecoveryPoint=point=>{
 const bin=binsById.get('trash-'+BINNED_CANS[point.id]);
 if(bin)return {...point,...bin.approach,containerId:bin.id,label:point.quantity>1?'Canettes dans la poubelle':'Canette dans la poubelle'};
 return {...point,...GROUND_CANS[point.id]};
};
export const RECOVERY_POINTS=Object.freeze([
 {id:'canette_cafe',itemId:'canette',quantity:2,x:6.4,z:17,label:'Deux canettes près du café',repeat:'daily'},
 {id:'bouteille_boulangerie',itemId:'bouteille',quantity:1,x:-6.4,z:20,label:'Bouteille près de la boulangerie',repeat:'daily'},
 {id:'metal_atelier',itemId:'ferraille',quantity:2,x:-6.4,z:7,label:'Chutes de métal à récupérer',repeat:'daily'},
 {id:'canette_marche',itemId:'canette',quantity:3,x:-6.4,z:-12,label:'Canettes près du marché',repeat:'daily'},
 {id:'bouteille_jardin',itemId:'bouteille',quantity:1,x:6.4,z:-20,label:'Bouteille au bord du jardin',repeat:'daily'},
 {id:'bracelet_dons',itemId:'bracelet',quantity:1,x:-6.4,z:-26,label:'Bracelet dans le bac de dons',repeat:'once'},
 {id:'canette_place',itemId:'canette',quantity:2,x:6.4,z:-47,label:'Canettes au bord de la place',repeat:'daily'},
 {id:'composant_fabrique',itemId:'composant',quantity:1,x:6.4,z:-65,label:'Composant dans le bac de réemploi',repeat:'daily'},
 {id:'pendentif_dons',itemId:'pendentif',quantity:1,x:-6.4,z:-72,label:'Pendentif dans un bac de dons',repeat:'once'},
 {id:'canette_gare',itemId:'canette',quantity:3,x:-6.4,z:-91,label:'Canettes près du centre d’approvisionnement',repeat:'daily'},
 {id:'canette_entree',itemId:'canette',quantity:1,x:-2.85,z:24.6,label:'Canette près de l’entrée du quartier',repeat:'daily'},
 {id:'canette_avenue_sud',itemId:'canette',quantity:2,x:2.75,z:21,label:'Canettes au sud de l’avenue',repeat:'daily'},
 {id:'canette_terrasse',itemId:'canette',quantity:1,x:-3.1,z:12.6,label:'Canette près de la terrasse',repeat:'daily'},
 {id:'canette_hopital',itemId:'canette',quantity:1,x:3.1,z:8,label:'Canette vers l’hôpital',repeat:'daily'},
 {id:'canette_ecole',itemId:'canette',quantity:1,x:-2.85,z:2,label:'Canette près de l’école',repeat:'daily'},
 {id:'canette_jeux',itemId:'canette',quantity:2,x:3.05,z:-3.8,label:'Canettes vers la salle de jeux',repeat:'daily'},
 {id:'canette_allee_marche',itemId:'canette',quantity:1,x:-3,z:-8,label:'Canette dans l’allée du marché',repeat:'daily'},
 {id:'canette_passage_jardin',itemId:'canette',quantity:1,x:3.2,z:-17,label:'Canette vers le jardin',repeat:'daily'},
 {id:'canette_vestiaire',itemId:'canette',quantity:1,x:-3.25,z:-23,label:'Canette près du vestiaire',repeat:'daily'},
 {id:'canette_passerelles',itemId:'canette',quantity:2,x:-2.85,z:-26.5,label:'Canettes au pied des passerelles',repeat:'daily'},
 {id:'canette_rue_centrale',itemId:'canette',quantity:1,x:2.6,z:-39,label:'Canette dans la rue centrale',repeat:'daily'},
 {id:'canette_plaza',itemId:'canette',quantity:1,x:-2.8,z:-47,label:'Canette en face de la Place des possibles',repeat:'daily'},
 {id:'canette_mnemo',itemId:'canette',quantity:1,x:3,z:-54.7,label:'Canette vers la Mnémothèque',repeat:'daily'},
 {id:'canette_studio',itemId:'canette',quantity:2,x:-2.9,z:-58,label:'Canettes près du studio',repeat:'daily'},
 {id:'canette_electronique',itemId:'canette',quantity:1,x:3.1,z:-63,label:'Canette vers le Comptoir électronique',repeat:'daily'},
 {id:'canette_quartier_nord',itemId:'canette',quantity:1,x:-3.15,z:-70,label:'Canette dans le quartier nord',repeat:'daily'},
 {id:'canette_epicerie',itemId:'canette',quantity:1,x:2.85,z:-76,label:'Canette vers l’épicerie',repeat:'daily'},
 {id:'canette_cinema',itemId:'canette',quantity:2,x:3.2,z:-82,label:'Canettes près du cinéma',repeat:'daily'},
 {id:'canette_consigne',itemId:'canette',quantity:1,x:-3.15,z:-85.5,label:'Canette en face de la consigne',repeat:'daily'},
 {id:'canette_allee_gare',itemId:'canette',quantity:1,x:3,z:-91,label:'Canette près de l’accès au centre d’approvisionnement',repeat:'daily'},
 {id:'canette_belvedere',itemId:'canette',quantity:1,x:-3.05,z:-94.7,label:'Canette vers le belvédère',repeat:'daily'}
].map(locateRecoveryPoint).map(Object.freeze));
export const SURVIVAL_LIMITS=Object.freeze({credits:9999,stack:20,collectionRadius:2.8,collectionMinutes:3,objectRadius:2.8});
/** These are standing positions beside actual room props, not caller-supplied rewards. */
export const INTERACTIVE_OBJECTS=Object.freeze([
 {id:'repair_lamp',venueId:'atelier',x:-3.2,z:-2.1,label:'Lampe de récupération',description:'La lampe d’essai basse tension reste éteinte. Examinez la panne avant de toucher aux pièces.',itemId:'composant',quantity:1,finished:'Le test de réparation est enregistré. L’atelier vous a laissé un composant de réemploi dans le sac, une seule fois.'},
 {id:'harvest_planter',venueId:'jardin',x:-3.2,z:4,label:'Bac de fruits partagé',description:'Un panneau autorise une petite récolte après avoir entretenu le bac. L’arrosoir du jardin est à disposition.',itemId:'fruits',quantity:1,finished:'Le bac est entretenu et cette récolte a été ajoutée au sac. Les autres fruits restent pour les voisins.'},
 {id:'read_archive',venueId:'bibliotheque',x:3.2,z:-2.2,label:'Cadre des usages d’Aurora',description:'Une cartouche projette deux fragments de récit dans un cadre prismatique : on sélectionne une couche lumineuse, sans pages de papier. Cette lecture n’apporte aucun indice d’enquête.',finished:'Lecture conservée : réparer prolonge la vie d’un objet ; les jardins partagés demandent de laisser une part aux voisins. Aucun indice d’enquête ni objet n’a été attribué.'}
].map(Object.freeze));
const OBJECT_STAGES={
 repair_lamp:[
  {label:'Diagnostic',description:'La fiche de la lampe indique : ampoule intacte, connecteur desserré. L’appareil est déjà débranché sur l’établi.',minutes:3,options:[
   {id:'inspect_connector',label:'Examiner le connecteur desserré',description:'Comparer la fiche de diagnostic et la pièce.',success:true,message:'Le connecteur mal engagé explique la panne. La lampe reste débranchée pour la réparation.'},
   {id:'replace_bulb',label:'Remplacer l’ampoule intacte',description:'Choisir une nouvelle ampoule.',message:'L’ampoule est intacte : la changer ne corrigerait pas le connecteur desserré. Rien n’a été consommé.'}]},
  {label:'Réparation',description:'Le connecteur est accessible et la lampe est débranchée. La pièce porte un repère d’alignement.',minutes:5,options:[
   {id:'align_connector',label:'Aligner et remettre le connecteur',description:'Suivre le repère, sans forcer.',success:true,message:'Le connecteur est correctement remis. Il reste à essayer la lampe sur le banc de test.'},
   {id:'force_cable',label:'Tirer sur le câble',description:'Essayer de déplacer la pièce par son câble.',message:'Tirer sur le câble risquerait d’abîmer la pièce. Le repère indique comment aligner le connecteur, sans forcer.'}]},
  {label:'Vérification',description:'Le connecteur tient en place. Le banc de test protégé permet de vérifier la lumière.',minutes:2,options:[
   {id:'test_lamp',label:'Lancer le test de la lampe',description:'Vérifier qu’elle s’allume sans clignoter.',success:true,message:'L’essai de réparation est terminé. Un composant récupérable rejoint votre sac.'},
   {id:'skip_test',label:'Ranger sans tester',description:'Considérer la réparation terminée.',message:'La réparation n’est pas encore vérifiée. Testez la lampe avant de la remettre en service.'}]}
 ],
 harvest_planter:[
  {label:'Entretien du bac',description:'La terre est sèche. Un arrosoir plein appartient au jardin et reste sur place après usage.',minutes:4,options:[
   {id:'water_planter',label:'Arroser doucement au pied des plants',description:'Utiliser l’arrosoir partagé, sans prendre d’eau dans votre sac.',success:true,message:'La terre est humidifiée. Les fruits déjà mûrs peuvent être récoltés.'},
   {id:'pick_early',label:'Cueillir avant d’entretenir le bac',description:'Prendre tout de suite une poignée de fruits.',message:'Le panneau demande d’entretenir le bac avant la récolte. L’arrosoir est juste à côté.'}]},
  {label:'Petite récolte',description:'Choisissez les fruits déjà mûrs, sans arracher les jeunes pousses. Cette récolte est unique.',minutes:3,options:[
   {id:'harvest_ripe',label:'Récolter une portion de fruits mûrs',description:'Laisser les jeunes fruits et une part pour les voisins.',success:true,message:'Une portion de fruits des serres rejoint votre sac. Le reste est laissé aux voisins.'},
   {id:'harvest_green',label:'Cueillir les petits fruits verts',description:'Prendre les fruits qui n’ont pas encore mûri.',message:'Les fruits verts ont encore besoin de pousser. Choisissez une portion déjà mûre.'}]}
 ],
 read_archive:[
  {label:'Activer le cadre prismatique',description:'L’index lumineux présente deux fragments originaux de fiction : les réparations et les jardins partagés.',minutes:1,options:[
   {id:'open_book',label:'Déployer l’index lumineux',description:'Choisir ensuite le fragment à déplier.',success:true,message:'Le cadre déploie son index. Vous pouvez choisir une couche du récit.'}]},
  {label:'Déplier un fragment',description:'Les deux fragments peuvent être consultés sur place. Cette lecture est une activité de quartier, pas une preuve de campagne.',minutes:5,options:[
   {id:'read_repairs',label:'Lire « La seconde vie des objets »',description:'Un fragment de récit sur les ateliers du quartier.',success:true,text:'« Une réparation raconte deux histoires : celle de la panne et celle de la personne qui a choisi de garder l’objet. »'},
   {id:'read_gardens',label:'Lire « La part des voisins »',description:'Un fragment de récit sur les jardins partagés.',success:true,text:'« Les jardins d’Aurora n’appartiennent pas au premier venu. Arroser, cueillir juste assez et laisser mûrir : trois façons de faire une place au voisin. »'}].map(option=>({...option,message:option.text+' Lecture notée, sans objet ni indice d’enquête.'}))}
 ]
};
/** Four additional cycles. The original lamp, prism reader and one-off harvest remain unchanged. */
export const REPEATABLE_ACTIVITIES=Object.freeze([
 {id:'cook_meal',venueId:'cantine',x:3.2,z:-5.8,label:'Cuisiner un repas',description:'Préparer vos provisions dans la cuisine équipée. Un repas rejoint réellement le sac.',cooldownMinutes:60,allowsApartment:true},
 {id:'sort_parts',venueId:'atelier',x:-3.2,z:3.8,label:'Trier les pièces de l’atelier',description:'Lire les repères, trier puis compter un lot de réemploi contre 6 crédits fictifs.',cooldownMinutes:120},
 {id:'repair_radio',venueId:'atelier',x:3.2,z:-2.3,label:'Réparer la radio de réemploi',description:'Diagnostiquer la radio de démonstration, remplacer un composant du sac et vérifier le résultat.',cooldownMinutes:180},
 {id:'grow_planter',venueId:'jardin',x:3.2,z:4,label:'Cultiver le bac des nouveaux cycles',description:'Entretenir le bac de droite, utiliser une portion d’eau puis laisser mûrir une nouvelle récolte. Le bac unique de gauche reste inchangé.',cooldownMinutes:240}
].map(Object.freeze));
const MAX_ACTIVITY_CYCLES=999999,GROWTH_MINUTES=120;
const MEAL_RECIPES=Object.freeze({bread_meal:Object.freeze({pain:2}),fruit_meal:Object.freeze({pain:1,fruits:1})});
const REPEATABLE_STAGES={
 cook_meal:[
  {label:'Choisir les provisions',description:'Deux recettes donnent un repas. Les ingrédients ne seront retirés qu’à la fin, avec l’ajout du repas au sac.',minutes:2,options:[
   {id:'bread_meal',label:'Repas de pain · 2 pains',description:'Utiliser deux pains du sac, avec les condiments de la cuisine.',success:true,message:'Recette au pain choisie. Les provisions restent dans votre sac jusqu’à la fin.'},
   {id:'fruit_meal',label:'Assiette de saison · 1 pain + 1 fruit',description:'Préparer un pain et une portion de fruits du sac.',success:true,message:'Assiette de saison choisie. Les provisions restent dans votre sac jusqu’à la fin.'}]},
  {label:'Préparer la cuisine',description:'Le plan de travail doit être propre avant de préparer les provisions.',minutes:4,options:[
   {id:'clean_worktop',label:'Nettoyer puis préparer les ingrédients',description:'Utiliser le matériel de la cuisine, sans encore retirer les provisions du sac.',success:true,message:'Le plan est propre et le matériel est prêt. Il reste à terminer le repas.'},
   {id:'skip_cleaning',label:'Poser les ingrédients sans nettoyer',description:'Essayer de passer directement au repas.',message:'Un plan propre permet de cuisiner correctement. Rien n’est perdu : nettoyez-le avant de continuer.'}]},
  {label:'Terminer le repas',description:'Vérifier les provisions choisies, les préparer et ranger une portion de repas dans le sac.',minutes:9,options:[
   {id:'finish_meal',label:'Préparer et emporter le repas',description:'Les ingrédients sont échangés ensemble contre un repas du jour.',success:true,message:'Un repas du jour rejoint votre sac. Les provisions de la recette ont été utilisées.'},
   {id:'serve_empty',label:'Ranger l’assiette vide',description:'Essayer de conclure sans préparer les ingrédients.',message:'L’assiette est encore vide. Préparez la recette pour obtenir un vrai repas dans votre sac.'}]}
 ],
 sort_parts:[
  {label:'Lire les repères',description:'Le lot contient du métal et des pièces fragiles. Les bacs portent des repères distincts.',minutes:10,options:[
   {id:'read_labels',label:'Lire les étiquettes des bacs',description:'Repérer le métal et les éléments fragiles.',success:true,message:'Les destinations des pièces sont repérées. Le lot peut être trié.'},
   {id:'guess_labels',label:'Choisir les bacs au hasard',description:'Commencer sans consulter les repères.',message:'Les repères évitent de mélanger les matériaux. Vous pouvez les consulter sans perdre de pièces.'}]},
  {label:'Trier le lot',description:'Les éléments fragiles vont dans les casiers protégés, le métal dans le bac de récupération.',minutes:20,options:[
   {id:'sort_materials',label:'Séparer métal et pièces fragiles',description:'Suivre les repères lus sur les bacs.',success:true,message:'Le lot est trié. Comptez les pièces avant de remettre le travail à l’accueil.'},
   {id:'mix_materials',label:'Tout verser dans le même bac',description:'Ignorer les catégories.',message:'Ce mélange ne termine pas le tri. Reprenez les catégories, sans perte ni sanction.'}]},
  {label:'Vérifier le lot',description:'Le comptage vérifie que les pièces triées correspondent à la fiche du lot.',minutes:15,options:[
   {id:'count_parts',label:'Compter et remettre le lot · +6 crédits',description:'Terminer 45 minutes de travail au total. Le prochain lot attendra 120 minutes vécues.',success:true,message:'Le lot est compté et remis. L’atelier vous verse 6 crédits fictifs.'},
   {id:'skip_count',label:'Remettre sans compter',description:'Omettre la vérification finale.',message:'Le comptage manque encore. Votre tri est conservé, vérifiez le lot avant de le remettre.'}]}
 ],
 repair_radio:[
  {label:'Diagnostic de la radio',description:'La radio de démonstration est débranchée sur le banc protégé. La fiche indique un module usé, pas un problème de coque.',minutes:4,options:[
   {id:'inspect_module',label:'Comparer le module à la fiche',description:'Repérer le composant usé, appareil débranché.',success:true,message:'Le module usé est identifié. Un composant de votre sac sera nécessaire pour terminer.'},
   {id:'polish_case',label:'Polir seulement la coque',description:'Améliorer l’extérieur sans traiter la panne.',message:'La coque ne cause pas la panne. Vous pouvez reprendre le diagnostic sans perte.'}]},
  {label:'Préparer le remplacement',description:'Le banc protégé indique comment placer le composant de remplacement. Aucun branchement libre n’est nécessaire.',minutes:7,options:[
   {id:'align_module',label:'Aligner le module sur les repères',description:'Préparer le remplacement. La pièce sera prélevée avec la validation finale.',success:true,message:'Le remplacement est prêt. Le test final utilisera un composant et validera le paiement.'},
   {id:'force_module',label:'Forcer le module à l’envers',description:'Ignorer les repères du banc.',message:'Les repères indiquent l’orientation attendue. Rien n’a été consommé, replacez le module sans forcer.'}]},
  {label:'Test final',description:'Le test intégré du banc vérifie la radio. Un composant du sac est nécessaire ; la réparation rapporte 10 crédits fictifs.',minutes:4,options:[
   {id:'test_radio',label:'Remplacer et tester · −1 composant, +10 crédits',description:'La pièce et le paiement sont échangés ensemble uniquement si tout peut être enregistré.',success:true,message:'Le test de la radio est réussi. Un composant a été utilisé et 10 crédits fictifs ont été versés.'},
   {id:'skip_radio_test',label:'Déclarer la radio réparée sans test',description:'Ne pas vérifier le résultat.',message:'La radio doit encore passer le test du banc. La préparation est conservée, sans frais supplémentaires.'}]}
 ],
 grow_planter:[
  {label:'Préparer le nouveau cycle',description:'Ce bac de droite est distinct du bac unique. Les graines et outils partagés restent au jardin.',minutes:5,options:[
   {id:'prepare_bed',label:'Aérer la terre et espacer les jeunes plants',description:'Commencer un nouveau cycle avec les semences du jardin.',success:true,message:'Le nouveau cycle est préparé. Il faut maintenant une portion d’eau de votre sac.'},
   {id:'crowd_bed',label:'Entasser les plants',description:'Les serrer sans laisser de place.',message:'Les plants ont besoin d’espace. Vous pouvez les espacer sans perdre de semences.'}]},
  {label:'Arroser le nouveau cycle',description:'Utiliser une portion d’eau du sac. Les fruits mûriront après 120 minutes vécues dans le jeu, jamais pendant votre absence.',minutes:3,options:[
   {id:'water_cycle',label:'Arroser au pied · −1 eau',description:'L’eau est retirée une seule fois. Vous pouvez quitter le jardin et reprendre plus tard.',success:true,message:'Une portion d’eau a été utilisée. La récolte sera prête après 120 minutes vécues dans le jeu.'},
   {id:'harvest_seedlings',label:'Cueillir les jeunes plants',description:'Essayer de récolter avant l’arrosage et la maturation.',message:'Ces plants ne portent pas encore de fruits mûrs. Arrosez puis laissez passer du temps dans le jeu.'}]},
  {label:'Récolter après maturation',description:'Prélever deux portions de fruits mûrs et laisser le reste aux voisins.',minutes:4,options:[
   {id:'harvest_cycle',label:'Récolter deux portions de fruits',description:'La récolte entre dans le sac seulement si les deux portions y tiennent.',success:true,message:'Deux portions de fruits des serres rejoignent votre sac. Le bac pourra accueillir un autre cycle plus tard.'},
   {id:'pull_roots',label:'Arracher toutes les racines',description:'Prendre les plants au lieu de cueillir les fruits.',message:'Les plants restent au jardin. Cueillez seulement les fruits mûrs, sans arracher les racines.'}]}
 ]
};
// Match the six deterministic apartment kitchens in interiors.mjs, not caller-authored anchors.
function apartmentKitchen(residentId){
 if(typeof residentId!=='string'||!(/^[a-z][a-z0-9_-]{0,31}$/).test(residentId))return null;
 let hash=2166136261;for(const c of residentId){hash^=c.charCodeAt(0);hash=Math.imul(hash,16777619);}
 const zone=[1,4,2,5,5,0][(hash>>>0)%6];return {x:zone<3?-3.2:3.2,z:[5.3,-.5,-6.3][zone%3]};
}
function activityLocation(activity,context){
 if(activity.allowsApartment&&context.type==='apartment'&&context.hasKitchen===true){const anchor=apartmentKitchen(context.residentId);if(anchor)return {...anchor,venueId:'apartment',locationId:'home:'+context.residentId};}
 if(context.type==='venue'&&context.venueId===activity.venueId)return {x:activity.x,z:activity.z,venueId:activity.venueId,locationId:activity.venueId};
 return null;
}
function normalizeRepeatables(source,elapsedMinutes){
 const progress={};
 for(const activity of REPEATABLE_ACTIVITIES){
  const raw=source&&typeof source==='object'&&Object.hasOwn(source,activity.id)?source[activity.id]:null;
  if(!raw||typeof raw!=='object'||Array.isArray(raw))continue;
  const own=key=>Object.hasOwn(raw,key)?raw[key]:undefined;
  const completedCount=Math.floor(finite(own('completedCount'),0,0,MAX_ACTIVITY_CYCLES));
  const nextAt=finite(own('nextAt'),0,0,Math.min(1e8,elapsedMinutes+activity.cooldownMinutes));
  let stage=Number.isInteger(own('stage'))&&own('stage')>0&&own('stage')<REPEATABLE_STAGES[activity.id].length?own('stage'):0;
  const home=activity.allowsApartment&&typeof own('locationId')==='string'&&own('locationId').startsWith('home:')&&apartmentKitchen(own('locationId').slice(5));
  const locationId=own('locationId')===activity.venueId?activity.venueId:home?own('locationId'):null;
  const recipe=activity.id==='cook_meal'&&Object.hasOwn(MEAL_RECIPES,own('recipe'))?own('recipe'):null;
  const readyAt=finite(own('readyAt'),0,0,Math.min(1e8,elapsedMinutes+GROWTH_MINUTES));
  if(!locationId||(activity.id==='cook_meal'&&!recipe)||(activity.id==='grow_planter'&&stage===2&&(!Number.isFinite(own('readyAt'))||readyAt<=0)))stage=0;
  const record={stage,completedCount,nextAt};
  if(stage){record.locationId=locationId;if(recipe)record.recipe=recipe;if(activity.id==='grow_planter'&&stage===2)record.readyAt=readyAt;}
  // Only four fixed records; no prose, timestamps, rewards or arbitrary keys are retained.
  progress[activity.id]=record;
 }
 return progress;
}
function repeatableRecord(state,id){return state.repeatableProgress[id]||{stage:0,completedCount:0,nextAt:0};}
function activityTransaction(state,id,stage,recipe){
 const last=stage===REPEATABLE_STAGES[id].length-1;
 const costs=last&&id==='cook_meal'?MEAL_RECIPES[recipe]||{}:last&&id==='repair_radio'?{composant:1}:id==='grow_planter'&&stage===1?{eau:1}:{};
 const gains=last&&id==='cook_meal'?{repas:1}:last&&id==='grow_planter'?{fruits:2}:{};
 const credits=last&&id==='sort_parts'?6:last&&id==='repair_radio'?10:0;
 let issue=null;
 for(const [itemId,quantity]of Object.entries(costs))if(state.inventory[itemId]<quantity){issue='Il manque '+quantity+' × '+ALL_ITEMS.find(item=>item.id===itemId).name+' dans le sac. Votre progression est conservée.';break;}
 const full=Object.entries(gains).some(([itemId,quantity])=>state.inventory[itemId]-(costs[itemId]||0)+quantity>(ALL_ITEMS.find(item=>item.id===itemId).maxStack||MAX_STACK));
 if(!issue&&full)issue='Votre sac ne peut pas recevoir tout le résultat. Libérez une place ; aucune ressource n’a été retirée et la progression reste conservée.';
 if(!issue&&state.credits>MAX_CREDITS-credits)issue='Votre porte-monnaie ne peut pas recevoir tout ce paiement. Gardez votre progression pour plus tard ; aucune pièce n’a été consommée.';
 return {costs,gains,credits,full,issue};
}
/** Pure UI contract. The host supplies actual room/access/staff and player position on every step. */
export function getRepeatableStatus(input,activityId,context={}){
 const activity=REPEATABLE_ACTIVITIES.find(a=>a.id===activityId);if(!activity)return null;
 context=context&&typeof context==='object'?context:{};
 const state=createSurvivalState(input),record=repeatableRecord(state,activityId),stage=REPEATABLE_STAGES[activityId][record.stage],location=activityLocation(activity,context);
 const nearby=!!location&&context.authorized===true&&Number.isFinite(context.x)&&Number.isFinite(context.z)&&Math.hypot(context.x-location.x,context.z-location.z)<=SURVIVAL_LIMITS.objectRadius;
 const cooldownMinutes=Math.ceil(Math.max(0,record.nextAt-state.elapsedMinutes,activityId==='sort_parts'?state.nextWorkAt-state.elapsedMinutes:0));
 const waitingMinutes=activityId==='grow_planter'&&record.stage===2?Math.ceil(Math.max(0,record.readyAt-state.elapsedMinutes)):0;
 const transaction=activityTransaction(state,activityId,record.stage,record.recipe),completed=record.stage===0&&record.completedCount>0&&cooldownMinutes>0;
 const staffRequired=activityId!=='grow_planter'&&location?.venueId!=='apartment';
 let issue=!nearby?'Approchez de cette activité dans le bon lieu accessible.':record.stage&&location.locationId!==record.locationId?'Cette préparation se poursuit dans le lieu où vous l’avez commencée.':staffRequired&&context.serviceState?.deskOpen!==true?'Une personne disponible à l’accueil doit encadrer cette activité. Revenez pendant une permanence.':record.completedCount>=MAX_ACTIVITY_CYCLES?'La limite de cycles de cette partie est atteinte. Vos résultats sont conservés.':cooldownMinutes?'Prochain cycle dans '+cooldownMinutes+' minutes vécues.':waitingMinutes?'Les fruits mûrissent encore : '+waitingMinutes+' minutes vécues restantes. Aucun temps ne passe pendant votre absence.':null;
 const neededMinutes=stage.minutes+(activityId==='grow_planter'&&record.stage===1?GROWTH_MINUTES+REPEATABLE_STAGES.grow_planter[2].minutes:0);
 if(!issue&&state.elapsedMinutes>1e8-neededMinutes)issue='Cette partie a atteint la limite de son horloge. Votre progression reste conservée.';
 if(!issue&&activityId==='sort_parts'&&record.stage===0&&(state.needs.energy<30||state.needs.food<20||state.needs.water<20))issue='Récupérez un peu avant de commencer le tri. L’accueil solidaire de la place reste gratuit.';
 if(!issue&&transaction.issue)issue=transaction.issue;
 if(!issue&&activityId==='cook_meal'&&record.stage===2&&location?.venueId==='cantine'&&context.cookingWaterAvailable===false)
  issue='Il manque une unité d’eau potable pour terminer ce repas. Tes ingrédients et ta progression sont conservés.';
 const planned=activityTransaction(state,activityId,REPEATABLE_STAGES[activityId].length-1,record.recipe);
 const costs=activityId==='grow_planter'?{eau:1}:{...planned.costs};
 const options=stage.options.map(({id,label,description})=>({id,label,description,minutes:stage.minutes,...(activityId==='cook_meal'&&record.stage===0?{costs:{...MEAL_RECIPES[id]}}:{})}));
 const phase=waitingMinutes?'growing':cooldownMinutes?'cooldown':record.stage?'active':'ready';
 return {...activity,...(location?{x:location.x,z:location.z,venueId:location.venueId}:{}),stage:record.stage,totalStages:REPEATABLE_STAGES[activityId].length,stageLabel:stage.label,description:stage.description,options,steps:options,cycle:Math.min(MAX_ACTIVITY_CYCLES,record.completedCount+1),completedCount:record.completedCount,recipe:record.recipe||null,costs,stepCosts:{...transaction.costs},reward:{credits:planned.credits,items:{...planned.gains}},minutes:stage.minutes,totalMinutes:REPEATABLE_STAGES[activityId].reduce((sum,s)=>sum+s.minutes,0),repeatAfterMinutes:activity.cooldownMinutes,phase,available:!issue,issue,full:transaction.full,completed,waitingMinutes,cooldownMinutes,status:phase};
}
// Only five residents give anything. Profiles in characters.mjs motivate the
// selection; generated dialogue cannot add donors, change thresholds or mint loot.
const GIFT_OFFERS=Object.freeze([
 {npcId:'elio',itemId:'eau',trust:44,exchanges:2,offered:'Élio partage une portion d’eau pour votre promenade.',waiting:'Élio garde son eau pour le moment, mais reste volontiers pour discuter.'},
 {npcId:'tao',itemId:'pain',trust:46,exchanges:2,offered:'Tao vous propose un pain de sa cuisine.',waiting:'Tao préfère faire un peu connaissance avant de partager ses provisions.'},
 {npcId:'finn',itemId:'fruits',trust:44,exchanges:2,offered:'Finn vous propose une portion de fruits de ses cultures.',waiting:'Finn garde sa récolte pour le moment. Vous pouvez parler de ses graines sans rien échanger.'},
 {npcId:'iris',itemId:'fruits',trust:52,exchanges:3,offered:'Iris a mis de côté une portion de fruits de ses serres pour vous.',waiting:'Iris préfère prendre le temps de vous connaître avant de partager sa récolte.'},
 {npcId:'kael',itemId:'composant',trust:60,exchanges:4,offered:'Kaël vous confie un composant de réemploi en bon état.',waiting:'Kaël garde ses pièces pour le moment. Vous pouvez continuer à discuter, sans contrepartie.'}
].map(Object.freeze));
const SHOPS=Object.freeze({epicerie:['eau','pain','fruits','soupe'],marche:['eau','pain','fruits','repas'],boulangerie:['eau','pain','soupe'],cantine:['eau','soupe','repas'],bar:['eau','fruits'],cafe:['eau','pain','repas','croissant_aurores','beigne_orbite','muffin_lueur','scone_aurores']});
const DEPOSIT_VENUES=new Set(['consigne','epicerie','gare','marche']);
const FREE_REFUGE_ACTIONS=new Set(['refuge-meal','aid','refill','toilet','wash','rest','sleep']);
const PUBLIC_TOILETS=new Set(['place','cafe','cantine','bar','bibliotheque','gare','sport','laverie','hopital','boulangerie','epicerie','ecole','cinema','marche','musique','jeux','electronique','consigne','fabrique','observatoire','police','jardin','belvedere','vetements','pawnshop']);
const WATER_POINTS=new Set(['place','cafe','cantine','bar','bibliotheque','gare','sport','laverie']);
const clamp=(n,low,high)=>Math.max(low,Math.min(high,n));
const finite=(n,fallback,low,high)=>Number.isFinite(n)?clamp(n,low,high):fallback;
const defaults={food:82,water:86,energy:84,toilet:88,hygiene:90};
const MAX_CREDITS=SURVIVAL_LIMITS.credits,MAX_STACK=SURVIVAL_LIMITS.stack;
const portableGifts=[
 ...Object.values(HOUSING_OBJECTS).map(({id,name,type})=>({id,name,category:type==='apparel'?'vêtements':'objets offerts',
  description:'Objet déjà possédé par un habitant puis transféré dans votre sac sans paiement.'})),
 {id:'veste_irisee',name:'Veste irisée',category:'vêtements',description:'Veste de scène aux coutures réfléchissantes, vendue au Vestiaire.'},
 {id:'pantalon_cendre',name:'Pantalon cendré',category:'vêtements',description:'Tissu mat et renforcé pour les passerelles nocturnes.'},
 {id:'gants_aurore',name:'Gants d’aurore',category:'vêtements',description:'Gants courts pour régler un appareil sans les retirer.'},
 {id:'ordi_aurora',name:'Ordinateur Aurora',category:'objets fabriqués',usable:true,description:'Ordinateur assemblé dans la ville. Ouvrez son terminal depuis votre sac.'},
 {id:'lampe_assemblee',name:'Lampe assemblée',category:'objets fabriqués',usable:true,description:'Petite lampe montée par un habitant à partir de pièces de réemploi.'}
];
export const OWNED_GIFT_ITEMS=Object.freeze(portableGifts.map(item=>Object.freeze({...item,maxStack:1,depositValue:0,sellValue:0})));
const ownedById=new Map(OWNED_GIFT_ITEMS.map(item=>[item.id,item]));
export const OWNED_GIFT_TRUST=60;
function canTrustOwnedDonor(id,r){
 return typeof id==='string'&&/^[a-z][a-z0-9_-]{0,31}$/.test(id)&&r?.npcId===id&&
  Number.isInteger(r.trust)&&r.trust>=OWNED_GIFT_TRUST&&r.trust<=100&&
  Number.isInteger(r.interactionCount)&&r.interactionCount>=4&&r.interactionCount<=999&&
  Number.isInteger(r.respectfulCount)&&r.respectfulCount>=4&&r.respectfulCount<=r.interactionCount&&r.repairNeeded===0;
}
function ownedGiftStatus(inventory,itemId,{donorId,relationship,authorized}={}){
 const item=ownedById.get(itemId);
 const status=!item?'unknown':authorized!==true?'away':!canTrustOwnedDonor(donorId,relationship)?'unfamiliar':
  inventory[itemId]>=item.maxStack?'full':'available';
 const messages={unknown:'Cet objet n’est pas reconnu.',away:'Approchez de la personne et parlez-lui pour accepter son cadeau.',
  unfamiliar:'Cette personne préfère garder cet objet jusqu’à ce que vous vous connaissiez mieux.',
  full:'Vous avez déjà cet objet dans votre sac.',available:item?item.name+' peut être accepté si la personne le possède toujours.':''};
 return {ok:status==='available',available:status==='available',status,itemId,itemName:item?.name||null,message:messages[status]};
}
export function getOwnedGiftStatus(input,itemId,context){
 return ownedGiftStatus(createSurvivalState(input).inventory,itemId,context);
}
function ownedPurchaseStatus(state,itemId,price,{sellerId,authorized}={}){
 const item=ownedById.get(itemId);
 const status=!item?'unknown':authorized!==true||typeof sellerId!=='string'||!/^[a-z][a-z0-9_-]{0,31}$/.test(sellerId)?'away':
  !Number.isInteger(price)||price<1||price>MAX_CREDITS?'invalid_price':state.inventory[itemId]>=item.maxStack?'full':
  state.credits<price?'insufficient_credits':'available';
 const messages={unknown:'Cet objet n’est pas reconnu.',away:'Parlez à la personne qui vend cet objet pour l’acheter.',
  invalid_price:'Le prix annoncé n’est pas valide.',full:'Vous avez déjà cet objet dans votre sac.',
  insufficient_credits:'Vous n’avez pas assez de crédits fictifs.',available:'Vous pouvez acheter cet objet si la personne le propose encore.'};
 return {ok:status==='available',available:status==='available',status,itemId,itemName:item?.name||null,price,message:messages[status]};
}
const ALL_ITEMS=[...SURVIVAL_PRODUCTS,...RECOVERY_ITEMS,...OWNED_GIFT_ITEMS];
const validSave=saved=>saved&&typeof saved==='object'&&[1,SURVIVAL_VERSION].includes(saved.version);
/** Preserve v1 earnings and provisions. A fresh fictional journey starts with no money. */
export function createSurvivalState(saved){
 const valid=validSave(saved),source=valid?saved:{};
 const elapsedMinutes=finite(source.elapsedMinutes,0,0,1e8);
 const day=Math.floor(elapsedMinutes/1440),collectedRecovery={},claimedGifts={},objectProgress={};
 for(const point of [STARTER_POINT,...RECOVERY_POINTS]){const value=source.collectedRecovery?.[point.id];if(Number.isInteger(value)&&value>=0)collectedRecovery[point.id]=Math.min(value,day);}
 for(const gift of GIFT_OFFERS)if(source.claimedGifts&&Object.hasOwn(source.claimedGifts,gift.npcId)&&source.claimedGifts[gift.npcId]===true)claimedGifts[gift.npcId]=true;
 for(const object of INTERACTIVE_OBJECTS){const progress=source.objectProgress&&Object.hasOwn(source.objectProgress,object.id)?source.objectProgress[object.id]:0;if(Number.isInteger(progress)&&progress>0&&progress<=OBJECT_STAGES[object.id].length)objectProgress[object.id]=progress;}
 const inventory=Object.fromEntries(ALL_ITEMS.map(p=>[p.id,Math.floor(finite(source.inventory?.[p.id],valid?0:({eau:2,pain:2,fruits:1}[p.id]||0),0,p.maxStack||MAX_STACK))]));
 // Old saves need no marker. Retain a lone existing souvenir, but never invent
 // an item from a saved marker or retain several mutually exclusive souvenirs.
 const carried=KEEPSAKE_ITEMS.filter(item=>inventory[item.id]>0);
 const keepsake=KEEPSAKE_ITEMS.find(item=>item.choiceId===source.keepsakeChoice)||(carried.length===1?carried[0]:null);
 for(const item of KEEPSAKE_ITEMS)if(item!==keepsake)inventory[item.id]=0;
 return {version:SURVIVAL_VERSION,needs:Object.fromEntries(Object.keys(defaults).map(k=>[k,finite(source.needs?.[k],defaults[k],0,100)])),credits:Math.floor(finite(source.credits,0,0,MAX_CREDITS)),inventory,keepsakeChoice:keepsake?.choiceId||null,elapsedMinutes,allowanceDay:day,helpCount:Math.floor(finite(source.helpCount,0,0,9999)),nextWorkAt:finite(source.nextWorkAt,0,0,Math.min(1e8,elapsedMinutes+120)),collectedRecovery,...(source.starterOpeningPaid===true?{starterOpeningPaid:true}:{}),...(source.starterCredit40===true&&Object.hasOwn(collectedRecovery,STARTER_POINT.id)?{starterCredit40:true}:{}),claimedGifts,objectProgress,repeatableProgress:normalizeRepeatables(source.repeatableProgress,elapsedMinutes)};
}
export function getShopProducts(venueId){return (Object.hasOwn(SHOPS,venueId)?SHOPS[venueId]:[]).map(id=>SURVIVAL_PRODUCTS.find(p=>p.id===id));}
export function isTransferableInventoryItem(id){return ALL_ITEMS.some(i=>i.id===id&&!KEEPSAKE_ITEMS.includes(i));}
export function getInventoryItems(input){const state=createSurvivalState(input);return ALL_ITEMS.filter(item=>state.inventory[item.id]>0).map(item=>({...item,category:item.category||'provisions',count:state.inventory[item.id]}));}
export function getRecoveryPoints(input){
 const state=createSurvivalState(input),day=Math.floor(state.elapsedMinutes/1440);
 return RECOVERY_POINTS.map(point=>{const item=RECOVERY_ITEMS.find(item=>item.id===point.itemId),last=state.collectedRecovery[point.id],collected=last!==undefined&&(point.repeat==='once'||last===day),full=state.inventory[item.id]+point.quantity>item.maxStack;return {...point,collected,full,available:!collected&&!full};});
}
export function getArrivalCase(input){
 const collected=Object.hasOwn(input?.collectedRecovery||{},STARTER_POINT.id);
 return {...STARTER_POINT,collected,full:false,available:!collected};
}
/** The host must use the current getRelationship() result, not model-written text. */
export function getGiftOffer(input,npcId,relationship){
 const gift=GIFT_OFFERS.find(g=>g.npcId===npcId);if(!gift)return null;
 const state=createSurvivalState(input),item=ALL_ITEMS.find(i=>i.id===gift.itemId),claimed=state.claimedGifts[npcId]===true;
 const r=relationship,valid=r&&typeof r==='object'&&!Array.isArray(r)&&r.npcId===npcId&&Number.isInteger(r.trust)&&r.trust>=0&&r.trust<=100&&Number.isInteger(r.interactionCount)&&r.interactionCount>=0&&r.interactionCount<=999&&Number.isInteger(r.respectfulCount)&&r.respectfulCount>=0&&r.respectfulCount<=r.interactionCount&&Number.isInteger(r.repairNeeded)&&r.repairNeeded>=0&&r.repairNeeded<=2;
 const familiar=!!valid&&r.trust>=gift.trust&&r.interactionCount>=gift.exchanges&&r.respectfulCount>=gift.exchanges,peaceful=!!valid&&r.repairNeeded===0;
 const eligible=!claimed&&familiar&&peaceful,full=state.inventory[item.id]>=(item.maxStack||MAX_STACK);
 const status=claimed?'claimed':valid&&!peaceful?'strained':!eligible?'unfamiliar':full?'full':'available';
 const message=status==='claimed'?'Ce petit cadeau a déjà été reçu. Vous pouvez continuer à parler sans nouvel échange.':status==='strained'?'Cette personne préfère garder ses affaires pour le moment. Vous pouvez reprendre une conversation respectueuse, sans obligation de cadeau.':status==='unfamiliar'?gift.waiting:status==='full'?'Votre sac est plein pour cet objet. Le cadeau reste disponible pour plus tard.':gift.offered;
 return {npcId,visible:true,eligible,available:status==='available',status,reason:message,message,label:'Accepter · '+item.name,item:{...item},itemId:item.id,itemName:item.name,quantity:1,claimed};
}
/** Read-only view. Context is checked again on every action, including resumed attempts. */
export function getObjectStatus(input,objectId,context={}){
 const object=INTERACTIVE_OBJECTS.find(o=>o.id===objectId);if(!object)return null;
 context=context&&typeof context==='object'?context:{};
 const state=createSurvivalState(input),stage=state.objectProgress[objectId]||0,stages=OBJECT_STAGES[objectId],completed=stage===stages.length,current=stages[stage];
 const options=(current?.options||[]).map(({id,label,description})=>({id,label,description,minutes:current.minutes}));
 const reward=object.itemId?ALL_ITEMS.find(item=>item.id===object.itemId):null,full=!!reward&&stage===stages.length-1&&state.inventory[reward.id]+object.quantity>(reward.maxStack||MAX_STACK);
 const nearby=context.authorized===true&&context.type==='venue'&&context.venueId===object.venueId&&Number.isFinite(context.x)&&Number.isFinite(context.z)&&Math.hypot(context.x-object.x,context.z-object.z)<=SURVIVAL_LIMITS.objectRadius;
 const issue=!nearby?'Approchez de cet objet dans la bonne pièce pour interagir.':completed?'Cette activité est déjà terminée. Le résultat est conservé.':full?'Votre sac est plein pour cette récompense. Votre progression est conservée : libérez une place puis revenez.':state.elapsedMinutes>1e8-current.minutes?'Cette partie a atteint la limite de son horloge. Votre progression reste conservée.':null;
 const next=current?.options.find(option=>option.success),nextStep=next?options.find(option=>option.id===next.id):null;
 const reading=objectId==='read_archive'?{pages:stage>=1?stages[1].options.map(({id,label,text})=>({id,label,text})):[]}:{};
 return {...object,stage,totalStages:stages.length,stageLabel:current?.label||'Terminé',description:completed?object.finished:current.description,options,steps:options,nextStep,completed,available:!issue,issue,full,...reading};
}
/** All five meters measure comfort/reserves: high is good, including the toilet meter. */
export function advanceSurvival(input,minutes,{active=true,paused=false,hidden=false}={}){
 const state=createSurvivalState(input);
 if(!active||paused||hidden||!Number.isFinite(minutes)||minutes<=0)return state;
 // Callers feed small live deltas. Long explicit rests use this same bounded path.
 const dm=Math.min(minutes,1440),rates={food:.065,water:.085,energy:.055,toilet:.07,hygiene:.025};
 for(const [key,rate]of Object.entries(rates))state.needs[key]=clamp(state.needs[key]-rate*dm,0,100);
 state.elapsedMinutes=Math.min(1e8,state.elapsedMinutes+dm);
 // Keep the old marker for save compatibility, but passing time never creates money.
 state.allowanceDay=Math.floor(state.elapsedMinutes/1440);
 return state;
}
export function getSurvivalView(input){
 const state=createSurvivalState(input),low=Object.keys(defaults).filter(k=>state.needs[k]<25),urgent=low.some(k=>state.needs[k]<10);
 // Multiple unmet needs never multiply into an immobilizing penalty. No death or mission locks.
 const moveMultiplier=low.length?(urgent?.7:.85):1;
 return {needs:state.needs,credits:state.credits,inventory:state.inventory,low,urgent,moveMultiplier,
  condition:low.length?(urgent?'Une pause devient urgente.':'Pensez à vos besoins.'):'Vous pouvez poursuivre l’enquête.',
  consequence:low.length?`Marche à ${Math.round(moveMultiplier*100)} %. Le sac et les services gratuits vous aident à récupérer.`:'Aucune gêne de déplacement.',
  nextRecoveryIn:Math.ceil(1440-state.elapsedMinutes%1440),workAvailableIn:Math.ceil(Math.max(0,state.nextWorkAt-state.elapsedMinutes))};
}
/** Context is created from the actual entered room, never from a menu's requested destination. */
export function getSurvivalServiceIssue(context={},action){
 if(action==='consume')return null;
 if(context.type==='venue'&&context.serviceState?.venueOpen===false)return (context.serviceState.label||'Ce lieu est fermé.')+' La sortie reste libre.';
 if(context?.authorized!==true)return 'Ce service demande un lieu accessible et adapté.';
 if(context.type==='venue'&&((action==='deposit'&&DEPOSIT_VENUES.has(context.venueId))||(context.venueId==='place'&&FREE_REFUGE_ACTIONS.has(action))))return null;
 if(context.type==='venue'&&['sell','work'].includes(action)&&context.serviceState?.deskOpen!==true)return (context.serviceState?.label||'Accueil indisponible pour le moment.')+' Revenez quand une personne est disponible au comptoir.';
 if(context.connectedTap===true&&['refill','wash'].includes(action))return null;
 if(context.type!=='venue'||context.serviceState===undefined)return null;
 const service=context.serviceState;
 if(service?.deskOpen===true||(Array.isArray(service?.alwaysAvailable)&&service.alwaysAvailable.includes(action)))return null;
 return (service?.label||'Accueil indisponible pour le moment.')+' Les services autonomes et la sortie restent accessibles.';
}
export function getSurvivalServices(context={}){
 context=context&&typeof context==='object'?context:{};
 const allowed=context.authorized===true,venue=allowed&&context.type==='venue'?context.venueId:null,home=allowed&&context.type==='apartment',parkWC=allowed&&context.type==='park-wc';
 const services={shop:!!venue&&getShopProducts(venue).length>0,toilet:!!(parkWC||home||PUBLIC_TOILETS.has(venue))&&context.privateWc!==false,refill:!!(home||WATER_POINTS.has(venue)||allowed&&context.connectedTap===true)&&context.connectedTap!==false,wash:!!(parkWC||home||['place','sport','laverie'].includes(venue)||allowed&&context.connectedTap===true),rest:!!(allowed&&(context.hasRest||home||venue==='place')),sleep:!!(home||venue==='place'),aid:venue==='place',work:['atelier','fabrique'].includes(venue),deposit:DEPOSIT_VENUES.has(venue),sell:venue==='pawnshop'};
 for(const key of Object.keys(services))services[key]=services[key]&&!getSurvivalServiceIssue(context,key==='shop'?'buy':key);
 return services;
}
export function applySurvivalAction(input,action={},context={}){
 context=context&&typeof context==='object'?context:{};
 let state=createSurvivalState(input);const services=getSurvivalServices(context),fail=message=>({state,ok:false,message,minutesSpent:0});
 if(!action||typeof action!=='object')return fail('Action inconnue.');
 if(action.type==='repeatable_step'){
  const allowedKeys=['type','activityId','stepId','cycle','stage'];
  if(Array.isArray(action)||Object.keys(action).some(key=>!allowedKeys.includes(key))||!allowedKeys.every(key=>Object.hasOwn(action,key)))return fail('Le lieu fixe les ressources et les résultats. Choisissez une étape proposée.');
  const status=getRepeatableStatus(state,action.activityId,context);
  if(!status)return fail('Cette activité n’existe pas dans ce lieu.');
  if(action.cycle!==status.cycle||action.stage!==status.stage)return fail('Cette étape a déjà changé. Votre progression est conservée ; choisissez l’étape actuelle.');
  if(!status.available)return fail(status.issue);
  const activity=REPEATABLE_ACTIVITIES.find(a=>a.id===status.id),record=repeatableRecord(state,status.id),stage=REPEATABLE_STAGES[status.id][status.stage],choice=stage.options.find(o=>o.id===action.stepId);
  if(!choice)return fail('Ce choix ne correspond pas à l’étape actuelle. Votre progression est conservée.');
  if(!choice.success)return fail(choice.message);
  const recipe=status.id==='cook_meal'&&status.stage===0?choice.id:record.recipe;
  if(status.id==='cook_meal'&&status.stage===0&&Object.entries(MEAL_RECIPES[recipe]).some(([itemId,quantity])=>state.inventory[itemId]<quantity))return fail('Il manque les provisions de cette recette. Choisissez l’autre recette ou revenez avec les ingrédients.');
  const transaction=activityTransaction(state,status.id,status.stage,recipe);
  if(transaction.issue)return fail(transaction.issue);
  // Validate the entire transaction before consuming anything or advancing the clock.
  state=advanceSurvival(state,stage.minutes);
  for(const [itemId,quantity]of Object.entries(transaction.costs))state.inventory[itemId]-=quantity;
  for(const [itemId,quantity]of Object.entries(transaction.gains))state.inventory[itemId]+=quantity;
  state.credits+=transaction.credits;
  const finished=status.stage===status.totalStages-1;
  if(!finished){
   const next={...record,stage:status.stage+1,locationId:activityLocation(activity,context).locationId};
   if(recipe)next.recipe=recipe;
   if(status.id==='grow_planter'&&status.stage===1)next.readyAt=state.elapsedMinutes+GROWTH_MINUTES;
   state.repeatableProgress[status.id]=next;
   return {state,ok:true,message:choice.message,minutesSpent:stage.minutes};
  }
  const nextAt=Math.min(1e8,state.elapsedMinutes+activity.cooldownMinutes);
  state.repeatableProgress[status.id]={stage:0,completedCount:record.completedCount+1,nextAt};
  if(status.id==='sort_parts'){state.nextWorkAt=nextAt;state.needs.energy=Math.max(0,state.needs.energy-12);}
  const gainedItem=Object.entries(transaction.gains)[0];
  const activityEvent=Object.freeze({type:'repeatable_activity',id:status.id,venueId:status.venueId,cycle:status.cycle,minute:state.elapsedMinutes,credits:transaction.credits,...(gainedItem?{itemId:gainedItem[0],quantity:gainedItem[1]}:{})});
  committedActivities.add(activityEvent);
  return {state,ok:true,message:choice.message,minutesSpent:stage.minutes,activityEvent};
 }
 if(action.type==='claim_gift'){
  if(context.authorized!==true||context.type!=='conversation'||context.npcId!==action.npcId)return fail('Ce cadeau se reçoit seulement pendant une conversation avec la personne qui le propose.');
  if(action.quantity!==undefined||action.itemId!==undefined)return fail('La personne choisit elle-même le contenu de son cadeau.');
  const offer=getGiftOffer(state,action.npcId,context.relationship);
  if(!offer)return fail('Cette personne ne propose pas de cadeau. Une conversation peut rester un simple échange.');
  if(!offer.available)return fail(offer.reason);
  state.inventory[offer.itemId]+=offer.quantity;state.claimedGifts[offer.npcId]=true;
  return {state,ok:true,message:offer.message+' '+offer.itemName+' ×1 ajouté au sac. Cadeau fictif reçu une seule fois.',minutesSpent:0};
 }
 if(action.type==='object_step'){
  const status=getObjectStatus(state,action.objectId,context);
  if(!status)return fail('Cet objet ne propose pas cette activité.');
  if(!status.available)return fail(status.issue);
  if(action.quantity!==undefined||action.itemId!==undefined||action.reward!==undefined)return fail('Le résultat de cette activité est fixé par le lieu.');
  const stage=OBJECT_STAGES[status.id][status.stage],choice=stage.options.find(option=>option.id===action.stepId);
  if(!choice)return fail('Ce choix ne correspond pas à l’étape actuelle. Votre progression est conservée.');
  if(!choice.success)return fail(choice.message);
  state=advanceSurvival(state,stage.minutes);state.objectProgress[status.id]=status.stage+1;
  if(state.objectProgress[status.id]===status.totalStages&&status.itemId)state.inventory[status.itemId]+=status.quantity;
  return {state,ok:true,message:choice.message,minutesSpent:stage.minutes};
 }
 if(['buy','refill','toilet','wash','rest','sleep','aid','work','deposit','sell'].includes(action.type)){const issue=getSurvivalServiceIssue(context,action.type);if(issue)return fail(issue);}
 if(action.type==='discard-can'){
  const bin=binsById.get(action.binId);
  if(!bin||context.authorized!==true||context.type!=='street'||!Number.isFinite(context.x)||!Number.isFinite(context.z)||Math.hypot(context.x-bin.approach.x,context.z-bin.approach.z)>2.05)return fail('Approchez de la poubelle pour jeter une canette.');
  if(state.inventory.canette<1)return fail('Tu n’as pas de canette dans tes poches.');
  state.inventory.canette--;
  return {state,ok:true,message:'Canette jetée. Aucun crédit gagné.',minutesSpent:0};
 }
 if(action.type==='collect'){
  const point=action.pointId===STARTER_POINT.id?getArrivalCase(state):getRecoveryPoints(state).find(point=>point.id===action.pointId);
  if(!point||context.authorized!==true||context.type!=='street'||!Number.isFinite(context.x)||!Number.isFinite(context.z)||Math.hypot(context.x-point.x,context.z-point.z)>SURVIVAL_LIMITS.collectionRadius)return fail('Approchez-vous de cet objet dans la rue pour le ramasser.');
  if(point.containerId&&(context.binId!==point.containerId||Math.hypot(context.x-point.x,context.z-point.z)>2.05))return fail('Ouvre cette poubelle pour récupérer ses canettes.');
  if(action.quantity!==undefined)return fail('La quantité trouvée dépend de cet emplacement.');
  if(point.collected)return fail(point.repeat==='once'?'Vous avez déjà récupéré cet objet unique.':'Cet emplacement a déjà été ramassé aujourd’hui. Revenez une prochaine journée vécue.');
  if(point.starter){
   const next=advanceSurvival(state,0),gotFunds=!next.starterOpeningPaid;
   if(gotFunds)grantOpeningFunds(next);
   next.starterCredit40=true;
   for(const key of ['pain','fruits','eau'])next.inventory[key]=Math.min(MAX_STACK,next.inventory[key]+1);
   next.collectedRecovery[point.id]=Math.floor(next.elapsedMinutes/1440);
   return {state:next,ok:true,message:`Valise ouverte : ${gotFunds?STARTER_CREDITS+' crédits, ':''}du pain, un fruit, de l’eau et une lettre.`,minutesSpent:0};
  }
  if(point.full)return fail('Votre sac ne peut pas contenir toute cette trouvaille. Rapportez ou vendez quelques objets.');
  const item=RECOVERY_ITEMS.find(item=>item.id===point.itemId);
  state=advanceSurvival(state,SURVIVAL_LIMITS.collectionMinutes);state.inventory[item.id]+=point.quantity;state.collectedRecovery[point.id]=Math.floor(state.elapsedMinutes/1440);
  return {state,ok:true,message:`${item.name} ×${point.quantity} ajouté au sac. ${item.depositValue?'À rapporter à une borne de consigne.':'À revendre au pawn shop.'} Objet fictif du jeu.`,minutesSpent:SURVIVAL_LIMITS.collectionMinutes};
 }
 if(action.type==='deposit'||action.type==='sell'){
  const deposit=action.type==='deposit',item=RECOVERY_ITEMS.find(item=>item.id===action.itemId),quantity=action.quantity===undefined?1:action.quantity;
  if(!services[action.type])return fail(deposit?'Entrez dans un lieu équipé d’une borne de consigne.':'Entrez dans le pawn shop pendant une permanence.');
  if(!deposit&&KEEPSAKE_ITEMS.some(x=>x.id===action.itemId)&&state.inventory[action.itemId]>0)return fail('Ce souvenir de ton parcours n’est pas à vendre. Il reste dans ton sac.');
  if(!item||!(deposit?item.depositValue:item.sellValue))return fail(deposit?'La borne accepte seulement les contenants consignés.':'Le pawn shop reprend les matériaux et les bijoux fictifs trouvés.');
  if(!Number.isInteger(quantity)||quantity<1||quantity>item.maxStack)return fail('Choisissez une quantité entière disponible dans le sac.');
  if(state.inventory[item.id]<quantity)return fail('Vous ne possédez pas cette quantité dans votre sac.');
  const gain=(deposit?item.depositValue:item.sellValue)*quantity;
  if(state.credits>MAX_CREDITS-gain)return fail('Votre porte-monnaie ne peut pas recevoir tout ce montant. Gardez vos objets pour plus tard.');
  state.inventory[item.id]-=quantity;state.credits+=gain;
  return {state,ok:true,message:`${item.name} ×${quantity} ${deposit?'rapporté à la borne autonome':'vendu au pawn shop'} · +${gain} crédit${gain>1?'s':''} fictif${gain>1?'s':''}.`,minutesSpent:0};
 }
 if(action.type==='buy'){
  if(!services.shop)return fail('Entrez dans le commerce pour acheter des provisions.');
  const product=getShopProducts(context.venueId).find(p=>p.id===action.itemId);
  if(!product)return fail('Ce produit n’est pas vendu ici.');
  if(action.quantity!==undefined&&action.quantity!==1)return fail('Choisissez un seul produit à la fois.');
  if(state.credits<product.price)return fail('Crédits fictifs insuffisants. L’accueil solidaire reste gratuit.');
  if(state.inventory[product.id]>=MAX_STACK)return fail('Votre sac contient déjà assez de ce produit.');
  state.credits-=product.price;state.inventory[product.id]++;
  return {state,ok:true,message:`${product.name} ajouté à ton inventaire · −${product.price} crédit${product.price>1?'s':''} fictif${product.price>1?'s':''}.`,minutesSpent:0};
 }
 if(action.type==='refuge-meal'){
  if(context.type!=='venue'||context.venueId!=='place'||context.authorized!==true||context.refugeDispenser!==true||
   getSurvivalServiceIssue(context,'refuge-meal'))return fail('Approche du distributeur au Refuge.');
  if(state.needs.food>=55)return fail('Tu n’as pas besoin de cette portion pour le moment. Le distributeur reste disponible.');
  state.needs.food=55;state.helpCount=Math.min(9999,state.helpCount+1);
  return {state,ok:true,message:'Écho : « Je te sers un repas de secours. C’est gratuit. »',minutesSpent:0};
 }
 if(action.type==='consume'){
  const product=SURVIVAL_PRODUCTS.find(p=>p.id===action.itemId);if(!product||state.inventory[product.id]<1)return fail('Ce produit n’est plus dans votre sac.');
  const surplus=product.effects.food>0&&state.needs.food>=100&&action.allowSurplus===true;
  if(!surplus&&!Object.entries(product.effects).some(([key,amount])=>amount>0&&state.needs[key]<100))return fail('Vos réserves sont pleines. Gardez ce produit pour plus tard.');
  state.inventory[product.id]--;for(const [key,amount]of Object.entries(product.effects))state.needs[key]=clamp(state.needs[key]+amount,0,100);
  return {state,ok:true,message:surplus?'Portion mangée après satiété. La jauge ne peut pas dépasser 100 %.':`${product.name} consommé. Vos réserves se rétablissent.`,minutesSpent:0};
 }
 if(!['refill','toilet','wash','rest','sleep','aid','work'].includes(action.type))return fail('Action inconnue.');
 if(!services[action.type])return fail('Ce service demande un lieu accessible et adapté.');
 if(action.type==='work'){
  if(state.repeatableProgress.sort_parts?.stage>0)return fail('Terminez le lot déjà commencé à l’atelier avant de prendre un autre petit service.');
  if(state.elapsedMinutes<state.nextWorkAt)return fail('Le prochain petit service sera disponible dans '+Math.ceil(state.nextWorkAt-state.elapsedMinutes)+' minutes vécues.');
  if(state.elapsedMinutes>=1e8-45)return fail('Cette partie a atteint la limite de son horloge. Aucun nouveau travail ne peut être commencé.');
  if(state.needs.energy<30||state.needs.food<20||state.needs.water<20)return fail('Récupérez un peu avant de donner un coup de main.');
  if(state.credits>MAX_CREDITS-6)return fail('Vous avez déjà assez de crédits fictifs.');
  state=advanceSurvival(state,45);state.needs.energy=Math.max(0,state.needs.energy-12);state.credits=Math.min(MAX_CREDITS,state.credits+6);state.nextWorkAt=state.elapsedMinutes+120;
  return {state,ok:true,message:'Vous triez des pièces pendant 45 minutes. L’atelier vous donne 6 crédits fictifs.',minutesSpent:45};
 }
 if(action.type==='refill'){
  if(context.connectedTap===true){
   if(state.needs.water===100)return fail('Vous n’avez pas soif pour le moment.');
   state.needs.water=Math.min(100,state.needs.water+38);
   return {state,ok:true,message:context.publicFountain?'Vous buvez une portion à la fontaine. Rien n’a été ajouté au sac.':'Vous buvez une portion au lavabo. Rien n’a été ajouté au sac.',minutesSpent:0};
  }
  if(state.inventory.eau>=2&&state.needs.water===100)return fail('Votre gourde est déjà pleine.');
  state.needs.water=100;state.inventory.eau=Math.max(state.inventory.eau,2);
  return {state,ok:true,message:'Vous buvez à la fontaine et remplissez deux portions d’eau. C’est gratuit.',minutesSpent:0};
 }
 if(action.type==='toilet'){
  if(state.needs.toilet===100)return fail('Vous n’en avez pas besoin pour le moment.');
  state.needs.toilet=100;if(!Object.hasOwn(context,'connectedTap'))state.needs.hygiene=Math.min(100,state.needs.hygiene+8);
  return {state,ok:true,message:Object.hasOwn(context,'connectedTap')?'Confort rétabli. Le lavage se fait au lavabo.':'Vous utilisez les sanitaires en privé puis vous lavez les mains. Votre confort est rétabli.',minutesSpent:0};
 }
 if(action.type==='wash'){
  if(state.needs.hygiene===100)return fail('Votre hygiène est déjà au maximum.');
  state.needs.hygiene=100;
  return {state,ok:true,message:'Vous prenez le temps de vous rafraîchir. Hygiène rétablie, sans frais.',minutesSpent:0};
 }
 if(action.type==='aid'){
  const floors={food:55,...(context.refugeSharedWater?{}:{water:75}),energy:40,toilet:70,hygiene:65};
  const needed=Object.entries(floors).some(([k,v])=>state.needs[k]<v)||!context.refugeSharedWater&&(state.inventory.pain<1||state.inventory.eau<1);
  if(!needed)return fail('Vous avez déjà le nécessaire. L’accueil reste disponible si vos besoins baissent.');
  const meal=state.needs.food<floors.food;
  const bagSupplies=!context.refugeSharedWater&&(state.inventory.pain<1||state.inventory.eau<1);
  for(const [key,floor]of Object.entries(floors))state.needs[key]=Math.max(state.needs[key],floor);
  if(!context.refugeSharedWater){state.inventory.pain=Math.max(1,state.inventory.pain);state.inventory.eau=Math.max(1,state.inventory.eau);}state.helpCount=Math.min(9999,state.helpCount+1);
  const message=meal?'Le Refuge vous sert un repas de secours déjà prêt, sans frais. Il coupe le pire de la faim sans rassasier.'+
   (context.refugeSharedWater?' La fontaine est un service séparé.':' De l’eau est aussi disponible.'):
   bagSupplies?'L’accueil a mis les provisions de secours manquantes dans votre sac. Aucun repas n’a été servi.':
   'L’accueil vous aide à récupérer. Aucun repas n’a été servi.';
  return {state,ok:true,message,minutesSpent:0};
 }
 const sleeping=action.type==='sleep',target=sleeping?100:65;
 if(state.needs.energy>=target)return fail(sleeping?'Vous êtes déjà reposé.':'Une courte pause ne vous reposera pas davantage.');
 const minutesSpent=sleeping?360:30;
 state=advanceSurvival(state,minutesSpent);state.needs.energy=sleeping?100:Math.min(target,state.needs.energy+24);
 // The free refuge includes a simple breakfast and sanitation; recovery can never strand the player.
 if(sleeping&&context.venueId==='place'){state.needs.food=Math.max(55,state.needs.food);if(!context.refugeSharedWater)state.needs.water=Math.max(65,state.needs.water);state.needs.toilet=Math.max(70,state.needs.toilet);state.needs.hygiene=Math.max(60,state.needs.hygiene);}
 return {state,ok:true,message:sleeping?'Vous dormez six heures. Votre énergie est rétablie.':'Vous vous reposez trente minutes. Un peu d’énergie revient.',minutesSpent};
}
/** One session clock, deliberately not restored: no elapsed-time catch-up after closing the game. */
function grantOpeningFunds(state){
 if(state.starterOpeningPaid)return false;
 state.credits=Math.min(MAX_CREDITS,state.credits+STARTER_CREDITS);
 state.starterOpeningPaid=true;
 return true;
}
export function createSurvival(saved,{legacyRestartCase=false}={}){
 let state=createSurvivalState(saved),lastTime=null,lastMinute=null,wasActive=false,ownedTransferBusy=false;
 // Upgrade a previously claimed starter allowance, not the current balance.
 // Persist the receipt with the balance so reloads never repeat the difference.
 if(legacyRestartCase&&getArrivalCase(state).collected){
  grantOpeningFunds(state);state.starterCredit40=true;
 }else if(getArrivalCase(state).collected&&!state.starterCredit40){
  state.credits=Math.min(MAX_CREDITS,state.credits+STARTER_CREDITS-LEGACY_STARTER_CREDITS);
  state.starterCredit40=true;
 }
 /** Host passes only the choice derived from createCampaignState(saved).
  * Used after a choice and on load, including old saves. No action, payment,
  * provision, need, time, collection, gift or activity reward is replayed.
  */
 function syncKeepsake(choiceId){
  if(choiceId===null)return {ok:true,changed:false,itemId:null,message:''};
  const item=KEEPSAKE_ITEMS.find(item=>item.choiceId===choiceId);
  if(!item)return {ok:false,changed:false,itemId:null,message:'Ce souvenir n’est pas un choix connu de la campagne.'};
  if(state.keepsakeChoice!==null&&state.keepsakeChoice!==choiceId)return {ok:false,changed:false,itemId:null,message:'Un autre souvenir a déjà été choisi. Le sac est conservé.'};
  const changed=state.keepsakeChoice!==choiceId||state.inventory[item.id]!==1;
  if(changed){state.keepsakeChoice=choiceId;state.inventory[item.id]=1;}
  return {ok:true,changed,itemId:item.id,message:changed?item.name+' ×1 conservé dans le sac. Souvenir fictif, sans usage ni valeur marchande.':''};
 }
 // The trusted game callback must remove exactly one object synchronously
 // before returning true. All bag, consent and locality checks happen first.
 function receiveOwnedGift(itemId,context,take){
  const status=ownedGiftStatus(state.inventory,itemId,context);
  if(!status.ok)return status;
  if(ownedTransferBusy||typeof take!=='function')return {...status,ok:false,available:false,status:'unavailable',message:'Aucun objet disponible à transférer.'};
  ownedTransferBusy=true;
  try{
   if(take(context.donorId,itemId)!==true)return {...status,ok:false,available:false,status:'unavailable',message:'La personne ne peut plus remettre cet objet.'};
   state.inventory[itemId]=1;
   return {...status,ok:true,status:'received',minutesSpent:0,message:status.itemName+' a rejoint votre sac. Aucun crédit n’a été dépensé.'};
  }finally{ownedTransferBusy=false;}
 }
 // Settlement is synchronous and must either commit the seller side entirely
 // or return false without mutation. The shared lock blocks nested transfers.
 function purchaseOwnedItem(itemId,price,context,settle){
  const status=ownedPurchaseStatus(state,itemId,price,context);
  if(!status.ok)return status;
  const unavailable={...status,ok:false,available:false,status:'unavailable',message:'Cet objet n’est plus offert à ce prix.'};
  if(ownedTransferBusy||typeof settle!=='function')return unavailable;
  ownedTransferBusy=true;
  try{
   if(settle(context.sellerId,itemId,price)!==true)return unavailable;
   state.credits-=price;state.inventory[itemId]=1;
   return {...status,ok:true,status:'purchased',minutesSpent:0,message:status.itemName+' a rejoint votre sac pour '+price+' crédits fictifs.'};
  }finally{ownedTransferBusy=false;}
 }
 function barterOwnedItems(quote,context,settle){
  if(ownedTransferBusy||!quote||context?.authorized!==true||context.sellerId!==quote.npcId||typeof settle!=='function'||
    !Array.isArray(quote.items)||quote.items.length!==2||new Set(quote.items).size!==2||
    !quote.items.every(id=>ownedById.has(id)&&state.inventory[id]<ownedById.get(id).maxStack)||
    !Number.isSafeInteger(quote.credits)||quote.credits<1||quote.credits>MAX_CREDITS||state.credits<quote.credits||
    state.inventory.pain<1||state.inventory.composant<1)return false;
  ownedTransferBusy=true;
  try{
   if(settle(quote)!==true)return false;
   state.inventory.pain--;state.inventory.composant--;state.credits-=quote.credits;
   for(const id of quote.items)state.inventory[id]++;
   return true;
  }finally{ownedTransferBusy=false;}
 }
 function buyFerment(context,settle){
  const fail=message=>({ok:false,message,minutesSpent:0});
  if(ownedTransferBusy||context?.type!=='venue'||context.venueId!=='bar'||context.authorized!==true||context.serviceState?.venueOpen!==true||context.serviceState?.deskOpen!==true)
   return fail('Il faut être au comptoir du Virage avec une personne de service.');
  if(state.credits<FERMENT_PRICE)return fail('Pas assez de crédits fictifs.');
  ownedTransferBusy=true;
  try{
   if(typeof settle!=='function'||settle(context.serviceState.staffPresentIds||[])!==true)return fail('Le verre n’a pas été servi. Aucun crédit n’a été retiré.');
   state.credits-=FERMENT_PRICE;
   return {ok:true,message:'Ferment alcoolisé bu au comptoir. L’effet vient progressivement.',minutesSpent:0};
  }finally{ownedTransferBusy=false;}
 }
 function payFictionalOrder(price,settle){
  if(!Number.isSafeInteger(price)||price<1||price>300||state.credits<price||ownedTransferBusy||typeof settle!=='function')return false;
  ownedTransferBusy=true;
  try{if(settle()!==true)return false;state.credits-=price;return true;}finally{ownedTransferBusy=false;}
 }
 function consumeRoofKit(){
  if(ownedTransferBusy||state.inventory.terre_toit<1||state.inventory.engrais_toit<1)return false;
  state.inventory.terre_toit--;state.inventory.engrais_toit--;return true;
 }
 function buyRetailItem(id,quantity,price,settle){
  const info=ALL_ITEMS.find(x=>x.id===id);
  if(!info||KEEPSAKE_ITEMS.includes(info)||!Number.isInteger(quantity)||quantity<1||quantity>5||state.inventory[id]+quantity>(info.maxStack||MAX_STACK))return false;
  if(!payFictionalOrder(price,settle))return false;
  state.inventory[id]+=quantity;return true;
 }
 // Synchronous settlement: validate the whole player side before the single
 // trusted callback. No save, UI, await, or second payment inside the transfer.
 function settleCreditBalance(before,after,settleResident){
  if(!Number.isInteger(before)||!Number.isInteger(after)||after<0||after>MAX_CREDITS||
     state.credits!==before||before===after||ownedTransferBusy||typeof settleResident!=='function')return false;
  ownedTransferBusy=true;
  try{
   if(settleResident()!==true)return false;
   state.credits=after;
   return true;
  }finally{ownedTransferBusy=false;}
 }
 function giveBagItem(id,accept){
  const item=ALL_ITEMS.find(x=>x.id===id);
  if(!item||KEEPSAKE_ITEMS.includes(item)||!(state.inventory[id]>0)||ownedTransferBusy||typeof accept!=='function')return false;
  ownedTransferBusy=true;
  try{
   if(accept(id)!==true)return false;
   state.inventory[id]--;return true;
  }finally{ownedTransferBusy=false;}
 }
 function moveBagItem(id,delta){
  const item=ALL_ITEMS.find(item=>item.id===id);
  if(!item||KEEPSAKE_ITEMS.includes(item)||ownedTransferBusy||!Number.isInteger(delta)||delta===0||Math.abs(delta)>20)return false;
  const next=state.inventory[id]+delta;if(!Number.isFinite(next)||next<0||next>(item.maxStack||MAX_STACK))return false;
  state.inventory[id]=next;return true;
 }
 function sync(time,clock={}){lastTime=Number.isFinite(time)?time:null;lastMinute=Number.isFinite(clock.minute)?clock.minute:null;wasActive=false;}
 function tick(time,{enabled=true,hidden=false,clock={}}={}){
  const active=enabled&&!hidden&&!clock.paused,realDelta=Number.isFinite(time)&&lastTime!==null?time-lastTime:0;
  const worldDelta=Number.isFinite(clock.minute)&&lastMinute!==null?clock.minute-lastMinute:null;
  const speed=clock.speed===4?4:1;
  // Even if a tab is suspended without a visibility event, never charge the gap on resume.
  const dm=active&&wasActive&&realDelta>0&&realDelta<=1?Math.min(worldDelta===null?realDelta*2*speed:Math.max(0,worldDelta),realDelta*2*speed):0;
  state=advanceSurvival(state,dm,{active});
  lastTime=Number.isFinite(time)?time:null;lastMinute=Number.isFinite(clock.minute)?clock.minute:null;wasActive=active;
  return getSurvivalView(state);
 }
 function receiveCivicWage(amount,settle){
  if(!Number.isInteger(amount)||amount<1||amount>100||state.credits>MAX_CREDITS-amount||ownedTransferBusy||typeof settle!=='function')return false;
  ownedTransferBusy=true;
  try{if(settle()!==true)return false;state.credits+=amount;return true;}finally{ownedTransferBusy=false;}
 }
 return {tick,sync,settleCreditBalance,receiveCivicWage,claimArrivalCredits:()=>grantOpeningFunds(state),inventoryCount:id=>Object.hasOwn(state.inventory,id)?state.inventory[id]:0,consumeRoofKit,buyFerment,barterOwnedItems,payFictionalOrder,moveBagItem,giveBagItem,buyRetailItem,syncKeepsake,receiveOwnedGift,purchaseOwnedItem,ownedPurchaseStatus:(itemId,price,context)=>ownedPurchaseStatus(state,itemId,price,context),ownedGiftStatus:(itemId,context)=>ownedGiftStatus(state.inventory,itemId,context),get view(){return getSurvivalView(state);},snapshot:()=>createSurvivalState(state),act(action,context){if(ownedTransferBusy)return {state:createSurvivalState(state),ok:false,message:'Un transfert est déjà en cours.',minutesSpent:0};const result=applySurvivalAction(state,action,context);state=result.state;return result;}};
}
