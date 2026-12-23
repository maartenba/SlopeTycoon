# Snow Tubing Park (0.16.0)

Player guide: `site/guide/winter-adventures.md` ("Snow Tubing Park"). Owner decisions 2026-12-22 (all the recommended defaults): level 2, $9,500, $12 for three laps, several parks allowed with shared demand, seniors low appeal 0.4, daytime only, winter only. Numbers live in `src/config/tubing.ts`.

## What it is

ONE building, `tubingPark` (Recreation tab): **4 x 8 tiles**, three groomed lanes down the fall line and a built-in carpet back up. A cheap winter family venue, clearly not a second sled run (`docs/sled-runs.md`): fixed lanes inside one footprint (no painting, no tour queue or departures), short repeat laps, a family / kids audience.

| | |
|---|---|
| Unlock | level 2 (optional: no goal or Advisor build action requires it; Rudi only opens the drawer) |
| Price / upkeep / staff | $9,500, $28 a day, 2 staff; capacity 18 (`TUBING.capacity`, 3 lanes x 6 in the cycle) |
| Ticket | $12 a session = **3 laps** (`PRICE_TABLE.tubingPark`, max $30, scaled by the price level), a session is 10 ticks |
| Season / hours | winter only, 09:00 - 17:00 (the spec's `hours`, like the Bakery) |
| Needs | `needs: ['snow']` (snow on the footprint, natural or made, the generic open-status check), staff, a footpath or road |

## Placement (the fall-line rule)

`SiteRule.fallLine { riseMin, riseMax }` (`src/config/buildings.ts`, judged by `gentle()` in `src/sim/PlacementRules.ts`): the footprint's long axis must rise **2 to 4 half-steps** (`TUBING.riseMin/Max`; one half-step is 0.5 world units) with a cross slope of at most 1 half-step, and the **local +z end (the ticket booth and the runout) must be the LOW end**. A reversed slope is refused with "The lanes must run downhill: rotate it (R)", a flat or too steep one with "Needs a gentle slope: 2-4 half-steps of drop along the lanes". Never auto-flattened, never on a piste, run or water, a footpath or road beside it for access. The mesh lies on the footprint's best-fit plane like the Magic Carpet (`gentleSeat`), so the lanes follow the ground. Every other building ignores the new field (`tests/build/tubingPlacement.test.ts` compares every other verdict with and without a rotation).

**Deviation from the plan**: the plan said "drop range 4-12 m" and a refusal for an uphill access end. The unit of the grid is the half-step, so the range is 2-4 half-steps, and the access tile is not part of the slope rule (access stays the usual "Not connected" warning); the booth end is fixed instead (rotate with R).

## Open / closed

`tubingStatus` (`src/sim/attractions/TubingPark.ts`, pure like `schirmbarStatus`): the player's switch, the season, a **storm**, **heavy snow**, **rain**, a running **thaw story** (`wxStories.has('thaw')`), wind above 0.3, fog from 0.5. No snow on the lanes comes from the generic `needs: ['snow']` ("Closed: no snow at ... m"), no staff from the generic staff check. Closed means no new sessions, the queue goes home. **Sold sessions finish (0.16.0, owner decision 2026-12-23)**: at 17:00 or on a weather / thaw / player closure no NEW session starts (`admit` is skipped), but riders already on the lanes (admitted = paid) complete their laps (a session is `serviceTicks` 10 ticks = at most about 40 minutes of game time of overrun) and the resort does not send them home mid-ride (`GuestSim.holdsRide` -> `AttractionSystem.tubingRider`: the end-of-day and needs departures wait for the session). Revenue rule: `revenue / $12 = served + riding + cutShort`, where `AttractionStats.cutShort` counts the few paid sessions another system ended (a guest pulled away: injury, queue reset; about 4 % of sessions on seed 61, tested <= 10 %). Sessions riding at a SAVE are released on load like at every attraction (the runtime does not save who is inside); the save is identical otherwise (`tubing:sanity` saves at 17:00 with riders and reloads). Rider counts and the player's switch ride in the existing `attractions` save module (`stats.today` / `todayDay`, `closed`): **no new save key, no version bump**. Lifetime laps = `stats.served x 3` (derived).

## Guests, economy

- Appeal [solo .3, couple .7, **family 1.4**, vip .2, budget .8, adventure .4]; Senior 0.4 (low, they watch), School group 1.4, Sledder 1.0, Snowboarder / Freestyler / Racer / Ski tourer 0.1 (`src/config/guestTypes.ts`). Effects: happiness +0.10, fatigue +0.04. No injury roll, no new RNG draw.
- `TUBING.pull` (2.0) is added to the park's activity score in `Decider.activityOptions` so a family treat is actually chosen; tuned with `npm run analysis:roi`.
- **Several parks share the guests**: each park's appeal is divided by `1 + 0.25 x (parks - 1)` (`tubingCrowd`: 2 parks 0.8, 3 parks 0.67).
- **Families**: a Tubing Park is a winter kids venue in the Families system (`KidsKind 'tubing'`, capacity 18, after the Ski School and the Kids Ground) and counts for School groups (`requiresIn.winter`). Kids at a Families venue pay nothing there (as at the Kids Ground); the revenue comes from parents and other guests riding it through the attraction path.
- **Rating**: a flat Facilities term `TUBING.facilities` (+1.5 points, capped overall, like the spa), exactly 0 without a park.
- **Energy**: the carpet motor, `TUBING.energyPerDay` ($1.5 a winter day per active park) counted as energy demand so green power offsets it; 0 without a park.

### ROI guard (`npm run analysis:roi -- --only tubingPark [--copies 3]`, 2026-12-22)

One park (5 seeds, the standard sandbox year): capex $9,500, net **+$10.3k a year** (+/- $5.4k), payback 166 year-days = about 55 winter days (the plan's band 40-90 winter days = $6.3k-$14k a year). Three parks (copies 3, total capex $26,600): net +$1.7k a year in total, so several parks share the demand instead of stacking into a money machine. Compare the winter-fun rows in `docs/economy-audit.md` (Stunt Park +$10.9k, Snowscooter Base +$7.9k, Kids Ground +$0.2k, Ice Rink -$4.0k). The measurement is noisy (a standard error of +/- $4-5k per row: the guest stream is chaotic), the pull was chosen inside the band, not at its edge.

## Render

`src/render/meshes/buildings/tubingPark.ts`: snow bed + skirt, three groomed lanes between blue-grey banked berms, an orange foam end berm, the carpet with chevrons along the +x edge, a start platform with flags, a small alpine ticket hut (pitched overhanging roof, serving window with counter, shutters and striped awning, a sign board, a side door; `ticketHut` in `meshes/common.ts`) and a timber rack of waiting tubes (`tubeRack`) (stone / wood / roof groups, under 3,000 triangles, `tests/render/tubingPark.test.ts`). The moving tubes and riders are `src/render/TubingTubes.ts`: TWO `InstancedMesh`es (tubes, riders) = **2 draw calls** for every park on the map, up to 12 tubes a park (36 in all, halved on Low), stock Lambert materials with instance colours, nothing in a shader, so it is flicker-safe. A tube cycles: ease-in slide down its lane (62 % of a 3.4-tick lap), then the carpet back up; the count follows the real occupancy, held for the peak of the last 20 ticks (the 0.9.3 bathers lesson), zero when closed. A closed park shows no tubes (the lanes stay; there is no separate "closed" mesh variant).

## Audio

No new file: a quiet lift of the existing crowd murmur bed near an OPEN park with riders (`PROX.tubing { reach 10, level 0.3 }`, `AmbienceState.tubing`, probe `tubingParks`). No shrieks. Silent when closed or without riders, zoom-shaped like the crowd.

## Rudi, achievement, UI

- `tubing.build` (a winter resort at level 2+, a Ski School, >= 25 % families alive, no park yet, enough cash): opens the drawer on the park. `tubing.snow`: an active park closed "no snow" in winter suggests snowmaking near it (stateless: it does not count days). `analysis:rudi` is unchanged in practice (both are optional or rare).
- Achievement **Tube time** (1,000 tubing laps in one game; fact `tubingLaps`, observer only).
- Inspector: riders today, lifetime laps, the closure reason, the Closed switch (`AttractionInfo.tubing`, `AttractionSystem.setTubingClosed`). The generic "Snow Tubing Park opened" news is the opening news (no custom one).

## Tests and scripts

`tests/build/tubingPlacement.test.ts`, `tests/sim/attractions/tubingPark.test.ts`, `tests/persist/tubing.test.ts`, `tests/render/tubingPark.test.ts`, `tests/audio/tubing.test.ts`, `tests/ui-dom/tubingInspector.test.ts`, Rudi cases in `tests/sim/advisor.test.ts` / `advisorScenarios.test.ts`, `npm run tubing:sanity [-- --shots 1 --out NAME]` (real page, ~65 s: the lock, the refusals, the build, a December weekday with families and a school class, tubes drawn unstaged, a forced thaw, save + reload identical).

## Goldens

Only the staff `progression` part of `GOLDEN_BOT` moved (`docs/balance.md` "0.16.0"): a new unlock row changes the progression hash. Every other part (core, grid, buildings, sys.* ...) is bit-identical without a park.
