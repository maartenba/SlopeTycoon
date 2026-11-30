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
Day guests and overnight guests both use it (no `overnightOnly`). It is an `ACTIVITY` building (daytime activity goal) and joins the evening candidates next to the Ice Rink. The type appeal is small on purpose; the **pull** (`Decider.spaPull`, pure, no rng draw) adds `SPA_USE.offset` (-0.04) + 0.3 x tiredness + 0.25 x cold + 0.3 x (1 + cold) inside the 16:00 - 22:00 window. Cold = season factor (winter 1, spring / autumn 0.55, summer 0.1) + 0.3 on a snow / storm day, capped at 1 (the guest world has no air temperature, so the season and the weather stand in for "below 0 C"). In daytime the activity score's `-0.3 x fatigue` is cancelled for a spa. A world without a spa never reaches this code (the activity list has no spa), so it is bit-identical.

## Hot Spring Spa
A natural spring site or a player-placed spring (`Rivers.allSprings()`) within `SPA.springRadius` (3) tiles of the footprint centre (`spaNearSpring`, `AttractionSystem.hotSpring`): heating x0.75 instead of x1.5 (**-50 %**), appeal x1.15, and the mineral-water mesh variant (`BuildingsView.variantOf` -> `spa:spring`). It is **derived each time and never saved** (natural sites are recomputed on load, placed springs live in the `rivers` module).

## Several spas (owner decision 4)
* Each spa has its own 24 places; a guest picks ONE spa per outing by score, so visits are split between them.
* Each spa's pull is divided by `1 + 0.15 x (spas - 1)` (`spaCrowd`: 2 spas 0.87, 3 spas 0.77), so the group's demand never grows with the count.
* The Facilities bonus (`SPA_USE.facilities`, +2 points of the facet) is a flat term while **at least one** spa is active: capped overall, not per spa.
* The heating and upkeep add up per spa. Measured (sandbox ROI, below): 2 spas lose money, 3 spas lose more.

## Energy
`poolHeatToday()` (createSim) adds `poolHeatCost(noon temperature) x 1.5` (or x0.75 near a spring) for every active spa to the same energy bill and demand as the Luxury Hotel's pool; the generators' offset keeps its 60 % cap. About $27 a day at a winter noon, never below a quarter of that. Zero without a spa.

## Render
`render/meshes/buildings/spa.ts`: timber bath house with a stone-coloured base, gabled roof, glazed front (panes glow at night), a chimney stack, a sign, a stone deck round a recessed basin with boulders, loungers, a privacy screen and two lanterns. Four layers (wood, roof, sign, water); under 2,500 triangles. The water is a flat static-vertex-colour grid on a stock `MeshBasicMaterial` (`spaWater`, or `spaWaterMineral` for the Hot Spring variant), between the basin floor and the deck top (no coplanar faces), a little darker at night like the hotel pool. Steam = `SmokeKind 'pool'` (below 5 C, any hour, one instanced draw call); `SMOKE.steamMax` is now **4**.
`npm run flicker:building -- --place spa`: 115.0 oscillating px per window summed over zooms (hotel 155.5).

## Audio, UI, Rudi, trophy
* `PROX.spa` (`config/audioProximity.ts`): the pond lapping layer at 0.6 of its level near an OPEN spa within 10 tiles, zoomed in; ice never silences it (a heated pool does not freeze).
* Inspector lines (`formatSpaLines`): *Bathers 9/24*, *Heating $X/day ... steaming in the cold*, *Hot spring: heating 50% cheaper*, *N spas share the same guests*. On phones it uses the existing inspector sheet (no new card).
* The existing news line "Thermal Spa opened" (`attraction:opened`) covers the opening; no new bus event.
* Rudi `spa.build`: winter, 30+ guests (20 when shown), 3+ stars, couples + seniors at least 30 %, no spa, unlocked, money for it. Mentions a spring when the map has one.
* Wellness & Views: `poolOrViews` already reads `amenity 'pool'`; label and blurb now name the spa.
* Trophy *Soak it in*: 500 spa visits (fact `spaVisits` = served over every spa).

## Economy guard (`npm run analysis:roi -- --only spa [--copies N]`)
See `docs/balance.md` "0.9.2". The plan wanted both "payback 1.5 - 3 seasons" and "outside the top third of the ROI table"; they conflict at $26,000 + $70/day + 3 staff, and the owner's firm rule is the second, so the demand was tuned DOWN until the spa sits mid-table: a comfort / rating building with a long payback, like the Luxury Hotel.

## Tests and sanity
`tests/sim/attractions/spa.test.ts` (catalog, visit effects, pull, crowd, Facilities cap, heating and the Hot Spring halving, solar cap, Wellness, save / determinism, mesh, water, steam, inspector, achievement), `tests/sim/advisor*.test.ts` (`spa.build`), contract / unlock / trophy counts. `npm run spa:sanity [-- --shots 1 --out NAME]` (64 / seed 61): locked below level 4, a spa on a footpath, a second next to a placed spring (Hot Spring Spa), a cold fortnight (bathers, evening share, steam, heating), Wellness & Views with spas only, a summer day, save + reload identical, MaterialGuard 0.
