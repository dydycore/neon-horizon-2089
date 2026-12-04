// Selected preparation tracks produce inputs for the civic ambition. Each
// input is still a target, not a receipt or a new resource.
const seed={
 nova:[0,'Un plan qui transforme un témoignage en pièce visitable'],
 iris:[0,'Une sélection cultivable, adaptée aux conditions des toits'],
 orion:[1,'Une relève capable de reprendre le trajet de nuit'],
 elio:[1,'Un motif que d’autres musiciens peuvent reprendre'],
 sora:[0,'Un registre séparant les objets, les indices et les personnes'],
 tao:[1,'Une petite dégustation chiffrée et un service faisable'],
 lyra:[1,'Une observation guidée rendue accessible aux débutants'],
 kael:[0,'Un diagnostic qui évite de remplacer une pièce intacte'],
 ada:[0,'Une chronologie qui rapproche les témoignages et les plans'],
 miko:[1,'Un itinéraire de collecte transmissible à une relève'],
 sol:[0,'Une ébauche encore lisible à l’éclairage de la galerie'],
 vega:[0,'Un relevé des passages sûrs et lisibles le soir'],
 nami:[1,'Un relevé d’eau utilisable pour l’arrosage'],
 leon:[0,'Un mécanisme dont une autre personne peut remplacer une pièce'],
 zara:[0,'Une coupe lumineuse qui préserve les mouvements et l’accès aux pièces'],
 remy:[0,'Un index qui conserve et distingue plusieurs versions'],
 yuna:[1,'Un essai sonore discret qu’on peut interrompre'],
 axel:[0,'Un diagnostic utilisable par la prochaine équipe'],
 lila:[1,'Une veillée dont les habitants peuvent rejoindre le récit en cours'],
 noor:[0,'Un essai d’éclairage où le coin de repos n’éblouit pas'],
 finn:[0,'Une fiche de provenance des graines, séparée des suppositions'],
 ines:[1,'Un tour de table qui conserve les accords et les refus'],
 rio:[1,'Un essai du parcours qui laisse la priorité aux passants'],
 maya:[1,'Un essai de réparation avant le rachat de matériel'],
 oscar:[0,'Une boisson testée et chiffrée à prix abordable'],
 selene:[1,'Une constellation modifiable par d’autres participants'],
 amir:[0,'Une pièce de réemploi préparée pour servir dans un meuble'],
 tess:[1,'Un tracé modifiable à partir d’un retour de terrain'],
 hugo:[0,'Un contrôle de projection avant une séance ouverte'],
 anouk:[0,'Un pot dont l’humidité peut être comparée à un témoin'],
 enzo:[0,'Un diagnostic séparant le défaut visuel de celui du montage'],
 hana:[0,'Un relevé qui différencie passage isolé et habitat stable'],
 lucas:[1,'Un dépôt de voix qui enregistre le choix de retrait'],
 jade:[1,'Une maquette lisible et manipulable à une main'],
 pavel:[1,'Des règles testables avec des joueurs qui débutent'],
 aisha:[0,'Un échantillon et un retour obtenu sans suggérer une réponse'],
 nils:[0,'Un seuil d’alerte qui ne confond pas rafale et tendance'],
 romy:[0,'Un plan de répétition au sol quand le vent rend le vol impossible'],
 kian:[1,'Une fiche de contrôle de taxi volant comprise par la relève du terminus'],
 lou:[1,'Une carte distinguant trajets publics, fermés et non vérifiés'],
 sacha:[1,'Un original conservé et une comparaison avant/après'],
 emma:[1,'Une toile d’ombre remplaçable et ses points de fixation'],
 diego:[0,'Une petite série de cadrages regroupés par condition de lumière'],
 alba:[1,'Des invitations relayables et un créneau de repli réellement disponible'],
 theo:[1,'Un prototype dont on sort proprement pour le faire essayer'],
 freya:[0,'Une comparaison de mesures dont les écarts restent expliqués'],
 malik:[1,'Un support démontable et son protocole pour l’équipe suivante'],
 cora:[0,'Une poche légère dont la solidité peut être testée'],
 ilan:[0,'Un détour sans marches mesuré avant la promenade'],
 uma:[1,'Un exercice montrant ce que l’outil fait, et ses limites']
};
export const CIVIC_PATHS=Object.freeze(Object.fromEntries(Object.entries(seed).map(([id,[branch,output]])=>
 [id,Object.freeze({track:branch?'medium-a':'medium-core',output})])));
const checks=Object.freeze({
 'resident-game':e=>e?.key==='game'&&e.place==='fabrique'&&typeof e.title==='string'&&e.title.length>0,
 'workshop-computer':e=>e?.kind==='done'&&e.value==='ordi_aurora',
 'resident-teaching':e=>e?.verified===true&&e.xp===1&&e.mentorId===e.actor&&e.npc!==e.actor,
});
export function acceptedCivicProof(type,e,actor,after){
 return !!(Object.hasOwn(checks,type)&&e?.actor===actor&&Number.isInteger(e.minute)&&e.minute>=after&&checks[type](e));
}
export const AURORA_NEEDS=Object.freeze([
 ['Eau potable','Fontaines et points de remplissage jouables; la soif autonome des habitants reste à simuler.'],
 ['Repas et courses','Achats et repas constatés; suivre le trajet des lots de la récolte au service.'],
 ['Logements','Visites et contrats du bureau; garder la différence entre une annonce, une visite et un logement signé.'],
 ['Sport, jeux et études','Salle, jeux et formations en binôme ou sur terminal; aucune victoire ni attestation sans essai.'],
 ['Nettoyage et réemploi','Accueil de laverie et consignes; les tournées de nettoyage à vérifier ne sont pas des tâches déjà exécutées.'],
 ['Réparation et invention','Ateliers, essais et ressources limitées; un montage testé peut être transmis ou utilisé.'],
 ['Médiation et sécurité','Signalements et accueil ne remplacent pas un jugement. Il faut distinguer médiation, intervention et justice.']
]);
