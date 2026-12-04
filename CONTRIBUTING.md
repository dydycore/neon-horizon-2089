# Maintaining Néon Horizon 2089

This repository is the **public source preview**, not the private playable build. Don't submit production credentials, personal saves, private documents, or assets whose public redistribution rights are unconfirmed. This guide does not grant an open-source license.

## Report and triage an issue

1. Check for an existing issue. Provide the commit or snapshot, Node.js version, operating system/browser, steps, expected and actual behavior, and a small synthetic example if possible.
2. Route a reproducible regression to **bug** and a proposed improvement to **enhancement**. Use **documentation** for unclear instructions and **question** when the report needs more detail. If an issue is caused by a deliberately excluded asset, explain the public/private boundary rather than treating it as a game regression.
3. Record what was reproduced and what is still uncertain. Link the fixing PR or explain why the issue was closed.

## Propose and review changes

Run the public verification command on Node.js 24:

```sh
npm run verify:public
```

For changes to private production-only behavior, record separately what was verified and where. Do not upload restricted material to make a public test pass. The full `npm test` command includes cases outside the public verification baseline.

In the pull request, describe the actual behavior change, link its issue, include the tests run, and state limitations. A maintainer should review the diff and evidence before merging. Agent-assisted work is not a substitute for a maintainer review, and an unreviewed PR should not be presented as approved.

## Publish a source snapshot

Update the changelog with a summary of changes, verification results, known limitations and the source commit. Publish the source tag or release from the reviewed commit on `main`, not a working branch. Verify that its downloadable source is the public export and that it has no private runtime data. A source snapshot does **not** deploy or update the private game.
