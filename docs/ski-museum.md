# Ski Museum (0.18.0)

Player guide: `site/guide/village-and-sky.md`. Owner decisions 2026-12-23: level 3, $12,000, $8 a visit, bad weather also brings a few extra arrivals (capped), several copies with shared demand. Numbers live in `src/config/indoor.ts` (`MUSEUM`, `INDOOR_PULL`, `BAD_DAY_ARRIVALS`); the sim in `src/sim/attractions/indoor.ts` and `AttractionSystem.ts`.

| | |
|---|---|
| Building | `skiMuseum`, Recreation, 3 x 3, footpath (alt road), flat-ish site (max slope 2, auto-flatten optional), not on a piste or water |
| Unlock / cost | level 3 (optional, no goal or Advisor action requires it), $12,000, $22 a day, 1 staff, capacity 24 |
| Visit | $8 (`PRICE_TABLE.skiMuseum`, scaled by the price level), 12 ticks (1.2 h), 09:00 - 18:00 all year |
| Appeal | [solo 0.18, couple 0.28, family 0.32, vip 0.14, budget 0.2, adventure 0.07]; Senior 0.5, School group 0.42 (guest-type rows `museum`) |
| Energy | 1.0 $ a day per active museum outside summer (counted as demand, green power offsets it) |
| Rating | Facilities +1.0, capped OVERALL with the dairy at +1.5; exactly 0 without either |

## Bad-weather pull

`indoorPull(weather)` (pure, no RNG): **1.6** on rain, storm, heavy snow, fog >= 0.5, or a thaw / wind hold / avalanche hold / fog-morning story, else 1; never above 1.8. The Decider adds `MUSEUM.weather x (pull - 1)` to the museum's activity score (`GuestSim.indoorHook` -> `Decider.indoor`), so the museum is chosen far more often on a bad day (about 60x in the headless sandbox: it is nearly idle on a clear winter day, by design).

## Bad-day arrivals (owner choice)

`badDayArrivals(kind, museums)`: `1 + min(0.03, 0.015 x active museums)` on **rain and storm days only**, multiplied into the spawner's attractiveness. Rain and storm arrive at 0.6 / 0.25 of a clear day (`Spawner` WEATHER_RATE), so 0.6 x 1.03 < 1: a bad day never beats a good day. No state, no RNG draw; the factor is exactly `1` without a museum, so a game without one is hash-identical (only the `progression` golden moved, `docs/balance.md` "0.18.0"). Heavy snow, fog and the stories do not get extra arrivals (heavy snow already arrives at 1.5x, the stories are clear-weather days).

## Several museums

`museumCrowd(n) = 1 / (1 + 0.25 (n - 1))` divides each museum's appeal (2 = 0.8, 3 = 0.67). `npm run analysis:roi -- --only skiMuseum --copies 3`: total income barely grows (a third copy adds nothing), net goes negative.

## Economy (analysis:roi, 5 seeds, 180-day year)

One museum: net **+$7,513** a year +-$1,704, payback 288 days (Thermal Spa +$6.9k / 676 days, Tourist Office +$5.1k). Three: -$813 (never pays back).

## Not done (honest)
No per-building Closed switch; the school-group kids are not sent to the museum as a kids venue (only the teacher's appeal row); no new audio; Rudi's `museum.weather` fires on a bad-weather day with a settled resort (no "second bad day in a month" counter, it would need non-per-sim state).

## Tests and checks
`tests/sim/attractions/indoor.test.ts`, `tests/render/tubingPark.test.ts` (sign UVs), `tests/sim/advisor*.test.ts`, `npm run museum:sanity` (real page: locks, placement, a rain day vs a clear day, save + reload identical).
