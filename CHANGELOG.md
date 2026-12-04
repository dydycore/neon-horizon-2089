# Changelog

This changelog tracks the public source preview. Private game deployments have a separate version history.

## Unreleased

- Add one public verification command for the build, bundle probe, and focused tests.
- Document issue triage, pull request review, and source snapshot preparation.

### Air mobility and documentation

- Redesigned the autonomous passenger taxis with wraparound glazing and seated passengers. The pearl-white variant adds sliding doors on both sides and a blue-lit cabin. [Air taxi update](https://github.com/dydycore/neon-horizon-2089/commit/6d178219231f318ed796c60c3440dffc0a2c86a6).
- Replaced the README avenue image with a staged in-engine view of three flying taxis: turquoise, yellow, and orange. The image is from a newer local build and does not imply that all of its visuals are bundled in the public prototype. [Image update](https://github.com/dydycore/neon-horizon-2089/commit/3c558fce3f8fb132efd458145dd290c0b81e30cf).

- Added a clearly labeled [turquoise cabin concept render](docs/media/concept/air-taxi-open-doors.jpg) alongside the existing gameplay captures.

### Local testing options

- Added a deterministic, key-free [canteen demo](examples/cantine-demo.mjs) covering delivery, save and reload, and meal service.
- Added opt-in OpenAI dialogue for testers running the prototype locally with their own credentials. The default game still runs without a key. See [local dialogue setup](README.md#optional-use-your-own-openai-key-for-direct-dialogue).

## Public source preview · v301 · 2026-12-04

- First public snapshot: 3D district, 50 simulated residents, and the Threshold Laboratory investigation.
- Includes the tested food supply slice: roaming couriers, shipment provenance, kitchen inputs, and unique paid service.
- Includes an English project presentation and a repository guide.
- Verification: build and bundle probe passed; 21 focused tests passed on Node.js 24.
- Known limits: some full-suite tests depend on the private build; production credentials, personal saves, private PDF files, and restricted media are not distributed.

Source: [initial public snapshot](https://github.com/dydycore/neon-horizon-2089/commit/d5cfba9c111565438cad9f605543b1f1018200b1). This entry is not a claim that a GitHub Releases entry or a new playable build has been published.
