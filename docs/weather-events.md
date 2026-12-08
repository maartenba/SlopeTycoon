# Weather stories (0.11.0)

Short stories derived from the weather that already exists. Code: `src/sim/weather/WeatherStories.ts`, every number in `src/config/weatherStories.ts` (`STORY`). Plan and owner answers: `.weave/plans/weather-events.md`.

**Rules of the design.** No new weather state and **no RNG draw**: a story is a pure function of `Weather.current` (kind, intensity, wind, snowline, the spell `Weather.spell`), the snow depth, the avalanche instability and the Patrol cover. It ships ON (only with `autoEvents`, like the powder day; the title demo opts out) and `createSim({ weatherStories: false })` is the neutral baseline used by the guard. One closure story at a time: Avalanche > Thaw > Wind. Save module `weatherStories` v1 (`null` until the first weather day, so it never changes an old save's hash); older saves load with no story.

| Story | Trigger | Effect | Cap |
|---|---|---|---|
| **Powder morning** | a clear / cloudy winter day after a **heavy snow** day (`POWDER.minIntensity`) | arrivals x1.10, a one-off +0.04 happiness, **first tracks**: boardings before 09:30 pay $4 each (cap $600 a morning) | one per 7 days |
| **Thaw** | spell >= +4 C for 2 days, or rain on snow, in winter / spring | the lowest third of a run below the snowline + 100 m and thinner than 0.3 m closes with the reason **Thaw** (instead of "not enough snow"); a run with snowmaking depth stays open; a booked course keeps its race while it has >= 0.15 m | ends below +2 C (2-6 days); 10 days a winter |
| **Avalanche hold** | a piste run at danger level >= 4 with **no Patrol cover** (< half its tiles covered) | closed with the reason **Avalanche danger** until the slope settles (score below `DANGER.reopenScore`) or 2 days. **No "Open anyway" on pistes** (owner decision). A covered run is never held | 4 per run a winter |
| **Wind hold** | winter heavy-snow day with wind >= 0.3, or the day after one with wind >= 0.2 (derived from existing values) | chairs, gondolas and cable cars whose top is > 150 m above the snowline stop 10:00-14:00 (reason wind); T-bars and funiculars keep running; a running concert keeps its gondola; guests avoid the high trails, lean towards the spa and eat earlier (hunger +0.12 at 10:00 and 12:00: income moved around, not created) | 4 a winter; only when a lift would be held |
| **Bluebird** | the first clear day within 4 days after a wind or avalanche story | arrivals x1.05, one news line | 6 a winter |

**Booked event days.** A race / Park Jam whose course is held by an avalanche hold at 10:00 **moves one day later, once** (Saturday to Sunday only: the weekend and one-event-a-week rules still apply, the World Cup day blocks it); when it cannot move the fee is refunded and the news says so. Festivals are untouched: a running concert keeps its gondola, so a hold never reaches them (owner answer 4 asked for festivals to move too; there is no hold that can hit one, see the deviation note in the CHANGELOG).

**UI.** One line per running story in the Events panel's "On now" list (`storyRows`), news lines through the normal toast / news path (held during tools on phones), the closure reason in the run / lift inspectors ("Closed: Thaw", "Closed: Avalanche danger", lift "Closed: high winds"), four Rudi tips (`weather.powder.groom`, `weather.thaw.snowmaking`, `weather.avalanche.patrol`, `weather.wind.lowlift`), wind ambience gain while a hold is on, achievement **First tracks** (50 early riders in one morning). No new card, mesh or particle.

**Economy guard.** `npm run analysis:weather` plays the plain `Bot` and the `content: 'all'` bot, 8 seeds x 3 years, stories on vs off; each seed-year must stay within **+-5 %** of the baseline income (exit 1 otherwise). Numbers: `docs/balance.md` "0.11.0 weather stories".

**Checks.** `npm run weather:sanity` (real page, 64 / seed 61): powder morning + first tracks, a thaw closing a thin run and a snowmaking base keeping it open, an avalanche hold (stays closed while loaded, reopens, covered runs never held), a wind hold with the lodge pull, a save in the middle of the hold, bluebird. `tests/sim/weatherStories.test.ts`, `tests/sim/race/weatherMove.test.ts`.
