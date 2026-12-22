# Night skiing + fog lift closures (0.12.0)

Plan: `.weave/plans/night-skiing.md` (owner answers 2026-12-14, "go with defaults"). Config: `src/config/night.ts` (`NIGHT`, `FOG`). Sim: `src/sim/night/NightSkiing.ts`, `src/sim/ops/LiftOps.ts` (night hours + fog hold), `src/sim/weather/WeatherStories.ts` (fog story). Render: `src/render/night/Floodlights.ts`. Checks: `npm run night:sanity`, `npm run analysis:night`, `npm run analysis:fog`.

**Rules of the design.** No new RNG draw anywhere: evening eligibility is a hash of (guest id, day), the fog story is derived from `Weather.current.fog`. Ships ON, no flag. Nothing exists until the player lights a run, so a resort that never does is bit-identical to 0.11 (the `night` save module is `omitWhenNull`; the plain `Bot` lights nothing).

## Owner decisions (2026-12-14)
1. The fast-night warp is unchanged (`src/core/pacing.ts`): it eases in from sunset + 45 min and is full from sunset + 1 h 45, so a lit evening plays at up to 3x. It only changes the real-time speed, never the tick content.
2. **Floodlit is a run setting** (`RunSettings.lit`, saved in the `runs` module v4 as optional `lit`), with masts placed automatically. There is no mast building (so the building contract does not apply: the price is per mast, the refund 50 %).
3. Latest close 21:00; at most **one lit run in three** (`max(1, floor(runs / 3))`).
4. Evening skiers are **staying day guests** (`NIGHT.stayShare` 35 %) and **overnight / apres guests** (`NIGHT.overnightShare` 35 %); no new arrival wave.
5. Fog closes only chairs / gondolas / cable cars whose **top is above the fog layer**, 08:00-11:00, at most **5 mornings a winter**; a wind hold wins.

## Floodlit runs
- Run inspector: **Floodlit: $N** (level 2, `NIGHT.level`; checked against `progression` like the Park Jam gate, so it adds no row to the unlock table and no golden moves). $120 a mast (`NIGHT.mastCost`), one mast every 4 centre-line tiles alternating sides, 1.3 tiles from the line (`mastPositions`, a pure function of the run; skips water, buildings, lifts). Switching off refunds 50 %. A run needs a clear centre line (no loop / blob, at least 6 tiles).
- Masts are derived, never saved; they are recomputed when the run changes (`runSettings.version`).

## Night hours (lifts)
- Lift inspector, **Evening**: **Auto (until 20:00 with a lit run)** / Off / 19:00 / 20:00 / 21:00 (`LiftOpsData.nightTo`, saved with the lift, `lifts` module v5). **0.12.3 Auto**: `nightTo` ABSENT = Auto, `0` = Off, 19..21 = a manual time. Auto stays open until `NIGHT.autoClose` (20:00) in winter when a lit run starts at its top, and closes with the day hours otherwise; it only applies while the day hours are on Auto (daylight), so a lift with hand-set day hours is never extended. A manual choice (Off or a time) always overrides Auto and the game never changes it. New lifts are Auto, so lighting a run needs no extra click (`LiftOps.nightClose`, `nightIsAuto`, `setNightAuto`). **Loading an older save (lifts v4 or older)**: a lift whose evening was never set AND whose day hours are on daylight becomes Auto; a lift with a manual `nightTo` keeps it; a lift with manual day hours and no `nightTo` becomes explicitly Off (`upgradeLiftsV5` in `src/game/saveState.ts`). The Auto field is absent from the save, so the plain bot's `stateHash` and every golden are unchanged (it lights nothing). Winter only. The lift runs after its day hours only while a **lit run starts within 3 tiles of its top** (`NightSkiing.litAtTop`); otherwise the inspector warns and the lift keeps closing at the end of the day hours. Every running night hour costs a flat $3 of staff (`NIGHT.staffPerLiftHour`) on top of the normal lift energy and wear.
- While any lift runs its night hours, every run that is **not lit** closes hourly with the reason "Dark: not floodlit" (`openStatus.closeTiles`, cleared when the last night lift stops).

## Evening skiers and money
- A staying day guest with `nightSkier(id, day, false)` does not head home at the day guests' leave hour while a night lift is running; an overnight guest with `nightSkier(id, day, true)` skips the evening venue loop until the lift stops. The ski option gets `NIGHT.skiPull` x (1 + fatigue) so the evening is not lost to fatigue. After the close the normal evening (or the trip home) follows: venue demand is shifted, not created.
- Evening ticket: the first night boarding of a staying day guest without a season pass pays `NIGHT.ticketShare` (0.78; 0.55 before the 2026-12-14 owner tuning) x the day ticket, booked under "lifts"; income is capped at **12 % of that day's lift income** (`NIGHT.capShare`). Overnight guests' passes already cover them: they only get +0.03 happiness.
- Costs: masts draw `NIGHT.kwPerMast` (1.2 kW) from dusk while a night lift runs, billed as energy dollars at the grid price **and counted as demand**, so solar / wind / hydro offset them (`docs/energy.md`); night staff $3 / lift hour goes onto the staff line. Rating: +0.02 per lit run, capped at +0.04, winter only (through the `eventBonus` input).
- Grooming: the snowcats keep off a lit run while its night lifts run plus half an hour (`Grooming.tileHold`: a held tile goes to the back of the route, the cat waits when nothing else is left), so a run that closes at 21:00 is groomed last.

## Fog lift closures
- Trigger (`WeatherStories.onHour`, 07:00 of a winter day): sim `Weather.current.fog >= 0.5` (only the 0.6 fog days, about 12 % of dry cold days), **`FOG.share` (55 %) of those days by a hash of the day (no RNG)**, no wind story derived that day, fewer than **3** fog mornings this winter (`FOG.perWinter`), and at least one lift would be held. About one fog morning a winter on average (measured).
- Effect (`LiftOps.fogHold`, like the wind hold): 08:00-11:00 chairs / gondolas / cable cars whose top ground is above `baseWorld + 0.4 x reliefWorld` close with the reason **fog** ("Closed: fog, no visibility"). T-bars, funiculars and lower lifts keep running; a running concert keeps its gondola. One news line, one "On now" line, a Rudi tip is **not** added (the closure explains itself).
- **Fog lifts**: at 11:00 one news line, and for the rest of the arrival window the day's arrivals are x `FOG.lateMult` (guests who would have come arrive late; deterministic, via `WeatherStories.arrivalMult()`), so a fog morning costs little.
- The render fog is forced on in the same window (`atmos.force({ fog: 0.9 })` from `main.ts`, released afterwards, never over a debug force), so what you see matches what closed.
- Save: `weatherStories` v2, optional `counts.fog` / `started.fog` (absent = 0, so a resort that never had a fog morning hashes as before).

## Look and budget
Three meshes (wood: pole + arm, glass: the emissive lamp heads, light: additive pools + a faint cone on High) = **3 draw calls for every mast**. Triangles per mast: Low 24 (pole + head, no pools), Med 44 (+ arm + a 2 x 2 pool draped on `surfaceHeightAt`), High 52 (+ a 4-sided cone); `tests/render/floodlights.test.ts` pins them (plan budget <= 60). The pool fades in with the night uniform; its falloff is a small radial texture on its own UVs: world space only, no `gl_FragCoord`, no `PointLight`s. Capped at 160 masts.

## Numbers (analysis)
See `docs/balance.md` "0.12.0 night skiing + fog closures" for `analysis:night` (tickets vs lighting cost, share of income) and `analysis:fog` (income delta per seed-year, fog mornings per winter).

## Added after the playtest-free review (2026-12-14)
- Rudi tips `night.lit` (winter, level 2+, 25+ guests, a lightable run and none lit: opens the Pistes drawer) and `night.nolift` (a lit run with no lift that serves it in the evening, i.e. every lift at its top has Evening Off or hand-set day hours: opens Operations; an Auto lift counts).
- Achievement **Under the lights**: 500 evening rides on lit runs (fact `nightRides`, `NightSkiing.boardings`).
- The **Runs overlay** tags lit runs with a lamp; the run inspector's Floodlit line says **Groomed late** when a lift with evening hours serves the run (the snowcats wait for it, see Grooming above).
- Flicker: `npm run flicker -- --only 64-winter-evening` (a floodlit run at 19:00; scenario added to `scripts/flicker-test.ts`).

## Scenario-only numbers: After Work Hill (0.15.0)
The night scenario (`docs/scenarios.md` "0.15.0 After Work Hill") overrides two Career numbers through `modifiers.night` (nothing else in `NIGHT` / `FOG` changes, Career is untouched): `capShare` (the evening ticket may be up to this share of the day's lift income: 0.35 instead of 0.12, `NightSkiing.capShare`) and `stayShare` (percent of staying day guests who ski the evening: 50 instead of 35, `Decider.nightStay`, the last argument of `nightSkier`). Neither is saved; both come from the scenario definition on load. A scenario with `modifiers.night` also keeps its evening guests through the quarter of an hour between the day guests' leave hour (sunset - 0.5 h) and the end of the lift's day hours (sunset - 0.25 h): `GuestSim.nightClose` then reads `LiftOps.nightCloseToday` (the close of an open lift that will run night hours today) when `nightCloseNow` is still 0. In Career that quarter of an hour sends the staying guests home (a known gap, left alone). New facts for the scenario: `litRuns`, `eveningRides` (`boardings`), `eveningIncome` (`ticketsIncome`) and `eveningShare` (evening tickets / last closed month's lift income, `NightSkiing.closeMonth`; the `night` save gets optional `mt` / `ls` only when > 0). `npm run nightscen:sanity` is the real-page story.
