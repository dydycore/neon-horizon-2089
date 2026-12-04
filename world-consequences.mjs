/**
 * Small, read-only physical consequences of the existing campaign.
 * The host MUST pass createCampaignState(saved), never a raw save or dialogue.
 * This is a projection, not a second campaign validator or an event/reward API.
 * No imports, persistence, inventory grants, private memories or NPC knowledge.
 */
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const sideEffects = [
  {
    group: 'garden_without_score', point: 'wild_plot', stage: 2, field: 'gardenPlot', venue: 'jardin',
    choices: {
      keep_wild: ['wild', 'La parcelle de gauche, au milieu du jardin, garde ses plantes spontanées et ses fleurs.'],
      make_mosaic: ['mosaic', 'La parcelle de gauche, au milieu du jardin, alterne petites cultures et bandes spontanées.']
    }
  },
  {
    group: 'the_absent_fresco', point: 'blank_wall', stage: 2, field: 'galleryWall', venue: 'galerie',
    choices: {
      leave_blank: ['blank', 'Le mur du fond, à gauche de la galerie, conserve une partie vide, signalée comme manquante.'],
      show_versions: ['versions', 'Le mur du fond, à gauche de la galerie, présente deux versions distinctes, chacune indiquée comme une hypothèse.']
    }
  },
  {
    group: 'room_at_the_table', point: 'shared_table', stage: 1, field: 'tableMode', venue: 'cafe',
    choices: {
      quiet_seat: ['quiet', 'La table de gauche près de l’entrée porte un repère de place silencieuse : aucune présentation n’est demandée.'],
      shared_story: ['optional_story', 'La table de gauche près de l’entrée propose une ardoise photonique de récits facultatifs. Le droit de passer son tour reste affiché.']
    }
  }
];
const keepsakes = {
  carry_thread: {
    id: 'souvenir_fil', choiceId: 'carry_thread', label: 'Fil lumineux devenu mat',
    description: 'Un fragment de fibre lumineuse devenu mat, inerte et sans données personnelles.'
  },
  carry_cup: {
    id: 'souvenir_bol', choiceId: 'carry_cup', label: 'Petit bol de réemploi',
    description: 'Un petit bol de réemploi, non vivant, fait pour être tenu et utilisé.'
  },
  carry_ticket: {
    id: 'souvenir_billet', choiceId: 'carry_ticket', label: 'Billet sans destination',
    description: 'Un ancien billet sans destination, qui ne prescrit aucune route.'
  }
};

/**
 * Returns new, bounded values on every call. Replays and old-save reloads do not
 * award anything: the host owns the one-time insertion of the keepsake into its
 * existing inventory. Notices describe visible results, not new testimony.
 * Decorative power never changes essential services, needs, prices or access.
 */
export function getWorldConsequences(canonicalState) {
  const out = {
    gardenPlot: 'unchanged', galleryWall: 'unchanged', tableMode: 'unchanged',
    decorativePower: 1, keepsake: null, notices: []
  };
  const state = canonicalState;
  if (!record(state) || state.version !== 1 || !Number.isInteger(state.stage) ||
      state.stage < 0 || state.stage > 9 || !Array.isArray(state.inspected) || !record(state.choices)) return out;

  // The canonical campaign has 25 inspectable points. Never copy caller prose.
  const inspected = new Set(state.inspected.slice(0, 25).filter(id => typeof id === 'string'));
  const choice = group => own(state.choices, group) ? state.choices[group] : null;
  for (const effect of sideEffects) {
    const selected = choice(effect.group);
    if (state.stage < effect.stage || !inspected.has(effect.point) ||
        typeof selected !== 'string' || !own(effect.choices, selected)) continue;
    const [mode, text] = effect.choices[selected];
    out[effect.field] = mode;
    out.notices.push({id: `${effect.group}:${selected}`, venue: effect.venue, text});
  }

  if (state.stage >= 7 && choice('main_route') === 'route_collective' &&
      inspected.has('grid_council') && inspected.has('grid_reroute')) {
    const ended = state.stage === 9 && ['return_home', 'stay_in_aurora'].includes(state.ending) &&
      choice('ending') === state.ending;
    out.decorativePower = ended ? 1 : 0.45;
    out.notices.push({
      id: `main_route:route_collective:${ended ? 'restored' : 'active'}`, venue: 'place',
      text: ended
        ? 'Le créneau collectif est terminé. Les éclairages décoratifs des façades retrouvent leur intensité habituelle.'
        : 'Les éclairages décoratifs des façades baissent pendant le créneau collectif. Les services essentiels gardent leur fonctionnement habituel.'
    });
  }

  const selected = choice('something_to_carry');
  if (state.stage >= 5 && inspected.has('travel_keepsake') && typeof selected === 'string' && own(keepsakes, selected)) {
    out.keepsake = {...keepsakes[selected]};
    out.notices.push({
      id: `something_to_carry:${selected}`, venue: 'marche',
      text: `Objet choisi au marché : ${out.keepsake.label.toLocaleLowerCase('fr')}.`
    });
  }
  return out;
}
