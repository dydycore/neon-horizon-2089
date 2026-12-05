# Resident life update · December 5, 2026

The private playtest reached v306. This public update shares a reproducible example of its emotion logic, not the full private build.

## Try the public example

Run `node examples/resident-emotions-demo.mjs` with Node.js 24. It feeds the same spoken idea to two sample profiles and checks different reactions, rejection of an immediate repeat, and decay back to baseline. It does not use an API or alter the public 3D prototype.

## What changed in the private playtest

- Each resident’s character sheet influences five temporary emotion scores: joy, sadness, fear, anger, and disgust. A remark can leave a listener indifferent. An unspoken line or an interrupted exchange does not fabricate an action or result.
- Cleaning and tidying have separate, authored preferences for each resident. A task can be calming, satisfying, neutral, or irritating. A planned task on its own does not change the gauges.
- Nova’s project separates a voluntary choice, a physical trial, advice, and evidence. A witness needs actual presence and sight; another resident does not acquire that memory just because the player can read a conversation.
- The playtest also includes fixes to grocery and bakery meal fallback, physical seating, and arrival at job stations. The shelter remains a free safety net, not an ordinary commercial meal.

## Verification and limits

The private release checkpoint passed its bundle probe. Of 2,493 automated tests, 2,483 passed, nine previously known failures remained, and one test was skipped. Those counts are for the private candidate, not the public snapshot. A complete, spontaneous multi-day project chain and district-wide balance still need a playtest. No private documents, saves, credentials, or access URLs are included here.
