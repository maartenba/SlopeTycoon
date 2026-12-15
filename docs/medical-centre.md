# Medical Centre (0.12.1)

Owner decisions 2026-12-15 (after the first-aid coverage investigation): the helipad counts for Rudi's `aid.gap` check only; build a Medical Centre.

## What it is
`medicalCentre` (`src/config/buildings.ts`): safety category, 4 x 3, **$16,000**, upkeep $48 a day, staff 3, resort level **5** (`UNLOCKS`), `requires: ['patrolHub']` (like the First-Aid Hut), access **road or footpath**, `serviceRadius` **45**, `coverageKind: 'firstAid'`. It feeds the existing first-aid coverage map (so the overlay, `aid.gap` and the drop-off logic need no change); `Source.type` tells it from a hut.

| | Radius | Treats |
|---|---|---|
| First-Aid Hut | 18 | minor, on site, walker (1.25 / tick) |
| Ski Patrol Hub | 30 | any severity by sled (5 / tick), carries to the nearest aid post |
| **Medical Centre** | **45** | **minor + major on site**, ambulance (`PATROL.medicSpeed` 4 / tick) |
| Helipad | 64 | major / critical to hospital, $900 a mission |

## Rules
- `Patrol` agent kind `medic` (one per active centre; sync / save like the hut agents). `best()` skips Critical incidents and dig-outs (`buried`): those stay with sleds and the helicopter (decision: a critical patient needs the hospital).
- On site the major patient recovers with `INCIDENT.medicRecovers` **0.85** (a sled run is `majorRecovers` 0.5, so fewer hospitalisations and fewer helicopter missions; this is the safety-rating effect). One extra Rng draw only when a centre exists, so resorts without one are unchanged.
- A Major case a centre can reach within the 18-tick escalation window is not sent to the helicopter.
- Save: `patrol` module gains `medic` (patients treated) only when > 0; older saves load with 0.

## Rudi
`medical.centre` (impact 2, warn, drawer hint only: the item is gated, an advisor rule may not `build()` it): a large resort (piste >= 120 tiles, >= 30 guests, a Patrol Hub, centre unlocked and none built) with < 60 % of piste tiles in patrol / first-aid / **helicopter** reach and cash for it. `aid.gap` yields to it in that case (one root cause).
`aid.gap` counts helicopter cover (`computePisteFacts`); the helipad does NOT count as patrol cover (blasting, bear sweeps, backcountry danger).

## Balance
See `docs/balance.md` "0.12.1" (ROI rank, coverage on a 256 map, safety effect, goldens). The inspector shows the radius, patients treated and open incidents. Tests: `tests/sim/ops/medicalCentre.test.ts`, `tests/sim/advisorScenarios.test.ts` / `advisor.test.ts` (`medical.centre`), `tests/repo/buildingContract.test.ts`. Sanity: `npm run medical:sanity`.
