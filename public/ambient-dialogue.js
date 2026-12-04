// Authored, fictional neighbour chatter. No generated dialogue, remote services,
// player history, discovery state or persistence. The renderer owns the bubbles.
// Times are monotonic REAL seconds (requestAnimationFrame / 1000), not city time.
export const AMBIENT_DIALOGUE_LABEL = 'Échange simulé';
export const AMBIENT_DIALOGUE_LIMITS = Object.freeze({
  maxDistance: 4, observerDistance: 13, maxTextLength: 96,
  minCooldown: 30, maxCooldown: 60, settleSeconds: 1,
  initialDelay: 2, scanInterval: .35, maxVisibleLines: 1, maxHoldSeconds: 18,
});

// Each pair is an existing SOCIAL_GRAPH edge, verified against lore.mjs in tests.
// Only small, public, shared interests are acted out, never someone's biography
// or anything the player might have told either participant. No text is derived
// from sharedHistory, personal profiles, relationship saves or runtime strings.
const AUTHORED_EXCHANGES = [
  ['nova','jade','Un détour avec un banc, ça compte comme un raccourci ?','Si on peut aussi passer tout droit.','D’accord. Deux chemins, alors.'],
  ['finn','iris','Cette fois, j’ai mis une étiquette sur les graines.','Avec leur provenance ?','Oui. Tu déteins sur moi.'],
  ['orion','axel','J’ai relu ta note. Même la petite ligne en bas.','C’était la ligne importante.','Je commence à te connaître.'],
  ['elio','yuna','Ce silence mérite un titre.','Il peut aussi rester tranquille.','D’accord. Pas de titre.'],
  ['sora','ada','J’ai retrouvé la date. Pas encore la source.','Garde les deux questions séparées.'],
  ['sora','lucas','On peut laisser cette page vide.','Oui. Un blanc n’est pas une erreur.'],
  ['tao','oscar','Je t’ai rendu deux casseroles, non ?','Trois. Tu nourris aussi mon placard.','Il avait l’air maigre.'],
  ['selene','lyra','Ma constellation a encore une étoile en trop.','Dans ton dessin, tu peux. Sur la carte, on vérifie.'],
  ['kael','maya','Il reste peut-être une pièce à sauver.','Une pièce, oui. Pas forcément tout l’appareil.'],
  ['kael','malik','J’aimerais une pièce qu’on puisse changer vite.','Et réparer ensuite. Pense aussi à la suivante.'],
  ['ada','lucas','Les faits publics suffisent pour cette page.','Alors restons-en là.'],
  ['miko','cora','La poche tient. Même dans les virages.','Tant mieux. Évite quand même de la remplir de pierres.'],
  ['sol','noor','Un peu moins de lumière, comme tu disais ?','Oui. On voit mieux ce qui reste autour.','Je garde cette version.'],
  ['ines','vega','On reprend cette discussion debout ?','Un banc d’abord. Les idées peuvent attendre deux minutes.'],
  ['nami','iris','Ton coin de terre sèche plus vite ?','Celui-là, oui. Viens voir la différence.'],
  ['nami','nils','La moyenne paraît bonne.','Les écarts, moins. Regarde cette colonne.'],
  ['pavel','leon','Une partie courte, cette fois ?','Commence. On verra pour courte.','Tu dis toujours ça.'],
  ['zara','cora','Cette coupe me plaît.','Assieds-toi avant de décider.','Le test le plus redoutable.'],
  ['lila','remy','J’ai lu la fin avant le début.','Quel scandale. Tu vas devoir inventer le milieu.','C’était un peu le projet.'],
  ['lila','hugo','Une toute petite histoire avant la séance ?','Petite comment ? La dernière avait trois fins.'],
  ['finn','hana','J’ai compté les pousses.','Et ceux qui viennent s’y poser ?','Tu m’ajoutes toujours du monde.'],
  ['ines','uma','Cette distinction nous aide à choisir quoi ?','Bonne question. Reprenons avec un cas concret.'],
  ['rio','jade','Ta bordure passe bien avec la planche.','Et à pied ? Il faut que les deux passent.','On essaie les deux.'],
  ['oscar','leon','Ton horloge ne me presse toujours pas.','Elle fait bien son travail.'],
  ['amir','anouk','Cette poignée me paraît finie.','Laisse-moi la tenir avant de te répondre.'],
  ['rio','tess','Le vent pousse plus fort dans ce passage.','On compare avec l’autre côté ?','À pied cette fois, pour toi.'],
  ['tess','nils','Deux rues, deux impressions différentes.','Et trois relevés avant de conclure.'],
  ['hugo','noor','Je décale l’image loin des fenêtres ?','Oui. Le mur suffit pour ce soir.'],
  ['enzo','sol','Je peux faire disparaître ton dessin. Une illusion, hein.','Laisse au moins voir comment en sortir.','Le truc fait partie du spectacle.'],
  ['hana','iris','Tu as gardé ce petit coin sans plantation ?','Oui. Regardons ce qui y vient tout seul.'],
  ['theo','pavel','Une règle en moins pour la prochaine partie ?','Si elle est la même pour nous deux.','Marché conclu.'],
  ['nova','aisha','Une odeur de pluie pour cette pièce ?','Essayons. Elle n’évoquera pas la même chose pour chacun.'],
  ['freya','nils','Ce relevé ne raconte pas tout ce qui a changé.','Non. Mais il dit quand on a commencé à mesurer.'],
  ['romy','orion','Ton trajet laisse un passage pour notre groupe ?','Oui, si vous gardez cette marge au bord.'],
  ['romy','hana','Je croyais avoir pensé à tous les trajets.','Même aux tout petits qui passent au ras du sol ?'],
  ['miko','kian','Un taxi chargé ne réagit pas comme à vide.','D’abord sur le banc. Aucun passager avant un test de charge.'],
  ['lou','kael','Cette pièce n’apparaît sur aucun de mes plans.','Je peux regarder sa forme. Pas promettre son histoire.'],
  ['lou','ada','Le passage est ancien, mais de quelle époque ?','Comparons les dates avant de lui donner un âge.'],
  ['sacha','remy','Cette version ne fonctionne plus.','Je la garde. Elle ne raconte pas la même fin.'],
  ['hugo','sacha','On verra encore la réparation à l’écran ?','Oui. Je préfère qu’on sache où elle commence.'],
  ['emma','nami','Le banc est bien ici. Et quand il pleut ?','Regardons où va l’eau avant de le fixer.'],
  ['emma','noor','Un peu d’ombre pour cette place ?','Oui. Testons-la aussi quand la lumière tourne.'],
  ['diego','sol','Ton dessin change quand je recule.','Alors garde aussi ce qui déborde du cadre.'],
  ['diego','lucas','Je redemanderai avant de montrer cette image.','Oui. Un accord vaut pour un usage précis.'],
  ['alba','elio','Tu peux laisser un coin sans musique ?','Oui. Même une fête a besoin de respirer.'],
  ['alba','tao','On garde quelques places sans réservation ?','Et une casserole au chaud. Ça va ensemble.'],
  ['theo','ines','Tout le monde peut gagner avec cette règle.','Tout le monde a-t-il vraiment les mêmes chances ?','On la teste avant de l’annoncer.'],
  ['freya','ada','On garde aussi ce qui n’a pas marché ?','Oui. Une belle chronologie peut encore laisser des trous.'],
  ['ilan','vega','Je propose mon aide, puis je laisse choisir ?','Oui. Même un bon accueil laisse de la place au refus.'],
  ['uma','kael','Quelle différence changerait ta décision ?','Celle qui m’évite de démonter deux fois.'],
];

export const AMBIENT_EXCHANGES = Object.freeze(AUTHORED_EXCHANGES.map(([first, second, ...texts]) => {
  const members = Object.freeze([first, second].sort());
  return Object.freeze({
    edgeId: members.join(':'), members,
    lines: Object.freeze(texts.map((text, index) => Object.freeze({
      speakerId: index % 2 ? second : first, text,
    }))),
  });
}));

const NO_LINES = Object.freeze([]);
const hash = text => { let value = 0; for (const c of text) value = (Math.imul(value, 31) + c.charCodeAt(0)) >>> 0; return value; };
const duration = text => Math.min(6, Math.max(3.6, 1.5 + text.length / 18));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const validPosition = n => n && Number.isFinite(n.x) && Number.isFinite(n.z);
const available = n => validPosition(n) && !n.held && !n.busy && !n.sleeping &&
  n.canTalk !== false &&
  !n.plan?.serviceInterior && !n.plan?.communityDuty &&
  !['rest', 'hygiene', 'work', 'sleep'].includes(n.plan?.kind);
const planSignature = n => [n.plan?.key, n.plan?.kind, n.plan?.place, n.plan?.stage].join('|');

/**
 * Read-only input, bounded ephemeral scheduling. Pass the canonical SOCIAL_GRAPH
 * as relationships to restrict the authored catalogue to the current lore. When
 * omitted, the checked-in authored edges are the only permitted relationships.
 * Do not pass player relationship state: an unsupported shape fails closed.
 *
 * update({time, visibleResidents, roomKey, paused, chatNpcId, observer?}) returns
 * zero or ONE immutable visible line. Use visibleResidents' actual positions,
 * including room-local positions. observer is the player's current x/z (optional).
 * Supply a distinct roomKey for each building/floor/room and paused=true whenever
 * the scene is hidden, a modal is open, exploration has not begun or life is paused.
 * Render sourceLabel beside the text, with textContent, never innerHTML.
 * participantStates() returns two immutable, short-lived pose/hold requests only
 * while an exchange is active. Headings use these exact rendered coordinates,
 * including interiors. A host may pass the requests to life.setAmbientParticipants
 * and use speaking/listening for gestures; this module never mutates residents.
 * Call update before reading participants, and clear/update it on scene changes.
 */
export function createAmbientDialogue({residents = [], relationships} = {}) {
  // Whitelist IDs only. Never enumerate residents' profiles or arbitrary fields.
  const ids = new Set(Array.isArray(residents) ? residents.map(n => n?.id).filter(id => typeof id === 'string') : []);
  const allowedEdges = relationships === undefined ? null : new Set(
    (Array.isArray(relationships) ? relationships : []).flatMap(edge => {
      const members = edge?.members;
      if (!Array.isArray(members) || members.length !== 2 || members.some(id => typeof id !== 'string')) return [];
      return [[...members].sort().join(':')];
    }),
  );
  const exchanges = AMBIENT_EXCHANGES.filter(e => e.members.every(id => ids.has(id)) && (!allowedEdges || allowedEdges.has(e.edgeId)));
  const lastPlayed = new Map(); // At most one timestamp per authored edge.
  let active = null, candidate = null, room, lastTime, nextStartAt = 0, nextScanAt = 0, sequence = 0, participants = NO_LINES;

  function interrupt(time) {
    if (active) {
      nextStartAt = time + cooldown(active.exchange.edgeId);
      active = null;
    }
    candidate = null;
    participants = NO_LINES;
  }
  function cooldown(edgeId) {
    const {minCooldown, maxCooldown} = AMBIENT_DIALOGUE_LIMITS;
    return minCooldown + hash(edgeId + ':' + sequence) % (maxCooldown - minCooldown + 1);
  }
  function eligible(exchange, visible, observer) {
    const [a, b] = exchange.members.map(id => visible.get(id));
    return available(a) && available(b) && distance(a, b) <= AMBIENT_DIALOGUE_LIMITS.maxDistance &&
      (!observer || (distance(a, observer) <= AMBIENT_DIALOGUE_LIMITS.observerDistance && distance(b, observer) <= AMBIENT_DIALOGUE_LIMITS.observerDistance));
  }
  function samePlans(exchange, signatures, visible) {
    return exchange.members.every((id,index)=>planSignature(visible.get(id))===signatures[index]);
  }
  function participantOutput(visible) {
    if(!active?.output.length){participants=NO_LINES;return;}
    const line=active.output[0],exchangeId=line.exchangeId;
    participants=Object.freeze(active.exchange.members.map(id=>{
      const n=visible.get(id),partnerId=active.exchange.members.find(other=>other!==id),partner=visible.get(partnerId);
      return Object.freeze({id,partnerId,exchangeId,roomKey:room,planKey:n.plan?.key,
        heading:Math.atan2(partner.x-n.x,partner.z-n.z),speaking:line.speakerId===id,listening:line.speakerId!==id,
        startedAt:active.startedAt,expiresAt:active.endsAt});
    }));
  }
  function lineAt(time) {
    if (!active) return NO_LINES;
    let start = active.startedAt;
    for (let index = 0; index < active.exchange.lines.length; index++) {
      const line = active.exchange.lines[index], end = start + duration(line.text);
      if (time < end) {
        if (active.lineIndex !== index) {
          active.lineIndex = index;
          active.output = Object.freeze([Object.freeze({
            ...line, listenerId: active.exchange.members.find(id => id !== line.speakerId),
            edgeId: active.exchange.edgeId, exchangeId: active.exchange.edgeId + ':' + sequence,
            turn: index + 1, turnCount: active.exchange.lines.length, roomKey: room,
            startedAt: start, expiresAt: end, simulated: true,
            mode: 'scripted', sourceLabel: AMBIENT_DIALOGUE_LABEL,
          })]);
        }
        return active.output;
      }
      start = end;
    }
    interrupt(time); // No queued/catch-up chatter after an inactive tab or time jump.
    return NO_LINES;
  }

  return Object.freeze({
    participantStates(){return participants;},
    update({time, visibleResidents = [], roomKey = 'street', paused = false, chatNpcId = null, observer} = {}) {
      if (!Number.isFinite(time) || time < 0) {
        interrupt(lastTime ?? 0);
        return NO_LINES;
      }
      const nextRoom = typeof roomKey === 'string' && roomKey.length <= 160 ? roomKey : null;
      if (lastTime === undefined || time < lastTime) {
        interrupt(time);
        nextStartAt = time + AMBIENT_DIALOGUE_LIMITS.initialDelay;
        nextScanAt = time;
      }
      if (room !== nextRoom) {
        interrupt(time);
        nextStartAt = Math.max(nextStartAt, time + AMBIENT_DIALOGUE_LIMITS.initialDelay);
        room = nextRoom;
      }
      lastTime = time;
      if (paused || chatNpcId != null || nextRoom === null || !exchanges.length) {
        interrupt(time);
        return NO_LINES;
      }
      // Invalid observer coordinates must not allow a remote exchange to start.
      if (observer != null && !validPosition(observer)) {
        interrupt(time);
        return NO_LINES;
      }
      const visible = new Map();
      if (Array.isArray(visibleResidents)) for (const n of visibleResidents) {
        if (n && ids.has(n.id)) visible.set(n.id, n);
      }
      if (active) {
        if (!eligible(active.exchange, visible, observer) || !samePlans(active.exchange,active.signatures,visible)) {
          interrupt(time);
          return NO_LINES;
        }
        const lines=lineAt(time);participantOutput(visible);return lines;
      }
      if (time < nextStartAt || time < nextScanAt) return NO_LINES;
      nextScanAt = time + AMBIENT_DIALOGUE_LIMITS.scanInterval;
      if (candidate && (!eligible(candidate.exchange, visible, observer) || !samePlans(candidate.exchange,candidate.signatures,visible))) candidate = null;
      if (!candidate) {
        let best = null, bestScore = Infinity;
        for (const exchange of exchanges) {
          if (!eligible(exchange, visible, observer)) continue;
          const recently = lastPlayed.has(exchange.edgeId) ? Math.max(0, 180 - (time - lastPlayed.get(exchange.edgeId))) : 0;
          const near = observer ? Math.min(...exchange.members.map(id => distance(visible.get(id), observer))) : 0;
          const score = recently + near;
          if (score < bestScore) { best = exchange; bestScore = score; }
        }
        if (best) candidate = {exchange: best, since: time, signatures:best.members.map(id=>planSignature(visible.get(id)))};
      }
      if (!candidate || time - candidate.since < AMBIENT_DIALOGUE_LIMITS.settleSeconds) return NO_LINES;
      sequence++;
      active = {exchange: candidate.exchange, signatures:candidate.signatures, startedAt: time, endsAt:time+Math.min(AMBIENT_DIALOGUE_LIMITS.maxHoldSeconds,candidate.exchange.lines.reduce((total,line)=>total+duration(line.text),0)), lineIndex: -1, output: NO_LINES};
      lastPlayed.set(candidate.exchange.edgeId, time);
      candidate = null;
      const lines=lineAt(time);participantOutput(visible);return lines;
    },
  });
}
