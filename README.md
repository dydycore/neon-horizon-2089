![Néon Horizon 2089 — a first-person simulation of a living city. Concept graphic.](docs/media/neon-horizon-banner.svg)

# Néon Horizon 2089

**A first-person 3D city simulation by DMTeam.**

At 10:00 a.m., you wake up in the Threshold Laboratory. Outside, residents are already at work, shops are opening, and goods are moving through the district. You have an investigation of your own, but the city has plans that have nothing to do with you.

Néon Horizon is built around a simple premise: **if something happens in the city, there should be a reason you can discover.** When a canteen runs out of food, the explanation might be an empty water reserve, an ingredient that hasn't been harvested, or a paid crate still waiting at a closed station. Those are changes in the game world, not just lines of dialogue.

| Snapshot | Format | Scope |
| --- | --- | --- |
| v301 development prototype | First person · browser-based 3D | One explorable district, 50 residents, and a narrative investigation |

## The experience

- **Explore a district with a daily rhythm.** Follow residents between homes and workplaces, enter shops and public venues, and discover what people do when you are not talking to them. Residents have routines, occupations, relationships, and projects of their own.
- **Investigate without putting the city on hold.** Collect clues, meet people, and choose what to pursue. Your investigation runs alongside everyday activity instead of replacing it.
- **Interact with objects that have a job to do.** Machines, terminals, doors, and containers support work and play. At Café des Aurores, customers order from the counter; the coffee machines belong to the staff's work area.
- **Recognize a city designed for 2089.** Suspended furniture, curved shells, integrated lighting, technical materials, and indoor planting give the café a visual identity distinct from a present-day shop. The current rendering is stylized rather than photorealistic.

## How the city works

The simulation tracks **who is available, what they have, where it is, and what it takes to use it**. A payment, a delivery, and a meal are separate events. Together they give occupations a practical reason to exist.

| Stage | Example from the v301 food chain |
| --- | --- |
| Supply | Harvests replenish eligible stock. Fruit from outside the city retains its origin through a tested grocery-to-canteen route. |
| Purchase | A paid crate belongs to a specific order. Closing the station delays collection without charging the buyer again. |
| Delivery | A worker picks up the crate and hands it over in person. Saving and reloading preserves the tested delivery in progress. |
| Preparation | The canteen needs water, ingredients, and a worker to prepare a bowl. Missing ingredients leave the meal unavailable. |
| Service | The menu reflects what is actually ready. A purchase transfers one bowl; the service animation depicts that transaction rather than creating it. |

The wider design extends this logic to shop management, outdoor rooftop cultivation, water access, and tools for other trades. The shelter is the deliberate exception to the commercial food chain: a free meal is a safety net, not a substitute for the city's kitchens. These systems do not yet have the same coverage in every venue.

## God, the Angels, and Echo

**God** is the city's overseer in the simulation design. It evaluates problems and proposed changes against the world state. **The Angels** are specialized agents that investigate specific problems and gather evidence. **Echo** is the character residents encounter through the city's electronics, represented by a translucent rotating geometric emblem above an active terminal. Echo can surface a problem to God and the Angels rather than silently changing the rules.

Agent reasoning is separate from ordinary simulation. Hours, movement, inventory, and transactions are tracked by the game engine; a language model does not need to decide every routine action. Not every planned Echo integration or agent capability is available in this snapshot.

## Run locally

Use a recent version of Node.js. This export was checked with Node.js 24. No API key is required to start the local prototype or run the test suite.

```sh
npm run dev
```

Open **http://localhost:5173** in a browser. Use **WASD / ZQSD** or the arrow keys to move, **E** to talk, **F** to interact, **M** for the map, **J** for missions, and **Tab** for inventory. Press **Esc** to close an interface. Touch controls are also available.

```sh
npm run build
node scripts/god-bundle-probe.mjs
npm test
```

## Repository guide

| Location | Contents |
| --- | --- |
| `public/` | Browser interface, rendering, controls, and interaction logic |
| `simulation.mjs`, `characters.mjs`, `relationships.mjs` | World simulation, resident definitions, and social systems |
| `campaign.mjs`, `lore.mjs` | Investigation, narrative progression, and world history |
| `interiors.mjs`, `cafe-aurores-room.mjs` | Interior layouts and the Café des Aurores scene |
| `assets/source/`, `docs/`, `tests/` | Source assets and credits, technical decisions, and regression tests |

## Development status

v301 verifies a specific slice of the city: stock can be collected, transported, saved mid-delivery, turned into a meal, and served without duplicating charges or inventory. The private build and bundle checks passed. Its v301 regression run recorded **2,283 passes, 13 known failures, and one skipped case**. The project is still a prototype; broader coverage across trades, venues, and electronic systems is ongoing.

### Public source snapshot

This repository is separate from the private playable build. It contains the simulation and its procedural rendering, not the complete production asset library. Resident meshes and opening decorations with unverified public redistribution rights, supplementary gallery and audio files, private document excerpts, production credentials, and personal saves are not included. Resident rendering falls back to the procedural models. Some tests exercise private assets and are not expected to pass in this snapshot.

For a focused local smoke test, run `node --test tests/labo-seuil-opening.test.mjs tests/cantine-route-jardin.test.mjs tests/release-checkpoint.test.mjs`.

Public access is not an open-source license grant. Existing third-party assets retain their original terms and attributions. For earlier milestones and technical notes, see the [development history](docs/ancien-readme-et-historique.md).
