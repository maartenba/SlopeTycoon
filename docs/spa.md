# Thermal Spa (0.9.2)

A year-round wellness venue: a timber bath house with a steaming heated outdoor pool, busiest on cold winter evenings. Owner decisions (2026-11-30, `.weave/plans/spa.md`): ONE building (no separate outdoor hot-spring tier), unlocked at the **same level as the Luxury Hotel** (level 4), $22 a visit and $26,000 to build as starting points, **several spas allowed** with diminishing returns, and **a spa on its own satisfies Wellness & Views**.

## Rows
| | |
|---|---|
| Building | `spa` ("Thermal Spa"), category services, 3 x 4, $26,000, upkeep $70/day, staff 3, capacity 24, access path (road alternative), **no `maxCount`**, `BuildingDef.steam` vent above the basin |
| Unlock | `UNLOCKS` level 4 (with `luxuryHotel`); never needed by a goal / Advisor build action (`OPTIONAL_EXTRAS`) |
| Price | `PRICE_TABLE.spa` $22, max $60, perUse, ledger `recreation` (a Pricing slider through `priceScale`) |
| Spec (`sim/attractions/Spa.ts`) | `kind 'spa'`, 24 slots, 13 ticks (78 game minutes), effects fatigue -0.4, happiness +0.04 and the pool amenity bonus +0.06 (= +0.10), `amenity 'pool'` (Seniors' pool appeal and Wellness & Views read it), hours 09:00 - 22:00, appeal [solo 0.1, couple 0.3, family 0.08, VIP 0.35, budget 0.05, adventure 0.05] |
| Tuning | `src/config/spa.ts` (`SPA_USE`), `src/config/energy.ts` (`SPA`) |

## Guests
Day guests and overnight guests both use it (no `overnightOnly`). It is an `ACTIVITY` building (daytime activity goal) and joins the evening candidates next to the Ice Rink. The type appeal is small on purpose; the **pull** (`Decider.spaPull`, pure, no rng draw) adds `SPA_USE.offset` (-0.2) + a steady **daytime base** `dayBase` 0.25 (09:00 - 16:00: bathers all day) + 0.3 x tiredness + 0.25 x cold + 0.3 x (1 + cold) inside the **15:30 - 20:00 evening boost** (skiers and hikers coming back; summer too, cold is only the evening's multiplier), + `group x (1 - 1/n)` when n >= 2 spas stand (0.65: a wellness quarter draws a few more guests, diminishing). Cold = season factor (winter 1, spring / autumn 0.55, summer 0.1) + 0.3 on a snow / storm day, capped at 1 (the guest world has no air temperature, so the season and the weather stand in for "below 0 C"). In daytime the activity score's `-0.3 x fatigue` is cancelled for a spa. A world without a spa never reaches this code (the activity list has no spa), so it is bit-identical.

## Hot Spring Spa
A natural spring site or a player-placed spring (`Rivers.allSprings()`) within `SPA.springRadius` (3) tiles of the footprint centre (`spaNearSpring`, `AttractionSystem.hotSpring`): heating x0.75 instead of x1.5 (**-50 %**), appeal x1.15, and the mineral-water mesh variant (`BuildingsView.variantOf` -> `spa:spring`). It is **derived each time and never saved** (natural sites are recomputed on load, placed springs live in the `rivers` module).

## Several spas (owner decision 4)
* Each spa has its own 24 places; a guest picks ONE spa per outing by score, so visits are split between them.
* Each spa's appeal term is divided by `1 + 0.15 x (spas - 1)` (`spaCrowd`), but the group as a whole pulls a little harder (`SPA_USE.group`), so a second spa earns less than the first and is no big loss.
* The Facilities bonus (`SPA_USE.facilities`, +2 points of the facet) is a flat term while **at least one** spa is active: capped overall, not per spa.
* The heating and upkeep add up per spa. Measured (sandbox ROI, 8 seeds): 1 spa +$6.9k, 2 spas +$13.0k together, 3 spas -$3.5k together.

## Energy
`poolHeatToday()` (createSim) adds `poolHeatCost(noon temperature) x 1.5` (or x0.75 near a spring) for every active spa to the same energy bill and demand as the Luxury Hotel's pool; the generators' offset keeps its 60 % cap. About $27 a day at a winter noon, never below a quarter of that. Zero without a spa.

## Render
`render/meshes/buildings/spa.ts`: timber bath house with a stone-coloured base, gabled roof, glazed front (panes glow at night), a chimney stack, a sign, a stone deck round a recessed basin with boulders, loungers, a privacy screen and two lanterns. Four layers (wood, roof, sign, water); under 2,500 triangles. The water is a flat static-vertex-colour grid on a stock `MeshBasicMaterial` (`spaWater`, or `spaWaterMineral` for the Hot Spring variant), between the basin floor and the deck top (no coplanar faces), a little darker at night like the hotel pool. Steam = `SmokeKind 'pool'` (below 5 C, any hour, one instanced draw call); `SMOKE.steamMax` is now **4**.
`npm run flicker:building -- --place spa`: 115.0 oscillating px per window summed over zooms (hotel 155.5).

## Visible bathers (render only)
`render/PoolBathers.ts`: cosmetic head-and-shoulders figures (varied cap / hair / skin tones, a slow 1.2 cm bob, two sitting on the coping in summer) in the Thermal Spa pool and, with the same code, the Luxury Hotel pool. The count is `min(shown occupancy, 8)` per spa, where the shown occupancy is the **peak of the last 20 ticks (2 game hours)** of the real occupancy (0.9.3: a visit is only 13 ticks and a real spa is rarely full, so the instantaneous occupancy was 0 on most frames and 0.9.2 showed an empty pool in normal play; the hold is view-only, `poolViews()` is the one place main.ts and the tests read the sim, income and the sim are untouched). Bathers are scaled 1.6x so heads read at the default zoom. Caps: 8 per spa (6 per hotel, half on Low quality), zero when closed or empty for 2 hours; positions are a jittered 4 x 2 lattice, deterministic per building id; the figures follow the building's rotation. ONE `InstancedMesh` for every pool on the map: **+1 draw call in total (0 when no pool is occupied), about 70 triangles per bather, 48 bathers at most**, a stock `MeshLambertMaterial` (instance colours, nothing animated in a shader). Hidden zoomed far out (`activity.far`). No sim, save or golden change. The hotel count is approximate (`users` minus the 6 rest places: resting guests are not shown, pool bathers are, overnight guests only).

## Audio, UI, Rudi, trophy
* `PROX.spa` (`config/audioProximity.ts`): the pond lapping layer at 0.6 of its level near an OPEN spa within 10 tiles, zoomed in; ice never silences it (a heated pool does not freeze).
* Inspector lines (`formatSpaLines`): *Bathers 9/24*, *Heating $X/day ... steaming in the cold*, *Hot spring: heating 50% cheaper*, *N spas share the same guests*. On phones it uses the existing inspector sheet (no new card).
* The existing news line "Thermal Spa opened" (`attraction:opened`) covers the opening; no new bus event.
* Rudi `spa.build`: winter, 30+ guests (20 when shown), 3+ stars, couples + seniors at least 30 %, no spa, unlocked, money for it. Mentions a spring when the map has one.
* Wellness & Views: `poolOrViews` already reads `amenity 'pool'`; label and blurb now name the spa.
* Trophy *Soak it in*: 500 spa visits (fact `spaVisits` = served over every spa).

## Scenario use (0.10.0)
Wellness Retreat (`docs/scenarios.md`) asks for a Hot Spring Spa (`hotSpringSpas`: active spas with a spring in reach, derived), 2,000 `spaVisits` (the spas' `stats.served`) and weddings. Natural springs sit 40+ tiles from every lakeland village (`scripts/analysis/wellnessSeedScan.ts`), so the player places a spring beside the spa (Landscape tool); the bot script does the same. `spa.build` skips its 30 % couples / seniors share when the active scenario asks for a spa.

## Economy guard (`npm run analysis:roi -- --only spa --want 8 [--copies N]`)
Owner feedback 2026-11-30 (overrides the earlier "keep it outside the top third"): spas must not be loss makers. Targets: one spa +$4k..+$8k a year, a second one less but no big loss, three marginal; daytime bathers all day, noticeably busier 16:00 - 20:00, in winter and summer; clearly below lifts and lodgings.
Measured (8 seeds, year from 1 December): **1 spa +$6,924 (rank 9 of 72, below Apartment, Chalet, Adventure Park, Small Hotel, Luxury Hotel, Stunt Park, Snowscooter Base, Quad Base), 2 spas +$12,958 together, 3 spas -$3,502 together**. Real-page-free unit fixture (seed 61, 60 days): winter 6.4 visits a day, summer 8.4; per hour the 15:30-20:00 evening is about 2.4x (winter) / 2.8x (summer) the 10-16 level, every hour from 12:00 to 16:00 has bathers. The run-to-run spread is large (the guest stream reshuffles with any new building): `offset` -0.1 gave +$13.3k, -0.2 +$7.1k, -0.25 +$1.6k (8 seeds), so treat +-$2-3k as noise. Tuned with `SPA_USE.offset` -0.2, `dayBase` 0.25, the 16:00 - 20:00 boost and `eveningFrom` 15.5 (day guests head home at about 16:30), `group` 0.65; price, build cost, upkeep and staff are untouched.

## Tests and sanity
`tests/sim/attractions/spa.test.ts` (catalog, visit effects, pull, crowd, Facilities cap, heating and the Hot Spring halving, solar cap, Wellness, save / determinism, mesh, water, steam, inspector, achievement), `tests/sim/advisor*.test.ts` (`spa.build`), contract / unlock / trophy counts. `npm run spa:sanity [-- --shots 1 --out NAME]` (64 / seed 61): locked below level 4, a spa on a footpath, a second next to a placed spring (Hot Spring Spa), a cold fortnight (bathers, evening share, steam, heating), Wellness & Views with spas only, a summer day, save + reload identical, MaterialGuard 0.
