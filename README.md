![Néon Horizon 2089 — a first-person simulation of a living city. Concept graphic.](docs/media/neon-horizon-banner.svg)

# Néon Horizon 2089

**You wake up in 2089 with one question: why are you here? The city has a question of its own: what should it become?**

It’s 10:00 a.m. in a dim service room. A sheet of paper falls to the floor. A briefcase sits on a bench, and the door is locked. Outside, shops are opening, a courier has a delivery to make, and fifty residents are getting on with lives that don’t revolve around you.

Néon Horizon is a first-person 3D simulation by **DMTeam**. I wanted to build a game where AI characters do more than talk to you. They work, build relationships, run into problems, and pursue goals that can outlast a conversation. You have a mystery to solve. The residents have a city to keep running.

| Development snapshot | Format | Scope |
| --- | --- | --- |
| v301 · working prototype | First-person, browser-based 3D | An explorable district, 50 residents, and a narrative investigation |

## A look at the world

![Turquoise, yellow, and orange air taxis fly above Aurora’s main avenue, with lit storefronts and pedestrian bridges below](docs/media/gameplay/aurora-avenue.jpg)

*Aurora at dusk. This staged in-engine preview shows three air taxi designs in flight above the avenue. The vehicles shown are from a newer local build.*

| Café des Aurores | Flying taxis |
| --- | --- |
| ![Café des Aurores counter, glass pastry cabinet and illuminated menu](docs/media/gameplay/cafe-des-aurores.jpg) | ![Turquoise flying taxi with sliding doors open, with a seated passenger and the cabin visible](docs/media/gameplay/air-taxi.jpg) |
| The service counter, glass pastry display, and rotating menu. | Turquoise air taxi on the Avenue des Aurores, with its sliding doors open to show the seated passenger and the cabin lighting. Captured in the game engine in a staged local scene. |

<details>
<summary>See the café's restroom design</summary>

![Rounded orange sink and toilet in a reflective restroom at Café des Aurores](docs/media/gameplay/cafe-restroom.jpg)

The orange fixtures and reflective surfaces carry the café’s design into a space the player can enter.

</details>

The avenue and taxi views are captured in the game engine. The café views are renders of the actual room geometry, not concept art. The redesigned taxis are included in this repository; not every other production asset is bundled.


The current public source preview is based on v544. See the [changelog](CHANGELOG.md) for current public changes and differences from the private playtest.

### December 5 update: resident reactions

The private playtest now includes five emotion gauges, preferences for household chores, and a tested example of a resident seeking advice on a personal project. The full private playtest is not part of this public snapshot. To try the underlying emotion logic without an API key, run:

```sh
node examples/resident-emotions-demo.mjs
```

The example gives Iris and Pavel the same line. Iris reacts to the gardening idea, Pavel stays neutral, and the reaction fades without granting skills or altering the world. [Read the release notes](docs/updates/2026-12-05-resident-life.md) for what was tested and what remains open.

## One city, two stories

**Your story starts in the original playable prologue, “A Beat After the Dark.”** Take the briefcase, find out how to unlock the door, and step into Aurora. Explore the district, meet the people who live there, and follow clues about who brought you here and why. The investigation gives you a reason to look closer, without making every resident a quest giver.

**The city’s story starts with what its residents need.** They have homes, schedules, work, friendships, and projects. A shop needs someone to run it, goods to sell, and a way to restock. A cook can’t make a meal from ingredients that aren’t there. When a courier is delayed, the consequences should reach the people waiting on that delivery. The aim is to make those dependencies visible enough that players can follow them through the world.

## A world that can ask to change

Residents are not meant to be limited forever to the objects and jobs they started with. If a courier repeatedly falls behind, they could ask for better work equipment. If a cook wants to try a new recipe, they could request new ingredients. A request is a starting point, not permission to conjure a solution. The idea is to identify what is actually missing, decide whether the change fits the city, and verify that it solves the original problem.

| Role | What it contributes |
| --- | --- |
| **Residents** | Form goals, try to meet their needs, and encounter bottlenecks that can drive new requests. |
| **Echo** | Gives the city a voice through its electronics. Her translucent rotating emblem appears above active terminals. She can surface a resident’s request or service problem to God and the Angels. |
| **The Angels** | Investigate specific problems, gather evidence, and help test proposed changes. |
| **God** | Acts as the simulation’s overseer. It evaluates whether a proposal is feasible and coherent with the existing world before a change is retained. |

**The design loop:** a resident encounters a need → a request makes it visible → the Angels investigate → God evaluates a proposed change → the result is checked in the simulation.

That loop is the project’s long-term direction. The v301 prototype contains bounded simulations and local rehearsal tools. It does not give agents unrestricted authority to rewrite or publish the game. Not every planned request, role, or Echo interaction is implemented.

## What the prototype has demonstrated

The food supply chain is the clearest example. A crate can be paid for without appearing in the buyer’s inventory. If the station is closed, the courier must wait. The delivery remains in progress after a save and reload. A cook then needs the actual ingredients and potable water to prepare a bowl. The canteen lists the meal only when it exists, and serving it does not create a second portion or charge.

| Mechanism | Evidence in v301 |
| --- | --- |
| **Goods have an origin and a destination** | A tested fruit shipment remains traceable through the grocery store, delivery, and canteen reception. |
| **Time and people matter** | Station opening, collection, physical handoff, and staffing are separate conditions. |
| **The economy reflects real actions** | Charges, ingredients, and finished portions are recorded independently. A missing ingredient prevents the corresponding meal. |
| **Presentation reflects simulation** | Cooking and service gestures correspond to work or transactions that actually happened. |

The same idea guides the planned links between rooftop cultivation, water, shop budgets, trades, and equipment. The shelter is a deliberate exception to the commercial food chain: a free survival meal is a safety net.

## The AI design question

**How much agency can you give a character without losing track of why something happened?**

I’m exploring a separation between **intent** and **execution**. The engine owns facts such as time, movement, inventory, and payments. Agents can reason about those facts, talk about them, or propose changes, but their statements do not become world state on their own. If an agent says a problem is fixed, the simulation still has to prove it. This also means the city can run ordinary routines without making a model call for every step.

The project is a game first, but it’s also a test of whether a simulated society can remain understandable while its characters gain more room to act. The player’s investigation asks what happened in this city. The simulation asks what its inhabitants might do next.

## Try one simulation loop in your terminal

```sh
node examples/cantine-demo.mjs
```

No install or API key is required with Node.js 24. This example drives the same food-chain and water modules the game uses, with predefined positions, staff availability, and a simulated clock. Watch one fruit move from Iris’s harvest to Miko’s delivery, survive a save and reload, wait for a receiver and potable water, and become one meal with one charge. The final assertions fail if the game logic invents a portion or charges twice.

[Read the example](examples/cantine-demo.mjs) to see where the world state comes from and where the engine validates it. This is a reproducible example, not a recording of live agents or a substitute for the 3D prototype.

## Run the public source snapshot

Use a recent Node.js version; this export was checked with **Node.js 24**. You don’t need an API key to start the local prototype.

```sh
npm run dev
```

Open **http://localhost:5173**. Move with **WASD / ZQSD** or the arrow keys. Use **E** to talk, **F** to interact, **M** for the map, **J** for missions, **Tab** for inventory, and **Esc** to close an interface. Touch controls are available.

```sh
npm run verify:public
```

| Location | Contents |
| --- | --- |
| `public/` | Browser interface, rendering, controls, and interactions |
| `simulation.mjs`, `characters.mjs`, `relationships.mjs` | World simulation, residents, and social systems |
| `campaign.mjs`, `lore.mjs` | Narrative progression and world history |
| `interiors.mjs`, `cafe-aurores-room.mjs` | Interior layouts and the Café des Aurores scene |
| `assets/source/`, `tests/` | Source asset credits and regression tests |

### Optional: use your own OpenAI key for direct dialogue

The game and terminal example run without an API key. Only enable this option if you want to test model-backed conversations with residents on your own computer.

1. Copy `.env.example` to `.env.local`. In PowerShell: `Copy-Item .env.example .env.local`. On macOS or Linux: `cp .env.example .env.local`.
2. Edit `.env.local` on your computer and set `OPENAI_API_KEY` to your own project key. Git ignores this file. Never paste the key into the browser, an issue, a pull request, or chat.
3. Run `npm run dev:openai`, then open **http://127.0.0.1:5173**. In the game, use **Utiliser OpenAI pour les dialogues** to turn model-backed dialogue on or off.

The key is read by the local Node.js server only. This mode is loopback-only and enables direct dialogue, not God, Echo, or background resident-to-resident model calls. Real model requests can use your OpenAI API credits; stop the server or return to `npm run dev` to play without them. This is not a deployment option for public web hosting.

### Status and scope

The public source preview passes the build, bundle check and focused tests in `npm run verify:public`. The broader private v301 regression run recorded **2,283 passes, 13 known failures, and one skipped case**. Those are not results for the public snapshot’s full suite; some tests depend on private assets.

This repository is separate from the private playable build. It does not contain production credentials, personal saves, or private PDF files. It uses procedural resident models instead of assets whose public redistribution rights have not been confirmed. Existing third-party assets retain their own terms. Public access to this repository is not an open-source license grant.
