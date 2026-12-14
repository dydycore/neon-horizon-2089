# Changelog

This changelog tracks the public source preview. Private game deployments have a separate version history.

## Public source preview · v544 · 2026-12-14

- The prologue tells players to pick up the briefcase before leaving when the door is powered.
- A conversation follow-up distinguishes its location and whether a resident said or heard the prior remark.
- A resident who already ate a Refuge emergency meal resumes their break after reload without being sent back for the same meal.
- This preview updates the runtime, while retaining the public launcher and media setup. Private reference documents, private media, personal saves, credentials, and hosting settings are excluded.

## Public preview update · 2026-12-06

- Residents who know each other can exchange everyday texts independently of the player, without an API key. The Observatory shows who messaged whom and when, not the private text.
- Calls and text replies respect physical travel and queues; reloading does not make a resident answer twice in the same minute.
- An expired apartment visit no longer clears an active hold. Vacation requests require real shift coverage, and crafting checks the actual room rather than the schedule. The home fridge now accepts the new prepared meals and rooftop fruit.
- The public preview receives selected changes. Private saves, API credentials, PDF references, and the private deployment are not included.

## Resident sleep schedules · 2026-12-05

- The 50 residents now have individualized schedules with six to eight hours of sleep. Existing work shifts and waking times stay in place; free time reclaimed before bed can be spent quietly at home.
- Romy keeps her 14:55 wake-up and evening duties. Her sleep window is 07:25–14:55, or seven and a half hours.
- Public tests check four days of schedules, main meals, private breaks, and compatible shared outings. The full household hydration changes are not part of this public source update.

## Resident life update · 2026-12-05

- Added a runnable, API-free [resident emotions example](examples/resident-emotions-demo.mjs) and the standalone reaction module it exercises.
- Documented the [private playtest update](docs/updates/2026-12-05-resident-life.md), including household preferences, evidence-based conversations, and what has not yet been verified in an ordinary game.
- Kept the public launcher, assets, and audience unchanged. This release does not export private saves, documents, keys, or the private site configuration.

## Unreleased

- Add one public verification command for the build, bundle probe, and focused tests.
- Document issue triage, pull request review, and source snapshot preparation.

### Air mobility and documentation

- Redesigned the autonomous passenger taxis with wraparound glazing and seated passengers. The pearl-white variant adds sliding doors on both sides and a blue-lit cabin. [Air taxi update](https://github.com/dydycore/neon-horizon-2089/commit/6d178219231f318ed796c60c3440dffc0a2c86a6).
- Replaced the README avenue image with a staged in-engine view of three flying taxis: turquoise, yellow, and orange. The image is from a newer local build and does not imply that all of its visuals are bundled in the public prototype. [Image update](https://github.com/dydycore/neon-horizon-2089/commit/3c558fce3f8fb132efd458145dd290c0b81e30cf).

- Updated the close-up taxi image with a Full HD in-engine shot of the turquoise taxi, doors open. No gameplay files changed.

### Local testing options

- Added a deterministic, key-free [canteen demo](examples/cantine-demo.mjs) covering delivery, save and reload, and meal service.
- Added opt-in OpenAI dialogue for testers running the prototype locally with their own credentials. The default game still runs without a key. See [local dialogue setup](README.md#optional-use-your-own-openai-key-for-direct-dialogue).

### Taxi cabins and retail supply

- Added warm cabin trim and smoother charcoal upholstery to the public fleet without changing the sliding-door travel.
- Grocery special orders are charged to the store budget, not the owner’s wallet. Delivery still requires staff at the counter.
- These are supported public changes. The private playtest includes additional grocery, bakery, and canteen systems that are not part of this snapshot.

## Public source preview · v301 · 2026-12-04

- First public snapshot: 3D district, 50 simulated residents, and the Threshold Laboratory investigation.
- Includes the tested food supply slice: roaming couriers, shipment provenance, kitchen inputs, and unique paid service.
- Includes an English project presentation and a repository guide.
- Verification: build and bundle probe passed; 21 focused tests passed on Node.js 24.
- Known limits: some full-suite tests depend on the private build; production credentials, personal saves, private PDF files, and restricted media are not distributed.

Source: [initial public snapshot](https://github.com/dydycore/neon-horizon-2089/commit/d5cfba9c111565438cad9f605543b1f1018200b1). This entry is not a claim that a GitHub Releases entry or a new playable build has been published.
