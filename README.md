# Room continuity

**Can we offer both reservations without a room change?** A five-case, fully synthetic Knolo pack for a hotel support agent. Each note couples an operational answer to a machine-checkable witness. The notes, input data and checker are original and licensed under Apache-2.0.

| Night | 0 | 1 | 2 |
|---|---|---|---|
| Room A | open | open | open |
| Room B | closed | open | closed |
| Early stay | needs room | needs room | — |
| Late stay | — | needs room | needs room |

Every night can be filled, and each reservation works by itself. But both need A on night 1 to avoid moving. The response should explain that conflict. Releasing B on night 0 **or** night 2 would resolve it. These are hypothetical repairs. No inventory changes or bookings are made.

## Replay

Use Node 24 (tested with 24.21.0) and npm. The install needs the npm registry or a populated cache. Runtime is local.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run demo
```

The demo writes five notes to a fresh `work/run-*/handbook` directory. Box 0.1.2 builds only that directory. All other scopes have empty roots. MCP 0.2.4 mounts the resulting files.v5 with both pins and a read-only policy. The test requests **stayover bottleneck** through stdio, checks the returned source, answer and state root, then exports the query audit record with CLI 6.2.11.

The demo also decodes the published image in [evidence.json](evidence.json), checks its bytes, replays the original receipt and compares both CLI outputs below. Look for `Published receipt and citation replayed.` A fresh receipt has its own ID and time. The image pin must stay fixed. Files in each run include the generated notes, the MCP configuration, `box/files.v5`, `query.json`, `published.v5` and `published.json`. The latter pair travels together.

To verify the **original** manually from the project root, substitute the printed directory.

```sh
d=work/run-REPLACE
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify "$d/published.json" --pack "$d/published.v5"
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite "$d/published.json" --pack "$d/published.v5"
```

A receipt checks the integrity of retrieval and the policy decision. It cannot establish availability at a real hotel. The solver is tested separately against 2,304 exhaustive pairs of intervals and two-room calendars.

## Use a different request

```js
import { inspect, oneNightRepairs } from './solver.mjs'
const input = {
  rooms: { A: '...', B: 'X.X' },
  stays: [
    { id: 'early', start: 0, end: 2, allow: ['A', 'B'] },
    { id: 'late', start: 1, end: 3, allow: ['A', 'B'] }
  ]
}
console.log(inspect(input), oneNightRepairs(input))
```

Use zero-based nights, exclusive checkout, `.` for open and `X` for closed. Room IDs are single uppercase letters. Each stay ID starts with a lowercase letter and may include lowercase letters, digits and hyphens. Its allow list is a hard constraint. `nightly` permits reassignment, `candidates` ignores competing stays, and `stable` enforces both continuity and exclusivity. The bounded search returns the first feasible assignment. Limit examples to six rooms, seven stays and 31 nights. There is no pricing, time-of-day turnover, live data or guarantee of optimality.

See [cases.mjs](cases.mjs) for fragmented inventory, a shortage of eligible rooms, a greedy allocation failure and same-day checkout. Adapt the cases in a separate copy and move the original evidence file out before generating a different pack.

## Published pin

- sha256 `56e5dd2308a38758e2ff2423f452641542ee4e25801397bf4b09044d40a9d770`
- stateRoot `sha256-935628e037919406452dc279d5cf2ea00ec93a4466ddf6816e45150222d0225b`

### knolo receipt verify and cite

```text
{
  "ok": true,
  "version": "knolo-receipt-bundle-v1",
  "type": "openclaw-knolo-query-v1",
  "receiptId": "qr_c94589c7406941f3b743571d",
  "byteSha256": "56e5dd2308a38758e2ff2423f452641542ee4e25801397bf4b09044d40a9d770",
  "stateRoot": "sha256-935628e037919406452dc279d5cf2ea00ec93a4466ddf6816e45150222d0225b",
  "principal": "box:reader",
  "redactedCaller": false,
  "integrity": "record-and-replay",
  "decision": "allow"
}
{
  "version": "knolo-verified-answer-v1",
  "bundleSha256": "sha256-3903742c2d092451b68c9e1ccf800f2c0e00447fffdc0d480ad70bde93cacb16",
  "pack": {
    "byteSha256": "56e5dd2308a38758e2ff2423f452641542ee4e25801397bf4b09044d40a9d770",
    "stateRoot": "sha256-935628e037919406452dc279d5cf2ea00ec93a4466ddf6816e45150222d0225b"
  }
}
```

Built using the upstream [pack](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/pack-share-mount.md), [receipt](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/receipt-bundle.md) and [citation](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/verified-answer.md) workflows.
